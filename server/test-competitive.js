// Competitive mode (real VALORANT): 9 rank tiers / 25 divisions with RR, 5 placement matches, persistent profile rank,
// RR from result + performance, rank up / rank down, matchmaking queue grouped by rank with bot fill after a wait,
// and the Competitive match rules (first to 13, halves of 12, Overtime at 12-12: win by two, side swap every round,
// 5,000 credits and ultimate 3 points short every overtime round).
import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
import {CompetitiveSimulation,COMP_RULES,createSim,ALL_MODES} from './src/modes.js';
import {SpikeSimulation} from './src/spike.js';
import kits from './src/kits.json' with {type:'json'};
const out=[],note=s=>{out.push(s);if(process.env.VERBOSE)console.log(s);};
const W={map:{attacker:[0,0,0],defender:[0,0,-40],sites:{A:[0,0,0]}},nav:{nodes:[[0,0,0],[0,0,-40],[30,0,-20],[-30,0,-20]],adj:[[1,2,3],[0,2,3],[0,1],[0,1]]},playable:[0,1,2,3],allowed:new Set([0,1,2,3]),near:(x,z)=>z<-20?1:0,ground:()=>0,blocked:()=>false,ray:()=>Infinity,plantAt:(x,z)=>Math.hypot(x,z)<3?'A':null};
const rnd=()=>0.5;
// ---- 1. Competitive simulation rules ----
{
 assert(ALL_MODES.includes('comp'));
 const s=createSim(W,'comp','ascent',rnd);assert(s instanceof CompetitiveSimulation,'createSim comp');assert.equal(s.gm,'comp');assert.equal(s.mode,'five','runs on the Spike simulation');
 for(let i=0;i<10;i++)s.add('P'+i,'Jett',i<2,i%2);
 s.start(false);assert.equal(s.phase,'game');
 // first to 13, win by two: 13-11 wins, 13-12 does not, 12-12 does not.
 s.roundScores=[13,11];assert.equal(s.matchOver(),true,'13-11 wins');
 s.roundScores=[13,12];assert.equal(s.matchOver(),false,'13-12 is not a win: win by two');
 s.roundScores=[12,12];assert.equal(s.matchOver(),false);
 // Unrated stays first to 13 / sudden death (round 25), unchanged.
 const u=new SpikeSimulation(W,'five','ascent',rnd);u.roundScores=[13,12];assert.equal(u.matchOver(),true,'Unrated 13-12 ends');
 // side swap after round 12.
 const h=createSim(W,'comp','ascent',rnd);h.add('A','Jett',true,0);h.add('B','Sage',true,1);h.start(false);h.round=12;h.newRound();assert.equal(h.round,13);assert.equal(h.atk,1,'sides swap after 12 rounds');
 h.round=13;h.roundScores=[12,0];h.newRound();assert.equal(h.atk,1,'round 14 keeps the second-half side');
 // Overtime at 12-12: round 25 swaps sides, 5,000 credits, ultimate 3 short, 45 s buy, fresh loadout.
 const o=createSim(W,'comp','ascent',rnd);o.add('A','Jett',true,0);o.add('B','Sage',true,1);o.add('C','Jett',false,0);o.add('D','Sage',false,1);o.start(false);
 o.roundScores=[12,12];o.round=24;o.roundDelay=0;const atk2=o.atk;o.newRound();
 assert.equal(o.round,25);assert.equal(o.ot,true);assert.equal(o.atk,1-atk2,'overtime round 1 swaps sides');
 for(const x of o.units){const K=kits[x.agent]||kits.Jett;assert.equal(x.roundCr,COMP_RULES.otCredits,'5,000 credits every overtime round');assert.equal(x.ability.ult,K.u-COMP_RULES.otUltGap,'ultimate 3 points short');if(x.human){assert.equal(x.credits,COMP_RULES.otCredits,'human keeps the 5,000 before buying');assert.equal(x.primary,null,'loadout resets each overtime round');assert.equal(x.secondary,'Classic');}}
 assert.equal(o.buy,45,'overtime buy phase 45 s');
 // 13-12 is not the win: sides swap again and round 2 of the pair is played.
 o.finishRound(0,'x');assert.deepEqual([...o.roundScores],[13,12]);assert.equal(o.matchOver(),false,'13-12 continues overtime');
 o.roundDelay=0.01;o.step(0.05);assert.equal(o.round,26);assert.equal(o.atk,atk2,'overtime round 2 swaps back: one attack and one defence in the pair');
 for(const x of o.units)assert.equal(x.roundCr,5000,'5,000 credits again in overtime round 2');
 // same team wins both: 14-12 wins by two -> post.
 o.finishRound(0,'x');assert.deepEqual([...o.roundScores],[14,12]);assert.equal(o.matchOver(),true,'14-12 wins by two');
 o.roundDelay=0.01;o.step(0.05);assert.equal(o.phase,'post');assert.deepEqual([...o.scores],[14,12]);
 // split pairs repeat overtime (13-13 -> round 27) and a later pair can still win 15-13.
 const p=createSim(W,'comp','ascent',rnd);p.add('A','Jett',true,0);p.add('B','Sage',true,1);p.start(false);p.roundScores=[13,13];p.round=26;p.newRound();assert.equal(p.round,27);p.finishRound(1,'x');p.roundDelay=0.01;p.step(0.05);assert.equal(p.round,28);p.finishRound(1,'x');assert.deepEqual([...p.roundScores],[13,15]);assert.equal(p.matchOver(),true,'13-15 wins by two');
 // 12-12 in Unrated is still the single Endgame round 25, not overtime.
 const f=new SpikeSimulation(W,'five','ascent',rnd);f.add('A','Jett',true,0);f.add('B','Sage',true,1);f.start(false);f.roundScores=[12,12];f.round=24;f.newRound();assert.equal(f.round,25);assert.equal(f.buy,45);
 note('competitive sim: first to 13, win by two, halves of 12, Overtime at 12-12 (side swap each round, 5000 credits, ult -3, 45 s buy, repeat pairs)');
}
// ---- 2. Directory: ranks, RR, placements, persistence, queue ----
const src=fs.readFileSync(new URL('./src/worker.js',import.meta.url),'utf8'),a=src.indexOf('export class Directory'),b=src.indexOf('export class GameRoom');
let code=src.slice(a,b).replace('export class','class');code+=';globalThis.Directory=Directory;globalThis.compRankInfo=compRankInfo;';
let now=1000000;class MockDate extends Date{static now(){return now;}}
const data=new Map(),storage={async get(k){return data.get(k)},async put(k,v){if(typeof k==='object')Object.entries(k).forEach(([x,y])=>data.set(x,y));else data.set(k,v)},async delete(k){return data.delete(k)},async transaction(f){return f(this)},async list({prefix,limit}){return new Map([...data].filter(([k])=>k.startsWith(prefix)).slice(0,limit));}};
const ctx={storage},context={DurableObject:class{constructor(ctx){this.ctx=ctx}},crypto:globalThis.crypto,Date:MockDate,URL,TextEncoder,Uint8Array,Response,json:(x,status=200)=>new Response(JSON.stringify(x),{status}),tokenHash:async t=>t};
vm.createContext(context);vm.runInContext(code,context);
const d=new context.Directory(ctx,{}),call=(path,body)=>d.fetch(new Request('https://internal'+path,body?{method:'POST',body:JSON.stringify(body)}:{})).then(r=>r.json());
const stats=async p=>{const r=await d.fetch(new Request('https://internal/stats',{headers:{Authorization:'Bearer '+p.token}}));return r.json();};
async function player(){const p=await call('/profile');return p;}
const res=async(match,ids,r)=>{const r2=await call('/results',{match,diff:'normal',mode:'comp',bots:false,ranked:false,results:ids.map((p,i)=>({id:p.id,name:'P'+i,...r}))});return r2;};
// rank table: 9 tiers, 3 divisions, Radiant at 2400, 100 RR per division.
const info=context.compRankInfo;
assert.deepEqual([0,300,600,900,1200,1500,1800,2100,2400].map(x=>info(x).tier),['Iron','Bronze','Silver','Gold','Platinum','Diamond','Ascendant','Immortal','Radiant'],'9 real VALORANT tiers');
assert.equal(info(0).name,'Iron 1');assert.equal(info(99).name,'Iron 1');assert.equal(info(100).name,'Iron 2');assert.equal(info(200).name,'Iron 3');assert.equal(info(300).name,'Bronze 1');assert.equal(info(2300).name,'Immortal 3');assert.equal(info(2399).name,'Immortal 3');assert.equal(info(2399).rr,99);assert.equal(info(2400).name,'Radiant');assert.equal(info(2400).tier,'Radiant');assert.equal(info(2417).rr,17);
// New profile: Unranked, 0/5 placements.
const p1=await player();let s=await stats(p1);
assert.equal(s.profile.comp.placed,false);assert.equal(s.profile.comp.rank,'Unranked');assert.equal(s.profile.comp.placement.played,0);assert.equal(s.profile.comp.placement.needed,5);assert.equal(s.profile.compRank,'Unranked');assert.equal(s.profile.compIcon,'unranked');
// 5 placement matches: strong wins -> placed at a real rank (max Ascendant 3), 50 RR.
for(let i=0;i<5;i++){const r=await res('pl'+i,[p1],{kills:24,deaths:3,won:true});s=await stats(p1);if(i<4){assert.equal(s.profile.comp.placed,false,'placement '+(i+1)+'/5 is not placed yet');assert.equal(s.profile.comp.placement.remaining,4-i);assert.equal(s.profile.compRank,'Unranked');}else{assert.equal(s.profile.comp.placed,true);assert.equal(s.profile.comp.placement.remaining,0);assert.notEqual(s.profile.compRank,'Unranked');assert.equal(s.profile.comp.rr,50,'starts at 50 RR after placements');assert(['Iron','Bronze','Silver','Gold','Platinum','Diamond','Ascendant'].includes(s.profile.comp.tier),'placed tier '+s.profile.comp.tier);assert(s.profile.comp.total<=2350,'never placed above Ascendant');assert(s.profile.comp.last.placed===true,'placed moment flagged');assert.equal(s.profile.comp.last.before,'Placement');assert.equal(s.profile.comp.last.after,s.profile.compRank);assert.equal(r.ranks[0].placed,true);}}
const placedRank=s.profile.compRank;
// 5 poor losses place lower: Iron 1, 50 RR.
const p2=await player();for(let i=0;i<5;i++)await res('plL'+i,[p2],{kills:1,deaths:14,won:false});s=await stats(p2);
assert.equal(s.profile.comp.placed,true);assert.equal(s.profile.compRank,'Iron 1');assert.equal(s.profile.comp.rr,50);
assert(placedRank!=='Iron 1','strong placements rank higher than poor placements ('+placedRank+')');
// RR goes up and down by result + performance.
const p3=await player();const pf=id=>data.get('profile:'+id);pf(p3.id).compPlaced=true;pf(p3.id).compPlace=5;
pf(p3.id).compRR=650;await res('perfW1',[p3],{kills:24,deaths:3,won:true});const wHigh=(await stats(p3)).profile.comp;assert(wHigh.last.delta>18,'a strong win gives a performance bonus ('+wHigh.last.delta+')');assert.equal(wHigh.total,650+wHigh.last.delta,'RR total = old + delta');
pf(p3.id).compRR=650;await res('perfW2',[p3],{kills:1,deaths:14,won:true});const wLow=(await stats(p3)).profile.comp;assert(wLow.last.delta>0,'a win always adds RR');assert(wLow.last.delta<wHigh.last.delta,'better performance gives more RR ('+wHigh.last.delta+' vs '+wLow.last.delta+')');
pf(p3.id).compRR=650;await res('perfL1',[p3],{kills:1,deaths:14,won:false});const lLow=(await stats(p3)).profile.comp;assert(lLow.last.delta<0,'a loss removes RR');assert.equal(lLow.total,650+lLow.last.delta);
pf(p3.id).compRR=650;await res('perfL2',[p3],{kills:22,deaths:6,won:false});const lHigh=(await stats(p3)).profile.comp;assert(lHigh.last.delta<0,'a loss never gains RR');assert(lHigh.last.delta>lLow.last.delta,'good performance in a loss loses less ('+lHigh.last.delta+' vs '+lLow.last.delta+')');
// floors at 0.
pf(p3.id).compRR=3;await res('floor',[p3],{kills:0,deaths:20,won:false});s=await stats(p3);assert.equal(s.profile.comp.total,0);assert.equal(s.profile.compRank,'Iron 1');
// Rank up moment: 95 RR Silver 1 + win -> Silver 2, last.up true.
pf(p3.id).compRR=695;await res('up1',[p3],{kills:25,deaths:2,won:true});s=await stats(p3);
assert.equal(s.profile.compRank,'Silver 2');assert.equal(s.profile.comp.last.before,'Silver 1');assert.equal(s.profile.comp.last.after,'Silver 2');assert.equal(s.profile.comp.last.up,true);assert.equal(s.profile.comp.last.down,false);assert(s.profile.comp.total>=700);
// Rank down moment: 0 RR Silver 2 + loss -> Silver 1, last.down true.
pf(p3.id).compRR=700;await res('down1',[p3],{kills:0,deaths:18,won:false});s=await stats(p3);
assert.equal(s.profile.compRank,'Silver 1');assert.equal(s.profile.comp.last.before,'Silver 2');assert.equal(s.profile.comp.last.after,'Silver 1');assert.equal(s.profile.comp.last.down,true);assert.equal(s.profile.comp.last.up,false);
// Radiant promotion at 2400 and RR keeps counting as Radiant.
pf(p3.id).compRR=2390;await res('rad1',[p3],{kills:30,deaths:2,won:true});s=await stats(p3);
assert.equal(s.profile.compRank,'Radiant');assert.equal(s.profile.comp.tier,'Radiant');assert.equal(s.profile.compIcon,'radiant');assert.equal(s.profile.comp.last.up,true);assert(s.profile.comp.total>=2400);
// Persistence across reload / device change: a fresh Directory on the same storage returns the same rank and RR with the same token.
const before=await stats(p3);const d2=new context.Directory(ctx,{});const r=await d2.fetch(new Request('https://internal/stats',{headers:{Authorization:'Bearer '+p3.token}}));const after=await r.json();
assert.deepEqual({rank:after.profile.compRank,rr:after.profile.compRR,total:after.profile.comp.total,icon:after.profile.compIcon},{rank:before.profile.compRank,rr:before.profile.compRR,total:before.profile.comp.total,icon:before.profile.compIcon});
// Duplicate match id is idempotent.
const dupBefore=(await stats(p3)).profile.comp.total;await res('rad1',[p3],{kills:30,deaths:2,won:true});assert.equal((await stats(p3)).profile.comp.total,dupBefore);
// Leaderboard exposes the competitive rank.
const lb=await call('/leaderboard');assert(lb.rows.some(x=>x.compRank==='Radiant'&&typeof x.compRR==='number'&&x.compIcon==='radiant'));
// Competitive results are the only ones that move the comp rank; legacy Retake/Rifle ranked stays separate.
const p4=await player();await call('/results',{match:'legacy1',diff:'normal',mode:'retake',bots:false,ranked:true,results:[{id:p4.id,name:'L',kills:9,deaths:2,won:true}]});s=await stats(p4);
assert.equal(s.profile.comp.matches,0,'Retake ranked does not touch Competitive');assert.equal(s.profile.rp,25,'legacy ranked RP still works');
const p5=await player();await call('/results',{match:'easy1',diff:'easy',mode:'comp',bots:false,results:[{id:p5.id,name:'E',kills:9,deaths:2,won:true}]});s=await stats(p5);assert.equal(s.profile.comp.matches,0,'easy practice never counts');
// Matchmaking queue: groups by rank, waits, fills with bots after COMP_QUEUE_WAIT (expect = humans assigned; the room adds bots).
async function placedPlayer(rr){const p=await player();pf(p.id).compPlaced=true;pf(p.id).compPlace=5;pf(p.id).compRR=rr;return p;}
const qA=await placedPlayer(650),qB=await placedPlayer(660),qC=await placedPlayer(1700),qD=await placedPlayer(655);
now=2000000;
let q=await call('/queue',{action:'join',token:qA.token,name:'A',agent:'Jett'});assert.equal(q.queued,true);assert.equal(q.found,false);assert.equal(q.wait,18000);
await call('/queue',{action:'join',token:qB.token,name:'B',agent:'Sage'});await call('/queue',{action:'join',token:qC.token,name:'C',agent:'Omen'});await call('/queue',{action:'join',token:qD.token,name:'D',agent:'Raze'});
now+=5000;q=await call('/queue',{action:'status',token:qA.token});assert.equal(q.found,false,'queue waits for players');assert.equal(q.queued,true);assert.equal(q.players,3,'rank window 1 division: A, B, D near; C far');
now+=13000;q=await call('/queue',{action:'status',token:qA.token});assert.equal(q.found,true,'match after the wait');assert(/^[A-HJ-NP-Z2-9]{6}$/.test(q.code));assert.equal(q.expect,3,'A picks B and D (same rank window), C is not grouped with them');assert.equal(q.mode,'comp');
const qa2=await call('/queue',{action:'status',token:qB.token}),qa3=await call('/queue',{action:'status',token:qD.token}),qc=await call('/queue',{action:'status',token:qC.token});
assert.equal(qa2.code,q.code);assert.equal(qa3.code,q.code);assert.equal(qa2.map,q.map);assert.equal(qc.found,true);assert.notEqual(qc.code,q.code,'a far-rank player gets their own lobby');assert.equal(qc.expect,1,'alone after the wait: the room fills with bots');
assert(['ascent','bind','haven','split','lotus','breeze','sunset','abyss','fracture','pearl','icebox'].includes(q.map),'server picks the map from the competitive pool');
// re-join returns the same lobby (idempotent); leave removes a waiting player.
assert.equal((await call('/queue',{action:'join',token:qA.token,name:'A',agent:'Jett'})).code,q.code);
const qE=await placedPlayer(1000);now+=1000;assert.equal((await call('/queue',{action:'join',token:qE.token,name:'E',agent:'Iso'})).queued,true);assert.equal((await call('/queue',{action:'leave',token:qE.token})).left,true);assert.equal((await call('/queue',{action:'status',token:qE.token})).queued,false);
assert.equal((await call('/queue',{action:'join',token:'bad'})).error,'Profile not connected');
note('directory: 9 tiers / 25 divisions, RR with performance, 5 placements (max Ascendant, 50 RR), rank up / down, Radiant, persistent profile, queue grouped by rank with wait and bot fill');
// ---- 3. Worker and page wiring ----
assert(src.includes("function supportedModes(env){return env.ENABLE_SPIKE==='true'?[...MODES,'five','comp','premier',...SPIKE_VARIANTS]:MODES;}"),'comp behind the Spike gate');
assert(src.includes("(u.pathname==='/queue'&&(request.method==='GET'||request.method==='POST'))||(u.pathname==='/profile'&&request.method==='POST')"),'worker /queue and POST /profile routes');
assert(src.includes("this.comp=mode==='comp'"),'room comp flag');
assert(src.includes("this.compq&&this.sim.phase==='room'"),'comp room auto-start when assigned humans are seated or after grace');
assert(src.includes("if(this.comp)return reply(false,'Competitive mode and map are set by matchmaking');"),'comp map/mode rule: no lobby switching');
assert(src.includes("sendRanks(rows){"),"end-of-match rank change frame to seated players");
assert(src.includes("if(mode==='comp'&&!KEYS.includes(map))map=KEYS[Math.floor(Math.random()*KEYS.length)]"),'server picks the competitive map');
assert(src.includes("const FEATURES=['party-mode','queue','bots','agent-select','rematch','competitive','matchmaking','ranks','premier','battlepass'];"));
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
for(const q of ['data-om="comp"','xRankMoment','xCompQ','assets/ranks/','/queue'])assert(html.includes(q),'page competitive wiring: '+q);
for(const f of ['iron1','bronze2','silver3','gold1','platinum2','diamond3','ascendant1','immortal2','radiant','unranked'])assert(fs.existsSync(new URL('../assets/ranks/'+f+'.png',import.meta.url)),'rank badge art '+f);
// /health modes (the same supportedModes + FEATURES the worker serves): the 14 existing modes stay, comp and premier join behind ENABLE_SPIKE.
{const c={};vm.createContext(c);vm.runInContext('const SPIKE_VARIANTS=["swift","sr","rep"];'+src.slice(src.indexOf('const KEYS='),src.indexOf('const SURF_WORLD'))+src.slice(src.indexOf('function supportedModes'),src.indexOf('// Lobby features'))+src.slice(src.indexOf('const FEATURES='),src.indexOf('function localOrigin'))+';globalThis.supportedModes=supportedModes;globalThis.FEATURES=FEATURES;',c);
 assert.deepEqual(Array.from(c.supportedModes({})),['dm','tdm','esc','skm','surf','aim','range','retake','rifle','duel']);
 const hs=Array.from(c.supportedModes({ENABLE_SPIKE:'true'}));for(const m of ['dm','tdm','esc','skm','surf','aim','range','retake','rifle','duel','five','comp','premier','swift','sr','rep'])assert(hs.includes(m),m+' offered');assert.equal(hs.length,16,'14 existing modes + Competitive + Premier');assert(c.FEATURES.includes('competitive')&&c.FEATURES.includes('matchmaking')&&c.FEATURES.includes('ranks')&&c.FEATURES.includes('premier')&&c.FEATURES.includes('battlepass'));assert(src.includes("if(u.pathname==='/health')return json({ok:true,version:2,authority:'input-simulation',modes:supportedModes(env),features:FEATURES});"));}
note('worker: /health keeps the 14 modes and adds comp behind ENABLE_SPIKE; /queue, comp rooms, map rule, end-of-match rank frame; page and badge art present');
console.log('Competitive: '+out.join('; '));
