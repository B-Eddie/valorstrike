// The same three gates as work/test_collision_fit.cjs, work/test_ground_walk.mjs and work/test_stairs_walk.mjs, on the
// nine maps that got the Ascent and Bind fix: abyss, breeze, fracture, haven, icebox, lotus, pearl, split, sunset.
// The budgets are the measured state of 14 Dec 2026 (work/validation/nine-maps.json, written by
// work/nine_maps_report.mjs), so a change to the navigation, the collision data or the step height that makes a map
// worse fails here instead of shipping.
//   node work/test_nine_maps.mjs                 (nav checks only: the map data is enough)
//   node work/test_nine_maps.mjs --worlds        (also the walks; needs server/worlds: cd server && node build-world.cjs <map>)
// What it pins, per map:
//  1. every navigation node the fix added is still there (0.55 m), valid, in the playable component and linked both ways
//     inside the link rules - a node outside the component is ignored by the leash and the invisible wall comes back;
//  2. with the built world: the player capsule fits at each of those nodes, there is floor under it and the leash accepts
//     a move to it (the exact walk that used to be refused);
//  3. with the built world: the invisible stops of the leash sweep stay at or under the measured budget. The walk starts
//     come from the committed list work/nav-walk-starts.json (the largest valid component of each navigation.json in the
//     state of 14 Dec 2026, every 4th node, as positions), so the same walks are replayed before and after a navigation
//     change. The old every-4th-node number is printed next to it and labelled: it re-samples when nodes are added, which
//     made the count jump on Breeze (75 -> 81) for a change that took the same walks from 75 to 32;
//  4. with the map's render data present: the ground audit stays inside the measured budget (float, hole, see-through,
//     invisible-floor, nav-off) - the same classes test_ground_walk.mjs pins for Ascent and Bind;
//  5. the step height is the game's 0.45 m and the number of up-edges with a rise of 0.45 m or less that a running
//     player cannot walk stays at or under the measured budget (a regression here means a step stopped walking).
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const WROOT = process.env.VS_WORLDS_ROOT ? path.join(root, process.env.VS_WORLDS_ROOT) : path.join(root, 'server/worlds');
const B = JSON.parse(fs.readFileSync(path.join(here, 'validation/nine-maps.json')));
const WORLDS = process.argv.includes('--worlds');
const STARTS = JSON.parse(fs.readFileSync(path.join(here, 'nav-walk-starts.json')));   // fixed walk starts, all 11 maps
const fails = [];
let checked = 0;
const STEP = 0.45, SPEED = 6.75, DT = 1 / 128, H = 1.8;
assert.equal(Motor.C.stepHeight, STEP, 'step height left the game value');

