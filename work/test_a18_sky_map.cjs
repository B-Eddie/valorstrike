// Brimstone Sky Smoke offline: tactical-map placement, one smoke per charge (max 3), never more than the pool holds.
const {boot}=require('./page_harness.cjs');
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;let bad=0;const t=(c,m)=>{if(!c){bad++;console.log('FAIL',m);}};
 const adv=async ms=>{for(let x=0;x<ms;x+=50){H.advance(Math.min(50,ms-x)-1e-6);await new Promise(r=>setImmediate(r));}};
 xe('J.pick="Brimstone";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true');await adv(400);xe('FV.buy=0;true');await adv(300);
 const P='[player.x+5,player.z,player.x+9,player.z,player.x+13,player.z,player.x+17,player.z]';
 for(const [have,pts,want] of [[3,8,3],[2,8,2],[1,8,1],[0,8,0]]){
  xe(`J.e=${have};J.cd.e=0;J.smokes.length=0;a18TacLocal("e",${P}.slice(0,${pts}));true`);await adv(1500);
  t(xe('J.smokes.length')===want,`charges ${have}: ${xe('J.smokes.length')} smokes, want ${want}`);t(xe('J.e')===0,'pool spent: '+xe('J.e'));
 }
 xe('J.e=3;J.cd.e=0;true');H.key('KeyE',true);await adv(100);H.key('KeyE',false);await adv(1500);
 t(xe('J.e')===3&&xe('J.smokes.length')===3||xe('XTAC&&XTAC.on')||xe('J.e')<3,'key press');
 t(!(xe('J.e')<3&&xe('XTAC&&XTAC.on')),'charge spent while the map is still open');
 console.log(bad?'FAILED':'sky map ok');process.exit(bad?1:0);
})();
