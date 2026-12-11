const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const ROOT='/Users/eddieb/Coding_Projects/valorstrike',OUT=process.env.HOME+'/valorstrike-wip/polish/ours';
function fp(){const n=path.join(process.env.HOME,'.npm','_npx');for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}
const {chromium}=require(fp());
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`J.pick='Jett';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
await E('window.__gd||(window.__gd=1,(()=>{const h=hurt;hurt=function(t){if(t===player)return;return h.apply(this,arguments);};})());drag=true;FV.buy=0;player.hp=100;bots.forEach(b=>{b.g.position.set(player.x+400,player.y,player.z+400)})');
const by=await pg.evaluate(async()=>{const X=c=>window.__xe(c);let best=0,by=0;for(let i=0;i<16;i++){let d=0;const y=i*Math.PI/8;for(;d<30;d+=0.5)if(X(`blocked(player.x-Math.sin(${y})*${d},player.z-Math.cos(${y})*${d},0.3,player.y)`))break;if(d>best){best=d;by=y;}}X(`player.vx=0;player.vz=0;yaw=${by};pitch=0.05`);return by;});
const OUT2=process.env.HOME+'/valorstrike-wip/polish/cmp';const S=async n=>{await pg.screenshot({path:OUT2+'/'+n+'.png'});console.log('shot',n)};
await E('FV.buy=0;ammo=999;');
const CL={x:560,y:260,width:720,height:460};
for(const w of ['pistol','smg','rifle','shotgun','sniper']){
 await E(`XMZ.cls[wName()]="${w}";`);
 for(let f=0;f<4;f++){await E(`vmFire();XMZ.life=3;VM.fl=3*${1-(f+0.5)/4};`);await pg.waitForTimeout(25);await pg.screenshot({path:OUT2+'/o2_'+w+'_f'+f+'.png',clip:CL});}
}
console.log('flash done');
// tracer side-on
await E(`XMZ.cls[wName()]="rifle";`);
for(const k of [0,1]){
 await E(`(()=>{const e=camera.matrixWorld.elements;const R=new THREE.Vector3(e[0],0,e[2]).normalize(),F=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));const o=camera.position.clone().addScaledVector(R,3).addScaledVector(F,6);o.y-=0.3;bFx(o,R.clone().negate(),undefined,30);BFX.t.forEach(q=>{q.sp=${k?40:40}});window.__tk=1;})()`);
 await pg.waitForTimeout(k?160:60);await pg.screenshot({path:OUT2+'/o2_tracer'+k+'.png'});
}
// shells over time
await E(`XMZ.cls[wName()]="pistol";vmFire();`);
for(const t of [60,100,160]){await pg.waitForTimeout(t===60?60:t===100?40:60);await pg.screenshot({path:OUT2+'/o2_shell_'+t+'.png',clip:CL});}
await E(`XMZ.cls[wName()]="shotgun";vmFire();`);await pg.waitForTimeout(520);await pg.screenshot({path:OUT2+'/o2_pump.png',clip:CL});
console.log('done');
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
