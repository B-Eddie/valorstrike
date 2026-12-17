// ---- BOT VARIETY ----
// Native-map 5v5 bots stop moving as one blob: per-round plans (own spot inside the site, one lurker on the other site,
// staggered starts by personality, shuffled defender sites with spread holds), lane-varied routes from the shared
// vendor/bot-routes.cjs (seeded per bot and round, penalised where teammates already walk) and teammate spacing while
// moving. Combat, the carrier's plant goal, retakes/defuses and dropped-Spike pickups keep their exact goals.
// Human-like decisions (vendor/bot-brain.cjs, the same module the server bots use; inlined after BotRoutes): a stable
// per-bot personality for the match, a reaction drawn per fight (180-320 ms around the bot's mean, scaled by difficulty),
// crosshair error that settles while tracking, round strategies (attack: default / execute / rush / split / fake / lurk /
// slow; defence: standard / stack / retake / aggressive), defenders rotating on information, a team economy call.
// Seeded: window.xBotSeed fixes the match seed (tests); otherwise a fresh one each match.
var XBV={k:'',plans:new Map(),oth:[],sv:[0,0],budget:{f:-1,n:0},seed:0,fresh:false,brains:new Map(),strat:new Map(),log:{a:[],d:[]},info:null,infoF:-1,call:{}};
function xbvSeed(){if(window.xBotSeed!=null)return window.xBotSeed>>>0;if(FV.you+FV.them===0){if(!XBV.fresh){XBV.fresh=true;XBV.seed=(Math.random()*4294967296)>>>0;XBV.brains.clear();XBV.log={a:[],d:[]};}}else XBV.fresh=false;return XBV.seed;}
function xbBrain(u){if(!u||!window.BotBrain)return null;const sd=xbvSeed();if(u.brain&&u.brainS===sd)return u.brain;const k=(u.name||'')+'|'+sd;let b=XBV.brains.get(k);if(!b){b=BotBrain.personality(BotBrain.hash(k));XBV.brains.set(k,b);}u.brainS=sd;return u.brain=b;}
function xbRand(u){return u.xbr||(u.xbr=BotRoutes.rng(BotRoutes.hash((u.name||'')+'|r|'+xbvSeed()+'|'+xbvKey())));}
// a new fight: reaction (s), crosshair error (smaller when the crosshair was already on the angle), stand-still time before strafing.
// ctx (enemy bots, bots-human-1): {off: |view - enemy| rad, e0y: view minus enemy yaw (signed), d: m, flashed} -> the human aim
// model shared with the server (BotBrain.reaction with off-angle / flash costs, aimPlan flick from where the bot was looking,
// aimHeight body spot, recoilPull, discipline: a sloppy fight fires before the counter-strafe has stopped it).
function xbLvl(){try{return S&&S.diff||'normal';}catch(e){return 'normal';}}
function xbEngage(u,pre,ctx){const B=xbBrain(u);if(!B){u.rtE=.26;u.xhE=null;u.stand=.35;u.xbAP=null;return;}const r=xbRand(u);
 if(ctx){u.bn=0;u.xbTrk=null;/* a new fight (bot-gun): no burst left over from the last one fires before this flick (allies kept u.bn across targets / lost sight: first shots 0.5+ rad off the crosshair), and the tracking lag starts from this fight's target motion (u.xbTrk kept the last bearing it saw the target at: a re-peek read the jump as a 3 rad/s crossing -> 0.1-0.17 rad lag on the first shots) */const L=xbLvl(),k=(BotBrain.LEVEL[L]||BotBrain.LEVEL.normal).rt;u.rtE=BotBrain.reaction(B,r,{pre:!!pre,off:ctx.off,flashed:!!ctx.flashed,postKill:xbNow()-(u.xKillT==null?-1e9:u.xKillT)<BotBrain.TRADE.focus});/* lane-botfeel2: right after its own kill the next fight reacts TRADE.lag late (= server) */u.xhE=BotBrain.crosshair(B,r,!!pre);
  u.xbSpot=BotBrain.aimHeight(B,r,L);const d=ctx.d||15,h=BotBrain.AIM_H[u.xbSpot]||1.3,p0=u.xhpA&&Number.isFinite(u.xhpP)?u.xhpP:BotBrain.idlePitch(B);/* bug 8: the crosshair's pitch at first sight - a held corner's head height (xhpYaw), else level at the idle pitch - against the aim point on the enemy's real floor (ctx.dy) */u.xbAP=BotBrain.aimPlan(B,r,ctx.e0y||0,p0-Math.atan2(h-1.6+(ctx.dy||0),d),d,{start:u.rtE*k,level:L});
  u.xbPull=BotBrain.recoilPull(B,L);u.xbSl=r()>BotBrain.discipline(B,L);u.stand=B.stand*(.8+r()*.4);u.rtX=1;return;}
 u.rtE=BotBrain.reaction(B,r);u.xhE=BotBrain.crosshair(B,r,!!pre);u.xbAP=null;u.rtX=0;u.stand=B.stand*(.8+r()*.4);}
// reaction gate in ms for difficulty D (normal = the bot's own 180-320 ms draw; +150 ms when it was not pre-aimed). With the
// human aim model (rtX) the draw already holds the off-angle cost.
function xbRt(u,D){const k=(D&&D.rt?D.rt:260)/260;return ((u.rtE||.26)*1000+(u.pre||u.rtX?0:150))*k;}
// A new trigger pull's length and the pause after it (bots-tune-1): BotBrain.firePattern, the server's tap / burst / spray
// mix by range band (semi-auto guns tap); b.xbPz = the pause in s (scaled by the difficulty's cd in the base loop).
function xbBurst(u,d,W){const B=window.BotBrain&&xbBrain(u);if(!B){u.xbPz=null;return d>20?3+Math.floor(Math.random()*3):6+Math.floor(Math.random()*5);}
 const f=BotBrain.firePattern(B,xbRand(u),d,!(W&&W.semi),!!(u.xAdOn&&u.xAd&&!u.xbSl));if(f.adad)u.xAd.mb=1;/* lane-adad: a disciplined ADAD fight (xFight) at mid range fires 2-3 round bursts, the leg after each the other way (= server trigger) */u.xbPz=f.pause;u.xbPat=f.kind;return f.shots;}
// Visible yaw while fighting: the planned flick (min-jerk, overshoot, correction) at the bot's own turn rate, not a snap.
function xbFaceAim(u,want,dt){const B=xbBrain(u);if(!B||!u.xbAP||!u.g)return want;const e=BotBrain.aimAt(u.xbAP,u.see||0,XB_E);return BotBrain.turnStep(B,u.g.rotation.y,want+e[0],dt,u.xTurnSt||(u.xTurnSt={v:0})).yaw;}
// A new trigger pull: once the bot believes it is on target (end of its flick / correction) or the crosshair passes close.
// The error is the drawn view's (bot-gun, = server: u.look vs the target): yaw u.g.rotation.y against the bearing xbView last
// steered toward (u.xbTrk.vw), so a view still behind the plan (turn rate / tracking lag) holds the pull - was the plan's
// own error, and first bullets left up to 0.15 rad off mid-turn.
function xbReady(u,d){if(!u.xbAP)return true;const e=BotBrain.aimAt(u.xbAP,u.see||0,XB_E),S=u.xbTrk,ey=S&&S.vw!=null&&u.g?Math.atan2(Math.sin(u.g.rotation.y-S.vw),Math.cos(u.g.rotation.y-S.vw)):e[0];return BotBrain.readyToFire(u.xbAP,Math.hypot(ey,e[1]),d,u.see||0);}
// The bot's crosshair (bot-gun, user 2026-10-29: "their aim is like purposely bad ... the bullet is [not] coming out of the
// right place ... their shots aren't going to their crosshair"). One direction is the bot's view: its yaw (u.g.rotation.y,
// what the third-person body / gun and the spectator's first-person camera use) and its pitch (u.xbVP -> u.xaim, read by
// xObsPitch and the third-person gun pitch). xbView steers it every frame of a fight: toward the fight's body spot
// (head / neck / chest on the target's real height, crouch lowers it) plus the planned human flick error
// (BotBrain.aimAt: reaction, min-jerk flick, overshoot, correction, resting error that keeps settling while tracking) minus
// the tracking lag on a target moving across the view (BotBrain.trackLag / trackTurn, from the target's angular speed),
// through the bot's own turn rate / hand acceleration (BotBrain.turnStep). xbShot then fires along THAT view: spread +
// the spray recoil (bSpread: the server's motor spread + bloom + recoil, after the server bot's pull) are the only things between the crosshair
// and the bullet. Was: the shot built its own direction from the target (plan error, lag, spot) while the visible yaw was
// a separate turn-limited copy and the pitch aimed at the eye / chest regardless of the plan, and the tracer (bfxBot) was
// a random ray along the body's facing from the hip, level - so neither the spectator's crosshair nor the tracer showed
// where the shot went. u.xbLS keeps the last shot's eye ray (origin, direction, length) for the tracer.
function xbEye(u,o){const q=u.g.position;o.x=q.x;o.y=(q.y||0)+1.6;o.z=q.z;return o;}
const XB_EO={x:0,y:0,z:0};let XB_PR=null,XB_PU=null;
function xbView(u,t,tx,ty,tz,tch,dt){const B=xbBrain(u);if(!B||!u.xbAP||!u.g)return false;const o=xbEye(u,XB_EO),dx=tx-o.x,dz=tz-o.z,d=Math.hypot(dx,dz)||.01,see=u.see||u.ts||0;
 const e=BotBrain.aimAt(u.xbAP,see,XB_E),want=Math.atan2(dx,dz),tm=performance.now()/1000;
 const S=u.xbTrk&&u.xbTrk.tg===t?u.xbTrk:(u.xbTrk={tg:t});let w=0;if(S.vw!=null&&dt>0){const r=Math.atan2(Math.sin(want-S.vw),Math.cos(want-S.vw))/dt;S.av=(S.av==null?r:S.av+(r-S.av)*Math.min(1,dt*12));w=S.av;}S.vw=want;
 const lg=Math.max(-3,Math.min(3,w))*BotBrain.trackLag(B,see)+BotBrain.trackTurn(B,S,w,tm);u.xLag=lg;/* the crosshair runs behind a target crossing the view; a direction change is seen late */
 const tr=u.xTurnSt||(u.xTurnSt={v:0});u.g.rotation.y=BotBrain.turnStep(B,u.g.rotation.y,want+e[0]-lg,dt||.016,tr).yaw;
 const h=BotBrain.AIM_H[u.xbSpot]||1.3,sy=(ty||0)+h-(tch||0)*h/1.8;u.xbVP=Math.atan2(sy-o.y,d)+e[1];
 const A=u.xaim||(u.xaim={x:0,y:0,z:1}),cp=Math.cos(u.xbVP),ry=u.g.rotation.y;A.x=Math.sin(ry)*cp;A.y=Math.sin(u.xbVP);A.z=Math.cos(ry)*cp;u.xaimOn=true;return true;}
// One shot along the bot's crosshair (xbView): spread + the spray climb this bot does not pull down, then tested against
// the server's hit volumes (BotBrain.hitPart) at the target. Returns 'head' | 'body' | 'legs' | null (miss), undefined when
// the bot has no human aim model (the old fallback in the fire loops).
function xbShot(u,tg,from,w,W,d,D){const B=xbBrain(u);if(!B||!u.xbAP)return undefined;const t=tg.t,pl=t===player,fy=pl?(player.y||0):t&&t.g?t.g.position.y:0,ch=pl?(player.ch||0):t&&t.cr?.28:0;
 const o=xbEye(u,XB_EO),ry=u.g.rotation.y,vp=Number.isFinite(u.xbVP)?u.xbVP:0,cp=Math.cos(vp),aim=(XB_AIM||(XB_AIM=new THREE.Vector3())).set(Math.sin(ry)*cp,Math.sin(vp),Math.cos(ry)*cp);
 const S=u.xsp,tm=performance.now()/1000,rc=u.xbPull&&S&&S.lastWeapon===w&&tm-(S.shot??-9)<.3?u.xbPull*BotBrain.sprayFade(S.sequence||0):0;if(rc){/* the recoil pull of the server bot (Simulation.bot: its view drops rc x the spray's recoilY and leans .6 rc x recoilX against the drift, rc = BotBrain.sprayPull = recoilPull x sprayFade, while the last shot is < 0.3 s old) */const r=(XB_PR||(XB_PR=new THREE.Vector3())).set(-aim.z,0,aim.x);if(r.lengthSq()<1e-9)r.set(1,0,0);r.normalize();const q=(XB_PU||(XB_PU=new THREE.Vector3())).crossVectors(r,aim).normalize(),kx=-.6*rc*(S.recoilX||0),ky=-rc*(S.recoilY||0);aim.x+=r.x*kx+q.x*ky;aim.y+=r.y*kx+q.y*ky;aim.z+=r.z*kx+q.z*ky;aim.normalize();}bSpread(u,w,W,aim,d,D);/* then the server's gun (index.html bSpread = simulation fire: Motor spread + bloom + spray recoil) */
 const L=u.xbLS||(u.xbLS={o:{x:0,y:0,z:0},d:{x:0,y:0,z:1},len:0,at:-1,hit:null});L.o.x=o.x;L.o.y=o.y;L.o.z=o.z;L.d.x=aim.x;L.d.y=aim.y;L.d.z=aim.z;L.at=performance.now();L.hit=null;
 const dx=tg.x-o.x,dz=tg.z-o.z,ah=Math.hypot(aim.x,aim.z)||1e-6,s=(dx*aim.x+dz*aim.z)/ah;if(s<=0){L.len=80;if(u.xbTrP){u.xbTrP=0;xbTracer(u);}return null;}const k2=s/ah,qx=o.x+aim.x*k2,qy=o.y+aim.y*k2,qz=o.z+aim.z*k2;
 const lat=Math.hypot(qx-tg.x,qz-tg.z);let part=BotBrain.hitPart(lat,qy-fy,ch);L.hit=part;L.len=part?Math.hypot(qx-o.x,qy-o.y,qz-o.z):80;
 if(u.xbTrP){u.xbTrP=0;xbTracer(u);if(part&&L.hit===null)part=null;/* a wall before the body stopped it */}if(part&&pl)u._xSeen=performance.now();return part;}
// The tracer of a fight shot (bfxBot runs from SFX.at, before the loop calls xbShot): deferred to the end of xbShot and
// drawn from the third-person gun's muzzle (u.xm.gun: MuzzlePoint / the template's -Z bore end) to where the eye ray of
// the shot ends - on the target's hit volume, else the first wall along it (bullet hole / Lotus wall as before) - so the
// tracer leaves the gun and lands where the spectator's crosshair + spread put it.
function xbTrDefer(u){if(!u||u.nt||!u.xbAP||u.bsW||!((u.see||0)>0||(u.ts||0)>0)||typeof xbShot!=='function')return false;u.xbTrP=1;return true;}
var XB_TR=null;
function xbMuzzle(u,out){try{const M=u.xm,g=M&&M.gun;if(!g||!g.matrixWorld)return null;const ud=g.userData||{};out.set(0,Number.isFinite(ud.my)?ud.my:0,Number.isFinite(ud.mz)?ud.mz:-.5);g.updateWorldMatrix(true,false);g.localToWorld(out);return Number.isFinite(out.x)&&Number.isFinite(out.y)&&Number.isFinite(out.z)?out:null;}catch(e){return null;}}
// Spectating this bot: the screen shows its first-person rig (XSPV.F, drawn in VF_VIEW with its own 55 degree camera), not the
// third-person gun the tracer used to leave from (hidden, at the hip / hand, so the bullet looked detached from the gun). The rig's muzzle
// is projected through the viewmodel camera and put back on the world camera's ray 0.6 m ahead of the eye: it leaves the muzzle you see.
var XB_SM=null;
function xbSpecMuzzle(u,out){try{const S=typeof XSPV!=='undefined'?XSPV:null,F=S&&S.F;if(!F||!F.ws||!F.root||!F.root.visible||F.root.parent!==VF_VIEW.scene||typeof xspvTarget!=='function'||xspvTarget()!==u)return null;
 const M=F.ws.getObjectByName('MuzzlePoint')||F.ws.getObjectByName('Muzzle')||F.ws.getObjectByName('BarrelSocket');if(!M)return null;
 const T=XB_SM||(XB_SM=new THREE.Vector3());VF_VIEW.scene.updateMatrixWorld(true);VF_VIEW.camera.updateMatrixWorld(true);M.getWorldPosition(T);T.project(VF_VIEW.camera);
 if(!(Math.abs(T.x)<1.5&&Math.abs(T.y)<1.5))return null;camera.updateMatrixWorld(true);out.set(T.x,T.y,.5).unproject(camera);const c=camera.position;out.sub(c).normalize().multiplyScalar(.6).add(c);
 return Number.isFinite(out.x)&&Number.isFinite(out.y)&&Number.isFinite(out.z)?out:null;}catch(e){return null;}}
function xbTracer(u){const L=u.xbLS;if(!L)return;const T=XB_TR||(XB_TR={m:new THREE.Vector3(),o:new THREE.Vector3(),d:new THREE.Vector3(),e:new THREE.Vector3(),dir:new THREE.Vector3(),rc:new THREE.Raycaster(),hl:typeof xRayPool==='function'?xRayPool([]):[]});/* lane-adad: hit list pooled (xRayPool), tracer direction in scratch (bFx copies both) - was a Vector3 + native hits per bot shot */
 T.o.set(L.o.x,L.o.y,L.o.z);T.d.set(L.d.x,L.d.y,L.d.z);let len=L.net?L.len:L.hit?L.len:80,h=null;
 if(L.net){try{T.rc.set(T.o,T.d);T.rc.near=0;T.rc.far=len+.3;T.hl.length=0;for(const x of T.rc.intersectObjects(solids,true,T.hl)){const ud=x.object&&x.object.userData;if(ud&&(ud.bot||ud.aim))continue;if(Math.abs(x.distance-len)<.5){h=x;len=x.distance;}break;}}catch(e){h=null;}}
 else try{T.rc.set(T.o,T.d);T.rc.near=0;T.rc.far=len;T.hl.length=0;for(const x of T.rc.intersectObjects(solids,true,T.hl)){const ud=x.object&&x.object.userData;if(ud&&(ud.bot||ud.aim))continue;if(L.hit&&x.distance>len-.35)break;h=x;break;}if(h){len=h.distance;L.hit=null;}}catch(e){h=null;}
 T.e.copy(T.o).addScaledVector(T.d,len);const m=xbSpecMuzzle(u,T.m)||xbMuzzle(u,T.m)||T.m.copy(T.o);const dir=T.dir.copy(T.e).sub(m),dl=dir.length()||1e-6;dir.multiplyScalar(1/dl);L.mz=[m.x,m.y,m.z];L.end=[T.e.x,T.e.y,T.e.z];
 try{bFx(m,dir,h||undefined,dl);}catch(e){}
 if(L.net)return;
 try{if(h&&typeof xBotWall==='function')xBotWall(u,T.o,T.d,h);}catch(e){}
 try{if(typeof LG!=='undefined'&&LG.on&&typeof xLBotWallDmg==='function')xLBotWallDmg(T.o,T.d,len,30);}catch(e){}}
// Online: a remote unit's shot as the server fired it ('s' event + direction + reach, simulation.js fire): the tracer from
// its drawn third-person muzzle to its drawn eye + that ray (the spectator's camera sits at that eye looking along the
// server's view), a bullet hole where the ray ends on a wall. Knife swings draw none.
function xbNetTracer(u){const N=u.nShot;N.on=0;if(!(N.len>0)||N.w==='Knife'||N.w==='Blade Storm')return N.w==='Knife';const q=u.g.position,ch=u.cr?.45:0;
 const L=u.xbLS||(u.xbLS={o:{x:0,y:0,z:0},d:{x:0,y:0,z:1},len:0,at:-1,hit:null});L.o.x=q.x;L.o.y=(q.y||0)+1.6-ch;L.o.z=q.z;const dl=Math.hypot(N.d[0],N.d[1],N.d[2])||1;L.d.x=N.d[0]/dl;L.d.y=N.d[1]/dl;L.d.z=N.d[2]/dl;L.len=N.len;L.hit=null;L.net=1;L.at=performance.now();xbTracer(u);L.net=0;return true;}
var XB_AIM=null; // scratch vector, made on first use (the block also runs without THREE in tests)
const XB_E=[0,0];
// settle the crosshair error onto a shot direction (yaw around up, pitch on y), scaled by the difficulty aim error
// + tracking lag (BotBrain.trackLag, as the server): the shot runs behind a target that moves across the crosshair (the aim
// yaw's turn rate since the bot's previous shot times the lag), so strafing targets get missed until the crosshair catches up
function xbAimErr(u,aim,D){if(!u||!u.xhE)return;const B=xbBrain(u);if(!B)return;const e=BotBrain.crosshairAt(u.xhE,B,u.see||u.ts||0,XB_E),k=D&&D.ae?D.ae/1.3:1,hl=Math.hypot(aim.x,aim.z)||1,hx=-aim.z/hl,hz=aim.x/hl;
 const yaw=Math.atan2(aim.x,aim.z),t=performance.now()/1000;let lg=0;if(u.xaT!=null&&t>u.xaT&&t-u.xaT<.5){const w=Math.atan2(Math.sin(yaw-u.xaY),Math.cos(yaw-u.xaY))/(t-u.xaT);lg=Math.max(-3,Math.min(3,w))*BotBrain.trackLag(B,u.see||u.ts||0);}u.xaY=yaw;u.xaT=t;u.xLag=lg;
 aim.x+=hx*(e[0]*k+lg);aim.z+=hz*(e[0]*k+lg);aim.y+=e[1]*k;aim.normalize();}
/* hitch 2a: the key string is rebuilt only when one of its four parts changes (was a new string per call, several calls per bot per frame) */
function xbvKey(){const a=FV.you,b=FV.them,c=FV.map,d=FV.atk?1:0,M=xbvKey.m||(xbvKey.m={a:null,b:null,c:null,d:null,s:null});if(M.s===null||M.a!==a||M.b!==b||M.c!==c||M.d!==d){M.a=a;M.b=b;M.c=c;M.d=d;M.s=a+'|'+b+'|'+c+'|'+d;}return M.s;}
function xbvTeamTaken(team,u,field){const out=[];for(const v of team){if(v===u)continue;const q=XBV.plans.get(v);if(q&&q[field])out.push(q[field]);}return out;}
// one spread standing spot near a site centre; null when the nav has nothing better than the centre itself
function xbvSpot(C,center,taken,rand,o){const i=BotRoutes.spot(C.nav,center,taken,rand,Object.assign({ok:j=>!C.playable||!!C.playable[j]},o));if(i<0)return null;const p=C.nav.nodes[i];return [p[0],p[1],p[2]];}
// Team strategy for the round (shared BotBrain decisions); a bot carrier is sent to the strategy's site.
function xbvStrat(team,atk,C){
 const k=xbvKey()+'|'+(atk?'a':'d');let S=XBV.strat.get(k);if(S)return S;
 const SS=C?C.meta.sites:SITES,names=Object.keys(SS).filter(n=>/^[ABC]$/.test(n)),seed=BotRoutes.hash(xbvSeed()+'|'+k),log=XBV.log[atk?'a':'d'],s=FV.sp;
 const plan=atk?BotBrain.attackPlan(seed,names,{last:log.slice(-4)}):BotBrain.defensePlan(seed,names,{last:log.slice(-4)});
 const order=team.slice().sort((a,b)=>BotRoutes.hash((a.name||'')+'|'+k)-BotRoutes.hash((b.name||'')+'|'+k)),R=BotBrain.roles(plan,order.length,seed^0x9e3779b9,atk,names,atk?order.indexOf(s.c):-1),roles=new Map();
 order.forEach((v,i)=>roles.set(v,R[i]));log.push({type:plan.type,site:plan.site||plan.stack});if(log.length>8)log.shift();
 if(atk&&s&&s.st==='carry'&&s.c&&s.c!==player&&SS[plan.site])s.site=plan.site;
 S={plan,roles};XBV.strat.set(k,S);if(XBV.strat.size>8)XBV.strat.delete(XBV.strat.keys().next().value);return S;
}
function xbvPlan(u,team,atk,C){
 const k=xbvKey();if(XBV.k!==k){XBV.k=k;XBV.plans.clear();}
 let P=XBV.plans.get(u);if(P)return P;
 const per=u.per||{ag:.5,fl:.5,sd:.5},seed=BotRoutes.hash((u.name||'')+'|'+k+'|'+xbvSeed()),rand=BotRoutes.rng(seed),names=Object.keys(C.meta.sites),S=xbvStrat(team,atk,C);
 const role=S.roles.get(u)||{site:atk?FV.sp.site:names[0],stages:[],delay:0};
 P={seed,rand,go:0,lurk:!!role.lurk,site:role.site,spot:null,post:null,post0:null,role,strat:S.plan.type,stages:(role.stages||[]).map(g=>Object.assign({pt:null},g)),atk,rotD:(BotBrain.RESPOND.delay[0]+rand()*(BotBrain.RESPOND.delay[1]-BotBrain.RESPOND.delay[0]))*1000}; // rotation delay 1.5-4 s (bots-spread-1, as the server)
 XBV.plans.set(u,P);
 // staggered start: the role's delay, a little longer for cautious players (ms)
 P.delay=atk?((role.delay||0)+(1-per.ag)*.6+rand()*.3)*1000:0;
 if(P.lurk){P.lurkSite=role.stages[0].site;P.lurkUntil=100-role.stages[0].until;}
 if(C.meta.sites[P.site])P.spot=xbvSpot(C,xbvSiteCenter(C,P.site,atk),xbvTeamTaken(team,u,'spot'),rand,atk?{rMin:2,rMax:10,gap:4.5}:role.offAngle?{rMin:6,rMax:14,gap:4}:{rMin:2,rMax:10,gap:4});
 P.spotSite=P.site;return P;
}
// A staged position: the point part of the way along the nav path from the team's spawn (or the other team's) to a site or
// 'mid' (the map's middle, xbvMid), `back` m short of it (an entry, its trade partner and an execute line share one path
// and stand GAP m apart along it), kept off the teammates' stage points (bots-spread-1, as the server's stageNode).
function xbvStage(C,u,g,P){
 if(g.pt!==null)return g.pt;g.pt=false;if(g.site==='mid'&&g.avoid&&g.alt){const m=xbvMid(C),c=C.meta.sites[g.avoid];if(m&&c&&Math.hypot(m[0]-c[0],m[2]-c[2])<20)g.site=g.alt;} // the middle is the plan's own site (Haven / Lotus B): map control goes the other way
 if(typeof nmPath!=='function'||!(g.site==='mid'||C.meta.sites[g.site]))return false;
 const N=C.nav.nodes,ok=j=>!C.playable||!!C.playable[j],snap=(p,r)=>BotRoutes.spot(C.nav,p,[],P.rand,{rMin:0,rMax:r,gap:0,ok}),pos=u.g.position;
 const base=g.from==='atk'?C.meta.attacker:g.from==='def'?C.meta.defender:P.atk!=null?(P.atk?C.meta.attacker:C.meta.defender):[pos.x,pos.y,pos.z],a=snap(base,4),b=snap(xbvSiteCenter(C,g.site,true),4);if(a<0||b<0)return false;
 const path=g.from==='atk'?nmPath(C,b,a):nmPath(C,a,b);if(!path||path.length<2)return false;
 let L=0;for(let k=1;k<path.length;k++)L+=Math.hypot(N[path[k]][0]-N[path[k-1]][0],N[path[k]][2]-N[path[k-1]][2]);
 const back=g.back||0,want=g.from==='atk'?Math.min(L,L*g.frac+back):Math.max(0,L*g.frac-back);
 let d=0,k=1;for(;k<path.length;k++){d+=Math.hypot(N[path[k]][0]-N[path[k-1]][0],N[path[k]][2]-N[path[k-1]][2]);if(d>=want)break;}
 const taken=[];for(const [v,Q] of XBV.plans)if(v!==u&&Q.atk===P.atk&&Q.stages)for(const h of Q.stages)if(h.pt)taken.push(h.pt);
 const n=N[path[Math.min(k,path.length-1)]],q=BotRoutes.spot(C.nav,n,taken,P.rand,{rMin:0,rMax:2,gap:2.5,ok}),m=q>=0?N[q]:n;return g.pt=[m[0],m[1],m[2]];
}
// The map's middle (BotBrain.midPoint of the A / B / C sites and both spawns), snapped to a playable nav node; cached per map.
function xbvMid(C){if(C._botMid)return C._botMid;const S={};for(const k of Object.keys(C.meta.sites))if(/^[ABC]$/.test(k))S[k]=C.meta.sites[k];const p=BotBrain.midPoint(S,C.meta.attacker,C.meta.defender),N=C.nav.nodes;let b=-1,bd=Infinity;
 for(let i=0;i<N.length;i++){if(C.playable&&!C.playable[i])continue;const n=N[i],v=Math.hypot(n[0]-p[0],n[2]-p[2])+Math.abs(n[1]-p[1])*3;if(v<bd){bd=v;b=i;}}return C._botMid=b>=0?[N[b][0],N[b][1],N[b][2]]:p;}
// Who rotates on information (as the server's rotates): rotation-eligible defenders (never an anchor; mid / rotator / push /
// retake players always, supports from another site), the BotBrain.RESPOND.rotate nearest to the site, chosen once per site.
function xbvRotLoose(R){return R.slot==='mid'||R.slot==='rot'||R.slot==='push'||R.slot==='retake';}
function xbvRot(team,u,P,I,C){const R=P.role;if(!R||!R.rotator||(!xbvRotLoose(R)&&P.site===I.site))return false;
 if(I.rotK!==I.site){I.rotK=I.site;const c=C.meta.sites[I.site],list=[];for(let k=0;k<team.length;k++){const v=team[k];if(!v||!v.alive||!v.g||v===player)continue;const Q=xbvPlan(v,team,false,C),R2=Q.role;if(!R2||!R2.rotator||(!xbvRotLoose(R2)&&Q.site===I.site))continue;const q=v.g.position;list.push({id:k,d:c?Math.hypot(q.x-c[0],q.z-c[2]):0,v});}
  const go=BotBrain.nearest(list,BotBrain.RESPOND.rotate);I.rot=new Set(list.filter(e=>go.has(e.id)).map(e=>e.v));(XBV.rlog||(XBV.rlog=[])).push({site:I.site,n:I.rot.size,of:list.length});if(XBV.rlog.length>200)XBV.rlog.shift();}
 return I.rot.has(u);}
// Defender information: an enemy seen or heard within 16 m of a site (once per frame); rotators rotate after their delay.
function xbvInfo(team,C){
 const k=xbvKey();if(XBV.info&&XBV.info.k!==k)XBV.info=null;if(XBV.infoF===XNF)return XBV.info;XBV.infoF=XNF;
 for(const d of team){if(!d||!d.alive)continue;let p=null;if(d.see>0){const t=d.xTt||d.xTg;p=t&&(t.g?t.g.position:t);}if(!p&&d.hearT>0&&d.hear)p={x:d.hear[0],z:d.hear[1]};if(!p)continue;
  for(const n of Object.keys(C.meta.sites)){const c=C.meta.sites[n];if(Math.hypot(p.x-c[0],p.z-c[2])<16){const now=performance.now();if(!XBV.info||(XBV.info.site!==n&&now>XBV.info.at+6000))XBV.info={k,site:n,at:now};if(XBV.info.site===n){XBV.info.x=p.x;XBV.info.z=p.z;}break;}}}
 return XBV.info;
}
function xbvSiteCenter(C,name,atk){if(name==='mid')return xbvMid(C);const g=atk&&C.siteGoals&&C.siteGoals[name],p=C.meta.sites[name];return g?[g[0],p[1],g[1]]:[p[0],p[1],p[2]];}
{const goal=xGoal;xGoal=function(u,team,atk,out){
 const C=typeof nmActive==='function'&&nmActive(),s=FV.sp;
 if(!C||mode!=='five'||FV.dm||!window.BotRoutes||!s||!u||!u.g||!C.meta||!C.meta.sites)return goal.apply(this,arguments);
 if(atk&&s.st==='plant'){ // post-plant: spread spots around the Spike instead of one stack
  const P=xbvPlan(u,team,atk,C);if(!P.post||P.post0!==s.x+','+s.z){P.post0=s.x+','+s.z;P.post=xbvSpot(C,[s.x,s.y||u.g.position.y,s.z],xbvTeamTaken(team,u,'post'),P.rand,{rMin:3,rMax:9,gap:3.5});}
  return P.post?x2(out,P.post[0],P.post[2]):goal.apply(this,arguments);}
 if(s.st==='plant'||s.st==='drop'||(atk&&s.st!=='carry'))return goal.apply(this,arguments); // retake/defuse, pickups: exact goals
 const P=xbvPlan(u,team,atk,C),now=performance.now(),p=u.g.position,rt=100-timeLeft;let st=null;for(const g of P.stages)if(rt<g.until){st=g;break;}
 if(atk&&u===s.c){const q=st&&xbvStage(C,u,st,P);return q?x2(out,q[0],q[2]):goal.apply(this,arguments);} // the carrier: staged with its group, then the exact plant goal
 if(!P.go)P.go=now+(P.delay||0);if(now<P.go)return x2(out,p.x,p.z); // staggered start: hold at spawn
 let site=atk?s.site:P.site;
 if(!atk){let I=xbvInfo(team,C);if(!I&&s.seen){if(!s.seenI||s.seenI.site!==s.seen||s.seenI.k!==xbvKey())s.seenI={k:xbvKey(),site:s.seen,at:now};I=s.seenI;}
  if(I&&I.site&&xbvRot(team,u,P,I,C)&&now>=I.at+P.rotD){site=I.site;st=null;P.rotSite=site;}} // only the nearest RESPOND.rotate eligible defenders answer information, after their delay; the rest hold their areas
 if(st){const q=xbvStage(C,u,st,P);if(q)return x2(out,q[0],q[2]);} // default / fake / lurk / split / aggressive-push positions
 if(!C.meta.sites[site])return goal.apply(this,arguments);
 if(P.spotSite!==site){P.spotSite=site;P.spot=xbvSpot(C,xbvSiteCenter(C,site,atk),xbvTeamTaken(team,u,'spot'),P.rand,atk?{rMin:2,rMax:10,gap:4.5}:{rMin:2,rMax:10,gap:4});}
 return P.spot?x2(out,P.spot[0],P.spot[2]):goal.apply(this,arguments);
};}
// Lane-varied routes: nmNext's A* result is re-routed once per goal through BotRoutes.route (seeded per bot and round,
// penalised along teammates' routes) and followed from the cache until the goal changes or the unit leaves it.
// the index of the node of path (from i0 to i1) nearest to node s, within r m and on its floor; -1 if none
function xbvOnPath(N,path,s,i0,i1,r){const q=N[s];let k=-1,bd=r;for(let j=i0;j<Math.min(path.length,i1);j++){const n=N[path[j]],d=Math.hypot(n[0]-q[0],n[2]-q[2]);if(d<bd&&Math.abs(n[1]-q[1])<1.2){bd=d;k=j;}}return k;}
function xbvPath(C,u,s,e,banned,base){
 const now=performance.now(),N=C.nav.nodes,v=u.xvr;
 if(v&&v.e===e&&v.C===C&&v.k===XBV.k&&now<v.until){
  let k=v.path.indexOf(s,v.i);if(k<0)k=xbvOnPath(N,v.path,s,Math.max(0,v.i-6),v.i+14,2.5);/* a few nodes back too: a body pushed back by spacing stays on its lane */
  if(k>=0&&(!banned||!banned.size||v.path.slice(k,k+2).length<2||!banned.has(v.path[k]+'>'+v.path[k+1]))){v.i=k;return v.path.slice(k);}
 }
 const path=base(C,s,e,banned);if(path.length<4)return path;
 if(XBV.budget.f!==XNF){XBV.budget.f=XNF;XBV.budget.n=0;}if(XBV.budget.n>=2){/* over budget: keep the lane already chosen for this goal (returning the plain A* here and the varied lane next time flip-flopped a bot between two routes: Breeze defender ramp) */if(v&&v.e===e&&v.C===C&&v.k===XBV.k){const k=xbvOnPath(N,v.path,s,0,v.path.length,4);if(k>=0){v.i=k;return v.path.slice(k);}}return path;}XBV.budget.n++; // at most two varied re-routes per frame
 const team=bots.includes(u)?bots:allies,peers=[];for(const t of team)if(t!==u&&t.alive&&t.xvr&&t.xvr.k===XBV.k)peers.push({path:t.xvr.path.slice(t.xvr.i)});
 const r0=BotRoutes.route(C.nav,path,(u.name||'')+'|'+XBV.k+'|'+e,peers,null,banned,typeof nmClimbOk==='function'?(a,b)=>N[b][1]-N[a][1]<=.321||nmClimbOk(C,a,b):null),r=typeof xjlLane==='function'?xjlLane(C,path,r0):r0; // the instinct climb rule, as nmPath; no jump (JUMP LINKS) the A* route did not have
 u.xvr={e,C,k:XBV.k,path:r,i:0,until:now+12000};return r.slice();
}
if(typeof nmPath==='function'&&typeof nmNext==='function'){/* native maps present (page harnesses strip them) */const np=nmPath;let cur=null;nmPath=function(C,s,e,banned){return cur&&window.BotRoutes?xbvPath(C,cur,s,e,banned,np):np.apply(this,arguments);};
 const nn=nmNext;nmNext=function(C,u,gx,gz){const prev=cur;cur=mode==='five'&&!FV.dm&&u&&u!==player&&!(u.see>0)?u:null;try{return nn.apply(this,arguments);}finally{cur=prev;}};}
// Teammate spacing while walking (not while fighting): soft steer away from teammates closer than 1.8 m.
{const sm=xSmV;xSmV=function(u,dt,vx,vz,speed){
 if((vx||vz)&&!(u.see>0)&&window.BotRoutes&&running&&mode==='five'&&typeof nmActive==='function'&&nmActive()){
  const team=bots.indexOf(u)>=0?bots:allies,o=XBV.oth;o.length=0;for(const t of team)if(t!==u&&t.alive&&t.g)o.push(t.g.position);if(team===allies&&player&&player.hp>0)o.push(player);
  if(o.length){const r=BotRoutes.steer(u.g.position,o,vx,vz,team.indexOf(u),1.8,XBV.sv);vx=r[0];vz=r[1];}
  // trade spacing (bots-spread-1, as the server): a moving teammate a few metres ahead on the same heading -> ease off to
  // walking pace until the gap opens, so an execute walks in a line ~3 m apart instead of nose to tail (not the carrier, not in
  // the buy phase: the barrier line-up keeps its own spacing)
  if(window.BotBrain&&!(FV.buy>0)&&!(FV.sp&&FV.sp.c===u)){const M=XBV.fm||(XBV.fm=[]);M.length=0;for(const t of team)if(t!==u&&t.alive&&t.g&&(t.spd||0)>1)M.push([t.g.position.x,t.g.position.z,performance.now()-(t.xFol||-1e9)<300?9:t.spd]);/* a mate held back by its own follow counts as running */if(M.length){const k=BotBrain.follow(u.g.position.x,u.g.position.z,vx,vz,M);if(k<1){vx*=k;vz*=k;u.xFol=performance.now();}}}}
 return sm.call(this,u,dt,vx,vz,speed);};}
// Trades (bots-spread-1, as the server's botSense): when a teammate dies, the mates within BotBrain.TRADE.range m whose
// BotBrain.onMateDeath draw says trade - of the BotBrain.RESPOND.trade nearest (mates already trading / pushing count; a
// near mate whose draw says no is not replaced by a farther one) - push the killer's spot for 4 s, the second one GAP m to the side of it; everyone else holds where they stand facing the
// fight for 1.2 s (was: every mate within 15 m ran at the killer's spot, so one pick pulled the whole team into one clump).
// lane-botfeel2 (= server): the killer is the one the killfeed names (u.xKb, stamped by kill / allyDie below; else the enemy
// nearest the body), and each trader gets its spot as a 'heard' memory (it comes round the corner pre-aimed on it); the
// draw, not distance alone, picks who goes (was: the two nearest within 15 m always). Native-map / scripted 5v5 with BotBrain only.
if(typeof xTradeChk==='function'){const tc0=xTradeChk;xTradeChk=function(team,foes,live){
 if(!window.BotBrain||mode!=='five'||FV.dm)return tc0.apply(this,arguments);const now=performance.now(),T=XBV.tq||(XBV.tq=[0,0]);
 for(let i=0;i<team.length;i++){const u=team[i];
  if(u.wasA&&!u.alive){const q=u.g.position;let kx=0,kz=0,has=false,kd=1e9,kn=null,kf=null;
  if(u.xKb!=null)for(let j=0;j<foes.length;j++){const f=foes[j],t=live?f:f.t;if(live&&!f.alive)continue;if(t&&(t===player?u.xKb==='You':t.name===u.xKb)){kn=f;break;}}
   for(let j=0;j<foes.length;j++){const f=foes[j];if(live&&!f.alive)continue;if(kn&&f!==kn)continue;const fx=live?f.g.position.x:f.x,fz=live?f.g.position.z:f.z,d=Math.hypot(fx-q.x,fz-q.z);if(d<kd){kd=d;kx=fx;kz=fz;has=true;kf=f;}}
   const kt=kf?(live?kf:kf.t):null,kId=kt?(kt===player?'player':kt.name):null;
   if(has){const near=[];let busy=0,al=0,fl=0;for(let j=0;j<team.length;j++)if(team[j].alive)al++;for(let j=0;j<foes.length;j++)if(!live||foes[j].alive)fl++;/* bots-human-4: enemies alive, as the server's foesLeft (spike.js onMateDeath): outnumbered -> less trading */for(let j=0;j<team.length;j++){const m=team[j];if(!m.alive||m===u)continue;if(m.trT>0){busy++;continue;}const d=Math.hypot(m.g.position.x-q.x,m.g.position.z-q.z),B=xbBrain(m);
     if(d<BotBrain.TRADE.range&&(!B||BotBrain.onMateDeath(B,xbTrRand(m),d,al,fl)==='trade'))near.push({id:j,d,m});else if(d<BotBrain.TRADE.range)near.push({id:j,d,m,no:1});}
    const g0=BotBrain.nearest(near,BotBrain.RESPOND.trade-busy),go=new Set(near.filter(c=>!c.no&&g0.has(c.id)).map(c=>c.id));/* the nearest mates are the ones who can trade; one whose draw says no is not replaced by a farther one (no extra bodies on the contact) */let k=busy;near.sort((a,b)=>a.d-b.d);
    for(const c of near){const m=c.m;if(go.has(c.id)){const t=BotBrain.tradeSpot(k++,m.g.position.x,m.g.position.z,kx,kz,T);m.tr=[t[0],t[1]];m.trT=4;m.np=null;m.xHold=null;if(kId)BotBrain.memNote(xbMem(m),kId,kx,(kt&&kt.g?kt.g.position.y:0)||0,kz,xbNow(),'heard');}
     else{m.xHold={until:now+1200,x:kx,z:kz};m.hear=m.hear||[0,0];m.hear[0]=kx;m.hear[1]=kz;m.hearT=Math.max(m.hearT||0,1.2);}}
    (XBV.tlog||(XBV.tlog=[])).push({n:near.length,go:go.size});if(XBV.tlog.length>200)XBV.tlog.shift();}}
  u.wasA=u.alive;}};}
// Stable personalities: the per-round xPer roll keeps its lane offset, aggression / flank / strafe rhythm come from the
// bot's match personality, so a bot plays like itself every round.
if(typeof fSpawn==='function'){const fs0=fSpawn;fSpawn=function(){const r=fs0.apply(this,arguments);try{if(window.BotBrain&&mode==='five'&&!FV.dm)for(const u of bots.concat(allies)){const B=xbBrain(u);if(B&&u.per){u.per.ag=Math.max(.15,B.aggression);u.per.fl=Math.min(.99,(B.seed%1000)/1000*.6+B.patience*.4);u.per.cd=.7+B.strafeRhythm;}}}catch(e){}return r;};}
// Team economy: one call per team and round (pistol / full / half / force / eco / save from the team's credits and loss
// streak). Pistol / eco / save rounds buy small (Ghost, Sheriff, Frenzy, Stinger, light armor) or nothing; full / half /
// force keep the varied shop above. Hosted seats, Swiftplay / custom buys and missing economy entries pass straight through.
if(typeof fBotBuy==='function'){const fb0=fBotBuy;fBotBuy=function(n){
 const s=FV.bs&&FV.bs[n];if(!s||!window.BotBrain||mode!=='five'||FV.dm||(typeof srOn==='function'&&srOn())||(typeof mp5H==='function'&&mp5H())||typeof F_MATES==='undefined')return fb0.apply(this,arguments);
 const mates=F_MATES.includes(n),team=mates?F_MATES:F_EN,key=xbvKey()+'|'+(mates?1:0);
 if(!XBV.call[mates]||XBV.call[mates].k!==key){const cr=team.map(m=>FV.bs[m]?FV.bs[m].cr:800),rd=FV.you+FV.them+1;XBV.call[mates]={k:key,c:BotBrain.teamBuy(cr,(mates?FV.lsY:FV.lsT)||0,rd,BotRoutes.rng(BotRoutes.hash(xbvSeed()+'|buy|'+key)),12)};}
 const call=XBV.call[mates].c;if(call!=='pistol'&&call!=='eco'&&call!=='save')return fb0.apply(this,arguments);
 if(!s.alive){s.w='Classic';s.arm=0;s.rgn=undefined;}const c0=s.cr,def=mates?!FV.atk:FV.atk,B=xbBrain({name:n})||BotBrain.personality(BotRoutes.hash(n));
 if(s.w==='Classic'){const b=BotBrain.buyFor(call,s.cr,B,BotRoutes.rng(BotRoutes.hash(xbvSeed()+'|'+n+'|'+key)),def),cost={Ghost:500,Sheriff:800,Frenzy:450,Stinger:1100};
  for(const w of [b.weapon,b.side])if(w&&cost[w]&&s.cr>=cost[w]){s.cr-=cost[w];s.w=w;}
  if(b.armor==='light'&&(s.arm||0)<25&&s.cr>=400){s.cr-=400;s.arm=25;s.rgn=undefined;}}
 try{xBBuy(n,s);}catch(e){}try{sbSpend(n,c0-s.cr);}catch(e){}return s;};}
// Plan utility ("use utility before entry", BotBrain.utility, as the server): attackers keep smokes / recon / Fault Line
// for the execute and throw them toward the site just before it (utility-first plans only; lurkers stay quiet), the fake
// group throws its utility at the fake site, post-plant Killjoy hides her Nanoswarms on the Spike and Raze shells it when a
// defender comes for it, defenders delay a push on their site (smoke / flash toward the attackers, Boom Bot after them)
// and flash / recon before a retake. Each cast is the kit's existing bot cast (xBUse charges, enSmoke / xBFlash /
// recon bolt / xKnPlace / xRzShells): no ability values change. Native-map 5v5 only; other modes keep the old triggers.
// ---- Caster-agnostic executor (bots-human-5) ----
// BotBrain.UTILT / utilClass is every agent's C / Q / E as a utility CLASS, and the plan (BotBrain.utility) asks for a class,
// never for one agent's ability. An agent that has its own offline cast keeps it (XBV_CAST); every other agent goes through the
// shared effects below - a smoke, a flash, a slow or damage zone, a concuss, a reveal, a trap, a sight-blocking wall - which take
// the caster's team and hit only its enemies. Before this, only the 12 original agents had an offline cast path at all and the 18
// added agents' kits carried their own type names ('cove', 'mpulse', 'prowler', 'snapbite', ...), so their bots asked for utility
// all round and the request died in the executor (work/probe_bot_utility.cjs, Ascent seed 3: 484 intents, 4 casts).
const XBV_CAST={Phoenix:{fire:()=>typeof xBHotHands==='function'&&xBHotHands,wall:()=>typeof xBBlaze==='function'&&xBBlaze},Sage:{slow:()=>typeof xBSlowOrb==='function'&&xBSlowOrb,wall:()=>typeof xBBarrier==='function'&&xBBarrier},Sova:{shock:()=>typeof xBShock==='function'&&xBShock},
 Omen:{flash:()=>typeof xBParanoia==='function'&&xBParanoia},Cypher:{smoke:()=>typeof xBCage==='function'&&xBCage},Skye:{drone:()=>typeof xBTrail==='function'&&xBTrail},Killjoy:{turret:()=>typeof xBTurret==='function'&&xBTurret}};
const XBV_NM={smoke:'Smoke',flash:'Flash',slow:'Slow Orb',stun:'Concuss',wall:'Wall',fire:'Molly',frag:'Grenade',shock:'Shock Bolt',recon:'Recon',drone:'Drone',trap:'Trap',pull:'Pull',decoy:'Decoy',heal:'Heal'};
const XBV_ERR={n:0,last:''};
function xbuAl(b){return allies.indexOf(b)>=0;} // the caster is on the player's team
function xbuFoes(b){return xbuAl(b)?bots:allies;} // the caster's enemy BOTS (the player is checked apart)
// the floor under (x, z) on the caster's level: xFy's third argument is the height it searches down from, so a fixed 1.2 found
// the lower floor under any raised area (Ascent's spawns, sites, mid) and the effects' level checks then missed everyone there
function xbuFloor(x,z,b){let y=0;const ref=b&&b.g&&Number.isFinite(b.g.position.y)?b.g.position.y+1.2:1.2;try{y=xFy(x,z,ref);}catch(e){}return Number.isFinite(y)?y:0;}
function xbuInSight(x,y,z,q){try{return los(new THREE.Vector3(x,y+1.5,z),new THREE.Vector3(q.x,(q.y||0)+1.2,q.z));}catch(e){return true;}}
// a concuss: the caster's enemies in the radius and in its sight (no stun through a wall), the player too when the caster is an
// enemy bot - never the caster's own mates (the team-aware half of "an enemy bot's flash blinds the player, not its teammates")
function xbuConcuss(b,x,z,r,s){const y=xbuFloor(x,z,b);let n=0;
 for(const t of xbuFoes(b)){if(!t||t.alive===false||!t.g)continue;const q=t.g.position;if(Math.hypot(q.x-x,q.z-z)>r||Math.abs((q.y||0)-y)>3.5)continue;if(!xbuInSight(x,y,z,q))continue;xConcuss(t,s);n++;}
 if(!xbuAl(b)&&player.hp>0&&Math.hypot(player.x-x,player.z-z)<=r&&Math.abs((player.y||0)-y)<=3.5&&xbuInSight(x,y,z,player))try{xConcuss(player,s);n++;}catch(e){} // the player as the bots: in the radius, on the floor's level and in sight (no stun through a wall)
 return n;}
// a slow field: the shared J.slz list (7 s, half speed for whoever walks into it, as Sage's Slow Orb and the server's SLOW_ORB)
function xbuSlowFx(b,x,z,r){const y=xbuFloor(x,z,b),m=new THREE.Mesh(slowGeo,slowMat());m.rotation.x=-Math.PI/2;m.position.set(x,y+0.05,z);m.scale.setScalar((r||3.5)/3.5);scene.add(m);
 (J.slz||(J.slz=[])).push({m,p:m.position,t:7,own:b});try{SFX.ab("slow",m.position);}catch(e){}return true;}
// a damage zone (a molly): 8 s of damage at a point, the caster's enemies only (xAoe carries the caster's team + friendly fire)
const XBZONE=[];
function xbuZone(b,x,z,nm,dps,t,fall){const y=xbuFloor(x,z,b),m=jM(zoneGeo,fireMat(0xff8a3a,0.35));m.rotation.x=-Math.PI/2;m.position.set(x,y+0.06,z);m.scale.setScalar(1.2);scene.add(m);
 XBZONE.push({m,x,y,z,r:3.2,dps,own:b,t:t||8,nm,fall});return true;}
function xbuZoneTick(dt){if(!XBZONE.length)return;for(let i=XBZONE.length-1;i>=0;i--){const z=XBZONE[i];
 if(!((z.t-=dt)>0)||!running||!z.own||!z.own.alive){try{jRel(z.m);}catch(e){}XBZONE.splice(i,1);continue;}
 try{const k=Math.min(dt,.2);xAoe(z.own,{x:z.x,y:z.y,z:z.z},z.r,z.dps*k,z.nm,z.fall?(d)=>z.fall(d)*k:undefined);}catch(e){}}} /* z.fall(d) is a damage PER SECOND by distance (xAoe uses fall(d) as the whole hit): without the *k a bot molly dealt 8-55 per 60 Hz tick, so the player died in 3 ticks */
// a reveal (Sova / Fade / Tez / Cypher cameras, a drone): the caster's team learns where the enemies it can see are - a 'seen'
// memory in every one of its bots, which is what they act on (no omniscience: the same memory a sighting writes)
function xbuReveal(b,x,z,r){const y=xbuFloor(x,z,b),team=xbuAl(b)?allies:bots;let n=0;
 for(const t of xbuFoes(b)){if(!t||t.alive===false||!t.g)continue;const q=t.g.position;if(Math.hypot(q.x-x,q.z-z)>r||Math.abs((q.y||0)-y)>6)continue;if(!xbuInSight(x,y,z,q))continue;n++;
  try{for(const m of team)if(m&&m.alive){const k=t===player?'player':t.name;BotBrain.memNote(xbMem(m),k,q.x,q.y||0,q.z,xbNow(),'seen');}}catch(e){}}
 // the player is not in xbuFoes (bots only): an enemy bot's reveal finds the player too, under the same radius / level / sight rules
 if(!xbuAl(b)&&player.hp>0&&Math.hypot(player.x-x,player.z-z)<=r&&Math.abs((player.y||0)-y)<=6&&xbuInSight(x,y,z,player)){n++;
  try{for(const m of team)if(m&&m.alive)BotBrain.memNote(xbMem(m),'player',player.x,player.y||0,player.z,xbNow(),'seen');}catch(e){}}
 try{blip(520,0.18,"sine",0.12);}catch(e){}return n>0;}
// a placed trap (Sonic Sensor / Alarmbot / Interceptor): the first enemy inside 3 m is concussed and takes 30
const XBTRAP=[];
function xbuTrap(b,x,z,nm){const y=xbuFloor(x,z,b),m=jM(zoneGeo,fireMat(xbuAl(b)?0x3fb4ff:0xf2c230,0.5));m.position.set(x,y+0.08,z);m.scale.setScalar(0.35);scene.add(m);
 XBTRAP.push({m,x,y,z,own:b,nm,t:40});return true;}
function xbuTrapTick(dt){if(!XBTRAP.length)return;for(let i=XBTRAP.length-1;i>=0;i--){const s=XBTRAP[i];
 if(!((s.t-=dt)>0)||!running||!s.own||!s.own.alive){try{jRel(s.m);}catch(e){}XBTRAP.splice(i,1);continue;}
 let hit=null;for(const t of xbuFoes(s.own)){if(!t||t.alive===false||!t.g)continue;const q=t.g.position;if(Math.hypot(q.x-s.x,q.z-s.z)<3&&Math.abs((q.y||0)-s.y)<3){hit=t;break;}}
 if(!hit&&!xbuAl(s.own)&&player.hp>0&&Math.hypot(player.x-s.x,player.z-s.z)<3)hit=player;
 if(!hit)continue;try{xConcuss(hit,1.4);}catch(e){}try{xBotDmg(hit,30,s.own.name,s.nm);}catch(e){}try{feed(s.nm+" · triggered");}catch(e){}
 try{jRel(s.m);}catch(e){}XBTRAP.splice(i,1);}}
// A bot standing in a molly steps out of it (players do not stand in fire): the shared damage zones push the bot out along
// the shortest way while it is inside one. Wrapped around the shared velocity smoothing, so the enemy-bot loop, the ally-bot
// loop and BOT VARIETY's own movement path all get it.
function xbuFlee(u){if(!u||!u.g||!u.alive||u===player||!XBZONE.length)return null;const q=u.g.position;
 for(const z of XBZONE){const dx=q.x-z.x,dz=q.z-z.z,d=Math.hypot(dx,dz);if(d>z.r-.2||Math.abs((q.y||0)-z.y)>2.5)continue;const l=d||.01;return [dx/l,dz/l];}
 return null;}
if(typeof xSmV==='function'){const s0=xSmV;xSmV=function(u,dt,vx,vz,speed){const r=s0.apply(this,arguments);try{const f=xbuFlee(u);if(f&&r){r[0]=f[0];r[1]=f[1];}}catch(e){}return r;};}
// a sight-blocking wall (Cove / Toxic Screen / Barrier Mesh / Contingency): a screen of smoke across the bot's line to the point
function xbuWallFx(b,al,x,z){const y=xbuFloor(x,z,b),dx=x-b.g.position.x,dz=z-b.g.position.z,l=Math.hypot(dx,dz)||1,px=-dz/l,pz=dx/l;
 for(const o of [-1,0,1])enSmoke(x+px*o*3.6,z+pz*o*3.6,al,10,y,4);return true;}
// a heal (Regrowth / Harmonize / Pick-me-up): the hurt mate nearest the caster, else the caster (40 HP)
function xbuHealFx(b){const team=xbuAl(b)?allies:bots;let t=null,bd=1e9;
 for(const m of team){if(!m||!m.alive||!m.g||!(m.hp<100))continue;const d=Math.hypot(m.g.position.x-b.g.position.x,m.g.position.z-b.g.position.z);if(d<bd){bd=d;t=m;}}
 if(!t)t=b&&b.hp<100?b:null;if(!t)return false;try{t.hp=Math.min(100,(t.hp||0)+40);SFX.heal();}catch(e){return false;}return true;}
// the one cast: class -> shared, team-aware effect. 'self' / 'turret' / anything unknown is the agent's own kit path.
function xbvFx(b,al,from,cls,x,z,nm){
 if(typeof cls!=='string'||!Number.isFinite(x)||!Number.isFinite(z))return false;
 try{
  switch(cls){
   case 'smoke':enSmoke(x,z,al,13,xbuFloor(x,z,b),4);return true;
   case 'wall':return xbuWallFx(b,al,x,z);
   case 'flash':xBFlash(b,al,from,x,z,0xfff2b0,'orb',nm,860);return true;
   case 'slow':return xbuSlowFx(b,x,z,3.5);
   case 'pull':xbuSlowFx(b,x,z,4);return xbuConcuss(b,x,z,4.5,1.4)>0||true;
   case 'stun':return xbuConcuss(b,x,z,4.5,2.2)>0||true;
   case 'fire':return xbuZone(b,x,z,nm,55,8,(d)=>xAoeFall(d,{inner:1.5,outer:3.2,max:55,min:8}));
   case 'shock':{const y=xbuFloor(x,z,b);xAoe(b,{x,y,z},3.2,60,nm,(d)=>xAoeFall(d,{inner:1.2,outer:3.2,max:60,min:10}));return true;}
   case 'frag':{const y=xbuFloor(x,z,b);xAoe(b,{x,y,z},5,55,nm,(d)=>xAoeFall(d,{inner:2.5,outer:5.5,max:55,min:10}));return true;}
   case 'recon':return xbuReveal(b,x,z,18);
   case 'drone':return xbuReveal(b,x,z,10);
   case 'trap':return xbuTrap(b,x,z,nm);
   case 'heal':return xbuHealFx(b);
   case 'decoy':try{xbvCast({x,y:xbuFloor(x,z,b)+1,z});}catch(e){}return true;
  }
 }catch(e){XBV_ERR.n++;XBV_ERR.last=String(e&&e.stack||e);}
 return false;}
function xbvUtilX(b){
 const C=typeof nmActive==='function'&&nmActive(),s=FV.sp;if(!C||mode!=='five'||FV.dm||FV.buy>0||!window.BotBrain||!s||!b||!b.g||!C.meta||!C.meta.sites||typeof xBAtk!=='function')return null;
 const al=allies.indexOf(b)>=0,team=al?allies:bots,atk=xBAtk(al),P=xbvPlan(b,team,atk,C),S=xbvStrat(team,atk,C);
 const U=P.util||(P.util={used:0,it:null,at:0,kj:0,rand:BotRoutes.rng(BotRoutes.hash((b.name||'')+'|util|'+xbvKey()+'|'+xbvSeed()))});
 return {C,s,al,team,atk,P,S,U,planted:s.st==='plant',p:b.g.position};}
function xbvUtil(b,see,tg,X){
 X=X||xbvUtilX(b);if(!X)return null;const {C,s,atk,P,S,U,planted,p}=X,now=performance.now();if(U.it&&now<U.it.until)return U.it;if(now<U.at)return null;U.at=now+300+U.rand()*300;
 const sites=C.meta.sites,sc=n=>sites[n]?xbvSiteCenter(C,n,atk):null,dist=c=>c?Math.hypot(c[0]-p.x,c[2]-p.z):Infinity,site=sc(atk?s.site:P.rotSite||P.site),other=sc(S.plan.other);
 const sp=planted&&typeof spike!=='undefined'&&spike&&spike.parent?spike.position:planted&&s.x!=null?{x:s.x,z:s.z}:null,spd=sp?Math.hypot(sp.x-p.x,sp.z-p.z):Infinity;
 let threat=false;if(atk&&sp)threat=!!s.du||s.dt>0||!!(see&&tg&&Math.hypot(tg.x-sp.x,tg.z-sp.z)<12)||!!(b.hearT>0&&b.hear&&Math.hypot(b.hear[0]-sp.x,b.hear[1]-sp.z)<12);
 const I=!atk&&!planted?xbvInfo(X.team,C):null,info=!!(I&&I.site===(P.rotSite||P.site)&&now-I.at<8000);
 // lane-botutil: the enemy it just lost round a corner (BotBrain.utility 'peek': utility before the re-peek), the defuse, where a retaker comes from
 const cm=!see&&typeof xbBest==='function'?xbBest(b,BotBrain.UTILX.peek.age[1]):null,contact=cm?{d:Math.hypot(cm.x-p.x,cm.z-p.z),age:xbNow()-cm.t}:null;
 const thr=atk&&sp?(s.du&&s.du.g?s.du.g.position:see&&tg&&Math.hypot(tg.x-sp.x,tg.z-sp.z)<12?tg:b.hearT>0&&b.hear&&Math.hypot(b.hear[0]-sp.x,b.hear[1]-sp.z)<12?{x:b.hear[0],z:b.hear[1]}:null):null;
 // peekOk / peekTries (bots-human-5): whether the last planned cast of this round actually happened - a POST call that dies in the
 // executor (no charge for that class, the point out of reach) is re-asked once, so an execute does not open with one smoke
 const peekOk=!(U.missN<2&&U.miss&&now-U.miss.t<3000);
 const call=BotBrain.utility(xbBrain(b),{atk,plan:S.plan,role:P.role,rt:100-timeLeft,siteDist:dist(site),otherDist:dist(other),planted,spikeDist:spd,threat,defusing:!!s.du,info,used:U.used,contact,peekOk,peekTries:U.missN||0});
 if(!call)return U.it=null;let t=call.aim==='spike'?[sp.x,0,sp.z]:call.aim==='threat'?(thr?[thr.x,0,thr.z]:[sp.x,0,sp.z]):call.aim==='contact'?[cm.x,0,cm.z]:call.aim==='other'?other:call.aim==='info'?(I&&I.x!=null?[I.x,0,I.z]:site):site;if(!t)return U.it=null;
 return U.it={phase:call.phase,want:call.want,x:t[0],z:t[2],until:now+2500};}
function xbvUsed(b,X,it,kind){X.U.used++;X.U.it=null;X.U.miss=null;X.U.at=performance.now()+1200+X.U.rand()*1500;(XBV.ulog||(XBV.ulog=[])).push({name:b.name,phase:it?it.phase:'post',kind,t:100-timeLeft,atk:X.atk});if(XBV.ulog.length>200)XBV.ulog.shift();}
// smokes (Jett Cloudburst, Omen Dark Cover): toward the plan target in the entry / fake / delay / retake phases; attackers on a
// utility-first plan hold them until then
if(typeof xBChoke==='function'){const ch0=xBChoke;xBChoke=function(b,al,from,A){const X=xbvUtilX(b);if(!X)return ch0.apply(this,arguments);const it=xbvUtil(b,false,null,X);
 if(it&&it.want.includes('smoke')){const dx=it.x-from.x,dz=it.z-from.z,l=Math.hypot(dx,dz)||1;if(l<4)return null;const lead=it.phase==='entry'||it.phase==='fake'?6:0;let k=Math.max(3,Math.min(14,l-lead));for(;k>3&&typeof blocked==='function'&&blocked(from.x+dx/l*k,from.z+dz/l*k,0.5,0);k-=2);
  XBK_P.x=from.x+dx/l*k;XBK_P.z=from.z+dz/l*k;X.U.sm=it;return XBK_P;}
 if(X.atk&&!X.planted&&X.S.plan.utilFirst)return null;return ch0.apply(this,arguments);};}
// flashes (Phoenix Curveball, Breach Flashpoint, Skye Guiding Light all go through xBFl): one toward the plan target
if(typeof xBFl==='function'){const f0=xBFl;xBFl=function(b,A,see,peek,tg,from,k,al,col,key,nm,hz){const X=!see?xbvUtilX(b):null,it=X?xbvUtil(b,see,tg,X):null;
 if(it&&it.want.includes('flash')&&(A.flT||0)<=A.t){const l=Math.hypot(it.x-from.x,it.z-from.z);if(l>4&&l<30&&xBUse(b,k)){A.flT=A.t+3;xBFlash(b,al,from,it.x,it.z,col,key,nm,hz);xbvUsed(b,X,it,'flash');return true;}}
 return f0.apply(this,arguments);};}
if(typeof botAb==='function'){const ba0=botAb;botAb=function(b,dt,see,tg,from){
 const X=b&&b.g&&running?xbvUtilX(b):null;if(!X)return ba0.apply(this,arguments);
 const A=b.ab,ag=typeof xBAg==='function'?xBAg(b):null,it=xbvUtil(b,see,tg,X),hold=X.atk&&!X.planted&&X.S.plan.utilFirst&&!it,ch=typeof xBCh==='function'?xBCh(b):null,e0=ch?ch.e:0;
 if(A&&ag==='Sova'&&A.rbT!=null){if(it&&it.want.includes('recon'))A.rbT=Math.min(A.rbT,A.t);else if(hold)A.rbT=Math.max(A.rbT,A.t+.5);} // Recon Bolt at the execute
 if(A&&ag==='Breach'&&A.beT!=null&&hold)A.beT=Math.max(A.beT,A.t+.5); // Fault Line waits for the execute
 if(A&&ag==='Raze'&&it&&it.phase==='delay'&&!see&&A.rzb)A.rlk={x:it.x,z:it.z,t:0}; // defenders: Boom Bot after the push
 X.U.sm=null;const c0=ch?ch.c+ch.q+ch.e:0,r=ba0.apply(this,arguments);
 if(X.U.sm&&ch&&ch.c+ch.q+ch.e<c0)xbvUsed(b,X,X.U.sm,'smoke');else if(ag==='Sova'&&it&&ch&&ch.e<e0)xbvUsed(b,X,it,'recon');
 // post-plant: Killjoy hides her Nanoswarms on the Spike once; Raze shells it when a defender comes for it
 if(X.atk&&X.planted&&b.alive&&A){const sp=typeof spike!=='undefined'&&spike&&spike.parent?spike.position:null;if(sp){const d=Math.hypot(sp.x-X.p.x,sp.z-X.p.z);
  if(ag==='Killjoy'&&!X.U.kj&&d<12){X.U.kj=1;if(xKnPlace(b,X.al,sp.x,sp.z,2,0.5,2.5)){feed("Killjoy ▸ Nanoswarm");xbvUsed(b,X,null,'fire');}}
  if(ag==='Raze'&&it&&it.phase==='post'&&d<16&&xBUse(b,'e')){xRzShells(A,sp.x,sp.z);xbvUsed(b,X,it,'grenade');}}} // the plan's utility for THIS agent: the first wanted class its kit has a charge for, through its own cast when it has one
// (XBV_CAST) and the shared, team-aware effect otherwise (xbvFx) - every agent can cast now, not just the 12 originals
 if(it&&b.alive&&A&&ch&&X.U.it===it){const l=Math.hypot(it.x-from.x,it.z-from.z),nm=XBV_NM||{};
  for(const w of it.want){const cls=w==='grenade'?'frag':w;let k=null,rc=13;
   for(const kk of ['c','q','e'])if(ch[kk]>=1&&BotBrain.utilClass(ag,kk)===cls){k=kk;rc=BotBrain.utilReach(ag,kk);break;}
   if(!k)continue;if(l>rc+3||(cls==='flash'?l<3:l<2))continue;
   const cf=XBV_CAST[ag]&&XBV_CAST[ag][w],fn=cf&&cf();
   if(fn){if(xBUse(b,k)){fn(b,X.al,from,it.x,it.z);xbvUsed(b,X,it,w);}break;}
   if(xBUse(b,k)){const ok=xbvFx(b,X.al,from,cls,it.x,it.z,String(ag)+' ▸ '+(nm[cls]||cls));if(ok){try{feed(String(ag)+' ▸ '+(nm[cls]||cls));}catch(e){}xbvUsed(b,X,it,w);}else{/* dropped: remember it so the plan re-asks (BotBrain.utility peekOk) */X.U.miss={t:performance.now(),cls};X.U.missN=(X.U.missN||0)+1;}}
   break;}}

 return r;};}
// Sound reactions (BotBrain.onSound, as the server's botSense): a bot that hears a gunshot / running footsteps out of a
// fight either turns to it and keeps going (xFace already does), stops and holds that angle for 0.6 s + up to 1.2 s by
// patience, or pushes a close gunshot. Not the Spike carrier, not attackers fetching a dropped Spike, not a late retake.
var XBH={k:null,w:null};
function xbvSound(p,kind){
 if(!p||!running||mode!=='five'||FV.dm||!window.BotBrain)return;const now=performance.now(),s=FV.sp||{};
 for(const L of [bots,allies])for(const u of L){if(!u||!u.alive||!u.g||!(u.hearT>=1.2)||!u.hear||u.hear[0]!==p.x||u.hear[1]!==p.z||u.see>0||(u.xHeardAt&&now-u.xHeardAt<1500))continue;
  const atk=typeof xBAtk==='function'?xBAtk(L===allies):false;if(s.c===u||(atk&&s.st==='drop')||(!atk&&s.st==='plant'&&s.t<15))continue;
  u.xHeardAt=now;const B=xbBrain(u);if(!B)continue;const r=xbRand(u),q=u.g.position,d=Math.hypot(p.x-q.x,p.z-q.z);let c=BotBrain.onSound(B,r,kind,d);
  if(c==='push'&&L.some(t=>t!==u&&t.alive&&t.trT>0))c='hold';/* one pusher / trader at a time per team (BotBrain.RESPOND.push): the rest hold the angle */u.xSnd=c;
  if(c==='push'){u.tr=[p.x,p.z];u.trT=2+r();u.xHold=null;}
  else if(c==='hold'){const dur=.6+B.patience*1.2;u.xHold={until:now+dur*1000,x:p.x,z:p.z};u.hearT=Math.max(u.hearT,dur);}
  else u.xHold=null;}
}
if(typeof SFX!=='undefined')['at','step'].forEach(k=>{const f=SFX[k];if(f)SFX[k]=function(p,w){const k0=XBH.k,w0=XBH.w;XBH.k=k==='at'?'shot':'step';XBH.w=k==='at'?w:null;try{return f.apply(this,arguments);}finally{XBH.k=k0;XBH.w=w0;}};});
// the player's own running steps (SFX.selfStep: never walking / crouching) are heard by enemy bots like a bot's (bots-perception-2)
if(typeof SFX!=='undefined'&&SFX.selfStep){const f=SFX.selfStep;SFX.selfStep=function(){const r=f.apply(this,arguments);try{if(running&&player&&player.hp>0&&typeof xHear==='function'){const k0=XBH.k;XBH.k='step';try{xHear({x:player.x,z:player.z});}finally{XBH.k=k0;}}}catch(e){}return r;};}
// a bot's ability cast is heard within 30 m by the other team
if(typeof xBUse==='function'){const f=xBUse;xBUse=function(b){const r=f.apply(this,arguments);try{if(r&&b&&b.g)xbvCast(b.g.position);}catch(e){}return r;};}
// Staggered team utility (lane-botutil, BotBrain.teamGap as the server's SpikeSimulation.teamCasts): in a native-map 5v5 a bot's
// cast waits while a mate threw under UTILX.gap s ago (or UTILX.burst inside UTILX.win s) - players call and stagger, five
// casts in one second never happen; self casts (dash, updraft, heal ...) and set-ups (trap, turret, Killjoy's Nanoswarm) never wait.
// The held caller keeps its charge and tries again on its own timing.
var XBU=window.XBU={};
function xbuKind(b,k){const ag=typeof xBAg==='function'?xBAg(b):null;return ag&&window.BotBrain?BotBrain.utilClass(ag,k):null;}
function xbuLive(){return !!(window.BotBrain&&BotBrain.teamGap&&running&&mode==='five'&&!FV.dm&&!(FV.buy>0)&&typeof nmActive==='function'&&nmActive());}
function xbuOk(b,kind){if(!window.BotBrain||!BotBrain.teamGap)return true;const L=XBU[allies.indexOf(b)>=0?1:0]||[];return BotBrain.teamGap(L,performance.now()/1000,kind);}
function xbuNote(b,kind){if(kind&&window.BotBrain&&BotBrain.UTILX&&(BotBrain.UTILX.self.includes(kind)||kind==='self'))return;const t=performance.now()/1000,i=allies.indexOf(b)>=0?1:0,L=XBU[i]||(XBU[i]=[]);while(L.length&&(t-L[0]>BotBrain.UTILX.win||L[0]>t))L.shift();L.push(t);}
if(typeof xBUse==='function'){const f=xBUse;xBUse=function(b,k){let kind=null;try{if(b&&xbuLive()){kind=xbuKind(b,k);const setup=kind==='trap'||kind==='turret'||(kind==='fire'&&xBAg(b)==='Killjoy');if(!setup&&xBCh(b)[k]>=1&&!xbuOk(b,kind))return false;}}catch(e){}
 const r=f.apply(this,arguments);try{if(r&&b&&kind)xbuNote(b,kind);}catch(e){}return r;};}
// ... and so is the player's (bots-tune-1): any charge or the ult spent this frame (quick-cast, equip-flow release, recast)
function xbvCast(p){if(!p||typeof xHear!=='function')return;const k0=XBH.k,w0=XBH.w;XBH.k='cast';XBH.w=null;try{xHear({x:p.x,y:p.y||0,z:p.z});}finally{XBH.k=k0;XBH.w=w0;}}
function xbvPCast(){if(typeof J==='undefined'||!J||typeof player==='undefined'||!player)return;const n=(+J.c||0)+(+J.q||0)+(+J.e||0),u=+J.ult||0,was=XBH.pc;XBH.pc={n,u,live:running&&player.hp>0&&!(mode==='five'&&(FV.buy>0||FV.esc))};
 if(was&&was.live&&XBH.pc.live&&(n<was.n||u<was.u))xbvCast({x:player.x,y:player.y||0,z:player.z});}
// Death safety net: hurt() only lowers hp, and most bot ability paths (xAoe molly / frag / shock, Boom Bot, Nanoswarm, Alarmbot trap, Trapwire,
// Hunter's Fury, Showstopper ...) call it without pDie, so a player taken to 0 by one stayed 'alive' for the kill feed, stats, round bookkeeping,
// the gun drop, DM respawn and the killer credit. The last damage source is remembered; a tick that finds hp <= 0 with no pDie since hp was last
// positive runs pDie once (offline only: online the server owns deaths).
const XPDW={by:null,t:0,done:0};
if(typeof hurt==='function'){const h0=hurt;hurt=function(t,n,by){const r=h0.apply(this,arguments);try{if(t===player&&n>0){XPDW.by=by===undefined?null:by;XPDW.t=performance.now();}}catch(e){}return r;};}
if(typeof pDie==='function'){const p0=pDie;pDie=function(){XPDW.done=1;return p0.apply(this,arguments);};}
function xpdWatch(){if(!running||!player)return;if(player.hp>0){XPDW.done=0;return;}if(XPDW.done||(typeof MP!=='undefined'&&MP.on)||mode==='duel'||mode==='aim')return;const rec=XPDW.by!=null&&performance.now()-XPDW.t<2000;pDie(rec?XPDW.by:'Ability','Ability');}
if(typeof tick==='function'){const t0=tick;tick=function(){const r=t0.apply(this,arguments);try{xbvPCast();}catch(e){}try{xbuZoneTick(1/60);xbuTrapTick(1/60);}catch(e){}try{xpdWatch();}catch(e){}return r;};}
if(typeof xHear==='function'){const h0=xHear;xHear=function(p){const r=h0.apply(this,arguments);try{xbvHearMem(p,XBH.k||'shot',xbEarW());}catch(e){}try{xbvSound(p,XBH.k||'shot');}catch(e){}return r;};}
// holding: stand still (goal = where it stands) while it faces the sound; a fight or a trade ends it
{const g0=xGoal;xGoal=function(u,team,atk,out){if(u&&u.xHold&&u.g&&!(u.see>0)&&mode==='five'){if(performance.now()<u.xHold.until){const p=u.g.position;if(u.hearT>0){u.hear=u.hear||[0,0];u.hear[0]=u.xHold.x;u.hear[1]=u.xHold.z;}return x2(out,p.x,p.z);}u.xHold=null;}return g0.apply(this,arguments);};}
// Turn-rate limit per bot (BotBrain personality turn 7-14 rad/s, as the server; was 12 rad/s for every bot) and no shot
// while the body is still swinging onto the target (xbTurned: rendered yaw within 0.3 rad of the aim): no instant 180s.
if(typeof xBotYaw==='function'){xBotYaw=function(dt){if(!dt)return;const now=performance.now();
 for(const L of [typeof bots!=='undefined'?bots:[],typeof allies!=='undefined'?allies:[]])for(const u of L){if(!u||!u.g||u.nt)continue;const t=u.g.rotation.y;if(u.xyw==null||!u.alive){u.xyw=t;u.xywT=now;continue;}
  const B=window.BotBrain&&xbBrain(u),m=(B&&B.turn||12)*dt;let d=xAng(t-u.xyw)*Math.min(1,dt*14);d=Math.max(-m,Math.min(m,d));u.xyw+=d;u.xywT=now;u.g.rotation.y=u.xyw;}};}
function xbTurned(u){if(!u||!u.g||u.xyw==null||!(performance.now()-(u.xywT||0)<250))return true;return Math.abs(xAng(u.g.rotation.y-u.xyw))<.3;} // rotation.y: the yaw the AI just chose this frame
if(typeof botCanShoot==='function'){const cs0=botCanShoot;botCanShoot=function(b){return cs0.apply(this,arguments)&&xbTurned(b);};}
// Older scripted maps (no native nav graph: page harnesses, fallback maps): the same BotBrain round strategy picks the
// attackers' site (was Math.random at round start) and the scripted route to it (was xaPick's Math.random), attackers on a
// default / slow / split / fake / execute plan hold their staged point (part of the way from where they start to the site,
// collision-checked) until the plan's time, the plan's lurker waits off the other site until its rotate time, and defender
// holds are a seeded shuffle per round (was xShuf). Everything else stays the scripted logic (routes, jumps, holds, retakes).
// The base "last living non-carrier lurks" rule is off while the plan runs the round: the plan's own lurker (lurk plans
// only) is the one lurker, and once its stage ends it takes no scripted route (straight A* from the other site to the site).
function xbvScripted(){const s=FV.sp;return mode==='five'&&!FV.dm&&!!window.BotBrain&&!!s&&typeof SITES!=='undefined'&&!!SITES&&!(typeof nmActive==='function'&&nmActive());}
if(typeof xLurk==='function'){const lk0=xLurk;xLurk=function(u,team,s){return xbvScripted()?false:lk0.apply(this,arguments);};}
{const gs0=xGoal;xGoal=function(u,team,atk,out){
 const s=FV.sp;if(!u||!u.g||!xbvScripted())return gs0.apply(this,arguments);
 try{const k=xbvKey(),rand=BotRoutes.rng(BotRoutes.hash(xbvSeed()+'|xs|'+k+'|'+(atk?'a':'d')));
  if(!atk){if(s.xsK!==k&&s.st==='carry'){s.xsK=k;const o=[0,1,2,3,4];for(let i=4;i>0;i--){const j=Math.floor(rand()*(i+1));[o[i],o[j]]=[o[j],o[i]];}s.ho=o;if(s.dh==null)s.dh=rand()<.5;}return gs0.apply(this,arguments);}
  if(s.st!=='carry')return gs0.apply(this,arguments);
  const S=xbvStrat(team,true,null),pl=S.plan;if(s.xsA!==k){s.xsA=k;s.lr=1;if(s.c&&s.c!==player&&SITES[pl.site]){s.site=pl.site;const L=((typeof XA!=='undefined'&&XA[FV.map])||{})[s.site]||[],ok=L.filter(n=>typeof XR!=='undefined'&&XR[n]&&XR[n].length);if(ok.length)s.xr=ok[Math.floor(rand()*ok.length)];}}
  const role=S.roles.get(u),rt=100-timeLeft,p=u.g.position;if(!role||u===s.c)return gs0.apply(this,arguments);
  const st=(role.stages||[]).find(g=>rt<g.until);if(st&&SITES[st.site]){const b=u.xsB&&u.xsB.k===k?u.xsB:(u.xsB={k,x:p.x,z:p.z,pt:null});
   if(!b.pt){const c=SITES[st.site],f=role.lurk?1:st.frac;let x=b.x+(c[0]-b.x)*f,z=b.z+(c[1]-b.z)*f;for(let n=0;n<6&&typeof blocked==='function'&&blocked(x,z,0.45);n++){x+=(b.x-x)*.2;z+=(b.z-z)*.2;}b.pt=[x,z+(role.lurk?3:0)];}
   return x2(out,b.pt[0],b.pt[1]);}
  if(role.lurk&&u.xsL!==k){u.xsL=k;u.xr=[];} // the plan's lurker rotates in from where it waited
  const r=gs0.apply(this,arguments),b=u.xsB;if(b&&b.k===k&&!b.trim&&u.xr&&u.xr.length&&SITES[s.site]){b.trim=1;const c=SITES[s.site],dh=(x,z)=>Math.hypot(c[0]-x,c[1]-z),me=dh(p.x,p.z);while(u.xr.length>1&&!u.xr[0][2]&&dh(u.xr[0][0],u.xr[0][1])>me)u.xr.shift();} // from the staged point: skip the scripted waypoints already behind it
  return r;
 }catch(e){}
 return gs0.apply(this,arguments);};}
