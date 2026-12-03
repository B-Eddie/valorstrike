// Repair pass: bone-following damage volumes and joint-constrained corpse physics.
// Retargeted crouch clips barely lower the native head. Correct their vertical root motion
// after the mixer, then undo it before the next mixer evaluation.
{const pre=xUbPre,post=xUbPost;xUbPre=function(M){const X=M.sx;if(X&&X.crouchRestore){X.crouchBone.position.copy(X.crouchRestore);X.crouchRestore=null;}return pre(M);};xUbPost=function(M){post(M);const X=M.sx;if(!M.valorant||!X||X.dd||M.dead||X.nativeContact)return;const head=X.sc.getObjectByName('Head'),pelvis=X.sc.getObjectByName('Root');X.crouchBone=pelvis;if(!head||!pelvis)return;M.m.updateMatrixWorld(true);const hp=head.getWorldPosition(new THREE.Vector3());if(X.standHead==null)X.standHead=hp.y-M.m.getWorldPosition(new THREE.Vector3()).y;const cb=Math.max(0,Math.min(1,X.cb||0));if(cb<.001)return;const desired=M.m.getWorldPosition(new THREE.Vector3()).y+X.standHead-.4*cb/* Motor C.crouchEye (measured 0.40 m, was 0.45) */,delta=desired-hp.y;X.crouchRestore=pelvis.position.clone();const p=pelvis.getWorldPosition(new THREE.Vector3());p.y+=delta;pelvis.position.copy(pelvis.parent.worldToLocal(p));pelvis.updateMatrix();M.m.updateMatrixWorld(true);};}
// Native rigs (nativeContact): follow the pelvis first, then correct crouch height on both halves
// of the waist. Save the feet before shifting and re-plant them with two-bone IK. Every offset
// is restored before the mixer. Only idle frames may update the standing reference (jog bobs low).
const XRC={drop:.4,stand:1.72,max:.3};/* drop = Motor C.crouchEye (measured 0.40 m, was 0.45) */
{const pre=xUbPre,post=xUbPost;
xUbPre=function(M){
 const X=M&&M.sx,restore=X&&X.ncRestore;
 if(restore)for(const [bone,pos] of restore)bone.position.copy(pos);
 const result=pre(M);
 // Terrain setup may have saved its first leg pose after our IK ran. Restore the raw
 // crouch leg rotations last, after the shared quaternion restore, before the mixer.
 if(restore){for(const L of X.ncLegs)for(let i=0;i<3;i++)[L.up,L.lo,L.hand][i].quaternion.copy(L.saved[i]);X.ncRestore=null;}
 return result;
};
xUbPost=function(M){
 post(M);const X=M.sx;if(!M.valorant||!X||!X.nativeContact||X.dd||M.dead||!X.sc)return;
 if(X.ncBone===undefined){
  const bone=n=>X.sc.getObjectByName(n);X.ncBone=bone('Pelvis')||null;X.ncSpine=bone('Spine1');X.ncHead=bone('Head');
  X.ncV=new THREE.Vector3();X.ncR=new THREE.Vector3();
  X.ncLegs=['L','R'].map(s=>({up:bone(s+'_Hip'),lo:bone(s+'_Knee'),hand:bone(s+'_Foot'),target:new THREE.Vector3(),pole:new THREE.Vector3(),fq:new THREE.Quaternion(),saved:Array.from({length:3},()=>new THREE.Quaternion())}));
  X.ncIK={ik:Array.from({length:9},()=>new THREE.Vector3()),q:[new THREE.Quaternion(),new THREE.Quaternion()]};
 }
 if(!X.ncBone||!X.ncSpine||!X.ncHead||X.ncLegs.some(L=>!L.up||!L.lo||!L.hand))return;
 // the native foot contact pass (valorant_runtime) usually just left the whole tree current (X.mwOk): this pass would rewrite the same floats
 // xvFresh: M.m's ancestors hold what a chain walk recomputes, so the chain walks below leave the tree consistent and the
 // closing pass after the IK (every write below is followed by an update of the subtree it moves) would rewrite the same floats
 if(!X.mwOk){M.m.updateMatrixWorld(true);X.mwOk=true;}X.ncFresh=typeof xvFresh==='function'&&xvFresh(M.m);const v=X.ncV,root=M.m.getWorldPosition(X.ncR).y,head=X.ncHead.getWorldPosition(v).y-root,cb=Math.max(0,Math.min(1,X.cb||0));
 if(cb<.001){if(!X.air&&!X.lo&&(X.w.idle||0)>.9&&Number.isFinite(head))X.ncStand=X.ncStand==null?head:X.ncStand+(head-X.ncStand)*.2;return;}
 if(X.air||X.lo||(X.w.plant||0)>.01)return;
 const want=(X.ncStand==null?XRC.stand:X.ncStand)-XRC.drop*cb,delta=Math.max(-XRC.max,Math.min(XRC.max,want-head));
 if(!Number.isFinite(delta)||Math.abs(delta)<.001)return;
 for(const L of X.ncLegs){
  L.hand.getWorldPosition(L.target);xgWorldQ(L.hand,L.fq);
  L.lo.getWorldPosition(L.pole);L.up.getWorldPosition(v);L.pole.sub(v);
  X.ncR.subVectors(L.target,v).normalize();L.pole.addScaledVector(X.ncR,-L.pole.dot(X.ncR));
  if(L.pole.lengthSq()<1e-8)L.pole.set(0,0,1).transformDirection(M.m.matrixWorld);L.pole.normalize();
  [L.up,L.lo,L.hand].forEach((bone,i)=>L.saved[i].copy(bone.quaternion));
 }
 X.mwOk=false;X.ncRestore=[X.ncBone,X.ncSpine].map(bone=>[bone,bone.position.clone()]);
 for(const [bone] of X.ncRestore){bone.getWorldPosition(v);v.y+=delta;bone.position.copy(bone.parent.worldToLocal(v));bone.updateMatrixWorld(true);}
 for(const L of X.ncLegs){xgIK(L,L.target,L.pole,X.ncIK);xgSetWorldQ(L.hand,L.fq);}
 if(!X.ncFresh)M.m.updateMatrixWorld(true);X.mwOk=true;
};}
// perf (shooting-at-enemies lag): runs twice a frame per rig (after the xVisB move, after the xSolTick pose). Head / Pelvis are
// cached per rig and only their own ancestor chains are brought up to date (was a skeleton search by name and two whole-rig
// updateMatrixWorld(true) passes, ~600 local-matrix composes per call); the volumes land on the same floats.
const XR_HB=[new THREE.Vector3(),new THREE.Vector3()];
function xrHitboxes(b,M){
 if(b&&b.nt)return;
 if(!b||!b.body||!b.head||!M||!M.sx||M.dead)return;
 const sc=M.sx.sc;if(M.xrHbS!==sc){M.xrHbS=sc;M.xrHbB=[sc.getObjectByName('Head'),sc.getObjectByName(M.valorant?'Pelvis':'pelvis')];}
 const head=M.xrHbB[0],pelvis=M.xrHbB[1];
 if(!head||!pelvis)return;b.g.updateWorldMatrix(true,false);
 const h=b.g.worldToLocal(head.getWorldPosition(XR_HB[0])),p=b.g.worldToLocal(pelvis.getWorldPosition(XR_HB[1]));
 b.head.position.copy(h);b.head.position.y+=.08;b.head.scale.setScalar(.78);
 const top=Math.max(.65,h.y-.13),bottom=.06,height=top-bottom;
 b.body.position.set(p.x,(top+bottom)/2,p.z);b.body.scale.set(.72,height/1.8,.72);b.body.updateMatrixWorld(true);b.head.updateMatrixWorld(true);
}
{const update=xVisB;xVisB=function(b){const r=update.apply(this,arguments);if(b&&b.xm)b.xm.unit=b;xrHitboxes(b,b&&b.xm);return r;};}
// Skeleton-preserving corpse physics. Only the major joints are simulated (Verlet particles with
// distance, rigidity and joint-limit constraints); bones are then re-aimed, never stretched, so
// face/twist/helper bones keep their authored offsets and the skin cannot explode.
const XR_JOINTS=['Pelvis','Spine2','Spine4','Neck','Head','L_Shoulder','L_Elbow','L_Hand','R_Shoulder','R_Elbow','R_Hand','L_Hip','L_Knee','L_Foot','L_Toe','R_Hip','R_Knee','R_Foot','R_Toe'];
const XR_LINKS=[['Pelvis','Spine2'],['Spine2','Spine4'],['Spine4','Neck'],['Neck','Head'],['Head','HeadEnd'],['Spine4','L_Shoulder'],['Spine4','R_Shoulder'],['L_Shoulder','L_Elbow'],['L_Elbow','L_Hand'],['R_Shoulder','R_Elbow'],['R_Elbow','R_Hand'],['Pelvis','L_Hip'],['Pelvis','R_Hip'],['L_Hip','L_Knee'],['L_Knee','L_Foot'],['L_Foot','L_Toe'],['R_Hip','R_Knee'],['R_Knee','R_Foot'],['R_Foot','R_Toe'],
 // rigid pelvis and chest blocks
 ['L_Hip','R_Hip'],['L_Hip','Spine2'],['R_Hip','Spine2'],['L_Shoulder','R_Shoulder'],['L_Shoulder','Spine2'],['R_Shoulder','Spine2'],['L_Shoulder','Neck'],['R_Shoulder','Neck'],['Neck','HeadEnd',.92,1.02],
 // joint limits as distance ranges (fraction of the rest distance)
 ['Pelvis','Spine4',.82,1.02],['Spine2','Neck',.86,1.02],['Spine4','Head',.84,1.03],['Spine4','HeadEnd',.8,1.04],['L_Shoulder','L_Hand',.32,1],['R_Shoulder','R_Hand',.32,1],['L_Hip','L_Foot',.45,1],['R_Hip','R_Foot',.45,1],['L_Knee','L_Toe',.86,1.08],['R_Knee','R_Toe',.86,1.08],['Spine4','L_Knee',.55,1.25],['Spine4','R_Knee',.55,1.25],['Spine2','L_Elbow',.45,1.6],['Spine2','R_Elbow',.45,1.6],['L_Knee','R_Knee',.35,2.2],['L_Foot','R_Foot',.25,3]];
