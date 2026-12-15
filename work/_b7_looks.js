// ---------- BATCH 7: Gekko / Breach look rebuilds + Tejo real FX ----------
// Gekko Mosh Pit: irregular goo puddle, dome, splash lobes, droplets and visible smoke cards.
function b7GekkoMoshBoom(p, r) { try {
  p = dfxPP(p); const R = r || 3.2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos(), fx = dfxNew(1.15, p.x, gy + 0.6, p.z);
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z); scene.add(grp); fx.objs.push(grp);
  const goo = dfxMeshMat(null, "norm", 0x4f8f24, 0.96, false), goo2 = dfxMeshMat(null, "norm", 0x3f7018, 0.96, false), foam = dfxMeshMat(null, "norm", 0x76b532, 0.94, false), shine = dfxMeshMat(null, "add", 0x9ae63a, 0.45, false);
  const puddles = [];
  for (let i = 0; i < 4; i++) { const a = i * 2.3999 + 0.4, rr = R * (0.12 + 0.36 * dfxRnd(i + 3)), s = R * (0.24 + 0.22 * dfxRnd(i + 7)); const b = b5Mesh(grp, G.sph, i % 3 === 0 ? goo2 : goo, s, 0.05 + 0.025 * dfxRnd(i + 2), s * (0.7 + 0.3 * dfxRnd(i + 5)), Math.cos(a) * rr, 0.03, Math.sin(a) * rr, 0, a, 0); puddles.push(b); }
  const dome = b5Mesh(grp, G.sph, goo, R * 0.42, 0.78, R * 0.38, 0, 0.12, 0), dome2 = b5Mesh(grp, G.sph, foam, R * 0.3, 0.56, R * 0.28, R * 0.14, 0.12, -R * 0.1, 0, 0.8, 0);
  const lobes = [];
  for (let i = 0; i < 5; i++) { const a = dfxRnd(i * 3.7 + 1) * 6.3, rr = R * (0.1 + 0.42 * dfxRnd(i + 4)), h = 0.3 + 0.38 * dfxRnd(i + 6), len = 0.28 + 0.2 * dfxRnd(i + 8), wid = 0.2 + 0.14 * dfxRnd(i + 9); const b = b5Mesh(grp, G.sph, i % 3 === 0 ? foam : (i % 2 ? goo : goo2), len, h, wid, Math.cos(a) * rr, 0.26, Math.sin(a) * rr, 0.3 * dfxRnd(i + 2), a, 0.3 * dfxRnd(i + 3)); b.userData = { a: a, r0: rr, sp: 0.7 + 0.9 * dfxRnd(i + 11), h: h, len: len, wid: wid, ph: dfxRnd(i + 12) * 6.3 }; lobes.push(b); }
  const drops = [];
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 2.9 + 2) * 6.3, rr = R * (0.2 + 0.55 * dfxRnd(i + 5)), s = 0.06 + 0.09 * dfxRnd(i + 7); const b = b5Mesh(grp, G.sph, i % 4 === 0 ? shine : goo, s, s * 1.2, s, Math.cos(a) * rr, 0.25, Math.sin(a) * rr); b.userData = { a: a, r0: rr, sp: 1.2 + 1.6 * dfxRnd(i + 9), vy: 1.2 + 1.8 * dfxRnd(i + 10), s: s, ph: dfxRnd(i + 13) * 6.3 }; drops.push(b); }
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 26, false), gl = dfxLayer(fx, "magic5", "add", "ground", 18, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 64, false), vp = dfxLayer(fx, "vapor2", "norm", "bill", 42, false), gw = dfxLayer(fx, "magic5", "add", "bill", 22, false), sp = dfxLayer(fx, "spark1", "add", "bill", 26, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, 1.0, R * 0.45, R * 1.15, 0.18, 0.44, 0.1, 0.7, 0.1, 0.6, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, 0.9, R * 0.3, R * 0.95, 0.45, 0.8, 0.18, 0.3, 0.1, 0.5, 0, 0);
  for (let i = 0; i < 14; i++) { const a = dfxRnd(i * 2.3 + 1) * 6.3, rr = R * (0.3 + 1.0 * dfxRnd(i + 3)), h = 0.65 + 1.7 * dfxRnd(i * 1.7 + 4); dfxCard(sm, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.18, 0.16, Math.sin(a) * 0.18, T0 + 0.02 + i * 0.006, 0.9, 1.5, 2.8, 0.55, 0.72, 0.45, 0.68, dfxRnd(i * 5) * 6.3, 0.5, 1.0, 0.06, 0.55, 0.22, 1, 1, 9, dfxRnd(i * 3) * 4); }
  for (let i = 0; i < 8; i++) { const a = dfxRnd(i * 3.1 + 2) * 6.3, rr = R * (0.2 + 0.75 * dfxRnd(i + 4)), h = 0.45 + 1.3 * dfxRnd(i + 6); dfxCard(vp, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 0.22, Math.sin(a) * 0.25, T0 + 0.03 + i * 0.008, 0.8, 1.1, 2.1, 0.3, 0.58, 0.2, 0.58, dfxRnd(i * 7) * 6.3, 0.6, 1.2, 0.08, 0.5, 0.22, 1, 1); }
  for (let i = 0; i < 5; i++) { const a = dfxRnd(i * 4.1 + 3) * 6.3, rr = R * (0.15 + 0.6 * dfxRnd(i + 5)), h = 0.35 + 1.0 * dfxRnd(i + 7); dfxCard(gw, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.3, 0.35, Math.sin(a) * 0.3, T0 + 0.03 + i * 0.01, 0.55, 0.5, 1.2, 0.55, 0.9, 0.25, 0.32, 0, 0.4, 0, 0.1, 0.45, 0.3, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = dfxRnd(i * 5.3 + 1) * 6.3, rr = R * (0.1 + 0.5 * dfxRnd(i + 2)), h = 0.4 + 1.2 * dfxRnd(i + 8); dfxCard(sp, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.5, 1.4 + 1.6 * dfxRnd(i + 4), Math.sin(a) * 0.5, T0 + 0.03 + i * 0.008, 0.6, 0.12, 0.04, 0.65, 0.95, 0.3, 0.8, 0, 3.0, 5, 0.05, 0.45, 0.45, 1, 1); }
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.55), fade = Math.max(0, 1 - Math.max(0, (age - 0.55) / 0.55)); for (let i = 0; i < puddles.length; i++) { const b = puddles[i], s = 0.85 + 0.25 * k; b.scale.set(b.scale.x * 0.999 + 0.001, b.scale.y, b.scale.z * 0.999 + 0.001); b.visible = fade > 0.02; } const dk = Math.min(1, age / 0.18), dc = Math.max(0, 1 - Math.max(0, (age - 0.2) / 0.5)); dome.scale.set(1.05 * dk * dc, 0.9 * dk * dc, 1.05 * dk * dc); dome2.scale.set(0.95 * dk * dc, 0.8 * dk * dc, 0.95 * dk * dc); dome.visible = dome2.visible = dc > 0.02;
    for (let i = 0; i < lobes.length; i++) { const b = lobes[i], u = b.userData, dist = u.r0 + u.sp * age * (1 - 0.35 * k), hh = Math.max(0.08, 0.3 + u.h * 0.4 + 1.2 * age - 3.8 * age * age); b.position.set(Math.cos(u.a) * dist, hh, Math.sin(u.a) * dist); b.rotation.set(0.3 * Math.sin(age * 5 + u.ph), u.a, 0.3 * Math.cos(age * 4 + u.ph)); b.scale.set(u.len * (1 - 0.25 * k), u.h * (1 - 0.2 * k), u.wid * (1 - 0.25 * k)); b.visible = fade > 0.02; }
    for (let i = 0; i < drops.length; i++) { const d = drops[i], u = d.userData, dist = u.r0 + u.sp * age * (1 - 0.3 * k), hh = Math.max(0.06, 0.25 + u.vy * age - 5.2 * age * age); d.position.set(Math.cos(u.a) * dist, hh, Math.sin(u.a) * dist); d.rotation.x = age * 6 + u.ph; d.rotation.z = age * 4 + u.ph; const sc = u.s * (1 - 0.3 * k) * fade; d.scale.set(sc, sc * 1.15, sc); d.visible = fade > 0.02; } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Breach Aftershock: irregular fire wall with broken top, tapered sides, tongues and smoke.
