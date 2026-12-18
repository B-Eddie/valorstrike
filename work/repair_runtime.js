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
 ['L_Hip','R_Hip'],['L_Hip','Spine2'],['R_Hip','Spine2'],['L_Shoulder','R_Shoulder'],['L_Shoulder','Spine2'],['R_Shoulder','Spine2'],['L_Shoulder','Neck'],['R_Shoulder','Neck'],['Neck','HeadEnd'],
 ['PelvisF','Pelvis'],['PelvisF','L_Hip'],['PelvisF','R_Hip'],['PelvisF','Spine2'],['ChestF','Spine4'],['ChestF','L_Shoulder'],['ChestF','R_Shoulder'],['ChestF','Neck'],['ChestF','Spine2'],
 // joint limits as distance ranges (fraction of the rest distance); spine / neck / hip / shoulder ranges are angular now (xrLimits)
 ['L_Shoulder','L_Hand',.32,1],['R_Shoulder','R_Hand',.32,1],['L_Hip','L_Foot',.45,1],['R_Hip','R_Foot',.45,1],['L_Knee','L_Toe',.86,1.08],['R_Knee','R_Toe',.86,1.08],['L_Foot','R_Foot',.25,3],
 // legs (ragdoll legs lane): hip points HipQ_L/R (virtual, rigid to the pelvis block); the hip cone and the abduction range are distance ranges set in xrRagdoll
 ['L_HipQ','L_Hip'],['L_HipQ','R_Hip'],['L_HipQ','Pelvis'],['L_HipQ','PelvisF'],['L_HipQ','Spine2'],['R_HipQ','R_Hip'],['R_HipQ','L_Hip'],['R_HipQ','Pelvis'],['R_HipQ','PelvisF'],['R_HipQ','Spine2'],
 ['L_KneeS','L_Knee'],['L_KneeS','L_Hip'],['L_KneeS','L_Foot',1,1],['R_KneeS','R_Knee'],['R_KneeS','R_Hip'],['R_KneeS','R_Foot',1,1],
 ['L_HipF','L_Hip'],['L_HipF','R_Hip'],['L_HipF','Pelvis'],['L_HipF','PelvisF'],['L_HipF','L_HipQ'],['R_HipF','R_Hip'],['R_HipF','L_Hip'],['R_HipF','Pelvis'],['R_HipF','PelvisF'],['R_HipF','R_HipQ'],['L_Knee','L_HipF',0,1],['R_Knee','R_HipF',0,1],
 ['L_Knee','L_HipQ',1,9],['R_Knee','R_HipQ',1,9],['L_Knee','R_Hip',.1,9],['R_Knee','L_Hip',.1,9]];
