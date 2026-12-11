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
const S=async n=>{await pg.screenshot({path:OUT+'/'+n+'.png'});console.log('shot',n)};
await E(`{allies.forEach(a=>{a.g.position.set(player.x+500,player.y,player.z+500);a.hp=1e6});bots.slice(1).forEach(b=>{b.g.position.set(player.x+500,player.y,player.z-500);b.hp=1e6;b.alive=false;});window.__pin=setInterval(()=>{const b=bots[0];if(!b||!b.alive)return;b.hp=Math.max(b.hp,999);b.g.position.set(player.x-Math.sin(yaw)*4,player.y,player.z-Math.cos(yaw)*4);},16);}`);
const face=(r)=>E(`{const b=bots[0];b.g.rotation.y=Math.atan2(player.x-b.g.position.x,player.z-b.g.position.z)+${r};}`);
await pg.waitForTimeout(800);await face(0);await pg.waitForTimeout(500);await S('a_idle');
for(const [nm,hs,rot] of [['front',false,0],['back',false,Math.PI],['left',false,Math.PI/2],['right',false,-Math.PI/2],['frontHS',true,0]]){
 await face(rot);await pg.waitForTimeout(300);await E(`xHS=${hs};hurt(bots[0],1,'You');`);await pg.waitForTimeout(110);await S('hit_'+nm);await pg.waitForTimeout(600);}
// equip
await E(`bots[0].xm.w='Operator'`);await pg.waitForTimeout(150);await S('equip_op');await pg.waitForTimeout(800);
await E(`bots[0].xm.w='Knife'`);await pg.waitForTimeout(1200);await S('knife_idle');
for(const t of [100,200]){await E(`bots[0].xsh=(bots[0].xsh||0)+1`);await pg.waitForTimeout(t);await S('knife_slash_'+t);await pg.waitForTimeout(700);}
await E(`bots[0].xm.w='Vandal'`);await pg.waitForTimeout(1000);
for(const [nm,rot,hs,ex] of [['front',0,false,'Vandal'],['back',Math.PI,false,'Vandal'],['boom',0,false,'Orbital Strike']]){
 await E(`clearInterval(window.__pin);window.__pin=setInterval(()=>{const b=bots[0];if(!b||!b.alive)return;b.hp=Math.max(b.hp,999);b.g.position.set(player.x-Math.sin(yaw)*4,player.y,player.z-Math.cos(yaw)*4);},16);`);
 await E(`{const b=bots[0];b.alive=true;b.hp=999;b.g.position.set(player.x-Math.sin(yaw)*4,player.y,player.z-Math.cos(yaw)*4);}`);await pg.waitForTimeout(1500);await face(rot);await pg.waitForTimeout(300);
 await E(`{const b=bots[0];clearInterval(window.__pin);xHS=${hs};hurt(b,1,'You');b.hp=0.0005;hurt(b,1,'You');kill(b,${hs},'You','${ex}');}`);
 for(const t of [250,500,900]){await pg.waitForTimeout(t===250?250:t===500?250:400);await S('die_'+nm+'_'+t);}
 await pg.waitForTimeout(2500);await S('die_'+nm+'_end');
 await E(`window.__keep=1`);}
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
