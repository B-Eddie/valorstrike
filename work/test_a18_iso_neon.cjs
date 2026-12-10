// Iso Contingency / Undercut and Neon Fast Lane offline (wiki Contingency: 27.5 m, ALT FIRE 13.75 m at half speed, 5.4 s; Undercut: 22.5 m/s x 1.55 s = 34.9 m through
// terrain, 3 m radius, vulnerable + suppress 4 s; Fast Lane: vision-blocking walls 3.5 m apart). Run: node work/test_a18_iso_neon.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=80)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Iso";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 if(!xe('running&&mode==="five"'))fail('match did not start');
 const e0=H.errors.length;
 xe(`player.vx=0;player.vz=0;yaw=0;pitch=0;J.a18fx=[];true`);
 const conting=async(alt)=>{xe('J.a18fx.length=0;J.c=1;J.cd.c=0;true');await adv(100);await tap('KeyC');await adv(1500);H.mouse(alt?2:0,true);await adv(60);H.mouse(alt?2:0,false);await adv(200);
  return xe(`JSON.stringify((J.a18fx||[]).filter(e=>e.kind==="conting").map(e=>[+e.sp.toFixed(2),+e.t.toFixed(1)]))`);};
 const F=JSON.parse(await conting(false)),A=JSON.parse(await conting(true));console.log('conting',JSON.stringify(F),'alt',JSON.stringify(A));
 if(F.length!==1||Math.abs(F[0][0]-5.09)>0.02||F[0][1]<5.2||F[0][1]>5.45)fail('FIRE Contingency: '+JSON.stringify(F));
 if(A.length!==1||Math.abs(A[0][0]-2.55)>0.02)fail('ALT FIRE Contingency half speed: '+JSON.stringify(A));
 // vision: a live Contingency wall between two points blocks the shared sight check; gone, it does not
 const blk=xe(`(()=>{J.a18fx.length=0;const V=new THREE.Vector3;const a=new THREE.Vector3(0,1.6,10),dir=new THREE.Vector3(0,0,-1);
  const clear=jBlock(a,dir,20);
  a18Fx({kind:"conting",m:null,p:new THREE.Vector3(0,0,0),d:new THREE.Vector3(0,0,-1),t:3,sp:5});
  const wall=jBlock(a,dir,20);const side=jBlock(new THREE.Vector3(20,1.6,10),dir,20);
  J.a18fx.length=0;
  a18Fx({kind:"wallg",m:null,t:3,fl:{o:new THREE.Vector3(0,0,0),d:new THREE.Vector3(0,0,-1)}});
  const fl=jBlock(new THREE.Vector3(0,1.6,-10),new THREE.Vector3(1,0,0),10); // sideways across the lane walls? starts on the centre line: crosses +1.75 wall
  const out=jBlock(new THREE.Vector3(5,1.6,-10),new THREE.Vector3(0,0,-1),20); // parallel, outside the lane
  J.a18fx.length=0;return JSON.stringify({clear,wall,side,fl,out});})()`);
 console.log('vision',blk);const B=JSON.parse(blk);
 if(B.clear||!B.wall||B.side)fail('Contingency vision wall '+blk);
 if(!B.fl||B.out)fail('Fast Lane vision walls '+blk);
 // Undercut: wave through terrain along the aim, 3 m radius, 22.5 m/s
 xe(`J.a18fx.length=0;J.q=1;J.cd.q=0;const b0=bots.filter(b=>b.alive);window.__tb=b0.slice(0,3);window.__tb.forEach(b=>{b.vuln=0;b.supp=0;});
  const o=pEye(),d=jAim();const put=(b,t,off)=>{b.g.position.set(o.x+d.x*t-d.z*off,player.y||0,o.z+d.z*t+d.x*off);};put(__tb[0],28,0);put(__tb[1],10,5);put(__tb[2],40,0);true`);
 await adv(100);await tap('KeyQ');await adv(300);const early=xe('__tb.map(b=>b.vuln||0)');await adv(1800);
 const r=xe('__tb.map(b=>[b.vuln||0,b.supp||0])');console.log('undercut',JSON.stringify(r),'early',JSON.stringify(early));
 if(!(r[0][0]>0&&r[0][1]>0))fail('Undercut missed the bot 28 m down the aim (through terrain)');
 if(early[0]>0)fail('Undercut hit before the wave arrived (28 m at 22.5 m/s = 1.2 s)');
 if(r[1][0]>0)fail('Undercut hit a bot 5 m off the line (radius 3 m)');
 if(r[2][0]>0)fail('Undercut hit a bot 40 m out (range 34.9 m)');
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,600));
 console.log(fails.length?fails.length+' FAILURES':'Iso Contingency / Undercut + Fast Lane vision walls');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
