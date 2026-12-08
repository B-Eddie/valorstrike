// Miks M-pulse offline (wiki.playvalorant.com/M-pulse: "ALT FIRE to toggle between concuss or heal. FIRE to throw"; heals allies and self in
// range): C draws it, FIRE = concuss mode (enemies in range concussed, nobody healed), ALT FIRE = heal mode (Miks / allies inside the radius
// healed, nobody concussed). Was: always concussed AND healed the player 40 HP at any distance. Run: node work/test_a18_mpulse.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=40)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Miks";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 if(!xe('running&&mode==="five"'))fail('match did not start');
 const e0=H.errors.length;
 if(!xe('bots.some(b=>b.alive)&&allies.some(a=>a&&a.alive)'))fail('need a live bot and ally');
 const cast=async(alt,pitch)=>{
  xe(`yaw=${xe('yaw')};pitch=${pitch};J.c=2;J.cd.c=0;player.hp=50;true`);
  const p=xe('(()=>{const q=a18Aim(14);return [q.x,q.y,q.z];})()');
  xe(`(()=>{const b=bots.find(b=>b.alive),a=allies.find(a=>a&&a.alive);b.cnc=0;b.g.position.set(${p[0]}+1,${p[1]},${p[2]});a.hp=50;a.g.position.set(${p[0]}-1,${p[1]},${p[2]});window.__b=b;window.__a=a;})()`);
  await tap('KeyC');if(!xe('!!(J.eq&&J.eq.st==="draw")'))fail((alt?'ALT':'FIRE')+': C did not draw M-pulse');
  await adv(600);H.mouse(alt?2:0,true);await adv(40);H.mouse(alt?2:0,false);
  // hold the bot / ally on the point through the 0.5 s windup
  for(let i=0;i<14;i++){xe(`__b.g.position.set(${p[0]}+1,${p[1]},${p[2]});__a.g.position.set(${p[0]}-1,${p[1]},${p[2]});true`);await adv(50);}
  return {p,pd:Math.hypot(p[0]-xe('player.x'),p[2]-xe('player.z')),php:xe('player.hp'),ahp:xe('__a.hp'),cnc:xe('__b.cnc||0'),c:xe('J.c')};
 };
 const F=await cast(false,0);console.log('FIRE',JSON.stringify(F));
 if(!(F.cnc>0))fail('concuss mode: bot in range not concussed');
 if(F.ahp!==50)fail('concuss mode healed the ally');
 if(F.php!==50)fail('concuss mode healed the player ('+F.php+')');
 if(F.c!==1)fail('charge not spent');
 const A=await cast(true,0);console.log('ALT far',JSON.stringify(A));
 if(A.cnc>0)fail('heal mode concussed the bot');
 if(!(A.ahp>50))fail('heal mode: ally in range not healed');
 if(A.pd>6&&A.php!==50)fail('heal mode healed the player from '+A.pd.toFixed(1)+' m');
 const N=await cast(true,-1.4);console.log('ALT at feet',JSON.stringify(N));
 if(N.pd<5&&!(N.php>50))fail('heal mode: player inside the radius not healed');
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,500));
 console.log(fails.length?fails.length+' FAILURES':'M-pulse: FIRE concusses enemies only, ALT FIRE heals self / allies in range only');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
