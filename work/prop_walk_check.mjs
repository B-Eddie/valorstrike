// Prop walk test: real Motor.step walks into each prop that had leash-refused ring points (props_before_<map>.json
// if present, else all props), on every side, and then walks along the face. Also checks low-crate step-up and
// shooting over the prop. Prints one JSON summary line (optional --json out.json).
//   node work/prop_walk_check.mjs <map> [--json out.json] [--tag before|after]
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import {loadWorld} from '../server/src/world.js';
import Motor from '../server/src/motor.cjs';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'breeze';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const outFile = opt('json', null), tag = opt('tag', 'now');
const WROOT = path.join(root, 'server/worlds');
const assets = {fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, ''))))};
const W = await loadWorld(assets, map);
const ray = new T.Ray();
const floorAt = (x, z, y) => { let yy = y + 1.2;
  for (let i = 0; i < 24; i++) { ray.origin.set(x, yy, z); ray.direction.set(0, -1, 0); ray.near = 0; ray.far = Infinity;
    const h = W.bvh.raycastFirst(ray, T.DoubleSide); if (!h) return NaN;
    if (Math.abs(h.face.normal.y) > 0.45) return h.point.y; yy = h.point.y - 0.005; if (y + 1.2 - yy > 4) return NaN; }
  return NaN; };
const allProps = JSON.parse(fs.readFileSync(path.join(root, 'props_' + map + '.json'), 'utf8'));
const validProp = p => { const w = p.max[0] - p.min[0], h = p.max[2] - p.min[2]; return p.max[1] - p.min[1] >= 0.15 && w >= 0.1 && h >= 0.1 && w <= 25 && h <= 25; };

