// Neon in-game probe: node work/neon_probe.cjs [map=ascent]  (headed Chrome). Prints High Gear / slide / wall state per step.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'ascent';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`J.pick='${process.env.AG||'Neon'}';FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
const out=await pg.evaluate(async()=>{const X=c=>window.__xe(c),sl=ms=>new Promise(r=>setTimeout(r,ms));const L=[];const key=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c,bubbles:true}));
X('drag=true;FV.buy=0;player.hp=100');const h=X('[player.x,player.y,player.z]');
for(const g of [false,true]){X(`player.x=${h[0]};player.y=${h[1]+12};player.z=${h[2]};player.vy=0;player.hp=100`);if(g)key('Space',1);await sl(300);const y0=X('player.y');await sl(1000);const y1=X('player.y');L.push([g?'hold jump':'no hold','fall m/s',+(y0-y1).toFixed(2)]);await sl(3500);key('Space',0);L.push(['hp after landing',X('player.hp')]);}
return L;});
for(const l of out)console.log(JSON.stringify(l));
await pg.screenshot({path:process.env.SHOT||'/private/tmp/claude-501/s/211222683102/scratchpad/neon_c.png'});await b.close();srv.close();})();
