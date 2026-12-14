// Stairs, ramps, kerbs and raised floors that stop a running player, or slow them to a crawl.
// Incidents from the collision work show the collision mesh follows the visible mesh on Ascent and Bind, so a stop at a
// low step or on a slope is a movement rule (the step-up search, the step height, the floor probe) or the data (a
// navigation node placed inside a riser). This tool walks every playable node in 8 directions at rifle run speed, and
// where the walk stalls it measures the rise ahead and repeats the motor's own step-up tests to name the rule that said no.
//   node work/stairs_audit.mjs ascent [--stride 4] [--speed 6.75] [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import { loadWorld } from '../server/src/world.js';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const STRIDE = +opt('stride', 4), SPEED = +opt('speed', 6.75), WALK = 1.4;   // 1.4 s: 0.29 s of acceleration plus a run
const WROOT = process.env.VS_WORLDS ? path.join(root, process.env.VS_WORLDS) : path.join(root, 'server/worlds');
const W = await loadWorld({ fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, '')))) }, map);

// playable component = the nodes the leash accepts
const playable = [];
{ const seen = new Uint8Array(W.nav.nodes.length), comps = [];
  for (let i = 0; i < W.nav.nodes.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length); playable.push(...comps[0]); }

const H = 1.8, R = 0.4, LEAN = [0.005, 0.015, 0.03, 0.05];
// The motor's step-up search, test by test, on one move of the stopped capsule. Returns the first test that refuses.
function why(P, dx, dz) {
  const x = P.x + dx, z = P.z + dz, height = H - (P.ch || 0);
  if (W.leash && !W.leash(x, z, P.y, P.x, P.z)) return 'leash';
  if (!W.blocked(x, z, R, P.y, height)) return 'free (the motor would have moved)';
  const top = P.y + 0.4, support = W.ground(x, z, top), ax = x + Math.sign(dx) * 0.01, az = z + Math.sign(dz) * 0.01;
  let cap = top;
  if (support > top + 0.001) return `floor at the stop point is ${(support - P.y).toFixed(2)} m up, above the step height`;
  if (W.blocked(ax, az, R, top, height)) { const b0 = Math.max(P.y, support); cap = 0;
    for (const l of LEAN) if (b0 + l < top && !W.blocked(ax, az, R, b0 + l, height)) { cap = b0 + l; break; }
    if (!cap) return 'capsule blocked at every lift up to the step height (headroom or a riser over it)'; }
  if (W.ceiling && W.ceiling(P.x, P.z, P.y + height, cap + height)) return 'ceiling over the lift';
  { const sx = Math.sign(dx), sz = Math.sign(dz); let prev = Math.max(W.ground(P.x, P.z, top), P.y - 0.2);
    for (let d = 0.1; d < 0.55; d += 0.1) { const g = W.ground(P.x + sx * d, P.z + sz * d, top);
      if (g < prev - 1) continue;
      if (g - prev > 0.41) return `single rise ${(g - prev).toFixed(2)} m at ${d.toFixed(1)} m ahead, over the step height`;
      prev = Math.max(prev, g); } }
  let lo = Math.max(P.y, support), hi = cap;
  if (!W.blocked(x, z, R, lo, height)) hi = lo;
  else for (let n = 0; n < 10; n++) { const mid = (lo + hi) / 2; if (W.blocked(x, z, R, mid, height)) lo = mid; else hi = mid; }
  if (hi - Math.max(P.y, support) > 0.05 + 1e-6 && W.blocked(x, z, R, hi, height)) return 'still blocked at the top of the search';
  return 'search climbed ' + (hi - P.y).toFixed(2) + ' m then refused';
}

