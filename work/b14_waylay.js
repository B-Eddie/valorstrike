// Waylay Saturate (C): cluster of angular white-gold light shards around a bright core with prismatic glints; lands and bursts into radial light spokes/shards.
function b14WaySaturate(o, p, opts) { try {
  const O = opts || {}, flyT = Math.max(0.16, O.flyT || 0.3), R = O.radius || 6, from = dfxPP(o), to = dfxPP(p), T0 = dfxU.value, ttl = flyT + 1.3;
  const gy = b13Ground(to.x, to.z, to.y), ty = Math.max(gy + 0.12, Number.isFinite(to.y) ? to.y : gy + 0.12);
  const fx = dfxNew(ttl, to.x, ty + 0.8, to.z), root = b14Grp(fx, from.x, from.y, from.z); fx.centerObj = root;
  const G = { cone: b14Cone(), box: b14Box(), sph: b14Sph() };
  const gold = b14Mat(fx, 0xffe6a8, true, 0.95), white = b14Mat(fx, 0xfff8e0, true, 1), pink = b14Mat(fx, 0xff82d8, true, 0.85), cyan = b14Mat(fx, 0x7ae8ff, true, 0.85);
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2; b14Mesh(fx, root, G.cone, i % 3 === 0 ? pink : (i % 3 === 1 ? gold : cyan), 0.17, 0.78 + (i % 2) * 0.34, 0.14, Math.cos(a) * 0.24, 0.08, Math.sin(a) * 0.24, Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); }
  b14Mesh(fx, root, G.sph, white, 0.18, 0.18, 0.18, 0, 0, 0);
  const gl = b14Spr(fx, root, "magic5", 0xffe0a0, 0.85, 1.0, 0, 0, 0), st = b14Spr(fx, root, "star3", 0xfffff0, 0.9, 0.62, 0, 0, 0);
  const L = {}; for (const [k, t, b, m] of [["st", "star3", "add", 110], ["mg", "magic5", "add", 90], ["sp", "spark4", "add", 100], ["fl", "flare1", "add", 36], ["smk", "vapor2", "norm", 26]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  // trail in flight
  for (let i = 0; i < 14; i++) { const k = i / 14, x = from.x + (to.x - from.x) * k, y = from.y + (ty - from.y) * k + Math.sin(k * 3.14) * 0.45, z = from.z + (to.z - from.z) * k; b13Card(i % 2 ? L.st : L.sp, x, y, z, 0, 0.1, 0, T0 + k * flyT, 0.34, 0.26, 0.62, 1.0, 0.9, 0.62, 0.9, { rot: i * 1.7, rspd: 1.8, fo: 0.4, shrink: 0.5 }); }
  // arrival: radial white-gold light spokes + shards, prismatic edges, no flat ring / lingering field
  const bt = T0 + flyT;
  for (let i = 0; i < 36; i++) { const a = i * 0.1745 + 0.15, v = R * (2.5 + 1.0 * dfxRnd(i + 3)), c = i % 4 === 0 ? [1.0, 0.56, 0.86] : (i % 4 === 1 ? [0.58, 0.9, 1.0] : [1.0, 0.9, 0.62]);
    b13Card(i % 5 === 4 ? L.st : L.fl, to.x, ty + 0.3, to.z, Math.cos(a) * v, 0.5 + dfxRnd(i + 5) * 0.9, Math.sin(a) * v, bt + 0.01 + dfxRnd(i * 2.1) * 0.05, 0.62 + dfxRnd(i * 1.3) * 0.3, 0.46, 0.05, c[0], c[1], c[2], 0.96, { rot: a, rspd: 0.9, fo: 0.35, shrink: 0.55, ax: 0.5, ay: 2.8 }); }
  for (let i = 0; i < 34; i++) { const a = dfxRnd(i * 2.9 + 1) * 6.283, v = R * (1.7 + dfxRnd(i + 4) * 1.8), c = i % 3 === 0 ? [1.0, 0.52, 0.84] : (i % 3 === 1 ? [0.56, 0.9, 1.0] : [1.0, 0.86, 0.55]);
    b13Card(L.mg, to.x + Math.cos(a) * 0.2, ty + 0.45 + dfxRnd(i + 3) * 0.8, to.z + Math.sin(a) * 0.2, Math.cos(a) * v, 1.0 + dfxRnd(i + 7) * 1.5, Math.sin(a) * v, bt + 0.02 + i * 0.004, 0.62 + dfxRnd(i + 6) * 0.28, 0.6, 0.1, c[0], c[1], c[2], 0.94, { rot: a, rspd: 2.2, fo: 0.42, shrink: 0.55, ax: 1, ay: 1 }); }
  b14Spray(L.sp, to.x, ty + 0.4, to.z, bt + 0.01, 42, 12.5, [1.0, 0.58, 0.86], [0.62, 0.92, 1.0], 0.32, 0.06, 0.6, 2.4);
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.3, rr = 1.0 + dfxRnd(i + 2) * 1.9; b13Card(L.smk, to.x + Math.cos(a) * rr, ty + 0.25, to.z + Math.sin(a) * rr, Math.cos(a) * 1.8, 0.25, Math.sin(a) * 1.8, bt + 0.03, 0.55, 0.95, 2.3, 0.92, 0.8, 0.55, 0.32, { rot: a, rspd: 0.8, fo: 0.5, shrink: 0.45 }); }
  b13Card(L.mg, to.x, ty + 0.5, to.z, 0, 0, 0, bt, 0.34, 1.7, 4.0, 1.0, 0.9, 0.66, 0.96, { rot: 0, rspd: 0.5, fo: 0.3, shrink: 0.4, ax: 1, ay: 1 });
  b13Card(L.st, to.x, ty + 0.65, to.z, 0, 0, 0, bt + 0.005, 0.32, 1.25, 3.0, 1.0, 0.97, 0.82, 0.96, { rot: 1.3, rspd: 1.6, fo: 0.3, shrink: 0.45 });
  // 3D shard cones burst outward
  const shards = []; for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.2, m = b14Mesh(fx, null, G.cone, i % 3 === 0 ? pink : (i % 3 === 1 ? gold : cyan), 0.16, 1.02, 0.12, to.x, ty + 0.35, to.z); m.visible = false; shards.push({ m, a }); }
  fx.tick = function (dt, age) { const fly = Math.min(1, age / flyT), g = age < flyT ? fly : 1; root.position.set(from.x + (to.x - from.x) * fly, from.y + (ty - from.y) * fly + Math.sin(fly * 3.14159) * 0.45, from.z + (to.z - from.z) * fly); root.visible = age < flyT; root.rotation.y += dt * 5; root.scale.setScalar(1 + 0.12 * Math.sin(age * 22));
    for (let i = 0; i < shards.length; i++) { const sh = shards[i], k = Math.max(0, Math.min(1, (age - flyT) / 0.3)); sh.m.visible = k > 0.02 && k < 1; if (sh.m.visible) { const rr = 0.35 + R * 0.88 * (1 - Math.pow(1 - k, 2)); sh.m.position.set(to.x + Math.cos(sh.a) * rr, ty + 0.3 + Math.sin(k * 3.14) * 0.85, to.z + Math.sin(sh.a) * rr); sh.m.rotation.set(Math.sin(sh.a) * 1.2 * k, 0, -Math.cos(sh.a) * 1.2 * k); sh.m.scale.set(0.16 * (1 - k * 0.5), 1.02 * (1 - k * 0.3), 0.12 * (1 - k * 0.5)); } }
    gl.scale.setScalar(1.0 + 0.16 * Math.sin(age * 18)); st.scale.setScalar(0.62 + 0.1 * Math.sin(age * 24)); };
  b14Done(fx); return b11Reg("Waylay", dfxHandle(fx)); } catch (e) { dfxErr(e); return null; } }
