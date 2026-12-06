// Abyss nav patch (run AFTER work/refine_native_collision.js abyss, which regenerates navigation.json from the unfiltered export):
//   STEP_TOL=0.2 node work/refine_native_collision.js abyss && node work/nav_patch_abyss.cjs
//   (BRIDGE is not used for Abyss; STEP_TOL=0.2 is the stair-ramp fix.)  Idempotent: skips patches already listed in nav.patches.
// Why: the exporter (work/export_native_map.py) dropped a strip of real floor, so the Mid Bend platform (a 44-node island at y 8.0,
// x -28.75..-25 z 13.5..18.75) was cut off from the Mid walkway at y 8.0 east of it, in the unfiltered export too. The capsule
// filter / BRIDGE / STEP_TOL cannot help because the nodes do not exist. This tool ADDS the missing lattice nodes (same 0.75 m
// lattice, same floor / roof / wall-clearance tests as the exporter, same capsule test as the refine step) and links them to
// their lattice neighbours only where a bot can walk: step <= 0.6 m, clear at knee / chest / head height, floor continuous
// (<= 0.32 m rise per 0.18 m, the runtime's nmSegDrop rule), capsule clear. New nodes are appended (existing indices unchanged).
// NOT patched (documented, need a jump the bots cannot make): B Danger (8-node plank, 3 m void gaps each end) and A Secret
// (ledge strip with a 3 m void gap to A Link and ~4 m to A Site): no floor exists in the collision or the render mesh there.
// JUMP LINKS (done): work/nav_jumplinks_abyss.cjs adds navigation.json jumpLinks + leash corridors in the shared motor so HUMANS can jump these gaps; bots still do not path over them.
// JUMP STUDY (Dec 2026, real motor + server world, leash off): all four gaps are PHYSICALLY jumpable (node-to-node 3.75-3.82 m, B Danger far end 3.75 m, A Secret east end 4.5 m;
// level reach at 6.75 m/s is 4.55 m, 0.675 s airtime; simulated run-jumps land within 0.1 m of the far node at 6.75 and 5.4 m/s, both directions). But the shared motor LEASH (motor.cjs leashOk,
// world.js leash) keeps every unit within ~1.5 m of a nav node, so the mid-gap capsule is rejected (vx -> 0 at the ledge, unit falls back) for bots AND humans. A jump link therefore needs (1) leash
// corridors along flagged links in the shared motor / nmLeash, (2) jump execution in server bots (simulation.js) and page bots, (3) costed edges in path.js, nmPath and the worker mirror. No walkable
// or droppable route exists (nearest reachable node is 3.75 m away, no node above within horizontal reach), so no one-way drop edges are valid either.
const fs=require('fs'),vm=require('vm'),path=require('path');const root=path.join(__dirname,'..');
const T=require(path.join(root,'server/node_modules/three/build/three.cjs')),ctx={THREE:T,console,window:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'vendor/three-mesh-bvh.umd.js'),'utf8'),ctx);
const src=fs.readFileSync(path.join(__dirname,'native_maps_runtime.js'),'utf8'),a0=src.indexOf('var NM_Q='),z0=src.indexOf('{const b=blocked',a0);vm.runInContext(src.slice(a0,z0)+'\nthis.checkCapsule=nmBlocked;',ctx);
const key='abyss',dir=path.join(root,'models/valorant/maps',key),pub=path.join(root,'server/public/worlds',key);
const nav=JSON.parse(fs.readFileSync(path.join(dir,'navigation.json'))),meta=JSON.parse(fs.readFileSync(path.join(dir,'map.json')));
const bytes=fs.readFileSync(path.join(dir,'collision.bin')),nv=bytes.readUInt32LE(0),ni=bytes.readUInt32LE(4),g=new T.BufferGeometry();
g.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes.buffer,bytes.byteOffset+8,nv*3),3));g.setIndex(new T.BufferAttribute(new Uint32Array(bytes.buffer,bytes.byteOffset+8+nv*12,ni),1));
const bvh=new ctx.MeshBVHLib.MeshBVH(g,{maxLeafTris:12,maxDepth:64,strategy:ctx.MeshBVHLib.CENTER}),C={bvh},CR=+meta.capsuleR||.455;
const ray=(o,d,len)=>{const h=bvh.raycastFirst(new T.Ray(new T.Vector3(o[0],o[1],o[2]),new T.Vector3(d[0],d[1],d[2])),T.DoubleSide);return h&&h.distance<=len?h:null;};
const DIRS=[...Array(8)].map((_,k)=>[Math.cos(k*Math.PI/4),0,Math.sin(k*Math.PI/4)]);
// PATCHES: lattice box + floor band; every lattice cell with floor in [y0,y1] that passes the exporter's node tests becomes a node
const PATCHES=[{name:'abyss-mid-bend',x:[-28.75,-19.75],z:[19.5,26.25],y:[7.6,8.5],lat:[-28.75,13.5]}];
nav.patches=nav.patches||[];const N0=nav.nodes.length;
const walk=(p,q)=>{/* floor continuity + capsule along p->q, as nmSegDrop */const d=Math.hypot(q[0]-p[0],q[2]-p[2]),st=Math.max(1,Math.ceil(d/.18));let y=p[1];for(let k=1;k<=st;k++){const x=p[0]+(q[0]-p[0])*k/st,z=p[2]+(q[2]-p[2])*k/st,h=ray([x,y+.5,z],[0,-1,0],1.2);if(!h)return false;const fy=y+.5-h.distance+.015;if(fy-y>.321||ctx.checkCapsule(C,x,z,.45,Math.max(y,fy)+.32))return false;y=fy;}return true;};
for(const P of PATCHES){if(nav.patches.includes(P.name)){console.log(P.name,'already applied');continue;}
 const idx=new Map(),key2=(x,z)=>Math.round((x-P.lat[0])/.75)+','+Math.round((z-P.lat[1])/.75);
 nav.nodes.forEach((p,i)=>{if(p[0]>=P.x[0]-.8&&p[0]<=P.x[1]+.8&&p[2]>=P.z[0]-.8&&p[2]<=P.z[1]+.8&&p[1]>=P.y[0]-.5&&p[1]<=P.y[1]+.5)(idx.get(key2(p[0],p[2]))||idx.set(key2(p[0],p[2]),[]).get(key2(p[0],p[2]))).push(i);});
 const added=[];
 for(let x=P.x[0];x<=P.x[1]+1e-6;x+=.75)for(let z=P.lat[1]+Math.ceil((P.z[0]-P.lat[1])/.75)*.75;z<=P.z[1];z+=.75){
  const k=key2(x,z);if(idx.has(k)&&idx.get(k).some(i=>Math.abs(nav.nodes[i][1]-(P.y[0]+P.y[1])/2)<1))continue;
  const h=ray([x,P.y[1]+.3,z],[0,-1,0],P.y[1]-P.y[0]+.6);if(!h||h.face.normal.y<.45)continue;const y=P.y[1]+.3-h.distance;
  if(ray([x,y+.12,z],[0,1,0],1.7))continue;if(DIRS.some(d=>[.65,1.4].some(hh=>ray([x,y+hh,z],d,.36))))continue;
  if(ctx.checkCapsule(C,x,z,CR,y+.015))continue;
  const i=nav.nodes.length;nav.nodes.push([+x.toFixed(4),+(y+.015).toFixed(4),+z.toFixed(4)]);nav.adj.push([]);nav.valid.push(true);idx.set(k,[...(idx.get(k)||[]),i]);added.push(i);}
 let edges=0;for(const a of added){const pa=nav.nodes[a],ka=key2(pa[0],pa[2]).split(',').map(Number);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])for(const b of idx.get((ka[0]+dx)+','+(ka[1]+dz))||[]){if(b===a)continue;const pb=nav.nodes[b];
   if(!nav.valid[b]||Math.abs(pb[1]-pa[1])>.6)continue;
   const A=[pa[0],pa[1]+.85,pa[2]],D=[pb[0]-pa[0],pb[1]-pa[1],pb[2]-pa[2]],L=Math.hypot(...D),Dn=D.map(v=>v/L);
   if(ray(A,Dn,L)||!walk(pa,pb)||!walk(pb,pa))continue;
   if(!nav.adj[a].includes(b)){nav.adj[a].push(b);edges++;}if(!nav.adj[b].includes(a)){nav.adj[b].push(a);edges++;}}}
 nav.patches.push(P.name);console.log(P.name,'added',added.length,'nodes',edges,'directed edges; indices',N0,'..',nav.nodes.length-1);}
