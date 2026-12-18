// ---- VALORANT ASSET INTEGRATION ----
// Models and native clips: Riot Games via Kingdom Archives. Map props: public Ascent port.
// Texture memory cap (quality-linked): a full native load decodes ~640MB of RGBA textures
// (map ~295MB + kits/weapons ~339MB) regardless of the graphics preset, which OOMs
// memory-constrained devices (observed: chrome killed at ~1GB RSS in a 2GB container).
// The low preset (user-selected, or auto on touch devices) caps texture decode at 512px;
// devices reporting navigator.deviceMemory <= 4 cap at 1024px whatever the preset.
// Halving dimensions quarters decoded memory; models, geometry, animations and gameplay
// are untouched - this is a deliberate, preset-linked quality/memory tradeoff, not a
// fallback tier. Chrome/Edge decode GLTF textures via createImageBitmap; Safari/Firefox
// use TextureLoader and are unaffected (full res, as before).
const XV_TEXCAP = (() => {
  try {
    let gq = null; try { gq = localStorage.getItem('vs.gq'); } catch (e) {}
    if (!gq) gq = (typeof xLowDev !== 'undefined' && xLowDev) ? 'low' : 'medium';
    const lowMem = !!(navigator.deviceMemory && navigator.deviceMemory <= 4);
    if (gq === 'low') return 512;
    if (lowMem) return 1024;
  } catch (e) {}
  return 0; // 0 = no cap: high/medium on ordinary hardware keep full-resolution textures
})();
if (XV_TEXCAP && typeof createImageBitmap === 'function') {
  const xvCIB = createImageBitmap.bind(window);
  window.createImageBitmap = function (src, ...rest) {
    // Only intercept the (blob, options) shape THREE.ImageBitmapLoader uses; pass everything else through.
    if (rest.length !== 1 || !(src instanceof Blob) || !rest[0] || typeof rest[0] !== 'object') return xvCIB(src, ...rest);
    const opts = rest[0];
    return xvCIB(src, opts).then((probe) => {
      const m = Math.max(probe.width, probe.height);
      if (m <= XV_TEXCAP) return probe;
      const f = XV_TEXCAP / m, rw = Math.max(1, Math.round(probe.width * f)), rh = Math.max(1, Math.round(probe.height * f));
      // Resize decode failing must not break the texture: fall back to the full-size probe
      // (correct rendering, no memory saved). The probe is closed only on success.
      return xvCIB(src, Object.assign({}, opts, { resizeWidth: rw, resizeHeight: rh, resizeQuality: 'high' })).then((small) => { probe.close(); return small; }, () => probe);
    });
  };
}
var XV = { config: window.VALORANT_ASSETS || {}, cache: {}, agents: {}, guns: {}, fp: null, fpLoad: null, event: null, failures: {} };
// The Warden's scope glass is see-through at ADS (feel_runtime vfAdsEye fades it): its material is made transparent at load (opacity
// 1, so hip looks the same), before any warm draw links its program, so the ADS fade never swaps the program mid-match.
function xvGlassPrep(g) { if (g && g.scene) g.scene.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { if (m && /BattleRifle_S0_Glass/.test(m.name)) m.transparent = true; }); }); }
// The Spectre's holographic ammo panel (Weapon_Holo_Translucent_Mi in the standard, Prism and Yoonseul models) shipped
// with no texture and no alphaMode, so it draws as a solid glowing slab across the receiver. The body is complete
// under it, so hide that one panel.
function xvHoloPrep(g) { if (g && g.scene) g.scene.traverse((o) => { if (!o.isMesh) return; const ms = [].concat(o.material); if (ms.some((m) => m && /Holo_Translucent/i.test(m.name || ''))) o.visible = false; }); }
function xvLoad(name) {
  if (!XV.cache[name]) XV.cache[name] = new Promise((resolve, reject) => {
    let url = 'models/valorant/' + name + '.glb';
    try { if (xvaPhone(name + '.glb') && typeof vsAssetHas === 'function' && vsAssetHas('models/valorant-m/' + name + '.glb')) url = 'models/valorant-m/' + name + '.glb'; } catch (e) {}
    new THREE.GLTFLoader().load(url, (g) => { try { xvHoloPrep(g); xvGlassPrep(g); } catch (e) {} resolve(g); }, undefined, reject);
  }).catch((e) => { XV.failures[name] = String(e); delete XV.cache[name]; throw e; });
  return XV.cache[name];
}
function xvReadyAgents(list) {
  const one = (ag) => xvAgentLoad(ag).catch(() => xvAgentLoad(ag)); // one retry; a second failure rejects
  let names = null;
  try { if (Array.isArray(list) && list.length) names = [...new Set(list.map((n) => xvAgentName(n)))]; } catch (e) {}
  return Promise.all((names && names.length ? names : Object.keys(XUB_AG)).map(one));
}
// Participant-scoped readiness: a match spawns only its drawn roster (bot names ARE agent
// names from X_ALL_AG; anything else resolves through xvAgentName's deterministic hash), so
// the gate loads the roster's kits instead of all 12. Online (MP.on) loads all 12: a late
// join can bring any agent, and native opponents must never spawn invisible.
function xvRoster(mode) {
  try {
    if (typeof MP !== 'undefined' && MP && MP.on) return null; // online: a late join can bring any agent
    const me = (window.J && J.pick) || 'Jett';
    // Untagged starts come through agentSelect(go) and can be 5v5 OR retake: the roster
    // kind is unknowable at the gate, so load all 12 rather than risk invisible opponents.
    if (!mode) return null;
    if (mode === 'SURF' || mode === 'AIM PRACTICE' || mode === 'AIM TRAINING') return [me]; // no bots: player kit only
    if (mode === 'OPERATOR DUEL') return [me, 'Chamber']; // duel's fixed opponent
    if (mode === 'RETAKE' || mode === 'RIFLE 2V2') {
      if (typeof xRollSmall !== 'function' || typeof names === 'undefined' || typeof MATES === 'undefined') return null;
      xRollSmall(); // draws if needed; xSmPreDrawn makes the mode start keep this exact roster
      try { xSmPreDrawn = true; } catch (e) {}
      return [me].concat(names, MATES);
    }
    if (typeof xBuildTeams !== 'function' || typeof F_EN === 'undefined' || typeof F_MATES === 'undefined') return null;
    xBuildTeams(); // draws if needed; xTmPreDrawn makes the mode start keep this exact roster
    try { xTmPreDrawn = true; } catch (e) {}
    const set = new Set([me, 'Chamber']); // Chamber: Operator Duel's fixed opponent
    F_EN.forEach((n) => set.add(n)); F_MATES.forEach((n) => set.add(n));
    return [...set];
  } catch (e) { return null; }
}
function xvFind(root, name) { const clean = (s) => String(s).replace(/[^a-zA-Z0-9_]/g, ''); let found = null; root.traverse((o) => { if (!found && clean(o.name) === clean(name)) found = o; }); return found; }
function xvConstraints(root, config, fp) {
  for (const c of (config && config.Constraints) || []) {
    const target = xvFind(root, c.TargetObject), object = xvFind(root, c.SourceObject), bone = target && xvFind(target, c.Bone);
    if (!bone || !object || object === bone || c.Type !== 'ObjectToBone') continue;
    bone.add(object); object.position.set(c.Offset.X, c.Offset.Y, c.Offset.Z); object.rotation.set(c.Rotation.X * Math.PI / 180, c.Rotation.Y * Math.PI / 180, c.Rotation.Z * Math.PI / 180);
    if (c.Scale) object.scale.set(c.Scale.X, c.Scale.Y, c.Scale.Z);
  }
  if (!fp) for (const n of (config && config.FPExclusiveObjects) || []) { const o = xvFind(root, n); if (o) o.visible = false; }
  root.updateMatrixWorld(true);
}
function xvStatic(gl, config) {
  const sc = THREE.SkeletonUtils.clone(gl.scene); xvConstraints(sc, config, false);
  const mx = new THREE.AnimationMixer(sc), idle = gl.animations.find((c) => c.name === 'Idle'); if (idle) { mx.clipAction(idle).play(); mx.update(0); }
  sc.updateMatrixWorld(true); const out = new THREE.Group(), v = new THREE.Vector3();
  sc.traverse((o) => {
    if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (!p.visible) return;
    const geo = o.geometry.clone(), ps = geo.attributes.position;
    if (o.isSkinnedMesh) { o.skeleton.update(); for (let i = 0; i < ps.count; i++) { v.fromBufferAttribute(ps, i); o.boneTransform(i, v); ps.setXYZ(i, v.x, v.y, v.z); } geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight'); geo.computeVertexNormals(); }
    geo.applyMatrix4(o.matrixWorld); geo.userData.shared = true; try { for (const m of [].concat(o.material)) if (!m.envMap) xvFPEnvMat(m); } catch (e) {} const mesh = new THREE.Mesh(geo, o.material); mesh.name = o.name; out.add(mesh);
  }); mx.stopAllAction(); return out;
}
function xvAgentName(n) { const a = xAgOf(n); return XUB_AG[a] ? a : Object.keys(XUB_AG)[String(n || '').split('').reduce((s,c) => s + c.charCodeAt(0), 0) % Object.keys(XUB_AG).length]; }
// Agent assets (#10): optimized third-person models plus one shared locomotion file (work/build_agent_assets.cjs).
// Every file is fetched in parallel from the moment the page opens, kept in Cache Storage under its content hash so
// repeat visits skip the network, and integrity-checked before it is stored. Kits are built in pick order.
var XVA = { files: (window.VALORANT_AGENT_FILES || {}).files || {}, dir: 'models/valorant/agents/', buf: {}, got: {}, kits: {}, loco: null, cache: null, subs: [], tries: 4, wait: 800, started: false };
function xvaPhone(f) { try { return /\.glb$/.test(f) && ((typeof xLowDev !== 'undefined' && xLowDev) || (typeof nmIOSWebKit === 'function' && nmIOSWebKit())) && !/[?&]fulltex\b/.test(location.search || ''); } catch (e) { return false; } }
function xvaUrl(f) { const m = XVA.files[f]; try { if (xvaPhone(f) && typeof vsAssetHas === 'function' && vsAssetHas('models/valorant/agents-m/' + f)) return 'models/valorant/agents-m/' + f; } catch (e) {} return XVA.dir + f + (m && m.sha256 ? '?v=' + m.sha256.slice(0, 16) : ''); }
function xvaNotify() { XVA.subs.slice().forEach((f) => { try { f(); } catch (e) {} }); }
function xvaHex(b) { return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join(''); }
function xvaCache() {
  if (XVA.cache) return XVA.cache;
  const C = typeof caches !== 'undefined' && caches && typeof caches.open === 'function' ? caches : null;
  return XVA.cache = !C ? Promise.resolve(null) : C.open('valorstrike-agents').then((c) => {
    const want = new Set(Object.keys(XVA.files).map((f) => new URL(xvaUrl(f), location.href).href)); // drop superseded versions
    Promise.resolve(c.keys()).then((ks) => ks.forEach((k) => { if (!want.has(k.url)) c.delete(k); })).catch(() => {});
    return c;
  }).catch(() => null);
}
function xvaVerify(f, b) {
  const m = XVA.files[f], S = typeof crypto !== 'undefined' && crypto && crypto.subtle;
  if (!m || !m.sha256 || !S) return Promise.resolve(!!m);
  return S.digest('SHA-256', b).then((h) => xvaHex(h) === m.sha256, () => false);
}
function xvaDownload(f, url) {
  return fetch(url).then((r) => {
    if (!r.ok) throw new Error(f + ' HTTP ' + r.status);
    const rd = r.body && r.body.getReader && r.body.getReader(); if (!rd) return r.arrayBuffer();
    const parts = []; let n = 0;
    const pump = () => rd.read().then(({ done, value }) => { if (done) return; parts.push(value); n += value.byteLength; XVA.got[f] = n; xvaNotify(); return pump(); });
    return pump().then(() => { const out = new Uint8Array(n); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.byteLength; }); return out.buffer; });
  });
}
// Bytes of one agent asset: Cache Storage first, then the network (stored only when the hash matches the manifest).
function xvaFetch(f) {
  if (XVA.buf[f]) return XVA.buf[f];
  const url = xvaUrl(f);
  return XVA.buf[f] = xvaCache().then((c) => Promise.resolve(c && c.match(url)).catch(() => null).then((hit) => hit ? hit.arrayBuffer() : xvaDownload(f, url).then((b) => {
    if (c) (xvaPhone(f) ? Promise.resolve(true) : xvaVerify(f, b)).then((ok) => { if (ok) return c.put(url, new Response(b.slice(0), { headers: { 'content-type': 'application/octet-stream' } })); console.warn('agent asset hash mismatch, not cached: ' + f); }).catch(() => {});
    return b;
  }))).then((b) => { XVA.got[f] = b.byteLength; xvaNotify(); return b; }).catch((e) => { delete XVA.buf[f]; XVA.got[f] = 0; throw e; });
}
function xvaRetry(job, label) { let n = 0; const go = () => job().catch((e) => { if (++n >= XVA.tries) { XV.failures[label] = String(e); throw e; } return new Promise((r) => setTimeout(r, XVA.wait * n)).then(go); }); return go(); }
function xvaLoco() {
  if (XVA.loco) return XVA.loco;
  return XVA.loco = Promise.all([xvaFetch('locomotion.json'), xvaFetch('locomotion.bin')]).then(([j, b]) => ({ h: JSON.parse(new TextDecoder().decode(j)), f: new Float32Array(b) })).catch((e) => { XVA.loco = null; throw e; });
}
// Rebuild one agent's retargeted locomotion clips: local = inverse(parent world) * shared bone world * agent offset.
function xvaClips(L, slug, root) {
  const H = L.h, F = L.f, A = H.agents[slug]; if (!A) throw new Error('no locomotion for ' + slug);
  const Q = THREE.Quaternion, nodes = {}, idx = {}; root.traverse((o) => { if (!(o.name in nodes)) nodes[o.name] = o; });
  H.bones.forEach((b, k) => { idx[b] = k; if (!nodes[b]) throw new Error(slug + ' bone missing: ' + b); });
  const info = H.bones.map((b, k) => { const o = nodes[b], rest = new Q(); let p = o.parent; const chain = [];
    while (p && p !== root && !(p.name in idx && nodes[p.name] === p)) { chain.unshift(p); p = p.parent; }
    chain.forEach((c) => rest.multiply(c.quaternion));
    let depth = 0; for (let q = o.parent; q && q !== root; q = q.parent) depth++;
    return { k, anc: p && p !== root ? idx[p.name] : -1, rest, off: slug === 'gekko' ? new Q() : new Q().fromArray(A.offset[k]) /* Gekko: the stored offsets are its node-rest pose minus Jett's (7-40 deg on the spine / neck / legs), but its skin bind equals Jett's (inverse bind worlds differ <0.2 deg), so those offsets twisted the chest ~20 deg, rolled it 6-16 deg and pitched the head 7 deg; identity plays Jett's retargeted world rotations through the identical bind */, depth };
  }).sort((x, y) => x.depth - y.depth);
  const W = H.bones.map(() => new Q()), pw = new Q(), loc = new Q(), I = new Q();
  return H.clips.map((c, i) => {
    const n = c.frames, times = F.slice(c.times, c.times + n), vals = H.bones.map(() => new Float32Array(n * 4));
    for (let f = 0; f < n; f++) for (const b of info) {
      const o = c.world + (b.k * n + f) * 4; W[b.k].set(F[o], F[o + 1], F[o + 2], F[o + 3]).multiply(b.off);
      pw.copy(b.anc >= 0 ? W[b.anc] : I).multiply(b.rest); loc.copy(pw).invert().multiply(W[b.k]).normalize(); loc.toArray(vals[b.k], f * 4);
    }
    const tracks = A.order.map((name) => { const bone = name.slice(0, name.lastIndexOf('.'));
      if (/\.position$/.test(name)) return new THREE.VectorKeyframeTrack(name, times, F.slice(A.pelvis[i], A.pelvis[i] + n * 3));
      return new THREE.QuaternionKeyframeTrack(name, times, vals[idx[bone]]); });
    return new THREE.AnimationClip(c.name, c.duration, tracks);
  });
}
// drawcalls (user: "fps 60 -> 20 when I meet many enemies"): GLTFLoader turns each primitive of an agent's skinned mesh into its
// own SkinnedMesh, and several primitives share one material (Jett body + its second body part, Reyna 3 + 3 parts...), so an
// agent drew once per primitive. At kit build, opaque primitives that share material, bones, bind matrix, parent, transform
// and attribute layout are concatenated into the first of them: one draw per material (agent bodies 3-8 -> 1-6 draws).
// Bones, skin indices / weights and clips are untouched, so the animated pose (every bone matrix) is the same; vertex order
// inside each part is kept, so the locomotion contact probes are re-pointed with an index offset. Returns the probes.
function xvaMerge(root, probes) {
  const tag = (x) => Object.prototype.toString.call(x).slice(8, -1), groups = new Map(), lay = (g) => Object.keys(g.attributes).sort().map((k) => { const a = g.attributes[k]; return k + a.itemSize + (a.normalized || tag(a.array) === 'Float32Array' ? 'f' : 'int'); }).join(); // integer attributes (skinIndex is Uint8 on some parts, Uint16 on others) merge into the widest type; float and normalized ones (uv is Float32 on some parts, normalized Uint16 on others) into Float32 when they differ
  root.traverse((o) => { if (!o.isSkinnedMesh || Array.isArray(o.material) || o.material.transparent || !o.geometry.index || o.geometry.groups.length || Object.keys(o.geometry.morphAttributes).length) return;
    const k = [o.material.uuid, o.parent && o.parent.uuid, o.skeleton.bones.map((b) => b.uuid).join(), o.bindMatrix.elements.join(), o.matrix.elements.join(), lay(o.geometry)].join('|');
    if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); });
  const moved = {};
  for (const list of groups.values()) { if (list.length < 2) continue;
    const base = list[0], g0 = base.geometry, nv = list.reduce((a, o) => a + o.geometry.attributes.position.count, 0), ni = list.reduce((a, o) => a + o.geometry.index.count, 0), g = new THREE.BufferGeometry();
    for (const k in g0.attributes) { const a0 = g0.attributes[k], As = list.map((o) => o.geometry.attributes[k]), same = As.every((a) => a.normalized === a0.normalized && a.array.constructor === a0.array.constructor),
      fl = !same && As.some((a) => a.normalized || tag(a.array) === 'Float32Array'), Ty = fl ? Float32Array : As.map((a) => a.array.constructor).reduce((a, b) => (b.BYTES_PER_ELEMENT > a.BYTES_PER_ELEMENT ? b : a)), arr = new Ty(nv * a0.itemSize); let off = 0;
      const den = (a) => (!fl || !a.normalized ? 1 : tag(a.array) === 'Uint8Array' ? 255 : tag(a.array) === 'Uint16Array' ? 65535 : tag(a.array) === 'Int8Array' ? 127 : 32767), sg = (a) => fl && a.normalized && (tag(a.array) === 'Int8Array' || tag(a.array) === 'Int16Array');
      for (const o of list) { const a = o.geometry.attributes[k], A = a.array, st = a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize, ao = a.isInterleavedBufferAttribute ? a.offset : 0; const d = den(a), sn = sg(a); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) { const x = A[i * st + ao + c]; arr[(off + i) * a.itemSize + c] = d === 1 ? x : sn ? Math.max(x / d, -1) : x / d; } off += a.count; } // raw components (normalized skin weights stay as stored) unless mixed with floats
      g.setAttribute(k, new THREE.BufferAttribute(arr, a0.itemSize, fl ? false : a0.normalized)); }
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let vo = 0, io = 0;
    for (const o of list) { const I = o.geometry.index; for (let i = 0; i < I.count; i++) idx[io + i] = I.getX(i) + vo; moved[o.name] = { mesh: base.name, off: vo }; io += I.count; vo += o.geometry.attributes.position.count; }
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.name = g0.name; g.userData = Object.assign({}, g0.userData, { xvaMerged: list.length });
    base.geometry = g; for (let i = 1; i < list.length; i++) list[i].removeFromParent(); }
  return probes.map((p) => { const m = moved[p.mesh]; return m ? { mesh: m.mesh, indices: p.indices.map((i) => i + m.off) } : p; });
}
// Tejo's waistband row below Spine2 carried 35% Spine3 weight (Spine3 is 14 cm above it in bind
// pose), so the strafe pelvis yaw stretched its 4.2 cm seam edge to 11.2 cm. Move Spine3/Spine4
// weight on vertices below Spine2's bind height to Spine2 once at kit build; no per-frame work.
function xvWaistFix(sc) {
  sc.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const sk = o.skeleton, g = o.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    if (!sk || !sk.boneInverses || !pos || !si || !sw || pos.isInterleavedBufferAttribute || si.isInterleavedBufferAttribute || sw.isInterleavedBufferAttribute) return;
    const bi = (n) => sk.bones.findIndex((b) => b.name === n), s2 = bi('Spine2'), s3 = bi('Spine3'), s4 = bi('Spine4');
    if (s2 < 0 || s3 < 0 || s4 < 0 || !sk.boneInverses[s2]) return;
    const lim = new THREE.Matrix4().copy(sk.boneInverses[s2]).invert().elements[13], v = new THREE.Vector3(), ix = si.array, w = sw.array;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.bindMatrix); if (v.y >= lim) continue;
      let moved = 0, slot = -1, dst = -1;
      for (let k = 0; k < 4; k++) { const b = ix[i * 4 + k], wt = w[i * 4 + k]; if (b === s3 || b === s4) { if (wt) { moved += wt; if (slot < 0) slot = k; w[i * 4 + k] = 0; } } else if (b === s2) dst = k; }
      if (!moved) continue;
      if (dst >= 0) w[i * 4 + dst] += moved; else { w[i * 4 + slot] = moved; ix[i * 4 + slot] = s2; }
    }
    si.needsUpdate = sw.needsUpdate = true;
  });
}
function xvaKit(gl, L, slug) {
  const C = {}, Lo = {}, U = {}, A = {}, up = /^(Spine[234]|Neck|Head|[LR]_(Clavicle|Shoulder|Elbow|Hand|Thumb|Index|Middle|Ring|Pinky))/;
  xvaClips(L, slug, gl.scene).forEach((c) => { c.uuid=THREE.MathUtils.generateUUID(); C[c.name] = c; Lo[c.name] = new THREE.AnimationClip(c.name + '_L', c.duration, c.tracks.filter((t) => !up.test(t.name))); U[c.name] = new THREE.AnimationClip(c.name + '_U', c.duration, c.tracks.filter((t) => up.test(t.name))); });
  ['Pistol_Shoot','Hit_Chest','Hit_Head'].forEach((n) => { A[n] = THREE.AnimationUtils.makeClipAdditive(U[n].clone()); });
  const S = L.h.agents[slug], probes = xvaMerge(gl.scene, S.contactProbes || []);
  if (slug === 'tejo') xvWaistFix(gl.scene);
  return { gl, slug, C, L: Lo, U, A, contactProbes: probes, contactLift: S.contactLift ? { times: S.contactLift.times, values: S.contactLift.values } : undefined };
}
function xvaParse(buf) { return new Promise((res, rej) => new THREE.GLTFLoader().parse(buf, XVA.dir, res, rej)); }
function xvAgentLoad(ag) {
  if (XV.agents[ag]) return XV.agents[ag]; const slug = xvaSlug(ag);
  return XV.agents[ag] = xvaRetry(() => Promise.all([xvaFetch(slug + '.glb').then(xvaParse), xvaLoco()]).then(([gl, L]) => xvaKit(gl, L, slug)), ag)
    .then((kit) => { XVA.kits[ag] = kit; xvaNotify(); return kit; })
    .catch((e) => { delete XV.agents[ag]; console.warn('Valorant agent unavailable: ' + ag, e); throw e; });
}
function xvaAll() { return Object.keys(XUB_AG); }
// KAY/O's display name carries a slash; his files are kayo*.glb, so the slug strips every non-alphanumeric.
function xvaSlug(ag) { return ag.toLowerCase().replace(/[^a-z0-9]/g, ''); }
function xvaFilesOf(ags) { return ags.map((a) => xvaSlug(a) + '.glb').concat(['locomotion.json', 'locomotion.bin']); }
// Progress over a set of agents: kits built, and bytes in hand against the manifest sizes.
function xvAgentProgress(ags) {
  ags = ags || xvaAll(); const fs = xvaFilesOf(ags); let got = 0, total = 0;
  fs.forEach((f) => { const t = (XVA.files[f] || {}).bytes || 0; total += t; got += Math.min(t || Infinity, XVA.got[f] || 0); });
  const ready = ags.filter((a) => XVA.kits[a]).length;
  return { ready, total: ags.length, bytes: got, totalBytes: total, done: ready === ags.length, frac: ags.length ? (ready === ags.length ? 1 : Math.min(.99, total ? got / total : ready / ags.length)) : 1 };
}
// Resolves once every listed agent (default: all twelve) has its real model; onProgress gets xvAgentProgress().
function xvAgentsReady(ags, onProgress) {
  ags = (ags && ags.length ? ags : xvaAll()).map((a) => xvAgentName(a)).filter((a, i, l) => l.indexOf(a) === i);
  const tick = () => { if (onProgress) onProgress(xvAgentProgress(ags)); }; XVA.subs.push(tick); tick();
  return Promise.all(ags.map(xvAgentLoad)).then(() => { tick(); return ags.map((a) => XVA.kits[a]); }).finally(() => { const i = XVA.subs.indexOf(tick); if (i >= 0) XVA.subs.splice(i, 1); });
}
// Lobby boot: every agent file downloads in parallel right away; kits are then built one at a time, the last pick first.
function xvPreloadAgents(first) {
  if (XVA.started) return; XVA.started = true;
  const all = xvaAll(), lead = first && all.indexOf(first) >= 0 ? first : 'Jett', order = [lead].concat(all.filter((a) => a !== lead));
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
  const head = xvaFilesOf([lead]), rest = xvaFilesOf(order.slice(1)).filter((f) => head.indexOf(f) < 0);
  // The lobby's agent gets the whole pipe first; the other eleven then download in parallel while it is built.
  Promise.all(head.map((f) => xvaFetch(f).catch(() => {}))).then(() => rest.forEach((f) => { xvaFetch(f).catch(() => {}); }));
  order.reduce((p, a) => p.then(() => xvAgentLoad(a).catch(() => {})), Promise.resolve());
}
// Progress label over a preview canvas while its agent's real model is still on the way.
function xvAgentWaitLabel(cv) {
  if (!cv || !cv.parentNode) return () => {};
  let el = cv.parentNode.querySelector(':scope > .xv-wait');
  if (!el) { el = document.createElement('div'); el.className = 'xv-wait'; el.setAttribute('role', 'status'); el.style.cssText = 'position:absolute;left:0;right:0;bottom:12%;text-align:center;pointer-events:none;font:600 12px/1.4 system-ui,sans-serif;letter-spacing:.14em;color:rgba(236,232,225,.85);text-shadow:0 1px 3px #000'; if (getComputedStyle(cv.parentNode).position === 'static') cv.parentNode.style.position = 'relative'; cv.parentNode.appendChild(el); }
  let sub = null;
  return (ag) => {
    if (sub) { const i = XVA.subs.indexOf(sub); if (i >= 0) XVA.subs.splice(i, 1); sub = null; }
    if (!ag || XVA.kits[ag]) { el.style.display = 'none'; return; }
    sub = () => { const p = xvAgentProgress([ag]); el.textContent = 'LOADING ' + String(ag).toUpperCase() + ' ' + Math.round(p.frac * 100) + '%'; if (p.done) el.style.display = 'none'; };
    XVA.subs.push(sub); el.style.display = 'block'; sub();
  };
}
// perf (character draw calls): agent meshes were frustumCulled=false, so every unit's 2-6 skinned meshes were drawn
// even behind the camera. Each skinned geometry gets one cull sphere, measured once from the skinned idle pose and
// padded to the full idle diagonal OF THE WHOLE RIG (covers crouch, aim, reach, a falling corpse); corpses turn culling
// back off in xDie. Same sphere on the geometry (three r149) and on the mesh (r151+ SkinnedMesh.boundingSphere).
// hk-30: the sphere was per mesh, padded only to that mesh's own diagonal, so a small piece that rides on a limb (Reyna's
// CS_Vampire_S0_Skelmeshmd, r 0.11 m) left it by 1.7x its radius while running / reloading and was culled while on screen
// (browser perf_cull4: pop at 3 m). Every mesh of the rig now shares the rig's idle box: centre and full diagonal, mapped
// into each mesh's own space.
function xvCull(list) { const v = new THREE.Vector3(), out = [], sk = [];
  for (const o of list) { if (!o.isSkinnedMesh) continue; const g = o.geometry, pos = g && g.attributes.position, bt = o.applyBoneTransform || o.boneTransform; if (!pos || !bt) continue; sk.push([o, g, pos, bt]); }
  if (sk.some(([, g]) => !g.userData.xvCull)) { const W = new THREE.Box3();
    for (const [o, , pos, bt] of sk) { const n = pos.count, st = Math.max(1, Math.floor(n / 1500)); for (let i = 0; i < n; i += st) { v.fromBufferAttribute(pos, i); bt.call(o, i, v); v.applyMatrix4(o.matrixWorld); if (Number.isFinite(v.x + v.y + v.z)) W.expandByPoint(v); } }
    if (!W.isEmpty()) { const c = W.getCenter(new THREE.Vector3()), r = W.getSize(new THREE.Vector3()).length(), inv = new THREE.Matrix4();
      for (const [o, g] of sk) if (!g.userData.xvCull) { inv.copy(o.matrixWorld).invert(); const k = Math.max(1e-9, o.matrixWorld.getMaxScaleOnAxis()); g.userData.xvCull = new THREE.Sphere(c.clone().applyMatrix4(inv), r / k); } } }
  for (const [o, g] of sk) { const s = g.userData.xvCull; if (!s) continue;
    g.boundingSphere = s.clone(); if ('boundingSphere' in o) o.boundingSphere = s.clone(); o.frustumCulled = true; out.push(o); }
  return out; }
