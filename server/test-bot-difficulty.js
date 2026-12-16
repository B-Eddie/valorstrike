// Bot difficulty (easy / normal / hard): server profile scaling + room option plumbing. Easy is practice only;
// normal / hard count for progression and ranked (difficulty.js countsForProgression).
import assert from 'node:assert/strict';
import {createSim} from './src/modes.js';
import {DIFF_NAMES,DIFFS,normDiff,diffOf,countsForProgression} from './src/difficulty.js';
import {persona,engage} from './src/bots.js';
assert.deepEqual(DIFF_NAMES,['easy','normal','hard']);
assert.equal(normDiff('bogus'),'normal');assert.equal(normDiff('easy'),'easy');assert.equal(normDiff('hard'),'hard');
assert.deepEqual(DIFFS.normal,{react:1,aim:1,dmg:1,speed:1});
assert(DIFFS.easy.react>1&&DIFFS.hard.react<1,'reaction scales: easy slower, hard faster');
assert(DIFFS.easy.aim>1&&DIFFS.hard.aim<1,'aim error scales: easy wider, hard tighter');
assert(DIFFS.easy.dmg<1&&DIFFS.hard.dmg>1,'damage scales: easy lower, hard higher');
assert.equal(countsForProgression('easy'),false);assert.equal(countsForProgression('normal'),true);assert.equal(countsForProgression('hard'),true);
const nodes=[[0,0,0],[0,0,-10],[0,0,-40]];
const W={map:{attacker:[0,0,0],defender:[0,0,-40],sites:{A:[0,0,0]},callouts:[]},nav:{nodes,adj:[[1],[0,2],[1]]},playable:[0,1,2],allowed:new Set([0,1,2]),near:(x,z)=>z<-25?2:z<-5?1:0,ground:()=>0,blocked:()=>false,ray:()=>Infinity};
function sim(diff){const s=createSim(W,'dm','ascent',()=>.5);s.diff=diff;const h=s.add('p','Jett',true),b=s.add('b','Omen',false);s.start(false);return {s,h,b};}
const easy=sim('easy'),normal=sim('normal'),hard=sim('hard');
const pe=persona(easy.s,easy.b),pn=persona(normal.s,normal.b),ph=persona(hard.s,hard.b);
assert(pe.aim>pn.aim&&pn.aim>ph.aim,'server bot aim error: easy > normal > hard');
assert(pe.react>pn.react&&pn.react>ph.react,'server bot reaction mean: easy > normal > hard');
engage(easy.s,easy.b,pe,{pre:true,dist:15});engage(normal.s,normal.b,pn,{pre:true,dist:15});engage(hard.s,hard.b,ph,{pre:true,dist:15});
assert(easy.b.reactNow>normal.b.reactNow&&normal.b.reactNow>hard.b.reactNow,'engage reaction: easy > normal > hard ('+[easy.b.reactNow,normal.b.reactNow,hard.b.reactNow].map(n=>n.toFixed(3))+')');
// bot gun damage: easy 0.6x, normal 1x, hard 1.3x (human victim, 20 raw body damage)
function dmg(s,diff){const t=s.add('t','Sage',true);t.hp=100;t.armor=50;t.team=1-diff;const b=s.units.find(u=>!u.human);const before=t.hp+t.armor;s.applyHit(b,t,'body',20,[0,1,0],[0,0,-1],5,false,{});return before-(t.hp+t.armor);}
const de=dmg(sim('easy').s,'easy'),dn=dmg(sim('normal').s,'normal'),dh=dmg(sim('hard').s,'hard');
assert(de<dn&&dn<dh,'bot damage: easy < normal < hard ('+[de,dn,dh]+')');
// worker source exposes diff in room / start / mode changes
import fs from 'node:fs';const src=fs.readFileSync(new URL('./src/worker.js',import.meta.url),'utf8');
assert(src.includes("this.diff=normDiff(u.searchParams.get('diff'))"),'worker reads room diff');
assert(src.includes("m.t==='diff'")&&src.includes('Only the party leader can change difficulty'),'worker handles host diff change');
assert(src.includes("mode:this.gm(),map:this.sim.map,diff:this.diff"),'room advertises diff');
assert(src.includes('win:this.sim.roundWin??this.sim.maxKills,diff:this.diff'),'start carries diff');
console.log('Bot difficulty: easy / normal / hard scale reaction, aim, damage and speed; normal / hard count for progression, easy practice only; worker reads, advertises and updates the room diff');
