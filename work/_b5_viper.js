// ---------- VIPER (shared dfx runtime, real CC0 textures) ----------
// Snakebite: acid pool with animated bubbles + launcher canister; Poison Cloud: dense toxic smoke; Toxic Screen: green wall with bright top edge; Viper's Pit: huge green-yellow dome dense at the rim, clear inside.
function vpxSnakebite(p, r, life) { try {
  p = dfxPP(p); const R = r || 4, TTL = Math.max(1.5, life || 6.5), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  const acidM = dfxMeshMat(null, "norm", 0x3f7a1e, 0.78, false), acid2 = dfxMeshMat(null, "add", 0x9ae63a, 0.4, false);
  b5Mesh(grp, G.sph, acidM, R * 0.96, 0.045, R * 0.9, 0, 0.03, 0);
  b5Mesh(grp, G.sph, acidM, R * 0.42, 0.06, R * 0.38, R * 0.55, 0.025, -R * 0.3, 0, 0, 0.4);
  b5Mesh(grp, G.sph, acidM, R * 0.36, 0.055, R * 0.34, -R * 0.5, 0.025, R * 0.24, 0, 0, -0.5);
  // launcher canister lying at the rim
  const can = b5Mesh(grp, dfxGeom("b5cyl", function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 12); }), dfxMeshMat(null, "norm", 0x2c3a2a, 0.96, false), 0.15, 0.46, 0.15, R * 0.72, 0.18, R * 0.42, 0.25, 0.4, Math.PI / 2);
  b5Mesh(grp, G.sph, dfxMeshMat(null, "add", 0x9cff4a, 0.8, false), 0.075, 0.11, 0.075, R * 0.72, 0.2, R * 0.42, 0, 0, 0);
  const bubbles = [];
  for (let i = 0; i < 10; i++) { const a = i * 2.3999, rr = R * 0.75 * Math.sqrt(dfxRnd(i + 3)), s = 0.09 + dfxRnd(i + 7) * 0.14; const b = b5Mesh(grp, G.sph, i % 3 === 0 ? acid2 : acidM, s, s * 0.85, s, Math.cos(a) * rr, 0.08, Math.sin(a) * rr); b.userData = { r: rr, a: a, s: s, ph: dfxRnd(i + 11) * 6.3 }; bubbles.push(b); }
  scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + 0.5, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 24, false), gl = dfxLayer(fx, "magic5", "add", "ground", 20, false), garc = dfxLayer(fx, "arc2", "add", "ground", 14, false);
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 44, true), gw = dfxLayer(fx, "magic5", "add", "bill", 28, true), sp = dfxLayer(fx, "spark1", "add", "bill", 30, true);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.55, R * 0.98, 0.2, 0.46, 0.12, 0.86, 0.1, 0.72, 0, 0.8);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, R * 0.35, R * 0.8, 0.42, 0.85, 0.2, 0.35, 0.1, 0.5, 0, 0);
  dfxGroundAdd(garc, p.x, gy + 0.058, p.z, T0 + 0.05, 0.7, R * 0.25, R * 1.15, 0.72, 1.0, 0.3, 0.65, 0.08, 0.6, 0, 0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3 + 0.2, rr = R * (0.35 + 0.55 * dfxRnd(i + 5)), h = 0.5 + dfxRnd(i) * 1.6; dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.2, p.z + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.55 + dfxRnd(i + 3) * 0.5, Math.sin(a) * 0.15, T0 + 0.05 + i * 0.03, 0.9 + h * 0.25, 0.35, 1.0, 0.28, 0.55, 0.2, 0.62, dfxRnd(i * 5) * 6.3, 0.9, 0, 0.12, 0.55, 0.35, 1, 1); }
  fx._ne = 0; fx._nb = 0; fx.tick = function (dt, age) {
    const s = dfxU.value, die = Math.max(0, Math.min(1, (TTL - age) / 0.5));
    for (let i = 0; i < bubbles.length; i++) { const b = bubbles[i], u = b.userData, ph = (age * 0.55 + u.ph * 0.12) % 1; b.position.set(Math.cos(u.a + ph * 0.5) * u.r, 0.07 + ph * 0.32 * die, Math.sin(u.a + ph * 0.5) * u.r); const sc = u.s * (0.55 + 0.7 * Math.sin(ph * Math.PI)); b.scale.set(sc, sc * 0.85, sc); b.visible = ph < 0.92 && die > 0.05; }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.08; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 7 + i * 3.1) * 6.3, rr = R * (0.15 + dfxRnd(age * 9 + i * 5) * 0.7); dfxCardEmit(gw, p.x + Math.cos(a) * rr, gy + 0.12 + dfxRnd(age * 11 + i) * 0.2, p.z + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.45, Math.sin(a) * 0.15, s, 0.6, 0.35, 0.85, 0.62, 1.0, 0.28, 0.3 * die, 0, 1.4, 0, 0.15, 0.5, 0.3, 1, 1); } }
    fx._nb -= dt; if (fx._nb <= 0) { fx._nb = 0.11; const a = dfxRnd(age * 19) * 6.3, rr = R * (0.1 + dfxRnd(age * 21) * 0.7); dfxCardEmit(sp, p.x + Math.cos(a) * rr, gy + 0.14, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 1.3 + dfxRnd(age * 23) * 1.1, Math.sin(a) * 0.25, s, 0.45, 0.11, 0.04, 0.72, 1.0, 0.32, 0.75 * die, 0, 4.0, 7, 0.05, 0.45, 0.45, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

function vpxPoisonCloud(p, r, life) { try {
  p = dfxPP(p); const R = r || 4, TTL = Math.max(1.5, life || 14), gy = dfxGY(p.x, p.z, p.y), cy = gy + R * 0.52;
  const h = b5DenseSmoke(p.x, cy, p.z, R, TTL, B5PAL.green);
  if (h) { const fx = h.fx; const em = b5Mesh(null, ifxGeos().sph, dfxMeshMat(null, "add", 0x7ae83c, 0.9, false), 0.16, 0.22, 0.16, p.x, gy + 0.35, p.z); scene.add(em); fx.objs.push(em);
    const em2 = b5Sprite("magic5", 0xb4ff5a, 0.6, 1.5); em2.position.set(p.x, gy + 0.45, p.z); scene.add(em2); fx.objs.push(em2);
    const fx0 = fx.tick; fx.tick = function (dt, age) { if (fx0) fx0(dt, age); em.scale.setScalar(0.9 + 0.12 * Math.sin(age * 4)); em2.material.opacity = 0.5 * Math.max(0, Math.min(1, (TTL - age) / 0.5)); }; }
  return h;
} catch (e) { dfxErr(e); return null; } }

function vpxToxicScreen(p, yaw, len, life) { try {
  p = dfxPP(p); const L = len || 24, TTL = Math.max(1.5, life || 16), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, H = 4.7, TH = 0.8, Y = yaw || 0;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = Y;
  const boxG = new THREE.BoxGeometry(L, H, TH); const wall = b5Mesh(root, boxG, dfxMeshMat("vapor3", "norm", 0x2d7a2a, 0.95, false), 1, 1, 1, 0, H / 2, 0); wall.renderOrder = 4;
  const inner = b5Mesh(root, boxG, dfxMeshMat(null, "norm", 0x0e3312, 0.9, false), 0.995, 0.96, 0.62, 0, H / 2, 0); inner.renderOrder = 3;
  const edge = b5Mesh(root, boxG, dfxMeshMat(null, "add", 0x86d636, 0.5, false), 0.998, 0.016, 0.12, 0, H + 0.01, 0); edge.renderOrder = 7;
  const edge2 = b5Mesh(root, new THREE.BoxGeometry(L, 0.12, 0.06), dfxMeshMat(null, "add", 0x7ac82e, 0.46, false), 1, 1, 1, 0, H - 0.2, TH * 0.52); edge2.renderOrder = 7;
  scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + H / 2, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { boxG.dispose(); edge2.geometry.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 84, false), gw = dfxLayer(fx, "magic5", "add", "bill", 26, false), top = dfxLayer(fx, "smoke", "norm", "bill", 40, false), grd = dfxLayer(fx, "vapor3", "norm", "ground", 22, false), glr = dfxLayer(fx, "light1", "add", "ground", 14, false);
  const cY = Math.cos(Y), sY = Math.sin(Y);
  for (let i = 0; i < 36; i++) { const u = (i / 35 - 0.5) * L, zoff = (i % 2 ? 1 : -1) * (TH * 0.55), h = 0.5 + dfxRnd(i * 2.3) * 3.7, sgn = i % 2 ? 1 : -1;
    const lx = u, lz = zoff; const wx = p.x + lx * cY + lz * sY, wz = p.z - lx * sY + lz * cY;
    dfxCard(sm, wx, gy + h, wz, Math.sin(Y) * 0.12 + sgn * -cY * 0.18, 0.18, Math.cos(Y) * 0.12 + sgn * sY * 0.18, T0 + 0.04 + i * 0.006, TTL * 0.95, 1.1, 2.2, 0.22, 0.46, 0.16, 0.9, dfxRnd(i * 5) * 6.3, 0.4, 0, 0.12, 0.9, 0.18, 1, 1, 0, 0); }
  for (let i = 0; i < 20; i++) { const u = (i / 19 - 0.5) * L, wx = p.x + u * cY, wz = p.z - u * sY; dfxCard(top, wx, gy + H + 0.1, wz, 0, 0.35, 0, T0 + 0.05 + i * 0.01, TTL * 0.94, 1.3, 2.0, 0.34, 0.62, 0.2, 0.45, dfxRnd(i * 7) * 6.3, 0.4, 0, 0.12, 0.85, 0.2, 1, 1, 9, dfxRnd(i * 3) * 5); }
  for (let i = 0; i < 12; i++) { const u = (i / 11 - 0.5) * L, wx = p.x + u * cY, wz = p.z - u * sY;
    dfxCard(gw, wx, gy + H + 0.1, wz, 0, 0.1, 0, T0 + 0.05 + i * 0.01, TTL * 0.9, 0.7, 1.2, 0.72, 1.0, 0.3, 0.42, 0, 0.2, 0, 0.15, 0.8, 0.2, 1, 0.5);
    dfxGroundAdd(grd, wx, gy + 0.045, wz, T0, TTL, 0.8, 1.8, 0.2, 0.42, 0.14, 0.62, 0.12, 0.6, 0, 0);
    dfxGroundAdd(glr, wx, gy + 0.052, wz, T0, TTL, 0.5, 1.1, 0.45, 0.85, 0.22, 0.22, 0.12, 0.6, 0, 0); }
  // emitter canisters along the ground line
  const capG = dfxGeom("b5cyl", function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 10); });
  for (let i = 0; i < 6; i++) { const u = (i / 5 - 0.5) * L * 0.76; b5Mesh(root, capG, dfxMeshMat(null, "norm", 0x263829, 0.95, false), 0.12, 0.34, 0.12, u, 0.17, 0); b5Mesh(root, ifxGeos().sph, dfxMeshMat(null, "add", 0xb4ff4a, 0.85, false), 0.07, 0.1, 0.07, u, 0.38, 0); }
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.45), g = 1 - Math.pow(1 - grow, 3), die = Math.min(1, (TTL - age) / 0.5); root.scale.y = Math.max(0.02, g * (0.25 + 0.75 * die)); fx.cx = p.x; fx.cy = gy + H / 2; fx.cz = p.z; };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

