import BotRoutes from '../../vendor/bot-routes.cjs';
import BotBrain from '../../vendor/bot-brain.cjs';
import SpawnBarriers from '../../vendor/spawn-barriers.cjs';
import {blockedNodes,path} from './path.js';
import {hyp2,hyp3} from './hyp.js';
import {diffOf} from './difficulty.js';/* perf3: Math.hypot bit for bit without the builtin's per-call array (variedPath's cached-route check runs per bot per tick) */
// Server-authoritative bot personalities. Every bot gets a deterministic seed (its name, id and the map), its own
// random stream, a role profile and per-bot jittered traits, so bots under identical conditions still move,
// aim, peek, route and use utility differently, while the same bot replays identically (stable tests).
export const PROFILE_ORDER=['entry','anchor','lurker','support'];
// Ranges are [min,max]; each bot draws its own value inside them.
export const PROFILES={
 entry:  {react:[.13,.21],aim:[.012,.024],range:[3,9],  strafe:[.55,.9], crouch:.12,jiggle:.1, hold:0,  flank:0,  head:.55,walk:0,  util:[.15,.6]},
 anchor: {react:[.19,.29],aim:[.006,.014],range:[16,32],strafe:[.15,.35],crouch:.55,jiggle:.6, hold:.7, flank:0,  head:.65,walk:.6, util:[.6,1.6]},
 lurker: {react:[.22,.33],aim:[.01,.02],  range:[9,18], strafe:[.3,.6],  crouch:.3, jiggle:.35,hold:.25,flank:1,  head:.45,walk:.85,util:[1,2.5]},
 support:{react:[.21,.31],aim:[.014,.027],range:[11,20],strafe:[.35,.6], crouch:.25,jiggle:.2, hold:.35,flank:.3, head:.35,walk:.3, util:[.4,1.2]}
};
export function hash(s){let h=2166136261>>>0;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h>>>0;}
export function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const pick=(r,[a,b])=>a+(b-a)*r();
// Lazily attaches u.persona. Profiles rotate per team (seeded by map) so a team always mixes roles.
export function persona(sim,u){
 if(u.persona)return u.persona;
 const seed=hash(u.name+'|'+u.id+'|'+sim.map),r=rng(seed),slot=sim.units.filter(v=>!v.human&&v.team===u.team&&v.persona).length,role=PROFILE_ORDER[(slot+hash(sim.map+'|'+u.team))%PROFILE_ORDER.length],P=PROFILES[role];
 const strafeTypes=['sine','switch','jiggle'],jig=r()<P.jiggle;
 const out={seed,role,r,
  react:pick(r,P.react),aim:pick(r,P.aim),range:[P.range[0]*(.85+r()*.3),P.range[1]*(.85+r()*.3)],
  strafeAmp:pick(r,P.strafe),strafeFreq:1.1+r()*1.8,strafePhase:r()*Math.PI*2,strafe:jig?'jiggle':strafeTypes[Math.floor(r()*2)],
  crouch:r()<P.crouch,crouchRange:8+r()*10,head:P.head,hold:P.hold,flank:r()<P.flank,walk:r()<P.walk,
  repath:.8+r()*.9,accept:.35+r()*.45,jitter:.15+r()*.5,jitterPhase:r()*Math.PI*2,
  aimF:[.7+r()*1.6,2.1+r()*2.4],aimP:[r()*6.283,r()*6.283,r()*6.283,r()*6.283],util:pick(r,P.util),
  // shared human-like traits (vendor/bot-brain.cjs, same as the offline bots): reaction 180-320 ms re-drawn per fight
  // around this bot's own mean, crosshair error that settles, fire rhythm, peeks, trade / fall-back / sound reactions
  brain:BotBrain.personality(hash('brain|'+u.name+'|'+u.id+'|'+sim.map+'|'+botSeed(sim)),role)};
 out.react=out.brain.react;out.head=Math.min(.75,(P.head+out.brain.head)/2);const D=diffOf(sim.diff);out.aim*=D.aim;out.react*=D.react;return u.persona=out;
}
// Match seed for bot decisions: random per room in production (sim.random is Math.random there), 0 under a seeded
// test RNG (or set sim.botSeed) so tests replay exactly. Never drawn from sim.random: that stream belongs to the shots.
export function botSeed(sim){if(sim.botSeed==null)sim.botSeed=sim.random===Math.random?(Math.random()*4294967296)>>>0:0;return sim.botSeed;}
// Per-engagement reaction (seconds) and crosshair error; called when a bot first sees its target.
// ctx (or a boolean: pre-aimed): {pre, off: rad between the view and the enemy, flashed, dist, e0y / e0p: crosshair minus the aim
// point (rad)}. The reaction grows off-angle / after a flash (BotBrain.reaction); the crosshair then follows a human flick
// (BotBrain.aimPlan: min-jerk, overshoot, correction, resting error) that starts when the reaction ends.
export function engage(sim,u,P,ctx){if(typeof ctx!=='object'||!ctx)ctx={pre:!!ctx};u.cp0=Math.hypot(ctx.e0y||0,ctx.e0p||0);/* crosshair placement at first contact (rad), read by the soak harness soak.mjs */const B=P.brain,r=P.r,D=diffOf(sim.diff),lvl=sim.diff||'normal';u.reactNow=BotBrain.reaction(B,r,{...ctx,k:D.react});u.xhE=BotBrain.crosshair(B,r,!!ctx.pre);u.aimPlan=BotBrain.aimPlan(B,r,ctx.e0y||0,ctx.e0p||0,ctx.dist||15,{start:u.reactNow,moving:!!ctx.moving,level:lvl});u.firePat=null;u.fireUntil=0;u.pauseUntil=0;u.crouchFight=r()<(P.crouch?.45+B.crouchSpray*.5:B.crouchSpray*.4);u.stopShoot=r()<BotBrain.discipline(B);return u.reactNow;}
const XH=[0,0];
export function crosshairErr(u,P,t){return u.xhE?BotBrain.crosshairAt(u.xhE,P.brain,t,XH):(XH[0]=XH[1]=0,XH);}
// Trigger discipline: taps far, bursts mid, sprays close, with pauses between; true while the trigger should be held.
export function trigger(sim,u,P,dist,auto,rate,ad){const t=sim.time;if(t<u.fireUntil)return true;if(t<u.pauseUntil)return false;
 const f=BotBrain.firePattern(P.brain,P.r,dist,auto,!!ad);if(ad&&f.adad)ad.mb=1;/* lane-adad: ad = the ADAD state of a disciplined fight -> 2-3 round bursts at mid range (BotBrain.ADAD.mid), the leg after it the other way */u.firePat=f;u.fireUntil=t+Math.max(.04,(f.shots-.5)/Math.max(1,rate||8));u.pauseUntil=u.fireUntil+f.pause;return true;}
// Smoothly varying aim error (radians) that settles while a bot keeps tracking the same engagement.
export function aimError(P,t,engaged){const settle=.35+.65/(1+engaged*1.6),a=P.aimF[0],b=P.aimF[1];return [P.aim*settle*(Math.sin(t*a+P.aimP[0])+.5*Math.sin(t*b+P.aimP[1])),P.aim*.7*settle*(Math.sin(t*a*.83+P.aimP[2])+.5*Math.sin(t*b*1.21+P.aimP[3]))];}
// Lateral input while engaged: sine weave, random direction switches, or jiggle peeks (bursts then pauses).
export function strafe(sim,u,P){
 const t=sim.time;
 if(P.strafe==='sine')return Math.sin(t*P.strafeFreq+P.strafePhase)>0?P.strafeAmp:-P.strafeAmp;
 if(!(t<u.strafeUntil)){
  if(P.strafe==='jiggle'){u.strafeMove=!u.strafeMove;u.strafeDir=u.strafeMove?-(u.strafeDir||1):0;u.strafeUntil=t+(u.strafeMove?.14+P.r()*.18:.25+P.r()*.45);}
  else{u.strafeDir=P.r()<.5?-1:1;u.strafeUntil=t+.35+P.r()*1.1;}
 }
 return (u.strafeDir||0)*(P.strafe==='jiggle'?1:P.strafeAmp);
}
// Lurkers (and some supports) route through a flank waypoint beside the line to their target.
export function flankNode(sim,u,target){
 const W=sim.world,P=u.persona,dx=target.x-u.x,dz=target.z-u.z,len=Math.hypot(dx,dz)||1,side=P.r()<.5?-1:1;let best=-1,score=Infinity;
 const list=W.playable||[];if(!list.length)return -1;
 for(let k=0;k<16;k++){const i=list[Math.floor(P.r()*list.length)],n=W.nav.nodes[i];if(!n)continue;const ox=n[0]-target.x,oz=n[2]-target.z,d=Math.hypot(ox,oz),lateral=(ox*dz-oz*dx)/len*side;if(d<6||d>24||lateral<2)continue;const s=Math.abs(d-14)-lateral*.3;if(s<score){score=s;best=i;}}
 return best;
}

