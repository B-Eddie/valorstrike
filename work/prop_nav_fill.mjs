// Prop barrier fill (data only): adds navigation nodes beside props where the playable leash (Motor.leashOk)
// refuses a floor point within 2.6 m of the prop that a player can walk to from the playable nav (clear line).
// The reported ring (0.45..1.35 m from the prop box) must be fully covered so a player can walk right up to the
// prop and along it. Every new node passes the checks of work/nav_strip_fill.mjs: capsule r 0.4, real collision
// floor equal to the visible floor, floor ring on 0.35 m (no cliff), and a motor walk test on every new link
// (both ways). A node that cannot join the biggest valid component is dropped.
//   node work/prop_nav_fill.mjs <map> [--apply] [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import {loadWorld} from '../server/src/world.js';
import {loadRender} from '../server/tools/map-render.mjs';
import Motor from '../server/src/motor.cjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const args = process.argv.slice(2), map = args.find(a => !a.startsWith('--')) || 'breeze';
const APPLY = args.includes('--apply'), outFile = (() => { const i = args.indexOf('--json'); return i >= 0 ? args[i + 1] : null; })();
const WROOT = path.join(root, 'server/worlds');
const assets = {fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, new URL(r.url).pathname.replace(/^\/worlds\//, ''))))};
const W = await loadWorld(assets, map);
const R = loadRender(map);
const allProps = JSON.parse(fs.readFileSync(path.join(root, 'props_' + map + '.json'), 'utf8'));
const props = allProps.filter(p => { const w = p.max[0] - p.min[0], h = p.max[2] - p.min[2];
  return p.max[1] - p.min[1] >= 0.15 && w >= 0.1 && h >= 0.1 && w <= 25 && h <= 25; });
const navFile = path.join(root, 'models/valorant/maps', map, 'navigation.json');
const nav = JSON.parse(fs.readFileSync(navFile, 'utf8'));
const ray = new T.Ray();
const BAND = 2.6, RING = 1.35;

const floorAt = (x, z, y) => { let yy = y + 1.2;
  for (let i = 0; i < 24; i++) {
    ray.origin.set(x, yy, z); ray.direction.set(0, -1, 0); ray.near = 0; ray.far = Infinity;
    const h = W.bvh.raycastFirst(ray, T.DoubleSide);
    if (!h) return NaN;
    if (Math.abs(h.face.normal.y) > 0.45) return h.point.y;
    yy = h.point.y - 0.005;
    if (y + 1.2 - yy > 4) return NaN;
  }
  return NaN; };
const FOLIAGE = /Plant_|PlantPotted|Tree_|Grass_|BeachCabbage|MorningGlory|Agave|Palm|Banana|Flower|Leaf|Leaves|Bush|Fern|Ivy|Vine/i;
const visFloorAt = (x, z, y) => { let yy = y + 0.45;   // start just above the feet: a low canopy, leaf or roof above the head is not the floor
  for (let i = 0; i < 24; i++) {
    ray.origin.set(x, yy, z); ray.direction.set(0, -1, 0); ray.near = 0; ray.far = Infinity;
    const h = R.bvh.raycastFirst(ray, T.DoubleSide);
    if (!h) return NaN;
    const mat = R.prims[R.triMat[h.faceIndex]]?.name || '';
    if (Math.abs(h.face.normal.y) > 0.2 && !FOLIAGE.test(mat)) return h.point.y;
    yy = h.point.y - 0.005;
    if (y + 0.45 - yy > 3) return NaN;
  }
  return NaN; };
const compsOf = (n) => { const seen = new Uint8Array(n.nodes.length), comps = [];
  for (let i = 0; i < n.nodes.length; i++) { if (seen[i] || !n.valid[i]) continue; const c = [i]; seen[i] = 1;
    for (let k = 0; k < c.length; k++) for (const j of n.adj[c[k]]) if (n.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length); return comps; };
// floor between a and b is continuous and a 0.3 m probe clears it
const clearLine = (a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz);
  if (d < 1e-6) return true;
  const lo = Math.min(a[1], b[1]);
  for (let t = 0.2; t < d - 1e-6; t += 0.2) {
    const x = a[0] + dx * t / d, z = a[2] + dz * t / d, g = floorAt(x, z, lo + 0.6);
    if (!Number.isFinite(g) || Math.abs(g - lo) > 0.5) return false;
    if (W.blocked(x, z, 0.3, lo + 0.42, 1.38)) return false;
  }
  return true; };
const walkEdge = (p, q) => {
  if (Math.abs(q[1] - p[1]) > 0.55) return false;
  const dx = q[0] - p[0], dz = q[2] - p[2], d = Math.hypot(dx, dz);
  if (d < 1e-6 || d > 2.9) return false;
  const lo = Math.min(p[1], q[1]);
  for (let t = 0.25; t < d - 1e-6; t += 0.25) {
    const x = p[0] + dx * t / d, z = p[2] + dz * t / d, g = floorAt(x, z, lo + 0.6);
    if (!Number.isFinite(g) || Math.abs(g - lo) > 0.55) return false;
    if (W.blocked(x, z, 0.3, lo + 0.42, 1.38)) return false;
  }
  const from = q[1] < p[1] ? q : p, to = q[1] < p[1] ? p : q;
  const u = {x: from[0], y: from[1], z: from[2]};
  for (let t = 0; t < 256; t++) {
    const ex = to[0] - u.x, ez = to[2] - u.z, ed = Math.hypot(ex, ez);
    if (ed < 0.3 && u.y > to[1] - 0.35) return true;
    Motor.step(u, {x: ed > 0 ? ex / ed : 0, z: ed > 0 ? ez / ed : 0, speed: 6.75}, 1 / 128, {...W, leash: () => true});
  }
  return Math.hypot(to[0] - u.x, to[2] - u.z) < 0.7 && u.y > to[1] - 0.3; };

// floor points 0.45..BAND m around a prop box (perimeter bands, 0.25 m step), with distance to the box
const ringPoints = (prop) => { const [x0, y0, z0] = prop.min, [x1, y1, z1] = prop.max, out = [];
  const offs = []; for (let o = 0.45; o <= BAND + 1e-9; o += 0.25) offs.push(+o.toFixed(2));
  for (let x = x0 - BAND; x <= x1 + BAND + 1e-9; x += 0.25) for (const o of offs) for (const z of [z0 - o, z1 + o]) {
    const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1), d = Math.hypot(dx, dz);
    if (d >= 0.44 && d <= BAND + 1e-6) out.push([x, z, d]);
  }
  for (let z = z0 - 0.45; z <= z1 + 0.45 + 1e-9; z += 0.25) for (const o of offs) for (const x of [x0 - o, x1 + o]) {
    const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1), d = Math.hypot(dx, dz);
    if (d >= 0.44 && d <= BAND + 1e-6) out.push([x, z, d]);
  }
  return out; };

