// ---------- HARBOR (shared dfx runtime, real CC0 textures) ----------
var b5HbH = [];
function b5HbAdd(h) { if (h) b5HbH.push(h); return h; }
function hbxEnd(h) { dfxEnd(h); }
function hbxReset() { while (b5HbH.length) { try { dfxEnd(b5HbH.pop()); } catch (e) {} } }

// Thrown water orb (Cascade / Storm Surge cast) with splash trail.
function hbxSurgeOrb(p0) { try {
  const G = ifxGeos(), root = new THREE.Group(); if (p0) root.position.set(p0.x, p0.y || 1, p0.z);
  const orb = b5Mesh(root, G.sph, dfxMeshMat("vapor3", "norm", 0x9be8ee, 0.8, false), 0.28, 0.28, 0.28, 0, 0, 0);
  b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0xbff6fa, 0.65, false), 0.13, 0.13, 0.13, 0, 0, 0);
  const gl = dfxSprite("magic5", 0x7adce8, 0.5, 1.0); root.add(gl);
  scene.add(root);
  const fx = dfxNew(600, root.position.x, root.position.y, root.position.z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "vapor2", "norm", "bill", 40, true), sp = dfxLayer(fx, "spark1", "add", "bill", 26, true);
  fx._ne = 0; fx.tick = function (dt, age) { orb.rotation.y += dt * 3; const p = root.position, s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.04;
    for (let k = 0; k < 2; k++) { dfxCardEmit(tr, p.x + (dfxRnd(age * 7 + k) - 0.5) * 0.2, p.y + (dfxRnd(age * 9 + k) - 0.5) * 0.2, p.z + (dfxRnd(age * 11 + k) - 0.5) * 0.2, (dfxRnd(age * 13 + k) - 0.5) * 0.3, -0.35, (dfxRnd(age * 17 + k) - 0.5) * 0.3, s, 0.4, 0.22, 0.62, 0.62, 0.86, 0.92, 0.55, 0, 1.2, 0, 0.1, 0.5, 0.35, 1, 1);
      if (k === 1) dfxCardEmit(sp, p.x, p.y, p.z, (dfxRnd(age * 21) - 0.5) * 0.6, 0.2, (dfxRnd(age * 25) - 0.5) * 0.6, s, 0.3, 0.1, 0.04, 0.75, 0.95, 1.0, 0.7, 0, 3.0, 2, 0.05, 0.45, 0.45, 1, 1); } } };
  const h = dfxHandle(fx);
  h.setPos = function (p) { try { root.position.set(p.x, p.y, p.z); fx.cx = p.x; fx.cy = p.y; fx.cz = p.z; } catch (e) {} };
  h.move = function (x, y, z) { root.position.set(x, y, z); fx.cx = x; fx.cy = y; fx.cz = z; };
  return b5HbAdd(h);
} catch (e) { dfxErr(e); return null; } }

