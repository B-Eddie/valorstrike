// ADS sight alignment (feel lane, 2026-12-03). VALORANT's ADS puts the weapon's sight line exactly on the camera's forward ray: the
// red-dot optic every ADS rifle / SMG / LMG shares (GN_RedDot_S0) carries a ScopeTarget bone - the eye point behind the lens, along
// the sight line - and at full ADS its rear point and a point 20 cm down the sight line both sit on the screen centre with no cant.
// Valorstrike's viewmodel pass (work/feel_runtime.js vfViewTick) only translated the receiver's 'Reflex' bone toward the centre, so
// the idle pose's yaw / pitch / roll stayed (Vandal 2.6 deg off the forward ray, Phantom 3.3, ...): the gun read as rotated / off-axis.
// Per gun, on the real native rig (server/tools/fp-view.mjs builds Jett's FP arms + the weapon glTF + its FP_/GN_ clips exactly as the
// game, idle pose sampled at t = 0, .35, .7), the real vfViewTick runs at full ADS (xAD.k = 1) with its viewmodel camera at the
// origin, and the sight is projected through that camera:
//  - rear (ScopeTarget) and front (20 cm down the sight line) project to the centre: |ndc| < 1e-4
//  - angle between the sight line and the camera forward < 0.01 deg; roll (the sight's up axis vs camera up) < 0.01 deg
//  - mid-ease (k = .5) the gun is between hip and aligned (angle strictly between), so the ease still reads as a raise
//  - the holo frame (#xAdsH) shows at full ADS on every red-dot gun, centred on the screen, and is hidden at hip
//   node work/test_ads_align.cjs
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm'),{createRequire}=require('module');
const root=path.join(__dirname,'..');
console.warn=((w)=>(...a)=>{if(!/boneTransform/.test(String(a[0])))w(...a);})(console.warn);
(async()=>{
 const FP=await import(path.join(root,'server/tools/fp-view.mjs'));const THREE=await import(createRequire(path.join(root,'server/tools/fp-view.mjs')).resolve('three'));
 const src=fs.readFileSync(path.join(__dirname,'feel_runtime.js'),'utf8');const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,'marker '+a);return src.slice(i,j);};
 const code=cut('function vfViewDrift(','\n')+'\n'+cut('function vfSpring(','\n')+'\n'+cut('function vfViewTick(','\n// Preload the selected loadout');
 const el={style:{display:'none',opacity:'0',transform:''}};const W=1280,H=720;
 const cam=new THREE.PerspectiveCamera(55,W/H,.015,10);
 const c={THREE,Math,String,document:{getElementById:id=>id==='xAdsH'?el:null},innerWidth:W,innerHeight:H,yaw:0,player:{vx:0,vz:0,vy:0,air:false,hp:100},VM:{sx:0,sy:0},
  VF:{model:{damp:(a,b)=>b}},xAD:{k:0},VF_VIEW:{scene:null,camera:cam}};
 vm.createContext(c);vm.runInContext(code,c);assert.equal(typeof c.vfAdsAlign,'function','vfViewTick aligns the sight (vfAdsAlign)');
 const guns=['vandal','phantom','bulldog','guardian','spectre','stinger','ares','odin'];const rows=[];
 const measure=(F)=>{const A=c.vfAdsSight(F);F.root.updateMatrixWorld(true);const p=A.S.getWorldPosition(new THREE.Vector3()),f=A.S.localToWorld(A.f.clone().multiplyScalar(.2)),u=A.S.localToWorld(A.u.clone().multiplyScalar(.2));
  const d=f.clone().sub(p).normalize(),up=u.clone().sub(p);up.addScaledVector(d,-up.dot(d)).normalize();const rn=p.clone().project(cam),fn=f.clone().project(cam);
  return {ang:Math.acos(Math.min(1,-d.z))*180/Math.PI,roll:Math.atan2(up.x,up.y)*180/Math.PI,rear:[rn.x,rn.y],front:[fn.x,fn.y]};};
 for(const g of guns){const R=await FP.build('jett',g);const F=R.F;const sc=R.cam;c.VF_VIEW.scene=sc;c.vfViewTick.length;
  assert(c.vfAdsSight(F),g+' has a ScopeTarget sight');
  for(const t of [0,.35,.7]){F.kind=null;R.api.xvFPPlay(F,'idle',t);
   c.xAD.k=0;c.vfViewTick(F,1/60);const hip=measure(F);assert.equal(el.style.display,'none',g+' holo hidden at hip');
   c.xAD.k=.5;c.vfViewTick(F,1/60);const mid=measure(F);
   c.xAD.k=1;c.vfViewTick(F,1/60);const ads=measure(F);
   rows.push([g,t,+hip.ang.toFixed(3),+hip.roll.toFixed(3),+ads.ang.toFixed(5),+ads.roll.toFixed(5),ads.rear.map(v=>+v.toExponential(1)),ads.front.map(v=>+v.toExponential(1))]);
   assert(ads.ang<.01,g+'@'+t+' sight line on the forward ray: '+ads.ang+' deg');assert(Math.abs(ads.roll)<.01,g+'@'+t+' no cant: '+ads.roll+' deg');
   for(const v of ads.rear.concat(ads.front))assert(Math.abs(v)<1e-4,g+'@'+t+' sight projects to the centre '+JSON.stringify(ads));
   assert(mid.ang<hip.ang+1e-6&&(hip.ang<.01||mid.ang>ads.ang),g+'@'+t+' mid-ease between hip and aligned');
   assert.equal(el.style.display,'block',g+' holo frame shown at full ADS');assert.equal(el.style.opacity,'1',g+' holo full opacity');
   const m=/translate3d\(([-\d.]+)px, ?([-\d.]+)px/.exec(el.style.transform);assert(m&&Math.abs(+m[1]-W/2)<1&&Math.abs(+m[2]-H/2)<1,g+' holo frame centred: '+el.style.transform);
   c.xAD.k=0;c.vfViewTick(F,1/60);assert.equal(el.style.display,'none',g+' holo hidden after ADS');}}
 console.log('gun t | hip angle deg, roll deg | ADS angle deg, roll deg | rear ndc | front ndc');for(const r of rows)console.log(r.join(' | '));
 console.log('ads align: OK',guns.length,'guns');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