const XR_AIM=[['Spine1','Spine4'],['Neck','Head'],['Head','HeadEnd'],['L_Clavicle','L_Shoulder'],['L_Shoulder','L_Elbow'],['L_Elbow','L_Hand'],['R_Clavicle','R_Shoulder'],['R_Shoulder','R_Elbow'],['R_Elbow','R_Hand'],['L_Hip','L_Knee'],['L_Knee','L_Foot'],['L_Foot','L_Toe'],['R_Hip','R_Knee'],['R_Knee','R_Foot'],['R_Foot','R_Toe']];
const XR_RADIUS={Head:.11,HeadEnd:.1,Pelvis:.12,Spine2:.12,Spine4:.12,Neck:.07,L_Hand:.04,R_Hand:.04,L_Toe:.03,R_Toe:.03,L_Foot:.05,R_Foot:.05};
// combat lane: scratch vectors / matrix (was 4 Vector3 + a Matrix4 per call, 2-3 calls per corpse per frame); the same operations in the same
// order, so q is bit-identical. up / right are read before any scratch is written (callers may pass XR_BA / XR_BB).
const XR_B={u:new THREE.Vector3(),r:new THREE.Vector3(),t:new THREE.Vector3(),f:new THREE.Vector3(),m:new THREE.Matrix4()},XR_BA=new THREE.Vector3(),XR_BB=new THREE.Vector3();
function xrBasis(up,right,q){const B=XR_B,u=B.u.copy(up).normalize(),r=B.r.copy(right).sub(B.t.copy(u).multiplyScalar(right.dot(u))).normalize(),f=B.f.crossVectors(r,u);return q.setFromRotationMatrix(B.m.makeBasis(r,u,f));}
// ragdoll lane (2026-12-03, Jeff: "the death looks like they become boneless. fix it so it looks the same as valorant"; work/qa/ragdoll):
// the distance ranges alone left every joint free in direction and twist - the pelvis block (Spine2 5 cm over Pelvis, Pelvis in the hips'
// plane) mirror-flipped and spun the root 180 deg, the chest twisted 180 deg about the spine, the head swung 80-160 deg and the bones' own
// twist piled up frame on frame (test_ragdoll_joints). Two virtual particles (PelvisF / ChestF, 0.1 m in front of the pelvis / chest) make
// both blocks solid with a front (the root and the knee nudge read the pelvis frame from them), and xrLimits keeps the spine (swing cone +
// twist of the shoulders against the hips), the neck (cone about the head's pose at death) and the shoulders inside human ranges on every
// other 120 Hz step (60 Hz, before that step's distance pass; per step it cost ~8 % of the solve) (degrees; absolute in the block's anatomical frame - world up / facing at death - and widened to
// include the pose at death). Elbows / knees reach from straight to elF / knF. The spine / neck / head bones swing from their pose at
// death each frame, and the cloth drape never turns a bone that carries the chest. The legs (hip cone, abduction,
// knee hinge) are distance ranges on virtual points: see XR_LEG.
// The solver runs XR_LIM.it = 9 distance iterations per step (was 10): pays for xrLimits, so a corpse costs what it did (8 let skin sink).
const XR_LIM={spF:[-28,62],spL:28,spT:30,nkF:[-38,40],nkL:32,knF:125,elF:148,shB:55,shX:38,shM:-2,l2:8,stop:.5,cap:.3,it:9};
const XR_KICK={p:1,h:2.1,hs:.6,d0:.6,d1:1.2,dmin:.9,live:1.2}; // deathfx: kick m/s (pelvis, + head share, + headshot head), velocity damping from d0 to d1 s down to dmin per 1/120 s step, full-rate solve for the first live s
function xrRagdoll(M,ground){
 M.m.updateMatrixWorld(true);const sc=M.sx.sc,P={},list=[],root=sc.getObjectByName('Splitter')||sc.getObjectByName('Pelvis');
 for(const n of XR_JOINTS){const b=sc.getObjectByName(n);if(!b)return null;const p=b.getWorldPosition(new THREE.Vector3());P[n]={n,b,p,old:p.clone(),r:XR_RADIUS[n]||.05,floor:-Infinity};list.push(P[n]);}
 {const h=P.Head.p,dir=h.clone().sub(P.Neck.p);if(dir.lengthSq()<1e-8)dir.set(0,1,0);dir.normalize();const p=h.clone().add(dir.multiplyScalar(.2));P.HeadEnd={n:'HeadEnd',b:null,p,old:p.clone(),r:.1,floor:-Infinity,local:P.Head.b.worldToLocal(p.clone())};list.push(P.HeadEnd);}
 {const ry=M.m.getWorldQuaternion(new THREE.Quaternion()),fw=new THREE.Vector3(0,0,1).applyQuaternion(ry);fw.y=0;if(fw.lengthSq()<1e-6)fw.set(0,0,1);fw.normalize();
  for(const [n,c,l,r]of [['PelvisF','Pelvis','L_Hip','R_Hip'],['ChestF','Spine4','L_Shoulder','R_Shoulder']]){const rt=P[r].p.clone().sub(P[l].p).normalize(),f=fw.clone().addScaledVector(rt,-fw.dot(rt)).normalize(),p=P[c].p.clone().addScaledVector(f,.1);P[n]={n,b:null,p,old:p.clone(),r:.02,floor:-Infinity};list.push(P[n]);}
  {const ax=new THREE.Vector3(0,-1,0).multiplyScalar(Math.cos(XR_LEG.hc*Math.PI/180)).addScaledVector(fw,Math.sin(XR_LEG.hc*Math.PI/180));for(const s of ['L_','R_']){const p=P[s+'Hip'].p.clone().addScaledVector(ax,-XR_LEG.q);P[s+'HipQ']={n:s+'HipQ',b:null,p,old:p.clone(),r:.02,floor:-Infinity,nf:1};list.push(P[s+'HipQ']);if(XR_LEG.fe){const pf=P[s+'Hip'].p.clone().addScaledVector(fw,XR_LEG.q);P[s+'HipF']={n:s+'HipF',b:null,p:pf,old:pf.clone(),r:.02,floor:-Infinity,nf:1};list.push(P[s+'HipF']);}}}
  {const rt=P.R_Hip.p.clone().sub(P.L_Hip.p);for(const s of ['L_','R_']){const sg=s==='L_'?-1:1,t=P[s+'Knee'].p.clone().sub(P[s+'Hip'].p).normalize(),a=rt.clone().addScaledVector(t,-rt.dot(t)).normalize().multiplyScalar(sg),p=P[s+'Knee'].p.clone().addScaledVector(a,XR_LEG.kd);P[s+'KneeS']={n:s+'KneeS',b:null,p,old:p.clone(),r:.02,floor:-Infinity,nf:1};list.push(P[s+'KneeS']);}}}
 const links=[];for(const [a,b,lo=1,hi=1]of XR_LINKS){const A=P[a],B=P[b];if(!A||!B)continue;const rest=A.p.distanceTo(B.p);if(rest<1e-4)continue;links.push({A,B,lo:rest*lo,hi:rest*hi});}
 // elbows / knees: reach from straight (2 deg) to XR_LIM.elF / knF of flexion, from the bone lengths (was 32-45 %..100 % of the death pose's reach: a bent run pose could never straighten, and arms folded past 160 deg)
 for(const L of links)for(const [a,m,b,fl]of [['L_Shoulder','L_Elbow','L_Hand',XR_LIM.elF],['R_Shoulder','R_Elbow','R_Hand',XR_LIM.elF],['L_Hip','L_Knee','L_Foot',XR_LIM.knF],['R_Hip','R_Knee','R_Foot',XR_LIM.knF]])if(L.A===P[a]&&L.B===P[b]){const u=P[a].p.distanceTo(P[m].p),v=P[m].p.distanceTo(P[b].p),d=f=>Math.sqrt(u*u+v*v+2*u*v*Math.cos(f*Math.PI/180));L.lo=d(fl);L.hi=d(2);}
 // hip cone (XR_LEG.hc +- XR_LEG.hr about down-forward) and abduction range (XR_LEG.ha) as Knee-HipQ / Knee-other-hip distance ranges
 let legR=null;
 for(const L of links)for(const s of ['L_','R_']){const o=s==='L_'?'R_':'L_',H=P[s+'Hip'].p,K=P[s+'Knee'];if(L.A!==K)continue;const lt=K.p.distanceTo(H),D=Math.PI/180;
  if(L.B===P[s+'HipQ']){const q=XR_LEG.q,ax=H.clone().sub(L.B.p).normalize(),a0=Math.acos(Math.max(-1,Math.min(1,K.p.clone().sub(H).normalize().dot(ax)))),hT=XR_LEG.hr*D,h0=Math.max(hT,a0+3*D);L.cone={q2:q*q+lt*lt,c:2*q*lt,h0,hT};L.lo=Math.sqrt(L.cone.q2+L.cone.c*Math.cos(h0));L.hi=q+lt;(legR||(legR=[])).push(L);}
  else if(L.B===P[s+'HipF']){const q=XR_LEG.q;L.lo=0;L.hi=Math.sqrt(q*q+lt*lt+2*q*lt*Math.sin(-XR_LEG.fe*D));}
  else if(L.B===P[o+'Hip']){const w=H.distanceTo(P[o+'Hip'].p);L.lo=Math.sqrt(w*w+lt*lt+2*w*lt*Math.sin(XR_LEG.ha[0]*D));L.hi=Math.sqrt(w*w+lt*lt+2*w*lt*Math.sin(XR_LEG.ha[1]*D));}}
 for(const L of links)for(const s of ['L_','R_']){if(L.A!==P[s+'KneeS']||L.B!==P[s+'Foot'])continue;const d=XR_LEG.kd,sl=P[s+'Knee'].p.distanceTo(P[s+'Foot'].p),c=XR_LEG.ks*sl;L.lo=Math.sqrt(Math.max(0,sl*sl+d*d-2*d*c));L.hi=Math.sqrt(sl*sl+d*d+2*d*c);}
 const aims=[];for(const [bn,tn]of XR_AIM){const bone=sc.getObjectByName(bn),T=P[tn];if(!bone||!T)continue;bone.updateWorldMatrix(true,false);const off=T.b?bone.worldToLocal(T.b.getWorldPosition(new THREE.Vector3())):bone.worldToLocal(T.p.clone());aims.push({bone,T,off,q0:/^(Spine1|Neck|Head)$/.test(bn)?bone.quaternion.clone():null});}
 const q0=root.getWorldQuaternion(new THREE.Quaternion()),hipQ=xrBasis(xrUpOf(P,'Pelvis','PelvisF','L_Hip','R_Hip',new THREE.Vector3()),P.R_Hip.p.clone().sub(P.L_Hip.p),new THREE.Quaternion()).invert();
 const chest=sc.getObjectByName('Spine4'),c0=chest.getWorldQuaternion(new THREE.Quaternion()),chestQ=xrBasis(xrUpOf(P,'Spine4','ChestF','L_Shoulder','R_Shoulder',new THREE.Vector3()),P.R_Shoulder.p.clone().sub(P.L_Shoulder.p),new THREE.Quaternion()).invert();
 // Fall away from the facing direction (or along the killing shot when known), capped so a bad hit vector cannot launch the body.
 const ry=M.m.getWorldQuaternion(new THREE.Quaternion()),fwd=new THREE.Vector3(0,0,1).applyQuaternion(ry);fwd.y=0;if(fwd.lengthSq()<1e-6)fwd.set(0,0,1);fwd.normalize();
 const push=(M.ragHit&&Number.isFinite(M.ragHit.x)&&Number.isFinite(M.ragHit.z))?new THREE.Vector3(M.ragHit.x,0,M.ragHit.z):fwd.clone().negate();if(push.lengthSq()<1e-6)push.copy(fwd).negate();push.normalize();
 // deathfx (2026-12-02, Jeff: "the ragdoll ... looks different than valorant"; clips qa/deathfx/PROGRESS.md M5): VALORANT's body is knocked
 // over by the killing shot - tilted ~45 deg by 0.2 s, on the floor by ~0.4 s, still by ~0.7 s, head ~1 m along the shot - where ours toppled
 // slowly (0.35 m/s pelvis / 1.85 m/s head: down at 0.5-0.7 s, 0.3-0.6 m) and crept for 2-3 s. Kick XR_KICK.p m/s at the pelvis rising to
 // XR_KICK.p+XR_KICK.h at the head (a headshot adds XR_KICK.hs at the head, the head snaps back). Faster kicks sink the landing into the floor (test_ragdoll / test_death_parity C floor checks): this is the strongest that lands clean.
 // ragdoll lane: 1 m/s at the pelvis / +2.1 m/s at the head (was .45 / 1.75) - the stiffened body pivots as one piece instead of folding at the
 // waist, so the weaker kick left the head only 0.1-0.3 m along the shot (test_death_parity C); this lands the head 0.3-1.2 m along it, every floor check clean.
 const base=P.Pelvis.p.y,top=Math.max(.5,P.Head.p.y-base),hs=M.ragHs?XR_KICK.hs:0;for(const a of list){const k=Math.max(0,Math.min(1,(a.p.y-base)/top));a.old.addScaledVector(push,-(XR_KICK.p+XR_KICK.h*k+hs*k*k*k)*(M.ragEx?2.4:1)/120);}

 // Unsimulated chains below the root (fingers, hair, skirts, straps) keep their authored offsets, so a
 // body lying flat pushes them through the floor. Each (bone -> child) pair whose child dips under the
 // floor of its nearest simulated ancestor is swung up about the bone (xrDrape). Hands own their fingers.
 const drape=[],sim=new Set(list.map(a=>a.b).filter(Boolean)),aimed=new Set(aims.map(A=>A.bone));
 root.traverse(b=>{if(!b.isBone||b===root||sim.has(b)||aimed.has(b)||!b.parent||!b.parent.isBone)return;const par=b.parent;if(par!==P.L_Hand.b&&par!==P.R_Hand.b&&(sim.has(par)||aimed.has(par)||par===root))return;let a=par;while(a&&!sim.has(a))a=a.parent;const J=a&&list.find(j=>j.b===a);if(!J||b.position.lengthSq()<1e-8)return;if(xrHasSim(par,sim,aimed))return;drape.push({bone:par,child:b,J});}); // ragdoll lane: never swing a bone that carries simulated joints (Spine3 under the chest: a cloth flap swung it after the chest was posed, the chest / arms / head popped up to 84 deg for a frame and the spine twist crept frame on frame)
 const R={P,list,links,aims,drape,root,q0,hipQ,chest,c0,chestQ,ground,time:0,frame:0,refY:base,rest:0,fwd,lim:null,legR};xrLimitsInit(R);try{xrSupports(R,sc,sim);}catch(e){for(const a of list){a.sup=null;delete a.supD;}}xrGround(R,true);return R;
}
function xrHasSim(b,sim,aimed){let f=false;b.traverse(c=>{if(c!==b&&(sim.has(c)||aimed.has(c)))f=true;});return f;}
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
function xrClearance(R){const v=XR_V[6]||(XR_V[6]=new THREE.Vector3()),jp=XR_V[7]||(XR_V[7]=new THREE.Vector3());for(let iA_=0,LA_=R.list;iA_<LA_.length;iA_++){const a=LA_[iA_];if(!a.sup){a.rd=a.r;continue;}jp.setFromMatrixPosition(a.b.matrixWorld);let lo=jp.y;for(let iS_=0,SS_=a.sup;iS_<SS_.length;iS_++){const s=SS_[iS_];if(!s)continue;v.copy(s).applyMatrix4(a.b.matrixWorld);if(v.y<lo)lo=v.y;}const c=jp.y-lo;a.rd=Number.isFinite(c)?Math.min(XR_MAXCLEAR,Math.max(a.r,c)):a.r;}}
function xrGround(R,force){const g=R.ground||(typeof groundAt==='function'?groundAt:null);for(let iA_=0,LA_=R.list;iA_<LA_.length;iA_++){const a=LA_[iA_];if(a.nf||!force&&(R.frame+a.n.length)%4)continue;let f=R.refY-.9;if(g)try{const v=g(a.p.x,a.p.z,.08,R.refY+.15);if(Number.isFinite(v))f=v;}catch(e){}a.floor=Math.max(f,R.refY-3);}}
const XR_MS2=.35*.35*.999; // corpse speedup: Math.hypot only for a step near the .35 m cap (exact same result: below this it can never exceed it)
function xrSolve(R,dt){
 const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps,g=9.81*h*h,maxStep=.35;R.frame++;xrGround(R,false);xrClearance(R);
 for(let s=0;s<steps;s++){
  if(R.legR)xrLegRamp(R);
  const dmp=R.time<XR_KICK.d0?.99:R.time<XR_KICK.d1?.99-(.99-XR_KICK.dmin)*(R.time-XR_KICK.d0)/(XR_KICK.d1-XR_KICK.d0):XR_KICK.dmin; // deathfx: the body comes to rest like VALORANT's (~0.7 s) instead of creeping for 2-3 s
  const fl=R.P.Pelvis.floor+XR_LEG.gf; // virtual leg points (nf, floorless) feel no gravity below the floor: it dragged a body lying down sideways (sova slid 9 cm 2.4-3.2 s)
  for(let iA_=0,LA_=R.list;iA_<LA_.length;iA_++){const a=LA_[iA_];let vx=(a.p.x-a.old.x)*dmp,vy=(a.p.y-a.old.y)*dmp,vz=(a.p.z-a.old.z)*dmp;if(vx*vx+vy*vy+vz*vz>XR_MS2){const m=Math.hypot(vx,vy,vz);if(m>maxStep){const k=maxStep/m;vx*=k;vy*=k;vz*=k;}}a.old.copy(a.p);a.p.x+=vx;a.p.y+=vy-(a.nf&&a.p.y<fl?0:g);a.p.z+=vz;}
  for(let it=0;it<XR_LIM.it;it++){
   if(it===0){xrLimits(R);xrThighTwist(R);}else if(it===XR_LIM.l2)xrLimits(R); // ragdoll lane: joint ranges before the distance pass (was xrKnees after it, a 4 mm 'bend forward' nudge, off after 1.2 s)
   for(let iL_=0,LL_=R.links;iL_<LL_.length;iL_++){const L=LL_[iL_];const A=L.A,B=L.B,dx=B.p.x-A.p.x,dy=B.p.y-A.p.y,dz=B.p.z-A.p.z,len=Math.sqrt(dx*dx+dy*dy+dz*dz);if(len<1e-7)continue;const t=len<L.lo?L.lo:len>L.hi?L.hi:len;if(t===len)continue;const k=(len-t)/len*.5;A.p.x+=dx*k;A.p.y+=dy*k;A.p.z+=dz*k;B.p.x-=dx*k;B.p.y-=dy*k;B.p.z-=dz*k;}
   if(XR_LEG.kn&&R.time<XR_KICK.d1)xrKnees(R);
   for(let iA_=0,LA_=R.list;iA_<LA_.length;iA_++){const a=LA_[iA_];const lim=a.floor+(a.rd||a.r);if(a.p.y<lim){a.p.y=lim;if(a.old.y<lim)a.old.y=lim+(a.old.y-lim)*.2;a.old.x+=(a.p.x-a.old.x)*.35;a.old.z+=(a.p.z-a.old.z)*.35;}}
  }
 }
 for(let iA_=0,LA_=R.list;iA_<LA_.length;iA_++){const a=LA_[iA_];if(!Number.isFinite(a.p.x)||!Number.isFinite(a.p.y)||!Number.isFinite(a.p.z))return false;}
 return true;
}
// ragdoll legs lane (2026-12-03 .. 12-04, step 10): hip range + knee hinge as distance ranges the solver handles in its own passes (base: the
// thigh windmilled over the pelvis, |hip flex| 180, knees bent 86-90 deg sideways). Four virtual points: HipQ_L/R (XR_LEG.q below / in front of
// each hip, rigid to the pelvis block) - the Knee-HipQ range is the hip cone (XR_LEG.hc +- XR_LEG.hr about down-forward), ramped from the death
// pose over XR_LEG.rt s; Knee-other-hip ranges are the abduction range XR_LEG.ha; KneeS_L/R (XR_LEG.kd out along the thigh's lateral axis,
// rigid to hip + knee, re-seated on the pelvis-derived thigh frame once per step, XR_LEG.tk) - the KneeS-Foot range is the hinge (the shin
// may lean XR_LEG.ks sideways). Replaces the knee-knee minimum link and the xrKnees 'bend forward' nudge (XR_LEG.kn 0: the nudge moved the
// knee only, fought the hinge and threw a leg / arm up at 18-25 m/s on some landings). A second xrLimits pass (XR_LIM.l2) holds the shoulders
// and spine against the stiffer legs; hr 72 (66 left a kneeling body propped up on its shin for 2.1-2.5 s), shoulder limits 2 deg inside the
// death pose (XR_LIM.shM -2: the stop engages before the arm reaches the measured range). The virtual points (nf) have no floor and
// feel no gravity below it (XR_LEG.gf), ks .25 / kd .82 (step 11). Tuned and gated on 35 deaths x 3 kicks (test_ragdoll_joints
// aggregates) plus kicks 2.068/2.09/2.11/2.132, test_death_parity C and test_ragdoll (settled skin, low fps).
const XR_LEG={gf:0,ha:[-25,50],ks:.25,hc:50,hr:72,q:.2,kd:.82,tk:1,rt:.08,kn:0},XH={r:new THREE.Vector3(),t:new THREE.Vector3(),a:new THREE.Vector3(),f:new THREE.Vector3(),s:new THREE.Vector3(),pr:new THREE.Vector3(),pu:new THREE.Vector3(),pf:new THREE.Vector3(),ar:new THREE.Vector3(),au:new THREE.Vector3(),af:new THREE.Vector3()};
// the hip cone starts wide enough for the death pose (a run pose sits past it: a hard start snapped the pelvis forward and over-extended the hip) and tightens to XR_LEG.hr over XR_LEG.rt s
function xrLegRamp(R){const k=Math.min(1,R.time/XR_LEG.rt);for(const L of R.legR){const C=L.cone;L.lo=Math.sqrt(C.q2+C.c*Math.cos(C.h0+(C.hT-C.h0)*k));}if(k>=1)R.legR=null;}
function xrThighTwist(R){const P=R.P,k=XR_LEG.tk;if(!k||!P.L_KneeS)return;const r=XH.r.copy(P.R_Hip.p).sub(P.L_Hip.p),t=XH.t,a=XH.a;
 for(let i=0;i<2;i++){const sd=i?'R_':'L_',sg=i?1:-1,H=P[sd+'Hip'].p,K=P[sd+'Knee'].p,S=P[sd+'KneeS'];t.copy(K).sub(H);const lt=t.length();if(lt<1e-5)continue;t.multiplyScalar(1/lt);a.copy(r).addScaledVector(t,-r.dot(t));const la=a.length();if(la<1e-5)continue;a.multiplyScalar(sg*XR_LEG.kd/la).add(K);
  const dx=(a.x-S.p.x)*k,dy=(a.y-S.p.y)*k,dz=(a.z-S.p.z)*k;S.p.x+=dx;S.p.y+=dy;S.p.z+=dz;S.old.x+=dx;S.old.y+=dy;S.old.z+=dz;}}
