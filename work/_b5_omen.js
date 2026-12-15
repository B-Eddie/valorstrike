// ---------- OMEN (shared dfx runtime, real CC0 textures) ----------
var b5OmH = [];
function b5OmAdd(h) { if (h) b5OmH.push(h); return h; }
function omxEnd(h) { dfxEnd(h); }
function omxReset() { while (b5OmH.length) { try { dfxEnd(b5OmH.pop()); } catch (e) {} } try { const d = document.querySelectorAll(".omxV"); for (let i = 0; i < d.length; i++) d[i].remove(); } catch (e) {} }
function b5OmPuff(p, ttl, converge) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(ttl, p.x, gy + 0.7, p.z);
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 34, false), vp = dfxLayer(fx, "vapor3", "norm", "bill", 36, false), tw = dfxLayer(fx, "magic5", "add", "bill", 22, false), ar = dfxLayer(fx, "arc2", "add", "ground", 10, false), gr = dfxLayer(fx, "vapor3", "norm", "ground", 8, false);
  const N = 46;
  for (let i = 0; i < N; i++) {
    const a = i * 2.3999, el = (dfxRnd(i * 1.9 + 2) - 0.35) * 1.7, rr = 0.45 + dfxRnd(i * 2.7 + 5) * 1.35;
    const dx = Math.cos(a) * Math.cos(el), dz = Math.sin(a) * Math.cos(el), dy = Math.max(-0.1, Math.sin(el) + 0.35);
    const x = p.x + dx * rr, y = gy + 0.3 + Math.max(0, dy) * rr * 1.15, z = p.z + dz * rr;
    const outV = converge ? -rr * 1.8 : rr * 1.5;
    dfxCard(i % 2 ? sm : vp, x, y, z, dx * outV * 0.9, (converge ? 0.5 : 1.0) + dfxRnd(i + 4) * 0.7, dz * outV * 0.9, T0 + i * 0.004, ttl * (0.72 + 0.2 * dfxRnd(i + 7)), 0.85, 1.65, 0.11, 0.095, 0.2, 0.96, dfxRnd(i * 5) * 6.3, 0.9, 0, 0.09, 0.62, 0.2, 1, 1, i % 2 ? 9 : 0, i % 2 ? dfxRnd(i * 3) * 5 : 0);
    if (i % 6 === 0) dfxCard(tw, x, y + 0.35, z, dx * outV * 0.6, 0.45, dz * outV * 0.6, T0 + 0.02 + i * 0.004, ttl * 0.62, 0.5, 1.3, 0.26, 0.16, 0.56, 0.26, a, 1.8, 0, 0.1, 0.55, 0.3, 1, 1);
  }
  dfxGroundAdd(ar, p.x, gy + 0.055, p.z, T0, ttl * 0.7, 0.4, 2.8, 0.36, 0.26, 0.78, 0.55, 0.08, 0.45, 0, 0);
  dfxGroundAdd(gr, p.x, gy + 0.045, p.z, T0, ttl, 0.8, 2.2, 0.06, 0.05, 0.12, 0.65, 0.12, 0.5, 0, 0);
  const core = dfxSprite("magic5", 0x4a32a8, 0.4, 2.0); core.position.set(p.x, gy + 0.75, p.z); scene.add(core); fx.objs.push(core);
  fx.tick = function (dt, age) { const k = Math.min(1, age / ttl), s = converge ? 1.3 - 0.9 * k : 0.7 + 0.5 * k; core.scale.setScalar(2.0 * s); core.material.opacity = 0.34 * Math.max(0, 1 - k); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }
function omxStepVanish(p) { return b5OmAdd(b5OmPuff(p, 0.85, false)); }
function omxStepArrive(p) { return b5OmAdd(b5OmPuff(p, 0.75, true)); }
function omxStepMark(p) { return omxStepArrive(p); }

