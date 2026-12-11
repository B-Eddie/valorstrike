const {boot}=require('./page_harness.cjs');
(async()=>{
 const H=boot({real3:true,seed:3,glb:true}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=60)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Phoenix";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(1500);
 xe('J.ult=K().u;true');await tap('KeyX');
 for(let i=0;i<7;i++){await adv(150);console.log(i,xe('JSON.stringify({rib:+(J.rib||0).toFixed(2),t:+XRIB.t.toFixed(2),last:XAF.last,err:XRIB.err,aferr:XAF.err,vig:XRIB.el&&XRIB.el.v.style.opacity,fl:!!(XAF.rig.Phoenix&&XAF.rig.Phoenix.ribFl&&XAF.rig.Phoenix.ribFl.g.visible)})'));}
 // bots: force a bot Phoenix ult start
 console.log(xe('(()=>{const b=bots.find(b=>b.alive);return b?b.name+" "+!!(b.xm&&b.xm.m):"none"})()'));
 console.log('errs',H.errors.slice(0,5).map(e=>String(e&&e.stack||e).slice(0,300)));process.exit(0);
})();
