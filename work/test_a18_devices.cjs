// Tejo Stealth Drone and Gekko Thrash offline as controlled devices (wiki.playvalorant.com/Stealth_Drone: "FIRE to take control. FIRE again to
// reveal and suppress nearby enemies in range and line of sight", 6 s, 16 m, 8 s suppress, recast cancels; wiki Thrash: "FIRE to take control.
// FIRE again to lunge and explode, detaining all players. FIRE while lunging to explode early", 11.22 m/s, 13 m / 0.8 s lunge, 5 m, 6 s detain),
// on the Owl Drone / Trailblazer control (J.dr): the body stays put, WASD moves the device, FIRE acts, the view comes back after.
// Was: both popped at the 14 m crosshair point. Run: node work/test_a18_devices.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=40)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 const click=async()=>{H.mouse(0,true);await adv(40);H.mouse(0,false);await adv(10);};
 const start=async a=>{xe(`J.pick=${JSON.stringify(a)};FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
  if(!xe('running&&mode==="five"'))fail(a+': match did not start');
  xe('if(!window.__hw){window.__hw=1;const h1=hurt;hurt=function(t){if(t===player||(t&&t===window.__b))return;return h1.apply(this,arguments);};}true'); // nobody dies mid-test
  // the longest free line from spawn
  const W=xe(`(()=>{let best=0,by=0;for(let i=0;i<16;i++){const y=i*Math.PI/8,fx=-Math.sin(y),fz=-Math.cos(y);let d=0;for(;d<25;d+=0.25)if(blocked(player.x+fx*d,player.z+fz*d,0.3,player.y))break;if(d>best){best=d;by=y;}}return [by,best];})()`);
  xe(`yaw=${W[0]};pitch=0;true`);return W;};
 const e0=H.errors.length;
 // ---- Tejo ----
 let W=await start('Tejo');console.log('Tejo free line',W[1]);
 const home=xe('[player.x,player.z]');
 xe('J.c=1;J.cd.c=0;true');await tap('KeyC');await adv(60);
 if(xe('!(J.dr&&J.dr.a18==="sdrone")'))fail('Tejo C did not take control of a Stealth Drone');
 else{
  if(xe('J.c')!==0)fail('drone charge not spent');
  if(!xe('document.getElementById("xDr").classList.contains("tj")'))fail('Tejo drone view has no tan wash (xDr.tj)');
  const d0=xe('[J.dr.p.x,J.dr.p.z]');H.key('KeyW',true);await adv(1000);H.key('KeyW',false);const d1=xe('[J.dr.p.x,J.dr.p.z]'),pm=xe('[player.x,player.z]');
  const mv=Math.hypot(d1[0]-d0[0],d1[1]-d0[1]);console.log('drone moved',mv.toFixed(2));
  if(W[1]>10&&!(mv>6&&mv<7.5))fail('drone moved '+mv.toFixed(2)+' m in 1 s (7 m/s)');
  if(Math.hypot(pm[0]-home[0],pm[1]-home[1])>0.05)fail('the body moved while controlling');
  xe(`(()=>{const b=bots.find(b=>b.alive);window.__b=b;b.supp=0;b.mark=0;b.det=1e9;const fx=-Math.sin(yaw),fz=-Math.cos(yaw);b.g.position.set(J.dr.p.x+fx*4,xFy(J.dr.p.x+fx*4,J.dr.p.z+fz*4,J.dr.p.y),J.dr.p.z+fz*4);})();true`);
  const far=xe(`(()=>{const b=bots.filter(b=>b.alive)[1];if(!b)return null;window.__f=b;b.supp=0;b.g.position.set(J.dr.p.x+40,b.g.position.y,J.dr.p.z);return 1;})()`);
  await click();await adv(60);
  const s=xe('JSON.stringify([__b.supp,__b.mark,!!J.dr])');console.log('pulse',s);const S=JSON.parse(s);
  if(!(S[0]>7.5))fail('bot 4 m from the drone not suppressed 8 s: '+S[0]);
  if(!(S[1]>2.5))fail('bot not revealed: '+S[1]);
  if(S[2])fail('control did not end after the pulse');
  if(far&&xe('__f.supp>0'))fail('bot 40 m away suppressed');
  xe('__b.det=0;true');
 }
 xe('J.c=1;J.cd.c=0;true');await tap('KeyC');await adv(100);await tap('KeyC');await adv(60);
 if(xe('!!J.dr'))fail('recasting C did not cancel the drone');
 if(xe('J.c')!==0)fail('cancelled drone refunded the charge');
 await tap('KeyC');await adv(60);if(xe('!!J.dr'))fail('C with no charge took control');
 // ---- Gekko ----
 W=await start('Gekko');console.log('Gekko free line',W[1]);
 xe('J.ult=K().u;true');await tap('KeyX');await adv(60);
 if(xe('!(J.dr&&J.dr.a18==="thrash")'))fail('Gekko X did not take control of Thrash');
 else{
  if(xe('J.ult')!==0)fail('ult not spent');
  const d0=xe('[J.dr.p.x,J.dr.p.z]');H.key('KeyW',true);await adv(500);H.key('KeyW',false);const d1=xe('[J.dr.p.x,J.dr.p.z]');
  const mv=Math.hypot(d1[0]-d0[0],d1[1]-d0[1]);console.log('thrash moved',mv.toFixed(2));
  if(W[1]>12&&!(mv>5&&mv<6.2))fail('Thrash moved '+mv.toFixed(2)+' m in 0.5 s (11.22 m/s)');
  const free=xe(`(()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let d=0;for(;d<14;d+=0.25)if(blocked(J.dr.p.x+fx*d,J.dr.p.z+fz*d,0.25,J.dr.p.y-0.5))break;return d;})()`);console.log('free ahead of thrash',free);
  const at=Math.min(12,free-1);
  xe(`(()=>{const b=bots.find(b=>b.alive);window.__b=b;b.det=0;const fx=-Math.sin(yaw),fz=-Math.cos(yaw),x=J.dr.p.x+fx*${at},z=J.dr.p.z+fz*${at};b.g.position.set(x,xFy(x,z,J.dr.p.y),z);})();true`);
  await click();
  for(let i=0;i<20&&xe('!!J.dr');i++)await adv(50);
  if(xe('!!J.dr'))fail('lunge did not end control');
  const det=xe('__b.det');console.log('detain',det);if(!(det>4.5&&det<=6))fail('bot at the lunge end not detained 6 s: '+det);
 }
 xe('J.ult=K().u;true');await tap('KeyX');await adv(60);
 if(xe('!(J.dr&&J.dr.a18==="thrash")'))fail('second Thrash not controlled');
 else{ await click();await adv(200);await click();await adv(60);
  if(xe('!!J.dr'))fail('FIRE while lunging did not explode early');
  }
 await adv(800);xe('J.ult=K().u;true');await tap('KeyX');await adv(300);if(xe('!(J.dr&&J.dr.a18==="thrash")'))fail('third Thrash not controlled');await tap('KeyX');await adv(60);if(xe('!!J.dr'))fail('recasting X did not cancel Thrash');
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,500));
 console.log(fails.length?fails.length+' FAILURES':'Stealth Drone / Thrash: controlled (body still), FIRE pulses (suppress 8 s, reveal) / lunges and detains 6 s, recast cancels');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
