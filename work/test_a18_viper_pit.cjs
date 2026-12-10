// Viper's Pit (wiki): 1 s channel then 5 s expansion, centred where it was cast (not following the caster).
const {boot}=require('./page_harness.cjs');
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;let bad=0;const t=(c,m)=>{if(!c){bad++;console.log('FAIL',m);}};
 const adv=async ms=>{for(let x=0;x<ms;x+=50){H.advance(Math.min(50,ms-x)-1e-6);await new Promise(r=>setImmediate(r));}};
 xe('J.pick="Viper";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true');await adv(400);xe('FV.buy=0;J.ult=K().u;J.cd.x=0;true');await adv(300);
 H.key('KeyX',true);await adv(100);H.key('KeyX',false);
 t(xe('!!J.a18.pit'),'pit cast');const c0=xe('JSON.stringify([J.a18.pitP.x,J.a18.pitP.z])');
 const r=()=>xe('(J.smokes.find(q=>q.m===J.a18.pitM)||{}).r');
 await adv(500);const r1=r();await adv(3000);const r2=r();await adv(4000);const r3=r();
 t(r1<2.5,'starts small '+r1);t(r2>r1+1&&r2<8.9,'expanding '+r2);t(Math.abs(r3-9)<0.05,'full 9 m after 6 s '+r3);
 xe('player.x+=20;true');await adv(100);t(xe('JSON.stringify([J.a18.pitP.x,J.a18.pitP.z])')===c0,'centre stays where it was cast');
 console.log(bad?'FAILED':'viper pit ok');process.exit(bad?1:0);
})();
