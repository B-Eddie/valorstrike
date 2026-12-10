// Look-pass screenshots for one agent's abilities in real Chrome: node work/ability_look_shot.cjs <Agent> [abilityIndexes] ; OUT env = directory.
// Each scene: key (+ optional equip/fire click, ALT, charge setup) then N frames at given ms after the cast, tiled into <OUT>/<Agent>_<name>.png.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const AG=process.argv[2]||'Jett',ONLY=process.argv[3]?process.argv[3].split(',').map(Number):null,OUT=process.env.OUT||'/Users/eddieb/valorstrike-wip/ref/duel/ours';fs.mkdirSync(OUT,{recursive:true});
const MAP=process.env.MAP||'ascent';
// [name, setupJS, key, fire(0 none,1 click,2 alt click), frames ms after cast]
const S={
 Jett:[['Updraft','J.q=1;J.cd.q=0','KeyQ',0,[100,300,600]],['Tailwind','J.e=1;J.cd.e=0','KeyE',0,[1200,1500,1800],'tw'],['BladeStorm','J.ult=K().u','KeyX',1,[300,600,900],'bs'],['Cloudburst','J.c=2;J.cd.c=0','KeyC',1,[400,900,1600]]],
 Phoenix:[['Curveball','J.e=1;J.cd.e=0','KeyE',1,[300,700,1200]],['HotHands','J.q=1;J.cd.q=0','KeyQ',1,[600,1500,2500]],['Blaze','J.c=1;J.cd.c=0','KeyC',1,[400,900,2500]]],
 Reyna:[['Leer','J.c=2;J.cd.c=0','KeyC',1,[500,1000,1800]],['Devour','player.hp=45;bots[0].g.position.set(player.x-Math.sin(yaw)*4,player.y,player.z-Math.cos(yaw)*4);rySoul(bots[0]);J.q=2;J.cd.q=0','KeyQ',0,[150,500,1000,1800]],['Dismiss','bots[0].g.position.set(player.x-Math.sin(yaw)*4,player.y,player.z-Math.cos(yaw)*4);rySoul(bots[0]);J.e=2;J.cd.e=0','KeyE',0,[150,500,1000,1800]]],
 Raze:[['BlastPack','J.q=2;J.cd.q=0','KeyQ',1,[300,1000,1800],'pack'],['BoomBot','J.c=1;J.cd.c=0','KeyC',1,[500,1500,3000]],['PaintShells','J.e=1;J.cd.e=0','KeyE',1,[500,1500,2600]],['Showstopper','J.ult=K().u','KeyX',1,[800,1300,1900]]],
 Yoru:[['Fakeout','J.c=1;J.cd.c=0','KeyC',1,[500,1500,3000]],['Gatecrash','J.e=1;J.cd.e=0','KeyE',1,[500,1500,2200]],['Drift','J.ult=K().u','KeyX',0,[500,1500,3000]]],
 Neon:[['Overdrive','J.ult=K().u','KeyX',1,[1200,1600,2200]],['FastLane','J.c=1;J.cd.c=0','KeyC',1,[600,1200,2000]],['RelayBolt','J.q=1;J.cd.q=0','KeyQ',0,[250,700,1200,1500,2200]],['FastLaneAir','J.c=1;J.cd.c=0;window.__h0=player.y+3;clearInterval(window.__hv);window.__hv=setInterval(()=>{player.y=window.__h0;player.vy=0},8)','KeyC',1,[500,1000,1800]]],
 Iso:[['Undercut','J.q=1;J.cd.q=0','KeyQ',1,[300,700,1300]],['Contingency','J.c=1;J.cd.c=0','KeyC',1,[600,1500,3000]],['KillContract','J.ult=K().u','KeyX',1,[300,1200,2500]]],
 Tejo:[['SpecialDelivery','J.q=1;J.cd.q=0;pitch=-0.35','KeyQ',1,[400,800,1150,1400,1900]],['Armageddon','J.ult=K().u','KeyX',1,[500,1500,3000]]],
 Sova:[['ShockBolt','J.q=2;J.cd.q=0','KeyQ',1,[300,800,1400]],['ReconBolt','J.e=1;J.cd.e=0','KeyE',1,[400,1000,2200]],['OwlDrone','J.c=1;J.cd.c=0','KeyC',1,[500,1200,2000]]],
 Skye:[['Regrowth','player.hp=40;J.c=1;J.cd.c=0','KeyC',0,[400,1000,2000]],['Trailblazer','J.q=1;J.cd.q=0','KeyQ',1,[400,1000,1800]],['GuidingLight','J.e=2;J.cd.e=0','KeyE',1,[400,900,1500]]],
 Fade:[['Prowler','J.c=2;J.cd.c=0','KeyC',1,[400,1000,2000]],['Seize','J.q=1;J.cd.q=0','KeyQ',1,[400,1000,1800]],['Haunt','J.e=1;J.cd.e=0','KeyE',1,[400,1000,2000]]],
 Gekko:[['MoshPit','J.c=1;J.cd.c=0','KeyC',1,[400,1200,2200]],['Wingman','J.q=1;J.cd.q=0','KeyQ',1,[400,1200,2200]],['Dizzy','J.e=1;J.cd.e=0','KeyE',1,[400,1000,1800]]],
 Waylay:[['Saturate','J.c=1;J.cd.c=0','KeyC',1,[500,1200,2000]],['Refract','J.e=1;J.cd.e=0','KeyE',0,[300,1500,2500]]],
};
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`J.pick='${AG}';FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
await E('window.__gd||(window.__gd=1,(()=>{const h=hurt;hurt=function(t){if(t===player)return;return h.apply(this,arguments);};})());drag=true;FV.buy=0;player.hp=100;bots.forEach(b=>{b.g.position.set(player.x+400,player.y,player.z+400)})');
const by=await pg.evaluate(async()=>{const X=c=>window.__xe(c),sl=ms=>new Promise(r=>setTimeout(r,ms));const h=X('[player.x,player.y,player.z]');let best=0,by=0;for(let i=0;i<16;i++){let d=0;const y=i*Math.PI/8;for(;d<30;d+=0.5)if(X(`blocked(player.x-Math.sin(${y})*${d},player.z-Math.cos(${y})*${d},0.3,player.y)`))break;if(d>best){best=d;by=y;}}X(`player.vx=0;player.vz=0;yaw=${by};pitch=0.05`);return by;});
const home=await E('[player.x,player.y,player.z]');
S[AG].forEach(async()=>{});
for(let i=0;i<S[AG].length;i++){if(ONLY&&!ONLY.includes(i))continue;const [name,setup,key,fire,frames,tag]=S[AG][i];
 await E(`player.x=${home[0]};player.y=${home[1]};player.z=${home[2]};player.vx=0;player.vz=0;yaw=${by};pitch=0.05;J.dash=null;${setup}`);await pg.waitForTimeout(600);
 if(AG==='Iso'||AG==='Neon'&&name==='FastLane'||AG==='Waylay'&&name==='Saturate'||AG==='Yoru'&&name==='Fakeout'||AG==='Waylay'&&name==='Refract'){}
 if(name==='Undercut'||name==='KillContract'){await E(`bots.slice(0,2).forEach((b,i)=>{b.g.position.set(player.x-Math.sin(yaw)*(9+i*3),player.y,player.z-Math.cos(yaw)*(9+i*3))})`);}
 await pg.keyboard.down(key);await pg.waitForTimeout(80);await pg.keyboard.up(key);
 if(fire){await pg.waitForTimeout(1300);}
 const t0=Date.now();if(fire){await pg.mouse.down({button:fire===2?'right':'left'});await pg.waitForTimeout(60);await pg.mouse.up({button:fire===2?'right':'left'});}
 const files=[];for(let k=0;k<frames.length;k++){const wait=frames[k]-(Date.now()-t0);if(wait>0)await pg.waitForTimeout(wait);const f=`${OUT}/_${AG}_${name}_${k}.png`;await pg.screenshot({path:f});files.push(f);}
 cp.execSync(`ffmpeg -y -v error ${files.map(f=>'-i '+f).join(' ')} -filter_complex "${files.map((f,k)=>`[${k}:v]scale=640:-1[s${k}]`).join(';')};${files.map((f,k)=>`[s${k}]`).join('')}hstack=inputs=${files.length}" ${OUT}/${AG}_${name}.png`);files.forEach(f=>fs.unlinkSync(f));
 await E('J.a18fx=(J.a18fx||[]);true').catch(()=>{});await pg.waitForTimeout(500);console.log('shot',name);}
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
