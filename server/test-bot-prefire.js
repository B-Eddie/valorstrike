// Human prefire (vendor/bot-brain.cjs prefireCall, server spike.js botPrefire): a bot that heard / saw an enemy in the last
// ~5 s and is clearing that angle (crosshair on the corner the enemy would come round), or holds an angle with a fresh sound in
// front of it, now and then fires a short burst there before the enemy shows - from its own memory only. Deterministic.
// Run: node test-bot-prefire.js
import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {loadWorld} from './src/world.js';import {SpikeSimulation} from './src/spike.js';
const BB=createRequire(import.meta.url)('../vendor/bot-brain.cjs'),out=[];
// ---- 1. the decision (pure) ----
{const P=BB.personality(5,'entry'),Q=BB.personality(6,'anchor'),base={kind:'contact',age:1,aimErr:.03,dist:8,seen:false,moving:true,cool:false,busy:false,armed:true};
 const rate=(Pb,c,n=4000)=>{let k=0;for(let i=0;i<n;i++)if(BB.prefireCall(Pb,BB.rng(i+1),c))k++;return k/n;};
 for(const bad of [{age:6},{age:-1},{aimErr:.5},{dist:1},{dist:30},{cool:true},{busy:true},{armed:false}])assert.equal(rate(P,{...base,...bad},300),0,'no call when '+JSON.stringify(bad));
 assert.equal(BB.prefireCall(P,BB.rng(1),null),null);
 const rc=rate(P,base),rs=rate(P,{...base,seen:true}),rh=rate(P,{...base,kind:'hold',dist:12,aimErr:.2});
 assert.ok(rc>.03&&rc<.35,'contact prefire is occasional: '+rc);assert.ok(rs>rc,'a seen enemy is prefired more than a heard one');assert.ok(rh<rc,'a held angle less often than clearing one');
 const ag=BB.personality(9,'entry'),pa=Object.assign({},ag,{aggression:.1,patience:.9});Object.assign(ag,{aggression:.9,patience:.2});assert.ok(rate(ag,base)>rate(pa,base),'aggressive players prefire more');
 const c=BB.prefireCall(P,(()=>{let i=1;for(;;i++)if(BB.prefireCall(P,BB.rng(i),base))return BB.rng(i);})(),base);assert.ok(c.shots>=2&&c.shots<=5&&c.dur>=.12&&c.dur<=.4&&c.delay>=0&&c.delay<=.12,'a short burst');
 out.push(`decision: contact ${(rc*100).toFixed(0)}% (seen ${(rs*100).toFixed(0)}%), hold ${(rh*100).toFixed(0)}%`);}
// ---- 2. the server ----
const assets={async fetch(r){try{return new Response(await fs.readFile('public'+new URL(r.url).pathname));}catch(e){return new Response('',{status:404});}}};
const W=await loadWorld(assets,'ascent');
function mk(seed){let s=seed;const S=new SpikeSimulation(W,'five','ascent',()=>(s=(s*16807)%2147483647)/2147483647);S.start(true);S.buy=0;S.botSeed=seed*7919;for(let i=0;i<4;i++)S.step(.05);return S;}
// a remembered contact 10 route nodes ahead of every walking attacker, re-noted each tick (a heard footstep); age = seconds old
function run(seed,{inject=true,age=1,ticks=400,kind='heard'}={}){const S=mk(seed);let shots=0;const aims=[],N=W.nav.nodes;
 for(let t=0;t<ticks;t++){const a0=new Map(S.units.map(u=>[u,u.ammo]));S.step(.05);
  for(const u of S.units){if(u.human||!u.alive)continue;if(u.pf&&S.time>=u.pf.start&&S.time<u.pf.until&&u.ammo<a0.get(u))shots+=a0.get(u)-u.ammo;
   if(inject&&t>40&&u.team===S.atk){const R=u.route;if(!R||R.length<8)continue;const q=N[R[Math.min(R.length-1,10)]],foe=S.units.find(v=>v.team!==u.team&&v.alive);if(!foe)continue;if(!u.mem)u.mem=BB.memNew();BB.memNote(u.mem,foe.id,q[0],q[1],q[2],S.time-age,kind);}}}
 for(const u of S.units)if(u.prefires)aims.push({kind:u.pf.kind,aimErr:u.pf.aimErr,dist:u.pf.dist,age:u.pf.age,n:u.prefires});
 return {n:S.units.reduce((a,u)=>a+(u.prefires||0),0),shots,aims,S};}
{let tot=0,shots=0,all=[];for(let seed=3;seed<11;seed++){const r=run(seed);tot+=r.n;shots+=r.shots;all.push(...r.aims);}
 assert.ok(tot>=5,'bots with a fresh memory of a corner they are clearing prefire it sometimes ('+tot+')');assert.ok(shots>=tot,'and the bursts really fire bullets ('+shots+')');
 for(const a of all){assert.ok(a.age<=BB.PREFIRE.window+1e-9,'memory at most 5 s old');if(a.kind==='contact'){assert.ok(a.aimErr<=BB.PREFIRE.aim.contact+1e-9,'crosshair already on the corner ('+a.aimErr+')');assert.ok(a.dist>=2.5&&a.dist<=14);}}
 const again=run(3);assert.equal(again.n,run(3).n,'the same seed replays the same prefires');
 out.push(`${tot} prefires over 8 rounds x 18 s with a standing memory, ${shots} bullets`);}
