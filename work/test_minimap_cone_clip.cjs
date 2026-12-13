// VALORANT's minimap vision cone is a light wedge that is CLIPPED BY WALLS: it shows the angles a player can actually
// see, not a fan drawn through geometry (the game bakes a cone mesh per map for this; Riot's own dev notes on the 2020
// cone glitch describe "a separate vision cone mesh" per map). This page raycasts the map's collision BVH instead.
// Before this, the cone was a plain wedge of the camera FOV at a 22-44 px radius, so it drew through every wall and was
// a different size for you and for teammates (0.5 rad, icon-relative).
//  1. with a collision world the cone is a polygon of NM_CONE_N+1 rays, no arc;
//  2. a ray that meets a wall stops at the wall; one that meets nothing runs to NM_CONE_R;
//  3. teammates use the same FOV half-angle as you (they see the same 103 deg), not a fixed 0.5 rad;
//  4. without a collision world (blockout minimap, tests) the plain wedge is still drawn.
const fs = require('fs'), vm = require('vm'), assert = require('assert/strict');
const s = fs.readFileSync('work/native_maps_runtime.js', 'utf8');
const a = s.indexOf('function nmMapProjection('), b = s.indexOf('\n{const map=minimap', a);
assert.ok(a > 0 && b > a, 'minimap block found');
let t = 1000, paths = [], color, rays = 0;
const ctx = { rect() {}, setTransform() {}, clip() {}, transform() {}, translate() {}, rotate() {}, scale() {}, strokeText() {}, clearRect() { paths = []; }, fillRect() {},
  beginPath() { paths.push({ arcs: [], lines: [] }); }, closePath() {},
  arc(x, z, r, a0, a1) { paths.at(-1) && paths.at(-1).arcs.push({ x, z, r, a0, a1 }); },
  fill() { const p = paths.at(-1); if (p && !p.fill) p.fill = color; }, stroke() {},
  moveTo(x, z) { paths.at(-1) && paths.at(-1).lines.push([x, z]); }, lineTo(x, z) { paths.at(-1) && paths.at(-1).lines.push([x, z]); },
  fillText() {}, save() {}, restore() {}, drawImage() {},
  globalAlpha: 1, set fillStyle(v) { color = v; }, get fillStyle() { return color; }, strokeStyle: '', lineWidth: 1, font: '', textAlign: '' };
const V = class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
class Ray { constructor() { this.origin = new V(0, 0, 0); this.direction = new V(0, 0, 1); } }
class Img { constructor() { this.complete = false; this.naturalWidth = 0; this._src = ''; } set src(v) { this._src = v; this.complete = true; this.naturalWidth = 256; } get src() { return this._src; } }
const off = () => { const cv = { width: 0, height: 0 }; const x = { save() {}, restore() {}, beginPath() {}, arc() {}, clip() {}, fillRect() {}, clearRect() {}, fill() {}, stroke() {}, drawImage() {}, set fillStyle(v) {}, globalAlpha: 1 }; cv.getContext = () => x; return cv; };
const c = { Math, String, Number, performance: { now: () => (t += 200) }, running: true, player: { x: 0, y: 0, z: 0, hp: 100 }, mode: 'five', FV: { atk: false, sp: { st: 'carry' } }, yaw: -Math.PI / 2,
  XCALL: {}, minimap: {}, window: { devicePixelRatio: 2 }, J: { rvT: 0, rv: [], pick: 'Phoenix' }, mmVis: new Set(), mmPrev: new Set(), mmLost: new Map(),
  camera: { fov: 70.53, aspect: 16 / 9 }, $() { return { classList: { toggle() {} } }; }, MM: { width: 320, height: 320, getBoundingClientRect: () => ({ width: 160 }) },
  mmx: ctx, allies: [], bots: [], los: () => true, pEye: () => new V(0, 1.5, 0), THREE: { Vector3: V, Ray, DoubleSide: 2 }, Image: Img,
  document: { createElement: () => off() }, hudPortrait: () => '', xAg: (u) => u.agent, loadOK: () => true, loadFail: () => false,
  // a wall plane at x = 10 for rays within 0.25 rad of +x; everything else is open (distance measured from the ray origin,
  // as the real BVH raycast does)
  nmRayFirst: (bvh, ray) => { rays++; const dx = ray.direction.x, ang = Math.atan2(ray.direction.z, dx);
    if (Math.abs(ang) < 0.25 && dx > 0) { const d = (10 - ray.origin.x) / dx; return d > 0 ? { distance: d } : null; } return null; } };