// Cascade: rolling wall of water with foam crest, advances forward.
function hbxCascade(p, r, life, yaw) { try {
  p = dfxPP(p); const W = r || 7, D = life && life.dist ? life.dist : 12, TTL = 2.2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, Y = yaw || 0;
  const ux = Math.sin(Y), uz = Math.cos(Y), sx = -uz, sz = ux, H = 3.0, Rc = W * 0.9, TH = W / Rc;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = Y;
  const geo = new THREE.CylinderGeometry(Rc, Rc + 0.55, H, 28, 3, true, -TH / 2, TH); geo.translate(0, H / 2, -Rc);
  { const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const yy = pa.getY(i), kk = Math.max(0, yy / H); pa.setZ(i, pa.getZ(i) + 0.46 * kk * kk); } pa.needsUpdate = true; geo.computeVertexNormals(); }
  scene.add(root);
  const wall = b5Mesh(root, geo, dfxMeshMat("vapor3", "norm", 0x2f9fc0, 0.82, false), 1, 1, 1, 0, 0, 0); wall.renderOrder = 4; wall.material.side = THREE.DoubleSide;
  const inner = b5Mesh(root, geo, dfxMeshMat(null, "norm", 0x0a3a52, 0.34, false), 0.975, 0.95, 0.97, 0, 0, -0.05); inner.renderOrder = 3; inner.material.side = THREE.DoubleSide;
  const lipG = new THREE.CylinderGeometry(Rc + 0.42, Rc + 0.84, 0.86, 28, 2, true, -TH / 2, TH); lipG.translate(0, H - 0.08, -Rc + 0.46); const lip = b5Mesh(root, lipG, dfxMeshMat("smoke", "norm", 0xebfcff, 0.97, false), 1, 1, 1, 0, 0, 0); lip.renderOrder = 7; lip.material.side = THREE.DoubleSide;
  const lip2G = new THREE.CylinderGeometry(Rc + 0.12, Rc + 0.4, 0.38, 28, 1, true, -TH / 2, TH); lip2G.translate(0, H + 0.2, -Rc + 0.2); const lip2 = b5Mesh(root, lip2G, dfxMeshMat("smoke", "norm", 0xd8f6ff, 0.82, false), 1, 1, 1, 0, 0, 0); lip2.renderOrder = 8; lip2.material.side = THREE.DoubleSide;
  // breaking-wave profile: a curling lip and a second water sheet behind the face
  const curlG = new THREE.CylinderGeometry(Rc + 0.95, Rc + 1.35, 1.15, 28, 2, true, -TH / 2, TH); curlG.translate(0, H - 0.02, -Rc + 0.95);
  const curl = b5Mesh(root, curlG, dfxMeshMat("vapor3", "norm", 0x2f9fc0, 0.9, false), 1, 1, 1, 0, 0, 0); curl.renderOrder = 7; curl.material.side = THREE.DoubleSide;
  const curlFoamG = new THREE.CylinderGeometry(Rc + 1.0, Rc + 1.4, 0.42, 28, 1, true, -TH / 2, TH); curlFoamG.translate(0, H + 0.45, -Rc + 1.0);
  const curlFoam = b5Mesh(root, curlFoamG, dfxMeshMat("smoke", "norm", 0xeafcff, 0.9, false), 1, 1, 1, 0, 0, 0); curlFoam.renderOrder = 8; curlFoam.material.side = THREE.DoubleSide;
  const fx = dfxNew(TTL, p.x, gy + 1.4, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { geo.dispose(); lipG.dispose(); lip2G.dispose(); curlG.dispose(); curlFoamG.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 90, true), vp = dfxLayer(fx, "vapor3", "norm", "bill", 70, true), gw = dfxLayer(fx, "magic5", "add", "bill", 24, true), tg = dfxLayer(fx, "vapor3", "norm", "ground", 50, true), rl = dfxLayer(fx, "light1", "add", "ground", 20, true);
  const flow = dfxLayer(fx, "vapor3", "norm", "bill", 70, false);
  for (let i = 0; i < 10; i++) { const u = dfxRnd(i * 2.3 + 1), off = (u - 0.5) * W * 0.95, h = 0.25 + dfxRnd(i * 1.7 + 3) * (H + 0.8), back = 0.1 + dfxRnd(i + 5) * 0.8;
    const wx = p.x + sx * off - ux * back, wz = p.z + sz * off - uz * back;
    dfxCard(flow, wx, gy + h, wz, -ux * 0.5, -0.25 - dfxRnd(i + 7) * 0.4, -uz * 0.5, T0 + 0.04 + i * 0.006, 0.9, 0.8, 1.8, 0.1, 0.4, 0.55, 0.7, dfxRnd(i * 5) * 6.3, 0.8, 1.2, 0.08, 0.6, 0.25, 1, 1); }
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { const k = Math.min(1, age / TTL), e = 1 - Math.pow(1 - k, 2), px = p.x + ux * D * e, pz = p.z + uz * D * e, die = Math.min(1, age / 0.15) * Math.min(1, (TTL - age) / 0.45);
    root.position.set(px, gy, pz); fx.cx = px; fx.cz = pz; root.visible = die > 0.02; root.scale.setScalar(0.7 + 0.3 * Math.min(1, age / 0.4));
    const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.04;
      for (let i = 0; i < 5; i++) { const off = (dfxRnd(age * 7 + i * 3.1) - 0.5) * W * 0.96, crest = i < 2, h = crest ? 2.55 + dfxRnd(age * 11 + i * 5) * 0.8 : 0.25 + dfxRnd(age * 11 + i * 5) * 2.2, back = 0.1 + dfxRnd(age * 13 + i) * (crest ? 0.4 : 0.8), wx = px + sx * off - ux * back, wz = pz + sz * off - uz * back;
        if (crest) dfxCardEmit(sm, wx, gy + h, wz, -ux * 0.35 + (dfxRnd(age * 17 + i) - 0.5) * 0.35, 0.32 + dfxRnd(age * 19 + i) * 0.3, -uz * 0.35 + (dfxRnd(age * 23 + i) - 0.5) * 0.35, s, 0.58, 1.15, 2.6, 0.84, 0.96, 1.0, 0.95 * die, dfxRnd(age * 29 + i) * 6.3, 0.9, 0, 0.07, 0.55, 0.22, 1, 1, 9, dfxRnd(i * 3) * 4);
        else dfxCardEmit(vp, wx, gy + h, wz, -ux * 0.5 + (dfxRnd(age * 17 + i) - 0.5) * 0.35, 0.25 + dfxRnd(age * 19 + i) * 0.3, -uz * 0.5 + (dfxRnd(age * 23 + i) - 0.5) * 0.35, s, 0.5, 0.8, 1.75, 0.11, 0.42, 0.56, 0.86 * die, dfxRnd(age * 29 + i) * 6.3, 0.9, 0, 0.09, 0.55, 0.25, 1, 1);
        if (i === 0) dfxCardEmit(gw, px + sx * off + ux * 0.1, gy + h * 0.7, pz + sz * off + uz * 0.1, ux * 0.2, 0.2, uz * 0.2, s, 0.35, 0.55, 1.15, 0.76, 0.95, 1.0, 0.28 * die, 0, 1.4, 0, 0.1, 0.5, 0.3, 1, 1); } }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.07; for (let i = 0; i < 3; i++) { const off = (i - 1) * W * 0.42; dfxCardEmit(tg, px + sx * off - ux * 0.4, gy + 0.05, pz + sz * off - uz * 0.4, -ux * 0.25, 0, -uz * 0.25, s, 0.5, 0.9, 2.2, 0.16, 0.42, 0.54, 0.65 * die, dfxRnd(age * 53 + i) * 6.3, 0.5, 0, 0.15, 0.5, 0.2, 1, 1);
      dfxCardEmit(rl, px + sx * off, gy + 0.055, pz + sz * off, 0, 0, 0, s, 0.32, 0.9, 2.0, 0.4, 0.65, 0.82, 0.24 * die, 0, 0, 0, 0.12, 0.4, 0, 1, 1.7); } } };
  return b5HbAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
