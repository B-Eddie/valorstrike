// Chamber Q (Headhunter) -> E (Rendezvous) -> click, offline + touch + online real server; plus the same overlap for
// Trademark, Tour De Force, Raze Showstopper, a normal gun and Sova's dart bow, and E -> Q / right click.
// Regression: the left click fired the equipped Headhunter (rsFire / bcFire ran before the equipped-ability shoot wrapper)
// instead of placing the anchor. A placement / cast in hand now owns FIRE and ALT FIRE; Headhunter is put away when E / C
// starts (offline equip flow and server), so the click places the anchor, no shot is fired, and the weapon returns.
//   node work/test_chamber_place_fire.cjs
const assert=require('assert/strict');
const {boot}=require('./page_harness.cjs');

function advFor(H){return async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t));await new Promise(r=>setImmediate(r));}};}

async function offlineDesktop(){
 const H=boot({real3:true,seed:3}),xe=H.xe,adv=advFor(H),e0=H.errors.length;
 const tap=async(code,ms=60)=>{H.key(code,true);await adv(ms);H.key(code,false);await adv(60);};
 const click=async(b=0)=>{H.mouse(b,true);await adv(50);H.mouse(b,false);await adv(60);};
 xe('J.pick="Chamber";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true');await adv(400);
 xe('FV.buy=0;true');await adv(300);
 assert.ok(xe('running&&mode==="five"'),'offline match started');
 xe('for(const b of bots)b.nt=true;for(const a of allies)a.nt=true;window.__gf=[];{const g=gFire;gFire=function(d,w){window.__gf.push(w);return g.apply(this,arguments);};}document.pointerLockElement=renderer.domElement;player.hp=100;pitch=-0.35;true');
 const reset=(extra='')=>xe(`J.pick="Chamber";J.eq=null;if(BC.an){scene.remove(BC.an.m);BC.an=null;}if(BC.rdv){scene.remove(BC.rdv.m);BC.rdv=null;}BC.eq="";BC.cd=0;BC.rdv=null;J.q=3;J.cd.q=0;J.e=1;J.cd.e=0;J.c=1;J.cd.c=0;J.ult=0;BC.td=0;BC.tm.length=0;RS.ss=0;RS.ssd=0;RS.pj.length=0;window.__gf.length=0;player.hp=100;${extra}true`);

 // 1. Q -> E -> left click: no Headhunter shot, anchor placed, Headhunter holstered.
 reset();await tap('KeyQ');await adv(400);
 assert.deepEqual(JSON.parse(JSON.stringify(xe('({q:J.q,eq:BC.eq,jeq:J.eq})'))),{q:3,eq:'hp',jeq:null},'after Q: Headhunter out');
 await tap('KeyE');
 assert.ok(xe('J.eq&&J.eq.k==="e"&&BC.eq===""'),'E starts Rendezvous placement and puts the Headhunter away');
 await adv(950);assert.equal(xe('J.eq&&J.eq.st'),'ready','Rendezvous ready');
 await click();await adv(500);
 assert.equal(xe('J.q'),3,'the placement click spent no Headhunter round');
 assert.deepEqual(JSON.parse(JSON.stringify(xe('window.__gf'))),[],'no Headhunter / gun shot fired on the placement click');
 assert.ok(xe('!!BC.an'),'Rendezvous anchor is placed');
 assert.equal(xe('BC.eq'),'','Headhunter stays holstered after placing');
 await adv(700);assert.equal(xe('J.eq'),null,'placement equips the weapon again after the throw');

 // 2. Q -> E -> right click places the anchor too, no shot.
 reset();await tap('KeyQ');await adv(400);await tap('KeyE');await adv(950);await click(2);await adv(500);
 assert.equal(xe('J.q'),3,'right click spent no Headhunter round');assert.deepEqual(JSON.parse(JSON.stringify(xe('window.__gf'))),[],'right click fired no weapon');assert.ok(xe('!!BC.an'),'right click placed the anchor');

 // 3. Q -> E -> click during the draw is buffered: still no shot; anchor appears once ready.
 reset();await tap('KeyQ');await adv(400);await tap('KeyE');await adv(90);
 assert.ok(xe('J.eq&&J.eq.k==="e"&&J.eq.st==="draw"'),'still drawing Rendezvous');
 await click();await adv(1100);
 assert.equal(xe('J.q'),3,'buffered placement click spent no Headhunter round');assert.deepEqual(JSON.parse(JSON.stringify(xe('window.__gf'))),[],'buffered placement click fired no weapon');assert.ok(xe('!!BC.an'),'buffered placement click placed the anchor');

 // 4. E -> Q -> click: Q cancels the placement, Headhunter is out and fires.
 reset();await tap('KeyE');await adv(950);assert.equal(xe('J.eq&&J.eq.k'),'e','Rendezvous in hand');await tap('KeyQ');await adv(500);
 assert.equal(xe('J.eq'),null,'Q cancels Rendezvous placement');assert.equal(xe('BC.eq'),'hp','Q equips Headhunter');assert.ok(!xe('BC.an'),'no anchor placed');
 await click();await adv(300);
 assert.equal(xe('J.q'),2,'E then Q then click fires Headhunter');assert.ok(xe('window.__gf').includes('Sheriff'),'E then Q click is a Headhunter shot');assert.ok(!xe('BC.an'),'no anchor placed');

 // 5. Q -> C -> click: Trademark placed, no Headhunter shot.
 reset();await tap('KeyQ');await adv(400);await tap('KeyC');await adv(1100);
 assert.ok(xe('J.eq&&J.eq.k==="c"&&J.eq.st==="ready"&&BC.eq===""'),'Trademark ready with Headhunter stowed');await click();await adv(500);
 assert.equal(xe('J.q'),3,'Trademark click spent no Headhunter round');assert.deepEqual(JSON.parse(JSON.stringify(xe('window.__gf'))),[],'Trademark click fired no weapon');assert.equal(xe('BC.tm.length'),1,'Trademark placed');assert.equal(xe('J.c'),0,'Trademark charge spent');assert.equal(xe('BC.eq'),'','Headhunter stays holstered after Trademark');

 // 6. Tour De Force equipped -> E -> click: no Operator shot, anchor placed.
 reset('BC.eq="sn";BC.td=5;BC.cd=0;');await tap('KeyE');await adv(950);await click();await adv(500);
 assert.equal(xe('BC.td'),5,'Tour De Force round not spent');assert.equal(xe('J.q'),3,'Headhunter rounds untouched');assert.deepEqual(JSON.parse(JSON.stringify(xe('window.__gf'))),[],'no Tour De Force shot');assert.ok(xe('!!BC.an'),'anchor placed under Tour De Force');

 // 7. Raze Showstopper active -> E -> click: Paint Shells cast, no rocket.
 reset('J.pick="Raze";J.q=2;J.e=1;J.cd.e=0;RS.ss=1;RS.ssd=0;RS.sst=10;');await tap('KeyE');await adv(900);
 assert.ok(xe('J.eq&&J.eq.k==="e"&&J.eq.st==="ready"'),'Paint Shells ready under Showstopper');await click();await adv(400);
 assert.equal(xe('J.e'),0,'Paint Shells cast (charge spent)');assert.equal(xe('RS.ss'),1,'Showstopper still held');assert.equal(xe('RS.ssd'),0,'Showstopper still ready');
 const pj=JSON.parse(JSON.stringify(xe('RS.pj.map(o=>o.kind)')));assert.ok(pj.includes('nade')&&!pj.includes('rocket'),'Paint Shells thrown, no rocket: '+JSON.stringify(pj));assert.deepEqual(JSON.parse(JSON.stringify(xe('window.__gf'))),[],'no gun fire on Raze placement click');

 // 8. Normal gun -> E -> click: ammo unchanged, anchor placed.
 reset();const a0=xe('ammo');await tap('KeyE');await adv(950);await click();await adv(500);
 assert.equal(xe('ammo'),a0,'the placement click fired no normal-gun round');assert.deepEqual(JSON.parse(JSON.stringify(xe('window.__gf'))),[],'no gun shot');assert.ok(xe('!!BC.an'),'anchor placed with the gun out');

 // 9. Sova dart bow (held cast) -> click/release fires the dart, never the gun.
 reset('J.pick="Sova";J.q=2;J.cd.q=0;J.c=1;J.cd.c=0;J.e=1;J.cd.e=0;');await tap('KeyE');await adv(950);
 assert.ok(xe('J.eq&&J.eq.k==="e"&&J.eq.st==="ready"'),'Sova Recon Bolt bow ready');H.mouse(0,true);await adv(180);H.mouse(0,false);await adv(700);
 assert.equal(xe('J.e'),0,'Sova dart cast on release');assert.deepEqual(JSON.parse(JSON.stringify(xe('window.__gf'))),[],'Sova dart click fired no gun');

 assert.equal(H.errors.length,e0,'offline page errors: '+JSON.stringify(H.errors.slice(0,3).map(e=>String(e&&e.stack||e).slice(0,300))));
 return 9;
}

