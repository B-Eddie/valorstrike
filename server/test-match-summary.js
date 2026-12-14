// Online 5v5 match-end report ('end' frame `sum`): the MVP card, the team scoreboard and the round history on the
// end screen come from the server, never from the page's own guesses (work/validation/end-screen-plan.md).
// Real worker module (tools/local-cluster.mjs), real loadWorld / BVH / navigation path, virtual clock, one page seat +
// 9 bots, on a synthetic flat map built here (server/public is gitignored: the built world assets are not in the repo):
//  - real gun hits and kills per round through Simulation.applyHit (damage, kill, a teammate's assist, first blood);
//  - real buys through Simulation.command ('buy' Vandal, 2900 credits) so the economy column has a number;
//  - 13 round wins for team 0, so the match ends and the worker broadcasts the 'end' frame.
// Checks: `sum` on 'end' and not on snapshots; one row per unit with K/D/A/damage/combat score/first bloods and econ
// equal to the simulation's own counters; ACS / average damage divide by the rounds played; one round winner per round;
// the MVP and each team's MVP are the highest combat score; the payload is plain JSON.
import assert from 'node:assert/strict';
import * as T from 'three';
import {MeshBVH,CENTER} from 'three-mesh-bvh';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {localCluster} from './tools/local-cluster.mjs';
import {gunOf} from './src/simulation.js';
const out=[],note=s=>out.push(s);

// ---- a tiny map the real loader can read (flat floor, 2 m nav grid, both team anchors inside it) ----
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'msum-')),wdir=path.join(dir,'worlds','ascent');fs.mkdirSync(wdir,{recursive:true});
const R=40,pos=[-R,0,-R,R,0,-R,R,0,R,-R,0,R],geo=new T.BufferGeometry();
geo.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));geo.setIndex(new T.BufferAttribute(new Uint32Array([0,1,2,0,2,3]),1));
const ser=MeshBVH.serialize(new MeshBVH(geo,{maxLeafTris:1,maxDepth:16,strategy:CENTER}),{cloneBuffers:false});
fs.writeFileSync(path.join(wdir,'position.bin'),Buffer.from(geo.attributes.position.array.buffer));
fs.writeFileSync(path.join(wdir,'index.bin'),Buffer.from(geo.index.array.buffer));
ser.roots.forEach((r,i)=>fs.writeFileSync(path.join(wdir,'bvh'+i+'.bin'),Buffer.from(r)));
fs.writeFileSync(path.join(wdir,'meta.json'),JSON.stringify({vertices:4,indices:6,roots:ser.roots.length,files:{}}));
const nodes=[],at=new Map();for(let x=-R;x<=R;x+=2)for(let z=-R;z<=R;z+=2){at.set(x+','+z,nodes.length);nodes.push([x,0,z]);}
const adj=nodes.map(p=>[[2,0],[-2,0],[0,2],[0,-2]].map(([dx,dz])=>at.get((p[0]+dx)+','+(p[2]+dz))).filter(j=>j!==undefined));
fs.writeFileSync(path.join(wdir,'navigation.json'),JSON.stringify({nodes,adj,valid:nodes.map(()=>true),spawnNodes:[at.get('0,30'),at.get('0,-30')]}));
fs.writeFileSync(path.join(wdir,'plants.json'),JSON.stringify({rows:{}}));
fs.writeFileSync(path.join(wdir,'map.json'),JSON.stringify({key:'ascent',attacker:[0,0,30],defender:[0,0,-30],sites:{A:[0,0,0],B:[10,0,10]}}));

const cluster=await localCluster({env:{ALLOW_LOCAL_ORIGIN:'true',ENABLE_SPIKE:'true'},assetsRoot:new URL('file://'+dir+'/')});
const CODE='MSUM23';
let beat=null;/* the page's heartbeat: without it the room drops an idle seat after 45 s (IDLE.ready) */
const wait=async(pred,ms,why)=>{const end=Date.now()+ms;while(Date.now()<end){if(pred())return;try{if(beat)beat.send({t:'hb',c:1});}catch(e){}await cluster.advance(50);await new Promise(r=>setImmediate(r));}throw Error('timed out: '+(typeof why==='function'?why():why));};
const page=(q)=>{const api=cluster.connect(q);const c={end:null,snap:null,room:null,start:null,msgs:0,err:null,send:o=>api.send(JSON.stringify(o))};
 api.on('open',()=>c.send({t:'hi',n:'StatsQA',ag:'Jett',sel:0}));/* a page seats itself the moment its socket opens (netOpenSocket) */
 api.on('error',e=>{c.err=String(e);});
 api.on('message',m=>{c.msgs++;if(m.t==='room')c.room=m;if(m.t==='start'){c.start=m;c.send({t:'ready'});}if(m.t==='s')c.snap=m;if(m.t==='end')c.end=m;});
 return c;};

const me=page({code:CODE,create:'1',mode:'five',map:'ascent',public:'0'});beat=me;
await wait(()=>!!(me.room&&me.room.pl&&me.room.pl.length>0),8000,()=>'seat');
me.send({t:'start'});
await wait(()=>!!me.start,30000,'start');
const S=cluster.room(CODE).sim;
assert.equal(S.mode,'five','a 5v5 simulation');
await wait(()=>S.phase==='game',20000,'game');
assert.equal(S.roundHist.length,0,'no round played yet');
const self=S.units.find(u=>u.human&&u.name==='StatsQA');
assert(self,'the page seat is a unit of the simulation');

