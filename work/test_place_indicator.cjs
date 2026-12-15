// Aimed placement + placement indicator (work/ability_target_runtime.js xAimPlace / xPlaceTick) on the real page, native Ascent.
// User 2026-10-27: "abilities not right". Valorant (wiki Alarmbot / Turret / Trademark / Rendezvous / Barrier_Orb): while a placed
// ability is equipped the crosshair becomes an indicator on horizontal terrain, coloured on a viable spot and red on an unviable one;
// the device goes there, up to the ability's max cast distance. Was: Killjoy's Alarmbot / Turret 1.5 m in front whatever she aimed at,
// no indicator.
// Checked: Killjoy Q (Alarmbot, 10 m) equipped -> no generic floor ring mesh in the scene (Valorant shows the crosshair / device ghost);
// xPlace.spot / xPlace.aim give the crosshair floor point and its viability + tint, the spot follows the aim; FIRE places the Alarmbot
// there; aiming at an unviable spot turns it red and FIRE places nothing (charge kept). Same rule as the server (test-placement.js).
const assert=require('assert/strict');
const {boot}=require('./page_harness.cjs');
const H=boot({real3:true,seed:5,native:true}),xe=H.xe,adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t));await new Promise(r=>setImmediate(r));}};
const through=async agent=>{for(let t=0;t<30000;t+=100){if(xe('running')&&!xe('!!window.xLdOn')&&!H.shown('pre')&&!H.shown('xAg'))return true;
 if(H.shown('pre'))H.$('preGo').click();else if(H.shown('xAg')){const tile=H.doc.querySelectorAll('#xAg .x-ag').find(b=>b.dataset.a===agent);if(tile&&!tile.disabled)tile.click();await adv(20);H.$('xAgL').click();}
 await adv(100);}return false;};
const tap=async(code,ms=60)=>{H.key(code,true);await adv(ms);H.key(code,false);await adv(60);};
const click=async(b=0)=>{H.mouse(b,true);await adv(40);H.mouse(b,false);await adv(60);};
const fails=[];const check=(c,m)=>{if(!c){fails.push(m);console.log('FAIL',m);}};
const info=()=>xe('(()=>{const st=xPlace.st,s=st.s;return {ring:!!(st.ring&&st.ring.parent),line:!!(st.line&&st.line.parent),arrow:!!(st.arrow&&st.arrow.parent),col:st.mat&&st.mat.color.getHex(),s:s&&{x:s.x,y:s.y,z:s.z,ok:s.ok,wall:s.wall},px:player.x,pz:player.z,dev:!!(st.dev&&st.dev.g&&st.dev.g.parent)}})()');
const noRingMesh=()=>xe('(()=>{let n=0;scene.traverse(o=>{if(o.name==="xPlaceRing")n++;});return n})()')===0;
(async()=>{
 xe('FV.pick="ascent";true');H.$('pm5v5').click();await adv(50);assert.ok(await through('Killjoy'),'offline 5v5 started');
 assert.equal(xe('J.pick'),'Killjoy');xe('FV.buy=0.05;true');await adv(1500);xe('bots.forEach(b=>{b.cd=1e9;b.hp=1e9});allies.forEach(a=>{a.cd=1e9});true');
 xe('document.pointerLockElement=renderer.domElement;true');
 // 1. not equipped: no indicator
 check(!info().s&&!info().line&&!info().arrow&&!info().ring&&noRingMesh(),'no indicator while nothing is equipped');
 // 2. Q equipped, aimed at the floor ahead: viable spot inside 10 m at xPlace.aim(10), no floor ring mesh
 xe('J.q=1;pitch=-0.25;true');await tap('KeyQ');await adv(900);let r=info();const q=xe('(()=>{const p=xPlace.aim(10);return {x:p.x,y:p.y,z:p.z,ok:p.ok}})()');
 check(!!r.s,'Alarmbot equipped: placement spot is shown '+JSON.stringify(r));check(noRingMesh()&&!r.ring,'no generic floor ring mesh '+JSON.stringify(r));
 check(r.s.ok&&q.ok&&r.col===0xf2c230,'viable spot: Killjoy yellow '+JSON.stringify([r.s,q,r.col]));
 check(Math.hypot(r.s.x-r.px,r.s.z-r.pz)<=10.01,'inside 10 m');check(Math.abs(r.s.x-q.x)<.3&&Math.abs(r.s.z-q.z)<.3,'spot at the crosshair floor point');
 // 3. the spot follows the aim
 const y0=xe('yaw');xe('yaw+=0.6;true');await adv(120);const r2=info();check(Math.hypot(r2.s.x-r.s.x,r2.s.z-r.s.z)>1,'the placement spot follows the crosshair');
 // 4. FIRE places the Alarmbot at the spot
 await click(0);await adv(300);const ab=xe('J.ab&&{x:J.ab.p.x,z:J.ab.p.z}');check(ab&&Math.hypot(ab.x-r2.s.x,ab.z-r2.s.z)<.5,'Alarmbot placed at the spot '+JSON.stringify(ab)+' '+JSON.stringify(r2.s));check(xe('J.q')===0,'charge spent');
 await adv(1200);check(!info().s&&!info().ring&&!info().line,'indicator gone after the cast');
 // 5. an unviable spot: red tint, no ring, FIRE places nothing, charge kept
 xe('yaw='+y0+';J.q=1;J.ab&&J.ab.m&&scene.remove(J.ab.m);J.ab=null;true');
 await tap('KeyQ');await adv(900);xe('(()=>{const a0=xAimPlace;window.__a0=a0;xAimPlace=function(m){const p=a0(m);p.ok=false;return p;};xPlace.aim=xAimPlace;})();true');await adv(120);
 r=info();check(r.s&&r.s.ok===false&&(r.col>>16)>0xf0&&((r.col>>8)&255)<0x50&&!r.ring&&noRingMesh(),'unviable spot: red, still no floor ring '+JSON.stringify(r));await click(0);await adv(300);check(!xe('J.ab'),'nothing placed on an unviable spot');check(xe('J.q')===1,'charge kept');
 xe('xAimPlace=window.__a0;xPlace.aim=xAimPlace;true');await tap('KeyQ');await adv(900);
 console.log(fails.length?'FAILED '+fails.length:'place indicator: Killjoy Alarmbot spot at the crosshair (10 m), follows the aim, places there, red + refused on an unviable spot; no generic floor ring mesh');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
