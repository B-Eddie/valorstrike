const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const ROOT='/Users/eddieb/Coding_Projects/valorstrike',OUT=process.env.HOME+'/valorstrike-wip/polish/ours2d';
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
const S=async n=>{await pg.screenshot({path:OUT+'/'+n+'.png'});console.log('shot',n)};
const place=async(d)=>{await E(`{const b=bots[0];b.hp=999;b.alive=true;b.g.position.set(player.x-Math.sin(yaw)*${d},player.y,player.z-Math.cos(yaw)*${d});b.g.rotation.y=yaw;b.vx=0;b.vz=0;}`);await pg.waitForTimeout(900);};
await place(4);
// frontal hit (attacker = player, bot faces the player): rotation so it looks at the player
await E(`{const b=bots[0];b.g.rotation.y=Math.atan2(player.x-b.g.position.x,player.z-b.g.position.z);}`);await pg.waitForTimeout(400);await S('a_idle');
for(const [nm,hs,rot] of [['front',false,0],['frontHS',true,0],['back',false,Math.PI],['left',false,Math.PI/2],['right',false,-Math.PI/2]]){
 await E(`{const b=bots[0];b.g.rotation.y=Math.atan2(player.x-b.g.position.x,player.z-b.g.position.z)+${rot};xHS=${hs};hurt(b,1,'You');}`);
 await pg.waitForTimeout(90);await S('hit_'+nm);await pg.waitForTimeout(700);}
console.log(await E(`JSON.stringify(Object.keys(bots[0].xm.sx.a).filter(k=>/plant|death/.test(k)))`));
// defuse posture
await E(`{const b=bots[0];b.g.rotation.y=Math.atan2(player.x-b.g.position.x,player.z-b.g.position.z);b.xsa=2;}`);await pg.waitForTimeout(1500);await S('defuse');
await E(`{const b=bots[0];b.xsa=1;}`);await pg.waitForTimeout(1500);await S('plant');await E(`{bots[0].xsa=0}`);await pg.waitForTimeout(800);
// deaths
for(const [nm,rot,hs] of [['front',0,false],['back',Math.PI,false]]){
 await place(4);await E(`{const b=bots[0];b.g.rotation.y=Math.atan2(player.x-b.g.position.x,player.z-b.g.position.z)+${rot};xHS=${hs};hurt(b,1,'You');b.hp=0.0005;hurt(b,1,'You');kill(b,${hs},'You','Vandal');}`);
 await pg.waitForTimeout(300);await S('die_'+nm+'_1');await pg.waitForTimeout(700);await S('die_'+nm+'_2');await pg.waitForTimeout(1500);await S('die_'+nm+'_3');}
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
