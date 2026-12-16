// Online sprays: only the eight built-in designs, server-validated position/normal/range/line-of-sight,
// one per Spike round (40 s cooldown in Deathmatch/TDM), broadcast as a compact event row; no uploads.
import assert from 'node:assert/strict';
import {SPRAY_DESIGNS} from './src/simulation.js';
import {SpikeSimulation} from './src/spike.js';
import {DmSimulation} from './src/dm.js';
const W={map:{attacker:[0,0,0],defender:[0,0,-10],sites:{A:[0,0,-10]}},nav:{nodes:[[0,0,0],[0,0,-10]],adj:[[1],[0]]},playable:[0,1],allowed:new Set([0,1]),near:()=>0,ground:()=>0,blocked:()=>false,ray:()=>Infinity};
assert.deepEqual([...SPRAY_DESIGNS],['gg','plane','heart','lotus','spike','crown','comet','volt']);
const s=new SpikeSimulation(W,'five','ascent',()=>.5),u=s.add('u','Jett',true,0);
s.start(false);s.buy=0;s.roundDelay=0;s.time=3;Object.assign(u,{x:0,y:0,z:0,alive:true,hp:100});
const P=[0,1.6,-1],N=[0,0,1];
assert.equal(s.command(u,{t:'spray',d:'gg',p:P,n:N}),true,'valid spray accepted');
let ev=s.snapshot().ev.filter(e=>e[0]==='spr');
assert.equal(ev.length,1,'one spray event broadcast');
assert.deepEqual(ev[0],['spr',u.id,'gg',0,1.6,-1,0,0,1],'compact event row: id, design, point, normal');
assert.equal(s.command(u,{t:'spray',d:'gg',p:P,n:N}),false,'one spray per round');
for(const d of SPRAY_DESIGNS){s.newRound();s.buy=0;s.roundDelay=0;s.time+=1;Object.assign(u,{x:0,y:0,z:0,alive:true,hp:100});assert.equal(s.command(u,{t:'spray',d,p:P,n:N}),true,'design '+d+' accepted');const e=s.snapshot().ev.filter(x=>x[0]==='spr');assert.equal(e.length,1);assert.equal(e[0][2],d);}
// invalid designs / payloads / geometry are refused
for(const d of ['', 'custom', 'data:image/png;base64,AAAA', 'GG', null, 7]) assert.equal(s.command(u,{t:'spray',d,p:P,n:N}),false,'design '+String(d)+' refused');
s.newRound();s.buy=0;s.roundDelay=0;s.time+=1;Object.assign(u,{x:0,y:0,z:0,alive:true,hp:100});
assert.equal(s.command(u,{t:'spray',d:'gg',p:[0,1.6,-6],n:N}),false,'beyond 5.5 m refused');
assert.equal(s.command(u,{t:'spray',d:'gg',p:[0,1.6,-1],n:[0,0,0]}),false,'zero normal refused');
assert.equal(s.command(u,{t:'spray',d:'gg',p:[0,1.6],n:N}),false,'short point refused');
assert.equal(s.command(u,{t:'spray',d:'gg',p:[0,1.6,-1],n:[0,0,1,2]}),false,'long normal refused');
assert.equal(s.command(u,{t:'spray',d:'gg',p:[0,1.6,-1],n:[0,0,1],img:'data:image/png;base64,AAAA'}),true,'extra upload field ignored, only the built-in design is broadcast');
ev=s.snapshot().ev.filter(e=>e[0]==='spr');assert.equal(ev.length,1);assert.equal(ev[0].length,9);assert.equal(ev[0][2],'gg');
u.alive=false;assert.equal(s.command(u,{t:'spray',d:'gg',p:P,n:N}),false,'dead unit refused');u.alive=true;u.loading=true;assert.equal(s.command(u,{t:'spray',d:'gg',p:P,n:N}),false,'loading unit refused');u.loading=false;
// wall occlusion: a wall 0.5 m from the eye blocks a spray 3 m away, but not a point in front of it
const WW={...W,ray:(o,d,max)=>{const t=d[2]<0?(-0.5-o[2])/d[2]:Infinity;return t<=max?t:Infinity;}};
const sw=new SpikeSimulation(WW,'five','ascent',()=>.5),uw=sw.add('uw','Jett',true,0);sw.start(false);sw.buy=0;sw.roundDelay=0;sw.time=3;Object.assign(uw,{x:0,y:0,z:0,alive:true,hp:100});
assert.equal(sw.command(uw,{t:'spray',d:'gg',p:[0,1.6,-3],n:[0,0,1]}),false,'spray through a wall refused');
assert.equal(sw.command(uw,{t:'spray',d:'gg',p:[0,1.6,-0.3],n:[0,0,1]}),true,'spray on the near side of the wall accepted');
// Deathmatch: 40 s cooldown, not one per round
const dm=new DmSimulation(W,'dm','ascent',()=>.5);const du=dm.add('du','Jett',true);dm.start(false);Object.assign(du,{x:0,y:0,z:0,alive:true,hp:100});dm.time=1;
assert.equal(dm.command(du,{t:'spray',d:'heart',p:P,n:N}),true,'DM first spray');
assert.equal(dm.command(du,{t:'spray',d:'heart',p:P,n:N}),false,'DM cooldown');
dm.time=20;assert.equal(dm.command(du,{t:'spray',d:'heart',p:P,n:N}),false,'DM still cooling down at 20 s');
dm.time=41;assert.equal(dm.command(du,{t:'spray',d:'heart',p:P,n:N}),true,'DM spray after 40 s');
const dev=dm.snapshot().ev.filter(e=>e[0]==='spr');assert.equal(dev.length,2,'DM broadcasts both sprays');
console.log('Online sprays: 8 designs accepted, invalid/upload/range/geometry/wall/dead/loading refused, one per round, 40 s DM cooldown, compact event rows');
