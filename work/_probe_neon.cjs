const {boot}=require('./page_harness.cjs');
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=80)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Neon";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 console.log('run',xe('running&&mode'));
 xe(`player.vx=0;player.vz=0;yaw=0;pitch=0;true`);
 await tap('KeyE');await adv(900);
 console.log('gear',xe('JSON.stringify({g:J.a18&&J.a18.gear,s:J.a18&&J.a18.slides,f:J.a18&&J.a18.fuel,eq:J.eq&&J.eq.k})'));
 H.key('KeyW',true);await adv(400);
 const p0=xe('JSON.stringify([player.x,player.z,player.ch||0])');
 H.mouse(2,true);await adv(40);H.mouse(2,false);
 console.log('dash',xe('JSON.stringify(J.dash)'));
 for(let i=0;i<8;i++){await adv(100);console.log(i,xe('JSON.stringify([+player.x.toFixed(2),+player.z.toFixed(2),+(player.ch||0).toFixed(2),!!J.dash,J.dash&&+J.dash.v.toFixed(1),+(player.vz||0).toFixed(2),XSFX.err,XSFX.pool&&XSFX.pool.segs.filter(s=>s.m.visible).length])'));}
 H.key('KeyW',false);
 console.log('p0',p0,'errs',H.errors.slice(0,3).map(String));process.exit(0);
})();
