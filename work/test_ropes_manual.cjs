// Manual rope climbing on the real page in offline 5v5 matches, on every map that has ropes (Split, Abyss, Breeze,
// Fracture, Icebox, Lotus): the player's real key events and the shared motor (vendor/valorant-feel.js).
// Covers, on every rope:
//  - no automatic attach: walking into the rope from 0.6 m away without Use leaves the player off the rope;
//  - attach with Use (F, and the player's bound Use key after a rebind through the keymap layer); prompt shows the bound key;
//  - W toward the crosshair: look up climbs up, look down climbs down; S is the opposite; A / D travel toward the look;
//  - releasing the movement keys stops the player and hangs in place (same y, still attached); releasing F does not detach;
//  - Shift (Walk) climbs slower, sets the walk state and makes no footstep cue (footfall silent), while a normal climb sounds;
//  - Jump detaches at any point (mid-rope and right after attaching) and pushes the player off the rope.
// Run: node work/test_ropes_manual.cjs   (ROPE_MAPS=split,icebox to limit the maps)
const path=require('path'),assert=require('assert/strict');
const {boot}=require('./page_harness.cjs');
const Motor=require('../server/src/motor.cjs');
const MAPS=(process.env.ROPE_MAPS||'split,abyss,breeze,fracture,icebox,lotus').split(',').filter(m=>m in Motor.ROPES);
const KEYS='["KeyF","KeyW","KeyS","KeyA","KeyD","ShiftLeft","ShiftRight","Space"]';
(async()=>{
 let checks=0;const ok=(v,m)=>{assert.ok(v,m);checks++;};
 for(const MAP of MAPS){
  const H=boot({real3:true,seed:11+Maps(MAP),native:true}),xe=H.xe,J=(e)=>JSON.parse(H.xe('JSON.stringify('+e+')'));
  const adv=async ms=>{for(let t=0;t<ms;t+=16){H.advance(Math.min(16,ms-t));await new Promise(r=>setImmediate(r));}};
  const err0=H.errors.length,ropes=Motor.ROPES[MAP];
  {const mb=H.doc.querySelector('.x-qmap[data-map="'+MAP+'"]');ok(mb,MAP+': map button');if(mb)mb.click();}await adv(30);xe('FV.pick="'+MAP+'";true');H.$('pm5v5').click();await adv(50);
  let started=false;for(let t=0;t<30000;t+=100){if(xe('running')&&!xe('!!window.xLdOn')&&!H.shown('pre')&&!H.shown('xAg')){started=true;break;}
   if(H.shown('pre'))H.$('preGo').click();else if(H.shown('xAg')){const tile=[...H.doc.querySelectorAll('#xAg .x-ag')].find(b=>b.dataset.a==='Jett');if(tile&&!tile.disabled)tile.click();await adv(20);if(H.shown('xAg'))H.$('xAgL').click();}
   await adv(100);}
  ok(started,MAP+': offline 5v5 started');
  xe('FV.buy=0.05;true');await adv(900);
  xe('bots.forEach(b=>{b.cd=1e9;b.hp=1e9;b.armor=0});allies.forEach(a=>{a.cd=1e9});true');
  const md=J('({pick:FV.pick,key:nmActive()&&nmActive().key,n:nmActive()&&nmActive().ropes&&nmActive().ropes.length,mode:mode,run:running})');ok(md.key===MAP&&md.n===ropes.length,MAP+': native map with '+ropes.length+' ropes '+JSON.stringify(md));
  xe('if(!window.__sfx0){window.__sfx0=SFX.selfStep;SFX.selfStep=function(){window.__steps=(window.__steps||0)+1;};}true');
  const put=(x,y,z)=>xe(`player.hp=100;player.x=${x};player.y=${y};player.z=${z};player.vx=player.vz=player.vy=0;player.rope=0;player.ropeCd=0;player.ropeSkip=0;player.ropeAt=null;player.ropeOut=null;player.ropeUse=false;player.useHeld=false;player.air=false;player.ch=0;player.fd=0;player.fallTop=${y};player.fallY=${y};player.wk=false;for(const k of ${KEYS})keys[k]=false;pitch=0;J.dr=null;true`);
  const state=()=>J('({rope:player.rope,y:player.y,vy:player.vy,wk:!!player.wk,air:!!player.air,fd:player.fd||0})');
  const key=(code,down)=>H.dispatch(H.win,H.mkEvent(down?'keydown':'keyup',{code,key:code==='Space'?' ':code==='ShiftLeft'?'Shift':code.replace(/^Key/,'').toLowerCase(),isTrusted:true}));
  // prompt + bound Use key (split, first rope): prompt shows F; rebinding Use to H makes H attach and the prompt shows H
  if(MAP==='split'){
   const r=ropes[0];
   put(r.x-.5,r.y0,r.z);await adv(50);xe('XHK.forEach(f=>f())');
   let pr=J('xRopes.el&&({d:xRopes.el.style.display,t:xRopes.el.lastChild.textContent,k:xRopes.el.firstChild&&xRopes.el.firstChild.textContent})');
   ok(pr&&pr.d==='flex'&&pr.t==='Grab rope'&&pr.k==='F','prompt in reach: F Grab rope ('+JSON.stringify(pr)+')');
   xe('XS.keys.use="KeyH";xKbBuild();true');xe('XHK.forEach(f=>f())');
   pr=J('xRopes.el&&({d:xRopes.el.style.display,t:xRopes.el.lastChild.textContent,k:xRopes.el.firstChild&&xRopes.el.firstChild.textContent})');
   ok(pr&&pr.k==='H'&&pr.t==='Grab rope','prompt follows the bound Use key ('+JSON.stringify(pr)+')');
   put(r.x,r.y0+.02,r.z);key('KeyH',true);
   await adv(100);
   ok(xe('player.rope')===1,'bound Use key H attaches through the keymap layer (rope '+xe('player.rope')+')');
   key('KeyH',false);await adv(50);key('Space',true);await adv(80);key('Space',false);await adv(150);
   ok(xe('player.rope')===0&&xe('keys.KeyF')===false,'Jump detaches after a rebound-key attach, KeyH did not stick as KeyF');
   xe('XS.keys.use="KeyF";xKbBuild();true');for(const k of ['KeyH','KeyF','Space'])key(k,false);await adv(50);
  }
  for(let i=0;i<ropes.length;i++){
   const r=ropes[i],tag=MAP+' '+r.name;
   // 1. no automatic attach: walk into the rope from 0.6 m away without Use
   let ox=r.x+.6,oz=r.z;
   for(let k=0;k<12;k++){const x=r.x+Math.cos(k*Math.PI/6)*.6,z=r.z+Math.sin(k*Math.PI/6)*.6;const good=xe(`!nmBlocked(nmActive(),${x},${z},.4,${r.y0},1.8)&&Math.abs(groundAt(${x},${z},.3,${r.y0+.5})-${r.y0})<.5`);if(good){ox=x;oz=z;break;}}
   put(ox,r.y0,oz);xe(`yaw=${Math.atan2(-(r.x-ox),-(r.z-oz))};true`);key('KeyW',true);await adv(140);key('KeyW',false);await adv(60);
   ok(xe('player.rope')===0,tag+': walking into the rope without Use must not attach (rope '+xe('player.rope')+')');
   // 2. attach with F; release F -> still attached and hanging in place
   put(r.x,r.y0+.02,r.z);key('KeyF',true);await adv(80);
   ok(xe('player.rope')===i+1,tag+': F attaches (rope '+xe('player.rope')+' != '+(i+1)+')');
   key('KeyF',false);await adv(80);
   const yH=state().y;ok(state().rope===i+1&&Math.abs(yH-(r.y0+.02))<.12,tag+': hangs at the rope foot after F is released (y '+yH.toFixed(2)+' vs '+(r.y0+.02).toFixed(2)+')');
   xe('XHK.forEach(f=>f())');const pl=J('xRopes.el&&({d:xRopes.el.style.display,t:xRopes.el.lastChild.textContent})');
   ok(pl&&pl.d==='flex'&&pl.t==='Let go',tag+': prompt changes to Let go on the rope');
   // 3. W toward the crosshair: look up climbs up; release -> stops and hangs in place
   xe('pitch=.6;true');key('KeyW',true);await adv(180);key('KeyW',false);
   let s=state();ok(s.rope===i+1&&s.y>yH+.25,tag+': W looking up climbs up (+'+(s.y-yH).toFixed(2)+' m)');
   await adv(50);const yA=state().y;await adv(150);s=state();
   ok(s.rope===i+1&&Math.abs(s.y-yA)<.005,tag+': keys released -> stops and hangs in place (y '+s.y.toFixed(3)+' vs '+yA.toFixed(3)+')');
   // 4. W look down descends
   xe('pitch=-.6;true');key('KeyW',true);await adv(140);key('KeyW',false);await adv(40);s=state();
   ok(s.rope===i+1&&s.y<yA-.2,tag+': W looking down climbs down ('+(s.y-yA).toFixed(2)+' m)');
   // 5. S is the opposite: look down climbs up, look up climbs down
   xe('pitch=-.6;true');key('KeyS',true);await adv(140);key('KeyS',false);await adv(40);
   const yB=state().y;ok(state().rope===i+1&&yB>s.y+.2,tag+': S looking down climbs up (+'+(yB-s.y).toFixed(2)+' m)');
   xe('pitch=.6;true');key('KeyS',true);await adv(140);key('KeyS',false);await adv(40);s=state();
   ok(s.rope===i+1&&s.y<yB-.2,tag+': S looking up climbs down ('+(s.y-yB).toFixed(2)+' m)');
   // 6. A / D are movement keys too: travel toward the look (look up up, look down down)
   const yC=state().y;xe('pitch=.6;true');key('KeyD',true);await adv(140);key('KeyD',false);await adv(40);
   const yD=state().y;ok(state().rope===i+1&&yD>yC+.2,tag+': D looking up climbs up (+'+(yD-yC).toFixed(2)+' m)');
   xe('pitch=-.6;true');key('KeyA',true);await adv(140);key('KeyA',false);await adv(40);s=state();
   ok(s.rope===i+1&&s.y<yD-.2,tag+': A looking down climbs down ('+(s.y-yD).toFixed(2)+' m)');
   // 7. Shift (Walk) climbs slower and silently: no footstep cue even with a primed footfall bank
   xe('pitch=.6;true');await adv(40);const yE=state().y;
   xe('window.__steps=0;player.fd=1.8;true');key('ShiftLeft',true);key('KeyW',true);await adv(250);key('KeyW',false);key('ShiftLeft',false);
   s=state();const shiftRise=s.y-yE,shiftSteps=xe('window.__steps'),shiftWk=xe('player.wk'),shiftSpeed=xe('player.speed');
   ok(s.rope===i+1&&shiftRise>.2,tag+': Shift+W still climbs ('+shiftRise.toFixed(2)+' m)');
   ok(shiftWk===true&&shiftSpeed>0&&shiftSpeed<Motor.ROPE.speed*.75,tag+': Shift walk sets the walk state and walk speed ('+Number(shiftSpeed).toFixed(2)+' m/s)');
   ok(shiftSteps===0,tag+': Shift climb made a footstep cue ('+shiftSteps+')');
   await adv(60);
   // normal climb is louder: the same distance banks a footstep when footfall is primed
   xe('window.__steps=0;player.fd=1.8;true');key('KeyW',true);await adv(180);key('KeyW',false);s=state();
   const normalSteps=xe('window.__steps');
   ok(s.rope===i+1&&normalSteps>=1,tag+': normal climb made no footstep cue ('+normalSteps+')');
   await adv(40);
   // 8. Jump detaches at any point (mid-rope), pushes off and leaves the rope
   const jx=state().y;key('Space',true);await adv(80);key('Space',false);await adv(220);s=state();
   ok(s.rope===0,tag+': Jump must detach mid-rope (rope '+s.rope+')');
   ok(s.vy>0||s.y>jx||s.air,tag+': Jump pushes the player up/off the rope');
   const px=xe('player.x'),pz=xe('player.z');await adv(200);
   ok(xe('player.rope')===0&&Math.hypot(px-r.x,pz-r.z)>.4,tag+': Jump pushed the player away from the rope (d '+Math.hypot(px-r.x,pz-r.z).toFixed(2)+')');
   // 9. Jump right after attaching also detaches (first rope)
   if(i===0){put(r.x,r.y0+.02,r.z);for(const k of ['Space','KeyF'])key(k,false);key('KeyF',true);await adv(70);key('KeyF',false);ok(xe('player.rope')===i+1,tag+': re-attach for the immediate Jump check');key('Space',true);await adv(70);key('Space',false);await adv(150);ok(xe('player.rope')===0,tag+': Jump right after attaching must detach (rope '+xe('player.rope')+')');}
  }
  for(const k of ['KeyF','KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','Space'])key(k,false);
  const errs=H.errors.slice(err0).map(e=>String(e&&e.message||e));ok(!errs.length,MAP+': page errors: '+errs.slice(0,2).join(' | '));
  console.log('ropes manual '+MAP+': '+ropes.length+' ropes OK');
 }
 console.log('ropes manual: '+checks+' checks passed on '+MAPS.length+' maps');
})().catch(e=>{console.error(e);process.exit(1);});
function Maps(m){let a=0;for(const c of m)a=(a*31+c.charCodeAt(0))>>>0;return a%97;}