const XR_AIM=[['Spine1','Spine4'],['Neck','Head'],['Head','HeadEnd'],['L_Clavicle','L_Shoulder'],['L_Shoulder','L_Elbow'],['L_Elbow','L_Hand'],['R_Clavicle','R_Shoulder'],['R_Shoulder','R_Elbow'],['R_Elbow','R_Hand'],['L_Hip','L_Knee'],['L_Knee','L_Foot'],['L_Foot','L_Toe'],['R_Hip','R_Knee'],['R_Knee','R_Foot'],['R_Foot','R_Toe']];
const XR_RADIUS={Head:.11,HeadEnd:.1,Pelvis:.12,Spine2:.12,Spine4:.12,Neck:.07,L_Hand:.04,R_Hand:.04,L_Toe:.03,R_Toe:.03,L_Foot:.05,R_Foot:.05};
// combat lane: scratch vectors / matrix (was 4 Vector3 + a Matrix4 per call, 2-3 calls per corpse per frame); the same operations in the same
// order, so q is bit-identical. up / right are read before any scratch is written (callers may pass XR_BA / XR_BB).
const XR_B={u:new THREE.Vector3(),r:new THREE.Vector3(),t:new THREE.Vector3(),f:new THREE.Vector3(),m:new THREE.Matrix4()},XR_BA=new THREE.Vector3(),XR_BB=new THREE.Vector3();
function xrBasis(up,right,q){const B=XR_B,u=B.u.copy(up).normalize(),r=B.r.copy(right).sub(B.t.copy(u).multiplyScalar(right.dot(u))).normalize(),f=B.f.crossVectors(r,u);return q.setFromRotationMatrix(B.m.makeBasis(r,u,f));}
const XR_KICK={p:.45,h:1.75,hs:.6,d0:.6,d1:1.2,dmin:.9,live:1.2}; // deathfx: kick m/s (pelvis, + head share, + headshot head), velocity damping from d0 to d1 s down to dmin per 1/120 s step, full-rate solve for the first live s
function xrRagdoll(M,ground){
 M.m.updateMatrixWorld(true);const sc=M.sx.sc,P={},list=[],root=sc.getObjectByName('Splitter')||sc.getObjectByName('Pelvis');
 for(const n of XR_JOINTS){const b=sc.getObjectByName(n);if(!b)return null;const p=b.getWorldPosition(new THREE.Vector3());P[n]={n,b,p,old:p.clone(),r:XR_RADIUS[n]||.05,floor:-Infinity};list.push(P[n]);}
 {const h=P.Head.p,dir=h.clone().sub(P.Neck.p);if(dir.lengthSq()<1e-8)dir.set(0,1,0);dir.normalize();const p=h.clone().add(dir.multiplyScalar(.2));P.HeadEnd={n:'HeadEnd',b:null,p,old:p.clone(),r:.1,floor:-Infinity,local:P.Head.b.worldToLocal(p.clone())};list.push(P.HeadEnd);}
 const links=[];for(const [a,b,lo=1,hi=1]of XR_LINKS){const A=P[a],B=P[b];if(!A||!B)continue;const rest=A.p.distanceTo(B.p);if(rest<1e-4)continue;links.push({A,B,lo:rest*lo,hi:rest*hi});}
 const aims=[];for(const [bn,tn]of XR_AIM){const bone=sc.getObjectByName(bn),T=P[tn];if(!bone||!T)continue;bone.updateWorldMatrix(true,false);const off=T.b?bone.worldToLocal(T.b.getWorldPosition(new THREE.Vector3())):bone.worldToLocal(T.p.clone());aims.push({bone,T,off});}
 const q0=root.getWorldQuaternion(new THREE.Quaternion()),hipQ=xrBasis(P.Spine2.p.clone().sub(P.Pelvis.p),P.R_Hip.p.clone().sub(P.L_Hip.p),new THREE.Quaternion()).invert();
 const chest=sc.getObjectByName('Spine4'),c0=chest.getWorldQuaternion(new THREE.Quaternion()),chestQ=xrBasis(P.Neck.p.clone().sub(P.Spine4.p),P.R_Shoulder.p.clone().sub(P.L_Shoulder.p),new THREE.Quaternion()).invert();
 // Fall away from the facing direction (or along the killing shot when known), capped so a bad hit vector cannot launch the body.
 const ry=M.m.getWorldQuaternion(new THREE.Quaternion()),fwd=new THREE.Vector3(0,0,1).applyQuaternion(ry);fwd.y=0;if(fwd.lengthSq()<1e-6)fwd.set(0,0,1);fwd.normalize();
 const push=(M.ragHit&&Number.isFinite(M.ragHit.x)&&Number.isFinite(M.ragHit.z))?new THREE.Vector3(M.ragHit.x,0,M.ragHit.z):fwd.clone().negate();if(push.lengthSq()<1e-6)push.copy(fwd).negate();push.normalize();
 // deathfx (2026-12-02, Jeff: "the ragdoll ... looks different than valorant"; clips qa/deathfx/PROGRESS.md M5): VALORANT's body is knocked
 // over by the killing shot - tilted ~45 deg by 0.2 s, on the floor by ~0.4 s, still by ~0.7 s, head ~1 m along the shot - where ours toppled
 // slowly (0.35 m/s pelvis / 1.85 m/s head: down at 0.5-0.7 s, 0.3-0.6 m) and crept for 2-3 s. Kick XR_KICK.p m/s at the pelvis rising to
 // XR_KICK.p+XR_KICK.h at the head (a headshot adds XR_KICK.hs at the head, the head snaps back). Faster kicks sink the landing into the floor (test_ragdoll / test_death_parity C floor checks): this is the strongest that lands clean.
 const base=P.Pelvis.p.y,top=Math.max(.5,P.Head.p.y-base),hs=M.ragHs?XR_KICK.hs:0;for(const a of list){const k=Math.max(0,Math.min(1,(a.p.y-base)/top));a.old.addScaledVector(push,-(XR_KICK.p+XR_KICK.h*k+hs*k*k*k)/120);}

 // Unsimulated chains below the root (fingers, hair, skirts, straps) keep their authored offsets, so a
 // body lying flat pushes them through the floor. Each (bone -> child) pair whose child dips under the
 // floor of its nearest simulated ancestor is swung up about the bone (xrDrape). Hands own their fingers.
 const drape=[],sim=new Set(list.map(a=>a.b).filter(Boolean)),aimed=new Set(aims.map(A=>A.bone));
 root.traverse(b=>{if(!b.isBone||b===root||sim.has(b)||aimed.has(b)||!b.parent||!b.parent.isBone)return;const par=b.parent;if(par!==P.L_Hand.b&&par!==P.R_Hand.b&&(sim.has(par)||aimed.has(par)||par===root))return;let a=par;while(a&&!sim.has(a))a=a.parent;const J=a&&list.find(j=>j.b===a);if(!J||b.position.lengthSq()<1e-8)return;drape.push({bone:par,child:b,J});});
 const R={P,list,links,aims,drape,root,q0,hipQ,chest,c0,chestQ,ground,time:0,frame:0,refY:base,rest:0,fwd};try{xrSupports(R,sc,sim);}catch(e){for(const a of list){a.sup=null;delete a.supD;}}xrGround(R,true);return R;
}
// Contact volume: a joint particle is a point, but the skin around it (a thick back, a cloak, a heel)
// reaches further. Once at death, sample the skinned surface near each simulated joint and keep its
// extreme points (14 directions, bone-local). Each frame the lowest of them sets that joint's
// clearance, so whatever side the body lands on rests on the floor instead of sinking into it.
const XR_DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[1,1,1],[1,1,-1],[1,-1,1],[1,-1,-1],[-1,1,1],[-1,1,-1],[-1,-1,1],[-1,-1,-1]].map(d=>{const l=Math.hypot(...d);return d.map(x=>x/l);});
const XR_REACH=.32,XR_MAXCLEAR=.3,XR_SAMPLES=6000;
// BufferAttribute.getComponent only exists from three r152; the page runs r149, where calling it threw inside
// xrSupports and left null contact points that then threw in every solve (corpses froze upright). getX..getW exist in both.
const XR_GC=(at,i,k)=>k===0?at.getX(i):k===1?at.getY(i):k===2?at.getZ(i):at.getW(i);
// Every stride-th vertex of a geometry with its dominant bone and its four skin indices/weights, cached per geometry
// (every corpse of an agent shares it).
const XR_SL=new WeakMap();
function xrSampleList(g,stride){let c=XR_SL.get(g);if(c&&c.stride===stride)return c;const ps=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,n=Math.ceil(ps.count/stride);
 c={stride,n,vi:new Int32Array(n),dom:new Int32Array(n),si:new Int32Array(n*4),sw:new Float32Array(n*4),p:new Float64Array(n*3)};/* botlag: the sampled bind-pose positions (getX / getY / getZ, exact in a Float64Array) so xrSupports reads one array kind on every agent */
 for(let i=0,s=0;i<ps.count;i+=stride,s++){let best=-1,bi=0;c.vi[s]=i;c.p[s*3]=ps.getX(i);c.p[s*3+1]=ps.getY(i);c.p[s*3+2]=ps.getZ(i);for(let k=0;k<4;k++){const w=XR_GC(sw,i,k),j=XR_GC(si,i,k);c.si[s*4+k]=j;c.sw[s*4+k]=w;if(w>best){best=w;bi=j;}}c.dom[s]=bi;}
 XR_SL.set(g,c);return c;}
