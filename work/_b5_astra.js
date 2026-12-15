// ---------- ASTRA (shared dfx runtime, real CC0 textures) ----------
var b5AsH = [];
function b5AsAdd(h) { if (h) b5AsH.push(h); return h; }
function asxEnd(h) { dfxEnd(h); }
function asxReset() { while (b5AsH.length) { try { dfxEnd(b5AsH.pop()); } catch (e) {} } }

function asxStar(p) { try {
  p = dfxPP(p); const T0 = dfxU.value, fx = dfxNew(1e9, p.x, p.y, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, p.y, p.z);
  const core = b5Mesh(root, G.oct === undefined ? (G.oct = new THREE.OctahedronGeometry(1)) : G.oct, dfxMeshMat(null, "add", 0xc8b0ff, 0.95, false), 0.22, 0.32, 0.22, 0, 0, 0);
  b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0x8a5ff0, 0.35, false), 0.42, 0.42, 0.42, 0, 0, 0);
  const band = b5Mesh(root, new THREE.TorusGeometry(1, 0.05, 8, 40), dfxMeshMat(null, "add", 0xffd24a, 0.7, false), 0.62, 0.62, 0.62, 0, 0, 0, Math.PI / 2.4, 0, 0);
  root.children[root.children.length - 2].userData = {};
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const gl = dfxLayer(fx, "magic5", "add", "bill", 10, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), gr = dfxLayer(fx, "magic5", "add", "ground", 4, false);
  for (let i = 0; i < 3; i++) dfxCard(st, p.x + (i - 1) * 0.3, p.y + 0.15 + i * 0.1, p.z + (i % 2 ? 0.2 : -0.2), 0, 0.06, 0, T0 + i * 0.05, 1.4, 0.35, 0.55, 1.0, 0.88, 0.5, 0.8, i, 0.6, 0, 0.15, 0.7, 0.2, 1, 1);
  dfxCard(gl, p.x, p.y, p.z, 0, 0, 0, T0, 1.2, 0.9, 1.5, 0.5, 0.32, 0.9, 0.28, 0, 0.3, 0, 0.15, 0.7, 0.2, 1, 1);
  dfxGroundAdd(gr, p.x, p.y + 0.05, p.z, T0, 1.4, 0.5, 1.4, 0.45, 0.28, 0.8, 0.35, 0.12, 0.5, 0, 0);
  fx.tick = function (dt, age) { core.rotation.y += dt * 1.6; core.rotation.x += dt * 0.5; core.position.y = Math.sin(age * 1.8) * 0.08; band.rotation.z += dt * 2.2; };
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Gravity Well: purple star pulling inward, rotating rings + converging spiral cards.
function asxGravityWell(p, r, opts) { try {
  p = dfxPP(p); const R = r || 3.5, O = opts || {}, delay = O.delay != null ? O.delay : 0.75, L1 = O.life != null ? O.life : 2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = delay + L1 + 0.5, G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  const star = b5Mesh(root, G.oct, dfxMeshMat(null, "add", 0xe8dcff, 0.95, false), 0.28, 0.42, 0.28, 0, 0.9, 0);
  const glow = dfxSprite("star3", 0xffd24a, 0.95, 1.7); glow.position.set(0, 0.95, 0); root.add(glow);
  const r1 = b5Mesh(root, new THREE.TorusGeometry(1, 0.035, 8, 48), dfxMeshMat(null, "add", 0xb088f8, 0.75, false), R * 0.62, R * 0.62, R * 0.62, 0, 0.35, 0, Math.PI / 2 + 0.25, 0, 0);
  const r2 = b5Mesh(root, new THREE.TorusGeometry(1, 0.028, 8, 48), dfxMeshMat(null, "add", 0xffd870, 0.65, false), R * 0.34, R * 0.34, R * 0.34, 0, 0.75, 0, Math.PI / 2 - 0.3, 0, 0);
  scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + 0.8, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { r1.geometry.dispose(); r2.geometry.dispose(); } catch (e) {} }];
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 20, false), gl = dfxLayer(fx, "magic5", "add", "ground", 18, false), sw = dfxLayer(fx, "magic5", "add", "ground", 20, false), gw = dfxLayer(fx, "magic5", "add", "bill", 24, false), st = dfxLayer(fx, "star3", "add", "bill", 14, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0 + 0.15, delay + L1, R * 0.6, R * 1.0, 0.14, 0.07, 0.3, 0.78, 0.14, 0.35, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0 + 0.15, delay + L1, R * 0.4, R * 0.92, 0.44, 0.2, 0.82, 0.55, 0.12, 0.4, 0, 0);
  for (let i = 0; i < 16; i++) { const a = i * 2.3999, rr = R * (0.35 + 0.55 * dfxRnd(i + 3)), b = T0 + delay + 0.05 + i * 0.02; dfxCard(sw, p.x + Math.cos(a) * rr, gy + 0.07, p.z + Math.sin(a) * rr, -Math.cos(a) * rr / (L1 * 0.8), 0, -Math.sin(a) * rr / (L1 * 0.8), b, L1 * 0.8, 0.5, 0.22, 0.64, 0.34, 0.95, 0.6, a, 2.2, 0, 0.1, 0.7, 0.4, 1, 1); }
  for (let i = 0; i < 18; i++) { const a = i * 2.4, rr = R * (0.55 + 0.35 * dfxRnd(i + 5)), h = 0.25 + dfxRnd(i + 7) * 1.5; dfxCard(gw, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.cos(a) * rr * 0.45, 0.15, -Math.sin(a) * rr * 0.45, T0 + delay + i * 0.02, L1 * 0.75, 0.45, 0.85, 0.5, 0.3, 0.86, 0.36, a, 1.8, 0, 0.14, 0.55, 0.35, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = i * 0.785; dfxCard(st, p.x + Math.cos(a) * R * 0.42, gy + 0.9 + dfxRnd(i + 3) * 0.5, p.z + Math.sin(a) * R * 0.42, 0, 0.15, 0, T0 + delay + 0.05 + i * 0.04, L1 * 0.8, 0.3, 0.6, 0.85, 0.9, 1.0, 0.65, a, 0.8, 0, 0.15, 0.7, 0.25, 1, 1); }
  fx.tick = function (dt, age) { const grow = Math.min(1, Math.max(0, age / Math.max(0.1, delay))), act = age < delay ? 0.35 + 0.65 * grow : 1, die = age > delay + L1 ? Math.max(0, 1 - (age - delay - L1) / 0.45) : 1;
    const s = Math.max(0.02, (0.35 + 0.65 * act) * die); root.scale.setScalar(s); root.rotation.y -= dt * 2.2; r1.rotation.z -= dt * 2.8; r2.rotation.z += dt * 3.4; star.rotation.y += dt * 1.9;
    glow.material.opacity = 0.95 * act * die; glow.scale.setScalar(1.7 * (0.8 + 0.18 * Math.sin(age * 9))); };
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Nova Pulse: purple charge swirl then expanding shock ring + tall violet-pink pulse column/star flare.
function asxNovaPulse(p, r, opts) { try {
  p = dfxPP(p); const R = r || 4.5, O = opts || {}, delay = O.delay != null ? O.delay : 1.25, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = delay + 1.35, fx = dfxNew(TTL, p.x, gy + 1.2, p.z);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 20, false), sw = dfxLayer(fx, "magic5", "add", "ground", 24, false), ring = dfxLayer(fx, "magic5", "add", "ground", 16, false), col = dfxLayer(fx, "magic5", "add", "bill", 34, false), sm = dfxLayer(fx, "vapor2", "add", "bill", 26, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), fl = dfxLayer(fx, "flare1", "add", "bill", 6, false), glr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.3, R * 0.72, 0.14, 0.07, 0.3, 0.7, 0.12, 0.5, 0, 0);
  for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = R * 0.52; dfxCard(sw, p.x + Math.cos(a) * rr, gy + 0.06, p.z + Math.sin(a) * rr, -Math.cos(a) * rr * 0.5, 0, -Math.sin(a) * rr * 0.5, T0 + 0.05 + i * 0.03, Math.max(0.4, delay - 0.05), 0.55, 0.3, 0.55, 0.28, 0.9, 0.55, a, 2.6, 0, 0.1, 0.8, 0.4, 1, 1); }
  // detonation ground shock rings
  dfxGroundAdd(ring, p.x, gy + 0.07, p.z, T0 + delay, 0.65, R * 0.25, R * 2.1, 0.8, 0.48, 1.0, 0.75, 0.06, 0.55, 0, 0);
  dfxGroundAdd(sw, p.x, gy + 0.065, p.z, T0 + delay + 0.02, 0.55, R * 0.2, R * 1.4, 0.5, 0.24, 0.85, 0.5, 0.08, 0.5, 0, 0);
  dfxGroundAdd(glr, p.x, gy + 0.075, p.z, T0 + delay, 0.7, R * 0.4, R * 1.5, 0.65, 0.36, 0.95, 0.42, 0.1, 0.5, 0, 0);
  // eruption column cards (tall, vertical) + flare
  for (let i = 0; i < 18; i++) { const a = i * 2.3999, rr = 0.15 + dfxRnd(i + 3) * 0.7, h = 0.4 + dfxRnd(i + 5) * 3.6;
    dfxCard(col, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 1.6 + dfxRnd(i + 7) * 1.2, Math.sin(a) * 0.25, T0 + delay + i * 0.006, 0.55, 0.7, 2.1, 0.62, 0.26, 0.92, 0.78, a, 1.2, 0, 0.06, 0.5, 0.3, 1, 1.35); }
  for (let i = 0; i < 10; i++) { const a = i * 2.4, rr = 0.25 + dfxRnd(i + 9) * 0.9; dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.5 + dfxRnd(i + 2) * 1.7, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 1.8, Math.sin(a) * 0.2, T0 + delay + 0.02 + i * 0.008, 0.65, 0.8, 2.2, 0.55, 0.24, 0.85, 0.45, a, 1.0, 0, 0.08, 0.55, 0.3, 1, 1.3); }
  dfxCard(fl, p.x, gy + 1.4, p.z, 0, 0, 0, T0 + delay, 0.4, 1.2, 4.0, 0.85, 0.42, 1.0, 0.9, 0, 1.6, 0, 0.04, 0.35, 0.4, 1, 1);
  dfxCard(st, p.x, gy + 1.2, p.z, 0, 0, 0, T0 + delay + 0.02, 0.45, 0.7, 2.8, 0.78, 0.66, 1.0, 0.9, 0, 2.0, 0, 0.05, 0.35, 0.4, 1, 1);
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Nebula: dense purple smoke star (shared dense smoke + star sparkles + warm core at the base).
function asxNebulaSmoke(p, dur, r, opts) { try {
  p = dfxPP(p); const R = r || 4.15, TTL = Math.max(1.5, dur || 14), gy = dfxGY(p.x, p.z, p.y), cy = gy + R * 0.52;
  const h = b5DenseSmoke(p.x, cy, p.z, R, TTL, B5PAL.purple);
  if (h) { const fx = h.fx, T0 = dfxU.value;
    const sm = dfxLayer(fx, "magic5", "add", "bill", 26, false), st = dfxLayer(fx, "star3", "add", "bill", 18, false), warm = dfxLayer(fx, "flare1", "add", "bill", 6, false);
    for (let i = 0; i < 10; i++) { const a = i * 2.4, yy = (dfxRnd(i * 1.7 + 3) - 0.5) * R * 0.8, rr = R * (0.55 + 0.2 * dfxRnd(i + 5)); dfxCard(st, p.x + Math.cos(a) * rr, cy + yy, p.z + Math.sin(a) * rr, 0, 0.06, 0, T0 + 0.1 + i * 0.03, TTL * 0.85, 0.45, 1.2, 0.88, 0.82, 1.0, 0.7, a, 0.5, 0, 0.18, 0.8, 0.3, 1, 1); }
    dfxCard(warm, p.x, gy + 1.3, p.z, 0, 0, 0, T0 + 0.1, TTL * 0.5, 1.2, 2.4, 0.9, 0.46, 0.2, 0.32, 0, 0.4, 0, 0.2, 0.8, 0.25, 1, 1); }
  return b5AsAdd(h);
} catch (e) { dfxErr(e); return null; } }
function asxNebula(p, r, life, opts) { return asxNebulaSmoke(p, life, r, opts); }

