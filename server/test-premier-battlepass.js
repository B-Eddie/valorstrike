// Premier and Battlepass (real VALORANT features): Premier teams (name, tag, crest colour), weekly schedule, queue as a
// team (solo players fill with bots), Competitive match rules, division and Premier Score from wins, playoff bracket, and
// the team + next match on the server profile. Battlepass: 10 free tiers, XP from every completed mode (more for a win
// and for Competitive / Premier), rewards (sprays, playercards, titles, weapon skin collections, credits), claim adds the
// reward to the server profile collection, and progress + claims follow the account between devices. Tests: PASS
import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
import {PremierSimulation,CompetitiveSimulation,createSim,ALL_MODES} from './src/modes.js';
import kits from './src/kits.json' with {type:'json'};
const out=[],note=s=>{out.push(s);if(process.env.VERBOSE)console.log(s);};
const W={map:{attacker:[0,0,0],defender:[0,0,-40],sites:{A:[0,0,0]}},nav:{nodes:[[0,0,0],[0,0,-40],[30,0,-20],[-30,0,-20]],adj:[[1,2,3],[0,2,3],[0,1],[0,1]]},playable:[0,1,2,3],allowed:new Set([0,1,2,3]),near:(x,z)=>z<-20?1:0,ground:()=>0,blocked:()=>false,ray:()=>Infinity,plantAt:(x,z)=>Math.hypot(x,z)<3?'A':null};
const rnd=()=>0.5;
// ---- 1. Premier simulation: Competitive rules under the premier mode id ----
{
 assert(ALL_MODES.includes('premier'));
 const s=createSim(W,'premier','ascent',rnd);assert(s instanceof PremierSimulation,'createSim premier');assert(s instanceof CompetitiveSimulation,'Premier is Competitive rules');assert.equal(s.gm,'premier');assert.equal(s.mode,'five','runs on the Spike simulation');assert.equal(s.comp,true);
 for(let i=0;i<10;i++)s.add('P'+i,'Jett',i<2,i%2);s.start(false);assert.equal(s.phase,'game');
 s.roundScores=[13,11];assert.equal(s.matchOver(),true,'first to 13, win by two');
 s.roundScores=[13,12];assert.equal(s.matchOver(),false);
 s.roundScores=[12,12];s.round=24;s.roundDelay=0;const atk=s.atk;s.newRound();assert.equal(s.round,25);assert.equal(s.ot,true,'Overtime at 12-12');assert.equal(s.atk,1-atk,'side swap in overtime');assert.equal(s.buy,45);
 for(const u of s.units)assert.equal(u.roundCr,5000,'5,000 credits every overtime round');
 note('premier sim: Competitive rules (first to 13, win by two, Overtime at 12-12) with mode id premier');
}
// ---- 2. Directory: teams, schedule, bracket, queue, score/division, profile ----
const src=fs.readFileSync(new URL('./src/worker.js',import.meta.url),'utf8'),a=src.indexOf('export class Directory'),b=src.indexOf('export class GameRoom');
let code=src.slice(a,b).replace('export class','class');code+=';globalThis.Directory=Directory;';
let now=Date.UTC(2026,11,16,12,0,0);class MockDate extends Date{static now(){return now;}}
const data=new Map(),storage={async get(k){return data.get(k)},async put(k,v){if(typeof k==='object')Object.entries(k).forEach(([x,y])=>data.set(x,y));else data.set(k,v)},async delete(k){return data.delete(k)},async transaction(f){return f(this)},async list({prefix,limit}){return new Map([...data].filter(([k])=>k.startsWith(prefix)).slice(0,limit||1000));}};
const ctx={storage},context={DurableObject:class{constructor(ctx){this.ctx=ctx}},crypto:globalThis.crypto,Date:MockDate,URL,TextEncoder,Uint8Array,Response,json:(x,status=200)=>new Response(JSON.stringify(x),{status}),tokenHash:async t=>t,kits};vm.createContext(context);vm.runInContext(code,context);
const d=new context.Directory(ctx,{});
const call=(path,body)=>d.fetch(new Request('https://internal'+path,body?{method:'POST',body:JSON.stringify(body)}:{})).then(r=>r.json());
const raw=(path,body)=>d.fetch(new Request('https://internal'+path,body?{method:'POST',body:JSON.stringify(body)}:{})).then(async r=>({status:r.status,data:await r.json()}));
const stats=async p=>{const r=await d.fetch(new Request('https://internal/stats',{headers:{Authorization:'Bearer '+p.token}}));return r.json();};
const player=()=>call('/profile');
const p1=await player(),p2=await player(),p3=await player();
let s=await stats(p1);assert.equal(s.profile.premier,null,'no team at start');assert(s.profile.premierNextMatch&&s.profile.premierNextMatch.date,'next Premier match shown without a team');assert.equal(s.profile.battlepass.xp,0);assert.equal(s.profile.battlepass.tier,0);
// Create a team: name, tag, crest colour; profile shows team + next match; weekly schedule has 5 real Premier slots.
assert.equal((await call('/premier',{action:'create',token:p1.token,name:'A',tag:'A'})).error,'Team name needs 2 to 24 letters');
assert.equal((await call('/premier',{action:'create',token:p1.token,name:'Night Owls',tag:'!'})).error,'Team tag needs 2 to 5 letters or numbers');
let r=await call('/premier',{action:'create',token:p1.token,name:'Night Owls',tag:'owls',color:'#0af'});
assert.equal(r.ok,true);const team=r.team;assert.equal(team.name,'Night Owls');assert.equal(team.tag,'OWLS');assert.equal(team.color,'#00aaff','3 digit hex becomes 6 digit colour');assert.match(team.code,/^[A-HJ-NP-Z2-9]{6}$/);assert.equal(team.division,'Open');assert.equal(team.score,0);assert.equal(team.members.length,1);
assert.equal(r.schedule.length,5,'weekly schedule: 4 matchdays + playoffs');assert.deepEqual(r.schedule.map(x=>x.day),['Wednesday','Thursday','Friday','Saturday','Sunday']);assert(r.nextMatch&&r.nextMatch.name==='Matchday 1'&&r.nextMatch.at>now,'next match is Matchday 1 on Wednesday');
assert.equal((await call('/premier',{action:'create',token:p1.token,name:'Second Team',tag:'SEC'})).error,'You are already in a Premier team');
// Join by code (case-insensitive); a full team refuses a 6th player.
assert.equal((await call('/premier',{action:'join',token:p2.token,code:'ZZZZZZ'})).error,'Team not found');
r=await call('/premier',{action:'join',token:p2.token,code:team.code.toLowerCase()});assert.equal(r.ok,true);assert.equal(r.team.members.length,2);
for(let i=0;i<3;i++){const px=await player();assert.equal((await call('/premier',{action:'join',token:px.token,code:team.code})).ok,true);}
const p6=await player();assert.equal((await call('/premier',{action:'join',token:p6.token,code:team.code})).error,'This Premier team is full (5 players)');
// profile carries the team and next Premier match.
s=await stats(p1);assert.equal(s.profile.premier.id,team.id);assert.equal(s.profile.premier.tag,'OWLS');assert.equal(s.profile.premier.color,'#00aaff');assert(s.profile.premierNextMatch&&s.profile.premierNextMatch.name,'next match on the profile');
// Playoff bracket seeded from team score (top 8).
const br=(await call('/premier',{action:'bracket'})).bracket;assert.equal(br.size,8);assert.equal(br.rounds.length,3);assert.equal(br.rounds[0].name,'Quarterfinals');assert.equal(br.rounds[2].name,'Final');assert.equal(br.qualified,1,'one team so far: seeded first');assert.equal(br.seeds[0].id,team.id);assert.equal(br.seeds[0].seed,1);assert.equal(br.seeds[1],null);
note('directory: Premier team create/join/leave, tag/name/colour rules, 5-player cap, weekly schedule (Wed-Sun), playoff bracket, profile team + next match');
// Queue as a team: team members stay together, a solo player queues and the room fills the bots.
now=Date.UTC(2026,11,16,13,0,0);
const qa=await call('/premier',{action:'queue',token:p1.token,name:'A',agent:'Jett'});assert.equal(qa.queued,true);assert.equal(qa.found,false);assert.equal(qa.teamId,team.id);
await call('/premier',{action:'queue',token:p2.token,name:'B',agent:'Sage'});
const qc=await call('/premier',{action:'queue',token:p3.token,name:'C',agent:'Omen'});
now+=5000;assert.equal((await call('/premier',{action:'status',token:p1.token})).found,false,'queue waits');
now+=11000;
const f1=await call('/premier',{action:'status',token:p1.token}),f2=await call('/premier',{action:'status',token:p2.token}),f3=await call('/premier',{action:'status',token:p3.token});
assert.equal(f1.found,true,'Premier match found after the wait');assert.equal(f2.code,f1.code,'teammates are in the same lobby');assert.equal(f3.code,f1.code,'solo player joins the same lobby');assert.equal(f1.mode,'premier');assert.equal(f1.expect,3,'3 humans; the room fills bots');assert(['ascent','bind','haven','split','lotus','breeze','sunset','abyss','fracture','pearl','icebox'].includes(f1.map));
assert.equal((await call('/premier',{action:'leaveQueue',token:p3.token})).left,true);
// Premier match result (same record path as Competitive): win gives Premier Score + division, marks the weekly match played;
// a loss gives none. Solo players without a team do not crash the save.
const res=(match,ids)=>call('/results',{match,diff:'normal',mode:'premier',bots:false,results:ids});
let rr=await res('premw1',[{id:p1.id,name:'A',kills:24,deaths:4,won:true},{id:p2.id,name:'B',kills:18,deaths:6,won:true},{id:p3.id,name:'C',kills:9,deaths:12,won:false}]);
s=await stats(p1);assert.equal(s.profile.premier.score,100,'win adds Premier Score');assert.equal(s.profile.premier.wins,1);assert.equal(s.profile.premier.played,1,'weekly match played');assert.equal(s.profile.premier.division,'Open');
const playedNext=s.profile.premierNextMatch;assert(playedNext.week>'2026-12-14','after the weekly match the next match moves to next week');
rr=await res('premw2',[{id:p1.id,name:'A',kills:2,deaths:15,won:false},{id:p2.id,name:'B',kills:2,deaths:15,won:false}]);
s=await stats(p1);assert.equal(s.profile.premier.score,100,'a loss adds no Premier Score');assert.equal(s.profile.premier.losses,1);assert.equal(s.profile.premier.played,2);
const win={id:p1.id,name:'A',kills:20,deaths:5,won:true},win2={id:p2.id,name:'B',kills:20,deaths:5,won:true};
for(let i=0;i<3;i++)await res('premw'+(3+i),[win,win2]);
s=await stats(p1);assert.equal(s.profile.premier.score,400,'4 wins = 400 Premier Score');assert.equal(s.profile.premier.division,'Intermediate','division climbs with score');assert.equal(s.profile.premier.wins,4);assert.equal(s.profile.premier.divisionInfo.next,'Advanced');
assert.equal((await res('premw1',[win])).ok,true);assert.equal((await stats(p1)).profile.premier.score,400,'duplicate match id is idempotent');
// Leave team: next player becomes owner; last member removes the team and its code.
r=await call('/premier',{action:'leave',token:p1.token});assert.equal(r.ok,true);assert.equal(r.left,true);assert.equal((await stats(p1)).profile.premier,null);
const ldat=data.get('team:'+team.id);assert(ldat&&ldat.owner!==p1.id,'owner moves to a remaining member');
assert.equal((await call('/premier',{action:'join',token:p1.token,code:team.code})).ok,true,'team still joins with its code');
note('queue/results: teammates share a lobby, solo queues with bots, win adds Premier Score and division, weekly played moves next match, loss gives none, idempotent, leave/owner move');
// ---- 3. Battlepass: XP from any mode, win and Competitive bonuses, tiers, claim unlocks collection, persistence ----
const bp=await player();
s=await stats(bp);assert.equal(s.profile.battlepass.maxTier,10);assert.equal(s.profile.battlepass.tiers.length,10);assert.equal(s.profile.battlepass.tierXp,1000);
for(const t of ['spray','title','credits','card','skin'])assert(s.profile.battlepass.tiers.some(x=>x.reward.type===t),'reward type '+t);
assert.equal((await raw('/battlepass',{action:'claim',token:bp.token,tier:1})).status,400,'tier not reached');
// easy practice match still counts for the Battlepass (any mode): 100 + 10 kills*10 = 200 XP.
await call('/results',{match:'bpeasy',diff:'easy',mode:'dm',bots:true,results:[{id:bp.id,name:'BP',kills:10,deaths:2,won:false}]});
s=await stats(bp);assert.equal(s.profile.battlepass.xp,200,'easy match gives Battlepass XP (base + kills)');assert.equal(s.profile.xp,0,'legacy XP still ignores easy practice');
// normal win: base 100 + 10*10 + win 50 = 250 more; normal loss: 100 + 5*10 = 150; competitive win adds +100 bonus.
await call('/results',{match:'bpwin',diff:'normal',mode:'tdm',bots:true,results:[{id:bp.id,name:'BP',kills:10,deaths:2,won:true}]});
s=await stats(bp);assert.equal(s.profile.battlepass.xp,450,'win adds a bonus');
await call('/results',{match:'bploss',diff:'normal',mode:'tdm',bots:true,results:[{id:bp.id,name:'BP',kills:5,deaths:9,won:false}]});
s=await stats(bp);assert.equal(s.profile.battlepass.xp,600);
await call('/results',{match:'bpcomp',diff:'normal',mode:'comp',bots:true,results:[{id:bp.id,name:'BP',kills:10,deaths:2,won:true}]});
s=await stats(bp);assert.equal(s.profile.battlepass.xp,950,'Competitive win gives the most (100+100+50+100)');
await call('/results',{match:'bploss',diff:'normal',mode:'tdm',bots:true,results:[{id:bp.id,name:'BP',kills:5,deaths:9,won:false}]});
s=await stats(bp);assert.equal(s.profile.battlepass.xp,950,'duplicate match id does not add Battlepass XP again');
// Reach tier 1 (1000 XP): one more match; tier 1 unlocked but not claimed; claim adds the spray to the collection.
await call('/results',{match:'bptier',diff:'normal',mode:'dm',bots:true,results:[{id:bp.id,name:'BP',kills:0,deaths:1,won:false}]});
s=await stats(bp);assert.equal(s.profile.battlepass.xp,1050);assert.equal(s.profile.battlepass.tier,1);assert.equal(s.profile.battlepass.tiers[0].earned,true);assert.equal(s.profile.battlepass.tiers[1].earned,false);
assert.equal((await raw('/battlepass',{action:'claim',token:bp.token,tier:2})).status,400,'tier 2 not reached');
let cl=await raw('/battlepass',{action:'claim',token:bp.token,tier:1});assert.equal(cl.status,200);assert.equal(cl.data.tier,1);assert.equal(cl.data.reward.type,'spray');assert.equal(cl.data.reward.id,'crown');assert(cl.data.collection.sprays.includes('crown'));assert(cl.data.battlepass.claimed.includes(1));
assert.equal((await raw('/battlepass',{action:'claim',token:bp.token,tier:1})).status,400,'cannot claim the same reward twice');
// Simulate more XP to test every reward type writes to the collection.
const rec=data.get('profile:'+bp.id);rec.bpXp=12000;rec.bpTier=10;data.set('profile:'+bp.id,rec);
for(const tier of [2,3,4,5,6,7,8,9,10]){const c=await raw('/battlepass',{action:'claim',token:bp.token,tier});assert.equal(c.status,200,'claim tier '+tier);}
s=await stats(bp);const col=s.profile.collection;assert(col.sprays.includes('crown')&&col.sprays.includes('comet'));assert(col.titles.includes('Rookie')&&col.titles.includes('Valorant'));assert(col.cards.includes('TestingGroundsCard')&&col.cards.includes('LatestIssueCard'));assert(col.skins.includes('prism')&&col.skins.includes('sakura'));assert.equal(col.currency,1500,'500 + 1,000 credits');assert.deepEqual(s.profile.battlepass.claimed,[1,2,3,4,5,6,7,8,9,10]);
assert.equal(s.profile.battlepass.tier,10);assert.equal(s.profile.battlepass.nextXp,null);
// Persistence across devices: a fresh Directory on the same storage returns the same Battlepass and collection with the token.
const d2=new context.Directory(ctx,{});const st2=await (await d2.fetch(new Request('https://internal/stats',{headers:{Authorization:'Bearer '+bp.token}}))).json();
assert.equal(st2.profile.battlepass.xp,12000);assert.deepEqual(st2.profile.battlepass.claimed,[1,2,3,4,5,6,7,8,9,10]);assert.deepEqual(st2.profile.collection,{sprays:['crown','comet'],cards:['TestingGroundsCard','LatestIssueCard'],titles:['Rookie','Valorant'],skins:['prism','sakura'],currency:1500});
// The team also follows the account to another device.
const st1b=await (await d2.fetch(new Request('https://internal/stats',{headers:{Authorization:'Bearer '+p1.token}}))).json();assert.equal(st1b.profile.premier.id,team.id);assert.equal(st1b.profile.premier.score,400);
note('battlepass: any-mode XP + kill, win and Competitive bonuses, 10 tiers, claim sprays/cards/titles/skins/credits into the server collection, no double claim, persists across devices');
// ---- 4. Worker and page wiring ----
assert(src.includes("if(['/premier','/battlepass','/social'].includes(u.pathname)&&(request.method==='GET'||request.method==='POST'))return env.DIRECTORY.get(env.DIRECTORY.idFromName('global')).fetch(request);"),'worker /premier, /battlepass and /social routes');
assert(src.includes("this.premier=mode==='premier';if(this.premier)this.comp=true;"),'premier rooms run the competitive room rules');
assert(src.includes("if(mode==='premier'&&!KEYS.includes(map))map=KEYS[Math.floor(Math.random()*KEYS.length)];"),'server picks the Premier map');
assert(src.includes("premierTeamView(pteam,Date.now())"),'profile stats carry the Premier team');
assert(src.includes("battlepass:bp,collection:bp.collection"),'profile stats carry the Battlepass and collection');
assert(src.includes("PREMIER_WIN_POINTS")&&src.includes("BP_REWARDS"));
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
for(const q of ['data-om="premier"','id="navBP"','id="mBP"','/premier','/battlepass','xPremierBox','xBattlepass'])assert(html.includes(q),'page Premier / Battlepass wiring: '+q);
note('worker + page wiring: /premier, /battlepass, premier mode map and room, profile and page sections');
console.log('Premier + Battlepass: '+out.join('; '));