// combat lane: per-bone skinning matrices come from a pool reused mesh after mesh (each mesh's matrices are only read while that mesh is
// sampled; was a new Matrix4 per bone per mesh, ~700 per kill); same products in the same order.
const XR_SM={tmp:new THREE.Matrix4(),pre:new THREE.Matrix4(),m:[]};
const XR_DXYZ=Float64Array.from(XR_DIRS.flat());
function xrSupports(R,sc,sim){
 // botlag (2026-11-16, user: "fix all the lag ... Only work on bots rn"): a bot's death built its contact volume in 3.7 ms warm and
 // 10-20 ms most of an agent's first ~20 corpses (work/qa/botlag sup_bench: the loop deoptimised again and again on the mixed
 // array kinds - Matrix4 elements that are Smi or double arrays, interleaved / quantized position arrays, a new owner / bone
 // closure per call), the 15-37 ms kill frames of an offline round (work/bench_bots.cjs). Same samples, same products in the
 // same order, same contact points: the per-sample lookups read flat Float64Arrays (owner joint per bone, the per-bone skin
 // matrices, joint positions and inverses: exact copies of the doubles), Vector3.distanceTo / applyMatrix4 written out as three
 // does them, the sampled positions kept in the cached sample list. test_ragdoll_perf / test_ragdoll_warm.
 const J=new Map(),L=R.list,nj=L.length,ND=XR_DIRS.length,DXYZ=XR_DXYZ,sqrt=Math.sqrt,isFin=Number.isFinite,REACH=XR_REACH,V3=THREE.Vector3;/* globals read once (a vm-context page harness looks each one up per use) */for(let j=0;j<nj;j++){const a=L[j];if(a.b)J.set(a.b,j);}
 const byBone=new Map(),INV=new Float64Array(nj*16),JP=new Float64Array(nj*3),HAS=new Uint8Array(nj),SD=new Float64Array(nj*ND).fill(-Infinity),SP=new Array(nj*ND).fill(null);
 for(let j=0;j<nj;j++){const a=L[j];if(!a.b)continue;HAS[j]=1;a.b.updateWorldMatrix(true,false);const e=new THREE.Matrix4().copy(a.b.matrixWorld).invert().elements;for(let q=0;q<16;q++)INV[j*16+q]=e[q];}
 const meshes=[];let total=0;sc.traverse(o=>{if(o.isSkinnedMesh&&o.visible!==false&&o.geometry&&o.geometry.attributes.skinIndex){meshes.push(o);total+=o.geometry.attributes.position.count;}});
 const stride=Math.max(1,Math.ceil(total/XR_SAMPLES)),v=new THREE.Vector3();for(let j=0;j<nj;j++)if(HAS[j]){const p=L[j].b.getWorldPosition(v);JP[j*3]=p.x;JP[j*3+1]=p.y;JP[j*3+2]=p.z;}
 // perf (kill cost): the sample list is cached per geometry, and each vertex is skinned with the same linear blend as
 // three's boneTransform but from per-bone matrices built once per mesh (world * bindMatrixInverse * bone * boneInverse
 // * bindMatrix), so the contact points are unchanged; joint positions are read once instead of per vertex.
 for(const o of meshes){o.updateMatrixWorld(true);o.skeleton.update();const ps=o.geometry.attributes.position,bt=o.applyBoneTransform||o.boneTransform;if(!bt)continue;
  const S=xrSampleList(o.geometry,stride),sk=o.skeleton,nb=sk.bones.length,tmp=XR_SM.tmp,pre=XR_SM.pre.multiplyMatrices(o.matrixWorld,o.bindMatrixInverse),bnd=o.bindMatrix,mx=XR_SM.m[0]||(XR_SM.m[0]=new THREE.Matrix4());
  // owner joint of each bone (the nearest simulated ancestor), -1 none
  const own=new Int32Array(nb);for(let i=0;i<nb;i++){const bone=sk.bones[i];if(!bone){own[i]=-1;continue;}let c=byBone.get(bone);if(c===undefined){let x=bone;while(x&&!J.has(x))x=x.parent;c=x?J.get(x):-1;byBone.set(bone,c);}own[i]=c;}
  // skin matrix of each bone, built on first use (1 built, 2 none: a bone or its inverse missing)
  const BM=new Float64Array(nb*16),BS=new Uint8Array(nb),SPo=S.p,SI=S.si,SW=S.sw,DOM=S.dom;
  for(let s=0;s<S.n;s++){const di=DOM[s];if(!(di>=0&&di<nb))continue;const j=own[di];if(j<0||!HAS[j])continue;
   const px=SPo[s*3],py=SPo[s*3+1],pz=SPo[s*3+2];let x=0,y=0,z=0,ok=true;
   for(let k=0;k<4;k++){const w=SW[s*4+k];if(!w)continue;const bi=SI[s*4+k];if(!(bi>=0&&bi<nb)){ok=false;break;}let st=BS[bi];
    if(st===0){const b=sk.bones[bi],ib=sk.boneInverses[bi];if(b&&ib){const e=mx.multiplyMatrices(pre,tmp.multiplyMatrices(b.matrixWorld,ib)).multiply(bnd).elements;for(let q=0;q<16;q++)BM[bi*16+q]=e[q];st=1;}else st=2;BS[bi]=st;}
    if(st!==1){ok=false;break;}const m=bi*16;
    x+=w*(BM[m]*px+BM[m+4]*py+BM[m+8]*pz+BM[m+12]);y+=w*(BM[m+1]*px+BM[m+5]*py+BM[m+9]*pz+BM[m+13]);z+=w*(BM[m+2]*px+BM[m+6]*py+BM[m+10]*pz+BM[m+14]);}
   if(!ok){v.set(px,py,pz);bt.call(o,S.vi[s],v);v.applyMatrix4(o.matrixWorld);x=v.x;y=v.y;z=v.z;}if(!isFin(y))continue;
   {const dx=x-JP[j*3],dy=y-JP[j*3+1],dz=z-JP[j*3+2];if(sqrt(dx*dx+dy*dy+dz*dz)>REACH)continue;}
   const e=j*16,iw=1/(INV[e+3]*x+INV[e+7]*y+INV[e+11]*z+INV[e+15]),lx=(INV[e]*x+INV[e+4]*y+INV[e+8]*z+INV[e+12])*iw,ly=(INV[e+1]*x+INV[e+5]*y+INV[e+9]*z+INV[e+13])*iw,lz=(INV[e+2]*x+INV[e+6]*y+INV[e+10]*z+INV[e+14])*iw;
   const o0=j*ND;for(let k=0;k<ND;k++){const d=lx*DXYZ[k*3]+ly*DXYZ[k*3+1]+lz*DXYZ[k*3+2];if(d>SD[o0+k]){SD[o0+k]=d;const q=SP[o0+k];if(q)q.set(lx,ly,lz);else SP[o0+k]=new V3(lx,ly,lz);}}}}
 for(let j=0;j<nj;j++){const a=L[j];if(!a.b)continue;const f=[];for(let k=0;k<ND;k++){const q=SP[j*ND+k];if(q)f.push(q);}a.sup=f.length?f:null;delete a.supD;}
}
function xrClearance(R){const v=XR_V[6]||(XR_V[6]=new THREE.Vector3()),jp=XR_V[7]||(XR_V[7]=new THREE.Vector3());for(let iA_=0,LA_=R.list;iA_<LA_.length;iA_++){const a=LA_[iA_];if(!a.sup){a.rd=a.r;continue;}a.b.updateWorldMatrix(true,false);a.b.getWorldPosition(jp);let lo=jp.y;for(let iS_=0,SS_=a.sup;iS_<SS_.length;iS_++){const s=SS_[iS_];if(!s)continue;v.copy(s).applyMatrix4(a.b.matrixWorld);if(v.y<lo)lo=v.y;}const c=jp.y-lo;a.rd=Number.isFinite(c)?Math.min(XR_MAXCLEAR,Math.max(a.r,c)):a.r;}}
function xrGround(R,force){const g=R.ground||(typeof groundAt==='function'?groundAt:null);for(let iA_=0,LA_=R.list;iA_<LA_.length;iA_++){const a=LA_[iA_];if(!force&&(R.frame+a.n.length)%4)continue;let f=R.refY-.9;if(g)try{const v=g(a.p.x,a.p.z,.08,R.refY+.15);if(Number.isFinite(v))f=v;}catch(e){}a.floor=Math.max(f,R.refY-3);}}
function xrSolve(R,dt){
 const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps,g=9.81*h*h,maxStep=.35;R.frame++;xrGround(R,false);xrClearance(R);
 for(let s=0;s<steps;s++){
  const dmp=R.time<XR_KICK.d0?.99:R.time<XR_KICK.d1?.99-(.99-XR_KICK.dmin)*(R.time-XR_KICK.d0)/(XR_KICK.d1-XR_KICK.d0):XR_KICK.dmin; // deathfx: the body comes to rest like VALORANT's (~0.7 s) instead of creeping for 2-3 s
  for(let iA_=0,LA_=R.list;iA_<LA_.length;iA_++){const a=LA_[iA_];let vx=(a.p.x-a.old.x)*dmp,vy=(a.p.y-a.old.y)*dmp,vz=(a.p.z-a.old.z)*dmp;const m=Math.hypot(vx,vy,vz);if(m>maxStep){const k=maxStep/m;vx*=k;vy*=k;vz*=k;}a.old.copy(a.p);a.p.x+=vx;a.p.y+=vy-g;a.p.z+=vz;}
  for(let it=0;it<10;it++){
   for(let iL_=0,LL_=R.links;iL_<LL_.length;iL_++){const L=LL_[iL_];const A=L.A,B=L.B,dx=B.p.x-A.p.x,dy=B.p.y-A.p.y,dz=B.p.z-A.p.z,len=Math.sqrt(dx*dx+dy*dy+dz*dz);if(len<1e-7)continue;const t=len<L.lo?L.lo:len>L.hi?L.hi:len;if(t===len)continue;const k=(len-t)/len*.5;A.p.x+=dx*k;A.p.y+=dy*k;A.p.z+=dz*k;B.p.x-=dx*k;B.p.y-=dy*k;B.p.z-=dz*k;}
   if(R.time<XR_KICK.d1)xrKnees(R); // death parity: the knee nudge adds 4 mm per iteration for ever on a folded leg; after the fall it only kept a lying body creeping across the floor
   for(let iA_=0,LA_=R.list;iA_<LA_.length;iA_++){const a=LA_[iA_];const lim=a.floor+(a.rd||a.r);if(a.p.y<lim){a.p.y=lim;if(a.old.y<lim)a.old.y=lim+(a.old.y-lim)*.2;a.old.x+=(a.p.x-a.old.x)*.35;a.old.z+=(a.p.z-a.old.z)*.35;}}
  }
 }
 for(let iA_=0,LA_=R.list;iA_<LA_.length;iA_++){const a=LA_[iA_];if(!Number.isFinite(a.p.x)||!Number.isFinite(a.p.y)||!Number.isFinite(a.p.z))return false;}
 return true;
}
// Knees bend forward only: when a shin folds the wrong way about the pelvis axis, nudge the knee
// (only the knee, by a bounded amount) toward the front of its hip-foot line.
function xrKnees(R){const P=R.P,up=XR_V[0].copy(P.Spine2.p).sub(P.Pelvis.p),right=XR_V[1].copy(P.R_Hip.p).sub(P.L_Hip.p),fwd=XR_V[2].crossVectors(up,right);if(fwd.lengthSq()<1e-10||right.lengthSq()<1e-10)return;fwd.normalize();right.normalize();const t=XR_V[3],n=XR_V[4],ax=XR_V[5];for(const s of ['L_','R_']){const hip=P[s+'Hip'].p,K=P[s+'Knee'],knee=K.p,foot=P[s+'Foot'].p;t.copy(knee).sub(hip);n.copy(foot).sub(knee);if(t.cross(n).dot(right)<=0)continue;ax.copy(foot).sub(hip);const l=ax.length();if(l<1e-5)continue;ax.multiplyScalar(1/l);t.copy(fwd).addScaledVector(ax,-fwd.dot(ax));if(t.lengthSq()<1e-8)continue;t.normalize();knee.addScaledVector(t,.004);K.old.addScaledVector(t,.004);}}
const XR_V=[0,1,2,3,4,5].map(()=>new THREE.Vector3()),XR_Q=[new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()];
function xrSetWorldQ(b,w){const pq=XR_Q[1];b.parent.updateWorldMatrix(true,false);b.parent.getWorldQuaternion(pq);b.quaternion.copy(pq.invert().multiply(w));b.updateMatrixWorld(false);}
function xrAimBone(A){const v0=XR_V[0],v1=XR_V[1],v2=XR_V[2],q=XR_Q[0],wq=XR_Q[2];const b=A.bone;b.updateWorldMatrix(true,false);const bp=b.getWorldPosition(v0),cur=v1.copy(A.off).applyMatrix4(b.matrixWorld).sub(bp),want=v2.copy(A.T.p).sub(bp);if(cur.lengthSq()<1e-10||want.lengthSq()<1e-10)return;q.setFromUnitVectors(cur.normalize(),want.normalize());b.getWorldQuaternion(wq);xrSetWorldQ(b,wq.premultiply(q));}
function xrPose(R){
 // hitch lane (2 Dec 2026): scratch read by index and the two helpers made once (array destructuring and two closures per ragdoll per
 // frame); same objects, same operations
 const P=R.P,root=R.root,v0=XR_V[0],v1=XR_V[1],v2=XR_V[2],q=XR_Q[0],wq=XR_Q[2],setWorldQ=xrSetWorldQ;
 // Root: orientation from the hip frame, position so the pelvis joint lands on its particle.
 xrBasis(XR_BA.copy(P.Spine2.p).sub(P.Pelvis.p),XR_BB.copy(P.R_Hip.p).sub(P.L_Hip.p),q).multiply(R.hipQ);setWorldQ(root,wq.copy(q).multiply(R.q0));
 root.updateMatrixWorld(true);const pel=P.Pelvis.b.getWorldPosition(v0),delta=v1.copy(P.Pelvis.p).sub(pel),rw=root.getWorldPosition(v2).add(delta);root.position.copy(root.parent.worldToLocal(rw));root.updateMatrixWorld(true);
 const aim=xrAimBone;
 for(let i=0,AS=R.aims;i<AS.length;i++){const A=AS[i];if(A.bone===R.chest)continue;aim(A);if(A.bone.name==='Spine1'){xrBasis(XR_BA.copy(P.Neck.p).sub(P.Spine4.p),XR_BB.copy(P.R_Shoulder.p).sub(P.L_Shoulder.p),q).multiply(R.chestQ);setWorldQ(R.chest,wq.copy(q).multiply(R.c0));}}
 root.updateMatrixWorld(true);xrDrape(R);
}
const XR_DRAPE_GAP=.03;
function xrDrape(R){
 if(!R.drape||!R.drape.length)return;const p=XR_V[0],c=XR_V[1],d=XR_V[2],w=XR_V[3],q=XR_Q[0],pq=XR_Q[1],wq=XR_Q[2];
 for(let iD_=0,DR_=R.drape;iD_<DR_.length;iD_++){const D=DR_[iD_];const b=D.bone,lim=D.J.floor+XR_DRAPE_GAP;D.child.getWorldPosition(c);b.getWorldPosition(p);d.copy(c).sub(p);const len=d.length();if(len<1e-6)continue;let dy;
  // death parity: a long chain (Sova's cloak) standing up off a body lying on the floor (its root's authored offset follows the chest, which can
  // roll) is laid back down on the floor; a root deep under the floor lifts its child at most to 67 deg instead of straight up (a 1 m spike).
  if(c.y<lim){dy=Math.min(lim-p.y,len*.92);if(dy<=d.y)continue;}else if(len>.12&&d.y>len*.45&&p.y-D.J.floor<.45){dy=Math.max(lim-p.y,-len*.98);if(dy>=d.y)continue;}else continue;const hx=d.x,hz=d.z,hl=Math.hypot(hx,hz),h=Math.sqrt(Math.max(0,len*len-dy*dy));
  if(hl>1e-6)w.set(hx/hl*h,dy,hz/hl*h);else w.set(h,dy,0);q.setFromUnitVectors(d.multiplyScalar(1/len),w.multiplyScalar(1/len));
  b.getWorldQuaternion(wq).premultiply(q);b.parent.getWorldQuaternion(pq);b.quaternion.copy(pq.invert().multiply(wq));b.updateMatrixWorld(true);}
}
// dt is the animation step (the caller clamps it to 0.05 s); wall, when given, is the real time since the
// previous corpse tick. Corpses advance on real time so a low-fps client (1-10 fps, where 0.05 s per frame
// left bodies standing upright until the 4 s fade) still sees them collapse. Large steps are split into
// 0.05 s chunks (each substepped at 120 Hz), never frozen, up to the 4 s corpse lifetime (browser: swiftshader at ~0.4 fps, 2.5 s
// between frames, left every corpse upright until the fade under the old 2 s / 1 s limits); a longer gap (a pause or hidden tab) uses the clamped step.
function xrRagdollTick(M,dt,wall){
 if(!M.ragdoll&&M.ragdoll!==null){const pose=[];M.sx.sc.traverse(b=>{if(b.isBone)pose.push([b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]);});M.sx.mx.stopAllAction();for(const [b,p,q,s]of pose){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(s);}let R=null;try{R=xrRagdoll(M);}catch(e){console.warn('ragdoll unavailable',e);}M.ragdoll=R;if(R)R.good=R.list.map(a=>a.p.clone());}
 const R=M.ragdoll;if(!R)return false;
 dt=Number.isFinite(dt)?Math.max(0,Math.min(dt,.05)):0;if(Number.isFinite(wall)&&wall>dt&&wall<=4)dt=wall;if(!dt)return true;R.time+=dt;
 let ok=true;try{for(let left=dt;ok&&left>1e-6;left-=.05)ok=xrSolve(R,Math.min(.05,left));}catch(e){ok=false;}
 if(!ok){R.list.forEach((a,i)=>{a.p.copy(R.good[i]);a.old.copy(R.good[i]);});try{xrPose(R);}catch(e){}return false;}
 for(let i=0,LA=R.list;i<LA.length;i++)R.good[i].copy(LA[i].p);
 try{xrPose(R);}catch(e){return false;}
 let e=0;for(let i=0,LA=R.list;i<LA.length;i++){const a=LA[i];e+=a.p.distanceToSquared(a.old);}R.rest=e<1e-7*R.list.length?R.rest+dt:0;
 return R.time<3.2&&R.rest<.4;
}
// eventperf (user 2026-10-29 "check every event for lag"): the first corpses of a match were built by cold code - xrRagdoll /
// xrSupports (6000 skinned contact samples) / xrSolve / xrPose run in the interpreter until V8 has seen them a dozen times, and
// each agent's sample list (xrSampleList) was made at its first death: 10-25 ms per kill early in a match instead of ~2 ms, so a
// multi-kill or a Spike detonation over several bodies was a 50-200 ms frame. xrWarm runs that same code behind the loading
// screen (xWarmShaders) on the living rigs and throws the result away: xrRagdoll / xrSupports only read the pose (they refresh
// matrixWorld / boneMatrices from the unchanged local transforms, as the next render does), xrSolve moves only the scratch
// particles, and every bone xrPose turns is put back to its exact position / quaternion / scale afterwards. Each rig's
// sample list stays cached (per geometry, as a death would have left it). Contact points and corpses are unchanged.
const XR_WARM={n:12,ms:400,solves:240,sms:120,runs:0,calls:0,last:0};
function xrWarm(){const t0=performance.now();let calls=0;try{const L=(typeof XSOL!=='undefined'?XSOL.mx:[]).filter(M=>M&&M.valorant&&!M.dead&&M.sx&&M.sx.sc&&M.m);if(!L.length)return 0;
 for(let k=0;k<Math.max(XR_WARM.n,L.length);k++){if(k>=L.length&&performance.now()-t0>XR_WARM.ms)break;const M=L[k%L.length];const bones=[];M.sx.sc.traverse(b=>{if(b.isBone)bones.push([b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]);});
  try{const R=xrRagdoll(M);calls++;if(R){xrSolve(R,1/60);xrPose(R);
   // hitch lane (2 Dec 2026): one solve per build left the per-frame solver (xrSolve / xrGround / xrClearance / xrKnees) cold at the
   // first kill (Chrome: it ran unoptimised for the first bodies, ~16 MB of boxed numbers in 4 s); the first warm body (a throwaway
   // ragdoll: only its own particles move, the bones are restored below) is solved XR_WARM.solves more frames, capped at XR_WARM.sms
   if(k===0){const t1=performance.now();for(let s=0;s<XR_WARM.solves&&performance.now()-t1<XR_WARM.sms;s++){xrSolve(R,1/60);if(s%8===7)xrPose(R);}}}}catch(e){}
  for(const [b,p,q,s]of bones){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(s);}M.m.updateMatrixWorld(true);}
 }catch(e){}XR_WARM.runs++;XR_WARM.calls+=calls;XR_WARM.last=performance.now()-t0;return calls;}