// Waylay Lightspeed (Q): white-gold comet streak with prismatic afterimage, short trailing sparks; no portal / smoke puff.
function b14WayLightspeed(o, d, opts) { try {
  const O = opts || {}, from = dfxPP(o), dir = dfxPP(d); dir.y = 0; const l = Math.hypot(dir.x, dir.z) || 1; dir.x /= l; dir.z /= l; const LEN = Math.max(1.5, O.len || 9), T0 = dfxU.value, fx = dfxNew(0.8, from.x + dir.x * LEN * 0.5, (from.y || 0) + 0.9, from.z + dir.z * LEN * 0.5);
  const y0 = (from.y || 0) + 0.85, root = b14Grp(fx, from.x, y0, from.z); root.rotation.y = Math.atan2(dir.x, dir.z);
  const G = { cyl: b14Cyl(), cone: b14Cone(), sph: b14Sph() };
  // comet body: white-gold head + long tapered gold streak + prismatic edges
  const goldM = b14Mat(fx, 0xffe2a0, true, 0.95), whiteM = b14Mat(fx, 0xfff8e4, true, 1), pinkM = b14Mat(fx, 0xff7ad8, true, 0.75), cyanM = b14Mat(fx, 0x78e8ff, true, 0.75);
  const head = b14Mesh(fx, root, G.sph, whiteM, 0.2, 0.2, 0.2, 0, 0, 0); const tail = b14Mesh(fx, root, G.cone, goldM, 0.22, LEN * 0.94, 0.22, 0, 0, -LEN * 0.47, -Math.PI / 2, 0, 0); tail.rotation.x = -Math.PI / 2;
  const coreTail = b14Mesh(fx, root, G.cone, b14Mat(fx, 0xfff4d8, true, 0.7), 0.1, LEN * 0.7, 0.1, 0, 0, -LEN * 0.35, -Math.PI / 2, 0, 0); coreTail.rotation.x = -Math.PI / 2;
  const t1 = b14Mesh(fx, root, G.cone, pinkM, 0.11, LEN * 0.8, 0.11, 0.16, 0.05, -LEN * 0.42, -Math.PI / 2, 0, 0); t1.rotation.x = -Math.PI / 2; const t2 = b14Mesh(fx, root, G.cone, cyanM, 0.11, LEN * 0.8, 0.11, -0.16, -0.04, -LEN * 0.42, -Math.PI / 2, 0, 0); t2.rotation.x = -Math.PI / 2;
  pinkM.opacity = 0.55; cyanM.opacity = 0.55;
  const gl = b14Spr(fx, root, "flare1", 0xffe0a0, 0.9, 0.82, 0, 0, 0), st = b14Spr(fx, root, "star3", 0xfffff0, 0.9, 0.5, 0, 0, 0), mg = b14Spr(fx, root, "magic5", 0xffd27a, 0.6, 1.15, 0, 0, 0);
  const L = {}; for (const [k, t, b, m] of [["st", "star3", "add", 100], ["mg", "magic5", "add", 100], ["sp", "spark4", "add", 90], ["sm", "vapor2", "norm", 30]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 30; i++) { const k = 0.16 + 0.82 * dfxRnd(i * 2.3 + 1), x = from.x + dir.x * LEN * k + (dfxRnd(i * 3.1 + 2) - 0.5) * 0.24, y = y0 + (dfxRnd(i + 4) - 0.5) * 0.32, z = from.z + dir.z * LEN * k + (dfxRnd(i * 4.7 + 5) - 0.5) * 0.24, c = i % 3 === 0 ? [1.0, 0.58, 0.86] : (i % 3 === 1 ? [1.0, 0.86, 0.5] : [1.0, 0.92, 0.7]); const useSt = i % 4 === 3 && k > 0.4;
    b13Card(useSt ? L.st : L.mg, x, y, z, dir.x * 2.0, 0.14, dir.z * 2.0, T0 + 0.02 + k * 0.08, useSt ? 0.4 : 0.46, useSt ? 0.32 : 0.5, 0.08, c[0], c[1], c[2], 0.88, { rot: k * 5, rspd: 1.6, fo: 0.4, shrink: 0.5, ax: 0.5, ay: useSt ? 1.8 : 2.2 }); }
  for (let i = 0; i < 18; i++) { const k = 0.14 + 0.82 * dfxRnd(i * 1.7 + 3), x = from.x + dir.x * LEN * k + (dfxRnd(i * 5.1 + 2) - 0.5) * 0.8, y = y0 + (dfxRnd(i * 2.9 + 4) - 0.5) * 0.7, z = from.z + dir.z * LEN * k + (dfxRnd(i * 4.3 + 5) - 0.5) * 0.8; b13Card(L.mg, x, y, z, dir.x * 1.8, 0.2, dir.z * 1.8, T0 + 0.025 + k * 0.1, 0.46, 0.36, 0.07, 1.0, 0.88, 0.56, 0.76, { rot: k * 4, rspd: 1.8, fo: 0.4, shrink: 0.5, ax: 1, ay: 1 }); }
  b14Spray(L.sp, from.x + dir.x * LEN * 0.88, y0, from.z + dir.z * LEN * 0.88, T0 + 0.03, 34, 9.0, [1.0, 0.58, 0.86], [0.64, 0.92, 1.0], 0.3, 0.055, 0.5, 2.0);
  for (let i = 0; i < 8; i++) { const k = 0.15 + i * 0.1; b13Card(L.sm, from.x + dir.x * LEN * k, y0 - 0.2, from.z + dir.z * LEN * k, dir.x * 1.4, 0.2, dir.z * 1.4, T0 + 0.02 + k * 0.06, 0.42, 0.8, 1.8, 1.0, 0.9, 0.66, 0.3, { rot: k * 4, rspd: 0.6, fo: 0.55, shrink: 0.45 }); }
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.55), die = Math.max(0, Math.min(1, (0.8 - age) / 0.35)); root.position.set(from.x + dir.x * LEN * (0.1 + 0.9 * k), y0 + Math.sin(k * 3.14) * 0.12, from.z + dir.z * LEN * (0.1 + 0.9 * k)); root.visible = die > 0.01; const sc = Math.max(0.05, Math.min(1, age / 0.08)) * die; root.scale.set(Math.max(0.05, sc), Math.max(0.05, sc), Math.max(0.05, sc)); gl.material.opacity = 0.9 * die; st.material.opacity = 0.9 * die; mg.material.opacity = 0.6 * die; goldM.opacity = 0.95 * die; whiteM.opacity = die; pinkM.opacity = 0.75 * die; cyanM.opacity = 0.75 * die; };
  b14Done(fx); return b11Reg("Waylay", dfxHandle(fx)); } catch (e) { dfxErr(e); return null; } }
