// Hitch probe: starts an offline 5v5 match through the load gate in real Chrome (headed: needs a GPU), then performs player actions
// (walk, turn, fire, reload, switch, abilities, jump / crouch) while recording every frame. For each slow frame it logs the action
// phase and what the frame created: new shader programs (a compile), textures (an upload), geometries; plus the frame's JS time.
// A frame that created a program / texture is a first-use hitch the warm-up missed; one that created nothing is GPU / OS time.
//   node work/hitch_probe.cjs [map=ascent] [secPerPhase=6]       env: SLOW=26 (ms)  HEADLESS=1  OUT=<json>  CHROME=0
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = path.join(__dirname, '..');
function findPlaywright() { if (process.env.PLAYWRIGHT) return process.env.PLAYWRIGHT; const npx = path.join(process.env.HOME || '', '.npm', '_npx'); try { for (const d of fs.readdirSync(npx)) { const q = path.join(npx, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } } catch (e) {} return 'playwright'; }
const { chromium } = require(findPlaywright());
const MAP = process.argv[2] || 'ascent', SEC = +process.argv[3] || 6, SLOW = +process.env.SLOW || 26;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') /* QS passes a query string through */ { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const url = 'http://127.0.0.1:' + srv.address().port + '/index.html' + (process.env.QS || '');
  const browser = await chromium.launch({ ...(process.env.CHROME === '0' ? {} : { channel: 'chrome' }), headless: !!process.env.HEADLESS });
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })).newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message.slice(0, 160)));
  await page.goto(url); await page.waitForTimeout(4000);
  const E0 = s => page.evaluate(x => window.__xe(x), s);
  await E0(`window.__ND={seen:new Set(),fresh:[],on:false};{const rbd=renderer.renderBufferDirect.bind(renderer);renderer.renderBufferDirect=function(cam,sc,geo,mat,obj,grp){try{const m=Array.isArray(mat)?mat[grp&&grp.materialIndex||0]:mat;const k=(m&&m.uuid)+'|'+(obj.isSkinnedMesh?'S':'')+(obj.isInstancedMesh?'I':'')+(obj.isLine?'L':'')+(obj.isPoints?'P':'')+(geo&&geo.attributes&&geo.attributes.color?'c':'')+(m&&m.side);if(!__ND.seen.has(k)){__ND.seen.add(k);if(__ND.on)__ND.fresh.push((obj.name||obj.type)+'/'+(m&&(m.name||m.type))+(obj.isSkinnedMesh?' skinned':''));}}catch(e){}return rbd(cam,sc,geo,mat,obj,grp);};}`);
  const E = s => page.evaluate(x => window.__xe(x), s);
  await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
  await page.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 300000 });
  await page.waitForTimeout(8000);
  const res = await page.evaluate(async ([SEC, SLOW]) => {
    const X = c => window.__xe(c), sleep = ms => new Promise(r => setTimeout(r, ms));
    const key = (c, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true }));
    const tap = async (c, ms = 60) => { key(c, 1); await sleep(ms); key(c, 0); };
    const cv = X('renderer.domElement'), md = b => cv.dispatchEvent(new MouseEvent('mousedown', { button: b, bubbles: true, cancelable: true })), mu = b => { dispatchEvent(new MouseEvent('mouseup', { button: b, bubbles: true })); cv.dispatchEvent(new MouseEvent('mouseup', { button: b, bubbles: true })); };
    const look = (dx, dy) => dispatchEvent(new MouseEvent('mousemove', { movementX: dx, movementY: dy, bubbles: true }));
    const info = X('renderer.info'); X('__ND.on=true'); let phase = 'warm', prev = null, last = null; const frames = [], slow = [], sum = {};
    const st = () => X("({x:player.x,z:player.z,yaw:yaw,ammo:ammo,rsv:rsv,rel:reloading,wep:rw,hp:player.hp,paused:paused})");
    const cbT = { v: 0 }; const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = f => raf(t => { const s0 = performance.now(); f(t); cbT.v += performance.now() - s0; });
    (function tick(t) { const cur = { p: info.programs ? info.programs.length : 0, t: info.memory.textures, g: info.memory.geometries };
      if (prev) { const dt = t - last, o = sum[phase] || (sum[phase] = { n: 0, s: 0, slow: 0, o50: 0, max: 0, prog: 0, tex: 0, geo: 0 }); o.n++; o.s += dt; if (dt > SLOW) o.slow++; if (dt > 50) o.o50++; if (dt > o.max) o.max = dt;
        const dp = cur.p - prev.p, dtx = cur.t - prev.t, dg = cur.g - prev.g; if (dp > 0) o.prog += dp; if (dtx > 0) o.tex += dtx; if (dg > 0) o.geo += dg;
        const nd = X('__ND.fresh.splice(0)'); if (dt > SLOW || dp > 0 || nd.length) slow.push({ ph: phase, at: Math.round(t), dt: +dt.toFixed(1), prog: dp, tex: dtx, geo: dg, js: +cbT.v.toFixed(1), newDraw: nd.slice(0, 6) }); }
      cbT.v = 0; prev = cur; last = t; raf(tick); })(performance.now());
    const loaf = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration > 60) loaf.push({ ph: phase, d: Math.round(e.duration), b: Math.round(e.blockingDuration), rs: Math.round((e.renderStart || 0) - e.startTime), sc: e.scripts.map(x => [x.invoker, x.sourceFunctionName, Math.round(x.duration), Math.round(x.forcedStyleAndLayoutDuration), x.sourceCharPosition].join('|')).slice(0, 4) }); }).observe({ type: 'long-animation-frame' }); } catch (e) {}
    const alive = setInterval(() => { try { X('player.hp=100'); } catch (e) {} }, 400);
    X('drag=true'); const snaps = {};
    const run = async (name, fn) => { phase = name; if (!/switch/.test(name)) { await tap('Digit1'); await sleep(900); } const a = await st(); const end = performance.now() + SEC * 1000; await fn(end); snaps[name] = [a, await st()]; };
    const until = async (end, fn) => { while (performance.now() < end) await fn(); };
    await run('idle', async e => { await sleep(SEC * 1000); });
    await run('walk+strafe', async e => { key('KeyW', 1); let i = 0; await until(e, async () => { const c = i++ % 2 ? 'KeyA' : 'KeyD'; key(c, 1); await sleep(500); key(c, 0); }); key('KeyW', 0); });
    await run('turn', async e => { let i = 0; await until(e, async () => { look(i++ % 80 < 40 ? 35 : -35, 0); await sleep(8); }); });
    await run('fire hold', async e => { md(0); await sleep(SEC * 1000); mu(0); });
    await run('fire+move+look', async e => { key('KeyW', 1); md(0); let i = 0; await until(e, async () => { look(i++ % 100 < 50 ? 30 : -30, i % 60 < 30 ? 4 : -4); await sleep(8); }); mu(0); key('KeyW', 0); });
    await run('reload', async e => { await until(e, async () => { await tap('KeyR'); await sleep(1800); }); });
    await run('weapon switch', async e => { let i = 0; await until(e, async () => { await tap(['Digit1', 'Digit2', 'Digit3'][i++ % 3]); await sleep(600); }); });
    for (const [n, k] of [['ability C', 'KeyC'], ['ability Q', 'KeyQ'], ['ability E', 'KeyE'], ['ult X', 'KeyX']]) await run(n, async e => { await until(e, async () => { await tap(k); await sleep(200); md(0); await sleep(150); mu(0); await sleep(900); }); });
    await run('jump', async e => { await until(e, async () => { await tap('Space'); await sleep(700); }); });
    await run('crouch', async e => { await until(e, async () => { key('ControlLeft', 1); await sleep(500); key('ControlLeft', 0); await sleep(500); }); });
    await run('combat (near enemies)', async e => { md(0); let i = 0; await until(e, async () => { try { X(`(()=>{const L=bots.filter(b=>b.alive&&b.g);if(!L.length)return;const b=L[${i++}%L.length],p=b.g.position;player.x=p.x+3*Math.cos(${i}*1.3);player.z=p.z+3*Math.sin(${i}*1.3);player.y=p.y;yaw=Math.atan2(-(p.x-player.x),-(p.z-player.z));})()`); } catch (er) {} for (let k = 0; k < 5; k++) { look(k % 2 ? 12 : -12, 0); await sleep(300); } }); mu(0); });
    await run('combat 2 (abilities in a fight)', async e => { let i = 0; await until(e, async () => { try { X(`(()=>{const L=bots.filter(b=>b.alive&&b.g);if(!L.length)return;const b=L[${i++}%L.length],p=b.g.position;player.x=p.x+4*Math.cos(${i}*0.9);player.z=p.z+4*Math.sin(${i}*0.9);player.y=p.y;})()`); } catch (er) {} md(0); await tap(['KeyC', 'KeyQ', 'KeyE'][i % 3]); await sleep(400); mu(0); await sleep(800); }); });
    clearInterval(alive); phase = 'end'; await sleep(200); window.requestAnimationFrame = raf;
    return { sum, slow, snaps, loaf };
  }, [SEC, SLOW]);
  console.log('phase'.padEnd(16), 'frames avgMs slow >50 maxMs | new: programs textures geometries | state change');
  for (const k in res.sum) { const o = res.sum[k], [a, b] = res.snaps[k] || [{}, {}]; const ch = []; if (a.ammo !== b.ammo) ch.push('ammo ' + a.ammo + '->' + b.ammo); if (a.rsv !== b.rsv) ch.push('reserve ' + a.rsv + '->' + b.rsv); if (Math.hypot((b.x || 0) - (a.x || 0), (b.z || 0) - (a.z || 0)) > 0.5) ch.push('moved'); if (Math.abs((b.yaw || 0) - (a.yaw || 0)) > 0.05) ch.push('turned'); if (a.wep !== b.wep) ch.push('wep ' + a.wep + '->' + b.wep);
    console.log(k.padEnd(16), String(o.n).padStart(6), (o.s / o.n).toFixed(1).padStart(5), String(o.slow).padStart(4), String(o.o50).padStart(4), String(Math.round(o.max)).padStart(5), '|', String(o.prog).padStart(8), String(o.tex).padStart(8), String(o.geo).padStart(10), '|', ch.join(', ')); }
  const made = res.slow.filter(f => f.prog || f.tex || f.geo || (f.newDraw && f.newDraw.length)); console.log('\nframes with first-use work (new program / texture / geometry / first draw of a material):', made.length); for (const f of made.slice(0, 40)) console.log(' ', JSON.stringify(f));
  console.log('\nslowest frames:'); for (const f of res.slow.sort((a, b) => b.dt - a.dt).slice(0, 12)) console.log(' ', JSON.stringify(f));
  console.log('\nlong animation frames (>60 ms):'); for (const f of res.loaf.slice(0, 20)) console.log(' ', JSON.stringify(f));
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(res));
  await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
