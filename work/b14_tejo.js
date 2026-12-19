// Tejo Stealth Drone (C): small low dark charcoal/olive ground drone with amber sensor lights; scan pulse is a volumetric amber wave (no flat ring).
function b14TejoDrone(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(8.6, p.x, gy + 0.5, p.z), G = { box: b14Box(), cyl: b14Cyl(), sph: b14Sph(), cone: b14Cone() };
  const root = b14Grp(fx, p.x, gy + 0.54, p.z); root.scale.setScalar(1.45); fx.centerObj = root;
  const bodyM = b14Mat(fx, 0x33362a, false, 0.98), darkM = b14Mat(fx, 0x14160f, false, 0.98), steelM = b14Mat(fx, 0x4a4f42, false, 0.98), amberAdd = b14Mat(fx, 0xffb23c, true, 0.95), amberN = b14Mat(fx, 0xffb23c, false, 0.98);
  b14Mesh(fx, root, G.box, bodyM, 0.5, 0.2, 0.72, 0, 0, 0);
  b14Mesh(fx, root, G.box, steelM, 0.56, 0.06, 0.5, 0, 0.13, -0.04);
  b14Mesh(fx, root, G.box, darkM, 0.46, 0.1, 0.28, 0, 0.02, 0.35);
  b14Mesh(fx, root, G.box, amberAdd, 0.32, 0.035, 0.03, 0, 0.12, 0.372);
  b14Mesh(fx, root, G.sph, amberN, 0.075, 0.075, 0.06, 0, 0.03, 0.42);
  b14Mesh(fx, root, G.cyl, darkM, 0.06, 0.09, 0.06, 0, 0.18, 0.26);
  b14Mesh(fx, root, G.sph, amberAdd, 0.035, 0.035, 0.035, 0, 0.24, 0.26);
  const wheels = []; for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, sz = i > 1 ? 1 : -1; const w = b14Mesh(fx, root, G.cyl, darkM, 0.26, 0.13, 0.26, sx * 0.3, -0.12, sz * 0.24, 0, 0, Math.PI / 2); b14Mesh(fx, w, G.cyl, steelM, 0.45, 1.05, 0.45, 0, 0, 0, 0, 0, 0); wheels.push(w); }
  b14Mesh(fx, root, G.cyl, steelM, 0.015, 0.28, 0.015, 0.15, 0.31, -0.2); b14Mesh(fx, root, G.sph, amberAdd, 0.026, 0.026, 0.026, 0.15, 0.46, -0.2);
  const g1 = b14Spr(fx, root, "magic5", 0xffb23c, 0.85, 0.88, 0, 0.05, 0.42), g2 = b14Spr(fx, root, "magic5", 0xffa428, 0.55, 1.15, 0, 0.1, 0.14), g3 = b14Spr(fx, root, "star3", 0xffd27a, 0.8, 0.42, 0, 0.05, 0.42), g4 = b14Spr(fx, root, "magic5", 0xffc45a, 0.55, 1.8, 0, 0.4, 0);
  const dust = dfxLayer(fx, "vapor2", "norm", "bill", 24, true); fx._ne = 0;
  fx.tick = function (dt, age) { root.position.y += Math.sin(age * 2.6) * 0.0007; root.rotation.z = Math.sin(age * 2.2) * 0.015; const bl = (age % 1.1) < 0.55 ? 1 : 0.3; g1.material.opacity = 0.82 * bl; g2.material.opacity = 0.55; g3.material.opacity = 0.75 * bl; g4.material.opacity = 0.42; amberAdd.opacity = 0.7 + 0.3 * bl; for (let i = 0; i < wheels.length; i++) wheels[i].rotation.x += dt * 6;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.12; const s = dfxU.value, q = root.position; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 13 + i * 3.1) * 6.3; b13E(dust, q.x + Math.cos(a) * 0.4, gy + 0.08, q.z + Math.sin(a) * 0.4, Math.cos(a) * 0.45, 0.2, Math.sin(a) * 0.45, 0.65, 0.3, 0.8, 0.5, 0.46, 0.36, 0.28, { rot: a, rspd: 0.8, fo: 0.55, shrink: 0.4 }); } } };
  b14Done(fx); const h = dfxHandle(fx); h.move = function (x, y, z) { root.position.set(x, (Number.isFinite(y) ? y : gy) + 0.54, z); fx.cx = x; fx.cz = z; fx.centerObj = root; }; return h; } catch (e) { dfxErr(e); return null; } }
