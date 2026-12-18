// ---- VALORANT FEEL ----
var VF = { model:window.ValorantFeel, profiles:window.VALORANT_WEAPON_STATS.weapons, time:0, shot:0, bloom:0, lastWeapon:'', recoilX:0, recoilY:0, settled:1, sequence:0 };
const VF_C=VF.model.C;
function vfWeapon(){return mode==='duel'?(du.w==='op'?'Operator':'Knife'):mode==='aim'?aimW():rw==='knife'?'Knife':wName();}
function vfProfile(w){return VF.profiles[w]||{equipTimeSeconds:.75,reloadTimeSeconds:2.5,firstBulletAccuracy:0,runSpeedMultiplier:1};}
for(const [w,p]of Object.entries(VF.profiles)){const W=WEAP[w];if(!W)continue;W.mag=p.magazineSize;W.rate=p.fireRate;W.rld=p.reloadTimeSeconds;W.equip=p.equipTimeSeconds;W.pel=p.shotgunPelletCount>1?p.shotgunPelletCount:W.pel;VRUN[w]=p.runSpeedMultiplier;FSA[w]=Math.tan(Math.max(0,p.firstBulletAccuracy)*Math.PI/180);const d=p.damageRanges[0];W.body=Math.floor(d.bodyDamage);W.head=Math.floor(d.headDamage);W.legs=Math.floor(d.legDamage);if(p.adsStats)XZ[w]=p.adsStats.zoomMultiplier;delete W.spin;}
// Ranges and rates come from the same local snapshot in every mode.
// wRaw: the row's unfloored value (null for a gun with no profile). A wallbanged bullet floors raw x k as the server
// (Odin head 77.5 x .75 = 58, not round(77 x .75) = 58 / floor(77) x .75 = 57.75 -> 58 vs 57).
const wRaw=function(W,part,distance){const w=Object.keys(WEAP).find(k=>WEAP[k]===W),p=VF.profiles[w];if(!p)return null;const ranges=p.damageRanges,row=ranges.find(r=>distance>=r.rangeStartMeters&&distance<r.rangeEndMeters)||ranges[ranges.length-1];return row[part==='head'?'headDamage':part==='legs'?'legDamage':'bodyDamage'];};
// A shotgun outside the player's pellet loop (a bot's shot, xPelOn false) is the expected pellets landing, as the base
// wDmg: the feel layer returned one pellet (a bot Judge did 17 a shot offline, the base ~119). A gun with no profile (the
// Bucky's alt fire) keeps the base table and its falloff.
const wDmg0=wDmg;
wDmg=function(W,part,distance){const v=wRaw(W,part,distance);if(v==null)return wDmg0(W,part,distance);const d=Math.floor(v);return W.pel&&!xPelOn?Math.min(150,Math.round(d*W.pel*Math.max(.08,Math.min(.6,.75-distance/((W.ffd||15)*3))))):d;};
xWkDmg=function(W,part,distance,k){const v=wRaw(W,part,distance);return v==null?Math.round(wDmg(W,part,distance)*k):Math.floor(v*k);};
xEq=function(w){return w==='Knife'?.6:vfProfile(w).equipTimeSeconds;}; // knife: wiki Melee equip 0.6 s (normal)
xRate=function(W){const w=Object.keys(WEAP).find(k=>WEAP[k]===W),p=VF.profiles[w];return xCadRate(w,ads&&p&&p.adsStats?p.adsStats.fireRate:W.rate);};/* qa-36: + the shared motor CADENCE (ADS bursts, Odin spin-up; index.html xCadRate) */
// Hip lens: VALORANT renders 103 deg horizontal at 16:9 (vertical 70.53 deg) and never shows more than 16:9 width - wider
// screens are letterboxed or cropped to it (support-valorant.riotgames.com 'Supported Resolutions'). A browser window is
// usually wider than 16:9 (1920 x ~970 = 1.98:1), so a fixed vertical FOV gave ~109 deg horizontal (118 deg at 21:9) and
// the world streamed past faster than in VALORANT. Wider than 16:9 keeps the 103 deg horizontal; 16:9 and narrower keep the
// 70.53 deg vertical (16:10 = 97 deg horizontal as in the game).
function xHipVFov(a){a=a||(typeof camera!=='undefined'&&camera&&camera.aspect)||VF_C.referenceAspect;return a>VF_C.referenceAspect?2*Math.atan(Math.tan(VF_C.horizontalFov*Math.PI/360)/a)*180/Math.PI:VF_C.verticalFov;}
xSCf=function(z){return 2*Math.atan(Math.tan(xHipVFov()*Math.PI/360)/z)*180/Math.PI;};
xTag=function(t){if(!t)return;t.tagT=VF_C.tagTime;t.tagK=VF_C.tagMul;t.tagS=0;};/* x0.275 recovering over 0.75 s (shared motor tagK, = server tagMul) */
// The motor owns all movement multipliers, avoiding stacked scope/weapon scaling.
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!(typeof xKbSkip==='function'&&xKbSkip(e)))VF.jumpTap=performance.now();});/* window: the keymap layer re-sends a rebound Jump there; a press older than 100 ms (Space in a menu, spectating, while dead) is never replayed later */
moveP=function(dt,run,hold){
 const P=player;if(!P)return;const w=vfWeapon(),p=vfProfile(w),kn=w==='Knife',kk=J.dr?{}:keys,fx=-Math.sin(yaw),fz=-Math.cos(yaw);let x=0,z=0;if(kk.KeyW){x+=fx;z+=fz;}if(kk.KeyS){x-=fx;z-=fz;}if(kk.KeyA){x+=fz;z-=fx;}if(kk.KeyD){x-=fz;z+=fx;}
 P.tagT=Math.max(0,(P.tagT||0)-dt);let speed=6.75*(kn?1:p.runSpeedMultiplier||.8)*(ads&&p.adsStats?p.adsStats.runSpeedMultiplier:1);const dis=J.dis>0;/* Reyna's Dismiss: 12 m/s top speed (wiki v8.11; server reyna.js DISMISS), intangible - no slow, no tag */if(dis)speed=12;else if(typeof sgSlow==='function')speed*=sgSlow(P);if(!dis)speed*=xHasteK();/* High Gear / Overdrive +35 %, other haste sources +10 % (wiki); online = the server's status, so prediction matches its motor */
 const native=typeof nmActive==='function'&&nmActive(),world={ground:(x,z,y)=>groundAt(x,z,.3,y),blocked:(x,z,r,y,h)=>(typeof tdmRoomBlock==='function'&&tdmRoomBlock(P,x,z,r,y))|| (native?sgBlk(x,z,r,y)||nmBlocked(native,x,z,r,y,h):blocked(x,z,r,y)),leash:native?(x,z,y,x0,z0)=>nmLeash(native,x,z,y,x0,z0):null,ceiling:native?(x,z,low,high)=>{const ray=moveP.cr||(moveP.cr=new THREE.Ray(new THREE.Vector3(),new THREE.Vector3(0,1,0)));ray.origin.set(x,low+.01,z);ray.direction.set(0,1,0);const hit=nmRayFirst(native.bvh,ray,THREE.DoubleSide);return !!hit&&hit.distance<high-low;}:null/* perf2: one scratch ray, allocation-free cast */,ropes:native&&native.ropes||null,ziplines:native&&native.ziplines||null};/* rope ascenders (shared motor ROPES; native_maps_runtime nmRopes) */
 const dsh=!!J.dash,bx0=P.x,bz0=P.z,sld=dsh&&J.dash.sl?J.dash:null;if(dsh){x=0;z=0;}if(sld&&typeof xSlideV==="function")xSlideV(sld);/* Neon slide: decelerating profile, crouched (xNeonSlide) *//* Jett Tailwind dash: movement keys are ignored while it runs (server the same) */
 const tap=!J.dr&&performance.now()-(VF.jumpTap||-1e9)<100;VF.jumpTap=0;/* a Space press released before this step (a quick tap, a rapid-trigger key, a low frame rate) still jumps: the motor sees the press now and the release next step */const result=VF.model.step(P,{x,z,jump:!!kk.Space||tap,glide:J.pick==='Jett'&&!!kk.Space,duck:!!(kk.ControlLeft||kk.ControlRight)||!!sld,walk:!!(kk.ShiftLeft||kk.ShiftRight),speed,tag:dis?1:xTagK(P),hold:!!hold||!!J.dr,use:!!kk.KeyF,f:(kk.KeyW?1:0)-(kk.KeyS?1:0),pitch:typeof pitch==='number'?pitch:0,side:(kk.KeyD?1:0)-(kk.KeyA?1:0)},dt,world);/* use / f / side / pitch: rope ascenders (Use F grabs, a held movement key W / A / S / D climbs look-relative, releasing hangs, Shift walk is silent, Jump hops off); keys are the bound game codes (the keymap layer translates rebinds), and the server reads the same u, f, s, p, w, j from its input message */
 if(dsh&&!VF.model.dashStep(P,J.dash,dt,world)){J.dash=null;if(sld&&typeof xSlideEnd==="function")xSlideEnd(P,sld);}/* the slide's exit speed carries into the run */
 if(typeof xcPlayer==='function')xcPlayer(P,dt,world,bx0,bz0);/* character collision: the other living units are solid (shared motor bodies, as the server's step; CHARACTER COLLISION block) */
 if(result.landed){SFX.land();P.st=0;const fd=VF.model.fallDamage(result.drop);if(fd>0&&running&&mode!=='aim'&&mode!=='duel'&&!(typeof MP!=='undefined'&&MP.on)&&P.hp>0){P.hp=Math.max(0,P.hp-fd);try{updHud();}catch(e){}if(P.hp<=0)pDie('Fall','Fall');}} // fall damage: health only (shields ignored); online the server applies it
 // Footfalls follow distance (shared motor footfall: one step per 1.85 m while running, first step silent). Shift-walking,
 // crouching, the air and moving under the run threshold (accelerating / stopping / slowed) stay silent - the rule every
 // other unit uses (offline bots, server row [23]).
 if(VF.model.footfall(P,result.speed*dt,dt,!P.air&&VF.model.runs(result.speed,6.75*(kn?1:p.runSpeedMultiplier||.8),P.wk||P.cr)))SFX.selfStep(P.y>1&&xStepMetal(P.y));
 // Preserve explicit ability impulses; ordinary air steering never creates a speed boost.
 if(kLg>0){const t=Math.min(dt,kLg);kLg-=t;const nx=P.x+kLx*8*t,nz=P.z+kLz*8*t;if(!world.blocked(nx,nz,.4,P.y,1.8-P.ch)&&!(world.leash&&!world.leash(nx,nz,P.y,P.x,P.z))){P.x=nx;P.z=nz;}}
};
gSpread=function(w,W,B){const p=vfProfile(w),P=B||player||{},state={sf:B?(B.sf!=null?B.sf:B.mv?1:0):P.sf,mv:P.mv,air:P.air,cr:P.cr,wk:P.wk,lp:P.lp||0,ls:P.ls||0,ads:B?0:ads,rope:B?B.rope||0:P.rope||0};let cone=VF.model.spread(state,w,p);if(!B){const bloom=VF.model.sprayBloom(VF,w,VF.time);/* the shared motor's bloom recovery (= server fire; Outlaw holds its 13.01 2.25 deg) */cone+=bloom;if(xCU>performance.now())cone+=.06;if(xAD.bs)cone=xClassicAlt(P)+(xCU>performance.now()?.06:0);}else cone+=Math.min(B.n||0,10)*.0025*(W.rec||1);return cone;};
// Circular angular spread in the shot's own basis, with a stable early climb and late directional drift.
const GFB={r:new THREE.Vector3(),y:new THREE.Vector3(0,1,0),u:new THREE.Vector3()};/* repath: gFire's spread / recoil basis in scratch vectors (three new Vector3 per gun shot before; same crossVectors / normalize, read only inside one call; GFB.y is never written) */
gFire=function(d,w,W){const M=VF.model;M.sprayReset(VF,w,VF.time);const cone=gSpread(w,W),disc=M.disk(),right=GFB.r.crossVectors(d,GFB.y).normalize();if(right.lengthSq()<.5)right.set(1,0,0);const up=GFB.u.crossVectors(right,d).normalize(),weight=(W.rec||1)*M.crouchRecoil(player,w)*(ads?.85:1)*M.recoilMove(player,w);
 M.sprayStep(VF,w,weight,VF.time,Math.random,M.bloomCap({cr:player.cr,ads},w,vfProfile(w)));const jit=W.pel?0:1;VF.pelCone=W.pel?cone:0;/* pellet guns: xPellets spreads every pellet over this cone */
 d.addScaledVector(right,disc[0]*cone*jit+VF.recoilX-rclH).addScaledVector(up,disc[1]*cone*jit+VF.recoilY-rcl).normalize();spray=VF.sequence;sprW=w;rcl=VF.recoilY*.55+.0035*weight;rclH=VF.recoilX*.55;
};
// Aim range, matches and duels all respect the same equip lock and firing cadence.
{const shoot0=shoot;shoot=function(){if(VM.sw>0)return;const before=ammo;const r=shoot0.apply(this,arguments);if(ammo<before&&rw!=='knife')fcd=1/(xRate(WEAP[wName()])*vfRateK());return r;};const aim0=aimFire;aimFire=function(){if(VM.sw>0)return;const before=AM.ammo,r=aim0.apply(this,arguments);if(AM.ammo<before)AM.cd=1/xRate(WEAP[aimW()]);return r;};}
{const key=aimKey;aimKey=function(c){const w=aimW();key(c);if(w!==aimW()){VM.sw=VM.swT=xEq(aimW());VF.drawWeapon=aimW();VF.sequence=VF.bloom=0;VF.shot=-10;}};}
// Smooth native rig state transitions and normalized one-shot durations.
// The exported FP clips run ~2.5x slower than the source montages (keys at 24 fps for 60 fps sequences: Idle 6.83 s vs
// SequenceLength 2.73 s, Operator Fire 4.5 s vs 1.8 s, knife Attack 4.79 s vs 1.92 s), so clips with no gameplay timer
// played in slow motion: the Operator/Marshal/Bucky bolt or pump was still mid-cycle at the next allowed shot and knife
// swings lasted ~4.8 s. Equip and reload follow the weapon's equip/reload times (weapons.json, as the server); inspect
// the 2.2 s inspect window; every other clip its authored SequenceLength. A bolt/pump fire montage (cycle >= 0.5 s)
// finishes within the fire interval, so the gun is ready in hand exactly when the next shot is allowed.
// Knife swing visual (authored montages, measured on FP_Melee.glb at their SequenceLength): the light slash peaks 0.2 s in and
// is over by 0.28 s, the arm is back at idle (< 2 cm) by 1.0 s and the montage then pads to 1.92 s; the heavy jab is back by
// ~1.75 s of 2.17 s. The montage ends there (crossfade to idle) instead of holding a near-idle pose to 1.92 / 2.17 s. chain: a
// light swing within this many seconds of the previous one continues the three-swing combo (xvKnCombo).
var XVK={light:1,heavy:1.75,chain:.65};
function vfDuration(F,kind,entry){const p=vfProfile(F.w);if(kind==='equip')return xEq(F.w);if(kind==='single Reload')return 2.3/xStimK();if(kind==='reload')return p.reloadTimeSeconds/xStimK();/* Empress: the clip follows the stimmed reload */if(kind==='inspect')return (typeof VM!=='undefined'&&VM.insT)||2.2;const seq=entry&&+entry.SequenceLength;if(!(seq>0))return null;if((kind==='fire'||kind==='alt Fire')&&p.fireRate>0&&1/p.fireRate>=.5)return Math.min(seq,1/p.fireRate);return seq;}
// Reyna's Empress Combat Stim (wiki, v11.08; server simulation.js STIM): +10% fire rate, reload and equip speed - online from
// the server's round state (netReyna.empress), offline from the kit (J.emp).
function xStimK(){try{const online=typeof NET!=='undefined'&&NET.socket;if(online?!!(typeof netReyna!=='undefined'&&netReyna&&netReyna.empress):(typeof jOn==='function'&&jOn()&&J.emp>0))return 1.1;}catch(e){}return 1;}
{const rt0=xRT;xRT=function(){return rt0.apply(this,arguments)/xStimK();};const eq0=xEq;xEq=function(w){return eq0(w)/xStimK();};}
// Fire cadence multipliers the server applies (simulation.js: concussed x0.8, Empress x1.1). The shot wrapper below
// replaced the base cadence with the plain profile rate, which dropped both.
function vfRateK(){let k=1;try{if(typeof xCU!=='undefined'&&xCU>performance.now())k*=.8;k*=xStimK();}catch(e){}return k;}
xvFPPlay=function(F,kind,phase){/* Outlaw: one empty barrel plays its own Single Reload clip (2.3 s), both empty the ReloadEmpty clip (3.8 s); Bucky ADS shots play the Alt Fire clip. */
 if(kind==='reload'&&F.w==='Outlaw'){if(F.kind!=='reload'&&F.kind!=='single Reload'){try{F.single=(WEAP.Outlaw.mag-ammo)<2;}catch(e){F.single=false;}}if(F.single)kind='single Reload';}
 else if(kind==='fire'&&F.w==='Bucky'){try{if(ads===1)kind='alt Fire';}catch(e){}}
 const label=kind==='idle'?'Idle':kind.charAt(0).toUpperCase()+kind.slice(1),entry=F.entries.find(e=>e.Translatable===label)||F.entries.find(e=>e.Translatable.startsWith(label));if(!entry)return;
 if(F.kind!==kind){const prior=F.action,priorGun=F.gaction,arm=F.ac[entry.Name],gunAction=F.gc[entry.WeaponAnimName||'Idle'];F.kind=kind;F.action=arm;F.gaction=gunAction;F.age=0;const duration=vfDuration(F,kind,entry);F.duration=duration||(arm?arm.getClip().duration:.2);if(F.w==='Knife'&&typeof XVK!=='undefined'&&/ttack/.test(kind))F.duration=Math.min(F.duration,kind==='alt Attack'?XVK.heavy:XVK.light);
  for(const [action,previous]of [[arm,prior],[gunAction,priorGun]])if(action){action.enabled=true;action.reset().setEffectiveWeight(1).setEffectiveTimeScale(duration?action.getClip().duration/duration:1);action.setLoop(kind==='idle'?THREE.LoopRepeat:THREE.LoopOnce,kind==='idle'?Infinity:1);action.clampWhenFinished=kind!=='idle';action.play();if(previous&&previous!==action)action.crossFadeFrom(previous,kind==='fire'?.025:.065,false);}
 }
 if(phase!=null){for(const action of [F.action,F.gaction])if(action)action.time=Math.min(action.getClip().duration-.0001,Math.max(0,phase)*action.getClip().duration);F.am.update(0);F.gm.update(0);}
};
// A separate lens keeps weapon proportions stable while the world camera zooms.
// Landing view dip: VALORANT's view dips briefly on landing (the frame-by-frame captures in "VALORANT Physics: Explained"
// time a jump to the crosshair's return "because of landing view bob"). A critically damped spring kicked by the landing
// impact: about 2.5 cm at most, level again in ~0.3 s, never a step. No camera bob while running (VALORANT keeps it level).
var VF_CAM={y:0,v:0,air:false};
function vfCamDip(dt){const P=player,C=VF_CAM;if(!P||P.hp<=0){C.y=C.v=0;C.air=false;return 0;}if(C.air&&!P.air)C.v-=.9*Math.min(1,P.landImpact||.5);C.air=!!P.air;const w=13.4;let left=Math.min(.1,Math.max(0,dt));while(left>1e-6){const h=Math.min(left,1/240);C.v+=(-w*w*C.y-2*w*C.v)*h;C.y+=C.v*h;left-=h;}if(Math.abs(C.y)<1e-5&&Math.abs(C.v)<1e-4)C.y=C.v=0;return Math.max(-.04,Math.min(0,C.y));}
var VF_VIEW={scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(55,1,.015,10),phase:0,lastAir:false,land:0,swayX:0,swayY:0,bob:0,ready:false};
VF_VIEW.scene.add(new THREE.HemisphereLight(0xffffff,0x8a95a5,1.7));{const light=new THREE.DirectionalLight(0xffffff,.9);light.position.set(-1,3,2);VF_VIEW.scene.add(light);}
// Every renderer owns its own draw function. Rebind after AA/quality recreation;
// retaining a function bound to a disposed renderer breaks the viewmodel layer.
function vfBindRenderer(r){if(r.userData&&r.userData.vfBound)return;r.userData=r.userData||{};r.userData.vfBound=true;const draw=r.render.bind(r);r.render=function(s,c){const world=s===scene&&c===camera;if(world){r.info.autoReset=false;r.info.reset();}const result=draw(s,c),F=XV.fp;if(world){VF.worldDraw={...r.info.render};if(typeof VF_WARMQ!=='undefined'&&VF_WARMQ.length)vfWarmFlush(r,draw);}if(s===scene&&c===camera&&(F&&F.root.visible&&running&&player&&player.hp>0&&!paused||vfSpecView())){const auto=r.autoClear;r.autoClear=false;r.clearDepth();VF_VIEW.camera.aspect=camera.aspect;VF_VIEW.camera.updateProjectionMatrix();draw(VF_VIEW.scene,VF_VIEW.camera);r.autoClear=auto;}return result;};}
var VF_WARMQ=[]; // viewmodel rigs to warm on the next world frame (vfWarm / vfWarmFlush below)
// A spectated teammate's first-person rig (spectate_runtime.js XSPV.F) draws in this layer too, while the player is dead.
function vfSpecView(){const S=typeof XSPV!=='undefined'&&XSPV?XSPV.F:null;return !!(S&&S.root.visible&&S.root.parent===VF_VIEW.scene&&running&&!paused);}
vfBindRenderer(renderer);
{const remake=xRemake;xRemake=function(){remake();vfBindRenderer(renderer);};}

