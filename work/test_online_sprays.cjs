// Online sprays (Area 4): the page sends a spray intent to the real server, the server validates the built-in design
// and geometry, broadcasts a compact 'spr' event to every client, and both the sender and a second client render it
// through the offline spray pool (xSpPlace / xSpTex). No uploads: only the eight XSP designs render.
const assert=require('assert/strict');const fs=require('fs'),os=require('os'),path=require('path');
const {boot}=require('./page_harness.cjs');
function mulberry(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
async function world(){
 const T=await import('../server/node_modules/three/build/three.module.js'),{MeshBVH,CENTER}=await import('../server/node_modules/three-mesh-bvh/build/index.module.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'spray-')),w=path.join(dir,'worlds','ascent');fs.mkdirSync(w,{recursive:true});
 const R=40,pos=[-R,0,-R,R,0,-R,R,0,R,-R,0,R],geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));geo.setIndex(new T.BufferAttribute(new Uint32Array([0,1,2,0,2,3]),1));
 const ser=MeshBVH.serialize(new MeshBVH(geo,{maxLeafTris:1,maxDepth:16,strategy:CENTER}),{cloneBuffers:false});
 fs.writeFileSync(path.join(w,'position.bin'),Buffer.from(geo.attributes.position.array.buffer));
 fs.writeFileSync(path.join(w,'index.bin'),Buffer.from(geo.index.array.buffer));
 ser.roots.forEach((r,i)=>fs.writeFileSync(path.join(w,'bvh'+i+'.bin'),Buffer.from(r)));
 fs.writeFileSync(path.join(w,'meta.json'),JSON.stringify({vertices:4,indices:6,roots:ser.roots.length,files:{}}));
 const nodes=[],at=new Map();for(let x=-R;x<=R;x+=2)for(let z=-R;z<=R;z+=2){at.set(x+','+z,nodes.length);nodes.push([x,0,z]);}
 const adj=nodes.map(p=>[[2,0],[-2,0],[0,2],[0,-2]].map(([dx,dz])=>at.get((p[0]+dx)+','+(p[2]+dz))).filter(j=>j!==undefined));
 fs.writeFileSync(path.join(w,'navigation.json'),JSON.stringify({nodes,adj,valid:nodes.map(()=>true),spawnNodes:[at.get('0,30'),at.get('0,-30')]}));
 fs.writeFileSync(path.join(w,'plants.json'),JSON.stringify({rows:{}}));
 fs.writeFileSync(path.join(w,'map.json'),JSON.stringify({key:'ascent',attacker:[0,0,30],defender:[0,0,-30],sites:{A:[0,0,0],B:[10,0,10]}}));
 return new URL('file://'+dir+'/');
}
(async()=>{
 Math.random=mulberry(23);const H=boot({real3:true,seed:9});
 const xe=H.xe,fails=[];const check=(ok,msg)=>{if(!ok)fails.push(msg);};
 const {localCluster}=await import('../server/tools/local-cluster.mjs');
 const cluster=await localCluster({env:{ALLOW_LOCAL_ORIGIN:'true',ENABLE_SPIKE:'true'},assetsRoot:await world()});
 const codes=new Set();let pending=0;
 const settle=async()=>{const end=Date.now()+120000;const busy=()=>pending>0||[...codes].some(c=>{const r=cluster.room(c);return r&&[...r.sessions.values()].some(s=>s.authenticating&&!s.u);});while(busy()&&Date.now()<end)await new Promise(r=>setTimeout(r,2));};
 class WS{constructor(url){const q=Object.fromEntries(new URL(url.replace(/^ws/,'http')).searchParams);this.readyState=0;const api=cluster.connect(q);this.api=api;pending++;let settled=false;const done=()=>{if(!settled){settled=true;pending--;}};if(q.code)codes.add(q.code);
   api.on('open',()=>{done();this.readyState=1;this.onopen&&this.onopen({});});api.on('message',m=>{if(this.readyState===1&&this.onmessage)this.onmessage({data:JSON.stringify(m)});});
   api.on('close',e=>{if(this.readyState===3)return;this.readyState=3;this.onclose&&this.onclose({code:e.code,reason:e.reason});});api.on('error',()=>{done();this.readyState=3;});}
  send(d){if(this.readyState!==1)throw Error('send on closed socket');this.api.send(d);}close(){if(this.readyState===3)return;this.readyState=3;this.api.close();}}
 WS.OPEN=1;H.win.WebSocket=WS;{const f0=H.win.fetch;H.win.fetch=function(u){u=String(u);if(/\/health$/.test(u))return cluster.fetch('/health');return f0(u);};}
 H.win.__ls=new Map();H.win.__ls.getItem=k=>H.win.__ls.has(k)?H.win.__ls.get(k):null;H.win.__ls.setItem=(k,v)=>H.win.__ls.set(k,String(v));H.win.__ls.removeItem=k=>H.win.__ls.delete(k);
 xe('nmEnsure=function(){return Promise.resolve(null);};window.xvAgentsReady=xvAgentsReady=function(){return Promise.resolve([]);};xvPreloadAgents=function(){};true');
 const errs0=H.errors.length,x0=H.xErrCalls.length;
 const step=async ms=>{for(let t=0;t<ms;t+=50){if(xe('MP.code'))codes.add(xe('MP.code'));await settle();await cluster.advance(50);H.advance(50);}};
 const until=async(c,ms,w)=>{for(let t=0;t<ms;t+=50){if(c())return;await step(50);}throw Error('timed out: '+w+' (MP.st '+xe('MP.st')+' msg '+xe('MP.msg')+')');};
 // Host page creates a DM room and starts it.
 xe("MP.name='PageQA';window.xQMap='ascent';MP.map='ascent';mpCreate(false,'dm');true");
 await until(()=>xe('MP.st')==='room'&&xe('NET.host')===true,15000,'room');
 const code=xe('MP.code');
 // Second client: a raw WebSocket seat in the same room, before the match starts.
 const rawMsgs=[];let rawOpen=false,rawReady=false;
 const raw=cluster.connect({code,create:'0',mode:'dm',map:'ascent',public:'0',diff:'normal',ranked:'0'});
 raw.on('open',()=>{rawOpen=true;raw.send(JSON.stringify({t:'hi',n:'Watcher',ag:'Jett',batch:0,ack:0,delta:0,sel:0}));});
 raw.on('message',m=>{rawMsgs.push(m);if(m.t==='start'&&!rawReady){rawReady=true;raw.send(JSON.stringify({t:'ready'}));}});
 await until(()=>rawOpen,5000,'raw open');
 await until(()=>cluster.room(code)&&[...cluster.room(code).sessions.values()].some(s=>s.u&&s.u.name==='Watcher'),5000,'raw seated');
 xe('mpStart()');
 await until(()=>xe('MP.st')==='game'&&xe('NET.ready'),60000,'start');
 await until(()=>rawReady,10000,'raw ready');
 await step(400);
 const S=cluster.room(code).sim,me=S.units.find(u=>u.human&&u.name==='PageQA'),watcher=S.units.find(u=>u.human&&u.name==='Watcher');
 check(!!me&&!!watcher,'both seats exist on the server');
 // Page client: T sends an intent (not a local-only decal); the server validates and broadcasts it.
 xe('window.__spraySent=[];const ns0=netSend;netSend=function(m){if(m&&m.t==="spray")window.__spraySent.push(m);return ns0.apply(this,arguments);};true');
 xe(`XSP.rc={setFromCamera(){},intersectObjects(){return [{point:new THREE.Vector3(${me.x+0.3},${me.y+1.6},${me.z}),face:{normal:new THREE.Vector3(1,0,0)},object:{matrixWorld:new THREE.Matrix4()}}];}};XSP.pick='gg';XSP.used=false;XSP.last=-1e9;XSP.pending=0;true`);
 const pool0=xe('XSP.pool.filter(m=>m.visible).length');
 xe('xSpray();true');
 const sent=xe('window.__spraySent');
 check(sent.length===1&&sent[0].d==='gg'&&Array.isArray(sent[0].p)&&Array.isArray(sent[0].n),'page sends one spray intent with design + point + normal ('+JSON.stringify(sent)+')');
 await until(()=>xe('XSP.pool.filter(m=>m.visible).length')>pool0,10000,'own spray rendered');
 check(xe('XSP.used')===true,'own spray event re-arms the client one-per-round flag');
 check(xe('XSP.pool.some(m=>m.visible&&m.material.map===xSpTex("gg"))'),'own spray uses the gg texture');
 await until(()=>rawMsgs.some(m=>m.t==='s'&&Array.isArray(m.ev)&&m.ev.some(e=>e[0]==='spr'&&e[2]==='gg')),10000,'raw client receives spr event');
 check(true,'second client receives the broadcast spr event');
 // Second client sprays: the server broadcasts it and the page renders the remote decal.
 const rawP=[watcher.x+0.3,watcher.y+1.6,watcher.z],rawN=[1,0,0];
 raw.send(JSON.stringify({t:'spray',d:'lotus',p:rawP,n:rawN}));
 await until(()=>xe('XSP.pool.some(m=>m.visible&&m.material.map===xSpTex("lotus"))'),10000,'remote spray rendered');
 check(xe('XSP.pool.filter(m=>m.visible).length')>=2,'remote spray adds a visible decal');
 await until(()=>rawMsgs.some(m=>m.t==='s'&&Array.isArray(m.ev)&&m.ev.some(e=>e[0]==='spr'&&e[2]==='lotus')),10000,'raw client receives its own broadcast');
 // All eight built-in designs render; the three new designs (crown, comet, volt) are selectable; an unknown design is ignored.
 check(['crown','comet','volt'].every(id=>xe('XSP.ids.includes('+JSON.stringify(id)+')&&!!XSP.names['+JSON.stringify(id)+']')),'new designs crown / comet / volt are listed and named');
 const nd=xe('XSP.ids.length');check(nd===8,'eight spray designs registered, got '+nd);
 const n0=xe('XSP.n');xe('XSP.ids.forEach((id,i)=>xSpPlace(id,[i,1.6,0],[0,0,1],false));true');
 check(xe('XSP.n')===n0+nd,'all '+nd+' built-in designs render through the spray pool');
 const n1=xe('XSP.n');xe('xSpPlace("data:image/png;base64,AAAA",[0,1.6,0],[0,0,1],false);true');
 check(xe('XSP.n')===n1,'unknown / uploaded design is not rendered');
 // Invalid server spray is refused and not broadcast.
 const rawBefore=rawMsgs.filter(m=>m.t==='s'&&Array.isArray(m.ev)&&m.ev.some(e=>e[0]==='spr')).length;
 raw.send(JSON.stringify({t:'spray',d:'custom',p:rawP,n:rawN}));
 await step(300);
 const rawAfter=rawMsgs.filter(m=>m.t==='s'&&Array.isArray(m.ev)&&m.ev.some(e=>e[0]==='spr')).length;
 check(rawAfter===rawBefore,'invalid design is not broadcast');
 const errs=H.errors.slice(errs0),xerr=H.xErrCalls.slice(x0);check(errs.length===0,'page errors: '+JSON.stringify(errs.slice(0,3)));check(xerr.length===0,'xErr: '+JSON.stringify(xerr.slice(0,3)));
 if(fails.length){console.log('FAIL online sprays ('+fails.length+'):\n - '+fails.join('\n - '));process.exit(1);}
 console.log('Online sprays: page intent -> server validation -> broadcast -> own + second client render; all 8 designs render (incl. crown/comet/volt), uploads/invalid designs ignored');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
