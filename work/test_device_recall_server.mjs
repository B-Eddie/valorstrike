// Server device recall (abilities.js recallDevice): spent key picks the owner's device up; timed charge returns after 20 / 30 s; Trapwire at once.
import assert from 'node:assert/strict';
import {recallDevice,tickRecall} from '../server/src/abilities.js';
const mk=(agent,A)=>({id:1,agent,alive:true,loading:false,ability:{c:0,q:0,e:0,...A}});
const sim=(u,kinds)=>({time:100,roundDelay:0,units:[u],effects:kinds.map((k,i)=>({id:i+1,kind:k,owner:u.id}))});
{const u=mk('Killjoy',{}),s=sim(u,['turret','alarmbot']);assert.equal(recallDevice(s,u,'e'),true);assert.deepEqual(s.effects.map(e=>e.kind),['alarmbot']);assert.equal(u.ability.e,0);
 s.time=119;tickRecall(s);assert.equal(u.ability.e,0);s.time=120.1;tickRecall(s);assert.equal(u.ability.e,1,'turret charge back after 20 s');
 assert.equal(recallDevice(s,u,'q'),true);assert.equal(s.effects.length,0);assert.equal(recallDevice(s,u,'q'),false,'nothing left to recall');}
{const u=mk('Chamber',{}),s=sim(u,['trademark']);assert.equal(recallDevice(s,u,'c'),true);s.time=129;tickRecall(s);assert.equal(u.ability.c,0);s.time=130.1;tickRecall(s);assert.equal(u.ability.c,1);}
{const u=mk('Cypher',{c:1}),s=sim(u,['trapwire']);assert.equal(recallDevice(s,u,'c'),true);assert.equal(u.ability.c,2,'trapwire returns at once');}
{const u=mk('Killjoy',{e:1}),s=sim(u,['turret']);assert.equal(recallDevice(s,u,'e'),false,'a held charge is not a recall');}
{const u=mk('Jett',{}),s=sim(u,['turret']);assert.equal(recallDevice(s,u,'e'),false);}
console.log('test_device_recall_server: ok');
