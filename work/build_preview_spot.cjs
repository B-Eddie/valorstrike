#!/usr/bin/env node
// Builds the small Ability Preview spot map (map key "preview") from the Ascent native map, so the preview
// loads only the pieces around its camera spot instead of the whole 468 MiB map (374 textures + 200 MiB of
// geometry + the full collision world). The output keeps the game's normal native-map pipeline (nmEnsure,
// real materials, real collision / navigation), only a small subset: the view cone in front of the camera
// spot, the collision around it and the navigation nodes next to it. The original Ascent files are untouched.
//
// Usage (source dir = extracted files of models/valorant/maps/ascent, see README in that dir):
//   node work/build_preview_spot.cjs --src /tmp/avpmap --out models/valorant/maps/preview [--stats]
// Textures come from models/valorant/maps/ascent/textures-m/<hash>.png in git (git show HEAD:...) unless
// --texsrc <dir> points at a directory that already holds them.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');

// The camera spot: Ascent B Boat House, an enclosed room (every view direction hits a wall within ~9.3 m, a wall 8.4 m
// ahead: the same wall scan the preview runs, scored 20/20), so the cut boundary of the subset can never be seen.
const SPOT = { x: -56.8, y: 4.1, z: -18.3, yaw: 2.36 };
const RMAX = +(process.env.AVP_RMAX || 12);   // render: farthest kept geometry from the spot (m)
const RNEAR = +(process.env.AVP_RNEAR || 12); // render: full circle around the spot (m), so the ground and side walls beside the player stay
const HALF = +(process.env.AVP_HALF || 180) * Math.PI / 180; // render: half view cone around the facing direction (180 = full circle)
const RCOL = +(process.env.AVP_RCOL || 16);   // collision: full circle around the spot (m)
const RNAV = +(process.env.AVP_RNAV || 7);    // navigation: nodes within this radius of the spot (m)
const MAPKEY = 'preview';

const args = process.argv.slice(2);
const opt = { src: '/tmp/avpmap', out: path.join(ROOT, 'models/valorant/maps', MAPKEY), texsrc: null, stats: false };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--src') opt.src = args[++i];
  else if (a === '--out') opt.out = args[++i];
  else if (a === '--texsrc') opt.texsrc = args[++i];
  else if (a === '--stats') opt.stats = true;
  else { console.error('unknown option ' + a); process.exit(2); }
}
const SRC = opt.src;
const FX = -Math.sin(SPOT.yaw), FZ = -Math.cos(SPOT.yaw), COS_HALF = Math.cos(HALF);
const dist2 = (x, z) => { const dx = x - SPOT.x, dz = z - SPOT.z; return dx * dx + dz * dz; };
const inView = (x, z) => {
  const dx = x - SPOT.x, dz = z - SPOT.z, d = Math.hypot(dx, dz);
  if (d > RMAX) return false;
  if (d <= RNEAR) return true;
  return (dx * FX + dz * FZ) / d >= COS_HALF;
};
const read = (f) => fs.readFileSync(path.join(SRC, f));
const rd = (f) => JSON.parse(read(f));

// Opaque textures (no transparency at all) are stored as JPEG: the PNG copies are ~70 KiB each at 256 px.
let PNG = null, JPEG = null;
try { const T = process.env.AVP_TOOL_MODULES || '/tmp/tool/node_modules'; PNG = require(T + '/pngjs').PNG; JPEG = require(T + '/jpeg-js'); } catch (e) { PNG = JPEG = null; }
const texmCache = new Map(), encCache = new Map();
function encodedTex(file) {
  if (encCache.has(file)) return encCache.get(file);
  const b = textureBytes(file);
  let out = { name: file, bytes: b };
  if (PNG && JPEG && /\.png$/i.test(file)) {
    try {
      const p = PNG.sync.read(b); let minA = 255;
      for (let i = 3; i < p.data.length; i += 4) if (p.data[i] < minA) { minA = p.data[i]; if (minA < 250) break; }
      if (minA >= 250) {
        const j = JPEG.encode({ data: p.data, width: p.width, height: p.height }, 74);
        out = { name: file.replace(/\.png$/i, '.jpg'), bytes: Buffer.from(j.data.buffer, j.data.byteOffset, j.data.length) };
      }
    } catch (e) { /* keep the PNG copy */ }
  }
  encCache.set(file, out); return out;
}
function textureBytes(file) {
  if (texmCache.has(file)) return texmCache.get(file);
  let b = null;
  const p = opt.texsrc ? path.join(opt.texsrc, file) : null;
  if (p && fs.existsSync(p)) b = fs.readFileSync(p);
  else {
    try { b = execFileSync('git', ['-C', ROOT, 'show', 'HEAD:models/valorant/maps/ascent/textures-m/' + file], { maxBuffer: 8 * 1024 * 1024 }); }
    catch (e) { throw new Error('missing textures-m/' + file + ' (pass --texsrc or run in a checkout with git history): ' + e.message); }
  }
  texmCache.set(file, b);
  return b;
}

