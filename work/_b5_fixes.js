// ---------- BATCH 5 FIXES (Nightfall, KAY/O husk, Aftershock, Mosh Pit) ----------
// Fade Nightfall: one rolling dark wave (curved dense shell + soft dark leading edge), no separate shards.
function fdxNightfall(p, yaw, dist, w, seconds) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), W = w || 9, D = dist || 14, TTL = Math.max(1, seconds || 2.5), T0 = dfxU.value;
  const Y = yaw || 0, ux = Math.sin(Y), uz = Math.cos(Y), sx = -uz, sz = ux, Rc = W * 0.72, TH = W / Rc, H = 3.3;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = Y; scene.add(root);
  const geo = new THREE.CylinderGeometry(Rc, Rc, H, 28, 3, true, -TH / 2, TH); geo.translate(0, H / 2, -Rc);
  const shell = b5Mesh(root, geo, dfxMeshMat("vapor3", "norm", 0x0b0515, 0.98, false), 1, 1, 1, 0, 0, 0); shell.renderOrder = 4;
  const body = b5Mesh(root, geo, dfxMeshMat(null, "norm", 0x05020a, 0.98, false), 0.985, 0.985, 0.985, 0, 0, -0.05); body.renderOrder = 3;
  const fx = dfxNew(TTL, p.x, gy + 1.0, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { geo.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 130, true), vp = dfxLayer(fx, "vapor3", "norm", "bill", 100, true), tw = dfxLayer(fx, "magic5", "add", "bill", 28, true);
  const tg = dfxLayer(fx, "vapor3", "norm", "ground", 80, true), rl = dfxLayer(fx, "light1", "add", "ground", 30, true);
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) {
    const k = Math.min(1, age / TTL), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, px = p.x + ux * D * e, pz = p.z + uz * D * e;
    root.position.set(px, gy, pz); fx.cx = px; fx.cz = pz;
    const vis = Math.min(1, age / 0.16) * Math.min(1, (TTL - age) / 0.32), s = dfxU.value; root.visible = vis > 0.02; root.scale.setScalar(0.75 + 0.25 * Math.min(1, age / 0.35));
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035;
      for (let i = 0; i < 7; i++) { const off = (dfxRnd(age * 7 + i * 3.1) - 0.5) * W * 0.98, h = 0.2 + dfxRnd(age * 11 + i * 5) * 2.9, ahead = 0.08 + dfxRnd(age * 13 + i) * 0.35;
        const bx = px + sx * off + ux * ahead, bz = pz + sz * off + uz * ahead;
        dfxCardEmit(sm, bx, gy + h, bz, -ux * 0.35 + (dfxRnd(age * 17 + i) - 0.5) * 0.35, 0.25 + dfxRnd(age * 19 + i) * 0.35, -uz * 0.35 + (dfxRnd(age * 23 + i) - 0.5) * 0.35, s, 0.5, 1.1, 2.7, 0.21, 0.17, 0.34, 0.92 * vis, dfxRnd(age * 29 + i) * 6.3, 0.9, 0, 0.06, 0.55, 0.25, 1, 1, 9, dfxRnd(i * 3) * 4);
        if (i < 3) dfxCardEmit(vp, bx + ux * 0.12, gy + h, bz + uz * 0.12, ux * 0.25, 0.15, uz * 0.25, s, 0.42, 0.7, 1.6, 0.2, 0.14, 0.34, 0.55 * vis, dfxRnd(age * 31 + i) * 6.3, 1.0, 0, 0.08, 0.5, 0.3, 1, 1);
        if (i === 0 && Math.sin(age * 12) > 0.2) dfxCardEmit(tw, px + sx * off, gy + 0.35 + h * 0.5, pz + sz * off, ux * 0.45, 0.3, uz * 0.45, s, 0.3, 0.55, 1.25, 0.3, 0.14, 0.5, 0.18 * vis, dfxRnd(age * 37) * 6.3, 1.4, 0, 0.1, 0.5, 0.3, 1, 1);
      }
    }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.08;
      for (let i = 0; i < 3; i++) { const off = (i - 1) * W * 0.42; dfxCardEmit(tg, px + sx * off - ux * 0.35, gy + 0.05, pz + sz * off - uz * 0.35, -ux * 0.2, 0, -uz * 0.2, s, 0.45, 1.0, 2.4, 0.05, 0.03, 0.1, 0.72 * vis, dfxRnd(age * 53 + i) * 6.3, 0.5, 0, 0.15, 0.5, 0.2, 1, 1);
        dfxCardEmit(rl, px + sx * off, gy + 0.055, pz + sz * off, 0, 0, 0, s, 0.3, 1.0, 2.0, 0.38, 0.12, 0.58, 0.24 * vis, 0, 0, 0, 0.12, 0.4, 0, 1, 1.8); }
    }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// KAY/O NULL/cmd downed husk: roster humanoid body laid flat, dark with a glowing red core.
