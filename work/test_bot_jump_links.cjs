// Offline bots jump the Abyss void gaps (work/jumplink_runtime.js = the JUMP LINKS block of index.html): the page's own nav and
// collision functions (nmNear / nmHeight / nmBlocked / nmLeash / nmConnected / nmUnitFloor / nmSegment / nmSegDrop / nmClimbOk /
// nmPath / nmNext, cut from index.html) on Abyss's collision BVH (server/public/worlds/abyss), the shared motor
// (vendor/valorant-feel.js) as ValorantFeel, and the block itself; a bot driver that walks like the page's bot loop (re-plan
// through nmNext every 0.35 s or on reaching the target, axis-split moves through the page's blocked() incl. the leash, the
// nmUnitFloor floor snap, xStep first). Seeded: start node, the bot's gun run speed (5.06-5.74 m/s), frame-time jitter.
//  1. wiring: the block is mirrored in index.html, sits after INTERACTIVE DOORS, BOT VARIETY's xbvPath keeps only the jumps
//     its A* route had (xjlLane).
//  2. nav: the three bot links with valid ends (B Danger 89<->90, 98<->97, A Secret east 8520<->8518) become edges both ways,
//     A Secret west (7876 invalid) does not; the plank and the island join the playable set; the leash grid is unchanged;
//     each jump edge costs +15 m in the A* arrays; outside 5v5 no route jumps; crossing B Danger is never a shortcut.
//  3. bots reach the B Danger plank (from both ends) and the A Secret island, and get back off them, across seeds: >= 90 %
//     arrive, every other run ends in a fall death (none hovering or parked); a bot whose goal is past the plank walks round.
//   node work/test_bot_jump_links.cjs     (SEEDS=n per scenario, default 8)
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');const root=path.join(__dirname,'..');
const srv=path.join(root,'server'),req=require('module').createRequire(path.join(srv,'package.json')),T=req('three'),{MeshBVH}=req('three-mesh-bvh');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),src=fs.readFileSync(path.join(__dirname,'jumplink_runtime.js'),'utf8');
const A0='// ---- JUMP LINKS ----',Z0='// ---- END JUMP LINKS ----',i0=html.indexOf(A0),i1=html.indexOf(Z0,i0);assert(i0>0&&i1>i0,'jump link block in index.html');
const block=html.slice(i0,i1+Z0.length);assert.equal(block,src.trimEnd(),'index.html block == work/jumplink_runtime.js');assert.equal(html.split(A0).length,2,'one block');
assert(html.indexOf('// ---- END INTERACTIVE DOORS ----')<i0&&html.indexOf('xReady = true; // every mode')>i1,'block after INTERACTIVE DOORS, before xReady');
const bv=fs.readFileSync(path.join(__dirname,'bot_variety_runtime.js'),'utf8'),lane="r=typeof xjlLane==='function'?xjlLane(C,path,r0):r0;";assert(bv.includes(lane)&&html.includes(lane),'xbvPath filters the lane through xjlLane (runtime + page)');
const line=s=>{const i=html.indexOf(s);if(i<0)throw Error('page function missing: '+s);return html.slice(i,html.indexOf('\n',i));};
const fnBlock=s=>{const i=html.indexOf(s);if(i<0)throw Error('page function missing: '+s);return html.slice(i,html.indexOf('\n}',i)+2);};
const braces=name=>{const i=html.indexOf('function '+name+'(');if(i<0)throw Error('page function missing: '+name);let d=0;for(let k=html.indexOf('{',i);k<html.length;k++){const c=html[k];if(c==='{')d++;else if(c==='}'&&--d===0)return html.slice(i,k+1);}throw Error('unbalanced '+name);};
const connBlock=()=>{const i=html.indexOf('function nmConnected(C){'),t='catch(e){}}',e=html.indexOf(t,i);return html.slice(i,e+t.length);};
const page=[line('const NM_NONE=[];'),line('function nmCellNum(C){'),line('function nmNear(C,x,z,y,yBand){'),line('function nmHeight(C,x,z,y){'),line('var NM_Q='),fnBlock('function nmBlocked(C,x,z,r,y,height=1.8){'),line('function nmLeash(C,x,z,y,x0,z0){'),connBlock(),
 line('const NM_UF4='),line('function nmUnitFloor(C,x,z,y)'),line('function nmSegment(C,p,n)'),line('function nmSegDrop(C,p,n)'),line('function nmClimbOk(C,a,b)'),braces('nmPath'),braces('nmNext')].join('\n');
