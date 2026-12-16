// Deathmatch abilities online = the offline page's DM (index.html dmStart0 / dmTick / jKill):
// free-for-all first to 40 kills or 540 s, full kit charges at match start, all charges refilled every 40 s,
// ult points +1 per kill (no TDM points / orbs), Jett / Phoenix / Raze signature refill after 2 kills while empty,
// health packs, no buy / sell, no Spike row. Real DM rooms (createSim('dm')) through the worker's ability messages.
import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {createSim} from './src/modes.js';import {Simulation} from './src/simulation.js';
import {DmSimulation,DM_REFILL,dmAbInit} from './src/dm.js';
const nodes=[[0,0,0],[0,0,-10],[0,0,-40]];
const W={map:{attacker:[0,0,0],defender:[0,0,-40],sites:{A:[0,0,0]},callouts:[]},nav:{nodes,adj:[[1],[0,2],[1]]},playable:[0,1,2],allowed:new Set([0,1,2]),near:(x,z)=>z<-25?2:z<-5?1:0,ground:()=>0,blocked:()=>false,ray:()=>Infinity};
const room=(a='Jett',b='Omen')=>{const s=createSim(W,'dm','ascent',()=>.5);const p=s.add('p',a,true),e=s.add('e',b,true);s.start(false);return {s,p,e};};
const park=(s,u,x,z)=>Object.assign(u,{x,z,y:0,vx:0,vz:0,vy:0,input:{},inputAt:s.time});
const run=(s,sec,f)=>{for(let t=0;t<sec-1e-9;t+=.05){f&&f();s.step(.05);}};
// mode shape and opening charges
{const {s,p,e}=room();
 assert(s instanceof DmSimulation,'createSim(dm) returns DmSimulation');
 assert.deepEqual([s.mode,s.gm,s.tdmAbil,s.spawnRooms,s.tdmOrbs,s.loadoutArmor],[ 'dm','dm',true,false,false,false ]);
 assert.deepEqual([s.matchLen,s.maxKills,s.remaining],[540,40,540],'DM: 540 s, first to 40');
 assert.deepEqual([p.ability.c,p.ability.q,p.ability.e,p.ability.ult],[2,1,1,0],'Jett opens with full charges, no ult');
 assert.deepEqual([e.ability.c,e.ability.q,e.ability.e,e.ability.ult],[2,1,2,0],'Omen opens with full charges, no ult');
 assert.equal(s.command(p,{t:'ab',k:'c'}),true,'Jett Cloudburst casts');assert.equal(p.ability.c,1,'one Cloudburst charge spent');
 assert.equal(s.command(p,{t:'buy',n:'Vandal'}),false,'no buy in DM');assert.equal(s.command(p,{t:'sell',n:'Vandal'}),false,'no sell in DM');
 // 40 s refill restores every charge (and not the ult)
 p.ability.ult=3;run(s,DM_REFILL-1,()=>{park(s,p,0,0);park(s,e,0,-40);});assert.equal(p.ability.c,1,'no refill before 40 s');
 run(s,1,()=>{park(s,p,0,0);park(s,e,0,-40);});assert.deepEqual([p.ability.c,p.ability.q,p.ability.e],[2,1,1],'40 s refill: Jett charges full');
 assert.equal(p.ability.ult,3,'40 s refill keeps ult points');
 // ult: +1 per kill, cast at full
 p.kills+=1;s.step(.05);assert.equal(p.ability.ult,4,'kill gives +1 ult point');
 p.kills+=4;s.step(.05);assert.equal(p.ability.ult,8,'Jett ult full at 8 kills');
 assert.equal(s.command(p,{t:'ab',k:'x'}),true,'Jett Blade Storm casts at full ult');assert.equal(p.ability.ult,0,'ult spent');
 // round state / snapshot shape
 const rs=s.roundState(p);assert.equal(rs.tab,1,'round state tab 1');assert.equal(rs.tl,s.remaining,'round state carries the clock');
 assert(rs.ab&&typeof rs.ab.c==='number','round state carries the kit charges');assert(!('sp' in rs)&&!('tp' in rs)&&!('uc' in rs)&&!('room' in rs),'no Spike / TDM points / room row in DM');
 const sn=s.snapshot();assert(Array.isArray(sn.hpk),'health packs in the DM snapshot');assert(Array.isArray(sn.fx),'effect rows in the DM snapshot');
 assert(!('ts' in sn)&&!('tuo' in sn)&&!('tuz' in sn)&&!('trm' in sn)&&!('fw' in sn),'no team score / TDM orbs / rooms / floor guns in DM');
}
// 2-kill signature refill for Jett / Phoenix / Raze while empty (jKill)
{const {s,p}=room('Phoenix','Omen');p.ability.e=0;p.kills+=1;s.step(.05);assert.equal(p.ability.e,0,'Phoenix Curveball: one kill not enough');
 p.kills+=1;s.step(.05);assert.equal(p.ability.e,1,'Phoenix Curveball back after 2 kills');
 p.ability.e=0;p.kills+=2;s.step(.05);assert.equal(p.ability.e,1,'second 2-kill refill');}
