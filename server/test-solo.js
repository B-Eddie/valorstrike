// Server-backed solo rooms: Surf (Boreas / Utopia), Aim Training and Range. One human, no enemy AI, never ranked.
// Gameplay is authoritative on the server: Surf hull physics / checkpoints / finish / per-map best / restart,
// Aim Training 60 s with every AIM_W gun and target score, Range drills (free, strafing bots, Spike defuse,
// spray wall) and the free buy menu. Scores, timers, hits, kills and bests come from the server simulation only.
import assert from 'node:assert/strict';
import {createSim,SOLO_MODES,ALL_MODES} from './src/modes.js';
import {SoloSimulation,AIM_W,RANGE_DRILLS} from './src/solo.js';
assert.deepEqual([...SOLO_MODES],['surf','aim','range']);
assert.deepEqual([...AIM_W],['Classic','Sheriff','Spectre','Phantom','Vandal','Guardian','Operator','Knife']);
assert.deepEqual([...RANGE_DRILLS],['free','strafe','spike','spray']);
for(const m of SOLO_MODES)assert(ALL_MODES.includes(m));
const nodes=[[0,0,0],[6,0,-6],[0,0,-12],[-8,0,-20],[4,0,-30],[-6,0,-40]];
const W={map:{attacker:[0,0,0],defender:[0,0,-40],sites:{A:[0,0,0]},callouts:[]},nav:{nodes,adj:nodes.map((_,i)=>nodes.map((_,j)=>j).filter(j=>j!==i))},playable:nodes.map((_,i)=>i),allowed:new Set(nodes.map((_,i)=>i)),near:(x,z)=>0,ground:()=>0,blocked:()=>false,ray:()=>Infinity};
function mk(mode,map='ascent',rng=()=>.5){const s=createSim(W,mode,map,rng);assert(s instanceof SoloSimulation);assert.equal(s.gm,mode);assert.equal(s.mode,'dm');assert.equal(s.maxHumans,1);assert.equal(s.minHumans,1);assert.equal(s.ranked,false);assert.equal(s.tdmAbil,false);s.add('Solo','Jett',true);s.start(false);return s;}
function input(s,h,o={}){return s.command(h,{t:'in',seq:(h.lastSeq|0)+1,r:0,p:0,f:0,s:0,j:0,c:0,w:0,ads:0,az:0,h4:0,hg:0,fire:0,kh:0,alt:0,cb:0,u:0,e:0,...o});}

