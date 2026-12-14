// Navigation nodes standing off the collision floor: bots, the leash grid and the A* take a node's height as the floor,
// so a node 0.4-1 m above the floor puts a unit in the air (work/ground_audit.mjs class 'nav-off'). This tool finds those
// nodes and snaps each one onto the collision floor under it - the fix that was made by hand on Ascent
// [-11.75,9.02,-59.5] and Bind [-53.25,7.56,21] / [-7.5,7.61,21.75] (section 9 of work/validation/collision-plan.md).
// Data only: no collision, engine or per-frame code changes.
//   node work/nav_snap.mjs <map> [--apply] [--tol 0.35] [--max 1.0]
// The floor is the first collision face flatter than the motor's floor rule (|normal.y| > 0.45) below the node, exactly
// as work/ground_audit.mjs measures it (a raw ray, not W.ground(): that one falls back to a nearby node height and would
// report every node as standing on its own floor). A node is snapped only when, at the new height: the player capsule is
// free, the floor continues at 8 points on a 0.35 m ring (no cliff) and every one of its links still obeys the link rules
// (|dy| <= 0.55, horizontal <= 1.2 m). Anything else is left alone and reported, so the walkable set never splits.
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import { loadWorld } from '../server/src/world.js';
import { loadRender } from './collision_audit.mjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const APPLY = args.includes('--apply'), TOL = +opt('tol', 0.35), MAX = +opt('max', 1.0);
const WROOT = process.env.VS_WORLDS ? path.join(root, process.env.VS_WORLDS) : path.join(root, 'server/worlds');
const assets = {fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, ''))))};
const W = await loadWorld(assets, map), R = loadRender(map);

const ray = new T.Ray();
// the collision floor under (x, z) seen from `from`: first face flat enough for the motor's ground probe
const floorAt = (x, z, from) => {
  let y = from;
  for (let i = 0; i < 24; i++) {
    ray.origin.set(x, y, z); ray.direction.set(0, -1, 0); ray.near = 0; ray.far = Infinity;
    const h = W.bvh.raycastFirst(ray, T.DoubleSide);
    if (!h) return NaN;
    if (Math.abs(h.face.normal.y) > 0.45) return h.point.y;
    y = h.point.y - 0.005;
    if (from - y > 4) return NaN;
  }
  return NaN;
};

// the floor you SEE under the node (any face flat enough to read as ground), so a snap never sinks the feet into paving
const visFloorAt = (x, z, from) => {
  let y = from;
  for (let i = 0; i < 24; i++) {
    ray.origin.set(x, y, z); ray.direction.set(0, -1, 0); ray.near = 0; ray.far = Infinity;
    const h = R.bvh.raycastFirst(ray, T.DoubleSide);
    if (!h) return NaN;
    if (Math.abs(h.face.normal.y) > 0.2) return h.point.y;
    y = h.point.y - 0.005;
    if (from - y > 4) return NaN;
  }
  return NaN;
};

const linkOk = (p, q) => Math.abs(q[1] - p[1]) <= 0.55 && (q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2 <= 1.44;

const off = [];
W.nav.nodes.forEach((p, i) => {
  if (!W.nav.valid[i]) return;
  const g = floorAt(p[0], p[2], p[1] + 1.2);
  if (Number.isFinite(g) && Math.abs(g - p[1]) > TOL) off.push({i, at: p.slice(), floor: +g.toFixed(3), d: +(p[1] - g).toFixed(2)});
});

const snap = [], skip = [];
for (const o of off) {
  const y = o.floor, p = [o.at[0], y, o.at[2]];
  if (Math.abs(o.d) > MAX) { skip.push({...o, why: 'more than ' + MAX + ' m off: a prop top or a missing floor, not a float'}); continue; }
  if (W.blocked(p[0], p[2], 0.4, y + 0.02, 1.78) || W.blocked(p[0], p[2], 0.4, y + 0.42, 1.38)) { skip.push({...o, why: 'capsule blocked at the floor (inside a riser or a wall)'}); continue; }
  const vis = visFloorAt(p[0], p[2], o.at[1] + 1.2);
  if (!Number.isFinite(vis) || Math.abs(vis - y) > 0.15) { skip.push({...o, why: 'the floor you see is not at the collision floor (a paving bump over a slanted face, or a platform with no collision): a snap would sink the feet'}); continue; }
  let cliff = false;
  for (let a = 0; a < 8; a++) { const g = floorAt(p[0] + Math.cos(a * Math.PI / 4) * 0.35, p[2] + Math.sin(a * Math.PI / 4) * 0.35, y + 0.3);
    if (!Number.isFinite(g) || Math.abs(g - y) > 0.5) { cliff = true; break; } }
  if (cliff) { skip.push({...o, why: 'floor ring fails: a drop next to it'}); continue; }
  const breaks = W.nav.adj[o.i].filter(j => W.nav.valid[j] && !linkOk(p, W.nav.nodes[j]));
  if (breaks.length) { skip.push({...o, why: breaks.length + ' link(s) would break'}); continue; }
  snap.push({...o, to: y});
}
console.log(map, JSON.stringify({nodes: W.nav.nodes.filter((_, i) => W.nav.valid[i]).length, offFloor: off.length, snap: snap.length, skip: skip.length}));
for (const s of snap.slice(0, 25)) console.log('  snap', s.at.map(v => +v.toFixed(2)).join(','), '->', s.to, '(' + s.d + ' m)');
const why = {}; for (const s of skip) why[s.why] = (why[s.why] || 0) + 1;
for (const [k, v] of Object.entries(why)) console.log('  left', v, ':', k);
for (const s of skip.slice(0, 8)) console.log('    e.g.', s.at.map(v => +v.toFixed(2)).join(','), s.d + ' m');

if (!APPLY || !snap.length) process.exit(0);
const navFile = path.join(root, 'models/valorant/maps', map, 'navigation.json'), nav = JSON.parse(fs.readFileSync(navFile, 'utf8'));
for (const s of snap) nav.nodes[s.i][1] = +s.to.toFixed(3);
const seenlink = new Set();
nav.adj.forEach((L, i) => L.forEach(j => {
  const k = i < j ? i + ',' + j : j + ',' + i; if (seenlink.has(k)) return; seenlink.add(k);
  if (!nav.valid[i] || !nav.valid[j]) return;
  if (Math.abs(nav.nodes[j][1] - nav.nodes[i][1]) > 0.55 || (nav.nodes[j][0] - nav.nodes[i][0]) ** 2 + (nav.nodes[j][2] - nav.nodes[i][2]) ** 2 > 1.44) {
    nav.adj[i] = nav.adj[i].filter(x => x !== j); nav.adj[j] = nav.adj[j].filter(x => x !== i); }
}));
nav.validation = {...nav.validation, nodes: nav.nodes.length, capsuleClear: nav.valid.filter(Boolean).length};
fs.writeFileSync(navFile, JSON.stringify(nav));
fs.writeFileSync(path.join(WROOT, map, 'navigation.json'), JSON.stringify(nav));
console.log(map, 'snapped', snap.length, 'nodes onto the floor ->', nav.nodes.length, 'nodes');
