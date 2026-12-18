// HUD render harness (headless Chromium / SwiftShader): real page, offline 5v5 + DM/TDM/Escalation,
// screenshots the in-game HUD at the viewport size for visual review and layout measurements.
//   env: HEADLESS=1 VW=1280 VH=720 GQ=low SLOWMO=1 MAP=ascent AGENT=Jett OUT=<dir> PREFIX=hud
//        STATES=buy,action,planted,roundwin,ace,buymenu,scoreboard,killedby,spectate,dm,tdm,esc,sr,retake (comma list)
//        PLAYWRIGHT=<playwright module path>  VS_ASSET_BASE='' (always served local here)
// Writes <OUT>/<PREFIX>-<state>-<VW>x<VH>.jpg and <OUT>/<PREFIX>-<VW>x<VH>.json (rects, checks).
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require(process.env.PLAYWRIGHT || '/tmp/pw/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..');
const OUT = process.env.OUT || '/tmp/hud'; fs.mkdirSync(OUT, { recursive: true });
const PFX = process.env.PREFIX || 'hud';
const VW = +(process.env.VW || 1280), VH = +(process.env.VH || 720);
const MAP = process.env.MAP || 'ascent', AGENT = process.env.AGENT || 'Jett';
const STATES = (process.env.STATES || 'buy,action,planted,roundwin,ace,buymenu,scoreboard,killedby,spectate,dm,tdm,esc').split(',').filter(Boolean);
const CF = 'https://valorstrike-assets.itsmybirthdayim7.workers.dev/';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };
const R = { size: VW + 'x' + VH, steps: [], errors: [] }; const t0 = Date.now();
const log = (k, v) => { R.steps.push([((Date.now() - t0) / 1000).toFixed(1), k, v]); fs.writeFileSync(path.join(OUT, `${PFX}-${VW}x${VH}.json`), JSON.stringify(R, null, 1)); console.log(((Date.now() - t0) / 1000).toFixed(0), k, typeof v === 'string' ? v.slice(0, 240) : JSON.stringify(v || '').slice(0, 240)); };
function pageHtml() {
  let s = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  s = s.replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={');
  s = s.replace(/VS_ASSET_BASE\s*=\s*'[^']*'/, "VS_ASSET_BASE=''");
  s = s.split(CF).join('/');
  return s;
}
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(pageHtml()); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  if (process.env.GQ) await ctx.addInitScript(q => { try { localStorage.setItem('vs.gq', q); localStorage.setItem('vs.gqb', q); localStorage.setItem('vs.aa', '0'); localStorage.setItem('vs.portrait', '1'); } catch (e) {} }, process.env.GQ);
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const page = await ctx.newPage(); await require('./pw_shot.cjs')(ctx, page);
  page.setDefaultTimeout(600000);
  page.on('pageerror', e => R.errors.push('pageerror ' + String(e).slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) R.errors.push('console ' + m.text().slice(0, 200)); });
  const X = s => page.evaluate(s => window.__xe(s), s);
  const frames = async n => { for (let i = 0; i < n; i++) await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r(1)))); };
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__xe && window.xValorantAssets, null, { timeout: 180000, polling: 500 });
  await page.getByRole('button', { name: 'Got it', exact: true }).click({ timeout: 4000 }).catch(() => {});
  log('loaded', await X('JSON.stringify({three:!!window.THREE,assets:!!window.xValorantAssets})'));
  const boot = async (kind) => {
    // kind: five | dm | tdm | esc | sr | retake
    const call = kind === 'five' ? `window.xMatchLoad(()=>startFive(),FV.pick,undefined,true)` : kind === 'sr' ? `window.xMatchLoad(()=>startSR(),FV.pick,undefined,true)` : kind === 'dm' ? `startDM()` : kind === 'tdm' ? `startTDM()` : kind === 'esc' ? `startESC()` : `window.xMatchLoad(()=>start(),FV.pick,undefined,true)`;
    await X(`J.pick=${JSON.stringify(AGENT)};FV.pick=${JSON.stringify(MAP)};FV.srOn=0;FV.repOn=0;window.xSwift=false;window.xvAgentsReady=()=>Promise.resolve();xGo(()=>{try{return ${call}}catch(e){return window.xMatchLoad(()=>startFive(),FV.pick,undefined,true)}});1`);
    await page.waitForFunction(() => window.__xe('running&&!window.xLdOn&&player&&bots&&bots.length>0&&!window.__bootGate'), null, { timeout: 300000, polling: 500 }).catch(e => log('boot wait', String(e).slice(0, 100)));
    await frames(2);
    if (process.env.SLOWMO) await X('XRT.max=XRT.step;1').catch(() => {});
    await X(`window.__god=1;{if(!window.__hu){window.__hu=hurt;hurt=function(t){if(t===player)return;return __hu.apply(this,arguments);};}}bots.concat(allies||[]).forEach(u=>{u.nt=1e9;});1`).catch(() => {});
  };
  const gateOn = () => X(`{if(!window.__g0){window.__g0=1;window.__allow=1;const r0=renderer.render;renderer.render=function(sc,c){if(sc===scene){if(window.__allow<=0)return;window.__allow--;}return r0.call(this,sc,c);};}}1`);
  const shot = async (name) => { const f = path.join(OUT, `${PFX}-${name}-${VW}x${VH}.jpg`); await frames(2); await page.screenshot({ path: f, type: 'jpeg', quality: 86, timeout: 300000 }); log('shot', f); };
  const has = k => STATES.includes(k);
  const measure = () => page.evaluate(() => {
    const S = { map: '#game #xMap', top: '#game .hud.x-top', rno: '#xRNo', tdms: 'body .x-tdms', obs: '#xObs', vitals: '#game .hud.x-bl', abil: '#game .hud.x-ab', ammo: '#game .hud.x-br', credits: '#game #xCr', feed: '#game #feed', sub: '#game #xSub' };
    const o = {};
    for (const k in S) { const e = document.querySelector(S[k]); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; o[k] = [r.left, r.top, r.right, r.bottom].map(Math.round); }
    return o;
  });

  await boot('five'); await gateOn(); await X('renderer.render(scene,camera);1').catch(() => {});
  await X('window.__allow=1;1'); await page.waitForFunction(() => window.__xe('window.__allow<=0'), null, { timeout: 240000, polling: 500 }).catch(e => log('first render wait', String(e).slice(0, 80)));
  log('state', await X('JSON.stringify({mode,map:FV.map,agent:J.pick,buy:+FV.buy.toFixed(1),dm:FV.dm,sp:FV.sp&&FV.sp.st})'));

  if (has('buy')) {
    await X('FV.buy=27;1'); await frames(3);
    log('buy', { rects: await measure(), xTm: await X('$("xTm").textContent'), bpo: await X('$("game").querySelector(".x-top").classList.contains("x-bpo")') });
    await shot('buy');
  }
  if (has('buybanner')) {
    await X(`FV.buy=27;annClear();annc('BUY PHASE',60000,{s:'buy',c:'buy',sub:'ROUND 1 · ATTACKERS\\nPRESS B TO BUY'});1`); await page.waitForTimeout(500); await frames(2);
    log('buybanner', { rects: await measure(), rno: await X('$("xRNo").textContent') }); await shot('buybanner'); await X('annClear();1');
  }
  if (has('action')) {
    await X('FV.buy=0.02;1'); await frames(4);
    await X(`timeLeft=83;FV.cr=2350;J.ult=K().u;player.hp=87;player.armor=33;ammo=19;rsv=41;FV.pri='Vandal';try{onSkin()}catch(e){};try{updHud()}catch(e){};1`);
    await X(`try{kfeed('You',bots[0].name,true,'Vandal');kfeed(allies[0]?allies[0].name:bots[1].name,bots[1].name,false,'Phantom');kfeed(bots[2].name,allies[1]?allies[1].name:bots[3].name,false,'Spectre');}catch(e){}1`);
    await frames(4);
    log('action', { rects: await measure(), rno: await X('$("xRNo").textContent'), feed: await X('JSON.stringify([...document.querySelectorAll("#feed .kf--k")].map(d=>d.textContent))'), xTm: await X('$("xTm").textContent'), hp: await X('$("xHp").textContent'), arm: await X('$("xArm").textContent'), mag: await X('$("xMag").textContent'), rs: await X('$("xRs").textContent'), wn: await X('$("xWn").textContent') });
    await shot('action');
  }
  if (has('planted')) {
    await X(`FV.buy=0;FV.sp={st:'plant',site:'A',t:32,pt:7,dt:0,carrier:null};timeLeft=32;try{xFvOK=true}catch(e){};1`);
    await frames(5);
    log('planted', { xspk: await X('!!document.querySelector("#xTm").classList.contains("x-spk")'), xspkOn: await X('typeof xSpOn!=="undefined"?xSpOn:null') });
    await shot('planted');
  }
  if (has('spikebanner')) { await X(`annClear();annc('SPIKE PLANTED',60000,{c:'loss',pulse:1});1`); await page.waitForTimeout(500); await shot('spikebanner'); }
  if (has('roundwin')) { await X(`annClear();annc('ROUND WIN',60000,{c:'win',cls:'rnd',sub:'ROUND 3 · ELIMINATION',s:'win'});1`); await page.waitForTimeout(600); await shot('roundwin'); }
  if (has('ace')) { await X(`annClear();annc('ACE',60000,{c:'ace',big:1,sub:'You · 5 KILLS',s:'ace'});1`); await page.waitForTimeout(700); await shot('ace'); }
  if (has('buymenu')) { await X(`FV.buy=22;try{buyMenu(true)}catch(e){}1`); await frames(2); await shot('buymenu'); await X(`try{buyMenu(false)}catch(e){}1`); await frames(2); }
  if (has('scoreboard')) { await X('window.__allow=1;1').catch(() => {}); await page.keyboard.down('Tab'); await frames(3); await page.waitForTimeout(300); await shot('scoreboard'); await page.keyboard.up('Tab'); await frames(2); }
  if (has('killedby') || has('spectate')) {
    await X(`annClear();player.hp=0;try{xKLDie(bots[0].name,'Vandal')}catch(e){}1`); await frames(3); if (has('killedby')) await shot('killedby');
    if (has('spectate')) { await page.waitForTimeout(3200); await frames(4); await X('try{xObsTick(true)}catch(e){}1'); await shot('spectate'); }
    await X(`try{player.hp=100;xKLReset()}catch(e){}1`); await frames(2);
  }
  if (has('dm') || has('tdm') || has('esc') || has('sr')) {
    const start = async (kind) => {
      await browser.contexts()[0].pages(); // no-op
      await X('annClear();try{window.__bootGate=0}catch(e){}1');
      await X(kind === 'dm' ? 'try{window.startDM?window.startDM():startDM()}catch(e){}1' : kind === 'tdm' ? 'try{startTDM()}catch(e){}1' : kind === 'esc' ? 'try{startESC()}catch(e){}1' : 'try{startSR()}catch(e){}1');
      await page.waitForFunction(() => window.__xe('running&&!window.xLdOn&&player&&bots&&bots.length>0'), null, { timeout: 180000, polling: 500 }).catch(e => log(kind + ' wait', String(e).slice(0, 100)));
      await frames(3);
      await X(`{window.__hu2=window.__hu2||hurt;hurt=function(t){if(t===player)return;return __hu2.apply(this,arguments);};}bots.concat(allies||[]).forEach(u=>{u.nt=1e9;});FV.buy=0;timeLeft=63;J.ult=K().u;player.hp=100;player.armor=50;try{updHud()}catch(e){};1`).catch(() => {});
      await X('window.__allow=1;1'); await page.waitForFunction(() => window.__xe('window.__allow<=0'), null, { timeout: 240000, polling: 500 }).catch(e => log(kind + ' render wait', String(e).slice(0, 80)));
      await frames(4);
    };
    if (has('dm')) { await start('dm'); await X(`try{kfeed('You',bots[0].name,true,'Vandal');kfeed(bots[1].name,'You',false,'Phantom');}catch(e){}1`); await frames(3); log('dm', { mode: await X('JSON.stringify({dm:FV.dm,tdm:FV.tdm,esc:!!FV.esc,lb:!!(DM.lb&&DM.lb.style.display!=="none"),ts:!!(DM.ts&&DM.ts.style.display!=="none")})'), rects: await measure() }); await shot('dm'); }
    if (has('tdm')) { await start('tdm'); await X(`try{DM.win=100;tdmTS();kfeed('You',bots[0].name,true,'Vandal');kfeed(bots[2].name,'You',false,'Phantom');}catch(e){}1`); await frames(3); log('tdm', { mode: await X('JSON.stringify({dm:FV.dm,tdm:FV.tdm,esc:!!FV.esc,lb:!!(DM.lb&&DM.lb.style.display!=="none"),ts:!!(DM.ts&&DM.ts.style.display!=="none")})'), rects: await measure() }); await shot('tdm'); }
    if (has('esc')) { await start('esc'); await X(`try{ESC.lv=[3,2];ESC.k=[2,1];tdmTS();kfeed('You',bots[0].name,true,'Vandal');}catch(e){}1`); await frames(3); log('esc', { mode: await X('JSON.stringify({dm:FV.dm,tdm:FV.tdm,esc:!!FV.esc,ts:!!(DM.ts&&DM.ts.style.display!=="none")})'), rects: await measure() }); await shot('esc'); }
    if (has('sr')) { await start('sr'); await X(`try{kfeed('You',bots[0].name,true,'Vandal');}catch(e){}1`); await frames(3); log('sr', { rects: await measure() }); await shot('sr'); }
  }
  log('errors', R.errors.slice(0, 8));
  await browser.close(); srv.close();
})().catch(e => { R.errors.push(String(e.stack || e).slice(0, 600)); fs.writeFileSync(path.join(OUT, `${PFX}-${VW}x${VH}.json`), JSON.stringify(R, null, 1)); console.error('FATAL', String(e.stack || e).slice(0, 900)); process.exit(1); });