// Waylay Refract (E): small white-gold beacon on the floor, bright mote with a short vertical wisp and prismatic glints; no portal, clone or big circle.
function b14WayRefractBeacon(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(60, p.x, gy + 0.6, p.z), root = b14Grp(fx, p.x, gy, p.z); fx.centerObj = root;
  const G = { cone: b14Cone(), box: b14Box(), sph: b14Sph(), cyl: b14Cyl() };
  const gold = b14Mat(fx, 0xffd98c, true, 0.92), white = b14Mat(fx, 0xfff8e4, true, 1), pink = b14Mat(fx, 0xff86dc, true, 0.8), cyan = b14Mat(fx, 0x7ae8ff, true, 0.8);
  // base cluster of angular gold shards (not a flat ring)
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2; b14Mesh(fx, root, G.cone, i % 4 === 0 ? pink : (i % 4 === 1 ? cyan : gold), 0.14, 0.56 + (i % 3) * 0.16, 0.11, Math.cos(a) * 0.44, 0.24, Math.sin(a) * 0.44, Math.sin(a) * 0.48, 0, -Math.cos(a) * 0.48); }
  b14Mesh(fx, root, G.sph, white, 0.16, 0.18, 0.16, 0, 0.24, 0);
  const wisp = b14Mesh(fx, root, G.cone, b14Mat(fx, 0xffe4a6, true, 0.55), 0.3, 2.4, 0.3, 0, 1.45, 0);
  const mote = b14Mesh(fx, root, G.sph, white, 0.115, 0.115, 0.115, 0, 1.95, 0); const moteG = b14Spr(fx, mote, "magic5", 0xffe2a0, 0.88, 1.2, 0, 0, 0), moteS = b14Spr(fx, mote, "star3", 0xfffff0, 0.88, 0.75, 0, 0, 0);
  const moteF = b14Spr(fx, root, "flare1", 0xffd98c, 0.5, 2.2, 0, 1.95, 0);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 40], ["st", "star3", "add", 26], ["sp", "spark4", "add", 36], ["vp", "vapor2", "add", 28]]) L[k] = dfxLayer(fx, t, b, "bill", m, true);
  fx._ne = 0;
  fx.tick = function (dt, age) { const pulse = 0.9 + 0.1 * Math.sin(age * 3.4), s = dfxU.value; mote.position.y = 1.94 + Math.sin(age * 2.6) * 0.09; mote.rotation.y += dt * 2.2; moteG.scale.setScalar(1.12 * pulse); moteS.scale.setScalar(0.68 * pulse); moteF.scale.setScalar(2.1 * pulse); moteF.material.opacity = 0.45 * pulse; wisp.scale.set(0.28 + 0.05 * pulse, 2.35 + 0.2 * Math.sin(age * 3.1), 0.28 + 0.05 * pulse);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.085; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 11 + i * 3.1) * 6.3, rr = 0.24 + dfxRnd(age * 13 + i) * 0.36; b13E(i ? L.vp : L.mg, p.x + Math.cos(a) * rr, gy + 0.45 + ((age * 0.45 + i * 0.5) % 1) * 1.9, p.z + Math.sin(a) * rr, Math.cos(a) * 0.14, 0.55, Math.sin(a) * 0.14, 0.7, 0.24, 0.6, 1.0, 0.9, 0.66, i ? 0.45 : 0.8, { rot: a, rspd: 1.4, fo: 0.5, shrink: 0.4 }); }
      b13E(L.sp, p.x + (dfxRnd(age * 17) - 0.5) * 0.8, gy + 0.3 + dfxRnd(age * 19) * 1.6, p.z + (dfxRnd(age * 23) - 0.5) * 0.8, (dfxRnd(age * 29) - 0.5) * 0.6, 0.4, (dfxRnd(age * 31) - 0.5) * 0.6, 0.34, 0.18, 0.05, age % 1 < 0.5 ? 1.0 : 0.6, age % 1 < 0.5 ? 0.6 : 0.9, age % 1 < 0.5 ? 0.86 : 1.0, 0.88, { rspd: 2.0, fo: 0.45, shrink: 0.45 }); } };
  b14Done(fx); return b11Reg("Waylay", dfxHandle(fx)); } catch (e) { dfxErr(e); return null; } }
