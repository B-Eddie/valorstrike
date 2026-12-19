// ===== BATCH 12 LOOK PASS: Killjoy =====
function b12RGB(h) { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }
function b12Handle(fx) { return dfxHandle(fx); }
function b12KjNano(p, r, secs) { try {
  p = dfxPP(p); const R = r || 4.5, ACT = secs || 5, TTL = ACT + 1.3, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 0.45, p.z), G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z); scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  const matBody = dfxMeshMat(null, "norm", 0x2f7d12, 0.98, false), matLime = dfxMeshMat(null, "add", 0x5ccc18, 0.78, false), matHot = dfxMeshMat(null, "add", 0x9aff44, 0.85, false);
  const bots = [];
  for (let b = 0; b < 64; b++) { const a = b * 2.3999, rr = R * (0.1 + 0.82 * dfxRnd(b * 1.7 + 3)), g = new THREE.Group(); g.position.set(Math.cos(a) * rr, 0.24, Math.sin(a) * rr);
    b5Mesh(g, G.sph, matBody, 0.23, 0.14, 0.34, 0, 0, 0); b5Mesh(g, G.sph, b % 3 ? matLime : matHot, 0.13, 0.1, 0.15, 0, 0.06, 0);
    for (let l = 0; l < 3; l++) { const la = l * 2.094; b5Mesh(g, G.cyl, matLime, 0.03, 0.34, 0.03, Math.cos(la) * 0.2, -0.06, Math.sin(la) * 0.2, Math.sin(la) * 0.9, 0, -Math.cos(la) * 0.9); }
    grp.add(g); g.userData = { a: a, rr: rr, ph: dfxRnd(b + 5) * 6.3, sp: 0.55 + 0.7 * dfxRnd(b + 9) }; bots.push(g); }
  const ringG = dfxGeom("b12kjRing", () => new THREE.TorusGeometry(1, 0.022, 6, 64));
  const mkRing = (rad, col, op) => { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }); const t = new THREE.Mesh(ringG, m); t.rotation.x = Math.PI / 2; t.position.y = 0.07; t.scale.setScalar(rad); t.renderOrder = 6; t.raycast = () => {}; grp.add(t); b8Dispose(fx, [m]); return t; };
  const ring1 = mkRing(R * 0.97, 0x9ee22a, 0.0), ring2 = mkRing(R * 0.66, 0xd8ff3c, 0.0), ring3 = mkRing(R * 0.33, 0xe8ff9a, 0.0); ring1.visible = ring2.visible = ring3.visible = false;
  const colL = dfxLayer(fx, "vapor3", "norm", "bill", 60, true), gwL = dfxLayer(fx, "magic5", "add", "bill", 50, true);
  for (let i = 0; i < 18; i++) { const a = i * 2.3999 + 0.4, rr = R * (0.35 + 0.65 * dfxRnd(i * 1.3 + 7)), h = 0.9 + dfxRnd(i * 2.1 + 3) * 1.7; dfxCard(colL, p.x + Math.cos(a) * rr, gy + 0.15, p.z + Math.sin(a) * rr, 0, h * 0.5, 0, T0 + 0.04 + i * 0.015, TTL * 0.92, 0.55, 1.0, 0.14, 0.58, 0.06, 0.7, a, 0.7, 0, 0.1, 0.7, 0.35, 1, 1, 0, 0); if (i % 2 === 0) dfxCard(gwL, p.x + Math.cos(a) * rr * 0.7, gy + 0.2, p.z + Math.sin(a) * rr * 0.7, 0, h * 0.45, 0, T0 + 0.06 + i * 0.025, TTL * 0.85, 0.3, 0.55, 0.36, 0.85, 0.1, 0.24, 0, 0.8, 0, 0.12, 0.72, 0.4, 1, 1, 0, 0); }
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 8, false), gl = dfxLayer(fx, "light1", "add", "ground", 8, false), sp = dfxLayer(fx, "spark4", "add", "bill", 120, true), gl2 = dfxLayer(fx, "magic5", "add", "bill", 80, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 44, true), st = dfxLayer(fx, "star3", "add", "bill", 20, false);
  dfxGroundAdd(gd, p.x, gy + 0.05, p.z, T0, TTL, R * 0.2, R * 1.0, 0.22, 0.42, 0.04, 0.75, 0.15, 0.5, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.055, p.z, T0, TTL, R * 0.25, R * 0.98, 0.32, 0.86, 0.1, 0.7, 0.1, 0.42, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.06, p.z, T0 + 0.05, 0.9, R * 0.15, R * 1.05, 0.45, 0.72, 0.14, 0.5, 0.06, 0.5, 0, 0);
  for (let i = 0; i < 16; i++) { const a = i * 0.3927 + 0.1, rr = R * 0.82; dfxCard(st, p.x + Math.cos(a) * rr, gy + 0.9, p.z + Math.sin(a) * rr, 0, 0.15, 0, T0 + 0.03 + i * 0.02, TTL * 0.9, 0.2, 0.45, 0.68, 1.0, 0.16, 0.5, a, 0.8, 0, 0.06, 0.7, 0.25, 1, 1, 0, 0); }
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { const act = Math.min(1, Math.max(0, age / 0.3)), die = Math.min(1, Math.max(0, (TTL - age) / 0.55)), sw = act * die, s = dfxU.value;
    for (let i = 0; i < bots.length; i++) { const m = bots[i], u = m.userData, an = u.a + age * u.sp * 1.25, rr = Math.max(0.2, u.rr + Math.sin(age * 1.8 + u.ph) * 0.35); m.position.set(Math.cos(an) * rr, 0.27 + 0.14 * Math.sin(age * 4.2 + u.ph), Math.sin(an) * rr); m.rotation.y = -an; m.scale.setScalar(Math.max(0.02, sw * 1.5)); }
    ring1.scale.setScalar(R * 0.97 * (0.7 + 0.3 * act) * die); ring2.scale.setScalar(R * 0.66 * (0.7 + 0.3 * Math.sin(age * 3.1) * 0.2 + 0.3 * act) * die); ring3.scale.setScalar(R * 0.33 * (0.75 + 0.25 * Math.sin(age * 4.4 + 1)) * die);
    fx._ne -= dt; if (fx._ne <= 0 && act > 0) { fx._ne = 0.03; for (let j = 0; j < 4; j++) { const an = dfxRnd(age * 17 + j * 3.7) * 6.3, rr = R * Math.sqrt(dfxRnd(age * 19 + j * 5.3)) * 0.98, x = p.x + Math.cos(an) * rr, z = p.z + Math.sin(an) * rr;
      dfxCardEmit(sp, x, gy + 0.12 + 0.2 * dfxRnd(age * 23 + j), z, -Math.sin(an) * 0.7, 0.12, Math.cos(an) * 0.7, s, 0.45, 0.13, 0.03, j % 2 ? 0.68 : 1.0, 1.0, j % 2 ? 0.1 : 0.35, 0.9 * die, 0, 3.0, 0, 0.08, 0.75, 0.3, 1, 1);
      dfxCardEmit(gl2, x, gy + 0.14, z, -Math.sin(an) * 0.25, 0.1, Math.cos(an) * 0.25, s, 0.35, 0.22, 0.07, 0.62, 1.0, 0.2, 0.32 * die, 0, 0.6, 0, 0.1, 0.7, 0.3, 1, 1); }
      if (act > 0.4) for (let k = 0; k < 2; k++) { const a2 = dfxRnd(age * 13 + k * 2.2) * 6.3, rr = R * (0.25 + 0.7 * dfxRnd(age * 11 + k)); dfxCardEmit(sm, p.x + Math.cos(a2) * rr, gy + 0.25, p.z + Math.sin(a2) * rr, 0, 0.45, 0, s, 1.3, 0.8, 1.7, 0.12, 0.34, 0.04, 0.4 * die, a2, 0.4, 0, 0.2, 0.7, 0.2, 1, 1);
      if (act > 0.2) for (let k = 0; k < 2; k++) { const a3 = dfxRnd(age * 29 + k * 3.3) * 6.3, rr = R * (0.15 + 0.8 * dfxRnd(age * 31 + k)); dfxCardEmit(gl2, p.x + Math.cos(a3) * rr, gy + 0.08, p.z + Math.sin(a3) * rr, 0, 1.4 + dfxRnd(age * 37 + k) * 1.2, 0, s, 0.55, 0.38, 0.75, 0.68, 1.0, 0.16, 0.55 * die, a3, 0.8, 0, 0.1, 0.65, 0.4, 1, 1, 0, 0); } } } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

function b12KjAlarmbotBody(p, yaw) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), Y = yaw || 0, fx = dfxNew(1e9, p.x, gy + 0.45, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = -Y; root.scale.setScalar(6.0); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const G = ifxGeos(), matW = dfxMeshMat(null, "norm", 0xd2d6d2, 0.98, false), matY = dfxMeshMat(null, "norm", 0xe6b41c, 0.97, false), matD = dfxMeshMat(null, "norm", 0x0e1418, 0.97, false), matEye = dfxMeshMat(null, "add", 0xff3a22, 1, false), matLime = dfxMeshMat(null, "add", 0xffd24a, 0.95, false);
  for (let i = -1; i <= 1; i += 2) { b5Mesh(root, G.sph, matD, 0.085, 0.05, 0.13, i * 0.14, 0.05, 0.05); b5Mesh(root, G.sph, matY, 0.04, 0.03, 0.07, i * 0.14, 0.09, 0.05); b5Mesh(root, G.cyl, matW, 0.03, 0.13, 0.03, i * 0.19, 0.11, -0.04, 0, 0, i * -0.55); }
  b5Mesh(root, G.sph, matW, 0.25, 0.15, 0.27, 0, 0.2, 0); b5Mesh(root, G.cyl, matY, 0.25, 0.04, 0.27, 0, 0.175, 0); b5Mesh(root, G.sph, matW, 0.15, 0.065, 0.17, 0, 0.325, -0.02);
  b5Mesh(root, G.sph, matD, 0.145, 0.085, 0.07, 0, 0.23, 0.24); const eye = b5Mesh(root, G.sph, matEye, 0.075, 0.06, 0.05, 0, 0.235, 0.29);
  b5Mesh(root, G.cyl, matY, 0.02, 0.14, 0.02, 0.11, 0.4, -0.04, 0, 0, -0.3); const tip = b5Mesh(root, G.sph, matLime, 0.04, 0.04, 0.04, 0.13, 0.47, -0.04); b5Mesh(root, G.cone, matY, 0.08, 0.14, 0.08, -0.14, 0.34, -0.04, 0.1, 0, 0.55);
  const gl = dfxSprite("magic5", 0xff4a1a, 0.55, 0.42); gl.position.set(0, 0.235, 0.34); root.add(gl);
  const gy2 = b8G("b12kjBotHalo", () => new THREE.TorusGeometry(1, 0.05, 6, 40)); const hm = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }); const halo = new THREE.Mesh(gy2, hm); halo.rotation.x = Math.PI / 2; halo.position.y = 0.03; halo.scale.setScalar(0.82); halo.renderOrder = 5; halo.raycast = () => {}; root.add(halo); halo.visible = false; b8Dispose(fx, [hm]);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  fx.b6_setPos = function (q) { try { root.position.set(q.x, q.y, q.z); fx.cx = q.x; fx.cz = q.z; } catch (e) {} }; fx.b6_setYaw = function (y) { try { root.rotation.y = -y; } catch (e) {} }; const h2 = dfxHandle(fx);
  fx.tick = function (dt, age) { const s = (age % 1.0) < 0.13 ? 1.45 : 1.0; eye.scale.set(0.075 * s, 0.06 * s, 0.05 * s); gl.scale.setScalar(0.36 * (0.82 + 0.18 * Math.sin(age * 6))); hm.opacity = 0.2 + 0.1 * Math.sin(age * 3.2); halo.rotation.z = age * 1.2; halo.scale.setScalar(0.82 + 0.08 * Math.sin(age * 2.3)); tip.scale.setScalar(0.04 * (1 + 0.25 * Math.sin(age * 9))); };
  return h2; } catch (e) { dfxErr(e); return null; } }

