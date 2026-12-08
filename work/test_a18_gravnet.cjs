// Deadlock GravNet offline (wiki.playvalorant.com/GravNet: "Explodes on landing, forcing all players to crouch and move slowly" until the net is
// removed - indefinite since v7.10, 70 % slow, 6.5 m, 0.4 s windup, removal = a 1.5 s channel). A netted bot stays crouched and at 30 % speed
// past the old 8 s hold for as long as it cannot channel (enemy in sight), stands still while channelling, and is free 1.5 s after it starts.
// Was: b.teth = 8, a field nothing read offline. Run: node work/test_a18_gravnet.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=40)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Deadlock";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 if(!xe('running&&mode==="five"'))fail('match did not start');
 const e0=H.errors.length;
 xe('const h1=hurt;hurt=function(t){if(t&&t===window.__b)return;return h1.apply(this,arguments);};true'); // nobody kills the netted bot
 xe('window.__free=false;a18GnetFree=b=>window.__free;true');
 const p=xe('pitch=0;(()=>{const q=a18Aim(14);return [q.x,q.y,q.z];})()');
 xe(`(()=>{const b=bots.find(b=>b.alive);window.__b=b;b.gnet=null;b.g.position.set(${p[0]}+1,${p[1]},${p[2]});b.hp=100;})();J.e=1;J.cd.e=0;true`);
 const base=xe('botK(__b)');
 await tap('KeyE');
 if(xe('!!(J.eq&&J.eq.st!=="rec")')){await adv(350);H.mouse(0,true);await adv(60);H.mouse(0,false);}
 for(let i=0;i<4;i++){xe(`__b.g.position.set(${p[0]}+1,${p[1]},${p[2]});true`);await adv(50);}
 if(xe('!!__b.gnet'))fail('netted before the 0.4 s windup');
 for(let i=0;i<8;i++){xe(`__b.g.position.set(${p[0]}+1,${p[1]},${p[2]});true`);await adv(50);}
 if(!xe('!!__b.gnet'))fail('bot in range not netted after the windup');
 else{
  const k=xe('botK(__b)');if(Math.abs(k-base*0.3)>1e-6)fail('netted botK '+k+' want '+(base*0.3));
  for(let i=0;i<18;i++){await adv(500);xe('__b.hp=100;player.hp=100;true');} // 9 s: past the old 8 s hold
  if(!xe('!!(__b.alive&&__b.gnet)'))fail('net gone before removal (old 8 s hold?)');
  if(!xe('__b.cr===true'))fail('netted bot not crouched');
  xe('window.__free=true;true');await adv(100);
  if(xe('botK(__b)')!==0)fail('channelling bot still moves');
  await adv(1250);if(!xe('!!__b.gnet'))fail('freed before 1.5 s of channel');
  await adv(300);if(xe('!!__b.gnet'))fail('not freed after 1.5 s of channel');
  if(Math.abs(xe('botK(__b)')-base)>1e-6)fail('speed not back after removal');
 }
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,500));
 console.log(fails.length?fails.length+' FAILURES':'GravNet: 0.4 s windup, crouch + 70 % slow until a 1.5 s removal channel, no 8 s timeout');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
