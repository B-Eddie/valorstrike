// ===== BATCH 13 LOOK PASS: Reyna =====
// Leer: large violet-pink ethereal eye with dark smoke petals, magenta iris and slit pupil; Dismiss: violet spectre wisp vortex; Empress: magenta-violet frenzy burst and flame aura.
function b13ReynaLeer(a, b, travel, windup, active) { try {
  a = dfxPP(a); b = dfxPP(b); const tr = travel || 0.4, wu = windup || 0.4, act = active || 1.6, T0 = dfxU.value, ttl = tr + wu + act + 0.5, fx = dfxNew(ttl, b.x, b.y, b.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(a.x, a.y, a.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const dark = b13Mat(0x1c0838, false, 0.96), dark2 = b13Mat(0x341056, false, 0.92), mag = b13Mat(0xff58d8, true, 0.96), pink = b13Mat(0xffb0f4, true, 0.98), white = b13Mat(0xfff2ff, true, 1);
  const orbG = new THREE.Group(); root.add(orbG);
  b13Mesh(orbG, G.sph, dark, 0.42, 0.36, 0.42, 0, 0, 0);
  b13Mesh(orbG, G.sph, mag, 0.26, 0.22, 0.26, 0, 0, 0);
  b13Mesh(orbG, G.sph, pink, 0.13, 0.12, 0.13, -0.1, 0.08, 0.26);
  for (let i = 0; i < 6; i++) { const ang = i * 1.047; b13Mesh(orbG, b13Cone(), dark2, 0.16, 0.75, 0.2, Math.cos(ang) * 0.34, Math.sin(ang) * 0.3, 0, Math.sin(ang) * 0.35, 0, -Math.cos(ang) * 0.35); }
  const eye = new THREE.Group(); root.add(eye);
  const sclera = b13Mesh(eye, G.sph, dark, 0.92, 0.74, 0.56, 0, 0, 0);
  const iris = b13Mesh(eye, dfxGeom("b13disc", function () { return new THREE.CircleGeometry(1, 28); }), b13Mat(0xb024e8, true, 0.92), 0.56, 0.5, 1, 0, 0, 0.34);
  const iris2 = b13Mesh(eye, dfxGeom("b13disc", function () { return new THREE.CircleGeometry(1, 28); }), b13Mat(0xff8cf0, true, 0.95), 0.42, 0.38, 1, 0, 0, 0.46);
  const halo = b13Mesh(eye, dfxGeom("b13disc", function () { return new THREE.CircleGeometry(1, 28); }), b13Mat(0xff4ce0, true, 0.55), 0.62, 0.58, 1, 0, 0, 0.35);
  const pupil = b13Mesh(eye, dfxGeom("b13pup", function () { return new THREE.PlaneGeometry(1, 1); }), b13Mat(0x180424, false, 0.98), 0.10, 0.46, 1, 0, 0, 0.56);
  const glint = b13Spr(null, eye, "star3", 0xfff0ff, 0.85, 0.5, -0.22, 0.2, 0.6);
  const petals = [];
  for (let i = 0; i < 8; i++) { const ang = i * 0.7854, rr = 0.86 + (i % 2) * 0.15, m = b13Mesh(eye, b13Cone(), i % 2 ? dark2 : dark, 0.26, 1.0 + (i % 3) * 0.25, 0.2, Math.cos(ang) * rr, Math.sin(ang) * rr * 0.8, -0.18, Math.sin(ang) * 0.9 + Math.PI, 0, Math.cos(ang) * 0.9); petals.push({ m, ang }); }
  const aura = b13Spr(fx, eye, "magic5", 0xd44cff, 0.6, 4.6, 0, 0, 0.1), aura2 = b13Spr(fx, eye, "star3", 0xff9cf2, 0.5, 2.2, 0, 0, 0.3);
  const fly = new THREE.Group(); root.add(fly);
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 44, true), vp = dfxLayer(fx, "vapor3", "norm", "bill", 40, true), gl = dfxLayer(fx, "magic5", "add", "bill", 42, true), sk = dfxLayer(fx, "spark4", "add", "bill", 16, true), st = dfxLayer(fx, "star3", "add", "bill", 10, true);
  for (let i = 0; i < 16; i++) { const ang = i * 0.3927 + 0.3, rr = 0.55 + dfxRnd(i * 2.3 + 4) * 0.75;
    b13Card(i % 2 ? sm : vp, b.x + Math.cos(ang) * rr, b.y + Math.sin(ang) * rr * 0.8, b.z + (dfxRnd(i * 1.7) - 0.5) * 0.5, Math.cos(ang) * 0.35, 0.3 + Math.sin(ang) * 0.25, Math.sin(ang) * 0.2, T0 + tr + i * 0.008, act + 0.45, 0.8 + (i % 3) * 0.2, 1.5 + (i % 2) * 0.4, 0.09, 0.03, 0.18, 0.82, { rot: ang, rspd: 0.4, fo: 0.85, shrink: 0.2 }); }
  for (let i = 0; i < 12; i++) { const ang = i * 0.5236; b13Card(gl, b.x + Math.cos(ang) * 0.85, b.y + Math.sin(ang) * 0.7, b.z + 0.1, Math.cos(ang) * 0.4, Math.sin(ang) * 0.35 + 0.2, 0, T0 + tr + 0.02 + i * 0.01, act + 0.2, 0.6, 1.15, 1.0, 0.35, 0.86, 0.42, { rot: ang, rspd: 0.8, fo: 0.8, shrink: 0.25 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const flyK = Math.min(1, age / tr), dep = age >= tr;
    if (!dep) { const k = flyK * flyK * (3 - 2 * flyK); root.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * 0.45, a.z + (b.z - a.z) * k); orbG.visible = true; eye.visible = false; orbG.rotation.z += dt * 6;
      fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.03; const p = root.position; for (let i = 0; i < 2; i++) {
        b13E(i ? vp : sm, p.x + (dfxRnd(age * 7 + i * 3) - 0.5) * 0.3, p.y + (dfxRnd(age * 9 + i) - 0.5) * 0.3, p.z + (dfxRnd(age * 11 + i) - 0.5) * 0.3, 0, 0.25, 0, 0.45, 0.45, 1.1, 0.09, 0.03, 0.18, 0.75, { rspd: 1.2, fo: 0.6, shrink: 0.3 });
        b13E(gl, p.x, p.y, p.z, (dfxRnd(age * 13 + i) - 0.5) * 0.4, 0.3, (dfxRnd(age * 15 + i) - 0.5) * 0.4, 0.35, 0.4, 0.92, 1.0, 0.36, 0.86, 0.55, { rspd: 2.0, fo: 0.5, shrink: 0.3 }); } }
    } else { const it = age - tr, open = Math.min(1, it / 0.24), oo = 1 - Math.pow(1 - open, 3), close = Math.max(0, Math.min(1, (ttl - age) / 0.35)), pulse = 1 + 0.06 * Math.sin(it * 7);
      root.position.set(b.x, b.y + Math.sin(it * 2.2) * 0.08, b.z); orbG.visible = false; eye.visible = true;
      try { eye.lookAt(camera.position); } catch (e) {}
      eye.scale.set(0.25 + 0.75 * oo, (0.25 + 0.75 * oo) * pulse, 1) ; eye.scale.multiplyScalar(close);
      const es = 1.32 * (0.55 + 0.45 * oo); sclera.scale.set(0.92 * es, 0.74 * es, 0.56 * es); iris.scale.set(0.56 * es, 0.5 * es, 1); iris.position.z = 0.34 * es; iris2.scale.set(0.42 * es, 0.38 * es, 1); iris2.position.z = 0.46 * es; halo.scale.set(0.62 * es, 0.58 * es, 1); pupil.scale.set(0.10 * es, 0.46 * es, 1); pupil.position.z = 0.56 * es; glint.position.set(-0.22 * es, 0.2 * es, 0.6 * es); glint.scale.setScalar(0.5 * es);
      for (const pt of petals) { pt.m.rotation.z = Math.sin(it * 2.4 + pt.ang) * 0.14; pt.m.scale.set(0.26 * es, (1.0 + 0.12 * Math.sin(it * 5 + pt.ang)) * es, 0.2 * es); }
      aura.material.opacity = 0.55 * close * (0.7 + 0.3 * Math.sin(it * 5)); aura.scale.setScalar(4.2 + 0.4 * Math.sin(it * 4)); aura2.material.opacity = 0.45 * close; aura2.scale.setScalar(2.0 + 0.3 * Math.sin(it * 6));
      fx._ne -= dt; if (fx._ne <= 0 && close > 0.05) { fx._ne = 0.09; const aa = it * 2.2, rr = 0.9 + 0.2 * Math.sin(it * 3);
        b13E(gl, b.x + Math.cos(aa) * rr, b.y + Math.sin(aa) * rr * 0.7, b.z + 0.2, Math.cos(aa + 1.5) * 0.3, 0.35, 0, 0.55, 0.34, 0.75, 1.0, 0.36, 0.86, 0.42 * close, { rot: aa, rspd: 1.4, fo: 0.6, shrink: 0.3 });
        b13E(sm, b.x - Math.cos(aa) * 1.1, b.y - Math.sin(aa) * 0.8, b.z - 0.2, -Math.cos(aa) * 0.3, -0.15, 0, 0.65, 0.55, 1.1, 0.09, 0.03, 0.18, 0.55 * close, { rot: aa, rspd: 0.6, fo: 0.7, shrink: 0.3 });
        if (Math.sin(it * 11) > 0.3) b13E(sk, b.x + (dfxRnd(it * 7) - 0.5) * 1.4, b.y + (dfxRnd(it * 9) - 0.5) * 1.2, b.z + 0.2, (dfxRnd(it * 11) - 0.5) * 0.5, 0.45, 0, 0.45, 0.14, 0.04, 1.0, 0.45, 0.9, 0.85 * close, { rspd: 3.0, fo: 0.5, shrink: 0.4 });
        if (Math.sin(it * 9 + 1) > 0.4) b13E(st, b.x + (dfxRnd(it * 13) - 0.5) * 1.0, b.y + (dfxRnd(it * 15) - 0.5) * 0.9, b.z + 0.3, 0, 0.3, 0, 0.4, 0.32, 0.8, 1.0, 0.7, 1.0, 0.65 * close, { rspd: 2.2, fo: 0.5, shrink: 0.3 }); } }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Reyna Dismiss (third-person / online): violet ghost column of swirling smoke and magenta flame wisps around the caster.
function b13ReynaDismiss(obj, dur) { try {
  const TTL = Math.max(0.8, dur || 1.5), T0 = dfxU.value, p0 = obj && obj.position ? obj.position : { x: 0, y: 0, z: 0 }, gy = b13Ground(p0.x, p0.z, p0.y), fx = dfxNew(TTL, p0.x, gy + 1.0, p0.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p0.x, gy, p0.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const dark = b13Mat(0x1c0838, false, 0.9), vio = b13Mat(0x8a48ff, true, 0.8), mag = b13Mat(0xff54d4, true, 0.85);
  const shell = b13Mesh(root, G.sph, dark, 0.62, 1.0, 0.6, 0, 1.0, 0);
  for (let i = 0; i < 7; i++) { const a = i * 0.8976; b13Mesh(root, b13Cone(), i % 2 ? vio : mag, 0.16, 1.05 + (i % 3) * 0.3, 0.14, Math.cos(a) * 0.55, 1.0 + (i % 2) * 0.18, Math.sin(a) * 0.55, 0.15, 0, a); }
  const sp = b13Spr(fx, root, "magic5", 0xb65cff, 0.6, 3.4, 0, 1.1, 0), sp2 = b13Spr(fx, root, "star3", 0xff8cf0, 0.5, 1.6, 0, 1.3, 0);
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 42, true), sm2 = dfxLayer(fx, "smoke", "norm", "bill", 30, true), gl = dfxLayer(fx, "magic5", "add", "bill", 34, true), sk = dfxLayer(fx, "spark4", "add", "bill", 16, true);
  for (let i = 0; i < 18; i++) { const a = i * 0.349 + 0.2, rr = 0.45 + dfxRnd(i * 2.3) * 0.35, h = 0.15 + dfxRnd(i * 3.1 + 2) * 2.0;
    b13Card(i % 2 ? sm : sm2, p0.x + Math.cos(a) * rr, gy + h, p0.z + Math.sin(a) * rr, -Math.sin(a) * 0.9, 1.5 + dfxRnd(i + 4) * 1.5, Math.cos(a) * 0.9, T0 + i * 0.008, 0.65 + dfxRnd(i + 6) * 0.3, 0.45 + (i % 3) * 0.14, 1.05 + (i % 2) * 0.3, 0.085, 0.04, 0.19, 0.8, { rot: a, rspd: 1.5, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.4 }); }
  for (let i = 0; i < 16; i++) { const a = i * 0.3927 + 0.4, rr = 0.5 + dfxRnd(i * 1.9 + 3) * 0.35, h = 0.2 + dfxRnd(i * 2.7 + 5) * 1.9;
    b13Card(gl, p0.x + Math.cos(a) * rr, gy + h, p0.z + Math.sin(a) * rr, -Math.sin(a) * 0.8, 1.8 + dfxRnd(i + 2) * 1.4, Math.cos(a) * 0.8, T0 + 0.02 + i * 0.01, 0.5 + dfxRnd(i + 7) * 0.3, 0.3, 0.78, i % 2 ? 1.0 : 0.62, i % 2 ? 0.4 : 0.3, 0.94, 0.58, { rot: a, rspd: 2.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.4)); root.rotation.y += dt * 3.2; root.scale.setScalar(Math.min(1, 0.5 + age * 2.4)); root.visible = die > 0.02;
    sp.material.opacity = 0.58 * die * (0.8 + 0.2 * Math.sin(age * 8)); sp2.material.opacity = 0.48 * die; shell.material.opacity = 0.9 * die;
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.05; const a = age * 4.2; for (let i = 0; i < 2; i++) { const aa = a + i * 3.14, rr = 0.55 + 0.1 * Math.sin(age * 6 + i);
      b13E(i ? sm2 : sm, p0.x + Math.cos(aa) * rr, gy + 0.2 + (age * 0.8 % 1) * 1.8, p0.z + Math.sin(aa) * rr, -Math.sin(aa) * 0.7, 1.3, Math.cos(aa) * 0.7, 0.55, 0.4, 0.95, 0.085, 0.04, 0.19, 0.68 * die, { rot: aa, rspd: 1.4, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.4 });
      b13E(gl, p0.x + Math.cos(aa) * rr * 0.8, gy + 0.3 + (age * 1.1 % 1) * 1.6, p0.z + Math.sin(aa) * rr * 0.8, -Math.sin(aa) * 0.6, 1.6, Math.cos(aa) * 0.6, 0.42, 0.26, 0.7, 1.0, i % 2 ? 0.36 : 0.3, 0.9, 0.5 * die, { rot: aa, rspd: 2.0, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.5 }); }
      if (Math.sin(age * 13) > 0.2) b13E(sk, p0.x + Math.cos(a) * 0.5, gy + 0.3 + (age * 1.4 % 1) * 2.0, p0.z + Math.sin(a) * 0.5, -Math.sin(a) * 0.4, 1.4, Math.cos(a) * 0.4, 0.4, 0.14, 0.04, 1.0, 0.45, 0.9, 0.85 * die, { rspd: 3.4, grav: 0.6, fo: 0.5, shrink: 0.4 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Reyna Empress: magenta-violet frenzy eruption at the caster (ground flares, frenzied front wisps and sparks) visible in first person.
function b13ReynaEmpressCast(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, TTL = 2.1, fx = dfxNew(TTL, p.x, gy + 1.05, p.z);
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const sp = b13Spr(fx, root, "magic5", 0xd44cff, 0.55, 4.8, 0, 1.1, 0), sp2 = b13Spr(fx, root, "star3", 0xff9cf2, 0.5, 2.4, 0, 1.2, 0);
  const df = dfxLayer(fx, "smoke", "norm", "bill", 60, true), sm = dfxLayer(fx, "vapor3", "norm", "bill", 54, true), gl = dfxLayer(fx, "magic5", "add", "bill", 54, true), sk = dfxLayer(fx, "spark4", "add", "bill", 30, true), gd = dfxLayer(fx, "vapor3", "norm", "ground", 14, true), gw = dfxLayer(fx, "magic5", "add", "ground", 14, true);
  for (let i = 0; i < 34; i++) { const a = dfxRnd(i * 2.1 + 3) * 6.283, rr = 0.6 + dfxRnd(i * 1.7 + 2) * 1.5;
    b13Card(i % 2 ? df : sm, p.x + Math.cos(a) * rr, gy + 0.2 + dfxRnd(i * 3.3 + 1) * 1.9, p.z + Math.sin(a) * rr, Math.cos(a) * 1.2, 1.3 + dfxRnd(i + 4) * 1.2, Math.sin(a) * 1.2, T0 + i * 0.005, 0.65 + dfxRnd(i + 6) * 0.3, 0.6 + (i % 3) * 0.2, 1.4 + (i % 2) * 0.4, 0.115, 0.05, 0.24, 0.9, { rot: a, rspd: 1.4, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.4 }); }
  for (let i = 0; i < 26; i++) { const a = dfxRnd(i * 1.3 + 1) * 6.283, rr = 0.5 + dfxRnd(i * 2.9 + 4) * 1.3;
    b13Card(gl, p.x + Math.cos(a) * rr, gy + 0.25 + dfxRnd(i * 1.9 + 5) * 1.8, p.z + Math.sin(a) * rr, Math.cos(a) * 1.3, 1.6 + dfxRnd(i + 2) * 1.2, Math.sin(a) * 1.3, T0 + 0.01 + i * 0.007, 0.5 + dfxRnd(i + 5) * 0.35, 0.3, 0.78, i % 3 === 0 ? 0.6 : 1.0, i % 3 === 0 ? 0.3 : 0.44, 0.95, 0.45, { rot: a, rspd: 2.0, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.6 }); }
  for (let i = 0; i < 18; i++) { b13Card(sk, p.x + (dfxRnd(i * 3.7) - 0.5) * 2.6, gy + 0.15 + dfxRnd(i * 4.3) * 1.6, p.z + (dfxRnd(i * 5.1) - 0.5) * 2.6, (dfxRnd(i + 2) - 0.5) * 2.4, 2.0 + dfxRnd(i + 5) * 1.8, (dfxRnd(i + 4) - 0.5) * 2.4, T0 + 0.01 + i * 0.012, 0.55 + dfxRnd(i) * 0.35, 0.17, 0.05, i % 2 ? 1.0 : 0.62, i % 2 ? 0.42 : 0.3, 0.95, 0.92, { rspd: 3.6, grav: 1.2, fo: 0.5, shrink: 0.4 }); }
  b13Card(gd, p.x, gy + 0.05, p.z, 0, 0, 0, T0, 1.5, 1.2, 4.6, 0.09, 0.03, 0.19, 0.75, { fo: 0.5, shrink: 0 });
  b13Card(gw, p.x, gy + 0.06, p.z, 0, 0, 0, T0, 1.35, 0.8, 3.6, 0.82, 0.3, 0.82, 0.38, { fo: 0.5, shrink: 0 });
  const vTmp = new THREE.Vector3(); fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.55)), k = Math.min(1, age / 0.35); root.rotation.y += dt * 2.0; root.scale.setScalar(0.35 + 0.65 * (1 - Math.pow(1 - k, 3))); root.visible = die > 0.02;
    sp.material.opacity = 0.55 * Math.max(0, 1 - age / 0.45) * die; sp.scale.setScalar(4.4 + age * 3.2); sp2.material.opacity = 0.48 * Math.max(0, 1 - age / 0.7) * die; sp2.scale.setScalar(2.2 + age * 1.8);
    let fwx = -Math.sin(typeof yaw === "number" ? yaw : 0), fwz = -Math.cos(typeof yaw === "number" ? yaw : 0); try { camera.getWorldDirection(vTmp); const fl = Math.hypot(vTmp.x, vTmp.z) || 1; fwx = vTmp.x / fl; fwz = vTmp.z / fl; } catch (e) {}
    const rtx = -fwz, rtz = fwx; fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.055; for (let i = 0; i < 3; i++) { const lat = (i - 1) * 1.3 + (dfxRnd(age * 11 + i) - 0.5) * 0.7, fw = 2.2 + dfxRnd(age * 9 + i) * 1.3, h = 0.25 + ((age * 0.9 + i * 0.31) % 1) * 1.9;
        const x = p.x + fwx * fw + rtx * lat, z = p.z + fwz * fw + rtz * lat;
        if (i < 2) b13E(i ? sm : df, x, h, z, rtx * (i - 1) * 0.3, 1.25, rtz * (i - 1) * 0.3, 0.52, 0.36, 0.82, 0.11, 0.05, 0.24, 0.68 * die, { rot: age * 2 + i, rspd: 1.5, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.4 });
        b13E(gl, x + rtx * 0.1, h + 0.1, z + rtz * 0.1, rtx * (i - 1) * 0.2, 1.7, rtz * (i - 1) * 0.2, 0.42, 0.2, 0.55, i % 3 === 0 ? 0.62 : 1.0, i % 3 === 0 ? 0.32 : 0.44, 0.95, 0.48 * die, { rot: age * 2.4 + i, rspd: 2.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.6 });
        if (i === 1 && Math.sin(age * 13) > 0.1) b13E(sk, x, gy + 0.3 + dfxRnd(age * 17) * 1.5, z, 0, 1.6, 0, 0.4, 0.14, 0.04, 1.0, 0.5, 0.92, 0.85 * die, { rspd: 3.4, grav: 0.5, fo: 0.5, shrink: 0.4 }); } }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// First-person Dismiss / Empress screen energy: original DOM veil plus world-space wisp aura at the lower edges and front of the view (so it reads in captures and gameplay).
function b13ReynaVeil(kind, seconds) { try {
  reyCss(); const d = document.createElement("div"); d.className = "reyV reyV" + kind; document.body.appendChild(d); requestAnimationFrame(function () { d.classList.add("on"); });
  const emp = kind === "Emp", TTL = emp ? 3600 : Math.max(0.8, seconds || 1.5), fx = dfxNew(TTL, player.x, (player.y || 0) + 1.2, player.z);
  fx.doneFns = [function () { try { d.classList.remove("on"); setTimeout(function () { d.remove(); }, 300); } catch (e) {} }];
  const hc = emp ? [1.0, 0.34, 0.86] : [0.62, 0.34, 1.0], hc2 = emp ? [1.0, 0.58, 0.94] : [0.46, 0.28, 1.0], dc = emp ? [0.14, 0.04, 0.24] : [0.1, 0.05, 0.2];
  const L = { sm: dfxLayer(fx, "vapor3", "norm", "bill", 110, true), dk: dfxLayer(fx, "smoke", "norm", "bill", 70, true), gl: dfxLayer(fx, "magic5", "add", "bill", 130, true), sk: dfxLayer(fx, "spark4", "add", "bill", 50, true), st: dfxLayer(fx, "star3", "add", "bill", 34, true) };
  const aura = b13Spr(fx, scene, "magic5", emp ? 0xff5cd8 : 0x8a54ff, 0.2, 5.6, player.x, (player.y || 0) + 0.8, player.z);
  const vTmp = new THREE.Vector3(); fx._na = 0;
  fx.tick = function (dt, age) { const px = player.x, pz = player.z, gy = b13Ground(px, pz, player.y), die = emp ? Math.max(0, Math.min(1, (TTL - age) / 0.5)) : Math.max(0, Math.min(1, (TTL - age) / 0.35));
    aura.position.set(px, gy + 0.9, pz); aura.material.opacity = (emp ? 0.22 : 0.16) * die * (0.8 + 0.2 * Math.sin(age * 7)); aura.scale.setScalar(5.2 + 0.5 * Math.sin(age * 5));
    let fwx = -Math.sin(typeof yaw === "number" ? yaw : 0), fwz = -Math.cos(typeof yaw === "number" ? yaw : 0); try { camera.getWorldDirection(vTmp); const fl = Math.hypot(vTmp.x, vTmp.z) || 1; fwx = vTmp.x / fl; fwz = vTmp.z / fl; } catch (e) {}
    const rtx = -fwz, rtz = fwx;
    fx._na -= dt; if (fx._na <= 0 && die > 0.03) { fx._na = 0.045;
      for (let s = -1; s <= 1; s += 2) { const fw = 1.7 + (s > 0 ? 0.15 : 0), lat = s * (1.15 + 0.1 * Math.sin(age * 5 + s)), x = px + fwx * fw + rtx * lat, z = pz + fwz * fw + rtz * lat, h = gy + 0.35 + ((age * 1.25 + (s > 0 ? 0.55 : 0)) % 1) * (emp ? 1.85 : 1.55);
        b13E(L.gl, x, h, z, -rtx * s * 0.25, 0.95, -rtz * s * 0.25, 0.5, 0.22, 0.6, hc[0], hc[1], hc[2], (emp ? 0.56 : 0.46) * die, { rot: age * 2 + s, rspd: 2.4, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.7 });
        b13E(L.sm, x + rtx * s * 0.2, gy + 0.2 + ((age * 0.8 + (s > 0 ? 0.45 : 0.1)) % 1) * 1.5, z + rtz * s * 0.2, -rtx * s * 0.15, 0.85, -rtz * s * 0.15, 0.6, 0.36, 0.78, dc[0], dc[1], dc[2], 0.52 * die, { rspd: 1.3, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.5 });
        if (Math.sin(age * 13 + s) > 0.35) b13E(L.st, x, h + 0.2, z, 0, 0.5, 0, 0.4, 0.26, 0.62, hc2[0], hc2[1], hc2[2], 0.55 * die, { rspd: 2.2, fo: 0.5, shrink: 0.3 }); }
      for (let i = 0; i < 2; i++) { const lat = (i ? 1 : -1) * (0.4 + dfxRnd(age * 7 + i) * 0.7), fw = 2.5 + dfxRnd(age * 9 + i) * 0.9, x = px + fwx * fw + rtx * lat, z = pz + fwz * fw + rtz * lat, h = gy + 0.5 + ((age * 1.05 + i * 0.45) % 1) * (emp ? 1.7 : 1.3);
        b13E(L.gl, x, h, z, -rtx * 0.3, 0.9, -rtz * 0.3, 0.5, 0.2, 0.52, hc2[0], hc2[1], hc2[2], 0.44 * die, { rot: age * 2 + i, rspd: 2.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 });
        if (emp || age < 0.5) b13E(L.dk, x - fwx * 0.5, gy + 0.15 + ((age * 0.9 + i * 0.4) % 1) * 1.2, z - fwz * 0.5, 0, 0.7, 0, 0.55, 0.5, 0.95, dc[0], dc[1], dc[2], 0.45 * die, { rspd: 1.1, fo: 0.65, shrink: 0.3 }); }
      if (Math.sin(age * 15) > 0.1) b13E(L.sk, px + fwx * 2.0 + rtx * (dfxRnd(age * 13) - 0.5) * 2.4, gy + 0.3 + dfxRnd(age * 17) * 1.6, pz + fwz * 2.0 + rtz * (dfxRnd(age * 19) - 0.5) * 2.4, 0, 1.4, 0, 0.42, 0.14, 0.04, hc2[0], hc2[1], hc2[2], 0.85 * die, { rspd: 3.4, grav: 0.5, fo: 0.5, shrink: 0.4 });
    }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// ===== END B13 REYNA =====