function b12KjAlarmbotPlace(p, yaw) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.45, fx = dfxNew(TTL, p.x, gy + 0.45, p.z), G = ifxGeos();
  const gl = dfxLayer(fx, "magic5", "add", "ground", 8, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 6, false), st = dfxLayer(fx, "star3", "add", "bill", 22, false), sp = dfxLayer(fx, "spark1", "add", "bill", 26, false), vp = dfxLayer(fx, "vapor2", "norm", "bill", 16, false), bm = dfxBeamLayer(fx, "trace1", "add", 8, false);
  dfxGroundAdd(gl, p.x, gy + 0.055, p.z, T0, TTL, 0.4, 2.2, 1.0, 0.8, 0.28, 0.8, 0.06, 0.7, 0, 0); dfxGroundAdd(gd, p.x, gy + 0.05, p.z, T0, TTL, 0.3, 1.7, 0.3, 0.4, 0.36, 0.5, 0.55, 0, 0, 0);
  dfxCard(st, p.x, gy + 0.65, p.z, 0, 0, 0, T0, 0.42, 1.1, 2.6, 1.0, 0.82, 0.3, 0.9, 0, 1.2, 0, 0.04, 0.4, 0.3, 1, 1);
  for (let i = 0; i < 12; i++) { const a = i * 0.5236; dfxBeamAdd(bm, p.x + Math.cos(a) * 0.22, gy + 0.04, p.z + Math.sin(a) * 0.22, p.x + Math.cos(a) * 1.45, gy + 0.04, p.z + Math.sin(a) * 1.45, T0 + i * 0.008, 0.5, 0.09, 0.75, 1.0, 0.85, 0.35, 1.4, 0.02, 20, 0.05, 0.6); }
  for (let i = 0; i < 12; i++) { const a = i * 2.4, rr = 1.3 * dfxRnd(i + 3); dfxCard(st, p.x + Math.cos(a) * rr, gy + 0.25 + dfxRnd(i + 5) * 0.8, p.z + Math.sin(a) * rr, 0, 0.3, 0, T0 + 0.04 + i * 0.025, TTL * 0.74, 0.14, 0.34, 1.0, 0.82, 0.32, 0.75, a, 0.8, 0, 0.1, 0.72, 0.25, 1, 1); dfxCard(sp, p.x + Math.cos(a) * rr * 0.5, gy + 0.12, p.z + Math.sin(a) * rr * 0.5, Math.cos(a) * 1.5, 1.8 + dfxRnd(i) * 1.3, Math.sin(a) * 1.5, T0 + 0.05 + i * 0.02, 0.55, 0.1, 0.03, 1.0, 0.85, 0.35, 0.9, 0, 3.4, 2, 0.06, 0.55, 0.4, 1, 1); }
  for (let m = 0; m < 8; m++) { const a = m * 2.3; dfxCard(vp, p.x + Math.cos(a) * 0.2, gy + 0.3, p.z + Math.sin(a) * 0.2, Math.cos(a) * 1.1, 0.6, Math.sin(a) * 1.1, T0 + m * 0.02, 0.6, 0.34, 0.95, 0.56, 0.52, 0.46, 0.5, a, 1.0, 0, 0.08, 0.55, 0.35, 1, 1); }
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

