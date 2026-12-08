// Visuals vs hitboxes (user: "Fix map hitboxes, the visuals and the hitboxes dont fully match up"). From every playable
// nav node (STRIDE: one per STRIDE m cell) horizontal rays in 16 directions at body heights 0.3 / 1.0 / 1.6 m (MAX m long)
// are cast against
//   render:    the map's render meshes (scene.gltf), solid surfaces only: OPAQUE materials that are not foliage / decal /
//              glass / water / wires (map-render-walls NONSOLID) and not a triangle the foliage exclusion dropped on purpose
//              (collision-exclude.bin: plants are walk- and shoot-through as in VALORANT); other surfaces are passed through
//   collision: the built server world (server/public/worlds/<map>: collision.bin - exclusion + collision-patch.bin), the
//              mesh players, bots and bullets hit (player clips of the motor are movement-only and not counted)
// and a ray is a mismatch when one hit is more than TOL m nearer than the other:
//   pass (a): a solid render surface with no collision there -> players walk and shoot through a visible wall / prop.
//             src: 'name' = the object was left out of collision.bin by the exporter's object-name filter
//   wall (b): collision with no solid render surface there -> an invisible wall. src: 'patch' (collision-patch.bin: void-fill
//             boxes, restored walls), 'soft' (collision on a drawn see-through / foliage / decal material: mat names it),
//             'none' (no render surface at all within 3 cm)
// Mismatch points are clustered (0.5 m voxels, 26-neighbourhood, per class) and ranked by how many nav nodes see them.
// Usage: node tools/map-hitbox-compare.mjs [maps...]   env: STRIDE (1), MAX (6), TOL (0.25), TOP (12), JSON=file (append)
import fs from 'node:fs';import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';import {loadWorld} from '../src/world.js';
import {loadRender,root} from './map-render.mjs';process.chdir(new URL('..',import.meta.url).pathname);
const ALL=['ascent','bind','haven','split','lotus','breeze','sunset','icebox','pearl','fracture','abyss'];
const STRIDE=+(process.env.STRIDE||1),MAX=+(process.env.MAX||6),TOL=+(process.env.TOL||.25),TOP=+(process.env.TOP||12),HEIGHTS=[.3,1,1.6];
const assets={fetch:async r=>new Response(await fs.promises.readFile('public'+new URL(r.url).pathname))};
const vk=(A,i)=>Math.round(A[i*3]*1000)+','+Math.round(A[i*3+1]*1000)+','+Math.round(A[i*3+2]*1000),tkey=(A,a,b,c)=>[vk(A,a),vk(A,b),vk(A,c)].sort().join('|');
const bvhOf=(pos,idx)=>{if(!idx.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(idx,1));return new MeshBVH(g,{maxLeafTris:12,maxDepth:64});};
// keys of the triangles collision-exclude.bin drops (foliage on purpose), and the collision-patch.bin triangles as a BVH
function sideSets(key){const dir=root(key),excl=new Set();let patch=null;
 if(fs.existsSync(dir+'collision-exclude.bin')){const b=fs.readFileSync(dir+'collision.bin'),nv=b.readUInt32LE(0),ni=b.readUInt32LE(4),p=new Float32Array(b.buffer,b.byteOffset+8,nv*3),I=new Uint32Array(b.buffer,b.byteOffset+8+nv*12,ni);
  const ex=fs.readFileSync(dir+'collision-exclude.bin'),n=ex.readUInt32LE(0);for(let r=0;r<n;r++){const t0=ex.readUInt32LE(4+r*8),m=ex.readUInt32LE(8+r*8);for(let t=t0;t<t0+m;t++)excl.add(tkey(p,I[t*3],I[t*3+1],I[t*3+2]));}}
 if(fs.existsSync(dir+'collision-patch.bin')){const q=fs.readFileSync(dir+'collision-patch.bin'),pv=q.readUInt32LE(0),pi=q.readUInt32LE(4);patch=bvhOf(new Float32Array(q.buffer.slice(q.byteOffset+8,q.byteOffset+8+pv*12)),new Uint32Array(q.buffer.slice(q.byteOffset+8+pv*12,q.byteOffset+8+pv*12+pi*4)));}
 return {excl,patch};}