// Knees bend forward only: when a shin folds the wrong way about the pelvis axis, nudge the knee
// (only the knee, by a bounded amount) toward the front of its hip-foot line.
function xrKnees(R){const P=R.P,up=P.PelvisF?xrUpOf(P,'Pelvis','PelvisF','L_Hip','R_Hip',XR_V[0]):XR_V[0].copy(P.Spine2.p).sub(P.Pelvis.p),right=XR_V[1].copy(P.R_Hip.p).sub(P.L_Hip.p),fwd=XR_V[2].crossVectors(up,right);if(fwd.lengthSq()<1e-10||right.lengthSq()<1e-10)return;fwd.normalize();right.normalize();const t=XR_V[3],n=XR_V[4],ax=XR_V[5];for(const s of ['L_','R_']){const hip=P[s+'Hip'].p,K=P[s+'Knee'],knee=K.p,foot=P[s+'Foot'].p;t.copy(knee).sub(hip);n.copy(foot).sub(knee);if(t.cross(n).dot(right)<=0)continue;ax.copy(foot).sub(hip);const l=ax.length();if(l<1e-5)continue;ax.multiplyScalar(1/l);t.copy(fwd).addScaledVector(ax,-fwd.dot(ax));if(t.lengthSq()<1e-8)continue;t.normalize();knee.addScaledVector(t,.004);K.old.addScaledVector(t,.004);}}
const XR_V=[0,1,2,3,4,5].map(()=>new THREE.Vector3()),XR_Q=[new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()];
// ragdoll lane: joint ranges (XR_LIM). A block's frame: right = R - L, front = F - C (made square to right), up = right x front.
function xrUpOf(P,c,f,l,r,out){const R=P[r].p,L=P[l].p,C=P[c].p,F=P[f].p,rx=R.x-L.x,ry=R.y-L.y,rz=R.z-L.z,fx=F.x-C.x,fy=F.y-C.y,fz=F.z-C.z;return out.set(ry*fz-rz*fy,rz*fx-rx*fz,rx*fy-ry*fx).normalize();}
const XL={pr:new THREE.Vector3(),pu:new THREE.Vector3(),pf:new THREE.Vector3(),cr:new THREE.Vector3(),cu:new THREE.Vector3(),cf:new THREE.Vector3(),a:new THREE.Vector3(),b:new THREE.Vector3(),c:new THREE.Vector3(),v:new THREE.Vector3(),o:new THREE.Vector3(),q:new THREE.Quaternion(),qi:new THREE.Quaternion(),q0:new THREE.Quaternion(),s2:new THREE.Vector3(),ax:new THREE.Vector3(),ar:new THREE.Vector3(),au:new THREE.Vector3(),af:new THREE.Vector3(),br:new THREE.Vector3(),bu:new THREE.Vector3(),bf:new THREE.Vector3(),D:Math.PI/180};
function xrFrame(P,c,f,l,r,R_,U,F_){const L=P[l].p;R_.copy(P[r].p).sub(L).normalize();F_.copy(P[f].p).sub(P[c].p);F_.addScaledVector(R_,-F_.dot(R_)).normalize();U.crossVectors(R_,F_);}
function xrRot(a,piv,q){const v=XL.v.copy(a.p).sub(piv).applyQuaternion(q);a.p.copy(piv).add(v);}
// anatomical frame of a block: its frame turned by the fixed offset that makes it world up / the agent's facing at death (the shoulders'
// roll of a run pose is not the chest's up); M = 9 numbers, the anatomical axes in the block frame
function xrAnat(M,r,u,f,R_,U,F_){R_.set(0,0,0).addScaledVector(r,M[0]).addScaledVector(u,M[1]).addScaledVector(f,M[2]);U.set(0,0,0).addScaledVector(r,M[3]).addScaledVector(u,M[4]).addScaledVector(f,M[5]);F_.crossVectors(R_,U).negate();}
function xrAnatOf(r,u,f,fw){const U=XL.a.set(0,1,0),F=XL.b.copy(fw),R_=new THREE.Vector3().crossVectors(F,U);return [R_.dot(r),R_.dot(u),R_.dot(f),U.dot(r),U.dot(u),U.dot(f)];}
const XR_PB=['Pelvis','L_Hip','R_Hip','PelvisF'],XR_CB=['Spine4','Neck','L_Shoulder','R_Shoulder','ChestF'];
// spine twist: shoulders vs hips about the spine (Pelvis -> Neck), signed; the axis is left in XL.ax
function xrTwistP(P){const ax=XL.ax.copy(P.Neck.p).sub(P.Pelvis.p).normalize(),a=XL.a.copy(P.R_Hip.p).sub(P.L_Hip.p),b=XL.b.copy(P.R_Shoulder.p).sub(P.L_Shoulder.p);a.addScaledVector(ax,-a.dot(ax));b.addScaledVector(ax,-b.dot(ax));const c=XL.o.crossVectors(a,b).dot(ax);return Math.atan2(c,a.dot(b));}
function xrLimitsInit(R){const P=R.P,D=XL.D,K=XR_LIM,cl=x=>Math.max(-1,Math.min(1,x));if(!P.PelvisF||!P.ChestF)return;
 xrFrame(P,'Pelvis','PelvisF','L_Hip','R_Hip',XL.pr,XL.pu,XL.pf);xrFrame(P,'Spine4','ChestF','L_Shoulder','R_Shoulder',XL.cr,XL.cu,XL.cf);
 const t0=xrTwistP(P),m={sp:[K.spF[1]*D,-K.spF[0]*D,K.spL*D,K.spL*D],spT:[Math.min(-K.spT*D,t0-3*D),Math.max(K.spT*D,t0+3*D)],pa:xrAnatOf(XL.pr,XL.pu,XL.pf,R.fwd),ca:xrAnatOf(XL.cr,XL.cu,XL.cf,R.fwd)};xrAnat(m.ca,XL.cr,XL.cu,XL.cf,XL.br,XL.bu,XL.bf); // spine swing: 0 at death in the anatomical frames
 // neck: about the head direction at death (in the chest frame)
 const d=XL.c.copy(P.HeadEnd.p).sub(P.Neck.p).normalize();m.nk0=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(d.dot(XL.cr),d.dot(XL.cu),d.dot(XL.cf)),new THREE.Vector3(0,1,0));m.nk0i=m.nk0.clone().invert();m.nk=[K.nkF[1]*D,-K.nkF[0]*D,K.nkL*D,K.nkL*D];
 for(const s of ['L_','R_']){const sg=s==='L_'?-1:1;
  const a=XL.c.copy(P[s+'Elbow'].p).sub(P[s+'Shoulder'].p).normalize();m[s+'sB']=Math.sin(Math.min(89*D,Math.max(K.shB*D,Math.asin(cl(-a.dot(XL.bf)))+K.shM*D)));m[s+'sX']=Math.sin(Math.min(89*D,Math.max(K.shX*D,Math.asin(cl(-a.dot(XL.br)*sg))+K.shM*D)));}
 R.lim=m;}
