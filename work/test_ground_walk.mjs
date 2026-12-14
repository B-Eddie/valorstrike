// Ground faults: the floor you see against the floor you walk on, on Ascent and Bind. Guards the measured state so a
// change to the collision surface, the ground probe or the navigation cannot make the ground worse without a failure here.
//   node work/test_ground_walk.mjs       (needs server/worlds: cd server && node build-world.cjs ascent && node build-world.cjs bind)
// It measures with work/ground_audit.mjs itself (same code as the report, so this cannot drift from the tool) at every
// playable navigation node, and pins:
//  1. every node stands on the collision floor (within half a metre) - bots and the leash grid take their heights here;
//  2. the number of floor mismatches stays inside the budget measured on 14 Dec 2026: the visible paving crests
//     0.15-0.58 m above the flat collision floor there (section 9 of work/validation/collision-plan.md);
//  3. the one Bind spot where collision floor has nothing visible stays counted;
//  4. the A ramp pit clip still blocks: the hole stays closed.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { loadWorld } from '../server/src/world.js';
import { loadRender } from './collision_audit.mjs';
import { groundAudit } from './ground_audit.mjs';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const WROOT = process.env.VS_WORLDS_ROOT ? path.join(root, process.env.VS_WORLDS_ROOT) : path.join(root, 'server/worlds');
// measured with `node work/tmp_cnt.mjs` (groundAudit at the node points): ground may not get worse than this
const BUDGET = { ascent: { float: 154, 'invisible-floor': 0 }, bind: { float: 4, 'invisible-floor': 1 } };
const NODE_TOL = 0.5;

if (!fs.existsSync(path.join(WROOT, 'ascent/meta.json')) || !fs.existsSync(path.join(WROOT, 'bind/meta.json'))) {
  console.log('worlds not built (' + WROOT + '): skipped (cd server && node build-world.cjs ascent && node build-world.cjs bind)');
  process.exit(0);
}

for (const map of ['ascent', 'bind']) {
  const W = await loadWorld({ fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, map, new URL(r.url).pathname.replace(/^\/worlds\/[^/]+\//, '')))) }, map);
  const R = loadRender(map), { samples, spots } = groundAudit(W, R, [[0, 0]]);
  assert(samples > 5000, `${map}: only ${samples} nodes measured, the audit did not run over the map`);
  const c = {};
  for (const s of spots) c[s.kind] = (c[s.kind] || 0) + 1;
  // 1. a node must stand on the collision floor (checked here through the audit's own spot list: nav-off)
  const off = spots.filter(s => s.kind === 'nav-off');
  assert.equal(off.length, 0, `${map}: ${off.length} navigation nodes stand off the collision floor, e.g. ${off[0]?.at.join(',')} (nav ${off[0]?.nav}, floor ${off[0]?.col})`);
  // 2./3. the floor classes stay inside the measured budget
  for (const kind of ['float', 'invisible-floor']) assert((c[kind] || 0) <= BUDGET[map][kind],
    `${map}: ${c[kind] || 0} ${kind} floor spots, budget ${BUDGET[map][kind]} (node work/ground_audit.mjs): the ground got worse`);
  console.log(map, 'ground:', samples, 'nodes,', JSON.stringify(c), '(budget', JSON.stringify(BUDGET[map]) + ')');
}
// 4. the A ramp pit stays closed
assert(Motor.clipBlocked('ascent', 43, -23.5, 0.4, 9.6, 1.8), 'Ascent A ramp pit clip no longer blocks');
console.log('ground: every node on the collision floor, floor mismatches inside budget, A ramp pit clip holds');