// A fast velocity response and a slightly delayed one produce a small inertial handoff on a stop/reversal.
// Integrate the two filters together analytically: their response is identical at 30/60/144 Hz for the same velocity.
function vfViewDrift(V,axis,target,dt){const fast=V[axis]||0,lag=V[axis+'Lag']||0,a=30,b=18,ea=Math.exp(-a*dt),eb=Math.exp(-b*dt);V[axis]=target+(fast-target)*ea;V[axis+'Lag']=target+(lag-target)*eb+b*(fast-target)*(ea-eb)/(b-a);return V[axis]-V[axis+'Lag'];}
// Underdamped spring in closed form, so a kick decays identically at 30 / 60 / 144 / 240 Hz (zeta < 1 overshoots = jelly,
// zeta = 1 eases flat). S[key] is the position, S[key + 'v'] the velocity, both in the caller's units.
function vfSpring(S,key,z,w,dt){if(!(dt>1e-9))return;const x=S[key]||0,v=S[key+'v']||0;if(z<1){const wd=w*Math.sqrt(1-z*z),e=Math.exp(-z*w*dt),c=Math.cos(wd*dt),si=Math.sin(wd*dt);S[key]=e*(x*c+(v+z*w*x)/wd*si);S[key+'v']=e*(v*c-(w*w*x+z*w*v)/wd*si);}else{const e=Math.exp(-w*dt),k=v+w*x;S[key]=(x+k*dt)*e;S[key+'v']=(v-w*k*dt)*e;}}
function vfViewTick(F,dt){const P=player,V=VF_VIEW;if(!F||!P)return;dt=Math.max(0,Math.min(.1,dt||0));
 if(V.owner!==P||V.dead&&P.hp>0){V.owner=P;V.lastAir=!!P.air;V.phase=V.land=V.landT=V.bob=V.swayX=V.swayY=V.moveX=V.moveXLag=V.moveZ=V.moveZLag=0;V.hY=V.hYv=V.hP=V.hPv=V.hA=V.hR=V.hRv=0;}V.dead=P.hp<=0;
 if(F.root.parent!==V.scene){if(F.root.parent)F.root.parent.remove(F.root);V.scene.add(F.root);}const air=!!P.air,impact=Math.min(1,P.landImpact||.5);
 // VALORANT's viewmodel hangs off the camera on a soft spring: takeoff and landing leave the hands behind (they dip, wobble
 // past rest and settle), which is the jelly in a jump. The kick is a velocity, so its size never depends on the frame rate.
 if(V.lastAir!==air){if(air){const sp=Math.min(1,Math.abs(P.vy||0)/6.902);V.hYv-=.55*sp;V.hPv+=.45*sp;V.hRv+=(P.vx||0)*.01*sp;}else{V.hYv-=1.8*impact;V.hPv-=1.6*impact;V.hRv-=(P.vx||0)*.01*impact;V.landT=Math.min(1,impact);}}V.lastAir=air;V.landT=VF.model.damp(V.landT||0,0,10,dt);V.land=VF.model.damp(V.land,V.landT,30,dt);
 // The hands trail the body in the air: the spring anchor follows vertical speed (rising = hands low, falling = they float
 // up) and the spring relaxes onto the new anchor instead of snapping, so the gun drifts through the apex.
 const anchor=air?Math.max(-.022,Math.min(.022,-(P.vy||0)*.0032)):0;V.hY-=(anchor-(V.hA||0));V.hA=anchor;vfSpring(V,'hY',.38,16,dt);vfSpring(V,'hP',.37,14,dt);vfSpring(V,'hR',.4,13,dt);const speed=Math.hypot(P.vx||0,P.vz||0),target=!P.air?Math.min(1,speed/5.4):0;V.bob=VF.model.damp(V.bob,target,16,dt);V.phase+=speed*dt*Math.PI/1.85;/* one bob per footfall (upstream fix): footsteps every 1.85 m; the old 3.4 rad/m bobbed twice per step */
 // Use measured movement in the camera's basis, so pressing into a wall cannot sway a stationary gun.
 const cy=Math.cos(yaw),sy=Math.sin(yaw),side=Math.max(-1,Math.min(1,((P.vx||0)*cy-(P.vz||0)*sy)/5.4)),forward=Math.max(-1,Math.min(1,(-(P.vx||0)*sy-(P.vz||0)*cy)/5.4)),sideLag=vfViewDrift(V,'moveX',side,dt),forwardLag=vfViewDrift(V,'moveZ',forward,dt);
 V.swayX=VF.model.damp(V.swayX,Math.max(-1,Math.min(1,VM.sx||0)),18,dt);V.swayY=VF.model.damp(V.swayY,Math.max(-1,Math.min(1,VM.sy||0)),18,dt);const k=Math.max(0,Math.min(1,xAD.k||0)),handling=1-.8*k;
 // The world camera stays level. The native animation owns recoil/equip/reload; this is a restrained root offset.
 F.root.scale.setScalar(1);F.root.position.copy(F.origin);F.root.position.x+=.045+handling*(-V.swayX*.01-V.moveX*.005-sideLag*.009+Math.sin(V.phase)*.003*V.bob); F.root.position.y-=.035+handling*(Math.abs(Math.cos(V.phase))*.004*V.bob+V.land*.010);
 F.root.position.y+=handling*((V.hA||0)+(V.hY||0)-Math.abs(forwardLag)*.003);F.root.position.z+=handling*(V.moveZ*.002+forwardLag*.004);F.root.rotation.set(handling*(-V.swayY*.007+forwardLag*.003+(V.hP||0)),Math.PI/2-handling*V.swayX*.008,handling*Math.max(-.012,Math.min(.012,-V.swayX*.01-V.moveX*.006-sideLag*.012+Math.sin(V.phase)*.002*V.bob))+(V.hR||0));
 if(k>0){F.root.updateMatrixWorld(true);if(!vfAdsAlign(F,k)){const optic=F.vfOptic!==undefined?F.vfOptic:(F.vfOptic=F.ws.getObjectByName('Reflex')||F.ws.getObjectByName('Scope')||null);if(optic){const p=optic.getWorldPosition(VFA.p);F.root.position.x-=p.x*k;F.root.position.y-=(p.y+.025)*k;}else{F.root.position.x-=.12*k;F.root.position.y+=.045*k;}}if(!vfAdsEye(F,k))F.root.position.z+=.07*k;}
 vfAdsHolo(F,k);vfAdsScope(F,k);
}
// ADS sight alignment (feel lane, 2026-12-03). The viewmodel pass camera sits at the view-scene origin looking down -Z, so view-scene
// world space IS camera space. VALORANT's weapon rig carries a ScopeTarget bone on every ADS optic (GN_RedDot_S0 on Vandal / Phantom /
// Bulldog / Guardian / Spectre / Stinger / Ares / Odin): the eye point behind the lens, oriented along the sight line. At full ADS the
// sight line must be the camera's forward ray: rear point and front point both project to the screen centre, no roll. The old pass
// only translated the receiver's 'Reflex' bone (+ a 2.5 cm guess) toward the centre, so the idle pose's yaw / pitch / cant stayed:
// the gun read as slightly rotated and off-axis. Here the root is rotated about the sight point by the slerp (k) of the rotation that
// takes the sight's forward / up axes onto the camera's, then translated so the sight point lands on the centre ray (depth untouched).
// The sight's own forward / up axes are found once per rig: forward = the ScopeTarget-local axis nearest the muzzle direction, up = the
// local axis nearest the camera's up (orthogonal to forward), both snapped to the bone's axes so the authored sight line is used exactly.
var VFA={p:new THREE.Vector3(),a:new THREE.Vector3(),b:new THREE.Vector3(),c:new THREE.Vector3(),m:new THREE.Matrix4(),q:new THREE.Quaternion(),i:new THREE.Quaternion(),r:new THREE.Quaternion()};
function vfAxisSnap(v){const ax=Math.abs(v.x),ay=Math.abs(v.y),az=Math.abs(v.z);return ax>=ay&&ax>=az?new THREE.Vector3(Math.sign(v.x),0,0):ay>=az?new THREE.Vector3(0,Math.sign(v.y),0):new THREE.Vector3(0,0,Math.sign(v.z));}
function vfAdsSight(F){if(F.vfSight!==undefined)return F.vfSight;const S=F.ws&&(F.ws.getObjectByName('ScopeTarget')||F.ws.getObjectByName('ScopeTargetSocket'))||null;
 if(!S){F.vfSight=null;return null;}const M=F.ws.getObjectByName('MuzzlePoint')||F.ws.getObjectByName('Muzzle')||F.ws.getObjectByName('BarrelSocket');if(!M){F.vfSight=null;return null;}
 F.root.updateMatrixWorld(true);const o=S.getWorldPosition(new THREE.Vector3()),f=vfAxisSnap(S.worldToLocal(M.getWorldPosition(new THREE.Vector3())).normalize());
 const u0=S.worldToLocal(o.clone().add(new THREE.Vector3(0,1,0))).normalize();u0.addScaledVector(f,-u0.dot(f));const u=vfAxisSnap(u0);if(Math.abs(u.dot(f))>.5){F.vfSight=null;return null;}
 return F.vfSight={S,f,u};}
