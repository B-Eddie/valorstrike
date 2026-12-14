// Missing-collision scan (the other half of "collision does not match the visible mesh"): a visible wall the
// collision world does not have, so the player walks (or shoots) straight through it.
// From every playable nav node, 16 headings x 3 heights (knee 0.35, chest 1.0, head 1.7):
//   rd = distance to the visible (render) surface, cd = distance to the collision surface in the same direction.
//   gap = a render face within MAXR with no collision surface within rd + TOL  -> collision missing at that face.
// The render triangle that was hit is recorded, so the fix is data: copy those triangles into
// models/valorant/maps/<map>/collision-patch.bin (the existing floor-patch channel, appended by server/build-world.cjs
// and by the page's nmRawCollision; no runtime change and no frame cost).
//   node work/collision_wall_gaps.mjs ascent [--apply] [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import {loadRender, loadCollision, playableNav} from './collision_audit.mjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const MAXR = +opt('maxr', 8), TOL = +opt('tol', 0.30), APPLY = args.includes('--apply');
// --solid: only architectural faces (a wall, floor, staircase, crate), no decor/foliage/vista/sky, and only faces the
// player can walk up to (hit point within NEARPLAY m of a playable node): the ones that are a real hole in the collision
// world rather than a see-through card or a backdrop.
const SOLID = args.includes('--solid'), NEARPLAY = +opt('near', 3);
const DECOR = /Decal|Floater|Foliage|Leaves|Grass|Palm|Tree|Plant|Bush|Vine|Ivy|Vista|Sky|Cloud|LightCone|Godray|Volumetric|Wires|Cable|Fog|Water|Smoke|Dust|Particle|Rug|Card|Poster|Graffiti|Banner|Light_|Lamp|Fabric|Cloth|Tarp|Net|Chain|Rail/i;

const dir = path.join(root, 'models/valorant/maps', map) + '/';
const R = loadRender(map), C = loadCollision(map), P = playableNav(map);
const ray = new T.Ray();
const cast = (bvh, o, d, max) => { ray.origin.set(o[0], o[1], o[2]); ray.direction.set(d[0], d[1], d[2]); const h = bvh.raycastFirst(ray, T.DoubleSide); return h && h.distance <= max ? h : null; };

const gaps = [];
for (const i of P.nodes) {
  const n = P.nav.nodes[i];
  for (let k = 0; k < 16; k++) {
    const th = k * Math.PI / 8, d = [Math.sin(th), 0, Math.cos(th)];
    for (const h of [0.35, 1.0, 1.7]) {
      const o = [n[0], n[1] + h, n[2]];
      const r = cast(R.bvh, o, d, MAXR); if (!r) continue;
      const c = cast(C.bvh, o, d, MAXR);
      const cd = c ? c.distance : Infinity;
      if (cd <= r.distance + TOL) continue;
      const hp = [o[0] + d[0] * r.distance, o[1] + d[1] * r.distance, o[2] + d[2] * r.distance], mat = R.prims[R.triMat[r.faceIndex]].name;
      if (SOLID) {
        if (DECOR.test(mat)) continue;
        if (!P.near(hp[0], hp[2], NEARPLAY).length) continue;
        if (cast(C.bvh, [hp[0] + d[0] * 0.02, hp[1], hp[2] + d[2] * 0.02], d, 1.5) || cast(C.bvh, [hp[0] - d[0] * 0.02, hp[1], hp[2] - d[2] * 0.02], [-d[0], 0, -d[2]], 1.5)) continue;
      }
      // nothing visible may be *behind* the missing face either: a face whose back side is open air is a real hole
      gaps.push({from: [+n[0].toFixed(2), +n[1].toFixed(2), +n[2].toFixed(2)], h, d: [+d[0].toFixed(2), +d[2].toFixed(2)],
        render: +r.distance.toFixed(2), collision: Number.isFinite(cd) ? +cd.toFixed(2) : null, face: r.faceIndex,
        mat: R.prims[R.triMat[r.faceIndex]].name});
    }
  }
}
// cluster by the visible hit point
const G = [];
for (const g of gaps) {
  const at = [g.from[0] + g.d[0] * g.render, g.from[1] + g.h, g.from[2] + g.d[1] * g.render];
  let c = G.find(c => Math.hypot(c.at[0] - at[0], c.at[2] - at[2]) < 1.5 && Math.abs(c.at[1] - at[1]) < 1.2);
  if (!c) { c = {at, n: 0, mats: {}, faces: new Set(), ex: []}; G.push(c); }
  c.n++; c.mats[g.mat] = (c.mats[g.mat] || 0) + 1; c.faces.add(g.face); if (c.ex.length < 3) c.ex.push(g);
}
G.sort((a, b) => b.n - a.n);
console.log(map, JSON.stringify({nodes: P.nodes.length, rays: P.nodes.length * 48, gaps: gaps.length, clusters: G.length}));
for (const c of G.slice(0, 25)) console.log('  ', c.at.map(v => +v.toFixed(2)).join(','), 'n', c.n, 'faces', c.faces.size,
  Object.entries(c.mats).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([m, k]) => m + 'x' + k).join(' '), 'c', c.ex[0].collision, 'r', c.ex[0].render);

if (APPLY && gaps.length) {
  if (SOLID) { /* only the solid, reachable faces are patched */ }
  // Append the hit render triangles to collision-patch.bin (existing channel; watch the duplicate-vertex layout).
  const pf = dir + 'collision-patch.bin';
  const triSet = new Set(); for (const g of gaps) triSet.add(g.face);
  const pos = [], idx = [], vm = new Map();
  if (fs.existsSync(pf)) { const b = fs.readFileSync(pf), pv = b.readUInt32LE(0), pi = b.readUInt32LE(4);
    const P2 = new Float32Array(b.buffer, b.byteOffset + 8, pv * 3), I2 = new Uint32Array(b.buffer, b.byteOffset + 8 + pv * 12, pi);
    for (let k = 0; k < pv * 3; k++) pos.push(P2[k]); for (let k = 0; k < pi; k++) idx.push(I2[k]); }
  const add = (v) => { const key = [R.pos[v * 3], R.pos[v * 3 + 1], R.pos[v * 3 + 2]].map(x => Math.round(x * 1000)).join(',');
    let a = vm.get(key); if (a === undefined) { a = pos.length / 3; vm.set(key, a); pos.push(R.pos[v * 3], R.pos[v * 3 + 1], R.pos[v * 3 + 2]); } return a; };
  for (const t of triSet) { const a = add(R.index[t * 3]), b2 = add(R.index[t * 3 + 1]), c2 = add(R.index[t * 3 + 2]); if (a !== b2 && b2 !== c2 && a !== c2) idx.push(a, b2, c2); }
  const out = Buffer.alloc(8 + pos.length * 4 + idx.length * 4);
  out.writeUInt32LE(pos.length / 3, 0); out.writeUInt32LE(idx.length, 4);
  Buffer.from(new Float32Array(pos).buffer).copy(out, 8); Buffer.from(new Uint32Array(idx).buffer).copy(out, 8 + pos.length * 4);
  fs.writeFileSync(pf, out);
  console.log(map, 'collision-patch.bin ->', {vertices: pos.length / 3, triangles: idx.length / 3, bytes: out.length});
}
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({map, gaps, clusters: G.map(c => ({at: c.at, n: c.n, mats: c.mats, faces: [...c.faces]}))}, null, 1));
