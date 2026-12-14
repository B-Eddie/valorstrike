// Online netcode bench: TDM on Ascent, 2 human seats + bots, 40 Hz tick.
// Reports server step cost per tick and snapshot wire size (JSON bytes, the pre-delta wire form).
// Usage: node bench-online.mjs [label]
import fs from 'node:fs/promises';
import {loadWorld} from './src/world.js';
import {createSim} from './src/modes.js';

const label = process.argv[2] || 'run';
const assets = { async fetch(r) { try { return new Response(await fs.readFile('public' + new URL(r.url).pathname)); } catch (e) { return new Response('', { status: 404 }); } } };
const W = await loadWorld(assets, 'ascent');
const sim = createSim(W, 'tdm', 'ascent');
sim.add('One', 'Jett', true, 0);
sim.add('Two', 'Sage', true, 1);
sim.start(true);

const step = [];
const sizes = [];
const tid = setInterval(() => {}, 1000); // keep the loop warm
for (let n = 0; n < 1200; n++) {
  const t = performance.now();
  sim.step(1 / 40);
  step.push(performance.now() - t);
  if (n % 10 === 0) sizes.push(Buffer.byteLength(JSON.stringify(sim.snapshot()), 'utf8'));
  for (const u of sim.units) if (u.human) u.input = { f: 1, s: (n >> 4) % 2 ? 1 : -1, j: 0, c: 0, w: 0, ads: 0, h4: 0, hg: 0, fire: n % 20 === 0 ? 1 : 0, kh: 0, alt: 0, cb: 0, u: 0, r: (n / 40) % 6.28, p: 0 };
}
clearInterval(tid);
const pct = (a, p) => { const v = [...a].sort((x, y) => x - y); return v[Math.min(v.length - 1, Math.floor(v.length * p))]; };
console.log(JSON.stringify({
  label,
  tickMs: { mean: +(step.reduce((a, b) => a + b, 0) / step.length).toFixed(3), p50: +pct(step, .5).toFixed(3), p95: +pct(step, .95).toFixed(3), max: +Math.max(...step).toFixed(3) },
  snapshotBytes: { mean: Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length), max: Math.max(...sizes), perSecondAt40Hz: Math.round(40 * sizes.reduce((a, b) => a + b, 0) / sizes.length) },
  units: sim.units.length,
}, null, 0));