// ---- Aim Training: 60 s, four targets, every AIM_W gun, server scoring ----
{
 const s=mk('aim'),h=s.units.find(u=>u.human),targets=s.units.filter(u=>!u.human);
 assert.equal(h.weapon,'Vandal');assert.equal(s.matchLen,60);assert.equal(s.remaining,60);
 assert.equal(targets.length,4,'aim spawns four targets');assert(targets.every(u=>u.soloTarget&&u.alive&&u.hp>0));
 assert(targets.every(u=>s.think(u)===false),'aim targets never think or fire');
 assert.equal(s.snapshot().solo.mode,'aim');assert.equal(s.snapshot().solo.targets.length,4);
 for(const w of AIM_W){assert.equal(s.command(h,{t:'equip',w}),true,'aim allows '+w);assert.equal(h.weapon,w);}
 assert.equal(s.command(h,{t:'equip',w:'Odin'}),false,'aim refuses guns outside AIM_W');
 assert.equal(s.command(h,{t:'buy',n:'Vandal'}),false,'no economy in aim');
 // Sphere target: one hit, 100 points, immediate replacement keeps four targets.
 const sph=s.targets[0];for(const t of s.targets.slice(1)){t.x=100;t.y=100;t.z=100;}
 Object.assign(sph,{type:'sph',drill:'free',x:0,y:1.6,z:0.5,hp:1,armor:0,alive:true,dead:false,born:s.time,vx:0,flip:0});
 s.command(h,{t:'equip',w:'Knife'});h.fireAt=0;input(s,h,{fire:1});s.step(.05);
 assert.equal(s.aimStats.score,100,'sphere kill scores 100');assert.equal(s.aimStats.kills,1);assert.equal(s.aimStats.hits,1);assert.equal(s.aimStats.shots,1);
 assert.equal(s.targets.length,4,'killed free target is replaced');assert.equal(s.snapshot().solo.score,100);
 // Bot headshot: 150 + 50 bonus, headshot counted.
 s.targets.slice().forEach(t=>s.removeTarget(t));
 const bot=s.addTarget();Object.assign(bot,{type:'bot',drill:'free',x:0,y:0,z:-5,hp:100,armor:0,alive:true,dead:false,born:s.time,vx:0,flip:0});s.targets.push(bot);
 s.command(h,{t:'equip',w:'Vandal'});h.fireAt=0;input(s,h,{p:Math.atan2(1.75-1.6,7),fire:1});s.step(.05);
 assert.equal(s.aimStats.kills,2);assert.equal(s.aimStats.hs,1,'headshot counted');assert.equal(s.aimStats.score,300,'bot headshot scores 200');
 // Head-only target: a body hit is ignored, a head hit scores 200.
 s.targets.slice().forEach(t=>s.removeTarget(t));
 const head=s.addTarget();Object.assign(head,{type:'head',drill:'free',x:0,y:0,z:-5,hp:100,armor:0,alive:true,dead:false,born:s.time,vx:0,flip:0});s.targets.push(head);
 h.fireAt=0;input(s,h,{p:Math.atan2(1.0-1.6,7),fire:1});s.step(.05);
 assert.equal(s.aimStats.hits,2,'head-only body hit is not a hit');assert.equal(s.aimStats.score,300);assert.equal(head.alive,true);
 h.fireAt=0;input(s,h,{p:Math.atan2(1.75-1.6,7),fire:1});s.step(.05);
 assert.equal(s.aimStats.score,500,'head-only headshot scores 200');assert.equal(s.aimStats.kills,3);
 // Timer end is server-owned and records the best score.
 s.remaining=.01;s.step(.05);assert.equal(s.phase,'post');assert.equal(s.solo.finished,true);assert.equal(s.solo.time,60);assert.equal(s.solo.score,500);assert.equal(s.solo.best,500);
}