function b7AfterBoom(x, y, z, yaw) { try {
  const X = x, Z = z, gy = dfxGY(X, Z, Number.isFinite(y) ? y - 1 : 0), Y = yaw || 0, T0 = dfxU.value, Rc = 5.0, W = 7.4, TH = W / Rc, H = 4.2;
  const root = new THREE.Group(); root.position.set(X, gy, Z); root.rotation.y = Y; scene.add(root);
  const geos = [];
  function wall(r, h, mat, order) { const g = new THREE.CylinderGeometry(r, r, h, 28, 4, true, -TH / 2, TH); g.translate(0, h / 2, -r); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { const yy = pa.getY(i); if (yy <= 0.01) continue; const u = (pa.getX(i) / (r * Math.sin(TH / 2)) + 1) / 2, edge = Math.min(1, Math.min(u, 1 - u) * 5), noise = 0.55 + 0.45 * Math.abs(Math.sin(u * 17.3 + 1.7) * Math.sin(u * 7.1 + 0.4)); pa.setY(i, yy * edge * (0.55 + 0.45 * noise)); pa.setZ(i, pa.getZ(i) + 0.25 * (yy / h) * (yy / h)); } pa.needsUpdate = true; g.computeVertexNormals(); geos.push(g); const m = b5Mesh(root, g, mat, 1, 1, 1, 0, 0, 0); m.renderOrder = order; m.material.side = THREE.DoubleSide; return m; }
  wall(Rc - 0.1, H * 0.96, dfxMeshMat(null, "norm", 0x7a2a10, 0.22, false), 4);
  wall(Rc, H, dfxMeshMat("vapor2", "add", 0xff6a22, 0.42, false), 5);
  wall(Rc - 0.26, H * 0.9, dfxMeshMat("vapor3", "add", 0xffa445, 0.28, false), 6);
  const fx = dfxNew(1.4, X, gy + 1.2, Z); fx.objs.push(root); fx.centerObj = root; fx.doneFns = [function () { for (let i = 0; i < geos.length; i++) { try { geos[i].dispose(); } catch (e) {} } }];
  const glr = dfxLayer(fx, "magic5", "add", "ground", 20, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 24, false), fire = dfxLayer(fx, "vapor2", "add", "bill", 44, false), smoke = dfxLayer(fx, "smoke", "norm", "bill", 32, false), sp = dfxLayer(fx, "spark1", "add", "bill", 30, false);
  dfxGroundAdd(gd, X, gy + 0.045, Z, T0, 1.2, Rc * 0.5, Rc * 1.05, 0.35, 0.18, 0.08, 0.5, 0.1, 0.6, 0, 0);
  dfxGroundAdd(glr, X, gy + 0.052, Z, T0, 1.1, Rc * 0.35, Rc * 0.95, 0.7, 0.35, 0.1, 0.28, 0.1, 0.5, 0, 0);
  const cY = Math.cos(Y), sY = Math.sin(Y);
  for (let i = 0; i < 10; i++) { const u = (i + 0.5) / 10, a = (u - 0.5) * TH, lx = Math.sin(a) * Rc, lz = -Rc + Math.cos(a) * Rc, wx = X + lx * cY + lz * sY, wz = Z - lx * sY + lz * cY, h = H * (0.55 + 0.45 * dfxRnd(i * 2.7 + 3)); dfxCard(fire, wx, gy + h, wz, 0, 0.25, 0, T0 + 0.03 + i * 0.008, 0.8, 0.8, 1.9, 0.9, 0.4, 0.1, 0.6, dfxRnd(i * 5) * 6.3, 0.4, 0, 0.1, 0.8, 0.2, 1, 1, 9, dfxRnd(i * 3) * 4); if (i % 2 === 0) dfxCard(smoke, wx, gy + h + 0.35, wz, 0, 0.35, 0, T0 + 0.05 + i * 0.01, 0.9, 1.0, 2.2, 0.16, 0.12, 0.08, 0.55, dfxRnd(i * 7) * 6.3, 0.4, 0, 0.12, 0.7, 0.2, 1, 1, 9, dfxRnd(i * 3) * 4); }
  for (let e = 0; e < 2; e++) for (let j = 0; j < 3; j++) { const u = e ? 0.995 : 0.005, a = (u - 0.5) * TH, lx = Math.sin(a) * Rc, lz = -Rc + Math.cos(a) * Rc, wx = X + lx * cY + lz * sY, wz = Z - lx * sY + lz * cY, h = 0.35 + (j + 0.5) / 3 * H * 0.7; dfxCard(fire, wx + (e ? 1 : -1) * cY * 0.25, gy + h, wz - (e ? 1 : -1) * sY * 0.25, (e ? 1 : -1) * cY * 0.2, 0.2, (e ? 1 : -1) * sY * 0.2, T0 + 0.04 + j * 0.01 + e * 0.02, 0.7, 0.7, 1.6, 0.9, 0.38, 0.08, 0.55, dfxRnd(j * 7 + e) * 6.3, 0.4, 0, 0.12, 0.8, 0.2, 1, 1, 9, dfxRnd(j * 3) * 4); }
  for (let i = 0; i < 8; i++) { const u = dfxRnd(i * 3.1 + 1), a = (u - 0.5) * TH, lx = Math.sin(a) * Rc, lz = -Rc + Math.cos(a) * Rc, wx = X + lx * cY + lz * sY, wz = Z - lx * sY + lz * cY, h = 0.3 + dfxRnd(i + 5) * H; dfxCard(sp, wx, gy + h, wz, (dfxRnd(i + 7) - 0.5) * 0.8, 1.6 + dfxRnd(i + 8) * 1.6, (dfxRnd(i + 9) - 0.5) * 0.8, T0 + 0.05 + i * 0.008, 0.6, 0.12, 0.04, 0.75, 0.95, 0.3, 0.8, 0, 3.0, 5, 0.05, 0.45, 0.45, 1, 1); }
  fx.tick = function (dt, age) { const k = Math.min(1, age / 1.2), grow = Math.min(1, age / 0.14), die = Math.max(0, 1 - Math.max(0, (age - 0.6) / 0.7)); root.position.set(X + sY * 1.4 * k, gy, Z + cY * 1.4 * k); root.scale.set(0.9 + 0.1 * grow, Math.max(0.08, (0.3 + 0.7 * grow) * die), 0.9 + 0.1 * grow); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Tejo: Special Delivery concussive sticky blast.
function tjxSpecialDeliveryBoom(p) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(1.1, p.x, gy + 0.5, p.z);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 20, false), gl = dfxLayer(fx, "magic5", "add", "ground", 16, false), fire = dfxLayer(fx, "vapor2", "add", "bill", 36, false), smoke = dfxLayer(fx, "smoke", "norm", "bill", 24, false), sp = dfxLayer(fx, "spark1", "add", "bill", 24, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, 0.9, 0.5, 5.25, 0.4, 0.2, 0.06, 0.6, 0.1, 0.6, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, 0.8, 0.35, 4.6, 0.9, 0.55, 0.15, 0.3, 0.1, 0.5, 0, 0);
  for (let i = 0; i < 26; i++) { const a = dfxRnd(i * 2.3 + 1) * 6.3, rr = 0.3 + dfxRnd(i + 3) * 2.6, h = 0.3 + dfxRnd(i * 1.7 + 4) * 2.2; dfxCard(fire, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.4, Math.sin(a) * 0.5, T0 + 0.03 + i * 0.008, 0.65, 0.7, 1.8, 0.95, 0.45, 0.1, 0.65, dfxRnd(i * 5) * 6.3, 0.5, 1.0, 0.08, 0.7, 0.2, 1, 1, 9, dfxRnd(i * 3) * 4); }
  for (let i = 0; i < 18; i++) { const a = dfxRnd(i * 3.1 + 2) * 6.3, rr = 0.4 + dfxRnd(i + 5) * 2.2, h = 0.5 + dfxRnd(i + 6) * 1.8; dfxCard(smoke, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2, T0 + 0.05 + i * 0.01, 0.8, 0.9, 2.0, 0.2, 0.16, 0.1, 0.5, dfxRnd(i * 7) * 6.3, 0.4, 0, 0.12, 0.7, 0.2, 1, 1, 9, dfxRnd(i * 3) * 4); }
  for (let i = 0; i < 22; i++) { const a = dfxRnd(i * 4.1 + 3) * 6.3, rr = 0.2 + dfxRnd(i + 7) * 2.0, h = 0.2 + dfxRnd(i + 8) * 1.6; dfxCard(sp, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.8, 1.8 + dfxRnd(i + 9) * 1.8, Math.sin(a) * 0.8, T0 + 0.04 + i * 0.008, 0.55, 0.12, 0.04, 0.8, 0.95, 0.3, 0.85, 0, 3.0, 6, 0.05, 0.45, 0.45, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Tejo: Guided Salvo missile streaks and impact pulses.
function tjxGuidedSalvo(pts) { try {
  if (!pts || pts.length < 2) return null; const out = [];
  for (let i = 0; i + 1 < pts.length && i < 4; i += 2) { const x = pts[i], z = pts[i + 1], gy = dfxGY(x, z, 3), T0 = dfxU.value, fx = dfxNew(2.0, x, gy + 1, z);
    const beam = dfxBeamLayer(fx, "trace1", "add", 4, false), fire = dfxLayer(fx, "vapor2", "add", "bill", 32, false), smoke = dfxLayer(fx, "smoke", "norm", "bill", 20, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 12, false), gl = dfxLayer(fx, "magic5", "add", "ground", 10, false), sp = dfxLayer(fx, "spark1", "add", "bill", 20, false);
    dfxBeamAdd(beam, x, gy + 18, z, x, gy + 0.2, z, T0 + 0.05, 0.35, 0.5, 0.9, 1, 0.45, 0.1, 1, 0, 0, 0.05, 0.9);
    dfxBeamAdd(beam, x - 0.35, gy + 18, z - 0.35, x, gy + 0.2, z, T0 + 0.08, 0.3, 0.22, 0.5, 1, 0.7, 0.3, 1, 0, 0, 0.05, 0.9);
    dfxGroundAdd(gd, x, gy + 0.045, z, T0 + 0.4, 0.8, 0.4, 4.5, 0.4, 0.2, 0.06, 0.55, 0.1, 0.6, 0, 0);
    dfxGroundAdd(gl, x, gy + 0.052, z, T0 + 0.4, 0.7, 0.3, 3.8, 0.9, 0.5, 0.12, 0.3, 0.1, 0.5, 0, 0);
    for (let j = 0; j < 24; j++) { const a = dfxRnd(j * 2.7 + i * 5 + 1) * 6.3, rr = 0.3 + dfxRnd(j + 3) * 2.4, h = 0.3 + dfxRnd(j * 1.7 + 4) * 2.0; dfxCard(fire, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.4, Math.sin(a) * 0.5, T0 + 0.42 + j * 0.008, 0.7, 0.7, 1.8, 0.95, 0.42, 0.1, 0.65, dfxRnd(j * 5) * 6.3, 0.5, 1.0, 0.08, 0.7, 0.2, 1, 1, 9, dfxRnd(j * 3) * 4); }
    for (let j = 0; j < 14; j++) { const a = dfxRnd(j * 3.3 + 2) * 6.3, rr = 0.4 + dfxRnd(j + 5) * 2.0, h = 0.5 + dfxRnd(j + 6) * 1.7; dfxCard(smoke, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2, T0 + 0.45 + j * 0.01, 0.8, 0.9, 2.0, 0.2, 0.16, 0.1, 0.5, dfxRnd(j * 7) * 6.3, 0.4, 0, 0.12, 0.7, 0.2, 1, 1, 9, dfxRnd(j * 3) * 4); }
    for (let j = 0; j < 18; j++) { const a = dfxRnd(j * 4.1 + 3) * 6.3, rr = 0.2 + dfxRnd(j + 7) * 1.8, h = 0.2 + dfxRnd(j + 8) * 1.5; dfxCard(sp, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.8, 1.8 + dfxRnd(j + 9) * 1.8, Math.sin(a) * 0.8, T0 + 0.44 + j * 0.008, 0.55, 0.12, 0.04, 0.8, 0.95, 0.3, 0.85, 0, 3.0, 6, 0.05, 0.45, 0.45, 1, 1); }
    out.push(dfxHandle(fx)); }
  return out[0] || null;
} catch (e) { dfxErr(e); return null; } }

// Tejo: Stealth Drone scan pulse.
function tjxDroneScan(p, r) { try {
  p = dfxPP(p); const R = r || 16, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, h = Math.max(1.2, p.y - gy + 0.6), fx = dfxNew(1.3, p.x, gy + 0.8, p.z);
  const coneG = new THREE.CylinderGeometry(0.12, R * 0.55, h, 24, 1, true); const cone = new THREE.Mesh(coneG, dfxMeshMat("vapor3", "add", 0x3fd0c0, 0.16, false)); cone.position.set(p.x, gy + h / 2, p.z); cone.material.side = THREE.DoubleSide; scene.add(cone); fx.objs.push(cone); fx.doneFns = [function () { try { coneG.dispose(); } catch (e) {} }];
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 16, false), gl = dfxLayer(fx, "magic5", "add", "ground", 14, false), beam = dfxBeamLayer(fx, "trace1", "add", 4, false), sp = dfxLayer(fx, "spark1", "add", "bill", 18, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, 1.0, 0.5, R, 0.15, 0.5, 0.55, 0.5, 0.1, 0.6, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, 0.9, 0.35, R * 0.9, 0.3, 0.9, 0.9, 0.25, 0.1, 0.5, 0, 0);
  dfxBeamAdd(beam, p.x, p.y, p.z, p.x, gy + 0.2, p.z, T0 + 0.02, 0.5, 0.35, 0.7, 0.3, 0.9, 0.9, 1, 0, 0, 0.05, 0.9);
  for (let i = 0; i < 18; i++) { const a = dfxRnd(i * 2.9 + 1) * 6.3, rr = 0.4 + dfxRnd(i + 3) * R * 0.8, hh = 0.2 + dfxRnd(i + 5) * 1.6; dfxCard(sp, p.x + Math.cos(a) * rr, gy + hh, p.z + Math.sin(a) * rr, Math.cos(a) * 0.4, 0.8 + dfxRnd(i + 6) * 1.2, Math.sin(a) * 0.4, T0 + 0.05 + i * 0.01, 0.6, 0.1, 0.04, 0.4, 0.95, 0.95, 0.7, 0, 2.0, 3, 0.05, 0.45, 0.45, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Tejo: Armageddon wave of explosions along the chosen line.
function tjxArmageddonStart(p, d) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, dx = d && d.x ? d.x : 0, dz = d && d.z ? d.z : 1, fx = dfxNew(4.2, p.x + dx * 16, gy + 1, p.z + dz * 16);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 40, false), gl = dfxLayer(fx, "magic5", "add", "ground", 28, false), fire = dfxLayer(fx, "vapor2", "add", "bill", 60, false), smoke = dfxLayer(fx, "smoke", "norm", "bill", 40, false), sp = dfxLayer(fx, "spark1", "add", "bill", 40, false);
  for (let i = 0; i < 20; i++) { const f = i * 1.6, x = p.x + dx * f, z = p.z + dz * f, b = T0 + i * 0.12; dfxGroundAdd(gd, x, gy + 0.045, z, b, 1.0, 0.6, 3.2, 0.4, 0.2, 0.06, 0.55, 0.1, 0.6, 0, 0); dfxGroundAdd(gl, x, gy + 0.052, z, b, 0.9, 0.4, 2.8, 0.9, 0.5, 0.12, 0.3, 0.1, 0.5, 0, 0);
    for (let j = 0; j < 3; j++) { const a = dfxRnd(i * 7 + j * 3 + 1) * 6.3, rr = 0.3 + dfxRnd(i + j + 3) * 1.8, h = 0.3 + dfxRnd(i * 1.7 + j + 4) * 2.0; dfxCard(fire, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.4, 0.4, Math.sin(a) * 0.4, b + 0.02 + j * 0.01, 0.7, 0.7, 1.8, 0.95, 0.42, 0.1, 0.65, dfxRnd(j * 5 + i) * 6.3, 0.5, 1.0, 0.08, 0.7, 0.2, 1, 1, 9, dfxRnd(j * 3) * 4); }
    if (i % 2 === 0) dfxCard(smoke, x, gy + 1.6, z, 0, 0.4, 0, b + 0.05, 0.9, 1.0, 2.2, 0.2, 0.16, 0.1, 0.5, dfxRnd(i * 7) * 6.3, 0.4, 0, 0.12, 0.7, 0.2, 1, 1, 9, dfxRnd(i * 3) * 4);
    for (let j = 0; j < 2; j++) { const a = dfxRnd(i * 5 + j + 2) * 6.3, rr = 0.2 + dfxRnd(i + j + 5) * 1.4; dfxCard(sp, x + Math.cos(a) * rr, gy + 0.4 + dfxRnd(i + j + 6) * 1.2, z + Math.sin(a) * rr, Math.cos(a) * 0.7, 1.8 + dfxRnd(i + j + 7) * 1.6, Math.sin(a) * 0.7, b + 0.03, 0.55, 0.12, 0.04, 0.8, 0.95, 0.3, 0.85, 0, 3.0, 6, 0.05, 0.45, 0.45, 1, 1); } }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Wire the new looks into the existing call sites without changing mechanics.
try {
  if (typeof gkxMoshBoom === "function") gkxMoshBoom = b7GekkoMoshBoom;
  if (typeof a18AfterBoom === "function") a18AfterBoom = b7AfterBoom;
  var oldImp = typeof a18Imp === "function" ? a18Imp : null;
  if (oldImp) a18Imp = function (name, p, vol) { try { if (name === "Tejo_SpecialDelivery_pop") tjxSpecialDeliveryBoom(p); else if (name === "Tejo_Drone_pop") tjxDroneScan(p); } catch (e) {} return oldImp.apply(this, arguments); };
  var oldSalvo = typeof a18Salvo === "function" ? a18Salvo : null;
  if (oldSalvo) a18Salvo = function (p) { try { if (p) tjxGuidedSalvo([p.x, p.z]); } catch (e) {} return oldSalvo.apply(this, arguments); };
  var oldFx = typeof a18Fx === "function" ? a18Fx : null;
  if (oldFx) a18Fx = function (e) { try { if (e && e.kind === "armag" && e.p && e.d) tjxArmageddonStart(e.p, e.d); } catch (er) {} return oldFx.apply(this, arguments); };
} catch (e) { try { window.__b7err = String(e && e.stack || e); } catch (e2) {} }
// explicit rebinds: function declarations can be block-scoped in some builds
try { gkxMoshBoom = b7GekkoMoshBoom; } catch (e) {}
try { a18AfterBoom = b7AfterBoom; } catch (e) {}
