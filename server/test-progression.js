// Online progression (anonymous server profiles): normal / hard rooms award XP, weekly XP and badges; easy is practice only.
// XP is computed by the Directory from server-recorded results, never sent by clients.
import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
const src=fs.readFileSync(new URL('./src/worker.js',import.meta.url),'utf8'),a=src.indexOf('export class Directory'),b=src.indexOf('export class GameRoom');
let code=src.slice(a,b).replace('export class','class');code+=';globalThis.Directory=Directory;';
const data=new Map(),storage={async get(k){return data.get(k)},async put(k,v){if(typeof k==='object')Object.entries(k).forEach(([x,y])=>data.set(x,y));else data.set(k,v)},async transaction(f){return f(this)},async list({prefix,limit}){return new Map([...data].filter(([k])=>k.startsWith(prefix)).slice(0,limit));}};
const ctx={storage},context={DurableObject:class{constructor(ctx){this.ctx=ctx}},crypto:globalThis.crypto,Date,URL,TextEncoder,Uint8Array,Response,json:(x,status=200)=>new Response(JSON.stringify(x),{status}),tokenHash:async t=>t};vm.createContext(context);vm.runInContext(code,context);
const d=new context.Directory(ctx,{});const call=(path,body)=>d.fetch(new Request('https://internal'+path,body?{method:'POST',body:JSON.stringify(body)}:{})).then(r=>r.json());
const p=await call('/profile');
const stats=async()=>{const r=await d.fetch(new Request('https://internal/stats',{headers:{Authorization:'Bearer '+p.token}}));return r.json();};
let s=await stats();assert.equal(s.profile.level,1);assert.equal(s.profile.xp,0);assert.equal(s.profile.weeklyXp,0);assert.deepEqual(s.profile.badges,[]);
// easy room: match counted, no XP / no badge gain
await call('/results',{match:'m-easy',diff:'easy',mode:'dm',bots:true,results:[{id:p.id,name:'Agent',kills:12,deaths:2,won:true}]});
s=await stats();assert.equal(s.profile.matches,1);assert.equal(s.profile.wins,1);assert.equal(s.profile.kills,12);assert.equal(s.profile.xp,0,'easy awards no XP');assert.deepEqual(s.profile.badges,[],'easy awards no badges');
// normal room: 100 base + 12*10 kills + 100 win = 320 XP, first-match and 10-kills badges
await call('/results',{match:'m-normal',diff:'normal',mode:'dm',bots:true,results:[{id:p.id,name:'Agent',kills:12,deaths:2,won:true}]});
s=await stats();assert.equal(s.profile.xp,320);assert.equal(s.profile.level,1);assert.equal(s.profile.weeklyXp,320);assert(s.profile.badges.includes('first-match')&&s.profile.badges.includes('10-kills'));
// duplicate match id is idempotent (no double XP)
await call('/results',{match:'m-normal',diff:'normal',mode:'dm',bots:true,results:[{id:p.id,name:'Agent',kills:12,deaths:2,won:true}]});
s=await stats();assert.equal(s.profile.xp,320,'duplicate results do not award XP again');
// hard room: 100 base + 30*10 kills + 100 win = 500 XP; total 820 -> level 2, weekly 820
await call('/results',{match:'m-hard',diff:'hard',mode:'tdm',bots:true,results:[{id:p.id,name:'Agent',kills:30,deaths:4,won:true}]});
s=await stats();assert.equal(s.profile.xp,820);assert.equal(s.profile.level,2);assert.equal(s.profile.weeklyXp,820);
// missing diff defaults to normal (safe), but a client cannot send an XP field
await call('/results',{match:'m-default',mode:'dm',results:[{id:p.id,name:'Agent',kills:5,deaths:1,won:false,xp:99999}]});
s=await stats();assert.equal(s.profile.xp,820+150,'XP is computed by the server, ignoring any client XP field');
// leaderboard carries level / XP
const lb=await call('/leaderboard');assert(lb.rows.some(r=>r.name==='Agent'&&r.xp===970&&r.level===2));
// GameRoom reports diff / bots with each saved match so the Directory can gate progression
const gsrc=src.slice(src.indexOf('export class GameRoom'));assert(gsrc.includes("body:JSON.stringify({match:this.match,results,diff:this.diff,mode:this.gm(),bots:this.sim.units.some(u=>!u.human),ranked:!!this.ranked})"));
console.log('Online progression: anonymous profiles level/XP/weekly/badges; normal and hard award XP, easy is practice only; duplicate saves idempotent; client XP ignored; leaderboard ranks by XP');
