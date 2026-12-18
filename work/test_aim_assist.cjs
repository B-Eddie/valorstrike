// Phone-only aim assist (Controls > Touch > Aim assist: Off / Low / Medium / High; default Medium on phones,
// Off and hidden on desktop). A gentle pull toward a visible enemy in a small cone around the crosshair, plus a
// slight slowdown of touch look while on or near that enemy. No snap, no lock (0.3 degree inner dead zone), no
// auto-fire. Works in hip fire and ADS; walls, smokes, fog and off-screen enemies do not get assist. Desktop and
// mouse/keyboard look stay exactly as before. Checks the real page (work/page_harness.cjs, real3) offline 5v5:
//   - settings defaults, phone/desktop defaults, legacy vs.aim saves, buttons, save/reload, row reset;
//   - desktop match: no pull and normal mouse sensitivity over an enemy near the crosshair;
//   - phone match: gentle pull, dead zone, strength order, no auto-fire, touch slowdown ratio, swipe still wins,
//     existing touch FIRE and zoom/ADS buttons, wall / fog / off-screen blocking, ADS pull.
//   node work/test_aim_assist.cjs
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { boot, lsStore } = require('./page_harness.cjs');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const tick = () => new Promise((r) => setImmediate(r));
const adv = async (H, ms) => { for (let t = 0; t < ms; t += 50) { H.advance(Math.min(50, ms - t)); await tick(); } };
const xjson = (H, code) => JSON.parse(H.xe(`JSON.stringify(${code})`));

async function startMatch(H, coarse) {
  const xe = H.xe;
  xe('J.pick="Chamber";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true');
  await adv(H, 400);
  xe('FV.buy=0;true');
  await adv(H, 300);
  assert.ok(xe('running&&mode==="five"'), 'offline 5v5 started');
  assert.equal(xe('xTouch'), coarse, 'touch-device flag');
}

function setupFight(H) {
  const xe = H.xe;
  const lane = xjson(H, `(()=>{for(const a of [0,.26,.52,.79,1.05,1.31,1.57,1.83,2.09,2.36,2.62,2.88,3.14,-.26,-.52,-.79,-1.05,-1.31,-1.57,-1.83,-2.09,-2.36,-2.62,-2.88]){const dx=-Math.sin(a),dz=-Math.cos(a);let ok=true;for(let d=1;d<=9;d+=.5){if(blocked(player.x+dx*d,player.z+dz*d,0.3,player.y||0)){ok=false;break;}}if(ok){const tx=player.x+dx*8,tz=player.z+dz*8;const e=new THREE.Vector3(player.x,1.6+(player.y||0),player.z),t=new THREE.Vector3(tx,1.4,tz);if(losRaw(e,t))return {a,tx,tz};}}return null;})()`);
  assert.ok(lane && Number.isFinite(lane.a), 'found an open 8 m lane in the legacy Ascent map');
  xe(`(()=>{
    for(const b of bots)b.nt=true; for(const a of allies)a.nt=true;
    timeLeft=900; if(FV.sp)FV.sp.t=900; player.hp=100; player.vx=player.vz=0; rcl=0; rclH=0;
    for(const b of bots){b.alive=true;b.hp=1000;b.g.position.set(600,0,600);}
    allies.forEach((a,i)=>a.g.position.set(620+i*5,0,600));
    window.__bot=bots[0]; window.__bot.alive=true; window.__bot.hp=1000; window.__bot.g.position.set(${lane.tx}, player.y||0, ${lane.tz});
    if(ads)setScope(false);
    if(typeof J!=="undefined")J.eq=null;
    player.x=player.x; player.y=player.y||0; player.z=player.z;
    window.__gf=[]; const _g=gFire; gFire=function(d,w){window.__gf.push(w);return _g.apply(this,arguments);};
    window.__ammo0=ammo; window.__a=${lane.a};
    yaw=__a-0.04; pitch=0;
    return true;
  })()`);
  return lane;
}

