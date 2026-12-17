// Chamber Headhunter Q badge + X ultimate pips on the real page (offline + online real server).
// The Q badge must show the live rounds left (not reserve charges alone online): 7 while holding Headhunter, then
// 6, 5, ... 0 as shots are fired, and back up when rounds are bought / a new round starts. X diamond pips follow J.ult.
//   node work/test_headhunter_hud.cjs
const assert=require('assert/strict');
const {boot}=require('./page_harness.cjs');
function advFor(H){return async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t));await new Promise(r=>setImmediate(r));}};}
const refresh=H=>H.xe('J.hs="";try{jTick(0.05);xHud();xHudFullSync();}catch(e){}true');
const snap=H=>JSON.parse(H.xe('JSON.stringify({q:J.q,rounds:(typeof xChRounds==="function"?xChRounds():J.q),badge:document.querySelector("#jQ em").textContent,eq:BC.eq,ult:J.ult,rdy:document.querySelector("#jX").classList.contains("rdy"),pips:document.querySelectorAll("#xPips .x-pip").length,on:document.querySelectorAll("#xPips .x-pip.on").length})'));

async function offline(){
 const H=boot({real3:true,seed:3}),xe=H.xe,adv=advFor(H),e0=H.errors.length;
 const tap=async(code,ms=60)=>{H.key(code,true);await adv(ms);H.key(code,false);await adv(60);};
 const click=async()=>{H.mouse(0,true);await adv(50);H.mouse(0,false);await adv(60);};
 xe('J.pick="Chamber";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true');await adv(400);
 xe('FV.cr=800;for(let i=0;i<7;i++)jBuy("q");1');await adv(100);
 xe('FV.buy=0;true');await adv(300);
 xe('for(const b of bots)b.nt=true;for(const a of allies)a.nt=true;document.pointerLockElement=renderer.domElement;player.hp=100;true');
 await refresh(H);await adv(50);
 let s=snap(H);assert.equal(s.q,7,'offline: 7 Headhunter rounds bought');assert.equal(s.badge,'7','offline: Q badge shows 7 before firing');
 await tap('KeyQ');await adv(400);await refresh(H);await adv(50);
 s=snap(H);assert.equal(s.eq,'hp','offline: Headhunter in hand');assert.equal(s.badge,'7','offline: badge stays 7 with the first round chambered');
 const seq=[];
 for(let i=0;i<7;i++){await click();await adv(280);await refresh(H);await adv(30);s=snap(H);seq.push(s.badge);assert.equal(s.rounds,7-i-1,'offline: live rounds after shot '+(i+1));}
 assert.deepEqual(seq,['6','5','4','3','2','1','0'],'offline: badge counts down 6..0 on screen');
 s=snap(H);assert.equal(s.badge,'0','offline: badge ends at 0');assert.equal(s.eq,'','offline: Headhunter spent');
 // new round -> buy 7 again -> badge back to 7 (real jRound + jBuy paths)
 xe('FV.you+=1;jRound(true);FV.buy=20;FV.cr=800;for(let i=0;i<7;i++)jBuy("q");1');await adv(150);await refresh(H);await adv(50);
 s=snap(H);assert.equal(s.q,7,'offline: new round buy 7');assert.equal(s.badge,'7','offline: badge back to 7 after round reset + buy');
 // X diamond pips follow the real ultimate charge (J.ult)
 for(const [v,on] of [[0,0],[3,3],[8,8],[5,5]]){xe('J.ult='+v+';J.hs="";true');await adv(60);await refresh(H);await adv(30);s=snap(H);assert.equal(s.pips,8,'offline: X shows 8 diamond pips');assert.equal(s.on,on,'offline: '+on+' charged diamond pips at J.ult='+v);if(v>=K_u(xe))assert.equal(s.rdy,true,'offline: X rdy at full charge');}
 // cleared pip row is restored for the same ult state (no stale cache)
 xe('document.getElementById("xPips").innerHTML="";true');await adv(30);await refresh(H);await adv(30);s=snap(H);assert.equal(s.pips,8,'offline: X pips rebuild if cleared');
 assert.equal(H.errors.length,e0,'offline page errors: '+JSON.stringify(H.errors.slice(0,3).map(e=>String(e&&e.stack||e).slice(0,200))));
 return seq;
}
function K_u(xe){return xe('K().u');}

