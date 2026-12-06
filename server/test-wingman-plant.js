// Gekko's Wingman and the Spike (wiki Wingman): plant on an attacker's aim at a site, defuse on a defender's aim at the Spike,
// 60 HP shootable body, Spike drops where a killed Wingman falls. Run: node test-wingman-plant.js
import assert from 'node:assert/strict';
import {SpikeSimulation} from './src/spike.js';
import {cast18,A18} from './src/agents18.js';
import {nearestDevice,damageDevice} from './src/devices.js';
const W={map:{attacker:[0,0,20],defender:[0,0,-30],sites:{A:[0,0,0]}},nav:{nodes:[[0,0,20],[0,0,0]],adj:[[1],[0]]},playable:[0,1],allowed:new Set([0,1]),near:(x,z)=>z<10?1:0,ground:()=>0,blocked:()=>false,ray:()=>Infinity};
const mk=()=>{const s=new SpikeSimulation(W,'five','ascent',()=>.5),g=s.add('g','Gekko'),b=s.add('b'),d=s.add('d');s.start(false);s.buy=0;return {s,g,b,d};};
const step=(s,n)=>{for(let i=0;i<n;i++)s.step(.05);};
const aimAt=(u,x,z)=>{const dx=x-u.x,dz=z-u.z,l=Math.hypot(dx,dz);return [[u.x,u.y+1.6,u.z],[dx/l,0,dz/l]];};
const place=(s,g,x,z)=>{Object.assign(g,{x,y:0,z,look:Math.atan2(-(0-x),-(0-z))});s.spike.carrier=g.id;};
assert.equal(A18.wing.hp,60);assert.equal(A18.wing.plant,4);assert.equal(A18.wing.defuse,7);

// attacker side: Gekko is the spike carrier (first attacker)
{const {s,g}=mk();assert.equal(g.team,s.atk);assert.equal(s.spike.carrier,g.id,'Gekko carries the Spike');
 place(s,g,0,16);g.ability.q=1;
 // aiming away from every site: Wingman does not plant, the Spike stays
 let [o,d]=aimAt(g,0,40);assert.equal(cast18(s,g,{k:'q'},o,d),true);assert.equal(s.spike.st,'carry','no site aimed: no plant errand');assert.ok(!s.effects.some(e=>e.spk));
 g.ability.q=1;[o,d]=aimAt(g,0,0);assert.equal(cast18(s,g,{k:'q'},o,d),true);
 const e=s.effects.find(e=>e.spk==='plant');assert.ok(e,'plant errand spawned');assert.equal(s.spike.st,'drop');assert.equal(s.spike.wing,e.id);
 // the Spike rides the Wingman and cannot be picked up (not even by Gekko standing on it)
 step(s,20);assert.equal(s.spike.st,'drop');assert.ok(Math.abs(s.spike.z-e.p[2])<.01,'Spike follows the Wingman');assert.ok(s.spike.z<g.z,'Wingman is running to the site');
 // 6.3 m/s: ~16 m takes ~2.5 s, then the 4 s plant
 let t0=s.time;while(s.spike.st==='drop'&&s.time-t0<12)step(s,1);const dur=s.time-t0+1;// +1s of ticks before the loop
 assert.equal(s.spike.st,'plant');assert.equal(s.spike.site,'A');assert.ok(Math.hypot(s.spike.x,s.spike.z)<1,'planted at the site');
 const el=s.time-0;assert.ok(!s.effects.some(e=>e.spk),'errand effect gone after the plant');assert.ok(g.ability.re_q>0,'Wingman returns as a Globule');
 assert.ok(g.credits>=300,'plant bonus paid');}

// plant takes the 4 s: not before
{const {s,g}=mk();place(s,g,0,1);g.ability.q=1;const [o,d]=aimAt(g,0,0.01);cast18(s,g,{k:'q'},o,[0,0,-1]);const e=s.effects.find(e=>e.spk);assert.ok(e);
 step(s,5);assert.equal(s.spike.st,'drop','after 0.25 s still planting');step(s,55);assert.equal(s.spike.st,'drop','3 s: still planting');step(s,30);assert.equal(s.spike.st,'plant','planted after the 4 s');}

