// Phoenix Curveball (E): white-hot core in an orange-amber flame orb with a bright curved ember/comet trail; the pop is a sharp orange-white flare burst.
function b14PhxCurveFlight(m) { try {
  if (!m || !m.position) return null; const p = m.position, fx = dfxNew(1.4, p.x, p.y, p.z), G = { sph: b14Sph(), cone: b14Cone() };
  const root = b14Grp(fx, p.x, p.y, p.z); fx.centerObj = root;
  const coreM = b14Mat(fx, 0xfff8e8, true, 1), shellM = b14Mat(fx, 0xff8a28, true, 0.7), shell2M = b14Mat(fx, 0xff4a12, true, 0.32), tailM = b14Mat(fx, 0xff9a34, true, 0.66), tail2M = b14Mat(fx, 0xff5014, true, 0.36);
  b14Mesh(fx, root, G.sph, coreM, 0.105, 0.105, 0.105, 0, 0, 0);
  b14Mesh(fx, root, G.sph, shellM, 0.185, 0.185, 0.185, 0, 0, 0);
  b14Mesh(fx, root, G.sph, shell2M, 0.26, 0.24, 0.26, 0, 0, 0);
  // comet flame tail streaming behind the orb (local -Z)
  const tail = b14Mesh(fx, root, G.cone, tailM, 0.36, 1.15, 0.36, 0, 0, -0.62, -Math.PI / 2, 0, 0); tail.rotation.x = -Math.PI / 2;
  const tail2 = b14Mesh(fx, root, G.cone, tail2M, 0.5, 0.86, 0.5, 0, 0, -0.48, -Math.PI / 2, 0, 0); tail2.rotation.x = -Math.PI / 2;
  const gl = b14Spr(fx, root, "magic5", 0xffa040, 0.68, 0.72, 0, 0, 0), st = b14Spr(fx, root, "star3", 0xffffe0, 0.8, 0.42, 0, 0, 0);
  const tr = dfxLayer(fx, "magic5", "add", "bill", 130, true), em = dfxLayer(fx, "spark4", "add", "bill", 100, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 50, true);
  fx._ne = 0; let lx = p.x, ly = p.y, lz = p.z;
  fx.tick = function (dt, age) { const q = m.position; if (q) { root.position.set(q.x, q.y, q.z); fx.cx = q.x; fx.cy = q.y; fx.cz = q.z; } const vx = q.x - lx, vy = q.y - ly, vz = q.z - lz; lx = q.x; ly = q.y; lz = q.z; const hv = Math.hypot(vx, vz); if (hv > 1e-4) root.rotation.y = Math.atan2(vx, vz);
    gl.scale.setScalar(0.72 + 0.08 * Math.sin(age * 16)); st.scale.setScalar(0.42 + 0.07 * Math.sin(age * 21)); const fl = 0.9 + 0.18 * Math.sin(age * 27); tail.scale.set(0.36 * fl, 1.15 + 0.2 * Math.sin(age * 23), 0.36 * fl); tail2.scale.set(0.5 * fl, 0.86, 0.5 * fl); tailM.opacity = 0.62 + 0.14 * Math.sin(age * 31);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.018; const s = dfxU.value, bx = q.x - vx * 0.7, by = q.y - vy * 0.7, bz = q.z - vz * 0.7;
      b13E(tr, bx + (dfxRnd(age * 31) - 0.5) * 0.1, by + (dfxRnd(age * 37) - 0.5) * 0.1, bz + (dfxRnd(age * 41) - 0.5) * 0.1, -vx * 0.35 + (dfxRnd(age * 17) - 0.5) * 0.25, 0.1, -vz * 0.35 + (dfxRnd(age * 19) - 0.5) * 0.25, 0.3, 0.4, 0.08, 1.0, 0.58 + dfxRnd(age * 7) * 0.2, 0.14, 0.78, { rot: dfxRnd(age * 23) * 6.3, rspd: 1.8, fo: 0.4, shrink: 0.5 });
      b13E(em, bx, by, bz, -vx * 0.1 + (dfxRnd(age * 43) - 0.5) * 1.4, 0.4 + dfxRnd(age * 47) * 0.9, -vz * 0.1 + (dfxRnd(age * 53) - 0.5) * 1.4, 0.34, 0.12, 0.035, 1.0, 0.66, 0.18, 0.9, { rspd: 3.6, grav: 1.8, fo: 0.4, shrink: 0.4 });
      if (Math.sin(age * 30) > 0.2) b13E(sm, bx, by, bz, -vx * 0.15, 0.18, -vz * 0.15, 0.34, 0.26, 0.55, 0.58, 0.22, 0.06, 0.3, { rot: dfxRnd(age * 29) * 6.3, rspd: 0.8, fo: 0.55, shrink: 0.35 });
    } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function b14PhxCurvePop(p) { try {
  p = dfxPP(p); const T0 = dfxU.value, fx = dfxNew(0.72, p.x, p.y, p.z), G = { sph: b14Sph() };
  const root = b14Grp(fx, p.x, p.y, p.z); fx.centerObj = root;
  const core = b14Spr(fx, root, "star3", 0xfffff0, 1, 0.35, 0, 0, 0), flare = b14Spr(fx, root, "flare1", 0xffc070, 0.95, 0.5, 0, 0, 0), halo = b14Spr(fx, root, "magic5", 0xff6414, 0.55, 0.85, 0, 0, 0);
  const cm = b14Mat(fx, 0xfff4dc, true, 0.95); const c = b14Mesh(fx, root, G.sph, cm, 0.14, 0.14, 0.14, 0, 0, 0);
  const L = {}; for (const [k, t, b, m] of [["fl", "flare1", "add", 30], ["mg", "magic5", "add", 54], ["st", "star3", "add", 44], ["sp", "spark4", "add", 60], ["sm", "vapor2", "norm", 26]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 32; i++) { const a = dfxRnd(i * 2.7 + 1) * 6.283, e = (dfxRnd(i * 3.3 + 4) - 0.5) * 2.4, v = 3.4 + dfxRnd(i * 1.7 + 6) * 5.8, ce = Math.cos(e), sx = Math.cos(a) * ce, sy = Math.sin(e), sz = Math.sin(a) * ce; b13Card(L.mg, p.x + sx * 0.1, p.y + sy * 0.1, p.z + sz * 0.1, sx * v, sy * v, sz * v, T0 + 0.01, 0.44 + dfxRnd(i) * 0.16, 0.38, 0.06, 1.0, i % 2 ? 0.86 : 0.56, i % 2 ? 0.4 : 0.16, 0.95, { rot: a, rspd: 2.0, fo: 0.45, shrink: 0.55, ax: 1, ay: 1 }); }
  for (let i = 0; i < 24; i++) { const a = i * 0.2618 + 0.2, e = (dfxRnd(i * 4.1 + 2) - 0.5) * 1.5, v = 7.5 + dfxRnd(i + 3) * 7.0, ce = Math.cos(e), sx = Math.cos(a) * ce, sy = Math.sin(e), sz = Math.sin(a) * ce; b13Card(L.fl, p.x, p.y, p.z, sx * v, sy * v, sz * v, T0 + 0.005, 0.3, 0.34, 0.04, 1.0, 0.88, 0.55, 1.0, { rot: a, rspd: 0.8, fo: 0.35, shrink: 0.6, ax: 0.4, ay: 3.0 }); }
  b14Spray(L.sp, p.x, p.y, p.z, T0 + 0.01, 36, 11.0, [1.0, 0.62, 0.18], [1.0, 0.92, 0.65], 0.3, 0.05, 0.7, 2.2);
  for (let i = 0; i < 12; i++) { const a = dfxRnd(i * 2.1 + 5) * 6.283, rr = 0.35 + dfxRnd(i + 2) * 0.8; b13Card(L.sm, p.x + Math.cos(a) * rr, p.y + (dfxRnd(i * 3.7) - 0.5) * 0.8, p.z + Math.sin(a) * rr, Math.cos(a) * 0.9, 0.4, Math.sin(a) * 0.9, T0 + 0.02 + i * 0.005, 0.46, 0.7, 1.5, 0.9, 0.56, 0.3, 0.42, { rot: a, rspd: 1.2, fo: 0.5, shrink: 0.4 }); }
  b13Card(L.mg, p.x, p.y, p.z, 0, 0, 0, T0, 0.25, 1.4, 2.8, 1.0, 0.72, 0.32, 0.9, { rot: 0, rspd: 0.6, fo: 0.3, shrink: 0.2, ax: 1, ay: 1 });
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.24), o = Math.max(0, 1 - age / 0.6); core.scale.setScalar(0.35 + k * 2.0); core.material.opacity = Math.max(0, 1 - age / 0.35); flare.scale.setScalar(0.5 + k * 2.6); flare.material.opacity = 0.95 * Math.max(0, 1 - age / 0.42); halo.scale.setScalar(0.85 + k * 3.0); halo.material.opacity = 0.55 * Math.max(0, 1 - age / 0.5); c.scale.setScalar(0.14 + k * 0.8); cm.opacity = Math.max(0, 1 - age / 0.28); root.visible = o > 0.01; };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
