// PVS patcher: take a (dilated) PVS candidate that fails the A/B check (work/pvs_ab.cjs), find the chunks its failing views are missing,
// add them to the view's cell and its 8 neighbours, and re-run the A/B on all views, until it passes or ITERS patch rounds were spent.
//
//   node work/pvs_patch.cjs <map> <candidate.json>          (e.g. a RADIUS=2 output of work/pvs_dilate.cjs)
//   env: MAXPX=150 (same pass criterion as pvs_ab.cjs, which is NOT changed)  ITERS=6  VIEWS=100  OUTDIR=<dir for logs / fails / patched files,
//        default work/validation/patch_<map>>  PLAYWRIGHT=<path>  HEADLESS=1  CHROME=0  W=1600 H=900  FORCE=1 (overwrite an existing pvs.json)
//
// The game loads models/valorant/maps/<map>/pvs.json, so the candidate is installed there while it is tested. Result:
//   pass  -> that file is the patched PVS (also copied to <OUTDIR>/pvs_<map>_patched.json), exit 0
//   fail  -> the pvs.json this tool wrote is DELETED (the game then draws every chunk), the last candidate stays at <OUTDIR>/pvs_<map>_patchfail.json, exit 1
// Refuses to run when a pvs.json already exists (unless FORCE=1): it never deletes a file it did not write.
//
// How a view's missing chunks are found (mode `--find`, one Chrome session per round, spawned by this file): the failing views come from the A/B's own
// <OUTDIR>/pvs_ab_<map>_fails.json (the A/B is deterministic: fixed seed, pos/yaw/pitch/eyeH recorded per view). Each such view with more than
// MAXPX differing pixels is rendered twice from the real game camera with every strip chunk in its own flat colour (the id scene gen_pvs.cjs builds,
// by reusing its setup code), once with the PVS culling on and once off. A chunk that has pixels in the 'off' frame but none in the 'on' frame is a chunk
// the PVS culled that the player could see = missing. Its bit is set in the cell of the camera and in the 8 neighbour cells (y ranges are untouched).
// Two id passes per state (opaque+alpha, and opaque only) so an opaque chunk seen through foliage gaps is not lost under the alpha chunk's id.
// Limitation: a view whose pixels differ for another reason (animated / random content, a non-strip chunk, the id scene not matching the lit render)
// yields no missing chunk; it is reported as "no missing chunk found" and the loop then cannot fix it.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), cp = require('node:child_process');
const ROOT = path.join(__dirname, '..');
function findPlaywright() {
  if (process.env.PLAYWRIGHT) return process.env.PLAYWRIGHT;
  const npx = path.join(process.env.HOME || '', '.npm', '_npx');
  try { for (const d of fs.readdirSync(npx)) { const q = path.join(npx, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } } catch (e) {}
  return 'playwright';
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const MAXPX = +(process.env.MAXPX || 150);

// ---------------------------------------------------------------- find mode (Chrome)
// the id-scene setup is taken verbatim from work/gen_pvs.cjs (so it cannot drift from the generator), with its closure exposed on window.__pvs
function genSetup(RES) {
  const src = fs.readFileSync(path.join(__dirname, 'gen_pvs.cjs'), 'utf8'), a = src.indexOf('const setup = await E(`'), b = src.indexOf('})(${RES})`);', a);
  if (a < 0 || b < 0) throw new Error('gen_pvs.cjs layout changed: cannot extract its setup code');
  let t = src.slice(a + 'const setup = await E(`'.length, b) + '})(' + RES + ')';
  if (t.split('window.__pvs={C,L,nC,eye,').length !== 2) throw new Error('gen_pvs.cjs: window.__pvs literal changed');
  return t.replace('window.__pvs={C,L,nC,eye,', 'window.__pvs={sA,sB,strips,C,L,nC,eye,');
}
function patchedIndex() { // same dev patch as gen_pvs.cjs (gives every strip vertex its chunk index, attribute nmCk)
  let t = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  t = t.replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={');
  const A = 'const I=new Uint32Array(N),chunks=[];let v=0,n=0;', B = 'chunks.push(nmStripChunk(G,m,n,ix.length));v+=c;', C = 'G.setIndex(new THREE.BufferAttribute(I,1));G.userData.shared=true;G.boundingSphere';
  for (const x of [A, B, C]) if (t.split(x).length !== 2) throw new Error('nmStripBuild changed, update the dev patch in work/pvs_patch.cjs: ' + x);
  return t.replace(A, A + 'const __ck=new Float32Array(V);').replace(B, 'chunks.push(nmStripChunk(G,m,n,ix.length));__ck.fill(chunks.length-1,v,v+c);v+=c;').replace(C, "G.setAttribute('nmCk',new THREE.BufferAttribute(__ck,1));" + C);
}
async function findMode(MAP, viewsFile, outFile) {
  const { chromium } = require(findPlaywright());
  const views = JSON.parse(fs.readFileSync(viewsFile, 'utf8'));
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(patchedIndex()); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const browser = await chromium.launch({ ...(process.env.CHROME === '0' ? {} : { channel: 'chrome' }), headless: !!process.env.HEADLESS });
  const page = await (await browser.newContext({ viewport: { width: +process.env.W || 1600, height: +process.env.H || 900 }, deviceScaleFactor: 1 })).newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message));
  await page.goto(url); await page.waitForTimeout(4000);
  const E = s => page.evaluate(x => window.__xe(x), s);
  await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
  await page.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 300000 });
  await page.waitForTimeout(4000);
  const has = await E('!!NM.current.pvs'); if (!has) throw new Error('no usable pvs.json is loaded for ' + MAP);
  const setup = await E(genSetup(1024)); console.log('find: setup', JSON.stringify(setup));
  const out = [];
  for (const v of views) {
    await E(`player.x=${v.pos[0]};player.z=${v.pos[2]};player.y=${v.pos[1]};yaw=${v.yaw};pitch=${v.pitch}`); await page.waitForTimeout(250);
    const r = await E(`(()=>{const P=__pvs,C=P.C,gl=renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
      if(!P.rt2||P.rt2.width!==W||P.rt2.height!==H){P.rt2=new THREE.WebGLRenderTarget(W,H,{depthBuffer:true,generateMipmaps:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});P.buf2=new Uint8Array(W*H*4);}
      const c0=camera.position.clone();camera.position.set(${v.pos[0]},${v.pos[1]}+${v.eyeH},${v.pos[2]});camera.updateMatrixWorld(true);
      const run=on=>{NM_PVS.on=on;nmRuns(C,camera);for(const s of P.strips)s.q.visible=s.st.proxies[0].visible;
        renderer.setRenderTarget(P.rt2);renderer.setClearColor(0x000000,1);renderer.autoClear=false;renderer.clear(true,true,true);const m={},b=P.buf2,rd=()=>{renderer.readRenderTargetPixels(P.rt2,0,0,W,H,b);for(let i=0,n=W*H*4;i<n;i+=4){const id=b[i]+b[i+1]*256+b[i+2]*65536;if(id)m[id-1]=(m[id-1]||0)+1;}};
        renderer.render(P.sA,camera);renderer.render(P.sB,camera);rd();/* pass 2: opaque chunks only, so an opaque chunk behind an alpha / foliage chunk (which overwrites its id in pass 1) is still seen through the gaps */
        renderer.clear(true,true,true);renderer.render(P.sA,camera);rd();renderer.setRenderTarget(null);renderer.autoClear=true;return m;};
      const on=run(true),off=run(false);NM_PVS.on=true;camera.position.copy(c0);
      const missing=[];for(const k in off)if(!on[k])missing.push([+k,off[k]]);return {missing,nOn:Object.keys(on).length,nOff:Object.keys(off).length};})()`);
    console.log(`find: view px ${v.px} pos ${v.pos.map(x => +x.toFixed(1))} yaw ${v.yaw.toFixed(2)} eyeH ${v.eyeH}: ids on ${r.nOn} off ${r.nOff}, missing ${r.missing.length}` + (r.missing.length ? ' ' + JSON.stringify(r.missing.slice(0, 12)) : ' (NO MISSING CHUNK FOUND)'));
    out.push({ pos: v.pos, px: v.px, missing: r.missing });
  }
  fs.writeFileSync(outFile, JSON.stringify(out));
  await browser.close(); srv.close(); process.exit(0);
}