const map='abyss',W=k=>fs.readFileSync(path.join(srv,'public/worlds',map,k));
if(!fs.existsSync(path.join(srv,'public/worlds',map,'bvh0.bin'))){console.log('test_bot_jump_links: SKIP (no server/public/worlds collision)');process.exit(0);}
const tree=()=>{const p=W('position.bin'),ix=W('index.bin'),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p.buffer.slice(p.byteOffset,p.byteOffset+p.byteLength)),3));g.setIndex(new T.BufferAttribute(new Uint32Array(ix.buffer.slice(ix.byteOffset,ix.byteOffset+ix.byteLength)),1));const meta=JSON.parse(W('meta.json')),roots=[];for(let n=0;n<meta.roots;n++){const r=W('bvh'+n+'.bin');roots.push(r.buffer.slice(r.byteOffset,r.byteOffset+r.byteLength));}return MeshBVH.deserialize({index:g.index.array,roots},g,{setIndex:false});};
const dir=path.join(root,'models/valorant/maps',map),meta=JSON.parse(fs.readFileSync(path.join(dir,'map.json'),'utf8'));
const bvh=tree();let T_=0;
function mkCtx(){
 const nav=JSON.parse(fs.readFileSync(path.join(dir,'navigation.json'),'utf8')),C={key:map,meta,nav,bvh,cells:new Map(),cellSize:2};
 const ctx={THREE:T,Math,Object,Number,Infinity,NaN,Set,Map,WeakMap,Array,JSON,String,Float32Array,Float64Array,Int32Array,Uint8Array,Uint32Array,Error,isFinite,console,performance:{now:()=>T_},
  mode:'five',running:true,paused:false,XHK:[],NM:{routeCache:new Map(),banCache:new Map()},bots:[],allies:[],player:{x:0,y:0,z:0,hp:100},deaths:[],
  kill:(u,hs,by)=>{u.alive=false;ctx.deaths.push([u.name,by]);},allyDie:(u,by)=>{u.alive=false;ctx.deaths.push([u.name,by]);},botRun:u=>u.run||5.4,
  xStep:()=>false,nmActive:()=>C};
 ctx.globalThis=ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'vendor/valorant-feel.js'),'utf8'),ctx);
 vm.runInContext(page,ctx);
 if(!/nmRayFirst/.test(page)||typeof ctx.nmRayFirst!=='function')vm.runInContext(braces('nmRayFirst'),ctx);
 vm.runInContext('var blocked=function(x,z,r,y){const C=nmActive();if(Number.isFinite(y)&&!nmLeash(C,x,z,y))return true;if(!nmBlocked(C,x,z,r,y))return false;const floor=nmHeight(C,x,z,y+.32);return !(floor<=y+.32&&!nmBlocked(C,x,z,r,y+.32));};',ctx);
 vm.runInContext(block,ctx);
 // as nmEnsure: the links (nmRopes wrapper) before the playable set, then the cells from the playable nodes
 vm.runInContext('nmJumpLinks(nmActive());nmConnected(nmActive());',ctx);nav.nodes.forEach((p,i)=>{if(!C.playable[i])return;const k=Math.floor(p[0]/2)+','+Math.floor(p[2]/2);if(!C.cells.has(k))C.cells.set(k,[]);C.cells.get(k).push(i);});
 ctx.NM.routeCache.clear();return {ctx,C,nav};
}
const {ctx,C,nav}=mkCtx(),N=nav.nodes;
// 2. nav
const keys=[...C.jumpLinks.keys()].sort();
assert.deepEqual(keys,['89>90','90>89','97>98','98>97','8518>8520','8520>8518'].sort(),'bot jump edges: B Danger both ends and A Secret east, both ways ('+keys+')');
assert(!C.jumpLinks.has('7472>7876')&&!nav.adj[7472].includes(7876),'A Secret west (7876 invalid) is not a bot edge');
for(const i of [90,93,97,8518,8519])assert(C.playable[i],'node '+i+' (plank / island) playable');
{const M=require(path.join(srv,'src/motor.cjs')),raw=JSON.parse(fs.readFileSync(path.join(dir,'navigation.json'),'utf8')),ser=g=>JSON.stringify([...g.entries()].sort((a,b)=>a[0]-b[0]));
 assert.equal(ser(M.leashGrid(nav.nodes,nav.valid,nav.adj,nav.jumpLinks)),ser(M.leashGrid(raw.nodes,raw.valid,raw.adj,raw.jumpLinks)),'leash grid unchanged by the jump edges');}
{const G=C.csr;for(const L of C.jumpLinks.values()){let q=G.off[L.a];while(G.to[q]!==L.b)q++;assert(Math.abs(G.el[q]-L.len-15)<1e-6,'edge '+L.a+'>'+L.b+' costs its length + 15 ('+G.el[q].toFixed(2)+')');}}
const route=(s,e)=>vm.runInContext(`nmPath(nmActive(),${s},${e})`,ctx);const jumps=p=>{let n=0;for(let i=0;i+1<p.length;i++)if(C.jumpLinks.has(p[i]+'>'+p[i+1]))n++;return n;};
assert.equal(jumps(route(89,98)),0,'89 -> 98 walks round B (36.9 m) instead of crossing B Danger (12.75 m + 2 jumps)');
assert.equal(jumps(route(89,93)),1,'89 -> plank middle: one jump');assert.equal(jumps(route(8520,8519)),1,'A Site -> island: one jump');
ctx.mode='dm';ctx.NM.routeCache.clear();assert.equal(route(89,93).length,0,'outside 5v5 no route jumps (the plank is unreachable)');ctx.mode='five';ctx.NM.routeCache.clear();
{const p=route(89,93),r=[89,90,91,92,93];assert.deepEqual(Array.from(ctx.xjlLane(C,[1,2,3],[1,89,90,3])),[1,2,3],'xjlLane: a lane adding a jump falls back to the A* route');assert.deepEqual(Array.from(ctx.xjlLane(C,p,r)),r,'xjlLane: a jump the A* route has is kept');}
// 3. bots
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const RAW=JSON.parse(fs.readFileSync(path.join(dir,'navigation.json'),'utf8')).adj,flood=c=>{const m=new Uint8Array(N.length),q=[c];m[c]=1;for(let k=0;k<q.length;k++)for(const j of RAW[q[k]])if(!m[j]&&(!nav.valid||nav.valid[j])){m[j]=1;q.push(j);}return m;},FL=new Map();
const near=(c,rMin,rMax,R)=>{const out=[],F=FL.get(c)||FL.set(c,flood(c)).get(c);for(let i=0;i<N.length;i++){if(!C.playable[i]||!F[i])continue;/* the start's own floor without the jump edges */const d=Math.hypot(N[i][0]-N[c][0],N[i][2]-N[c][2]);if(d>=rMin&&d<=rMax&&Math.abs(N[i][1]-N[c][1])<.5)out.push(i);}return out[Math.floor(R()*out.length)];};
const SPEEDS=[5.06,5.4,5.74,5.4,5.74];
function run(name,startNode,goal,seed,secs=45){
 const R=rng(seed),u={name:name+'#'+seed,alive:true,run:SPEEDS[seed%SPEEDS.length],g:{position:{x:N[startNode][0],y:N[startNode][1],z:N[startNode][2]},rotation:{y:0}},np:null,npT:0,npPh:R()*.1};
 ctx.bots=[u];ctx.deaths.length=0;const p=u.g.position,G=N[goal];let t=0,maxAir=0;
 while(t<secs&&u.alive){const dt=1/60*(0.8+R()*0.4);t+=dt;T_+=dt*1000;
  for(const h of ctx.XHK)h();
  if(u.xjq&&!u.near){const L=C.jumpLinks.get(u.xjq.k);if(L&&L.S&&Math.hypot(p.x-L.S[0],p.z-L.S[2])<1.5)u.near=1;}if(ctx.xStep(u,dt))continue;
  u.npT-=dt;if(!u.np||u.npT<=0||u.blk||Math.hypot(u.np[0]-p.x,u.np[1]-p.z)<.55){u.np=ctx.nmNext(C,u,G[0],G[2]);u.npT=.35+u.npPh;u.blk=0;}
  const ex=u.np[0]-p.x,ez=u.np[1]-p.z,ed=Math.hypot(ex,ez);if(ed>.5){const s=u.run*dt,vx=ex/ed,vz=ez/ed;if(!ctx.blocked(p.x+vx*s,p.z,.45,p.y))p.x+=vx*s;else u.blk=1;if(!ctx.blocked(p.x,p.z+vz*s,.45,p.y))p.z+=vz*s;else u.blk=1;}
  if(u.xk==null)p.y=ctx.nmUnitFloor(C,p.x,p.z,p.y);
  if(Math.hypot(p.x-G[0],p.z-G[2])<1&&Math.abs(p.y-G[1])<.6&&!u.xjm)return {ok:true,t,jumps:u.xjlN||0,landed:u.xjlOk||0};}
 return {ok:false,near:!!u.near,dead:!u.alive,by:ctx.deaths[0]&&ctx.deaths[0][1],t,jumps:u.xjlN||0,at:[p.x,p.y,p.z].map(v=>+v.toFixed(2))};}
