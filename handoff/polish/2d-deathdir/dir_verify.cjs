// polish-2d-deathdir: real-page verify on this box (headless SwiftShader). Port of Jeff's handoff/polish/ours_2d_dir.cjs + ours_2d_verify.cjs:
// hit flinch (front/back/left/right/HS, 110 ms after the hit), equip raise, then deaths by a SHOOTER ALLY placed side-on to the camera
// with bots[1..] kept alive (killing the last enemy ends the round). Logs the corpse pelvis travel vs the shooter (numbers) + screenshots.
// env: ROOT=<worktree> OUT=<dir>   needs LD_LIBRARY_PATH / PLAYWRIGHT_BROWSERS_PATH / NODE_PATH set (see run.sh)
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const ROOT=process.env.ROOT,OUT=process.env.OUT;fs.mkdirSync(OUT,{recursive:true});
const {chromium}=require('playwright');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml','.bin':'application/octet-stream'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist','--in-process-gpu','--renderer-process-limit=1','--disable-gpu-watchdog']});
const cx=await b.newContext({viewport:{width:800,height:450},deviceScaleFactor:1});await cx.addInitScript(q=>{try{localStorage.setItem('vs.gq',q);localStorage.setItem('vs.gqb',q);}catch(e){}},'low');const pg=await cx.newPage();pg.on('crash',()=>console.log('PAGE CRASH'));
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`J.pick='Jett';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:600000});await pg.waitForTimeout(4000);
await E('window.__gd||(window.__gd=1,(()=>{const h=hurt;hurt=function(t){if(t===player)return;return h.apply(this,arguments);};})());window.__bc0=botCanShoot;botCanShoot=()=>false;drag=true;FV.buy=0;player.hp=100;');
const S=async n=>{await pg.screenshot({path:OUT+'/'+n+'.png',type:'png',timeout:200000});console.log('shot',n)};
// park everyone except bots[0]; bots[1..] stay ALIVE (round must not end)
await E(`{allies.forEach(a=>{a.g.position.set(player.x+60,player.y,player.z+60);a.hp=1e6});bots.slice(1).forEach(b=>{b.g.position.set(player.x+60,player.y,player.z-60);b.hp=1e6;});
 window.__pinD=4;window.__pin=setInterval(()=>{const b=bots[0];if(!b||!b.alive)return;b.hp=Math.max(b.hp,999);b.g.position.set(player.x-Math.sin(yaw)*__pinD,player.y,player.z-Math.cos(yaw)*__pinD);},16);}`);
const face=(r)=>E(`{const b=bots[0];b.g.rotation.y=Math.atan2(player.x-b.g.position.x,player.z-b.g.position.z)+${r};}`);
await pg.waitForTimeout(800);await face(0);await pg.waitForTimeout(500);await S('a_idle');
for(const [nm,hs,rot] of [['front',false,0],['back',false,Math.PI],['left',false,Math.PI/2],['right',false,-Math.PI/2],['frontHS',true,0]]){
 await face(rot);await pg.waitForTimeout(400);await E(`xHS=${hs};hurt(bots[0],1,'You');`);await pg.waitForTimeout(110);await S('hit_'+nm);await pg.waitForTimeout(700);}
await E(`xHS=false;bots[0].xm.w='Operator'`);await pg.waitForTimeout(150);await S('equip_op_150');await pg.waitForTimeout(900);
await E(`bots[0].xm.w='Vandal'`);await pg.waitForTimeout(1000);
const res=[];
for(const [nm,rot] of [['front',0],['back',Math.PI],['side',Math.PI/2]]){
 await E(`{const b=bots[0];b.alive=true;b.hp=999;window.__pinD=3;}`);await pg.waitForTimeout(1500);
 // shooter = allies[0], 4 m to the camera's right of the bot (side-on view); bot faces shooter + rot
 await E(`{const b=bots[0],a=allies[0],rx=Math.cos(yaw),rz=-Math.sin(yaw);a.g.position.set(b.g.position.x+rx*4,b.g.position.y,b.g.position.z+rz*4);a.hp=1e6;b.g.rotation.y=Math.atan2(a.g.position.x-b.g.position.x,a.g.position.z-b.g.position.z)+${rot};}`);await pg.waitForTimeout(400);
 const r0=JSON.parse(await E(`(()=>{const b=bots[0],a=allies[0];clearInterval(window.__pin);const p=b.g.position.clone();window.__d0={x:p.x,z:p.z,ax:a.g.position.x,az:a.g.position.z,M:b.xm};hurt(b,1,a.name);b.hp=0.0005;hurt(b,1,a.name);kill(b,false,a.name,'Vandal');return JSON.stringify({x:p.x,z:p.z,ax:a.g.position.x,az:a.g.position.z})})()`));
 await pg.waitForTimeout(400);await S('die_'+nm+'_400');await pg.waitForTimeout(800);
 const r1=JSON.parse(await E(`(()=>{const d=window.__d0,M=d.M;let pel=null,head=null,clip=null;try{const sc=M&&M.sx&&M.sx.sc;const P=sc&&sc.getObjectByName('Pelvis'),H=sc&&sc.getObjectByName('Head');if(P){const v=P.getWorldPosition(new THREE.Vector3());pel={x:v.x,y:v.y,z:v.z};}if(H){const v=H.getWorldPosition(new THREE.Vector3());head={x:v.x,y:v.y,z:v.z};}clip=M&&M.sx&&M.sx.dn||null;}catch(e){}return JSON.stringify({pel,head,rag:!!(M&&M.ragdoll),clip,xdc:M&&M.xdc||null})})()`));
 const sx=r0.x-r0.ax,sz=r0.z-r0.az,sl=Math.hypot(sx,sz)||1;const away=(p)=>p?((p.x-r0.x)*sx+(p.z-r0.z)*sz)/sl:null;
 const row={nm,rot,ragdoll:r1.rag,clip:r1.clip,xdc:r1.xdc,pelvisAway_m:away(r1.pel),headAway_m:away(r1.head),headY:r1.head&&r1.head.y};res.push(row);console.log('DIR',JSON.stringify(row));
 // re-pin bots[0] for the next pass
 await E(`window.__pin=setInterval(()=>{const b=bots[0];if(!b||!b.alive)return;b.hp=Math.max(b.hp,999);b.g.position.set(player.x-Math.sin(yaw)*__pinD,player.y,player.z-Math.cos(yaw)*__pinD);},16);`);
 await pg.waitForTimeout(1200);}
fs.writeFileSync(OUT+'/dir.json',JSON.stringify(res,null,1));
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