// Skinned meshes of one agent that ride the same bones with bit-identical inverse bind matrices share one Skeleton (user: "fps
// 60 -> 20 when I meet many enemies"). SkeletonUtils.clone gives every mesh its own copy, so the renderer rebuilt the same
// bone matrices and uploaded the same bone texture (64 x 64 RGBA float, 64 KB) once per mesh per frame: 3 times for most
// agents. Shared, it does it once; each mesh still has its own bind matrix, and its bone matrices hold the same floats
// (work/test_pose_equivalence.cjs compares every mesh's bone matrices with the unshared rig).
function xvShareSkeletons(sc) {
  const list = []; sc.traverse((o) => { if (o.isSkinnedMesh && o.skeleton) list.push(o); });
  const same = (a, b) => { if (a === b) return true; if (a.bones.length !== b.bones.length || a.boneInverses.length !== a.bones.length || b.boneInverses.length !== b.bones.length) return false;
    for (let i = 0; i < a.bones.length; i++) { if (a.bones[i] !== b.bones[i]) return false; const e = a.boneInverses[i].elements, f = b.boneInverses[i].elements; for (let k = 0; k < 16; k++) { const x = e[k], y = f[k]; if (x !== y || (x === 0 && 1 / x !== 1 / y)) return false; } }
    return true; };
  const kept = []; let n = 0;
  for (const o of list) { const k = kept.find((s) => same(s, o.skeleton)); if (k) { if (k !== o.skeleton) { o.skeleton = k; n++; } } else kept.push(o.skeleton); }
  return n;
}
// Round-end lane: the M-independent half of an agent rig build (clone, materials, mixer + actions, first pose), so the next
// round's rigs can be built during the 7 s post-round phase (xvPrep, one per frame) instead of ~10 at once on the
// round-start frame (Chromium: 35-45 ms of a 100-140 ms frame). xvAgent takes a prepared rig for the same kit and rim
// colour when the unit's root is fresh (no parent: the same world matrices as a build there), else builds one the same way.
const XVP = new Map(); // kit -> rim -> prepared rig (one each)
function xvRig(kit, rim, prep) {
  const sc = THREE.SkeletonUtils.clone(kit.gl.scene), wr = new THREE.Group(); wr.name = 'valorant-agent'; wr.add(sc); xvShareSkeletons(sc);
  sc.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(sc), scale = 1.92 / (bx.max.y - bx.min.y) * (kit.slug === 'yoru' ? 1.07 : 1) /* Yoru's glb is proportioned short: his head sat 0.112 m under the server head hitbox; x1.07 puts it on it (third-person rig only) */; wr.scale.setScalar(scale); wr.position.y = -bx.min.y * scale;
  const mats = new Map(), list = [], order = [], syms = []; sc.traverse((o) => { if (!o.isMesh) return; const sym = /^CS_Pine_Sym_/.test(o.name); /* Veto's glb carries a second full-body mesh (the Evolution symbiote form): hidden always, it overlapped the base body (z-fighting black/cyan shell); xvEvoSet shows it ONLY while his Evolution runs, with the base body hidden */ if (sym) syms.push(o); o.castShadow = !sym; o.frustumCulled = false; list.push(o); o.raycast = XNR; o.geometry.userData.shared = true;
    const mat = (s) => { if (!mats.has(s)) { const m = new THREE.MeshLambertMaterial({ name:s.name, color:s.color, map:s.map, side:THREE.DoubleSide, transparent:s.transparent, alphaTest:s.alphaTest }); m.userData.agent = 1; xRimM(m, rim, null); mats.set(s,m); order.push(m); } return mats.get(s); }; o.material = Array.isArray(o.material) ? o.material.map(mat) : mat(o.material); if (sym) o.visible = false;
  });
  const mx = new THREE.AnimationMixer(sc), bone = (n) => sc.getObjectByName(n), X = {mx,a:{},w:{},ub:1,nativeContact:true,sc,b:{pelvis:bone('Pelvis'),spine_01:bone('Spine1'),spine_02:bone('Spine2'),spine_03:bone('Spine3'),spine_04:bone('Spine4')},cs:bone('Splitter'),cb:0,yaw:0,pit:0,sn:0,shots:0,hp:null,uo:null,ut:0,lo:null,lt:0,air:false,py:null,px:null,pz:null,cur:'idle',ad:{}};
  const mk = (n,set,once) => { const c = kit[set][XUB_ST[n]], a = mx.clipAction(c); if (once) { a.setLoop(THREE.LoopOnce,1); a.clampWhenFinished = true; } X.a[n] = a; X.ak = null; X.w[n] = 0; };
  XUB_LO.forEach((n) => mk(n,'L',n==='jump'||n==='land')); XUB_UPN.forEach((n) => mk(n,'U',n==='reload'||n==='cast'||n==='throw')); XUB_FU.forEach((n) => mk(n,'C',n!=='plant'));
  [['fire','Pistol_Shoot'],['hit','Hit_Chest'],['hitHead','Hit_Head']].forEach(([n,c]) => { const a=mx.clipAction(kit.A[c]); a.blendMode=THREE.AdditiveAnimationBlendMode; a.setLoop(THREE.LoopOnce,1); X.ad[n]=a; });
  X.a.idle.play(); X.a.aim.play(); X.w.idle = X.w.aim = 1; mx.update(.01); xUbCarry(X);
  X.sym = syms; X.baseM = list.filter((o) => syms.indexOf(o) < 0);
  const P = { sc, wr, bx, X, mats: order, list, cull: null };
  if (prep) { wr.updateMatrixWorld(true); P.cull = xvCull(list); // = the fresh unit root (identity, no parent) a build at the round start sits in
    try { renderer.compile(wr, camera, scene); } catch (e) {} } // programs looked up now, not on the round-start frame (same materials, same scene lights / fog)
  return P;
}
// Veto Evolution (ult, wiki Evolution): his body becomes the symbiote form for the duration. Visibility rule: the symbiote meshes show
// ONLY while M.sx.evoOn, and then the base body meshes are hidden (never both); it ends at expiry (M.evoEnd, Date.now ms), death, or a fresh rig.
function xvEvoSet(M, on) { const X = M && M.sx; if (!X || !X.sym || !X.sym.length) return false; on = !!on; if (X.evoOn === on) return on; X.evoOn = on;
  for (const o of X.sym) { o.visible = on; o.castShadow = on; } for (const o of X.baseM) { o.visible = !on; o.castShadow = !on; } return on; }
