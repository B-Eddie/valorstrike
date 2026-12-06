// Per view: triangles drawn at the spawn with PVS off vs the PVS of the spawn cell and its neighbours (no GPU).  node work/pvs_cell_probe.cjs <map>
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'icebox';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.gltf':'model/gltf+json','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml','.bin':'application/octet-stream'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});
try{const pg=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,160)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(5000);
const R=await pg.evaluate(async()=>{const X=c=>window.__xe(c),raf=()=>new Promise(r=>requestAnimationFrame(r));X('drag=true');
const THREE=X('THREE'),C=X('nmActive()'),L=C.scene.userData.nmChunks.filter(c=>c.isNmStripChunk),P=C.pvs;const cam=X('camera'),p=cam.position,cell=P.cell;const ix=Math.floor(p.x/cell),iz=Math.floor(p.z/cell);
const out={cam:p.toArray(),cell:[ix,iz],cellSize:cell,rows:[]};const sph=new THREE.Sphere();
for(let v=0;v<8;v++){X(`yaw=${v*0.7854}`);await raf();await raf();const F=X('NM_RF');const cnt=bits=>{let t=0;for(const ch of L){const q=ch.userData.nmChunk;if(!(q.maxDist||q.small||true))continue;if(bits&&!(bits[ch.pvsId>>3]&(1<<(ch.pvsId&7))))continue;sph.center.copy(q.c);sph.radius=q.r;if(!F.f.intersectsSphere(sph))continue;t+=ch.n/3;}return Math.round(t/1000);};
 const row={view:v,off:cnt(null)};for(const dx of [-1,0,1])for(const dz of [-1,0,1]){const c=P.cells.get(X(`nmPvsKey(${ix+dx},${iz+dz})`));row[dx+','+dz]=c?cnt(c.bits):null;}out.rows.push(row);}
return out;});
console.log(JSON.stringify(R.cam),'cell',R.cell,'size',R.cellSize);console.log('view  off(kTri)  cells dx,dz -1..1 (rows dx, cols dz)');
for(const r of R.rows){console.log(r.view,String(r.off).padStart(5),[-1,0,1].map(dx=>[-1,0,1].map(dz=>String(r[dx+','+dz]).padStart(5)).join('')).join(' | '));}
}finally{await b.close();srv.close();}})();
