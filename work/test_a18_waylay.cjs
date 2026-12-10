// Waylay offline (wiki Refract: 1 s windup, 8 s to reactivate, travel 0.35-2 s by distance, immune, 0.2 s self-blind; Saturate: 6 m, 0.6 s windup, 3 s hinder).
// Run: node work/test_a18_waylay.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=80)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Waylay";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 if(!xe('running&&mode==="five"'))fail('match did not start');
 const e0=H.errors.length;
 const far=()=>xe(`bots.forEach(b=>{b.g.position.set(player.x+400,player.y||0,player.z+400);});true`);
 // Refract
 xe('J.e=1;J.cd.e=0;true');await adv(100);const home=xe('[player.x,player.y,player.z]');await tap('KeyE');await adv(100);
 if(!xe('!!J.a18.mark'))fail('E did not place the Refract marker');
 xe('player.x+=6;true');await adv(100);await tap('KeyE');await adv(100);
 if(xe('J.a18.refTr>0'))fail('returned during the 1 s windup');
 if(!xe('!!J.a18.mark'))fail('the marker was spent by a windup press');
 await adv(1000);await tap('KeyE');await adv(100);
 const tr=xe('J.a18.refTr');console.log('travel',tr);
 if(!(tr>0.15&&tr<0.5))fail('6 m should travel ~0.4 s (0.1 s elapsed), got '+tr);
 const hp0=xe('player.hp');xe('hurt(player,20,"test");true');if(xe('player.hp')!==hp0)fail('not immune while travelling');
 await adv(700);
 const p=xe('[player.x,player.z]');if(Math.hypot(p[0]-home[0],p[1]-home[2])>0.5)fail('did not arrive at the marker '+JSON.stringify(p));
 if(xe('!!J.a18.mark'))fail('marker still there after arrival');
 // expiry
 xe('J.e=1;J.cd.e=0;true');await adv(100);await tap('KeyE');await adv(9300);
 if(xe('!!J.a18.mark'))fail('marker should fade after 1 + 8 s');
 // Saturate
 far();xe('J.c=1;J.cd.c=0;bots.forEach(b=>{b.hind=0;});true');
 const ok=xe(`(()=>{const o=pEye(),d=jAim(),p=a18Aim(14);window.__sp=p;const bs=bots.filter(b=>b.alive).slice(0,2);window.__sb=bs;
  const put=(b,r)=>{for(let i=0;i<16;i++){const an=i*Math.PI/8,x=p.x+Math.sin(an)*r,z=p.z+Math.cos(an)*r;b.g.position.set(x,p.y,z);if(!blocked(x,z,0.3,p.y)&&los(new THREE.Vector3(p.x,p.y+1.3,p.z),new THREE.Vector3(x,p.y+1,z)))return true;}return false;};
  return put(bs[0],5)&&put(bs[1],8);})()`);
 if(!ok)fail('no clear test spots near the aim point on this map');
 await tap('KeyC');await adv(1400);
 const h=xe('__sb.map(b=>b.hind||0)');console.log('saturate hind',JSON.stringify(h));
 if(!(h[0]>0))fail('bot 5 m from the cluster (r 6 m) was not hindered');
 if(h[1]>0)fail('bot 8 m away was hindered');
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,600));
 console.log(fails.length?fails.length+' FAILURES':'Waylay Refract windup / 8 s / travel / immune; Saturate 6 m');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