// swing cone about local y (x = right / outward, z = front): elliptical limits Lf / Lb (toward +z / -z) and Lr / Ll (+x / -x), radians;
// the direction is turned back toward the cone along its own azimuth by at most XR_LIM.cap per call (a big jump would kick the body). false when inside.
function xrCone(x,y,z,L,out){const h=Math.sqrt(x*x+z*z);if(h<1e-7)return false;const phi=Math.atan2(h,y),cx=x/h,cz=z/h,a=cx/(cx>=0?L[2]:L[3]),b=cz/(cz>=0?L[0]:L[1]),r=1/Math.sqrt(a*a+b*b);if(phi<=r)return false;const pn=Math.max(r,phi-XR_LIM.cap),sn=Math.sin(pn);out.set(cx*sn,Math.cos(pn),cz*sn);return true;}
// limits widened (in the quadrant it sits in) so the pose at death is inside
function xrConeFit(x,y,z,L){const h=Math.sqrt(x*x+z*z);if(h<1e-7)return L;const phi=Math.atan2(h,y)+3*XL.D,cx=x/h,cz=z/h,i=cz>=0?0:1,j=cx>=0?2:3,a=cx/L[j],b=cz/L[i],r=1/Math.sqrt(a*a+b*b);if(phi<=r)return L;const k=Math.min(phi,3)/r;L[i]=Math.min(3,L[i]*k);L[j]=Math.min(3,L[j]*k);return L;}
function xrLimits(R){const m=R.lim;if(!m)return;let x0=0,y0=0,z0=0;const LS=R.list,nl=LS.length,S=m.snap||(m.snap=new Float64Array(nl*3));for(let i=0;i<nl;i++){const p=LS[i].p;x0+=p.x;y0+=p.y;z0+=p.z;S[i*3]=p.x;S[i*3+1]=p.y;S[i*3+2]=p.z;}xrLimits1(R,m);
 // the corrections turn a limb about its parent only: take their net shift back off every particle so a limit never pushes the body along (it flew / slid without this)
 let x1=0,y1=0,z1=0;for(let i=0;i<nl;i++){const p=LS[i].p;x1+=p.x;y1+=p.y;z1+=p.z;}const dx=(x1-x0)/nl,dy=(y1-y0)/nl,dz=(z1-z0)/nl;if(dx||dy||dz)for(let i=0;i<nl;i++){const p=LS[i].p;p.x-=dx;p.y-=dy;p.z-=dz;}
 // a joint stop takes XR_LIM.stop of the motion into it (inelastic, with a little angular damping); the rest of the correction moves old with p so a limit adds no energy
 const k=1-XR_LIM.stop;for(let i=0;i<nl;i++){const a=LS[i],p=a.p,ex=p.x-S[i*3],ey=p.y-S[i*3+1],ez=p.z-S[i*3+2];if(ex||ey||ez){a.old.x+=ex*k;a.old.y+=ey*k;a.old.z+=ez*k;}}}