function xvEvoStart(M, secs) { if (!M || !M.sx || M.dead) return false; M.evoEnd = Date.now() + secs * 1000; return xvEvoSet(M, true); }
if (typeof xUbPre === 'function' && typeof xUbDead === 'function') {const pre = xUbPre, dead = xUbDead; xUbPre = function(M) { const X = M && M.sx; if (X && X.evoOn && (M.dead || Date.now() > M.evoEnd)) xvEvoSet(M, false); return pre(M); };
 xUbDead = function(M, d) { const X = M && M.sx; if (X && X.evoOn) xvEvoSet(M, false); return dead(M, d); }; }
function xvTake(kit, rim) { const m = XVP.get(kit), P = m && m.get(rim); if (!P) return null; m.delete(rim); return P; }
function xvPrep() { // one rig a frame for the units the next round respawns (same names -> same agent kits and team rim colours)
  const L = allies.concat(bots); for (let i = 0; i < L.length; i++) { const b = L[i], ag = xvAgentName(b.name), kit = XVA.kits[ag], rim = (b.g && b.g.userData.tm) || 0xff4655; if (!kit) continue;
    let m = XVP.get(kit); if (!m) XVP.set(kit, m = new Map()); if (m.has(rim)) continue; m.set(rim, xvRig(kit, rim, true)); return; }
  const want = {}; for (let i = 0; i < L.length; i++) { const w = xWeapOf(L[i]), k = XGB[w] ? w : "Vandal"; want[k] = (want[k] || 0) + 1; } // their weapons now (the likeliest next round); a miss builds as before
  for (const k in want) { if (typeof XGM === "undefined" || !XGM || !XGM.T[k]) continue; const q = XGP[k] || (XGP[k] = []); if (q.length < want[k]) { q.push(xGun(k, true)); return; } } }