const BASE = compsOf(nav)[0]?.length || 0;
const log = [];
let newTotal = 0;
for (let iter = 0; iter < 8; iter++) {
  const comps = compsOf(nav), big = new Set(comps[0] || []);
  const cells = Motor.leashGrid(nav.nodes, nav.valid, nav.adj, nav.jumpLinks);
  const leash = (x, z, y) => Motor.leashOk(cells, x, z, y, W.ground);
  const PG = 4, pg = new Map(), pk = (x, z) => Math.floor(x / PG) + ',' + Math.floor(z / PG);
  const validIdx = [], LG = 3, lg = new Map(), lkey = (x, z) => Math.floor(x / LG) + ',' + Math.floor(z / LG);
  for (let i = 0; i < nav.nodes.length; i++) { if (!nav.valid[i]) continue; validIdx.push(i); if (!big.has(i)) continue;
    const p = nav.nodes[i], k = pk(p[0], p[2]); if (!pg.has(k)) pg.set(k, []); pg.get(k).push(p);
    const lk = lkey(p[0], p[2]); if (!lg.has(lk)) lg.set(lk, []); lg.get(lk).push([p, i]); }
  // measure the band around every prop; refused = reachable floor point that the leash does not cover
  let propsTested = 0, freeRing = 0, refusedRing = 0, badProps = 0, refusedAll = 0, unreach = 0, freeOuter = 0;
  const refused = [], refusedPropMap = new Map();
  for (const prop of props) {
    const [x0, y0, z0] = prop.min, floor = y0;
    let freePts = 0, failPts = 0;
    for (const [x, z, d] of ringPoints(prop)) {
      const g = floorAt(x, z, floor + 0.55);
      if (!Number.isFinite(g) || Math.abs(g - floor) > 0.28) continue;
      if (W.blocked(x, z, 0.4, g + 0.02, 1.78)) continue;
      const isRing = d <= RING + 1e-6;
      if (isRing) freePts++; else freeOuter++;
      if (leash(x, z, g)) continue;
      // reachable when a playable node on the same level has a clear floor line to the point
      const cx = Math.floor(x / PG), cz = Math.floor(z / PG), cands = [];
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
        const L = pg.get((cx + a) + ',' + (cz + b)); if (!L) continue;
        for (const p of L) { const d2 = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d2 <= 20.25 && Math.abs(p[1] - g) <= 0.65) cands.push([d2, p]); }
      }
      cands.sort((A, B) => A[0] - B[0]);
      let reach = false;
      for (let c = 0; c < Math.min(cands.length, 10); c++) if (clearLine(cands[c][1], [x, g, z])) { reach = true; break; }
      if (!reach) { unreach++; continue; }
      refused.push({x, z, g, d, prop});
      if (isRing) { failPts++; refusedRing++; } else refusedAll++;
    }
    if (freePts > 0) { propsTested++; freeRing += freePts; if (failPts > 0) { badProps++; if (iter === 0) refusedPropMap.set(prop.mat + prop.min.join(',') + prop.max.join(','), {mat: prop.mat, min: prop.min, max: prop.max, failPts}); } }
  }
  const refusedProps = [...refusedPropMap.values()];
  // place nodes to cover the refused points (greedy: a node covers every point within 1.5 m on the same level)
  const LINK = 1.2;   // nav link rule: <= 1.2 m horizontal, <= 0.55 m up/down (work/test_nine_maps.mjs)
  const kept = [], keptGrid = new Map(), KS = 1, kkey = (x, z) => Math.floor(x / KS) + ',' + Math.floor(z / KS);
  const tooNear = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = keptGrid.get(kkey(x + a * KS, z + b * KS)); if (!L) continue;
    for (const p of L) if ((p[0] - x) ** 2 + (p[2] - z) ** 2 < 0.62 * 0.62) return true; } return false; };
  const coveredByKept = (rp) => kept.some(p => Math.hypot(p[0] - rp.x, p[2] - rp.z) <= 1.5 && Math.abs(p[1] - rp.g) <= 1);
  const NEW = [], keptLinks = [], rej = {floor: 0, blk: 0, cliff: 0, vis: 0, near: 0, link: 0};
  // a narrow ledge (floor strip < 0.7 m) passes when an existing playable node on the same floor is reachable at walking height
  const ledgeOk = (x, y, z) => { const cx = Math.floor(x / PG), cz = Math.floor(z / PG), Q = [x, y, z];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = pg.get((cx + a) + ',' + (cz + b)); if (!L) continue;
      for (const p of L) if (Math.abs(p[1] - y) <= 0.12 && (p[0] - x) ** 2 + (p[2] - z) ** 2 <= 2.5 * 2.5 && walkEdge(Q, p) && walkEdge(p, Q)) return true; }
    return false; };
  let noSpot = 0;
  const done = new Set();
  for (const rp of refused) {
    const key = Math.round(rp.x * 20) + ',' + Math.round(rp.z * 20);
    if (done.has(key)) continue; done.add(key);
    if (leash(rp.x, rp.z, rp.g) || coveredByKept(rp)) continue;
    const p = rp.prop, [x0, , z0] = p.min, [x1, , z1] = p.max;
    const bx = Math.min(x1, Math.max(x0, rp.x)), bz = Math.min(z1, Math.max(z0, rp.z));
    let ux = rp.x - bx, uz = rp.z - bz, ul = Math.hypot(ux, uz);
    if (ul < 1e-6) { ux = rp.x - (x0 + x1) / 2; uz = rp.z - (z0 + z1) / 2; ul = Math.hypot(ux, uz) || 1; }
    ux /= ul; uz /= ul;
    const offs = [[0, 0], [0, 0.16], [0, -0.16], [0, 0.3], [0, -0.3], [0.08, 0], [0.08, 0.2], [0.08, -0.2],
      [0.16, 0], [0.16, 0.12], [0.16, -0.12], [0.24, 0], [0.3, 0.15], [0.3, -0.15], [0.34, 0], [0.44, 0], [0.55, 0]];
    // preferred spots first (along the outward normal), then a nearby floor search around the refused point
    const cands = offs.map(([t, s]) => [rp.x + ux * t - uz * s, rp.z + uz * t + ux * s]);
    for (const rad of [0.15, 0.3, 0.45, 0.6, 0.8, 1.0, 1.2]) for (let a = 0; a < 16; a++) {
      const th = a * Math.PI / 8; cands.push([rp.x + Math.cos(th) * rad, rp.z + Math.sin(th) * rad]);
    }
    let placed = false; const dbg = process.env.DEBUG_SPOT ? [] : null;
    for (const [x, z] of cands) {
      if (tooNear(x, z)) { rej.near++; if (dbg) dbg.push('near'); continue; }
      const y = floorAt(x, z, rp.g);
      if (!Number.isFinite(y) || Math.abs(y - rp.g) > 0.16) { rej.floor++; if (dbg) dbg.push('floor ' + y); continue; }
      if (W.blocked(x, z, 0.4, y + 0.02, 1.78)) { rej.blk++; if (dbg) dbg.push('blk'); continue; }
      // only a drop into the void or off a ledge is a cliff; a raised neighbour is a prop or wall the capsule is blocked by
      let cliff = false, cwhy = '';
      for (let a = 0; a < 8; a++) { const g2 = floorAt(x + Math.cos(a * Math.PI / 4) * 0.35, z + Math.sin(a * Math.PI / 4) * 0.35, y);
        if (!Number.isFinite(g2) || g2 < y - 0.5) { cliff = true; cwhy = 'cliff ' + g2 + ' a' + a; break; } }
      if (cliff && !ledgeOk(x, y, z)) { rej.cliff++; if (dbg) dbg.push(cwhy); continue; }
      const vf = visFloorAt(x, z, y);
      if (!Number.isFinite(vf) || Math.abs(vf - y) > 0.15) { rej.vis++; if (dbg) dbg.push('vis ' + vf); continue; }
      // must link to a node of the biggest component with the shared motor walk test (both ways)
      const tg = [], cx0 = Math.floor(x / LG), cz0 = Math.floor(z / LG), Q = [x, y, z];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = lg.get((cx0 + a) + ',' + (cz0 + b)); if (!L) continue;
        for (const [p, j] of L) { const d2 = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d2 > 5.5 * 5.5 || Math.abs(p[1] - y) > 0.55) continue;
          if (walkEdge(Q, p) && walkEdge(p, Q)) tg.push(j); } }
      if (!tg.length) { rej.link++; if (dbg) dbg.push('link'); continue; }
      kept.push(Q); keptLinks.push(tg);
      const k = kkey(x, z); if (!keptGrid.has(k)) keptGrid.set(k, []); keptGrid.get(k).push(kept[kept.length - 1]);
      placed = true; break;
    }
    if (!placed) { noSpot++; if (dbg && noSpot <= 8) console.log('  noSpot', rp.prop.mat, JSON.stringify(rp.prop.min), JSON.stringify(rp.prop.max), 'pt', rp.x.toFixed(2), rp.g.toFixed(2), rp.z.toFixed(2), 'd', rp.d.toFixed(2), dbg.join(' | ')); }
  }
  let links = 0; const link = (i, j) => { if (i === j) return; if (!nav.adj[i].includes(j)) { nav.adj[i].push(j); links++; } if (!nav.adj[j].includes(i)) nav.adj[j].push(i); };
  const short = (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2]) <= LINK + 1e-6 && Math.abs(p[1] - q[1]) <= 0.55;
  const chainNodeOk = (x, z, y) => { if (tooNear(x, z)) return false; const fy = floorAt(x, z, y + 0.25);
    if (!Number.isFinite(fy) || Math.abs(fy - y) > 0.3) return false; if (W.blocked(x, z, 0.4, fy + 0.02, 1.78)) return false;
    let cliff = false; for (let a = 0; a < 8; a++) { const g2 = floorAt(x + Math.cos(a * Math.PI / 4) * 0.35, z + Math.sin(a * Math.PI / 4) * 0.35, fy); if (!Number.isFinite(g2) || g2 < fy - 0.5) { cliff = true; break; } }
    if (cliff && !ledgeOk(x, fy, z)) return false;
    const vf = visFloorAt(x, z, fy); return Number.isFinite(vf) && Math.abs(vf - fy) <= 0.15; };
  const addNode = (x, y, z) => { nav.nodes.push([+x.toFixed(3), +y.toFixed(3), +z.toFixed(3)]); nav.valid.push(true); nav.adj.push([]); const i = nav.nodes.length - 1; NEW.push(i); return i; };
  let unchained = 0, longLinks = 0;
  // build a chain of <=1.1 m links to a target; try straight first, then a parallel detour around a prop corner
  const buildChain = (Q, t) => { const [x, y, z] = Q, pT = t.p, bd = Math.hypot(pT[0] - x, pT[2] - z);
    if (bd < 1e-6) return null;
    const nseg = Math.max(1, Math.ceil(bd / 1.1)), px = -(z - pT[2]) / bd, pz = (x - pT[0]) / bd;
    for (const off of [0, 0.2, -0.2, 0.35, -0.35, 0.55, -0.55, 0.8, -0.8]) {
      const mids = []; let prevP = pT, ok = true, why = '';
      for (let k = 1; k < nseg; k++) { const f = k / nseg;
        const xk = pT[0] + (x - pT[0]) * f + px * off, zk = pT[2] + (z - pT[2]) * f + pz * off, yk = pT[1] + (y - pT[1]) * f;
        const fy = floorAt(xk, zk, yk + 0.25);
        if (!Number.isFinite(fy) || Math.abs(fy - yk) > 0.45 || !chainNodeOk(xk, zk, fy)) { ok = false; why = 'nodeok ' + xk.toFixed(2) + ',' + zk.toFixed(2) + ' floor ' + fy + ' near ' + tooNear(xk, zk) + ' blk ' + W.blocked(xk, zk, 0.4, fy + 0.02, 1.78) + ' vis ' + visFloorAt(xk, zk, fy) + ' fy-yk ' + (fy - yk); break; }
        const P = [+xk.toFixed(3), +fy.toFixed(3), +zk.toFixed(3)];
        if (!short(prevP, P) || !walkEdge(prevP, P) || !walkEdge(P, prevP)) { ok = false; why = 'edge'; break; }
        mids.push(P); prevP = P; }
      if (ok && (!short(prevP, Q) || !walkEdge(prevP, Q) || !walkEdge(Q, prevP))) { ok = false; why = 'edgeQ'; }
      if (ok) return {t, mids};
      if (process.env.DEBUG_CHAIN) console.log('    chain off', off, why);
    }
    // straight detours blocked (rock, corner, prop): follow the real motor path and place waypoints on it
    const trail = (() => { let u = {x: Q[0], y: Q[1], z: Q[2]}; const pts = [[Q[0], Q[1], Q[2]]], wl = {...W, leash: () => true};
      for (let s = 0; s < 512; s++) { const ex = pT[0] - u.x, ez = pT[2] - u.z, ed = Math.hypot(ex, ez);
        if (ed < 0.25 && Math.abs(pT[1] - u.y) < 0.35) break;
        Motor.step(u, {x: ed > 0 ? ex / ed : 0, z: ed > 0 ? ez / ed : 0, speed: 6.75}, 1 / 128, wl);
        const last = pts[pts.length - 1]; if (Math.hypot(u.x - last[0], u.z - last[2]) >= 0.12) pts.push([u.x, u.y, u.z]); }
      pts.push([pT[0], pT[1], pT[2]]); return pts; })();
    if (trail.length > 2) { let prev = Q, idx = 0; const mids = []; let good = true;
      while (Math.hypot(pT[0] - prev[0], pT[2] - prev[2]) > 1.18) {
        let pick = -1;
        for (let k = Math.min(trail.length - 2, idx + 14); k > idx; k--) { const P = trail[k]; const dd = Math.hypot(P[0] - prev[0], P[2] - prev[2]); if (dd > 1.18 || dd < 0.4) continue;
          if (!chainNodeOk(P[0], P[2], P[1])) continue; const R = [+P[0].toFixed(3), +P[1].toFixed(3), +P[2].toFixed(3)];
          if (short(prev, R) && walkEdge(prev, R) && walkEdge(R, prev)) { pick = k; mids.push(R); prev = R; break; } }
        if (pick < 0) { good = false; break; } idx = pick; }
      if (good && short(prev, pT) && walkEdge(prev, pT) && walkEdge(pT, prev)) return {t, mids};
      if (process.env.DEBUG_CHAIN) console.log('    trail fail len', trail.length, 'mids', mids.length, 'good', good, JSON.stringify(trail.map(p => p.map(v => +v.toFixed(2)))));
    }
    return null; };
  for (let q = 0; q < kept.length; q++) { const Q = kept[q];
    const tgAll = keptLinks[q].filter(j => nav.valid[j]).map(j => ({j, p: nav.nodes[j]}));
    const direct = tgAll.filter(t => short(t.p, Q));
    if (direct.length) { const i = addNode(Q[0], Q[1], Q[2]); for (const t of direct) link(i, t.j); continue; }
    tgAll.sort((a, b) => Math.hypot(a.p[0] - Q[0], a.p[2] - Q[2]) - Math.hypot(b.p[0] - Q[0], b.p[2] - Q[2]));
    let chosen = null; for (const t of tgAll.slice(0, 6)) { chosen = buildChain(Q, t); if (chosen) break; }
    if (!chosen && tgAll.length) { const t = tgAll[0], d = Math.hypot(t.p[0] - Q[0], t.p[2] - Q[2]);
      if (d <= 2.5 && walkEdge(Q, t.p) && walkEdge(t.p, Q)) { chosen = {t, mids: []}; longLinks++; } }
    if (!chosen) { unchained++; if (process.env.DEBUG_CHAIN) console.log('  chain fail', Q.map(v => +v.toFixed(2)), 'targets', tgAll.length, tgAll[0]?.p.map(v => +v.toFixed(2))); continue; }
    const i = addNode(Q[0], Q[1], Q[2]); let prevI = chosen.t.j;
    for (const [mx, my, mz] of chosen.mids) { const mi = addNode(mx, my, mz); link(mi, prevI); prevI = mi; }
    link(i, prevI); }
  if (unchained) console.log('  chain refused', unchained);
  // also link new nodes to each other (within the 1.2 m link rule, motor walk test both ways)
  for (let a = 0; a < NEW.length; a++) for (let b = a + 1; b < NEW.length; b++) { const i = NEW[a], j = NEW[b], p = nav.nodes[i], q = nav.nodes[j];
    const d2 = (q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2; if (d2 > LINK * LINK || Math.abs(q[1] - p[1]) > 0.55) continue;
    if (walkEdge(p, q) && walkEdge(q, p)) link(i, j); }
  for (let i = 0; i < nav.nodes.length; i++) nav.adj[i] = nav.adj[i].filter(j => nav.valid[j] && j !== i);
  const comps2 = compsOf(nav), big2 = new Set(comps2[0] || []);
  let dropped = 0;
  for (const i of NEW) if (!big2.has(i) || !nav.adj[i].length) { nav.valid[i] = false; nav.adj[i] = []; dropped++; }
  const added = NEW.length - dropped; newTotal += added;
  // what is still refused on the nav AFTER invalid/dropped nodes are removed (a dropped node does not cover its points)
  const cells2 = Motor.leashGrid(nav.nodes, nav.valid, nav.adj, nav.jumpLinks);
  const leash2 = (x, z, y) => Motor.leashOk(cells2, x, z, y, W.ground);
  const refusedAfter = refused.filter(rp => !leash2(rp.x, rp.z, rp.g)).length;
  const refusedRingAfter = refused.filter(rp => rp.d <= RING + 1e-6 && !leash2(rp.x, rp.z, rp.g)).length;
  const refusedBandAfter = refused.filter(rp => rp.d > RING + 1e-6 && !leash2(rp.x, rp.z, rp.g)).length;
  if (iter === 0) globalThis.__refusedProps0 = refusedProps;
  const row = {iter, propsTested, freeRing, refusedRing, badProps, refusedAll, unreach, freeOuter, placed: kept.length, added, dropped, links, longLinks, refusedAfter, refusedRingAfter, refusedBandAfter, noSpot, rej,
    bigBeforeIter: comps[0]?.length || 0, bigAfterIter: comps2[0]?.length || 0};
  log.push(row); console.log(JSON.stringify(row));
  if (refusedAfter === 0 || added === 0) break;
}
const comps = compsOf(nav);
const refusedProps0 = log.length ? (globalThis.__refusedProps0 || []) : [];
const summary = {map, props: allProps.length, propRows: props.length, nodesBefore: BASE, nodesAfter: nav.nodes.length, nodesAdded: newTotal,
  bigBefore: log[0]?.bigBeforeIter || 0, bigAfter: comps[0]?.length || 0, components: comps.length,
  ringRefusedBefore: log[0]?.refusedRing || 0, ringRefusedEnd: log[log.length - 1]?.refusedRingAfter ?? 0,
  bandRefusedBefore: log[0]?.refusedAll || 0, bandRefusedEnd: log[log.length - 1]?.refusedBandAfter ?? 0,
  badPropsBefore: log[0]?.badProps || 0, badPropsEnd: log[log.length - 1]?.badProps ?? 0,
  refusedProps: refusedProps0, log};
console.log(JSON.stringify(summary));
if (outFile) fs.writeFileSync(outFile, JSON.stringify(summary, null, 1));
if (APPLY) {
  if (newTotal > 0) { nav.validation = {...nav.validation, nodes: nav.nodes.length, capsuleClear: nav.valid.filter(Boolean).length};
    fs.writeFileSync(navFile, JSON.stringify(nav)); console.log(map, 'wrote', navFile, 'nodes', nav.nodes.length); }
  else console.log(map, 'no node added: navigation.json not changed');
} else console.log('dry run: pass --apply to write navigation.json');
