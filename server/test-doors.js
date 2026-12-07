// Interactive map doors (vendor/doors.cjs, server spike.js world.blocked / world.ray / traceShot / shotImpact):
//  1. Data: only the maps that have doors in VALORANT carry them; every door has a unique id, a sane size, stands on a
//     nav floor and fills a real doorway of the map's collision (jambs on both ends of its width axis, open across it).
//  2. Blocks closed (movement + shots), passes open; auto proximity (Bind: one-way, shots pass), shutter USE at rest
//     only + travel time + 500 HP, rotating doors (closed at rest, passable mid-turn), destructible HP, panels,
//     a closing door never shuts on a unit, bots press switches / break doors (assist).
//  3. SpikeSimulation: world collision / rays include doors, USE toggles in range only, shots damage destructible doors,
//     bots open a closed door, and the snapshot carries the rows.
//   DOORS_MAPS=ascent,abyss narrows the map data check.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {loadWorld} from './src/world.js';import {SpikeSimulation} from './src/spike.js';
process.chdir(new URL('.',import.meta.url).pathname);
const Doors=createRequire(import.meta.url)('../vendor/doors.cjs');
const assets={fetch:async r=>new Response(await fs.promises.readFile('public'+new URL(r.url).pathname))};
// VALORANT: Icebox, Pearl and Split have no doors
assert.deepEqual(Object.keys(Doors.DATA).sort(),['abyss','ascent','bind','breeze','fracture','haven','lotus','sunset'],'door maps');
const run=(M,st,U,t,dt=.05)=>{for(let i=0;i<Math.round(t/dt);i++)Doors.step(M,st,U,dt);};
const maps=(process.env.DOORS_MAPS||Object.keys(Doors.DATA).join(',')).split(',');
for(const key of maps){const L=Doors.list(key);assert(L.length>0,key+': no doors');
 assert.equal(new Set(L.map(d=>d.id)).size,L.length,key+': duplicate door id');
 for(const d of L){assert((d.kind==='panel'?d.w>=.9:d.w>=1.5)&&d.w<=7,key+' '+d.id+': width '+d.w);assert(d.h>=2&&d.h<=4.5,key+' '+d.id+': height '+d.h);assert(['auto','toggle','rotate','break','panel'].includes(d.kind),key+' '+d.id+': kind');assert((d.kind==='break'||d.kind==='panel')?d.hp>0:true,key+' '+d.id+': hp');assert(Number.isFinite(d.a),key+' '+d.id+': yaw');}
 const w=await loadWorld(assets,key);
 for(const d of L){let best=1e9;for(const p of w.nav.nodes){const q=(p[0]-d.x)**2+(p[2]-d.z)**2;if(q<best)best=q;}
  assert(Math.sqrt(best)<4.5,key+' '+d.id+': not on the navigation ('+Math.sqrt(best).toFixed(1)+' m)');
  let fy=1e9;for(const p of w.nav.nodes)if(Math.hypot(p[0]-d.x,p[2]-d.z)<2.5)fy=Math.min(fy,Math.abs(p[1]-d.y));assert(fy<2.2,key+' '+d.id+': floor '+d.y+' is not a nav floor');
  if(d.kind==='panel'||d.id==='breeze-mid'||d.id==='fracture-a-door')continue;// panels cover a wall face; the Breeze Mid / Fracture A Hall doorways open onto corridors with no floor or nav in the port (Fracture: the hall door is baked closed into the mesh at x 26.5)
  // the slab fills a doorway: a jamb within reach of both ends of the width axis, nothing static in the slab's middle,
  // and a walkable passage on both sides
  const F=Doors.frame(d),o=[d.x,d.y+1,d.z],r1=w.ray(o,[F.ux,0,F.uz],d.w),r2=w.ray(o,[-F.ux,0,-F.uz],d.w);
  assert(Math.abs(r1-d.w/2)<.45&&Math.abs(r2-d.w/2)<.45,key+' '+d.id+': jambs at '+r1.toFixed(2)+' / '+r2.toFixed(2)+' (half width '+(d.w/2).toFixed(2)+')');
  assert(!w.blocked(d.x,d.z,.3,d.y+.3,1.4),key+' '+d.id+': the doorway centre is solid geometry');
  for(const s of [-1,1])assert(w.ray(o,[s*F.vx,0,s*F.vz],1.5)>=1.5,key+' '+d.id+': passage blocked on side '+s);
 }
 console.log(key+': '+L.length+' doors, '+L.map(d=>d.kind).join('/'));}
