// Chamber / Vyse ability look comparison shots (Chamber C/Q/E/X, Vyse C/Q/E/X) in headless Chromium (SwiftShader).
//   INDEX=<index.html> OUT=<dir> AG=Chamber|Vyse [SLOTS=C,Q,E,X] node work/fx_look_cmp.cjs
// Same camera, same frames for BEFORE and AFTER. Game time is stepped by fixed 50 ms frames (XRT.max=XRT.step) so a
// slow software renderer still lands every shot on the same game frame. Prints one JSON line per shot: label + file.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = path.join(__dirname, '..');
const PW = process.env.PW || '/workspace/chats/7b757bad32d7ab2967be72f9/pw/node_modules/playwright';
const { chromium } = require(PW);
const AG = process.argv[2] || process.env.AG || 'Chamber', OUT = process.env.OUT || '/tmp/fxlook', INDEX = process.env.INDEX || path.join(ROOT, 'index.html');
const SLOTS = (process.env.SLOTS || (AG === 'Chamber' ? 'C,Q,E,X' : 'C,Q,E,X')).split(',');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(INDEX, 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={').replace('function vsAssetUrl(u){', 'function vsAssetUrl(u){return u;')); }
    const f = path.join(ROOT, u);
    if (f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory()) { r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(r); }
    if (/^\/(assets|models|audio|vendor)\//.test(u) && u.indexOf('..') < 0) { // heavy assets live on the Cloudflare worker
      fetch('https://valorstrike-assets.itsmybirthdayim7.workers.dev' + u).then(async res => { if (!res.ok) { console.log('P404', u, res.status); r.writeHead(res.status); return r.end(); }
        r.writeHead(200, { 'content-type': res.headers.get('content-type') || MIME[path.extname(u)] || 'application/octet-stream' }); const buf = Buffer.from(await res.arrayBuffer()); r.end(buf); }).catch(e => { console.log('PFAIL', u, e.message); r.writeHead(502); r.end(); });
      return; }
    console.log('S404', u); r.writeHead(404); return r.end();
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--in-process-gpu', '--renderer-process-limit=1', '--disable-gpu-watchdog'] });
  const cx = await b.newContext({ viewport: { width: +(process.env.VW || 800), height: +(process.env.VH || 450) }, deviceScaleFactor: 1 });
  await cx.addInitScript(() => { try { localStorage.setItem('vs.gq', 'low'); localStorage.setItem('vs.gqb', 'low'); localStorage.setItem('vs.aa', '0'); window.__vsLight = 1; } catch (e) {} });
  // park requestAnimationFrame while a screenshot settles (work/pw_shot.cjs pattern)
  await cx.addInitScript(() => { if (window.__shotInstalled) return; window.__shotInstalled = 1; const raf = window.requestAnimationFrame.bind(window); let q = []; window.__shotHold = 0;
    window.requestAnimationFrame = f => raf(t => { if (window.__shotHold) { q.push(f); return; } f(t); });
    window.__shotRelease = () => { window.__shotHold = 0; const L = q; q = []; for (const f of L) raf(f); }; });
  const pg = await cx.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message.slice(0, 300)));
  pg.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 160)); });
  pg.on('requestfailed', r => { const u = r.url(); if (!/audio\/|ws:|riot-assets|analytics/.test(u)) console.log('REQFAIL', u.slice(0, 110), r.failure() && r.failure().errorText); });
  await pg.goto(url, { timeout: 60000 }); await pg.waitForTimeout(4000); console.log('LOADED');
  const E = s => pg.evaluate(x => window.__xe(x), s);
  await E(`J.pick='${AG}';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
  { const t0w = Date.now(); let said = 0; while (Date.now() - t0w < 480000) { const st = await pg.evaluate(() => ({ st: window.xCrash && xCrash.rec && xCrash.rec.stage })).catch(e => ({ err: e.message.slice(0, 80) })); if (st.st === 'playable') break; if (Date.now() - t0w > 15000 && !said) { said = 1; console.log('WAIT', JSON.stringify(st)); } await pg.waitForTimeout(3000); } console.log('PLAYABLE after', ((Date.now() - t0w) / 1000) | 0, 's'); }
  await pg.waitForTimeout(3000);
  await E(`window.__gd||(window.__gd=1,(()=>{const h=hurt;hurt=function(t){if(t===player)return;return h.apply(this,arguments);};})());drag=true;FV.buy=0;player.hp=100;FV.cr=9000;pause=function(){};window.__holdOn=0;(window.XHK||(window.XHK=[])).push(function(){if(window.__holdOn&&window.__holdP&&bots[0]&&bots[0].g)bots[0].g.position.set(window.__holdP.x,window.__holdP.y,window.__holdP.z);});(typeof allies!=="undefined"?allies:[]).forEach((a,i)=>{if(a.g){a.g.visible=false;a.g.position.set(player.x+500+i*20,player.y,player.z+500);}});bots.forEach((b,i)=>{b.g.visible=false;b.g.position.set(player.x+400,player.y,player.z+400+i*20)});true`);
  // fixed 50 ms game steps per rAF frame
  await E('XRT.step=0.1;XRT.max=0.1;window.__gf=0;(function f(){window.__gf++;requestAnimationFrame(f);})();true');
  const gf = () => pg.evaluate(() => window.__gf || 0);
  const gwait = async ms => { const s0 = await gf(), n = Math.max(1, Math.round(ms / 100)); for (let i = 0; i < 4000; i++) { if ((await gf()) - s0 >= n) return; await pg.waitForTimeout(50); } };
  const shot = async (tag) => { const f = path.join(OUT, `${AG}_${tag}.png`); await pg.evaluate(() => { window.__shotHold = 1; }).catch(() => {}); await pg.waitForTimeout(180);
    try { await pg.screenshot({ path: f, timeout: 120000 }); } finally { await pg.evaluate(() => window.__shotRelease && window.__shotRelease()).catch(() => {}); } console.log('SHOT', JSON.stringify([tag, f])); return f; };
  // face open ground, look at the effect area
  const by = await pg.evaluate(async () => { const X = c => window.__xe(c); let best = 0, ba = 0;
    for (let i = 0; i < 16; i++) { let d = 0; const y = i * Math.PI / 8; for (; d < 34; d += 0.5) if (X(`blocked(player.x-Math.sin(${y})*${d},player.z-Math.cos(${y})*${d},0.3,player.y)`)) break; if (d > best) { best = d; ba = y; } }
    X(`player.vx=0;player.vz=0;yaw=${ba};pitch=0;true`); return { yaw: ba, free: best }; });
  console.log('FACE', JSON.stringify(by));
  const home = await E('[player.x,player.y,player.z,yaw]');
  const reset = async (pitch, dist, bot) => {
    await E(`player.x=${home[0]};player.y=${home[1]};player.z=${home[2]};player.vx=0;player.vz=0;yaw=${home[3]};pitch=${pitch};J.eq=null;J.hp=100;player.hp=100;J.cd={c:0,q:0,e:0,x:0};J.c=2;J.q=8;J.e=2;J.ult=8;try{setScope&&setScope(false)}catch(e){}try{rgEnd()}catch(e){}try{chxAnchorAura(false)}catch(e){}try{xCancelAll&&xCancelAll()}catch(e){}true`);
    await E(`window.__P=(function(){const f=Math.sin(yaw),g=Math.cos(yaw),x=player.x-Math.sin(yaw)*${dist},z=player.z-Math.cos(yaw)*${dist};let y=player.y;try{const q=groundAt(x,z,0.3,player.y);if(Number.isFinite(q))y=q;}catch(e){}return {x:x,y:y,z:z};})();true`);
    await E(`try{dfxReset()}catch(e){};try{if(typeof chxReset==="function")chxReset()}catch(e){};try{if(typeof KAD!=="undefined"&&KAD.live){for(var ki=KAD.live.length-1;ki>=0;ki--){try{var kr=KAD.live[ki].root;if(kr&&kr.parent)kr.parent.remove(kr);}catch(e){}KAD.live.splice(ki,1);}}}catch(e){};try{if(typeof b11Rdv!=="undefined"){b11Rdv.on=0;if(b11Rdv.el)b11Rdv.el.style.display="none";}}catch(e){};window.__holdOn=0;(typeof allies!=="undefined"?allies:[]).forEach((a,i)=>{if(a.g){a.g.visible=false;a.g.position.set(player.x+500+i*20,player.y,player.z+500);}});true`);
    if (bot) { await E(`bots[0].alive=true;bots[0].hp=1000;bots[0].g.visible=true;bots[0].g.position.set(window.__P.x,window.__P.y,window.__P.z);window.__holdP={x:window.__P.x,y:window.__P.y,z:window.__P.z};window.__holdOn=1;window.__botOn=1;true`); }
    else { await E(`bots[0].g.visible=false;bots[0].g.position.set(player.x+400,player.y,player.z+400);window.__botOn=0;true`); }
    await gwait(300);
  };
  const key = async (code, ms = 80) => { await pg.keyboard.down(code); await gwait(ms); await pg.keyboard.up(code); };
  const click = async (right, ms = 60) => { await pg.mouse.down({ button: right ? 'right' : 'left' }); await gwait(ms); await pg.mouse.up({ button: right ? 'right' : 'left' }); };

  const shotNow = async (tag) => { const f = path.join(OUT, `${AG}_${tag}.png`); await pg.evaluate(() => { window.__shotHold = 1; }).catch(() => {}); await pg.waitForTimeout(150);
    try { await pg.screenshot({ path: f, timeout: 120000 }); } finally { await pg.evaluate(() => window.__shotRelease && window.__shotRelease()).catch(() => {}); } console.log('SHOT', JSON.stringify([tag, f])); };
  for (const S of SLOTS) {
    if (AG === 'Chamber' && S === 'C') { // Trademark: placed trap body, then trigger = 6 m slow field
      await reset(-0.16, 5.2, false);
      await E(`window.__tm=chxTrademarkPlace({x:__P.x,y:__P.y,z:__P.z});true`); await gwait(200);
      await shot('C_1_trap');
      await E(`bcTmField(__P.x,__P.z,__P.y);true`); await gwait(250);
      await shot('C_2_field');
      await gwait(900); await shot('C_3_field_late');
      await E(`window.__tm&&window.__tm.end&&window.__tm.end();true`);
    }
    if (AG === 'Chamber' && S === 'Q') { // Headhunter: equip, ADS, fire at a bot 10 m ahead, impact sparks
      await reset(0, 10.5, true);
      await E(`(()=>{const f=camera.getWorldDirection(new THREE.Vector3());f.y=0;f.normalize();const o=camera.getWorldPosition(new THREE.Vector3());window.__holdP={x:o.x+f.x*10.5,y:player.y,z:o.z+f.z*10.5};window.__holdOn=1;bots[0].hp=1000;bots[0].alive=true;bots[0].g.visible=true;})();true`);
      await key('KeyQ'); await gwait(450);
      await click(true); await gwait(350); await shot('Q_1_ads');
      await E(`((s,c)=>{player.x-=c*0.45;player.z+=s*0.45;})(Math.sin(yaw),Math.cos(yaw));true`); await gwait(100);
      await pg.mouse.down({ button: 'left' }); await pg.mouse.up({ button: 'left' }); await shotNow('Q_2_fire');
      await gwait(50); await shotNow('Q_3_impact');
      await click(true); await gwait(120);
    }
    if (AG === 'Chamber' && S === 'E') { // Rendezvous: anchor body, teleport burst, anchor pickup
      await reset(-0.2, 5.0, false);
      await E(`window.__an=chxAnchorPlace({x:__P.x,y:__P.y,z:__P.z});true`); await gwait(320);
      await shot('E_1_anchor');
      await E(`chxRendezvous({x:__P.x,y:__P.y,z:__P.z},{caster:true});true`); await gwait(180);
      await shot('E_2_tp');
      await gwait(350); await shot('E_3_tp_late');
      await E(`window.__an&&window.__an.end&&window.__an.end();true`); await shotNow('E_4_pickup');
    }
    if (AG === 'Chamber' && S === 'X') { // Tour De Force: scoped frame, shot + kill burst / slow field
      await reset(0, 11, true);
      await E(`(()=>{const f=camera.getWorldDirection(new THREE.Vector3());f.y=0;f.normalize();const o=camera.getWorldPosition(new THREE.Vector3());window.__holdP={x:o.x+f.x*11,y:player.y,z:o.z+f.z*11};window.__holdOn=1;bots[0].hp=1000;bots[0].alive=true;bots[0].g.visible=true;})();true`);
      await key('KeyX'); await gwait(2500);
      await E(`BC.cd=0;true`); await gwait(50);
      await click(true); await gwait(900); await shot('X_1_scope');
      await E(`BC.cd=0;try{bots[0].hp=100;}catch(e){}true`);
      await gwait(100);
      await click(false, 50); await gwait(80); await E(`((s,c)=>{player.x-=c*1.25;player.z+=s*1.25;})(Math.sin(yaw),Math.cos(yaw));true`); await gwait(70); await shot('X_2_shot');
      await gwait(280); await shot('X_3_impact');
      await click(true); await gwait(100);
    }
    if (AG === 'Chamber') { await E(`try{setScope(false)}catch(e){};BC.eq='';BC.td=0;J.ult=8;true`); }
    if (AG === 'Vyse' && S === 'C') { // Razorvine: active zone
      await reset(-0.22, 5.6, false);
      await E(`vyxRazorvine({x:__P.x,y:__P.y,z:__P.z},6.25,6);true`); await gwait(150);
      await shot('C_1_grow');
      await gwait(450); await shot('C_2_zone');
      await gwait(900); await shot('C_3_zone_late');
    }
    if (AG === 'Vyse' && S === 'Q') { // Shear: liquid-metal wall
      await reset(0.02, 6.2, false);
      await E(`vyxShear({x:__P.x,y:__P.y,z:__P.z},yaw,5,6);true`); await gwait(160);
      await shot('Q_1_rise');
      await gwait(500); await shot('Q_2_wall');
      await gwait(700); await shot('Q_3_wall_late');
    }
    if (AG === 'Vyse' && S === 'E') { // Arc Rose: placed rose, then flash
      await reset(-0.12, 4.2, false);
      await E(`window.__rs=vyxArcRose({x:__P.x+0.9,y:__P.y,z:__P.z},30);true`); await gwait(250);
      await shot('E_1_rose');
      await E(`vyxArcRoseFlash({x:__P.x+0.9,y:__P.y,z:__P.z});true`); await gwait(120);
      await shot('E_2_flash');
      await gwait(220); await shot('E_3_flash_late');
      await E(`window.__rs&&window.__rs.end&&window.__rs.end();true`);
    }
    if (AG === 'Vyse' && S === 'X') { // Steel Garden: windup filigree, then eruption
      await reset(-0.34, 6.5, false);
      await E(`vyxSteelGarden({x:player.x,y:player.y,z:player.z},A18C.garden.r,A18C.garden.wind+A18C.garden.jam);true`); await gwait(300);
      await shot('X_1_wind');
      await gwait(2300); await shot('X_2_wind_late');
      await gwait(2400); await shot('X_3_erupt');
      await gwait(900); await shot('X_4_full');
    }
    await gwait(300);
  }
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
