// Close-up third-person reload sequence of an enemy bot.  node work/tp_reload_shot.cjs <map> <outdir> [weapon]
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'ascent',OUT=process.argv[3]||'/tmp/shots';fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream','.gltf':'model/gltf+json'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:2})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,120)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(6000);
console.log('xPR',await E('xPR()'),'dpr',await E('devicePixelRatio'),'canvas',await E('renderer.domElement.width+"x"+renderer.domElement.height'),'XS',await E('JSON.stringify({res:XS.res,scale:XS.scale,aa:XS.aa})'));
await E(`(()=>{FV.buy=0;player.hp=0;pDie(null,"Classic");})()`);
let ok=false;for(let i=0;i<60&&!ok;i++){await pg.waitForTimeout(1000);ok=await E('!!xspvTarget()');}
console.log('spectating ally',ok);
console.log('specMuzzle',JSON.stringify(await E(`(()=>{const u=xspvTarget();const o=new THREE.Vector3();const m=xbSpecMuzzle(u,o);if(!m)return null;const n=m.clone().project(camera);return {world:[m.x,m.y,m.z].map(v=>+v.toFixed(2)),cam:[camera.position.x,camera.position.y,camera.position.z].map(v=>+v.toFixed(2)),ndc:[+n.x.toFixed(2),+n.y.toFixed(2)]}})()`)));
for(let i=0;i<2;i++){await pg.waitForTimeout(700);await pg.screenshot({path:path.join(OUT,'sp_'+i+'.png')});}
console.log(JSON.stringify(await E('(()=>{const u=xspvTarget();return u?{n:u.name,shots:u.xbLS&&u.xbLS.mz,end:u.xbLS&&u.xbLS.end}:null})()')));
await b.close();srv.close();})();