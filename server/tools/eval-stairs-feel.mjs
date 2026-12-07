// Stairs feel survey (user, 7 Dec 2026: "walking on stairs is buggy"): finds stair runs on each map's navigation (3+ consecutive
// playable nodes along one grid direction, each rising 0.1-0.3 m per node) and walks the shared motor (MOTOR=path to compare)
// up and down each run at rifle run speed (5.4 m/s) and walk speed (x0.6) at 60 fps, with the page's camera: eye = y + 1.6 +
// eyeOffset + vfCamDip (work/feel_runtime.js: a landing kicks a spring-damped dip; replicated here). Per pass:
//   air    frames the motor reports P.air (VALORANT keeps a walking capsule on the floor down stairs: no airborne frames)
//   land   landing events (each one = landing spread + a camera dip kick + the viewmodel landing animation on the page)
//   slow   lowest horizontal speed / target speed after the first 0.35 s (snagging on a riser)
//   jerk   largest per-frame change of the eye's vertical velocity (m/s; a smooth ramp-like eye stays small)
//   bounce largest eye move against the direction of travel within the run (m; going down, the eye rising again)
// Usage: node tools/eval-stairs-feel.mjs [runsPerMap] [maps...]
import fs from 'node:fs';import {createRequire} from 'node:module';import {loadWorld} from '../src/world.js';
process.chdir(new URL('..',import.meta.url).pathname);
const require=createRequire(import.meta.url),Motor=require(process.env.MOTOR||'../src/motor.cjs');
const MAPS=['ascent','bind','breeze','haven','split','lotus','sunset','icebox','pearl','fracture','abyss'];
const assets={fetch:async r=>new Response(await fs.promises.readFile('public'+new URL(r.url).pathname))};
const per=+process.argv[2]||12,maps=process.argv.slice(3).length?process.argv.slice(3):MAPS;
// page camera dip (vfCamDip), per frame
const camDip=()=>{const C={y:0,v:0,air:false};return (P,dt)=>{if(C.air&&!P.air)C.v-=.9*Math.min(1,P.landImpact||.5);C.air=!!P.air;const w=13.4;let left=Math.min(.1,Math.max(0,dt));while(left>1e-6){const h=Math.min(left,1/240);C.v+=(-w*w*C.y-2*w*C.v)*h;C.y+=C.v*h;left-=h;}if(Math.abs(C.y)<1e-5&&Math.abs(C.v)<1e-4)C.y=C.v=0;return Math.max(-.04,Math.min(0,C.y));};};
export function findRuns(w){const N=w.nav.nodes,key=new Map();for(const i of w.playable)key.set(Math.round(N[i][0]/.75)+','+Math.round(N[i][2]/.75)+','+Math.round(N[i][1]*4),i);
 const at=(gx,gz,y)=>{for(const dy of [0,1,-1,2,-2]){const i=key.get(gx+','+gz+','+(Math.round(y*4)+dy));if(i!=null&&Math.abs(N[i][1]-y)<.45)return i;}return -1;};
 const runs=[],used=new Set();
 for(const i of w.playable){if(used.has(i))continue;const n=N[i],gx=Math.round(n[0]/.75),gz=Math.round(n[2]/.75);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const chain=[i];let y=n[1];for(let k=1;k<12;k++){const j=at(gx+dx*k,gz+dz*k,y+.2);if(j<0)break;const r=N[j][1]-y;if(!(r>.1&&r<.3))break;chain.push(j);y=N[j][1];}
   if(chain.length>=4){chain.forEach(c=>used.add(c));runs.push(chain);break;}}}
 return runs;}
function pass(w,from,to,speed){const P={x:from[0],z:from[2],y:w.ground(from[0],from[2],from[1]+.3),vx:0,vz:0,vy:0},dip=camDip(),dx=to[0]-from[0],dz=to[2]-from[2],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,dir=Math.sign(to[1]-from[1]);
 let air=0,land=0,slow=1,jerk=0,bounce=0,best=-Infinity*dir,prevEye=null,prevV=null,t=0;const eyes=[];
 for(;t<L/speed+1.5;t+=1/60){const r=Motor.step(P,{x:ux,z:uz,speed},1/60,w);if(P.air)air++;if(r.landed)land++;const eye=P.y+1.6+(P.eyeOffset||0)+dip(P,1/60);eyes.push(eye);
  const along=(P.x-from[0])*ux+(P.z-from[2])*uz;if(along>=L-.2)break;
  if(t>.35){slow=Math.min(slow,Math.hypot(P.vx,P.vz)/speed);if(dir>0?eye>best:eye<best)best=eye;else bounce=Math.max(bounce,Math.abs(eye-best));}
  if(prevEye!=null){const v=(eye-prevEye)*60;if(prevV!=null&&t>.35)jerk=Math.max(jerk,Math.abs(v-prevV));prevV=v;}prevEye=eye;}
 return {air,land,slow:+slow.toFixed(2),jerk:+jerk.toFixed(2),bounce:+bounce.toFixed(3),reached:Math.hypot(P.x-to[0],P.z-to[2])<.5};}
export async function survey(key,w,limit=per){w=w||await loadWorld(assets,key);const N=w.nav.nodes,runs=findRuns(w),step=Math.max(1,Math.floor(runs.length/limit)),rows=[];
 for(let k=0;k<runs.length&&rows.length<limit;k+=step){const c=runs[k],a=N[c[0]],b=N[c[c.length-1]],ext=(p,q,e)=>{const l=Math.hypot(q[0]-p[0],q[2]-p[2]);return [p[0]+(p[0]-q[0])/l*e,p[1],p[2]+(p[2]-q[2])/l*e];};
  const lo=a,hi=b;if(w.blocked(lo[0],lo[2],.4,w.ground(lo[0],lo[2],lo[1]+.3),1.8)||w.blocked(hi[0],hi[2],.4,w.ground(hi[0],hi[2],hi[1]+.3),1.8))continue;
  const row={at:a.map(v=>+v.toFixed(2)),rise:+(b[1]-a[1]).toFixed(2),nodes:c.length};
  for(const [name,s] of [['run',5.4],['walk',5.4*.6]]){row['up_'+name]=pass(w,lo,hi,s);row['down_'+name]=pass(w,hi,lo,s);}rows.push(row);}
 return {key,runs:runs.length,rows};}
if(import.meta.url===`file://${process.argv[1]}`){const tot={};for(const key of maps){const r=await survey(key);const agg={};for(const row of r.rows)for(const k of Object.keys(row))if(typeof row[k]==='object'&&!Array.isArray(row[k])){const a=agg[k]||(agg[k]={air:0,land:0,slow:1,jerk:0,bounce:0,fail:0,n:0});const p=row[k];a.n++;a.air+=p.air;a.land+=p.land;a.slow=Math.min(a.slow,p.slow);a.jerk=Math.max(a.jerk,p.jerk);a.bounce=Math.max(a.bounce,p.bounce);a.fail+=p.reached?0:1;}
  console.log(key,'stair runs',r.runs,'walked',r.rows.length);for(const k in agg)console.log('  ',k.padEnd(10),JSON.stringify(agg[k]));
  if(process.env.V)for(const row of r.rows)console.log('    ',JSON.stringify(row));}}
