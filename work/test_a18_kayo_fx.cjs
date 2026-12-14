// KAY/O abilities on the real page: FRAG/ment canister + pulses, ZERO/point knife + suppression sphere, NULL/cmd EMP pulses.
// Run: node work/test_a18_kayo_fx.cjs   (headless fake DOM + the real three.js scene graph, no browser needed)
const { boot } = require('./page_harness.cjs');
const fails = []; const fail = s => { fails.push(s); console.log('FAIL', s); };
const ok = (cond, name) => { if (!cond) fail(name); else console.log('ok  ', name); };
(async () => {
  const H = boot({ real3: true, seed: 3 }), xe = H.xe;
  const adv = async ms => { for (let t = 0; t < ms; t += 50) { H.advance(Math.min(50, ms - t) - 1e-6); await new Promise(r => setImmediate(r)); } };
  const tap = async c => { H.key(c, true); await adv(60); H.key(c, false); };
  xe('J.pick="KAY/O";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true'); await adv(400);
  xe('FV.buy=0;true'); await adv(300);
  // counters on the shared builders (function declarations, so the page's own calls hit the wrappers)
  xe(`window.__kr=0;{const f=a18KRing;a18KRing=function(){window.__kr++;return f.apply(this,arguments);}}
      window.__emp=0;window.__empR=0;{const f=a18KEmp;a18KEmp=function(P,r){window.__emp++;window.__empR=r;return f.apply(this,arguments);}};true`);

  // ---------------------------------------------------------------- 1. FRAG/ment
  // the fragment lands 12 m ahead: the real ability also damages KAY/O himself inside the zone, so the caster stands clear
  xe(`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),tx=player.x+fx*12,tz=player.z+fz*12;window.__tx=tx;window.__tz=tz;
      window.__b=bots.filter(b=>b.alive);__b.forEach(b=>{b.cd=1e9;b.supp=0;b.hp=100;});
      __b[0].g.position.set(tx+1.6,player.y,tz); __b[1].g.position.set(tx+9,player.y,tz);})();true`);
  const gy = xe('a18KFy(__tx,__tz)');
  xe(`a18Frag(new THREE.Vector3(__tx,${gy},__tz));true`);
  const can1 = JSON.parse(await xe(`(()=>{const e=(J.a18fx||[]).find(f=>f.kind==="pulses");return JSON.stringify({has:!!e,users:e&&e.can?e.can.children.length:0,led:!!(e&&e.led),y:e&&e.can?+e.can.position.y.toFixed(2):null,r:e&&e.r,left:e&&e.left});})()`));
  ok(can1.has && can1.users >= 5, 'FRAG/ment throws one stick canister (5+ parts) with a warning LED');
  ok(can1.led, 'FRAG/ment canister has the blinking warning light');
  ok(can1.r === 4 && can1.left === 4, 'FRAG/ment zone is 4 m with 4 pulses (wiki)');
  await adv(700);
  const can2 = JSON.parse(await xe(`(()=>{const e=(J.a18fx||[]).find(f=>f.kind==="pulses");return JSON.stringify({y:e?+e.can.position.y.toFixed(2):null,ledOp:+e.led.material.opacity.toFixed(2),near:Math.round(__b[0].hp),far:Math.round(__b[1].hp)});})()`));
  ok(Math.abs(can2.y - (gy + 0.14)) < 0.35, 'FRAG/ment canister lands and sticks on the floor (y ' + can2.y + ' vs ' + (gy + 0.14).toFixed(2) + ')');
  ok(can2.near < 100, 'FRAG/ment pulse damaged the enemy 1.6 m away (' + can2.near + ' hp)');
  ok(can2.far === 100, 'FRAG/ment did not reach the enemy 9 m away');
  const blink = JSON.parse(await xe(`(()=>{const e=(J.a18fx||[]).find(f=>f.kind==="pulses");const a=e.led.material.opacity;return JSON.stringify({a});})()`));
  ok(blink.a === 1 || blink.a === 0.1, 'FRAG/ment LED blink is driven per pulse (opacity ' + blink.a + ')');
  await adv(4200);
  const can3 = JSON.parse(await xe(`(()=>{const e=(J.a18fx||[]).find(f=>f.kind==="pulses");return JSON.stringify({gone:!e,rings:window.__kr});})()`));
  ok(can3.gone, 'FRAG/ment zone and canister end after the 4 pulses');
  ok(can3.rings >= 4, 'FRAG/ment drew a cyan pulse ring per pulse (' + can3.rings + ' rings)');

  // ---------------------------------------------------------------- 2. ZERO/point
  xe(`J.e=1;J.cd.e=0;__b.forEach((b,i)=>{b.hp=100;b.alive=true;b.supp=0;});__b[0].g.position.set(__tx+3,player.y,__tz);__b[1].g.position.set(__tx+20,player.y,__tz);window.__kr=0;true`);
  await tap('KeyE'); await adv(120);
  const z1 = JSON.parse(await xe(`(()=>{const e=(J.a18fx||[]).find(f=>f.kind==="kzero");return JSON.stringify({has:!!e,knife:!!(e&&e.knife&&e.knife.children.length>=5),r:e&&e.r,wind:e&&e.wind,sph:!!(e&&e.sph)});})()`));
  ok(z1.has && z1.knife, 'ZERO/point throws a knife (blade, tip, guard, grip, edge glow)');
  ok(z1.r === 15 && z1.wind === 1, 'ZERO/point is 15 m with a 1 s windup after the knife sticks (wiki)');
  ok(!z1.sph, 'ZERO/point sphere is not up during the windup');
  await adv(1500);
  const z2 = JSON.parse(await xe(`(()=>{const e=(J.a18fx||[]).find(f=>f.kind==="kzero");return JSON.stringify({sph:!!(e&&e.sph),sc:e&&e.sph?+e.sph.scale.x.toFixed(1):0,in_near:__b[0].supp>0,in_far:__b[1].supp>0,supp:+(__b[0].supp||0).toFixed(1)});})()`));
  ok(z2.sph && z2.sc >= 14.5 && z2.sc <= 15.1, 'ZERO/point sphere grows to the 15 m radius (' + z2.sc + ' m)');
  ok(z2.in_near && !z2.in_far, 'ZERO/point suppresses the enemy inside 15 m, not the one at 22 m');
  ok(z2.supp > 7 && z2.supp <= 8, 'ZERO/point suppression is 8 s (' + z2.supp + ' s left)');
  const gate = JSON.parse(await xe(`(()=>{const b=__b[1];b.supp=3;b.ab={t:0,smk:true,cb:2,rb:true,rbT:99,saw:false};botAb(b,0.5,true,{x:player.x,z:player.z});const held=b.ab.t;b.supp=0;b.ab.t=0;botAb(b,0.5,true,{x:player.x,z:player.z});return JSON.stringify({held,free:b.ab.t});})()`));
  ok(gate.held === 0 && gate.free > 0, 'a suppressed enemy cannot use abilities; unsuppressed it can (' + JSON.stringify(gate) + ')');
  await adv(8000);
  const z3 = JSON.parse(await xe(`(()=>{const e=(J.a18fx||[]).find(f=>f.kind==="kzero");return JSON.stringify({gone:!e,supp:+(__b[0].supp||0).toFixed(1)});})()`));
  ok(z3.gone, 'ZERO/point knife and sphere are gone after the 8 s sphere');
  ok(z3.supp <= 0, 'ZERO/point suppression ended with the sphere');

  // ---------------------------------------------------------------- 3. NULL/cmd
  xe(`window.__emp=0;J.ult=8;__b[0].g.position.set(player.x+30,player.y,player.z);__b[1].g.position.set(player.x+60,player.y,player.z);__b.forEach(b=>{b.supp=0;b.alive=true;b.hp=100;});true`);
  await tap('KeyX'); await adv(150);
  const n1 = JSON.parse(await xe(`(()=>{const e=(J.a18fx||[]).find(f=>f.kind==="kncmd");return JSON.stringify({has:!!e,left:e&&e.left,emp:window.__emp,r:window.__empR,dome:!!(J.a18fx||[]).some(f=>f.kind==="kemp"&&f.dome),bolts:!!(J.a18fx||[]).some(f=>f.kind==="kemp"&&f.bolts),ncmd:+(J.a18.ncmd||0).toFixed(1),ovl:!!J.a18.ovl,near:__b[0].supp>0,far:__b[1].supp>0});})()`));
  ok(n1.has && n1.left === 4, 'NULL/cmd runs 5 pulses (one already fired at the cast)');
  ok(n1.emp >= 1 && n1.r === 42.5, 'NULL/cmd first EMP pulse leaves at once with the 42.5 m radius (' + n1.r + ')');
  ok(n1.dome && n1.bolts, 'NULL/cmd pulse draws the dome and ground lightning');
  ok(n1.ovl && n1.ncmd > 11, 'KAY/O is Overloaded with the glow for the 12 s (' + n1.ncmd + ' s)');
  ok(n1.near && !n1.far, 'NULL/cmd suppresses the enemy at 30 m, not the one at 60 m');
  const dome = JSON.parse(await xe(`(()=>{const f=(J.a18fx||[]).find(f=>f.kind==="kemp"&&f.dome);return JSON.stringify({x:f?+f.dome.scale.x.toFixed(1):0,y:f?+f.dome.scale.y.toFixed(1):0});})()`));
  ok(dome.x > 20, 'NULL/cmd dome blooms outward from KAY/O (' + dome.x + ' m at that moment)');
  await adv(3200);
  ok(xe('window.__emp') >= 2, 'NULL/cmd pulses again 3 s later');
  await adv(9000);
  const n2 = JSON.parse(await xe(`JSON.stringify({emp:window.__emp,ncmd:+(J.a18.ncmd||0).toFixed(1),ovl:!!J.a18.ovl,live:(J.a18fx||[]).filter(f=>f.kind==="kncmd").length,gone:(J.a18fx||[]).filter(f=>f.kind==="kemp").length})`));
  ok(n2.emp === 5, 'NULL/cmd made 5 pulses in its 12 s (' + n2.emp + ')');
  ok(n2.ncmd <= 0 && !n2.ovl, 'the Overloaded state and its glow end after 12 s');
  ok(n2.live === 0, 'the NULL/cmd clock effect is cleaned up');
  ok(await xe('(+__b[0].supp||0) <= 4.05') === true || (await xe('(__b[0].supp||0)<=4.05')), 'the last NULL/cmd pulse left 4 s of suppression');
  await adv(5000);
  ok(xe('(__b[0].supp||0)<=0'), 'the 4 s NULL/cmd suppression ran down on the enemy');

  // ---------------------------------------------------------------- 4. online rows (server-authoritative path)
  const on = JSON.parse(await xe(`(()=>{try{netSyncEffects([{id:901,kind:"zero",ag:"KAY/O",p:[player.x+4,player.y,player.z],r:15,tl:8,yaw:0},{id:902,kind:"nullcmd",ag:"KAY/O",p:[player.x,player.y,player.z],r:42.5,tl:11}]);return JSON.stringify({kz:(J.a18fx||[]).filter(f=>f.kind==="kzero").length,kn:(J.a18fx||[]).filter(f=>f.kind==="kncmd").length,err:""});}catch(e){return JSON.stringify({err:String(e)});}})()`));
  ok(on.kz >= 1 && on.kn >= 1, 'online ZERO/point and NULL/cmd rows draw the knife/sphere and the EMP pulses (' + JSON.stringify(on) + ')');
  const cleared = JSON.parse(await xe(`(()=>{try{netClearEffects();return JSON.stringify({kz:(J.a18fx||[]).filter(f=>f.kind==="kzero").length,kn:(J.a18fx||[]).filter(f=>f.kind==="kncmd").length});}catch(e){return JSON.stringify({err:String(e)});}})()`));
  ok(cleared.kz === 0 && cleared.kn === 0, 'online rows are cleared with the round');
  console.log(fails.length ? 'FAILED ' + fails.length : 'ok');
  process.exit(fails.length ? 1 : 0);
})();
