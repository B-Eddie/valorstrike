// ---------- SAGE (shared dfx runtime, real CC0 textures) ----------
// Barrier Orb: 4 rounded jade ice/stone segments rising from the ground.
function b6SageBarrier(p, yaw, opts) { try {
  p = dfxPP(p); var Y = yaw || 0, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = 30, G = b6G("slab", function () {
    var sh = new THREE.Shape(), w = 1.74, h = 2.18, r = 0.3;
    sh.moveTo(-w / 2 + r, 0); sh.lineTo(w / 2 - r, 0); sh.quadraticCurveTo(w / 2, 0, w / 2, r); sh.lineTo(w / 2, h - r); sh.quadraticCurveTo(w / 2, h, w / 2 - r, h); sh.lineTo(-w / 2 + r, h); sh.quadraticCurveTo(-w / 2, h, -w / 2, h - r); sh.lineTo(-w / 2, r); sh.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0);
    var g = new THREE.ExtrudeGeometry(sh, { depth: 0.56, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.1, bevelThickness: 0.1, curveSegments: 3 }); g.translate(0, 0, -0.28); return g; }), S = b6G("shard", function () { return new THREE.ConeGeometry(0.5, 1, 5); }), Rk = b6G("rough", function () { return new THREE.DodecahedronGeometry(1, 0); });
  var root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = -Y;
  var matIce = dfxMeshMat("vapor3", "norm", 0x5a9a86, 0.99, false), matIce2 = dfxMeshMat("vapor3", "norm", 0x8ac4b0, 0.99, false), matCore = dfxMeshMat("vapor2", "norm", 0x2a5f52, 0.98, false), matDeep = dfxMeshMat(null, "norm", 0x1b4a40, 0.98, false), matFrost = dfxMeshMat("vapor3", "norm", 0xd8f0e8, 0.97, false), matDark = dfxMeshMat("vapor2", "norm", 0x3a7a68, 0.98, false), matEdge = dfxMeshMat("magic5", "add", 0xa8e0cf, 0.08, false);
  try { matIce.flatShading = true; matIce.needsUpdate = true; matIce2.flatShading = true; matIce2.needsUpdate = true; matCore.flatShading = true; matCore.needsUpdate = true; matFrost.flatShading = true; matFrost.needsUpdate = true; } catch (e) {}
  var segs = [];
  for (var i = 0; i < 4; i++) {
    var sg = new THREE.Group(); sg.position.set((i - 1.5) * 1.86, 0, (i % 2 ? 0.06 : -0.04));
    var body = b6M(sg, G, matIce, 1, 1, 1, 0, 0, 0); body.renderOrder = 5;
    b6M(sg, G, matCore, 0.62, 0.7, 1.16, (i % 2 ? 0.14 : -0.13), 0.26, 0.2);
    b6M(sg, G, matEdge, 0.58, 0.62, 1.2, (i % 2 ? -0.16 : 0.15), 0.44, 0.22);
    // instanced rough rock layer: many chips in two draw calls per segment
    var imA = new THREE.InstancedMesh(Rk, matDark, 10), imB = new THREE.InstancedMesh(Rk, matFrost, 6);
    var m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3();
    for (var c = 0; c < 10; c++) { var ca = c * 2.3999 + i, cr = 0.1 + 0.62 * dfxRnd(c * 3.1 + i), cy = 0.3 + 1.7 * dfxRnd(c * 1.7 + i * 2), cz = 0.42 + 0.16 * dfxRnd(c + i * 5), cs = 0.18 + 0.24 * dfxRnd(c * 2.3 + i); v4.set(Math.cos(ca) * cr, cy, cz); e4.set(0.6 * dfxRnd(c + 1), ca, 0.6 * dfxRnd(c + 2)); q4.setFromEuler(e4); s4.set(cs, cs * (0.8 + 0.5 * dfxRnd(c + 4)), cs * 0.6); m4.compose(v4, q4, s4); imA.setMatrixAt(c, m4); }
    for (var c2 = 0; c2 < 6; c2++) { var ca2 = c2 * 1.7 + i * 0.7, cr2 = 0.15 + 0.58 * dfxRnd(c2 * 2.7 + i), cy2 = 0.4 + 1.55 * dfxRnd(c2 * 1.9 + i * 2), cz2 = 0.46 + 0.14 * dfxRnd(c2 + i * 5), cs2 = 0.22 + 0.26 * dfxRnd(c2 * 2.1 + i); v4.set(Math.cos(ca2) * cr2, cy2, cz2); e4.set(0.5 * dfxRnd(c2 + 3), ca2, 0.5 * dfxRnd(c2 + 4)); q4.setFromEuler(e4); s4.set(cs2, cs2 * (0.8 + 0.5 * dfxRnd(c2 + 5)), cs2 * 0.6); m4.compose(v4, q4, s4); imB.setMatrixAt(c2, m4); }
    imA.instanceMatrix.needsUpdate = true; imB.instanceMatrix.needsUpdate = true; imA.frustumCulled = false; imB.frustumCulled = false; sg.add(imA); sg.add(imB);
    root.add(sg); segs.push(sg);
  }
  scene.add(root);
  var fx = dfxNew(TTL, p.x, gy + 1.1, p.z); fx.objs.push(root); fx.centerObj = root; fx.b6segs = [];
  for (var j = 0; j < 4; j++) fx.b6segs.push(segs[j]);
  fx.b6_breakSeg = function (i) { if (segs[i]) { segs[i].visible = false; } };
  var st = dfxLayer(fx, "star3", "add", "bill", 22, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 16, false), fl = dfxLayer(fx, "flare1", "add", "bill", 5, false);
  var cY = Math.cos(-Y), sY = Math.sin(-Y);
  function W(lx, lz) { return { x: p.x + lx * cY + lz * sY, z: p.z - lx * sY + lz * cY }; }
  for (var k = 0; k < 18; k++) { var u = (dfxRnd(k * 2.1 + 3) - 0.5) * 8.4, h = 0.3 + dfxRnd(k + 5) * 1.7, q = W(u, (k % 2 ? 1 : -1) * 0.38);
    dfxCard(st, q.x, gy + h, q.z, 0, 0.05, 0, T0 + 0.15 + k * 0.03, TTL * 0.9, 0.22, 0.55, 0.75, 0.96, 1.0, 0.72, dfxRnd(k) * 6.3, 0.4, 0, 0.14, 0.8, 0.22, 1, 1); }
  for (var s = 0; s < 14; s++) { var u2 = (dfxRnd(s * 1.9 + 11) - 0.5) * 9.0, q2 = W(u2, (s % 2 ? 1 : -1) * 0.45);
    dfxCard(sm, q2.x, gy + 0.25, q2.z, 0, 0.35, 0, T0 + 0.08 + s * 0.04, TTL * 0.85, 0.6, 1.3, 0.6, 0.86, 0.84, 0.5, dfxRnd(s) * 6.3, 0.4, 0, 0.14, 0.7, 0.25, 1, 1); }
  for (var f = 0; f < 4; f++) { var qf = W((f - 1.5) * 2.05, 0.42); dfxCard(fl, qf.x, gy + 1.45, qf.z, 0, 0.02, 0, T0 + 0.55 + f * 0.08, 2.4, 0.5, 1.2, 0.65, 0.95, 1.0, 0.42, 0, 0.6, 0, 0.16, 0.72, 0.25, 1, 1); }
  for (var g = 0; g < 9; g++) { var qg = W((g / 8 - 0.5) * 9.2, 0); b6GR(fx, g % 2 ? "vapor3" : "light1", g % 2 ? "norm" : "add", qg.x, gy + 0.045 + (g % 2) * 0.006, qg.z, T0, TTL, 0.45, 1.15, g % 2 ? 0.25 : 0.55, g % 2 ? 0.55 : 0.85, g % 2 ? 0.5 : 0.85, 0.5, 0.12, 0.55, 0, 0); }
  fx.tick = function (dt, age) {
    var die = Math.min(1, Math.max(0, (TTL - age) / 0.45));
    for (var i = 0; i < 4; i++) { var a0 = i * 0.12, g = Math.min(1, Math.max(0, (age - a0) / 0.5)), up = 1 - Math.pow(1 - g, 3), hs = (i === 1 || i === 3) ? 0.86 : 1; segs[i].scale.set(1, Math.max(0.02, up * die * hs), 1); segs[i].position.y = 0; }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Slow Orb in flight: blue-white orb with an icy halo and pooled cold trail.
function b6SageSlowOrb(x, y, z) { try {
  var root = new THREE.Group(); root.position.set(x || 0, y || 0, z || 0), G = b6G("sph", function () { return new THREE.SphereGeometry(1, 18, 12); });
  var core = b6M(root, G, dfxMeshMat("vapor3", "norm", 0x8fd8ff, 0.97, false), 0.38, 0.38, 0.38, 0, 0, 0); core.renderOrder = 4;
  b6M(root, G, dfxMeshMat(null, "add", 0xe8fbff, 0.85, false), 0.2, 0.2, 0.2, 0, 0, 0);
  var halo = dfxSprite("magic5", 0x9fe8ff, 0.55, 1.9); root.add(halo);
  scene.add(root);
  var fx = dfxNew(1e9, root.position.x, root.position.y, root.position.z); fx.objs.push(root); fx.centerObj = root;
  var tr = dfxLayer(fx, "magic5", "add", "bill", 26, true), sp = dfxLayer(fx, "spark1", "add", "bill", 22, true);
  fx.b6_move = function (nx, ny, nz) { if (nx && nx.x !== undefined) root.position.set(nx.x, nx.y, nx.z); else root.position.set(nx || 0, ny || 0, nz || 0); };
  fx._ne = 0; fx.tick = function (dt, age) {
    core.rotation.y += dt * 2.2; halo.material.opacity = 0.62;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035; var s = dfxU.value, p = root.position;
      dfxCardEmit(tr, p.x, p.y, p.z, (dfxRnd(age * 13) - 0.5) * 0.25, 0.1 + dfxRnd(age * 17) * 0.15, (dfxRnd(age * 19) - 0.5) * 0.25, s, 0.42, 0.28, 0.06, 0.55, 0.82, 1.0, 0.5, 0, 1.2, 0, 0.1, 0.55, 0.4, 1, 1);
      dfxCardEmit(sp, p.x, p.y, p.z, (dfxRnd(age * 23) - 0.5) * 0.9, -0.25 + dfxRnd(age * 29) * 0.3, (dfxRnd(age * 31) - 0.5) * 0.9, s, 0.5, 0.12, 0.03, 0.72, 0.92, 1.0, 0.72, 0, 3.0, 4, 0.45, 0.6, 0.4, 1, 1);
    }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Slow Orb field: blue-white frost patch with radianite ice shards and cold mist.
function b6SageSlowField(p, r, seconds) { try {
  p = dfxPP(p); var R = r || 3.5, TTL = Math.max(1, seconds || 7), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 0.35, p.z);
  var coneG = b6G("cone", function () { return new THREE.ConeGeometry(0.5, 1, 5); }), discG = b6G("frostDisc", function () { return new THREE.CylinderGeometry(1, 1, 1, 28); }), grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  var disc = b6M(grp, discG, dfxMeshMat("vapor3", "norm", 0xa8d8ce, 0.78, false), R * 0.95, 0.035, R * 0.95, 0, 0.03, 0); disc.renderOrder = 2;
  var disc2 = b6M(grp, discG, dfxMeshMat("magic5", "add", 0x9fd8c8, 0.24, false), R * 0.66, 0.02, R * 0.66, 0, 0.06, 0); disc2.renderOrder = 2;
  var sh = [], mat = dfxMeshMat("vapor2", "norm", 0xb6e2d8, 0.97, false), mat2 = dfxMeshMat(null, "add", 0xd8f6ec, 0.4, false);
  for (var i = 0; i < 12; i++) { var a = i * 2.3999, rr = R * (0.12 + 0.76 * dfxRnd(i * 1.7 + 3)), h = 0.38 + dfxRnd(i + 7) * 0.55, sx = 0.72 + dfxRnd(i + 2) * 0.48, s = b6M(grp, coneG, i % 3 === 0 ? mat2 : mat, sx, h, sx, Math.cos(a) * rr, h * 0.42, Math.sin(a) * rr);
    s.rotation.set(Math.cos(a) * 0.22, a, Math.sin(a) * 0.22); s.userData = { h: h, d: (i % 9) * 0.025, sx: sx }; sh.push(s); }
  scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  var gd = b6L(fx, "vapor3", "norm", "ground", 2, false), gl = b6L(fx, "magic5", "add", "ground", 2, false), gr = b6L(fx, "light1", "add", "ground", 2, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.55, R * 1.04, 0.42, 0.7, 0.86, 0.84, 0.12, 0.6, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, R * 0.3, R * 0.86, 0.32, 0.62, 0.95, 0.42, 0.1, 0.55, 0, 0);
  dfxGroundAdd(gr, p.x, gy + 0.058, p.z, T0, TTL, R * 0.4, R * 0.78, 0.5, 0.72, 1.0, 0.18, 0.12, 0.55, 0, 0);
  var st = dfxLayer(fx, "star3", "add", "bill", 20, false), sm = dfxLayer(fx, "vapor2", "add", "bill", 18, false), sp = dfxLayer(fx, "spark1", "add", "bill", 22, true);
  for (var k = 0; k < 16; k++) { var a2 = k * 2.4, rr2 = R * (0.2 + 0.72 * dfxRnd(k + 5)), h2 = 0.25 + dfxRnd(k + 8) * 1.1; dfxCard(st, p.x + Math.cos(a2) * rr2, gy + h2, p.z + Math.sin(a2) * rr2, 0, 0.06, 0, T0 + 0.06 + k * 0.025, TTL * 0.9, 0.2, 0.5, 0.72, 0.92, 1.0, 0.7, a2, 0.5, 0, 0.14, 0.8, 0.25, 1, 1); }
  for (var m = 0; m < 14; m++) { var a3 = m * 2.2, rr3 = R * (0.2 + 0.75 * dfxRnd(m + 2)); dfxCard(sm, p.x + Math.cos(a3) * rr3, gy + 0.14, p.z + Math.sin(a3) * rr3, 0, 0.12, 0, T0 + 0.05 + m * 0.04, TTL * 0.86, 0.5, 1.15, 0.52, 0.78, 0.92, 0.34, a3, 0.4, 0, 0.15, 0.78, 0.2, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) {
    var g = Math.min(1, age / 0.4), out = 1 - Math.pow(1 - g, 3), die = Math.min(1, Math.max(0, (TTL - age) / 0.55));
    for (var i = 0; i < sh.length; i++) { var s = sh[i], h = s.userData.h, sx = s.userData.sx, tg = Math.min(1, Math.max(0, (age - s.userData.d) / 0.32)); tg = tg * tg * (3 - 2 * tg); var sc = tg * die; s.scale.set(sx * sc, Math.max(0.02, h * sc), sx * sc); }
    disc.scale.set(R * 0.92, 0.035, R * 0.92); disc2.scale.set(R * 0.62, 0.02, R * 0.62);
    grp.rotation.y += dt * 0.15;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.09; var sT = dfxU.value, a4 = dfxRnd(age * 11) * 6.3, r4 = R * (0.1 + 0.8 * dfxRnd(age * 13));
      dfxCardEmit(sp, p.x + Math.cos(a4) * r4, gy + 0.12, p.z + Math.sin(a4) * r4, 0, 0.45 + dfxRnd(age * 17) * 0.4, 0, sT, 0.7, 0.12, 0.03, 0.72, 0.92, 1.0, 0.6 * die, 0, 2.2, 0, 0.1, 0.55, 0.35, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Healing Orb: green orb and soft green heal glow.
function b6SageHeal(x, y, z) { try {
  var px = x || 0, py = y || 0, pz = z || 0, gy = dfxGY(px, pz, py), TTL = 5, T0 = dfxU.value, G = b6G("sph", function () { return new THREE.SphereGeometry(1, 18, 12); });
  var root = new THREE.Group(); root.position.set(px, Math.min(py, gy + 0.25), pz);
  var orb = b6M(root, G, dfxMeshMat("vapor2", "norm", 0x58e094, 0.98, false), 0.58, 0.58, 0.58, 0, 1.22, 0); orb.renderOrder = 4;
  b6M(root, G, dfxMeshMat(null, "add", 0xd8ffe4, 0.8, false), 0.32, 0.32, 0.32, 0, 1.22, 0);
  var halo = dfxSprite("magic5", 0x7ff0b4, 0.4, 2.8); halo.position.set(0, 1.22, 0); root.add(halo);
  scene.add(root);
  var fx = dfxNew(TTL, px, gy + 1.0, pz); fx.objs.push(root); fx.b6_root = root; fx.centerObj = root;
  var gr = dfxLayer(fx, "magic5", "add", "ground", 2, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 2, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 16, false), st = dfxLayer(fx, "star3", "add", "bill", 20, false), sp = dfxLayer(fx, "spark1", "add", "bill", 24, false), col = dfxLayer(fx, "magic5", "add", "bill", 20, false), grn = dfxLayer(fx, "magic5", "add", "ground", 1, false);
  dfxGroundAdd(gr, px, gy + 0.05, pz, T0, TTL, 0.7, 2.2, 0.5, 0.95, 0.56, 0.62, 0.12, 0.5, 0, 0);
  dfxGroundAdd(gd, px, gy + 0.045, pz, T0, TTL, 0.8, 2.0, 0.34, 0.7, 0.38, 0.52, 0.12, 0.55, 0, 0);
  for (var i = 0; i < 16; i++) { var a = i * 2.4, rr = 0.2 + 0.6 * dfxRnd(i + 3), h = 0.25 + dfxRnd(i + 7) * 1.8; dfxCard(st, px + Math.cos(a) * rr, gy + h, pz + Math.sin(a) * rr, 0, 0.28 + 0.2 * dfxRnd(i), 0, T0 + 0.1 + i * 0.05, 1.4, 0.22, 0.48, 0.62, 0.98, 0.72, 0.75, a, 0.7, 0, 0.16, 0.72, 0.25, 1, 1); }
  for (var j = 0; j < 18; j++) { var a2 = j * 2.3, rr2 = 0.12 + 0.5 * dfxRnd(j + 5), h2 = 0.12 + dfxRnd(j + 9) * 2.0; dfxCard(sp, px + Math.cos(a2) * rr2, gy + h2, pz + Math.sin(a2) * rr2, Math.cos(a2) * 0.06, 0.45 + 0.35 * dfxRnd(j + 2), Math.sin(a2) * 0.06, T0 + 0.08 + j * 0.06, 1.25, 0.16, 0.03, 0.62, 0.98, 0.72, 0.8, 0, 2.0, 0, 0.12, 0.66, 0.3, 1, 1); }
  for (var k = 0; k < 12; k++) { var a3 = k * 2.2, rr3 = 0.15 + 0.55 * dfxRnd(k + 4); dfxCard(sm, px + Math.cos(a3) * rr3, gy + 0.15, pz + Math.sin(a3) * rr3, 0, 0.3, 0, T0 + 0.06 + k * 0.05, TTL * 0.8, 0.45, 1.05, 0.36, 0.82, 0.52, 0.34, a3, 0.4, 0, 0.16, 0.8, 0.2, 1, 1); }
  for (var c = 0; c < 14; c++) { var a4 = c * 2.5, rr4 = 0.1 + 0.45 * dfxRnd(c + 6), h4 = 0.3 + dfxRnd(c + 3) * 1.7; dfxCard(col, px + Math.cos(a4) * rr4, gy + h4, pz + Math.sin(a4) * rr4, 0, 0.35, 0, T0 + 0.05 + c * 0.04, TTL * 0.86, 0.55, 1.15, 0.38, 0.86, 0.52, 0.26, a4, 0.4, 0, 0.14, 0.82, 0.22, 1, 1.7); }
  fx._ne = 0; fx.tick = function (dt, age) {
    var g = Math.min(1, age / 0.35), die = Math.max(0, Math.min(1, (TTL - age) / 0.5)); orb.rotation.y += dt * 1.8; orb.position.y = 1.22 + Math.sin(age * 2.8) * 0.09; halo.position.y = orb.position.y; halo.scale.setScalar(2.0 * (0.8 + 0.15 * Math.sin(age * 4)));
    fx.centerObj = root;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.07; var sT = dfxU.value, a5 = dfxRnd(age * 9) * 6.3, r5 = 0.1 + 0.55 * dfxRnd(age * 7); dfxCardEmit(sp, px + Math.cos(a5) * r5, gy + 0.15, pz + Math.sin(a5) * r5, 0, 0.55, 0, sT, 0.8, 0.16, 0.03, 0.62, 0.98, 0.72, 0.7 * die, 0, 2.0, 0, 0.12, 0.62, 0.3, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Resurrection: green ally glow, rising light column and ground ring.
function b6SageResurrection(p) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), TTL = 3.4, T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 1.4, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var G = b6G("sph", function () { return new THREE.SphereGeometry(1, 18, 12); });
  var spirit = b6M(root, G, dfxMeshMat("magic5", "add", 0x8fffd0, 0.7, false), 0.32, 0.55, 0.32, 0, 1.0, 0); spirit.renderOrder = 5;
  b6M(root, G, dfxMeshMat(null, "add", 0xe8fff0, 0.5, false), 0.16, 0.28, 0.16, 0, 1.25, 0);
  var cylG = b6G("cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); });
  b6M(root, cylG, dfxMeshMat(null, "add", 0x7fffc0, 0.14, false), 0.78, 2.7, 0.78, 0, 1.35, 0).renderOrder = 3;
  var r1 = b6RingMesh(root, 1.05, 0.07, 0x8fffd0, 0.7), r2 = b6RingMesh(root, 0.55, 0.09, 0xe8fff4, 0.65);
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var gr = dfxLayer(fx, "magic5", "add", "ground", 3, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 2, false), col = dfxLayer(fx, "magic5", "add", "bill", 30, false), tr = dfxLayer(fx, "trace1", "add", "bill", 16, false), st = dfxLayer(fx, "star3", "add", "bill", 26, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 18, false), sp = dfxLayer(fx, "spark1", "add", "bill", 28, false);
  dfxGroundAdd(gr, p.x, gy + 0.05, p.z, T0, TTL, 0.65, 1.7, 0.42, 0.95, 0.62, 0.55, 0.1, 0.55, 0, 0);
  dfxGroundAdd(gr, p.x, gy + 0.056, p.z, T0 + 0.2, 1.4, 0.8, 2.9, 0.32, 0.85, 0.55, 0.48, 0.12, 0.55, 0, 0);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, 0.75, 1.65, 0.22, 0.58, 0.38, 0.45, 0.12, 0.6, 0, 0);
  for (var i = 0; i < 22; i++) { var a = i * 2.3999, rr = 0.85 * Math.sqrt(dfxRnd(i + 3)), h = 0.2 + dfxRnd(i + 7) * 3.0; dfxCard(col, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.05, 0.45 + 0.4 * dfxRnd(i + 2), Math.sin(a) * 0.05, T0 + 0.03 + i * 0.02, TTL * 0.95, 0.42, 1.1, 0.42, 0.95, 0.64, 0.42, a, 0.4, 0, 0.14, 0.8, 0.22, 1, 1.9); }
  for (var j = 0; j < 12; j++) { var a2 = j * 2.5, rr2 = 0.15 + 0.55 * dfxRnd(j + 5), h2 = 0.25 + dfxRnd(j + 8) * 2.5; dfxCard(tr, p.x + Math.cos(a2) * rr2, gy + h2, p.z + Math.sin(a2) * rr2, 0, 0.5, 0, T0 + 0.08 + j * 0.03, TTL * 0.85, 0.14, 0.3, 0.68, 1.0, 0.82, 0.72, a2, 0.3, 0, 0.12, 0.74, 0.2, 1, 3.4); }
  for (var k = 0; k < 20; k++) { var a3 = k * 2.4, rr3 = 0.12 + 0.8 * dfxRnd(k + 4), h3 = 0.25 + dfxRnd(k + 6) * 2.6; dfxCard(st, p.x + Math.cos(a3) * rr3, gy + h3, p.z + Math.sin(a3) * rr3, 0, 0.32, 0, T0 + 0.06 + k * 0.035, TTL * 0.82, 0.2, 0.46, 0.64, 1.0, 0.78, 0.78, a3, 0.6, 0, 0.14, 0.75, 0.25, 1, 1); }
  for (var m = 0; m < 16; m++) { var a4 = m * 2.3, rr4 = 0.2 + 0.7 * dfxRnd(m + 2); dfxCard(sm, p.x + Math.cos(a4) * rr4, gy + 0.2, p.z + Math.sin(a4) * rr4, 0, 0.35, 0, T0 + 0.04 + m * 0.05, TTL * 0.86, 0.55, 1.3, 0.36, 0.82, 0.56, 0.42, a4, 0.4, 0, 0.14, 0.8, 0.22, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) {
    var g = Math.min(1, age / 0.6), out = 1 - Math.pow(1 - g, 3), die = Math.max(0, Math.min(1, (TTL - age) / 0.5));
    root.scale.set(0.65 + 0.35 * out, Math.max(0.02, out * die), 0.65 + 0.35 * out); spirit.position.y = 0.45 + 1.25 * Math.min(1, age / 2.2); r1.rotation.z += dt * 0.8; r2.rotation.z -= dt * 1.2;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.07; var sT = dfxU.value, a5 = dfxRnd(age * 11) * 6.3, r5 = 0.1 + 0.7 * dfxRnd(age * 13); dfxCardEmit(sp, p.x + Math.cos(a5) * r5, gy + 0.15, p.z + Math.sin(a5) * r5, 0, 0.85 + dfxRnd(age * 17) * 0.6, 0, sT, 1.0, 0.14, 0.03, 0.62, 1.0, 0.76, 0.8 * die, 0, 1.8, 0, 0.1, 0.6, 0.3, 1, 1); }
  };
  fx.b6_flash = function () { fx.hidden = false; };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

(function () {
  if (typeof sgxBarrierWall === "function") sgxBarrierWall = b6Wrap(sgxBarrierWall, b6SageBarrier);
  if (typeof sgxSlowOrb === "function") sgxSlowOrb = b6Wrap(sgxSlowOrb, b6SageSlowOrb);
  if (typeof sgxSlowField === "function") sgxSlowField = b6Wrap(sgxSlowField, b6SageSlowField);
  if (typeof sgxHeal === "function") sgxHeal = b6Wrap(sgxHeal, b6SageHeal);
  if (typeof sgxResurrection === "function") sgxResurrection = b6Wrap(sgxResurrection, b6SageResurrection);
})();
