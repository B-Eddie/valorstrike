// Online solo rooms (Area 6): Surf, Aim Training and Range run on the server; the real page renders the server state.
// One page <-> real worker (local-cluster) with a synthetic flat world for Aim/Range; Surf uses the server's own hulls.
const assert=require('assert/strict');const fs=require('fs'),os=require('os'),path=require('path');
const {boot}=require('./page_harness.cjs');
function mulberry(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
async function world(){
 const T=await import('../server/node_modules/three/build/three.module.js'),{MeshBVH,CENTER}=await import('../server/node_modules/three-mesh-bvh/build/index.module.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'solo-')),w=path.join(dir,'worlds','ascent');fs.mkdirSync(w,{recursive:true});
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
 Math.random=mulberry(23);const H=boot({real3:true,seed:11});
 const xe=H.xe,$=id=>H.doc.getElementById(id),fails=[],out=[];const check=(ok,msg)=>{if(!ok)fails.push(msg);};
 const {localCluster}=await import('../server/tools/local-cluster.mjs');
 const cluster=await localCluster({env:{ALLOW_LOCAL_ORIGIN:'true'},assetsRoot:await world()});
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
 const until=async(c,ms,w)=>{for(let t=0;t<ms;t+=50){if(c())return;await step(50);}throw Error('timed out: '+w+' (MP.st '+xe('MP.st')+' MP.gm '+xe('MP.gm')+' msg '+xe('MP.msg')+')');};
 const start=async mode=>{xe(`MP.name='SoloQA';window.xQMap='ascent';MP.map='ascent';mpCreate(false,'${mode}');true`);
  await until(()=>xe('MP.st')==='room'&&xe('NET.host')===true,15000,mode+' room');const code=xe('MP.code');xe('mpStart()');
  await until(()=>xe('MP.st')==='game'&&xe('NET.ready'),60000,mode+' start');await step(300);return {code,S:cluster.room(code).sim};};
 const leave=async()=>{xe("mpReset();try{toLobby()}catch(e){}true");await step(250);};
 // ---- Surf: server hulls, client renders server position, restart intent ----
 {
  const {code,S}=await start('surf');
  check(xe('MP.gm')==='surf','surf client mode');check(xe('mode')==='surf','surf page mode');check(xe('SM')==='boreas','surf page map Boreas');
  check(S.solo.map==='boreas'&&S.surfMapData.hulls.length===7,'server surf Boreas hulls');
  check(xe('MP.soloSnap')&&xe('MP.soloSnap.mode')==='surf','surf snapshot rendered');
  xe('keys.KeyW=true;true');
  await step(1500);
  xe('keys.KeyW=false;true');await step(100);
  check(S.surf.p[2]<1.9,'server moved the surfer forward ('+S.surf.p[2]+')');
  check(Math.abs(xe('sv.p.z')-S.surf.p[2])<0.25,'client renders server surf z ('+xe('sv.p.z')+' vs '+S.surf.p[2]+')');
  check(xe('MP.soloSnap.time')>0,'surf run timer from server');
  xe('surfReset(true);true');await step(250);
  check(S.surf.t===0&&Math.abs(S.surf.p[2]-2)<0.01,'surf restart intent resets server run');
  check(xe('sv.t')===0,'surf restart resets client timer');
  out.push('surf: server hulls, movement, snapshot, restart');
  await leave();
 }
 // ---- Aim Training: 4 targets, AIM_W equip, fire pulse, server score ----
 {
  const {S}=await start('aim');
  check(xe('MP.gm')==='aim','aim client mode');check(xe('mode')==='aim','aim page mode');
  check(S.targets.length===4&&xe('MP.soloSnap.targets.length')===4,'aim four targets on both sides');
  check(xe('AM.sc')===0&&xe('MP.soloSnap.score')===0,'aim score starts at 0');
  xe("netSend({t:'equip',w:'Sheriff'});true");await step(450);
  check(S.units.find(u=>u.human).weapon==='Sheriff','server accepts AIM_W equip');
  check(xe('MP.soloSnap.gun')==='Sheriff','client shows server gun');
  const ammo0=S.units.find(u=>u.human).ammo;
  xe('aimFire(false);true');await step(150);
  check(S.aimStats.shots>=1,'aim fire pulse reaches server');
  check(S.units.find(u=>u.human).ammo<ammo0,'aim shot consumes server ammo');
  check(xe('MP.soloSnap.stats.shots')===S.aimStats.shots,'client renders server shots');
  out.push('aim: four targets, AIM_W equip, fire pulse, server stats');
  await leave();
 }
 // ---- Range: drills, spray clear, free buy menu ----
 {
  const {S}=await start('range');
  check(xe('MP.gm')==='range','range client mode');check(xe('mode')==='aim','range page mode');
  check(S.range.drill==='free'&&xe('AM.dr')==='free'&&xe('MP.soloSnap.drill')==='free','range starts in free practice');
  check(xe('RG.wall.visible')===false&&xe('RG.sp.visible')===false,'range props hidden in free practice');
  xe("rgSet('strafe');true");await step(250);
  check(S.range.drill==='strafe'&&S.targets.length===5,'server switches to strafing bots');
  check(xe('AM.dr')==='strafe'&&xe('MP.soloSnap.drill')==='strafe'&&xe('MP.soloSnap.targets.length')===5,'client renders strafing bots');
  check(xe('RG.line.visible')===true,'strafe lane visible');
  xe("rgSet('spray');true");await step(250);
  check(S.range.drill==='spray'&&S.targets.length===0,'server switches to spray wall');
  check(xe('RG.wall.visible')===true&&xe('MP.soloSnap.drill')==='spray','spray wall visible');
  xe("netSend({t:'equip',w:'Odin'});true");await step(200);
  check(S.units.find(u=>u.human).weapon==='Odin','range free buy menu allows Odin');
  xe("netSend({t:'solo',a:'clear'});true");await step(150);
  check(S.range.spray.length===0,'range clear intent accepted');
  xe("rgSet('spike');true");await step(250);
  check(S.range.drill==='spike'&&S.targets.length===3&&xe('RG.sp.visible')===true,'spike drill on both sides');
  out.push('range: free/strafe/spray/spike drills, free buy, clear');
  await leave();
 }
 // ---- Online Custom/Practice hub entry -> real solo room (Range strafing bots) ----
 {
  xe("MP.mode='custom';MP.map='ascent';window.xQMap='ascent';mpUI();true");
  const hb=[...H.doc.querySelectorAll('#xOnHub [data-hub-mode="range"][data-hub-drill="strafe"]')][0];
  check(!!hb,'hub has Range strafing bots entry');
  if(hb){
   hb.click();
   await until(()=>xe('MP.st')==='room'&&xe('NET.host')===true,15000,'hub range room');
   const code=xe('MP.code');xe('mpStart()');
   await until(()=>xe('MP.st')==='game'&&xe('NET.ready'),60000,'hub range start');await step(450);
   const S=cluster.room(code).sim;
   check(S.gm==='range'&&S.range.drill==='strafe','hub Range drill entry creates a Range solo room in strafe drill');
   check(xe('MP.gm')==='range'&&xe('AM.dr')==='strafe','hub Range drill rendered on the page');
   out.push('hub: Range strafing bots entry -> solo Range room');
   await leave();
  }
 }
 const errs=H.errors.slice(errs0),xerr=H.xErrCalls.slice(x0);check(errs.length===0,'page errors: '+JSON.stringify(errs.slice(0,3)));check(xerr.length===0,'xErr: '+JSON.stringify(xerr.slice(0,3)));
 if(fails.length){console.log('FAIL online solo ('+fails.length+'):\n - '+fails.join('\n - '));process.exit(1);}
 console.log('Online solo rooms: server-authoritative Surf/Aim/Range rendered by the real page\n  '+out.join('\n  '));process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
