// Screenshots of the main in-game screens at 1280x720.  node work/ui_tour.cjs <outdir>
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..'),OUT=process.argv[2]||'/tmp/tour';fs.mkdirSync(OUT,{recursive:true});
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream','.gltf':'model/gltf+json'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720}})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,100)));await pg.goto(url);await pg.waitForTimeout(3500);const E=s=>pg.evaluate(x=>window.__xe(x),s);const shot=n=>pg.screenshot({path:path.join(OUT,n+'.png')});
await E(`J.pick='Sova';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(5000);
await E('drag=true');await pg.keyboard.press('KeyB');await pg.waitForTimeout(900);await shot('1_buy');await pg.keyboard.press('KeyB');await pg.waitForTimeout(400);
await pg.keyboard.down('Tab');await pg.waitForTimeout(700);await shot('2_scoreboard');await pg.keyboard.up('Tab');
await E('FV.buy=0;timeLeft=70');await pg.waitForTimeout(800);await shot('3_live');
await E('(()=>{const b=bots.find(b=>b.alive&&b.g);b.alive&&(b.hp=0);})()').catch(()=>{});await pg.keyboard.press('KeyM');await pg.waitForTimeout(800);await shot('4_map');await pg.keyboard.press('KeyM');
await b.close();srv.close();})();
