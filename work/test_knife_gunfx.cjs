// polish-knife-gunfx (handoff/polish/AUDIT-knife-guns-fx.md G1-G6): runs the real BFX / BFX2 / bFx / bfxMark / xKnHit / XKSM / XSKFX code from index.html
// in a vm with three.js and a no-op 2D canvas. node work/test_knife_gunfx.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const T=require('./valorant_rigs').T;
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,'index.html section '+a);return html.slice(i,j);};
// ---- source checks: G2 order in shoot(), xWall flag, G1/G5 knife branch, G3 hooks, G4 tick hook ----
const shootSrc=slice('function shoot(hv) {','var XLDH = [];');
const iW=shootSrc.indexOf('xWall(hit, ray.ray.direction, w)'),iB=shootSrc.indexOf('bFx(null, ray.ray.direction, xSurfHit(h0');
assert(iW>0&&iB>iW,'G2: the entry decal (bFx) is picked after the xWall result');
assert(/sf, XPEN\.p \? 0 : 1\)/.test(shootSrc),'G2: non-penetrated hit = fracture (mk 1)');
assert(/else xKnHit\(h0, ray\.ray\.direction, sf, hv\)/.test(shootSrc),'G1/G5: the knife branch reaches xKnHit (no more "if (!kn) bFx" only)');
assert(/if \(!ex\) return null; XPEN\.p = true;/.test(slice('function xWall(hit, dir, w) {','function xBotWall')),'G2: xWall flags a penetrating round');
assert(/else xKnHit\(h && h\.distance <= KNIFE_RANGE/.test(slice('function aimFire(hv) {','\n}\n')),'G1 in the Range');
assert(/XMZ\.tn = xskFx\(/.test(slice('function vmFire() {','\n')),'G3: vmFire picks the skin tint');
assert(/const cc = XMZ\.tn \? XMZ\.tn\.f : XMZ\.col;/.test(html),'G3: per-frame flash colour from the tint');
assert(/try \{ xKsmTick\(dt\); \} catch \(e\) \{\}/.test(html),'G4: smear ticks with bfxTick');

// ---- vm with the real code ----
const ctx2d=()=>{const g={addColorStop(){}};return new Proxy({},{get:(o,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>g:k==='getImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='canvas'?{}:(k in o?o[k]:()=>{}),set:(o,k,v)=>(o[k]=v,true)});};
const document={createElement:()=>({width:0,height:0,getContext:()=>ctx2d()})};
const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,16/9,.05,200);scene.add(camera);camera.position.set(0,1.6,0);camera.updateMatrixWorld(true);
// one 10 x 3 m wall at z = -1.2 (facing +z) and a bot group 1.2 m ahead elsewhere
const wall=new T.Mesh(new T.PlaneGeometry(10,3),new T.MeshBasicMaterial({name:'concrete_wall'}));wall.position.set(0,1.5,-1.2);scene.add(wall);wall.updateMatrixWorld(true);
const glass=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({name:'Glass_Window'}));glass.position.set(20,1.5,-1.2);scene.add(glass);glass.updateMatrixWorld(true);
const plays=[];
const C={THREE:T,document,matchMedia:()=>({matches:false}),innerWidth:1280,performance,console,Math,Array,Float32Array,Uint8ClampedArray,Map,WeakMap,Object,isFinite,Proxy,
 scene,camera,renderer:{capabilities:{getMaxAnisotropy:()=>8},initTexture(){}},player:{x:0,z:0,y:0,ch:0},boxes:[],solids:[wall,glass],yaw:0,pitch:0,
 gaPlay:(k,b,o)=>plays.push([k,b,o&&o.gain]),KNIFE_RANGE:2,kSwing:0,rw:'knife',XV:{fp:null},muzzle:{getWorldPosition:v=>v.set(0,1.5,0)},gun:{visible:false},
 xskGet:w=>C.__eq[w]||'standard',xskParse:id=>{const m=/^([a-z0-9-]+)(?:\.([1-9]))?$/.exec(id);return m?{cid:m[1],i:m[2]?+m[2]:0}:null;},__eq:{}};
vm.createContext(C);
const src=slice('const BFX = {','function bfxBot(p) {')+slice('// G3 per-skin muzzle','function vmFire() {')+slice('const XMZ = (() => {','// G03 shell ejection')
 +'\n;globalThis.__t={BFX,BFX2,BS,bFx,bfxMark,xKnHit,bfx2Flesh,bfx2Tick,bfxTick,XKSM,xKsmTick,xskFx,XSKFX,XMZ,XPEN:typeof XPEN==="undefined"?null:XPEN,setKs:v=>{kSwing=v;},setRw:v=>{rw=v;}};';
vm.runInContext(src,C);const X=C.__t;
X.BFX.low=false;
const ray=(x,y,z,dx,dy,dz)=>{const rc=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(dx,dy,dz).normalize());return rc.intersectObjects([wall,glass],false)[0];};
const cell=i=>{const a=X.BFX.dm.geometry.attributes.aDc.array;return [a[i*3],a[i*3+1],a[i*3+2]];};
const mat=i=>{const m=new T.Matrix4();X.BFX.dm.getMatrixAt(i,m);return m;};
const dir=new T.Vector3(0,0,-1);

// ---- G2: decal kind per penetration result ----
X.bFx(null,dir,ray(0,1.6,0,0,0,-1),5,0);let i=(X.BFX.di-1)%X.BFX.d.length;assert.deepEqual(cell(i),[0,0,1],'penetrated (mk 0) on concrete = the dark hole');
const s0=new T.Vector3().setFromMatrixColumn(mat(i),0).length();
X.bFx(null,dir,ray(0.3,1.6,0,0,0,-1),5,1);i=(X.BFX.di-1)%X.BFX.d.length;assert.deepEqual(cell(i),[2,1,1],'not penetrated (mk 1) = closed fracture cell');
const s1=new T.Vector3().setFromMatrixColumn(mat(i),0).length();assert(Math.abs(s1/s0-1)<0.01,'crack star (not penetrated) is the same size as the concrete hole (Haven range ref)');assert(Math.abs(s0*0.1-0.18)<0.002,'concrete hole decal 0.18 m (0.1 m plane x 1.8; crack ring ~13 cm)');
X.bFx(null,dir,ray(20,1.6,0,0,0,-1),5,1);i=(X.BFX.di-1)%X.BFX.d.length;assert.deepEqual(cell(i),[0,1,1],'glass keeps its crack decal');
assert.equal(X.BFX.dm.material.onBeforeCompile.toString().includes('vec2(.25,.5)'),true,'decal atlas is 4x2');

// ---- G1: knife wall slash, laid along the swing; alt = stab ----
const n0=X.BFX2.s.live+X.BFX2.a.live;
const d0=X.BFX.di;X.xKnHit(ray(-1,1.6,0,0,0,-1),dir,2,0);i=(X.BFX.di-1)%X.BFX.d.length;assert.equal(X.BFX.di,d0+1,'one slash decal');assert.deepEqual(cell(i),[3,0,1],'slash cell');
const ax=new T.Vector3().setFromMatrixColumn(mat(i),0);assert(Math.abs(ax.length()-0.275*10)<0.05||Math.abs(ax.length()-2.75)<0.01,'slash scale 2.75 (0.275 m plane)');
ax.normalize();assert(Math.abs(ax.z)<1e-6&&Math.abs(Math.atan2(ax.y,ax.x))%Math.PI<0.7,'slash long axis = the swing direction (about horizontal, +-22 deg)');
assert(X.BFX2.s.live+X.BFX2.a.live>n0,'surface puff / chips');assert.equal(plays.length,1);assert.match(plays[0][0],/^impact\/impactGeneric_light_00[0-4]$/);assert.equal(plays[0][1],'foley');
X.xKnHit(ray(-1.5,1.6,0,0,0,-1),dir,2,1);i=(X.BFX.di-1)%X.BFX.d.length;assert.deepEqual(cell(i),[3,1,1],'alt fire = stab cell');
const d1=X.BFX.di;X.xKnHit(ray(-2,1.6,0,0,0,-1),dir,2,0);assert.equal(X.BFX.di,d1+1);
camera.position.set(0,1.6,1.5);camera.updateMatrixWorld(true);const d2=X.BFX.di;X.xKnHit(ray(-2,1.6,1.5,0,0,-1),dir,2,0);assert.equal(X.BFX.di,d2,'a wall beyond the 2 m knife reach gets no slash');
camera.position.set(0,1.6,0);camera.updateMatrixWorld(true);
// ---- G5 + G6: knife on an agent -> body spark, card rides the body ----
const bot=new T.Group();bot.position.set(3,0,-1);scene.add(bot);bot.updateMatrixWorld(true);const body=new T.Mesh(new T.BoxGeometry(.5,1.8,.3));body.userData.bot={g:bot};
const A=X.BFX2.a,ai=A.i,dd=X.BFX.di;X.xKnHit({object:body,point:new T.Vector3(3,1.2,-0.85),distance:1.2,face:{normal:new T.Vector3(0,0,1)}},dir,2,0);
assert.equal(X.BFX.di,dd,'no wall decal on an agent');assert.equal(A.i,ai+1+6,'starburst card + 6 sparks (bfx2Flesh)');
const ci=ai%A.n;bot.position.x+=0.5;bot.position.y-=0.3;X.bfx2Tick(1/60);
assert(Math.abs(A.f[ci*20]-3.5)<1e-6&&Math.abs(A.f[ci*20+1]-0.9)<1e-6,'G6: the card follows the body (strafe + crouch)');
const sp=(ai+1)%A.n;assert(Math.abs(A.f[sp*20]-3.5)>0.3,'the sparks stay where the shot landed');
for(let k=0;k<6;k++)X.bfx2Tick(1/60);bot.position.x+=1;X.bfx2Tick(1/60);assert(!(A.f[ci*20+7]>0)||Math.abs(A.f[ci*20]-4.5)>0.4,'a dead card is no longer moved');
// slot reuse: a follower whose slot was reused lets go
X.bfx2Flesh(0,1,0,0,0,-1,bot);const cj=(A.i-7)%A.n;for(let k=0;k<A.n;k++)X.bfx2Flesh(9,9,9,0,0,-1);bot.position.x+=2;X.bfx2Tick(1/120);assert(Math.abs(A.f[cj*20]-9)<0.5,'a reused slot is not dragged by the old body');
// bullets through bFx pass the body group too
X.bFx(null,dir,{object:body,point:new T.Vector3(3,1.2,-0.85),distance:3,face:{normal:new T.Vector3(0,0,1)}},5);assert(X.BFX2.fo.some(e=>e.g===bot),'G6 for gun hits');

// ---- G3: per-skin tint table ----
assert.equal(X.xskFx('Vandal'),null,'standard = default');C.__eq.Vandal='prime';assert.equal(X.xskFx('Vandal'),X.XSKFX.prime);assert.equal(X.XSKFX.prime.t,0xd0f0f0);
assert.equal(JSON.stringify(X.XSKFX.prime.f[0]),'[0.88,0.94,0.94]','#e0f0f0 measured flash');C.__eq.Vandal='prime.2';assert.equal(X.xskFx('Vandal'),null,'chromas stay default (unmeasured)');
C.__eq.Vandal='blastx';assert.equal(X.xskFx('Vandal'),null,'other skins default');C.__eq.Operator='rgx-11z-pro';assert.equal(X.xskFx('Operator'),X.XSKFX['rgx-11z-pro:Operator'],'RGX Operator row (dormant until the collection exists)');
// player tracer takes the tint material; bot tracers keep the default
X.XMZ.tn=X.XSKFX.prime;X.bFx(null,dir,ray(1,1.6,0,0,0,-1),5,0);let tr=X.BFX.t[(X.BFX.ti-1)%X.BFX.t.length];assert.equal(tr.l.material,X.BFX.tw);assert.equal(X.BFX.tw.color.getHex(),0xd0f0f0);
assert.equal(X.BFX.tw.blending,X.BFX.tm.blending);assert.equal(X.BFX.tw.side,X.BFX.tm.side);
X.bFx(new T.Vector3(0,1.5,0),dir,ray(1.2,1.6,0,0,0,-1),5,0);tr=X.BFX.t[(X.BFX.ti-1)%X.BFX.t.length];assert.equal(tr.l.material,X.BFX.tm,'a bot tracer keeps the default');
X.XMZ.tn=null;X.bFx(null,dir,ray(1.4,1.6,0,0,0,-1),5,0);tr=X.BFX.t[(X.BFX.ti-1)%X.BFX.t.length];assert.equal(tr.l.material,X.BFX.tm,'standard skin = default tracer');

// ---- G4: knife smear: one ribbon, ~0.13 s, follows the blade tip ----
const ws=new T.Group(),blade=new T.Mesh(new T.BoxGeometry(.02,.02,.3).translate(0,0,-.15));ws.add(blade);const root=new T.Group();root.add(ws);camera.add(root);
C.XV.fp={w:'Knife',ws,root};ws.position.set(.25,-.2,-.4);camera.updateMatrixWorld(true);
X.setRw('knife');X.setKs(0.5);let vis=0,first=-1,maxA=0,t=0;const dt=1/60;
for(let k=0;k<40;k++){t+=dt;const a=Math.min(1,Math.max(0,(t-0.05)/0.12));ws.rotation.y=1.2-a*2.4;camera.updateMatrixWorld(true);X.bfxTick(dt);const M=X.XKSM.m;if(M&&M.visible){vis+=dt;if(first<0)first=t;maxA=Math.max(maxA,M.material.opacity);}X.setKs(Math.max(0,0.5-t));}
const M=X.XKSM.m;assert(M,'ribbon built on the first swing');assert.equal(M.parent,camera,'viewmodel space');assert.equal(M.geometry.attributes.position.count,39,'12 segments x 3 rows');
assert(vis>=0.08&&vis<=0.17,'smear on screen ~0.13 s (got '+vis.toFixed(3)+')');assert(Math.abs(maxA-0.3)<1e-6,'standard knife: faint (alpha 0.3)');assert(!M.visible,'gone after the swing');
assert.equal(M.material.blending,X.BFX.tm.blending);assert.equal(M.material.side,X.BFX.tm.side);assert.equal(M.material.transparent,true);
C.__eq.Knife='prime';X.setKs(0.6);t=0;vis=0;maxA=0;for(let k=0;k<40;k++){t+=dt;const a=Math.min(1,Math.max(0,(t-0.05)/0.12));ws.rotation.y=-1.2+a*2.4;camera.updateMatrixWorld(true);X.bfxTick(dt);if(M.visible){vis+=dt;maxA=Math.max(maxA,M.material.opacity);}X.setKs(Math.max(0,0.6-t));}
assert(vis>=0.08&&vis<=0.17,'prime smear ~0.13 s');assert(Math.abs(maxA-0.8)<1e-6,'prime knife smear alpha 0.8');
// no swing, no smear; a still blade does not smear
X.setKs(0.5);for(let k=0;k<40;k++){camera.updateMatrixWorld(true);X.bfxTick(dt);assert(!M.visible,'a blade that does not move draws no smear');X.setKs(Math.max(0,0.5-k*dt));}
console.log('test_knife_gunfx: G1 slash/stab + puff + sound, G2 fracture vs hole, G3 tint table + tracer, G4 smear ~0.13 s, G5 knife body spark, G6 card follows: ok');
