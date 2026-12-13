// usage: node work/lobby_home_probe.cjs -> work/validation/visual/home_<w>.jpg
// Frames the lobby (the page's home screen) so the VALORANT client look is judged from pictures, not from the CSS.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = '/Users/eddieb/Coding_Projects/valorstrike';
function fp() { const n = path.join(process.env.HOME || '', '.npm', '_npx'); for (const d of fs.readdirSync(n)) { const q = path.join(n, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } return 'playwright'; }
const { chromium } = require(fp());
const OUT = process.env.SHOTS || path.join(ROOT, 'work/validation/visual');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ channel: 'chrome', headless: false });
  for (const [w, h] of (process.env.VPS || '1280x720,1920x1080').split(',').map((s) => s.split('x').map(Number))) {
    const pg = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
    pg.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 160)));
    pg.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 160)); });
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html');
    try { await pg.waitForFunction(() => { const c = document.getElementById('xAgent'); return c && c.width > 2 && document.getElementById('lobby') && document.getElementById('lobby').offsetHeight > 100; }, null, { timeout: 30000 }); } catch (e) { console.log('warn: agent canvas not ready'); }
    await pg.waitForTimeout(7000);
    await pg.screenshot({ path: path.join(OUT, 'home_' + w + '.jpg'), type: 'jpeg', quality: 90 });
    // the home page scrolled to the bottom (the old page was a landing with a long mode list) and the Play panel
    await pg.evaluate(() => { const q = document.getElementById('xQueue'); q.hidden = false; });
    await pg.waitForTimeout(600);
    await pg.screenshot({ path: path.join(OUT, 'home_' + w + '_queue.jpg'), type: 'jpeg', quality: 90 });
    await pg.evaluate(() => { document.getElementById('xQueue').hidden = true; window.scrollTo(0, document.body.scrollHeight); });
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(OUT, 'home_' + w + '_bottom.jpg'), type: 'jpeg', quality: 90 });
    console.log('shot', w);
    await pg.context().close();
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
