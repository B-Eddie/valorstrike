// Online end-of-match cards: after an online match the result screen shows the match MVP (best combat score), both
// teams' scoreboards (agent, name, K / D / A, combat score, average damage, economy, first bloods), who won each
// round, and Play Again / Back to Lobby / Leave. Every number is the server's `end` frame (`sum`,
// worker.js -> Simulation.summary()); the page computes none of it (work/validation/end-screen-plan.md).
// Real page (page_harness) <-> real server (local-cluster) on a synthetic flat map (server/public is gitignored, the
// built worlds are not in the repo): a real 5v5 with real hits, a teammate's assist, a real buy, and 13 rounds, then
// the end frame. Asserts the DOM against the payload the server sent - page numbers == server numbers, ten rows,
// the round strip, and the three buttons.
const assert=require('assert/strict');const fs=require('fs'),os=require('os'),path=require('path');
const {boot}=require('./page_harness.cjs');
function mulberry(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
async function world(){ // the tiny world loadWorld reads: flat floor, 2 m nav grid, both anchors inside (as server/test-match-summary.js)
 // the work/ folder has no node_modules: the server's own three / three-mesh-bvh (the world loader's modules)
 const T=await import('../server/node_modules/three/build/three.module.js'),{MeshBVH,CENTER}=await import('../server/node_modules/three-mesh-bvh/build/index.module.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ecard-')),w=path.join(dir,'worlds','ascent');fs.mkdirSync(w,{recursive:true});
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
 Math.random=mulberry(13);const H=boot({seed:7});
 const xe=H.xe,$=id=>H.doc.getElementById(id),fails=[],out=[];const check=(ok,msg)=>{if(!ok)fails.push(msg);};
 const {localCluster}=await import('../server/tools/local-cluster.mjs');const {gunOf}=await import('../server/src/simulation.js');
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
 const until=async(c,ms,w)=>{for(let t=0;t<ms;t+=50){if(c())return;await step(50);}throw Error('timed out: '+w+' (MP.st '+xe('MP.st')+')');};
 xe("MP.name='CardQA';window.xQMap='ascent';MP.map='ascent';mpCreate(false,'five');true");
 await until(()=>xe('MP.st')==='room'&&xe('NET.host')===true,15000,'room');
 xe('mpStart()');
 await until(()=>xe('MP.st')==='game'&&xe('NET.ready'),60000,'game');
 await step(1500);
 const code=xe('MP.code'),S=cluster.room(code).sim,me=S.units.find(u=>u.human&&u.name==='CardQA');
 check(!!me,'the page has a unit in the server simulation');
 // Real hits (the server's own shot path) and 13 real rounds, so the report has real numbers to show.
 const shoot=(from,to,n)=>{const eye=[from.x,from.y+1.6,from.z],d=[0,0,-1],p=gunOf(from);to.hp=100;to.armor=0;S.applyHit(from,to,'body',n,eye,d,2,Infinity,p);};
 {const foe=S.units.find(u=>u.team!==me.team),mate=S.units.find(u=>u.team===me.team&&u!==me);
  S.applyHit(mate,foe,'body',30,[mate.x,mate.y+1.6,mate.z],[0,0,-1],2,Infinity,gunOf(mate)); // a damaging assist
  shoot(me,foe,40);shoot(me,foe,400); // the kill, useful damage capped at what was left
  check(!foe.alive,'the enemy dies to the real hits');
  me.credits=9000;if(S.buy>0)S.command(me,{t:'buy',n:'Vandal'});}
 for(let r=1;r<=13;r++){S.roundDelay=0;S.finishRound(0,'Spike detonated');}
 await until(()=>xe('MP.st')==='post',40000,'post');
 await step(3000); // #result opens 2.2 s after the end frame (mpCli5)
 const sum=xe('MP.sum');
 check(!!sum&&Array.isArray(sum.pl)&&sum.pl.length===10,'the end frame carries the server summary ('+(sum&&sum.pl?sum.pl.length:'none')+' players)');
 if(!sum||!sum.pl){console.log('FAIL online end cards:\n - '+fails.join('\n - '));process.exit(1);}
 const mvp=sum.pl.find(p=>p.i===sum.mvp);
 check(!!mvp,'the summary names a match MVP');
 check(!!mvp&&mvp.cs===Math.max(...sum.pl.map(p=>p.cs)),'the MVP is the highest combat score');
 const card=(H.doc.querySelector('#xResB .x-mvp')||{}).textContent||'';
 check(/MATCH MVP/i.test(card),'the MATCH MVP card is on the result screen (was "'+card+'")');
 check(!!mvp&&card.includes(mvp.n),'the card names the server\'s MVP (was "'+card+'")');
 const tile=H.doc.querySelector('#xResB .x-mvp .x-ag');
 check(!!tile&&/\/agents\/portraits\//.test(tile.innerHTML),'the card carries the MVP\'s agent portrait');
 const blocks=H.doc.querySelectorAll('#xResB .x-endt'),rows=H.doc.querySelectorAll('#xResB .x-endt tbody tr');
 check(blocks.length===2,'both teams have a scoreboard block ('+blocks.length+')');
 check(rows.length===10,'ten scoreboard rows ('+rows.length+')');
 check(!!blocks[0]&&(blocks[0].className||'').includes(sum.tw===xe('MP.team')?'al':'en'),'the winning team is on top');
 const labels=[...H.doc.querySelectorAll('#xResB .x-endt th')].map(t=>t.textContent.toUpperCase());
 check(['K','D','A','COMBAT SCORE','AVG. DAMAGE','ECON','FIRST BLOODS'].every(l=>labels.includes(l)),'the board has VALORANT\'s columns ('+labels.join(' / ')+')');
 {const row=[...rows].find(r=>mvp&&(r.textContent||'').includes(mvp.n));const cells=row?[...row.children].map(c=>c.textContent.trim()):[];
  const want=[mvp.k,mvp.d,mvp.a,mvp.acs,mvp.dm,mvp.ec,mvp.fb].map(String);
  check(!!row,'the MVP has a scoreboard row');
  check(!!row&&cells.slice(-7).join(' ')===[String(mvp.k),String(mvp.d),String(mvp.a),String(mvp.acs),String(mvp.dm),String(mvp.ec),String(mvp.fb)].join(' '),'the row shows the server\'s K / D / A / combat score / average damage / econ / first bloods ('+cells.join(',')+' vs '+want.join(',')+')');}
 const rnd=H.doc.querySelectorAll('#xResB .x-endr i');
 check(rnd.length===13,'the round strip has one cell per round ('+rnd.length+')');
 check([...rnd].every(i=>(i.className||'').includes('w')),'every round the page\'s team won is teal');
 check($('againBtn').textContent==='Play Again','Play Again ('+$('againBtn').textContent+')');
 check($('lobbyBtn').textContent==='Back to Lobby','Back to Lobby ('+$('lobbyBtn').textContent+')');
 check(!!$('xLeave')&&$('xLeave').textContent==='Leave','Leave ('+($('xLeave')?$('xLeave').textContent:'missing')+')');
 out.push('MVP: '+card.replace(/\s+/g,' ').trim());
 out.push('rows: '+rows.length+', rounds: '+rnd.length);
 const errs=H.errors.slice(errs0),xerr=H.xErrCalls.slice(x0);check(errs.length===0,'page errors: '+JSON.stringify(errs.slice(0,3)));check(xerr.length===0,'xErr: '+JSON.stringify(xerr.slice(0,3)));
 if(fails.length){console.log('FAIL online end cards ('+fails.length+'):\n - '+fails.join('\n - '));process.exit(1);}
 console.log('Online end cards: MATCH MVP card (agent, name, team colour), both team scoreboards with the server\'s K / D / A, combat score, average damage, econ and first bloods, 13-round strip, Play Again / Back to Lobby / Leave\n  '+out.join('\n  '));process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
