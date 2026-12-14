// Paving rebuild: raise the collision floor onto the visible paving where the paving is the surface a player walks on
// (Eddie: "the ground feels wrong under him"; work/ground_audit.mjs measured 135 Ascent + 34 Bind places where the visible
// paving crests 0.15-0.58 m above the flat collision floor, plus one Bind pocket with collision and nothing visible).
//
// How: a 0.5 m height field over the playable area. A grid point is "paving" when a visible floor face (opaque, not a
// decal/foliage, normal flatter than 63 deg) sits 0.12-0.7 m above the collision floor there, or when the collision has no
// floor and the visible floor is within 0.6 m of the navigation floor (the Bind pocket). The field takes the paving height
// there and tapers to the collision floor over two grid points (about 1 m, a 30 deg ramp at the worst 0.58 m), so no new
// edge is a step over the 0.45 m step height. The triangles are appended to collision-patch.bin, which
// server/build-world.cjs already appends to the collision world; the old flat floor stays underneath as a subfloor.
//
//   node work/paving_patch.mjs ascent bind          (dry run: counts only)
//   node work/paving_patch.mjs ascent bind WRITE=1  (writes collision-patch.bin, old file kept in work/validation/)
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import { loadWorld } from '../server/src/world.js';
import { loadRender } from './collision_audit.mjs';

const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..');
const maps = process.argv.slice(2).filter(a => !a.includes('='));
const WRITE = process.env.WRITE === '1';
const WROOT = process.env.VS_WORLDS ? path.join(root, process.env.VS_WORLDS) : path.join(root, 'server/worlds');
const G = 0.5, RAISE_MIN = 0.12, RAISE_MAX = 0.35, TAPER = 2, PAV_FLAT = 0.7;      // grid step, minimum raise, maximum raise, taper points
const MARGIN = 1.5;
const ray = new T.Ray();
const detail = n => /Decal|Floater/i.test(n) || (/Plant(?!er)|Foliage|Leaf|Leaves|Fern|Shrub|Creeper|Bush|MossOvergrowth|Flower|Ivy|Grass_M0_Cards|Cabbage|Jasmine|Philodendron|MorningGlory|Agave/i.test(n) && !/Blend|Trunk|Bark|Planter|Wall|Floor|Stone|Rock|Tile|Brick/i.test(n));

function faces(bvh, x, z, from) {
  const out = []; let y = from;
  for (let i = 0; i < 16; i++) {
    ray.origin.set(x, y, z); ray.direction.set(0, -1, 0); ray.near = 0; ray.far = Infinity;
    const h = bvh.raycastFirst(ray, T.DoubleSide);
    if (!h) break;
    out.push({ y: h.point.y, ny: Math.abs(h.face.normal.y), face: h.faceIndex });
    y = h.point.y - 0.005;
    if (from - y > 4) break;
  }
  return out;
}