// ---- Route variety and spacing (shared with the offline client through vendor/bot-routes.cjs) ----
// Routes: the A* route is re-routed once per goal through BotRoutes.route (lanes seeded by bot, round and goal, cost
// added where teammates already walk) and followed from that cache until the goal moves more than 6 m, the bot leaves
// it, or the round changes. At most two re-routes per simulation tick; past that a bot keeps the plain route this tick.
export function variedPath(sim,u,start,goal,find,keep,view){
 const W=view||sim.world/* bots-human-2: a bot's own nav view (TDM: without the spawn rooms it cannot enter) */,N=W.nav.nodes,round=sim.round||0,c=u.vroute;
 if(c&&c.round===round&&c.team===u.team&&(c.W||sim.world)===W&&N[c.goal]&&N[goal]&&hyp2(N[c.goal][0]-N[goal][0],N[c.goal][2]-N[goal][2])<6&&Math.abs(N[c.goal][1]-N[goal][1])<2){
  let k=c.path.indexOf(start,c.i);if(k<0){const q=N[start];let bd=2.5;for(let j=c.i;j<Math.min(c.path.length,c.i+14);j++){const n=N[c.path[j]],d=hyp2(n[0]-q[0],n[2]-q[2]);if(d<bd&&Math.abs(n[1]-q[1])<1.2){bd=d;k=j;}}}/* bots-human-2: the route node nearest it, not the first within 2.5 m - that was often one behind a bot walking straight between the nodes (steerPoint), and the route restarted there: a turn back, then forward again at the next repath */
  if(k>=0&&k<c.path.length-1){c.i=k;return c.path.slice(k);}
 }
 const base=find(W,start,goal);if(base.length<4)return base;
 if(sim._vrT!==sim.time){sim._vrT=sim.time;sim._vrN=0;}if(sim._vrN>=2)return keep&&keep.length>1?keep:base;/* over the re-route budget: a bot with a route keeps it this tick (bug 7: flipping between the plain and the varied lane walked it back and forth) */sim._vrN++;
 const bl=blockedNodes(W),inBase=new Set(base),allowed=W.allowed,peers=[];
 for(const v of sim.units)if(v!==u&&v.alive&&v.team===u.team&&v.vroute&&v.vroute.round===round)peers.push({path:v.vroute.path.slice(v.vroute.i)});
 const r=BotRoutes.route(W.nav,base,u.name+'|'+u.id+'|'+sim.map+'|'+round+'|'+goal,peers,i=>(!allowed||allowed.has(i))&&(!bl[i]||inBase.has(i)),null);
 u.vroute={goal,round,team:u.team,path:r,i:0,W};sim.routeStats&&sim.routeStats.push(r);return r.slice();
}
// A fresh route starts at the nav node nearest the bot, which is often one it has just walked past: walking back to it
// and then forward again was the back-and-forth of bug 7 (every repath, 0.8-1.7 s). Leading nodes the bot is already
// past (it stands nearer the next node than that node lies from the one before, same floor) are dropped.
export function routeAhead(N,R,x,y,z){while(R&&R.length>1){const a=N[R[0]],b=N[R[1]];if(!a||!b||Math.abs(b[1]-y)>1.2||Math.hypot(b[0]-x,b[2]-z)>Math.hypot(b[0]-a[0],b[2]-a[2])+.2)break;R.shift();}return R;}
// Spacing: while walking a route, a bot steers away from teammates closer than 1.8 m (soft, deterministic right of way).
const SPACE_OUT=[0,0],SPACE_LIST=[];
export function spaceLook(sim,u){SPACE_LIST.length=0;for(const v of sim.units)if(v!==u&&v.alive&&!v.loading&&v.team===u.team&&Math.abs(v.x-u.x)<1.8&&Math.abs(v.z-u.z)<1.8)SPACE_LIST.push(v);if(!SPACE_LIST.length)return;
 const r=BotRoutes.steer(u,SPACE_LIST,-Math.sin(u.look),-Math.cos(u.look),u.id|0,1.8,SPACE_OUT);u.look=Math.atan2(-r[0],-r[1]);}
