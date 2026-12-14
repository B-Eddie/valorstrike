// Collision cost before/after the map-navigation fix (work/validation/collision-plan.md): the collision mesh itself is
// unchanged, so this measures what the per-frame collision work reads - the world build, capsule (blocked) queries at
// nav nodes and ground queries - on the old navigation.json (server/worlds-before) and the new one (server/worlds).
//   node work/perf_collision.mjs ascent 300000
import fs from 'node:fs';
import path from 'node:path';
import {loadWorld} from '../server/src/world.js';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const map = process.argv[2] || 'ascent', N = +process.argv[3] || 200000;

async function run(label, wroot) {
  const assets = {fetch: async r => { const u = new URL(r.url).pathname.split('/').slice(2).join('/'); return new Response(await fs.promises.readFile(path.join(root, wroot, u))); }};
  const t0 = performance.now(); const W = await loadWorld(assets, map); const load = performance.now() - t0;
  // the same query points in both worlds: the fix only APPENDS nodes, so the first COMMON nodes are identical positions
  const all = W.nav.nodes.map((p, i) => W.nav.valid[i] ? p : null).filter(Boolean), play = all.slice(0, Math.min(all.length, 10000)); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pts = []; for (let i = 0; i < N; i++) pts.push(play[Math.floor(rnd() * play.length)]);
  let hits = 0; const t1 = performance.now();
  for (const p of pts) if (W.blocked(p[0], p[2], 0.4, p[1], 1.8)) hits++;
  const cap = performance.now() - t1;
  let g = 0; const t2 = performance.now();
  for (let i = 0; i < N; i++) { const p = pts[i]; g += W.ground(p[0], p[2], p[1] + 0.6); }
  const gr = performance.now() - t2;
  console.log(JSON.stringify({label, map, nodes: W.nav.nodes.length, loadMs: +load.toFixed(1),
    capsuleQueries: N, capsuleMs: +cap.toFixed(1), capsuleUs: +(cap * 1000 / N).toFixed(3), blockedHits: hits,
    groundQueries: N, groundMs: +gr.toFixed(1), groundUs: +(gr * 1000 / N).toFixed(3), g: +g.toFixed(0)}));
  return {load, cap, gr};
}

const before = await run('before', process.env.VS_WORLDS_BEFORE || 'server/worlds-before');
const after = await run('after', process.env.VS_WORLDS_AFTER || 'server/worlds');
console.log(JSON.stringify({map, delta: {loadMs: +(after.load - before.load).toFixed(1), capsuleMs: +(after.cap - before.cap).toFixed(1), groundMs: +(after.gr - before.gr).toFixed(1)}}));