// One real round: a teammate's hit, then the seat's damage and the kill, then a real buy for the economy column.
const playRound=(r)=>{
 const foe=S.units.find(u=>u.team!==self.team&&u.alive),mate=S.units.find(u=>u.team===self.team&&u!==self&&u.alive);
 assert(foe&&mate,'round '+r+': an enemy and a teammate to shoot');
 const eye=[self.x,self.y+1.6,self.z],d=[0,0,-1],p=gunOf(self);
 S.applyHit(mate,foe,'body',30,eye,d,2,Infinity,p);   // damaging assist
 S.applyHit(self,foe,'body',40,eye,d,2,Infinity,p);   // damage
 S.applyHit(self,foe,'body',400,eye,d,2,Infinity,p);  // kill (useful damage capped at what was left)
 assert.equal(foe.alive,false,'round '+r+': the enemy dies to the third real hit');
 self.credits=9000;if(S.buy>0)S.command(self,{t:'buy',n:'Vandal'});   // 2900 spent, the real buy path
 S.finishRound(0,'Spike detonated');
};
for(let r=1;r<=13;r++){
 playRound(r);
 await wait(()=>S.round>r||S.phase==='post',20000,'round '+(r+1));
}
await wait(()=>!!me.end,20000,'end frame');

// ---- the payload ----
const sum=me.end.sum;
assert(sum,'the end frame carries the match report');
assert.deepEqual(Object.keys(sum).sort(),['mvp','pl','rd','rt','tm','tw'],'report keys');
assert.equal(me.snap&&'sum'in me.snap,false,'normal snapshots carry no report (in-match wire unchanged)');
assert.equal(sum.rt,13,'rounds played');
assert.equal(sum.rd.length,13,'one round-winner entry per round');
assert(sum.rd.every(w=>w===0),'team 0 won all 13 rounds');
assert.equal(sum.tw,0,'the winning team is reported');
assert.equal(sum.pl.length,10,'one row per player');
const rows=new Map(sum.pl.map(p=>[p.i,p]));
for(const u of S.units){
 const p=rows.get(u.id);
 assert(p,'a row for '+u.name);
 assert.deepEqual(Object.keys(p).sort(),['a','acs','ag','cs','d','dm','ec','fb','i','k','n','tm'],'row keys');
 assert.equal(p.n,u.name);assert.equal(p.ag,u.agent);assert.equal(p.tm,u.team);
 assert.equal(p.k,u.kills,'kills: '+u.name);assert.equal(p.d,u.deaths,'deaths: '+u.name);assert.equal(p.a,u.ast,'assists: '+u.name);
 assert.equal(p.fb,u.fb,'first bloods: '+u.name);assert.equal(p.cs,Math.round(u.cs),'combat score: '+u.name);
 assert.equal(p.acs,Math.round(u.cs/13),'ACS = combat score / rounds: '+u.name);
 assert.equal(p.dm,Math.round(u.dmg/13),'average damage per round: '+u.name);
 assert.equal(p.ec,u.spent>0?Math.round(u.dmg*1000/u.spent):0,'econ rating: '+u.name);
}
// the seat really played: 13 kills, a teammate's assist each round, a first blood each round, real damage and buys
assert.equal(rows.get(self.id).k,13,'the page seat killed once per round');
assert.equal(rows.get(self.id).fb,13,'each round\'s first kill is its first blood');
assert(rows.get(self.id).dm>0,'average damage from real hits');
assert(self.spent>0,'credits spent by the real buy path');
const mate=S.units.find(u=>u!==self&&u.team===self.team);
assert(rows.get(mate.id).a>=13,'the teammate who damaged the victim gets the assist');
// MVP = the highest combat score across all ten (tie: more kills), and one per team
const byCs=l=>l.slice().sort((a,b)=>b.cs-a.cs||b.k-a.k)[0].i;
assert.equal(sum.mvp,byCs(sum.pl),'match MVP is the top combat score');
assert.equal(sum.tm[0],byCs(sum.pl.filter(p=>p.tm===0)),'team 0 MVP');
assert.equal(sum.tm[1],byCs(sum.pl.filter(p=>p.tm===1)),'team 1 MVP');
assert.equal(sum.mvp,self.id,'the seat with 13 kills tops the board');
// plain JSON, and the old end-frame fields the page still reads
assert.deepEqual(JSON.parse(JSON.stringify(sum)),sum,'the report is JSON-clean');
assert(me.end.k&&typeof me.end.k==='object','the end frame still carries the K/D maps the page reads');
note(`end frame: rt ${sum.rt}, tw ${sum.tw}, mvp ${sum.mvp}, rd ${sum.rd.join('')} · ${sum.pl.length} rows`);
note('seat: '+JSON.stringify(rows.get(self.id)));
note('mate: '+JSON.stringify(rows.get(mate.id)));
console.log('Match summary: '+out.join('\n  '));
process.exit(0);
