// First-person skin screenshots.  node work/skin_shot.cjs <outdir> Vandal:prime Phantom:smite ...
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720}})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,100)));await pg.goto(url);await pg.waitForTimeout(3500);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`J.pick='Jett';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
const OUT=process.argv[2]||'/tmp/skins';fs.mkdirSync(OUT,{recursive:true});
for(const spec of process.argv.slice(3)){const [w,id]=spec.split(':');
 await E(`FV.buy=0;drag=true;FV.pri='${w}';FV.sec='${w}';rw='pri';ammo=5;reloading=0;XSK.eq['${w}']='${id}';XSK.owned.add('${id.split('.')[0]}:${w}')`);await pg.keyboard.press('Digit1');
 let ok=false;for(let i=0;i<60&&!ok;i++){await pg.waitForTimeout(200);ok=await E(`!!XV.fp&&XV.fp.w==='${w}'&&XV.fp.skin==='${id}'`);}
 await pg.waitForTimeout(1800);await pg.screenshot({path:path.join(OUT,w+'_'+id+'_0.png')});await pg.waitForTimeout(700);await pg.screenshot({path:path.join(OUT,w+'_'+id+'_1.png')});console.log(spec,ok);}
await b.close();srv.close();})();
