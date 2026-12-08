// Screenshots of map spots for the hitbox scan (server/tools/map-hitbox-compare.mjs): offline match on <map>, the player
// put at each view and looking along (dx, dz).  node work/hitbox_shot.cjs <map> <outdir> x,y,z,dx,dz[,pitch] ...
// (take /tmp/vs_chrome.lock first: one Chrome at a time)
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'ascent',OUT=process.argv[3]||'/tmp/shots',VIEWS=process.argv.slice(4).map(s=>s.split(',').map(Number));fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream','.gltf':'model/gltf+json'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false,args:['--disable-frame-rate-limit','--disable-gpu-vsync']});const pg=await(await b.newContext({viewport:{width:+process.env.W||1280,height:+process.env.H||640},deviceScaleFactor:+process.env.DPR||1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,120)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
let i=0;for(const [x,y,z,dx,dz,p] of VIEWS){await E(`drag=true;player.x=${x};player.y=${y};player.z=${z};player.hp=100;yaw=${Math.atan2(-dx,-dz)};pitch=${p||0}`);await pg.waitForTimeout(1500);
 const f=path.join(OUT,`${MAP}_${i++}.png`);await pg.screenshot({path:f});console.log(f,x,y,z,dx,dz);}
await b.close();srv.close();})();
