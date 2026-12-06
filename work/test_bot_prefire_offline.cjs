// Offline bots: human prefire (xbPrefire = server botPrefire, shared BotBrain.prefireCall), Gekko's Wingman as a shootable
// target (xUtilCands, 60 HP like server devices.js) and the numbers-aware trade (xTradeChk passes the enemies alive as
// onMateDeath's foes, as the server's foesLeft). The functions are cut out of index.html and run on stubs: deterministic, no browser.
//   node work/test_bot_prefire_offline.cjs
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');const root=path.join(__dirname,'..');
const B=require(path.join(root,'vendor','bot-brain.cjs')),R=require(path.join(root,'vendor','bot-routes.cjs'));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),rt=fs.readFileSync(path.join(root,'work','bot_variety_runtime.js'),'utf8'),out=[];
const cut=(src,a,b)=>{const i=src.indexOf(a);assert(i>=0,'found '+a);const j=src.indexOf(b,i);assert(j>i,'end '+b);return src.slice(i,j);};
// mirrored in the runtime source and inlined in the page
const pf=cut(html,'var XPF=','if(typeof xFace===\'function\'){const f1=xFace;');assert.equal(pf,cut(rt,'var XPF=','if(typeof xFace===\'function\'){const f1=xFace;'),'xbPrefire: page == runtime');
assert(html.includes('try{xbPrefire(u,dt,k);}catch(e){}')&&rt.includes('try{xbPrefire(u,dt,k);}catch(e){}'),'wired into the pre-aim xFace');
assert(html.includes("BotBrain.onMateDeath(B,xbTrRand(m),d,al,fl)==='trade'")&&rt.includes("BotBrain.onMateDeath(B,xbTrRand(m),d,al,fl)==='trade'"),'xTradeChk passes the foes alive');
assert(/for\(let j=0;j<foes\.length;j\+\+\)if\(!live\|\|foes\[j\]\.alive\)fl\+\+/.test(html),'foes counted: alive ones only when live');
// ---- prefire on stubs ----
class RV{constructor(){this.x=this.y=this.z=0;}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}normalize(){const l=Math.hypot(this.x,this.y,this.z)||1;this.x/=l;this.y/=l;this.z/=l;return this;}}
function world(){let now=100;const st={shots:[],tracers:[],sounds:0};
 const ctx={window:{BotBrain:B},BotBrain:B,BotRoutes:R,RV,Math,Object,Number,Infinity,performance:{now:()=>now*1000},SFX:{at(){st.sounds++;}},WEAP:{Vandal:{rate:9.75}},xAng:a=>Math.atan2(Math.sin(a),Math.cos(a)),
  xhpOn:()=>true,xbNow:()=>now,xbvSeed:()=>1234,xbBrain:u=>u.brain,xbAm:u=>u.am,xbAmGun:w=>!!w,xbAmBlocked:u=>u.am.mag<=0,xbAmFire:u=>{u.am.mag--;st.shots.push(now);},botCanShoot:()=>true,bFx:(from,dir)=>{st.tracers.push([from.x,from.y,from.z,dir.x,dir.y,dir.z]);},
  xbBest:(u,age)=>B.memBest(u.xMem,now,u.g.position.x,u.g.position.z,age)};
 vm.createContext(ctx);vm.runInContext(pf,ctx);return {ctx,st,at:t=>{now=t;},now:()=>now};}
