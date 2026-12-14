// Nav fill: removes the invisible walls the movement leash makes (see work/collision_audit.mjs: the Ascent and Bind
// collision IS the visible mesh, so a stop with open visible floor ahead is not a collision-data mismatch - it is the
// playable leash refusing a move that ends more than 0.6 m from a navigation node, which happens in the strips where the
// nav baker rejected nodes for the BOT capsule radius (0.455 m). The player capsule is 0.4 m and can stand there, so the
// player walks into nothing and stops.
//
// This tool walks the shared motor out of every playable node, finds the spots where it stops with a free capsule, real
// floor and no visible surface ahead, and adds navigation nodes at those spots (link edges to the nearby valid nodes).
// Node additions are map data: the leash, the bots' routes and the minimap bounds all read the same file, nothing runs
// per frame. Safety rules for a new node (a node is data the leash will trust):
//   - the player capsule (r 0.4, 1.8 m) fits at the spot, and the floor under it is within 0.5 m of the local floor;
//   - every point on a 0.35 m ring around it has floor within 0.5 m (no cliff: a node at an edge would let players walk
//     off the map, which is what the leash exists to stop);
//   - it is at least 0.55 m from every existing node (only dead zones are filled);
//   - it is linked to every valid node within 1.2 m horizontally and 0.55 m vertically, both ways.
//   node work/nav_fill.mjs ascent [--rounds 3] [--apply] [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import {loadWorld} from '../server/src/world.js';
import {loadRender} from './collision_audit.mjs';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const APPLY = args.includes('--apply'), ROUNDS = +opt('rounds', 3), STRIDE = +opt('stride', 4);

const mapDir = path.join(root, 'models/valorant/maps', map) + '/';
const worldDir = path.join(root, 'server/worlds', map) + '/';
const assets = {fetch: async r => new Response(await fs.promises.readFile(path.join(root, 'server', new URL(r.url).pathname)))};

function playableNodes(W) {
  const seen = new Uint8Array(W.nav.nodes.length), comps = [];
  for (let i = 0; i < W.nav.nodes.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length);
  return comps[0] || [];
}

function findSpots(W) {
  const play = playableNodes(W), R = RENDER, spots = [];
  const ray = new T.Ray();
  const rdist = (o, d, max) => { ray.origin.set(o[0], o[1], o[2]); ray.direction.set(d[0], d[1], d[2]); const h = R.bvh.raycastFirst(ray, T.DoubleSide); return h && h.distance <= max ? h.distance : Infinity; };
  for (let ni = 0; ni < play.length; ni += STRIDE) {
    const p = W.nav.nodes[play[ni]];
    for (let k = 0; k < 8; k++) {
      const th = k * Math.PI / 4, ux = Math.sin(th), uz = Math.cos(th);
      const y = W.ground(p[0], p[2], p[1] + 0.6);
      if (!Number.isFinite(y) || Math.abs(y - p[1]) > 1) continue;
      const u = {x: p[0], y, z: p[2]};
      for (let s = 0; s < Math.round(128 * 0.7); s++) Motor.step(u, {x: ux, z: uz, speed: 4}, 1 / 128, W);
      const adv = (u.x - p[0]) * ux + (u.z - p[2]) * uz;
      if (adv < 0.30 || adv >= 1.8) continue;
      const fx = u.x + ux * 0.5, fz = u.z + uz * 0.5, gy = W.ground(fx, fz, u.y + 0.6);
      if (W.blocked(fx, fz, 0.38, u.y + 0.42, 1.38)) continue;
      if (!Number.isFinite(gy) || Math.abs(gy - u.y) > 0.65) continue;
      if (Number.isFinite(rdist([u.x, u.y + 1.0, u.z], [ux, 0, uz], 2.5)) || Number.isFinite(rdist([u.x, u.y + 0.35, u.z], [ux, 0, uz], 2.5))) continue;
      spots.push([fx, gy, fz]);
    }
  }
  return spots;
}

