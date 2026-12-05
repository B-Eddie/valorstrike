// Viewmodel response over a jump at the user's size: per-frame root offset (m) / pitch (deg) around takeoff and landing.  node work/jump_feel_probe.cjs
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream','.gltf':'model/gltf+json'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:640}})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,120)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(8000);
const tr=await pg.evaluate(async()=>{const X=c=>window.__xe(c);X('drag=true;FV.buy=0');const rows=[];const key=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c,bubbles:true}));
 await new Promise(r=>setTimeout(r,800));const t0=performance.now();let jumped=false;
 await new Promise(ok=>{(function f(){const t=performance.now()-t0;if(t>400&&!jumped){jumped=true;key('Space',1);setTimeout(()=>key('Space',0),80);}
  const F=X('XV.fp');if(F)rows.push([Math.round(t),+(F.root.position.y-F.origin.y).toFixed(4),+(F.root.rotation.x*57.3).toFixed(2),X('player.air')?1:0,+X('player.vy').toFixed(1)]);if(t<1700)requestAnimationFrame(f);else ok();})();});return rows;});
const ys=tr.map(r=>r[1]),ps=tr.map(r=>r[2]);console.log('frames',tr.length,'y range',Math.min(...ys),Math.max(...ys),'pitch deg',Math.min(...ps),Math.max(...ps));
console.log(tr.filter((r,i)=>i%6===0).map(r=>r.join(':')).join(' '));await b.close();srv.close();})();
