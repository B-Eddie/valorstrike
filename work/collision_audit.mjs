// Collision vs. visible mesh audit (user bug: "there are a lot of places that look like you can jump through but it
// doesn't let you"). For every collision triangle the player can reach, measure how far its surface sits from the
// render (visible) mesh. A triangle with no render surface near its centroid is collision the player cannot see:
// an invisible wall, ledge, window plug or ceiling that blocks a walk, jump or drop the geometry allows.
//
//   node work/collision_audit.mjs ascent [bind ...]        (JSON=<path> writes the full report)
//
// Method, per map:
//  - collision: models/valorant/maps/<map>/collision.bin ([u32 nv][u32 ni][f32 xyz][u32 idx]) with the
//    collision-exclude.bin runs dropped and collision-patch.bin appended, i.e. the mesh the shared motor walks;
//  - render: scene.gltf + geometry-*.bin (the visible mesh), same reader as server/tools/map-render.mjs;
//  - only triangles within REACH m of a playable nav node are tested (collision the player can stand next to);
//  - distance = three-mesh-bvh closestPointToPoint from the centroid, then the three edge midpoints when the centroid
//    is already near (a triangle that only clips the mesh at one corner is still a fit).
// Classes: 'fit' (<= FIT m, collision follows a visible surface), 'offset' (FIT..OFFSET m, close but not on it),
// 'invisible' (> OFFSET m, no visible surface at all: the collision the player cannot see).
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import {MeshBVH} from '../server/node_modules/three-mesh-bvh/build/index.module.js';

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.join(here, '..');
export const FIT = 0.06, OFFSET = 0.20, REACH = 2.5;
const dirOf = key => path.join(root, 'models/valorant/maps', key) + '/';

export function loadRender(key) {
  const dir = dirOf(key), g = JSON.parse(fs.readFileSync(dir + 'scene.gltf'));
  const CT = {5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array}, NC = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4};
  const acc = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView]; return {a, v, C: CT[a.componentType], n: NC[a.type]}; };
  const prims = []; let nv = 0, nt = 0;
  for (const node of g.nodes) { if (node.mesh == null) continue;
    for (const pr of g.meshes[node.mesh].primitives) { const mat = g.materials[pr.material] || {};
      const P = acc(pr.attributes.POSITION), I = pr.indices != null ? acc(pr.indices) : null;
      prims.push({mesh: node.mesh, name: mat.name || '', alpha: mat.alphaMode || 'OPAQUE', P, I, vert0: nv, verts: P.a.count, tri0: nt, tris: I ? I.a.count / 3 : P.a.count / 3});
      nv += P.a.count; nt += I ? I.a.count / 3 : P.a.count / 3; } }
  const pos = new Float32Array(nv * 3), index = new Uint32Array(nt * 3), triMat = new Uint16Array(nt);
  const byBuf = new Map();
  for (const p of prims) for (const a of [p.P, p.I]) if (a) { if (!byBuf.has(a.v.buffer)) byBuf.set(a.v.buffer, []); byBuf.get(a.v.buffer).push([p, a]); }
  for (const [b, list] of byBuf) { const B = fs.readFileSync(dir + g.buffers[b].uri);
    for (const [p, a] of list) { const off = (a.v.byteOffset || 0) + (a.a.byteOffset || 0), arr = new a.C(B.buffer, B.byteOffset + off, a.a.count * a.n);
      if (a === p.P) pos.set(arr, p.vert0 * 3);
      else { const o = p.tri0 * 3; for (let i = 0; i < arr.length; i++) index[o + i] = arr[i] + p.vert0; } } }
  prims.forEach((p, k) => { if (!p.I) for (let i = 0; i < p.verts; i++) index[p.tri0 * 3 + i] = p.vert0 + i; triMat.fill(k, p.tri0, p.tri0 + p.tris); });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setIndex(new T.BufferAttribute(index, 1));
  // indirect geometry breaks closestPointToPoint in three-mesh-bvh 0.7.8 (it answered 65 m for a point 3 mm off a
  // floor), so the render BVH is direct; raycast and closestPointToPoint then agree with the hand-computed distances.
  const bvh = new MeshBVH(geo, {maxLeafTris: 10, maxDepth: 64});
  return {pos, index, triMat, prims, bvh, tris: nt};
}

