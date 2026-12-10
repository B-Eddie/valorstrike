// Baked vertex occlusion for the native maps (look pass, 7 Dec 2026: "maps look fake next to real VALORANT").
// Real VALORANT maps are lightmapped: alleys, the floor under eaves and the foot of every wall are darker than the open
// sites; our maps were lit by one hemisphere + one sun with no occlusion, so every corner read flat. This bakes two
// occlusion terms per VERTEX of the existing export (no Blender re-export: NM_ZFIX triangle drops, detail.json splits,
// the chunk plan / pvs.json signature and build_packed_geometry all depend on the current vertex / triangle order) and
// appends them to scene.gltf as a custom attribute _AO (VEC4 UNSIGNED_BYTE normalized, own buffer geometry-NN.bin):
//   R = short-range ambient occlusion (cosine rays around the normal, AO_R m, linear falloff): contact darkening
//   G = sky occlusion (rays in a cos^SKY_LOBE lobe around +Y up to SKY_R m, weighted by the surface's own cosine; normalised by the
//       sky the surface could see at all, so an open wall is 0 like an open floor): alleys, eaves, interiors
//   B = specular mask by material name (SPEC below: metal / tech panels / glossy tile); A = blend-layer phase
//   (written by work/bake_blend_layers.py; this bake writes 0 = layer A: re-run that one after a re-bake).
//   --mask rewrites only B of an existing bake (no rays).
// Values are OCCLUSION (0 = open), so the GL default for a missing attribute (0,0,0,1) is a no-op in the shader.
// Every primitive gets the attribute (the sky dome 0): nmOptimizeScene groups by attribute set, a partial set would change
// the chunk plan and invalidate pvs.json. Occluders: opaque materials only (no MASK / decal / glass / foliage / wire / sky).
// Vertex AO on big triangles: each vertex casts from itself and from points on its adjacent triangles (1/3 towards the
// centroid, at most ONE_RING m), so its value stands for the area it is interpolated over, not one point.
// Re-runnable: a previous bake (asset.extras.vsAO) is stripped first. Run build_packed_geometry.cjs <map> afterwards.
//   node work/bake_vertex_ao.cjs <map> [--threads 3] [--ao 24] [--sky 24] [--dry]
const fs=require('fs'),path=require('path'),{Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const root=path.join(__dirname,'..'),req=n=>require(require.resolve(n,{paths:[path.join(root,'server')]}));
const AO_R=1.5,SKY_R=10,SKY_LOBE=4,OFF=.02,ONE_RING=1.0,MAXRING=4;
// Fibonacci hemisphere, cosine weighted (local z up)
function dirs(n){const o=new Float32Array(n*3),ga=Math.PI*(3-Math.sqrt(5));for(let i=0;i<n;i++){const r=Math.sqrt((i+.5)/n),a=i*ga;o[i*3]=r*Math.cos(a);o[i*3+1]=r*Math.sin(a);o[i*3+2]=Math.sqrt(Math.max(0,1-r*r));}return o;}
// zenith lobe (pdf ~ cos^k around +Y): overhead cover (eaves, roofs, interiors) counts, the walls of an open courtyard
// at low elevation do not (a cosine lobe to 24 m read every courtyard as 60 % covered and dimmed the whole map)
function dirsLobe(n,k){const o=new Float32Array(n*3),ga=Math.PI*(3-Math.sqrt(5));for(let i=0;i<n;i++){const z=Math.pow(1-(i+.5)/n,1/(k+1)),r=Math.sqrt(Math.max(0,1-z*z)),a=i*ga;o[i*3]=r*Math.cos(a);o[i*3+1]=r*Math.sin(a);o[i*3+2]=z;}return o;}
function hash(i){i=Math.imul(i^61^(i>>>16),9);i^=i>>>4;i=Math.imul(i,0x27d4eb2d);i^=i>>>15;return (i>>>0)/4294967296;}
if(!isMainThread){
 const THREE=req('three'),{MeshBVH}=req('three-mesh-bvh');const W=workerData,geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(W.pos),3));geo.setIndex(new THREE.BufferAttribute(new Uint32Array(W.idx),1));
 const bvh=MeshBVH.deserialize(W.bvh,geo,{setIndex:false});const ray=new THREE.Ray(),AD=dirs(W.nao),SD=dirsLobe(W.nsky,SKY_LOBE);
 const t=new THREE.Vector3(),b=new THREE.Vector3(),nv=new THREE.Vector3();
 function basis(n){const s=Math.abs(n.x)<.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);t.crossVectors(s,n).normalize();b.crossVectors(n,t);}
 function trace(O,no,n,sign,seed){nv.set(n[0]*sign,n[1]*sign,n[2]*sign);basis(nv);const rot=seed*Math.PI*2,c=Math.cos(rot),s=Math.sin(rot);let ao=0,near=0;
  for(let i=0;i<W.nao;i++){const lx=AD[i*3]*c-AD[i*3+1]*s,ly=AD[i*3]*s+AD[i*3+1]*c,lz=AD[i*3+2];const k=(i%no)*3;
   ray.origin.set(O[k]+nv.x*OFF,O[k+1]+nv.y*OFF,O[k+2]+nv.z*OFF);ray.direction.set(t.x*lx+b.x*ly+nv.x*lz,t.y*lx+b.y*ly+nv.y*lz,t.z*lx+b.z*ly+nv.z*lz);
   const h=bvh.raycastFirst(ray,THREE.DoubleSide,0,AO_R);if(h){ao+=1-h.distance/AO_R;if(h.distance<.05)near++;}}
  return [ao/W.nao,near/W.nao];}
 function sky(O,no,n,sign,seed){const nx=n[0]*sign,ny=n[1]*sign,nz=n[2]*sign,rot=seed*Math.PI*2,c=Math.cos(rot),s=Math.sin(rot);let tot=0,occ=0;
  for(let i=0;i<W.nsky;i++){const lx=SD[i*3]*c-SD[i*3+1]*s,lz=SD[i*3]*s+SD[i*3+1]*c,ly=SD[i*3+2];const w=lx*nx+ly*ny+lz*nz;if(w<=0)continue;tot+=w;const k=(i%no)*3;
   ray.origin.set(O[k]+nx*OFF,O[k+1]+ny*OFF,O[k+2]+nz*OFF);ray.direction.set(lx,ly,lz);if(bvh.raycastFirst(ray,THREE.DoubleSide,0,SKY_R))occ+=w;}
  return tot>0?occ/tot:0;}
 parentPort.on('message',m=>{const {O,C,N,ids,start}=m,n=C.length,out=new Uint8Array(n*2);
  for(let u=0;u<n;u++){const no=C[u],o=O.subarray(u*MAXRING*3+0,u*MAXRING*3+no*3+3),nn=[N[u*3],N[u*3+1],N[u*3+2]],seed=hash(ids[u]);const no1=no+1;
   let sign=1,[ao,near]=trace(o,no1,nn,1,seed);if(near>.6){const [ao2,near2]=trace(o,no1,nn,-1,seed);if(ao2<ao){ao=ao2;sign=-1;}}
   const sk=sky(o,no1,nn,sign,seed);out[u*2]=Math.round(Math.min(1,ao)*255);out[u*2+1]=Math.round(Math.min(1,sk)*255);}
  parentPort.postMessage({start,out},[out.buffer]);});
 return;
}
const args=process.argv.slice(2),key=args.find(a=>!a.startsWith('--')&&!/^\d+$/.test(a)),opt=(k,d)=>{const i=args.indexOf('--'+k);return i>=0?+args[i+1]:d;};
if(!key){console.error('usage: node work/bake_vertex_ao.cjs <map> [--threads 3] [--ao 24] [--sky 24] [--dry]');process.exit(1);}
const THREE=req('three'),{MeshBVH}=req('three-mesh-bvh');
const dir=path.join(root,'models/valorant/maps',key),file=path.join(dir,'scene.gltf');let g=JSON.parse(fs.readFileSync(file,'utf8'));
// strip a previous bake (appended at the end: accessors / views / buffer, recorded in asset.extras.vsAO)
const SPEC=[[/Glass|Monitor|Screen|SolarPanel|Chrome|Steel|Mirror/i,200],[/^(?:Metal|Tech|TechElement|KingdomTech|Teleporter|Elevator|Construction|AntennaeRooftop|SatelliteDish|ACUnit|Rainpipe|Vent)_|Metal(?!_M2_Trim_NonMetal)|Bronze|Brass|Copper|Gold/i,150],[/Marble|Polished|Ceramic|Tile_M7|Lacquer|Gloss/i,90],[/^Tile_|Tiles?(?!.*Grass)/i,40]];
function specOf(name){if(/NonMetal|Rough|Rust|Dirt|Grass|Moss|Decal|Floater|Cards/i.test(name))return 0;for(const [r,v] of SPEC)if(r.test(name))return v;return 0;}
const X=g.asset&&g.asset.extras&&g.asset.extras.vsAO;
if(args.includes('--mask')){/* rewrite only the spec mask (B) of an existing bake, in place */if(!X)throw Error('--mask needs an existing bake');const M=g.materials||[];const f=path.join(dir,g.buffers[X.buffers].uri),B=fs.readFileSync(f);let n=0;
 for(const me of g.meshes)for(const p of me.primitives){const a=g.accessors[p.attributes._AO],v=g.bufferViews[a.bufferView],sp=specOf((M[p.material]||{}).name||'');for(let i=0;i<a.count;i++)B[(v.byteOffset||0)+i*4+2]=sp;if(sp)n++;}
 fs.writeFileSync(f,B);console.log(key+': spec mask on',n,'primitives');process.exit(0);}
