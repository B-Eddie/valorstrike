// Walk every up-edge of the map's own navigation: a step, a slope, a kerb or a raised floor the map says a player can
// stand on above another node. Walking it with the shared motor says whether a player can walk up it without a jump, and
// how fast. This is the before/after measure for the stair and ramp work; work/stairs_audit.mjs is the wider sweep.
//   node work/stairs_edges.mjs ascent [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import { loadWorld } from '../server/src/world.js';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const SPEED = +opt('speed', 6.75), DT = 1 / 128;
if (opt('step')) Motor.C.stepHeight = +opt('step');   // A/B the step height without editing the motor
const WROOT = process.env.VS_WORLDS ? path.join(root, process.env.VS_WORLDS) : path.join(root, 'server/worlds');
const W = await loadWorld({ fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, '')))) }, map);

const playable = [];
{ const seen = new Uint8Array(W.nav.nodes.length), comps = [];
  for (let i = 0; i < W.nav.nodes.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length); playable.push(...comps[0]); }
const inPlay = new Uint8Array(W.nav.nodes.length); for (const i of playable) inPlay[i] = 1;

// every up-edge once
const edges = [], seenEdge = new Set();
for (const i of playable) for (const j of W.nav.adj[i]) {
  if (!inPlay[j]) continue; const a = W.nav.nodes[i], b = W.nav.nodes[j];
  if (b[1] - a[1] < 0.07) continue;
  const key = i < j ? i + ',' + j : j + ',' + i; if (seenEdge.has(key)) continue; seenEdge.add(key);
  const d = Math.hypot(b[0] - a[0], b[2] - a[2]);
  edges.push({ i, j, a, b, rise: +(b[1] - a[1]).toFixed(3), d: +d.toFixed(3), slope: +(Math.atan2(b[1] - a[1], d) * 180 / Math.PI).toFixed(1) });
}

// walk it: steer at the top node every tick, from a standstill on the bottom node
function walkUp(e) {
  const u = { x: e.a[0], y: e.a[1], z: e.a[2] }; let ticks = 0, air = 0, jumps = 0, maxSpeed = 0;
  for (; ticks < 256; ticks++) {
    const dx = e.b[0] - u.x, dz = e.b[2] - u.z, dist = Math.hypot(dx, dz);
    if (dist < 0.28 && u.y > e.b[1] - 0.35) break;
    const r = Motor.step(u, { x: dx / (dist || 1), z: dz / (dist || 1), speed: SPEED }, DT, W);
    if (r && r.jumped) jumps++; if (u.air) air++;
    maxSpeed = Math.max(maxSpeed, Math.hypot(u.vx || 0, u.vz || 0));
  }
  const dx = e.b[0] - u.x, dz = e.b[2] - u.z, left = Math.hypot(dx, dz);
  // walked up = reached the top node's floor, whatever the last few cm of steering
  const ok = left < 0.7 && u.y > e.b[1] - 0.3;
  return { ok, ticks, sec: +(ticks * DT).toFixed(2), air, jumps, h: +(u.y - e.a[1]).toFixed(2), left: +left.toFixed(2), maxSpeed: +maxSpeed.toFixed(1) };
}

const res = edges.map(e => ({ ...e, ...walkUp(e), a: e.a.map(v => +v.toFixed(2)), b: e.b.map(v => +v.toFixed(2)) }));
// clusters: up-edges whose bottom node is within 2.5 m of the cluster's centre (one staircase, one ramp)
const G = [];
for (const r of res.sort((a, b) => a.rise - b.rise)) {
  let g = G.find(g => Math.hypot(g.c[0] - r.a[0], g.c[2] - r.a[2]) < 2.6 && Math.abs(g.c[1] - r.a[1]) < 1.6 + r.rise);
  if (!g) { g = { c: r.a, edges: [], riseMax: 0, slopeMax: 0 }; G.push(g); g.c = [r.a[0], r.a[1], r.a[2]]; }
  g.edges.push(r); g.riseMax = Math.max(g.riseMax, r.rise); g.slopeMax = Math.max(g.slopeMax, r.slope);
  g.c[1] = Math.min(g.c[1], r.a[1]);
}
const bad = G.filter(g => g.edges.some(e => !e.ok)), okAll = G.filter(g => g.edges.every(e => e.ok));
console.log(map, JSON.stringify({ edges: res.length, ok: res.filter(r => r.ok).length, clusters: G.length, clustersWithAFailure: bad.length,
  clustersAllOk: okAll.length, riseMax: Math.max(...res.map(r => r.rise)), slopeMax: Math.max(...res.map(r => r.slope)), speed: SPEED }));
for (const g of bad.sort((a, b) => b.edges.filter(e => !e.ok).length - a.edges.filter(e => e.ok).length).slice(0, 25)) {
  const f = g.edges.filter(e => !e.ok)[0];
  console.log('  FAIL', g.c.map(v => v.toFixed(2)).join(','), 'edges', g.edges.length, 'fail', g.edges.filter(e => !e.ok).length,
    'rise', f.rise, 'slope', f.slope, 'h', f.h, 'left', f.left, 'air', f.air, 'jumps', f.jumps, 'top', f.b.join(','));
}
// speed up a slope against a flat run: metres per second once moving
const per = res.filter(r => r.ok && r.ticks > 8).map(r => ({ slope: r.slope, v: (r.d / r.sec) }));
console.log('  climb speed by slope:', [0, 10, 20, 30, 40, 50].map(s => { const b = per.filter(p => p.slope >= s && p.slope < s + 10); return s + '-' + (s + 10) + 'deg ' + (b.length ? (b.reduce((x, p) => x + p.v, 0) / b.length).toFixed(2) : '-') + ' m/s (' + b.length + ')'; }).join(' | '));
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ map, speed: SPEED, edges: res, clusters: G.map(g => ({ c: g.c, riseMax: g.riseMax, slopeMax: g.slopeMax, edges: g.edges })) }, null, 1));
