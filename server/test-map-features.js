// Headless player-level check of every interactive map feature on all 11 maps.
// Each rope: walking into the rope without Use does not attach; Use (F) grabs it, F released, W looking up climbs to the ledge, W looking down slides back down; measured rise / drop.
// Each zipline: player mounts at an end (Use / auto-attach) and is carried to the far end; measured travel, time, speed.
// Each door: player uses it or shoots it from the map; measured open/close state, blocking and player crossing.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {loadWorld} from './src/world.js';import {SpikeSimulation} from './src/spike.js';import Motor from './src/motor.cjs';
const Here=new URL('.',import.meta.url).pathname;process.chdir(Here);
const Doors=createRequire(import.meta.url)('../vendor/doors.cjs');
const assets={fetch:async r=>new Response(await fs.promises.readFile('public'+new URL(r.url).pathname))};
const MAPS=(process.env.FEATURE_MAPS||'abyss,ascent,bind,breeze,fracture,haven,icebox,lotus,pearl,split,sunset').split(',');
const DT=.05;const rows=[];const fails=[];
let seq=1;
function fresh(w,key){const s=new SpikeSimulation(w,'five',key,()=>.5);const a=s.add('P');s.add('B');s.start(false);s.buy=0;/* keep the second unit alive (both teams present: no round-end freeze) and idle at spawn */return {s,a};}
function put(s,u,x,y,z){Object.assign(u,{x,y,z,vx:0,vy:0,vz:0,air:false,rope:0,ropeT:0,ropeOut:null,ropeAt:null,ropeCd:0,zip:0,zipT:0,zipDir:0,zipS:0,zipAt:null,zipCd:0,ch:0,live:true,alive:true,hp:100,wedged:0,fallTop:y,fallY:y});u.seq=seq++;s.command(u,{t:'in',seq:seq++,r:u.look||0,p:0,f:0,s:0});}
function cmd(s,u,m){s.command(u,{t:'in',seq:seq++,r:u.look,p:0,f:0,s:0,...m});s.step(DT);}
function stepIn(s,u,m,n){for(let i=0;i<n;i++){if(!u.alive)break;s.command(u,{t:'in',seq:seq++,r:u.look,p:0,f:0,s:0,...m});s.step(DT);}}
function record(map,kind,name,where,ok,detail,extra={}){rows.push({map,kind,name,where,ok,detail,...extra});if(!ok)fails.push(`${map} ${kind} ${name}: ${detail}`);}
const fmt=n=>Number.isFinite(n)?n.toFixed(2):String(n);

const WEAK={damageRanges:[{rangeStartMeters:0,rangeEndMeters:100,bodyDamage:30},{rangeStartMeters:100,rangeEndMeters:200,bodyDamage:20}]};

