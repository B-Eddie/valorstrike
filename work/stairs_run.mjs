// Stair runs: walk up whole staircases (chains of short rises) and ramps at rifle run speed and measure what the player
// feels - time, speed, airborne frames, landings, height. Also a flat control run of the same length. The step height can
// be overridden (--step 0.4) to compare before and after a movement change without editing the motor.
//   node work/stairs_run.mjs ascent [--step 0.45] [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import { loadWorld } from '../server/src/world.js';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const TRACE = (opt('trace','')||'').split(',').map(Number);
const SPEED = +opt('speed', 6.75), DT = 1 / 128, STEP = +opt('step', Motor.C.stepHeight);
Motor.C.stepHeight = STEP;
const WROOT = process.env.VS_WORLDS ? path.join(root, process.env.VS_WORLDS) : path.join(root, 'server/worlds');
const W = await loadWorld({ fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, '')))) }, map);

const playable = [];
{ const seen = new Uint8Array(W.nav.nodes.length), comps = [];
  for (let i = 0; i < W.nav.nodes.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length); playable.push(...comps[0]); }
const inPlay = new Uint8Array(W.nav.nodes.length); for (const i of playable) inPlay[i] = 1;
const P = W.nav.nodes;

// chains: a bottom node that has an up-step and no step up into it, then follow the highest up-link until it stops rising
const chains = [], used = new Set();
const upLinks = i => W.nav.adj[i].filter(j => inPlay[j] && P[j][1] - P[i][1] > 0.06 && P[j][1] - P[i][1] < 0.85 &&
  Math.hypot(P[j][0] - P[i][0], P[j][2] - P[i][2]) < 2.6);
for (let i = 0; i < P.length; i++) {
  if (!inPlay[i] || used.has(i)) continue;
  const up = upLinks(i); if (!up.length) continue;
  // a bottom: no node below it links up into it
  if (W.nav.adj[i].some(j => inPlay[j] && P[i][1] - P[j][1] > 0.06 && P[i][1] - P[j][1] < 0.85 && Math.hypot(P[j][0] - P[i][0], P[j][2] - P[i][2]) < 2.6)) continue;
  const chain = [i]; let cur = i;
  for (let k = 0; k < 12; k++) { const nx = upLinks(cur).filter(j => !chain.includes(j)).sort((a, b) => P[b][1] - P[a][1])[0]; if (nx === undefined) break; chain.push(nx); cur = nx; }
  if (chain.length < 3 || P[chain.at(-1)][1] - P[i][1] < 0.25) continue;
  chain.forEach(j => used.add(j)); chains.push(chain);
}

function run(chain, speed = SPEED) {
  const u = { x: P[chain[0]][0], y: P[chain[0]][1], z: P[chain[0]][2] };
  let air = 0, landings = 0, ticks = 0, k = 1, maxAir = 0, airRun = 0, yJump = 0, prevY = u.y, stallTicks = 0;
  for (; ticks < 512 && k < chain.length; ticks++) {
    const t = P[chain[k]], dx = t[0] - u.x, dz = t[2] - u.z, d = Math.hypot(dx, dz);
    if (d < 0.5 && Math.abs(t[1] - u.y) < 0.45) { k++; continue; }
    const before = [u.x, u.z]; const r = Motor.step(u, { x: dx / (d || 1), z: dz / (d || 1), speed }, DT, W);
    if (Math.hypot(u.x - before[0], u.z - before[1]) < 0.0005) stallTicks++;
    if (u.air) { air++; airRun++; maxAir = Math.max(maxAir, airRun); } else { if (airRun > 0) landings++; airRun = 0; }
    if (u.y < prevY - 0.12) yJump = Math.max(yJump, prevY - u.y);
    prevY = u.y;
  }
  // walked up = standing on the top floor (within the step height) and near the top node: the last 0.5 m of steering is
  // not part of the climb
  const top0 = P[chain.at(-1)];
  const onTop = Math.abs(u.y - top0[1]) <= 0.35 && Math.hypot(top0[0] - u.x, top0[2] - u.z) <= 1.2;
  const top = P[chain.at(-1)], flat = chain.slice(1).reduce((a, j, k) => a + Math.hypot(P[j][0] - P[chain[k]][0], P[j][2] - P[chain[k]][2]), 0);
  return { reached: onTop, sec: +(ticks * DT).toFixed(2), rise: +(top[1] - P[chain[0]][1]).toFixed(2), path: +flat.toFixed(2),
    v: +(flat / (ticks * DT)).toFixed(2), air: air, maxAir, landings, stalls: stallTicks, dip: +yJump.toFixed(2), at: P[chain[0]].map(v => +v.toFixed(2)) };
}
const res = chains.map(c => { const r = run(c);
  if (TRACE.length === 2 && Math.abs(c[0] && P[c[0]][0] - TRACE[0]) < 0.3 && Math.abs(P[c[0]][2] - TRACE[1]) < 0.3) {
    console.log(' CHAIN', c.map(j => P[j].map(v => +v.toFixed(2)).join(',')).join(' -> '));
    const u = { x: P[c[0]][0], y: P[c[0]][1], z: P[c[0]][2] }; let k = 1;
    for (let t = 0; t < 300 && k < c.length; t++) {
      const tg = P[c[k]], dx = tg[0] - u.x, dz = tg[2] - u.z, d = Math.hypot(dx, dz);
      if (d < 0.5 && Math.abs(tg[1] - u.y) < 0.45) { k++; continue; }
      const b = [u.x, u.y, u.z]; Motor.step(u, { x: dx / (d || 1), z: dz / (d || 1), speed: SPEED }, DT, W);
      const adv = Math.hypot(u.x - b[0], u.z - b[2]), sp = Math.hypot(u.vx || 0, u.vz || 0), reached = adv > 0.001 || t < 26 || sp < 0.05;
      if (!reached) {
        const ux = dx / (d || 1), uz = dz / (d || 1), prof = [];
        for (let s2 = 0.1; s2 <= 0.8; s2 += 0.1) { const g = W.ground(u.x + ux * s2, u.z + uz * s2, u.y + 1.3); prof.push(Number.isFinite(g) ? +(g - u.y).toFixed(2) : null); }
        const top = u.y + Motor.C.stepHeight, nx = u.x + ux * 0.06, nz = u.z + uz * 0.06;
        console.log('  tick', t, 'k', k, 'y', u.y.toFixed(2), 'target y', tg[1].toFixed(2), 'd', d.toFixed(2), '| stall. rise profile', prof.join(','),
          '| support', (W.ground(nx, nz, top) - u.y).toFixed(2), '| lift free', !W.blocked(nx + Math.sign(ux) * 0.01, nz + Math.sign(uz) * 0.01, 0.4, top, 1.8),
          '| at y free', !W.blocked(nx, nz, 0.4, u.y, 1.8), '| clip', Motor.clipBlocked(map, nx, nz, 0.4, u.y, 1.8));
        break;
      }
    }
  }
  return r; });
// flat control: a straight 4-node chain with no rise
const flatRuns = [];
for (const i of playable) { const up = upLinks(i); if (up.length) continue;
  const chain = [i]; let cur = i;
  for (let k = 0; k < 4; k++) { const nx = W.nav.adj[cur].filter(j => inPlay[j] && Math.abs(P[j][1] - P[i][1]) < 0.15 && !chain.includes(j))[0]; if (nx === undefined) break; chain.push(nx); cur = nx; }
  if (chain.length === 5) { flatRuns.push(run(chain)); if (flatRuns.length > 400) break; } }
const avg = (a, f) => a.length ? +(a.reduce((x, r) => x + f(r), 0) / a.length).toFixed(2) : null;
const bad = res.filter(r => !r.reached || r.stalls > 12 || r.air > r.sec * 128 * 0.25);
console.log(map, JSON.stringify({ stepHeight: STEP, chains: res.length, walkedUp: res.filter(r => r.reached).length, bad: bad.length,
  avgSec: avg(res, r => r.sec), avgV: avg(res, r => r.v), flatV: avg(flatRuns, r => r.v), airPct: avg(res, r => 100 * r.air / Math.max(1, r.sec * 128)),
  landings: avg(res, r => r.landings), dip: avg(res, r => r.dip) }));
for (const r of bad.slice(0, 15)) console.log('  BAD', r.at.join(','), 'rise', r.rise, 'path', r.path, 'reached', r.reached, 'v', r.v, 'stalls', r.stalls, 'air', r.air, 'maxAir', r.maxAir, 'dip', r.dip);
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ map, stepHeight: STEP, chains: res, flat: flatRuns.slice(0, 40) }, null, 1));
