import BarrierMesh from '../../vendor/barrier-mesh.cjs';
// The 18 agents added 2026-11-03 (roster 12 -> 30, per valorant-api.com as of patch 13.09): Astra, Brimstone, Clove,
// Harbor, Miks, Viper, Hush, Iso, Neon, Waylay, Yoru, Fade, Gekko, KAY/O, Tejo, Deadlock, Veto, Vyse.
// Same authority pattern as abilities.js / ults.js: the client sends intent only; origin, targets, timing, damage and
// status come from server state. Kit facts (slots, costs, charges, ult points) live in kits.json, grounded per ability
// page on wiki.playvalorant.com (fetched 2026-11-03). Where the engine has no native concept (Astra stars, Viper fuel,
// Gekko globules, Iso's duel arena) the mechanic says what it models; nothing is a hidden placeholder.
import Motor from './motor.cjs';
import {path as navPath} from './path.js';
import SovaBolt from '../../vendor/sova-bolt.cjs';
import MeddleDecay from '../../vendor/meddle-decay.cjs';
import {ARENA_X,ARENA_STRIDE,ARENA_HALF} from './arena.js';
import kits from './kits.json' with {type:'json'};
// Neon High Gear slide (wiki High_Gear: 0.6 s, ~7 m, crouched): constant deceleration 16.6 -> 6.75 m/s over the 7 m (v^2 linear in
// distance), the exit speed carried into the run; = the page's xSlideProf / xSlideV / xSlideEnd (prediction in lockstep)
export function slide18(D){if(!D)return D;D.sl=1;D.L=D.left;D.v1=6.75;D.v0=2*D.L/.6-D.v1;D.v=D.v0;return D;}
export function slideStep18(u){const D=u.dash;if(!D||!D.sl)return;const x=Math.max(0,Math.min(1,1-D.left/D.L));D.v=Math.sqrt(Math.max(D.v1*D.v1,D.v0*D.v0-(D.v0*D.v0-D.v1*D.v1)*x));}
export function slideEnd18(u,D){if(D&&D.sl){u.vx=D.dx*D.v1;u.vz=D.dz*D.v1;}}
const slideIn=(m)=>{let f=Math.max(0,Math.min(1,Math.round(Number(m.f)||0))),s=Math.max(-1,Math.min(1,Math.round(Number(m.s)||0)));if(!f&&!s)f=1;return [f,s];};/* forward / sideways only (wiki v9.07) */
export const AG18={Astra:1,Brimstone:1,Clove:1,Harbor:1,Miks:1,Viper:1,Hush:1,Iso:1,Neon:1,Waylay:1,Yoru:1,Fade:1,Gekko:1,'KAY/O':1,Tejo:1,Deadlock:1,Veto:1,Vyse:1};
export const A18_NET_KINDS=new Set(['cage','meshflight','rib','star','gwell','nova','divide','stim','fire','orbital','conting','undercut','fastlane','blast','tide','reckon','cove','mpulse','bassq','snake','pit','susp','pull','decoy','seeker','hawk','harmon','seize','haunt','nightfall','regrowth','trail','mosh','dizzy','frag','nullcmd','zero','sdrone','sd','salvo','armag','mesh','sensor','gnet','xcut','choke','ceptor','vine','shear','rose','garden','paths','anni','gatefake','duel','quake','blaze','flash']);/* effect kinds the online client renders (work/agents18_runtime.js A18VIS) */
export const TYPES18={Astra:['pull','concuss','smoke'],Brimstone:['stim','fire','smoke'],Clove:['haste','decay','smoke'],Harbor:['surge','wall','cove'],Miks:['mpulse','harmonize','smoke'],Viper:['snakebite','smoke','wall'],Hush:['flow','flash','pull'],Iso:['wall','undercut','shield'],Neon:['wall','concuss','haste'],Waylay:['hinder','dash','teleport'],Yoru:['decoy','flash','teleport'],Fade:['prowler','tether','recon'],Gekko:['mosh','wingman','flash'],'KAY/O':['frag','flash','suppress'],Tejo:['drone','concuss','salvo'],Deadlock:['mesh','sensor','gravnet'],Veto:['crosscut','choke','interceptor'],Vyse:['vine','shear','arcrose']};
// Wiki stats per ability (fetched 2026-11-03), project-lightweight where noted:
export const A18={
 star:{max:5,cost:150,wellPull:2,wellVuln:2.5,wellR:4.75,novaDelay:1,novaConcuss:2.5,novaR:4.5,nebulaLife:14.25,nebulaR:4.1,divideLife:21,placeR:2.5,selectR:6,dissipateDelay:25,fakeNebula:.75},/* wiki Gravity_Well/Nova_Pulse/Nebula/Cosmic_Divide/Stars: stars place from Astral Form and persist; C/Q/E activate a placed star (consumed); Dissipate (click a placed star) returns it after 1.25 s past a brief fake Nebula */
 stim:{life:12,r:6,k:1.1},/* Stim Beacon: +10 % speed + rapidfire zone 12 s (wiki) */
 incend:{life:7,r:4.5,rate:60},/* wiki Incendiary 60/s */
 skysmoke:{life:19.25,r:4.15,max:3},/* wiki Sky_Smoke */
 orbital:{delay:2,life:3,r:9,dps:133},/* wiki Orbital_Strike: 20/tick x 7.5/s */
 pmu:{haste:10,overheal:50,window:12},/* Pick-me-up: on a kill/damaged dead enemy: 50 overheal + haste */
 meddle:{r:4,decay:90,wind:.75},/* wiki /Meddle; temporal ramp/restore rates are wiki estimates (shared MeddleDecay), not exact measured facts */
 ruse:{life:14,r:4,deadLife:6,range:60,deadRange:42.5,wind:1},/* wiki /Ruse: 14 s alive / 6 s cast dead, radius 4, 60 m alive / 42.5 m dead range, 1 s windup */
 ndy:{channel:1.5,window:12},/* Not Dead Yet: 1.5 s revive windup (wiki); earn kill/assist inside 12 s or die */
 surge:{r:6,near:2,slow:2,wind:.6},/* Storm Surge (wiki /Storm_Surge, current): radius 6 m, 0.6 s windup after landing, nearsight 2 s + slow 2 s, no line of sight needed (v12), affects allies/self. Flight uses the shared Class 3 orb model (SovaBolt.orb); its speed/gravity are project approximations, not wiki stats. */
 tide:{dist:60,life:15,slow:2,w:2,speed:25},/* High Tide: vision wall that travels and slows on touch */
 cove:{life:19.25,r:4.6,shieldHp:680},/* Cove: smoke, then destructible shield (wiki 680 HP); 30 s recharge */
 reckon:{dist:34,near:3,slow:2,speed:8,stop:7},/* Reckoning (wiki v12.02): 21 m wide, travels 34 m at 8 m/s, 3 s nearsight + 2 s slow to ALL players; REACTIVATE stops it in place for 7 s */
 mpulse:{life:6,pulse:2,r:6,concuss:2,heal:50},/* M-pulse: concuss OR heal pulses */
 harmon:{life:8,k:1.15},/* Harmonize: stim+haste on a targeted ally and self */
 waveform:{life:16.75,r:4.15,max:2},/* Waveform smokes */
 bassq:{dist:40,w:46,slow:8,knock:5,deafen:8,wind:1.6},/* Bassquake (wiki): 40 m 60 deg cone, 5 m knockback, 8 s deafen + slow */
 snake:{life:6.5,r:4,rate:12.5,vuln:2},/* Snake Bite: 20/s + vulnerable */
 fuel:{max:100,drain:8,regen:100/30},/* Viper/Neon fuel */
 pcloud:{r:4.15,max:60},tscreen:{len:30,max:60},/* Poison Cloud / Toxic Screen emitters, fuel while up */
 pit:{r:9,decay:30,max:15},/* Viper's Pit */
 flow:{delay:.75,speed:22.5,dist:17},/* Hush Flow: anchor, then propel */
 flashb:{blind:1.5,delay:.5},/* Flashbulb */
 displ:{r:5,pull:6,delay:1,concuss:1.4},/* Displacement: pull to centre */
 susp:{speed:12,life:2,lev:4,r:7},/* Suspension ult: steerable, levitate */
 conting:{dist:30,speed:6,w:8,h:3.5,life:8},/* Contingency: moving vision wall */
 undercut:{r:3,speed:22.5,range:34.9,step:.45,supp:4,vuln:4},/* Undercut: 22.5 m/s x 1.55 s = 34.9 m through terrain, 3 m radius, vulnerable + suppress 4 s; ground path climbs steps <= 0.45 m */
 dtap:{channel:1,life:12},/* Double Tap: 1 s Focus, shield blocks one hit; 12 s Focus (v9.01) */
 kc:{range:36,w:4,life:8,duel:13,supp:4},/* Kill Contract (wiki): the caught duelist is revealed to Iso and suppressed on entry; the duel runs 13 s in the pocket arena (arena.js) */
 fastlane:{dist:45,gap:3.5,life:4},relay:{r:5,concuss:2.5,wind:1},/* Neon; Relay Bolt (wiki Relay_Bolt, v11.00 / v11.08): 1 bounce, a 5 m zone on the floor under each impact after a 1.0 s windup, 2.5 s concuss on ALL agents (friendly fire: yes, the caster too), through terrain */
 gear:{drain:6.25,regen:1.67,k:1.2},od:{life:20},/* Overdrive window is 20 s min (wiki); the beam itself is fireOverdrive18 (OD row): 20 shots/s, 18 -> 10 damage, 40 rounds *//* High Gear fuel: 16 s to drain 100, 60 s to refill (wiki Battery); Overdrive 20 s min (wiki) */
 satur:{r:4.5,hinder:3},ls:{dash:9,time:.45},/* Waylay Saturate / Lightspeed (0.45 s per dash, wiki) */
 refract:{life:8,travel:.6},/* Refract marker + immune return (8 s when charged, wiki) */
 cpaths:{len:36,w:13.5,ahead:3,wind:1.6,haste:7,hinder:6},/* Convergent Paths (wiki: 36 x 13.5 m, 3 m ahead, 1 s windup, buff 7 s, debuff 6 s; whether 3 m is the near edge or centre is not stated, near edge used) */
 fakeout:{life:10,speed:4.5},/* Fakeout decoy walks forward */
 blindside:{blind:1.5,delay:.6},gcrash:{speed:12,life:20,range:30},/* Yoru */
 drift:{life:10},/* Dimensional Drift: invisible + intangible, Gatecrash stays up */
 prowler:{life:2.5,speed:9,near:2.75,r:6},seize:{r:4.5,tether:4.5,decay:75},haunt:{r:25,reveal:12,mark:2},/* Fade */
 nightfall:{dist:40,w:20,decay:80,mark:8},/* Nightfall wave: 40 m x 20 m (wiki v11.08), flat 80 decay, 12 s mark */
 mosh:{r:5,life:3,dps:10,boom:70},wing:{life:5,speed:9,concuss:2.5,r:3,run:6.3,hp:60,plant:4,defuse:7,aim:.9,lost:2.5}/* wiki Wingman: 60 HP, 6.3 m/s run speed; plant / defuse use the Spike's own 4 s / 7 s (the page gives no separate figure; spike.js); aim: cos of the 25 degree cone Gekko must hold on the site / Spike; lost: s stuck before the errand is dropped */,dizzy:{life:2.5,blind:1,r:15},thrash:{r:6,detain:6,dash:12},/* Gekko; globule reclaim: used basics return after 10 s at the drop point (lightweight: auto-return) */
 globule:{reclaim:15},/* wiki: globules are granted back after 15 s */
 frag:{r:4,inner:1,pulses:4,gap:1,dmg:60,dmgOut:25,wind:.5},fdrive:{blind:2.25,delay:1.6,altDelay:1.0},zero:{r:15,supp:8,wind:1},nullcmd:{life:12,pulse:3,r:42.5,supp:4,pulses:5},/* NULL/cmd: 4 s suppression per pulse, 42.5 m pulse radius (wiki) *//* KAY/O (downed state not modelled) */
 sdrone:{life:6,r:12,reveal:3,supp:8},sd:{r:4,concuss:2.5,dmg:35,dmgIn:20},/* Stealth Drone 8 s suppress; Special Delivery 20-35 falloff (wiki) */salvo:{r:4.5,inner:2.5,pulses:3,gap:.8,dmg:65,dmgOut:50,wind:1.25,fly:30},armag:{len:32,w:12,dmg:60,segs:16,seg:2,ticks:4,tick:.25,gap:.25,wind:3.08},/* Tejo */
 mesh:{life:30,len:7.5,h:3,hp:680},/* Barrier Mesh: nodes form movement-blocking segments */
 sensor:{life:30,r:8,concuss:2.5},gnet:{r:6,life:8,slowK:.35},/* Deadlock */
 annih:{range:40,w:3,detain:7,dmg:70,bloom:6.5},/* Annihilation (wiki): 40 m beam, one bounce, first enemy cocooned (600 HP, teammates shoot it free, wire end = kill), otherwise a 6.5 m bloom at the end */
 xcut:{range:25},choke:{life:30,r:6,decay:75,slow:2},cept:{life:30,r:10},/* Veto */
 evo:{life:9999,hps:40},/* Evolution: stim + 40 HP/s heal + debuff immunity (wiki) */
 vine:{life:30,r:6,slowK:.4,dps:15},shear:{life:30,r:2.5,wall:8},rose:{life:30,blind:2,r:20},garden:{r:28,jam:8},/* Vyse Steel Garden: 28 m radius (wiki v12.00), 8 s gun jam */
};
// Signature recharge: seconds per charge of the agents-18 E (wiki pages). The simulations' blanket recharge (abilities.js
// tickAbilities) fills these back to the charge count owned this round; Omen keeps its own 40 s entry in kits.
export const RC18={Clove:{e:40},Harbor:{e:30},Fade:{e:50},'KAY/O':{e:50},Deadlock:{e:50},Veto:{e:45},Vyse:{e:45}};
export function init18(u,A){if(!AG18[u.agent])return;A.slides=u.agent==='Neon'?1:0;/* wiki High Gear v9.11: 2 >>> 1 slide charge */A.slideKills=0;A.stars=u.agent==='Astra'?2:0;A.fuel=(u.agent==='Viper'||u.agent==='Neon')?A18.fuel.max:0;A.globules=0;A.astral=false;u.astralForm=false;u.starBackAt=0;/* Astra: 2 Stars a round (wiki Stars); Viper/Neon: full fuel tank */A.toxOn=false;A.cloudOn=false;A.gate=null;A.marker=null;A.decoy=null;u.isoShield=0;u.driftUntil=0;u.evoUntil=0;u.suppressUntil=0;u.jamUntil=0;u.hinderUntil=0;u.deafenUntil=0;u.levUntil=0;u.decayUntil=0;u.decayAmt=0;u.hasteUntil=0;u.stimUntil=0;u.gravUntil=0;u.ndy=null;u.overheal=0;}
const eye=u=>[u.x,u.y+1.6-(u.ch||0),u.z];
const aim=u=>[-Math.sin(u.look)*Math.cos(u.pitch||0),Math.sin(u.pitch||0),-Math.cos(u.look)*Math.cos(u.pitch||0)];
const enemies=(sim,u)=>sim.units.filter(v=>v!==u&&v.team!==u.team&&v.alive&&!v.loading);
const inR=(v,p,r,dy=4)=>Math.hypot(v.x-p[0],v.z-p[2])<r&&Math.abs(v.y-p[1])<dy;
const los=(sim,a,b)=>{const q=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...q);return l<.01||sim.world.ray(a,q.map(n=>n/l),Math.max(0,l-.4))===Infinity;};
function fx(sim,u,kind,p,seconds,radius,extra={}){const e={id:++sim.effectSeq,kind,owner:u.id,ag:u.agent,team:u.team,p:[...p],until:sim.time+seconds,radius,...extra};sim.effects.push(e);return e;}
function dmg(sim,u,v,n){/* lazy import cycle guard: abilities.js passes its abilityDamage through dmg18 */return dmg18.f(sim,u,v,n);}
export const dmg18={f:null};
function status(v,key,seconds,sim){if(v.evoUntil>sim.time)return;/* wiki Evolution: Veto is immune to all debuffs while it runs (slow, suppress, nearsight, deafen, hinder, detain, mark) */v[key]=Math.max(v[key]||0,sim.time+seconds);}
// Concuss (wiki Status_Effect, Concuss / Daze): 'severely slowed', lower fire rate, no ADS / scopes, blurry grayscale vision. Every source
// goes through here so the slow rides along (the client predicts movement from status.slow); fire rate / ADS key off concussUntil (simulation.js fire).
export function concussUnit(sim,v,seconds){if(!v||!(seconds>0))return;status(v,'concussUntil',seconds,sim);status(v,'slowUntil',seconds,sim);}
function decay(sim,v,amt){if(v.evoUntil>sim.time)return;v.decayAmt=Math.min(99,(v.decayUntil>sim.time?v.decayAmt:0)+amt);status(v,'decayUntil',8,sim);v.hp=Math.max(1,v.hp-amt);}
function ownStarNear(sim,u,p,r){let best=null,bd=r;for(const e of sim.effects){if(e.kind!=='star'||e.owner!==u.id)continue;const d=Math.hypot(e.p[0]-p[0],e.p[2]-p[2]);if(d<bd){bd=d;best=e;}}return best;}/* a placed Astral Star is an fx row 'star' owned by the caster */
function land(sim,u,range){/* crosshair floor point, as aimFloor's simple form */const o=eye(u),d=aim(u),hit=sim.world.ray(o,d,range),t=Number.isFinite(hit)?Math.max(0,hit-.5):range;let x=o[0]+d[0]*t,z=o[2]+d[2]*t,g=sim.world.ground(x,z,Math.min(o[1]+d[1]*t,o[1])+.1);if(!Number.isFinite(g)){g=u.y;}return [x,g+.1,z];}
function pickMap(sim,u,m,maxN,range){/* tactical-map picks: flat [x,z,...] pairs; validates finite numbers, map bounds, range from the caster and a standable ground point (same rules the client map draws) */
 const p=m&&m.p;if(!Array.isArray(p)||p.length<2||p.length%2)return null;const n=p.length/2;if(n>maxN)return null;const out=[];
 for(let i=0;i<n;i++){const x=p[i*2],z=p[i*2+1];if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>200||Math.abs(z)>200)return null;
  if(range>0&&Math.hypot(x-u.x,z-u.z)>range+1e-6)return null;
  const g=sim.world.ground(x,z,(u.y||0)+2);if(!Number.isFinite(g))return null;
  if(typeof sim.world.blocked==='function'&&sim.world.blocked(x,z,.35,g,1.8))return null;
  out.push([x,g+.05,z]);}
 return out.length?out:null;}
