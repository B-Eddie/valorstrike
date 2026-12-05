// Neon in-game probe: node work/neon_probe.cjs [map=ascent]  (headed Chrome). Prints High Gear / slide / wall state per step.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'ascent';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`J.pick='Neon';FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
const out=await pg.evaluate(async()=>{const X=c=>window.__xe(c),sl=ms=>new Promise(r=>setTimeout(r,ms));const L=[];
const key=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c,bubbles:true}));const tap=async(c,ms=80)=>{key(c,1);await sl(ms);key(c,0);};
const st=()=>X("({pick:J.pick,buy:FV.buy,c:J.c,q:J.q,e:J.e,cd:J.cd,gear:J.a18&&J.a18.gear,fuel:J.a18&&J.a18.fuel,slides:J.a18&&J.a18.slides,haste:J.a18&&J.a18.haste,dash:!!J.dash,x:player.x,z:player.z,vx:player.vx,vz:player.vz})");
X('drag=true;FV.buy=0;player.hp=100');L.push(['start',st()]);
const spd=async(n)=>{const a=X('[player.x,player.z]');await sl(n);const b=X('[player.x,player.z]');return Math.hypot(b[0]-a[0],b[1]-a[1])/(n/1000);};
const home=X('[player.x,player.y,player.z]');let best=0,by=0;for(let i=0;i<8;i++){X(`player.x=${home[0]};player.y=${home[1]};player.z=${home[2]};yaw=${i*0.785}`);const a=X('[player.x,player.z]');key('KeyW',1);await sl(1500);key('KeyW',0);const q=X('[player.x,player.z]');const dd=Math.hypot(q[0]-a[0],q[1]-a[1]);if(dd>best){best=dd;by=i*0.785;}await sl(150);}
L.push(['best yaw',by,'dist in 1.5s',best]);const reset=()=>X(`player.x=${home[0]};player.y=${home[1]};player.z=${home[2]};player.vx=0;player.vz=0;yaw=${by}`);reset();await sl(300);
key('KeyW',1);await sl(600);L.push(['run speed m/s',await spd(800)]);key('KeyW',0);await sl(400);reset();
key('KeyW',1);key('ShiftLeft',1);await sl(600);L.push(['shift+W speed',await spd(800)]);key('ShiftLeft',0);key('KeyW',0);await sl(300);
reset();await tap('KeyE');await sl(300);L.push(['after E',st()]);
key('KeyW',1);await sl(900);L.push(['gear run m/s',await spd(800),st()]);
key('KeyW',0);reset();await sl(200);X('J.a18.gear=1;J.a18.slides=1');key('KeyW',1);await sl(300);const s0=X('[player.x,player.z]');await tap('KeyE');L.push(['after E again',st()]);await sl(900);const s1=X('[player.x,player.z]');L.push(['slide dist',Math.hypot(s1[0]-s0[0],s1[1]-s0[1])]);key('KeyW',0);
X('J.a18.gear=0;J.a18.slides=1');await sl(300);
// alt fire route
await tap('KeyE');await sl(300);key('KeyW',1);await sl(300);const cv=X('renderer.domElement');for(const bt of [0,2]){X('J.a18.gear=1;J.a18.slides=1');cv.dispatchEvent(new MouseEvent('mousedown',{button:bt,bubbles:true,cancelable:true}));await sl(80);cv.dispatchEvent(new MouseEvent('mouseup',{button:bt,bubbles:true}));await sl(200);L.push(['mouse '+bt,st()]);}
key('KeyW',0);
// right-click slide + E cancel + overdrive
reset();await sl(300);X('J.a18.gear=1;J.a18.slides=1;J.dash=null');key('KeyW',1);await sl(300);const q0=X('[player.x,player.z]');cv.dispatchEvent(new MouseEvent('mousedown',{button:2,bubbles:true,cancelable:true}));await sl(80);cv.dispatchEvent(new MouseEvent('mouseup',{button:2,bubbles:true}));L.push(['rmb slide',st()]);await sl(900);const q1=X('[player.x,player.z]');L.push(['rmb slide dist',Math.hypot(q1[0]-q0[0],q1[1]-q0[1])]);key('KeyW',0);
X('J.a18.gear=1');await tap('KeyE');L.push(['E cancels gear',X('J.a18.gear')]);
// overdrive vs a bot
X('J.ult=99;J.a18.od=0');reset();const b0=X("(()=>{const b=bots.find(b=>b.alive&&b.g);b.hp=100;const p=b.g.position;player.x=p.x+6;player.z=p.z;player.y=p.y;yaw=Math.atan2(-(p.x-player.x),-(p.z-player.z));pitch=0;return [b.hp,p.x,p.z]})()");
await tap('KeyX');await sl(900);L.push(['od state',X('({od:J.a18.od,gear:J.a18.gear,ammo:J.a18.odAmmo,fuel:J.a18.fuel})')]);
const m0=X("bots.find(b=>b.alive&&b.g)&&0");
cv.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true,cancelable:true}));await sl(500);cv.dispatchEvent(new MouseEvent('mouseup',{button:0,bubbles:true}));
L.push(['od after 0.5s fire',X('({ammo:J.a18.odAmmo,hpBots:bots.filter(b=>b.g).map(b=>(b.alive?"":"X")+Math.round(b.hp)).join(",")})')]);
return L;});

for(const l of out)console.log(JSON.stringify(l));
await pg.screenshot({path:process.env.SHOT||'/private/tmp/claude-501/s/211222683102/scratchpad/neon_c.png'});await b.close();srv.close();})();
