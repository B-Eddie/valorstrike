// ---- ABILITY EQUIP ----
// Sova Recon Bolt / Shock Bolt flight, shared by the offline client (inlined by work/install_valorant.py as window.SovaBolt)
// and the trusted server (server/src/abilities.js). Valorant (wiki.playvalorant.com/en-us/Sova): HOLD FIRE to extend the
// range of the bolt, ALT FIRE to add up to two bounces. The charge time, speeds, gravity and bounce loss are not on the
// wiki; the values below are this project's (tap ~ 12 m on flat ground, full charge carries across a site).
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.SovaBolt=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const BOLT={charge:1,vMin:20,vMax:50,g:12,keep:.8,maxBounces:2,maxT:5,step:1/30};
 // power 0..1 from the time FIRE was held (BOLT.charge s = full)
 function power(held){return Math.max(0,Math.min(1,(+held||0)/BOLT.charge));}
 function bounces(n){n=Math.floor(+n||0);return Math.max(0,Math.min(BOLT.maxBounces,n));}
 function speed(pw){return BOLT.vMin+(BOLT.vMax-BOLT.vMin)*Math.max(0,Math.min(1,+pw||0));}
 // o: start [x,y,z], d: unit aim, pw: 0..1, nb: bounces 0..2.
 // rayN(o,d,max) -> {distance, normal:[x,y,z]} | null for the map; ground(x,z,y) -> floor height under y (or -Infinity).
 // Returns {end:[x,y,z], t: flight time, pts:[[x,y,z,t],...] (start, every bounce, end), tr: the same plus a point every
 // step (for drawing the arc), n: surface normal at the end}.
 function path(o,d,pw,nb,rayN,ground){
  const v0=speed(pw);let p=[o[0],o[1],o[2]],v=[d[0]*v0,d[1]*v0,d[2]*v0],t=0,left=bounces(nb);const pts=[[p[0],p[1],p[2],0]],tr=[[p[0],p[1],p[2],0]];let n=null;
  while(t<BOLT.maxT){
   const dt=BOLT.step,q=[p[0]+v[0]*dt,p[1]+v[1]*dt-BOLT.g*dt*dt/2,p[2]+v[2]*dt],s=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],len=Math.hypot(s[0],s[1],s[2])||1e-9,u=[s[0]/len,s[1]/len,s[2]/len];
   let hit=rayN?rayN(p,u,len):null;
   if(!hit&&ground){const gy=ground(q[0],q[2],p[1]+.05);if(Number.isFinite(gy)&&q[1]<gy){const f=Math.max(0,Math.min(1,(p[1]-gy)/Math.max(1e-9,p[1]-q[1])));hit={distance:len*f,normal:[0,1,0]};}}
   if(hit&&hit.distance<=len){
    const f=hit.distance/len;t+=dt*f;let nn=hit.normal||[-u[0],-u[1],-u[2]];const nl=Math.hypot(nn[0],nn[1],nn[2])||1;nn=[nn[0]/nl,nn[1]/nl,nn[2]/nl];
    if(nn[0]*u[0]+nn[1]*u[1]+nn[2]*u[2]>0)nn=[-nn[0],-nn[1],-nn[2]];// face the bolt
    p=[p[0]+u[0]*hit.distance+nn[0]*.03,p[1]+u[1]*hit.distance+nn[1]*.03,p[2]+u[2]*hit.distance+nn[2]*.03];
    v[1]-=BOLT.g*dt*f;
    if(left>0){left--;const k=v[0]*nn[0]+v[1]*nn[1]+v[2]*nn[2];v=[(v[0]-2*k*nn[0])*BOLT.keep,(v[1]-2*k*nn[1])*BOLT.keep,(v[2]-2*k*nn[2])*BOLT.keep];pts.push([p[0],p[1],p[2],t]);tr.push([p[0],p[1],p[2],t]);continue;}
    n=nn;break;}
   p=q;v[1]-=BOLT.g*dt;t+=dt;tr.push([p[0],p[1],p[2],t]);}
  const r=v=>Math.round(v*1000)/1000;p=p.map(r);t=Math.round(t*1000)/1000;pts.push([p[0],p[1],p[2],t]);tr.push([p[0],p[1],p[2],t]);
  return {end:p,t,pts:pts.map(a=>a.map(r)),tr,n};
 }
 function at(tr,t,out){let i=1;while(i<tr.length-1&&tr[i][3]<t)i++;const a=tr[i-1],b=tr[i]||a,k=b[3]>a[3]?Math.max(0,Math.min(1,(t-a[3])/(b[3]-a[3]))):1;out[0]=a[0]+(b[0]-a[0])*k;out[1]=a[1]+(b[1]-a[1])*k;out[2]=a[2]+(b[2]-a[2])*k;return out;}
 // Sage Slow Orb (wiki Slow_Orb: Class 3 projectile, "detonates on contact with horizontal terrain"): the uncharged (Class 3) bolt arc, no
 // bounce; a wall contact drops it straight down to the floor below. Returns {end, t (flight + drop), tr}.
 function orb(o,d,rayN,ground){const P=path(o,d,0,0,rayN,ground);if(P.n&&P.n[1]<.7&&ground){const gy=ground(P.end[0],P.end[2],P.end[1]);if(Number.isFinite(gy)&&gy<P.end[1]){const h=P.end[1]-gy,dt=Math.sqrt(2*h/BOLT.g),r=v=>Math.round(v*1000)/1000;P.t=r(P.t+dt);P.end=[P.end[0],r(gy),P.end[2]];P.tr.push([P.end[0],P.end[1],P.end[2],P.t]);}}return P;}
 // Neon Relay Bolt (wiki Relay_Bolt): thrown instantly, bounces once, a concussive zone on the first horizontal floor under EACH
 // surface impact (1.0 s windup, 5 m, 2.5 s, v11.08); the bolt is gone after 5 s without its second impact. The throw speed is not
 // on the wiki: RELAY.v is this project's (the Class 3 Sova bolt arc at about 30 m/s). Returns {tr, hits:[{p:[x,y,z] impact,
 // g:[x,floor y,z] zone centre, t}]} - 1 hit when the bolt timed out in the air after its bounce, else 2.
 const RELAY={v:30};
 function relay(o,d,rayN,ground){const P=path(o,d,(RELAY.v-BOLT.vMin)/(BOLT.vMax-BOLT.vMin),1,rayN,ground),r=v=>Math.round(v*1000)/1000,hits=[];
  for(let i=1;i<P.pts.length;i++){const q=P.pts[i];if(i===P.pts.length-1&&!P.n)break;/* timed out: no impact */let gy=ground?ground(q[0],q[2],q[1]+.05):q[1];if(!Number.isFinite(gy)||gy>q[1]+.05)gy=q[1];hits.push({p:[q[0],q[1],q[2]],g:[q[0],r(gy),q[2]],t:q[3]});}
  return {tr:P.tr,hits,t:P.t};}
 return {BOLT,power,bounces,speed,path,at,orb,relay,RELAY};
});
// Meddle temporal HP debt shared by offline/server. Wiki /Meddle: max 90, total 5 s;
// decay ramp .75 s and restoration 1.75 s are wiki estimates, NOT measured game-file values.
// Other sources' decay debts are separate; overlapping-source stacking is not accepted yet.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.MeddleDecay=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const C={max:90,ramp:.75,restore:1.75,life:5};
 function begin(u,t){if(u.medDecay)return false;u.medDecay={start:t,last:t,debt:0,applied:0,cap:Math.max(100,u.hp)};return true;}
 function tick(u,t,alive,maxHp){const s=u.medDecay;if(!s)return;if(!alive){u.medDecay=null;return;}
  const age=Math.max(0,t-s.start),want=C.max*Math.min(1,age/C.ramp),add=Math.max(0,want-s.applied);
  if(add>0){const n=Math.min(add,Math.max(0,u.hp-1));u.hp-=n;s.debt+=n;s.applied=want;}
  const a=Math.max(0,s.last-s.start-(C.life-C.restore)),b=Math.max(0,age-(C.life-C.restore));
  if(b>a){const n=Math.min(s.debt,(b-a)*C.max/C.restore);s.debt-=n;u.hp+=Math.min(n,Math.max(0,Math.max(maxHp||100,s.cap)-u.hp));}
  s.last=t;if(age>=C.life){if(s.debt>1e-8)u.hp+=Math.min(s.debt,Math.max(0,Math.max(maxHp||100,s.cap)-u.hp));u.medDecay=null;}
 }
 return {C,begin,tick};
});
// Jett Cloudburst flight, shared by the offline client (inlined by work/install_valorant.py as window.Cloudburst) and the
// trusted server (server/src/abilities.js). Valorant (wiki.playvalorant.com/en-us/Cloudburst): cast INSTANTLY, the
// projectile is thrown forward; holding the ability key turns it into a missile that follows the crosshair; on release
// it falls again (gravity), and it cannot be steered again after that. It becomes the smoke where it hits a surface or
// after 2 s in the air (wiki "maximum travel time in air"); smoke 2.5 s (includes 0.6 s deployment), radius 3.35 m.
// Throw speed, steer speed, turn rate and gravity are not on the wiki: this project's values (a flat tap lands ~10 m ahead).
// Steering CURVES the flight (playvalorant.com Jett: "HOLD the ability key to curve the cloud in the direction of your
// crosshair"): the velocity turns toward the crosshair at most CB.turn rad/s (~230 deg/s, a ~3.5 m turning circle at 14 m/s),
// it no longer snaps onto the crosshair in one step (user 2026-10-27 "Jett's smoke C ability isn't supposed to be like that").
// The projectile leaves Jett's throwing hand (CB.hand: forward / right / down of the eye), not the middle of the screen.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.Cloudburst=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const CB={speed:18,steer:14,turn:4,g:9,maxT:2,life:2.5,radius:3.35,lo:1.5,hi:4,back:.3,hand:[.35,.16,-.2]};
 // o: eye [x,y,z], d: unit aim. held: the key is down at the cast (it is, for a key press); it drops for good on release.
 // hand(o, d): the throwing hand for eye o and unit aim d (forward CB.hand[0], right CB.hand[1], up CB.hand[2] in the view frame)
 function hand(o,d){const f=CB.hand,h=Math.hypot(d[0],d[2]),r=h>1e-6?[-d[2]/h,0,d[0]/h]:[1,0,0],u=[r[1]*d[2]-r[2]*d[1],r[2]*d[0]-r[0]*d[2],r[0]*d[1]-r[1]*d[0]];
 return [o[0]+d[0]*f[0]+r[0]*f[1]+u[0]*f[2],o[1]+d[1]*f[0]+r[1]*f[1]+u[1]*f[2],o[2]+d[2]*f[0]+r[2]*f[1]+u[2]*f[2]];}
 function start(o,d){const p=hand(o,d);return {o:[o[0],o[1],o[2]],p,v:[d[0]*CB.speed,d[1]*CB.speed,d[2]*CB.speed],t:0,held:true};}