// Signature restock timers (s), extending the abilities.js map; duelist 2-kill resets are in reward18.
export const RESTOCK18={Harbor:40,'KAY/O':40,Fade:40,Gekko:0,Viper:0,Neon:0,Iso:0,Waylay:0,Hush:0,Yoru:0,Deadlock:0,Veto:0,Vyse:0};
export function reward18(u,A){u.ndyEnd=0;/* 2-kill signature resets (wiki): Iso Double Tap, Waylay Refract, Yoru Gatecrash (E slots), Neon slide charges */if(['Iso','Waylay','Yoru'].includes(u.agent)&&A.e<1&&++A.signatureKills>=2){A.e=1;A.signatureKills=0;}if(u.agent==='Neon'&&(A.slides||0)<1&&++A.slideKills>=2){A.slides=1;A.slideKills=0;}}
// castAbility0 branch. Returns true when the cast was consumed. m: client intent (k, optional p/dist/alt/pw).
export function cast18(sim,u,m,o,d,push){
 const k=m.k,A=u.ability,ag=u.agent,C=A18,K=kits[ag];
 if(u.suppressUntil>sim.time)return false;
 if(ag==='Neon'&&k==='e'&&u.gearOn&&m.alt===true){if((A.slides||0)<1)return false;if(!(sim.buy>0))A.slides--;/* buy phase: the slide charge is not consumed (wiki) */u.gearOn=false;{const [sf,ss]=slideIn(m);u.dash=slide18(Motor.dash(sf,ss,u.look,7,.6));}A.cool.e=sim.time+.3;cast(sim,u,k,o,d,[u.x,u.y,u.z]);return true;}/* High Gear ALT FIRE: slide (wiki High_Gear: 1 charge v9.11, 2-kill reset, deactivates High Gear; Neon can fire during the slide, v8.11) */
 // Hush (wiki): REACTIVATE releases a prepared (ALT FIRE) Flashbulb / Displacement toward the crosshair; REACTIVATE Suspension detonates it
 if(ag==='Hush'&&(k==='q'||k==='e')&&u.hushHov&&u.hushHov.k===k&&sim.time<u.hushHov.until){u.hushHov=null;const pp=land(sim,u,40);if(k==='q')fx(sim,u,'flash',[...pp],C.flashb.delay+.2,30,{at:sim.time+C.flashb.delay,blind:C.flashb.blind});else fx(sim,u,'pull',pp,C.displ.delay,C.displ.r,{at:sim.time+C.displ.delay,pull:C.displ.pull});A.cool[k]=sim.time+.3;cast(sim,u,k,o,d,pp);return true;}
 if(ag==='Harbor'&&k==='x'){const se=sim.effects.find(e=>e.kind==='reckon'&&e.owner===u.id);if(se&&!se.stop){se.stop=sim.time;se.stopAt=sim.time+C.reckon.stop;return true;}}/* wiki v12.02: REACTIVATE stops the wave in place for 7 s */
 if(ag==='Hush'&&k==='x'){const se=sim.effects.find(e=>e.kind==='susp'&&e.owner===u.id);if(se){se.pop=true;return true;}}
 // recasts / toggles that spend nothing
 if(ag==='Viper'&&k==='q'&&A.cloud){if(sim.buy>0)return false;/* buy phase: placement only */A.cloudOn=!A.cloudOn;A.cool.q=sim.time+.3;return true;}
 if(ag==='Viper'&&k==='e'&&A.screen){if(sim.buy>0)return false;A.toxOn=!A.toxOn;A.cool.e=sim.time+.3;return true;}
 if(ag==='Viper'&&k==='x'&&A.pit){A.pit=null;sim.effects=sim.effects.filter(e=>!(e.kind==='pit'&&e.owner===u.id));A.cool.x=sim.time+.3;return true;}
 if(ag==='Vyse'&&k==='e'&&A.rose){if(sim.buy>0)return false;/* buy phase: placement only, no flash */const rp=A.rose;A.rose=null;A.e=0;A.cool.e=sim.time+.3;if(!(A.rechargeAt>sim.time))A.rechargeAt=sim.time+(RC18.Vyse.e);sim.effects=sim.effects.filter(e=>!(e.kind==='rose'&&e.owner===u.id));fx(sim,u,'flash',[...rp],.25,30,{at:sim.time+.05,blind:A18.rose.blind});cast(sim,u,k,o,d,[...rp]);return true;}
 if(ag==='Veto'&&k==='c'&&A.xcutReady){u.pendingTeleport={kind:'xcut',p:[...A.xcut],at:sim.time+.3};A.xcut=null;A.xcutReady=false;sim.effects=sim.effects.filter(e=>!(e.kind==='xcut'&&e.owner===u.id));cast(sim,u,k,o,d,[...u.pendingTeleport.p]);return true;}
 if(ag==='Waylay'&&k==='e'&&A.marker){/* Refract: immune travel back (wiki) */A.cool.e=sim.time+.3;u.invulnerableUntil=Math.max(u.invulnerableUntil||0,sim.time+C.refract.travel);u.pendingTeleport={kind:'refract',p:[...A.marker],at:sim.time+C.refract.travel};A.marker=null;A.e=0;cast(sim,u,k,o,d,[...u.pendingTeleport.p]);return true;}
 if(ag==='Yoru'&&k==='e'&&A.gate){if(sim.buy>0)return false;/* buy phase: placement only, no teleport / fake *//* Gatecrash (wiki): recast teleports in 1.2 s total (0.5 s windup + 0.7 s arrival); USE (m.fk) fakes it - the same audio cue, no teleport, the anchor survives, and a 30 s decal marks the fake (v4.04) */
  if(m.fk===1){fx(sim,u,'gatefake',[...A.gate.p],30,1.2,{at:sim.time});cast(sim,u,k,o,d,[...A.gate.p]);return true;}
  u.pendingTeleport={kind:'gatecrash',p:[...A.gate.p],at:sim.time+1.2};A.gate=null;cast(sim,u,k,o,d,[...u.pendingTeleport.p]);return true;}
 if(ag==='Yoru'&&k==='x'&&(u.driftUntil||0)>sim.time){u.driftUntil=0;u.invulnerableUntil=0;A.cool.x=sim.time+.3;return true;}/* Dimensional Drift: REACTIVATE exits early (wiki), never a second spend */
 if(ag==='Yoru'&&(u.driftUntil||0)>sim.time&&(k==='c'||k==='q'))return false;/* drifting: only Gatecrash and the early exit (the offline a18Key gate) */
   if(ag==='Astra'&&u.human){/* Astral Form (wiki Astral_Form/Stars/Cosmic_Divide): X opens the map view; a map click (k 's') places a persistent Star, or dissipates one clicked; c/q/e on the map activate the placed star nearest the click; X across two points places Cosmic Divide and exits, X alone exits */
  const one=()=>{const q=pickMap(sim,u,m,1,0);return q&&q[0];};
  if(k==='x'){
   if(!A.astral){if(A.ult<K.u)return false;A.astral=true;u.astralForm=true;return true;}
   if(Array.isArray(m.p)){const pts=pickMap(sim,u,m,2,0);if(!pts||pts.length!==2)return false;if(sim.buy>0)return false;/* buy phase: no Cosmic Divide */const x1=pts[0][0],z1=pts[0][2],x2=pts[1][0],z2=pts[1][2];
    A.astral=false;u.astralForm=false;A.ult=0;const cx=(x1+x2)/2,cz=(z1+z2)/2,yaw=Math.atan2(-(x2-x1),-(z2-z1)),half=Math.max(4,Math.hypot(x2-x1,z2-z1)/2),gy0=sim.world.ground(cx,cz,3);
    fx(sim,u,'divide',[cx,Number.isFinite(gy0)?gy0:0,cz],C.star.divideLife,half,{yaw});cast(sim,u,k,o,d,[cx,0,cz]);return true;}
   A.astral=false;u.astralForm=false;return true;}
  if(k==='s'){if(!A.astral)return false;const mp=one();if(!mp)return false;/* Stars place only from the Astral Form map (wiki Stars) */
   const s0=ownStarNear(sim,u,mp,C.star.placeR);
   if(s0&&sim.buy>0)return false;/* buy phase: placement only, no Dissipate */
   if(s0){/* Dissipate (wiki Nebula): click a placed star - brief fake Nebula, the star returns after 1.25 s */
    sim.effects=sim.effects.filter(e=>e!==s0);fx(sim,u,'smoke',s0.p,C.star.fakeNebula,C.star.nebulaR);u.starBackAt=sim.time+C.star.dissipateDelay;cast(sim,u,k,o,d,s0.p);return true;}
   if(A.stars<1)return false;A.stars--;A.cool[k]=sim.time+.3;
   fx(sim,u,'star',mp,400,1,{born:sim.time});cast(sim,u,k,o,d,mp);return true;}
  if(A.astral&&(k==='c'||k==='q'||k==='e')){/* activate the placed star nearest the clicked point (wiki: C/Q/E target a Star, any range) */
   const mp=one();if(!mp)return false;
   const s0=ownStarNear(sim,u,mp,C.star.selectR);if(!s0)return false;
   sim.effects=sim.effects.filter(e=>e!==s0);A.cool[k]=sim.time+.3;const q=s0.p;
   if(k==='c')fx(sim,u,'gwell',q,C.star.wellPull,C.star.wellR,{at:sim.time+1.25});
   else if(k==='q')fx(sim,u,'nova',q,C.star.novaDelay,C.star.novaR,{at:sim.time+C.star.novaDelay});
   else fx(sim,u,'smoke',q,C.star.nebulaLife,C.star.nebulaR);
   cast(sim,u,k,o,d,q);return true;}
  if(A.astral)return false;}
 if(ag==='Tejo'&&Array.isArray(m.p)){/* Guided Salvo (wiki): up to two map-picked strikes, 45 m; Armageddon: map-picked origin, 52.5 m, wave from Tejo through it */
  if(k==='e'){if(!(A.e>0))return false;const pts=pickMap(sim,u,m,2,45);if(!pts)return false;
   A.e--;A.cool.e=sim.time+.3;for(const q of pts){const dl=Math.hypot(q[0]-u.x,q[2]-u.z)/C.salvo.fly+C.salvo.wind;fx(sim,u,'salvo',q,dl+C.salvo.pulses*C.salvo.gap+1,C.salvo.r,{at:sim.time+dl,next:sim.time+dl,left:C.salvo.pulses});}
   cast(sim,u,k,o,d,pts[0]);return true;}
  if(k==='x'){if(A.ult<K.u)return false;const pts=pickMap(sim,u,m,1,52.5);if(!pts)return false;A.ult=0;const q=pts[0],yaw=Math.atan2(-(q[0]-u.x),-(q[2]-u.z));
   fx(sim,u,'armag',q,C.armag.wind+(C.armag.segs-1)*C.armag.gap+C.armag.ticks*C.armag.tick+.2,C.armag.len,{at:sim.time+C.armag.wind,yaw,fired:[]});cast(sim,u,k,o,d,q);return true;}
  if(k==='c'||k==='q'||k==='s')return false;}
 if(ag==='Clove'&&k==='x'&&!u.alive){/* Not Dead Yet: cast from death within the window */if(!(A.ult>=K.u)||!u.ndyDead||sim.time>u.ndyDead+C.ndy.window)return false;A.ult=0;u.ndy={at:sim.time+C.ndy.channel};u.invulnerableUntil=sim.time+C.ndy.channel;cast(sim,u,k,[u.x,u.y+1,u.z],[0,0,-1],[u.x,u.y,u.z]);return true;}
 // charge accounting mirrors castAbility0's rules for the 18: ult points, star pool, per-key charges
 if(k==='x'){if(A.ult<K.u)return false;}
 else if(ag==='Astra'){/* placed-star activation gates inside the case; the pool only buys new stars */}
 else if(ag==='Neon'&&k==='e'){/* High Gear is gated by energy, not by a charge (wiki): reusable while there is fuel */if(!(A.fuel>0)&&!u.gearOn)return false;}
 else if(!(A[k]>0))return false;
 const p=land(sim,u,14);
 const spend=()=>{if(k==='x')A.ult=0;else if(ag==='Astra')A.stars--;else A[k]--;A.cool[k]=sim.time+.3;/* signature recharge (wiki): the 18 newer agents' E comes back on a timer, not only per round */const rc=k==='e'&&RC18[ag];if(rc&&(A[k]|0)<1&&!(A.rechargeAt>sim.time))A.rechargeAt=sim.time+rc.e;}
 switch(ag){
  case 'Astra':{
   if(k==='x'){spend();fx(sim,u,'divide',[u.x,u.y,u.z],C.star.divideLife,60,{yaw:u.look});/* Cosmic Divide: an indestructible sound/vision wall across the map (lightweight: a long barrier line through the aim point) */
    cast(sim,u,k,o,d,p);return true;}
   if(k==='s')return false;
   const s0=ownStarNear(sim,u,p,1e9);/* activation targets the star nearest the crosshair point, unlimited range (wiki Stars) */
   if(!s0){if(u.human||A.stars<1)return false;/* a bot without a placed star places one at its aim point first */
    A.stars--;A.cool[k]=sim.time+.3;fx(sim,u,'star',p,400,1,{born:sim.time});cast(sim,u,k,o,d,p);return true;}
   sim.effects=sim.effects.filter(e=>e!==s0);A.cool[k]=sim.time+.3;const q=s0.p;
   if(k==='c'){fx(sim,u,'gwell',q,C.star.wellPull,C.star.wellR,{at:sim.time+1.25});}
   else if(k==='q'){fx(sim,u,'nova',q,C.star.novaDelay,C.star.novaR,{at:sim.time+C.star.novaDelay});}
   else{fx(sim,u,'smoke',q,C.star.nebulaLife,C.star.nebulaR);}
   cast(sim,u,k,o,d,q);return true;}
  case 'Brimstone':{
   if(k==='e'&&Array.isArray(m.p)){/* Sky Smoke tactical map: up to 3 picked points, one smoke per charge, the map's whole range (400 m); ground + open-point validation */
    const pts=pickMap(sim,u,m,Math.min(3,Math.max(0,A.e)),400);if(!pts)return false;const n=pts.length;spend();A.e=Math.max(0,A.e-(n-1));A.cool.e=Math.min(A.cool.e,sim.time+.3);for(const q of pts)fx(sim,u,'smoke',q,C.skysmoke.life,C.skysmoke.r);cast(sim,u,k,o,d,pts[0]);return true;}
   spend();
   if(k==='c')fx(sim,u,'stim',p,C.stim.life,C.stim.r);
   else if(k==='q')fx(sim,u,'fire',p,C.incend.life,C.incend.r,{rate:C.incend.rate});
   else if(k==='e')fx(sim,u,'smoke',p,C.skysmoke.life,C.skysmoke.r);
   else fx(sim,u,'orbital',p,C.orbital.delay+C.orbital.life,C.orbital.r,{at:sim.time+C.orbital.delay});
   cast(sim,u,k,o,d,p);return true;}
  case 'Clove':{if(k==='c'){/* Pick-me-up: a dead enemy you damaged inside 20 m (lightweight: your last kill within the window) */const t=sim.units.find(v=>v.team!==u.team&&!v.alive&&v.lastKiller===u.id&&sim.time-(u.killAt||0)<C.pmu.window);if(!t)return false;spend();u.hasteUntil=sim.time+C.pmu.haste;u.overheal=Math.min(50,(u.overheal||0)+C.pmu.overheal);u.hp=Math.min(150,u.hp+C.pmu.overheal);cast(sim,u,k,o,d,[t.x,t.y,t.z]);return true;}
   if(k==='e'){/* Ruse (wiki): a tactical-map placement, 60 m alive / 42.5 m from the corpse, 14 s / 6 s duration when cast dead, radius 4, 1 s windup; one charge per smoke (1 max dead) */const dead=!u.alive;if(dead&&(A.e|0)>1)A.e=1;let qs;
    if(Array.isArray(m.p)){qs=pickMap(sim,u,m,dead?1:Math.max(0,A.e),dead?C.ruse.deadRange:C.ruse.range);if(!qs)return false;}
    else{const gy=sim.world.ground(p[0],p[2],u.y+2);qs=[[p[0],Number.isFinite(gy)?gy+.1:p[1],p[2]]];}
    spend();if(qs.length>1)A.e=Math.max(0,A.e-(qs.length-1));if(dead)A.e=0;
    for(const q of qs)fx(sim,u,'ruse',q,C.ruse.wind+.05,C.ruse.r,{at:sim.time+C.ruse.wind,life:dead?C.ruse.deadLife:C.ruse.life,dark:dead?1:0});
    if(Array.isArray(m.p))p.splice(0,3,...qs[0]);cast(sim,u,k,o,d,p);return true;}
   spend();if(k==='q'){const W=sim.world,rayN=W.rayN?(a,b,c)=>W.rayN(a,b,c):(a,b,c)=>{const t=W.ray(a,b,c);return Number.isFinite(t)&&t<=c?{distance:t,normal:null}:null;},fl=SovaBolt.orb(o,d,rayN,(x,z,y)=>W.ground(x,z,y));p.splice(0,3,...fl.end);fx(sim,u,'blast',p,fl.t+C.meddle.wind+.1,C.meddle.r,{meddle:1,landAt:sim.time+fl.t,at:sim.time+fl.t+C.meddle.wind,dnLinger:1});}cast(sim,u,k,o,d,p);return true;}
  case 'Harbor':{spend();
   if(k==='c'){const W=sim.world,rayN=W.rayN?(a,b,c)=>W.rayN(a,b,c):(a,b,c)=>{const t=W.ray(a,b,c);return Number.isFinite(t)&&t<=c?{distance:t,normal:null}:null;},flight=SovaBolt.orb(o,d,rayN,(x,z,y)=>W.ground(x,z,y)),fl=flight.t;p.splice(0,3,...flight.end);fx(sim,u,'blast',p,fl+C.surge.wind+.1,C.surge.r,{surge:1,landAt:sim.time+fl,nearsight:C.surge.near,slow:C.surge.slow,at:sim.time+fl+C.surge.wind,dnLinger:1});}
   else if(k==='q')fx(sim,u,'tide',[u.x,u.y,u.z],C.tide.dist/6,C.tide.w,{d:[aim(u)[0],0,aim(u)[2]],speed:6,life:C.tide.life});
   else if(k==='e')fx(sim,u,'cove',p,C.cove.life,C.cove.r,{hp:C.cove.shieldHp});
   else fx(sim,u,'reckon',[u.x,u.y,u.z],C.reckon.dist/C.reckon.speed,C.reckon.w,{d:[aim(u)[0],0,aim(u)[2]],speed:C.reckon.speed,born:sim.time,s:0,hit:[],stop:0,stopAt:0});
   cast(sim,u,k,o,d,p);return true;}
  case 'Miks':{spend();
   if(k==='c')fx(sim,u,'mpulse',p,C.mpulse.life,C.mpulse.r,{heal:m.alt===true,at:sim.time+.5,next:sim.time+.5});
   else if(k==='q'){const t=sim.units.filter(v=>v!==u&&v.team===u.team&&v.alive).sort((a,b)=>Math.hypot(a.x-u.x,a.z-u.z)-Math.hypot(b.x-u.x,b.z-u.z))[0];if(t){t.stimUntil=sim.time+C.harmon.life;t.hasteUntil=sim.time+C.harmon.life;}u.stimUntil=sim.time+C.harmon.life;u.hasteUntil=sim.time+C.harmon.life;for(const w of t?[u,t]:[u])fx(sim,u,'harmon',[w.x,w.y,w.z],C.harmon.life,0,{tg:w.id});/* one row per buffed unit: p follows the unit (tick18), row ends with the buff, death or reset */}
   else if(k==='e')fx(sim,u,'smoke',p,C.waveform.life,C.waveform.r,{wf:1});
   else fx(sim,u,'bassq',[u.x,u.y,u.z],.8,C.bassq.dist,{at:sim.time+.6,yaw:u.look});
   cast(sim,u,k,o,d,p);return true;}
  case 'Viper':{spend();
   if(k==='c')fx(sim,u,'fire',p,C.snake.life,C.snake.r,{rate:C.snake.rate,vuln:C.snake.vuln,sub:'snake'});
   else if(k==='q'){A.cloud=p;fx(sim,u,'emitter',p,3600,0,{kind0:'pcloud'});}
   else if(k==='e'){A.screen=[u.x,u.y,u.z,u.look];fx(sim,u,'emitter',[u.x,u.y,u.z],3600,0,{kind0:'tscreen',yaw:u.look});}
   else{A.pit=[u.x,u.y,u.z];fx(sim,u,'pit',[u.x,u.y+.1,u.z],3600,C.pit.r);}
   cast(sim,u,k,o,d,p);return true;}
  case 'Hush':{spend();
   if(k==='c'){A.flowAnchor=[u.x,u.y,u.z];u.hushFlow={at:sim.time+C.flow.delay};/* wiki Flow: 0.75 s windup, 17 m dash at 22.5 m/s */if(u.air){u.vy=0;u.levUntil=Math.max(u.levUntil||0,sim.time+C.flow.delay);}}
   else if((k==='q'||k==='e')&&m.alt===true){u.hushHov={k,until:sim.time+8};}/* ALT FIRE: prepared, hovering beside her for up to 8 s */
   else if(k==='q')fx(sim,u,'flash',[...p],C.flashb.delay+.2,30,{at:sim.time+C.flashb.delay,blind:C.flashb.blind});
   else if(k==='e')fx(sim,u,'pull',p,C.displ.delay,C.displ.r,{at:sim.time+C.displ.delay,pull:C.displ.pull});
   else fx(sim,u,'susp',eye(u),C.susp.life+.2,1,{d:aim(u),born:sim.time});
   cast(sim,u,k,o,d,p);return true;}
  case 'Iso':{spend();
   if(k==='c')fx(sim,u,'conting',[u.x,u.y,u.z],C.conting.dist/C.conting.speed,C.conting.w,{d:[aim(u)[0],0,aim(u)[2]],speed:C.conting.speed*(m.alt===true?.5:1),born:sim.time});
   else if(k==='q'){const U=C.undercut,W=sim.baseWorld||sim.world,hl=Math.hypot(d[0],d[2]),dx=hl>1e-5?d[0]/hl:-Math.sin(u.look||0),dz=hl>1e-5?d[2]/hl:-Math.cos(u.look||0);let gy=u.y||0;try{if(W&&typeof W.ground==='function'){const g=W.ground(u.x,u.z,gy+U.step-.32);if(Number.isFinite(g)&&Math.abs(g-gy)<4)gy=g;}}catch(e){}fx(sim,u,'undercut',[u.x,gy+.5,u.z],U.range/U.speed+.05,U.r,{origin:[u.x,gy,u.z],d:[dx,0,dz],speed:U.speed,range:U.range,step:U.step,supp:U.supp,vuln:U.vuln,born:sim.time,hit:[]});p.splice(0,3,u.x+dx*U.range,gy+.5,u.z+dz*U.range);}
   else if(k==='e'){u.isoShield=1;u.dtShieldAt=sim.time+C.dtap.life;}
   else{/* Kill Contract (wiki): the first enemy in the column is pulled into a walled 1v1 cell with Iso; suppress on entry, 13 s or a kill ends it */const t=enemies(sim,u).find(v=>{const q=[v.x-u.x,v.z-u.z],f=q[0]*d[0]+q[1]*d[2];return f>0&&f<C.kc.range&&Math.abs(q[0]*d[2]-q[1]*d[0])<C.kc.w/2;});if(!t)return false;duel18(sim,u,t,C);}
   cast(sim,u,k,o,d,p);return true;}
  case 'Neon':{if(k==='e')A.cool.e=sim.time+.3;else spend();/* High Gear spends no charge at all: it is fuel-gated and REACTIVATE cancels (wiki) */
   if(k==='c')fx(sim,u,'fastlane',[u.x,u.y,u.z],C.fastlane.life,C.fastlane.dist/2,{yaw:u.look});
   else if(k==='q'){const W=sim.world,rayN=W.rayN?(a,b,c)=>W.rayN(a,b,c):(a,b,c)=>{const t=W.ray(a,b,c);return Number.isFinite(t)&&t<=c?{distance:t,normal:null}:null;},R=SovaBolt.relay(o,d,rayN,(x,z,y)=>W.ground(x,z,y));R.hits.forEach((h,i)=>fx(sim,u,'blast',h.g,h.t+C.relay.wind+.1,C.relay.r,{relay:1,ff:1,noLos:1,concuss:C.relay.concuss,hit:h.p,fr:i?R.hits[i-1].p:[...o],ft:sim.time+(i?R.hits[i-1].t:0),n:i,landAt:sim.time+h.t,at:sim.time+h.t+C.relay.wind,dnLinger:1}));if(R.hits.length)p.splice(0,3,...R.hits[R.hits.length-1].g);}/* Relay Bolt: the shared bolt flight with one bounce (vendor/sova-bolt.cjs relay), one blast row per impact */
   else if(k==='e'){if(u.gearOn&&m.alt===true&&(A.slides||0)>0){A.slides--;u.gearOn=false;{const [sf,ss]=slideIn(m);u.dash=slide18(Motor.dash(sf,ss,u.look,7,.6));}/* slide: ends High Gear (wiki) */}else if(u.gearOn&&m.alt!==true)u.gearOn=false;/* REACTIVATE cancels (wiki) */else u.gearOn=true;/* High Gear: haste while fuel lasts, 16 s drain / 60 s refill; ALT slides (1 charge v9.11, 2 kills reset) */}
   else{u.overdriveUntil=sim.time+C.od.life;u.stimUntil=sim.time+C.od.life;u.odAmmo=OD.mag;u.odReloadStart=0;u.fireAt=Math.max(u.fireAt||0,sim.time+OD.wind);/* wiki Overdrive: 1 s initial windup, 40 rounds, no reserve */}
   cast(sim,u,k,o,d,p);return true;}
  case 'Waylay':{spend();
   if(k==='c')fx(sim,u,'blast',p,.6,C.satur.r,{hinder:C.satur.hinder,at:sim.time+.5});
   else if(k==='q'){const n=m.alt===true?1:2;u.dash=Motor.dash(Number.isFinite(m.f)&&m.f?m.f:1,Number.isFinite(m.s)?m.s:0,Number.isFinite(m.r)?m.r:u.look,C.ls.dash*n,C.ls.time*n);}
   else if(k==='e'){A.marker=[u.x,u.y,u.z];}
   else{const P=C.cpaths;u.hasteUntil=sim.time+P.haste;fx(sim,u,'paths',[u.x-Math.sin(u.look)*P.ahead,u.y,u.z-Math.cos(u.look)*P.ahead],P.haste,P.len,{at:sim.time+P.wind,w:P.w,len:P.len,yaw:u.look,hinder:P.hinder});}
   cast(sim,u,k,o,d,p);return true;}
  case 'Yoru':{spend();
   if(k==='c'){const still=sim.buy>0||m.alt===true;fx(sim,u,'decoy',[u.x,u.y,u.z],C.fakeout.life,0,{d:[aim(u)[0],0,aim(u)[2]],speed:still?0:C.fakeout.speed,ag:u.agent,...(still?{still:1}:{})});}/* buy phase: stationary placement only; ALT FIRE: silent stationary echo (wiki Fakeout) */
   else if(k==='q')fx(sim,u,'flash',[...p],C.blindside.delay+.2,30,{at:sim.time+C.blindside.delay,blind:C.blindside.blind});
   else if(k==='e')A.gate={p:sim.buy>0?[u.x,u.y,u.z]:[...land(sim,u,C.gcrash.range)],until:sim.time+C.gcrash.life};/* buy phase: placed where Yoru stands */
   else{u.driftUntil=sim.time+C.drift.life;u.invulnerableUntil=Math.max(u.invulnerableUntil||0,sim.time+C.drift.life);}
   cast(sim,u,k,o,d,p);return true;}
  case 'Fade':{spend();
   if(k==='c'){/* wiki: chases the first enemy it SEES - no wallhack targeting */const t=enemies(sim,u).filter(v=>los(sim,eye(u),[v.x,v.y+1,v.z])).sort((a,b)=>Math.hypot(a.x-u.x,a.z-u.z)-Math.hypot(b.x-u.x,b.z-u.z))[0];if(t)fx(sim,u,'seeker',[u.x,u.y+1,u.z],Math.min(C.prowler.life,Math.hypot(t.x-u.x,t.z-u.z)/C.prowler.speed)+.05,0,{target:t.id,at:sim.time+Math.hypot(t.x-u.x,t.z-u.z)/C.prowler.speed,prowler:1});}
   else if(k==='q')fx(sim,u,'seize',p,C.seize.tether,C.seize.r,{at:sim.time+.5});
   else if(k==='e')fx(sim,u,'haunt',p,C.haunt.mark,C.haunt.r,{at:sim.time+.4});
   else fx(sim,u,'nightfall',[u.x,u.y,u.z],.9,C.nightfall.dist,{at:sim.time+.7,yaw:u.look});
   cast(sim,u,k,o,d,p);return true;}
  case 'Gekko':{spend();
   if(k==='c'){fx(sim,u,'mosh',p,C.mosh.life+1,C.mosh.r,{boomAt:sim.time+C.mosh.life});A.globules++;}
   else if(k==='q'&&wingSpike(sim,u,o,d,enemies(sim,u).length>0)){A.globules++;}
   else if(k==='q'){/* wiki: chases the first enemy it sees - no wallhack targeting */const t=enemies(sim,u).filter(v=>los(sim,eye(u),[v.x,v.y+1,v.z])).sort((a,b)=>Math.hypot(a.x-u.x,a.z-u.z)-Math.hypot(b.x-u.x,b.z-u.z))[0];if(t)fx(sim,u,'seeker',[u.x,u.y+1,u.z],Math.min(C.wing.life,Math.hypot(t.x-u.x,t.z-u.z)/C.wing.speed)+.05,0,{target:t.id,at:sim.time+Math.hypot(t.x-u.x,t.z-u.z)/C.wing.speed,wing:1});A.globules++;}
   else if(k==='e'){fx(sim,u,'dizzy',p,.6,C.dizzy.r,{at:sim.time+.5});A.globules++;}
   else fx(sim,u,'blast',p,.8,C.thrash.r,{detain:C.thrash.detain,ff:1,at:sim.time+.7});/* wiki Thrash: the explosion detains ALL players, allies and Gekko himself (ff: no team filter) */
   cast(sim,u,k,o,d,p);return true;}
  case 'KAY/O':{spend();
   if(k==='c')fx(sim,u,'frag',p,C.frag.wind+C.frag.pulses*C.frag.gap+1,C.frag.r,{at:sim.time+C.frag.wind,next:sim.time+C.frag.wind,left:C.frag.pulses});
   else if(k==='q'){const dl=m.alt===true?C.fdrive.altDelay:C.fdrive.delay;fx(sim,u,'flash',[...p],dl+.2,30,{at:sim.time+dl,blind:C.fdrive.blind});}
   else if(k==='e')fx(sim,u,'zero',p,C.zero.wind+C.zero.supp,C.zero.r,{supp:C.zero.supp,wind:C.zero.wind,at:sim.time+C.zero.wind});/* ZERO/point: the knife sticks, 1 s windup, 15 m sphere, 8 s suppression through terrain (wiki) */
   else{u.stimUntil=sim.time+C.nullcmd.life;u.nullCmdUntil=sim.time+C.nullcmd.life+15;/* downed can outlive the pulse field (wiki NULL/cmd: downed 15 s, 850 HP, ally revive 5 s) */fx(sim,u,'nullcmd',[u.x,u.y,u.z],C.nullcmd.life,C.nullcmd.r,{next:sim.time,left:C.nullcmd.pulses});}
   cast(sim,u,k,o,d,p);return true;}
  case 'Tejo':{spend();
   if(k==='c')fx(sim,u,'sdrone',p,C.sdrone.life,C.sdrone.r,{at:sim.time+.5});
   else if(k==='q')fx(sim,u,'blast',p,.5,C.sd.r,{concuss:C.sd.concuss,damage:C.sd.dmg,fall:{inner:C.sd.r*.4,outer:C.sd.r,max:C.sd.dmg,min:C.sd.dmgIn},at:sim.time+.4});/* 20-35 damage falloff (wiki) */
   else if(k==='e'){const dl=Math.hypot(p[0]-u.x,p[2]-u.z)/C.salvo.fly+C.salvo.wind;fx(sim,u,'salvo',p,dl+C.salvo.pulses*C.salvo.gap+1,C.salvo.r,{at:sim.time+dl,next:sim.time+dl,left:C.salvo.pulses});}
   else fx(sim,u,'armag',[u.x,u.y,u.z],C.armag.wind+(C.armag.segs-1)*C.armag.gap+C.armag.ticks*C.armag.tick+.2,C.armag.len,{at:sim.time+C.armag.wind,yaw:u.look,fired:[]});
   cast(sim,u,k,o,d,p);return true;}
  case 'Deadlock':{if(k==='c'){const W=sim.baseWorld||sim.world;if(typeof W.rayN!=='function')return false;const plan=BarrierMesh.flight(o,d,W,SovaBolt);if(!plan)return false;spend();fx(sim,u,'meshflight',o,plan.t+BarrierMesh.C.life,0,{plan,born:sim.time,landAt:sim.time+plan.t,yaw:u.look});cast(sim,u,k,o,d,plan.end);return true;}spend();
   if(k==='q')fx(sim,u,'sensor',p,C.sensor.life,0,{armR:C.sensor.r});
   else if(k==='e')fx(sim,u,'gnet',p,C.gnet.life,C.gnet.r,{at:sim.time+.5});
   else{/* wiki Annihilation: a 40 m beam that bounces once off terrain; the first enemy it touches is wrapped in the 600 HP cocoon, otherwise a 6.5 m sphere blooms at the end of the path */const plan=annihPath(sim,eye(u),aim(u),C.annih.range),t=annihFirst(sim,u,plan,C.annih.w);
     if(t){t.anni={by:u.id,at:sim.time+C.annih.detain,hp:600};/* wiki Annihilate: 600 HP cocoon - teammates shoot it to free them */status(t,'tetheredUntil',C.annih.detain,sim);fx(sim,u,'anni',[t.x,t.y,t.z],C.annih.detain,1.5);p.splice(0,3,t.x,t.y,t.z);/* the cocoon, rendered online */}
     else{fx(sim,u,'blast',plan.end,0.5,C.annih.bloom,{noLos:1});p.splice(0,3,...plan.end);}}
   cast(sim,u,k,o,d,p);return true;}
  case 'Veto':{spend();
   if(k==='c'){A.xcut=p;A.xcutReady=true;fx(sim,u,'xcut',p,3600,0);}
   else if(k==='q')fx(sim,u,'choke',p,C.choke.life,0,{armR:C.choke.r});
   else if(k==='e')fx(sim,u,'ceptor',p,C.cept.life,C.cept.r);
   else{u.evoUntil=sim.time+C.evo.life;u.stimUntil=sim.time+C.evo.life;}
   cast(sim,u,k,o,d,p);return true;}
  case 'Vyse':{spend();
   if(k==='c')fx(sim,u,'vine',p,C.vine.life,C.vine.r,{dps:C.vine.dps,slowK:C.vine.slowK});
   else if(k==='q')fx(sim,u,'shear',p,C.shear.life,0,{armR:C.shear.r});
   else if(k==='e'){A.rose=p;fx(sim,u,'rose',p,C.rose.life,0);}
   else fx(sim,u,'garden',[u.x,u.y,u.z],C.garden.jam,C.garden.r,{at:sim.time+4.4});/* Steel Garden: 4.4 s windup (wiki) */
   cast(sim,u,k,o,d,p);return true;}
 }
 return false;
}
function cast(sim,u,k,o,d,p){sim.castEvents.push({t:'ac',i:u.id,ag:u.agent,k,o,d,p,ts:Math.round(sim.time*1000)});}
const strip=(u,v,C)=>{const q=[v.x-u.x,v.z-u.z],f=q[0]*-Math.sin(u.look)+q[1]*-Math.cos(u.look),s=q[0]*-Math.cos(u.look)+q[1]*Math.sin(u.look);return f>0&&f<C.dist&&Math.abs(s)<C.w/2;};

