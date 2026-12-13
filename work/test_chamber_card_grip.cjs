// The card is pinched at its edge, not centered in the palm.
// Sample the same post-mixer fit as gameplay and compare the actual skinned vertices.
const assert=require('node:assert/strict');
(async()=>{
 const {build,pose}=await import('../server/tools/ability-fp-view.mjs');
 const B=await build('Chamber');
 const states=[['c','equip',[0,.15,.24,.25,.26,.32,.5,.65,.78,.85,.95,1]],['e','equip',[0,.21,.32,.4,.65,.85,.95,1]],['c','idle',[.1,.4,.9]],['e','idle',[.1,.4,.9]],['c','cast',[0,.05]],['e','cast',[0,.05]]];
 let n=0;
 for(const [key,phase,samples] of states)for(const u of samples){
  const at=`${key}/${phase}/${u}`, m=await pose(B,key,phase,u);
  assert.ok(m.ok,`${at}: pose sampled`);
  assert.equal(m.cardSocket,'R_WeaponMaster',`${at}: authored socket`);
  assert.ok(m.cardGripGap<.016,`${at}: card edge stays within 16 mm of a gripping digit (${(m.cardGripGap*1000).toFixed(1)} mm)`);
  n++;
 }
 const a=await pose(B,'c','equip',.25);
 await pose(B,'e','idle',.3); await pose(B,'c','equip',.8);
 const b=await pose(B,'c','equip',.25);
 assert.ok(Math.abs(a.cardGripGap-b.cardGripGap)<1e-6,'finger adjustments do not accumulate across clip changes');
 console.log(`Chamber card grip: ${n} selected poses plus repeatability check`);
})().catch(e=>{console.error(e);process.exitCode=1;});