// how a material draws at runtime (work/native_maps_runtime.js nmPrepareScene: nmTerrain, nmDecalStyle, nmFoliageCut,
// nmSolidCut): 'solid' (incl. glass panes and crystal "GlassShard" props, which draw opaque), 'soft' (alpha-tested /
// blended / decal layer: see-through in places), 'fx' (water, sky, vista, light shafts: never a hitbox)
const FX=/Water|Sky|Cloud|Vista|Backdrop|LightCone|Godray|Volumetric|Smoke|Fog|LightShaft|Particle|Emissive|^Lights?_\d|LightBlocker|Sconce|Lamp|Bulb|Lantern/i,OVERLAY=/Puddle|TireTrack|BloodCard|Wires\w*Mask/i,
 FOL=/Plant(?!er)|Vines|Foliage|Leaf|Leaves|Fern|Shrub|Creeper|Bush|MossOvergrowth|Flower|Ivy|Canopy|TreeCard|Conifer|Arborvitae|Palm|Bonsai|Bananna|Agave|Cabbage|Jasmine|Philodendron|MorningGlory|Cables/i,
 FOLNOT=/Blend|Trunk|Bark|Planter|Wall|Floor|Stone|Rock|Tile|Brick|Plaster|Mural|Decal|Floater|Light|Lamp|Glass|Sack|Graffiti|Vista_2_M1/i,
 TERRAIN=/Floor|Ground|(?:Stone|Brick|Dirt|Gravel|Tile|Grass|Jam|Stairs).*Grass|Grass.*Stone|Blendable.*Gravel|^Grass_M\d+_/i,TERRAIN_SURF=/^(?:[A-Za-z]+_)+_?M\d+_\w*(?:Grass|Moss|Blend)|^[A-Za-z]*Grass_M\d+_/i,
 CUTNOT=/Plant(?!er)|Vines|Foliage|Leaf|Leaves|Fern|Shrub|Creeper|Bush|MossOvergrowth|Flower|Ivy|Canopy|TreeCard|Conifer|Cards|Decal|Floater/i;