export function loadCollision(key) {
  const dir = dirOf(key), b = fs.readFileSync(dir + 'collision.bin'), nv = b.readUInt32LE(0), ni = b.readUInt32LE(4);
  const p0 = new Float32Array(b.buffer, b.byteOffset + 8, nv * 3), i0 = new Uint32Array(b.buffer, b.byteOffset + 8 + nv * 12, ni);
  const drop = new Uint8Array(ni / 3); // exclusion runs, exactly as the page (nmExcludeTris) and the server (nmExclude)
  const exf = dir + 'collision-exclude.bin';
  if (fs.existsSync(exf)) { const eb = fs.readFileSync(exf); if (eb.length >= 4) { const n = eb.readUInt32LE(0);
    for (let r = 0; r < n; r++) { const s = eb.readUInt32LE(4 + r * 8), l = eb.readUInt32LE(8 + r * 8); drop.fill(1, s, s + l); } } }
  const pos = [], idx = [], origin = []; let keep = 0;
  for (let t = 0; t < ni / 3; t++) { if (drop[t]) continue;
    for (let j = 0; j < 3; j++) { const v = i0[t * 3 + j]; idx.push(pos.length / 3); pos.push(p0[v * 3], p0[v * 3 + 1], p0[v * 3 + 2]); }
    origin.push(t); keep++; }
  const pf = dir + 'collision-patch.bin';
  if (fs.existsSync(pf)) { const pb = fs.readFileSync(pf), pv = pb.readUInt32LE(0), pi = pb.readUInt32LE(4), base = pos.length / 3;
    const pp = new Float32Array(pb.buffer, pb.byteOffset + 8, pv * 3), pii = new Uint32Array(pb.buffer, pb.byteOffset + 8 + pv * 12, pi);
    for (let k = 0; k < pv * 3; k++) pos.push(pp[k]);
    for (let k = 0; k < pi; k++) idx.push(pii[k] + base);
    for (let k = 0; k < pi / 3; k++) origin.push(-1 - k); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); geo.setIndex(new T.BufferAttribute(new Uint32Array(idx), 1));
  return {pos: geo.attributes.position.array, index: geo.index.array, bvh: new MeshBVH(geo, {maxLeafTris: 10, maxDepth: 64}), origin, keptTris: keep, rawTris: ni / 3};
}