function b12KjTurretDeploy(p, yaw) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.7, fx = dfxNew(TTL, p.x, gy + 0.75, p.z), G = ifxGeos();
  const st = dfxLayer(fx, "star3", "add", "bill", 24, false), sp = dfxLayer(fx, "spark1", "add", "bill", 26, false), gl = dfxLayer(fx, "magic5", "add", "ground", 8, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 6, false), bm = dfxBeamLayer(fx, "trace1", "add", 14, false);
  const hg = dfxGeom("b12kjTdRing", () => new THREE.TorusGeometry(1, 0.024, 6, 48)); const rm = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }); const ring = new THREE.Mesh(hg, rm); ring.rotation.x = Math.PI / 2; ring.position.set(p.x, gy + 0.07, p.z); ring.scale.setScalar(0.3); ring.renderOrder = 5; ring.raycast = () => {}; scene.add(ring); fx.objs.push(ring); b8Dispose(fx, [rm]);
  const core = dfxLayer(fx, "arc2", "add", "bill", 12, false);
  dfxGroundAdd(gl, p.x, gy + 0.055, p.z, T0, TTL, 0.5, 2.4, 1.0, 0.78, 0.24, 0.75, 0.06, 0.65, 0, 0); dfxGroundAdd(gd, p.x, gy + 0.05, p.z, T0, TTL, 0.35, 1.9, 0.22, 0.3, 0.34, 0.42, 0.5, 0, 0, 0);
  for (let q = 0; q < 8; q++) { const aq = q * 0.7854; dfxBeamAdd(bm, p.x + Math.cos(aq) * 0.5, gy + 0.05, p.z + Math.sin(aq) * 0.5, p.x + Math.cos(aq) * 0.28, gy + 1.7, p.z + Math.sin(aq) * 0.28, T0 + q * 0.025, 0.75, 0.055, 0.6, 0.62, 0.92, 1.0, 1.5, 0.03, 18, 0.05, 0.7); }
  for (let q = 0; q < 5; q++) { const aq = q * 1.2566 + 0.3; dfxCard(core, p.x + Math.cos(aq) * 0.36, gy + 0.85, p.z + Math.sin(aq) * 0.36, 0, 0, 0, T0 + 0.06 + q * 0.04, 0.7, 0.3, 0.72, 0.45, 0.82, 1.0, 0.45, aq, 0.5, 0, 0.1, 0.7, 0.3, 1, 1.3); }
  for (let k = 0; k < 18; k++) { const a = k * 2.4, rr = 0.2 + 0.62 * dfxRnd(k + 3), h = 0.15 + dfxRnd(k + 6) * 1.4; dfxCard(st, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, 0, 0.35, 0, T0 + 0.04 + k * 0.03, TTL * 0.72, 0.14, 0.3, 1.0, 0.86, 0.48, 0.72, a, 0.8, 0, 0.1, 0.72, 0.25, 1, 1); dfxCard(sp, p.x + Math.cos(a) * rr * 0.5, gy + 0.1, p.z + Math.sin(a) * rr * 0.5, Math.cos(a) * 1.2, 1.8 + dfxRnd(k) * 1.2, Math.sin(a) * 1.2, T0 + 0.05 + k * 0.03, 0.6, 0.09, 0.025, 1.0, 0.9, 0.55, 0.85, 0, 3.2, 2, 0.06, 0.55, 0.4, 1, 1); }
  fx.tick = function (dt, age) { const g = Math.min(1, age / 0.45), out = 1 - Math.pow(1 - g, 3), die = Math.min(1, Math.max(0, (TTL - age) / 0.45)); ring.scale.setScalar(0.3 + out * 2.3); rm.opacity = 0.85 * die; ring.rotation.z += dt * 1.8; };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

