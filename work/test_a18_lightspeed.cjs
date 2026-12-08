// Waylay Lightspeed offline (wiki.playvalorant.com/Lightspeed: "EQUIP Lightspeed. FIRE to dash forward twice. ALT FIRE to dash
// forward once", 0.45 s per dash, ~9 m): Q draws it (0.8 s equip), FIRE = two dashes, ALT FIRE = one, each 9 m over 0.45 s.
// Was: one 11 m Jett dash (the second jDash() overwrote the first). Run: node work/test_a18_lightspeed.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=80)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Waylay";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 if(!xe('running&&mode==="five"'))fail('match did not start');
 const e0=H.errors.length; // load-phase notes (external manifest script) are not this test's
 xe(`window.__ls=[];const d0=window.ValorantFeel.dash;window.ValorantFeel.dash=function(f,s,l,dist,time){window.__ls.push([dist,time]);return d0.apply(this,arguments);};true`);
 // open line: try 8 yaws from spawn, keep the one with the longest free run (blocked() probe)
 const yw=xe(`(()=>{let best=0,by=0;for(let i=0;i<16;i++){const y=i*Math.PI/8,fx=-Math.sin(y),fz=-Math.cos(y);let d=0;for(;d<20;d+=0.25)if(blocked(player.x+fx*d,player.z+fz*d,0.3,player.y))break;if(d>best){best=d;by=y;}}return [by,best];})()`);
 if(yw[1]<19)console.log('note: longest free run from spawn',yw[1]);
 const home=xe('[player.x,player.y,player.z]');
 const run=async(alt)=>{
  xe(`player.x=${home[0]};player.y=${home[1]};player.z=${home[2]};player.vx=0;player.vz=0;yaw=${yw[0]};pitch=0;J.dash=null;J.q=1;J.cd.q=0;J.a18.lsN=0;window.__ls.length=0;true`);
  await adv(200);
  await tap('KeyQ',80);
  if(!xe('!!(J.eq&&J.eq.st==="draw")'))fail((alt?'ALT':'FIRE')+': Q did not draw Lightspeed (equip) '+xe('JSON.stringify(J.eq)'));
  if(xe('J.q')!==1)fail('charge spent on the draw');
  await adv(900);H.mouse(alt?2:0,true);await adv(60);H.mouse(alt?2:0,false);
  await adv(1800);
  const p=xe('[player.x,player.z]'),moved=Math.hypot(p[0]-home[0],p[1]-home[2]);
  return {n:xe('window.__ls.length'),calls:xe('JSON.stringify(window.__ls)'),moved,q:xe('J.q')};
 };
 const F=await run(false);console.log('FIRE',JSON.stringify(F));
 if(F.n!==2)fail('FIRE: expected 2 dashes, got '+F.n+' '+F.calls);
 if(!/^\[\[9,0\.45\],\[9,0\.45\]\]$/.test(F.calls))fail('FIRE: dash params '+F.calls);
 if(F.q!==0)fail('FIRE: charge not spent');
 const A=await run(true);console.log('ALT',JSON.stringify(A));
 if(A.n!==1)fail('ALT FIRE: expected 1 dash, got '+A.n);
 if(yw[1]>=19){ if(!(F.moved>15&&F.moved<19.5))fail('FIRE moved '+F.moved.toFixed(2)+' m (want ~18)'); if(!(A.moved>7.5&&A.moved<10.5))fail('ALT moved '+A.moved.toFixed(2)+' m (want ~9)'); }
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,600));
 console.log(fails.length?fails.length+' FAILURES':'Lightspeed: FIRE two 9 m / 0.45 s dashes, ALT FIRE one');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
