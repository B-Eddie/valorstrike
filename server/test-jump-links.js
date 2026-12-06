// Jump links (Abyss navigation.json jumpLinks; motor.cjs leashGrid(...,links) / leashLink): the real motor + the real server world, leash ON.
//  1. Data: the links are node pairs 3-5 m apart whose nav adjacency is NOT linked (bots never path over them).
//  2. Leash: mid-gap points on a link segment pass with the links and fail without them; 2 m beside the segment, far below it and far above it do not.
//  3. Jump: a normal run-up (6.75 m/s, jump at a fixed distance before the ledge) lands on the far node of A Secret west (from A Link side)
//     and B Danger near end (from B Site), and the far end of B Danger; the same jump WITHOUT the corridor (links stripped) does not land.
//  4. Containment: a unit walking away from the segment at mid-gap height cannot go sideways beyond the corridor.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
import {loadWorld} from './src/world.js';
const here=path.dirname(fileURLToPath(import.meta.url)),Motor=createRequire(import.meta.url)('./src/motor.cjs');
const assets=k=>({fetch:async req=>{const f=path.join(here,'public/worlds',k,new URL(req.url).pathname.split('/').pop());return fs.existsSync(f)?new Response(fs.readFileSync(f)):new Response('',{status:404});}});
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m);}else console.log('ok  ',m);};
const W=await loadWorld(assets('abyss'),'abyss'),nav=W.nav,N=nav.nodes,links=nav.jumpLinks;
ok(Array.isArray(links)&&links.length===4,'abyss navigation.json has 4 jumpLinks');
for(const [a,b] of links){const L=Math.hypot(N[a][0]-N[b][0],N[a][2]-N[b][2]);ok(L>3&&L<5&&!nav.adj[a].includes(b)&&!nav.adj[b].includes(a),`link ${a}-${b}: ${L.toFixed(2)} m gap, not a nav edge`);}
const pub=JSON.parse(fs.readFileSync(path.join(here,'..','models/valorant/maps/abyss/navigation.json')));ok(JSON.stringify(pub.jumpLinks)===JSON.stringify(links),'models/ and server/public/worlds/ navigation.json agree on jumpLinks');
// 2. leash
const G1=Motor.leashGrid(N,nav.valid,nav.adj,links),G0=Motor.leashGrid(N,nav.valid,nav.adj);
const g=(x,z,y)=>W.ground(x,z,y);
for(const [a,b] of links){const A=N[a],B=N[b],mx=(A[0]+B[0])/2,mz=(A[2]+B[2])/2,my=Math.max(A[1],B[1])+.5,ux=(B[0]-A[0]),uz=(B[2]-A[2]),l=Math.hypot(ux,uz),px=-uz/l,pz=ux/l;
 ok(Motor.leashOk(G1,mx,mz,my,g)&&!Motor.leashOk(G0,mx,mz,my,g),`link ${a}-${b}: mid-gap passes with the corridor, fails without`);
 ok(!Motor.leashOk(G1,mx+px*2,mz+pz*2,my,g)&&!Motor.leashOk(G1,mx-px*2,mz-pz*2,my,g),`link ${a}-${b}: 2 m beside the segment is still off the footprint`);
 ok(!Motor.leashOk(G1,mx,mz,Math.min(A[1],B[1])-1.5,g)&&!Motor.leashOk(G1,mx,mz,Math.max(A[1],B[1])+2.5,g),`link ${a}-${b}: far below / far above the band is rejected`);}
// 3. jump sim (shared motor step, real world)
function sim(sx,sz,sy,tx,tz,jd,speed,hz=60){const P={x:sx,y:sy,z:sz,vx:0,vy:0,vz:0,ch:0,air:false},a=Math.atan2(tx-sx,tz-sz),ux=Math.sin(a),uz=Math.cos(a);let jumped=false;
 for(let n=0;n<hz*3;n++){const d=(P.x-sx)*ux+(P.z-sz)*uz,inp={x:ux,z:uz,speed,jump:!jumped&&d>=jd};if(inp.jump)jumped=true;if(P.air){const dx=tx-P.x,dz=tz-P.z,l=Math.hypot(dx,dz)||1;inp.x=dx/l;inp.z=dz/l;}
  Motor.step(P,inp,1/hz,W);if(jumped&&!P.air&&n>3)break;if(P.y<sy-12)break;}
 return {x:P.x,y:P.y,z:P.z,air:P.air,jumped,d:Math.hypot(P.x-tx,P.z-tz)};}
function tryLink(a,b,back,speed){const A=N[a],B=N[b],L=Math.hypot(B[0]-A[0],B[2]-A[2]),ux=(B[0]-A[0])/L,uz=(B[2]-A[2])/L,sx=A[0]-ux*back,sz=A[2]-uz*back,gy=W.ground(sx,sz,A[1]+.3);let best=null;
 for(let jd=Math.max(0,back-1);jd<=back+1.2;jd+=.05){const r=sim(sx,sz,gy,B[0],B[2],jd,speed);if(!r.air&&r.jumped&&r.d<.6&&Math.abs(r.y-B[1])<.5&&(!best||r.d<best.d))best={jd,...r};}return best;}
const leashOn=W.leash;
const cases=[['A Secret west from A Link (7472->7876)',7472,7876,3],['B Danger near end from B Site (89->90)',89,90,3],['B Danger far end (98->97)',98,97,3]];
for(const [lab,a,b,back] of cases){W.leash=leashOn;const r=tryLink(a,b,back,6.75);ok(!!r,`${lab}: a 6.75 m/s run-up jump lands on the far node with the leash on`+(r?` (err ${r.d.toFixed(2)} m, y ${r.y.toFixed(2)})`:''));
 const saved=W.leash;W.leash=(x,z,y,x0,z0)=>Motor.leashOk(G0,x,z,y,g,x0,z0);const r0=tryLink(a,b,back,6.75);ok(!r0,`${lab}: the same jump with the corridor stripped does NOT land (the old behaviour)`);W.leash=saved;}
// 4. containment: a unit on a link's mid-gap point pushed sideways stops at the corridor edge
{const [a,b]=links[2],A=N[a],B=N[b],l=Math.hypot(B[0]-A[0],B[2]-A[2]),ux=(B[0]-A[0])/l,uz=(B[2]-A[2])/l,px=-uz,pz=ux;let worst=0;
 for(const s of [1,-1]){const x0=(A[0]+B[0])/2,z0=(A[2]+B[2])/2,P={x:x0,y:Math.max(A[1],B[1])+.4,z:z0,vx:0,vy:0,vz:0,ch:0,air:true};
  for(let n=0;n<10;n++){Motor.step(P,{x:px*s,z:pz*s,speed:6.75},1/60,W);}worst=Math.max(worst,Math.abs((P.x-x0)*px+(P.z-z0)*pz));}
 ok(worst<=1.3,`sideways push from mid-gap stays within the corridor (${worst.toFixed(2)} m)`);}
console.log(fails?`${fails} FAILED`:'all passed');process.exit(fails?1:0);
