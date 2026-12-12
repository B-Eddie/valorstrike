// usage: SHOTS=dir node work/smoke_inside_probe.cjs
// Does a smoke still cover the view when the player stands in it, and when the eye is right at its wall?
// Places a cloud on the player, one 4.15 m ahead (eye ~at the 4.1 m wall = half in) and one 9 m ahead (outside),
// for the engine ball and for Omen's Dark Cover dome. Reads the framebuffer (mean + centre colour) after a forced
// render, so the check does not depend on a screenshot, and saves the frames for the eye.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = '/Users/eddieb/Coding_Projects/valorstrike';
function fp() { const n = path.join(process.env.HOME || '', '.npm', '_npx'); for (const d of fs.readdirSync(n)) { const q = path.join(n, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } return 'playwright'; }
const { chromium } = require(fp());
const SH = process.env.SHOTS || '/tmp/smk'; fs.mkdirSync(SH, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.bin': 'application/octet-stream', '.gltf': 'model/gltf+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch({ channel: 'chrome', headless: false });
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  pg.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 160)));
  pg.on('console', (m) => { if (m.type() === 'error' && !/xskFinTick|Failed to load|    at /.test(m.text())) console.log('CONSOLE', m.text().slice(0, 160)); });
  await pg.goto(url); await pg.waitForTimeout(3500);
  const E = (s) => pg.evaluate((x) => window.__xe(x), s);
  await E(`J.pick='Jett';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
  await pg.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 200000 });
  await pg.waitForTimeout(4000);
  await E('window.__gd||(window.__gd=1,(()=>{const h=hurt;hurt=function(t){if(t===player)return;return h.apply(this,arguments);};})());drag=true;FV.buy=0;player.hp=100;FV.cr=9000;pause=function(){};if(!window.__ka){window.__ka=1;setInterval(()=>{try{bots.forEach(b=>{b.hp=1e9;b.alive=true});if(typeof roundOver!="undefined"&&roundOver)roundOver=false;if(FV.buy>0)FV.buy=0;}catch(e){}},120);}1');
  // framebuffer stats after a forced render: mean of the whole frame and of the central box the crosshair sits in
  await E(`window.__st=function(){const c=renderer.domElement,w=c.width,h=c.height;renderer.render(scene,camera);const gl=renderer.getContext(),px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);let a=[0,0,0],n=0,bx=[0,0,0],nn=0;const x0=w/2-120|0,x1=w/2+120|0,y0=h/2-70|0,y1=h/2+70|0;for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){const i=(y*w+x)*4;a[0]+=px[i];a[1]+=px[i+1];a[2]+=px[i+2];n++;if(x>=x0&&x<=x1&&y>=y0&&y<=y1){bx[0]+=px[i];bx[1]+=px[i+1];bx[2]+=px[i+2];nn++;}}return {mean:a.map(v=>Math.round(v/n)),box:bx.map(v=>Math.round(v/nn)),ins:!!(XSMI.m&&XSMI.m.visible),scale:XSMI.m?+XSMI.m.scale.x.toFixed(2):0,fog:XSMI.m?"#"+XSMI.m.material.uniforms.uC.value.getHexString():"",smokes:J.smokes.map(s=>({r:s.r,cyl:!!s.cyl,d:+Math.hypot(camera.position.x-s.p.x,camera.position.y-s.p.y,camera.position.z-s.p.z).toFixed(2),vis:s.m.visible}))};};1`);
  const home = await E('[player.x,player.y,player.z]');
  await E(`player.x=${home[0]};player.y=${home[1]};player.z=${home[2]};pitch=0;yaw=0;1`);
  await pg.waitForTimeout(600);
  const clear = `try{J.smokes.forEach(s=>{try{jRel(s.m)}catch(e){}});J.smokes.length=0}catch(e){};try{omxReset()}catch(e){};1`;
  const cases = [
    ['base', null],
    ['inside', `a18Smoke({x:player.x,y:player.y,z:player.z},60,4.1,0x8a929a,0xd0c8da,1)`],
    ['half', `a18Smoke({x:player.x-Math.sin(yaw)*4.15,y:player.y,z:player.z-Math.cos(yaw)*4.15},60,4.1,0x8a929a,0xd0c8da,1)`],
    ['outside9', `a18Smoke({x:player.x-Math.sin(yaw)*9,y:player.y,z:player.z-Math.cos(yaw)*9},60,4.1,0x8a929a,0xd0c8da,1)`],
    // partial coverage: the eye is outside the ball, so the cloud is a disc over part of the view and the rest of
    // the plaza must still be visible ("half in, the visible half is visible")
    ['part6', `a18Smoke({x:player.x-Math.sin(yaw)*6,y:player.y,z:player.z-Math.cos(yaw)*6},60,4.1,0x8a929a,0xd0c8da,1)`],
    ['part8', `a18Smoke({x:player.x-Math.sin(yaw)*8,y:player.y,z:player.z-Math.cos(yaw)*8},60,4.1,0x8a929a,0xd0c8da,1)`],
    ['omen-inside', `omxCoverDome({x:player.x,y:player.y,z:player.z},4.1,60)`],
    ['omen-half', `omxCoverDome({x:player.x-Math.sin(yaw)*4.15,y:player.y,z:player.z-Math.cos(yaw)*4.15},4.1,60)`],
    // the real Dark Cover cast: the engine ball is created, pushed as the sight record, then hidden, and the dome drawn
    ['omen-cast', `(function(){const m=jM(smokeGeo,xSmokeM("s3x",0x22183a,0x8a5cff));m.position.set(player.x,player.y,player.z);scene.add(m);J.smokes.push({m,p:m.position,t:60,r:xSmk(m,4.1),om:1});m.visible=false;omxCoverDome({x:player.x,y:player.y,z:player.z},4.1,60);return 1})()`],
    ['jett-inside', `xCbCloud(player.x,player.y+1.9,player.z,60)`],
    ['jett-half', `xCbCloud(player.x-Math.sin(yaw)*3.4,player.y+1.9,player.z-Math.cos(yaw)*3.4,60)`]
  ];
  const out = {};
  for (const [name, call] of cases) {
    await E(clear);
    if (call) await E(call + ';1');
    await pg.waitForTimeout(1200);
    const st = await E('JSON.stringify(window.__st())').then(JSON.parse);
    out[name] = st;
    await pg.screenshot({ path: `${SH}/${name}.jpg`, type: 'jpeg', quality: 85 }).catch(() => {});
    console.log(name, JSON.stringify(st));
  }
  fs.writeFileSync(`${SH}/stats.json`, JSON.stringify(out, null, 1));
  await pg.context().close(); await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
