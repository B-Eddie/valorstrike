// Spectre holographic ammo panel: Weapon_Holo_Translucent_Mi shipped in the standard, Prism and Yoonseul Spectre
// models with no texture and no alphaMode, so it rendered as a solid glowing slab across the receiver. xvLoad now
// hides that panel through xvHoloPrep; the gun body and every other material stay visible.
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const rt=fs.readFileSync(path.join(root,'work','valorant_runtime.js'),'utf8');
const re=/function xvHoloPrep\(g\) \{[^\n]*\}/;
const fn=(re.exec(html)||[])[0];
assert(fn,'xvHoloPrep exists in index.html');
assert.equal(fn,(re.exec(rt)||[])[0],'work/valorant_runtime.js copy matches index.html');
assert(/try \{ xvHoloPrep\(g\); xvGlassPrep\(g\); \} catch \(e\) \{\} resolve\(g\)/.test(html),'xvLoad applies xvHoloPrep to every loaded glb');
// Behaviour on a synthetic rig: only the holographic panel is hidden.
const ctx={};vm.createContext(ctx);vm.runInContext(fn,ctx);
const mesh=(name)=>({isMesh:true,material:{name},visible:true});
const holo=mesh('Weapon_Holo_Translucent_Mi'),body=mesh('MP5_S0_MI'),glass=mesh('BattleRifle_S0_Glass');
ctx.xvHoloPrep({scene:{traverse:(cb)=>[holo,body,glass].forEach(cb)}});
assert.equal(holo.visible,false,'holo panel hidden');
assert.equal(body.visible,true,'gun body kept');
assert.equal(glass.visible,true,'other glass untouched');
ctx.xvHoloPrep({scene:{traverse:(cb)=>[mesh('Holo_Translucent'),mesh('Carbine_S0_MI')].forEach(cb)}});
// Real assets on disk: the Spectre models with the panel carry that material, the others do not.
function glbJson(p){const b=fs.readFileSync(p);assert.equal(b.readUInt32LE(0),0x46546c67,'glb magic '+p);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString('utf8'));}
const hasHolo={
 'models/valorant/spectre.glb':true,'models/valorant-m/spectre.glb':true,
 'models/valorant/skins/prism-spectre-default.bb4a42bd8077.glb':true,
 'models/valorant/skins/yoonseul-spectre-default.fda4c98f414b.glb':true,
 'models/valorant/skins/prime-spectre-default.6621f939fc1e.glb':false,
 'models/valorant-m/phantom.glb':false
};
for(const [rel,want] of Object.entries(hasHolo)){
  const p=path.join(root,rel);
  assert(fs.existsSync(p),'missing '+rel);
  const j=glbJson(p),mats=(j.materials||[]).map(m=>m.name||''),hit=mats.filter(n=>/Holo_Translucent/i.test(n));
  assert.equal(hit.length,want?1:0,rel+' holo material count');
  if(want){const m=j.materials.find(x=>x.name===hit[0]);assert(!m.pbrMetallicRoughness||!m.pbrMetallicRoughness.baseColorTexture,rel+' holo has no texture');assert(!m.alphaMode,rel+' holo has no alphaMode');}
}
console.log('spectre holo: ok');
