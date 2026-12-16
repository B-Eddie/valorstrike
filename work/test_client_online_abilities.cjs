// Every agent x every ability (C / Q / E / X) cast ONLINE through the real page (index.html in audit.js's fake DOM)
// against the real game server (worker.js in-process via server/tools/local-cluster.mjs). Per agent: the page joins,
// the buy phase is skipped, all six server bots are retired so they cannot interfere, the server unit is put in the
// state the ability needs (full charges/ult, hurt self, dead ally/enemy, soul orb, Astral Form, wall in front, ...),
// and every key is pressed through the page's real keydown handler. Tactical-map abilities are driven through the
// page's tactical map (fake projection in the harness): Brimstone Sky Smoke 3-pick, Clove Ruse 2-pick, Tejo Guided
// Salvo / Armageddon, Astra Astral Form / Star / activation / Cosmic Divide, Omen minimap From the Shadows.
// Equip-then-fire abilities are drawn and released with FIRE (the harness page clock is static for jTick, so the test
// pumps xEqTick with real step sizes, as a browser frame would). ALT modes are sent with the right mouse held.
// Checked for EVERY agent x key: server accepted the cast and changed real server state/effects (charges/ult, effects,
// cast events or unit state) - not only charges/HUD; page charges equal the server's; HUD labels/pips consistent; no
// NaN; no page exceptions; round reset clears local effects and restores matching charges.
//   node work/test_client_online_abilities.cjs        (in test_all)
//   AGENTS=Sova,Omen VERBOSE=1 node work/test_client_online_abilities.cjs
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const audit=fs.readFileSync(path.join(__dirname,'audit.js'),'utf8'),boot=audit.slice(0,audit.indexOf('// ---------- audit ----------')).replace(/^"use strict";/,'');
const log=console.log;console.log=()=>{};// the boot prints its own knife check; keep test output to one line
const H=new Function('require','__dirname','process','module',boot+'\nreturn {win,context,errors,xErrCalls,advance,mkEvent,dispatch,setPhase:p=>{phase=p;}};')(require,__dirname,process,module);
console.log=log;
H.win.xASelOff=1; // this test starts each match directly; agent select is covered by its own tests
const VERBOSE=!!process.env.VERBOSE,SEED=+(process.env.SEED||7),ONLY=process.env.AGENTS?process.env.AGENTS.split(','):null,MAP=process.env.MAP||'ascent';
function mulberry(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
Math.random=mulberry(SEED*104729+1);require('vm').runInContext(`Math.random=(${mulberry})(${SEED*7919+3});`,H.context);
(async()=>{
 const xe=code=>require('vm').runInContext('__xe',H.context)(code);
 const {localCluster}=await import('../server/tools/local-cluster.mjs');const {ScriptedHuman}=await import('../server/tools/scripted-human.mjs');const {loadWorld}=await import('../server/src/world.js');
 const cluster=await localCluster({env:{ALLOW_LOCAL_ORIGIN:'true',ENABLE_SPIKE:'true'}});const world=await loadWorld(cluster.env.ASSETS,'ascent');
 const sockets=[],codes=new Set();let pending=0;
 const settle=async()=>{const end=Date.now()+120000;const busy=()=>pending>0||[...codes].some(c=>{const r=cluster.room(c);return r&&[...r.sessions.values()].some(s=>s.authenticating&&!s.u);});while(busy()&&Date.now()<end)await new Promise(r=>setTimeout(r,2));};
 class WS{constructor(url){const q=Object.fromEntries(new URL(url.replace(/^ws/,'http')).searchParams);this.readyState=0;this.sent=0;sockets.push(this);const api=cluster.connect(q);this.api=api;pending++;let settled=false;const done=()=>{if(!settled){settled=true;pending--;}};if(q.code)codes.add(q.code);
   api.on('open',()=>{done();this.readyState=1;this.onopen&&this.onopen({});});api.on('message',m=>{if(this.readyState===1&&this.onmessage)this.onmessage({data:JSON.stringify(m)});});
   api.on('close',e=>{if(this.readyState===3)return;this.readyState=3;this.onclose&&this.onclose({code:e.code,reason:e.reason});});api.on('error',e=>{done();this.readyState=3;this.onerror&&this.onerror(e);this.onclose&&this.onclose({code:1006,reason:String(e.message)});});}
  send(d){if(this.readyState!==1)throw Error('send on closed socket');this.sent++;if(VERBOSE)(this.types||(this.types={}))[JSON.parse(d).t]=1;this.api.send(d);}close(){if(this.readyState===3)return;this.readyState=3;this.api.close();}}
 WS.OPEN=1;H.win.WebSocket=WS;const fetches=[];H.win.fetch=function(u){fetches.push(String(u)+' @ '+new Error().stack.split('\n').slice(2,5).join(' / '));return Promise.reject(new TypeError('Failed to fetch'));};
 H.win.__ls=new Map();H.win.__ls.getItem=k=>H.win.__ls.has(k)?H.win.__ls.get(k):null;H.win.__ls.setItem=(k,v)=>H.win.__ls.set(k,String(v));H.win.__ls.removeItem=k=>H.win.__ls.delete(k);
 xe('nmEnsure=function(){return Promise.resolve(null);};window.xvAgentsReady=xvAgentsReady=function(){return Promise.resolve([]);};xvPreloadAgents=function(){};true');
 // The audit THREE stub has no vector math; the page's local cast gates (Sage look-at ally, aim points, ...) use
 // THREE.Vector3. Install the same small real-vector class the audit harness uses, and repair the page-load scratch PE_V.
 xe(`(()=>{class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}copy(v){return this.set(v.x,v.y,v.z);}clone(){return new V3(this.x,this.y,this.z);}add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this;}sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this;}subVectors(a,b){return this.set(a.x-b.x,a.y-b.y,a.z-b.z);}addScaledVector(v,s){this.x+=v.x*s;this.y+=v.y*s;this.z+=v.z*s;return this;}multiplyScalar(s){this.x*=s;this.y*=s;this.z*=s;return this;}dot(v){return this.x*v.x+this.y*v.y+this.z*v.z;}lengthSq(){return this.dot(this);}length(){return Math.hypot(this.x,this.y,this.z);}normalize(){return this.multiplyScalar(1/(this.length()||1));}distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z);}cross(v){return this.crossVectors(this,v);}crossVectors(a,b){const ax=a.x,ay=a.y,az=a.z,bx=b.x,by=b.y,bz=b.z;return this.set(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx);}negate(){return this.multiplyScalar(-1);}setScalar(s){return this.set(s,s,s);}lerp(v,t){return this.lerpVectors(this,v,t);}lerpVectors(a,b,t){return this.set(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);}toArray(){return [this.x,this.y,this.z];}*[Symbol.iterator](){yield this.x;yield this.y;yield this.z;}}
 THREE.Vector3=V3;PE_V.set=function(x,y,z){this.x=x;this.y=y;this.z=z;return this;};PE_V.x=0;PE_V.y=0;PE_V.z=0;return true;})()`);
 // Harness map projection: the native map pipeline is off in audit.js, so xTacOpen() would refuse to open. Give the
 // real tactical map UI a simple 1:1 projection (world x,z -> canvas x+250, z+250) so the tests can click real points.
 // The audit THREE stub has no real mesh.position vectors; keep the raw server star point readable for a18StarPts.
 xe(`(()=>{const a0=a18NetSync;a18NetSync=function(rows){a0(rows);for(const e of rows){if(e&&e.kind==='star'&&Array.isArray(e.p)&&a18Net.has(e.id)){const r=a18Net.get(e.id);if(r&&r.m){try{r.m.position=new THREE.Vector3(e.p[0],(e.p[1]||0)+1.4,e.p[2]);}catch(_){}}}}};return true;})()`);
 xe('nmIcon=function(){};nmIconX=function(){};xTacProj=function(){return {C:{bounds:{x1:-250,x2:250,z1:-250,z2:250},meta:{sites:{}},image:null},P:{s:1,X:x=>x+250,Z:z=>z+250,world:(x,z)=>[x-250,z-250]}};};true');

 const errs0=H.errors.length,x0=H.xErrCalls.length;const fails=[];const fail=s=>{fails.push(s);if(VERBOSE)console.log('FAIL',s);};
 const key=(code,down)=>H.dispatch(H.win,H.mkEvent(down?'keydown':'keyup',{code,key:code.replace(/^Key|^Digit/,'').toLowerCase()}));
 const mouse=(b,down)=>{const cv=xe('renderer.domElement');H.dispatch(down?cv:H.win,H.mkEvent(down?'mousedown':'mouseup',{button:b}));};
 const step=async ms=>{for(let t=0;t<ms;t+=50){if(xe('MP.code'))codes.add(xe('MP.code'));await settle();await cluster.advance(50);H.advance(50);}};
 const until=async(cond,ms,what)=>{for(let t=0;t<ms;t+=50){if(cond())return true;await step(50);}fail('timed out: '+what);return false;};
 const tap=async(code,ms=100)=>{key(code,true);await step(ms);key(code,false);};
 const click=async(b=0)=>{mouse(b,true);await step(100);mouse(b,false);};
 // The audit page's THREE.Clock stub returns 0 for every frame, so jTick's equip timers never advance on their own in
 // this harness. Pump xEqTick at browser-like 50 ms steps: draw -> ready -> FIRE -> release -> rec.
 const eqStep=async(alt=false)=>{
  const st=()=>xe('J.eq&&J.eq.st');
  for(let i=0;i<40&&xe('!!J.eq')&&st()!=='ready'&&st()!=='rec';i++){xe('try{xEqTick(0.05);xInstTick(0.05);}catch(e){xErr(e)}true');await step(20);}
  if(st()==='ready'){
   if(alt){mouse(2,true);await step(40);mouse(2,false);}else{mouse(0,true);await step(40);mouse(0,false);}
   await step(20);
   if(st()==='ready'){try{xe(`xEqFire(${alt? 'true':'false'});true`);}catch(e){}}
  }
  for(let i=0;i<60&&xe('!!J.eq')&&st()!=='rec';i++){xe('try{xEqTick(0.05);xInstTick(0.05);}catch(e){xErr(e)}true');await step(25);}
 };
 // Tactical map: move the reticle to the world point and confirm through the page's own confirm callback.
 const mapConfirm=async(x,z)=>{const r=xe(`(()=>{if(typeof XTAC==='undefined'||!XTAC.on)return false;XTAC.cx=${JSON.stringify(x)}+250;XTAC.cy=${JSON.stringify(z)}+250;xTacEval();return xTacConfirm();})()`);await step(60);return r;};
 const mapClose=()=>xe(`(()=>{try{if(typeof XTAC!=='undefined'&&XTAC.on)xTacClose();if(typeof A18TAC!=='undefined'){A18TAC.mode=null;A18TAC.pts=null;A18TAC.arm=null;A18TAC.wall=null;}J.ftp=false;}catch(e){}return true;})()`);
 const humans=[];const join=(code,name,agent)=>{const h=new ScriptedHuman({name,agent,world,target:null});codes.add(code);pending++;let settled=false;const done=()=>{if(!settled){settled=true;pending--;}};const s=cluster.connect({code});h.attach(s);s.on('message',m=>h.receive(m));s.on('open',()=>{done();h.hello();});s.on('error',done);humans.push(h);return h;};
 const kits=JSON.parse(fs.readFileSync(path.join(__dirname,'..','server','src','kits.json'),'utf8'));
 const AGENTS=Object.keys(kits).filter(a=>!ONLY||ONLY.includes(a));
 const HUD=`(()=>{const o={};for(const id of ["jC","jQ","jE","jX"]){const el=document.getElementById(id);if(!el){o[id]=null;continue;}const sp=el.querySelector("span"),em=el.querySelector("em"),pp=el.querySelector(".x-pp");
  o[id]={n:sp&&sp.textContent,t:em&&em.textContent,on:pp?[...pp.children].filter(c=>c.className==="on").length:null};}return o;})()`;
 const NANJ=`(()=>{const bad=[],f=Number.isFinite;const walk=(o,p,d)=>{if(d>2||!o)return;for(const k in o){let v;try{v=o[k];}catch(e){continue;}
  if(typeof v==="number"){if(!f(v))bad.push(p+k+"="+v);}else if(v&&typeof v==="object"&&!v.isObject3D&&!v.isMaterial&&!v.isBufferGeometry&&!v.nodeType&&!(v instanceof Map))walk(v,p+k+".",d+1);}};
  walk(J,"J.",0);for(const k of ["x","y","z","hp"])if(!f(player[k]))bad.push("player."+k+"="+player[k]);return bad;})()`;
 const stateOf=(u,A)=>JSON.stringify({c:A.c,q:A.q,e:A.e,ult:A.ult,
  alive:u.alive,hp:Math.round(u.hp),weapon:u.weapon,headhunter:!!u.headhunter,ultWeapon:!!u.ultWeapon,
  empress:!!u.empress,dismissUntil:u.dismissUntil,devour:u.devour,runItBack:u.runItBack,showstopper:u.showstopper,fury:u.fury,
  anchor:A.anchor,marker:A.marker,xcutReady:!!A.xcutReady,gate:!!A.gate,rose:!!A.rose,astral:!!A.astral,stars:A.stars,
  pit:A.pit,cloud:A.cloud,cloudOn:!!u.cloudOn,screen:A.screen,toxOn:!!u.toxOn,hushHov:u.hushHov,
  gearOn:!!u.gearOn,slides:A.slides,dash:u.dash,hasteUntil:u.hasteUntil,stimUntil:u.stimUntil,overheal:u.overheal,
  isoShield:u.isoShield,dtShieldAt:u.dtShieldAt,driftUntil:u.driftUntil,invulnerableUntil:u.invulnerableUntil,
  pendingTeleport:u.pendingTeleport,ndy:u.ndy,tailwind:u.tailwind,blades:A.blades,bladesActive:!!A.bladesActive,
  reviveAt:u.reviveAt,armor:u.armor,credits:u.credits,recharging:!!A.rechargeAt,used:A.used});
 const effSig=s=>s.effects.map(e=>e.id+':'+e.kind).join(',');
 const nearestOpen=(sim,u,n,maxD=14)=>{const W=sim.world,nodes=W.nav&&W.nav.nodes||[];const out=[];
  for(const p of nodes){const d=Math.hypot(p[0]-u.x,p[2]-u.z);if(d<1||d>maxD)continue;const g=W.ground?W.ground(p[0],p[2],p[1]+1):p[1];if(!Number.isFinite(g))continue;let b=false;try{b=W.blocked(p[0],p[2],.5,g,.2,1.8);}catch(e){}if(b)continue;out.push({x:p[0],z:p[2],d});}
  out.sort((a,b)=>a.d-b.d);const pick=[];for(const p of out){if(pick.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>1.5))pick.push(p);if(pick.length>=n)break;}return pick;};
 // Seed server state for one key (the server unit/team/fixture is the authority; the page gets a fresh round state).
 const prep=(agent,k,sim,room)=>{
  const u=sim.units.find(v=>v.human&&v.name===xe('MP.name'));if(!u)return null;
  const others=sim.units.filter(v=>v!==u);
  for(const b of others)if(!b.human){b.alive=false;b.hp=0;}
  const foe=others.find(v=>v.human&&v.team!==u.team),ally=others.find(v=>v.human&&v.team===u.team);
  if(!foe||!ally){fail(`${agent}: need one human foe and ally (got ${foe&&foe.name} / ${ally&&ally.name})`);return null;}
  mapClose();xe(`(()=>{try{if(J.dr)drEnd();}catch(e){} J.dr=null; try{rsClear();}catch(e){} try{bcClear();}catch(e){} try{cyClear();}catch(e){} J.eq=null; J.abAlt=false; J.ftp=false; return true;})()`);sim.effects.splice(0,sim.effects.length);sim.castEvents.length=0;sim.time=3;sim.buy=0;sim.roundDelay=0;sim.atk=u.team;
  const A=u.ability,K=kits[agent];
  Object.assign(u,{x:u.x,y:u.y||0,z:u.z,vx:0,vy:0,vz:0,look:0,pitch:-0.35,hp:100,armor:0,alive:true,ch:0,weapon:u.primary||u.secondary||'Classic',pendingTeleport:null,
   ndy:null,ndyDead:0,reviveAt:0,dismissUntil:0,empress:false,devour:null,overhealUntil:0,overheal:0,invulnerableUntil:0,driftUntil:0,isoShield:0,dtShieldAt:0,
   headhunter:null,ultWeapon:null,runItBack:null,showstopper:null,gearOn:false,cloudOn:false,toxOn:false,hushHov:null,hasteUntil:0,stimUntil:0,stim:0,revive:0,levUntil:0,air:false});
  Object.assign(ally,{x:u.x,y:u.y||0,z:u.z-3,look:Math.PI,pitch:0,hp:100,alive:true,vx:0,vy:0,vz:0});
  Object.assign(foe,{x:u.x,y:u.y||0,z:u.z-4,look:Math.PI,pitch:0,hp:100,alive:true,vx:0,vy:0,vz:0});
  A.c=Math.max(1,K.mx.c||1);A.q=Math.max(1,K.mx.q||1);A.e=Math.max(1,K.mx.e||1);A.ult=K.u;A.cool={};A.used=0;A.rechargeAt=0;
  delete A.anchor;delete A.marker;delete A.xcut;delete A.gate;delete A.rose;delete A.pit;delete A.cloud;delete A.screen;A.xcutReady=false;A.astral=false;A.stars=5;A.blades=0;A.bladesActive=false;A.slides=1;A.rechargeAt=0;
  u.astralForm=false;u.tailwind=null;u.dash=null;u.pendingTeleport=null;u.ndy=null;
  ally.lastKiller=null;foe.lastKiller=null;u.killAt=0;
  if(agent==='Sage'&&k==='e')u.hp=50;
  if(agent==='Sage'&&k==='x'){ally.alive=false;ally.hp=0;}
  if(agent==='Cypher'&&k==='x'){foe.alive=false;foe.hp=0;foe.x=u.x;foe.z=u.z-4;}
  if(agent==='Clove'&&k==='c'){foe.alive=false;foe.hp=0;foe.lastKiller=u.id;u.killAt=sim.time-1;}
  if(agent==='Clove'&&k==='x'){u.alive=false;u.hp=0;u.ndyDead=sim.time-2;A.ult=K.u;}
  if(agent==='Reyna'&&(k==='q'||k==='e')){if(k==='q')u.hp=40;sim.effects.push({id:++sim.effectSeq,kind:'soul',owner:u.id,team:u.team,p:[u.x,u.y+2,u.z],until:sim.time+3,radius:0});}
  if(agent==='Breach'&&(k==='c'||k==='q')){
   // find a wall a few metres away on the loaded map; aim at it (server breachWall + client local gate both need a wall)
   let best=null;for(let i=0;i<16;i++){const a=i*Math.PI/8,dx=-Math.sin(a),dz=-Math.cos(a);const hit=sim.world.ray([u.x,u.y+1.6,u.z],[dx,0,dz],14);
    if(Number.isFinite(hit)&&hit>1.2&&hit<12){best=a;break;}}
   if(best!==null)u.look=best;u.pitch=0;
  }
  if(agent==='Omen'&&k==='c'){u.pitch=0;const W=sim.world,ns=W.nav&&W.nav.nodes||[];for(const p of ns){const dx=p[0]-u.x,dz=p[2]-u.z,d=Math.hypot(dx,dz);if(d<13.2||d>15)continue;const tx=u.x+dx/d*15,tz=u.z+dz/d*15;const g=W.ground(tx,tz,u.y+2);if(!Number.isFinite(g)||W.blocked(tx,tz,.43,g,1.92))continue;const hit=W.ray([u.x,u.y+1.6,u.z],[dx/d,0,dz/d],15);if(Number.isFinite(hit)&&hit<d)continue;u.look=Math.atan2(-dx,-dz);break;}}
  return {u,A,foe,ally};
 };
 const syncRs=async(u,room)=>{if(simRs(u,room))await step(60);};
 const simRs=(u,room)=>{try{const sim=room.sim;if(sim.roundState){const s=[...room.sessions].find(([w,s])=>s.u===u);if(s)room.send(s[0],{t:'ao',k:'c',ok:true,rs:sim.roundState(u)});return true;}}catch(e){}return false;};
 const t0=Date.now();let equips=0,casts=0,altTests=0,mismatch=0;
 for(const agent of AGENTS){H.setPhase('online '+agent);const tag=agent;
  xe(`J.pick=${JSON.stringify(agent)};MP.name='PageQA';window.xQMap=${JSON.stringify(MAP)};MP.map=${JSON.stringify(MAP)};mpCreate(false,'five')`);
  if(!await until(()=>xe('MP.st')==='room',8000,tag+' room'))break;const code=xe('MP.code');
  join(code,'FoeB','Sova');join(code,'AllyC','Sage');join(code,'AllyD','Omen');
  await until(()=>xe('(MP.room&&MP.room.pl||[]).length')===4,10000,tag+' humans joined');xe('mpStart()');
  if(!await until(()=>xe('MP.st')==='game'&&xe('NET.ready'),20000,tag+' match start'))break;
  const room=cluster.room(code),sim=room.sim,me=()=>sim.units.find(u=>u.human&&u.name===xe('MP.name'));
  if(!me()||me().agent!==agent)fail(`${tag}: server unit agent ${me()&&me().agent}`);
  for(const b of sim.units)if(!b.human){b.alive=false;b.hp=0;}
  sim.buy=0;await step(400);
  if(xe('J.pick')!==agent)fail(`${tag}: page J.pick ${xe('J.pick')}`);
  const names=kits[agent].n,hud0=xe(HUD);['jC','jQ','jE','jX'].forEach((id,i)=>{if(!hud0[id]||hud0[id].n!==names[i])fail(`${tag}: HUD ${id} label ${hud0[id]&&hud0[id].n} != ${names[i]}`);});
  let u=me();
  if(!u){fail(tag+': no server unit');break;}
  // Cast one key through the page UI and return the server before/after snapshots for assertions.
  const castKey=async k=>{
   const ab=k[3].toLowerCase();u=me();if(!u)return null;const P=prep(tag,ab,sim,room);if(!P)return null;const {A,foe,ally}=P;
   if(agent==='Astra'&&(ab==='c'||ab==='q'||ab==='e'||ab==='x')){A.astral=false;u.astralForm=false;A.stars=5;}
   const rs=sim.roundState?sim.roundState(u):null;if(rs){const s=[...room.sessions].find(([w,s])=>s.u===u);if(s)room.send(s[0],{t:'ao',k:'c',ok:true,rs});}
   if(agent==='Omen'&&ab==='x')u.pitch=-0.35; // set by prep only for c
   xe(`player.x=${JSON.stringify(u.x)};player.z=${JSON.stringify(u.z)};player.y=${JSON.stringify(u.y)};yaw=${JSON.stringify(u.look)};pitch=${JSON.stringify(u.pitch)};true`);
   await step(250);
   xe(`player.x=${JSON.stringify(u.x)};player.z=${JSON.stringify(u.z)};player.y=${JSON.stringify(u.y)};player.hp=${u.alive?u.hp:0};true`);
   const pg=()=>xe('({c:J.c|0,q:J.q|0,e:J.e|0,ult:J.ult|0})'),sv=()=>({c:A.c|0,q:A.q|0,e:A.e|0,ult:A.ult|0});
   {const p=pg(),s=sv();if(JSON.stringify(p)!==JSON.stringify(s))fail(`${tag} ${k} before: page ${JSON.stringify(p)} server ${JSON.stringify(s)}`);}
   const before={ab:sv(),eff:effSig(sim),ce:sim.castEvents.length,state:stateOf(u,A)};
   const beforeStr=JSON.stringify(before);
   const pts=nearestOpen(sim,u,4,16);const pAt=(i,fx=0,fz=0)=>{const p=pts[i%Math.max(1,pts.length)];return p?[p.x+(fx||0),p.z+(fz||0)]:[u.x+3*(i+1),u.z-3];};
   let usedMap=null;
   if(agent==='Brimstone'&&ab==='e'){
    usedMap=3;await tap(k,80);if(!xe('XTAC.on'))fail(`${tag} ${k}: Sky Smoke tactical map did not open`);
    for(let i=0;i<Math.min(3,A.e);i++){const q=pAt(i);await mapConfirm(q[0],q[1]);await step(40);}
   }else if(agent==='Clove'&&ab==='e'){
    usedMap=2;await tap(k,80);if(!xe('XTAC.on'))fail(`${tag} ${k}: Ruse tactical map did not open`);
    for(let i=0;i<Math.min(2,A.e);i++){const q=pAt(i);await mapConfirm(q[0],q[1]);await step(40);}
   }else if(agent==='Astra'&&ab==='x'){
    usedMap=2;await tap(k,80);if(!xe('XTAC.on'))fail(`${tag} ${k}: Astral Form did not open`);await step(300); // server enters Astral Form
    await tap(k,80); // second X: Cosmic Divide mode (click both ends)
    const a=pAt(0),b=pAt(1);await mapConfirm(a[0],a[1]);await step(60);await mapConfirm(b[0],b[1]);await step(40);
   }else if(agent==='Astra'&&(ab==='c'||ab==='q'||ab==='e')){
    usedMap='astra';await tap('KeyX',80);if(!xe('XTAC.on'))fail(`${tag} ${ab}: Astral Form did not open`);await step(300);
    const st=pAt(0);await mapConfirm(st[0],st[1]);await step(400); // Star placement from the map -> server row
    await tap(k,80); // arm Gravity Well / Nova Pulse / Nebula on the map
    await mapConfirm(st[0],st[1]);await step(40);
   }else if(agent==='Tejo'&&ab==='e'){
    usedMap=2;await tap(k,80);if(!xe('XTAC.on'))fail(`${tag} ${k}: Guided Salvo map did not open`);
    const a=pAt(0),b=pAt(1);await mapConfirm(a[0],a[1]);await step(40);await mapConfirm(b[0],b[1]);await step(40);
   }else if(agent==='Tejo'&&ab==='x'){
    usedMap=1;await tap(k,80);if(!xe('XTAC.on'))fail(`${tag} ${k}: Armageddon map did not open`);
    const a=pAt(0);await mapConfirm(a[0],a[1]);await step(40);
   }else if(agent==='Omen'&&ab==='x'){
    usedMap=1;A.ult=kits.Omen.u;await syncRs(u,room);await tap(k,80);
    if(!xe('J.ftp'))fail(`${tag} ${k}: From the Shadows minimap pick did not arm`);
    const q=pAt(0);const ok=xe(`okFtsAt(${JSON.stringify(q[0])},${JSON.stringify(q[1])})`);if(!ok)fail(`${tag} ${k}: okFtsAt(${q}) refused`);
   }else{
    await tap(k,100);casts++;
    if(xe('!!(J.eq&&J.eq.st!=="rec")')){equips++;if(JSON.stringify(sv())!==JSON.stringify(before.ab))fail(`${tag} ${k}: equipping spent a server charge`);await eqStep(false);}
   }
   if(agent==='Chamber'&&ab==='q'&&(u.weapon!=='Sheriff'||!u.headhunter||A.q!==before.ab.q-1))fail(`Chamber Q: server holds ${u.weapon} (headhunter ${!!u.headhunter}), charges ${before.ab.q} -> ${A.q}`);
   if(agent==='Chamber'&&ab==='x'){if(u.weapon!=='Operator'||!u.ultWeapon)fail(`Chamber X: server holds ${u.weapon} (ultWeapon ${!!u.ultWeapon}) after the cast`);else if(xe('wName()')!=='Operator')fail(`Chamber X: page holds ${xe('wName()')}`);}
   await step(agent==='Astra'&&ab==='q'?200:(usedMap?700:500));mapClose();
   const s1=sv(),p1=pg();
   if(VERBOSE)console.log(`  ${tag} ${k}: server ${JSON.stringify(before.ab)} -> ${JSON.stringify(s1)} page ${JSON.stringify(p1)} eff ${before.eff.split(',').length} -> ${sim.effects.length} ce ${before.ce} -> ${sim.castEvents.length}`);
   if(JSON.stringify(p1)!==JSON.stringify(s1)){mismatch++;fail(`${tag} ${k}: page charges ${JSON.stringify(p1)} != server ${JSON.stringify(s1)}`);}
   const afterStr=JSON.stringify({ab:s1,eff:effSig(sim),ce:sim.castEvents.length,state:stateOf(u,A)});
   if(afterStr===beforeStr)fail(`${tag} ${k}: no real server state/effect change (cast rejected or no effect)`);
   else{
    const real=(sim.castEvents.length>before.ce)||sim.effects.length!==before.eff.split(',').filter(Boolean).length||JSON.stringify(s1)!==JSON.stringify(before.ab)||stateOf(u,A)!==before.state;
    if(!real)fail(`${tag} ${k}: server change is not a cast/effect/resource/state change`);
   }
   if(agent==='Brimstone'&&ab==='e'){const sm=sim.effects.filter(e=>e.kind==='smoke');if(sm.length!==3)fail(`${tag} ${k}: map smokes ${sm.length} != 3`);}
   if(agent==='Clove'&&ab==='e'){const ru=sim.effects.filter(e=>e.kind==='ruse');if(ru.length!==2)fail(`${tag} ${k}: map ruses ${ru.length} != 2`);}
   if(agent==='Astra'&&ab==='x'){if(!sim.effects.some(e=>e.kind==='divide'))fail(`${tag} ${k}: Cosmic Divide row missing`);}
   if(agent==='Astra'&&(ab==='c'||ab==='q'||ab==='e')){const kd={c:'gwell',q:'nova',e:'smoke'}[ab];if(!sim.effects.some(e=>e.kind===kd&&e.owner===u.id))fail(`${tag} ${k}: star activation effect ${kd} missing`);}
   if(agent==='Omen'&&ab==='x'){if(!u.pendingTeleport||u.pendingTeleport.kind!=='shadows')fail(`${tag} ${k}: Omen shadows pending missing`);}
   const hud=xe(HUD);for(const id in hud){const h=hud[id];if(h&&/NaN|undefined|null|Infinity/.test(String(h.t)+String(h.n)))fail(`${tag} ${k}: HUD ${id} "${h.n}" / "${h.t}"`);}
   for(const [id,kk] of [['jC','c'],['jQ','q'],['jE','e']]){const h=hud[id];if(h&&h.on!==null&&h.on!==Math.min(4,p1[kk]))fail(`${tag} ${k}: HUD ${id} pips ${h.on} for ${kk}=${p1[kk]}`);}
   const bad=xe(NANJ);if(bad.length)fail(`${tag} ${k}: non-finite ${bad.slice(0,5).join(', ')}`);
   return {u,A};
  };
  for(const k of ['KeyC','KeyQ','KeyE','KeyX']){
   await castKey(k);
   if(H.errors.length>errs0||H.xErrCalls.length>x0)break;
  }
  // ALT modes online: right mouse held while pressing the key must reach the server as m.alt and change the alt effect/state.
  const ALT={Miks:'KeyC',Neon:'KeyE',Iso:'KeyC',Waylay:'KeyQ',Yoru:'KeyC','KAY/O':'KeyQ'};
  if(ALT[agent]){
   const k=ALT[agent],ab=k[3].toLowerCase();const {A}=prep(tag,ab,sim,room)||{};u=me();
   if(u&&A){
    if(agent==='Neon'){u.gearOn=true;A.slides=1;}
    if(agent==='Waylay'||agent==='Neon'){const p=nearestOpen(sim,u,1,12)[0];if(p){const a=Math.atan2(-(p.x-u.x),-(p.z-u.z));u.look=a;xe(`yaw=${a};true`);}}
    const rs=sim.roundState?sim.roundState(u):null;if(rs){const s=[...room.sessions].find(([w,s])=>s.u===u);if(s)room.send(s[0],{t:'ao',k:'c',ok:true,rs});}
    await step(250);
    const b={eff:effSig(sim),ce:sim.castEvents.length,state:stateOf(u,A)};
    mouse(2,true);await step(40);const tKey=sim.time;await tap(k,100);
    const mid={dash:!!u.dash,gearOn:!!u.gearOn,slides:A.slides,flash:(()=>{const e=sim.effects.filter(x=>x.kind==='flash').pop();return e?e.at-tKey:null;})()};
    mouse(2,false);
    if(xe('!!(J.eq&&J.eq.st!=="rec")'))await eqStep(true);
    await step(500);
    const a={eff:effSig(sim),ce:sim.castEvents.length,state:stateOf(u,A)};
    if(JSON.stringify(a)===JSON.stringify(b))fail(`${tag} ${k} ALT: server did not cast the alt mode`);
    if(agent==='Miks'){const e=sim.effects.filter(x=>x.kind==='mpulse').pop();if(!e||e.heal!==true)fail(`${tag} ALT: Miks heal row missing`);}
    if(agent==='Neon'){if(mid.gearOn||mid.slides!==0||!mid.dash)fail(`${tag} ALT: Neon slide state (gearOn ${mid.gearOn}, slides ${mid.slides}, dash ${mid.dash})`);}
    if(agent==='Iso'){const e=sim.effects.filter(x=>x.kind==='conting').pop();if(!e||Math.abs(e.speed-3)>.01)fail(`${tag} ALT: Iso half-speed wall ${e&&e.speed}`);}
    if(agent==='Waylay'){if(!mid.dash)fail(`${tag} ALT: Waylay dash missing`);}
    if(agent==='Yoru'){const e=sim.effects.filter(x=>x.kind==='decoy').pop();if(!e||e.speed!==0||e.still!==1)fail(`${tag} ALT: Yoru silent echo ${e&&e.speed}/${e&&e.still}`);}
    if(agent==='KAY/O'){const e=sim.effects.filter(x=>x.kind==='flash').pop();if(!e||!(mid.flash>=.95&&mid.flash<1.25))fail(`${tag} ALT: KAY/O delayed flash ${e&&mid.flash}`);}
    altTests++;
   }
  }
  await step(2000);
  const r0=sim.round;sim.roundDelay=0;sim.finishRound(0,'QA');await until(()=>sim.round>r0&&sim.phase==='game',30000,tag+' next round');await step(800);
  const lists=xe(`(()=>{const o={};for(const k of ["smokes","walls","zones","orbs","arrows","fx"])if(J[k]&&J[k].length)o[k]=J[k].length;if(J.dr)o.dr=1;if(J.bsOn)o.bsOn=1;if(J.om)o.om=1;if(J.ftp)o.ftp=1;return o;})()`);
  if(sim.buy>0&&Object.keys(lists).length)fail(`${tag}: local effects survived the round reset ${JSON.stringify(lists)}`);
  {const uu=me();if(uu){const A=uu.ability,s={c:A.c|0,q:A.q|0,e:A.e|0,ult:A.ult|0},p=xe('({c:J.c|0,q:J.q|0,e:J.e|0,ult:J.ult|0})');if(JSON.stringify(s)!==JSON.stringify(p))fail(`${tag}: after the round reset page ${JSON.stringify(p)} != server ${JSON.stringify(s)}`);}}
  const hud1=xe(HUD);['jC','jQ','jE','jX'].forEach((id,i)=>{if(!hud1[id]||hud1[id].n!==names[i])fail(`${tag}: HUD ${id} label after reset ${hud1[id]&&hud1[id].n}`);});
  if(H.errors.length>errs0||H.xErrCalls.length>x0){fail(`${tag}: page exceptions ${JSON.stringify({e:H.errors.slice(errs0,errs0+4),x:H.xErrCalls.slice(x0,x0+4)})}`);}
  for(const h of humans.splice(0))try{h.leave();}catch(e){}
  xe('mpReset()');await step(500);xe('try{toLobby()}catch(e){}');await step(200);
 }
 // Cast pipeline online (unchanged from earlier phases): two dashes cast straight from presses, each one animation.
 {const mover=xe('Object.keys(KITS).find(a=>ABI_M[a]&&ABI_M[a][1]==="dash"&&ABI_M[a][2]==="dash"&&(XAB_INST[a]||"").length>0)');
  if(!mover)fail('pipeline: no movement kit');else{H.setPhase('online pipeline');
  xe(`J.pick=${JSON.stringify(mover)};MP.name='PageQA';window.xQMap=${JSON.stringify(MAP)};MP.map=${JSON.stringify(MAP)};mpCreate(false,'five')`);
  if(await until(()=>xe('MP.st')==='room',8000,'pipeline room')){const code=xe('MP.code');join(code,'FoeB','Sova');await until(()=>xe('(MP.room&&MP.room.pl||[]).length')===2,8000,'pipeline joined');xe('mpStart()');
   if(await until(()=>xe('MP.st')==='game'&&xe('NET.ready'),20000,'pipeline start')){const room=cluster.room(code),sim=room.sim,u=sim.units.find(v=>v.human&&v.name===xe('MP.name'));sim.buy=0;await step(400);
    for(const b of sim.units)if(!b.human){b.alive=false;b.hp=0;}
    const A=u.ability;A.q=1;A.e=1;A.cool={};const rs=sim.roundState(u);room.send([...room.sessions].find(([w,s])=>s.u===u)[0],{t:'ao',k:'c',ok:true,rs});await step(300);
    xe('window.__pc=0;{const s=xCaStart;xCaStart=function(){__pc++;return s.apply(this,arguments);};}toast.textContent="";true');const n0=xe('XABC.n.press');
    await tap('KeyQ',50);await tap('KeyE',50);await step(600);
    if(!(A.q===0&&A.e===0))fail(`pipeline: server cast both slots (q ${A.q} e ${A.e})`);if(xe('__pc')!==2)fail(`pipeline: two server casts 50 ms apart -> two cast animations (got ${xe('__pc')})`);
    if(xe('XABC.n.press')-n0!==2)fail('pipeline: both presses tracked');if(xe('XABC.pend.length')!==0)fail('pipeline: every request answered ('+xe('XABC.pend.length')+' pending)');
    await step(1200);xe('toast.textContent="";__pc=0;true');await tap('KeyQ',50);await step(500);
    if(!/no charges left/.test(xe('toast.textContent')))fail('pipeline: empty slot refused with its reason: "'+xe('toast.textContent')+'"');if(xe('__pc')!==0)fail('pipeline: no animation for a refused cast (or it was cut) '+xe('__pc')+' '+xe('XCA.on'));
    if(xe('XABC.pend.length')!==0)fail('pipeline: refusal answered');}}
  for(const h of humans.splice(0))try{h.leave();}catch(e){}xe('mpReset()');await step(500);xe('try{toLobby()}catch(e){}');await step(200);}}
 const needEquip=AGENTS.some(a=>!['Astra','Brimstone','Clove','Harbor','Miks','Viper','Hush','Iso','Neon','Waylay','Yoru','Fade','Gekko','KAY/O','Tejo','Deadlock','Veto','Vyse'].includes(a));if(needEquip&&!equips)fail('no ability press equipped (equip-then-fire flow missing)');
 if(fails.length){console.error(fails.slice(0,60).join('\n'));process.exit(1);}
 console.log(`Online client abilities (page <-> in-process server, ${MAP}): ${AGENTS.length} agents x C/Q/E/X (${casts} casts, ${equips} equip -> FIRE, ${altTests} ALT modes): every key changed real server state/effects, page charges equal the server's after every cast and after the round reset, HUD labels / pips consistent, no NaN, local effects cleared at round start, no page exceptions (${((Date.now()-t0)/1000).toFixed(0)} s)`);
 process.exit(0);
})().catch(e=>{console.error(e);console.error(JSON.stringify(H.errors.slice(0,8)));process.exit(1);});