function unit(i,kind,o={}){const u={name:'bot'+i,nt:false,see:0,ts:0,blind:0,mv:true,cd:0,g:{position:{x:0,y:0,z:0},rotation:{y:0}},am:{w:'Vandal',mag:25},xMem:B.memNew(),xHp:o.hold?{}:null};u.brain=B.personality(100+i,i%2?'entry':'anchor');return u;}
{let fires=0,tot=0,holds=0,seenEnds=0;const dirs=[];
 for(let i=0;i<400;i++){const W=world(),u=unit(i),k=[0,0,8];// a corner 8 m ahead (+z), the bot's yaw on it
  B.memNote(u.xMem,'e1',1,0,9,W.now()-1,'heard');W.ctx.xbPrefire(u,.016,k);tot++;
  if(u.xPf){fires++;assert.ok(u.xPf.aimErr<=.1&&u.xPf.dist>=2.5&&u.xPf.dist<=14&&u.xPf.age<=5);
   // run the burst
   for(let t=0;t<40;t++){W.at(W.now()+.016);W.ctx.xbPrefire(u,.016,k);}assert.ok(W.st.shots.length>=1&&W.st.shots.length<=B.PREFIRE.shots[1],'a short burst: '+W.st.shots.length);assert.ok(W.st.sounds===W.st.shots.length,'each round is heard');
   for(const t of W.st.tracers)dirs.push(Math.atan2(t[3],t[5]));}}
 assert.ok(fires>=20&&fires<=140,`occasional: ${fires}/${tot}`);assert.ok(dirs.every(a=>Math.abs(a)<.15),'tracers go to the remembered corner (+z), not elsewhere');
 // stale memory (6.5 s), none, the corner off the view, too close: never
 let bad=0;for(let i=0;i<300;i++){const W=world(),u=unit(i),k=[0,0,8];B.memNote(u.xMem,'e1',1,0,9,W.now()-6.5,'heard');W.ctx.xbPrefire(u,.016,k);if(u.xPf)bad++;
  const W2=world(),v=unit(i);W2.ctx.xbPrefire(v,.016,k);if(v.xPf)bad++;
  const W3=world(),w=unit(i);B.memNote(w.xMem,'e1',1,0,9,W3.now()-1,'heard');w.g.rotation.y=1.2;W3.ctx.xbPrefire(w,.016,k);if(w.xPf)bad++;
  const W4=world(),x=unit(i);B.memNote(x.xMem,'e1',1,0,2,W4.now()-1,'heard');W4.ctx.xbPrefire(x,.016,[0,0,1]);if(x.xPf)bad++;
  const W5=world(),y=unit(i);B.memNote(y.xMem,'e1',1,0,9,W5.now()-1,'heard');y.am.mag=0;W5.ctx.xbPrefire(y,.016,k);if(y.xPf)bad++;}
 assert.equal(bad,0,'no prefire: stale / no memory, view off the corner, corner under 2.5 m, empty magazine');
 // first sight ends the burst
 let ended=0;for(let i=0;i<400&&!ended;i++){const W=world(),u=unit(i),k=[0,0,8];B.memNote(u.xMem,'e1',1,0,9,W.now()-1,'heard');W.ctx.xbPrefire(u,.016,k);if(u.xPf){W.at(W.now()+.2);u.see=1;W.ctx.xbPrefire(u,.016,k);assert.equal(u.xPf,null,'sight ends the burst');ended=1;}}assert.ok(ended);
 // a held angle: standing, a fresh sound in front
 for(let i=0;i<600;i++){const W=world(),u=unit(i,'h',{hold:true});u.mv=false;B.memNote(u.xMem,'e1',1,0,9,W.now()-1,'heard');W.ctx.xbPrefire(u,.016,null);if(u.xPf){holds++;assert.equal(u.xPf.kind,'hold');}}
 assert.ok(holds>=3&&holds<fires*1.5,'a held angle prefires too, less often ('+holds+')');
 out.push(`prefire ${fires}/${tot} clearing a corner, ${holds}/600 holding, bursts end at sight`);}
// ---- the Wingman as a target ----
{const src=cut(html,'const XSHOOT = {','function xUtilAcross(');assert(/wingman: 60/.test(src));
 const said=[];const fx={kind:'seeker',wing:1,hp:60,p:{x:5,y:1,z:5},tg:{alive:true},t:14,sp:6.3},sp={wpl:{c:{}}};
 const ctx={Math,J:{sw:null,tur:null,ab:null,a18fx:[fx]},XBSW:[],XBTU:[],RS:{bb:[]},FV:{sp},say:t=>said.push(t),okRm(){},sgDmg(){},xBSwDmg(){}};vm.createContext(ctx);vm.runInContext(src+';this.xUtilCands=xUtilCands;',ctx);
 const L=ctx.xUtilCands(true);const c=L.find(x=>x.kind==='wingman');assert.ok(c,'the wingman is a candidate for the enemy team');assert.equal(c.y,.5,'aimed at its body, 0.5 m up (server SHOOT.wingman y -0.5 off a 1 m hover)');
 assert.equal(ctx.xUtilCands(false).filter(x=>x.kind==='wingman').length,0,'allies (shooting enemy utility) never target it');
 c.hit(40);assert.equal(fx.hp,20);assert.ok(fx.tg.alive,'still running at 20 HP');c.hit(40);assert.ok(!fx.tg.alive,'60 HP: two bullets of 40 end it');assert.equal(sp.wpl,null,'its plant errand is cancelled (the carrier plants himself)');assert.ok(said.length);
 ctx.J.a18fx=[{...fx,tg:{alive:false}}];assert.equal(ctx.xUtilCands(true).filter(x=>x.kind==='wingman').length,0,'a dead one is not a candidate');
 assert.equal(B.shootUtility([{kind:'wingman',d:10,los:true},{kind:'boombot',d:12,los:true}]).kind,'boombot','an incoming Boom Bot first');assert.equal(B.shootUtility([{kind:'wingman',d:10,los:true},{kind:'turret',d:12,los:true}]).kind,'wingman','the Spike errand before a Turret');assert.equal(B.shootUtility([{kind:'wingman',d:10,los:true}]).kind,'wingman');assert.equal(B.shootUtility([{kind:'wingman',d:25,los:true}]),null,'range 20 m');assert.equal(B.shootUtility([{kind:'wingman',d:10,los:false}]),null,'no wall-hack');
 assert(/wing: 1, hp: 60, p: new THREE\.Vector3/.test(html),'a18WingPlant marks its fx as the 60 HP wingman');out.push('wingman: shootable candidate, 60 HP, cancels the plant errand');}
// ---- numbers-aware trade ----
{const P=B.personality(77,'anchor');let tr={down:0,up:0};for(let i=0;i<3000;i++){if(B.onMateDeath(P,B.rng(i+1),12,3,5)==='trade')tr.down++;if(B.onMateDeath(P,B.rng(i+1),12,3,1)==='trade')tr.up++;}assert.ok(tr.up>tr.down,'page trade shares follow the foes count');out.push(`trade ${tr.down} outnumbered < ${tr.up} ahead`);}
console.log('Offline bot prefire / wingman / trade: '+out.join('; '));
