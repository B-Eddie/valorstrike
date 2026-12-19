// ===== BATCH 13 LOOK PASS: shared helpers + Omen =====
// Self-contained dfx look pass. No flat rings: shadow smoke, violet rune energy, cyan eyes.
function b13Ground(x, z, y) { try { const g = groundAt(x, z, 0.3, (y == null ? 3 : y) + 1); if (Number.isFinite(g)) return g; } catch (e) {} try { const g2 = xFy(x, z, y == null ? 3 : y); if (Number.isFinite(g2)) return g2; } catch (e) {} return y || 0; }
function b13RGB(h) { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }
function b13Mat(color, add, op) { return dfxMeshMat(null, add ? "add" : "norm", color, op == null ? 1 : op, false); }
function b13Cone() { return dfxGeom("b13cone", function () { return new THREE.ConeGeometry(0.5, 1, 8); }); }
function b13Mesh(parent, geo, mat, sx, sy, sz, x, y, z, rx, ry, rz) { return b5Mesh(parent, geo, mat, sx, sy, sz, x || 0, y || 0, z || 0, rx || 0, ry || 0, rz || 0); }
function b13Card(layer, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, o) { o = o || {}; dfxCard(layer, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, o.rot || 0, o.rspd == null ? 1.5 : o.rspd, o.grav || 0, o.fi == null ? 0.08 : o.fi, o.fo == null ? 0.5 : o.fo, o.shrink == null ? 0.4 : o.shrink, o.ax || 1, o.ay || 1, o.adv || 0, o.fr || 0); }
function b13E(layer, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, o) { o = o || {}; dfxCardEmit(layer, x, y, z, vx, vy, vz, dfxU.value, life, s0, s1, r, g, b, a, o.rot || 0, o.rspd == null ? 1.5 : o.rspd, o.grav || 0, o.fi == null ? 0.08 : o.fi, o.fo == null ? 0.5 : o.fo, o.shrink == null ? 0.4 : o.shrink, o.ax || 1, o.ay || 1, o.adv || 0, o.fr || 0); }
function b13Spr(fx, parent, tex, color, op, s, x, y, z) { const sp = dfxSprite(tex, color, op, s); sp.position.set(x || 0, y || 0, z || 0); (parent || scene).add(sp); return sp; }