function testRope(key,w,r,idx){
 const name=r.name,where=`${fmt(r.x)},${fmt(r.z)} y ${fmt(r.y0)}→${fmt(r.y1)}`;
 try{
  // ---- climb up: Use at the lower end, hold W; optional jump-grab over void (Abyss Mid) starts at y0 too
  const {s,a}=fresh(w,key);
  // no automatic attach: walk into the rope from 0.6 m away facing it, without Use
  put(s,a,r.x+.6,r.y0+.02,r.z);a.look=Math.atan2(-(r.x-(r.x+.6)),-(r.z-r.z));s.step(DT);
  for(let i=0;i<5;i++)cmd(s,a,{f:1});
  assert.equal(a.rope,0,'auto-attached by walking into the rope without Use');
  put(s,a,r.x,r.y0+.02,r.z);s.step(DT);
  // place player one more time (first step may settle / fall slightly, over-void rope starts on its axis)
  put(s,a,r.x,r.y0+.02,r.z);
  cmd(s,a,{u:1});
  assert.equal(a.rope,idx+1,'Use did not grab the rope (rope='+a.rope+')');
  const yStart=a.y;let reachedTop=false,minY=a.y,maxY=a.y,steps=0;
  while(steps++<260){ // up to 13 s; F is released after the grab, W looking up does the climbing
   if(!a.alive)break;
   if(a.rope){s.command(a,{t:'in',seq:seq++,r:a.look,p:.3,f:1,s:0,u:0});s.step(DT);minY=Math.min(minY,a.y);maxY=Math.max(maxY,a.y);}
   else{cmd(s,a,{f:0});break;}
   if(!a.rope){reachedTop=Math.abs(a.y-r.y1)<.35&&Math.hypot(a.x-r.ex,a.z-r.ez)<.9;break;}
   if(a.y>=r.y1-.02){reachedTop=true;break;}
  }
  // finish the step-off if we stopped while still hanging at the top
  if(a.rope&&reachedTop){for(let i=0;i<30&&a.rope;i++)cmd(s,a,{f:1,p:.3,u:0});for(let i=0;i<10;i++)cmd(s,a,{f:0});}
  if(!a.rope&&Math.hypot(a.x-r.ex,a.z-r.ez)<.9&&Math.abs(a.y-r.y1)<.5)reachedTop=true;
  const rise=a.y-yStart;
  assert(reachedTop,'climb did not reach the top ledge (y '+fmt(yStart)+' → '+fmt(a.y)+', ex '+fmt(a.x)+' ez '+fmt(a.z)+', rope '+a.rope+')');
  assert(maxY>=r.y1-.15,'player did not rise to the rope top (max y '+fmt(maxY)+' of '+fmt(r.y1)+')');
  assert(rise>=r.y1-r.y0-.35,'rise '+fmt(rise)+' m is less than '+fmt(r.y1-r.y0)+' m');
  const topX=a.x,topY=a.y,topZ=a.z,upRise=rise;
  // ---- slide down: Use from the top ledge, hold W looking down; stop when back at (or off) the rope bottom
  // place at the step-off point on the top floor
  put(s,a,r.ex,r.y1,r.ez);s.step(DT);s.step(DT);
  cmd(s,a,{u:1});
  let downOK=false,ropeY0=null,drop=0,downSteps=0;
  if(a.rope){const yTop=a.y;cmd(s,a,{u:0,f:1,p:-.6});
   while(downSteps++<220&&a.alive){ // up to 11 s, speed ~5.13 m/s; F released, W looking down descends
    const wasRope=a.rope;
    s.command(a,{t:'in',seq:seq++,r:a.look,p:-.6,f:1,s:0,u:0});s.step(DT);
    drop=Math.max(drop,yTop-a.y);
    if(wasRope&&!a.rope&&a.y<=r.y0+.15){downOK=true;break;}
    if(!a.rope&&a.y<=r.y0+.15){downOK=true;break;}
    if(a.y<=r.y0+.03)ropeY0=a.y;
   }
   if(!downOK&&(!a.rope||a.y<=r.y0+.15)&&drop>=(r.y1-r.y0)-.35)downOK=true;
  }
  assert(a.rope||downOK,'descent did not work (rope='+a.rope+', y '+fmt(a.y)+', drop '+fmt(drop)+')');
  assert(drop>=(r.y1-r.y0)-.4,'descent drop '+fmt(drop)+' m is less than '+fmt(r.y1-r.y0)+' m');
  const res=`climbed ${fmt(upRise)} m to top (y ${fmt(topY)}) at ${fmt(topX)},${fmt(topZ)}; slid down ${fmt(drop)} m`;
  record(key,'rope',name,where,true,res,{metric:`up ${fmt(r.y1-r.y0)} m / down ${fmt(drop)} m`});
 }catch(e){record(key,'rope',name,where,false,e.message.split('\n')[0]);}
}