// turn unit vector a toward unit vector b by at most ang radians (slerp in their plane; b exactly when within ang)
 function turnToward(a,b,ang){const c=Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])),th=Math.acos(c);if(th<=ang||th<1e-6)return [b[0],b[1],b[2]];
 let w=[b[0]-a[0]*c,b[1]-a[1]*c,b[2]-a[2]*c],wl=Math.hypot(w[0],w[1],w[2]);if(wl<1e-6){w=Math.abs(a[1])<.9?[a[2],0,-a[0]]:[0,a[2],-a[1]];wl=Math.hypot(w[0],w[1],w[2])||1;}
 const k=Math.cos(ang),q=Math.sin(ang)/wl;return [a[0]*k+w[0]*q,a[1]*k+w[1]*q,a[2]*k+w[2]*q];}
 // One step. aim: the caster's current unit aim while the key is held, null otherwise (ends steering for good).
 // ray(o,d,max) -> hit distance (Infinity / > max: none); ground(x,z,y) -> floor height under y (or -Infinity).
 // Returns the landing point [x,y,z] (the projectile stops) or null while it flies.
 function step(st,dt,aim,ray,ground){
  if(!(dt>0))return null;
  if(st.held&&aim&&aim.every(Number.isFinite)){const l=Math.hypot(aim[0],aim[1],aim[2])||1,vl=Math.hypot(st.v[0],st.v[1],st.v[2])||1,n=turnToward([st.v[0]/vl,st.v[1]/vl,st.v[2]/vl],[aim[0]/l,aim[1]/l,aim[2]/l],CB.turn*dt);st.v=[n[0]*CB.steer,n[1]*CB.steer,n[2]*CB.steer];}
  else{st.held=false;st.v[1]-=CB.g*dt;}
  const p=st.p,q=[p[0]+st.v[0]*dt,p[1]+st.v[1]*dt,p[2]+st.v[2]*dt],s=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],len=Math.hypot(s[0],s[1],s[2])||1e-9,u=[s[0]/len,s[1]/len,s[2]/len];
  let hit=ray?ray(p,u,len):Infinity;if(!(Number.isFinite(hit)&&hit<=len))hit=null;
  if(hit==null&&ground){const gy=ground(q[0],q[2],p[1]+.05);if(Number.isFinite(gy)&&q[1]<gy){hit=len*Math.max(0,Math.min(1,(p[1]-gy)/Math.max(1e-9,p[1]-q[1])));}}
  if(hit!=null){const b=Math.min(CB.back,hit);st.p=[p[0]+u[0]*(hit-b),p[1]+u[1]*(hit-b),p[2]+u[2]*(hit-b)];st.t+=dt*hit/len;st.held=false;return st.p.slice();}
  st.p=q;st.t+=dt;if(st.t>=CB.maxT){st.held=false;return st.p.slice();}
  return null;
 }
 // Smoke centre height for a landing point: between floor + lo and floor + hi (a floor landing still smokes at head height).
 function centreY(y,floor){const f=Number.isFinite(floor)?floor:0;return Math.max(f+CB.lo,Math.min(f+CB.hi,y));}
 return {CB,start,step,centreY,hand,turnToward};
});
// Valorant ability layer (work/ability_equip_runtime.js, installed by work/install_valorant.py).
// Keys: Valorant's defaults are C (ability 1), Q (ability 2), E (signature), X (ultimate); crouch is Ctrl. The game listens
// for those default codes and the keymap layer (XKB / xKbRev) translates a rebound physical key to them, so the HUD slot
// labels must show the PHYSICAL key the player bound, not the letter of the default.
const XAB_SLOTS = [["jC", "abC"], ["jQ", "abQ"], ["jE", "abE"], ["jX", "abX"]];
function xAbKeyLbl() {
  for (const [id, a] of XAB_SLOTS) { const s = $(id), b = s && s.querySelector("b"), t = xKbName(XS.keys[a] || XKB.find((r) => r[0] === a)[2]); if (b && b.textContent !== t) b.textContent = t; }
}
// Bind migration: a stored map from before the C/Q/E/X layout (abilities on Z/X/C with ping elsewhere) is a set of
// defaults the player never chose; move it to Valorant's defaults. A map the player edited (anything else) is kept.
function xAbMigrate(k) {
  const legacy = k.abC === "KeyZ" && k.abQ === "KeyX" && k.abE === "KeyC";
  if (!legacy) return false;
  k.abC = "KeyC"; k.abQ = "KeyQ"; k.abE = "KeyE"; k.abX = "KeyX"; if (k.ping === "KeyC" || k.ping === "KeyQ" || k.ping === "KeyE" || k.ping === "KeyX") k.ping = "KeyZ";
  if (k.crouch === "KeyC") k.crouch = "ControlLeft";
  return true;
}
try { if (xAbMigrate(XS.keys)) xKbSave(); } catch (e) {}
{ const r0 = xKbRender; xKbRender = function () { const v = r0.apply(this, arguments); try { xAbKeyLbl(); } catch (e) {} return v; }; }
try { xAbKeyLbl(); } catch (e) {}
// ---- Equip-then-fire (Valorant ability use flow) ----
// Press an ability key -> the ability is EQUIPPED (gun lowered, ability item drawn over its wiki equip time, XAB_EQT). FIRE (left click) throws /
// places it, ALT FIRE (right click) casts its alternate (underhand / curve right / heal self ...). The throw leaves the hand
// after XABT.rel s; the gun comes back over XABT.rec s. The gun cannot fire from equip until it is back up. A weapon key
// (1 / 2 / 3, wheel) or the same ability key again puts it away; another ability key switches to that ability. Abilities
// Valorant casts INSTANTLY (Jett Cloudburst / Updraft / Tailwind, Reyna Devour / Dismiss / Empress, Phoenix Run It Back ...)
// and recasts of an ability already out (detonate, trigger, return, drone / camera control, the ult guns) keep the
// immediate key press. A click during the draw is buffered; a cast the kit refuses (no target) stays in hand.
const XABT = { draw: 0.5, rel: XAB_REL, rec: 0.45 }; // rel: the hand release, shared with the wiki windups (XAB_WIND / xWf); draw: fallback equip time
// Equip times (seconds from the key press until the ability is in hand and FIRE works), from each ability's wiki page
// ("Equip time" row, wiki.playvalorant.com/en-us/<Ability>, fetched 2026-10-25). Not listed: Blast Pack, Cyber Cage,
// Neural Theft -> XABT.draw (0.5 s).
const XAB_EQT = {
  Deadlock: { c: 0.8 }, Phoenix: { c: 0.8, q: 0.8, e: 0.8 }, Sova: { c: 0.9, q: 0.8, e: 0.8, x: 0.8 }, Sage: { c: 0.8, q: 0.5, e: 0.5, x: 0.8 }, Reyna: { c: 0.77 },
  Omen: { c: 0.5, q: 1.1, e: 0.6 }, Killjoy: { c: 0.74, q: 0.85, e: 1.1, x: 0.8 }, Raze: { c: 1.1, e: 0.8 }, Skye: { c: 0.8, q: 0.8, e: 0.8, x: 0.8 },
  Breach: { c: 0.9, q: 1.1, e: 0.8, x: 1.1 }, Cypher: { c: 0.8, e: 0.8 }, Chamber: { c: 1.0, e: 0.8 } };