// ---- Gekko Wingman and the Spike (wiki Wingman: 'Only Gekko, on the attacking team, while carrying the spike with Wingman equipped. He aims
// at a spike site and uses Alt Fire to send Wingman to plant there'; on defence he aims near the planted Spike and sends Wingman to defuse it;
// 'If Wingman dies while carrying the spike: the spike drops at his position'). The Wingman is a 60 HP shootable body (devices.js skind),
// the carried Spike rides it as a dropped Spike nobody can pick up (spike.js sp.wing), and the plant / defuse timers are the Spike's own.
function wingErrandEnd(sim,e){const i=sim.effects.indexOf(e);if(i>=0)sim.effects.splice(i,1);const o=sim.units.find(n=>n.id===e.owner);if(o&&o.ability&&!o.ability.re_q)o.ability.re_q=sim.time+A18.globule.reclaim;}
function wingDrop(sim,sp,x,y,z){if(sp.st==='drop'&&sp.wing){sp.wing=0;sp.dropper=null;sp.pickupAt=0;if(Number.isFinite(x)){sp.x=x;sp.y=y;sp.z=z;}}}
function wingSpike(sim,u,o,d,foe){const sp=sim.spike,W=sim.world,C=A18.wing;if(!sp||!W||!W.map||!W.map.sites||!(sim.buy<=0)||!(sim.roundDelay<=0||sim.roundDelay===undefined)||sp.wing||!o||!d)return false;
 const dl=Math.hypot(d[0],d[1],d[2])||1,cosTo=(x,y,z)=>{const vx=x-o[0],vy=y-o[1],vz=z-o[2],l=Math.hypot(vx,vy,vz);return l<1?1:l>70?-2:(vx*d[0]+vy*d[1]+vz*d[2])/l/dl;};
 let goal=null,mode=null,site='';
 if(u.team===sim.atk&&sp.st==='carry'&&sp.carrier===u.id){let best=C.aim;for(const [n,c] of Object.entries(W.map.sites)){const q=Math.hypot(c[0]-u.x,c[2]-u.z)<4?1:cosTo(c[0],c[1]+1,c[2]);if(q>=best&&(typeof sim.siteAt!=='function'||sim.siteAt({x:c[0],y:c[1],z:c[2]})===n)){best=q;goal=[c[0],c[1],c[2]];site=n;}}if(goal)mode='plant';}
 else if(u.team!==sim.atk&&sp.st==='plant'&&!sim.effects.some(e=>e.spk&&e.until>sim.time)&&(!foe||cosTo(sp.x,sp.y+1,sp.z)>=C.aim||Math.hypot(sp.x-u.x,sp.z-u.z)<8)){goal=[sp.x,sp.y,sp.z];mode='defuse';}
 if(!mode)return false;
 const e=fx(sim,u,'seeker',[u.x,u.y+1,u.z],30,0,{wing:1,spk:mode,hp:C.hp,gx:goal[0],gy:goal[1],gz:goal[2],site,pt:0,route:[],next:0,yaw:u.look||0,stuck:0});
 if(mode==='plant'){Object.assign(sp,{st:'drop',carrier:null,wing:e.id,wingOwner:u.id,dropper:u.id,pickupAt:Infinity,pt:0,x:u.x,y:u.y,z:u.z});}
 return true;}
