// usage: node sweep.cjs Agent1,Agent2 ; env SHOTS=dir
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT='/Users/eddieb/Coding_Projects/valorstrike';
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}return 'playwright';}
const {chromium}=require(fp());const AGS=process.argv[2].split(',');const SH=process.env.SHOTS||'/private/tmp/claude-501/s/211222683102/scratchpad/aa/shots';fs.mkdirSync(SH,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream','.gltf':'model/gltf+json','.woff2':'font/woff2','.svg':'image/svg+xml'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});
const snap=`JSON.stringify({run:running,foc:document.hasFocus(),pz:typeof paused!=='undefined'?paused:null,sm:J.smokes.length,zn:J.zones.length,fx:(J.a18fx||[]).map(e=>e.kind).join(','),sc:scene.children.length,eq:J.eq?J.eq.st+':'+J.eq.k:null,ch:[J.c,J.q,J.e,J.ult],ab:(typeof A!=='undefined'&&A&&A.haste)||0})`;
for(const ag of AGS){const pg=await(await b.newContext({viewport:{width:1280,height:720}})).newPage();let cur='load';
 pg.on('pageerror',e=>console.log('ERR['+ag+' '+cur+']',e.message.slice(0,160)));pg.on('console',m=>{if(m.type()==='error'&&!/xskFinTick|Failed to load|    at /.test(m.text()))console.log('CONSOLE['+ag+' '+cur+']',m.text().slice(0,160));});
 await pg.goto(url);await pg.waitForTimeout(3500);const E=s=>pg.evaluate(x=>window.__xe(x),s);
 await E(`J.pick='${ag}';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
 try{await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:200000});}catch(e){console.log('LOADFAIL',ag);await pg.context().close();continue;}
 await pg.waitForTimeout(4000);
 await E('window.__gd||(window.__gd=1,(()=>{const h=hurt;hurt=function(t){if(t===player)return;return h.apply(this,arguments);};const j=jHit;jHit=function(b){if(b&&b.hp!==undefined)b.hp=1e9;return 0;};})());drag=true;FV.buy=0;player.hp=100;FV.cr=9000;pause=function(){};if(!window.__ka){window.__ka=1;setInterval(()=>{try{bots.forEach(b=>{b.hp=1e9;b.alive=true});if(typeof roundOver!="undefined"&&roundOver)roundOver=false;if(FV.buy>0)FV.buy=0;}catch(e){}},120);}');
 // face open space
 const home=await E('[player.x,player.y,player.z]');
 for(const k of ['c','q','x','e']){cur=k;
  await E(`player.x=${home[0]};player.y=${home[1]};player.z=${home[2]};player.vx=0;player.vz=0;player.hp=100;J.eq=null;J.dash=null;try{if(J.a18){J.a18.gear=0;J.a18.od=0}}catch(e){};try{paused=false;const pm=document.getElementById('xPause');pm&&(pm.style.display='none')}catch(e){};bots.forEach((b,i)=>{b.g.position.set(player.x-Math.sin(yaw)*(9+i*3),player.y,player.z-Math.cos(yaw)*(9+i*3))});`+(k==='x'?'J.ult=99;':`J.${k}=2;J.cd.${k}=0;`));
  await pg.waitForTimeout(500);const s0=await E(snap);
  await pg.evaluate(async(c)=>{const kk=(d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c,bubbles:true}));kk(1);await new Promise(r=>setTimeout(r,90));kk(0);},'Key'+k.toUpperCase());
  await pg.waitForTimeout(900);let s1=await E(snap);
  // the synthetic keyboard event reaches C/Q/E but not X on some pages; when nothing was spent, call the
  // cast handler the game itself calls and record what it returned, so an ult is never judged on a no-op.
  if(k==='x'){const r=await E(`(function(){try{if(!J.a18)a18Reset();return String(a18Key('KeyX'))}catch(e){return 'err:'+e.message}})()`);console.log(ag,'x direct a18Key ->',r);await pg.waitForTimeout(500);s1=await E(snap);}
  // placement abilities (Orbital Strike, Cosmic Divide, Dark Cover, Ruse, Guided Salvo...) open the tactical
  // map on the key press and only fire on a map click: click the point 14 m ahead through xTacClient.
  const mapClick = await E(`(function(){try{if(typeof XTAC==='undefined'||!XTAC.on||!XTAC.cv)return 'nomap';const p=xTacClient(player.x-Math.sin(yaw)*14,player.z-Math.cos(yaw)*14);if(!p)return 'nopoint';const cv=XTAC.cv;for(const t of ['mousedown','mouseup','click'])cv.dispatchEvent(new MouseEvent(t,{clientX:p[0],clientY:p[1],button:0,bubbles:true,cancelable:true}));return 'clicked '+Math.round(p[0])+','+Math.round(p[1]);}catch(e){return 'err '+e.message}})()`);
  if(String(mapClick).startsWith('clicked'))console.log(ag,k,'map',mapClick);
  await pg.evaluate(async()=>{const cv=window.__xe('renderer.domElement');cv.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,70));cv.dispatchEvent(new MouseEvent('mouseup',{button:0,bubbles:true}));});
  const shots=[];for(const ms of [250,750,1250,1750,2250,2750,3250,4250]){const d=ms-(shots.length?(shots.length===1?250:750+(shots.length-2)*500):0);await pg.waitForTimeout(ms===250?250:500);const s=await E(snap);shots.push(s);await pg.screenshot({path:`${SH}/${ag.replace('/','')}_${k}_${shots.length}.jpg`,type:'jpeg',quality:82}).catch(()=>{});}
  console.log(ag,k,'pre',s0,' eq',s1,' burst',shots.join(' | '));
  await E('try{xCancelAll&&xCancelAll()}catch(e){};true').catch(()=>{});await pg.keyboard.press('Escape').catch(()=>{});await pg.waitForTimeout(300);
 }
 await pg.context().close();}
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