// a memory older than 5 s, or none at all: never
{let a=0,b=0;for(let seed=3;seed<8;seed++){a+=run(seed,{age:6.5,ticks:300}).n;b+=run(seed,{inject:false,ticks:150}).n;}assert.equal(a,0,'a 6.5 s old memory is not prefired');assert.equal(b,0,'no contact in memory (round start, teams far apart): no prefire');out.push('stale / no memory: 0');}
// no wallhack: the bursts follow the remembered corner, never the real enemy position (enemies parked far on the other side of the map)
{let n=0,off=0;for(let seed=3;seed<9;seed++){const S=mk(seed),N=W.nav.nodes;for(let t=0;t<300;t++){for(const u of S.units)if(u.team!==S.atk&&!u.human){const p=W.map.defender;u.x=p[0];u.z=p[2];u.y=p[1];}
   S.step(.05);for(const u of S.units){if(u.human||!u.alive||u.team!==S.atk||t<40)continue;const R=u.route;if(!R||R.length<8)continue;const q=N[R[10<R.length?10:R.length-1]],foe=S.units.find(v=>v.team!==u.team&&v.alive);if(!u.mem)u.mem=BB.memNew();BB.memNote(u.mem,foe.id,q[0],q[1],q[2],S.time-1,'heard');}}
  for(const u of S.units)if(u.pf){n++;if(u.pf.aimErr>.1+1e-9)off++;}}assert.ok(n>0);assert.equal(off,0,'every burst is on the remembered corner');out.push(`no wallhack: ${n} bursts, all on the remembered corner`);}
// a held angle: a standing bot that hears a sound in front of it (10 m along its view) now and then fires into it
{let n=0,tot=0;for(let seed=3;seed<15;seed++){const S=mk(seed);for(let t=0;t<700;t++){S.step(.05);for(const u of S.units){if(u.human||!u.alive||u.sawTarget)continue;const mv=Math.hypot(u.vx||0,u.vz||0)>.8||u.input&&(u.input.forward||u.input.side);if(mv||t<60)continue;
    const foe=S.units.find(v=>v.team!==u.team&&v.alive);if(!foe)continue;if(!u.mem)u.mem=BB.memNew();BB.memNote(u.mem,foe.id,u.x-Math.sin(u.look)*10,u.y,u.z-Math.cos(u.look)*10,S.time-1,'heard');}}
  for(const u of S.units){tot+=u.prefires||0;if(u.pf&&u.pf.kind==='hold'){n++;assert.ok(u.pf.aimErr<=BB.PREFIRE.aim.hold+1e-9&&u.pf.dist>=3&&u.pf.dist<=30);}}}
 assert.ok(n>=1,'a holding bot sometimes fires at the sound in front of it ('+n+'/'+tot+')');out.push(`hold: ${n} bursts`);}
console.log('Bot prefire: '+out.join('; '));
