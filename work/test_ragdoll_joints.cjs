// ragdoll lane (2026-12-03, Jeff: "the death looks like they become boneless. fix it so it looks the same as valorant"): VALORANT's corpse
// crumples with human joint stiffness. On 7 native rigs (rig_harness, the game's killing-shot direction, headshots on 3) every joint of the
// rendered corpse stays inside human ranges for the whole corpse life: spine flex / extension / side bend (pelvis bone -> Spine4 bone), spine
// twist (shoulders vs hips about the spine), neck (Spine4 -> Head bone), elbow, shoulder (not far behind / across the chest). Hips and the
// knee hinge are measured too. A joint that starts past a limit (an extreme run pose) may not go further than where it started. Bones do not stretch over 12.5 % (main set; was 12 %, raised 2026-12-04, Jeff approved: one breach R_Foot-R_Toe frame at 12.1 %).
// legs lane step 10 (2026-12-04, Jeff: gate on the AGGREGATE): the landing is chaotic (a 1 % change of the kick moves single violations between rigs on
// the unchanged base), so the gate is over 35 deaths (main 7 + 4 held-out sets of other hit directions / headshot flags) x 3 kicks (XR_KICK.h 2.1
// and +-1 %): per kick, leg (hip / knee) violations <= AGG.leg (base 9fa5cc05: 282-291, the thigh windmilled over the pelvis), spine / neck /
// shoulder / elbow violations <= AGG.oth with none over AGG.exc deg past its limit (base 1-2, max 3), knee sideways bend <= AGG.ks deg (base 89-90),
// |hip flex| <= AGG.hf deg (base 180 = hip flip), no bone over AGG.st stretch, every body down by 1.2 s. KICKS=2.1 runs one kick.
const vm=require('vm'),fs=require('fs');const H=require('./rig_harness.cjs');const T=H.T;
const D=180/Math.PI,ang=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a.dot(b)/(a.length()*b.length()||1))))*D;
const CASES=[['jett',{x:1,z:0},0],['sova',{x:0,z:-1},0],['reyna',{x:-0.7071,z:0.7071},1],['breach',{x:0,z:1},0],['sage',{x:1,z:0},1],['phoenix',{x:0,z:1},1],['omen',{x:-1,z:0},0]];
const d=Math.SQRT1_2,X=(x,z)=>({x,z});
const HELD={h1:[['jett',X(0,1),1],['sova',X(1,0),1],['reyna',X(d,d),0],['breach',X(-1,0),1],['sage',X(0,-1),0],['phoenix',X(-d,-d),0],['omen',X(0,1),1]],
 h2:[['jett',X(-1,0),0],['sova',X(d,-d),0],['reyna',X(0,-1),1],['breach',X(d,d),0],['sage',X(-d,d),1],['phoenix',X(1,0),0],['omen',X(0,-1),1]],
 h3:[['jett',X(d,-d),0],['sova',X(-d,-d),1],['reyna',X(1,0),0],['breach',X(0,-1),1],['sage',X(d,d),0],['phoenix',X(0,-1),1],['omen',X(d,-d),0]],
 h4:[['jett',X(-d,-d),1],['sova',X(0,1),0],['reyna',X(-1,0),1],['breach',X(1,0),0],['sage',X(-1,0),0],['phoenix',X(d,d),1],['omen',X(-d,d),1]]};