// Per-round team strategy (Spike), shared decisions with the offline bots (vendor/bot-brain.cjs): attackers pick a site
// and a plan (default, execute, rush, split, fake, lurk, slow) weighted away from what they just ran; defenders pick a
// setup (standard, stack, retake, aggressive early push). Each bot gets its role: delay, staged positions (a point part of
// the way along its own path to a site, held until a round time), lurker / fake group / rotator / off-angle flags.
export function strategy(sim,team){
 const round=sim.round||0,key=sim.map+'|'+round+'|'+team;sim._strat||(sim._strat={});const S=sim._strat[team];if(S&&S.key===key)return S;
 const sites=Object.keys(sim.world.map.sites),atk=team===sim.atk,seed=BotBrain.hash(botSeed(sim)+'|'+key),log=(sim.stratLog||(sim.stratLog=[[],[]]))[team]||(sim.stratLog[team]=[]);
 const ctx={eco:sim.teamCall&&sim.teamCall[team],last:log.slice(-4)};
 const plan=atk?BotBrain.attackPlan(seed,sites,ctx):BotBrain.defensePlan(seed,sites,ctx);
 const members=sim.units.filter(v=>!v.human&&v.team===team).sort((a,b)=>BotRoutes.hash(a.name+'|'+a.id+'|'+key)-BotRoutes.hash(b.name+'|'+b.id+'|'+key));
 const sp=sim.spike||{},ci=atk?members.findIndex(v=>v.id===sp.carrier):-1,R=BotBrain.roles(plan,members.length,seed^0x9e3779b9,atk,sites,ci),roles=new Map();members.forEach((v,k)=>roles.set(v.id,R[k]));
 log.push({type:plan.type,site:plan.site||plan.stack});if(log.length>8)log.shift();
 return sim._strat[team]={key,plan,roles,members};
}
// Seconds a bot's staged hold ends off the plan's time: negative = leaves early (impatient), positive = lingers. x: one draw in [0, 1).
export const INITIATIVE=4;
export function initiativeSkew(Pb,x){const bias=((Pb.patience||.5)-(Pb.aggression||.5))*3.2,s=bias+(x-.5)*3;return Math.max(-INITIATIVE,Math.min(INITIATIVE,s));}
export function plan(sim,u){
 const round=sim.round||0;if(u.plan&&u.plan.round===round&&u.plan.team===u.team)return u.plan;
 const key=sim.map+'|'+round+'|'+u.team,rand=BotRoutes.rng(BotRoutes.hash(u.name+'|'+u.id+'|'+key+'|'+botSeed(sim))),atk=u.team===sim.atk,S=strategy(sim,u.team);
 const role=S.roles.get(u.id)||{site:atk?(sim.spike||{}).site:Object.keys(sim.world.map.sites)[0],stages:[],delay:0};
 const out={round,team:u.team,rand,role,strat:S.plan.type,lurk:!!role.lurk,site:role.site,stages:role.stages.map(g=>({...g,node:-1})),spot:-1,spotSite:null,post:-1,post0:null,delay:role.delay||0,walk:!!role.walk};
 // Own lane (bots-human-4, BotBrain.laneChoice): inside the team plan one bot may take its own lane - an attacker on a default /
 // slow plan weighs the plan's site against the others by temperament, a defender with a mate on its site holds forward or plays
 // mid for a while and falls back at its own commit time (the stage's until). Own stream per bot and round; every site keeps its anchors.
 if(!role.lurk&&!role.fakeGroup&&!role.aggro&&!role.retake&&sim.laneChoice!==false){const sp0=sim.spike||{},Pb=persona(sim,u).brain,Rl=BotBrain.rng(BotBrain.hash('lane|'+u.name+'|'+u.id+'|'+key+'|'+botSeed(sim))),sites=Object.keys(sim.world.map.sites);
  const mates=[...S.roles.values()],fwd=S.laneOff||(S.laneOff=new Set()),anchors=atk?0:role.rotator?9:mates.filter(r=>r.site===role.site&&!(r.stages&&r.stages.length)&&!r.rotator&&!r.aggro&&!r.retake&&!fwd.has(r)).length;
  const use=S.laneUse||(S.laneUse={swaps:0,mids:0,fwd:{},load:null});if(!use.load){use.load={};for(const r of S.roles.values())if(r.stages&&r.stages[0]&&!r.lurk&&!r.fakeGroup)use.load[r.stages[0].site]=(use.load[r.stages[0].site]||0)+1;}const ld=Object.assign({},use.load),s0=out.stages[0]&&out.stages[0].site;if(s0&&ld[s0])ld[s0]--;const ch=BotBrain.laneChoice(Pb,Rl,{atk,type:S.plan.type,site:role.site,stage:out.stages[0]?out.stages[0].site:null,planSite:S.plan.site,sites,load:ld,anchors,carrier:atk&&sp0.carrier===u.id,swaps:use.swaps,mids:use.mids,fwds:use.fwd[role.site]||0});
  if(ch&&ch.kind==='site'){/* the lane is a peel after the team's opening setup, not a change of it: the plan's staged bodies and their walk
     out stay exactly as planned (bots-spread: moving a staging body re-times the corridor and puts >= 4 within 6 m on spread plans),
     and once the role's last hold ends this bot crosses to its own site and holds there (until = that hold + ch.peel) */
   use.swaps++;use.load[s0]--;use.load[ch.site]=(use.load[ch.site]||0)+1;const g=out.stages[out.stages.length-1]||{frac:.5,until:30},until=Math.min(97,(g.until<900?g.until:30)+(ch.peel||8));
   out.stages.push({site:ch.site,frac:g.frac,until,node:-1});out.lane={kind:'site',site:ch.site,from:s0,why:ch.why,until};}
  else if(ch&&ch.stage){if(ch.kind==='mid')use.mids++;else use.fwd[role.site]=(use.fwd[role.site]||0)+1;out.stages=[{...ch.stage,node:-1}];fwd.add(role);out.lane={kind:ch.kind,site:ch.stage.site,until:ch.stage.until,why:ch.why};}}
 // Own initiative (bots-human-3): the team plan says "hold this spot until t", but players do not all leave on the same beat -
 // an impatient one (aggression over patience) goes early, a patient one lingers, each a few seconds off the call. Own stream
 // per bot and round (the plan / role / spot streams are untouched), clamped to +-INITIATIVE s, applied to staged holds only
 // (not a lurker's or a faker's, which are tied to the rotation time, nor a retake's open-ended hold).
 if(!role.lurk&&!role.fakeGroup&&out.stages.length){const Pb=persona(sim,u).brain,Ri=BotBrain.rng(BotBrain.hash('init|'+u.name+'|'+u.id+'|'+key+'|'+botSeed(sim))),sk=initiativeSkew(Pb,Ri());for(const g of out.stages)if(g.until<900)g.until=Math.max(3,g.until+sk);out.initiative=sk;}
 if(role.lurk){out.lurkSite=role.stages[0].site;out.lurkUntil=100-role.stages[0].until;}
 return u.plan=out;
}
// Round time (seconds since the buy phase ended) for stage timings.
export const roundTime=sim=>100-(sim.remaining??100);
// The node part of the way along a bot's own path from its spawn to a site (frac 1 = the site): a reachable "default"
// position, a fake / lurk spot, an aggressive defender's push spot (from 'atk': from the site toward the attackers).
export function stageNode(sim,u,g,find){
 if(g.node>=0)return g.node;const W=sim.world,N=W.nav.nodes;if(g.site==='mid'&&g.avoid&&g.alt){const m=sitePoint(sim,'mid'),c=W.map.sites[g.avoid];if(m&&c&&Math.hypot(m[0]-c[0],m[2]-c[2])<20)g.site=g.alt;}/* the middle is the plan's own site (Haven / Lotus B): map control goes the other way */
 const site=sitePoint(sim,g.site);if(!site)return g.node=-2;
 // the path starts from the team's own spawn (not wherever the bot stands), so an entry, its trade partner and an execute
 // line share one path and `back` spaces them along it exactly (bots-spread-1)
 const atk=u.team===sim.atk,base=g.from==='atk'?W.map.attacker:g.from==='def'?W.map.defender:atk?W.map.attacker:W.map.defender,a=base?W.near(base[0],base[2],base[1]):W.near(u.x,u.z,u.y),b=W.near(site[0],site[2],site[1]);
 const p=g.from==='atk'?find(W,b,a):find(W,a,b);if(!p||p.length<2)return g.node=-2;
 let L=0;for(let k=1;k<p.length;k++)L+=Math.hypot(N[p[k]][0]-N[p[k-1]][0],N[p[k]][2]-N[p[k-1]][2]);
 const back=g.back||0,want=g.from==='atk'?Math.min(L,L*g.frac+back):Math.max(0,L*g.frac-back);let d=0,k=1;for(;k<p.length;k++){d+=Math.hypot(N[p[k]][0]-N[p[k-1]][0],N[p[k]][2]-N[p[k-1]][2]);if(d>=want)break;}
 let i=p[Math.min(k,p.length-1)];
 // Stage spots: on 3-site maps (Haven / Lotus) the B and C paths share a spawn corridor, so keep teammates at least
 // 7 m apart (6 m clump radius + margin), sliding along the bot's own path when the planned fraction stacks them.
 // 2-site maps keep the original small node spread.
 const taken=[];for(const v of sim.units){if(v===u||v.team!==u.team||!v.plan||v.plan.round!==u.plan.round)continue;for(const h of v.plan.stages||[])if(h.node>=0)taken.push(N[h.node]);}
 if(Object.keys(W.map.sites).length>=3){
  const far=j=>{const o=N[j];return !taken.length||taken.every(t=>Math.hypot(o[0]-t[0],o[2]-t[2])>=7);};
  if(!far(i)){let bi=i,bo=Infinity;const k0=Math.min(k,p.length-1);for(let j=0;j<p.length;j++){if(!far(p[j])||(W.allowed&&!W.allowed.has(p[j])))continue;const o=Math.abs(j-k0);if(o<bo){bo=o;bi=p[j];}}i=bi;}
  const q=BotRoutes.spot(W.nav,N[i],taken,u.plan.rand,{rMin:0,rMax:2,gap:7,ok:j=>!W.allowed||W.allowed.has(j)});if(q>=0&&far(q))i=q;
 }else{const q=BotRoutes.spot(W.nav,N[i],taken,u.plan.rand,{rMin:0,rMax:2,gap:2.5,ok:j=>!W.allowed||W.allowed.has(j)});if(q>=0)i=q;}
 return g.node=i;
}
// A stage's target point: a site, or 'mid' = the map's middle (BotBrain.midPoint, snapped to a playable nav node; cached).
export function sitePoint(sim,name){const W=sim.world,M=W.map;if(name!=='mid')return M.sites[name];if(W._botMid)return W._botMid;
 const p=BotBrain.midPoint(M.sites,M.attacker,M.defender),N=W.nav.nodes;let best=-1,bd=Infinity;for(const i of W.playable||[]){const n=N[i];if(W.allowed&&!W.allowed.has(i))continue;const v=Math.hypot(n[0]-p[0],n[2]-p[2])+Math.abs(n[1]-p[1])*3;if(v<bd){bd=v;best=i;}}
 return W._botMid=best>=0?[N[best][0],N[best][1],N[best][2]]:p;}
