// Pixel A/B of a map with and without an overlay of changed map files (e.g. the output of work/simplify_map_assets.cjs), in ONE Chrome process:
// phase A1 = installed files, phase B = installed files with the overlay dir on top, phase A2 = installed again (A1 vs A2 = the noise floor of
// two separate page loads). The same N views (seeded random nav-node positions / looks, as work/pvs_ab.cjs) are rendered in each phase, pixels
// read back with readPixels and stored deflated; then A1-vs-B and A1-vs-A2 are compared (pixel differs when |dR|+|dG|+|dB| > THR).
//   node work/simplify_ab.cjs <map> <overlayDir> [views=100] [outdir]     env: THR=24 W=1600 H=900 HEADLESS=1 CHROME=0 PLAYWRIGHT=<path> DUMP=1 (only print the chunk list signature)
// Writes <outdir>/ab_<map>_worst_{A,B,D}_<k>.png (A1 frame, B frame, diff) for the 2 worst views and prints max / mean differing pixels, triangles per view.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), zlib = require('node:zlib');
const ROOT = path.join(__dirname, '..');
function findPlaywright() {
  if (process.env.PLAYWRIGHT) return process.env.PLAYWRIGHT;
  const npx = path.join(process.env.HOME || '', '.npm', '_npx');
  try { for (const d of fs.readdirSync(npx)) { const q = path.join(npx, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } } catch (e) {}
  return 'playwright';
}
const { chromium } = require(findPlaywright());
const MAP = process.argv[2], OVER = process.argv[3], N = +process.argv[4] || 100, OUT = process.argv[5] || '/tmp/simplify_ab', THR = +(process.env.THR || 24);
if (!MAP || !OVER) { console.error('usage: node work/simplify_ab.cjs <map> <overlayDir> [views] [outdir]'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
let overlay = null;
const prefix = '/models/valorant/maps/' + MAP + '/';
function png(W, H, rgba) { // minimal RGBA PNG encoder
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + (H - 1 - y) * W * 4, W * 4).copy(raw, y * (W * 4 + 1) + 1); } // GL rows are bottom-up
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 3 })), chunk('IEND', Buffer.alloc(0))]);
}
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')); }
    let f = path.join(ROOT, u);
    if (overlay && u.startsWith(prefix)) { const o = path.join(overlay, u.slice(prefix.length)); if (!u.slice(prefix.length).includes('/') && fs.existsSync(o)) f = o; }
    if (!f.startsWith(ROOT) && !(overlay && f.startsWith(overlay)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const browser = await chromium.launch({ ...(process.env.CHROME === '0' ? {} : { channel: 'chrome' }), headless: !!process.env.HEADLESS });
  const W = +process.env.W || 1600, H = +process.env.H || 900;
  async function phase(name, ov) {
    overlay = ov;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), page = await ctx.newPage();
    page.on('pageerror', e => console.log('PAGEERR', e.message)); page.on('console', m => { if (/pvs|stale/i.test(m.text())) console.log(name, 'console:', m.text()); });
    await page.goto(url); await page.waitForTimeout(4000);
    const E = s => page.evaluate(x => window.__xe(x), s);
    await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
    await page.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 300000 });
    await page.waitForTimeout(4000);
    const info = await E(`(()=>{const L=NM.current.scene.userData.nmChunks;return {pvs:!!NM.current.pvs,sig:nmPvsSig(L),nC:L.length,list:L.map(c=>[c.name,c.n||0,Math.round(c.userData.nmChunk.c.x*10)])}})()`);
    console.log(name, 'pvs loaded', info.pvs, 'sig', info.sig, 'chunks', info.nC);
    fs.writeFileSync(path.join(OUT, `chunks_${MAP}_${name}.json`), JSON.stringify(info));
    if (process.env.DUMP) { await ctx.close(); return { info }; }
    if (process.env.PROBE) { console.log(JSON.stringify(await E(`(()=>{const o=[];scene.traverse(x=>{if(x.isMesh&&x.material&&!Array.isArray(x.material)&&x.material.isShaderMaterial&&x.material.uniforms)o.push([x.name,x.parent&&x.parent.name,Object.keys(x.material.uniforms).filter(k=>/time|t$/i.test(k)).join(',')])});return {sh:o.slice(0,40),n:o.length,cam:camera.children.map(c=>c.name+':'+c.type),sc:scene.children.slice(0,60).map(c=>c.name+':'+c.type)}})()`))); await ctx.close(); return { info }; }
    await E('NM_PVS.on=false'); // PVS bits are per chunk list: compare with every chunk drawn in all phases
    let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const frames = [], tris = [];
    for (let i = 0; i < N; i++) {
      const pos = await E(`(()=>{const n=NM.current.nav.nodes,a=n[Math.floor(${rnd()}*n.length)],nb=n.filter(b=>b!==a&&Math.abs(b[1]-a[1])<0.4&&Math.hypot(b[0]-a[0],b[2]-a[2])<2.6),b=nb.length?nb[Math.floor(${rnd()}*nb.length)]:a,t=${rnd()};return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]})()`);
      const yaw = rnd() * 6.283, pitch = (rnd() - 0.5) * 0.6, eyeH = [1.1, 1.75, 1.75, 2.4][Math.floor(rnd() * 4)];
      await E(`player.x=${pos[0]};player.z=${pos[2]};player.y=${pos[1]};yaw=${yaw};pitch=${pitch}`); await page.waitForTimeout(250);
      const r = await E(`(()=>{scene.traverse(x=>{if(x.isMesh&&x.material&&x.material.isShaderMaterial&&x.material.uniforms&&x.material.uniforms.uT)x.visible=false});camera.children.forEach(c=>c.visible=false);bots.forEach(b=>{for(const k in b){const v=b[k];if(v&&v.isObject3D)v.visible=false}});/* spawn barriers (animated, uniform uT) and the viewmodel: time-varying, not map geometry */const gl=renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,c0=camera.position.clone();camera.position.set(${pos[0]},${pos[1]}+${eyeH},${pos[2]});camera.updateMatrixWorld(true);
        renderer.render(scene,camera);const px=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);const tr=renderer.info.render.triangles;camera.position.copy(c0);
        let s='';const CH=0x8000;for(let k=0;k<px.length;k+=CH)s+=String.fromCharCode.apply(null,px.subarray(k,k+CH));return {W,H,tr,b:btoa(s)}})()`);
      tris.push(r.tr); frames.push(zlib.deflateSync(Buffer.from(r.b, 'base64'), { level: 1 }));
      if (i % 25 === 24) console.log(name, 'view', i + 1);
    }
    await ctx.close(); return { info, frames, tris };
  }
  const A1 = await phase('A1', null), B = await phase('B', OVER), A2 = await phase('A2', null);
  console.log('chunks A1', A1.info.nC, 'B', B.info.nC, '(the plan re-splits groups by triangle totals; pvs.json of A1 does not fit B)');
  if (process.env.DUMP) { await browser.close(); srv.close(); return; }
  const cmp = (X, Y, M) => { const out = []; for (let i = 0; i < N; i++) { const a = zlib.inflateSync(X.frames[i]), b = zlib.inflateSync(Y.frames[i]); let d = 0, m = M ? zlib.inflateSync(M.frames[i]) : null; for (let k = 0; k < a.length; k += 4) if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > THR && !(m && Math.abs(a[k] - m[k]) + Math.abs(a[k + 1] - m[k + 1]) + Math.abs(a[k + 2] - m[k + 2]) > THR)) d++; out.push(d); } return out; };
  const dB = cmp(A1, B), dN = cmp(A1, A2), dBm = cmp(A1, B, A2), st = a => `max ${Math.max(...a)} mean ${(a.reduce((s, v) => s + v, 0) / a.length).toFixed(1)} views>0 ${a.filter(v => v > 0).length}`;
  console.log('A1 vs B (simplified):', st(dB)); console.log('A1 vs B outside pixels that differ A1 vs A2:', st(dBm)); console.log('A1 vs A2 (noise floor):', st(dN));
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  console.log(`triangles/view mean A1 ${(mean(A1.tris) / 1e6).toFixed(3)}M B ${(mean(B.tris) / 1e6).toFixed(3)}M A2 ${(mean(A2.tris) / 1e6).toFixed(3)}M; max drop per view ${Math.max(...A1.tris.map((t, i) => t - B.tris[i]))}`);
  const order = dB.map((d, i) => [d, i]).sort((a, b) => b[0] - a[0]).slice(0, 2);
  for (const [d, i] of order) {
    const a = zlib.inflateSync(A1.frames[i]), b = zlib.inflateSync(B.frames[i]), m = new Uint8ClampedArray(a.length);
    for (let k = 0; k < a.length; k += 4) { const dd = Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]); if (dd > THR) { m[k] = 255; m[k + 3] = 255; } else { m[k] = a[k] >> 2; m[k + 1] = a[k + 1] >> 2; m[k + 2] = a[k + 2] >> 2; m[k + 3] = 255; } }
    for (const [tag, buf] of [['A', a], ['B', b], ['D', m]]) fs.writeFileSync(path.join(OUT, `ab_${MAP}_view${i}_${tag}.png`), png(W, H, new Uint8Array(buf.buffer, buf.byteOffset, buf.length)));
    console.log(`worst view ${i}: ${d} px -> ${OUT}/ab_${MAP}_view${i}_{A,B,D}.png`);
  }
  fs.writeFileSync(path.join(OUT, `ab_${MAP}_result.json`), JSON.stringify({ dB, dN, trA1: A1.tris, trB: B.tris, trA2: A2.tris }));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
