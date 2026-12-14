// Invisible-wall spots: places where the shared motor refuses a walk although the visible mesh is open. The collision
// audit (work/collision_audit.mjs) shows that in Ascent and Bind every reachable collision triangle sits on the visible
// mesh, so a stop with open, visible floor ahead cannot come from the collision data. It comes from the movement-only
// boundaries: the playable leash (a horizontal move must end within 0.6 m of a footprint node, server/src/motor.cjs
// leashCell/leashOk) and the player clips (Motor.clipBlocked). This tool finds those spots and says which one refused.
//   node work/leash_spots.mjs ascent [--stride 4] [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import {loadWorld} from '../server/src/world.js';
import {loadRender} from './collision_audit.mjs';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const STRIDE = +opt('stride', 4), WALK = 1.2; // 1.2 s from a standstill clears ~4 m with the motor's acceleration: a 0.7 s walk reported slow starts as stops

const WROOT = process.env.VS_WORLDS ? path.join(root, process.env.VS_WORLDS) : path.join(root, 'server/worlds');
const assets = {fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, ''))))};
const W = await loadWorld(assets, map), R = loadRender(map);
const ray = new T.Ray();
const rdist = (o, d, max) => { ray.origin.set(o[0], o[1], o[2]); ray.direction.set(d[0], d[1], d[2]); const h = R.bvh.raycastFirst(ray, T.DoubleSide); return h && h.distance <= max ? h.distance : Infinity; };

const playable = [];
{ const seen = new Uint8Array(W.nav.nodes.length), comps = [];
  for (let i = 0; i < W.nav.nodes.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length); playable.push(...comps[0]); }

// nearest node distance (horizontal) for the leash test
const CELL = 1.5, grid = new Map(), CK = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
for (const i of playable) { const p = W.nav.nodes[i], k = CK(p[0], p[2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
const nearNode = (x, z, y) => { let best = Infinity;
  for (let dx = -1; dx <= 1; dx++) { for (let dz = -1; dz <= 1; dz++) { const L = grid.get(CK(x + dx * CELL, z + dz * CELL)); if (!L) continue;
    for (const p of L) if (p[1] <= y + 1 && p[1] >= y - 3.2) best = Math.min(best, Math.hypot(p[0] - x, p[2] - z)); } }
  return best; };

const spots = []; let walks = 0; const t0 = Date.now();
for (let ni = 0; ni < playable.length; ni += STRIDE) {
  const p = W.nav.nodes[playable[ni]];
  for (let k = 0; k < 8; k++) {
    const th = k * Math.PI / 4, ux = Math.sin(th), uz = Math.cos(th);
    const y = W.ground(p[0], p[2], p[1] + 0.6);
    if (!Number.isFinite(y) || Math.abs(y - p[1]) > 1) continue;
    const u = {x: p[0], y, z: p[2]}; walks++;
    for (let s = 0; s < Math.round(128 * WALK); s++) Motor.step(u, {x: ux, z: uz, speed: 4}, 1 / 128, W);
    const adv = (u.x - p[0]) * ux + (u.z - p[2]) * uz;
    if (adv < 0.30 || adv >= 1.8) continue;                       // reached open floor, or never started
    // what is ahead? Stand point 0.5 m on, chest and knee rays
    const fx = u.x + ux * 0.5, fz = u.z + uz * 0.5;
    const gy = W.ground(fx, fz, u.y + 0.6);
    const standFree = !W.blocked(fx, fz, 0.38, u.y + 0.42, 1.38);
    if (!standFree) continue;                                     // a wall stops it: normal
    if (!Number.isFinite(gy) || gy < u.y - 0.7) continue;          // no floor ahead (ledge/drop): leash keeps you on the map
    const chest = rdist([u.x, u.y + 1.0, u.z], [ux, 0, uz], 2.5), knee = rdist([u.x, u.y + 0.35, u.z], [ux, 0, uz], 2.5);
    const nn = nearNode(fx, fz, u.y);
    // clip = the capsule is blocked somewhere ahead without any visible surface; leash = refused because no node is near
    spots.push({at: [+u.x.toFixed(2), +u.y.toFixed(2), +u.z.toFixed(2)], dir: [+ux.toFixed(2), +uz.toFixed(2)], adv: +adv.toFixed(2),
      next: [+fx.toFixed(2), +fz.toFixed(2)], nodeDist: +nn.toFixed(2), chest: Number.isFinite(chest) ? +chest.toFixed(2) : null,
      knee: Number.isFinite(knee) ? +knee.toFixed(2) : null, floor: +gy.toFixed(2)});
  }
}
spots.sort((a, b) => b.nodeDist - a.nodeDist);
console.log(map, JSON.stringify({walks, spots: spots.length, ms: Date.now() - t0}));
const G = [];
for (const s of spots) { let g = G.find(g => Math.abs(g.at[1] - s.at[1]) < 1.2 && Math.hypot(g.at[0] - s.at[0], g.at[2] - s.at[2]) < 1.5);
  if (!g) { g = {at: s.at, n: 0, maxNode: 0, ex: []}; G.push(g); } g.n++; g.maxNode = Math.max(g.maxNode, s.nodeDist); if (g.ex.length < 3) g.ex.push(s); }
G.sort((a, b) => b.n - a.n);
for (const g of G.slice(0, 40)) console.log('  ', g.at.join(','), 'n', g.n, 'nodeDist<=', g.maxNode, 'chest', g.ex[0].chest, 'knee', g.ex[0].knee, 'floor', g.ex[0].floor, 'dir', g.ex[0].dir);
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({map, walks, spots, clusters: G.map(g => ({at: g.at, n: g.n, maxNode: g.maxNode, ex: g.ex}))}, null, 1));