function vfAdsAlign(F,k){const A=vfAdsSight(F);if(!A)return false;const S=A.S,p=VFA.p,fw=VFA.a,up=VFA.b,rt=VFA.c;
 S.getWorldPosition(p);S.localToWorld(fw.copy(A.f).multiplyScalar(.2)).sub(p).normalize();S.localToWorld(up.copy(A.u).multiplyScalar(.2)).sub(p);up.addScaledVector(fw,-up.dot(fw)).normalize();rt.crossVectors(fw,up);
 VFA.m.makeBasis(rt,up,fw.negate()).transpose();VFA.r.setFromRotationMatrix(VFA.m);VFA.q.copy(VFA.i).slerp(VFA.r,k);
 const R=F.root;R.position.sub(p).applyQuaternion(VFA.q).add(p);R.quaternion.premultiply(VFA.q);R.updateMatrixWorld(true);S.getWorldPosition(p);R.position.x-=p.x*k;R.position.y-=p.y*k;R.updateMatrixWorld(true);return true;}
// Warden 2x scope (guns lane 2026-12-03, Jeff: "warden scope isn't right"). VALORANT's Warden ADS looks THROUGH its scope: the rear
// lens fills the view (radius ~0.58 of the screen height in a 1196-row frame, qa/feel/ref/web/warden_scoped.jpg), the scope's own
// housing rings it, the world beyond stays at full brightness (no dark tunnel) and a black reticle sits in the glass: an open centre,
// a thin cross bar either side with three ticks, a thin drop line with a short foot below, thick posts at the four lens edges, no dot.
// Before: the Warden's ScopeTargetSocket sits 0.14 m under the scope axis, so the align put the eye inside the receiver (black
// screen) under the 2x tunnel. Now: a rig whose optic carries a Glass lens (the Warden only: BattleRifle_S0_Glass_MI) is centred
// on the lens axis and pulled back to the eye relief that gives that lens size; the glass fades clear; #xAdsW draws the reticle on
// the projected lens. Snipers keep their 2D lens (#scope, gun hidden).
var VFW={p:new THREE.Vector3(),q:new THREE.Vector3(),on:0,el:null,t:null,o:null,cr:0};
function vfAdsGlass(F){if(F.vfGlass!==undefined)return F.vfGlass;let g=null;F.ws.traverse(o=>{if(!g&&o.isMesh&&!o.isSkinnedMesh&&[].concat(o.material).some(m=>m&&/BattleRifle_S0_Glass/.test(m.name)))g=o;});
 if(!g)return F.vfGlass=null;if(!g.geometry.boundingBox)g.geometry.computeBoundingBox();const b=g.geometry.boundingBox,c=b.getCenter(new THREE.Vector3()),z=b.getSize(new THREE.Vector3()),ax=z.x>=z.y&&z.x>=z.z?'x':z.y>=z.z?'y':'z',r=(z.x+z.y+z.z-z[ax])/4;
 const a=c.clone(),e=c.clone();a[ax]-=z[ax]/2;e[ax]+=z[ax]/2;return F.vfGlass={g,mats:[].concat(g.material).filter(m=>/Glass/.test(m.name)),a,e,r,rear:null};}