// Paranoia: dark shadow projectile flying forward with dark trail and violet/cyan core.
function omxParanoiaBolt(o, d, t) { try {
  o = dfxPP(o); const dx = d && d.x || 0, dy = d && d.y || 0, dz = d && d.z || 0, L0 = Math.hypot(dx, dy, dz) || 1, ux = dx / L0, uy = dy / L0, uz = dz / L0;
  const age0 = Number.isFinite(t) && t > 0 ? t : 0, SPEED = 20, RANGE = 25, TTL = Math.max(0.06, 1.48 - age0), T0 = dfxU.value, G = ifxGeos();
  const root = new THREE.Group(); root.position.set(o.x + ux * SPEED * age0, o.y + uy * SPEED * age0, o.z + uz * SPEED * age0);
  b5Mesh(root, G.sph, dfxMeshMat(null, "norm", 0x0d0818, 0.96, false), 0.34, 0.28, 0.75, 0, 0, 0, 0, Math.atan2(ux, uz), 0);
  b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0x6a3cff, 0.55, false), 0.26, 0.2, 0.5, 0, 0.02, 0, 0, Math.atan2(ux, uz), 0);
  const eye = b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0x9ef2ff, 0.95, false), 0.1, 0.08, 0.17, 0, 0.02, -0.18 * Math.sin(Math.atan2(ux, uz)), 0, 0, 0);
  const gl = dfxSprite("magic5", 0x6a3cff, 0.55, 1.7); root.add(gl);
  scene.add(root);
  const fx = dfxNew(TTL, root.position.x, root.position.y, root.position.z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 90, true), sm = dfxLayer(fx, "smoke", "norm", "bill", 44, true), tw = dfxLayer(fx, "magic5", "add", "bill", 54, true), sp = dfxLayer(fx, "spark4", "add", "bill", 30, true);
  // pre-laid trail along path up to current position + tick emission ahead
  for (let i = 0; i < 14; i++) { const back = (i / 14) * 7; const x = root.position.x - ux * back, y = root.position.y - uy * back, z = root.position.z - uz * back;
    dfxCard(i % 2 ? tr : sm, x + (dfxRnd(i) - 0.5) * 0.25, y + (dfxRnd(i + 3) - 0.5) * 0.25, z + (dfxRnd(i + 5) - 0.5) * 0.25, -ux * 0.2, 0.15, -uz * 0.2, T0 - Math.min(age0, 0.35) + i * 0.01, 0.42 + i * 0.015, 0.35, 1.15, 0.06, 0.045, 0.12, 0.68, dfxRnd(i * 5) * 6.3, 1.0, 0, 0.08, 0.55, 0.35, 1, 1);
    if (i % 2 === 0) dfxCard(tw, x, y, z, 0, 0.1, 0, T0 + i * 0.01, 0.34, 0.42, 0.98, 0.48, 0.24, 0.95, 0.42, 0, 1.8, 0, 0.1, 0.5, 0.3, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) { const a = age + age0, dist = Math.min(RANGE, a * SPEED), vis = dist >= RANGE ? Math.max(0, 1 - (a - RANGE / SPEED) / 0.2) : 1;
    root.position.set(o.x + ux * dist, o.y + uy * dist, o.z + uz * dist); fx.cx = root.position.x; fx.cy = root.position.y; fx.cz = root.position.z; root.visible = dist > 0.15 && vis > 0.02;
    gl.material.opacity = 0.5 * vis; eye.material.opacity = 0.95 * vis; root.scale.setScalar(0.9 + 0.15 * Math.sin(age * 20));
    const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.028;
      for (let k = 0; k < 2; k++) { const off = (dfxRnd(age * 7 + k * 3.1) - 0.5) * 0.45; dfxCardEmit(tr, root.position.x - ux * 0.4 + off, root.position.y + (dfxRnd(age * 9 + k) - 0.5) * 0.45, root.position.z - uz * 0.4 + off, -ux * 0.8, 0.2, -uz * 0.8, s, 0.42, 0.35, 1.15, 0.06, 0.045, 0.12, 0.7 * vis, dfxRnd(age * 13 + k) * 6.3, 1.2, 0, 0.1, 0.55, 0.35, 1, 1);
        if (k === 1) dfxCardEmit(tw, root.position.x, root.position.y, root.position.z, -ux * 0.4 + (dfxRnd(age * 17) - 0.5) * 0.5, 0.25, -uz * 0.4 + (dfxRnd(age * 19) - 0.5) * 0.5, s, 0.34, 0.42, 0.95, 0.46, 0.24, 0.95, 0.42 * vis, 0, 2.0, 0, 0.1, 0.5, 0.3, 1, 1); }
      if (Math.sin(age * 8) > 0.5) dfxCardEmit(sp, root.position.x, root.position.y, root.position.z, -ux * 0.5 + (dfxRnd(age * 23) - 0.5) * 1.0, 0.4, -uz * 0.5 + (dfxRnd(age * 29) - 0.5) * 1.0, s, 0.32, 0.13, 0.04, 0.62, 0.36, 1.0, 0.85 * vis, 0, 3.4, 1, 0.05, 0.45, 0.45, 1, 1); }
    fx.cy = root.position.y; };
  return b5OmAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Dark Cover: dense dark smoke ball with dark rim (shared dense smoke, no glass bubble).