function kayxHusk(p, opts) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), O = opts || {}, TTL = Math.max(3, O.ttl || 15), T0 = dfxU.value;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = O.yaw != null ? O.yaw : 0.55;
  let kit = null; try { const K = (typeof XVA !== "undefined" && XVA && XVA.kits) || {}; for (const k in K) { if (/kay/i.test(k) && K[k]) { kit = K[k]; break; } } if (!kit) for (const k in K) { if (K[k] && K[k].gl && K[k].gl.scene) { kit = K[k]; break; } } } catch (e) {}
  let sc = null; if (kit && kit.gl && kit.gl.scene && THREE.SkeletonUtils && THREE.SkeletonUtils.clone) { try { sc = THREE.SkeletonUtils.clone(kit.gl.scene); } catch (e) {} }
  const wr = new THREE.Group(); root.add(wr);
  const darkM = dfxMeshMat(null, "norm", 0x191c24, 0.98, false), dark2 = dfxMeshMat(null, "norm", 0x252a35, 0.97, false);
  if (sc) {
    sc.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(sc), hh = Math.max(0.4, bx.max.y - bx.min.y), k = 2.0 / hh;
    const mm = new Map();
    sc.traverse(function (o) { if (!o.isMesh) return; const sm = o.material; const arr = Array.isArray(sm) ? sm : [sm];
      const out = arr.map(function (a) { let m = mm.get(a && a.uuid); if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7b8498), map: a && a.map || null, side: THREE.DoubleSide, transparent: !!(a && a.transparent), alphaTest: a && a.alphaTest || 0, fog: false, toneMapped: false }); mm.set(a && a.uuid, m); } return m; });
      o.material = Array.isArray(sm) ? out : out[0]; o.visible = true; o.raycast = function () {};
    });
    wr.add(sc); sc.scale.setScalar(k); sc.rotation.x = -Math.PI / 2; sc.position.set(-((bx.min.x + bx.max.x) / 2) * k, 0.38, 1.0);
  } else {
    // fallback humanoid silhouette from rounded primitives (no boxes)
    const capG = dfxGeom("b5cap", function () { return new THREE.CapsuleGeometry(0.16, 0.55, 4, 10); });
    b5Mesh(wr, capG, darkM, 1.25, 1.0, 1.0, 0, 0.3, 0.25, Math.PI / 2, 0, 0); b5Mesh(wr, capG, darkM, 0.9, 0.55, 0.9, 0, 0.34, 0.95, Math.PI / 2, 0, 0);
    b5Mesh(wr, capG, darkM, 0.55, 0.75, 0.55, 0.34, 0.24, 0.05, Math.PI / 2, 0, 0.35); b5Mesh(wr, capG, darkM, 0.55, 0.75, 0.55, -0.34, 0.24, 0.05, Math.PI / 2, 0, -0.35);
  }
  const core = b5Mesh(root, ifxGeos().sph, dfxMeshMat(null, "add", 0xff3b26, 0.98, false), 0.15, 0.1, 0.24, 0, 0.5, -0.12);
  const core2 = b5Mesh(root, ifxGeos().sph, dfxMeshMat(null, "add", 0xffb060, 0.95, false), 0.075, 0.055, 0.12, 0, 0.53, -0.16);
  const glow = dfxSprite("magic5", 0xff3a24, 0.24, 1.0); glow.position.set(0, 0.53, -0.12); root.add(glow);
  scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + 0.35, p.z); fx.objs.push(root); fx.centerObj = root;
  const rl = dfxLayer(fx, "light1", "add", "ground", 24, false), arcg = dfxLayer(fx, "arc2", "add", "ground", 16, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), em = dfxLayer(fx, "spark4", "add", "bill", 44, true), sp = dfxLayer(fx, "arc1", "add", "bill", 16, true);
  for (let k = 0; k < 3; k++) {
    const b = T0 + 0.15 + k * 1.4;
    dfxGroundAdd(rl, p.x, gy + 0.05, p.z, b, 1.1, 0.45, 2.0, 1.0, 0.2, 0.12, 0.3, 0.08, 0.55, 0, 0);
    dfxGroundAdd(arcg, p.x, gy + 0.062, p.z, b, 0.9, 0.4, 1.9, 1.0, 0.3, 0.18, 0.4, 0.08, 0.5, 0, 0);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.3 + k * 0.7, rr = 0.25 + dfxRnd(i + k * 3) * 0.45; dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.25 + dfxRnd(i + k) * 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 0.42 + dfxRnd(i) * 0.35, Math.sin(a) * 0.25, b + 0.03 + i * 0.01, 1.1, 0.35, 1.2, 0.24, 0.2, 0.25, 0.35, dfxRnd(i * 5) * 6.3, 0.8, 0, 0.12, 0.55, 0.35, 1, 1, 9, 0); }
  }
  fx._ne = 0; fx._na = 0; fx.tick = function (dt, age) {
    const s = dfxU.value, pulse = 0.85 + 0.15 * Math.sin(age * 5.5); core.material.opacity = 0.98; core.scale.set(0.15 * pulse, 0.1 * pulse, 0.24 * pulse); glow.scale.setScalar(1.35 + 0.25 * Math.sin(age * 4.2));
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.07; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 7 + i * 3.1) * 6.3, rr = 0.1 + dfxRnd(age * 9 + i * 5) * 0.32; dfxCardEmit(em, p.x + Math.cos(a) * rr, gy + 0.28 + dfxRnd(age * 11 + i) * 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 0.7 + dfxRnd(age * 13 + i) * 0.4, Math.sin(a) * 0.2, s, 0.65, 0.14, 0.04, 1.0, 0.4, 0.22, 0.85, 0, 3.4, 2, 0.05, 0.45, 0.45, 1, 1); } }
    fx._na -= dt; if (fx._na <= 0) { fx._na = 0.55; const a = dfxRnd(age * 19) * 6.3; dfxCardEmit(sp, p.x + Math.cos(a) * 0.12, gy + 0.42, p.z + Math.sin(a) * 0.12, Math.cos(a) * 0.4, 0.45, Math.sin(a) * 0.4, s, 0.3, 0.26, 0.48, 1.0, 0.42, 0.26, 0.65, a, 2.4, 0, 0.08, 0.45, 0.45, 1, 1.3); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Breach Aftershock: solid rolling wall of light (layered curved shells) with a bright leading edge, no flame cards.
function a18AfterBoom(x, y, z, yaw) { try {
  const X = x, Z = z, gy = dfxGY(X, Z, Number.isFinite(y) ? y - 1 : 0), Y = yaw || 0, T0 = dfxU.value;
  const Rc = 5.0, W = 7.4, TH = W / Rc, H = 4.2;
  const root = new THREE.Group(); root.position.set(X, gy, Z); root.rotation.y = Y; scene.add(root);
  const geos = [];
  function arc(r, h, yoff, zoff) { const g = new THREE.CylinderGeometry(r, r, h, 28, 2, true, -TH / 2, TH); g.translate(0, h / 2, -r + zoff); geos.push(g); const m = b5Mesh(root, g, null, 1, 1, 1, 0, yoff, 0); return m; }
  const outer = arc(Rc, H, 0, 0.0); outer.material = dfxMeshMat(null, "add", 0xff5210, 0.34, false); outer.renderOrder = 5;
  const mid = arc(Rc - 0.16, H * 0.94, 0.02, 0.04); mid.material = dfxMeshMat(null, "add", 0xff8224, 0.4, false); mid.renderOrder = 6;
  const inner = arc(Rc - 0.34, H * 0.84, 0.04, 0.08); inner.material = dfxMeshMat(null, "add", 0xffb24c, 0.46, false); inner.renderOrder = 7;
  const edge = arc(Rc + 0.06, 0.26, H - 0.3, 0.05); edge.material = dfxMeshMat(null, "add", 0xfff0c0, 0.9, false); edge.renderOrder = 8;
  const edgeL = arc(Rc + 0.06, 0.2, 0.06, 0.05); edgeL.material = dfxMeshMat(null, "add", 0xffe2a0, 0.82, false); edgeL.renderOrder = 8;
  const sideG = new THREE.PlaneGeometry(0.45, H); geos.push(sideG);
  const fade = dfxNew(1.25, X, gy + 1.2, Z); fade.objs.push(root); fade.centerObj = root;
  fade.doneFns = [function () { for (let i = 0; i < geos.length; i++) { try { geos[i].dispose(); } catch (e) {} } }];
  const glr = dfxLayer(fade, "light1", "add", "ground", 10, false), garc = dfxLayer(fade, "arc2", "add", "ground", 8, false);
  dfxGroundAdd(glr, X, gy + 0.05, Z, T0, 0.9, 1.2, W * 1.25, 0.9, 0.46, 0.16, 0.6, 0.07, 0.5, 0, 0);
  dfxGroundAdd(garc, X, gy + 0.062, Z, T0 + 0.01, 0.8, 1.0, W * 1.1, 1.0, 0.7, 0.3, 0.55, 0.08, 0.45, 0, 0);
  fade.tick = function (dt, age) {
    const k = Math.min(1, age / 1.1), grow = Math.min(1, age / 0.14), die = Math.max(0, 1 - Math.max(0, (age - 0.55) / 0.6));
    root.position.set(X + Math.sin(Y) * 1.6 * k, gy, Z + Math.cos(Y) * 1.6 * k);
    root.scale.set(0.86 + 0.14 * grow, Math.max(0.08, (0.25 + 0.75 * grow) * die), 0.86 + 0.14 * grow);
    root.rotation.x = -0.06 * Math.sin(k * Math.PI);
  };
  return dfxHandle(fade);
} catch (e) { dfxErr(e); return null; } }

// Gekko Mosh Pit: softer, gooey green pool and burst (round droplets, low glow, no spiky bright cards).
function gkxMoshPool(p, r, seconds) { try {
  p = dfxPP(p); const R = r || 3.4, TTL = Math.max(1, seconds || 3.8), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  const goo = dfxMeshMat(null, "norm", 0x3f6a22, 0.9, false), goo2 = dfxMeshMat(null, "norm", 0x2c4d18, 0.9, false), shine = dfxMeshMat(null, "add", 0x86b648, 0.3, false);
  b5Mesh(grp, G.sph, goo, R * 0.5, 0.09, R * 0.44, 0, 0.04, 0);
  b5Mesh(grp, G.sph, goo2, R * 0.3, 0.075, R * 0.26, R * 0.34, 0.03, -R * 0.18);
  b5Mesh(grp, G.sph, goo, R * 0.24, 0.12, R * 0.22, -R * 0.3, 0.05, R * 0.22);
  const bubbles = [];
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3 + 0.4, rr = R * (0.1 + 0.38 * dfxRnd(i + 2)), s = 0.09 + dfxRnd(i + 5) * 0.12; const b = b5Mesh(grp, G.sph, i % 3 === 0 ? shine : goo, s, s * 0.85, s, Math.cos(a) * rr, 0.08 + s * 0.3, Math.sin(a) * rr, 0, 0, 0); b.userData = { r: rr, a: a, s: s, ph: dfxRnd(i + 11) * 6.3, baseS: s }; bubbles.push(b); }
  scene.add(grp); const fx = dfxNew(TTL, p.x, gy + 0.3, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 30, false), gl = dfxLayer(fx, "magic5", "add", "ground", 20, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 40, true), dr = dfxLayer(fx, "vapor3", "norm", "bill", 30, true), sp = dfxLayer(fx, "spark1", "add", "bill", 16, true);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.5, R * 0.98, 0.22, 0.38, 0.12, 0.82, 0.18, 0.28, 0, 0.5);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, R * 0.35, R * 0.72, 0.34, 0.56, 0.18, 0.2, 0.16, 0.3, 0, 0);
  fx._ne = 0; fx._nb = 0; fx.tick = function (dt, age) {
    const s = dfxU.value, fade = Math.min(1, age / 0.35) * Math.min(1, (TTL - age) / 0.6);
    for (let i = 0; i < bubbles.length; i++) { const u = bubbles[i].userData, k = 0.7 + 0.3 * Math.abs(Math.sin(age * 2.6 + i * 1.4)), bs = u.baseS || 0.14; bubbles[i].scale.set(bs, bs * 0.85 * k * (0.85 + 0.15 * Math.sin(age * 4 + i)) * fade, bs); }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.12; for (let k = 0; k < 2; k++) { const a = dfxRnd(age * 7 + k * 3.1) * 6.3, rr = R * (0.12 + dfxRnd(age * 9 + k * 5) * 0.56);
      dfxCardEmit(dr, p.x + Math.cos(a) * rr, gy + 0.16 + dfxRnd(age * 11 + k) * 0.14, p.z + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.28 + dfxRnd(age * 12 + k) * 0.25, Math.sin(a) * 0.15, s, 0.55, 0.16, 0.42, 0.25, 0.44, 0.14, 0.7 * fade, dfxRnd(age * 13 + k) * 6.3, 1.2, 0, 0.14, 0.55, 0.35, 1, 1);
      if (k === 0) dfxCardEmit(sm, p.x + Math.cos(a) * rr, gy + 0.28, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 0.25, Math.sin(a) * 0.2, s, 0.75, 0.4, 0.95, 0.24, 0.38, 0.15, 0.34 * fade, dfxRnd(age * 17 + k) * 6.3, 1.0, 0, 0.14, 0.55, 0.35, 1, 1); } }
    fx._nb -= dt; if (fx._nb <= 0) { fx._nb = 0.2; const a = dfxRnd(age * 15) * 6.3, rr = R * (0.1 + dfxRnd(age * 17) * 0.45); dfxCardEmit(sp, p.x + Math.cos(a) * rr, gy + 0.16, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 0.6 + dfxRnd(age * 19) * 0.5, Math.sin(a) * 0.2, s, 0.4, 0.1, 0.04, 0.55, 0.8, 0.3, 0.5 * fade, 0, 2.4, 4, 0.06, 0.45, 0.45, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }
function gkxMoshBoom(p, r) { try {
  p = dfxPP(p); const R = r || 4.2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos(), fx = dfxNew(1.0, p.x, gy + 0.7, p.z);
  const goo = dfxMeshMat(null, "norm", 0x447022, 0.88, false), goo2 = dfxMeshMat(null, "norm", 0x31541a, 0.88, false);
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z); scene.add(grp); fx.objs.push(grp);
  const blob = b5Mesh(grp, G.sph, goo, 0.82, 0.85, 0.82, 0, 0.55, 0);
  const blobs = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.3, rr = 0.9 + dfxRnd(i + 2) * 1.4, s = 0.22 + dfxRnd(i + 5) * 0.2; const b = b5Mesh(grp, G.sph, i % 2 ? goo2 : goo, s, s * 0.9, s, Math.cos(a) * rr, 0.3 + dfxRnd(i) * 0.5, Math.sin(a) * rr); b.userData = { x0: Math.cos(a) * rr, z0: Math.sin(a) * rr, vy: 2.0 + dfxRnd(i + 7) * 1.6, a: a }; blobs.push(b); }
  const gl = dfxLayer(fx, "magic5", "add", "ground", 12, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 24, false), dr = dfxLayer(fx, "vapor3", "norm", "bill", 42, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 30, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, 0.85, R * 0.3, R * 1.0, 0.22, 0.38, 0.12, 0.75, 0.12, 0.4, 0, 0.5);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, 0.6, R * 0.25, R * 0.8, 0.34, 0.56, 0.2, 0.22, 0.1, 0.45, 0, 0);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.3 + 0.2, r = 1.0 + dfxRnd(i + 2) * 2.0, h = 2.2 + dfxRnd(i + 4) * 1.8;
    dfxCard(dr, p.x + Math.cos(a) * 0.25, gy + 0.3, p.z + Math.sin(a) * 0.25, Math.cos(a) * r * 1.2, h, Math.sin(a) * r * 1.2, T0 + i * 0.006, 0.65, 0.32, 0.75, 0.25, 0.43, 0.14, 0.82, dfxRnd(i * 3) * 6.3, 1.4, 5.5, 0.1, 0.45, 0.3, 1, 1);
    if (i % 2 === 0) dfxCard(sm, p.x + Math.cos(a) * 0.2, gy + 0.4, p.z + Math.sin(a) * 0.2, Math.cos(a) * r * 0.9, h * 0.7, Math.sin(a) * r * 0.9, T0 + i * 0.008, 0.75, 0.45, 1.15, 0.24, 0.38, 0.15, 0.45, dfxRnd(i * 5) * 6.3, 1.0, 2, 0.12, 0.55, 0.3, 1, 1); }
  fx.tick = function (dt, age) {
    const k = Math.min(1, age / 0.75), fade = Math.min(1, age / 0.08) * Math.max(0, 1 - Math.max(0, (age - 0.45) / 0.5));
    blob.scale.set(0.82 * fade * (0.5 + 0.5 * Math.min(1, age / 0.2)), 0.85 * fade * (0.4 + 0.6 * Math.min(1, age / 0.22)), 0.82 * fade * (0.5 + 0.5 * Math.min(1, age / 0.2)));
    for (let i = 0; i < blobs.length; i++) { const b = blobs[i], u = b.userData; b.position.set(u.x0 * (0.5 + 0.6 * k), Math.max(0.1, 0.35 + u.vy * age - 4.2 * age * age), u.z0 * (0.5 + 0.6 * k)); b.scale.setScalar((0.2 + 0.12 * dfxRnd(i + 5)) * (1 - k * 0.7)); b.visible = fade > 0.02; }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }
