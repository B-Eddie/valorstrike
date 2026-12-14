// Frame cost of the stair step-up: time the shared motor's step() on real stair chains, with the step height set to 0.40
// (before) and 0.45 (after), from the same start state, so only the step-up search differs.
//   node work/perf_stairs.mjs ascent 300
import fs from 'node:fs';
import path from 'node:path';
import { loadWorld } from '../server/src/world.js';
import Motor from '../server/src/motor.cjs';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const map = process.argv[2] || 'ascent', RUNS = +(process.argv[3] || 200);
const WROOT = process.env.VS_WORLDS ? path.join(root, process.env.VS_WORLDS) : path.join(root, 'server/worlds');
const W = await loadWorld({ fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, '')))) }, map);
const P = W.nav.nodes;
const playable = []; { const seen = new Uint8Array(P.length), C = [];
  for (let i = 0; i < P.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    C.push(c); }
  C.sort((a, b) => b.length - a.length); playable.push(...C[0]); }
const inPlay = new Uint8Array(P.length); for (const i of playable) inPlay[i] = 1;
// short stair runs: bottom node -> 2 up-nodes, so every walk spends most of its ticks on a step-up
const runs = [];
for (const i of playable) {
  const up = W.nav.adj[i].filter(j => inPlay[j] && P[j][1] - P[i][1] > 0.12 && P[j][1] - P[i][1] < 0.5);
  if (!up.length) continue;
  const a = up[0], b = W.nav.adj[a].find(j => inPlay[j] && P[j][1] - P[a][1] > 0.12 && P[j][1] - P[a][1] < 0.5);
  if (b !== undefined) runs.push([i, a, b]);
  if (runs.length >= 400) break;
}
function bench(step) {
  Motor.C.stepHeight = step;
  const t0 = process.hrtime.bigint(); let ticks = 0;
  for (let r = 0; r < RUNS; r++) for (const ch of runs) {
    const u = { x: P[ch[0]][0], y: P[ch[0]][1], z: P[ch[0]][2] }; let k = 1;
    for (let t = 0; t < 90 && k < ch.length; t++, ticks++) {
      const g = P[ch[k]], dx = g[0] - u.x, dz = g[2] - u.z, d = Math.hypot(dx, dz) || 1;
      if (d < 0.4 && Math.abs(g[1] - u.y) < 0.4) { k++; continue; }
      Motor.step(u, { x: dx / d, z: dz / d, speed: 6.75 }, 1 / 128, W);
    }
  }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  return { stepHeight: step, runs: runs.length, ticks, ms: +ms.toFixed(1), usPerTick: +(ms * 1000 / ticks).toFixed(3) };
}
Motor.C.stepHeight = 0.4; bench(0.4);                       // warm up
const before = bench(0.4), after = bench(0.45), before2 = bench(0.4), after2 = bench(0.45);
console.log(map, JSON.stringify({ runs: runs.length, RUNS, before: [before, before2].map(b => b.usPerTick), after: [after, after2].map(a => a.usPerTick) }));
