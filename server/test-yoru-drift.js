// Dimensional Drift online path: the cast sets driftUntil, the private round state carries the remaining
// seconds for the client presentation (a18DriftSync), REACTIVATE exits early without spending the ult
// again, and Blindside / Fakeout stay locked while drifting (the offline a18Key gate).
import assert from 'node:assert/strict';
import {SpikeSimulation} from './src/spike.js';
import kits from './src/kits.json' with {type:'json'};
const W={map:{attacker:[0,0,0],defender:[0,0,-10],sites:{A:[0,0,0]}},nav:{nodes:[[0,0,0],[0,0,-10]],adj:[[1],[0]]},playable:[0,1],allowed:new Set([0,1]),near:(x,z)=>z<-5?1:0,ground:()=>0,blocked:()=>false,ray:()=>Infinity};
const s=new SpikeSimulation(W),u=s.add('u','Yoru');s.add('v');s.start(false);s.buy=0;
u.ability.ult=kits.Yoru.u;u.ability.c=1;u.ability.q=1;
assert.equal(s.command(u,{t:'ab',k:'x'}),true,'drift cast');
assert.ok(u.driftUntil>s.time,'drifting');assert.equal(u.ability.ult,0,'ult spent');
assert.ok((u.invulnerableUntil||0)>=u.driftUntil,'intangible while drifting');
const left=s.roundState(u).status.drift;assert.ok(left>9&&left<=10,'status.drift carries the remaining seconds, got '+left);
assert.equal(s.roundState(s.units.find(v=>v!==u)).status.drift,0,'only the drifter drifts');
assert.equal(s.command(u,{t:'ab',k:'c'}),false,'Fakeout locked while drifting');
assert.equal(s.command(u,{t:'ab',k:'q'}),false,'Blindside locked while drifting');
assert.equal(s.command(u,{t:'ab',k:'x'}),true,'REACTIVATE exits early');
assert.equal(u.driftUntil,0,'drift over');assert.equal(u.invulnerableUntil,0,'tangible again');
assert.equal(s.roundState(u).status.drift,0,'status.drift cleared for the client DeCloak');
s.time+=1;assert.equal(s.command(u,{t:'ab',k:'x'}),false,'no ult left for a second cast');
console.log('Dimensional Drift online cast / status / early exit / lockout: PASS');
