// Online end screens for the Spike variants and the solo rooms (Area 3):
//  - Swiftplay / Spike Rush / Replication: the end screen names the mode that was played (never "Online Unrated"),
//    shows the server's final score, and keeps Play Again / Back to Lobby / Leave; Spike Rush has no buy menu.
//  - Surf / Aim Training / Range: the server's solo result (finish/time/score) is the end screen, not Deathmatch's.
// Real page (page_harness) <-> real server (local-cluster), synthetic flat world as work/test_online_end_cards.cjs.
const assert=require('assert/strict');const fs=require('fs'),os=require('os'),path=require('path');
const {boot}=require('./page_harness.cjs');
function mulberry(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
async function world(){
 const T=await import('../server/node_modules/three/build/three.module.js'),{MeshBVH,CENTER}=await import('../server/node_modules/three-mesh-bvh/build/index.module.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'emode-')),w=path.join(dir,'worlds','ascent');fs.mkdirSync(w,{recursive:true});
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
 Math.random=mulberry(17);const H=boot({seed:7});
 const xe=H.xe,$=id=>H.doc.getElementById(id),fails=[],out=[];const check=(ok,msg)=>{if(!ok)fails.push(msg);};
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
 const start=async mode=>{xe(`MP.name='ModeQA';window.xQMap='ascent';MP.map='ascent';mpCreate(false,'${mode}');true`);
  await until(()=>xe('MP.st')==='room'&&xe('NET.host')===true,15000,mode+' room');const code=xe('MP.code');xe('mpStart()');
  await until(()=>xe('MP.st')==='game'&&xe('NET.ready'),60000,mode+' start');await step(800);return {code,S:cluster.room(code).sim,me:cluster.room(code).sim.units.find(u=>u.human&&u.name==='ModeQA')};};
 const finish=async(code,fn)=>{const S=cluster.room(code).sim;fn(S);S.phase='post';await step(150);await until(()=>xe('MP.st')==='post',20000,'post');await step(2600);
  const r={title:$('resTitle').textContent,text:$('resText').textContent,again:$('againBtn').textContent,lobby:$('lobbyBtn').textContent,leave:!!$('xLeave'),cards:($('xResB')||{}).innerHTML||''};
  xe("mpReset();try{toLobby()}catch(e){}true");await step(250);return r;};
 // Spike variants: mode label, score, buttons, cards; Spike Rush buy menu refused.
 for(const [mode,label,win] of [['swift','Online Swiftplay',5],['sr','Online Spike Rush',4],['rep','Online Replication',5]]){
  const {code,S,me}=await start(mode);
  if(mode==='sr'){
   check(xe('FV.buy>0'),'Spike Rush starts in its pre-round');
   xe('buyMenu(true);true');check(xe('FV.menu')===false,'Spike Rush buy menu does not open');
   const cr0=S.units.find(u=>u.human).credits;xe("fBuy('Vandal');true");await step(150);
   check(S.units.find(u=>u.human).credits===cr0,'Spike Rush buy is refused');
  }
  // client charges match the server's ability state (r.ab sync)
  const ab=S.units.find(u=>u.human).ability;
  check(xe('J.e')===ab.e&&xe('J.c')===ab.c&&xe('J.q')===ab.q,'client ability charges match the server ('+mode+')');
  const r=await finish(code,s=>{s.roundScores=[win,2];s.scores=[win,2];s.roundHist=[0,0,0,0,0];});
  check(r.title==='Victory','variant title Victory ('+mode+': '+r.title+')');
  check(r.text===label+' · You '+win+' · 2','variant end text names the mode and server score ('+mode+': "'+r.text+'")');
  check(r.again==='Play Again'&&r.lobby==='Back to Lobby'&&r.leave,'variant result offers Play Again / Back to Lobby / Leave ('+mode+')');
  check(/x-endt/.test(r.cards),'variant end cards render from the server summary ('+mode+')');
  out.push(mode+': '+r.title+' — '+r.text);
 }
 // Solo rooms: server solo result is the end screen, no Deathmatch scoreboard.
 for(const [mode,title,text] of [
  ['surf','Finish','Surf · finish · 12.34 s'],
  ['aim','Time','Aim Training · Score 7 · 60.0 s'],
  ['range','Time','Range · Score 5 · 120.0 s']]){
  const {code}=await start(mode);
  const r=await finish(code,s=>{s.solo={mode,score:mode==='surf'?12.34:mode==='aim'?7:5,time:mode==='surf'?12.34:mode==='aim'?60:120,finished:true,goal:null};});
  check(r.title===title,'solo title ('+mode+': '+r.title+')');
  check(r.text===text,'solo end text ('+mode+': "'+r.text+'")');
  check(r.again==='Play Again'&&r.lobby==='Back to Lobby'&&r.leave,'solo result offers Play Again / Back to Lobby / Leave ('+mode+')');
  check(!/x-endt/.test(r.cards),'solo end screen has no team scoreboard ('+mode+')');
  out.push(mode+': '+r.title+' — '+r.text);
 }
 const errs=H.errors.slice(errs0),xerr=H.xErrCalls.slice(x0);check(errs.length===0,'page errors: '+JSON.stringify(errs.slice(0,3)));check(xerr.length===0,'xErr: '+JSON.stringify(xerr.slice(0,3)));
 if(fails.length){console.log('FAIL online end modes ('+fails.length+'):\n - '+fails.join('\n - '));process.exit(1);}
 console.log('Online end modes: Spike variants name their mode and server score, Spike Rush has no buy menu, solo rooms show the server solo result\n  '+out.join('\n  '));process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