export function spotNear(sim,u,center,field,o){
 const W=sim.world,bl=blockedNodes(W),taken=[];for(const v of sim.units)if(v!==u&&v.team===u.team&&v.plan&&v.plan.round===u.plan.round&&v.plan[field]>=0)taken.push(W.nav.nodes[v.plan[field]]);
 const also=o&&o.also;return BotRoutes.spot(W.nav,center,taken,u.plan.rand,Object.assign({},o,{ok:i=>(!W.allowed||W.allowed.has(i))&&!bl[i]&&(!also||also(i))})); // o.also: an extra node filter (post-plant: sight of the Spike)
}

// ---- Buy phase: bots mill around spawn, then line up at the spawn barrier (shared logic vendor/bot-brain.cjs buy*,
// the offline bots run the same in work/bot_variety_runtime.js xbbTick). After the instant buy (autoBuy, unchanged) a
// bot stands a moment (the buy menu), walks a few short legs around its spawn with pauses and look-arounds, then walks to
// a spot 0.55-0.95 m inside the spawn wall (vendor/spawn-barriers.cjs: Valorant's barrier panels in the spawn's real
// exits) its planned route (round strategy: stage / site) crosses, staggered 0.9 m+ from its teammates' spots, faces out
// along that route and peeks a little along the wall until it drops. It walks only on the spawn's own nav region (never
// across a wall, 0.5 m+ from every wall); the walls are solid for it like for everyone (spike.js world.blocked) and a
// move that would end within BUY_IN of one goes back (buyClamp), so it never touches or crosses them. sim.buyMill=false
// turns it off (bots then stand at their spawn spot as before).
const BUY_IN=.42;
export function buyWalls(sim,team){const W=sim.world,side=team===sim.atk?'atk':'def';return SpawnBarriers.pieces(W.map.key).filter(p=>p.side===side);}
// The buy-phase walk graph: the nav links without the rope links (world.ropeLinks, Split's ascenders). A buy-phase bot only
// walks (buyMill drives the motor without use / climb), so a route or an area over a rope would leave it stranded below a
// ledge (Split defenders dropped into the Vent room on their way to Mid Vent and stood there the whole buy phase). Page: xbbAdj.
function buyAdj(W){const L=W.ropeLinks;if(!L||!L.size)return W.nav.adj;if(W._buyAdj&&W._buyAdj.src===W.nav.adj)return W._buyAdj.adj;const adj=W.nav.adj.map((l,a)=>l.filter(b=>!L.has(a+'>'+b)));W._buyAdj={src:W.nav.adj,adj};return adj;}
// the world on that graph (same nodes, allowed set and blocked-node costs; its own A* state): buyInit plans the bot's route
// out to its first goal on it, so the exit it lines up at is one it can walk to (= page xbbInit nmPath(..., C.ropeLinks)).
function buyWalkW(W){if(!W.ropeLinks||!W.ropeLinks.size)return W;if(W._buyW&&W._buyW.nav.adj===buyAdj(W))return W._buyW;const nav=Object.create(W.nav);nav.adj=buyAdj(W);return W._buyW={...W,nav};}
function buyTeam(sim,team){
 const W=sim.world,M=W.map,atk=team===sim.atk,key=sim.map+'|'+(sim.round||0)+'|'+team+'|'+(atk?1:0),T=(sim._buyT||(sim._buyT={}));
 if(T[team]&&T[team].key===key)return T[team];
 const anchor=atk?M.attacker:M.defender,walls=buyWalls(sim,team),N=W.nav.nodes,start=W.near(anchor[0],anchor[2],anchor[1]);
 const adj=buyAdj(W),area=BotBrain.buyArea(N,adj,start,walls,i=>!W.allowed||W.allowed.has(i));
 return T[team]={key,walls,area,adj,spots:[],bl:blockedNodes(W)};
}
const BUY_RING=[[.15,0],[-.15,0],[0,.15],[0,-.15]];
function buyOk(W,A,y0){return (x,z)=>{const nr=BotBrain.buyNear(A.walls,x,z);if(nr&&(nr.d<BUY_IN+.05||!nr.inside&&nr.d<1.5))return null;const i=W.near(x,z,y0);if(i<0||!A.area.f[i])return null;const n=W.nav.nodes[i];if(Math.hypot(n[0]-x,n[2]-z)>.9||Math.abs(n[1]-y0)>2.5)return null;
 const y=W.ground(x,z,n[1]+.3);if(!(Math.abs(y-n[1])<.45)||W.blocked(x,z,.5,y,1.8))return null;for(const o of BUY_RING)if(W.blocked(x+o[0],z+o[1],.4,y,1.8))return null;/* = page xbbOk: no step lip within the arrival slack */if(W.leash&&!W.leash(x,z,y,n[0],n[2]))return null;
 for(let k=1;k<4;k++){const t=k/4;if(W.blocked(n[0]+(x-n[0])*t,n[2]+(z-n[2])*t,.4,y,1.8))return null;}return [y,i];};}