function xvAgent(M, kit) {
  XUB.up ||= new THREE.Vector3(0,1,0); XUB.rt ||= new THREE.Vector3(1,0,0);
  if (M.dead || M.valorant) return;
  // Detach the held weapon before removing the previous rig.
  if (M.gun && M.gun.parent) { M.m.add(M.gun); M.gun.position.set(-.1, 1.22, .32); }
  if (M.sx && M.sx.sc && M.sx.sc.parent) M.m.remove(M.sx.sc.parent);
  const old = XSOL.mx.indexOf(M); if (old >= 0) XSOL.mx.splice(old, 1);
  const P = (!M.m.parent && xvTake(kit, M.rim)) || xvRig(kit, M.rim, false), sc = P.sc, wr = P.wr, bx = P.bx, X = P.X, bone = (n) => sc.getObjectByName(n);
  const inGun = (o) => { for (let p = o; p; p = p.parent) if (p === M.gun) return true; return false; };
  M.m.traverse((o) => { if (o.isMesh && o !== M.ring && !inGun(o)) o.visible = false; });
  for (const m of P.mats) M.mats.push(m); M.m.add(wr);
  M.m.updateMatrixWorld(true); X.cull = P.cull || xvCull(P.list);
  const hand = bone('R_Hand'); if (hand && M.gun) { const hold = new THREE.Group(), p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3(); new THREE.Matrix4().copy(M.m.matrixWorld).invert().multiply(hand.matrixWorld).decompose(p,q,s); hold.quaternion.copy(q.invert()); hold.scale.set(1/s.x,1/s.y,1/s.z); hand.add(hold); hold.add(M.gun); M.gun.position.set(0,0,.03); M.gun.rotation.set(0,Math.PI,0); M.weaponHolder=hold; } // gun models are authored muzzle -Z: PI faces the muzzle the way the character looks
  X.contactRoot=wr;X.contactLift=kit.contactLift;X.contactProbes=kit.contactProbes.map(p=>({o:sc.getObjectByName(p.mesh),indices:p.indices})).filter(p=>p.o&&p.o.isSkinnedMesh);X.contactV=new THREE.Vector3();X.contactInv=new THREE.Matrix4();X.contactShift=new THREE.Vector3();X.contactScale=new THREE.Vector3();X.contactFloor=bx.min.y;X.acts=X.a; M.ub=1; M.sx=X; M.valorant=1; M.xAt=[]; M.solOwn=()=>{M.solOwn=null;}; XSOL.mx.push(M);
  if (M.xvWait) { M.xvWait = 0; if (M.gun) M.gun.visible = true; } // the weapon waited, hidden, for the body
}
// #11: no stand-in bodies. An agent whose kit is in memory gets its real rig immediately; otherwise it stays
// invisible (weapon hidden too) until the kit arrives. Match loading waits on xvAgentsReady, so this is rare.
function xvAttach(M) {
  if (!M || M.valorant) return M; const ag = xvAgentName(M.nm), kit = XVA.kits[ag];
  if (kit) { xvAgent(M, kit); return M; }
  M.xvWait = 1; if (M.gun) M.gun.visible = false; xvAgentLoad(ag).then((k) => xvAgent(M, k)).catch(() => {}); return M;
}
{const create=xAgent;xAgent=function(){return xvAttach(create.apply(this,arguments));};}
// Correct the blended support-foot height after the mixer. The retargeted jog has a pronounced flight
// (over 8 cm), which looks like repeated hopping at tactical run speeds. Keep at most 2 cm of
// grounded stride lift. Airborne it only keeps the feet out of the floor: the Jump_Loop tuck hangs one foot ~12 cm below
// the capsule bottom, which snapped the body up that much on the landing frame; in the last few cm of a fall (X.airH: height
// over the floor, from xUbAnim) the body is lifted just enough that its lowest point meets the floor. Higher, no correction. The shift moves
// the rig wrapper (all skin influences together) so helper-bone weights cannot leave a foot floating;
// older stub rigs fall back to Splitter or pelvis.
{const pre=xUbPre,post=xUbPost;xUbPre=function(M){const X=M.sx;if(X){X.mwOk=false;if(X.contactRestore){(X.contactRoot||X.cs||X.b.pelvis).position.copy(X.contactRestore);X.contactRestore=null;}}return pre(M);};xUbPost=function(M){post(M);const X=M.sx;if(!X||!X.nativeContact||X.dd||M.dead||X.lo||(X.w.plant||0)>.01||!X.contactProbes.length)return;xvContactPass(M,X);const v=X.contactV,inv=X.contactInv.copy(X.sc.matrixWorld).invert();let low=Infinity;for(const {o,indices}of X.contactProbes){for(const i of indices){v.fromBufferAttribute(o.geometry.attributes.position,i);o.boneTransform(i,v);v.applyMatrix4(o.matrixWorld).applyMatrix4(inv);low=Math.min(low,v.y);}}let lift=0;const c=X.contactLift,a=X.a.run;if(c&&a&&(X.w.run||0)>.001){const t=a.time%c.times[c.times.length-1];let i=0;while(i<c.times.length-2&&c.times[i+1]<t)i++;const f=(t-c.times[i])/Math.max(.00001,c.times[i+1]-c.times[i]);lift=Math.min(.02,Math.max(0,(c.values[i]*(1-f)+c.values[i+1]*f)*.15))*(X.w.run||0);}let dy=X.contactFloor+lift-low;if(X.air)dy-=(X.airH||0)/Math.max(1e-6,X.sc.getWorldScale(X.contactScale).y);if(!Number.isFinite(dy)||Math.abs(dy)>.5||X.air&&dy<=0)return;X.contactRestore=(X.contactRestoreV||(X.contactRestoreV=new THREE.Vector3())).copy((X.contactRoot||X.cs||X.b.pelvis).position);(X.contactRoot||X.cs||X.b.pelvis).getWorldPosition(v);const shift=X.contactShift.set(0,1,0).transformDirection(X.sc.matrixWorld).multiplyScalar(Math.abs(dy)*X.sc.getWorldScale(X.contactScale).y);if(dy<0)shift.negate();v.add(shift);(X.contactRoot||X.cs||X.b.pelvis).position.copy((X.contactRoot||X.cs||X.b.pelvis).parent.worldToLocal(v));M.m.updateMatrixWorld(true);X.mwOk=true;};}
// Pose matrix reuse (user, 28 Oct 2026: "fps 60 -> 20 when I meet many enemies"). Each pose follow-up used to bring the agent's
// whole tree up to date again (contact probe, crouch IK, every bone chain the grip IK read: ~2.2k node updates per agent per
// frame on a ~280-node rig). Now, with the same floats everywhere (work/test_pose_equivalence.cjs):
//  - the contact probe reads only its probe vertices' weighted bones, their meshes, the skin root and the contact root: it
//    updates just those nodes and their ancestors in the tree, parents first, as M.m.updateMatrixWorld(true) would
//    (xvContactPass); skinning reads bone.matrixWorld (three's boneTransform), so it no longer runs skeleton.update() (the
//    renderer rebuilds the bone matrices for its frame anyway);
//  - X.mwOk: true while the whole tree is current relative to M.m.parent's world matrix and nothing has moved since (set
//    after a whole-tree pass, cleared in xUbPre and before any write that is not followed by a subtree update). The
//    crouch IK skips its own pass when it is set, and the weapon grip (work/grip_runtime.js XGRIP.cur) reads world matrices
//    directly instead of walking bone chains when it is set and xvFresh(M.m) holds.
var XVF = { a: [], m: null, l: null, v: null };
// true when each ancestor a chain walk from o refreshes (updateWorldMatrix(true, false): parents while matrixWorldAutoUpdate)
// already holds exactly the world matrix the walk would compute (same floats, sign of zero included)
function xvFresh(o) {
  const a = XVF.a, m = XVF.m || (XVF.m = new THREE.Matrix4()), l = XVF.l || (XVF.l = new THREE.Matrix4()); let n = 0;
  for (let p = o.parent; p !== null && p.matrixWorldAutoUpdate === true; p = p.parent) a[n++] = p;
  for (let i = n - 1; i >= 0; i--) {
    const p = a[i], L = p.matrixAutoUpdate ? l.compose(p.position, p.quaternion, p.scale) : p.matrix, W = p.parent === null ? L : m.multiplyMatrices(p.parent.matrixWorld, L), e = W.elements, f = p.matrixWorld.elements;
    for (let k = 0; k < 16; k++) { const x = e[k], y = f[k]; if (x !== y || (x === 0 && 1 / x !== 1 / y)) { for (let j = 0; j < n; j++) a[j] = null; return false; } }
  }
  for (let j = 0; j < n; j++) a[j] = null; return true;
}
// three's own updateMatrixWorld on Object3D, or SkinnedMesh's (which re-inverts the bind matrix): nodes xvContactPass can mirror
function xvPlainNode(o) { let p = Object.getPrototypeOf(o); while (p && !Object.prototype.hasOwnProperty.call(p, 'updateMatrixWorld')) p = Object.getPrototypeOf(p); return !!p && !Object.prototype.hasOwnProperty.call(o, 'updateMatrixWorld') && (Object.prototype.hasOwnProperty.call(p, 'traverse') || (o.isSkinnedMesh === true && Object.prototype.hasOwnProperty.call(p, 'bind'))); }
// the nodes the contact probe reads, with their ancestors up to M.m, parents first; null if any of them is outside M.m or not plain
function xvContactNodes(M, X) {
  const set = new Set(), w = XVF.v || (XVF.v = new THREE.Vector4()), i4 = new THREE.Vector4();
  const add = (o) => { const up = []; for (let n = o; n; n = n.parent) { up.push(n); if (n === M.m) break; } if (up[up.length - 1] !== M.m) return false; for (const n of up) set.add(n); return true; };
  let ok = add(X.sc) && add(X.contactRoot || X.cs || X.b.pelvis);
  for (const { o, indices } of X.contactProbes) {
    ok = ok && add(o); const G = o.geometry, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, bones = o.skeleton && o.skeleton.bones; if (!si || !sw || !bones) return null;
    for (const i of indices) { w.fromBufferAttribute(sw, i); i4.fromBufferAttribute(si, i); for (let k = 0; k < 4; k++) if (w.getComponent(k) !== 0) { const b = bones[i4.getComponent(k)]; ok = ok && !!b && add(b); } }
  }
  if (!ok) return null; const out = [...set]; if (!out.every(xvPlainNode)) return null;
  const depth = (n) => { let d = 0; for (; n !== M.m; n = n.parent) d++; return d; }, D = new Map(out.map((n) => [n, depth(n)]));
  return out.sort((a, b) => D.get(a) - D.get(b));
}
// M.m.updateMatrixWorld(true), for the nodes the contact probe reads (the rest of the tree is brought up to date right after the
// shift, or by the crouch IK's pass)
function xvContactPass(M, X) {
  if (X.contactNodes === undefined) X.contactNodes = xvContactNodes(M, X);
  const L = X.contactNodes; if (L === null) { M.m.updateMatrixWorld(true); X.mwOk = true; return; }
  for (let i = 0; i < L.length; i++) { const n = L[i];
    if (n.matrixAutoUpdate) n.updateMatrix();
    if (n.parent === null) n.matrixWorld.copy(n.matrix); else n.matrixWorld.multiplyMatrices(n.parent.matrixWorld, n.matrix);
    n.matrixWorldNeedsUpdate = false;
    if (n.isSkinnedMesh === true) { if (n.bindMode === 'attached') n.bindMatrixInverse.copy(n.matrixWorld).invert(); else if (n.bindMode === 'detached') n.bindMatrixInverse.copy(n.bindMatrix).invert(); }
  }
}
// Native first-person rigs and their matching weapon animation clips. The virtual source camera faces +X.
function xvFPPlay(F, kind, time) {
  const key = kind === 'idle' ? 'Idle' : kind.charAt(0).toUpperCase()+kind.slice(1), a = F.entries.find((e)=>e.Translatable === key) || F.entries.find((e)=>e.Translatable.startsWith(key));
  if (!a) return;
  if (F.kind !== kind) { F.am.stopAllAction(); F.gm.stopAllAction(); const ac=F.ac[a.Name],gc=F.gc[a.WeaponAnimName || 'Idle']; if(ac)ac.reset().play(); if(gc)gc.reset().play(); F.kind=kind; F.action=ac; F.gaction=gc; F.age=0; }
  if (time != null) { if(F.action) F.action.time = Math.min(F.action.getClip().duration-.001,Math.max(0,time)*F.action.getClip().duration); if(F.gaction) F.gaction.time = Math.min(F.gaction.getClip().duration-.001,Math.max(0,time)*F.gaction.getClip().duration); F.am.update(0); F.gm.update(0); }
}
function xvFPArmsOv(ag){return typeof xvFPArmsOverride==='function'?xvFPArmsOverride(ag):null;}
function xvFPKey(ag,w){const s=typeof xskGet==='function'?xskGet(w):'standard',o=xvFPArmsOv(ag);return ag+'|'+w+(s==='standard'?'':'|'+s)+(o?'|'+o:'');}
// The assets one native rig is built from: the skin's metadata, the agent's -fp arms, the weapon glTF and the weapon's FP_ / GN_
// animation files (all through xvLoad's cache). Shared by xvFPLoad (build) and xvFPPreload (loading gate).
function xvFPData(ag,w) {
  const skin=typeof xskGet==='function'?xskGet(w):'standard',asset=typeof xskAsset==='function'?xskAsset(w,skin):null;
  return (asset?xskModelData(asset):Promise.resolve(null)).then(meta=>{
  const slug=asset?asset.model:(w==='Knife'?'melee':w.toLowerCase()), cfg=meta?meta.fp:XV.config.weaponAnimations && XV.config.weaponAnimations[slug]; if(!cfg || !cfg.WEAPONS_ANIMS_JSON) return Promise.reject(new Error('No native animation set for '+w));
  const entries=cfg.WEAPONS_ANIMS_JSON.Animations, files=[...new Set(entries.concat(cfg.MODEL_HELD_JSON.Animations||[]).filter(a=>a.File).map(a=>a.File))];
  return Promise.all([xvLoad(xvFPArmsOv(ag)||(xvaSlug(ag)+'-fp')),xvLoad(slug),...files.map(f=>xvLoad('animations/'+f))]).then(([arms,weapon,...anims])=>({skin,cfg,entries,files,arms,weapon,anims}));
  });
}
function xvFPLoad(ag,w) {
  return xvFPData(ag,w).then(({skin,cfg,entries,files,arms,weapon,anims})=>{
    const sc=THREE.SkeletonUtils.clone(arms.scene), ws=THREE.SkeletonUtils.clone(weapon.scene), holder=sc.getObjectByName((cfg.MODEL_HELD_JSON.Settings.FP||{}).Bone||'R_WeaponMaster'); if(!holder)throw new Error('weapon attachment missing');
    xvConstraints(ws,cfg.MODEL_HELD_JSON,true); xvShareSkeletons(ws); xvShareSkeletons(sc); holder.add(ws); const rot=(cfg.MODEL_HELD_JSON.Settings.FP||{}).Rotation||{X:0,Y:90,Z:0}; ws.rotation.set(rot.X*Math.PI/180,rot.Y*Math.PI/180,rot.Z*Math.PI/180);
    const root=new THREE.Group();root.name='valorant-viewmodel';root.add(sc);root.rotation.y=Math.PI/2;
    sc.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=o.receiveShadow=false;o.raycast=XNR;o.renderOrder=10;let weaponMesh=false;for(let p=o;p;p=p.parent)if(p===ws)weaponMesh=true;const conv=m=>weaponMesh?xvFPEnvMat(m.clone()):new THREE.MeshLambertMaterial({name:m.name,color:m.color,map:m.map,side:THREE.DoubleSide});o.material=Array.isArray(o.material)?o.material.map(conv):conv(o.material);}});
    const am=new THREE.AnimationMixer(sc),gm=new THREE.AnimationMixer(ws),ac={},gc={};const fclips=anims.filter((g,i)=>/^FP_/.test(files[i])).flatMap(g=>g.animations),gclips=weapon.animations.concat(anims.filter((g,i)=>/^GN_/.test(files[i])).flatMap(g=>g.animations));
    fclips.forEach(c=>ac[c.name]=am.clipAction(c));gclips.forEach(c=>gc[c.name]=gm.clipAction(c));
    /* Blender export suffix: Wasteland Spectre's Equip is stored as 'GN_Core_MP5_S0_Equip.001' - alias it to the name the animation set asks for. */for(const[m,t]of[[ac,fclips],[gc,gclips]])for(const c of t){const n=c.name.replace(/\.\d{3}$/,'');if(n!==c.name&&!m[n])m[n]=m[c.name];}
    const F={root,sc,ws,am,gm,ac,gc,entries,ag,w,skin,ov:xvFPArmsOv(ag),kind:null,age:0};xvFPPlay(F,'idle');am.update(0);gm.update(0);sc.updateMatrixWorld(true);
    const cam=sc.getObjectByName('Camera');const pos=cam?cam.getWorldPosition(new THREE.Vector3()):new THREE.Vector3(0,1.67,0);root.position.copy(pos).negate();F.origin=root.position.clone();xvFPPlay(F,'equip');return F;
  });
}
function xvFPClear(F){if(!F)return;if(F.root.parent)F.root.parent.remove(F.root);F.am.stopAllAction();F.gm.stopAllAction();F.root.traverse(o=>{if(o.isMesh)[].concat(o.material||[]).forEach(m=>m.dispose());});}
// Built viewmodels are kept per agent|weapon (a few, most recent last) so swapping back is instant and replays the
// authored equip; the agent's knife, Classic and current weapon are warmed as soon as a match is running.
var XVFP={max:6,c:new Map(),warm:''};
// Viewmodel reflections: the weapon materials are fully metallic (valorant skins: metalness 1, normal + emissive maps) and the match scene has no
// environment, so every metal read as flat black. One small PMREM "bright room" (sky gradient + three soft panels) lights their reflections.
var XVENV={t:null,tried:false};
function xvFPEnvTex(){if(XVENV.t||XVENV.tried)return XVENV.t;XVENV.tried=true;try{if(typeof renderer==='undefined'||!renderer||typeof THREE.PMREMGenerator!=='function')return null;const es=new THREE.Scene(),g=new THREE.SphereGeometry(10,24,12),cols=[],c=new THREE.Color(),pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){const y=pos.getY(i)/10;c.setRGB(.22,.25,.3).lerp(new THREE.Color(.95,.97,1),Math.max(0,y)*.9+.1);cols.push(c.r,c.g,c.b);}
 g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));es.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
 const panel=(x,y,z,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(4,2.5),new THREE.MeshBasicMaterial({color:new THREE.Color(k,k,k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m);};
 panel(4,5,6,3);panel(-6,2,2,1.6);panel(0,-4,-6,.8);
 const pm=new THREE.PMREMGenerator(renderer);XVENV.t=pm.fromScene(es,.04).texture;pm.dispose();es.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}catch(e){}
 return XVENV.t;}
