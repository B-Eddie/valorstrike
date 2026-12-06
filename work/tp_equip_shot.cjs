// Third-person weapon SWITCH sequence (holster -> draw) of an enemy bot.  node work/tp_reload_shot.cjs <map> <outdir> [weapon]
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
const W=process.argv[4]||'Vandal',W2=process.argv[5]||'Sheriff';
const info=await E(`(()=>{drag=true;FV.buy=0;const b=bots.find(b=>b.g&&b.alive&&b.t!==FV.myTeam)||bots.find(b=>b.g&&b.alive);if(!b)return 'nobot';window.__b=b;for(const o of bots)o.freeze=1e9;for(const o of allies||[])o.freeze=1e9;player.hp=1e9;b.freeze=1e9;b.w='${W}';return b.g.position.x+','+b.g.position.z;})()`);console.log('bot',info);
await E(`(()=>{const D=+(${process.env.DIST||2.6}),SIDE=${process.env.SIDE?1:0};window.__tpi=setInterval(()=>{const b=window.__b,p=b.g.position;const ang=b.g.rotation.y;const x=p.x+(SIDE?Math.cos(ang):Math.sin(ang))*D,z=p.z+(SIDE?-Math.sin(ang):Math.cos(ang))*D;player.x=x;player.z=z;player.y=groundAt(x,z,0.3,p.y+2);yaw=Math.atan2(-(p.x-x),-(p.z-z))+${process.env.NOPI?0:'Math.PI'};pitch=0.05;player.hp=1e9;FV.buy=0;},30);})()`);

await pg.waitForTimeout(800);
// frame-accurate: crop the bot out of the canvas on 10 consecutive render calls right after the switch (screenshots take ~1 s: useless here)
await E(`(()=>{const b=window.__b;window.__cap=[];window.__capN=0;const r0=renderer.render.bind(renderer),v=new THREE.Vector3(),tm=new THREE.Vector3();
renderer.render=function(a,c){r0(a,c);if(window.__capN>0&&c===camera){const cv=renderer.domElement;v.set(b.g.position.x,b.g.position.y+0.75,b.g.position.z).project(camera);const cx=(v.x*.5+.5)*cv.width,cy=(-v.y*.5+.5)*cv.height,S=300;const o=document.createElement('canvas');o.width=S;o.height=S;o.getContext('2d').drawImage(cv,cx-S/2,cy-S/2,S,S,0,0,S,S);window.__cap.push(o.toDataURL('image/png'));window.__capN--;}};})()`);
const SKIP=(process.env.SKIP||'0,3,6,9,12,16,20,26,35').split(',').map(Number);
await E(`window.__capN=1`);await pg.waitForTimeout(150);await E(`window.__capN=0`);const pre=await E(`window.__cap.pop()`);
await E(`window.__cap=[];window.__b.w='${W2}';window.__capN=40`);await pg.waitForTimeout(900);
const caps=await E(`window.__cap`);console.log('frames',caps.length);
const imgs=[pre,...SKIP.map(k=>caps[k]).filter(Boolean)];
const html='<body style="margin:0;background:#222"><canvas id=c></canvas><script>const L='+JSON.stringify(imgs)+';const c=document.getElementById("c");c.width=300*5;c.height=300*Math.ceil(L.length/5);const x=c.getContext("2d");L.forEach((u,i)=>{const im=new Image();im.onload=()=>x.drawImage(im,(i%5)*300,Math.floor(i/5)*300);im.src=u;});</script>';
const p2=await b.newPage();await p2.setViewportSize({width:1500,height:300*Math.ceil(imgs.length/5)});await p2.setContent(html);await p2.waitForTimeout(500);await p2.screenshot({path:path.join(OUT,'eq_strip_'+W+'_'+W2+'.png')});
console.log('strip: pre,'+SKIP.join(','));
await b.close();srv.close();})();
