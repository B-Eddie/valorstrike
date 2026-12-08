// Veto Interceptor offline (wiki.playvalorant.com/Interceptor: "FIRE to place. REACTIVATE to activate. While active, destroy any enemy utility
// ... in range and line of sight. Can be recalled"; 9 s active, 18 m, deploys 7 m ahead, cooldown 45 s / 20 s recalled). E places it idle
// (no timeout, no cooldown yet, enemy utility untouched), E again activates it for 9 s (enemy thrown utility in range is shot down), the
// 45 s cooldown starts when it ends; USE (F) aimed at a placed one recalls it with a 20 s cooldown. Was: active at once for 30 s, 45 s
// cooldown from the placement. Run: node work/test_a18_interceptor.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=40)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Veto";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 if(!xe('running&&mode==="five"'))fail('match did not start');
 const e0=H.errors.length;
 xe('const h1=hurt;hurt=function(t){if(t===player)return;return h1.apply(this,arguments);};true'); // keep Veto alive through the waits
 const orb=()=>xe(`(()=>{const c=J.a18.cept.p,m=new THREE.Mesh(orbGeo,new THREE.MeshBasicMaterial());const a=new THREE.Vector3(c.x+(player.x-c.x)*0.4,(c.y||0)+1.5,c.z+(player.z-c.z)*0.4);m.position.copy(a);scene.add(m);const o={m,a,b:a.clone(),t:0,en:true,w:6};J.orbs.push(o);window.__o=o;return 1;})()`);
 const live=()=>xe('J.orbs.includes(window.__o)');
 xe('yaw=yaw;pitch=-0.12;J.e=1;J.cd.e=0;J.a18.rcT=0;true');
 await tap('KeyE');await adv(100);
 const st=()=>xe('JSON.stringify(J.a18.cept?{st:J.a18.cept.st,t:J.a18.cept.t,d:Math.hypot(J.a18.cept.p.x-player.x,J.a18.cept.p.z-player.z)}:null)');
 console.log('placed',st(),'e',xe('J.e'),'rcT',xe('J.a18.rcT'));
 const s1=JSON.parse(st());
 if(!s1||s1.st!=='idle')fail('E did not place an idle Interceptor');
 else{
  if(s1.d>7.5)fail('placed '+s1.d.toFixed(2)+' m ahead (wiki 7 m)');
  if(xe('J.e')!==0)fail('charge not spent');
  if(xe('J.a18.rcT>0'))fail('cooldown started at the placement');
  orb();await adv(300);if(!live())fail('idle Interceptor shot down enemy utility');
  await adv(12000);if(!xe('!!(J.a18.cept&&J.a18.cept.st==="idle")'))fail('idle Interceptor timed out');
  await tap('KeyE');await adv(60);const s2=JSON.parse(st());
  if(!s2||s2.st!=='on'||Math.abs(s2.t-9)>0.2)fail('E again did not activate it for 9 s '+JSON.stringify(s2));
  orb();await adv(150);if(live())fail('active Interceptor left enemy utility in range');
  await adv(8000);if(!xe('!!J.a18.cept'))fail('ended before 9 s');
  await adv(1200);if(xe('!!J.a18.cept'))fail('still up after 9 s');
  const rc=xe('J.a18.rcT');if(!(rc>43&&rc<=45))fail('cooldown after it ended '+rc+' (want 45)');
 }
 // recall: place, aim at it, USE
 xe('J.e=1;J.cd.e=0;J.a18.rcT=0;true');await tap('KeyE');await adv(100);
 if(!xe('!!J.a18.cept'))fail('second placement failed');
 else{ xe('(()=>{const c=J.a18.cept.p,e=pEye(),dx=c.x-e.x,dy=c.y-e.y,dz=c.z-e.z;yaw=Math.atan2(-dx,-dz);pitch=Math.atan2(dy,Math.hypot(dx,dz));})();true');
  xe('xdUse();true');await adv(100);
  if(xe('!!J.a18.cept'))fail('USE did not recall it');
  const rc=xe('J.a18.rcT');if(!(rc>19&&rc<=20))fail('recall cooldown '+rc+' (want 20)');
  if(xe('(J.a18fx||[]).some(e=>e.kind==="ceptor")'))fail('recalled device left in the fx lane'); }
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,500));
 console.log(fails.length?fails.length+' FAILURES':'Interceptor: placed idle, E activates 9 s (shoots enemy utility), 45 s after it ends, USE recalls with 20 s');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
