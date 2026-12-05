// Neon in-game probe: node work/neon_probe.cjs [map=ascent]  (headed Chrome). Prints High Gear / slide / wall state per step.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'ascent';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',(e.stack||e.message).slice(0,500)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`J.pick='${process.env.AG||'Neon'}';FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
const out=await pg.evaluate(async()=>{const X=c=>window.__xe(c),sl=ms=>new Promise(r=>setTimeout(r,ms));const L=[];const key=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c,bubbles:true}));const tap=async(c)=>{key(c,1);await sl(80);key(c,0);await sl(250);};
X('drag=true;FV.buy=0;player.hp=100');const ag=X('J.pick');
if(ag==='Killjoy'){X('J.e=0;J.tur={m:new THREE.Object3D(),p:new THREE.Vector3(),hp:100}');await sl(400);L.push(['turret placed',X('!!J.tur'),'e',X('J.e')]);await tap('KeyE');L.push(['after E (recall)',X('!!J.tur'),'e',X('J.e'),X('JSON.stringify(XRCL.k)')]);await sl(1000);
 X('J.q=0;J.ab={m:new THREE.Object3D(),p:new THREE.Vector3()}');await tap('KeyQ');L.push(['recalled',X('!!J.ab'),X('JSON.stringify(XRCL.k)')]);X('XRCL.k.q=0.2');await sl(700);L.push(['q restored',X('J.q')]);}
if(ag==='Jett'){X('J.c=2;J.q=2;J.e=1;J.ult=99;J.cd.c=0;J.cd.q=0;J.cd.e=0;J.cd.x=0');for(const c of ['KeyC','KeyQ','KeyE','KeyX']){await tap(c);await sl(800);}await sl(1500);L.push(['done']);}
if(ag==='Gekko'){X('FV.atk=false;J.q=1;J.cd.q=0;bots.forEach(b=>{b.g.position.x+=400});FV.sp={st:"plant",site:"A",t:40,pt:0,dt:0,beep:0,x:player.x+8,z:player.z,du:null}');await tap('KeyQ');await sl(300);await tap('KeyQ');await sl(600);L.push(['sp after cast',X('JSON.stringify({st:FV.sp.st,wd:!!FV.sp.wd,dt:FV.sp.dt,q:J.q})')]);await sl(2500);L.push(['2.5s later',X('JSON.stringify({st:FV.sp.st,wd:!!FV.sp.wd,dt:+FV.sp.dt.toFixed(2)})')]);}
if(ag==='Hush'){X('J.c=1;J.q=1;J.e=1;J.ult=99;J.cd.x=0;J.cd.q=0;J.cd.e=0');X("(()=>{const b=bots.find(b=>b.alive&&b.g);const p=b.g.position;player.x=p.x+6;player.z=p.z;player.y=p.y;yaw=Math.atan2(-(p.x-player.x),-(p.z-player.z));pitch=0;window.__b=b;window.__y0=p.y;b.blind=0})()");
 X('J.abAlt=true;a18Key("KeyQ");J.abAlt=false');await sl(300);L.push(['prepared q',X('!!J.a18.hov'),'q',X('J.q')]);
 X('a18Key("KeyQ")');await sl(1500);L.push(['released',X('!!J.a18.hov'),'bot blind',X('__b.blind')]);
 X('J.abAlt=true;a18Key("KeyE");J.abAlt=false');await sl(200);X('a18Key("KeyE")');await sl(1800);L.push(['displacement released',X('!!J.a18.hov')]);
 X("(()=>{const p=__b.g.position;player.x=p.x+6;player.z=p.z;player.y=p.y;yaw=Math.atan2(-(p.x-player.x),-(p.z-player.z));pitch=0})()");
 X('player.hp=100');L.push(['dbg',X('JSON.stringify({ult:J.ult,u:K().u,cd:J.cd,supp:J.a18.supp,hp:player.hp})')]);L.push(['key x ret',X('a18Key("KeyX")'),'suspOn',X('J.a18.suspOn'),'fx',X('J.a18fx.map(e=>e.kind).join()')]);await sl(2600);L.push(['susp ended',X('J.a18.suspOn'),'bot raised',+(X('__b.g.position.y-__y0')).toFixed(2)]);}
if(ag==='Chamber'){X('J.c=0;BC.tm.push({m:new THREE.Object3D(),p:new THREE.Vector3()})');L.push(['trademark',X('BC.tm.length'),X('J.c')]);await tap('KeyC');L.push(['recalled',X('BC.tm.length'),X('JSON.stringify(XRCL.k)')]);}
if(ag==='Cypher'){X('J.c=2');await tap('KeyC');L.push(['wire',X('BC.cw.length'),X('J.c')]);await tap('KeyC');L.push(['wire2',X('BC.cw.length'),X('J.c')]);X('J.c=0');await tap('KeyC');L.push(['pickup',X('BC.cw.length'),X('J.c')]);}
return L;});
for(const l of out)console.log(JSON.stringify(l));
await pg.screenshot({path:process.env.SHOT||'/private/tmp/claude-501/s/211222683102/scratchpad/neon_c.png'});await b.close();srv.close();})();
