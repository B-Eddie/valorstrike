// ---------- BATCH 5 SHARED (dense smoke helper, real textures, pooled dfx) ----------
function b5Mesh(parent, geo, mat, sx, sy, sz, x, y, z, rx, ry, rz) {
  const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x || 0, y || 0, z || 0);
  if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
  m.raycast = function () {}; if (parent) parent.add(m); return m;
}
// Dense opaque smoke: matte dark core sphere + overlapping alpha smoke/vapor billboards + inner-lit additive wisps.
// Real CC0 textures via dfxLayer (smoke_aura15 atlas, vapor2/3, magic5, light1). Center is the smoke ball center.
function b5DenseSmoke(cx, cy, cz, R, ttl, pal, opts) { try {
  const T0 = dfxU.value, fx = dfxNew(ttl, cx, cy, cz);
  const coreG = dfxGeom("b5sph", function () { return new THREE.SphereGeometry(1, 18, 12); });
  const core = b5Mesh(null, coreG, dfxMeshMat(null, "norm", pal.core, 1, false), R * 0.7, R * 0.64, R * 0.7, cx, cy, cz);
  core.renderOrder = 3; scene.add(core); fx.objs.push(core);
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 38, false), v1 = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), v2 = dfxLayer(fx, "vapor3", "norm", "bill", 30, false);
  const gw = dfxLayer(fx, "magic5", "add", "bill", 16, false), gr = dfxLayer(fx, "vapor3", "norm", "ground", 4, false), glr = dfxLayer(fx, "light1", "add", "ground", 3, false);
  const N = 74;
  for (let i = 0; i < N; i++) {
    const a = i * 2.399963, yy = 1 - (2 * (i + 0.5)) / N, rr = Math.sqrt(Math.max(0, 1 - yy * yy));
    const dx = Math.cos(a) * rr, dz = Math.sin(a) * rr, rad = R * (0.5 + 0.28 * dfxRnd(i * 1.7 + 3));
    const x = cx + dx * rad, y = cy + yy * rad * 0.78, z = cz + dz * rad, L = i % 3 === 0 ? sm : (i % 3 === 1 ? v1 : v2);
    const s0 = R * (0.74 + 0.1 * dfxRnd(i + 9)), s1 = R * (0.94 + 0.22 * dfxRnd(i * 2.3)), sh = 0.72 + 0.32 * dfxRnd(i * 3.3 + 2);
    dfxCard(L, x, y, z, dx * 0.12, 0.06 + 0.1 * dfxRnd(i + 5), dz * 0.12, T0 + i * 0.003, ttl * 0.96, s0, s1, pal.sh[0] * sh, pal.sh[1] * sh, pal.sh[2] * sh, 0.97, dfxRnd(i * 7) * 6.3, (dfxRnd(i * 11) - 0.5) * 0.06, 0, 0.005, 0.93, 0.14, 1, 1, i % 3 === 0 ? 9 : 0, i % 3 === 0 ? dfxRnd(i * 13) * 5 : 0);
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, yy = 0.55 - 1.1 * dfxRnd(i * 1.9 + 4), rr = Math.sqrt(Math.max(0, 1 - yy * yy)), rad = R * (0.42 + 0.28 * dfxRnd(i + 2));
    dfxCard(gw, cx + Math.cos(a) * rr * rad, cy + yy * rad * 0.7, cz + Math.sin(a) * rr * rad, 0, 0.05, 0, T0 + 0.03 + i * 0.006, ttl * 0.9, R * 0.7, R * 1.0, pal.lit[0], pal.lit[1], pal.lit[2], 0.13, dfxRnd(i * 5) * 6.3, 0.2, 0, 0.006, 0.93, 0.18, 1, 1);
  }
  const gy = cy - R * 0.62;
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, ttl, R * 0.75, R * 1.35, pal.gnd[0], pal.gnd[1], pal.gnd[2], 0.5, 0.12, 0.5, 0, 0);
  dfxGroundAdd(glr, cx, gy + 0.05, cz, T0, ttl, R * 0.6, R * 1.2, pal.lit[0], pal.lit[1], pal.lit[2], 0.22, 0.12, 0.6, 0, 0);
  const glow = dfxSprite("magic5", pal.litC || 0xffffff, 0.14, R * 1.35); glow.position.set(cx, cy, cz); scene.add(glow); fx.objs.push(glow);
  fx.tick = function (dt, age) {
    const g = Math.min(1, age / 0.42), s = 0.18 + 0.82 * (1 - Math.pow(1 - g, 3)), d = Math.max(0, Math.min(1, (ttl - age) / 0.55));
    core.scale.set(R * 0.9 * s * d, R * 0.82 * s * d, R * 0.9 * s * d);
    glow.material.opacity = 0.14 * d; glow.scale.setScalar(R * 1.35 * s);
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }
var B5PAL = {
  sky: { core: 0x23262d, sh: [0.27, 0.29, 0.33], lit: [0.42, 0.44, 0.5], gnd: [0.18, 0.2, 0.24], litC: 0x8d96a4 },
  dark: { core: 0x0b0916, sh: [0.07, 0.06, 0.13], lit: [0.22, 0.17, 0.46], gnd: [0.1, 0.08, 0.22], litC: 0x7a6ad8 },
  purple: { core: 0x1c1030, sh: [0.25, 0.15, 0.43], lit: [0.62, 0.36, 0.96], gnd: [0.32, 0.16, 0.55], litC: 0xa878f0 },
  ruse: { core: 0x3a3448, sh: [0.4, 0.35, 0.49], lit: [0.8, 0.66, 0.98], gnd: [0.3, 0.25, 0.4], litC: 0xc8b0f0 },
  green: { core: 0x0d2410, sh: [0.11, 0.3, 0.1], lit: [0.3, 0.58, 0.18], gnd: [0.16, 0.4, 0.12], litC: 0x5fc034 }
};
// Brimstone Sky Smoke: same dense opaque smoke look, no glass dome.
function brxSkySmoke(p, r, life) { try {
  p = dfxPP(p); const R = r || 4.6, TTL = Math.max(3, life || 18), gy = dfxGY(p.x, p.z, p.y);
  return b5DenseSmoke(p.x, gy + R * 0.82, p.z, R, TTL, B5PAL.sky);
} catch (e) { dfxErr(e); return null; } }