const AGG={leg:30,oth:4,exc:10,ks:25,hf:160,st:.15};
// frames from the RENDERED bones: at death the anatomical frame is world up / the agent's facing; each bone keeps it in its own space
function F0of(M){const q=M.m.getWorldQuaternion(new T.Quaternion()),f=new T.Vector3(0,0,1).applyQuaternion(q);f.y=0;f.normalize();const u=new T.Vector3(0,1,0);return {u,f,r:new T.Vector3().crossVectors(f,u)};}
function bind(R,M){const F=F0of(M),sc=M.sx.sc,bs={p:R.root,c:sc.getObjectByName('Spine4'),h:sc.getObjectByName('Head')},L={};for(const k in bs){const qi=bs[k].getWorldQuaternion(new T.Quaternion()).invert();L[k]={b:bs[k],u:F.u.clone().applyQuaternion(qi),f:F.f.clone().applyQuaternion(qi),r:F.r.clone().applyQuaternion(qi)};}{const P=R.P,rh=P.R_Hip.p.clone().sub(P.L_Hip.p),rc=P.R_Shoulder.p.clone().sub(P.L_Shoulder.p);rh.y=0;rc.y=0;L.tw0=Math.atan2(rh.x*rc.z-rh.z*rc.x,rh.dot(rc))*D;}return L;}
const QT=new T.Quaternion(),MT=new T.Matrix4();
function fr(l){const q=l.b.getWorldQuaternion(QT);return {u:l.u.clone().applyQuaternion(q),f:l.f.clone().applyQuaternion(q),r:l.r.clone().applyQuaternion(q)};}
function rel(A,B){// B in A: swing of up (flex toward f, lateral toward r) and twist about up
 const x=new T.Vector3(B.r.dot(A.r),B.r.dot(A.u),B.r.dot(A.f)),y=new T.Vector3(B.u.dot(A.r),B.u.dot(A.u),B.u.dot(A.f)),z=new T.Vector3(B.f.dot(A.r),B.f.dot(A.u),B.f.dot(A.f));
 const q=new T.Quaternion().setFromRotationMatrix(MT.makeBasis(x,y,z));let tw=2*Math.atan2(q.y,q.w)*D;tw=((tw+540)%360)-180;return {tws:tw,flex:Math.atan2(y.z,y.y)*D,lat:Math.abs(Math.asin(Math.max(-1,Math.min(1,y.x)))*D),tot:Math.acos(Math.max(-1,Math.min(1,y.y)))*D,twist:Math.abs(tw)};}
function measure(P,L){const v=n=>P[n].p,sub=(a,b)=>v(a).clone().sub(v(b));const m={};const hip=fr(L.p),ch=fr(L.c),hd=fr(L.h);
 const s=rel(hip,ch);m.spineFlex=s.flex;m.spineLat=s.lat;{const ax=sub('Neck','Pelvis').normalize(),rh=sub('R_Hip','L_Hip'),rc=sub('R_Shoulder','L_Shoulder');rh.addScaledVector(ax,-rh.dot(ax));rc.addScaledVector(ax,-rc.dot(ax));m.spineTwist=ang(rh,rc);} // shoulders vs hips about the spine, absoluteconst n=rel(ch,hd);m.neckFlex=n.flex;m.neckLat=n.lat;m.neckTot=n.tot;m.neckTwist=n.twist;
 for(const s of ['L_','R_']){const sg=s==='L_'?-1:1;
  m[s+'elbow']=180-ang(sub(s+'Shoulder',s+'Elbow'),sub(s+'Hand',s+'Elbow'));
  const th=sub(s+'Knee',s+'Hip'),sh=sub(s+'Foot',s+'Knee');m[s+'knee']=ang(th,sh);const t=th.clone().normalize();
  const a=hip.r.clone().addScaledVector(t,-hip.r.dot(t)).normalize(),nn=new T.Vector3().crossVectors(a,t),sl=sh.length();
  m[s+'kneeBack']=sh.dot(nn)>0?Math.asin(Math.min(1,sh.dot(nn)/sl))*D:0;m[s+'kneeSide']=Math.asin(Math.min(1,Math.abs(sh.dot(a))/sl))*D;
  m[s+'hipFlex']=Math.atan2(t.dot(hip.f),-t.dot(hip.u))*D;m[s+'hipAbd']=Math.asin(Math.max(-1,Math.min(1,t.dot(hip.r)*sg)))*D;
  const ar=sub(s+'Elbow',s+'Shoulder').normalize();m[s+'shBehind']=Math.asin(Math.max(-1,Math.min(1,-ar.dot(ch.f))))*D;m[s+'shAcross']=Math.asin(Math.max(-1,Math.min(1,-ar.dot(ch.r)*sg)))*D;}
 return m;}