function testZip(key,w,z,idx,zi){
 const mode=z.mode,name=z.name;
 try{
  if(mode==='ride'){
   const {s,a}=fresh(w,key);const len=Math.hypot(z.bx-z.ax,z.bz-z.az);
   // forward A -> B: walking into the hanger auto-attaches, with no Use (real Icebox zipline)
   put(s,a,z.ax,z.ay,z.az);s.step(DT);put(s,a,z.ax,z.ay,z.az);
   s.step(DT);assert.equal(a.zip,zi+1,'walking to A did not auto-attach zipline (zip='+a.zip+' alive='+a.alive+' rd='+s.roundDelay+' useHeld='+a.useHeld+' t='+s.time+' pos='+fmt(a.x)+','+fmt(a.y)+','+fmt(a.z)+')');
   let t=DT,steps=0;const sx=z.ax,sz=z.az;
   while(steps++<260&&a.alive&&a.zip){s.command(a,{t:'in',seq:seq++,r:a.look,p:0,f:0,s:0});s.step(DT);t+=DT;}
   const dAB=Math.hypot(a.x-z.bx,a.z-z.bz);assert(dAB<.35,'did not reach far end B (dist '+fmt(dAB)+', at '+fmt(a.x)+','+fmt(a.z)+')');
   assert(Math.hypot(a.x-sx,a.z-sz)>=len-.4,'horizontal travel too short');
   const sp=len/Math.max(t,.01);
   // reverse B -> A with Use
   put(s,a,z.bx,z.by,z.bz);s.step(DT);put(s,a,z.bx,z.by,z.bz);
   cmd(s,a,{u:1});assert.equal(a.zip,zi+1,'Use at B did not attach zipline');
   let t2=DT,st2=0;while(st2++<260&&a.alive&&a.zip){s.command(a,{t:'in',seq:seq++,r:a.look,p:0,f:0,s:0});s.step(DT);t2+=DT;}
   const dBA=Math.hypot(a.x-z.ax,a.z-z.az);assert(dBA<.35,'return ride did not reach A (dist '+fmt(dBA)+')');
   // dismount with Jump mid-way
   put(s,a,z.ax,z.ay,z.az);s.step(DT);put(s,a,z.ax,z.ay,z.az);cmd(s,a,{u:1});
   for(let i=0;i<10;i++)cmd(s,a,{});assert(a.zip,'still mounted mid-way');const mountPos=Math.hypot(a.x-z.ax,a.z-z.az);
   cmd(s,a,{j:1});assert(!a.zip,'Jump did not dismount the ride zipline');
   record(key,'zipline',name,`${fmt(z.ax)},${fmt(z.az)} ↔ ${fmt(z.bx)},${fmt(z.bz)}`,true,
    `rode ${fmt(len)} m to far end in ${fmt(t)} s (${fmt(sp)} m/s), reverse in ${fmt(t2)} s, Jump dismounts mid-way (at ${fmt(mountPos)} m)`,{metric:`${fmt(len)} m / ${fmt(sp)} m/s`});
  }else{
   const {s,a}=fresh(w,key);const len=Math.hypot(z.bx-z.ax,z.bz-z.az);
   // walking onto the start auto-attaches (Use also accepted); measure travel and direction
   put(s,a,z.ax,z.ay,z.az);s.step(DT);put(s,a,z.ax,z.ay,z.az);
   cmd(s,a,{u:1});assert.equal(a.zip,zi+1,'Use at the start did not attach one-way zipline');
   const dirx=(z.bx-z.ax)/len,dirz=(z.bz-z.az)/len;let t=DT,steps=0,dotEnd=0;
   while(steps++<300&&a.alive&&a.zip){s.command(a,{t:'in',seq:seq++,r:a.look,p:0,f:0,s:0});s.step(DT);t+=DT;dotEnd=((a.x-z.ax)*dirx+(a.z-z.az)*dirz);}
   const dEnd=Math.hypot(a.x-z.bx,a.z-z.bz);assert(dEnd<.35,'did not reach far end B (dist '+fmt(dEnd)+')');
   const sp=len/Math.max(t,.01);assert(dotEnd>=len-.4,'wrong direction along zipline');
   // no reverse mount from B
   const keepX=z.bx,keepZ=z.bz;put(s,a,keepX,z.by,keepZ);s.step(DT);put(s,a,keepX,z.by,keepZ);cmd(s,a,{u:1});assert(!a.zip,'one-way zipline mounted backwards from B');
   // Shift slows: with walk held, the same travel must take longer (or progress slower)
   put(s,a,z.ax,z.ay,z.az);s.step(DT);put(s,a,z.ax,z.ay,z.az);cmd(s,a,{u:1});assert(a.zip,'re-mount for slow test failed');
   const s0=((a.x-z.ax)*dirx+(a.z-z.az)*dirz);for(let i=0;i<6;i++)cmd(s,a,{w:1});const s1=((a.x-z.ax)*dirx+(a.z-z.az)*dirz);
   const slowSp=(s1-s0)/(6*DT);assert(a.zip,'dismounted early while holding Shift');assert(slowSp>0&&slowSp<sp*.6,'Shift did not slow the zipline ('+fmt(slowSp)+' m/s vs '+fmt(sp)+' m/s)');
   // continue to the end
   let st3=0;while(st3++<400&&a.alive&&a.zip){s.command(a,{t:'in',seq:seq++,r:a.look,p:0,f:0,s:0,w:1});s.step(DT);}
   const dW=Math.hypot(a.x-z.bx,a.z-z.bz);assert(dW<.35,'slowed ride did not reach the far end');
   record(key,'zipline',name,`${fmt(z.ax)},${fmt(z.az)} → ${fmt(z.bx)},${fmt(z.bz)}`,true,
    `one-way ${fmt(len)} m in ${fmt(t)} s (${fmt(sp)} m/s), Shift ${fmt(slowSp)} m/s (${fmt(sp/slowSp)}× slower), no reverse mount`,{metric:`${fmt(len)} m / ${fmt(sp)} m/s (estimate)`});
  }
 }catch(e){record(key,'zipline',name,`${fmt(z.ax)},${fmt(z.az)} ↔ ${fmt(z.bx)},${fmt(z.bz)}`,false,e.message.split('\n')[0]);}
}

