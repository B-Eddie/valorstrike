const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const ROOT='/Users/eddieb/Coding_Projects/valorstrike',OUT=process.env.HOME+'/valorstrike-wip/polish/ours';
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
const by=await pg.evaluate(async()=>{const X=c=>window.__xe(c);let best=0,by=0;for(let i=0;i<16;i++){let d=0;const y=i*Math.PI/8;for(;d<30;d+=0.5)if(X(`blocked(player.x-Math.sin(${y})*${d},player.z-Math.cos(${y})*${d},0.3,player.y)`))break;if(d>best){best=d;by=y;}}X(`player.vx=0;player.vz=0;yaw=${by};pitch=0.05`);return by;});
const S=async n=>{await pg.screenshot({path:OUT+'/'+n+'.png'});console.log('shot',n)};
await S('01_idle');
// fire at far wall, mid-spray
await pg.mouse.down({button:'left'});await pg.waitForTimeout(350);await S('02_fire_spray');await pg.waitForTimeout(500);await pg.mouse.up({button:'left'});await pg.waitForTimeout(300);await S('03_decals_after');
// bot in view, third person
await E(`{const b=bots[0];b.hp=999;b.g.position.set(player.x-Math.sin(yaw)*8,player.y,player.z-Math.cos(yaw)*8);}`);await pg.waitForTimeout(800);await S('04_bot_in_view');
await E(`{const b=bots[0];b.hp=1;}`);await pg.mouse.down({button:'left'});await pg.waitForTimeout(250);await pg.mouse.up({button:'left'});await pg.waitForTimeout(250);await S('05_bot_death_a');await pg.waitForTimeout(700);await S('06_bot_death_b');
// spike
const r=await E(`(()=>{try{const s=FV.sp;s.st='plant';s.t=40;s.x=player.x-Math.sin(yaw)*5;s.z=player.z-Math.cos(yaw)*5;s.y=player.y;if(typeof spike!=='undefined'){spike.position.set(s.x,player.y+0.3,s.z);spike.visible=true;}return Object.keys(s).join(',')}catch(e){return 'ERR '+e.message}})()`);console.log(r);
await pg.waitForTimeout(1500);await S('07_spike_planted');
await E(`FV.sp.t=0.2`);await pg.waitForTimeout(700);await S('08_spike_boom');
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
