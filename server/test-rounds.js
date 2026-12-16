// Online Retake 3v3, Rifle 2v2 and Operator Duel 1v1: server round simulations on the Skirmish engine.
// Bots fill empty seats on the server, round goals and weapon pools match the offline modes, no abilities, no client results.
import assert from 'node:assert/strict';
import {createSim,ALL_MODES,ROUND_MODES,ROUND_RULES} from './src/modes.js';
import {RoundSimulation} from './src/rounds.js';
for(const m of ['retake','rifle','duel']){assert(ALL_MODES.includes(m));assert(ROUND_MODES.includes(m));}
const nodes=[[0,0,0],[0,0,-8],[0,0,-16],[0,0,-24],[0,0,-32],[0,0,-40]];
const W={map:{attacker:[0,0,0],defender:[0,0,-40],sites:{A:[0,0,-20]},callouts:[]},nav:{nodes,adj:nodes.map((_,i)=>nodes.map((_,j)=>j).filter(j=>j!==i))},playable:nodes.map((_,i)=>i),allowed:new Set(nodes.map((_,i)=>i)),near:(x,z)=>0,ground:()=>0,blocked:()=>false,ray:()=>Infinity};
function mk(mode,humans=1){const s=createSim(W,mode,'ascent',()=>.5);assert(s instanceof RoundSimulation);assert.equal(s.gm,mode);assert.equal(s.mode,'skm');assert.equal(s.roundWin,ROUND_RULES[mode].win);for(let i=0;i<humans;i++)s.add('P'+(i+1),'Jett',true,i%2);s.start(true);return s;}
for(const [mode,teams,win] of [['retake',3,4],['rifle',2,5],['duel',1,5]]){
 const s=mk(mode);const c=[0,1].map(t=>s.units.filter(u=>u.team===t));
 assert.equal(c[0].length,teams,mode+' team 0 filled');assert.equal(c[1].length,teams,mode+' team 1 filled');
 assert(s.units.some(u=>!u.human),mode+' fills empty seats with server bots');
 assert.equal(s.units.filter(u=>u.human).length,1,mode+' starts with the one seated human');
 assert.equal(s.skm.ph,'buy',mode+' starts in the server buy phase');
 if(mode==='duel'){assert(s.units.every(u=>u.weapon==='Operator'),'duel hands out the Operator');assert.deepEqual(s.units[0].kit,{pri:'Operator',sec:'Knife'});}
 if(mode==='rifle'){assert(s.units.every(u=>u.kit.pri==='Vandal'||u.kit.pri==='Phantom'));}
 const h=s.units.find(u=>u.human);
 // Weapon pool is server-enforced.
 if(mode==='retake')assert.equal(s.command(h,{t:'equip',w:'Odin'}),true,'retake keeps the free multi-gun loadout');
 else assert.equal(s.command(h,{t:'equip',w:'Odin'}),false,mode+' rejects guns outside its pool');
 s.skm.ph='live';s.skm.t=0;
 // Server round wins: eliminate the other team; first to the mode's round goal ends the match.
 for(let r=1;r<=win;r++){
  s.skm.ph='live';s.skm.t=0;
  for(const u of s.units)if(u.team===1)u.alive=false;
  s.step(.05);
  assert(s.skm.sc[0]>=r,mode+' server credited round '+r+' (score '+s.skm.sc+')');
  if(r<win){assert.equal(s.phase,'game');s.skm.t=0;s.step(.05);}
 }
 assert.equal(s.phase,'post',mode+' ends at first to '+win);assert.equal(s.skm.sc[0],win);assert.equal(s.snapshot().skm.win,win);
}
// Two humans in Rifle: one per team, bots only fill the remaining seats.
const r2=mk('rifle',2);assert.equal(r2.units.filter(u=>u.human).length,2);assert.equal(r2.units.length,4);
const teams=r2.units.filter(u=>u.human).map(u=>u.team).sort();assert.deepEqual(teams,[0,1],'humans split across teams');
// Full lobby refuses an extra human; bots never replace seated humans.
const full=mk('duel',2);assert.equal(full.units.length,2);assert(full.units.every(u=>u.human));assert.throws(()=>full.add('P3','Jett',true),/full/);
// Worker exposes the modes, starts them directly and reports them as round modes.
import fs from 'node:fs';const src=fs.readFileSync(new URL('./src/worker.js',import.meta.url),'utf8');
assert(src.includes("MODES=['dm','tdm','esc','skm','surf','aim','range','retake','rifle','duel']"));
assert(src.includes("ROUND_MODES.includes(this.gm())"));
assert(src.includes('solo:this.sim.maxHumans===1'));
console.log('Round modes: Retake 3v3 first to 4, Rifle 2v2 first to 5 (Vandal/Phantom), Operator Duel 1v1 first to 5; server bots fill seats, server round wins, weapon pools enforced');