function wingErrand(sim,e,dt){const T=sim.time,sp=sim.spike,W=sim.world,C=A18.wing,plant=e.spk==='plant';
 if(!sp||(plant?(sp.wing!==e.id||sp.st!=='drop'):sp.st!=='plant')){wingErrandEnd(sim,e);return;}
 if(e.until<T||e.stuck>C.lost){if(plant)wingDrop(sim,sp,e.p[0],e.p[1]-1,e.p[2]);wingErrandEnd(sim,e);return;}
 const dx=e.gx-e.p[0],dz=e.gz-e.p[2],dist=Math.hypot(dx,dz),gy=e.p[1]-1,arrived=dist<(plant?.6:1.4)&&Math.abs(e.gy-gy)<2;
 if(!arrived){let q=[e.gx,e.gy,e.gz];const clear=dist<.7||W.ray([e.p[0],gy+.5,e.p[2]],[dx/dist,0,dz/dist],dist)===Infinity;
  if(!clear){if(T>=e.next){const a=W.near(e.p[0],e.p[2],gy),b=W.near(e.gx,e.gz,e.gy);e.route=a>=0&&b>=0?navPath(W,a,b):[];e.next=T+.5;}while(e.route.length&&Math.hypot(W.nav.nodes[e.route[0]][0]-e.p[0],W.nav.nodes[e.route[0]][2]-e.p[2])<.45)e.route.shift();if(e.route.length)q=W.nav.nodes[e.route[0]];}
  const qx=q[0]-e.p[0],qz=q[2]-e.p[2],l=Math.hypot(qx,qz)||1,k=Math.min(l,C.run*dt)/l,x=e.p[0]+qx*k,z=e.p[2]+qz*k,y=W.ground(x,z,gy);
  if(Number.isFinite(y)&&Math.abs(y-gy)<1.2&&!W.blocked(x,z,.2,y,.6)){e.p=[x,y+1,z];e.yaw=Math.atan2(qx,qz);e.stuck=0;}else e.stuck+=dt;}
 if(plant){sp.x=e.p[0];sp.y=e.p[1]-1;sp.z=e.p[2];
  if(arrived){e.pt+=dt;if(e.pt>=C.plant){const here={x:sp.x,y:sp.y,z:sp.z},ok=typeof sim.siteAt!=='function'||sim.siteAt(here)===e.site,own=sim.units.find(n=>n.id===e.owner);if(ok&&typeof sim.wingPlant==='function'&&sim.wingPlant(own,e.site,[sp.x,sp.y,sp.z])){}else wingDrop(sim,sp,sp.x,sp.y,sp.z);wingErrandEnd(sim,e);}}}
 else if(arrived){sp.wdAt=T;sp.wdOwner=e.owner;}}
