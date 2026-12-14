// Apply the invisible-wall fix: add a navigation node at the spot where the leash refused the walk (see
// work/leash_spots.mjs, which lists them). Data only: navigation.json gains a few nodes and their links; the leash grid,
// the bots' A* and the minimap bounds all read that file, and nothing runs per frame.
//
// Safety for every added node (a node is data the leash will trust):
//   - the player capsule (r 0.4, 1.8 m) fits;
//   - there is floor within 0.5 m of the local floor under it, and at 8 points on a 0.35 m ring (no cliff: a node at an
//     edge would let players walk off the map);
//   - it is at least 0.55 m from every existing node;
//   - it is linked to every valid node within 1.2 m horizontally and 0.55 m vertically, both ways.
//   node work/nav_fill_spots.mjs ascent /tmp/leash2-ascent.json [--apply]
import fs from 'node:fs';
import path from 'node:path';
import {loadWorld} from '../server/src/world.js';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'ascent';
const json = args[1] || '';
const APPLY = args.includes('--apply');
const WROOT = path.join(root, process.env.VS_WORLDS || 'server/worlds');
const assets = {fetch: async r => { const u = new URL(r.url).pathname.split('/').slice(2).join('/'); return new Response(await fs.promises.readFile(path.join(WROOT, u))); }};
const W = await loadWorld(assets, map);
const spots = JSON.parse(fs.readFileSync(json, 'utf8')).spots.filter(s => s.chest === null && s.knee === null && s.nodeDist > 0.6);
const keep = [];
for (const s of spots) {
  const x = s.next[0], z = s.next[1], y = W.ground(x, z, s.at[1] + 0.4);
  if (!Number.isFinite(y) || Math.abs(y - s.at[1]) > 0.6) continue;
  if (W.blocked(x, z, 0.4, y + 0.42, 1.38) || W.blocked(x, z, 0.4, y + 0.02, 1.78)) continue;
  let ok = true;
  for (let a = 0; a < 8; a++) { const g = W.ground(x + Math.cos(a * Math.PI / 4) * 0.35, z + Math.sin(a * Math.PI / 4) * 0.35, y + 0.3);
    if (!Number.isFinite(g) || Math.abs(g - y) > 0.5) { ok = false; break; } }
  if (!ok) continue;
  if (keep.some(k => Math.hypot(k[0] - x, k[2] - z) < 0.6)) continue;
  // never duplicate an existing node (the tool is re-run every round; a second node at the same spot is noise)
  if (W.nav.nodes.some((p, i) => W.nav.valid[i] && Math.hypot(p[0] - x, p[2] - z) < 0.55 && Math.abs(p[1] - y) < 0.55)) continue;
  keep.push([x, y, z]);
}
console.log(map, 'spots', spots.length, 'safe new nodes', keep.length);
if (!APPLY || !keep.length) process.exit(0);
const navFile = path.join(root, 'models/valorant/maps', map, 'navigation.json'), nav = JSON.parse(fs.readFileSync(navFile, 'utf8'));
const base = nav.nodes.length, idx = [];
for (const [x, y, z] of keep) { nav.nodes.push([+x.toFixed(3), +y.toFixed(3), +z.toFixed(3)]); nav.valid.push(true); nav.adj.push([]); idx.push(nav.nodes.length - 1); }
const link = (i, j) => { if (!nav.adj[i].includes(j)) nav.adj[i].push(j); if (!nav.adj[j].includes(i)) nav.adj[j].push(i); };
for (let k = 0; k < idx.length; k++) { const i = idx[k], p = nav.nodes[i];
  for (let j = 0; j < nav.nodes.length; j++) { if (j === i || !nav.valid[j]) continue; if (j >= base && j < i) continue;
    const q = nav.nodes[j]; if (Math.abs(q[1] - p[1]) > 0.55) continue; if ((q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2 > 1.44) continue;
    link(i, j); }
}
// an unlinked node is its own component, so the leash ignores it: drop it instead of shipping an inert node (the spot
// stays an invisible wall and is listed as such in the plan). Removing one node only needs its links cleared.
const dead = idx.filter(i => !nav.adj[i].length);
for (const i of dead) { nav.valid[i] = false; nav.adj[i] = []; }
if (dead.length) console.log(map, 'dropped', dead.length, 'unlinkable nodes', JSON.stringify(dead.map(i => nav.nodes[i])));
nav.validation = {...nav.validation, nodes: nav.nodes.length, capsuleClear: nav.valid.filter(Boolean).length};
fs.writeFileSync(navFile, JSON.stringify(nav));
fs.writeFileSync(path.join(WROOT, map, 'navigation.json'), JSON.stringify(nav));
console.log(map, 'added', idx.length, 'nodes ->', nav.nodes.length, JSON.stringify(keep.map(p => p.map(v => +v.toFixed(2)))));