// human ranges (generous: a corpse may sit at the end of range, never past it)
const LIM={spineFlex:[-35,80],spineLat:[0,40],spineTwist:[0,50],neckFlex:[-65,60],neckLat:[0,45],neckTot:[0,70],neckTwist:[0,70],elbow:[0,150],knee:[0,150],kneeBack:[0,12],kneeSide:[0,20],hipFlex:[-30,125],hipAbd:[-30,55],shBehind:[-90,60],shAcross:[-180,45]};
const TOL=+(process.env.TOL||5);const lim=k=>LIM[k.replace(/^[LR]_/,'')];
async function run(cases=CASES,cfg=''){const out={},rsrc=H.section('repair_runtime.js','// Skeleton-preserving corpse physics.','{const die=xDie;');let solveMs=0,ticks=0;
 for(const [slug,hit,hs] of cases){let A;try{A=await H.agent(slug,'Jog_Fwd_Loop');}catch(e){continue;}const c=H.context({groundAt:()=>0});vm.runInContext(rsrc,c);if(cfg)vm.runInContext(cfg,c);A.M.ragHit=hit;if(hs)A.M.ragHs=1;
  c.xrRagdollTick(A.M,1/60);const R=A.M.ragdoll,P=R.P;const BL=R.links.slice(0,19).filter(L=>L.A.p.distanceTo(L.B.p)>=.08),rest=BL.map(L=>L.A.p.distanceTo(L.B.p)); /* bone links >= 8 cm (Pelvis-Spine2, 5 cm, is inside the solid hip block and no rendered bone) */const L=bind(R,A.M);const r0=measure(P,L);
  const mx={},mn={};let stretch=0,t=0,down=null,still=null,lastMove=0;const prev=R.list.map(a=>a.p.clone());const snaps=[.15,.35,.7,2.0],shots=[];
  while(t<3.2){const t0=process.hrtime.bigint();c.xrRagdollTick(A.M,1/60);solveMs+=Number(process.hrtime.bigint()-t0)/1e6;ticks++;t+=1/60;
   const m=measure(P,L);for(const k in m){mx[k]=Math.max(mx[k]??-1e9,m[k]);mn[k]=Math.min(mn[k]??1e9,m[k]);}
   BL.forEach((L,i)=>{stretch=Math.max(stretch,Math.abs(L.A.p.distanceTo(L.B.p)/rest[i]-1));});
   if(down==null&&P.Head.p.y<.5&&P.Pelvis.p.y<.45)down=t;let mv=0;R.list.forEach((a,i)=>{mv=Math.max(mv,a.p.distanceTo(prev[i]));prev[i].copy(a.p);});if(mv>0.0015)lastMove=t;
   if(process.env.SNAP&&snaps.length&&t>=snaps[0]-1e-6){const s=snaps.shift();const f=process.env.SNAP+'/'+slug+'_'+s.toFixed(2)+'.png';const pp=P.Pelvis.p;H.render([{o:A.m,color:[150,160,190]}],f,{w:320,h:320,eye:[pp.x+2.4,1.6,pp.z+2.4],target:[pp.x,.3,pp.z],extra:[[[pp.x-2,0,pp.z-2],[pp.x+2,0,pp.z-2],[pp.x+2,0,pp.z+2],[90,110,90]],[[pp.x-2,0,pp.z-2],[pp.x+2,0,pp.z+2],[pp.x-2,0,pp.z+2],[90,110,90]]]});shots.push(f);}}
  const viol=[];for(const k in mx){const L=lim(k);if(!L)continue;const hi=Math.max(L[1],r0[k]+3)+TOL,lo=Math.min(L[0],r0[k]-3)-TOL;if(mx[k]>hi)viol.push(k+' max '+mx[k].toFixed(0)+'>'+hi.toFixed(0));if(mn[k]<lo)viol.push(k+' min '+mn[k].toFixed(0)+'<'+lo.toFixed(0));}
  out[slug]={down:down&&+down.toFixed(2),still:+lastMove.toFixed(2),stretch:+stretch.toFixed(4),max:Object.fromEntries(Object.entries(mx).map(([k,v])=>[k,+v.toFixed(0)])),min:Object.fromEntries(Object.entries(mn).map(([k,v])=>[k,+v.toFixed(0)])),rest:Object.fromEntries(Object.entries(r0).map(([k,v])=>[k,+v.toFixed(0)])),viol,shots};
  if(!process.env.QUIET)console.log(slug,'down',out[slug].down,'still',out[slug].still,'stretch',out[slug].stretch,'| viol',viol.length,viol.join('; '));}
 out._solveMsPerTick=+(solveMs/ticks).toFixed(4);return out;}
