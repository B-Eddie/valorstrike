// Online ability parity: every one of the 30 agents x C/Q/E/X must be accepted by the authoritative server cast path
// and change real server state (charges/ult, effects, cast events or unit state), not only a counter. Also covers the
// tactical-map picks (Brimstone Sky Smoke, Omen, Astra, Tejo, Clove), ALT modes, invalid map rejection and bot casting.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SpikeSimulation} from './src/spike.js';
const kits=JSON.parse(fs.readFileSync(new URL('./src/kits.json',import.meta.url),'utf8'));
const WALL0=24.5,WALL1=29.5;
const nodes=[[0,0,0],[0,0,-3],[0,0,-6],[0,0,-10],[0,0,-15],[0,0,-20],[5,0,-5],[-5,0,-5],[10,0,-10],[-10,0,-10],[20,0,0],[0,0,5],[0,0,10]];
const nearNode=(x,z)=>{let bi=0,bd=1e9;nodes.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[2]-z);if(d<bd){bd=d;bi=i;}});return bi;};
const inWall=(x,z)=>x>WALL0&&x<WALL1;
const W={
 map:{attacker:[0,0,0],defender:[0,0,-8],sites:{A:[0,0,-20]},callouts:[]},
 nav:{nodes,adj:nodes.map(()=>[])},playable:nodes.map((_,i)=>i),allowed:new Set(nodes.map((_,i)=>i)),near:nearNode,
 ground:(x,z,y)=>0,
 blocked:(x,z,r=0,y=0,h=1.8)=>inWall(x,z),
 ray:(o,d,max=Infinity)=>{
  if(d[0]>0&&o[0]<=WALL0){const t=(WALL0-o[0])/d[0];return t<=max?t:Infinity;}
  if(d[0]<0&&o[0]>=WALL1){const t=(o[0]-WALL1)/-d[0];return t<=max?t:Infinity;}
  return Infinity;
 },
 rayN:(o,d,max=Infinity)=>{
  if(d[1]<-1e-6){const t=o[1]/-d[1];return t>=0&&t<=max?{distance:t,normal:[0,1,0]}:null;}
  const t=W.ray(o,d,max);return Number.isFinite(t)?{distance:t,normal:[-1,0,0]}:null;
 },
};
const ZERO_STATE=u=>{const keys=['gearOn','slides','dash','overheal','hasteUntil','stimUntil','dtShieldAt','isoShield','driftUntil','invulnerableUntil','dismissUntil','devour','empress','runItBack','showstopper','ultWeapon','headhunter','weapon','ammo','fury','pit','cloud','screen','cloudOn','toxOn','marker','gate','xcut','xcutReady','rose','hushHov','hushFlow','flowAnchor','flowAnchor','anchor','astralForm','ndy','ndyDead','reviveAt','pendingTeleport','tailwind','blades','bladesActive','fault','sovaRevealUntil','revealedUntil','detainUntil','teleportAt','loadout'];
 const o={};for(const k of keys){const v=u[k];if(v===undefined||typeof v==='function')continue;try{o[k]=JSON.parse(JSON.stringify(v,(_,x)=>typeof x==='number'?Math.round(x*1000)/1000:x));}catch(e){}}
 return o;};
