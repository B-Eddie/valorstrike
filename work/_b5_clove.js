// ---------- CLOVE (shared dfx runtime, real CC0 textures) ----------
var b5CvH = [];
function b5CvAdd(h) { if (h) b5CvH.push(h); return h; }
function cvxEnd(h) { dfxEnd(h); }
function cvxReset() { while (b5CvH.length) { try { dfxEnd(b5CvH.pop()); } catch (e) {} } try { const d = document.getElementById("cvxVeil"); if (d) d.remove(); const d2 = document.getElementById("cvxPmu"); if (d2) d2.remove(); } catch (e) {} }

// Pick-me-up: green heal glow at the player/ground with rising motes and a soft pillar.
function cvxPickMeUp(dur, p) { try {
  const TTL = Math.max(0.8, dur || 1.8); if (!p) { try { p = { x: player.x, y: player.y || 0, z: player.z }; } catch (e) { p = { x: 0, y: 0, z: 0 }; } }
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 1.0, p.z);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 14, false), gl = dfxLayer(fx, "magic5", "add", "ground", 12, false), rn = dfxLayer(fx, "arc2", "add", "ground", 8, false), glr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 44, false), gw = dfxLayer(fx, "magic5", "add", "bill", 30, true), st = dfxLayer(fx, "star3", "add", "bill", 18, false), bm = dfxBeamLayer(fx, "trace1", "add", 5, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, 0.9, 2.2, 0.18, 0.5, 0.22, 0.6, 0.12, 0.5, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, 0.7, 1.9, 0.44, 0.92, 0.34, 0.55, 0.12, 0.4, 0, 0);
  dfxGroundAdd(rn, p.x, gy + 0.058, p.z, T0 + 0.02, TTL * 0.8, 0.5, 2.4, 0.72, 1.0, 0.48, 0.65, 0.08, 0.45, 0, 0);
  dfxGroundAdd(glr, p.x, gy + 0.05, p.z, T0, TTL, 0.8, 1.9, 0.55, 0.95, 0.42, 0.35, 0.12, 0.5, 0, 0);
  for (let i = 0; i < 24; i++) { const a = i * 2.3999, rr = 0.25 + dfxRnd(i * 1.7 + 3) * 0.85, b = T0 + 0.04 + i * 0.02;
    dfxCard(i % 2 ? sm : gw, p.x + Math.cos(a) * rr, gy + 0.25 + dfxRnd(i + 5) * 1.6, p.z + Math.sin(a) * rr, Math.cos(a) * 0.1, 0.8 + dfxRnd(i + 7) * 0.8, Math.sin(a) * 0.1, b, 0.9, 0.45, 1.2, i % 2 ? 0.4 : 0.62, i % 2 ? 0.8 : 1.0, i % 2 ? 0.35 : 0.45, i % 2 ? 0.55 : 0.4, a, 0.9, 0, 0.12, 0.6, 0.3, 1, 1.25, i % 2 ? 8 : 0, i % 2 ? dfxRnd(i * 3) * 4 : 0); }
  for (let i = 0; i < 10; i++) { const a = i * 0.628, rr = 0.35 + dfxRnd(i + 2) * 0.45; dfxCard(st, p.x + Math.cos(a) * rr, gy + 0.5 + dfxRnd(i + 4) * 1.4, p.z + Math.sin(a) * rr, 0, 0.65, 0, T0 + 0.08 + i * 0.05, TTL * 0.7, 0.28, 0.66, 0.72, 1.0, 0.5, 0.8, a, 0.8, 0, 0.15, 0.7, 0.25, 1, 1); }
  dfxBeamAdd(bm, p.x, gy + 0.08, p.z, p.x, gy + 3.4, p.z, T0 + 0.02, TTL * 0.85, 0.8, 0.38, 0.55, 0.98, 0.42, 2.0, 0.08, 22, 0.06, 0.6);
  dfxBeamAdd(bm, p.x - 0.55, gy + 0.06, p.z, p.x - 0.4, gy + 2.7, p.z, T0 + 0.06, TTL * 0.8, 0.34, 0.26, 0.62, 1.0, 0.5, 1.8, 0.06, 26, 0.06, 0.6);
  dfxBeamAdd(bm, p.x + 0.55, gy + 0.06, p.z, p.x + 0.4, gy + 2.7, p.z, T0 + 0.08, TTL * 0.8, 0.34, 0.26, 0.62, 1.0, 0.5, 1.8, 0.06, 28, 0.06, 0.6);
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.3), die = Math.max(0, Math.min(1, (TTL - age) / 0.4)); };
  return b5CvAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Meddle: thrown purple orb with decaying violet trail.
