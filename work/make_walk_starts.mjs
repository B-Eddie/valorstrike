// Write the fixed walk-start list that work/leash_sweep.mjs and work/test_nine_maps.mjs measure from.
//
// Why: the invisible-stop count walks every 4th node of the playable component. Adding navigation nodes re-samples the
// WHOLE set (the component order changes), so most walks are different walks and the count jumps even when the change is
// an improvement. On Breeze the strip fill took the same walks from 75 invisible stops to 32 and the re-sampled count from
// 75 to 81: the number moved with the sampling, not with the map.
//
// This writes the start points out as positions, in the playable component's order, every 4th node, for all 11 maps.
// Positions do not depend on node indices, so the list still means the same walks after any navigation change: the same
// 23352 walks (Breeze) are replayed before and after. A map's own nodes are not needed to use its list.
//   node work/make_walk_starts.mjs            (writes work/nav-walk-starts.json)
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const MAPS = ['ascent', 'bind', 'haven', 'split', 'lotus', 'breeze', 'sunset', 'icebox', 'pearl', 'fracture', 'abyss'];
const STRIDE = 4;

const largest = (nav) => {
  const seen = new Uint8Array(nav.nodes.length), comps = [];
  for (let i = 0; i < nav.nodes.length; i++) { if (seen[i] || !nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of nav.adj[c[k]]) if (nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length);
  return comps[0] || [];
};

const out = {what: 'fixed walk starts for work/leash_sweep.mjs: the largest valid component of each navigation.json, every 4th node, as positions',
  stride: STRIDE, maps: {}};
for (const map of MAPS) {
  const file = path.join(root, 'models/valorant/maps', map, 'navigation.json');
  if (!fs.existsSync(file)) { console.error(map + ': navigation.json missing, skipped'); continue; }
  const nav = JSON.parse(fs.readFileSync(file, 'utf8'));
  const play = largest(nav);
  const starts = [];
  for (let i = 0; i < play.length; i += STRIDE) { const p = nav.nodes[play[i]]; starts.push([+p[0].toFixed(3), +p[1].toFixed(3), +p[2].toFixed(3)]); }
  out.maps[map] = {nodes: nav.nodes.length, playable: play.length, starts};
  console.log(map, 'playable', play.length, 'starts', starts.length);
}
const json = JSON.stringify(out);
fs.writeFileSync(path.join(here, 'nav-walk-starts.json'), json + '\n');
console.log('wrote work/nav-walk-starts.json', (json.length / 1024).toFixed(0) + ' KB,', Object.keys(out.maps).length, 'maps,',
  Object.values(out.maps).reduce((a, m) => a + m.starts.length, 0), 'starts');
