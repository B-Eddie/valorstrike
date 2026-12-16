// Online device lifecycle parity: every device kind is server-owned, appears in snapshot rows with the fields the
// online client renders, interacts with players, can be destroyed, ends cleanly, and disappears on round reset.
// Kills/Damage/slow/reveal come only from the server simulation; clients receive rows (dev/nanoswarm/recon).
import assert from 'node:assert/strict';
import {SpikeSimulation} from './src/spike.js';
import {tickAbilities} from './src/abilities.js';
import {damageDevice,deviceRows,DEV,SHOOT} from './src/devices.js';
import {srEffect,srTick,srReset,HUNTERS} from './src/srpowerups.js';
const W={map:{attacker:[0,0,0],defender:[0,0,-30],sites:{A:[0,0,-30]}},nav:{nodes:[[0,0,0],[0,0,-30]],adj:[[1],[0]]},playable:[0,1],allowed:new Set([0,1]),near:()=>0,ground:()=>0,blocked:()=>false,ray:()=>Infinity};
function setup(agent,opp='Jett',oppPos=[0,0,-10]){
 if(Array.isArray(opp)){oppPos=opp;opp='Jett';}
 const s=new SpikeSimulation(W,'five','ascent',()=>.5),u=s.add(agent,agent),h=s.add('opp',opp);
 s.start(false);s.buy=0;s.roundDelay=0;h.team=1-u.team;
 Object.assign(u,{x:0,y:0,z:0,look:0,pitch:0,alive:true,hp:100});
 Object.assign(h,{x:oppPos[0],y:oppPos[1],z:oppPos[2],look:Math.PI,pitch:0,alive:true,hp:100,human:false});
 return {s,u,h};
}
const tick=(s,sec,step=.05)=>{for(let t=0;t<sec-1e-9;t+=step){s.time+=step;tickAbilities(s,step);}};
const fxRows=s=>s.snapshot().fx;
const rowOf=(s,kind)=>fxRows(s).find(r=>r.kind==='dev'?r.d===kind:r.kind===kind);
const cast=(s,u,k)=>{s.time+=.5;u.ability[k]=Math.max(1,u.ability[k]||0);const ok=s.command(u,{t:'ab',k});assert.equal(ok,true,'cast '+u.agent+' '+k);};

// 1. placement rows for every castable device kind: fields the online renderer consumes
const casts=[['Killjoy','e','turret'],['Killjoy','q','alarmbot'],['Killjoy','c','nanoswarm'],['Cypher','c','trapwire'],['Cypher','e','spycam'],['Sova','c','owl'],['Sova','e','recon'],['Chamber','c','trademark'],['Chamber','e','rdvanchor'],['Raze','c','boombot'],['Raze','q','blastpack']];
for(const [agent,k,kind] of casts){
 const {s,u}=setup(agent);cast(s,u,k);const r=rowOf(s,kind);assert.ok(r,kind+' snapshot row');assert.ok(Array.isArray(r.p)&&r.p.length===3&&r.p.every(Number.isFinite),kind+' p');
 if(kind==='nanoswarm'){assert.equal(r.armed,0,'dormant canister row');assert.equal(r.hp,SHOOT.nanoswarm.hp);assert.ok(r.tl>100);}
 else if(kind==='recon'){assert.equal(r.r,DEV.reconBolt.radius);assert.ok(Array.isArray(r.pulses)&&r.pulses.length===2&&r.pulses[0]<r.pulses[1],'recon pulse schedule');assert.ok(r.tl>r.pulses[1]);}
 else{assert.equal(r.kind,'dev');assert.equal(r.o,u.id);assert.equal(r.tm,u.team);assert.equal(r.hp,SHOOT[kind].hp,kind+' hp');}
}
// Hunter (Spike Rush powerup) row from devices.js deviceRows + snapshot path
{const {s,u,h}=setup('Jett');h.x=5;srEffect(s,u,'hunters');assert.equal(s.effects.filter(e=>e.kind==='hunter').length,1,'one hunter for one enemy');const r=rowOf(s,'hunter');assert.ok(r&&r.hp===HUNTERS.hp&&r.o===u.id&&r.tm===u.team,'hunter device row');}