function walkAcross(s,u,w,d,F,fromSide,dur,lane=0){
 // place 1.3 m from the slab on side `fromSide` (lane = metres along the width axis), then walk straight across
 const sx=d.x+F.vx*fromSide*1.3+F.ux*lane,sz=d.z+F.vz*fromSide*1.3+F.uz*lane;let gy=w.ground(sx,sz,d.y+2);if(Math.abs(gy-d.y)>0.7)gy=d.y;
 put(s,u,sx,gy,sz);u.look=Math.atan2(F.vx*fromSide,F.vz*fromSide); // forward = -sin(look),-cos(look) = -fromSide*v
 let crossed=0,minProj=Infinity,maxProj=-Infinity;const n=Math.round(dur/DT);
 for(let i=0;i<n&&u.alive;i++){s.command(u,{t:'in',seq:seq++,r:u.look,p:0,f:1,s:0});s.step(DT);const pr=(u.x-d.x)*F.vx+(u.z-d.z)*F.vz;minProj=Math.min(minProj,pr);maxProj=Math.max(maxProj,pr);}
 const pr=(u.x-d.x)*F.vx+(u.z-d.z)*F.vz;
 return {endProj:pr,minProj,maxProj,crossed:fromSide*pr<-0.6,startProj:fromSide*1.3};
}
function shootPlayer(s,u,w,d,eyeY,offsetSide){
 // place the player `offsetSide` metres in front (v side), aim at the door/panel mid-height and shoot until dead
 const ox=d.x+offsetSide*0 + (-Doors.frame(d).vx)*0; // placeholder
 const F=Doors.frame(d),px=d.x+F.vx*2.0*Math.sign(offsetSide),pz=d.z+F.vz*2.0*Math.sign(offsetSide);
 let gy=w.ground(px,pz,d.y+1.5);if(Math.abs(gy-d.y)>1.5)gy=d.y;put(s,u,px,gy,pz);
 const ex=px,ey=gy+1.6,ez=pz;let tx=d.x,ty=d.y+eyeY,tz=d.z;const dx=tx-ex,dy=ty-ey,dz=tz-ez,L=Math.hypot(dx,dy,dz)||1;
 const dir=[dx/L,dy/L,dz/L];let shots=0;
 while(shots<40){const i=Doors.list(w.map.key).indexOf(d),s0=s.doorState[i];if(d.kind==='panel'||d.kind==='break'){if(s0.hp<=0)break;}
  const ts=s.traceShot([ex,ey,ez],dir,50);if(!Number.isFinite(ts)||ts>49.5)break;
  const before=s.doorState[i].hp;s.shotImpact([ex,ey,ez],dir,ts,WEAK);shots++;
  if(s.doorState[i].hp===before&&shots>1)break;
 }
 const i=Doors.list(w.map.key).indexOf(d);
 return {shots,hp:s.doorState[i].hp,px,py:gy,pz,eye:[ex,ey,ez],dir};
}

