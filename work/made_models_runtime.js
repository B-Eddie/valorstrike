// Made ability models (models/made/<agent>/<ability>/<ability>.glb), visual only.
// The existing procedural effect stays in place under the model: this block only adds the real
// model on top of the cast / placed object / projectile (and never blocks a cast - the model
// loads lazily in the background and is simply absent until then, or if the glb fails).
// Same pattern as work/ability_models_runtime.js (Kingdom Archives models):
// - lazy load (GLTFLoader), cache per model, clone per use
// - preload the picked agent's models (J.pick watcher -> first cast is ready)
// - materials kept (unlit glow stays unlit, lit parts get a little self-light so nothing renders black)
// - model anchored on the effect handle the ability returns (fx.centerObj / fx.objs[0] / world fx.cx,cy,cz /
//   a18 records), removed when the effect ends or its anchor leaves the scene
// - hooks are declared by the work/made_hooks_*.js files with MAD.add([...]).
(function () {
"use strict";
var G_ = (0, eval)("this");
var MAD = (G_.MAD = { live: [], cache: {}, hooks: [], err: null, fail: {}, lastPick: null, n: 0 });

// ---- material prep (keep the model's look, never black under the game lights) ----------------
function madPrepMat(m) {
  if (!m || m.userData.mad) return m;
  try {
    if (m.isMeshBasicMaterial) {
      var b = m.clone();
      b.userData = Object.assign({}, m.userData, { mad: 1 });
      b.vertexColors = !!m.vertexColors;
      return b;
    }
    var col = (m.color && m.color.clone) ? m.color.clone() : new THREE.Color(1, 1, 1);
    var out = new THREE.MeshLambertMaterial({
      map: m.map || null,
      color: col,
      vertexColors: !!m.vertexColors,
      transparent: !!m.transparent,
      opacity: m.opacity == null ? 1 : m.opacity,
      alphaTest: m.alphaTest || 0,
      side: m.side,
      depthWrite: m.depthWrite
    });
    out.name = m.name || "";
    if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) {
      out.emissive = m.emissive.clone();
      if (m.emissiveMap) out.emissiveMap = m.emissiveMap;
      out.emissiveIntensity = m.emissiveIntensity || 1;
    } else {
      out.emissive = col.clone().multiplyScalar(0.24);
      out.emissiveIntensity = 1;
    }
    out.userData.mad = 1;
    return out;
  } catch (e) { return m; }
}

// ---- lazy load + cache ----------------------------------------------------------------------
// One build constant for every made-model URL: bump it when models/made or the made wiring changes so a
// browser / CDN never serves an older cached GLB under the same path (vercel.json marks ?v= as immutable).
var MADE_V = "20261219a";
function madUrl(e) { return "models/made/" + e.d + "/" + e.k + "/" + e.k + ".glb?v=" + MADE_V; }
function madGet(e) {
  var id = e.d + "/" + e.k;
  if (!MAD.cache[id]) {
    MAD.cache[id] = new Promise(function (resolve, reject) {
      try {
        new THREE.GLTFLoader().load(madUrl(e), function (g) { resolve(g); }, undefined, function (err) { reject(err || new Error("load " + id)); });
      } catch (err) { reject(err); }
    }).catch(function (err) { delete MAD.cache[id]; MAD.fail[id] = String((err && err.message) || err); throw err; });
  }
  return MAD.cache[id];
}

// Build one clone: bottom centred on its own origin, scaled to o.height / o.size (largest dim) or o.k.
function madBuild(gl, o) {
  o = o || {};
  var obj;
  try { obj = (THREE.SkeletonUtils && THREE.SkeletonUtils.clone) ? THREE.SkeletonUtils.clone(gl.scene) : gl.scene.clone(true); }
  catch (e) { obj = gl.scene.clone(true); }
  obj.traverse(function (m) {
    if (!m.isMesh) return;
    if (Array.isArray(m.material)) m.material = m.material.map(madPrepMat);
    else m.material = madPrepMat(m.material);
    m.frustumCulled = false;
    m.castShadow = false;
    m.raycast = function () {};
  });
  var b = new THREE.Box3().setFromObject(obj), sz = b.getSize(new THREE.Vector3());
  var k = o.k || 1;
  if (o.size) k = o.size / Math.max(0.001, Math.max(sz.x, sz.y, sz.z));
  else if (o.height) k = o.height / Math.max(0.001, sz.y);
  var root = new THREE.Group();
  obj.position.set(-(b.min.x + b.max.x) / 2, (o.keepY ? 0 : -b.min.y), -(b.min.z + b.max.z) / 2);
  root.add(obj);
  root.scale.setScalar(k);
  if (o.yaw) root.rotation.y = o.yaw;
  if (o.rx) obj.rotation.x = o.rx;
  if (o.rz) obj.rotation.z = o.rz;
  return { root: root, obj: obj, size: sz, k: k };
}

function madRemove(rec) {
  try {
    var i = MAD.live.indexOf(rec); if (i >= 0) MAD.live.splice(i, 1);
    if (rec.root && rec.root.parent) rec.root.parent.remove(rec.root);
    if (rec.root) rec.root.traverse(function (m) { if (m.isMesh && m.geometry && m.geometry.dispose) { /* geometry is shared by clones of the cached gltf: never dispose */ } });
  } catch (e) {}
  rec.dead = true;
}

function madOnDone(fx, fn) {
  if (!fx) { try { fn(); } catch (e) {} return; }
  var wrap = function () { if (wrap.ran) return; wrap.ran = true; try { fn(); } catch (e) {} };
  if (fx.__dfx) { (fx.doneFns || (fx.doneFns = [])).push(wrap); return; }
  if (typeof fx.done === "function") {
    var d0 = fx.done;
    fx.done = function () { wrap(); return d0.apply(this, arguments); };
    return;
  }
  (fx.madDoneFns || (fx.madDoneFns = [])).push(wrap);
}

function madSceneConnected(o) {
  try {
    var s = 0;
    while (o && s++ < 60) { if (o === scene) return true; o = o.parent; }
  } catch (e) {}
  return false;
}

// Find the visible anchor object and/or world position in an effect handle / fx record.
function madResolve(h) {
  var out = { parent: null, fx: null, x: null, y: null, z: null };
  try {
    if (!h) return out;
    try { if (h.fx && h.fx.__b6pair) h = h.fx.__b6pair; } catch (e) {}
    var fx = (h && h.fx) ? h.fx : h;
    try { if (fx && fx.__b6pair) fx = fx.__b6pair; } catch (e) {}
    if (fx && fx.isObject3D) { out.parent = fx; out.fx = h && h.fx ? h.fx : null; return out; }
    if (fx && fx.__dfx) {
      out.fx = fx;
      if (fx.centerObj && fx.centerObj.isObject3D) out.parent = fx.centerObj;
      else if (fx.objs && fx.objs[0] && fx.objs[0].isObject3D) out.parent = fx.objs[0];
      if (!out.parent) { out.x = fx.cx || 0; out.y = fx.cy || 0; out.z = fx.cz || 0; }
      return out;
    }
    if (fx && fx.fx && fx.fx !== fx) { var r2 = madResolve(fx.fx); if (r2.parent || r2.fx) { return r2; } }
    if (fx && fx.isGroup) { out.parent = fx; return out; }
    if (fx && fx.isMesh) { out.parent = fx; return out; }
    if (fx) {
      out.fx = fx;
      var cands = [fx.centerObj, fx.grp, fx.m, fx.mesh, fx.root, fx.obj, fx.g, fx.meshObj, fx.fx];
      if (fx.objs && fx.objs.length) { out.parent = fx.objs[0]; return out; }
      if (fx.items && fx.items.length) {
        for (var i = 0; i < fx.items.length; i++) { var it = fx.items[i]; if (it && (it.grp || it.root)) { out.parent = it.grp || it.root; return out; } if (it && it.m && it.m.isObject3D && it.m.visible !== false) { out.parent = it.m; return out; } }
        for (var j = 0; j < fx.items.length; j++) { var it2 = fx.items[j]; if (it2 && it2.m && it2.m.isObject3D) { out.parent = it2.m; return out; } }
      }
      for (var c = 0; c < cands.length; c++) { var v = cands[c]; if (v && v.isObject3D) { out.parent = v; return out; } if (Array.isArray(v) && v[0] && v[0].isObject3D) { out.parent = v[0]; return out; } }
      if (Array.isArray(fx)) { for (var a = 0; a < fx.length; a++) if (fx[a] && fx[a].isObject3D) { out.parent = fx[a]; return out; } }
      if (typeof fx.x === "number" && typeof fx.z === "number") { out.x = fx.x; out.y = fy(fx.y); out.z = fx.z; }
    }
  } catch (e) {}
  return out;
}
function fy(v) { return typeof v === "number" && isFinite(v) ? v : 0; }

// Attach one model instance for hook entry e on handle h (ret of the wrapped fx function), args of the call.
function madAttach(e, h, args) {
  if (!h) return;
  var fx = null, parent = null, wx = null, wy = null, wz = null;
  if (typeof e.at === "function") {
    // explicit world spot from the call args
    try { var p = e.at(args || []); if (p) { wx = fy(p.x); wy = fy(p.y); wz = fy(p.z); } } catch (er) { return; }
    if (wx == null) return;
    var f0 = h && h.fx ? h.fx : h;
    fx = f0 && (f0.__dfx || typeof f0.done === "function" || f0.madDoneFns) ? f0 : null;
  } else {
    var r = madResolve(h);
    parent = r.parent; fx = r.fx;
    if (!parent && r.x == null) return;
    if (!parent) { wx = r.x; wy = r.y; wz = r.z; }
  }
  // FX warm casts far below the map: skip so the warm pass never loads models.
  try {
    if (parent) { var wp = new THREE.Vector3(); parent.getWorldPosition(wp); if (wp.y < -250) return; }
    else if (wy != null && wy < -250) return;
  } catch (er) {}
  // one model per hook per effect
  if (fx) {
    var tags = fx.__madTags || (fx.__madTags = {});
    if (tags[e.id]) return;
    tags[e.id] = 1;
  }
  if (parent && e.tag) {
    var tg = parent.userData.madTags || (parent.userData.madTags = {});
    if (tg[e.tag]) return;
    tg[e.tag] = 1;
  }
  var gone = false, rec = null;
  if (fx) madOnDone(fx, function () { gone = true; if (rec) madRemove(rec); });
  MAD.get(e).then(function (gl) {
    if (gone) return;
    if (fx && (fx.__dead || fx.dead)) return;
    if (parent && !parent.parent) return;
    try {
      if (parent) { var wp1 = new THREE.Vector3(); parent.getWorldPosition(wp1); if (wp1.y < -250) return; }
      else if (wy != null && wy < -250) return;
    } catch (er) {}
    var o = Object.assign({}, e.o || {});
    if (e.yawFrom != null) { try { o.yaw = ((args && typeof args[e.yawFrom] === "number") ? args[e.yawFrom] : 0) + (o.yaw || 0); } catch (er) {} }
    var inst;
    try { inst = madBuild(gl, o); } catch (er) { MAD.err = String(er); return; }
    var root = inst.root;
    root.name = "made-" + e.k;
    if (parent && !e.world) {
      root.position.set(o.lx || 0, o.ly || 0, o.lz || 0);
      parent.add(root);
      rec = { root: root, parent: parent, fx: fx || null, slug: e.d + "/" + e.k };
    } else {
      root.position.set(wx != null ? wx : 0, (wy != null ? wy : 0), wz != null ? wz : 0);
      scene.add(root);
      rec = { root: root, fx: fx || null, slug: e.d + "/" + e.k, drop: false };
      rec.follow = function (r) {
        if (parent) {
          if (!madSceneConnected(parent)) { if (r.seenConn) r.drop = true; return; }
          r.seenConn = 1;
          var wp = new THREE.Vector3(); parent.getWorldPosition(wp);
          r.root.position.set(wp.x + (o.lx || 0), wp.y + (o.ly || 0), wp.z + (o.lz || 0));
        } else if (fx) {
          var q = madResolve(fx);
          if (q.parent) {
            if (!madSceneConnected(q.parent)) { if (r.seenConn) r.drop = true; return; }
            r.seenConn = 1;
            var wp2 = new THREE.Vector3(); q.parent.getWorldPosition(wp2);
            r.root.position.set(wp2.x + (o.lx || 0), wp2.y + (o.ly || 0), wp2.z + (o.lz || 0));
          } else {
            r.root.position.set(fy(q.x) + (o.lx || 0), fy(q.y) + (o.ly || 0), fy(q.z) + (o.lz || 0));
          }
        }
      };
      if (e.ttl) { rec.ttl = e.ttl; rec.age = 0; }
      if (e.at) rec.follow = null;
    }
    if (o.face !== false && !e.world && o.yaw && !e.yawFrom) root.rotation.y = o.yaw;
    MAD.live.push(rec);
    MAD.n++;
  }).catch(function (er) { MAD.err = String(er && er.message || er); });
}

// ---- wrap the declared fx functions ---------------------------------------------------------
function madInstall() {
  var hooks = MAD.hooks;
  for (var i = 0; i < hooks.length; i++) {
    var e = hooks[i];
    if (!e || e._on || !e.fn) continue;
    if (typeof e.fn === "string") {
      var nm = e.fn, f0 = null;
      // The page game code is one classic script scope (not window properties): resolve and assign
      // the fx function with a direct eval in this block's scope (the same scope the fx functions
      // are declared in), falling back to the global object.
      try { f0 = eval(nm); } catch (er) { f0 = null; }
      if (typeof f0 !== "function") { try { f0 = G_[nm]; } catch (er) { f0 = null; } }
      if (typeof f0 !== "function") { e._miss = 1; continue; }
      e._on = 1;
      (function (ent, name, orig) {
        ent.id = ent.d + "/" + ent.k + "/" + name;
        var w = function () {
          var ret = orig.apply(this, arguments);
          try { madAttach(ent, ret, arguments); } catch (er) { MAD.err = String(er); }
          return ret;
        };
        MAD._w = w;
        try { eval(name + " = MAD._w"); } catch (er) { try { G_[name] = w; } catch (er2) {} }
        MAD._w = null;
      })(e, nm, f0);
    } else if (typeof e.fn === "function") {
      e._on = 1;
    }
  }
}

// ---- per-frame: animate + cleanup -----------------------------------------------------------
var madLast = 0;
function madTick() {
  try {
    var now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    var dt = Math.min(0.1, Math.max(0.001, (now - madLast) / 1000)); madLast = now;
    try {
      if (typeof J !== "undefined" && J && J.pick && J.pick !== MAD.lastPick) {
        MAD.lastPick = J.pick;
        for (var h = 0; h < MAD.hooks.length; h++) {
          var e = MAD.hooks[h];
          if (e.a === J.pick) { try { madGet(e).catch(function () {}); } catch (er) {} }
        }
      }
    } catch (er) {}
    for (var i = MAD.live.length - 1; i >= 0; i--) {
      var r = MAD.live[i]; if (!r) continue;
      if (r.parent) { if (!r.parent.parent && r.hadParent) { madRemove(r); continue; } else if (r.parent.parent) r.hadParent = 1; }
      if (r.root && !r.root.parent) { madRemove(r); continue; }
      if (r.ttl) { r.age += dt; if (r.age >= r.ttl) { madRemove(r); continue; } }
      if (r.follow) { try { r.follow(r, dt); } catch (er) {} if (r.drop || !r.root.parent) { madRemove(r); continue; } }
      if (r.fx && r.fx.__dead) { madRemove(r); continue; }
    }
  } catch (er) { MAD.err = String(er); }
}
(window.XHK || (window.XHK = [])).push(madTick);

MAD.add = function (list) {
  if (!list) return;
  for (var i = 0; i < list.length; i++) { var e = list[i]; if (e && e.d && e.k) MAD.hooks.push(e); }
  madInstall();
};
MAD.url = madUrl;
MAD.get = madGet;
MAD.load = function (d, k) { return madGet({ d: d, k: k }); };
G_.MAD = MAD;
})();
