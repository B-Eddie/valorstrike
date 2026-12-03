// Air steering never exceeds run speed and keeps speed magnitude while turning (community Reddit physics doc: knife 6.75, rifle 5.4 m/s).
import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),M=require('./src/motor.cjs');
const flat={ground:()=>0,blocked:()=>false};
for(const speed of [5.4,6.75])for(const hz of [40,60,128]){
 const h=1/hz;let seed=12345;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
 // 1. random keys in the air never push horizontal speed past run speed
 for(let run=0;run<30;run++){const P={x:0,y:0,z:0,vx:0,vz:0,vy:0};
  for(let i=0;i<hz;i++)M.step(P,{x:1,z:0,speed},h,flat);
  M.step(P,{x:1,z:0,speed,jump:true},h,flat);let dir=[0,0];
  for(let i=0;i<hz*.6&&P.air;i++){if(i%Math.max(1,Math.round(hz*.05))===0)dir=[Math.round(rnd()*2-1),Math.round(rnd()*2-1)];
   M.step(P,{x:dir[0],z:dir[1],speed},h,flat);assert.ok(Math.hypot(P.vx,P.vz)<=speed+1e-6,`${speed}/${hz}Hz: air speed ${Math.hypot(P.vx,P.vz)} over run speed`);}}
 // 2. a sideways key in the air keeps the magnitude of the run
 {const P={x:0,y:0,z:0,vx:0,vz:0,vy:0};for(let i=0;i<hz;i++)M.step(P,{x:1,z:0,speed},h,flat);M.step(P,{x:1,z:0,speed,jump:true},h,flat);
  const s0=Math.hypot(P.vx,P.vz);assert.ok(Math.abs(s0-speed)<1e-6,'takeoff at run speed');
  for(let i=0;i<Math.round(hz*.2)&&P.air;i++){M.step(P,{x:0,z:1,speed},h,flat);assert.ok(Math.abs(Math.hypot(P.vx,P.vz)-s0)<1e-6,`${speed}/${hz}Hz: turning kept speed (${Math.hypot(P.vx,P.vz)} vs ${s0})`);}
  assert.ok(Math.atan2(Math.abs(P.vz),Math.abs(P.vx))>Math.PI/4,'turned past 45 deg in 0.2 s');}
 // 3. no keys coasts at the same speed
 {const P={x:0,y:0,z:0,vx:0,vz:0,vy:0};for(let i=0;i<hz;i++)M.step(P,{x:1,z:0,speed},h,flat);M.step(P,{x:1,z:0,speed,jump:true},h,flat);const s0=Math.hypot(P.vx,P.vz);
  for(let i=0;i<Math.round(hz*.3)&&P.air;i++){M.step(P,{x:0,z:0,speed},h,flat);assert.ok(Math.abs(Math.hypot(P.vx,P.vz)-s0)<1e-9,'no input coasts');}}
}
console.log('air speed cap ok');