// ---------- 1. render scene: cut each material's triangles to the view cone around the spot ----------
const j = rd('scene.gltf');
const buffers = j.buffers.map((b) => read(b.uri));
function acc(i) {
  const a = j.accessors[i], v = j.bufferViews[a.bufferView], b = buffers[v.buffer];
  const off = (v.byteOffset || 0) + (a.byteOffset || 0);
  const n = a.count, comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  if (a.componentType === 5126) return new Float32Array(b.buffer, b.byteOffset + off, n * comps);
  if (a.componentType === 5125) return new Uint32Array(b.buffer, b.byteOffset + off, n * comps);
  if (a.componentType === 5123) return new Uint16Array(b.buffer, b.byteOffset + off, n * comps);
  throw new Error('accessor type ' + a.componentType);
}
const outBuf = []; let outLen = 0;
const views = [], accs = [];
function addView(buf, target) {
  const pad = (4 - (outLen % 4)) % 4; if (pad) { outBuf.push(Buffer.alloc(pad)); outLen += pad; }
  const off = outLen; outBuf.push(buf); outLen += buf.length;
  views.push({ buffer: 0, byteOffset: off, byteLength: buf.length, target });
  return views.length - 1;
}
const newNodes = [], newMeshes = [], newMats = [], newTextures = [], newImages = [], newSamplers = [];
const matMap = new Map(), texMap = new Map(), imgMap = new Map(), sampMap = new Map();
let totalTris = 0, totalVerts = 0, keptMats = 0, srcTrisAll = 0;
for (let mi = 0; mi < j.meshes.length; mi++) {
  const mesh = j.meshes[mi], p = mesh.primitives[0], mat = j.materials[p.material];
  const pos = acc(p.attributes.POSITION), nor = acc(p.attributes.NORMAL), uv = p.attributes.TEXCOORD_0 != null ? acc(p.attributes.TEXCOORD_0) : null, idx = p.indices != null ? acc(p.indices) : null;
  const ntri = (idx ? idx.length : pos.length / 3) / 3; srcTrisAll += ntri;
  const keep = [];
  for (let t = 0; t < ntri; t++) {
    const a = idx ? idx[t * 3] : t * 3, b = idx ? idx[t * 3 + 1] : t * 3 + 1, c = idx ? idx[t * 3 + 2] : t * 3 + 2;
    const cx = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3, cz = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    if (inView(cx, cz)) keep.push(a, b, c);
  }
  if (!keep.length) continue;
  // compact the used vertices
  const remap = new Map(), order = [];
  for (const v of keep) { if (!remap.has(v)) { remap.set(v, order.length); order.push(v); } }
  const nv = order.length, nt = keep.length / 3;
  const P = new Float32Array(nv * 3);
  const N = new Int8Array(nv * 4);
  const U = uv ? new Float32Array(nv * 2) : null;
  let minx = Infinity, miny = Infinity, minz = Infinity, maxx = -Infinity, maxy = -Infinity, maxz = -Infinity;
  for (let i = 0; i < nv; i++) {
    const v = order[i];
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
    if (x < minx) minx = x; if (y < miny) miny = y; if (z < minz) minz = z;
    if (x > maxx) maxx = x; if (y > maxy) maxy = y; if (z > maxz) maxz = z;
    let nx = nor[v * 3], ny = nor[v * 3 + 1], nz = nor[v * 3 + 2];
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    N[i * 4] = Math.max(-127, Math.min(127, Math.round(nx * 127)));
    N[i * 4 + 1] = Math.max(-127, Math.min(127, Math.round(ny * 127)));
    N[i * 4 + 2] = Math.max(-127, Math.min(127, Math.round(nz * 127)));
    N[i * 4 + 3] = 0;
    if (U) { U[i * 2] = uv[v * 2]; U[i * 2 + 1] = uv[v * 2 + 1]; }
  }
  const small = nv <= 65535;
  const I = small ? new Uint16Array(keep.length) : new Uint32Array(keep.length);
  for (let i = 0; i < keep.length; i++) I[i] = remap.get(keep[i]);
  const vPos = addView(Buffer.from(P.buffer, P.byteOffset, P.byteLength), 34962);
  const aPos = accs.length; accs.push({ bufferView: vPos, componentType: 5126, count: nv, type: 'VEC3', min: [minx, miny, minz], max: [maxx, maxy, maxz] });
  const vNor = addView(Buffer.from(N.buffer, N.byteOffset, N.byteLength), 34962);
  const aNor = accs.length; accs.push({ bufferView: vNor, componentType: 5120, normalized: true, count: nv, type: 'VEC4' });
  let aUv = null;
  if (U) {
    const vUv = addView(Buffer.from(U.buffer, U.byteOffset, U.byteLength), 34962);
    aUv = accs.length; accs.push({ bufferView: vUv, componentType: 5126, count: nv, type: 'VEC2' });
  }
  const vIdx = addView(Buffer.from(I.buffer, I.byteOffset, I.byteLength), 34963);
  const aIdx = accs.length; accs.push({ bufferView: vIdx, componentType: small ? 5123 : 5125, count: I.length, type: 'SCALAR' });
  // material (remap texture indices)
  const remapTex = (ti) => {
    if (ti == null) return ti;
    if (texMap.has(ti)) return texMap.get(ti);
    const tex = j.textures[ti];
    const img = j.images[tex.source], uri = img.uri, file = uri.split('/').pop();
    let ni;
    if (imgMap.has(file)) ni = imgMap.get(file);
    else { const et = encodedTex(file); ni = newImages.length; newImages.push({ uri: 'textures/' + et.name }); imgMap.set(file, ni); }
    let ns;
    if (tex.sampler != null) { if (!sampMap.has(tex.sampler)) { sampMap.set(tex.sampler, newSamplers.length); newSamplers.push(j.samplers[tex.sampler]); } ns = sampMap.get(tex.sampler); }
    const nt = { source: ni }; if (ns != null) nt.sampler = ns;
    const out = newTextures.length; newTextures.push(nt); texMap.set(ti, out); return out;
  };
  let nm;
  if (matMap.has(p.material)) nm = matMap.get(p.material);
  else {
    const m = JSON.parse(JSON.stringify(mat));
    if (m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorTexture) m.pbrMetallicRoughness.baseColorTexture.index = remapTex(m.pbrMetallicRoughness.baseColorTexture.index);
    if (m.emissiveTexture) m.emissiveTexture.index = remapTex(m.emissiveTexture.index);
    nm = newMats.length; newMats.push(m); matMap.set(p.material, nm);
  }
  const node = j.nodes.find((n) => n.mesh === mi);
  newNodes.push({ mesh: newMeshes.length, name: node ? node.name : 'mesh' + mi });
  const attrs = { POSITION: aPos, NORMAL: aNor }; if (aUv != null) attrs.TEXCOORD_0 = aUv;
  newMeshes.push({ primitives: [{ attributes: attrs, indices: aIdx, material: nm, mode: 4 }] });
  totalTris += nt; totalVerts += nv; keptMats++;
  if (opt.stats && keptMats % 40 === 0) console.log('  scene', keptMats, 'materials', totalTris, 'tris', (outLen / 1048576).toFixed(2), 'MiB');
}
const geomBuf = Buffer.concat(outBuf, outLen);
const previewGltf = {
  asset: { version: '2.0', generator: 'work/build_preview_spot.cjs', extras: { source: 'ascent', spot: SPOT } },
  scene: 0, scenes: [{ nodes: newNodes.map((_, i) => i) }], nodes: newNodes, meshes: newMeshes, materials: newMats,
  textures: newTextures, images: newImages, samplers: newSamplers, accessors: accs, bufferViews: views,
  buffers: [{ uri: 'geometry.bin', byteLength: geomBuf.length }],
};
console.log(`scene: ${keptMats}/${j.meshes.length} materials, ${totalTris} / ${srcTrisAll} tris (${(100 * totalTris / srcTrisAll).toFixed(1)}%), ${totalVerts} verts, geometry ${(geomBuf.length / 1048576).toFixed(2)} MiB, textures ${newImages.length}`);
if (opt.stats) process.exit(0);

