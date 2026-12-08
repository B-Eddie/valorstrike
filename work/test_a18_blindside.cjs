// Yoru Blindside offline (wiki.playvalorant.com/Blindside: "FIRE to throw. After bouncing off a surface, explode, flashing all players
// looking at it"; 0.6 s windup after the surface hit, 1.5 s flash, fades after ~2 s in the air without a hit). Thrown at a wall: it flies
// the bolt arc, bounces, and the flash goes off 0.6 s after the bounce near the wall (not at the 14 m crosshair point after 0.6 s);
// thrown at the open sky: no flash. Run: node work/test_a18_blindside.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=40)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Yoru";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 if(!xe('running&&mode==="five"'))fail('match did not start');
 const e0=H.errors.length;
 xe(`window.__fl=[];const f0=xFlashBots;xFlashBots=function(p,bl){window.__fl.push({t:performance.now()/1000,p:[p.x,p.y,p.z],bl});return f0.apply(this,arguments);};true`);
 // a wall 5-12 m away at eye height
 const W=xe(`(()=>{const o=pEye();for(let i=0;i<32;i++){const y=i*Math.PI/16,h=xBoltRay([o.x,o.y,o.z],[-Math.sin(y),0,-Math.cos(y)],40);if(h&&h.distance>5&&h.distance<12)return [y,h.distance];}return null;})()`);
 if(!W){fail('no wall 5-12 m from spawn');}
 else{
  xe(`yaw=${W[0]};pitch=0;J.q=1;J.cd.q=0;window.__fl.length=0;true`);
  const t0=xe('performance.now()/1000');await tap('KeyQ');
  const fx=xe('JSON.stringify((J.a18fx||[]).filter(e=>e.kind==="blindside").map(e=>({at:e.at,hit:e.hit,b:e.bounce})))');console.log('lane',fx);
  const L=JSON.parse(fx)[0];
  if(!L)fail('no blindside lane after Q');
  else{
   if(!L.hit)fail('wall throw did not register a bounce');
   if(Math.abs(L.at-(L.b[3]+0.6))>1e-6)fail('pop not 0.6 s after the bounce: '+L.at+' vs '+L.b[3]);
   const bd=Math.hypot(L.b[0]-xe('player.x'),L.b[2]-xe('player.z'));if(Math.abs(bd-W[1])>1.5)fail('bounce '+bd.toFixed(2)+' m away, wall at '+W[1].toFixed(2));
   await adv(Math.max(0,(L.at-0.15)*1000));if(xe('window.__fl.length'))fail('flash before the windup ended');
   await adv(400);const F=xe('JSON.stringify(window.__fl)');console.log('flash',F);const f=JSON.parse(F);
   if(f.length!==1)fail('expected 1 flash, got '+f.length);
   else{ const dt=f[0].t-t0;if(Math.abs(dt-L.at)>0.12)fail('flash at '+dt.toFixed(3)+' s, want '+L.at.toFixed(3));
    const dw=Math.hypot(f[0].p[0]-L.b[0],f[0].p[2]-L.b[2]);if(dw>3)fail('flash '+dw.toFixed(2)+' m from the bounce point');
    if(Math.abs(f[0].bl-1.5)>1e-9)fail('flash '+f[0].bl+' s'); }
   if(xe('(J.a18fx||[]).some(e=>e.kind==="blindside")'))fail('lane left after the pop');
  }
 }
 // open sky: no surface within 2 s -> no flash
 xe(`pitch=1.45;J.q=1;J.cd.q=0;window.__fl.length=0;true`);await tap('KeyQ');await adv(3000);
 if(xe('window.__fl.length'))fail('sky throw flashed');
 if(xe('(J.a18fx||[]).some(e=>e.kind==="blindside")'))fail('sky throw lane not cleared');
 if(xe('J.q')!==0)fail('charge not spent');
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,500));
 console.log(fails.length?fails.length+' FAILURES':'Blindside: thrown, bounces off the wall, flashes 0.6 s later near it; no flash without a surface');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
