// Per-bot lane choice (vendor/bot-brain.cjs laneChoice, bots.js plan): inside the team plan one bot takes its own lane - an
// attacker on a default / slow plan weighs the plan's site against the others by temperament, but only peels off after the team's
// opening setup (its staging stays the team's; the lane stage is appended after the role's last hold); a defender with a mate on
// its site holds forward of it or plays mid, then falls back at its own commit time. Team coordination stays: every site keeps its
// anchors, the carrier and the special roles keep their jobs. Run: node test-bot-lanes.js
import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {loadWorld} from './src/world.js';import {SpikeSimulation} from './src/spike.js';import {plan,strategy} from './src/bots.js';
const BB=createRequire(import.meta.url)('../vendor/bot-brain.cjs'),out=[];
const assets={async fetch(r){try{return new Response(await fs.readFile('public'+new URL(r.url).pathname));}catch(e){return new Response('',{status:404});}}};
const W=await loadWorld(assets,'ascent');
function mk(seed){let s=seed;const S=new SpikeSimulation(W,'five','ascent',()=>(s=(s*16807)%2147483647)/2147483647);S.start(true);S.buy=0;S.botSeed=seed*7919;for(let i=0;i<4;i++)S.step(.05);return S;}
// pure: the carrier / roles with a job never move; < 2 anchors never leave; plans without a free stage keep the plan
{const P=BB.personality(3,'entry'),r=()=>BB.rng(7),c={atk:true,type:'default',site:'A',stage:'A',planSite:'A',sites:['A','B'],anchors:0,carrier:true};
 assert.equal(BB.laneChoice(P,r(),c),null,'the carrier keeps its plan');assert.equal(BB.laneChoice(P,r(),{...c,carrier:false,type:'execute'}),null,'an execute is everyone on one site');assert.equal(BB.laneChoice(P,r(),{...c,carrier:false,stage:null}),null);
 for(let i=1;i<300;i++)assert.equal(BB.laneChoice(P,BB.rng(i),{atk:false,type:'standard',site:'A',stage:null,sites:['A','B'],anchors:1}),null,'the last anchor of a site stays');
 const ag=Object.assign({},P,{aggression:.95,patience:.05}),pa=Object.assign({},P,{aggression:.05,patience:.95});let ao=0,po=0,df=0,dp=0;
 for(let i=1;i<2000;i++){const a=BB.laneChoice(ag,BB.rng(i),{atk:true,type:'default',site:'A',stage:'A',planSite:'A',sites:['A','B'],anchors:0}),b=BB.laneChoice(pa,BB.rng(i),{atk:true,type:'default',site:'A',stage:'A',planSite:'A',sites:['A','B'],anchors:0});if(a)ao++;if(b)po++;
  const x=BB.laneChoice(ag,BB.rng(i),{atk:false,type:'standard',site:'A',stage:null,sites:['A','B'],anchors:2}),y=BB.laneChoice(pa,BB.rng(i),{atk:false,type:'standard',site:'A',stage:null,sites:['A','B'],anchors:2});if(x)df++;if(y)dp++;
  for(const q of [x,y])if(q){assert.ok(q.stage.until>=14&&q.stage.until<=36&&q.stage.frac>.2&&q.stage.frac<.85);}}
 assert.ok(po>ao*1.5,`patient attackers leave the plan's site more often (${po} vs ${ao} of 2000)`);assert.ok(df>dp*2,`aggressive defenders hold forward more (${df} vs ${dp})`);
 out.push(`pure: patient atk off-site ${(po/20).toFixed(0)}% vs aggressive ${(ao/20).toFixed(0)}%, aggressive def lane ${(df/20).toFixed(0)}% vs patient ${(dp/20).toFixed(0)}%`);}
