// Knife wall marks (VALORANT: a knife slice on a wall leaves a short pale slash, patch 4.01 instant wall feedback).
// The mark reuses the gun impact decal pool (BFX.d / BFX.dm, 24 decals on phones, 64 on desktop, one draw call, 20 s life,
// last 2 s fade) with the spare atlas cell (2,1) drawn as a short pale scratch. No new mesh, material or tracer.
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const { boot, lsStore } = require('./page_harness.cjs');
const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// ---- wiring in the real source ----
assert.match(html, /cell\(2, 1, \(\) => \{ \/\/ knife wall slash/, 'atlas spare cell (2,1) is the knife slash');
assert.match(html, /if \(!kn\) bFx\(null, ray\.ray\.direction, xSurfHit\(hit, ray\.ray\.direction, sf\), sf\); else if \(!\(hit && hit\.object && hit\.object\.userData && \(hit\.object\.userData\.bot \|\| hit\.object\.userData\.aim \|\| hit\.object\.userData\.sw \|\| hit\.object\.userData\.ld\)\)\) kWallMark\(hit, ray\.ray\.direction, sf\);/,
  '5v5 / retake / dm / comp knife swing marks a wall hit (skips bots and scripted walls)');
assert.match(html, /kWallMark\(hit, ray\.ray\.direction, KNIFE_RANGE\)/, 'Operator Duel knife marks walls');
assert.match(html, /else if \(!t\) kWallMark\(h, ray\.ray\.direction, 200\)/, 'Aim training knife marks walls');
const fn = html.slice(html.indexOf('function kWallMark('), html.indexOf('function bfxTr('));
assert.ok(fn.length > 100, 'kWallMark exists');
assert.doesNotMatch(fn, /new THREE\.(Mesh|Material|Geometry|PlaneGeometry|BufferGeometry)|bfxTr\(|document\.createElement/,
  'kWallMark uses the existing pooled decal mesh/material only (no new mesh, material or tracer)');
assert.match(fn, /at\.array\[i \* 3\] = 2; at\.array\[i \* 3 \+ 1\] = 1; at\.array\[i \* 3 \+ 2\] = 1;/, 'slash cell (2,1), full alpha');
assert.match(fn, /BFX\.d\[i\]\.tb = performance\.now\(\) \/ 1000;/, 'same 20 s life / fade timer as gun decals');
assert.match(fn, /if \(bcl === BS\.WATER\) return;/, 'no mark on water');
assert.match(fn, /if \(u\.bot \|\| u\.aim \|\| u\.sw \|\| u\.ld\) return;/, 'no mark on agents or scripted walls');

// ---- runtime on the real page (pooled decal mesh + real three) ----
const H = boot({ real3: true, seed: 11, ls: lsStore() }), xe = H.xe;
const r = xe(`(() => {
  const out = {};
  bfxInit();
  const dm = BFX.dm, n0 = BFX.di;
  const mkHit = (name, ud) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ name: name || 'Concrete' }));
    o.userData = Object.assign({}, ud || {}); o.updateMatrixWorld(true); scene.add(o);
    return { point: new THREE.Vector3(0, 1.5, 0), face: { normal: new THREE.Vector3(0, 0, 1) }, object: o, distance: 1.5 };
  };
  const h = mkHit('Concrete_M0'), ch0 = scene.children.length;
  kWallMark(h, new THREE.Vector3(0, 0, -1), 2);
  const i = (BFX.di - 1) % BFX.d.length, at = BFX.dm.geometry.attributes.aDc;
  out.cell = [at.array[i * 3], at.array[i * 3 + 1], at.array[i * 3 + 2]];
  out.tbSet = !!BFX.d[i].tb; out.one = BFX.di - n0;
  const m = new THREE.Matrix4(); m.fromArray(dm.instanceMatrix.array, i * 16);
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); m.decompose(p, q, sc);
  out.long = Math.max(sc.x, sc.y, sc.z) * 0.1; out.short = Math.min(sc.x, sc.y, sc.z) * 0.1; out.pos = [p.x, p.y, p.z]; // plane is 0.1 m
  out.children = scene.children.length - ch0;
  // second slash reuses the same pool (ring buffer), no extra scene child
  kWallMark(h, new THREE.Vector3(0, 0, -1), 2);
  out.two = BFX.di - n0; out.children2 = scene.children.length - ch0;
  // bots are not marked
  const hb = mkHit('Concrete_M0', { bot: true }), d1 = BFX.di; kWallMark(hb, new THREE.Vector3(0, 0, -1), 2); out.botSkip = BFX.di - d1;
  // a swing into empty air (no wall within reach) leaves nothing and does not throw
  const d2 = BFX.di; kWallMark(null, new THREE.Vector3(0, 1, 0), 2); out.airSkip = BFX.di - d2;
  // the shared fade removes the mark after 20 s
  const j = (n0) % BFX.d.length; BFX.d[j].tb = performance.now() / 1000 - 20.5; bfx2Tick(0.2);
  out.faded = !BFX.d[j].tb && dm.instanceMatrix.array[j * 16] === 0 && dm.instanceMatrix.array[j * 16 + 5] === 0;
  return out;
})()`);
assert.deepEqual(Array.from(r.cell), [2, 1, 1], 'knife decal uses the slash atlas cell');
assert.equal(r.one, 1, 'one wall hit adds one decal'); assert.equal(r.two, 2, 'second hit reuses the pool');
assert.ok(r.tbSet, 'decal gets the shared fade timer');
assert.ok(r.long > 0.2 && r.long < 0.35, 'slash is ~0.25-0.3 m long, got ' + r.long);
assert.ok(r.short > 0.035 && r.short < 0.09, 'slash is ~0.05-0.07 m wide (not a round bullet hole), got ' + r.short);
assert.ok(r.long > r.short * 3, 'slash is elongated, not round');
assert.ok(Math.abs(r.pos[2] - 0.002) < 1e-6, 'decal sits 2 mm off the wall');
assert.equal(r.children, 0, 'no new scene object for a knife mark');
assert.equal(r.children2, 0, 'still no new scene object on repeats');
assert.equal(r.botSkip, 0, 'knife hitting a bot leaves no wall mark');
assert.equal(r.airSkip, 0, 'knife into empty air leaves no mark');
assert.equal(r.faded, true, 'mark fades and returns to the pool like gun decals');
console.log('knife wall mark: PASS (pale slash in decal atlas cell 2,1 from the shared pooled BFX decal mesh, elongated ~0.25x0.06 m, 20 s fade, no new objects, bots/air skipped)');
