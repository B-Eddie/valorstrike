// What does a map draw outside its playable area?  node work/outside_probe.cjs <map>   env W H DPR
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const ROOT=path.join(__dirname,'..');
function fp(){const n=path.join(process.env.HOME||'','.npm','_npx');try{for(const d of fs.readdirSync(n)){const q=path.join(n,d,'node_modules','playwright');if(fs.existsSync(q))return q;}}catch(e){}return 'playwright';}
const {chromium}=require(fp());const MAP=process.argv[2]||'ascent',W=+process.env.W||1600,H=+process.env.H||800,DPR=+process.env.DPR||1;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.bin':'application/octet-stream','.gltf':'model/gltf+json'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace('window.xValorantFeel={','window.__xe=s=>eval(s);window.xValorantFeel={'));}
const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch({channel:'chrome',headless:false,args:['--disable-frame-rate-limit','--disable-gpu-vsync']});const pg=await(await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:DPR})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,120)));await pg.goto(url);await pg.waitForTimeout(4000);const E=s=>pg.evaluate(x=>window.__xe(x),s);
await E(`FV.pick='${MAP}';xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))`);
await pg.waitForFunction(()=>window.xCrash&&xCrash.rec&&xCrash.rec.stage==='playable',null,{timeout:300000});await pg.waitForTimeout(5000);
const nav=await pg.evaluate(async(m)=>(await (await fetch('/models/valorant/maps/'+m+'/navigation.json')).json()).nodes.map(n=>[n[0],n[2]]),MAP);
const out=await pg.evaluate((nav)=>{const X=c=>window.__xe(c);const S=X('scene');const C=4,occ=new Set();for(const [x,z] of nav)occ.add(Math.floor(x/C)+','+Math.floor(z/C));
 const near=(x,z,r)=>{const cx=Math.floor(x/C),cz=Math.floor(z/C),k=Math.ceil(r/C);for(let i=-k;i<=k;i++)for(let j=-k;j<=k;j++)if(occ.has((cx+i)+','+(cz+j)))return true;return false;};
 const T=X('THREE'),B=new T.Box3(),V=new T.Vector3();const rows={};let tot=0,totM=0;
 S.updateMatrixWorld(true);
 const cls=(x,z)=>near(x,z,0)?0:near(x,z,8)?1:near(x,z,20)?2:near(x,z,50)?3:4,N=['inside','<8m','<20m','<50m','>50m'];const M=new T.Matrix4(),a=new T.Vector3(),b2=new T.Vector3(),c2=new T.Vector3();
 S.traverse(o=>{if(!o.isMesh||!o.geometry||!o.visible)return;let p=o.parent,vis=true;while(p){if(!p.visible){vis=false;break;}p=p.parent;}if(!vis)return;const g=o.geometry,pos=g.attributes.position;if(!pos)return;const ix=g.index;const nt=ix?ix.count/3:pos.count/3;M.copy(o.matrixWorld);
  if(!pos.array)return;const ntri=ix?ix.count/3:pos.count/3,per=ntri/pos.count;for(let v=0;v<pos.count;v++){a.fromBufferAttribute(pos,v).applyMatrix4(M);const k=N[cls(a.x,a.z)];const r=rows[k]||(rows[k]={tris:0,ff:0,top:{}});r.tris+=per;if(o.material&&o.material.fog===false)r.ff+=per;tot+=per;const nm=(o.material&&o.material.name)||o.name||'?';r.top[nm]=(r.top[nm]||0)+per;}});
 for(const k in rows){const e=Object.entries(rows[k].top).map(x=>[x[0],Math.round(x[1])]).sort((x,y)=>y[1]-x[1]).slice(0,3);rows[k].top=e.map(x=>x[0].slice(0,22)+':'+x[1]).join(' ');}
 return {rows,tot,info:X('({calls:renderer.info.render.calls,tris:renderer.info.render.triangles})')};},nav);
console.log(MAP,JSON.stringify(out.info),'scene tris',out.tot);for(const k in out.rows)console.log(' ',k.padEnd(8),(out.rows[k].tris/1e6).toFixed(2)+'M tris',out.rows[k].ff,'fog-free |',out.rows[k].top);
await b.close();srv.close();})();