function wingOrphan(sim){const sp=sim.spike;if(sp&&sp.wing&&!sim.effects.some(e=>e.id===sp.wing&&e.spk)){const o=sim.units.find(n=>n.id===sp.wingOwner);if(o&&o.ability&&!o.ability.re_q)o.ability.re_q=sim.time+A18.globule.reclaim;wingDrop(sim,sp);}}/* shot down: the Spike stays where the Wingman fell */
// Per-frame effect + status simulation for the 18. Called from simulation.tick after unitTick.
export function tick18(sim,dt){
 const T=sim.time,gone=[];for(const e of sim.effects.slice())if(e.spk)wingErrand(sim,e,dt);wingOrphan(sim);for(const e of sim.effects.slice()){if(e.kind!=='harmon')continue;const w=sim.units.find(n=>n.id===e.tg);if(!w||!w.alive){sim.effects.splice(sim.effects.indexOf(e),1);continue;}e.p=[w.x,w.y,w.z];}
 for(const u of sim.units){const A=u.ability;if(A&&u.agent==='Astra'&&u.starBackAt&&T>=u.starBackAt){u.starBackAt=0;A.stars=Math.min(A18.star.max,A.stars+1);}}/* a dissipated Star reforms in the pool (wiki Nebula/Dissipate) */
 for(const e of sim.effects){if(!e.ag||!AG18[e.ag]||e.spk)continue;const C=A18,own=sim.units.find(n=>n.id===e.owner);if(e.until<T){if(e.ag==='Gekko'){const k=e.kind==='mosh'?'c':e.kind==='dizzy'?'e':e.wing?'q':0;if(own&&k&&!own.ability['re_'+k])own.ability['re_'+k]=T+A18.globule.reclaim;}continue;}
  switch(e.kind){
   case 'meshflight':{const age=Math.max(0,T-e.born);SovaBolt.at(e.plan.tr,age,e.p);if(T>=e.landAt){const W=sim.baseWorld||sim.world,bm=BarrierMesh.create(e.plan.end,e.yaw,BarrierMesh.terrainResolver(W));e.kind='barrier';e.fogSeen=new Map();e.p=e.plan.end.slice();e.bm=bm;e.born=e.landAt;e.until=e.born+BarrierMesh.C.life;e.mesh=1;e.h=BarrierMesh.C.height;e.radius=BarrierMesh.C.arm;BarrierMesh.advance(bm,Math.min(BarrierMesh.C.life,Math.max(0,T-e.born)));e.hp=bm.nodes.reduce((sum,n)=>sum+(n?.hp||0),0);}break;}

   case 'ruse':if(!e.done&&T>=e.at){e.done=true;fx(sim,own,'smoke',e.p,e.life,C.ruse.r,{born:T,clove:1,...(e.dark?{ag:'Clove'}:{})});}break;/* Ruse: the 1 s windup, then the smoke dome appears (the server's own delay, so clients see it when it forms) */
   case 'gwell':{for(const v of enemies(sim,own||{}))if(inR(v,e.p,e.radius)){const d=[e.p[0]-v.x,e.p[2]-v.z],l=Math.hypot(...d)||1;v.x+=d[0]/l*4*dt;v.z+=d[1]/l*4*dt;status(v,'vulnerableUntil',2,sim);}break;}
   case 'nova':if(!e.done&&T>=e.at){e.done=true;for(const v of enemies(sim,own))if(inR(v,e.p,C.star.novaR))concussUnit(sim,v,C.star.novaConcuss);gone.push(e);}break;
   case 'stim':for(const v of sim.units)if(v.alive&&v.team===e.team&&inR(v,e.p,e.radius))v.stimUntil=Math.max(v.stimUntil||0,T+.5);break;
   case 'orbital':if(T>=e.at)for(const v of sim.units)if(v.alive&&inR(v,e.p,e.radius))dmg18.f(sim,own,v,C.orbital.dps*dt);break;
   case 'mpulse':if(!e.done&&T>=e.at){e.done=true;for(const v of sim.units)if(v.alive&&inR(v,e.p,e.radius)){if(e.heal&&v.team===e.team)v.hp=Math.min(v.mx,v.hp+C.mpulse.heal);else if(!e.heal&&v.team!==e.team)concussUnit(sim,v,C.mpulse.concuss);}}break;
   case 'bassq':if(!e.done&&T>=e.at){e.done=true;const u=own;for(const v of enemies(sim,u))if(strip({x:e.p[0],z:e.p[2],look:e.yaw},v,{dist:C.bassq.dist,w:C.bassq.w})){const d=[v.x-e.p[0],v.z-e.p[2]],l=Math.hypot(...d)||1;v.x+=d[0]/l*C.bassq.knock;v.z+=d[1]/l*C.bassq.knock;status(v,'hinderUntil',C.bassq.slow,sim);status(v,'deafenUntil',C.bassq.deafen,sim);}gone.push(e);}break;
   case 'emitter':{if(!own)break;const on=e.kind0==='pcloud'?own.ability.cloudOn:own.ability.toxOn,anchor=e.kind0==='pcloud'?own.ability.cloud:own.ability.screen;
    if(on&&own.ability.fuel>0){own.ability.fuel=Math.max(0,own.ability.fuel-C.fuel.drain*dt);
     if(!e.live){e.live=true;if(e.kind0==='pcloud')fx(sim,own,'smoke',anchor,1e9,C.pcloud.r,{sub:'pcloud'});else fx(sim,own,'smoke',[anchor[0]+-Math.sin(anchor[3])*C.tscreen.len/2,anchor[1],anchor[2]+-Math.cos(anchor[3])*C.tscreen.len/2],1e9,C.tscreen.len/2,{sub:'tscreen',yaw:anchor[3],long:1});}}
    else if(e.live){e.live=false;sim.effects=sim.effects.filter(x=>!(x.sub===e.kind0&&x.owner===e.owner));}break;}
   case 'pit':{for(const v of enemies(sim,own))if(v.alive&&inR(v,e.p,e.radius,6)){decay(sim,v,C.pit.decay*dt);status(v,'nearsightUntil',.5,sim);}break;}/* wiki Viper's Pit: enemies decay and are nearsighted; Viper and her allies get no heal and no buff (the +8 HP/s self-heal was invented and is removed) */
   case 'pull':if(!e.done&&T>=e.at){e.done=true;for(const v of enemies(sim,own))if(inR(v,e.p,e.radius)){const d=[e.p[0]-v.x,e.p[2]-v.z],l=Math.hypot(...d)||1;v.x+=d[0]/l*Math.min(l,C.displ.pull);v.z+=d[1]/l*Math.min(l,C.displ.pull);concussUnit(sim,v,C.displ.concuss);}gone.push(e);}break;
   case 'susp':{{const w=aim(own||{look:0}),b=Math.min(1,5*dt);e.d=e.d.map((v,i)=>v+(w[i]-v)*b);const n=Math.hypot(...e.d)||1;e.d=e.d.map(v=>v/n);}/* steered with the crosshair (wiki Suspension) */e.p=[e.p[0]+e.d[0]*C.susp.speed*dt,Math.max(sim.world.ground(e.p[0],e.p[2],e.p[1]+2)+.5,e.p[1]+e.d[1]*C.susp.speed*dt),e.p[2]+e.d[2]*C.susp.speed*dt];const t=enemies(sim,own).find(v=>inR(v,e.p,C.susp.r));if(t||e.pop||T-(e.born||0)>=C.susp.life||e.p[1]<=sim.world.ground(e.p[0],e.p[2],e.p[1]+2)+.55){/* wiki Suspension: lifts every agent within ~7 m for 4 s, no suppression; detonates on contact or after 2 s of travel */for(const v of sim.units)if(v.alive&&v.id!==e.owner&&inR(v,e.p,C.susp.r)){v.levUntil=T+C.susp.lev;}gone.push(e);}break;}
   case 'undercut':{const U=C.undercut,rs=e.range==null?U.range:e.range,rv=e.speed==null?U.speed:e.speed,s=Math.min(rs,Math.max(0,T-(e.born??T))*rv);let gy=e.origin[1];try{const W=sim.baseWorld||sim.world;if(W&&typeof W.ground==='function'){const g=W.ground(e.origin[0]+e.d[0]*s,e.origin[2]+e.d[2]*s,gy+(e.step??U.step)-.32);if(Number.isFinite(g)&&g<=gy+U.step+1e-6&&g>=gy-5)gy=g;}}catch(er){}const px=e.origin[0]+e.d[0]*s,pz=e.origin[2]+e.d[2]*s;e.p=[px,gy+.5,pz];if(own)for(const v of enemies(sim,own)){if(e.hit.includes(v.id))continue;const qx=v.x-px,qy=(v.y+1)-(gy+.5),qz=v.z-pz;if(qx*qx+qy*qy+qz*qz<=U.r*U.r){e.hit.push(v.id);status(v,'suppressUntil',e.supp??U.supp,sim);status(v,'vulnerableUntil',e.vuln??U.vuln,sim);}}break;}/* Undercut: ground-following bolt through terrain, 22.5 m/s to 34.9 m, 3 m radius, 4 s suppress + vulnerable */
   case 'conting':case 'tide':{e.p=[e.p[0]+e.d[0]*e.speed*dt,e.p[1],e.p[2]+e.d[2]*e.speed*dt];if(e.kind==='tide')for(const v of enemies(sim,own))if(inR(v,e.p,2))status(v,'hinderUntil',C.tide.slow,sim);break;}
   case 'reckon':{if(e.stop){if(T>=e.stopAt){gone.push(e);break;}/* stopped in place (REACTIVATE): it sits still and still blocks vision for 7 s */}else e.p=[e.p[0]+e.d[0]*C.reckon.speed*dt,e.p[1],e.p[2]+e.d[2]*C.reckon.speed*dt];for(const v of enemies(sim,own))if(!e.hit.includes(v.id)&&inR(v,e.p,C.reckon.near)){e.hit.push(v.id);status(v,'nearsightUntil',C.reckon.near,sim);status(v,'hinderUntil',C.reckon.slow,sim);}break;}
   case 'paths':if(!e.done&&T>=e.at){e.done=true;for(const v of enemies(sim,own))if(strip({x:e.p[0],z:e.p[2],look:e.yaw},v,{dist:e.len,w:e.w})&&Math.abs(v.y-e.p[1])<4)status(v,'hinderUntil',e.hinder,sim);}break;
   case 'salvo':{/* wiki Guided Salvo: missile flies, 1.25 s windup, 3 pulses 0.8 s apart; inner 2.5 m full 65, outer 4.5 m falls 65 -> 50 at the edge; affects allies/self */
    if(T>=e.next&&e.left>0){e.next+=C.salvo.gap;e.left--;for(const v of sim.units.filter(x=>x.alive&&!x.loading)){const d=Math.hypot(v.x-e.p[0],v.z-e.p[2]);if(d>C.salvo.r)continue;const n=d<=C.salvo.inner?C.salvo.dmg:C.salvo.dmg-(C.salvo.dmg-C.salvo.dmgOut)*(d-C.salvo.inner)/(C.salvo.r-C.salvo.inner);dmg18.f(sim,own,v,n);}}break;}
   case 'frag':{const K=C.frag;if(T>=e.next&&e.left>0){e.next+=K.gap;e.left--;for(const v of sim.units.filter(x=>x.alive&&!x.loading)){const d=Math.hypot(v.x-e.p[0],v.z-e.p[2]);if(d>K.r)continue;const n=d<=K.inner?K.dmg:K.dmg-(K.dmg-K.dmgOut)*(d-K.inner)/(K.r-K.inner);dmg18.f(sim,own,v,n);}}break;}/* wiki FRAG/ment: 0.5 s windup, 4 ticks 1 s apart, inner 1 m 60, outer 4 m 25 at the edge, allies/self too (reduced) */
   case 'sdrone':if(!e.done&&T>=e.at){e.done=true;for(const v of enemies(sim,own))if(inR(v,e.p,e.radius)){status(v,'revealedUntil',C.sdrone.reveal,sim);status(v,'suppressUntil',C.sdrone.supp,sim);/* Stealth Drone: reveal + suppress (wiki), not a concuss */}}break;
   case 'armag':{/* wiki Armageddon: 16 segments x 2 m (32 m), 12 m wide; segment i starts 0.25 s after segment i-1, each detonates 4x at 0.25 s for 60 */
    const AG=C.armag,fw=[-Math.sin(e.yaw),-Math.cos(e.yaw)];for(let i=0;i<AG.segs;i++)for(let j=0;j<AG.ticks;j++){const id=i*AG.ticks+j;if(e.fired[id]||T<e.at+i*AG.gap+j*AG.tick)continue;e.fired[id]=1;
     for(const v of sim.units.filter(x=>x.alive&&!x.loading)){/* wiki: affects allies and self (ally damage uses the shared ability rule in abilityDamage) */const q0=v.x-e.p[0],q1=v.z-e.p[2],f=q0*fw[0]+q1*fw[1];
      const sx=q0*-Math.cos(e.yaw)+q1*Math.sin(e.yaw);if(f>=i*AG.seg&&f<(i+1)*AG.seg&&Math.abs(sx)<AG.w/2)dmg18.f(sim,own,v,AG.dmg);}}break;}
   case 'gnet':if(!e.done&&T>=e.at){e.done=true;for(const v of enemies(sim,own))if(inR(v,e.p,e.radius)){const d=[e.p[0]-v.x,e.p[2]-v.z],l=Math.hypot(...d)||1;v.x+=d[0]/l*Math.min(l,3);v.z+=d[1]/l*Math.min(l,3);status(v,'tetheredUntil',e.until-T,sim);}}break;
   case 'sensor':if(!e.done&&T>e.until-C.sensor.life+1){const t=enemies(sim,own).find(v=>inR(v,e.p,e.armR));if(t){e.done=true;for(const v of enemies(sim,own))if(inR(v,e.p,e.armR))concussUnit(sim,v,C.sensor.concuss);gone.push(e);}}break;
   case 'choke':{const t=enemies(sim,own).find(v=>inR(v,e.p,e.armR));if(t&&!e.done){e.done=true;for(const v of enemies(sim,own))if(inR(v,e.p,e.armR)){decay(sim,v,C.choke.decay);status(v,'hinderUntil',C.choke.slow,sim);}gone.push(e);}break;}
   case 'ceptor':for(const x of sim.effects)if(x.owner!==e.owner&&x.team!==e.team&&['flash','blast','seeker','decoy','mosh','gnet'].includes(x.kind)&&inR({x:x.p[0],y:x.p[1],z:x.p[2]},e.p,e.radius,6))gone.push(x);break;
   case 'vine':for(const v of enemies(sim,own))if(inR(v,e.p,e.radius)){dmg18.f(sim,own,v,C.vine.dps*dt);status(v,'hinderUntil',.5,sim);}break;
   case 'shear':if(!e.done){const t=enemies(sim,own).find(v=>inR(v,e.p,e.armR));if(t){e.done=true;fx(sim,own,'barrier',e.p,C.shear.wall,C.shear.r*2,{hp:1e9});gone.push(e);}}break;
   case 'garden':if(!e.done&&T>=e.at){e.done=true;for(const v of enemies(sim,own))if(inR(v,e.p,e.radius,8))status(v,'jamUntil',C.garden.jam,sim);}break;
   case 'decoy':{e.p=[e.p[0]+e.d[0]*e.speed*dt,e.p[1],e.p[2]+e.d[2]*e.speed*dt];if(e.until-T<dt){for(const v of enemies(sim,own))if(inR(v,e.p,20)&&los(sim,[v.x,v.y+1.5,v.z],e.p))status(v,'flashUntil',C.blindside.blind,sim);}break;}
   case 'seeker':{const t=sim.units.find(v=>v.id===e.target);if(!t||!t.alive){gone.push(e);break;}const d=[t.x-e.p[0],t.z-e.p[2]],l=Math.hypot(...d);if(l<.8||T>=e.at){if(e.prowler)status(t,'nearsightUntil',C.prowler.near,sim);else if(e.wing)concussUnit(sim,t,C.wing.concuss);gone.push(e);}else e.p=[e.p[0]+d[0]/l*9*dt,e.p[1],e.p[2]+d[1]/l*9*dt];break;}/* d is [dx,dz]: the z delta is d[1] (was d[2]: undefined -> NaN z on the first move tick) */
   case 'mosh':{for(const v of sim.units)if(v.alive&&inR(v,e.p,e.radius))dmg18.f(sim,own,v,C.mosh.dps*dt);if(!e.done&&T>=e.boomAt){e.done=true;for(const v of enemies(sim,own))if(inR(v,e.p,e.radius))dmg18.f(sim,own,v,C.mosh.boom);}break;}
   case 'dizzy':if(!e.done&&T>=e.at){e.done=true;for(const v of enemies(sim,own))if(inR(v,e.p,e.radius))status(v,'nearsightUntil',C.dizzy.blind,sim);}break;
   case 'zero':if(!e.done&&T>=e.at){e.done=true;for(const v of enemies(sim,own))if(inR(v,e.p,e.radius,8))status(v,'suppressUntil',C.zero.supp,sim);}break;/* ZERO/point: 15 m sphere, 8 s suppression, no line of sight (wiki terrain-piercing pulse) */
   case 'nullcmd':if(own){e.p=[own.x,own.y,own.z];}if(own&&T>=e.next&&(e.left==null||e.left>0)){if(e.left!=null)e.left--;e.next+=C.nullcmd.pulse;for(const v of enemies(sim,own))if(inR(v,[own.x,own.y,own.z],e.radius,8))status(v,'suppressUntil',C.nullcmd.supp,sim);}break;/* 5 pulses x 3 s, 4 s suppression each (wiki) */
   case 'nightfall':if(!e.done&&T>=e.at){e.done=true;for(const v of enemies(sim,own))if(strip({x:e.p[0],z:e.p[2],look:e.yaw},v,{dist:C.nightfall.dist,w:C.nightfall.w})){decay(sim,v,C.nightfall.decay);status(v,'revealedUntil',C.nightfall.mark,sim);}gone.push(e);}break;
   case 'haunt':case 'seize':if(!e.done&&T>=e.at){e.done=true;for(const v of enemies(sim,own))if(inR(v,e.p,e.radius)){if(e.kind==='haunt')status(v,'revealedUntil',C.haunt.reveal,sim);else{decay(sim,v,C.seize.decay);status(v,'tetheredUntil',C.seize.tether,sim);}}if(e.kind!=='haunt')gone.push(e);/* Haunt stays in the snapshot (dn:1) until its mark time ends so clients get an explicit pop signal; reveal is a unit status, nothing else reads this effect */}break;
  }}
 if(gone.length){for(const e of gone)if(e.ag==='Gekko'){const u=sim.units.find(n=>n.id===e.owner),k=e.kind==='mosh'?'c':e.kind==='dizzy'?'e':e.wing?'q':0;if(u&&k)u.ability['re_'+k]=T+A18.globule.reclaim;}sim.effects=sim.effects.filter(e=>!gone.includes(e));}
 // unit statuses
 for(const u of sim.units){MeddleDecay.tick(u,T,u.alive&&!u.loading,u.mx||100);const A=u.ability;if(!A)continue;if(u.isoDuel){const f=sim.units.find(n=>n.id===u.isoDuel.foe),timeout=T>=u.isoDuel.until;if(timeout||!f||!f.alive||!f.isoDuel){const slot=u.isoDuel.slot;
   if(timeout&&u.alive){/* wiki Kill_Contract: if both are alive when the 13 s duel ends, both die */u.hp=0;u.alive=false;u.deaths++;u.noUltDeaths=(u.noUltDeaths||0)+1;sim.events.push(['k','',u.name,0,'Ability']);}
   else if(u.alive&&u.isoDuel.ret){[u.x,u.y,u.z]=u.isoDuel.ret;u.vy=0;}
   if(timeout&&f&&f.alive){f.hp=0;f.alive=false;f.deaths++;f.noUltDeaths=(f.noUltDeaths||0)+1;sim.events.push(['k','',f.name,0,'Ability']);}
   u.isoDuel=null;sim.effects=sim.effects.filter(e=>e.duelSlot!==slot);}}if(u.kayoDown){if(T>=u.kayoDown.until){u.kayoDown=null;u.deaths++;u.noUltDeaths=(u.noUltDeaths||0)+1;u.respawnAt=T+1.5;sim.events.push(['k','',u.name,0,'Ability']);}else{const r=sim.units.find(n=>n!==u&&n.team===u.team&&n.alive&&Math.hypot(n.x-u.x,n.z-u.z)<2&&(n.input||{}).use);if(r){u.kayoDown.prog+=dt;u.kayoDown.until+=dt;/* stabilizing pauses the countdown (wiki) */if(u.kayoDown.prog>=3.05){/* 1.5 s stabilize + 1.55 s reboot (wiki v10.06) */u.kayoDown=null;u.alive=true;u.hp=100;u.loading=false;}}else u.kayoDown.prog=0;}}if(u.anni){const dl=sim.units.find(n=>n.id===u.anni.by);const ae=sim.effects.find(e=>e.kind==='anni'&&e.owner===u.anni.by);if(ae)ae.p=[u.x,u.y,u.z];if(!dl||!dl.alive||!los(sim,[dl.x,dl.y+1,dl.z],[u.x,u.y+1,u.z])||Math.hypot(u.x-dl.x,u.z-dl.z)>C_annih.range+5){u.anni=null;if(ae)sim.effects=sim.effects.filter(e=>e!==ae);}/* the wire snaps */else{if(T>=u.anni.at){dmg18.f(sim,dl,u,999);u.anni=null;sim.effects=sim.effects.filter(e=>e!==ae);}else{const d=[dl.x-u.x,dl.z-u.z],l=Math.hypot(...d);if(l>1.2){u.x+=d[0]/l*2.5*dt;u.z+=d[1]/l*2.5*dt;}}}}if(!AG18[u.agent])continue;u.stimOn=(u.stimUntil||0)>T||!!u.gearOn||(u.overdriveUntil||0)>T||(u.hasteUntil||0)>T;if(u.agent==='Clove'){if(u.alive)u.ndyDead=0;else if(!u.ndyDead&&!u.ndy)u.ndyDead=T;}
  if(u.decayUntil&&T>u.decayUntil&&u.decayAmt>0){const r=Math.min(u.decayAmt,40*dt);u.decayAmt-=r;u.hp=Math.min(u.mx,u.hp+r);}
  if(u.pendingTeleport&&u.pendingTeleport.kind!=='xcut'&&T>=u.pendingTeleport.at){[u.x,u.y,u.z]=u.pendingTeleport.p;u.pendingTeleport=null;u.vy=0;}
  if(u.ndy&&T>=u.ndy.at){u.ndy=null;u.alive=true;u.hp=100;u.loading=false;u.ndyEnd=T+10;}if(u.ndyEnd&&T>=u.ndyEnd){u.ndyEnd=0;if(u.alive){u.hp=0;u.alive=false;u.deaths++;u.noUltDeaths=(u.noUltDeaths||0)+1;}}/* wiki: a kill or assist within 10 s of the revive keeps Clove alive */
  if(u.hushFlow&&T>=u.hushFlow.at){u.hushFlow=null;{const dd=Math.cos(u.pitch||0);u.dash=Motor.dash(1,0,u.look,A18.flow.dist*Math.max(.3,dd),A18.flow.dist/A18.flow.speed);u.vy=Math.min(10/(A18.flow.dist/A18.flow.speed),Math.max(0,aim(u)[1])*A18.flow.speed);}}
  if(u.gearOn){if(!(sim.buy>0))A.fuel=Math.max(0,A.fuel-A18.gear.drain*dt);/* buy phase: no energy drain */if(A.fuel<=0)u.gearOn=false;else u.hasteUntil=Math.max(u.hasteUntil||0,T+.3);}
  else if(u.agent==='Neon'&&A.fuel<A18.fuel.max)A.fuel=Math.min(A18.fuel.max,A.fuel+A18.gear.regen*dt);
  if(u.agent==='Viper'&&!A.cloudOn&&!A.toxOn&&A.fuel<A18.fuel.max)A.fuel=Math.min(A18.fuel.max,A.fuel+A18.fuel.regen*dt);
  
  if(u.agent==='Gekko')for(const k of ['c','q','e'])if(A['re_'+k]&&T>=A['re_'+k]){A[k]=Math.min(1,A[k]+1);A['re_'+k]=0;}
  if(u.evoUntil&&T<u.evoUntil)u.hp=Math.min(u.mx,u.hp+A18.evo.hps*dt);
 }}
