// Why does a Raze bot never ult? Line-up a of work/test_bot_ults_offline.cjs (Raze on the enemy team), ult points topped
// up each round, the player dead. Every 200 ms: for the Raze bot, the ult charge, whether it sees an enemy, and the distance
// of the memory BotBrain.ultCall's 'mem' band needs (ULTX.mem.Raze 6-35 m); counts the ticks that satisfy it.
//   node work/probe_raze_ult.cjs
const {boot}=require('./page_harness.cjs');
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;let gt=0;const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);gt+=50;await new Promise(r=>setImmediate(r));}};
 xe(`F_EN.splice(0,F_EN.length,...["Raze","Skye","Sova","Breach","Phoenix"]);F_MATES.splice(0,F_MATES.length,...["Cypher","Sage","Killjoy","Omen"]);J.pick="Jett";FV.pick="ascent";FV.srOn=0;FV.repOn=0;window.xSwift=0;xLob0=false;xTmPreDrawn=true;true`);
 xe(`(()=>{const f0=fRound;fRound=function(){const r=f0.apply(this,arguments);try{window.xBotUC=window.xBotUC||{};for(const u of bots.concat(allies)){const a=xAg(u);window.xBotUC[u.name]=(KITS[a]&&KITS[a].u)||0;}}catch(e){}return r;};return true;})()`);
 xe('startFive();true');for(let i=0;i<100&&!xe('running');i++)await adv(100);
 let ok=0,ticks=0,seenT=0;const rs=[];
 while(gt/1000<60){await adv(200);
  if(xe('running&&player.hp>0&&FV.buy<=0')){xe('(()=>{const b=bots.find(b=>b.alive);if(b){hurt(player,999,b.name);updHud();pDie(b.name,b.w);}return 1})()');}
  if(xe('FV.buy>2'))xe('FV.buy=2;true');
  try{const s=JSON.parse(xe(`JSON.stringify((()=>{const u=bots.find(x=>x&&xAg(x)==='Raze');if(!u||!u.alive)return null;const m=(typeof xbBest==='function')?xbBest(u,BotBrain.ULTX.memAge):null;const c=(u.ability&&u.ability.ult)||0;
   return {ult:c,see:u.see>0,mem:m?+Math.hypot(m.x-u.g.position.x,m.z-u.g.position.z).toFixed(1):null,age:m?+(xbNow()-m.t).toFixed(1):null,buy:FV.buy};})())`));
   if(s){ticks++;if(s.see)seenT++;if(!s.see&&s.mem!=null&&s.mem>=6&&s.mem<=35&&s.age<=BotBrainMemAge())ok++;rs.push(s);}}catch(e){}
 }
 console.log('ticks',ticks,'sawEnemy',seenT,'memSituation',ok,'sample',JSON.stringify(rs.slice(-6)));
 console.log('errors',JSON.stringify(H.errors.filter(e=>!/unexpected external script/.test(e.msg)).slice(0,3).map(e=>e.msg)));
 process.exit(0);
})();
function BotBrainMemAge(){return 6;}