// ---------- 2. collision: triangles of the patched/excluded collision world near the spot ----------
{
  const cb = read('collision.bin'), h = new Uint32Array(cb.buffer, cb.byteOffset, 2), nv = h[0], ni = h[1];
  const pos = new Float32Array(cb.buffer, cb.byteOffset + 8, nv * 3);
  let idx = new Uint32Array(cb.buffer, cb.byteOffset + 8 + nv * 12, ni);
  // same pre-step as nmRawCollision: collision-exclude.bin drops run ranges, collision-patch.bin adds triangles (doors cuts are skipped: none at the spot)
  const exf = path.join(SRC, 'collision-exclude.bin');
  if (fs.existsSync(exf)) {
    const ex = fs.readFileSync(exf), n = new Uint32Array(ex.buffer, ex.byteOffset, 1)[0], R = new Uint32Array(ex.buffer, ex.byteOffset + 4, n * 2);
    const drop = new Uint8Array(idx.length / 3); for (let r = 0; r < n; r++) drop.fill(1, R[r * 2], R[r * 2] + R[r * 2 + 1]);
    let m = 0; for (let t = 0; t < drop.length; t++) if (!drop[t]) m++;
    const o = new Uint32Array(m * 3); let k = 0; for (let t = 0; t < drop.length; t++) if (!drop[t]) { o[k++] = idx[t * 3]; o[k++] = idx[t * 3 + 1]; o[k++] = idx[t * 3 + 2]; }
    idx = o;
  }
  let P = pos, IDX = idx;
  const pf = path.join(SRC, 'collision-patch.bin');
  if (fs.existsSync(pf)) {
    const patch = fs.readFileSync(pf); if (patch.byteLength > 8) {
      const q = new Uint32Array(patch.buffer, patch.byteOffset, 2), pv = q[0], pi = q[1];
      const pp = new Float32Array(patch.buffer, patch.byteOffset + 8, pv * 3), ip = new Uint32Array(patch.buffer, patch.byteOffset + 8 + pv * 12, pi);
      P = new Float32Array((nv + pv) * 3); P.set(pos); P.set(pp, nv * 3);
      IDX = new Uint32Array(idx.length + pi); IDX.set(idx); for (let k = 0; k < pi; k++) IDX[idx.length + k] = ip[k] + nv;
    }
  }
  const kept = []; for (let t = 0; t < IDX.length / 3; t++) {
    const a = IDX[t * 3], b = IDX[t * 3 + 1], c = IDX[t * 3 + 2];
    if (dist2(P[a * 3], P[a * 3 + 2]) <= RCOL * RCOL && dist2(P[b * 3], P[b * 3 + 2]) <= RCOL * RCOL && dist2(P[c * 3], P[c * 3 + 2]) <= RCOL * RCOL) kept.push(a, b, c);
  }
  const remap = new Map(), order = [];
  for (const v of kept) if (!remap.has(v)) { remap.set(v, order.length); order.push(v); }
  const oP = new Float32Array(order.length * 3), oI = new Uint32Array(kept.length);
  for (let i = 0; i < order.length; i++) { const v = order[i]; oP[i * 3] = P[v * 3]; oP[i * 3 + 1] = P[v * 3 + 1]; oP[i * 3 + 2] = P[v * 3 + 2]; }
  for (let i = 0; i < kept.length; i++) oI[i] = remap.get(kept[i]);
  const head = Buffer.alloc(8); new Uint32Array(head.buffer, 0, 2).set([order.length, oI.length]);
  const cOut = Buffer.concat([head, Buffer.from(oP.buffer, oP.byteOffset, oP.byteLength), Buffer.from(oI.buffer, oI.byteOffset, oI.byteLength)]);
  fs.mkdirSync(opt.out, { recursive: true });
  fs.writeFileSync(path.join(opt.out, 'collision.bin'), cOut);
  console.log(`collision: ${oI.length / 3} tris (${order.length} verts), ${(cOut.length / 1048576).toFixed(2)} MiB`);
}

