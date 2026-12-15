// Node test: async Kingdom Archives device models must not touch a finished effect's objects.
// Reproduces the Sunset deathmatch crash: an fx ends (dfxDone clears fx.objs) before xvLoad resolves.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const start = html.indexOf("// ---- KINGDOM ARCHIVES DEVICE MODELS ----");
const end = html.indexOf("// ---- END KINGDOM ARCHIVES DEVICE MODELS ----");
assert(start > 0 && end > start, "KAD block not found in index.html");
let block = html.slice(start, end);
const inject = "G_.__kadTest = { kadStatic: kadStatic, kadCreature: kadCreature, kadBarrierMesh: kadBarrierMesh, kadSdrone: kadSdrone };\n";
const close = block.lastIndexOf("})();");
assert(close > 0, "KAD IIFE close not found");
block = block.slice(0, close) + inject + block.slice(close);

function makeThree() {
  class V3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    setScalar(s) { this.x = this.y = this.z = s; return this; }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  }
  class Obj {
    constructor() {
      this.children = []; this.parent = null; this.visible = true;
      this.position = new V3(); this.rotation = new V3(); this.scale = new V3(1, 1, 1);
      this.userData = {}; this.isMesh = false; this.name = "";
    }
    add(o) {
      if (!o) return this;
      if (o.parent) o.parent.remove(o);
      this.children.push(o); o.parent = this; return this;
    }
    remove(o) {
      const i = this.children.indexOf(o);
      if (i >= 0) { this.children.splice(i, 1); if (o.parent === this) o.parent = null; }
      return this;
    }
    traverse(fn) { fn(this); for (const c of this.children) c.traverse(fn); }
    lookAt() {}
    updateMatrixWorld() {}
  }
  class Group extends Obj {}
  class Mesh extends Obj {
    constructor(geo, mat) { super(); this.isMesh = true; this.geometry = geo || {}; this.material = mat || { clone() { return Object.assign({}, this); } }; }
  }
  class Box3 {
    constructor() { this.min = new V3(0, 0, 0); this.max = new V3(1, 1, 1); }
    setFromObject() { return this; }
    getSize(v) { v.set(1, 1, 1); return v; }
  }
  function makeSceneObj() {
    const g = new Group();
    const mesh = new Mesh();
    g.add(mesh);
    return g;
  }
  return {
    Vector3: V3, Object3D: Obj, Group, Mesh, Box3,
    SkeletonUtils: { clone(o) { return makeSceneObj(); } },
  };
}

const deferreds = [];
function xvLoad(slug) {
  let resolve, reject;
  const p = new Promise((res, rej) => { resolve = res; reject = rej; });
  deferreds.push({ slug, resolve, reject });
  return p;
}

const scene = {
  children: [],
  add(o) { if (o.parent) o.parent.remove(o); if (!this.children.includes(o)) this.children.push(o); o.parent = this; return this; },
  remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1); if (o && o.parent === this) o.parent = null; return this; },
};

const ctx = {
  console, Promise, setTimeout, clearTimeout,
  THREE: makeThree(), scene, xvLoad,
  vtxPush() {},
  A18C: { sdrone: { life: 8 }, globule: { reclaim: 10 } },
};
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(block, ctx, { filename: "kad-block.js" });
const T = ctx.__kadTest;
const THREE = ctx.THREE;
const KAD = ctx.KAD;
assert(T && KAD && KAD.live, "KAD test exports missing");

const gltf = () => ({ scene: { isGroup: true }, animations: [] });
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
function reset() { scene.children.length = 0; KAD.live.length = 0; }

