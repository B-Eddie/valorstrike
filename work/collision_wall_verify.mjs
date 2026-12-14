// Confirm the missing-collision faces: a visible, solid wall the player can walk straight through.
// For every gap found by work/collision_wall_gaps.mjs (--solid --near), place the shared motor's unit on the nav node,
// walk at it for (hit + 0.6) / 4 s, and keep the face only when the unit ends MORE than 0.25 m past the visible face:
// that is a wall the player passes through. Groups the faces per cluster, writes JSON.
//   node work/collision_wall_verify.mjs ascent [--near 2] [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import {loadRender, loadCollision, playableNav} from './collision_audit.mjs';
import {loadWorld} from '../server/src/world.js';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const NEAR = +opt('near', 2), MAXR = 8, TOL = 0.30;
const DECOR = /Decal|Floater|Foliage|Leaves|Grass|Palm|Tree|Plant|Bush|Vine|Ivy|Vista|Sky|Cloud|LightCone|Godray|Volumetric|Wires|Cable|Fog|Water|Smoke|Dust|Particle|Rug|Card|Poster|Graffiti|Banner|Light_|Lamp|Fabric|Cloth|Tarp|Net|Chain|Rail/i;

const ROOTS = path.join(root, 'server/worlds');
const assets = {fetch: async r => { const u = new URL(r.url).pathname.split('/').slice(2).join('/'); return new Response(await fs.promises.readFile(path.join(ROOTS, u))); }};
const W = await loadWorld(assets, map), R = loadRender(map), C = loadCollision(map), P = playableNav(map);
const ray = new T.Ray();
const cast = (bvh, o, d, max) => { ray.origin.set(o[0], o[1], o[2]); ray.direction.set(d[0], d[1], d[2]); const h = bvh.raycastFirst(ray, T.DoubleSide); return h && h.distance <= max ? h : null; };

const confirmed = new Map();   // face -> hits
const rejects = {decor: 0, far: 0, hasCollision: 0, walkedThrough: 0, walkedStopped: 0, noNode: 0};
for (const i of P.nodes) {
  const n = P.nav.nodes[i];
  const y = W.ground(n[0], n[2], n[1] + 0.6);
  if (!Number.isFinite(y)) continue;
  for (let k = 0; k < 16; k++) {
    const th = k * Math.PI / 8, d = [Math.sin(th), 0, Math.cos(th)];
    for (const h of [0.35, 1.0, 1.7]) {
      const o = [n[0], y + h, n[2]];
      const r = cast(R.bvh, o, d, MAXR); if (!r) continue;
      const mat = R.prims[R.triMat[r.faceIndex]].name;
      if (DECOR.test(mat)) { rejects.decor++; continue; }
      const hp = [o[0] + d[0] * r.distance, o[1], o[2] + d[2] * r.distance];
      if (!P.near(hp[0], hp[2], NEAR).length) { rejects.far++; continue; }
      const c = cast(C.bvh, o, d, MAXR);
      if (c && c.distance <= r.distance + TOL) { rejects.hasCollision++; continue; }
      // walk at it
      const u = {x: n[0], y: W.ground(n[0], n[2], y + 0.3), z: n[2]};
      const steps = Math.round(128 * (r.distance + 0.6) / 4);
      let jumped = false;
      for (let s = 0; s < steps; s++) { const st = Motor.step(u, {x: d[0], z: d[2], speed: 4}, 1 / 128, W); if (st && st.jumped) jumped = true; }
      const adv = (u.x - n[0]) * d[0] + (u.z - n[2]) * d[2];
      if (adv > r.distance + 0.25 && !(jumped && false)) {
        const e = confirmed.get(r.faceIndex) || {face: r.faceIndex, mat, at: [0, 0, 0], n: 0};
        e.at = [e.at[0] + hp[0], e.at[1] + hp[1], e.at[2] + hp[2]]; e.n++; confirmed.set(r.faceIndex, e);
      } else rejects.walkedStopped++;
    }
  }
}
// cluster faces by visible hit point
const G = [];
for (const e of confirmed.values()) { const at = e.at.map(v => v / e.n);
  let g = G.find(g => Math.hypot(g.at[0] - at[0], g.at[2] - at[2]) < 2 && Math.abs(g.at[1] - at[1]) < 1.5);
  if (!g) { g = {at, faces: [], mats: {}, n: 0}; G.push(g); } g.n += e.n; g.faces.push(e.face); g.mats[e.mat] = (g.mats[e.mat] || 0) + 1; }
G.sort((a, b) => b.n - a.n);
console.log(map, JSON.stringify({rejects, confirmedFaces: confirmed.size, clusters: G.length}));
for (const g of G.slice(0, 20)) console.log('  ', g.at.map(v => +v.toFixed(2)).join(','), 'rays', g.n, 'faces', g.faces.length, Object.keys(g.mats).slice(0, 2).join(' '));
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({map, rejects, clusters: G}, null, 1));
