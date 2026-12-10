// KAY/O ZERO/point and NULL/cmd show a violet expanding ring (showcase video); rings end on their own clock. Run: node work/test_a18_kayo_fx.cjs
const {boot}=require('./page_harness.cjs');const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(c)=>{H.key(c,true);await adv(40);H.key(c,false);};
 xe('J.pick="KAY/O";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true');await adv(400);xe('FV.buy=0;true');await adv(300);
 const n=()=>xe('(J.a18fx||[]).filter(f=>f.kind==="kring").length');
 xe('J.e=1;J.cd.e=0;true');await tap('KeyE');await adv(1200);const a=n();
 xe('J.ult=8;true');await tap('KeyX');await adv(100);const b=n();
 if(!(b>=1))fail('NULL/cmd cast made no ring ('+a+'/'+b+')');
 await adv(4000);xe('1');const c=n();if(c>1)fail('rings not cleaned up: '+c);
 const pr=xe('Math.max(...(J.a18fx||[]).filter(f=>f.kind==="ncmd").map(f=>f.t))');
 console.log('rings',a,b,c);if(fails.length)process.exit(1);console.log('ok');})();
