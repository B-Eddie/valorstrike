// Graphics preset -> CUSTOM (lane perf2, Jeff 2026-12-04: choppy at High + 50 % render scale, shadows off): picking HIGH and
// then only the 50 % scale turned the set into CUSTOM, which dropped the preset's pixel-ratio cap (XS.prc 2 -> 0, no cap)
// and its shadow-map size (XS.shm 2048 -> 0, so 512 at <= 0.7 scale), and the bot animation LOD distance stayed at HIGH's
// 60 m for the session but came back as 40 m after a reload (XS.lod unset).
// Checked with the page's own preset code (index.html xGQP / xGQSync / xGQApply and the boot-time restore), in a vm:
//  1. HIGH then scale 50 %: CUSTOM keeps HIGH's pixel-ratio cap and shadow-map size (the preset it came from, vs.gqb);
//  2. a reload restores the same CUSTOM set: same caps, same LOD distance;
//  3. the LOD distance in CUSTOM is the same before and after the reload (40 m, the reload value);
//  4. CUSTOM from MEDIUM keeps MEDIUM's caps; picking a preset again still sets all of its values (HIGH: 60 m).
//   node work/test_gq_custom.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const H = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (a, b) => { const i = H.indexOf(a), j = H.indexOf(b, i); assert(i > 0 && j > i, 'index.html has ' + a); return H.slice(i, j); };
const SRC = cut('const xGQP = {', '\nfunction xSkyApply') + '\n' + cut('function xGQSync() {', '\nxSeg("xGQ"') + '\n';
const BOOT = cut('try { let g = null; try { g = localStorage.getItem("vs.gq"); }', '\n// Aim assist');
const XS0 = cut('const XS = {', ';'); // the page's boot defaults
function page(store) {
  const G = { localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, $: () => ({ querySelectorAll: () => [] }), xSegOn() {}, xAAMem: {}, xAASet() {}, xRemake() {}, xApplyShadows() {}, resize() {}, xSkyApply() {}, xLowDev: false, xAA0: true, console };
  vm.createContext(G); vm.runInContext(XS0 + ';globalThis.XS = XS;' + SRC + ';globalThis.apply = xGQApply; globalThis.sync = xGQSync; globalThis.vidSave = xVidSave;', G);
  return G;
}
const lod = (XS) => XS.lod || 40; // every call site reads (XS.lod || 40)
const snap = (XS) => ({ prc: XS.prc, shm: XS.shm, lod: lod(XS), scale: XS.scale, res: XS.res, shd: XS.shd });
// 1. HIGH, shadows off, 50 % scale (the xRsc / xShd handlers set the knob, the #xVid click then runs xGQSync)
const store = {}; let P = page(store);
P.apply('high'); assert.equal(store['vs.gq'], 'high'); assert.equal(lod(P.XS), 60);
P.XS.shd = 'off'; P.vidSave(); P.sync(); P.XS.scale = '0.5'; store['vs.rs'] = '0.5'; P.sync();
assert.equal(store['vs.gq'], 'custom'); assert.equal(store['vs.gqb'], 'high');
const live = snap(P.XS); console.log('HIGH -> shadows off + 50 %:', JSON.stringify(live));
assert.equal(live.prc, 2, 'CUSTOM keeps HIGH pixel-ratio cap'); assert.equal(live.shm, 2048, 'CUSTOM keeps HIGH shadow-map size');
// 2. + 3. reload: fresh XS defaults, the boot-time restore (vs.rs is restored by the xRsc init before it)
P = page(store); P.XS.scale = store['vs.rs']; vm.runInContext(BOOT, P);
const re = snap(P.XS); console.log('after reload:', JSON.stringify(re));
assert.deepEqual(re, live, 'reload restores the same CUSTOM set'); assert.equal(re.lod, 40, 'CUSTOM LOD = the reload value');
// 4. CUSTOM from MEDIUM; presets still whole
{ const s = {}; const Q = page(s); Q.apply('medium'); Q.XS.scale = '0.5'; Q.sync();
  assert.equal(s['vs.gq'], 'custom'); assert.equal(Q.XS.prc, 2); assert.equal(Q.XS.shm, 1024); assert.equal(lod(Q.XS), 40);
  Q.apply('high'); assert.deepEqual(snap(Q.XS), { prc: 2, shm: 2048, lod: 60, scale: '1', res: 'retina', shd: 'all' });
  Q.apply('low'); assert.deepEqual(snap(Q.XS), { prc: 1, shm: 512, lod: 25, scale: '1', res: 'std', shd: 'off' }); }
console.log('test_gq_custom PASS');
