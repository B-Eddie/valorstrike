// Timed ability shots: cast one ability per key, then take a burst of shots across its whole timeline so
// windups (2 s Orbital Strike, 1.2 s Rolling Thunder) are captured instead of sampled at a fixed offset.
// usage: node work/ability_timed_shots.cjs Astra,Breach ; env SHOTS=dir (default work/validation/visual/timed)
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = '/Users/eddieb/Coding_Projects/valorstrike';
function fp() { const n = path.join(process.env.HOME || '', '.npm', '_npx'); for (const d of fs.readdirSync(n)) { const q = path.join(n, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } return 'playwright'; }
const { chromium } = require(fp());
const AGS = process.argv[2].split(','), SH = process.env.SHOTS || path.join(ROOT, 'work/validation/visual/timed');
fs.mkdirSync(SH, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.bin': 'application/octet-stream', '.gltf': 'model/gltf+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
// burst times: 0.25 s (windup), then every 0.75 s for 5 s — covers a 2 s windup + 3 s effect.
const BURST = [250, 1000, 1750, 2500, 3250, 4000, 5000];
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')); }
    const f = path.join(ROOT, u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch({ channel: 'chrome', headless: false });
  const snap = `JSON.stringify({ch:[J.c,J.q,J.e,J.ult],sm:J.smokes.length,zn:J.zones.length,fx:(J.a18fx||[]).map(e=>e.kind).join(','),sc:scene.children.length,eq:J.eq?J.eq.st+':'+J.eq.k:null})`;
  for (const ag of AGS) {
    const pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    let cur = 'load';
    pg.on('pageerror', e => console.log('ERR[' + ag + ' ' + cur + ']', e.message.slice(0, 160)));
    await pg.goto(url); await pg.waitForTimeout(3500);
    const E = s => pg.evaluate(x => window.__xe(x), s);
    await E(`J.pick='${ag}';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
    try { await pg.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 200000 }); }
    catch (e) { console.log('LOADFAIL', ag); await pg.context().close(); continue; }
    await pg.waitForTimeout(3500);
    await E('drag=true;FV.buy=0;player.hp=100;FV.cr=9000;pause=function(){};');
    const home = await E('[player.x,player.y,player.z]');
    for (const k of ['c', 'q', 'e', 'x']) {
      cur = k;
      // fresh state per cast: full charges, no leftover effect from the previous key
      await E(`player.x=${home[0]};player.y=${home[1]};player.z=${home[2]};player.vx=0;player.vz=0;player.hp=100;J.eq=null;J.dash=null;try{J.a18fx=[]}catch(e){};try{if(J.a18){J.a18.gear=0;J.a18.od=0}}catch(e){};J.c=2;J.q=2;J.e=2;J.cd.c=0;J.cd.q=0;J.cd.e=0;J.ult=99;` + `bots.forEach((b,i)=>{b.alive=true;b.hp=100;b.g.position.set(player.x-Math.sin(yaw)*(9+i*3),player.y,player.z-Math.cos(yaw)*(9+i*3))});`);
      await pg.waitForTimeout(400);
      await pg.evaluate(async (c) => { const kk = d => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, key: c.slice(3).toLowerCase(), bubbles: true })); kk(1); await new Promise(r => setTimeout(r, 90)); kk(0); }, 'Key' + k.toUpperCase());
      // FIRE after the cast: several abilities (Breach Fault Line / Rolling Thunder, Raze satchels) only
      // release on the fire event, so a key press alone leaves them in the windup. Charge 0.7-1.9 s.
      pg.evaluate((c) => { const cv = window.__xe('renderer.domElement'); setTimeout(() => cv.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true, cancelable: true })), 700); setTimeout(() => cv.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })), 1900); }).catch(() => {});
      const t0 = Date.now();
      for (let i = 0; i < BURST.length; i++) {
        const wait = BURST[i] - (Date.now() - t0); if (wait > 0) await pg.waitForTimeout(wait);
        const st = await E(snap);
        await pg.screenshot({ path: `${SH}/${ag.replace('/', '')}_${k}_${i}.jpg`, type: 'jpeg', quality: 82 }).catch(() => {});
        console.log(ag, k, i, BURST[i] + 'ms', st);
      }
      await E('try{xCancelAll&&xCancelAll()}catch(e){};true').catch(() => {});
      await pg.keyboard.press('Escape').catch(() => {});
      await pg.waitForTimeout(300);
    }
    await pg.context().close();
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
