// usage: SHOTS=dir node work/omen_cover_probe.cjs
// 1. Dark Cover placement shows the marker distance in metres (E to equip, hold FIRE to push the marker out).
// 2. Standing inside the cast cloud must NOT block the view (Dark Cover is hollow): the frame from inside has to
//    look like the frame from the same spot with no smoke, while a generic cloud in the same spot does block it.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = '/Users/eddieb/Coding_Projects/valorstrike';
function fp() { const n = path.join(process.env.HOME || '', '.npm', '_npx'); for (const d of fs.readdirSync(n)) { const q = path.join(n, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } return 'playwright'; }
const { chromium } = require(fp());
const SH = process.env.SHOTS || '/tmp/omc'; fs.mkdirSync(SH, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ channel: 'chrome', headless: false });
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  pg.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html'); await pg.waitForTimeout(3500);
  const E = (s) => pg.evaluate((x) => window.__xe(x), s);
  await E(`J.pick='Omen';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
  await pg.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 200000 });
  await pg.waitForTimeout(4000);
  await E('drag=true;FV.buy=0;player.hp=100;FV.cr=9000;pause=function(){};J.e=2;J.cd.e=0;if(!window.__ka){window.__ka=1;setInterval(()=>{try{bots.forEach(b=>{b.hp=1e9;b.alive=true});if(FV.buy>0)FV.buy=0;}catch(e){}},120);}1');
  await E(`window.__st=function(){const c=renderer.domElement,w=c.width,h=c.height;renderer.render(scene,camera);const gl=renderer.getContext(),px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);let a=[0,0,0],n=0,bx=[0,0,0],nn=0;const x0=w/2-120|0,x1=w/2+120|0,y0=h/2-70|0,y1=h/2+70|0;for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){const i=(y*w+x)*4;a[0]+=px[i];a[1]+=px[i+1];a[2]+=px[i+2];n++;if(x>=x0&&x<=x1&&y>=y0&&y<=y1){bx[0]+=px[i];bx[1]+=px[i+1];bx[2]+=px[i+2];nn++;}}const L=document.getElementById("xDarkDist");return {mean:a.map(v=>Math.round(v/n)),box:bx.map(v=>Math.round(v/nn)),fog:!!(XSMI.m&&XSMI.m.visible),lab:L?{d:L.style.display,t:L.textContent,l:L.style.left,top:L.style.top}:null,eq:J.eq?J.eq.st+":"+(J.eq.k||""):null,hold:(typeof xEqHold==="function"&&J.eq)?xEqHold(J.eq):"",md:J.eq&&Number.isFinite(J.eq.md)?+J.eq.md.toFixed(1):null,mesh:!!(typeof xDarkMesh!=="undefined"&&xDarkMesh&&xDarkMesh.visible),smokes:J.smokes.map(s=>({r:s.r,om:!!s.om,d:+Math.hypot(camera.position.x-s.p.x,camera.position.y-s.p.y,camera.position.z-s.p.z).toFixed(2)}))};};1`);
  const base = await E('JSON.stringify(window.__st())').then(JSON.parse);
  console.log('base', JSON.stringify(base));
  // 1. equip Dark Cover (E) then hold FIRE: the marker goes out and reads its distance
  await pg.keyboard.press('KeyE');
  await pg.waitForTimeout(700);
  console.log('after E', await E('JSON.stringify({eq:J.eq&&J.eq.st,hold:(typeof xEqHold==="function"&&J.eq)?xEqHold(J.eq):""})'));
  await pg.mouse.move(640, 360);
  await pg.mouse.down();
  await pg.waitForTimeout(1300);
  const mark = await E('JSON.stringify(window.__st())').then(JSON.parse);
  console.log('marker hold', JSON.stringify({ st: mark.eq, hold: mark.hold, md: mark.md, lab: mark.lab, mesh: mark.mesh }));
  await pg.screenshot({ path: `${SH}/dark_cover_marker.jpg`, type: 'jpeg', quality: 88 });
  await pg.mouse.up();
  await pg.waitForTimeout(200);
  // 2. cast it (E again), move the player into the cloud, and look: the view must NOT be blocked
  await pg.keyboard.press('KeyE');
  await pg.waitForTimeout(1200);
  const cast = await E(`JSON.stringify((()=>{const s=J.smokes[J.smokes.length-1];if(!s)return null;player.x=s.p.x;player.z=s.p.z;player.y=Math.max(0,s.p.y-1.7);player.vx=0;player.vz=0;return {om:!!s.om,r:s.r,t:+s.t.toFixed(1)}})())`).then(JSON.parse);
  console.log('cast', JSON.stringify(cast));
  await pg.waitForTimeout(900);
  const inside = await E('JSON.stringify(window.__st())').then(JSON.parse);
  console.log('inside Dark Cover', JSON.stringify(inside));
  await pg.screenshot({ path: `${SH}/dark_cover_inside.jpg`, type: 'jpeg', quality: 88 });
  fs.writeFileSync(`${SH}/omen_cover.json`, JSON.stringify({ base, mark, cast, inside }, null, 1));
  await pg.context().close(); await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