// Iso Kill Contract pocket duel (wiki Kill_Contract): both combatants are pulled into the analytic pocket arena
// (arena.js - a flat walled cell far outside the match map), returned when it ends; while it runs only they can
// damage each other (applyHit / abilityDamage). Simultaneous duels stack a cell every ARENA_STRIDE on x.
// Neon Overdrive (wiki Overdrive): while the ult runs the gun is replaced by a hitscan lightning beam. 20 shots/s (0.05 s
// between shots), 40 rounds and no reserve, at least 10 rounds to fire, reload = 0.5 s then 1 round per 0.05 s; 18 damage
// to 20 m, 18 -> 10 from 20 m to 43 m, 10 beyond; head x3, legs x0.85; it pierces agents and stops at terrain; a kill
// refills Neon's energy. Perfectly accurate, except while airborne (+7 deg spread). Client: xOdShoot (same numbers).
export const OD={wind:1,rate:.05,mag:40,minAmmo:10,reload:.5,refill:.05,head:3,legs:.85,air:7};
export function odDamage(dist){return dist<=20?18:dist>=43?10:18-8*(dist-20)/23;}
export function fireOverdrive18(sim,u){
 const A=u.ability||{},T=sim.time;if(!u.alive||u.loading)return false;if(u.odAmmo==null)u.odAmmo=OD.mag;
 if(u.odReloadStart){const n=Math.min(OD.mag,Math.floor((T-u.odReloadStart-OD.reload)/OD.refill));if(n>u.odAmmo)u.odAmmo=n;if(u.odAmmo>=OD.minAmmo)u.odReloadStart=0;}
 if(T<(u.fireAt||0))return false;
 if(u.odAmmo<OD.minAmmo){if(!u.odReloadStart)u.odReloadStart=T;return false;}/* wiki: at least 10 rounds are needed to fire */
 u.odAmmo--;u.fireAt=T+OD.rate;u.shotAt=T;
 const o=[u.x,u.y+1.6-(u.ch||0),u.z];let d=aim(u);
 if(u.air){/* wiki Overdrive: perfectly accurate except while airborne (+7 degrees) */d=aimTilt(d,Math.random()*6.2832,Math.random()*OD.air*Math.PI/180);}
 const hit=typeof sim.traceShot==='function'?sim.traceShot(o,d,200):sim.world.ray(o,d,200),wall=Number.isFinite(hit)?hit:200;
 for(const v of sim.units){if(v===u||!v.alive||v.loading)continue;let best=Infinity,part=null;
  for(const [h,nm] of [[1.62,'head'],[.95,'body'],[.35,'legs']]){const q=[v.x-o[0],v.y+h-(v.ch||0)-o[1],v.z-o[2]],t=q[0]*d[0]+q[1]*d[1]+q[2]*d[2];if(t<=0||t>wall)continue;const off=Math.sqrt(Math.max(0,q[0]*q[0]+q[1]*q[1]+q[2]*q[2]-t*t));if(off<.55&&off<best){best=off;part=nm;}}
  if(!part)continue;const k=part==='head'?OD.head:part==='legs'?OD.legs:1;if(v.hp>0)dmg(sim,u,v,odDamage(Math.hypot(v.x-o[0],v.y+1-o[1],v.z-o[2]))*k);}
 return true;}