const spots = []; let walks = 0, stalled = 0; const t0 = Date.now();
for (let ni = 0; ni < playable.length; ni += STRIDE) {
  const p = W.nav.nodes[playable[ni]];
  for (let k = 0; k < 8; k++) {
    const th = k * Math.PI / 4, ux = Math.sin(th), uz = Math.cos(th);
    const y = W.ground(p[0], p[2], p[1] + 0.6);
    if (!Number.isFinite(y) || Math.abs(y - p[1]) > 1) continue;
    const u = { x: p[0], y, z: p[2] }; walks++;
    for (let s = 0; s < Math.round(128 * WALK); s++) Motor.step(u, { x: ux, z: uz, speed: SPEED }, 1 / 128, W);
    const adv = (u.x - p[0]) * ux + (u.z - p[2]) * uz, climb = u.y - y;
    if (adv >= 3.2) continue;                                    // a full run: nothing in the way
    stalled++;
    // the rise ahead of the stop: highest floor within 1.2 m, probed from above so a riser face is not mistaken for a wall
    let rise = -Infinity, at = 0;
    for (let d = 0.1; d <= 1.2; d += 0.1) {
      const g = W.ground(u.x + ux * d, u.z + uz * d, u.y + 1.4);
      if (Number.isFinite(g) && g - u.y > rise) { rise = g - u.y; at = d; }
    }
    let kind;
    if (adv < 0.6 && climb < 0.1) kind = rise <= 0.06 ? 'flat' : rise <= 0.55 ? 'step' : rise <= 1.35 ? 'jump' : 'none';
    else if (climb > 0.2 && adv < 3.2) kind = 'slow-climb';       // moved up a slope, but far short of a run
    else kind = adv < 0.6 ? 'stall' : 'short';
    if (kind === 'jump' || kind === 'none') continue;             // a ledge a player jumps: normal
    const free = rise > 0 && !W.blocked(u.x + ux * Math.min(at + 0.05, 1.2), u.z + uz * Math.min(at + 0.05, 1.2), R * 0.95, u.y + Math.max(rise, 0.05) + 0.01, H);
    spots.push({ at: [+u.x.toFixed(2), +u.y.toFixed(2), +u.z.toFixed(2)], dir: [+ux.toFixed(2), +uz.toFixed(2)], adv: +adv.toFixed(2),
      climb: +climb.toFixed(2), kind, rise: Number.isFinite(rise) ? +rise.toFixed(2) : null, riseAt: +at.toFixed(1), standFree: free,
      nodeDist: +nearestNode(u.x + ux * 0.4, u.z + uz * 0.4, u.y).toFixed(2), why: why(u, ux * 0.06, uz * 0.06) });
  }
}
function nearestNode(x, z, y) { let b = Infinity; for (let i = 0; i < W.nav.nodes.length; i += 3) { const q = W.nav.nodes[i]; if (!W.nav.valid[i]) continue;
  if (q[1] > y + 1.2 || q[1] < y - 3.2) continue; b = Math.min(b, Math.hypot(q[0] - x, q[2] - z)); } return b; }

const G = [];
for (const s of spots) { let g = G.find(g => Math.abs(g.at[1] - s.at[1]) < 1.2 && Math.hypot(g.at[0] - s.at[0], g.at[2] - s.at[2]) < 1.5);
  if (!g) { g = { at: s.at, kind: s.kind, rise: s.rise, n: 0, whys: {}, ex: [] }; G.push(g); }
  g.n++; g.whys[s.why] = (g.whys[s.why] || 0) + 1; if (g.ex.length < 3) g.ex.push(s); }
const k = G.reduce((a, g) => (a[g.kind] = (a[g.kind] || 0) + 1, a), {});
console.log(map, JSON.stringify({ walks, stalled, stepSpots: spots.length, clusters: G.length, kinds: k, ms: Date.now() - t0 }));
for (const g of G.sort((a, b) => b.n - a.n)) console.log('  ', g.at.join(','), g.kind, 'rise', g.rise, 'n', g.n, '|', g.ex[0].why, '| standFree', g.ex[0].standFree, 'nodeDist', g.ex[0].nodeDist, 'dir', g.ex[0].dir);
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ map, walks, stalled, spots, clusters: G }, null, 1));