// corpse speedup: the frame / block-turn helpers of xrLimits1 made once (were 3 closures per call, 4 calls per corpse per frame); same operations
function xrPF(P,m){const X=XL;xrFrame(P,'Pelvis','PelvisF','L_Hip','R_Hip',X.pr,X.pu,X.pf);xrAnat(m.pa,X.pr,X.pu,X.pf,X.ar,X.au,X.af);}
function xrCF(P,m){const X=XL;xrFrame(P,'Spine4','ChestF','L_Shoulder','R_Shoulder',X.cr,X.cu,X.cf);xrAnat(m.ca,X.cr,X.cu,X.cf,X.br,X.bu,X.bf);}
function xrRotB(P,names,pv,qq){const o=XL.o;for(let i=0;i<names.length;i++){const a=P[names[i]];const w=o.copy(a.p).sub(pv).applyQuaternion(qq);a.p.copy(pv).add(w);}}
function xrLimits1(R,m){const P=R.P,D=XL.D,K=XR_LIM,pr=XL.pr,pu=XL.pu,pf=XL.pf,cr=XL.cr,cu=XL.cu,cf=XL.cf,v=XL.c,o=XL.o,q=XL.q,qi=XL.qi,piv=XL.v;
 const ar=XL.ar,au=XL.au,af=XL.af,br=XL.br,bu=XL.bu,bf=XL.bf,PF=xrPF,CF=xrCF;PF(P,m);CF(P,m);
 const S2=XL.s2.copy(P.Spine2.p);
 // spine: chest up in the pelvis frame, then twist; half the correction to each block, about Spine2
 if(xrCone(bu.dot(ar),bu.dot(au),bu.dot(af),m.sp,v)){const t=XL.a.set(0,0,0).addScaledVector(ar,v.x).addScaledVector(au,v.y).addScaledVector(af,v.z);q.setFromUnitVectors(bu,t);q.slerp(qi.identity(),.5);xrRotB(P,XR_CB,S2,q);xrRotB(P,XR_PB,S2,q.invert());PF(P,m);CF(P,m);}
 {const tw=xrTwistP(P);let e=tw>m.spT[1]?tw-m.spT[1]:tw<m.spT[0]?tw-m.spT[0]:0;e=Math.max(-XR_LIM.cap,Math.min(XR_LIM.cap,e));if(e){const ax=XL.ax;q.setFromAxisAngle(ax,-e/2);xrRotB(P,XR_CB,S2,q);q.setFromAxisAngle(ax,e/2);xrRotB(P,XR_PB,S2,q);PF(P,m);CF(P,m);}}
 // neck: head direction in the chest frame; the head turns about the neck
 {const d=XL.a.copy(P.HeadEnd.p).sub(P.Neck.p).normalize(),l=o.set(d.dot(cr),d.dot(cu),d.dot(cf)).applyQuaternion(m.nk0);if(xrCone(l.x,l.y,l.z,m.nk,v)){v.applyQuaternion(m.nk0i);const t=o.set(0,0,0).addScaledVector(cr,v.x).addScaledVector(cu,v.y).addScaledVector(cf,v.z);q.setFromUnitVectors(d,t);piv.copy(P.Neck.p);for(const n of ['Head','HeadEnd']){const a=P[n];const w=XL.a.copy(a.p).sub(piv).applyQuaternion(q);a.p.copy(piv).add(w);}}}
 // shoulders: the upper arm not far behind the chest or across it
 for(let si=0;si<2;si++){const s=si?'R_':'L_',sg=si?1:-1,Sh=P[s+'Shoulder'],El=P[s+'Elbow'],Hd=P[s+'Hand'],a=XL.a.copy(El.p).sub(Sh.p).normalize();let b=-a.dot(bf),x=-a.dot(br)*sg;const B=m[s+'sB'],X=m[s+'sX'];if(b<=B&&x<=X)continue;
  v.copy(a);if(b>B){v.addScaledVector(bf,b-B);}if(-v.dot(br)*sg>X){v.addScaledVector(br,(-v.dot(br)*sg-X)*sg);}v.normalize();q.setFromUnitVectors(a,v);piv.copy(Sh.p);for(const e of [El,Hd]){const w=o.copy(e.p).sub(piv).applyQuaternion(q);e.p.copy(piv).add(w);}}
}

