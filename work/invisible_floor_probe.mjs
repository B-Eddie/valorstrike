// What is the collision at Bind (18.75, -27.75), where there is nothing visible? Print every triangle of both meshes
// near the point: level, normal, area, and the prim the visible one belongs to.
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../server/node_modules/three/build/three.module.js';
import { loadWorld } from '../server/src/world.js';
import { loadRender } from './collision_audit.mjs';

const X = 18.75, Z = -27.75, R = 2.0, Y0 = 6.4, Y1 = 8.8;
const W = await loadWorld({ fetch: async r => new Response(await fs.promises.readFile(path.join('server/worlds/bind', new URL(r.url).pathname.replace(/^\/worlds\/[^/]+\//, '')))) }, 'bind');
const Rr = loadRender('bind');

function near(bvh, label, prims) {
  const out = new Map();
  const geo = bvh.geometry, idx = geo.index.array, pos = geo.attributes.position.array;
  for (let t = 0; t < idx.length / 3; t++) {
    const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2];
    const cx = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3, cy = (pos[a * 3 + 1] + pos[b * 3 + 1] + pos[c * 3 + 1]) / 3, cz = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    if (Math.hypot(cx - X, cz - Z) > R || cy < Y0 || cy > Y1) continue;
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
    const area = nl / 2;
    out.set(t, { t, y: +cy.toFixed(2), ny: +(Math.abs(ny / nl)).toFixed(2), area: +area.toFixed(2), x: +cx.toFixed(2), z: +cz.toFixed(2) });
  }
  const list = [...out.values()].sort((a, b) => b.y - a.y);
  console.log(label, 'triangles within', R, 'm:', list.length);
  for (const f of list.slice(0, 25)) console.log('   ', 'tri', f.t, 'at', f.x, f.y, f.z, '|ny|', f.ny, 'area', f.area,
    prims ? '| ' + (prims[f.t] ?? '?') : '');
  return list;
}
// prim name per visible triangle (loadRender keeps triMat in the same triangle order as the mesh)
const primName = Rr.triMat ? Array.from(Rr.triMat).map(m => Rr.prims[m]?.name ?? '') : null;
near(W.bvh, 'COLLISION', null);
near(Rr.bvh, 'VISIBLE', primName);
// the collision ordinal of these triangles is the index in the built world (exclude/patch already applied); the raw
// collision.bin ordinal is what collision-exclude.bin needs, so print the raw file too
const b = fs.readFileSync('models/valorant/maps/bind/collision.bin');
const nv = b.readUInt32LE(0), ni = b.readUInt32LE(4), P = new Float32Array(b.buffer, b.byteOffset + 8, nv * 3), I = new Uint32Array(b.buffer, b.byteOffset + 8 + nv * 12, ni);
const raw = [];
for (let t = 0; t < ni / 3; t++) {
  const a = I[t * 3], c = I[t * 3 + 1], d = I[t * 3 + 2];
  const cx = (P[a * 3] + P[c * 3] + P[d * 3]) / 3, cy = (P[a * 3 + 1] + P[c * 3 + 1] + P[d * 3 + 1]) / 3, cz = (P[a * 3 + 2] + P[c * 3 + 2] + P[d * 3 + 2]) / 3;
  if (Math.hypot(cx - X, cz - Z) <= R && cy >= Y0 && cy <= Y1) raw.push({ t, y: +cy.toFixed(2), x: +cx.toFixed(2), z: +cz.toFixed(2) });
}
console.log('RAW collision.bin triangles within', R, 'm:', raw.length);
for (const f of raw.sort((a, b) => a.t - b.t).slice(0, 40)) console.log('    raw tri', f.t, 'at', f.x, f.y, f.z);