// orientation: the blocking box spans the door's width axis
{const d=Doors.door('ascent','ascent-b-market'),b=Doors.box(d,{o:0}),a=d.a*Math.PI/180;assert(Math.abs(b.ux-Math.cos(a))<1e-9&&Math.abs(b.uz-Math.sin(a))<1e-9,'yaw frame');
 const st=Doors.newState('ascent');Doors.setOpen('ascent',st,d.id,false);const F=Doors.frame(d);
 assert(Doors.blocked('ascent',st,d.x+F.ux*(d.w/2-.5),d.z+F.uz*(d.w/2-.5),.45,d.y,1.8),'closed slab reaches the jamb along its yaw');
 assert(!Doors.blocked('ascent',st,d.x+F.vx*1,d.z+F.vz*1,.45,d.y,1.8),'1 m in front of the slab is clear');}
// 2. pure behaviour: shutters (Ascent)
{const M='ascent',A='ascent-b-market',st=Doors.newState(M),d=Doors.door(M,A),F=Doors.frame(d),i=Doors.list(M).indexOf(d);
 assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'a shutter starts the round open');
 assert(Doors.toggle(M,st,A),'toggle at rest');assert(!Doors.toggle(M,st,A),'no re-activation while it moves');
 run(M,st,[],1);assert(st[i].o>.5&&st[i].o<.8,'travel takes seconds (o '+st[i].o.toFixed(2)+' after 1 s)');
 run(M,st,[],2.2);assert.equal(st[i].o,0,'closed after ~3 s');
 assert(Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'a closed door blocks movement');
 assert(!Doors.blocked(M,st,d.x+F.ux*(d.w/2+.6),d.z+F.uz*(d.w/2+.6),.45,d.y+.9,1.8),'nothing past the jamb');
 const o=[d.x-F.vx*4,d.y+.9,d.z-F.vz*4],r=Doors.ray(M,st,o[0],o[1],o[2],F.vx,0,F.vz,20);assert(r&&r.id===A&&Math.abs(r.distance-4)<.4,'a closed door stops a shot');
 assert(Doors.toggle(M,st,A));run(M,st,[],1.6);assert(Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'half-raised shutter still blocks a standing unit');
 run(M,st,[],1.6);assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'an open door passes movement');
 assert(!Doors.ray(M,st,o[0],o[1],o[2],F.vx,0,F.vz,20),'an open door passes shots');
 assert(Doors.near(M,st,d.x-F.vx*1.2,d.z-F.vz*1.2,2.2,d.y)!==null,'USE range finds the door');
 assert(Doors.near(M,st,d.x-F.vx*6,d.z-F.vz*6,2.2,d.y)===null,'USE range is local');
 // closing onto a unit standing in the doorway waits for it
 Doors.toggle(M,st,A);const U=[{x:d.x,y:d.y,z:d.z}];run(M,st,U,4);assert(!Doors.blocked(M,st,d.x+F.vx*1.2,d.z+F.vz*1.2,.45,d.y,1.8)&&st[i].o>0,'a closing shutter never traps a unit');
 run(M,st,[],4);assert.equal(st[i].o,0,'and closes once the doorway is clear');
 // 500 HP: destroyed = open for the round
 for(let k=0;k<12;k++)Doors.damage(M,st,A,40);assert(!Doors.dead(st[i]),'480 damage leaves it standing');Doors.damage(M,st,A,40);assert(Doors.dead(st[i])&&!Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'500 HP: destroyed door is open');
 assert(!Doors.toggle(M,st,A),'a destroyed door takes no USE');Doors.reset(M,st);assert(st[i].hp===500&&st[i].o===1,'reset: open, full HP');}
