// ---------- ASTRA (shared dfx runtime, real CC0 textures) ----------
var b5AsH = [];
function b5AsAdd(h) { if (h) b5AsH.push(h); return h; }
function asxEnd(h) { dfxEnd(h); }
function asxReset() { while (b5AsH.length) { try { dfxEnd(b5AsH.pop()); } catch (e) {} } }

function asxStar(p) { try {
  p = dfxPP(p); const T0 = dfxU.value, fx = dfxNew(1e9, p.x, p.y, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, p.y, p.z);
  const core = b5Mesh(root, G.oct === undefined ? (G.oct = new THREE.OctahedronGeometry(1)) : G.oct, dfxMeshMat(null, "add", 0xc8b0ff, 0.95, false), 0.22, 0.32, 0.22, 0, 0, 0);
  b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0x8a5ff0, 0.35, false), 0.42, 0.42, 0.42, 0, 0, 0);
  const band = b5Mesh(root, new THREE.TorusGeometry(1, 0.05, 8, 40), dfxMeshMat(null, "add", 0xffd24a, 0.7, false), 0.62, 0.62, 0.62, 0, 0, 0, Math.PI / 2.4, 0, 0);
  root.children[root.children.length - 2].userData = {};
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const gl = dfxLayer(fx, "magic5", "add", "bill", 10, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), gr = dfxLayer(fx, "magic5", "add", "ground", 4, false);
  for (let i = 0; i < 3; i++) dfxCard(st, p.x + (i - 1) * 0.3, p.y + 0.15 + i * 0.1, p.z + (i % 2 ? 0.2 : -0.2), 0, 0.06, 0, T0 + i * 0.05, 1.4, 0.35, 0.55, 1.0, 0.88, 0.5, 0.8, i, 0.6, 0, 0.15, 0.7, 0.2, 1, 1);
  dfxCard(gl, p.x, p.y, p.z, 0, 0, 0, T0, 1.2, 0.9, 1.5, 0.5, 0.32, 0.9, 0.28, 0, 0.3, 0, 0.15, 0.7, 0.2, 1, 1);
  dfxGroundAdd(gr, p.x, p.y + 0.05, p.z, T0, 1.4, 0.5, 1.4, 0.45, 0.28, 0.8, 0.35, 0.12, 0.5, 0, 0);
  fx.tick = function (dt, age) { core.rotation.y += dt * 1.6; core.rotation.x += dt * 0.5; core.position.y = Math.sin(age * 1.8) * 0.08; band.rotation.z += dt * 2.2; };
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Gravity Well: purple star pulling inward, rotating rings + converging spiral cards.
function asxGravityWell(p, r, opts) { try {
  p = dfxPP(p); const R = r || 3.5, O = opts || {}, delay = O.delay != null ? O.delay : 0.75, L1 = O.life != null ? O.life : 2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = delay + L1 + 0.5, G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  const star = b5Mesh(root, G.oct, dfxMeshMat(null, "add", 0xe8dcff, 0.95, false), 0.28, 0.42, 0.28, 0, 0.9, 0);
  const glow = dfxSprite("star3", 0xffd24a, 0.95, 1.7); glow.position.set(0, 0.95, 0); root.add(glow);
  const r1 = b5Mesh(root, new THREE.TorusGeometry(1, 0.035, 8, 48), dfxMeshMat(null, "add", 0xb088f8, 0.75, false), R * 0.62, R * 0.62, R * 0.62, 0, 0.35, 0, Math.PI / 2 + 0.25, 0, 0);
  const r2 = b5Mesh(root, new THREE.TorusGeometry(1, 0.028, 8, 48), dfxMeshMat(null, "add", 0xffd870, 0.65, false), R * 0.34, R * 0.34, R * 0.34, 0, 0.75, 0, Math.PI / 2 - 0.3, 0, 0);
  scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + 0.8, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { r1.geometry.dispose(); r2.geometry.dispose(); } catch (e) {} }];
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 20, false), gl = dfxLayer(fx, "magic5", "add", "ground", 18, false), sw = dfxLayer(fx, "magic5", "add", "ground", 20, false), gw = dfxLayer(fx, "magic5", "add", "bill", 24, false), st = dfxLayer(fx, "star3", "add", "bill", 14, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0 + 0.15, delay + L1, R * 0.6, R * 1.0, 0.14, 0.07, 0.3, 0.78, 0.14, 0.35, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0 + 0.15, delay + L1, R * 0.4, R * 0.92, 0.44, 0.2, 0.82, 0.55, 0.12, 0.4, 0, 0);
  for (let i = 0; i < 16; i++) { const a = i * 2.3999, rr = R * (0.35 + 0.55 * dfxRnd(i + 3)), b = T0 + delay + 0.05 + i * 0.02; dfxCard(sw, p.x + Math.cos(a) * rr, gy + 0.07, p.z + Math.sin(a) * rr, -Math.cos(a) * rr / (L1 * 0.8), 0, -Math.sin(a) * rr / (L1 * 0.8), b, L1 * 0.8, 0.5, 0.22, 0.64, 0.34, 0.95, 0.6, a, 2.2, 0, 0.1, 0.7, 0.4, 1, 1); }
  for (let i = 0; i < 18; i++) { const a = i * 2.4, rr = R * (0.55 + 0.35 * dfxRnd(i + 5)), h = 0.25 + dfxRnd(i + 7) * 1.5; dfxCard(gw, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.cos(a) * rr * 0.45, 0.15, -Math.sin(a) * rr * 0.45, T0 + delay + i * 0.02, L1 * 0.75, 0.45, 0.85, 0.5, 0.3, 0.86, 0.36, a, 1.8, 0, 0.14, 0.55, 0.35, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = i * 0.785; dfxCard(st, p.x + Math.cos(a) * R * 0.42, gy + 0.9 + dfxRnd(i + 3) * 0.5, p.z + Math.sin(a) * R * 0.42, 0, 0.15, 0, T0 + delay + 0.05 + i * 0.04, L1 * 0.8, 0.3, 0.6, 0.85, 0.9, 1.0, 0.65, a, 0.8, 0, 0.15, 0.7, 0.25, 1, 1); }
  fx.tick = function (dt, age) { const grow = Math.min(1, Math.max(0, age / Math.max(0.1, delay))), act = age < delay ? 0.35 + 0.65 * grow : 1, die = age > delay + L1 ? Math.max(0, 1 - (age - delay - L1) / 0.45) : 1;
    const s = Math.max(0.02, (0.35 + 0.65 * act) * die); root.scale.setScalar(s); root.rotation.y -= dt * 2.2; r1.rotation.z -= dt * 2.8; r2.rotation.z += dt * 3.4; star.rotation.y += dt * 1.9;
    glow.material.opacity = 0.95 * act * die; glow.scale.setScalar(1.7 * (0.8 + 0.18 * Math.sin(age * 9))); };
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Nova Pulse: purple charge swirl then expanding shock ring + tall violet-pink pulse column/star flare.
function asxNovaPulse(p, r, opts) { try { p = dfxPP(p); const R = r || 4.5, O = opts || {}, delay = O.delay != null ? O.delay : 1.25, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = delay + 2.3, fx = dfxNew(TTL, p.x, gy + 1.25, p.z);
  const ringG = new THREE.PlaneGeometry(R * 2.4, R * 2.4, 1, 1);
  const ringM = b8Shader(B8_AS_VS, B8_NOISE + "uniform float uT;uniform float uP;uniform float uFade;varying vec2 vUv;varying vec3 vP;void main(){vec2 c=vUv*2.0-1.0;float r=length(c);float ang=atan(c.y,c.x);float rr=mix(0.04,0.95,uP);float w=0.020+0.016*uP;float jag=0.0025*sin(ang*13.0+uT*10.0)+0.0015*sin(ang*27.0-uT*7.0);float d=abs(r-rr+jag);float ring=smoothstep(w*1.5,0.0,d);float halo=smoothstep(w*6.5,0.0,d)*0.34;float flash=(1.0-smoothstep(0.0,0.55,r))*smoothstep(0.45,0.0,uP)*0.85;float a=clamp((ring+halo+flash)*(1.0-smoothstep(0.95,1.0,r))*uFade,0.0,0.97);if(a<0.01)discard;vec3 col=mix(vec3(0.44,0.20,1.0),vec3(0.95,0.90,1.0),clamp(ring*0.9+flash,0.0,1.0));col=mix(col,vec3(0.82,0.60,1.0),halo*0.5);gl_FragColor=vec4(col,a);}",
    { uT: dfxU, uP: { value: 0 }, uFade: { value: 0 } }, { side: THREE.DoubleSide, depthWrite: false, add: true });
  const ring = new THREE.Mesh(ringG, ringM); ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, gy + 0.05, p.z); ring.renderOrder = 2; ring.raycast = function () {}; ring.visible = false; scene.add(ring); fx.objs.push(ring); b8Dispose(fx, [ringG, ringM]);
  const coreL = dfxLayer(fx, "magic5", "add", "bill", 10, false), fl = dfxLayer(fx, "flare1", "add", "bill", 6, false), sp = dfxLayer(fx, "spark4", "add", "bill", 18, false), gw = dfxLayer(fx, "magic5", "add", "bill", 12, false), gd = dfxLayer(fx, "magic5", "add", "ground", 8, false), bm = dfxBeamLayer(fx, "trace1", "add", 8, false);
  const cV = b11C(0x7a3cff), cL = b11C(0xc29cff), cW = b11C(0xfff4ff);
  // windup: star glow pulses and motes rise into the star for the delay
  dfxCard(fl, p.x, gy + 0.34, p.z, 0, 0, 0, T0 + 0.06, delay * 0.94, 0.45, 1.15, cL[0], cL[1], cL[2], 0.75, 0, 0.4, 0, 0.12, 0.03, 0.2, 1, 1, 0, 0);
  dfxCard(coreL, p.x, gy + 0.22, p.z, 0, 0, 0, T0 + 0.04, delay * 0.96, 0.55, 1.25, cL[0], cL[1], cL[2], 0.8, 0, 0, 0, 0.08, 0.04, 0.2, 1, 1, 0, 0);
  dfxCard(coreL, p.x, gy + 0.5, p.z, 0, 0, 0, T0 + delay * 0.3, delay * 0.7, 0.35, 0.9, cW[0], cW[1], cW[2], 0.85, 0, 0, 0, 0.25, 0.04, 0.2, 1, 1, 0, 0);
  dfxBeamAdd(bm, p.x, gy + 0.05, p.z, p.x, gy + 2.6, p.z, T0 + 0.05, Math.max(0.2, delay - 0.06), 0.22, 0.55, cL[0], cL[1], cL[2], 2.2, 0.02, 26, 0.12, 0.05);
  for (let i = 0; i < 12; i++) { const a = dfxRnd(i * 2.7 + 1) * 6.3, rr = 1.1 + dfxRnd(i + 3) * 1.5; dfxCard(sp, p.x + Math.cos(a) * rr, gy + 0.12, p.z + Math.sin(a) * rr, -Math.cos(a) * (0.9 + dfxRnd(i + 5) * 0.8), 0.9 + dfxRnd(i + 7) * 1.0, -Math.sin(a) * (0.9 + dfxRnd(i + 5) * 0.8), T0 + i * 0.02, Math.max(0.3, delay * 0.85), 0.13, 0.04, cL[0], cL[1], cL[2], 0.9, a, 2.6, 0, 0.15, 0.3, 0.4, 1, 1, 0, 0); }
  // detonation: white-violet flash, expanding burst, radial shock rays, ground wash
  const td = T0 + delay;
  dfxCard(fl, p.x, gy + 0.55, p.z, 0, 0, 0, td, 0.8, 1.2, 5.0, cW[0], cW[1], cW[2], 1.0, 0, 1.0, 0, 0.03, 0.55, 0.3, 1, 1, 0, 0);
  dfxCard(coreL, p.x, gy + 0.35, p.z, 0, 0, 0, td, 0.95, 1.0, 5.8, cV[0], cV[1], cV[2], 0.9, 0, 1.1, 0, 0.03, 0.6, 0.3, 1, 1, 0, 0);
  dfxCard(coreL, p.x, gy + 0.4, p.z, 0, 0, 0, td + 0.04, 1.15, 1.4, 3.4, cL[0], cL[1], cL[2], 0.55, 0, 0.6, 0, 0.06, 0.72, 0.3, 1, 1, 0, 0);
  for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.2; dfxBeamAdd(bm, p.x + Math.cos(a) * 0.25, gy + 0.08, p.z + Math.sin(a) * 0.25, p.x + Math.cos(a) * R * 0.92, gy + 0.08, p.z + Math.sin(a) * R * 0.92, td, 0.58, 0.34, 0.9, cW[0], cW[1], cW[2], 2.0, 0.03, 24, 0.03, 0.5); }
  for (let i = 0; i < 10; i++) { const a = i * 0.6283 + 0.15, v = R * (0.9 + 0.3 * dfxRnd(i + 3)); dfxCard(gw, p.x + Math.cos(a) * 0.4, gy + 0.25 + dfxRnd(i + 5) * 0.3, p.z + Math.sin(a) * 0.4, Math.cos(a) * v * 2.6, 0.25, Math.sin(a) * v * 2.6, td, 0.85, 0.55, 1.35, i % 2 ? cL[0] : cV[0], i % 2 ? cL[1] : cV[1], i % 2 ? cL[2] : cV[2], 0.72, a, 1.6, 0, 0.03, 0.72, 0.4, 1, 1, 0, 0); }
  for (let i = 0; i < 14; i++) { const a = dfxRnd(i * 2.9 + 5) * 6.3, rr = R * (0.15 + 0.65 * dfxRnd(i + 7)); dfxCard(sp, p.x + Math.cos(a) * rr, gy + 0.18, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 1.3 + dfxRnd(i + 9) * 1.8, Math.sin(a) * 0.25, td + 0.06 + i * 0.02, 1.05, 0.16, 0.05, i % 2 ? cL[0] : cW[0], i % 2 ? cL[1] : cW[1], i % 2 ? cL[2] : cW[2], 0.9, a, 2.6, 2, 0.08, 0.6, 0.45, 1, 1, 0, 0); }
  dfxGroundAdd(gd, p.x, gy + 0.06, p.z, td, 1.15, R * 0.5, R * 1.35, cL[0], cL[1], cL[2], 0.45, 0.03, 0.8, 0, 0);
  dfxGroundAdd(gd, p.x, gy + 0.065, p.z, td, 0.9, R * 0.2, R * 0.9, cW[0], cW[1], cW[2], 0.4, 0.03, 0.7, 0, 0);
  fx.tick = function (dt, age) { const since = age - delay; if (since < 0) { ring.visible = false; return; } const e = Math.min(1, since / 0.8); ringM.uniforms.uP.value = 0.05 + 0.9 * (1 - Math.pow(1 - e, 2.2)); const fd = Math.min(1, since / 0.035) * (1 - Math.max(0, (e - 0.62) / 0.38)); ringM.uniforms.uFade.value = Math.max(0, fd); ring.visible = fd > 0.008; ring.scale.setScalar(1 + 0.03 * e); };
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Nebula: dense purple smoke star (shared dense smoke + star sparkles + warm core at the base).
function asxNebulaSmoke(p, dur, r, opts) { try { p = dfxPP(p); const R = r || 4.15, TTL = Math.max(1.5, dur || 14), gy = dfxGY(p.x, p.z, p.y), cy = gy + R * 0.42, T0 = dfxU.value;
  const fx = dfxNew(TTL, p.x, cy, p.z);
  const coreG = b8G("nebCore", function () { return new THREE.SphereGeometry(1, 26, 18); });
  const AS_NVS = "varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*mv;}";
  const coreM = b8Shader(AS_NVS, B8_NOISE + "uniform float uT;uniform float uFade;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;float hs(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5453);}void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.9);vec3 dir=normalize(vP);vec2 q=vP.xz*1.25+vec2(vP.y*0.75-uT*0.20,vP.y*1.0);float n1=b8n(q*1.5);float n2=b8n(q*3.1+vec2(2.7,5.1)+uT*0.11);float cloud=clamp(0.42+0.50*n1+0.26*n2,0.0,1.0);vec3 deep=vec3(0.045,0.018,0.12);vec3 mid=vec3(0.31,0.10,0.52);vec3 hi=vec3(0.80,0.44,0.99);vec3 col=mix(deep,mid,clamp(cloud*1.05+f*0.18,0.0,1.0));col=mix(col,hi,clamp(f*0.5+pow(n2,2.2)*0.42,0.0,1.0));float sw=sin(atan(dir.z,dir.x)*2.0+dir.y*7.0-uT*0.8+n1*3.0)*0.5+0.5;col=mix(col,vec3(0.86,0.55,1.0),step(0.62,cloud)*sw*0.28);vec2 sp=dir.xz*9.0+vec2(dir.y*5.0);vec2 ci=floor(sp),cf=fract(sp)-0.5;float sh=hs(ci);vec2 cc=fract(sp*2.0+sh*3.0)-0.5;float sh2=hs(floor(sp*2.0+sh*3.0)+3.7);float tw=pow(0.5+0.5*sin(uT*2.2+sh2*38.0),3.0);float star=smoothstep(0.26,0.02,length(cc))*step(0.62,sh2)*tw;col+=vec3(0.96,0.88,1.0)*star*1.5;float a=clamp((0.56+0.36*n1+0.12*n2)*(1.0-0.5*pow(f,1.5)),0.0,0.94)*uFade;gl_FragColor=vec4(col,a);}", { uT: dfxU, uFade: { value: 0 } }, { side: THREE.DoubleSide });
  const core = new THREE.Mesh(coreG, coreM); core.position.set(p.x, cy, p.z); core.scale.set(R * 0.95 * 0.02, R * 0.88 * 0.02, R * 0.95 * 0.02); core.renderOrder = 3; core.raycast = function () {}; scene.add(core); fx.objs.push(core);
  const wA = b8Spr("flare1", 0x9b5cff, 0.55, R * 0.95, R * 0.7), wB = b8Spr("flare1", 0xff7ad9, 0.36, R * 0.6, R * 0.45);
  wA.position.set(p.x - R * 0.1, gy + R * 0.35, p.z + R * 0.1); wB.position.set(p.x + R * 0.16, gy + R * 0.28, p.z + R * 0.16); wA.scale.set(R * 0.02, R * 0.02, 1); wB.scale.set(R * 0.02, R * 0.02, 1);
  scene.add(wA); scene.add(wB); fx.objs.push(wA); fx.objs.push(wB);
  const bgP = [], bgC = [], bgSeg = 32, bgR = R * 0.98, bgCr = [0.30, 0.10, 0.55];
  for (let i = 0; i < bgSeg; i++) { const a0 = i / bgSeg * 6.2831853, a1 = (i + 1) / bgSeg * 6.2831853; bgP.push(0, 0, 0, Math.cos(a1) * bgR, 0, Math.sin(a1) * bgR, Math.cos(a0) * bgR, 0, Math.sin(a0) * bgR); bgC.push(bgCr[0], bgCr[1], bgCr[2], 0.012, 0.006, 0.02, 0.012, 0.006, 0.02); }
  const bgG = new THREE.BufferGeometry(); bgG.setAttribute("position", new THREE.BufferAttribute(new Float32Array(bgP), 3)); bgG.setAttribute("color", new THREE.BufferAttribute(new Float32Array(bgC), 3));
  const bgM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide, fog: false, toneMapped: false });
  const bg = new THREE.Mesh(bgG, bgM); bg.position.set(p.x, gy + 0.06, p.z); bg.renderOrder = 1; bg.raycast = function () {}; scene.add(bg); fx.objs.push(bg);
  b8Dispose(fx, [coreG, coreM, wA.material, wB.material, bgG, bgM]);
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 18, false), v1 = dfxLayer(fx, "smoke", "norm", "bill", 12, false), v2 = dfxLayer(fx, "smoke", "norm", "bill", 12, false), gw = dfxLayer(fx, "flare1", "add", "bill", 10, false), st = dfxLayer(fx, "spark4", "add", "bill", 26, false);
  const cD = b11C(0x3a1466), cV = b11C(0x7a3cff), cL = b11C(0xcfa8ff), cW = b11C(0xfff0ff);
  for (let i = 0; i < 22; i++) { const y = 0.06 + 0.9 * (i + 0.5) / 22, a = i * 2.399963, rr = Math.sqrt(Math.max(0.01, 1 - y * y)), rad = R * (0.72 + 0.24 * dfxRnd(i * 1.7 + 4)); const dx = Math.cos(a) * rr, dz = Math.sin(a) * rr, yy = gy + y * R * 1.02 + 0.1; const L = i % 3 === 0 ? sm : (i % 3 === 1 ? v1 : v2), sh = 0.8 + 0.3 * dfxRnd(i * 3.3 + 2);
    dfxCard(L, p.x + dx * rad, Math.min(yy, gy + R * 0.86), p.z + dz * rad, dx * 0.05, 0.04 + 0.05 * dfxRnd(i + 5), dz * 0.05, T0 + i * 0.004, TTL * 0.96, R * 0.30, R * 0.46, (i % 2 ? cD[0] : cV[0]) * sh, (i % 2 ? cD[1] : cV[1]) * sh, (i % 2 ? cD[2] : cV[2]) * sh, 0.26, dfxRnd(i * 7) * 6.3, (dfxRnd(i * 11) - 0.5) * 0.05, 0, 0.01, 0.9, 0.2, 1, 1, 0, 0); }
  for (let i = 0; i < 0; i++) { const a = dfxRnd(i * 2.7 + 3) * 6.3, y = 0.12 + dfxRnd(i + 2) * 0.82, rr = R * (0.30 + 0.55 * dfxRnd(i * 1.9 + 1)) * Math.sin(Math.min(1, y * 1.15) * 1.57); dfxCard(gw, p.x + Math.cos(a) * rr, gy + y * R * 0.96, p.z + Math.sin(a) * rr, 0, 0.05, 0, T0 + 0.05 + i * 0.02, TTL * 0.9, R * 0.16, R * 0.34, i % 2 ? cL[0] : cV[0], i % 2 ? cL[1] : cV[1], i % 2 ? cL[2] : cV[2], 0.32, a, 0.3, 0, 0.06, 0.85, 0.25, 1, 1); }
  for (let i = 0; i < 0; i++) { const a = dfxRnd(i * 3.7 + 1) * 6.3, y = 0.16 + dfxRnd(i + 4) * 0.8, rr = R * (0.25 + 0.52 * dfxRnd(i + 6)) * Math.sin(Math.min(1, y * 1.12) * 1.57); const tw = 0.55 + 0.45 * Math.sin(i * 2.1); dfxCard(st, p.x + Math.cos(a) * rr, gy + y * R * 0.92, p.z + Math.sin(a) * rr, 0, 0.05 + 0.04 * dfxRnd(i + 8), 0, T0 + 0.1 + i * 0.28, 1.9, 0.13 + 0.07 * dfxRnd(i + 2), 0.11 + 0.05 * dfxRnd(i + 9), cW[0], cW[1], cW[2], 0.5 * tw + 0.18, a, 0.4, 0, 0.22, 0.7, 0.3, 1, 1); }
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.55), s = 0.18 + 0.82 * (1 - Math.pow(1 - grow, 3)), die = Math.max(0, Math.min(1, (TTL - age) / 0.7)), sc = Math.max(0.02, s * die);
    core.scale.set(R * 0.95 * sc, R * 0.88 * sc, R * 0.95 * sc); core.position.y = gy + R * 0.42 * sc; core.visible = age < TTL - 0.06;
    coreM.uniforms.uFade.value = Math.min(1, age / 0.3) * die;
    wA.visible = wB.visible = core.visible; wA.scale.set(R * 0.95 * sc, R * 0.7 * sc, 1); wB.scale.set(R * 0.6 * sc, R * 0.45 * sc, 1);
    wA.material.opacity = 0.55 * die; wB.material.opacity = 0.36 * die;
    bg.visible = core.visible; bg.scale.set(sc, 1, sc); bgM.opacity = 0.82 * die; };
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
function asxNebula(p, r, life, opts) { return asxNebulaSmoke(p, life, r, opts); }

