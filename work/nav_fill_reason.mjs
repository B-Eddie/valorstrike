// Why a leash spot stayed open (the "left" column of the report): run the same safety gates as work/nav_fill_spots.mjs on
// the spots of a work/leash_spots.mjs JSON, and print the reason each one was refused. Read-only.
//   node work/nav_fill_reason.mjs <map> <leash-spots.json>
import fs from 'node:fs';
import path from 'node:path';
import { loadWorld } from '../server/src/world.js';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const [map, json] = process.argv.slice(2);
const WROOT = path.join(root, process.env.VS_WORLDS || 'server/worlds');
const assets = {fetch: async r => { const u = new URL(r.url).pathname.split('/').slice(2).join('/'); return new Response(await fs.promises.readFile(path.join(WROOT, u))); }};
const W = await loadWorld(assets, map);
const spots = JSON.parse(fs.readFileSync(json, 'utf8')).spots.filter(s => s.chest === null && s.knee === null && s.nodeDist > 0.6);

const why = [], keep = [];
for (const s of spots) {
  const x = s.next[0], z = s.next[1], y0 = W.ground(x, z, s.at[1] + 0.4);
  let r = null;
  if (!Number.isFinite(y0) || Math.abs(y0 - s.at[1]) > 0.6) r = 'no floor at the stand point';
  else if (W.blocked(x, z, 0.4, y0 + 0.42, 1.38) || W.blocked(x, z, 0.4, y0 + 0.02, 1.78)) r = 'capsule blocked';
  else {
    let bad = 0;
    for (let a = 0; a < 8; a++) { const g = W.ground(x + Math.cos(a * Math.PI / 4) * 0.35, z + Math.sin(a * Math.PI / 4) * 0.35, y0 + 0.3);
      if (!Number.isFinite(g) || Math.abs(g - y0) > 0.5) bad++; }
    if (bad) r = 'drop next to it (floor ring fails at ' + bad + '/8 points): a node there lets a player walk off the map';
    else if (W.nav.nodes.some((p, i) => W.nav.valid[i] && Math.hypot(p[0] - x, p[2] - z) < 0.55 && Math.abs(p[1] - y0) < 0.55)) r = 'already within 0.55 m of a node';
  }
  if (r) why.push({at: s.at, next: s.next, r}); else keep.push(s);
}
const c = {}; for (const w of why) c[w.r] = (c[w.r] || 0) + 1;
console.log(map, JSON.stringify({spots: spots.length, refused: why.length, byReason: c, wouldKeep: keep.length}));
for (const w of why.sort((a, b) => a.r.localeCompare(b.r))) console.log('  ', w.at.join(','), '->', w.next.join(','), ':', w.r);
