// Vyse Razorvine offline (wiki.playvalorant.com/Razorvine: "FIRE to throw. Razorvine stealths after landing. INTERACT to create a zone that
// slows and deals damage when players move through it"; 6 s incl. 0.2 s windup, 6.25 m, 10 damage per 1.25 m moved, 15 % slow). C places
// it idle (no damage), USE (F) creates the zone: an enemy walking 5 m inside takes 4 x 10, a still one nothing, a bot inside is slowed 15 %,
// the zone is gone after 6 s. Was: a 15/s zone live at once for 30 s. Run: node work/test_a18_razorvine.cjs
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const tap=async(code,ms=40)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Vyse";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 if(!xe('running&&mode==="five"'))fail('match did not start');
 const e0=H.errors.length;
 xe('window.__dmg=0;const j1=jHit;jHit=function(b,n,w){if(b===window.__b&&w==="Razorvine")window.__dmg+=n;window.__rz=w==="Razorvine";try{return j1.apply(this,arguments);}finally{window.__rz=false;}};const h1=hurt;hurt=function(t){if(t===player||(t===window.__b&&!window.__rz))return;return h1.apply(this,arguments);};true');
 const p=xe('pitch=0;(()=>{const q=a18Aim(14);return [q.x,q.y,q.z];})()');
 xe(`(()=>{const b=bots.find(b=>b.alive);window.__b=b;b.det=1e9;b.hp=100;b.g.position.set(${p[0]},${p[1]},${p[2]});})();J.c=2;J.cd.c=0;true`);
 const walk=async(m)=>{const n=Math.round(m/0.25);for(let i=0;i<n;i++){xe(`__b.hp=100;__b.g.position.set(${p[0]}-2.5+${(i+1)*0.25*5/m},${p[1]},${p[2]});true`);await adv(50);}};
 await tap('KeyC');await adv(100);
 if(!xe('(J.a18fx||[]).some(e=>e.kind==="vine"&&e.st==="idle")'))fail('C did not place an idle Razorvine');
 xe(`__b.g.position.set(${p[0]}-2.5,${p[1]},${p[2]});true`);await adv(100);await walk(5);
 if(xe('window.__dmg'))fail('idle Razorvine dealt damage '+xe('window.__dmg'));
 await adv(3000);if(!xe('(J.a18fx||[]).some(e=>e.kind==="vine"&&e.st==="idle")'))fail('idle Razorvine timed out');
 await tap('KeyF');await adv(50);
 if(!xe('(J.a18fx||[]).some(e=>e.kind==="vine"&&e.st==="on")'))fail('F did not create the zone');
 xe(`__b.g.position.set(${p[0]}-2.5,${p[1]},${p[2]});true`);await adv(300);
 xe('window.__dmg=0;true');await adv(1000);if(xe('window.__dmg'))fail('still bot took '+xe('window.__dmg'));
 await walk(5);const d=xe('window.__dmg');console.log('5 m walk damage',d);
 if(d!==40)fail('5 m inside dealt '+d+' (want 40)');
 xe('__b.det=0;true');const k=xe('botK(__b)'),k0=xe('(()=>{const v=__b.vine;__b.vine=0;const r=botK(__b);__b.vine=v;return r;})()');xe('__b.det=1e9;true');
 if(!(Math.abs(k-k0*0.85)<1e-6))fail('inside slow botK '+k+' vs '+k0);
 await adv(4000);if(xe('(J.a18fx||[]).some(e=>e.kind==="vine")'))fail('zone still up after 6 s');
 xe('window.__dmg=0;true');await walk(5);if(xe('window.__dmg'))fail('damage after the zone ended');
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,500));
 console.log(fails.length?fails.length+' FAILURES':'Razorvine: placed stealthed, F creates the 6 s zone, 10 per 1.25 m moved, 15 % slow');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