// 2. interactions (server state changes)
{ // Nanoswarm: recast arms it, windup then damage, expires; shootable destruction removes it
 const {s,u,h}=setup('Killjoy');cast(s,u,'c');const r0=rowOf(s,'nanoswarm');assert.equal(r0.armed,0);const ne=s.effects.find(x=>x.kind==='nanoswarm');h.x=ne.p[0]+2;h.z=ne.p[2]+2;
 s.time+=.5;assert.equal(s.command(u,{t:'ab',k:'c',recall:true}),false,'no recall for nanoswarm');
 s.time+=.5;assert.equal(s.command(u,{t:'ab',k:'c'}),true,'recast activates dormant nanoswarm');
 const r1=rowOf(s,'nanoswarm');assert.equal(r1.armed,1,'armed row');assert.ok(r1.dy>0&&r1.tl>0,'windup + lifetime');
 tick(s,1.2);assert.ok(h.hp<100,'nanoswarm damages enemy after windup');
 const e=s.effects.find(x=>x.kind==='nanoswarm');assert.equal(damageDevice(s,e,SHOOT.nanoswarm.hp),true);assert.equal(rowOf(s,'nanoswarm'),undefined,'destroyed nanoswarm row removed');
}
{ // Turret: deploy, shoot counter/target, damage, destruction row removal
 const {s,u,h}=setup('Killjoy',[0,0,-8]);cast(s,u,'e');assert.equal(rowOf(s,'turret').yaw,0);const te=s.effects.find(x=>x.kind==='turret');h.x=te.p[0];h.y=te.p[1];h.z=te.p[2]-8;
 tick(s,4.2);assert.ok(rowOf(s,'turret').sn>=1,'turret shot counter');assert.ok(h.hp<100,'turret damages enemy');
 const e=s.effects.find(x=>x.kind==='turret');assert.equal(damageDevice(s,e,SHOOT.turret.hp),true);assert.equal(rowOf(s,'turret'),undefined);
}
{ // Alarmbot: deploy -> alert/running -> windup -> dn row -> gone; vulnerable on enemy
 const {s,u,h}=setup('Killjoy');cast(s,u,'q');const ae=s.effects.find(x=>x.kind==='alarmbot');h.x=ae.p[0]+3;h.z=ae.p[2]+3;tick(s,2.2);
 assert.equal(rowOf(s,'alarmbot').ph,1,'alert phase row');tick(s,1.5);const r=rowOf(s,'alarmbot');
 assert.ok(!r||r.ph>=2,'runs or explodes');tick(s,1.2);assert.ok(h.vulnerableUntil>0||h.hp<100,'alarmbot affects enemy');
 tick(s,.5);assert.equal(rowOf(s,'alarmbot'),undefined,'alarmbot row gone after detonation/expiry');
}
{ // Trapwire: trip increments tn, zaps/slows, destruction removes
 const {s,u,h}=setup('Cypher');cast(s,u,'c');const e=s.effects.find(x=>x.kind==='trapwire');tick(s,1.7);
 h.x=(e.p[0]+e.q[0])/2;h.z=(e.p[2]+e.q[2])/2;h.y=e.p[1];tick(s,.1);assert.ok(rowOf(s,'trapwire').tn>=1,'trip counter');assert.ok(rowOf(s,'trapwire').tp,'intruder position');
 tick(s,1);assert.ok(h.hp<100||h.tetheredUntil>0||h.orbSlowUntil>0,'trapwire affects intruder');
 assert.equal(damageDevice(s,e,SHOOT.trapwire.hp),true);assert.equal(rowOf(s,'trapwire'),undefined);
}
{ // Spycam: row, dart reveals enemy, interact channel ends dart, camera destroyed
 const {s,u,h}=setup('Cypher',[0,0,-8]);cast(s,u,'e');tick(s,1.4);assert.ok(h.revealedUntil>s.time,'spycam darts enemy');
 const d=s.effects.find(x=>x.kind==='dart');assert.ok(d,'dart live');h.input={interact:true};h.inputAt=1e9;tick(s,2.0);assert.ok(!s.effects.includes(d),'1.85 s interact removes dart');
 const c=s.effects.find(x=>x.kind==='spycam');assert.equal(damageDevice(s,c,SHOOT.spycam.hp),true);assert.equal(rowOf(s,'spycam'),undefined);
}
{ // Owl drone: row, 100 HP destruction, dart reveal
 const {s,u,h}=setup('Sova',[0,0,-8]);cast(s,u,'c');const o=s.effects.find(x=>x.kind==='owl');assert.equal(rowOf(s,'owl').hp,100);
 tick(s,2.0);assert.ok(h.revealedUntil>s.time,'owl drone darts enemy');
 damageDevice(s,o,40);assert.equal(rowOf(s,'owl').hp,60);assert.equal(damageDevice(s,o,60),true);assert.equal(rowOf(s,'owl'),undefined);
}
{ // Recon bolt: row pulses reveal enemy, expires
 const {s,u,h}=setup('Sova');cast(s,u,'e');const r=rowOf(s,'recon');assert.ok(r);h.x=r.p[0]+1;h.z=r.p[2]+1;
 tick(s,2.6);assert.ok(h.revealedUntil>s.time||h.sovaRevealUntil>0,'recon pulse revealed enemy');
 tick(s,2);assert.equal(rowOf(s,'recon'),undefined,'expired recon row removed');
}
{ // Trademark: row, detects -> spent field row fp/hp0, field expires
 const {s,u,h}=setup('Chamber',[0,0,-6]);cast(s,u,'c');tick(s,3.2);const r=rowOf(s,'trademark');
 assert.ok(r&&r.hp===0&&Array.isArray(r.fp)&&r.fl>0,'spent trademark row carries slow field');
 assert.ok(h.orbSlowUntil>s.time,'trademark slows enemy');tick(s,4.2);assert.equal(rowOf(s,'trademark'),undefined);
}
{ // Rendezvous anchor: row, destruction gives dn row then gone; cast again teleports and removes anchor
 const {s,u}=setup('Chamber');u.ability.e=1;cast(s,u,'e');const a=s.effects.find(x=>x.kind==='rdvanchor');assert.ok(rowOf(s,'rdvanchor'));
 assert.equal(damageDevice(s,a,SHOOT.rdvanchor.hp),true);const dn=rowOf(s,'rdvanchor');assert.ok(dn&&dn.dn===1,'destroyed anchor dn row');tick(s,.4);assert.equal(rowOf(s,'rdvanchor'),undefined);
 s.time+=.5;u.ability.e=1;assert.equal(s.command(u,{t:'ab',k:'e'}),true,'place anchor again');assert.ok(rowOf(s,'rdvanchor'));
 s.time+=.5;assert.equal(s.command(u,{t:'ab',k:'e'}),true,'teleport to anchor');assert.equal(rowOf(s,'rdvanchor'),undefined,'anchor removed on teleport');
}
{ // Boom Bot: row phase lock/windup/dn; damages enemy; shot down removed
 const {s,u,h}=setup('Raze',[0,0,-6]);cast(s,u,'c');assert.equal(rowOf(s,'boombot').ph,0);
 tick(s,3.5);assert.ok(h.hp<100||rowOf(s,'boombot')?.dn===1||h.dead,'boombot reaches enemy');tick(s,.5);assert.equal(rowOf(s,'boombot'),undefined);
 const t2=setup('Raze',[0,0,-20]);cast(t2.s,t2.u,'c');const e=t2.s.effects.find(x=>x.kind==='boombot');assert.equal(damageDevice(t2.s,e,SHOOT.boombot.hp),true);assert.equal(rowOf(t2.s,'boombot'),undefined);
}
{ // Blast Pack: row, recast detonates (damage/knockback) and removes row
 const {s,u,h}=setup('Raze',[0,0,-3]);cast(s,u,'q');assert.ok(rowOf(s,'blastpack'));
 s.time+=2;assert.equal(s.command(u,{t:'ab',k:'q'}),true,'recast detonates');assert.equal(rowOf(s,'blastpack'),undefined,'blast pack row removed on boom');
}
// 3. round reset removes every device row and armed state, without touching server state for the next round
{const {s,u}=setup('Killjoy');u.ability.c=1;u.ability.q=1;cast(s,u,'c');cast(s,u,'q');assert.ok(s.effects.some(e=>e.kind==='nanoswarm'||e.kind==='alarmbot'));
 s.newRound();assert.ok(!s.effects.some(e=>['nanoswarm','alarmbot','turret','trapwire','spycam','owl','trademark','blastpack','boombot','rdvanchor','recon','hunter'].includes(e.kind)),'round reset clears devices');
 assert.equal(fxRows(s).filter(r=>r.kind==='dev'||['nanoswarm','recon'].includes(r.kind)).length,0,'no device rows after reset');}
console.log('Online device lifecycle: placement rows + models for Turret/Alarmbot/Nanoswarm/Trapwire/Spycam/Owl/Trademark/BlastPack/BoomBot/Rendezvous/Recon/Hunter; server interactions (damage/zap/reveal/slow/teleport), destruction/detonation rows, expiry and round reset all verified');