// Spike play (BotBrain plantSpot / postPlant / postPlay / retake, as the server): the bot carrier plants on its round's
// spot (default near the centre, safe toward the attackers' entrance, open toward the defenders: nav-snapped and inside the
// plant zone; on native maps), plants there or after 3 s in the site / when time is short / in a fight; post-plant attackers
// take crossfire slots around the Spike (spread angles from their side, close or far, a node that sees the Spike), go stop a
// defuse they can reach and hide when the fuse beats any defuse; defenders play the fuse: save (eta + defuse beats it),
// wait off the site for a mate with time to spare, retake, and on the Spike defuse ninja / stick / tap once, or clear first.
const XBV_RUN=5.4; // m/s on foot (rifle run), for the fuse arithmetic
function xbvSp(){const s=FV.sp;return mode==='five'&&!FV.dm&&!!window.BotBrain&&!!s;}
function xbvPlantPt(C,u,s){
 const k=xbvKey()+'|'+s.site;if(s.xpK===k)return s.xpP;s.xpK=k;s.xpP=null;const S=C.meta.sites,c=xbvSiteCenter(C,s.site,true);if(!S[s.site])return null;
 const r=BotRoutes.rng(BotRoutes.hash(xbvSeed()+'|plant|'+k)),Q=BotBrain.plantSpot(r,xbBrain(u)),to=Q.kind==='safe'?C.meta.attacker:Q.kind==='open'?C.meta.defender:null;
 let dx,dz;if(to){dx=to[0]-c[0];dz=to[2]-c[2];}else{const a=r()*Math.PI*2;dx=Math.cos(a);dz=Math.sin(a);}const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
 let fb=null;for(const f of [1,.7,.4,0]){const q=xbvSpot(C,[c[0]+(dx*Q.r-dz*Q.side*1.5)*f,c[1],c[2]+(dz*Q.r+dx*Q.side*1.5)*f],[],r,{rMin:0,rMax:1.2,gap:0});if(q&&(typeof inSite!=='function'||inSite({x:q[0],z:q[2]})===s.site)){if(!fb)fb=[q,f];if(typeof inSite==='function'&&BotBrain.plantDeep((x,z)=>inSite({x,z})===s.site,q[0],q[2])!==BotBrain.PLANT.ring.length)continue;/* lane-botfeel3: PLANT.in m+ inside the zone (= server plantGoal); else the first in-zone pick */s.xpP=q;s.xpKind=f?Q.kind:'default';break;}}
 if(!s.xpP&&fb&&typeof inSite==='function'&&C.nav&&C.nav.nodes){/* no deep spot on the drawn line: the nearest deep nav node to the drawn spot within 14 m of the centre (= server plantGoal) */const x0=c[0]+dx*Q.r-dz*Q.side*1.5,z0=c[2]+dz*Q.r+dx*Q.side*1.5,N=C.nav.nodes;let bs=-Infinity;
  for(let j=0;j<N.length;j++){const n=N[j];if(!n||(C.playable&&!C.playable[j])||Math.hypot(n[0]-c[0],n[2]-c[2])>14||Math.abs(n[1]-c[1])>2)continue;const k=BotBrain.plantDeep((x,z)=>inSite({x,z})===s.site,n[0],n[2]);if(k<0)continue;const sc=k*100-Math.hypot(n[0]-x0,n[2]-z0);if(sc>bs){bs=sc;s.xpP=[n[0],n[1],n[2]];s.xpKind=Q.kind;}}}
 if(!s.xpP&&fb){s.xpP=fb[0];s.xpKind=fb[1]?Q.kind:'default';}
 if(s.xpP){(XBV.plog||(XBV.plog=[])).push({k,site:s.site,kind:s.xpKind,p:s.xpP.slice()});if(XBV.plog.length>100)XBV.plog.shift();}return s.xpP;}
if(typeof xPlantOk==='function'){const po0=xPlantOk;xPlantOk=function(c,p){const s=FV.sp;if(!xbvSp()||!c||c===player||!s.xpP||s.xpK!==xbvKey()+'|'+s.site)return po0.apply(this,arguments);
 const now=performance.now();if(s.xpIn==null||s.xpInK!==s.xpK){s.xpIn=now;s.xpInK=s.xpK;}return Math.hypot(s.xpP[0]-p.x,s.xpP[2]-p.z)<1.6||now-s.xpIn>3000||timeLeft<15||c.see>0;};}
function xbvPostPt(C,u,team,s,far){
 const k=xbvKey()+'|'+s.x+','+s.z,S=XBV.post&&XBV.post.k===k?XBV.post:(XBV.post={k,slots:null,order:team.slice().sort((a,b)=>BotRoutes.hash((a.name||'')+'|'+k)-BotRoutes.hash((b.name||'')+'|'+k))});
 if(!S.slots)S.slots=BotBrain.postPlant(S.order.length,BotRoutes.rng(BotRoutes.hash(xbvSeed()+'|post|'+k)));
 const i=Math.max(0,S.order.indexOf(u)),q=S.slots[i%Math.max(1,S.slots.length)]||{ang:0,r:7},A=C.meta.attacker,P=xbvPlan(u,team,true,C);let bx=A[0]-s.x,bz=A[2]-s.z;const bl=Math.hypot(bx,bz)||1;bx/=bl;bz/=bl;
 const ca=Math.cos(q.ang),sa=Math.sin(q.ang),dx=bx*ca-bz*sa,dz=bx*sa+bz*ca,r=far?15:q.r,y=s.y||u.g.position.y,pt=[s.x+dx*r,y,s.z+dz*r],N=C.nav.nodes;
 const sees=j=>{if(typeof los!=='function'||typeof RV==='undefined')return true;const n=N[j];return los(new RV(n[0],n[1]+1.5,n[2]),new RV(s.x,y+.5,s.z));},ok=j=>(!C.playable||!!C.playable[j])&&(far||sees(j));
 let p=xbvSpot(C,pt,xbvTeamTaken(team,u,far?'hide':'post'),P.rand,{rMin:0,rMax:far?5:3.5,gap:2.5,ok});if(!p&&!far)p=xbvSpot(C,[s.x,y,s.z],xbvTeamTaken(team,u,'post'),P.rand,{rMin:3,rMax:9,gap:3.5,ok});if(!p&&!far)p=xbvSpot(C,[s.x,y,s.z],xbvTeamTaken(team,u,'post'),P.rand,{rMin:3,rMax:9,gap:3.5});
 if(!far){P.postSlot=q;(XBV.polog||(XBV.polog=[])).push({k,name:u.name,ang:q.ang,r:q.r,far:q.far});if(XBV.polog.length>200)XBV.polog.shift();}return p;}
// bots-natural: the fuse beats any defuse ('hide'): out of the Spike's sight nearby, as a player keeps the gun - where it
// stands when that already hides it, else the nearest node within 7 m it can walk to straight that does not see the Spike
// (and is not nearer to it), else where it stands. Was every attacker running to a spot 15 m out together for the last 7 s.
function xbvHidePt(C,u,s){if(typeof los!=='function'||typeof RV==='undefined'||!C.nav)return null;const p=u.g.position,N=C.nav.nodes,y=s.y||p.y,sp=new RV(s.x,y+.5,s.z),ds=Math.hypot(p.x-s.x,p.z-s.z);
 if(!los(new RV(p.x,p.y+1.5,p.z),sp))return [p.x,p.y,p.z];const c=[];for(let j=0;j<N.length;j++){const n=N[j];if(!n||(C.playable&&!C.playable[j]))continue;const d=Math.hypot(n[0]-p.x,n[2]-p.z);if(d>7||Math.abs(n[1]-p.y)>2||Math.hypot(n[0]-s.x,n[2]-s.z)<ds-1)continue;c.push([d,j]);}
 c.sort((a,b)=>a[0]-b[0]);for(let i=0,t=0;i<c.length&&t<40;i++){const n=N[c[i][1]];if(typeof nmSegment==='function'&&!nmSegment(C,p,n))continue;t++;if(!los(new RV(n[0],n[1]+1.5,n[2]),sp))return [n[0],n[1],n[2]];}return [p.x,p.y,p.z];}
// a defender's retake call, re-thought every 0.5 s (what this bot's team knows: attackers seen / heard near the Spike in the last 3 s)
function xbvRetake(u,team){
 const s=FV.sp,now=performance.now(),k=xbvKey();if(u.xRet&&u.xRet.k===k&&now<u.xRet.at)return u.xRet.c;const sp={x:s.x,z:s.z},defP=!FV.atk&&player&&player.hp>0,atkL=(FV.atk?[player].concat(allies):bots).filter(v=>v&&(v===player?v.hp>0:v.alive));
 let mates=defP?1:0,grouped=0;const p=u.g.position;for(const v of team)if(v&&v.alive){mates++;if(v!==u&&Math.hypot(v.g.position.x-p.x,v.g.position.z-p.z)<12)grouped++;}if(defP&&Math.hypot(player.x-p.x,player.z-p.z)<12)grouped++;
 const R=u.xRet&&u.xRet.k===k?u.xRet:{k,seenAt:-1e9,tapped:false,tapAt:null,r:BotRoutes.rng(BotRoutes.hash((u.name||'')+'|ret|'+k+'|'+xbvSeed()))};
 for(const d of team){if(!d||!d.alive)continue;let q=null;if(d.see>0){const t=d.xTt||d.xTg;q=t&&(t.g?t.g.position:t);}if(!q&&d.hearT>0&&d.hear)q={x:d.hear[0],z:d.hear[1]};if(q&&Math.hypot(q.x-sp.x,q.z-sp.z)<12)R.seenAt=now;}
 const dist=Math.hypot(p.x-sp.x,p.z-sp.z),seen=now-R.seenAt<3000;if(dist<8&&!seen){if(R.clrFrom==null)R.clrFrom=now;}else R.clrFrom=null;/* bug 9: time spent checking the site */
 const c=BotBrain.retake(xbBrain(u),R.r,{left:timeLeft,eta:dist*1.25/XBV_RUN,half:s.dt>=3.5,mates,enemies:atkL.length,grouped,seen,at:dist<3.2,tapped:R.tapped,clear:R.clrFrom==null?0:(now-R.clrFrom)/1000});
 if(c.style==='tap'&&R.tapAt==null)R.tapAt=now;R.c=c;R.at=now+500;u.xRet=R;(XBV.rlog||(XBV.rlog=[])).push({name:u.name,t:+timeLeft.toFixed(1),act:c.act,style:c.style});if(XBV.rlog.length>200)XBV.rlog.shift();return c;}
if(typeof xDefOk==='function'){const do0=xDefOk;xDefOk=function(x,safe){if(!xbvSp()||!x||x===player||!x.g||FV.sp.st!=='plant')return do0.apply(this,arguments);
 const team=bots.includes(x)?bots:allies,c=xbvRetake(x,team),R=x.xRet;if(c.act==='save'||c.act==='clear')return false;
 if(R.tapAt!=null&&!R.tapped){const e=performance.now()-R.tapAt;if(e<800)return true;if(e<2000)return false;R.tapped=true;R.at=0;}return true;};}
{const sg0=xGoal;xGoal=function(u,team,atk,out){
 const s=FV.sp;if(!xbvSp()||!u||!u.g||u===player||s.st!=='plant'&&!(atk&&s.st==='carry'&&u===s.c))return sg0.apply(this,arguments);
 try{const C=typeof nmActive==='function'&&nmActive(),p=u.g.position;
  if(atk&&s.st==='carry'){if(!C||!C.meta||!C.meta.sites)return sg0.apply(this,arguments);const r=sg0.apply(this,arguments);if(!r||!C.meta.sites[s.site])return r;const q=xbvPlantPt(C,u,s),c=xbvSiteCenter(C,s.site,true),m=C.meta.sites[s.site];
   // the carrier's last leg (the base / staged goal is the site itself): its plant spot instead
   if(q&&(Math.hypot(r[0]-c[0],r[1]-c[2])<8||Math.hypot(r[0]-m[0],r[1]-m[2])<8)&&Math.hypot(p.x-c[0],p.z-c[2])<30)return x2(out,q[0],q[2]);return r;}
  if(atk){if(!C||!C.meta||!C.meta.sites)return sg0.apply(this,arguments);const P=xbvPlan(u,team,true,C),k=xbvKey()+'|'+s.x+','+s.z;
   if(P.post0!==k){P.post0=k;P.post=xbvPostPt(C,u,team,s,false);P.hide=null;}
   const du=!!s.du,pp=P.postAct=BotBrain.postPlay(xbBrain(u),{left:timeLeft,defusing:du,dt:s.dt||0,eta:Math.hypot(p.x-s.x,p.z-s.z)*1.25/XBV_RUN});
   if(pp==='stop')return x2(out,s.x,s.z);if(pp==='hide'){if(P.hide==null)P.hide=xbvHidePt(C,u,s)||xbvPostPt(C,u,team,s,true)||false;if(P.hide)return x2(out,P.hide[0],P.hide[2]);}
   return P.post?x2(out,P.post[0],P.post[2]):sg0.apply(this,arguments);}
  const R=xbvRetake(u,team);if(R.act!=='save'&&R.act!=='wait')return sg0.apply(this,arguments);
  const dx=p.x-s.x,dz=p.z-s.z,l=Math.hypot(dx,dz)||1,want=R.act==='save'?22:14;if(l>=want-1)return x2(out,p.x,p.z); // far enough: hold here
  let x=s.x+dx/l*want,z=s.z+dz/l*want;if(C&&C.nav){const q=xbvSpot(C,[x,p.y,z],[],BotRoutes.rng(BotRoutes.hash(u.name+'|hold')),{rMin:0,rMax:3,gap:0});if(q){x=q[0];z=q[2];}}
  else for(let n=0;n<6&&typeof blocked==='function'&&blocked(x,z,0.45);n++){x+=(p.x-x)*.25;z+=(p.z-z)*.25;}
  return x2(out,x,z);
 }catch(e){}
 return sg0.apply(this,arguments);};}
// Buy phase (native-map 5v5, as the server's bots.js buyMill; shared logic vendor/bot-brain.cjs buy*): after their buy
// (fBotBuy, unchanged) the bots stand a moment, walk a few short legs around spawn with pauses and look-arounds, then walk
// to a spot 0.55-0.7 m inside the spawn wall (vendor/spawn-barriers.cjs: Valorant's barrier panels in the spawn's real
// exits, solid in the buy phase through nmBlocked) their planned route (xbvPlan: stage / site) crosses, staggered from
// their teammates' spots (a second row 0.75 m back in a full doorway), face out along that route and peek a little along
// the wall until it drops. They walk only on the spawn's own nav region (never across a wall, 0.5 m+ from every wall)
// and every step keeps them 0.42 m from the walls, so they never touch or cross one; the round's own logic (xGoal, staggered starts, utility) takes over from there when it drops.
var XBYM={k:'',T:{},bl:null,blC:null,V:[0,0]};
const XBYM_IN=.42;
function xbbOn(){return !!(window.BotBrain&&window.xBuyMill!==false&&running&&mode==='five'&&!FV.dm&&FV.buy>0&&typeof nmActive==='function'&&nmActive()&&!(typeof srOn==='function'&&srOn())&&!(typeof MP!=='undefined'&&MP&&MP.cl));}/* an online client draws the host's / server's bots */
function xbbBl(C,i){if(XBYM.blC!==C){XBYM.blC=C;XBYM.bl=new Map();}let v=XBYM.bl.get(i);if(v===undefined){const n=C.nav.nodes[i];v=nmBlocked(C,n[0],n[2],.3,n[1])?1:0;XBYM.bl.set(i,v);}return v;}
// The buy-phase walk graph = server bots.js buyAdj: nav links without the rope links (C.ropeLinks, rope_runtime nmRopes);
// a buy-phase bot only walks, so a route over a rope would strand it below a ledge (Split Vent room).
function xbbAdj(C){const L=C.ropeLinks;if(!L||!L.size)return C.nav.adj;if(C.xbbAdj&&C.xbbAdj.src===C.nav.adj)return C.xbbAdj.adj;const adj=C.nav.adj.map((l,a)=>l.filter(b=>!L.has(a+'>'+b)));C.xbbAdj={src:C.nav.adj,adj};return adj;}
function xbbTeam(C,atk){const vk=xbvKey();if(XBYM.k!==vk){XBYM.k=vk;XBYM.T={};}if(XBYM.kk0!==vk){XBYM.kk0=vk;XBYM.kk=[vk+'|0',vk+'|1'];}/* hitch 2a: the two side keys are built once per key */const k=XBYM.kk[atk?1:0];let T=XBYM.T[k];if(T)return T;
 const M=C.meta,a=atk?M.attacker:M.defender,walls=window.SpawnBarriers?SpawnBarriers.pieces(C.key).filter(q=>q.side===(atk?'atk':'def')):[];
 const ak=(atk?1:0)+'|'+walls.length;if(XBYM.AC!==C){XBYM.AC=C;XBYM.A=new Map();}let area=XBYM.A.get(ak);if(!area){area=BotBrain.buyArea(C.nav.nodes,xbbAdj(C),nmNear(C,a[0],a[2],a[1]),walls,i=>!C.playable||!!C.playable[i]);XBYM.A.set(ak,area);}
 /* perf-1 (round-start hitch): the spawn's walkable region depends only on the map and the side's walls (read-only after it is built), so it is built once per map and side instead of at every round start (xbvKey changes with the score: ~10 ms per round) */
 return XBYM.T[k]={walls,area,spots:[]};}
const XBB_RING=[[.15,0],[-.15,0],[0,.15],[0,-.15]];
function xbbClose(T,x,z){const nr=BotBrain.buyNear(T.walls,x,z);return !!nr&&(nr.d<XBYM_IN||!nr.inside&&nr.d<1.5);}
function xbbOk(C,T,y0){return (x,z)=>{{const nr=BotBrain.buyNear(T.walls,x,z);if(nr&&(nr.d<XBYM_IN+.05||!nr.inside&&nr.d<1.5))return null;}const i=nmNear(C,x,z,y0);if(i<0||!T.area.f[i])return null;const n=C.nav.nodes[i];if(Math.hypot(n[0]-x,n[2]-z)>.9||Math.abs(n[1]-y0)>2.5)return null;
 let y;try{y=nmHeight(C,x,z,n[1]+.3);}catch(e){return null;}if(!(Math.abs(y-n[1])<.45)||nmBlocked(C,x,z,.5,y)||!nmLeash(C,x,z,y,n[0],n[2]))return null;
 for(let k=0;k<4;k++)if(nmBlocked(C,x+XBB_RING[k][0],z+XBB_RING[k][1],.4,y))return null;/* no step lip within the arrival slack: a .5 capsule can clear a low step that a body stopping .15 m off the spot stands in */
 for(let k=1;k<4;k++){const t=k/4;if(nmBlocked(C,n[0]+(x-n[0])*t,n[2]+(z-n[2])*t,.4,y))return null;}return [y,i];};}
function xbbInit(C,u,team,atk){const T=xbbTeam(C,atk),key=XBYM.kk[atk?1:0];if(u.xbb&&u.xbb.key===key)return u.xbb;u.smMotor=null;u.svx=u.svz=0;/* a new buy phase starts from rest (the round reset put it in spawn) */const p=u.g.position,N=C.nav.nodes;
 const rand=BotRoutes.rng(BotRoutes.hash('buy|'+(u.name||'')+'|'+key+'|'+xbvSeed())),start=nmNear(C,p.x,p.z,p.y),B={key,st:BotBrain.buyNew(xbBrain(u),rand),spot:null,face:[0,atk?-1:1],route:[],rg:null,stuck:0,last:[p.x,p.z],fails:0,bad:null,esc:null,off:!(start>=0&&T.area.f[start])||!T.walls.length};
 if(!B.off){let site=null;try{const P=xbvPlan(u,team,atk,C),g=P.stages&&P.stages[0]?P.stages[0].site:atk?FV.sp.site:P.site;site=(g==='mid'?xbvMid(C):C.meta.sites[g])||C.meta.sites[Object.keys(C.meta.sites)[0]];}catch(e){}/* a mid player lines up at the exit toward mid (= server sitePoint) */
  const path=site?nmPath(C,start,nmNear(C,site[0],site[2],site[1]),C.ropeLinks&&C.ropeLinks.size?C.ropeLinks:null):null;/* walked: no rope on the way out (= server buyWalkW) */let exit=site?BotBrain.buyExit(N,path,T.walls):null;
  /* its goal inside its own area (a defender's own site): it walks there and holds instead of lining up */
  const h=!exit&&BotBrain.buyHold(N,path,T.area,T.walls,T.spots,(x,z,y)=>xbbOk(C,T,y)(x,z),i=>xbbBl(C,i));if(h){B.spot=h.p;B.hold=true;T.spots.push(h.p);B.face=h.face;return u.xbb=B;}
  if(!exit){/* no route out through a wall: the wall nearest the bot */const nr=BotBrain.buyNear(T.walls,p.x,p.z),w=nr.w;exit={x:w.ax+w.tx*nr.t,y:w.y0!=null?w.y0+.4:p.y,z:w.az+w.tz*nr.t,dx:-w.nx,dz:-w.nz,w};/* the wall's floor, not the bot's (a far wall can sit on another level) */}
  const sp=BotBrain.buySpot(exit,T.walls,T.spots,rand,xbbOk(C,T,exit.y));if(sp){B.spot=sp.p;T.spots.push(sp.p);B.face=[exit.dx,exit.dz];}}
 return u.xbb=B;}