if(typeof window!=='undefined'){const warm=window.xWarmShaders;if(typeof warm==='function')window.xWarmShaders=function(){const go=running&&!xPC;const r=warm.apply(this,arguments);if(go){if(typeof xNoRng==='function')xNoRng(xrWarm);else xrWarm();}return r;};}
{const die=xDie;xDie=function(b){const r=die.apply(this,arguments);if(b&&b.xm&&b.xm.dead){b.xm.diedAt=b.xm.diedAt||performance.now();}return r;};}
{const visual=xVis;xVis=function(dt){const now=performance.now();for(let i=XDEAD.length-1;i>=0;i--){const e=XDEAD[i],age=(now-(e.c.diedAt||now))/1000;// corpse lifetime: work/death_runtime.js decides (xdpGone: round modes keep bodies until the round resets); kept bodies hold e.t under the base loop's 3 s ring fade
 if(typeof xdpGone==='function'?xdpGone(e,age):age>4){scene.remove(e.c.m);scene.remove(e.gn);xDisp(e.gn);const j=XSOL.mx.indexOf(e.c);if(j>=0)XSOL.mx.splice(j,1);XDEAD.splice(i,1);}else e.t=typeof xdpGone==='function'?Math.min(2.5,age):Math.max(e.t,age);}return visual(dt);};}
