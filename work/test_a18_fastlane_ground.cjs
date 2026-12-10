// Neon Fast Lane footprint: walls ride the floor surface (also when cast airborne) and stop at terrain. Run: node work/test_a18_fastlane_ground.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 xe(`J.pick="Neon";FV.pick="ascent";FV.srOn=0;window.xSwift=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 const e0=H.errors.length;
 const r=JSON.parse(xe(`(()=>{const o={x:player.x,y:player.y,z:player.z};let best=null,first=null;
  for(let a=0;a<16;a++){const yw=a*Math.PI/8,d=new THREE.Vector3(-Math.sin(yw),0,-Math.cos(yw));
   const g=neoxFLPlan(o,d),h=neoxFastLane({x:o.x,y:o.y+3,z:o.z},yw,4),mesh=h.fx.objs[0],air=neoxFLPlan({x:o.x,y:o.y+3,z:o.z},d);
   const gr=groundAt(o.x,o.z,0.15,o.y);let maxErr=0;const sx=-d.z,sz=d.x;
   g.ys.forEach((arr,k)=>arr.forEach((y,i)=>{const s=-g.back+(g.len+g.back)*i/g.n,sg=k?1:-1,x=o.x+d.x*s+sx*sg*1.75,z=o.z+d.z*s+sz*sg*1.75;let m=groundAt(x,z,0.15,y);maxErr=Math.max(maxErr,Math.abs(m-y));}));
   const o2={a,len:g.len,ref:g.ref,airRef:air.ref,airLen:air.len,meshY:mesh.position.y,gr,maxErr,n:g.n};h.end();
   if(!best||g.len<best.len)best=o2; if(a===0)first=o2;}
  return JSON.stringify({best,first});})()`));
 console.log(JSON.stringify(r));
 const f=r.first,b=r.best;
 for(const o of [f,b]){
  if(Math.abs(o.airRef-o.gr)>1e-6)fail('airborne ref floor '+o.airRef+' != floor '+o.gr);
  if(Math.abs(o.meshY-o.gr)>1e-6)fail('wall mesh base '+o.meshY+' not on the floor '+o.gr);
  if(o.maxErr>1e-6)fail('segment bases off the floor by '+o.maxErr);
  if(Math.abs(o.airLen-o.len)>1e-6)fail('airborne len differs '+o.airLen+' vs '+o.len);}
 if(!(b.len<45))fail('no direction stopped at terrain: min len '+b.len);
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,500));
 console.log(fails.length?fails.length+' FAILURES':'Fast Lane: walls on the floor when airborne, stop at terrain');process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