function vfAdsEye(F,k){const G=vfAdsGlass(F);if(!G)return false;const R=F.root,p=VFW.p,cam=VF_VIEW.camera;R.updateMatrixWorld(true);
 if(!G.rear){const pa=G.g.localToWorld(VFW.q.copy(G.a)).z,pe=G.g.localToWorld(VFW.q.copy(G.e)).z;G.rear=pa>pe?G.a:G.e;} // the lens end nearer the eye
 const d=G.r/(1.154*Math.tan(cam.fov*Math.PI/360));G.g.localToWorld(p.copy(G.rear));R.position.x-=p.x*k;R.position.y-=p.y*k;R.position.z+=(-d-p.z)*k;R.updateMatrixWorld(true);
 const op=k<.05?1:Math.max(.06,1-k*1.1);for(const m of G.mats)if(m.opacity!==op)m.opacity=op;return true;}
function vfAdsScope(F,k){const el=VFW.el||(VFW.el=document.getElementById('xAdsW'));if(!el)return;const G=k>.6&&F.root.visible?vfAdsGlass(F):null,cr=document.getElementById('cross'),full=!!G&&k>.92;
 if(VFW.hid&&(VFW.hid!==F||!full)){VFW.hid.sc.visible=true;VFW.hid=null;} // the rig shows again below full scope / on a swap
 if(!G){if(VFW.on){VFW.on=0;VFW.o=VFW.t=null;VFW.f=0;el.className='hud';el.style.display='none';el.style.opacity='0';}if(VFW.cr){VFW.cr=0;if(cr)cr.style.visibility='';}return;}
 const cam=VF_VIEW.camera,p=G.g.localToWorld(VFW.p.copy(G.rear)),v=VFW.q.copy(p).project(cam),x=Math.round((v.x+1)*innerWidth*5)/10,y=Math.round((1-v.y)*innerHeight*5)/10,rp=Math.round(G.r/Math.max(1e-4,-p.z)/Math.tan(cam.fov*Math.PI/360)*innerHeight/2);
 if(!VFW.on){VFW.on=1;el.style.display='block';}const t='translate3d('+x+'px,'+y+'px,0) scale('+(rp/100)+')',op=String(Math.round(Math.min(1,(k-.6)/.32)*100)/100);if(VFW.t!==t){VFW.t=t;el.style.transform=t;}if(VFW.o!==op){VFW.o=op;el.style.opacity=op;}
 // Fully scoped: the 3D scope's inner tube would fill the lens (no render-to-texture lens here), so the rig is hidden and the overlay
 // draws the eyepiece housing ring around the clear lens - as the snipers' #scope does - with the scope's two amber tritium marks.
 if(VFW.f!==(full?1:0)){VFW.f=full?1:0;el.className=full?'hud f':'hud';}if(full&&!VFW.hid){F.sc.visible=false;VFW.hid=F;}
 if(!VFW.cr){VFW.cr=1;if(cr)cr.style.visibility='hidden';}} // the reticle replaces the crosshair while scoped (reference frame shows none)