// re-validate reachability exactly as refine_native_collision.js does
const seen=new Set([nav.spawnNodes[0]]),q=[...seen];while(q.length){const i=q.pop();for(const j of nav.adj[i])if(!seen.has(j)){seen.add(j);q.push(j);}}
nav.validation.attackerToDefender=seen.has(nav.spawnNodes[1]);nav.validation.reachable=seen.size;nav.validation.nodes=nav.nodes.length;nav.validation.capsuleClear=nav.valid.filter(Boolean).length;meta.navigationValidation=nav.validation;
fs.writeFileSync(path.join(dir,'navigation.json'),JSON.stringify(nav));fs.writeFileSync(path.join(dir,'map.json'),JSON.stringify(meta));
if(fs.existsSync(pub)){fs.copyFileSync(path.join(dir,'navigation.json'),path.join(pub,'navigation.json'));fs.copyFileSync(path.join(dir,'map.json'),path.join(pub,'map.json'));}
/* server/tools/spawn-zones.json is keyed by node count (zoneOf ignores a mismatch -> test-spawn-barriers fails): the appended nodes are Mid Bend, a neutral area, so pad the zone string with N */
{const zf=path.join(root,'server/tools/spawn-zones.json'),Z=JSON.parse(fs.readFileSync(zf,'utf8')),A=Z[key];if(A&&A.zone.length<nav.nodes.length&&A.zone.length===A.nodes){A.zone+='N'.repeat(nav.nodes.length-A.zone.length);A.nodes=nav.nodes.length;fs.writeFileSync(zf,JSON.stringify(Z));console.log('spawn-zones.json abyss padded to',A.nodes);}}
console.log(nav.validation);