function cvxMeddleOrb(p0) { try {
  const G = ifxGeos(), root = new THREE.Group(); if (p0) root.position.set(p0.x, p0.y || 1, p0.z);
  b5Mesh(root, G.sph, dfxMeshMat(null, "norm", 0x231038, 0.96, false), 0.3, 0.3, 0.3, 0, 0, 0);
  b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0xa45cff, 0.7, false), 0.2, 0.2, 0.2, 0, 0, 0);
  const gl = dfxSprite("magic5", 0xb06aff, 0.55, 1.5); root.add(gl);
  const ring = b5Mesh(root, new THREE.TorusGeometry(1, 0.05, 8, 36), dfxMeshMat(null, "add", 0xd0a0ff, 0.75, false), 0.48, 0.48, 0.48, 0, 0, 0);
  scene.add(root);
  const fx = dfxNew(600, root.position.x, root.position.y, root.position.z); fx.objs.push(root); fx.centerObj = root; fx.doneFns = [function () { try { ring.geometry.dispose(); } catch (e) {} }];
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 44, true), tw = dfxLayer(fx, "magic5", "add", "bill", 34, true), sp = dfxLayer(fx, "spark4", "add", "bill", 24, true);
  fx._ne = 0; fx.tick = function (dt, age) { const p = root.position, s = dfxU.value; root.rotation.y += dt * 3; ring.rotation.x += dt * 2.2; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.04;
    for (let k = 0; k < 2; k++) { dfxCardEmit(tr, p.x + (dfxRnd(age * 7 + k * 3) - 0.5) * 0.25, p.y + (dfxRnd(age * 9 + k) - 0.5) * 0.25, p.z + (dfxRnd(age * 11 + k * 5) - 0.5) * 0.25, (dfxRnd(age * 13 + k) - 0.5) * 0.3, -0.25, (dfxRnd(age * 17 + k) - 0.5) * 0.3, s, 0.48, 0.3, 0.66, 0.24, 0.1, 0.4, 0.65, dfxRnd(age * 19 + k) * 6.3, 1.4, 0, 0.1, 0.5, 0.3, 1, 1, 8, dfxRnd(k * 3) * 4);
      if (k === 1) dfxCardEmit(tw, p.x, p.y, p.z, (dfxRnd(age * 21) - 0.5) * 0.4, 0.2, (dfxRnd(age * 23) - 0.5) * 0.4, s, 0.35, 0.3, 0.62, 0.58, 0.26, 0.95, 0.5, 0, 1.8, 0, 0.08, 0.45, 0.3, 1, 1); }
      if (Math.sin(age * 4) > 0.6) dfxCardEmit(sp, p.x, p.y, p.z, (dfxRnd(age * 29) - 0.5) * 0.8, 0.35, (dfxRnd(age * 31) - 0.5) * 0.8, s, 0.32, 0.13, 0.04, 0.72, 0.4, 1.0, 0.85, 0, 3.4, 1, 0.05, 0.45, 0.45, 1, 1); } };
  const h = dfxHandle(fx);
  h.setPos = function (p) { try { root.position.set(p.x, p.y, p.z); fx.cx = p.x; fx.cy = p.y; fx.cz = p.z; } catch (e) {} };
  h.move = function (x, y, z) { root.position.set(x, y, z); fx.cx = x; fx.cy = y; fx.cz = z; };
  return b5CvAdd(h);
} catch (e) { dfxErr(e); return null; } }

