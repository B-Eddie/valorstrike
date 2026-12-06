// Interactive map doors (vendor/doors.cjs, server spike.js world.blocked / world.ray / traceShot / shotImpact):
//  1. Data: every door has a unique id, a sane width / height / floor, and stands on walkable navigation.
//  2. Blocks closed (movement + shots), passes open; auto proximity, toggle / swing USE, destructible HP and panel behaviour.
//  3. SpikeSimulation: world collision / rays include doors, USE toggles in range only, shots damage destructible doors,
//     and the snapshot carries the rows.
//   DOORS_MAPS=ascent,abyss narrows the map data check.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {loadWorld} from './src/world.js';import {SpikeSimulation} from './src/spike.js';
process.chdir(new URL('.',import.meta.url).pathname);
const Doors=createRequire(import.meta.url)('../vendor/doors.cjs');
const assets={fetch:async r=>new Response(await fs.promises.readFile('public'+new URL(r.url).pathname))};
const maps=(process.env.DOORS_MAPS||Object.keys(Doors.DATA).join(',')).split(',');
for(const key of maps){const L=Doors.list(key);assert(L.length>0,key+': no doors');
 assert.equal(new Set(L.map(d=>d.id)).size,L.length,key+': duplicate door id');
 for(const d of L){assert((d.kind==='panel'?d.w>=.9:d.w>=1.5)&&d.w<=7,key+' '+d.id+': width '+d.w);assert(d.h>=2&&d.h<=4.5,key+' '+d.id+': height '+d.h);assert(['auto','toggle','swing','break','panel'].includes(d.kind),key+' '+d.id+': kind');assert((d.kind==='break'||d.kind==='panel')?d.hp>0:true,key+' '+d.id+': hp');}
 const w=await loadWorld(assets,key);
 for(const d of L){let best=1e9;for(const p of w.nav.nodes){const q=(p[0]-d.x)**2+(p[2]-d.z)**2;if(q<best)best=q;}
  assert(Math.sqrt(best)<4.5,key+' '+d.id+': not on the navigation ('+Math.sqrt(best).toFixed(1)+' m)');
  let fy=1e9;for(const p of w.nav.nodes)if(Math.hypot(p[0]-d.x,p[2]-d.z)<2.5)fy=Math.min(fy,Math.abs(p[1]-d.y));assert(fy<2.2,key+' '+d.id+': floor '+d.y+' is not a nav floor');}
 console.log(key+': '+L.length+' doors, '+L.map(d=>d.kind).join('/'));}
// 2. pure behaviour
{const M='ascent',A='ascent-b-market',st=Doors.newState(M),d=Doors.door(M,A),F=d.ax?{x:0,z:1}:{x:1,z:0},N=d.ax?{x:-1,z:0}:{x:0,z:-1};
 assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'an operated door starts open');
 assert(Doors.toggle(M,st,A),'toggle in place');for(let i=0;i<40;i++)Doors.step(M,st,[],.05);
 assert(Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'a closed door blocks movement');
 assert(!Doors.blocked(M,st,d.x+F.x*(d.w/2+.6),d.z+F.z*(d.w/2+.6),.45,d.y+.9,1.8),'the doorway edge is clear beside the closed door');
 const o=[d.x-N.x*4,d.y+.9,d.z-N.z*4],r=Doors.ray(M,st,o[0],o[1],o[2],N.x,0,N.z,20);assert(r&&r.id===A&&Math.abs(r.distance-4)<.4,'a closed door stops a shot');
 assert(Doors.toggle(M,st,A));for(let i=0;i<40;i++)Doors.step(M,st,[],.05);
 assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'an open door passes movement');
 assert(!Doors.ray(M,st,o[0],o[1],o[2],N.x,0,N.z,20),'an open door passes shots');
 assert(Doors.near(M,st,d.x-F.x*1.2,d.z-F.z*1.2,2.2,d.y)!==null,'USE range finds the door');
 assert(Doors.near(M,st,d.x-F.x*6,d.z-F.z*6,2.2,d.y)===null,'USE range is local');
}
{const M='bind',d=Doors.door(M,'bind-a-short'),st=Doors.newState(M);
 Doors.step(M,st,[],.5);Doors.step(M,st,[],.5);assert(Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'auto stays closed with nobody near');
 Doors.step(M,st,[{x:d.x,y:d.y,z:d.z}],.6);assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'auto opens for a unit');
 for(let i=0;i<10;i++)Doors.step(M,st,[],.05);
 assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'the close delay holds it open');
 for(let i=0;i<80;i++)Doors.step(M,st,[],.05);assert(Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'auto closes once alone');
}
{const M='abyss',A='abyss-a-vent-1',d=Doors.door(M,A),st=Doors.newState(M);
 assert(Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'a destructible door starts closed');
 Doors.damage(M,st,A,30);assert(st[0].hp===d.hp-30,'damage lands');
 for(let i=0;i<6;i++)Doors.damage(M,st,A,30);
 assert(st[0].hp===0&&Doors.dead(st[0]),'HP reaches 0');assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'a destroyed door is gone');
 assert(!Doors.ray(M,st,d.x-4,d.y+.9,d.z,1,0,0,20),'a destroyed door passes shots');
 Doors.reset(M,st);assert(st[0].hp===d.hp&&Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'reset restores it');
}
{const M='haven',d=Doors.door(M,'haven-mid-1'),st=Doors.newState(M);
 assert(!Doors.blocked(M,st,d.x,d.z,.45,d.y+.9,1.8),'a Mid Doors panel never blocks movement');
 assert(Doors.ray(M,st,d.x-4,d.y+.9,d.z,1,0,0,20),'a panel stops shots');
 for(let i=0;i<20;i++){Doors.damage(M,st,'haven-mid-1',30);Doors.damage(M,st,'haven-mid-2',30);}
 assert(Doors.dead(st[0])&&Doors.dead(st[1]),'panels destroyed');assert(!Doors.ray(M,st,d.x-4,d.y+.9,d.z,1,0,0,20),'destroyed panels pass shots');
}
{const M='icebox',st=Doors.newState(M),rows=Doors.rows(M,st);assert(rows.length===Doors.list(M).length);
 rows[1][1]=0;rows[1][2]=0;assert(Doors.apply(M,st,rows));assert.equal(st[1].o,0);}
