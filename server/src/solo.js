// Server-backed solo rooms: Surf, Aim Training and Range. One human, no enemy AI, never ranked.
// Gameplay is authoritative on the server: the client sends inputs only. Surf runs the offline Boreas / Utopia
// hull physics with checkpoints, finish, per-map best and restart; Aim Training runs the 60 s target course with
// every AIM_W gun; Range runs the four THE RANGE drills (free practice, strafing bots, Spike defuse, spray wall)
// and the free buy menu. Scores, timers, hits, kills and bests are recorded here only.
import {DmSimulation} from './dm.js';
import {Simulation,weapons,reserveOf,reloadTime} from './simulation.js';
import Motor from './motor.cjs';
export const SOLO_MODES=Object.freeze(['surf','aim','range']);
export const SOLO_NAMES=Object.freeze({surf:'Surf',aim:'Aim Training',range:'Range'});
export const AIM_W=Object.freeze(['Classic','Sheriff','Spectre','Phantom','Vandal','Guardian','Operator','Knife']);
export const RANGE_DRILLS=Object.freeze(['free','strafe','spike','spray']);
const SOLO={surf:{seconds:0,targets:0},aim:{seconds:60,targets:4},range:{seconds:120,targets:4}};
const SURF_MAPS=Object.freeze(['boreas','utopia']);
const R0=0.5,GRAV=20,JUMP=6.5,MAXV=7;
const RL=56,GAP=12,TH=52*Math.PI/180,RH=12,HW=RH/Math.tan(TH),DROP=RL*Math.tan(10*Math.PI/180);
const DEF_CANCEL=0.2,SPIKE_X=0,SPIKE_Z=-6,SPIKE_R=1.8,SPIKE_TIME=45,DEFUSE_TIME=7,DEFUSE_HALF=3.5;
const ARENA={x:15,y0:0,y1:8,z0:-39,z1:7};
const round3=n=>Math.round(n*1000)/1000,round2=n=>Math.round(n*100)/100;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];};

// ---- Surf geometry: the offline page's buildBoreas / buildUtopia hulls, in plain arrays ----
function addHull(hulls,verts,faces,tag){
 const c=[0,0,0];for(const v of verts){c[0]+=v[0];c[1]+=v[1];c[2]+=v[2];}c[0]/=verts.length;c[1]/=verts.length;c[2]/=verts.length;
 const planes=faces.map(f=>{const a=verts[f[0]],b=verts[f[1]],d=verts[f[2]];let n=norm(cross(sub(b,a),sub(d,a)));if(dot(n,sub(c,a))>0)n=[-n[0],-n[1],-n[2]];return {n,d:dot(n,a)};});
 let r=0;for(const v of verts)r=Math.max(r,Math.hypot(v[0]-c[0],v[1]-c[1],v[2]-c[2]));
 const h={planes,c,r,tag};hulls.push(h);return h;
}
function boxH(hulls,x,y,z,w,h,d,tag){
 const X=[x-w/2,x+w/2],Y=[y-h,y],Z=[z-d/2,z+d/2],v=[];
 for(let i=0;i<8;i++)v.push([X[i&1],Y[(i>>1)&1],Z[(i>>2)&1]]);
 return addHull(hulls,v,[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]],tag);
}
function wedge(hulls,x,y,z){
 const v=[];for(let k=0;k<2;k++){const zz=z-k*RL,yy=y-k*DROP;v.push([x,yy,zz],[x-HW,yy-RH,zz],[x+HW,yy-RH,zz]);}
 addHull(hulls,v,[[0,1,2],[3,4,5],[0,3,4,1],[0,3,5,2],[1,4,5,2]],'ramp');
}
function wedgeA(hulls,x,y,z,len,a){
 const fx=Math.sin(a),fz=-Math.cos(a),rx=Math.cos(a),rz=Math.sin(a),dr=len*Math.tan(10*Math.PI/180),v=[];
 for(let k=0;k<2;k++){const xx=x+fx*len*k,zz=z+fz*len*k,yy=y-dr*k;v.push([xx,yy,zz],[xx-rx*HW,yy-RH,zz-rz*HW],[xx+rx*HW,yy-RH,zz+rz*HW]);}
 addHull(hulls,v,[[0,1,2],[3,4,5],[0,3,4,1],[0,3,5,2],[1,4,5,2]],'ramp');
 return [x+fx*len,y-dr,z+fz*len];
}
function buildBoreas(){
 const hulls=[],ramps=[0,3,-3,4,0].map((x,i)=>{const z=-6-i*(RL+GAP),y=-3-i*(DROP+5);wedge(hulls,x,y,z);return {x,y,z,ze:z-RL,kill:y-DROP-RH-8};});
 const FIN={z:ramps[4].ze-GAP,y:ramps[4].y-DROP-10};
 boxH(hulls,0,0,0,8,2,8,'start');boxH(hulls,0,FIN.y,FIN.z-12,40,2,24,'fin');
 const CPS=[0,1,2].map(i=>{const n=ramps[i+1],z=ramps[i].ze-GAP/2;return {z,sp:[n.x,n.y+1.5,n.z-2]};});
 return {hulls,ramps,FIN,CPS,lad:null,name:'Boreas',n:5};
}
function buildUtopia(){
 const hulls=[],R=[],st=(x,y,z)=>{wedge(hulls,x,y,z);R.push({x,y,z,ze:z-RL,kill:y-DROP-RH-8});};
 st(0,-3,-6);st(4,-17.9,-74);st(-3,-32.7,-142);
 boxH(hulls,-3,-58,-216,30,2,32,'pad');boxH(hulls,-3,-46,-240,16,12,16,'pad');
 R.push({x:-3,y:-46,z:-200,ze:-248,kill:-70});
 let p=[-3,-50,-249];
 for(const a of [0,0.15,0.3,0.15,0,-0.15]){const q=wedgeA(hulls,p[0],p[1],p[2],22,a);R.push({x:p[0],y:p[1],z:p[2],ze:q[2],kill:q[1]-RH-8});p=q;}
 st(2,p[1]-5,p[2]-GAP);const r5=R[R.length-1];st(-4,r5.y-DROP-5,r5.ze-GAP);const r6=R[R.length-1];
 const FIN={z:r6.ze-GAP,y:r6.y-DROP-10};
 boxH(hulls,0,0,0,8,2,8,'start');boxH(hulls,0,FIN.y,FIN.z-12,40,2,24,'fin');
 const CPS=[
  {z:R[0].ze-GAP/2,sp:[R[1].x,R[1].y+1.5,R[1].z-2]},
  {z:-238,sp:[-3,-44.8,-244]},
  {z:r5.ze-GAP/2,sp:[r6.x,r6.y+1.5,r6.z-2]}
 ];
 return {hulls,ramps:R,FIN,CPS,lad:{x:-3,z:-232,y0:-58,y1:-46},name:'Utopia',n:6};
}
const SURF_CACHE={};
function surfMapData(key){return SURF_CACHE[key]||(SURF_CACHE[key]=key==='utopia'?buildUtopia():buildBoreas());}

