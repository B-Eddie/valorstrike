// Bots shoot Gekko's Wingman on a Spike errand (60 HP shootable body, devices.js skind 'wingman'): a defender that can see it
// within 20 m shoots it down like a Turret / Boom Bot; never through a wall, never its own team's, never out of range.
// Run: node test-bot-wingman.js
import assert from 'node:assert/strict';
import {SpikeSimulation} from './src/spike.js';
import {cast18} from './src/agents18.js';
import {skind,deviceHp} from './src/devices.js';
import BotBrain from '../vendor/bot-brain.cjs';
let wall=false;
const W={map:{attacker:[0,0,20],defender:[0,0,-30],sites:{A:[0,0,0]}},nav:{nodes:[[0,0,20],[0,0,0]],adj:[[1],[0]]},playable:[0,1],allowed:new Set([0,1]),near:(x,z)=>z<10?1:0,ground:()=>0,blocked:()=>false,ray:()=>wall?3:Infinity};
const mk=()=>{wall=false;const s=new SpikeSimulation(W,'five','ascent',()=>.5),g=s.add('g','Gekko'),b=s.add('b'),d=s.add('d');s.start(false);s.buy=0;s.roundDelay=0;b.human=false;d.human=false;return {s,g,b,d};};
const step=(s,n)=>{for(let i=0;i<n;i++)s.step(.05);};
const errand=(s,g)=>{Object.assign(g,{x:0,y:0,z:16,look:Math.atan2(0,-1)});s.spike.carrier=g.id;g.ability.q=1;cast18(s,g,{k:'q'},[g.x,g.y+1.6,g.z],[0,0,-1]);return s.effects.find(e=>e.spk);};
assert.ok(BotBrain.SHOOT_UTIL.wingman,'the brain knows the wingman');
{const {s,g}=mk(),e=errand(s,g);assert.ok(e&&e.spk==='plant');assert.equal(skind(e),'wingman');assert.equal(deviceHp(e),60);
 // a defender bot 12 m from it with a clear line: shoots it (turn, then fire), the 60 HP body dies to real bullets
 const foes=s.units.filter(u=>u.team!==s.atk&&!u.human);assert.ok(foes.length);const f=foes[0];for(const o of s.units)if(o!==f&&o!==g)o.alive=false;
 e.p=[0,1,0];f.x=0;f.z=-12;f.y=0;f.look=Math.atan2(0,1);f.ammo=25;f.fireAt=0;f.mem=null;f.weapon=f.weapon||'Classic';
 let shot=false,kind=null;for(let i=0;i<400&&s.effects.includes(e)&&e.hp>0;i++){e.p=[0,1,0];f.x=0;f.z=-12;f.vx=f.vz=0;/* held on its spot: the wiring under test is the targeting, not its walk */e.until=s.time+10;s.spike.wing=e.id;step(s,1);if(f.utilShot){shot=true;kind=f.utilShot.kind;}}
 assert.ok(shot&&kind==='wingman','the bot targets the wingman (utilShot.kind '+kind+')');
 assert.ok(!s.effects.includes(e)||e.hp<60,'and hurts it: hp '+e.hp);}
// never its own team's: an attacker bot ignores it
{const {s,g}=mk(),e=errand(s,g);const a=s.units.find(u=>u!==g&&!u.human);a.team=s.atk;e.p=[0,0,-8];Object.assign(a,{x:0,z:-2,y:0,alive:true,ammo:25,fireAt:0,weapon:'Classic'});
 assert.equal(s.shootUtility(a,null),false,'own wingman is not a target');}
// no line of sight (a wall): not shot; out of range (> 20 m): not shot
{const {s,g}=mk(),e=errand(s,g),f=s.units.find(u=>u.team!==s.atk&&!u.human);e.p=[0,1,0];Object.assign(f,{x:0,z:-12,y:0,look:0,ammo:25,fireAt:0,weapon:'Classic'});
 wall=true;assert.equal(s.shootUtility(f,null),false,'a wall in between: no shot (no wallhack)');wall=false;
 f.z=-30;assert.equal(s.shootUtility(f,null),false,'30 m: out of range');f.z=-10;assert.equal(s.shootUtility(f,null),true,'10 m, clear: shoots');assert.equal(f.utilShot.kind,'wingman');}
// a defuse errand wingman (spk 'defuse') is targeted the same way
{const {s,g}=mk(),e=errand(s,g);e.spk='defuse';const f=s.units.find(u=>u.team!==s.atk&&!u.human);e.p=[0,1,0];Object.assign(f,{x:0,z:-10,y:0,look:0,ammo:25,fireAt:0,weapon:'Classic'});assert.equal(s.shootUtility(f,null),true);assert.equal(f.utilShot.kind,'wingman');}
console.log('Bot wingman targeting: defenders in sight (<= 20 m) shoot the Spike errand Wingman down; own team, walls and range respected');
