// Map PVS generator (potentially visible set per 4 m ground cell) -> models/valorant/maps/<map>/pvs.json
//
// Why: Ascent draws ~2.85 M map triangles per frame at ~5 ms per million on the target Mac (measured 4 Dec 2026), almost all of it
// behind walls: from a standing eye 67 % of the frustum's strip triangles are in chunks nothing of which is visible. nmRuns (index.html /
// native_maps_runtime.js) skips a strip chunk whose bit is clear for the camera's cell; this tool makes the bits.
//
// How: loads the real page in Chrome (WebGL), through the real load gate, with a dev-only patch of nmStripBuild that gives every strip
// vertex its chunk's index (attribute nmCk). Then for every 4 m cell (floor(x/4), floor(z/4)) over the playable nav nodes, from up to
// 16 of the cell's nodes at two eye heights (1.1 m crouched, 1.75 m standing) it renders the six faces of a cube (92 deg, 1024 px) with
// every chunk drawn in its own flat colour (the strips' own frustum-culled multi-draw, nmRuns), reads the pixels back and sets the bit
// of every chunk id it finds. Opaque chunks write depth (they occlude); alpha-tested / transparent chunks (foliage, decals, glass) and
// the small-prop / distance-culled chunks (nmChunk.small / maxDist: the game hides them beyond 25-40 m, so they must not hide anything
// behind them) test depth but never write it. Every ID material copies its real material's polygonOffset. Union over the cell's eyes = the cell's set. Chunks that are not strip chunks
// (82 on Ascent) and the small-prop / detail chunks (nmChunk.small / maxDist) are never culled by the PVS.
//
// Conservative on purpose: the runtime draws everything when there is no file, the file's signature (hash of every chunk's name, index
// count and x) differs from the loaded chunk list (re-run this tool after changing NM_STRIP / the chunk plan / the map assets), the
// camera is outside every cell, or the camera is above / below the cell's floors.
//
//   node work/gen_pvs.cjs <map> [every=1] [out=models/valorant/maps/<map>/pvs.json]     map: ascent bind haven split lotus breeze
//   env: RES=1024 (face size), NODES=12 (nodes per cell), HEIGHTS=1.1,1.75,2.4 (eye heights above the nav floor; 2.4 = top of a jump),
//        LATERAL=0.75 (extra eyes this many m to each side of every node at standing height, 0 = none), CELLS=<json list of 'ix,iz' keys: only these>, HEADLESS=1, PLAYWRIGHT=<path to the playwright package>, CHROME=0 (bundled chromium)
// Takes ~1 s per cell on an M1 (Ascent: 529 cells, ~9 min); needs a real GPU (SwiftShader would take hours).
// Check with work/pvs_ab.cjs (same frame with and without the PVS, pixel diff).
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = path.join(__dirname, '..');
function findPlaywright() {
  if (process.env.PLAYWRIGHT) return process.env.PLAYWRIGHT;
  const npx = path.join(process.env.HOME || '', '.npm', '_npx');
  try { for (const d of fs.readdirSync(npx)) { const q = path.join(npx, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } } catch (e) {}
  return 'playwright';
}
const { chromium } = require(findPlaywright());
const MAP = process.argv[2], EVERY = +process.argv[3] || 1, RES = +process.env.RES || 1024, NODES = +process.env.NODES || 12,
  HEIGHTS = (process.env.HEIGHTS || '1.1,1.75,2.4').split(',').map(Number), LATERAL = process.env.LATERAL === undefined ? 0.75 : +process.env.LATERAL, ONLY = process.env.CELLS ? new Set(JSON.parse(process.env.CELLS)) : null;
if (!MAP) { console.error('usage: node work/gen_pvs.cjs <map> [every] [out]'); process.exit(2); }
const OUT = process.argv[4] || path.join(ROOT, 'models', 'valorant', 'maps', MAP, 'pvs.json');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
function patchedIndex() {
  let t = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  t = t.replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={');
  const A = 'const I=new Uint32Array(N),chunks=[];let v=0,n=0;', B = 'chunks.push(nmStripChunk(G,m,n,ix.length));v+=c;', C = 'G.setIndex(new THREE.BufferAttribute(I,1));G.userData.shared=true;G.boundingSphere';
  for (const x of [A, B, C]) if (t.split(x).length !== 2) throw new Error('nmStripBuild changed, update the dev patch in work/gen_pvs.cjs: ' + x);
  return t.replace(A, A + 'const __ck=new Float32Array(V);').replace(B, 'chunks.push(nmStripChunk(G,m,n,ix.length));__ck.fill(chunks.length-1,v,v+c);v+=c;').replace(C, "G.setAttribute('nmCk',new THREE.BufferAttribute(__ck,1));" + C);
}
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(patchedIndex()); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const browser = await chromium.launch({ ...(process.env.CHROME === '0' ? {} : { channel: 'chrome' }), headless: !!process.env.HEADLESS });
  const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 })).newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message));
  await page.goto(url); await page.waitForTimeout(4000);
  const E = s => page.evaluate(x => window.__xe(x), s);
  await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
  await page.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 300000 });
  await page.waitForTimeout(4000);
  const setup = await E(`(function(RES){
   NM_PVS.on=false; // never cull while measuring
   const C=NM.current,L=C.scene.userData.nmChunks,ST=C.scene.userData.nmStrips,nC=L.length;
   L.forEach(c=>{c.visible=true});
   const sA=new THREE.Scene(),sB=new THREE.Scene(),strips=[],others=[];
   const vs='attribute float nmCk;uniform float uBase;varying float vId;void main(){vId=uBase+nmCk;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
   const fs='varying float vId;void main(){float id=floor(vId+0.5)+1.0;gl_FragColor=vec4(mod(id,256.0)/255.0,mod(floor(id/256.0),256.0)/255.0,floor(id/65536.0)/255.0,1.0);}';
   const mk=(base,alpha,src)=>new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:{uBase:{value:base}},side:THREE.DoubleSide,depthWrite:!alpha,polygonOffset:!!src.polygonOffset,polygonOffsetFactor:src.polygonOffsetFactor||0,polygonOffsetUnits:src.polygonOffsetUnits||0});/* same depth offsets as the game (nmZFixApply layers overlapping ground materials with polygonOffset: without them an overlay loses to the surface under it and looks hidden) */
   let missing=0,mixed=0;
   for(const st of ST){const px=st.proxies[0],G=px.geometry;if(!G.attributes.nmCk){missing++;continue;}const small=st.chunks.some(c=>{const u=c.userData.nmChunk;return u&&(u.small||u.maxDist)});if(small&&!st.chunks.every(c=>{const u=c.userData.nmChunk;return u&&(u.small||u.maxDist)}))mixed++;const al=small||px.material.alphaTest>0||px.material.transparent||!!(px.material.userData&&px.material.userData.cutout);const q=new THREE.Mesh(G,mk(L.indexOf(st.chunks[0]),al,px.material));q.frustumCulled=false;q.matrixAutoUpdate=false;q.userData.nmMulti=px.userData.nmMulti;(al?sB:sA).add(q);strips.push({st,q});}
   L.forEach((m,i)=>{if(m.isNmStripChunk||!m.isMesh)return;const mt=Array.isArray(m.material)?m.material[0]:m.material,u=m.userData&&m.userData.nmChunk,al=mt.alphaTest>0||mt.transparent||!!(mt.userData&&mt.userData.cutout)||!!(u&&(u.small||u.maxDist));const q=new THREE.Mesh(m.geometry,mk(i,al,mt));q.matrixAutoUpdate=false;q.matrixWorldAutoUpdate=false;m.updateWorldMatrix(true,false);q.matrixWorld.copy(m.matrixWorld);q.matrix.copy(m.matrixWorld);q.frustumCulled=false;(al?sB:sA).add(q);others.push(q);});
   const rt=new THREE.WebGLRenderTarget(RES,RES,{depthBuffer:true,generateMipmaps:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),buf=new Uint8Array(RES*RES*4),cam=new THREE.PerspectiveCamera(92,1,camera.near,camera.far);/* the game's own near / far: polygonOffset units are depth-buffer steps, so a different range would move the layered overlays by a different distance */
   const dirs=[[1,0,0,0,1,0],[-1,0,0,0,1,0],[0,1,0,0,0,-1],[0,-1,0,0,0,1],[0,0,1,0,1,0],[0,0,-1,0,1,0]];
   const eye=(ex,ey,ez,seen)=>{for(const d of dirs){cam.position.set(ex,ey,ez);cam.up.set(d[3],d[4],d[5]);cam.lookAt(ex+d[0],ey+d[1],ez+d[2]);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
     nmRuns(C,cam);for(const s of strips)s.q.visible=s.st.proxies[0].visible;
     renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,1);renderer.autoClear=false;renderer.clear(true,true,true);renderer.render(sA,cam);renderer.render(sB,cam);renderer.setRenderTarget(null);renderer.autoClear=true;
     renderer.readRenderTargetPixels(rt,0,0,RES,RES,buf);for(let i=0,n=RES*RES*4;i<n;i+=4){const id=buf[i]+buf[i+1]*256+buf[i+2]*65536;if(id)seen[id-1]=1;}}};
   const sig=nmPvsSig(L);
   const cells=new Map();C.nav.nodes.forEach((n,i)=>{if(C.playable&&C.playable[i]===false)return;const ix=Math.floor(n[0]/4),iz=Math.floor(n[2]/4),k=ix+','+iz;let c=cells.get(k);if(!c)cells.set(k,c={k,ix,iz,nodes:[]});c.nodes.push(n);});
   const always=[];L.forEach((c,i)=>{const u=c.userData&&c.userData.nmChunk;if(c.isNmStripChunk&&u&&(u.small||u.maxDist))always.push(i);});/* small-prop / detail chunks: the game already hides them beyond 25-40 m, and a prop is visible through gaps from too many places to sample: never culled here */
   window.__pvs={C,L,nC,eye,always,cells:[...cells.values()],sig,missing};
   return {always:always.length,mixedStrips:mixed,nC,strips:strips.length,others:others.length,missing,cells:cells.size,sig,stripChunks:L.filter(c=>c.isNmStripChunk).length};
  })(${RES})`);
  console.log('map', MAP, JSON.stringify(setup));
  if (setup.missing) throw new Error('strips without the nmCk attribute (dev patch not applied?)');
  const idx = []; for (let i = 0; i < setup.cells; i += EVERY) idx.push(i);
  if (ONLY) { const keys = await E('__pvs.cells.map(c=>c.k)'); const keep = idx.filter(i => ONLY.has(keys[i])); idx.length = 0; idx.push(...keep); }
  const out = { sig: setup.sig, nC: setup.nC, cell: 4, res: RES, nodes: NODES, heights: HEIGHTS, lateral: LATERAL, cells: {} }, t0 = Date.now(); let done = 0, vis = 0;
  for (let off = 0; off < idx.length; off += 8) {
    const batch = idx.slice(off, off + 8);
    const res = await E(`(()=>{const P=__pvs,o=[],NODES=${NODES},HS=${JSON.stringify(HEIGHTS)},LAT=${LATERAL};for(const i of ${JSON.stringify(batch)}){const c=P.cells[i],seen=new Uint8Array(P.nC);let ymin=1e9,ymax=-1e9;const nodes=c.nodes.length>NODES?c.nodes.filter((_,j)=>j%Math.ceil(c.nodes.length/NODES)===0):c.nodes;for(const n of nodes){for(const h of HS)P.eye(n[0],n[1]+h,n[2],seen);if(LAT>0)for(const [dx,dz] of [[LAT,0],[-LAT,0],[0,LAT],[0,-LAT]])P.eye(n[0]+dx,n[1]+1.75,n[2]+dz,seen);}for(const n of c.nodes){ymin=Math.min(ymin,n[1]);ymax=Math.max(ymax,n[1]);}for(const i of P.always)seen[i]=1;let cnt=0;const bits=new Uint8Array(Math.ceil(P.nC/8));for(let k=0;k<P.nC;k++)if(seen[k]){bits[k>>3]|=1<<(k&7);cnt++;}o.push({k:c.k,ymin,ymax,cnt,bits:Array.from(bits)});}return o})()`);
    for (const r of res) { out.cells[r.k] = { ymin: +r.ymin.toFixed(2), ymax: +r.ymax.toFixed(2), cnt: r.cnt, bits: Buffer.from(r.bits).toString('base64') }; done++; vis += r.cnt; }
    if ((off / 8) % 10 === 0) console.log(`${done}/${idx.length} cells, ${((Date.now() - t0) / 1000).toFixed(0)} s, mean chunks in a cell's set ${(vis / done).toFixed(0)} of ${setup.nC}`);
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out));
  console.log('wrote', OUT, Object.keys(out.cells).length, 'cells,', (fs.statSync(OUT).size / 1024).toFixed(0), 'KB, mean set', (vis / done).toFixed(0), '/', setup.nC, 'chunks in', ((Date.now() - t0) / 1000).toFixed(0), 's');
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
