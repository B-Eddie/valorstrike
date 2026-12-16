// Two-client rendered device lifecycle: the real server's snapshot rows for every device kind are fed to two
// independent online clients (work/server_runtime.js netSyncEffects). Each client builds the offline model/module
// handles for other players' devices and field devices (Nanoswarm, Recon Bolt), updates them from rows, and frees
// them when the row ends, is destroyed, or the round resets.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const root=path.join(__dirname,'..'),s=fs.readFileSync(path.join(root,'work/server_runtime.js'),'utf8'),a=s.indexOf('const netWalls='),b=s.indexOf('const netShoot0=',a);
class Res{constructor(o){Object.assign(this,o||{})}dispose(){this.disposed=(this.disposed||0)+1}clone(){return new Res(this)}}
class Obj{constructor(){const v=(o)=>Object.assign(o,{set(x,y,z){Object.assign(this,{x,y,z});return this;},setScalar(n){this.set(n,n,n);}});this.position=v({x:0,y:0,z:0});this.scale=v({x:1,y:1,z:1});this.rotation={x:0,y:0,z:0};this.userData={};this.children=[];this.visible=true;}add(c){this.children.push(c)}traverse(f){f(this);for(const c of this.children)c.traverse&&c.traverse(f);}}
class Mesh extends Obj{constructor(g,m){super();this.geometry=g;this.material=m;this.isMesh=true;}}class Group extends Obj{}
class BoxGeometry extends Res{constructor(w,h,d){super({w,h,d})}}
function makeClient(me){
 const live=new Set(),calls={nanoZone:[],nanoAct:[],nanoEnd:0,recon:[],xv:[],hunter:0,anchor:0,bb:0,bp:0,cy:0};
 const shared={kjTur:new Res({n:'kjTur'}),kjBox:new Res({n:'kjBox'}),orbGeo:new Res({n:'orb'}),slowGeo:new Res({n:'slow'})},fm=new Res({n:'fireMat'});
 const c={bots:[],THREE:{Mesh,Group,BoxGeometry,MeshLambertMaterial:Res},...shared,okMat:col=>new Res({col}),fireMat:()=>fm,XTMK:{r:6},XBAR:{len:10.4,segs:4,h:3,th:.4,hp:400,fort:200},
  xvDevice:(m,slug,h)=>{calls.xv.push([m.userData.netDev,slug,+h.toFixed(3)]);m.userData.xvDevice={};},xvDeviceReset:m=>{m.userData.reset=1;},
  kjxNanoZone:(p,r)=>{calls.nanoZone.push([p.x,p.y,p.z,r]);return {kind:'nanoZone'};},kjxNanoActivate:(p,r,secs)=>{calls.nanoAct.push([p.x,p.y,p.z,r,secs]);return {kind:'nanoAct'};},kjxEnd:h=>{calls.nanoEnd++;},
  svxReconPulse:(p,en)=>{calls.recon.push([p.x,p.y,p.z,!!en]);},
  srHunterMesh:col=>{calls.hunter++;const g=new Group();g.userData.hunter=true;return g;},
  chxAnchorPlace:p=>{calls.anchor++;return {kind:'anchor'};},chxEnd:()=>{},
  rzxBlastPack:p=>{calls.bp++;return {kind:'bp'};},rzxEnd:()=>{},rzxBoomBot:()=>{calls.bb++;return {kind:'bb',fx:{objs:[new Obj()]}};},rzxBoomBotBlast:()=>{},rzxBbLock:()=>{},rzxBbDeploy:()=>{},
  cyxTrapwire:()=>{calls.cy++;return {kind:'cy'};},cyxEnd:()=>{},cyxWireTrigger:()=>{},
  kjxAlarmbotPlace:()=>{},kjxAlarmbotAlert:()=>{},kjxAlarmbotBoom:()=>{},kjxTurretDeploy:()=>{},kjxTurretFire:()=>{},
  scene:{add:m=>live.add(m),remove:m=>live.delete(m)},J:{},NET:{socket:{}},MP:{me},allies:[{nid:me===1?2:1}],sgBlk:()=>false,sgWallEnd:()=>{},netSyncCb:()=>{},Map,Set,Math,Array,Number,Object,document:{getElementById:()=>null}};
 vm.createContext(c);vm.runInContext(s.slice(a,b)+';globalThis.sync=netSyncEffects;globalThis.clear=netClearEffects;globalThis.devs=netDevs;globalThis.nano=netFieldNano;globalThis.recon=netFieldRecon;',c);
 return {c,live,calls};
}
(async()=>{
 const {SpikeSimulation}=await import(path.join(root,'server/src/spike.js'));const {tickAbilities}=await import(path.join(root,'server/src/abilities.js'));const {damageDevice}=await import(path.join(root,'server/src/devices.js'));
 const W={map:{attacker:[0,0,0],defender:[0,0,-30],sites:{A:[0,0,-30]}},nav:{nodes:[[0,0,0],[0,0,-30]],adj:[[1],[0]]},playable:[0,1],allowed:new Set([0,1]),near:()=>0,ground:()=>0,blocked:()=>false,ray:()=>Infinity};
 const mk=(ag,k,idx)=>{const S=new SpikeSimulation(W,'five','ascent',()=>.5);S.start(false);S.buy=0;S.roundDelay=0;const u=S.add(ag,ag);u.id=1;u.team=0;Object.assign(u,{x:0,y:0,z:0,look:0,pitch:0,alive:true,hp:100});u.ability[k]=2;S.time+=.5;assert.equal(S.command(u,{t:'ab',k}),true,ag+' '+k);for(const e of S.effects)e.id+=idx*1000;S.effectSeq+=idx*1000;const opp=S.add('opp','Jett');opp.id=2;opp.team=1;Object.assign(opp,{x:5,y:0,z:0,alive:true,hp:100});return {S,u,opp};};
 const units=[['Killjoy','e'],['Killjoy','q'],['Killjoy','c'],['Cypher','c'],['Cypher','e'],['Sova','c'],['Sova','e'],['Chamber','c'],['Chamber','e'],['Raze','c'],['Raze','q']];
 const sims=units.map(([ag,k],i)=>mk(ag,k,i));
 const kjSim=sims.find(x=>x.u.agent==='Killjoy'&&x.S.effects.some(e=>e.kind==='nanoswarm'));
 const reconSim=sims.find(x=>x.S.effects.some(e=>e.kind==='recon'));
 // Hunter row (Spike Rush powerup) added to the first sim
 const {srEffect}=await import(path.join(root,'server/src/srpowerups.js'));srEffect(sims[0].S,sims[0].u,'hunters');
 const c1=makeClient(1),c2=makeClient(2);
 const snap=()=>JSON.parse(JSON.stringify(sims.flatMap(x=>x.S.snapshot().fx)));
 let rows=snap();
 // both clients see every kind; client 2 (other player) draws all dev rows, client 1 skips own dev rows but draws field rows
 for(const cl of [c1,c2]){cl.c.sync(rows);}
 assert.equal(c2.c.devs.size,10,'client 2 draws all 10 dev rows (turret/alarmbot/trapwire/spycam/owl/trademark/rdvanchor/boombot/blastpack/hunter)');
 assert.equal(c1.c.devs.size,2,'client 1 skips own dev rows, draws the hunter and Rendezvous anchor rows');
 assert.ok(c2.calls.xv.some(x=>x[0]==='turret'&&x[1]==='turret'&&x[2]===.9),'turret real model');
 assert.ok(c2.calls.xv.some(x=>x[0]==='trapwire'&&x[1]==='trapwire'),'trapwire real model');
 assert.equal(c2.calls.hunter,1,'hunter wolf mesh');
 assert.equal(c2.calls.anchor,1,'Rendezvous anchor module');
 assert.equal(c2.calls.bb,1,'Boom Bot module');assert.equal(c2.calls.bp,1,'Blast Pack module');assert.equal(c2.calls.cy,1,'Trapwire module');
 for(const cl of [c1,c2]){
  assert.equal(cl.calls.nanoZone.length,1,'dormant Nanoswarm canister drawn from row');
  assert.equal(cl.calls.recon.length,1,'Recon Bolt pulse drawn from row');
 }
 // activate nanoswarm: both clients replace the dormant canister with the active zone once
 kjSim.S.time+=.5;assert.equal(kjSim.S.command(kjSim.u,{t:'ab',k:'c'}),true);
 rows=snap();for(const cl of [c1,c2])cl.c.sync(rows);
 for(const cl of [c1,c2]){assert.equal(cl.calls.nanoAct.length,1,'active Nanoswarm zone drawn once');assert.ok(cl.calls.nanoAct[0][3]===4.5&&cl.calls.nanoAct[0][4]>0,'zone radius + active time');}
 // recon pulses fire as the server countdown reaches each pulse
 const before=c1.calls.recon.length;
 for(let i=0;i<60;i++){reconSim.S.time+=.05;tickAbilities(reconSim.S,.05);const rr=snap();for(const cl of [c1,c2])cl.c.sync(rr);}
 assert.ok(c1.calls.recon.length>=before+1,'recon pulse ring fires when a pulse time reaches 0');
 // destroy every dev body: rows disappear and both clients free their handles
 for(const x of sims)for(const e of [...x.S.effects].filter(e=>['turret','alarmbot','trapwire','spycam','owl','trademark','blastpack','boombot','rdvanchor','hunter'].includes(e.kind))){damageDevice(x.S,e,9999);}
 rows=snap();for(const cl of [c1,c2])cl.c.sync(rows);
 assert.equal(c2.c.devs.size,0,'destroyed dev rows freed on client 2');
 assert.equal(c1.c.devs.size,0,'destroyed dev rows freed on client 1');
 // round reset clears remaining field rows (nanoswarm/recon/hunter) and all client handles
 for(const x of sims)x.S.newRound();rows=snap();for(const cl of [c1,c2])cl.c.sync(rows);
 for(const cl of [c1,c2]){assert.equal(cl.c.nano.size,0,'nanoswarm row handle freed on reset');assert.equal(cl.c.recon.size,0,'recon row handle freed on reset');assert.equal(cl.c.devs.size,0,'no dev rows after reset');assert.ok(cl.calls.nanoEnd>=1,'nanoswarm module ended on reset');}
 // clear on leaving a match frees everything too
 for(const cl of [c1,c2]){cl.c.sync([{kind:'nanoswarm',id:99,o:1,p:[0,0,0],r:4.5,tl:5,armed:1,dy:1},{kind:'recon',id:98,o:1,p:[0,0,0],r:30,tl:3,pulses:[1,2]}]);cl.c.clear();assert.equal(cl.c.nano.size,0);assert.equal(cl.c.recon.size,0);}
 console.log('Two-client online devices: all 10 dev kinds + Nanoswarm/Recon field rows rendered through offline models/modules on both clients; dormant->armed, recon pulses, destruction and round-reset cleanup verified');
})().catch(e=>{console.error(e);process.exit(1);});