function buyInit(sim,u){
 const W=sim.world,N=W.nav.nodes,A=buyTeam(sim,u.team),key=A.key;if(u.buyMill&&u.buyMill.key===key)return u.buyMill;
 const rand=BotBrain.rng(BotBrain.hash('buy|'+u.name+'|'+u.id+'|'+key+'|'+botSeed(sim))),start=W.near(u.x,u.z,u.y),out={key,st:BotBrain.buyNew(persona(sim,u).brain,rand),spot:null,face:[0,u.team===sim.atk?-1:1],route:[],rg:null,stuck:0,last:[u.x,u.z],off:!A.area.f[start]||!A.walls.length};
 if(!out.off){
  // the bot's first round goal: the strategy's first staged position (its site) or its site; the full-map route there
  const L=plan(sim,u),atk=u.team===sim.atk,g=L.role&&L.role.stages&&L.role.stages[0]?L.role.stages[0].site:atk?(sim.spike||{}).site:L.site,/* the team plan's stage, not the bot's own lane (bots-human-4): the line-up exit is the team's */site=(g==='mid'?sitePoint(sim,'mid'):W.map.sites[g])||W.map.sites[Object.keys(W.map.sites)[0]];/* a mid player lines up at the exit toward mid */
  const path=site?sim.findPath(buyWalkW(W),start,W.near(site[0],site[2],site[1])):null;let ex=site?BotBrain.buyExit(N,path,A.walls):null;/* walked: no rope on the way out (buyAdj) */
  /* its goal inside its own area (a defender's own site): it walks there and holds instead of lining up */
  const h=!ex&&BotBrain.buyHold(N,path,A.area,A.walls,A.spots,(x,z,y)=>buyOk(W,A,y)(x,z),i=>!!A.bl[i]);if(h){out.spot=h.p;out.node=h.node;out.hold=true;A.spots.push(h.p);out.face=h.face;return u.buyMill=out;}
  if(!ex){/* no route out through a wall: the wall nearest the bot */const nr=BotBrain.buyNear(A.walls,u.x,u.z),w=nr.w;ex={x:w.ax+w.tx*nr.t,y:w.y0!=null?w.y0+.4:u.y,z:w.az+w.tz*nr.t,dx:-w.nx,dz:-w.nz,w};/* the wall's floor, not the bot's (a far wall can sit on another level) */}
  const sp=BotBrain.buySpot(ex,A.walls,A.spots,rand,buyOk(W,A,ex.y));
  if(sp){out.spot=sp.p;out.node=sp.node;A.spots.push(sp.p);out.face=[ex.dx,ex.dz];}
 }
 return u.buyMill=out;
}
// One buy-phase tick for bot u -> movement {x, z, walk} (a world-space unit vector or zero; the caller runs the motor).
const BUY_V=[0,0];
export function buyMill(sim,u,dt){
 if(sim.buyMill===false)return null;const W=sim.world,M=W.map;if(!M||!M.attacker||!M.defender||!W.nav)return null;
 const B=buyInit(sim,u);if(B.off){u.input={};u.inputAt=sim.time;return null;}
 const A=buyTeam(sim,u.team),N=W.nav.nodes,mates=sim.units.filter(v=>v!==u&&v.alive&&v.team===u.team);
 const c={dt,left:sim.buy,pos:[u.x,u.z],spot:B.spot,face:B.face,
  wander:()=>{const av=mates.map(v=>[v.x,v.z]);for(const v of mates){const g=v.buyMill&&v.buyMill.st.goal;if(g)av.push([g[0],g[2]]);}const i=BotBrain.buyWander(N,A.area,[u.x,u.z],B.st.rand,av,A.walls,j=>!A.bl[j]);return i>=0?N[i]:null;},
  free:(x,z)=>!!buyOk(W,A,u.y)(x,z)&&mates.every(v=>{const m=v.buyMill,q=m&&m.spot,g=m&&m.st.goal;return Math.hypot(v.x-x,v.z-z)>1.05&&!(q&&Math.hypot(q[0]-x,q[2]-z)<1.05)&&!(g&&Math.hypot(g[0]-x,g[2]-z)<1.05);})};/* a peek never steps toward where a teammate stands, will stand or is peeking */
 const d=BotBrain.buyTick(B.st,c);u.inputAt=sim.time;
 if(d.face){const B0=persona(sim,u).brain,Bf=B0._face||(B0._face=Object.assign({},B0,{turn:(B0.turn||10)*.6}));/* a calm look-around at 60 % of its turn rate; the full step dt (not dt*.6) keeps the yaw velocity in u.turnSt continuous between facing and walking, so the hand's acceleration limit holds across the switch (bots-tune-3: soak flagged 200 vs 177 rad/s^2) */u.look=BotBrain.turnStep(Bf,u.look||0,Math.atan2(-d.face[0],-d.face[1]),dt,u.turnSt||(u.turnSt={v:0})).yaw;}
 if(!d.goal){B.rg=null;B.route.length=0;B.stuck=0;u.input={};return {x:0,z:0,walk:false};}
 const g=d.goal;if(B.rg!==g){B.rg=g;const a=W.near(u.x,u.z,u.y),b=W.near(g[0],g[2],g[1]);const occ=[];for(const v of mates){occ.push([v.x,v.z]);if(v.buyMill&&v.buyMill.spot)occ.push([v.buyMill.spot[0],v.buyMill.spot[2]]);}/* walk around teammates and their spots, not through them */B.route=BotBrain.buyRoute(N,A.adj,A.area,a,b,i=>(A.bl[i]?8:0)+(B.bad&&B.bad.has(i)?6:0)+(occ.some(o=>Math.abs(o[0]-N[i][0])<1.1&&Math.abs(o[1]-N[i][2])<1.1)?5:0));B.stuck=0;B.last=[u.x,u.z];}
 // no progress for 0.6 s (a prop corner the motor cannot slide past): re-route around the next node (it costs 6 m
 // more from now on) after a short sidestep in the free direction nearest the goal's; a wander leg that keeps failing ends
 if(Math.hypot(u.x-B.last[0],u.z-B.last[1])>.25){B.last=[u.x,u.z];B.stuck=0;}else if((B.stuck+=dt)>.6){B.stuck=0;if(B.route.length)(B.bad||(B.bad=new Set())).add(B.route[0]);B.rg=null;B.fails=(B.fails||0)+1;if(B.st.mode==='mill'&&B.fails>1)B.st.legT=99;
  const gx=g[0]-u.x,gz=g[2]-u.z,gl=Math.hypot(gx,gz)||1;let best=null,bd=-2;for(let k=0;k<16;k++){const a=k*Math.PI/8,ex=Math.sin(a),ez=Math.cos(a);if(W.blocked(u.x+ex*.3,u.z+ez*.3,.4,u.y,1.8)||buyTooClose(A.walls,u.x+ex*.3,u.z+ez*.3))continue;const dot=(ex*gx+ez*gz)/gl;if(dot>bd){bd=dot;best=[ex,ez];}}
  if(best)B.esc={v:best,until:sim.time+.3};
  // the way to its barrier spot is shut (a one-wide corridor of teammates): it takes the nearest free spot from here instead
  if(B.st.mode==='go'&&B.fails>=2&&B.spot&&!B.hold){const k=A.spots.indexOf(B.spot),rest=A.spots.filter(p=>p!==B.spot),nr=BotBrain.buyNear(A.walls,u.x,u.z),sp=nr&&BotBrain.buySpot({x:nr.w.ax+nr.w.tx*nr.t,z:nr.w.az+nr.w.tz*nr.t,w:nr.w},A.walls,rest,B.st.rand,buyOk(W,A,u.y));if(sp&&Math.hypot(sp.p[0]-u.x,sp.p[2]-u.z)<Math.hypot(B.spot[0]-u.x,B.spot[2]-u.z)){if(k>=0)A.spots[k]=sp.p;B.spot=sp.p;B.node=sp.node;B.fails=0;}}}
 if(B.esc&&sim.time<B.esc.until){u.input={forward:1,walk:false};return {x:B.esc.v[0],z:B.esc.v[1],walk:false};}
 const t=BotBrain.buyNext(N,B.route,u.x,u.z,g[0],g[2],BUY_V),l0=Math.hypot(t[0]-u.x,t[1]-u.z)||1,v=BotBrain.buySep(u.x,u.z,mates.map(m=>[m.x,m.z]),(t[0]-u.x)/l0,(t[1]-u.z)/l0,BUY_V),dx=v[0],dz=v[1],l=Math.hypot(dx,dz)||1;
 if(!d.face)u.look=BotBrain.turnStep(persona(sim,u).brain,u.look||0,Math.atan2(-dx,-dz),dt,u.turnSt||(u.turnSt={v:0})).yaw;/* + the hand's acceleration limit (bots-tune-1) */
 u.input={forward:1,walk:!!d.walk};return {x:dx/l,z:dz/l,walk:!!d.walk};
}
// After the motor: a bot never ends within BUY_IN m of (or past) a spawn wall: such a move goes back.
function buyTooClose(walls,x,z){const nr=BotBrain.buyNear(walls,x,z);return !!nr&&(nr.d<BUY_IN||!nr.inside&&nr.d<1.5);}
export function buyClamp(sim,u,old){
 if(!u.buyMill||u.buyMill.off)return;const A=buyTeam(sim,u.team);if(!buyTooClose(A.walls,u.x,u.z))return;[u.x,u.y,u.z]=old;u.vx=u.vz=0;
}
// Round start: the round's own bot logic takes over from wherever the bot stands.
export function buyEnd(sim){for(const u of sim.units){if(u.human||!u.buyMill)continue;u.buyMill=null;u.input={};}}
// ---- Perception (bots-perception-2, vendor/bot-brain.cjs SENSE) ----
// Once per simulation time: what every bot hears. A gunshot (map-wide; Ghost / Spectre / Phantom within 40 m), an ability
// cast within 30 m, running footsteps within 30 m (Simulation.loud: walking / crouching are silent), anyone within 2 m. A
// heard enemy goes into the bot's memory (u.mem) at a spot off by up to 8 % of the range (BotBrain.earSpot); contacts of
// dead enemies are dropped. Sight is noted by Simulation.bot itself.
const HEARD_CAST=new WeakSet();
const ear=(a,b,t,k)=>BotBrain.hash(a+'|'+b+'|'+Math.round(t*10)+'|'+k)/4294967296;
export function hearTick(sim){if(sim._hearT===sim.time)return;sim._hearT=sim.time;const U=sim.units,now=sim.time;
 for(const e of sim.castEvents||[])if(e&&typeof e==='object'&&e.t==='ac'&&!HEARD_CAST.has(e)){HEARD_CAST.add(e);const c=U.find(v=>v.id===e.i);if(c)c.castAt=now;}
 for(const m of U){if(m.human||!m.alive||m.loading)continue;const mem=m.mem||(m.mem=BotBrain.memNew());
  for(const id in mem.c){const v=U.find(w=>String(w.id)===id);if(!v||!v.alive)delete mem.c[id];}
  for(const e of U){if(e===m||!e.alive||e.loading||(sim.mode!=='dm'&&e.team===m.team))continue;const d=Math.hypot(e.x-m.x,e.z-m.z,e.y-m.y);let k=null;
   if(e.shotAt>now-.12&&BotBrain.audible('shot',d,e.weapon))k='shot';else if(e.castAt>now-.12&&BotBrain.audible('cast',d))k='cast';else if(BotBrain.audible('near',d))k='near';else if(BotBrain.audible('step',d)&&typeof sim.loud==='function'&&sim.loud(e))k='step';
   if(!k)continue;const p=BotBrain.earSpot(e.x,e.z,m.x,m.z,ear(m.id,e.id,now,1),ear(m.id,e.id,now,2));const c=BotBrain.memNote(mem,e.id,p[0],e.y,p[1],now,'heard');if(c.kind==='heard')c.how=k;}}}