function hbxSurge(p, r, life) { return hbxCascade(p, r, life, 0); }

// High Tide: long water wall extending behind the wall head; handle.setPos/setDir follow the caller.
function hbxHighTide(p0, yaw0, opts) { try {
  const O = opts || {}, L = O.dist || 18, W = O.width || 9, H = O.height || 4.2, TTL = Math.max(2, O.life || 12) + 0.8, T0 = dfxU.value;
  const pc = p0 ? dfxPP(p0) : { x: 0, y: 0, z: 0 }, gy = dfxGY(pc.x, pc.z, pc.y);
  const root = new THREE.Group(); root.position.set(pc.x, gy, pc.z); root.rotation.y = yaw0 || 0;
  const Rr = L * 0.7, THw = W / Rr;
  const boxG = new THREE.CylinderGeometry(Rr, Rr + 0.25, H, 28, 3, true, -THw / 2, THw); boxG.translate(0, H / 2, -Rr);
  { const pa = boxG.attributes.position; for (let i = 0; i < pa.count; i++) { const yy = pa.getY(i), kk = Math.max(0, yy / H); pa.setZ(i, pa.getZ(i) + 0.5 * kk * kk); } pa.needsUpdate = true; boxG.computeVertexNormals(); }
  const wall = b5Mesh(root, boxG, dfxMeshMat("vapor3", "norm", 0x18627f, 0.97, false), 1, 1, 1, 0, 0, 0); wall.renderOrder = 4; wall.material.side = THREE.DoubleSide;
  const inner = b5Mesh(root, boxG, dfxMeshMat(null, "norm", 0x062f47, 0.97, false), 0.975, 0.94, 0.975, 0, 0, -0.02); inner.renderOrder = 3; inner.material.side = THREE.DoubleSide;
  const lipG = new THREE.CylinderGeometry(Rr + 0.34, Rr + 0.78, 0.92, 28, 2, true, -THw / 2, THw); lipG.translate(0, H - 0.1, -Rr + 0.4);
  const lip = b5Mesh(root, lipG, dfxMeshMat("smoke", "norm", 0xeafbff, 0.97, false), 1, 1, 1, 0, 0, 0); lip.renderOrder = 7; lip.material.side = THREE.DoubleSide;
  const lip2G = new THREE.CylinderGeometry(Rr + 0.08, Rr + 0.34, 0.38, 28, 1, true, -THw / 2, THw); lip2G.translate(0, H + 0.18, -Rr + 0.18);
  const lip2 = b5Mesh(root, lip2G, dfxMeshMat("smoke", "norm", 0xd6f6ff, 0.82, false), 1, 1, 1, 0, 0, 0); lip2.renderOrder = 8; lip2.material.side = THREE.DoubleSide;
  scene.add(root);
  const fx = dfxNew(TTL, pc.x - Math.sin(yaw0 || 0) * L * 0.5, gy + H / 2, pc.z - Math.cos(yaw0 || 0) * L * 0.5);
  fx.objs.push(root);
  fx.doneFns = [function () { try { boxG.dispose(); lipG.dispose(); lip2G.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 120, true), vp = dfxLayer(fx, "vapor2", "norm", "bill", 84, false), gw = dfxLayer(fx, "magic5", "add", "bill", 30, false), grd = dfxLayer(fx, "vapor3", "norm", "ground", 34, false), glr = dfxLayer(fx, "light1", "add", "ground", 22, false);
  // cards placed in world along the wall centerline behind head
  for (let i = 0; i < 36; i++) { const u = (dfxRnd(i * 2.3 + 1) - 0.5) * (W - 0.6), zl = -dfxRnd(i + 3) * L, h = 0.4 + dfxRnd(i * 1.7 + 4) * (H - 0.6), side = i % 2 ? 1 : -1;
    const wx = pc.x + u * Math.cos(yaw0 || 0) + zl * Math.sin(yaw0 || 0), wz = pc.z - u * Math.sin(yaw0 || 0) + zl * Math.cos(yaw0 || 0);
    dfxCard(i % 2 ? sm : vp, wx + Math.cos(yaw0 || 0) * side * (W * 0.25), gy + h, wz - Math.sin(yaw0 || 0) * side * (W * 0.25), 0, 0, 0, T0 + 0.08 + i * 0.006, TTL * 0.93, 1.2, 2.2, i % 2 ? 0.76 : 0.12, i % 2 ? 0.92 : 0.42, i % 2 ? 1.0 : 0.54, i % 2 ? 0.88 : 0.86, dfxRnd(i * 5) * 6.3, 0.4, 0, 0.12, 0.85, 0.18, 1, 1, i % 2 ? 9 : 0, i % 2 ? dfxRnd(i * 3) * 4 : 0); }
  // heavy foam billows along the top leading edge
  for (let i = 0; i < 24; i++) { const zl = -(i / 23) * L, u = (i % 3 - 1) * W * 0.3; const yw = yaw0 || 0, wx = pc.x + u * Math.cos(yw) + zl * Math.sin(yw), wz = pc.z - u * Math.sin(yw) + zl * Math.cos(yw);
    dfxCard(sm, wx, gy + H + 0.08 + dfxRnd(i + 7) * 0.32, wz, 0, 0.2, 0, T0 + 0.08 + i * 0.01, TTL * 0.9, 1.0, 2.0, 0.8, 0.94, 1.0, 0.9, dfxRnd(i * 3) * 6.3, 0.4, 0, 0.1, 0.85, 0.18, 1, 1, 9, dfxRnd(i * 5) * 4); }
  for (let i = 0; i < 12; i++) { const zl = -(i / 11) * L, u = 0; const wx = pc.x + zl * Math.sin(yaw0 || 0), wz = pc.z + zl * Math.cos(yaw0 || 0);
    dfxCard(gw, wx, gy + H + 0.1, wz, 0, 0.25, 0, T0 + 0.1 + i * 0.012, TTL * 0.9, 0.55, 1.0, 0.72, 0.94, 1.0, 0.3, 0, 0.3, 0, 0.14, 0.82, 0.2, 1, 0.5);
    dfxGroundAdd(grd, wx, gy + 0.045, wz, T0, TTL, 1.0, 2.0, 0.14, 0.4, 0.52, 0.6, 0.12, 0.55, 0, 0);
    dfxGroundAdd(glr, wx, gy + 0.052, wz, T0, TTL, 0.7, 1.4, 0.42, 0.68, 0.84, 0.22, 0.12, 0.55, 0, 0); }
  const h = dfxHandle(fx);
  h.obj = root;
  h.setPos = function (p) { try { const yy = Number.isFinite(p.y) ? p.y : gy; root.position.set(p.x, yy, p.z); const yw = root.rotation.y; fx.cx = p.x - Math.sin(yw) * L * 0.5; fx.cy = yy + H / 2; fx.cz = p.z - Math.cos(yw) * L * 0.5; } catch (e) {} };
  h.setDir = function (yw) { try { root.rotation.y = yw; } catch (e) {} };
  fx._ne = 0;
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.5), g = 1 - Math.pow(1 - grow, 3), die = Math.min(1, (TTL - age) / 0.7); root.scale.y = Math.max(0.02, g * (0.25 + 0.75 * die));
    fx._ne -= dt; if (fx._ne <= 0 && age > 0.2) { fx._ne = 0.09; const yw = root.rotation.y; for (let k = 0; k < 2; k++) { const u = (dfxRnd(age * 7 + k * 3.1) - 0.5) * (W - 0.8), zl = -dfxRnd(age * 11 + k * 5) * L;
      const wx = root.position.x + u * Math.cos(yw) + zl * Math.sin(yw), wz = root.position.z - u * Math.sin(yw) + zl * Math.cos(yw);
      dfxCardEmit(sm, wx, gy + H * (0.62 + 0.36 * dfxRnd(age * 13 + k)), wz, 0, 0.35 + dfxRnd(age * 17 + k) * 0.3, 0, dfxU.value, 0.85, 0.9, 1.9, 0.76, 0.93, 1.0, 0.6 * die, dfxRnd(age * 19 + k) * 6.3, 0.5, 0, 0.08, 0.6, 0.22, 1, 1, 9, dfxRnd(k * 3) * 4); } } };
  return b5HbAdd(h);
} catch (e) { dfxErr(e); return null; } }

