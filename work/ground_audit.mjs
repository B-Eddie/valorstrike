// Ground audit: the floor you see against the floor the player walks on, on Ascent and Bind.
// Eddie: "ground also has issues". The collision audit compared triangles; this compares the two FLOORS at the same spot
// - a downward ray on the visible mesh and one on the collision mesh, from just above the floor a player stands on.
// Classes:
//   see-through      the floor you see has no collision at that height: you fall through it
//   invisible-floor  collision floor with nothing visible at that height: you stand on nothing
//   sink / float     both exist but differ by more than FLOOR_TOL: the player sinks into or floats over what you see
//   hole             the navigation has floor at this height and neither mesh does
//   nav-off          the navigation node is not on the collision floor (bots and the leash sit off the ground)
// Seams that stop a walking player are found by the walk sweep in work/stairs_audit.mjs (stops on flat, open ground).
//   node work/ground_audit.mjs ascent [--json out.json] [--step 0.45]
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import { loadWorld } from '../server/src/world.js';
import { loadRender } from './collision_audit.mjs';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
if (opt('step')) Motor.C.stepHeight = +opt('step');
const WROOT = process.env.VS_WORLDS ? path.join(root, process.env.VS_WORLDS) : path.join(root, 'server/worlds');
const W = await loadWorld({ fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, '')))) }, map);
const R = loadRender(map);
const ray = new T.Ray(), V0 = new T.Vector3();
const FLOOR_TOL = 0.15, NEAR = 0.6, MOTOR_FLAT = 0.45, RENDER_FLAT = 0.2;

// faces under a point, top first, up to 4 m down; 'flat' is the dot of the face normal on up
function faces(bvh, x, z, from) {
  const out = []; let y = from;
  for (let i = 0; i < 24; i++) {
    ray.origin.set(x, y, z); ray.direction.set(0, -1, 0); ray.near = 0; ray.far = Infinity;
    const h = bvh.raycastFirst(ray, T.DoubleSide);
    if (!h) break;
    out.push({ y: h.point.y, ny: Math.abs(h.face.normal.y) });
    y = h.point.y - 0.005;
    if (from - y > 4) break;
  }
  return out;
}

// the audit itself: every playable node plus four points around it. Exported so work/test_ground_walk.mjs measures with
// the same code (a budget test that drifted from the tool would pin nothing).
export function groundAudit(W, R, OFF = [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) {
const P = W.nav.nodes;
const playable = []; { const seen = new Uint8Array(P.length), C = [];
  for (let i = 0; i < P.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    C.push(c); }
  C.sort((a, b) => b.length - a.length); playable.push(...C[0]); }

const spots = []; let samples = 0;
for (const i of playable) {
  const p = P[i];
  for (const [ox, oz] of OFF) {
    const x = p[0] + ox, z = p[2] + oz, from = p[1] + 1.2;
    const F = faces(W.bvh, x, z, from), V = faces(R.bvh, x, z, from);
    samples++;
    // the collision floor the player stands on: the first face flat enough for the motor's ground probe
    const col = F.find(f => f.ny > MOTOR_FLAT) ?? null;
    // the floor you see at that height: the highest visible floor-ish face within NEAR of it (a bumpy paving face has a
    // normal of 0.25-0.4; taking only flat faces would pick the slab underside 1 m below); if there is no collision floor,
    // the highest visible floor-ish face near the navigation node's own level
    const at = col ? col.y : p[1];
    const vis = V.find(f => f.ny > RENDER_FLAT && f.y <= at + NEAR && f.y >= at - NEAR) ?? null;
    let kind = null;
    if (col && vis) { const d = col.y - vis.y; if (d > FLOOR_TOL) kind = 'sink'; else if (d < -FLOOR_TOL) kind = 'float'; }
    else if (col) {
      // collision floor with no visible FLOOR at that height. Before calling it invisible, check there is no visible
      // geometry at all at the collision point: a flat collision top on a slanted prop (Bind's solar-panel frame at
      // 18.75, -27.75: the visible panel face there has |ny| 0.14 and sits 0.00 m from the collision) is visible
      // geometry, not an invisible floor (work/invisible_floor_probe.mjs, work/fix_invisible_floor_bind.mjs).
      V0.set(x, at, z);
      const near = R.bvh.closestPointToPoint(V0, {});
      if (near && near.distance > 0.12) kind = 'invisible-floor';
    }
    else if (vis) kind = 'see-through';
    else {
      // nothing at the standing height: is the navigation claiming floor that neither mesh has?
      const below = Math.max(...F.filter(f => f.y < p[1] - 0.2).map(f => f.y), ...V.filter(f => f.y < p[1] - 0.2).map(f => f.y), -Infinity);
      if (below === -Infinity) continue;                             // a prop, a wall, off the map
      kind = 'hole';
    }
    // only at the node itself: an offset sample at a platform edge lands beside the platform, which is no fault
    if (!kind && ox === 0 && oz === 0 && Math.abs((col?.y ?? p[1]) - p[1]) > 0.35) kind = 'nav-off';
    if (!kind) continue;
    spots.push({ at: [+x.toFixed(2), +(col?.y ?? p[1]).toFixed(2), +z.toFixed(2)], nav: +p[1].toFixed(2),
      vis: vis ? +vis.y.toFixed(2) : null, col: col ? +col.y.toFixed(2) : null,
      d: col && vis ? +(col.y - vis.y).toFixed(2) : null, kind });
  }
}
const G = [];
for (const s of spots) { let g = G.find(g => g.kind === s.kind && Math.hypot(g.at[0] - s.at[0], g.at[2] - s.at[2]) < 1.6 && Math.abs(g.at[1] - s.at[1]) < 1.5);
  if (!g) { g = { at: s.at, kind: s.kind, n: 0, dMin: s.d ?? null, dMax: s.d ?? null, ex: [] }; G.push(g); }
  g.n++; if (s.d != null) { g.dMin = Math.min(g.dMin ?? s.d, s.d); g.dMax = Math.max(g.dMax ?? s.d, s.d); }
  if (g.ex.length < 2) g.ex.push(s); }
return { samples, spots, clusters: G };
}
if (import.meta.url === `file://${process.argv[1]}`) {
const t0 = Date.now(), { samples, spots, clusters: G } = groundAudit(W, R);
const kinds = G.reduce((a, g) => (a[g.kind] = (a[g.kind] || 0) + 1, a), {});
console.log(map, JSON.stringify({ samples, faults: G.length, kinds, ms: Date.now() - t0 }));
for (const g of G.sort((a, b) => b.n - a.n).slice(0, 40))
  console.log('  ', g.kind, g.at.join(','), 'n', g.n, 'd', g.dMin, '..', g.dMax, 'nav', g.ex[0].nav, 'vis', g.ex[0].vis, 'col', g.ex[0].col);
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ map, samples, spots, clusters: G }, null, 1));
}