// tilt an aim vector by r radians around a random axis perpendicular to it (Overdrive airborne spread)
function aimTilt(d,a,r){const c=Math.cos(r),s=Math.sin(r);let px=-d[2],pz=d[0];const pl=Math.hypot(px,pz)||1;px/=pl;pz/=pl;const ca=Math.cos(a),sa=Math.sin(a);const u=[px*ca,sa,pz*ca];const uu=Math.hypot(u[0],u[1],u[2])||1;u[0]/=uu;u[1]/=uu;u[2]/=uu;
 const w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];return [d[0]*c+w[0]*s,d[1]*c+w[1]*s,d[2]*c+w[2]*s];}
// Annihilation beam path (wiki): a ray along the aim that reflects once off terrain; the second segment carries the rest of
// the 40 m. No ray-with-normal on the world (old maps, test stubs): one straight segment.
function annihPath(sim,o,d,max){const W=sim.baseWorld||sim.world,rn=typeof W.rayN==='function'?W.rayN.bind(W):null,segs=[];let p=[...o],dir=[...d],rem=max;
 for(let i=0;i<2;i++){let h=null;if(rn)h=rn(p,dir,rem);else{const t=W.ray(p,dir,rem);if(Number.isFinite(t)&&t<=rem)h={distance:t,normal:null};}
  if(!h){segs.push({p,dir,len:rem});p=[p[0]+dir[0]*rem,p[1]+dir[1]*rem,p[2]+dir[2]*rem];break;}
  segs.push({p,dir,len:h.distance});const at=[p[0]+dir[0]*h.distance,p[1]+dir[1]*h.distance,p[2]+dir[2]*h.distance];rem-=h.distance;
  if(!h.normal||!(rem>.5)){p=at;break;}
  const n=h.normal,dp=dir[0]*n[0]+dir[1]*n[1]+dir[2]*n[2];dir=[dir[0]-2*dp*n[0],dir[1]-2*dp*n[1],dir[2]-2*dp*n[2]];const dl=Math.hypot(dir[0],dir[1],dir[2])||1;dir=[dir[0]/dl,dir[1]/dl,dir[2]/dl];p=[at[0]+dir[0]*.02,at[1]+dir[1]*.02,at[2]+dir[2]*.02];}
 return {segs,end:p};}