// Bind: one-way auto doors in the teleporter exit rooms, gunfire passes
{const M='bind',d=Doors.door(M,'bind-b-exit'),F=Doors.frame(d),st=Doors.newState(M),inside={x:d.x+F.vx*d.side*1.2,y:d.y,z:d.z+F.vz*d.side*1.2},outside={x:d.x-F.vx*d.side*1.2,y:d.y,z:d.z-F.vz*d.side*1.2};
 run(M,st,[],1);assert(Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'auto stays closed with nobody near');
 run(M,st,[outside],1);assert(Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'a unit outside the exit room cannot open it');
 assert(!Doors.ray(M,st,outside.x,d.y+1,outside.z,F.vx*d.side,0,F.vz*d.side,5),'gunfire passes the closed exit door');
 run(M,st,[inside],.6);assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'opens for a unit inside the room');
 run(M,st,[],.5);assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'the close delay holds it open');
 run(M,st,[],4);assert(Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'auto closes once alone');}
// Fracture / Breeze: two-way auto doors
{const M='fracture',d=Doors.door(M,'fracture-a-door'),F=Doors.frame(d),st=Doors.newState(M);for(const s of [-1,1]){Doors.reset(M,st);run(M,st,[{x:d.x+F.vx*s*1.5,y:d.y,z:d.z+F.vz*s*1.5}],.6);assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'A Hall door opens from side '+s);}
 Doors.reset(M,st);assert(Doors.ray(M,st,d.x-F.vx*3,d.y+1,d.z-F.vz*3,F.vx,0,F.vz,6),'a closed auto door stops shots');}
// Lotus: rotating doors
{const M='lotus',A='lotus-a-door',d=Doors.door(M,A),i=Doors.list(M).indexOf(d),st=Doors.newState(M);
 assert(Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'a rotating door is closed at rest');
 assert(Doors.toggle(M,st,A));run(M,st,[],2);assert(Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'closed early in the turn');
 run(M,st,[],3);assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'passable mid-turn (5 s)');assert(!Doors.toggle(M,st,A),'no re-activation mid-turn');
 run(M,st,[],5.1);assert.equal(st[i].o,1,'the turn takes 10 s');assert(Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'closed again after 180 degrees');
 assert(Doors.toggle(M,st,A),'and turns back');run(M,st,[],5);assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y,1.8),'passable on the way back');
 const w=Doors.door(M,'lotus-breakable'),j=Doors.list(M).indexOf(w);assert.equal(w.hp,400,'Lotus wall 400 HP');for(let k=0;k<10;k++)Doors.damage(M,st,w.id,40);assert(Doors.dead(st[j])&&!Doors.blocked(M,st,w.x,w.z,.45,w.y,1.8),'wall destroyed');}
{const M='abyss',A='abyss-a-vent-1',d=Doors.door(M,A),st=Doors.newState(M);
 assert(Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'a destructible door starts closed');
 Doors.damage(M,st,A,30);assert(st[0].hp===d.hp-30,'damage lands');
 for(let i=0;i<6;i++)Doors.damage(M,st,A,30);
 assert(st[0].hp===0&&Doors.dead(st[0]),'HP reaches 0');assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'a destroyed door is gone');
 assert(!Doors.ray(M,st,d.x-4,d.y+.9,d.z,1,0,0,20),'a destroyed door passes shots');
 Doors.reset(M,st);assert(st[0].hp===d.hp&&Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'reset restores it');
 // a bot pressed against a vent door shoots it down
 for(let k=0;k<40;k++)Doors.assist(M,st,[{x:d.x+.8,y:d.y,z:d.z}],.05);assert(Doors.dead(st[0]),'bot assist breaks a 120 HP vent door in 2 s');}
{const M='lotus',st=Doors.newState(M),d=Doors.door(M,'lotus-c-door'),F=Doors.frame(d);Doors.assist(M,st,[{x:d.x+F.vx,y:d.y,z:d.z+F.vz}],.05);assert(st[1].tgt===1,'bot assist presses a rotating door switch');
 const s2=Doors.newState('ascent');Doors.setOpen('ascent',s2,'ascent-a-tree',false);const a=Doors.door('ascent','ascent-a-tree'),G=Doors.frame(a);Doors.assist('ascent',s2,[{x:a.x-G.vx,y:a.y,z:a.z-G.vz}],.05);assert.equal(s2[1].tgt,1,'bot assist reopens a closed shutter');}
{const M='haven',d=Doors.door(M,'haven-mid-1'),st=Doors.newState(M);
 assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'a Mid Doors panel never blocks movement');
 assert(Doors.ray(M,st,d.x-4,d.y+.9,d.z,1,0,0,20),'a panel stops shots');
 for(let i=0;i<20;i++){Doors.damage(M,st,'haven-mid-1',30);Doors.damage(M,st,'haven-mid-2',30);}
 assert(Doors.dead(st[0])&&Doors.dead(st[1]),'panels destroyed');assert(!Doors.ray(M,st,d.x-4,d.y+.9,d.z,1,0,0,20),'destroyed panels pass shots');
}
{const M='sunset',st=Doors.newState(M),rows=Doors.rows(M,st);assert(rows.length===Doors.list(M).length);
 rows[0][1]=0;rows[0][2]=0;assert(Doors.apply(M,st,rows));assert.equal(st[0].o,0);}