// Waylay Refract return: gold-white comet mote bursts at the beacon.
function b14WayRefractReturn(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(0.85, p.x, gy + 1.0, p.z), G = { sph: b14Sph() };
  const core = b14Mesh(fx, null, G.sph, b14Mat(fx, 0xfff8e4, true, 1), 0.14, 0.14, 0.14, p.x, gy + 1.0, p.z); const gl = b14Spr(fx, null, "flare1", 0xffe0a0, 0.9, 1.4, p.x, gy + 1.0, p.z);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 46], ["st", "star3", "add", 36], ["sp", "spark4", "add", 46]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 24; i++) { const a = i * 0.2618 + 0.2, v = 3.5 + dfxRnd(i + 2) * 4.5, c = i % 3 === 0 ? [1.0, 0.86, 0.55] : (i % 3 === 1 ? [1.0, 0.55, 0.86] : [0.62, 0.92, 1.0]); b13Card(i % 2 ? L.mg : L.st, p.x, gy + 1.0, p.z, Math.cos(a) * v, 0.8 + dfxRnd(i + 4) * 2.2, Math.sin(a) * v, T0 + 0.01, 0.44, 0.34, 0.06, c[0], c[1], c[2], 0.92, { rot: a, rspd: 2.2, fo: 0.4, shrink: 0.5, ax: 0.5, ay: 2.0 }); }
  b14Spray(L.sp, p.x, gy + 1.0, p.z, T0, 26, 8.5, [1.0, 0.58, 0.86], [1.0, 0.92, 0.66], 0.24, 0.05, 0.55, 1.8);
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.3), die = Math.max(0, 1 - age / 0.85); core.scale.setScalar(0.14 + k * 0.5); gl.scale.setScalar(1.4 + k * 2.6); gl.material.opacity = 0.9 * die; core.material.opacity = die; };
  b14Done(fx); return b11Reg("Waylay", dfxHandle(fx)); } catch (e) { dfxErr(e); return null; } }