// The holo frame (#xAdsH) is drawn only for the GN_RedDot_S0 optic (a 'Lens' bone beside ScopeTarget; the Warden's scope and the snipers
// have none), at the lens' projection through the viewmodel camera, fading in over the last 60 % of the ADS ease (k .4 -> 1).
function vfAdsHolo(F,k){const el=VFA.el||(VFA.el=document.getElementById('xAdsH'));if(!el)return;const A=k>.4&&F.root.visible?vfAdsSight(F):null,L=A?(A.L!==undefined?A.L:(A.L=F.ws.getObjectByName('Lens')||null)):null;
 if(!L){if(VFA.on){VFA.on=0;VFA.o=VFA.t=null;el.style.display='none';el.style.opacity='0';}return;}const o=Math.min(1,(k-.4)/.6),v=L.getWorldPosition(VFA.p).project(VF_VIEW.camera),x=Math.round((v.x+1)*innerWidth*5)/10,y=Math.round((1-v.y)*innerHeight*5)/10;
 if(!VFA.on){VFA.on=1;el.style.display='block';}const t='translate3d('+x+'px,'+y+'px,0)',op=String(Math.round(o*100)/100);if(VFA.t!==t){VFA.t=t;el.style.transform=t;}if(VFA.o!==op){VFA.o=op;el.style.opacity=op;}}
