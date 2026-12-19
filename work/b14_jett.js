// Jett Cloudburst (C): dense off-white / light-grey billowing cloud with cool blue-grey shadows and curling wisps; instant pop at expiry.
function b14JettCloud(x, y, z, dur) { try {
  const ttl = Math.max(1.2, dur || 2.5), R = 3.35, T0 = dfxU.value, gy = dfxGY(x, z, y - R * 0.9), cy = Math.max(gy + R * 0.86, y || gy + R * 0.86), fx = dfxNew(ttl, x, cy, z);
  const root = b14Grp(fx, x, cy, z); fx.centerObj = root;
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 170, true), v1 = dfxLayer(fx, "vapor1", "norm", "bill", 110, true), v2 = dfxLayer(fx, "vapor2", "norm", "bill", 100, true);
  // dense opaque-ish off-white core so the sky does not show through the middle
  const coreM = b14Mat(fx, 0xe8edf3, false, 0.6); coreM.depthWrite = false; const core = b14Mesh(fx, root, b14Sph(), coreM, R * 0.68, R * 0.6, R * 0.68, 0, 0, 0); core.renderOrder = 1;
  const core2M = b14Mat(fx, 0xf4f6f9, false, 0.4); core2M.depthWrite = false; const core2 = b14Mesh(fx, root, b14Sph(), core2M, R * 0.5, R * 0.44, R * 0.5, 0, 0.05, 0);
  // full lumpy body: dense overlapping off-white puffs, cool blue-grey underside, soft curling rim wisps
  for (let i = 0; i < 92; i++) {
    const yy = 1 - (2 * (i + 0.5)) / 92, a = i * 2.399963 + 0.4, rr = Math.sqrt(Math.max(0.01, 1 - yy * yy)), rad = R * (0.32 + 0.52 * Math.sqrt(dfxRnd(i * 2.7 + 3)));
    const py = cy + yy * R * 0.7, px = x + Math.cos(a) * rr * rad, pz = z + Math.sin(a) * rr * rad, sh = 0.66 + 0.34 * Math.max(0, yy * 0.5 + 0.5);
    const L = i % 3 === 0 ? sm : (i % 3 === 1 ? v1 : v2), sz = R * (0.54 + 0.26 * dfxRnd(i * 1.9 + 5));
    b13Card(L, px, py, pz, Math.cos(a) * 0.06, 0.04, Math.sin(a) * 0.06, T0 + i * 0.0015, ttl * 0.97, sz, sz * 1.2, 0.9 * sh, 0.93 * sh, 0.96 * sh, 0.72, { rot: dfxRnd(i * 5.3) * 6.3, rspd: (dfxRnd(i * 7.1) - 0.5) * 0.08, fo: 0.94, shrink: 0.02, ax: 1, ay: 1 });
  }
  for (let i = 0; i < 34; i++) { const a = dfxRnd(i * 2.3 + 8) * 6.283, rr = R * (0.58 + 0.3 * dfxRnd(i * 1.7 + 4)), py = cy - R * 0.3 + dfxRnd(i * 3.1 + 6) * R * 0.62; b13Card(i % 2 ? sm : v2, x + Math.cos(a) * rr, py, z + Math.sin(a) * rr, Math.cos(a) * 0.05, -0.03, Math.sin(a) * 0.05, T0 + 0.02 + i * 0.002, ttl * 0.96, R * 0.56, R * 0.78, 0.72, 0.78, 0.86, 0.56, { rot: a, rspd: 0.08, fo: 0.94, shrink: 0.02 }); }
  for (let i = 0; i < 22; i++) { const a = i * 0.2856 + 0.2, yy = (dfxRnd(i * 2.7 + 3) - 0.5) * 1.1, rr = R * (0.86 + 0.08 * dfxRnd(i + 4)); b13Card(i % 2 ? v1 : v2, x + Math.cos(a) * rr, cy + yy * R * 0.6, z + Math.sin(a) * rr, Math.cos(a) * 0.35, 0.12, Math.sin(a) * 0.35, T0 + 0.03 + i * 0.002, ttl * 0.9, R * 0.44, R * 0.72, 0.8, 0.85, 0.9, 0.44, { rot: a, rspd: 0.35, fo: 0.92, shrink: 0.06 }); }
  const gl = b14Spr(fx, root, "magic5", 0xdfeeff, 0.14, R * 1.5, 0, 0, 0), gl2 = b14Spr(fx, root, "light1", 0xb8ccf0, 0.18, R * 2.2, 0, 0, 0);
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.32), g = 0.55 + 0.45 * (1 - Math.pow(1 - k, 3)); root.scale.setScalar(g); gl.material.opacity = 0.14 * g; gl2.material.opacity = 0.18 * g; root.visible = age < ttl - 0.02; };
  const pl = dfxLayer(fx, "vapor2", "norm", "bill", 24, false);
  for (let i = 0; i < 20; i++) { const a = i * 0.314 + 0.3; b13Card(pl, x + Math.cos(a) * 0.5, cy + Math.sin(i * 1.7) * 0.4, z + Math.sin(a) * 0.5, Math.cos(a) * 2.8, 0.6 + dfxRnd(i + 2) * 1.6, Math.sin(a) * 2.8, T0 + 0.01, 0.44, 1.1, 2.8, 0.86, 0.9, 0.96, 0.34, { rot: a, rspd: 0.3, fo: 0.9, shrink: 0.2 }); }
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function b14JettCloudBody(x, y, z, dur) { try {
  const m = jM(smokeGeo, xCbM()); m.position.set(x, y, z); scene.add(m); m.visible = false; m.userData.kids = [];
  J.smokes.push({ m, p: m.position, t: dur, r: xSmk(m, XSMR.Jett), dep: XCB.dep, cb: 1, fo: 0.15 });
  b14JettCloud(x, y, z, dur); try { SFX.ab("cbPop", m.position); } catch (e) {}
  return m; } catch (e) { dfxErr(e); return null; } }
function b14JettProj() { try {
  const fx = dfxNew(1e9, 0, 0, 0), root = b14Grp(fx, 0, 0, 0); fx.objs[0] = root; fx.centerObj = root;
  const coreM = b14Mat(fx, 0xf6fbff, false, 1), shellM = b14Mat(fx, 0xbfe4ff, true, 0.2);
  b14Mesh(fx, root, b14Sph(), coreM, 0.11, 0.11, 0.11, 0, 0, 0);
  b14Mesh(fx, root, b14Sph(), shellM, 0.23, 0.23, 0.23, 0, 0, 0);
  const sp = b14Spr(fx, root, "magic5", 0xbfe6ff, 0.55, 0.75, 0, 0, 0), st = b14Spr(fx, root, "star3", 0xf2fbff, 0.7, 0.42, 0, 0, 0);
  const wl = dfxLayer(fx, "vapor1", "norm", "bill", 40, true); fx._ne = 0;
  fx.tick = function (dt, age) { root.rotation.y += dt * 6; const s = dfxU.value, p = root.position; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 9 + i * 3.1) * 6.3; b13E(wl, p.x + Math.cos(a) * 0.12, p.y + (dfxRnd(age * 7 + i) - 0.5) * 0.12, p.z + Math.sin(a) * 0.12, -Math.cos(a) * 0.5, 0.06, -Math.sin(a) * 0.5, 0.34, 0.26, 0.8, 0.9, 0.94, 1.0, 0.5, { rot: a, rspd: 1.2, fo: 0.55, shrink: 0.4 }); } } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
