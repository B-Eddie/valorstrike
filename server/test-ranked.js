// Ranked Retake / Rifle: separate ranked rooms, normal / hard only, no bots, full human lobby. Rank points live on the
// anonymous server profile and are awarded only from server-recorded ranked results with no bots and no easy difficulty.
import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
const src=fs.readFileSync(new URL('./src/worker.js',import.meta.url),'utf8'),a=src.indexOf('export class Directory'),b=src.indexOf('export class GameRoom');
let code=src.slice(a,b).replace('export class','class');code+=';globalThis.Directory=Directory;';
const data=new Map(),storage={async get(k){return data.get(k)},async put(k,v){if(typeof k==='object')Object.entries(k).forEach(([x,y])=>data.set(x,y));else data.set(k,v)},async transaction(f){return f(this)},async list({prefix,limit}){return new Map([...data].filter(([k])=>k.startsWith(prefix)).slice(0,limit));}};
const ctx={storage},context={DurableObject:class{constructor(ctx){this.ctx=ctx}},crypto:globalThis.crypto,Date,URL,TextEncoder,Uint8Array,Response,json:(x,status=200)=>new Response(JSON.stringify(x),{status}),tokenHash:async t=>t};vm.createContext(context);vm.runInContext(code,context);
const d=new context.Directory(ctx,{});const call=(path,body)=>d.fetch(new Request('https://internal'+path,body?{method:'POST',body:JSON.stringify(body)}:{})).then(r=>r.json());
const p=await call('/profile');const stats=async()=>{const r=await d.fetch(new Request('https://internal/stats',{headers:{Authorization:'Bearer '+p.token}}));return r.json();};
const base={id:p.id,name:'Agent',kills:10,deaths:2,won:true};
// Casual Retake, bot-filled Retake and easy Retake never move rank points.
await call('/results',{match:'c1',diff:'normal',mode:'retake',ranked:false,bots:false,results:[base]});assert.equal((await stats()).profile.rp,0);
await call('/results',{match:'c2',diff:'normal',mode:'retake',ranked:true,bots:true,results:[base]});assert.equal((await stats()).profile.rp,0,'bot-filled ranked results are excluded');
await call('/results',{match:'c3',diff:'easy',mode:'retake',ranked:true,bots:false,results:[base]});assert.equal((await stats()).profile.rp,0,'easy ranked results are excluded');
await call('/results',{match:'c4',diff:'normal',mode:'duel',ranked:true,bots:false,results:[base]});assert.equal((await stats()).profile.rp,0,'only Retake / Rifle rank');
// Ranked Rifle win: +25 RP, match counted. Loss: -10 RP. Weekly XP still applies only when normal/hard (all these are normal).
await call('/results',{match:'r1',diff:'normal',mode:'rifle',ranked:true,bots:false,results:[base]});
let s=await stats();assert.equal(s.profile.rp,25);assert.equal(s.profile.rank,'Iron');assert.equal(s.profile.rankedMatches,1);assert.equal(s.profile.rankedWins,1);assert.equal(s.profile.xp,1200,'ranked normal win still gives XP (normal rooms only)');
await call('/results',{match:'r2',diff:'hard',mode:'retake',ranked:true,bots:false,results:[{...base,won:false}]});
s=await stats();assert.equal(s.profile.rp,15);assert.equal(s.profile.rankedMatches,2);assert.equal(s.profile.rankedWins,1);
// RP floors at 0; tiers progress.
for(let i=0;i<5;i++)await call('/results',{match:'loss'+i,diff:'normal',mode:'rifle',ranked:true,bots:false,results:[{...base,won:false}]});
s=await stats();assert.equal(s.profile.rp,0);
for(let i=0;i<10;i++)await call('/results',{match:'win'+i,diff:'normal',mode:'rifle',ranked:true,bots:false,results:[base]});
s=await stats();assert.equal(s.profile.rp,250);assert.equal(s.profile.rank,'Silver');
// Duplicate ranked match id stays idempotent.
await call('/results',{match:'win0',diff:'normal',mode:'rifle',ranked:true,bots:false,results:[base]});assert.equal((await stats()).profile.rp,250);
const lb=await call('/leaderboard');assert(lb.rows.some(r=>r.rp===250&&r.rank==='Silver'));
// Worker / page checks: ranked query only Retake/Rifle, easy rejected, bots off, full human lobby, separate room flag.
assert(src.includes("this.ranked=u.searchParams.get('ranked')==='1'"));
assert(src.includes("if(this.ranked&&!['retake','rifle'].includes(mode))return json({error:'Ranked is only offered for Retake and Rifle'},400)"));
assert(src.includes("if(this.ranked&&this.diff==='easy')return json({error:'Easy is practice only; ranked needs normal or hard'},400)"));
assert(src.includes("if(this.ranked&&this.sim){this.botsEnabled=false;this.sim.noBots=true;this.sim.ranked=true;this.sim.minHumans=this.sim.maxHumans;}"));
assert(src.includes('ranked:!!this.ranked,solo:this.sim.maxHumans===1'));
assert(src.includes("ranked:!!this.ranked})"));
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
for(const q of ['id="xOnRanked"',"ranked:MP.ranked&&['retake','rifle'].includes(MP.mode)?'1':'0'","!!r.ranked===!!(MP.ranked&&['retake','rifle'].includes(MP.mode))"])assert(html.includes(q),'client ranked control: '+q);
console.log('Ranked Retake / Rifle: separate ranked rooms, normal/hard only, no bots, full human lobby; RP only from server-ranked no-bot no-easy Retake/Rifle results; tiers Iron..Diamond; stats/leaderboard expose RP');
