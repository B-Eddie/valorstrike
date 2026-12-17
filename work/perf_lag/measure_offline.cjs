// Offline frame-time measurement in Playwright Chromium (SwiftShader, 640x360 LOW, NORENDER after 2 real frames):
// idle, taking damage in a bot gunfight, and every agent's C/Q/E/X cast. Saves JSON + CPU profiles + screenshots.
//   node work/perf_lag/measure_offline.cjs [before|after]
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(__dirname, 'pw', 'node_modules', 'playwright'));
const TAG = process.argv[2] || 'run';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.cjs': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const AGENTS = ["Jett", "Phoenix", "Sova", "Sage", "Reyna", "Omen", "Killjoy", "Raze", "Breach", "Skye", "Chamber", "Cypher", "Iso", "Neon", "Yoru", "Waylay", "Hush", "Fade", "Gekko", "KAY/O", "Tejo", "Brimstone", "Viper", "Astra", "Harbor", "Clove", "Miks", "Deadlock", "Vyse", "Veto"];
function serve() { const srv = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); } res.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv))); }
const stats = a => { const s = [...a].sort((x, y) => x - y), q = p => s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2) : null; return { n: a.length, mean: +(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(2), p50: q(.5), p95: q(.95), p99: q(.99), max: s.length ? s[s.length - 1] : null, over33: a.filter(x => x > 33.4).length }; };
function topSelf(profile, n = 20) { const node = new Map(profile.nodes.map(x => [x.id, x])), cnt = new Map(), total = profile.samples.length; for (const s of profile.samples) cnt.set(s, (cnt.get(s) || 0) + 1); const by = new Map(); for (const [id, c] of cnt) { const f = node.get(id).callFrame; const k = (f.functionName || '(anon)') + ' ' + (f.url.split('/').pop().slice(0, 28)) + ':' + (f.lineNumber + 1); by.set(k, (by.get(k) || 0) + c); } return { samples: total, top: [...by].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, c]) => [k, +(100 * c / Math.max(1, total)).toFixed(1)]) }; }
(async () => {
  const srv = await serve(), port = srv.address().port, R = { tag: TAG, phases: {}, casts: [], errors: [] };
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--in-process-gpu', '--renderer-process-limit=1'] });
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('vs.gq', 'low'); localStorage.setItem('vs.aa', '0'); } catch (e) { }
    window.__ft = []; window.__fv = []; let last = 0; const f = t => { if (last) { window.__ft.push(+(t - last).toFixed(1)); window.__fv.push(t); } last = t; window.__ftraf = requestAnimationFrame(f); }; window.__ftraf = requestAnimationFrame(f);
    const G = window.__GL = { compile: 0, link: 0, tex: 0, texBytes: 0, buf: 0, bufBytes: 0 };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const P = C.prototype;
      const oc = P.compileShader; P.compileShader = function () { G.compile++; return oc.apply(this, arguments); };
      const ol = P.linkProgram; P.linkProgram = function () { G.link++; return ol.apply(this, arguments); };
      for (const k of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'texStorage2D', 'compressedTexImage2D', 'compressedTexSubImage2D']) { const o = P[k]; if (!o) continue; P[k] = function () { G.tex++; return o.apply(this, arguments); }; }
      const ob = P.bufferData; if (ob) P.bufferData = function (t, d) { G.buf++; G.bufBytes += (d && d.byteLength) || 0; return ob.apply(this, arguments); };
    }
  });
  await ctx.route('**/*', async r => {
    const u = new URL(r.request().url());
    if (u.hostname.includes('workers.dev') || u.hostname.includes('unpkg.com') || u.hostname.includes('jsdelivr.net')) {
      const f = path.join(ROOT, decodeURIComponent(u.pathname));
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ path: f, contentType: MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } }).catch(() => { });
      return r.continue();
    }
    if (u.pathname === '/' || u.pathname === '/index.html') {
      const h = ((global.__headHTML) || (process.env.IDX_GIT_HEAD ? (global.__headHTML = require('child_process').execSync('git show HEAD:index.html', { cwd: ROOT, maxBuffer: 20 * 1024 * 1024 }).toString()) : fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'))).replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={');
      return r.fulfill({ body: h, contentType: 'text/html' });
    }
    return r.continue();
  });
  const page = await ctx.newPage(); page.setDefaultTimeout(180000);
  page.on('pageerror', e => R.errors.push(String(e).slice(0, 300)));
  const X = s => page.evaluate(s => window.__xe(s), s);
  const XJ = async s => JSON.parse(await X(`JSON.stringify(${s})`));
  const cdp = await ctx.newCDPSession(page);
  await page.goto('http://127.0.0.1:' + port + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__xe && window.xValorantAssets, null, { timeout: 120000, polling: 500 });
  await page.getByRole('button', { name: 'Got it', exact: true }).click({ timeout: 3000 }).catch(() => { });
  await X(`FV.pick='ascent';J.pick='Jett';setTimeout(()=>xGo(startDM),0);1`);
  await page.waitForFunction(() => window.__xe('running&&!window.xLdOn&&bots.length>0'), null, { timeout: 180000, polling: 500 });
  // skip world render after 2 real frames (same pattern as probe2 / browser_perf_capture NORENDER)
  await X(`{const NR=1;let real=0;const r0=renderer.render;renderer.render=function(sc,c){if(NR&&sc===scene&&real>2)return;const x=r0.call(this,sc,c);if(sc===scene)real++;return x;};}1`);
  // wrap damage feedback counters
  await X(`{const h0=hurt;window.__hN=0;window.__hAmt=0;hurt=function(t,n,b){if(t===player){window.__hN++;window.__hAmt+=n;}return h0.apply(this,arguments);};}1`);
  // timing wrappers: total ms / calls / max single call per function (reset each phase)
  await X(`{window.__PF={};window.__PFr=function(){for(const k in window.__PF)delete window.__PF[k];};window.__PFr();
   for(const n of ['nmMinimap','nmMmBake','nmMmFace','nmMmCone','nmSpot','xSolTick','xVis','xVisB','jTick','xSimRun','xHud','updHud','vmTick','vmHit','xDmgArc','xDmgFlash','xRestart','xAbFxSync','xAbcAo','bfxTick','xDmgTick','xHitFx','xrRagdollTick','xrSupports','xrSolve','xgPose','xBar','xDrop','SFX']){let f;try{f=eval(n);}catch(e){continue;}if(typeof f!=='function')continue;const g=function(){const t=performance.now();try{return f.apply(this,arguments);}finally{const dt=performance.now()-t,P=window.__PF[n]||(window.__PF[n]={t:0,n:0,m:0});P.t+=dt;P.n++;if(dt>P.m)P.m=dt;}};try{eval(n+'=g;');}catch(e){}}
  }1`);
  const SETTLE=+(process.env.SETTLE||18000); await page.waitForTimeout(SETTLE); { const w0=Date.now(); while(Date.now()-w0<45000){ const q=await X('window.__ft.slice(-10)'); if(q.length>=8&&Math.max(...q)<60)break; await page.waitForTimeout(1000);} } // let the software GL queue / loading settle
  const snap = () => XJ(`({frames:window.__ft.length,gl:Object.assign({},window.__GL),prog:(renderer.info.programs||[]).length,geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures,calls:renderer.info.render.calls})`);
  const collect = async (name, ms, shots) => {
    await X('window.__ft.length=0;window.__fv.length=0;1');
    const g0 = await XJ('Object.assign({},window.__GL)');
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
    await cdp.send('Profiler.start');
    await page.waitForTimeout(ms);
    const prof = (await cdp.send('Profiler.stop')).profile;
    const ft = await X('window.__ft.splice(0)');
    const g1 = await XJ('Object.assign({},window.__GL)');
    const extra = await XJ(`({fonts:document.fonts?document.fonts.size:0,hN:window.__hN,hAmt:window.__hAmt,shots:window.__shots||0,xsol:(typeof XSOL!=='undefined'?{n:XSOL.mx.length,ub:XSOL.mx.filter(m=>m.ub).length,val:XSOL.mx.filter(m=>m.valorant).length}:null)})`);
    const fn = await XJ(`window.__PF`);
    await X('window.__PFr();1');
    const ph = { ms, stats: stats(ft), top: topSelf(prof).top.slice(0, 15), gl: { compile: g1.compile - g0.compile, link: g1.link - g0.link, tex: g1.tex - g0.tex, buf: g1.buf - g0.buf, bufBytes: g1.bufBytes - g0.bufBytes }, extra, fn };
    R.phases[name] = ph; R.frames = R.frames || {}; R.frames[name] = ft;
    fs.writeFileSync(path.join(__dirname, `measure_offline_${TAG}.cpuprofile.${name}`), JSON.stringify(prof));
    if (shots) await page.screenshot({ path: path.join(__dirname, `measure_offline_${TAG}_${name}.png`), timeout: 120000 }).catch(() => { });
    console.log(name, JSON.stringify(ph.stats), 'top', JSON.stringify(ph.top.slice(0, 6)));
    fs.writeFileSync(path.join(__dirname, `measure_offline_${TAG}.json`), JSON.stringify(R, null, 1));
    return ph;
  };
  await collect('idle', 6000, true);
  // damage gunfight: bots in front firing, player firing, HP topped up; count real player hurt events
  await X(`{window.__hpTop=setInterval(()=>{if(player.hp>0&&player.hp<500)player.hp=1000;},50);player.hp=1000;window.__place=()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let i=0;for(const b of bots){if(!b.alive)continue;const d=6+2*i,s=(i%2?1:-1)*0.6*i;b.g.position.x=camera.position.x+fx*d+fz*s;b.g.position.z=camera.position.z+fz*d-fx*s;b.g.position.y=camera.position.y;b.g.updateMatrixWorld(true);b.cd=0;b.hp=100;if(++i>=4)break;}return i;};window.__place();window.__pl=setInterval(()=>window.__place(),350);fireHeld=true;}1`);
  await page.waitForTimeout(1200);
  await collect('damage', 8000, true);
  await X(`{fireHeld=false;clearInterval(window.__hpTop);clearInterval(window.__pl);}1`);
  // ability phase: clear bots/allies, stop damage; each agent casts C/Q/E/X in isolation windows, measure cast-frame spikes
  await X(`{window.__sb=bots;window.__sa=allies;bots=[];allies=[];timeLeft=10000;DM.win=1e9;DM.abT=1e9;player.hp=100;const h0=hurt;hurt=function(){return;};}1`);
  await page.waitForTimeout(400);
  const resetAll = `(()=>{try{J.cd={c:0,q:0,e:0,x:0};}catch(e){} try{J.eq=0;}catch(e){} try{J.dr=0;}catch(e){} try{J.dash=null;}catch(e){} try{J.bs=0;}catch(e){} try{J.drT=0;}catch(e){} try{J.a18fx=[];}catch(e){} try{J.zones=[];}catch(e){} try{xAbFxClear();}catch(e){} try{a18Reset();}catch(e){} }))()`;
  const abProf = { start: await XJ('Object.assign({},window.__GL)') };
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start');
  const castAll = [];
  for (const a of AGENTS) {
    try { await X(`${resetAll};J.pick=${JSON.stringify(a)};try{xVmAg(J.pick);}catch(e){}try{xAbIcons();}catch(e){}player.hp=100;1`); } catch (e) { }
    await page.waitForTimeout(120);
    for (const key of ['KeyC', 'KeyQ', 'KeyE', 'KeyX']) {
      const g0 = await XJ('Object.assign({},window.__GL)');
      const pre = await X(`(()=>{try{J.c=Math.max(J.c,2);J.q=Math.max(J.q,2);J.e=Math.max(J.e,2);J.ult=9;J.cd={c:0,q:0,e:0,x:0};J.eq=0;J.dr=0;}catch(e){} window.__castT=performance.now(); return 1;})()`);
      await X('window.__ft.length=0;window.__fv.length=0;1');
      let ok = false, err = null;
      try { ok = await page.evaluate(k => { try { return !!window.__xe(`jKey(${JSON.stringify(k)})`); } catch (e) { return String(e).slice(0, 120); } }, key); } catch (e) { err = String(e).slice(0, 120); }
      // follow-up fire release for equip / targeting abilities
      await page.waitForTimeout(600);
      const ft = await X('window.__ft.splice(0)');
      const g1 = await XJ('Object.assign({},window.__GL)');
      const res = { agent: a, key, ok, err, frames: ft, max: ft.length ? Math.max(...ft) : null, sum: +ft.reduce((x, y) => x + y, 0).toFixed(1), gl: { compile: g1.compile - g0.compile, link: g1.link - g0.link, tex: g1.tex - g0.tex, buf: g1.buf - g0.buf, bufBytes: g1.bufBytes - g0.bufBytes } };
      castAll.push(res); R.casts = castAll;
      if (ft.some(x => x > 150) || res.gl.compile || res.gl.link || res.gl.tex || res.gl.buf) console.log('cast', a, key, 'ok=' + ok, 'max=' + res.max, 'n=' + ft.length, JSON.stringify(res.gl));
    }
  }
  const abProfRaw = (await cdp.send('Profiler.stop')).profile;
  const gEnd = await XJ('Object.assign({},window.__GL)');
  const castStats = stats(castAll.flatMap(c => c.frames));
  const abFn = await XJ(`window.__PF`);
  R.phases.abilities = { stats: castStats, fn: abFn, top: topSelf(abProfRaw).top.slice(0, 25), gl: { compile: gEnd.compile - abProf.start.compile, link: gEnd.link - abProf.start.link, tex: gEnd.tex - abProf.start.tex, buf: gEnd.buf - abProf.start.buf, bufBytes: gEnd.bufBytes - abProf.start.bufBytes }, casts: castAll.length, worstCasts: [...castAll].sort((x, y) => (y.max || 0) - (x.max || 0)).slice(0, 20).map(c => ({ agent: c.agent, key: c.key, ok: c.ok, max: c.max, gl: c.gl, frames: c.frames.slice(0, 8) })) };
  R.progEnd = (await snap());
  fs.writeFileSync(path.join(__dirname, `measure_offline_${TAG}.cpuprofile.abilities`), JSON.stringify(abProfRaw));
  await page.screenshot({ path: path.join(__dirname, `measure_offline_${TAG}_abilities.png`), timeout: 120000 }).catch(() => { });
  console.log('abilities', JSON.stringify(castStats), 'gl', JSON.stringify(R.phases.abilities.gl), 'worst', JSON.stringify(R.phases.abilities.worstCasts.slice(0, 6)));
  console.log('top', JSON.stringify(R.phases.abilities.top.slice(0, 10)));
  fs.writeFileSync(path.join(__dirname, `measure_offline_${TAG}.json`), JSON.stringify(R, null, 1));
  await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