function omxCoverDome(p, r, seconds) { try {
  p = dfxPP(p); const R = r || 4.1, ttl = Math.max(0.8, seconds || 15);
  return b5OmAdd(b5DenseSmoke(p.x, p.y, p.z, R, ttl, B5PAL.dark));
} catch (e) { dfxErr(e); return null; } }

// From the Shadows: dark pool on the ground with a dark re-forming column and violet core.
function omxShadowsTP(p, options) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, ttl = 1.7, fx = dfxNew(ttl, p.x, gy + 0.8, p.z);
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 54, false), vp = dfxLayer(fx, "vapor3", "norm", "bill", 54, false), tw = dfxLayer(fx, "magic5", "add", "bill", 34, false), ar = dfxLayer(fx, "arc1", "add", "bill", 20, false);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 22, false), gl = dfxLayer(fx, "magic5", "add", "ground", 16, false), garc = dfxLayer(fx, "arc2", "add", "ground", 12, false), rl = dfxLayer(fx, "light1", "add", "ground", 12, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, ttl, 0.7, 3.4, 0.04, 0.03, 0.09, 0.92, 0.1, 0.4, 0, 0.6);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, ttl * 0.85, 0.45, 2.6, 0.42, 0.2, 0.82, 0.42, 0.12, 0.45, 0, 0);
  dfxGroundAdd(garc, p.x, gy + 0.058, p.z, T0 + 0.02, 1.0, 0.4, 3.0, 0.5, 0.32, 0.95, 0.55, 0.08, 0.5, 0, 0);
  dfxGroundAdd(rl, p.x, gy + 0.05, p.z, T0, ttl, 0.6, 2.8, 0.1, 0.08, 0.22, 0.35, 0.12, 0.55, 0, 0);
  for (let i = 0; i < 42; i++) { const a = i * 2.3999, rr = 0.3 + dfxRnd(i * 1.7 + 3) * 1.5, h = 0.2 + dfxRnd(i + 5) * 2.4;
    dfxCard(i % 2 ? sm : vp, p.x + Math.cos(a) * rr * (1 - h * 0.1), gy + h, p.z + Math.sin(a) * rr * (1 - h * 0.1), Math.cos(a) * -0.15, 0.65 + dfxRnd(i + 7) * 0.55, Math.sin(a) * -0.15, T0 + i * 0.006, 0.95 + dfxRnd(i) * 0.35, 0.55, 1.35, 0.05, 0.04, 0.1, 0.92, dfxRnd(i * 5) * 6.3, 0.8, 0, 0.12, 0.6, 0.2, 1, 1.25, i % 2 ? 8 : 0, i % 2 ? dfxRnd(i * 3) * 5 : 0);
    if (i % 3 === 0) dfxCard(tw, p.x + Math.cos(a) * rr * 0.7, gy + h, p.z + Math.sin(a) * rr * 0.7, Math.cos(a) * -0.1, 0.6, Math.sin(a) * -0.1, T0 + 0.03 + i * 0.007, 0.8, 0.4, 1.0, 0.44, 0.22, 0.86, 0.42, a, 1.6, 0, 0.12, 0.55, 0.3, 1, 1);
    if (i % 5 === 0) dfxCard(ar, p.x + Math.cos(a) * rr * 0.8, gy + h, p.z + Math.sin(a) * rr * 0.8, Math.cos(a) * 0.2, 0.5, Math.sin(a) * 0.2, T0 + 0.05 + i * 0.006, 0.55, 0.32, 0.7, 0.52, 0.26, 0.9, 0.5, a, 2.2, 0, 0.08, 0.5, 0.35, 1, 1.4); }
  const core = b5Mesh(null, ifxGeos().sph, dfxMeshMat(null, "add", 0x7a5cff, 0.85, false), 0.16, 0.26, 0.16, p.x, gy + 0.75, p.z); scene.add(core); fx.objs.push(core);
  const glow = dfxSprite("magic5", 0x6a4cff, 0.5, 2.2); glow.position.set(p.x, gy + 0.8, p.z); scene.add(glow); fx.objs.push(glow);
  fx.tick = function (dt, age) { const g = Math.min(1, age / 0.45), die = Math.max(0, Math.min(1, (ttl - age) / 0.4)); core.scale.set(0.16 * (0.4 + 0.9 * g), 0.26 * (0.4 + 1.2 * g) * die, 0.16 * (0.4 + 0.9 * g)); core.position.y = gy + 0.55 + 0.6 * g; glow.scale.setScalar(2.2 * (0.4 + 0.6 * g)); glow.material.opacity = 0.45 * die; };
  return b5OmAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
