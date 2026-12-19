// Kingdom Archives ability models (models/valorant/<slug>.glb + <slug>.json sidecar), visual only.
// The existing procedural effect stays in place under the model: this block only adds the real
// model on top of the cast / placed object / projectile (and never blocks a cast - the model
// loads lazily in the background and is simply absent until then, or if the glb fails).
// - lazy load (xvLoad already caches per slug and serves the phone variant), cache, clone per use
// - preload the picked agent's models (J.pick watcher -> first cast is ready)
// - materials rebuilt as MeshLambertMaterial with the glb texture, a lit base colour and a little
//   self-light so nothing renders black under the game lights
// - each clone plays its Deploy / Place / Activate / Intro clip once, then loops Idle, from the
//   clips the sidecar json lists for that model
// - xvDevice (turret, alarmbot, lockdown, boom-bot, blast-pack, paintshell, showstopper, trademark,
//   rendezvous, spycam, trapwire, shock-dart, recon-bolt, guiding-light, owl-drone, ...) is
//   upgraded to the same animated clone; on load failure the original procedural path stays
// - world objects that had no model: Killjoy Nanoswarm, Cypher Cyber Cage + Neural Theft, Sova Owl
//   Drone (offline pilot), KAY/O FLASH/drive + ZERO/point projectile, Brimstone Stim Beacon +
//   Incendiary pool, Viper Snake Bite / Poison Cloud / Toxic Screen, Skye Trailblazer, + the FP
//   hand items (Skye trinkets, Brimstone incendiary launcher) in XAF_K.
// Appended by work/install_valorant.py. Models (c) Riot Games via Kingdom Archives, see
// models/valorant/SOURCES.md.
(function () {
"use strict";
var G_ = (0, eval)("this");
var KAM = (G_.KAM = { live: [], cache: {}, dev: {}, devFail: {}, lastPick: null, err: null });

var KAM_SLUGS = ("turret alarmbot owl-drone boom-bot wingman baby-wingman dizzy baby-dizzy thrash baby-thrash mosh-pit " +
  "sonic-sensor gravnet razorvine arc-rose barrier-mesh annihilation stealth-drone spycam cyber-cage trapwire chamber-cards " +
  "headhunter tour-de-force trademark rendezvous blade-storm blast-pack dimensional-drift flashdrive guiding-light " +
  "guiding-light-trinket hunters-fury incendiary incendiary-shell lockdown nanoswarm neural-theft paintshell poison-cloud " +
  "recon-bolt shock-dart showstopper snake-bite stim-beacon toxic-screen trailblazer trailblazer-trinket zeropoint").split(" ");
var KAM_SET = {};
KAM_SLUGS.forEach(function (s) { KAM_SET[s] = 1; });

// Models to preload when an agent is picked (the ones the player can put in the world).
var KAM_AG = {
  Killjoy: ["nanoswarm", "alarmbot", "turret", "lockdown"],
  Raze: ["boom-bot", "blast-pack", "paintshell", "showstopper"],
  Sova: ["owl-drone", "shock-dart", "recon-bolt", "hunters-fury"],
  Cypher: ["cyber-cage", "neural-theft", "spycam", "trapwire"],
  Chamber: ["trademark", "rendezvous", "chamber-cards", "headhunter", "tour-de-force"],
  Skye: ["trailblazer", "guiding-light", "trailblazer-trinket", "guiding-light-trinket"],
  Brimstone: ["stim-beacon", "incendiary", "incendiary-shell"],
  Viper: ["snake-bite", "poison-cloud", "toxic-screen"],
  "KAY/O": ["flashdrive", "zeropoint"],
  Gekko: ["wingman", "dizzy", "thrash", "mosh-pit", "baby-wingman", "baby-dizzy", "baby-thrash"],
  Deadlock: ["sonic-sensor", "gravnet", "barrier-mesh", "annihilation"],
  Tejo: ["stealth-drone"],
  Vyse: ["razorvine", "arc-rose"],
  Yoru: ["dimensional-drift"],
  Jett: ["blade-storm"]
};

// Facing fixes per model (radians; tuned against the fixed-camera captures) and size tweaks for
// the slugs the existing xvDevice wiring drew too small (blast-pack, trademark, spycam).
var KAM_YAW = {};
var KAM_HSIZE = { "alarmbot": 1.15, "lockdown": 1.15, "blast-pack": 1.8, "trademark": 1.6, "spycam": 1.6, "paintshell": 1.3, "boom-bot": 1.1, "trapwire": 1.5, "shock-dart": 1.3, "recon-bolt": 1.3, "guiding-light": 1.2, "rendezvous": 1.2 };

// ---- material prep (clearly visible, lit, never black) --------------------------------------
function kamPrepMat(m) {
  if (!m || m.userData.kam) return m;
  var col = (m.color && m.color.clone) ? m.color.clone() : new THREE.Color(1, 1, 1);
  var nm = (m.name || "");
  var hot = /emissive|glow|led|light|energy|flash|overlay|gem|flame|magic/i.test(nm);
  var soft = /glass|jelly|overlay|display|holo|translucent/i.test(nm);
  var out;
  try {
    out = new THREE.MeshLambertMaterial({
      map: m.map || null,
      color: col.clone().multiplyScalar(hot ? 1.12 : 1.08),
      transparent: !!(m.transparent || soft),
      opacity: (soft && m.opacity === 1) ? 0.55 : (m.opacity == null ? 1 : m.opacity),
      alphaTest: m.alphaTest || 0,
      side: m.side,
      depthWrite: soft ? false : m.depthWrite
    });
    out.name = nm;
    if (hot) {
      if (m.map) { out.emissiveMap = m.map; out.emissive = new THREE.Color(0xffffff); out.emissiveIntensity = 0.7; }
      else { out.emissive = col.clone().multiplyScalar(0.9); out.emissiveIntensity = 0.9; }
    } else {
      out.emissive = col.clone().multiplyScalar(0.24);
      out.emissiveIntensity = 1;
    }
    out.userData.kam = 1;
  } catch (e) { return m; }
  return out;
}
function kamPrepObj(obj) {
  obj.traverse(function (o) {
    if (!o.isMesh || !o.material) return;
    if (Array.isArray(o.material)) o.material = o.material.map(kamPrepMat);
    else o.material = kamPrepMat(o.material);
    o.frustumCulled = false;
    o.castShadow = true;
  });
}

// b6 look-pass handles: b6Wrap hides the old fx visuals and shows its own dfx (invisible from the
// returned handle). Record that pair so the models attach to the visible fx group.
try { if (typeof b6Bind === "function") {
  var KAM_b6Bind0 = b6Bind;
  b6Bind = function (oldH, newH) {
    var r = KAM_b6Bind0.apply(this, arguments);
    try { if (oldH && newH && oldH.fx) oldH.fx.__b6pair = newH; } catch (e) {}
    return r;
  };
} } catch (e) {}
function kamFx(h) {
  try { if (h && h.fx && h.fx.__b6pair) h = h.fx.__b6pair; } catch (e) {}
  return (h && (h.fx || (h.__dfx ? h : null))) || null;
}

// ---- lazy load + cache ----------------------------------------------------------------------
function kamGet(slug) {
  if (!KAM.cache[slug]) {
    KAM.cache[slug] = xvLoad(slug).catch(function (e) { delete KAM.cache[slug]; throw e; });
  }
  return KAM.cache[slug];
}

// Build one clone of a loaded gltf: bottom centred on its own origin, scaled to opts.height /
// opts.size (largest dimension) or opts.k, facing +opts.yaw, with its intro + Idle clips ready.
function kamBuild(gl, o) {
  o = o || {};
  var obj = THREE.SkeletonUtils.clone(gl.scene);
  kamPrepObj(obj);
  var b = new THREE.Box3().setFromObject(obj), sz = b.getSize(new THREE.Vector3());
  var k = o.height ? (o.height / Math.max(0.001, sz.y))
    : o.size ? (o.size / Math.max(0.001, Math.max(sz.x, sz.y, sz.z)))
    : (o.k || 1);
  var root = new THREE.Group();
  obj.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  root.add(obj);
  root.scale.setScalar(k);
  if (o.yaw) root.rotation.y = o.yaw;
  if (o.rx) obj.rotation.x = o.rx;
  obj.traverse(function (m) { if (m.isMesh) { m.frustumCulled = false; m.castShadow = true; m.raycast = (typeof XNR !== "undefined" ? XNR : function () {}); } });
  var mix = null;
  try {
    var anims = gl.animations || [];
    if (anims.length) {
      var idle = null, intro = null, i, j, t, nm, an;
      for (i = 0; i < anims.length; i++) if (/^idle$/i.test(anims[i].name || "")) { idle = anims[i]; break; }
      if (!idle) for (i = 0; i < anims.length; i++) {
        nm = anims[i].name || "";
        if (/idle/i.test(nm) && !/attack|shoot|fire|death|hit/i.test(nm)) { idle = anims[i]; break; }
      }
      if (!idle) idle = anims[0];
      // Intro clip priority: Deploy / Place / Activate first, then Intro, then Cast / Throw / Fire, then Equip.
      var grades = [/deploy|place|activate/i, /intro/i, /cast|throw|fire/i, /equip/i];
      for (var g = 0; g < grades.length && !intro; g++) {
        for (t = 0; t < anims.length; t++) {
          an = anims[t].name || "";
          if (anims[t] !== idle && grades[g].test(an) && !/attack|death|hit/i.test(an)) { intro = anims[t]; break; }
        }
      }
      var mx = new THREE.AnimationMixer(obj);
      var state = { mixer: mx, idle: idle, intro: intro, cur: null, act: null };
      var ia = idle ? mx.clipAction(idle) : null;
      if (intro) {
        var ca = mx.clipAction(intro);
        ca.setLoop(THREE.LoopOnce, 1); ca.clampWhenFinished = true; ca.reset().play();
        state.cur = ca; state.act = ca;
        if (ia && ia !== ca) ia.reset(); // idle runs after the intro finishes
        mx.addEventListener("finished", function (ev) {
          try {
            if (ev && ev.action !== ca) return;
            if (ia) { ia.reset().fadeIn(0.15).play(); state.cur = ia; state.act = ia; }
          } catch (e) {}
        });
      } else if (ia) { ia.reset().play(); state.cur = ia; state.act = ia; }
      mix = state;
    }
  } catch (e) { mix = null; }
  return { root: root, obj: obj, mix: mix, size: sz, k: k };
}

// ---- lifecycle helpers ----------------------------------------------------------------------
function kamRemove(rec) {
  try {
    var i = KAM.live.indexOf(rec); if (i >= 0) KAM.live.splice(i, 1);
    if (rec.mix) rec.mix.mixer.stopAllAction();
    if (rec.root && rec.root.parent) rec.root.parent.remove(rec.root);
  } catch (e) {}
  rec.dead = true;
}
// Hook an effect's end callback on every kind of fx object in this page (dfx doneFns, kjx/cyx
// fx.done, or our own kamDoneFns list for objects wrapped by hand).
function kamOnDone(fx, fn) {
  if (!fx) { try { fn(); } catch (e) {} return; }
  var wrap = function () { if (wrap.ran) return; wrap.ran = true; try { fn(); } catch (e) {} };
  if (fx.__dfx) { (fx.doneFns || (fx.doneFns = [])).push(wrap); return; }
  if (typeof fx.done === "function") {
    var d0 = fx.done;
    fx.done = function () { wrap(); return d0.apply(this, arguments); };
    return;
  }
  (fx.kamDoneFns || (fx.kamDoneFns = [])).push(wrap);
}

// Attach one model clone:
//   fx      effect handle/fx whose centre group (or scene position) anchors the model (optional)
//   parent  explicit parent Object3D (takes precedence)
//   slug    model slug
//   height / size  world target height / largest dimension when parent is scaled
//   lx/ly/lz local offset in the parent; x/y/z world position when placed in the scene (o.world)
//   yaw/rx  facing
function kamAttach(fx, slug, o) {
  if (!KAM_SET[slug]) return;
  o = o || {};
  var parent = o.parent || null;
  if (!parent && fx && !o.world) parent = fx.centerObj || (fx.objs && fx.objs[0]) || null;
  // FX warm casts run at (0,-400,0) far below every map: skip those so the warm pass never loads models.
  try {
    var wy0;
    if (parent) { var wp = new THREE.Vector3(); parent.getWorldPosition(wp); wy0 = wp.y; }
    else if (o.world || o.x != null) wy0 = o.y || 0;
    else if (fx) wy0 = fx.cy || 0;
    if (wy0 != null && wy0 < -250) return;
  } catch (e) {}
  if (parent && o.tag) {
    var tags = parent.userData.kamTags || (parent.userData.kamTags = {});
    if (tags[o.tag]) return;
    tags[o.tag] = 1;
  }
  var gone = false, rec = null;
  if (fx) kamOnDone(fx, function () { gone = true; if (rec) kamRemove(rec); });
  kamGet(slug).then(function (gl) {
    if (gone) return;
    if (fx && (fx.__dead || fx.dead)) return;
    if (parent && !parent.parent && !o.parent) return;
    try {
      var wy1;
      if (parent) { var wp1 = new THREE.Vector3(); parent.getWorldPosition(wp1); wy1 = wp1.y; }
      else if (o.world || o.x != null) wy1 = o.y || 0;
      else if (fx) wy1 = fx.cy || 0;
      if (wy1 != null && wy1 < -250) return; // FX warm cast far below the map
    } catch (e) {}
    var ps = parent ? (Math.abs(parent.scale.x) || 1) : 1;
    var inst = kamBuild(gl, { height: o.height, size: o.size, k: o.k, yaw: (o.yaw != null ? o.yaw : KAM_YAW[slug]) || 0, rx: o.rx });
    if (parent) {
      inst.root.scale.setScalar(inst.k / ps);
      parent.add(inst.root);
      inst.root.position.set(o.lx || 0, o.ly || 0, o.lz || 0);
    } else {
      var wx, wy, wz;
      if (o.world || o.x != null) { wx = o.x || 0; wy = o.y || 0; wz = o.z || 0; }
      else if (fx) { wx = (fx.cx || 0) + (o.lx || 0); wy = (fx.cy || 0) + (o.ly || 0); wz = (fx.cz || 0) + (o.lz || 0); }
      else return;
      inst.root.position.set(wx, wy, wz);
      if (o.worldYaw != null) inst.root.rotation.y = o.worldYaw;
      scene.add(inst.root);
    }
    rec = { root: inst.root, mix: inst.mix, slug: slug, fx: fx, parent: parent, follow: o.follow || null, drop: false, hadParent: parent ? !!parent.parent : true };
    KAM.live.push(rec);
    if (o.track) o.track.rec = rec;
  }).catch(function () {});
  return rec;
}

// ---- tick: mixers, follows, owl drone, agent preload ---------------------------------------
var KAM_T = 0, KAM_OWL = null;
function kamTick() {
  try {
    var now = (typeof performance !== "undefined" ? performance.now() : Date.now());
    var dt = KAM_T ? Math.min(0.05, Math.max(0, (now - KAM_T) / 1000)) : 0.016;
    KAM_T = now;
    // preload on pick (lobby pick, match start, ability preview)
    if (typeof J !== "undefined" && J && J.pick && J.pick !== KAM.lastPick) {
      KAM.lastPick = J.pick;
      var list = KAM_AG[J.pick];
      if (list) for (var p = 0; p < list.length; p++) { try { kamGet(list[p]).catch(function () {}); } catch (e) {} }
    }
    // Sova Owl Drone (offline pilot: no body mesh exists; show the real drone ahead of the eye)
    try { if (typeof running !== "undefined" && !running && KAM.live.length) { for (var z = KAM.live.length - 1; z >= 0; z--) { var rz = KAM.live[z]; if (!rz.owl) kamRemove(rz); } } } catch (e) {}
    var owlOn = false;
    try { owlOn = !!(typeof J !== "undefined" && J && J.dr && !J.dr.tb && !J.dr.a18 && J.pick === "Sova"); } catch (e) {}
    if (owlOn || KAM_OWL) {
      if (!KAM_OWL && !KAM.owlReq) {
        KAM.owlReq = 1;
        kamGet("owl-drone").then(function (gl) {
          var inst = kamBuild(gl, { height: 0.38, yaw: KAM_YAW["owl-drone"] || 0 });
          inst.root.visible = false;
          scene.add(inst.root);
          KAM_OWL = { root: inst.root, mix: inst.mix, slug: "owl-drone", owl: true, drop: false };
          KAM.live.push(KAM_OWL);
        }).catch(function () { KAM.owlReq = 0; });
      }
      if (KAM_OWL) {
        KAM_OWL.root.visible = owlOn;
        if (owlOn) {
          var yw = (typeof J.dr.yw === "number") ? J.dr.yw : (typeof yaw === "number" ? yaw : 0);
          var fx = -Math.sin(yw), fz = -Math.cos(yw);
          KAM_OWL.root.position.set(J.dr.x + fx * 1.15, J.dr.y - 0.46, J.dr.z + fz * 1.15);
          KAM_OWL.root.rotation.y = yw;
          KAM_OWL.root.rotation.x = 0.02;
        }
      }
    }
    for (var i = KAM.live.length - 1; i >= 0; i--) {
      var r = KAM.live[i];
      if (!r) continue;
      if (r.owl) { if (r.mix) r.mix.mixer.update(dt); continue; }
      if (r.parent) { if (!r.parent.parent) { if (r.hadParent) { kamRemove(r); continue; } } else r.hadParent = 1; }
      if (r.root && !r.root.parent) { kamRemove(r); continue; }
      if (r.follow) { try { r.follow(r, dt); } catch (e) {} if (r.drop || !r.root.parent) { kamRemove(r); continue; } }
      if (r.mix) { try { r.mix.mixer.update(dt); } catch (e) {} }
    }
  } catch (e) { KAM.err = String(e); }
}
(window.XHK || (window.XHK = [])).push(kamTick);

// ---- xvDevice upgrade: animated clone, same token contract, procedural fallback -------------
var KAM_xvDevice0 = (typeof xvDevice === "function") ? xvDevice : null;
if (KAM_xvDevice0) {
  xvDevice = function (m, slug, height, bottom) {
    try {
      if (!m || m.userData.xvDevice) return;
      if (!KAM_SET[slug] || !(height > 0)) return KAM_xvDevice0.apply(this, arguments);
      var hs = KAM_HSIZE[slug] || 1;
      var hh = height * hs;
      if (!KAM.dev[slug]) {
        if (typeof performance !== "undefined" && performance.now() < (KAM.devFail[slug] || 0)) return;
        KAM.dev[slug] = kamGet(slug);
      }
      var token = {};
      m.userData.xvDevice = token;
      KAM.dev[slug].then(function (gl) {
        if (m.userData.xvDevice !== token) return;
        var inst = kamBuild(gl, { height: hh, yaw: KAM_YAW[slug] || 0 });
        var root = inst.root;
        root.name = "valorant-device";
        root.userData.dynamic = true;
        root.position.set(0, bottom ? 0 : -hh / 2, 0);
        token.children = m.children.slice().map(function (o) { return [o, o.visible]; });
        token.children.forEach(function (c) { c[0].visible = false; });
        if (m.material) { token.material = m.material; var mat = m.material.clone(); mat.visible = false; m.material = mat; }
        m.add(root);
        token.root = root;
        KAM.live.push({ root: root, mix: inst.mix, slug: slug, parent: m, drop: false });
      }).catch(function (e) {
        if (m.userData.xvDevice === token) delete m.userData.xvDevice;
        delete KAM.dev[slug];
        KAM.devFail[slug] = (typeof performance !== "undefined" ? performance.now() : 0) + 5000;
        try { XV.failures[slug] = String(e); } catch (er) {}
      });
    } catch (e) { KAM.err = String(e); try { return KAM_xvDevice0.apply(this, arguments); } catch (er) {} }
  };
}

// ---- world models on top of the existing procedural effects ---------------------------------
function kamWrapFx(fn, cb) {
  return function () {
    var h = fn.apply(this, arguments);
    try { cb(h, arguments); } catch (e) { KAM.err = String(e); }
    return h;
  };
}

// Killjoy Nanoswarm: thrown canister, placed dormant grenade, active swarm (model at the pool centre)
try { if (typeof kjxNanoToss === "function") kjxNanoToss = kamWrapFx(kjxNanoToss, function (h) {
  var fx = kamFx(h); if (!fx) return;
  kamAttach(fx, "nanoswarm", { size: 0.4, ly: -0.2 });
}); } catch (e) {}
try { if (typeof kjxNanoZone === "function") kjxNanoZone = kamWrapFx(kjxNanoZone, function (h) {
  var fx = kamFx(h); if (!fx) return;
  kamAttach(fx, "nanoswarm", { size: 0.95, ly: 0.05 });
}); } catch (e) {}
try { if (typeof kjxNanoActivate === "function") kjxNanoActivate = kamWrapFx(kjxNanoActivate, function (h) {
  var fx = kamFx(h); if (!fx) return;
  kamAttach(fx, "nanoswarm", { size: 0.95, ly: 0.05 });
}); } catch (e) {}

// Cypher Cyber Cage: thrown canister + placed cage; Neural Theft: cast at the body
try { if (typeof cyxCageToss === "function") cyxCageToss = kamWrapFx(cyxCageToss, function (h) {
  var fx = kamFx(h); if (!fx) return;
  kamAttach(fx, "cyber-cage", { size: 0.5, ly: -0.25 });
}); } catch (e) {}
try { if (typeof cyxCage === "function") cyxCage = kamWrapFx(cyxCage, function (h) {
  var fx = kamFx(h); if (!fx) return;
  kamAttach(fx, "cyber-cage", { size: 0.95, ly: 0.05 });
}); } catch (e) {}
try { if (typeof cyxTheftCast === "function") cyxTheftCast = kamWrapFx(cyxTheftCast, function (h) {
  var fx = kamFx(h); if (!fx) return;
  kamAttach(fx, "neural-theft", { size: 1.35, ly: 0.05 });
}); } catch (e) {}

// KAY/O ZERO/point knife: real knife model on the thrown knife group
try { if (typeof a18KKnife === "function") a18KKnife = kamWrapFx(a18KKnife, function (g) {
  if (!g || !g.isObject3D) return;
  kamAttach(null, "zeropoint", { parent: g, size: 0.75, ly: 0.05, rx: -Math.PI / 2 });
}); } catch (e) {}
// KAY/O FLASH/drive: the shared a18Orb flight takes the flashdrive model (the orb is the only
// a18Orb in KAY/O's kit: Q). The orb row moves the mesh; the model rides as its child.
try { if (typeof a18Fx === "function") {
  var KAM_a18Fx0 = a18Fx;
  a18Fx = function (o) {
    var r = KAM_a18Fx0.apply(this, arguments);
    try {
      if (o && o.m && o.m.isMesh && o.to && !o.fly && typeof J !== "undefined" && J && J.pick === "KAY/O") {
        var mesh = o.m;
        kamAttach(null, "flashdrive", { parent: mesh, size: 0.46, ly: -0.21 });
      }
    } catch (e) { KAM.err = String(e); }
    return r;
  };
} } catch (e) {}

// Skye Trailblazer: real wolf model rides the tiger group of skxTrailblazer (chase camera sees it)
try { if (typeof skxTrailblazer === "function") skxTrailblazer = kamWrapFx(skxTrailblazer, function (h) {
  var fx = kamFx(h); if (!fx) return;
  kamAttach(fx, "trailblazer", { height: 1.75, ly: 0.02, yaw: KAM_YAW["trailblazer"] || 0 });
}); } catch (e) {}

// Brimstone Stim Beacon: real pack at the beacon position (inside its scaled group)
try { if (typeof brxStimBeacon === "function") brxStimBeacon = kamWrapFx(brxStimBeacon, function (h) {
  var fx = kamFx(h); if (!fx) return;
  kamAttach(fx, "stim-beacon", { size: 1.15, ly: 0.03 });
}); } catch (e) {}
// Brimstone Incendiary: the fired shell sits at the centre of the fire pool
try { if (typeof brxIncendiary === "function") brxIncendiary = kamWrapFx(brxIncendiary, function (h) {
  var fx = kamFx(h); if (!fx) return;
  var g = fx.objs && fx.objs[0];
  var gy = g ? g.position.y : (fx.cy || 0) - 1.0;
  var px = fx.cx || 0, pz = fx.cz || 0;
  kamAttach(fx, "incendiary-shell", { world: true, x: px, y: gy + 0.04, z: pz, size: 0.52, yaw: 0.6 });
}); } catch (e) {}

// Viper Snake Bite: emitter at the acid pool centre
try { if (typeof a18AcidPool === "function") {
  var KAM_Acid0 = a18AcidPool;
  a18AcidPool = function (cx, gy, cz, r, life, online) {
    var E = KAM_Acid0.apply(this, arguments);
    try { if (E) kamAttach(E, "snake-bite", { world: true, x: cx, y: (Number.isFinite(gy) ? gy : 0) + 0.02, z: cz, height: 0.8 }); } catch (e) { KAM.err = String(e); }
    return E;
  };
} } catch (e) {}
try { if (typeof a18AcidFree === "function") {
  var KAM_AcidFree0 = a18AcidFree;
  a18AcidFree = function (E) {
    try { if (E && E.kamDoneFns) { var fns = E.kamDoneFns; E.kamDoneFns = null; for (var i = 0; i < fns.length; i++) fns[i](); } } catch (e) {}
    return KAM_AcidFree0.apply(this, arguments);
  };
} } catch (e) {}
// Viper Poison Cloud: the grenade emitter at the bottom centre of the smoke body
var KAM_VIP = typeof WeakMap === "function" ? new WeakMap() : null;
function kamVipAttach(m) {
  kamGet("poison-cloud").then(function (gl) {
    if (!m.parent) return;
    var inst = kamBuild(gl, { size: 0.7 });
    scene.add(inst.root);
    var rec = { root: inst.root, mix: inst.mix, slug: "poison-cloud", drop: false };
    rec.follow = function () {
      if (!m.parent) { rec.drop = true; return; }
      rec.root.visible = m.visible !== false;
      rec.root.position.set(m.position.x, m.position.y - 1.7 + 0.02, m.position.z);
    };
    KAM.live.push(rec);
  }).catch(function () { try { m.userData.kamVip = 0; } catch (e) {} });
}
try { if (typeof a18VipBody === "function") a18VipBody = kamWrapFx(a18VipBody, function (out, a) {
  var m = out; // a18VipBody returns its smoke mesh
  if (m && m.isObject3D && !m.userData.kamVip) {
    m.userData.kamVip = 1;
    kamVipAttach(m);
  }
}); } catch (e) {}
// Viper Toxic Screen: emitter at the foot of every wall segment
try { if (typeof a18ToxWall === "function") a18ToxWall = kamWrapFx(a18ToxWall, function (L) {
  if (!Array.isArray(L)) return;
  for (var i = 0; i < L.length; i++) {
    var bx = L[i];
    if (!bx || !bx.isMesh) continue;
    kamAttach(null, "toxic-screen", { parent: bx, size: 0.9, ly: -2.0 + 0.01, lz: 0.18 });
  }
}); } catch (e) {}

// Expose a couple of helpers for the test harness.
G_.KAM = KAM;
})();