// health pack on death, and match end at 40 kills / clock
{const {s,p,e}=room();e.alive=false;e.deaths=1;e.respawnAt=Infinity;s.step(.05);assert.equal(s.snapshot().hpk.length,1,'a death drops a DM health pack');
 p.kills=40;s.step(.05);assert.equal(s.phase,'post','first to 40 kills ends the match');}
{const {s,p,e}=room();s.remaining=.04;s.step(.05);assert.equal(s.phase,'post','clock ends the match');}
// bare Simulation fixture still has no abilities
{const s=new Simulation(W,'tdm','ascent',()=>.5),u=s.add('p','Jett',true);s.start(false);assert.equal(s.command(u,{t:'ab',k:'e'}),false,'bare Simulation: no abilities');}
// worker: a DM room answers ability messages (ao + round state) and sends tab 1 / rs with the state frames
{let now=1_000_000;const FakeDate=class extends Date{static now(){return now;}};
 const source=fs.readFileSync(new URL('./src/worker.js',import.meta.url),'utf8');
 const context={DurableObject:class{constructor(ctx,env){this.ctx=ctx;this.env=env;}},crypto:globalThis.crypto,Date:FakeDate,URL,performance,setInterval:()=>1,clearInterval(){},Map,JSON,Number,Object,console:{error(){},warn(){},log(){}},kits:JSON.parse(fs.readFileSync(new URL('./src/kits.json',import.meta.url),'utf8'))};
 vm.createContext(context);vm.runInContext(source.slice(source.indexOf('export class GameRoom')).replace('export class','class')+';globalThis.GameRoom=GameRoom;',context);
 const room=new context.GameRoom({waitUntil(){}},{DIRECTORY:{idFromName:()=>'',get:()=>({fetch:async()=>new Response('{}',{status:401})})}});room.advertise=()=>{};room.saveResults=async()=>{};
 room.sim=createSim(W,'dm','ascent',()=>.5);const u=room.sim.add('A','Jett',true);u.loading=false;room.sim.add('B','Omen',true).loading=false;room.sim.start(false);room.last=now;room.code='DMAB1';
 const ws={frames:[],closed:null,send(d){this.frames.push(JSON.parse(d));},close(){}};room.sessions.set(ws,{id:'A',u,window:now,count:0,last:now,ready:true,resume:'r-A'});
 await room.message(ws,JSON.stringify({t:'ab',k:'c'}));const ao=ws.frames.find(m=>m.t==='ao');assert(ao&&ao.ok===true&&ao.k==='c','ability reply (ao) in DM');assert(ao.rs&&ao.rs.tab===1&&ao.rs.ab,'with the DM round state (tab 1, ab)');assert(!('uc' in ao.rs)&&!('tp' in ao.rs),'no TDM points in the DM round state');
 const ws2={frames:[],closed:null,send(d){this.frames.push(JSON.parse(d));},close(){}};const u2=room.sim.units.find(v=>v.name==='B');room.sessions.set(ws2,{id:'B',u:u2,window:now,count:0,last:now,ready:true,resume:'r-B'});room.begin(ws2,true);const st=ws2.frames.find(m=>m.t==='start');assert(st&&st.tab===1&&st.rs&&st.rs.tab===1,'start: tab 1 + round state');assert.equal(st.len,540,'start: DM length 540');assert.equal(st.win,40,'start: DM win 40');room.sessions.get(ws2).ready=true;
 for(let i=0;i<10;i++){now+=50;room.tick();}
 assert(ws.frames.some(m=>m.t==='s'&&m.rs&&m.rs.ab||m.t==='rs'&&m.ab),'round state flows with the state frames in DM');
 room.sim.castEvents.push({t:'ac',i:u.id,ag:'Jett',k:'q',o:[0,1.6,0],d:[0,0,-1],p:[0,0,0],ts:0});now+=50;room.tick();assert(ws.frames.some(m=>m.t==='ac'),'cast events reach the DM room');}
console.log('DM abilities online: full charges at start, 40 s full refill, +1 ult per kill, 2-kill signature refill for Jett/Phoenix/Raze, health packs, no buy/sell, no Spike/TDM rows, worker ao / rs / ac with tab 1 and len 540 / win 40');
