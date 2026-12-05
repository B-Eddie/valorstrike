// For each agent: press C/Q/E in the real game and report which first-person clip plays.  node work/agent_fp_cast_probe.cjs Hush,Clove,...
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const AGS=(process.argv[2]||'Hush,Clove,Waylay').split(',');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream','.gltf':'model/gltf+json'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});
for(const ag of AGS){const pg=await(await b.newContext({viewport:{width:1280,height:720}})).newPage();pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,100)));await pg.goto(url);await pg.waitForTimeout(3500);const E=s=>pg.evaluate(x=>window.__xe(x),s);
 await E(`J.pick='${ag}';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
 await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(5000);
 const out=[];for(const k of ['c','q','e']){await E(`drag=true;FV.buy=0;player.hp=100;J.${k}=2;J.cd.${k}=0;FV.cr=9000`);await pg.keyboard.down('Key'+k.toUpperCase());await pg.waitForTimeout(120);await pg.keyboard.up('Key'+k.toUpperCase());let seen={};for(let i=0;i<14;i++){await pg.waitForTimeout(90);const l=await E('JSON.stringify(XAF.last||null)');if(l&&l!=='null'){const o=JSON.parse(l);seen[o.set+'/'+o.ph+'/'+(o.clip||'').replace(/^FP_/,'').slice(0,34)]=1;}}out.push(k+': '+Object.keys(seen).join('  '));await pg.waitForTimeout(600);}
 console.log('== '+ag,'pick',await E('J.pick'),'mode',await E('mode'),'keys',await E('JSON.stringify({c:J.c,q:J.q,e:J.e,buy:FV.buy,hp:player.hp,a18:!!J.a18})'));out.forEach(o=>console.log('  '+o));await pg.context().close();}
await b.close();srv.close();})();
