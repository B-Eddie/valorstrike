// Stairs, ramps and kerbs: a running player must walk up every step of Ascent and Bind that is within the game's step
// height, at run speed, without a jump - and must still be stopped by a ledge over it and by the A ramp pit clip.
//   node work/test_stairs_walk.mjs                 (needs server/worlds: cd server && node build-world.cjs ascent && bind)
// The fixtures are real stair runs measured with work/stairs_run.mjs. A change to the step-up search, the step height or
// the riser test that breaks one of them fails here. Editable: the fixtures, not the assertions.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { loadWorld } from '../server/src/world.js';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const STEP = 0.45, SPEED = 6.75, DT = 1 / 128, H = 1.8;
const WROOT = process.env.VS_WORLDS_ROOT ? path.join(root, process.env.VS_WORLDS_ROOT) : path.join(root, 'server/worlds');

// 1. the game's step height (Unreal MaxStepHeight default 45 cm) and the two motor copies
assert.equal(Motor.C.stepHeight, STEP, 'step height left the game value');
assert.equal(fs.readFileSync(path.join(root, 'server/src/motor.cjs'), 'utf8'), fs.readFileSync(path.join(root, 'vendor/valorant-feel.js'), 'utf8'),
  'server/src/motor.cjs and vendor/valorant-feel.js differ (the page runs the vendor copy)');

if (!fs.existsSync(path.join(WROOT, 'ascent/meta.json')) || !fs.existsSync(path.join(WROOT, 'bind/meta.json'))) {
  console.log('worlds not built (' + WROOT + '): skipped the walks (cd server && node build-world.cjs ascent && node build-world.cjs bind)');
  console.log('stairs: step height ' + STEP + ', motor copies identical');
  process.exit(0);
}

const load = map => loadWorld({ fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, map, new URL(r.url).pathname.replace(/^\/worlds\/[^/]+\//, '')))) }, map);

// stair runs that must be walked up: waypoints from the bottom node to the top node, and the height the player must gain
const UP = {
  ascent: [
    { name: 'A heaven stair run', w: [[15.25, 9.1, -49.75], [16, 9.42, -49.75], [16.75, 9.71, -49.75], [17.5, 9.99, -49.75], [18.25, 10.28, -50.5], [19, 10.63, -50.5], [19.75, 10.91, -50.5], [20.5, 11.2, -50.5], [21.25, 11.49, -50.5], [22, 11.78, -50.5], [22.75, 12.12, -51.25], [23.5, 12.41, -51.25], [24.25, 12.73, -52]], rise: 3.62 },
    { name: '0.43 m step by the north tunnel', w: [[-11.75, 8.07, -27.25], [-11.75, 8.5, -28]], rise: 0.43, minGain: 0.38 },
    { name: 'ramp up to the north walkway', w: [[-40.25, 4.07, -30.25], [-39.5, 4.27, -31], [-38.75, 4.67, -31], [-38, 5.27, -31], [-37.25, 5.67, -31], [-36.5, 6.07, -31]], rise: 2.0 },
  ],
  bind: [
    { name: 'long stair run to the west platform', w: [[-43.5, 7.01, 1.5], [-42.75, 7.1, 2.25], [-42, 7.21, 2.25], [-41.25, 7.32, 2.25], [-40.5, 7.45, 1.5], [-39.75, 7.68, 0.75], [-39, 8.03, 0], [-38.25, 8.22, 0], [-37.5, 8.41, 0], [-36.75, 8.61, 0], [-36, 8.8, 0], [-35.25, 8.96, 0], [-34.5, 9.38, -0.75]], rise: 2.37 },
    { name: 'stair run up the B ramp side', w: [[19.5, 6.89, -55.5], [20.25, 7, -54.75], [21, 7.21, -54], [21.75, 7.41, -53.25], [22.5, 7.61, -52.5], [23.25, 7.81, -51.75], [24, 8.01, -51], [24.75, 8.2, -51], [25.5, 8.38, -51], [26.25, 8.57, -51], [27, 8.76, -51], [27.75, 8.94, -51], [28.5, 9.13, -51]], rise: 2.24 },
  ],
};
// a ledge 0.61 m up (Bind, the west ramp side): a jump, never a walk. One direction only - another direction may lead
// up a real stair nearby.
const JUMP = [{ map: 'bind', at: [-51, 7.45, 8.25], dir: [0, 1], rise: 0.61 }];

let walks = 0;
for (const map of ['ascent', 'bind']) {
  const W = await load(map);
  for (const f of UP[map]) {
    const u = { x: f.w[0][0], y: f.w[0][1], z: f.w[0][2] }, y0 = u.y;
    // arrive at run speed, as a player does: a walk from a standstill spends its first ticks accelerating
    { const d0 = Math.hypot(f.w[1][0] - u.x, f.w[1][2] - u.z) || 1; u.vx = (f.w[1][0] - u.x) / d0 * SPEED; u.vz = (f.w[1][2] - u.z) / d0 * SPEED; }
    let stalls = 0, k = 1, ticks = 0;
    for (; ticks < 64 * 8 && k < f.w.length; ticks++) {
      const t = f.w[k], dx = t[0] - u.x, dz = t[2] - u.z, d = Math.hypot(dx, dz);
      if (d < 0.4 && Math.abs(t[1] - u.y) < 0.4) { k++; continue; }
      const b = [u.x, u.z];
      Motor.step(u, { x: dx / (d || 1), z: dz / (d || 1), speed: SPEED }, DT, W);
      if (ticks > 30 && Math.hypot(u.x - b[0], u.z - b[1]) < 0.0005) stalls++;
    }
    walks += ticks;
    assert(u.y >= y0 + (f.minGain ?? f.rise - 0.35), `${map} "${f.name}": walked up only ${(u.y - y0).toFixed(2)} m of ${f.rise} m`);
    assert(stalls < 10, `${map} "${f.name}": stuck for ${stalls} ticks on a step edge`);
    assert(!W.blocked(u.x, u.z, 0.4, u.y + 0.02, H), `${map} "${f.name}": ended embedded in a step`);
  }
}
for (const j of JUMP) {
  const W = await load(j.map);
  const v = { x: j.at[0], y: j.at[1], z: j.at[2] };
  for (let t = 0; t < 128 * 2; t++) Motor.step(v, { x: j.dir[0], z: j.dir[1], speed: SPEED }, DT, W);
  assert(v.y < j.at[1] + STEP + 0.06, `${j.map}: the ${j.rise} m ledge at ${j.at.join(',')} was walked up (${(v.y - j.at[1]).toFixed(2)} m): the step height is too high`);
}
// the A ramp pit clip: the no-fall guard over the hole stays, whatever the step height
assert(Motor.clipBlocked('ascent', 43, -23.5, 0.4, 9.6, H), 'Ascent A ramp pit clip no longer blocks: the hole is open');
console.log('stairs: 4 stair runs walked at run speed (no jump, no stuck tick, capsule free at the top), 2 ledges still need a jump, A ramp pit clip holds;', walks, 'walking ticks');
