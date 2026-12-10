// Phoenix Hot Hands ALT FIRE underhand lob (wiki Hot_Hands): short range. Run: node work/test_a18_hothands_lob.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 xe(`J.pick="Phoenix";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 const e0=H.errors.length;
 const go=async alt=>{xe('yaw=0;pitch=0.35;J.q=1;J.cd.q=0;J.phq=[];true');await adv(100);H.key('KeyQ',true);await adv(80);H.key('KeyQ',false);await adv(1800);H.mouse(alt?2:0,true);await adv(60);H.mouse(alt?2:0,false);await adv(120);
  console.log('q',xe('J.q'),'eq',xe('JSON.stringify(J.eq&&J.eq.st)'),'phq',xe('J.phq.length'));return xe('J.phq.length?JSON.stringify([J.phq[0].end,player.x,player.z]):"gone"');};
 const F=await go(false),A=await go(true);console.log('fire',F,'alt',A);
 const dist=r=>{if(r==='gone')return -1;const v=JSON.parse(r);return Math.hypot(v[0][0]-v[1],v[0][2]-v[2]);};
 const df=dist(F),da=dist(A);console.log('dist',df,da);
 if(!(da>0&&da<7.5))fail('ALT lob should land within ~6 m, got '+da);
 if(!(df>da+1))fail('FIRE throw should go farther than the lob: '+df+' vs '+da);
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,500));
 console.log(fails.length?fails.length+' FAILURES':'Hot Hands: FIRE far, ALT lob short');process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