// ---- Range: free practice, strafing bots, Spike defuse, spray wall, free buy menu ----
{
 const s=mk('range'),h=s.units.find(u=>u.human);
 assert.equal(s.range.drill,'free');assert.equal(s.targets.length,4);assert.equal(s.matchLen,120);
 assert.equal(s.command(h,{t:'equip',w:'Odin'}),true,'range free buy menu allows every gun');assert.equal(s.command(h,{t:'equip',w:'Knife'}),true);assert.equal(s.command(h,{t:'equip',w:'Blade Storm'}),false);
 assert.equal(s.command(h,{t:'solo',a:'drill',d:'nope'}),false);
 // Strafe: five bots at fixed lanes, 100 hp + 50 shields, 2 s respawn, TTK recorded.
 assert.equal(s.command(h,{t:'solo',a:'drill',d:'strafe'}),true);
 assert.equal(s.range.drill,'strafe');assert.equal(s.targets.length,5);
 assert.deepEqual(s.targets.map(t=>[t.x0,t.z0]),[[-8,-13],[-4,-13],[0,-13],[4,-13],[8,-13]]);
 assert(s.targets.every(t=>t.hp===100&&t.armor===50&&t.alive));
 const st=s.targets[2];st.hp=1;st.armor=0;h.x=0;h.z=2;h.look=0;h.pitch=Math.atan2(1.0-1.6,15);
 s.command(h,{t:'equip',w:'Vandal'});h.fireAt=0;input(s,h,{p:h.pitch,fire:1});s.step(.05);
 assert.equal(st.dead,true,'strafe bot killed');assert(s.range.ttk[2]>0,'strafe TTK recorded');assert.equal(s.aimStats.score,150);
 input(s,h,{fire:0});for(let i=0;i<42;i++)s.step(.05);assert.equal(st.alive,true,'strafe bot respawns after 2 s');assert.equal(st.hp,100);assert.equal(st.armor,50);
 // Spike: 45 s fuse, hold E within 1.8 m, 7 s defuse, half at 3.5 s, dummies pop on start, reset after 3 s.
 assert.equal(s.command(h,{t:'solo',a:'drill',d:'spike'}),true);
 assert.equal(s.targets.length,3);assert(s.targets.every(t=>t.dead&&!t.alive));assert.equal(s.range.spike.t,45);
 h.x=0;h.z=-5;h.vx=h.vz=0;h.look=0;h.pitch=0;
 input(s,h,{e:1});
 for(let i=0;i<72;i++)s.step(.05);
 assert.equal(s.range.spike.pop,true,'dummies pop on defuse start');assert.equal(s.targets.filter(t=>t.alive).length,3);
 assert.equal(s.range.spike.half,true,'half defuse at 3.5 s');assert(s.range.spike.dp>=3.5&&s.range.spike.dp<7);
 for(let i=0;i<72;i++)s.step(.05);
 assert(s.range.spike.done>0,'defuse completes at 7 s');assert.equal(s.range.spike.pct,100);
 for(let i=0;i<62;i++)s.step(.05);
 assert(s.range.spike.t>44,'spike drill resets after 3 s');assert.equal(s.range.spike.done,0);assert(s.targets.every(t=>t.dead));
 // Spike detonation also resets after 3 s.
 s.range.spike.t=.01;input(s,h,{e:0});s.step(.05);assert.equal(s.range.spike.done,3);for(let i=0;i<62;i++)s.step(.05);assert(s.range.spike.t>44);
 // Spray wall: shots mark the wall, T / clear empties the marks.
 assert.equal(s.command(h,{t:'solo',a:'drill',d:'spray'}),true);assert.equal(s.targets.length,0);
 h.x=0;h.z=2;h.look=0;h.pitch=Math.atan2(3-1.6,10);s.command(h,{t:'equip',w:'Vandal'});h.fireAt=0;input(s,h,{p:h.pitch,fire:1});s.step(.05);
 assert.equal(s.range.spray.length,1,'spray wall hit recorded');assert(s.range.spray[0][0]>=-6&&s.range.spray[0][0]<=6&&s.range.spray[0][1]>=0&&s.range.spray[0][1]<=6);
 assert.equal(s.command(h,{t:'solo',a:'clear'}),true);assert.equal(s.range.spray.length,0);
 // Free practice again; timer end is server-owned.
 assert.equal(s.command(h,{t:'solo',a:'drill',d:'free'}),true);assert.equal(s.targets.length,4);
 s.remaining=.01;s.step(.05);assert.equal(s.phase,'post');assert.equal(s.solo.finished,true);assert.equal(s.solo.time,120);
}

