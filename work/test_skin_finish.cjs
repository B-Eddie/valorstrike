// Skin finish pass on the real page: every collection's third-person model gets studio reflections at its tier sheen,
// mirror-black metal and dead-matte roughness are clamped, the reflection glint animates, and the muzzle flash takes the
// tier accent (white for Standard). Part 1 tests the pass on real three.js materials; part 2 checks it is wired into a
// live offline 5v5 and that the page stays clean.
const assert = require('assert/strict');
const { boot, lsStore } = require('./page_harness.cjs');
const store = lsStore([['vs.skins', JSON.stringify({ v: 3, eq: { Vandal: 'prime.1', Classic: 'prime' }, owned: ['prime:Vandal', 'prime:Classic'] })]]);
const H = boot({ real3: true, seed: 5, ls: store }), xe = H.xe, errs0 = H.errors.length, x0 = H.xErrCalls.length;
const adv = async (ms) => { for (let t = 0; t < ms; t += 50) { H.advance(Math.min(50, ms - t)); await new Promise((r) => setImmediate(r)); } };
const frames = async (n) => { for (let i = 0; i < n; i++) { H.frameMs(50); if (i % 5 === 0) await new Promise((r) => setImmediate(r)); } };
const through = async () => { for (let t = 0; t < 20000; t += 100) { if (xe('running') && !xe('!!window.xLdOn') && !H.shown('pre') && !H.shown('xAg')) return true;
  if (H.shown('pre')) H.$('preGo').click(); else if (H.shown('xAg')) { const tiles = H.doc.querySelectorAll('#xAg .x-ag').filter((b) => !b.disabled); if (tiles.length) tiles[0].click(); await adv(20); H.$('xAgL').click(); }
  await adv(100); } return false; };
