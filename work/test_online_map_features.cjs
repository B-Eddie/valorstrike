// Two-client online map-feature parity: every door, rope, zipline, teleporter, spawn barrier and
// breakable on Ascent, Split, Fracture, Icebox, Bind, Breeze and Lotus is driven by the server and
// rendered on both page clients. Run: node work/test_online_map_features.cjs
const assert=require('assert/strict');
const path=require('path');
const {spawnSync}=require('child_process');
const MAPS=['ascent','split','fracture','icebox','bind','breeze','lotus'];
const MAP=process.env.MAP;
if(!MAP){
  let failed=0;
  for(const m of MAPS){
    const r=spawnSync(process.execPath,[__filename],{env:{...process.env,MAP:m},stdio:'inherit',timeout:240000});
    if(r.status!==0){failed++;console.error('FAIL '+m+' (exit '+(r.status==null?r.signal:r.status)+')');}
  }
  if(failed){console.error('test_online_map_features: '+failed+' map(s) failed');process.exit(1);}
  console.log('test_online_map_features: OK ('+MAPS.length+' maps, two rendered clients each)');
  process.exit(0);
}
const {boot}=require('./page_harness.cjs');
const Doors=require('../vendor/doors.cjs');
const SpawnBarriers=require('../vendor/spawn-barriers.cjs');
const Motor=require('../server/src/motor.cjs');
function mulberry(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const near=(a,b,eps=1e-6)=>Math.abs(a-b)<=eps;
(async()=>{
 const {localCluster}=await import('../server/tools/local-cluster.mjs');
 const cluster=await localCluster({env:{ALLOW_LOCAL_ORIGIN:'true',ENABLE_SPIKE:'true'}});
 const codes=new Set();let pending=0;
 const settle=async()=>{const end=Date.now()+120000;const busy=()=>pending>0||[...codes].some(c=>{const r=cluster.room(c);return r&&[...r.sessions.values()].some(s=>s.authenticating&&!s.u);});while(busy()&&Date.now()<end)await new Promise(r=>setTimeout(r,2));};
 const mkPage=(seed)=>{Math.random=mulberry(seed);const H=boot({real3:true,seed,native:true});const xe=H.xe;
  class WS{constructor(url){const q=Object.fromEntries(new URL(url.replace(/^ws/,'http')).searchParams);this.readyState=0;const api=cluster.connect(q);this.api=api;pending++;let settled=false;const done=()=>{if(!settled){settled=true;pending--;}};if(q.code)codes.add(q.code);
    api.on('open',()=>{done();this.readyState=1;this.onopen&&this.onopen({});});api.on('message',m=>{if(this.readyState===1&&this.onmessage)this.onmessage({data:JSON.stringify(m)});});
    api.on('close',e=>{if(this.readyState===3)return;this.readyState=3;this.onclose&&this.onclose({code:e.code,reason:e.reason});});api.on('error',()=>{done();this.readyState=3;});}
   send(d){if(this.readyState!==1)throw Error('send on closed socket');this.api.send(d);}close(){if(this.readyState===3)return;this.readyState=3;this.api.close();}}
  WS.OPEN=1;H.win.WebSocket=WS;const nf=H.win.fetch;H.win.fetch=function(u){u=String(u);if(/\/health$/.test(u))return cluster.fetch('/health');return nf.apply(this,arguments);};
  H.win.__ls=new Map();H.win.__ls.getItem=k=>H.win.__ls.has(k)?H.win.__ls.get(k):null;H.win.__ls.setItem=(k,v)=>H.win.__ls.set(k,String(v));H.win.__ls.removeItem=k=>H.win.__ls.delete(k);
  xe('window.xvAgentsReady=xvAgentsReady=function(){return Promise.resolve([]);};xvPreloadAgents=function(){};true');return H;};
 const A=mkPage(23),B=mkPage(29);
 const step=async ms=>{for(let t=0;t<ms;t+=50){for(const H of [A,B])if(H.xe('MP.code'))codes.add(H.xe('MP.code'));await settle();await cluster.advance(50);A.frameMs(50);B.frameMs(50);}};
 const until=async(c,ms,w)=>{for(let t=0;t<ms;t+=50){if(c())return;await step(50);}throw Error('timed out: '+w);};
 const J=(H,expr)=>JSON.parse(H.xe('JSON.stringify('+expr+')'));
 const ok=(cond,msg)=>{if(!cond)throw Error(MAP+': '+msg);};
 A.xe("MP.name='A';window.xQMap='"+MAP+"';MP.map='"+MAP+"';mpCreate(false,'five');true");
 await until(()=>A.xe('MP.st')==='room'&&A.xe('NET.host')===true,15000,'A room');
 const code=A.xe('MP.code');codes.add(code);
 B.xe("MP.name='B';mpJoin('"+code+"');true");
 await until(()=>B.xe('MP.st')==='room',15000,'B room');
 await until(()=>A.xe('(MP.room&&MP.room.pl||[]).length')>=2,8000,'B seated');
 A.xe('mpStart()');
 await until(()=>A.xe('MP.st')==='game'&&A.xe('NET.ready')&&B.xe('MP.st')==='game'&&B.xe('NET.ready'),90000,'start');
 await step(300);
 const R=cluster.room(code),S=R.sim,u=S.units.find(x=>x.human&&x.name==='A');
 const home=[u.x,u.y,u.z];S.units.forEach(x=>{x.hp=1e9;x.armor=0;x.alive=true;});/* keep both teams up through the long feature run: no bot kill ends the round mid-test */
 const put=(x,y,z)=>{
  Object.assign(u,{x,y,z,vx:0,vy:0,vz:0,hp:1e9,armor:0,alive:true,air:false,rope:0,zip:0,ropeCd:0,zipCd:0,ropeAt:null,zipAt:null,ropeT:0,zipT:0,zipDir:0,zipS:0,ropeOut:null,ropeUse:false,useHeld:false,teleportAt:0});
  u.input={};u.inputAt=0;
  A.xe(`player.hp=1e9;player.x=${x};player.y=${y};player.z=${z};player.vx=player.vz=player.vy=0;player.rope=0;player.zip=0;player.ropeCd=0;player.zipCd=0;player.ropeAt=null;player.zipAt=null;player.ropeT=0;player.zipT=0;player.zipDir=0;player.zipS=0;player.ropeOut=null;player.useHeld=false;keys.KeyF=false;keys.KeyW=false;keys.KeyS=false;keys.KeyA=false;keys.KeyD=false;keys.ShiftLeft=false;keys.Space=false;true`);
 };
 const both=(expr)=>[J(A,expr),J(B,expr)];
 const srvDoor=i=>({o:+S.doorState[i].o.toFixed(3),hp:S.doorState[i].hp});
 const clientDoor=(H,i)=>J(H,`({o:+XDOOR.st[${i}].o.toFixed(3),hp:XDOOR.st[${i}].hp,y:+XDOOR.meshes[${i}].mesh.position.y.toFixed(3),x:+XDOOR.meshes[${i}].mesh.position.x.toFixed(3),rot:+XDOOR.meshes[${i}].mesh.rotation.y.toFixed(3),vis:XDOOR.meshes[${i}].mesh.visible,dead:!!XDOOR.meshes[${i}].dead})`);
 const checkDoorSync=(i,label)=>{const s=srvDoor(i);for(const [n,H] of [['A',A],['B',B]]){const c=clientDoor(H,i);ok(near(c.o,s.o,0.02),`${label} ${n} door o ${c.o} != server ${s.o}`);ok(c.hp===s.hp,`${label} ${n} door hp ${c.hp} != server ${s.hp}`);}};
 const checkDoorPose=(i,label)=>{const d=Doors.list(MAP)[i];for(const [n,H] of [['A',A],['B',B]]){const c=clientDoor(H,i);if(d.kind==='toggle')ok(near(c.y,d.h/2+c.o*d.h,0.03),`${label} ${n} toggle mesh y ${c.y} (o ${c.o})`);else if(d.kind==='auto')ok(near(c.x,c.o*(d.w+Doors.T*.5),0.03),`${label} ${n} auto mesh x ${c.x} (o ${c.o})`);else if(d.kind==='rotate')ok(near(c.rot,-c.o*Math.PI,0.03),`${label} ${n} rotate mesh rot ${c.rot} (o ${c.o})`);}};
 // ---- spawn barriers (buy phase) ----
 const pieces=SpawnBarriers.pieces(MAP);
 ok(pieces.length>=4,MAP+' spawn barrier pieces');
 for(const [n,H] of [['A',A],['B',B]]){
  const v=J(H,'({key:xSbVis.key,on:xSbVis.on,n:xSbVis.list.length,vis:xSbVis.list.every(m=>m.visible&&m.parent===scene)})');
  ok(v.key===MAP,`${n} xSbVis key ${v.key}`);ok(v.on===true,`${n} spawn barriers not on during buy`);ok(v.n===pieces.length,`${n} spawn barrier meshes ${v.n} != ${pieces.length}`);ok(v.vis,`${n} spawn barrier meshes not visible in scene`);
 }
 ok(S.spawnWalls()===true,'server spawnWalls false during buy');
 let bp=null;
 for(const P of pieces){const dx=P.bx-P.ax,dz=P.bz-P.az;for(const f of [0.25,0.5,0.75])for(const off of [0,0.2,-0.2,0.4,-0.4]){const x=P.ax+dx*f+P.nx*off,z=P.az+dz*f+P.nz*off,y=P.y0+.4;if(SpawnBarriers.blocked(MAP,x,z,.4,y,1.8)&&!S.baseWorld.blocked(x,z,.4,y,1.8)){bp={x,z,y};break;}if(bp)break;}if(bp)break;}
 ok(bp,'no open spawn barrier point found');
 const mx=bp.x,mz=bp.z,my=bp.y;
 ok(S.world.blocked(mx,mz,.4,my,1.8)===true,'server spawn barrier does not block during buy');
 for(const [n,H] of [['A',A],['B',B]])ok(H.xe(`nmBlocked(NM.current,${mx},${mz},.4,${my},1.8)`)===true,`${n} client spawn barrier does not block during buy`);
 // Bind: teleporters also work during the buy phase (offline nmTeleports runs whenever running)
 if(MAP==='bind'){
  const calls=S.world.map.callouts||[],pos=n=>calls.find(c=>c.name===n)?.position,entry=pos('A Teleporter'),exit=pos('B Exit');
  put(entry[0],entry[1],entry[2]);await step(500);
  ok(Math.hypot(u.x-exit[0],u.z-exit[2])<3&&Math.abs(u.y-exit[1])<2,'buy-phase teleporter did not move server unit to B Exit');
  for(const [n,H] of [['A',A],['B',B]]){const p=n==='A'?J(H,'({x:player.x,y:player.y,z:player.z})'):J(H,'(()=>{const b=bots.find(b=>b.nid===0);return {x:b.g.position.x,y:b.g.position.y,z:b.g.position.z};})()');ok(Math.hypot(p.x-u.x,p.z-u.z)<1.5&&Math.abs(p.y-u.y)<1.5,`${n} buy-phase teleporter render off server (${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)})`);}
  put(home[0],home[1],home[2]);await step(200);
 }
 // end buy: walls drop and hide on both clients
 S.buy=0.05;await step(150);
 ok(S.buy===0&&S.spawnWalls()===false,'server buy phase did not end');
 for(const [n,H] of [['A',A],['B',B]]){const v=J(H,'({buy:FV.buy,on:xSbVis.on})');ok(v.buy===0,`${n} FV.buy ${v.buy}`);ok(v.on===false,`${n} spawn barriers still on after buy`);}
 await step(800);
 for(const [n,H] of [['A',A],['B',B]])ok(J(H,'xSbVis.list.every(m=>!m.visible)'),`${n} spawn barrier meshes still visible after drop`);
 ok(S.world.blocked(mx,mz,.4,my,1.8)===false,'server spawn barrier still blocks after drop');
 for(const [n,H] of [['A',A],['B',B]])ok(H.xe(`nmBlocked(NM.current,${mx},${mz},.4,${my},1.8)`)===false,`${n} client spawn barrier still blocks after drop`);
 // ---- doors ----
 const dlist=Doors.list(MAP);
 if(dlist.length){
  for(const [n,H] of [['A',A],['B',B]]){const v=J(H,'({key:XDOOR.key,st:XDOOR.st&&XDOOR.st.length,m:XDOOR.meshes.length,g:!!(XDOOR.group&&XDOOR.group.parent===NM.current.M.g)})');ok(v.key===MAP,`${n} XDOOR key ${v.key}`);ok(v.st===dlist.length,`${n} XDOOR st ${v.st} != ${dlist.length}`);ok(v.m===dlist.length,`${n} XDOOR meshes ${v.m} != ${dlist.length}`);ok(v.g,`${n} XDOOR group not in map group`);}
  let rotateDone=false;
  for(let i=0;i<dlist.length;i++){
   const d=dlist[i],F=Doors.frame(d),label=d.id;
   if(d.kind==='toggle'){
    Doors.setOpen(MAP,S.doorState,d.id,false);await step(150);
    checkDoorSync(i,label+' closed');checkDoorPose(i,label+' closed');
    put(d.x+F.vx*1.1,d.y,d.z+F.vz*1.1);
    A.xe("mpSend(MP.hc,{t:'door',id:"+JSON.stringify(d.id)+"});true");
    await step(Math.round((d.tt||3)*1000)+300);
    ok(Doors.isOpen(d,S.doorState[i]),`${label} client intent did not open server door (o ${S.doorState[i].o})`);
    checkDoorSync(i,label+' open');checkDoorPose(i,label+' open');
    Doors.setOpen(MAP,S.doorState,d.id,false);await step(150);
    checkDoorSync(i,label+' reclosed');checkDoorPose(i,label+' reclosed');
   }else if(d.kind==='rotate'){
    Doors.setOpen(MAP,S.doorState,d.id,false);await step(150);
    checkDoorSync(i,label+' closed');checkDoorPose(i,label+' closed');
    if(!rotateDone){
     rotateDone=true;
     put(d.x+F.vx*1.1,d.y,d.z+F.vz*1.1);
     A.xe("mpSend(MP.hc,{t:'door',id:"+JSON.stringify(d.id)+"});true");
     await step(5000);
     ok(S.doorState[i].o>.3&&S.doorState[i].o<.7,`${label} rotation not mid-turn (o ${S.doorState[i].o})`);
     checkDoorSync(i,label+' mid');checkDoorPose(i,label+' mid');
     await step(5500);
     ok(S.doorState[i].o>=.99,`${label} rotation did not finish (o ${S.doorState[i].o})`);
     checkDoorSync(i,label+' end');checkDoorPose(i,label+' end');
     Doors.setOpen(MAP,S.doorState,d.id,false);await step(150);
     checkDoorSync(i,label+' reset');checkDoorPose(i,label+' reset');
    }else{
     Doors.setOpen(MAP,S.doorState,d.id,true);await step(150);
     checkDoorSync(i,label+' half');checkDoorPose(i,label+' half');
     Doors.setOpen(MAP,S.doorState,d.id,false);await step(150);
     checkDoorSync(i,label+' reset');checkDoorPose(i,label+' reset');
    }
   }else if(d.kind==='auto'){
    const side=d.side||1;
    put(d.x+F.vx*side*1.3,d.y,d.z+F.vz*side*1.3);await step(500);
    ok(S.doorState[i].o>=.9,`${label} auto door did not open (o ${S.doorState[i].o})`);
    checkDoorSync(i,label+' open');checkDoorPose(i,label+' open');
    put(home[0],home[1],home[2]);await step(2000);
    ok(S.doorState[i].o<=.05,`${label} auto door did not close (o ${S.doorState[i].o})`);
    checkDoorSync(i,label+' closed');checkDoorPose(i,label+' closed');
   }else if(d.kind==='break'||d.kind==='panel'){
    Doors.damage(MAP,S.doorState,d.id,9999);await step(150);
    ok(S.doorState[i].hp===0,`${label} did not break on server`);
    checkDoorSync(i,label+' broken');
    for(const [n,H] of [['A',A],['B',B]]){const c=clientDoor(H,i);ok(c.vis===false&&c.dead===true,`${n} ${label} mesh still visible/dead=${c.dead}`);}
    if(d.kind==='break')ok(S.world.blocked(d.x,d.z,.4,d.y+.3,1.4)===false,`${label} broken wall still blocks server`);
   }else throw Error('unknown door kind '+d.kind);
  }
 }else{
  for(const [n,H] of [['A',A],['B',B]])ok(J(H,'XDOOR.meshes.length')===0,`${n} unexpected door meshes on ${MAP}`);
 }
 // ---- ropes ----
 const ropes=Motor.ROPES[MAP]||[];
 if(ropes.length){
  for(const [n,H] of [['A',A],['B',B]]){const v=J(H,'({n:NM.current.ropes&&NM.current.ropes.length,g:!!(NM.current.ropeGroup&&NM.current.ropeGroup.children.length>0)})');ok(v.n===ropes.length,`${n} rope data ${v.n} != ${ropes.length}`);ok(v.g,`${n} rope meshes not built`);}
  const loud=()=>{const r=S.rows().find(x=>x[0]===u.id);return r?r[23]:-1;};
  for(let i=0;i<ropes.length;i++){
   const r=ropes[i];
   // Over-void ropes (Abyss Mid Catwalk): the lower end hangs in the air, so the player jumps to grab it; no standing settle.
   const solid=Math.abs(S.world.ground(r.x,r.z,r.y0+.5)-r.y0)<.5;
   // no automatic attach: step up to the rope from 0.6 m away, walking into it without Use (ropes with a floor at the foot)
   let ox=null,oz=null;for(let k=0;k<12;k++){const x=r.x+Math.cos(k*Math.PI/6)*.6,z=r.z+Math.sin(k*Math.PI/6)*.6;if(!S.world.blocked(x,z,.4,r.y0,1.8)&&Math.abs(S.world.ground(x,z,r.y0+.5)-r.y0)<.5){ox=x;oz=z;break;}}
   if(ox!=null){
    put(ox,r.y0,oz);A.xe(`yaw=${Math.atan2(-(r.x-ox),-(r.z-oz))};pitch=0;keys.KeyW=true;true`);await step(150);
    ok(u.rope===0,`rope ${r.name}: auto-attached walking into it without Use (rope ${u.rope})`);
    A.xe('keys.KeyW=false;true');await step(100);
   }
   // settle on the rope foot (clear online correction) when the foot has a floor, then F attaches; F released; W looking up climbs
   if(solid){put(r.x,r.y0,r.z);A.xe('keys.KeyF=false;true');await step(150);}
   put(r.x,r.y0,r.z);A.xe('pitch=0;keys.KeyF=true;true');
   if(!solid){/* over void: the page's F input must reach the server on its next tick, before the fall rescue returns the unit to its last floor */A.frameMs(50);await settle();await cluster.advance(50);A.frameMs(50);}
   await step(200);
   ok(u.rope===i+1,`rope ${r.name}: server rope ${u.rope} != ${i+1}`);
   A.xe('keys.KeyF=false;keys.KeyW=true;pitch=.5;true');await step(350);
   ok(u.y>r.y0+.1,`rope ${r.name}: server did not climb W look up (y ${u.y} from ${r.y0})`);
   ok(loud()===1,`rope ${r.name}: climb without Shift is not loud (row [23] ${loud()})`);
   const a=J(A,'({rope:player.rope,y:player.y})');ok(a.rope===i+1,`rope ${r.name}: client A rope ${a.rope}`);ok(a.y>r.y0+.1,`rope ${r.name}: client A did not climb (y ${a.y})`);
   const b=J(B,'(()=>{const b=bots.find(b=>b.nid===0);return {rope:b.rope,y:b.g.position.y};})()');ok(b.rope===i+1,`rope ${r.name}: client B rope ${b.rope}`);ok(b.y>r.y0+.05,`rope ${r.name}: client B did not climb (y ${b.y})`);
   // keys released: hangs in place on the rope
   A.xe('keys.KeyW=false;true');await step(250);const hy=u.y;
   ok(u.rope===i+1&&Math.abs(u.y-hy)<.01,`rope ${r.name}: does not hang when keys are released (rope ${u.rope}, y ${u.y} vs ${hy})`);
   // Shift walk + W looking down descends silently, still attached
   A.xe('keys.ShiftLeft=true;keys.KeyW=true;pitch=-.6;true');await step(300);A.xe('keys.KeyW=false;keys.ShiftLeft=false;true');await step(150);
   ok(u.rope===i+1&&u.y<hy-.1,`rope ${r.name}: Shift + W look down did not descend (y ${u.y} from ${hy}, rope ${u.rope})`);
   ok(loud()===0,`rope ${r.name}: Shift climb is not silent (row [23] ${loud()})`);
   // Jump detaches at any point; both clients see it
   A.xe('keys.Space=true;true');await step(150);A.xe('keys.Space=false;true');await step(300);
   ok(u.rope===0,`rope ${r.name}: server still on rope ${u.rope} after Jump`);
   ok(J(A,'player.rope')===0,`rope ${r.name}: client A still on rope`);
   ok(J(B,'(()=>{const b=bots.find(b=>b.nid===0);return b.rope;})()')===0,`rope ${r.name}: client B still on rope`);
  }
 }else{
  for(const [n,H] of [['A',A],['B',B]])ok(J(H,'!NM.current.ropes||NM.current.ropes.length===0'),`${n} unexpected ropes on ${MAP}`);
 }
 // ---- ziplines ----
 const zips=Motor.ZIPLINES[MAP]||[];
 if(zips.length){
  for(const [n,H] of [['A',A],['B',B]]){const v=J(H,'({n:NM.current.ziplines&&NM.current.ziplines.length,g:!!(NM.current.zipGroup&&NM.current.zipGroup.children.length>0)})');ok(v.n===zips.length,`${n} zipline data ${v.n} != ${zips.length}`);ok(v.g,`${n} zipline meshes not built`);}
  for(let i=0;i<zips.length;i++){
   const z=zips[i];
   put(z.ax,z.ay,z.az);await step(300);
   ok(u.zip===i+1,`zip ${z.name}: server zip ${u.zip} != ${i+1}`);
   ok(Math.hypot(u.x-z.ax,u.z-z.az)>.5,`zip ${z.name}: server did not move`);
   const a=J(A,'({zip:player.zip,x:player.x,y:player.y,z:player.z})');ok(a.zip===i+1,`zip ${z.name}: client A zip ${a.zip}`);ok(Math.hypot(a.x-z.ax,a.z-z.az)>.5,`zip ${z.name}: client A did not move`);
   const b=J(B,'(()=>{const b=bots.find(b=>b.nid===0);return {zip:b.zip,x:b.g.position.x,y:b.g.position.y,z:b.g.position.z};})()');ok(b.zip===i+1,`zip ${z.name}: client B zip ${b.zip}`);ok(Math.hypot(b.x-z.ax,b.z-z.az)>.5,`zip ${z.name}: client B did not move`);
   if(z.mode==='ride'){
    A.xe('keys.KeyF=true;true');await step(200);
    ok(u.zip===0,`zip ${z.name}: server did not dismount with Use (zip ${u.zip})`);
    ok(J(A,'player.zip')===0,`zip ${z.name}: client A did not dismount`);
    ok(J(B,'(()=>{const b=bots.find(b=>b.nid===0);return b.zip;})()')===0,`zip ${z.name}: client B did not dismount`);
    A.xe('keys.KeyF=false;true');await step(100);
   }
   put(z.ax,z.ay,z.az);await step(300);
   const maxMs=z.mode==='ride'?4000:8000;
   await until(()=>u.zip===0,maxMs,`zip ${z.name} finish`);
   await step(150);
   ok(Math.hypot(u.x-z.bx,u.z-z.bz)<.6,`zip ${z.name}: server did not reach far end (${u.x.toFixed(2)},${u.z.toFixed(2)} vs ${z.bx},${z.bz})`);
   const a2=J(A,'({zip:player.zip,x:player.x,z:player.z})');ok(a2.zip===0,`zip ${z.name}: client A still on zip`);ok(Math.hypot(a2.x-z.bx,a2.z-z.bz)<1.2,`zip ${z.name}: client A not at far end (${a2.x.toFixed(2)},${a2.z.toFixed(2)})`);
   const b2=J(B,'(()=>{const b=bots.find(b=>b.nid===0);return {zip:b.zip,x:b.g.position.x,z:b.g.position.z};})()');ok(b2.zip===0,`zip ${z.name}: client B still on zip`);ok(Math.hypot(b2.x-z.bx,b2.z-z.bz)<1.2,`zip ${z.name}: client B not at far end (${b2.x.toFixed(2)},${b2.z.toFixed(2)})`);
  }
 }else{
  for(const [n,H] of [['A',A],['B',B]])ok(J(H,'!NM.current.ziplines||NM.current.ziplines.length===0'),`${n} unexpected ziplines on ${MAP}`);
 }
 // ---- teleporters (Bind) ----
 if(MAP==='bind'){
  const calls=S.world.map.callouts||[],pos=n=>calls.find(c=>c.name===n)?.position;
  for(const [a,b] of [['A Teleporter','B Exit'],['B Teleporter','A Exit']]){
   const entry=pos(a),exit=pos(b);ok(entry&&exit,`callouts ${a}/${b}`);
   put(entry[0],entry[1],entry[2]);await step(500);
   ok(Math.hypot(u.x-exit[0],u.z-exit[2])<3&&Math.abs(u.y-exit[1])<2,`${a} did not teleport server unit to ${b} (${u.x.toFixed(2)},${u.y.toFixed(2)},${u.z.toFixed(2)})`);
   for(const [n,H] of [['A',A],['B',B]]){const p=n==='A'?J(H,'({x:player.x,y:player.y,z:player.z})'):J(H,'(()=>{const b=bots.find(b=>b.nid===0);return {x:b.g.position.x,y:b.g.position.y,z:b.g.position.z};})()');ok(Math.hypot(p.x-u.x,p.z-u.z)<1.5&&Math.abs(p.y-u.y)<1.5,`${n} ${a} render off server (${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)})`);}
  }
 }
 for(const [n,H] of [['A',A],['B',B]]){ok(H.errors.length===0,`${n} page errors: ${H.errors.slice(0,2).join(' | ')}`);ok(H.xErrCalls.length===0,`${n} xErr: ${JSON.stringify(H.xErrCalls.slice(0,2))}`);}
 console.log(MAP+' ok: '+dlist.length+' doors, '+ropes.length+' ropes, '+zips.length+' ziplines, '+(MAP==='bind'?2:0)+' teleporters, '+pieces.length+' spawn barrier pieces');
 process.exit(0);
})().catch(e=>{console.error('FAIL '+(process.env.MAP||'?')+': '+(e&&e.stack||e));process.exit(1);});
