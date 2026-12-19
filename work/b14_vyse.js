// B14 Vyse look pass: dark gunmetal / liquid-metal with violet-magenta seams (details in each builder).
var B14_VY_SHEAR_FS = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float grain=n(vUv*vec2(34.0,14.0));float brush=n(vec2(vUv.x*46.0,vUv.y*7.0+uSeed));vec3 pew=vec3(0.19,0.21,0.25),dark=vec3(0.06,0.07,0.09),sil=vec3(0.5,0.54,0.6);vec3 col=mix(dark,pew,0.35+0.5*grain);col=mix(col,sil,brush*0.22*clamp(1.0-vUv.y*0.4,0.0,1.0));float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.3);col+=vec3(0.24,0.2,0.42)*f*0.35;float seam=0.0;float sv=abs(fract(vUv.x*6.0+n(vec2(vUv.x*5.0,vUv.y*3.0+uSeed))*0.4)-0.5);seam+=pow(max(0.0,1.0-sv*2.0),22.0)*(0.45+0.55*n(vec2(vUv.x*11.0+uSeed,vUv.y*2.0-uT*0.4)));float sh=abs(fract(vUv.y*2.5+vUv.x*1.0+n(vec2(vUv.x*4.0,uT*0.2+uSeed))*0.3+uSeed)-0.5);seam+=pow(max(0.0,1.0-sh*2.0),26.0)*0.8;seam*=smoothstep(0.0,0.12,vUv.y);col+=mix(vec3(0.66,0.28,0.94),vec3(0.94,0.38,0.82),n(vUv*7.0+uSeed))*(seam*1.0+0.07*smoothstep(0.55,0.95,grain));float top=1.0-smoothstep(0.0,0.045,vUv.y);col+=vec3(0.72,0.46,0.96)*top*0.48;float a=clamp(0.97-0.1*f,0.0,1.0)*(1.0-uP);gl_FragColor=vec4(col,a);}";
function b14VyShear(p, yaw, len, seconds) { try {
  p = dfxPP(p); const L = Math.max(1.5, len || 6), H = 2.5, ttl = Math.max(1.2, seconds || 8), T0 = dfxU.value, Y = yaw || 0, gy = b13Ground(p.x, p.z, p.y);
  const dx = -Math.sin(Y), dz = -Math.cos(Y), rx = Math.cos(Y), rz = -Math.sin(Y), cx = p.x, cz = p.z;
  const fx = dfxNew(ttl, cx, gy + H * 0.5, cz);
  const root = b14Grp(fx, p.x - rx * L * 0.5, gy, p.z - rz * L * 0.5); root.rotation.y = Y;
  // jagged dark-metal wall geometry (thin closed slab, shard profile along the top edge)
  const pos = [], uv = [], ind = [], thick = 0.09, N = 34, prof = [];
  for (let i = 0; i <= N; i++) { const u = i / N, x = u * L, base = H * (0.62 + 0.22 * dfxRnd(i * 2.7 + 3) + (i % 3 === 0 ? 0.16 * dfxRnd(i + 5) : 0)); prof.push(base); }
  for (let side = 0; side < 2; side++) { const zoff = side ? thick : -thick, off = side ? N * 2 + 2 : 0;
    for (let i = 0; i <= N; i++) { const u = i / N, x = u * L, top = prof[i], tp = Math.abs(i - N / 2) / (N / 2), lean = (0.06 + 0.05 * Math.sin(i * 1.7)) * (i % 2 ? 1 : -1);
      pos.push(x, 0, zoff, x + lean, top * (0.86 + 0.14 * Math.abs(Math.sin(i * 2.1))), zoff); uv.push(u, 0, u, 1);
      if (i < N) { const k = off + i * 2; ind.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  }
  for (let i = 0; i <= N; i++) { const u = i / N, x = u * L, top = prof[i];
    if (i === 0 || i === N) { const k = pos.length / 3; pos.push(x, 0, -thick, x, 0, thick, x, top, thick, x, 0, thick); uv.push(u, 0, u, 0, u, 1, u, 0); if (i === 0) ind.push(k, k + 1, k + 2); else ind.push(k + 1, k, k + 2); }
    const k2 = pos.length / 3; pos.push(x, 0, -thick, x, 0, thick, x, top, thick, x, 0, thick); uv.push(u, 0, u, 0, u, 1, u, 0);
    if (i === N) { ind.push(k2, k2 + 1, k2 + 2); } else { const k3 = pos.length / 3; pos.push(x, 0, thick, x, 0, -thick, x, top, -thick); uv.push(u, 0, u, 0, u, 1); }
  }
  // close the side faces properly with separate quad strips (front face z=-t, back z=+t, plus edge caps)
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ind); geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: dfxU, uP: { value: 0 }, uSeed: { value: 1.37 } }, vertexShader: "varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}", fragmentShader: B14_VY_SHEAR_FS, transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.NormalBlending });
  const wall = new THREE.Mesh(geo, mat); wall.renderOrder = 2; wall.raycast = function () {}; root.add(wall);
  // 3D thorn spikes on the jagged top + shards at the base + seam crystals
  const G = { cone: b14Cone(), cyl: b14Cyl(), box: b14Box() };
  const metalM = b14Mat(fx, 0x262a33, false, 0.98), darkM = b14Mat(fx, 0x14161c, false, 0.98), silM = b14Mat(fx, 0x5a606e, false, 0.95), seamM = b14Mat(fx, 0x9a46e6, true, 0.85), magM = b14Mat(fx, 0xe64cc0, true, 0.8), whM = b14Mat(fx, 0xc8bce8, true, 0.9);
  const spikes = []; for (let i = 0; i < 13; i++) { const u = 0.04 + 0.92 * (i / 12), x = u * L, h = 0.45 + dfxRnd(i * 3.3 + 7) * 0.75, w = 0.14 + dfxRnd(i + 4) * 0.1; const top = prof[Math.round(u * N)];
    const s = b14Mesh(fx, root, G.cone, i % 4 === 0 ? silM : metalM, w, h, w * 0.7, x, top + h * 0.36, (i % 2 ? 0.04 : -0.04), (i % 2 ? 1 : -1) * 0.14, 0, (i % 3 - 1) * 0.2); spikes.push(s);
    b14Mesh(fx, s, G.cone, i % 3 === 0 ? magM : seamM, w * 0.24, h * 0.7, w * 0.2, 0, h * 0.12, 0.4); }
  for (let i = 0; i < 9; i++) { const x = 0.2 + dfxRnd(i * 2.9 + 5) * (L - 0.4), side = i % 2 ? 1 : -1, h = 0.28 + dfxRnd(i + 3) * 0.38; b14Mesh(fx, root, G.cone, i % 3 === 0 ? seamM : darkM, 0.12, h, 0.1, x, h * 0.4, side * 0.16, side * 0.42, 0, (dfxRnd(i + 6) - 0.5) * 0.3); }
  // vertical seam glow strips embedded on the face and pulsing light cards
  const seamL = dfxLayer(fx, "vapor2", "add", "bill", 44, false), mgL = dfxLayer(fx, "magic5", "add", "bill", 36, false), spL = dfxLayer(fx, "arc1", "add", "bill", 30, false);
  for (let i = 0; i < 10; i++) { const u = 0.06 + 0.88 * (i / 9), x = u * L, wxp = p.x - rx * L * 0.5 + rx * x + dx * (i % 2 ? 0.06 : -0.06), wzp = p.z - rz * L * 0.5 + rz * x + dz * (i % 2 ? 0.06 : -0.06), h = prof[Math.round(u * N)];
    b13Card(i % 2 ? seamL : spL, wxp, gy + h * 0.45, wzp, 0, 0.06, 0, T0 + 0.05 + i * 0.02, ttl * 0.9, 0.16, 0.66, 0.68, 0.34, 0.98, 0.6, { rot: i * 1.3, rspd: 0.4, fo: 0.5, shrink: 0.1 });
    if (i % 2 === 0) b13Card(mgL, wxp, gy + h * 0.62, wzp, 0, 0.05, 0, T0 + 0.04 + i * 0.03, ttl * 0.8, 0.36, 0.9, 1.0, 0.42, 0.86, 0.42, { rot: i * 0.7, rspd: 0.3, fo: 0.55, shrink: 0.1 }); }
  for (let i = 0; i < 12; i++) { const u = dfxRnd(i * 2.7 + 2), x = p.x - rx * L * 0.5 + rx * (u * L), z = p.z - rz * L * 0.5 + rz * (u * L); b13Card(mgL, x + (dfxRnd(i + 4) - 0.5) * 0.3, gy + 0.1 + dfxRnd(i * 1.9 + 5) * 0.6, z + (dfxRnd(i + 7) - 0.5) * 0.3, 0, 0.5 + dfxRnd(i + 3) * 0.7, 0, T0 + 0.1 + i * 0.04, 1.6 + dfxRnd(i + 6) * 0.7, 0.16, 0.42, 0.72, 0.34, 1.0, 0.75, { rot: i * 1.7, rspd: 1.2, fo: 0.45, shrink: 0.35 }); }
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.46), e = 1 - Math.pow(1 - grow, 3), die = Math.max(0, Math.min(1, (ttl - age) / 0.45)); const sc = Math.max(0.02, e * die); root.scale.set(1, Math.max(0.02, sc), 1); mat.uniforms.uP.value = Math.max(0, 1 - die); root.visible = sc > 0.01; };
  fx.doneFns = [function () { try { mat.dispose(); geo.dispose(); } catch (e) {} }];
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Razorvine: low spreading tangle of dark metal thorns and liquid-metal vines across a 6.25 m area with violet-magenta seams (no orange vein bed).
function b14VyRazorvine(p, r, seconds) { try {
  p = dfxPP(p); const R = Math.max(3, r || 6.25), ttl = Math.max(1.2, seconds || 30), T0 = dfxU.value, gy = b13Ground(p.x, p.z, p.y);
  const fx = dfxNew(ttl, p.x, gy + 0.7, p.z), root = b14Grp(fx, p.x, gy, p.z); root.userData.kad = 1; fx.centerObj = root;
  const G = { cone: b14Cone(), cyl: b14Cyl(), box: b14Box(), sph: b14Sph() };
  const metalM = b14Mat(fx, 0x242832, false, 0.98), darkM = b14Mat(fx, 0x12151b, false, 0.98), silM = b14Mat(fx, 0x5c6270, false, 0.95), seamM = b14Mat(fx, 0x943ee0, true, 0.85), magM = b14Mat(fx, 0xe04ab8, true, 0.8), whM = b14Mat(fx, 0xbfb3dc, true, 0.88);
  // dark metallic ground sheen patches (no orange cracks, no ring)
  const gd = dfxLayer(fx, "smoke", "norm", "ground", 46, false), gv = dfxLayer(fx, "magic5", "add", "ground", 30, false), gc = dfxLayer(fx, "vapor3", "norm", "ground", 30, false);
  for (let i = 0; i < 40; i++) { const a = i * 2.3999 + 0.3, rr = R * 0.86 * Math.sqrt((i + 0.5) / 40), x = Math.cos(a) * rr, z = Math.sin(a) * rr, sz = R * (0.28 + 0.22 * dfxRnd(i * 1.7 + 2));
    dfxGroundAdd(i % 2 ? gd : gc, p.x + x, gy + 0.045 + (i % 3) * 0.004, p.z + z, T0 + 0.02 + i * 0.012, ttl * 0.96, sz, sz * 1.45, 0.09, 0.1, 0.14, 0.62, { rot: dfxRnd(i * 5.1) * 6.3 }); }
  // low liquid-metal thorn tangle: curved chains of tapered dark cones radiating and crossing over the bed
  const thorns = [];
  for (let i = 0; i < 34; i++) {
    const a0 = i * 2.399963 + 0.2, r0 = R * (0.12 + 0.76 * dfxRnd(i * 2.3 + 1)), ox = Math.cos(a0) * r0, oz = Math.sin(a0) * r0, dir = a0 + (dfxRnd(i * 3.7 + 4) - 0.5) * 2.4, segs = 4;
    const base = new THREE.Group(); base.position.set(ox, 0, oz); base.rotation.y = dir; root.add(base);
    for (let j = 0; j < segs; j++) { const u = j / segs, len = (0.75 + 0.5 * dfxRnd(i + j * 2.1 + 6)) * (R / 6.25), h = 0.95 - u * 0.45, curl = Math.sin(u * 3.14 + i) * 0.35 + 0.25;
      const m = b14Mesh(fx, base, G.cone, j === segs - 1 ? silM : (i % 4 === 0 ? metalM : darkM), 0.14 + 0.1 * (1 - u), len * 1.5, 0.12 + 0.08 * (1 - u), 0, 0.35 + u * 0.75, u * 1.5 * (R / 6.25), -0.95 - curl * 0.2, 0, 0);
      m.rotation.x = -1.05 - curl * 0.35; thorns.push({ m, d: i * 0.008 + j * 0.012, h: 0.14 + 0.1 * (1 - u), len: len * 1.5 });
      // violet-magenta glowing seam running along the top of each thorn
      if (j < segs - 1) { const sm = b14Mesh(fx, base, G.cone, (i + j) % 3 === 0 ? magM : seamM, 0.045, len * 1.1, 0.04, 0, 0.48 + u * 0.8, u * 1.45 * (R / 6.25) - 0.05, -1.05 - curl * 0.35, 0, 0); thorns.push({ m: sm, d: i * 0.008 + j * 0.012 + 0.01, h: 0.045, len: len * 1.1 }); }
    }
    // bright tip glint
    const tip = b14Spr(fx, base, "magic5", i % 3 === 0 ? 0xd85cc0 : 0x8f4fe0, 0.38, 0.5 + 0.2 * dfxRnd(i + 3), 0, 0.95, segs * 1.45 * (R / 6.25));
    thorns.push({ m: tip, d: i * 0.008 + 0.04, spr: 1 });
  }
  // thin twisted metal vines / cables snaking low across the bed with violet seam glow
  const vineM = b14Mat(fx, 0x343944, false, 0.96), vine2M = b14Mat(fx, 0x1e2129, false, 0.96);
  for (let i = 0; i < 9; i++) { const a0 = i * 0.698 + 0.15, pts = []; for (let j = 0; j <= 8; j++) { const u = j / 8, rr = R * 0.9 * u, a = a0 + Math.sin(u * 5.2 + i * 1.3) * 0.32; pts.push([Math.cos(a) * rr, 0.12 + Math.abs(Math.sin(u * 7 + i)) * 0.32, Math.sin(a) * rr]); }
    for (let j = 0; j < 8; j++) { const a = pts[j], b = pts[j + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, mz = (a[2] + b[2]) / 2, ddx = b[0] - a[0], ddy = b[1] - a[1], ddz = b[2] - a[2], len = Math.hypot(ddx, ddy, ddz), yw = Math.atan2(ddx, ddz), pitch = Math.atan2(ddy, Math.hypot(ddx, ddz));
      const m = b14Mesh(fx, root, G.cyl, i % 2 ? vineM : vine2M, 0.075 * (1 - j * 0.06), len * 1.15, 0.075 * (1 - j * 0.06), mx, my, mz, Math.PI / 2 - pitch, yw, 0); thorns.push({ m, d: 0.06 + i * 0.018 + j * 0.02, s0: 0.075 * (1 - j * 0.06), sy: len * 1.15 });
      if (j % 2 === 0) { const sv = b14Mesh(fx, root, G.cyl, (i + j) % 3 === 0 ? magM : seamM, 0.022 * (1 - j * 0.06), len * 0.95, 0.022 * (1 - j * 0.06), mx, my + 0.075, mz, Math.PI / 2 - pitch, yw, 0); thorns.push({ m: sv, d: 0.06 + i * 0.018 + j * 0.02 + 0.012, s0: 0.022 * (1 - j * 0.06), sy: len * 0.95 }); }
    } }
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 70], ["st", "star3", "add", 26], ["sp", "spark4", "add", 44], ["arc", "arc1", "add", 34], ["sm", "smoke", "norm", 44]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 34; i++) { const a = dfxRnd(i * 2.7 + 1) * 6.283, rr = R * 0.85 * Math.sqrt(dfxRnd(i * 1.9 + 4)), x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr, y = gy + 0.12 + dfxRnd(i + 3) * 0.5; b13Card(i % 4 === 0 ? L.st : L.mg, x, y, z, Math.cos(a) * 0.25, 0.4 + dfxRnd(i + 5) * 0.5, Math.sin(a) * 0.25, T0 + 0.05 + dfxRnd(i + 6) * 0.5, 1.4 + dfxRnd(i + 7) * 0.9, 0.18, 0.42, i % 3 === 0 ? 1.0 : 0.62, i % 3 === 0 ? 0.4 : 0.32, i % 3 === 0 ? 0.86 : 1.0, 0.7, { rot: a, rspd: 1.4, fo: 0.45, shrink: 0.4 }); }
  for (let i = 0; i < 26; i++) { const a = dfxRnd(i * 4.1 + 2) * 6.283, rr = R * (0.2 + 0.62 * dfxRnd(i + 4)), x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr; b13Card(i % 2 ? L.sp : L.arc, x, gy + 0.15 + dfxRnd(i + 6) * 0.45, z, Math.cos(a) * 0.6, 0.7 + dfxRnd(i + 8) * 0.9, Math.sin(a) * 0.6, T0 + 0.08 + dfxRnd(i + 5) * 0.6, 0.7 + dfxRnd(i + 3) * 0.4, 0.18, 0.04, i % 2 ? 0.78 : 0.64, i % 2 ? 0.4 : 0.34, 1.0, 0.85, { rot: a, rspd: 3.0, fo: 0.45, shrink: 0.45 }); }
  for (let i = 0; i < 20; i++) { const a = i * 0.314 + 0.4, rr = R * (0.3 + 0.5 * dfxRnd(i + 3)); b13Card(L.sm, p.x + Math.cos(a) * rr, gy + 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.6, 0.25, Math.sin(a) * 0.6, T0 + 0.1 + i * 0.02, 1.6 + dfxRnd(i + 5) * 0.8, 0.8, 1.8, 0.12, 0.12, 0.16, 0.36, { rot: a, rspd: 0.6, fo: 0.55, shrink: 0.35 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.55), die = Math.max(0, Math.min(1, (ttl - age) / 0.6)); const s = dfxU.value;
    for (let i = 0; i < thorns.length; i++) { const t = thorns[i], k = Math.min(1, Math.max(0, (age - (t.d || 0)) / 0.34)), e = 1 - Math.pow(1 - k, 3), m = t.m; if (!m) continue; const sc = Math.max(0.001, e * die); if (t.spr) { m.scale.setScalar((0.5 + 0.15 * Math.sin(s * 3 + i)) * sc); m.material.opacity = 0.36 * sc; } else { m.visible = sc > 0.01; m.scale.set((t.s0 || 0.16) * sc, (t.sy || t.len || 0.8) * sc, (t.s0 || 0.16) * sc); } }
    if (fx._ne <= 0 || true) { fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.14; if (die > 0.1) { const a = dfxRnd(age * 13) * 6.283, rr = R * (0.2 + 0.6 * dfxRnd(age * 17)); b13E(age % 1 < 0.5 ? L.mg : (age % 1 < 0.75 ? L.st : L.arc), p.x + Math.cos(a) * rr, gy + 0.2 + dfxRnd(age * 19) * 0.9, p.z + Math.sin(a) * rr, 0, 0.45, 0, 0.8, 0.3, 0.6, 0.68, 0.34, 1.0, 0.7 * die, { rot: a, rspd: 1.6, fo: 0.45, shrink: 0.4 }); } } } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Arc Rose: silver-violet mechanical rose on a dark stem with glowing violet-magenta core, small base anchor and soft mote; no big halo disc.
function b14VyArcRose(p, seconds) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), ttl = Math.max(1.2, seconds || 30), T0 = dfxU.value, fx = dfxNew(ttl, p.x, gy + 0.5, p.z), root = b14Grp(fx, p.x, gy, p.z); root.userData.kad = 1; fx.centerObj = root;
  const G = { sph: b14Sph(), cyl: b14Cyl(), cone: b14Cone(), cone2: b14Geo("vyRosePetal", function () { return new THREE.ConeGeometry(0.5, 1, 6, 1, false); }), box: b14Box() };
  const darkM = b14Mat(fx, 0x1a1d25, false, 0.98), metalM = b14Mat(fx, 0x3e4354, false, 0.98), silverM = b14Mat(fx, 0x9ea5b8, false, 0.96), paleM = b14Mat(fx, 0x72688e, false, 0.96), vioM = b14Mat(fx, 0x8a40e8, true, 0.9), magM = b14Mat(fx, 0xe048b8, true, 0.88), whM = b14Mat(fx, 0xdcd2ee, true, 1);
  // floor anchor and stem
  b14Mesh(fx, root, G.cyl, darkM, 0.52, 0.07, 0.52, 0, 0.035, 0);
  b14Mesh(fx, root, G.cyl, metalM, 0.16, 0.1, 0.16, 0, 0.1, 0);
  b14Mesh(fx, root, G.cyl, darkM, 0.07, 0.55, 0.07, 0, 0.38, 0);
  b14Mesh(fx, root, G.cyl, vioM, 0.032, 0.46, 0.032, 0.035, 0.4, 0.03);
  // bloom head
  const head = b14Grp(fx, 0, 0.72, 0); root.add(head);
  const core = b14Mesh(fx, head, G.sph, magM, 0.14, 0.17, 0.14, 0, 0.04, 0);
  b14Mesh(fx, core, G.sph, whM, 0.5, 0.5, 0.5, 0, 0, 0);
  const petals = [];
  for (let ring = 0; ring < 2; ring++) { const n = ring ? 6 : 7, rr = ring ? 0.13 : 0.08, tilt = ring ? 0.72 : 0.34, sz = ring ? 0.42 : 0.32;
    for (let i = 0; i < n; i++) { const a = i * 6.283 / n + ring * 0.45, pg = new THREE.Group(); pg.position.set(Math.cos(a) * rr, ring ? 0.02 : 0.06, Math.sin(a) * rr); pg.rotation.y = -a + Math.PI / 2; pg.rotation.x = -tilt; head.add(pg);
      const petal = b14Mesh(fx, pg, G.cone2, ring ? (i % 2 ? silverM : paleM) : (i % 3 === 0 ? silverM : metalM), sz * 1.15, sz * 1.55, 0.075, 0, sz * 0.5, 0);
      const rim = b14Mesh(fx, pg, G.cone2, i % 2 ? magM : vioM, sz * 0.36, sz * 1.18, 0.03, 0, sz * 0.52, 0.045); petals.push({ petal, rim, pg, a, ring }); } }
  const gl = b14Spr(fx, head, "magic5", 0xbc64ee, 0.5, 0.95, 0, 0.1, 0), st = b14Spr(fx, head, "star3", 0xe4d8f4, 0.62, 0.56, 0, 0.1, 0);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 30], ["st", "star3", "add", 22], ["sp", "spark4", "add", 28], ["vp", "vapor2", "add", 20]]) L[k] = dfxLayer(fx, t, b, "bill", m, true);
  fx._ne = 0; fx._ny = 0;
  fx.tick = function (dt, age) { const s = dfxU.value, grow = Math.min(1, age / 0.36), e = 1 - Math.pow(1 - grow, 3), die = Math.max(0, Math.min(1, (ttl - age) / 0.5)); root.scale.setScalar(Math.max(0.03, e * die) * 1.3); root.visible = e * die > 0.01;
    head.rotation.y += dt * 0.55; head.position.y = 0.72 + Math.sin(s * 2.1) * 0.03; const pw = 0.86 + 0.14 * Math.sin(s * 3.2); gl.scale.setScalar(0.95 * pw); gl.material.opacity = 0.46 * die; st.scale.setScalar(0.56 * pw); st.material.opacity = 0.58 * die;
    for (let i = 0; i < petals.length; i++) { const pr = petals[i], br = pr.ring ? 0.72 : 0.34, op = 0.1 * Math.sin(s * 2.7 + pr.a * 2); pr.pg.rotation.x = -br - op; }
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.1) { fx._ne = 0.12; const hx = p.x, hy = gy + 0.86, hz = p.z; for (let i = 0; i < 2; i++) { const a = dfxRnd(s * 9 + i * 3.1) * 6.3, rr = 0.26 + dfxRnd(s * 11 + i) * 0.28; b13E(i ? L.vp : L.mg, hx + Math.cos(a) * rr, hy + (dfxRnd(s * 13 + i) - 0.5) * 0.4, hz + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.45, Math.sin(a) * 0.15, 0.7, 0.24, 0.48, i ? 0.72 : 0.72, i ? 0.3 : 0.36, i ? 0.98 : 1.0, 0.68 * die, { rot: a, rspd: 1.6, fo: 0.5, shrink: 0.4 }); }
      if (s % 1 < 0.4) b13E(L.st, hx, hy, hz, 0, 0.1, 0, 0.34, 0.36, 0.9, 1.0, 0.86, 1.0, 0.5 * die, { rot: s * 2, rspd: 1.2, fo: 0.4, shrink: 0.45 }); }
  };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Arc Rose detonation: white-hot core bursts into violet petals, silver shards, pink-cyan prismatic glints and lavender smoke; no flat ring.
