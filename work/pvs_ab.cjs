// A/B of the map PVS (models/valorant/maps/<map>/pvs.json): the SAME frame rendered with the PVS culling on and off, from random
// walkable positions (a nav node jittered up to 1.5 m inside its cell; eye 1.1 / 1.75 / 2.4 m) and random looks, pixel diff of the
// two framebuffers (read back in one JS task, so no bot or effect moves between them). A view with differing pixels = a chunk the PVS
// culled that the player could see. Also reports the triangles drawn with / without.
//   node work/pvs_ab.cjs <map> [views=120] [threshold=24]       exit code 1 if any view differs by more than MAXPX (default 0) pixels
//   env: MAXPX=0  REPLAY=<fails.json from an earlier run: re-test exactly those views>  HEADLESS=1  PLAYWRIGHT=<path>  OUTDIR=<dir for diff images, default work/validation>  CHROME=0  W=1600 H=900
// Needs a real GPU like work/gen_pvs.cjs. Diff images: red = pixel differs, rest = the unculled frame darkened.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = path.join(__dirname, '..');
function findPlaywright() {
  if (process.env.PLAYWRIGHT) return process.env.PLAYWRIGHT;
  const npx = path.join(process.env.HOME || '', '.npm', '_npx');
  try { for (const d of fs.readdirSync(npx)) { const q = path.join(npx, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } } catch (e) {}
  return 'playwright';
}
const { chromium } = require(findPlaywright());
const MAP = process.argv[2], N = +process.argv[3] || 120, THR = +process.argv[4] || 24, MAXPX = +(process.env.MAXPX || 0);
if (!MAP) { console.error('usage: node work/pvs_ab.cjs <map> [views] [threshold]'); process.exit(2); }
const OUTDIR = process.env.OUTDIR || path.join(__dirname, 'validation');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const browser = await chromium.launch({ ...(process.env.CHROME === '0' ? {} : { channel: 'chrome' }), headless: !!process.env.HEADLESS });
  const page = await (await browser.newContext({ viewport: { width: +process.env.W || 1600, height: +process.env.H || 900 }, deviceScaleFactor: 1 })).newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message)); page.on('console', m => { if (/pvs/i.test(m.text())) console.log('console:', m.text()); });
  await page.goto(url); await page.waitForTimeout(4000);
  const E = s => page.evaluate(x => window.__xe(x), s);
  await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
  await page.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 300000 });
  await page.waitForTimeout(4000);
  const has = await E('!!NM.current.pvs'); console.log('map', MAP, 'pvs loaded:', has, has ? 'cells ' + (await E('NM.current.pvs.cells.size')) : '');
  if (!has) { console.error('no usable pvs.json (missing or stale): nothing to compare'); process.exit(1); }
  fs.mkdirSync(OUTDIR, { recursive: true });
  let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  let bad = 0, over = 0, sumOn = 0, sumOff = 0, inCell = 0; const worst = [];
  const replay = process.env.REPLAY ? JSON.parse(fs.readFileSync(process.env.REPLAY, 'utf8')) : null, fails = [], total = replay ? replay.length : N;
  for (let i = 0; i < total; i++) {
    let pos, yaw, pitch, eyeH;
    if (replay) ({ pos, yaw, pitch, eyeH } = replay[i]);
    else { /* a point on the segment between a nav node and a neighbouring node (< 2.6 m, same floor): walkable, and not where the cell's own nodes were sampled */ pos = await E(`(()=>{const n=NM.current.nav.nodes,a=n[Math.floor(${rnd()}*n.length)],nb=n.filter(b=>b!==a&&Math.abs(b[1]-a[1])<0.4&&Math.hypot(b[0]-a[0],b[2]-a[2])<2.6),b=nb.length?nb[Math.floor(${rnd()}*nb.length)]:a,t=${rnd()};return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]})()`); yaw = rnd() * 6.283; pitch = (rnd() - 0.5) * 0.6; eyeH = [1.1, 1.75, 1.75, 2.4][Math.floor(rnd() * 4)]; }
    await E(`player.x=${pos[0]};player.z=${pos[2]};player.y=${pos[1]};yaw=${yaw};pitch=${pitch}`); await page.waitForTimeout(250);
    const r = await E(`(()=>{
      const gl=renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
      const c0=camera.position.clone();camera.position.set(${pos[0]},${pos[1]}+${eyeH},${pos[2]});camera.updateMatrixWorld(true);
      const grab=()=>{renderer.render(scene,camera);const px=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);return px};
      NM_PVS.on=true;const A=grab(),trA=renderer.info.render.triangles,has=!!nmPvsBits(NM.current,camera);
      NM_PVS.on=false;const B=grab(),trB=renderer.info.render.triangles;NM_PVS.on=true;
      let d=0;const mask=new Uint8ClampedArray(W*H*4);for(let k=0;k<A.length;k+=4){const dd=Math.abs(A[k]-B[k])+Math.abs(A[k+1]-B[k+1])+Math.abs(A[k+2]-B[k+2]);if(dd>${THR}){d++;mask[k]=255;mask[k+3]=255}else{mask[k]=B[k]>>2;mask[k+1]=B[k+1]>>2;mask[k+2]=B[k+2]>>2;mask[k+3]=255}}
      camera.position.copy(c0);let png=null;if(d>0){const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(new ImageData(mask,W,H),0,0);png=c.toDataURL('image/png');}
      return {d,trA,trB,has,png};})()`);
    sumOn += r.trA; sumOff += r.trB; if (r.has) inCell++;
    if (r.d > 0) { bad++; fails.push({ pos, yaw, pitch, eyeH, px: r.d }); if (r.d > MAXPX) over++; worst.push([r.d, i, pos.map(v => +v.toFixed(1)), +yaw.toFixed(2), eyeH]); if (r.d > 20) fs.writeFileSync(path.join(OUTDIR, `pvs_ab_${MAP}_${i}.png`), Buffer.from(r.png.split(',')[1], 'base64')); }
  }
  fs.writeFileSync(path.join(OUTDIR, `pvs_ab_${MAP}_fails.json`), JSON.stringify(fails));
  worst.sort((a, b) => b[0] - a[0]);
  console.log(`views ${total}: in a PVS cell ${inCell}; views with any differing pixel ${bad} (${(100 * bad / total).toFixed(1)} %), above MAXPX=${MAXPX}: ${over}; triangles ${(sumOn / total / 1e6).toFixed(2)} M with the PVS vs ${(sumOff / total / 1e6).toFixed(2)} M without (${(100 * (1 - sumOn / sumOff)).toFixed(0)} % fewer)`);
  console.log('worst [px, view, pos, yaw, eyeH]:', JSON.stringify(worst.slice(0, 8)));
  await browser.close(); srv.close(); process.exit(over ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
