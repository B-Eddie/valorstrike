// Real-cast check for the made ability models: casts each ability through the game's own key / equip / fire flow
// in the page harness (the same path Ability Preview uses), then asserts what the player sees:
//   - the scene contains an object named "made-<ability>" (root.name) live in MAD.live
//   - that root is attached to the scene graph (parent chain ends at scene)
//   - its world bounding box (Box3.setFromObject) has non-zero size
//   - its world position is near the cast spot (player position at the key press)
//   - the existing procedural effect is still there (the model is added on top, never instead)
//   node work/test_made_models_cast.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const { boot } = require('./page_harness.cjs');
const root = path.join(__dirname, '..');
const H = boot({ real3: true, seed: 3 });
const PA = vm.runInContext('ArrayBuffer', H.context), PU = vm.runInContext('Uint8Array', H.context);
H.win.fetch = async (u) => {
  u = String(u && u.url ? u.url : u).replace(/^https?:\/\/[^/]+\//, '');
  const f = path.join(root, u.split('?')[0]);
  if (!fs.existsSync(f)) return { ok: false, status: 404, statusText: 'NF', headers: new Headers(), arrayBuffer: async () => new ArrayBuffer(0), text: async () => '', json: async () => ({}), blob: async () => new Blob([]) };
  const ab = fs.readFileSync(f), pa = new PA(ab.byteLength); new PU(pa).set(new Uint8Array(ab));
  const txt = () => new TextDecoder().decode(ab);
  return { ok: true, status: 200, statusText: 'OK', url: String(u), headers: new Headers(), arrayBuffer: async () => pa, text: async () => txt(), json: async () => JSON.parse(txt()), blob: async () => new Blob([ab]) };
};
const adv = async (ms) => { for (let x = 0; x < ms; x += 50) { H.advance(Math.min(50, ms - x) - 1e-6); await new Promise(r => setImmediate(r)); } };
const tap = async (code) => { H.key(code, true); await adv(80); H.key(code, false); };
const get = (expr) => JSON.parse(H.xe('JSON.stringify(' + expr + ')'));

// [agent, key, made model slug, max world distance from the player at the key press]
const CASES = [
  ['Breach', 'c', 'aftershock', 40],
  ['Fade', 'c', 'prowler', 25],
  ['Veto', 'q', 'chokehold', 25],
  ['Omen', 'e', 'dark_cover', 40],
  ['Viper', 'x', 'vipers_pit', 10],
  ['Hush', 'c', 'flow', 20],
  ['Iso', 'q', 'undercut', 25],
  ['Jett', 'c', 'cloudburst', 25],
  ['Phoenix', 'c', 'blaze', 25],
  ['KAY/O', 'c', 'frag-ment', 25],
  ['KAY/O', 'x', 'null-cmd', 15]
];

(async () => {
  const fails = [];
  let passed = 0;
  for (const [agent, key, slug, maxD] of CASES) {
    // fresh 5v5 round for every cast: real bots alive (Fade Prowler needs a target), real buy phase off, all charges full
    H.xe(`J.pick=${JSON.stringify(agent)};FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true`);
    await adv(350);
    H.xe('FV.buy=0;J.c=2;J.q=2;J.e=2;J.ult=9;J.cd={c:0,q:0,e:0,x:0};J.eq=null;J.on=true;window.__preKids=scene.children.slice();true');
    await adv(250);
    const code = 'Key' + key.toUpperCase();
    // Fade Prowler needs a live enemy within 30 m: put one bot beside the player first (game state, not a stub).
    if (slug === 'prowler') H.xe('try{var bb=bots.find(function(x){return x&&x.alive;}); if(bb){bb.g.position.set(player.x,player.y||0,player.z+4); bb.g.updateMatrixWorld(true);}}catch(e){} true');
    const before = get('({n:MAD.n, x:player.x, z:player.z, kids:scene.children.length})');
    await tap(code);
    // one loop: fire the equip-and-cast flow as soon as J.eq is ready, and watch MAD.live every 50 ms
    // (instant casts like Jett Cloudburst / Hush Flow have no J.eq, and short-lived effects must not be missed)
    let fired = false, rec = null;
    for (let t = 0; t < 140; t++) {
      if (!fired) {
        const eq = get('J.eq ? ({st:J.eq.st, hold:(typeof xEqHold==="function"?xEqHold(J.eq):"")}) : null');
        if (eq && eq.st === 'ready') {
          H.xe('fireHeld=true;xEqFire(false);true');
          if (eq.hold === 'mark') { await adv(100); H.xe('fireHeld=false;true'); }
          fired = true;
        }
      }
      await adv(50);
      rec = get(`(function(){ for (var i=MAD.live.length-1;i>=0;i--) { var r=MAD.live[i]; if (r && r.root && r.root.name === "made-${slug}") return { idx:i, n:MAD.n }; } return null; })()`);
      if (rec) break;
      if (t > 10 && get('!J.eq && !fireHeld') && fired) { /* cast already released: keep watching */ }
    }
    const detail = rec ? get(`(function(){
      var r = MAD.live[${rec.idx}], root = r.root, box = new THREE.Box3().setFromObject(root), sz = box.getSize(new THREE.Vector3()), p = new THREE.Vector3();
      root.getWorldPosition(p);
      var d = 0, o = root; while (o && o !== scene && d++ < 80) o = o.parent;
      var base = 0;
      if (r.parent && r.parent !== scene) { var k = 0, q = r.parent; while (q && q !== scene && k++ < 80) q = q.parent; if (q === scene) base++; }
      if (r.fx && !(r.fx.__dead || r.fx.dead)) base++;
      if (r.fx && typeof dfxLive !== "undefined" && dfxLive.indexOf(r.fx) >= 0) base++;
      var madeRoots = 0, newBase = 0; for (var i = 0; i < scene.children.length; i++) { var ch = scene.children[i]; if (/^made-/.test(ch.name || "")) madeRoots++; if (window.__preKids.indexOf(ch) < 0 && !/^made-/.test(ch.name || "") && ch !== root) newBase++; }
      return { name: root.name, inScene: o === scene, depth: d, pos: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)], size: [+sz.x.toFixed(2), +sz.y.toFixed(2), +sz.z.toFixed(2)], meshes: (function(){ var m = 0; root.traverse(function(x){ if (x.isMesh) m++; }); return m; })(), base: base, newBase: newBase, madeRoots: madeRoots, kids: scene.children.length, n: MAD.n, err: MAD.err, fail: Object.keys(MAD.fail) };
    })()`) : null;
    const dx = detail ? Math.hypot(detail.pos[0] - before.x, detail.pos[2] - before.z) : 999;
    const dims = detail ? detail.size : [0, 0, 0];
    const bigDims = dims.filter(v => v > 0.05).length;
    const sizeOk = detail && bigDims >= 2 && Math.max(dims[0], dims[1], dims[2]) > 0.3;
    const baseOk = detail && (detail.base > 0 || detail.newBase > 0);
    const ok = !!(rec && detail && detail.name === 'made-' + slug && detail.inScene && sizeOk && dx <= maxD && baseOk && detail.meshes > 0 && detail.n > before.n && detail.fail.length === 0);
    const errs = [];
    if (!rec) errs.push('no made-' + slug + ' in MAD.live');
    else {
      if (!detail.inScene) errs.push('root not attached to scene');
      if (!sizeOk) errs.push('world bbox has zero size: ' + JSON.stringify(detail.size));
      if (dx > maxD) errs.push('world position ' + dx.toFixed(1) + ' m from cast spot (max ' + maxD + ')');
      if (!baseOk) errs.push('existing effect not present (no base fx anchor, no new non-made scene object)');
      if (detail.meshes < 1) errs.push('no mesh under root');
    }
    if (ok) passed++; else fails.push(agent + '/' + slug + ': ' + errs.join('; '));
    console.log((ok ? 'PASS ' : 'FAIL ') + (agent + '/' + key + ' ' + slug).padEnd(24) + (detail ? JSON.stringify({ fired: fired, pos: detail.pos, size: detail.size, dist: +dx.toFixed(1), inScene: detail.inScene, base: detail.base, newBase: detail.newBase, meshes: detail.meshes, n: detail.n }) : JSON.stringify({ fired: fired, rec: rec, before: before, err: H.xe('MAD.err'), fail: H.xe('JSON.stringify(MAD.fail)') })));
    if (!ok) console.log('     ' + errs.join('; '));
    // cleanup any made model left from this case so it cannot satisfy a later case
    H.xe('try{MAD.live.slice().forEach(function(r){ if (r.root && r.root.parent) r.root.parent.remove(r.root); }); MAD.live.length=0;}catch(e){} true');
  }
  console.log('made model real casts: ' + passed + '/' + CASES.length + ' passed; page errors: ' + H.errors.length);
  if (H.errors.length) console.log(H.errors.slice(0, 3).map(String).join('\n'));
  if (fails.length) console.log('FAILURES:\n' + fails.join('\n'));
  process.exit(fails.length ? 1 : 0);
})();
