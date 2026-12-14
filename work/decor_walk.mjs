// Job 2: do the 169 decor (rubble) spots slow, stop or step a player, compared with flat paving?
// For every spot in the ground audit's "float" class and for a control set of flat paving points, walk 1.4 s at rifle run
// speed in 8 directions with the shared motor and record: distance, speed, stuck ticks, height gained.
//   node work/decor_walk.mjs ascent [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import { loadWorld } from '../server/src/world.js';
import { loadRender } from './collision_audit.mjs';
import { groundAudit } from './ground_audit.mjs';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const SPEED = 6.75, DT = 1 / 128, WALK = 1.4;
const WROOT = path.join(root, process.env.VS_WORLDS || 'server/worlds');
const W = await loadWorld({ fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, map, new URL(r.url).pathname.replace(/^\/worlds\/[^/]+\//, '')))) }, map);

function walk(x, y, z, ux, uz) {
  const u = { x, y, z };
  let stuck = 0, air = 0;
  for (let s = 0; s < Math.round(128 * WALK); s++) {
    const b = [u.x, u.z];
    Motor.step(u, { x: ux, z: uz, speed: SPEED }, DT, W);
    if (s > 40 && Math.hypot(u.x - b[0], u.z - b[1]) < 0.0005) stuck++;
    if (u.air) air++;
  }
  const adv = (u.x - x) * ux + (u.z - z) * uz;
  return { adv: +adv.toFixed(2), climb: +(u.y - y).toFixed(2), stuck, air };
}

// the float spots from the audit, and a control: the same kind of sample where the audit found nothing
const { samples, spots } = groundAudit(W, loadRender(map));
const decor = spots.filter(s => s.kind === 'float').map(s => s.at);
const bad = new Set(spots.map(s => s.at[0].toFixed(1) + ',' + s.at[2].toFixed(1)));
const control = [];
for (let i = 0; i < samples && control.length < 200; i += 7) {
  const n = W.nav.nodes[i];
  if (!n || (W.nav.valid && !W.nav.valid[i])) continue;
  if (bad.has(n[0].toFixed(1) + ',' + n[2].toFixed(1))) continue;
  if (!Number.isFinite(W.ground(n[0], n[2], n[1] + 0.6))) continue;
  control.push([n[0], n[1], n[2]]);
}

function measure(list, label) {
  let n = 0, stops = 0, stuckSpots = 0, advSum = 0, climbSum = 0, airSum = 0, worst = [];
  for (const [x, y, z] of list) {
    let spotStuck = 0, spotAdv = 0;
    for (let k = 0; k < 8; k++) {
      const th = k * Math.PI / 4, r = walk(x, y, z, Math.sin(th), Math.cos(th));
      n++; advSum += r.adv; climbSum += r.climb; airSum += r.air;
      if (r.adv < 0.30) stops++;
      spotStuck += r.stuck; spotAdv = Math.min(k ? spotAdv : 1e9, r.adv);
    }
    if (spotStuck > 10) { stuckSpots++; worst.push({ at: [+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)], stuck: spotStuck, minAdv: +spotAdv.toFixed(2) }); }
  }
  const out = { label, spots: list.length, walks: n, stops, stuckSpots,
    avgAdv: +(advSum / n).toFixed(2), avgSpeed: +(advSum / n / WALK).toFixed(2), avgClimb: +(climbSum / n).toFixed(2), avgAirFrames: +(airSum / n).toFixed(1) };
  console.log(map, JSON.stringify(out));
  for (const w of worst.slice(0, 12)) console.log('   stuck', w.at.join(','), 'stuckTicks', w.stuck, 'minAdv', w.minAdv);
  return out;
}
const A = measure(decor, 'decor (the float spots)');
const B = measure(control, 'flat paving control');
console.log(map, JSON.stringify({ delta: { stopsPerSpot: +((A.stops / A.spots) - (B.stops / B.spots)).toFixed(3),
  speed: +(A.avgSpeed - B.avgSpeed).toFixed(2), climb: +(A.avgClimb - B.avgClimb).toFixed(2) } }));
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ map, decor: A, control: B, decorSpots: decor, controlSpots: control }, null, 1));
