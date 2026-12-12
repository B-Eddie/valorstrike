// usage: node work/hud_live_probe.cjs -> work/validation/visual/hud_live_<agent>.jpg
// Screenshots the real ability bar (bottom) and the buy/tool icons in a live offline match, one per agent, so the
// glyphs are judged at HUD size rather than as a sheet.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = '/Users/eddieb/Coding_Projects/valorstrike';
function fp() { const n = path.join(process.env.HOME || '', '.npm', '_npx'); for (const d of fs.readdirSync(n)) { const q = path.join(n, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } return 'playwright'; }
const { chromium } = require(fp());
const OUT = process.env.SHOTS || path.join(ROOT, 'work/validation/visual');
const AGS = (process.env.AGS || 'Jett,Astra,Omen,KAY/O,Veto').split(',');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ channel: 'chrome', headless: false });
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  pg.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 160)));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html'); await pg.waitForTimeout(3500);
  const E = (s) => pg.evaluate((x) => window.__xe(x), s);
  await E(`J.pick='Jett';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
  await pg.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 200000 });
  await pg.waitForTimeout(3500);
  await E('pause=function(){};FV.buy=0;player.hp=100;1');
  for (const ag of AGS) {
    await E(`J.pick=${JSON.stringify(ag)};xAbIcons();1`);
    await pg.waitForTimeout(500);
    const box = await pg.evaluate(() => { const ab = document.querySelector('#game .x-ab'); const r = ab.getBoundingClientRect(); return { x: Math.max(0, r.x - 14), y: Math.max(0, r.y - 10), width: Math.min(1280, r.width + 28), height: Math.min(720, r.height + 20) }; });
    await pg.screenshot({ path: path.join(OUT, 'hud_live_' + ag.replace('/', '') + '.jpg'), type: 'jpeg', quality: 92, clip: box });
    console.log(ag, 'bar', JSON.stringify(box));
  }
  await pg.context().close(); await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
