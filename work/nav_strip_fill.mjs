// Fill the strips where the playable leash (server/src/motor.cjs leashOk: a horizontal move must end within 1.5 m of a
// navigation node on the same floor) stops the player short of visible floor. The cause measured on Breeze and Haven
// (work/nav_wall_probe.mjs --test walk): the nav's last row sits about 3 m from the wall, so the player is stopped
// 1.5 m from that row with open floor and the wall still 1.2 m ahead.
//
// A strip is one node wide in the leash rule but many nodes long, so a handful of nodes at the stopping spots only
// moves the boundary along: this tool scans the floor next to the footprint on a 0.5 m grid and adds a row of nodes
// every 0.7 m, so no point of the walkable floor next to the nav is more than 1.5 m from a node.
//
// A new node is data the leash will trust, so each one passes the same rules as work/nav_fill_spots.mjs:
//   - the player capsule (r 0.4, 1.8 m) fits at the spot, with headroom;
//   - the floor there is within 0.65 m of the floor of the nearest playable node (never a roof, a wall top or a box top);
//   - the floor continues at 8 points on a 0.35 m ring (never a cliff edge, so a node cannot let a player fall off);
//   - it is within 3 m of a playable node with no collision surface between (the floor it stands on is the same floor);
//   - it is linked to every valid node within 1.2 m and 0.55 m vertically, both ways; an unlinked node is dropped.
// Data only: navigation.json gains nodes and links; the leash, the bots' A* and the minimap read the same file, nothing
// runs per frame.
//   node work/nav_strip_fill.mjs breeze [--apply] [--reach 3] [--space 0.7] [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import {loadWorld} from '../server/src/world.js';
import {loadRender} from './collision_audit.mjs';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--') && !a.endsWith('.json')) || 'breeze';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const APPLY = args.includes('--apply'), REACH = +opt('reach', 3), SPACE = +opt('space', 0.7), GRID = 0.5;
const WROOT = process.env.VS_WORLDS ? path.join(root, process.env.VS_WORLDS) : path.join(root, 'server/worlds');
const assets = {fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, ''))))};
const W = await loadWorld(assets, map);
let R = null; try { R = loadRender(map); } catch { R = null; }   // the visible mesh, when the map's render data is here
const ray = new T.Ray();

const playable = (() => { const seen = new Uint8Array(W.nav.nodes.length), comps = [];
  for (let i = 0; i < W.nav.nodes.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length); return comps[0] || []; })();
const play = new Set(playable);

// nearest playable node on a 3 m grid
const CELL = 3, pgrid = new Map(), PK = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
for (const i of playable) { const p = W.nav.nodes[i], k = PK(p[0], p[2]); if (!pgrid.has(k)) pgrid.set(k, []); pgrid.get(k).push(p); }
const nearestPlayable = (x, z, r = REACH) => { let best = null, bd = Infinity, c = Math.ceil(r / CELL);
  for (let dx = -c; dx <= c; dx++) for (let dz = -c; dz <= c; dz++) { const L = pgrid.get(PK(x + dx * CELL, z + dz * CELL)); if (!L) continue;
    for (const p of L) { const d = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d < bd) { bd = d; best = p; } } }
  return bd <= r * r ? {p: best, d: Math.sqrt(bd)} : null; };

// the floor between the node and the spot must be floor a unit walks: no wall, no hole, no kerb over the step height
// (a chest ray was the wrong test here: it hits awnings and beams the capsule walks under)
const walkLine = (a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz);
  if (d < 1e-6) return true;
  const lo = Math.min(a[1], b[1]);
  for (let t = 0.2; t < d - 1e-6; t += 0.2) {
    const x = a[0] + dx * t / d, z = a[2] + dz * t / d, g = floorAt(x, z, lo + 0.6);
    if (!Number.isFinite(g) || Math.abs(g - lo) > 0.55) return false;
    if (W.blocked(x, z, 0.35, lo + 0.42, 1.38)) return false;
  }
  return true; };

// the floor exactly as the motor reads it, from a floor 1.2 m above
const floorAt = (x, z, y) => { let out = W.ground(x, z, y + 1.2); if (!Number.isFinite(out)) return NaN;
  // W.ground falls back to a nearby node height when the ray finds no face; a strip node must stand on a real face
  let yy = y + 1.2;
  for (let i = 0; i < 24; i++) {
    ray.origin.set(x, yy, z); ray.direction.set(0, -1, 0); ray.near = 0; ray.far = Infinity;
    const h = W.bvh.raycastFirst(ray, T.DoubleSide);
    if (!h) return NaN;
    if (Math.abs(h.face.normal.y) > 0.45) return h.point.y;
    yy = h.point.y - 0.005;
    if (y + 1.2 - yy > 4) return NaN;
  }
  return NaN; };