// ---- Ray helpers for the aim / range arena ----
function raySphere(o,d,cx,cy,cz,r){
 const ox=o[0]-cx,oy=o[1]-cy,oz=o[2]-cz,b=ox*d[0]+oy*d[1]+oz*d[2],c=ox*ox+oy*oy+oz*oz-r*r,disc=b*b-c;
 if(disc<0)return null;const s=Math.sqrt(disc);let t=-b-s;if(t>0)return t;t=-b+s;return t>0?t:null;
}
function rayCapsule(o,d,a,b,r){
 const ba=sub(b,a),oa=sub(o,a),baba=dot(ba,ba),bard=dot(ba,d),baoa=dot(ba,oa),rdoa=dot(d,oa),oaoa=dot(oa,oa);
 const A=baba-bard*bard,B=baba*rdoa-baoa*bard,C=baba*oaoa-baoa*baoa-r*r*baba;
 let best=Infinity;
 if(Math.abs(A)>1e-9){const h=B*B-A*C;if(h>=0){const t=(-B-Math.sqrt(h))/A,y=baoa+t*bard;if(t>0&&y>=0&&y<=baba)best=Math.min(best,t);}}
 for(const c of [a,b]){const t=raySphere(o,d,c[0],c[1],c[2],r);if(t!=null)best=Math.min(best,t);}
 return best===Infinity?null:best;
}
function arenaWall(o,d){
 let t=Infinity;
 const plane=(v,o0,dir)=>{if(Math.abs(dir)<1e-9)return;const q=(v-o0)/dir;if(q>0&&q<t)t=q;};
 plane(ARENA.x,o[0],d[0]);plane(-ARENA.x,o[0],d[0]);
 plane(ARENA.y0,o[1],d[1]);plane(ARENA.y1,o[1],d[1]);
 plane(ARENA.z0,o[2],d[2]);plane(ARENA.z1,o[2],d[2]);
 return t;
}

