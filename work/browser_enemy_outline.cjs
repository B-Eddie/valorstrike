// Enemy outline (outline lane 2026-12-03, Jeff: "the enemy outlines differ from Valorant"). VALORANT draws a continuous,
// constant-width line (~2-3 px at 1080p) in the enemy colour (red default, yellow / purple in Settings) around the visible enemy
// silhouette, limbs crossing the body included, and nothing through walls. The game does it with an inverted hull drawn right after
// each enemy part (XOL / xOlMat / xOlDraw in work/valorant_runtime.js). This test lifts XEC, XAC, xRimM and the XOL block out of
// index.html into a minimal page (three r170 from vendor/, the real Jett rig, the game's sRGB / ACES output) and checks:
//  * 7 m and 16 m: > 75 % of the enemy-colour pixels lie outside the body (the rest: limb-over-body lines); a line in exactly the enemy colour hugs the silhouette (>= 85 % of the body's outer boundary pixels at 7 m have an
//    enemy-colour pixel within 2 px outside them), and it is thin: <= 3.5 px wide at 1080 rows (median run across the line)
//  * the enemy colour setting drives it live (yellow)
//  * a cover box in front of the legs stays untouched (no line through walls)
//  * a frame with only an ally, or no agent, is pixel-identical with and without the outline code
//   PW=<path to playwright> node work/browser_enemy_outline.cjs   (serves the repo on 127.0.0.1:8879)
const PW = process.env.PW || 'playwright';
const { chromium } = require(PW), fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert/strict');
const ROOT = path.join(__dirname, '..'), s = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const grab = (a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, 'index.html has ' + a); const j = s.indexOf(b, i); assert.ok(j > i, 'end of ' + a); return s.slice(i, j + b.length); };
const code = [grab('const XEC = {', '\n'), grab('const XAC = {', '\n'), grab('function xRimM(m, rc, sc)', 'm.customProgramCacheKey = () => "xrim2"; m.needsUpdate = true; }'), grab('const XOL = {', 'r.renderBufferDirect(cam, sc, geo, h, this, grp); }')].join('\n');
const page = `<!doctype html><html><head><style>html,body{margin:0;overflow:hidden;background:#000}</style><script src="/vendor/three/three.min.js"></script><script src="/vendor/three/GLTFLoader.js"></script><script src="/vendor/three/SkeletonUtils.js"></script></head><body><script>
THREE.ColorManagement.legacyMode=false;const renderer=new THREE.WebGLRenderer({antialias:true,stencil:false,preserveDrawingBuffer:true});renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.physicallyCorrectLights=true;renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0xb9a58a);scene.add(new THREE.HemisphereLight(0xb8d0ff,0x9a8670,1.25));const sun=new THREE.DirectionalLight(0xfff0c4,2.3);sun.position.set(-34,28,-22);scene.add(sun);
const camera=new THREE.PerspectiveCamera(70.53,innerWidth/innerHeight,.05,200);
${code}
const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshLambertMaterial({color:0x8f8578}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const cover=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.1,.4),new THREE.MeshLambertMaterial({color:0x6d6a66}));scene.add(cover);
function rig(g,rc){const r=THREE.SkeletonUtils.clone(g.scene),ms=new Map(),parts=[];r.traverse(o=>{if(o.isMesh){const s0=o.material;if(!ms.has(s0)){const m=new THREE.MeshLambertMaterial({color:s0.color,map:s0.map,side:THREE.DoubleSide,transparent:s0.transparent,alphaTest:s0.alphaTest});m.userData.agent=1;xRimM(m,rc,null);ms.set(s0,m);}o.material=ms.get(s0);o.frustumCulled=false;parts.push(o);}});r.userData.parts=parts;return r;}
window.view=(v)=>{enemy.visible=!!v.en;enemy.position.set(0,0,-v.d);ally.visible=!!v.al;ally.position.set(1.2,0,-5);cover.visible=!!v.cv;cover.position.set(0,.55,-v.d+1);camera.position.set(0,1.6,0);camera.lookAt(v.al?1.2:0,v.ly||1.1,-v.d);
 for(const o of enemy.userData.parts)o.onAfterRender=v.ol?xOlDraw:THREE.Object3D.prototype.onAfterRender;scene.updateMatrixWorld(true);renderer.render(scene,camera);
 const gl=renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,px=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);return {W,H,px};};
window.run=()=>{const out={};const hex=(h)=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
 const near=(a,i,c)=>Math.abs(a[i]-c[0])+Math.abs(a[i+1]-c[1])+Math.abs(a[i+2]-c[2])<=12;
 const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;};
 const bg=(v)=>{const e=enemy.visible;const r=view(Object.assign({},v,{en:false,ol:false}));return r;};
 for(const d of [7,16]){const B=view({en:1,d}),A=view({en:1,d,ol:1}),G=bg({d}),W=B.W,H=B.H,c=hex(XEC.hex);
  const body=new Uint8Array(W*H);for(let i=0;i<W*H;i++){const k=i*4;body[i]=(B.px[k]!==G.px[k]||B.px[k+1]!==G.px[k+1]||B.px[k+2]!==G.px[k+2])?1:0;}
  let edge=0,hit=0,red=0,redOut=0;const runs=[];
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(near(A.px,i*4,c)){red++;if(!body[i])redOut++;}
   if(body[i]&&(!body[i-1]||!body[i+1]||!body[i-W]||!body[i+W])){let outside=false;for(let dy=-2;dy<=2&&!outside;dy++)for(let dx=-2;dx<=2;dx++){const j=i+dy*W+dx;if(!body[j]){outside=true;break;}}
    if(!outside)continue;edge++;let ok=false;for(let dy=-2;dy<=2&&!ok;dy++)for(let dx=-2;dx<=2;dx++){const j=i+dy*W+dx;if(!body[j]&&near(A.px,j*4,c)){ok=true;break;}}if(ok)hit++;}}
  for(let y=0;y<H;y+=4){let r=0;for(let x=0;x<W;x++){if(near(A.px,(y*W+x)*4,c)&&!body[y*W+x])r++;else{if(r)runs.push(r);r=0;}}}
  runs.sort((a,b)=>a-b);out['d'+d]={edge,hit,cover:+(hit/Math.max(1,edge)).toFixed(3),red,redOut,medRun:runs[runs.length>>1]||0,H};}
 const C0=view({en:1,d:7,cv:1,ly:.9}),C1=view({en:1,d:7,cv:1,ly:.9,ol:1});
 {const v=new THREE.Vector3();cover.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(cover),pts=[];for(const x of [bb.min.x,bb.max.x])for(const y of [bb.min.y,bb.max.y])pts.push(new THREE.Vector3(x,y,bb.max.z).project(camera));
  const x0=Math.ceil((Math.min(...pts.map(p=>p.x))+1)/2*C0.W)+3,x1=Math.floor((Math.max(...pts.map(p=>p.x))+1)/2*C0.W)-3,y0=Math.ceil((Math.min(...pts.map(p=>p.y))+1)/2*C0.H)+3,y1=Math.floor((Math.max(...pts.map(p=>p.y))+1)/2*C0.H)-3;
  let n=0;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=(y*C0.W+x)*4;if(C0.px[k]!==C1.px[k]||C0.px[k+1]!==C1.px[k+1]||C0.px[k+2]!==C1.px[k+2])n++;}out.coverChanged=n;out.coverPx=(x1-x0+1)*(y1-y0+1);}
 out.allyDiff=diff(view({al:1,d:5}).px,view({al:1,d:5,ol:1}).px);out.noneDiff=diff(view({d:7}).px,view({d:7,ol:1}).px);
 XEC.hex=XEC.cols.yellow;XEC.u.value.set(XEC.hex);{const A=view({en:1,d:7,ol:1}),c=hex(XEC.hex);let n=0;for(let i=0;i<A.px.length;i+=4)if(near(A.px,i,c))n++;out.yellow=n;}
 return out;};
new THREE.GLTFLoader().load('/models/valorant/jett.glb',(g)=>{const t=THREE.SkeletonUtils.clone(g.scene);t.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(t),k=1.92/(bx.max.y-bx.min.y);
 const wrap=(r)=>{const w=new THREE.Group();r.scale.setScalar(k);r.position.y=-bx.min.y*k;w.add(r);w.userData.parts=r.userData.parts;scene.add(w);return w;};window.enemy=wrap(rig(g,0xff4655));window.ally=wrap(rig(g,0x3fe8ff));window.ready=1;});
</script></body></html>`;
const srv = http.createServer((q, res) => { const p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(page); }
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); } fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'application/javascript' : 'application/octet-stream' }); res.end(d); }); }).listen(8879);
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--in-process-gpu'] });
  const pg = await b.newPage({ viewport: { width: 960, height: 540 } }); const errs = []; pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await pg.goto('http://127.0.0.1:8879/'); await pg.waitForFunction(() => window.ready, null, { timeout: 180000 });
  const r = await pg.evaluate(() => window.run()); await b.close(); srv.close(); console.log(JSON.stringify(r));
  assert.deepEqual(errs, [], 'page errors / shader errors');
  for (const d of ['d7', 'd16']) { const o = r[d]; assert.ok(o.red > 0 && o.redOut / o.red > 0.75, d + ': the line is mostly outside the body (inner lines where a limb crosses the body are VALORANT-like) (' + o.redOut + '/' + o.red + ')');
    assert.ok(o.medRun * 1080 / o.H <= 3.5, d + ': line <= 3.5 px at 1080 rows (median run ' + o.medRun + ' px at ' + o.H + ')'); }
  assert.ok(r.d7.cover >= 0.85, '7 m: continuous silhouette line (' + r.d7.hit + '/' + r.d7.edge + ' boundary px)');
  assert.ok(r.d16.cover >= 0.7, '16 m: continuous silhouette line (' + r.d16.hit + '/' + r.d16.edge + ' boundary px)');
  assert.equal(r.coverChanged, 0, 'no line through the cover box'); assert.ok(r.coverPx > 100, 'cover box on screen');
  assert.equal(r.allyDiff, 0, 'ally frame unchanged'); assert.equal(r.noneDiff, 0, 'no-agent frame unchanged');
  assert.ok(r.yellow > r.d7.red * 0.8, 'enemy colour setting (yellow) drives the line');
  console.log('PASS browser_enemy_outline');
})().catch((e) => { console.error(e); process.exit(1); });
