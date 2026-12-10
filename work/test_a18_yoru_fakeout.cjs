// Yoru Fakeout offline (wiki Fakeout: FIRE sends the image running, ALT FIRE places a silent stationary echo; it flashes only after an enemy shoots / sees it
// (0.6 s windup, max 2 s), expires silently after 10 s). Run: node work/test_a18_yoru_fakeout.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=80)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Yoru";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 if(!xe('running&&mode==="five"'))fail('match did not start');
 const e0=H.errors.length;
 xe(`window.__bl=[];const b0=a18Blind;a18Blind=function(p,bl){window.__bl.push(bl);return b0.apply(this,arguments);};yaw=0;pitch=0;true`);
 const far=()=>xe(`bots.forEach(b=>{b.g.position.set(player.x+400,player.y||0,player.z+400);});true`);
 const cast=async(alt)=>{xe('J.a18fx=(J.a18fx||[]).filter(e=>e.kind!=="decoy");J.c=1;J.cd.c=0;window.__bl.length=0;true');far();await adv(100);await tap('KeyC');await adv(1500);H.mouse(alt?2:0,true);await adv(60);H.mouse(alt?2:0,false);await adv(200);
  return xe(`JSON.stringify((J.a18fx||[]).filter(e=>e.kind==="decoy").map(e=>[!!e.still,+e.t.toFixed(1)]))`);};
 const F=JSON.parse(await cast(false)),A=JSON.parse(await cast(true));console.log('fire',JSON.stringify(F),'alt',JSON.stringify(A));
 if(F.length!==1||F[0][0])fail('FIRE: the image should run: '+JSON.stringify(F));
 if(A.length!==1||!A[0][0])fail('ALT FIRE: the echo should be stationary: '+JSON.stringify(A));
 await adv(10500);
 if(xe('(J.a18fx||[]).some(e=>e.kind==="decoy")'))fail('decoy outlived 10 s');
 if(xe('window.__bl.length')!==0)fail('expired without a trigger but flashed: '+xe('JSON.stringify(window.__bl)'));
 // an enemy that sees it triggers: 0.6 s later a 2 s flash
 await cast(true);
 const spot=xe(`(()=>{const e=J.a18fx.find(e=>e.kind==="decoy"),b=bots.find(b=>b.alive);window.__b=b;for(let i=0;i<16;i++){const an=i*Math.PI/8,x=e.p.x+Math.sin(an)*8,z=e.p.z+Math.cos(an)*8;b.g.position.set(x,e.p.y-1,z);b.g.rotation.y=Math.atan2(e.p.x-x,e.p.z-z);
    if(!blocked(x,z,0.3,e.p.y-1)&&los(new THREE.Vector3(x,b.g.position.y+1.6,z),new THREE.Vector3(e.p.x,e.p.y,e.p.z)))return 1;}return 0;})()`);
 if(!spot)fail('no clear sight spot near the decoy (test map)');
 await adv(300);const mid=xe('window.__bl.length');await adv(900);
 console.log('flash',xe('JSON.stringify(window.__bl)'),'mid',mid);
 if(mid!==0)fail('flashed before the 0.6 s windup');
 if(xe('JSON.stringify(window.__bl)')!=='[2]')fail('expected one 2 s flash after the trigger');
 if(xe('(J.a18fx||[]).some(e=>e.kind==="decoy")'))fail('decoy should be gone after the flash');
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,600));
 console.log(fails.length?fails.length+' FAILURES':'Fakeout: FIRE runs, ALT FIRE still, silent expiry, seen -> 0.6 s -> 2 s flash');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
