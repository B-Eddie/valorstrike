// Per-map GPU/CPU cost at spawn + mid-map, PVS on (and off with OFF=1).  node work/map_cost_compare.cjs <map> ; env RUNS=3 SECS=10 OFF=1
// QS='?nobake' loads the page without the baked map light / specular (before), for an A/B of the map-look shader.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'ascent',RUNS=+process.env.RUNS||3,SECS=+process.env.SECS||10;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2','.svg':'image/svg+xml','.bin':'application/octet-stream'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html'+(process.env.QS||'');/* QS='?nobake': the map without its baked light (A/B) */
const b=await chromium.launch({channel:'chrome',headless:false,args:['--disable-gpu-vsync','--disable-frame-rate-limit']});const pg=await(await b.newContext({viewport:{width:2540,height:1246},deviceScaleFactor:2})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,120)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(6000);
const out=await pg.evaluate(async({RUNS,SECS,OFF})=>{const X=c=>window.__xe(c),sl=ms=>new Promise(r=>setTimeout(r,ms));
X('drag=true;FV.buy=0');
const gl=X('renderer.getContext()'),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');const g=window.__gq={res:[],pend:[],act:null};
if(ext){X(`(()=>{const r0=renderer.render.bind(renderer);renderer.render=function(a,c){const g=window.__gq;if(!g.act&&window.__gqOn){const gl=renderer.getContext(),e=gl.getExtension('EXT_disjoint_timer_query_webgl2');g.act=gl.createQuery();gl.beginQuery(e.TIME_ELAPSED_EXT,g.act);}return r0(a,c);}})()`);
 (function t(){if(g.act){gl.endQuery(ext.TIME_ELAPSED_EXT);g.pend.push(g.act);g.act=null;}while(g.pend.length&&gl.getQueryParameter(g.pend[0],gl.QUERY_RESULT_AVAILABLE)){const q=g.pend.shift();if(!gl.getParameter(ext.GPU_DISJOINT_EXT))g.res.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);}requestAnimationFrame(t);})();}
const sp=X('[player.x,player.y,player.z]');const C=X('nmActive()');const nodes=C.nav.nodes,valid=C.nav.valid;
let cx=0,cz=0,n=0;nodes.forEach((p,i)=>{if(!valid||valid[i]){cx+=p[0];cz+=p[2];n++;}});cx/=n;cz/=n;let best=-1,bd=1e9;nodes.forEach((p,i)=>{if(valid&&!valid[i])return;const d=Math.hypot(p[0]-cx,p[2]-cz);if(d<bd){bd=d;best=i;}});const mid=[nodes[best][0],nodes[best][1],nodes[best][2]];
const nbots=X('bots.filter(b=>b.alive!==false&&(b.hp===undefined||b.hp>0)).length');
const stat=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?{n:a.length,mean:a.reduce((s,v)=>s+v,0)/a.length,p95:a[Math.floor(a.length*.95)]}:{n:0,mean:NaN,p95:NaN};};
const res={spawn:sp,mid,nbots,mapname:X('FV.map'),pts:{}};
for(const pvs of OFF?[true,false]:[true]){X('NM_PVS.on='+pvs);
 for(const [nm,p] of [['spawn',sp],['mid',mid]]){const key=nm+(pvs?'':'_nopvs');res.pts[key]=[];
  for(let run=0;run<(pvs?RUNS:1);run++){X(`player.x=${p[0]};player.y=${p[1]};player.z=${p[2]};player.hp=100`);await sl(1500);
   g.res.length=0;window.__gqOn=true;const ds=[],tris=[],calls=[];let last=0;const t0=performance.now();let k=0;
   await new Promise(ok=>{(function t(ts){if(last)ds.push(ts-last);last=ts;const i=X('renderer.info.render');tris.push(i.triangles);calls.push(i.calls);if(++k%30==0){X('player.hp=100');X(`yaw=${(k/30)*1.1}`);}if(ts-t0<(pvs?SECS:4)*1000)requestAnimationFrame(t);else ok();})(t0);});
   window.__gqOn=false;await sl(300);const f=stat(ds),gp=stat(g.res);res.pts[key].push({fMean:f.mean,fP95:f.p95,frames:f.n,gMean:gp.mean,gP95:gp.p95,tris:tris.reduce((s,v)=>s+v,0)/tris.length,calls:calls.reduce((s,v)=>s+v,0)/calls.length,botsAlive:X('bots.filter(b=>b.alive!==false&&(b.hp===undefined||b.hp>0)).length')});}}}
X('NM_PVS.on=true');return res;},{RUNS,SECS,OFF:!!process.env.OFF});
console.log('RESULT '+JSON.stringify({map:MAP,...out}));
await b.close();srv.close();})();