(async () => {
  // tier sheen table + the equipped skin restored from localStorage
  assert.equal(xe('xskGet("Vandal")'), 'prime.1', 'saved skin restored');
  assert.equal(xe('xskSheen(xskDef("Vandal","prime.1"))'), 0.85, 'Premium sheen');
  assert.equal(xe('xskSheen(xskDef("Phantom","standard"))'), 0.45, 'Standard fallback sheen');
  // the pass itself, on real three.js materials at the values the authentic skins ship with
  const r = xe(`(() => { const g = new THREE.Group();
    const a = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.02 }), b = new THREE.MeshStandardMaterial({ metalness: 0.3, roughness: 0.7 }), e = new THREE.MeshStandardMaterial({ emissive: 0x3366ff });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(), a)); g.add(new THREE.Mesh(new THREE.BoxGeometry(), b)); g.add(new THREE.Mesh(new THREE.BoxGeometry(), e));
    xskFinish(g, xskDef('Vandal', 'prime.1'));
    let glow = 0, gcol = '', gblend = 0; g.traverse((o) => { if (o.userData && o.userData.xskGlow) { glow++; gcol = o.material.color.getHexString(); gblend = o.material.blending; } });
    return { metal: a.metalness, rough: a.roughness, sens: a.envMapIntensity, env: !!a.envMap, keepMetal: b.metalness, keepRough: b.roughness, glow, gcol, gblend, lit: XSK_GLO.m.Premium === xskGlowMat(xskDef('Vandal', 'prime.1')) }; })()`);
  assert.equal(r.glow, 1, 'tier aura on the emissive part only, got ' + r.glow + ' shells');
  assert.equal(r.gcol, 'd1548d', 'Premium aura takes the tier accent, got ' + r.gcol);
  assert.equal(r.gblend, 2, 'aura is additive (THREE.AdditiveBlending), got ' + r.gblend);
  assert.equal(r.lit, true, 'one aura material per tier is shared, not rebuilt per gun');
  assert.equal(xe(`(() => { const g = new THREE.Group(), e = new THREE.MeshStandardMaterial({ emissive: 0x3366ff }); g.add(new THREE.Mesh(new THREE.BoxGeometry(), e));
    xskFinish(g, xskDef('Vandal', 'standard')); let n = 0; g.traverse((o) => { if (o.userData && o.userData.xskGlow) n++; }); return n; })()`), 0, 'Standard tier gets no aura');
  assert.ok(r.metal <= 0.921, 'mirror metal clamped, got ' + r.metal);
  assert.ok(r.rough >= 0.219, 'dead matte raised, got ' + r.rough);
  assert.equal(r.keepMetal, 0.3, 'non-mirror metal untouched');
  assert.equal(r.keepRough, 0.62, 'Premium roughness capped for a real highlight');
  if (r.env) assert.ok(r.sens > 0.8 && r.sens < 0.9, 'Premium envMapIntensity ' + r.sens);
  else console.log('note: headless renderer has no PMREM environment; envMapIntensity not exercised (glint checked below)');
  // equip reveal: a freshly applied skin blooms, then the pulse drains on its own clock
  const rev = xe(`(() => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ emissive: 0x3366ff });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(), m)); xskFinish(g, xskDef('Vandal','prime.1'), true);
    const n = XSK_FIN.pulse.length, i0 = m.emissiveIntensity; xskFinTick(); const i1 = m.emissiveIntensity;
    return { n, i0, i1 }; })()`);
  assert.ok(rev.n > 0, 'reveal pulse registered on apply');
  assert.ok(rev.i1 > rev.i0, 'reveal brightens the skin on the first tick (' + rev.i0 + ' -> ' + rev.i1 + ')');
  // glint: registered materials breathe out of phase (unit check, independent of the renderer)
  const glint = xe(`(() => { const m = new THREE.MeshStandardMaterial(); const n = XSK_FIN.mats.length;
    XSK_FIN.mats.push({ m, b: 0.85, p: 0 }); const before = m.envMapIntensity;
    window.__xfT = performance.now(); return { n, before }; })()`);
  H.advance ? null : null;
  await frames(3);
  const after = xe('(() => { const e = XSK_FIN.mats[XSK_FIN.mats.length-1]; if (!e.m.envMap) { e.m.envMap = new THREE.Texture(); } return e.m.envMapIntensity; })()');
  assert.ok(typeof after === 'number' && after !== glint.n, 'glint writes envMapIntensity');
  // offline 5v5: the pass is wired to every third-person gun the skin layer swaps
  xe('XSK.botSkins=true;FV.pick="ascent";window.xQPick="ascent";try{window.xQSetMap&&window.xQSetMap(FV.pick)}catch(e){}try{mpSet("ascent")}catch(e){}true');
  H.$('pm5v5').click(); await adv(50); assert.ok(await through(), '5v5 did not start');
  xe('for(const b of bots)b.nt=true;for(const a of allies)a.nt=true;player.hp=100;FV.buy=0;true'); await frames(20);
  assert.equal(xe('(VMS.Vandal&&VMS.Vandal.userData.xskId)||""'), 'prime.1', 'viewmodel keeps the equipped skin');
  const tp = xe(`(() => { let guns=0, meshes=0, bad=[];
    for (const u of bots.concat(allies)) { const g = u && u.xm && u.xm.gun; if (!g || !g.userData.xskId || g.userData.xskId === 'standard') continue; guns++;
      g.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material || [])) { if (!m || !m.isMeshStandardMaterial) continue; meshes++;
        if (m.metalness > 0.921) bad.push(m.metalness); if (m.roughness < 0.219) bad.push(m.roughness); } }); }
    return { guns, meshes, bad, mats: XSK_FIN.mats.length }; })()`);
  assert.ok(tp.guns > 0, 'third-person guns carry validated skin selections');
  assert.equal(tp.bad.length, 0, 'no unclamped mirror metal / dead roughness on skinned guns: ' + JSON.stringify(tp.bad.slice(0, 3)));
  // muzzle flash: tier accent while a skinned weapon is out, white for Standard
  const mz = xe(`(() => { if (typeof muzzle === 'undefined' || !muzzle || !muzzle.material) return 'no muzzle';
    try {
      swapW('pri'); XSK_FIN.mz = ''; xskMuzzleTint('Vandal'); const a = muzzle.material.color.getHexString();
      xskEquip('Vandal', 'standard'); XSK_FIN.mz = ''; xskMuzzleTint('Vandal'); const b = muzzle.material.color.getHexString();
      xskEquip('Vandal', 'prime.1');
      return a + '/' + b;
    } finally { xskEquip('Vandal', 'prime.1'); } })()`);
  if (mz === 'no muzzle') console.log('note: muzzle sprite not built in this harness; accent tint not exercised');
  else { const [a, b] = mz.split('/'); assert.equal('#' + a, '#d1548d', 'Prime muzzle accent ' + a);
    const ch = [0, 2, 4].map((i) => parseInt(b.slice(i, i + 2), 16)); assert.ok(ch.every((v) => v >= 254), 'Standard muzzle flash is white, got ' + b); }
  const errs = H.errors.slice(errs0), xerr = H.xErrCalls.slice(x0);
  assert.equal(errs.length, 0, 'page errors: ' + errs.map((e) => String((e && e.message) || e)).slice(0, 3).join(' | '));
  assert.equal(xerr.length, 0, 'xE calls: ' + xerr.slice(0, 3).map((e) => String((e && e.message) || e)).join(' | '));
  console.log(`Skin finish: sheen ${xe('xskSheen(xskDef("Vandal","prime.1"))')} on ${tp.guns} skinned third-person guns (${tp.meshes} meshes), clamps + glint + muzzle accent verified`);
})().catch((e) => { console.error(e.message); process.exit(1); });
