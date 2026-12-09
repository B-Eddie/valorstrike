// Bot round-pace probe: how passive are offline bots? Real page (work/page_harness.cjs, native map), offline 5v5, the
// player dead so every unit is a bot. Per round: first fight (first xbEngage) and first death (s into the action phase),
// plant time, outcome (fCheck text), casts heard (xbvCast), deaths. Pooled: median first fight / first death, share of
// rounds with a plant, share decided by the clock, casts per round.
// bots-human-5 adds the numbers the utility work is judged against:
//   casts   per round, split by phase (attack entry / attack post-plant / defence delay / defence retake) and by class
//           (BotBrain.utilClass: smoke, flash, slow, stun, fire, frag, recon, ...), counted on the charge xBUse spends;
//   trades  the share of kills answered within 3 s (the killer dies to a teammate of its victim), i.e. what a trade partner
//           ~3 m behind the entry buys;
//   entry   the spread (s, max-min) of the attackers' first arrival within 12 m of the site centre, i.e. how tightly an
//           execute lands (5 bots walking in one at a time reads as a spread of many seconds).
//   node work/probe_bot_rounds.cjs   (SEEDS=3,5 MAP=ascent ROUNDS=6; seeds run one after another)
const {boot}=require('./page_harness.cjs');
const SEEDS=(process.env.SEEDS||'3,5').split(',').map(Number),MAP=process.env.MAP||'ascent',ROUNDS=+(process.env.ROUNDS||6);
async function play(seed){
 const H=boot({real3:true,seed,native:true}),xe=H.xe,adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 xe('window.xBotSeed='+seed+';J.pick="Jett";FV.pick="'+MAP+'";FV.srOn=0;FV.repOn=0;window.xSwift=0;xLob0=false;startFive();true');
 for(let i=0;i<300&&!xe('!!(typeof nmActive==="function"&&nmActive()&&running)');i++)await adv(200);
 if(!xe('!!nmActive()'))throw Error('native map not loaded');
 // ABLATE=fire,frag,...: diagnose one utility class by disabling the shared executor for it (the plan still asks; the cast is
 // dropped). Empty (the default) runs everything.
 if(process.env.ABLATE)xe(`(()=>{const off=${JSON.stringify(String(process.env.ABLATE).split(','))},f0=xbvFx;let n=0;window.xbvFx=function(b,al,from,cls){if(off.includes(cls)){n++;return false;}return f0.apply(this,arguments);};window.xAbN=()=>n;return 1})()`);
 xe(`(()=>{const Q=window.QR={r:[],cur:null,t:0,kills:[],casts:[]};
  const e0=xbEngage;xbEngage=function(u,pre,ctx){try{if(Q.cur&&Q.cur.fight==null)Q.cur.fight=Q.t;}catch(e){}return e0.apply(this,arguments);};
  const c0=xbvCast;xbvCast=function(p){try{if(Q.cur)Q.cur.casts++;}catch(e){}return c0.apply(this,arguments);};
  const f0=fCheck;fCheck=function(win,text,title){try{if(Q.cur&&!Q.cur.end&&running&&!FV.post&&!FV.det){Q.cur.end=String(text||title||'?').slice(0,40);Q.cur.endT=Q.t;Q.cur.timeLeft=timeLeft;}}catch(e){}return f0.apply(this,arguments);};
  // a charge spent = a cast this round: its class (BotBrain.utilClass) and the phase it was thrown in
  const u0=xBUse;xBUse=function(b,k){const r=u0.apply(this,arguments);try{if(r&&!(FV.buy>0)&&Q.cur){const al=allies.indexOf(b)>=0,atk=xBAtk(al),cls=(window.BotBrain&&BotBrain.utilClass)?BotBrain.utilClass(xBAg(b),k):k;
   const c={ag:xBAg(b),k,cls,atk,phase:atk?(FV.sp&&FV.sp.st==='plant'?'post':'entry'):(FV.sp&&FV.sp.st==='plant'?'retake':'delay'),t:Q.t};Q.casts.push(c);Q.cur.castsBy=(Q.cur.castsBy||0)+1;}}catch(e){}return r;};
  // a kill, so a trade (the killer dying within 3 s) can be recognised
  const k0=kill;kill=function(b,hs,by){const was=b&&b.alive,r=k0.apply(this,arguments);try{if(was&&b&&!b.alive&&by)Q.kills.push({t:Q.t,by:String(by),victim:b.name||'',round:Q.r.length});}catch(e){}return r;};
  const d0=allyDie;allyDie=function(a,by){const was=a&&a.alive,r=d0.apply(this,arguments);try{if(was&&a&&!a.alive&&by)Q.kills.push({t:Q.t,by:String(by),victim:a.name||'',round:Q.r.length});}catch(e){}return r;};
  return 1})()`);
 let lastBuy=true,rounds=0;
 for(let k=0;k<4000&&rounds<=ROUNDS;k++){await adv(100);
  if(xe('player.hp>0'))xe('pDie(null,"Vandal");true');xe('if(FV.buy>1)FV.buy=1;true');
  // entry spread: the attackers' first arrival within 12 m of the site centre
  try{xe(`(()=>{const Q=QR;if(!Q.cur||FV.buy>0)return;const s=FV.sp;if(!s||s.st==='plant')return;const C=typeof nmActive==='function'&&nmActive();if(!C||!C.meta||!C.meta.sites)return;const c=C.meta.sites[s.site];if(!c)return;
   Q.cur.entry=Q.cur.entry||{};
   for(const L of [bots,allies]){const atk=xBAtk(L===allies);if(!atk)continue;for(const a of L)if(a&&a.alive&&a.g&&Q.cur.entry[a.name]==null&&Math.hypot(a.g.position.x-c[0],a.g.position.z-c[2])<12)Q.cur.entry[a.name]=Q.t;}
  })()`);}catch(e){}
  const s=JSON.parse(xe(`JSON.stringify((()=>{const Q=QR,b=FV.buy>0||!running||FV.post;let al=0;for(const L of [bots,allies])for(const u of L)if(u&&u.alive!==false&&(u.hp==null||u.hp>0))al++;
   if(!b){if(!Q.cur){Q.cur={fight:null,death:null,plant:null,casts:0,end:null,al0:al,entry:{}};Q.t=0;}Q.t+=.1;const c=Q.cur;if(c.death==null&&al<c.al0)c.death=Q.t;if(c.plant==null&&FV.sp&&FV.sp.st==='plant')c.plant=Q.t;c.al=al;}
   else if(Q.cur){Q.r.push(Q.cur);Q.cur=null;}
   return {b,n:Q.r.length};})())`));
  rounds=s.n;}
 return {rounds:JSON.parse(xe('JSON.stringify(QR.r)')),kills:JSON.parse(xe('JSON.stringify(QR.kills)')),casts:JSON.parse(xe('JSON.stringify(QR.casts)'))};}
