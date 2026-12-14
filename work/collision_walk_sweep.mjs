// Walk sweep: reproduce "there are a lot of places that look like you can jump through but it doesn't let you".
// From playable nav nodes, walk the shared motor (server/src/motor.cjs, the same code the server and the client page
// run) in 8 directions. Where it stops early, name the cause:
//   'mesh'   collision stops the capsule and the visible surface is where the capsule touches (normal),
//   'invisible' collision stops the capsule and the visible surface is further away than the contact (an invisible
//             wall / window plug / ledge you cannot see),
//   'leash'  the capsule would fit at the next stand point but the motor refused the move (movement-only boundaries:
//             the playable leash or a player clip), so nothing in the mesh explains the stop.
// The sweep also tries the same walk as a jump (Space held at the stop) to see if a jump would carry the player over.
//   node work/collision_walk_sweep.mjs ascent [--stride 8] [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import * as T from '../server/node_modules/three/build/three.module.js';
import {MeshBVH} from '../server/node_modules/three-mesh-bvh/build/index.module.js';
import {loadWorld} from '../server/src/world.js';
import {loadRender} from './collision_audit.mjs';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const STRIDE = +opt('stride', 8), WALK = 0.6, R_PLAYER = 0.38;

const assets = {fetch: async r => new Response(await fs.promises.readFile(path.join(root, 'server', new URL(r.url).pathname)))};
const W = await loadWorld(assets, map);
const R = loadRender(map);
const ray = new T.Ray(), dir = new T.Vector3();
const renderDist = (o, d, max = 4) => { ray.origin.set(o[0], o[1], o[2]); ray.direction.set(d[0], d[1], d[2]); const h = R.bvh.raycastFirst(ray, T.DoubleSide); return h && h.distance <= max ? h.distance : Infinity; };

const playable = [];
{ // largest valid component (same as the server's playable set)
  const seen = new Uint8Array(W.nav.nodes.length); const comps = [];
  for (let i = 0; i < W.nav.nodes.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length); playable.push(...comps[0]);
}

const stops = [];
let walks = 0, t0 = Date.now();
for (let ni = 0; ni < playable.length; ni += STRIDE) {
  const p = W.nav.nodes[playable[ni]];
  for (let k = 0; k < 8; k++) {
    const th = k * Math.PI / 4, ux = Math.sin(th), uz = Math.cos(th);
    const y = W.ground(p[0], p[2], p[1] + 0.6);
    if (!Number.isFinite(y) || Math.abs(y - p[1]) > 1) continue;
    const u = {x: p[0], y, z: p[2]};
    walks++;
    let steps = 0;
    for (; steps < Math.round(128 * WALK); steps++) {
      const r = Motor.step(u, {x: ux, z: uz, speed: 4}, 1 / 128, W);
      if (r && r.blocked) break;
    }
    const adv = (u.x - p[0]) * ux + (u.z - p[2]) * uz;
    if (adv >= 1.4) continue;                       // walked freely: nothing to report
    if (adv < 0.25) continue;                       // started inside/against geometry: not a walk
    // What stopped it? Push the capsule 0.45 m further in the direction of travel.
    const fx = u.x + ux * 0.45, fz = u.z + uz * 0.45;
    const free = !W.blocked(fx, fz, R_PLAYER, u.y + 0.42, 1.38);
    const gr = W.ground(fx, fz, u.y + 0.5);
    if (!free) {
      const cd = W.ray([u.x, u.y + 1.0, u.z], [ux, 0, uz], 3), rd = renderDist([u.x, u.y + 1.0, u.z], [ux, 0, uz], 3);
      const inv = !Number.isFinite(rd) || rd - cd > 0.30;
      stops.push({at: [+u.x.toFixed(2), +u.y.toFixed(2), +u.z.toFixed(2)], dir: [ux, uz], adv: +adv.toFixed(2),
        kind: inv ? 'invisible' : 'mesh', collision: Number.isFinite(cd) ? +cd.toFixed(2) : null, render: Number.isFinite(rd) ? +rd.toFixed(2) : null,
        // would a jump clear it? the capsule at the stop, one step up and forward
        jumpFree: !W.blocked(u.x + ux * 0.5, u.z + uz * 0.5, R_PLAYER, u.y + 0.75, 1.38)});
    } else if (Number.isFinite(gr) && u.y - gr <= 0.65) stops.push({at: [+u.x.toFixed(2), +u.y.toFixed(2), +u.z.toFixed(2)], dir: [ux, uz], adv: +adv.toFixed(2), kind: 'leash', collision: null, render: null, jumpFree: false});
  }
}

// cluster and name
const G = [];
for (const s of stops) { let g = G.find(g => Math.abs(g.at[1] - s.at[1]) < 1.5 && Math.hypot(g.at[0] - s.at[0], g.at[2] - s.at[2]) < 2.5);
  if (!g) { g = {at: s.at, n: 0, kinds: {}, ex: []}; G.push(g); } g.n++; g.kinds[s.kind] = (g.kinds[s.kind] || 0) + 1; if (g.ex.length < 3) g.ex.push(s); }
G.sort((a, b) => b.n - a.n);
const out = {map, walks, nodes: playable.length, stride: STRIDE, ms: Date.now() - t0, stops: stops.length,
  kinds: stops.reduce((m, s) => (m[s.kind] = (m[s.kind] || 0) + 1, m), {}), clusters: G.map(g => ({at: g.at, n: g.n, kinds: g.kinds, ex: g.ex}))};
console.log(map, JSON.stringify({walks, stops: out.stops, kinds: out.kinds, clusters: G.length, ms: out.ms}));
for (const g of G.slice(0, 40)) console.log('  ', g.at.join(','), 'n', g.n, JSON.stringify(g.kinds), g.ex[0].kind, 'c', g.ex[0].collision, 'r', g.ex[0].render, 'adv', g.ex[0].adv, 'jumpFree', g.ex[0].jumpFree);
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify(out, null, 1));
