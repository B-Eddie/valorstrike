// Surgical map-asset simplification (render-only): meshopt-simplify the index buffer of the named materials' primitives in a map's
// scene.gltf AND scene-packed.gltf (+ their geometry-NN.bin / geometry-packed-NN.bin), leaving every other byte of every file as it is.
// Vertices are not touched (the unused ones stay in the vertex views); only the index accessor count + view length change and the views after
// it in the same buffer shift. collision.bin / navigation.json / map.json are never read or written (collision is a separate mesh).
//   node work/simplify_map_assets.cjs <map> <outdir> <material[,material...]> [err=0.05]
// Writes the changed files to <outdir> (scene.gltf, scene-packed.gltf, geometry-NN.bin, geometry-packed-NN.bin). Nothing is installed:
// copy them over models/valorant/maps/<map>/ yourself after backing the originals up. Same simplifier settings as work/asset_simplify_probe.cjs
// (position + normal + 0.1*uv weighted, ErrorAbsolute metres, DEFAULT flags: no Permissive / LockBorder). needs meshoptimizer (MESHOPT=path).
// After installing: detail.json (small-prop runs, fracture Fern) and pvs.json (signature hashes each chunk's index count) must be regenerated.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const MAP = process.argv[2], OUT = process.argv[3], NAMES = (process.argv[4] || '').split(',').filter(Boolean), ERR = +(process.argv[5] || 0.05);
if (!MAP || !OUT || !NAMES.length) { console.error('usage: node work/simplify_map_assets.cjs <map> <outdir> <material,...> [err]'); process.exit(2); }
const dir = path.join(__dirname, '..', 'models', 'valorant', 'maps', MAP) + '/';
fs.mkdirSync(OUT, { recursive: true });
const rt = fs.readFileSync(path.join(__dirname, 'native_maps_runtime.js'), 'utf8'), mm = rt.match(/\nfunction nmUnpack\([\s\S]*?\n(?=\/\/|function )/);
const ctx = {}; vm.createContext(ctx); vm.runInContext(mm[0], ctx); const nmUnpack = ctx.nmUnpack;
function packIdx(u32) { // zigzag32 + byte planes (work/build_packed_geometry.cjs enc)
  const n = u32.length, o = new Uint32Array(n); let p = 0;
  for (let i = 0; i < n; i++) { const d = (u32[i] - p) | 0; o[i] = ((d << 1) ^ (d >> 31)) >>> 0; p = u32[i]; }
  const u8 = new Uint8Array(o.buffer), r = new Uint8Array(u8.length);
  for (let b = 0; b < 4; b++) for (let i = 0, j = b; i < n; i++, j += 4) r[b * n + i] = u8[j];
  return r;
}
// rebuild buffer k with view vi replaced by `data` (padded to 4); later views shift by the (4-aligned) size change, all other bytes copied as is
function rewrite(g, bufs, k, vi, data) {
  const old = bufs[k], v = g.bufferViews[vi], off = v.byteOffset || 0, oldEnd = off + v.byteLength;
  const pad = (4 - data.length % 4) % 4, newLen = data.length + pad;
  // original space the view occupied up to the next view (keeps whatever padding the file had)
  let next = old.length; for (const w of g.bufferViews) if (w.buffer === k && (w.byteOffset || 0) >= oldEnd && (w.byteOffset || 0) < next) next = w.byteOffset || 0;
  const oldSpan = next - off, delta = newLen - oldSpan;
  const out = Buffer.alloc(old.length + delta); old.copy(out, 0, 0, off); Buffer.from(data).copy(out, off); old.copy(out, off + newLen, next);
  for (const w of g.bufferViews) if (w.buffer === k && w !== v && (w.byteOffset || 0) >= next) w.byteOffset = (w.byteOffset || 0) + delta;
  v.byteLength = data.length; g.buffers[k].byteLength = out.length; bufs[k] = out;
}
(async () => {
  const { MeshoptSimplifier: S } = await import(process.env.MESHOPT || '/Users/eddieb/Coding_Projects/maichan/node_modules/meshoptimizer/meshopt_simplifier.js'); await S.ready;
  const raw = JSON.parse(fs.readFileSync(dir + 'scene.gltf', 'utf8')), pk = JSON.parse(fs.readFileSync(dir + 'scene-packed.gltf', 'utf8'));
  const rb = raw.buffers.map(b => fs.readFileSync(dir + b.uri)), pb = pk.buffers.map(b => fs.readFileSync(dir + b.uri)), touched = new Set(), touchedP = new Set();
  const fv = (g, bufs, ai) => { const a = g.accessors[ai], v = g.bufferViews[a.bufferView], b = bufs[v.buffer], off = (v.byteOffset || 0) + (a.byteOffset || 0); return { a, v, b, off }; };
  const seen = new Set(); let found = 0;
  for (const n of raw.nodes) {
    if (n.mesh === undefined) continue;
    for (const p of raw.meshes[n.mesh].primitives) {
      const mn = p.material !== undefined ? raw.materials[p.material].name : ''; if (!NAMES.includes(mn) || p.indices === undefined) continue;
      if (seen.has(p.indices)) throw Error('mesh shared by two nodes: ' + mn); seen.add(p.indices); found++;
      const P = fv(raw, rb, p.attributes.POSITION), N = fv(raw, rb, p.attributes.NORMAL), U = fv(raw, rb, p.attributes.TEXCOORD_0), I = fv(raw, rb, p.indices);
      if (I.a.componentType !== 5125) throw Error('index not uint32');
      const f32 = (x, c) => new Float32Array(x.b.buffer.slice(x.b.byteOffset + x.off, x.b.byteOffset + x.off + x.a.count * c * 4));
      const pos = f32(P, 3), nor = f32(N, 3), uv = f32(U, 2), idx = new Uint32Array(I.b.buffer.slice(I.b.byteOffset + I.off, I.b.byteOffset + I.off + I.a.count * 4));
      const nv = pos.length / 3, A = new Float32Array(nv * 5);
      for (let i = 0; i < nv; i++) { A[i * 5] = nor[i * 3]; A[i * 5 + 1] = nor[i * 3 + 1]; A[i * 5 + 2] = nor[i * 3 + 2]; A[i * 5 + 3] = uv[i * 2] * 0.1; A[i * 5 + 4] = uv[i * 2 + 1] * 0.1; }
      const [res, err] = S.simplifyWithAttributes(idx, pos, 3, A, 5, [0.5, 0.5, 0.5, 0.1, 0.1], null, 3 * Math.max(3, Math.floor(idx.length / 3 * 0.02)), ERR, ['ErrorAbsolute']);
      const out = new Uint32Array(res.length); out.set(res);
      console.log(mn, 'tris', idx.length / 3, '->', out.length / 3, '(' + (100 * out.length / idx.length).toFixed(1) + '%) reported error', err.toFixed(4), 'm');
      const ai = p.indices, iv = raw.accessors[ai].bufferView;
      // raw
      rewrite(raw, rb, raw.bufferViews[iv].buffer, iv, Buffer.from(out.buffer)); raw.accessors[ai].count = out.length; touched.add(raw.bufferViews[iv].buffer);
      // packed (same accessor / view numbering, checked)
      const pa = pk.accessors[ai]; if (pa.bufferView !== iv || pa.count !== idx.length) throw Error('packed gltf differs in accessor ' + ai);
      const data = packIdx(out), dec = new Uint32Array(nmUnpack(data, { filter: 'zigzag32', stride: 4, count: out.length }));
      if (Buffer.compare(Buffer.from(dec.buffer), Buffer.from(out.buffer)) !== 0) throw Error('packed round trip failed');
      rewrite(pk, pb, pk.bufferViews[iv].buffer, iv, data); pk.accessors[ai].count = out.length; pk.bufferViews[iv].extensions.VS_packed_view.count = out.length; touchedP.add(pk.bufferViews[iv].buffer);
    }
  }
  if (found !== NAMES.length) throw Error('expected ' + NAMES.length + ' primitives, found ' + found);
  fs.writeFileSync(OUT + '/scene.gltf', JSON.stringify(raw)); fs.writeFileSync(OUT + '/scene-packed.gltf', JSON.stringify(pk));
  for (const k of touched) fs.writeFileSync(OUT + '/' + raw.buffers[k].uri, rb[k]);
  for (const k of touchedP) fs.writeFileSync(OUT + '/' + pk.buffers[k].uri, pb[k]);
  console.log('wrote', ['scene.gltf', 'scene-packed.gltf', ...[...touched].map(k => raw.buffers[k].uri), ...[...touchedP].map(k => pk.buffers[k].uri)].join(' '), 'to', OUT);
})();