(async()=>{const all=[],casts=[],kills=[];for(const s of SEEDS){try{const r=await play(s);r.rounds.forEach(x=>x.seed=s);all.push(...r.rounds);casts.push(...r.casts);kills.push(...r.kills);
  console.log('seed',s,JSON.stringify(r.rounds.map(x=>({f:x.fight&&+x.fight.toFixed(1),d:x.death&&+x.death.toFixed(1),p:x.plant&&+x.plant.toFixed(1),c:x.casts,end:x.end,T:x.endT&&+x.endT.toFixed(0),cb:x.castsBy||0,sp:x.entry&&Object.keys(x.entry).length>1?+(Math.max(...Object.values(x.entry))-Math.min(...Object.values(x.entry))).toFixed(1):null}))));
  const byP={};for(const c of r.casts)byP[c.phase]=(byP[c.phase]||0)+1;console.log('  casts by phase',JSON.stringify(byP),'by class',JSON.stringify(r.casts.reduce((m,c)=>(m[c.cls||c.k]=(m[c.cls||c.k]||0)+1,m),{})));}
 catch(e){console.log('seed',s,'FAILED',e.message);}}
 const med=a=>{a=a.filter(v=>v!=null).sort((x,y)=>x-y);return a.length?+a[a.length>>1].toFixed(1):null;};
 const byP={};for(const c of casts)byP[c.phase]=(byP[c.phase]||0)+1;
 const byC={};for(const c of casts)byC[c.cls||c.k]=(byC[c.cls||c.k]||0)+1;
 // trades: a kill answered when the killer died within 3 s (by a name), per round
 const K=kills;let answered=0;
 for(const k of K)if(K.some(x=>x!==k&&x.round===k.round&&x.t>=k.t&&x.t-k.t<=3&&x.victim&&x.victim===k.by))answered++;
 const traded=answered/Math.max(1,K.length);
 console.log('POOLED',JSON.stringify({ablate:process.env.ABLATE||'',rounds:all.length,firstFightMed:med(all.map(x=>x.fight)),firstDeathMed:med(all.map(x=>x.death)),plantShare:+(all.filter(x=>x.plant!=null).length/Math.max(1,all.length)).toFixed(2),plantMed:med(all.map(x=>x.plant)),
  clockShare:+(all.filter(x=>x.end&&/time|clock|ran out/i.test(x.end)).length/Math.max(1,all.length)).toFixed(2),castsPerRound:+(all.reduce((s,x)=>s+(x.castsBy||0),0)/Math.max(1,all.length)).toFixed(1),roundLenMed:med(all.map(x=>x.endT)),
  castsByPhase:byP,castsByClass:byC,kills:K.length,tradeRate:+traded.toFixed(2),entrySpreadMed:med(all.map(x=>x.entry&&Object.keys(x.entry).length>1?Math.max(...Object.values(x.entry))-Math.min(...Object.values(x.entry)):null))}));
 process.exit(0);})();