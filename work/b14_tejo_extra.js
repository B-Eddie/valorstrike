// Tejo Guided Salvo (E) real-path visuals: low-flying grey missiles with orange exhaust and smoke trails, synced with a18Salvo pulse impacts.
function b14TejoSalvoVisual(p) { try {
  if (!p) return null; const to = dfxPP(p), ox = (typeof player !== "undefined" && player) ? player.x : to.x - 8, oz = (typeof player !== "undefined" && player) ? player.z : to.z - 8, oy = (typeof player !== "undefined" && player && Number.isFinite(player.y) ? player.y : b13Ground(ox, oz, 0)) + 0.86;
  const gy = b13Ground(to.x, to.z, 0), dx = to.x - ox, dz = to.z - oz, dist = Math.hypot(dx, dz) || 1, S = (typeof A18C !== "undefined" && A18C.salvo) || { fly: 30, wind: 1.25, pulses: 3, gap: 0.8 };
  const flight = dist / (S.fly || 30), fly = Math.max(0.38, Math.min(0.62, flight + 0.25)), delay = flight + (S.wind || 1.25), gap = S.gap || 0.8, pulses = Math.min(4, S.pulses || 3), T0 = dfxU.value, ttl = delay + gap * (pulses - 1) + 1.0;
  const fx = dfxNew(ttl, to.x, gy + 0.8, to.z); const G = { cyl: b14Cyl(), cone: b14Cone(), sph: b14Sph(), box: b14Box() };
  const L = {}; for (const [k, t, b, m] of [["smoke", "smoke", "norm", 64], ["smk2", "vapor2", "norm", 52], ["mg", "magic5", "add", 56], ["fire", "vapor2", "add", 40], ["sp", "spark4", "add", 36]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  const bodyC = b14Mat(fx, 0x4a4e56, false, 0.98), darkC = b14Mat(fx, 0x2a2d33, false, 0.98), exC = b14Mat(fx, 0xffa030, true, 0.95);
  const ms = [];
  for (let m = 0; m < pulses; m++) {
    const bt = T0 + delay + m * gap, st0 = bt - fly, g = b14Grp(fx, ox, oy, oz);
    b14Mesh(fx, g, G.cyl, bodyC, 0.1, 0.46, 0.1, 0, 0, 0, Math.PI / 2, 0, 0);
    b14Mesh(fx, g, G.cone, darkC, 0.11, 0.24, 0.11, 0, 0, 0.33, Math.PI / 2, 0, 0);
    b14Mesh(fx, g, G.box, darkC, 0.26, 0.035, 0.13, 0, 0, -0.17);
    b14Mesh(fx, g, G.sph, exC, 0.12, 0.12, 0.18, 0, 0, -0.27);
    b14Spr(fx, g, "magic5", 0xffa030, 0.9, 0.62, 0, 0, -0.3); b14Spr(fx, g, "star3", 0xffffe0, 0.7, 0.26, 0, 0, -0.32);
    g.visible = false; ms.push({ g, bt, st0 });
  }
  for (let m = 0; m < ms.length; m++) {
    const st0 = ms[m].st0;
    for (let k = 0; k < 12; k++) { const t = k / 12, x = ox + dx * t + (dfxRnd(k + m * 5 + 1) - 0.5) * 0.22, z = oz + dz * t + (dfxRnd(k + m * 7 + 3) - 0.5) * 0.22, y = oy + (gy + 0.62 - oy) * t + Math.sin(t * 3.14) * 0.22, b = st0 + t * fly * 0.94;
      b13Card(L.smoke, x, y + 0.04, z, (dfxRnd(k + m * 3) - 0.5) * 0.4, 0.32 + dfxRnd(k + 2) * 0.35, (dfxRnd(k + m + 5) - 0.5) * 0.4, b, 0.88, 0.46, 1.35, 0.62, 0.6, 0.58, 0.5, { rot: k * 1.3, rspd: 0.8, fo: 0.6, shrink: 0.25 });
      if (k % 2 === 0) b13Card(L.mg, x, y, z, 0, 0.15, 0, b - 0.02, 0.28, 0.36, 0.6, 1.0, 0.5, 0.12, 0.88, { rot: k * 2.1, rspd: 2.0, fo: 0.4, shrink: 0.5 });
      if (k % 3 === 0) b13Card(L.smk2, x, y + 0.1, z, 0, 0.3, 0, b + 0.02, 0.95, 0.7, 1.6, 0.7, 0.68, 0.66, 0.34, { rot: k * 0.9, rspd: 0.5, fo: 0.55, shrink: 0.3 });
      if (k % 3 === 1) b13Card(L.sp, x, y, z, (dfxRnd(k + m + 2) - 0.5) * 2.4, (dfxRnd(k + m + 4) - 0.5) * 1.6, (dfxRnd(k + m + 6) - 0.5) * 2.4, b, 0.24, 0.13, 0.04, 1.0, 0.7, 0.3, 0.9, { rspd: 3.6, grav: 3, fo: 0.4, shrink: 0.4 });
    }
  }
  fx.tick = function (dt, age) { const now = dfxU.value; for (let m = 0; m < ms.length; m++) { const mm = ms[m], t = (now - mm.st0) / fly; mm.g.visible = t > 0 && t < 1.02; if (mm.g.visible) { const k = Math.max(0, Math.min(1, t)), x = ox + dx * k, z = oz + dz * k, y = oy + (gy + 0.62 - oy) * k + Math.sin(k * 3.14) * 0.22; mm.g.position.set(x, y, z); mm.g.rotation.y = Math.atan2(dx, dz); mm.g.rotation.z = Math.sin(age * 14 + m) * 0.08; } } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Tejo Armageddon (X) single strike explosion (used per a18ArmagBoom call): orange-yellow fireball, dark/grey smoke, flying embers; cheap for many strikes.
function b14TejoArmagBoom(x, gy, z, size) { try {
  if (!Number.isFinite(gy)) gy = b13Ground(x, z, 0);
  const sz = Math.max(0.55, Math.min(1.45, Number(size) || 0.82)), T0 = dfxU.value, fx = dfxNew(0.9, x, gy + 0.85, z), G = { sph: b14Sph() };
  const root = b14Grp(fx, x, gy + 0.18, z); fx.centerObj = root;
  const fl = b14Spr(fx, root, "flare1", 0xffb43c, 0.92, 0.95 * sz, 0, 0.72, 0), st = b14Spr(fx, root, "star3", 0xffffe0, 0.88, 0.56 * sz, 0, 0.72, 0), mg = b14Spr(fx, root, "magic5", 0xff7a1e, 0.85, 1.45 * sz, 0, 0.62, 0);
  const cm = b14Mat(fx, 0xffd27a, true, 0.88), core = b14Mesh(fx, null, G.sph, cm, 0.34 * sz, 0.34 * sz, 0.34 * sz, x, gy + 0.68, z);
  const fire = dfxLayer(fx, "vapor2", "add", "bill", 24, false), smoke = dfxLayer(fx, "smoke", "norm", "bill", 22, false), sp = dfxLayer(fx, "spark4", "add", "bill", 16, false);
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.2 + dfxRnd(i * 2.1 + 3) * 0.5, rr = (0.25 + dfxRnd(i * 1.7 + 5) * 0.9) * sz, h = (0.18 + dfxRnd(i * 3.1 + 4) * 1.1) * sz; b13Card(fire, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.5 + dfxRnd(i + 2) * 0.8, Math.sin(a) * 0.5, T0 + dfxRnd(i * 2.3) * 0.05, 0.42 + dfxRnd(i + 7) * 0.22, (0.9 + dfxRnd(i + 6) * 0.5) * sz, (1.8 + dfxRnd(i + 8) * 0.5) * sz, 1.0, 0.5 + dfxRnd(i + 2) * 0.2, 0.1, 0.86, { rot: a, rspd: 1.8, fo: 0.45, shrink: 0.45, ax: 1, ay: 1.45 }); }
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 3.3 + 7) * 6.283, rr = (0.3 + dfxRnd(i + 2) * 0.9) * sz, h = (0.4 + dfxRnd(i * 2.1 + 6) * 1.0) * sz; b13Card(smoke, x + Math.cos(a) * rr, gy + h + 0.5, z + Math.sin(a) * rr, Math.cos(a) * 0.35, 0.6 + dfxRnd(i + 4) * 0.8, Math.sin(a) * 0.35, T0 + 0.04 + i * 0.012, 0.82 + dfxRnd(i * 1.3 + 2) * 0.25, (1.0 + dfxRnd(i + 5) * 0.4) * sz, (2.0 + dfxRnd(i + 3) * 0.5) * sz, 0.24 + dfxRnd(i + 9) * 0.08, 0.22, 0.2, 0.66, { rot: a, rspd: 0.7, fo: 0.58, shrink: 0.4 }); }
  b14Spray(sp, x, gy + 0.6, z, T0 + 0.01, 10, 7.5, [1.0, 0.74, 0.3], [1.0, 0.9, 0.6], 0.3 * sz, 0.05, 0.55, 2.2);
  b13Card(fire, x, gy + 0.7, z, 0, 0, 0, T0, 0.24, 0.95 * sz, 2.3 * sz, 1.0, 0.6, 0.18, 0.9, { rot: 0, rspd: 0.6, fo: 0.3, shrink: 0.45 });
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.24), o = Math.max(0, 1 - age / 0.62); fl.scale.setScalar((0.95 + k * 2.4) * sz); fl.material.opacity = 0.9 * Math.max(0, 1 - age / 0.34); st.scale.setScalar((0.56 + k * 1.8) * sz); st.material.opacity = 0.9 * Math.max(0, 1 - age / 0.3); mg.scale.setScalar((1.45 + k * 2.1) * sz); mg.material.opacity = 0.8 * Math.max(0, 1 - age / 0.5); core.scale.setScalar((0.34 + k * 0.85) * sz); cm.opacity = 0.88 * Math.max(0, 1 - age / 0.28); root.visible = o > 0.01; };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