function xEqT(k) { const t = XAB_EQT[J.pick]; return (t && t[k]) || XABT.draw; }
// After the cast (qa-34; = server/src/windups.js UNEQUIP / REEQ_INSTANT / REEQUIP / recoverTime): the ability is put away over
// its wiki "Unequip time" (rec: the cast clip runs from the release frame to its end), then the last weapon is re-equipped at
// its FAST equip time (Instant for Curveball, Leer, Rendezvous; wiki weapon pages Normal / Fast / Instant) - the gun's native
// equip clip over VM.sw, firing blocked until it is up (Valorant: "After casting an ability, an agent will reequip the last
// weapon ... at its normal, fast, or instant equip time"). Was a flat 0.45 s, gun usable at once after it. Empress +10 %.
const XAB_UNEQ = { Jett: { c: 0.25, e: 0.2 }, Phoenix: { c: 0.5, q: 0.7, e: 0.48 }, Sova: { c: 0.7, q: 0.7, e: 0.7, x: 1 }, Sage: { c: 0.7, q: 0.4, e: 0.7, x: 1 }, Reyna: { c: 0.5, q: 0.5, e: 0.6 }, Omen: { c: 0.7, q: 0.7, e: 0.7 }, Killjoy: { c: 0.7, q: 0.75, e: 0.7, x: 0.15 }, Raze: { c: 0, q: 0.7, e: 0.7 }, Skye: { c: 0.7, q: 0.7, e: 0.85, x: 0.55 }, Breach: { c: 0.7, q: 0.7, e: 0.7, x: 0.4 }, Cypher: { c: 0.7, q: 0.7, e: 0.7, x: 1 }, Chamber: { c: 0.7, e: 0.6 }, Deadlock: { c: 0.7 }, Brimstone: { c: 0.7, q: 0.7 }, Viper: { c: 0.7, x: 1.35 }, Astra: { x: 0.4 }, Neon: { q: 0.7 }, Yoru: { q: 0.5 }, "KAY/O": { c: 0.6, q: 0.6, e: 0.5 }, Fade: { q: 0.7, x: 1 }, Gekko: { c: 0.85 }, Iso: { c: 0.5, q: 0.5 }, Hush: { c: 0.3, e: 0.45 }, Waylay: { c: 0.3, q: 0, e: 0.8 } }; // added 18 agents: wiki "Unequip time" rows (ability-anim-matrix.md)
const XAB_REEQI = { Phoenix: "e", Reyna: "c", Chamber: "e" };
const XAB_REEQ = { Classic: [0.45, 0.15], Shorty: [0.45, 0.15], Frenzy: [0.45, 0.15], Ghost: [0.45, 0.15], Bandit: [0.45, 0.15], Sheriff: [0.6, 0.2], Stinger: [0.45, 0.15], Spectre: [0.45, 0.15], Bucky: [0.6, 0.2], Judge: [0.6, 0.2], Bulldog: [0.6, 0.2], Guardian: [0.6, 0.2], Warden: [0.6, 0.2], Phantom: [0.6, 0.2], Vandal: [0.6, 0.2], Marshal: [0.6, 0.2], Outlaw: [0.6, 0.2], Operator: [0.9, 0.5], Ares: [0.75, 0.25], Odin: [0.75, 0.25], Knife: [0.3, 0] };
function xUneqT(k, ag = J.pick) { const t = XAB_UNEQ[ag]; return t && Number.isFinite(t[k]) ? t[k] : XABT.rec; }
function xReeqT(k, w, ag = J.pick) { const r = XAB_REEQ[w] || XAB_REEQ.Classic, i = (XAB_REEQI[ag] || "").includes(k); let s = 1; try { s = xStimK() || 1; } catch (e) {} return r[i ? 1 : 0] / s; }
function xEqWeap() { try { return vfWeapon(); } catch (e) { return typeof rw !== "undefined" && rw === "knife" ? "Knife" : "Classic"; } }
const XAB_EQ = { // agent -> key -> ready-to-equip test (a charge to spend and nothing of it out waiting for a recast); mirrors server ABILITY_EQUIP
  Deadlock: { c: () => J.c >= 1 && J.cd.c <= 0 },
  Phoenix: { c: () => J.c >= 1 && J.cd.c <= 0, q: () => J.q >= 1 && J.cd.q <= 0, e: () => J.e >= 1 && J.cd.e <= 0 },
  Sova: { c: () => J.c >= 1 && J.cd.c <= 0 && !J.dr, q: () => J.q >= 1 && J.cd.q <= 0 && !J.dr, e: () => J.e >= 1 && !J.dr, x: () => !(J.hf > 0) && J.ult >= K().u && !J.dr },
  Sage: { c: () => J.c >= 1 && J.cd.c <= 0, q: () => J.q >= 1 && J.cd.q <= 0, e: () => J.e >= 1, x: () => J.ult >= K().u },
  Reyna: { c: () => J.c >= 1 && J.cd.c <= 0 },
  Omen: { c: () => J.c >= 1 && J.cd.c <= 0 && !J.om, q: () => J.q >= 1 && J.cd.q <= 0, e: () => J.e >= 1 && J.cd.e <= 0 },
  Killjoy: { c: () => J.c >= 1 && J.cd.c <= 0 && !J.nano.some((n) => !n.on), q: () => J.q >= 1, e: () => J.e >= 1, x: () => !J.ld && J.ult >= K().u },
  Raze: { c: () => J.c >= 1 && J.cd.c <= 0 && !RS.bb.length, e: () => J.e >= 1 && J.cd.e <= 0 },
  Skye: { c: () => J.c >= 1 && J.cd.c <= 0 && !RS.rg, q: () => J.q >= 1 && J.cd.q <= 0 && !J.dr, e: () => J.e >= 1 && J.cd.e <= 0 && !RS.hk, x: () => !RS.sk.length && J.ult >= K().u },
  Breach: { c: () => J.c >= 1 && J.cd.c <= 0, q: () => J.q >= 1 && J.cd.q <= 0, e: () => J.cd.e <= 0, x: () => J.ult >= K().u },
  Cypher: { c: () => J.c >= 1 && J.cd.c <= 0, e: () => !BC.cam && !BC.cv, x: () => J.ult >= K().u }, // Cyber Cage (Q): instant toss / activate (cyCageKey)
  Chamber: { c: () => J.c >= 1 && J.cd.c <= 0 && !BC.tm.length, e: () => !BC.an && J.cd.e <= 0 },
};
// Hold abilities: FIRE pressed with the ability out starts a HOLD (st "hold", q.h s held), releasing FIRE throws.
//  bow (Sova Shock Bolt / Recon Bolt): the hold charges the bolt (SovaBolt.power), ALT FIRE adds a bounce (0 -> 1 -> 2 -> 0).
//  fault (Breach Fault Line): the hold extends the quake, XFAULT.min -> max m over XFAULT.charge s (xEqHoldPw); ALT FIRE does nothing.
//  mark (Omen Dark Cover, wiki Dark_Cover): the smoke marker sits on the aim line XDARK-style; HOLD FIRE pushes it farther, HOLD ALT FIRE pulls
//   it closer (through walls, XDARK.min..max = server abilities.js DARK); E (the ability key again) or a quick FIRE tap casts. The marker
//   (xDarkMesh, a 4.1 m outline seen through walls) shows where the smoke lands: on the aim line, sunk to the floor below (wiki: "the smoke
//   will sink vertically" onto a horizontal surface). Was: E + FIRE put the smoke at the first wall within 30 m, 1.5-4 m high.
const XAB_HOLD = { Skye: { c: "heal", e: "hawk" }, Sova: { q: "bow", e: "bow" }, Breach: { e: "fault" }, Omen: { e: "mark" } };
var XDARK = { max: 80, min: 1, rate: 20, tap: 0.2, def: 30, lift: 1.7 }; // = server DARK (max / min / rate); lift = server SMOKE.lift (centre above the floor)
function xDarkInit(q) { const o = pEye(), d = jAim(); ray.set(o, d); ray.far = XDARK.max; const h = ray.intersectObjects(solids)[0]; q.md = Math.max(XDARK.min, Math.min(XDARK.max, h ? h.distance - 0.5 : XDARK.def)); } // starts at the wall under the crosshair
function xDarkPt(md) { const o = pEye(), d = jAim(), p = o.addScaledVector(d, md); let g = NaN; try { g = groundAt(p.x, p.z, 0.2, p.y); } catch (e) {} if (!Number.isFinite(g) || g > p.y) g = Math.min(p.y, player.y || 0); return { x: p.x, y: g + XDARK.lift, z: p.z, f: g }; } // sunk to the floor below the marker
let xDarkMesh = null;
function xDarkMake() { if (!xDarkMesh) {
  /* Dark Cover held preview (finding 6): a soft translucent purple dome with a floor ring under it, not the old cyan wireframe ball. One cached mesh, depthTest off (seen through walls). */
  const mat = new THREE.MeshBasicMaterial({ color: 0x7a5cff, transparent: true, opacity: 0.2, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
  xDarkMesh = new THREE.Mesh(new THREE.SphereGeometry(XSMR.Omen, 24, 16), mat); xDarkMesh.renderOrder = 998; xDarkMesh.raycast = () => {}; xDarkMesh.geometry.userData.shared = true; /* one cached marker, kept on purpose */
  try {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ color: 0xa48cff, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -(typeof XDARK !== "undefined" && XDARK.lift ? XDARK.lift : 1.7); ring.scale.setScalar(XSMR.Omen * 0.98); ring.renderOrder = 998; ring.raycast = () => {};
    xDarkMesh.add(ring); xDarkMesh.userData.kids = [ring];
  } catch (e) {}
} return xDarkMesh; }
// combat lane: the Dark Cover marker is built before the loading gate's precompile and drawn in its warm-up (xWarmLazy list: added
// for the warm draw, removed after), so Omen's first E links no program mid-fight (its wireframe transparent basic program was
// linked on the first hold: test_ability_first_cast_warm). Built only when the player is Omen (the only one who holds it).
{ const w0 = xWarmLazy; xWarmLazy = function () { const warm = w0.apply(this, arguments); try { if (J && J.pick === "Omen") { const m = xDarkMake(); if (!m.parent) { m.visible = true; scene.add(m); warm.push(m); } } } catch (e) {} return warm; }; }
function xDarkLab() { if (xDarkLab.e !== undefined) return xDarkLab.e; let d = null; try { d = document.createElement("div"); d.id = "xDarkDist"; d.style.cssText = "position:fixed;display:none;pointer-events:none;z-index:7;transform:translate(-50%,-50%);font:700 12px/1 var(--sans,sans-serif);letter-spacing:.06em;color:#cfe6ff;text-shadow:0 1px 3px #000,0 0 6px #000"; (document.getElementById("game") || document.body).appendChild(d); } catch (e) { d = null; } return (xDarkLab.e = d); }
function xDarkShow(q) { const on = q && xEqHold(q) === "mark" && q.st !== "rel" && q.st !== "rec" && Number.isFinite(q.md);
  if (!on) { if (xDarkMesh) { xDarkMesh.visible = false; if (xDarkMesh.parent) xDarkMesh.parent.remove(xDarkMesh); } return; } // out of the scene when not shown: nothing of a cast left after the round reset
  xDarkMake(); if (xDarkMesh.parent !== scene) scene.add(xDarkMesh);
  const p = xDarkPt(q.md); xDarkMesh.position.set(p.x, p.y, p.z); xDarkMesh.visible = true; }
function xEqHoldPw(q) { const h = q && q.st === "hold" ? q.h : 0; return xEqHold(q) === "fault" ? Math.max(0, Math.min(1, h / XFAULT.charge)) : SovaBolt.power(h); }
function xEqHold(q) { const t = q && XAB_HOLD[J.pick]; return (t && t[q.k]) || ""; }
// Placement rotation. Killjoy Turret (wiki Turret, patch 12.04: "Can now be rotated while holding down ALT-FIRE. ACTIVATE now swaps its direction"):
// HOLD ALT FIRE + mouse turns the turret, not the view; E again swaps it 180 deg. Sage Barrier Orb (wiki Barrier_Orb): the wall line starts across the
// aim; C again rotates it 90 deg (and back); HOLD ALT FIRE + mouse sets any angle; the angle is kept between equips (J.sgBo, reset each round).
// The offset is relative to the view yaw; the cast reads the absolute facing from XABT.face (kjKey E / sgKey C offline, mpCastSelf m.fy / m.by
// online, server abilities.js castYaw). Was: ALT FIRE cast them at once, E / C again put them away, both always faced the view.
const XROT = { Killjoy: { e: "turret" }, Sage: { c: "barrier" } };
function xRotKind(q) { const t = q && XROT[J.pick]; return (t && t[q.k]) || ""; }
function xRotOff(q) { return xRotKind(q) === "barrier" ? J.sgBo || 0 : (q && q.fy) || 0; }
function xRotSet(q, v) { v = Math.atan2(Math.sin(v), Math.cos(v)); if (xRotKind(q) === "barrier") J.sgBo = v; else q.fy = v; }
function xRotFace(q) { return yaw + xRotOff(q); }
function xRotKey(q) { if (xRotKind(q) === "turret") xRotSet(q, xRotOff(q) + Math.PI); else xRotSet(q, Math.abs(xRotOff(q)) < 1e-3 ? Math.PI / 2 : 0); try { blip(560, 0.05, "triangle", 0.1); } catch (e) {} }
function xRotOn(q) { return !!(q && q.rot && xRotKind(q) && q.st !== "rel" && q.st !== "rec"); }
addEventListener("mousemove", (e) => { const q = J.eq; if (!xRotOn(q) || !running || paused) return; // HOLD ALT FIRE: the mouse turns the indicator, the view stays
  const k = (0.07 * Math.PI / 180) * S.sens; xRotSet(q, xRotOff(q) - (e.movementX || 0) * k); yaw = q.ry; pitch = q.rp; e.stopImmediatePropagation(); }, true);
// J.eq: null | { k, code, st: "draw" | "ready" | "hold" | "rel" | "rec", t, alt, buf, h (held s), bn (bounces) }
function xEqMode(code) { const t = XAB_EQ[J.pick], k = code && code[3] && code[3].toLowerCase(), f = t && t[k]; try { return !!(f && f()); } catch (e) { return false; } }
function xEqFire(alt) { // FIRE / ALT FIRE while an ability is out: true when the click belonged to the ability
  const q = J.eq; if (!q) return false; const hk = xEqHold(q);
  if (alt && xRotKind(q)) { if (q.st !== "rel" && q.st !== "rec") { q.rot = true; q.ry = yaw; q.rp = pitch; } return true; } // Turret / Barrier: HOLD ALT FIRE rotates
  if (hk === "mark") { if (q.st === "ready" || (q.st === "mark" && q.dir !== (alt ? -1 : 1))) { if (!Number.isFinite(q.md)) xDarkInit(q); q.st = "mark"; q.dir = alt ? -1 : 1; q.h = 0; } else if (q.st === "draw") q.buf = alt ? 2 : 1; return true; } // Dark Cover: FIRE / ALT FIRE move the marker (xEqTick)
  if (hk === "fault" && alt) return true; // Fault Line has no alternate
  if (hk === "bow" && alt) { if (q.st !== "rel" && q.st !== "rec") { q.bn = ((q.bn | 0) + 1) % 3; try { blip(500 + q.bn * 180, 0.05, "triangle", 0.1); } catch (e) {} } return true; } // ALT FIRE: one more bounce
  if (hk === "heal" && !alt) { if (q.st === "ready") { if (!xRegrowStart()) { try { blip(120, 0.08, "square", 0.1); } catch (e) {} } else { q.st = "hold"; q.h = 0; } } else if (q.st === "draw") q.buf = 1; return true; } // Regrowth: equip then HOLD FIRE to heal; release stops
  if (hk === "hawk" && !alt) { if (q.st === "ready") { q.st = "rel"; q.t = XABT.rel; q.alt = false; } else if (q.st === "draw") q.buf = 1; return true; } // Guiding Light: FIRE launches the hawk; FIRE still down at the launch = HOLD FIRE steering (xEqTick keeps the hawk in hand while held)
  if (hk && !alt) { if (q.st === "ready") { q.st = "hold"; q.h = 0; } else if (q.st === "draw") q.buf = 1; return true; } // FIRE down: start the hold
  if (q.st === "ready") { q.st = "rel"; q.t = XABT.rel; q.alt = !!alt; } else if (q.st === "draw") q.buf = alt ? 2 : 1; return true;
}
function xEqCast(q) { // the throw leaves the hand: the kit's own cast (offline / host relay / trusted server) with ALT FIRE held for an alternate
  const a0 = J.abAlt, m0 = typeof mpAltHeld !== "undefined" ? mpAltHeld : false, s0 = xCaSig(), ab0 = typeof NET !== "undefined" ? NET.abSent | 0 : 0; J.abAlt = !!q.alt; try { if (q.alt) mpAltHeld = true; } catch (e) {}
  const hk = xEqHold(q); XABT.bolt = hk === "bow" ? { pw: SovaBolt.power(q.h), b: SovaBolt.bounces(q.bn) } : null; // read by jArrow and the cast message (mpCastSelf)
  XABT.hold = hk === "fault" ? { pw: Math.max(0, Math.min(1, q.h / XFAULT.charge)) } : null; // Fault Line charge: read by bcKey, mpCastSelf and the server intent
  XABT.face = xRotKind(q) ? xRotFace(q) : null; // Turret facing / Barrier angle: read by kjKey / sgKey and mpCastSelf (m.fy / m.by)
  XABT.mark = hk === "mark" && Number.isFinite(q.md) ? { d: q.md, p: xDarkPt(q.md) } : null; // Dark Cover marker: read by okKey (offline smoke) and mpCastSelf (dist / p)
  XABT.casting = true; try { (XABT.castKey || xEqKey0)(q.code); } catch (e) { xE(e); } finally { XABT.casting = false; XABT.bolt = null; XABT.hold = null; XABT.mark = null; XABT.face = null; J.abAlt = a0; try { mpAltHeld = m0; } catch (e) {} }
  try { xCaEnd(); } catch (e) {} // the equip viewmodel plays the release; the old one-shot cast gesture would replay it
  return (typeof NET !== "undefined" && (NET.abSent | 0) !== ab0) || xCaSig() !== s0 || !xEqMode(q.code); // false: the kit refused (no target / no room): Valorant keeps it in hand
}
// Feedback plumbing shared with ABILITY ANIM (its cast pipeline: XABC / xAbcSay; installed later, called at run time): a press the
// equip flow cannot take now says why, a kit refusing the release with only its no-blip says why, a press kept during the throw is
// pressed again through the whole key path (jKey) right after the release.
function xEqBusy(code) { const k = code[3].toLowerCase(); try { if (typeof xAbcSay === "function") xAbcSay(k, "busy"); else sgNo(); } catch (e) {} }
function xEqFb0() { try { return typeof XABC !== "undefined" ? { nb: XABC.nb, seq: XABC.seq, tx: xAbcToast() } : null; } catch (e) { return null; } }
function xEqFb1(k, fb) { try { if (fb && XABC.seq === fb.seq && XABC.nb > fb.nb && xAbcToast() === fb.tx) xAbcSay(k, xAbcWhy(k) || "state"); } catch (e) {} } // not when a request went to the server: its answer says why
function xEqReplay(code) { try { jKey(code); } catch (e) { try { xE(e); } catch (e2) {} } }
function xEqTick(dt) {
  const q = J.eq; if (!q) return;
  if (!jOn() || !running || !player || player.hp <= 0 || (mode === "five" && FV.buy > 0 && (FV.menu || !xBpOk(J.pick, J.eq.k)))) { J.eq = null; return; } // buy phase: a pending equip outside XBPA (drawn as the round reset) is dropped, its charge kept
  if (q.rot) { if (!(typeof mpAltHeld !== "undefined" && mpAltHeld) || !xRotOn(q)) q.rot = false; else { yaw = q.ry; pitch = q.rp; } } // ALT FIRE let go: the mouse turns the view again
  if (q.st === "steer") { if (!RS.hk || RS.hk.w != null || !RS.hk.hold || !fireHeld) { if (RS.hk) RS.hk.hold = false; q.st = "rec"; q.t = q.rec = xUneqT(q.k); } return; } // Guiding Light held: stays in hand until FIRE is released, the hawk pops or its flight ends (wiki), then the unequip + gun re-equip
  if (q.st === "hold") { q.h += dt; if (xEqHold(q) === "heal") { if (!fireHeld) { q.st = "rec"; q.t = q.rec = xUneqT(q.k); xRegrowStop(); } } else if (!fireHeld) { q.st = "rel"; q.t = XABT.rel; q.alt = false; } return; } // releasing FIRE throws (Regrowth stops)
  if (xEqHold(q) === "mark" && q.st !== "rel" && q.st !== "rec" && !Number.isFinite(q.md) && q.st !== "draw") xDarkInit(q);
  if (q.st === "mark") { const held = q.dir > 0 ? fireHeld : typeof mpAltHeld !== "undefined" && mpAltHeld; q.h += dt; // Dark Cover: a quick FIRE tap casts; holding moves the marker
    if (held && q.h > XDARK.tap) q.md = Math.max(XDARK.min, Math.min(XDARK.max, q.md + q.dir * XDARK.rate * dt));
    if (!held) { if (q.dir > 0 && q.h <= XDARK.tap) { q.st = "rel"; q.t = XABT.rel; q.alt = false; } else q.st = "ready"; } return; }
  q.t -= dt; if (q.t > 0) return;
  if (q.st === "draw") { q.st = "ready"; q.t = 0; if (q.buf) { const a = q.buf === 2; q.buf = 0; xEqFire(a); } }
  else if (q.st === "rel") { const nx = q.nx, fb = xEqFb0(); q.nx = null; if (xEqCast(q)) { if (xEqHold(q) === "hawk" && RS.hk && RS.hk.hold) { q.st = "steer"; q.t = 0; } else { q.st = "rec"; q.t = q.rec = xUneqT(q.k); } } else { q.st = "ready"; q.t = 0; xEqFb1(q.k, fb); } if (nx) xEqReplay(nx); }
  else if (q.st === "rec") { J.eq = null; const w = xEqWeap(); VM.sw = VM.swT = xReeqT(q.k, w); VM.ins = 0; } // ability put away: the gun re-equips (fast / instant), no fire until it is up
}
const xEqKey0 = jKey;
jKey = function (code) {
  if (XABT.casting || !jOn() || typeof code !== "string" || !/^Key[CQEX]$/.test(code) || (mode === "five" && FV.buy > 0 && (FV.menu || !xBpOk(J.pick, code[3].toLowerCase())))) return xEqKey0.apply(this, arguments); // buy phase: a key outside XBPA goes to jKey, which refuses it
  if (code === "KeyE" && J.pick === "Skye" && J.eq && J.eq.st === "steer" && RS.hk) { J.eq.st = "rec"; J.eq.t = J.eq.rec = xUneqT("e"); RS.hk.hold = false; return xEqKey0.apply(this, arguments); } // RE-USE while steering: pop the hawk
  if (J.eq && J.eq.code === code && xEqHold(J.eq) === "mark" && (J.eq.st === "ready" || J.eq.st === "mark")) { if (!Number.isFinite(J.eq.md)) xDarkInit(J.eq); J.eq.st = "rel"; J.eq.t = XABT.rel; J.eq.alt = false; return true; } // Dark Cover: E again sends the smoke to the marker
  if (J.eq && J.eq.code === code && xRotKind(J.eq) && (J.eq.st === "draw" || J.eq.st === "ready")) { xRotKey(J.eq); return true; } // E again: Turret 180 deg; C again: Barrier 90 deg
  if (J.eq && J.eq.code === code && J.eq.st !== "rec") { if (J.eq.st !== "rel" && J.eq.st !== "hold") J.eq = null; return true; } // same key again: put it away
  if (J.eq && J.eq.st === "rel") { J.eq.nx = code; return true; } // mid-throw: another ability key is kept and pressed again the moment the throw has left the hand (xEqTick); was dropped with no feedback
  if (J.eq && J.eq.st === "hold") { xEqBusy(code); return true; } // drawing the bow / holding: finish it first (now said; was a silent drop)
  if (player && player.hp > 0 && xEqMode(code)) { if (J.pick === "Chamber" && typeof BC !== "undefined" && BC.eq === "hp") BC.eq = ""; /* Rendezvous / Trademark put the Headhunter away: the placement owns the clicks */ J.eq = { k: code[3].toLowerCase(), code, st: "draw", t: xEqT(code[3].toLowerCase()), d0: xEqT(code[3].toLowerCase()), alt: false, buf: 0, h: 0, bn: 0 }; fireHeld = false; try { setScope(false); } catch (e) {} return true; }
  if (J.eq) J.eq = null; // a quick-cast / recast puts away whatever was out
  const ik = code[3].toLowerCase(), inst = (XAB_INST[J.pick] || "").includes(ik) && player && player.hp > 0, s0 = inst ? xInstSig(ik) : null, ready = inst ? xInstOnline(ik) : null, r = xEqKey0.apply(this, arguments);
  if (inst && (ready === true || (ready === null && xInstCast(ik, s0, xInstSig(ik))))) xInstGo(ik);
  return r;
};
// Instant casts (qa-36 = server abilities.js INSTANT_UNEQUIP): Jett Cloudburst (C) / the Tailwind dash (E recast), Reyna Devour (Q) /
// Dismiss (E) have no equip, but the gun is put away over the wiki 'Unequip time' (XAB_UNEQ: 0.25 / 0.2 / 0.5 / 0.6 s) from the press
// and comes back at its Fast equip time (wiki 'Weapon Reequip Speed: Fast'): no fire meanwhile (was: the gun stayed up, a flat 0.72 s
// cast-gesture lock). The cast gesture (XCA) is rescaled to the unequip time, then the gun's equip clip plays over VM.sw.
const XAB_INST = { Jett: "ce", Reyna: "qe", Raze: "q" };
function xInstSig(k) { if (J.pick === "Jett") return k === "c" ? J.c : !!J.dash; if (J.pick === "Raze") return J.q; return [J.q, (J.so && J.so.length) || 0, J.dis > 0 ? 1 : 0, J.ohT > 0 ? 1 : 0].join(); }
function xInstCast(k, a, b) { return J.pick === "Jett" ? (k === "c" ? b < a : !a && b) : J.pick === "Raze" ? b < a : a !== b; }
function xInstOnline(k) { // online Reyna: the server consumes the orb (the page keeps no local orb state): cast = the orb was usable on the press
  try { if (J.pick !== "Reyna" || !(typeof NET !== "undefined" && NET.socket) || typeof netReyna === "undefined" || !netReyna) return null; const A = netReyna, n = (A.souls || []).filter((s) => Math.hypot(s.p[0] - player.x, s.p[2] - player.z) < 15).length; return n > 0 && (J.q > 0 || !!A.empress) && !(A.dismiss > 0); } catch (e) { return null; }
}
function xInstGo(k) {
  const t = xUneqT(k); XABT.inst = { k, t, w: xEqWeap() }; try { setScope(false); } catch (e) {}
  if (XCA.on) { const f = t / (XCA.D + XCA.G + XCA.U); XCA.D *= f; XCA.G *= f; XCA.U *= f; } // the cast gesture lasts the unequip time
}
function xInstTick(dt) {
  const q = XABT.inst; if (!q) return; if (!player || player.hp <= 0 || !running) { XABT.inst = null; return; }
  if ((q.t -= dt) > 1e-9) return; XABT.inst = null; try { xCaEnd(); } catch (e) {} VM.sw = VM.swT = xReeqT(q.k, q.w); VM.ins = 0; // put away: the gun re-equips at its fast time
}
{ const s0 = shoot; shoot = function (hv) { // the gun is down while an ability is out or coming back
  if (jOn() && XABT.inst) return; // an instant cast is putting the gun away (xInstGo)
  if (jOn() && J.pick === "Reyna" && J.dis > 0) return; // Dismiss: intangible, cannot shoot while active
  if (jOn() && J.eq) { if (hv || !xEqHold(J.eq)) fireHeld = false; xEqFire(!!hv); return; } // knife ALT FIRE / touch long-press = ability ALT FIRE; a hold ability keeps fireHeld to see the release
  if (jOn() && J.pick === "Sova" && J.hf > 0 && !hv) { fireHeld = false; return void xEqKey0("KeyX"); } // Hunter's Fury: FIRE shoots the next blast
  return s0.apply(this, arguments); }; }
{ const z0 = xScopeT; xScopeT = function () { if (jOn() && J.eq) return void xEqFire(true); return z0.apply(this, arguments); }; }
{ const w0 = swapW; swapW = function () { if (J.eq && !XABT.casting) J.eq = null; return w0.apply(this, arguments); }; }
{ const r0 = jRound; jRound = function () { J.eq = null; J.sgBo = 0; return r0.apply(this, arguments); }; } // sgBo: the Barrier angle starts across the aim each round
// HUD: the equipped slot is outlined, as Valorant highlights the ability in hand
try { const st = document.createElement("style"); st.textContent = ".x-as.x-eq,#game .x-as.x-eq{box-shadow:inset 0 0 0 2px #fff;border-bottom-color:#fff!important}"; document.head.appendChild(st); } catch (e) {}
function xEqHud() { const k = J.eq && J.eq.st !== "rec" ? J.eq.k : ""; if (xEqHud.k === k) return; xEqHud.k = k; [["jC", "c"], ["jQ", "q"], ["jE", "e"], ["jX", "x"]].forEach(([id, a]) => { const el = $(id); if (el) el.classList.toggle("x-eq", a === k); }); }
// Hold HUD (#xBow) under the crosshair while a hold ability is out (Fault Line: its length charge, no pips). Sova bow: charge bar (fills over SovaBolt.BOLT.charge s of HOLD FIRE) and the
// two bounce pips ALT FIRE lights, as Valorant's bow reticle shows them.
try { const st = document.createElement("style"); st.textContent = "#xBow{position:fixed;left:50%;top:calc(50% + 34px);transform:translateX(-50%);display:none;align-items:center;gap:6px;pointer-events:none;z-index:6;font:600 10px/1 sans-serif;color:#fff;text-shadow:0 0 2px #000}#xBow.on{display:flex}#xBow i{display:block;width:64px;height:4px;background:rgba(255,255,255,.25);box-shadow:0 0 0 1px rgba(0,0,0,.5)}#xBow i b{display:block;height:100%;width:0;background:#7fd8ff}#xBow u{display:block;width:7px;height:7px;transform:rotate(45deg);border:1px solid #fff;background:transparent}#xBow u.on{background:#7fd8ff}"; document.head.appendChild(st);
  const d = document.createElement("div"); d.id = "xBow"; d.innerHTML = "<u></u><i><b></b></i><u></u>"; (document.getElementById("game") || document.body).appendChild(d); } catch (e) {}
function xBowHud() { const q = J.eq, hk = q && q.st !== "rec" ? xEqHold(q) : "", on = hk === "bow" || hk === "fault", el = $("xBow"); if (!el) return; const pw = on ? xEqHoldPw(q) : 0, k = on ? hk + Math.round(pw * 20) + "|" + (q.bn | 0) : "";
  if (xBowHud.k === k) return; xBowHud.k = k; el.classList.toggle("on", on); if (!on) return; el.querySelector("b").style.width = (pw * 100).toFixed(0) + "%"; el.querySelectorAll("u").forEach((u, i) => { u.classList.toggle("on", (q.bn | 0) > i); u.style.display = hk === "fault" ? "none" : ""; }); } // Fault Line: the charge bar only (no bounces)
{ const t0 = jTick; jTick = function (dt) { const v = t0.apply(this, arguments); try { xEqTick(dt); xEqHud(); xBowHud(); xDarkShow(J.eq); } catch (e) { J.eq = null; try { xE(e); } catch (e2) {} } /* the equip is dropped, but reported (was silent) */ try { xInstTick(dt); } catch (e) { XABT.inst = null; } return v; }; }
// First person: the agent's native arms draw the ability (work/ability_fp_runtime.js, ABILITY FIRST PERSON).
// ---- Third person: others see the throw. A cast relayed for another unit (online relay / trusted-server replay, mpFx)
// plays the rig's throw / cast one-shot (upper-body rigs) or the right-arm swing (skinned rigs), typed like the first person.
var XEQT = [];
function xEqTpGo(u, ag, k) {
  const R = u && u.xm; if (!R || u === player || R.dead) return;
  xCaBotGo(R); if (R.ub) R.xCast = xEqType(k, ag) === "throw" ? "throw" : "cast"; R.xCpT = performance.now(); if (!XEQT.includes(R)) XEQT.push(R);
}
{ const f1 = mpFx; mpFx = function (u, ag, k) { try { if (typeof k === "string" && /^[cqex]$/.test(k)) xEqTpGo(u, ag, k); } catch (e) {} return f1.apply(this, arguments); }; }
(window.XHK = window.XHK || []).push(() => { if (!XEQT.length) return; const n = performance.now(); XEQT = XEQT.filter((R) => { R.xCp = Math.max(0, Math.min(R.xCp || 0, 0.4 - (n - R.xCpT) / 1000)); if (!R.sx && R.gun && R.xG0 != null) R.gun.rotation.x = R.xG0 - 0.9 * Math.sin(Math.PI * (1 - R.xCp / 0.4)); return R.xCp > 0; }); });
// ---- END ABILITY EQUIP ----
