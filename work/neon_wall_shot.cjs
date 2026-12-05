// Screenshot Neon's Fast Lane in game: node work/neon_wall_shot.cjs [map] ; env OUT=prefix
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'ascent',OUT=process.env.OUT||'/private/tmp/claude-501/s/211222683102/scratchpad/neonw';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`J.pick='Neon';FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
await E('drag=true;FV.buy=0;player.hp=100');
// find the open yaw (free run distance) from spawn
const by=await pg.evaluate(async()=>{const X=c=>window.__xe(c),sl=ms=>new Promise(r=>setTimeout(r,ms));const key=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c,bubbles:true}));
const h=X('[player.x,player.y,player.z]');let best=0,by=0;for(let i=0;i<8;i++){X(`player.x=${h[0]};player.y=${h[1]};player.z=${h[2]};yaw=${i*0.785}`);const a=X('[player.x,player.z]');key('KeyW',1);await sl(900);key('KeyW',0);const q=X('[player.x,player.z]');const d=Math.hypot(q[0]-a[0],q[1]-a[1]);if(d>best){best=d;by=i*0.785;}await sl(120);}
X(`player.x=${h[0]};player.y=${h[1]};player.z=${h[2]};player.vx=0;player.vz=0;yaw=${by}`);return by;});
await pg.waitForTimeout(500);
const key=async(c)=>{await pg.keyboard.down(c);await pg.waitForTimeout(80);await pg.keyboard.up(c);};
await E('J.c=1;J.cd.c=0');await key('KeyC');await pg.waitForTimeout(150);await E('xEqCast&&0');
await pg.waitForTimeout(600);await pg.screenshot({path:OUT+'_1.png'});
// step aside 8 m and look at the wall
await E(`(()=>{const side=yaw+1.5708;player.x+= -Math.sin(side)*0;})()`);
await E(`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw);player.x+=fx*10+(-fz)*7;player.z+=fz*10+(fx)*7;yaw+=1.5708;})()`);
await pg.waitForTimeout(500);await pg.screenshot({path:OUT+'_2.png'});console.log('ok',by);await b.close();srv.close();})();
