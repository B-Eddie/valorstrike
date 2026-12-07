// Render floor vs collision floor in a box of one map (holes reported by eye: "holes in the map floor"). Every playable nav node
// in the box is sampled on a 0.25 m grid (+-0.25 m) at its height:
//   render: first render surface below (from +0.6 m) within 0.45 m of the node, by class - opaque (an OPAQUE or MASK material,
//           not decal / foliage / glass / water), blend (only a BLEND / decal layer: the floor may draw see-through), none
//   coll:   the collision floor (world.ground from the node height) within 0.45 m
// Classes: ok (opaque render + collision), visual (collision but no opaque render floor: walkable, looks like a hole),
// missing (opaque render floor, no collision: a real hole to fall in), both (neither). Clusters (<= 2 m apart) are printed
// with the materials hit, then the first render surface under the nodes by material and glTF alphaMode (MASK floors draw
// alpha-tested at runtime: a blend-layer floor exported as MASK can draw see-through holes while its collision is whole).
// Usage: node tools/map-floor-compare.mjs map x0 x1 z0 z1
import fs from 'node:fs';import * as T from 'three';import {loadWorld} from '../src/world.js';import {loadRender} from './map-render.mjs';
process.chdir(new URL('..',import.meta.url).pathname);
const [key,x0,x1,z0,z1]=[process.argv[2],...process.argv.slice(3,7).map(Number)];
const assets={fetch:async r=>new Response(await fs.promises.readFile('public'+new URL(r.url).pathname))};
const w=await loadWorld(assets,key),R=loadRender(key),N=w.nav.nodes,ray=new T.Ray();
const skip=n=>/Decal|Floater|Glass|Water/i.test(n)||(/Plant(?!er)|Foliage|Leaf|Leaves|Fern|Shrub|Creeper|Bush|Flower|Ivy|Grass_M0_Cards/i.test(n)&&!/Blend|Floor|Stone|Tile|Brick/i.test(n));
const render=(x,z,y)=>{ray.origin.set(x,y+.6,z);ray.direction.set(0,-1,0);let h=R.bvh.raycastFirst(ray,T.DoubleSide),blend=null,g=0;
 while(h&&g++<8){const p=R.prims[R.triMat[h.faceIndex]];if(Math.abs(h.point.y-y)>.45&&h.point.y<y)break;if(Math.abs(h.face.normal.y)>.7&&Math.abs(h.point.y-y)<=.45){if(p.alpha!=='BLEND'&&!skip(p.name))return {c:'opaque',m:p.name};blend=blend||p.name;}ray.origin.y=h.point.y-.005;h=R.bvh.raycastFirst(ray,T.DoubleSide);}
 return blend?{c:'blend',m:blend}:{c:'none',m:null};};
const seen=new Set(),cnt={ok:0,visual:0,missing:0,both:0},bad=[],mats={};
for(const i of w.playable){const n=N[i];if(n[0]<x0||n[0]>x1||n[2]<z0||n[2]>z1)continue;for(const ox of [-.25,0,.25])for(const oz of [-.25,0,.25]){const x=+(n[0]+ox).toFixed(2),z=+(n[2]+oz).toFixed(2),k=x+','+z+','+Math.round(n[1]*2);if(seen.has(k))continue;seen.add(k);
 if(!ox&&!oz){ray.origin.set(x,n[1]+.6,z);ray.direction.set(0,-1,0);const h=R.bvh.raycastFirst(ray,T.DoubleSide);if(h){const p=R.prims[R.triMat[h.faceIndex]],mk=p.name+' ['+p.alpha+']';mats[mk]=(mats[mk]||0)+1;}}
 const r=render(x,z,n[1]),g=w.ground(x,z,n[1]+.05),coll=g>n[1]-.45;const c=r.c==='opaque'?(coll?'ok':'missing'):(coll?'visual':'both');cnt[c]++;if(c!=='ok')bad.push({c,x,z,y:+n[1].toFixed(2),m:r.m});}}
const G=[];for(const b of bad){let g=G.find(g=>g.c===b.c&&Math.abs(g.y-b.y)<1&&b.x>=g.x[0]-2&&b.x<=g.x[1]+2&&b.z>=g.z[0]-2&&b.z<=g.z[1]+2);if(!g){g={c:b.c,y:b.y,x:[b.x,b.x],z:[b.z,b.z],n:0,m:new Set()};G.push(g);}g.n++;g.x=[Math.min(g.x[0],b.x),Math.max(g.x[1],b.x)];g.z=[Math.min(g.z[0],b.z),Math.max(g.z[1],b.z)];if(b.m)g.m.add(b.m);}
console.log(key,'box',[x0,x1,z0,z1].join(','),'samples',seen.size,JSON.stringify(cnt));for(const g of G.sort((a,b)=>b.n-a.n).slice(0,15))console.log('  ',g.c.padEnd(8),'n',g.n,'x',g.x.join('..'),'z',g.z.join('..'),'y',g.y,[...g.m].slice(0,4).join(' | '));
console.log('  first surface under the nodes (material [alphaMode]):',Object.entries(mats).sort((a,b)=>b[1]-a[1]).slice(0,8).map(e=>e[1]+' '+e[0]).join('; '));