let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
for (const i of playable) { const p = W.nav.nodes[i]; minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minZ = Math.min(minZ, p[2]); maxZ = Math.max(maxZ, p[2]); }
minX -= REACH + 2; minZ -= REACH + 2; maxX += REACH + 2; maxZ += REACH + 2;

const kept = [], keptGrid = new Map(), KSPACE = 1;
const kKey = (x, z) => Math.floor(x / KSPACE) + ',' + Math.floor(z / KSPACE);
const tooNearKept = (x, z) => { for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const L = keptGrid.get(kKey(x + dx * KSPACE, z + dz * KSPACE)); if (!L) continue;
  for (const p of L) if ((p[0] - x) ** 2 + (p[2] - z) ** 2 < SPACE * SPACE) return true; } return false; };

const stat = {scanned: 0, offFootprint: 0, noFloor: 0, level: 0, blocked: 0, cliff: 0, ceiling: 0, line: 0, visFloor: 0, near: 0};
for (let x = minX; x <= maxX; x += GRID) for (let z = minZ; z <= maxZ; z += GRID) {
  const nn = nearestPlayable(x, z); if (!nn) continue;
  stat.scanned++;
  const y = floorAt(x, z, nn.p[1]);
  if (!Number.isFinite(y)) { stat.noFloor++; continue; }
  if (Math.abs(y - nn.p[1]) > 0.65) { stat.level++; continue; }
  if (W.leash(x, z, y)) { stat.offFootprint++; continue; }        // already on the footprint: the leash reads it as walkable
  if (W.blocked(x, z, 0.4, y + 0.02, 1.78) || W.blocked(x, z, 0.4, y + 0.42, 1.38)) { stat.blocked++; continue; }
  let cliff = false;
  for (let a = 0; a < 8; a++) { const g = floorAt(x + Math.cos(a * Math.PI / 4) * 0.35, z + Math.sin(a * Math.PI / 4) * 0.35, y);
    if (!Number.isFinite(g) || Math.abs(g - y) > 0.5) { cliff = true; break; } }
  if (cliff) { stat.cliff++; continue; }
  if (W.ceiling && W.ceiling(x, z, y, y + 1.8)) { stat.ceiling++; continue; }
  // the floor you SEE under the node must be the collision floor (work/nav_snap.mjs uses the same 0.15 m): a paving bump
  // over a slanted face, or a platform with no collision, would put the feet under the drawn floor
  if (R) { const vf = (() => { let yy = y + 1.0;
      for (let i = 0; i < 24; i++) { ray.origin.set(x, yy, z); ray.direction.set(0, -1, 0); ray.near = 0; ray.far = Infinity;
        const h = R.bvh.raycastFirst(ray, T.DoubleSide); if (!h) return NaN;
        if (Math.abs(h.face.normal.y) > 0.2) return h.point.y; yy = h.point.y - 0.005; if (y + 1.0 - yy > 4) return NaN; }
      return NaN; })();
    if (!Number.isFinite(vf) || Math.abs(vf - y) > 0.15) { stat.visFloor++; continue; } }
  if (!walkLine(nn.p, [x, y, z])) { stat.line++; continue; }
  if (tooNearKept(x, z)) { stat.near++; continue; }
  kept.push([+x.toFixed(3), +y.toFixed(3), +z.toFixed(3)]);
  const k = kKey(x, z); if (!keptGrid.has(k)) keptGrid.set(k, []); keptGrid.get(k).push(kept[kept.length - 1]);
}