if(X){for(const me of g.meshes)for(const p of me.primitives)delete p.attributes._AO;const old=g.buffers.slice(X.buffers).map(b=>b.uri);g.accessors.length=X.accessors;g.bufferViews.length=X.views;g.buffers.length=X.buffers;delete g.asset.extras.vsAO;for(const u of old){try{fs.unlinkSync(path.join(dir,u));}catch(e){}}}
const bufs=g.buffers.map(b=>fs.readFileSync(path.join(dir,b.uri)));
const NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},TY={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array};
const acc=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],b=bufs[v.buffer],n=a.count*NC[a.type],C=TY[a.componentType],off=b.byteOffset+(v.byteOffset||0)+(a.byteOffset||0);return new C(b.buffer.slice(off,off+n*C.BYTES_PER_ELEMENT));};
const NOOCC=/Decal|Floater|Glass|Puddle|Plant(?!er)|Foliage|Leaf|Leaves|Vines|Ivy|Fern|Shrub|Bush|Creeper|Moss(?:Overgrowth)?Cards|Cards|Wires|Cable|Sky|Cloud|Water|Fog|Light(?:Beam|Shaft|Ray)|Volume/i;
const prims=[];g.meshes.forEach((me,mi)=>me.primitives.forEach((p,pi)=>{const mat=g.materials[p.material]||{},a=g.accessors[p.attributes.POSITION],ext=Math.max(...a.max.map((v,i)=>v-a.min[i]));
 const sky=ext>2000||/Sky/i.test(mat.name||'');prims.push({mi,pi,p,name:mat.name||'',count:a.count,sky,occ:!sky&&(mat.alphaMode||'OPAQUE')==='OPAQUE'&&!NOOCC.test(mat.name||'')});}));