function xvFPEnvMat(m){try{if(m&&m.isMeshStandardMaterial&&!m.transparent&&!m.alphaTest&&!m.alphaMap&&!m.vertexColors&&!/glass|reddot|reflex|lens/i.test(m.name||'')){/* glass keeps its pre-linked program: an env variant of it would link at the first draw (test_gun_draw_warm) */const t=xvFPEnvTex();if(t){m.envMap=t;m.envMapIntensity=m.metalness>0?.9:.35;m.needsUpdate=true;}}}catch(e){}return m;}
function xvFPGet(ag,w){const key=xvFPKey(ag,w),ov=xvFPArmsOv(ag),F=XVFP.c.get(key);if(F){XVFP.c.delete(key);XVFP.c.set(key,F);return Promise.resolve(F);}
  if(XVFP.c.has(key+'#'))return XVFP.c.get(key+'#');
  const P=xvFPLoad(ag,w).then(F=>{XVFP.c.delete(key+'#');if(xvFPArmsOv(ag)!==ov){xvFPClear(F);return F;}for(const k of XVFP.c.keys())if(!k.endsWith('#')&&k.split('|')[0]!==ag&&XVFP.c.get(k)!==XV.fp){xvFPClear(XVFP.c.get(k));XVFP.c.delete(k);}
    XVFP.c.set(key,F);const done=[...XVFP.c.keys()].filter(k=>!k.endsWith('#'));while(done.length>XVFP.max){const k=done.shift(),o=XVFP.c.get(k);if(o===XV.fp)continue;xvFPClear(o);XVFP.c.delete(k);}return F;},e=>{XVFP.c.delete(key+'#');throw e;});
  XVFP.c.set(key+'#',P);return P;}