function xbbStep(C,u,team,atk,dt){
 const B=xbbInit(C,u,team,atk),p=u.g.position;if(B.off||!dt)return;const T=xbbTeam(C,atk),N=C.nav.nodes;
 const mates=team.filter(v=>v!==u&&v.alive&&v.g).map(v=>({x:v.g.position.x,z:v.g.position.z,m:v.xbb}));if(team===allies&&player&&player.hp>0)mates.push({x:player.x,z:player.z,m:null});
 const ok=xbbOk(C,T,p.y),c={dt,left:FV.buy,pos:[p.x,p.z],spot:B.spot,face:B.face,
  wander:()=>{const av=mates.map(v=>[v.x,v.z]);for(const v of mates){const g=v.m&&v.m.st.goal;if(g)av.push([g[0],g[2]]);}const i=BotBrain.buyWander(N,T.area,[p.x,p.z],B.st.rand,av,T.walls,j=>!xbbBl(C,j));return i>=0?N[i]:null;},
  free:(x,z)=>!!ok(x,z)&&mates.every(v=>{const q=v.m&&v.m.spot,g=v.m&&v.m.st.goal;return Math.hypot(v.x-x,v.z-z)>1.05&&!(q&&Math.hypot(q[0]-x,q[2]-z)<1.05)&&!(g&&Math.hypot(g[0]-x,g[2]-z)<1.05);})};
 const d=BotBrain.buyTick(B.st,c),turn=(fx,fz,k)=>{const t=Math.atan2(fx,fz);u.g.rotation.y+=xAng(t-u.g.rotation.y)*Math.min(1,dt*k);};
 if(d.face)turn(d.face[0],d.face[1],3.5);
 let vx=0,vz=0,walk=!!d.walk;
 if(d.goal){const g=d.goal;if(B.rg!==g){B.rg=g;const occ=[];for(const v of mates){occ.push([v.x,v.z]);if(v.m&&v.m.spot)occ.push([v.m.spot[0],v.m.spot[2]]);}
   B.route=BotBrain.buyRoute(N,xbbAdj(C),T.area,nmNear(C,p.x,p.z,p.y),nmNear(C,g[0],g[2],g[1]),i=>(xbbBl(C,i)?8:0)+(B.bad&&B.bad.has(i)?6:0)+(occ.some(o=>Math.abs(o[0]-N[i][0])<1.1&&Math.abs(o[1]-N[i][2])<1.1)?5:0));B.stuck=0;B.last=[p.x,p.z];}
  if(Math.hypot(p.x-B.last[0],p.z-B.last[1])>.25){B.last=[p.x,p.z];B.stuck=0;}else if((B.stuck+=dt)>.6){B.stuck=0;if(B.route.length)(B.bad||(B.bad=new Set())).add(B.route[0]);B.rg=null;B.fails++;if(B.st.mode==='mill'&&B.fails>1)B.st.legT=99;
   const gx=g[0]-p.x,gz=g[2]-p.z,gl=Math.hypot(gx,gz)||1;let best=null,bd=-2;for(let k=0;k<16;k++){const a=k*Math.PI/8,ex=Math.sin(a),ez=Math.cos(a);if(blocked(p.x+ex*.3,p.z+ez*.3,.45,p.y)||xbbClose(T,p.x+ex*.3,p.z+ez*.3))continue;const dot=(ex*gx+ez*gz)/gl;if(dot>bd){bd=dot;best=[ex,ez];}}
   if(best)B.esc={v:best,until:FV.buy-.3};
   if(B.st.mode==='go'&&B.fails>=2&&B.spot&&!B.hold){const k=T.spots.indexOf(B.spot),nr=BotBrain.buyNear(T.walls,p.x,p.z),sp=nr&&BotBrain.buySpot({x:nr.w.ax+nr.w.tx*nr.t,z:nr.w.az+nr.w.tz*nr.t,w:nr.w},T.walls,T.spots.filter(q=>q!==B.spot),B.st.rand,ok);if(sp&&Math.hypot(sp.p[0]-p.x,sp.p[2]-p.z)<Math.hypot(B.spot[0]-p.x,B.spot[2]-p.z)){if(k>=0)T.spots[k]=sp.p;B.spot=sp.p;B.fails=0;}}}
  if(B.esc&&FV.buy>B.esc.until){vx=B.esc.v[0];vz=B.esc.v[1];walk=false;}
  else{const t=BotBrain.buyNext(N,B.route,p.x,p.z,g[0],g[2],XBYM.V),l0=Math.hypot(t[0]-p.x,t[1]-p.z)||1,v=BotBrain.buySep(p.x,p.z,mates.map(m=>[m.x,m.z]),(t[0]-p.x)/l0,(t[1]-p.z)/l0,XBYM.V);vx=v[0];vz=v[1];}
  if(!d.face&&(vx||vz))turn(vx,vz,8);}
 else{B.rg=null;B.route.length=0;B.stuck=0;}
 // move like the round's bots (weapon run speed, walk x0.6, axis-separated against blocked()), never within XBYM_IN of a spawn wall.
 // Acceleration / stop through the shared motor like the round's bots (83b0d90 xSmV: groundMove on u.smMotor in m/s, 128 Hz
 // sub-steps), without xSmV's teammate spacing steer (the line-up stands 0.75 m apart on purpose); a blocked axis stops it.
 const D=typeof DIFF!=='undefined'&&DIFF[S.diff]||{speed:1},run=botRun(u,walk)*Math.min(1,D.speed||1),bs=run*dt,x0=p.x,z0=p.z,VFm=window.ValorantFeel,Pm=VFm&&VFm.groundMove&&run>1e-6?(u.smMotor||(u.smMotor={vx:0,vz:0})):null;
 if(Pm){const l=Math.hypot(vx,vz);if(l>1){vx/=l;vz/=l;}const parts=Math.max(1,Math.ceil(dt*128)),h=dt/parts;let dx=0,dz=0;for(let i=0;i<parts;i++){const v=VFm.groundMove(Pm,vx*run,vz*run,run/VFm.C.accelTime,h);dx+=v.dx;dz+=v.dz;}vx=dx/bs;vz=dz/bs;u.svx=Pm.vx/run;u.svz=Pm.vz/run;}
 // a step is taken only where the capsule also stands clear on the floor it lands on or a step up from it (no embedding in a
 // spawn rim / ledge lip). Stepping down, the floor is the highest under the capsule's footprint (0.42 m, as the motor's support), so a bot
 // walking off a ledge stays on it until clear of the lip instead of snapping into it; a bot already embedded (spawned on
 // a lip) moves as the round's bots do until it is clear.
 const strict=!nmBlocked(C,p.x,p.z,.4,p.y),floor=(x,z)=>{let y=nmHeight(C,x,z,p.y+.01);if(y<p.y-.05)for(let k=0;k<8;k++){const a=k*Math.PI/4;let q;try{q=nmHeight(C,x+Math.cos(a)*.42,z+Math.sin(a)*.42,p.y+.01);}catch(e){continue;}if(q<=p.y+.05&&q>y)y=q;}return y;};
 const drop=B.route.length&&N[B.route[0]][1]<p.y-.8?2.6:1.2;/* a one-way drop on its route (Pearl's ledges are 2 m): it walks off the edge, as the server's bots fall */const step=(x,z)=>{if(blocked(x,z,.45,p.y))return false;let y;try{y=floor(x,z);}catch(e){return false;}if(!(y>p.y-drop)||(strict&&nmBlocked(C,x,z,.4,y)&&nmBlocked(C,x,z,.4,y+.32)))return false;if(strict&&nmBlocked(C,x,z,.4,y)){/* hung on a ledge lip (the footprint's highest floor, the centre has none): drop to the floor under the centre, or stay on the ledge when that is blocked too (Icebox / Pearl drops: the bot embedded itself in the lip) */let yc;try{yc=nmHeight(C,x,z,p.y+.32);}catch(e){yc=y;}if(yc<y-.1){if(nmBlocked(C,x,z,.4,yc))return false;y=yc;}}p.x=x;p.z=z;p.y=y;return true;};
 if(vx){const x=p.x+vx*bs;if(!(!xbbClose(T,x,p.z)&&step(x,p.z))&&Pm)Pm.vx=0;}
 if(vz){const z=p.z+vz*bs;if(!(!xbbClose(T,p.x,z)&&step(p.x,z))&&Pm)Pm.vz=0;}
 u.spd=Pm?Math.hypot(Pm.vx,Pm.vz):Math.hypot(p.x-x0,p.z-z0)/dt;u.sf=u.spd/botRun(u,false);u.mv=u.spd>.05;u.wk=walk?1:0;if(typeof botStep==='function')botStep(u,dt,Math.hypot(p.x-x0,p.z-z0),walk,u.spd);}/* footsteps: the shared rule (1.85 m stride while running) */
function xbbTick(dt){const C=nmActive();if(!C||!C.nav||!C.meta||!C.meta.attacker)return;
 for(const [team,atk] of [[bots,!FV.atk],[allies,!!FV.atk]])for(const u of team){if(!u||!u.alive||!u.g||u.nt||u.det>0)continue;try{xbbStep(C,u,team,atk,dt);}catch(e){u.xbb=Object.assign(u.xbb||{},{off:true});}}}
function xbbEnd(){for(const u of bots.concat(allies))if(u){u.xbb=null;u.mv=false;u.spd=0;}}
if(typeof fiveTick==='function'){const ft0=fiveTick;fiveTick=function(dt){const on=xbbOn(),r=ft0.apply(this,arguments);if(on){try{xbbTick(window.xLdOn?0:Math.min(.1,dt||0));}catch(e){}if(!(FV.buy>0))xbbEnd();}return r;};}
// ---- Perception (bots-perception-2; vendor/bot-brain.cjs SENSE / inView / audible / mem*, as the server's Simulation.bot,
// bots.js hearTick / botView). Enemy and ally bots see an enemy only inside the 103 deg view cone (xbInView) with a clear
// line; a shot needs a fresh, uncached line to the target that frame (xbLosNow: the 100 ms los cache never lets a burst
// go on into a wall the target just stepped behind, and a fight ends the frame sight is lost). What a bot hears (running
// footsteps within 30 m - the player's own included - gunshots across the map, suppressed Ghost / Spectre / Phantom
// within 40 m, a bot's ability cast within 30 m) or last saw goes into u.xMem; out of a fight it looks at the freshest
// contact at its own turn rate (xbFaceTo, xFace) and Deathmatch bots hunt it (xbHunt) or roam the spawn points - never
// where an enemy really is.
function xbNow(){return performance.now()/1000;}
function xbInView(u,dx,dz,d){if(!window.BotBrain||!u||!u.g)return true;return BotBrain.inView(u.g.rotation.y-Math.atan2(dx,dz),d);}
function xbLosNow(from,eye){return typeof losRaw==='function'?losRaw(from,eye):true;}
function xbMem(u){return u.xMem||(u.xMem=BotBrain.memNew());}
function xbId(t){return t===player?'player':(t&&t.name)||'?';}
function xbLive(id){if(id==='player')return !!player&&player.hp>0;for(const L of [bots,allies])for(const u of L)if(u&&u.name===id)return !!u.alive;return false;}
function xbSeen(u,t,x,y,z){if(!window.BotBrain||!u)return;BotBrain.memNote(xbMem(u),xbId(t),x,y||0,z,xbNow(),'seen');}
// Object permanence (bots-human-2, BotBrain.SIGHT; = the server's Simulation.bot / botOccluded): u fights unit t. While it
// sees t (see, t at x / y / z) its last sighting and t's motion are kept (u.xLs); a sighting after an occlusion somewhere that
// motion did not lead (a jiggle back to the edge, an enemy that turned round, another enemy) starts the fight over (u.see = 0:
// a new reaction and flick, xbEngage). Unseen: for the bot's own SIGHT.keep window after it lost t (t alive, u in a fight, not
// blinded) -> where t's last seen motion carries it ([x, z]), else null - the base loops keep the fight going on that spot
// (crosshair xbView, strafe xFight) and never shoot it (their fire needs a fresh sighting). Before, every frame out of sight
// ended the fight: a bot re-reacted (200-350 ms) to every glimpse of an enemy crossing a railing or a box edge.
const XB_KP=[0,0];
function xbKeep(u,t,see,x,y,z){if(!window.BotBrain||!u||!u.g)return null;const B=xbBrain(u);if(!B)return null;const now=xbNow();let L=u.xLs;
 if(see&&t){if(u.xOcc&&!(L&&L.u===t&&BotBrain.sightSame(L,now,x,z,Math.hypot(x-u.g.position.x,z-u.g.position.z))))u.see=0;u.xOcc=0;
  if(!L||L.u!==t||now-L.t>.3)L=u.xLs={u:t,t:now,x,y,z,vx:0,vz:0};else{const dt=now-L.t;if(dt>1e-3){const k=Math.min(1,dt*10);L.vx+=((x-L.x)/dt-L.vx)*k;L.vz+=((z-L.z)/dt-L.vz)*k;}L.t=now;L.x=x;L.y=y;L.z=z;}return null;}
 const live=!!L&&!!L.u&&(L.u===player?player.hp>0:L.u.alive!==false&&!(L.u.hp<=0));
 if(!live||!(u.see>0)||u.blind>0||now-L.t>BotBrain.sightKeep(B)){u.xOcc=0;return null;}
 u.xOcc=1;u.bn=0;/* the trigger is let go: the burst ends with its target gone (= the server's botOccluded); xFight is not ready to fire meanwhile, so its strafe goes on */return BotBrain.sightAt(L,now,XB_KP);}
function xbBest(u,age){if(!window.BotBrain||!u||!u.xMem||!u.g)return null;const m=u.xMem;for(const id in m.c)if(!xbLive(id))delete m.c[id];const p=u.g.position;return BotBrain.memBest(m,xbNow(),p.x,p.z,age);}
function xbGlance(u){const c=xbBest(u,window.BotBrain?BotBrain.SENSE.glance:0);if(!c)return null;const p=u.g.position,d=Math.hypot(c.x-p.x,c.z-p.z);return d>.8&&d<45?c:null;}
function xbFaceTo(u,want,dt){const B=xbBrain(u);if(!B||!u.g)return null;return BotBrain.turnStep(B,u.g.rotation.y,want,dt,u.xTurnSt||(u.xTurnSt={v:0})).yaw;}
// An enemy bot with no living enemy to target (every attacker died after the plant; the base loop had `break`: the whole
// team froze for the rest of the fuse): it still plays its round goal - xGoal (retake / defuse spot, post-plant hold) - on
// the same path follower, unstuck, smoothed motor, wall slide, facing and footsteps as the loop's unsighted branch.
function xbNoFoe(b,dt){if(!b||!b.g||!b.alive||!running)return;const p=b.g.position;b.see=0;b.xSe=false;b.xTt=null;b.xaimOn=false;b.bn=0;
 let gx=p.x,gz=p.z;if(mode==='five'&&!FV.dm){const o=xGoal(b,bots,!FV.atk,XG_V);if(o){gx=o[0];gz=o[1];}}
 if(b.trT>0)b.trT=0;if(!(b.xr&&b.xr.length))[gx,gz]=xPath(b,dt,gx,gz,XP_V);
 const ex=gx-p.x,ez=gz-p.z,ed=Math.hypot(ex,ez)||.01;let vx=0,vz=0;if(ed>.5){vx=ex/ed;vz=ez/ed;}
 if(!(b.det>0))[vx,vz]=xUn(b,dt,vx,vz);xFace(b,dt,vx,vz);b.cr=false;
 const speed=botRun(b,false)*(typeof botK==='function'?botK(b):1),bs=speed*dt;b.wk=0;[vx,vz]=xSmV(b,dt,vx,vz,speed);const x0=p.x,z0=p.z;
 if(!blocked(p.x+vx*bs,p.z,.45,p.y))p.x+=vx*bs;else{b.blk=1;if(b.smMotor)b.smMotor.vx=0;}
 if(!blocked(p.x,p.z+vz*bs,.45,p.y))p.z+=vz*bs;else{b.blk=1;if(b.smMotor)b.smMotor.vz=0;}
 b.spd=b.smMotor?Math.hypot(b.smMotor.vx,b.smMotor.vz):dt>0?Math.hypot(p.x-x0,p.z-z0)/dt:0;b.sf=b.spd/botRun(b,false);b.mv=b.spd>.25;
 if(typeof botStep==='function')botStep(b,dt,Math.hypot(p.x-x0,p.z-z0),false,b.spd);b.cd-=dt;}
// out of a fight in Deathmatch / TDM: the freshest contact (BotBrain.SENSE.hunt s), else a spawn point 15 m+ away (new one
// on arrival or after 15 s); other modes keep their own goals.
// bots-human-2: committed to the enemy it goes after (BotBrain.hunt = the server's botUnseen), not the latest sound, and a
// heard spot it reached with nobody there is passed over until news of that enemy comes in.
function xbHuntC(u){if(!window.BotBrain||!u||!u.xMem||!u.g)return null;const m=u.xMem;for(const id in m.c)if(!xbLive(id))delete m.c[id];const p=u.g.position,c=BotBrain.hunt(m,xbNow(),p.x,p.z,u.xHuntId);u.xHuntId=c?c.id:null;return c;}
function xbHunt(u,tg,out){const c=xbHuntC(u);if(c)return x2(out,c.x,c.z);const p=u.g.position,now=xbNow();
 if(mode==='five'&&FV.dm&&typeof dmPts==='function'){let r=u.xRoam;if(!r||Math.hypot(r[0]-p.x,r[1]-p.z)<2.5||now>(u.xRoamT||0)){const P=dmPts()||[];r=null;for(let k=0;k<12&&P.length;k++){const q=P[Math.floor(Math.random()*P.length)];if(Math.hypot(q[0]-p.x,q[1]-p.z)>=15){r=q;break;}}if(!r&&P.length)r=P[0];u.xRoam=r;u.xRoamT=now+15;}if(r)return x2(out,r[0],r[1]);}
 return x2(out,tg.x,tg.z);}
// what an unsighted bot knows of the nearest threat for its peek / creep logic: [dx, dz, dist] toward the freshest contact,
// or nothing known (dist 1e9: no jiggle, no creeping up on an enemy it has not seen or heard).
function xbKnown(u,p){const c=xbBest(u,window.BotBrain?BotBrain.SENSE.hunt:0);if(!c)return [0,0,1e9];const dx=c.x-p.x,dz=c.z-p.z;return [dx,dz,Math.hypot(dx,dz)||.01];}
// what an unsighted bot's ability logic (botAb, both teams) gets as its target: the freshest contact it saw / heard
// (BotBrain.SENSE.hunt s), shaped like a base-loop target {x, y, z, t: null, mem: 1}, or null - never the nearest real enemy.
function xbAbKnown(u){const c=u&&u.g?xbBest(u,window.BotBrain?BotBrain.SENSE.hunt:0):null;if(!c)return null;const o=u.xAbK||(u.xAbK={x:0,y:0,z:0,t:null,mem:1});o.x=c.x;o.y=c.y||0;o.z=c.z;return o;}
// hearing range for the turn / hold / push reaction (base xHear -> xbvSound): BotBrain.reactR, the server botSense's ranges -
// a gunshot within 35 m (suppressed too), running footsteps / an ability cast within the 30 m sound circle; every
// audible sound also goes into memory (xbvHearMem), map-wide shots included.
function xbEarR(){const k=XBH.k||'shot';if(!window.BotBrain)return k==='shot'?35:25;return BotBrain.reactR(k,k==='shot'?xbEarW():null);}
// the gun of a heard shot: SFX.at passes it; the player's own shots (shoot -> xHear, no XBH.k) are the player's gun
function xbEarW(){return XBH.w||(!XBH.k&&typeof wName==='function'?wName():null);}
function xbvHearMem(p,kind,w){if(!p||!window.BotBrain)return;let src=null,srcBot=false;
 if(player&&player.hp>0&&Math.hypot(player.x-p.x,player.z-p.z)<.6)src='player';
 for(const L of [bots,allies])for(const u of L){if(src||!u||!u.alive||!u.g)continue;if(Math.hypot(u.g.position.x-p.x,u.g.position.z-p.z)<.6){src=u.name;srcBot=L===bots;}}
 if(!src)return;if(src==='player'&&kind==='shot'&&!w&&typeof wName==='function')w=wName();const lis=srcBot?allies:bots,now=xbNow(),k=kind==='shot'?'shot':kind==='cast'?'cast':'step';
 for(const u of lis){if(!u||!u.alive||!u.g)continue;const q=u.g.position,d=Math.hypot(q.x-p.x,q.z-p.z);if(!BotBrain.audible(k,d,w))continue;const e=BotBrain.earSpot(p.x,p.z,q.x,q.z,Math.random(),Math.random());BotBrain.memNote(xbMem(u),src,e[0],p.y||0,e[1],now,'heard');}}