// the plan: lanes appear, in all three forms, deterministic, coordination kept
{const kinds={site:0,fwd:0,mid:0},types={};let bots=0,laned=0,carrierLane=0,anchorBreak=0,bad=0,sig=[];const maxPer={mid:0,fwd:0,swap:0};
 for(let seed=3;seed<43;seed++){const S=mk(seed);S.round=seed%5;const Sa=strategy(S,S.atk),Sd=strategy(S,1-S.atk);const sp=S.spike;
  for(const u of S.units){if(u.human)continue;u.plan=null;const L=plan(S,u);bots++;sig.push((L.lane?L.lane.kind+L.lane.site:'-'));
   if(L.lane){laned++;kinds[L.lane.kind]++;if(u.team===S.atk&&sp.carrier===u.id)carrierLane++;if(L.lane.kind==='site'){assert.ok(Object.keys(W.map.sites).includes(L.lane.site));/* a peel: the team's staging is untouched, the lane stage comes after it */
    assert.equal(L.stages[0].site,L.role.stages[0].site,'the team staging stays the plan’s');assert.equal(L.stages[L.stages.length-1].site,L.lane.site);assert.ok(L.lane.until>L.stages[0].until&&L.lane.until<=97,'the lane starts after the opening hold');assert.ok(S.stratLog&&['default','slow'].includes(Sa.plan.type),'only default / slow attackers change site');}
    else{assert.ok(L.stages.length===1&&L.stages[0].until<900,'a forward / mid lane has a commit time');assert.ok(!L.role.aggro&&!L.role.retake&&!L.lurk);}}}
  {const cnt=(f)=>S.units.filter(u=>!u.human&&u.plan&&u.plan.lane&&f(u)).length,m=cnt(u=>u.plan.lane.kind==='mid'),sw=cnt(u=>u.plan.lane.kind==='site');maxPer.mid=Math.max(maxPer.mid,m);maxPer.swap=Math.max(maxPer.swap,sw);for(const site of Object.keys(W.map.sites))maxPer.fwd=Math.max(maxPer.fwd,cnt(u=>u.plan.lane.kind==='fwd'&&u.plan.role.site===site));}
  // anchors per site: the non-rotator defenders that stay on their site
  for(const site of Object.keys(W.map.sites)){const seat=[...Sd.roles.values()].filter(r=>r.site===site&&!r.rotator);const stay=seat.filter(r=>!S.units.some(u=>u.plan&&u.plan.role===r&&u.plan.lane&&u.plan.lane.kind!=='site'));if(seat.length&&!stay.length)anchorBreak++;}}
 assert.equal(carrierLane,0,'the carrier never leaves its job');assert.equal(anchorBreak,0,'every site keeps an anchor');assert.ok(laned>=bots*.05&&laned<bots*.6,`some, not all, bots take their own lane (${laned}/${bots})`);
 assert.ok(kinds.site>0&&kinds.fwd>0&&kinds.mid>0,'attacker site swaps, forward holds and mid plays all occur: '+JSON.stringify(kinds));
 // deterministic replay
 const sig2=[];for(let seed=3;seed<43;seed++){const S=mk(seed);S.round=seed%5;strategy(S,S.atk);strategy(S,1-S.atk);for(const u of S.units){if(u.human)continue;u.plan=null;const L=plan(S,u);sig2.push((L.lane?L.lane.kind+L.lane.site:'-'));}}
 assert.deepEqual(sig2,sig,'the same seeds give the same lanes');
 assert.ok(maxPer.mid<=1&&maxPer.fwd<=1&&maxPer.swap<=1,'caps: '+JSON.stringify(maxPer));
 out.push(`plan: ${laned}/${bots} bots with their own lane (${JSON.stringify(kinds)}), anchors kept, carrier untouched, replayable`);}
// the forward holder walks to its stage and falls back to the site after its commit time
{let done=0;for(let seed=3;seed<143&&!done;seed++){const S=mk(seed);S.round=seed%5;for(const u of S.units){if(u.human||u.team===S.atk)continue;u.plan=null;const L=plan(S,u);if(L.lane&&L.lane.kind==='fwd'){const g=L.stages[0];assert.equal(g.from,'atk');assert.ok(g.until>=3);done++;break;}}}
 assert.ok(done,'a forward lane exists');out.push('forward lane staged from the attackers side with a commit time');}
console.log('Bot lanes: '+out.join('; '));
