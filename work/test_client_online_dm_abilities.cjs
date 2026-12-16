// Online Deathmatch abilities: the real page (audit.js fake DOM) on the real worker module (tools/local-cluster.mjs).
// Joins a DM room, checks the server's tab-1 round state turns the page kit on (J.on / NET.tab / FV.dm), charges match
// the server at start, a C cast spends the server charge and the page follows, a kill gives +1 ult point, a full ult
// casts and resets, and the page has no exceptions.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),vm=require('vm');
const audit=fs.readFileSync(path.join(__dirname,'audit.js'),'utf8'),boot=audit.slice(0,audit.indexOf('// ---------- audit ----------')).replace(/^"use strict";/,'');
const log=console.log;console.log=()=>{};
const H=new Function('require','__dirname','process','module',boot+'\nreturn {win,context,errors,xErrCalls,advance,mkEvent,dispatch};')(require,__dirname,process,module);
console.log=log;
H.win.xASelOff=1; // start the DM match directly; agent select is covered by its own tests
(async()=>{
 const xe=code=>vm.runInContext('__xe',H.context)(code);
 const {localCluster}=await import('../server/tools/local-cluster.mjs');
 const cluster=await localCluster({env:{ALLOW_LOCAL_ORIGIN:'true'}});let pending=0;
 class WS{constructor(url){const q=Object.fromEntries(new URL(url.replace(/^ws/,'http')).searchParams);this.readyState=0;const api=cluster.connect(q);this.api=api;pending++;let d=false;const done=()=>{if(!d){d=true;pending--;}};
  api.on('open',()=>{done();this.readyState=1;this.onopen&&this.onopen({});});api.on('message',m=>{if(this.readyState===1&&this.onmessage)this.onmessage({data:JSON.stringify(m)});});
  api.on('close',e=>{if(this.readyState===3)return;this.readyState=3;this.onclose&&this.onclose({code:e.code,reason:e.reason});});api.on('error',e=>{done();this.readyState=3;this.onclose&&this.onclose({code:1006,reason:String(e.message)});});}
  send(d){this.api.send(d);}close(){if(this.readyState===3)return;this.readyState=3;this.api.close();}}
 H.win.getComputedStyle=el=>{const st=(el&&el.style)||{},d=el&&el.id==='timer'?'none':st.display||(el&&el.hidden?'none':(el&&el.id==='result'?'none':'block'));return new Proxy({},{get:(t,k)=>k==='display'?d:k==='visibility'?(st.visibility||'visible'):k==='getPropertyValue'?(n=>st[n]||''):(st[k]||'')});};
 WS.OPEN=1;H.win.WebSocket=WS;H.win.fetch=()=>Promise.reject(new TypeError('Failed to fetch'));
 H.win.__ls=new Map();H.win.__ls.getItem=k=>H.win.__ls.has(k)?H.win.__ls.get(k):null;H.win.__ls.setItem=(k,v)=>H.win.__ls.set(k,String(v));H.win.__ls.removeItem=k=>H.win.__ls.delete(k);
 xe('nmEnsure=function(){return Promise.resolve(null);};window.xvAgentsReady=xvAgentsReady=function(){return Promise.resolve([]);};xvPreloadAgents=function(){};try{xFlags()}catch(e){}true');
 const settle=async()=>{const end=Date.now()+60000;const busy=()=>{if(pending>0)return true;const c=xe('MP.code'),r=c&&cluster.room(c);return !!r&&[...r.sessions.values()].some(s=>s.authenticating&&!s.u);};while(busy()&&Date.now()<end)await new Promise(r=>setTimeout(r,2));};
 const step=async ms=>{for(let t=0;t<ms;t+=50){await settle();await cluster.advance(50);H.advance(50);}};
 const until=async(c,ms,w)=>{for(let t=0;t<ms;t+=50){if(c())return;await step(50);}throw Error('timed out: '+w+' st '+xe('MP.st')+' errors '+JSON.stringify(H.errors.slice(0,3)));};
 const key=(code,down)=>H.dispatch(H.win,H.mkEvent(down?'keydown':'keyup',{code,key:code.replace(/^Key/,'').toLowerCase()}));
 const tap=async code=>{key(code,true);await step(120);key(code,false);await step(120);};
 const errs0=H.errors.length,x0=H.xErrCalls.length;
 xe(`J.pick='Jett';MP.name='PageQA';window.xQMap='ascent';MP.map='ascent';mpCreate(false,'dm')`);
 await until(()=>xe('MP.st')==='room',8000,'room');const code=xe('MP.code');xe('mpStart()');
 await until(()=>xe('MP.st')==='game'&&xe('NET.ready'),30000,'match start');
 const sim=cluster.room(code).sim,me=()=>sim.units.find(u=>u.human&&u.name==='PageQA');
 assert.equal(sim.mode,'dm','server DM room');assert.equal(sim.tdmAbil,true,'server DM abilities on');
 await step(500);
 assert.equal(xe('NET.tab'),1,'page NET.tab 1 from the DM round state');
 assert.equal(xe('J.on'),true,'page kit on in online DM');
 assert.equal(xe('FV.dm'),true,'page FV.dm set');assert.equal(xe('FV.tdm'),false,'page FV.tdm false');
 let u=me();assert(u&&u.agent==='Jett','server Jett unit');
 assert.deepEqual([xe('J.c'),xe('J.q'),xe('J.e'),xe('J.ult')],[u.ability.c,u.ability.q,u.ability.e,u.ability.ult],'page charges match the server at start');
 assert.deepEqual([u.ability.c,u.ability.q,u.ability.e,u.ability.ult],[2,1,1,0],'DM opens with full Jett charges, no ult');
 // C cast: server spends one Cloudburst charge, page follows
 const c0=u.ability.c;await tap('KeyC');
 assert.equal(u.ability.c,c0-1,'server spent one Cloudburst charge');
 await until(()=>xe('J.c')===u.ability.c,4000,'page Cloudburst charge follows');
 // kill: +1 ult point
 u.kills+=1;await step(300);assert.equal(u.ability.ult,1,'server +1 ult per kill');assert.equal(xe('J.ult'),1,'page ult follows the kill');
 // full ult: cast X
 u.kills+=7;await step(300);assert.equal(u.ability.ult,8,'server Jett ult full');assert.equal(xe('J.ult'),8,'page ult full');
 await tap('KeyX');assert.equal(u.ability.ult,0,'server ult spent');await until(()=>xe('J.ult')===0,4000,'page ult reset');
 assert.deepEqual(H.errors.slice(errs0),[],'no page exceptions');assert.equal(H.xErrCalls.length,x0,'no xErr calls');
 console.log('Online DM abilities: tab 1 round state turns the kit on, full opening charges, C cast syncs, +1 ult per kill, full ult casts and resets, no page exceptions');
 process.exit(0);
})().catch(e=>{console.error(e);console.error(JSON.stringify(H.errors.slice(0,8)));process.exit(1);});