// Meddle burst: purple decaying pool with soft smoke, ring and fragments.
function cvxMeddleBurst(p, r) { try {
  p = dfxPP(p); const R = r || 4.5, TTL = 4.2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos(), fx = dfxNew(TTL, p.x, gy + 0.6, p.z);
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  const pool = b5Mesh(root, G.sph, dfxMeshMat(null, "norm", 0x2a1244, 0.84, false), R * 0.42, 0.11, R * 0.38, 0, 0.05, 0);
  const pool2 = b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0x8a4add, 0.4, false), R * 0.28, 0.09, R * 0.25, R * 0.22, 0.04, R * 0.15);
  scene.add(root); fx.objs.push(root);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 26, false), gl = dfxLayer(fx, "magic5", "add", "ground", 22, false), ring = dfxLayer(fx, "magic5", "add", "ground", 10, false), sm = dfxLayer(fx, "vapor3", "norm", "bill", 58, false), gw = dfxLayer(fx, "magic5", "add", "bill", 34, false), sp = dfxLayer(fx, "spark4", "add", "bill", 28, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.45, R * 0.98, 0.16, 0.07, 0.3, 0.8, 0.12, 0.45, 0, 0.4);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, R * 0.35, R * 0.85, 0.42, 0.22, 0.78, 0.45, 0.12, 0.4, 0, 0);
  dfxGroundAdd(ring, p.x, gy + 0.06, p.z, T0 + 0.02, 0.55, R * 0.25, R * 1.55, 0.68, 0.4, 0.98, 0.72, 0.07, 0.5, 0, 0);
  dfxCard(st, p.x, gy + 0.7, p.z, 0, 0, 0, T0 + 0.02, 0.4, 0.8, 2.5, 0.8, 0.5, 1.0, 0.85, 0, 1.4, 0, 0.05, 0.35, 0.45, 1, 1);
  for (let i = 0; i < 26; i++) { const a = i * 2.3999, rr = R * (0.15 + 0.72 * dfxRnd(i * 1.7 + 3)), h = 0.2 + dfxRnd(i + 5) * 1.3;
    dfxCard(sm, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 0.55 + dfxRnd(i + 7) * 0.45, Math.sin(a) * 0.25, T0 + 0.06 + i * 0.02, 2.6, 0.55, 1.4, 0.22, 0.1, 0.38, 0.58, dfxRnd(i * 5) * 6.3, 1.0, 0, 0.14, 0.7, 0.25, 1, 1, 9, dfxRnd(i * 3) * 4);
    if (i % 3 === 0) dfxCard(gw, p.x + Math.cos(a) * rr * 0.7, gy + h, p.z + Math.sin(a) * rr * 0.7, Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3, T0 + 0.08 + i * 0.02, 1.8, 0.4, 1.0, 0.55, 0.26, 0.92, 0.36, a, 1.6, 0, 0.14, 0.65, 0.3, 1, 1); }
  for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = R * (0.2 + 0.4 * dfxRnd(i + 9)), v = 2.0 + dfxRnd(i) * 2.2; dfxCard(sp, p.x + Math.cos(a) * 0.3, gy + 0.4, p.z + Math.sin(a) * 0.3, Math.cos(a) * v, 2.2 + dfxRnd(i + 3) * 1.8, Math.sin(a) * v, T0 + 0.03 + i * 0.01, 0.7, 0.18, 0.05, 0.68, 0.36, 0.95, 0.85, a, 3.6, 5, 0.05, 0.45, 0.45, 1, 1); }
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.35), g = 1 - Math.pow(1 - grow, 3), die = Math.max(0, Math.min(1, (TTL - age) / 0.9)); pool.scale.set(R * 0.42 * (0.3 + 0.7 * g), 0.11 * die, R * 0.38 * (0.3 + 0.7 * g)); pool2.scale.set(R * 0.28 * (0.3 + 0.7 * g), 0.09 * die, R * 0.25 * (0.3 + 0.7 * g)); };
  return b5CvAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Ruse: dense lavender-grey smoke that rises where Clove dies (shared dense smoke, no glass bubble).