// A rig already built for agent|weapon (this cache, or the feel pass's prefetch cache VF_RIGS), else null: usable this tick.
function xvFPPeek(ag,w){const key=xvFPKey(ag,w),F=XVFP.c.get(key)||(typeof VF_RIGS!=='undefined'&&VF_RIGS.get(key));return F&&F.root?F:null;}
function xvFPSwap(F){if(XV.fp&&XV.fp!==F&&XV.fp.root.parent)XV.fp.root.parent.remove(XV.fp.root);XV.fp=F;F.kind=null;F.age=0;xvFPPlay(F,'equip');camera.add(F.root);}
function xvFPWarm(ag,w){const id=xvFPKey(ag,w);if(XVFP.warm===id)return;XVFP.warm=id;for(const x of [w,'Knife','Classic']){const key=xvFPKey(ag,x);if(!XV.failures[key])xvFPGet(ag,x).catch(e=>{XV.failures[key]=String(e);});}}
// First draw of a newly bought / swapped-to gun (gundraw, 2026-10-30): only the held weapon, the knife and the Classic were
// loaded at match start (xvFPWarm), so the first buy of any other gun loaded and parsed its FP_ / GN_ animation files
// mid-round (GLTFLoader builds every keyframe track on the main thread: 70-200 ms CPU per gun in the node harness) and the
// frame after its rig was built uploaded the weapon's skinned geometry and linked its viewmodel-pass program (Phantom: its
// red-dot sight). The loading gate (xMatchLoad) runs xvFPPreload behind the overlay: every gun this mode can hold has its
// rig assets in xvLoad's cache, and each weapon model is queued for one viewmodel-pass warm draw (vfWarm / vfWarmFlush: its
// geometry, textures and programs, shared with every rig cloned from it). A buy / swap then only clones the rig (a few
// ms). No rig is built here (the rig caches keep their sizes and evictions); nothing is made outside the loaders.
function xvPhone(){try{return (typeof xLowDev!=='undefined'&&xLowDev)||(typeof nmIOSWebKit==='function'&&nmIOSWebKit());}catch(e){return false;}} // phones / iOS: the loading gate holds back what it can load on demand (iOS kills the page past ~1.5 GB)
function xvFPList(){const L=[];if(mode==='five'&&typeof BUY!=='undefined'&&!xvPhone()){for(const c of BUY)for(const it of c[1])if(it.length===2&&WEAP[it[0]])L.push(it[0]);}else L.push(fpaWeap(),'Classic');if(xvPhone()){L.push(fpaWeap(),'Classic');}L.push('Knife');return [...new Set(L)];}
function xvFPPreload(onProgress){const ag=(J&&J.pick)||'Jett',L=xvFPList(),total=L.length;let i=0,done=0;
  const one=()=>{if(i>=L.length)return Promise.resolve();const w=L[i++];let P;try{P=xvFPData(ag,w);}catch(e){P=Promise.reject(e);} // a weapon with no skins-table entry would throw in xskAsset (Bandit / Warden did until lane-skins); skipped, never stalls the gate
    return P.then(D=>{if(typeof vfWarm==='function'&&D.weapon&&D.weapon.scene)vfWarm(null,{root:D.weapon.scene});},()=>{}).then(()=>{done++;if(onProgress)try{onProgress({done,total});}catch(e){}return one();});};
  // and each gun's third-person model (XGM.T: the template every agent's / dropped gun is cloned from, sharing its geometry):
  // a bot's first buy of a gun drew it for the first time mid-round (Ghost: 3 new geometries)
  return Promise.all([one(),one(),one()]).then(()=>{try{if(typeof vfWarm==='function'&&typeof XGM!=='undefined'&&XGM.rdy)for(const w of L)if(XGM.T[w])vfWarm(null,{root:XGM.T[w]});}catch(e){}return total;});} // three loads in flight at a time