// Cosmic Divide: long curved starry nebula wall that follows a gentle bow with an irregular wavy top, no straight trim.
function asxCosmicDivide(p, yaw, halfLen, life) { try {
  p = dfxPP(p); const HL = halfLen || 30, L = HL * 2, TTL = Math.max(3, life || 20), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, H = 6.1, Y = yaw || 0, SEG = 52;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = -Y;
  function bowZ(u) { return -Math.sin(u * Math.PI) * 1.5; }
  function topAt(u) { return H * (0.95 + 0.035 * Math.sin(u * Math.PI * 5 + 0.6) + 0.012 * Math.sin(u * Math.PI * 11 + 1.8)); }
  function makeWallG(zoff, hsc) {
    const pos = [], uv = [], ind = [];
    for (let i = 0; i <= SEG; i++) { const u = i / SEG, x = (u - 0.5) * L, z = bowZ(u) + zoff, top = topAt(u) * hsc;
      pos.push(x, 0, z, x, top * 0.5, z, x, top, z); uv.push(u, 0, u, 0.5, u, 1);
      if (i < SEG) { const k = i * 3; ind.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals(); return g;
  }
  const wallG = makeWallG(0, 1);
  const innerG = makeWallG(-0.1, 0.985);
  const inner = b5Mesh(root, innerG, dfxMeshMat(null, "norm", 0x080418, 0.93, false), 1, 1, 1, 0, 0, 0); inner.renderOrder = 3; inner.material.side = THREE.DoubleSide;
  const wall = b5Mesh(root, wallG, dfxMeshMat(null, "norm", 0x1c0c44, 0.78, false), 1, 1, 1, 0, 0, 0); wall.renderOrder = 4; wall.material.side = THREE.DoubleSide;
  const wallTex = b5Mesh(root, wallG, dfxMeshMat("vapor2", "norm", 0x3d2480, 0.86, false), 1.002, 1.006, 1.02, 0, 0, 0.02); wallTex.renderOrder = 5; wallTex.material.side = THREE.DoubleSide;
  const haze = b5Mesh(root, wallG, dfxMeshMat("arc2", "add", 0x8a6aff, 0.1, false), 1.004, 1.01, 1.04, 0, 0, 0.04); haze.renderOrder = 6; haze.material.side = THREE.DoubleSide;
  scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + H / 2, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { wallG.dispose(); innerG.dispose(); } catch (e) {} }];
  const cloud = dfxLayer(fx, "smoke", "norm", "bill", 34, false), neb = dfxLayer(fx, "vapor3", "norm", "bill", 24, false), st = dfxLayer(fx, "star3", "add", "bill", 170, false), sp = dfxLayer(fx, "spark4", "add", "bill", 170, false), gw = dfxLayer(fx, "magic5", "add", "bill", 46, false), grd = dfxLayer(fx, "vapor3", "norm", "ground", 22, false), glr = dfxLayer(fx, "light1", "add", "ground", 14, false);
  const cs = Math.cos(-Y), sn = Math.sin(-Y);
  function W(lx, lz) { return { x: p.x + lx * cs + lz * sn, z: p.z - lx * sn + lz * cs }; }
  function wallPt(u, frac, side) { const lx = (u - 0.5) * L, lz = bowZ(u) + (side || 0) * 0.32; const q = W(lx, lz); q.y = gy + frac * topAt(u); return q; }
  for (let i = 0; i < 34; i++) { const u = dfxRnd(i * 2.3 + 1), f = 0.08 + dfxRnd(i * 3.1 + 5) * 0.84, q = wallPt(u, f, (i % 3 ? 1 : -1) * 0.7);
    dfxCard(cloud, q.x, q.y, q.z, 0, 0.05, 0, T0 + 0.1 + i * 0.01, TTL * 0.93, 1.3, 2.4, 0.22, 0.13, 0.48, 0.58, dfxRnd(i * 7) * 6.3, 0.3, 0, 0.12, 0.86, 0.2, 1, 1, 9, dfxRnd(i * 5) * 4);
    if (i % 2 === 0) { const q2 = wallPt(dfxRnd(i * 4.7 + 3), 0.12 + dfxRnd(i + 8) * 0.76, 0.68); dfxCard(neb, q2.x, q2.y, q2.z, 0, 0.04, 0, T0 + 0.1 + i * 0.012, TTL * 0.92, 1.0, 2.0, 0.36, 0.22, 0.78, 0.5, dfxRnd(i * 9) * 6.3, 0.3, 0, 0.14, 0.85, 0.2, 1, 1); } }
  for (let i = 0; i < 14; i++) { const u = dfxRnd(i * 3.7 + 2), f = 0.2 + dfxRnd(i * 1.7 + 6) * 0.68, q = wallPt(u, f, 0.74);
    dfxCard(gw, q.x, q.y, q.z, 0, 0.04, 0, T0 + 0.1 + i * 0.01, TTL * 0.9, 2.2, 3.4, 0.44, 0.28, 0.86, 0.2, dfxRnd(i * 5) * 6.3, 0.3, 0, 0.16, 0.85, 0.2, 1, 1); }
  for (let i = 0; i < 170; i++) { const u = dfxRnd(i * 2.7 + 1), f = 0.18 + dfxRnd(i * 1.9 + 4) * 0.8, q = wallPt(u, f, (i % 4 === 0 ? -1 : 1) * 0.72);
    if (i % 4 === 0) dfxCard(st, q.x, q.y, q.z, 0, 0.04, 0, T0 + 0.1 + i * 0.004, TTL * 0.94, 0.36 + dfxRnd(i + 7) * 0.5, 0.5 + dfxRnd(i + 7) * 0.62, 0.96, 0.94, 1.0, 0.94 + 0.06 * dfxRnd(i + 9), dfxRnd(i) * 6.3, 0.3, 0, 0.14, 0.86, 0.2, 1, 1);
    else if (i % 4 === 1) dfxCard(sp, q.x, q.y, q.z, 0, 0.03, 0, T0 + 0.1 + i * 0.004, TTL * 0.94, 0.18, 0.34, 0.92, 0.86, 1.0, 0.9, 0, 0.2, 0, 0.14, 0.86, 0.2, 1, 1);
    else if (i % 4 === 2) dfxCard(gw, q.x, q.y, q.z, 0, 0.05, 0, T0 + 0.1 + i * 0.006, TTL * 0.9, 0.7, 1.35, 0.42, 0.24, 0.82, 0.2, dfxRnd(i * 5) * 6.3, 0.3, 0, 0.16, 0.85, 0.2, 1, 1); }
  for (let i = 0; i < 12; i++) { const u = (i / 11), q = wallPt(u, 0, 0); dfxGroundAdd(grd, q.x, gy + 0.045, q.z, T0, TTL, 1.0, 2.0, 0.16, 0.08, 0.34, 0.5, 0.12, 0.55, 0, 0); dfxGroundAdd(glr, q.x, gy + 0.052, q.z, T0, TTL, 0.7, 1.4, 0.55, 0.32, 0.92, 0.22, 0.12, 0.55, 0, 0); }
  // wall ends at the map edge (no tall straight pillars)
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.6), g = 1 - Math.pow(1 - grow, 3), die = Math.min(1, (TTL - age) / 0.6); root.scale.y = Math.max(0.02, g * (0.3 + 0.7 * die)); };
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
