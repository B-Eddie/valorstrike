// Finding 5 (online Viper Toxic Screen): two clients, real server snapshot rows.
// The server turns the Toxic Screen emitter into a 'tscreen' fx row (p = wall centre, r = 15 m half length, yaw, tl) and
// excludes the old sub:'tscreen' smoke row (r 15 was dropped by netSyncSmokes). Both clients (the caster and the remote
// player) run the real a18NetSync / a18NetMesh source on that row and must build the same 30 m emitter wall the offline
// cast builds (a18ToxWall from the caster anchor), hide the placeholder, and end/free the wall when the row drops.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const a=html.indexOf('const A18VIS = {'),b=html.indexOf('\nfunction a18NetFree(',a),c=html.indexOf('\n// KAY/O suppression on the bots',b);assert(a>0&&b>a&&c>b,'AGENTS 18 ONLINE source present');
class BoxGeo extends Object{constructor(w,h,d){super();Object.assign(this,{w,h,d});}}
class Res{constructor(o){Object.assign(this,o||{});}dispose(){this.disposed=(this.disposed||0)+1;}}
class Mesh{constructor(g,m){this.geometry=g;this.material=m;this.position={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}};this.rotation={x:0,y:0,z:0};this.scale={setScalar(){}};this.visible=true;this.parent=null;this.userData={};}}
function makeClient(me){
  const log={wall:[],end:0,rel:0,added:[],removed:[]},live=new Set(),binds=[];
  const scene={add(m){m.parent=scene;live.add(m);log.added.push(m);},remove(m){m.parent=null;live.delete(m);log.removed.push(m);}};
  const ctx={THREE:{Mesh,BoxGeometry:BoxGeo,MeshLambertMaterial:Res,Vector3:class{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}}},
    scene,J:{},MP:{me},NET:{socket:{}},allies:[],units:new Map(),console,Math,Number,Array,Object,Set,Map,performance:{now:()=>Date.now()},
    ringGeo:new Res(),smokeGeo:new Res(),orbGeo:new Res(),jM:(g,m)=>new Mesh(g,m),fireMat:(col,op)=>new Res({col,op}),xSmokeM:(n,c1,c2)=>new Res({name:n,c1,c2}),
    jxBind(m,h,hide){if(m&&h){binds.push({m,h});if(hide)m.visible=false;}},
    jRel(m){if(!m)return;scene.remove(m);log.rel++;m.geometry&&m.geometry.dispose&&m.geometry.dispose();m.material&&m.material.dispose&&m.material.dispose();},
    __tick(){for(let i=binds.length-1;i>=0;i--){const x=binds[i];if(!x.m.parent){try{x.h.end&&x.h.end();}catch(e){}binds.splice(i,1);}}},
    a18ToxWall(o,yw,len){const segs=[];log.wall.push({x:o.x,y:o.y,z:o.z,yw,len});const n=Math.max(1,Math.floor(len/2));
      for(let i=0;i<n;i++){const t=3.6+i*2,bx=new Mesh(new BoxGeo(2.15,4,0.7),new Res({shared:true}));bx.position.set(o.x-Math.sin(yw)*t,(o.y||0)+2,o.z-Math.cos(yw)*t);bx.rotation.y=yw;bx.parent=scene;live.add(bx);log.added.push(bx);segs.push(bx);}
      return segs;},
    a18ToxEnd(L){log.end++;for(const m of L||[]){if(m.parent)scene.remove(m);m.visible=false;}},
  };
  vm.createContext(ctx);vm.runInContext(html.slice(a,c)+';this.__sync=a18NetSync;this.__net=a18Net;',ctx);
  vm.runInContext('this.__sync=function(rows){a18NetSync(rows);};this.__net=a18Net;',ctx);return {ctx,log,live,binds,me};
}
(async()=>{
  const {SpikeSimulation}=await import(path.join(root,'server/src/spike.js'));
  const {tick18}=await import(path.join(root,'server/src/agents18.js'));
  const W={map:{attacker:[0,0,0],defender:[0,0,-30],sites:{A:[0,0,-30]}},nav:{nodes:[[0,0,0],[0,0,-30]],adj:[[1],[0]]},playable:[0,1],allowed:new Set([0,1]),near:()=>0,ground:()=>0,blocked:()=>false,ray:()=>Infinity};
  const S=new SpikeSimulation(W,'five','ascent',()=>.5);S.start(false);S.buy=0;S.roundDelay=0;
  const u=S.add('Viper','Viper');u.id=1;u.team=0;Object.assign(u,{x:10,y:0,z:20,look:0.7,pitch:0,alive:true,hp:100});u.ability.e=1;u.ability.fuel=100;
  const opp=S.add('opp','Jett');opp.id=2;opp.team=1;Object.assign(opp,{x:-20,y:0,z:-10,alive:true,hp:100});
  S.time+=.5;assert.equal(S.command(u,{t:'ab',k:'e'}),true,'server accepts Viper Toxic Screen (places the emitter)');
  u.ability.e=1;u.ability.cool.e=0;S.time+=.5;assert.equal(S.command(u,{t:'ab',k:'e'}),true,'second E toggles the screen on');assert.equal(u.ability.toxOn,true,'Viper screen is emitting');
  S.time+=.05;tick18(S,.05); // emitter goes live: smoke row sub tscreen (r 15) + emitter row
  const rows=()=>JSON.parse(JSON.stringify(S.snapshot().fx));
  const r1=rows();const ts=r1.find(e=>e.kind==='tscreen');
  assert.ok(ts,'server sends a tscreen fx row');assert.equal(ts.r,15,'tscreen row radius = 15 m (30 m wall)');
  assert.ok(Math.abs(ts.yaw-0.7)<1e-6,'row carries the wall yaw');assert.ok(ts.tl>0,'row carries its remaining lifetime');
  assert(!r1.some(e=>e.kind==='smoke'&&e.sub==='tscreen'),'no duplicate sub:tscreen smoke row in the snapshot');
  const ex=10-Math.sin(0.7)*15,ez=20-Math.cos(0.7)*15;
  assert.ok(Math.abs(ts.p[0]-ex)<0.02&&Math.abs(ts.p[2]-ez)<0.02,'row p is the wall centre 15 m along the cast yaw');
  // the old dropper: netSyncSmokes skips r > 12, so this row never reached it (it is a tscreen row now, not a smoke row)
  const sr=fs.readFileSync(path.join(root,'work/server_runtime.js'),'utf8');assert.ok(/r>12/.test(sr),'netSyncSmokes still caps smoke rows at r 12');
  const caster=makeClient(1),remote=makeClient(2);
  for(const cl of [caster,remote])cl.ctx.__sync(r1);
  for(const [nm,cl] of [['caster',caster],['remote',remote]]){
    const r=cl.ctx.__net.get(ts.id);assert.ok(r&&r.kind==='tscreen','client '+nm+' tracks the tscreen row');
    assert.equal(r.m.visible,false,'client '+nm+' hides the plain placeholder box');
    assert.equal(cl.log.wall.length,1,'client '+nm+' draws the screen through the offline wall builder once');
    const w=cl.log.wall[0];
    assert.ok(Math.abs(w.x-10)<0.02&&Math.abs(w.z-20)<0.02,'client '+nm+' rebuilds the caster anchor (same start point as the offline cast): '+w.x.toFixed(2)+','+w.z.toFixed(2));
    assert.ok(Math.abs(w.yw-0.7)<1e-6&&w.len===30,'client '+nm+' builds the 30 m wall along the cast yaw');
    const segs=[...cl.live].filter(m=>m.geometry&&m.geometry.w===2.15);assert.equal(segs.length,15,'client '+nm+' has 15 wall segments visible (same as offline a18ToxWall)');
    assert.ok(segs.every(s=>s.visible&&s.position.y===2),'client '+nm+' segments sit at wall height');
  }
  // hold the row a few syncs: no duplicates, still one wall
  for(const cl of [caster,remote])cl.ctx.__sync(rows());
  assert.equal(caster.log.wall.length,1,'caster: no duplicate wall on later snapshots');assert.equal(remote.log.wall.length,1,'remote: no duplicate wall on later snapshots');
  // the row drops (fuel out / round reset): wall fades out, placeholder freed, handle unbound
  for(const cl of [caster,remote]){cl.ctx.__sync([]);cl.ctx.__tick();}
  for(const [nm,cl] of [['caster',caster],['remote',remote]]){
    assert.equal(cl.ctx.__net.size,0,'client '+nm+' releases the tscreen row');
    assert.equal(cl.log.end,1,'client '+nm+' ends the wall (a18ToxEnd) when the row drops');
    assert.equal(cl.log.rel,1,'client '+nm+' frees the hidden placeholder mesh');
    assert.equal(cl.binds.length,0,'client '+nm+' unbinds the wall handle');
    assert.equal([...cl.live].filter(m=>m.geometry&&m.geometry.w===2.15).length,0,'client '+nm+' wall segments removed');
  }
  console.log('Two-client online Viper Toxic Screen: real server tscreen row (r=15, wall centre, yaw) -> caster AND remote client draw the 30 m offline emitter wall at the caster anchor, hide the placeholder, no duplicates, end+free on row drop');
})().catch(e=>{console.error(e);process.exit(1);});
