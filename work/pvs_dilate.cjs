// Union every PVS cell's chunk set (and y range) with its 8 neighbouring cells: a player standing near a cell edge is covered by the
// sets of the cells around it, which is what makes the A/B check (work/pvs_ab.cjs) come out clean.
//   node work/pvs_dilate.cjs <in.json> <out.json>
const fs = require('node:fs');
const [inp, out] = process.argv.slice(2);
if (!inp || !out) { console.error('usage: node work/pvs_dilate.cjs <in.json> <out.json>'); process.exit(2); }
const J = JSON.parse(fs.readFileSync(inp, 'utf8')), src = {};
for (const k in J.cells) src[k] = { ...J.cells[k], b: Buffer.from(J.cells[k].bits, 'base64') };
const cells = {}; let sum0 = 0, sum1 = 0;
for (const k in src) {
  const [ix, iz] = k.split(',').map(Number), b = Buffer.from(src[k].b); let ymin = src[k].ymin, ymax = src[k].ymax;
  const R = +process.env.RADIUS || 1; // RADIUS=2: 24 neighbours, for maps whose A/B check shows missing chunks (Icebox)
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    const n = src[(ix + dx) + ',' + (iz + dz)]; if (!n) continue;
    for (let i = 0; i < b.length; i++) b[i] |= n.b[i];
    ymin = Math.min(ymin, n.ymin); ymax = Math.max(ymax, n.ymax);
  }
  let cnt = 0; for (const v of b) { let x = v; while (x) { cnt += x & 1; x >>= 1; } }
  cells[k] = { ymin, ymax, cnt, bits: b.toString('base64') }; sum0 += src[k].cnt; sum1 += cnt;
}
fs.writeFileSync(out, JSON.stringify({ ...J, cells }));
const n = Object.keys(cells).length; console.log(`dilated ${n} cells: mean set ${(sum0 / n).toFixed(0)} -> ${(sum1 / n).toFixed(0)} of ${J.nC}`);
