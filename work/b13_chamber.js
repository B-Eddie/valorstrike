// ===== BATCH 13 LOOK PASS: Chamber =====
// Trademark: ornate gold/navy trap pod with glinting card emitter; Rendezvous: gold anchor spire with spinning gold cards and teleport shard burst; Tour De Force / Headhunter: gold-purple gilded viewmodel shimmer; Slow Field: golden deco spokes with amber mist.
function b13ChamberTrademarkPlace(p) { try {
  const P = dfxPP(p), gy = b13Ground(P.x, P.z, P.y), T0 = dfxU.value, fx = dfxNew(1e9, P.x, gy, P.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(P.x, gy, P.z); root.scale.setScalar(3.3); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const navy = b13Mat(0x141826, false, 0.98), gold = b13Mat(0xe8a83c, true, 0.85), goldS = b13Mat(0xffb430, false, 0.96), dark = b13Mat(0x0c0f1a, false, 0.96);
  b13Mesh(root, G.cyl, navy, 0.34, 0.09, 0.34, 0, 0.05, 0);
  b13Mesh(root, G.sph, gold, 0.38, 0.035, 0.38, 0, 0.1, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b13Mesh(root, G.cyl, goldS, 0.035, 0.28, 0.035, Math.cos(a) * 0.3, 0.15, Math.sin(a) * 0.3, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); b13Mesh(root, G.sph, gold, 0.055, 0.055, 0.055, Math.cos(a) * 0.4, 0.03, Math.sin(a) * 0.4); }
  b13Mesh(root, G.cyl, navy, 0.1, 0.36, 0.1, 0, 0.28, 0);
  const card = new THREE.Group(); card.position.set(0, 0.58, 0); root.add(card);
  b13Mesh(card, G.box, goldS, 0.3, 0.42, 0.06, 0, 0, 0);
  b13Mesh(card, G.box, navy, 0.21, 0.32, 0.07, 0, 0, 0);
  b13Mesh(card, G.sph, b13Own(0xffe09c, true, 0.95), 0.065, 0.065, 0.035, 0, 0, 0.04);
  const sp = b13Spr(fx, root, "magic5", 0xffc45a, 0.62, 0.62, 0, 0.56, 0), st = b13Spr(fx, root, "star3", 0xfff0c8, 0.8, 0.3, 0, 0.58, 0.06);
  const shG = dfxGeom("b13diam", function () { return new THREE.CylinderGeometry(0.01, 0.089, 0.09, 4); });
  const shards = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(shG, gold); m.scale.setScalar(0.9); root.add(m); shards.push({ m, a: i * 1.5708 }); }
  const beamG = dfxGeom("b13tbeam", function () { return new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); });
  const beam = new THREE.Mesh(beamG, b13Mat(0xffca66, true, 0.22)); beam.scale.set(0.07, 1.7, 0.07); beam.position.y = 1.15; root.add(beam);
  const L = { gl: dfxLayer(fx, "magic5", "add", "bill", 18, true), sk: dfxLayer(fx, "spark4", "add", "bill", 16, true) };
  for (let i = 0; i < 7; i++) { const a = i * 0.8976; b13Card(L.sk, P.x + Math.cos(a) * 0.35, gy + 0.25 + (i % 3) * 0.3, P.z + Math.sin(a) * 0.35, Math.cos(a) * 0.25, 0.5 + dfxRnd(i + 2) * 0.4, Math.sin(a) * 0.25, T0 + i * 0.08, 2.2, 0.16, 0.05, 1.0, 0.78, 0.32, 0.7, { rspd: 2.4, grav: 0.4, fo: 0.6, shrink: 0.35 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const pulse = 0.8 + 0.2 * Math.sin(age * 5.2);
    card.rotation.y += dt * 1.1; card.position.y = 0.58 + Math.sin(age * 2.2) * 0.03;
    for (const s of shards) { const a = s.a + age * 1.6; s.m.position.set(Math.cos(a) * 0.36, 0.34 + Math.sin(age * 3 + s.a) * 0.08, Math.sin(a) * 0.36); s.m.rotation.y = a * 2; }
    sp.material.opacity = 0.42 * pulse; sp.scale.setScalar(0.55 + 0.08 * Math.sin(age * 5.2)); st.material.opacity = 0.68 * pulse; st.scale.setScalar(0.26 + 0.06 * Math.sin(age * 7));
    beam.material.opacity = 0.16 + 0.08 * pulse;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.22; const a = age * 2.4; b13E(L.sk, P.x + Math.cos(a) * 0.32, gy + 0.3 + Math.sin(age * 2.7) * 0.2, P.z + Math.sin(a) * 0.32, Math.cos(a + 1.5) * 0.25, 0.35, Math.sin(a + 1.5) * 0.25, 0.7, 0.14, 0.04, 1.0, 0.8, 0.36, 0.75, { rspd: 2.6, fo: 0.55, shrink: 0.35 });
      b13E(L.gl, P.x, gy + 0.55, P.z, (dfxRnd(age * 7) - 0.5) * 0.2, 0.3, (dfxRnd(age * 9) - 0.5) * 0.2, 0.6, 0.16, 0.4, 1.0, 0.78, 0.34, 0.4, { rspd: 2.0, fo: 0.55, shrink: 0.3 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Trademark slow field: golden deco ground pattern (spokes + ornament), amber mist wall and drifting gold paper motes.
function b13ChamberSlowField(p, r, secs) { try {
  p = dfxPP(p); const R = r || 6, T = Math.max(1, secs || 4), gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(T, p.x, gy + 0.9, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const gold = b13Mat(0xf0b84a, true, 0.75), amber = b13Mat(0xffc86a, true, 0.45), dark = b13Mat(0x2a2010, false, 0.36);
  const ringG = dfxGeom("b13sRing", function () { return new THREE.TorusGeometry(1, 0.012, 5, 44); });
  const r1 = new THREE.Mesh(ringG, gold); r1.rotation.x = Math.PI / 2; r1.scale.setScalar(R); r1.position.y = 0.09; root.add(r1);
  const r2 = new THREE.Mesh(ringG, amber); r2.rotation.x = Math.PI / 2; r2.scale.setScalar(R * 0.66); r2.position.y = 0.1; root.add(r2);
  const r3 = new THREE.Mesh(ringG, amber); r3.rotation.x = Math.PI / 2; r3.scale.setScalar(R * 0.34); r3.position.y = 0.11; root.add(r3);
  for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.2; const m = new THREE.Mesh(G.box, gold); m.scale.set(R * 0.5, 0.012, 0.035); m.position.set(Math.cos(a) * R * 0.48, 0.1, Math.sin(a) * R * 0.48); m.rotation.y = -a; root.add(m);
    const t = new THREE.Mesh(G.box, amber); t.scale.set(R * 0.16, 0.012, 0.03); t.position.set(Math.cos(a + 0.3927) * R * 0.82, 0.1, Math.sin(a + 0.3927) * R * 0.82); t.rotation.y = -(a + 0.3927); root.add(t); }
  const disc = new THREE.Mesh(dfxGeom("b13sDisc", function () { return new THREE.CircleGeometry(1, 36); }), dark); disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(R * 0.98); disc.position.y = 0.07; root.add(disc);
  const sp = b13Spr(fx, root, "magic5", 0xffc45a, 0.42, R * 1.6, 0, 0.3, 0);
  const L = { vp: dfxLayer(fx, "vapor3", "norm", "bill", 46, true), gl: dfxLayer(fx, "magic5", "add", "bill", 38, true), sk: dfxLayer(fx, "spark4", "add", "bill", 26, true), gd: dfxLayer(fx, "magic5", "add", "ground", 12, true) };
  for (let i = 0; i < 24; i++) { const a = i * 0.2618 + 0.1, rr = R * (0.35 + 0.6 * dfxRnd(i * 2.1 + 3)), h = 0.15 + dfxRnd(i * 3.3 + 1) * 1.6;
    b13Card(L.vp, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.5, 0.35 + dfxRnd(i + 4) * 0.3, Math.cos(a) * 0.5, T0 + i * 0.008, 1.2 + dfxRnd(i + 6) * 0.5, 0.7 + (i % 3) * 0.2, 1.5 + (i % 2) * 0.3, 0.2, 0.13, 0.04, 0.5, { rot: a, rspd: 0.8, fo: 0.85, shrink: 0.2, ax: 1, ay: 1.4 }); }
  for (let i = 0; i < 16; i++) { const a = i * 0.3927, rr = R * (0.2 + 0.72 * dfxRnd(i * 1.7 + 5)); b13Card(L.gl, p.x + Math.cos(a) * rr, gy + 0.2 + (i % 4) * 0.22, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.3, 0.5 + dfxRnd(i + 2) * 0.4, Math.cos(a) * 0.3, T0 + 0.02 + i * 0.012, 1.3 + dfxRnd(i + 7) * 0.4, 0.35, 0.85, 1.0, 0.76, 0.32, 0.45, { rot: a, rspd: 1.2, fo: 0.75, shrink: 0.25 }); }
  b13Card(L.gd, p.x, gy + 0.08, p.z, 0, 0, 0, T0, T * 0.95, R * 0.5, R * 0.95, 1.0, 0.72, 0.28, 0.26, { fo: 0.6, shrink: 0 });
  fx._ne = 0;
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.35), die = Math.max(0, Math.min(1, (T - age) / 0.55)); root.scale.setScalar(Math.max(0.02, (0.35 + 0.65 * grow) * die)); root.rotation.y += dt * 0.25; root.visible = die > 0.02;
    sp.material.opacity = 0.4 * die * (0.8 + 0.2 * Math.sin(age * 4)); r1.position.y = 0.09 + 0.02 * Math.sin(age * 4);
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.06; const a = age * 1.6, rr = R * (0.2 + 0.68 * ((age * 0.23) % 1)); b13E(L.sk, p.x + Math.cos(a) * rr, gy + 0.15 + ((age * 0.9) % 1) * 1.4, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.4, 0.6, Math.cos(a) * 0.4, 0.7, 0.16, 0.04, 1.0, 0.8, 0.36, 0.78 * die, { rspd: 2.8, fo: 0.55, shrink: 0.35 });
      b13E(L.gl, p.x + Math.cos(a + 2) * rr, gy + 0.25, p.z + Math.sin(a + 2) * rr, 0, 0.5, 0, 0.6, 0.26, 0.7, 1.0, 0.76, 0.34, 0.4 * die, { rot: a, rspd: 1.6, fo: 0.6, shrink: 0.3 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Rendezvous anchor: tall navy/gold spire with an upright glowing gold card, orbiting gold cards and a gold light shaft.
function b13ChamberAnchorPlace(p) { try {
  const P = dfxPP(p), gy = b13Ground(P.x, P.z, P.y), T0 = dfxU.value, fx = dfxNew(1e9, P.x, gy, P.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(P.x, gy, P.z); root.scale.setScalar(3.3); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const navy = b13Mat(0x121626, false, 0.98), gold = b13Mat(0xe8a83c, true, 0.85), goldS = b13Mat(0xffb430, false, 0.97), dark = b13Mat(0x0a0d16, false, 0.96);
  b13Mesh(root, G.cyl, navy, 0.3, 0.07, 0.3, 0, 0.045, 0);
  b13Mesh(root, G.sph, gold, 0.34, 0.03, 0.34, 0, 0.09, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b13Mesh(root, b13Cone(), goldS, 0.08, 0.5, 0.08, Math.cos(a) * 0.24, 0.28, Math.sin(a) * 0.24, Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32); }
  b13Mesh(root, G.cyl, navy, 0.075, 0.7, 0.075, 0, 0.4, 0);
  const card = new THREE.Group(); card.position.set(0, 1.0, 0); root.add(card);
  b13Mesh(card, G.box, goldS, 0.4, 0.58, 0.07, 0, 0, 0);
  b13Mesh(card, G.box, navy, 0.29, 0.44, 0.08, 0, 0, 0);
  b13Mesh(card, G.sph, b13Own(0xffe6a8, true, 0.98), 0.085, 0.085, 0.04, 0, 0, 0.05);
  b13Mesh(card, G.cyl, gold, 0.11, 0.03, 0.11, 0, 0, 0.04, Math.PI / 2, 0, 0);
  const sg = b13Spr(fx, root, "magic5", 0xffc45a, 0.65, 0.72, 0, 0.98, 0), sg2 = b13Spr(fx, root, "star3", 0xfff2cc, 0.82, 0.34, 0, 0.98, 0.08);
  const beam = new THREE.Mesh(dfxGeom("b13abeam", function () { return new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); }), b13Mat(0xffca66, true, 0.22)); beam.scale.set(0.085, 1.9, 0.085); beam.position.y = 1.3; root.add(beam);
  const ring = new THREE.Mesh(dfxGeom("b13aring", function () { return new THREE.TorusGeometry(1, 0.02, 5, 28); }), gold); ring.position.y = 1.0; ring.scale.setScalar(0.52); root.add(ring);
  const shG = dfxGeom("b13acard", function () { return new THREE.BoxGeometry(1, 1, 1); });
  const shards = []; for (let i = 0; i < 5; i++) { const m = b13Mesh(root, shG, goldS, 0.12, 0.17, 0.025, 0, 1, 0); shards.push({ m, a: i * 1.2566 }); }
  fx.doneFns = [function () { try { card.children[0].material.dispose(); } catch (e) {} }];
  fx._ne = 0;
  fx.tick = function (dt, age) { const pulse = 0.8 + 0.2 * Math.sin(age * 4.6);
    card.rotation.y = Math.sin(age * 1.2) * 0.45; card.position.y = 1.0 + Math.sin(age * 2.1) * 0.035;
    ring.rotation.x = Math.PI / 2 + Math.sin(age * 1.4) * 0.3; ring.rotation.y += dt * 1.2; ring.scale.setScalar(0.5 + 0.04 * Math.sin(age * 4));
    for (const s of shards) { const a = s.a + age * 1.3; s.m.position.set(Math.cos(a) * 0.48, 0.72 + Math.sin(age * 2.4 + s.a) * 0.35, Math.sin(a) * 0.48); s.m.rotation.set(age * 1.6 + s.a, a, age * 1.1); }
    sg.material.opacity = 0.44 * pulse; sg.scale.setScalar(0.62 + 0.08 * Math.sin(age * 4.6)); sg2.material.opacity = 0.72 * pulse; sg2.scale.setScalar(0.32 + 0.05 * Math.sin(age * 6)); beam.material.opacity = 0.16 + 0.08 * pulse;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.16; for (let i = 0; i < 2; i++) { const a = age * 2.2 + i * 3.14; b13E(i ? Lgl : Lsk, P.x + Math.cos(a) * 0.42, gy + 0.4 + ((age * 0.7 + i * 0.4) % 1) * 1.8, P.z + Math.sin(a) * 0.42, -Math.sin(a) * 0.3, 0.55, Math.cos(a) * 0.3, 0.75, i ? 0.18 : 0.14, i ? 0.45 : 0.04, 1.0, i ? 0.8 : 0.8, i ? 0.36 : 0.36, 0.6, { rot: a, rspd: 2.4, fo: 0.55, shrink: 0.35 }); } } };
  const Lgl = dfxLayer(fx, "magic5", "add", "bill", 22, true), Lsk = dfxLayer(fx, "spark4", "add", "bill", 18, true);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Rendezvous teleport: gold shard column, white-gold flash and violet-gold soul wisps at the arrival point.
function b13ChamberRendezvous(p, opts) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.25, fx = dfxNew(TTL, p.x, gy + 1.0, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const gold = b13Mat(0xffd27a, true, 0.9), cream = b13Mat(0xfff0c8, true, 0.85), vio = b13Mat(0xb45cff, true, 0.8), shG = dfxGeom("b13rshard", function () { return new THREE.BoxGeometry(1, 1, 1); });
  const shards = []; for (let i = 0; i < 16; i++) { const a = i * 0.3927, m = b13Mesh(root, shG, i % 3 === 0 ? vio : (i % 2 ? gold : cream), 0.07 + (i % 3) * 0.03, 0.16 + (i % 2) * 0.1, 0.025, Math.cos(a) * 0.25, 0.2 + (i % 4) * 0.28, Math.sin(a) * 0.25, i * 0.7, a, i * 0.5); shards.push({ m, a, h: 0.2 + (i % 4) * 0.28, sp: 1.4 + (i % 3) * 0.5 }); }
  const flash = b13Spr(fx, root, "magic5", 0xffd27a, 0.75, 3.6, 0, 1.0, 0), flash2 = b13Spr(fx, root, "star3", 0xfff2cc, 0.7, 2.0, 0, 1.0, 0), vgl = b13Spr(fx, root, "magic5", 0xb45cff, 0.45, 2.6, 0, 0.7, 0);
  const L = { sm: dfxLayer(fx, "vapor3", "norm", "bill", 26, true), gl: dfxLayer(fx, "magic5", "add", "bill", 34, true), sk: dfxLayer(fx, "spark4", "add", "bill", 24, true), gd: dfxLayer(fx, "magic5", "add", "ground", 8, true) };
  for (let i = 0; i < 20; i++) { const a = i * 0.314 + 0.3, rr = 0.25 + dfxRnd(i * 2.1 + 3) * 0.55, h = 0.2 + dfxRnd(i * 3.3 + 1) * 2.2;
    b13Card(L.gl, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.7, 1.4 + dfxRnd(i + 4) * 1.0, Math.sin(a) * 0.7, T0 + i * 0.006, 0.55 + dfxRnd(i + 6) * 0.3, 0.3, 0.85, i % 3 === 0 ? 0.72 : 1.0, i % 3 === 0 ? 0.38 : 0.8, i % 3 === 0 ? 0.95 : 0.42, 0.62, { rot: a, rspd: 2.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 }); }
  for (let i = 0; i < 14; i++) { b13Card(L.sk, p.x + (dfxRnd(i * 3.7) - 0.5) * 0.7, gy + 0.2 + dfxRnd(i * 4.1) * 1.8, p.z + (dfxRnd(i * 5.3) - 0.5) * 0.7, (dfxRnd(i + 2) - 0.5) * 1.4, 2.0 + dfxRnd(i + 5) * 1.8, (dfxRnd(i + 4) - 0.5) * 1.4, T0 + i * 0.01, 0.5, 0.16, 0.04, 1.0, 0.82, 0.42, 0.9, { rspd: 3.6, grav: 1.2, fo: 0.5, shrink: 0.4 }); }
  b13Card(L.gd, p.x, gy + 0.06, p.z, 0, 0, 0, T0, TTL * 0.9, 0.8, 2.2, 1.0, 0.78, 0.36, 0.4, { fo: 0.55, shrink: 0 });
  fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.45)), k = Math.min(1, age / 0.45);
    root.rotation.y += dt * 1.2; root.scale.setScalar(0.5 + 0.55 * (1 - Math.pow(1 - k, 3))); root.visible = die > 0.02;
    for (const s of shards) { const a = s.a + age * 1.4; s.m.position.set(Math.cos(a) * (0.25 + 0.4 * age * s.sp), s.h + age * 1.2, Math.sin(a) * (0.25 + 0.4 * age * s.sp)); s.m.rotation.x += dt * 4; s.m.rotation.y += dt * 3; }
    flash.material.opacity = 0.72 * Math.max(0, 1 - age / 0.4) * die; flash.scale.setScalar(3.2 + age * 2.2); flash2.material.opacity = 0.65 * Math.max(0, 1 - age / 0.55) * die; vgl.material.opacity = 0.36 * die;
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.06; const a = age * 4; b13E(L.sm, p.x + Math.cos(a) * 0.5, gy + 0.2 + (age * 0.9 % 1) * 1.6, p.z + Math.sin(a) * 0.5, -Math.sin(a) * 0.5, 1.0, Math.cos(a) * 0.5, 0.5, 0.45, 0.95, 0.09, 0.04, 0.18, 0.65 * die, { rot: a, rspd: 1.5, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.4 });
      b13E(L.gl, p.x + Math.cos(a + 2) * 0.45, gy + 0.3 + (age * 1.3 % 1) * 1.5, p.z + Math.sin(a + 2) * 0.45, -Math.sin(a + 2) * 0.5, 1.5, Math.cos(a + 2) * 0.5, 0.42, 0.26, 0.7, 1.0, 0.8, 0.38, 0.5 * die, { rot: a, rspd: 2.0, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.5 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// ===== END B13 CHAMBER =====
