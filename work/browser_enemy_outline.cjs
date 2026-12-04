// Enemy highlight edge (perf2 lane 2026-12-03, Jeff: "When player is far from enemy, enemy outline is too big. Watch valorant videos to fix.").
// VALORANT draws the enemy colour (red default, yellow / purple in Settings) as a thin edge on the enemy's own silhouette whose width follows
// the enemy's on-screen size: measured on 1080p Twitch clips (qa/perf2/PROGRESS.md) ~2.5-3 px on a ~300 px tall enemy (~5 m), ~1 px or a faint
// hairline at ~110-130 px (~11-13 m), barely visible further out. The game does it in the enemy material (xRimM: fresnel glow + an edge
// whose width is xEnW.x / view depth, capped at 3 px per 1080 rows, the 1 px line fading by its coverage below 1 px), no extra draws.
// This test lifts XEC, XAC, xEnW and xRimM out of index.html into a minimal page (three from vendor/, the real Jett rig, sRGB / ACES output,
// 1920x1080) and checks, with the glow off so only the edge is measured (edge width = enemy-colour coverage / silhouette boundary px):
//  * 5 m: 1.2-3.6 px; 15 m: 0.3-1.4 px; 35 m: <= 0.6 px; it thins monotonically (5 m >= 3x the 35 m width)
//  * 5 m: the edge is continuous (>= 60 % of the silhouette boundary px carry >= 30 % enemy colour) and stays on the body (no colour outside it)
//  * the enemy colour setting drives it live (yellow); a cover box in front of the legs stays untouched (nothing through walls)
//  * an ally-only frame is pixel-identical with the enemy highlight on and off (allies get no enemy term)
//   PW=<path to playwright> node work/browser_enemy_outline.cjs   (serves the repo on 127.0.0.1:8879)
// module.exports.page(html, hull) builds the same page from any index.html (hull = the older inverted-hull outline build), for before/after shots.
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert/strict');
const ROOT = path.join(__dirname, '..');
function page(s, hull) {
  const grab = (a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, 'index.html has ' + a); const j = s.indexOf(b, i); assert.ok(j > i, 'end of ' + a); return s.slice(i, j + b.length); };
  const rimEnd = s.slice(s.indexOf('function xRimM(m, rc, sc)')).match(/m\.customProgramCacheKey = \(\) => "xrim\d"; m\.needsUpdate = true; \}/)[0];
  const code = [grab('const XEC = {', '\n'), grab('const XAC = {', '\n'), s.includes('function xEnW(') ? grab('function xEnW(', '\n') : '', grab('function xRimM(m, rc, sc)', rimEnd),
    hull ? grab('const XOL = {', 'r.renderBufferDirect(cam, sc, geo, h, this, grp); }') : 'const xOlDraw = null;'].join('\n');
  return `<!doctype html><html><head><style>html,body{margin:0;overflow:hidden;background:#000}</style><script src="/vendor/three/three.min.js"></script><script src="/vendor/three/GLTFLoader.js"></script><script src="/vendor/three/SkeletonUtils.js"></script></head><body><script>
THREE.ColorManagement.legacyMode=false;const renderer=new THREE.WebGLRenderer({antialias:true,stencil:false,preserveDrawingBuffer:true});renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.physicallyCorrectLights=true;renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0xb9a58a);scene.add(new THREE.HemisphereLight(0xb8d0ff,0x9a8670,1.25));const sun=new THREE.DirectionalLight(0xfff0c4,2.3);sun.position.set(-34,28,-22);scene.add(sun);
const camera=new THREE.PerspectiveCamera(70.53,innerWidth/innerHeight,.05,200);
${code}
const floor=new THREE.Mesh(new THREE.PlaneGeometry(120,120),new THREE.MeshLambertMaterial({color:0x8f8578}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const cover=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.1,.4),new THREE.MeshLambertMaterial({color:0x6d6a66}));scene.add(cover);
function rig(g,rc){const r=THREE.SkeletonUtils.clone(g.scene),ms=new Map(),parts=[];r.traverse(o=>{if(o.isMesh){const s0=o.material;if(!ms.has(s0)){const m=new THREE.MeshLambertMaterial({color:s0.color,map:s0.map,side:THREE.DoubleSide,transparent:s0.transparent,alphaTest:s0.alphaTest});m.userData.agent=1;xRimM(m,rc,null);ms.set(s0,m);}o.material=ms.get(s0);o.frustumCulled=false;parts.push(o);}});r.userData.parts=parts;return r;}
// v: en (enemy shown), d (enemy distance m), al (ally only), cv (cover box), ly (look-at height), edge / glow (enemy highlight terms; hull build: ol)
window.view=(v)=>{enemy.visible=!!v.en;enemy.position.set(0,0,-v.d);ally.visible=!!v.al;ally.position.set(1.2,0,-5);cover.visible=!!v.cv;cover.position.set(0,.55,-v.d+1);camera.position.set(0,1.6,0);camera.lookAt(v.al?1.2:0,v.ly||1.1,-v.d);camera.updateProjectionMatrix();
 if(XEC.g)XEC.g.value.set(.42,v.glow===false?0:.22,.6,v.edge===false?0:1);if(XEC.w&&typeof xEnW==='function')xEnW(XEC.w.value);
 if(xOlDraw)for(const o of enemy.userData.parts)o.onAfterRender=v.ol?xOlDraw:THREE.Object3D.prototype.onAfterRender;
 scene.updateMatrixWorld(true);renderer.render(scene,camera);
 const gl=renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,px=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);return {W,H,px};};
window.hex=(h)=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
window.measure=(d,col)=>{const G=view({d}),B=view({en:1,d,edge:false,glow:false}),A=view({en:1,d,glow:false}),W=B.W,H=B.H,c=hex(col||XEC.hex);
 const body=new Uint8Array(W*H);let y0=H,y1=-1;for(let i=0;i<W*H;i++){const k=i*4;if(B.px[k]!==G.px[k]||B.px[k+1]!==G.px[k+1]||B.px[k+2]!==G.px[k+2]){body[i]=1;const y=(i/W)|0;if(y<y0)y0=y;if(y>y1)y1=y;}}
 let cov=0,out=0,per=0,perHit=0;
 for(let i=0;i<W*H;i++){const k=i*4,dx=c[0]-B.px[k],dy=c[1]-B.px[k+1],dz=c[2]-B.px[k+2],n2=dx*dx+dy*dy+dz*dz;let f=0;if(n2>300){f=((A.px[k]-B.px[k])*dx+(A.px[k+1]-B.px[k+1])*dy+(A.px[k+2]-B.px[k+2])*dz)/n2;f=f<0?0:f>1?1:f;}
  if(!body[i]){if(A.px[k]!==B.px[k]||A.px[k+1]!==B.px[k+1]||A.px[k+2]!==B.px[k+2])out++;continue;} cov+=f;
  const x=i%W,y=(i/W)|0;if(x>0&&x<W-1&&y>0&&y<H-1&&(!body[i-1]||!body[i+1]||!body[i-W]||!body[i+W])){per++;if(f>=.3)perHit++;}}
 return {d,H,hPx:y1-y0+1,per,cov:+cov.toFixed(1),width:+(cov/Math.max(per,1)).toFixed(3),cont:+(perHit/Math.max(per,1)).toFixed(3),outside:out};};
window.run=()=>{const r={};for(const d of [5,15,35])r['d'+d]=measure(d);
 const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;};
 {const C0=view({en:1,d:7,cv:1,ly:.9,edge:false,glow:false}),C1=view({en:1,d:7,cv:1,ly:.9});const bb=new THREE.Box3().setFromObject(cover),pts=[];for(const x of [bb.min.x,bb.max.x])for(const y of [bb.min.y,bb.max.y])pts.push(new THREE.Vector3(x,y,bb.max.z).project(camera));
  const x0=Math.ceil((Math.min(...pts.map(p=>p.x))+1)/2*C0.W)+3,x1=Math.floor((Math.max(...pts.map(p=>p.x))+1)/2*C0.W)-3,y0=Math.ceil((Math.min(...pts.map(p=>p.y))+1)/2*C0.H)+3,y1=Math.floor((Math.max(...pts.map(p=>p.y))+1)/2*C0.H)-3;
  let n=0;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=(y*C0.W+x)*4;if(C0.px[k]!==C1.px[k]||C0.px[k+1]!==C1.px[k+1]||C0.px[k+2]!==C1.px[k+2])n++;}r.coverChanged=n;r.coverPx=(x1-x0+1)*(y1-y0+1);}
 r.allyDiff=diff(view({al:1,d:5}).px,view({al:1,d:5,edge:false,glow:false}).px);
 XEC.hex=XEC.cols.yellow;XEC.u.value.set(XEC.hex);r.yellow=measure(5,XEC.hex);XEC.hex=XEC.cols.red;XEC.u.value.set(XEC.hex);
 return r;};
new THREE.GLTFLoader().load('/models/valorant/jett.glb',(g)=>{const t=THREE.SkeletonUtils.clone(g.scene);t.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(t),k=1.92/(bx.max.y-bx.min.y);
 const wrap=(r)=>{const w=new THREE.Group();r.scale.setScalar(k);r.position.y=-bx.min.y*k;w.add(r);w.userData.parts=r.userData.parts;scene.add(w);return w;};window.enemy=wrap(rig(g,0xff4655));window.ally=wrap(rig(g,0x3fe8ff));window.ready=1;});
</script></body></html>`;
}
function serve(html, port) { return http.createServer((q, res) => { const p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(html); }
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); } fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'application/javascript' : 'application/octet-stream' }); res.end(d); }); }).listen(port); }
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--in-process-gpu'];
module.exports = { page, serve, ARGS };
if (require.main === module) (async () => {
  const { chromium } = require(process.env.PW || 'playwright'); const srv = serve(page(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), false), 8879);
  const b = await chromium.launch({ args: ARGS });
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } }); const errs = []; pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await pg.goto('http://127.0.0.1:8879/'); await pg.waitForFunction(() => window.ready, null, { timeout: 180000 });
  const r = await pg.evaluate(() => window.run()); await b.close(); srv.close(); console.log(JSON.stringify(r));
  assert.deepEqual(errs, [], 'page errors / shader errors');
  const w = (d) => r['d' + d].width * 1080 / r['d' + d].H;
  assert.ok(w(5) >= 1.2 && w(5) <= 3.6, '5 m: edge 1.2-3.6 px at 1080 rows (' + w(5) + ')');
  assert.ok(w(15) >= 0.3 && w(15) <= 1.4, '15 m: edge 0.3-1.4 px (' + w(15) + ')');
  assert.ok(w(35) <= 0.6, '35 m: hairline, <= 0.6 px (' + w(35) + ')');
  assert.ok(w(5) > w(15) && w(15) > w(35) && w(5) >= 3 * w(35), 'edge thins with distance (' + [w(5), w(15), w(35)] + ')');
  assert.ok(r.d5.cont >= 0.6, '5 m: continuous along the silhouette (' + r.d5.cont + ')');
  for (const d of [5, 15, 35]) assert.equal(r['d' + d].outside, 0, d + ' m: nothing drawn outside the enemy');
  assert.equal(r.coverChanged, 0, 'no edge through the cover box'); assert.ok(r.coverPx > 100, 'cover box on screen');
  assert.equal(r.allyDiff, 0, 'ally frame unchanged by the enemy highlight');
  assert.ok(r.yellow.width >= 0.8 * r.d5.width, 'enemy colour setting (yellow) drives the edge (' + r.yellow.width + ' vs ' + r.d5.width + ')');
  console.log('PASS browser_enemy_outline');
})().catch((e) => { console.error(e); process.exit(1); });