// 3. SpikeSimulation
{const key='ascent',w=await loadWorld(assets,key),s=new SpikeSimulation(w,'five',key,()=>.5),u=s.add('one');s.add('two');s.start(false);
 const A='ascent-a-tree',d=Doors.door(key,A),F=Doors.frame(d),st=s.doorState;
 assert.deepEqual(s.snapshot().dr.length,Doors.list(key).length,'snapshot rows');
 assert(Doors.setOpen(key,st,A,false),'close the shutter for the collision checks');
 assert(s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'world.blocked includes a closed door');
 const o=[d.x-F.vx*4,d.y+.9,d.z-F.vz*4],dir=[F.vx,0,F.vz];
 const tsClosed=s.traceShot(o,dir,20);assert(tsClosed<4.4,'traceShot stops at the door');
 Doors.setOpen(key,st,A,true);const tsOpen=s.traceShot(o,dir,20);assert(tsOpen>tsClosed+.5,'the open door lets the shot through (closed '+tsClosed.toFixed(2)+', open '+tsOpen.toFixed(2)+')');
 Doors.setOpen(key,st,A,false);
 Object.assign(u,{x:d.x-F.vx*1.1,y:d.y,z:d.z-F.vz*1.1,alive:true});s.inputAt=s.time+1;
 assert(!s.command(u,{t:'door',id:'ascent-b-market'}),'USE only acts on the nearby door');
 assert(s.command(u,{t:'door',id:A}),'USE toggles the nearby door');for(let i=0;i<70;i++)s.step(.05);
 assert(!s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'the server door opens');
 Object.assign(u,{x:d.x-F.vx*6,y:d.y,z:d.z-F.vz*6});assert(!s.command(u,{t:'door',id:A}),'USE out of range does nothing');
 // breakable: four 30-damage shots open a 120 HP door through traceShot / shotImpact
 const B='abyss-a-vent-1',aw=await loadWorld(assets,'abyss'),s2=new SpikeSimulation(aw,'five','abyss',()=>.5);s2.add('a');s2.add('b');s2.start(false);
 const d2=Doors.door('abyss',B),o2=[d2.x+3,d2.y+1,d2.z],N2={x:-1,z:0},wep={damageRanges:[{rangeStartMeters:0,rangeEndMeters:100,bodyDamage:30},{rangeStartMeters:100,rangeEndMeters:200,bodyDamage:20}]};
 for(let i=0;i<4;i++){const ts=s2.traceShot(o2,[N2.x,0,N2.z],50);assert(ts<3.2,'shot '+(i+1)+' stops at the vent door');s2.shotImpact(o2,[N2.x,0,N2.z],ts,wep);assert.equal(s2.doorState[0].hp,d2.hp-30*(i+1),'shot '+(i+1)+' HP');}
 assert(s2.traceShot(o2,[N2.x,0,N2.z],50)>10,'a destroyed vent door passes shots');
 // a server bot standing at a closed rotating door presses its switch
 const lw=await loadWorld(assets,'lotus'),s3=new SpikeSimulation(lw,'five','lotus',()=>.5);s3.add('h');s3.start(false);const bot=s3.units.find(x=>!x.human),ld=Doors.door('lotus','lotus-a-door'),LF=Doors.frame(ld);
 if(bot){Object.assign(bot,{x:ld.x+LF.vx,y:ld.y,z:ld.z+LF.vz,alive:true});s3.doorTick(.05);assert.equal(s3.doorState[0].tgt,1,'server bot presses the Lotus A door switch');}
}
console.log('test-doors: OK');