for (const map of maps) {
  const W = await loadWorld({ fetch: async r => new Response(await fs.promises.readFile(path.join(WROOT, map, new URL(r.url).pathname.replace(/^\/worlds\/[^/]+\//, '')))) }, map);
  const R = loadRender(map);
  const floorPrim = R.prims.map(p => p.alpha === 'OPAQUE' && !detail(p.name) && !/Glass|Water/i.test(p.name));
  const P = W.nav.nodes;
  const playable = []; { const seen = new Uint8Array(P.length), C = [];
    for (let i = 0; i < P.length; i++) { if (seen[i] || !W.nav.valid[i]) continue; const c = [i]; seen[i] = 1;
      for (let k = 0; k < c.length; k++) for (const j of W.nav.adj[c[k]]) if (W.nav.valid[j] && !seen[j]) { seen[j] = 1; c.push(j); }
      C.push(c); }
    C.sort((a, b) => b.length - a.length); playable.push(...C[0]); }

  // grid over the playable area
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const i of playable) { const p = P[i]; x0 = Math.min(x0, p[0]); z0 = Math.min(z0, p[2]); x1 = Math.max(x1, p[0]); z1 = Math.max(z1, p[2]); }
  x0 -= 3; z0 -= 3; x1 += 3; z1 += 3;
  const NX = Math.ceil((x1 - x0) / G) + 1, NZ = Math.ceil((z1 - z0) / G) + 1;
  const colY = new Float32Array(NX * NZ).fill(NaN), pavY = new Float32Array(NX * NZ).fill(NaN), navY = new Float32Array(NX * NZ).fill(NaN);
  // nearest playable node height, for the pocket case and for "is this ground a player walks on"
  const cellNode = new Map();
  for (const i of playable) { const p = P[i], k = Math.floor((p[0] - x0) / G) + ',' + Math.floor((p[2] - z0) / G); if (!cellNode.has(k)) cellNode.set(k, []); cellNode.get(k).push(p[1]); }
  for (let iz = 0; iz < NZ; iz++) for (let ix = 0; ix < NX; ix++) {
    const x = x0 + ix * G, z = z0 + iz * G, n = iz * NX + ix;
    // only ground a player walks on: a playable node within MARGIN
    let near = null, best = MARGIN * MARGIN;
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      const L = cellNode.get((ix + dx) + ',' + (iz + dz)); if (!L) continue;
      for (const y of L) { const d2 = (dx * G) ** 2 + (dz * G) ** 2; if (d2 < best) { best = d2; near = y; } }
    }
    if (near == null) continue;
    navY[n] = near;
    const F = faces(W.bvh, x, z, near + 1.2).filter(f => f.ny > 0.45);
    const col = F.length ? F[0].y : null;
    if (col != null) colY[n] = col;
    // only the paving a player can stand on by the game's own rule: a flat, opaque floor face (a rubble or decor face
    // with a normal of 0.25-0.4 is not walkable geometry, and the motor's ground probe ignores it too). Five samples, the
    // lowest wins, so the patch never overshoots a crest between grid points.
    const V = [];
    for (const [sx, sz] of [[0, 0], [0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]]) {
      const f = faces(R.bvh, x + sx, z + sz, near + 1.2).filter(f => f.ny > PAV_FLAT && floorPrim[R.triMat[f.face]] && Math.abs(f.y - near) < 0.75)[0];
      if (f) V.push(f);
    }
    if (V.length < 3) { /* a rough patch: leave it, the floor rule does not call it floor */ }
    const pav = V.length ? { y: Math.min(...V.map(f => f.y)) } : null;
    if (!pav) continue;
    if (col != null) { const d = pav.y - col; if (d >= RAISE_MIN && d <= RAISE_MAX) pavY[n] = pav.y; }
    else if (Math.abs(pav.y - near) <= 0.6) pavY[n] = pav.y;          // the pocket: collision missing under the paving
  }

  // region = paving grid points; taper over TAPER points toward the collision floor (no new step over the step height)
  const dist = new Int8Array(NX * NZ).fill(127);
  const queue = [];
  for (let n = 0; n < NX * NZ; n++) if (!Number.isNaN(pavY[n])) { dist[n] = 0; queue.push(n); }
  for (let qi = 0; qi < queue.length; qi++) {
    const n = queue[qi]; if (dist[n] >= TAPER) continue;
    const ix = n % NX, iz = (n - ix) / NX;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const jx = ix + dx, jz = iz + dz; if (jx < 0 || jz < 0 || jx >= NX || jz >= NZ) continue;
      const m = jz * NX + jx; if (dist[m] <= dist[n] + 1) continue;
      dist[m] = dist[n] + 1; queue.push(m);
    }
  }
  const H = new Float32Array(NX * NZ).fill(NaN);
  for (let n = 0; n < NX * NZ; n++) {
    if (dist[n] > TAPER) continue;
    if (!Number.isNaN(pavY[n])) { H[n] = pavY[n]; continue; }
    const base = Number.isNaN(colY[n]) ? navY[n] : colY[n];
    if (Number.isNaN(base)) continue;
    // a margin point: interpolate from the nearest paving point down to the floor over TAPER steps
    let sum = 0, cnt = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const ix = (n % NX) + dx, iz = Math.floor(n / NX) + dz; if (ix < 0 || iz < 0 || ix >= NX || iz >= NZ) continue;
      const m = iz * NX + ix; if (dist[m] !== dist[n] - 1 || Number.isNaN(H[m])) continue;
      sum += H[m]; cnt++;
    }
    if (!cnt) continue;
    const h = sum / cnt, add = h - base;
    H[n] = base + add * (1 - dist[n] / (TAPER + 1));
  }

  // triangles between neighbouring grid points that are raised above the old floor
  const verts = new Map(), Pv = [], I = [];
  const vid = (n) => { if (verts.has(n)) return verts.get(n); const ix = n % NX, iz = (n - ix) / NX;
    const a = Pv.length / 3; Pv.push(+(x0 + ix * G).toFixed(3), +H[n].toFixed(3), +(z0 + iz * G).toFixed(3)); verts.set(n, a); return a; };
  let quads = 0;
  for (let iz = 0; iz < NZ - 1; iz++) for (let ix = 0; ix < NX - 1; ix++) {
    const a = iz * NX + ix, b = a + 1, c = a + NX, d = c + 1;
    if ([a, b, c, d].some(n => Number.isNaN(H[n]))) continue;
    const base = n => Number.isNaN(colY[n]) ? navY[n] : colY[n];
    if ([a, b, c, d].every(n => H[n] - base(n) < 0.02)) continue;
    quads++;
    I.push(vid(a), vid(c), vid(b), vid(b), vid(c), vid(d));
  }
  console.log(map, JSON.stringify({ grid: [NX, NZ], pavingPoints: pavY.reduce((k, v) => k + (Number.isNaN(v) ? 0 : 1), 0), quads, triangles: I.length / 3, vertices: Pv.length / 3 }));
  if (!WRITE) continue;

  // append to collision-patch.bin (keep the triangles already there: the pit guard patch)
  const dst = path.join(root, 'models/valorant/maps', map) + '/collision-patch.bin';
  const old = fs.existsSync(dst) ? fs.readFileSync(dst) : null;
  fs.mkdirSync(path.join(root, 'work/validation'), { recursive: true });
  if (old) fs.writeFileSync(path.join(root, `work/validation/collision-patch-${map}-before.bin`), old);
  const ov = old ? old.readUInt32LE(0) : 0, oi = old ? old.readUInt32LE(4) : 0;
  const oP = old ? new Float32Array(old.buffer.slice(old.byteOffset + 8, old.byteOffset + 8 + ov * 12)) : new Float32Array(0);
  const oI = old ? new Uint32Array(old.buffer.slice(old.byteOffset + 8 + ov * 12, old.byteOffset + 8 + ov * 12 + oi * 4)) : new Uint32Array(0);
  const nv = ov + Pv.length / 3, ni = oi + I.length;
  const buf = Buffer.alloc(8 + nv * 12 + ni * 4);
  buf.writeUInt32LE(nv, 0); buf.writeUInt32LE(ni, 4);
  const allV = new Float32Array(nv * 3); allV.set(oP); allV.set(Pv, ov * 3);
  Buffer.from(allV.buffer).copy(buf, 8);
  const allI = new Uint32Array(ni); allI.set(oI); for (let k = 0; k < I.length; k++) allI[oi + k] = I[k] + ov;
  Buffer.from(allI.buffer).copy(buf, 8 + nv * 12);
  fs.writeFileSync(dst, buf);
  console.log(map, 'wrote collision-patch.bin', JSON.stringify({ vertices: nv, triangles: ni / 3, bytes: buf.length, keptPitTriangles: oi / 3 }));
}
