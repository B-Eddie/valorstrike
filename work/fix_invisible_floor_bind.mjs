// Job 1: the invisible floor at Bind (18.75, -27.75). Find the collision triangles under it that have nothing visible
// within 0.12 m, and drop them with collision-exclude.bin (runs of raw collision.bin triangle ordinals, which
// server/build-world.cjs applies). Every dropped triangle is listed; the build is a no-op if none qualify.
//   node work/fix_invisible_floor_bind.mjs            (report only)
//   node work/fix_invisible_floor_bind.mjs WRITE=1    (append the runs; keeps every existing run)
import fs from 'node:fs';
import * as T from '../server/node_modules/three/build/three.module.js';
import { MeshBVH } from '../server/node_modules/three-mesh-bvh/build/index.module.js';
import { loadRender } from './collision_audit.mjs';

const WRITE = process.env.WRITE === '1';
const X = 18.75, Z = -27.75, RAD = 1.6, Y0 = 7.0, Y1 = 8.3, INVIS = 0.12;
const dir = 'models/valorant/maps/bind/';
const b = fs.readFileSync(dir + 'collision.bin');
const nv = b.readUInt32LE(0), ni = b.readUInt32LE(4);
const pos = new Float32Array(b.buffer.slice(b.byteOffset + 8, b.byteOffset + 8 + nv * 12));
const idx = new Uint32Array(b.buffer.slice(b.byteOffset + 8 + nv * 12, b.byteOffset + 8 + nv * 12 + ni * 4));
const geo = new T.BufferGeometry();
geo.setAttribute('position', new T.BufferAttribute(pos, 3));
geo.setIndex(new T.BufferAttribute(idx, 1));
const _log = console.log; console.log = () => {};
const bvh = new MeshBVH(geo, { maxLeafTris: 8, maxDepth: 64 });
console.log = _log;

