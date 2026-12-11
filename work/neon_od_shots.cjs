// Neon Overdrive pose shots: boots Neon, casts X (fresh page), then sets XOD hand point / roll at runtime, screenshots each
// and prints the hand's screen position (NDC) plus whether the hand follows the target (pose sanity).
// usage: node work/neon_od_shots.cjs
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = '/Users/eddieb/Coding_Projects/valorstrike';
function fp() { const n = path.join(process.env.HOME || '', '.npm', '_npx'); for (const d of fs.readdirSync(n)) { const q = path.join(n, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } return 'playwright'; }
const { chromium } = require(fp());
const SH = 'work/validation/visual/neon_od'; fs.mkdirSync(SH, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.bin': 'application/octet-stream', '.gltf': 'model/gltf+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const CAND = [
  ['h_roll0', 0, [0.13, -0.16, -0.5]],
  ['h_roll90', Math.PI / 2, [0.13, -0.16, -0.5]],
  ['h_roll180', Math.PI, [0.13, -0.16, -0.5]],
  ['h_roll270', -Math.PI / 2, [0.13, -0.16, -0.5]],
  ['lo_roll0', 0, [0.09, -0.26, -0.46]],
  ['lo_roll180', Math.PI, [0.09, -0.26, -0.46]],
];
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch({ channel: 'chrome', headless: false });
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  pg.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
  await pg.goto(url); await pg.waitForTimeout(3500); const E = (s) => pg.evaluate((x) => window.__xe(x), s);
  await E(`J.pick='Neon';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
  await pg.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 200000 });
  await pg.waitForTimeout(4000);
  await E(`FV.buy=0;player.hp=100;pause=function(){};try{paused=false}catch(e){};J.ult=99;J.cd.x=0;J.a18.od=0;J.eq=null;pitch=0.30;true`);
  await pg.mouse.click(640, 360);
  await pg.evaluate(async () => { const kk = (d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyX', key: 'x', bubbles: true })); kk(1); await new Promise((r) => setTimeout(r, 90)); kk(0); });
  await pg.waitForTimeout(800);
  const proj = `(()=>{try{const R=XAF.rig.Neon;R.sc.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const P=n=>{const o=R.sc.getObjectByName(n);if(!o)return null;const v=o.getWorldPosition(new THREE.Vector3()).project(camera);return [+v.x.toFixed(2),+v.y.toFixed(2)];};
    const w=n=>{const o=R.sc.getObjectByName(n);const v=o.getWorldPosition(new THREE.Vector3());return [+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)];};
    const X=window.xOdFP.XOD;return JSON.stringify({last:XAF.last&&XAF.last.set+'/'+XAF.last.ph,err:X.err,mode:XAF.mode,hand:P('R_Hand'),m1:P('R_Middle1'),tip:P('R_Middle3'),elb:P('R_Elbow'),handW:w('R_Hand'),w:+X.w.toFixed(2),od:+(J.a18&&J.a18.od||0).toFixed(1),gun:gun.visible});}catch(e){return 'err '+e.message}})()`;
  for (const [name, roll, h] of CAND) {
    await E(`(()=>{const X=window.xOdFP.XOD;X.roll=${roll};X.h=[${h.join(',')}];X.w=1;return true})()`);
    await pg.waitForTimeout(300);
    console.log(name, await E(proj));
    await pg.screenshot({ path: `${SH}/n_${name}.png` });
    await pg.screenshot({ path: `${SH}/n_${name}_zoom.png`, clip: { x: 560, y: 40, width: 700, height: 660 } });
  }
  // fire one beam for the look (origin must be the palm)
  await E(`(()=>{const X=window.xOdFP.XOD;X.roll=Math.PI;X.h=[0.13,-0.16,-0.5];return true})()`);
  await pg.waitForTimeout(250);
  await pg.evaluate(() => { const cv = window.__xe('renderer.domElement'); cv.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true, cancelable: true })); });
  await pg.waitForTimeout(380);
  console.log('beam', await E(proj));
  await pg.screenshot({ path: `${SH}/n_beam.png` });
  await pg.evaluate(() => { const cv = window.__xe('renderer.domElement'); cv.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true, cancelable: true })); });
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: `${SH}/n_beam_off.png` });
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