async function offlineTouch(){
 const H=boot({real3:true,seed:3,coarse:true}),xe=H.xe,adv=advFor(H),e0=H.errors.length;
 const T=()=>H.$('xT');
 const pd=(el,id,x=600,y=200)=>H.dispatch(el,H.mkEvent('pointerdown',{pointerId:id,clientX:x,clientY:y,pointerType:'touch'}));
 const pu=id=>H.dispatch(T(),H.mkEvent('pointerup',{pointerId:id,pointerType:'touch'}));
 const tapT=async(k,id)=>{const b=H.doc.querySelector(`#xT .tb[data-k="${k}"]`);assert.ok(b,'touch button '+k);pd(b,id);await adv(70);pu(id);await adv(80);};
 xe('J.pick="Chamber";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true');await adv(500);
 xe('FV.buy=0;true');await adv(300);
 assert.ok(xe('running&&xTouch'),'touch match started');
 xe('for(const b of bots)b.nt=true;for(const a of allies)a.nt=true;window.__gf=[];{const g=gFire;gFire=function(d,w){window.__gf.push(w);return g.apply(this,arguments);};}player.hp=100;pitch=-0.35;J.q=3;J.cd.q=0;J.e=1;J.cd.e=0;BC.eq="";BC.an=null;BC.cd=0;true');
 await tapT('q',1);await adv(400);
 assert.ok(xe('J.q===3&&BC.eq==="hp"'),'touch Q equips Headhunter');
 await tapT('e',2);await adv(950);
 assert.ok(xe('J.eq&&J.eq.k==="e"&&J.eq.st==="ready"&&BC.eq===""'),'touch E ready and Headhunter stowed');
 await tapT('fire',3);await adv(500);
 assert.equal(xe('J.q'),3,'touch placement click spent no Headhunter round');assert.deepEqual(JSON.parse(JSON.stringify(xe('window.__gf'))),[],'touch placement click fired no weapon');assert.ok(xe('!!BC.an'),'touch click placed the anchor');
 // touch ALT FIRE (zoom) while placing also places, no shot
 xe('if(BC.an){scene.remove(BC.an.m);BC.an=null;}J.eq=null;BC.eq="";BC.cd=0;J.q=3;J.cd.q=0;J.e=1;J.cd.e=0;window.__gf.length=0;player.hp=100;true');
 await tapT('q',4);await adv(400);await tapT('e',5);await adv(950);await tapT('zoom',6);await adv(500);
 assert.equal(xe('J.q'),3,'touch ALT FIRE spent no Headhunter round');assert.deepEqual(JSON.parse(JSON.stringify(xe('window.__gf'))),[],'touch ALT FIRE fired no weapon');assert.ok(xe('!!BC.an'),'touch ALT FIRE placed the anchor');
 assert.equal(H.errors.length,e0,'touch page errors: '+JSON.stringify(H.errors.slice(0,3).map(e=>String(e&&e.stack||e).slice(0,300))));
 return 2;
}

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
 const pumpEq=async(stop)=>{for(let i=0;i<80&&xe('!!J.eq')&&xe('J.eq.st')!==stop;i++){xe('try{xEqTick(0.05);xInstTick(0.05);}catch(e){xErr(e)}true');await step(20);}};
 const pumpClear=async()=>{for(let i=0;i<80&&xe('!!J.eq');i++){xe('try{xEqTick(0.05);xInstTick(0.05);}catch(e){xErr(e)}true');await step(20);}};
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
 let fired=0;const fire0=sim.fire.bind(sim);sim.fire=function(z){if(z===u)fired++;return fire0(z);};
 const sync=async()=>{const s=[...room.sessions].find(([w,s])=>s.u===u);if(s)room.send(s[0],{t:'ao',k:'c',ok:true,rs:sim.roundState(u)});await step(150);};
 const resetOnline=async()=>{
  u=me();u.ability.c=1;u.ability.q=3;u.ability.e=1;if(u.ability.cool){u.ability.cool.c=0;u.ability.cool.q=0;u.ability.cool.e=0;}
  u.ability.anchor=null;u.pendingTeleport=null;u.headhunter=null;u.fireAt=0;u.reloadAt=0;u.alive=true;u.hp=100;
  u.primary=null;u.weapon='Classic';u.ammo=12;u.reserve=36;u.secondary='Classic';if(u.inventory)u.inventory={Classic:12};
  sim.effects=sim.effects.filter(e=>e.kind!=='rdvanchor');fired=0;
  xe('J.eq=null;if(BC.an){scene.remove(BC.an.m);BC.an=null;}if(BC.rdv){scene.remove(BC.rdv.m);BC.rdv=null;}BC.eq="";BC.cd=0;BC.rdv=null;if(BC.tm)BC.tm.length=0;J.cd.e=0;J.cd.q=0;J.cd.c=0;player.hp=100;pitch=-0.35;true');
  await sync();
 };
 // 1. Online Q -> E -> click: server places the anchor, Headhunter holstered, no shot, weapon back.
 await resetOnline();await tap('KeyQ');await step(450);
 assert.ok(u.headhunter&&u.weapon==='Sheriff','online Q equips the Headhunter');assert.equal(xe('BC.eq'),'hp','page shows Headhunter out');
 const qbefore=xe('J.q');
 await tap('KeyE');await pumpEq('ready');
 assert.ok(xe('J.eq&&J.eq.k==="e"&&J.eq.st==="ready"'),'online Rendezvous ready');
 await click(0);await pumpClear();await step(450);
 assert.equal(fired,0,'online placement click fired no Headhunter shot');
 assert.equal(u.headhunter,null,'server Headhunter holstered by the placement');assert.equal(u.weapon,'Classic','server weapon restored');assert.equal(u.ammo,12,'server saved ammo restored');
 assert.ok(Array.isArray(u.ability.anchor),'server anchor placed');assert.ok(sim.effects.some(e=>e.kind==='rdvanchor'&&e.owner===u.id),'server rdvanchor effect placed');
 assert.equal(xe('J.q'),qbefore,'page Headhunter rounds unchanged');assert.equal(xe('BC.eq'),'','page Headhunter holstered');assert.ok(xe('!!BC.an'),'page anchor synced');
 assert.equal(xe('J.eq'),null,'online equip flow finishes after the server cast');
 const anchor0=JSON.stringify(u.ability.anchor);await click(0);await step(450);
 assert.equal(fired,1,'next click after placing fires the restored weapon');assert.equal(u.ammo,11,'restored Classic spent one round');assert.ok(!u.pendingTeleport,'next click did not recast Rendezvous');assert.equal(JSON.stringify(u.ability.anchor),anchor0,'anchor kept');
 // 2. Online Q -> E -> right click: anchor placed, no shot.
 await resetOnline();await tap('KeyQ');await step(450);assert.ok(u.headhunter,'online Q Headhunter again');
 await tap('KeyE');await pumpEq('ready');await click(2);await pumpClear();await step(450);
 assert.equal(fired,0,'online right-click placement fired no shot');assert.equal(u.headhunter,null,'online right-click holstered Headhunter');assert.equal(u.weapon,'Classic','online right-click restored weapon');assert.ok(Array.isArray(u.ability.anchor),'online right-click placed the anchor');
 assert.equal(xe('J.eq'),null,'online right-click equip flow finishes');
 // 3. Online E -> Q -> click: Q cancels placement, Headhunter equips and fires.
 await resetOnline();await tap('KeyE');await step(150);assert.ok(xe('J.eq&&J.eq.k==="e"'),'online E drawing');await tap('KeyQ');await step(500);
 assert.ok(!Array.isArray(u.ability.anchor),'online E then Q placed no anchor');assert.ok(u.headhunter&&u.weapon==='Sheriff','online E then Q equips Headhunter');assert.equal(xe('J.eq'),null,'online Q cancels the placement draw');
 await click(0);await step(350);
 assert.equal(fired,1,'online E then Q then click fires Headhunter');assert.ok(u.headhunter,'Headhunter still out after one shot');
 assert.equal(H.errors.length,e0,'online page errors: '+JSON.stringify(H.errors.slice(0,3).map(e=>String(e&&e.stack||e).slice(0,300))));assert.equal(H.xErrCalls.length,x0,'online xErr calls');
 for(const h of humans){try{h.socket&&h.socket.close&&h.socket.close();}catch(e){}}
 return 3;
}

(async()=>{
 const a=await offlineDesktop(),b=await offlineTouch(),c=await online();
 console.log(`test_chamber_place_fire: PASS (offline desktop ${a} checks, touch ${b} checks, online real server ${c} flows: Q->E->click and Q->E->right-click place the anchor with 0 shots, E->Q fires Headhunter, weapon returns)`);
 process.exit(0);
})().catch(e=>{console.error(e&&e.stack||e);process.exit(1);});