// every raw triangle in the patch, hit from above or just standing in the band
const hits = new Map(), ray = new T.Ray(), q = new T.Vector3(), tri = new T.Triangle();
for (let x = X - RAD; x <= X + RAD; x += 0.15) for (let z = Z - RAD; z <= Z + RAD; z += 0.15) {
  for (const y0 of [9.6, 9.2, 8.6]) {
    ray.origin.set(x, y0, z); ray.direction.set(0, -1, 0); ray.near = 0; ray.far = y0 - Y0 + 0.01;
    const h = bvh.raycastFirst(ray, T.DoubleSide);
    if (h) { const t = h.faceIndex; if (!hits.has(t)) hits.set(t, { t, y: +h.point.y.toFixed(2), x: +h.point.x.toFixed(2), z: +h.point.z.toFixed(2) }); }
  }
}
// also the triangles whose centroid sits in the band (a slab side a downward ray misses)
for (let t = 0; t < ni / 3; t++) {
  const a = idx[t * 3], c = idx[t * 3 + 1], d = idx[t * 3 + 2];
  const cx = (pos[a * 3] + pos[c * 3] + pos[d * 3]) / 3, cy = (pos[a * 3 + 1] + pos[c * 3 + 1] + pos[d * 3 + 1]) / 3, cz = (pos[a * 3 + 2] + pos[c * 3 + 2] + pos[d * 3 + 2]) / 3;
  if (Math.hypot(cx - X, cz - Z) <= RAD && cy >= Y0 && cy <= Y1 && !hits.has(t)) hits.set(t, { t, y: +cy.toFixed(2), x: +cx.toFixed(2), z: +cz.toFixed(2) });
}
const Rr = loadRender('bind');
const rgeo = Rr.bvh.geometry, rpos = rgeo.attributes.position.array, ridx = rgeo.index.array;
const rnorm = (t) => {   // |normal.y| of a visible triangle
  const a = ridx[t * 3], b = ridx[t * 3 + 1], c = ridx[t * 3 + 2];
  const ux = rpos[b * 3] - rpos[a * 3], uy = rpos[b * 3 + 1] - rpos[a * 3 + 1], uz = rpos[b * 3 + 2] - rpos[a * 3 + 2];
  const vx = rpos[c * 3] - rpos[a * 3], vy = rpos[c * 3 + 1] - rpos[a * 3 + 1], vz = rpos[c * 3 + 2] - rpos[a * 3 + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
  return Math.abs(ny / l);
};
// a stray floor: the collision face is flat (the motor walks on it) but the visible surface at the same place is steep
// (a slanted solar panel, a prop side): the player stands on a flat top he cannot see. A face whose visible support is
// flat is real floor and is left alone.
const invis = [];
for (const h of hits.values()) {
  const a = idx[h.t * 3], c = idx[h.t * 3 + 1], d = idx[h.t * 3 + 2];
  const cx = (pos[a * 3] + pos[c * 3] + pos[d * 3]) / 3, cy = (pos[a * 3 + 1] + pos[c * 3 + 1] + pos[d * 3 + 1]) / 3, cz = (pos[a * 3 + 2] + pos[c * 3 + 2] + pos[d * 3 + 2]) / 3;
  const ux = pos[c * 3] - pos[a * 3], uy = pos[c * 3 + 1] - pos[a * 3 + 1], uz = pos[c * 3 + 2] - pos[a * 3 + 2];
  const vx = pos[d * 3] - pos[a * 3], vy = pos[d * 3 + 1] - pos[a * 3 + 1], vz = pos[d * 3 + 2] - pos[a * 3 + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
  if (Math.abs(ny / nl) < 0.45) continue;                       // not a face the motor walks on
  q.set(cx, cy, cz);
  const r = Rr.bvh.closestPointToPoint(q, {});
  if (!r || r.distance > INVIS) continue;                        // nothing visible near it at all
  h.vis = +r.distance.toFixed(2);
  h.rny = +rnorm(r.faceIndex).toFixed(2);
  h.cny = +(Math.abs(ny / nl)).toFixed(2);
  if (h.rny < 0.3) invis.push(h);                                // visible support is steep: an invisible flat top
}
console.log('candidates in the band:', hits.size, 'invisible (no visible surface within', INVIS, 'm):', invis.length);
for (const h of invis.slice(0, 30)) console.log('   raw tri', h.t, 'at', h.x, h.y, h.z, '| collision |ny|', h.cny, '| nearest visible', h.vis, 'm, its |ny|', h.rny);
if (!WRITE || !invis.length) process.exit(0);

const ex = dir + 'collision-exclude.bin';
const old = fs.existsSync(ex) ? fs.readFileSync(ex) : Buffer.alloc(4);
const n = old.readUInt32LE(0), runs = [];
for (let i = 0; i < n; i++) runs.push([old.readUInt32LE(4 + i * 8), old.readUInt32LE(8 + i * 8)]);
const have = new Set(); for (const [f, c] of runs) for (let k = 0; k < c; k++) have.add(f + k);
const add = invis.map(h => h.t).filter(t => !have.has(t)).sort((a, b) => a - b);
if (!add.length) { console.log('all already excluded'); process.exit(0); }
fs.mkdirSync('work/validation', { recursive: true });
fs.writeFileSync('work/validation/collision-exclude-bind-before.bin', old);
// merge the new single-triangle runs into the existing list, then coalesce touching runs
for (const t of add) runs.push([t, 1]);
runs.sort((a, b) => a[0] - b[0]);
const merged = [];
for (const r of runs) { const last = merged[merged.length - 1]; if (last && r[0] <= last[0] + last[1]) last[1] = Math.max(last[1], r[0] + r[1] - last[0]); else merged.push([r[0], r[1]]); }
const out = Buffer.alloc(4 + merged.length * 8);
out.writeUInt32LE(merged.length, 0);
merged.forEach(([f, c], i) => { out.writeUInt32LE(f, 4 + i * 8); out.writeUInt32LE(c, 8 + i * 8); });
fs.writeFileSync(ex, out);
console.log('excluded', add.length, 'triangles:', add.join(','), '| runs', merged.length, '| saved the old file to work/validation/collision-exclude-bind-before.bin');
