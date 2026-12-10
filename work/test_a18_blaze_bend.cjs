// Phoenix Blaze offline (wiki.playvalorant.com/Blaze: "hold Fire to bend the wall toward your crosshair", 8 s, 1-21 m): a tap = one straight wall;
// holding FIRE while turning bends it into pieces along the curved path. Run: node work/test_a18_blaze_bend.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 xe(`J.pick="Phoenix";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 if(!xe('running&&mode==="five"'))fail('match did not start');
 const e0=H.errors.length;
 const yw=xe(`(()=>{let best=0,by=0;for(let i=0;i<16;i++){const y=i*Math.PI/8,fx=-Math.sin(y),fz=-Math.cos(y);let d=0;for(;d<22;d+=0.25)if(blocked(player.x+fx*d,player.z+fz*d,0.3,player.y))break;if(d>best){best=d;by=y;}}return [by,best];})()`);
 const home=xe('[player.x,player.y,player.z]');
 const run=async(bend)=>{
  xe(`player.x=${home[0]};player.y=${home[1]};player.z=${home[2]};yaw=${yw[0]};pitch=0;J.walls.forEach(w=>jRel(w.m));J.walls=[];J.c=1;J.cd.c=0;true`);
  await adv(200);H.key('KeyC',true);await adv(60);H.key('KeyC',false);await adv(1000);
  H.mouse(0,true);
  if(bend===0){await adv(60);H.mouse(0,false);await adv(1500);if(xe('J.c')!==0)fail('tap: charge not spent');return xe(`JSON.stringify(J.walls.map(w=>[+w.ax.toFixed(2),+w.az.toFixed(2),+(2*w.h+1).toFixed(1)]))`);}
  for(let i=0;i<25;i++){ if(bend)xe(`yaw+=0.05;true`); await adv(50);}
  H.mouse(0,false);await adv(1200);if(xe('J.c')!==0)fail('Blaze charge not spent');
  return xe(`JSON.stringify(J.walls.map(w=>[+w.ax.toFixed(2),+w.az.toFixed(2),+(2*w.h+1).toFixed(1)]))`);
 };
 const T=JSON.parse(await run(0));console.log('tap',JSON.stringify(T));
 if(yw[1]>=14&&!(T.length===1&&Math.abs(T[0][2]-12)<1.2))fail('a tap should be one straight ~12 m wall: '+JSON.stringify(T));
 const S=JSON.parse(await run(false));console.log('straight',JSON.stringify(S));
 const B=JSON.parse(await run(true));console.log('bend',JSON.stringify(B));
 if(S.length<1)fail('no straight wall');
 if(yw[1]>=14){
  if(S.some(w=>Math.abs(w[0]-S[0][0])>0.05||Math.abs(w[1]-S[0][1])>0.05))fail('a held-straight Blaze must not bend');
  if(B.length<3)fail('bent Blaze should be several pieces, got '+B.length);
  const turn=B.length>1?Math.abs(Math.atan2(B[B.length-1][0],B[B.length-1][1])-Math.atan2(B[0][0],B[0][1])):0;
  if(!(turn>0.3))fail('bent wall did not turn ('+turn.toFixed(2)+' rad)');
 }
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,600));
 console.log(fails.length?fails.length+' FAILURES':'Blaze: tap straight, held bends');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
