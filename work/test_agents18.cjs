// The 18 added agents on the real page (page_harness, real three.js scene): the pick starts a match, the HUD shows the
// kit, a18 state resets with the round, and every C / Q / E / X cast spends its charge and spawns its client effect
// (or state) without page errors. Run: node work/test_agents18.cjs (in test_all).
const {boot}=require('./page_harness.cjs');
const VERBOSE=!!process.env.VERBOSE,SEED=+(process.env.SEED||3);
const AGENTS=['Astra','Brimstone','Clove','Harbor','Miks','Viper','Hush','Iso','Neon','Waylay','Yoru','Fade','Gekko','KAY/O','Tejo','Deadlock','Veto','Vyse'];
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:SEED}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=80)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 const errs0=H.errors.length;
 for(const a of AGENTS){
  const e0=H.errors.length;
  xe(`J.pick=${JSON.stringify(a)};FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);
  xe('FV.buy=0;true');await adv(300);
  if(!xe('running&&mode==="five"')){fail(a+': match did not start');continue;}
  const kit=xe(`JSON.stringify([J.pick,K().n,J.c,J.q,J.e,K().u])`);
  if(!xe('A18SET.has(J.pick)'))fail(a+': not in A18SET');
  if(!xe('!!J.a18'))fail(a+': a18 state not initialised');
  // ult first: enough points, cast spends them
  xe('J.ult=K().u;J.cd={c:0,q:0,e:0,x:0};true');
  const fx0=xe('(J.a18fx||[]).length'),sm0=xe('J.smokes.length'),zn0=xe('J.zones.length');
  await tap('KeyX',120);await adv(200);
  if(xe('!!(J.dr&&J.dr.a18)'))xe('drEnd();true'); // Gekko Thrash is a controlled device now (work/test_a18_devices.cjs): leave control so C/Q/E reach the kit
  const ux=xe('J.ult');
  const ultState="JSON.stringify([J.a18.pit||0,J.a18.od||0,J.a18.evo||0,J.a18.duel||0,J.a18.drift||0])";
  let xUsed=ux===0||xe('J.pick==="Clove"')||xe(ultState)!=='[0,0,0,0,0]';
  // equip-then-fire ults (Yoru Dimensional Drift): X only equips it, FIRE casts - Valorant spends the ult on the shot, not the key.
  // Was read as "Yoru: X did not fire": a test assumption, not a game bug (work/test_a18_yoru_drift.cjs covers the cast).
  if(!xUsed&&xe('!!(J.eq&&J.eq.k==="x")')){await adv(400);H.mouse(0,true);await adv(60);H.mouse(0,false);await adv(600);xUsed=xe('J.ult')===0||xe(ultState)!=='[0,0,0,0,0]';}
  if(xe('J.pick==="Yoru"&&J.a18.drift>0')){xe('jKey("KeyX");true');await adv(900);} // leave Dimensional Drift (X again returns early): while it runs the C/Q/E kit does nothing
  if(!xUsed)fail(a+': X did not fire (ult '+xe('J.ult')+')');
  // basics: each spends its charge or records state
  for(const [code,slot] of [['KeyC','c'],['KeyQ','q'],['KeyE','e']]){
   xe(`J.${slot}=1;J.cd.${slot}=0;true`);if(a==='Clove'&&slot==='c')xe('J.lastKillT=performance.now()/1000;true');
   if(a==='Astra')xe('J.a18.starList.push({x:player.x+3,z:player.z,fx:null});true'); // Astra C/Q/E activate a placed Star (wiki Stars): nothing happens without one
   const before=xe(`JSON.stringify([J.${slot},(J.a18fx||[]).length,J.smokes.length,J.zones.length,J.a18.stars,J.a18.gear||0])`); /* gear: Neon High Gear in the buy phase spends no charge; it passed only while the previous Relay Bolt orb happened to expire inside its window */
   await tap(code,120);await adv(150);
   const drOn=xe('!!(J.dr&&J.dr.a18)');if(drOn)xe('drEnd();true'); // Tejo Stealth Drone: controlled device
   // equip-then-fire abilities (work/ability_equip_runtime.js, e.g. Deadlock's GravNet): the press only draws it, FIRE throws.
   // Before the round reset cleared the agents-18 fx lane, the previous match's expiring fx changed the count and hid this.
   if(xe('!!(J.eq&&J.eq.st!=="rec")')){await adv(350);H.mouse(0,true);await adv(60);H.mouse(0,false);await adv(700);}
   const after=xe(`JSON.stringify([J.${slot},(J.a18fx||[]).length,J.smokes.length,J.zones.length,J.a18.stars,J.a18.gear||0])`);
   if(before===after)fail(a+': '+slot+' cast had no effect '+before);
  }
  if(H.errors.length>e0)fail(a+': '+(H.errors.length-e0)+' page errors: '+H.errors.slice(e0,e0+2).join(' | ').slice(0,200));
  if(VERBOSE)console.log('ok',a,kit);
 }
 if(H.errors.length>errs0)fail('total page errors: '+(H.errors.length-errs0));
 console.log(fails.length?fails.length+' FAILURES':'agents18 client: all 18 picks start a match and cast c/q/e/x with effects, no page errors');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
