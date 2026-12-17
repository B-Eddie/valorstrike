// Profile offline DM (NORENDER): idle and gunfight. CDP CPU profile + per-frame section timers.
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(__dirname, 'pw', 'node_modules', 'playwright'));
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.cjs': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
function serve() { const srv = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); } res.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv))); }
function topSelf(profile, n = 30) { const nodes = new Map(profile.nodes.map(x => [x.id, x])), cnt = new Map(); let tot = 0; profile.samples.forEach((id, i) => { const dt = profile.timeDeltas[i + 1] || 0; cnt.set(id, (cnt.get(id) || 0) + dt); tot += dt; }); const by = new Map(); for (const [id, t] of cnt) { const f = nodes.get(id).callFrame, k = (f.functionName || '(anon)') + ' ' + f.url.split('/').pop().slice(0, 35) + ':' + (f.lineNumber + 1); by.set(k, (by.get(k) || 0) + t); } const arr = [...by].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, t]) => [+(t / 1000).toFixed(1), +(100 * t / tot).toFixed(1), k]); console.log('TOP SELF (ms, %):'); arr.forEach(x => console.log(' ', x[0], x[1] + '%', x[2])); return arr; }
const stats = a => { const s = [...a].sort((x, y) => x - y), q = p => s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2) : null; return { n: a.length, mean: +(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(2), p50: q(.5), p95: q(.95), max: s[s.length - 1], over33: a.filter(x => x > 33.4).length }; };
(async () => {
  const srv = await serve(), port = srv.address().port;
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--in-process-gpu', '--renderer-process-limit=1'] });
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('vs.gq', 'low'); localStorage.setItem('vs.aa', '0'); } catch (e) { }
    window.__ft = []; let last = 0; const f = t => { if (last) window.__ft.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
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
  const page = await ctx.newPage(); page.setDefaultTimeout(180000);
  page.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 300)));
  const cdp = await ctx.newCDPSession(page);
  const X = s => page.evaluate(s => window.__xe(s), s);
  console.log('goto');
  await page.goto('http://127.0.0.1:' + port + '/', { waitUntil: 'domcontentloaded' });
  console.log('dom');
  await page.waitForFunction(() => window.__xe && window.xValorantAssets, null, { timeout: 120000, polling: 500 });
  console.log('assets');
  await page.getByRole('button', { name: 'Got it', exact: true }).click({ timeout: 3000 }).catch(() => { });
  await X(`FV.pick='ascent';J.pick='Jett';setTimeout(()=>xGo(startDM),0);1`);
  await page.waitForFunction(() => window.__xe('running&&!window.xLdOn&&bots.length>0'), null, { timeout: 180000, polling: 500 });
  console.log('running');
  await X(`{const NR=1;window.__rt=[];let real=0;const r0=renderer.render;renderer.render=function(sc,c){if(NR&&sc===scene)return;const t=performance.now();const x=r0.call(this,sc,c);if(sc===scene){real++;window.__rt.push(performance.now()-t);}return x;};}1`);
  console.log('norender');
  // section timers
  await X(`{window.__SP={};window.__SPF=[];const W=['xSimRun','fiveTick','dmTick','tick','xHud','updHud','vmTick','xAssist','jTick','nmMinimap','nmCull','xSolTick','xdTick','bfxTick','xKF','netTick','los','xVisB'];
   for(const n of W){let f;try{f=eval(n);}catch(e){continue;}if(typeof f!=='function')continue;const g=function(){const t=performance.now();try{return f.apply(this,arguments);}finally{window.__SP[n]=(window.__SP[n]||0)+performance.now()-t;}};try{eval(n+'=g');}catch(e){}}
   window.__ft2=[];window.__spf=function(){const a=window.__SP;window.__SP={};window.__ft2.push(a);};}1`);
  console.log('instrumented');
  await page.waitForTimeout(3000);
  const prof = async (label, ms) => {
    await X('window.__ft.length=0;window.__ft2.length=0;window.__SP={};1');
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
    await page.waitForTimeout(ms);
    const { profile } = await cdp.send('Profiler.stop');
    const ft = await X('window.__ft.splice(0)');
    const spf = await X('window.__spf();window.__ft2.splice(0).filter(x=>Object.keys(x).length)');
    fs.writeFileSync(path.join(__dirname, `profile_${label}.cpuprofile`), JSON.stringify(profile));
    console.log(label, JSON.stringify(stats(ft)));
    console.log('frame sections top:', JSON.stringify(spf.map(o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(1)]))).sort((a, b) => Object.values(b).reduce((x, y) => x + y, 0) - Object.values(a).reduce((x, y) => x + y, 0)).slice(0, 8)));
    topSelf(profile, 25);
  };
  await prof('idle', 8000);
  await X(`{window.__hpTop=setInterval(()=>{if(player.hp>0&&player.hp<500)player.hp=1000;},50);player.hp=1000;fireHeld=true;
   window.__place=()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let i=0;for(const b of bots){if(!b.alive)continue;const d=6+2*i,s=(i%2?1:-1)*0.6*i;b.g.position.x=camera.position.x+fx*d+fz*s;b.g.position.z=camera.position.z+fz*d-fx*s;b.cd=0;if(++i>=3)break;}return i;};window.__place();window.__pl=setInterval(()=>window.__place(),400);}1`);
  await page.waitForTimeout(1000);
  await prof('fight', 8000);
  await X('clearInterval(window.__pl);clearInterval(window.__hpTop);1');
  console.log('state', await X('JSON.stringify({hp:player.hp,ammo,shots:window.__shots||0,errs:window.__perr||null})'));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
