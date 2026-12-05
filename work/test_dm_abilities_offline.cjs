// Offline Deathmatch abilities (user 2026-12-04: "In deathmatch, the player cant use abilities but for some reason bots
// are able to"). Was: jOn() excluded plain DM (FV.dm && !FV.tdm), dmStart0 left J.on false outside TDM and tdmAb (the
// 40 s "charges refill for you and every bot") ran in TDM only, so the player's C/Q/E/X did nothing all match while the
// same botAb path TDM uses was the only ability logic around. Now the kit is on in offline DM: full charges at the
// start and every 40 s (tdmAb), casts spend them, kills give ult points; Escalation stays gun-only, online stays
// server-owned (J.on false under MP).
const assert=require('assert/strict');
const {boot}=require('./page_harness.cjs');
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t));await new Promise(r=>setImmediate(r));}};
 const loaded=async()=>{for(let i=0;i<400;i++){if(xe('running&&!window.xLdOn&&bots.length>0'))return true;await adv(100);}return false;};
 // plain Deathmatch, Jett (Cloudburst x2, Updraft x1, Tailwind x1)
 xe(`J.pick='Jett';FV.pick='ascent';startDM();true`);
 assert.equal(await loaded(),true,'DM match loaded');
 assert.equal(xe('mode==="five"&&FV.dm&&!FV.tdm&&!FV.esc'),true,'plain Deathmatch');
 assert.equal(xe('J.on&&jOn()'),true,'kit on in offline DM');
 assert.deepEqual(JSON.parse(xe('JSON.stringify([J.c,J.q,J.e,J.ult])')),[2,1,1,0],'full charges at the start (tdmAb)');
 const c0=xe('J.c');H.key('KeyC',true);await adv(80);H.key('KeyC',false);await adv(400);
 assert.equal(xe('J.c'),c0-1,'a cast spends the charge');
 assert.equal(xe('J.cbs.length+J.smokes.length')>0,true,'Cloudburst actually thrown');
 // ult points from kills (jKill -> jUlt; the TDM points wrapper does not apply to plain DM)
 xe('J.ult=0;jKill();jKill();true');assert.equal(xe('J.ult'),2,'a kill = an ult point');
 // the 40 s refill tops the player back up (and runs for the bots through the same tdmAb).
 // The harness does not run the match clock (as work/test_tdm_abilities_offline.cjs): step dmTick directly.
 xe('J.c=0;J.q=0;DM.abT=0.05;window.xLdOn=false;for(let i=0;i<8;i++)dmTick(0.05);true');
 assert.deepEqual(JSON.parse(xe('JSON.stringify([J.c,J.q])')),[2,1],'40 s refill tops the player up');
 assert.equal(xe('DM.abT')>30,true,'refill timer re-armed');
 assert.equal(xe('bots.every(b=>b.ab&&b.ab.kc)'),true,'bot kits filled (botAb runs under jOn)');
 // HUD slots show the kit
 assert.equal(xe(`!!document.getElementById('jC')&&document.getElementById('jC').textContent.length>0`),true,'HUD ability slots rendered');
 // Escalation is still gun-only
 xe('try{leave()}catch(e){}1');await adv(500);
 xe(`J.pick='Jett';FV.pick='ascent';startESC();true`);
 assert.equal(await loaded(),true,'Escalation match loaded');
 assert.equal(xe('!!(FV.esc&&(J.on||jOn()))'),false,'Escalation keeps abilities off');
 console.log('DM abilities (offline): kit on, full charges + 40 s refill, casts spend, kills give ult points, bots filled; Escalation unchanged');
})().catch(e=>{console.error(e);process.exit(1);});
