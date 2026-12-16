// Online settings parity (Area 4): the Settings modal opens from the online pause menu and every control works while
// a real server match runs. Bot difficulty in the modal is the room's server-owned difficulty (host sends {t:'diff'},
// non-host is disabled and cannot change it), and the room select / modal segment stay in sync with the server.
const assert=require('assert/strict');const fs=require('fs'),os=require('os'),path=require('path');
const {boot}=require('./page_harness.cjs');
function mulberry(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
async function world(){
 const T=await import('../server/node_modules/three/build/three.module.js'),{MeshBVH,CENTER}=await import('../server/node_modules/three-mesh-bvh/build/index.module.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'oset-')),w=path.join(dir,'worlds','ascent');fs.mkdirSync(w,{recursive:true});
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
 Math.random=mulberry(31);const H=boot({real3:true,seed:11});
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
 const step=async ms=>{for(let t=0;t<ms;t+=50){if(xe('MP.code'))codes.add(xe('MP.code'));await settle();await cluster.advance(50);H.frameMs(50);}};
 const until=async(c,ms,w)=>{for(let t=0;t<ms;t+=50){if(c())return;await step(50);}throw Error('timed out: '+w+' (MP.st '+xe('MP.st')+' msg '+xe('MP.msg')+')');};
 xe("MP.name='SetQA';window.xQMap='ascent';MP.map='ascent';mpCreate(false,'dm');true");
 await until(()=>xe('MP.st')==='room'&&xe('NET.host')===true,15000,'room');
 const code=xe('MP.code');
 await until(()=>xe('NET.health&&NET.health.features.includes("party-mode")'),10000,'health');
 await step(200);
 // Settings modal from the online lobby/room: host changes bot difficulty; server owns it and both UIs sync.
 try{H.$('setBtn').click();}catch(e){fails.push('Open settings: '+e.message);}await step(100);
 check(xe('document.getElementById("mSet").classList.contains("on")'),'Settings modal opens online');
 xe('(()=>{const s=[...document.querySelectorAll("#mSet .seg")].find(x=>x.dataset.key==="diff");s.querySelector("button[data-v=hard]").click();return true;})()');
 await until(()=>cluster.room(code).diff==='hard'&&xe('S.diff')==='hard',10000,'host diff hard');
 check(xe('document.getElementById("xOnDiff")._value')==='hard','room difficulty select follows the server');
 check(xe('(()=>{const s=[...document.querySelectorAll("#mSet .seg")].find(x=>x.dataset.key==="diff");return s.querySelector("button.on").dataset.v})()')==='hard','settings difficulty segment follows the server');
 check(xe('MP.diff')==='hard','client MP.diff follows the server');
 // Room select -> server -> modal segment.
 xe('(()=>{const d=document.getElementById("xOnDiff");d.setAttribute("value","easy");d.dispatchEvent(new Event("change",{bubbles:true}));return true;})()');
 await until(()=>cluster.room(code).diff==='easy'&&xe('S.diff')==='easy',10000,'room select diff easy');
 check(xe('(()=>{const s=[...document.querySelectorAll("#mSet .seg")].find(x=>x.dataset.key==="diff");return s.querySelector("button.on").dataset.v})()')==='easy','settings difficulty segment follows room select');
 // Non-host: settings difficulty is disabled and cannot change the server's room difficulty.
 xe('NET.host=false;mpUI();true');await step(100);
 check(xe('(()=>{const s=[...document.querySelectorAll("#mSet .seg")].find(x=>x.dataset.key==="diff");return [...s.querySelectorAll("button")].every(b=>b.disabled)})()'),'non-host settings difficulty buttons are disabled');
 xe('(()=>{const s=[...document.querySelectorAll("#mSet .seg")].find(x=>x.dataset.key==="diff");s.querySelector("button[data-v=hard]").click();return true;})()');await step(200);
 check(cluster.room(code).diff==='easy'&&xe('S.diff')==='easy','non-host settings click does not change the room difficulty');
 xe('NET.host=true;mpUI();true');await step(100);
 xe('closeAll();true');await step(100);
 // Start the match, then open Settings from the online pause menu.
 xe('mpStart()');
 await until(()=>xe('MP.st')==='game'&&xe('NET.ready'),60000,'start');
 await step(300);
 const S=cluster.room(code).sim;
 H.dispatch(H.win,H.mkEvent('keydown',{key:'Escape',code:'Escape'}));await step(100);
 check(xe('document.getElementById("xPause").classList.contains("on")'),'online pause menu opens');
 try{H.$('xSet').click();}catch(e){fails.push('Open settings from pause: '+e.message);}await step(100);
 check(xe('document.getElementById("mSet").classList.contains("on")'),'Settings modal opens from the online pause menu');
 check(xe('(()=>{const s=[...document.querySelectorAll("#mSet .seg")].find(x=>x.dataset.key==="diff");return [...s.querySelectorAll("button")].every(b=>b.disabled)})()'),'difficulty is locked once the online match starts');
 const ticking=async(what)=>{const t0=S.time;await step(150);const e=H.errors.slice(errs0),x=H.xErrCalls.slice(x0);if(e.length||x.length){fails.push(what+': page exception '+JSON.stringify((e[0]||x[0])).slice(0,300));H.errors.length=errs0;H.xErrCalls.length=x0;}if(!xe('running'))fails.push(what+': the match stopped');if(!(S.time>t0))fails.push(what+': server match did not tick');};
 // Every other Settings control works online while the match runs.
 const segs=xe(`[...document.querySelectorAll("#mSet .seg")].map((s,i)=>({k:s.id||s.dataset.key||("seg"+i),vs:[...s.querySelectorAll("button")].map(b=>b.dataset.v),on:(s.querySelector("button.on")||{dataset:{}}).dataset.v}))`);
 const choice={};for(const s of segs){if(s.k==='diff')continue;const v=s.vs.filter(x=>x!==s.on).pop();if(v!=null)choice[s.k]=v;}
 const order=Object.keys(choice).sort((a,b)=>(a==='xGQ'?-1:0)-(b==='xGQ'?-1:0));
 for(const k of order){const v=choice[k];
  xe(`(()=>{const s=[...document.querySelectorAll("#mSet .seg")].find(x=>(x.id||x.dataset.key)===${JSON.stringify(k)});[...s.querySelectorAll("button")].find(b=>b.dataset.v===${JSON.stringify(v)}).click();return true;})()`);
  await ticking('seg '+k+'='+v);
  const on=xe(`(()=>{const s=[...document.querySelectorAll("#mSet .seg")].find(x=>(x.id||x.dataset.key)===${JSON.stringify(k)});return (s.querySelector("button.on")||{dataset:{}}).dataset.v})()`);
  if(on!==v)fails.push(`seg ${k}: clicked ${v}, shows ${on}`);
 }
 const ins=xe(`[...document.querySelectorAll("#mSet input")].filter(i=>i.id).map(i=>({id:i.id,t:i.type||i.getAttribute("type"),min:+(i.min??i.getAttribute("min")),max:+(i.max??i.getAttribute("max")),st:+(i.step??i.getAttribute("step"))||1,v:(i.type||i.getAttribute("type"))==="checkbox"?!!i.checked:+i.value}))`);
 for(const i of ins){
  if(i.t==='checkbox'){xe(`(()=>{const el=document.getElementById(${JSON.stringify(i.id)});el.checked=${!i.v};el.dispatchEvent(new Event("change",{bubbles:true}));el.dispatchEvent(new Event("input",{bubbles:true}));return true;})()`);}
  else{let nv=i.min+(i.max-i.min)*0.37;nv=Math.round(nv/i.st)*i.st;nv=+nv.toFixed(4);if(nv===i.v)nv=+(nv+i.st).toFixed(4);i.nv=nv;
   xe(`(()=>{const el=document.getElementById(${JSON.stringify(i.id)});el.value=String(${nv});el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));return true;})()`);}
  await ticking('input '+i.id);
 }
 const sw=xe('(()=>{const b=[...document.getElementById("xhSw").querySelectorAll("button")].filter(x=>!x.classList.contains("on")).pop();b.click();return b.title;})()');await ticking('crosshair colour '+sw);
 xe('(()=>{const b=[...document.getElementById("xKb").querySelectorAll("button")].find(x=>x.dataset.a==="jump");b.click();return true;})()');
 H.dispatch(H.win,H.mkEvent('keydown',{code:'KeyH',key:'h',isTrusted:true}));H.dispatch(H.win,H.mkEvent('keyup',{code:'KeyH',key:'h',isTrusted:true}));await ticking('keybind');
 if(xe('XS.keys.jump')!=='KeyH')fails.push('keybind: Jump not rebound to H ('+xe('XS.keys.jump')+')');
 const st=xe(`({sens:S.sens,tsens:S.tsens,vol:S.vol,bright:S.bright,fps:!!S.fps,xh:S.xh,hm:!!S.hm,dn:!!S.dn,xhd:S.xhd!==false,autoReload:!!S.autoReload,mr:!!XOB.mr,res:XS.res,scale:XS.scale,aa:!!XS.aa,aim:XS.aim,shd:XS.shd,sky:XS.sky!==false,cap:String(XS.cap),shadow:!!renderer.shadowMap.enabled,pr:renderer.getPixelRatio(),fpsShown:document.getElementById("fps").style.display==="block",xhc:document.documentElement.style.getPropertyValue("--xh")||""})`);
 const snap=xe(`(()=>{const o={};const m=document.getElementById("mSet");m.querySelectorAll(".seg").forEach((s,i)=>{const k=s.id||s.dataset.key||("seg"+i);const b=s.querySelector("button.on");o["seg:"+k]=b?b.dataset.v:null;});m.querySelectorAll("input").forEach(i=>{if(i.id)o["in:"+i.id]=(i.type||i.getAttribute("type"))==="checkbox"?!!i.checked:String(+i.value);});const sw=document.getElementById("xhSw").querySelector("button.on");o.xh=sw?sw.title:null;return o;})()`);
 if(st.sens!==+snap['in:sSens'])fails.push('sensitivity state '+st.sens+' control '+snap['in:sSens']);
 if(st.autoReload!==snap['in:xAuR'])fails.push('auto-reload state');
 if(st.mr!==snap['in:xMiniRot'])fails.push('minimap rotation state');
 if(st.fps!==(snap['seg:fps']==='1')||st.fpsShown!==st.fps)fails.push('FPS readout state');
 if(st.hm!==(snap['seg:hm']==='1'))fails.push('hit marker state');
 if(st.dn!==(snap['seg:dn']==='1'))fails.push('damage numbers state');
 if(st.aim!==snap['seg:xAim'])fails.push('aim assist state');
 if(st.xhd!==(snap['seg:xXhM']!=='static'))fails.push('dynamic crosshair state');
 if(st.sky!==(snap['seg:xSky']==='1'))fails.push('skyline state');
 if(st.aa!==(snap['seg:xAA']==='1'))fails.push('anti-aliasing state');
 if(st.res!==snap['seg:xRes'])fails.push('resolution state');
 if(String(st.scale)!==snap['seg:xRsc'])fails.push('render scale state');
 if(st.cap!==snap['seg:xFpsL'])fails.push('FPS limit state');
 if(st.xh!==(snap.xh==='Red'?'#ff0000':st.xh))fails.push('crosshair colour state');
 if(st.xhc!==st.xh)fails.push('crosshair CSS variable');
 const errs=H.errors.slice(errs0),xerr=H.xErrCalls.slice(x0);check(errs.length===0,'page errors: '+JSON.stringify(errs.slice(0,3)));check(xerr.length===0,'xErr: '+JSON.stringify(xerr.slice(0,3)));
 if(fails.length){console.log('FAIL online settings ('+fails.length+'):\n - '+fails.join('\n - '));process.exit(1);}
 console.log('Online settings: modal opens from pause; host difficulty syncs both ways with the server; non-host disabled; '+order.length+' choices, '+ins.length+' inputs, crosshair colour and keybind changed mid-match with no exceptions; effects applied');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
