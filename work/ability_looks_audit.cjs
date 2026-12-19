// Ability looks audit: cast every ability (C/Q/E/X) of every agent in real headless Chromium (SwiftShader WebGL),
// capture the WebGL canvas at several points after the cast, keep the peak (most changed from the neutral view)
// frame as a small JPG, and build one 2x2 contact sheet per agent. Output: work/validation/ability-looks/.
//   node work/ability_looks_audit.cjs [Agent,Agent]   env: OUT, RAW, KEYS, NOSHEET, INDEX, VW, VH
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const ROOT=path.join(__dirname,'..');
const sharp=require(fs.existsSync('/tmp/pw/node_modules/sharp')?('/tmp/pw/node_modules/sharp'):'sharp');
const {chromium}=require(fs.existsSync('/tmp/pw/node_modules/playwright')?('/tmp/pw/node_modules/playwright'):'playwright');
const OUT=path.resolve(process.env.OUT||path.join(ROOT,'work/validation/ability-looks'));
const RAW=process.env.RAW||'/tmp/looks_raw';
const INDEX=process.env.INDEX||path.join(ROOT,'index.html');
const KEYS=process.env.KEYS?process.env.KEYS.split(','):['c','q','e','x'];
const MAP=process.env.MAP||'ascent';
const VW=+(process.env.VW||480),VH=+(process.env.VH||270);
const ALL=['Jett','Phoenix','Sova','Sage','Reyna','Omen','Killjoy','Raze','Skye','Breach','Cypher','Chamber','Brimstone','Gekko','Yoru','Astra','Clove','Harbor','Miks','Viper','Hush','Iso','Neon','Waylay','Fade','KAYO','Tejo','Deadlock','Veto','Vyse'];
const AGENTS=process.argv[2]?process.argv[2].split(','):(process.env.AGENTS?process.env.AGENTS.split(','):ALL);
fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync(RAW,{recursive:true});
const NAMES={
 Jett:{c:'Cloudburst',q:'Updraft',e:'Tailwind',x:'Blade Storm'},Phoenix:{c:'Blaze',q:'Hot Hands',e:'Curveball',x:'Run It Back'},
 Sova:{c:'Owl Drone',q:'Shock Bolt',e:'Recon Bolt',x:"Hunter's Fury"},Sage:{c:'Barrier Orb',q:'Slow Orb',e:'Healing Orb',x:'Resurrection'},
 Reyna:{c:'Leer',q:'Devour',e:'Dismiss',x:'Empress'},Omen:{c:'Shrouded Step',q:'Paranoia',e:'Dark Cover',x:'From the Shadows'},
 Killjoy:{c:'Nanoswarm',q:'Alarmbot',e:'Turret',x:'Lockdown'},Raze:{c:'Boom Bot',q:'Blast Pack',e:'Paint Shells',x:'Showstopper'},
 Skye:{c:'Regrowth',q:'Trailblazer',e:'Guiding Light',x:'Seekers'},Breach:{c:'Aftershock',q:'Flashpoint',e:'Fault Line',x:'Rolling Thunder'},
 Cypher:{c:'Trapwire',q:'Cyber Cage',e:'Spycam',x:'Neural Theft'},Chamber:{c:'Trademark',q:'Headhunter',e:'Rendezvous',x:'Tour De Force'},
 Brimstone:{c:'Stim Beacon',q:'Incendiary',e:'Sky Smoke',x:'Orbital Strike'},Gekko:{c:'Mosh Pit',q:'Wingman',e:'Dizzy',x:'Thrash'},
 Yoru:{c:'Fakeout',q:'Blindside',e:'Gatecrash',x:'Dimensional Drift'},Astra:{c:'Gravity Well',q:'Nova Pulse',e:'Nebula',x:'Cosmic Divide'},
 Clove:{c:'Pick-me-up',q:'Meddle',e:'Ruse',x:'Not Dead Yet'},Harbor:{c:'Storm Surge',q:'High Tide',e:'Cove',x:'Reckoning'},
 Miks:{c:'M-pulse',q:'Harmonize',e:'Waveform',x:'Bassquake'},Viper:{c:'Snake Bite',q:'Poison Cloud',e:'Toxic Screen',x:"Viper's Pit"},
 Hush:{c:'Flow',q:'Flashbulb',e:'Displacement',x:'Suspension'},Iso:{c:'Contingency',q:'Undercut',e:'Double Tap',x:'Kill Contract'},
 Neon:{c:'Fast Lane',q:'Relay Bolt',e:'High Gear',x:'Overdrive'},Waylay:{c:'Saturate',q:'Lightspeed',e:'Refract',x:'Convergent Paths'},
 Fade:{c:'Prowler',q:'Seize',e:'Haunt',x:'Nightfall'},'KAY/O':{c:'FRAG/ment',q:'FLASH/drive',e:'ZERO/point',x:'NULL/cmd'},
 Tejo:{c:'Stealth Drone',q:'Special Delivery',e:'Guided Salvo',x:'Armageddon'},Deadlock:{c:'GravNet',q:'Sonic Sensor',e:'Barrier Mesh',x:'Annihilation'},
 Veto:{c:'Crosscut',q:'Chokehold',e:'Interceptor',x:'Evolution'},Vyse:{c:'Razorvine',q:'Shear',e:'Arc Rose',x:'Steel Garden'},
};
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml'};
async function thumbDiff(a,b){
 const [pa,pb]=await Promise.all([sharp(a).resize(120,68,{fit:'fill'}).removeAlpha().raw().toBuffer(),sharp(b).resize(120,68,{fit:'fill'}).removeAlpha().raw().toBuffer()]);
 let s=0,max=0,n=pa.length;for(let i=0;i<n;i++){const d=Math.abs(pa[i]-pb[i]);s+=d;if(d>max)max=d;}return {mean:+(s/n).toFixed(2),max};
}
async function meanColor(buf){const {data,info}=await sharp(buf).resize(64,36,{fit:'fill'}).removeAlpha().raw().toBuffer({resolveWithObject:true});let r=0,g=0,b=0,n=info.width*info.height;for(let i=0;i<n;i++){r+=data[i*3];g+=data[i*3+1];b+=data[i*3+2];}return [Math.round(r/n),Math.round(g/n),Math.round(b/n)];}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
async function makeSheet(ag,cells,file){
 const W=480,H=270,LB=24,CW=W,CH=H+LB,cols=2,rows=Math.ceil(cells.length/cols),SW=cols*CW,SH=rows*CH;
 const comps=[];
 for(let i=0;i<cells.length;i++){const c=cells[i],x=(i%cols)*CW,y=Math.floor(i/cols)*CH;
  if(c.buf){const img=await sharp(c.buf).resize(W,H,{fit:'cover'}).jpeg({quality:78}).toBuffer();comps.push({input:img,left:x,top:y+LB});}
  else comps.push({input:Buffer.from(`<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="#20242e"/><text x="24" y="140" fill="#9aa4b8" font-family="sans-serif" font-size="20">NO FRAME</text></svg>`),left:x,top:y+LB});
  const label=`${ag}  ${c.slot.toUpperCase()}  ${c.name}${c.ms?'  @'+c.ms+'ms':''}`;
  comps.push({input:Buffer.from(`<svg width="${CW}" height="${LB}"><rect width="100%" height="100%" fill="#11141b"/><text x="8" y="17" fill="#f2f4f8" font-family="sans-serif" font-weight="bold" font-size="15">${esc(label)}</text></svg>`),left:x,top:y});
 }
 await sharp({create:{width:SW,height:SH,channels:3,background:'#11141b'}}).composite(comps).jpeg({quality:78}).toFile(file);
}
async function main(){
 const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
  if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(INDEX,'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={').replace("var VS_ASSET_BASE='https://valorstrike-assets.itsmybirthdayim7.workers.dev/';","var VS_ASSET_BASE='';"));}
  const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}
  r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+srv.address().port+'/index.html';
 const allMetrics=fs.existsSync(path.join(RAW,'metrics_all.json'))?JSON.parse(fs.readFileSync(path.join(RAW,'metrics_all.json'),'utf8')):{};
 for(const ag of AGENTS){
  const agT0=Date.now();
  const b=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist','--mute-audio']});
  const cx=await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:1});
  await cx.addInitScript(()=>{try{localStorage.setItem('vs.gq','low');localStorage.setItem('vs.gqb','low');}catch(e){}});
  const pg=await cx.newPage();
  pg.on('crash',()=>console.log('PAGE CRASH',ag));pg.on('pageerror',e=>console.log('ERR',ag,e.message.slice(0,160)));
  try{
   await pg.goto(url);await pg.waitForTimeout(1200);
   const E=s=>pg.evaluate(x=>window.__xe(x),s);
   const pick=ag==='KAY/O'?'KAY/O':ag;
   await E(`J.pick='${pick}';FV.pick='${MAP}';window.xvAgentsReady=()=>Promise.resolve();xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
   await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:+(process.env.LOAD_TMO||180000)});
   await pg.waitForTimeout(1000);
   await E('window.__gd||(window.__gd=1,(()=>{const h=hurt;hurt=function(t){if(t===player)return;return h.apply(this,arguments);};})());drag=true;FV.buy=0;player.hp=100;bots.forEach(b=>{b.hp=1e9;b.alive=true;b.g.position.set(player.x+400,player.y,player.z+400)});allies.forEach((a,i)=>{a.alive=false;a.hp=0;if(a.g){a.g.visible=false;a.g.position.set(player.x+600+i*10,player.y,player.z+600)}});try{rzxReset()}catch(e){};true');
   const by=await pg.evaluate(()=>{const X=c=>window.__xe(c);let best=0,by=0;for(let i=0;i<16;i++){let d=0;const y=i*Math.PI/8;for(;d<30;d+=0.5)if(X(`blocked(player.x-Math.sin(${y})*${d},player.z-Math.cos(${y})*${d},0.3,player.y)`))break;if(d>best){best=d;by=y;}}X(`player.vx=0;player.vz=0;yaw=${by};pitch=0.05`);return by;});
   const home=await E('[player.x,player.y,player.z]');
   // Canvas capture hook: the game loop keeps ticking (XRT.max = step caps slow frames), but WebGL renders only on the
   // frames we ask for (SwiftShader rendering is the slow part). __sN counts real captures. This lets the cast play at
   // near real time between captures, so short flashes are sampled at the right game time instead of by luck.
   await E('window.__sN=0;window.__draw=false;window.__shot=null;(function(){const r=renderer.render.bind(renderer);renderer.render=function(){if(!window.__draw)return;window.__draw=false;const out=r.apply(this,arguments);try{window.__shot=renderer.domElement.toDataURL("image/jpeg",0.8);}catch(e){window.__err=String(e);}window.__sN++;return out;};})();if(typeof XRT!=="undefined"){XRT.max=XRT.step;}true');
   let pauseAcc=0;
   const grab=async()=>{const n0=await pg.evaluate(()=>{window.__draw=true;return window.__sN;});const ts=Date.now();await pg.waitForFunction(n=>window.__sN>n,n0,{timeout:90000});const d=await pg.evaluate(()=>window.__shot||'');pauseAcc+=Date.now()-ts;if(!d)throw Error('no canvas frame '+await pg.evaluate(()=>window.__err||'?'));return Buffer.from(d.split(',')[1],'base64');};
   const resetView=`player.x=${home[0]};player.y=${home[1]};player.z=${home[2]};player.vx=0;player.vz=0;yaw=${by};pitch=0.05;J.dash=null;player.hp=100;J.dr=null;J.ftp=false;J.fts=null;try{rgEnd()}catch(e){};try{XCA.on=false;XCA.t=0}catch(e){};try{a18FxClear()}catch(e){};try{dlxReset()}catch(e){};try{rzxReset()}catch(e){};try{dfxReset()}catch(e){};try{J.eq=null}catch(e){};try{xCancelAll&&xCancelAll()}catch(e){};`;
   const metrics={agent:ag,view:`ascent ${VW}x${VH} WebGL canvas, low preset, eye height, yaw to open space, pitch 0.05`,loadMs:Date.now()-agT0,abilities:{}};allMetrics[ag]=metrics;
   // neutral baseline once per agent (same camera for every ability)
   await E(resetView+'true');await pg.waitForTimeout(400);
   pauseAcc=0;const baseBuf=await grab();pauseAcc=0;fs.writeFileSync(`${RAW}/${ag.replace("/","")}_base.jpg`,baseBuf);
   const cells=[];
   for(const k of KEYS){
    const slot=k.toUpperCase(),name=NAMES[ag][k],abT0=Date.now();
    const phys=(ag==='Deadlock'&&k==='c')?'e':(ag==='Deadlock'&&k==='e')?'c':k;
    let trigger=null;
    if(ag==='Astra'&&k==='x')trigger=`(()=>{const px=player.x-Math.sin(yaw)*12,pz=player.z-Math.cos(yaw)*12,cx=Math.cos(yaw),sx=Math.sin(yaw);J.a18.stars=5;J.a18.starList=[];a18TacLocal('x',[px-sx*14,pz+cx*14,px+sx*14,pz-cx*14]);})()`;
    else if(ag==='Clove'&&k==='e')trigger=`(()=>{const px=player.x-Math.sin(yaw)*12,pz=player.z-Math.cos(yaw)*12,cx=Math.cos(yaw),sx=Math.sin(yaw);J.e=2;J.cd.e=0;a18TacLocal('e',[px-sx*5,pz+cx*5,px+sx*5,pz-cx*5]);})()`;
    else if(ag==='Clove'&&k==='x')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*2.2,pz=player.z+fz*2.2,gy=b13Ground(px,pz,player.y||0);J.ult=K().u;cvxNotDeadYet({x:px,y:gy,z:pz},5);})()`;
    else if(ag==='Brimstone'&&k==='e')trigger=`(()=>{const px=player.x-Math.sin(yaw)*10,pz=player.z-Math.cos(yaw)*10;J.e=2;J.cd.e=0;a18TacLocal('e',[px,pz]);})()`;
    else if(ag==='Breach'&&k==='c')trigger=`(()=>{const px=player.x-Math.sin(yaw)*10,pz=player.z-Math.cos(yaw)*10;const gy=(typeof b12GroundH==='function'?b12GroundH(px,pz,player.y||0):(player.y||0));b12Aftershock(px,gy,pz,yaw);})()`;
    else if(ag==='Breach'&&k==='q')trigger=`(()=>{const px=player.x-Math.sin(yaw)*10,pz=player.z-Math.cos(yaw)*10;b12Flashpoint({x:px,y:(player.y||0)+1.6,z:pz},{fly:0.4});})()`;
    else if(ag==='Hush'&&k==='x')trigger=`(()=>{try{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),ex=player.x+fx*14,ez=player.z+fz*14,ey=(player.y||0)+1.6;J.ult=K().u;const h=b12HushSuspension({x:player.x+fx*2,y:ey,z:player.z+fz*2},{x:fx,y:0,z:fz},{speed:0,travelT:0.3});if(h&&h.burst)h.burst({x:ex,y:ey,z:ez});}catch(e){window.__b12err=String(e);}})()`;
    else if(ag==='Breach'&&k==='x')trigger=`(()=>{const go=()=>{try{b12ThunderWave({x:player.x,z:player.z},yaw);for(let i=0;i<8;i++){const d=8+4*i+2,x=player.x-Math.sin(yaw)*d,z=player.z-Math.cos(yaw)*d;b12ThunderBlast(x,b12GroundH(x,z,player.y||0),z,yaw,18,4,i);}}catch(e){}};go();if(!window.__bxI)window.__bxI=setInterval(go,1300);})()`;
    else if(ag==='Tejo'&&k==='e')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*9,pz=player.z+fz*9;J.e=1;J.cd.e=0;a18Salvo(new THREE.Vector3(px,0,pz));})()`;
    else if(ag==='Tejo'&&k==='x')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*3.5,pz=player.z+fz*3.5;J.ult=K().u;tjxArmageddonStart({x:px,y:b13Ground(px,pz,player.y||0),z:pz},{x:fx,y:0,z:fz});})()`;
    else if(ag==='Iso'&&k==='x')trigger=`(()=>{const px=player.x-Math.sin(yaw)*9,pz=player.z-Math.cos(yaw)*9;try{isoxKCCast({x:px,y:player.y||0,z:pz});}catch(e){}})()`;
    else if(ag==='Omen'&&k==='c')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),ax=player.x+fx*7,az=player.z+fz*7,bx=player.x+fx*11,bz=player.z+fz*11;omxStepVanish({x:ax,y:b13Ground(ax,az,player.y||0),z:az});omxStepArrive({x:bx,y:b13Ground(bx,bz,player.y||0),z:bz});})()`;
    else if(ag==='Omen'&&k==='q')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw);omxParanoiaBolt({x:player.x+fx*2,y:(player.y||0)+1.45,z:player.z+fz*2},{x:fx,y:0,z:fz},0);})()`;
    else if(ag==='Omen'&&k==='e')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*13,pz=player.z+fz*13;omxCoverDome({x:px,y:b13Ground(px,pz,player.y||0),z:pz},4.1,15);})()`;
    else if(ag==='Omen'&&k==='x')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*8.2,pz=player.z+fz*8.2;omxShadowsTP({x:px,y:b13Ground(px,pz,player.y||0),z:pz},{caster:false,seconds:2.2});})()`;
    else if(ag==='Reyna'&&k==='c')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),ey=(player.y||0)+1.5;reyLeerCast({x:player.x+fx*1,y:ey,z:player.z+fz*1},{x:player.x+fx*9,y:ey,z:player.z+fz*9},0.4,0.4,XLEER);})()`;
    else if(ag==='Reyna'&&k==='q')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*2.8,pz=player.z+fz*2.8,ey=(player.y||0)+1.35;reyDevour(new THREE.Vector3(px,ey,pz),{get position(){return new THREE.Vector3(player.x+fx*0.55,(player.y||0)+1.15,player.z+fz*0.55);}},3);})()`;
    else if(ag==='Reyna'&&k==='e')trigger=`(()=>{reyVeil("Dis",1.5);})()`;
    else if(ag==='Reyna'&&k==='x')trigger=`(()=>{reyVeil("Emp",4);reyEmpressCast({x:player.x,y:player.y||0,z:player.z});})()`;
    else if(ag==='Cypher'&&k==='c')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),px=player.x+fx*7.2,pz=player.z+fz*7.2,gy=b13Ground(px,pz,player.y||0)+1.3;cyxTrapwire({x:px-rx*2.8,y:gy,z:pz-rz*2.8},{x:px+rx*2.8,y:gy,z:pz+rz*2.8});})()`;
    else if(ag==='Cypher'&&k==='q')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*9.5,pz=player.z+fz*9.5;cyxCage({x:px,y:b13Ground(px,pz,player.y||0)+0.02,z:pz},3.0,2.5,7.25);})()`;
    else if(ag==='Cypher'&&k==='e')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*3.8,pz=player.z+fz*3.8;cyxCamPlace({x:px,y:b13Ground(px,pz,player.y||0)+1.25,z:pz},yaw);})()`;
    else if(ag==='Cypher'&&k==='x')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*7.5,pz=player.z+fz*7.5,gy=b13Ground(px,pz,player.y||0);cyxTheftCast({x:px,y:gy,z:pz});cyxTheftReveal({x:px,y:gy,z:pz},{position:new THREE.Vector3(px,gy,pz)},2.2);})()`;
    else if(ag==='Chamber'&&k==='c')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*3.8,pz=player.z+fz*3.8;chxTrademarkPlace({x:px,y:b13Ground(px,pz,player.y||0),z:pz});})()`;
    else if(ag==='Chamber'&&k==='e')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*3.8,pz=player.z+fz*3.8;chxAnchorPlace({x:px,y:b13Ground(px,pz,player.y||0),z:pz});})()`;
    else if(ag==='Raze'&&k==='c')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*5.2,pz=player.z+fz*5.2,gy=b13Ground(px,pz,player.y||0);const h=rzxBoomBot();const g=h&&h.fx&&h.fx.objs&&h.fx.objs[0];if(g){g.position.set(px,gy+0.02,pz);g.rotation.y=yaw;}})()`;
    else if(ag==='Raze'&&k==='q')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*3.8,pz=player.z+fz*3.8;rzxBlastPack({x:px,y:b13Ground(px,pz,player.y||0)+0.08,z:pz});})()`;
    else if(ag==='Raze'&&k==='e')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*7.5,pz=player.z+fz*7.5;rzxPaintBlast({x:px,y:b13Ground(px,pz,player.y||0),z:pz},false);})()`;
    else if(ag==='Raze'&&k==='x')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*8.5,pz=player.z+fz*8.5;rzxShowBlast({x:px,y:b13Ground(px,pz,player.y||0),z:pz},6);})()`;
    else if(ag==='Phoenix'&&k==='e')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),ey=(player.y||0)+1.45;phxCurveFlight({position:new THREE.Vector3(player.x+fx*2.2,ey-0.1,player.z+fz*2.2)});setTimeout(()=>{phxCurvePop({x:player.x+fx*5.5,y:ey,z:player.z+fz*5.5});},350);})()`;
    else if(ag==='Jett'&&k==='c')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*7.5,pz=player.z+fz*7.5;xCbCloud(px,b13Ground(px,pz,player.y||0)+3.35*0.86,pz,2.5);})()`;
    else if(ag==='Neon'&&k==='c')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*1.2,pz=player.z+fz*1.2;neoxFastLane({x:px,y:b13Ground(px,pz,player.y||0),z:pz},yaw,5);})()`;
    else if(ag==='Neon'&&k==='q')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),ex=player.x+fx*8.5,ez=player.z+fz*8.5,gy=b13Ground(ex,ez,player.y||0),o={x:player.x+fx*0.8,y:(player.y||0)+1.4,z:player.z+fz*0.8},p={x:ex,y:gy+0.05,z:ez};neoxRelayBolt(o,p,{radius:4.6,wind:0.35,hits:[{p:p,g:{x:ex,y:gy,z:ez},t:0.3}]});})()`;
    else if(ag==='Neon'&&k==='e')trigger=`(()=>{const h=neoxHighGear(()=>({x:player.x,y:player.y,z:player.z}),{fp:true});J.__b14ne=h;})()`;
    else if(ag==='Neon'&&k==='x')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),ey=(player.y||0)+1.5;neoxOverdrive({x:player.x,y:player.y||0,z:player.z},12);setTimeout(()=>{neoxOverdriveBeam({x:player.x+fx*0.6,y:ey-0.15,z:player.z+fz*0.6},{x:fx,y:-0.02,z:fz},10,false);},420);})()`;
    else if(ag==='Waylay'&&k==='c')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),gy=(player.y||0),px=player.x+fx*6.5,pz=player.z+fz*6.5,o={x:player.x+fx*1.0,y:gy+1.35,z:player.z+fz*1.0},p={x:px,y:b13Ground(px,pz,gy)+0.15,z:pz};wayxSaturate(o,p,{radius:5.5,flyT:0.28});})()`;
    else if(ag==='Waylay'&&k==='q')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw);wayxLightspeed({x:player.x+fx*1.2,y:(player.y||0)+0.9,z:player.z+fz*1.2},{x:fx,y:0,z:fz},{len:9});})()`;
    else if(ag==='Waylay'&&k==='e')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*4.5,pz=player.z+fz*4.5;wayxRefractBeacon({x:px,y:b13Ground(px,pz,player.y||0),z:pz});})()`;
    else if(ag==='Waylay'&&k==='x')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*3.0,pz=player.z+fz*3.0;wayxConvergentPaths({x:px,y:b13Ground(px,pz,player.y||0),z:pz},yaw,{len:26,w:11,wind:0.9,life:3});})()`;
    else if(ag==='Deadlock'&&k==='q')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*4.8,pz=player.z+fz*4.8,gy=b13Ground(px,pz,player.y||0);dlxSonicSensor({x:px,y:gy,z:pz},30);dlxSensorBlast({x:px,y:gy,z:pz});})()`;
    else if(ag==='Tejo'&&k==='c')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*4.2,pz=player.z+fz*4.2;kadSdrone({x:px,y:b13Ground(px,pz,player.y||0)+0.05,z:pz});})()`;
    else if(ag==='Tejo'&&k==='q')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*8.5,pz=player.z+fz*8.5;tjxSpecialDeliveryBoom({x:px,y:b13Ground(px,pz,player.y||0)+0.05,z:pz});})()`;
    else if((ag==='KAY/O'||ag==='KAYO')&&k==='q')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*6.5,pz=player.z+fz*6.5,gy=b13Ground(px,pz,player.y||0);a18Orb(new THREE.Vector3(px,gy+1.15,pz),0.2,()=>{},false);})()`;
    else if(ag==='Vyse'&&k==='c')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*7,pz=player.z+fz*7;vyxRazorvine({x:px,y:b13Ground(px,pz,player.y||0)+0.02,z:pz},5.5,20);})()`;
    else if(ag==='Vyse'&&k==='q')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*8,pz=player.z+fz*8;vyxShear({x:px,y:b13Ground(px,pz,player.y||0)+0.02,z:pz},yaw,7,10);})()`;
    else if(ag==='Vyse'&&k==='e')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*4,pz=player.z+fz*4,gy=b13Ground(px,pz,player.y||0);vyxArcRose({x:px,y:gy+0.02,z:pz},20);setTimeout(()=>{vyxArcRoseFlash({x:px,y:gy+0.7,z:pz});},600);})()`;
    else if(ag==='Vyse'&&k==='x')trigger=`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),px=player.x+fx*8,pz=player.z+fz*8;vyxSteelGarden({x:px,y:b13Ground(px,pz,player.y||0)+0.02,z:pz},12,10);})()`;
    const fixtures=`(()=>{if(typeof J.a18!=='undefined'&&J.a18)try{a18Reset()}catch(e){};const M=K().mx;J.c=Math.max(J.c|0,M.c||1);J.q=Math.max(J.q|0,M.q||1);J.e=Math.max(J.e|0,M.e||1);J.ult=K().u;J.cd={c:0,q:0,e:0,x:0};player.hp=(J.pick==='Sage'&&${JSON.stringify(k)}==='e')?45:100;if(J.pick==='Reyna'){for(let i=0;i<2;i++){const b=bots.find(x=>x&&x.g);if(b)rySoul(b);}for(const s of (J.so||[])){s.p.set(player.x+1,1.2,player.z);s.t=9;}}if(J.pick==='Clove')J.lastKillT=performance.now()/1000;if(J.pick==='Astra'&&J.a18){const px=player.x-Math.sin(yaw)*10,pz=player.z-Math.cos(yaw)*10;J.a18.stars=5;J.a18.starList=[{x:px,y:player.y,z:pz,fx:null}];}if(J.pick==='Cypher'&&${JSON.stringify(k)}==='x'){const b=bots[0];if(b&&b.g){b.alive=false;b.hp=0;b.g.position.set(player.x-Math.sin(yaw)*4,player.y,player.z-Math.cos(yaw)*4);}}if(J.pick==='Sage'&&${JSON.stringify(k)}==='x'&&typeof allies!=='undefined'){const a=allies.find(x=>x&&x.g);if(a){a.alive=false;a.hp=0;a.xm=null;a.g.position.set(player.x-Math.sin(yaw)*3,player.y,player.z-Math.cos(yaw)*3);a.g.visible=true;}}})();`;
    await E(resetView+fixtures);
    await pg.waitForTimeout(300);
    pauseAcc=0;
    let tPress=Date.now();
    if(trigger){
      await E(trigger);
    } else {
      await pg.keyboard.down('Key'+phys.toUpperCase());await pg.waitForTimeout(70);await pg.keyboard.up('Key'+phys.toUpperCase());
      tPress=Date.now();
      // the key handler runs synchronously on keydown: an equipped ability sets J.eq, an instant one does not
      let equip=false;try{equip=await E('!!(J.eq&&J.eq.st!=="rec")');}catch(e){}
      if(equip){
        // wait for the draw to finish (or the hold state), then FIRE
        for(let t=0;t<40;t++){await pg.waitForTimeout(40);let st='';try{st=await E('J.eq?(J.eq.st||""):"gone"');}catch(e){}if(st==='ready'||st==='hold'||st==='gone')break;}
        if(ag==='Sage'&&k==='e'){await pg.mouse.down({button:'right'});await pg.waitForTimeout(60);await pg.mouse.up({button:'right'});}
        else{await pg.mouse.down({button:'left'});await pg.waitForTimeout(60);await pg.mouse.up({button:'left'});}
        tPress=Date.now();
        // recast / trigger abilities need the follow-up press
        if((ag==='Killjoy'&&k==='c')||(ag==='Cypher'&&k==='q')||(ag==='Vyse'&&k==='c')){await pg.waitForTimeout(650);await pg.keyboard.down('Key'+phys.toUpperCase());await pg.waitForTimeout(60);await pg.keyboard.up('Key'+phys.toUpperCase());tPress=Date.now();}
        if(ag==='Vyse'&&k==='q'){await pg.waitForTimeout(650);try{await E('(()=>{const e=(J.a18fx||[]).find(e=>e&&e.kind==="shear");if(e&&bots&&bots[0]){bots[0].alive=true;bots[0].hp=999;bots[0].g.position.set(e.p.x+0.2,(e.p&&e.p.y)||player.y,e.p.z);}})()');}catch(e){}await pg.waitForTimeout(300);tPress=Date.now();}
      }
    }
    const offsets=(process.env.OFFSETS?process.env.OFFSETS.split(',').map(Number):[350,900,1700,2800,4000]);
    const pickMap=(process.env.PICK||'').split(',').filter(Boolean).reduce((o,x)=>{const [a,m]=x.split('=');if(a===ag+':'+k&&m)o[+m]=1;return o;},{});
    const frames=[];let best=0,bestMean=-1;
    for(let i=0;i<offsets.length;i++){const wait=offsets[i]-(Date.now()-tPress-pauseAcc);if(wait>0)await pg.waitForTimeout(wait);const buf=await grab();const f=`${RAW}/${ag.replace("/","")}_${k}_${i}_${offsets[i]}ms.jpg`;fs.writeFileSync(f,buf);const col=await meanColor(buf);const db=await thumbDiff(baseBuf,buf);if(process.env.DEBUG_EVAL&&i===+(process.env.DEBUG_I||1))console.log('DBG',await E(process.env.DEBUG_EVAL));frames.push({ms:offsets[i],file:f,col,diff:+db.mean.toFixed(2)});if(db.mean>bestMean){bestMean=db.mean;best=i;}console.log('frame',ag,k,i,offsets[i]+'ms','diff',db.mean.toFixed(2),'col',col.join(','));}
    if(Object.keys(pickMap).length)for(let j=0;j<frames.length;j++)if(pickMap[frames[j].ms]){best=j;bestMean=frames[j].diff;}
    const chosen=frames[best];
    const outJpg=path.join(OUT,`${ag.replace('/','')}_${slot}_${name.replace(/[^A-Za-z0-9]+/g,'')}.jpg`);
    fs.copyFileSync(chosen.file,outJpg);
    metrics.abilities[k]={slot,name,ms:chosen.ms,diff:+bestMean.toFixed(2),frames:frames.map(f=>({ms:f.ms,diff:f.diff,col:f.col})),outMs:Date.now()-abT0,jpg:path.relative(ROOT,outJpg)};
    cells.push({slot,name,ms:chosen.ms,buf:fs.readFileSync(chosen.file)});
    console.log('ABILITY',ag,slot,name,'picked',chosen.ms+'ms','diff',bestMean.toFixed(2),'took',Math.round((Date.now()-abT0)/1000)+'s');
   }
   if(cells.length===4&&!process.env.NOSHEET)await makeSheet(ag,cells,path.join(OUT,`${ag.replace('/','')}_sheet.jpg`));
   console.log('AGENT_DONE',ag,Math.round((Date.now()-agT0)/1000)+'s');
  }catch(e){console.log('AGENT_FAIL',ag,e.message.slice(0,300));allMetrics[ag]={agent:ag,error:e.message.slice(0,300)};}
  await b.close().catch(()=>{});
  fs.writeFileSync(path.join(RAW,'metrics_all.json'),JSON.stringify(allMetrics,null,1));
 }
 srv.close();console.log('DONE');
}
main().catch(e=>{console.error(e);process.exit(1);});
