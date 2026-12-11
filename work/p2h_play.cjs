// 2H play capture: real keyboard/mouse on Ascent, mixed abilities, 60 shots; counts console/page errors, rAF frame time (quiet vs busy), P2G live slots. node work/p2h_play.cjs <Agent>
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const AG=process.argv[2]||'Viper',OUT=process.env.OUT||'/Users/eddieb/valorstrike-wip/polish/ours2h/play';fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(process.env.INDEX||path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push('PAGE '+e.message.slice(0,160)));pg.on('console',m=>{if(m.type()==='error')errs.push('CON '+m.text().slice(0,160));});
await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`J.pick='${AG}';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
await E('FV.buy=0;player.hp=100;drag=true;window.__gd||(window.__gd=1,(()=>{const h=hurt;hurt=function(t){if(t===player)return;return h.apply(this,arguments);};})())');
const FT=`new Promise(r=>{const a=[];let l=performance.now();const f=t=>{a.push(t-l);l=t;if(a.length<${'$N'})requestAnimationFrame(f);else{a.sort((x,y)=>x-y);r({avg:a.reduce((x,y)=>x+y,0)/a.length,p95:a[Math.floor(a.length*0.95)],max:a[a.length-1]})}};requestAnimationFrame(f)})`.replace('${$N}','180').replace('$N','180');
const quiet=await pg.evaluate(FT);console.log('quiet frame ms',JSON.stringify(quiet));
const LIVE=`(()=>{let n=0;scene.traverse(c=>{if(c.isPoints&&c.geometry.attributes.aSz)n+=c.geometry.attributes.aSz.array.filter(v=>v>0).length});return n})()`;
const keys=['KeyQ','KeyE','KeyC','KeyX'];let maxLive=0;const busy=[];
for(let i=0;i<60;i++){
  if(i%6===0){const k=keys[(i/6)%4];await E('J.q=Math.max(J.q,2);J.e=Math.max(J.e,1);J.c=Math.max(J.c,2);J.cd.q=J.cd.e=J.cd.c=0;J.ult=K().u');await pg.keyboard.down(k);await pg.waitForTimeout(60);await pg.keyboard.up(k);await pg.waitForTimeout(500);await pg.mouse.down();await pg.waitForTimeout(50);await pg.mouse.up();}
  if(i%6===3){await pg.keyboard.down('KeyW');await pg.waitForTimeout(250);await pg.keyboard.up('KeyW');await E('yaw+=0.5');}
  if(i===30){await E(`for(let k=0;k<3;k++){try{const q={x:player.x-Math.sin(yaw)*7,y:player.y,z:player.z-Math.cos(yaw)*7};a18QuakeBlast(q.x,q.y,q.z,yaw,4,5,false);rzxPaintBlast(q,false);P2G.gas(null,q.x,q.y,q.z,4,"fire",6)}catch(e){}}`);}
  await pg.waitForTimeout(150);const l=await E(LIVE);maxLive=Math.max(maxLive,l);
  await pg.screenshot({path:`${OUT}/${AG}_${String(i).padStart(2,'0')}.jpg`,type:'jpeg',quality:70});
  if(i%10===5){busy.push(await pg.evaluate(FT));}
}
console.log('busy frame ms',JSON.stringify(busy));console.log('max live P2G slots',maxLive);console.log('errors',errs.length,JSON.stringify(errs.slice(0,8)));
cp.execSync(`ffmpeg -y -v error -framerate 1 -pattern_type glob -i '${OUT}/${AG}_*.jpg' -vf "select='not(mod(n,5))',scale=480:-1,tile=4x3" -frames:v 1 ${OUT}/${AG}_sheet.jpg`);
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