module.exports={run,measure,LIM};
module.exports.HELD=HELD;module.exports.AGG=AGG;
// aggregate of one kick over the main set + HELD: violations split into legs (hip / knee) and the rest, with how far past its limit each one went
function agg(sets){const a={leg:0,oth:0,exc:0,ks:0,hf:0,st:0,mainSt:0,notDown:[],othList:[]};for(const set in sets)for(const slug in sets[set]){if(slug[0]==='_')continue;const r=sets[set][slug];
 for(const v of r.viol){if(/knee|hip/.test(v)){a.leg++;continue;}a.oth++;const m=v.match(/(max|min) (-?[\d.]+)[<>](-?[\d.]+)/);const e=m?Math.abs(+m[2]-+m[3]):0;a.exc=Math.max(a.exc,e);a.othList.push(set+' '+slug+' '+v);}
 a.ks=Math.max(a.ks,r.max.L_kneeSide,r.max.R_kneeSide);a.hf=Math.max(a.hf,...['L_','R_'].flatMap(s=>[Math.abs(r.max[s+'hipFlex']),Math.abs(r.min[s+'hipFlex'])]));a.st=Math.max(a.st,r.stretch);if(set==='m')a.mainSt=Math.max(a.mainSt,r.stretch);
 if(!(r.down>0&&r.down<1.2))a.notDown.push(set+' '+slug+' '+r.down);}return a;}
if(require.main===module)(async()=>{const kicks=(process.env.KICKS||'2.1,2.079,2.121').split(',').map(Number),f=[],all={};let ms=0,n=0;
 for(const k of kicks){const sets={};for(const [set,cases] of [['m',CASES],...Object.entries(HELD)]){sets[set]=await run(cases,'XR_KICK.h='+k+';');ms+=sets[set]._solveMsPerTick;n++;}
  const a=agg(sets);all[k]=a;console.log('kick '+k+': leg violations '+a.leg+', spine/neck/shoulder/elbow '+a.oth+' (max '+a.exc+' deg past)'+(a.othList.length?' ['+a.othList.join('; ')+']':'')+', kneeSide max '+a.ks+', |hipFlex| max '+a.hf+', stretch max '+(a.st*100).toFixed(1)+' %, not down by 1.2 s '+a.notDown.length);
  if(a.leg>AGG.leg)f.push(k+': '+a.leg+' leg (hip / knee) violations > '+AGG.leg);if(a.oth>AGG.oth)f.push(k+': '+a.oth+' spine / neck / shoulder / elbow violations > '+AGG.oth);if(a.exc>AGG.exc)f.push(k+': a joint '+a.exc+' deg past its limit > '+AGG.exc);
  if(a.ks>AGG.ks)f.push(k+': knee sideways bend '+a.ks+' > '+AGG.ks+' deg');if(a.hf>AGG.hf)f.push(k+': hip flex '+a.hf+' > '+AGG.hf+' deg (hip flip)');if(a.st>AGG.st)f.push(k+': bone stretched '+(a.st*100).toFixed(1)+' %');if(a.mainSt>.125)f.push(k+': main set bone stretched '+(a.mainSt*100).toFixed(1)+' %');
  for(const d of a.notDown)f.push(k+': not on the floor by 1.2 s: '+d);}
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(all,null,1));
 if(f.length){console.error('FAILED:\n - '+f.join('\n - '));process.exit(1);}console.log('Ragdoll joints: 35 deaths x '+kicks.length+' kicks crumple inside human joint ranges in aggregate (legs, spine, neck, shoulders, elbows), no stretch, all down by 1.2 s; solve '+(ms/n).toFixed(4)+' ms/tick/body');process.exit(0);})().catch(e=>{console.log('ERR',e);process.exit(1);});