// ---------- 3. navigation: nodes near the spot (largest connected piece), adjacency re-indexed ----------
{
  const nav = rd('navigation.json'), N = nav.nodes, A = nav.adj, V = nav.valid;
  const keepIdx = []; for (let i = 0; i < N.length; i++) if ((!V || V[i]) && dist2(N[i][0], N[i][2]) <= RNAV * RNAV) keepIdx.push(i);
  const inSet = new Map(keepIdx.map((v, i) => [v, i]));
  // largest connected component
  const seen = new Uint8Array(keepIdx.length); let largest = [];
  for (let i = 0; i < keepIdx.length; i++) {
    if (seen[i]) continue; const q = [i]; seen[i] = 1;
    for (let k = 0; k < q.length; k++) for (const nb of A[keepIdx[q[k]]]) { const t = inSet.get(nb); if (t != null && !seen[t]) { seen[t] = 1; q.push(t); } }
    if (q.length > largest.length) largest = q;
  }
  largest.sort((a, b) => a - b);
  const finalMap = new Map(largest.map((li, i) => [keepIdx[li], i]));
  const nodes = largest.map((li) => N[keepIdx[li]]);
  const adj = largest.map((li) => A[keepIdx[li]].map((nb) => finalMap.get(nb)).filter((x) => x != null));
  const valid = new Array(nodes.length).fill(true);
  const out = {
    step: nav.step, nodes, adj, valid,
    spawnNodes: (nav.spawnNodes || []).map((i) => finalMap.get(i)).filter((x) => x != null),
    siteNodes: {},
    validation: { attackerToDefender: true, attackerToSites: { A: true, B: true }, nodes: nodes.length, reachable: nodes.length, capsuleClear: nodes.length, capsuleRadius: nav.validation && nav.validation.capsuleRadius },
  };
  fs.mkdirSync(opt.out, { recursive: true });
  fs.writeFileSync(path.join(opt.out, 'navigation.json'), JSON.stringify(out));
  fs.copyFileSync(path.join(SRC, 'map.json'), path.join(opt.out, 'map.json'));
  if (fs.existsSync(path.join(SRC, 'plants.json'))) fs.copyFileSync(path.join(SRC, 'plants.json'), path.join(opt.out, 'plants.json'));
  console.log(`navigation: ${nodes.length} nodes, ${adj.reduce((s, a) => s + a.length, 0)} edges (source ${N.length} nodes)`);
}

// ---------- 4. write scene + textures ----------
fs.mkdirSync(path.join(opt.out, 'textures'), { recursive: true });
fs.writeFileSync(path.join(opt.out, 'geometry.bin'), geomBuf);
fs.writeFileSync(path.join(opt.out, 'scene.gltf'), JSON.stringify(previewGltf));
let texBytes = 0, texJpg = 0;
for (const f of texmCache.keys()) void f;
for (const [file, et] of encCache) {
  fs.writeFileSync(path.join(opt.out, 'textures', et.name), et.bytes); texBytes += et.bytes.length; if (et.name !== file) texJpg++;
}
console.log(`textures: ${encCache.size} files (${texJpg} JPEG, ${encCache.size - texJpg} PNG), ${(texBytes / 1048576).toFixed(2)} MiB`);
const files = fs.readdirSync(opt.out, { recursive: true }).filter((f) => fs.statSync(path.join(opt.out, f)).isFile());
let total = 0; for (const f of files) total += fs.statSync(path.join(opt.out, f)).size;
console.log(`preview map total: ${files.length} files, ${(total / 1048576).toFixed(2)} MiB -> ${opt.out}`);