function b12KjTurretBody(p, yaw) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), Y = yaw || 0, fx = dfxNew(1e9, p.x, gy + 0.85, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = -Y; root.scale.setScalar(3.3); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const G = ifxGeos(), matW = dfxMeshMat(null, "norm", 0xd8dde2, 0.98, false), matY = dfxMeshMat(null, "norm", 0xf6c62e, 0.97, false), matD = dfxMeshMat(null, "norm", 0x10161b, 0.98, false), matL = dfxMeshMat(null, "add", 0x74e6ff, 1, false);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52; b5Mesh(root, G.cyl, matW, 0.036, 0.6, 0.036, Math.cos(a) * 0.16, 0.28, Math.sin(a) * 0.16, Math.sin(a) * -0.5, 0, Math.cos(a) * 0.5); b5Mesh(root, G.sph, matY, 0.085, 0.04, 0.085, Math.cos(a) * 0.3, 0.04, Math.sin(a) * 0.3); b5Mesh(root, G.sph, matD, 0.06, 0.028, 0.06, Math.cos(a) * 0.3, 0.016, Math.sin(a) * 0.3); }
  b5Mesh(root, G.cyl, matW, 0.1, 0.32, 0.1, 0, 0.5, 0); b5Mesh(root, G.cyl, matY, 0.12, 0.06, 0.12, 0, 0.65, 0); b5Mesh(root, G.sph, matD, 0.12, 0.055, 0.12, 0, 0.39, 0);
  const head = new THREE.Group(); head.position.set(0, 0.83, 0); root.add(head);
  b5Mesh(head, G.sph, matW, 0.23, 0.16, 0.27, 0, 0, 0); b5Mesh(head, G.cyl, matY, 0.235, 0.045, 0.27, 0, 0.1, 0); b5Mesh(head, G.sph, matW, 0.14, 0.06, 0.16, 0, -0.12, 0);
  b5Mesh(head, G.sph, matD, 0.16, 0.11, 0.05, 0, -0.005, -0.25); for (let v = -1; v <= 1; v++) b5Mesh(head, G.cyl, matD, 0.018, 0.13, 0.018, v * 0.075, 0.045, -0.28, 0.35, 0, 0); b5Mesh(head, G.cyl, matD, 0.04, 0.5, 0.04, 0, 0.0, 0.46, Math.PI / 2, 0, 0); b5Mesh(head, G.cyl, matY, 0.065, 0.08, 0.065, 0, 0, 0.69, Math.PI / 2, 0, 0); b5Mesh(head, G.cyl, matD, 0.058, 0.06, 0.058, 0, 0, 0.75, Math.PI / 2, 0, 0);
  const e1 = b5Mesh(head, G.sph, matL, 0.058, 0.05, 0.045, 0.14, 0.045, 0.22), e2 = b5Mesh(head, G.sph, matL, 0.058, 0.05, 0.045, -0.14, 0.045, 0.22);
  const gl1 = dfxSprite("magic5", 0x74e6ff, 0.4, 0.26), gl2 = dfxSprite("magic5", 0x74e6ff, 0.4, 0.26); gl1.position.set(0.14, 0.045, 0.24); gl2.position.set(-0.14, 0.045, 0.24); head.add(gl1); head.add(gl2);
  const hg = b8G("b12kjTurHalo", () => new THREE.TorusGeometry(1, 0.04, 6, 36)); const hm = new THREE.MeshBasicMaterial({ color: 0x74e6ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }); const halo = new THREE.Mesh(hg, hm); halo.rotation.x = Math.PI / 2; halo.position.y = 0.035; halo.scale.setScalar(0.55); halo.raycast = () => {}; root.add(halo); b8Dispose(fx, [hm]);
  fx.b6_setPos = function (q) { try { root.position.set(q.x, q.y, q.z); fx.cx = q.x; fx.cz = q.z; } catch (e) {} }; fx.b6_setYaw = function (y) { try { root.rotation.y = -y; } catch (e) {} }; fx.b6_setHead = function (y) { try { head.rotation.y = -(y || 0); } catch (e) {} }; const h = dfxHandle(fx);
  fx.tick = function (dt, age) { head.position.y = 0.83 + Math.sin(age * 2.0) * 0.008; const s = 1 + 0.18 * Math.sin(age * 5.2); e1.scale.set(0.058 * s, 0.05 * s, 0.045 * s); e2.scale.set(0.058 * s, 0.05 * s, 0.045 * s); hm.opacity = 0.08 + 0.04 * Math.sin(age * 2.6); halo.rotation.z = -age * 0.8; };
  return h; } catch (e) { dfxErr(e); return null; } }