// ---- Surf: Boreas / Utopia hull physics, knife-only, checkpoints, finish, per-map best, restart ----
{
 const s=mk('surf','boreas'),h=s.units.find(u=>u.human);
 assert.equal(s.units.length,1);assert.equal(h.weapon,'Knife');assert.equal(s.solo.map,'boreas');assert.equal(s.solo.mapName,'Boreas');
 assert.equal(s.surfMapData.hulls.length,7,'Boreas: 5 ramps + start + finish');assert.equal(s.surfMapData.ramps.length,5);assert.equal(s.surfMapData.CPS.length,3);
 assert.equal(s.command(h,{t:'equip',w:'Vandal'}),false,'surf is knife-only');assert.equal(s.command(h,{t:'equip',w:'Knife'}),true);
 assert.equal(s.matchLen,0);assert.equal(s.remaining,0);
 // Gravity lands on the start pad; the run timer starts only past the start line.
 for(let i=0;i<20;i++)s.step(.05);assert(s.surf.gr,'lands on start pad');assert(s.surf.p[1]>=0.49&&s.surf.p[1]<=0.51);assert.equal(s.surf.on,false);assert.equal(s.solo.time,0);
 s.surf.p=[0,0.5,-5];s.step(.05);assert.equal(s.surf.on,true);assert(s.surf.t>0,'run timer starts past the start line');
 // Checkpoint 1 triggers at its z plane and records a split.
 s.surf.p=[3,-10,-69];s.step(.05);assert.equal(s.surf.cp,1);assert.equal(s.surf.sp.length,1);assert(s.solo.splits.length===1);
 // Kill plane returns to the last checkpoint without clearing the run timer.
 const t0=s.surf.t;s.surf.p=[0,-100,0];s.step(.05);assert(Math.abs(s.surf.p[0]-3)<1e-6&&Math.abs(s.surf.p[2]+76)<1e-6&&Math.abs(s.surf.p[1]+16.4)<0.1,'kill plane returns to checkpoint 1');assert.equal(s.surf.cp,1);assert(s.surf.t>=t0);
 // Finish on the finish hull ends the run and stores the best time for Boreas.
 const M=s.surfMapData;s.surf.on=true;s.surf.cp=3;s.surf.t=12.34;s.surf.p=[0,M.FIN.y+0.5-0.01,M.FIN.z-2];s.surf.v=[0,0,0];s.step(.05);
 assert.equal(s.phase,'post');assert.equal(s.solo.finished,true);assert.equal(s.solo.score,12.39);assert.equal(s.solo.best,12.39);assert.equal(s.solo.newBest,true);
 // Restart keeps the best and resets the run state.
 const s2=mk('surf','boreas');const h2=s2.units[0];s2.surf.t=5;s2.surf.on=true;s2.surf.cp=2;s2.surf.sp=[1,2];s2.surf.p=[0,-100,0];
 assert.equal(s2.command(h2,{t:'solo',a:'restart'}),true);assert.equal(s2.surf.t,0);assert.equal(s2.surf.on,false);assert.equal(s2.surf.cp,0);assert.equal(s2.surf.sp.length,0);assert.deepEqual(s2.surf.p,[0,1.2,2]);
 // Utopia: its own geometry, ladder, checkpoints and best (separate from Boreas).
 const u=mk('surf','utopia');assert.equal(u.solo.map,'utopia');assert.equal(u.solo.mapName,'Utopia');assert.equal(u.surfMapData.hulls.length,15,'Utopia hulls');assert.equal(u.surfMapData.CPS.length,3);assert(u.surfMapData.lad,'Utopia ladder');
 const UM=u.surfMapData;u.surf.on=true;u.surf.cp=3;u.surf.t=20;u.surf.p=[0,UM.FIN.y+0.5-0.01,UM.FIN.z-2];u.surf.v=[0,0,0];u.step(.05);
 assert.equal(u.phase,'post');assert.equal(u.solo.best,20.05);assert.equal(u.solo.map,'utopia');
 // Best is per map: a Boreas best does not fill Utopia's, and a faster run replaces the map's best.
 const b=mk('surf','boreas');b.soloBest.boreas=15;b.soloBestSplits.boreas=[1,2,3];b.surf.on=true;b.surf.cp=3;b.surf.t=10;b.surf.p=[0,b.surfMapData.FIN.y+0.5-0.01,b.surfMapData.FIN.z-2];b.surf.v=[0,0,0];b.step(.05);
 assert.equal(b.solo.best,10.05);assert.equal(b.solo.newBest,true);assert.equal(b.soloBest.utopia,null);
 const c=mk('surf','boreas');c.soloBest.boreas=5;c.surf.on=true;c.surf.cp=3;c.surf.t=9;c.surf.p=[0,c.surfMapData.FIN.y+0.5-0.01,c.surfMapData.FIN.z-2];c.surf.v=[0,0,0];c.step(.05);
 assert.equal(c.solo.best,5);assert.equal(c.solo.newBest,false);
}

// ---- Worker: solo rooms are in the live mode list, one human max, bots forced off, start skips Agent Select ----
import fs from 'node:fs';const src=fs.readFileSync(new URL('./src/worker.js',import.meta.url),'utf8');
assert(src.includes("MODES=['dm','tdm','esc','skm','surf','aim','range','retake','rifle','duel']"));
assert(src.includes("const SURF_MAPS=['boreas','utopia']"));
assert(src.includes("Solo room is full"));
assert(src.includes("this.sim?.maxHumans===1){this.botsEnabled=false;this.sim.noBots=true;this.sim.minHumans=1;}"));
assert(src.includes("if(this.gm()==='dm'||SOLO_MODES.includes(this.gm())||ROUND_MODES.includes(this.gm()))this.startMatch();else this.startSelect();"));
assert(src.includes('solo:this.sim.maxHumans===1'));
assert(src.includes('sim.soloBest={...old.soloBest}'));
console.log('Solo rooms: Surf Boreas/Utopia hull physics, checkpoints, finish, per-map best and restart; Aim 60 s with every AIM_W gun and server scoring; Range free / strafe / Spike defuse / spray wall drills and free buy menu; all server-authoritative, one human, never ranked');
