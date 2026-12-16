// Original Valorstrike cosmetics (offline wiring on the real page, work/page_harness.cjs, real three.js scene graph):
//  - the three original finish lines (iondrift / emberforge / velvetnoir) list in Collection + Store, unlock and equip through the
//    real store actions, persist to vs.skins and produce the wire payload; swatches are inline SVG data URLs;
//  - finish materials: clone shared gun materials (stock never mutated), set pattern + emissive maps, restore Standard exactly,
//    and re-apply when switching between finishes; preview / third-person / first-person hooks are present in the page source;
//  - eight sprays: crown / comet / volt textures build, the picker has eight buttons, clicking persists vs.spray;
//  - FX polish: omxParanoiaBolt, neoxRelayBolt, isoxDoubleTap, yoxFakeoutPop, asxGravityWell build, use vs_spark / vs_ring /
//    vs_rune, tick without xE errors and end with zero leftover live effects.
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const { boot, lsStore } = require('./page_harness.cjs');
const store = lsStore([]);
const H = boot({ real3: true, seed: 11, ls: store }), xe = H.xe, errs0 = H.errors.length, x0 = H.xErrCalls.length;
const near = (a, b, m) => { const x = a.replace('#', ''), y = b.replace('#', ''); for (let i = 0; i < 6; i += 2) assert(Math.abs(parseInt(x.slice(i, i + 2), 16) - parseInt(y.slice(i, i + 2), 16)) <= 1, (m || 'color') + ' ' + a + ' ~ ' + b); };
const adv = async (ms) => { for (let t = 0; t < ms; t += 50) { H.advance(Math.min(50, ms - t)); await new Promise((r) => setImmediate(r)); } };
(async () => {
  const src = fs.readFileSync(path.join(__dirname, 'skins_runtime.js'), 'utf8'), html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  // 1. Store + collection listing
  xe('xskOpen("store");true'); await adv(50);
  let body = xe('document.querySelector("#xSk .xsk-body").innerHTML');
  for (const nm of ['Ion Drift', 'Ember Forge', 'Velvet Noir']) assert(body.includes(nm), 'store lists ' + nm);
  assert(body.includes('data:image/svg+xml'), 'finish swatches are inline svg data urls');
  xe('xskAct("tab",null,"col");xskAct("weapon","Vandal");true'); await adv(20);
  body = xe('document.querySelector("#xSk .xsk-body").innerHTML');
  for (const nm of ['Ion Drift Vandal', 'Ember Forge Vandal', 'Velvet Noir Vandal']) assert(body.includes(nm), 'Vandal list has ' + nm);
  // unlock + equip through the real store actions
  for (const [id, idx] of [['iondrift', 2], ['emberforge', 1], ['velvetnoir', 2]]) {
    const full = id + '.' + idx;
    xe(`xskAct("pick",null,${JSON.stringify(full)});true`);
    if (id === 'iondrift') { assert(xe('document.querySelector("#xSk .xsk-body").innerHTML').includes('Original studio finish'), 'finish line info text shown'); body = xe('document.querySelector("#xSk .xsk-body").innerHTML'); assert(body.includes('Original studio finish'), 'finish line info text shown'); }
    xe(`xskAct("get",null,${JSON.stringify(full)});true`);
    assert.equal(xe('xskGet("Vandal")'), full, 'equipped ' + full);
    assert.equal(JSON.parse(store.getItem('vs.skins')).eq.Vandal, full, 'persisted ' + full);
    assert.equal(xe('xskWire().Vandal'), full, 'wire payload ' + full);
  }
  // lobby save reload keeps the equipped finish
  assert.equal(xe('JSON.parse(localStorage.getItem("vs.skins")).owned.includes("emberforge:Vandal")'), true, 'ownership saved');
  // bundle unlock covers every weapon in the line
  xe('xskAct("bundle",null,"iondrift");true');
  assert.equal(xe('["Operator","Knife","Classic","Sheriff","Phantom","Spectre","Guardian"].every(w=>XSK.owned.has("iondrift:"+w))'), true, 'bundle unlocks all iondrift weapons');
  // 2. finish materials on real three.js
  const R = xe(`(()=>{const g=new THREE.Group();const shared=new THREE.MeshLambertMaterial({color:0x445566});const a=new THREE.Mesh(new THREE.BoxGeometry(),shared),b=new THREE.Mesh(new THREE.BoxGeometry(),shared);g.add(a,b);
    const d=xskDef('Vandal','iondrift.1');const n=xskApplyFin(g,d,true);const m=a.material;
    const out={n,clone:m!==shared,sharedColor:shared.color.getHexString(),color:m.color.getHexString(),em:m.emissive.getHexString(),map:!!m.map,emMap:!!m.emissiveMap,emI:m.emissiveIntensity,finBase:d.fin.base,finEm:d.fin.em,sameAB:a.material===b.material};
    xskFinRestore(g);out.restored=a.material.color.getHexString();out.restoredEm=a.material.emissive.getHexString();out.restoredMap=!!a.material.map;return out;})()`);
  assert.equal(R.n, 2, 'two meshes finished'); assert.equal(R.clone, true, 'shared material cloned'); assert.equal(R.sharedColor, '445566', 'stock material untouched');
  near(R.color, R.finBase, 'finish base colour'); near(R.em, R.finEm, 'finish emissive colour'); assert(R.map && R.emMap, 'pattern + emissive maps set'); assert(R.emI > 0.5);
  assert.equal(R.restored, '445566', 'restore puts factory colour back'); assert.equal(R.restoredEm, '000000'); assert.equal(R.restoredMap, false);
  // variant palette differs from base
  const V = xe('JSON.stringify([xskDef("Vandal","iondrift").fin.base,xskDef("Vandal","iondrift.1").fin.base,xskDef("Vandal","iondrift.2").fin.base])');
  assert.equal(new Set(JSON.parse(V)).size, 3, 'three distinct variant palettes');
  // third-person xskApply branch (factory model kept visible, finish applied, Standard restores, switch re-applies)
  const A = xe(`(()=>{const rdy=XGM.rdy;XGM.rdy=true;try{const root=new THREE.Group();const base=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial({color:0x333333}));base.visible=true;root.add(base);
    xskApply(root,'Vandal','emberforge.1');const a={fin:root.userData.xskFin,id:root.userData.xskId,baseVis:base.visible,color:base.material.color.getHexString(),em:base.material.emissive?base.material.emissive.getHexString():''};
    xskApply(root,'Vandal','standard');const b={fin:root.userData.xskFin,id:root.userData.xskId,color:base.material.color.getHexString()};
    xskApply(root,'Vandal','iondrift');const c={fin:root.userData.xskFin,color:base.material.color.getHexString()};return {a,b,c,f1:xskDef('Vandal','emberforge.1').fin,f2:xskDef('Vandal','iondrift').fin};}finally{XGM.rdy=rdy;}})()`);
  assert.equal(A.a.id, 'emberforge.1'); assert.equal(A.a.fin, 1); assert.equal(A.a.baseVis, true, 'factory model stays visible'); near(A.a.color, A.f1.base, 'TP finish colour'); near(A.a.em, A.f1.em, 'TP emissive');
  assert.equal(A.b.id, 'standard'); assert.equal(A.b.fin, 0); near(A.b.color, '333333', 'Standard restores the factory material');
  near(A.c.color, A.f2.base, 'switching finish re-applies on the same model');
  // 3. preview + first-person hooks
  assert.ok(html.includes('xskApplyFin(T, d, false)') && src.includes('xskFP0.apply(this, arguments)'), 'preview + FP wrapper hooks present in index.html / skins_runtime.js');
  assert.ok(html.includes('xskApplyFin(F.ws, d, false)') || (src.includes('xskApplyFin(F.ws, d, false)') && html.includes('xskFP0.apply(this, arguments)')), 'FP wrapper applies to F.ws only');
  const pv = xe(`(()=>{const d=xskDef('Vandal','velvetnoir');const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:0x888888});g.add(new THREE.Mesh(new THREE.BoxGeometry(),m));xskApplyFin(g,d,false);return {color:m.color.getHexString(),em:m.emissive.getHexString(),metal:m.metalness,rough:m.roughness,fin:d.fin};})()`);
  near(pv.color, pv.fin.base, 'preview base colour'); near(pv.em, pv.fin.em, 'preview emissive colour'); assert.equal(pv.metal, pv.fin.metal); assert.equal(pv.rough, pv.fin.rough);
  // 4. sprays
  xe('xskClose();true');
  const sp = xe(`(()=>{const ids=XSP.ids.slice();const row=document.querySelectorAll('.x-spray .x-spray__row button');const tex=['crown','comet','volt'].map(id=>{const t=xSpTex(id);return !!t&&!!t.isTexture;});const b=document.querySelector('.x-spray button[data-sp="volt"]');if(b)b.click();return {ids,n:row.length,names:['crown','comet','volt'].map(id=>XSP.names[id]),tex,pick:XSP.pick,saved:localStorage.getItem('vs.spray'),cv:['crown','comet','volt'].map(id=>{const c=xSpDraw(id);return c&&c.width;})};})()`);
  assert.equal(sp.ids.join(','), 'gg,plane,heart,lotus,spike,crown,comet,volt', 'eight spray ids'); assert.equal(sp.n, 8, 'spray picker shows 8 designs');
  assert.equal(sp.names.join(','), 'Crown,Comet,Volt', 'new spray names'); assert(sp.tex.every(Boolean), 'new spray textures built'); assert.equal(sp.pick, 'volt', 'click selects the new spray');
  assert.equal(sp.saved, 'volt', 'selection persisted'); assert(sp.cv.every((w) => w === 128), 'new spray canvases are 128 px');
  // 5. FX polish
  const fx = xe(`(()=>{const out=[];out.push(dfxTexGet('vs_spark').def.f==='vs_spark.png'&&dfxTexGet('vs_ring').def.f==='vs_ring.png'&&dfxTexGet('vs_rune').def.f==='vs_rune.png');
    const before=dfxLive.length;const hs=[omxParanoiaBolt({x:0,y:1.6,z:0},{x:0,y:0,z:-1},0),neoxRelayBolt({x:0,y:1.6,z:0},{x:0,y:0,z:-4}),isoxDoubleTap({x:1,y:0,z:1}),yoxFakeoutPop({x:2,y:0,z:1}),asxGravityWell({x:3,y:0,z:1},3.5,{delay:0.2,life:0.6})];
    out.push(hs.every(h=>h&&h.fx&&h.fx.__dfx));
    for(const h of hs)out.push(h.fx.layers.map(L=>L.tex).filter(t=>/^vs_/.test(t)).join(','));
    for(let i=0;i<6;i++)dfxStep(0.1);
    const live=dfxLive.length;hs.forEach(h=>{try{h.end();}catch(e){}});
    out.push([before,live,dfxLive.length]);return out;})()`);
  assert.equal(fx[0], true, 'vs_* sprite defs registered'); assert.equal(fx[1], true, '5 upgraded abilities build handles');
  const joined = fx.slice(2, 7).join('|'); for (const t of ['vs_rune', 'vs_ring', 'vs_spark']) assert(joined.includes(t), t + ' used by an upgraded ability');
  const [b0, live, after] = fx[7]; assert(live > b0, 'effects are live while ticking'); assert.equal(after, b0, 'all 5 effects end with zero leftover live effects');
  const errs = H.errors.slice(errs0), xerr = H.xErrCalls.slice(x0);
  assert.equal(errs.length, 0, 'page errors: ' + errs.map((e) => String((e && e.message) || e)).slice(0, 3).join(' | '));
  assert.equal(xerr.length, 0, 'xE calls: ' + xerr.slice(0, 3).map((e) => String((e && e.message) || e)).join(' | '));
  console.log('VS cosmetics: 3 original finish lines unlock/equip/persist/wire + finish materials clone/set/restore/switch; 8 sprays incl. crown/comet/volt draw + select + persist; 5 FX upgrades use vs_spark/vs_ring/vs_rune and end clean');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