// After a bot's tick (not in a fight): its view turns at its own turn rate (BotBrain.turnStep: no snap onto a path heading,
// no instant 180) toward the freshest contact it heard or last saw within BotBrain.SENSE.glance s (the crosshair waits on that
// spot at head height: a re-peek there is pre-aimed), else along its way. The movement keeps its world direction:
// forward / side are re-expressed in the new view.
// Off-fight crosshair placement on the next corner (BotBrain.cornerPick, bots-tune-2): 13 eye-height rays over +-72 deg
// around the walking heading, re-picked every 0.25 s while the bot moves (held 0.25 s so the view does not flicker).
const CR_ANG=[],CR_DEP=[];
// Pre-aim while moving / holding (bug lane 2026-11-03, user: "the bots aren't preaiming"; BotBrain.routeCorner, = offline
// xhpRoute): a walking bot first checks where its own route ahead leaves its sight (the corner it is about to clear, at
// head height), else the generic corner pick; a bot standing still (a held spot, no contact) holds the best corner
// toward the enemy's side of the map (their spawn: what every player knows, not where they are), re-checked every
// HOLD_RE s, when that corner lies inside its current view (no sweep round). Was: only a heard / remembered spot was pre-aimed; standing bots kept whatever heading they stopped on
// (median 24 deg off at first sight). A held corner carries a seeded placement error (BotBrain.preAimErr x 0.4).
const HOLD_ANG=[],HOLD_DEP=[],HOLD_RE=2.2;
// Bug 8 (user 2026-11-06: "bad crosshair placement when bots hold angles"): the hold looked only toward the enemy spawn
// and only inside the bot's current view, so a bot that stopped facing a wall kept facing it. Now (= offline xhpCalc /
// xhpYaw, shared BotBrain.holdCorners / holdNext): once per spot it works out where an enemy first shows on each way in
// (its spawn, each site, mid, the planted Spike: the nav route from the spot, walked until it leaves the bot's sight) and
// settles the crosshair on the best of those corners at head height (BotBrain.AIM_H.head less the bot's own idle drop),
// turning at its own turn rate, now and then checking its second angle for a dwell. Nothing found -> the old pick (the
// opening toward the enemy spawn inside its view). sim.holdTurn === false keeps that old in-view pick only (view-cone tests).
function holdSrcs(sim,u,s){const W=sim.world,M=W.map,N=W.nav.nodes,sp=sim.spike,atk=u.team===sim.atk?1:0,H=BotBrain.HOLD.w,out=[],L=[[atk?M.defender:M.attacker,H.spawn[atk]]];
 for(const n in M.sites)L.push([M.sites[n],H.site[atk]]);const m=sitePoint(sim,'mid');if(m)L.push([m,H.mid[atk]]);if(sp&&sp.st==='plant')L.push([[sp.x,sp.y,sp.z],H.spike[atk]]);
 for(const [q,w] of L){const e=W.near(q[0],q[2],q[1]);if(!(e>=0)||e===s)continue;let R=null;try{R=path(W,s,e);}catch(err){R=null;}if(!R||R.length<2||R[R.length-1]!==e)continue;const pts=[];for(let i=1;i<R.length;i++)pts.push(N[R[i]]);out.push({pts,w});}
 return out;}
function holdLook(sim,u){const W=sim.world,M=W.map;u.lookP=null;if(!sim.objectiveRoutes||!M||!M.attacker||!M.defender)return null;
 const P=persona(sim,u),sp=sim.spike,key=(sim.round||0)+'|'+(sp&&sp.st==='plant'?'p':'');let H=u.hold;
 if(!H||H.key!==key||Math.hypot(H.x-u.x,H.z-u.z)>1){H=u.hold={key,x:u.x,z:u.z,A:[],k:0,next:0,y:null};
  if(sim.holdTurn!==false&&W.nav&&typeof W.near==='function'){const s=W.near(u.x,u.z,u.y);if(s>=0){const V=eyeVis(W,u);H.A=BotBrain.holdCorners(holdSrcs(sim,u,s),q=>V(q),u.x,u.y,u.z);}}
  if(!H.A.length)H.y=oldHold(sim,u,P);}
 if(!H.A.length)return H.y;
 if(sim.time>=H.next){const n=BotBrain.holdNext(H.A,P.r);H.k=n.k;H.next=sim.time+n.dwell;H.e=BotBrain.preAimErr(P.brain,P.r);/* an average player's placement, not a pixel (~4 deg sd), drawn per settle */}
 const a=H.A[Math.min(H.k,H.A.length-1)],d=Math.hypot(a.x-u.x,a.z-u.z)||1,B=P.brain;
 u.lookP=Math.atan2(a.y-BotBrain.PRE.head+BotBrain.AIM_H.head-(u.y+1.6-(u.ch||0)),d)+BotBrain.idlePitch(B)-Math.atan2(BotBrain.AIM_H.head-1.6,15);/* head height on that corner, less the bot's own idle drop */
 return Math.atan2(u.x-a.x,u.z-a.z)+H.e;}
function oldHold(sim,u,P){const W=sim.world,M=W.map,sp=u.team===sim.atk?M.defender:M.attacker,h=Math.atan2(u.x-sp[0],u.z-sp[2]);if(!Number.isFinite(h)||!W.ray)return null;
 HOLD_ANG.length=HOLD_DEP.length=0;const o=[u.x,u.y+1.5-(u.ch||0),u.z];for(let i=-8;i<=8;i++){const a=h+i*.2;HOLD_ANG.push(a);const d=W.ray(o,[-Math.sin(a),0,-Math.cos(a)],40);HOLD_DEP.push(Number.isFinite(d)?d:40);}
 const y0=BotBrain.cornerPick(HOLD_ANG,HOLD_DEP,h),y1=y0==null?null:y0+BotBrain.preAimErr(P.brain,P.r)*.4;/* lane-adad: inside the bot's own view only */return y1!=null&&Math.abs(BotBrain.wrapA(y1-(u.look||0)))<=BotBrain.SENSE.fov/2?y1:null;}
function routeLook(sim,u){const W=sim.world,R=u.route,N=W.nav&&W.nav.nodes;if(!R||!R.length||!N)return null;const pts=[[u.x,u.y,u.z]];
 for(let i=0;i<R.length&&pts.length<12;i++){const n=N[R[i]];if(n)pts.push(n);}
 const c=BotBrain.routeCorner(pts,eyeVis(W,u));if(!c)return null;u.routePt=c;u.routeP=Math.atan2(c[1]-BotBrain.PRE.head+BotBrain.AIM_H.head-(u.y+1.6-(u.ch||0)),Math.hypot(c[0]-u.x,c[2]-u.z)||1)+BotBrain.idlePitch(persona(sim,u).brain)-Math.atan2(BotBrain.AIM_H.head-1.6,15);/* bug 8: head height on that corner (ramps, stairs), not level */return Math.atan2(u.x-c[0],u.z-c[2]);}
