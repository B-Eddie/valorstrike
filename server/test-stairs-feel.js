// Walking down stairs (user, 7 Dec 2026: "walking on stairs is buggy"). The shared motor had no floor follow going down: a
// capsule walking off a tread (or down a stair ramp faster than gravity pulls it) left the floor and fell to the next one, so a
// run down a staircase was ~40 % airborne frames with a landing every 70-90 ms (each one: landing spread, the page's camera
// dip kick vfCamDip, the viewmodel landing animation) and a jerky eye. Now a unit that was on the floor follows it down
// within the step height (motor floorBelow: the highest of the centre / 0.2 m probes at or below the feet, so a seam
// between stair meshes is no hole), as Unreal's walking movement does, and the eye is smoothed down a step as it was up one.
//  1. Stair runs on Ascent / Split / Haven navigation (tools/eval-stairs-feel.mjs: 3+ nodes each rising 0.1-0.3 m), walked
//     down and up at rifle run and walk speed at 60 fps with the page camera (eye + eyeOffset + vfCamDip): no airborne
//     frame, no landing, eye jerk no worse than 1.6 m/s per frame (before: 15-111 landings per map, jerk 2.2-3.8).
//  2. Synthetic: a 1 m ledge is still a fall (airborne frames, a landing, its drop for fall damage); a 0.3 m ledge is walked
//     down without leaving the floor; a jump on a staircase still leaves the floor.
//  3. server/src/motor.cjs and vendor/valorant-feel.js stay byte-identical.
import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';
const Motor=createRequire(import.meta.url)(process.env.MOTOR||'./src/motor.cjs');
assert.equal(fs.readFileSync(new URL('./src/motor.cjs',import.meta.url),'utf8'),fs.readFileSync(new URL('../vendor/valorant-feel.js',import.meta.url),'utf8'),'motor.cjs = vendor/valorant-feel.js');
// 2. synthetic ledge of height H at x = 0 (floor top H for x < 0, 0 beyond); nothing else in the world
const ledge=H=>({ground:(x,z,y)=>x<0&&H<=y+.32?H:0,blocked:(x,z,r,y,h)=>y<H-.025&&x-r<0&&y+(h||1.8)>0&&x<0+r&&x>-50,ray:()=>Infinity});
const walkOff=H=>{const w=ledge(H),P={x:-1,z:0,y:H,vx:0,vz:0,vy:0};let air=0,land=0,drop=0;for(let k=0;k<90;k++){const r=Motor.step(P,{x:1,z:0,speed:5.4},1/60,w);if(P.air)air++;if(r.landed){land++;drop=Math.max(drop,r.drop);}}return {air,land,drop,y:P.y,x:P.x};};
{const r=walkOff(1);assert.ok(r.air>3&&r.land===1&&r.drop>.9&&Math.abs(r.y)<1e-6,'a 1 m ledge is a fall: '+JSON.stringify(r));}
{const r=walkOff(.3);assert.ok(r.air===0&&r.land===0&&Math.abs(r.y)<1e-6&&r.x>2,'a 0.3 m ledge is walked down on the floor: '+JSON.stringify(r));}
// 1. real stair runs
process.chdir(new URL('.',import.meta.url).pathname);
const {survey}=await import('./tools/eval-stairs-feel.mjs');const out=[];
for(const key of ['ascent','split','haven']){const r=await survey(key,null,10);assert.ok(r.rows.length>=8,key+' stair runs found');let land=0,air=0,jerk=0,upLand=0;
 for(const row of r.rows){for(const k of ['down_run','down_walk']){const p=row[k];assert.ok(p.reached,key+' '+k+' reached the foot of the stairs at '+row.at);assert.equal(p.air,0,key+' '+k+' airborne going down at '+row.at);assert.equal(p.land,0,key+' '+k+' landed going down at '+row.at);assert.ok(p.jerk<=1.6,key+' '+k+' eye jerk '+p.jerk+' at '+row.at);land+=p.land;air+=p.air;jerk=Math.max(jerk,p.jerk);}
  for(const k of ['up_run','up_walk']){assert.ok(row[k].reached,key+' '+k+' climbed at '+row.at);upLand+=row[k].land;assert.ok(row[k].jerk<=1.6,key+' '+k+' eye jerk '+row[k].jerk);}}
 assert.equal(upLand,0,key+' no landing going up');out.push(key+' '+r.rows.length+' runs, down jerk max '+jerk);
 // a jump on the staircase still leaves the floor
 if(key==='ascent'){const {loadWorld}=await import('./src/world.js');const w=await loadWorld({fetch:async q=>new Response(await fs.promises.readFile('public'+new URL(q.url).pathname))},key),row=r.rows[0],P={x:row.at[0],z:row.at[2],y:w.ground(row.at[0],row.at[2],row.at[1]+.3),vx:0,vz:0,vy:0};Motor.step(P,{x:0,z:0,speed:5.4},1/60,w);const j=Motor.step(P,{x:0,z:0,speed:5.4,jump:true},1/60,w);let up=0;for(let k=0;k<10;k++){Motor.step(P,{x:0,z:0,speed:5.4,jump:true},1/60,w);if(P.air)up++;}assert.ok(j.jumped&&up>=8,'a jump on the stairs leaves the floor');}}
console.log('Stairs feel: down stairs on the floor (no airborne frame, no landing, eye jerk <= 1.6 m/s/frame) at run and walk speed,',out.join('; '),'; 1 m ledge still a fall with its drop, 0.3 m ledge followed down, jump on stairs leaves the floor, motor = vendor');
