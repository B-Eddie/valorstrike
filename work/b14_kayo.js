// KAY/O FLASH/drive (Q): small dark metal canister with blue light bands; detonates into a brief white-hot flash with cyan-blue fringe / lens-flare burst (no orange, no flat ring).
function b14KayoFlash(p, size) { try {
  p = dfxPP ? dfxPP(p) : p; const T0 = dfxU.value, S = (size || 7) / 7, fx = dfxNew(0.62, p.x, p.y, p.z), G = { sph: b14Sph() };
  const root = b14Grp(fx, p.x, p.y, p.z); fx.centerObj = root;
  const core = b14Spr(fx, root, "star3", 0xffffff, 1, 0.6 * S, 0, 0, 0), flare = b14Spr(fx, root, "flare1", 0xdff4ff, 0.95, 1.1 * S, 0, 0, 0), gl = b14Spr(fx, root, "magic5", 0x6cc6ff, 0.9, 1.8 * S, 0, 0, 0), gl2 = b14Spr(fx, root, "magic5", 0x3a9cff, 0.7, 2.8 * S, 0, 0, 0);
  const cm = b14Mat(fx, 0xffffff, true, 1), c = b14Mesh(fx, root, G.sph, cm, 0.2 * S, 0.2 * S, 0.2 * S, 0, 0, 0);
  const L = {}; for (const [k, t, b, m] of [["st", "star3", "add", 40], ["mg", "magic5", "add", 50], ["sp", "spark4", "add", 46], ["vr", "vs_spark", "add", 24], ["smk", "vapor2", "norm", 20]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  // cyan-blue lens-flare rays (long thin cross + backlight streaks) and radial white-blue streaks
  for (let i = 0; i < 14; i++) { const a = i * 0.4488 + 0.15, v = (5.5 + dfxRnd(i + 2) * 5.5) * S; b13Card(i % 2 ? L.mg : L.st, p.x, p.y, p.z, Math.cos(a) * v, Math.sin((dfxRnd(i + 3) - 0.5) * 0.7) * v * 0.6, Math.sin(a) * v, T0 + 0.004 + i * 0.003, 0.34, 0.44 * S, 0.05, i % 3 === 0 ? 0.72 : 1.0, i % 3 === 0 ? 0.92 : 0.98, 1.0, 0.95, { rot: a, rspd: 0.7, fo: 0.3, shrink: 0.58, ax: 0.3, ay: 2.6 }); }
  for (let i = 0; i < 36; i++) { const a = dfxRnd(i * 2.7 + 1) * 6.283, e = (dfxRnd(i * 3.3 + 4) - 0.5) * 1.6, v = (7.0 + dfxRnd(i * 1.9 + 6) * 9.0) * S, ce = Math.cos(e), sx = Math.cos(a) * ce, sy = Math.sin(e), sz = Math.sin(a) * ce, c2 = i % 4 === 0 ? [1.0, 0.98, 0.82] : (i % 2 ? [0.55, 0.86, 1.0] : [0.86, 0.96, 1.0]); b13Card(i % 3 === 0 ? L.st : L.sp, p.x, p.y, p.z, sx * v, sy * v, sz * v, T0 + 0.005, 0.38 + dfxRnd(i) * 0.16, 0.22, 0.04, i % 4 === 0 ? 1.0 : c2[0], i % 4 === 0 ? 0.95 : c2[1], i % 4 === 0 ? 0.7 : c2[2], 0.95, { rot: a, rspd: 3.0, fo: 0.38, shrink: 0.55, ax: 0.6, ay: 2.2 }); }
  b14Spray(L.vr, p.x, p.y, p.z, T0 + 0.005, 26, 11.0 * S, [0.72, 0.92, 1.0], [1.0, 0.98, 0.86], 0.26 * S, 0.05, 0.55, 1.4);
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3, rr = 0.4 * S; b13Card(L.smk, p.x + Math.cos(a) * rr, p.y + (dfxRnd(i + 2) - 0.5) * 0.5 * S, p.z + Math.sin(a) * rr, Math.cos(a) * 1.2 * S, 0.3, Math.sin(a) * 1.2 * S, T0 + 0.02 + i * 0.004, 0.42, 0.7 * S, 1.5 * S, 0.78, 0.86, 0.96, 0.3, { rot: a, rspd: 1.0, fo: 0.5, shrink: 0.4 }); }
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.2), die = Math.max(0, 1 - age / 0.62); core.scale.setScalar((0.6 + k * 4.6) * S); core.material.opacity = Math.max(0, 1 - age / 0.25); flare.scale.setScalar((1.1 + k * 4.0) * S); flare.material.opacity = 0.95 * Math.max(0, 1 - age / 0.28); gl.scale.setScalar((1.8 + k * 5.5) * S); gl.material.opacity = 0.9 * Math.max(0, 1 - age / 0.44); gl2.scale.setScalar((2.8 + k * 7.0) * S); gl2.material.opacity = 0.68 * Math.max(0, 1 - age / 0.55); c.scale.setScalar((0.2 + k * 1.2) * S); cm.opacity = Math.max(0, 1 - age / 0.22); root.visible = die > 0.01; };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// KAY/O FLASH/drive canister flight: dark metal canister with cyan-blue bands, arcs from the hand to the target, then calls the pop and spawns the white-cyan flash burst.
function b14KayoOrb(p, delay, fn, hide, fly) { try {
  if (typeof J === "undefined" || !J || J.pick !== "KAY/O" || hide || fly || typeof fn !== "function" || !p) return null;
  const P = dfxPP(p), d = Math.max(0.2, +delay || 0.6), T0 = dfxU.value, fx = dfxNew(d + 0.9, P.x, P.y + 0.5, P.z), G = { sph: b14Sph(), cyl: b14Cyl() };
  let ox = -Math.sin(yaw), oz = -Math.cos(yaw), ey = (player.y || 0) + 1.35; let from = { x: player.x + ox * 0.7, y: ey - 0.15, z: player.z + oz * 0.7 };
  const grp = b14Grp(fx, from.x, from.y, from.z); fx.centerObj = grp;
  const bodyM = b14Mat(fx, 0x252f42, false, 0.98), darkM = b14Mat(fx, 0x10161f, false, 0.98), bandM = b14Mat(fx, 0x4fc4ff, true, 0.95), ledM = b14Mat(fx, 0xcfefff, true, 1);
  b14Mesh(fx, grp, G.sph, bodyM, 0.2, 0.24, 0.2, 0, 0, 0);
  b14Mesh(fx, grp, G.cyl, bandM, 0.205, 0.05, 0.205, 0, 0.085, 0); b14Mesh(fx, grp, G.cyl, bandM, 0.205, 0.034, 0.205, 0, -0.085, 0);
  b14Mesh(fx, grp, G.cyl, darkM, 0.11, 0.15, 0.11, 0, 0.26, 0); b14Mesh(fx, grp, G.sph, ledM, 0.062, 0.062, 0.062, 0, 0.35, 0);
  b14Mesh(fx, grp, G.cyl, darkM, 0.14, 0.03, 0.14, 0, -0.13, 0);
  const gl = b14Spr(fx, grp, "magic5", 0x62c8ff, 0.8, 0.72, 0, 0, 0), gl2 = b14Spr(fx, grp, "magic5", 0x3a9cff, 0.5, 1.05, 0, 0, 0);
  const tr = dfxLayer(fx, "magic5", "add", "bill", 44, true), sp = dfxLayer(fx, "spark4", "add", "bill", 40, true), arc = dfxLayer(fx, "arc1", "add", "bill", 30, true);
  fx._ne = 0; fx._pop = false; const to = { x: P.x, y: P.y + 1.1, z: P.z };
  fx.tick = function (dt, age) { const k = Math.min(1, age / d); grp.position.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + Math.sin(k * 3.14159) * 0.55, from.z + (to.z - from.z) * k); grp.rotation.x += dt * 7; grp.rotation.z += dt * 4; grp.visible = age < d;
    fx._ne -= dt; if (fx._ne <= 0 && age < d) { fx._ne = 0.035; const s = dfxU.value, q = grp.position; for (let i = 0; i < 2; i++) { b13E(i ? tr : sp, q.x, q.y, q.z, (dfxRnd(age * 17 + i) - 0.5) * 0.5, 0.1, (dfxRnd(age * 19 + i) - 0.5) * 0.5, 0.3, 0.22, 0.44, 0.38, 0.78, 1.0, 0.8, { rot: age * 4 + i, rspd: 2.4, fo: 0.45, shrink: 0.5 }); } if (Math.sin(age * 26) > 0.4) b13E(arc, q.x, q.y, q.z, (dfxRnd(age * 23) - 0.5) * 0.8, 0.3, (dfxRnd(age * 29) - 0.5) * 0.8, 0.22, 0.26, 0.5, 0.4, 0.78, 1.0, 0.82, { rot: age * 3, rspd: 2.8, fo: 0.45, shrink: 0.5 }); }
    if (age >= d && !fx._pop) { fx._pop = true; grp.visible = false; try { fn(); } catch (e) {} try { const fp = { x: P.x, y: P.y + 1.3, z: P.z }; const g = b9Burst(fp, 0xcfefff, 9.0, 0.55, { hot: 0xffffff }); } catch (e) {} b14KayoFlash({ x: P.x, y: P.y + 1.3, z: P.z }, 9.0); }
  };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
