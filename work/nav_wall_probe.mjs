// Why does the player stop with open floor ahead (the invisible wall)? Works from the stops of
// work/leash_spots.mjs (its --json output), one test per run:
//
//   --test walk    replay the leash_spots walk with the shared motor and record the rule that refused the move:
//                  leash-gap (no node inside the 1.5 m leash radius), leash-band (a node inside it, out of the height
//                  band), leash-rim (a node inside it on a floor more than 1 m away), wall (a visible surface), 
//                  invisible-collision (collision nearer than the mesh), clip (a movement-only player clip),
//                  step (a rise over the 0.45 m step height), slanted (a collision face too steep to stand on),
//                  slide (the walk slid along geometry but made no headway)
//   --test floor   the collision floor vs the floor the motor reads vs the floor you see, and the ground ahead
//   --test prop    the capsule at four heights along the walk, and collision vs render distance along it
//   --test leash   the leash rule step by step, with the nearest node distance and its height relative to the feet
//   --test offset  the collision wall against the visible wall, four heights, three lines
//
//   node work/nav_wall_probe.mjs breeze /tmp/breeze-spots.json --test walk [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import {loadWorld} from '../server/src/world.js';
import {loadRender} from './collision_audit.mjs';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--') && !a.endsWith('.json')) || 'breeze';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const TEST = opt('test', 'walk'), TOP = +opt('top', 25), STRIDE = +opt('stride', 4);
const json = args.find(a => a.endsWith('.json'));

const WROOT = process.env.VS_WORLDS ? path.join(root, process.env.VS_WORLDS) : path.join(root, 'server/worlds');
const assets = {fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, ''))))};
const W = await loadWorld(assets, map);
let R = null; try { R = loadRender(map); } catch { R = null; }
const ray = new T.Ray();
const hitAt = (bvh, x, z, from, minNy, maxDy = 4) => {
  let y = from;
  for (let i = 0; i < 24; i++) {
    ray.origin.set(x, y, z); ray.direction.set(0, -1, 0); ray.near = 0; ray.far = Infinity;
    const h = bvh.raycastFirst(ray, T.DoubleSide);
    if (!h) return null;
    if (Math.abs(h.face.normal.y) > minNy) return {y: h.point.y, ny: h.face.normal.y};
    y = h.point.y - 0.005;
    if (from - y > maxDy) return null;
  }
  return null;
};
const dist = (bvh, o, d, max = 4) => { if (!bvh) return Infinity;
  ray.origin.set(o[0], o[1], o[2]); ray.direction.set(d[0], d[1], d[2]); ray.near = 0; ray.far = max;
  const h = bvh.raycastFirst(ray, T.DoubleSide); return h ? h.distance : Infinity; };