// Late programs (gpu lane step 4, user 31 Oct 2026 "unplayable" lag): the held rigs (agent arms + gun, built by xvFPWarm once
// the match runs) landed after the gate's warm draw, so the first frames of the match linked their viewmodel-pass programs
// (real renderer probe: the held Classic's body / magazine / Tritium sights + the agent's FP arms). The loading gate builds
// them first (the same xvFPGet calls xvFPWarm makes, same keys and caches; xvFPWarm then finds them done) and its warm draw
// (xWarmShaders -> vfWarmFlush) draws them once in the viewmodel pass behind the overlay.
function xvFPRigs(){const ag=(J&&J.pick)||'Jett',w=fpaWeap();XVFP.warm=xvFPKey(ag,w);
  const af=(typeof xAfLoad==='function'&&running&&player&&typeof jOn==='function'&&jOn())?Promise.resolve(xAfLoad(ag)).then(R=>R&&R.warmP).catch(()=>null):null; // the ability rig (arms, props, ult gun) too: its first cast then uploads nothing
  const ph=xvPhone();const xr=(!ph&&typeof xrwKick==='function'&&typeof XRW_GUNS!=='undefined')?Object.keys(XRW_GUNS).map(g=>{try{xrwKick(g);}catch(e){}return XRWB.load[g];}):[]; // hitch 2f: the third-person reload rigs too (their parse + compile landed on the first frames after the gate, 1.2-1.9 s)
  const dw=(!ph&&typeof xDevWarm==='function'&&running&&typeof jOn==='function'&&jOn())?(()=>{try{return xDevWarm();}catch(e){return null;}})():null; // hitch P1: the roster's world devices (bots' first casts)
  return Promise.all([af,dw].concat(xr,[w,'Knife','Classic'].map(x=>{const key=xvFPKey(ag,x);if(XV.failures[key])return null;return xvFPGet(ag,x).catch(e=>{XV.failures[key]=String(e);});})));}
// Knife light swings run Valorant's looping three-swing combo (wiki Melee: "the primary slash has a three swing combo that
// loops"): the authored clips chain (Attack 1 ends with the hand out right, Attack 2 slashes back across to the left,
// Attack 3 returns right; each starts where the previous ends), so a swing within XVK.chain s of the previous light swing continues the combo,
// otherwise it restarts at Attack 1. A heavy swing resets it.
function xvKnCombo(F){const n=(typeof performance!=='undefined'?performance.now():Date.now())/1000,has=k=>F.entries.some(e=>e.Translatable==='Attack '+k);let max=1;while(max<3&&has(max+1))max++;
  F.kc=n-(F.kt||-1e9)<(typeof XVK!=='undefined'?XVK.chain:.65)&&F.kc?F.kc%max+1:1;F.kt=n;return 'attack '+F.kc;}
