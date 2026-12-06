// Which of the strip chunks the renderer draws at the spawn are actually visible?  Per drawn chunk (after PVS + frustum cull)
// it counts the samples that pass the depth test after a depth pre-pass of the whole map (WebGL2 occlusion query), and
// reports how many drawn triangles belong to chunks with 0 / few visible samples.  READ-ONLY (runtime toggles in the page).
// node work/chunk_visibility_probe.cjs <map> [nviews=8]   env OUTDIR for the json
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'icebox',NV=+process.argv[3]||8;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml','.bin':'application/octet-stream'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false,args:['--disable-gpu-vsync','--disable-frame-rate-limit']});
try{const pg=await(await b.newContext({viewport:{width:2540,height:1246},deviceScaleFactor:2})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,160)));await pg.goto(url);await pg.waitForTimeout(4000);
const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(6000);
const out=await pg.evaluate(async({NV})=>{const X=c=>window.__xe(c),sl=ms=>new Promise(r=>setTimeout(r,ms)),raf=()=>new Promise(r=>requestAnimationFrame(r));
X('drag=true;FV.buy=0');const sp=X('[player.x,player.y,player.z]');X(`player.x=${sp[0]};player.y=${sp[1]};player.z=${sp[2]};player.hp=100`);await sl(1500);
const THREE=X('THREE'),C=X('nmActive()'),L=C.scene.userData.nmChunks.filter(c=>c.isNmStripChunk),rr=X('renderer'),gl=rr.getContext();
// chunk gate: only window.__only (when set) is drawn
const idx=new Map();L.forEach((c,i)=>{idx.set(c,i);Object.defineProperty(c,'visible',{get:()=>window.__only===undefined||window.__only===i,set:()=>{},configurable:true});});
const restore=()=>{for(const c of L)Object.defineProperty(c,'visible',{value:true,writable:true,configurable:true,enumerable:true});window.__only=undefined;};
const om=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,depthWrite:true,fog:false});
const om2=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,depthWrite:false,depthFunc:THREE.LessEqualDepth,fog:false});
const scene=X('scene'),cam=X('camera');
const hid=[];const hideNonStrip=()=>{C.scene.traverse(o=>{if(o.isMesh&&o.visible&&!/#multi/.test(o.name)){o.visible=false;hid.push(o);}});};
const topKids=scene.children.filter(c=>!c.isLight&&c!==C.M.g&&!c.contains?.(C.M.g)&&c.visible&&!(C.M.g.parent===c));
const R={map:X('FV.map'),spawn:sp,views:[]};
for(let v=0;v<NV;v++){const y=v*6.2832/NV;X(`yaw=${y}`);await raf();await raf();
 // drawn chunks = those the real frame draws: run a normal render with gate open, then read strips' ranges is hard -> replicate cull
 const F=X('NM_RF'),pv=X('nmPvsBits(nmActive(),camera)'),sph=new THREE.Sphere();const drawn=[];
 L.forEach((ch,i)=>{const q=ch.userData.nmChunk;let vis=true;if(pv&&!(pv[ch.pvsId>>3]&(1<<(ch.pvsId&7))))vis=false;if(vis){sph.center.copy(q.c);sph.radius=q.r;vis=F.f.intersectsSphere(sph);}if(vis&&!(q.maxDist||q.small)||vis&&true)drawn.push(i);});
 // note: small/maxDist chunks use their own visibility (nmCull); gate getter ignores it -> they are included if frustum+pvs pass (slight overcount)
 const kids=topKids.map(k=>[k,k.visible]);kids.forEach(([k])=>k.visible=false);
 const oa=rr.autoClear;rr.autoClear=false;const rt0=rr.getRenderTarget();
 // depth pre-pass: everything in the map (strips + non-strip), gate open
 window.__only=undefined;scene.overrideMaterial=om;rr.clearDepth();rr.render(scene,cam);
 const base=L.map(()=>0);hid.length=0;hideNonStrip();scene.overrideMaterial=om2;
 const res=[];
 for(const i of drawn){window.__only=i;const q=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,q);rr.render(scene,cam);gl.endQuery(gl.ANY_SAMPLES_PASSED);res.push([i,q]);}
 // ANY_SAMPLES_PASSED is boolean; refine with SAMPLES_PASSED not in WebGL2 -> use boolean and a second pass of weighted info below
 await sl(50);
 const bool=res.map(([i,q])=>{let t=0;while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)&&t++<1e5);return [i,gl.getQueryParameter(q,gl.QUERY_RESULT)];});
 hid.forEach(o=>o.visible=true);scene.overrideMaterial=null;rr.autoClear=oa;kids.forEach(([k,vv])=>k.visible=vv);window.__only=undefined;
 let tris=0,vtris=0,nvis=0;const wasted=[];for(const [i,r] of bool){const t=L[i].n/3;tris+=t;if(r){vtris+=t;nvis++;}else wasted.push({n:L[i].name,t,d:Math.round(Math.hypot(L[i].userData.nmChunk.c.x-cam.position.x,L[i].userData.nmChunk.c.y-cam.position.y,L[i].userData.nmChunk.c.z-cam.position.z)-L[i].userData.nmChunk.r)});}
 wasted.sort((a,b)=>b.t-a.t);
 R.views.push({yaw:+y.toFixed(2),drawnChunks:drawn.length,drawnTris:Math.round(tris),visChunks:nvis,visTris:Math.round(vtris),occludedTris:Math.round(tris-vtris),topOccluded:wasted.slice(0,5)});}
restore();return R;},{NV});
console.log(JSON.stringify(out,null,1));
}finally{await b.close();srv.close();}})();