// nearest valid node, exact (3 m grid)
const valid = []; W.nav.nodes.forEach((p, i) => { if (W.nav.valid[i]) valid.push(p); });
const CELL = 3, grid = new Map(), CK = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
for (const p of valid) { const k = CK(p[0], p[2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
const near = (x, z, r = 3) => { const out = [], c = Math.ceil(r / CELL);
  for (let dx = -c; dx <= c; dx++) for (let dz = -c; dz <= c; dz++) { const L = grid.get(CK(x + dx * CELL, z + dz * CELL)); if (!L) continue;
    for (const p of L) { const d = Math.hypot(p[0] - x, p[2] - z); if (d <= r) out.push({p, d}); } }
  return out.sort((a, b) => a.d - b.d); };

const playable = () => { const seen = new Uint8Array(W.nav.nodes.length), comps = [];
  for (let i = 0; i < W.nav.nodes.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length); return comps[0] || []; };

const rows = [];
if (TEST === 'walk') {
  // the same walk as work/leash_spots.mjs (stride 4 nodes, 8 directions, 1.2 s at speed 4, same filters), but with the
  // world calls wrapped so the refusal is recorded: the motor asks the leash first, then the capsule (moveAxis)
  let blocks = [], leashFails = [];
  const PW = Object.create(W);
  PW.blocked = (x, z, r, y, h) => { const v = W.blocked(x, z, r, y, h); if (v) blocks.push([x, z, r, y, h]); return v; };
  PW.leash = (x, z, y, x0, z0) => { const v = W.leash(x, z, y, x0, z0); if (!v) leashFails.push([x, z, y, x0, z0]); return v; };
  const play = playable();
  let walks = 0;
  for (let ni = 0; ni < play.length; ni += STRIDE) {
    const p = W.nav.nodes[play[ni]];
    for (let k = 0; k < 8; k++) {
      const th = k * Math.PI / 4, ux = Math.sin(th), uz = Math.cos(th);
      const y = W.ground(p[0], p[2], p[1] + 0.6);
      if (!Number.isFinite(y) || Math.abs(y - p[1]) > 1) continue;
      const u = {x: p[0], y, z: p[2]}; walks++;
      let refused = 0, stall = 0;
      for (let s = 0; s < Math.round(128 * 1.2); s++) {
        blocks = []; leashFails = [];
        const px = u.x, pz = u.z;
        Motor.step(u, {x: ux, z: uz, speed: 4}, 1 / 128, PW);
        if (Math.abs(u.x - px) + Math.abs(u.z - pz) < 1e-9) { if (++stall >= 3) { refused = s; break; } } else stall = 0;
      }
      const adv = (u.x - p[0]) * ux + (u.z - p[2]) * uz;
      if (adv < 0.30 || adv >= 1.8) continue;                       // never started / reached open floor: not a stop
      const fx = u.x + ux * 0.5, fz = u.z + uz * 0.5, gy = W.ground(fx, fz, u.y + 0.6);
      if (W.blocked(fx, fz, 0.38, u.y + 0.42, 1.38)) continue;      // a wall stops it: normal
      if (!Number.isFinite(gy) || gy < u.y - 0.7) continue;         // no floor ahead
      // classify from the last refused step
      const leashPt = leashFails.length ? leashFails[leashFails.length - 1] : null;
      const blockPt = blocks.length ? blocks[0] : null;
      const row = {at: [+u.x.toFixed(2), +u.y.toFixed(2), +u.z.toFixed(2)], dir: [+ux.toFixed(2), +uz.toFixed(2)], adv: +adv.toFixed(2), stop: refused};
      if (leashPt && !blockPt) {
        const x = leashPt[0], z = leashPt[1], yy = leashPt[2], nn = near(x, z, 3), best = nn[0];
        row.kind = !best || best.d > 1.5 ? 'leash-gap' : (best.p[1] > yy + 1 || best.p[1] < yy - 7.5) ? 'leash-band' : 'leash-rim';
        Object.assign(row, {refuse: [+x.toFixed(2), +yy.toFixed(2), +z.toFixed(2)], node: best ? +best.d.toFixed(2) : null, nodeDy: best ? +(best.p[1] - yy).toFixed(2) : null});
      } else if (blockPt) {
        const x = blockPt[0], z = blockPt[1], yy = blockPt[3];
        const clip = Motor.clipBlocked(map, x, z, 0.4, yy, blockPt[4] || 1.8);
        const c = dist(W.bvh, [u.x, u.y + 1.0, u.z], [ux, 0, uz], 2.5), r = dist(R && R.bvh, [u.x, u.y + 1.0, u.z], [ux, 0, uz], 2.5);
        const rise = Math.max(0, W.ground(x, z, u.y + 0.8) - u.y);
        const cf = hitAt(W.bvh, u.x, u.z, u.y + 1.0, 0.45);
        // how near is the nearest VISIBLE surface to the capsule axis at the refusal point? (a thin prop the capsule's
        // edge catches leaves the centre ray clear, so this uses the mesh distance, not a ray)
        const vd = R ? (() => { const p = new T.Vector3(x, yy + 0.9, z), q = new T.Vector3(); const h = R.bvh.closestPointToPoint(p, q); return h ? h.distance : Infinity; })() : NaN;
        // the largest free radius at the refusal point (the motor's own embedding test uses the same idea)
        const clear = (() => { let lo = 0, hi = 0.4; if (W.blocked(x, z, 0.05, yy, 1.8)) return 0.05; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (W.blocked(x, z, m, yy, 1.8)) hi = m; else lo = m; } return +lo.toFixed(2); })();
        row.kind = clip ? 'clip' : rise > 0.45 ? 'step' : cf && Math.abs(cf.ny) < 0.85 ? 'slanted'
          : !Number.isFinite(vd) || vd > 0.55 ? 'invisible-collision' : 'wall';
        Object.assign(row, {refuse: [+x.toFixed(2), +yy.toFixed(2), +z.toFixed(2)], coll: Number.isFinite(c) ? +c.toFixed(2) : null, rnd: Number.isFinite(r) ? +r.toFixed(2) : null, rise: +rise.toFixed(2), colNy: cf ? +cf.ny.toFixed(2) : null, visD: Number.isFinite(vd) ? +vd.toFixed(2) : null, clear});
      } else row.kind = 'slide';
      // the floor you see and the wall you see, for the other three causes, on every stop
      const cf2 = hitAt(R && R.bvh, u.x, u.z, u.y + 1.0, 0.45);
      Object.assign(row, {chest: (() => { const d = dist(R && R.bvh, [u.x, u.y + 1.0, u.z], [ux, 0, uz], 2.5); return Number.isFinite(d) ? +d.toFixed(2) : null; })(),
        knee: (() => { const d = dist(R && R.bvh, [u.x, u.y + 0.35, u.z], [ux, 0, uz], 2.5); return Number.isFinite(d) ? +d.toFixed(2) : null; })(),
        visFloor: cf2 ? +cf2.y.toFixed(2) : null, y: +u.y.toFixed(2)});
      rows.push(row);
    }
  }
  const counts = {}, byKind = {};
  for (const r of rows) { counts[r.kind] = (counts[r.kind] || 0) + 1; (byKind[r.kind] = byKind[r.kind] || []).push(r); }
  console.log(map, 'walk', JSON.stringify({walks, stops: rows.length, nodes: play.length, kinds: counts}));
  for (const [k, L] of Object.entries(byKind).sort((a, b) => b[1].length - a[1].length)) {
    console.log(' ', k, L.length);
    for (const r of L.slice(0, 6)) console.log('    ', r.at.join(','), 'dir', r.dir.join(','), 'adv', r.adv, 'node', r.node, 'dy', r.nodeDy, 'rise', r.rise, 'ny', r.colNy, 'coll', r.coll, 'rnd', r.rnd, 'chest', r.chest, 'knee', r.knee, 'visD', r.visD, 'clear', r.clear, 'refuse', r.refuse ? r.refuse.join(',') : '');
  }
  if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({map, walks, nodes: play.length, kinds: counts, rows}, null, 1));
  process.exit(0);
}

// the other four tests run on the worst clusters of a leash_spots report
const spots = JSON.parse(fs.readFileSync(json, 'utf8'));
const clusters = spots.clusters.slice(0, TOP);
const out = {map, test: TEST, clusters: clusters.length, rows: []};
for (const g of clusters) {
  const s = g.ex[0], at = s.at, dir = s.dir, ux = dir[0], uz = dir[1];
  const row = {at, dir, n: g.n, nodeDist: s.nodeDist, chest: s.chest, knee: s.knee};
  if (TEST === 'floor') {
    row.y = +W.ground(at[0], at[2], at[1] + 0.6).toFixed(3);
    const cf = hitAt(W.bvh, at[0], at[2], at[1] + 1.0, 0.45), inf = R ? hitAt(R.bvh, at[0], at[2], at[1] + 1.0, 0.45) : null;
    row.col = cf ? +cf.y.toFixed(3) : null; row.colNy = cf ? +cf.ny.toFixed(2) : null; row.vis = inf ? +inf.y.toFixed(3) : null;
    row.ahead = [0.25, 0.5, 0.75, 1.0].map(t => { const gy = W.ground(at[0] + ux * t, at[2] + uz * t, at[1] + 0.6); return Number.isFinite(gy) ? +(gy - at[1]).toFixed(2) : null; });
  } else if (TEST === 'prop') {
    row.block = [0.15, 0.35, 0.55, 0.75].map(t => { const x = at[0] + ux * t, z = at[2] + uz * t, y = W.ground(x, z, at[1] + 0.6);
      return {t, r40: W.blocked(x, z, 0.40, y + 0.02, 1.78), knee: W.blocked(x, z, 0.40, y + 0.42, 1.38), r05: W.blocked(x, z, 0.05, y + 0.42, 1.38)}; });
    row.rays = [0.35, 1.0].map(h => { const c = dist(W.bvh, [at[0], at[1] + h, at[2]], [ux, 0, uz], 4), r = dist(R && R.bvh, [at[0], at[1] + h, at[2]], [ux, 0, uz], 4);
      return {h, col: Number.isFinite(c) ? +c.toFixed(2) : null, rnd: Number.isFinite(r) ? +r.toFixed(2) : null, gap: Number.isFinite(r) && Number.isFinite(c) ? +(r - c).toFixed(2) : null}; });
  } else if (TEST === 'leash') {
    const y = W.ground(at[0], at[2], at[1] + 0.6);
    row.steps = [0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3].map(t => { const x = at[0] + ux * t, z = at[2] + uz * t, gy = W.ground(x, z, y + 0.6), nn = near(x, z, 3), b = nn[0];
      return {t, leash: W.leash(x, z, gy, at[0], at[2]), blocked: W.blocked(x, z, 0.38, gy + 0.42, 1.38) || W.blocked(x, z, 0.4, gy + 0.02, 1.78),
        node: b ? +b.d.toFixed(2) : null, nodeDy: b ? +(b.p[1] - gy).toFixed(2) : null}; });
    row.wall = (() => { const d = dist(R && R.bvh, [at[0], y + 1.0, at[2]], [ux, 0, uz], 4); return Number.isFinite(d) ? +d.toFixed(2) : null; })();
  } else if (TEST === 'offset') {
    row.rays = [];
    for (const h of [0.1, 0.4, 1.0, 1.6]) for (const side of [-0.25, 0, 0.25]) {
      const ox = at[0] - uz * side, oz = at[2] + ux * side;
      const c = dist(W.bvh, [ox, at[1] + h, oz], [ux, 0, uz], 4), r = dist(R && R.bvh, [ox, at[1] + h, oz], [ux, 0, uz], 4);
      row.rays.push({h, side, col: Number.isFinite(c) ? +c.toFixed(2) : null, rnd: Number.isFinite(r) ? +r.toFixed(2) : null, gap: Number.isFinite(r) && Number.isFinite(c) ? +(r - c).toFixed(2) : null});
    }
    row.clip = [0, 0.3, 0.6].map(t => ({t, clip: Motor.clipBlocked(map, at[0] + ux * t, at[2] + uz * t, 0.4, at[1], 1.8)}));
  }
  out.rows.push(row);
}
console.log(map, TEST, JSON.stringify({clusters: out.clusters}));
for (const r of out.rows) console.log(JSON.stringify(r));
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify(out, null, 1));