function xvFPTick(dt) {
  const kn=knife.visible, active=running && player && player.hp>0 && (gun.visible||kn) && !(typeof BC!=='undefined'&&(BC.vm||BC.cv)) && !J.dr && !(typeof XAF!=='undefined'&&XAF.on);
  const ag=(J&&J.pick)||'Jett',w=kn?'Knife':fpaWeap(),key=xvFPKey(ag,w);
  if(running)xvFPWarm(ag,kn?fpaWeap():w);
  // Weapon switch (user: "briefly shows the wrong gun"): a load still pending for a weapon the player has switched away
  // from is abandoned (it used to take the screen with its equip when it landed), and a rig already built (xvFPPeek) is
  // swapped in on this very tick, so the switch frame draws the new weapon's equip instead of a frame without it.
  if(XV.fpLoad&&XV.fpLoad!==key)XV.fpLoad=null;
  if(active && (!XV.fp||XV.fp.ag!==ag||XV.fp.w!==w||(XV.fp.skin||'standard')!==(typeof xskGet==='function'?xskGet(w):'standard')) && XV.fpLoad!==key && !XV.failures[key]){const R=xvFPPeek(ag,w);if(R){xvFPSwap(R);xvFPGet(ag,w).catch(()=>{});}else{XV.fpLoad=key;xvFPGet(ag,w).then(F=>{if(XV.fpLoad!==key)return;xvFPSwap(F);}).catch(e=>{XV.failures[key]=String(e);}).finally(()=>{if(XV.fpLoad===key)XV.fpLoad=null;});}}
  // Until the native rig for this agent|weapon is in, the primitive arms stay hidden (the native weapon model shows
  // alone); only a failed native load falls back to them.
  if(active&&!(XV.fp&&XV.fp.ag===ag&&XV.fp.w===w&&(XV.fp.skin||'standard')===(typeof xskGet==='function'?xskGet(w):'standard'))&&!XV.failures[key]){XV.waitFP=key;[VMA.R,VMA.L,KARM].forEach(o=>{if(o){XV.hidden.push([o,o.visible]);o.visible=false;}});}else XV.waitFP=null;
  const F=XV.fp,on=active&&F&&F.ag===ag&&F.w===w&&(F.skin||'standard')===(typeof xskGet==='function'?xskGet(w):'standard');if(F)F.root.visible=!!on;if(!on)return;
  const hide=o=>{if(!o)return;XV.hidden.push([o,o.visible]);o.visible=false;}; gun.children.forEach(c=>{if(c!==muzzle)hide(c);});knife.children.forEach(hide);[VMA.R,VMA.L,KARM].forEach(hide);
  if(kn&&kSwing>(F.lastSwing||0)+.05&&kHv)F.kt=-1e9;if(kn&&kSwing>(F.lastSwing||0)+.05)XV.event=kHv?'alt Attack':xvKnCombo(F);F.lastSwing=kSwing;
  const rp=mode==='duel'?(du.reload>0?1-du.reload/OP_RELOAD:-1):mode==='aim'?(AM.rl>0?1-AM.rl/WEAP[aimW()].rld:-1):reloading>0?1-reloading/xRT():-1;
  if(rp>=0){XV.event=null;xvFPPlay(F,'reload',rp);}else if(VM.ins>0&&F.kind!=='inspect')xvFPPlay(F,'inspect');else if(XV.event){F.kind=null;xvFPPlay(F,XV.event);XV.event=null;}else if(F.kind==='inspect'&&VM.ins<=0)xvFPPlay(F,'idle');else if(F.kind==='reload'||F.kind==='single Reload'||(F.kind!=='idle'&&F.age>(F.duration||(F.action?F.action.getClip().duration:.4))))xvFPPlay(F,'idle');
  /* Skin glow: the emissive parts of a skin (everything with an emissive map or colour) breathe slowly, like the lit trim of a VALORANT skin. */
  if(F.skin&&F.skin!=='standard'){if(!F.em){F.em=[];F.ws.traverse(o=>{if(o.isMesh)for(const m of(Array.isArray(o.material)?o.material:[o.material]))if(m&&m.isMeshStandardMaterial&&(m.emissiveMap||(m.emissive&&m.emissive.getHex()>0))&&!F.em.includes(m))F.em.push(m);});}
   const t=performance.now()/1000;F.em.forEach((m,i)=>{m.emissiveIntensity=1+.22*Math.sin(t*2.6+i*1.7)+.08*Math.sin(t*6.1+i);});}
  F.am.update(dt);F.gm.update(dt);if(rp>=0)xvFPPlay(F,'reload',rp);F.age+=dt;
  // Match the source's narrower viewmodel FOV while keeping the game's world-camera FOV.
  const s=Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/Math.tan(THREE.MathUtils.degToRad(43.383/2));F.root.scale.set(s,s,1);F.root.position.set(F.origin.x*s,F.origin.y*s,F.origin.z);F.root.position.y+=Math.sin(VM.bob||0)*.003*(1-xAD.k);
  // Align the authored optic socket to the camera's centre ray, in camera space.
  // Keep depth unchanged so zoom cannot pull the weapon through the near plane.
  // Looked up once per viewmodel while aiming (null cached: most guns have no optic socket), never a per-frame tree walk.
  if(xAD.k>0&&F.sight===undefined)F.sight=F.ws&&(F.ws.getObjectByName('ScopeTarget')||F.ws.getObjectByName('ScopeTargetSocket'))||null;
  const sight=F.sight;
  if(sight&&xAD.k>0){F.root.updateMatrixWorld(true);const q=F.sightPoint||(F.sightPoint=new THREE.Vector3());sight.getWorldPosition(q);camera.worldToLocal(q);F.root.position.x-=q.x*xAD.k;F.root.position.y-=q.y*xAD.k;}
}
{const fire=vmFire;vmFire=function(){const r=fire.apply(this,arguments);XV.event='fire';return r;};const tick=vmTick;vmTick=function(dt){(XV.hidden||[]).forEach(([o,v])=>o.visible=v);XV.hidden=[];tick(dt);try{xvFPTick(Math.min(.1,dt||.016));}catch(e){if(!XV.fpErr){XV.fpErr=String(e);console.warn('native viewmodel',e);}}};}
// Replace generic imported map props and box cover while retaining the existing collision/navigation layout.
function xvMapCover(g) {
  if(!g||g.userData.nativeMap||g.userData.xvCover)return;g.userData.xvCover=true;
  xvLoad('environment/cover').then(gl=>{
    const src=xvStatic(gl,null),b=new THREE.Box3().setFromObject(src),sz=b.getSize(new THREE.Vector3());
    const candidates=[];g.traverse(o=>{const p=o.geometry&&o.geometry.parameters;if(o.isMesh&&p&&p.width&&p.height&&p.depth&&p.height>=.8&&p.height<=3.3&&p.width>=.65&&p.depth>=.65&&p.width<=4&&p.depth<=4&&!xIsDyn(o,g))candidates.push(o);});
    candidates.forEach(o=>{const p=o.geometry.parameters,root=src.clone(true);root.position.set(-b.min.x,-b.min.y,-b.min.z);const fit=new THREE.Group();fit.name='valorant-cover';fit.add(root);fit.scale.set(p.width/sz.x,p.height/sz.y,p.depth/sz.z);fit.position.set(-p.width/2,-p.height/2,-p.depth/2);o.add(fit);o.material=new THREE.MeshBasicMaterial({visible:false});});if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;
  }).catch(e=>{XV.failures.cover=String(e);});
}
{const use=useMap;useMap=function(n){const r=use.apply(this,arguments);try{xvMapCover(MAPS[n]&&MAPS[n].g);}catch(e){}return r;};}
window.xValorantAssets={state:XV,agentAssets:XVA,agentsReady:xvAgentsReady,agentProgress:xvAgentProgress,load:xvLoad,loadAgent:xvAgentLoad,loadFP:xvFPLoad,fpCache:XVFP,scene,camera,renderer,agents:()=>XSOL.mx,probe:()=>({running,mode,agent:J.pick,weapon:fpaWeap(),nativeAgents:XSOL.mx.filter(m=>m.valorant).length,agentKits:Object.keys(XVA.kits).length,nativeFP:XV.fp&&XV.fp.ag+' '+XV.fp.w,failures:XV.failures})};
window.xvAgentsReady=xvAgentsReady;window.xvFPPreload=xvFPPreload;window.xvFPRigs=xvFPRigs; // the loading gate (xMatchLoad) preloads the first-person guns
window.xvRoster=xvRoster;
// Start downloading every agent as soon as the lobby is up (idle slot right after first paint), last pick first.
{const go=()=>{let a='Jett';try{a=(typeof S!=='undefined'&&S&&S.lastAg)||localStorage.getItem('vs.lastAg')||a;}catch(e){}try{xvPreloadAgents(xvAgentName(a));}catch(e){console.warn('agent preload',e);}};if(window.requestIdleCallback)requestIdleCallback(go,{timeout:300});else setTimeout(go,0);}
// Physical ability devices retain their gameplay roots, hit checks and timers.
// lane-adad (test_combat_stress_perf): a device model that failed to load is asked for again after XV_DEVRETRY ms, not on the next
// devices tick (a missing glb was a new GLTFLoader + FileLoader + request every few frames per device on screen).
var XV_DEVICE = {}, XV_DEVFAIL = {}, XV_DEVRETRY = 5000;
function xvDevice(m, slug, height, bottom) {
  if(!m || m.userData.xvDevice)return;if(!XV_DEVICE[slug]&&performance.now()<(XV_DEVFAIL[slug]||0))return;const token={};m.userData.xvDevice=token;
  if(!XV_DEVICE[slug])XV_DEVICE[slug]=xvLoad(slug).then(gl=>xvStatic(gl,XV.config[slug])).catch(e=>{delete XV_DEVICE[slug];XV_DEVFAIL[slug]=performance.now()+XV_DEVRETRY;throw e;});
  XV_DEVICE[slug].then(src=>{if(m.userData.xvDevice!==token)return;const b=new THREE.Box3().setFromObject(src),size=b.getSize(new THREE.Vector3()),root=new THREE.Group(),obj=src.clone(true),s=height/Math.max(.001,size.y);root.name='valorant-device';root.userData.dynamic=true;
    obj.position.set(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);root.add(obj);root.scale.setScalar(s);root.position.y=bottom?0:-height/2;
    token.children=m.children.slice().map(o=>[o,o.visible]);token.children.forEach(([o])=>o.visible=false);if(m.material){token.material=m.material;const mat=m.material.clone();mat.visible=false;m.material=mat;}root.traverse(o=>{if(o.isMesh){o.raycast=XNR;o.castShadow=true;}});m.add(root);token.root=root;
  }).catch(e=>{if(m.userData.xvDevice===token)delete m.userData.xvDevice;XV.failures[slug]=String(e);});
}
function xvDeviceReset(m){const t=m&&m.userData.xvDevice;if(!t)return;delete m.userData.xvDevice;if(t.root)m.remove(t.root);if(t.material){m.material.dispose();m.material=t.material;}if(t.children)t.children.forEach(([o,v])=>o.visible=v);}
{const drop=xDrop;xDrop=function(){if(XV.fp&&XV.fp.root.visible)return;return drop.apply(this,arguments);};}
{const rel=jRel;jRel=function(m){xvDeviceReset(m);return rel.apply(this,arguments);};}
function xvDevicesTick(){
  if(!running)return;
  [[spike,'spike',.8],[fsM,'spike',.8],[fsIcon,'spike',.8],[J.tur&&J.tur.m,'turret',.9],[J.ab&&J.ab.m,'alarmbot',.45],[J.ld&&J.ld.m,'lockdown',.9],[TB,'trailblazer',.8,true]].forEach(a=>xvDevice(...a));
  RS.bb.forEach(o=>xvDevice(o.m,'boom-bot',.5/Math.max(.01,o.m.scale.y)));RS.pk.forEach(o=>xvDevice(o.m,'blast-pack',.22/Math.max(.01,o.m.scale.y)));RS.pj.forEach(o=>xvDevice(o.m,o.kind==='rocket'?'showstopper':'paintshell',.24/Math.max(.01,o.m.scale.y)));if(RS.hk)xvDevice(RS.hk.m,'guiding-light',.35/Math.max(.01,RS.hk.m.scale.y));
  BC.tm.forEach(o=>xvDevice(o.m,'trademark',.3));if(BC.an)xvDevice(BC.an.m,'rendezvous',.35);if(BC.cam)xvDevice(BC.cam.m,'spycam',.25);(BC.cw||[]).forEach(w=>w.an.forEach(m=>xvDevice(m,'trapwire',.2)));J.arrows.forEach(o=>xvDevice(o.m,o.kind==='shock'?'shock-dart':'recon-bolt',.12));
}
(window.XHK || (window.XHK=[])).push(xvDevicesTick);

function xvSurfaces(){
  const loader=new THREE.TextureLoader();for(const key of ['wall','tile','cobble','wood','metal','roof'])loader.load('models/valorant/surfaces/'+key+'.jpg',texture=>{texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.encoding=THREE.sRGBEncoding;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());texture.userData.shared=true;
    for(const set of [XM,XMA])if(set[key]){set[key].map=texture;set[key].needsUpdate=true;}
  },undefined,e=>{XV.failures['surface/'+key]=String(e);});
}
{const go=xGo;xGo=function(){if(!XV.surfaces){XV.surfaces=true;xvSurfaces();}return go.apply(this,arguments);};}
// ---- END VALORANT ASSET INTEGRATION ----
