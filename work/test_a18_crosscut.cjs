// Veto Crosscut offline (wiki.playvalorant.com/Crosscut): placed up to 20 m, teleport from within its 30 m radius, about 1.6 s delay.
// Run: node work/test_a18_crosscut.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=40)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Veto";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 const e0=H.errors.length;
 xe('pitch=0;J.c=2;J.cd.c=0;player.hp=1e6;true');
 await tap('KeyC');await adv(100);
 const q=xe('J.a18.xcut?[J.a18.xcut.x,J.a18.xcut.z]:null');if(!q)return fail('C did not place a vortex');
 const d0=xe(`Math.hypot(player.x-${q[0]},player.z-${q[1]})`);console.log('placed',d0.toFixed(1),'m away');if(d0>20.5)fail('placed '+d0+' m (> 20)');
 const px=xe('player.x');xe(`player.x=${q[0]}+40;true`);await adv(100);await tap('KeyC');await adv(2200);
 if(!xe('!!J.a18.xcut'))fail('teleported from 40 m (radius is 30 m)');
 if(Math.abs(xe('player.x')-(q[0]+40))>0.5)fail('moved although too far');
 xe(`player.x=${q[0]}+20;player.z=${q[1]};true`);await adv(100);await tap('KeyC');await adv(800);
 if(Math.abs(xe(`player.x-${q[0]}`))<1)fail('teleported before the windup (0.8 s)');
 await adv(1200);
 if(Math.hypot(xe(`player.x-${q[0]}`),xe(`player.z-${q[1]}`))>1)fail('did not arrive at the vortex after ~1.6 s');
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,400));
 console.log(fails.length?fails.length+' FAILURES':'Crosscut: 20 m cast, 30 m radius, 1.6 s delay');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
