// Veto Evolution form: the symbiote meshes (CS_Pine_Sym_*) show ONLY while his Evolution runs, the base body is hidden then (never both),
// and it reverts on expiry, death and a fresh rig. Other agents have no symbiote meshes (no-op).
const vm=require('node:vm'),assert=require('node:assert/strict'),{build}=require('./tp_body_harness.cjs');
(async()=>{
 const {c,M,X,step}=await build('veto'),api=c.api,sym=[],base=[];
 X.sc.traverse(o=>{if(o.isMesh&&!o.parent.isMesh)(/^CS_Pine_Sym_/.test(o.name)?sym:base).push(o);});
 assert(sym.length>=1&&base.length>=1,'veto has base and symbiote meshes');
 const state=(on)=>{assert(sym.every(o=>o.visible===on),'sym visible '+on);assert(base.every(o=>o.visible===!on),'base visible '+!on);assert(!sym.some(o=>o.visible&&base.some(b=>b.visible)),'never both');};
 state(false);                                  // normal form: no symbiote
 assert.equal(vm.runInContext('xvEvoStart',c)(M,12),true);state(true);   // Evolution active
 step();state(true);                            // still active while its time runs
 M.evoEnd=Date.now()-1;step();state(false);     // expiry reverts
 vm.runInContext('xvEvoStart',c)(M,12);state(true);M.dead=true;vm.runInContext('xUbDead',c)(M,.01);state(false); // death reverts
 M.dead=false;assert.equal(vm.runInContext('xvEvoStart',c)(M,12),true);state(true);
 const fresh=await build('veto',c);fresh.M.sx.sc.traverse(o=>{if(o.isMesh&&/^CS_Pine_Sym_/.test(o.name))assert.equal(o.visible,false,'fresh rig starts in normal form');});
 const jett=await build('jett',c);assert.equal(vm.runInContext('xvEvoStart',c)(jett.M,12),false,'agents without a symbiote ignore it');
 console.log('Veto Evolution visibility: symbiote only while active, base hidden then, reverts on expiry/death/new rig, '+sym.length+' symbiote + '+base.length+' base meshes');
})().catch(e=>{console.error(e);process.exit(1);});
