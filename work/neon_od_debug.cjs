// Neon Overdrive pose debug: boots Neon, casts X, then prints the pose-solver intermediates (target vs reachable).
// usage: node work/neon_od_debug.cjs
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = '/Users/eddieb/Coding_Projects/valorstrike';
function fp() { const n = path.join(process.env.HOME || '', '.npm', '_npx'); for (const d of fs.readdirSync(n)) { const q = path.join(n, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } return 'playwright'; }
const { chromium } = require(fp());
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
  await pg.goto(url); await pg.waitForTimeout(3500); const E = (s) => pg.evaluate((x) => window.__xe(x), s);
  await E(`J.pick='Neon';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
  await pg.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 200000 });
  await pg.waitForTimeout(4000);
  await E(`FV.buy=0;player.hp=100;pause=function(){};try{paused=false}catch(e){};J.ult=99;J.cd.x=0;J.a18.od=0;J.eq=null`);
  await pg.waitForTimeout(300);
  await pg.evaluate(async () => { const kk = (d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyX', key: 'x', bubbles: true })); kk(1); await new Promise((r) => setTimeout(r, 90)); kk(0); });
  await pg.waitForTimeout(900);
  const dbg = await E(`(()=>{const R=XAF.rig&&XAF.rig.Neon;if(!R||!R.sc)return 'norig';const rt=R.root;camera.updateMatrixWorld(true);R.sc.updateMatrixWorld(true);
    const inv=new THREE.Matrix4().copy(camera.matrixWorld).invert();
    const g=n=>{const o=R.sc.getObjectByName(n);if(!o)return null;const v=o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);return [+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3)];};
    const P=window.xOdFP.key(window.XOD?window.XOD.w:1);
    const M0=new THREE.Matrix4().compose(rt.position,rt.quaternion,new THREE.Vector3(1,1,1)).invert();rt.updateMatrixWorld(true);
    const t=new THREE.Vector3(P.h[0],P.h[1],P.h[2]).applyMatrix4(M0);rt.localToWorld(t);
    const tc=t.clone().applyMatrix4(inv);
    const A=R.sc.getObjectByName('R_Shoulder'),B=R.sc.getObjectByName('R_Elbow'),C=R.sc.getObjectByName('R_Hand');
    const wa=A.getWorldPosition(new THREE.Vector3()),wb=B.getWorldPosition(new THREE.Vector3()),wc=C.getWorldPosition(new THREE.Vector3());
    return JSON.stringify({w:window.XOD?+window.XOD.w.toFixed(3):null,root:[rt.position.x,rt.position.y,rt.position.z].map(v=>+v.toFixed(3)),scale:[rt.scale.x,rt.scale.y,rt.scale.z].map(v=>+v.toFixed(3)),
      tgtC:[+tc.x.toFixed(3),+tc.y.toFixed(3),+tc.z.toFixed(3)],tgtW:[+t.x.toFixed(3),+t.y.toFixed(3),+t.z.toFixed(3)],
      sh:g('R_Shoulder'),clav:g('R_Clavicle'),elb:g('R_Elbow'),hand:g('R_Hand'),k:g('R_Middle1'),tip:g('R_Middle3'),
      L1:+wa.distanceTo(wb).toFixed(3),L2:+wb.distanceTo(wc).toFixed(3),reach:+wa.distanceTo(t).toFixed(3),
      fov:camera.fov,aspect:+camera.aspect.toFixed(3),rootParent:rt.parent&&rt.parent.type});})()`);
  console.log(dbg);
  await pg.screenshot({ path: 'work/validation/visual/neon_od/debug.png' });
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
