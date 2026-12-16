// Original additive FX sprite textures for Valorstrike (CC0, written by this script; no external art).
// Writes three small RGBA PNGs into assets/fx/duelist/ (the folder dfxTexGet loads from):
//   vs_spark.png  64x64   sharp 8-ray impact spark with a white-hot core
//   vs_ring.png   128x128 thin shock ring with soft glow and tick marks
//   vs_rune.png   128x128 arcane rune disc: double ring, hexagram, vertex diamonds
// Run: node work/gen_vs_fx_sprites.cjs
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const OUT = path.join(__dirname, '..', 'assets', 'fx', 'duelist');

function crcTable() { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; }
const CRC = crcTable();
function crc32(buf) { let c = -1; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, c]); }
function encodePng(w, h, rgba) {
  const stride = w * 4 + 1, raw = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) { raw[y * stride] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * stride + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sat = (v) => clamp(v, 0, 1);
function segDist(px, py, ax, ay, bx, by) { const vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay, L = vx * vx + vy * vy || 1, t = clamp((wx * vx + wy * vy) / L, 0, 1), dx = px - (ax + vx * t), dy = py - (ay + vy * t); return Math.hypot(dx, dy); }

function spark() { // 64x64
  const w = 64, h = 64, px = new Uint8Array(w * h * 4), cx = 31.5, cy = 31.5;
  const rays = []; for (let i = 0; i < 8; i++) rays.push({ a: i * Math.PI / 4 + 0.08, len: i % 2 ? 19 : 29, wid: i % 2 ? 1.0 : 1.5 });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy); let a = Math.pow(Math.max(0, 1 - r / 9), 2.1) * 1.25; // core
    for (const q of rays) { const u = dx * Math.cos(q.a) + dy * Math.sin(q.a), v = Math.abs(-dx * Math.sin(q.a) + dy * Math.cos(q.a)); if (u > 0 && u < q.len) { const ww = q.wid * (1 - u / q.len * 0.82) + 0.18; a += Math.exp(-(v * v) / (ww * ww)) * Math.pow(1 - u / q.len, 1.4) * 0.95; } }
    a += Math.exp(-Math.pow((r - 22) / 7, 2)) * 0.10; // faint halo
    const al = Math.round(sat(a) * 255), i = (y * w + x) * 4; px[i] = 255; px[i + 1] = 252; px[i + 2] = 240; px[i + 3] = al;
  }
  return { w, h, px };
}
function ring() { // 128x128
  const w = 128, h = 128, px = new Uint8Array(w * h * 4), cx = 63.5, cy = 63.5;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    let a = Math.exp(-Math.pow((r - 50) / 2.6, 2)) * 0.95 + Math.exp(-Math.pow((r - 50) / 10, 2)) * 0.22;
    a *= 0.82 + 0.18 * Math.cos(ang * 12); // 12 soft dashes
    a += Math.exp(-Math.pow((r - 49.2) / 0.9, 2)) * 0.35 * (0.5 + 0.5 * Math.cos(ang * 24 + 0.3));
    a += Math.pow(Math.max(0, 1 - r / 12), 2) * 0.25; // faint centre flash
    const al = Math.round(sat(a) * 255), i = (y * w + x) * 4; px[i] = 235; px[i + 1] = 250; px[i + 2] = 255; px[i + 3] = al;
  }
  return { w, h, px };
}
function rune() { // 128x128
  const w = 128, h = 128, px = new Uint8Array(w * h * 4), cx = 63.5, cy = 63.5, segs = [], R = 53, R2 = 44;
  const N = 40; for (let i = 0; i < N; i++) { if (i % 5 === 4) continue; const a0 = i / N * Math.PI * 2, a1 = (i + 0.72) / N * Math.PI * 2; segs.push([cx + Math.cos(a0) * R, cy + Math.sin(a0) * R, cx + Math.cos(a1) * R, cy + Math.sin(a1) * R, 1.35]); }
  for (let i = 0; i < 24; i += 2) { const a0 = i / 24 * Math.PI * 2, a1 = (i + 1) / 24 * Math.PI * 2; segs.push([cx + Math.cos(a0) * R2, cy + Math.sin(a0) * R2, cx + Math.cos(a1) * R2, cy + Math.sin(a1) * R2, 0.8]); }
  const tri = (off) => { const p = []; for (let i = 0; i < 3; i++) { const a = off + i * Math.PI * 2 / 3; p.push([cx + Math.cos(a) * 37, cy + Math.sin(a) * 37]); } for (let i = 0; i < 3; i++) segs.push([p[i][0], p[i][1], p[(i + 1) % 3][0], p[(i + 1) % 3][1], 1.0]); };
  tri(-Math.PI / 2); tri(Math.PI / 2);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, x0 = cx + Math.cos(a) * R, y0 = cy + Math.sin(a) * R, tx = -Math.sin(a), ty = Math.cos(a), nx = Math.cos(a), ny = Math.sin(a); segs.push([x0 + tx * 3.2, y0 + ty * 3.2, x0 + nx * 4.2, y0 + ny * 4.2, 0.8], [x0 + nx * 4.2, y0 + ny * 4.2, x0 - tx * 3.2, y0 - ty * 3.2, 0.8], [x0 - tx * 3.2, y0 - ty * 3.2, x0 - nx * 3.0, y0 - ny * 3.0, 0.8], [x0 - nx * 3.0, y0 - ny * 3.0, x0 + tx * 3.2, y0 + ty * 3.2, 0.8]); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy); let a = Math.pow(Math.max(0, 1 - r / 10), 2) * 0.55;
    for (const s of segs) { const d = segDist(x + 0.5, y + 0.5, s[0], s[1], s[2], s[3]); if (d < 4) a += Math.exp(-(d * d) / (s[4] * s[4])) + Math.exp(-(d * d) / 14) * 0.18; }
    a += Math.exp(-Math.pow((r - R) / 7, 2)) * 0.10;
    const al = Math.round(sat(a) * 255), i = (y * w + x) * 4; px[i] = 236; px[i + 1] = 238; px[i + 2] = 255; px[i + 3] = al;
  }
  return { w, h, px };
}
for (const [name, fn] of [['vs_spark.png', spark], ['vs_ring.png', ring], ['vs_rune.png', rune]]) {
  const { w, h, px } = fn(), buf = encodePng(w, h, px), out = path.join(OUT, name);
  fs.writeFileSync(out, buf); console.log(name, w + 'x' + h, buf.length + ' bytes');
}