function b14VyArcRoseFlash(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), cy = Math.max(gy + 0.9, (p.y || gy) + 1.0), T0 = dfxU.value, fx = dfxNew(1.15, p.x, cy, p.z), G = { sph: b14Sph(), cone: b14Cone() };
  const root = b14Grp(fx, p.x, cy, p.z); fx.centerObj = root;
  const core = b14Spr(fx, root, "star3", 0xffffff, 1, 0.6, 0, 0, 0), gl = b14Spr(fx, root, "magic5", 0xc46cff, 0.9, 1.5, 0, 0, 0), fl = b14Spr(fx, root, "flare1", 0xf0d8ff, 0.9, 1.1, 0, 0, 0);
  const cm = b14Mat(fx, 0xffffff, true, 1), c = b14Mesh(fx, root, G.sph, cm, 0.16, 0.16, 0.16, 0, 0, 0);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 60], ["st", "star3", "add", 40], ["sp", "spark4", "add", 50], ["smk", "vapor3", "norm", 30], ["pet", "magic2", "add", 26]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 28; i++) { const a = i * 0.2244 + 0.15, v = 3.2 + dfxRnd(i + 2) * 3.4, c2 = i % 4 === 0 ? [1.0, 0.44, 0.86] : (i % 4 === 1 ? [0.62, 0.9, 1.0] : (i % 4 === 2 ? [0.74, 0.4, 1.0] : [0.9, 0.84, 1.0])); b13Card(i % 3 === 0 ? L.st : L.mg, p.x, cy, p.z, Math.cos(a) * v, 0.8 + dfxRnd(i + 4) * 1.8, Math.sin(a) * v, T0 + 0.01 + i * 0.003, 0.42, 0.28, 0.04, c2[0], c2[1], c2[2], 0.9, { rot: a, rspd: 1.0, fo: 0.35, shrink: 0.55, ax: 0.4, ay: 2.2 }); }
  b14Spray(L.sp, p.x, cy, p.z, T0 + 0.01, 22, 8.0, [1.0, 0.46, 0.86], [0.66, 0.9, 1.0], 0.24, 0.045, 0.6, 2.2);
  for (let i = 0; i < 18; i++) { const a = dfxRnd(i * 3.1 + 4) * 6.283, rr = 0.35 + dfxRnd(i + 3) * 1.0; b13Card(i % 2 ? L.pet : L.smk, p.x + Math.cos(a) * rr, cy + (dfxRnd(i * 2.3 + 5) - 0.5) * 0.6, p.z + Math.sin(a) * rr, Math.cos(a) * 0.9, 0.35 + dfxRnd(i + 6) * 0.5, Math.sin(a) * 0.9, T0 + 0.02 + i * 0.005, 0.48, 0.42, 0.95, i % 2 ? 0.8 : 0.36, i % 2 ? 0.38 : 0.28, i % 2 ? 0.86 : 0.5, 0.55, { rot: a, rspd: 2.4, fo: 0.5, shrink: 0.4 }); }
  // 3D silver-violet petals flying out
  const pm1 = b14Mat(fx, 0xc8cade, false, 0.95), pm2 = b14Mat(fx, 0x9a54e8, true, 0.85), pm3 = b14Mat(fx, 0xff5cd0, true, 0.85); const petals = [];
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, m = b14Mesh(fx, null, G.cone, i % 3 === 0 ? pm3 : (i % 3 === 1 ? pm2 : pm1), 0.16, 0.34, 0.05, p.x, cy, p.z); petals.push({ m, a }); }
  b13Card(L.mg, p.x, cy, p.z, 0, 0, 0, T0, 0.28, 0.68, 1.7, 0.74, 0.4, 0.96, 0.72, { rot: 0, rspd: 0.6, fo: 0.3, shrink: 0.4 });
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.24), die = Math.max(0, 1 - age / 1.15); core.scale.setScalar(0.5 + k * 3.0); core.material.opacity = Math.max(0, 1 - age / 0.5); gl.scale.setScalar(1.2 + k * 3.6); gl.material.opacity = 0.78 * Math.max(0, 1 - age / 0.9); fl.scale.setScalar(0.9 + k * 2.5); fl.material.opacity = 0.9 * Math.max(0, 1 - age / 0.55); c.scale.setScalar(0.16 + k * 0.9); cm.opacity = Math.max(0, 1 - age / 0.35);
    for (let i = 0; i < petals.length; i++) { const pt = petals[i], kk = Math.min(1, age / 0.6), rr = 0.2 + kk * (1.8 + i * 0.14); pt.m.position.set(p.x + Math.cos(pt.a) * rr, cy + Math.sin(kk * 3.14) * 0.5 + kk * 0.3, p.z + Math.sin(pt.a) * rr); pt.m.rotation.set(Math.sin(pt.a) * kk * 2.2, pt.a, -Math.cos(pt.a) * kk * 2.4); pt.m.scale.set(0.16 * (1 - kk * 0.4), 0.34 * (1 - kk * 0.5), 0.05); const mo = Math.max(0, 1 - kk); pt.m.material.opacity = 0.85 * mo; }
    root.visible = die > 0.01; };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Steel Garden: gunmetal spike field with twisted metal vines racing out and tall jagged silver thorns erupting along them, violet-magenta seams; dark ground sheen, no hex grid.