vm.createContext(c);
vm.runInContext(s.slice(a, b) + ';globalThis.draw=nmMinimap;', c);
const C = { bounds: { x1: -1000, x2: 1000, z1: -1000, z2: 1000 }, image: { complete: false }, meta: { sites: {} }, bvh: {} };
const P2 = (x, z) => { const m = c.draw.P(x, z); return [m[0], m[1]]; };
const cone = () => paths.find((p) => !p.arcs.length && p.lines.length > 3 && p.fill);
const near = (p, q, eps = 1e-6) => Math.hypot(p[0] - q[0], p[1] - q[1]) < eps;
const N = c.NM_CONE_N, R = c.NM_CONE_R, half = c.nmViewHalf();

// --- 1/2. clipped polygon: apex on you, N+1 rays, the wall stops the middle ones ---
c.draw(C);
const P = cone();
assert.ok(P, 'vision cone drawn');
assert.equal(P.arcs.length, 0, 'cone is a ray polygon, not an arc wedge');
assert.equal(P.lines.length, N + 2, 'moveTo + ' + (N + 1) + ' ray points, got ' + P.lines.length);
assert.ok(near(P.lines[0], P2(0, 0)), 'cone apex on the player');
const mid = P.lines[1 + N / 2];
assert.ok(near(mid, P2(10, 0), 1e-6), 'the ray down +x stops at the wall (10 m), got ' + JSON.stringify(mid) + ' vs ' + JSON.stringify(P2(10, 0)));
const edge = P.lines[1];
assert.ok(near(edge, P2(R * Math.cos(-half), R * Math.sin(-half)), 1e-6), 'an open ray runs to NM_CONE_R');
const span = Math.abs(Math.atan2(edge[1] - P.lines[0][1], edge[0] - P.lines[0][0]) - Math.atan2(P.lines.at(-1)[1] - P.lines[0][1], P.lines.at(-1)[0] - P.lines[0][0]));
assert.ok(Math.abs(span - 2 * half) < 1e-6, 'cone spans the horizontal FOV (' + (span * 180 / Math.PI).toFixed(1) + ' deg)');
assert.ok(rays >= N + 1, 'one raycast per cone ray, got ' + rays);

// --- 3. teammates: same FOV, own facing, also clipped ---
const mate = { agent: 'Sova', alive: true, g: { position: { x: -10, y: 0, z: 0 }, rotation: { y: Math.PI / 2 } } };
c.allies = [mate]; rays = 0; paths = []; c.draw(C);
const cones = paths.filter((p) => !p.arcs.length && p.lines.length > 3 && p.fill);
assert.equal(cones.length, 2, 'your cone and the teammate cone');
const mateCone = cones.find((p) => near(p.lines[0], P2(-10, 0)));
assert.ok(mateCone, 'teammate cone apex on the teammate');
const mEdge = mateCone.lines[1], mSpan = Math.abs(Math.atan2(mEdge[1] - mateCone.lines[0][1], mEdge[0] - mateCone.lines[0][0]) - Math.atan2(mateCone.lines.at(-1)[1] - mateCone.lines[0][1], mateCone.lines.at(-1)[0] - mateCone.lines[0][0]));
assert.ok(Math.abs(mSpan - 2 * half) < 1e-6, 'teammate cone uses the same FOV, not the old fixed 0.5 rad');
assert.equal(rays, 2 * (N + 1), 'both cones cast their rays');

// --- 3b. the map's own bounds stop a ray that leaves the playable rectangle ---
paths = []; c.draw({ bounds: { x1: -20, x2: 20, z1: -20, z2: 20 }, image: { complete: false }, meta: { sites: {} }, bvh: {} });
const bounded = cone();
assert.ok(near(bounded.lines[1], P2(20 * Math.cos(-half) / Math.cos(-half), 20 * Math.tan(-half)), 1e-6) || Math.hypot(bounded.lines[1][0] - P2(0, 0)[0], bounded.lines[1][1] - P2(0, 0)[1]) < Math.hypot(P2(R, 0)[0] - P2(0, 0)[0], P2(R, 0)[1] - P2(0, 0)[1]), 'a ray leaving the map bounds stops at the bounds, not at NM_CONE_R');

// --- 4. no collision world (blockout minimap / tests): plain wedge, as before ---
c.allies = []; paths = []; c.draw({ bounds: C.bounds, image: { complete: false }, meta: { sites: {} } });
const plain = paths.find((p) => p.arcs.length === 1 && p.lines.length === 1 && p.fill);
assert.ok(plain, 'without a BVH the plain wedge is still drawn');
assert.ok(Math.abs((plain.arcs[0].a1 - plain.arcs[0].a0) - 2 * half) < 1e-6, 'plain wedge spans the FOV');
console.log('Minimap cone: ' + (N + 1) + ' rays across ' + (2 * half * 180 / Math.PI).toFixed(1) + ' deg, clipped by the collision BVH (wall stops the +x ray at 10 m, open rays run to ' + R + ' m), same cone for teammates, plain wedge without a collision world');
