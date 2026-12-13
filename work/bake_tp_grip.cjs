// Bakes the third-person grip poses (XGRIP.fp in work/grip_runtime.js) from VALORANT's own first-person idle animations,
// which already put the firing hand and its fingers on each gun. For each weapon: the right hand bone's position from the
// trigger and its orientation (gun model space), and each finger joint's orientation relative to the hand. Support hands
// stay procedural (several idles hold one-handed or let go).
// Usage: node work/bake_tp_grip.cjs   (needs Chrome + local/pw playwright; rewrites the XGRIP.fp line in grip_runtime.js)
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const root = path.join(__dirname, '..');
const { chromium } = require(path.join(root, 'local/pw/node_modules/playwright'));
const WEAPONS = ['Classic', 'Shorty', 'Frenzy', 'Ghost', 'Bandit', 'Sheriff', 'Stinger', 'Spectre', 'Bucky', 'Judge', 'Bulldog', 'Guardian', 'Phantom', 'Vandal', 'Warden', 'Marshal', 'Outlaw', 'Operator', 'Ares', 'Odin'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm' };
const inPage = `(async(WEAPONS)=>{
 const out={},info={},r4=(a)=>a.map(n=>+n.toFixed(4));
 for(const w of WEAPONS){
  const F=await xvFPLoad('Jett',w); xvFPPlay(F,'idle'); F.am.update(.01); F.gm.update(.01); F.root.updateMatrixWorld(true);
  const wsInv=F.ws.matrixWorld.clone().invert(), bone=(n)=>F.sc.getObjectByName(n);
  const gl=await xvLoad(w.toLowerCase()), sock=xvStatic(gl,XV.config[w.toLowerCase()]).userData.sock;
  const pose=(o)=>{const p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();new THREE.Matrix4().multiplyMatrices(wsInv,o.matrixWorld).decompose(p,q,s);return {p,q};};
  const h=pose(bone('R_Hand')), f={}, e={R:{q:r4(h.q.toArray()),f}};
  for(const n of ['Index','Middle','Ring','Pinky','Thumb']) f[n]=[1,2,3].map(j=>r4(h.q.clone().invert().multiply(pose(bone('R_'+n+j)).q).toArray()));
  // firing hand: a = its palm from the trigger (gun units: this stays on the grip at any gun scale), p = wrist from palm (hand units)
  const trig=new THREE.Vector3().fromArray(sock.tr), palm=h.p.clone().lerp(pose(bone('R_Middle1')).p,.6);
  e.R.a=r4(palm.clone().sub(trig).toArray()); e.R.p=r4(h.p.clone().sub(palm).toArray());
  const behind=palm.clone().sub(trig).dot(trig.clone().sub(new THREE.Vector3().fromArray(sock.mz)).normalize());
  const fore=bone('R_Elbow').getWorldPosition(new THREE.Vector3()).distanceTo(bone('R_Hand').getWorldPosition(new THREE.Vector3()));
  const tr=pose(F.ws.getObjectByName('Trigger')||F.ws).p;
  info[w]={trErr:+tr.distanceTo(new THREE.Vector3().fromArray(sock.tr)).toFixed(4),fore:+fore.toFixed(4),behind:+behind.toFixed(3)};
  out[w]=e; xvFPClear(F);
 }
 // an idle whose firing palm is ahead of the trigger (Stinger, Guardian, Odin) or far behind it (Spectre, over the stock) is
 // not on the pistol grip: those take the Vandal's firing hand
 for(const w of WEAPONS) if(info[w].behind<0||info[w].behind>.18){out[w]={R:out.Vandal.R};info[w].borrowed='Vandal';}
 return {out,info};})`;
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(root, u);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
    if (u === '/index.html') return r.end(fs.readFileSync(f, 'utf8').replace('xReady = true; // every mode is initialised', 'window.__e=s=>eval(s);xReady = true; // every mode is initialised'));
    fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ channel: 'chrome' }); const pg = await b.newPage(); await pg.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html'); await pg.waitForFunction(() => window.__e, null, { timeout: 120000 });
  const { out, info } = await pg.evaluate(([src, W]) => window.__e(src)(W), [inPage, WEAPONS]);
  console.table(info); await b.close(); srv.close();
  const file = path.join(root, 'work/grip_runtime.js'), s = fs.readFileSync(file, 'utf8'), line = /^XGRIP\.fp = .*$/m;
  if (!line.test(s)) throw new Error('XGRIP.fp line missing in grip_runtime.js');
  fs.writeFileSync(file, s.replace(line, () => 'XGRIP.fp = ' + JSON.stringify(out) + ';'));
})().catch((e) => { console.error(e); process.exit(1); });
