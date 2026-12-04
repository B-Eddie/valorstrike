// Texture uploads per second in steady play (lane perf2, Jeff 2026-12-04 "why is the game choppy at High / 50 % scale"):
// a Chromium probe of ~30 s offline play (qa/perf2/tex0.js / tex1.js) found every texture upload during play was a skinned
// mesh's bone texture (texSubImage2D of a Float32Array from renderBufferDirect), ~75 / s: the first-person arms + the gun
// (whose two skinned meshes each kept their own Skeleton over the same bones) every frame, plus third-person agents whose
// pose had not changed (corpses, still bots). three flags the bone texture for upload on every Skeleton.update whether
// or not a matrix changed.
// Checked here with the page's own three (vendor/three) and the page's SCENE GRAPH PERF block (XSGR, index.html), driven
// by a model of three's per-frame skinned draw (Skeleton.update once per frame per drawn skeleton, then the draw, which
// uploads when the bone texture's version moved):
//  1. nothing changes -> 0 uploads per second after the first frame (deferred path and the shadow-pass path);
//  2. a bone moves every frame -> one upload per frame, and the texture holds exactly the matrices a fresh update gives;
//  3. a pose that holds still and then moves uploads on the frame it moves (never stale);
//  4. two skinned meshes over the same bones and bind matrices (the FP gun) share one Skeleton -> one upload per frame,
//     and xvFPLoad shares the gun's and the arms' skeletons (xvShareSkeletons, which only merges identical bones +
//     inverse bind matrices, so every vertex is skinned by the same numbers).
//   node work/test_bone_upload.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const ctx = { console, Math, Float32Array, Uint8Array, Uint16Array, Uint32Array, Int32Array, ArrayBuffer, DataView, Map, Set, WeakMap, Symbol, Promise, Array, Object, Number, JSON, Error, performance: { now: () => 0 } };
ctx.self = ctx.window = ctx.globalThis = ctx; ctx.scene = null; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'vendor', 'three', 'three.min.js'), 'utf8'), ctx);
assert(ctx.THREE && ctx.THREE.Skeleton, 'vendor three loaded');
const a = html.indexOf('const XSGR = {'), b0 = html.indexOf('\nfunction xsgrBind(', a), b = html.indexOf('\n}\n', b0);
assert(a > 0 && b0 > a && b > b0, 'XSGR block + xsgrBind in index.html');
const s0 = html.indexOf('function xvShareSkeletons('), s1 = html.indexOf('\n}\n', s0);
vm.runInContext(html.slice(a, b + 3) + html.slice(s0, s1 + 3) + '\nthis.XSGR = XSGR; this.xsgrBind = xsgrBind; this.xvShareSkeletons = xvShareSkeletons;', ctx);
const T = ctx.THREE;
// model of three's renderer for skinned draws: render() -> per drawn skinned mesh Skeleton.update() once per frame (frame
// guard), then renderBufferDirect, where setTexture2D uploads when texture.version differs from the uploaded version
function renderer(shadow) {
  const up = new Map(); let frame = 0; const r = { uploads: 0, shadowMap: { enabled: !!shadow, autoUpdate: !!shadow, needsUpdate: false } };
  r.renderBufferDirect = function (c, s, g, m, o) { const k = o.skeleton; if (!k.boneTexture) k.computeBoneTexture(); const t = k.boneTexture; if (up.get(t) !== t.version) { up.set(t, t.version); r.uploads++; } };
  r.render = function (s, c) { frame++; s.updateMatrixWorld(); const L = []; s.traverse((o) => { if (o.isSkinnedMesh) L.push(o); });
    for (const o of L) if (o.skeleton.frame !== frame) { o.skeleton.update(); o.skeleton.frame = frame; }
    for (const o of L) this.renderBufferDirect(c, s, o.geometry, o.material, o, null); };
  ctx.xsgrBind(r); return r;
}
function rig(nMesh, share) {
  const s = new T.Scene(), root = new T.Bone(); let p = root; const bones = [root];
  for (let i = 0; i < 16; i++) { const q = new T.Bone(); q.position.set(0, 0.1, 0); p.add(q); bones.push(q); p = q; }
  const meshes = [];
  for (let i = 0; i < nMesh; i++) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 1, 0, 1, 0, 0], 3));
    const m = new T.SkinnedMesh(g, new T.MeshBasicMaterial()); if (i === 0) m.add(root); s.add(m); m.updateMatrixWorld(true);
    m.bind(new T.Skeleton(bones.slice())); meshes.push(m); } // a fresh Skeleton per mesh over the same bones (SkeletonUtils.clone)
  if (share) ctx.xvShareSkeletons(s);
  return { s, cam: new T.PerspectiveCamera(), bones, meshes };
}
function run(R, X, frames, step) { const u0 = R.uploads; for (let f = 0; f < frames; f++) { if (step) step(f); R.render(X.s, X.cam); } return R.uploads - u0; }
const FR = 60; // run(R, X, 2) warm-up: frame 1 creates the bone texture, frame 2 records the first flagged set
// 1. nothing changes
for (const shadow of [false, true]) {
  const R = renderer(shadow), X = rig(1); run(R, X, 2);
  const n = run(R, X, FR); console.log(`static, ${shadow ? 'shadow pass' : 'deferred'}: ${n} uploads / s`);
  assert.equal(n, 0, 'an unchanged pose uploads nothing');
}
// 2. moves every frame, texture contents exact
{ const R = renderer(false), X = rig(1); run(R, X, 2);
  const n = run(R, X, FR, (f) => { X.bones[3].rotation.z = 0.01 * (f + 1); }); console.log(`animated: ${n} uploads / s`);
  assert.equal(n, FR, 'every changed frame uploads');
  const k = X.meshes[0].skeleton, got = Float32Array.from(k.boneTexture.image.data.subarray(0, k.bones.length * 16));
  const ref = new T.Skeleton(k.bones, k.boneInverses); ref.update(); assert.deepEqual(got, Float32Array.from(ref.boneMatrices), 'texture data = fresh bone matrices'); }
// 3. hold then move
{ const R = renderer(false), X = rig(1); run(R, X, 2); assert.equal(run(R, X, 30), 0);
  assert.equal(run(R, X, 1, () => { X.bones[5].position.x = 0.02; }), 1, 'the frame the pose moves uploads'); assert.equal(run(R, X, 10), 0); }
// 4. two meshes over the same bones (FP gun)
{ const R = renderer(false), X = rig(2, true); assert.equal(X.meshes[0].skeleton, X.meshes[1].skeleton, 'identical skeletons shared'); run(R, X, 2);
  const n = run(R, X, FR, (f) => { X.bones[2].rotation.x = 0.02 * (f + 1); }); console.log(`gun (2 skinned meshes, shared skeleton), animated: ${n} uploads / s`);
  assert.equal(n, FR, 'one upload per frame for the shared skeleton'); }
{ const f0 = html.indexOf('function xvFPLoad('), f1 = html.indexOf('\n}\n', f0), F = html.slice(f0, f1);
  assert(/xvShareSkeletons\(ws\)/.test(F) && /xvShareSkeletons\(sc\)/.test(F), 'xvFPLoad shares the FP gun and arms skeletons'); }
console.log('test_bone_upload PASS');