// 3. SpikeSimulation
{const key='ascent',w=await loadWorld(assets,key),s=new SpikeSimulation(w,'five',key,()=>.5),u=s.add('one');s.add('two');s.start(false);
 const A='ascent-a-tree',d=Doors.door(key,A),F=d.ax?{x:0,z:1}:{x:1,z:0},N=d.ax?{x:-1,z:0}:{x:0,z:-1},st=s.doorState;
 assert.deepEqual(s.snapshot().dr.length,Doors.list(key).length,'snapshot rows');
 assert(Doors.setOpen(key,st,A,false),'close the shutter for the collision checks');
 assert(s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'world.blocked includes a closed door');
 const tsClosed=s.traceShot([d.x-N.x*4,d.y+.9,d.z-N.z*4],[N.x,0,N.z],20);assert(tsClosed<4.4,'traceShot stops at the door');
 Doors.setOpen(key,st,A,true);const tsOpen=s.traceShot([d.x-N.x*4,d.y+.9,d.z-N.z*4],[N.x,0,N.z],20);assert(tsOpen>tsClosed+.5,'the open door lets the shot through (closed '+tsClosed.toFixed(2)+', open '+tsOpen.toFixed(2)+')');
 Doors.setOpen(key,st,A,false);
 Object.assign(u,{x:d.x-F.x*1.1,y:d.y,z:d.z-F.z*1.1,alive:true});s.inputAt=s.time+1;
 assert(!s.command(u,{t:'door',id:'bind-a-short'}),'USE only acts on the nearby door');
 assert(s.command(u,{t:'door',id:A}),'USE toggles the nearby door');for(let i=0;i<40;i++)s.step(.05);
 assert(!s.world.blocked(d.x,d.z,.45,d.y+.9,1.8),'the server door opens');
 Object.assign(u,{x:d.x-N.x*6,y:d.y,z:d.z-N.z*6});assert(!s.command(u,{t:'door',id:A}),'USE out of range does nothing');
 // breakable: four 30-damage shots open a 120 HP door through traceShot / shotImpact
 const B='abyss-a-vent-1',aw=await loadWorld(assets,'abyss'),s2=new SpikeSimulation(aw,'five','abyss',()=>.5);s2.add('a');s2.add('b');s2.start(false);
 const d2=Doors.door('abyss',B),o2=[d2.x+3,d2.y+1,d2.z],N2={x:-1,z:0},wep={damageRanges:[{rangeStartMeters:0,rangeEndMeters:100,bodyDamage:30},{rangeStartMeters:100,rangeEndMeters:200,bodyDamage:20}]};
 for(let i=0;i<4;i++){const ts=s2.traceShot(o2,[N2.x,0,N2.z],50);assert(ts<3.2,'shot '+(i+1)+' stops at the vent door');s2.shotImpact(o2,[N2.x,0,N2.z],ts,wep);assert.equal(s2.doorState[0].hp,d2.hp-30*(i+1),'shot '+(i+1)+' HP');}
 assert(s2.traceShot(o2,[N2.x,0,N2.z],50)>10,'a destroyed vent door passes shots');
}
console.log('test-doors: OK');