// Waylay Convergent Paths (X): rectangular white-gold light field; a white-gold central beam expands sideways to fill the lane, prismatic edges; no afterimage, no cone.
var B14_WCP_FS = "uniform float uT;uniform float uSweep;uniform float uFade;uniform float uSeed;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float u=vUv.x,v=vUv.y;float d=abs(u-0.5)*2.0;float lead=uSweep;float inside=1.0-smoothstep(lead-0.035,lead+0.02,d);float edge=smoothstep(lead-0.09,lead-0.01,d)*inside;float core=(1.0-smoothstep(0.0,0.05,d))*inside;float ends=smoothstep(0.0,0.05,v)*(1.0-smoothstep(0.94,1.0,v));float n1=n(vec2(u*6.0+v*2.0,uSeed+v*24.0-uT*1.2));float streak=pow(0.5+0.5*sin(v*96.0-uT*12.0+sin(u*22.0+uSeed)*1.4),3.0);float streak2=pow(0.5+0.5*sin(v*40.0-uT*8.0+u*9.0),5.0);float pal=0.5+0.5*sin(u*46.0+uT*2.3+uSeed);vec3 gold=vec3(1.0,0.72,0.3),goldw=vec3(1.0,0.88,0.56),hot=vec3(1.0,0.96,0.82),pink=vec3(1.0,0.56,0.86),cyan=vec3(0.58,0.9,1.0);vec3 col=mix(gold,goldw,clamp(streak*0.55+streak2*0.4,0.0,1.0));col=mix(col,hot,clamp(streak*streak2*0.6,0.0,0.5));col=mix(col,pal<0.25?pink:cyan,clamp(edge*0.75,0.0,1.0));col=mix(col,vec3(1.0,0.94,0.76),core*0.7);float body=inside*(0.2+0.24*n1+0.24*streak+0.16*streak2);float a=clamp((body+edge*0.42+core*0.85)*ends*uFade,0.0,0.9);if(a<0.012)discard;gl_FragColor=vec4(col,a);}";
function b14WayConvergentPaths(o, yaw, opts) { try {
  const O = opts || {}, L = O.len || 36, W = O.w || 13.5, WIND = Math.max(0.4, O.wind || 1.2), LIFE = O.life || 3, TTL = WIND + LIFE + 0.5, p = dfxPP(o), gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, Y = yaw || 0;
  const dx = -Math.sin(Y), dz = -Math.cos(Y), AHD = 1.8, BL = Math.max(8, L - AHD), TS = WIND * 0.25;
  const fx = dfxNew(TTL, p.x + dx * (AHD + BL * 0.5), gy + 0.8, p.z + dz * (AHD + BL * 0.5));
  const root = b14Grp(fx, p.x, gy, p.z); root.rotation.y = Y; fx.centerObj = root;
  const pg = new THREE.PlaneGeometry(W, BL, 1, 1), fade = { value: 0 }, sweep = { value: 0.015 };
  const sm = new THREE.ShaderMaterial({ uniforms: { uT: dfxU, uSweep: sweep, uFade: fade, uSeed: { value: 2.7 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}", fragmentShader: B14_WCP_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending });
  const lane = new THREE.Mesh(pg, sm); lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.09, -(AHD + BL * 0.5)); lane.renderOrder = 4; lane.raycast = function () {}; root.add(lane);
  // raised prismatic edge strips (thin 3D ribbons along both sides) + subtle corner posts so the field reads as a rectangle, not a decal
  const edgeGold = b14Mat(fx, 0xffd88c, true, 0.7), edgePink = b14Mat(fx, 0xff84da, true, 0.38), edgeCyan = b14Mat(fx, 0x78e8ff, true, 0.38), cyl = b14Cyl();
  for (let side = 0; side < 2; side++) { const sx = side ? W * 0.5 : -W * 0.5; for (let j = 0; j < 3; j++) { const x = sx * (j === 0 ? 0.985 : 0.94 - j * 0.05), h = j === 0 ? 0.1 : 0.35; const m = b14Mesh(fx, root, cyl, j === 0 ? edgeGold : (side ? edgePink : edgeCyan), j === 0 ? 0.045 : 0.025, BL, j === 0 ? 0.045 : 0.025, x, h * 0.5, -(AHD + BL * 0.5), Math.PI / 2, 0, 0); m.visible = j === 0; if (j === 0) (m.userData._e = 1); } }
  const Lc = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 80], ["st", "star3", "add", 40], ["sp", "spark4", "add", 60], ["smk", "vapor2", "add", 30]]) Lc[k] = dfxLayer(fx, t, b, "bill", m, false);
  const waves = []; for (let i = 0; i < 10; i++) waves.push({ t: WIND * (i / 10), w: 1 });
  for (let i = 0; i < 36; i++) { const u = AHD + dfxRnd(i * 2.7 + 1) * BL, side = i % 2 ? 1 : -1, off = W * 0.5 * (0.97 + 0.06 * dfxRnd(i + 2)), wx = p.x + dx * u + Math.cos(Y) * off * side, wz = p.z + dz * u - Math.sin(Y) * off * side, c = i % 3 === 0 ? [1.0, 0.55, 0.86] : (i % 3 === 1 ? [0.58, 0.9, 1.0] : [1.0, 0.9, 0.62]);
    b13Card(i % 2 ? Lc.mg : Lc.sp, wx, gy + 0.15 + dfxRnd(i + 3) * 0.8, wz, 0.25, 0.35 + dfxRnd(i + 5) * 0.5, -0.2, T0 + TS + dfxRnd(i + 6) * WIND, 0.5, 0.26, 0.7, c[0], c[1], c[2], 0.85, { rot: i * 1.7, rspd: 1.5, fo: 0.45, shrink: 0.45 }); }
  for (let i = 0; i < 16; i++) { const u = AHD + (0.2 + 0.6 * dfxRnd(i * 3.3 + 4)) * BL, side = i % 2 ? 1 : -1, off = W * 0.5 * (0.4 + 0.6 * dfxRnd(i + 7)); const wx = p.x + dx * u + Math.cos(Y) * off * side, wz = p.z + dz * u - Math.sin(Y) * off * side; b13Card(Lc.st, wx, gy + 0.25 + dfxRnd(i + 3) * 0.5, wz, 0, 0.15, 0, T0 + TS + dfxRnd(i + 5) * WIND, 0.42, 0.4, 1.2, 1.0, 0.95, 0.78, 0.7, { rot: 0, rspd: 1.4, fo: 0.4, shrink: 0.45 }); }
  for (let i = 0; i < 10; i++) { const u = AHD + (i / 9) * BL, side = i % 2 ? 1 : -1, off = W * 0.46 * side, wx = p.x + dx * u + Math.cos(Y) * off, wz = p.z + dz * u - Math.sin(Y) * off; b13Card(Lc.smk, wx, gy + 0.12, wz, 0.1, 0.4, -0.1, T0 + TS + i * 0.03, 0.9, 0.8, 1.8, 1.0, 0.86, 0.52, 0.32, { rot: i * 1.5, rspd: 0.5, fo: 0.5, shrink: 0.4 }); }
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.5)); fade.value = Math.min(1, age / 0.16) * die; const sw = Math.max(0, Math.min(1, (age - TS) / Math.max(0.1, WIND * 0.7))); sweep.value = 0.02 + 0.98 * (1 - Math.pow(1 - sw, 2)); root.visible = die > 0.005; };
  fx.doneFns = [function () { try { sm.dispose(); pg.dispose(); } catch (e) {} }];
  b14Done(fx); return b11Reg("Waylay", dfxHandle(fx)); } catch (e) { dfxErr(e); return null; } }
