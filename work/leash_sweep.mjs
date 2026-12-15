// The leash sweep and the up-edge walk as functions, so the report (work/nine_maps_report.mjs) and the gate
// (work/test_nine_maps.mjs) measure the same number with the same code.
//
// invisibleStops: walks every 4th playable node in 8 directions for 1.2 s and counts the stops where the capsule fits
// 0.5 m on, the floor continues, nothing blocks it and the nearest playable node is over 0.6 m away.
// work/leash_spots.mjs also looks at the visible mesh (chest and knee rays) and drops the stops a wall explains; this
// one needs the world only, so the gate runs without the 200 MB render data (its count is therefore a little higher).
// upEdges: every up-edge of the navigation with a rise under the game's step height, walked at run speed - a step a
// running player cannot walk is a blocked stair. Same walk as work/stairs_edges.mjs, cut at the step height.
import Motor from '../server/src/motor.cjs';

function playable(W) {
  const seen = new Uint8Array(W.nav.nodes.length), comps = [];
  for (let i = 0; i < W.nav.nodes.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length);
  return comps[0] || [];
}

// starts: a fixed list of [x, y, z] walk starts (work/nav-walk-starts.json). The same walks are then replayed before and
// after any navigation change, which the every-4th-node sampling cannot do: adding nodes re-samples the whole set. With
// no starts, the every-4th-node sampling is used (the number the gate kept before the fixed list).
export function invisibleStops(W, {stride = 4, walk = 1.2, speed = 4, starts = null} = {}) {
  const play = playable(W);
  const CELL = 1.5, grid = new Map(), CK = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
  for (const i of play) { const p = W.nav.nodes[i], k = CK(p[0], p[2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  const nearNode = (x, z, y) => { let best = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const L = grid.get(CK(x + dx * CELL, z + dz * CELL)); if (!L) continue;
      for (const p of L) if (p[1] <= y + 1 && p[1] >= y - 3.2) best = Math.min(best, Math.hypot(p[0] - x, p[2] - z)); }
    return best; };
  let invisible = 0, walks = 0, stops = 0;
  const list = starts && starts.length ? starts : play.filter((_, i) => i % stride === 0).map(i => W.nav.nodes[i]);
  for (let ni = 0; ni < list.length; ni++) {
    const p = list[ni];
    for (let k = 0; k < 8; k++) {
      const th = k * Math.PI / 4, ux = Math.sin(th), uz = Math.cos(th);
      const y = W.ground(p[0], p[2], p[1] + 0.6);
      if (!Number.isFinite(y) || Math.abs(y - p[1]) > 1) continue;
      const u = {x: p[0], y, z: p[2]}; walks++;
      for (let s = 0; s < Math.round(128 * walk); s++) Motor.step(u, {x: ux, z: uz, speed}, 1 / 128, W);
      const adv = (u.x - p[0]) * ux + (u.z - p[2]) * uz;
      if (adv < 0.30 || adv >= 1.8) continue;
      const fx = u.x + ux * 0.5, fz = u.z + uz * 0.5, gy = W.ground(fx, fz, u.y + 0.6);
      if (W.blocked(fx, fz, 0.38, u.y + 0.42, 1.38)) continue;
      if (!Number.isFinite(gy) || gy < u.y - 0.7) continue;
      stops++;
      if (nearNode(fx, fz, u.y) > 0.6) invisible++;
    }
  }
  return {invisible, walks, stops, nodes: play.length, fixed: !!(starts && starts.length)};
}

export function upEdges(W, {speed = 6.75, dt = 1 / 128, step = 0.45} = {}) {
  const play = playable(W), inPlay = new Uint8Array(W.nav.nodes.length);
  for (const i of play) inPlay[i] = 1;
  let edges = 0, failures = 0; const bad = [], done = new Set();
  for (const i of play) for (const j of W.nav.adj[i]) {
    if (!inPlay[j]) continue;
    const a = W.nav.nodes[i], q = W.nav.nodes[j], rise = q[1] - a[1];
    if (rise < 0.07 || rise > step) continue;
    const k = i < j ? i + ',' + j : j + ',' + i; if (done.has(k)) continue; done.add(k);
    edges++;
    const u = {x: a[0], y: a[1], z: a[2]};
    for (let t = 0; t < 256; t++) {
      const dx = q[0] - u.x, dz = q[2] - u.z, d = Math.hypot(dx, dz);
      if (d < 0.28 && u.y > q[1] - 0.35) break;
      Motor.step(u, {x: dx / (d || 1), z: dz / (d || 1), speed}, dt, W);
    }
    if (!(Math.hypot(q[0] - u.x, q[2] - u.z) < 0.7 && u.y > q[1] - 0.3)) { failures++; if (bad.length < 40) bad.push({a: a.slice(), b: q.slice(), rise: +rise.toFixed(2)}); }
  }
  return {edges, failures, bad};
}