function vpxPit(p, r, life) { try {
  p = dfxPP(p); const R = r || 9, TTL = Math.max(3, life || 22), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + R * 0.55, p.z);
  const domeG = new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const dome = b5Mesh(null, domeG, dfxMeshMat("vapor3", "norm", 0x2d6b22, 0.5, false), 1, 0.9, 1, p.x, gy, p.z); dome.renderOrder = 4; scene.add(dome); fx.objs.push(dome);
  fx.doneFns = [function () { try { domeG.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 84, false), v1 = dfxLayer(fx, "vapor2", "norm", "bill", 76, false), v2 = dfxLayer(fx, "vapor3", "norm", "bill", 60, false);
  const gw = dfxLayer(fx, "magic5", "add", "bill", 26, false), grd = dfxLayer(fx, "vapor3", "norm", "ground", 10, false), glr = dfxLayer(fx, "light1", "add", "ground", 8, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false);
  // dense outer dome shell only: cards on the hemisphere rim, lower/mid dome especially dense, upper cap sparse -> clear inside
  const N = 190;
  for (let i = 0; i < N; i++) {
    const a = i * 2.399963, u = (i + 0.5) / N, el = Math.asin(Math.sqrt(u)) * 0.94, rr = Math.cos(el) * R, yy = Math.sin(el) * R * 0.9;
    const rad = R * (0.9 + 0.1 * dfxRnd(i * 1.7 + 3));
    const x = p.x + Math.cos(a) * Math.cos(el) * rad, y = gy + Math.max(0.35, Math.sin(el) * rad * 0.92), z = p.z + Math.sin(a) * Math.cos(el) * rad;
    const L = i % 3 === 0 ? sm : (i % 3 === 1 ? v1 : v2), edge = el < 0.42 ? 1 : 0.82;
    const s0 = R * (0.32 + 0.14 * dfxRnd(i + 9)) * edge, s1 = R * (0.56 + 0.16 * dfxRnd(i * 2.3)) * edge, sh = 0.78 + 0.28 * dfxRnd(i * 3.3 + 2);
    dfxCard(L, x, y, z, Math.cos(a) * 0.08, 0.05, Math.sin(a) * 0.08, T0 + i * 0.002, TTL * 0.96, s0, s1, 0.26 * sh, 0.52 * sh, 0.15 * sh, 0.96, dfxRnd(i * 7) * 6.3, 0.25, 0, 0.015, 0.92, 0.16, 1, 1, i % 3 === 0 ? 9 : 0, i % 3 === 0 ? dfxRnd(i * 13) * 5 : 0);
  }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.3, rr = R * (0.75 + 0.22 * dfxRnd(i + 4)); dfxCard(gw, p.x + Math.cos(a) * rr, gy + 1.0 + dfxRnd(i + 2) * 2.4, p.z + Math.sin(a) * rr, 0, 0.1, 0, T0 + 0.08 + i * 0.012, TTL * 0.9, R * 0.22, R * 0.42, 0.7, 0.95, 0.28, 0.18, 0, 0.25, 0, 0.18, 0.84, 0.2, 1, 1); }
  dfxGroundAdd(grd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.75, R * 1.04, 0.22, 0.46, 0.14, 0.55, 0.12, 0.55, 0, 0);
  dfxGroundAdd(glr, p.x, gy + 0.052, p.z, T0, TTL, R * 0.85, R * 1.02, 0.7, 0.95, 0.28, 0.36, 0.12, 0.5, 0, 0);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3; dfxCard(st, p.x + Math.cos(a) * R * 0.8, gy + 1.2 + dfxRnd(i + 3) * 2.2, p.z + Math.sin(a) * R * 0.8, 0, 0.1, 0, T0 + 0.1 + i * 0.04, TTL * 0.86, 0.6, 1.5, 0.85, 1.0, 0.32, 0.16, a, 0.4, 0, 0.2, 0.82, 0.3, 1, 1); }
  const glow = dfxSprite("magic5", 0xb8ff4a, 0.22, R * 1.25); glow.position.set(p.x, gy + 1.6, p.z); scene.add(glow); fx.objs.push(glow);
  fx.tick = function (dt, age) { const g = Math.min(1, age / 1.6), d = Math.max(0, Math.min(1, (TTL - age) / 1.2)); glow.scale.setScalar(R * 1.25 * (0.4 + 0.6 * g)); glow.material.opacity = 0.2 * d * g; };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

function a18AcidPool(x, y, z, r, life) { return vpxSnakebite({ x: x, y: y, z: z }, r, life); }
function a18VipZone() { return null; }
function a18ToxWall(o, yaw0, len) { return vpxToxicScreen({ x: o.x, y: o.y || 0, z: o.z }, yaw0, len, 18); }
function a18ToxEnd(h) { dfxEnd(h); }
var b5OldA18Smoke = typeof a18Smoke === "function" ? a18Smoke : null;
var b5OldA18SmokeEnd = typeof a18SmokeEnd === "function" ? a18SmokeEnd : null;
var b5OldA18Petals = typeof a18Petals === "function" ? a18Petals : null;
function a18Smoke(p, dur, r, c1, c2, quiet) {
  const m = b5OldA18Smoke ? b5OldA18Smoke.apply(this, arguments) : null;
  try {
    if (m && (c1 === 0x2fa85a || c1 === 0x2a5a1a)) {
      m.visible = false; const mp = m.position, RR = r || 4;
      if (c1 === 0x2fa85a) m.userData.b5fx = b5DenseSmoke(mp.x, mp.y, mp.z, RR * 0.9, Math.min(3600, dur || 14), B5PAL.green);
      else m.userData.b5fx = vpxPit({ x: mp.x, y: mp.y - 1.7, z: mp.z }, RR, Math.min(3600, dur || 22));
    }
  } catch (e) { dfxErr(e); }
  return m;
}
function a18Petals(m) { try { if (m && m.userData && m.userData.b5fx) return m; } catch (e) {} return b5OldA18Petals ? b5OldA18Petals.apply(this, arguments) : m; }
function a18SmokeEnd(m) { let fx = null; try { if (m && m.userData) fx = m.userData.b5fx; } catch (e) {} const r = b5OldA18SmokeEnd ? b5OldA18SmokeEnd.apply(this, arguments) : null; if (fx) dfxEnd(fx); return r; }