function b14VySteelGarden(p, r, seconds) { try {
  p = dfxPP(p); const R = Math.max(5, r || 12), ttl = Math.max(1.8, seconds || 8), T0 = dfxU.value, gy = b13Ground(p.x, p.z, p.y), fx = dfxNew(ttl, p.x, gy + 1.4, p.z), root = b14Grp(fx, p.x, gy, p.z); root.userData.kad = 1; fx.centerObj = root;
  const G = { cone: b14Cone(), cyl: b14Cyl(), sph: b14Sph(), cone2: b14Geo("vySpike", function () { return new THREE.ConeGeometry(0.5, 1, 5); }), box: b14Box() };
  const metalM = b14Mat(fx, 0x252932, false, 0.98), darkM = b14Mat(fx, 0x12141a, false, 0.98), silM = b14Mat(fx, 0x5c6270, false, 0.95), hiM = b14Mat(fx, 0x7e8494, false, 0.92), seamM = b14Mat(fx, 0x8e3ede, true, 0.85), magM = b14Mat(fx, 0xd848bc, true, 0.8), whM = b14Mat(fx, 0xb4aad2, true, 0.88);
  // dark metallic ground sheen / cracks (no hex grid, no bright ring)
  const gd = dfxLayer(fx, "smoke", "norm", "ground", 70, false), gc = dfxLayer(fx, "vapor3", "norm", "ground", 50, false), gv = dfxLayer(fx, "magic5", "add", "ground", 26, false);
  for (let i = 0; i < 64; i++) { const a = i * 2.3999 + 0.25, rr = R * 0.92 * Math.sqrt((i + 0.5) / 64), x = Math.cos(a) * rr, z = Math.sin(a) * rr, sz = R * (0.24 + 0.2 * dfxRnd(i * 1.7 + 2));
    dfxGroundAdd(i % 2 ? gd : gc, p.x + x, gy + 0.045 + (i % 3) * 0.004, p.z + z, T0 + 0.02 + i * 0.01, ttl * 0.95, sz, sz * 1.5, 0.08, 0.09, 0.13, 0.66, { rot: dfxRnd(i * 5.1) * 6.3 }); }
  // radial metal vines (curved chains) racing out + tall spikes along them
  const vines = [], spikes = [];
  for (let i = 0; i < 10; i++) {
    const a0 = i * 0.6283 + 0.18, jit = (dfxRnd(i * 2.3 + 1) - 0.5) * 0.3; const pts = [];
    for (let j = 0; j <= 14; j++) { const u = j / 14, rr = u * R * (0.86 + 0.12 * dfxRnd(i + 2)), a = a0 + jit + Math.sin(u * 4.4 + i * 1.7) * 0.18; pts.push([Math.cos(a) * rr, 0.1 + Math.abs(Math.sin(u * 9 + i)) * 0.42 + u * 0.15, Math.sin(a) * rr]); }
    for (let j = 0; j < 14; j++) { const a = pts[j], b = pts[j + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, mz = (a[2] + b[2]) / 2, ddx = b[0] - a[0], ddy = b[1] - a[1], ddz = b[2] - a[2], len = Math.hypot(ddx, ddy, ddz), yw = Math.atan2(ddx, ddz), pitch = Math.atan2(ddy, Math.hypot(ddx, ddz)), s = 1 - (j / 14) * 0.55;
      const m = b14Mesh(fx, root, G.cyl, i % 2 ? metalM : darkM, 0.17 * s, len * 1.2, 0.17 * s, mx, my, mz, Math.PI / 2 - pitch, yw, 0); vines.push({ m, d: i * 0.06 + j * 0.055, s0: 0.17 * s, sy: len * 1.2 });
      const sm = b14Mesh(fx, root, G.cyl, j % 3 === 0 ? magM : seamM, 0.05 * s, len * 0.95, 0.05 * s, mx, my + 0.15 * s, mz, Math.PI / 2 - pitch, yw, 0); vines.push({ m: sm, d: i * 0.06 + j * 0.055 + 0.015, s0: 0.05 * s, sy: len * 0.95 });
    }
    // spikes along the vine: large jagged thorns emerging after the vine reaches each point
    for (let j = 0; j < 6; j++) { const idx = Math.min(14, Math.round(1.5 + j * 2.3)), pt = pts[idx], h = (1.3 + dfxRnd(i * 3.1 + j * 2.3 + 4) * 1.5) * (0.7 + 0.5 * (idx / 14)), w = 0.34 + dfxRnd(i + j + 3) * 0.24;
      const g = new THREE.Group(); g.position.set(pt[0], 0, pt[2]); g.rotation.set((dfxRnd(i * 2.7 + j + 6) - 0.5) * 0.6, a0 + j * 0.7, (dfxRnd(i + j * 3.1 + 7) - 0.5) * 0.6); root.add(g);
      const sp = b14Mesh(fx, g, G.cone2, j % 3 === 0 ? hiM : (j % 3 === 1 ? silM : metalM), w, h, w * 0.72, 0, h * 0.42, 0); spikes.push({ g, m: sp, d: i * 0.06 + (idx / 14) * 6.6 + 0.15, h, w });
      const sm = b14Mesh(fx, g, G.cone, j % 3 === 0 ? magM : seamM, w * 0.18, h * 0.8, w * 0.12, 0, h * 0.47, w * 0.27); spikes.push({ g, m: sm, d: i * 0.06 + (idx / 14) * 6.6 + 0.18, h: h * 0.8, w: w * 0.18, glow: 1 });
      const tip = b14Spr(fx, g, "magic5", j % 2 ? 0xd854c0 : 0x8c48dc, 0.36, 0.6 + w * 0.7, 0, h * 0.94, 0); spikes.push({ g, m: tip, d: i * 0.06 + (idx / 14) * 6.6 + 0.2, spr: 1 });
    }
  }
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 100], ["st", "star3", "add", 40], ["sp", "spark4", "add", 80], ["arc", "arc1", "add", 50], ["sm", "smoke", "norm", 70], ["smk2", "vapor3", "norm", 50]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 66; i++) { const a = dfxRnd(i * 2.7 + 1) * 6.283, rr = R * 0.88 * Math.sqrt(dfxRnd(i * 1.9 + 4)), x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr, y = gy + 0.15 + dfxRnd(i + 3) * 0.9; b13Card(i % 4 === 0 ? L.st : L.mg, x, y, z, Math.cos(a) * 0.3, 0.5 + dfxRnd(i + 5) * 0.8, Math.sin(a) * 0.3, T0 + 0.1 + (rr / R) * 1.1 + dfxRnd(i + 6) * 0.3, 1.5 + dfxRnd(i + 7) * 0.9, 0.2, 0.55, i % 3 === 0 ? 1.0 : 0.64, i % 3 === 0 ? 0.4 : 0.32, i % 3 === 0 ? 0.88 : 1.0, 0.72, { rot: a, rspd: 1.3, fo: 0.45, shrink: 0.4 }); }
  for (let i = 0; i < 50; i++) { const a = dfxRnd(i * 4.1 + 2) * 6.283, rr = R * (0.15 + 0.72 * dfxRnd(i + 4)), x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr; b13Card(i % 2 ? L.sp : L.arc, x, gy + 0.2 + dfxRnd(i + 6) * 0.8, z, Math.cos(a) * 0.8, 0.9 + dfxRnd(i + 8) * 1.2, Math.sin(a) * 0.8, T0 + 0.1 + (rr / R) * 1.0 + dfxRnd(i + 5) * 0.4, 0.75 + dfxRnd(i + 3) * 0.45, 0.18, 0.04, i % 2 ? 0.8 : 0.62, i % 2 ? 0.4 : 0.34, 1.0, 0.86, { rot: a, rspd: 3.0, fo: 0.45, shrink: 0.45 }); }
  for (let i = 0; i < 36; i++) { const a = dfxRnd(i * 3.7 + 3) * 6.283, rr = R * (0.2 + 0.7 * dfxRnd(i + 5)); b13Card(i % 2 ? L.sm : L.smk2, p.x + Math.cos(a) * rr, gy + 0.3, p.z + Math.sin(a) * rr, Math.cos(a) * 0.8, 0.3, Math.sin(a) * 0.8, T0 + 0.12 + i * 0.025, 1.7 + dfxRnd(i + 7) * 0.9, 0.85, 2.0, 0.1, 0.11, 0.15, 0.38, { rot: a, rspd: 0.6, fo: 0.55, shrink: 0.35 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (ttl - age) / 0.7)), s = dfxU.value;
    for (let i = 0; i < vines.length; i++) { const v = vines[i], k = Math.min(1, Math.max(0, (age - 0.04 - v.d) / 0.26)), e = 1 - Math.pow(1 - k, 3), sc = Math.max(0.001, e * die), m = v.m; m.visible = sc > 0.01; m.scale.set(v.s0 * sc, v.sy * sc, v.s0 * sc); }
    for (let i = 0; i < spikes.length; i++) { const sp = spikes[i], k = Math.min(1, Math.max(0, (age - sp.d) / 0.26)), e = 1 - Math.pow(1 - k, 3), sc = Math.max(0.001, e * die), m = sp.m; if (sp.spr) { m.scale.setScalar((0.6 + 0.2 * Math.sin(s * 3.2 + i)) * sc); m.material.opacity = 0.35 * sc; } else { m.visible = sc > 0.01; const w = sp.h > 1 ? sp.w : 0; if (sp.h > 1 && sp.glow == null && m.parent) { m.scale.set(sp.w * sc, sp.h * sc, sp.w * 0.72 * sc); } else { m.scale.set(sp.w * sc, sp.h * sc, (sp.w * 0.72) * sc); } } }
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.1) { fx._ne = 0.12; const a = dfxRnd(age * 13) * 6.283, rr = R * (0.15 + 0.7 * dfxRnd(age * 17)); b13E(age % 1 < 0.5 ? L.mg : (age % 1 < 0.75 ? L.st : L.arc), p.x + Math.cos(a) * rr, gy + 0.25 + dfxRnd(age * 19) * 1.2, p.z + Math.sin(a) * rr, 0, 0.5, 0, 0.9, 0.32, 0.7, 0.66, 0.34, 1.0, 0.7 * die, { rot: a, rspd: 1.6, fo: 0.45, shrink: 0.4 }); } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