export function playableNav(key) {
  const nav = JSON.parse(fs.readFileSync(dirOf(key) + 'navigation.json'));
  const valid = nav.nodes.map((_, i) => !!nav.valid[i]);
  const comp = new Int32Array(nav.nodes.length).fill(-1), sizes = [], comps = [];
  for (let i = 0; i < nav.nodes.length; i++) { if (!valid[i] || comp[i] >= 0) continue;
    const id = sizes.length, list = [i], q = [i]; comp[i] = id;
    while (q.length) { const x = q.pop(); for (const j of nav.adj[x]) if (valid[j] && comp[j] < 0) { comp[j] = id; list.push(j); q.push(j); } }
    sizes.push(list.length); comps.push(list); }
  let best = 0; for (let i = 1; i < sizes.length; i++) if (sizes[i] > sizes[best]) best = i;
  const nodes = comps[best] || [], CELL = 4, grid = new Map();
  for (const i of nodes) { const p = nav.nodes[i], k = Math.floor(p[0] / CELL) + ',' + Math.floor(p[2] / CELL);
    if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  const ring = (x, z, c) => { const out = [];
    for (let gx = Math.floor(x / CELL) - c; gx <= Math.floor(x / CELL) + c; gx++) { for (let gz = Math.floor(z / CELL) - c; gz <= Math.floor(z / CELL) + c; gz++) {
      const L = grid.get(gx + ',' + gz); if (L) out.push(...L); } }
    return out; };
  return {nav, nodes, near: (x, z, r) => ring(x, z, Math.ceil(r / CELL)).filter(p => (p[0] - x) ** 2 + (p[2] - z) ** 2 <= r * r),
    nearest: (x, y, z) => { let b = null, d = Infinity; for (const p of ring(x, z, 6)) { const v = (p[0] - x) ** 2 + (p[2] - z) ** 2 + 2 * (p[1] - y) ** 2; if (v < d) { d = v; b = p; } } return b; },
    playableCount: nodes.length};
}

export function load(key) {
  const R = loadRender(key), C = loadCollision(key), P = playableNav(key);
  return {key, R, C, P};
}

const tmp = new T.Vector3(), ray = new T.Ray(), D2 = new T.Vector3();
// A collision triangle is BACKED when the render mesh covers it from at least one side: a ray along its normal
// (either way) meets a visible surface within NEAR m. A triangle inside a visible opening - a window pane that the
// render does not have, a ledge lip, a plug in a doorway - has open air on both sides and is NOT backed, even though
// the distance to the nearest render triangle (a frame edge, a jamb) is only a few centimetres. That difference is the
// whole bug: the first test calls a window plug a fit, the second one does not.
const NEAR = 0.12;
function backed(R, x, y, z, nx, ny, nz) {
  if (!(Math.abs(nx) + Math.abs(ny) + Math.abs(nz) > 0)) return true;
  for (const s of [1, -1]) {
    // start 3 mm behind the plane and cast through it: a coplanar render face is hit at 3 mm, a face that only
    // touches the triangle at an edge is hit further along, and open air is not hit at all
    ray.origin.set(x - nx * s * 0.003, y - ny * s * 0.003, z - nz * s * 0.003);
    ray.direction.set(nx * s, ny * s, nz * s);
    const h = R.bvh.raycastFirst(ray, T.DoubleSide);
    if (h && h.distance <= NEAR + 0.003) return true;
  }
  return false;
}
function dist2(R, x, y, z) { const h = R.bvh.closestPointToPoint(tmp.set(x, y, z), tmp); return h ? h.distance : Infinity; }

export function audit(key, {verbose = true, M = null} = {}) {
  const t0 = Date.now(), {R, C, P} = M || load(key);
  const posArr = C.pos, idxArr = C.index;
  const out = [], counts = {raw: C.rawTris, kept: C.keptTris, tested: 0, fit: 0, offset: 0, invisible: 0, unreachable: 0}, matHist = new Map();
  const tris = idxArr.length / 3;
  for (let i = 0; i < tris; i++) {
    const a = idxArr[i * 3] * 3, b = idxArr[i * 3 + 1] * 3, c = idxArr[i * 3 + 2] * 3;
    const cx = (posArr[a] + posArr[b] + posArr[c]) / 3, cy = (posArr[a + 1] + posArr[b + 1] + posArr[c + 1]) / 3, cz = (posArr[a + 2] + posArr[b + 2] + posArr[c + 2]) / 3;
    let reach = false;
    for (const p of P.near(cx, cz, REACH)) if (Math.hypot(p[0] - cx, p[2] - cz) < REACH && cy > p[1] - 1.5 && cy < p[1] + 3.5) { reach = true; break; }
    if (!reach) { counts.unreachable++; continue; }
    counts.tested++;
    let d = dist2(R, cx, cy, cz);
    if (d > FIT && d <= OFFSET) { // refine on the midpoints: a corner contact still counts as a fit
      let mx = 0; for (const [u, v] of [[a, b], [b, c], [c, a]]) mx = Math.max(mx, dist2(R, (posArr[u] + posArr[v]) / 2, (posArr[u + 1] + posArr[v + 1]) / 2, (posArr[u + 2] + posArr[v + 2]) / 2));
      d = Math.min(d, mx);
    }
    const ux = posArr[b] - posArr[a], uy = posArr[b + 1] - posArr[a + 1], uz = posArr[b + 2] - posArr[a + 2];
    const vx = posArr[c] - posArr[a], vy = posArr[c + 1] - posArr[a + 1], vz = posArr[c + 2] - posArr[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, len = Math.hypot(nx, ny, nz);
    const kind = backed(R, cx, cy, cz, nx / len, ny / len, nz / len) ? (d <= FIT ? 'fit' : 'offset') : 'invisible';
    { const hv = R.bvh.closestPointToPoint(tmp.set(cx, cy, cz), tmp), nm = hv && hv.faceIndex != null ? R.prims[R.triMat[hv.faceIndex]].name + '|' + R.prims[R.triMat[hv.faceIndex]].alpha : '(none)';
      const e = matHist.get(nm); if (e) e[0]++; else matHist.set(nm, [1, 0]); if (kind !== 'fit') matHist.get(nm)[1]++; }
    counts[kind]++;
    if (kind === 'fit') continue;
    const nn = P.nearest(cx, cy, cz);
    const hh = R.bvh.closestPointToPoint(tmp.set(cx, cy, cz), tmp), mat = hh && hh.faceIndex != null ? R.prims[R.triMat[hh.faceIndex]].name : '';
    out.push({mat, at: [+cx.toFixed(3), +cy.toFixed(3), +cz.toFixed(3)], d: +d.toFixed(3), kind, area: len / 2,
      n: len > 1e-9 ? [+(nx / len).toFixed(3), +(ny / len).toFixed(3), +(nz / len).toFixed(3)] : [0, 0, 0],
      tri: C.origin[i], node: nn ? [nn[0], nn[1], nn[2]] : null});
  }
  const groups = clusters(out);
  const mats = [...matHist.entries()].sort((a, b) => b[1][0] - a[1][0]).map(([n, v]) => [n, v[0], v[1]]);
  if (verbose) { console.log(key, JSON.stringify({...counts, ms: Date.now() - t0}));
    for (const g of groups.slice(0, 20)) console.log('  ', g.at.join(','), 'n', g.n, 'area', g.area, 'd', g.d.join('..'));
    for (const m of mats.slice(0, 30)) console.log('   mat', m[0], m[1], 'off/inv', m[2]); }
  return {key, counts, clusters: groups, tris: out, playable: P.playableCount, mats};
}

export function clusters(list, r = 3) {
  const G = [];
  for (const p of list) { let g = G.find(g => Math.abs(g.at[1] - p.at[1]) < 2.5 && Math.hypot(g.at[0] - p.at[0], g.at[2] - p.at[2]) < r);
    if (!g) { g = {at: p.at, n: 0, area: 0, min: Infinity, max: 0, kinds: {}, list: []}; G.push(g); }
    g.n++; g.area += p.area; g.min = Math.min(g.min, p.d); g.max = Math.max(g.max, p.d); g.kinds[p.kind] = (g.kinds[p.kind] || 0) + 1; g.list.push(p); }
  return G.sort((a, b) => b.area - a.area).map(g => ({at: g.at, n: g.n, area: +g.area.toFixed(1), d: [+g.min.toFixed(2), +g.max.toFixed(2)], kinds: g.kinds, list: g.list}));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const maps = process.argv.slice(2).length ? process.argv.slice(2) : ['ascent', 'bind'];
  const all = {};
  for (const k of maps) all[k] = audit(k);
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(Object.fromEntries(Object.entries(all).map(([k, v]) => [k, {counts: v.counts, playable: v.playable, clusters: v.clusters.map(c => ({...c, list: c.list.slice(0, 200)}))}])), null, 1));
}