// Cove: sphere of water shield with foam rim and real vapor texture.
function hbxCove(p, r, life) { try {
  p = dfxPP(p); const R = r || 4.3, TTL = Math.max(1.2, life || 14), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const cy = gy + R * 0.52, root = new THREE.Group(); root.position.set(p.x, cy, p.z);
  const G2 = dfxGeom("b5coveG", function () { return new THREE.SphereGeometry(1, 26, 18); });
  const shell = b5Mesh(root, G2, dfxMeshMat("vapor3", "norm", 0x42c4d2, 0.55, false), R, R * 0.82, R, 0, 0, 0); shell.renderOrder = 3;
  const shell2 = b5Mesh(root, G2, dfxMeshMat("vapor2", "norm", 0x2a8ba4, 0.42, false), R * 0.93, R * 0.77, R * 0.93, 0, 0, 0); shell2.renderOrder = 2;
  const rim = b5Mesh(root, new THREE.TorusGeometry(1, 0.055, 8, 48), dfxMeshMat(null, "add", 0xd8fbff, 0.7, false), R * 0.98, R * 0.98, R * 0.98, 0, -R * 0.42, 0, Math.PI / 2, 0, 0);
  const innerGlow = dfxSprite("magic5", 0x8fe8f2, 0.3, R * 1.0); root.add(innerGlow);
  scene.add(root);
  const fx = dfxNew(TTL, p.x, cy, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { rim.geometry.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 60, false), gw = dfxLayer(fx, "magic5", "add", "bill", 30, false), grd = dfxLayer(fx, "vapor3", "norm", "ground", 10, false), glr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.3 + 0.2, yy = (i % 4) * 0.35 - 0.55, rr = Math.sqrt(Math.max(0.01, 1 - yy * yy)) * R * 0.95;
    dfxCard(sm, p.x + Math.cos(a) * rr, cy + yy * R * 0.78, p.z + Math.sin(a) * rr, Math.cos(a) * 0.08, 0.08, Math.sin(a) * 0.08, T0 + 0.05 + i * 0.008, TTL * 0.95, 0.9, 1.6, 0.7, 0.92, 0.97, 0.34, dfxRnd(i * 5) * 6.3, 0.3, 0, 0.14, 0.85, 0.2, 1, 1, 9, dfxRnd(i * 3) * 4);
    if (i % 3 === 0) dfxCard(gw, p.x + Math.cos(a) * rr * 0.9, cy + yy * R * 0.75, p.z + Math.sin(a) * rr * 0.9, 0, 0.05, 0, T0 + 0.08 + i * 0.01, TTL * 0.9, 0.45, 0.95, 0.5, 0.88, 0.98, 0.24, a, 0.4, 0, 0.15, 0.8, 0.2, 1, 1); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3, rr = R * 0.94; dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.3, p.z + Math.sin(a) * rr, 0, 0.2, 0, T0 + 0.08 + i * 0.01, TTL * 0.92, 0.65, 1.25, 0.8, 0.95, 0.98, 0.3, dfxRnd(i * 7) * 6.3, 0.4, 0, 0.14, 0.85, 0.2, 1, 1, 9, dfxRnd(i * 3) * 4); }
  dfxGroundAdd(grd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.7, R * 1.02, 0.14, 0.4, 0.52, 0.52, 0.12, 0.55, 0, 0);
  dfxGroundAdd(glr, p.x, gy + 0.052, p.z, T0, TTL, R * 0.75, R * 1.02, 0.42, 0.68, 0.84, 0.25, 0.12, 0.55, 0, 0);
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.45), g = 1 - Math.pow(1 - grow, 3), die = Math.max(0, Math.min(1, (TTL - age) / 0.55)); const s = Math.max(0.02, (0.22 + 0.78 * g) * die); root.scale.setScalar(s); root.rotation.y += dt * 0.12; rim.rotation.z += dt * 0.6; innerGlow.material.opacity = 0.28 * die * g; };
  return b5HbAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
