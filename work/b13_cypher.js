// ===== BATCH 13 LOOK PASS: Cypher =====
// Trapwire: two blue sensor pods with a bright cyan 3D laser beam and travelling pulses; Cyber Cage: frosted white-blue hollow cylinder with cyan ribs; Spycam: compact white/blue camera with lens glow and red LED; Neural Theft: floating cream fedora, gold-cyan scan pillar and orange silhouette.
function b13Own(color, add, op) { return new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: op == null ? 1 : op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); }

function b13CypherTrapwire(a, b) { try {
  const A = dfxPP(a), B = dfxPP(b), T0 = dfxU.value, fx = dfxNew(3600, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(fx.cx, fx.cy, fx.cz); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, len = Math.max(0.2, Math.hypot(dx, dy, dz)), ux = dx / len, uy = dy / len, uz = dz / len;
  const beamG = dfxGeom("b13beam", function () { return new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); });
  const dirV = new THREE.Vector3(ux, uy, uz), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion().setFromUnitVectors(up, dirV);
  const beam = new THREE.Mesh(beamG, b13Own(0x16bcf6, false, 1)); beam.position.set(0, 0, 0); beam.quaternion.copy(q); beam.scale.set(0.058, len, 0.058); beam.renderOrder = 6; root.add(beam); fx.doneFns = [function () { try { beam.material.dispose(); } catch (e) {} }];
  const halo = new THREE.Mesh(beamG, b13Mat(0x1cc0f8, true, 0.42)); halo.quaternion.copy(q); halo.scale.set(0.24, len, 0.24); halo.renderOrder = 5; root.add(halo);
  const coreLine = new THREE.Mesh(beamG, b13Own(0xe8fcff, true, 0.9)); coreLine.quaternion.copy(q); coreLine.scale.set(0.018, len, 0.018); coreLine.renderOrder = 7; root.add(coreLine);
  const pods = [];
  for (let s = 0; s < 2; s++) { const sx = s ? 1 : -1, pod = new THREE.Group(); pod.scale.setScalar(2.0); pod.position.set(ux * sx * len / 2, uy * sx * len / 2, uz * sx * len / 2); root.add(pod);
    b13Mesh(pod, G.cyl, b13Mat(0x16283c, false, 0.98), 0.15, 0.3, 0.15, 0, 0, 0, Math.PI / 2, 0, 0);
    b13Mesh(pod, G.sph, b13Own(0x50d8ff, false, 1), 0.14, 0.14, 0.14, 0, 0, 0);
    b13Mesh(pod, G.cyl, b13Mat(0xb8c8d8, false, 0.95), 0.18, 0.07, 0.18, -ux * sx * 0.14, -uy * sx * 0.14, -uz * sx * 0.14, Math.PI / 2, 0, 0);
    for (let i = 0; i < 3; i++) { const ang = i * 2.094 + 0.5; b13Mesh(pod, b13Cone(), b13Mat(0x2a4c70, false, 0.95), 0.06, 0.26, 0.06, Math.cos(ang) * 0.16, Math.sin(ang) * 0.16, 0, 0, 0, -ang + 1.57); }
    const gl = b13Spr(fx, pod, "magic5", 0x4cc8ff, 0.85, 0.5, 0, 0, 0), st = b13Spr(fx, pod, "star3", 0xc8f4ff, 0.78, 0.26, 0, 0, 0);
    pods.push({ pod, gl, st, mat: pod.children[1].material }); }
  const beads = []; for (let i = 0; i < 5; i++) { const sp = b13Spr(fx, root, "magic5", 0x9fe8ff, 0.85, 1.35, 0, 0, 0); beads.push(sp); }
  const L = { sp: dfxLayer(fx, "spark4", "add", "bill", 26, true), gl: dfxLayer(fx, "magic5", "add", "bill", 22, true) };
  for (let i = 0; i < 14; i++) { const k = (i + 0.5) / 14, ox = -ux * len / 2 + ux * len * k, oy = -uy * len / 2 + uy * len * k, oz = -uz * len / 2 + uz * len * k;
    b13Card(i % 2 ? L.gl : L.sp, fx.cx + ox, fx.cy + oy + (dfxRnd(i * 2.1 + 3) - 0.5) * 0.3, fx.cz + oz + (dfxRnd(i * 1.7 + 5) - 0.5) * 0.3, (dfxRnd(i * 3.3) - 0.5) * 0.15, 0.16 + dfxRnd(i + 2) * 0.2, (dfxRnd(i * 4.1) - 0.5) * 0.15, T0 + i * 0.03, 3.6, 0.36, 0.78, 0.4, 0.85, 1.0, i % 2 ? 0.48 : 0.85, { rspd: 2.4, fo: 0.6, shrink: 0.3 }); }
  fx.tick = function (dt, age) { const pulse = 0.7 + 0.3 * Math.sin(age * 5.5);
    halo.scale.set(0.22 + 0.04 * pulse, len, 0.22 + 0.04 * pulse);
    for (const p of pods) { p.gl.scale.setScalar(1.25 + 0.22 * Math.sin(age * 7)); p.glowOn = 1; }
    for (let i = 0; i < beads.length; i++) { const k = ((age * 0.42 + i / beads.length) % 1); const s = k < 0 ? -1 : 1; beads[i].position.set((-ux * len / 2) + ux * len * k, (-uy * len / 2) + uy * len * k, (-uz * len / 2) + uz * len * k); beads[i].scale.setScalar(0.75 + 0.3 * Math.sin(age * 9 + i)); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Cyber Cage: hollow frosted white-blue smoke cylinder with bright cyan vertical ribs, top/bottom trim and base glow (no flat cap).
function b13CypherCage(p, r, halfH, secs) { try {
  p = dfxPP(p); const R = r || 3.4, H = Math.min(halfH || 3.0, 3.4), T = Math.max(0.9, secs || 7.25), T0 = dfxU.value, fx = dfxNew(T, p.x, p.y + H, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, p.y, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const wallG = dfxGeom("b13cageWall", function () { return new THREE.CylinderGeometry(1, 1, 1, 28, 1, true); });
  const wall = new THREE.Mesh(wallG, b13Own(0xd6ecff, false, 0.36)); wall.scale.set(R, H * 2, R); wall.position.y = H; wall.renderOrder = 3; root.add(wall);
  const wall2 = new THREE.Mesh(wallG, b13Own(0x8fcaff, false, 0.2)); wall2.scale.set(R * 0.93, H * 2, R * 0.93); wall2.position.y = H; wall2.renderOrder = 3; root.add(wall2);
  const ribG = dfxGeom("b13rib", function () { return new THREE.CylinderGeometry(1, 1, 1, 5, 1, true); });
  const ribMat = b13Mat(0x9fe6ff, true, 0.72);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832, m = new THREE.Mesh(ribG, ribMat); m.scale.set(0.055, H * 2, 0.055); m.position.set(Math.cos(a) * R * 0.985, H, Math.sin(a) * R * 0.985); root.add(m); }
  const trimG = dfxGeom("b13trim", function () { return new THREE.TorusGeometry(1, 0.018, 5, 32); });
  const topRim = new THREE.Mesh(trimG, b13Mat(0xc4f0ff, true, 0.85)); topRim.rotation.x = Math.PI / 2; topRim.position.y = H * 2; topRim.scale.setScalar(R * 0.985); root.add(topRim);
  const botRim = new THREE.Mesh(trimG, b13Mat(0xaee6ff, true, 0.85)); botRim.rotation.x = Math.PI / 2; botRim.position.y = 0.08; botRim.scale.setScalar(R * 0.985); root.add(botRim);
  const baseGlow = new THREE.Mesh(wallG, b13Mat(0x6cc4ff, true, 0.32)); baseGlow.scale.set(R * 1.01, 0.5, R * 1.01); baseGlow.position.y = 0.25; root.add(baseGlow);
  fx.doneFns = [function () { try { wall.material.dispose(); wall2.material.dispose(); } catch (e) {} }];
  const L = { vp: dfxLayer(fx, "vapor2", "norm", "bill", 58, true), v2: dfxLayer(fx, "vapor3", "norm", "bill", 46, true), gl: dfxLayer(fx, "magic5", "add", "bill", 26, true), sk: dfxLayer(fx, "spark4", "add", "bill", 20, true), gd: dfxLayer(fx, "magic5", "add", "ground", 10, true) };
  for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.2832 + 0.1, h = 0.55 + ((i * 0.37) % 1) * H * 1.85, rr = R * (0.9 + 0.06 * dfxRnd(i + 4));
    b13Card(i % 2 ? L.vp : L.v2, p.x + Math.cos(a) * rr, p.y + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.18, 0.28 + dfxRnd(i + 2) * 0.3, Math.cos(a) * 0.18, T0 + i * 0.004, T * 0.97, 1.5 + (i % 3) * 0.45, 2.2 + (i % 2) * 0.5, 0.82, 0.92, 1.0, 0.52, { rot: a, rspd: 0.3, fo: 0.92, shrink: 0.15, ax: 1, ay: 1.5, adv: i % 2 ? 5 : 0, fr: dfxRnd(i * 7) * 5 }); }
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.2, h = 0.3 + ((i * 0.61) % 1) * H * 1.7; b13Card(L.gl, p.x + Math.cos(a) * R * 0.95, p.y + h, p.z + Math.sin(a) * R * 0.95, -Math.sin(a) * 0.2, 0.35, Math.cos(a) * 0.2, T0 + 0.02 + i * 0.01, Math.min(4.5, T * 0.9), 0.55, 1.2, 0.56, 0.84, 1.0, 0.4, { rot: a, rspd: 0.8, fo: 0.8, shrink: 0.25 }); }
  b13Card(L.gd, p.x, p.y + 0.06, p.z, 0, 0, 0, T0, T * 0.97, R * 0.6, R * 1.05, 0.4, 0.7, 1.0, 0.33, { fo: 0.6, shrink: 0 });
  fx._sh = false; fx._ne = 0;
  fx.tick = function (dt, age, k) { const grow = Math.min(1, age / 0.36), gg = 1 - Math.pow(1 - grow, 3), die = Math.max(0, Math.min(1, (T - age) / 0.55));
    root.scale.set(0.75 + 0.25 * gg, Math.max(0.02, gg * die), 0.75 + 0.25 * gg); root.visible = die > 0.02 && age < T;
    wall.material.opacity = 0.3 * (0.9 + 0.1 * Math.sin(age * 3)); topRim.scale.setScalar(R * 0.985 * (0.75 + 0.25 * gg));
    if (die < 0.99 && !fx._sh) { fx._sh = true; for (let i = 0; i < 30; i++) { const a = i * 0.2094 + 0.2, h = 0.4 + (i % 5) * H * 0.42;
        b13E(L.v2, p.x + Math.cos(a) * R, p.y + h, p.z + Math.sin(a) * R, Math.cos(a) * (1.2 + dfxRnd(i + 2) * 1.6), 1.2 + dfxRnd(i + 4) * 1.6, Math.sin(a) * (1.2 + dfxRnd(i + 6) * 1.6), 0.55, 0.55, 1.25, 0.82, 0.92, 1.0, 0.55, { rot: a, rspd: 1.6, grav: 1.4, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.3 });
        if (i % 2 === 0) b13E(L.sk, p.x + Math.cos(a) * R, p.y + h, p.z + Math.sin(a) * R, Math.cos(a) * 1.5, 1.8, Math.sin(a) * 1.5, 0.5, 0.16, 0.05, 0.8, 0.94, 1.0, 0.9, { rspd: 3.2, grav: 2.5, fo: 0.5, shrink: 0.4 }); } }
    if (die > 0.05 && age < 0.5) { fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.06; const a = age * 3; b13E(L.gl, p.x + Math.cos(a) * R * 0.98, p.y + 0.4 + ((age * 1.8) % 1) * H * 1.7, p.z + Math.sin(a) * R * 0.98, -Math.sin(a) * 0.5, 0.6, Math.cos(a) * 0.5, 0.6, 0.5, 1.1, 0.56, 0.84, 1.0, 0.4, { rot: a, rspd: 1.2, fo: 0.6, shrink: 0.3 }); } } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Spycam: compact white-and-steel wall camera with glowing cyan lens, red status LED, wall bracket and a short cyan scan beam.
function b13CypherCamPlace(p, yaw) { try {
  const P = dfxPP(p), T0 = dfxU.value, fx = dfxNew(1e9, P.x, P.y, P.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.copy(P); root.rotation.y = yaw || 0; root.scale.setScalar(3.2); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const steel = b13Mat(0x223440, false, 0.98), white = b13Mat(0x3880b0, false, 0.98), dark = b13Mat(0x090d13, false, 0.98), cyan = b13Mat(0x48d4ff, true, 0.95);
  b13Mesh(root, G.box, steel, 0.44, 0.38, 0.09, 0, 0, -0.19);
  b13Mesh(root, G.cyl, steel, 0.05, 0.2, 0.05, 0, 0.02, -0.1, Math.PI / 2, 0, 0);
  b13Mesh(root, G.box, white, 0.34, 0.24, 0.36, 0, 0.06, 0.05);
  b13Mesh(root, G.box, dark, 0.38, 0.06, 0.4, 0, 0.21, 0.04);
  b13Mesh(root, G.box, b13Mat(0x182630, false, 0.98), 0.36, 0.055, 0.12, 0, -0.08, 0.06);
  b13Mesh(root, G.box, cyan, 0.24, 0.025, 0.02, 0, 0.12, 0.235);
  const lensRing = new THREE.Mesh(dfxGeom("b13camRing", function () { return new THREE.TorusGeometry(1, 0.2, 6, 20); }), dark); lensRing.scale.setScalar(0.098); lensRing.position.set(0, 0.04, 0.235); root.add(lensRing);
  const lens = b13Mesh(root, G.sph, b13Own(0x3cc8f6, false, 1), 0.062, 0.062, 0.04, 0, 0.04, 0.24);
  const lensGlow = b13Spr(fx, root, "magic5", 0x4cc8ff, 0.3, 0.045, 0, 0.04, 0.27);
  const ledMat = b13Own(0xff3b30, false, 1), led = b13Mesh(root, G.sph, ledMat, 0.045, 0.045, 0.045, 0.13, 0.15, 0.21);
  const ledGlow = b13Spr(fx, root, "light1", 0xff4a3a, 0.65, 0.055, 0.13, 0.15, 0.24);
  b13Mesh(root, G.cyl, steel, 0.016, 0.34, 0.016, -0.15, 0.32, -0.04);
  b13Mesh(root, G.sph, b13Mat(0x9fe8ff, true, 0.8), 0.03, 0.03, 0.03, -0.15, 0.5, -0.04);
  const scanG = dfxGeom("b13scanCone", function () { return new THREE.ConeGeometry(1, 1, 16, 1, true); });
  const scan = new THREE.Mesh(scanG, b13Mat(0x4cc8ff, true, 0.18)); scan.position.set(0, 0.1, 1.1); scan.rotation.x = -Math.PI / 2; scan.scale.set(0.55, 1.5, 0.55); root.add(scan);
  const sp = b13Spr(fx, root, "magic5", 0x4cc8ff, 0.4, 0.1, 0, 0.06, 0.22);
  fx.doneFns = [function () { try { lens.material.dispose(); ledMat.dispose(); lensRing.material.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 24, true), gl = dfxLayer(fx, "magic5", "add", "bill", 20, true), sk = dfxLayer(fx, "spark4", "add", "bill", 16, true);
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; b13Card(i % 2 ? sm : gl, P.x + Math.cos(a) * 0.18, P.y + Math.sin(a) * 0.18, P.z + 0.2, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.3, T0 + i * 0.008, 0.35, 0.25, 0.6, i % 2 ? 0.78 : 0.3, i % 2 ? 0.9 : 0.8, 1.0, 0.45, { rot: a, rspd: 2.4, fo: 0.6, shrink: 0.3 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const blink = (age % 1.6) < 0.35 ? 1 : 0.08, fl = Math.max(0, 1 - age / 0.4);
    led.material.opacity = 1; led.material.color.setHex(blink > 0.5 ? 0xff3428 : 0x551410); ledGlow.material.opacity = 0.75 * blink; lensGlow.material.opacity = 0.24 + 0.1 * Math.sin(age * 6); lensGlow.scale.setScalar(0.75 + 0.12 * Math.sin(age * 6));
    sp.material.opacity = 0.32 * fl; sp.scale.setScalar(0.8 + age * 1.6); scan.material.opacity = 0.08 + 0.06 * Math.sin(age * 4);
    fx._ne -= dt; if (fx._ne <= 0 && age < 0.9) { fx._ne = 0.07; const a = age * 4.2; for (let i = 0; i < 2; i++) { const aa = a + i * 3.14;
        b13E(i ? gl : sm, P.x + Math.cos(aa) * 0.28, P.y + 0.1 + Math.sin(aa) * 0.28, P.z + 0.28, Math.cos(aa) * 0.9, 0.4 + Math.sin(aa) * 0.5, 0.4, 0.45, 0.28, 0.7, i ? 0.4 : 0.78, i ? 0.8 : 0.9, 1.0, 0.5, { rot: aa, rspd: 2.2, fo: 0.55, shrink: 0.3 }); }
      b13E(sk, P.x, P.y + 0.1, P.z + 0.32, (dfxRnd(age * 7) - 0.5) * 1.2, 0.6 + dfxRnd(age * 9), 0.4, 0.4, 0.14, 0.04, 0.62, 0.88, 1.0, 0.85, { rspd: 3.2, grav: 1.4, fo: 0.5, shrink: 0.4 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Neural Theft: floating cream fedora with dark band and cyan tech strip, gold-cyan scan pillar with rising motes and reveal rings, orange enemy silhouette at the corpse.
function b13CypherTheftCast(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, TTL = 2.5, fx = dfxNew(TTL, p.x, gy + 1.2, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const cream = b13Mat(0xf0e4c8, false, 0.98), cream2 = b13Mat(0xd8c8a4, false, 0.98), navy = b13Mat(0x1a2030, false, 0.98), gold = b13Mat(0xffc45a, true, 0.9), cyan = b13Mat(0x58d8ff, true, 0.92), orange = b13Mat(0xffa844, true, 0.95);
  const shaftG = dfxGeom("b13shaft", function () { return new THREE.CylinderGeometry(1, 1, 1, 16, 1, true); });
  const shaft = new THREE.Mesh(shaftG, b13Mat(0x64d4ff, true, 0.28)); shaft.scale.set(0.32, 6.2, 0.32); shaft.position.y = 3.1; root.add(shaft);
  const shaft2 = new THREE.Mesh(shaftG, b13Mat(0xffc86a, true, 0.34)); shaft2.scale.set(0.16, 6.4, 0.16); shaft2.position.y = 3.2; root.add(shaft2);
  const hat = new THREE.Group(); hat.position.set(0, 2.35, 0); root.add(hat);
  b13Mesh(hat, G.cyl, cream, 1.02, 0.085, 1.02, 0, 0, 0);
  b13Mesh(hat, G.cyl, cream2, 1.06, 0.045, 1.06, 0, -0.05, 0);
  b13Mesh(hat, G.cyl, cream, 0.56, 0.56, 0.56, 0, 0.32, 0);
  b13Mesh(hat, G.cyl, navy, 0.585, 0.16, 0.585, 0, 0.15, 0);
  b13Mesh(hat, G.cyl, cyan, 0.596, 0.045, 0.596, 0, 0.2, 0);
  b13Mesh(hat, G.cyl, gold, 0.24, 0.05, 0.24, 0, 0.62, 0);
  b13Mesh(hat, G.box, navy, 0.12, 0.2, 0.06, 0, 0.62, 0.5);
  b13Mesh(hat, G.sph, cyan, 0.045, 0.03, 0.03, 0, 0.64, 0.54);
  const hGlow = b13Spr(fx, hat, "magic5", 0x66d8ff, 0.5, 1.15, 0, 0.25, 0);
  const gGlow = b13Spr(fx, root, "magic5", 0xffc45a, 0.5, 1.7, 0, 1.2, 0);
  // orange revealed silhouette on the corpse
  const sil = new THREE.Group(); root.add(sil);
  b13Mesh(sil, b13Cone(), orange, 0.6, 1.7, 0.42, 0, 0.85, 0);
  b13Mesh(sil, G.sph, orange, 0.34, 0.38, 0.32, 0, 1.78, 0);
  b13Mesh(sil, b13Cone(), orange, 0.26, 0.9, 0.2, -0.48, 1.05, 0, 0, 0, 0.5);
  b13Mesh(sil, b13Cone(), orange, 0.26, 0.9, 0.2, 0.48, 1.05, 0, 0, 0, -0.5);
  const sGlow = b13Spr(fx, sil, "magic5", 0xff8a2e, 0.45, 1.4, 0, 1.2, 0);
  const L = { sm: dfxLayer(fx, "vapor3", "norm", "bill", 24, true), gl: dfxLayer(fx, "magic5", "add", "bill", 40, true), sk: dfxLayer(fx, "spark4", "add", "bill", 28, true), st: dfxLayer(fx, "star3", "add", "bill", 20, true), arc: dfxLayer(fx, "arc2", "add", "bill", 22, true), gd: dfxLayer(fx, "magic5", "add", "ground", 12, true) };
  for (let i = 0; i < 18; i++) { const a = i * 0.349, rr = 0.5 + dfxRnd(i * 2.1 + 3) * 0.55, h = 0.2 + dfxRnd(i * 3.3 + 1) * 2.0;
    b13Card(L.gl, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.4, 0.8 + dfxRnd(i + 4), Math.cos(a) * 0.4, T0 + i * 0.012, 0.65 + dfxRnd(i + 6) * 0.5, 0.32, 0.85, i % 3 === 0 ? 0.8 : (i % 3 === 1 ? 0.52 : 1.0), i % 3 === 0 ? 0.46 : (i % 3 === 1 ? 0.32 : 0.42), 1.0, 0.62, { rot: a, rspd: 1.8, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.5 }); }
  for (let i = 0; i < 16; i++) { const a = i * 0.3927, h = (i / 16) * 4.0; b13Card(L.arc, p.x + Math.cos(a) * 0.75, gy + 0.4 + h, p.z + Math.sin(a) * 0.75, -Math.sin(a) * 0.8, 1.0, Math.cos(a) * 0.8, T0 + 0.02 + i * 0.02, 0.55, 0.45, 1.05, i % 2 ? 0.95 : 0.66, i % 2 ? 0.7 : 0.42, i % 2 ? 0.3 : 1.0, 0.7, { rot: i * 1.2, rspd: 2.4, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.5 }); }
  b13Card(L.gd, p.x, gy + 0.06, p.z, 0, 0, 0, T0, TTL * 0.95, 1.0, 2.6, 0.55, 0.72, 0.95, 0.35, { fo: 0.6, shrink: 0 });
  fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.5)), rise = Math.min(1, age / 0.4), rr2 = 1 - Math.pow(1 - rise, 3);
    root.visible = die > 0.02; hat.position.y = 2.2 + 0.18 * rr2 + Math.sin(age * 3.2) * 0.07; hat.rotation.y += dt * 1.4; hat.scale.setScalar(1.15 * (0.9 + 0.1 * rr2));
    hat.scale.multiplyScalar(0.82 + 0.18 * Math.sin(Math.min(1, age * 3) * Math.PI / 2));
    shaft.material.opacity = 0.28 * die; shaft2.material.opacity = 0.34 * die; shaft.scale.set(0.32 * (0.7 + 0.3 * Math.sin(age * 4)), 6.2, 0.32 * (0.7 + 0.3 * Math.sin(age * 4)));
    hGlow.material.opacity = 0.4 * die; hGlow.scale.setScalar(1.05 + 0.15 * Math.sin(age * 6)); gGlow.material.opacity = 0.42 * die; gGlow.scale.setScalar(1.55 + 0.2 * Math.sin(age * 4));
    sil.visible = age > 0.12; const sk2 = Math.min(1, Math.max(0, (age - 0.12) / 0.35)); sil.scale.set(1.05 + 0.35 * sk2, 0.85 + 0.55 * sk2, 1.05 + 0.35 * sk2); sGlow.material.opacity = 0.45 * sk2 * die * (0.8 + 0.2 * Math.sin(age * 7));
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.055; for (let i = 0; i < 2; i++) { const a = age * 4 + i * 3.14, h = 0.2 + ((age * 1.2 + i * 0.5) % 1) * 3.8;
        b13E(i ? L.st : L.gl, p.x + Math.cos(a) * 0.7, gy + h, p.z + Math.sin(a) * 0.7, -Math.sin(a) * 0.5, 1.0, Math.cos(a) * 0.5, 0.5, 0.28, 0.72, i ? 1.0 : 0.95, i ? 0.8 : 0.68, i ? 0.4 : 0.42, 0.55 * die, { rot: a, rspd: 2.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 });
        if (i === 0) b13E(L.sk, p.x + Math.cos(a) * 0.5, gy + 0.3, p.z + Math.sin(a) * 0.5, Math.cos(a) * 0.3, 1.5 + dfxRnd(age * 9), Math.sin(a) * 0.3, 0.45, 0.14, 0.04, 0.96, 0.7, 0.42, 0.85 * die, { rspd: 3.2, grav: 0.8, fo: 0.5, shrink: 0.4 }); }
      if (Math.sin(age * 8) > 0.55) b13E(L.arc, p.x + Math.cos(age * 3) * 0.55, gy + 0.8 + ((age * 2.1) % 1) * 2.4, p.z + Math.sin(age * 3) * 0.55, -Math.sin(age * 3) * 0.6, 0.8, Math.cos(age * 3) * 0.6, 0.38, 0.42, 0.9, 0.62, 0.85, 1.0, 0.65 * die, { rot: age * 4, rspd: 3.0, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.5 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Neural Theft reveal pulse on a tracked enemy: orange spectral silhouette with scanning cyan-gold sparks.
function b13CypherTheftReveal(p, target, secs) { try {
  const TTL = Math.max(0.7, secs || 1.6), T0 = dfxU.value, tp = target && target.position ? target.position : dfxPP(p), fx = dfxNew(TTL, tp.x, tp.y + 1, tp.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(tp.x, tp.y, tp.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const orange = b13Mat(0xff9a3a, true, 0.86);
  b13Mesh(root, b13Cone(), orange, 0.62, 1.75, 0.44, 0, 0.88, 0);
  b13Mesh(root, G.sph, orange, 0.34, 0.38, 0.32, 0, 1.8, 0);
  b13Mesh(root, b13Cone(), orange, 0.26, 0.92, 0.2, -0.48, 1.06, 0, 0, 0, 0.5);
  b13Mesh(root, b13Cone(), orange, 0.26, 0.92, 0.2, 0.48, 1.06, 0, 0, 0, -0.5);
  const sp = b13Spr(fx, root, "magic5", 0xff8a2e, 0.5, 1.7, 0, 1.2, 0), sp2 = b13Spr(fx, root, "magic5", 0x66d8ff, 0.45, 1.3, 0, 1.6, 0);
  const gl = dfxLayer(fx, "magic5", "add", "bill", 28, true), sk = dfxLayer(fx, "spark4", "add", "bill", 20, true), arc = dfxLayer(fx, "arc2", "add", "bill", 16, true);
  for (let i = 0; i < 14; i++) { const a = i * 0.4488, rr = 0.5 + dfxRnd(i + 3) * 0.45, h = 0.2 + dfxRnd(i * 2.1 + 5) * 1.9;
    b13Card(gl, tp.x + Math.cos(a) * rr, tp.y + h, tp.z + Math.sin(a) * rr, -Math.sin(a) * 0.5, 0.9, Math.cos(a) * 0.5, T0 + i * 0.01, 0.6, 0.3, 0.8, 1.0, i % 2 ? 0.55 : 0.38, i % 2 ? 0.2 : 0.86, 0.6, { rot: a, rspd: 2.0, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { if (target && target.position) root.position.copy(target.position); const die = Math.max(0, Math.min(1, (TTL - age) / 0.3));
    root.rotation.y += dt * 0.6; root.scale.setScalar(Math.min(1, 0.55 + age * 3)); sp.material.opacity = 0.45 * die * (0.8 + 0.2 * Math.sin(age * 9)); sp2.material.opacity = 0.4 * die;
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.07; for (let i = 0; i < 2; i++) { const a = age * 3.2 + i * 3.14, rr = 0.45 + dfxRnd(age * 7 + i) * 0.4;
        b13E(i ? sk : gl, root.position.x + Math.cos(a) * rr, root.position.y + 0.2 + ((age * 1.2 + i * 0.4) % 1) * 1.9, root.position.z + Math.sin(a) * rr, -Math.sin(a) * 0.5, 0.9, Math.cos(a) * 0.5, 0.42, 0.18, 0.5, 1.0, i ? 0.6 : 0.55, i ? 0.25 : 0.4, 0.75 * die, { rot: a, rspd: 2.2, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.5 }); }
      if (Math.sin(age * 10) > 0.5) b13E(arc, root.position.x + (dfxRnd(age * 11) - 0.5) * 0.9, root.position.y + 0.5 + dfxRnd(age * 13) * 1.3, root.position.z + 0.2, 0, 0.5, 0, 0.35, 0.34, 0.75, 0.55, 0.8, 1.0, 0.6 * die, { rot: age * 3, rspd: 3.0, fo: 0.5, shrink: 0.3 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// ===== END B13 CYPHER =====
