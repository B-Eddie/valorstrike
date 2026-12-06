// Per-chunk / per-class cost breakdown + runtime-toggled GPU ms (EXT_disjoint_timer_query) at a map's spawn, headed real Chrome.
// node work/mat_cost_probe.cjs <map>      env: TOPN=8 NV=8 (views) NF=40 (frames/view)
// READ-ONLY on game files: toggles chunk visibility / overrideMaterial / texture base level at runtime in the page only.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'icebox',TOPN=+process.env.TOPN||8,NV=+process.env.NV||8,NF=+process.env.NF||40;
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
const out=await pg.evaluate(async({TOPN,NV,NF})=>{const X=c=>window.__xe(c),sl=ms=>new Promise(r=>setTimeout(r,ms)),raf=()=>new Promise(r=>requestAnimationFrame(r));
X('drag=true;FV.buy=0');const R={};
const gl=X('renderer.getContext()'),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');const g=window.__gq={res:[],pend:[],act:null};
X(`(()=>{const r0=renderer.render.bind(renderer);renderer.render=function(a,c){const g=window.__gq;if(!g.act&&window.__gqOn){const gl=renderer.getContext(),e=gl.getExtension('EXT_disjoint_timer_query_webgl2');g.act=gl.createQuery();gl.beginQuery(e.TIME_ELAPSED_EXT,g.act);}return r0(a,c);}})()`);
(function t(){if(g.act){gl.endQuery(ext.TIME_ELAPSED_EXT);g.pend.push(g.act);g.act=null;}while(g.pend.length&&gl.getQueryParameter(g.pend[0],gl.QUERY_RESULT_AVAILABLE)){const q=g.pend.shift();if(!gl.getParameter(ext.GPU_DISJOINT_EXT))g.res.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);}requestAnimationFrame(t);})();
const sp=X('[player.x,player.y,player.z]');X(`player.x=${sp[0]};player.y=${sp[1]};player.z=${sp[2]};player.hp=100`);await sl(1500);
R.spawn=sp;const C=X('nmActive()'),L=C.scene.userData.nmChunks,S=C.scene.userData.nmStrips;
const YAWS=Array.from({length:NV},(_,i)=>i*6.2832/NV);
const base=n=>n.replace(/@.*$/,'');
// ---- drawn-chunk accounting (same cull as nmRuns: chunk.visible && PVS && frustum) per yaw ----
const cls=(ch)=>ch.material&&ch.material.alphaTest>0?'alphaTest':(ch.material&&ch.material.transparent?'blend':'opaque');
const byName=new Map(),byMat=new Map();let totDrawn=0;
for(const y of YAWS){X(`yaw=${y}`);await raf();await raf();await raf();
 const cam=X('camera'),F=X('NM_RF'),pv=X('nmPvsBits(nmActive(),camera)'),sph=new (X('THREE.Sphere'))();
 for(const ch of L){if(!ch.isNmStripChunk)continue;const q=ch.userData.nmChunk;let v=ch.visible;if(v&&pv&&!(pv[ch.pvsId>>3]&(1<<(ch.pvsId&7))))v=false;if(v){sph.center.copy(q.c);sph.radius=q.r;v=F.f.intersectsSphere(sph);}
  if(!v)continue;const tr=ch.n/3/NV;totDrawn+=tr;const bn=base(ch.name);const e=byName.get(bn)||{tris:0,chunks:0,mat:ch.material.name+(ch.material.alphaTest>0?'(aT'+ch.material.alphaTest+')':''),cls:cls(ch)};e.tris+=tr;e.chunks+=1/NV;byName.set(bn,e);
  const mk=ch.material.name+'|aT'+ch.material.alphaTest;const m=byMat.get(mk)||{tris:0,chunks:0};m.tris+=tr;m.chunks+=1/NV;byMat.set(mk,m);}}
R.drawnStripTris=Math.round(totDrawn);
R.topNames=[...byName.entries()].sort((a,b)=>b[1].tris-a[1].tris).slice(0,25).map(([k,v])=>({name:k,tris:Math.round(v.tris),chunks:+v.chunks.toFixed(1),mat:v.mat,cls:v.cls}));
R.byMat=[...byMat.entries()].sort((a,b)=>b[1].tris-a[1].tris).map(([k,v])=>({mat:k,tris:Math.round(v.tris),chunks:+v.chunks.toFixed(1)}));
R.nNames=byName.size;
const clsTris={};for(const [k,v] of byName)clsTris[v.cls]=(clsTris[v.cls]||0)+v.tris;R.clsTris=clsTris;
// ---- non-strip scene meshes ----
const others=[];C.scene.traverse(o=>{if(o.isMesh&&!/#multi/.test(o.name)&&!o.isSkinnedMesh){const m=o.material;if(!m)return;const mm=Array.isArray(m)?m[0]:m;const gg=o.geometry;others.push({n:o.name,vis:o.visible,mat:mm.name,transp:mm.transparent,aT:mm.alphaTest,tris:Math.round(gg&&gg.index?gg.index.count/3:(gg&&gg.attributes.position?gg.attributes.position.count/3:0)),blend:mm.blending,dw:mm.depthWrite})}});
R.nonStrip={n:others.length,vis:others.filter(o=>o.vis).length,tris:others.filter(o=>o.vis).reduce((s,o)=>s+o.tris,0),transparent:others.filter(o=>o.vis&&o.transp).length,transpTris:others.filter(o=>o.vis&&o.transp).reduce((s,o)=>s+o.tris,0),top:others.filter(o=>o.vis).sort((a,b)=>b.tris-a.tris).slice(0,8)};
// ---- textures ----
const tinfo=[];const seen=new Set();let texMB=0;
const addT=(t,why)=>{if(!t||seen.has(t))return;seen.add(t);const im=t.image||{};const w=im.width||0,h=im.height||0,d=im.depth||1;const mips=t.generateMipmaps||(t.mipmaps&&t.mipmaps.length>1);const mb=w*h*d*4*(mips?1.333:1)/1048576;texMB+=mb;tinfo.push({name:t.name||why,w,h,depth:d,mb:+mb.toFixed(1),mip:!!t.generateMipmaps,minF:t.minFilter,aniso:t.anisotropy,cls:t.constructor.name});};
for(const st of S){const m=st.proxies[0].material;addT(m.nmArrTex||m.map,m.name);}
for(const ch of L){const m=ch.material;if(m){addT(m.nmArrTex,m.name);addT(m.map,m.name);}}
C.scene.traverse(o=>{if(o.isMesh&&o.material){for(const m of [].concat(o.material)){addT(m.map,m.name);}}});
R.textures=tinfo.sort((a,b)=>b.mb-a.mb).slice(0,14);R.texMBsum=+texMB.toFixed(0);R.nTex=tinfo.length;R.glMem=X('renderer.info.memory');
// ---- GPU measurement ----
const med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:NaN;};
const measure=async()=>{const m=[];for(const y of YAWS){X(`yaw=${y};player.hp=100`);await raf();await raf();await raf();g.res.length=0;window.__gqOn=true;const t0=performance.now();while(g.res.length<NF&&performance.now()-t0<4000)await raf();window.__gqOn=false;await sl(80);m.push(med(g.res));}return {mean:m.reduce((s,v)=>s+v,0)/m.length,per:m.map(v=>+(+v).toFixed(1))};};
const hide=(pred)=>{const done=[];for(const ch of L){if(!ch.isNmStripChunk)continue;if(pred(ch)){Object.defineProperty(ch,'visible',{get:()=>false,set:()=>{},configurable:true});done.push(ch);}}return ()=>{for(const ch of done){Object.defineProperty(ch,'visible',{value:true,writable:true,configurable:true,enumerable:true});}};};
const hideOthers=(pred)=>{const d=[];C.scene.traverse(o=>{if(o.isMesh&&!/#multi/.test(o.name)&&!o.isSkinnedMesh&&o.visible&&pred(o)){o.visible=false;d.push(o);}});return ()=>d.forEach(o=>o.visible=true);};
const arrs=[...new Set(L.map(c=>c.material&&c.material.nmArrTex).filter(Boolean))];
const texParam=(fn)=>{const props=X('renderer.properties');let n=0;for(const t of seen){const p=props.get(t);if(p&&p.__webglTexture){const target=t.constructor.name==='DataArrayTexture'?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D;gl.bindTexture(target,p.__webglTexture);fn(target);n++;}}X('renderer.state.reset()');return n;};
const lights=X("scene.children.filter(c=>c.isLight).map(l=>l.type+':'+l.intensity.toFixed(2)+':'+(l.visible?'v':'-')+':'+(l.castShadow?'sh':'-'))");const lc={};lights.forEach(l=>{const k=l.split(':')[0]+(l.split(':')[2]==='v'?'':'(hidden)')+(l.split(':')[3]==='sh'?'+shadow':'');lc[k]=(lc[k]||0)+1;});R.lights=lc;
R.shadowMapEnabled=X('renderer.shadowMap.enabled');R.msaa=X('renderer.getContext().getContextAttributes().antialias');R.viewTris=[];for(const y of YAWS){X(`yaw=${y}`);await raf();await raf();R.viewTris.push(X('renderer.info.render.triangles'));}
const topN=TOPN?R.topNames.slice(0,TOPN).map(x=>x.name):[];
const cfgs=[];
cfgs.push(['all map strips hidden',()=>hide(()=>true)]);
cfgs.push(['alphaTest chunks hidden',()=>hide(c=>c.material.alphaTest>0)]);
cfgs.push(['opaque chunks hidden (aT left)',()=>hide(c=>!(c.material.alphaTest>0))]);
cfgs.push(['non-strip meshes hidden',()=>hideOthers(()=>true)]);
for(const n of topN)cfgs.push(['hide '+n,()=>hide(c=>base(c.name)===n)]);
const dist=(ch)=>{const p=X('camera.position'),c=ch.userData.nmChunk.c;return Math.hypot(c.x-p.x,c.y-p.y,c.z-p.z)-ch.userData.nmChunk.r;};
for(const [lo,hi] of [[0,25],[25,50],[50,100],[100,1e9]])cfgs.push(['hide chunks dist '+lo+'-'+(hi>1e8?'inf':hi)+' m',()=>hide(c=>{const d=dist(c);return d>=lo&&d<hi;})]);
cfgs.push(['point lights hidden',()=>{const a=X("scene.children.filter(c=>c.isLight&&c.type==='PointLight')");a.forEach(l=>l.visible=false);return ()=>a.forEach(l=>l.visible=true);}]);
cfgs.push(['all lights but hemi hidden',()=>{const a=X("scene.children.filter(c=>c.isLight&&c.type!=='HemisphereLight')");a.forEach(l=>l.visible=false);return ()=>a.forEach(l=>l.visible=true);}]);
cfgs.push(['bots hidden',()=>{const a=X('bots.map(b=>b.g).filter(Boolean)');const o=a.map(x=>x.visible);a.forEach(x=>x.visible=false);return ()=>a.forEach((x,i)=>x.visible=o[i]);}]);
cfgs.push(['PROTOTYPE depth pre-pass (opaque strips, depth-only then LessEqual)',()=>{const THREE=X('THREE'),rr=X('renderer'),scn=X('scene'),prev=rr.render;const dm=new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide,fog:false});
  const mats=new Set();const saved=[];for(const ch of L){if(ch.isNmStripChunk)mats.add(ch.material);}for(const st of S){mats.add(st.proxies[0].material);}
  for(const m of mats){saved.push([m,m.depthFunc]);m.depthFunc=THREE.LessEqualDepth;}
  const gates=[];for(const ch of L){if(!ch.isNmStripChunk)continue;let real=ch.visible;Object.defineProperty(ch,'visible',{get:()=>real&&!(window.__pre&&ch.material.alphaTest>0),set:v=>{real=v;},configurable:true});gates.push([ch,()=>real]);}
  const anc=k=>{let o=C.M.g;while(o){if(o===k)return true;o=o.parent;}return false;};rr.render=function(a,c){if(a!==scn)return prev.call(rr,a,c);const hid=[];C.scene.traverse(o=>{if(o.isMesh&&o.visible&&!/#multi/.test(o.name)){o.visible=false;hid.push(o);}});const kids=scn.children.filter(k=>k!==C.M.g&&!k.isLight&&k.visible&&!anc(k));kids.forEach(k=>k.visible=false);
   window.__pre=true;scn.overrideMaterial=dm;prev.call(rr,a,c);scn.overrideMaterial=null;window.__pre=false;hid.forEach(o=>o.visible=true);kids.forEach(k=>k.visible=true);
   const ac=rr.autoClear;rr.autoClear=false;prev.call(rr,a,c);rr.autoClear=ac;};
  return ()=>{rr.render=prev;for(const [m,f] of saved)m.depthFunc=f;for(const [ch,get] of gates){const v=get();Object.defineProperty(ch,'visible',{value:v,writable:true,configurable:true,enumerable:true});}};}]);
cfgs.push(['override: flat MeshBasic (frag cost removed)',()=>{const M=X('new THREE.MeshBasicMaterial({color:0x808080,side:THREE.DoubleSide})');X('scene.overrideMaterial=null');window.__om=M;X('scene.overrideMaterial=window.__om');return ()=>X('scene.overrideMaterial=null');}]);
cfgs.push(['textures base level 1 (half res)',()=>{const n=texParam(t=>gl.texParameteri(t,gl.TEXTURE_BASE_LEVEL,1));R.baseLevelTexCount=n;return ()=>texParam(t=>gl.texParameteri(t,gl.TEXTURE_BASE_LEVEL,0));}]);
cfgs.push(['textures base level 2 (quarter res)',()=>{texParam(t=>gl.texParameteri(t,gl.TEXTURE_BASE_LEVEL,2));return ()=>texParam(t=>gl.texParameteri(t,gl.TEXTURE_BASE_LEVEL,0));}]);
cfgs.push(['aniso 1 on map textures',()=>{const e=gl.getExtension('EXT_texture_filter_anisotropic');texParam(t=>gl.texParameterf(t,e.TEXTURE_MAX_ANISOTROPY_EXT,1));return ()=>texParam(t=>gl.texParameterf(t,e.TEXTURE_MAX_ANISOTROPY_EXT,4));}]);
const res=[];const bases=[];
const runBase=async()=>{const m=await measure();bases.push(m.mean);return m;};
await measure();// warm
res.push({cfg:'BASE',...(await runBase())});
for(const [nm,mk] of cfgs){let undo;try{undo=mk();}catch(e){res.push({cfg:nm,err:String(e).slice(0,100)});continue;}await sl(200);const m=await measure();let t=null;try{t=X('renderer.info.render.triangles');}catch(e){}undo();res.push({cfg:nm,...m,tris:t});res.push({cfg:'BASE',...(await runBase())});}
R.gpu=res;R.baseMean=bases.reduce((s,v)=>s+v,0)/bases.length;R.baseSd=Math.sqrt(bases.reduce((s,v)=>s+(v-R.baseMean)**2,0)/bases.length);
// ---- overdraw (fragments passing depth, additive 1/255) ----
try{const THREE=X('THREE');const sz=X('renderer.getDrawingBufferSize(new THREE.Vector2())');const W=sz.x,H=sz.y;const rt=new THREE.WebGLRenderTarget(W,H,{depthBuffer:true});
 const om=new THREE.MeshBasicMaterial({color:new THREE.Color(1/255,1/255,1/255),blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,side:THREE.DoubleSide,fog:false,toneMapped:false});
 const buf=new Uint8Array(W*H*4);const rr=X('renderer');const od=async(label)=>{let tot=0,cov=0,cnt=0;const pv=[];for(const y of YAWS){X(`yaw=${y}`);await raf();const oldT=rr.getRenderTarget(),oc=new THREE.Color();rr.getClearColor(oc);const oa=rr.getClearAlpha();const oom=X('scene.overrideMaterial'),obg=X('scene.background'),ofog=X('scene.fog');X('scene.overrideMaterial=null');window.__om=om;
   X('scene.overrideMaterial=window.__om;window.__bg=scene.background;scene.background=null;window.__fog=scene.fog;scene.fog=null');rr.setRenderTarget(rt);rr.setClearColor(0,0);rr.clear();rr.render(X('scene'),X('camera'));rr.readRenderTargetPixels(rt,0,0,W,H,buf);rr.setRenderTarget(oldT);rr.setClearColor(oc,oa);X('scene.overrideMaterial=null;scene.background=window.__bg;scene.fog=window.__fog');
   let s=0,c=0;for(let i=0;i<buf.length;i+=4){const v=buf[i];s+=v;if(v>0)c++;}tot+=s;cov+=c;cnt++;pv.push(+(s/(W*H)).toFixed(1));}
  return {label,perView:pv,fragPerPixel:+(tot/cnt/(W*H)).toFixed(2),coverage:+(cov/cnt/(W*H)).toFixed(3)};};
 R.overdraw=[];R.overdraw.push(await od('everything'));
 let u=hide(()=>true);R.overdraw.push(await od('non-strip only'));u();
 u=hideOthers(()=>true);R.overdraw.push(await od('strips only (no non-strip)'));
 let u2=hide(c=>c.material.alphaTest>0);R.overdraw.push(await od('strips opaque only'));u2();
 u2=hide(c=>!(c.material.alphaTest>0));R.overdraw.push(await od('strips alphaTest only (upper bound: no discard)'));u2();u();
 R.fb=[W,H];rt.dispose();}catch(e){R.odErr=String(e).slice(0,200);}
return R;},{TOPN,NV,NF});
fs.writeFileSync(path.join(process.env.OUTDIR||ROOT+'/work',MAP+'_matcost.json'),JSON.stringify(out,null,1));
const f=x=>x==null?'?':x.toFixed(2);
console.log('MAP',MAP,'spawn',out.spawn,'drawn strip tris',out.drawnStripTris,'nonStrip',JSON.stringify(out.nonStrip).slice(0,300));
console.log('class tris',JSON.stringify(out.clsTris),'textures MB',out.texMBsum,'ntex',out.nTex,'mem',JSON.stringify(out.glMem));
console.log('overdraw',JSON.stringify(out.overdraw),out.odErr||'');
console.log('BASE mean',f(out.baseMean),'sd',f(out.baseSd));
for(const r of out.gpu)console.log((r.cfg).padEnd(52),r.err||f(r.mean),r.per?r.per.join(' '):'');
}finally{await b.close();srv.close();}})();