// ---------------------------------------------------------------- driver
function union(J, found) { // found: [{pos, missing:[[id,px]]}] -> sets bits in the camera's cell and its 8 neighbours; returns {added, cells}
  let added = 0; const touched = new Set(), ids = new Set(), cs = J.cell || 4;
  for (const f of found) {
    if (!f.missing.length) continue; const ix = Math.floor(f.pos[0] / cs), iz = Math.floor(f.pos[2] / cs);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const k = (ix + dx) + ',' + (iz + dz), c = J.cells[k]; if (!c) continue;
      const b = Buffer.from(c.bits, 'base64');
      for (const [id] of f.missing) { if (!(b[id >> 3] & (1 << (id & 7)))) { b[id >> 3] |= 1 << (id & 7); added++; touched.add(k); } ids.add(id); }
      let cnt = 0; for (const v of b) { let x = v; while (x) { cnt += x & 1; x >>= 1; } } c.cnt = cnt; c.bits = b.toString('base64');
    }
  }
  return { added, cells: touched.size, ids: ids.size };
}
function runAB(MAP, outdir, views, tag) {
  const log = path.join(outdir, `ab_${tag}.log`);
  const r = cp.spawnSync('node', [path.join(__dirname, 'pvs_ab.cjs'), MAP, String(views)], { cwd: ROOT, env: { ...process.env, MAXPX: String(MAXPX), OUTDIR: outdir }, encoding: 'utf8', maxBuffer: 1 << 26 });
  fs.writeFileSync(log, (r.stdout || '') + (r.stderr || ''));
  const sum = (r.stdout || '').split('\n').filter(l => /^views|^worst/.test(l)).map(l => l.slice(0, 300)).join('\n');
  let fails = []; try { fails = JSON.parse(fs.readFileSync(path.join(outdir, `pvs_ab_${MAP}_fails.json`), 'utf8')); } catch (e) {}
  return { rc: r.status, sum, fails, log };
}
async function main() {
  const MAP = process.argv[2], cand = process.argv[3];
  if (!MAP || !cand) { console.error('usage: node work/pvs_patch.cjs <map> <candidate.json>   (see the header comment)'); process.exit(2); }
  const ITERS = +process.env.ITERS || 6, VIEWS = +process.env.VIEWS || 100, OUTDIR = path.resolve(process.env.OUTDIR || path.join(__dirname, 'validation', 'patch_' + MAP));
  const target = path.join(ROOT, 'models', 'valorant', 'maps', MAP, 'pvs.json'); fs.mkdirSync(OUTDIR, { recursive: true });
  if (fs.existsSync(target) && !process.env.FORCE) { console.error(target + ' already exists: not touching it (FORCE=1 to overwrite)'); process.exit(2); }
  let J = JSON.parse(fs.readFileSync(cand, 'utf8')), totalAdded = 0, res;
  const write = () => fs.writeFileSync(target, JSON.stringify(J));
  write();
  try {
    for (let it = 0; it <= ITERS; it++) {
      res = runAB(MAP, OUTDIR, VIEWS, 'it' + it);
      const over = res.fails.filter(f => f.px > MAXPX);
      console.log(`--- iteration ${it}: A/B rc=${res.rc}, views over MAXPX=${MAXPX}: ${over.length}\n${res.sum}`);
      if (res.rc === 0) { fs.writeFileSync(path.join(OUTDIR, `pvs_${MAP}_patched.json`), JSON.stringify(J)); console.log(`PASS after ${it} patch round(s), ${totalAdded} chunk bits added; file ${target}`); return process.exit(0); }
      if (!over.length && res.rc !== 0) throw new Error('A/B failed without a failing view list (see ' + res.log + ')');
      if (it === ITERS) break;
      const vf = path.join(OUTDIR, `views_it${it}.json`), of = path.join(OUTDIR, `missing_it${it}.json`); fs.writeFileSync(vf, JSON.stringify(over));
      const f = cp.spawnSync('node', [__filename, '--find', MAP, vf, of], { cwd: ROOT, env: process.env, encoding: 'utf8', maxBuffer: 1 << 26 });
      fs.writeFileSync(path.join(OUTDIR, `find_it${it}.log`), (f.stdout || '') + (f.stderr || '')); process.stdout.write(f.stdout || '');
      if (f.status !== 0) throw new Error('find step failed: ' + (f.stderr || '').slice(-400));
      const u = union(J, JSON.parse(fs.readFileSync(of, 'utf8'))); totalAdded += u.added;
      console.log(`round ${it + 1}: ${u.ids} distinct missing chunks, ${u.added} bits added in ${u.cells} cells`);
      if (!u.added) throw new Error('no chunk could be added: the remaining differences are not missing chunks the id render can see');
      write(); fs.writeFileSync(path.join(OUTDIR, `pvs_${MAP}_it${it + 1}.json`), JSON.stringify(J));
    }
    throw new Error(`still failing after ${ITERS} patch rounds`);
  } catch (e) {
    console.log('FAIL: ' + e.message); fs.writeFileSync(path.join(OUTDIR, `pvs_${MAP}_patchfail.json`), JSON.stringify(J));
    try { fs.unlinkSync(target); console.log('removed ' + target + ' (the game draws every chunk)'); } catch (_) {}
    process.exit(1);
  }
}
if (process.argv[2] === '--find') findMode(process.argv[3], process.argv[4], process.argv[5]).catch(e => { console.error(e); process.exit(1); });
else main();