// Cosmic Divide: long curved starry nebula wall that follows a gentle bow with an irregular wavy top, no straight trim.
function asxCosmicDivide(p, yaw, halfLen, life) { try {
  p = dfxPP(p); const HL = halfLen || 30, L = HL * 2, TTL = Math.max(3, life || 20), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, H = 6.1, Y = yaw || 0, SEG = 52;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = -Y;
  function bowZ(u) { return -Math.sin(u * Math.PI) * 1.5; }
  function topAt(u) { return H * (0.95 + 0.035 * Math.sin(u * Math.PI * 5 + 0.6) + 0.012 * Math.sin(u * Math.PI * 11 + 1.8)); }
  function makeWallG(zoff, hsc) {
    const pos = [], uv = [], ind = [];
    for (let i = 0; i <= SEG; i++) { const u = i / SEG, x = (u - 0.5) * L, z = bowZ(u) + zoff, top = topAt(u) * hsc;
      pos.push(x, 0, z, x, top * 0.5, z, x, top, z); uv.push(u, 0, u, 0.5, u, 1);
      if (i < SEG) { const k = i * 3; ind.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals(); return g;
  }
  const wallG = makeWallG(0, 1);
  const innerG = makeWallG(-0.1, 0.985);
  const inner = b5Mesh(root, innerG, dfxMeshMat(null, "norm", 0x080418, 0.93, false), 1, 1, 1, 0, 0, 0); inner.renderOrder = 3; inner.material.side = THREE.DoubleSide;
  const wall = b5Mesh(root, wallG, dfxMeshMat(null, "norm", 0x1c0c44, 0.78, false), 1, 1, 1, 0, 0, 0); wall.renderOrder = 4; wall.material.side = THREE.DoubleSide;
  const wallTex = b5Mesh(root, wallG, dfxMeshMat("vapor2", "norm", 0x3d2480, 0.86, false), 1.002, 1.006, 1.02, 0, 0, 0.02); wallTex.renderOrder = 5; wallTex.material.side = THREE.DoubleSide;
  const haze = b5Mesh(root, wallG, dfxMeshMat("arc2", "add", 0x8a6aff, 0.1, false), 1.004, 1.01, 1.04, 0, 0, 0.04); haze.renderOrder = 6; haze.material.side = THREE.DoubleSide;
  scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + H / 2, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { wallG.dispose(); innerG.dispose(); } catch (e) {} }];
  const cloud = dfxLayer(fx, "smoke", "norm", "bill", 34, false), neb = dfxLayer(fx, "vapor3", "norm", "bill", 24, false), st = dfxLayer(fx, "star3", "add", "bill", 170, false), sp = dfxLayer(fx, "spark4", "add", "bill", 170, false), gw = dfxLayer(fx, "magic5", "add", "bill", 46, false), grd = dfxLayer(fx, "vapor3", "norm", "ground", 22, false), glr = dfxLayer(fx, "light1", "add", "ground", 14, false);
  const cs = Math.cos(-Y), sn = Math.sin(-Y);
  function W(lx, lz) { return { x: p.x + lx * cs + lz * sn, z: p.z - lx * sn + lz * cs }; }
  function wallPt(u, frac, side) { const lx = (u - 0.5) * L, lz = bowZ(u) + (side || 0) * 0.32; const q = W(lx, lz); q.y = gy + frac * topAt(u); return q; }
  for (let i = 0; i < 34; i++) { const u = dfxRnd(i * 2.3 + 1), f = 0.08 + dfxRnd(i * 3.1 + 5) * 0.84, q = wallPt(u, f, (i % 3 ? 1 : -1) * 0.7);
    dfxCard(cloud, q.x, q.y, q.z, 0, 0.05, 0, T0 + 0.1 + i * 0.01, TTL * 0.93, 1.3, 2.4, 0.22, 0.13, 0.48, 0.58, dfxRnd(i * 7) * 6.3, 0.3, 0, 0.12, 0.86, 0.2, 1, 1, 9, dfxRnd(i * 5) * 4);
    if (i % 2 === 0) { const q2 = wallPt(dfxRnd(i * 4.7 + 3), 0.12 + dfxRnd(i + 8) * 0.76, 0.68); dfxCard(neb, q2.x, q2.y, q2.z, 0, 0.04, 0, T0 + 0.1 + i * 0.012, TTL * 0.92, 1.0, 2.0, 0.36, 0.22, 0.78, 0.5, dfxRnd(i * 9) * 6.3, 0.3, 0, 0.14, 0.85, 0.2, 1, 1); } }
  for (let i = 0; i < 14; i++) { const u = dfxRnd(i * 3.7 + 2), f = 0.2 + dfxRnd(i * 1.7 + 6) * 0.68, q = wallPt(u, f, 0.74);
    dfxCard(gw, q.x, q.y, q.z, 0, 0.04, 0, T0 + 0.1 + i * 0.01, TTL * 0.9, 2.2, 3.4, 0.44, 0.28, 0.86, 0.2, dfxRnd(i * 5) * 6.3, 0.3, 0, 0.16, 0.85, 0.2, 1, 1); }
  for (let i = 0; i < 170; i++) { const u = dfxRnd(i * 2.7 + 1), f = 0.18 + dfxRnd(i * 1.9 + 4) * 0.8, q = wallPt(u, f, (i % 4 === 0 ? -1 : 1) * 0.72);
    if (i % 4 === 0) dfxCard(st, q.x, q.y, q.z, 0, 0.04, 0, T0 + 0.1 + i * 0.004, TTL * 0.94, 0.36 + dfxRnd(i + 7) * 0.5, 0.5 + dfxRnd(i + 7) * 0.62, 0.96, 0.94, 1.0, 0.94 + 0.06 * dfxRnd(i + 9), dfxRnd(i) * 6.3, 0.3, 0, 0.14, 0.86, 0.2, 1, 1);
    else if (i % 4 === 1) dfxCard(sp, q.x, q.y, q.z, 0, 0.03, 0, T0 + 0.1 + i * 0.004, TTL * 0.94, 0.18, 0.34, 0.92, 0.86, 1.0, 0.9, 0, 0.2, 0, 0.14, 0.86, 0.2, 1, 1);
    else if (i % 4 === 2) dfxCard(gw, q.x, q.y, q.z, 0, 0.05, 0, T0 + 0.1 + i * 0.006, TTL * 0.9, 0.7, 1.35, 0.42, 0.24, 0.82, 0.2, dfxRnd(i * 5) * 6.3, 0.3, 0, 0.16, 0.85, 0.2, 1, 1); }
  for (let i = 0; i < 12; i++) { const u = (i / 11), q = wallPt(u, 0, 0); dfxGroundAdd(grd, q.x, gy + 0.045, q.z, T0, TTL, 1.0, 2.0, 0.16, 0.08, 0.34, 0.5, 0.12, 0.55, 0, 0); dfxGroundAdd(glr, q.x, gy + 0.052, q.z, T0, TTL, 0.7, 1.4, 0.55, 0.32, 0.92, 0.22, 0.12, 0.55, 0, 0); }
  // wall ends at the map edge (no tall straight pillars)
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.6), g = 1 - Math.pow(1 - grow, 3), die = Math.min(1, (TTL - age) / 0.6); root.scale.y = Math.max(0.02, g * (0.3 + 0.7 * die)); };
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
