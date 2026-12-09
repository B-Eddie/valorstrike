// Bot utility probe: where does a bot's ability decision die? Offline native-map 5v5 (work/page_harness.cjs), the player
// dead so every unit is a bot. Counts, per round and pooled: the utility calls BotBrain.utility returns (xbvUtil), the utility
// intents that reach a cast path (xbvUtilX -> xbvUtil -> it), and the casts that actually spend a charge (xBUse by key), plus
// a reason histogram for an intent that never becomes a cast (no charge for the wanted type, no cast code for the agent's
// type, the wanted type's older path never asked, out of reach).
//   node work/probe_bot_utility.cjs   (SEEDS=3,5 MAP=ascent ROUNDS=4)
const {boot}=require('./page_harness.cjs');
const SEEDS=(process.env.SEEDS||'3,5').split(',').map(Number),MAP=process.env.MAP||'ascent',ROUNDS=+(process.env.ROUNDS||4);
async function play(seed){
 const H=boot({real3:true,seed,native:true}),xe=H.xe,adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 xe('window.xBotSeed='+seed+';J.pick="Jett";FV.pick="'+MAP+'";FV.srOn=0;FV.repOn=0;window.xSwift=0;xLob0=false;startFive();true');
 for(let i=0;i<300&&!xe('!!(typeof nmActive==="function"&&nmActive()&&running)');i++)await adv(200);
 if(!xe('!!nmActive()'))throw Error('native map not loaded');
 xe(`(()=>{const Q=window.QUT={r:[],cur:null,cast:[],calls:0,intent:0,nocast:{}};
  const c0=BotBrain.utility;BotBrain.utility=function(B,s){const r=c0.apply(this,arguments);try{if(r)Q.calls++;}catch(e){}return r;};
  const u0=xBUse;xBUse=function(b,k){const r=u0.apply(this,arguments);try{if(r&&!(FV.buy>0))Q.cast.push({ag:xBAg(b),k,al:allies.indexOf(b)>=0,t:100-timeLeft});}catch(e){}return r;};
  // intent: a utility target the plan wants while the bot is in a fight-free decision (counted once per 0.5 s per bot)
  window.xpuChk=function(){try{if(!running||FV.buy>0||!window.BotBrain)return;for(const L of [bots,allies])for(const b of L){if(!b||!b.alive||!b.g)continue;const X=xbvUtilX(b);if(!X)continue;const it=xbvUtil(b,!!(b.see>0),null,X);if(!it)continue;
   const ag=xBAg(b),ty=(XBV_TY[ag]||[]),ch=xBCh(b),now=performance.now();b.xpuT=b.xpuT||0;if(now-b.xpuT<600)continue;b.xpuT=now;Q.intent++;
   const w=it.want.find(t=>ty.includes(t));if(!w){Q.nocast[ag+':nowanttype']=(Q.nocast[ag+':nowanttype']||0)+1;continue;}
   const i=ty.indexOf(w),kk='cqe'[i];if(!(ch[kk]>=1)){Q.nocast[ag+':'+w+':nocharge']=(Q.nocast[ag+':'+w+':nocharge']||0)+1;continue;}
   const has=XBV_CAST[ag]&&XBV_CAST[ag][w]&&XBV_CAST[ag][w]();const oldpath=(ag==='Jett'&&w==='smoke')||(ag==='Omen'&&w==='smoke')||['flash','recon'].includes(w)||(ag==='Raze'&&w==='grenade');
   if(!has&&!oldpath)Q.nocast[ag+':'+w+':nocode']=(Q.nocast[ag+':'+w+':nocode']||0)+1;}}catch(e){}};return 1})()`);
 let rounds=0,lastBuy=true;
 for(let k=0;k<4000&&rounds<=ROUNDS;k++){await adv(100);
  if(xe('player.hp>0'))xe('pDie(null,"Vandal");true');xe('if(FV.buy>1)FV.buy=1;true');
  if(!xe('FV.buy>0'))xe('try{xpuChk()}catch(e){}true');
  rounds=xe('FV.r||0');}
 return {cast:JSON.parse(xe('JSON.stringify(QUT.cast)')),nocast:JSON.parse(xe('JSON.stringify(QUT.nocast)')),intent:xe('QUT.intent'),calls:xe('QUT.calls')};}
(async()=>{const all={cast:[],nocast:{},intent:0,calls:0};
 for(const s of SEEDS){try{const r=await play(s);all.cast.push(...r.cast);all.intent+=r.intent;all.calls+=r.calls;for(const k in r.nocast)all.nocast[k]=(all.nocast[k]||0)+r.nocast[k];
   console.log('seed',s,'casts',r.cast.length,'intents',r.intent,'utility calls',r.calls,'byKind',JSON.stringify(r.cast.reduce((m,c)=>(m[c.ag+'.'+c.k]=(m[c.ag+'.'+c.k]||0)+1,m),{})),'blocked',JSON.stringify(r.nocast));}catch(e){console.log('seed',s,'FAILED',e.message);}}
 console.log('POOLED casts',all.cast.length,'intents',all.intent,'utility calls',all.calls,'byKind',JSON.stringify(all.cast.reduce((m,c)=>(m[c.ag+'.'+c.k]=(m[c.ag+'.'+c.k]||0)+1,m),{})),'blocked',JSON.stringify(all.nocast));
 process.exit(0);})();