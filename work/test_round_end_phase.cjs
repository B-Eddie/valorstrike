// Round-end phase (Jeff 2026-12-02: "theres a weird pause after round ends in defusal"). VALORANT's post-round phase is
// 7 s (valorant.gs/rules, Standard BombGameMode: "Post round 7s"; wiki.playvalorant.com/en-us/Unrated) and the world stays
// live in it: the round is decided and scored, the banner shows, but every player can still move, look, shoot and use
// abilities until the next buy phase loads. The page used to set running=false at fCheck, which froze the whole world
// (no movement, no mouse look, bots frozen mid-stride, no shots) for the 7 s - the "weird pause".
// Real page (page_harness native: real native-map loader, nav, collision BVH, bots; WebGL modelled by perf_render_emu.js),
// Ascent 5v5, one round per way a round ends - elimination, Spike detonation, defuse, time-out - asserted:
//  1. post-round: running stays true, FV.post is set, the score moved exactly once (a kill or death in the phase decides
//     nothing more), the round timer holds, the player walks (W) and turns (mouse) and the living units keep moving;
//  2. phase timing: the next buy phase starts 7 s after the round end (+- 2 frames), FV.post clears, player respawned;
//  3. no hitch: no attributed long frame (> 2x the median of the 30 frames before AND > 50 ms wall time) from the round
//     end through the first 60 frames of the next buy phase. Online rounds (MP.on) keep their own flow (server-scored).
//   node work/test_round_end_phase.cjs
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{performance}=require('perf_hooks');const {boot}=require('./page_harness.cjs');
(async()=>{const H=boot({real3:true,seed:5,native:true,fastGlobal:true}),xe=H.xe,tick=()=>new Promise(r=>setImmediate(r));
 xe(`{const g=document.getElementById.bind(document),C=new Map();document.getElementById=function(id){const e=C.get(id);if(e&&e.id===id)return e;const r=g(id);if(r)C.set(id,r);return r;};}true`);
 try{xe(fs.readFileSync(path.join(__dirname,'..','vendor','hit-impact.js'),'utf8')+';true');}catch(e){}
 xe(fs.readFileSync(path.join(__dirname,'perf_render_emu.js'),'utf8')+';true');xe('try{xGQApply("medium")}catch(e){};true');
 xe(`J.pick="Jett";FV.pick="ascent";FV.srOn=0;FV.repOn=0;window.xSwift=0;xLob0=false;startFive();true`);
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await tick();}};
 for(let i=0;i<400&&!xe('!!(typeof nmActive==="function"&&nmActive()&&running)');i++)await adv(200);assert(xe('!!nmActive()'),'native Ascent loaded');
 const cv=xe('renderer.domElement');H.doc.pointerLockElement=cv;
 const key=(c,d)=>xe(`window.dispatchEvent(new KeyboardEvent("${d?'keydown':'keyup'}",{code:"${c}",key:"${c.replace(/^Key/,'').toLowerCase()}",bubbles:true}));true`);
 const FR=1000/60,frame=()=>{const a=performance.now();H.frameMs(FR);return performance.now()-a;};
 const TRIG={elim:'bots.forEach(b=>{if(b.alive)kill(b,false,"You","Vandal")});true',
  det:'(()=>{const s=FV.sp;s.st="plant";s.site="A";s.t=0.05;s.x=player.x+500;s.z=player.z+500;s.y=0;s.dt=0;timeLeft=0.05;return true})()',
  def:'(()=>{const s=FV.sp;s.st="done";fsM.visible=false;fCheck(!FV.atk,"QA defused the Spike","SPIKE DEFUSED");return true})()',
  time:'(()=>{if(FV.sp.st==="plant")FV.sp.st="carry";timeLeft=0.05;return true})()'};
 const out=[];const fails=[];const check=(c,m)=>{if(!c)fails.push(m);};
 for(const sc of (process.env.SC||'elim,det,def,time').split(',')){
  // into the action phase of a fresh round, everyone kept alive (god) so each cause is the one that ends the round
  for(let i=0;i<200&&!xe('running&&FV.buy>0&&!FV.post&&player.hp>0');i++)await adv(100);
  xe('FV.buy=0.02;true');for(let i=0;i<40;i++){frame();if((i&7)===7)await tick();}
  xe('player.hp=100;player.armor=50;true');
  const sc0=xe('FV.you+FV.them'),F=[];let tEnd=null,tNext=null;
  xe(TRIG[sc]);
  // find the round-end frame (detonation / time-out end inside fiveTick)
  for(let i=0;i<10&&xe('FV.you+FV.them')===sc0;i++)F.push(frame());
  check(xe('FV.you+FV.them')===sc0+1,sc+': round scored');tEnd=xe('performance.now()');
  const S0=JSON.parse(xe('JSON.stringify({tl:+timeLeft,run:running,post:!!FV.post,x:player.x,z:player.z,yaw})'));
  const mover=()=>JSON.parse(xe('JSON.stringify((allies.concat(bots)).filter(u=>u.alive&&u.g).map(u=>[u.name,u.g.position.x,u.g.position.z]))'));
  const M0=mover();let M1=null,walked=0,turned=0,runAll=true,postAll=true,tlHeld=true,scoreOnce=true,i=0,hitch=[];
  for(;i<1200;i++){
   const t=xe('performance.now()')-tEnd;
   if(t>=1000&&t<1000+FR)key('KeyW',true);if(t>=2500&&t<2500+FR){key('KeyW',false);walked=Math.hypot(xe('player.x')-S0.x,xe('player.z')-S0.z);}
   if(t>=3000&&t<3000+FR){const y0=xe('yaw');xe('window.dispatchEvent(new MouseEvent("mousemove",{movementX:80,movementY:0,bubbles:true}));true');turned=Math.abs(xe('yaw')-y0);}
   if(t>=6500&&t<6500+FR)M1=mover();
   if(t>=3500&&t<3500+FR&&sc==='elim')xe('(()=>{const a=allies.find(x=>x.alive);if(a)allyDie(a,"QA","Vandal");return true})()');// a death in the phase decides nothing more
   if(tNext==null)xe('if(player.hp>0)player.hp=1000;true');F.push(frame());if((i&7)===7)await tick();
   const st=JSON.parse(xe('JSON.stringify({run:running,post:!!FV.post,buy:+FV.buy,sc:FV.you+FV.them,tl:+timeLeft,hp:player.hp})'));
   if(tNext==null){if(!st.post&&st.buy>0){tNext=xe('performance.now()')-tEnd;}else{runAll=runAll&&st.run;postAll=postAll&&st.post;tlHeld=tlHeld&&Math.abs(st.tl-S0.tl)<1e-9;scoreOnce=scoreOnce&&st.sc===sc0+1;}}
   if(tNext!=null&&xe('performance.now()')-tEnd>tNext+1000)break;}
  M1=M1||[];const moved=M0.filter(a=>{const b=M1.find(x=>x[0]===a[0]);return b&&Math.hypot(b[1]-a[1],b[2]-a[2])>0.05;}).length;
  for(let k=31;k<F.length;k++){const s=F.slice(k-30,k).slice().sort((a,b)=>a-b),m=s[15];if(F[k]>2*m&&F[k]>50)hitch.push([k,+F[k].toFixed(1),+m.toFixed(1)]);}
  const r={sc,runAll,postAll,tlHeld,scoreOnce,walked:+walked.toFixed(2),turned:+turned.toFixed(3),moved,units:M0.length,tNext:tNext&&+tNext.toFixed(0),hp:xe('player.hp'),maxMs:+Math.max(...F).toFixed(1),hitch};out.push(r);
  check(runAll,sc+': running stays true in the post-round phase');check(postAll,sc+': FV.post set for the whole phase');check(scoreOnce,sc+': scored exactly once');
  check(tlHeld,sc+': round timer holds');check(walked>2,sc+': player walks in the phase ('+walked.toFixed(2)+' m)');check(turned>0.01,sc+': mouse turns the view');
  check(M0.length===0||moved>0,sc+': living units keep moving ('+moved+'/'+M0.length+')');
  check(tNext!=null&&Math.abs(tNext-7000)<=2*FR+1,sc+': next buy phase 7 s after the round end ('+tNext+')');check(r.hp===100,sc+': respawned');
  check(hitch.length===0,sc+': no attributed hitch '+JSON.stringify(hitch));
  }
 console.log(JSON.stringify(out));
 if(fails.length){console.error('FAIL\n'+fails.join('\n'));process.exit(1);}
 console.log('Round-end phase: elimination / detonation / defuse / time-out each keep the world live for the 7 s post-round, score once, hold the timer, start the next buy phase at 7 s, no attributed hitch');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
