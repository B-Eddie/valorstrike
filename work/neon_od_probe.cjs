// Neon Overdrive (X) first-person probe: fresh page per cast, real Chrome (headless:false), hardware.
// usage: SHOTS=work/validation/visual/neon_od node work/neon_od_probe.cjs
// Logs the Overdrive pose state (XOD.w / XAF.mode), whether the gun is hidden, the camera-space right hand point,
// the finger straightness, and fires the beam while the hand pose is up (screenshots before / during the beam).
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = '/Users/eddieb/Coding_Projects/valorstrike';
function fp() { const n = path.join(process.env.HOME || '', '.npm', '_npx'); for (const d of fs.readdirSync(n)) { const q = path.join(n, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } return 'playwright'; }
const { chromium } = require(fp());
const SH = process.env.SHOTS || 'work/validation/visual/neon_od'; fs.mkdirSync(SH, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.bin': 'application/octet-stream', '.gltf': 'model/gltf+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch({ channel: 'chrome', headless: false });
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  pg.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
  pg.on('console', (m) => { if (m.type() === 'error' && !/xskFinTick|Failed to load|    at /.test(m.text())) console.log('CONSOLE', m.text().slice(0, 200)); });
  await pg.goto(url); await pg.waitForTimeout(3500); const E = (s) => pg.evaluate((x) => window.__xe(x), s);
  await E(`J.pick='Neon';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
  try { await pg.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 200000 }); }
  catch (e) { console.log('LOADFAIL'); await b.close(); srv.close(); return; }
  await pg.waitForTimeout(4000);
  // sit still, take no damage, aim at open sky-ish space so the beam is visible
  await E(`window.__gd||(window.__gd=1,(()=>{const h=hurt;hurt=function(t){if(t===player)return;return h.apply(this,arguments);};})());drag=true;FV.buy=0;player.hp=100;FV.cr=9000;pause=function(){};
    try{paused=false;const pm=document.getElementById('xPause');pm&&(pm.style.display='none')}catch(e){}
    player.x=${await E("player.x")};player.z=${await E("player.z")};yaw=yaw;pitch=-0.02;
    bots.forEach((b,i)=>{b.g.position.set(player.x-Math.sin(yaw)*(14+i*4),player.y,player.z-Math.cos(yaw)*(14+i*4))});true`);
  const st = `JSON.stringify({od:(J.a18&&J.a18.od)||0,ammo:J.a18&&J.a18.odAmmo,xw:(window.XOD?+XOD.w.toFixed(3):null),xt:window.XOD?+XOD.t.toFixed(2):null,xerr:(window.XOD&&XOD.err)||null,
    xaf:typeof XAF!=='undefined'&&XAF.last?XAF.last.ph+':'+XAF.last.set:null,gun:gun.visible,kn:knife.visible,fp:!!(XV&&XV.fp&&XV.fp.root&&XV.fp.root.visible),
    rig:!!(XAF.cur&&XAF.cur.root&&XAF.cur.root.visible),fx:(J.a18fx||[]).map(e=>e.kind).join(','),sc:scene.children.length})`;
  const hand = `(()=>{try{const R=XAF.rig&&XAF.rig.Neon;if(!R||!R.sc)return 'norig';R.sc.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const inv=new THREE.Matrix4().copy(camera.matrixWorld).invert();const g=n=>{const o=R.sc.getObjectByName(n);if(!o)return null;const v=o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);return [+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3)];};
    const d=(a,b)=>{const A=R.sc.getObjectByName(a),B=R.sc.getObjectByName(b);if(!A||!B)return null;return +A.getWorldPosition(new THREE.Vector3()).distanceTo(B.getWorldPosition(new THREE.Vector3())).toFixed(3);};
    return JSON.stringify({hand:g('R_Hand'),m1:g('R_Middle1'),tip:g('R_Middle3'),idx:g('R_Index3'),elb:g('R_Elbow'),
      seg:[d('R_Hand','R_Middle1'),d('R_Middle1','R_Middle2'),d('R_Middle2','R_Middle3')],
      beam:(()=>{try{const p=typeof xOdBeamFrom==='function'?xOdBeamFrom(new THREE.Vector3(0,0,-1)):null;return p?[+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)]:null}catch(e){return 'err'}})()});}catch(e){return 'err '+e.message}})()`;
  console.log('pre', await E(st));
  await E('J.ult=99;J.cd.x=0;J.c=2;J.q=2;J.e=2;J.a18.od=0;J.eq=null');
  await pg.waitForTimeout(400);
  await pg.evaluate(async () => { const kk = (d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyX', key: 'x', bubbles: true })); kk(1); await new Promise((r) => setTimeout(r, 90)); kk(0); });
  await pg.waitForTimeout(700);
  console.log('cast', await E(st)); console.log('hand', await E(hand));
  await pg.screenshot({ path: `${SH}/Neon_x_hold.png` });
  // fire: hold the left button down for ~1.3 s, capture mid-beam
  await pg.evaluate(() => { const cv = window.__xe('renderer.domElement'); cv.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true, cancelable: true })); });
  await pg.waitForTimeout(420);
  console.log('beam', await E(st)); console.log('hand2', await E(hand));
  await pg.screenshot({ path: `${SH}/Neon_x_beam.png` });
  await pg.waitForTimeout(700);
  await pg.screenshot({ path: `${SH}/Neon_x_beam2.png` });
  await pg.evaluate(() => { const cv = window.__xe('renderer.domElement'); cv.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true, cancelable: true })); });
  await pg.waitForTimeout(900);
  console.log('after', await E(st));
  await pg.screenshot({ path: `${SH}/Neon_x_after.png` });
  // ult over: the hand must lower and the gun come back
  await E('J.a18.od=0.05');
  await pg.waitForTimeout(900);
  console.log('over', await E(st));
  await pg.screenshot({ path: `${SH}/Neon_x_over.png` });
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
