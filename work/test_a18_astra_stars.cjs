// Astra offline (wiki): an activated star returns after its cooldown (Gravity Well / Nova 60 s, Nebula 35 s), Dissipate returns it after 35 s (was 1.25 s), Nebula radius 4.75.
const {boot}=require('./page_harness.cjs');
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;let bad=0;const t=(c,m)=>{if(!c){bad++;console.log('FAIL',m);}};
 const adv=async ms=>{for(let x=0;x<ms;x+=50){H.advance(Math.min(50,ms-x)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async c=>{H.key(c,true);await adv(100);H.key(c,false);await adv(150);};
 xe('J.pick="Astra";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true');await adv(400);xe('FV.buy=0;true');await adv(300);
 t(xe('A18C.star.nebulaR')===4.75&&xe('A18C.star.dissipateDelay')===35,'constants');
 for(const [code,sec] of [['KeyE',35],['KeyC',60],['KeyQ',60]]){
  xe('J.a18.starQ=[];J.a18.starList.push({x:player.x+3,z:player.z,fx:null});J.cd={c:0,q:0,e:0,x:0};true');
  await tap(code);const q=xe('JSON.stringify(J.a18.starQ.map(v=>v-performance.now()/1000))');const v=JSON.parse(q)[0];
  t(v>sec-2&&v<sec+0.5,code+' star returns in '+sec+' s, got '+q);
 }
 const s0=xe('J.a18.stars');xe('J.a18.starQ=[performance.now()/1000-1];true');await adv(200);
 t(xe('J.a18.stars')===s0+1&&xe('J.a18.starQ.length')===0,'due star returns once');
 xe('FV.buy=1;true');await adv(100);t(xe('xBpOn()'),'buy phase on');{const n0=xe('J.a18.stars');xe('J.a18.starList.push({x:player.x+3,y:player.y,z:player.z,fx:null});a18TacLocal("s",[player.x+3,player.z]);true');t(xe('J.a18.stars')===n0+1&&xe('J.a18.starList.length')===0&&!(xe('(J.a18.starQ||[]).length')>0),'buy-phase recall is instant');}
 console.log(bad?'FAILED':'astra stars ok');process.exit(bad?1:0);
})();