// an enemy shoots the Wingman mid-plant: errand cancels, the Spike drops where he stood and anyone attacking can pick it up
{const {s,g,b}=mk();place(s,g,0,3);g.ability.q=1;const [o,d]=aimAt(g,0,0);cast18(s,g,{k:'q'},o,d);const e=s.effects.find(e=>e.spk);step(s,50);assert.equal(s.spike.st,'drop');assert.ok(e.pt>0,'mid-plant');
 const foe=s.units.find(u=>u.team!==s.atk);const p=[e.p[0],e.p[1]-.5,e.p[2]+8];const h=nearestDevice(s,p,[0,0,-1],20,foe);assert.ok(h&&h.effect===e,'the Wingman is a shootable body');
 assert.equal(nearestDevice(s,p,[0,0,-1],20,g),null,'own team cannot shoot it');
 assert.equal(damageDevice(s,e,40),false);assert.equal(e.hp,20);assert.equal(damageDevice(s,e,40),true,'60 HP: two body shots');
 const lx=s.spike.x,lz=s.spike.z;step(s,1);assert.ok(!s.effects.some(x=>x.spk));assert.equal(s.spike.st,'drop');assert.equal(s.spike.wing,0,'no longer carried by the Wingman');assert.equal(s.spike.x,lx);assert.equal(s.spike.z,lz,'Spike stays where the Wingman fell');
 assert.ok(g.ability.re_q>0);
 // Gekko walks over it and picks it up again
 Object.assign(g,{x:lx,z:lz,y:0});step(s,2);assert.equal(s.spike.st,'carry');assert.equal(s.spike.carrier,g.id,'Gekko picks the Spike up');}

// defender side: Gekko on defence defuses by aiming at the planted Spike (7 s, half 3.5 s)
{const {s,g,b,d}=mk();
 // make a defender Gekko: put Gekko on the other team by swapping sides
 const dg=s.units.find(u=>u.team!==s.atk);dg.agent='Gekko';dg.ability.q=1;
 // plant by the attacker's own carrier
 const a=s.units.find(u=>u.team===s.atk);Object.assign(a,{x:0,y:0,z:0,input:{interact:true}});s.spike.carrier=a.id;for(let i=0;i<85;i++){a.inputAt=s.time;s.step(.05);}
 assert.equal(s.spike.st,'plant');a.x=0;a.z=18;a.input={};
 const [o,dd]=aimAt(dg,0,0);assert.equal(cast18(s,dg,{k:'q'},o,dd),true);const e=s.effects.find(x=>x.spk==='defuse');assert.ok(e,'defuse errand');
 let n=0;while(s.spike.dt<=0&&n++<400)s.step(.05);assert.ok(Math.abs(s.time-0)>0);
 const dt0=s.spike.dt;step(s,40);assert.ok(Math.abs(s.spike.dt-dt0-2)<.01,'defuse progress at 1 s per second ('+(s.spike.dt-dt0)+')');
 while(s.spike.st==='plant'&&n++<800)s.step(.05);assert.equal(s.spike.st==='plant',false);assert.equal(s.roundScores[1],1,'defenders win on a Wingman defuse');}

// Wingman killed mid-defuse: progress drops to the 3.5 s checkpoint or 0 and the Spike stays planted
{const {s}=mk();const dg=s.units.find(u=>u.team!==s.atk);dg.agent='Gekko';dg.ability.q=1;
 const a=s.units.find(u=>u.team===s.atk);Object.assign(a,{x:0,y:0,z:0,input:{interact:true}});s.spike.carrier=a.id;for(let i=0;i<85;i++){a.inputAt=s.time;s.step(.05);}a.x=0;a.z=18;a.input={};
 const [o,dd]=aimAt(dg,0,0);cast18(s,dg,{k:'q'},o,dd);const e=s.effects.find(x=>x.spk);let n=0;while(!(s.spike.dt>1)&&n++<600)s.step(.05);assert.ok(s.spike.dt>1);
 damageDevice(s,e,60);step(s,2);assert.equal(s.spike.st,'plant');assert.equal(s.spike.dt,0,'under 3.5 s: back to 0');assert.equal(s.spike.defuser,null);}

// existing behaviour kept: with an enemy in reach and no aim at a site / Spike, Wingman is the concuss seeker
{const {s,g,b}=mk();place(s,g,0,40);b.x=20;b.z=40;b.y=0;g.ability.q=1;const [o,dd]=aimAt(g,20,40);assert.equal(cast18(s,g,{k:'q'},o,dd),true);const e=s.effects.find(x=>x.kind==='seeker');assert.ok(e&&e.wing&&!e.spk,'concuss seeker');assert.equal(s.spike.st,'carry','Spike stays with Gekko');}
console.log('test-wingman-plant: ok');