// Omen Shrouded Step: body dissolves into dark violet shadow smoke with rising tendrils; arrival flashes violet and forms a smoke column.
function b13OmenStep(p, arrive) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.25, fx = dfxNew(TTL, p.x, gy + 1.0, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const dark = b13Mat(0x0e0820, false, 0.9), dark2 = b13Mat(0x180c36, false, 0.86), vio = b13Mat(0x7a4cff, true, 0.8), cyan = b13Mat(0x66d8ff, true, 0.88);
  b13Mesh(root, G.sph, dark, 0.34, 0.6, 0.34, 0, 0.92, 0);
  b13Mesh(root, G.cyl, dark2, 0.22, 1.2, 0.22, 0, 0.95, 0);
  const tend = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; const m = b13Mesh(root, b13Cone(), i % 2 ? dark2 : dark, 0.22 + (i % 2) * 0.08, 1.4 + (i % 3) * 0.35, 0.16, Math.cos(a) * 0.42, 0.9, Math.sin(a) * 0.42, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); tend.push({ m, a }); }
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; b13Mesh(root, b13Cone(), i % 2 ? vio : cyan, 0.10, 0.7 + (i % 2) * 0.3, 0.08, Math.cos(a) * 0.55, 1.2 + (i % 3) * 0.2, Math.sin(a) * 0.55, 0.1, 0, a); }
  const flash = b13Spr(fx, root, "magic5", arrive ? 0xb48cff : 0x8a5cff, 0.45, arrive ? 1.3 : 1.0, 0, arrive ? 0.95 : 0.8, 0);
  const glow = b13Spr(fx, root, "light1", 0x9a6cff, 0.3, 1.7, 0, 0.1, 0);
  const baseC = arrive ? 0xb08cff : 0x7a5cff;
  const cards = [["smoke", 30], ["vapor3", 26], ["magic5", 24], ["spark4", 18], ["arc2", 12], ["light1", 8]];
  const L = {}; for (const [t, m] of cards) L[t] = dfxLayer(fx, t, (t === "smoke" || t === "vapor3") ? "norm" : "add", "bill", m, true);
  for (let i = 0; i < 28; i++) { const a = i * 0.4488 + dfxRnd(i * 2.3) * 0.5, rr = 0.22 + dfxRnd(i * 1.7 + 3) * 0.7, h = 0.12 + dfxRnd(i * 3.1 + 5) * 2.1;
    b13Card(i % 2 ? L.smoke : L.vapor3, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.75, 1.5 + dfxRnd(i + 7) * 1.5, Math.sin(a) * 0.75, T0 + i * 0.008, 0.65 + dfxRnd(i + 9) * 0.35, 0.5 + (i % 3) * 0.16, 1.25 + (i % 2) * 0.35, 0.115, 0.065, 0.25, 0.93, { rot: a, rspd: 1.2, fo: 0.65, shrink: 0.3, ax: 1, ay: 1.3 }); }
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.5, rr = 0.3 + dfxRnd(i * 2.1 + 7) * 0.55, h = 0.25 + dfxRnd(i * 3.3 + 2) * 2.0;
    b13Card(L.magic5, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.5, 1.4 + dfxRnd(i + 3), Math.cos(a) * 0.5, T0 + 0.02 + i * 0.012, 0.5 + dfxRnd(i + 6) * 0.3, 0.22 + (i % 2) * 0.1, 0.6 + (i % 3) * 0.15, baseC, 0.3, 0.95, 0.32, { rot: a, rspd: 2.0, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.4 }); }
  for (let i = 0; i < 10; i++) { b13Card(L.spark4, p.x + (dfxRnd(i * 3.7) - 0.5) * 0.7, gy + 0.2 + dfxRnd(i * 4.1) * 1.6, p.z + (dfxRnd(i * 5.3) - 0.5) * 0.7, (dfxRnd(i + 2) - 0.5) * 0.9, 1.8 + dfxRnd(i + 5) * 2.0, (dfxRnd(i + 4) - 0.5) * 0.9, T0 + 0.02 + i * 0.015, 0.5 + dfxRnd(i) * 0.3, 0.18, 0.05, i % 2 ? 0.72 : 0.42, i % 2 ? 0.85 : 0.5, 1.0, 0.9, { rspd: 3.6, grav: 1.2, fo: 0.5, shrink: 0.4, ax: 1, ay: 1 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.55), die = Math.max(0, Math.min(1, (TTL - age) / 0.45)), grow = 0.5 + 0.5 * (1 - Math.pow(1 - k, 3));
    root.rotation.y += dt * (arrive ? -2.2 : 2.6); root.scale.set(1.0 + 0.45 * grow, 0.95 + 0.65 * grow, 1.0 + 0.45 * grow);
    for (const t of tend) { t.m.rotation.z = Math.sin(age * 5 + t.a) * 0.22; t.m.scale.y = (1.2 + 0.4 * k) * die; }
    flash.material.opacity = 0.42 * Math.max(0, 1 - age / 0.28) * die; flash.scale.setScalar((arrive ? 1.8 : 1.3) + age * 1.8); glow.material.opacity = 0.28 * Math.max(0, 1 - age / 0.6) * die;
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.05; for (let i = 0; i < 3; i++) { const a = dfxRnd(age * 17 + i * 4) * 6.3, rr = 0.35 + dfxRnd(age * 11 + i) * 0.65;
      b13E(i < 2 ? L.vapor3 : L.smoke, p.x + Math.cos(a) * rr, gy + 0.3 + dfxRnd(age * 13 + i) * 1.8, p.z + Math.sin(a) * rr, Math.cos(a) * 0.3, 1.2 + dfxRnd(age * 19 + i), Math.sin(a) * 0.3, 0.58, 0.7, 1.65, 0.115, 0.065, 0.25, 0.86 * die, { rot: a, rspd: 1.1, fo: 0.6, shrink: 0.3 });
      if (i === 0) b13E(L.magic5, p.x + Math.cos(a) * rr * 0.7, gy + 0.7 + dfxRnd(age * 23) * 1.4, p.z + Math.sin(a) * rr * 0.7, -Math.sin(a) * 0.4, 1.5, Math.cos(a) * 0.4, 0.4, 0.22, 0.5, baseC, 0.3, 0.95, 0.26 * die, { rot: a, rspd: 2.0, fo: 0.5, shrink: 0.3 }); } }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Omen Paranoia: bright violet-white shadow orb with dark smoke wake and cyan-white core, flies through walls.
function b13OmenParanoia(o, d, t) { try {
  o = dfxPP(o); const dx = d && d.x || 0, dy = d && d.y || 0, dz = d && d.z || 0, L0 = Math.hypot(dx, dy, dz) || 1, ux = dx / L0, uy = dy / L0, uz = dz / L0;
  const age0 = Number.isFinite(t) && t > 0 ? t : 0, SPEED = 20, RANGE = 25, TTL = Math.max(0.1, 1.48 - age0), T0 = dfxU.value, G = ifxGeos();
  const root = new THREE.Group(), yaw0 = Math.atan2(ux, uz); root.position.set(o.x + ux * SPEED * age0, o.y + uy * SPEED * age0, o.z + uz * SPEED * age0); root.rotation.y = yaw0; root.scale.setScalar(1.35); scene.add(root);
  const dark = b13Mesh(root, G.sph, b13Mat(0x0c0618, false, 0.96), 0.40, 0.36, 0.86, 0, 0, 0);
  const mid = b13Mesh(root, G.sph, b13Mat(0x2a1468, true, 0.75), 0.31, 0.28, 0.62, 0, 0.01, 0.05);
  const core = b13Mesh(root, G.sph, b13Mat(0xb48cff, true, 0.95), 0.19, 0.17, 0.30, 0, 0.02, 0.26);
  const eye = b13Mesh(root, G.sph, b13Mat(0xe8f8ff, true, 1), 0.11, 0.10, 0.16, 0, 0.02, 0.55);
  const swirl = new THREE.Group(); root.add(swirl); const arcG = dfxGeom("b13pArc", function () { return new THREE.TorusGeometry(1, 0.075, 5, 20, Math.PI * 1.3); });
  for (let i = 0; i < 4; i++) { const a = b13Mesh(swirl, arcG, b13Mat(i % 2 ? 0xc8a4ff : (i === 2 ? 0x66d8ff : 0x6a3cff), true, 0.8), 0.42 - i * 0.05, 0.42 - i * 0.04, 1.0, 0, 0, (i - 1.5) * 0.14, 0.6 * i, i * 1.9, i * 1.25); a.renderOrder = 5; }
  const sp = b13Spr(null, root, "magic5", 0xb088ff, 0.7, 3.0, 0, 0, 0.1);
  const sp2 = b13Spr(null, root, "star3", 0xe8dcff, 0.6, 1.7, 0, 0, 0.35);
  const fx = dfxNew(TTL, root.position.x, root.position.y, root.position.z); fx.objs.push(root); fx.centerObj = root;
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 44, true), vp = dfxLayer(fx, "vapor3", "norm", "bill", 40, true), gl = dfxLayer(fx, "magic5", "add", "bill", 36, true), sk = dfxLayer(fx, "spark4", "add", "bill", 20, true), arc = dfxLayer(fx, "arc2", "add", "bill", 18, true), st = dfxLayer(fx, "star3", "add", "bill", 12, true);
  for (let i = 0; i < 18; i++) { const back = (i / 18) * 7.5 + 0.3, j = 0.12 + (i % 3) * 0.08;
    b13Card(i % 2 ? sm : vp, root.position.x - ux * back + (dfxRnd(i * 1.7) - 0.5) * j * 3, root.position.y - uy * back + (dfxRnd(i + 3) - 0.5) * j * 3, root.position.z - uz * back + (dfxRnd(i + 5) - 0.5) * j * 3, -ux * 0.4, 0.2, -uz * 0.4, T0 - Math.min(age0, 0.28) + i * 0.008, 0.55 + (i % 4) * 0.1, 0.5 + (i % 3) * 0.2, 1.35 + (i % 2) * 0.4, 0.07, 0.04, 0.16, 0.8, { rspd: 1.2, fo: 0.55, shrink: 0.35, ax: 1, ay: 1.2 });
    if (i % 2 === 0) b13Card(gl, root.position.x - ux * back, root.position.y - uy * back, root.position.z - uz * back, -ux * 0.3, 0.25, -uz * 0.3, T0 + i * 0.009, 0.45, 0.5, 1.15, 0.55, 0.32, 0.95, 0.55, { rspd: 2.0, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.2 });
    if (i % 3 === 0) b13Card(arc, root.position.x - ux * back * 0.8, root.position.y - uy * back * 0.8, root.position.z - uz * back * 0.8, -ux * 0.2, 0.2, -uz * 0.2, T0 + i * 0.012, 0.38, 0.45, 0.95, 0.62, 0.42, 1.0, 0.72, { rot: i * 1.3, rspd: 3.2, fo: 0.45, shrink: 0.3, ax: 1, ay: 1.4 }); }
  fx._ne = 0; fx._ny = 0;
  fx.tick = function (dt, age) { const a = age + age0, dist = Math.min(RANGE, a * SPEED), vis = dist >= RANGE ? Math.max(0, 1 - (a - RANGE / SPEED) / 0.2) : (dist > 0.2 ? 1 : dist / 0.2);
    root.position.set(o.x + ux * dist, o.y + uy * dist, o.z + uz * dist); fx.cx = root.position.x; fx.cy = root.position.y; fx.cz = root.position.z; root.visible = vis > 0.02;
    root.scale.setScalar(1.35 + 0.08 * Math.sin(age * 17)); swirl.rotation.z += dt * 7.0; swirl.rotation.x += dt * 2.0; sp.material.opacity = 0.62 * vis; sp.scale.setScalar(2.8 + 0.4 * Math.sin(age * 12)); sp2.material.opacity = 0.55 * vis; eye.material.opacity = 0.9 * vis;
    fx._ne -= dt; if (fx._ne <= 0 && vis > 0.05) { fx._ne = 0.035; const s = 1;
      for (let k = 0; k < 2; k++) { const ox = (dfxRnd(age * 7 + k * 3.1) - 0.5) * 0.45, oz = (dfxRnd(age * 9 + k * 4.3) - 0.5) * 0.45;
        b13E(k ? vp : sm, root.position.x - ux * 0.6 + ox, root.position.y - uy * 0.6 + (dfxRnd(age * 11 + k) - 0.5) * 0.45, root.position.z - uz * 0.6 + oz, -ux * 0.7, 0.25, -uz * 0.7, 0.5, 0.55, 1.4, 0.07, 0.04, 0.16, 0.75 * vis, { rspd: 1.1, fo: 0.55, shrink: 0.35, ax: 1, ay: 1.2 });
        b13E(gl, root.position.x + ox * 0.5 - ux * 0.35, root.position.y + (dfxRnd(age * 13 + k) - 0.5) * 0.35, root.position.z + oz * 0.5 - uz * 0.35, -ux * 0.3 + (dfxRnd(age * 15 + k) - 0.5) * 0.5, 0.25, -uz * 0.3 + (dfxRnd(age * 17 + k) - 0.5) * 0.5, 0.4, 0.42, 1.0, 0.55, 0.32, 0.95, 0.55 * vis, { rspd: 2.2, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.2 }); }
      if (Math.sin(age * 19) > 0) b13E(sk, root.position.x, root.position.y, root.position.z, -ux * 0.6 + (dfxRnd(age * 21) - 0.5) * 1.2, 0.4, -uz * 0.6 + (dfxRnd(age * 23) - 0.5) * 1.2, 0.36, 0.16, 0.05, 0.68, 0.5, 1.0, 0.9 * vis, { rspd: 3.6, grav: 1, fo: 0.5, shrink: 0.4 });
      if (Math.sin(age * 13 + 1) > 0.4) b13E(arc, root.position.x, root.position.y, root.position.z, -ux * 0.25 + (dfxRnd(age * 27) - 0.5) * 0.8, 0.3, -uz * 0.25 + (dfxRnd(age * 29) - 0.5) * 0.8, 0.34, 0.42, 0.9, 0.64, 0.44, 1.0, 0.65 * vis, { rot: age * 4, rspd: 3.2, fo: 0.45, shrink: 0.3, ax: 1, ay: 1.4 });
      if (Math.sin(age * 17 + 2) > 0.6) b13E(st, root.position.x, root.position.y, root.position.z, -ux * 0.2, 0.2, -uz * 0.2, 0.3, 0.5, 1.3, 0.9, 0.82, 1.0, 0.55 * vis, { rot: age * 2, rspd: 2.2, fo: 0.45, shrink: 0.3 }); }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Omen Dark Cover: dark violet void sphere with swirling night smoke and a faint violet rim.
function b13OmenCover(p, r, seconds) { try {
  p = dfxPP(p); const R = r || 4.1, ttl = Math.max(0.9, seconds || 15), T0 = dfxU.value, gy = b13Ground(p.x, p.z, p.y), cy = gy + R * 0.86, fx = dfxNew(ttl, p.x, cy, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, cy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const core = b13Mesh(root, G.sph, b13Mat(0x05030c, false, 0.99), R * 0.72, R * 0.69, R * 0.72, 0, 0, 0); core.renderOrder = 2;
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 96, true), v1 = dfxLayer(fx, "vapor2", "norm", "bill", 70, true), v2 = dfxLayer(fx, "vapor3", "norm", "bill", 48, true), gw = dfxLayer(fx, "magic5", "add", "bill", 24, true), st = dfxLayer(fx, "star3", "add", "bill", 8, true);
  for (let i = 0; i < 34; i++) { const a = dfxRnd(i * 2.31 + 1) * 6.283, rad = R * (0.58 + 0.28 * dfxRnd(i * 1.77 + 4)), yy = (dfxRnd(i * 3.13 + 6) - 0.5) * R * 1.15; b13Card(i % 2 ? sm : v1, p.x + Math.cos(a) * rad, cy + yy, p.z + Math.sin(a) * rad, Math.cos(a) * 0.05, 0.03, Math.sin(a) * 0.05, T0 + 0.02 + i * 0.004, ttl * 0.95, R * (0.5 + 0.16 * dfxRnd(i + 3)), R * (0.74 + 0.2 * dfxRnd(i * 1.9)), 0.34, 0.18, 0.74, 0.9, { rot: dfxRnd(i * 5.7) * 6.3, rspd: (dfxRnd(i * 7.3) - 0.5) * 0.05, fo: 0.92, shrink: 0.14, ax: 1, ay: 1 }); }
  const N = 62;
  for (let i = 0; i < N; i++) { const y = 1 - (2 * (i + 0.5)) / N, a = i * 2.399963, rr = Math.sqrt(Math.max(0.01, 1 - y * y)), rad = R * (0.56 + 0.34 * dfxRnd(i * 1.7 + 3)), dx = Math.cos(a) * rr, dz = Math.sin(a) * rr, dy = y * 0.84, sh = 0.76 + 0.3 * dfxRnd(i * 3.3 + 2);
    const L = i % 2 === 0 ? sm : v1;
    b13Card(L, p.x + dx * rad, cy + dy * rad, p.z + dz * rad, dx * 0.12, 0.05 + 0.06 * dfxRnd(i + 5), dz * 0.12, T0 + i * 0.004, ttl * 0.965, R * (0.54 + 0.1 * dfxRnd(i + 9)), R * (0.72 + 0.24 * dfxRnd(i * 2.3)), 0.14 * sh, 0.075 * sh, 0.3 * sh, 0.94, { rot: dfxRnd(i * 7) * 6.3, rspd: (dfxRnd(i * 11) - 0.5) * 0.08, fo: 0.92, shrink: 0.12, ax: 1, ay: 1, adv: i % 2 === 0 ? 9 : 0, fr: i % 2 === 0 ? dfxRnd(i * 13) * 5 : 0 });
    if (i < 11) b13Card(gw, p.x + dx * rad * 0.93, cy + dy * rad + 0.1, p.z + dz * rad * 0.93, dx * 0.06, 0.06, dz * 0.06, T0 + 0.03 + i * 0.008, Math.min(ttl * 0.9, 5.5), R * 0.32, R * 0.62, 0.6, 0.34, 0.98, 0.36, { rot: dfxRnd(i * 5) * 6.3, rspd: 0.25, fo: 0.9, shrink: 0.18, adx: 0 }); }
  for (let i = 0; i < 30; i++) { const a = i * 0.2094 + 0.4, yy = -0.55 + dfxRnd(i * 2.1 + 4) * 1.0, rr = R * (0.98 + 0.06 * dfxRnd(i + 3)); b13Card(i % 2 ? sm : v1, p.x + Math.cos(a) * rr, cy + yy * R, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.5, 0.5, Math.cos(a) * 0.5, T0 + 0.02, Math.min(ttl * 0.85, 6), R * 0.42, R * 0.74, 0.5, 0.28, 0.9, 0.82, { rot: a, rspd: 0.6, fo: 0.85, shrink: 0.2, adx: 0 }); }
  for (let i = 0; i < 14; i++) { const a = i * 0.4488, yy = 0.2 + (i % 3) * 0.2; b13Card(gw, p.x + Math.cos(a) * R * 0.86, cy + yy * R - R * 0.2, p.z + Math.sin(a) * R * 0.86, Math.cos(a + 1.57) * 0.45, 0.25, Math.sin(a + 1.57) * 0.45, T0 + 0.05 + i * 0.02, Math.min(3.5, ttl * 0.6), R * 0.26, R * 0.5, 0.56, 0.3, 0.96, 0.48, { rot: a, rspd: 1.2, fo: 0.7, shrink: 0.2 }); }
  for (let i = 0; i < 16; i++) { const a = i * 0.3927 + 0.2, gy2 = gy + 0.15 + dfxRnd(i * 3.7) * 0.6; b13Card(i % 2 ? sm : v1, p.x + Math.cos(a) * R * 0.35, gy2, p.z + Math.sin(a) * R * 0.35, Math.cos(a) * 1.8, 0.8 + dfxRnd(i + 4), Math.sin(a) * 1.8, T0 + i * 0.012, 0.7 + dfxRnd(i + 3) * 0.3, R * 0.2, R * 0.55, 0.07, 0.045, 0.15, 0.8, { rot: a, rspd: 1.2, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.2 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.45), s = 0.16 + 0.84 * (1 - Math.pow(1 - grow, 3)), die = Math.max(0, Math.min(1, (ttl - age) / 0.75)), sc = Math.max(0.02, s * die);
    root.scale.set(sc, sc, sc); root.rotation.y += dt * 0.12; root.visible = sc > 0.015;
    fx._ne -= dt; if (fx._ne <= 0 && age > 0.1 && die > 0.08) { fx._ne = 0.09; const a = age * 1.9, yy = ((age * 0.22) % 1) * R * 1.15 - R * 0.55, rr = R * 0.93;
      b13E(gw, p.x + Math.cos(a) * rr, cy + yy, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.7, 0.5, Math.cos(a) * 0.7, 0.85, R * 0.26, R * 0.62, 0.55, 0.3, 0.96, 0.32 * die, { rot: a, rspd: 1.4, fo: 0.65, shrink: 0.25 }); }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Omen From the Shadows: tall dark smoke portal with violet-cyan tendrils, a hooded shade with three blue eye slits, and a rising shadow column.
function b13OmenShadows(p, opts) { try {
  p = dfxPP(p); opts = opts || {}; const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, ttl = Math.max(1.4, opts.seconds || 1.9), fx = dfxNew(ttl, p.x, gy + 1.6, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const dark = b13Mat(0x0e0720, false, 0.95), dark2 = b13Mat(0x24124e, false, 0.9), vio = b13Mat(0x7c4cff, true, 0.85), cyan = b13Mat(0x6ae0ff, true, 0.95);
  b13Mesh(root, G.sph, dark, 0.52, 0.85, 0.52, 0, 1.0, 0);
  b13Mesh(root, G.cyl, dark2, 0.34, 2.0, 0.34, 0, 1.2, 0);
  const tend = [];
  for (let i = 0; i < 7; i++) { const a = i * 0.8976, m = b13Mesh(root, b13Cone(), i % 3 === 0 ? vio : (i % 3 === 1 ? dark2 : dark), 0.24, 1.6 + (i % 3) * 0.6, 0.17, Math.cos(a) * 0.6, 1.1, Math.sin(a) * 0.6, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); tend.push({ m, a }); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.4; b13Mesh(root, b13Cone(), i % 2 ? cyan : vio, 0.09, 0.9 + (i % 2) * 0.4, 0.075, Math.cos(a) * 0.66, 1.5 + (i % 3) * 0.3, Math.sin(a) * 0.66, 0.15, 0, a); }
  const shade = new THREE.Group(); shade.position.set(0, 0, 0); root.add(shade);
  b13Mesh(shade, b13Cone(), b13Mat(0x0b0618, false, 0.97), 0.62, 1.75, 0.42, 0, 0.9, 0);
  b13Mesh(shade, G.sph, b13Mat(0x120a26, false, 0.97), 0.36, 0.42, 0.34, 0, 1.76, 0);
  const hood = b13Mesh(shade, b13Cone(), b13Mat(0x1c1040, false, 0.95), 0.46, 0.62, 0.44, 0, 2.08, -0.03, 0.12, 0, 0);
  for (let i = -1; i <= 1; i++) b13Mesh(shade, G.sph, cyan, 0.05, 0.042, 0.04, i * 0.13, 1.78, -0.31);
  const sp = b13Spr(fx, root, "magic5", 0x9c78ff, 0.42, 2.6, 0, 1.2, 0);
  const sp2 = b13Spr(fx, root, "magic5", 0x66d8ff, 0.28, 1.5, 0, 1.7, 0);
  const eyeG = b13Spr(fx, shade, "star3", 0x8ae8ff, 0.65, 0.5, 0, 1.78, -0.36);
  const L = { sm: dfxLayer(fx, "smoke", "norm", "bill", 54, true), vp: dfxLayer(fx, "vapor3", "norm", "bill", 46, true), gl: dfxLayer(fx, "magic5", "add", "bill", 40, true), sk: dfxLayer(fx, "spark4", "add", "bill", 24, true), arc: dfxLayer(fx, "arc2", "add", "bill", 20, true), gd: dfxLayer(fx, "vapor3", "norm", "ground", 10, true), gw: dfxLayer(fx, "magic5", "add", "ground", 10, true) };
  for (let i = 0; i < 38; i++) { const a = i * 0.5236 + dfxRnd(i * 2.1) * 0.4, rr = 0.35 + dfxRnd(i * 1.7 + 3) * 0.95, h = 0.12 + (i / 38) * 4.8;
    b13Card(i % 2 ? L.sm : L.vp, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.8, 1.3 + dfxRnd(i + 7) * 1.4, Math.cos(a) * 0.8, T0 + i * 0.005, 0.75 + dfxRnd(i + 9) * 0.45, 0.75 + (i % 3) * 0.25, 1.9 + (i % 2) * 0.5, 0.11, 0.06, 0.24, 0.92, { rot: a, rspd: 0.9, fo: 0.65, shrink: 0.3, ax: 1, ay: 1.35 }); }
  for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.2, rr = 0.35 + dfxRnd(i * 2.3 + 5) * 0.85, h = 0.3 + (i / 12) * 4.0;
    b13Card(L.gl, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.6, 1.5 + dfxRnd(i + 3), Math.cos(a) * 0.6, T0 + 0.02 + i * 0.01, 0.55 + dfxRnd(i + 6) * 0.35, 0.28, 0.72, i % 3 === 0 ? 0.42 : 0.56, i % 3 === 0 ? 0.82 : 0.34, 1.0, 0.4, { rot: a, rspd: 1.8, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 }); }
  for (let i = 0; i < 16; i++) { b13Card(L.sk, p.x + (dfxRnd(i * 3.7) - 0.5) * 1.1, gy + 0.2 + dfxRnd(i * 4.1) * 2.8, p.z + (dfxRnd(i * 5.3) - 0.5) * 1.1, (dfxRnd(i + 2) - 0.5) * 1.1, 2.0 + dfxRnd(i + 5) * 2.2, (dfxRnd(i + 4) - 0.5) * 1.1, T0 + 0.02 + i * 0.012, 0.55 + dfxRnd(i) * 0.35, 0.18, 0.05, i % 2 ? 0.74 : 0.42, i % 2 ? 0.86 : 0.5, 1.0, 0.92, { rspd: 3.6, grav: 1.0, fo: 0.5, shrink: 0.4 }); }
  for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.3, rr = 0.3 + dfxRnd(i + 4) * 0.7, h = 0.6 + (i / 12) * 3.2; b13Card(L.arc, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.4, 1.1, Math.cos(a) * 0.4, T0 + 0.03 + i * 0.014, 0.45, 0.4, 1.0, i % 2 ? 0.6 : 0.45, i % 2 ? 0.42 : 0.8, 1.0, 0.68, { rot: i * 1.1, rspd: 3.2, fo: 0.45, shrink: 0.3, ax: 1, ay: 1.5 }); }
  b13Card(L.gd, p.x, gy + 0.05, p.z, 0, 0, 0, T0, ttl * 0.95, 1.4, 3.4, 0.06, 0.035, 0.15, 0.85, { rot: 0, rspd: 0, fo: 0.55, shrink: 0 });
  b13Card(L.gw, p.x, gy + 0.055, p.z, 0, 0, 0, T0, ttl * 0.8, 0.8, 2.4, 0.45, 0.24, 0.9, 0.42, { rot: 0, rspd: 0, fo: 0.5, shrink: 0 });
  fx._ne = 0;
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.35), die = Math.max(0, Math.min(1, (ttl - age) / 0.5));
    root.rotation.y += dt * 1.6; root.scale.set(0.7 + 0.65 * k, 0.62 + 0.72 * k, 0.7 + 0.65 * k); root.visible = die > 0.02;
    for (const t of tend) { t.m.rotation.z = Math.sin(age * 4.2 + t.a) * 0.25; } shade.scale.setScalar(1.3); shade.position.y = (1 - k) * 0.3; hood.rotation.x = 0.12 + Math.sin(age * 2.4) * 0.08;
    sp.material.opacity = 0.42 * Math.max(0, 1 - age / 0.35) * die; sp.scale.setScalar(3.2 + age * 2.0); sp2.material.opacity = 0.28 * Math.max(0, 1 - age / 0.7) * die;
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.05; for (let i = 0; i < 3; i++) { const a = age * 2.4 + i * 2.094, rr = 0.4 + dfxRnd(age * 11 + i) * 0.9, h = dfxRnd(age * 13 + i * 3) * 4.0;
      b13E(i < 2 ? L.vp : L.sm, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.7, 1.4 + dfxRnd(age * 17 + i), Math.cos(a) * 0.7, 0.7, 0.8, 1.95, 0.11, 0.06, 0.24, 0.88 * die, { rot: a, rspd: 0.9, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.3 });
      if (i === 0) b13E(L.gl, p.x + Math.cos(a) * rr * 0.8, gy + h + 0.2, p.z + Math.sin(a) * rr * 0.8, -Math.sin(a) * 0.5, 1.5, Math.cos(a) * 0.5, 0.45, 0.24, 0.62, 0.56, 0.32, 0.95, 0.32 * die, { rot: a, rspd: 1.8, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.4 }); } }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Omen Shrouded Step destination marker: a dark violet rune flame pillar at the chosen spot (no flat disc).
function b13OmenStepMark(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, TTL = 2.4, fx = dfxNew(TTL, p.x, gy + 0.8, p.z);
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 26, true), gw = dfxLayer(fx, "magic5", "add", "bill", 22, true), sk = dfxLayer(fx, "spark4", "add", "bill", 14, true);
  const core = b13Spr(fx, scene, "star3", 0x9c78ff, 0.6, 0.92, p.x, gy + 0.55, p.z), glow = b13Spr(fx, scene, "magic5", 0x6a3cff, 0.5, 1.6, p.x, gy + 0.55, p.z);
  for (let i = 0; i < 12; i++) { const a = i * 0.5236; b13Card(gw, p.x + Math.cos(a) * 0.18, gy + 0.12 + i * 0.09, p.z + Math.sin(a) * 0.18, -Math.sin(a) * 0.2, 0.8, Math.cos(a) * 0.2, T0 + i * 0.02, 0.8, 0.26, 0.6, 0.56, 0.34, 1.0, 0.5, { rot: a, rspd: 1.8, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.6 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.4)), k = Math.min(1, age / 0.25); core.material.opacity = 0.62 * (0.75 + 0.25 * Math.sin(age * 8)) * die; core.scale.setScalar(0.8 + 0.2 * k + 0.12 * Math.sin(age * 7)); glow.material.opacity = 0.45 * die; glow.scale.setScalar(1.4 + 0.4 * k);
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.07; const a = age * 3; b13E(sm, p.x + Math.cos(a) * 0.2, gy + 0.2 + (age * 0.7 % 1) * 1.4, p.z + Math.sin(a) * 0.2, -Math.sin(a) * 0.3, 0.9, Math.cos(a) * 0.3, 0.55, 0.34, 0.82, 0.07, 0.04, 0.18, 0.75 * die, { rot: a, rspd: 1.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.4 });
      b13E(gw, p.x, gy + 0.25, p.z, (dfxRnd(age * 7) - 0.5) * 0.3, 1.1, (dfxRnd(age * 9) - 0.5) * 0.3, 0.5, 0.22, 0.55, 0.58, 0.36, 1.0, 0.5 * die, { rspd: 1.8, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.6 });
      if (Math.sin(age * 13) > 0.4) b13E(sk, p.x, gy + 0.2, p.z, (dfxRnd(age * 11) - 0.5) * 0.4, 1.4, (dfxRnd(age * 13) - 0.5) * 0.4, 0.4, 0.14, 0.04, 0.62, 0.44, 1.0, 0.85 * die, { rspd: 3.4, fo: 0.5, shrink: 0.4 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// ===== END B13 OMEN =====
