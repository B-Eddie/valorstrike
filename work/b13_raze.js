// ===== BATCH 13 LOOK PASS: Raze =====
// Boom Bot: larger wheeled teal/olive rover with orange belt, yellow face plate, glowing red sensor eye and front blaster; Blast Pack: chunky orange/yellow satchel with blinking red beacon and glow.
function b13RazeBoomBot() { try {
  const fx = dfxNew(1e9, 0, 0, 0), grp = new THREE.Group(); grp.scale.setScalar(1.72); scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  const G = ifxGeos(), sph = dfxGeom("bb13sph", function () { return new THREE.SphereGeometry(1, 16, 12); }), box = dfxGeom("bb13box", function () { return new THREE.BoxGeometry(1, 1, 1); }), tor = dfxGeom("bb13tor", function () { return new THREE.TorusGeometry(1, 0.2, 8, 22); }), cyl = dfxGeom("bb13cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 12); });
  const chassis = b13Mat(0x1b2228, false, 0.98), teal = b13Mat(0x2fa098, false, 0.98), teal2 = b13Mat(0x257a72, false, 0.98), orange = b13Mat(0xff7a22, false, 0.98), yellow = b13Mat(0xffd044, false, 0.98), dark = b13Mat(0x101418, false, 0.98), steel = b13Mat(0x9aa8b2, false, 0.98);
  const eyeMat = b13Own(0xff3a2a, true, 0.98), hubMat = b13Mat(0x38e0d0, true, 0.9);
  b13Mesh(grp, sph, chassis, 0.34, 0.18, 0.46, 0, 0.22, 0);
  b13Mesh(grp, sph, teal, 0.44, 0.27, 0.52, 0, 0.4, 0.03);
  b13Mesh(grp, sph, teal2, 0.3, 0.17, 0.36, 0, 0.53, 0.05);
  const belt = new THREE.Mesh(tor, orange); belt.scale.set(0.385, 0.385, 0.26); belt.position.set(0, 0.36, 0.01); belt.rotation.x = Math.PI / 2; grp.add(belt);
  const wheels = [];
  for (let sx = -1; sx <= 1; sx += 2) for (let sz = -1; sz <= 1; sz += 2) { const w = new THREE.Mesh(tor, dark); w.scale.set(0.125, 0.125, 0.095); w.position.set(sx * 0.31, 0.14, sz * 0.16); w.rotation.y = Math.PI / 2; grp.add(w); wheels.push(w);
    b13Mesh(grp, cyl, hubMat, 0.045, 0.08, 0.045, sx * 0.31, 0.14, sz * 0.16, 0, 0, Math.PI / 2); }
  b13Mesh(grp, sph, yellow, 0.22, 0.13, 0.08, 0, 0.4, 0.47);
  b13Mesh(grp, box, dark, 0.18, 0.09, 0.04, 0, 0.41, 0.53);
  const eye = b13Mesh(grp, sph, eyeMat, 0.05, 0.055, 0.035, 0, 0.42, 0.56);
  const eyeGlow = b13Spr(null, grp, "light1", 0xff4a32, 0.88, 0.34, 0, 0.42, 0.58);
  b13Mesh(grp, box, steel, 0.18, 0.13, 0.2, 0, 0.29, 0.49);
  b13Mesh(grp, cyl, steel, 0.052, 0.55, 0.052, 0, 0.29, 0.68, Math.PI / 2, 0, 0);
  b13Mesh(grp, cyl, dark, 0.075, 0.13, 0.075, 0, 0.29, 0.95, Math.PI / 2, 0, 0);
  b13Mesh(grp, cyl, hubMat, 0.038, 0.06, 0.038, 0, 0.29, 1.02, Math.PI / 2, 0, 0);
  for (let sx = -1; sx <= 1; sx += 2) { b13Mesh(grp, sph, dark, 0.1, 0.09, 0.13, sx * 0.14, 0.37, 0.31); b13Mesh(grp, b13Cone(), hubMat, 0.06, 0.18, 0.06, sx * 0.18, 0.66, -0.13); b13Mesh(grp, cyl, orange, 0.045, 0.14, 0.045, sx * 0.2, 0.28, -0.34, Math.PI / 2, 0, 0); }
  b13Mesh(grp, box, yellow, 0.1, 0.08, 0.02, 0.2, 0.44, 0.3);
  const topGlow = b13Spr(null, grp, "magic5", 0xffc85a, 0.34, 0.55, 0, 0.42, 0.1);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 44, true), tw = dfxLayer(fx, "twirl1", "add", "bill", 26, true), gl = dfxLayer(fx, "magic5", "add", "bill", 16, true);
  fx.doneFns = [function () { try { eyeMat.dispose(); } catch (e) {} }];
  fx._ne = 0;
  fx.tick = function (dt, age) { const p = grp.position;
    eyeGlow.material.opacity = 0.8 + 0.2 * Math.sin(age * 9); eyeGlow.scale.setScalar(0.3 + 0.06 * Math.sin(age * 9)); topGlow.material.opacity = 0.26 + 0.06 * Math.sin(age * 5);
    for (let i = 0; i < wheels.length; i++) wheels[i].rotation.x += dt * 6;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.065; const a = age * 13, gy = b13Ground(p.x, p.z, p.y);
      b13E(vp, p.x + (dfxRnd(a) - 0.5) * 0.35, gy + 0.12, p.z - 0.35 + (dfxRnd(a + 3) - 0.5) * 0.25, (dfxRnd(a + 5) - 0.5) * 0.3, 0.25, -0.4 - dfxRnd(a + 7) * 0.4, 0.55, 0.32, 0.8, 0.45, 0.44, 0.42, 0.34, { rot: dfxRnd(a + 9) * 6.3, rspd: 0.9, fo: 0.6, shrink: 0.35 });
      if (Math.floor(age * 20) % 2 === 0) b13E(tw, p.x + (dfxRnd(a + 11) - 0.5) * 0.3, gy + 0.52, p.z + (dfxRnd(a + 13) - 0.5) * 0.3, (dfxRnd(a + 15) - 0.5) * 0.4, 0.35, (dfxRnd(a + 17) - 0.5) * 0.4, 0.28, 0.16, 0.3, 1.0, 0.48, 0.24, 0.66, { rspd: 2.8, fo: 0.5, shrink: 0.4 });
      if (Math.floor(age * 16) % 3 === 0) b13E(gl, p.x, gy + 0.25, p.z, (dfxRnd(a + 19) - 0.5) * 0.25, 0.3, (dfxRnd(a + 21) - 0.5) * 0.25, 0.4, 0.18, 0.45, 1.0, 0.8, 0.36, 0.45, { rspd: 2.2, fo: 0.55, shrink: 0.3 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Blast Pack: chunky orange satchel with yellow straps, dark end caps, hazard strip, blinking red beacon and a warm pulsing glow.
function b13RazeBlastPack(p) { try {
  const fx = dfxNew(1e9, 0, 0, 0), grp = new THREE.Group(); grp.scale.setScalar(3.0); scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  if (p) { p = dfxPP(p); grp.position.set(p.x, b13Ground(p.x, p.z, p.y) + 0.02, p.z); }
  const G = ifxGeos(), box = dfxGeom("bp13box", function () { return new THREE.BoxGeometry(1, 1, 1); }), sph = dfxGeom("bp13sph", function () { return new THREE.SphereGeometry(1, 14, 10); }), cyl = dfxGeom("bp13cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 12); }), tor = dfxGeom("bp13tor", function () { return new THREE.TorusGeometry(1, 0.22, 7, 18); });
  const dark = b13Mat(0x181c22, false, 0.98), orange = b13Mat(0xff7024, false, 0.98), orange2 = b13Mat(0xff923c, false, 0.98), yellow = b13Mat(0xffdc4a, false, 0.98), steel = b13Mat(0x8c98a4, false, 0.98), red = b13Own(0xff3226, true, 0.98);
  b13Mesh(grp, sph, dark, 0.22, 0.085, 0.22, 0, 0.08, 0);
  b13Mesh(grp, sph, orange, 0.22, 0.125, 0.2, 0, 0.16, 0);
  b13Mesh(grp, sph, orange2, 0.16, 0.09, 0.14, 0, 0.25, 0);
  b13Mesh(grp, box, yellow, 0.035, 0.24, 0.36, 0, 0.19, 0);
  b13Mesh(grp, box, yellow, 0.36, 0.07, 0.07, 0, 0.2, 0.17);
  b13Mesh(grp, box, yellow, 0.06, 0.24, 0.34, 0.14, 0.17, 0);
  b13Mesh(grp, box, dark, 0.09, 0.05, 0.02, -0.09, 0.18, 0.185);
  b13Mesh(grp, box, yellow, 0.09, 0.05, 0.021, 0.02, 0.18, 0.187);
  b13Mesh(grp, box, dark, 0.09, 0.05, 0.02, 0.13, 0.18, 0.185);
  for (let sx = -1; sx <= 1; sx += 2) { b13Mesh(grp, cyl, dark, 0.095, 0.07, 0.095, sx * 0.22, 0.17, 0, 0, 0, Math.PI / 2); b13Mesh(grp, cyl, steel, 0.045, 0.09, 0.045, sx * 0.25, 0.17, 0, 0, 0, Math.PI / 2);
    const st = new THREE.Mesh(tor, yellow); st.scale.setScalar(0.07); st.position.set(sx * 0.165, 0.34, 0); st.rotation.y = Math.PI / 2; grp.add(st); }
  b13Mesh(grp, cyl, steel, 0.022, 0.16, 0.022, 0.09, 0.34, -0.05);
  const beacon = b13Mesh(grp, sph, red, 0.075, 0.075, 0.075, 0, 0.34, 0.03);
  const bglow = b13Spr(null, grp, "light1", 0xff3428, 0.9, 0.28, 0, 0.36, 0.06);
  const wglow = b13Spr(null, grp, "magic5", 0xffb040, 0.4, 0.6, 0, 0.2, 0.08);
  const L = { sm: dfxLayer(fx, "vapor3", "norm", "bill", 20, true), gl: dfxLayer(fx, "magic5", "add", "bill", 18, true), sk: dfxLayer(fx, "spark4", "add", "bill", 12, true), gd: dfxLayer(fx, "magic5", "add", "ground", 6, true) };
  fx.doneFns = [function () { try { red.dispose(); } catch (e) {} }];
  fx._ne = 0;
  fx.tick = function (dt, age) { const p = grp.position, gy = b13Ground(p.x, p.z, p.y), blink = (age % 1.0) < 0.3 ? 1 : 0.06, pulse = blink * (0.7 + 0.3 * Math.sin(age * 22));
    bglow.material.opacity = 0.9 * pulse; bglow.scale.setScalar(0.24 + 0.1 * pulse); red.opacity = 0.98 * Math.max(0.1, blink); wglow.material.opacity = 0.3 + 0.12 * Math.sin(age * 4.2); wglow.scale.setScalar(0.55 + 0.08 * Math.sin(age * 4.2));
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.11; const a = age * 3;
      b13E(L.gl, p.x + Math.cos(a) * 0.22, gy + 0.1, p.z + Math.sin(a) * 0.22, -Math.sin(a) * 0.25, 0.35, Math.cos(a) * 0.25, 0.55, 0.22, 0.58, 1.0, 0.76, 0.32, 0.42, { rot: a, rspd: 2.0, fo: 0.6, shrink: 0.3 });
      if (Math.sin(age * 9) > 0.2) b13E(L.sk, p.x + (dfxRnd(a + 3) - 0.5) * 0.3, gy + 0.25, p.z + (dfxRnd(a + 5) - 0.5) * 0.3, (dfxRnd(a + 7) - 0.5) * 0.35, 0.55, (dfxRnd(a + 9) - 0.5) * 0.35, 0.6, 0.13, 0.035, 1.0, 0.82, 0.36, 0.8, { rspd: 3.0, fo: 0.55, shrink: 0.35 });
      if (Math.sin(age * 5) > 0.3) b13E(L.sm, p.x + (dfxRnd(a + 11) - 0.5) * 0.25, gy + 0.05, p.z + (dfxRnd(a + 13) - 0.5) * 0.25, 0, 0.18, 0, 0.75, 0.22, 0.5, 0.3, 0.28, 0.28, 0.24, { rspd: 1.2, fo: 0.65, shrink: 0.35 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// ===== END B13 RAZE =====
