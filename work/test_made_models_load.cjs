// Real GLB load check for the made ability models (work/made_models_runtime.js + work/made_hooks_*.js).
// Boots the real page (work/page_harness.cjs real3: vendored three r170 + its GLTFLoader), serves the repo's
// models/made/*.glb to the page's fetch, casts a sample of made abilities and checks:
//   - every hook is installed (no _miss)
//   - the real GLB parses through THREE.GLTFLoader and MAD.n / MAD.live grow
//   - the model root is in the scene at the expected world position with real geometry
//   - MAD.fail is empty for the models that were cast
//   node work/test_made_models_load.cjs
const fs = require('fs'), path = require('path');
const { boot } = require('./page_harness.cjs');
const root = path.join(__dirname, '..');
const H = boot({ real3: true, seed: 1 });
// serve repo files to the page (GLTFLoader -> FileLoader -> fetch); page-realm ArrayBuffer copy as page_harness does for native.
const PA = require('vm').runInContext('ArrayBuffer', H.context), PU = require('vm').runInContext('Uint8Array', H.context);
H.win.fetch = async (u) => {
  u = String(u && u.url ? u.url : u).replace(/^https?:\/\/[^/]+\//, '');
  const f = path.join(root, u.split('?')[0]);
  if (!fs.existsSync(f)) return { ok: false, status: 404, statusText: 'Not Found', headers: new Headers(), arrayBuffer: async () => new ArrayBuffer(0), text: async () => '', json: async () => ({}), blob: async () => new Blob([]) };
  const ab = fs.readFileSync(f), pa = new PA(ab.byteLength); new PU(pa).set(new Uint8Array(ab));
  const txt = () => new TextDecoder().decode(ab);
  return { ok: true, status: 200, statusText: 'OK', url: String(u), headers: new Headers(), arrayBuffer: async () => pa, text: async () => txt(), json: async () => JSON.parse(txt()), blob: async () => new Blob([ab]) };
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const st0 = H.xe('JSON.stringify({hooks:MAD.hooks.length,on:MAD.hooks.filter(e=>e._on).length,miss:MAD.hooks.filter(e=>e._miss).map(e=>e.fn)})');
  console.log('hooks:', st0);
  const cases = [
    ['Astra', 'gravity_well', 'asxGravityWell({x:10,y:0,z:10},3.5)'],
    ['Reyna', 'leer', 'reyLeerCast({x:10,y:1.5,z:0},{x:10,y:1.5,z:8},8,0.3,3)'],
    ['Breach', 'aftershock', 'b12Aftershock(10,0,10,0,3)'],
    ['Fade', 'prowler', 'fdxProwler(10,0,10,0)'],
    ['Omen', 'dark_cover', 'omxCoverDome({x:10,y:0,z:10},4.1,15)'],
    ['Veto', 'chokehold', 'vtxChokehold({x:10,y:0,z:10},30)']
  ];
  for (const [ag, k, call] of cases) {
    const before = H.xe('MAD.n');
    H.xe(`J.pick=${JSON.stringify(ag)};var __h=(${call});true`);
    let ok = false;
    for (let t = 0; t < 60; t++) { await wait(50); H.advance(20); if (H.xe('MAD.n') > before) { ok = true; break; } }
    await wait(100); H.advance(20);
    const r = H.xe(`(function(){var r=MAD.live[MAD.live.length-1];if(!r||!r.root)return JSON.stringify({n:MAD.n,live:MAD.live.length,fail:MAD.fail,err:MAD.err});var p=new THREE.Vector3();r.root.getWorldPosition(p);var meshes=0,verts=0;r.root.traverse(function(o){if(o.isMesh){meshes++;if(o.geometry&&o.geometry.attributes.position)verts+=o.geometry.attributes.position.count;}});return JSON.stringify({n:MAD.n,live:MAD.live.length,root:r.root.name,pos:[+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)],scale:+r.root.scale.x.toFixed(3),meshes:meshes,verts:verts,inScene:!!r.root.parent});})()`);
    console.log((ok ? 'LOADED ' : 'FAILED ') + ag + '/' + k + ' ' + r);
    H.xe('try{if(__h&&__h.end)__h.end();}catch(e){} try{if(__h&&__h.fx&&typeof dfxEnd==="function")dfxEnd(__h);}catch(e){} true');
    await wait(30); H.advance(20);
  }
  console.log('page errors:', H.errors.length, H.errors.slice(0, 3).map(String));
})();
