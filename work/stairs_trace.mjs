// Why an up-edge stops: replay one failing edge of work/stairs_edges.mjs and, at the tick where the player stops
// advancing, show the floor ahead every 10 cm and repeat the motor's step-up tests to name the rule that refused.
//   node work/stairs_trace.mjs ascent /tmp/edgesA-before.json [--n 20]
import fs from 'node:fs';
import path from 'node:path';
import { loadWorld } from '../server/src/world.js';
import Motor from '../server/src/motor.cjs';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args[0], file = args[1];
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const N = +opt('n', 20), H = 1.8, R = 0.4, LEAN = [0.005, 0.015, 0.03, 0.05], STEP = 0.4;
const WROOT = process.env.VS_WORLDS ? path.join(root, process.env.VS_WORLDS) : path.join(root, 'server/worlds');
const W = await loadWorld({ fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, '')))) }, map);
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const fails = data.edges.filter(e => !e.ok);
console.log(map, 'failing edges', fails.length, 'of', data.edges.length);

function why(P, dx, dz) {
  const x = P.x + dx, z = P.z + dz, h = H;
  if (W.leash && !W.leash(x, z, P.y, P.x, P.z)) return 'leash';
  if (!W.blocked(x, z, R, P.y, h)) return 'free';
  const top = P.y + STEP, support = W.ground(x, z, top), ax = x + Math.sign(dx) * 0.01, az = z + Math.sign(dz) * 0.01;
  if (support > top + 0.001) return 'support above step (' + (support - P.y).toFixed(2) + ')';
  let cap = top;
  if (W.blocked(ax, az, R, top, h)) { const b0 = Math.max(P.y, support); cap = 0;
    for (const l of LEAN) if (b0 + l < top && !W.blocked(ax, az, R, b0 + l, h)) { cap = b0 + l; break; }
    if (!cap) return 'lift blocked at full step'; }
  if (W.ceiling && W.ceiling(P.x, P.z, P.y + h, cap + h)) return 'ceiling';
  const sx = Math.sign(dx), sz = Math.sign(dz); let prev = Math.max(W.ground(P.x, P.z, top), P.y - 0.2);
  for (let d = 0.1; d < 0.55; d += 0.1) { const g = W.ground(P.x + sx * d, P.z + sz * d, top); if (g < prev - 1) continue;
    if (g - prev > STEP + 0.01) return 'riser ' + (g - prev).toFixed(2) + ' at ' + d.toFixed(1); prev = Math.max(prev, g); }
  let lo = Math.max(P.y, support), hi = cap;
  if (!W.blocked(x, z, R, lo, h)) hi = lo; else for (let n = 0; n < 10; n++) { const m = (lo + hi) / 2; if (W.blocked(x, z, R, m, h)) lo = m; else hi = m; }
  if (hi - Math.max(P.y, support) > 0.05 && W.blocked(x, z, R, hi, h)) return 'blocked at hi';
  return 'climbed ' + (hi - P.y).toFixed(2);
}
const tally = {};
for (const e of fails.slice(0, N)) {
  const u = { x: e.a[0], y: e.a[1], z: e.a[2] }; let stall = null;
  for (let t = 0; t < 256; t++) {
    const dx = e.b[0] - u.x, dz = e.b[2] - u.z, d = Math.hypot(dx, dz);
    if (d < 0.28 && u.y > e.b[1] - 0.35) break;
    const before = [u.x, u.y, u.z];
    Motor.step(u, { x: dx / (d || 1), z: dz / (d || 1), speed: 6.75 }, 1 / 128, W);
    const adv = Math.hypot(u.x - before[0], u.z - before[2]);
    if (!stall && adv < 0.0005 && Math.hypot(e.b[0] - u.x, e.b[2] - u.z) > 0.4) {
      const ux = dx / (d || 1), uz = dz / (d || 1), prof = [];
      for (let s = 0.1; s <= 0.9; s += 0.1) { const g = W.ground(u.x + ux * s, u.z + uz * s, u.y + 1.2); prof.push(Number.isFinite(g) ? +(g - u.y).toFixed(2) : null); }
      const w = why(u, ux * 0.06, uz * 0.06); tally[w] = (tally[w] || 0) + 1;
      stall = { at: [+u.x.toFixed(2), +u.y.toFixed(2), +u.z.toFixed(2)], gained: +(u.y - e.a[1]).toFixed(2), left: +Math.hypot(e.b[0] - u.x, e.b[2] - u.z).toFixed(2), why: w, prof };
    }
  }
  console.log(' edge rise', e.rise, 'slope', e.slope, 'from', e.a.join(','), 'to', e.b.join(','), '|', stall ? JSON.stringify(stall) : 'reached');
}
console.log(' why:', JSON.stringify(tally));