const SEEDS=+(process.env.SEEDS||8),S=[['B Danger from B Main side (89)',89,93],['B Danger from B Site side (98)',98,93],['A Secret island from A Site (8520)',8520,8519],['off the plank to B Main (89 side)',93,89],['off the plank to B Site (98 side)',93,98],['off the island to A Site',8519,8520]];
let tot=0,okN=0,fell=0,appr=0,stuck=[];const lines=[];
for(const [lab,c,goal] of S){let o=0,f=0,ts=[];for(let s=1;s<=SEEDS;s++){const R=rng(s*977+c),st=c===93||c===8519?c:near(c,2,14,R);const r=run(lab,st,goal,s*31+c);tot++;if(r.ok){o++;okN++;ts.push(r.t);assert(r.jumps>=1,lab+' seed '+s+': arrived with a jump');}else if(r.dead&&r.by==='Fall'){f++;fell++;}else if(!r.jumps&&!r.near){appr++;tot--;}/* never reached the run-up: a walking stall on the way (this driver has no xUn / xbUnembed unstick), not a jump */else stuck.push(lab+' seed '+s+' start '+st+' '+JSON.stringify(r));}
 lines.push(`${lab}: ${o}/${SEEDS} arrived (median ${ts.sort((a,b)=>a-b)[ts.length>>1]?.toFixed(1)} s), ${f} fell`);}
