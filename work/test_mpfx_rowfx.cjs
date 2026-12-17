// Relayed generic copy of a cast is skipped for abilities whose module look is a server row (non-auth remote on the trusted server); others,
// and every P2P relay (no server rows there), still run the legacy path.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const i=html.indexOf('const MP_ROWFX = '),j=html.indexOf('\n',i),a=html.indexOf('function mpFx(u, ag'),b=html.indexOf('  const ty = ABI_M[ag][i]',a);assert(i>0&&a>0&&b>a);
const body=html.slice(a,b)+'  LEGACY=true;\n}';
const fed=[];const ctx=vm.createContext({NET:{socket:{}},LEGACY:false,KITS:{Skye:{n:['Regrowth','Trailblazer','Guiding Light','Seekers']},Jett:{n:['a','b','c','d']},Fade:{n:['Seize','Prowler','Haunt','Nightfall']},Miks:{n:['M','H','W','B']},Gekko:{n:['Mosh','Wingman','Dizzy','Thrash']},Phoenix:{n:['Blaze','Hot Hands','Curveball','Run It Back']}},feed:s=>fed.push(s)});
vm.runInContext(html.slice(i,j)+'\n'+body+';this.fx=mpFx;',ctx);
const u={g:{}};const run=(ag,k,auth)=>{ctx.LEGACY=false;ctx.fx(u,ag,k,null,null,auth,null,false);return ctx.LEGACY;};
assert.equal(run('Skye','e',false),false,'Skye hawk: relayed flash orb skipped (row draws the hawk)');assert.equal(run('Skye','q',false),false);assert.equal(run('Skye','c',false),false,'Skye regrowth: drawn by its server row (netSyncRegrowth)');
assert.equal(run('Fade','e',false),false);assert.equal(run('Gekko','q',false),false,'Wingman row module, no generic duplicate');assert.equal(run('Gekko','c',false),false,'Mosh row module, no generic duplicate');assert.equal(run('Miks','e',false),false,'Waveform row drawn by netSyncWaveform');assert.equal(run('Miks','c',false),false);assert.equal(run('Jett','e',false),true,'Jett Tailwind has no row look: generic copy kept');
assert.equal(run('Skye','e',true),true,'authoritative host path unchanged');
assert.ok(fed.length===8,'kill feed line still shown for each row-covered remote cast');
ctx.NET.socket=null;assert.equal(run('Phoenix','q',false),true,'P2P relay (no server rows): Hot Hands keeps the generic zone');assert.equal(run('Skye','e',false),true,'P2P relay: Guiding Light keeps the generic copy');assert.equal(fed.length,8,'no row-skip feed line on P2P');
console.log('mpFx row-covered casts skip the relayed generic copy (real source prelude, stubbed world)');