function hbxCoveAt(p, dur, r) { try { const m = a18Smoke(p, dur, r, 0x3fa0c0, 0xbfeef2); if (m) m.visible = false; } catch (e) {} return hbxCove(p, r, dur); }

// Reckoning: shallow pool with branching geysers and stun shock rings.
function hbxReckoning(p, yaw, dist, opts) { try {
  p = dfxPP(p); const O = opts || {}, D = dist || 14, TTL = 2.4, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, Y = yaw || 0, ux = Math.sin(Y), uz = Math.cos(Y);
  const fx = dfxNew(TTL, p.x, gy + 1.2, p.z);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 34, false), gl = dfxLayer(fx, "magic5", "add", "ground", 26, false), ring = dfxLayer(fx, "magic5", "add", "ground", 14, false), rl = dfxLayer(fx, "light1", "add", "ground", 14, false);
  const wl = dfxLayer(fx, "vapor3", "norm", "bill", 60, false), sp = dfxLayer(fx, "smoke", "norm", "bill", 44, false), gw = dfxLayer(fx, "magic5", "add", "bill", 30, false), st = dfxLayer(fx, "spark1", "add", "bill", 26, false), beam = dfxBeamLayer(fx, "trace1", "add", 8, false);
  // ground pool along the line
  for (let i = 0; i < 12; i++) { const u = (i / 11) * D, wx = p.x + ux * u, wz = p.z + uz * u, rr = 2.6 + 1.2 * Math.sin(i / 11 * Math.PI);
    dfxGroundAdd(gd, wx, gy + 0.045, wz, T0 + 0.02 + i * 0.02, TTL * 0.9, rr * 0.5, rr, 0.12, 0.36, 0.46, 0.62, 0.14, 0.5, 0, dfxRnd(i) * 6.3);
    dfxGroundAdd(gl, wx, gy + 0.052, wz, T0 + 0.02 + i * 0.02, TTL * 0.85, rr * 0.4, rr * 0.85, 0.56, 0.72, 0.5, 0.26, 0.12, 0.45, 0, dfxRnd(i + 3) * 6.3);
    dfxGroundAdd(rl, wx, gy + 0.058, wz, T0 + 0.02 + i * 0.02, TTL * 0.8, rr * 0.5, rr * 0.9, 0.42, 0.68, 0.82, 0.22, 0.12, 0.5, 0, 0); }
  // geysers along line
  for (let i = 0; i < 6; i++) { const u = 1.5 + (i / 5) * (D - 3), wx = p.x + ux * u, wz = p.z + uz * u, b = T0 + 0.14 + i * 0.13, h = 5.2 + dfxRnd(i + 3) * 2.2;
    dfxBeamAdd(beam, wx, gy + 0.1, wz, wx + (dfxRnd(i + 7) - 0.5) * 0.3, gy + h, wz + (dfxRnd(i + 9) - 0.5) * 0.3, b, 0.9, 1.6, 0.7, 0.55, 0.9, 1.0, 2.2, 0.12, 24, 0.06, 0.55);
    dfxGroundAdd(ring, wx, gy + 0.06, wz, b, 0.6, 0.5, 3.2, 0.6, 0.86, 0.95, 0.65, 0.08, 0.5, 0, 0);
    dfxCard(gw, wx, gy + 1.0, wz, 0, 0.8, 0, b, 0.55, 1.0, 3.2, 0.65, 0.9, 1.0, 0.55, 0, 1.2, 0, 0.08, 0.5, 0.3, 1, 1.7);
    for (let k = 0; k < 8; k++) { const a = k * 0.785 + i * 0.6, rr = 0.2 + dfxRnd(k + i * 3) * 0.75, hh = 1.0 + dfxRnd(k + i + 5) * (h * 0.6);
      dfxCard(k % 2 ? wl : sp, wx + Math.cos(a) * rr, gy + hh, wz + Math.sin(a) * rr, Math.cos(a) * 0.5, 2.2 + dfxRnd(k + i * 2) * 1.4, Math.sin(a) * 0.5, b + 0.02 + k * 0.02, 0.6, 0.65, 1.55, k % 2 ? 0.62 : 0.8, k % 2 ? 0.86 : 0.94, k % 2 ? 0.94 : 1.0, 0.78, a, 1.5, 4, 0.08, 0.5, 0.3, 1, 1.25, k % 2 ? 0 : 8, k % 2 ? 0 : dfxRnd(k + 2) * 4);
      if (k % 3 === 0) dfxCard(st, wx + Math.cos(a) * rr, gy + hh * 0.6, wz + Math.sin(a) * rr, Math.cos(a) * 0.9, 3.0 + dfxRnd(k + i) * 1.6, Math.sin(a) * 0.9, b + 0.03, 0.5, 0.12, 0.04, 0.72, 0.95, 1.0, 0.8, 0, 4.0, 6, 0.05, 0.45, 0.45, 1, 1); } }
  return b5HbAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