function testDoor(key,w,d){
 const id=d.id,name=d.name||id,where=`${fmt(d.x)},${fmt(d.z)} y ${fmt(d.y)} (${d.kind})`;
 try{
  const i=Doors.list(key).indexOf(d),F=Doors.frame(d);
  const {s,a}=fresh(w,key),st=s.doorState,home=[a.x,a.y,a.z];
  if(d.kind==='panel'||d.kind==='break'){
   const before=st[i].hp;assert(before>0,'no hp');
   const r=shootPlayer(s,a,w,d,d.h*.5,-1);
   assert(r.hp<before,'shots did not damage it (hp '+r.hp+' / '+before+', shots '+r.shots+')');
   assert(r.hp<=0,'not destroyed after '+r.shots+' shots (hp '+r.hp+')');
   assert(!Doors.blocked(key,st,d.x,d.z,.45,d.y+.5,1.8),'destroyed feature still blocks');
   // after destruction the blocking ray / collision is open
   if(d.kind==='break'){
    assert(!s.world.blocked(d.x,d.z,.45,d.y+.3,1.4)&&!Doors.blocked(key,st,d.x,d.z,.45,d.y+.3,1.4),'destroyed break wall still blocks the doorway');
    const wa=walkAcross(s,a,w,d,F,1,2.0);assert(wa.endProj<-0.6,'player could not walk through after destroying it (proj '+fmt(wa.endProj)+')');
   }else{
    const dv=[d.x-r.px,d.y+d.h*.5-(r.py+1.6),d.z-r.pz],L=Math.hypot(...dv);const ts=s.traceShot([r.px,r.py+1.6,r.pz],dv.map(v=>v/L),50);
    assert(ts>1.5,'destroyed panel still blocks shots at '+fmt(ts)+' m');
   }
   record(key,'door',name,where,true,`destroyed with ${r.shots} shots (HP ${before}→0); ${d.kind==='break'?'player crossed the opening':'shots pass through'}`,{metric:`${before} HP / ${r.shots} shots`});
   return;
  }
  if(d.kind==='toggle'){
   // initial state must match official (Breeze mechanical door closed; Ascent/Sunset open at start)
   assert.equal(st[i].o,d.open0===0?0:1,'initial state');
   Doors.setOpen(key,st,id,false);s.step(DT);
   assert(s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'closed toggle door does not block');
   // player walks into closed slab: must not cross
   const wc=walkAcross(s,a,w,d,F,1,1.5);assert(wc.endProj>0.2,'player passed a closed toggle door');
   // player at the door presses Use -> opens; measure state, blocking and crossing
   const gx=d.x+F.vx*1.1,gz=d.z+F.vz*1.1;let gy=w.ground(gx,gz,d.y+1.5);if(Math.abs(gy-d.y)>0.8)gy=d.y;put(s,a,gx,gy,gz);
   assert(s.command(a,{t:'door',id}),'Use near door was rejected');for(let n=0;n<Math.round((d.tt||3)/DT)+6;n++)s.step(DT);
   assert(Doors.isOpen(d,st[i]),'door did not open after Use (o '+fmt(st[i].o)+')');
   assert(!s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'open toggle door still blocks');
   const wo=walkAcross(s,a,w,d,F,1,1.6);assert(wo.endProj<-0.6,'player could not cross the open door (proj '+fmt(wo.endProj)+')');
   // close with Use at rest
   const gx2=d.x+F.vx*1.1,gz2=d.z+F.vz*1.1;put(s,a,gx2,w.ground(gx2,gz2,d.y+1.5),gz2);s.step(DT);
   assert(s.command(a,{t:'door',id}),'second Use rejected');for(let n=0;n<Math.round((d.tt||3)/DT)+6;n++)s.step(DT);
   assert(!Doors.isOpen(d,st[i])&&st[i].o<.03,'door did not close after Use (o '+fmt(st[i].o)+')');
   assert(s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'closed again but does not block');
   let extra='';
   if(!d.hp){const st2=Doors.newState(key);assert(!Doors.damage(key,st2,id,100),'indestructible door took damage');extra='; indestructible';}
   record(key,'door',name,where,true,`Use opened (blocked off), player crossed; Use closed (blocked while shut; closed player stopped at ${fmt(wc.endProj)} m, open crossed to ${fmt(wo.endProj)} m)${extra}`,{metric:'open→crossed→closed; blocked while shut'});
   return;
  }
  if(d.kind==='rotate'){
   Doors.setOpen(key,st,id,false);s.step(DT);
   assert(s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'closed rotating door does not block at rest');
   const wc=walkAcross(s,a,w,d,F,1,1.5);assert(wc.endProj>0.2,'player passed a closed rotating door');
   // Use starts the 10 s rotation; step back to spawn (out of the panel's sweep) so the turn is not held
   const gx=d.x+F.vx*1.1,gz=d.z+F.vz*1.1;let gy=w.ground(gx,gz,d.y+1.5);if(Math.abs(gy-d.y)>0.8)gy=d.y;put(s,a,gx,gy,gz);
   assert(s.command(a,{t:'door',id}),'Use near rotating door rejected');
   put(s,a,home[0],home[1],home[2]);
   let mid=false;for(let n=0;n<230;n++){s.step(DT);if(st[i].o>.42&&st[i].o<.58){mid=true;break;}}
   assert(mid,'rotation never reached the passable middle (o '+fmt(st[i].o)+')');
   assert(!s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'mid-turn gap still blocks');
   // use now while moving must be rejected (cannot re-activate mid-turn)
   put(s,a,gx,gy,gz);
   assert(!s.command(a,{t:'door',id}),'Use re-activated a rotating door mid-turn');
   const wo=walkAcross(s,a,w,d,F,1,.8);assert(wo.endProj<-0.6,'player could not cross the rotating door gap (proj '+fmt(wo.endProj)+')');
   put(s,a,home[0],home[1],home[2]);
   // finish the turn at rest: closed again at 180°
   for(let n=0;n<200;n++)s.step(DT);
   assert(st[i].o>.97&&!Doors.isOpen(d,st[i]),'rotating door did not finish closed at rest (o '+fmt(st[i].o)+')');
   assert(s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'rotating door at rest does not block');
   // Use again turns it back; passable mid-way (official: reversible, 10 s)
   put(s,a,gx,gy,gz);s.step(DT);
   assert(s.command(a,{t:'door',id}),'Use to turn it back rejected');
   put(s,a,home[0],home[1],home[2]);
   let mid2=false;for(let n=0;n<230;n++){s.step(DT);if(st[i].o>.42&&st[i].o<.58){mid2=true;break;}}
   assert(mid2&&!s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'return turn not passable mid-way');
   record(key,'door',name,where,true,`Use rotated door 10 s: blocked closed (player stopped at ${fmt(wc.endProj)} m), passable mid-turn (crossed to ${fmt(wo.endProj)} m), closed at 180°, turned back mid-turn`,{metric:'blocked→passable mid-turn→closed→back'});
   return;
  }
  if(d.kind==='auto'){
   // close, then verify opening side (one-way doors have d.side) and closing
   Doors.setOpen(key,st,id,false);for(let n=0;n<10;n++)s.step(DT);
   assert(s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'closed auto door does not block');
   const openSide=d.side?Math.sign(d.side):1, otherSide=-openSide;
   const ox=d.x+F.vx*openSide*1.3,oz=d.z+F.vz*openSide*1.3;let og=w.ground(ox,oz,d.y+1.5);if(Math.abs(og-d.y)>0.8)og=d.y;
   const tx=d.x+F.vx*otherSide*1.3,tz=d.z+F.vz*otherSide*1.3;let tg=w.ground(tx,tz,d.y+1.5);if(Math.abs(tg-d.y)>0.8)tg=d.y;
   if(d.side){ // wrong-side unit must NOT open it (one-way door)
    put(s,a,tx,tg,tz);for(let n=0;n<24;n++)s.step(DT);
    assert(!Doors.isOpen(d,st[i])&&st[i].o<.05,'one-way door opened from the wrong side (o '+fmt(st[i].o)+')');
    // walk into it from the wrong side: blocked
    const wc=walkAcross(s,a,w,d,F,otherSide,1.3);assert(wc.endProj*otherSide>0.2,'player passed the one-way door from the closed side');
   }
   // open side proximity opens it
   put(s,a,ox,og,oz);let opened=false;for(let n=0;n<30;n++){s.step(DT);if(Doors.isOpen(d,st[i])){opened=true;break;}}
   assert(opened,'auto door did not open for a unit on its opening side (o '+fmt(st[i].o)+', side '+d.side+')');
   assert(!s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'open auto door still blocks');
   // player walks through while open (from the opening side)
   const wo=walkAcross(s,a,w,d,F,openSide,1.4);assert(wo.endProj*openSide<-0.6,'player could not cross the open auto door (proj '+fmt(wo.endProj)+')');
   // a two-sided automatic door (Breeze Mid Hall) also opens for a unit on its other side
   if(!d.side){put(s,a,ox,og,oz);for(let n=0;n<30&&!Doors.isOpen(d,st[i]);n++)s.step(DT);assert(Doors.isOpen(d,st[i]),'two-sided auto door did not open from side 1');put(s,a,home[0],home[1],home[2]);for(let n=0;n<120&&st[i].o>.03;n++)s.step(DT);
    put(s,a,tx,tg,tz);let opened2=false;for(let n=0;n<30;n++){s.step(DT);if(Doors.isOpen(d,st[i])){opened2=true;break;}}assert(opened2,'two-sided auto door did not open from side '+otherSide);}
   // leave: closes after its delay, blocks again
   put(s,a,home[0],home[1],home[2]);s.step(DT);
   let closed=false;for(let n=0;n<120;n++){s.step(DT);if(!Doors.isOpen(d,st[i])&&st[i].o<.03){closed=true;break;}}
   assert(closed,'auto door did not close after the unit left (o '+fmt(st[i].o)+')');
   assert(s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'auto door closed but does not block');
   record(key,'door',name,where,true,`auto door opened on ${d.side?'one-way':'both-side'} approach, player crossed to ${fmt(wo.endProj)} m, closed and blocked after leaving${d.side?'; wrong-side approach stayed shut/blocked':''}`,{metric:'proximity opened→crossed→closed'});
   return;
  }
  throw Error('unknown kind '+d.kind);
 }catch(e){record(key,'door',name,where,false,e.message.split('\n')[0]);}
}

