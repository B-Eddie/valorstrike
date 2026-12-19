// Neon Fast Lane (C): two tall translucent curtains of crackling blue static with white-hot filaments, rising from her and sliding forward; no solid slabs, no flat ring.
var B14_FL_FS = "uniform float uT;uniform float uFade;uniform float uSeed;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float x=vUv.x,y=vUv.y;float y2=y*5.0+uT*2.0;float streak=n(vec2(x*58.0+uSeed*7.0,y2*0.55));float vstr=pow(0.5+0.5*sin(x*92.0+sin(y*13.0+uT*4.0+uSeed)*2.4),7.0);float fine=pow(max(0.0,1.0-abs(fract(x*11.0+sin(y*6.0+uT*2.4+uSeed)*0.2)-0.5)*2.0),16.0);float bolt=pow(max(0.0,1.0-abs(fract(x*5.0+n(vec2(x*3.0,uT*0.8+uSeed))*0.35+uT*0.12)-0.5)*2.0),30.0);float zig=pow(max(0.0,1.0-abs(sin(y*22.0+sin(x*17.0+uT*5.0)*1.8+uSeed))),26.0);vec3 blue=vec3(0.04,0.30,0.98),cyan=vec3(0.26,0.74,1.0),hot=vec3(0.86,0.97,1.0);float body=0.3+0.36*streak;vec3 col=mix(blue,cyan,clamp(streak*0.95,0.0,1.0));col=mix(col,hot,clamp(vstr*0.75+bolt*0.35+fine*0.25+zig*0.12,0.0,1.0));float edge=smoothstep(0.0,0.025,x)*(1.0-smoothstep(0.975,1.0,x));float ends=smoothstep(0.0,0.07,y)*(1.0-smoothstep(0.84,1.0,y));float a=(body*0.42+vstr*0.38+bolt*0.22+fine*0.2+zig*0.08)*edge*ends*uFade;if(a<0.01)discard;gl_FragColor=vec4(col,clamp(a,0.0,0.72));}";
function b14NeonFastLane(o, yaw, seconds) { try {
  const origin = dfxPP(o), yw = yaw || 0, ttl = Math.max(1.0, seconds || 4.0), LEN = 30, back = 1.2, H = 4.2, T0 = dfxU.value;
  const dx = -Math.sin(yw), dz = -Math.cos(yw), rx = Math.cos(yw), rz = -Math.sin(yw), gy = dfxGY(origin.x, origin.z, origin.y), baseY = Number.isFinite(origin.y) ? Math.min(origin.y, gy + 0.5) : gy;
  const root = b14Grp(null, origin.x, baseY, origin.z); root.rotation.y = yw + Math.PI / 2;
  const fx = dfxNew(ttl, origin.x + dx * LEN * 0.45, baseY + H * 0.5, origin.z + dz * LEN * 0.45); fx.objs.push(root); fx.centerObj = root;
  const geos = [], mats = [], fade = { value: 0 };
  for (let side = 0; side < 2; side++) {
    const pg = new THREE.PlaneGeometry(LEN, H, 22, 2); pg.translate(LEN * 0.5 - back, H * 0.5, side ? 1.75 : -1.75); geos.push(pg);
    const mat = new THREE.ShaderMaterial({ uniforms: { uT: dfxU, uFade: fade, uSeed: { value: side ? 2.17 : 0.43 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}", fragmentShader: B14_FL_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending }); mats.push(mat);
    const m = new THREE.Mesh(pg, mat); m.renderOrder = 3; m.raycast = function () {}; root.add(m);
  }
  const ar = dfxLayer(fx, "arc1", "add", "bill", 120, false), sp = dfxLayer(fx, "spark4", "add", "bill", 70, false), st = dfxLayer(fx, "star3", "add", "bill", 30, false);
  for (let i = 0; i < 20; i++) { const sg = i % 2 ? 1 : -1, u = dfxRnd(i * 2.7 + 3), f = (u - 0.02) * LEN, x = origin.x + dx * f + rx * sg * 1.72, z = origin.z + dz * f + rz * sg * 1.72, y = gy + 0.15 + dfxRnd(i * 3.1 + 5) * H * 0.85;
    b13Card(i % 3 === 0 ? ar : sp, x, y, z, sg * rx * (0.3 + dfxRnd(i + 7) * 0.4), 0.4 + dfxRnd(i + 9) * 0.8, sg * rz * (0.3 + dfxRnd(i + 7) * 0.4), T0 + 0.03 + u * 0.25, 0.36 + dfxRnd(i + 4) * 0.22, i % 3 === 0 ? 0.3 : 0.12, i % 3 === 0 ? 0.62 : 0.04, 0.36, 0.78, 1.0, 0.75, { rot: dfxRnd(i * 5) * 6.3, rspd: 2.2, fo: 0.4, shrink: 0.4, ax: 1, ay: i % 3 === 0 ? 1.7 : 1 }); }
  for (let i = 0; i < 8; i++) { const sg = i % 2 ? 1 : -1, f = 0.4 + dfxRnd(i * 3.3 + 7) * 6, x = origin.x + dx * f + rx * sg * 1.75, z = origin.z + dz * f + rz * sg * 1.75; b13Card(st, x, gy + 0.35 + dfxRnd(i + 2) * 1.6, z, 0, 0.2, 0, T0 + 0.02 + i * 0.01, 0.3, 0.34, 0.86, 0.62, 0.88, 1.0, 0.6, { rot: 0, rspd: 1.2, fo: 0.35, shrink: 0.35 }); }
  const slide = 4.5;
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.5), e = 1 - Math.pow(1 - k, 3), die = Math.max(0, Math.min(1, (ttl - age) / 0.55)); fade.value = Math.min(1, age / 0.1) * die; root.position.set(origin.x + dx * slide * (1 - e), baseY, origin.z + dz * slide * (1 - e)); };
  fx.doneFns = [function () { try { for (let i = 0; i < mats.length; i++) mats[i].dispose(); for (let i = 0; i < geos.length; i++) geos[i].dispose(); } catch (e) {} }];
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Neon Relay Bolt (Q): compact blue-white ball of lightning with jagged arcs; lands in a crackling blue-white concussive electric field (volumetric, no flat disc).
function b14NeonRelayBolt(o, p, opts) { try {
  opts = opts || {}; const from = dfxPP(o), to = dfxPP(p), R = opts.radius || 4.6, hits = (Array.isArray(opts.hits) && opts.hits.length ? opts.hits : [{ p: to, g: to, t: opts.flyT || 0.3 }]).map(function (h) { const hp = dfxPP(h.p || to), hg = dfxPP(h.g || h.p || to); return { px: hp.x, py: hp.y, pz: hp.z, gx: hg.x, gy: hg.y, gz: hg.z, t: +h.t || 0 }; });
  const wind = Array.isArray(opts.hits) && opts.hits.length ? (opts.wind != null ? +opts.wind : 0.35) : 0, flyT = hits[hits.length - 1].t || 0.3, T0 = dfxU.value, TTL = flyT + wind + 1.9;
  const fx = dfxNew(TTL, to.x, (to.y || 0) + 1.0, to.z), G = { sph: b14Sph(), cyl: b14Cyl() };
  const orb = b14Grp(fx, from.x, from.y, from.z); const core = b14Mesh(fx, orb, G.sph, b14Mat(fx, 0xf2fdff, true, 1), 0.095, 0.095, 0.095, 0, 0, 0), sh = b14Mesh(fx, orb, G.sph, b14Mat(fx, 0x49b8ff, true, 0.75), 0.19, 0.19, 0.19, 0, 0, 0);
  const osp = b14Spr(fx, orb, "flare1", 0x8fe4ff, 0.85, 0.7, 0, 0, 0), ost = b14Spr(fx, orb, "star3", 0xf2fdff, 0.85, 0.44, 0, 0, 0);
  const trl = dfxLayer(fx, "magic5", "add", "bill", 70, true), arl = dfxLayer(fx, "arc1", "add", "bill", 60, true), arc = dfxLayer(fx, "arc3", "add", "bill", 56, true), sp = dfxLayer(fx, "spark4", "add", "bill", 70, false), vsp = dfxLayer(fx, "vs_spark", "add", "bill", 40, false);
  for (let zi = 0; zi < hits.length; zi++) {
    const h = hits[zi], gy = h.gy + 0.05, gx = h.gx, gz = h.gz, bt = T0 + h.t + wind;
    const waveM = b14Mat(fx, 0x5cc8ff, true, 0.0), waveM2 = b14Mat(fx, 0xe6fbff, true, 0.0), wg = b14Geo("relayWave", function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 36, 2, true); });
    const w1 = b14Mesh(fx, null, wg, waveM, 1, 0.7, 1, gx, gy + 0.35, gz), w2 = b14Mesh(fx, null, wg, waveM2, 0.8, 0.5, 0.8, gx, gy + 0.3, gz); w1.visible = false; w2.visible = false;
    for (let i = 0; i < 78; i++) { const a = dfxRnd(i * 2.7 + zi * 5 + 1) * 6.283, rr = R * 0.5 * Math.pow(dfxRnd(i * 3.1 + 4), 0.75), hh = 0.06 + dfxRnd(i * 1.7 + 6) * 2.0, v = 1.6 + dfxRnd(i + 3) * 3.0;
      b13Card(i % 4 === 0 ? arc : (i % 4 === 1 ? arl : sp), gx + Math.cos(a) * rr, gy + hh, gz + Math.sin(a) * rr, Math.cos(a) * v * 0.65, 1.4 + dfxRnd(i + 8) * 2.6, Math.sin(a) * v * 0.65, bt - 0.04 + dfxRnd(i * 2.3) * 0.12, 0.5 + dfxRnd(i * 1.9) * 0.4, i % 4 === 2 ? 0.16 : (i % 4 === 3 ? 0.5 : 0.34), i % 4 === 2 ? 0.05 : (i % 4 === 3 ? 1.25 : 0.9), i % 4 === 3 ? 1.0 : 0.5, i % 4 === 3 ? 0.94 : 0.82, 1.0, 0.92, { rot: a, rspd: 2.8, grav: 1.2, fo: 0.45, shrink: 0.45, ax: 1, ay: i % 4 === 3 ? 1 : (i % 4 === 0 ? 2.0 : 1.5) }); }
    b14Spray(vsp, gx, gy + 0.3, gz, bt, 26, 8.5, [0.72, 0.92, 1.0], [1.0, 0.98, 0.72], 0.32, 0.06, 0.6, 1.8);
    b13Card(arc, gx, gy + 0.9, gz, 0, 0.2, 0, bt, 0.28, 0.7, 2.6, 0.5, 0.84, 1.0, 0.9, { rot: 0.4, rspd: 1.2, fo: 0.3, shrink: 0.5, ax: 1, ay: 1.4 });
    b13Card(sp, gx, gy + 0.7, gz, 0, 0.2, 0, bt + 0.01, 0.26, 0.5, 1.9, 0.95, 0.99, 1.0, 0.9, { rot: 1.1, rspd: 1.6, fo: 0.3, shrink: 0.5 });
    h._w1 = w1; h._w2 = w2; h._w1m = waveM; h._w2m = waveM2; h._bt = bt;
  }
  fx._nt = 0;
  fx.tick = function (dt, age) {
    if (age < flyT) { const k = Math.min(1, age / Math.max(0.01, flyT)), x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k + Math.sin(k * 3.14159) * 0.5, z = from.z + (to.z - from.z) * k; orb.position.set(x, y, z); orb.rotation.y += dt * 14; orb.visible = true;
      fx._nt -= dt; if (fx._nt <= 0) { fx._nt = 0.024; const s = dfxU.value; for (let k2 = 0; k2 < 2; k2++) { b13E(k2 ? arl : trl, x + (dfxRnd(age * 31 + k2) - 0.5) * 0.16, y + (dfxRnd(age * 37 + k2) - 0.5) * 0.16, z + (dfxRnd(age * 41 + k2) - 0.5) * 0.16, (dfxRnd(age * 17 + k2) - 0.5) * 0.6, 0.2, (dfxRnd(age * 19 + k2) - 0.5) * 0.6, 0.34, 0.28, 0.8, k2 ? 0.45 : 0.34, k2 ? 0.8 : 0.68, 1.0, 0.8, { rot: dfxRnd(age * 23) * 6.3, rspd: 2.4, fo: 0.45, shrink: 0.45 }); }
        b13E(sp, x, y, z, (dfxRnd(age * 43) - 0.5) * 2.0, 0.6 + dfxRnd(age * 47) * 1.2, (dfxRnd(age * 53) - 0.5) * 2.0, 0.28, 0.12, 0.04, 0.9, 0.98, 0.76, 0.9, { rspd: 4.0, grav: 4, fo: 0.4, shrink: 0.4 }); } }
    else orb.visible = false;
    for (let zi = 0; zi < hits.length; zi++) { const h = hits[zi], t = age - (h.t); if (t < 0) continue; const pp = wind > 0 ? Math.max(0, Math.min(1, (t - wind) / 0.55)) : Math.min(1, t / 0.55), show = t >= wind && pp < 1;
      h._w1.visible = show; h._w2.visible = show; if (show) { const rr = 0.6 + R * 1.05 * (1 - Math.pow(1 - pp, 2)); h._w1.scale.set(rr, 0.42 + 0.45 * (1 - pp), rr); h._w2.scale.set(rr * 0.78, 0.3 + 0.3 * (1 - pp), rr * 0.78); h._w1m.opacity = 0.24 * (1 - pp); h._w2m.opacity = 0.36 * (1 - pp); }
      if (zi === 0 && t < wind) { const pr = t / Math.max(0.05, wind); h._w1.visible = true; h._w2.visible = true; h._w1.scale.set(0.5 + pr * 1.2, 0.32, 0.5 + pr * 1.2); h._w2.scale.set(0.4 + pr * 0.9, 0.26, 0.4 + pr * 0.9); h._w1m.opacity = 0.2 * pr; h._w2m.opacity = 0.32 * pr; }
    }
  };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Neon High Gear (E): full-body electric blue glow and arcs at hands, arms and feet with bright blue static sparks / footprints; no shield-like aura or flat ground ring.
function b14NeonHighGear(getPos, opts) { try {
  const fp = !!(opts && opts.fp), fx = dfxNew(1e9, 0, 0, 0), root = b14Grp(fx, 0, 0, 0); fx.centerObj = root;
  const ar = dfxLayer(fx, "arc1", "add", "bill", 90, true), sp = dfxLayer(fx, "spark4", "add", "bill", 60, true), ar3 = dfxLayer(fx, "arc3", "add", "bill", 44, true), st = dfxLayer(fx, "star3", "add", "bill", 24, true), fpL = dfxLayer(fx, "magic5", "add", "bill", 60, true);
  const hgL = b14Spr(fx, root, "magic5", 0x58c8ff, 0.42, 0.95, 0, 0, 0), hgR = b14Spr(fx, root, "magic5", 0x58c8ff, 0.42, 0.95, 0, 0, 0), hgC = b14Spr(fx, root, "magic5", 0x8fe0ff, 0.3, 1.5, 0, 0, 0);
  fx._ne = 0; let lastFoot = -1, side = 1;
  const cr = { x: 0, y: 0, z: 0 }, fw = { x: 0, y: 0, z: -1 }, rt = { x: 1, y: 0, z: 0 }, up = { x: 0, y: 1, z: 0 }, tmpM = new THREE.Matrix4();
  function camBasis() { if (typeof camera === "undefined" || !camera) return false; try { tmpM.copy(camera.matrixWorld); const e = tmpM.elements; rt.x = e[0]; rt.y = e[1]; rt.z = e[2]; up.x = e[4]; up.y = e[5]; up.z = e[6]; fw.x = -e[8]; fw.y = -e[9]; fw.z = -e[10]; cr.x = camera.position.x; cr.y = camera.position.y; cr.z = camera.position.z; return true; } catch (e) { return false; } }
  fx.tick = function (dt, age) { let p = null; try { p = typeof getPos === "function" ? getPos() : getPos; } catch (e) {} if (!p) p = root.position; const px = p.x || 0, py = p.y || 0, pz = p.z || 0, gy = dfxGY(px, pz, py), s = dfxU.value; fx.cx = px; fx.cz = pz;
    const hasCam = fp && camBasis();
    // blue static at the feet and trailing blue footprints on the floor
    if (hasCam) { const hxL = cr.x + fw.x * 0.66 - rt.x * 0.36 - up.x * 0.27, hyL = cr.y + fw.y * 0.66 - rt.y * 0.36 - up.y * 0.27, hzL = cr.z + fw.z * 0.66 - rt.z * 0.36 - up.z * 0.27, hxR = cr.x + fw.x * 0.66 + rt.x * 0.36 - up.x * 0.27, hyR = cr.y + fw.y * 0.66 + rt.y * 0.36 - up.y * 0.27, hzR = cr.z + fw.z * 0.66 + rt.z * 0.36 - up.z * 0.27, pw = 0.85 + 0.15 * Math.sin(age * 9);
      hgL.position.set(hxL, hyL, hzL); hgR.position.set(hxR, hyR, hzR); hgC.position.set(cr.x + fw.x * 1.1, cr.y + fw.y * 1.1 - up.y * 0.45, cr.z + fw.z * 1.1 - up.z * 0.45); hgL.scale.setScalar(0.95 * pw); hgR.scale.setScalar(0.95 * pw); hgC.scale.setScalar(1.5 * pw); hgL.material.opacity = 0.42; hgR.material.opacity = 0.42; hgC.material.opacity = 0.26;
      const fx0 = cr.x + fw.x * 1.0, fy0 = cr.y - 0.95, fz0 = cr.z + fw.z * 1.0; if (Math.sin(age * 20) > 0.35) b13E(ar, fx0 - rt.x * 0.22, fy0, fz0 - rt.z * 0.22, rt.x * 0.15, 0.2, rt.z * 0.15, 0.18, 0.14, 0.28, 0.3, 0.82, 1.0, 0.75, { rot: age * 5, rspd: 2.8, fo: 0.4, shrink: 0.4, ax: 1, ay: 1.6 }); if (Math.sin(age * 20 + 2) > 0.35) b13E(ar, fx0 + rt.x * 0.22, fy0, fz0 + rt.z * 0.22, -rt.x * 0.15, 0.2, -rt.z * 0.15, 0.18, 0.14, 0.28, 0.3, 0.82, 1.0, 0.75, { rot: age * 5 + 1, rspd: 2.8, fo: 0.4, shrink: 0.4, ax: 1, ay: 1.6 }); }
    else { hgL.material.opacity = 0; hgR.material.opacity = 0; hgC.material.opacity = 0; }
    if (Math.floor(age * 7) !== lastFoot) { lastFoot = Math.floor(age * 7); side = -side; const tx = px + rt.x * 0.22 * side, tz = pz + rt.z * 0.22 * side; b13E(fpL, tx, gy + 0.03, tz, 0, 0, 0, 0.5, 0.28, 0.42, 0.45, 0.86, 1.0, 0.85, { rot: age * 3, rspd: 0.6, fo: 0.6, shrink: 0.35, ax: 0.8, ay: 1.4 }); }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.055;
      for (let k = 0; k < 2; k++) { const sd = k ? 1 : -1, a0 = age * 15 + k * 3.3, ax0 = px + rt.x * sd * 0.24, az0 = pz + rt.z * sd * 0.24;
        b13E(ar3, ax0, gy + 0.12 + dfxRnd(a0) * 0.35, az0, sd * rt.x * 0.8 + (dfxRnd(a0 + 2) - 0.5) * 0.7, 0.5 + dfxRnd(a0 + 4) * 0.5, sd * rt.z * 0.8 + (dfxRnd(a0 + 6) - 0.5) * 0.7, 0.2, 0.16, 0.34, 0.38, 0.82, 1.0, 0.8, { rot: a0, rspd: 2.9, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.6 });
        b13E(sp, ax0, gy + 0.08 + dfxRnd(a0 + 8) * 0.4, az0, sd * (0.8 + dfxRnd(a0 + 10) * 0.9), 0.8 + dfxRnd(a0 + 12) * 1.0, (dfxRnd(a0 + 14) - 0.5) * 1.2, 0.26, 0.14, 0.05, 0.55, 0.86, 1.0, 0.85, { rspd: 4.2, grav: 5, fo: 0.42, shrink: 0.4 }); }
      if (hasCam) { // small bright arcs around both lower arms/hands in first person + hand glow sprites above
        for (let k = 0; k < 2; k++) { const sd = k ? 1 : -1, hx = cr.x + fw.x * 0.68 + rt.x * sd * 0.35 - up.x * 0.26, hy = cr.y + fw.y * 0.68 + rt.y * sd * 0.35 - up.y * 0.26, hz = cr.z + fw.z * 0.68 + rt.z * sd * 0.35 - up.z * 0.26;
          b13E(ar, hx + (dfxRnd(age * 29 + k) - 0.5) * 0.1, hy + (dfxRnd(age * 31 + k) - 0.5) * 0.1, hz + (dfxRnd(age * 37 + k) - 0.5) * 0.1, -rt.x * sd * 0.3, 0.3, -rt.z * sd * 0.3, 0.2, 0.12, 0.24, 0.38, 0.82, 1.0, 0.72, { rot: age * 8 + k, rspd: 2.6, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.6 });
          if (Math.sin(age * 23 + k * 2) > 0.7) b13E(st, hx, hy, hz, 0, 0.08, 0, 0.18, 0.1, 0.24, 0.58, 0.88, 1.0, 0.55, { rot: age * 3, rspd: 1.4, fo: 0.35, shrink: 0.5 }); }
      } else {
        for (let k = 0; k < 2; k++) { const sd = k ? 1 : -1, a1 = age * 14 + k * 3; b13E(ar, px + rt.x * sd * 0.5, gy + 0.72 + dfxRnd(a1) * 0.8, pz + rt.z * sd * 0.5, sd * 0.3, 0.3, (dfxRnd(a1 + 3) - 0.5) * 0.5, 0.2, 0.2, 0.42, 0.4, 0.84, 1.0, 0.8, { rot: a1, rspd: 2.7, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.6 }); }
      }
    }
  };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Neon Overdrive (X): full-body electric blue glow with arcs/sparks at body and hands, plus yellow-white accent sparks; no ground ring.
function b14NeonOverdrive(p, seconds) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), ttl = Math.max(0.6, seconds || 12), T0 = dfxU.value, fx = dfxNew(ttl, p.x, gy + 1.15, p.z), root = b14Grp(fx, p.x, gy, p.z); fx.centerObj = root;
  const ar = dfxLayer(fx, "arc1", "add", "bill", 70, true), sp = dfxLayer(fx, "spark4", "add", "bill", 40, true), ar3 = dfxLayer(fx, "arc3", "add", "bill", 36, true), st = dfxLayer(fx, "star3", "add", "bill", 18, true);
  const ogL = b14Spr(fx, root, "magic5", 0x58c8ff, 0.45, 1.3, 0, 0, 0), ogR = b14Spr(fx, root, "magic5", 0x58c8ff, 0.45, 1.3, 0, 0, 0);
  const cr = { x: 0, y: 0, z: 0 }, fw = { x: 0, y: 0, z: -1 }, rt = { x: 1, y: 0, z: 0 }, up = { x: 0, y: 1, z: 0 }, tmpM = new THREE.Matrix4();
  function camBasis() { if (typeof camera === "undefined" || !camera) return false; try { tmpM.copy(camera.matrixWorld); const e = tmpM.elements; rt.x = e[0]; rt.y = e[1]; rt.z = e[2]; up.x = e[4]; up.y = e[5]; up.z = e[6]; fw.x = -e[8]; fw.y = -e[9]; fw.z = -e[10]; cr.x = camera.position.x; cr.y = camera.position.y; cr.z = camera.position.z; return true; } catch (e) { return false; } }
  fx._ne = 0; const hasCam = camBasis();
  fx.tick = function (dt, age) { const s = dfxU.value, a0 = age * 17, out = age > ttl - 0.35 ? Math.max(0, (ttl - age) / 0.35) : 1; const pw = 0.86 + 0.14 * Math.sin(age * 8);
    if (hasCam) { const hxL = cr.x + fw.x * 0.66 - rt.x * 0.36 - up.x * 0.27, hyL = cr.y + fw.y * 0.66 - rt.y * 0.36 - up.y * 0.27, hzL = cr.z + fw.z * 0.66 - rt.z * 0.36 - up.z * 0.27, hxR = cr.x + fw.x * 0.66 + rt.x * 0.36 - up.x * 0.27, hyR = cr.y + fw.y * 0.66 + rt.y * 0.36 - up.y * 0.27, hzR = cr.z + fw.z * 0.66 + rt.z * 0.36 - up.z * 0.27; ogL.position.set(hxL, hyL, hzL); ogR.position.set(hxR, hyR, hzR); ogL.scale.setScalar(1.3 * pw); ogR.scale.setScalar(1.3 * pw); ogL.material.opacity = 0.45 * out; ogR.material.opacity = 0.45 * out; } else { ogL.material.opacity = 0; ogR.material.opacity = 0; }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045;
    for (let k = 0; k < 2; k++) { const a = dfxRnd(a0 + k * 7) * 6.283, h = 0.25 + dfxRnd(a0 + 5 + k) * 1.35, r = hasCam ? 1.25 + dfxRnd(a0 + 9 + k) * 0.55 : 0.8 + dfxRnd(a0 + 9 + k) * 0.4;
      const bx = hasCam ? cr.x + fw.x * (0.9 + dfxRnd(a0 + k * 3) * 0.8) + rt.x * Math.cos(a) * r + up.x * (h - 0.9) : p.x + Math.cos(a) * r, by = hasCam ? cr.y + fw.y * 0.9 + up.y * (h - 0.8) : gy + h, bz = hasCam ? cr.z + fw.z * 0.9 + rt.z * Math.cos(a) * r + up.z * (h - 0.9) : p.z + Math.sin(a) * r;
      b13E(ar, bx, by, bz, -Math.sin(a) * 0.4, 0.3 + dfxRnd(a0 + 11 + k) * 0.4, Math.cos(a) * 0.4, 0.24, hasCam ? 0.34 : 0.28, hasCam ? 0.66 : 0.5, 0.36, 0.8, 1.0, 0.85 * out, { rot: dfxRnd(a0 + 13 + k) * 6.3, rspd: 2.8, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.7 });
      if (k === 0) b13E(ar3, bx, by + 0.1, bz, Math.cos(a) * 0.7, 0.3, Math.sin(a) * 0.7, 0.22, 0.26, 0.48, 0.38, 0.82, 1.0, 0.78 * out, { rot: a, rspd: 2.4, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.7 });
      if (k === 1) b13E(sp, bx, by, bz, Math.cos(a) * 1.1, 0.6, Math.sin(a) * 1.1, 0.26, 0.14, 0.05, 0.55, 0.86, 1.0, 0.85 * out, { rot: a, rspd: 4.2, grav: 5, fo: 0.42, shrink: 0.45 }); }
    if (hasCam) { for (let k = 0; k < 2; k++) { const sd = k ? 1 : -1, hx = cr.x + fw.x * 0.68 + rt.x * sd * 0.35 - up.x * 0.26, hy = cr.y + fw.y * 0.68 + rt.y * sd * 0.35 - up.y * 0.26, hz = cr.z + fw.z * 0.68 + rt.z * sd * 0.35 - up.z * 0.26;
      b13E(ar, hx, hy, hz, -rt.x * sd * 0.35, 0.3, -rt.z * sd * 0.35, 0.2, 0.14, 0.3, 0.36, 0.82, 1.0, 0.75 * out, { rot: a0 + k, rspd: 2.6, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.6 });
      if (Math.sin(age * 23 + k * 2) > 0.6) b13E(st, hx, hy, hz, 0, 0.08, 0, 0.18, 0.12, 0.28, 0.62, 0.9, 1.0, 0.6 * out, { rot: age * 4, rspd: 1.5, fo: 0.35, shrink: 0.5 }); } }
    if (Math.sin(age * 27) > 0.6) b13E(st, p.x + (dfxRnd(a0 + 5) - 0.5) * 0.6, gy + 0.9 + dfxRnd(a0 + 7) * 0.6, p.z + (dfxRnd(a0 + 9) - 0.5) * 0.6, 0, 0, 0, 0.16, 0.12, 0.3, 0.95, 0.95, 0.66, 0.6 * out, { rot: age * 4, rspd: 1.2, fo: 0.35, shrink: 0.5 }); } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Neon Overdrive beam: jagged white-blue lightning hitscan beam with cyan fringe and small yellow-white forks, muzzle and impact flashes; no flat disc.
function b14NeonOverdriveBeam(o, d, len, fp) { try {
  const O = dfxPP(o), D = dfxPP(d), L = Math.max(1.5, len || 12), dl = Math.hypot(D.x, D.y, D.z) || 1, ux = D.x / dl, uy = D.y / dl, uz = D.z / dl, T0 = dfxU.value, K = fp ? 0.72 : 1;
  const ex = O.x + ux * L, ey = O.y + uy * L, ez = O.z + uz * L, fx = dfxNew(0.42, (O.x + ex) * 0.5, (O.y + ey) * 0.5, (O.z + ez) * 0.5);
  b14Bolt(fx, O.x, O.y, O.z, ex, ey, ez, 0x4cc4ff, 0.052 * K, 11, 0.34 * K, 0xfff0a0);
  b14Bolt(fx, O.x, O.y, O.z, ex, ey, ez, 0x9fe8ff, 0.02 * K, 8, 0.22 * K, 0xffffff);
  const arc = dfxLayer(fx, "arc1", "add", "bill", 34, false), arc3 = dfxLayer(fx, "arc3", "add", "bill", 26, false), gl = dfxLayer(fx, "magic5", "add", "bill", 12, false), st = dfxLayer(fx, "star3", "add", "bill", 8, false), sp = dfxLayer(fx, "spark4", "add", "bill", 26, false);
  for (let i = 1; i <= 12; i++) { const t = i / 13, x = O.x + ux * L * t, y = O.y + uy * L * t, z = O.z + uz * L * t;
    b13Card(arc, x + (dfxRnd(i * 3.1) - 0.5) * 0.34 * K, y + (dfxRnd(i * 5.3) - 0.5) * 0.34 * K, z + (dfxRnd(i * 7.7) - 0.5) * 0.34 * K, 0, 0, 0, T0 + 0.004 + i * 0.004, 0.22, 0.42 * K, 0.78 * K, 0.42, 0.78, 1.0, 0.9, { rot: dfxRnd(i * 11) * 6.3, rspd: 3.2, fo: 0.35, shrink: 0.55, ax: 1, ay: 1.9 });
    if (i % 3 === 0) b13Card(arc3, x, y + 0.08 * K, z, (dfxRnd(i + 2) - 0.5) * 0.6, 0.16, (dfxRnd(i + 4) - 0.5) * 0.6, T0 + 0.02 + i * 0.006, 0.2, 0.32 * K, 0.58 * K, 0.4, 0.7, 1.0, 0.76, { rot: i * 1.3, rspd: 2.6, fo: 0.35, shrink: 0.55, ax: 1, ay: 1.8 });
    if (i % 4 === 0) b13Card(sp, x, y, z, (dfxRnd(i + 6) - 0.5) * 2.2, (dfxRnd(i + 8) - 0.5) * 1.4, (dfxRnd(i + 10) - 0.5) * 2.2, T0 + 0.01 + i * 0.005, 0.26, 0.14 * K, 0.04, 1.0, 0.92, 0.55, 0.92, { rot: 0, rspd: 3.8, grav: 1.5, fo: 0.4, shrink: 0.4 }); }
  b13Card(gl, O.x + ux * 0.05, O.y + uy * 0.05, O.z + uz * 0.05, 0, 0, 0, T0, 0.3, 0.36 * K, 0.8 * K, 0.72, 0.92, 1.0, 0.92, { rot: 0, rspd: 2.0, fo: 0.35, shrink: 0.45 });
  b13Card(st, O.x, O.y, O.z, 0, 0, 0, T0, 0.22, 0.26 * K, 0.66 * K, 0.96, 1.0, 0.9, 0.9, { rot: 1.1, rspd: 2.0, fo: 0.3, shrink: 0.45 });
  b13Card(st, ex, ey, ez, 0, 0, 0, T0 + 0.015, 0.32, 0.4 * K, 1.6 * K, 0.9, 0.98, 1.0, 0.95, { rot: 0, rspd: 1.8, fo: 0.3, shrink: 0.45 });
  b13Card(gl, ex, ey, ez, 0, 0, 0, T0 + 0.015, 0.3, 0.34 * K, 1.05 * K, 0.4, 0.72, 1.0, 0.88, { rot: 0.7, rspd: 2.3, fo: 0.35, shrink: 0.45 });
  b14Spray(sp, ex, ey, ez, T0 + 0.02, 16, 7.5 * K, [0.6, 0.86, 1.0], [1.0, 0.95, 0.66], 0.16 * K, 0.05, 0.4, 1.6);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