export function cornerLook(sim,u,heading,turned){const W=sim.world;if(!W||!W.ray||!Number.isFinite(heading))return null;const mv=Math.hypot(u.vx||0,u.vz||0)>.8||u.input&&(u.input.forward||u.input.side);u.lookP=null;if(!mv){u.corner=null;return turned?null:holdLook(sim,u);}/* turned: this tick's think aimed the bot itself (an ult / ability / corpse / held sound): the hold does not turn it away */u.hold=null;
 // bots-human-2: the corner it checks is a spot in the world, kept CORNER.hold s while it lies within 1.3 rad of its way (the
 // yaw follows that spot as the bot walks, not a fixed yaw); a re-pick within CORNER.same rad of it keeps it (BotBrain.VIEW.corner).
 const C0=u.corner;if(C0&&C0.pt&&sim.time<C0.t+CORNER.hold){const y=Math.atan2(u.x-C0.pt[0],u.z-C0.pt[2]);if(Math.abs(BotBrain.wrapA(y-heading))<1.3&&hyp2(C0.pt[0]-u.x,C0.pt[2]-u.z)>1.2){u.lookP=C0.pt.length>2&&C0.p!=null?C0.p:null;return y;}}
 {const r=routeLook(sim,u);if(r!=null&&Math.abs(BotBrain.wrapA(r-heading))<1.3)return keepCorner(sim,u,heading,r,u.routePt,u.routeP);}
 CR_ANG.length=CR_DEP.length=0;const o=[u.x,u.y+1.5-(u.ch||0),u.z];for(let i=-6;i<=6;i++){const a=heading+i*.21;CR_ANG.push(a);const d=W.ray(o,[-Math.sin(a),0,-Math.cos(a)],40);CR_DEP.push(Number.isFinite(d)?d:40);}
 const y=BotBrain.cornerPick(CR_ANG,CR_DEP,heading);if(y==null){u.corner=null;return null;}let dd=40,bo=9;for(let i=0;i<CR_ANG.length;i++){const e=Math.abs(BotBrain.wrapA(CR_ANG[i]-y));if(e<bo){bo=e;dd=CR_DEP[i];}}dd=Math.max(2,Math.min(dd,15));return keepCorner(sim,u,heading,y,[u.x-Math.sin(y)*dd,u.y+1.5,u.z-Math.cos(y)*dd],null);}
const CORNER=BotBrain.VIEW.corner;
// a new corner pick (yaw y, its spot pt, pitch p): within CORNER.same of the corner it holds -> that one stays, its clock restarts
function keepCorner(sim,u,heading,y,pt,p){const C0=u.corner;if(C0&&C0.pt&&Math.abs(BotBrain.wrapA(Math.atan2(u.x-C0.pt[0],u.z-C0.pt[2])-y))<CORNER.same&&hyp2(C0.pt[0]-u.x,C0.pt[2]-u.z)>1.2){C0.t=sim.time;C0.h=heading;u.lookP=C0.p??null;return Math.atan2(u.x-C0.pt[0],u.z-C0.pt[2]);}u.corner={t:sim.time,h:heading,y,pt,p};u.lookP=p??null;return y;}
// Pre-aim a heard / remembered spot's corner (bug lane 2026-11-03, = offline xpaCorner, lane-preaim): the enemy comes into
// view where its way to the bot leaves cover, not at the raw spot of a sound behind a wall. The nav route from the bot to
// the spot, walked back from the spot: the first point in the bot's eye line (BotBrain.pathCorner); none fits -> the raw
// spot. A seeded placement error per corner (BotBrain.preAimErr). Recomputed only when the bot's or the spot's nav node
// changes (path() is cached).
function eyeVis(W,u){const eye=[u.x,u.y+1.6-(u.ch||0),u.z];return q=>{const dx=q[0]-eye[0],dy=q[1]+1.5-eye[1],dz=q[2]-eye[2],l=Math.hypot(dx,dy,dz);if(l<.3)return true;const d=W.ray(eye,[dx/l,dy/l,dz/l],l);return !Number.isFinite(d)||d>=l-.3;};}
function contactCorner(sim,u,c,P){const W=sim.world;if(!W||!W.ray||typeof W.near!=='function'||!W.nav)return null;const N=W.nav.nodes,s=W.near(u.x,u.z,u.y),e=W.near(c.x,c.z,c.y??u.y);if(!(s>=0)||!(e>=0))return null;
 const key=s*N.length+e,K=u.pcK;if(K&&K.key===key&&K.id===c.id)return K.pt;let pt=null;
 try{const R=s===e?[s]:path(W,s,e);if(R&&R.length&&R[R.length-1]===e){const pts=[[u.x,u.y,u.z]];for(let i=1;i<R.length;i++)pts.push(N[R[i]]);pts.push([c.x,c.y??N[e][1],c.z]);pt=BotBrain.pathCorner(pts,eyeVis(W,u));}}catch(err){pt=null;}
 u.pcK={key,id:c.id,pt,o:pt?BotBrain.preAimErr(P.brain,BotBrain.rng(BotBrain.hash((u.name||'')+'|pre|'+key))):0};return pt;}
// bots-human-2 (BotBrain.glance / urgent / calm): the contact its eyes go to is one that matters to it - while it runs, a sound
// VIEW.hear m or nearer, an enemy it saw, nothing far behind its own way (shift-walking or standing, every sound counts) - and
// its eyes stay on it VIEW.hold s unless another is much nearer. Corners (its way, a held angle, a known enemy's way in) are
// pre-aimed at its own hand speed; looking at a sound that has no corner to it goes at its calm pace. Was: the freshest contact
// within 45 m - any gunshot nearby - at full flick speed, swapped with every new sound.
export function botView(sim,u,L0,dt){if(u.human||!u.alive||u.sawTarget||u.occl/* a fight held through an occlusion (Simulation.botOccluded) aims itself */||u.fdgOn/* turning away from a flash (spike.js flashDodge) */||u.lookOwn===sim.time/* lane-adad: this tick's think aimed the bot itself - shooting down enemy utility (spike.js shootUtility) or lining up an ult on a corpse / remembered enemy (spike.js botUlt face) - so the idle view (hold / route / contact pre-aim) must not turn it away: the hold flicked a Turret shooter 0.032 rad off the device every other tick (a 12 m Turret survived the magazine), and the contact corner undid a Sage's turn onto a body every tick (Resurrection never cast) */||!u.input||!Number.isFinite(L0)||!(dt>0))return;const P=persona(sim,u),B=P.brain,now=sim.time;
 // the way it walks (world): this tick's move input - on the steps between two thinks (40 / 60 Hz rooms) that input is
 // already expressed in the view, so u.look is the view there, not the way; was: the corner picks of those steps were made
 // round the view itself and held it, halving every off-fight turn
 const f0=u.input.forward||0,s0=u.input.side||0,sp=hyp2(u.vx||0,u.vz||0),moving=sp>.8||!!(f0||s0),running=moving&&!u.input.walk&&!u.input.duck,turned=Math.abs(BotBrain.wrapA(u.look-L0))>1e-4;let hx=u.vx||0,hz=u.vz||0,hdg=u.look;
 if(f0||s0){const wx=-Math.sin(u.look)*f0+Math.cos(u.look)*s0,wz=-Math.cos(u.look)*f0-Math.sin(u.look)*s0;hdg=Math.atan2(-wx,-wz);if(sp<=.8){hx=wx;hz=wz;}}
 let want=hdg,urg=false,pace=0;/* 1: a look at a sound with no corner to it (BotBrain.calm) */const hold=u.holdUntil>now&&u.holdC!=null;/* a DM holder's eyes stay on the corner it holds (simulation.js botUnseen) */
 const c=u.mem&&BotBrain.glance(u.mem,now,u.x,u.z,{moving:running/* shift-walking / crouching it is careful: every sound counts (the filter is for running) */,hx,hz,cur:hold?u.holdC:u.viewAt,since:hold?now:u.viewSince}),cd=c?hyp2(c.x-u.x,c.z-u.z):0;
 if(c){if(u.viewAt==null||String(c.id)!==String(u.viewAt)){u.viewSince=now;u.viewUrg=BotBrain.urgent(c,now,cd);}urg=!!u.viewUrg&&now-u.viewSince<1.2;const k=hold&&u.holdK&&String(c.id)===String(u.holdC)?u.holdK:contactCorner(sim,u,c,P);if(k){const kd=hyp2(k[0]-u.x,k[2]-u.z)||1;want=Math.atan2(u.x-k[0],u.z-k[2])+(u.pcK&&u.pcK.o||0);u.pitch=Math.atan2(k[1]-(u.y+1.6-(u.ch||0)),kd)+BotBrain.idlePitch(B)-Math.atan2(BotBrain.AIM_H.head-1.6,15);u.corner=null;}
  else if(wallAhead(sim,u,c.x,c.z,4)){urg=false;want=cornerWant(sim,u,hdg,turned,want);}/* no corner to watch and a wall right in front of it that way: its own way, not the wall (bots-human-2) */
  else{pace=1;want=Math.atan2(u.x-c.x,u.z-c.z);u.pitch=Math.atan2((c.y??u.y)+BotBrain.AIM_H.head-(u.y+1.6-(u.ch||0)),cd)+BotBrain.idlePitch(B)-Math.atan2(BotBrain.AIM_H.head-1.6,15);u.corner=null;}u.viewAt=c.id;}
 else{u.viewAt=null;u.viewUrg=false;want=cornerWant(sim,u,hdg,turned,want);}
 if(!Number.isFinite(want))return;const L=u.look,V=BotBrain.wrapA(BotBrain.turnStep(pace&&!urg?BotBrain.calm(B):B,L0,want,dt,u.turnSt||(u.turnSt={v:0})).yaw),f=u.input.forward||0,s=u.input.side||0;u.look=V;
 if(f||s){const wx=-Math.sin(L)*f+Math.cos(L)*s,wz=-Math.cos(L)*f-Math.sin(L)*s;u.input.forward=-Math.sin(V)*wx-Math.cos(V)*wz;u.input.side=Math.cos(V)*wx-Math.sin(V)*wz;}}