const navFile = path.join(root, 'models/valorant/maps', map, 'navigation.json');
const nav = JSON.parse(fs.readFileSync(navFile, 'utf8'));
const base = nav.nodes.length, idx = [];
for (const [x, y, z] of kept) { nav.nodes.push([x, y, z]); nav.valid.push(true); nav.adj.push([]); idx.push(nav.nodes.length - 1); }
// A strip node is over 1.5 m from the nearest old node by definition (any point closer is already on the footprint),
// so the usual 1.2 m link rule cannot join it to the nav: it would be an island the leash keeps only through the
// 'other components' rule, and neither the bots' A* nor the playable set would use it. A strip node therefore links
// up to 2.4 m, and only across floor a unit can walk: the floor sampled every 0.25 m along the link stays within
// 0.55 m and the capsule clears it. Both ways, as every other link here.
const LMAX = 2.9;
const walkEdge = (p, q) => {
  if (Math.abs(q[1] - p[1]) > 0.55) return false;
  const dx = q[0] - p[0], dz = q[2] - p[2], d = Math.hypot(dx, dz);
  if (d < 1e-6 || d > LMAX) return false;
  const lo = Math.min(p[1], q[1]);
  for (let t = 0.25; t < d - 1e-6; t += 0.25) {
    const x = p[0] + dx * t / d, z = p[2] + dz * t / d, g = floorAt(x, z, lo + 0.6);
    if (!Number.isFinite(g) || Math.abs(g - lo) > 0.55) return false;
    if (W.blocked(x, z, 0.3, lo + 0.42, 1.38)) return false;
  }
  // and the shared motor walks it at run speed (a rise between the two ends that it cannot step would make a link no
  // unit follows, and work/leash_sweep.mjs counts an up-edge a running player cannot walk as a blocked stair)
  const u = {x: p[0], y: Math.min(p[1], q[1]) === p[1] ? p[1] : q[1], z: p[2]};
  const from = Math.min(p[1], q[1]) === p[1] ? p : q, to = from === p ? q : p;
  u.x = from[0]; u.y = from[1]; u.z = from[2];
  const ux = (to[0] - from[0]) / d, uz = (to[2] - from[2]) / d;
  for (let t = 0; t < 256; t++) {
    const ex = to[0] - u.x, ez = to[2] - u.z, ed = Math.hypot(ex, ez);
    if (ed < 0.3 && u.y > to[1] - 0.35) return true;
    Motor.step(u, {x: ed > 0 ? ex / ed : ux, z: ed > 0 ? ez / ed : uz, speed: 6.75}, 1 / 128, W);
  }
  return Math.hypot(to[0] - u.x, to[2] - u.z) < 0.7 && u.y > to[1] - 0.3; };
const link = (i, j) => { if (!nav.adj[i].includes(j)) nav.adj[i].push(j); if (!nav.adj[j].includes(i)) nav.adj[j].push(i); };
let links = 0;
const allGrid = new Map(), AG = 2.5, aKey = (x, z) => Math.floor(x / AG) + ',' + Math.floor(z / AG);
for (let j = 0; j < nav.nodes.length; j++) { if (!nav.valid[j]) continue; const q = nav.nodes[j], k = aKey(q[0], q[2]);
  if (!allGrid.has(k)) allGrid.set(k, []); allGrid.get(k).push(j); }
for (const i of idx) { const p = nav.nodes[i], cx = Math.floor(p[0] / AG), cz = Math.floor(p[2] / AG);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const L = allGrid.get((cx + dx) + ',' + (cz + dz)); if (!L) continue;
    for (const j of L) { if (j === i || !nav.valid[j] || nav.adj[i].includes(j)) continue; const q = nav.nodes[j];
      if ((q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2 > LMAX * LMAX) continue;
      if (!walkEdge(p, q)) continue; link(i, j); links++; } } }
const dead = idx.filter(i => !nav.adj[i].length);
for (const i of dead) { nav.valid[i] = false; nav.adj[i] = []; }
// the playable component must still be the largest, and every new node must be in it
const compsOf = (n) => { const seen = new Uint8Array(n.nodes.length), comps = [];
  for (let i = 0; i < n.nodes.length; i++) { if (seen[i] || !n.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of n.adj[c[k]]) if (n.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length); return comps; };
const comps = compsOf(nav), inPlay = new Set(comps[0]);
const outside = idx.filter(i => nav.valid[i] && !inPlay.has(i));
nav.validation = {...nav.validation, nodes: nav.nodes.length, capsuleClear: nav.valid.filter(Boolean).length};

const report = {map, grid: GRID, space: SPACE, reach: REACH, stat, added: idx.length, live: idx.length - dead.length, links,
  dropped: dead.length, outsidePlayable: outside.length, nodesBefore: base, nodesAfter: nav.nodes.length,
  componentSizes: comps.slice(0, 3).map(c => c.length)};
console.log(JSON.stringify(report));
for (const p of kept.slice(0, 10)) console.log('  +', p.join(','));
if (!APPLY) { console.log('dry run: pass --apply to write navigation.json'); process.exit(0); }
// a strip node that could not join the playable component is inert (the leash counts it only through the 'other
// components' rule and the bots' A* cannot use it): drop it rather than ship a node nobody reads
for (const i of outside) { nav.valid[i] = false; nav.adj[i] = []; }
report.droppedOutside = outside.length;
console.log(map, 'dropped', outside.length, 'nodes that could not join the playable component');
fs.writeFileSync(navFile, JSON.stringify(nav));
if (!process.env.VS_WORLDS) fs.writeFileSync(path.join(WROOT, map, 'navigation.json'), JSON.stringify(nav));
console.log(map, 'wrote', navFile, 'nodes', base, '->', nav.nodes.length);
