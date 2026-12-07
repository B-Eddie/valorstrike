// Browser probe for the bot floor snap (bots falling under the floor, 7 Dec 2026): real Chrome, offline Unrated on a native map;
// an ally bot is put on a spot whose collision has a crack under the capsule centre (default Icebox attacker spawn line-up,
// (-1.5, 9.05, 58.65): the page's old centre snap sank bots to y 6.73 there) and held for 1.5 s with the shipped nmUnitFloor,
// then again with nmUnitFloor rebound to the old centre snap; prints the bot's y each time and screenshots the player's view of it.
//   node work/floor_snap_shot.cjs [map x y z] [outdir]   (take /tmp/vs_chrome.lock first: one Chrome at a time)
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const A=process.argv.slice(2),MAP=A[0]||'icebox',X=+(A[1]||-1.5),Y=+(A[2]||9.05),Z=+(A[3]||58.65),OUT=A[4]||'/tmp/shots';fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream','.gltf':'model/gltf+json'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:1280,height:640},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,120)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
try{await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(2000);
const hold=async(tag)=>{for(let k=0;k<30;k++){await E(`(()=>{const u=allies.find(v=>v&&v.alive&&v.g);u.xbb={off:true};u.xr=[];const p=u.g.position;if(${k}===0)p.y=${Y};p.x=${X};p.z=${Z};drag=true;player.x=${X};player.z=${Z}-3.2;player.y=${Y};player.hp=100;yaw=Math.PI;pitch=-0.25;return 1;})()`);await pg.waitForTimeout(50);}
 const y=await E(`allies.find(v=>v&&v.alive&&v.g).g.position.y`);await pg.screenshot({path:path.join(OUT,`floor_snap_${MAP}_${tag}.png`)});console.log(MAP,tag,'bot at',X,Z,'nav floor',Y,'-> bot y',(+y).toFixed(2));return y;};
const yNew=await hold('nmUnitFloor');await E('window.__uf=nmUnitFloor;nmUnitFloor=function(C,x,z,y){return nmHeight(C,x,z,y+.01);};1');const yOld=await hold('old_centre');await E('nmUnitFloor=window.__uf;1');
console.log(Math.abs(yNew-Y)<.3?'PASS':'FAIL','nmUnitFloor keeps the bot on the floor;','old centre snap:',(+yOld).toFixed(2));}
finally{await b.close();srv.close();}})().catch(e=>{console.error(e);process.exit(1);});