// Preload the selected loadout to reduce fallback frames during weapon switches.
var VF_RIGS=new Map(),VF_PENDING=new Map();{const load=xvFPLoad;xvFPLoad=function(ag,w){const key=xvFPKey(ag,w);if(VF_RIGS.has(key)){const F=VF_RIGS.get(key);VF_RIGS.delete(key);VF_RIGS.set(key,F);return Promise.resolve(F);}if(VF_PENDING.has(key))return VF_PENDING.get(key);const pending=load(ag,w).then(F=>{VF_RIGS.set(key,F);while(VF_RIGS.size>6){const [k,old]=VF_RIGS.entries().next().value;if(old===XV.fp){VF_RIGS.delete(k);VF_RIGS.set(k,old);continue;}VF_RIGS.delete(k);vfDisposeRig(old);}return F;}).finally(()=>VF_PENDING.delete(key));VF_PENDING.set(key,pending);return pending;};}
// Spikes (drawcalls; program count 46 -> 51 mid-match): the viewmodel pass draws VF_VIEW.scene under its own two lights, so
// its programs differ from the world's and were linked on the first frame a viewmodel showed - mid-match. vfWarm queues
// every viewmodel built so far (load warm-up, xPrecompile) or one that just finished building (xvFPGet); the next world
// frame draws the queued rigs once in the viewmodel pass, each hidden part shown, scissored to one pixel, right after the
// world (vfWarmFlush): programs are linked with the pass's exact state and every texture is uploaded by that draw, never
// on the frame the rig first shows. No renderer.compile outside the frame: a synchronous compile from a timer / promise
// mid-match blocked the page while Chromium's memory climbed past 5 GB (SwiftShader, Ascent OOM).
function vfWarm(r,only){const add=R=>{if(R&&!VF_WARMQ.includes(R))VF_WARMQ.push(R);};
  if(only){add(only.root);}else{try{for(const F of XVFP.c.values())if(F&&F.root)add(F.root);}catch(e){}try{for(const F of VF_RIGS.values())if(F&&F.root)add(F.root);}catch(e){}try{if(XV.fp&&XV.fp.root)add(XV.fp.root);}catch(e){}}
  return VF_WARMQ.length;}
