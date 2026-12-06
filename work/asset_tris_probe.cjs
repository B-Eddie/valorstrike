// Which SOURCE assets (glTF material / mesh names) make up the triangles the renderer draws at the spawn, per view?
// Wraps nmChunkPlan at runtime (before the map loads) to remember each chunk's source parts; no game file is touched.
// node work/asset_tris_probe.cjs <map> [nviews=8]     writes $OUTDIR/<map>_assets.json   (no GPU timing: counts only)
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'icebox',NV=+process.argv[3]||8;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.gltf':'model/gltf+json','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml','.bin':'application/octet-stream'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});
try{const pg=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,160)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`window.__o=nmChunkPlan;nmChunkPlan=function(items,opt){const plan=window.__o.apply(this,arguments);window.__plan=plan.map(c=>({name:c.name,cx:c.cx,cz:c.cz,parts:c.parts.map(q=>({s:items[q.item].name,t:q.tris&&q.tris.length!==undefined?q.tris.length:items[q.item].tris}))}));return plan;}`);
await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(5000);
const R=await pg.evaluate(async({NV})=>{const X=c=>window.__xe(c),raf=()=>new Promise(r=>requestAnimationFrame(r));X('drag=true');
const THREE=X('THREE'),C=X('nmActive()'),L=C.scene.userData.nmChunks.filter(c=>c.isNmStripChunk),plan=window.__plan;if(!plan)return {err:'no plan'};
const byName=new Map();plan.forEach(c=>byName.set(c.name+(c.cx!=null?'@'+c.cx+','+c.cz:''),c));
const sph=new THREE.Sphere();const cam=X('camera');const views=[];const tot=new Map();let totTris=0,unmatched=0;
// total per asset over the whole map
const mapTot=new Map();plan.forEach(c=>c.parts.forEach(q=>mapTot.set(q.s,(mapTot.get(q.s)||0)+q.t)));
for(let v=0;v<NV;v++){X(`yaw=${v*6.2832/NV}`);await raf();await raf();const F=X('NM_RF'),pv=X('nmPvsBits(nmActive(),camera)');const per=new Map();let t=0;
 for(const ch of L){const q=ch.userData.nmChunk;if(pv&&!(pv[ch.pvsId>>3]&(1<<(ch.pvsId&7))))continue;sph.center.copy(q.c);sph.radius=q.r;if(!F.f.intersectsSphere(sph))continue;
  const pc=byName.get(ch.name);if(!pc){unmatched+=ch.n/3/NV;continue;}const sumT=pc.parts.reduce((s,p)=>s+p.t,0)||1;const ct=ch.n/3;t+=ct;
  for(const p of pc.parts){const x=ct*p.t/sumT;per.set(p.s,(per.get(p.s)||0)+x);tot.set(p.s,(tot.get(p.s)||0)+x/NV);}}
 totTris+=t/NV;views.push({v,tris:Math.round(t),top:[...per.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,x])=>[k,Math.round(x)])});}
return {map:X('FV.map'),meanDrawnStripTris:Math.round(totTris),unmatched:Math.round(unmatched),views,avgTop:[...tot.entries()].sort((a,b)=>b[1]-a[1]).slice(0,30).map(([k,x])=>[k,Math.round(x),mapTot.get(k)]),nAssets:mapTot.size};},{NV});
fs.writeFileSync(path.join(process.env.OUTDIR||ROOT+'/work',MAP+'_assets.json'),JSON.stringify(R,null,1));
console.log(MAP,'mean drawn strip tris',R.meanDrawnStripTris,'unmatched',R.unmatched,'assets',R.nAssets);for(const v of R.views)console.log(' view',v.v,v.tris,JSON.stringify(v.top.slice(0,4)));
console.log('avg over views: asset, drawn tris, map total');R.avgTop.slice(0,20).forEach(r=>console.log('  ',String(r[1]).padStart(8),String(r[2]).padStart(8),r[0]));
}finally{await b.close();srv.close();}})();
