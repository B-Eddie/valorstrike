// (the harness frame loop does not run the A18 lane, so the lane is stepped by hand with a18Tick)
// Neon Relay Bolt (Q): instant throw, bounces once -> two impacts, a 5 m zone under EACH goes off after 1.0 s and concusses 2.5 s. Run: node work/test_a18_relay_bolt.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 xe(`J.pick="Neon";FV.pick="ascent";FV.srOn=0;window.xSwift=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 const e0=H.errors.length;
 // simpler end-to-end: cast, then check the zone timers with a bot placed on the first zone centre
 const r=JSON.parse(xe(`(()=>{const o=pEye();let pick=null;for(let a=0;a<24&&!pick;a++){yaw=a*0.26;pitch=-0.05;const d=jAim();const R=SovaBolt.relay([o.x,o.y-.15,o.z],[d.x,d.y,d.z],xBoltRay,(x,z,y)=>groundAt(x,z,.05,y));if(R.hits.length===2)pick={a,hits:R.hits};}
  if(!pick)return JSON.stringify({err:"no 2-impact aim"});
  yaw=pick.a*0.26;pitch=-0.05;bots.forEach((b,i)=>{b.hp=999;b.cnc=0;b.g.position.set(900+i*9,0,900)});const b=bots[0],g=pick.hits[0].g,g2=pick.hits[1].g;b.g.position.set(g[0],g[1],g[2]);const c=bots[1];c.g.position.set(g2[0],g2[1],g2[2]);
  window.__ck=[b,c];J.q=1;J.cd.q=0;jKey("KeyQ");return JSON.stringify({hits:pick.hits.map(h=>[h.t,h.g]),q:J.q})})()`));
 console.log(JSON.stringify(r));
 if(r.err){fail(r.err);}else{
  const T=[];for(let i=0;i<20;i++){await adv(250);xe('a18Tick(0.25);true');T.push(xe('__ck.map(b=>+((b.cnc||0).toFixed(2)))'));}
  console.log(JSON.stringify(T));
  const t1=r.hits[0][0],t2=r.hits[1][0];const at=(t,k)=>T[Math.min(19,Math.floor(t/0.25)-1)][k];
  if(at(t1+0.75,0)>0)fail('zone 1 concussed before its 1.0 s windup');
  if(!(at(t1+1.25,0)>1.5))fail('zone 1 did not concuss ~2.5 s after the windup: '+at(t1+1.25,0));
  if(!(at(t2+1.25,1)>1.5))fail('zone 2 (second impact) did not concuss: '+at(t2+1.25,1));
  if(Math.abs(at(t1+1.25,0)-2.5)>0.01)fail('concuss length is not 2.5 s: '+at(t1+1.25,0));
  if(r.q!==0)fail('Q charge not spent (q='+r.q+')');
 }
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,500));
 console.log(fails.length?fails.length+' FAILURES':'Relay Bolt checked');process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
