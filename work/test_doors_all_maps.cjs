// All 11 maps, every door (vendor/doors.cjs): spawn a real SpikeSimulation player next to the door, open it
// (USE / shot damage), walk through while open, then push it closed on a player. Checks per map: no clipping
// (the player's position is never inside a door box), no pushed player (x/z unchanged while the door tries to
// close / turn on them), no NaN (door state and player position). Requires server/public/worlds (node build-all.cjs).
// Run: node work/test_doors_all_maps.cjs
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url');
const Doors=require('../vendor/doors.cjs');
const MAPS=['abyss','ascent','bind','breeze','fracture','haven','icebox','lotus','pearl','split','sunset'];
const root=path.join(__dirname,'..'),server=path.join(root,'server');
const DT=.05;let seq=1,allOK=true;const results=[];
function fin(map,st,u,tag){for(let i=0;i<st.length;i++){assert(Number.isFinite(st[i].o)&&Number.isFinite(st[i].tgt)&&Number.isFinite(st[i].hp)&&Number.isFinite(st[i].cd),map+' '+tag+': NaN in door state '+i);}assert(Number.isFinite(u.x)&&Number.isFinite(u.y)&&Number.isFinite(u.z),map+' '+tag+': NaN player position');}
(async()=>{
 const {loadWorld}=await import(pathToFileURL(path.join(server,'src/world.js')).href);
 const {SpikeSimulation}=await import(pathToFileURL(path.join(server,'src/spike.js')).href);
 process.chdir(server);
 const assets={fetch:async r=>new Response(await fs.promises.readFile('public'+new URL(r.url).pathname))};
 const ground=(w,x,z,y)=>{const g=w.ground(x,z,y+2);return Math.abs(g-y)<.8?g:y;};
 const place=(s,u,x,z,y)=>{Object.assign(u,{x,z,y:ground(s.baseWorld,x,z,y),vx:0,vy:0,vz:0,alive:true,hp:100,ch:0,rope:0,zip:0});u.seq=seq++;s.command(u,{t:'in',seq:seq++,r:u.look||0,p:0,f:0,s:0});};
 const waitDoor=(s,st,i,test,n,tag)=>{for(let k=0;k<n;k++){s.step(DT);fin(s.doorKey,st,s.units[0],tag);if(test(st[i]))return true;}return false;};
 const stepWalk=(s,u,look,n,tag)=>{u.look=look;let clip=0;
  for(let k=0;k<n;k++){s.command(u,{t:'in',seq:seq++,r:look,p:0,f:1,s:0});s.step(DT);fin(s.doorKey,s.doorState,u,tag);
   if(Doors.blocked(s.doorKey,s.doorState,u.x,u.z,.45,u.y,1.8))clip++;}
  return clip===0;};
 const resultsRows=[];
 for(const map of MAPS){
  const L=Doors.list(map);
  if(!L.length){results.push([map,'PASS','0 doors (no door data for this map)']);console.log('PASS '+map+': 0 doors');continue;}
  const fails=[];const notes=[];
  try{
   const w=await loadWorld(assets,map);
   for(const d of L){
    const tag=d.id;
    try{
     const s=new SpikeSimulation(w,'five',map,()=>.5);s.add('P');s.add('B');s.start(false);s.buy=0;
     const u=s.units[0],st=s.doorState,i=L.indexOf(d),F=Doors.frame(d);
     const home=[u.x,u.y,u.z];
     fin(map,st,u,tag);
     if(d.kind==='panel'){
      // Destructible wall panels are not movement doors (they cover a wall/garage face; shots and wallbangs change).
      assert(!Doors.blocked(map,st,d.x,d.z,.45,d.y,1.8),tag+': panel blocks movement');
      let n=0;while(st[i].hp>0&&n++<50)Doors.damage(map,st,d.id,30);
      assert(st[i].hp<=0&&Doors.isOpen(d,st[i]),tag+': panel not destroyed');
      assert(!Doors.blocked(map,st,d.x,d.z,.45,d.y,1.8),tag+': panel still blocks after destruction');
      fin(map,st,u,tag);notes.push(tag+': wall panel destroyed (no body collision)');
      continue;
     }
     if(d.kind==='break'){
      // Closed breakable passage door: open it (shoot it down with shot damage), cross the opening.
      place(s,u,d.x+F.vx*1.3,d.z+F.vz*1.3,d.y);
      let n=0;while(st[i].hp>0&&n++<50)Doors.damage(map,st,d.id,30);
      s.step(DT);assert(Doors.isOpen(d,st[i])&&!Doors.blocked(map,st,d.x,d.z,.45,d.y,1.8),tag+': destroyed door still blocks');
      place(s,u,d.x+F.vx*1.3,d.z+F.vz*1.3,d.y);u.look=Math.atan2(F.vx,F.vz);
      const clear=stepWalk(s,u,u.look,18,tag);assert(clear,tag+': player clipped a slab while crossing');
      const p1=(u.x-d.x)*F.vx+(u.z-d.z)*F.vz;assert(p1<-.5,tag+': player did not cross the destroyed doorway ('+p1.toFixed(2)+')');
      // It cannot close on a player after destruction; a body in the opening is not moved or clipped.
      place(s,u,d.x,d.z,d.y);const bx=u.x,bz=u.z;
      for(let k=0;k<60;k++){s.step(DT);fin(map,st,u,tag);assert(!Doors.blocked(map,st,bx,bz,.45,u.y,1.8),tag+': destroyed door overlaps a body');assert(Math.abs(u.x-bx)<1e-6&&Math.abs(u.z-bz)<1e-6,tag+': destroyed door moved the player');}
      fin(map,st,u,tag);continue;
     }
     if(d.kind==='toggle'){
      // Start closed, then Use opens it. (Ascent/Sunset start open: one Use closes, the second opens.)
      place(s,u,d.x+F.vx*1.3,d.z+F.vz*1.3,d.y);
      if(st[i].o>.5){assert(s.command(u,{t:'door',id:d.id}),tag+': close Use rejected');assert(waitDoor(s,st,i,x=>x.o===0,Math.round((d.tt||3)/DT)+5,tag),tag+': did not close');}
      place(s,u,d.x+F.vx*1.3,d.z+F.vz*1.3,d.y);
      assert(s.command(u,{t:'door',id:d.id}),tag+': open Use rejected');assert(waitDoor(s,st,i,x=>x.o===1,Math.round((d.tt||3)/DT)+5,tag),tag+': did not open');
      // walk through while open
      place(s,u,d.x+F.vx*1.3,d.z+F.vz*1.3,d.y);u.look=Math.atan2(F.vx,F.vz);
      const clear=stepWalk(s,u,u.look,18,tag);assert(clear,tag+': clipped open shutter');const pr=(u.x-d.x)*F.vx+(u.z-d.z)*F.vz;assert(pr<-.6,tag+': did not walk through ('+pr.toFixed(2)+')');
      // push it closed on a player standing in the doorway: door must wait, player must not move or be clipped
      place(s,u,d.x,d.z,d.y);const bx=u.x,bz=u.z;assert(s.command(u,{t:'door',id:d.id}),tag+': close Use on body rejected');
      for(let k=0;k<80;k++){s.step(DT);fin(map,st,u,tag);assert(Math.abs(u.x-bx)<1e-6&&Math.abs(u.z-bz)<1e-6,tag+': shutter pushed the player');assert(!Doors.blocked(map,st,bx,bz,.45,u.y,1.8),tag+': shutter closed onto the player (clip)');}
      assert(st[i].o>.5,tag+': closing shutter ignored a body in the doorway');
      place(s,u,home[0],home[2],home[1]);assert(waitDoor(s,st,i,x=>x.o===0,Math.round((d.tt||3)/DT)+5,tag),tag+': did not close after player left');
      assert(Doors.blocked(map,st,d.x,d.z,.45,d.y+.9,1.8),tag+': closed shutter does not block');
      continue;
     }
     if(d.kind==='rotate'){
      // Start closed; Use starts the 10 s turn; the doorway is passable mid-turn (0.3 < o < 0.7).
      place(s,u,d.x+F.vx*1.1,d.z+F.vz*1.1,d.y);
      assert(s.command(u,{t:'door',id:d.id}),tag+': open Use rejected');
      place(s,u,home[0],home[2],home[1]);
      assert(waitDoor(s,st,i,x=>x.o>.42&&x.o<.58,130,tag),tag+': rotation never reached mid-turn');
      place(s,u,d.x+F.vx*1.3,d.z+F.vz*1.3,d.y);u.look=Math.atan2(F.vx,F.vz);
      const clear=stepWalk(s,u,u.look,14,tag);assert(clear,tag+': clipped rotating door while crossing');
      const pr=(u.x-d.x)*F.vx+(u.z-d.z)*F.vz;assert(pr<-.5,tag+': did not walk through mid-turn ('+pr.toFixed(2)+')');
      place(s,u,home[0],home[2],home[1]);assert(waitDoor(s,st,i,x=>x.o===1,130,tag),tag+': rotation did not finish at 180 degrees');
      // Turn it again and stand in the doorway at mid-turn: the turn must wait before the gap closes on the body.
      place(s,u,d.x+F.vx*1.1,d.z+F.vz*1.1,d.y);assert(s.command(u,{t:'door',id:d.id}),tag+': second Use rejected');
      place(s,u,home[0],home[2],home[1]);assert(waitDoor(s,st,i,x=>x.o>.42&&x.o<.58,130,tag),tag+': return turn never reached mid-turn');
      place(s,u,d.x,d.z,d.y);const bx=u.x,bz=u.z;
      for(let k=0;k<100;k++){s.step(DT);fin(map,st,u,tag);assert(Math.abs(u.x-bx)<1e-6&&Math.abs(u.z-bz)<1e-6,tag+': rotating door pushed the player');assert(!Doors.blocked(map,st,bx,bz,.45,u.y,1.8),tag+': rotating door overlapped the player');}
      assert(st[i].o>=.3&&st[i].o<.7,tag+': rotating door ignored the body in the doorway (o '+st[i].o.toFixed(2)+')');
      place(s,u,home[0],home[2],home[1]);assert(waitDoor(s,st,i,x=>x.o===0,130,tag),tag+': rotation did not finish after player left');
      assert(Doors.blocked(map,st,d.x,d.z,.45,d.y+.9,1.8),tag+': closed rotating door does not block');
      continue;
     }
     if(d.kind==='auto'){
      const side=d.side?d.side:1;
      place(s,u,d.x+F.vx*side*1.3,d.z+F.vz*side*1.3,d.y);
      assert(waitDoor(s,st,i,x=>x.o>=.97,Math.round(.6/DT)+5,tag),tag+': auto door did not open near the player');
      // walk through while open
      place(s,u,d.x+F.vx*side*1.3,d.z+F.vz*side*1.3,d.y);u.look=Math.atan2(F.vx*side,F.vz*side);
      const clear=stepWalk(s,u,u.look,18,tag);assert(clear,tag+': clipped open auto slab');
      const pr=(u.x-d.x)*F.vx+(u.z-d.z)*F.vz;assert(pr*side<-.5,tag+': did not walk through auto door ('+pr.toFixed(2)+')');
      // put the body in the doorway: a closing / one-way auto door must not close through it or move it
      place(s,u,d.x,d.z,d.y);const bx=u.x,bz=u.z;
      for(let k=0;k<80;k++){s.step(DT);fin(map,st,u,tag);assert(Math.abs(u.x-bx)<1e-6&&Math.abs(u.z-bz)<1e-6,tag+': auto door pushed the player');assert(!Doors.blocked(map,st,bx,bz,.45,u.y,1.8),tag+': auto door closed onto the player');}
      assert(st[i].o>0,tag+': auto door closed on a body in the doorway');
      place(s,u,home[0],home[2],home[1]);assert(waitDoor(s,st,i,x=>x.o===0,120,tag),tag+': auto door did not close after player left');
      assert(Doors.blocked(map,st,d.x,d.z,.45,d.y+.9,1.8),tag+': closed auto door does not block');
      continue;
     }
     throw Error('unknown door kind '+d.kind);
    }catch(e){fails.push(e.message.split('\n')[0]);}
   }
  }catch(e){fails.push('load world: '+e.message.split('\n')[0]);}
  if(fails.length){allOK=false;results.push([map,'FAIL',fails.join(' | ')]);console.log('FAIL '+map+': '+fails.join(' | '));}
  else{const desc=L.map(d=>d.id).join(', ');results.push([map,'PASS',L.length+' doors OK: '+desc+(notes.length?' ('+notes.join('; ')+')':'')]);console.log('PASS '+map+': '+L.length+' doors OK: '+desc+(notes.length?' ('+notes.join('; ')+')':''));}
 }
 console.log('\nSummary: '+results.filter(r=>r[1]==='PASS').length+'/'+MAPS.length+' maps PASS');
 for(const r of results)console.log(r[0]+': '+r[1]+' - '+r[2]);
 process.exit(allOK?0:1);
})().catch(e=>{console.error(e);process.exit(1);});
