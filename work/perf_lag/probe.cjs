// Quick probe: offline DM in real Chromium (SwiftShader), idle then gunfight.
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(__dirname, 'pw', 'node_modules', 'playwright'));
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.cjs': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
function serve() {
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'max-age=3600' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}
(async () => {
  const srv = await serve(), port = srv.address().port;
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--in-process-gpu', '--renderer-process-limit=1', '--enable-precise-memory-info'] });
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('vs.gq', 'low'); localStorage.setItem('vs.aa', '0'); } catch (e) { }
    window.__ft = []; window.__fc = 0; let last = 0;
    const f = t => { window.__fc++; if (last) window.__ft.push(+(t - last).toFixed(2)); last = t; requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  await ctx.route('**/*', async r => {
    const u = new URL(r.request().url());
    if (u.hostname.includes('workers.dev') || u.hostname.includes('unpkg.com') || u.hostname.includes('jsdelivr.net')) {
      const f = path.join(ROOT, decodeURIComponent(u.pathname));
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ path: f, contentType: MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } }).catch(() => { });
      return r.continue();
    }
    if (u.pathname === '/' || u.pathname === '/index.html') {
      let h = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={');
      return r.fulfill({ body: h, contentType: 'text/html' });
    }
    return r.continue();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 300)));
  const X = s => page.evaluate(s => window.__xe(s), s);
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:' + port + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__xe && window.xValorantAssets, null, { timeout: 120000, polling: 500 });
  console.log('assets loaded ms', Date.now() - t0);
  await page.getByRole('button', { name: 'Got it', exact: true }).click({ timeout: 3000 }).catch(() => { });
  await X(`FV.pick='ascent';J.pick='Jett';setTimeout(()=>xGo(startDM),0);1`);
  const t1 = Date.now();
  await page.waitForFunction(() => window.__xe('running&&!window.xLdOn&&bots.length>0&&window.__fc>5'), null, { timeout: 180000, polling: 500 });
  console.log('dm started ms', Date.now() - t1, await X('JSON.stringify({map:FV.map,bots:bots.length,hp:player.hp,fc:window.__fc})'));
  await page.waitForTimeout(5000);
  await X('window.__ft.length=0;1');
  await page.waitForTimeout(10000);
  console.log('idle frames', await X('JSON.stringify((()=>{const a=window.__ft.splice(0),s=[...a].sort((x,y)=>x-y),q=p=>s.length?s[Math.min(s.length-1,Math.floor(p*s.length))]:null;return {n:a.length,mean:+(a.reduce((x,y)=>x+y,0)/Math.max(1,a.length)).toFixed(1),p50:q(.5),p95:q(.95),max:s[s.length-1],a:a.slice(0,30)};})())'));
  // firefight
  await X(`{window.__hpTop=setInterval(()=>{if(player.hp>0&&player.hp<500)player.hp=1000;},50);player.hp=1000;window.__fire=1;fireHeld=true;
   window.__place=()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let i=0;for(const b of bots){if(!b.alive)continue;const d=6+2*i,s=(i%2?1:-1)*0.6*i;b.g.position.x=camera.position.x+fx*d+fz*s;b.g.position.z=camera.position.z+fz*d-fx*s;if(++i>=3)break;}return i;};window.__place();}1`);
  await page.waitForTimeout(1000);
  await X('window.__ft.length=0;1');
  const t2 = Date.now();
  while (Date.now() - t2 < 15000) { await X('window.__place();1').catch(() => { }); await page.waitForTimeout(500); }
  console.log('fight frames', await X('JSON.stringify((()=>{const a=window.__ft.splice(0),s=[...a].sort((x,y)=>x-y),q=p=>s.length?s[Math.min(s.length-1,Math.floor(p*s.length))]:null;return {n:a.length,mean:+(a.reduce((x,y)=>x+y,0)/Math.max(1,a.length)).toFixed(1),p50:q(.5),p95:q(.95),max:s[s.length-1],hp:player.hp,ammo,shots:window.__shots,a:a.slice(0,30)};})())'));
  console.log('errors?', await X('JSON.stringify({st:MP.st,hp:player.hp,ammo,dead:player.hp<=0,running})'));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
