// True GPU ms per frame (EXT_disjoint_timer_query_webgl2) for resolution / render-scale settings.  node work/gpu_time_probe.cjs <map>
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'ascent';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream','.gltf':'model/gltf+json'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false});const pg=await(await b.newContext({viewport:{width:2540,height:1246},deviceScaleFactor:2})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,120)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(6000);
await E(`(()=>{const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');window.__gq={ext,gl,pend:[],res:[],act:null};if(!ext)return;const r0=renderer.render.bind(renderer);renderer.render=function(a,c){const g=window.__gq;if(!g.act){g.act=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,g.act);}return r0(a,c);};
 (function t(){const g=window.__gq;if(g.act){gl.endQuery(ext.TIME_ELAPSED_EXT);g.pend.push(g.act);g.act=null;}while(g.pend.length&&gl.getQueryParameter(g.pend[0],gl.QUERY_RESULT_AVAILABLE)){const q=g.pend.shift();if(!gl.getParameter(ext.GPU_DISJOINT_EXT))g.res.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);}requestAnimationFrame(t);})();})()`);
console.log('timer ext',await E('!!window.__gq.ext'));
const pts=await E("bots.filter(b=>b.g).map(b=>[b.g.position.x,b.g.position.y,b.g.position.z])");
const lights=await E("scene.children.filter(c=>c.isLight).map(l=>l.type+':'+l.intensity.toFixed(2)+':'+l.visible+':'+(l.castShadow?'sh':'-')).join(' ')");console.log('lights',lights);
const cfgs=[['retina','1','base',''],['retina','1','point lights hidden',"scene.children.filter(c=>c.isLight&&c.type==='PointLight').forEach(l=>l.visible=false)"],['retina','1','pt + dir hidden',"scene.children.filter(c=>c.isLight&&c.type!=='HemisphereLight').forEach(l=>l.visible=false)"],['retina','1','restored',"scene.children.filter(c=>c.isLight).forEach(l=>l.visible=true)"]];
for(const [res,sc,nm,js] of cfgs){await E(`XS.res='${res}';XS.scale='${sc}';resize();drag=true;FV.buy=0;`+js);await pg.waitForTimeout(2500);await E('window.__gq.res.length=0');
 for(const p of pts.slice(0,4)){await E(`player.x=${p[0]};player.y=${p[1]};player.z=${p[2]};player.hp=100`);for(let a=0;a<3;a++){await E(`yaw=${a*2.1}`);await pg.waitForTimeout(500);}}
 const r=await E('window.__gq.res.slice()');r.sort((a,b)=>a-b);const avg=r.reduce((a,b)=>a+b,0)/r.length;console.log(nm.padEnd(22),'n',r.length,'avg GPU ms',avg.toFixed(2),'p95',r[Math.floor(r.length*.95)].toFixed(2));}
await b.close();srv.close();})();
