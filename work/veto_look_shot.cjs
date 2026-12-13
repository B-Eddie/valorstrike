// Veto third-person + first-person look shots in real Chrome. node work/veto_look_shot.cjs <outdir>
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:720}})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,150)));await pg.goto(url);await pg.waitForTimeout(3500);const E=s=>pg.evaluate(x=>window.__xe(x),s);
const OUT=process.argv[2]||'/tmp/vetoshots';fs.mkdirSync(OUT,{recursive:true});
await E(`J.pick='Veto';FV.pick='ascent';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(4000);
await E('drag=true;FV.buy=0;player.hp=100;bots.forEach(b=>{b.g.position.set(player.x+400,player.y,player.z+400)})');
await pg.waitForTimeout(1500);await pg.screenshot({path:OUT+'/fp.png'});
// third person: rig placed in front of the camera
const r=await E(`(async()=>{const kit=await xvAgentLoad('Veto');const P=xvRig(kit,0xff4040,false);window.__P=P;const d=new THREE.Vector3();camera.getWorldDirection(d);d.y=0;d.normalize();P.wr.position.x+=0;const g=new THREE.Group();g.add(P.wr);g.position.set(player.x+d.x*2.6,player.y,player.z+d.z*2.6);g.rotation.y=Math.atan2(-d.x,-d.z)+0;scene.add(g);window.__G=g;pitch=0.0;return P.list.map(o=>o.name+':'+[].concat(o.material).map(m=>m.name).join('|'))})()`);console.log(JSON.stringify(r));
await pg.waitForTimeout(1500);await pg.screenshot({clip:{x:440,y:280,width:400,height:440},path:OUT+'/tp.png'});
for(const nm of ['CS_Pine_Sym_S0_Skelmeshmd','CS_Pine_S0_Skelmeshmd']){await E(`__P.list.forEach(o=>{o.geometry=o.geometry.clone();o.geometry.setDrawRange(0,o.name.startsWith('${nm}')?0:1e9)})`);await pg.waitForTimeout(600);await pg.screenshot({clip:{x:440,y:280,width:400,height:440},path:OUT+'/tp_hide_'+nm.length+'.png'});}
await b.close();srv.close();})();