function vfWarmFlush(r,draw){const V=VF_VIEW.scene,roots=VF_WARMQ.splice(0),add=[],hid=[],cul=[];let n=0;
  for(const R of roots)if(R.parent!==V){add.push([R,R.parent,R.visible,R.parent?R.parent.children.indexOf(R):-1]);V.add(R);R.visible=true;}
  // a weapon glTF queued by the loading gate (xvFPPreload) keeps its frustum culling (its rigs turn it off): off for this draw
  const phw=typeof xWsPh==='function'&&xWsPh();V.traverse(o=>{if(!o.visible&&o!==V){if(phw)return;hid.push(o);o.visible=true;}if(o.isMesh){n++;if(o.frustumCulled){cul.push(o);o.frustumCulled=false;}}});
  const sc=r.getScissor(new THREE.Vector4()),st=r.getScissorTest(),auto=r.autoClear;
  try{r.autoClear=false;r.setScissorTest(true);r.setScissor(0,0,1,1);VF_VIEW.camera.aspect=camera.aspect;VF_VIEW.camera.updateProjectionMatrix();draw(V,VF_VIEW.camera);}catch(e){console.warn('viewmodel warmup',e);}
  finally{r.setScissor(sc);r.setScissorTest(st);r.autoClear=auto;}
  for(const o of hid)o.visible=false;for(const o of cul)o.frustumCulled=true;for(let i=add.length-1;i>=0;i--){const [R,p,v,k]=add[i];V.remove(R);R.visible=v;if(p){p.add(R);p.children.pop();p.children.splice(k,0,R);}}return n;}
{const get=xvFPGet;xvFPGet=function(){const P=get.apply(this,arguments);return P&&P.then?P.then(F=>{try{if(F&&F.root&&!F.vfWarm){F.vfWarm=1;vfWarm(null,F);}}catch(e){}return F;}):P;};}
function vfDisposeRig(F){if(F.root.parent)F.root.parent.remove(F.root);F.am.stopAllAction();F.gm.stopAllAction();F.root.traverse(o=>{if(o.isMesh)[].concat(o.material||[]).forEach(m=>m.dispose());});}
xvFPClear=function(F){if(!F)return;if(F.root.parent)F.root.parent.remove(F.root);F.root.visible=false;F.am.stopAllAction();F.gm.stopAllAction();};
{const tick=xvFPTick;xvFPTick=function(dt){tick(dt);const F=XV.fp;if(!F)return;vfViewTick(F,dt);if(F.root.visible){if(!F.kind)xvFPPlay(F,VM.sw>0?'equip':'idle');if(VF.prefetch!==F.ag){VF.prefetch=F.ag;for(const w of ['Knife',mode==='five'?(FV.sec||'Classic'):'Classic',mode==='five'?(FV.pri||'Vandal'):'Vandal'])if(w!==F.w)xvFPLoad(F.ag,w).catch(()=>{});}}
 // Timer-driven native reloads also work in the practice range.
 const reload=mode==='aim'?AM.rl:mode==='duel'?du.reload:reloading;if(reload>0)xvFPPlay(F,'reload',1-reload*xStimK()/vfProfile(F.w).reloadTimeSeconds);else if(F.kind==='equip'&&VM.sw>0)xvFPPlay(F,'equip',1-VM.sw/Math.max(.001,VM.swT||xEq(F.w)));else if(F.kind!=='idle'&&F.age>F.duration)xvFPPlay(F,'idle');};}