// props to test for the barrier walk: the ones the fill measured with refused ring points (if recorded)
let testProps = [];
for (const cand of ['props_before_' + map + '.json', 'props_fill_' + map + '.json']) { const f = path.join(root, cand);
  if (!fs.existsSync(f)) continue;
  try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (Array.isArray(j.refusedProps) && j.refusedProps.length) { testProps = j.refusedProps.map(p => ({mat: p.mat || 'prop', min: p.min, max: p.max})); break; } } catch {}
}
const approach = (prop, side) => {
  const [x0, y0, z0] = prop.min, [x1, y1, z1] = prop.max, floor = y0;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const faces = [['-x', x0, cz, -1, 0], ['+x', x1, cz, 1, 0], ['-z', cx, z0, 0, -1], ['+z', cx, z1, 0, 1]];
  const f = faces.find(q => q[0] === side); const [, fx, fz, nx, nz] = f;
  let sx = null, sz = null, sg = null;
  for (let d = 0.9; d <= 2.41; d += 0.15) {
    const x = fx + nx * d, z = fz + nz * d, g = floorAt(x, z, floor + 0.55);
    if (!Number.isFinite(g) || Math.abs(g - floor) > 0.22) continue;
    if (W.blocked(x, z, 0.4, g + 0.02, 1.78)) continue;
    if (!W.leash(x, z, g)) continue;
    sx = x; sz = z; sg = g; break;
  }
  if (sx === null) return null;
  const u = {x: sx, y: sg, z: sz}; let stall = 0, steps = 0;
  const endDist = () => Math.abs((u.x - fx) * nx + (u.z - fz) * nz);
  for (let t = 0; t < 300; t++) {
    const px = u.x, pz = u.z, py = u.y;
    Motor.step(u, {x: -nx, z: -nz, speed: 4}, 1 / 128, W);
    steps++;
    if (Math.abs(u.x - px) + Math.abs(u.z - pz) + Math.abs(u.y - py) < 1e-9) { if (++stall >= 3) break; } else stall = 0;
    if (endDist() < 0.41) break;
  }
  const stopDist = endDist(), gap = stopDist - 0.4;
  // was the stop an open-floor leash stop? (capsule clear just ahead but the move was refused)
  const ax = u.x - nx * 0.12, az = u.z - nz * 0.12;
  const aheadBlocked = W.blocked(ax, az, 0.4, u.y + 0.02, 1.78);
  const aheadLeash = W.leash(ax, az, u.y);
  const leashStop = gap > 0.12 && !aheadBlocked && !aheadLeash;
  // walk along the face from the stopped position (both ways, up to 0.6 m each, staying within the face span)
  let along = 0; const tx = -nz, tz = nx;
  for (const sgn of [-1, 1]) {
    const v = {x: u.x, y: u.y, z: u.z}; let moved = 0;
    for (let t = 0; t < 80; t++) {
      const px = v.x, pz = v.z;
      Motor.step(v, {x: tx * sgn, z: tz * sgn, speed: 4}, 1 / 128, W);
      const dm = Math.hypot(v.x - px, v.z - pz); moved += dm;
      // stop when reaching the face corner (+0.15 m)
      const inFace = side[1] === 'x' ? (v.z > z0 - 0.15 && v.z < z1 + 0.15) : (v.x > x0 - 0.15 && v.x < x1 + 0.15);
      if (!inFace || dm < 1e-5) break;
    }
    along += moved;
  }
  return {side, startDist: +Math.hypot(sx - fx, sz - fz).toFixed(2), stop: [+u.x.toFixed(2), +u.y.toFixed(2), +u.z.toFixed(2)],
    stopDist: +stopDist.toFixed(2), gap: +gap.toFixed(2), leashStop, along: +along.toFixed(2)};
};
let approachSides = 0, touchSides = 0, leashStops = 0, worstGap = 0, sumGap = 0, alongMin = 99;
const propRows = [];
for (const prop of testProps) {
  if (!validProp(prop)) continue;
  const sides = [];
  for (const s of ['-x', '+x', '-z', '+z']) { const r = approach(prop, s); if (r) { sides.push(r); approachSides++;
      sumGap += Math.max(0, r.gap); if (r.gap <= 0.12) touchSides++; if (r.leashStop) leashStops++; worstGap = Math.max(worstGap, r.gap);
      if (r.gap <= 0.2) alongMin = Math.min(alongMin, r.along);
  } }
  propRows.push({mat: prop.mat, min: prop.min, max: prop.max, sides});
}
// low-crate step-up: props 0.18..0.45 m tall whose base sits on the walkable floor around it (at least two
// sides have real floor within 0.12 m of the base and a clear capsule); start from the nearest playable nav
// node on that floor within 1.6 m and walk toward the crate; success = feet climb onto the crate top.
// Sub-parts of bigger props, stacked boxes and hanging pieces are not floor crates and are not counted.
const seen = new Set(), uniq = allProps.filter(p => { if (!validProp(p)) return false; const k = [p.min[0], p.min[1], p.min[2], p.max[0], p.max[1], p.max[2]].map(v => Math.round(v * 8)).join(','); if (seen.has(k)) return false; seen.add(k); return true; });
let lowCrates = 0, lowStepped = 0, lowNoNode = 0, lowNoClimb = 0;
const navPts = []; for (const i of W.playable) navPts.push(W.nav.nodes[i]);
for (const prop of uniq) {
  const [x0, y0, z0] = prop.min, [x1, y1, z1] = prop.max, floor = y0, h = y1 - y0;
  if (h < 0.18 || h > 0.45 || (x1 - x0) < 0.25 || (z1 - z0) < 0.25 || (x1 - x0) > 2.0 || (z1 - z0) > 2.0) continue;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const top = floorAt(cx, cz, y1 + 0.5);
  if (!Number.isFinite(top) || Math.abs(top - y1) > 0.15) continue;     // no collision top: the visible crate has no walkable surface
  let sides = 0;
  for (const [fx, fz] of [[cx, z0 - 0.7], [cx, z1 + 0.7], [x0 - 0.7, cz], [x1 + 0.7, cz]]) {
    const g = floorAt(fx, fz, y1 + 0.4);
    if (Number.isFinite(g) && Math.abs(g - floor) <= 0.12 && !W.blocked(fx, fz, 0.4, g + 0.02, 1.78)) sides++;
  }
  if (sides < 2) continue;
  lowCrates++;
  let best = null;
  for (const p of navPts) {
    if (Math.abs(p[1] - floor) > 0.15) continue;
    const dd = Math.hypot(Math.max(x0 - p[0], 0, p[0] - x1), Math.max(z0 - p[2], 0, p[2] - z1));
    if (dd <= 1.6 && dd >= 0.3 && !W.blocked(p[0], p[2], 0.4, p[1] + 0.02, 1.78) && (!best || dd < best.d)) best = {p, d: dd};
  }
  if (!best) { lowNoNode++; continue; }
  const u = {x: best.p[0], y: best.p[1], z: best.p[2]};
  const dx = cx - u.x, dz = cz - u.z, dl = Math.hypot(dx, dz) || 1;
  let ok = false;
  for (let t = 0; t < 300; t++) { Motor.step(u, {x: dx / dl, z: dz / dl, speed: 4}, 1 / 128, W); if (u.y >= floor + 0.15 && Math.abs(u.y - top) <= 0.2) { ok = true; break; } }
  if (ok) lowStepped++; else lowNoClimb++;
}
const summary = {map, tag, propsTested: propRows.length, approachSides, touchSides, leashStops, worstGap: +worstGap.toFixed(2),
  meanGap: approachSides ? +(sumGap / approachSides).toFixed(3) : 0, alongMin: alongMin === 99 ? null : +alongMin.toFixed(2),
  lowCrates, lowStepped, lowNoNode, lowNoClimb, props: propRows};
console.log(JSON.stringify(summary));
if (outFile) fs.writeFileSync(path.join(root, outFile), JSON.stringify(summary, null, 1));