const effSig=s=>s.effects.map(e=>e.id+':'+e.kind).join(',');
const M=(agent,k)=>{
 if(agent==='Brimstone'&&k==='e')return {t:'ab',k,p:[3,-4,4,-5,5,-6]};
 if(agent==='Clove'&&k==='e')return {t:'ab',k,p:[5,-5]};
 if(agent==='Astra'&&k==='x')return {t:'ab',k,p:[0,-5,0,-15]};
 if(agent==='Astra'&&(k==='c'||k==='q'||k==='e'))return {t:'ab',k,p:[5,-5]};
 if(agent==='Tejo'&&k==='e')return {t:'ab',k,p:[10,-10,12,-12]};
 if(agent==='Tejo'&&k==='x')return {t:'ab',k,p:[10,-10]};
 if(agent==='Omen'&&k==='x')return {t:'ab',k,p:[0,-6]};
 return {t:'ab',k};
};
// Put the fixture in the state a cast needs. Returns the sim + units.
function setup(agent,k,{bot=false}={}){
 const s=new SpikeSimulation(W,'five','ascent',()=>.5);
 const u=s.add('ME',agent,!bot,0),foe=s.add('FOE','Sova',false,1),ally=s.add('ALLY','Sage',false,0);
 s.start(false);s.buy=0;s.roundDelay=0;s.time=3;s.atk=0;
 Object.assign(u,{x:0,y:0,z:0,vx:0,vy:0,vz:0,look:0,pitch:0,hp:100,armor:0,alive:true,credits:8000});
 Object.assign(foe,{x:0,y:0,z:-4,look:Math.PI,pitch:0,hp:100,alive:true});
 Object.assign(ally,{x:0,y:0,z:-3,look:Math.PI,pitch:0,hp:100,alive:true});
 const A=u.ability,K=kits[agent];
 A.c=Math.max(1,K.mx.c||1);A.q=Math.max(1,K.mx.q||1);A.e=Math.max(1,K.mx.e||1);A.ult=K.u;A.cool={};A.used=0;
 if(agent==='Astra')A.stars=Math.max(5,A.stars||0);
 if(agent==='Neon')A.slides=1;
 if(agent==='Breach')u.look=-Math.PI/2; // faces the wall at x 24.5 (from x=0? move to 20 for the wall cast)
 if(agent==='Breach')u.x=20;
 let m=M(agent,k);
 if(agent==='Sage'&&k==='e'){ally.hp=50;}
 if(agent==='Sage'&&k==='x'){ally.alive=false;ally.hp=0;}
 if(agent==='Cypher'&&k==='x'){foe.alive=false;foe.hp=0;Object.assign(foe,{x:0,y:0,z:-4});}
 if(agent==='Clove'&&k==='c'){foe.alive=false;foe.hp=0;foe.lastKiller=u.id;u.killAt=s.time-1;}
 if(agent==='Clove'&&k==='x'){u.alive=false;u.hp=0;u.ndyDead=s.time-2;A.ult=kits.Clove.u;}
 if(agent==='Reyna'&&(k==='q'||k==='e')){if(k==='q')u.hp=40;s.effects.push({id:++s.effectSeq,kind:'soul',owner:u.id,team:u.team,p:[0,2,0],until:s.time+3,radius:0});}
 if(agent==='Astra'&&!bot&&(k==='c'||k==='q'||k==='e'||k==='x')){
  assert.equal(s.command(u,{t:'ab',k:'x'}),true,'Astra X enters Astral Form');
  A.ult=K.u;
  if(k!=='x'){assert.equal(s.command(u,{t:'ab',k:'s',p:[5,-5]}),true,'Astra Star placement');A.stars=Math.max(1,A.stars|0);}
 }
 return {s,u,foe,ally,m,A};
}
const visualRowKinds=new Set(),visualMissing=[],visualNoRow=new Set(['emitter','ruse','heal','heal?']);
function checkCast(agent,k,{bot=false}={}){
 const {s,u,foe,ally,m,A}=setup(agent,k,{bot});
 const bAb={c:A.c,q:A.q,e:A.e,ult:A.ult};
 const aSig=()=>JSON.stringify({anchor:A.anchor,marker:A.marker,xcut:A.xcut,xcutReady:A.xcutReady,gate:A.gate,rose:A.rose,hushHov:A.hushHov,astral:A.astral,stars:A.stars,dash:u.dash,fault:A.fault});
 const bEff=effSig(s),bCE=s.castEvents.length,bState=JSON.stringify(ZERO_STATE(u))+aSig();
 const bIds=new Set(s.effects.map(e=>e.id)),bCE0=s.castEvents.length;
 const ok=s.command(u,m);
 assert.equal(ok,true,`${agent} ${k}${bot?' (bot)':''} cast must be accepted online (m=${JSON.stringify(m)})`);
 {const rows=s.snapshot().fx||[];for(const r of rows)visualRowKinds.add(r.kind);const ac=s.castEvents.length>bCE0;for(const e of s.effects)if(!bIds.has(e.id)&&e.until>s.time&&!rows.some(r=>r.id===e.id)&&!visualNoRow.has(e.kind)&&!ac)visualMissing.push(`${agent} ${k} ${e.kind}`);}
 const abDiff=bAb.c!==A.c||bAb.q!==A.q||bAb.e!==A.e||bAb.ult!==A.ult;
 const effDiff=effSig(s)!==bEff||s.castEvents.length!==bCE;
 const stateDiff=JSON.stringify(ZERO_STATE(u))+aSig()!==bState;
 assert.ok(effDiff||stateDiff,`${agent} ${k}${bot?' (bot)':''}: server effect or state must change (effects ${s.effects.length}, casts ${s.castEvents.length})`);
 assert.ok(abDiff||stateDiff||effDiff,`${agent} ${k}${bot?' (bot)':''}: server resource/state/effect must change (ab ${JSON.stringify(bAb)} -> ${JSON.stringify({c:A.c,q:A.q,e:A.e,ult:A.ult})})`);
 return {s,u,foe,ally};
}
let n=0;
for(const agent of Object.keys(kits)){
 for(const k of ['c','q','e','x']){checkCast(agent,k);n++;}
}
// Map picks: exact charges / effect rows, and rejection of invalid picks (never a charge spend).
{
 const {s,u,A}=setup('Brimstone','e');
 A.e=3;const r=s.command(u,{t:'ab',k:'e',p:[3,-4,4,-5,5,-6]});
 assert.equal(r,true,'Brimstone Sky Smoke map pick');assert.equal(A.e,0,'three map smokes spend three charges');
 const sm=s.effects.filter(e=>e.kind==='smoke');assert.equal(sm.length,3,'three smoke rows');assert.ok(sm.every(e=>e.owner===u.id),'map smoke owner');
}
{
 const {s,u,A}=setup('Brimstone','e');A.e=3;
 assert.equal(s.command(u,{t:'ab',k:'e',p:[3,-4,4,-5,5,-6,6,-7]}),false,'Brimstone map rejects 4 picks (overcharge)');
 assert.equal(s.command(u,{t:'ab',k:'e',p:[3,-4,500,-4]}),false,'Brimstone map rejects out-of-range point');
 assert.equal(s.command(u,{t:'ab',k:'e',p:[26,-4]}),false,'Brimstone map rejects blocked point');
 assert.equal(A.e,3,'invalid map picks spend nothing');
}
{
 const {s,u,A}=setup('Clove','e');A.e=2;
 assert.equal(s.command(u,{t:'ab',k:'e',p:[70,-5]}),false,'Clove alive ruse rejects >60 m');
 assert.equal(s.command(u,{t:'ab',k:'e',p:[5,-5,6,-6]}),true,'Clove map places two smokes');assert.equal(A.e,0,'two ruse charges spent');
 const {s:s2,u:u2,A:A2}=setup('Clove','e');u2.alive=false;u2.hp=0;u2.ndyDead=s2.time-2;A2.e=1;
 assert.equal(s2.command(u2,{t:'ab',k:'e',p:[0,-6,0,-6,0,-6]}),false,'dead Clove ruse over max one');
 assert.equal(A2.e,1,'invalid dead ruse spends nothing');
 assert.equal(s2.command(u2,{t:'ab',k:'e',p:[20,-20]}),true,'dead Clove map ruse at 28.3 m');
 assert.equal(s2.command(u2,{t:'ab',k:'e',p:[45,-5]}),false,'dead Clove ruse rejects >42.5 m');
 const r=s2.effects.filter(e=>e.kind==='ruse').pop();assert.ok(r&&r.life===6&&r.dark===1,'dead ruse 6 s row');
}
{
 const {s,u,A}=setup('Clove','x');u.alive=false;u.hp=0;u.ndyDead=s.time-2;A.ult=kits.Clove.u;
 assert.equal(s.command(u,{t:'ab',k:'x'}),true,'dead Clove Not Dead Yet');assert.equal(A.ult,0,'NDY spends ult');
 assert.ok(u.ndy&&u.ndy.at>s.time,'NDY channel state started');
}
{
 const {s,u,A}=setup('Tejo','e');assert.equal(s.command(u,{t:'ab',k:'e',p:[46,-5]}),false,'Tejo salvo rejects >45 m');
 assert.equal(s.command(u,{t:'ab',k:'e',p:[10,-10,12,-12]}),true,'Tejo two-pick salvo');assert.equal(A.e,1,'salvo spends one charge (2 max)');
 const {s:s2,u:u2,A:A2}=setup('Tejo','x');A2.ult=kits.Tejo.u;assert.equal(s2.command(u2,{t:'ab',k:'x',p:[53,-5]}),false,'Tejo ult rejects >52.5 m');
 assert.equal(s2.command(u2,{t:'ab',k:'x',p:[10,-10]}),true,'Tejo map-picked ult');assert.equal(A2.ult,0,'Tejo ult spent');
}
{
 const {s,u,A}=setup('Omen','x');A.ult=kits.Omen.u;
 assert.equal(s.command(u,{t:'ab',k:'x',p:[0,-6]}),true,'Omen map-picked From the Shadows');
 assert.equal(A.ult,0,'Omen ult spent');assert.ok(u.pendingTeleport&&u.pendingTeleport.kind==='shadows','Omen teleport pending');
}
{
 const {s,u,A}=setup('Astra','x');A.ult=kits.Astra.u;
 const r=s.command(u,{t:'ab',k:'x',p:[0,-5,0,-15]});assert.equal(r,true,'Astra Cosmic Divide map pick');assert.equal(A.ult,0,'Astra ult spent');assert.ok(s.effects.some(e=>e.kind==='divide'),'divide row');
 assert.equal(s.command(u,{t:'ab',k:'e',p:[26,-5]}),false,'Astra map rejects blocked point');
}
// ALT modes (server accepts and marks the alt effect/state)
{
 const {s,u}=setup('Miks','c');assert.equal(s.command(u,{t:'ab',k:'c',alt:true}),true,'Miks alt M-pulse');
 const e=s.effects.filter(x=>x.kind==='mpulse').pop();assert.equal(e.heal,true,'Miks alt heal row');
}
{
 const {s,u,A}=setup('Neon','e');A.slides=1;u.gearOn=true;
 assert.equal(s.command(u,{t:'ab',k:'e',alt:true}),true,'Neon High Gear ALT slide');
 assert.equal(u.gearOn,false,'slide ends High Gear');assert.equal(A.slides,0,'slide consumes slide charge');assert.ok(u.dash,'slide dash state');
}
{
 const {s,u}=setup('Waylay','q');assert.equal(s.command(u,{t:'ab',k:'q',alt:true,f:1,s:0,r:0}),true,'Waylay alt single dash');
}
{
 const {s,u}=setup('Iso','c');assert.equal(s.command(u,{t:'ab',k:'c',alt:true}),true,'Iso alt Contingency');
 const e=s.effects.filter(x=>x.kind==='conting').pop();assert.ok(e&&Math.abs(e.speed-3)<.01,'Iso alt half speed (3 vs 6)');
}
{
 const {s,u}=setup('Yoru','c');assert.equal(s.command(u,{t:'ab',k:'c',alt:true}),true,'Yoru alt Fakeout');
 const e=s.effects.filter(x=>x.kind==='decoy').pop();assert.equal(e.speed,0,'Yoru alt stationary echo');assert.equal(e.still,1,'silent echo flag');
}
{
 const {s,u}=setup('KAY/O','q');assert.equal(s.command(u,{t:'ab',k:'q',alt:true}),true,'KAY/O alt Flashdrive');
 const e=s.effects.filter(x=>x.kind==='flash').pop();assert.ok(e&&e.at-s.time>=1.0,'KAY/O alt delay 1.0 s');
}
{
 const {s,u}=setup('Hush','q');assert.equal(s.command(u,{t:'ab',k:'q',alt:true}),true,'Hush alt prepared Flashbulb');assert.ok(u.hushHov&&u.hushHov.k==='q','Hush hover prepared');
}
// Visual parity: every agent cast must reach the online client through the shared fx rows or the cast event, and every
// snapshot fx row kind must be renderable by the page's effect renderer (A18VIS or an explicit netSync branch/owner module).
{
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const vi=html.indexOf('A18VIS = {'),vj=html.indexOf('};',vi);
 const vis=new Set([...html.slice(vi+10,vj).matchAll(/(?:^|,)\s*([a-zA-Z0-9_]+)\s*:\s*\[/g)].map(m=>m[1]));
 for(const m of html.matchAll(/(?:e\.)?kind\s*===\s*["']([a-zA-Z0-9_]+)["']/g))vis.add(m[1]);
 for(const k of ['smoke','tscreen','barrier','dev','cb','duel','harmon','flash','hawk','rib','quake','blaze','regrowth','trail','meshflight','armag','seeker','decoy','anni','haunt'])vis.add(k);
 assert.deepEqual([...visualRowKinds].filter(k=>!vis.has(k)),[],'every online fx row kind has a client renderer');
 assert.deepEqual(visualMissing,[],'every lasting server cast effect is sent in snapshot fx rows (or handled by ac/status sync)');
 assert.ok(visualRowKinds.size>=20,`visual fx kinds observed online (${visualRowKinds.size})`);
}
// Bot casting: the same 30 x 4 keys through the bot path (human false) must also change server state/effects.
let bn=0;
for(const agent of Object.keys(kits)){
 for(const k of ['c','q','e','x']){checkCast(agent,k,{bot:true});bn++;}
}
console.log(`online abilities parity ok: ${n} human + ${bn} bot agent x key casts, map picks, ALT modes, ${visualRowKinds.size} fx row kinds rendered online`);