// Flash reads (bots-tune-4, BotBrain.flashRead / blindPlay, as the server's spike.js flashDodge / blindInput): the player's
// flash throws (Curveball, Flashpoint, Guiding Light: xbFlashWarn(pop point, s until the pop) at the release) warn every
// enemy bot the pop would blind right now (in range, in sight, the page's facing test dot > 0.3); a read turns its body
// away from its reaction until FLASH.hold s past the pop (xBotYaw keeps the bot's own turn-rate limit), no shot meanwhile.
// The player within cast-hearing range gives XAB_REL s of lead (the FIRE cue before the release). Blinded: back out of the
// angle or hold still (crouched sometimes); the server's blind 'spray' is a hold here (a blind page bot has no shot path).
function xbFlashWarn(p,popIn){if(!window.BotBrain||typeof bots==='undefined'||!p)return;const now=performance.now();
 // ally bots read a flash too (bots-human-5): an enemy bot's flash now blinds the player's whole team (xFlashAllies), so the
 // teammates have to be able to turn away from it the way the enemy bots do - before, only `bots` were warned and the player's
 // bots ate every flash in the game
 for(const b of bots.concat(typeof allies!=='undefined'?allies:[])){if(b&&b.xFd)continue;if(!b||!b.alive||!b.g)continue;const q=b.g.position,vx=p.x-q.x,vz=p.z-q.z,l=Math.hypot(vx,vz)||.01,ry=b.g.rotation.y,facing=(vx*Math.sin(ry)+vz*Math.cos(ry))/l;
  if(l>=30||facing<=.3||!los(new THREE.Vector3(q.x,1.6,q.z),p))continue;const P=xbBrain(b),pd=player?Math.hypot(player.x-q.x,player.z-q.z):99;
  const r=BotBrain.flashRead(P,xbRand(b),{sees:true,facing,min:.3,fight:b.see>0,look:ry,toward:Math.atan2(vx,vz),lead:pd<BotBrain.reactR('cast')?XAB_REL:0});
  if(r&&!(b.xFd&&b.xFd.until>now))b.xFd={at:now+r.at*1000,until:now+(popIn+BotBrain.FLASH.hold)*1000,yaw:r.yaw};}}
function xbFdOn(b){const D=b&&b.xFd;if(!D)return false;const now=performance.now();if(now>=D.until||!b.alive){b.xFd=null;return false;}return now>=D.at;}
function xbBlindPlay(b){if(!(b&&b.blind>0)){if(b)b.xBp=null;return null;}if(b.xBp)return b.xBp;const P=xbBrain(b);if(!P)return null;
 const m=xbMem(b),now=xbNow();let dist=99;for(const id in m.c){const c=m.c[id];if(c.seenT!=null&&now-c.seenT<BotBrain.FLASH.sprayMem)dist=Math.min(dist,Math.hypot(c.x-b.g.position.x,c.z-b.g.position.z));}
 const r=BotBrain.blindPlay(P,xbRand(b),{fought:dist<99,dist});return b.xBp=r.act==='spray'?{act:'hold',t:0,duck:r.duck,spray:true}:r;}
if(typeof xBotYaw==='function'){const y0=xBotYaw;xBotYaw=function(dt){try{if(dt&&typeof bots!=='undefined')for(const b of bots.concat(typeof allies!=='undefined'?allies:[]))if(b&&b.g&&xbFdOn(b))b.g.rotation.y=b.xFd.yaw;}catch(e){}return y0.apply(this,arguments);};}
if(typeof botCanShoot==='function'){const cs1=botCanShoot;botCanShoot=function(b){return cs1.apply(this,arguments)&&!xbFdOn(b);};}
{const g1=xGoal;xGoal=function(u,team,atk,out){if(u&&u.g&&u.blind>0&&mode==='five'){const B=xbBlindPlay(u);if(B){const q=u.g.position,ry=u.g.rotation.y;return B.act==='back'?x2(out,q.x-Math.sin(ry)*3,q.z-Math.cos(ry)*3):x2(out,q.x,q.z);}}else if(u&&u.xBp&&!(u.blind>0))u.xBp=null;return g1.apply(this,arguments);};}
// ---- Hold and clear like Valorant players (bots-overhaul, user 17:41-17:45 2026-10-26: "bots constantly stand still", "no
// corner checking / clearing angles", "make the bots smarter") ----
// (1) Holding an angle. A bot that has reached its spot (defender site / mid / off-angle seat, an attacker's default stage
// seat) no longer freezes facing wherever it last walked: its crosshair sits on the corners an enemy can come from (XHP
// angles: from the spot, the routes toward the enemy spawn and toward every site / mid, each followed until the line of sight
// from the bot's eye breaks - the enemy appears right there, at head height), it checks them in turn (the closest corner
// most), and after a while (2.5-7.5 s, longer for patient bots) it re-seats 1.2-3.5 m off to another spot that still sees its
// main angle, or back to its first spot: the small repositioning real players do on a hold instead of standing in one spot
// all round. (2) Clearing while walking: off-fight the crosshair rides the next opening edge around the heading
// (BotBrain.cornerPick, = the server's cornerLook: 13 eye-height rays over +-72 deg, re-picked every 0.25 s), i.e. the bot
// slices the corner it is about to pass instead of looking down its path.
// its own seeded stream (the hold draws never shift the round plan / trade / sound draws on xbRand)
function xhpRand(u){return u.xhr&&u.xhrK===xbvKey()?u.xhr:(u.xhrK=xbvKey(),u.xhr=BotRoutes.rng(BotRoutes.hash((u.name||'')+'|hold|'+xbvSeed()+'|'+xbvKey())));}
var XHP={cache:new Map(),ckey:'',ray:null,v0:null,v1:null,ANG:[],DEP:[]};
function xhpOn(u){return mode==='five'&&!FV.dm&&running&&!(FV.buy>0)&&!!u&&!!u.g&&u!==player&&u.alive!==false&&!!window.BotBrain&&typeof nmActive==='function'&&!!nmActive();}
function xhpDepth(o,a,far){if(typeof THREE==='undefined'||typeof solids==='undefined')return far;const R=XHP.ray||(XHP.ray=new THREE.Raycaster());R.firstHitOnly=true;
 (XHP.v0||(XHP.v0=new THREE.Vector3())).set(o[0],o[1],o[2]);(XHP.v1||(XHP.v1=new THREE.Vector3())).set(Math.sin(a),0,Math.cos(a));R.set(XHP.v0,XHP.v1);R.near=0;R.far=far;
 const h=R.intersectObjects(solids,false);return h.length?h[0].distance:far;}
// the corners (yaw + aim point at head height) an enemy can come from, seen from (x, y, z) - cached per map / 1 m cell / side
function xhpAngles(C,x,y,z,atk){const k=C.key+'|'+Math.round(x)+','+Math.round(z)+'|'+(atk?1:0);if(XHP.ckey!==C.key){XHP.ckey=C.key;XHP.cache.clear();}let A=XHP.cache.get(k);if(A)return A;
 const W=typeof XHPW!=='undefined'&&XHPW.pre.get(k);if(W&&W.C===C&&W.x===x&&W.y===y&&W.z===z&&W.sig===xhpSig()){XHPW.pre.delete(k);XHPW.hit++;A=W.A;}else{A=xhpCalc(C,x,y,z,atk);if(!A)return [];} /* roundstart: a corner set xhpWarm worked out in the buy phase for exactly this unit position (same map / cell / side, same x y z) is the answer this call would compute: it enters the cache here, as a computed one would */
 if(XHP.cache.size>600)XHP.cache.clear();XHP.cache.set(k,A);return A;}
// xhpAngles' corner set from (x, y, z) (null: no nav floor there, nothing cached)
function xhpCalc(C,x,y,z,atk){let A=[];
 try{const N=C.nav.nodes,s=nmNear(C,x,z,y);if(s<0)return null;const eye=new RV(x,y+1.5,z),q=new RV(),srcs=[],en=atk?C.meta.defender:C.meta.attacker,L=[[en,1.6]];for(const n in C.meta.sites)L.push([C.meta.sites[n],1]);L.push([xbvMid(C),.8]);
  for(const [src,w] of L){const e=nmNear(C,src[0],src[2],src[1]);if(e<0||e===s)continue;const P=nmPath(C,s,e);if(!P||P.length<2)continue;const pts=[];for(let i=1;i<P.length;i++)pts.push(N[P[i]]);srcs.push({pts,w});}
  A=BotBrain.holdCorners(srcs,n=>los(eye,q.set(n[0],n[1]+1.5,n[2])),x,y,z);}catch(e){} /* the corner walk / scoring is shared with the server's holdLook (bug 8) */
 return A;}
// Round-start warm-up (roundstart; user, 75 Hz: "When round starts, it goes down to 30fps"): on the first action frames
// every bot standing on its goal asked xhpAngles for its corners at once, and each new corner set searches up to five
// map-wide A* routes (to the enemy spawn, every site, mid): ~40 ms of a ~60 ms round-start frame in the page harness.
// In the last XHPW.win s of the buy phase those routes - from the nav node each live unit has stood on for XHPW.still
// frames (lined up at its spot), to its side's sources in xhpAngles' order - go into nmPath's route cache, at most one
// search per frame. The search
// runs with the spawn walls down (NMB.sbOff), as nmBlocked sees them once the buy clock ends, so the cache holds exactly
// the route the round-start frame would search (nmPath: nav graph + per-edge climb memo); only when it is found moves.
var XHPW={win:8,still:12,key:'',src:null,n:0,pn:0,hit:0,pre:new Map(),at:new WeakMap()};
// xhpWarm also works out each settled unit's whole corner set (xhpCalc) once its routes are cached, for its exact position, into
// XHPW.pre; xhpAngles takes it on a cache miss only for that same position (x y z equal), so the round-start frame casts no
// sight rays for it either. Only while nothing dynamic blocks sight (no smoke / wall, the solids list unchanged since the set
// was worked out): the answer is then the one xhpAngles computes on the first action frame.
function xhpSig(){return typeof J!=='undefined'&&J&&((J.smokes&&J.smokes.length)||(J.walls&&J.walls.length))?null:''+(typeof solids!=='undefined'&&solids?solids.length:0);}
function xhpWarm(){try{
 if(mode!=='five'||FV.dm||!running||paused||!(FV.buy>0)||FV.buy>XHPW.win||window.xLdOn||!window.BotBrain||typeof nmActive!=='function'){if(XHPW.pre.size&&FV.buy>XHPW.win)XHPW.pre.clear();return;}
 const C=nmActive();if(!C||!C.meta||!C.nav)return;
 if(XHPW.key!==C.key||!XHPW.src){XHPW.key=C.key;XHPW.pre.clear();const S=[];for(const atk of [false,true]){const L=[],en=atk?C.meta.defender:C.meta.attacker,srcs=[en];for(const n in C.meta.sites)srcs.push(C.meta.sites[n]);srcs.push(xbvMid(C));
   for(const q of srcs){const e=nmNear(C,q[0],q[2],q[1]);if(e>=0)L.push(e);}S.push(L);}XHPW.src=S;}
 const nb=bots.length,nu=nb+allies.length,NL=C.nav.nodes.length,sig=xhpSig();let todo=null,ts=-1,te=-1,xu=null,xk='',xa=false;
 for(let j=0;j<nu;j++){const u=j<nb?bots[j]:allies[j-nb];if(!u||u.alive===false||!u.g)continue;
  const p=u.g.position,s=nmNear(C,p.x,p.z,p.y);let w=XHPW.at.get(u);if(!w)XHPW.at.set(u,w={s:-1,f:0,x:0,y:0,z:0,e:0});if(w.x===p.x&&w.y===p.y&&w.z===p.z)w.e++;else{w.x=p.x;w.y=p.y;w.z=p.z;w.e=0;}if(w.s!==s){w.s=s;w.f=0;continue;}if(++w.f<XHPW.still||todo||s<0)continue; /* still walking to its spot: its node is not the round-start node yet */
  const atk=(j<nb?!FV.atk:FV.atk),L=XHPW.src[atk?1:0];let all=true;for(let k=0;k<L.length;k++){const e=L[k];if(e!==s&&!NM.routeCache.has(s*NL+e)){todo=u;ts=s;te=e;all=false;break;}}
  if(all&&!xu&&sig!==null&&w.e>=XHPW.still){/* standing exactly still (a unit still shuffling in the line-up would only be worked out again) */const k=C.key+'|'+Math.round(p.x)+','+Math.round(p.z)+'|'+(atk?1:0),W=XHPW.pre.get(k);if(!(XHP.ckey===C.key&&XHP.cache.has(k))&&!(W&&W.C===C&&W.x===p.x&&W.y===p.y&&W.z===p.z&&W.sig===sig)){xu=u;xk=k;xa=atk;}}}
 if(todo){NMB.sbOff=1;try{nmPath(C,ts,te);}finally{NMB.sbOff=0;}XHPW.n++;} /* one search a frame */
 else if(xu){const p=xu.g.position,x=p.x,y=p.y,z=p.z;NMB.sbOff=1;let A=null;try{A=xhpCalc(C,x,y,z,xa);}finally{NMB.sbOff=0;}if(A){if(XHPW.pre.size>=64)XHPW.pre.clear();XHPW.pre.set(xk,{C,x,y,z,A,sig});XHPW.pn++;}} /* or one corner set */
}catch(e){NMB.sbOff=0;}}
(window.XHK||(window.XHK=[])).push(xhpWarm);
// re-seat target near the hold's base spot that still sees the main angle (null = stay)
function xhpSeat(C,u,H,team,spk){const r=xhpRand(u),base=[H.bx,H.by,H.bz],q0=u.g.position;if(r()<.4&&Math.hypot(H.bx-q0.x,H.bz-q0.z)>1.2)return [H.bx,H.bz];/* back to the first spot (only when off it: standing on it, pick another seat) */const taken=[];for(const v of team)if(v!==u&&v.alive&&v.g)taken.push([v.g.position.x,v.g.position.y,v.g.position.z]);
 const a0=H.ang&&H.ang[0];for(let t=0;t<3;t++){const q=xbvSpot(C,base,taken,r,{rMin:1.2,rMax:3.5,gap:1.8});if(!q)continue;if((!a0||los(new RV(q[0],q[1]+1.5,q[2]),new RV(a0.x,a0.y,a0.z)))&&(!spk||los(new RV(q[0],q[1]+1.5,q[2]),spk)))return [q[0],q[2]];}return null;}/* spk: a post-plant attacker's seat keeps the Spike in sight */
{const g2=xGoal;xGoal=function(u,team,atk,out){const g=g2.apply(this,arguments);
 try{if(u&&u.xHp&&u.g&&!u.xHp.seat&&Math.hypot(u.xHp.bx-u.g.position.x,u.xHp.bz-u.g.position.z)>4.5)u.xHp=null; // left the spot (a fight, a trade, the spike, a retake took it > 4.5 m away; seats sit <= 3.5 m from the base): the hold is over, not carried along while it runs (xhpYaw would keep the old corners)
  if(!g||!xhpOn(u)||u.see>0||u.trT>0||u.blind>0||u.xHold){if(u)u.xHp=u.xHp&&u.xHp.key===xbvKey()&&g?u.xHp:null;return g;}
  const s=FV.sp,p=u.g.position,gd=Math.hypot(g[0]-p.x,g[1]-p.z),hs=u.xHp&&u.xHp.key===xbvKey()&&Math.hypot(u.xHp.bx-g[0],u.xHp.bz-g[1])<=2.5&&gd<4.5;/* bots-natural: a carrier holding on this goal (its seats sit <= 3.5 m from the base) is not 'on its way' when it steps to a seat - was: gd > 1.6 sent it back to the base, the hold back to the seat, and it shuttled 4 m every 0.6 s (Ascent seed 5) */if(s&&((s.st==='carry'&&s.c===u&&((gd>1.6&&!hs)||(typeof inSite==='function'&&inSite(p))))||(s.st==='plant'&&!atk)||(s.st==='drop'&&atk)))return g; // the carrier on its way / in a plant zone, the retake and the pickup goals stay exact (a carrier waiting on its team's timing holds angles like the rest)
  const C=nmActive();let H=u.xHp;
  if(H&&(H.key!==xbvKey()||Math.hypot(H.bx-g[0],H.bz-g[1])>2.5))H=u.xHp=null;
  if(!H){if(gd>1.6)return g;const B=xbBrain(u),r=xhpRand(u),now=performance.now();H=u.xHp={key:xbvKey(),bx:g[0],by:p.y,bz:g[1],seat:null,until:now+(2.5+(B?B.patience:.5)*3.5+r()*1.5)*1000,ang:null,ai:0,aiT:0,shifts:0};}
  const now=performance.now();if(!H.ang)H.ang=xhpAngles(C,p.x,p.y,p.z,atk);
  if(H.seat){if(Math.hypot(H.seat[0]-p.x,H.seat[1]-p.z)>.5)return x2(out,H.seat[0],H.seat[1]);H.seat=null;H.ang=xhpAngles(C,p.x,p.y,p.z,atk);const B=xbBrain(u),r=xhpRand(u);H.until=now+(2.5+(B?B.patience:.5)*3.5+r()*1.5)*1000;}
  const pa=atk&&s&&s.st==='plant'&&typeof RV!=='undefined';if(pa&&now>=H.until&&(H.ppW=!H.ppW)){const B=xbBrain(u);H.until=now+(2.5+(B?B.patience:.5)*3.5)*1000;}/* bots-natural: post-plant attackers re-seat half as often (every other turn of the hold) */
  if(now>=H.until){H.until=now+1500;const q=xhpSeat(C,u,H,team,pa?new RV(s.x,(s.y||p.y)+.5,s.z):null);if(q&&Math.hypot(q[0]-p.x,q[1]-p.z)>.6){H.seat=q;H.shifts++;return x2(out,q[0],q[1]);}}
  return x2(out,p.x,p.z);}catch(e){}return g;};}
// the held corner's pitch: head height there (BotBrain.AIM_H.head over its floor) less the bot's own idle drop (= server holdLook)
function xhpPitch(u,p,a){const B=xbBrain(u);if(!B)return null;return Math.atan2(a.y-BotBrain.PRE.head+BotBrain.AIM_H.head-(p.y+1.6),Math.hypot(a.x-p.x,a.z-p.z)||1)+BotBrain.idlePitch(B)-Math.atan2(BotBrain.AIM_H.head-1.6,15);}
// the yaw a holding / walking bot keeps its crosshair on when nothing it heard or saw is fresher (null = the base facing)
function xhpYaw(u,dt,vx,vz){if(!xhpOn(u))return null;const p=u.g.position,now=performance.now();if(u.xHp&&!u.xHp.seat&&Math.hypot(u.xHp.bx-p.x,u.xHp.bz-p.z)>4.5)u.xHp=null;const H=u.xHp;
 if(H&&H.ang&&H.ang.length&&!H.seat){if(now>=H.aiT){const r=xhpRand(u),n=BotBrain.holdNext(H.ang,r),B=xbBrain(u);H.ai=n.k;H.aiT=now+n.dwell*1000;H.e=B?BotBrain.preAimErr(B,r):0;/* bug 8: an average player's placement (~4 deg sd), as the server's holdLook */}const a=H.ang[Math.min(H.ai,H.ang.length-1)];u.xhpA=a;u.xhpP=xhpPitch(u,p,a);return Math.atan2(a.x-p.x,a.z-p.z)+(H.e||0);}
 if(H&&H.seat&&H.ang&&H.ang.length){const a=H.ang[0];u.xhpA=a;u.xhpP=xhpPitch(u,p,a);return Math.atan2(a.x-p.x,a.z-p.z);} // re-seating: keep the main angle (a shoulder step, not a turn away)
 u.xhpA=null;if(!(vx||vz))return null;const hd=Math.atan2(vx,vz);const c=u.xhpC;if(c&&now<c.t+250&&Math.abs(xAng(c.h-hd))<.5)return c.y;
 {const r=xhpRoute(u,p,hd);if(r!=null){u.xhpC={t:now,h:hd,y:r};return r;}}
 const o=[p.x,p.y+1.5,p.z];XHP.ANG.length=XHP.DEP.length=0;for(let i=-6;i<=6;i++){const a=hd+i*.21;XHP.ANG.push(a);XHP.DEP.push(xhpDepth(o,a,40));}
 const y=BotBrain.cornerPick(XHP.ANG,XHP.DEP,hd);u.xhpC={t:now,h:hd,y:y==null?hd:y};return u.xhpC.y;}