(async () => {
  // 1. kadStatic: effect ends (dfxDone clears objs and detaches placeholder) before model resolves
  reset();
  const o0 = new THREE.Object3D();
  scene.add(o0);
  const h = { fx: { objs: [o0], __dead: 0, tick() {}, done() {} } };
  T.kadStatic(h, "test-static", { height: 1 });
  assert.strictEqual(o0.userData.kad, true, "kad flag set at call time");
  // effect ends while load is pending, like dfxDone
  h.fx.__dead = 1; h.fx.objs.length = 0; scene.remove(o0);
  deferreds.shift().resolve(gltf());
  await flush();
  assert.strictEqual(scene.children.length, 0, "no model attached after effect ended");
  assert.strictEqual(KAD.live.length, 0, "no KAD.live record after effect ended");
  assert.ok(!o0.userData.kad, "kad flag cleared on stale resolve");

  // 2. kadStatic: effect ends before load rejects
  reset();
  const o1 = new THREE.Object3D();
  scene.add(o1);
  const h1 = { fx: { objs: [o1], __dead: 0, tick() {}, done() {} } };
  T.kadStatic(h1, "test-static-reject", { height: 1 });
  h1.fx.__dead = 1; h1.fx.objs.length = 0; scene.remove(o1);
  deferreds.shift().reject(new Error("network down"));
  await flush();
  assert.ok(!o1.userData.kad, "kad flag cleared on stale reject");
  assert.strictEqual(KAD.live.length, 0, "no KAD.live record on stale reject");

  // 3. control: live effect still gets the model attached and cleaned up by its done wrapper
  reset();
  const o2 = new THREE.Object3D();
  scene.add(o2);
  let ended = false;
  const h2 = { fx: { objs: [o2], __dead: 0, tick() {}, done() { ended = true; } } };
  T.kadStatic(h2, "test-static-live", { height: 1 });
  deferreds.shift().resolve(gltf());
  await flush();
  assert.strictEqual(scene.children.length, 2, "model added while effect is alive");
  assert.strictEqual(KAD.live.length, 1, "KAD.live record created for live effect");
  h2.fx.done();
  assert.ok(ended, "original fx.done still called");
  assert.strictEqual(KAD.live.length, 0, "done wrapper detaches model");
  assert.strictEqual(scene.children.length, 1, "model removed from scene on done");

  // 4. kadCreature: group removed before load resolves
  reset();
  const g = new THREE.Group(); g.isGroup = true;
  scene.add(g);
  const h3 = { fx: { objs: [g], __dead: 0, tick() {}, done() {} } };
  T.kadCreature(h3, "test-creature", { height: 1 });
  h3.fx.__dead = 1; h3.fx.objs.length = 0; scene.remove(g);
  deferreds.shift().resolve(gltf());
  await flush();
  assert.strictEqual(KAD.live.length, 0, "kadCreature bails after effect ended");
  assert.strictEqual(scene.children.length, 0, "kadCreature adds nothing after effect ended");

  // 5. kadBarrierMesh: effect dead before load resolves
  reset();
  const orb = new THREE.Object3D();
  KAD.live = [];
  const h4 = { orbs: [orb], fx: { __dead: 0, done: null }, update() {} };
  T.kadBarrierMesh(h4);
  assert.strictEqual(orb.userData.kad, true, "barrier orb flag set");
  h4.fx.__dead = 1;
  deferreds.shift().resolve(gltf());
  await flush();
  assert.strictEqual(KAD.live.length, 0, "kadBarrierMesh bails after effect ended");
  assert.ok(!orb.userData.kad, "barrier orb flag cleared");
  assert.strictEqual(typeof h4.update, "function", "dead barrier does not wrap update");

  // 6. kadSdrone: handle done before load resolves
  reset();
  const h5 = T.kadSdrone({ x: 1, y: 2, z: 3 });
  assert.ok(h5 && h5.fx, "sdrone handle returned");
  h5.fx.done();
  deferreds.shift().resolve(gltf());
  await flush();
  assert.strictEqual(KAD.live.length, 0, "kadSdrone bails after done");
  assert.strictEqual(scene.children.length, 0, "kadSdrone adds no model after done");

  console.log("kad_static_race: PASS (6 cases; stale resolve/reject, live control, creature, barrier, sdrone)");
})().catch((e) => { console.error(e); process.exit(1); });
