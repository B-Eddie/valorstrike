// Which first-person gun clip plays: Outlaw reloads (one / both barrels) and Bucky hip vs ADS fire.  node work/gun_clip_probe.cjs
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
const clip=()=>E(`XV.fp?JSON.stringify([XV.fp.kind,XV.fp.action&&XV.fp.action.getClip().name,+(XV.fp.duration||0).toFixed(2)]):'none'`);
async function trial(w,am,act){await E(`FV.buy=0;drag=true;FV.pri='${w}';rw='pri';ammo=${am};reloading=0`);await pg.waitForTimeout(2500);
 const seen=new Set();const t0=Date.now();
 if(act==='reload')await pg.keyboard.press('KeyR');
 else{if(act==='ads')await pg.mouse.down({button:'right'});await pg.waitForTimeout(500);await pg.mouse.down();await pg.waitForTimeout(80);await pg.mouse.up();}
 while(Date.now()-t0<(act==='reload'?4300:1500)){seen.add(await clip()+(act==='ads'?' ad='+await E('ads'):''));await pg.waitForTimeout(100);}
 if(act==='ads')await pg.mouse.up({button:'right'});
 console.log(w,'ammo',am,act,[...seen].join(' | '));}
// every skin (collection x weapon, all variants): the native rig loads and every authored clip of the skin's own set resolves
const only=process.env.ONLY;const ids=(await E(`(()=>{const o=[];for(const c of XSK.cat.collections){if(c.id==='standard')continue;for(const [w,s] of Object.entries(c.skins)){for(let i=0;i<s.ch.length;i++)o.push([w,i?c.id+'.'+i:c.id]);}}return o;})()`)).filter(([w])=>!only||only.split(',').includes(w));
console.log('skins to check',ids.length);let bad=0;
for(const [w,id] of ids){await E(`FV.buy=0;drag=true;FV.pri='${w}';FV.sec='${w}';rw='pri';ammo=5;reloading=0;XSK.eq['${w}']='${id}';XSK.owned.add('${id.split('.')[0]}:${w}')`);
 await pg.keyboard.press(w==='Knife'?'Digit3':'Digit1');let ok=false;for(let i=0;i<60&&!ok;i++){await pg.waitForTimeout(200);ok=await E(`!!XV.fp&&XV.fp.w==='${w}'&&XV.fp.skin==='${id}'`);}
 const r=ok?await E(`(()=>{const F=XV.fp;const miss=[];for(const e of F.entries){if(!F.ac[e.Name])miss.push(e.Translatable+':arm');if(e.WeaponAnimName&&!F.gc[e.WeaponAnimName])miss.push(e.Translatable+':gun');}return miss.join(',')||'ok';})()`):'rig never loaded';
 console.log(r==='ok'?'ok':'BAD',w.padEnd(9),id.padEnd(22),r==='ok'?'':r);if(r!=='ok')bad++;}
console.log('skins with problems',bad);
await b.close();srv.close();})();