// occluder BVH (shared memory: workers deserialize the same arrays)
let nv=0,nt=0;for(const q of prims)if(q.occ){nv+=q.count;nt+=g.accessors[q.p.indices].count/3;}
const posS=new SharedArrayBuffer(nv*12),idxS=new SharedArrayBuffer(nt*12),P=new Float32Array(posS),I=new Uint32Array(idxS);let vo=0,io=0;
for(const q of prims)if(q.occ){const pp=acc(q.p.attributes.POSITION),ii=acc(q.p.indices);P.set(pp,vo*3);for(let k=0;k<ii.length;k++)I[io+k]=ii[k]+vo;vo+=q.count;io+=ii.length;}
const t0=Date.now(),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setIndex(new THREE.BufferAttribute(I,1));
const bvh=new MeshBVH(geo,{useSharedArrayBuffer:true,maxLeafTris:8});const ser=MeshBVH.serialize(bvh,{cloneBuffers:false});
console.log(key+': occluders',prims.filter(q=>q.occ).length+'/'+prims.length,'prims',nt,'tris, BVH',((Date.now()-t0)/1000).toFixed(1)+'s');
const nth=opt('threads',3),nao=opt('ao',24),nsky=opt('sky',24),pool=[];
for(let i=0;i<nth;i++)pool.push(new Worker(__filename,{workerData:{pos:posS,idx:idxS,bvh:ser,nao,nsky}}));
function run(w,msg){return new Promise(res=>{w.once('message',res);w.postMessage(msg);});}
(async()=>{const out=[],t1=Date.now();let done=0,total=prims.reduce((s,q)=>s+q.count,0),stats={ao:0,sky:0,n:0};
 for(const q of prims){const n=q.count,R=new Uint8Array(n*4);out.push(R);if(q.sky){done+=n;continue;}
  const pp=acc(q.p.attributes.POSITION),nn=acc(q.p.attributes.NORMAL),ii=acc(q.p.indices);
  // dedupe by position (0.1 mm) + normal (~1 deg): UV-seam copies get one value
  const keyOf=v=>Math.round(pp[v*3]*1e4)+','+Math.round(pp[v*3+1]*1e4)+','+Math.round(pp[v*3+2]*1e4)+','+Math.round(nn[v*3]*60)+','+Math.round(nn[v*3+1]*60)+','+Math.round(nn[v*3+2]*60);
  const rep=new Int32Array(n),m=new Map();let nu=0;const uv=[];for(let v=0;v<n;v++){const k=keyOf(v);let u=m.get(k);if(u===undefined){u=nu++;m.set(k,u);uv.push(v);}rep[v]=u;}m.clear();
  // one-ring: up to MAXRING adjacent triangles per unique vertex (largest first)
  const ring=Array.from({length:nu},()=>[]);for(let t=0;t<ii.length;t+=3){const a=ii[t],b=ii[t+1],c=ii[t+2];const ar=Math.hypot(...(()=>{const ux=pp[b*3]-pp[a*3],uy=pp[b*3+1]-pp[a*3+1],uz=pp[b*3+2]-pp[a*3+2],vx=pp[c*3]-pp[a*3],vy=pp[c*3+1]-pp[a*3+1],vz=pp[c*3+2]-pp[a*3+2];return [uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];})());
   const cx=(pp[a*3]+pp[b*3]+pp[c*3])/3,cy=(pp[a*3+1]+pp[b*3+1]+pp[c*3+1])/3,cz=(pp[a*3+2]+pp[b*3+2]+pp[c*3+2])/3;for(const v of [a,b,c]){const L=ring[rep[v]];if(L.length<MAXRING*3)L.push([ar,cx,cy,cz]);}}
  const O=new Float32Array(nu*(MAXRING+1)*3),C=new Uint8Array(nu),N=new Float32Array(nu*3),ids=new Uint32Array(nu);
  for(let u=0;u<nu;u++){const v=uv[u],x=pp[v*3],y=pp[v*3+1],z=pp[v*3+2],base=u*MAXRING*3;O[base]=x;O[base+1]=y;O[base+2]=z;const L=ring[u].sort((p,q)=>q[0]-p[0]).slice(0,MAXRING-1);
   L.forEach((r,j)=>{let dx=r[1]-x,dy=r[2]-y,dz=r[3]-z;const d=Math.hypot(dx,dy,dz),s=d>0?Math.min(1/3,ONE_RING/d):0;O[base+3+j*3]=x+dx*s;O[base+4+j*3]=y+dy*s;O[base+5+j*3]=z+dz*s;});C[u]=L.length;
   const l=Math.hypot(nn[v*3],nn[v*3+1],nn[v*3+2])||1;N[u*3]=nn[v*3]/l;N[u*3+1]=nn[v*3+1]/l;N[u*3+2]=nn[v*3+2]/l;ids[u]=(Math.round(x*100)*73856093^Math.round(y*100)*19349663^Math.round(z*100)*83492791)>>>0;}
  ring.length=0;
  // O is laid out with stride MAXRING*3 per unique vertex (slot 0 = the vertex, then C[u] ring points)
  const res=new Uint8Array(nu*2),step=Math.max(500,Math.ceil(nu/(nth*4))),jobs=[];let next=0;
  await Promise.all(pool.map(async w=>{while(next<nu){const s=next,e=Math.min(nu,s+step);next=e;const r=await run(w,{O:O.slice(s*MAXRING*3,e*MAXRING*3+3),C:C.slice(s,e),N:N.slice(s*3,e*3),ids:ids.slice(s,e),start:s});res.set(r.out,r.start*2);}}));
  const sp=specOf(q.name);for(let v=0;v<n;v++){const u=rep[v];R[v*4]=res[u*2];R[v*4+1]=res[u*2+1];R[v*4+2]=sp;stats.ao+=res[u*2];stats.sky+=res[u*2+1];stats.n++;}
  done+=n;process.stdout.write('\r'+key+' '+(100*done/total).toFixed(1)+'% '+((Date.now()-t1)/1000).toFixed(0)+'s   ');}
 for(const w of pool)w.terminate();
 console.log('\n'+key+': mean ao',(stats.ao/stats.n/255).toFixed(3),'sky',(stats.sky/stats.n/255).toFixed(3),'bake',((Date.now()-t1)/1000).toFixed(0)+'s');
 if(args.includes('--dry'))return;
 const base={accessors:g.accessors.length,views:g.bufferViews.length,buffers:g.buffers.length},bi=g.buffers.length,uri='geometry-'+String(bi).padStart(2,'0')+'.bin';
 if(fs.existsSync(path.join(dir,uri)))throw Error(uri+' exists');let off=0;
 prims.forEach((q,k)=>{const R=out[k];g.bufferViews.push({buffer:bi,byteOffset:off,byteLength:R.length,target:34962});g.accessors.push({bufferView:g.bufferViews.length-1,componentType:5121,normalized:true,count:q.count,type:'VEC4'});q.p.attributes._AO=g.accessors.length-1;off+=R.length;});
 fs.writeFileSync(path.join(dir,uri),Buffer.concat(out.map(R=>Buffer.from(R.buffer))));g.buffers.push({uri,byteLength:off});
 g.asset=g.asset||{};g.asset.extras=Object.assign({},g.asset.extras,{vsAO:Object.assign(base,{tool:'work/bake_vertex_ao.cjs',aoR:AO_R,skyR:SKY_R,skyLobe:SKY_LOBE,nao,nsky})});
 fs.writeFileSync(file,JSON.stringify(g));console.log(key+': wrote',uri,(off/1e6).toFixed(1)+' MB; now: node work/build_packed_geometry.cjs '+key);
})();