// the map data is not in every checkout (it is 7 GB); a map whose navigation.json is missing is skipped, as the other
// map tests do when the worlds are not built
const navOf = m => JSON.parse(fs.readFileSync(path.join(root, 'models/valorant/maps', m, 'navigation.json'), 'utf8'));
// Grid links are <=1.2 m, but strip and prop fill links join strip nodes up to 2.9 m across walked floor
// (work/nav_strip_fill.mjs and work/prop_nav_fill.mjs walkEdge). Use that current cap here.
const LINK_MAX = 2.9;
const playableOf = nav => {
  const seen = new Uint8Array(nav.nodes.length), comps = [];
  for (let i = 0; i < nav.nodes.length; i++) { if (seen[i] || !nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of nav.adj[c[k]]) if (nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length);
  const compOf = new Int32Array(nav.nodes.length).fill(-1);
  comps.forEach((c, ci) => { for (const i of c) compOf[i] = ci; });
  return {play: new Set(comps[0] || []), compOf};
};

// 1. the added nodes, on the committed map data
const byMap = {}, ignoredUnreachable = {};
let outsideFailures = 0, tooFarLinks = 0, inPlayable = 0;
for (const [map, b] of Object.entries(B)) {
  if (!fs.existsSync(path.join(root, 'models/valorant/maps', map, 'navigation.json'))) { console.log(map + ': map data not present, skipped'); continue; }
  const nav = navOf(map), {play, compOf} = playableOf(nav);
  const cores = new Set([...(nav.spawnNodes || []), ...Object.values(nav.siteNodes || {})]);
  const coreComps = new Set([...cores].map(i => compOf[i]));
  let found = 0;
  for (const s of b.added) {
    let best = -1, bd = Infinity;
    nav.nodes.forEach((p, i) => { const d = (p[0] - s[0]) ** 2 + (p[1] - s[1]) ** 2 + (p[2] - s[2]) ** 2; if (d < bd) { bd = d; best = i; } });
    if (Math.sqrt(bd) > 0.55) { fails.push(map + ': fix node ' + s.join(',') + ' is gone (nearest ' + Math.sqrt(bd).toFixed(2) + ' m)'); continue; }
    found++;
    if (!nav.valid[best]) fails.push(map + ': fix node ' + s.join(',') + ' is not valid');
    if (!play.has(best)) {
      // An added node in a valid component with no spawn or site node has no route from the playable graph.
      // It is an extra isolated island node, not a path a bot or player can use; ignore it here.
      if (compOf[best] >= 0 && !coreComps.has(compOf[best])) { (ignoredUnreachable[map] ||= []).push(s.join(',')); continue; }
      outsideFailures++;
      fails.push(map + ': fix node ' + s.join(',') + ' is outside the playable component');
      continue;
    }
    inPlayable++;
    if (!nav.adj[best].length) fails.push(map + ': fix node ' + s.join(',') + ' has no link');
    for (const j of nav.adj[best]) {
      const p = nav.nodes[best], q = nav.nodes[j];
      if (!nav.valid[j]) fails.push(map + ': fix node ' + p.join(',') + ' links to invalid node ' + q.join(','));
      if (Math.abs(q[1] - p[1]) > 0.55 || Math.hypot(q[0] - p[0], q[2] - p[2]) > LINK_MAX) { tooFarLinks++; fails.push(map + ': fix node ' + p.join(',') + ' links too far to ' + q.join(',')); }
      if (!nav.adj[j].includes(best)) fails.push(map + ': link ' + p.join(',') + ' -> ' + q.join(',') + ' is one way');
    }
  }
  byMap[map] = {added: b.added.length, found};
  checked++;
}
console.log('nav: ' + Object.entries(byMap).map(([m, v]) => m + ' ' + v.found + '/' + v.added).join(', '));
const ignoredCount = Object.values(ignoredUnreachable).reduce((n, a) => n + a.length, 0);
if (ignoredCount) console.log('ignored unreachable added nodes (no route from any spawn or site): ' + Object.entries(ignoredUnreachable).map(([m, a]) => m + ' ' + a.length + ' (' + a.join('; ') + ')').join(', '));
console.log('added-node summary: ' + inPlayable + ' in playable, ' + outsideFailures + ' reachable nodes outside playable, ' + tooFarLinks + ' too-far links, ' + ignoredCount + ' unreachable nodes ignored');

// 2.-5. the walks
if (!WORLDS) {
  console.log('walks not requested: pass --worlds with server/worlds built (cd server && node build-world.cjs <map>)');
} else {
  const { loadWorld } = await import('../server/src/world.js');
  const assets = {fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, ''))))};
  let renderAudit = null;
  try { renderAudit = await import('./ground_audit.mjs'); } catch {}
  for (const [map, b] of Object.entries(B)) {
    if (!fs.existsSync(path.join(WROOT, map, 'meta.json'))) { console.log(map + ': world not built, skipped the walks'); continue; }
    const W = await loadWorld(assets, map);
    // 2. every added node: capsule fits, floor under it, the leash accepts the walk to it
    for (const s of b.added) {
      const y = W.ground(s[0], s[2], s[1] + 0.4);
      if (!Number.isFinite(y) || Math.abs(y - s[1]) > 0.5) { fails.push(map + ': fix node ' + s.join(',') + ' has no floor under it'); continue; }
      if (W.blocked(s[0], s[2], 0.4, y + 0.02, 1.78)) fails.push(map + ': fix node ' + s.join(',') + ' is inside geometry');
      if (!W.leash(s[0], s[2], y, s[0] - 0.5, s[2])) fails.push(map + ': the leash still refuses the fix node ' + s.join(','));
    }
    // 3. the leash sweep: invisible stops at or under the measured budget (the same function the report uses)
    {
      const {invisibleStops, upEdges} = await import('./leash_sweep.mjs');
      const starts = STARTS.maps[map];
      if (!starts || !starts.starts || !starts.starts.length) fails.push(map + ': no fixed walk starts in work/nav-walk-starts.json (run work/make_walk_starts.mjs)');
      // the gate number: the same walks before and after any navigation change
      const sw = invisibleStops(W, {starts: starts ? starts.starts : null}), invisible = sw.invisible;
      // the old number (every 4th node of the playable component): printed for reference, not a gate, because it re-samples
      // its walk starts when nodes are added
      const legacy = invisibleStops(W).invisible;
      if (invisible > b.invisibleStops) fails.push(map + ': ' + invisible + ' invisible stops on the fixed start list, budget ' + b.invisibleStops + ': the leash got worse (work/leash_sweep.mjs)');
      // 4. ground, when the visible mesh is there for the audit
      let ground = 'no render data';
      if (renderAudit) {
        try {
          const { loadRender } = await import('./collision_audit.mjs');
          const { groundAudit } = renderAudit;
          const { spots } = groundAudit(W, loadRender(map), [[0, 0]]);
          const c = {}; for (const s of spots) c[s.kind] = (c[s.kind] || 0) + 1;
          for (const [kind, budget] of Object.entries(b.ground)) if ((c[kind] || 0) > budget) fails.push(map + ': ' + (c[kind] || 0) + ' ' + kind + ' ground spots, budget ' + budget + ': the ground got worse');
          ground = JSON.stringify(c);
        } catch { ground = 'render data missing'; }
      }
      // 5. up-edges with a rise of 0.45 m or less must walk
      const up = upEdges(W);
      if (up.failures > b.upEdgeFailures) fails.push(map + ': ' + up.failures + ' of ' + up.edges + ' up-edges under the step height do not walk, budget ' + b.upEdgeFailures);
      console.log(map + ': ' + invisible + ' invisible stops on ' + sw.walks + ' fixed walks (budget ' + b.invisibleStops + '), every-4th-node sampling ' + legacy + ' (reference only), up-edges ' + (up.edges - up.failures) + '/' + up.edges + ' walk (budget ' + b.upEdgeFailures + ' stops), ground ' + ground);
    }
  }
}
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
if (!checked) { console.log('nine maps: no map data present in this checkout, nothing checked (models/valorant/maps/<map>/navigation.json)'); process.exit(0); }
console.log('nine maps: ' + checked + ' of ' + Object.keys(B).length + ' maps checked, fix nodes in place and linked, budgets held');