function xrSetWorldQ(b,w,root){const pq=XR_Q[1],sc=XR_V[8]||(XR_V[8]=new THREE.Vector3());if(root)xrFresh(b.parent,root);b.parent.matrixWorld.decompose(sc,pq,sc);b.quaternion.copy(pq.invert().multiply(w));b.updateWorldMatrix(false,false);}
// corpse speedup: matrixWorld of b and its ancestors below root (current), recomputed from their local transforms top-down - the same operations
// three's updateWorldMatrix(true,false) does, without walking above root; one full root.updateMatrixWorld(true) at the end of xrPose replaces
// the subtree update after every swung bone (each limb's fingers were recomputed 3-4 times a tick)
const XR_CH=[];function xrFresh(b,root){let n=0;for(let x=b;x&&x!==root;x=x.parent)XR_CH[n++]=x;for(let i=n-1;i>=0;i--){const x=XR_CH[i];x.updateMatrix();x.matrixWorld.multiplyMatrices(x.parent.matrixWorld,x.matrix);}}
// ragdoll legs lane (2026-12-04): xrFresh leaves b and its parent chain fresh, so the world position / quaternions are read straight from
// matrixWorld (getWorldPosition / getWorldQuaternion / xrSetWorldQ walked the chain to the scene 4 more times); same values
function xrAimBone(A,root){const v0=XR_V[0],v1=XR_V[1],v2=XR_V[2],q=XR_Q[0],wq=XR_Q[2],pq=XR_Q[1],sc=XR_V[3];const b=A.bone;xrFresh(b,root);const bp=v0.setFromMatrixPosition(b.matrixWorld),cur=v1.copy(A.off).applyMatrix4(b.matrixWorld).sub(bp),want=v2.copy(A.T.p).sub(bp);if(cur.lengthSq()<1e-10||want.lengthSq()<1e-10)return;q.setFromUnitVectors(cur.normalize(),want.normalize());b.matrixWorld.decompose(sc,wq,sc);wq.premultiply(q);b.parent.matrixWorld.decompose(sc,pq,sc);b.quaternion.copy(pq.invert().multiply(wq));b.updateWorldMatrix(false,false);}
function xrPose(R){
 // hitch lane (2 Dec 2026): scratch read by index and the two helpers made once (array destructuring and two closures per ragdoll per
 // frame); same objects, same operations
 const P=R.P,root=R.root,v0=XR_V[0],v1=XR_V[1],v2=XR_V[2],q=XR_Q[0],wq=XR_Q[2],setWorldQ=xrSetWorldQ;
 // Root: orientation from the hip frame, position so the pelvis joint lands on its particle.
 xrBasis(P.PelvisF?xrUpOf(P,'Pelvis','PelvisF','L_Hip','R_Hip',XR_BA):XR_BA.copy(P.Spine2.p).sub(P.Pelvis.p),XR_BB.copy(P.R_Hip.p).sub(P.L_Hip.p),q).multiply(R.hipQ);root.parent.updateWorldMatrix(true,false);setWorldQ(root,wq.copy(q).multiply(R.q0));xrFresh(P.Pelvis.b,root);
 const pel=v0.setFromMatrixPosition(P.Pelvis.b.matrixWorld),delta=v1.copy(P.Pelvis.p).sub(pel),rw=root.getWorldPosition(v2).add(delta);root.position.copy(root.parent.worldToLocal(rw));root.updateWorldMatrix(false,false);
 const aim=xrAimBone;
 for(let i=0,AS=R.aims;i<AS.length;i++){const A=AS[i];if(A.bone===R.chest)continue;if(A.q0)A.bone.quaternion.copy(A.q0);aim(A,root); /* ragdoll lane: the spine / neck / head swing from their pose at death each frame (frame-on-frame swings let their twist pile up: heads spun 90-180 deg about the neck); limbs keep the frame-on-frame swing (they leave the death direction by up to 180 deg, where a swing from it is ill-defined and flipped the skin's contact volume) */if(A.bone.name==='Spine1'){xrBasis(P.ChestF?xrUpOf(P,'Spine4','ChestF','L_Shoulder','R_Shoulder',XR_BA):XR_BA.copy(P.Neck.p).sub(P.Spine4.p),XR_BB.copy(P.R_Shoulder.p).sub(P.L_Shoulder.p),q).multiply(R.chestQ);setWorldQ(R.chest,wq.copy(q).multiply(R.c0),root);}}
 root.updateMatrixWorld(true);xrDrape(R);
}
const XR_DRAPE_GAP=.05; // cloak chains rest 5 cm (was 3) above the floor: a body lying on its side rolls the sheet and its edge sank 6-8 cm (test_ragdoll sova)
function xrDrape(R){
 if(!R.drape||!R.drape.length)return;const p=XR_V[0],c=XR_V[1],d=XR_V[2],w=XR_V[3],q=XR_Q[0],pq=XR_Q[1],wq=XR_Q[2];
 for(let iD_=0,DR_=R.drape;iD_<DR_.length;iD_++){const D=DR_[iD_];const b=D.bone,lim=D.J.floor+XR_DRAPE_GAP;c.setFromMatrixPosition(D.child.matrixWorld);p.setFromMatrixPosition(b.matrixWorld); /* xrPose's root.updateMatrixWorld(true) (and each swung bone's updateMatrixWorld(true)) left every matrixWorld fresh: read it (getWorldPosition walked the chain to the scene twice per drape bone, 117 bones) */d.copy(c).sub(p);const len=d.length();if(len<1e-6)continue;let dy;
  // death parity: a long chain (Sova's cloak) standing up off a body lying on the floor (its root's authored offset follows the chest, which can
  // roll) is laid back down on the floor; a root deep under the floor lifts its child at most to 67 deg instead of straight up (a 1 m spike).
  if(c.y<lim){dy=Math.min(lim-p.y,len*.92);if(dy<=d.y)continue;}else if(len>.12&&d.y>len*.45&&p.y-D.J.floor<.45){dy=Math.max(lim-p.y,-len*.98);if(dy>=d.y)continue;}else continue;const hx=d.x,hz=d.z,hl=Math.hypot(hx,hz),h=Math.sqrt(Math.max(0,len*len-dy*dy));
  if(hl>1e-6)w.set(hx/hl*h,dy,hz/hl*h);else w.set(h,dy,0);q.setFromUnitVectors(d.multiplyScalar(1/len),w.multiplyScalar(1/len));
  b.matrixWorld.decompose(w,wq,w);wq.premultiply(q);b.parent.matrixWorld.decompose(w,pq,w);b.quaternion.copy(pq.invert().multiply(wq));b.updateMatrixWorld(true);}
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
if(typeof window!=='undefined'){const warm=window.xWarmShaders;if(typeof warm==='function')window.xWarmShaders=function(){const go=running&&!xPC;const st=s=>{try{if(window.xCrash)xCrash.stage(s);}catch(e){}};const r=warm.apply(this,arguments);const after=()=>{if(go){st('warm:ragdoll');if(typeof xNoRng==='function')xNoRng(xrWarm);else xrWarm();st('warm:ragdoll-done');}};if(r&&typeof r.then==='function')return r.then(v=>{after();return v;});after();return r;};}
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
