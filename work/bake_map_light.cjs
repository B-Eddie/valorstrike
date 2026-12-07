// Offline per-vertex light bake for the native maps (map-look lane, 2026-12-07). No Blender: the map .blend sources are not
// kept, and a Blender import / export reorders vertices. This raycasts the shipped render mesh itself (scene.gltf) with a
// small BVH and writes one extra vertex attribute, so geometry, chunking and pvs.json are untouched.
//   node work/bake_map_light.cjs <map> [...]      env: THREADS=2 AO_RAYS=24 SKY_RAYS=12 SUN_RAYS=4 LIMIT=<verts, test only>
// Output: scene.gltf gains accessor _BAKE (VEC4 UNSIGNED_BYTE normalized) per primitive in buffer geometry-bake.bin
// (rebuild scene-packed.gltf afterwards: node work/build_packed_geometry.cjs <map>). Stored as OCCLUSION, 0 = fully lit, so a
// mesh without the attribute (GL default 0,0,0,1) renders exactly as before:
//   x = ambient occlusion (corners / contact, rays up to AO_DIST)       -> multiplies the indirect (hemisphere) light
//   y = sun shadow (fraction of SUN_RAYS toward the game sun blocked)  -> multiplies the direct sun light only
//   z = sky occlusion (upward rays blocked within SKY_DIST: indoors; rays into the surface are mirrored out)
//   w = baked flag (>= 0.5: the page raises its hemisphere fill) + sun specular class: 1 none, 1 - 0.5 * strength for floors / metal
//   (SPEC_ONLY=1 rewrites just w of an existing bake from the material names, no tracing)    -> multiplies the indirect light (softer)
// The sun direction is the page's DirectionalLight position (-34, 28, -22) (index.html, 'const sun').
// Occluders: opaque materials, plus MASK materials that are not foliage / cards; never decals, glass, sky domes, vista cards.
// Vertices buried inside other geometry (most rays hit back faces) take the average of their mesh neighbours.
// Vertices of long triangles get a softer sun shadow (a 10 m floor quad cannot hold a shadow edge per vertex).
const fs=require('fs'),path=require('path'),{Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const SUN=(()=>{const x=-34,y=28,z=-22,l=Math.hypot(x,y,z);return [x/l,y/l,z/l];})();
const AO_DIST=+(process.env.AO_DIST||1.2),SKY_DIST=+(process.env.SKY_DIST||40),SUN_DIST=400,EPS=0.02;
const AO_RAYS=+(process.env.AO_RAYS||24),SKY_RAYS=+(process.env.SKY_RAYS||12),SUN_RAYS=+(process.env.SUN_RAYS||4);
const FOLIAGE=/Plant(?!er)|Vines|Foliage|Leaf|Leaves|Fern|Shrub|Creeper|Bush|Moss(?!.*Blend)|Flower|Ivy|Canopy|TreeCard|Conifer|Arborvitae|Palm|Bonsai|Bananna|Agave|Cabbage|Jasmine|Philodendron|MorningGlory|Cables|Grass_\d|Clump|Cards/i;
// Sun specular class by material name (floors and metal only): w = 1 - 0.5 * strength (w = 1: none; w >= 0.5 always = baked)
const SPEC_METAL=/Metal|Steel|Chrome|Brass|Copper|Gold(?!en)|Pipe|Container|Barrel/i,SPEC_FLOOR=/Marble|Ceramic|Tile|Linoleum|Polish|FloorPattern/i,
 SPEC_NOT=/NonMetal|Rough|Rust|Corrugated|Sand|Moss|Grass|Snow|Frost|Blend|Roof|Broken|Rubble|Damage|Decal|Mural|Emissive|Glow|Glass|Water|Wood|Fabric|Cloth|Plaster|Brick/i;
function specW(name,am){if(am!=='OPAQUE'||SPEC_NOT.test(name))return 255;if(SPEC_METAL.test(name))return Math.round(255*(1-0.5*0.55));if(SPEC_FLOOR.test(name))return Math.round(255*(1-0.5*0.4));return 255;}
const NOCAST=/Sky|Cloud|Vista|Decal|Floater|Glass|Window|Puddle|Water(?!.*Tower)|Light_|Lamp|Godray|Fog|Shadow/i;

// ---------------- BVH (binned SAH, leaves <= 4 triangles) ----------------
function buildBVH(T,nt){/* T: Float32Array 9 per tri (a, b, c) */const cen=new Float32Array(nt*3),bmin=new Float32Array(nt*3),bmax=new Float32Array(nt*3);
 for(let t=0;t<nt;t++){const o=t*9;for(let c=0;c<3;c++){const a=T[o+c],b=T[o+3+c],d=T[o+6+c],mn=Math.min(a,b,d),mx=Math.max(a,b,d);bmin[t*3+c]=mn;bmax[t*3+c]=mx;cen[t*3+c]=(mn+mx)/2;}}
 const ids=new Uint32Array(nt);for(let i=0;i<nt;i++)ids[i]=i;const maxN=2*nt+1;
 let nb=new Float32Array(maxN*6),ni=new Uint32Array(maxN*2);let nn=0;/* ni[2k]: leaf ? first : right child; ni[2k+1]: leaf ? count|0x80000000 : 0 (left = k+1) */
 const B=12,bc=new Uint32Array(B),bbx=new Float32Array(B*6),stack=[[0,nt,-1]];
 // iterative: we need left child immediately after parent -> recursive order; use explicit recursion with manual stack of tasks
 function rec(s,e){const k=nn++;let x0=1e30,y0=1e30,z0=1e30,x1=-1e30,y1=-1e30,z1=-1e30,c0=[1e30,1e30,1e30],c1=[-1e30,-1e30,-1e30];
  for(let i=s;i<e;i++){const t=ids[i]*3;if(bmin[t]<x0)x0=bmin[t];if(bmin[t+1]<y0)y0=bmin[t+1];if(bmin[t+2]<z0)z0=bmin[t+2];if(bmax[t]>x1)x1=bmax[t];if(bmax[t+1]>y1)y1=bmax[t+1];if(bmax[t+2]>z1)z1=bmax[t+2];for(let c=0;c<3;c++){const v=cen[t+c];if(v<c0[c])c0[c]=v;if(v>c1[c])c1[c]=v;}}
  nb[k*6]=x0;nb[k*6+1]=y0;nb[k*6+2]=z0;nb[k*6+3]=x1;nb[k*6+4]=y1;nb[k*6+5]=z1;const n=e-s;
  if(n<=4){ni[k*2]=s;ni[k*2+1]=(n|0x80000000)>>>0;return k;}
  let bestA=-1,bestC=1e30,bestS=0;
  for(let a=0;a<3;a++){const ext=c1[a]-c0[a];if(ext<1e-9)continue;bc.fill(0);for(let q=0;q<B;q++){bbx[q*6]=bbx[q*6+1]=bbx[q*6+2]=1e30;bbx[q*6+3]=bbx[q*6+4]=bbx[q*6+5]=-1e30;}
   const sc=B/ext;for(let i=s;i<e;i++){const t=ids[i]*3;let q=((cen[t+a]-c0[a])*sc)|0;if(q>=B)q=B-1;bc[q]++;const o=q*6;for(let c=0;c<3;c++){if(bmin[t+c]<bbx[o+c])bbx[o+c]=bmin[t+c];if(bmax[t+c]>bbx[o+3+c])bbx[o+3+c]=bmax[t+c];}}
   const la=new Float64Array(B),lc=new Uint32Array(B);let ax=1e30,ay=1e30,az=1e30,bx=-1e30,by=-1e30,bz=-1e30,cnt=0;
   for(let q=0;q<B-1;q++){const o=q*6;cnt+=bc[q];if(bc[q]){ax=Math.min(ax,bbx[o]);ay=Math.min(ay,bbx[o+1]);az=Math.min(az,bbx[o+2]);bx=Math.max(bx,bbx[o+3]);by=Math.max(by,bbx[o+4]);bz=Math.max(bz,bbx[o+5]);}lc[q]=cnt;la[q]=cnt?((bx-ax)*(by-ay)+(by-ay)*(bz-az)+(bz-az)*(bx-ax)):0;}
   ax=ay=az=1e30;bx=by=bz=-1e30;cnt=0;
   for(let q=B-1;q>0;q--){const o=q*6;cnt+=bc[q];if(bc[q]){ax=Math.min(ax,bbx[o]);ay=Math.min(ay,bbx[o+1]);az=Math.min(az,bbx[o+2]);bx=Math.max(bx,bbx[o+3]);by=Math.max(by,bbx[o+4]);bz=Math.max(bz,bbx[o+5]);}const ra=cnt?((bx-ax)*(by-ay)+(by-ay)*(bz-az)+(bz-az)*(bx-ax)):0;const cost=lc[q-1]*la[q-1]+cnt*ra;if(lc[q-1]&&cnt&&cost<bestC){bestC=cost;bestA=a;bestS=q;}}}
  let m;if(bestA<0){m=(s+e)>>1;}else{const a=bestA,sc=B/(c1[a]-c0[a]);let i=s,j=e-1;while(i<=j){const t=ids[i]*3;let q=((cen[t+a]-c0[a])*sc)|0;if(q>=B)q=B-1;if(q<bestS)i++;else{const tmp=ids[i];ids[i]=ids[j];ids[j]=tmp;j--;}}m=i;if(m===s||m===e)m=(s+e)>>1;}
  rec(s,m);const r=rec(m,e);ni[k*2]=r;ni[k*2+1]=0;return k;}
 rec(0,nt);
 const TT=new Float32Array(nt*9);for(let i=0;i<nt;i++)TT.set(T.subarray(ids[i]*9,ids[i]*9+9),i*9);
 return {nb:nb.slice(0,nn*6),ni:ni.slice(0,nn*2),tris:TT,ids};}

// ---------------- traversal ----------------
// returns t of the closest (any=false) or first found (any=true) hit below tmax, else tmax; HIT_DETPOS = 1 when the ray travels
// against the triangle's (e1 x e2) normal (det = -d . (e1 x e2) > 0)
let HIT_DETPOS=0;const STK=new Int32Array(128);
function trace(nb,ni,T,ox,oy,oz,dx,dy,dz,tmax,any){const ix=1/dx,iy=1/dy,iz=1/dz;let sp=0,best=tmax,back=0;STK[sp++]=0;
 while(sp){const k=STK[--sp],o=k*6;
  let t0=(nb[o]-ox)*ix,t1=(nb[o+3]-ox)*ix;let tn=t0<t1?t0:t1,tf=t0<t1?t1:t0;
  t0=(nb[o+1]-oy)*iy;t1=(nb[o+4]-oy)*iy;if(t0>t1){const q=t0;t0=t1;t1=q;}if(t0>tn)tn=t0;if(t1<tf)tf=t1;
  t0=(nb[o+2]-oz)*iz;t1=(nb[o+5]-oz)*iz;if(t0>t1){const q=t0;t0=t1;t1=q;}if(t0>tn)tn=t0;if(t1<tf)tf=t1;
  if(tf<0||tn>tf||tn>best)continue;
  const a=ni[k*2],b=ni[k*2+1];
  if(b&0x80000000){const n=b&0x7fffffff;for(let i=a;i<a+n;i++){const p=i*9;const ax=T[p],ay=T[p+1],az=T[p+2],e1x=T[p+3]-ax,e1y=T[p+4]-ay,e1z=T[p+5]-az,e2x=T[p+6]-ax,e2y=T[p+7]-ay,e2z=T[p+8]-az;
    const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(det>-1e-12&&det<1e-12)continue;const inv=1/det;
    const sx=ox-ax,sy=oy-ay,sz=oz-az,u=(sx*px+sy*py+sz*pz)*inv;if(u<0||u>1)continue;const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=(dx*qx+dy*qy+dz*qz)*inv;if(v<0||u+v>1)continue;
    const t=(e2x*qx+e2y*qy+e2z*qz)*inv;if(t>1e-4&&t<best){best=t;back=det>0?1:0;if(any){HIT_DETPOS=back;return t;}}}}
  else{/* near child first */const l=k+1,r=a;const cl=(nb[l*6]+nb[l*6+3])*0.5*dx+(nb[l*6+1]+nb[l*6+4])*0.5*dy+(nb[l*6+2]+nb[l*6+5])*0.5*dz,cr=(nb[r*6]+nb[r*6+3])*0.5*dx+(nb[r*6+1]+nb[r*6+4])*0.5*dy+(nb[r*6+2]+nb[r*6+5])*0.5*dz;
   if(cl<cr){STK[sp++]=r;STK[sp++]=l;}else{STK[sp++]=l;STK[sp++]=r;}}}
 HIT_DETPOS=back;return best;}

// ---------------- worker ----------------
function hemi(n,seed){/* fixed cosine-weighted directions around +Z (Hammersley) */const D=new Float32Array(n*3);for(let i=0;i<n;i++){let b=0,f=0.5,j=i+1;while(j){b+=f*(j&1);j>>=1;f/=2;}const u=(i+0.5)/n,v=(b+seed)%1,r=Math.sqrt(u),ph=2*Math.PI*v;D[i*3]=r*Math.cos(ph);D[i*3+1]=r*Math.sin(ph);D[i*3+2]=Math.sqrt(Math.max(0,1-u));}return D;}
function work(W){const {nb,ni,tris,P,N,lo,hi,out,frontCCW,stat}=W;const AOD=hemi(AO_RAYS,0.37),SKD=hemi(SKY_RAYS,0.71);const busy=new Uint8Array(1);
 let rng=lo*2654435761>>>0;const rnd=()=>{rng^=rng<<13;rng>>>=0;rng^=rng>>>17;rng^=rng<<5;rng>>>=0;return rng/4294967296;};
 for(let v=lo;v<hi;v++){let nx=N[v*3],ny=N[v*3+1],nz=N[v*3+2];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
  const ox=P[v*3]+nx*EPS,oy=P[v*3+1]+ny*EPS,oz=P[v*3+2]+nz*EPS;
  // tangent frame, randomly rotated per vertex
  let tx,ty,tz;if(Math.abs(nx)<0.9){tx=0;ty=-nz;tz=ny;}else{tx=nz;ty=0;tz=-nx;}let tl=Math.hypot(tx,ty,tz);tx/=tl;ty/=tl;tz/=tl;let bx=ny*tz-nz*ty,by=nz*tx-nx*tz,bz=nx*ty-ny*tx;
  const ang=rnd()*6.2832,ca=Math.cos(ang),sa=Math.sin(ang);let ux=tx*ca+bx*sa,uy=ty*ca+by*sa,uz=tz*ca+bz*sa,wx=bx*ca-tx*sa,wy=by*ca-ty*sa,wz=bz*ca-tz*sa;
  let occ=0,backs=0;
  for(let i=0;i<AO_RAYS;i++){const a=AOD[i*3],b=AOD[i*3+1],c=AOD[i*3+2];const dx=ux*a+wx*b+nx*c,dy=uy*a+wy*b+ny*c,dz=uz*a+wz*b+nz*c;const t=trace(nb,ni,tris,ox,oy,oz,dx,dy,dz,AO_DIST,false);
   if(t<AO_DIST){const isBack=frontCCW?1-HIT_DETPOS:HIT_DETPOS;/* front face = the vertex-normal side */if(isBack)backs++;const f=t/AO_DIST;occ+=1-f*f;}}
  const aoOcc=occ/AO_RAYS,buried=backs>AO_RAYS*0.45;
  // sky: cosine rays around world +Y from the same origin
  let sky=0;for(let i=0;i<SKY_RAYS;i++){let dx=SKD[i*3],dy=SKD[i*3+2],dz=SKD[i*3+1];const dn=dx*nx+dy*ny+dz*nz;if(dn<0.05){/* into its own surface: mirror across the tangent plane */const k=2*dn-0.1;dx-=k*nx;dy-=k*ny;dz-=k*nz;const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;}const t=trace(nb,ni,tris,ox,oy,oz,dx,dy,dz,SKY_DIST,true);if(t<SKY_DIST)sky++;}
  const skyOcc=sky/SKY_RAYS;
  // sun
  let sun=0;const nd=nx*SUN[0]+ny*SUN[1]+nz*SUN[2];
  if(nd>0.01){for(let i=0;i<SUN_RAYS;i++){const j=0.022;/* ~1.3 deg */let dx=SUN[0]+(rnd()-0.5)*j,dy=SUN[1]+(rnd()-0.5)*j,dz=SUN[2]+(rnd()-0.5)*j;const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;
    const t=trace(nb,ni,tris,ox,oy,oz,dx,dy,dz,SUN_DIST,true);if(t<SUN_DIST)sun++;}sun/=SUN_RAYS;}
  out[v*4]=Math.round(Math.min(1,aoOcc)*255);out[v*4+1]=Math.round(sun*255);out[v*4+2]=Math.round(skyOcc*255);out[v*4+3]=buried?255:0;/* w: buried flag until the fill pass, then 255 (= baked) */
  if(((v-lo)&4095)===0)Atomics.store(stat,W.id,v-lo);}
 Atomics.store(stat,W.id,hi-lo);}

if(!isMainThread){const d=workerData;work({nb:new Float32Array(d.nb),ni:new Uint32Array(d.ni),tris:new Float32Array(d.tris),P:new Float32Array(d.P),N:new Float32Array(d.N),lo:d.lo,hi:d.hi,out:new Uint8Array(d.out),frontCCW:d.frontCCW,stat:new Int32Array(d.stat),id:d.id});parentPort.postMessage('done');}
else (async()=>{
 const root=path.join(__dirname,'..'),THREADS=+(process.env.THREADS||2);
 for(const key of process.argv.slice(2)){const t00=Date.now(),log=(...a)=>console.log(key,((Date.now()-t00)/1000).toFixed(1)+'s',...a);
  const dir=path.join(root,'models/valorant/maps',key),gf=path.join(dir,'scene.gltf'),g=JSON.parse(fs.readFileSync(gf,'utf8'));
  if(process.env.SPEC_ONLY){const bf=path.join(dir,'geometry-bake.bin'),bb=fs.readFileSync(bf),cnt={};for(const m of g.meshes)for(const p of m.primitives){const ai=p.attributes._BAKE;if(ai==null)continue;const a=g.accessors[ai],v=g.bufferViews[a.bufferView],mat=g.materials[p.material]||{},w=specW(mat.name||'',mat.alphaMode||'OPAQUE');cnt[w]=(cnt[w]||0)+a.count;for(let i=0;i<a.count;i++)bb[(v.byteOffset||0)+i*4+3]=w;}fs.writeFileSync(bf,bb);log('spec classes (w: verts)',JSON.stringify(cnt));continue;}
  // strip an earlier bake (re-runnable)
  const old=g.buffers.findIndex(b=>b.uri==='geometry-bake.bin');
  if(old>=0){const views=new Set();g.bufferViews.forEach((v,i)=>{if(v.buffer===old)views.add(i);});const accs=new Set();g.accessors.forEach((a,i)=>{if(views.has(a.bufferView))accs.add(i);});
   if(old!==g.buffers.length-1||[...views].some(i=>i<g.bufferViews.length-views.size)||[...accs].some(i=>i<g.accessors.length-accs.size))throw Error('bake buffer is not last; cannot strip');
   g.buffers.pop();g.bufferViews.length-=views.size;g.accessors.length-=accs.size;for(const m of g.meshes)for(const p of m.primitives)delete p.attributes._BAKE;}
  const bufs=g.buffers.map(b=>fs.readFileSync(path.join(dir,b.uri)));
  const acc=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3}[a.type],b=bufs[v.buffer],o=b.byteOffset+(v.byteOffset||0)+(a.byteOffset||0);return new C(b.buffer.slice(o,o+a.count*n*C.BYTES_PER_ELEMENT));};
  const prims=[];let NV=0,NT=0;
  for(const m of g.meshes)for(const p of m.primitives){const mat=g.materials[p.material]||{},name=mat.name||'',am=mat.alphaMode||'OPAQUE';const P=acc(p.attributes.POSITION),N=acc(p.attributes.NORMAL),I=acc(p.indices);
   let ext=0;{let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(let i=0;i<P.length;i+=3)for(let c=0;c<3;c++){if(P[i+c]<a[c])a[c]=P[i+c];if(P[i+c]>b[c])b[c]=P[i+c];}ext=Math.max(b[0]-a[0],b[1]-a[1],b[2]-a[2]);}
   const cast=am!=='BLEND'&&!NOCAST.test(name)&&!(am==='MASK'&&FOLIAGE.test(name))&&!FOLIAGE.test(name)&&ext<1500;
   prims.push({p,name,P,N,I,cast,v0:NV,w:specW(name,am)});NV+=P.length/3;if(cast)NT+=I.length/3;}
  if(process.env.LIMIT)log('LIMIT',process.env.LIMIT);
  log('verts',NV,'occluder tris',NT,'casting prims',prims.filter(q=>q.cast).length+'/'+prims.length);
  const T=new Float32Array(NT*9);let k=0,agree=0,tot=0;
  for(const q of prims){if(!q.cast)continue;const {P,N,I}=q;for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;T.set(P.subarray(a,a+3),k);T.set(P.subarray(b,b+3),k+3);T.set(P.subarray(c,c+3),k+6);k+=9;
    if((t%31)===0){const e1=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],e2=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],fn=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],vn=N[I[t]*3]*fn[0]+N[I[t]*3+1]*fn[1]+N[I[t]*3+2]*fn[2];if(vn>0)agree++;tot++;}}}
  const frontCCW=agree/tot>0.5;log('winding: (e1 x e2) agrees with vertex normal on',(100*agree/tot).toFixed(1)+'%');
  const bvh=buildBVH(T,NT);log('bvh nodes',bvh.nb.length/6);
  if(process.env.DIAG){/* DIAG='x,y,z;x,y,z': what the sun ray from each point hits first (name of the occluder) */const starts=[];let t0=0;for(const q of prims)if(q.cast){starts.push([t0,q.name]);t0+=q.I.length/3;}
   const nameOf=ti=>{let lo=0,hi=starts.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(starts[m][0]<=ti)lo=m;else hi=m-1;}return starts[lo][1];};
   for(const pt of process.env.DIAG.split(';')){const [x,y,z]=pt.split(',').map(Number);let ox=x,oy=y,oz=z,acc=0;const hits=[];for(let k=0;k<6;k++){const t=trace(bvh.nb,bvh.ni,bvh.tris,ox,oy,oz,SUN[0],SUN[1],SUN[2],SUN_DIST,false);if(t>=SUN_DIST)break;
     // find the hit triangle by brute force near the hit point
     const hx=ox+SUN[0]*t,hy=oy+SUN[1]*t,hz=oz+SUN[2]*t;let best=-1,bd=1e9;for(let i=0;i<NT;i++){const p=i*9;const cx=(bvh.tris[p]+bvh.tris[p+3]+bvh.tris[p+6])/3,cy=(bvh.tris[p+1]+bvh.tris[p+4]+bvh.tris[p+7])/3,cz=(bvh.tris[p+2]+bvh.tris[p+5]+bvh.tris[p+8])/3;const d=(cx-hx)**2+(cy-hy)**2+(cz-hz)**2;if(d<bd){bd=d;best=i;}}
     acc+=t;hits.push((acc).toFixed(1)+'m '+nameOf(bvh.ids[best])+' @'+[hx,hy,hz].map(v=>v.toFixed(1)).join(','));ox=hx+SUN[0]*0.05;oy=hy+SUN[1]*0.05;oz=hz+SUN[2]*0.05;}
    log('DIAG',pt,hits.join(' | ')||'sunlit');}
   continue;}
  const sab=a=>{const s=new SharedArrayBuffer(a.byteLength);new a.constructor(s).set(a);return s;};
  const P=new Float32Array(NV*3),N=new Float32Array(NV*3);for(const q of prims){P.set(q.P,q.v0*3);N.set(q.N,q.v0*3);}
  const sh={nb:sab(bvh.nb),ni:sab(bvh.ni),tris:sab(bvh.tris),P:sab(P),N:sab(N)},outS=new SharedArrayBuffer(NV*4),out=new Uint8Array(outS),statS=new SharedArrayBuffer(4*THREADS),stat=new Int32Array(statS);
  const LIM=process.env.LIMIT?Math.min(NV,+process.env.LIMIT):NV,step=Math.ceil(LIM/THREADS),ws=[];
  for(let i=0;i<THREADS;i++){const lo=i*step,hi=Math.min(LIM,lo+step);ws.push(new Promise((ok,no)=>{const w=new Worker(__filename,{workerData:{...sh,lo,hi,out:outS,frontCCW,stat:statS,id:i}});w.on('message',ok);w.on('error',no);}));}
  const tick=setInterval(()=>{let d=0;for(let i=0;i<THREADS;i++)d+=stat[i];log('traced',d+'/'+LIM,(100*d/LIM).toFixed(1)+'%');try{fs.writeFileSync('/tmp/bake_'+key+'.progress',d+'/'+LIM+'\n');}catch(e){}},30000);
  await Promise.all(ws);clearInterval(tick);log('traced all');
  // buried vertices: average of non-buried neighbours in the same primitive (a few passes), long-triangle sun softening
  let buried=0,fixed=0;
  for(const q of prims){const nv=q.P.length/3,I=q.I,adj=new Map();const lmax=new Float32Array(nv);
   for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const a=I[t+e],b=I[t+(e+1)%3];const L=Math.hypot(q.P[a*3]-q.P[b*3],q.P[a*3+1]-q.P[b*3+1],q.P[a*3+2]-q.P[b*3+2]);if(L>lmax[a])lmax[a]=L;if(L>lmax[b])lmax[b]=L;}
   const B=[];for(let i=0;i<nv;i++)if(out[(q.v0+i)*4+3])B.push(i);buried+=B.length;
   if(B.length){const isB=new Uint8Array(nv);for(const i of B)isB[i]=1;const nb=new Map();for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const a=I[t+e];if(!isB[a])continue;for(let f=0;f<3;f++)if(f!==e){if(!nb.has(a))nb.set(a,[]);nb.get(a).push(I[t+f]);}}
    for(let pass=0;pass<6;pass++){let any=false;for(const i of B){if(!isB[i])continue;let s=[0,0,0],n=0;for(const j of nb.get(i)||[])if(!isB[j]){const o=(q.v0+j)*4;s[0]+=out[o];s[1]+=out[o+1];s[2]+=out[o+2];n++;}
      if(n){const o=(q.v0+i)*4;out[o]=Math.round(s[0]/n);out[o+1]=Math.round(s[1]/n);out[o+2]=Math.round(s[2]/n);isB[i]=2;fixed++;any=true;}}for(const i of B)if(isB[i]===2)isB[i]=0;if(!any)break;}
    for(const i of B)if(isB[i]){const o=(q.v0+i)*4;out[o]=Math.min(out[o],128);/* isolated: hidden anyway; keep it mid */}}
   for(let i=0;i<nv;i++){const o=(q.v0+i)*4;out[o+3]=q.w;/* w = baked + spec class */const L=lmax[i];if(L>3){const w=Math.max(0.35,3/L);out[o+1]=Math.round(out[o+1]*w);}}}
  log('buried',buried,'filled',fixed);
  // histogram
  const h=[0,0,0].map(()=>new Uint32Array(5));for(let v=0;v<NV;v++)for(let c=0;c<3;c++)h[c][Math.min(4,out[v*4+c]>>6)]++;log('hist ao',[...h[0]].join(','),'sun',[...h[1]].join(','),'sky',[...h[2]].join(','));
  if(process.env.LIMIT){fs.writeFileSync('/tmp/bake_'+key+'.bin',out);log('LIMIT run: nothing written to the map');continue;}
  // write buffer + accessors
  const bi=g.buffers.length;g.buffers.push({uri:'geometry-bake.bin',byteLength:NV*4});
  for(const q of prims){const nv=q.P.length/3,vi=g.bufferViews.length;g.bufferViews.push({buffer:bi,byteOffset:q.v0*4,byteLength:nv*4,target:34962});const ai=g.accessors.length;g.accessors.push({bufferView:vi,componentType:5121,normalized:true,count:nv,type:'VEC4'});q.p.attributes._BAKE=ai;}
  fs.writeFileSync(path.join(dir,'geometry-bake.bin'),out);
  g.asset=Object.assign({},g.asset,{extras:Object.assign({},g.asset&&g.asset.extras,{bake:{tool:'work/bake_map_light.cjs',sun:[-34,28,-22],ao:AO_DIST,sky:SKY_DIST,rays:[AO_RAYS,SKY_RAYS,SUN_RAYS]}})});
  fs.writeFileSync(gf,JSON.stringify(g));log('written geometry-bake.bin',NV*4,'bytes');}
})().catch(e=>{console.error(e);process.exit(1);});