// The corner a remembered contact would come round, seen from the bot (contactCorner) - a DM holder holds it (simulation.js botUnseen).
export function holdCorner(sim,u,c){return contactCorner(sim,u,c,persona(sim,u));}
// the corner check's yaw (cornerLook) as the view's want, its pitch with it; else want as it was
function cornerWant(sim,u,hdg,turned,want){const k=cornerLook(sim,u,hdg,turned);if(k==null)return want;if(Number.isFinite(u.lookP))u.pitch=u.lookP;return k;}
// A wall within d m of the bot's eye toward (x, z) (level): looking that way would stare at it.
const WA_O=[0,0,0],WA_D=[0,0,0];
function wallAhead(sim,u,x,z,d){const W=sim.world;if(!W||!W.ray)return false;const dx=x-u.x,dz=z-u.z,l=hyp2(dx,dz);if(l<.3)return false;WA_O[0]=u.x;WA_O[1]=u.y+1.6-(u.ch||0);WA_O[2]=u.z;WA_D[0]=dx/l;WA_D[1]=0;WA_D[2]=dz/l;const m=Math.min(d,l),r=W.ray(WA_O,WA_D,m);return Number.isFinite(r)&&r<m-.05;}
// Steering along a route like a player (bots-human-2): toward the farthest of the next AHEAD.n route nodes within AHEAD.r m it
// can walk to straight - every route node before it within AHEAD.band m of that line and on its own level (AHEAD.dy), a clear
// capsule-wide line (clearLine) - so it runs straight down a corridor and takes a corner close, instead of tracing the 0.75 m
// nav grid node by node; plus its lane: a lateral offset (P.jitter m) that drifts with the distance it has run (one swing per
// AHEAD.lane m). Was: the next node, offset by sin(node id x 1.7) - a new random side at every node, a visible weave (server DM:
// median 10 deg, p90 21 deg of heading change every 0.1 s of off-fight running). Returns [x, z] into out; u.ahead = metres of
// straight run to the steering node (hops need a clear straight).
const AHEAD={n:8,r:7,band:.65,dy:.5,lane:42,side:.4,calm:2,tries:3};
// a capsule-wide clear line from (x, y, z) to t: rays at knee and chest height down the middle and at knee / hip height
// along both of the body's sides (a thin ray slipped past a prop corner the 0.43 m capsule then wedged on: Haven TDM)
const CL_O=[0,0,0],CL_D=[0,0,0],CL_H=[.4,0,1.2,0,.45,1,.45,-1,1,1,1,-1];/* height, side pairs */
function clearLine(W,x,y,z,t){if(!W.ray)return true;const dx=t[0]-x,dy=t[1]-y,dz=t[2]-z,L=hyp3(dx,dy,dz);if(L<.05)return true;const l2=hyp2(dx,dz)||1,sx=-dz/l2*AHEAD.side,sz=dx/l2*AHEAD.side;CL_D[0]=dx/L;CL_D[1]=dy/L;CL_D[2]=dz/L;
 for(let i=0;i<CL_H.length;i+=2){const s=CL_H[i+1];CL_O[0]=x+sx*s;CL_O[1]=y+CL_H[i];CL_O[2]=z+sz*s;if(W.ray(CL_O,CL_D,L)<L)return false;}return true;}
export function steerPoint(sim,u,P,R,lane,out){const W=sim.world,N=W.nav.nodes,o=out||[0,0],x=u.x,y=u.y,z=u.z;let k=0;
 const ox=u.odoX??x,oz=u.odoZ??z,step=hyp2(x-ox,z-oz);u.odo=(u.odo||0)+(step<3?step:0);u.odoX=x;u.odoZ=z;
 const exact=sim.time-(u.escapeUntil??-1e9)<AHEAD.calm;/* just escaped a wedge: the route's own nodes for a while, no cut */
 const i0=0;/* the route's head (routeAhead already dropped the nodes it is past) */
 let rays=AHEAD.tries;/* line tests per call (6 rays each): bounded, the room's tick budget */
 for(let j=exact?i0:Math.min(R.length-1,i0+AHEAD.n);j>i0&&!k&&rays>0;j--){const t=N[R[j]];if(!t||Math.abs(t[1]-y)>AHEAD.dy)continue;const dx=t[0]-x,dz=t[2]-z,L2=dx*dx+dz*dz;if(L2>AHEAD.r*AHEAD.r||L2<.25)continue;let ok=true;
  for(let i=i0;i<j&&ok;i++){const q=N[R[i]];if(!q||Math.abs(q[1]-y)>AHEAD.dy){ok=false;break;}const ax=q[0]-x,az=q[2]-z,s=Math.max(0,Math.min(1,(ax*dx+az*dz)/L2)),ex=ax-dx*s,ez=az-dz*s;if(ex*ex+ez*ez>AHEAD.band*AHEAD.band)ok=false;}
  if(ok){rays--;if(clearLine(W,x,y,z,t))k=j;}}
 const n=N[R[k||i0]],tx=n[0]-x,tz=n[2]-z,l=hyp2(tx,tz)||1;u.ahead=k?l:0;
 const j=lane?P.jitter*Math.min(1,l/1.5)*Math.sin(u.odo*Math.PI*2/AHEAD.lane+P.jitterPhase):0;o[0]=n[0]-tz/l*j;o[1]=n[2]+tx/l*j;
 if(k&&Math.abs(j)>.05){AH_P[0]=o[0];AH_P[1]=n[1];AH_P[2]=o[1];if(!clearLine(W,x,y,z,AH_P)){o[0]=n[0];o[1]=n[2];}}/* its lane would clip a door frame: the route's own line */
 return o;}
const AH_P=[0,0,0];
