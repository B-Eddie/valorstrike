// Server-backed solo rooms: Surf, Aim Training and Range. One human, no enemy AI, never ranked.
// Gameplay is authoritative on the server: Aim / Range spawn passive targets and score only the kills the server
// records; Surf is a timed server course (reach the server goal before the timer ends). Clients send inputs only.
import {DmSimulation} from './dm.js';
import {Simulation} from './simulation.js';
export const SOLO_MODES=Object.freeze(['surf','aim','range']);
export const SOLO_NAMES=Object.freeze({surf:'Surf',aim:'Aim Training',range:'Range'});
const SOLO={
 surf:{seconds:120,targets:0},
 aim:{seconds:60,targets:3},
 range:{seconds:120,targets:5}
};
export class SoloSimulation extends DmSimulation{
 constructor(world,mode='aim',map='ascent',random=Math.random){
  super(world,'dm',map,random);
  const cfg=SOLO[mode]||SOLO.aim;
  this.gm=mode;this.soloMode=mode;this.maxHumans=1;this.minHumans=1;this.ranked=false;
  this.matchLen=cfg.seconds;this.remaining=cfg.seconds;this.maxKills=1000;
  this.spawnRooms=false;this.tdmOrbs=false;this.loadoutArmor=false;
  this.solo={mode,score:0,time:0,finished:false,goal:null};
 }
 think(u){if(u&&u.soloTarget){u.lookOwn=this.time;return false;}return super.think(u);}
 spawn(u){
  Simulation.prototype.spawn.call(this,u);
  if(u&&u.soloTarget)this.placeTarget(u);
 }
 placeTarget(u){
  const W=this.world,h=this.units.find(x=>x.human),nodes=W?.nav?.nodes||[];
  const cand=[];
  if(h)for(const p of nodes){const d=Math.hypot(p[0]-h.x,p[2]-h.z);if(d>=5&&d<=24&&!W.blocked?.(p[0],p[2],.43,p[1],1.92))cand.push(p);}
  let p=null;
  if(cand.length)p=cand[Math.floor((this.random?this.random():Math.random())*cand.length)];
  else if(h){const a=(this.random?this.random():Math.random())*Math.PI*2,d=8+Math.random()*8;p=[h.x+Math.cos(a)*d,h.y,h.z+Math.sin(a)*d];}
  if(p){Object.assign(u,{x:p[0],y:p[1],z:p[2],vx:0,vz:0,vy:0});}
  u.alive=true;u.hp=100;u.armor=0;u.respawnAt=0;u.input={};
 }
 start(fill=true){
  super.start(false);
  this.units=this.units.filter(u=>u.human);
  this.scores=[0,0];this.remaining=this.matchLen;this.time=0;
  this.solo={mode:this.soloMode,score:0,time:0,finished:false,goal:null};
  for(const u of this.units){u.kills=0;u.deaths=0;u.assists=0;u.dmg=0;u.cs=0;}
  const h=this.units.find(u=>u.human);
  if(this.soloMode==='surf'){
   const nodes=this.world?.nav?.nodes||[];
   let best=null,bd=-1;
   if(h)for(const p of nodes){const d=Math.hypot(p[0]-h.x,p[2]-h.z);if(d>bd){bd=d;best=p;}}
   this.solo.goal=best?[best[0],best[1],best[2]]:null;
  }else if(h){
   const n=SOLO[this.soloMode].targets;
   for(let i=0;i<n;i++){const u=DmSimulation.prototype.add.call(this,'Target '+(i+1),'Jett',false);u.soloTarget=true;u.armor=0;this.placeTarget(u);}
  }
 }
 step(dt){
  if(this.phase!=='game')return;
  DmSimulation.prototype.step.call(this,dt);
  const h=this.units.find(u=>u.human),elapsed=Math.round((this.matchLen-Math.max(0,this.remaining))*1000)/1000;
  this.solo.time=elapsed;
  if(this.soloMode==='surf'){
   if(h&&this.solo.goal&&Math.hypot(h.x-this.solo.goal[0],h.z-this.solo.goal[2])<2.5&&Math.abs(h.y-this.solo.goal[1])<3){
    this.solo.finished=true;this.solo.score=elapsed;this.phase='post';
   }else if(this.remaining<=0){this.solo.finished=true;this.solo.score=elapsed;}
  }else{
   this.solo.score=h?h.kills:0;this.solo.targets=this.units.filter(u=>u.soloTarget&&u.alive).length;
  }
 }
 snapshot(){const s=super.snapshot();s.solo={...this.solo};return s;}
}
