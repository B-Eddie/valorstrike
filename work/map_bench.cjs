// Per-map frame cost at the user's real size, PVS on vs off.  node work/map_bench.cjs <map> ; env W=2540 H=1246 DPR=2 VSYNC=1
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'ascent',W=+process.env.W||2540,H=+process.env.H||1246,DPR=+process.env.DPR||2;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const args=process.env.VSYNC?[]:['--disable-frame-rate-limit','--disable-gpu-vsync'];
const b=await chromium.launch({channel:'chrome',headless:false,args});const pg=await(await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:DPR})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,120)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
if(process.env.RES)await pg.evaluate(r=>{window.__xe("XS.res='"+r+"'");},process.env.RES);await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(6000);
if(process.env.RES){await E(`XS.res='${process.env.RES}';XS.scale='${process.env.SCALE||1}';resize()`);await pg.waitForTimeout(1500);console.log('res',process.env.RES,await E('xPR()'));}
const out=await pg.evaluate(async()=>{const X=c=>window.__xe(c),sl=ms=>new Promise(r=>setTimeout(r,ms));X('drag=true');
const pts=X("bots.filter(b=>b.g).map(b=>[b.g.position.x,b.g.position.y,b.g.position.z])");pts.push(X("[player.x,player.y,player.z]"));
const res={};for(const on of [true,false,true,false]){X('NM_PVS.on='+on);const ds=[];
 for(const p of pts){X(`player.x=${p[0]};player.y=${p[1]};player.z=${p[2]};player.hp=100`);
  for(let a=0;a<4;a++){X(`yaw=${a*1.57}`);await sl(150);let last=0,n=0;await new Promise(ok=>{(function t(ts){if(last){ds.push(ts-last);}last=ts;if(++n<40)requestAnimationFrame(t);else ok();})(performance.now());});}}
 ds.sort((a,b)=>a-b);const k=on?'on':'off';(res[k]=res[k]||[]).push({n:ds.length,avg:ds.reduce((a,b)=>a+b,0)/ds.length,p50:ds[ds.length>>1],p99:ds[Math.floor(ds.length*.99)],max:ds[ds.length-1]});}
return {res,tris:X('renderer.info.render.triangles'),pts:pts.length};});
const f=o=>o.map(r=>`avg ${r.avg.toFixed(2)} p50 ${r.p50.toFixed(2)} p99 ${r.p99.toFixed(2)} max ${r.max.toFixed(1)}`).join(' | ');
console.log(MAP,`${W}x${H}@${DPR}`,process.env.VSYNC?'vsync':'uncapped','pts',out.pts);console.log(' PVS on :',f(out.res.on));console.log(' PVS off:',f(out.res.off));
await b.close();srv.close();})();
