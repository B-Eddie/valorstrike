// Bot initiative (bots-human-3: "play more like humans"): per-bot behaviour freedom on top of the round plan.
//   1. post-kill reposition: a bot that wins a duel steps back off the line (spike.js botSense, react kind 'fallback' + kr), a
//      patient one more often; the spot is farther from the victim than the killer stood, never the carrier / mid-fight bots
//   2. timing initiative: stage leave times differ per bot (bots.js plan), within the clamp, deterministic, impatient earlier
//   3. numbers-aware mate-death reaction (BotBrain.onMateDeath ctx): outnumbered -> less trading; no ctx -> unchanged
import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {loadWorld} from './src/world.js';import {SpikeSimulation} from './src/spike.js';import {plan,persona,initiativeSkew,INITIATIVE} from './src/bots.js';
const B=createRequire(import.meta.url)('../vendor/bot-brain.cjs'),out=[];
const assets={async fetch(r){try{return new Response(await fs.readFile('public'+new URL(r.url).pathname));}catch(e){return new Response('',{status:404});}}};
const W=await loadWorld(assets,'ascent');
function mk(seed){let s=seed;const S=new SpikeSimulation(W,'five','ascent',()=>(s=(s*16807)%2147483647)/2147483647);S.start(true);S.buy=0;for(let i=0;i<4;i++)S.step(.05);return S;}
// 1. post-kill reposition
let tried=0,went=0,far=0,byPa=[[0,0],[0,0]];
for(let seed=3;seed<43;seed++){const S=mk(seed);S.botSeed=seed*7919;const bots=S.units.filter(u=>!u.human&&u.alive),ks=bots.filter(u=>u.team===S.atk&&!(S.spike.carrier===u.id)),ds=bots.filter(u=>u.team!==S.atk),k=ks[seed%ks.length],d=ds[seed%ds.length];
 // the victim 8 m in front of the killer on open ground of the killer's own nav
 const N=W.nav.nodes,ki=W.near(k.x,k.z,k.y);k.x=N[ki][0];k.y=N[ki][1];k.z=N[ki][2];d.x=k.x+8;d.z=k.z;d.y=k.y;k.sawTarget=false;k.react=null;
 const before=Math.hypot(k.x-d.x,k.z-d.z);d.alive=false;d.hp=0;d.lastKiller=k.id;S._wasAliveTouched=1;S.step(.05);
 tried++;const hi=persona(S,k).brain.patience>.5?1:0;byPa[hi][0]++;
 if(k.react&&k.react.kr){went++;byPa[hi][1]++;const a=k.react;if(Math.hypot(a.x-d.x,a.z-d.z)>before)far++;assert.equal(a.kind,'fallback');assert.ok(a.until>S.time&&a.until-S.time<=3.1,'short');}}
assert.ok(byPa[1][0]>=5&&byPa[0][0]>=5&&byPa[1][1]/byPa[1][0]>byPa[0][1]/byPa[0][0],'patient bots reposition more often');assert.ok(went>=5&&went<tried,`some, not all, killers reposition (${went}/${tried})`);assert.equal(far,went,'the new spot is farther from the victim');
out.push(`post-kill reposition ${went}/${tried} (patient ${byPa[1][1]}/${byPa[1][0]}, impatient ${byPa[0][1]}/${byPa[0][0]})`);

// 2. timing initiative: staged hold ends differ per bot and round, bounded, repeatable, impatient bots earlier
{const sk=[],pair=[];let nOne=0;
 for(let seed=3;seed<15;seed++){const S=mk(seed);S.botSeed=seed*7919;for(let r=0;r<3;r++){S.round=r;for(const u of S.units){if(u.human)continue;u.plan=null;const L=plan(S,u);if(!L.stages.length||L.lurk||L.role.fakeGroup||L.lane)continue;/* a lane of its own (bots-human-4, test-bot-lanes) replaces the role's stage: skewed too, but not the role's */
   const base=L.role.stages[0].until,d=L.stages[0].until-base;assert.ok(Math.abs(d)<=INITIATIVE+1e-9||L.stages[0].until===3,'bounded');
   sk.push(+L.initiative.toFixed(3));const P=persona(S,u).brain;pair.push([P.aggression-P.patience,L.initiative]);u.plan=null;if(+plan(S,u).initiative.toFixed(3)!==sk[sk.length-1])nOne++;}}}
 assert.equal(nOne,0,'the same bot, round and seed gives the same skew');
 assert.ok(new Set(sk).size>sk.length*.8&&sk.length>60,`skews differ (${new Set(sk).size}/${sk.length})`);
 const lo=pair.filter(p=>p[0]>.2),hi=pair.filter(p=>p[0]<-.2),m=a=>a.reduce((s,p)=>s+p[1],0)/Math.max(1,a.length);
 assert.ok(lo.length>=5&&hi.length>=5&&m(lo)<m(hi)-1,`impatient bots leave earlier (mean ${m(lo).toFixed(2)} s vs patient ${m(hi).toFixed(2)} s)`);
 out.push(`stage skew ${Math.min(...sk).toFixed(1)}..${Math.max(...sk).toFixed(1)} s over ${sk.length} holds, impatient ${m(lo).toFixed(2)} s vs patient ${m(hi).toFixed(2)} s`);}

// 3. numbers-aware mate-death reaction: no foes count = the old draw exactly; a man down falls back more, a man up trades more
{const P=B.personality(77,'anchor');let same=0,n=4000,tr={down:0,even:0,up:0},fbk={down:0,even:0};
 for(let i=0;i<n;i++){const q=B.rng(i+1),a=B.onMateDeath(P,q,12,3),b=B.rng(i+1),c=B.onMateDeath(P,b,12,3,undefined);if(a===c)same++;
  const x=(f)=>B.onMateDeath(P,B.rng(i+1),12,3,f);if(x(5)==='trade')tr.down++;if(x(3)==='trade')tr.even++;if(x(1)==='trade')tr.up++;if(x(5)==='fallback')fbk.down++;if(x(3)==='fallback')fbk.even++;}
 assert.equal(same,n,'foes absent: unchanged');assert.ok(tr.down===tr.even&&tr.even<tr.up,`trade share down ${tr.down} = even ${tr.even} < up ${tr.up}`);assert.ok(fbk.down>fbk.even,'outnumbered falls back more');
 out.push(`mate-death trade share ${(100*tr.down/n).toFixed(0)}% outnumbered / ${(100*tr.even/n).toFixed(0)}% even / ${(100*tr.up/n).toFixed(0)}% ahead`);}
console.log('Bot initiative: '+out.join('; '));
