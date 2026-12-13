// Neon Overdrive pose tuning: one Chrome session, fresh page, HUD hidden, aim at the sky; sets XOD pose values at runtime,
// screenshots each candidate and prints the hand / fingertip screen positions (NDC) so the pose can be judged numerically.
// usage: node work/neon_od_tune.cjs
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = '/Users/eddieb/Coding_Projects/valorstrike';
function fp() { const n = path.join(process.env.HOME || '', '.npm', '_npx'); for (const d of fs.readdirSync(n)) { const q = path.join(n, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } return 'playwright'; }
const { chromium } = require(fp());
const SH = 'work/validation/visual/neon_od'; fs.mkdirSync(SH, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.bin': 'application/octet-stream', '.gltf': 'model/gltf+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const CAND = [
  ['p1', 0, [0.135, -0.2, -0.5]],
  ['p2', Math.PI, [0.135, -0.2, -0.5]],
  ['p3', 0, [0.11, -0.28, -0.45]],
  ['p4', Math.PI, [0.11, -0.28, -0.45]],
  ['p5', Math.PI / 2, [0.16, -0.16, -0.46]],
  ['p6', -Math.PI / 2, [0.16, -0.16, -0.46]],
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
  await E(`FV.buy=0;player.hp=100;pause=function(){};try{paused=false}catch(e){};J.ult=99;J.cd.x=0;J.a18.od=0;J.eq=null;pitch=0.42;true`);
  await pg.mouse.click(640, 360);
  await pg.evaluate(async () => { const kk = (d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyX', key: 'x', bubbles: true })); kk(1); await new Promise((r) => setTimeout(r, 90)); kk(0); });
  await pg.waitForTimeout(900);
  const proj = `(()=>{try{const R=XAF.rig.Neon;R.sc.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const P=n=>{const o=R.sc.getObjectByName(n);if(!o)return null;const v=o.getWorldPosition(new THREE.Vector3()).project(camera);return [+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3)];};
    return JSON.stringify({last:XAF.last&&XAF.last.set+'/'+XAF.last.ph+'/'+XAF.last.clip,err:XOD&&XOD.err,mode:XAF.mode,hand:P('R_Hand'),m1:P('R_Middle1'),tip:P('R_Middle3'),elb:P('R_Elbow'),roll:window.xOdFP.XOD.roll,h:window.xOdFP.XOD.K[1].h,w:+window.xOdFP.XOD.w.toFixed(2)});}catch(e){return 'err '+e.message}})()`;
  const SCAN = [
    ['h05', 'FP_Guide_S0_E_Hawk_Equip', 0.5], ['h075', 'FP_Guide_S0_E_Hawk_Equip', 0.75],
    ['c25', 'FP_Guide_S0_E_Hawk_Cast', 0.25], ['c45', 'FP_Guide_S0_E_Hawk_Cast', 0.45],
    ['g50', 'FP_Killjoy_S0_4_Grenade_Equip', 0.5], ['g90', 'FP_Killjoy_S0_4_Grenade_Equip', 0.9],
    ['s50', 'FP_Thorne_S0_Q_Self_Cast', 0.5], ['r70', 'FP_Thorne_S0_X_Resurrect_Activate', 0.7],
  ];
  for (const [name, clip, u] of SCAN) {
    await E(`(()=>{const X=window.xOdFP.XOD;X.roll=0;X.base=${JSON.stringify(clip)};X.K=[[0,${u}],[1,${u}]];X.w=1;return true})()`);
    await pg.waitForTimeout(300);
    console.log(name, clip, u, await E(proj));
    await pg.screenshot({ path: `${SH}/s_${name}.png` });
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