// a jump that falls short (a forced 2.5 m/s run-up) ends in a fall death within seconds, never hovering in the gap
{const mk=SPEEDS.slice();SPEEDS.fill(2.5);const out=[];for(const [c,g] of [[89,93],[98,93],[8520,8519]]){const r=run('short',near(c,2,8,rng(c)),g,5,20);out.push(r);assert(r.dead&&r.by==='Fall'&&r.jumps>=1&&r.t<15,'a short jump from '+c+' ends in a fall death: '+JSON.stringify(r));}SPEEDS.splice(0,SPEEDS.length,...mk);lines.push('short jumps (2.5 m/s run-up): '+out.map(r=>r.by+' after '+r.t.toFixed(1)+' s').join(', '));}
// a bot whose goal is past the plank walks round (never jumps)
{let j=0,o=0;for(let s=1;s<=4;s++){const st=near(89,2,10,rng(s)),r=run('past the plank',st,98,s,70);if(r.jumps)j++;if(r.ok)o++;}lines.push(`B Main -> B Site past the plank: ${o}/4 arrived, ${j} jumped`);assert.equal(j,0,'no bot jumps when its goal is not on the plank / island');}
console.log('Bot jump links (Abyss): '+lines.join('; ')+'; walking stalls before any run-up (not counted): '+appr);
assert(appr<=Math.ceil(S.length*SEEDS*.05),'walking stalls before the run-up <= 5 % ('+appr+')');
assert.equal(stuck.length,0,'every run that did not arrive ended in a fall death (none parked or hovering):\n'+stuck.join('\n'));
assert(okN/tot>=.9,`arrival rate ${(okN/tot*100).toFixed(0)} % >= 90 % (${okN}/${tot}, ${fell} fell)`);
console.log('test_bot_jump_links: OK');