// Same-weapon equips (buying, respawning, draw cancellation) restart the native equip animation too.
{const tick=vmTick;vmTick=function(dt){VF.time+=dt;const w=vfWeapon(),changed=VF.drawWeapon!==w,redraw=VM.sw>(VF.drawRemaining||0)+.001;if(changed){VF.drawWeapon=w;VM.sw=VM.swT=xEq(w);VF.sequence=VF.bloom=0;VF.shot=-10;}if((changed||redraw)&&XV.fp&&XV.fp.w===w){XV.fp.kind=null;xvFPPlay(XV.fp,'equip');}const prev=XV.fp;tick(dt);if(XV.fp&&XV.fp!==prev){XV.fp.kind=null;xvFPPlay(XV.fp,VM.sw>0?'equip':'idle',VM.sw>0?1-VM.sw/VM.swT:0);}if(XV.fp&&XV.fp.root.parent===camera)VF_VIEW.scene.add(XV.fp.root);VF.drawRemaining=VM.sw;};}
{const fire=duelShoot;duelShoot=function(){if(VM.sw>0)return;return fire.apply(this,arguments);};}
window.xValorantFeel={state:VF,view:VF_VIEW,cam:VF_CAM,camDip:vfCamDip,model:VF.model,weapon:vfWeapon,profile:vfProfile};
// ---- END VALORANT FEEL ----