export function drawClass(key,R){const ts=(()=>{try{return JSON.parse(fs.readFileSync(root(key)+'texstats.json')).t;}catch{return {};}})();
 return R.prims.map(p=>{const n=p.name,img=p.tex!=null?R.g.images[R.g.textures[p.tex].source]:null,e=img&&ts[img.uri.replace(/^textures\//,'')],minA=e?e[4]:255,cut=e?e[6]:0;
  if(FX.test(n))return 'fx';const terrain=TERRAIN.test(n)&&!/Cards|Decal|Floater/i.test(n);
  if(p.alpha==='BLEND')return terrain?'solid':'soft';
  if((OVERLAY.test(n)||/Decal|Floater/i.test(n))&&minA<250)return 'soft';
  if(p.alpha==='MASK')return terrain||(TERRAIN_SURF.test(n)&&!CUTNOT.test(n))?'solid':'soft';
  if(cut>=.02&&FOL.test(n)&&!FOLNOT.test(n))return 'soft';return 'solid';});}
export async function scan(key,{R=null,w=null}={}){w=w||await loadWorld(assets,key);R=R||loadRender(key);const S=sideSets(key),N=w.nav.nodes,ray=new T.Ray(),cls=drawClass(key,R),P=R.pos,I=R.index;
 const tgt={point:new T.Vector3(),distance:0},V=new T.Vector3(),excl=t=>S.excl.size&&S.excl.has(tkey(P,I[t*3],I[t*3+1],I[t*3+2]));
 // first solid render hit (soft / glass / fx layers and deliberately excluded foliage triangles are passed through)
 const renderHit=(o,d)=>{ray.origin.copy(o);ray.direction.copy(d);let best=null;for(const h of R.bvh.raycast(ray,T.DoubleSide,0,MAX)){if(best&&h.distance>=best.distance)continue;const k=R.triMat[h.faceIndex];if(cls[k]==='solid'&&!excl(h.faceIndex))best=h;}
   return best&&{d:best.distance,p:best.point,m:R.prims[R.triMat[best.faceIndex]].name};};
 const collHit=(o,d)=>{const h=w.rayN([o.x,o.y,o.z],[d.x,d.y,d.z],MAX);return h?h.distance:Infinity;};
 const renderAt=p=>{const r=R.bvh.closestPointToPoint(V.copy(p),tgt,0,.03);if(!r||r.distance>.03)return null;return r.faceIndex;};
 const patchAt=p=>{if(!S.patch)return false;const r=S.patch.closestPointToPoint(V.copy(p),tgt,0,.03);return !!r&&r.distance<=.03;};
 const dirs=[];for(let i=0;i<16;i++){const a=i*Math.PI/8;dirs.push(new T.Vector3(Math.cos(a),0,Math.sin(a)));}
 const used=new Set(),pts=[];let rays=0,nodes=0;const o=new T.Vector3();
 for(const i of w.playable){const n=N[i],ck=Math.floor(n[0]/STRIDE)+','+Math.floor(n[2]/STRIDE)+','+Math.round(n[1]);if(used.has(ck))continue;used.add(ck);nodes++;
  for(const hgt of HEIGHTS)for(const [di,d] of dirs.entries()){o.set(n[0],n[1]+hgt,n[2]);rays++;const r=renderHit(o,d),c=collHit(o,d),rd=r?r.d:Infinity;
   if(rd<c-TOL)pts.push({c:'pass',x:r.p.x,y:r.p.y,z:r.p.z,n:i,m:r.m,src:'name',h:hgt,di});
   else if(c<rd-TOL){const p=o.clone().addScaledVector(d,c);let src='none',m='';if(patchAt(p))src='patch';else{const f=renderAt(p);if(f!=null){const k=R.triMat[f];src=cls[k]==='solid'?(excl(f)?'excl':'solid'):cls[k];m=R.prims[k].name;}}pts.push({c:'wall',x:p.x,y:p.y,z:p.z,n:i,m,src,h:hgt,di});}}}
 // clusters: 0.5 m voxels, 26-neighbour union per class
 const vox=new Map(),vk=(c,a,b,e)=>c+':'+a+','+b+','+e;for(const p of pts){const k=vk(p.c,Math.floor(p.x*2),Math.floor(p.y*2),Math.floor(p.z*2));(vox.get(k)||vox.set(k,[]).get(k)).push(p);}
 const done=new Set(),G=[];for(const k of vox.keys()){if(done.has(k))continue;done.add(k);const q=[k],P=[];while(q.length){const u=q.pop();P.push(...vox.get(u));const [c,r]=u.split(':'),[a,b,e]=r.split(',').map(Number);
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){const v=vk(c,a+dx,b+dy,e+dz);if(vox.has(v)&&!done.has(v)){done.add(v);q.push(v);}}}
  const cnt=f=>{const o={};for(const p of P){const s=f(p);if(s)o[s]=(o[s]||0)+1;}return Object.entries(o).sort((a,b)=>b[1]-a[1]);},ext=a=>[Math.min(...P.map(p=>p[a])),Math.max(...P.map(p=>p[a]))].map(v=>+v.toFixed(1));
  G.push({c:P[0].c,nodes:new Set(P.map(p=>p.n)).size,rays:P.length,x:ext('x'),y:ext('y'),z:ext('z'),src:cnt(p=>p.src).map(e=>e[0]+':'+e[1]).join(' '),mat:cnt(p=>p.m).slice(0,3).map(e=>e[0]+':'+e[1]).join(' | '),hgt:cnt(p=>p.h).map(e=>e[0]+':'+e[1]).join(' ')});}
 G.sort((a,b)=>b.nodes-a.nodes||b.rays-a.rays);
 const sum={map:key,nodes,rays,pass:pts.filter(p=>p.c==='pass').length,wall:pts.filter(p=>p.c==='wall').length};
 for(const s of ['patch','soft','fx','solid','excl','none'])sum['wall_'+s]=pts.filter(p=>p.c==='wall'&&p.src===s).length;
 sum.clusters5=G.filter(g=>g.nodes>=5).length;return {sum,G,pts};}
if(import.meta.url===`file://${process.argv[1]}`){for(const k of (process.argv.slice(2).length?process.argv.slice(2):ALL)){const t=Date.now(),r=await scan(k);console.log(JSON.stringify(r.sum),((Date.now()-t)/1000).toFixed(0)+'s');
 for(const g of r.G.slice(0,TOP))console.log('  ',g.c.padEnd(4),'nodes',String(g.nodes).padStart(4),'rays',String(g.rays).padStart(5),'x',g.x.join('..'),'y',g.y.join('..'),'z',g.z.join('..'),'h['+g.hgt+']',g.src,'|',g.mat);
 if(process.env.JSON)fs.appendFileSync(process.env.JSON,JSON.stringify({sum:r.sum,top:r.G.slice(0,40)})+'\n');}}