function cvxRuse(p, r, life) { try {
  p = dfxPP(p); const R = r || 4.15, TTL = Math.max(1.5, life || 12.75), gy = dfxGY(p.x, p.z, p.y), cy = gy + R * 0.52;
  const h = b5DenseSmoke(p.x, cy, p.z, R, TTL, B5PAL.ruse);
  if (h) { const fx = h.fx, T0 = dfxU.value; const sm = dfxLayer(fx, "vapor2", "norm", "bill", 34, true), gw = dfxLayer(fx, "magic5", "add", "bill", 22, true);
    fx._ne = 0; const f0 = fx.tick; fx.tick = function (dt, age) { if (f0) f0(dt, age); const s = dfxU.value, die = Math.max(0, Math.min(1, (TTL - age) / 0.6)); fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.07;
      for (let k = 0; k < 2; k++) { const a = dfxRnd(age * 7 + k * 3.1) * 6.3, rr = R * (0.3 + dfxRnd(age * 9 + k * 5) * 0.55); dfxCardEmit(sm, p.x + Math.cos(a) * rr, cy + (dfxRnd(age * 11 + k) - 0.3) * R * 0.5, p.z + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.65 + dfxRnd(age * 12 + k) * 0.4, Math.sin(a) * 0.15, s, 0.8, 0.75, 1.5, 0.45, 0.4, 0.54, 0.45 * die, dfxRnd(age * 13 + k) * 6.3, 0.8, 0, 0.15, 0.65, 0.25, 1, 1);
        if (k === 1) dfxCardEmit(gw, p.x + Math.cos(a) * rr * 0.7, cy + (dfxRnd(age * 15) - 0.2) * R * 0.4, p.z + Math.sin(a) * rr * 0.7, 0, 0.5, 0, s, 0.6, 0.5, 1.1, 0.62, 0.48, 0.9, 0.22 * die, 0, 1.4, 0, 0.14, 0.6, 0.3, 1, 1); } } }; }
  return b5CvAdd(h);
} catch (e) { dfxErr(e); return null; } }
function cvxRuseAt(p, dur, r) { let m = null; try { m = a18Smoke(p, dur, r, 0xb9a8d8, 0xe8e0f4); m.visible = false; } catch (e) {} return cvxRuse(p, r, dur); }

