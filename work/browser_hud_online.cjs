// HUD render harness, online (real page <-> real worker module through server/tools/browser-bridge.mjs):
// headless Chromium at VW x VH plays a real online 5v5 room, bots held still through /__qa, WebGL rendering gated
// (one real frame per screenshot) so the renderer does not stall the network clock. Captures buy phase (round bar,
// BUY PHASE panel, team rosters), live round (action HUD + kill feed) and planted Spike (.x-spk) states.
//   env: VW=1280 VH=720 MAP=ascent AGENT=Jett OUT=<dir> PREFIX=online PLAYWRIGHT=<playwright module path>
// Writes <OUT>/<PREFIX>-<state>-<VW>x<VH>.jpg and <OUT>/<PREFIX>-<VW>x<VH>.json.
const fs = require('fs'), path = require('path'), http = require('http'), { spawn } = require('child_process');
const { chromium } = require(process.env.PLAYWRIGHT || '/tmp/pw/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..');
const OUT = process.env.OUT || '/tmp/hud/after'; fs.mkdirSync(OUT, { recursive: true });
const PFX = process.env.PREFIX || 'online';
const VW = +(process.env.VW || 1280), VH = +(process.env.VH || 720);
const MAP = process.env.MAP || 'ascent';
const PORT = +(process.env.BRIDGE_PORT || 8787);
const CF = 'https://valorstrike-assets.itsmybirthdayim7.workers.dev/';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };
const R = { size: VW + 'x' + VH, steps: [], errors: [] }; const t0 = Date.now();
const log = (k, v) => { R.steps.push([((Date.now() - t0) / 1000).toFixed(1), k, v]); fs.writeFileSync(path.join(OUT, `${PFX}-${VW}x${VH}.json`), JSON.stringify(R, null, 1)); console.log(((Date.now() - t0) / 1000).toFixed(0), k, typeof v === 'string' ? v.slice(0, 240) : JSON.stringify(v || '').slice(0, 240)); };
function pageHtml() {
  let s = fs.readFileSync(process.env.HTML ? path.resolve(process.env.HTML) : path.join(ROOT, 'index.html'), 'utf8');
  s = s.replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={');
  s = s.replace(/VS_ASSET_BASE\s*=\s*'[^']*'/, "VS_ASSET_BASE=''");
  s = s.split(CF).join('/');
  return s;
}
const qa = async js => { const r = await fetch('http://127.0.0.1:' + PORT + '/__qa', { method: 'POST', body: js }); const t = await r.text(); if (!r.ok) throw Error('qa: ' + t.slice(0, 300)); return JSON.parse(t); };
async function waitBridge() { for (let i = 0; i < 80; i++) { try { const r = await fetch('http://127.0.0.1:' + PORT + '/health'); if (r.ok) return true; } catch (e) {} await new Promise(r => setTimeout(r, 250)); } return false; }
(async () => {
  // real local worker bridge (never deployed)
  const blog = fs.openSync('/tmp/hud/bridge.log', 'w');
  const bridge = spawn(process.execPath, [path.join(ROOT, 'server/tools/browser-bridge.mjs'), String(PORT)], { cwd: ROOT, stdio: ['ignore', blog, blog] });
  bridge.on('exit', (c, s) => R.errors.push('bridge exit ' + c + ' ' + s));
  const alive = await waitBridge(); if (!alive) throw Error('browser bridge did not start on ' + PORT);
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(pageHtml()); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('vs.gq', 'low'); localStorage.setItem('vs.gqb', 'low'); localStorage.setItem('vs.aa', '0'); localStorage.setItem('vs.portrait', '1'); } catch (e) {} });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const page = await ctx.newPage(); page.setDefaultTimeout(600000);
  await require('./pw_shot.cjs')(ctx, page);
  page.on('pageerror', e => R.errors.push('pageerror ' + String(e).slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) R.errors.push('console ' + m.text().slice(0, 200)); });
  const X = s => page.evaluate(s => window.__xe(s), s);
  const frames = async n => { for (let i = 0; i < n; i++) await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r(1)))); };
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__xe && window.xValorantAssets, null, { timeout: 180000, polling: 500 });
  await page.getByRole('button', { name: 'Got it', exact: true }).click({ timeout: 4000 }).catch(() => {});
  await X('window.xvAgentsReady=()=>Promise.resolve([]);try{xvPreloadAgents=function(){}}catch(e){};1').catch(() => {});
  log('loaded', await X('JSON.stringify({three:!!window.THREE,assets:!!window.xValorantAssets})'));
  const measure = () => page.evaluate(() => {
    const S = { map: '#game #xMap', top: '#game .hud.x-top', rno: '#xRNo', tdms: 'body .x-tdms', obs: '#xObs', vitals: '#game .hud.x-bl', abil: '#game .hud.x-ab', ammo: '#game .hud.x-br', credits: '#game #xCr', feed: '#game #feed' };
    const o = {};
    for (const k in S) { const e = document.querySelector(S[k]); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; o[k] = [r.left, r.top, r.right, r.bottom].map(Math.round); }
    return o;
  });
  const renderOne = async () => { await X('window.__allow=1;1'); await page.waitForFunction(() => window.__xe('window.__allow<=0'), null, { timeout: 120000, polling: 200 }).catch(e => log('render wait', String(e).slice(0, 90))); };
  const shot = async name => { await frames(2); const f = path.join(OUT, `${PFX}-${name}-${VW}x${VH}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 86, timeout: 300000 }); log('shot', f); };

  await X(`MP.name='HudQA';window.xQMap=${JSON.stringify(MAP)};MP.map=${JSON.stringify(MAP)};mpCreate(false,'five');1`);
  await page.waitForFunction(() => window.__xe('MP.st==="room"'), null, { timeout: 180000, polling: 300 });
  const code = await X('MP.code'); log('room', code);
  // skip the 30 s Agent Select pick screen: the session no longer asks for it, so the queued start goes straight to the match
  await qa(`const r=room('${code}'),s=sim('${code}');for(const x of r.sessions.values())x.sel=0;s.bot=u=>{u.input={};u.inputAt=s.time;};return {sessions:r.sessions.size};`);
  log('prestart', await X('JSON.stringify({st:MP.st,msg:MP.msg,ld:!!window.xLdOn,ws:!!NET.socket,ready:NET.ready,host:NET.host})'));
  // the agent the player would have locked in Agent Select (skipped above): J.on / the ability bar and kit need J.pick
  await X(`J.pick='${process.env.AGENT || 'Jett'}';try{xVmAg(J.pick)}catch(e){}1`);
  await X('mpStart();1');
  await page.waitForFunction(() => window.__xe('MP.st==="game"&&NET.ready&&running&&!window.xLdOn'), null, { timeout: 260000, polling: 400 }).catch(e => log('start wait', String(e).slice(0, 160)));
  log('poststart', await X('JSON.stringify({st:MP.st,msg:MP.msg,ld:!!window.xLdOn,ws:!!NET.socket,ready:NET.ready,running:typeof running!=="undefined"&&running,mode:typeof mode!=="undefined"?mode:null})'));
  // start is done (map loaded, first frame drawn): gate WebGL renders so the loop + network stay fast; one real frame per screenshot
  await X(`{window.__g0=1;window.__allow=0;const r0=renderer.render;renderer.render=function(sc,c){if(sc===scene){if(window.__allow<=0)return;window.__allow--;}return r0.call(this,sc,c);};}1`).catch(e => log('gate', String(e).slice(0, 160)));
  // buy phase held: the server stays in buy while the page shows the BUY PHASE panel + rosters
  await qa(`const s=sim('${code}');s.buy=22;s.remaining=900;s.bot=u=>{u.input={};u.inputAt=s.time;};return {round:s.round,buy:s.buy};`);
  await page.waitForFunction(() => window.__xe('FV.buy>0&&running'), null, { timeout: 180000, polling: 300 }).catch(e => log('buy wait', String(e).slice(0, 120)));
  await page.waitForTimeout(900);
  log('online buy', { rects: await measure(), st: await X('JSON.stringify({st:MP.st,ready:NET.ready,mode,i:FV.you+":"+FV.them,buy:+FV.buy.toFixed(1),cr:FV.cr,hp:player.hp,arm:player.armor,wn:$("xWn").textContent,rno:($("xRNo")&&$("xRNo").textContent)||"",obs:$("xObs").classList.contains("on"),ann:$("xAnn").textContent.replace(/\\s+/g," ").trim()})') });
  await renderOne(); await shot('buy');
  // live round
  await qa(`const s=sim('${code}');s.buy=0.3;s.remaining=900;return 1;`);
  await page.waitForFunction(() => window.__xe('FV.buy<=0&&running'), null, { timeout: 180000, polling: 300 }).catch(e => log('round wait', String(e).slice(0, 120)));
  await page.waitForTimeout(400);
  await X(`try{const T=sbTeams();kfeed('You',T[1][0],true,'Vandal');kfeed(T[0][1]||'You',T[1][1]||T[1][0],false,'Phantom');}catch(e){}1`);
  await frames(3);
  log('online action', { rects: await measure(), st: await X('JSON.stringify({st:MP.st,ready:NET.ready,mode,buy:+FV.buy.toFixed(2),hp:player.hp,arm:player.armor,mag:$("xMag").textContent,rs:$("xRs").textContent,wn:$("xWn").textContent,rno:($("xRNo")&&$("xRNo").textContent)||"",feed:[...document.querySelectorAll("#feed .kf--k")].map(d=>d.textContent)})') });
  await renderOne(); await shot('action');
  // planted Spike online: server places the plant at the page player, page shows the Spike icon in the clock slot
  const pl = await qa(`const s=sim('${code}'),u=s.units.find(u=>u.human);s.remaining=900;Object.assign(s.spike,{st:'plant',site:'A',x:u.x,z:u.z,t:45,dt:0,carrier:null});return {x:u.x,z:u.z,site:s.spike.site};`);
  log('server plant', pl);
  await page.waitForFunction(() => window.__xe('FV.sp&&FV.sp.st==="plant"&&xSpOn'), null, { timeout: 180000, polling: 300 }).catch(e => log('plant wait', String(e).slice(0, 140)));
  await page.waitForTimeout(600);
  log('online planted', { rects: await measure(), st: await X('JSON.stringify({sp:FV.sp&&FV.sp.st,tmSpk:$("xTm").classList.contains("x-spk"),xSpOn:typeof xSpOn!=="undefined"?xSpOn:null,rno:($("xRNo")&&$("xRNo").textContent)||""})') });
  await renderOne(); await shot('planted');
  log('errors', R.errors.slice(0, 8));
  await browser.close(); srv.close(); bridge.kill();
})().catch(e => { R.errors.push(String(e.stack || e).slice(0, 700)); fs.writeFileSync(path.join(OUT, `${PFX}-${VW}x${VH}.json`), JSON.stringify(R, null, 1)); console.error('FATAL', String(e.stack || e).slice(0, 900)); try { process.exit(1); } catch (e2) {} });
