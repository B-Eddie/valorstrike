// Sentinel number audit vs wiki.playvalorant.com (offline A18 table, page + runtime mirror): Steel Garden 28 m radius and a 4.4 s windup before the
// jam (Steel_Garden), Chokehold 6.58 m (Chokehold), Annihilation pulse 40 m (Annihilation), Shear 3.5 m detection / 6 s (Shear).
// Behaviour: a bot 25 m away (outside the old 20 m) is jammed only after 4.4 s. Run: node work/test_a18_sentinels.cjs
const fs=require('fs'),path=require('path');
const {boot}=require('./page_harness.cjs');
const fails=[];const fail=s=>{fails.push(s);console.log('FAIL',s);};
for(const f of ['index.html','work/agents18_runtime.js']){const s=fs.readFileSync(path.join(__dirname,'..',f),'utf8');
 for(const t of ['annih: { range: 40, detain: 7 }','choke: { life: 30, r: 6.58, decay: 75, slow: 2 }','shear: { life: 30, r: 3.5, wall: 6 }','garden: { r: 28, jam: 8, wind: 4.4 }','t: C.garden.wind'])if(!s.includes(t))fail(f+' lacks '+t);}
(async()=>{
 const H=boot({real3:true,seed:3}),xe=H.xe;
 const adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 const hold=async ms=>{for(let t=0;t<ms;t+=50){xe('__b.hp=1e6;__b.g.position.set(__q[0],__q[1],__q[2]);player.hp=1e6;true');await adv(50);}};
 const tap=async(code,ms=40)=>{H.key(code,true);await adv(ms);H.key(code,false);};
 xe(`J.pick="Vyse";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);await adv(400);xe('FV.buy=0;true');await adv(300);
 const e0=H.errors.length;
 xe(`(()=>{const b=bots.find(b=>b.alive);window.__b=b;b.det=1e9;b.jamB=0;})();pitch=0;window.__q=(()=>{const q=a18Aim(25);return [q.x,q.y,q.z];})();__b.g.position.set(__q[0],__q[1],__q[2]);J.ult=K().u;J.cd={c:0,q:0,e:0,x:0};true`);
 await tap('KeyX',120);await hold(2500);
 xe('__b.g.position.set(__q[0],__q[1],__q[2]);true');
 if(xe('__b.jamB>0'))fail('jammed before the 4.4 s windup');
 await hold(2300);
 const j=xe('__b.jamB');console.log('jamB at ~5 s',j);if(xe('botCanShoot(__b)'))fail('a jammed bot can still shoot');if(!(j>0))fail('bot 25 m away not jammed after 4.4 s (radius 28)');
 if(H.errors.length>e0)fail('page errors: '+JSON.stringify(H.errors.slice(e0,e0+2)).slice(0,400));
 console.log(fails.length?fails.length+' FAILURES':'sentinel numbers + Steel Garden 28 m / 4.4 s ok');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
