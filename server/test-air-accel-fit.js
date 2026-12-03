// Air acceleration is the footage fit (work/validation/air-control/POOLED-2026-12-03.md): 51 m/s^2, bootstrap 50 +/- 2.4,
// inside the 45.6..53.2 90 % band of the still-camera clip. Pins the value, the redirect time and refresh-rate independence.
import assert from 'node:assert/strict';import {createRequire} from 'node:module';import fs from 'node:fs/promises';
const require=createRequire(import.meta.url),M=require('./src/motor.cjs');
assert.equal(await fs.readFile('src/motor.cjs','utf8'),await fs.readFile('../vendor/valorant-feel.js','utf8'),'motor == vendor');
assert.equal(M.C.airAcceleration,51);assert.ok(M.C.airAcceleration>=45.6&&M.C.airAcceleration<=53.2,'inside the fit band');
const flat={ground:()=>0,blocked:()=>false},t=[];
for(const hz of [40,60,128]){const h=1/hz,P={x:0,y:0,z:0,vx:0,vz:0,vy:0};
 for(let i=0;i<hz;i++)M.step(P,{x:1,z:0,speed:5.4},h,flat);M.step(P,{x:1,z:0,speed:5.4,jump:true},h,flat);
 let k=0;while(P.air&&Math.atan2(Math.abs(P.vz),Math.abs(P.vx))<Math.PI/4&&k<hz){M.step(P,{x:0,z:1,speed:5.4},h,flat);k++;}
 t.push(k/hz);assert.ok(k/hz>.08&&k/hz<.13,hz+' Hz: 45 deg redirect in '+(k/hz).toFixed(3)+' s');}
console.log('air acceleration 51 m/s^2 pinned; rifle 45 deg redirect '+t.map(x=>x.toFixed(3)).join('/')+' s at 40/60/128 Hz');
