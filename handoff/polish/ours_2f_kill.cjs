const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const ROOT='/Users/eddieb/Coding_Projects/valorstrike',OUT=process.env.HOME+'/valorstrike-wip/polish/ours2f';
function fp(){const n=path.join(process.env.HOME,'.npm','_npx');for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}
const {chromium}=require(fp());
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`J.pick='Jett';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
await E('window.__gd||(window.__gd=1,(()=>{const h=hurt;hurt=function(t){if(t===player)return;return h.apply(this,arguments);};})());drag=true;FV.buy=0;player.hp=100;bots.forEach(b=>{b.g.position.set(player.x+400,player.y,player.z+400)})');
await pg.evaluate(()=>{});
await E('window.__gd||(window.__gd=1,(()=>{const h=hurt;hurt=function(t){if(t===player)return;return h.apply(this,arguments);};})());drag=true;FV.buy=0;player.hp=100;bots.forEach((b,i)=>{b.g.position.set(player.x+400+i,player.y,player.z+400)})');
const S=async n=>{await pg.screenshot({path:OUT+'/'+n+'.png'});console.log('shot',n)};
await S('k0');
await E(`kill(bots[0],true,'You','Vandal')`);
for(const t of [60,120,250,500]){await pg.waitForTimeout(t===60?60:t-[60,120,250,500][[60,120,250,500].indexOf(t)-1]);await S('k1_'+t);}
await E(`kill(bots[1],false,'You','Vandal')`);await pg.waitForTimeout(500);await S('k2');
await E(`kill(bots[2],false,'You','Vandal')`);await pg.waitForTimeout(500);await S('k3');
await pg.waitForTimeout(3500);await S('k_end');
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