function annihFirst(sim,u,plan,w){let best=null,bs=Infinity;for(let i=0;i<plan.segs.length;i++){const sg=plan.segs[i];for(const v of enemies(sim,u)){const q=[v.x-sg.p[0],v.y+1-sg.p[1],v.z-sg.p[2]],t=q[0]*sg.dir[0]+q[1]*sg.dir[1]+q[2]*sg.dir[2];if(t<=0||t>sg.len)continue;
  const off=Math.sqrt(Math.max(0,q[0]*q[0]+q[1]*q[1]+q[2]*q[2]-t*t));const sc=i*1e6+t;if(off<w&&sc<bs){bs=sc;best=v;}}}return best;}
export function duel18(sim,iso,t,C){
 const ret=[iso.x,iso.y,iso.z],retT=[t.x,t.y,t.z];
 const used=new Set();for(const u of sim.units)if(u.isoDuel)used.add(u.isoDuel.slot);
 let slot=0;while(used.has(slot))slot++;
 const ox=ARENA_X+slot*ARENA_STRIDE;
 iso.isoDuel={foe:t.id,until:sim.time+C.kc.duel,ret,slot};t.isoDuel={foe:iso.id,until:sim.time+C.kc.duel,ret:retT,slot};
 status(t,'suppressUntil',C.kc.supp,sim);status(t,'revealedUntil',C.kc.duel,sim);
 [t.x,t.y,t.z]=[ox+4,.1,0];[iso.x,iso.y,iso.z]=[ox-4,.1,0];t.vx=t.vz=t.vy=iso.vx=iso.vz=iso.vy=0;
 fx(sim,iso,'duel',[ox,0,0],C.kc.duel,ARENA_HALF,{duelSlot:slot});/* clients render the arena shell at the cell origin */
 sim.castEvents.push({t:'ac',i:iso.id,ag:'Iso',k:'x',o:[iso.x,iso.y+1,iso.z],d:[1,0,0],p:[ox,0,0],ts:Math.round(sim.time*1000)});}
// KAY/O NULL/cmd: lethal damage downs instead (850 pool bleeds over 15 s; an ally's USE channel revives at 100).
export function downed18(sim,v){if(v.agent!=='KAY/O'||!(v.nullCmdUntil>sim.time)||v.kayoDown)return false;v.kayoDown={until:sim.time+15,prog:0,hp:850};/* wiki NULL/cmd: 15 s bleedout, 850 HP core enemies can destroy */v.alive=false;v.hp=0;return true;}
const C_annih=A18.annih;
// Gekko globule expiry hook: call from effects sweep when an owned basic ends.
export function globuleDrop(u,k){u.ability['re_'+k]=0;/* auto-return after reclaim window handled via effect expiry in simulation sweep */}