function settingsChecks() {
  // Row is a real Controls > Touch row (no longer x-nv) hidden on desktop by the x-tch CSS rule, in Off order.
  assert.ok(html.includes('@media not all and (pointer: coarse){#mSet .x-tch{display:none!important}}'), 'x-tch rows hidden on non-touch');
  const phoneRow = html.match(/<div class="srow[^"]*x-tch[^"]*"><span class="st-l">Aim assist<\/span><div class="seg" id="xAim">([\s\S]*?)<\/div><\/div>/);
  assert.ok(phoneRow, 'Aim assist row is a visible x-tch row (not x-nv)');
  assert.ok(!/x-nv/.test(phoneRow[0]), 'Aim assist row is not hidden with x-nv');

  const phoneStore = lsStore();
  const P = boot({ real3: true, seed: 3, coarse: true, ls: phoneStore });
  const pxe = P.xe;
  assert.deepEqual(xjson(P, `[...document.querySelectorAll("#xAim button")].map(b=>[b.dataset.v,b.textContent.trim()])`),
    [['off', 'Off'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], 'buttons are Off / Low / Medium / High');
  assert.deepEqual(xjson(P, `({aim:XS.aim,on:document.querySelector("#xAim button.on").dataset.v,row:xRowDef.seg.xAim,rowClass:document.querySelector("#xAim").closest(".srow").className})`),
    { aim: 'medium', on: 'medium', row: 'medium', rowClass: 'srow x-sr x-tch' }, 'phone default is Medium and row is a Touch row');
  pxe('document.querySelector(\'#xAim button[data-v="off"]\').click();true');
  assert.equal(pxe('XS.aim'), 'off'); assert.equal(String(phoneStore.getItem('vs.aim')), 'off', 'Off saved');
  pxe('document.querySelector(\'#xAim button[data-v="high"]\').click();true');
  assert.equal(pxe('XS.aim'), 'high'); assert.equal(String(phoneStore.getItem('vs.aim')), 'high', 'High saved');
  const R = boot({ real3: true, seed: 4, coarse: true, ls: phoneStore });
  assert.deepEqual(xjson(R, `({aim:XS.aim,on:document.querySelector("#xAim button.on").dataset.v})`), { aim: 'high', on: 'high' }, 'phone reload keeps High');
  R.xe('document.querySelector("#xAim").closest(".srow").querySelector(".x-reset").click();true');
  assert.equal(R.xe('XS.aim'), 'medium', 'phone row reset returns Medium');

  // Legacy saves: old "aim" / "fire" (auto-fire) are not valid new levels; they load the phone default Medium, never auto-fire.
  for (const old of ['aim', 'fire']) {
    const H = boot({ real3: true, seed: 5, coarse: true, ls: lsStore([['vs.aim', old]]) });
    assert.equal(H.xe('XS.aim'), 'medium', 'legacy vs.aim=' + old + ' loads phone default Medium');
  }
  const kept = boot({ real3: true, seed: 6, coarse: true, ls: lsStore([['vs.aim', 'low']]) });
  assert.equal(kept.xe('XS.aim'), 'low', 'valid saved Low loads on phone');

  // Desktop: Off by default, row hidden by x-tch, never touch controls.
  const D = boot({ real3: true, seed: 7, coarse: false });
  assert.deepEqual(xjson(D, `({aim:XS.aim,on:document.querySelector("#xAim button.on").dataset.v,row:xRowDef.seg.xAim,touch:xTouch})`),
    { aim: 'off', on: 'off', row: 'off', touch: false }, 'desktop default is Off');
  assert.ok(D.xe('document.querySelector("#xAim").closest(".srow").classList.contains("x-tch")'), 'desktop row has x-tch (CSS hides it)');
  const dleg = boot({ real3: true, seed: 8, coarse: false, ls: lsStore([['vs.aim', 'aim']]) });
  assert.equal(dleg.xe('XS.aim'), 'off', 'desktop legacy aim loads Off');
}

async function desktopChecks() {
  const H = boot({ real3: true, seed: 11, coarse: false });
  const xe = H.xe;
  await startMatch(H, false);
  setupFight(H);
  const y0 = xe('yaw'), p0 = xe('pitch');
  for (let i = 0; i < 30; i++) H.frameMs(1000 / 60);
  assert.equal(xe('yaw'), y0, 'desktop: no aim assist pull toward an enemy near the crosshair');
  assert.equal(xe('pitch'), p0, 'desktop: pitch unchanged');
  assert.equal(xe('XAA.slow'), 1, 'desktop: no touch slowdown');
  // Mouse look is unchanged (full sensitivity, no slowdown) while the enemy is near the crosshair.
  xe('drag=true;true');
  const k = xe('(0.07*Math.PI/180)*S.sens*(Math.tan((camera.fov*Math.PI)/360)/Math.tan((typeof xHipVFov==="function"?xHipVFov():window.ValorantFeel.C.verticalFov)*Math.PI/360))');
  const b = xe('yaw'); H.look(10, 0); const a = xe('yaw'); xe('drag=false;true');
  assert.ok(Math.abs((a - b) + 10 * k) < 1e-12, 'desktop mouse look keeps full sensitivity');
  assert.equal(H.errors.length, 0, 'desktop page errors: ' + JSON.stringify(H.errors.slice(0, 2)));
}

async function phoneChecks() {
  const H = boot({ real3: true, seed: 12, coarse: true });
  const xe = H.xe;
  const errs0 = H.errors.length, x0 = H.xErrCalls.length;
  await startMatch(H, true);
  const lane = setupFight(H);
  const a = lane.a;
  const clickLevel = (v) => xe(`document.querySelector('#xAim button[data-v="${v}"]').click();true`);
  const T = () => H.$('xT');
  const pd = (el, id, x, y) => H.dispatch(el, H.mkEvent('pointerdown', { pointerId: id, clientX: x, clientY: y, pointerType: 'touch' }));
  const pm = (el, id, x, y) => H.dispatch(el, H.mkEvent('pointermove', { pointerId: id, clientX: x, clientY: y, pointerType: 'touch' }));
  const pu = (id) => H.dispatch(T(), H.mkEvent('pointerup', { pointerId: id, pointerType: 'touch' }));
  const tapT = async (k, id) => { const btn = H.doc.querySelector(`#xT .tb[data-k="${k}"]`); assert.ok(btn, 'touch button ' + k); pd(btn, id, 900, 500); await adv(H, 50); pu(id); await adv(H, 80); };

  // Phone default Medium; fresh setup has a visible enemy 2.3 degrees to the left, crosshair level at eye height.
  assert.equal(xe('XS.aim'), 'medium');
  const yStart = a - 0.04, pStart = 0;
  xe(`yaw=${yStart};pitch=${pStart};XAA.slow=1;true`);
  H.frameMs(1000 / 60);
  const one = xjson(H, `({yaw,pitch,slow:XAA.slow,zone:XAIM_ZONE,dead:XAIM_DEAD})`);
  const d1 = one.yaw - yStart;
  assert.ok(d1 > 1e-5, 'phone Medium pulls the crosshair toward the enemy: ' + d1);
  assert.ok(d1 < 0.005, 'pull is gentle, not a snap: ' + d1 + ' rad in one frame');
  assert.ok(Math.abs(one.pitch - pStart) < 1e-9, 'on-body horizontal pull leaves pitch unchanged');
  assert.equal(one.slow, 0.86, 'Medium slowdown while near a visible enemy');

  // It converges but stops in the 0.3 degree dead zone (no lock / no aimbot).
  xe(`yaw=${a - 0.04};pitch=0;true`);
  for (let i = 0; i < 110; i++) H.frameMs(50);
  const settled = xjson(H, `({yaw,slow:XAA.slow,dead:XAIM_DEAD})`);
  const left = Math.abs(settled.yaw - a);
  assert.ok(left >= settled.dead * 0.98 && left < settled.dead * 1.5, 'stops at the 0.3 degree dead zone, not locked on centre: ' + left);
  assert.equal(settled.slow, 0.86, 'slowdown stays on while on the enemy');

  // Strength order: Off = none, Low < Medium < High pull and slowdown (all gentle, no snap).
  const strength = {};
  for (const v of ['off', 'low', 'medium', 'high']) {
    clickLevel(v);
    xe(`yaw=${a - 0.04};pitch=0;XAA.slow=1;true`);
    H.frameMs(1000 / 60);
    strength[v] = xjson(H, `({d:yaw-(${a}-0.04),slow:XAA.slow,aim:XS.aim,on:document.querySelector('#xAim button.on').dataset.v})`);
    assert.equal(strength[v].aim, v, 'setting applied live: ' + v);
    assert.equal(strength[v].on, v, 'button shows: ' + v);
    assert.ok(strength[v].d >= 0 && strength[v].d < 0.01, v + ' pull is gentle');
  }
  assert.equal(strength.off.d, 0, 'Off gives no pull');
  assert.equal(strength.off.slow, 1, 'Off gives no slowdown');
  assert.ok(strength.low.d > 0 && strength.low.d < strength.medium.d && strength.medium.d < strength.high.d, 'Low < Medium < High pull');
  assert.ok(strength.off.slow > strength.low.slow && strength.low.slow > strength.medium.slow && strength.medium.slow > strength.high.slow, 'slowdown grows Off > Low > Medium > High');

  // Vertical pull when the crosshair is just under the enemy (clamped to the body, not the head).
  clickLevel('medium');
  xe(`yaw=${a};pitch=-0.18;rcl=0;XAA.slow=1;true`);
  H.frameMs(1000 / 60);
  const up = xjson(H, `({pitch,slow:XAA.slow})`);
  assert.ok(up.pitch > -0.18 && up.pitch < -0.17, 'pulls gently up toward a low enemy: ' + up.pitch);
  assert.equal(up.slow, 0.86);

  // No auto-fire: many frames with the enemy on the crosshair fire nothing.
  xe(`yaw=${a};pitch=0;true`);
  for (let i = 0; i < 20; i++) H.frameMs(1000 / 60);
  const quiet = xjson(H, `({shots:window.__gf.length,ammo,ammo0:window.__ammo0})`);
  assert.equal(quiet.shots, 0, 'no auto-fire'); assert.equal(quiet.ammo, quiet.ammo0, 'no round spent without input');

  // Touch look slowdown through the real #xT drag path, and the player's swipe still wins.
  const yawAt = (v, setup) => xe(`(()=>{document.querySelector('#xAim button[data-v="${v}"]').click();yaw=${setup.yaw};pitch=0;XAA.slow=1;return true;})()`);
  yawAt('off', { yaw: a }); H.frameMs(1000 / 60);
  pd(T(), 101, 800, 300); let yb = xe('yaw'); pm(T(), 101, 810, 300); let ya = xe('yaw'); pu(101);
  const dOff = ya - yb;
  yawAt('medium', { yaw: a }); H.frameMs(1000 / 60);
  assert.equal(xe('XAA.slow'), 0.86, 'slowdown active before touch look');
  pd(T(), 102, 800, 300); yb = xe('yaw'); pm(T(), 102, 810, 300); ya = xe('yaw'); pu(102);
  const dOn = ya - yb;
  assert.ok(dOn < 0 && dOff < 0, 'touch swipe still drives the view in its own direction');
  assert.ok(Math.abs(dOn) > Math.abs(dOff) * 0.5 && Math.abs(dOn) < Math.abs(dOff), 'slowdown is slight, not a lock: ' + dOn + ' vs ' + dOff);
  assert.ok(Math.abs(Math.abs(dOn / dOff) - 0.86) < 0.02, 'Medium touch look runs at 86% near an enemy: ' + (dOn / dOff));
  // A bigger swipe away from the enemy is not cancelled by the gentle pull on the next frame.
  yawAt('medium', { yaw: a - 0.01 }); H.frameMs(1000 / 60);
  pd(T(), 103, 800, 300); pm(T(), 103, 850, 300); pu(103);
  H.frameMs(50);
  assert.ok(xe(`yaw < ${a} - 0.05`), 'player swipe away from the enemy still wins (yaw ' + xe('yaw') + ', target ' + a + ')');

  // Ads / zoom: pick the rifle, use the real touch zoom button, aim assist still pulls and slows in ADS.
  xe('FV.pri="Vandal";rw="pri";slots.pri={ammo:25,rsv:50};ammo=25;rsv=50;if(ads)setScope(false);yaw=' + (a - 0.04) + ';pitch=0;XAA.slow=1;true'); await adv(H, 100);
  await tapT('zoom', 104);
  assert.equal(xe('ads'), 1, 'touch zoom button enters ADS');
  xe(`yaw=${a - 0.04};pitch=0;XAA.slow=1;true`);
  H.frameMs(1000 / 60);
  const adsState = xjson(H, `({ads,yaw,slow:XAA.slow,zone:XAIM_ZONE})`);
  assert.ok(adsState.yaw > a - 0.04 && adsState.yaw < a, 'ADS: pulls gently toward the enemy: ' + adsState.yaw);
  assert.equal(adsState.slow, 0.86, 'ADS: slowdown active');
  await tapT('zoom', 105);
  assert.equal(xe('ads'), 0, 'touch zoom button leaves ADS');

  // Existing touch FIRE button still fires; aim assist never fired by itself.
  xe('if(ads)setScope(false);yaw=' + a + ';pitch=0;window.__gf.length=0;true'); H.frameMs(1000 / 60);
  const beforeFire = xjson(H, `({ammo,shots:window.__gf.length})`);
  await tapT('fire', 106);
  const afterFire = xjson(H, `({ammo,shots:window.__gf.length})`);
  assert.ok(afterFire.shots > beforeFire.shots, 'touch FIRE still fires a shot');
  assert.ok(afterFire.ammo < beforeFire.ammo, 'touch FIRE spends a round');
  assert.equal(beforeFire.shots, 0, 'still no shot before touch FIRE');

  // Wall / box solid between eye and enemy blocks the assist; clearing it restores the assist.
  clickLevel('medium');
  xe(`window.__wall=new THREE.Mesh(new THREE.BoxGeometry(4,4,4),new THREE.MeshBasicMaterial());__wall.position.set(player.x+${lane.tx - xe('player.x')}*0.5,1.2,player.z+${lane.tz - xe('player.z')}*0.5);__wall.updateMatrixWorld(true);solids.push(__wall);XLOS.clear();yaw=${a - 0.04};pitch=0;XAA.slow=1;true`);
  H.frameMs(1000 / 60);
  assert.equal(xe('yaw'), a - 0.04, 'enemy behind a wall: no pull');
  assert.equal(xe('XAA.slow'), 1, 'enemy behind a wall: no slowdown');
  xe(`solids.pop();XLOS.clear();yaw=${a - 0.04};true`);
  H.frameMs(1000 / 60);
  assert.ok(xe('yaw') > a - 0.04 && xe('XAA.slow') === 0.86, 'enemy in view again: pull and slowdown return');

  // Fog-of-war hidden enemy and off-screen enemies get nothing.
  xe(`__bot.fog=true;yaw=${a - 0.04};XAA.slow=1;true`); H.frameMs(1000 / 60);
  assert.equal(xe('yaw'), a - 0.04, 'fog-hidden enemy: no pull'); assert.equal(xe('XAA.slow'), 1, 'fog-hidden enemy: no slowdown');
  xe(`__bot.fog=false;yaw=${a + 0.5};XAA.slow=1;true`); H.frameMs(1000 / 60);
  assert.equal(xe('yaw'), a + 0.5, 'enemy outside the small angle: no pull'); assert.equal(xe('XAA.slow'), 1, 'outside the cone: no slowdown');
  xe(`yaw=${a + Math.PI};XAA.slow=1;true`); H.frameMs(1000 / 60);
  assert.equal(xe('yaw'), a + Math.PI, 'enemy behind the player: no pull'); assert.equal(xe('XAA.slow'), 1, 'behind the player: no slowdown');

  assert.equal(H.errors.length, errs0, 'phone page errors: ' + JSON.stringify(H.errors.slice(errs0, errs0 + 3)));
  assert.equal(H.xErrCalls.length, x0, 'phone loop errors: ' + JSON.stringify(H.xErrCalls.slice(x0, x0 + 3)));
  return { strength, dOff, dOn };
}

(async () => {
  settingsChecks();
  await desktopChecks();
  const r = await phoneChecks();
  console.log('Aim assist: PASS (phone/desktop defaults & persistence, desktop unchanged, gentle pull ' +
    [r.strength.low.d, r.strength.medium.d, r.strength.high.d].map((v) => v.toFixed(5)).join('/') +
    ' rad Low/Medium/High, 0.3 deg dead zone, touch slowdown ratio ' + (r.dOn / r.dOff).toFixed(2) +
    ', swipe wins, FIRE/zoom work, walls/fog/off-screen blocked, ADS assisted, no auto-fire)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
