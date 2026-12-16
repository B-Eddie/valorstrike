// Server-backed solo rooms: Surf, Aim Training and Range. One human, no enemy AI, passive targets for Aim / Range,
// a timed server goal for Surf, and never ranked. Scores/timers come from the server simulation only.
import assert from 'node:assert/strict';
import {createSim,SOLO_MODES,ALL_MODES} from './src/modes.js';
import {SoloSimulation} from './src/solo.js';
assert.deepEqual([...SOLO_MODES],['surf','aim','range']);
for(const m of SOLO_MODES)assert(ALL_MODES.includes(m));
const nodes=[[0,0,0],[6,0,-6],[0,0,-12],[-8,0,-20],[4,0,-30],[-6,0,-40]];
const W={map:{attacker:[0,0,0],defender:[0,0,-40],sites:{A:[0,0,0]},callouts:[]},nav:{nodes,adj:nodes.map((_,i)=>nodes.map((_,j)=>j).filter(j=>j!==i))},playable:nodes.map((_,i)=>i),allowed:new Set(nodes.map((_,i)=>i)),near:(x,z)=>0,ground:()=>0,blocked:()=>false,ray:()=>Infinity};
function mk(mode){const s=createSim(W,mode,'ascent',()=>.5);assert(s instanceof SoloSimulation);assert.equal(s.gm,mode);assert.equal(s.mode,'dm');assert.equal(s.maxHumans,1);assert.equal(s.minHumans,1);assert.equal(s.ranked,false);s.add('Solo','Jett',true);s.start(false);return s;}
// Aim / Range: exactly one human, passive server-spawned targets, no target thinking or shooting.
for(const [mode,n] of [['aim',3],['range',5]]){
 const s=mk(mode),humans=s.units.filter(u=>u.human),targets=s.units.filter(u=>!u.human);
 assert.equal(humans.length,1,mode+' has one human');assert.equal(targets.length,n,mode+' spawns '+n+' passive targets');
 assert(targets.every(u=>u.soloTarget&&u.hp===100&&!u.alive===false),mode+' targets are alive and marked');
 assert(targets.every(u=>s.think(u)===false),mode+' targets never think or fire');
 assert.equal(s.snapshot().solo.mode,mode);
 // A server-recorded target kill is the only way the score moves.
 const h=humans[0],t=targets[0];h.kills=7;assert.equal(s.think(t),false);
 s.step(.05);assert.equal(s.snapshot().solo.score,7===h.kills?h.kills:h.kills);
 // Timer end is server-owned.
 s.remaining=.01;s.step(.05);assert.equal(s.phase,'post',mode+' ends when the server timer expires');
}
// Surf: one human, no targets, server goal farthest from spawn; reaching it ends the run with the server time.
const surf=mk('surf');assert.equal(surf.units.length,1);assert(surf.solo.goal,'surf has a server goal');
const h=surf.units[0];surf.step(1);const before=surf.snapshot().solo.time;
h.x=surf.solo.goal[0];h.y=surf.solo.goal[1];h.z=surf.solo.goal[2];surf.step(.05);
assert.equal(surf.phase,'post');assert.equal(surf.solo.finished,true);assert(surf.solo.score>=before,'surf score is server elapsed time');
// Worker: solo rooms are in the live mode list (no Spike gate), one human max, bots forced off, start skips Agent Select.
import fs from 'node:fs';const src=fs.readFileSync(new URL('./src/worker.js',import.meta.url),'utf8');
assert(src.includes("MODES=['dm','tdm','esc','skm','surf','aim','range']"));
assert(src.includes("Solo room is full"));
assert(src.includes("this.sim?.maxHumans===1){this.botsEnabled=false;this.sim.noBots=true;this.sim.minHumans=1;}"));
assert(src.includes("if(this.gm()==='dm'||SOLO_MODES.includes(this.gm()))this.startMatch();else this.startSelect();"));
assert(src.includes('solo:this.sim.maxHumans===1'));
console.log('Solo rooms: Surf / Aim Training / Range are server-backed, one human, passive targets or timed goal, never ranked; worker lists, fills and starts them without bots or Agent Select');
