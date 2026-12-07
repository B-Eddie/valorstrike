// Page-grounding fall scan: replays the offline page's bot grounding rule (nmHeight = world.ground: first walkable
// collision surface below y+0.32, else the nav-node fallback) along every flat navigation edge between playable nodes
// and at every playable node, and reports where it lands a unit more than DROP m (default 1) below the edge's lower
// end (a hole in the collision under a walked path: the bot snaps through the floor). Each finding is classified with
// the render mesh: 'render' = an opaque render floor exists within 0.45 m of the nav height there (missing collision).
// Usage: node tools/eval-ground-drops.mjs [maps...]   (JSON=path writes the full report)
import fs from 'node:fs';import * as T from 'three';import {loadWorld} from '../src/world.js';import {loadRender} from './map-render.mjs';
process.chdir(new URL('..',import.meta.url).pathname);
const MAPS=['ascent','bind','breeze','haven','split','lotus','sunset','icebox','pearl','fracture','abyss'],DROP=+process.env.DROP||1;
const assets={fetch:async r=>new Response(await fs.promises.readFile('public'+new URL(r.url).pathname))};
const maps=process.argv.slice(2).length?process.argv.slice(2):MAPS,out={};
for(const key of maps){const w=await loadWorld(assets,key),N=w.nav.nodes,R=process.env.RENDER==='0'?null:loadRender(key),ray=new T.Ray();
 const renderFloor=(x,z,y)=>{if(!R)return null;ray.origin.set(x,y+.6,z);ray.direction.set(0,-1,0);let h=R.bvh.raycastFirst(ray,T.DoubleSide),g=0;while(h&&(Math.abs(h.face.normal.y)<.7||R.prims[R.triMat[h.faceIndex]].alpha==='BLEND')&&g++<6){ray.origin.y=h.point.y-.005;h=R.bvh.raycastFirst(ray,T.DoubleSide);}return h&&Math.abs(h.point.y-y)<.45?{y:+h.point.y.toFixed(2),mat:R.prims[R.triMat[h.faceIndex]].name}:null;};
 // cause: 'void' = no collision surface at all below the probe (ground's last resort: reference - 10 m);
 //        'step' = void, but a walkable collision floor within 0.7 m above the probe origin (a step up the probe ray starts under);
 //        'lower' = the probe found a walkable floor more than DROP m down (a hole in the floor the unit was on)
 const finds=[],seen=new Set(),note=(x,y,z,ref,kind,from,to,y0)=>{const k=Math.round(x*2)+','+Math.round(z*2);if(seen.has(k))return;seen.add(k);const rf=renderFloor(x,z,ref),below=w.rayN([x,y0+.33,z],[0,-1,0]),up=w.rayN([x,y0+1.03,z],[0,-1,0],.75);const cause=below?'lower':up&&up.normal&&Math.abs(up.normal[1])>.45?'step':'void';finds.push({kind,cause,at:[+x.toFixed(2),+y.toFixed(2),+z.toFixed(2)],nav:+ref.toFixed(2),render:rf,from,to});};
 let nodes=0,edges=0;
 // RULE=centre (default): the page's bot floor snap before the fix (nmGroundUnits: p.y = nmHeight(C,x,z,p.y+.01), centre ray only).
 // RULE=foot: the page's unit floor after the fix (nmUnitFloor = the shared motor's floorNear support: centre + 4 probes at 0.2 m,
 // then the 0.34 m ring when that is still over 0.45 m down; only when the centre drops more than 0.3 m; a 'nothing below' sentinel keeps y).
 // PAGE=1 gates each move with the page's blocked() rule (capsule r .45 at y, or a step up to y + .32 that stands clear).
 const RULE=process.env.RULE||'centre',PAGE=process.env.PAGE==='1';
 const foot=(x,z,y)=>{let f=w.ground(x,z,y+.05);for(const [ox,oz]of [[.2,0],[-.2,0],[0,.2],[0,-.2]])f=Math.max(f,w.ground(x+ox,z+oz,y+.05));if(f<y-.45)for(let k=0;k<8;k++){const q=k*Math.PI/4;f=Math.max(f,w.ground(x+Math.cos(q)*.34,z+Math.sin(q)*.34,y+.05));}return f;};
 const snap=(x,z,y)=>{const c=w.ground(x,z,y+.01);if(RULE!=='foot'||!(c<y-.3))return c;const f=foot(x,z,y),g=Math.max(c,f);return g<y-9.5?y:g;};
 const pageBlocked=(x,z,r,y)=>{if(!w.blocked(x,z,r,y,1.8))return false;const f=w.ground(x,z,y+.32);return !(f<=y+.32&&!w.blocked(x,z,r,y+.32,1.8));};
 for(const i of w.playable){nodes++;const n=N[i],g=snap(n[0],n[2],n[1]);if(g<n[1]-DROP)note(n[0],g,n[2],n[1],'node',i,null,n[1]+.01);}
 for(const a of w.playable)for(const b of w.nav.adj[a]){if(!w.allowed.has(b)||Math.abs(N[b][1]-N[a][1])>.5)continue;edges++;const A=N[a],B=N[b],l=Math.hypot(B[0]-A[0],B[2]-A[2]),s=Math.max(1,Math.ceil(l/.1)),lo=Math.min(A[1],B[1]);let y=snap(A[0],A[2],A[1]);
  for(let k=1;k<=s;k++){const t=k/s,x=A[0]+(B[0]-A[0])*t,z=A[2]+(B[2]-A[2])*t,y0=y+.01;if(PAGE&&pageBlocked(x,z,.45,y))break;y=snap(x,z,y);if(y<lo-DROP){note(x,y,z,A[1]+(B[1]-A[1])*t,'edge',a,b,y0);break;}}}
 out[key]=finds;const nr=finds.filter(f=>f.render).length,by={};for(const f of finds)by[f.cause]=(by[f.cause]||0)+1;console.log(key,'nodes',nodes,'edges',edges,'drops',finds.length,'(render floor present:',nr+')',JSON.stringify(by));
 for(const f of finds.filter(f=>f.cause!=='step').slice(0,30))console.log('  ',JSON.stringify(f));}
if(process.env.JSON)fs.writeFileSync(process.env.JSON,JSON.stringify(out,null,1));
