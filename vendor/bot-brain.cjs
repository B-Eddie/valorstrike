// Shared client/server bot decisions (UMD: the server imports it, index.html inlines it in the BOT VARIETY block and
// reads window.BotBrain). Pure and seeded: the same seed replays the same personality, round strategy, buy, reaction
// and fire rhythm, so tests are deterministic, while different bots / rounds / matches differ the way players do.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.BotBrain=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function hash(s){let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
 function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
 const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
 // weighted pick: w = {key: weight}
 function pickW(rand,w){let s=0;for(const k in w)s+=Math.max(0,w[k]);let x=rand()*s;for(const k in w){x-=Math.max(0,w[k]);if(x<0)return k;}return Object.keys(w)[0];}
 const REACT=[.2,.35]; // seconds: a mid-ranked player's reaction to an enemy appearing on a pre-aimed angle (~0.25 s); reaction() adds the off-angle / flash costs
 // Mouse: VALORANT turns 0.07 deg per mouse count at sensitivity 1, so a mid-ranked 0.35 sens at 800 DPI is 46.7 cm per 360.
 // A bot's sensitivity (0.31-0.41 at 800 DPI, separate stream) and its flick hand speed (m/s of mouse travel, 0.6-0.88: a
 // 23 cm half-turn swipe in 0.25-0.42 s) give its top crosshair speed in rad/s: no instant 180s, no 360 flick kills.
 const SENS={sens:.35,dpi:800,yaw:.07};
 function cm360(sens,dpi){return 360/(SENS.yaw*(sens||SENS.sens)*(dpi||SENS.dpi))*2.54;}
 function sensOf(seed){const r=rng(((seed>>>0)^0x5e45a1d3)>>>0);return Math.round((.31+r()*.1)*1000)/1000;}
 function turnRate(sens,hand,dpi){return hand/(cm360(sens,dpi)/100)*Math.PI*2;}
 // A bot's character for the whole match. role: optional 'entry' | 'anchor' | 'lurker' | 'support' bias.
 function personality(seed,role){
  const r=rng(seed),ag=role==='entry'?.65+r()*.35:role==='anchor'?.1+r()*.4:.2+r()*.6,pa=clamp(1-ag+(r()-.5)*.5,0,1),acc=.35+r()*.65;
  return {seed,role:role||null,
   aggression:ag,patience:pa,accuracy:acc,
   react:lerp(.2,.29,r())-ag*.015,reactJit:.015+r()*.03,          // mean reaction (aggressive players a hair quicker), spread per engagement
   xh:(.022+.035*(1-acc))*(.8+r()*.4),settle:.14+r()*.22,xhFloor:.12+(1-acc)*.18, // crosshair error (rad) when a fight starts, settle time constant, residual share
   crouchSpray:.08+r()*.5,tapBias:r(),stand:.18+pa*.25,strafeRhythm:.25+r()*.35,
   peek:{jiggle:.2+pa*.6,wide:.15+ag*.8,tight:.5,hold:.1+pa*.5},
   angle:r()<.5?'close':'long',head:.25+acc*.4,
   turn:turnRate(sensOf(seed),.6+ag*.08+r()*.2),                // rad/s: how fast the bot can swing its crosshair, from its mouse sensitivity and hand speed (a 180 takes ~0.25-0.45 s)
   lag:.07+(1-acc)*.12+r()*.04,                                    // s: tracking lag on a moving target (aims where it was), settles with P.settle
   sens:sensOf(seed),dpi:SENS.dpi};

 }
 // One reaction draw per engagement: inside REACT for a pre-aimed angle, then human costs on top (ctx, optional):
 // ctx.pre false (crosshair not on the angle) +30-70 ms, ctx.off (rad between the view and the enemy) > 0.6 +50-110 ms,
 // > 1.4 (from the side) +80-160 ms more, > 2.4 (behind) +100-200 ms more (the turn itself is aimPlan / turnStep), ctx.flashed
 // (blind until just now) +120-220 ms, ctx.peeked (a bot holding still sees a bot that is peeking it at speed: peeker's advantage,
 // PEEK.adv) +70-100 ms, ctx.postKill (its kill was under TRADE.focus s ago: eyes still on the body) +TRADE.lag; ctx.k scales
 // the whole draw (difficulty).
 function reaction(P,rand,ctx){const j=(rand()+rand()+rand()-1.5)*1.4;let t=clamp(P.react+j*P.reactJit*2,REACT[0],REACT[1]);
  if(ctx){const off=Math.abs(ctx.off||0);if(!ctx.pre)t+=.03+rand()*.04;if(off>.6)t+=.05+rand()*.06;if(off>1.4)t+=.08+rand()*.08;if(off>2.4)t+=.1+rand()*.1;if(ctx.flashed)t+=.12+rand()*.1;if(ctx.peeked)t+=PEEK.adv[0]+rand()*(PEEK.adv[1]-PEEK.adv[0]);if(ctx.postKill)t+=TRADE.lag[0]+rand()*(TRADE.lag[1]-TRADE.lag[0]);t*=ctx.k||1;}
  return t;}
 // Flashes (bots-tune-4, item 3): a mid-ranked human who sees an enemy flash coming (the orb in flight toward them, a
 // Curveball bending round the corner in front of them) turns away if they read it in time; mid-fight they often miss it
 // (tunnel vision on the enemy). flashRead(P, rand, ctx): ctx {facing: cos between the view and the pop point, min: the blind
 // model's facing threshold (server .5, page .3), sees: pop point in sight and in range, fight: an enemy in sight, look /
 // toward: yaw now / yaw onto the pop point, lead: s the
 // bot already had before the server cast: the caster's FIRE cue - hand animation, the cast sound - comes XAB_REL s before the
 // orb leaves the hand}. Only a bot the flash would blind reads it: chance FLASH.see (by accuracy, a
 // proxy for game sense) x FLASH.fight in a fight; the turn starts after a not-pre-aimed reaction + FLASH.decide and goes
 // FLASH.away rad off the pop point the short way (the turn itself is turnStep: its own hand limits decide if it beats the
 // pop: Flashpoint 0.5 s, Curveball 0.6 s, Guiding Light 0.3 s after the recast is rarely beaten). It holds FLASH.hold s past
 // the pop before looking back. Returns null or {at: s after the throw, yaw}.
 // blindPlay(P, rand, ctx): what a blinded human does: sprays the angle it was fighting (ctx.fought within FLASH.sprayMem s,
 // nearer than FLASH.sprayR m; aggressive players more) for FLASH.sprayT s, else backs out of the angle (patient players
 // more), else holds (crouched FLASH.duck of the time). Returns {act: 'spray' | 'back' | 'hold', t, duck}.
 const FLASH={see:[.4,.7],fight:.45,decide:[.04,.12],away:[1.7,2.4],hold:.15,spray:.45,sprayMem:1.2,sprayR:18,sprayT:[.35,.75],back:.55,duck:.4};
 function flashRead(P,rand,ctx){if(!ctx||!ctx.sees||!(ctx.facing>(ctx.min??.5)))return null;const S=FLASH.see,p=(S[0]+(S[1]-S[0])*clamp(P.accuracy??.6,0,1))*(ctx.fight?FLASH.fight:1);if(rand()>=p)return null;
  const at=Math.max(0,reaction(P,rand,{pre:false})+FLASH.decide[0]+rand()*(FLASH.decide[1]-FLASH.decide[0])-(ctx.lead||0)),off=wrapA((ctx.look||0)-(ctx.toward||0)),side=Math.abs(off)>.05?Math.sign(off):rand()<.5?-1:1;
  return {at,yaw:wrapA((ctx.toward||0)+side*(FLASH.away[0]+rand()*(FLASH.away[1]-FLASH.away[0])))};}
 function blindPlay(P,rand,ctx){const c=ctx||{},duck=rand()<FLASH.duck;
  if(c.fought&&c.dist<FLASH.sprayR&&rand()<FLASH.spray*(.6+.8*clamp(P.aggression??.5,0,1)))return {act:'spray',t:FLASH.sprayT[0]+rand()*(FLASH.sprayT[1]-FLASH.sprayT[0]),duck};
  if(rand()<FLASH.back*(.6+.8*clamp(P.patience??.5,0,1)))return {act:'back',t:0,duck:false};
  return {act:'hold',t:0,duck};}
 // Crosshair placement error for a new engagement: random direction, magnitude around P.xh; crosshairAt(e,P,t) settles it
 // toward P.xhFloor of the start error over P.settle seconds of tracking (a flick that corrects, not a laser).
 function crosshair(P,rand,preaimed){const a=rand()*Math.PI*2,m=P.xh*(.55+rand()*.9)*(preaimed?.45:1);return {y:Math.cos(a)*m,p:Math.sin(a)*m*.55};}
 function crosshairAt(e,P,t,out){const k=P.xhFloor+(1-P.xhFloor)*Math.exp(-Math.max(0,t)/P.settle),o=out||[0,0];o[0]=e.y*k;o[1]=e.p*k;return o;}
 // Turning and tracking: turnStep() moves a yaw toward the wanted one at most P.turn rad/s (no instant 180s); trackLag()
 // is how far behind a moving target the crosshair runs (P.lag at the start of a fight, settling to 35%).
 function wrapA(a){return Math.atan2(Math.sin(a),Math.cos(a));}
 // A hand also has an acceleration limit (bots-tune-1: no impossible flicks). turnAcc: this bot's peak hand acceleration
 // 12-22 m/s^2 (a mid-ranked 90 deg flick at ~47 cm / 360 is ~12 cm in ~0.2 s: min-jerk peak ~17 m/s^2) through its own
 // sensitivity -> rad/s^2 (~160-300). Own seeded stream: personality() draws are unchanged.
 function turnAcc(P){if(P._acc)return P._acc;const r=rng(((P.seed>>>0)^0x7a11cc03)>>>0),hand=12+r()*10;return (P._acc=hand/(cm360(P.sens||sensOf(P.seed||0),P.dpi)/100)*Math.PI*2);}
 // One view step toward want at the turn-rate cap. With st ({v}: the bot's own yaw velocity, kept by the caller) the step is
 // also acceleration-limited: speeds up at most turnAcc, and brakes in time to stop on want (v^2 / 2a <= d), so a flick is a
 // smooth bell, not a jump to full speed and an instant stop. The caller drops st on a respawn.
 function turnStep(P,from,want,dt,st){const d=wrapA(want-from),m=(P.turn||10)*dt;
  if(!st||!(dt>0))return Math.abs(d)<=m?{yaw:want,left:0}:{yaw:from+Math.sign(d)*m,left:Math.abs(d)-m};
  const a=turnAcc(P),vm=P.turn||10,v0=st.v||0;
  let vw=Math.sign(d)*Math.min(vm,a*(Math.sqrt(dt*dt/4+2*Math.abs(d)/a)-dt/2));/* the speed it can still brake from in whole ticks: v^2/2a + v dt/2 = d */if(Math.abs(d)<=Math.abs(vw)*dt)vw=d/dt;
  const v=v0+clamp(vw-v0,-a*dt,a*dt),y=from+v*dt;st.v=v;st.y=wrapA(y);const left=Math.abs(wrapA(want-y));return {yaw:left<1e-9?want:y,left};}
 // Direction changes (bots-tune-2): a human tracks a strafing target from the motion it saw a moment ago, so after the
 // target reverses (ADAD) the crosshair keeps going the old way, then catches up. w = the target's own angular speed
 // about the bot (rad/s; its velocity across the line of sight / distance - the bot's own strafe is its own input, not
 // misjudged). st = per-bot state {t,pw,off}: t the last update, pw the perceived angular speed (low-passed, tau = 0.04 s + 0.8 P.lag: 0.08-0.18 s), off the
 // yaw error it leaves (rad), corrected at k = 1 / (0.08 + P.settle / 2) per s. Returns off to add to the aim yaw. Steady
 // motion: off -> 0; a 5.4 m/s reversal at 15 m: up to ~1.5 body widths for ~0.2-0.3 s. Same on the server and offline.
 function trackTurn(P,st,w,t){w=clamp(w||0,-3,3);if(st.t==null||!(t>st.t)||t-st.t>.5){st.t=t;st.pw=w;st.off=0;return 0;}
  const dt=t-st.t,tau=.04+(P.lag||.08)*.8,k=1/(.08+(P.settle||.25)/2);
  st.pw+=(w-st.pw)*(1-Math.exp(-dt/tau));st.off=(st.off+(st.pw-w)*dt)*Math.exp(-k*dt);st.t=t;return st.off;}
 // Crosshair placement off-fight (bots-tune-2): a mid-ranked player walking a route keeps the crosshair on the next
 // corner an enemy can appear from, not down the path. ang[i] / dep[i]: eye-height rays fanned around the heading
 // (ascending angle, depth in m, capped). An opening edge is a neighbour pair whose depth jumps (far >= 1.7x near and
 // >= 4 m more): the enemy appears just past the near ray's edge, so the pick is a little to the far side of it. Scored
 // by how close the corner is and how near the heading it lies; a long open lane ahead counts too. Returns a yaw or null.
 function cornerPick(ang,dep,heading){let best=null,bs=0;const n=ang.length;
  for(let i=0;i+1<n;i++){const a=dep[i],b=dep[i+1],near=Math.min(a,b),far=Math.max(a,b);if(far<near*1.7||far-near<4||near<1.2)continue;
   const ni=a<b?i:i+1,fi=a<b?i+1:i,e=ang[ni]+(ang[fi]-ang[ni])*.35,off=Math.abs(wrapA(e-heading)),w=Math.cos(Math.min(1.45,off))**1.5,sc=w/(near+3);if(sc>bs){bs=sc;best=e;}}
  for(let i=0;i<n;i++){const off=Math.abs(wrapA(ang[i]-heading));if(dep[i]>=25&&off<.6){const sc=.6*Math.cos(off)/(12+3);if(sc>bs){bs=sc;best=ang[i];}}}
  return best;}
 // Pre-aim the angle a heard / remembered enemy comes from (lane-preaim). A sound or a last-known spot behind cover is
 // not where the enemy shows up: it comes into view where its way to the bot leaves cover. pts: nav points [x, y, z] of the
 // route from the bot's own spot (pts[0]) to the contact's (last); vis(q): a clear eye line from the bot to q at head
 // height. Walked back from the contact (the route it would take to the bot), the first point in view is where it appears:
 // the aim point is the midpoint of that point and the hidden one before it, at head height (the contact's spot itself
 // when it is in view). The route is cut where it climbs / drops more than PRE.dy m (another floor) or runs past PRE.run m:
 // walked back from there. null (keep looking at the spot): no point in view, or the corner under PRE.near m away (a wall
 // at the shoulder, no angle to pre-aim). Returns [x, y, z] or null.
 const PRE={head:1.5,near:2.5,dy:3,run:40,err:3};
 // a held corner is an average player's, not a pixel: a yaw offset per corner, PRE.err x the bot's placement error (aimTraits
 // place, 0.8-2.2 deg) as one standard deviation (err 5: ~7 deg sd; at err 2 offline crosshair-within-10-deg at a fresh
 // fight overshot the server's 48 % - seeds 3+5 60 %; bug lane 2026-11-03, "the bots aren't preaiming": err 3, ~4 deg sd - the
 // median first-sight crosshair error was 11.5 deg on the server, Gold / Plat players sit near 6 deg (tracker.gg))
 function preAimErr(P,rand){return gauss(rand)*aimTraits(P).place*PRE.err;}
 function pathCorner(pts,vis,o){o=o||PRE;if(!pts||pts.length<2)return null;const s=pts[0],near=o.near??PRE.near,dy=o.dy??PRE.dy,run=o.run??PRE.run,head=o.head??PRE.head;
  let m=pts.length-1;for(let i=1;i<pts.length;i++){const q=pts[i];if(Math.abs(q[1]-s[1])>dy||Math.hypot(q[0]-s[0],q[2]-s[2])>run){m=i-1;break;}}
  if(m<1)return null;if(m===pts.length-1&&vis(pts[m])){const e=pts[m];return [e[0],e[1]+head,e[2]];}
  for(let i=m-1;i>=1;i--){const q=pts[i];if(!vis(q))continue;const h=pts[i+1],c=[(q[0]+h[0])/2,(q[1]+h[1])/2+head,(q[2]+h[2])/2];return Math.hypot(c[0]-s[0],c[2]-s[2])<near?null:c;}
  return null;}
 // Route-ahead pre-aim (bug lane 2026-11-03, "the bots aren't preaiming"): walking its own route, a player checks where the
 // route leaves its sight - the corner it is about to clear, where an enemy coming the other way shows up. pts: the bot's
 // spot then its next nav points; vis(q): a clear eye line to q at head height. The first point out of sight -> the
 // midpoint with the last one in view, at head height; a break under PRE.near m (a wall at the shoulder) is passed over to
 // the next break; nothing breaks within PRE.run m -> the farthest point in view (the open lane ahead). Points another
 // floor away (PRE.dy) end the walk. Returns [x, y, z] or null.
 function routeCorner(pts,vis,o){o=o||PRE;if(!pts||pts.length<2)return null;const s=pts[0],near=o.near??PRE.near,dy=o.dy??PRE.dy,run=o.run??PRE.run,head=o.head??PRE.head;let last=null,L=0;
  for(let i=1;i<pts.length;i++){const q=pts[i],p=pts[i-1];L+=Math.hypot(q[0]-p[0],q[2]-p[2]);if(Math.abs(q[1]-s[1])>dy||L>run)break;
   if(vis(q)){last=q;continue;}const a=last||p,c=[(a[0]+q[0])/2,(a[1]+q[1])/2+head,(a[2]+q[2])/2];if(Math.hypot(c[0]-s[0],c[2]-s[2])>=near)return c;}
  return last&&Math.hypot(last[0]-s[0],last[2]-s[2])>=near?[last[0],last[1]+head,last[2]]:null;}
 // Holding an angle (bug 8, user 2026-11-06: "bad crosshair placement when bots hold angles"; offline xhpCalc, server
 // holdLook). A holder's crosshair sits where an enemy first shows: for each way an enemy can come (its spawn, each site,
 // mid, a planted Spike; srcs [{pts, w}]: the nav points of the route from the bot's spot toward that source, the spot
 // itself excluded), walked from the spot while vis(point) (a clear eye line at head height) and the straight distance
 // stays under HOLD.run m on one floor (HOLD.dy): the first point out of sight -> the midpoint with the last one in sight
 // (the edge of the cover the enemy comes round, at PRE.head); nothing hidden and HOLD.open m+ in sight -> the farthest point
 // in sight (an open lane). Corners under HOLD.near m (a wall at the shoulder) are dropped. Scored w / (4 + d) (near chokes
 // first), corners within HOLD.merge rad of each other merged (the second adds half its score). Returns the best HOLD.keep,
 // best first: [{x, y, z, d, w, yaw}] (yaw = atan2(dx, dz), the page's convention; the server turns it round).
 const HOLD={run:45,dy:5,open:8,near:2.5,merge:.3,keep:3,main:1.5,dwell:[2.2,5.2],dk:4,
  // source weights [defending, attacking]: a defender's enemies come from their spawn (and through mid), rarely through its
  // own team's other site; an attacker's from the defenders' spawn, the sites and mid; a planted Spike draws both sides
  w:{spawn:[2,1.6],site:[.5,1],mid:[1,.8],spike:[1.4,1.4]}};
 function holdCorners(srcs,vis,x,y,z){const A=[],head=PRE.head;
  for(const S of srcs||[]){const P=S&&S.pts;if(!P||!P.length)continue;let last=null,pt=null,run=0;
   for(let i=0;i<P.length&&run<HOLD.run;i++){const n=P[i];run=Math.hypot(n[0]-x,n[2]-z);if(Math.abs(n[1]-y)>HOLD.dy)break;if(vis(n)){last=n;continue;}pt=last?[(last[0]+n[0])/2,(last[1]+n[1])/2+head,(last[2]+n[2])/2]:null;break;}
   if(!pt&&last&&run>=HOLD.open)pt=[last[0],last[1]+head,last[2]];if(!pt)continue;const d=Math.hypot(pt[0]-x,pt[2]-z);if(d<HOLD.near)continue;
   const yaw=Math.atan2(pt[0]-x,pt[2]-z),sc=S.w/(HOLD.dk+d)*30;let dup=null;for(const a of A)if(Math.abs(wrapA(a.yaw-yaw))<HOLD.merge){dup=a;break;}if(dup){dup.w+=sc*.5;continue;}A.push({yaw,x:pt[0],y:pt[1],z:pt[2],d,w:sc});}
  A.sort((a,b)=>b.w-a.w);if(A.length>HOLD.keep)A.length=HOLD.keep;return A;}
 // Which of a holder's corners it watches next and for how long (s): drawn by score with the best one counted HOLD.main x
 // (a player checks its second angle now and then, a weak one rarely; was 45 % of the time on a uniformly drawn other one,
 // so a site holder looked away from the main entry when the push came); committed for the dwell, so the crosshair never
 // wanders between them.
 function holdNext(A,rand){let k=0;if(A&&A.length>1){let t=0;for(let i=0;i<A.length;i++)t+=(A[i].w||1)*(i?1:HOLD.main);let x=rand()*t;for(k=0;k<A.length-1;k++){x-=(A[k].w||1)*(k?1:HOLD.main);if(x<0)break;}}return {k,dwell:HOLD.dwell[0]+rand()*(HOLD.dwell[1]-HOLD.dwell[0])};}
 function trackLag(P,t){return (P.lag||.08)*(TRACK.floor+(1-TRACK.floor)*Math.exp(-Math.max(0,t)/((P.settle||.25)*2)));}
 // bot-gun: tracking a visible target keeps getting better with time - the lag left after a long track is TRACK.floor of
 // the first one (was 0.35)
 const TRACK={floor:.2};
 // ---- Human aim (default: a mid-ranked player, think Silver; LEVEL easy / hard scale it) ----
 // A fight's crosshair path is a planned human flick, not a laser: aimPlan() takes where the crosshair is when the enemy
 // appears (e0 = crosshair minus the aim point, radians yaw / pitch) and aimAt(A, t) returns the error at t s into the fight:
 //  - until A.start (the reaction) the crosshair stays where it was;
 //  - flick: minimum-jerk (ease-in / ease-out) over A.T1 = Fitts' law (0.06 s + fitts x log2(1 + error / target half-width),
 //    never faster than the bot's turn rate), past the target by A.over (overshoot) on a big flick;
 //  - correction: a second, smaller min-jerk move over A.T2 back to a resting error A.res (placement: a little off the angle);
 //  - micro-adjust: the resting error shrinks toward 45 % with a slow tremor on top, never exactly zero.
 // aimHeight() is where the crosshair sits on the body (head / neck / chest: most fights start at chest-neck height, more
 // head for accurate bots), readyToFire() lets the first shot go while still slightly off (eager players miss it at range),
 // recoilPull() is the share of the spray climb the bot drags down (never all of it), and discipline is the chance a fight's
 // shots are counter-strafed (stopped) rather than fired on the move.
 const LEVEL={easy:{rt:1.3,err:1.7,head:.55,pull:.65,disc:.75},normal:{rt:1,err:1,head:1,pull:1,disc:1},hard:{rt:.82,err:.6,head:1.4,pull:1.2,disc:1.15}};
 function level(name){return LEVEL[name]||LEVEL.normal;}
 // Per-bot aim traits (pure, from P.seed on a separate stream: personality() draws are unchanged).
 // bot-gun (user 2026-10-29 "their aim is like purposely bad"): fitts 0.03-0.067 s/bit (was 0.045-0.095) and the
 // correction 50-120 ms (was 70-160 ms, aimPlan T2) - a 23 deg flick + correction in ~0.3 s, so an average player's first hit
 // lands ~0.7 s (10 m) / 0.8 s (15 m) / 0.95 s (20 m) after first sight (server/test-bot-aim-kpi.js); reaction (REACT) and
 // the hand's turn rate / acceleration caps unchanged, resting placement error unchanged (still vs strafing target ratio).
 function aimTraits(P){const r=rng(((P.seed>>>0)^0x51ed270b)>>>0),acc=P.accuracy==null?.6:P.accuracy;
  return {headAim:.22+acc*.15+r()*.06,neckAim:.3+r()*.15,place:.014+(1-acc)*.017+r()*.007,over:.04+r()*.08,fitts:.03+(1-acc)*.025+r()*.012,
   trem:.004+(1-acc)*.008,pull:.2+acc*.2+r()*.08,eager:.6+r()*.8+(P.aggression||0)*.4,discipline:clamp(.45+(P.patience==null?.5:P.patience)*.35+r()*.15,0,.97),idle:Math.atan2(AIM_H.head-1.6,15)-(.004+(1-acc)*.016+r()*.01)};}
 const AIM_H={head:1.8,neck:1.45,chest:1.2}; // metres above the feet, standing (server hitboxes: head sphere centre 1.815, body capsule top ~1.6)
 function aimHeight(P,rand,lvl,pre){const A=aimTraits(P),L=level(lvl),x=rand(),h=Math.min(.85,A.headAim*L.head*(pre?1.8:1));return x<h?'head':x<h+(1-h)*A.neckAim?'neck':'chest';}
 function gauss(rand){return (rand()+rand()+rand()+rand()-2)*1.732;}
 function mj(x){x=x<0?0:x>1?1:x;return x*x*x*(10-15*x+6*x*x);}
 // Target half-width (rad) at dist m: a 0.3 m wide body.
 function halfWidth(dist){return Math.max(.004,Math.atan(.3/Math.max(.5,dist||1)));}
 function aimPlan(P,rand,e0y,e0p,dist,ctx){ctx=ctx||{};const A=aimTraits(P),L=level(ctx.level),mag=Math.hypot(e0y||0,e0p||0),w=halfWidth(dist);
  const T1=Math.max(mag/Math.max(.5,(P.turn||10)*.9),Math.sqrt(5.77*mag/turnAcc(P)),/* min-jerk peak acceleration 5.77 mag / T^2 within the hand's */(.06+A.fitts*Math.log2(1+mag/w))*(.85+rand()*.3)*L.rt),big=mag>w*2.5;
  const sd=A.place*L.err*(ctx.moving?1.5:1)*(.65+.35*Math.min(1,w/.03)),/* players aim finer (and slower, Fitts) at a small far target */res=[gauss(rand)*sd,gauss(rand)*sd*.6-sd*.25],over=big?A.over*(.6+rand()*.8):0;
  return planFire({start:Math.max(0,ctx.start||0),e0:[e0y||0,e0p||0],T1,T2:big?.05+rand()*.07:0,o:big?[-(e0y||0)*over+res[0]*1.6,-(e0p||0)*over+res[1]*1.6]:[res[0],res[1]],res,
   trem:A.trem*L.err,ph:rand()*6.283,settle:.3+rand()*.35,eager:A.eager*Math.sqrt(L.err),w,fireAt:0},P,rand);}
 // When the player believes the crosshair is on: the end of the flick (eager players, before the correction) or the end of
 // the correction (careful ones), plus a beat; A.fireAt in s after the reaction. The residual error is not perceived, so
 // the shot goes regardless of it (that is what misses at range).
 function planFire(A,P,rand){const e=aimTraits(P).eager;A.fireAt=A.T1*(.8+rand()*.2)+(e>1.1&&rand()<.6?0:A.T2)+rand()*.06;return A;}
 // Tracking settles (bot-gun, user 2026-10-29 "their aim isn't improving as they have more time"): after the correction the
 // resting error keeps shrinking toward AIMSET.floor of itself over A.settle (0.3-0.65 s) - a player holding a visible
 // target refines onto it within ~0.3-0.8 s - with the tremor on top; was a floor of 70 %, so the settled crosshair stayed
 // up to a body width off at 15 m for the whole fight.
 const AIMSET={floor:.3};
 function aimAt(A,t,out){const o=out||[0,0];if(!A){o[0]=o[1]=0;return o;}const s=t-A.start;let y,p;
  if(s<=0){y=A.e0[0];p=A.e0[1];}
  else if(s<A.T1){const k=mj(s/A.T1);y=A.e0[0]+(A.o[0]-A.e0[0])*k;p=A.e0[1]+(A.o[1]-A.e0[1])*k;}
  else if(s<A.T1+A.T2){const k=mj((s-A.T1)/A.T2);y=A.o[0]+(A.res[0]-A.o[0])*k;p=A.o[1]+(A.res[1]-A.o[1])*k;}
  else{const q=s-A.T1-A.T2,k=AIMSET.floor+(1-AIMSET.floor)*Math.exp(-q/A.settle);y=A.res[0]*k+A.trem*Math.sin(q*6.1+A.ph);p=A.res[1]*k+A.trem*.7*Math.sin(q*4.3+A.ph*1.7);}
  o[0]=y;o[1]=p;return o;}
 // May the trigger go now? err: the current crosshair error (rad); the first shot goes once within eager x half-width.
 function readyToFire(A,err,dist,t){if(!A)return false;const ready=t!=null&&t>=A.start&&t-A.start>=A.fireAt;return ready&&Math.abs(err)<.08;}
 // Resting crosshair pitch while moving / holding (rad): head height at ~15 m with this bot's own placement error, mostly a
 // little low (a mid-ranked player's crosshair drifts toward the neck), so fights start near the head, not on it. A fight
 // that starts on a pre-aimed angle more often stays at head height (aimHeight pre).
 function idlePitch(P){return aimTraits(P).idle;}
 function recoilPull(P,lvl){return clamp(aimTraits(P).pull*level(lvl).pull,.2,.9);}
 function discipline(P,lvl){return clamp(aimTraits(P).discipline*level(lvl).disc,0,.97);}
 // Which hit volume a shot passing lat m beside the target's axis at h m above its feet lands in (server hitboxes, standing;
 // crouch ch lowers the head and the body top by ch): 'head' | 'body' | 'legs' | null.
 function hitPart(lat,h,ch){ch=ch||0;const hc=1.815-ch,top=1.605-ch;if(lat*lat+(h-hc)*(h-hc)<.195*.195)return 'head';
  if(Math.abs(lat)<.288&&h>.06&&h<top){const a=.348,b=top-.288,y=h<a?a:h>b?b:h;if(lat*lat+(h-y)*(h-y)<.288*.288||(h>=a&&h<=b))return h<.9*(hc/1.815)?'legs':'body';}return null;}
 // Fire rhythm by range (bots-tune-1): a mix per range band like Gold-Plat players' visible-enemy Vandal bullets
 // (offangle.pro/stats, Jun-Oct 2026: tap / burst 2-4 / spray 5+ = 0-15 m 2.6 / 27 / 70 %, 15-30 m 4.8 / 44 / 51 %, 30+ m
 // 10 / 64 / 25 %), not one fixed pattern per range. FIRE.p = chance per trigger pull [tap, burst] (spray the rest), fitted so
 // the bullet shares land on those numbers once kills cut sprays short; tapBias tilts a bot toward taps. Semi-auto: taps.
 const FIRE={near:{d:15,p:[.01,.06],spray:[6,12]},mid:{d:30,p:[.07,.42],spray:[5,7]},far:{p:[.17,.7],spray:[5,7]}};
 function firePattern(P,rand,dist,auto,adad){
  if(!auto)return {kind:'tap',shots:1,pause:.12+rand()*.25+(dist>25?.1:0)};
  if(adad&&dist>ADAD.mid[0]&&dist<=ADAD.mid[1])return {kind:'burst',shots:ADAD.burst[0]+Math.floor(rand()*(ADAD.burst[1]-ADAD.burst[0]+1)),pause:FIRE.reset+rand()*.2,adad:1}; // lane-adad (Jeff 2026-11-04): a disciplined ADAD fight at mid range (15-30 m: past the close band FIRE.near, whose sprays stay) fires a 2-3 round burst from each settled stop, then strafes the other way (adadStep), instead of a 0.3-1.2 s spray held from the stop; close range, sloppy fights and semi-autos (Operator / Sheriff / Marshal) unchanged
  const b=dist<=FIRE.near.d?FIRE.near:dist<=FIRE.mid.d?FIRE.mid:FIRE.far,tb=P.tapBias==null?.5:P.tapBias,pt=b.p[0]*(.6+tb*.8),pb=b.p[1],x=rand(),far=b===FIRE.far;
  if(x<pt)return {kind:'tap',shots:1,pause:.25+rand()*.25+(far?.1:0)};
  if(x<pt+pb)return {kind:'burst',shots:2+Math.floor(rand()*(far?2:3)),pause:FIRE.reset+rand()*.2+(far?.1:0)};
  return {kind:'spray',shots:b.spray[0]+Math.floor(rand()*(b.spray[1]-b.spray[0]+1)),pause:b===FIRE.near?FIRE.reset-.1+rand()*.2:FIRE.reset+.02+rand()*.25}; // a spray lets go before the next pull: past 15 m long enough for the recoil to reset, up close 0.3-0.5 s (mostly a reset)
 }
 // Spray control fades over a long spray (bots-tune-1): the share of the climb pulled down (recoilPull) holds for the first
 // FIRE.fade[0] bullets, then drops FIRE.fade[1] per bullet to at least FIRE.fade[2] of it - a mid-ranked player loses the
 // pattern after ~6 bullets, so bullets 10+ mostly miss past close range. n = 0-based bullet index in the spray.
 FIRE.fade=[5,.12,.3];
 // Past 15 m a burst / spray lets the recoil reset before the next pull (bot-gun): the server's spray pattern resets after
 // 0.375 s without a shot (motor sprayReset), the page's bot spray after 0.35 s (bSpread); pauses of 0.22-0.42 s chained
 // most bursts into one ever-climbing spray, so the longer a fight ran the worse the bot shot.
 FIRE.reset=.4;
 function sprayFade(n){return n<=FIRE.fade[0]?1:Math.max(FIRE.fade[2],1-(n-FIRE.fade[0])*FIRE.fade[1]);}
 function sprayPull(P,lvl,n){return recoilPull(P,lvl)*sprayFade(n||0);}
 // How to take a corner the bot cannot see past yet.
 function peek(P,rand,ctx={}){if(ctx.sniper)return rand()<.75?'jiggle':'hold';if(ctx.trade&&!ctx.carrier)return 'wide';/* lane-botfeel2: a trade is swung at once, wide (the killer's crosshair is on the body), never held or jiggled */const w=Object.assign({},P.peek);if(ctx.mate)w.wide+=.6;if(ctx.carrier)return 'tight';return pickW(rand,w);}
 // Peeking a known contact (bots-tune-4, item 3b; the page's xPeekThink / xPeekMove draw the same kinds): clearing a corner onto
 // a remembered, unseen enemy within PEEK.range m, a bot takes the corner one of peek()'s ways, drawn once per contact: jiggle = out PEEK.jig[0]
 // s, back PEEK.jig[1] s, wait PEEK.jig[2] s (info / bait, a short exposure the holder rarely converts), PEEK.jigN times, then a
 // tight peek; wide = swing past the corner at full run (half the path + the out side: the holder's crosshair on the close edge
 // has to flick, and a teammate behind gets the trade); tight = run the path round the corner close to it, crosshair on the
 // spot (botView), and counter-strafe once it sees (the fight's disciplined stop); hold = wait PEEK.hold s for them to come, then tight. peekStep(S, dt, rand) -> {out: -1..1 along the out
 // side, path: share of the path move, walk}; S = {style, t} is the caller's per-contact state.
 // ADAD (bug lane 2026-11-03, user: "the bots aren't ... strafing"): a fight is strafed the Valorant way - a strafe leg one
 // way (ADAD.leg x the bot's strafeRhythm s), a counter-strafe to a stop (ADAD.stop s), shots only from the stop, then the
 // next leg the other way (the same way ADAD.same of the time: not a metronome). ready: the bot would fire now (reacted, gun
 // ready, crosshair near) -> the leg ends once it has run ADAD.min s (counter-strafe early to take the shot) and the stop
 // waits up to ADAD.wait s more for the pull; firing: a pull is in progress -> the stop lasts until it ends. S = adadNew(rand, side, still) per fight (a bot that
 // sees the enemy while standing - a held angle - starts in the stop: first shots from the hold, then the legs). adadStep(S, dt, rand, P, ready,
 // firing) -> -1 / 0 / 1, the strafe direction across the line to the enemy (0 = stopped). The movement itself goes through
 // the motor (acceleration / counter-strafe deceleration), the shot gate stays the caller's (stopped / sloppy).
 const ADAD={leg:[.7,1.4],min:[.14,.24],stop:[.1,.2],same:.15,settle:.1,wait:.3,mid:[15,30],burst:[2,3],open:.9};
 // ADAD.open (lane-adad, Jeff 2026-11-04: "a quick counter-strafe stop for bots already moving"): adadNew(.., still false, open
 // true) = a disciplined bot that spots the enemy on the move keeps its own way across (S.m) until it has reacted (the caller's
 // ready; capped at ADAD.open s), then one counter-strafe to a quick stop (ADAD.stop, settled after ADAD.settle; S.q until the
 // caller's first pull) - not the standing hold's opening stop held to the first pull (0.45-0.9 s), which stays for bots that
 // spot the enemy standing still (a held angle).
 // ADAD.mid / ADAD.burst (lane-adad, Jeff 2026-11-04): between ADAD.mid m a disciplined fight's pull is a burst of ADAD.burst rounds
 // (firePattern(.., adad)); the caller sets S.mb when it pulls one, and the leg after it always goes the other way.
 // adadSet(S): the counter-strafe has settled (stopped ADAD.settle s): a disciplined fight's new pull waits for it (a shot in
 // the first ticks of the stop still carries the leg's speed: 15 m accuracy 60 -> 54 %)
 function adadSet(S){return !!S&&S.k==='stop'&&S.t>=ADAD.settle-1e-9;}
 function adadNew(rand,side,still,open){const o=!still&&!!open,S={dir:side>0?1:side<0?-1:rand()<.5?-1:1,k:still?'stop':'leg',t:still?ADAD.settle:0,len:still?ADAD.stop[0]+rand()*(ADAD.stop[1]-ADAD.stop[0]):.2+rand()*.25,min:ADAD.min[0]+rand()*(ADAD.min[1]-ADAD.min[0]),flips:0};if(o){S.len=ADAD.open;S.m=1;S.o=1;}return S;}
 function adadStep(S,dt,rand,P,ready,firing){S.t+=dt;
  if(S.k==='leg'){if(S.t<S.len&&!(ready&&S.t>=S.min))return S.dir;if(S.o){S.o=0;S.q=1;}S.k='stop';S.t=0;S.len=ADAD.stop[0]+rand()*(ADAD.stop[1]-ADAD.stop[0]);return 0;}
  if(firing||S.t<S.len||ready&&S.t<S.len+ADAD.wait)return 0;
  const R=P&&P.strafeRhythm||.4;S.k='leg';S.t=0;S.len=R*(ADAD.leg[0]+rand()*(ADAD.leg[1]-ADAD.leg[0]));S.min=ADAD.min[0]+rand()*(ADAD.min[1]-ADAD.min[0]);if(rand()>=ADAD.same||S.mb){S.dir=-S.dir;S.flips++;}S.mb=0;return S.dir;}
 const PEEK={range:25,jig:[.15,.15,.2],jigN:3,hold:[1,2.5],adv:[.07,.1]};
 // PEEK.adv: peeker's advantage. Riot (technology.riotgames.com 'Peeking into VALORANT's Netcode'): the holder sees a peek
 // ~141 ms late at baseline, ~101 ms after their latency work at 60 FPS, ~71 ms at 144 FPS (network + buffering + frame). Bot
 // vs bot there is no network, so a bot holding still sees a moving bot peeker 70-100 ms late (reaction ctx.peeked); a human's
 // peek (or a human holder) already carries the real network delay, so it gets none.
 function peekStep(S,dt,rand){S.t=(S.t||0)+dt;const J=PEEK.jig,c=J[0]+J[1]+J[2];
  if(S.style==='jiggle'){if(S.t<c*PEEK.jigN){const ph=S.t%c;return {out:ph<J[0]?1:ph<J[0]+J[1]?-1:0,path:0,walk:false};}S.style='tight';S.t=0;}
  if(S.style==='hold'){if(S.holdT==null)S.holdT=PEEK.hold[0]+rand()*(PEEK.hold[1]-PEEK.hold[0]);if(S.t<S.holdT)return {out:0,path:0,walk:false};S.style='tight';S.t=0;}
  if(S.style==='wide')return {out:1,path:.5,walk:false};
  return {out:0,path:1,walk:false};}
 // ---- Round strategy ----
 // Pace (bots-human-1): mid-ranked teams mostly default and take their time; a flat-out rush is rare.
 const ATTACK={default:.3,execute:.18,rush:.06,split:.13,fake:.1,lurk:.11,slow:.12},DEFENSE={standard:.38,stack:.18,retake:.16,aggro:.28};
 // ctx: {eco: 'full'|'half'|'force'|'eco'|'save'|'pistol', last: [{type,site}] previous rounds (newest last)}
 function attackPlan(seed,sites,ctx={}){
  const r=rng(seed),w=Object.assign({},ATTACK),last=ctx.last||[],prev=last[last.length-1];
  if(ctx.eco==='eco'||ctx.eco==='save'){w.rush+=.25;w.execute*=.5;w.slow*=.5;}if(ctx.eco==='pistol'){w.rush+=.1;w.split+=.05;}
  if(prev&&w[prev.type]!=null)w[prev.type]*=.35; // humans rarely run the same thing twice in a row
  if(sites.length<2){w.fake=0;w.lurk=0;w.split=0;}
  const type=pickW(r,w),sw={};for(const s of sites){let k=1;for(let i=0;i<last.length;i++)if(last[i].site===s)k*=.55+.4*(1-(i+1)/last.length);sw[s]=k;}
  const site=pickW(r,sw),others=sites.filter(s=>s!==site),other=others.length?others[Math.floor(r()*others.length)]:site;
  const P={type,site,other,utilFirst:false,executeAt:0,rotateAt:0,walk:false};
  if(type==='rush'){P.executeAt=r()*2;P.utilFirst=r()<.3;}
  else if(type==='execute'){P.executeAt=10+r()*14;P.utilFirst=r()<.9;}
  else if(type==='default'){P.executeAt=26+r()*22;P.utilFirst=r()<.6;}
  else if(type==='slow'){P.executeAt=42+r()*18;P.utilFirst=r()<.7;P.walk=true;}
  else if(type==='split'){P.executeAt=16+r()*16;P.utilFirst=r()<.7;}
  else if(type==='fake'){P.executeAt=8+r()*10;P.rotateAt=P.executeAt+7+r()*7;P.utilFirst=true;}
  else if(type==='lurk'){P.executeAt=14+r()*16;P.rotateAt=P.executeAt+4+r()*8;P.utilFirst=r()<.7;}
  return P;
 }
 function defensePlan(seed,sites,ctx={}){
  const r=rng(seed),w=Object.assign({},DEFENSE),prev=(ctx.last||[]).slice(-1)[0];if(prev&&w[prev.type]!=null)w[prev.type]*=.45;
  if(ctx.eco==='eco'||ctx.eco==='save'){w.stack+=.15;w.retake+=.1;}
  const type=pickW(r,w);return {type,stack:sites[Math.floor(r()*sites.length)],aggroAt:15+r()*12,rotate:type==='retake'?.9:type==='stack'?.75:.45+r()*.25,rotateDelay:[1+r()*1.5,3+r()*3]};
 }
 // Per-bot roles for one round. team: array of stable ids in a seeded order (index 0 = the carrier for attackers when
 // carrierIndex is given). Returns one entry per member:
 //   attack  {site, stages:[{site,frac,until}], delay, lurk, fakeGroup, walk}
 //   defense {site, stages:[{site,frac,until,from}], aggro, retake, rotator, offAngle}
 // A stage is "stand at fraction frac of the way from spawn to site (1 = inside the site)" until round time `until`.
 function roles(plan,n,seed,atk,sites,carrierIndex=-1){
  const r=rng(seed),pace=rng(((seed>>>0)^0x2f6e2b1)>>>0),out=[],ord=[];for(let i=0;i<n;i++)ord.push(i);for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[ord[i],ord[j]]=[ord[j],ord[i]];}
  if(atk){
   const lurker=plan.type==='lurk'&&n>=3?ord.find(i=>i!==carrierIndex):-1,fakeN=plan.type==='fake'?Math.max(1,Math.min(n-1,Math.round(n*.6))):0;
   const fakers=new Set(ord.filter(i=>i!==carrierIndex).slice(0,fakeN));
   for(let i=0;i<n;i++){const d=r(),e={site:plan.site,stages:[],delay:0,lurk:false,fakeGroup:false,walk:plan.walk,entry:false};
    if(i===lurker){e.lurk=true;e.stages=[{site:plan.other,frac:.8,until:plan.rotateAt}];e.delay=1+d*2;e.walk=true;}
    else if(plan.type==='rush'){e.delay=plan.executeAt*d;e.entry=d<.4;}
    else if(plan.type==='fake'&&fakers.has(i)){e.fakeGroup=true;e.stages=[{site:plan.other,frac:.9,until:plan.rotateAt}];e.delay=d*1.5;}
    else if(plan.type==='fake'){e.stages=[{site:plan.site,frac:.5,until:plan.rotateAt-2}];e.delay=1+d*3;e.walk=true;}
    else if(plan.type==='default'||plan.type==='slow'){const s=sites[Math.floor(r()*sites.length)];e.stages=[{site:s,frac:.35+r()*.3,until:plan.executeAt+d*3}];e.delay=d*2.5;}
    else if(plan.type==='split'){const s=i%2?plan.site:plan.other;e.stages=[{site:s,frac:i%2?.6:.45,until:plan.executeAt+d*2}];e.delay=d*2;}
    else {e.stages=[{site:plan.site,frac:.55+r()*.15,until:plan.executeAt+d*2}];e.delay=d*2;} // execute / lurk main
    // Not everyone leaves spawn on the buzzer: outside a rush some players linger (2-7 s: last buys, comms, utility first),
    // the rest leave a beat apart, and some walk the default to stay quiet (separate stream: the role draws are unchanged).
    if(plan.type!=='rush'&&!e.lurk){e.delay+=pace()<.25?2+pace()*5:.2+pace();if(plan.type==='default'||plan.type==='execute'||plan.type==='split')e.walk=e.walk||pace()<.3;}
    if(i===carrierIndex)e.delay=Math.min(e.delay,plan.type==='rush'?1.5:3);
    out[i]=e;}
  }else{
   // seats: every site keeps at least one anchor; extra bodies by setup
   const seat=[];for(let k=0;k<n;k++)seat.push(sites[k%sites.length]);
   if(plan.type==='stack'){for(let k=sites.length;k<n;k++)seat[k]=plan.stack;}
   for(let k=0;k<n;k++){const i=ord[k],d=r(),e={site:seat[k],stages:[],aggro:false,retake:false,rotator:d<plan.rotate*(k>=sites.length?1:.5),offAngle:r()<.35};
    if(plan.type==='retake'&&k>=sites.length){e.retake=true;e.rotator=true;e.stages=[{site:seat[k],frac:.4+r()*.2,until:999,from:'def'}];}
    if(plan.type==='aggro'&&(k===sites.length||k===sites.length+1&&d<.5)){e.aggro=true;e.stages=[{site:seat[k],frac:.3+r()*.15,until:plan.aggroAt,from:'atk'}];}
    out[i]=e;}
  }
  areas(plan,out,n,seed,atk,sites,carrierIndex);
  return out;
 }
 // ---- Team areas (bots-spread-1, user: "the opponent bots all just bunch up ... I just get jumped by the entire team") ----
 // A real team splits the map: defenders set up 2-1-2 / 1-3-1 / heavy-side / stack formations with an anchor on every
 // site, a mid player, a rotator, off-angle supports and sometimes an early info push; attackers default spread (entry +
 // trade partner on the plan's site, a map-control player through mid, a flank pair on the other side) and only group
 // for an execute / split / lurk hit, and even then in a line a few metres apart (stage `back`: metres short of the stage
 // point, so entry and trade partner never share a spot). Runs after the delays / walk draws above on its own stream, so
 // pacing (167ec76) is unchanged. Stage site 'mid' is the map's middle (the caller resolves it: midPoint below).
 // Every entry gains slot ('anchor' | 'support' | 'off' | 'mid' | 'rot' | 'push' | 'retake' | 'entry' | 'trade' | 'stack' |
 // 'control' | 'flank' | 'lurk' | 'fake' | 'rush') and the array gains .formation. rotator = may rotate on information
 // (anchors never do); who actually rotates is decided at the time (rotation(): only the nearest RESPOND.rotate).
 const GAP=3.5; // m between an entry and its trade partner (and down an execute line)
 const DFORM={2:{'2-1-2':[['anchor',0],['anchor',1],['mid'],['support',0],['support',1]],'1-3-1':[['anchor',0],['anchor',1],['mid'],['rot'],['push']],
   'heavy':[['anchor',0],['anchor',1],['mid'],['support','h'],['off','h']],'stack':[['anchor','x'],['anchor','y'],['support','x'],['off','x'],['support','x']],
   'retake':[['anchor',0],['anchor',1],['retake',0],['retake',1],['rot']],'aggro':[['anchor',0],['anchor',1],['mid'],['push'],['support','h']]},
  3:{'1-1-1-2':[['anchor',0],['anchor',1],['anchor',2],['rot'],['support','h']],'2-1-2':[['anchor',0],['anchor',1],['anchor',2],['support',0],['support',2]],
   '1-3-1':[['anchor',0],['anchor',1],['anchor',2],['support',1],['rot']],'stack':[['anchor','x'],['anchor','y'],['anchor','z'],['support','x'],['off','x']],
   'retake':[['anchor',0],['anchor',1],['anchor',2],['retake','h'],['rot']],'aggro':[['anchor',0],['anchor',1],['anchor',2],['push'],['support','h']]}};
 function areas(plan,out,n,seed,atk,sites,carrierIndex){
  const r=rng(((seed>>>0)^0x5bd1e995)>>>0),ord=[];for(let i=0;i<n;i++)ord.push(i);for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[ord[i],ord[j]]=[ord[j],ord[i]];}
  if(!n||!sites.length)return out;
  if(!atk){
   const F=DFORM[sites.length>=3?3:2]||DFORM[2];let name=plan.type;
   if(name==='standard'){const x=r();name=sites.length>=3?(x<.35?'1-1-1-2':x<.75?'2-1-2':'1-3-1'):(x<.45?'2-1-2':x<.75?'1-3-1':'heavy');}
   const form=F[name]||F[Object.keys(F)[0]];out.formation=name;
   const xi=Math.max(0,sites.indexOf(plan.stack)),others=sites.map((_,k)=>k).filter(k=>k!==xi),hi=Math.floor(r()*sites.length);
   const si=v=>v==='x'?xi:v==='y'?others[0]:v==='z'?(others[1]??others[0]):v==='h'?hi:typeof v==='number'?Math.min(v,sites.length-1):hi;
   for(let k=0;k<n;k++){const i=ord[k],e=out[i],f=form[k<form.length?k:form.length-2+(k-form.length)%2]||['support','h'],kind=f[0],S=sites[si(f[1])];
    e.slot=kind;e.stages=[];e.aggro=false;e.retake=false;e.site=S;
    if(kind==='anchor'){e.rotator=false;e.offAngle=false;}
    else if(kind==='support'){e.rotator=true;e.offAngle=true;}
    else if(kind==='off'){e.rotator=false;e.offAngle=true;}
    else if(kind==='mid'){e.rotator=true;e.offAngle=false;e.site=sites[Math.floor(r()*sites.length)];e.stages=[{site:'mid',frac:.85+r()*.15,until:999}];}
    else if(kind==='rot'){e.rotator=true;e.offAngle=false;e.site=sites[Math.floor(r()*sites.length)];e.stages=[{site:'mid',frac:.45+r()*.15,until:999}];}
    else if(kind==='push'){e.rotator=true;e.aggro=true;e.offAngle=false;e.site=sites[Math.floor(r()*sites.length)];e.stages=[{site:sites.length>=3?S:'mid',frac:.25+r()*.15,until:plan.aggroAt||15+r()*10,from:'atk'}];}
    else if(kind==='retake'){e.rotator=true;e.retake=true;e.offAngle=false;e.stages=[{site:S,frac:.4+r()*.2,until:999,from:'def'}];}}
   return out;
  }
  const X=plan.site,Y=plan.other&&plan.other!==X?plan.other:sites.find(s=>s!==X)||X,Z=sites.find(s=>s!==X&&s!==Y)||Y,t=plan.type,ex=plan.executeAt||0;
  if(t==='rush'){for(const e of out)e.slot='rush';out.formation='rush';return out;}
  // slot lists in priority order (a short team takes the first n)
  const L={default:[['entry',X],['trade',X],['control','mid'],['flank',Y],['flank2',sites.length>=3?Z:Y]],slow:null,
   execute:[['entry',X],['trade',X],['stack',X,2],['control','mid'],['stack',X,3]],
   split:[['entry',X],['trade',X],['control','mid'],['control2','mid'],['stack',X,2]],
   lurk:[['entry',X],['trade',X],['control','mid'],['stack',X,2]],
   fake:[['fake',Y,0],['fake',Y,1],['fake',Y,2],['entry',X],['trade',X]]};L.slow=L.default;
  const list=(L[t]||L.default).slice();out.formation=t==='default'||t==='slow'?(sites.length>=3?'2-1-1-1':'2-1-2'):t;
  const lurker=out.findIndex(e=>e.lurk);
  // the carrier plays the trade slot (behind the entry), the plan's lurker keeps its own stage
  const seq=ord.filter(i=>i!==lurker),slotOf=new Map();let li=0;
  if(carrierIndex>=0&&carrierIndex!==lurker){const k=list.findIndex(x=>x[0]==='trade');if(k>=0){slotOf.set(carrierIndex,list[k]);list.splice(k,1);}}
  for(const i of seq){if(slotOf.has(i))continue;slotOf.set(i,list[li++]||['stack',X,2+li]);}
  if(lurker>=0)out[lurker].slot='lurk';
  for(const [i,f] of slotOf){const e=out[i],kind=f[0],S=f[1],until=e.stages[0]?e.stages[0].until:ex+r()*2;e.slot=kind.replace(/2$/,'');if(kind==='entry')e.entry=true;
   if(kind==='fake'){e.fakeGroup=true;e.site=X;e.stages=[{site:S,frac:.9,until:plan.rotateAt||until,back:(f[2]||0)*GAP}];continue;}
   if(t==='fake'){e.stages=[{site:X,frac:.5,until:(plan.rotateAt||until)-2,back:kind==='trade'?GAP+.5:0}];continue;}
   e.site=X;
   if(kind==='entry')e.stages=[{site:X,frac:(t==='default'||t==='slow'?.45:.55)+r()*.12,until,back:0}];
   else if(kind==='trade')e.stages=[{site:X,frac:(t==='default'||t==='slow'?.45:.55)+r()*.12,until,back:GAP}];
   else if(kind==='stack')e.stages=[{site:X,frac:.55+r()*.12,until,back:(f[2]||2)*GAP}];
   else if(kind==='control'||kind==='control2')e.stages=[{site:'mid',frac:t==='split'?.85+r()*.1:.75+r()*.15,until,back:kind==='control2'?GAP:0,avoid:X,alt:Y}];
   else if(kind==='flank'||kind==='flank2')e.stages=[{site:S,frac:.4+r()*.15,until:until+(t==='default'||t==='slow'?2+r()*4:0),back:kind==='flank2'&&S===Y?GAP:0}];}
  // entry and trade partner share the stage point: the trade partner stands GAP m behind it (same frac)
  // (and an execute line behind them on the same point, each `back` GAP m further)
  const en=out.find(e=>e.slot==='entry'),g0=en&&en.stages[0];if(g0)for(const e of out){const g=e.stages[0];if(e!==en&&g&&(e.slot==='trade'||e.slot==='stack')&&g.site===g0.site){g.frac=g0.frac;delete g.pair;}}
  return out;
 }
 // A 'mid' stage with avoid / alt (attack map control): when the map's middle is the plan's own site (Haven / Lotus B is
 // the middle), the caller sends it toward alt instead, so map control never just joins the execute.
 // The map's middle for stage site 'mid': the site nearest the midpoint between the spawns when one is within 25 m of it
 // (Haven / Lotus B), otherwise that midpoint (the caller snaps it to its nav graph). sites {name: [x, y, z]}.
 function midPoint(sites,attacker,defender){const mx=(attacker[0]+defender[0])/2,mz=(attacker[2]+defender[2])/2,my=(attacker[1]+defender[1])/2;let best=null,bd=25;
  for(const k in sites){const c=sites[k],d=Math.hypot(c[0]-mx,c[2]-mz);if(d<bd){bd=d;best=c;}}return best?[best[0],best[1],best[2]]:[mx,my,mz];}
 // ---- Who answers a contact (bots-spread-1) ----
 // Not everyone collapses on the first contact: at most RESPOND.trade teammates go for a trade (the nearest ones that chose
 // to), at most RESPOND.push answer a gunshot by pushing it (one at a time per team), at most RESPOND.rotate defenders
 // rotate on information (the nearest rotation-eligible ones, after their own 1.5-4 s delay); everyone else holds their
 // area. A second trader takes the killer's spot GAP m to the side (a trade, not a two-man clump).
 // follow 4.5 (bots-human-2; was 3.6): with routes walked straight and no node-to-node weave or walk-backs (steerPoint) a rush
 // column no longer stretched by itself and ran ~4 m nose to tail (Bind rush rounds 3.7-4.0 m vs 4.7-5.2 m); players keep ~5 m.
 const RESPOND={trade:2,push:1,rotate:2,gap:GAP,delay:[1.5,4],follow:4.5,pass:4};
 // list: [{id, d}] -> Set of the ids of the `max` nearest (ties by id, so the pick is stable).
 function nearest(list,max){return new Set(list.slice().sort((a,b)=>a.d-b.d||(a.id<b.id?-1:a.id>b.id?1:0)).slice(0,Math.max(0,max)).map(c=>c.id));}
 // k-th trader's spot: the killer's position pushed GAP m sideways (alternating sides) from the line trader -> killer.
 function tradeSpot(k,ux,uz,kx,kz,out){const o=out||[0,0];if(!k){o[0]=kx;o[1]=kz;return o;}const dx=kx-ux,dz=kz-uz,l=Math.hypot(dx,dz)||1,s=(k%2?1:-1)*GAP*Math.ceil(k/2);o[0]=kx-dz/l*s;o[1]=kz+dx/l*s;return o;}
 // Trade spacing while walking: a teammate a few metres ahead on the same heading -> walk speed factor (1 = run). Keeps an
 // execute line ~RESPOND.follow m apart instead of nose-to-tail. mates: [[x, z, speed?], ...] (moving teammates only). A teammate
 // ahead at a walk (speed under RESPOND.pass m/s: a quiet walker, a lingerer) is overtaken, not queued behind: a line never
 // jams behind its slowest member (Breeze defender ramp: all five share one spawn exit).
 function follow(px,pz,vx,vz,mates){const l=Math.hypot(vx,vz);if(l<1e-6)return 1;const hx=vx/l,hz=vz/l;let k=1;for(const m of mates){const dx=m[0]-px,dz=m[1]-pz,d=Math.hypot(dx,dz);if(d<.3||d>RESPOND.follow||(m[2]!=null&&m[2]<RESPOND.pass))continue;const ahead=(dx*hx+dz*hz)/d;if(ahead>.6)k=Math.min(k,.55);}return k;}
 // ---- Economy ----
 // Team call for the round from every member's credits, the loss streak and the round number. A team on a win (lossStreak 0)
 // with BUYK.bonus+ average credits buys (lane-botfeel3): the pistol-round winners' bonus round is SMGs / shotguns / armour,
 // never a save - a save / eco is how a LOSING team builds to a full buy (132dc0e called 'eco' ~55 % for any 2500-3900 team).
 const BUYK={bonus:2400};
 function teamBuy(credits,lossStreak,round,rand,half=12){
  const n=credits.length||1,avg=credits.reduce((s,v)=>s+v,0)/n,low=Math.min(...credits);
  if(round===1||round===half+1)return 'pistol';
  if(avg>=3900&&low>=2900)return 'full';
  if(avg>=3900)return rand()<.6?'full':'half';
  if(!lossStreak&&avg>=BUYK.bonus)return 'half';
  if(avg>=2500)return rand()<.45?'half':lossStreak>=2?'force':'eco';
  if(lossStreak>=3&&rand()<.55)return 'force';
  return rand()<.15?'force':rand()<.75?'eco':'save';
 }
 // What one bot buys for the team call. Returns {weapon|null, side|null, armor:'heavy'|'light'|null}; weapon names as
 // the shop has them. def: defending (Operator / Odin / Judge more likely). A full call that leaves this bot short of a rifle
 // (under 2900) buys from the half-buy shop - the best gun it can afford - not heavy armour on a Classic (lane-botfeel3).
 function buyFor(call,credits,P,rand,def){if(call==='full'&&credits<2900)call='half';
  const out={weapon:null,side:null,armor:null};let c=credits;const take=(k,n,p)=>{if(c>=p){out[k]=n;c-=p;return true;}return false;};
  if(call==='pistol'){const x=rand();if(x<.4)take('armor','light',400);else if(x<.65)take('side','Ghost',500);else if(x<.8)take('side','Sheriff',800);else if(x<.9)take('side','Frenzy',450);else take('side','Bandit',600);return out;}
  if(call==='save'){if(c>=3400&&rand()<.3)take('side','Sheriff',800);return out;}
  if(call==='eco'){const x=rand();if(x<.35)take('side','Sheriff',800);else if(x<.6)take('side','Ghost',500);else if(x<.75)take('weapon','Stinger',1100);else if(x<.85)take('side','Bandit',600);if(rand()<.5)take('armor','light',400);return out;}
  if(call==='force'||call==='half'){const x=rand();
   if(x<.3)take('weapon','Spectre',1600);else if(x<.5)take('weapon','Bulldog',2050);else if(x<.62)take('weapon',def?'Judge':'Stinger',def?1850:1100);else if(x<.72)take('weapon','Marshal',950);else if(x<.82)take('weapon','Ares',1600);else take('weapon','Spectre',1600);
   take('armor',c>=1000+(call==='half'?400:0)?'heavy':'light',c>=1000?1000:400);return out;}
  // full
  const x=rand(),awp=(def?.16:.08)+P.patience*.08;
  if(c>=5700&&x<awp){take('weapon','Operator',4700);}else if(def&&c>=4200&&x<awp+.05)take('weapon','Odin',3200);else{const y=rand();take('weapon',y<.5?'Vandal':y<.9?'Phantom':'Warden',2900);}/* Warden 10 % of rifle buys (inferred: a newer, less picked rifle; no published pick rate used) */
  if(!take('armor','heavy',1000))take('armor','light',400);if(c>=800&&rand()<.25)take('side',rand()<.5?'Sheriff':'Ghost',rand()<.5?800:500);
  return out;
 }
 // ---- Reactions ----
 // A teammate died at dist metres: trade (push the killer), fall back, or hold. Returns 'trade' | 'fallback' | 'hold'. Within
 // 10 m most go (65-95 % by aggression), farther out about half, past TRADE.range m nobody.
 function onMateDeath(P,rand,dist,alive,foes){if(dist>TRADE.range)return 'hold';let t=.45+P.aggression*.5+(alive>=3?.1:0)-(dist>10?.25:0),fb=P.patience*.5;/* bots-human-3: foes (optional: enemies alive) - a team a man down gives ground more (fall-back share up, taken from holding; the trade share is kept: fewer trades clumped the Haven attackers, test-bot-spread), one a man up swings on the trade; foes absent = as before */if(foes!=null){const n=alive-foes;if(n<0){const k=Math.min(2,-n);fb+=.1*k;}else if(n>0)t+=.06*Math.min(2,n);t=clamp(t,.1,.97);}/* lane-botfeel2: a mate close to the death nearly always swings for the trade (was aggression*.8 + .15: 7 of 16 mates 4 m away went) */const x=rand();return x<t?'trade':x<t+fb?'fallback':'hold';}
 // A sound heard (gunshot / running footsteps): 'turn' (face it, keep going), 'hold' (stop and hold that angle) or 'push'.
 function onSound(P,rand,kind,dist){const x=rand();if(kind==='shot'&&dist<20&&x<P.aggression*.35)return 'push';return x<P.patience*.6?'hold':'turn';}
 // ---- Utility timing ("use utility before entry") ----
 // Which utility a bot wants right now for the round plan. Pure; the caller supplies what the bot knows:
 // ctx {atk, plan (attackPlan/defensePlan), role (this bot's roles() entry), rt (round seconds since the buy phase),
 //      siteDist (m to the plan / held site), otherDist (m to plan.other, fakes), planted, spikeDist (m),
 //      threat (attacker side: an enemy seen / heard within 12 m of the planted Spike or defusing it),
 //      info (defender: attackers seen / heard at this bot's site in the last 8 s), used (utility casts this round)}
 // Returns null or {phase, want: ability types in order, aim}: phase 'entry' (smokes / flashes / recon before the
 // execute; rush: right away, only if the plan said utility first), 'fake' (the fake group's utility at the other site just
 // before it rotates), 'post' (mollies / traps on the Spike when a defender comes for it, a wall over it last), 'delay'
 // (defenders slow / burn / wall off the push on their site: Sage Slow Orb then Barrier Orb, Phoenix Hot Hands then Blaze), 'retake' (defenders flash / recon the planted site before going in). aim: 'site' | 'other' |
 // 'spike' | 'info'. Lurkers stay quiet. The ability itself (charges, values, effect) is the caller's existing logic.
 // ---- Utility classes (bots-human-5) ----
 // A plan asks for a CLASS of utility, never for one agent's ability: 'smoke', 'flash', 'slow', 'stun' (a concuss), 'wall' (a
 // sight blocker), 'fire' (a damage-over-time zone), 'shock' / 'frag' (a burst at a point), 'recon' / 'drone' (a reveal), 'trap',
 // 'turret', 'heal', 'pull' (a hold + slow), 'decoy' (a sound), 'self' (mobility / a self buff the agent's own kit path drives).
 // UTILT is every agent's C / Q / E as [class, reach m]; utilClass / utilReach read it, and the server's planUtility and the
 // page's offline executor both use THOSE, so a bot casts the smoke / stun / reveal its plan asks for whatever its kit calls it.
 // Before this table the wish lists (below) named the 12 original agents' types and the 18 added agents' abilities carried their
 // kit names ('cove', 'mpulse', 'prowler', 'snapbite', ...), which no wish list ever asked for: those bots planned utility all
 // round and never cast it (work/probe_bot_utility.cjs, Ascent seed 3: 484 utility intents, 4 casts).
 const UTIL_REACH={smoke:14,wall:15,flash:25,slow:15,stun:15,fire:13,shock:40,frag:16,recon:30,drone:20,trap:12,turret:30,heal:20,pull:15,decoy:14,self:0};
 const UTILT={
  Jett:{c:['smoke'],q:['updraft'],e:['dash']},Phoenix:{c:['wall'],q:['fire'],e:['flash']},Sova:{c:['drone'],q:['shock'],e:['recon',40]},
  Sage:{c:['wall'],q:['slow'],e:['heal']},Reyna:{c:['flash',20],q:['heal'],e:['self']},Omen:{c:['self'],q:['flash'],e:['smoke',40]},
  Killjoy:{c:['fire'],q:['trap'],e:['turret']},Raze:{c:['drone'],q:['frag',8],e:['frag']},Skye:{c:['heal'],q:['drone'],e:['flash']},
  Breach:{c:['fire'],q:['flash'],e:['stun',25]},Cypher:{c:['trap'],q:['smoke',10],e:['recon',20]},Chamber:{c:['trap'],q:['self'],e:['self']},
  Astra:{c:['pull'],q:['stun'],e:['smoke',20]},Brimstone:{c:['self'],q:['fire'],e:['smoke',25]},Clove:{c:['heal'],q:['fire',15],e:['smoke']},
  Harbor:{c:['stun'],q:['wall',20],e:['wall']},Miks:{c:['stun'],q:['heal'],e:['smoke',16]},Viper:{c:['fire'],q:['smoke',16],e:['wall',25]},
  Hush:{c:['slow'],q:['flash'],e:['pull']},Iso:{c:['wall'],q:['slow'],e:['self']},Neon:{c:['wall'],q:['stun'],e:['self']},
  Waylay:{c:['slow'],q:['self'],e:['self']},Yoru:{c:['decoy'],q:['flash'],e:['self']},Fade:{c:['drone'],q:['slow'],e:['recon',20]},
  Gekko:{c:['fire'],q:['drone'],e:['flash']},'KAY/O':{c:['frag'],q:['flash'],e:['stun',20]},Tejo:{c:['drone'],q:['frag'],e:['frag',30]},
  Deadlock:{c:['wall'],q:['trap'],e:['slow']},Veto:{c:['wall',18],q:['fire',15],e:['trap',10]},Vyse:{c:['fire'],q:['wall'],e:['flash',20]}};
 const UTIL={entry:['smoke','flash','recon','drone','stun','shock','fire','frag','slow','wall','pull'],entryFirst:['flash','drone','recon','smoke','stun','shock','frag','slow'],
  fake:['smoke','flash','recon','stun','frag','slow'],
  post:['fire','frag','turret','trap','slow','shock','stun','wall'],postSmoke:['smoke','flash','stun','shock','slow','wall'],peek:['flash','stun','shock','fire','slow','drone','recon','frag','pull'],delay:['slow','fire','wall','smoke','stun','flash','trap','shock','frag','recon'],retake:['flash','recon','drone','stun','smoke','shock','slow','wall','frag']};
 // the class of one of an agent's keys ('c' | 'q' | 'e') and the distance (m) it can put that utility at
 function utilClass(agent,key){const T=UTILT[agent],e=T&&T[key];return e?e[0]:null;}
 function utilReach(agent,key){const T=UTILT[agent],e=T&&T[key];return e?(e[1]||UTIL_REACH[e[0]]||13):13;}
 function utility(P,ctx){
  const used=ctx.used||0,pl=ctx.plan,e=ctx.role||{};
  if(ctx.atk){
   // post-plant (lane-botutil): the defuse started -> molly / grenade the Spike (the defuser sits on it); a defender only coming
   // -> smoke / flash its way in (aim 'threat': the caller's seen / heard spot of it, else the Spike), no molly into an empty Spike
   if(ctx.planted)return used<3&&ctx.threat&&ctx.spikeDist<16?ctx.defusing?{phase:'post',want:UTIL.post,aim:'spike'}:{phase:'post',want:UTIL.postSmoke,aim:'threat'}:null;
   if(!pl||e.lurk||!(ctx.rt>=0))return null;
   if(e.fakeGroup)return used<1&&pl.rotateAt&&ctx.rt>=pl.rotateAt-6&&ctx.rt<pl.rotateAt&&ctx.otherDist<30?{phase:'fake',want:UTIL.fake,aim:'other'}:null;
   const at=pl.type==='rush'?0:Math.max(0,pl.executeAt-3),inWin=ctx.rt>=at&&ctx.siteDist<30&&ctx.siteDist>6;
   if(pl.utilFirst&&used<2&&inWin)return {phase:'entry',want:e.entry||(P&&P.aggression>.7)?UTIL.entryFirst:UTIL.entry,aim:'site'};
   // bots-human-5: the last entry call was DROPPED (no charge for the class it wanted, or the point was out of reach - a smoke
   // 20 m off), so it asks again while the execute is still opening: an execute that opens with one smoke and nothing else is
   // five bots walking in. At most two re-tries (ctx.peekTries), so a bot whose kit has nothing left does not loop.
   if(pl.utilFirst&&used<3&&inWin&&ctx.peekOk===false&&ctx.peekTries<2)return {phase:'entry',want:e.entry||(P&&P.aggression>.7)?UTIL.entryFirst:UTIL.entry,aim:'site'};
   return peekCall(ctx,used);
  }
  if(ctx.planted)return used<2&&ctx.spikeDist<26&&ctx.spikeDist>7?{phase:'retake',want:UTIL.retake,aim:'spike'}:peekCall(ctx,used);
  if(used<2&&ctx.info&&ctx.siteDist<28)return {phase:'delay',want:UTIL.delay,aim:'info'};
  if(used<3&&ctx.info&&ctx.siteDist<28&&ctx.peekOk===false&&ctx.peekTries<2)return {phase:'delay',want:UTIL.delay,aim:'info'}; // as the entry re-try above: the delay cast was dropped
  return peekCall(ctx,used);
 }
 // ---- Utility like a player (lane-botutil) ----
 // Before a peek: a contact (ctx.contact {d m, age s}: the enemy this bot last saw / heard, out of sight now) lost UTILX.peek.age
 // s ago within UTILX.peek.min..max m is flashed / stunned / shocked before the re-peek (a player who just lost an enemy round
 // a corner throws a flash over it and swings), up to 3 casts a round. Nothing known: nothing thrown (no utility into empty space).
 // teamGap(times, now, kind): times = the team's recent cast times (s); a mate cast under UTILX.gap s ago, or UTILX.burst casts
 // inside UTILX.win s, holds the next one (players call and stagger: smoke, then the flash a second later, not five at once);
 // self casts (UTILX.self) never wait. fightCast(kind, ctx {dist, hurt, peek}): what still does something mid-fight (the enemy
 // already sees this bot): a molly / slow / stun / shock / grenade within its reach (UTILX.fight m), the Jett dash / Updraft;
 // a smoke only to get out hurt, a flash only as a pop on the first sight (ctx.peek); never a heal, recon, drone, trap or turret.
 // flashOnSight: share of first sightings that still get that pop flash (was 25 % offline).
 const UTILX={gap:1.2,win:3,burst:2,self:['self','dash','updraft','heal','leer','dismiss','teleport','headhun'],
  peek:{min:5,max:24,age:[.4,4],used:3},fight:{fire:13,slow:15,stun:20,shock:40,grenade:16,satchel:8,dash:99,updraft:99},flashOnSight:.1};
 function peekCall(ctx,used){const c=ctx.contact,K=UTILX.peek;if(!c||used>=K.used||!(c.d>=K.min&&c.d<=K.max&&c.age>=K.age[0]&&c.age<=K.age[1]))return null;return {phase:'peek',want:UTIL.peek,aim:'contact'};}
 function teamGap(times,now,kind){if(kind&&UTILX.self.includes(kind))return true;let n=0;for(const t of times||[]){const a=now-t;if(!(a>=0)||a>UTILX.win)continue;if(a<UTILX.gap)return false;n++;}return n<UTILX.burst;}
 function fightCast(kind,ctx){ctx=ctx||{};if(kind==='smoke')return !!ctx.hurt;if(kind==='flash')return !!ctx.peek;const R=UTILX.fight[kind];return R!=null&&!(ctx.dist>R);}
 // ---- Spike play ----
 // Valorant Spike: 45 s fuse, 7 s defuse, progress kept at the 3.5 s half when a defender lets go after it.
 const SPIKE={fuse:45,defuse:7,half:3.5};
 // Where the carrier plants this round, relative to the site centre (the caller turns it into a plantable spot):
 // 'default' (the usual spot, within 2 m of the centre), 'safe' (2.5-5.5 m toward the attackers' entrance, out of the
 // retake's sight), 'open' (2.5-5.5 m toward the defenders' side, in sight of the post-plant spots). side: -1..1 sideways
 // share. Patient bots lean safe.
 // A plant spot must lie PLANT.in m+ inside the plant zone (lane-botfeel3): a carrier walks an exact goal to ~1 m short of it,
 // and a spot on the zone's edge left it standing just outside - not planting, not walking - all round. plantDeep(inZone, x, z)
 // -> how many of the PLANT.ring points PLANT.in m around (x, z) are in the zone (-1: (x, z) itself is not); deep = PLANT.ring.length.
 const PLANT={in:1.1,ring:[[1,0],[.7071,.7071],[0,1],[-.7071,.7071],[-1,0],[-.7071,-.7071],[0,-1],[.7071,-.7071]]};
 function plantDeep(inZone,x,z){if(!inZone(x,z))return -1;let k=0;for(const q of PLANT.ring)if(inZone(x+q[0]*PLANT.in,z+q[1]*PLANT.in))k++;return k;}
 function plantSpot(rand,P){const x=rand(),p=P?P.patience:.5,ws=.3*(.6+p*.8),kind=x<.42?'default':x<.42+ws?'safe':'open';return {kind,r:kind==='default'?rand()*2:2.5+rand()*3,side:rand()*2-1};}
 // Post-plant crossfire for n attackers: angles (rad) around the Spike, 0 = from the Spike toward the attackers' side, spread
 // over ~125 degrees so two of them cross any defuser, each at its own range: close (5-9 m, on site) or far (11-17 m, off the
 // site, playing time). One far player from three up, sometimes two; seeded per round. Returns [{ang, r, far}].
 function postPlant(n,rand){const out=[],span=2.2,base=(rand()-.5)*.6,ang=[];for(let i=0;i<n;i++)ang.push(n<2?base:base-span/2+span*i/(n-1));
  for(let i=n-1;i>0;i--){const j=Math.floor(rand()*(i+1));[ang[i],ang[j]]=[ang[j],ang[i]];}
  const far=new Set(),nf=n>=3?1+(rand()<.4?1:0):n===2&&rand()<.5?1:0;while(far.size<nf)far.add(Math.floor(rand()*n));
  for(let i=0;i<n;i++){const f=far.has(i);out.push({ang:ang[i]+(rand()-.5)*.25,r:f?11+rand()*6:5+rand()*4,far:f});}return out;}
 // A defender after the plant. ctx {left: s on the fuse, eta: s to reach the Spike, half: the defuse is already at half,
 //  mates: living defenders (self included), enemies: living attackers, grouped: mates within 12 m (self excluded),
 //  seen: attackers seen / heard / shooting near the Spike in the last 3 s, at: on the Spike (can defuse), tapped: faked once}
 // -> {act, style}: 'save' (no time: eta + defuse beats the fuse, or badly outnumbered with little time: keep the gun),
 //  'wait' (alone with time to spare: hold off the site until a mate joins, retake together), 'go' (retake now),
 //  on the Spike 'defuse' with style 'ninja' (nobody seen: just defuse), 'stick' (half done or no time to fight first: keep
 //  defusing under fire), 'tap' (attackers around and time to spare: tap the defuse to bait a peek, once), or 'clear'
 //  (attackers around and time to spare: fight first).
 // bug 9 ("bots rush a planted Spike without checking likely enemy positions"): attackers alive, nobody seen, time to spare -> on the
 //  Spike first 'clear' / 'check' for RETAKE_CLEAR.t s (ctx.clear: s spent within 8 m of the Spike with no contact) before a ninja defuse.
 const RETAKE_CLEAR={t:2.5,slack:3};
 function retake(P,rand,ctx){const need=ctx.eta+(ctx.half?SPIKE.half:SPIKE.defuse),slack=ctx.left-need;
  // no attacker alive (all died after the plant): nothing to clear, wait for or fake against - go straight on and stick the defuse
  // (a stale sighting / sound from before the last kill must not hold it off; save only when even a straight run cannot make it)
  if(ctx.enemies===0){if(ctx.at)return {act:'defuse',style:'stick'};return slack<-.25&&!ctx.half?{act:'save',style:null}:{act:'go',style:null};}
  if(ctx.at){if(slack<-.25&&!ctx.half)return {act:'save',style:null};if(!ctx.seen&&!ctx.half&&slack>RETAKE_CLEAR.slack&&(ctx.clear||0)<RETAKE_CLEAR.t)return {act:'clear',style:'check'};if(!ctx.seen)return {act:'defuse',style:'ninja'};if(ctx.half||slack<2.5)return {act:'defuse',style:'stick'};
   if(!ctx.tapped&&slack>4&&rand()<.3+(P?P.aggression:.5)*.4)return {act:'defuse',style:'tap'};return {act:'clear',style:null};}
  if(slack<-.25)return {act:'save',style:null};
  if(ctx.enemies>=ctx.mates+2&&slack<6&&(P?P.patience:.5)>.35)return {act:'save',style:null};
  if(ctx.mates>1&&ctx.grouped<1&&ctx.enemies>0&&slack>8)return {act:'wait',style:null};
  return {act:'go',style:null};}
 // An attacker after the plant. ctx {left: s on the fuse, defusing: a defender is on the Spike, dt: defuse seconds done,
 //  eta: s to reach the Spike}: 'hide' (the fuse beats any defuse now, even from half: stay out of sight, keep the gun),
 //  'stop' (a defuse that can still finish and this bot gets there first: go stop it), 'hold' (play the post-plant spot).
 function postPlay(P,ctx){const prog=ctx.defusing?ctx.dt:ctx.dt>=SPIKE.half?SPIKE.half:0,rem=SPIKE.defuse-prog;if(ctx.left<rem-.1)return 'hide';if(ctx.defusing&&ctx.eta<rem)return 'stop';return 'hold';}
 // Destroyable enemy utility a bot shoots down when no enemy is in sight (server spike.js shootUtility, offline index.html
 // xUtilShoot). c = [{kind, d: m to it, los: a clear line, blocking: (barrier) it stands across the bot's way}] -> the one
 // to shoot, or null. Threats first: an incoming Boom Bot, a Lockdown, a Turret that can fire on the bot, then the trap /
 // information devices near it (Alarmbot, Trademark, Trapwire, Spycam), a Nanoswarm it found; a Sage Barrier only when it
 // blocks the bot's route (blocking) and is close: a barrier off to the side is walked around, not shot.
 const SHOOT_UTIL={wingman:{range:20,pri:5},hunter:{range:20,pri:6},boombot:{range:15,pri:6},lockdown:{range:30,pri:5},turret:{range:30,pri:4},alarmbot:{range:12,pri:3},trademark:{range:12,pri:3},trapwire:{range:12,pri:3},spycam:{range:20,pri:2},owl:{range:20,pri:2},nanoswarm:{range:8,pri:1},barrier:{range:14,pri:0,block:true}};
 function shootUtility(c){let best=null,bs=-Infinity;for(const x of c||[]){const S=SHOOT_UTIL[x&&x.kind];if(!S||!x.los||!(x.d<=S.range)||(S.block&&!x.blocking))continue;const sc=S.pri*100-x.d;if(sc>bs){bs=sc;best=x;}}return best;}

 // Jett Tailwind for bots (server spike.js botUtility and the offline index.html xBJett share it). The first E arms it at
 // the entry (an entry bot's utility when a fight starts, wiki Tailwind v7.04: 1 s windup, 7.5 s window); the armed dash is
 // kept to get OUT of the fight, not spent at once: after a kill in the window (the entry is done), when hurt (under 50 HP
 // or 30+ lost since arming), or with under 0.6 s of the window left while still fighting (the charge is lost unused).
 // c = {armed: windup over, hp, hp0: hp when armed, kills: kills since arming, left: window seconds left} -> reason or null.
 // tailwindKeys: dash keys relative to a look at the enemy: backwards and to one side (out of its line of fire).
 const TAILWIND={hp:50,lost:30,last:.6};
 function tailwindDash(c){if(!c||!c.armed)return null;if(c.kills>0)return 'kill';if(c.hp<TAILWIND.hp||c.hp0-c.hp>=TAILWIND.lost)return 'hurt';if(c.left<TAILWIND.last)return 'expiring';return null;}
 function tailwindKeys(rand){return {f:-1,s:rand()<.5?-1:1};}
 // ---- Buy phase: bots mill around spawn, then line up at the spawn barrier (server bots.js buyMill, offline
 // work/bot_variety_runtime.js xbbTick). The barrier = the side's spawn walls (vendor/spawn-barriers.cjs pieces: vertical
 // panels in the spawn's real exits, {ax, az, bx, bz, nx, nz: unit normal into spawn, tx, tz: unit along, len}); every
 // player and bot collides with them while the buy phase runs. Bots walk only on BUY_AREA: the spawn's own connected nav
 // region reached without crossing a wall, every node BUY.margin+ from every wall, so a route can never lead through one;
 // standing spots sit BUY.depth inside the wall line on its spawn side (0.5-0.65 m clear of the 0.3 m-thick slab's face: a 0.4 m
 // capsule never touches it; was .55-.7 with the 0.1 m slab) and BUY.gap apart.
 const BUY={margin:.5,depth:[.65,.8],gap:.9,peek:[.3,.55],wander:[1.5,6],run:4.6};
 function buyOri(ax,az,bx,bz,cx,cz){return Math.sign((bx-ax)*(cz-az)-(bz-az)*(cx-ax));}
 // nearest wall to (x, z) -> {w: the piece, d: metres, t: metres along it, inside: on its spawn side} | null
 function buyNear(walls,x,z){let best=null;for(const w of walls||[]){const t=Math.max(0,Math.min(w.len,(x-w.ax)*w.tx+(z-w.az)*w.tz)),d=Math.hypot(w.ax+w.tx*t-x,w.az+w.tz*t-z);if(!best||d<best.d)best={w,d,t,inside:(x-w.ax)*w.nx+(z-w.az)*w.nz>=0};}return best;}
 // the step a -> b crosses (or touches) a wall -> the piece | null
 function buyCross(walls,ax,az,bx,bz){for(const w of walls||[]){const p=buyOri(w.ax,w.az,w.bx,w.bz,ax,az),q=buyOri(w.ax,w.az,w.bx,w.bz,bx,bz);if((p||q)&&p*q<=0&&buyOri(ax,az,bx,bz,w.ax,w.az)*buyOri(ax,az,bx,bz,w.bx,w.bz)<=0)return w;}return null;}/* a step that ends or starts on the wall line counts (nav nodes can sit exactly on it) */
 // ok(i): the node is playable. -> {f: Uint8Array flags, list: node ids} (empty when start is not inside)
 function buyArea(nodes,adj,start,walls,ok){
  const f=new Uint8Array(nodes.length),list=[],inside=i=>{const n=buyNear(walls,nodes[i][0],nodes[i][2]);return (!n||n.d>=BUY.margin)&&(!ok||ok(i));};
  if(start==null||start<0||!inside(start))return {f,list};f[start]=1;list.push(start);
  for(let k=0;k<list.length;k++){const a=nodes[list[k]];for(const j of adj[list[k]])if(!f[j]&&inside(j)&&!buyCross(walls,a[0],a[2],nodes[j][0],nodes[j][2])){f[j]=1;list.push(j);}}
  return {f,list};}
 // A* inside the area; cost(i): extra metres for entering node i (a node whose capsule touches a prop), may be omitted.
 // lag lane 2026-11-09: the buy-phase A* was the page's top allocation site (perf_match_profile Ascent 5v5: 52 % of the page's
 // sampled heap, ~260 KB / frame in all): two Maps, a Set, an [id, score] pair per heap push and an array per destructuring
 // swap, every time a bot's buy-phase goal changed. Now typed scratch per nav (WeakMap, as BotRoutes' repath scratch), only
 // the touched entries reset: same pushes, pops, comparisons and tie order -> the same routes (work/test_buyroute_equivalence.cjs).
 const buyScr=new WeakMap();
 function buyRoute(nodes,adj,area,a,b,cost){
  if(a<0||b<0||!area.f[a]||!area.f[b])return [];if(a===b)return [a];
  const n=nodes.length;let S=buyScr.get(nodes);if(!S||S.n!==n){S={n,g:new Float64Array(n),gs:new Uint8Array(n),done:new Uint8Array(n),prev:new Int32Array(n).fill(-1),T:[],tn:0,HI:[],HS:[]};buyScr.set(nodes,S);}
  S.tn=0;try{return buySearch(S,nodes,adj,area.f,a,b,cost);}finally{const T=S.T,gs=S.gs,done=S.done,prev=S.prev;for(let k=0;k<S.tn;k++){const i=T[k];gs[i]=0;done[i]=0;prev[i]=-1;}} // a throwing cost() leaves no stale scratch
 }
 // the search itself: heap and heuristic inline (no closure gets a double, so nothing is boxed per relaxed edge)
 function buySearch(S,nodes,adj,f,a,b,cost){
  const g=S.g,gs=S.gs,done=S.done,prev=S.prev,T=S.T,HI=S.HI,HS=S.HS,bx=nodes[b][0],bz=nodes[b][2];let hn=0,tn=0;
  T[tn++]=a;g[a]=0;gs[a]=1;HI[0]=a;HS[0]=Math.hypot(nodes[a][0]-bx,nodes[a][2]-bz);hn=1;S.tn=tn;
  while(hn){const i=HI[0];hn--;if(hn){HI[0]=HI[hn];HS[0]=HS[hn];let k=0;for(;;){let c=k*2+1;if(c>=hn)break;if(c+1<hn&&HS[c+1]<HS[c])c++;if(HS[c]>=HS[k])break;const ti=HI[c],ts=HS[c];HI[c]=HI[k];HS[c]=HS[k];HI[k]=ti;HS[k]=ts;k=c;}}
   if(done[i])continue;done[i]=1;if(i===b){const p=[];for(let k=b;k>=0;k=prev[k])p.push(k);return p.reverse();}
   const L=adj[i],ni=nodes[i],gi=g[i];
   for(let e=0;e<L.length;e++){const j=L[e];if(!f[j]||done[j])continue;const nj=nodes[j],c=gi+Math.hypot(ni[0]-nj[0],ni[2]-nj[2])+Math.abs(ni[1]-nj[1])*.2+(cost?cost(j):0);
    if(!(gs[j]&&g[j]<=c)){if(!gs[j]&&prev[j]<0){T[tn++]=j;S.tn=tn;}g[j]=c;gs[j]=1;prev[j]=i;
     let k=hn++;HI[k]=j;HS[k]=c+Math.hypot(nj[0]-bx,nj[2]-bz);while(k){const q=(k-1)>>1;if(HS[q]<=HS[k])break;const ti=HI[q],ts=HS[q];HI[q]=HI[k];HS[q]=HS[k];HI[k]=ti;HS[k]=ts;k=q;}}}}
  return [];}
 // Where a planned route (node ids from spawn toward the bot's first round goal) leaves spawn: the first step that
 // crosses one of the walls -> {x, y, z, dx, dz, w} with (x, z) the crossing, w the wall and (dx, dz) the unit heading
 // out along the route (always some way out through the wall, never back into spawn), or null when it never crosses.
 function buyExit(nodes,path,walls){
  if(!path||path.length<2)return null;
  for(let k=1;k<path.length;k++){const a=nodes[path[k-1]],b=nodes[path[k]],w=buyCross(walls,a[0],a[2],b[0],b[2]);if(!w)continue;
   const da=(a[0]-w.ax)*w.nx+(a[2]-w.az)*w.nz,db=(b[0]-w.ax)*w.nx+(b[2]-w.az)*w.nz,t=da/((da-db)||1),x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t,y=a[1]+(b[1]-a[1])*t;
   let m=k,acc=0;while(m+1<path.length&&acc<5){const p=nodes[path[m]],q=nodes[path[m+1]];acc+=Math.hypot(q[0]-p[0],q[2]-p[2]);m++;}
   const f=nodes[path[m]];let dx=f[0]-x,dz=f[2]-z,l=Math.hypot(dx,dz);if(l<.5){dx=-w.nx;dz=-w.nz;l=1;}dx/=l;dz/=l;
   // at least 0.4 of the heading points out through the wall (-n)
   let o=-(dx*w.nx+dz*w.nz);if(o<.4){const al=dx*w.tx+dz*w.tz,s=Math.sign(al||1)*Math.sqrt(1-.16);dx=-w.nx*.4+w.tx*s;dz=-w.nz*.4+w.tz*s;}
   return {x,y,z,dx,dz,w};}
  return null;}
 // A standing spot just inside that wall: BUY.depth in from it on its spawn side, shifted along it in 0.5 m steps
 // (alternating sides, seeded) until it is free and BUY.gap from every spot a teammate took: the front row within 2.25 m of
 // the exit, a second row 0.75 m behind it (staggered half a step, like players stacking in a doorway), then wider; a
 // spot whose nearest wall is nearer than BUY.depth (a corner where two walls meet) is skipped. ok(x, z) -> [floorY,
 // node] where a capsule may stand and walk to from its area node, else null.
 function buySpot(exit,walls,taken,rand,ok){
  const w=exit.w,depth=BUY.depth[0]+rand()*(BUY.depth[1]-BUY.depth[0]),side=rand()<.5?-1:1,t0=(exit.x-w.ax)*w.tx+(exit.z-w.az)*w.tz;
  for(const [row,reach] of [[0,9],[1,9],[0,40],[1,40],[2,40],[3,40]]){const dn=depth+row*.75;
   for(let i=0;i<=reach;i++){const t=t0+(i?Math.ceil(i/2)*(i%2?side:-side):0)*.5+(row%2)*.25*side;if(t<-.5||t>w.len+.5)continue;const x=w.ax+w.tx*t+w.nx*dn,z=w.az+w.tz*t+w.nz*dn;
    if(taken.some(q=>Math.hypot(q[0]-x,q[2]-z)<BUY.gap))continue;const nr=buyNear(walls,x,z);if(nr&&(nr.d<depth-1e-6||!nr.inside&&nr.d<1.5))continue;const r=ok(x,z);if(!r)continue;return {p:[x,r[0],z],node:r[1]};}}
  return null;}
 // A short wander target inside spawn: an area node BUY.wander m away, 1.2 m+ from every wall, clear of the points
 // teammates stand on or walk to (avoid), ok(i) when given (not a node inside a prop). -> node id or -1.
 function buyWander(nodes,area,from,rand,avoid,walls,ok){
  /* the area can be a whole buy-phase zone (Valorant's, thousands of nodes): draw from the nodes in wander range */
  const L=area.list.filter(i=>{const d=Math.hypot(nodes[i][0]-from[0],nodes[i][2]-from[1]);return d>=BUY.wander[0]&&d<=BUY.wander[1];});if(!L.length)return -1;
  for(let k=0;k<24;k++){const i=L[Math.floor(rand()*L.length)],n=nodes[i];const nr=buyNear(walls,n[0],n[2]);if(nr&&nr.d<1.2)continue;if((ok&&!ok(i))||avoid.some(a=>Math.hypot(a[0]-n[0],a[1]-n[2])<1.4))continue;return i;}
  return -1;}
 // When the bot's first goal lies inside its own buy-phase area (a defender's own site: Valorant's defender zone covers
 // the sites), it does not line up at a wall: it walks there and holds. path: node ids from spawn toward the goal; the
 // hold spot = the goal (the path's last node, which must be inside the area), stepped back along the path until okAt(x, z, y)
 // -> [floorY, node] and BUY.gap from every taken spot, never past a node bad(i) on the way. -> {p: [x, y, z], node, face: [dx, dz] along the path} | null.
 function buyHold(nodes,path,area,walls,taken,okAt,bad){
  if(!path||!path.length||!area.f[path[0]]||!area.f[path[path.length-1]])return null;/* only a goal inside the area */let k=0;while(k+1<path.length&&area.f[path[k+1]]&&!(bad&&bad(path[k+1])))k++;/* not past a node a capsule cannot stand on (bad: a prop / door corner) */
  for(let m=k;m>=0;m--){const n=nodes[path[m]];if(taken.some(q=>Math.hypot(q[0]-n[0],q[2]-n[2])<BUY.gap*1.4))continue;const nr=buyNear(walls,n[0],n[2]);if(nr&&nr.d<1.2)continue;const r=okAt(n[0],n[2],n[1]);if(!r)continue;
   const a=nodes[path[Math.max(0,m-3)]],b=nodes[path[Math.min(path.length-1,m+3)]];let dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);if(l<.3){dx=0;dz=-1;l=1;}
   return {p:[n[0],r[0],n[2]],node:r[1],face:[dx/l,dz/l]};}
  return null;}
 // One bot's buy-phase schedule (seeded): it stands at its spawn spot (the buy menu), walks a few short legs around spawn
 // with pauses and look-arounds (more for patient players), then walks to its barrier spot, timed so it arrives with a
 // margin (cautious players earlier), faces out along its route and makes small peeks along the barrier until it drops.
 function buyNew(P,rand){const ag=P&&P.aggression!=null?P.aggression:.5,pa=P&&P.patience!=null?P.patience:.5;
  return {mode:'shop',t:0,until:.4+rand()*1.5+pa*.6,legs:Math.floor(1+rand()*2.2+pa*.9),leg:0,legT:0,margin:2.5+(1-ag)*3+rand()*2.5,walkLeg:false,
   goal:null,look:null,lookAt:0,sway:rand()*6.283,peekAt:1.2+rand()*2.5,peekSide:rand()<.5?-1:1,peekT:0,rand};}
 // c: {dt, left: buy seconds left, pos: [x, z], spot: [x, y, z] | null, face: [fx, fz] (out along the route),
 //     wander(): [x, y, z] | null, free(x, z): a peek target is clear}. -> {goal: [x, y, z] | null, walk, face: [fx, fz] | null
 // (null: face along the walk)}. Modes: shop -> mill <-> pause -> go -> wait <-> peek / hold.
 function buyTick(st,c){
  st.t+=c.dt;const r=st.rand,px=c.pos[0],pz=c.pos[1],sp=c.spot,dS=sp?Math.hypot(sp[0]-px,sp[2]-pz):0,eta=dS*(dS>8?1.8:1)/BUY.run+.8/* a far spot (a whole zone away, around corners): the route is up to ~1.8x the straight line */,late=!!sp&&c.left<=eta+st.margin;
  const around=()=>{if(st.t>=st.lookAt||!st.look){const a=(r()-.5)*Math.PI*1.6,f=c.face||[0,-1],b=Math.atan2(f[0],f[1])+a;st.look=[Math.sin(b),Math.cos(b)];st.lookAt=st.t+.7+r()*1.4;}return st.look;};
  if(st.mode==='shop'){if(st.t>=st.until||late)st.mode='mill';else return {goal:null,walk:false,face:around()};}
  if((st.mode==='mill'||st.mode==='pause')&&(late||st.leg>=st.legs)){st.mode=sp?'go':'idle';st.goal=null;}
  if(st.mode==='pause'){if(st.t<st.until)return {goal:null,walk:false,face:around()};st.mode='mill';}
  if(st.mode==='mill'){
   if(!st.goal){st.goal=c.wander();st.legT=0;st.walkLeg=r()<.3;if(!st.goal){st.leg=st.legs;st.mode=sp?'go':'idle';}}
   if(st.goal){st.legT+=c.dt;const d=Math.hypot(st.goal[0]-px,st.goal[2]-pz);
    if(d<.5||st.legT>5){st.leg++;st.goal=null;st.mode='pause';st.until=st.t+.5+r()*1.7;st.lookAt=0;return {goal:null,walk:false,face:around()};}
    return {goal:st.goal,walk:st.walkLeg,face:null};}}
  if(st.mode==='idle'||!sp)return {goal:null,walk:false,face:around()};
  if(st.mode==='go'){if(dS<.12){st.mode='wait';st.peekAt=st.t+1+r()*2.5;}else return {goal:sp,walk:dS<1.1,face:dS<1.5?c.face:null};}
  const f=c.face||[0,-1],sw=.12*Math.sin(st.t*.9+st.sway),fa=Math.atan2(f[0],f[1])+sw,face=[Math.sin(fa),Math.cos(fa)];
  if(st.mode==='peek'){st.peekT+=c.dt;const d=Math.hypot(st.goal[0]-px,st.goal[2]-pz);if(d<.12||st.peekT>.9){st.mode='hold';st.until=st.t+.25+r()*.6;}else return {goal:st.goal,walk:true,face};}
  if(st.mode==='hold'){if(st.t<st.until)return {goal:null,walk:false,face};st.mode='wait';st.peekAt=st.t+1.4+r()*3;}
  // wait: back onto the spot when drifted, otherwise a small peek along the barrier now and then
  if(dS>.2)return {goal:sp,walk:true,face};
  if(st.t>=st.peekAt&&c.left>1.2){st.peekAt=st.t+1.4+r()*3;const o=st.peekSide*(BUY.peek[0]+r()*(BUY.peek[1]-BUY.peek[0])),q=[sp[0]+o,sp[1],sp[2]];st.peekSide=-st.peekSide;
   if(c.free(q[0],q[2])){st.mode='peek';st.goal=q;st.peekT=0;return {goal:q,walk:true,face};}}
  return {goal:null,walk:false,face};}
 // walking past a teammate: push the move away from anyone closer than 1.2 m (others: [[x, z]]) -> out [vx, vz] (unit or 0)
 function buySep(px,pz,others,vx,vz,out){let ax=vx,az=vz;for(const o of others){const dx=px-o[0],dz=pz-o[1],d=Math.hypot(dx,dz);if(d>=1.2||d<1e-6)continue;const k=(1.2-d)*3/d;ax+=dx*k;az+=dz*k;}
  const l=Math.hypot(ax,az);out[0]=l>1e-6?ax/l:0;out[1]=l>1e-6?az/l:0;return out;}
 // steering target along a route (node ids, drained as they are reached) and then the exact goal -> out [x, z]
 function buyNext(nodes,route,px,pz,gx,gz,out){
  while(route.length&&Math.hypot(nodes[route[0]][0]-px,nodes[route[0]][2]-pz)<.45)route.shift();
  if(!route.length||Math.hypot(gx-px,gz-pz)<1){out[0]=gx;out[1]=gz;return out;}
  const n=nodes[route[0]];out[0]=n[0];out[1]=n[2];return out;}
 // ---- Perception (bots-perception-2): what a bot can know. No omniscience: an enemy is SEEN only inside the bot's view
 // cone (VALORANT's fixed 103 deg horizontal hip FOV, plus the body's half-width at that range) with a clear line of sight
 // (the caller's ray: map, smokes, walls), and HEARD only by what VALORANT lets a player hear: running footsteps inside the
 // minimap sound circle (~30 m; walking and crouching are silent), gunshots across the map (suppressed Ghost / Spectre /
 // Phantom only within 40 m), ability casts within 30 m. Both feed a per-bot memory of last-known positions (a heard one
 // placed with an error that grows with range); the bot looks at / hunts / pre-aims those, never at where an enemy really is.
 const SENSE={fov:103*Math.PI/180,step:30,shot:150,shotSup:40,cast:30,near:2,sup:{Ghost:1,Spectre:1,Phantom:1},
  mem:{seen:6,heard:4},glance:3,hunt:10,repeek:2,repeekAng:.3,ear:.08,react:{shot:35}};
 // off: rad between where the bot looks and the enemy's bearing (any sign / wrap); dist: m (pads the cone by the body's half-width).
 function inView(off,dist){return Math.abs(wrapA(off))<=SENSE.fov/2+(dist>0?Math.atan(.3/Math.max(.5,dist)):0);}
 // kind 'step' | 'shot' | 'cast' | 'near' (anyone within 2 m), weapon: the shooter's gun (suppressed guns carry 40 m).
 function audible(kind,dist,weapon){if(!(dist>=0))return false;if(kind==='step')return dist<=SENSE.step;if(kind==='shot')return dist<=(SENSE.sup[weapon]?SENSE.shotSup:SENSE.shot);if(kind==='cast')return dist<=SENSE.cast;return dist<=SENSE.near;}
 // Sound REACTIONS (stop and hold / turn / push, onSound) use the same hearing model, server botSense = offline xHear /
 // xbvSound: running footsteps and casts as far as they are audible (30 m), gunshots only within SENSE.react.shot (35 m; a
 // fight across the map goes into memory, it does not stop a bot; a suppressed gun's 40 m carry is past that anyway).
 function reactR(kind,weapon){if(kind==='shot')return Math.min(SENSE.react.shot,SENSE.sup[weapon]?SENSE.shotSup:SENSE.shot);if(kind==='step')return SENSE.step;if(kind==='cast')return SENSE.cast;return SENSE.near;}
 function reacts(kind,dist,weapon){return dist>=0&&dist<=reactR(kind,weapon)&&audible(kind,dist,weapon);}
 // Where a heard sound seems to be: the true spot off by up to SENSE.ear x range (stereo: direction is decent, range is not).
 // n1, n2: two noise draws in [0, 1) from the caller's own deterministic source.
 function earSpot(sx,sz,lx,lz,n1,n2){const d=Math.hypot(sx-lx,sz-lz),e=d*SENSE.ear*n1,a=n2*Math.PI*2;return [sx+Math.cos(a)*e,sz+Math.sin(a)*e];}
 // Memory: {c: {enemyId: {x, y, z, t, kind: 'seen' | 'heard', seenT}}}. memNote keeps the newest contact per enemy (a heard
 // one never overwrites a fresher sighting); memBest is the freshest live contact (seen ones last SENSE.mem.seen s, heard
 // SENSE.mem.heard s, or maxAge), ties to the nearer; memForget on a kill / death.
 function memNew(){return {c:{}};}
 function memNote(m,id,x,y,z,t,kind){const c=m.c[id]||(m.c[id]={t:-1e9});if(kind!=='seen'&&c.kind==='seen'&&t-c.t<.5)return c;c.x=x;c.y=y;c.z=z;c.t=t;c.kind=kind;if(kind==='seen')c.seenT=t;return c;}
 function memForget(m,id){if(m&&m.c)delete m.c[id];}
 function memBest(m,now,px,pz,maxAge){let best=null,bs=Infinity;if(!m)return null;for(const id in m.c){const c=m.c[id],age=now-c.t,lim=maxAge!=null?maxAge:c.kind==='seen'?SENSE.mem.seen:SENSE.mem.heard;if(!(age>=0&&age<=lim))continue;const sc=age+Math.hypot(c.x-px,c.z-pz)*.02;if(sc<bs){bs=sc;best=c;best.id=id;}}return best;}
 // A re-peek: the enemy shows up again within SENSE.repeek s of being seen, at about the bearing the bot still holds (its
 // crosshair stayed on that spot) -> the fight starts pre-aimed. bearing / lastBearing: rad in the caller's yaw convention.
 function repeek(c,now,bearing,lastBearing){return !!c&&c.seenT!=null&&now-c.seenT<=SENSE.repeek&&Math.abs(wrapA(bearing-lastBearing))<=SENSE.repeekAng;}
 // Line of sight is checked every tick a bot shoots: a burst never keeps going at an enemy that has left its sight. A
 // glimpse shorter than the reaction (>= 200 ms) is never shot at; visibleFor (s of unbroken sight) >= reactionS gates the
 // trigger, so a 100 ms jiggle cannot be four-shot.
 function mayFire(visibleFor,reactionS,losNow){return !!losNow&&visibleFor>=Math.max(REACT[0],reactionS||0);}
 // Fire-rate cap: never faster than the gun (Vandal 9.75 rounds/s). Returns the earliest next shot time.
 function nextShot(t,rate){return t+1/Math.max(.1,rate||1);}
 // Reloading like a player (lane-botfeel): never in the enemy's sight - back off toward where it peeked from (reloadSpot: the
 // newest spot of its unseen trail RELOAD.min..RELOAD.back m away: the corner is between them again), else straight away from
 // the enemy (turned up to 90 deg to the first free side when a wall is behind) - and no re-peek mid-reload: unsighted with a
 // remembered enemy within RELOAD.hold m it holds the angle until the magazine is back. The Spike carrier keeps its path.
 // st {reloading, seen, contactD (m, the freshest remembered enemy), carrier}.
 const RELOAD={back:10,hold:25,min:1.5,step:.25,keep:12,probe:1,turn:[0,.785,-.785,1.571,-1.571]};
 function reloadPlay(st){if(!st||!st.reloading)return null;if(st.seen)return 'back';if(!st.carrier&&st.contactD!=null&&st.contactD<RELOAD.hold)return 'hold';return null;}
 // unseen trail T: [[x, z, t], ...] newest last, one point per RELOAD.step s while the bot sees no one, the last RELOAD.keep kept
 function trailNote(T,x,z,t){const L=T.length?T[T.length-1]:null;if(L&&t-L[2]<RELOAD.step&&t>=L[2])return T;if(T.length>=RELOAD.keep){const o=T.shift();o[0]=x;o[1]=z;o[2]=t;T.push(o);}else T.push([x,z,t]);return T;}
 function reloadSpot(T,x,z){if(!T)return null;for(let i=T.length-1;i>=0;i--){const q=T[i],d=Math.hypot(q[0]-x,q[1]-z);if(d>=RELOAD.min)return d<RELOAD.back?q:null;}return null;}
 // unit world direction (x, z) of the back-off from (x, z): toward the spot (cx, cz) when 0.4..RELOAD.back m away, else away from
 // the enemy at (tx, tz); free(x, z) (optional): the first of away / +-45 / +-90 deg whose point RELOAD.probe m out is free
 function reloadBack(x,z,cx,cz,tx,tz,free){if(cx!=null&&cz!=null){const ex=cx-x,ez=cz-z,l=Math.hypot(ex,ez);if(l>.4&&l<RELOAD.back)return [ex/l,ez/l];}const ax=x-tx,az=z-tz,l=Math.hypot(ax,az)||1,ux=ax/l,uz=az/l;
  if(free)for(const a of RELOAD.turn){const c=Math.cos(a),s=Math.sin(a),vx=ux*c-uz*s,vz=ux*s+uz*c;if(free(x+vx*RELOAD.probe,z+vz*RELOAD.probe))return [vx,vz];}return [ux,uz];}
 // Trading like a player (lane-botfeel2; a8c64fa offline 5v5: 10.5-15 % of deaths traded within 3 s, real teams trade far
 // more). A teammate dies: the mates who go for the trade (onMateDeath / RESPOND.trade, from up to TRADE.range m) go for the
 // KILLER - the killfeed names it and the shots placed it, so they know its spot (a 'heard' memory: they come round the
 // corner pre-aimed on it, not on the enemy nearest the body) - and swing it wide right away (peek ctx.trade). The killer's
 // next fight inside TRADE.focus s of its kill starts TRADE.lag s late (reaction ctx.postKill): its eyes are still on the body
 // and the spray resetting, which is the window a trade lives in. Pure; the callers keep their own kill stamps.
 const TRADE={range:18,focus:1.5,lag:[.08,.16]};
 // Moving quietly (lane-botfeel2): out of a fight, with an enemy it knows of (seen / heard: its memory, never the real
 // position) within WALK.range m, a bot shift-walks - silent footsteps, as players do near a known enemy - instead of running
 // at it. Not while it sees the enemy (the fight's own movement), runs a trade, swings wide, carries the Spike, or the clock
 // forces a run (rush: a post-plant stop / late retake, the caller decides).
 // st {contactD (m to the freshest remembered enemy, null: none), see, trading, wide, carrier, rush}.
 const WALK={range:16};
 function quiet(st){if(!st||st.see||st.trading||st.wide||st.carrier||st.rush)return false;return st.contactD!=null&&st.contactD<WALK.range;}
 // Ultimates (bug lane 2026-11-03, user: "the bots aren't using their ultimates"). One decision for the server bots and the
 // page's offline bots: with the ult charged, which situation calls for it. 'enemy': an enemy in sight inside the agent's
 // band (Blade Storm / Empress / Run It Back / Rolling Thunder / a long Tour De Force are fight ults); 'mem': no enemy
 // in sight, a remembered one (seen / heard within ULTX.memAge s; never the real position) inside the band (Hunter's Fury
 // and Seekers reach round corners, Rolling Thunder goes through walls, Run It Back before a re-peek, the Showstopper (1.4 s)
 // and Tour De Force (2.3 s) equipped behind cover before the re-peek: drawn mid-fight the bot died holding them); 'mateCorpse' (Sage:
 // a dead teammate within ULTX.corpse.Sage m (a seen enemy does not block it: the real kit only needs a dead ally) - lane-adad: 15 -> 25 m, a Sage walks across a site to a
 // body when nothing is in sight; at 15 m a lost-to-chaos round had bodies 20-30 m off for seconds and no rez); 'foeCorpse' (Cypher: a dead enemy close by); 'spike' (Killjoy: Lockdown
 // on a planted Spike it plays around; Omen: From the Shadows to a far planted Spike on a retake; 'mem' for Omen = behind
 // a remembered enemy 20-60 m off, the flank; Killjoy 'mem' = Lockdown on a site / choke a remembered enemy holds; Phoenix
 // 'mem' up to 25 m = Run It Back before the peek; Skye's Seekers find a remembered enemy up to 50 m off; Jett 'mem' up to
 // 25 m = Blade Storm drawn behind cover before the re-peek - lane-adad: with the faster first-sight aim a close fight is over
 // before the 0.45-1.3 s hesitation and the offline Jetts never cast).
 // s {see, dist, memD, memAge, planted, atk, spikeD, mateCorpseD, foeCorpseD}. Pure.
 // Raze's Showstopper is a fight ult like Breach's Rolling Thunder - the same band a seen enemy opens it (bots-human-5: it had a
 // 'mem' band only, so a Raze bot fired its rocket at a remembered spot and never at the enemy in front of it)
 const ULTX={delay:[.45,1.3],memAge:6,see:{Jett:[0,25],Reyna:[0,30],Phoenix:[0,30],Breach:[9,38],Raze:[6,35],Chamber:[30,70]},
  mem:{Jett:[0,25],Sova:[8,60],Skye:[4,50],Breach:[10,38],Phoenix:[0,25],Raze:[6,35],Chamber:[10,60],Omen:[20,60],Killjoy:[8,30]},corpse:{Sage:25,Cypher:16},kj:30,omen:[28,95]};
 function ultCall(agent,s){if(!s)return null;const S=ULTX.see[agent];if(S&&s.see&&s.dist>=S[0]&&s.dist<=S[1])return 'enemy';
  const M=ULTX.mem[agent];if(M&&!s.see&&s.memD!=null&&s.memAge<=ULTX.memAge&&s.memD>=M[0]&&s.memD<=M[1])return 'mem';
  if(agent==='Sage'&&s.mateCorpseD!=null&&s.mateCorpseD<=ULTX.corpse.Sage)return 'mateCorpse';
  if(agent==='Cypher'&&!s.see&&s.foeCorpseD!=null&&s.foeCorpseD<=ULTX.corpse.Cypher)return 'foeCorpse';
  if(agent==='Killjoy'&&s.planted&&s.spikeD!=null&&s.spikeD<=ULTX.kj)return 'spike';
  if(agent==='Omen'&&!s.see&&s.planted&&!s.atk&&s.spikeD!=null&&s.spikeD>=ULTX.omen[0]&&s.spikeD<=ULTX.omen[1])return 'spike';
  return null;}
 // Human timing: the same call has to hold for a drawn ULTX.delay before the cast (a player sees the moment, decides,
 // presses X); a different call or none restarts it. st {k, at} per bot; rnd() draws the delay (called once per new call).
 function ultReady(st,t,want,rnd){if(!st)return false;if(!want){st.k=null;return false;}
  if(st.k!==want){st.k=want;const r=typeof rnd==='function'?rnd():.5;st.at=t+ULTX.delay[0]+clamp(r,0,1)*(ULTX.delay[1]-ULTX.delay[0]);return false;}return t>=st.at;}
 // ==== Playing like a person, not a script (bots-human-2, user 2026-11-15: "make them play more like humans instead of like
 // bots"). Measured on all-bot matches (server DM Ascent, 18 bot-minutes; the page's offline DM) before these: ====
 // ---- Object permanence ----
 // A player who loses sight of the enemy it is fighting for a moment - the enemy runs past a post or a railing, behind a box
 // edge, or the player's own strafe takes it behind one - keeps its eyes where that enemy's motion says it is and keeps the
 // fight going: when the enemy shows again it fires, no new reaction. Before, every tick out of sight ended the fight, so each
 // glimpse cost a fresh 200-350 ms reaction and flick: 55 % of server sightings lasted < 0.3 s and half the gaps were
 // < 0.5 s - two bots crossing a railing ran at each other for 2.5 s without a shot.
 // SIGHT.keep: this bot's window (s) for holding a fight through an occlusion (under the 0.5 s of the glimpse rule: a 100 ms
 // glimpse every 0.6 s is still never shot); SIGHT.lead: the last seen motion is carried on at most this long; a re-sighting
 // within SIGHT.near[0] + SIGHT.near[1] x distance m of that carried-on spot is the same fight. An enemy that shows up
 // elsewhere - a jiggle peeker back at the edge it pulled away from, one that turned round - is a surprise: a new fight (the
 // re-peek reaction on a held angle, repeek(), still applies). The bot never shoots while it cannot see (the callers).
 const SIGHT={keep:[.24,.4],lead:.4,near:[.6,.025]};
 function seeded(P,salt){return rng((((P&&P.seed)>>>0)^salt)>>>0);}
 function sightKeep(P){if(P&&P._sk!=null)return P._sk;const r=seeded(P,0x0b5e7a1d),k=SIGHT.keep[0]+r()*(SIGHT.keep[1]-SIGHT.keep[0]);if(P)P._sk=k;return k;}
 // L {t, x, z, vx, vz}: the last sighting -> [x, z] where the enemy should be at time t (its motion carried on)
 function sightAt(L,t,out){const o=out||[0,0],e=clamp(t-L.t,0,SIGHT.lead);o[0]=L.x+(L.vx||0)*e;o[1]=L.z+(L.vz||0)*e;return o;}
 const SA_=[0,0];
 function sightSame(L,t,x,z,dist){if(!L)return false;const p=sightAt(L,t,SA_);return Math.hypot(x-p[0],z-p[1])<=SIGHT.near[0]+SIGHT.near[1]*(dist||0);}
 // ---- Where the eyes go off-fight ----
 // A player on its way keeps the crosshair on its own way (the next corner it clears) and turns to a sound only when the sound
 // matters to it: one VIEW.hear m or nearer, any while it stands and listens, an enemy it saw. A fight behind walls across
 // the map is noted (memory, hunting), not stared at while it runs somewhere else; nor does a moving player look back more
 // than VIEW.back rad off its way at anything farther than VIEW.close m but an enemy it saw VIEW.seen s ago. Once its eyes are
 // on a contact they stay VIEW.hold s unless another is VIEW.swap x as far. Looking at a sound that has no corner to watch goes
 // at VIEW.calm x its flick speed and acceleration (calm(P): it looks, it does not snap); corners - of its way, a held angle, a
 // known enemy's way in - are pre-aimed as players do, at its own hand speed. Before (server DM): the view went to the freshest
 // contact within 45 m - every nearby gunshot - at full flick speed: 4-6 % of calm time turning faster than 6 rad/s, 7-11 % of
 // running spent looking more than 90 deg off its way.
 // VIEW.corner: a corner it checks is a spot it keeps corner.hold s (its yaw following that spot as it walks), then re-picks
 // (server bots.js cornerLook); a re-pick within corner.same rad keeps the old spot. A longer hold went stale on a moving bot:
 // where its route leaves sight moves as it walks (pre-aim at first sight while moving 44 -> 26 % within 10 deg at 0.6 s).
 const VIEW={calm:[.4,.55],hear:20,back:1.75,close:8,seen:1.5,hold:.8,swap:.6,near:12,corner:{hold:.25,same:0}};
 function calmK(P){if(P&&P._ck!=null)return P._ck;const r=seeded(P,0x6c1a5e11),k=VIEW.calm[0]+r()*(VIEW.calm[1]-VIEW.calm[0]);if(P)P._ck=k;return k;}
 // the same hand at a slower pace (rate and acceleration x k): a derived personality for turnStep, cached per pace
 function paced(P,key,k){if(!P)return P;const c=P['_'+key];if(c)return c;const a=turnAcc(P),C=Object.assign({},P,{turn:(P.turn||10)*k});C._acc=a*k;C['_'+key]=C;return P['_'+key]=C;}
 function calm(P){return paced(P,'calm',calmK(P));}
 // m: memory; ctx {moving, hx, hz: unit direction it moves (world x / z), cur: the contact id it watches, since: when its eyes
 // went there, maxD} -> the contact to look at, or null
 function glance(m,now,px,pz,ctx){if(!m)return null;ctx=ctx||{};let best=null,bs=Infinity,cur=null;const mv=!!ctx.moving,hl=Math.hypot(ctx.hx||0,ctx.hz||0),maxD=ctx.maxD||45;
  for(const id in m.c){const c=m.c[id],age=now-c.t;if(!(age>=0&&age<=SENSE.glance))continue;const dx=c.x-px,dz=c.z-pz,d=Math.hypot(dx,dz);if(!(d>.8&&d<maxD))continue;
   const fresh=c.kind==='seen'&&age<=VIEW.seen;if(mv&&c.kind!=='seen'&&d>VIEW.hear)continue;
   if(mv&&!fresh&&d>VIEW.close&&hl>1e-6&&(dx*ctx.hx+dz*ctx.hz)/(d*hl)<Math.cos(VIEW.back))continue;
   c.id=id;if(ctx.cur!=null&&String(id)===String(ctx.cur))cur=c;const sc=age+d*.02;if(sc<bs){bs=sc;best=c;}}
  if(cur&&best&&best!==cur&&now-(ctx.since||0)<VIEW.hold&&!(Math.hypot(best.x-px,best.z-pz)<Math.hypot(cur.x-px,cur.z-pz)*VIEW.swap))return cur;
  return best;}
 function urgent(c,now,d){return !!c&&((c.kind==='seen'&&now-c.t<=VIEW.seen)||d<=VIEW.near);}
 // ---- Who to go after ----
 // The freshest contact (memBest), but a player committed to one keeps going for it while it is fresh (SENSE.hunt) and only
 // drops it for another HUNT.swap x as far - not for every gunshot across the map (the route flipped with each new sound) -
 // and a spot it reached (HUNT.reach m) with nobody there is checked: passed over until news of that enemy comes in.
 // cur: the id it hunts now; ok(c) (optional): a contact it can go to at all (a TDM spawn room it cannot enter: no). -> contact | null.
 const HUNT={swap:.6,reach:3};
 function hunt(m,now,px,pz,cur,ok){if(!m)return null;let best=null,bs=Infinity,keep=null;
  for(const id in m.c){const c=m.c[id],age=now-c.t;if(!(age>=0&&age<=SENSE.hunt))continue;const d=Math.hypot(c.x-px,c.z-pz);if(d<HUNT.reach)c.chk=c.t;if(c.chk===c.t||(ok&&!ok(c)))continue;
   c.id=id;const sc=age+d*.02;if(sc<bs){bs=sc;best=c;}if(cur!=null&&String(id)===String(cur))keep=c;}
  if(keep&&best&&best!==keep&&!(Math.hypot(best.x-px,best.z-pz)<Math.hypot(keep.x-px,keep.z-pz)*HUNT.swap))return keep;
  return best;}
 // ---- Reloading out of a fight (= the page's offline bots, work/bot_ammo_runtime.js xbAmTick) ----
 // Never while it sees an enemy (an empty magazine excepted: the callers reload that at once, mid-duel too); after a kill once
 // out of sight RELOAD_AT.kill[0] s with RELOAD_AT.kill[1] of the magazine gone; low (<= RELOAD_AT.low left) after
 // RELOAD_AT.cover s out of sight; anything missing in a lull of RELOAD_AT.lull s. Each at the bot's own pace j (0.8-1.2), so
 // a team does not reload in lockstep. Before, the server's bots reloaded only an empty magazine: they walked into the next
 // fight with what the last spray left and reloaded in it.
 // st {mag, full, quiet: s since it last saw an enemy, killed: it got a kill since its last reload, j} -> reason | null
 const RELOAD_AT={kill:[.25,.2],low:.35,cover:.6,lull:3};
 function reloadPace(P){if(P&&P._rp!=null)return P._rp;const r=seeded(P,0x2e10ad55),k=.8+r()*.4;if(P)P._rp=k;return k;}
 function reloadCall(st){if(!st||!(st.full>0)||!(st.mag<st.full))return null;if(st.mag<=0)return 'empty';const q=st.quiet||0,j=st.j||1;if(!(q>0))return null;
  if(st.killed&&q>=RELOAD_AT.kill[0]*j&&(st.full-st.mag)/st.full>=RELOAD_AT.kill[1])return 'kill';
  if(q>=RELOAD_AT.cover*j&&st.mag/st.full<=RELOAD_AT.low)return 'low';
  if(q>=RELOAD_AT.lull*j)return 'lull';return null;}
 // ---- Not backing out of a fight it has not fought ----
 // A bot that likes a longer range (an anchor 16-32 m, a support 11-20 m) stepped back from any enemy closer than that the
 // moment it saw it - before its reaction was over - out of the line it saw it on; the enemy, doing the same, lost it too, and
 // both re-peeked: two bots 8 m apart swapping 0.3 s glimpses for 5 s without a shot. A player first shoots (or is shot), and
 // only then gives ground. engaged: s into the fight; shot: it has fired in this fight.
 const BACK={after:.8};
 function backOff(engaged,shot){return !!shot&&engaged>=BACK.after;}
 // ---- Hops ----
 // Players jump now and then on the way - nothing to jump over, just a habit - some a lot, some never; the bots never did
 // (0 jumps in 18 bot-minutes). HOP.none of bots never hop, the rest HOP.rate[0..1] hops a minute of free running (aggressive
 // players more), never two within HOP.gap s; the caller allows it only on a clear straight of HOP.run m+ with no enemy
 // known close (a hop is loud and spoils the first shot).
 const HOP={none:.35,rate:[.6,3],gap:4,run:4};
 function hopRate(P){if(P&&P._hop!=null)return P._hop;const r=seeded(P,0x40b2c7e9),x=r(),ag=clamp(P&&P.aggression!=null?P.aggression:.5,0,1),k=x<HOP.none?0:(HOP.rate[0]+(x-HOP.none)/(1-HOP.none)*(HOP.rate[1]-HOP.rate[0]))*(.7+.6*ag);if(P)P._hop=k;return k;}
 function hop(P,rand,dt){const k=hopRate(P)/60;return k>0&&rand()<k*Math.max(0,dt||0);}
 // ---- Lane choice and human prefire (bots-human-4: "freedom, preaiming, playing smart") ----
 // laneChoice: on top of the team plan's role (areas / roles), one bot may take its own lane: an attacker on a default / slow
 // plan weighs the plan's site (aggressive) against the others (patient: information first); a defender who is not the last
 // body on its site may hold forward of it (from the attackers' side, aggression) or play mid for a while, then fall back to
 // its site at its own commit time. Always keeps every site's anchors (c.anchors = bodies seated on this bot's site that are
 // not already off it, this bot included; < 2 -> stays; c.swaps / c.mids / c.fwds = lanes the team already has: at most 1 site swap,
 // 1 mid player, 1 forward holder per site), never the carrier, an aggro / retake / rotator / fake / lurk role.
 // c {atk, type, site (the role's), stage (its staged site | null), planSite, sites, load ({site: teammates staged there, this bot not counted}), anchors, carrier, slot}; rand: its own stream
 // -> null (keeps the plan) or {kind, site?, stage?, why}.
 const LANE={maxSwaps:1,maxMid:1,maxFwd:1,atkPlans:{default:1,slow:1},defPlans:{standard:1,stack:1},fwd:{p:[.1,.5],frac:[.28,.48],until:[14,34]},mid:{frac:[.55,.8],until:[16,36],w:.45}, site:{ag:1.5,pa:1.5,base:.6,crowd:1,peel:[8,16]}};
 function laneChoice(P,rand,c){
  if(!c||c.carrier)return null;const ag=clamp(P.aggression==null?.5:P.aggression,0,1),pa=clamp(P.patience==null?.5:P.patience,0,1),x1=rand(),x2=rand(),x3=rand(),x4=rand();
  if(c.atk){if(!LANE.atkPlans[c.type]||!c.stage||!c.sites||c.sites.length<2)return null;const w={},ld=c.load||{};for(const s of c.sites)w[s]=(s===c.planSite?LANE.site.base+ag*LANE.site.ag:LANE.site.base+pa*LANE.site.pa)/(1+(ld[s]||0)*LANE.site.crowd);/* fewer bodies already staged there -> likelier: a lane is a way to spread, not to pile onto the plan's site */
   const pick=pickW(()=>x1,w);if(pick===c.stage||(c.swaps||0)>=LANE.maxSwaps)return null;/* peel: s after the role's last hold (bots.js puts the lane there, not in the team's staging) */return {kind:'site',site:pick,peel:LANE.site.peel[0]+x2*(LANE.site.peel[1]-LANE.site.peel[0]),why:ag>pa?'aggressive':'patient'};}
  if(!LANE.defPlans[c.type]||c.stage||(c.anchors||0)<2)return null;
  const p=clamp(LANE.fwd.p[0]+ag*.4-pa*.15,LANE.fwd.p[0],LANE.fwd.p[1]);if(x1>=p)return null;
  const mid=x2<LANE.mid.w/(LANE.mid.w+.6+ag);if(mid?(c.mids||0)>=LANE.maxMid:(c.fwds||0)>=LANE.maxFwd)return null;/* one body per lane: the team does not clump on the same forward / mid spot */
  if(mid)return {kind:'mid',stage:{site:'mid',frac:LANE.mid.frac[0]+x3*(LANE.mid.frac[1]-LANE.mid.frac[0]),until:LANE.mid.until[0]+x4*(LANE.mid.until[1]-LANE.mid.until[0])},why:'mid'};
  return {kind:'fwd',stage:{site:c.site,frac:LANE.fwd.frac[0]+x3*(LANE.fwd.frac[1]-LANE.fwd.frac[0]),until:LANE.fwd.until[0]+x4*(LANE.fwd.until[1]-LANE.fwd.until[0]),from:'atk'},why:'forward'};
 }
 // prefireCall: a human clearing an angle where it heard / saw an enemy a moment ago sometimes shoots it before the enemy
 // shows (a prefire) - from what it knows only: a remembered contact (age <= window s) whose corner it is about to clear
 // ('contact': the crosshair is already on that corner, 2.5-14 m of it), or a held angle with a fresh sound in front of it
 // (3-30 m; 'hold': rarer). c {kind, age (s), aimErr (rad: crosshair off the corner / sound), dist (m), seen, moving, cool, busy, armed};
 // rand: a draw stream seeded per bot and contact (one decision per memory, not per tick) -> null or {shots, dur, delay}.
 const PREFIRE={window:5,p:{contact:.12,hold:.04},seenK:1.3,cool:8,dist:{contact:[2.5,14],hold:[3,30]},aim:{contact:.1,hold:.35},shots:[2,5],dur:[.12,.4],delay:[0,.12]};
 function prefireCall(P,rand,c){
  if(!c||c.busy||c.cool||!c.armed||!(c.age>=0&&c.age<=PREFIRE.window))return null;
  const hold=c.kind==='hold';if(!(c.aimErr<=PREFIRE.aim[hold?'hold':'contact']))return null;
  const D=PREFIRE.dist[hold?'hold':'contact'];if(!(c.dist>=D[0]&&c.dist<=D[1]))return null;
  const ag=clamp(P.aggression==null?.5:P.aggression,0,1),p=PREFIRE.p[hold?'hold':'contact']*(.5+ag)*(c.seen?PREFIRE.seenK:1)*(1-.3*clamp(P.patience==null?.5:P.patience,0,1));
  if(rand()>=p)return null;const n=PREFIRE.shots[0]+Math.floor(rand()*(PREFIRE.shots[1]-PREFIRE.shots[0]+1));
  return {shots:n,dur:PREFIRE.dur[0]+rand()*(PREFIRE.dur[1]-PREFIRE.dur[0]),delay:PREFIRE.delay[0]+rand()*(PREFIRE.delay[1]-PREFIRE.delay[0])};
 }
 return {hash,rng,clamp,pickW,REACT,personality,reaction,crosshair,crosshairAt,firePattern,peek,attackPlan,defensePlan,roles,teamBuy,buyFor,BUYK,onMateDeath,onSound,ATTACK,DEFENSE,utility,UTIL,UTILX,UTILT,UTIL_REACH,utilClass,utilReach,teamGap,fightCast,turnStep,trackLag,wrapA,SPIKE,plantSpot,PLANT,plantDeep,postPlant,retake,postPlay,SHOOT_UTIL,shootUtility,TAILWIND,tailwindDash,tailwindKeys,LEVEL,level,aimTraits,AIM_H,aimHeight,halfWidth,aimPlan,aimAt,readyToFire,planFire,idlePitch,recoilPull,discipline,hitPart,BUY,buyArea,buyRoute,buyExit,buySpot,buyWander,buyHold,buyNew,buyTick,buyNext,buySep,SENS,cm360,sensOf,turnRate,SENSE,inView,audible,earSpot,memNew,memNote,memForget,memBest,repeek,mayFire,nextShot,areas,DFORM,GAP,midPoint,RESPOND,nearest,tradeSpot,follow,buyNear,buyCross,reactR,reacts,FIRE,sprayFade,sprayPull,turnAcc,trackTurn,cornerPick,PRE,pathCorner,preAimErr,FLASH,flashRead,blindPlay,PEEK,peekStep,RELOAD,reloadPlay,reloadBack,trailNote,reloadSpot,TRADE,WALK,quiet,ULTX,ultCall,ultReady,ADAD,adadNew,adadStep,adadSet,routeCorner,HOLD,holdCorners,holdNext,SIGHT,sightKeep,sightAt,sightSame,VIEW,calmK,calm,glance,urgent,HUNT,hunt,RELOAD_AT,reloadPace,reloadCall,BACK,backOff,HOP,hopRate,hop,LANE,laneChoice,PREFIRE,prefireCall};
});
