// Viper Toxic Screen offline: a 4 m tall wall, one segment per 2 m emitter, sight block kept as sphere records; toggling it off removes the wall.
const {boot}=require('./page_harness.cjs');
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;let bad=0;const t=(c,m)=>{if(!c){bad++;console.log('FAIL',m);}};
 const adv=async ms=>{for(let x=0;x<ms;x+=50){H.advance(Math.min(50,ms-x)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async c=>{H.key(c,true);await adv(100);H.key(c,false);await adv(200);};
 xe('J.pick="Viper";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true');await adv(400);xe('FV.buy=0;J.e=1;J.cd.e=0;true');await adv(300);
 const s0=xe('J.smokes.length');await tap('KeyE');
 t(xe('J.smokes.length')-s0===15,'15 emitters: '+(xe('J.smokes.length')-s0));
 const L=()=>xe('J.a18.screenM.filter(m=>m.parent).length');
 t(L()===30,'15 spheres + 15 wall segments in the scene: '+L());
 t(xe('J.a18.screenM.filter(m=>m.geometry&&m.geometry.parameters&&m.geometry.parameters.height===4).length')===15,'segments are 4 m tall');
 xe('J.cd.e=0;true');await tap('KeyE');await adv(800);
 t(xe('J.a18.screenM')===0,'toggled off');
 console.log(bad?'FAILED':'toxic screen ok');process.exit(bad?1:0);
})();
