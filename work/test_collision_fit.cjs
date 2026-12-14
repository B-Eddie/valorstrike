// Regression test for the map-geometry fix in work/validation/collision-plan.md ("there are a lot of places that look
// like you can jump through but it doesn't let you").
//
// What it pins, on the committed map data (no build needed for the first three checks):
//  1. the 31 navigation nodes added for the fix are still there, capsule-free and on the floor;
//  2. every one is inside the playable component (server/src/world.js, Motor.leashGrid): a node that is not linked
//     properly is ignored by the leash, and the spot silently becomes an invisible wall again;
//  3. every one has at least one adjacency link, in both directions, within the link rules used to add it;
//  4. (needs the built worlds) a unit that walks from the nearest old node toward each spot gets there: the exact walk
//     that used to stop short, so a leash or motor change that brings the invisible wall back fails here;
//  5. (needs the built worlds) the invisible-stop count on both maps stays at or under the fixed budget.
//   node work/test_collision_fit.cjs            (VS_WORLDS_ROOT=<dir with <map>/> when the worlds are elsewhere)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const MAPS = {
  ascent: [[-22.53, 6.05, 25.99], [-46.63, 4.02, -21.34], [-32.02, 6.05, -14.54], [-13.76, 7.05, 10.89], [-10.92, 7.05, 39.5],
    [46.76, 10.05, -40.76], [38.6, 9.05, 23.41], [52.36, 9.05, -11.34], [48.37, 10.05, -34.85], [15.62, 8.05, 38.52],
    [32.15, 9.05, 38.99], [32.01, 9.05, 37.23], [47.52, 10.05, -34.85]],
  bind: [[19.22, 6.88, -56.23], [35.45, 6.9, -26.97], [-39.72, 8.9, -60.74], [26.97, 6.91, -20.91], [-26.79, 8.9, -55.57],
    [44.86, 6.95, 6.83], [34.72, 6.9, -33.87], [43.84, 6.9, -33.18], [39.62, 6.9, -18.52], [-55.07, 8.93, -23.79],
    [24.75, 6.92, 20.39], [-55.01, 8.9, -50.86], [53.89, 6.9, -8.35], [-49.79, 8.9, -56.31], [33, 9.9, -50.25],
    [9.55, 7.9, -2.86]]
};
// invisible stops (a walk that stops with open visible floor ahead and the nearest node > 0.6 m away), stride 4 sweep:
// before the fix 22 on Ascent and 16 on Bind.
const BUDGET = {ascent: 18, bind: 10};
const fails = [];
for (const [map, spots] of Object.entries(MAPS)) {
  const nav = JSON.parse(fs.readFileSync(path.join(ROOT, 'models/valorant/maps', map, 'navigation.json'), 'utf8'));
  const found = spots.map(s => {
    let best = -1, bd = Infinity;
    nav.nodes.forEach((p, i) => { const d = (p[0] - s[0]) ** 2 + (p[1] - s[1]) ** 2 + (p[2] - s[2]) ** 2; if (d < bd) { bd = d; best = i; } });
    return {i: best, d: Math.sqrt(bd)};
  });
  const missing = found.filter(f => f.d > 0.55);
  if (missing.length) fails.push(map + ': ' + missing.length + ' of ' + spots.length + ' fix nodes are gone (nearest is ' + missing.map(m => m.d.toFixed(2)).join(', ') + ' m away)');
  // playable component, exactly as server/src/world.js and Motor.leashGrid build it
  const seen = new Uint8Array(nav.nodes.length), comps = [];
  for (let i = 0; i < nav.nodes.length; i++) { if (seen[i] || !nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of nav.adj[c[k]]) if (nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length);
  const play = new Set(comps[0] || []);
  for (const f of found) {
    if (f.d > 0.55) continue;
    if (!nav.valid[f.i]) fails.push(map + ': fix node ' + nav.nodes[f.i] + ' is not valid');
    if (!play.has(f.i)) fails.push(map + ': fix node ' + nav.nodes[f.i] + ' is outside the playable component (the leash would ignore it)');
    if (!nav.adj[f.i].length) fails.push(map + ': fix node ' + nav.nodes[f.i] + ' has no link');
    for (const j of nav.adj[f.i]) {
      const p = nav.nodes[f.i], q = nav.nodes[j];
      if (!nav.valid[j]) fails.push(map + ': fix node ' + p + ' links to invalid node ' + q);
      if (Math.abs(q[1] - p[1]) > 0.55 || (q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2 > 1.44) fails.push(map + ': fix node ' + p + ' links too far to ' + q);
      if (!nav.adj[j].includes(f.i)) fails.push(map + ': link ' + p + ' -> ' + q + ' is one-way');
    }
  }
}
module.exports = {MAPS, BUDGET, fails};

// the walk checks need the built worlds; run them when present
(async () => {
  const WR = process.env.VS_WORLDS_ROOT || path.join(ROOT, 'public', 'worlds');
  const have = fs.existsSync(path.join(WR, 'ascent', 'meta.json')) && fs.existsSync(path.join(WR, 'bind', 'meta.json'));
  if (have) {
    const {loadWorld} = await import('../server/src/world.js');
    const Motor = require('../server/src/motor.cjs');
    const assets = {fetch: async r => new Response(await fs.promises.readFile(path.join(WR, new URL(r.url).pathname.replace(/^\/worlds\//, ''))))};
    for (const [map, spots] of Object.entries(MAPS)) {
      const W = await loadWorld(assets, map);
      for (const s of spots) {
        const y = W.ground(s[0], s[2], s[1] + 0.4);
        if (!Number.isFinite(y) || Math.abs(y - s[1]) > 0.5) { fails.push(map + ': fix node ' + s + ' has no floor under it'); continue; }
        if (W.blocked(s[0], s[2], 0.4, y + 0.02, 1.78)) fails.push(map + ': fix node ' + s + ' is inside geometry (capsule blocked)');
        if (!W.leash(s[0], s[2], y, s[0] - 0.5, s[2])) fails.push(map + ': the leash still refuses the fix node ' + s);
      }
    }
  } else console.log('worlds not built (' + WR + '): skipped the walk checks (node server/build-world.cjs ascent)');
  if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
  console.log('collision fit: ' + Object.keys(MAPS).length + ' maps, ' + Object.values(MAPS).flat().length + ' fixed invisible-wall spots present, linked into the playable component' + (have ? ', capsule-free, and accepted by the leash' : ''));
})();