export class SoloSimulation extends DmSimulation{
 constructor(world,mode='aim',map='ascent',random=Math.random,best=null){
  super(world,'dm',map,random);
  const cfg=SOLO[mode]||SOLO.aim;
  this.gm=mode;this.soloMode=mode;this.maxHumans=1;this.minHumans=1;this.ranked=false;this.noBots=true;
  this.tdmAbil=false;this.spawnRooms=false;this.tdmOrbs=false;this.loadoutArmor=false;this.objectiveRoutes=false;
  this.matchLen=cfg.seconds;this.remaining=cfg.seconds;this.maxKills=Infinity;
  this.soloBest={boreas:null,utopia:null,aim:null,range:null};this.soloBestSplits={boreas:[],utopia:[]};
  if(best&&typeof best==='object'){for(const k of ['boreas','utopia','aim','range'])if(best[k]!=null)this.soloBest[k]=best[k];if(best.splits)for(const k of ['boreas','utopia'])if(Array.isArray(best.splits[k]))this.soloBestSplits[k]=best.splits[k].slice();}
  this.newBest=false;this.targets=[];this.targetSeq=0;this.surfMap=null;this.surf=null;this.surfMapData=null;
  this.range=null;this.aimStats=null;
  this.solo={mode,map:mode==='surf'?(SURF_MAPS.includes(map)?map:'boreas'):map,score:0,time:0,finished:false,goal:null};
 }
 think(){return false;}
 defaultGun(){return this.soloMode==='surf'?'Knife':'Vandal';}
 allowedGuns(){
  if(this.soloMode==='surf')return ['Knife'];
  if(this.soloMode==='aim')return [...AIM_W];
  return ['Knife',...Object.keys(weapons).filter(w=>w!=='Knife'&&weapons[w].magazineSize&&!weapons[w].abilityOnly)];
 }
 weaponAllowed(name){
  if(this.soloMode==='surf')return name==='Knife';
  if(this.soloMode==='aim')return AIM_W.includes(name);
  return name==='Knife'||!!(weapons[name]&&weapons[name].magazineSize&&!weapons[name].abilityOnly);
 }
 add(name,agent='Jett',human=true,want=null){
  if(human&&this.units.filter(u=>u.human).length>=1)throw Error('full');
  return Simulation.prototype.add.call(this,name,agent,human,want);
 }
 spawn(u){
  if(!u||!u.human){
   if(!u)return;u.soloTarget=true;u.alive=true;u.dead=false;u.hp=100;u.armor=0;u.vx=u.vy=u.vz=0;u.input={};u.respawnAt=0;return;
  }
  Object.assign(u,{input:{},lastSeq:-1,triggerHeld:false,pendingFire:false,pendingHeavy:false,pendingAlt:false,wireFire:false,pendingJump:false,wireJump:false,reloadAt:0,fireAt:0,equipAt:0,spray:null,alive:true,hp:100,armor:0,deaths:0,kills:0,dmg:0,cs:0,ast:0,respawnAt:0,protectedUntil:0,vx:0,vy:0,vz:0,look:0,pitch:0});
  if(this.soloMode==='surf'){u.weapon='Knife';u.ammo=0;u.reserve=0;u.inventory={Knife:0};u.reserves={Knife:0};u.x=0;u.y=1.2;u.z=2;}
  else {const w=this.defaultGun();u.weapon=w;u.ammo=weapons[w].magazineSize;u.inventory={[w]:u.ammo};u.reserve=weapons[w].magazineSize*3;u.reserves={[w]:u.reserve};u.x=0;u.y=0;u.z=2;}
 }
 start(fill=true){
  this.phase='game';this.time=0;this.events=[];this.packs=[];this.scores=[0,0];this.maxKills=Infinity;this.newBest=false;
  this.units=this.units.filter(u=>u.human);this.targets=[];this.targetSeq=0;
  const h=this.units.find(u=>u.human);
  if(this.soloMode==='surf'){
   this.matchLen=0;this.remaining=0;this.surfMap=SURF_MAPS.includes(this.map)?this.map:'boreas';
   this.surfMapData=surfMapData(this.surfMap);
   this.surf={p:[0,1.2,2],v:[0,0,0],gr:false,t:0,on:false,done:false,cp:0,sp:[],ljc:0,lacc:0,u:-1,kSwing:0};
   if(h){this.spawn(h);h.look=0;h.pitch=-0.15;}
  }else{
   this.matchLen=this.soloMode==='aim'?60:120;this.remaining=this.matchLen;
   this.aimStats={score:0,shots:0,hits:0,hs:0,kills:0,ttk:0};
   this.range={drill:'free',ttk:[0,0,0,0,0],spray:[],spike:{t:SPIKE_TIME,dp:0,half:false,pop:false,done:0,pct:0,dg:0},pct:0};
   if(h)this.spawn(h);
   if(this.soloMode==='aim'){for(let i=0;i<SOLO.aim.targets;i++)this.spawnFreeTarget();}
   else this.setupDrill('free');
  }
  this.syncSolo();
 }
 // ---- targets ----
 addTarget(){
  const u=Simulation.prototype.add.call(this,'Target '+(++this.targetSeq),'Jett',false);
  u.soloTarget=true;u.weapon='Knife';u.ammo=0;u.reserve=0;u.inventory={};u.reserves={};u.armor=0;u.hp=100;u.alive=true;u.dead=false;u.input={};u.vx=u.vy=u.vz=0;
  return u;
 }
 placeFreeTarget(t){
  const r=this.random(),type=r<0.4?'sph':r<0.75?'bot':'head';
  const d=8+this.random()*22,x=(this.random()-0.5)*Math.min(24,4+d*0.9),z=2-d;
  Object.assign(t,{type,drill:'free',idx:-1,x,y:type==='sph'?0.8+this.random()*2.4:0,z,hpMax:type==='sph'?1:100,hp:type==='sph'?1:100,armor:0,alive:true,dead:false,born:this.time,
   vx:type==='bot'?(this.random()<0.5?-1:1)*(2+this.random()*2):0,flip:0.6+this.random()*1.4,x0:x,z0:z,yaw:0,rs:0});
 }
 spawnFreeTarget(){const t=this.addTarget();this.placeFreeTarget(t);this.targets.push(t);return t;}
 spawnStrafeTargets(){
  for(let i=0;i<5;i++){const t=this.addTarget(),x=-8+i*4,z=-13;
   Object.assign(t,{type:'bot',drill:'strafe',idx:i,x,y:0,z,hpMax:100,hp:100,armor:50,alive:true,dead:false,born:this.time,vx:(this.random()<0.5?-1:1)*(2+this.random()*2),flip:0.5+this.random()*1.2,x0:x,z0:z,yaw:0,rs:0});
   this.targets.push(t);}
 }
 spawnSpikeTargets(){
  [[-6,-14],[0,-19],[6,-12]].forEach((p,i)=>{const t=this.addTarget();
   Object.assign(t,{type:'bot',drill:'spike',idx:i,x:p[0],y:0,z:p[1],hpMax:150,hp:150,armor:0,alive:false,dead:true,born:this.time,vx:0,flip:0,x0:p[0],z0:p[1],yaw:0,rs:0});
   this.targets.push(t);});
 }
 removeTarget(t){const i=this.targets.indexOf(t);if(i>=0)this.targets.splice(i,1);const j=this.units.indexOf(t);if(j>=0)this.units.splice(j,1);}
 clearTargets(){for(const t of this.targets.slice())this.removeTarget(t);this.targets=[];}
 setupDrill(drill){
  this.clearTargets();
  this.range.drill=drill;this.range.ttk=[0,0,0,0,0];this.range.spray=[];this.range.pct=0;
  this.range.spike={t:SPIKE_TIME,dp:0,half:false,pop:false,done:0,pct:0,dg:0};
  const h=this.units.find(u=>u.human);
  if(h){h.x=0;h.z=2;h.y=0;h.vx=h.vz=0;h.look=0;h.pitch=0;h.pendingFire=false;h.pendingHeavy=false;h.triggerHeld=false;}
  if(drill==='free')for(let i=0;i<SOLO.range.targets;i++)this.spawnFreeTarget();
  else if(drill==='strafe')this.spawnStrafeTargets();
  else if(drill==='spike')this.spawnSpikeTargets();
  this.syncSolo();
 }
 // ---- command / fire ----
 command(u,m){
  if(!u||!m||typeof m!=='object')return false;
  if(m.t==='solo'){
   if(this.phase!=='game')return false;
   if(m.a==='restart'&&this.soloMode==='surf'){this.resetSurf(true);this.syncSolo();return true;}
   if(m.a==='drill'&&this.soloMode==='range'){if(!RANGE_DRILLS.includes(m.d))return false;this.setupDrill(m.d);return true;}
   if(m.a==='clear'&&this.soloMode==='range'){this.range.spray=[];this.syncSolo();return true;}
   return false;
  }
  if(m.t==='in'){
   const r=Simulation.prototype.command.call(this,u,m);
   if(r){u.input.use=m.u===1||m.e===1;if(m.e===1)u.input.use=true;}
   return r;
  }
  if(m.t==='equip'){
   if(typeof m.w!=='string'||!this.weaponAllowed(m.w))return false;
   if(m.w===u.weapon)return true;
   const r=Simulation.prototype.command.call(this,u,m);
   if(!r)return false;
   u.ammo=weapons[m.w].magazineSize;u.inventory[m.w]=u.ammo;u.reserve=weapons[m.w].magazineSize*3;u.reserves[m.w]=u.reserve;
   u.reloadAt=0;u.fireAt=this.time+0.35;u.equipAt=u.fireAt;u.triggerHeld=false;u.pendingFire=false;u.pendingHeavy=false;u.spray=null;
   return true;
  }
  if(m.t==='reload'){
   if(this.soloMode==='surf')return false;
   return Simulation.prototype.command.call(this,u,m);
  }
  if(m.t==='spray')return false;
  if(['buy','sell','pick','dropw','drop','ab','blade'].includes(m.t))return false;
  return false;
 }
 fire(u){return this.soloFire(u,u&&u.input&&u.input.heavy===true);}
 soloFire(u,heavy){
  if(!u||!u.human||!u.alive||this.phase!=='game')return false;
  if(this.soloMode==='surf'){
   if(this.time<u.fireAt)return false;
   const hv=!!heavy;u.fireAt=this.time+(hv?1:0.5);u.triggerHeld=true;u.pendingFire=false;u.pendingHeavy=false;u.kSwing=u.fireAt-this.time;
   this.surf.kSwing=u.kSwing;this.events.push(['s',u.id,'Knife']);return true;
  }
  const w=u.weapon,W=weapons[w],kn=w==='Knife';
  if(!W)return false;
  if(this.time<u.fireAt)return false;
  if(u.reloadAt&&this.time<u.reloadAt)return false;
  if(!kn&&u.ammo<=0){this.startReload(u);return false;}
  if(!kn)u.ammo--;
  const rate=kn?(heavy?1:0.5):(W.fireRate||1);
  u.fireAt=this.time+1/rate;u.triggerHeld=true;u.pendingFire=false;u.pendingHeavy=false;u.shotAt=this.time;
  this.aimStats.shots++;
  const o=[u.x,1.6,u.z],cp=Math.cos(u.pitch||0),sp=Math.sin(u.pitch||0),base=[-Math.sin(u.look||0)*cp,sp,-Math.cos(u.look||0)*cp];
  let d=base;
  if(!kn){
   const speed=Math.hypot(u.vx||0,u.vz||0),state={sf:speed/6.75,mv:speed>0.1,air:false,cr:false,wk:false,lp:0,ls:0,ads:0,rope:0};
   const S=u.spray||(u.spray={});Motor.sprayReset(S,w,this.time);
   const cone=Motor.spread(state,w,W)+Motor.sprayBloom(S,w,this.time);
   const weight=(Motor.REC[w]??1)*Motor.crouchRecoil(state,w)*Motor.recoilMove(state,w);
   Motor.sprayStep(S,w,weight,this.time,this.random,Motor.bloomCap(state,w,W));
   const kx=S.recoilX,ky=S.recoilY,right0=cross(base,[0,1,0]),right=Math.hypot(...right0)<1e-6?[1,0,0]:norm(right0),up=norm(cross(right,base));
   const [a,b]=Motor.disk(this.random);
   d=norm([base[0]+right[0]*(a*cone+kx)+up[0]*(b*cone+ky),base[1]+right[1]*(a*cone+kx)+up[1]*(b*cone+ky),base[2]+right[2]*(a*cone+kx)+up[2]*(b*cone+ky)]);
  }
  const wall=arenaWall(o,d),limit=kn?2:Math.min(150,wall);
  let hit=null;
  for(const t of this.targets){
   if(!t.alive||t.dead)continue;
   let dist=null,hs=false;
   if(t.type==='sph')dist=raySphere(o,d,t.x,t.y,t.z,0.35);
   else{
    const body=rayCapsule(o,d,[t.x,t.y+0.45,t.z],[t.x,t.y+1.25,t.z],0.35),head=raySphere(o,d,t.x,t.y+1.75,t.z,0.25);
    if(head!=null&&(body==null||head<=body+1e-6)){dist=head;hs=true;}else if(body!=null){dist=body;hs=false;}
   }
   if(dist!=null&&dist<=limit&&(!hit||dist<hit.dist))hit={t,dist,hs};
  }
  if(hit){
   const t=hit.t,hs=hit.hs;
   if(t.type==='head'&&!hs){this.events.push(['solo','headonly']);return true;}
   this.aimStats.hits++;if(hs)this.aimStats.hs++;
   let dmg;
   if(t.type==='sph')dmg=100;
   else if(kn)dmg=heavy?75:50;
   else dmg=this.weaponDamage(w,hs?'head':'body',hit.dist);
   if(t.dr&&t.armor>0){const absorb=Math.min(t.armor,dmg*0.66);t.armor=Math.round((t.armor-absorb)*1e6)/1e6;dmg-=absorb;}
   t.hp-=dmg;
   if(t.hp<=0)this.killTarget(t,u,hs,w);
   else this.events.push(['h',u.id,t.id,hs?1:0,0,Math.round(dmg),0,0,0,0,0]);
  }else if(this.soloMode==='range'&&this.range.drill==='spray'&&d[2]<0){
   const tt=(-8-o[2])/d[2];
   if(tt>0&&tt<wall){const x=o[0]+d[0]*tt,y=o[1]+d[1]*tt;if(x>=-6&&x<=6&&y>=0&&y<=6){this.range.spray.push([round2(x),round2(y)]);if(this.range.spray.length>160)this.range.spray.shift();}}
  }
  if(!kn&&u.ammo<=0)this.startReload(u);
  return true;
 }
 weaponDamage(w,part,dist){
  const W=weapons[w],ranges=W.damageRanges||[],row=ranges.find(r=>dist>=r.rangeStartMeters&&dist<r.rangeEndMeters)||ranges[ranges.length-1];
  if(!row)return 0;const raw=part==='head'?row.headDamage:part==='legs'?row.legDamage:row.bodyDamage;
  let d=Math.floor(raw);
  if((W.shotgunPelletCount||1)>1)d=Math.min(150,Math.round(d*W.shotgunPelletCount*Math.max(0.08,Math.min(0.6,0.75-dist/(15*3)))));
  return d;
 }
 startReload(u){
  if(!u||u.weapon==='Knife'||u.reloadAt)return;
  const W=weapons[u.weapon];if(!W||u.ammo>=W.magazineSize)return;
  u.reloadAt=this.time+reloadTime(u);
 }
 killTarget(t,u,hs,w){
  t.hp=0;t.alive=false;t.dead=true;u.kills=(u.kills||0)+1;
  this.aimStats.kills++;this.aimStats.ttk+=(this.time-t.born)*1000;
  const base={sph:100,bot:150,head:200}[t.type]||0;
  this.aimStats.score+=base+(hs&&t.type==='bot'?50:0);
  if(t.drill==='strafe'){this.range.ttk[t.idx]=round3(this.time-t.born);t.rs=2;}
  if(t.drill!=='strafe'&&t.drill!=='spike'){this.removeTarget(t);this.spawnFreeTarget();}
  this.scores[0]=this.aimStats.score;
  this.events.push(['k',u.name,t.name,hs?1:0,w]);
 }
 // ---- surf ----
 resetSurf(full){
  const S=this.surf,M=this.surfMapData,h=this.units.find(u=>u.human);
  if(full){S.t=0;S.on=false;S.done=false;S.cp=0;S.sp=[];}
  const at=S.cp?M.CPS[S.cp-1].sp:[0,1.2,2];
  S.p=[at[0],at[1],at[2]];S.v=[0,0,0];S.gr=false;
  if(h){h.x=S.p[0];h.y=S.p[1];h.z=S.p[2];h.vx=h.vy=h.vz=0;h.look=0;h.pitch=-0.15;h.weapon='Knife';}
 }
 surfCollide(p,v,M){
  let g=null;
  for(let it=0;it<3;it++){
   let hit=false;
   for(const h of M.hulls){
    if(Math.hypot(p[0]-h.c[0],p[1]-h.c[1],p[2]-h.c[2])>h.r+R0)continue;
    let best=-1e9,bn=null;
    for(const q of h.planes){const s=q.n[0]*p[0]+q.n[1]*p[1]+q.n[2]*p[2]-q.d-R0;if(s>=0){bn=null;break;}if(s>best){best=s;bn=q.n;}}
    if(!bn)continue;
    const k=0.001-best;p[0]+=bn[0]*k;p[1]+=bn[1]*k;p[2]+=bn[2]*k;
    const vn=v[0]*bn[0]+v[1]*bn[1]+v[2]*bn[2];if(vn<0){v[0]-=bn[0]*vn;v[1]-=bn[1]*vn;v[2]-=bn[2]*vn;}
    if(bn[1]>=0.7)g=h;hit=true;
   }
   if(!hit)break;
  }
  return g;
 }
 finishSurf(){
  const S=this.surf;S.done=true;S.on=false;
  const prev=this.soloBest[this.surfMap];
  if(prev==null||S.t<prev){this.soloBest[this.surfMap]=S.t;this.soloBestSplits[this.surfMap]=S.sp.slice();this.newBest=true;}
  else this.newBest=false;
  this.phase='post';this.events.push(['solo','finish',round3(S.t)]);
  this.syncSolo();
 }
 stepSurf(dt){
  const h=this.units.find(u=>u.human);if(!h)return;
  const S=this.surf,M=this.surfMapData,i=h.input||{};
  if(h.pendingFire){h.pendingFire=false;h.pendingHeavy=false;if(S.kSwing<=0){const hv=!!i.heavy;S.kSwing=hv?1:0.5;this.events.push(['s',h.id,'Knife']);}}
  if(S.kSwing>0)S.kSwing-=dt;
  const f=i.forward||0,s=i.side||0,yaw=h.look||0,fx=-Math.sin(yaw),fz=-Math.cos(yaw);
  let mx=fx*f-fz*s,mz=fz*f+fx*s;const l=Math.hypot(mx,mz);if(l){mx/=l;mz/=l;}
  const jump=!!(i.jump||h.pendingJump);h.pendingJump=false;
  if(S.ljc>0)S.ljc-=dt;
  const LAD=M.lad,ld=LAD&&S.ljc<=0&&Math.abs(S.p[0]-LAD.x)<1.8&&S.p[2]<LAD.z+1.4&&S.p[2]>LAD.z-0.6&&S.p[1]>LAD.y0-0.5&&S.p[1]<LAD.y1+0.8;
  const v=S.v;
  if(ld){
   if(jump){v[0]=0;v[1]=JUMP*0.8;v[2]=6;S.ljc=0.4;S.gr=false;}
   else{
    const up=(h.pitch||0)>-0.25;let c=0;if(f>0)c=up?1:-1;if(f<0)c=up?-1:1;
    v[0]=mx*3;v[1]=c*5;v[2]=mz*3;
    S.lacc+=Math.abs(v[1])*dt;if(S.lacc>=0.8){S.lacc=0;this.events.push(['solo','clank']);}
   }
  }else{
   if(S.gr&&jump){v[1]=JUMP;S.gr=false;}
   if(S.gr){
    const sp=Math.hypot(v[0],v[2]);if(sp>0){const k=Math.max(0,sp-Math.max(sp,2)*6*dt)/sp;v[0]*=k;v[2]*=k;}
    if(l)this.surfAccel(v,mx,mz,MAXV,10,MAXV,dt);
   }else if(l)this.surfAccel(v,mx,mz,MAXV,100,0.75,dt);
   v[1]-=GRAV*dt;
  }
  const sp=Math.hypot(v[0],v[1],v[2]);if(sp>90){const k=90/sp;v[0]*=k;v[1]*=k;v[2]*=k;}
  const n=Math.min(10,Math.ceil((sp*dt)/0.25)||1);let g=null;
  for(let k=0;k<n;k++){S.p[0]+=v[0]*(dt/n);S.p[1]+=v[1]*(dt/n);S.p[2]+=v[2]*(dt/n);g=this.surfCollide(S.p,v,M)||g;}
  S.gr=!!g;
  if(!S.on&&!S.done&&S.p[2]<-4.5)S.on=true;
  if(S.on)S.t+=dt;
  const c=M.CPS[S.cp];
  if(S.on&&c&&S.p[2]<c.z){S.sp.push(S.t);S.cp++;this.events.push(['solo','cp',S.cp,round3(S.t)]);}
  if(g&&g.tag==='fin'&&S.on){this.finishSurf();return;}
  let ky=M.FIN.y-12;for(const r of M.ramps){if(S.p[2]>r.ze-GAP){ky=r.kill;break;}}
  if(S.p[1]<ky){this.resetSurf(false);this.events.push(['solo','reset',S.cp]);}
  h.x=S.p[0];h.y=S.p[1];h.z=S.p[2];h.vx=v[0];h.vy=v[1];h.vz=v[2];h.alive=true;h.hp=100;h.armor=0;h.weapon='Knife';
  S.u=Math.round(Math.hypot(v[0],v[2])*40);
  this.syncSolo();
 }
 surfAccel(v,wx,wz,ws,a,cap,dt){
  const add=Math.min(ws,cap)-(v[0]*wx+v[2]*wz);if(add<=0)return;
  const s=Math.min(a*ws*dt,add);v[0]+=s*wx;v[2]+=s*wz;
 }
 // ---- aim / range ----
 stepAim(dt){
  const h=this.units.find(u=>u.human);if(!h)return;
  this.remaining=Math.max(0,this.remaining-dt);
  const i=h.input||{},f=i.forward||0,s=i.side||0,yaw=h.look||0,fx=-Math.sin(yaw),fz=-Math.cos(yaw);
  let mx=fx*f-fz*s,mz=fz*f+fx*s;const l=Math.hypot(mx,mz);if(l){mx/=l;mz/=l;}
  const w=h.weapon,W=weapons[w]||weapons.Vandal,kn=w==='Knife';
  const speed=6.75*(kn?1:(W.runSpeedMultiplier||1));
  const ox=h.x,oz=h.z;h.x+=mx*speed*dt;h.z+=mz*speed*dt;
  const spikeDrill=this.soloMode==='range'&&this.range.drill==='spike';
  const xmin=spikeDrill?-12:-2.3,xmax=spikeDrill?12:2.3,zmin=spikeDrill?-10:1,zmax=3;
  h.x=Math.max(xmin,Math.min(xmax,h.x));h.z=Math.max(zmin,Math.min(zmax,h.z));h.y=0;h.vy=0;
  h.vx=(h.x-ox)/Math.max(1e-6,dt);h.vz=(h.z-oz)/Math.max(1e-6,dt);
  if(h.reloadAt&&this.time>=h.reloadAt){h.ammo=weapons[h.weapon].magazineSize;h.reloadAt=0;}
  // targets
  for(const t of this.targets){
   if(t.drill==='strafe'){
    if(t.dead||!t.alive){t.rs-=dt;if(t.rs<=0){t.alive=true;t.dead=false;t.hp=100;t.armor=50;t.born=this.time;t.vx=(this.random()<0.5?-1:1)*(2+this.random()*2);t.flip=0.5+this.random()*1.2;t.x=t.x0;t.z=t.z0;}}
    else{
     t.flip-=dt;t.x+=t.vx*dt;
     if(t.flip<=0||t.x<t.x0-1.8||t.x>t.x0+1.8){t.vx=(t.x>t.x0+1.8?-1:t.x<t.x0-1.8?1:-Math.sign(t.vx))*(2+this.random()*2);t.flip=0.5+this.random()*1.2;t.x=Math.max(t.x0-1.8,Math.min(t.x0+1.8,t.x));}
    }
   }else if(t.type==='bot'&&t.drill==='free'){
    t.flip-=dt;t.x+=t.vx*dt;
    if(t.flip<=0||Math.abs(t.x)>12){t.vx=-Math.sign(t.x>12?1:t.x<-12?-1:t.vx)*(2+this.random()*2);t.flip=0.6+this.random()*1.4;}
   }
   if(t.type!=='sph')t.yaw=Math.atan2(h.x-t.x,h.z-t.z);
  }
  // range spike drill
  if(this.soloMode==='range'&&this.range.drill==='spike'){
   const S=this.range.spike;
   if(S.done>0){S.done-=dt;if(S.done<=0)this.setupDrill('spike');}
   else{
    S.t-=dt;
    const near=Math.hypot(h.x-SPIKE_X,h.z-SPIKE_Z)<SPIKE_R;
    const still=!(i.forward||i.side)&&Math.hypot(h.vx||0,h.vz||0)<0.1&&!i.fire&&!h.pendingFire;
    const rel=near&&h.alive&&still;
    if(near&&i.use&&rel){
     if(!S.pop){S.pop=true;for(const t of this.targets)if(t.drill==='spike'){t.alive=true;t.dead=false;t.hp=150;t.armor=0;t.born=this.time;}}
     S.dg=0;S.dp+=dt;if(S.dp>=DEFUSE_HALF)S.half=true;
     if(S.dp>=DEFUSE_TIME){S.dp=DEFUSE_TIME;S.done=3;this.events.push(['solo','defused',round3(S.t)]);}
    }else if(!rel){S.dg=DEF_CANCEL;S.dp=S.half?DEFUSE_HALF:0;}
    else{S.dg=(S.dg||0)+dt;if(S.dg>=DEF_CANCEL){S.dg=DEF_CANCEL;S.dp=S.half?DEFUSE_HALF:0;}}
    if(S.t<=0&&!S.done){S.t=0;S.done=3;this.events.push(['solo','detonated']);}
    S.pct=Math.min(100,Math.floor((S.dp/DEFUSE_TIME)*100));this.range.pct=S.pct;
   }
  }
  // firing
  const semi=W.fireMode==='EWeaponFireModeDisplayType::SemiAutomatic';
  if(kn){
   if(h.pendingFire){h.pendingFire=false;h.pendingHeavy=false;this.fire(h);}
  }else if(semi){
   if(h.pendingFire||(i.fire&&!h.triggerHeld)){h.pendingFire=false;h.pendingHeavy=false;if(h.ammo>0&&!h.reloadAt)this.fire(h);else if(h.ammo<=0&&!h.reloadAt)this.startReload(h);}
  }else{
   if(h.pendingFire){h.pendingFire=false;h.pendingHeavy=false;}
   if(i.fire&&!h.reloadAt&&h.ammo>0)this.fire(h);
   else if(i.fire&&h.ammo<=0&&!h.reloadAt)this.startReload(h);
  }
  if(this.remaining<=0){this.phase='post';this.finishAim();}
  this.syncSolo();
 }
 finishAim(){
  const sc=this.aimStats.score,prev=this.soloBest[this.soloMode];
  if(prev==null||sc>prev){this.soloBest[this.soloMode]=sc;this.newBest=true;}else this.newBest=false;
  this.events.push(['solo','end',sc]);
  this.syncSolo();
 }
 step(dt){
  if(this.phase!=='game')return;
  dt=Math.min(0.05,Math.max(0,dt));this.tickDt=dt;this.time+=dt;
  if(this.soloMode==='surf')this.stepSurf(dt);
  else this.stepAim(dt);
 }
 // ---- snapshot ----
 buildSolo(){
  const h=this.units.find(u=>u.human);
  if(this.soloMode==='surf'){
   const S=this.surf||{p:[0,1.2,2],v:[0,0,0],gr:false,t:0,on:false,done:false,cp:0,sp:[],u:-1};
   const map=this.surfMap||(SURF_MAPS.includes(this.map)?this.map:'boreas');
   return {mode:'surf',map,mapName:(this.surfMapData||surfMapData(map)).name,score:S.done?round3(S.t):0,time:round3(S.t),finished:!!S.done,goal:null,
    best:this.soloBest[map]==null?null:round3(this.soloBest[map]),bestSplits:(this.soloBestSplits[map]||[]).map(round3),newBest:this.newBest,
    cp:S.cp,splits:S.sp.map(round3),on:!!S.on,p:S.p.map(round3),v:S.v.map(round3),gr:!!S.gr,u:S.u};
  }
  const st=this.aimStats||{score:0,shots:0,hits:0,hs:0,kills:0,ttk:0};
  const elapsed=Math.max(0,this.matchLen-this.remaining);
  const targets=this.targets.map(t=>({id:t.id,type:t.type,drill:t.drill||'free',idx:t.idx??-1,x:round3(t.x),y:round3(t.y),z:round3(t.z),hp:round3(t.hp),armor:round3(t.armor||0),alive:!!t.alive&&!t.dead,dead:!!t.dead,vx:round3(t.vx||0),flip:round3(t.flip||0),born:round3(t.born||0),yaw:round3(t.yaw||0),x0:round3(t.x0??t.x),z0:round3(t.z0??t.z)}));
  const out={mode:this.soloMode,map:this.map,score:st.score,time:round3(elapsed),finished:this.phase==='post',goal:null,
   best:this.soloBest[this.soloMode]==null?null:this.soloBest[this.soloMode],newBest:this.newBest,
   gun:h?h.weapon:this.defaultGun(),ammo:h?h.ammo:0,reload:h&&h.reloadAt?Math.max(0,round3(h.reloadAt-this.time)):0,
   stats:{score:st.score,shots:st.shots,hits:st.hits,hs:st.hs,kills:st.kills,ttk:Math.round(st.ttk)},
   targets,guns:this.allowedGuns(),p:h?[round3(h.x),round3(h.y),round3(h.z)]:[0,0,2],v:h?[round3(h.vx||0),0,round3(h.vz||0)]:[0,0,0]};
  if(this.soloMode==='range'){
   const R=this.range||{drill:'free',ttk:[0,0,0,0,0],spray:[],spike:{t:SPIKE_TIME,dp:0,half:false,pop:false,done:0,pct:0}};
   out.drill=R.drill;out.strafeTtk=R.ttk.map(v=>v?round3(v):0);out.spray=R.spray.map(p=>[round2(p[0]),round2(p[1])]);
   out.spike={t:round3(Math.max(0,R.spike.t)),dp:round3(R.spike.dp),half:!!R.spike.half,pop:!!R.spike.pop,done:round3(R.spike.done),pct:R.spike.pct||0,dummies:this.targets.filter(t=>t.drill==='spike'&&t.alive&&!t.dead).length};
  }
  return out;
 }
 syncSolo(){this.solo=this.buildSolo();return this.solo;}
 snapshot(){if(this.phase!=='post'||!this.solo||!this.solo.finished)this.syncSolo();const s=Simulation.prototype.snapshot.call(this);s.solo={...this.solo};return s;}
}
