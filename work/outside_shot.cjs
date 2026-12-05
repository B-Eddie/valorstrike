// Screenshots + draw cost looking OUT of the playable area from its edge.  node work/outside_shot.cjs <map> <outdir>
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'ascent',OUT=process.argv[3]||'/tmp/shots';fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream','.gltf':'model/gltf+json'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false,args:['--disable-frame-rate-limit','--disable-gpu-vsync']});const pg=await(await b.newContext({viewport:{width:+process.env.W||1280,height:+process.env.H||640},deviceScaleFactor:+process.env.DPR||1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,120)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
const nav=await pg.evaluate(async(m)=>(await (await fetch('/models/valorant/maps/'+m+'/navigation.json')).json()).nodes,MAP);
// edge nodes: the four extremes + the highest node, looking outward (away from the centroid)
const cx=nav.reduce((s,n)=>s+n[0],0)/nav.length,cz=nav.reduce((s,n)=>s+n[2],0)/nav.length;const pick=[];
const ext=f=>nav.reduce((a,n)=>f(n)>f(a)?n:a,nav[0]);pick.push(ext(n=>n[0]),ext(n=>-n[0]),ext(n=>n[2]),ext(n=>-n[2]),ext(n=>n[1]));
const ft=async()=>pg.evaluate(()=>new Promise(ok=>{const d=[];let l=0,n=0;(function t(ts){if(l)d.push(ts-l);l=ts;if(++n<90)requestAnimationFrame(t);else{d.sort((a,b)=>a-b);ok({avg:d.reduce((a,b)=>a+b,0)/d.length,p99:d[Math.floor(d.length*.99)]});}})(performance.now());}));
let i=0;for(const n of pick){const yawOut=Math.atan2(-(n[0]-cx),-(n[2]-cz));const r={};for(const [nm,yy] of [['out',yawOut],['in',yawOut+Math.PI]]){await E(`drag=true;player.x=${n[0]};player.y=${n[1]};player.z=${n[2]};player.hp=100;yaw=${yy};pitch=0.05`);await pg.waitForTimeout(1200);const f=await ft();const info=await E('({c:renderer.info.render.calls,t:Math.round(renderer.info.render.triangles/1000)})');r[nm]=`${f.avg.toFixed(2)}ms p99 ${f.p99.toFixed(1)} ${info.c}calls ${info.t}kt`;if(nm==='out'&&process.env.SHOT)await pg.screenshot({path:path.join(OUT,`${MAP}_${i}.png`)});}
 console.log(MAP,i,'edge',n.map(v=>+v.toFixed(0)).join(','),'| OUT',r.out,'| IN',r.in);i++;}
await b.close();srv.close();})();