// perf (kill cost): a built corpse re-solves at most 30 times a second (15 beyond 35 m from the camera); the skipped
// real time is passed on, so it falls exactly as fast. At most XR_ACT.max bodies simulate at once: when a fifth body
// drops, the oldest one that has been falling for over a second freezes where it lies (settled bodies already stop).
const XR_ACT=[];XR_ACT.max=4;
{const death=xUbDead;xUbDead=function(M,dt){if(!(M&&M.sx&&M.sx.sc))return death(M,dt);const now=performance.now();
 if(M.ragdoll&&M.ragW!=null){let iv=33;try{const p=M.m.position,c=camera.position,d=Math.hypot(p.x-c.x,p.z-c.z);if(d>35)iv=66;else if(M.ragdoll.time<XR_KICK.live)iv=0;}catch(e){}if(now-M.ragW<iv)return true;} // deathfx: a falling body within 35 m solves every frame for its first XR_KICK.live s (a 30 Hz fall stepped visibly at 60 fps; VALORANT's is smooth), then 30 Hz as before
 while(XR_ACT.length&&now-(XR_ACT[0].ragW||0)>1500)XR_ACT.shift();if(XR_ACT.indexOf(M)<0)XR_ACT.push(M);
 if(XR_ACT.length>XR_ACT.max&&XR_ACT[0]===M&&M.ragdoll&&M.ragdoll.time>1){XR_ACT.shift();return false;}
 const w=M.ragW!=null?(now-M.ragW)/1000:dt;M.ragW=now;const r=xrRagdollTick(M,dt,w);if(!r){const i=XR_ACT.indexOf(M);if(i>=0)XR_ACT.splice(i,1);}return r;};}
// ---- END REPAIR PASS ----