// Not Dead Yet: green revive light from the ground (pillars, rings, rising motes, butterflies→stars).
function cvxNotDeadYet(p, dur) { try {
  p = dfxPP(p); const TTL = Math.max(2, dur || 5.3), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 1.2, p.z);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 26, false), gl = dfxLayer(fx, "magic5", "add", "ground", 22, false), rn = dfxLayer(fx, "arc2", "add", "ground", 12, false), glr = dfxLayer(fx, "light1", "add", "ground", 12, false);
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 64, true), gw = dfxLayer(fx, "magic5", "add", "bill", 54, true), st = dfxLayer(fx, "star3", "add", "bill", 28, true), fl = dfxLayer(fx, "flare1", "add", "bill", 8, false), bm = dfxBeamLayer(fx, "trace1", "add", 12, false), sp = dfxLayer(fx, "spark4", "add", "bill", 40, true);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, 0.8, 3.2, 0.16, 0.46, 0.2, 0.78, 0.12, 0.45, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, 0.7, 2.9, 0.4, 0.92, 0.34, 0.65, 0.1, 0.4, 0, 0);
  dfxGroundAdd(rn, p.x, gy + 0.058, p.z, T0 + 0.02, 1.2, 0.5, 3.8, 0.68, 1.0, 0.5, 0.85, 0.06, 0.45, 0, 0);
  dfxGroundAdd(rn, p.x, gy + 0.064, p.z, T0 + 0.55, 1.1, 0.4, 3.1, 0.75, 0.98, 0.55, 0.6, 0.08, 0.45, 0, 0);
  dfxGroundAdd(glr, p.x, gy + 0.05, p.z, T0, TTL, 0.9, 2.8, 0.5, 0.95, 0.4, 0.42, 0.12, 0.5, 0, 0);
  dfxCard(fl, p.x, gy + 1.4, p.z, 0, 0, 0, T0 + 0.05, 0.65, 1.0, 4.0, 0.55, 1.0, 0.55, 0.8, 0, 1.4, 0, 0.05, 0.35, 0.4, 1, 1);
  dfxCard(st, p.x, gy + 1.5, p.z, 0, 0, 0, T0 + 0.05, 0.7, 0.9, 3.2, 0.8, 1.0, 0.7, 0.85, 0, 2.0, 0, 0.05, 0.35, 0.4, 1, 1);
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3, rr = 0.5 + dfxRnd(i + 2) * 0.9, h = 3.2 + dfxRnd(i + 4) * 2.2, b = T0 + 0.08 + i * 0.06;
    dfxBeamAdd(bm, p.x + Math.cos(a) * rr, gy + 0.06, p.z + Math.sin(a) * rr, p.x + Math.cos(a) * rr * 0.7, gy + h, p.z + Math.sin(a) * rr * 0.7, b, 1.3, 0.7 + (i % 3) * 0.2, 0.55, 0.5, 1.0, 0.48, 2.2, 0.14, 22 + i * 2, 0.07, 0.55); }
  for (let i = 0; i < 30; i++) { const a = i * 2.3999, rr = 0.25 + dfxRnd(i * 1.7 + 3) * 1.7, h = 0.2 + dfxRnd(i + 5) * 2.8, b = T0 + 0.05 + i * 0.025;
    dfxCard(i % 2 ? sm : gw, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.75 + dfxRnd(i + 7) * 0.7, Math.sin(a) * 0.15, b, 1.2, 0.55, 1.45, i % 2 ? 0.35 : 0.55, i % 2 ? 0.8 : 1.0, i % 2 ? 0.35 : 0.5, i % 2 ? 0.5 : 0.42, a, 0.9, 0, 0.14, 0.65, 0.25, 1, 1.2, i % 2 ? 8 : 0, i % 2 ? dfxRnd(i * 3) * 4 : 0); }
  for (let i = 0; i < 14; i++) { const a = i * 0.9 + 0.4, rr = 0.5 + dfxRnd(i + 6) * 1.3, h = 0.7 + dfxRnd(i + 8) * 2.2, b = T0 + 0.12 + i * 0.07;
    dfxCard(st, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.sin(a) * 0.2, 0.55 + dfxRnd(i + 3) * 0.4, -Math.cos(a) * 0.2, b, 1.5, 0.3, 0.72, 0.74, 1.0, 0.62, 0.8, a, 1.2, 0, 0.15, 0.7, 0.25, 1, 1);
    if (i % 2 === 0) dfxCard(sp, p.x + Math.cos(a) * rr * 0.8, gy + 0.4 + dfxRnd(i + 9) * 1.3, p.z + Math.sin(a) * rr * 0.8, Math.cos(a) * 0.3, 0.8, Math.sin(a) * 0.3, b + 0.04, 0.8, 0.14, 0.04, 0.7, 1.0, 0.55, 0.85, a, 2.8, 1, 0.06, 0.45, 0.45, 1, 1); }
  const glow = dfxSprite("magic5", 0x8cff6a, 0.4, 4.2); glow.position.set(p.x, gy + 1.2, p.z); scene.add(glow); fx.objs.push(glow);
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.5), die = Math.max(0, Math.min(1, (TTL - age) / 0.8)); glow.scale.setScalar(4.2 * (0.6 + 0.4 * grow)); glow.material.opacity = 0.34 * die * grow; };
  return b5CvAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