// Route-ahead pre-aim (bug lane 2026-11-03, user: "the bots aren't preaiming"; BotBrain.routeCorner, = server routeLook):
// walking, the crosshair goes first to where the bot's own nav route toward its goal (xUg) leaves its sight - the corner it
// is about to clear, at head height - and only then to the generic opening edge (cornerPick). Within 75 deg of the heading
// (no walking backwards looking at a corner behind); routes come from nmPath's cache, at most XRT3.max new searches a frame.
var XRT3={f:-1,n:0,max:2,P:null,Q:null};
function xhpRoute(u,p,hd){const C=nmActive(),g=u.xUg;if(!C||!C.nav||!g||!BotBrain.routeCorner)return null;const s=nmNear(C,p.x,p.z,p.y),e=nmNear(C,g[0],g[1],p.y);if(s<0||e<0||s===e)return null;
 const NL=C.nav.nodes.length;if(!NM.routeCache.has(s*NL+e)){if(XRT3.f!==XNF){XRT3.f=XNF;XRT3.n=0;}if(XRT3.n>=XRT3.max)return null;XRT3.n++;}
 const R=nmPath(C,s,e);if(!R||R.length<2)return null;const N=C.nav.nodes,pts=[[p.x,p.y,p.z]];for(let i=1;i<R.length&&pts.length<12;i++)pts.push(N[R[i]]);
 const eye=XRT3.P||(XRT3.P=new RV()),q=XRT3.Q||(XRT3.Q=new RV());eye.set(p.x,p.y+1.5,p.z);const c=BotBrain.routeCorner(pts,n=>los(eye,q.set(n[0],n[1]+1.5,n[2])));if(!c)return null;
 const y=Math.atan2(c[0]-p.x,c[2]-p.z);return Math.abs(xAng(y-hd))<1.3?y:null;}
if(typeof xFace==='function'){const f0=xFace;xFace=function(u,dt,vx,vz){if(u)u.xhpY=false;if(u&&u.g&&!(u.hearT>0)&&!(typeof xbGlance==='function'&&xbGlance(u))){let t=null;try{t=xhpYaw(u,dt,vx,vz);}catch(e){t=null;}
  if(t!=null){const y=typeof xbFaceTo==='function'?xbFaceTo(u,t,dt):null;u.g.rotation.y=y!==null?y:u.g.rotation.y+xAng(t-u.g.rotation.y)*Math.min(1,dt*8);u.xhpY=true;return;}}return f0.apply(this,arguments);};}
// (2b) Pre-aiming what it heard or last saw (lane-preaim; integrate-16 probe: offline crosshair within 10 deg of the enemy at
// a fresh fight 37 % vs the server's 48 %). Off-fight the view went to the raw spot of a sound (xHear: hearT) or of the
// freshest contact (xbGlance) - a spot behind cover, so the enemy came round the corner 13-50 deg off it (seed 3: 42 of 53
// fresh fights started in hear mode, 11 under 10 deg). Now it goes to the corner that enemy has to come round: the nav route
// from the bot to the spot, first break of the bot's eye line, at head height (BotBrain.pathCorner; the spot itself when the
// route is in view, the raw spot when no corner fits: another floor, a wall at the shoulder). Same information as before (the
// spot it heard / remembered), at the bot's own turn rate and hand acceleration (xbFaceTo), a little off like a player's
// (BotBrain.preAimErr, own seeded stream: no draw taken from xbRand). A route search (nmPath, cached)
// and its eye-line rays run only when the bot's or the spot's nav node changes, at most XPA.max a frame (else the last
// corner while the spot is within 3 m of it, else the raw spot).
var XPA={f:-1,n:0,max:2,P:null,Q:null};
function xpaCorner(u,tx,ty,tz){const C=nmActive();if(!C||!C.nav)return null;const p=u.g.position,s=nmNear(C,p.x,p.z,p.y),e=nmNear(C,tx,tz,Number.isFinite(ty)?ty:p.y);if(s<0||e<0)return null;
 const K=u.xpaK,key=s*C.nav.nodes.length+e;if(K&&K.C===C&&K.key===key)return K.pt;
 if(XPA.f!==XNF){XPA.f=XNF;XPA.n=0;}if(XPA.n>=XPA.max)return K&&K.C===C&&Math.hypot(K.tx-tx,K.tz-tz)<3?K.pt:null;XPA.n++;
 const N=C.nav.nodes,R=s===e?[s]:nmPath(C,s,e),pts=[[p.x,p.y,p.z]];if(!R||!R.length||R[R.length-1]!==e){u.xpaK={C,key,tx,tz,pt:null};return null;}
 for(let i=1;i<R.length;i++)pts.push(N[R[i]]);pts.push([tx,Number.isFinite(ty)?ty:N[e][1],tz]);
 const eye=XPA.P||(XPA.P=new RV()),q=XPA.Q||(XPA.Q=new RV());eye.set(p.x,p.y+1.5,p.z);
 const pt=BotBrain.pathCorner(pts,n=>los(eye,q.set(n[0],n[1]+1.5,n[2]))),B=xbBrain(u);u.xpaK={C,key,tx,tz,pt,o:B?BotBrain.preAimErr(B,BotRoutes.rng(BotRoutes.hash((u.name||'')+'|pre|'+key))):0};return pt;}
// the spot to pre-aim: a fresh sound (hearT; its height when xHear below noted it, a trade / hold spot has none) else the freshest contact; null = none
function xpaSpot(u){if(u.hearT>0&&u.hear){const H=u.xpaH;return [u.hear[0],H&&H[0]===u.hear[0]&&H[2]===u.hear[1]?H[1]:null,u.hear[1]];}const c=typeof xbGlance==='function'?xbGlance(u):null;return c?[c.x,c.y,c.z]:null;}
if(typeof xHear==='function'){const h0=xHear;xHear=function(p){const r=h0.apply(this,arguments);try{if(p&&Number.isFinite(p.y))for(const L of [bots,allies])for(const u of L)if(u&&u.hearT>=1.2&&u.hear&&u.hear[0]===p.x&&u.hear[1]===p.z)u.xpaH=[p.x,p.y,p.z];}catch(e){}return r;};}
// (2c) Human prefire (bots-human-4; = server spike.js botPrefire, shared BotBrain.prefireCall): a bot that heard / saw an enemy
// in the last PREFIRE.window s and is clearing the corner that enemy comes round (its view already on it, 2.5-14 m of it) or holds
// an angle with a fresh sound in front of it, now and then fires a short burst at that corner before the enemy shows - from its
// own memory only (xbBest: a heard spot, never the real position). One seeded decision per bot, contact and window (not per
// frame); the burst ends at first sight. Sound + tracer + one round of its magazine per shot; no damage (nobody is in the line it knows of).
var XPF={e:null,d:null};
function xbPrefire(u,dt,k){if(!window.BotBrain||!u||!u.g||u.nt||!xhpOn(u)||typeof xbAm!=='function')return;const F=BotBrain.PREFIRE,now=xbNow(),A=u.xPf,Am=xbAm(u);
 if(A&&now<A.until){if((u.see||0)>0||xbAmBlocked(u)||!xbAmGun(Am.w)){u.xPf=null;return;}if(now>=A.start&&botCanShoot(u)&&(typeof botStopped!=='function'||botStopped(u))){u.cd=(u.cd||0)-dt;/* stop to shoot, as every other page-side shot (botStopped): a burst waits for the counter-strafe */if(u.cd<=0){const W=(typeof WEAP!=='undefined'&&WEAP[Am.w])||{},p=u.g.position,e=XPF.e||(XPF.e=new RV()),d=XPF.d||(XPF.d=new RV());u.cd=1/(W.rate||4);xbAmFire(u,Am.w);e.set(p.x,(p.y||0)+1.5,p.z);d.set(A.tx-e.x,A.ty-e.y,A.tz-e.z).normalize();try{SFX.at(p,Am.w);}catch(er){}try{bFx(e,d,null,Math.min(40,A.dist+4));}catch(er){}A.n=(A.n||0)+1;if(A.n>=A.shots)A.until=0;}}return;}
 if((u.see||0)>0||(u.ts||0)>0||u.blind>0||u.xFd||xbAmBlocked(u)||!xbAmGun(Am.w))return;
 const c=xbBest(u,F.window);if(!c)return;const key=c.id+'|'+Math.floor(now/F.window);if(u.xPfKey===key)return;const B=xbBrain(u);if(!B)return;
 const p=u.g.position,yaw=u.g.rotation.y;let kind,aimErr,dist,tx,ty,tz;
 if(u.mv){if(!k)return;kind='contact';aimErr=Math.abs(xAng(yaw-Math.atan2(k[0]-p.x,k[2]-p.z)));dist=Math.hypot(k[0]-p.x,k[2]-p.z);tx=k[0];ty=(k[1]||0)+1.5;tz=k[2];}
 else{if(!u.xHp||c.kind!=='heard')return;kind='hold';aimErr=Math.abs(xAng(yaw-Math.atan2(c.x-p.x,c.z-p.z)));dist=Math.hypot(c.x-p.x,c.z-p.z);tx=c.x;ty=(c.y||p.y||0)+1.5;tz=c.z;}
 const rand=BotRoutes.rng(BotRoutes.hash((u.name||'')+'|prefire|'+key+'|'+xbvSeed())),call=BotBrain.prefireCall(B,rand,{kind,age:now-c.t,aimErr,dist,seen:c.kind==='seen',moving:!!u.mv,cool:now<(u.xPfNext||0),busy:false,armed:true});
 if(!call)return;u.xPfKey=key;u.xPf={start:now+call.delay,until:now+call.delay+call.dur,shots:call.shots,n:0,kind,tx,ty,tz,dist,aimErr,age:now-c.t};u.xPfNext=u.xPf.until+F.cool;u.xPrefires=(u.xPrefires||0)+1;}
if(typeof xFace==='function'){const f1=xFace;xFace=function(u,dt,vx,vz){if(u&&u.g&&xhpOn(u)){let k=null;try{const S=xpaSpot(u);k=S&&xpaCorner(u,S[0],S[1],S[2]);}catch(e){k=null;}
  try{xbPrefire(u,dt,k);}catch(e){}
  const p=u.g.position,y=k?xbFaceTo(u,Math.atan2(k[0]-p.x,k[2]-p.z)+(u.xpaK&&u.xpaK.o||0),dt):null;if(y!==null){if(u.hearT>0)u.hearT-=dt;u.g.rotation.y=y;u.xpaA=k;return;}}if(u)u.xpaA=null;return f1.apply(this,arguments);};}
// (3) Out of the geometry. A bot whose capsule ends up inside the map (snapped onto a crate lip / ledge by the floor
// follow, or spawned against one: every axis move then reads blocked and it stands there for the rest of the round - one
// defender on Ascent did on 55b5ef7) is put back on the nearest clear navigation node within 3 m after 0.6 s stuck.
function xbUnembed(u,dt){if(!u||!u.g||u.nt||u.xk!=null||u.xj!=null||u.ku>0||u.xup||typeof nmActive!=='function')return false;const C=nmActive();if(!C||!C.nav)return false;const p=u.g.position;
 if(!blocked(p.x,p.z,.45,p.y)){u.xEmT=0;return false;}if((u.xEmT=(u.xEmT||0)+dt)<.6)return false;u.xEmT=0;
 const N=C.nav.nodes;let best=-1,bd=9;for(let i=0;i<N.length;i++){const n=N[i];if(Math.abs(n[0]-p.x)>3||Math.abs(n[2]-p.z)>3||Math.abs(n[1]-p.y)>1.5)continue;if(C.playable&&!C.playable[i])continue;const d=Math.hypot(n[0]-p.x,n[2]-p.z)+Math.abs(n[1]-p.y);if(d>=bd)continue;if(blocked(n[0],n[2],.45,n[1]))continue;bd=d;best=i;}
 if(best<0)return false;const n=N[best];(XBV.emlog||(XBV.emlog=[])).push({name:u.name,from:[+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)],to:best});if(XBV.emlog.length>100)XBV.emlog.shift();
 p.x=n[0];p.y=n[1];p.z=n[2];u.np=null;u.uw=null;u.usP=null;if(u.smMotor){u.smMotor.vx=0;u.smMotor.vz=0;}return true;}
if(typeof xUn==='function'){const un0=xUn;xUn=function(u,dt,vx,vz){try{xbUnembed(u,dt);}catch(e){}return un0.apply(this,arguments);};}
// (4) Reloading like a player (lane-botfeel; = server Simulation botReloading / botReloadHold, shared BotBrain.reloadPlay /
// reloadBack / trailNote / reloadSpot). A bot whose gun is reloading (BOT AMMO A.rl; a per-round reload with rounds left
// still fires) while it sees the enemy backs off - toward where it peeked from (u.xbTr: its unseen trail) when that is close,
// else straight away (to a free side when a wall is behind) - instead of strafing / standing in the enemy's sight (xFight ->
// u.xbRc, the fight loops' stand-still skips it); unsighted mid-reload with a remembered enemy within RELOAD.hold m it holds
// the angle (no re-peek) until reloaded. xbReHold runs every unsighted frame of the fight loops and keeps the trail.
const XRB_V=[0,0];
function xbReloading(u){const A=u&&!u.nt&&u.xAm;return !!A&&A.rl>0&&!(typeof XRLP!=='undefined'&&XRLP[A.w]&&A.mag>0);}
function xbReBack(u,tx,tz){u.xbRc=0;if(!window.BotBrain||!u.g||!xbReloading(u)||BotBrain.reloadPlay({reloading:true,seen:true})!=='back')return null;const p=u.g.position,c=BotBrain.reloadSpot(u.xbTr,p.x,p.z),y=p.y,
 v=BotBrain.reloadBack(p.x,p.z,c?c[0]:null,c?c[1]:null,tx,tz,(x,z)=>!blocked(x,z,.45,y));XRB_V[0]=v[0];XRB_V[1]=v[1];u.xbRc=1;return XRB_V;}
function xbReHold(u){if(!u||!u.g||!window.BotBrain)return false;u.xbRc=0;const p=u.g.position;u.xbTr=BotBrain.trailNote(u.xbTr||[],p.x,p.z,xbNow());if(!xbReloading(u))return false;
 const sp=typeof FV!=='undefined'&&FV&&FV.sp,car=mode==='five'&&!!sp&&sp.st==='carry'&&sp.c===u,k=xbBest(u,BotBrain.SENSE.hunt);
 return BotBrain.reloadPlay({reloading:true,seen:false,contactD:k?Math.hypot(k.x-p.x,k.z-p.z):null,carrier:car})==='hold';}
// (5) Corner holds drawn like the server's (lane-botfeel; BotBrain.peek / PEEK, = server Simulation.peekMove). xPeekThink
// never held an angle, so offline bots never waited on a corner (09a42d4 seeds 3/5/7: 0 holds in 150 fights). A new peek onto a known
// contact now draws its kind from the bot's personality (BotBrain.peek: P.peek weights, +wide with a mate within 6 m, a sniper: jiggle /
// hold, the Spike carrier: tight) on its own seeded stream (u.xbPkR: the other per-bot streams are untouched); when it draws a hold
// (pk 4) the bot stands on the angle PEEK.hold s, then peeks tight; any other draw keeps xPeekThink's own jiggle / wide / tight
// (the full personality jiggle / wide draw made first contacts land far off the crosshair: test_bot_play_offline median 36 deg > 34).
const XPK_K={jiggle:1,wide:2,tight:3,hold:4},XPK_V=[0,0];
function xbPkRand(u){return u.xbPkR||(u.xbPkR=BotRoutes.rng(BotRoutes.hash((u.name||'')+'|pk|'+xbvSeed()+'|'+xbvKey())));}
function xbPkPick(b,ew,tm,wp){const B=xbBrain(b);if(!B)return null;const p=b.g.position;let mate=false;
 for(const o of tm)if(o!==b&&o.alive&&o.g&&Math.abs(o.g.position.x-p.x)+Math.abs(o.g.position.z-p.z)<6){mate=true;break;}
 if(!mate&&wp&&player&&player.hp>0&&Math.hypot(player.x-p.x,player.z-p.z)<6)mate=true;
 const sp=typeof FV!=='undefined'&&FV&&FV.sp,car=mode==='five'&&!!sp&&sp.st==='carry'&&sp.c===b,r=xbPkRand(b),st=BotBrain.peek(B,r,{mate,sniper:ew==='Operator'||ew==='Marshal',carrier:car,trade:b.trT>0});
 b.pkH=BotBrain.PEEK.hold[0]+r()*(BotBrain.PEEK.hold[1]-BotBrain.PEEK.hold[0]);return XPK_K[st]||3;}
if(typeof xPeekThink==='function'){const pk0=xPeekThink;xPeekThink=function(b,dt,see,fresh,d,ew,tm,wp){const k0=b?b.pk:0,r=pk0.apply(this,arguments);try{if(b&&b.g&&!k0&&b.pk&&window.BotBrain){const k=xbPkPick(b,ew,tm||[],wp);if(k===4){b.pk=4;b.pkP=0;b.pkN=0;}else if(k===2&&b.trT>0){b.pk=2;b.pkP=0;b.pkN=0;}/* lane-botfeel2: a trade is swung wide */}}catch(e){}return r;};}
if(typeof xPeekMove==='function'){const pm0=xPeekMove;xPeekMove=function(b,dt,d,dx,dz,vx,vz){if(b&&b.pk===4&&d<9){b.pkP=(b.pkP||0)+dt;if(b.pkP<(b.pkH||1.5)){XPK_V[0]=0;XPK_V[1]=0;return XPK_V;}b.pk=3;b.pkP=0;}return pm0.apply(this,arguments);};}
// (6) Trading like a player (lane-botfeel2; BotBrain.TRADE, = server SpikeSimulation.botSense / Simulation.applyHit): kill /
// allyDie stamp the victim with its killer's name (u.xKb: the killfeed, read by the trade wrapper above) and the killer bot
// with the time of its kill (u.xKillT: its next fight inside TRADE.focus s reacts late, xbEngage); a trader (trT) clearing the
// corner onto the killer swings wide (BotBrain.peek ctx.trade; into an Operator it still jiggles / holds). The trade draw runs
// on its own seeded per-bot stream (xbTrRand), so the other per-bot streams are untouched.
function xbTrRand(u){return u.xbTrR||(u.xbTrR=BotRoutes.rng(BotRoutes.hash((u.name||'')+'|trade|'+xbvSeed()+'|'+xbvKey())));}
function xbKillStamp(v,by){try{if(!v||v.alive||!window.BotBrain)return;v.xKb=by;const now=xbNow();for(const L of [bots,allies])for(const o of L)if(o&&o.name===by&&o.alive){o.xKillT=now;return;}}catch(e){}}
if(typeof kill==='function'){const k0=kill;kill=function(b,hs,by){const al=b&&b.alive,r=k0.apply(this,arguments);if(al&&b&&!b.alive)xbKillStamp(b,by||'You');return r;};}
if(typeof allyDie==='function'){const a0=allyDie;allyDie=function(a,by){const al=a&&a.alive,r=a0.apply(this,arguments);if(al&&a&&!a.alive)xbKillStamp(a,by);return r;};}
// (7) Moving quietly (lane-botfeel2; BotBrain.quiet / WALK, = server SpikeSimulation.bot): in a 5v5 round an unsighted bot with
// an enemy it knows of (its memory: d is xbKnown's distance, 1e9 when it knows nothing) within WALK.range m shift-walks (silent
// footsteps; was 12 m) - not while trading (trT), swinging wide / jiggling (pk 2 / 1), carrying the Spike, or when the clock
// forces a run (a defender with under 20 s of fuse, an attacker stopping a defuse). Scoped holders keep walking as before.
if(typeof botWalk==='function'){const bw0=botWalk;botWalk=function(u,see,d){if(!window.BotBrain||mode!=='five'||FV.dm||!u||u.scp)return bw0.apply(this,arguments);
 const sp=FV.sp,atk=allies.indexOf(u)>=0?!!FV.atk:!FV.atk,rush=!!sp&&sp.st==='plant'&&(atk?!!sp.du:(sp.t||0)<20);
 if(atk&&sp&&sp.st==='plant'&&!sp.du&&!see&&!(u.trT>0)&&u.g&&Math.hypot(u.g.position.x-sp.x,u.g.position.z-sp.z)<20)return true;/* bots-natural: a posted attacker (Spike down, no defuse on) moves silently near it - re-seats, hiding - instead of running */
 return BotBrain.quiet({contactD:d<1e8?d:null,see:!!see,trading:u.trT>0,wide:u.pk===2||u.pk===1,carrier:!!sp&&sp.st==='carry'&&sp.c===u,rush});};}
// ---- END BOT VARIETY ----