function b14TejoDroneScan(p, r) { try {
  p = dfxPP(p); const R = r || 16, gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(1.1, p.x, gy + 0.6, p.z), G = { cyl: b14Cyl() };
  const wm = b14Mat(fx, 0xffb23c, true, 0.5), wm2 = b14Mat(fx, 0xffe0a0, true, 0.7), wg = b14Geo("droneWave", function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 36, 2, true); });
  const w1 = b14Mesh(fx, null, wg, wm, 1, 0.5, 1, p.x, gy + 0.28, p.z), w2 = b14Mesh(fx, null, wg, wm2, 0.8, 0.3, 0.8, p.x, gy + 0.24, p.z);
  const beam = b14Mesh(fx, null, G.cyl, b14Mat(fx, 0xffc24c, true, 0.4), 0.08, Math.max(0.8, (p.y || gy + 1) - gy + 0.6), 0.08, p.x, gy + 0.65, p.z);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 70], ["st", "star3", "add", 30], ["sp", "spark4", "add", 50]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 42; i++) { const a = i * 0.1496 + 0.1, rr = R * (0.35 + 0.55 * dfxRnd(i * 2.3 + 1)); b13Card(i % 3 === 0 ? L.st : L.mg, p.x + Math.cos(a) * 0.5, gy + 0.15 + dfxRnd(i + 3) * 1.3, p.z + Math.sin(a) * 0.5, Math.cos(a) * rr * 1.4, 0.35 + dfxRnd(i + 5) * 0.7, Math.sin(a) * rr * 1.4, T0 + 0.03 + (rr / R) * 0.55, 0.5, 0.4, 0.9, 1.0, 0.76, 0.32, 0.9, { rot: a, rspd: 1.2, fo: 0.45, shrink: 0.45, ax: 1, ay: 1.4 }); }
  b14Spray(L.sp, p.x, gy + 0.3, p.z, T0 + 0.05, 26, 9.0, [1.0, 0.72, 0.3], [1.0, 0.92, 0.66], 0.22, 0.04, 0.5, 1.2);
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.7), e = 1 - Math.pow(1 - k, 2), rr = 0.5 + R * 1.05 * e, die = Math.max(0, 1 - age / 1.1); w1.scale.set(rr, 0.42 + 0.4 * (1 - k), rr); w2.scale.set(rr * 0.8, 0.26 + 0.24 * (1 - k), rr * 0.8); wm.opacity = 0.42 * (1 - k) * die; wm2.opacity = 0.6 * (1 - k) * die; w1.visible = k < 1; w2.visible = k < 1; beam.material.opacity = 0.4 * (1 - Math.min(1, age / 0.5)); };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Tejo Special Delivery (Q): orange-yellow blast with grey smoke and flying dark debris; no flat ring or fire pool.
function b14TejoSpecialBoom(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(1.35, p.x, gy + 1.0, p.z), G = { sph: b14Sph() };
  const root = b14Grp(fx, p.x, gy + 0.2, p.z); fx.centerObj = root;
  const fl = b14Spr(fx, root, "flare1", 0xffb33c, 1, 1.0, 0, 0.8, 0), st = b14Spr(fx, root, "star3", 0xffffe0, 0.95, 0.6, 0, 0.8, 0), mg = b14Spr(fx, root, "magic5", 0xff7a1e, 0.9, 1.6, 0, 0.7, 0);
  const cm = b14Mat(fx, 0xfff0c0, true, 1), core = b14Mesh(fx, null, G.sph, cm, 0.4, 0.4, 0.4, p.x, gy + 0.7, p.z);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 70], ["st", "star3", "add", 44], ["sp", "spark4", "add", 70], ["fire", "vapor2", "add", 70], ["smoke", "smoke", "norm", 60], ["smk2", "vapor3", "norm", 50]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 30; i++) { const a = dfxRnd(i * 2.3 + 1) * 6.283, rr = 0.15 + dfxRnd(i * 1.7 + 4) * 1.7, h = 0.2 + dfxRnd(i * 3.1 + 6) * 2.2; b13Card(L.fire, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.9, 0.7 + dfxRnd(i + 3) * 1.4, Math.sin(a) * 0.9, T0 + 0.005 + dfxRnd(i * 5.1) * 0.06, 0.55 + dfxRnd(i * 1.9) * 0.25, 0.9 + dfxRnd(i + 8) * 0.7, 1.9 + dfxRnd(i + 9) * 0.8, 1.0, 0.52 + dfxRnd(i + 2) * 0.2, 0.1, 0.82, { rot: a, rspd: 2.0, fo: 0.45, shrink: 0.42, ax: 1, ay: 1.5 }); }
  for (let i = 0; i < 26; i++) { const a = i * 0.2417 + 0.2, v = 6.0 + dfxRnd(i + 3) * 5.0; b13Card(i % 3 === 0 ? L.sp : L.mg, p.x, gy + 0.8, p.z, Math.cos(a) * v, 1.2 + dfxRnd(i + 5) * 3.0, Math.sin(a) * v, T0 + 0.01, 0.42 + dfxRnd(i + 6) * 0.2, i % 3 === 0 ? 0.2 : 0.42, 0.06, 1.0, i % 3 === 0 ? 0.85 : 0.65, i % 3 === 0 ? 0.45 : 0.25, 0.95, { rot: a, rspd: 0.8, fo: 0.35, shrink: 0.55, ax: i % 3 === 0 ? 0.35 : 1, ay: i % 3 === 0 ? 2.6 : 1 }); }
  b14Spray(L.st, p.x, gy + 0.8, p.z, T0, 22, 10.0, [1.0, 0.72, 0.28], [1.0, 0.94, 0.72], 0.34, 0.05, 0.6, 2.2);
  for (let i = 0; i < 16; i++) { const a = dfxRnd(i * 3.7 + 2) * 6.283, rr = 0.4 + dfxRnd(i + 4) * 1.6, h = 0.3 + dfxRnd(i * 2.1 + 7) * 1.5; b13Card(i % 2 ? L.smoke : L.smk2, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.6 + dfxRnd(i + 6) * 0.9, Math.sin(a) * 0.5, T0 + 0.05 + i * 0.012, 0.85 + dfxRnd(i + 9) * 0.35, 1.0 + dfxRnd(i + 2) * 0.6, 2.1 + dfxRnd(i + 3) * 0.7, 0.28 + dfxRnd(i + 4) * 0.08, 0.27, 0.25, 0.62, { rot: a, rspd: 0.8, fo: 0.55, shrink: 0.35, ax: 1, ay: 1 }); }
  for (let i = 0; i < 18; i++) { const a = dfxRnd(i * 4.3 + 5) * 6.283, v = 3.5 + dfxRnd(i + 3) * 3.5, rr = 0.1; b13Card(L.sp, p.x, gy + 0.5, p.z, Math.cos(a) * v, 2.8 + dfxRnd(i + 5) * 3.2, Math.sin(a) * v, T0 + 0.01 + i * 0.004, 0.6, 0.2, 0.05, 0.34, 0.26, 0.16, 0.95, { rot: a, rspd: 5.0, grav: 7, fo: 0.5, shrink: 0.4 }); }
  b13Card(L.mg, p.x, gy + 0.8, p.z, 0, 0, 0, T0, 0.28, 1.4, 3.4, 1.0, 0.68, 0.22, 0.95, { rot: 0, rspd: 0.6, fo: 0.3, shrink: 0.4 });
  b13Card(L.st, p.x, gy + 0.9, p.z, 0, 0, 0, T0 + 0.005, 0.3, 1.0, 2.5, 1.0, 0.94, 0.66, 0.95, { rot: 0.8, rspd: 1.2, fo: 0.3, shrink: 0.45 });
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.2), o = Math.max(0, 1 - age / 0.6); fl.scale.setScalar(1.0 + k * 3.2); fl.material.opacity = 0.9 * Math.max(0, 1 - age / 0.32); st.scale.setScalar(0.6 + k * 2.3); st.material.opacity = 0.95 * Math.max(0, 1 - age / 0.3); mg.scale.setScalar(1.6 + k * 2.6); mg.material.opacity = 0.85 * Math.max(0, 1 - age / 0.5); core.scale.setScalar(0.4 + k * 1.3); cm.opacity = Math.max(0, 1 - age / 0.26); root.visible = o > 0.01; };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Tejo Guided Salvo (E): low-flying grey missiles with orange exhaust and pale smoke trails; three orange-yellow pulses in an 8 m circle (no dome bubble, no ring).
function b14TejoGuidedSalvo(pts) { try {
  if (!pts || pts.length < 2) return null; const out = [], G = { cyl: b14Cyl(), cone: b14Cone(), sph: b14Sph(), box: b14Box() };
  let delay = 0.55, gap = 0.8, pulses = 3, fly = 0.6;
  try { const S = A18C.salvo; if (S) { fly = Math.min(0.85, Math.max(0.35, Math.hypot(pts[0] - player.x, pts[1] - player.z) / (S.fly || 30))); delay = fly + 0.25; gap = S.gap || 0.8; pulses = S.pulses || 3; } } catch (e) {}
  for (let i = 0; i + 1 < pts.length && i < 4; i += 2) {
    const x = pts[i], z = pts[i + 1], gy = b13Ground(x, z, player.y || 0), T0 = dfxU.value, ttl = delay + gap * (pulses - 1) + 1.3, fx = dfxNew(ttl, x, gy + 0.8, z);
    const L = {}; for (const [k, t, b, m] of [["smoke", "smoke", "norm", 90], ["smk2", "vapor2", "norm", 70], ["fire", "vapor2", "add", 70], ["mg", "magic5", "add", 80], ["sp", "spark4", "add", 60], ["st", "star3", "add", 30]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
    const ox = (player && typeof player.x === "number" ? player.x : x - 8), oz = (player && typeof player.z === "number" ? player.z : z - 8), oy = (player && typeof player.y === "number" ? player.y : gy) + 0.8;
    const ms = []; for (let m = 0; m < 3; m++) { const g = b14Grp(fx, ox, oy, oz); const body = b14Mesh(fx, g, G.cyl, b14Mat(fx, 0x3a3d44, false, 0.98), 0.09, 0.42, 0.09, 0, 0, 0, Math.PI / 2, 0, 0); const tip = b14Mesh(fx, g, G.cone, b14Mat(fx, 0x24262c, false, 0.98), 0.1, 0.22, 0.1, 0, 0, 0.3, Math.PI / 2, 0, 0); const fin = b14Mesh(fx, g, G.box, b14Mat(fx, 0x1c1e24, false, 0.98), 0.22, 0.03, 0.12, 0, 0, -0.16); const ex = b14Mesh(fx, g, G.sph, b14Mat(fx, 0xffa030, true, 0.95), 0.11, 0.11, 0.16, 0, 0, -0.24); const eg = b14Spr(fx, g, "magic5", 0xffa030, 0.85, 0.55, 0, 0, -0.26); g.visible = false; ms.push({ g, ex, eg, start: T0 + m * 0.1 }); }
    for (let pidx = 0; pidx < pulses; pidx++) {
      const bt = T0 + delay + pidx * gap;
      for (let j = 0; j < 26; j++) { const a = dfxRnd(j * 2.7 + pidx * 7 + 1) * 6.283, rr = 0.2 + dfxRnd(j * 1.9 + 4) * 3.1, h = 0.15 + dfxRnd(j * 3.3 + 6) * 1.9; b13Card(L.fire, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.9, 0.7 + dfxRnd(j + 3) * 1.5, Math.sin(a) * 0.9, bt + dfxRnd(j * 5.1) * 0.06, 0.5 + dfxRnd(j * 1.3) * 0.22, 1.0 + dfxRnd(j + 8) * 0.7, 2.0 + dfxRnd(j + 9) * 0.9, 1.0, 0.5 + dfxRnd(j + 2) * 0.22, 0.1, 0.82, { rot: a, rspd: 2.0, fo: 0.45, shrink: 0.42, ax: 1, ay: 1.4 }); }
      for (let j = 0; j < 18; j++) { const a = j * 0.349 + pidx * 0.3, v = 4.2 + dfxRnd(j + pidx * 3 + 2) * 4.0; b13Card(j % 3 === 0 ? L.st : L.mg, x, gy + 0.8, z, Math.cos(a) * v, 1.0 + dfxRnd(j + 4) * 2.2, Math.sin(a) * v, bt + 0.01, 0.42, j % 3 === 0 ? 0.34 : 0.5, 0.07, 1.0, j % 3 === 0 ? 0.9 : 0.72, j % 3 === 0 ? 0.52 : 0.28, 0.94, { rot: a, rspd: 1.4, fo: 0.4, shrink: 0.5 }); }
      b14Spray(L.sp, x, gy + 0.8, z, bt + 0.01, 20, 9.5, [1.0, 0.72, 0.3], [1.0, 0.94, 0.7], 0.28, 0.05, 0.55, 2.0);
      for (let j = 0; j < 10; j++) { const a = dfxRnd(j * 3.1 + pidx * 5 + 3) * 6.283, rr = 0.4 + dfxRnd(j + 4) * 2.0, h = 0.4 + dfxRnd(j * 2.3 + 6) * 1.4; b13Card(j % 2 ? L.smoke : L.smk2, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.6 + dfxRnd(j + 7) * 0.9, Math.sin(a) * 0.5, bt + 0.05 + j * 0.01, 0.85, 1.1 + dfxRnd(j + 9) * 0.5, 2.0 + dfxRnd(j + 2) * 0.5, 0.3, 0.29, 0.28, 0.55, { rot: a, rspd: 0.7, fo: 0.58, shrink: 0.35 }); }
      b13Card(L.mg, x, gy + 0.8, z, 0, 0, 0, bt, 0.26, 1.2, 3.0, 1.0, 0.68, 0.24, 0.9, { rot: 0, rspd: 0.6, fo: 0.3, shrink: 0.4 });
    }
    // trails: low missile path with grey-white smoke puffs and orange exhaust (pre-emitted on each flight)
    for (let m = 0; m < ms.length; m++) { const st0 = ms[m].start; for (let k = 0; k < 14; k++) { const t = k / 14, px = ox + (x - ox) * t, pz = oz + (z - oz) * t, py = oy + (gy + 0.7 - oy) * t + Math.sin(t * 3.14) * 0.25, b = st0 + t * fly * 0.95; b13Card(L.smoke, px, py + 0.05, pz, (dfxRnd(k + m * 3) - 0.5) * 0.5, 0.35 + dfxRnd(k + 2) * 0.4, (dfxRnd(k + 5) - 0.5) * 0.5, b, 0.8, 0.42, 1.25, 0.76, 0.76, 0.78, 0.45, { rot: k * 1.3, rspd: 0.8, fo: 0.6, shrink: 0.25 }); if (k % 2 === 0) b13Card(L.mg, px, py, pz, (dfxRnd(k + m) - 0.5) * 0.3, 0.2, (dfxRnd(k + m + 4) - 0.5) * 0.3, b - 0.02, 0.26, 0.34, 0.52, 1.0, 0.5, 0.12, 0.85, { rot: k * 2.1, rspd: 2.0, fo: 0.4, shrink: 0.5 }); } }
    fx.tick = function (dt, age) { for (let m = 0; m < ms.length; m++) { const mm = ms[m], t = (age - (mm.start - T0)) / fly; mm.g.visible = t > 0 && t < 1.02; if (mm.g.visible) { const k = Math.max(0, Math.min(1, t)), px = ox + (x - ox) * k, pz = oz + (z - oz) * k, py = oy + (gy + 0.65 - oy) * k + Math.sin(k * 3.14) * 0.25; mm.g.position.set(px, py, pz); mm.g.rotation.y = Math.atan2(x - ox, z - oz); mm.eg.material.opacity = 0.75 + 0.2 * Math.sin(age * 30 + m); } } };
    b14Done(fx); out.push(dfxHandle(fx));
  }
  return out; } catch (e) { dfxErr(e); return null; } }
// Tejo Armageddon (X): rolling wave of orange-yellow fireballs with dark/grey smoke and debris along a 26 m lane; no flame wall, no single dome.
function b14TejoArmageddon(p, d) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, dx0 = d && d.x != null ? d.x : 0, dz0 = d && d.z != null ? d.z : 1, dl = Math.hypot(dx0, dz0) || 1, dx = dx0 / dl, dz = dz0 / dl, rx = -dz, rz = dx;
  const fx = dfxNew(3.6, p.x + dx * 13, gy + 1.0, p.z + dz * 13), G = { sph: b14Sph() };
  const L = {}; for (const [k, t, b, m] of [["fire", "vapor2", "add", 220], ["mg", "magic5", "add", 70], ["smoke", "smoke", "norm", 150], ["smk2", "vapor3", "norm", 100], ["sp", "spark4", "add", 100], ["st", "star3", "add", 30]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  const waves = 12, W = 7.5;
  for (let i = 0; i < waves; i++) {
    const f = 1.2 + i * 1.75, cx = p.x + dx * f, cz = p.z + dz * f, b = T0 + i * 0.14, sz = 0.95 + 0.3 * dfxRnd(i * 2.1 + 3);
    for (let j = 0; j < 10; j++) { const off = (dfxRnd(i * 3.1 + j * 2.3 + 1) - 0.5) * 0.85 * W, f2 = (dfxRnd(i * 2.7 + j + 4) - 0.5) * 1.4, x = cx + rx * off + dx * f2, z = cz + rz * off + dz * f2, h = 0.18 + dfxRnd(i * 1.9 + j * 1.7 + 6) * 1.7, rr = 0.35 + dfxRnd(i + j * 2.1 + 8) * 0.9;
      b13Card(j === 0 ? L.mg : L.fire, x, gy + h, z, (dfxRnd(i + j + 2) - 0.5) * 1.0, 0.8 + dfxRnd(i * 5 + j + 4) * 1.6, (dfxRnd(i + j + 5) - 0.5) * 1.0, b + dfxRnd(j * 3.1 + i) * 0.06, 0.6 + dfxRnd(i + j + 3) * 0.3, (j === 0 ? 0.8 : 1.0 + rr * 0.8) * sz, (j === 0 ? 1.3 : 1.8 + rr * 1.3) * sz, 1.0, 0.46 + dfxRnd(j + i + 2) * 0.24, 0.08, 0.86, { rot: dfxRnd(i * 7 + j * 3) * 6.3, rspd: 1.6, fo: 0.45, shrink: 0.42, ax: 1, ay: 1.45 }); }
    for (let j = 0; j < 5; j++) { const off = (dfxRnd(i * 3.7 + j * 2.9 + 5) - 0.5) * W, f2 = (dfxRnd(i * 2.3 + j + 7) - 0.5) * 1.4, x = cx + rx * off + dx * f2, z = cz + rz * off + dz * f2, h = 0.4 + dfxRnd(i + j * 3.1 + 3) * 1.2; b13Card(j % 2 ? L.smoke : L.smk2, x, gy + h + 0.8, z, (dfxRnd(i + j + 2) - 0.5) * 0.6, 0.9 + dfxRnd(i * 4 + j + 5) * 1.2, (dfxRnd(i + j + 6) - 0.5) * 0.6, b + 0.04 + j * 0.02, 1.0 + dfxRnd(i + j + 8) * 0.35, 1.2 + dfxRnd(i + j + 9) * 0.5, 2.4 + dfxRnd(i * 3 + j + 2) * 0.6, 0.16 + dfxRnd(i + j + 4) * 0.07, 0.15, 0.14, 0.66, { rot: i + j * 1.3, rspd: 0.7, fo: 0.58, shrink: 0.35 }); }
    for (let j = 0; j < 3; j++) { const off = (dfxRnd(i * 4.3 + j * 2.1 + 2) - 0.5) * W * 0.9, x = cx + rx * off, z = cz + rz * off; b13Card(j === 0 ? L.st : L.sp, x, gy + 0.35 + dfxRnd(i + j + 4) * 1.0, z, rx * (dfxRnd(i + j + 5) - 0.5) * 4.5, 2.4 + dfxRnd(i + j + 6) * 3.2, rz * (dfxRnd(i + j + 5) - 0.5) * 4.5, b + 0.02 + j * 0.01, j === 0 ? 0.32 : 0.55, j === 0 ? 0.16 : 0.22, j === 0 ? 0.36 : 0.05, 1.0, 0.8 + dfxRnd(j + i) * 0.16, 0.32, j === 0 ? 0.7 : 0.92, { rot: i + j, rspd: j === 0 ? 1.2 : 4.0, grav: j === 0 ? 0 : 7, fo: 0.45, shrink: 0.42 }); }
    b13Card(L.fire, cx, gy + 0.65, cz, 0, 0, 0, b, 0.3, (0.7 + 0.25 * sz), (1.5 + 0.45 * sz), 1.0, 0.58, 0.18, 0.86, { rot: i * 1.1, rspd: 0.6, fo: 0.3, shrink: 0.4 });
  }
  fx.tick = function (dt, age) { };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