let RENDER = loadRender(map);
const report = {map, rounds: []};
let added = 0;
for (let round = 0; round < ROUNDS; round++) {
  const W = await loadWorld(assets, map);
  const spots = findSpots(W);
  // keep only spots that are far enough from every valid node, and dedupe them
  const CELL = 2, grid = new Map(), key = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
  for (let i = 0; i < W.nav.nodes.length; i++) { if (!W.nav.valid[i]) continue; const p = W.nav.nodes[i], k = key(p[0], p[2]);
    if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  const nearD = (x, z, y) => { let b = Infinity;
    for (let dx = -1; dx <= 1; dx++) { for (let dz = -1; dz <= 1; dz++) { const L = grid.get(key(x + dx * CELL, z + dz * CELL)); if (!L) continue;
      for (const p of L) if (p[1] <= y + 1 && p[1] >= y - 7.5) b = Math.min(b, Math.hypot(p[0] - x, p[2] - z)); } }
    return b; };
  const cand = [];
  for (const s of spots) { if (nearD(s[0], s[2], s[1]) <= 0.55) continue;
    if (cand.some(c => Math.hypot(c[0] - s[0], c[2] - s[2]) < 0.6 && Math.abs(c[1] - s[1]) < 0.5)) continue;
    cand.push(s); }
  // safety: free capsule, floor, and a floor ring (no cliff)
  const keep = cand.filter(([x, y, z]) => {
    if (W.blocked(x, z, 0.4, y + 0.42, 1.38) || W.blocked(x, z, 0.4, y + 0.02, 1.78)) return false;
    const g = W.ground(x, z, y + 0.3); if (!Number.isFinite(g) || Math.abs(g - y) > 0.5) return false;
    for (let a = 0; a < 8; a++) { const ax = x + Math.cos(a * Math.PI / 4) * 0.35, az = z + Math.sin(a * Math.PI / 4) * 0.35;
      const gg = W.ground(ax, az, y + 0.3); if (!Number.isFinite(gg) || Math.abs(gg - y) > 0.5) return false; }
    return true; });
  report.rounds.push({round, spots: spots.length, candidates: cand.length, kept: keep.length});
  console.log(map, 'round', round, JSON.stringify(report.rounds[report.rounds.length - 1]));
  if (!keep.length) break;
  if (!APPLY) { added += keep.length; break; }
  // apply: add nodes + both-way links, write navigation.json
  const navFile = mapDir + 'navigation.json', nav = JSON.parse(fs.readFileSync(navFile, 'utf8'));
  const base = nav.nodes.length, index = [];
  for (const [x, y, z] of keep) { nav.nodes.push([+x.toFixed(3), +y.toFixed(3), +z.toFixed(3)]); nav.valid.push(true); nav.adj.push([]); index.push(nav.nodes.length - 1); }
  const all = nav.nodes;
  for (let k = 0; k < index.length; k++) {
    const i = index[k], p = all[i];
    for (let j = 0; j < all.length; j++) { if (j === i) continue;
      const q = all[j]; if (j >= base && j < i) continue;                     // new-new links once
      if (!nav.valid[j]) continue;
      if (Math.abs(q[1] - p[1]) > 0.55) continue;
      if ((q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2 > 1.2 * 1.2) continue;
      if (!nav.adj[i].includes(j)) nav.adj[i].push(j);
      if (!nav.adj[j].includes(i)) nav.adj[j].push(i); }
  }
  nav.validation = {...nav.validation, nodes: nav.nodes.length, capsuleClear: nav.valid.filter(Boolean).length};
  fs.writeFileSync(navFile, JSON.stringify(nav));
  fs.writeFileSync(worldDir + 'navigation.json', JSON.stringify(nav));   // the local test world reads this copy
  added += index.length;
  console.log(map, 'round', round, 'added', index.length, 'nodes ->', nav.nodes.length);
}
report.added = added;
console.log(map, 'added nodes', added, JSON.stringify(report.rounds));
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify(report, null, 1));
