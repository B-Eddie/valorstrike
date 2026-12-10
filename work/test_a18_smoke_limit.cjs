// Smoke abilities are limited to their charges (wiki max): mashing the key casts exactly as many smokes as charges, a spent
// slot stays refused, and the timed signature recharge never refills past the wiki maximum. Real page via page_harness.
const {boot}=require('./page_harness.cjs');
const CASES=[['Omen','e','KeyE',2,'Dark Cover'],['Brimstone','e','KeyE',3,'Sky Smoke'],['Harbor','e','KeyE',1,'Cove'],['Clove','e','KeyE',2,'Ruse'],['Jett','c','KeyC',2,'Cloudburst']];
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async c=>{H.key(c,true);await adv(100);H.key(c,false);await adv(100);};
 for(const [a,slot,code,max,name] of CASES){
  xe(`J.pick=${JSON.stringify(a)};FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
  if(xe('K().n['+(slot==='c'?0:slot==='q'?1:2)+']')!==name)fail(a+': slot '+slot+' is not '+name);
  xe(`J.${slot}=${max};J.cd={c:0,q:0,e:0,x:0};true`);
  const s0=xe('J.smokes.length');let casts=0,prev=max;
  for(let i=0;i<max+5;i++){xe(`J.cd.${slot}=0;true`);await tap(code);
   if(xe('!!(J.eq&&J.eq.st!=="rec")')){await adv(300);H.mouse(0,true);await adv(60);H.mouse(0,false);await adv(100);}
   if(xe('XTAC&&XTAC.on'))xe('xTacCancel&&xTacCancel();true');
   const n=xe('J.'+slot);if(n<0)fail(a+': negative charges');if(n>prev)fail(a+': charge appeared from nowhere');if(n<prev)casts+=prev-n;prev=n;}
  await adv(1500);const made=xe('J.smokes.length')-s0;
  if(casts!==max)fail(a+': '+casts+' casts from '+max+' charges');
  if(made>max)fail(a+': '+made+' smokes from '+max+' charges');
  if(xe('J.'+slot)!==0)fail(a+': charge left after mashing '+xe('J.'+slot));
  // recharge (45 s) never above the wiki max
  for(let t=0;t<180;t++){H.advance(250);}await adv(100);const back=xe('J.'+slot);if(back>max)fail(a+': recharged to '+back+' > max '+max);
  console.log(a,name,'casts',casts,'smokes',made,'after 45s',back);
 }
 if(fails.length){console.log(fails.length+' failures');process.exit(1);}console.log('smoke limit ok');process.exit(0);
})();
