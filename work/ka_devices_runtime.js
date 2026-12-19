// ---- KINGDOM ARCHIVES DEVICE MODELS ----
// Replaces the procedural placeholder creatures/devices of the newer agents with the real
// Kingdom Archives models imported under models/valorant/ (wingman, dizzy, thrash, sonic-sensor,
// gravnet, razorvine). The procedural build stays as the instant placeholder and the fallback
// while/if the glb loads; gameplay mechanics never change - this swaps visuals only.
// Two attach modes: "creature" rides the fx handle's moving group (objs[0]) and drives Run/Idle
// clips from group speed with the fx game-dt tick; "static" hides the whole placeholder object
// set and drops the model into the scene at the effect position until the effect ends.
// Appended after the fx modules by work/install_valorant.py. Models (c) Riot Games via Kingdom
// Archives, see models/valorant/SOURCES.md.
(function () {
"use strict";
var G_ = (0, eval)("this");
var KAD = (G_.KAD = { v: 2, live: [] });
function kadHideAll(objs, except) {
  objs.forEach(function (o) {
    if (o === except) return;
    o.traverse ? o.traverse(function (m) { m.visible = false; }) : (o.visible = false);
  });
}
function kadScaled(gltf, height) {
  var obj = THREE.SkeletonUtils.clone(gltf.scene);
  obj.traverse(function (m) { if (m.isMesh) { m.castShadow = true; if (m.material && m.material.clone) m.material = m.material.clone(); } });
  var b = new THREE.Box3().setFromObject(obj), s = b.getSize(new THREE.Vector3());
  var k = height / Math.max(0.001, s.y), root = new THREE.Group();
  obj.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  root.add(obj); root.scale.setScalar(k);
  return root;
}
function kadMixer(obj, animations) {
  if (!animations || !animations.length) return null;
  var mixer = new THREE.AnimationMixer(obj);
  var idle = animations.find(function (c) { return /idle/i.test(c.name); }) || animations[0];
  var run = animations.find(function (c) { return /run/i.test(c.name); }) || idle;
  var cur = mixer.clipAction(idle); cur.play();
  return { mixer: mixer, idle: idle, run: run, cur: cur, curClip: idle };
}
function kadSetAnim(mm, clip) {
  if (!mm || mm.curClip === clip) return;
  var a = mm.mixer.clipAction(clip);
  a.reset().fadeIn(0.15).play();
  if (mm.cur && mm.cur !== a) mm.cur.fadeOut(0.15);
  mm.cur = a; mm.curClip = clip;
}
function kadDetach(rec) {
  try {
    var i = KAD.live.indexOf(rec);
    if (i >= 0) KAD.live.splice(i, 1);
    if (rec.mix) rec.mix.mixer.stopAllAction();
    if (rec.sceneAdd && rec.root.parent) rec.root.parent.remove(rec.root);
  } catch (e) {}
}
// Hook an fx end callback on both handle kinds in this page: dfx keeps its end callbacks in
// doneFns (dfxDone runs them once, guarded by __dead); older vtx handles use fx.done. The
// callback runs at most once and the wrapper still forwards to the previous fx.done.
function kadOnDone(fx, fn) {
  if (!fx) { try { fn(); } catch (e) {} return; }
  if (fx.__dfx) {
    (fx.doneFns || (fx.doneFns = [])).push(function () { try { fn(); } catch (e) {} });
    return;
  }
  var d0 = typeof fx.done === "function" ? fx.done : null, ran = false;
  fx.done = function () {
    if (!ran) { ran = true; try { fn(); } catch (e) {} }
    return d0 ? d0.apply(this, arguments) : undefined;
  };
}
// Each async load owns its placeholder's kad flag until it settles; a stale resolve/reject
// clears only the flag it set, never a newer device's flag or a missing placeholder.
var KAD_REQ = typeof WeakMap === "function" ? new WeakMap() : null;
function kadClaim(obj) {
  var req = {};
  obj.userData.kad = true;
  if (KAD_REQ) KAD_REQ.set(obj, req);
  return req;
}
function kadCurrent(obj, req) {
  return !KAD_REQ || KAD_REQ.get(obj) === req;
}
function kadRelease(obj, req) {
  if (!obj || !obj.userData || !kadCurrent(obj, req)) return;
  delete obj.userData.kad;
  if (KAD_REQ) KAD_REQ.delete(obj);
}
// creature: model rides the fx group's motion
function kadCreature(h, slug, opts) {
  if (!h || !h.fx || !h.fx.objs || !h.fx.objs[0] || !h.fx.objs[0].isGroup) return;
  var g = h.fx.objs[0];
  if (g.userData.kad) return;
  var req = kadClaim(g);
  xvLoad(slug)
    .then(function (gl) {
      if (!kadCurrent(g, req) || !g.parent || (h.fx && h.fx.__dead)) { kadRelease(g, req); return; }
      var root = kadScaled(gl, opts.height);
      root.rotation.y = opts.yaw || 0;
      if (/dizzy/.test(slug)) root.traverse(function (o) { if (!o.isMesh) return; [].concat(o.material).forEach(function (m) { if (m && /NonJelly_MI$/.test(m.name || "")) { m.map = null; m.color.set(0x4ab8ff); m.transparent = true; m.opacity = 0.34; m.depthWrite = false; m.needsUpdate = true; } }); }); /* wiki Dizzy_Showcase: the creature sits in a see-through blue jelly ball; the shell mesh rendered as opaque grey-black plates */
      g.children.forEach(function (o) { o.visible = false; });
      g.add(root);
      var rec = { root: root, mix: kadMixer(root.children[0], gl.animations), lx: g.position.x, lz: g.position.z, sceneAdd: false, dev: slug };
      KAD.live.push(rec);
      if (rec.mix) {
        var t0 = h.fx.tick;
        h.fx.tick = function (dt) {
          try {
            var sp = Math.hypot(g.position.x - rec.lx, g.position.z - rec.lz) / Math.max(1e-5, dt);
            rec.lx = g.position.x; rec.lz = g.position.z;
            kadSetAnim(rec.mix, sp > 0.5 ? rec.mix.run : rec.mix.idle);
            rec.mix.mixer.update(dt);
          } catch (e) {}
          return t0.apply(this, arguments);
        };
      }
      kadOnDone(h.fx, function () { kadDetach(rec); });
    })
    .catch(function () { kadRelease(g, req); });
}
// static: model replaces the whole placeholder set at the effect position
function kadStatic(h, slug, opts) {
  if (!h || !h.fx || !h.fx.objs || !h.fx.objs[0]) return;
  var objs = h.fx.objs;
  if (objs[0].userData.kad) return;
  var obj = objs[0], req = kadClaim(obj);
  xvLoad(slug)
    .then(function (gl) {
      if (!kadCurrent(obj, req) || objs[0] !== obj || !obj.parent || (h.fx && h.fx.__dead)) { kadRelease(obj, req); return; }
      var p = obj.position;
      var root = kadScaled(gl, opts.height);
      if (opts.diameter) {
        var b = new THREE.Box3().setFromObject(root), s = b.getSize(new THREE.Vector3());
        var xz = opts.diameter / Math.max(0.001, Math.max(s.x, s.z));
        root.scale.set(root.scale.x * xz, root.scale.y, root.scale.z * xz);
      }
      root.position.set(p.x, p.y - 0.1, p.z);
      if (opts.hide !== false) kadHideAll(objs, root);
      scene.add(root);
      var rec = { root: root, mix: kadMixer(root.children[0], gl.animations), sceneAdd: true, dev: slug };
      KAD.live.push(rec);
      if (rec.mix) {
        var t0 = h.fx.tick;
        h.fx.tick = function (dt) {
          try { rec.mix.mixer.update(dt); } catch (e) {}
          return t0.apply(this, arguments);
        };
      }
      kadOnDone(h.fx, function () { kadDetach(rec); });
    })
    .catch(function () { kadRelease(obj, req); });
}
function kadWrapFn(f0, fn) {
  return function () {
    var h = f0.apply(this, arguments);
    try { fn(h, arguments); } catch (e) {}
    return h;
  };
}
// The wraps below use direct lexical references on purpose: every runtime block is concatenated into
// one classic script, so the bindings are visible here; global-object/eval lookup is NOT reliable in
// every environment (the vm test harness keeps function declarations off the global object).
try { if (typeof gkxWingman === "function") gkxWingman = kadWrapFn(gkxWingman, function (h) { kadCreature(h, "wingman", { height: 0.8, yaw: Math.PI }); }); } catch (e) {}
try { if (typeof gkxDizzy === "function") gkxDizzy = kadWrapFn(gkxDizzy, function (h) { kadCreature(h, "dizzy", { height: 0.7, yaw: Math.PI }); }); } catch (e) {}
try { if (typeof gkxThrash === "function") gkxThrash = kadWrapFn(gkxThrash, function (h) { kadCreature(h, "thrash", { height: 1.4, yaw: Math.PI }); }); } catch (e) {}
try { if (typeof dlxSonicSensor === "function") dlxSonicSensor = kadWrapFn(dlxSonicSensor, function (h) { kadStatic(h, "sonic-sensor", { height: 0.4 }); }); } catch (e) {}
// GravNet: keep the procedural dome/net/ring (they show the slow zone) and just sit the real
// grenade model in the middle of the field.
try { if (typeof dlxGravNet === "function") dlxGravNet = kadWrapFn(dlxGravNet, function (h) { kadStatic(h, "gravnet", { height: 0.35, hide: false }); }); } catch (e) {}
try { if (typeof vyxRazorvine === "function") vyxRazorvine = kadWrapFn(vyxRazorvine, function (h, args) { kadStatic(h, "razorvine", { height: 0.9, diameter: (args[1] || 6) * 2 }); }); } catch (e) {}
// Mosh pit: the thrown glob rides its arc as the real mosh-pit model; the landed pool keeps its
// procedural goo (it shows the damage zone) with the creature model sitting in the middle.
try { if (typeof gkxMoshThrow === "function") gkxMoshThrow = kadWrapFn(gkxMoshThrow, function (h) { kadCreature(h, "mosh-pit", { height: 0.5 }); }); } catch (e) {}
try { if (typeof gkxMoshPool === "function") gkxMoshPool = kadWrapFn(gkxMoshPool, function (h) { kadStatic(h, "mosh-pit", { height: 0.4, hide: false }); }); } catch (e) {}
// Gekko reclaim globules: when a creature's fx ends, its globule (baby model) stays at the end
// position until the reclaim timer returns the charge. Driven by game dt through vtxPush, so it
// follows pause/fake timers like every other fx. a18Glob(k, fxHandle) carries the creature handle.
var KAD_GLOB = { q: ["baby-wingman", 0.45], e: ["baby-dizzy", 0.4], c: ["mosh-pit", 0.35] };
function kadGlobule(k, h) {
  var cfg = KAD_GLOB[k];
  if (!cfg) return;
  var did = false, spawn = function () {
    if (did) return; did = true;
    var p = h && h.fx && h.fx.objs && h.fx.objs[0] && h.fx.objs[0].position;
    if (!p) return;
    var gx = p.x, gy = p.y, gz = p.z;
    xvLoad(cfg[0])
      .then(function (gl) {
        var root = kadScaled(gl, cfg[1]);
        root.position.set(gx, gy, gz);
        scene.add(root);
        var rec = { root: root, mix: kadMixer(root.children[0], gl.animations), sceneAdd: true, globule: k };
        KAD.live.push(rec);
        var ttl = (typeof J !== "undefined" && J.a18gl && J.a18gl[k]) || (typeof A18C !== "undefined" && A18C.globule.reclaim) || 15;
        if (typeof vtxPush === "function") {
          var gone = false;
          vtxPush({
            age: 0,
            ttl: Math.max(0.5, ttl),
            tick: function (dt) { try { if (rec.mix) rec.mix.mixer.update(dt); } catch (e) {} },
            done: function () {
              if (gone) return; gone = true;
              kadDetach(rec);
              if (root.parent) root.parent.remove(root);
            },
          });
        }
      })
      .catch(function () {});
  };
  if (h && h.fx) {
    if (h.fx.__dead) { try { spawn(); } catch (e) {} }
    else kadOnDone(h.fx, spawn);
  } else spawn();
}
try { if (typeof a18Glob === "function") a18Glob = kadWrapFn(a18Glob, function (h, args) { kadGlobule(args[0], args[1]); }); } catch (e) {}
// Vyse Arc Rose: the placed trap becomes the real rose model.
try { if (typeof vyxArcRose === "function") vyxArcRose = kadWrapFn(vyxArcRose, function (h) { kadStatic(h, "arc-rose", { height: 0.45 }); }); } catch (e) {}
// Deadlock Annihilation: the fired nanowire projectile rides its moving group as the real model.
try { if (typeof dlxAnnihilation === "function") dlxAnnihilation = kadWrapFn(dlxAnnihilation, function (h) { kadCreature(h, "annihilation", { height: 0.45 }); }); } catch (e) {}
// Deadlock Barrier Mesh: the state renderer positions its five nodes individually (the group itself
// never moves), so the model follows the centre node through h.update instead of kadStatic.
function kadBarrierMesh(h) {
  if (!h || !h.orbs || !h.orbs[0]) return;
  var orb = h.orbs[0];
  if (orb.userData.kad) return;
  var req = kadClaim(orb);
  xvLoad("barrier-mesh")
    .then(function (gl) {
      if (!kadCurrent(orb, req) || (h.fx && h.fx.__dead)) { kadRelease(orb, req); return; }
      var root = kadScaled(gl, 0.55);
      scene.add(root);
      var rec = { root: root, mix: kadMixer(root.children[0], gl.animations), sceneAdd: true, dev: "barrier-mesh" };
      KAD.live.push(rec);
      var u0 = h.update;
      h.update = function (st) {
        var r = u0.apply(this, arguments);
        try {
          var c = st && st.nodes && st.nodes[0];
          root.visible = !!(c && c.hp > 0 && !st.dead);
          if (c) root.position.set(c.p[0], c.p[1] + 0.2, c.p[2]);
          if (rec.mix) rec.mix.mixer.update(1 / 60);
        } catch (e) {}
        return r;
      };
      kadOnDone(h.fx, function () { kadDetach(rec); if (root.parent) root.parent.remove(root); });
    })
    .catch(function () { kadRelease(orb, req); });
}
try { if (typeof dlxBarrierState === "function") dlxBarrierState = kadWrapFn(dlxBarrierState, function (h) { kadBarrierMesh(h); }); } catch (e) {}
// Tejo Stealth Drone: no module fx exists for this cast (generic a18Orb), so build a fly handle the
// orb carries (a18Orb's fly protocol: move() during flight), then hover in place for sdrone.life.
function kadSdrone(p) {
  try { const b14h = (typeof b14TejoDrone === "function" ? b14TejoDrone(p) : null); if (b14h) return b14h; } catch (e) { dfxErr(e); }
  var grp = new THREE.Group();
  grp.position.set(p.x, (p.y || 0) + 1.2, p.z);
  scene.add(grp);
  var rec = null;
  xvLoad("stealth-drone")
    .then(function (gl) {
      if (!grp.parent) return;
      var root = kadScaled(gl, 0.5);
      grp.add(root);
      rec = { root: grp, mix: kadMixer(root.children[0], gl.animations), sceneAdd: true, dev: "stealth-drone" };
      KAD.live.push(rec);
    })
    .catch(function () {});
  var life = (typeof A18C !== "undefined" && A18C.sdrone && A18C.sdrone.life) || 8;
  var fx = {
    age: 0,
    ttl: life + 0.6,
    tick: function (dt, age) {
      try {
        if (age > 0.6) grp.position.y += Math.sin(age * 2.5) * 0.0015;
        grp.rotation.y += dt * 0.6;
        if (rec && rec.mix) rec.mix.mixer.update(dt);
      } catch (e) {}
    },
    done: function () { try { if (rec) kadDetach(rec); if (grp.parent) grp.parent.remove(grp); } catch (e) {} },
  };
  if (typeof vtxPush === "function") vtxPush(fx);
  return { fx: fx, move: function (x, y, z) { grp.position.set(x, y, z); }, end: function () { fx.age = fx.ttl; fx.done(); } };
}
G_.kadSdrone = kadSdrone;
})();
// ---- END KINGDOM ARCHIVES DEVICE MODELS ----