async function online(){
 const H=boot({real3:true,seed:7}),xe=H.xe;
 const {localCluster}=await import('../server/tools/local-cluster.mjs');const {ScriptedHuman}=await import('../server/tools/scripted-human.mjs');const {loadWorld}=await import('../server/src/world.js');
 const cluster=await localCluster({env:{ALLOW_LOCAL_ORIGIN:'true',ENABLE_SPIKE:'true'}});const world=await loadWorld(cluster.env.ASSETS,'ascent');
 let pending=0;const codes=new Set(),humans=[];
 class WS{constructor(url){const q=Object.fromEntries(new URL(url.replace(/^ws/,'http')).searchParams);this.readyState=0;const api=cluster.connect(q);this.api=api;pending++;let done=false;const d=()=>{if(!done){done=true;pending--;}};api.on('open',()=>{d();this.readyState=1;this.onopen&&this.onopen({});});api.on('message',m=>{if(this.readyState===1&&this.onmessage)this.onmessage({data:JSON.stringify(m)});});api.on('close',e=>{if(this.readyState===3)return;this.readyState=3;this.onclose&&this.onclose({code:e.code,reason:e.reason});});api.on('error',e=>{d();this.readyState=3;this.onerror&&this.onerror(e);this.onclose&&this.onclose({code:1006,reason:String(e.message)});});}send(d){if(this.readyState!==1)throw Error('send on closed socket');this.api.send(d);}close(){if(this.readyState===3)return;this.readyState=3;this.api.close();}}
 WS.OPEN=1;H.win.WebSocket=WS;
 H.win.localStorage={_m:new Map(),getItem(k){return this._m.has(k)?this._m.get(k):null;},setItem(k,v){this._m.set(k,String(v));},removeItem(k){this._m.delete(k);}};
 xe('nmEnsure=function(){return Promise.resolve(null);};window.xvAgentsReady=xvAgentsReady=function(){return Promise.resolve([]);};xvPreloadAgents=function(){};true');
 const settle=async()=>{const end=Date.now()+120000;const busy=()=>pending>0||[...codes].some(c=>{const r=cluster.room(c);return r&&[...r.sessions.values()].some(s=>s.authenticating&&!s.u);});while(busy()&&Date.now()<end)await new Promise(r=>setTimeout(r,2));};
 const step=async ms=>{for(let t=0;t<ms;t+=50){if(xe('MP.code'))codes.add(xe('MP.code'));await settle();await cluster.advance(50);H.advance(50);}};
 const until=async(cond,ms,what)=>{for(let t=0;t<ms;t+=50){if(cond())return true;await step(50);}throw Error('timeout '+what);};
 const mouse=(b,down)=>{const cv=xe('renderer.domElement');H.dispatch(down?cv:H.win,H.mkEvent(down?'mousedown':'mouseup',{button:b}));};
 const tap=async(code,ms=100)=>{H.key(code,true);await step(ms);H.key(code,false);};
 const click=async(b=0)=>{mouse(b,true);await step(100);mouse(b,false);};
 const join=(code,name,agent)=>{const h=new ScriptedHuman({name,agent,world,target:null});codes.add(code);pending++;let done=false;const d=()=>{if(!done){done=true;pending--;}};const s=cluster.connect({code});h.attach(s);s.on('message',m=>h.receive(m));s.on('open',()=>{d();h.hello();});s.on('error',d);humans.push(h);return h;};
 const e0=H.errors.length,x0=H.xErrCalls.length;
 xe(`J.pick='Chamber';MP.name='PageQA';window.xQMap='ascent';MP.map='ascent';mpCreate(false,'five')`);
 await until(()=>xe('MP.st')==='room',8000,'room');const code=xe('MP.code');
 join(code,'FoeB','Sova');join(code,'AllyC','Sage');join(code,'AllyD','Omen');
 await until(()=>xe('(MP.room&&MP.room.pl||[]).length')===4,10000,'humans joined');xe('mpStart()');
 await until(()=>xe('MP.st')==='game'&&xe('NET.ready'),20000,'match start');
 const room=cluster.room(code),sim=room.sim,me=()=>sim.units.find(u=>u.human&&u.name===xe('MP.name'));
 let u=me();assert.ok(u&&u.agent==='Chamber','online Chamber unit');
 for(const b of sim.units)if(!b.human){b.alive=false;b.hp=0;}
 sim.buy=0;await step(500);
 const sync=async()=>{const s=[...room.sessions].find(([w,s])=>s.u===u);if(s)room.send(s[0],{t:'ao',k:'c',ok:true,rs:sim.roundState(u)});await step(150);};
 const reset=async(q=7)=>{u=me();u.ability.c=1;u.ability.q=q;u.ability.e=1;u.ability.ult=0;if(u.ability.cool){u.ability.cool.c=0;u.ability.cool.q=0;u.ability.cool.e=0;}u.ability.anchor=null;u.pendingTeleport=null;u.headhunter=null;u.fireAt=0;u.reloadAt=0;u.alive=true;u.hp=100;u.primary=null;u.secondary='Classic';u.weapon='Classic';u.ammo=12;u.reserve=36;if(u.inventory)u.inventory={Classic:12};xe('J.eq=null;if(BC.an){scene.remove(BC.an.m);BC.an=null;}if(BC.rdv){scene.remove(BC.rdv.m);BC.rdv=null;}BC.eq="";BC.cd=0;BC.rdv=null;J.cd.e=0;J.cd.q=0;J.cd.c=0;player.hp=100;J.hs="";true');await sync();};
 await reset(7);await refresh(H);await step(50);
 let s=snap(H);assert.equal(s.badge,'7','online: Q badge shows 7');assert.equal(s.q,7,'online: reserve charges 7');
 await tap('KeyQ');await step(450);await refresh(H);await step(50);
 s=snap(H);assert.equal(s.eq,'hp','online: Headhunter in hand');assert.equal(u.headhunter&&u.weapon==='Sheriff',true,'online: server Headhunter weapon');assert.equal(u.ability.q,6,'online: server reserves 6 + 1 loaded');assert.equal(u.ammo,1,'online: server loaded round');assert.equal(s.badge,'7','online: badge still 7 after equipping (6 reserve + 1 loaded)');
 const seq=[];
 for(let i=0;i<7;i++){await click(0);await step(300);await refresh(H);await step(30);s=snap(H);seq.push(s.badge);const srvLeft=(u.ability&&u.ability.q||0)+(u.headhunter?u.ammo:0);assert.equal(s.badge,String(srvLeft),'online: badge equals live rounds left after shot '+(i+1));assert.equal(s.rounds,srvLeft,'online: helper equals live rounds left');}
 assert.deepEqual(seq,['6','5','4','3','2','1','0'],'online: badge counts down 6..0 on screen');
 assert.equal(u.headhunter,null,'online: Headhunter spent after 7 shots');
 // holster returns the chambered round; badge follows; buying one more round updates the badge again
 await reset(7);await tap('KeyQ');await step(450);await click(0);await step(300);await click(0);await step(300);await refresh(H);await step(30);
 assert.equal(snap(H).badge,'5','online: badge 5 after two shots');assert.equal(u.ability.q,4,'online: reserves 4 + 1 loaded');
 await tap('KeyQ');await step(450);await refresh(H);await step(30);
 s=snap(H);assert.equal(s.badge,'5','online: holster puts the loaded round back (5 left)');assert.equal(s.eq,'','online: Headhunter holstered');assert.equal(u.ability.q,5,'online: reserves 5');
 u.credits=800;sim.buy=20;assert.equal(sim.command(u,{t:'buy',n:'ab:q'}),true,'online: buy one Headhunter round');await sync();await refresh(H);await step(30);
 s=snap(H);assert.equal(s.badge,'6','online: bought round shows on the badge');assert.equal(u.ability.q,6,'online: server reserves 6');
 // fresh round buy: 0 -> buy 7 rounds -> badge 7 again
 u.ability.q=0;u.ability.used={c:0,q:0,e:0};u.credits=800;sim.buy=20;for(let i=0;i<7;i++)assert.equal(sim.command(u,{t:'buy',n:'ab:q'}),true,'online: buy round '+(i+1));await sync();await refresh(H);await step(30);
 s=snap(H);assert.equal(s.badge,'7','online: badge back to 7 after buying again');assert.equal(u.ability.q,7,'online: server reserves 7');sim.buy=0;
 // X diamond pips follow the synced ultimate charge
 for(const [v,on] of [[0,0],[3,3],[8,8],[5,5]]){u.ability.ult=v;await sync();await refresh(H);await until(()=>xe('J.ult')===v,2500,'J.ult '+v);await step(30);s=snap(H);assert.equal(s.pips,8,'online: X shows 8 diamond pips');assert.equal(s.on,on,'online: '+on+' charged pips at J.ult='+v);assert.equal(s.rdy,v>=8,'online: X ready only at full charge');}
 assert.equal(H.errors.length,e0,'online page errors: '+JSON.stringify(H.errors.slice(0,3).map(e=>String(e&&e.stack||e).slice(0,200))));assert.equal(H.xErrCalls.length,x0,'online xErr calls');
 for(const h of humans){try{h.socket&&h.socket.close&&h.socket.close();}catch(e){}}
 return seq;
}

(async()=>{
 const a=await offline(),b=await online();
 console.log('Chamber Headhunter HUD: PASS (offline shots '+a.join(',')+'; online shots '+b.join(',')+'; Q badge = live rounds left incl. loaded round, buy/holster/reset restore; X diamond pips follow real ultimate charge)');
 process.exit(0);
})().catch(e=>{console.error(e&&e.stack||e);process.exit(1);});