function b12KjLockdown(p, r, windup) { try {
  p = dfxPP(p); const R = r || 32.5, WU = windup || 13, TTL = WU + 1.3, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 1.1, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.scale.setScalar(1.05); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const matW = dfxMeshMat(null, "norm", 0xeef0ea, 0.98, false), matY = dfxMeshMat(null, "norm", 0xffd24a, 0.98, false), matD = dfxMeshMat(null, "norm", 0x171d22, 0.98, false), matL = dfxMeshMat(null, "add", 0xffe27a, 1, false);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b5Mesh(root, G.cyl, matW, 0.04, 0.32, 0.04, Math.cos(a) * 0.17, 0.17, Math.sin(a) * 0.17, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45); b5Mesh(root, G.sph, matY, 0.075, 0.04, 0.075, Math.cos(a) * 0.28, 0.04, Math.sin(a) * 0.28); }
  b5Mesh(root, G.cyl, matD, 0.3, 0.08, 0.3, 0, 0.08, 0); b5Mesh(root, G.cyl, matW, 0.22, 0.3, 0.22, 0, 0.28, 0); b5Mesh(root, G.cyl, matY, 0.24, 0.08, 0.24, 0, 0.45, 0); b5Mesh(root, G.cyl, matW, 0.18, 0.18, 0.18, 0, 0.58, 0); b5Mesh(root, G.sph, matD, 0.15, 0.07, 0.15, 0, 0.66, 0);
  const lamp = b5Mesh(root, G.sph, matL, 0.11, 0.1, 0.11, 0, 0.73, 0); const lgl = dfxSprite("magic5", 0xffe27a, 0.85, 1.15); lgl.position.set(0, 0.74, 0); root.add(lgl);
  // tall golden beacon ribbon
  const pil = dfxLayer(fx, "magic5", "add", "bill", 10, false), st = dfxLayer(fx, "star3", "add", "bill", 18, false), sp = dfxLayer(fx, "spark1", "add", "bill", 34, false), gl = dfxLayer(fx, "light1", "add", "ground", 8, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 8, false), ar = dfxLayer(fx, "arc2", "add", "bill", 18, false);
  dfxGroundAdd(gl, p.x, gy + 0.05, p.z, T0, TTL, 0.6, 5.5, 1.0, 0.82, 0.28, 0.55, 0.08, 0.55, 0, 0); dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, 0.5, 4.0, 0.36, 0.3, 0.16, 0.35, 0.3, 0.3, 0, 0);
  for (let i = 0; i < 8; i++) { const a = i * 0.7854; dfxCard(pil, p.x + Math.cos(a) * 0.16, gy + 0.6, p.z + Math.sin(a) * 0.16, 0, 0, 0, T0, TTL * 0.92, 0.46, 0.4, 1.0, 0.8, 0.3, 0.26, 0, 0.4, 0, 0.12, 0.8, 0.3, 1, 6.5, 0, 0); }
  for (let i = 0; i < 12; i++) { const a = i * 0.5236; dfxCard(st, p.x + Math.cos(a) * 0.35, gy + 0.3 + dfxRnd(i + 3) * 1.1, p.z + Math.sin(a) * 0.35, 0, 0.2, 0, T0 + 0.04 + i * 0.03, TTL * 0.5, 0.14, 0.32, 1.0, 0.84, 0.34, 0.55, a, 0.6, 0, 0.14, 0.8, 0.25, 1, 1); }
  for (let k = 0; k < 22; k++) { const a = k * 2.4, rr = 0.3 + 0.9 * dfxRnd(k + 5); dfxCard(sp, p.x + Math.cos(a) * rr, gy + 0.1, p.z + Math.sin(a) * rr, 0, 0.8 + dfxRnd(k) * 0.9, 0, T0 + 0.08 + k * 0.05, 0.9, 0.09, 0.025, 1.0, 0.86, 0.34, 0.85, 0, 2.0, 0, 0.1, 0.6, 0.35, 1, 1); }
  for (let k = 0; k < 14; k++) { const a = k * 0.4488, rr = 1.2 + k * 0.12; dfxCard(ar, p.x + Math.cos(a) * rr * 0.5, gy + 0.5 + (k % 3) * 0.5, p.z + Math.sin(a) * rr * 0.5, Math.cos(a) * 1.5, 0.4, Math.sin(a) * 1.5, T0 + 0.1 + k * 0.04, 0.8, 0.28, 0.62, 1.0, 0.82, 0.3, 0.6, a, 2.4, 0, 0.06, 0.45, 0.4, 1, 1.4); }
  const sg = b8G("b12kjLdSph", () => new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const dm = new THREE.MeshBasicMaterial({ color: 0xffc83c, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const wire = new THREE.MeshBasicMaterial({ color: 0xffe08a, wireframe: true, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const dome = new THREE.Mesh(sg, dm); dome.position.set(p.x, gy + 0.04, p.z); dome.scale.setScalar(1.2); dome.renderOrder = 4; dome.raycast = () => {}; scene.add(dome); fx.objs.push(dome);
  const wireM = new THREE.Mesh(b8G("b12kjLdWire", () => new THREE.SphereGeometry(1, 16, 10)), wire); wireM.position.copy(dome.position); wireM.scale.setScalar(1.2); wireM.renderOrder = 5; wireM.raycast = () => {}; scene.add(wireM); fx.objs.push(wireM); b8Dispose(fx, [dm, wire]);
  const ringG = dfxGeom("b12kjLdRing", () => new THREE.TorusGeometry(1, 0.025, 6, 64));
  const mkR = () => { const m = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }); const r = new THREE.Mesh(ringG, m); r.rotation.x = Math.PI / 2; r.position.set(p.x, gy + 0.08, p.z); r.renderOrder = 6; r.raycast = () => {}; scene.add(r); fx.objs.push(r); b8Dispose(fx, [m]); return r; };
  const rings = [mkR(), mkR(), mkR()]; let det = 0, detT = 0;
  fx.b6_detonate = function () { det = 1; detT = 0; }; const h = dfxHandle(fx); h.detonate = fx.b6_detonate;
  fx.tick = function (dt, age) { const die = Math.min(1, Math.max(0, (TTL - age) / 0.4)), puls = 0.5 + 0.5 * Math.sin(age * 5.5);
    const g = Math.min(1, age / Math.max(0.5, WU)), grow = 1 - Math.pow(1 - g, 2); let rr = 1.2 + grow * Math.min(R * 0.5, 16); if (det) { detT += dt; rr = Math.min(R, rr + dt * R * 1.6); }
    dome.scale.setScalar(rr); wireM.scale.setScalar(rr * 1.01); dm.opacity = (0.075 + 0.035 * puls) * die * (det ? 1.6 : 1); wire.opacity = (0.025 + 0.015 * puls) * die;
    for (let i = 0; i < 3; i++) { const ph = ((age * 0.75 + i / 3) % 1), r = 0.6 + ph * Math.min(R * 0.42, 9) * (det ? 2.2 : 1); rings[i].scale.setScalar(r); rings[i].material.opacity = (1 - ph) * 0.42 * die * (det ? 1.4 : 1); }
    lamp.scale.setScalar(0.11 * (0.9 + 0.2 * puls)); lgl.scale.setScalar(1.0 * (0.8 + 0.25 * puls)); };
  return h; } catch (e) { dfxErr(e); return null; } }
