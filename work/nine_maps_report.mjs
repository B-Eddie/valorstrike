// Writes work/validation/nine-maps.json: the measured state of the nine maps that got the Ascent and Bind fix, which
// work/test_nine_maps.mjs pins. Per map:
//   added           the navigation nodes the fix added (present in models/valorant/maps/<map>/navigation.json but not in
//                   the tip before the job, ab446bc), valid and linked - the ones the leash can actually use;
//   invisibleStops  the leash sweep of 14 Dec 2026: stops with open floor ahead and the nearest node over 0.6 m
//                   (work/leash_sweep.mjs, the same walk as work/leash_spots.mjs without the visible-mesh rays);
//   ground          ground audit clusters by class (work/ground_audit.mjs);
//   upEdgeFailures  up-edges with a rise of 0.45 m or less that a running player cannot walk (work/leash_sweep.mjs).
//   node work/nine_maps_report.mjs            (uses the audit JSON of the run; VS_WORLDS=<dir> measures the walks live)
// The audit JSON comes from the per-map run: /tmp/leash-<map>-after.json, /tmp/ground-<map>-after.json,
// /tmp/edges-<map>-45-after.json. With VS_WORLDS set and the worlds built, the walks are measured here instead, which is
// the same code, run again.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const MAPS = ['abyss', 'breeze', 'fracture', 'haven', 'icebox', 'lotus', 'pearl', 'split', 'sunset'];
const BASE = 'ab446bc';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));

async function live() {
  const { loadWorld } = await import('../server/src/world.js');
  const { invisibleStops, upEdges } = await import('./leash_sweep.mjs');
  const { groundAudit } = await import('./ground_audit.mjs');
  const { loadRender } = await import('./collision_audit.mjs');
  const WROOT = path.join(root, process.env.VS_WORLDS || 'server/worlds');
  const assets = {fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, ''))))};
  const out = {};
  for (const map of MAPS) {
    const W = await loadWorld(assets, map);
    const sw = invisibleStops(W), up = upEdges(W);
    let ground = {};
    try { const { spots } = groundAudit(W, loadRender(map), [[0, 0]]); for (const s of spots) ground[s.kind] = (ground[s.kind] || 0) + 1; } catch {}
    out[map] = {invisibleStops: sw.invisible, wish: sw.walks, upEdgeFailures: up.failures, upEdges: up.edges, ground};
  }
  return out;
}

const measured = process.env.VS_WORLDS || process.env.LIVE ? await live() : null;
const out = {};
for (const map of MAPS) {
  const navFile = path.join(root, 'models/valorant/maps', map, 'navigation.json');
  // the map data is fetched one map at a time and dropped after the commit, so read the committed file when it is gone
  const nav = fs.existsSync(navFile) ? read(navFile)
    : JSON.parse(execFileSync('git', ['show', 'HEAD:models/valorant/maps/' + map + '/navigation.json'], {cwd: root, maxBuffer: 1 << 28}).toString());
  const base = JSON.parse(execFileSync('git', ['show', BASE + ':models/valorant/maps/' + map + '/navigation.json'], {cwd: root, maxBuffer: 1 << 28}).toString());
  const have = new Set(base.nodes.map(p => p.join(',')));
  const added = nav.nodes.filter((p, i) => !have.has(p.join(',')) && nav.valid[i] && nav.adj[i].length).map(p => p.map(v => +v.toFixed(3)));
  let invisibleStops, upEdgeFailures, ground, source = 'audit JSON';
  const liveFile = '/tmp/live-' + map + '.json';
  if (measured) { const m = measured[map]; invisibleStops = m.invisibleStops; upEdgeFailures = m.upEdgeFailures; ground = m.ground; source = 'measured here'; }
  else {
    // the walks are measured on the built world (work/_live.mjs) when that file is there: the sweep's tie-break between
    // two equal-size components can move a sample or two, so the gate's budget has to come from the gate's own code
    if (fs.existsSync(liveFile)) { const l = read(liveFile); invisibleStops = l.invisibleStops; upEdgeFailures = l.upEdgeFailures; source = 'measured on the built world'; }
    else {
      const leash = read('/tmp/leash-' + map + '-after.json');
      invisibleStops = leash.spots.filter(s => s.nodeDist > 0.6).length;
      const eFile = ['/tmp/edges-' + map + '-45-after.json', '/tmp/edges-' + map + '-45.json'].find(f => fs.existsSync(f));
      const edges = read(eFile);
      upEdgeFailures = edges.edges.filter(e => !e.ok && e.rise <= 0.45).length;
    }
    const g = read('/tmp/ground-' + map + '-after.json');
    ground = {}; for (const s of g.spots) ground[s.kind] = (ground[s.kind] || 0) + 1;
  }
  out[map] = {added, invisibleStops, upEdgeFailures, ground, source};
  console.log(map, JSON.stringify({added: added.length, invisibleStops, upEdgeFailures, ground}));
}
const dest = path.join(root, 'work/validation/nine-maps.json');
fs.writeFileSync(dest, JSON.stringify(out, null, 1) + '\n');
console.log('wrote', dest, Object.keys(out).length, 'maps');
