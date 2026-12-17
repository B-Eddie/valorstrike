// Online frame-time measurement in the repo's in-process online harness (work/page_harness.cjs + server/tools/local-cluster.mjs),
// real page code + real server room on a virtual clock (renderer is the harness stub, so ms are client JS per frame).
// Same phases as measure_offline.cjs: idle, server-delivered damage, all 30 agents x C/Q/E/X server casts synced to the page.
//   node work/perf_lag/measure_online_harness.cjs before|after
const fs = require('fs'), path = require('path');
const { boot } = require('../page_harness.cjs');
const ROOT = path.join(__dirname, '..', '..');
const TAG = process.argv[2] || 'run';
const AGENTS = ["Jett", "Phoenix", "Sova", "Sage", "Reyna", "Omen", "Killjoy", "Raze", "Breach", "Skye", "Chamber", "Cypher", "Iso", "Neon", "Yoru", "Waylay", "Hush", "Fade", "Gekko", "KAY/O", "Tejo", "Brimstone", "Viper", "Astra", "Harbor", "Clove", "Miks", "Deadlock", "Vyse", "Veto"];
const KITS = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'src', 'kits.json'), 'utf8'));
const stats = a => { const s = [...a].sort((x, y) => x - y), q = p => s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2) : null; return { n: a.length, mean: +(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(2), p50: q(.5), p95: q(.95), p99: q(.99), max: s.length ? +s[s.length - 1].toFixed(2) : null, over33: a.filter(x => x > 33.4).length }; };
(async () => {
  const H = boot({ seed: 5 }); const xe = H.xe;
  const { localCluster } = await import('../../server/tools/local-cluster.mjs');
  const cluster = await localCluster({ env: { ALLOW_LOCAL_ORIGIN: 'true', ENABLE_SPIKE: 'true' } });
  const codes = new Set(); let pending = 0;
  const settle = async () => { const end = Date.now() + 60000; const busy = () => pending > 0 || [...codes].some(c => { const r = cluster.room(c); return r && [...r.sessions.values()].some(s => s.authenticating && !s.u); }); while (busy() && Date.now() < end) await new Promise(r => setTimeout(r, 1)); };
  class WS {
    constructor(url) { const q = Object.fromEntries(new URL(url.replace(/^ws/, 'http')).searchParams); this.readyState = 0; const api = cluster.connect(q); this.api = api; pending++; let settled = false; const done = () => { if (!settled) { settled = true; pending--; } }; if (q.code) codes.add(q.code);
      api.on('open', () => { done(); this.readyState = 1; this.onopen && this.onopen({}); }); api.on('message', m => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data: JSON.stringify(m) }); });
      api.on('close', e => { if (this.readyState === 3) return; this.readyState = 3; this.onclose && this.onclose({ code: e.code, reason: e.reason }); }); api.on('error', () => { done(); this.readyState = 3; }); }
    send(d) { if (this.readyState !== 1) throw Error('send on closed socket'); this.api.send(d); }
    close() { if (this.readyState === 3) return; this.readyState = 2; try { this.api.close(); } catch (e) { } }
  }
  WS.OPEN = 1; H.win.WebSocket = WS;
  const f0 = H.win.fetch; H.win.fetch = function (u) { u = String(u); if (/\/health$/.test(u)) return cluster.fetch('/health'); return f0(u); };
  H.win.__ls = new Map(); H.win.__ls.getItem = k => H.win.__ls.has(k) ? H.win.__ls.get(k) : null; H.win.__ls.setItem = (k, v) => H.win.__ls.set(k, String(v)); H.win.__ls.removeItem = k => H.win.__ls.delete(k);
  xe('nmEnsure=function(){return Promise.resolve(null);};window.xvAgentsReady=xvAgentsReady=function(){return Promise.resolve([]);};xvPreloadAgents=function(){};true');
  const R = { tag: TAG, phases: {}, casts: [], errors: [] };
  const step = async ms => { for (let t = 0; t < ms; t += 50) { if (xe('MP.code')) codes.add(xe('MP.code')); await settle(); await cluster.advance(50); H.advance(50); } };
  const until = async (c, ms, w) => { for (let t = 0; t < ms; t += 50) { if (c()) return; await step(50); } throw Error('timed out: ' + w); };
  xe("MP.name='PerfQA';J.pick='Jett';window.xQMap='ascent';MP.map='ascent';mpCreate(false,'five');true");
  await until(() => xe('MP.st') === 'room' && xe('NET.host') === true, 30000, 'room');
  const code = xe('MP.code'); R.code = code;
  xe('mpStart();1');
  await until(() => xe('MP.st') === 'game' && xe('NET.ready'), 60000, 'game');
  await step(1200);
  const sim = c => cluster.room(c).sim;
  const oneFrame = async (dt = 1000 / 60) => { await settle(); await cluster.advance(dt); const t = process.hrtime.bigint(); H.frameMs(dt); return Number(process.hrtime.bigint() - t) / 1e6; };
  const runFrames = async (n) => { const a = []; for (let i = 0; i < n; i++) a.push(await oneFrame()); return a; };
  // idle
  const idle = await runFrames(360); R.phases.idle = { stats: stats(idle) }; R.frames = { idle };
  console.log('idle', JSON.stringify(R.phases.idle.stats));
  // damage: server applyHit to the human every 160 ms while the page fires at a placed frozen enemy
  {
    const s = sim(code); s.bot = function () { }; s.think = function () { return true; }; s.buy = 0; s.remaining = 900;
    const me = s.units.find(u => u.human); me.alive = true; me.hp = 100; me.armor = 50;
    const en = s.units.filter(u => !u.human && u.team !== me.team); const fx = -Math.sin(me.look), fz = -Math.cos(me.look);
    en.forEach((b, i) => { b.alive = true; b.hp = 100; b.x = me.x + fx * (7 + 2 * i); b.z = me.z + fz * (7 + 2 * i); b.y = me.y; b.armor = 0; b.protectedUntil = 0; });
    xe('player.hp=100;fireHeld=true;1');
    const fr = []; let hitN = 0;
    for (let i = 0; i < 480; i++) {
      if (i % 10 === 0) { try { me.alive = true; me.hp = 100; me.armor = 50; me.protectedUntil = 0; const foe = en[0]; if (foe) { foe.alive = true; foe.hp = 100; foe.protectedUntil = 0; const o = [foe.x, foe.y + 1.6, foe.z], dx = me.x - foe.x, dy = (me.y + 1.2) - (foe.y + 1.6), dz = me.z - foe.z, L = Math.hypot(dx, dy, dz) || 1, d = [dx / L, dy / L, dz / L]; s.applyHit(foe, me, 'body', 24, o, d, Math.max(1, L - 0.4), 999, {}); hitN++; } } catch (e) { } }
      fr.push(await oneFrame());
    }
    xe('fireHeld=false;1');
    R.phases.damage = { stats: stats(fr), extra: { hits: hitN } }; R.frames.damage = fr;
    console.log('damage', JSON.stringify(R.phases.damage.stats), 'hits', hitN);
  }
  // abilities: every agent x C/Q/E/X; server prep + cast, client frames while the row/effects replicate
  const prepBody = (a, k) => `{const s=sim(${JSON.stringify(code)});s.buy=0;s.remaining=900;const K=${JSON.stringify(KITS[a])};const u=s.units.find(v=>v.human);const others=s.units.filter(v=>v!==u);const foe=others.find(v=>v.team!==u.team),ally=others.find(v=>v.team===u.team);
   const W=s.world;const nodes=W.nav&&W.nav.nodes||[];const ground=(x,z,y0)=>{try{const g=W.ground?W.ground(x,z,y0):y0;return Number.isFinite(g)?g:y0;}catch(e){return y0;}};
   function open(x,z,y0){const out=[];for(const p of nodes){const d=Math.hypot(p[0]-x,p[2]-z);if(d<1.2||d>36)continue;const gy=ground(p[0],p[2],y0);if(Math.abs(gy-(p[1]||gy))>3)continue;let b=false;try{b=W.blocked(p[0],p[2],.5,gy,.2,1.8);}catch(e){}if(!b)out.push({x:p[0],y:gy,z:p[2],d});}out.sort((A,B)=>A.d-B.d);return out;}
   const o=open(u.x,u.z,u.y||0);const p0=o[0]||{x:u.x+2,y:u.y||0,z:u.z-2,d:2};u.agent=${JSON.stringify(a)};s.effects.splice(0,s.effects.length);s.castEvents.length=0;s.time=Math.max(s.time,3);s.roundDelay=0;
   Object.assign(u,{x:u.x,y:u.y||0,z:u.z,vx:0,vy:0,vz:0,look:Math.atan2(-(p0.x-u.x),-(p0.z-u.z)),pitch:-0.35,hp:100,armor:0,alive:true,ch:0,weapon:u.primary||u.secondary||'Classic',pendingTeleport:null,ndy:null,ndyDead:0,reviveAt:0,dismissUntil:0,empress:false,devour:null,overhealUntil:0,overheal:0,invulnerableUntil:0,driftUntil:0,isoShield:0,dtShieldAt:0,headhunter:null,ultWeapon:null,runItBack:null,showstopper:null,gearOn:false,cloudOn:false,toxOn:false,hushHov:null,hasteUntil:0,stimUntil:0,stim:0,revive:0,levUntil:0,air:false,astralForm:false,tailwind:null,dash:null,killAt:0,lastKiller:null});
   if(foe)Object.assign(foe,{x:p0.x,y:p0.y,z:p0.z,look:0,pitch:0,hp:100,alive:true,vx:0,vy:0,vz:0,armor:0});
   if(ally)Object.assign(ally,{x:p0.x,y:p0.y,z:p0.z-1,look:Math.PI,pitch:0,hp:100,alive:true,vx:0,vy:0,vz:0,armor:0,lastKiller:null});
   const A=u.ability;A.c=Math.max(1,K.mx.c||1);A.q=Math.max(1,K.mx.q||1);A.e=Math.max(1,K.mx.e||1);A.ult=K.u;A.cool={};A.used=0;A.rechargeAt=0;A.xcutReady=false;A.astral=false;A.stars=5;A.blades=0;A.bladesActive=false;A.slides=1;
   delete A.anchor;delete A.marker;delete A.xcut;delete A.gate;delete A.rose;delete A.pit;delete A.cloud;delete A.screen;
   let dir={x:p0.x-u.x,z:p0.z-u.z},dl=Math.hypot(dir.x,dir.z)||1,look=Math.atan2(-dir.x,-dir.z),pitch=-0.35;
   if(${JSON.stringify(a)}==='Sage'&&${JSON.stringify(k)}==='e'){u.hp=50;}
   if(${JSON.stringify(a)}==='Sage'&&${JSON.stringify(k)}==='x'&&ally){ally.alive=false;ally.hp=0;look=Math.atan2(-(ally.x-u.x),-(ally.z-u.z));pitch=Math.atan2((ally.y+1.2)-(u.y+1.6),Math.hypot(ally.x-u.x,ally.z-u.z));}
   if(${JSON.stringify(a)}==='Cypher'&&${JSON.stringify(k)}==='x'&&foe){foe.alive=false;foe.hp=0;foe.x=u.x+dir.x/dl*3;foe.z=u.z+dir.z/dl*3;foe.y=ground(foe.x,foe.z,u.y||0);}
   if(${JSON.stringify(a)}==='Clove'&&${JSON.stringify(k)}==='c'&&foe){foe.alive=false;foe.hp=0;foe.lastKiller=u.id;u.killAt=s.time-1;}
   if(${JSON.stringify(a)}==='Clove'&&${JSON.stringify(k)}==='x'){u.alive=false;u.hp=0;u.ndyDead=s.time-2;A.ult=K.u;}
   if(${JSON.stringify(a)}==='Reyna'&&(${JSON.stringify(k)}==='q'||${JSON.stringify(k)}==='e')){if(${JSON.stringify(k)}==='q')u.hp=40;s.effects.push({id:++s.effectSeq,kind:'soul',owner:u.id,team:u.team,p:[u.x,u.y+2,u.z],until:s.time+3,radius:0});}
   if(${JSON.stringify(a)}==='Breach'&&(${JSON.stringify(k)}==='c'||${JSON.stringify(k)}==='q')){for(let i=0;i<16;i++){const a2=i*Math.PI/8,dx=-Math.sin(a2),dz=-Math.cos(a2);const hit=W.ray([u.x,u.y+1.6,u.z],[dx,0,dz],14);if(Number.isFinite(hit)&&hit>1.2&&hit<12){look=a2;break;}}pitch=0;}
   if(${JSON.stringify(a)}==='Omen'&&${JSON.stringify(k)}==='c'){pitch=0;for(const p of o){if(p.d<13||p.d>15.2)continue;const dx=p.x-u.x,dz=p.z-u.z,d=Math.hypot(dx,dz),hit=W.ray([u.x,u.y+1.6,u.z],[dx/d,0,dz/d],15);if(hit===Infinity||hit>=d){look=Math.atan2(-dx,-dz);break;}}}
   u.look=look;u.pitch=pitch;
   const cmd={t:'ab',k:${JSON.stringify(k)}};
   const spec=${JSON.stringify(a)};const kk=${JSON.stringify(k)};
   if((spec==='Brimstone'&&kk==='e')||(spec==='Clove'&&kk==='e')){const n=spec==='Brimstone'?3:2;const pts=[];for(const p of o){if(pts.length>=n)break;if(pts.every(q=>Math.hypot(q[0]-p.x,q[1]-p.z)>2))pts.push([p.x,p.z]);}while(pts.length<n)pts.push([u.x+2*(pts.length+1),u.z-2]);cmd.p=pts.flat();}
   else if(spec==='Tejo'&&kk==='e'){const pts=[];for(const p of o){if(pts.length>=2)break;if(p.d<=45&&pts.every(q=>Math.hypot(q[0]-p.x,q[1]-p.z)>2))pts.push([p.x,p.z]);}while(pts.length<2)pts.push([u.x+2*(pts.length+1),u.z-2]);cmd.p=pts.flat();}
   else if(spec==='Tejo'&&kk==='x'){const p=o.find(p=>p.d<=52.5)||o[0]||p0;cmd.p=[p.x,p.z];}
   else if(spec==='Omen'&&kk==='x'){const p=o.find(p=>p.d>3&&p.d<16)||o[0]||p0;cmd.p=[p.x,p.z];}
   let pre=null;if(spec==='Astra'){const p=o.find(p=>p.d>3)||p0;if(kk==='x'){A.astral=false;pre=[{t:'ab',k:'x'},{t:'ab',k:'x',p:[p.x,p.z,(o[1]||p0).x,(o[1]||p0).z]}];}else{A.astral=true;u.astralForm=true;pre=[{t:'ab',k:'s',p:[p.x,p.z]},{t:'ab',k:kk,p:[p.x,p.z]}];}}
   return {x:u.x,y:u.y||0,z:u.z,look:u.look,pitch:u.pitch,hp:u.hp,alive:u.alive,agent:u.agent,cmd,pre};}`;
  const prep = (a, k) => new Function('sim', prepBody(a, k))(sim);
  const castAll = [];
  for (const a of AGENTS) {
    xe(`(()=>{try{J.cd={c:0,q:0,e:0,x:0};J.eq=0;J.dr=0;J.dash=null;J.bs=0;J.a18fx=[];J.zones=[];xAbFxClear();a18Reset();}catch(e){} J.pick=${JSON.stringify(a)};try{xVmAg(J.pick);xAbIcons();}catch(e){} return 1;})()`);
    await oneFrame(); await oneFrame();
    for (const key of ['KeyC', 'KeyQ', 'KeyE', 'KeyX']) {
      const k = key[3].toLowerCase(); let pre;
      try { pre = prep(a, k); } catch (e) { R.errors.push(a + ' ' + key + ' prep ' + String(e).slice(0, 120)); continue; }
      const K = KITS[a], mc = Math.max(1, K.mx.c || 1), mq = Math.max(1, K.mx.q || 1), me = Math.max(1, K.mx.e || 1);
      xe(`player.x=${pre.x};player.y=${pre.y};player.z=${pre.z};yaw=${pre.look};pitch=${pre.pitch};player.hp=${pre.hp};J.pick=${JSON.stringify(a)};J.c=${mc};J.q=${mq};J.e=${me};J.ult=${K.u};J.cd={c:0,q:0,e:0,x:0};J.eq=0;J.dr=0;1`);
      await oneFrame(); await oneFrame();
      const s = sim(code), u = s.units.find(v => v.human);
      const b0 = { ce: s.castEvents.length, eff: s.effects.length, c: u.ability.c, q: u.ability.q, e: u.ability.e, ult: u.ability.ult };
      let ok = false, err = null;
      try {
        if (pre.pre) { for (const c of pre.pre) ok = s.command(u, c) || ok; } else ok = s.command(u, pre.cmd);
      } catch (e) { err = String(e).slice(0, 100); }
      const b1 = { ce: s.castEvents.length, eff: s.effects.length, c: u.ability.c, q: u.ability.q, e: u.ability.e, ult: u.ability.ult };
      ok = ok || b1.ce !== b0.ce || b1.eff !== b0.eff || b1.c !== b0.c || b1.q !== b0.q || b1.e !== b0.e || b1.ult !== b0.ult;
      const fr = []; for (let i = 0; i < 14; i++) fr.push(await oneFrame());
      const rec = { agent: a, key, ok: !!ok, max: +Math.max(...fr).toFixed(2), mean: +(fr.reduce((x, y) => x + y, 0) / fr.length).toFixed(2), frames: fr.map(x => +x.toFixed(1)), err };
      castAll.push(rec);
    }
  }
  const flat = castAll.flatMap(c => c.frames);
  R.casts = castAll;
  R.phases.abilities = { stats: stats(flat), casts: castAll.length, ok: castAll.filter(c => c.ok).length, worstCasts: [...castAll].sort((x, y) => (y.max || 0) - (x.max || 0)).slice(0, 15) };
  console.log('abilities', JSON.stringify(R.phases.abilities.stats), 'ok', R.phases.abilities.ok + '/' + R.phases.abilities.casts, 'worst', JSON.stringify(R.phases.abilities.worstCasts.slice(0, 5)));
  fs.writeFileSync(path.join(__dirname, `measure_online_harness_${TAG}.json`), JSON.stringify(R, null, 1));
  process.exit(0);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