for(const key of MAPS){
 const w=await loadWorld(assets,key);
 const ropes=Motor.ROPES[key]||[],zips=Motor.ZIPLINES[key]||[],list=Doors.DATA[key]||[];
 // confirm every rope/zipline/door in the map data is actually present on the loaded world
 assert.deepEqual((w.ropes||[]).map(r=>r.name),ropes.map(r=>r.name),key+' world ropes');
 assert.deepEqual((w.ziplines||[]).map(z=>z.name),zips.map(z=>z.name),key+' world ziplines');
 for(let i=0;i<ropes.length;i++)testRope(key,w,ropes[i],i);
 for(let i=0;i<zips.length;i++)testZip(key,w,zips[i],i,i);
 for(const d of list)testDoor(key,w,d);
 console.log('done '+key+': '+ropes.length+' ropes, '+zips.length+' ziplines, '+list.length+' doors');
}
// report
const pad=(s,n)=>String(s).padEnd(n);
console.log('\nPER-MAP FEATURE TABLE');
let cur='';
for(const r of rows){if(r.map!==cur){cur=r.map;console.log('\n['+cur+']');}console.log(' '+pad(r.kind,7)+' '+pad(r.works===undefined?(r.ok?'YES':'NO'):r.works,3)+'  '+pad(r.name,28)+' @ '+pad(r.where,30)+' -> '+r.detail);}
console.log('\nTOTAL '+rows.length+' features: '+rows.filter(r=>r.ok).length+' working, '+fails.length+' failing');
if(fails.length){console.log('\nFAILURES:');for(const f of fails)console.log(' - '+f);process.exit(1);}
console.log('test-map-features: OK');
