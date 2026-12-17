// ---- PHOENIX FX ----
// Phoenix ability visuals (work/phoenix_fx_runtime.js). Reference: VALORANT wiki ability pages
// (wiki.playvalorant.com/en-us/Blaze, Hot_Hands, Curveball, Run_it_Back) and the wiki showcase clips
// (Blaze_Showcase.mp4, Hot_Hands_Showcase.mp4, Curveball_Showcase.mp4, Run_it_Back_Showcase.mp4).
// What the real game shows (copied here):
//   Blaze:      a curving ribbon of fire that follows the ground under the missile path, not one flat
//               wall. Thin (about half a body wide): yellow-white hot core at the base, deep orange
//               body, red-black flicker / dark smoke at the top, embers rising, heat shimmer behind.
//   Curveball:  a small glowing orange-white flare orb (fist size) with a bright ember trail flying
//               the curved path; the burst is a bright white-orange flash burst in the air, not a disc
//               on the floor. The old cast indicator (two dotted arcs, pop markers, L/R HUD tag) is
//               removed; only a thin short arc shows for a moment at the throw.
//   Hot Hands:  a fire zone that spreads out from the impact point: real flames on the ground, waist
//               high, black char underneath, embers and smoke, hotter and brighter in the centre.
//   Run It Back: flames outline his body, a burning marker is left at his spot, the body turns to
//               embers when he dies, and he reforms at the marker in flames.
// Textures: real fire and smoke cards from CC0 packs (references/phoenix-fx-textures.md), sampled
// through one shared billboard/decal shader (work/phoenix_fx_runtime.js -> assets/fx/phoenix/).
// Pure client fx: damage, blinds, timing and sound stay in the caller.
//
// Performance contract:
//  - One shared ShaderMaterial per (texture, blend, billboard/ground) mode; all effects reuse them.
//  - Particle quads live in fixed-capacity typed-array pools; geometry attributes are written once
//    at cast time (or on ring-buffer emit for the Curveball trail). Per-frame work is the shared
//    clock uniform plus a cheap distance check; layers are hidden (root.visible=false) when far
//    from the camera and removed on end. No per-frame allocations.
//  - Game-dt driven: phxUseGameTick() once, phxTick(dt) per frame.
// API: phxBlaze(o,dir,len,o2), phxBlazePath(pts,o2), phxBlazeTrail(o,dir,len,dur), phxHotHands(c,R,life,grow),
// phxFireball(a,b,dur), phxCurveFlight(m), phxCurvePop(p), phxRibForm(obj), phxRibMarker(p,ttl),
// phxRibReturn(p), phxRibDeath(p). Each returns a handle { fx, end() } or null; phxReset() ends all.
// Globals used (read-only): THREE, scene, camera, document. xE guarded.
var phxU = { value: 0 }, phxLive = [], phxPumpOn = false, phxGT = null, phxTexCache = null, phxMatCache = {}, phxProg = {}, phxSprMat = null, phxArcMat = null;
var phxV0 = new THREE.Vector3(), phxV1 = new THREE.Vector3(), phxV2 = new THREE.Vector3(), phxQ0 = new THREE.Quaternion();
function phxNow() { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } }
function phxErr(e) { try { if (typeof xE === "function") xE(e); } catch (e2) {} }
// deterministic 0..1 hash: same look every cast, no Math.random draw (keeps bot RNG untouched)
function phxRnd(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
// ---- textures (lazy: nothing is fetched/decoded until the first Phoenix effect or the warm pass) ----
function phxLoadTex(file, gx, gy, frames) {
  let tex = null;
  try {
    if (typeof document !== "undefined" && typeof document.createElementNS === "function") {
      tex = new THREE.TextureLoader().load("assets/fx/phoenix/" + file);
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
    }
  } catch (e) { tex = null; }
  if (!tex) { try { const d = new Uint8Array([255, 255, 255, 255]); tex = new THREE.DataTexture(d, 1, 1, THREE.RGBAFormat); tex.needsUpdate = true; } catch (e2) {} }
  return { tex, gx, gy, frames };
}
function phxTexAll() {
  if (phxTexCache) return phxTexCache;
  phxTexCache = { fire: phxLoadTex("fire5x5.png", 5, 5, 25), smoke: phxLoadTex("smoke_white.png", 1, 1, 1), char: phxLoadTex("smoke_black.png", 1, 1, 1), flash: phxLoadTex("flash.png", 1, 1, 1), explosion: phxLoadTex("explosion.png", 1, 1, 1) };
  return phxTexCache;
}
// ---- shared billboard / ground-card shader ----
var PHX_VS = "uniform float uT,uGX,uGY,uAtlas,uMode;attribute vec2 aCorner,aAsp;attribute vec3 aVel;attribute vec4 aA,aB,aC,aD;varying vec2 vUv;varying vec2 vLoc;varying vec4 vCol;varying float vK;void main(){float age=uT-aA.x;float life=max(aA.y,0.0001);float k=age/life;if(age<0.0||k>=1.0){gl_Position=vec4(2.0,2.0,2.0,1.0);vUv=vec2(0.0);vLoc=vec2(0.5);vCol=vec4(0.0);vK=1.0;return;}float kk=clamp(k,0.0,1.0);float fi=smoothstep(0.0,max(aD.y,0.001),kk);float fz=min(aD.z,0.999);float fo=1.0-smoothstep(fz,1.0,kk);float sh=1.0-0.82*smoothstep(fz,1.0,kk)*aD.w;float sz=mix(aA.z,aA.w,kk)*sh;vec3 c=position+aVel*age;c.y-=0.5*aD.x*age*age;float ang=aC.z+aC.w*age;float cs=cos(ang),sn=sin(ang);vec2 q=vec2(aCorner.x*cs-aCorner.y*sn,aCorner.x*sn+aCorner.y*cs)*sz*aAsp;vec4 mv;if(uMode<0.5){mv=modelViewMatrix*vec4(c,1.0);mv.xy+=q;}else{mv=modelViewMatrix*vec4(c+vec3(q.x,0.0,q.y),1.0);}gl_Position=projectionMatrix*mv;vec2 cell=vec2(0.0);if(uAtlas>0.5){float fr=mod(aC.x+age*aC.y,25.0);cell=vec2(mod(fr,uGX),floor(fr/uGX));}vUv=vec2((aCorner.x+0.5+cell.x)/uGX,(aCorner.y+0.5+(uGY-1.0-cell.y))/uGY);vLoc=aCorner+0.5;vK=kk;vCol=vec4(aB.rgb,aB.a*fi*fo);}";
var PHX_FS = "uniform sampler2D uMap;uniform float uKey;varying vec2 vUv;varying vec2 vLoc;varying vec4 vCol;varying float vK;void main(){vec4 t=texture2D(uMap,vUv);float ed=smoothstep(0.0,0.06,vLoc.x)*smoothstep(0.0,0.06,1.0-vLoc.x)*smoothstep(0.0,0.06,vLoc.y)*smoothstep(0.0,0.06,1.0-vLoc.y);float a=t.a*vCol.a*ed*mix(1.0,max(t.r,max(t.g,t.b)),uKey);if(a<0.004)discard;vec3 col=t.rgb*vCol.rgb;col=mix(col,col*vec3(0.58,0.28,0.20),smoothstep(0.82,1.0,vK));gl_FragColor=vec4(col,a);}";
function phxMat(key) { // key = "<tex>|<add|norm>|<bill|ground>"; one material per key, shared by every effect
  let m = phxMatCache[key]; if (m) return m;
  const p = key.split("|"), T = phxTexAll()[p[0]];
  m = new THREE.ShaderMaterial({
    uniforms: { uT: phxU, uMap: { value: T ? T.tex : null }, uGX: { value: T ? T.gx : 1 }, uGY: { value: T ? T.gy : 1 }, uAtlas: { value: T && T.frames > 1 ? 1 : 0 }, uMode: { value: p[2] === "ground" ? 1 : 0 }, uKey: { value: p[0] === "fire" ? 1 : 0 } },
    vertexShader: PHX_VS, fragmentShader: PHX_FS, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
    blending: p[1] === "add" ? THREE.AdditiveBlending : THREE.NormalBlending });
  m.userData.phxShared = 1; phxMatCache[key] = m; return m;
}
// ---- particle pools: fixed capacity quads, attributes drive all motion/fade in the shader ----
function phxQuadGeo(max, dyn) {
  const nV = max * 4, idx = new Uint16Array(max * 6);
  const pos = new Float32Array(nV * 3), cor = new Float32Array(nV * 2), asp = new Float32Array(nV * 2), vel = new Float32Array(nV * 3);
  const aA = new Float32Array(nV * 4), aB = new Float32Array(nV * 4), aC = new Float32Array(nV * 4), aD = new Float32Array(nV * 4);
  for (let i = 0; i < max; i++) {
    const b = i * 4, j = i * 6;
    cor[b * 2] = -0.5; cor[b * 2 + 1] = -0.5; cor[(b + 1) * 2] = 0.5; cor[(b + 1) * 2 + 1] = -0.5;
    cor[(b + 2) * 2] = 0.5; cor[(b + 2) * 2 + 1] = 0.5; cor[(b + 3) * 2] = -0.5; cor[(b + 3) * 2 + 1] = 0.5;
    asp[b * 2] = 1; asp[b * 2 + 1] = 1; asp[(b + 1) * 2] = 1; asp[(b + 1) * 2 + 1] = 1; asp[(b + 2) * 2] = 1; asp[(b + 2) * 2 + 1] = 1; asp[(b + 3) * 2] = 1; asp[(b + 3) * 2 + 1] = 1;
    idx[j] = b; idx[j + 1] = b + 1; idx[j + 2] = b + 2; idx[j + 3] = b; idx[j + 4] = b + 2; idx[j + 5] = b + 3;
  }
  const g = new THREE.BufferGeometry(), use = dyn ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage;
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(use));
  g.setAttribute("aCorner", new THREE.BufferAttribute(cor, 2));
  g.setAttribute("aAsp", new THREE.BufferAttribute(asp, 2).setUsage(use));
  g.setAttribute("aVel", new THREE.BufferAttribute(vel, 3).setUsage(use));
  g.setAttribute("aA", new THREE.BufferAttribute(aA, 4).setUsage(use));
  g.setAttribute("aB", new THREE.BufferAttribute(aB, 4).setUsage(use));
  g.setAttribute("aC", new THREE.BufferAttribute(aC, 4).setUsage(use));
  g.setAttribute("aD", new THREE.BufferAttribute(aD, 4).setUsage(use));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.userData.phxOwn = 1;
  return { g, pos, asp, vel, aA, aB, aC, aD, max, used: 0, dyn: !!dyn, dirty: true };
}
function phxPool(tex, blend, mode, max, dyn) {
  const q = phxQuadGeo(max, dyn), mat = phxMat(tex + "|" + blend + "|" + mode);
  const mesh = new THREE.Mesh(q.g, mat); mesh.frustumCulled = false; mesh.renderOrder = mode === "ground" ? (blend === "add" ? 2 : 1) : (tex === "smoke" || tex === "char" ? 3 : (blend === "add" ? 5 : 4)); mesh.raycast = () => {}; mesh.visible = true;
  if (dyn) q.g.setDrawRange(0, max * 6); else q.g.setDrawRange(0, 0);
  return { tex, mat, mesh, q, max, used: 0, dyn: !!dyn, cur: 0 };
}
// write one particle slot (static pool, append order). Tail args: ax/ay = width/height card aspect.
function phxP(p, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, frame, fps, rot, rotSpd, grav, fi, fo, shrink, ax, ay) {
  if (!p || p.used >= p.max) return;
  const i = p.used++, q = p.q;
  for (let v = i * 4, e = v + 4; v < e; v++) {
    q.pos[v * 3] = x; q.pos[v * 3 + 1] = y; q.pos[v * 3 + 2] = z;
    q.vel[v * 3] = vx; q.vel[v * 3 + 1] = vy; q.vel[v * 3 + 2] = vz;
    q.asp[v * 2] = ax; q.asp[v * 2 + 1] = ay;
    q.aA[v * 4] = birth; q.aA[v * 4 + 1] = life; q.aA[v * 4 + 2] = s0; q.aA[v * 4 + 3] = s1;
    q.aB[v * 4] = r; q.aB[v * 4 + 1] = g; q.aB[v * 4 + 2] = b; q.aB[v * 4 + 3] = a;
    q.aC[v * 4] = frame; q.aC[v * 4 + 1] = fps; q.aC[v * 4 + 2] = rot; q.aC[v * 4 + 3] = rotSpd;
    q.aD[v * 4] = grav; q.aD[v * 4 + 1] = fi; q.aD[v * 4 + 2] = fo; q.aD[v * 4 + 3] = shrink;
  }
  q.dirty = true;
}
// ring-buffer emit into a dynamic pool (Curveball trail): reuses a slot per write.
function phxEmit(p, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, frame, fps, rot, rotSpd, grav, fi, fo, shrink, ax, ay) {
  if (!p) return;
  const i = p.cur; p.cur = (i + 1) % p.max; const q = p.q;
  for (let v = i * 4, e = v + 4; v < e; v++) {
    q.pos[v * 3] = x; q.pos[v * 3 + 1] = y; q.pos[v * 3 + 2] = z;
    q.vel[v * 3] = vx; q.vel[v * 3 + 1] = vy; q.vel[v * 3 + 2] = vz;
    q.asp[v * 2] = ax; q.asp[v * 2 + 1] = ay;
    q.aA[v * 4] = birth; q.aA[v * 4 + 1] = life; q.aA[v * 4 + 2] = s0; q.aA[v * 4 + 3] = s1;
    q.aB[v * 4] = r; q.aB[v * 4 + 1] = g; q.aB[v * 4 + 2] = b; q.aB[v * 4 + 3] = a;
    q.aC[v * 4] = frame; q.aC[v * 4 + 1] = fps; q.aC[v * 4 + 2] = rot; q.aC[v * 4 + 3] = rotSpd;
    q.aD[v * 4] = grav; q.aD[v * 4 + 1] = fi; q.aD[v * 4 + 2] = fo; q.aD[v * 4 + 3] = shrink;
  }
  const at = q.g.attributes;
  at.position.needsUpdate = true; at.aAsp.needsUpdate = true; at.aVel.needsUpdate = true; at.aA.needsUpdate = true; at.aB.needsUpdate = true; at.aC.needsUpdate = true; at.aD.needsUpdate = true;
}
// flush a pool's typed arrays once (creation time, or once after an age shift)
function phxPiece(p) {
  const q = p.q; if (!p.dyn) q.g.setDrawRange(0, p.used * 6);
  if (!q.dirty) return;
  const at = q.g.attributes; at.position.needsUpdate = true; at.aAsp.needsUpdate = true; at.aVel.needsUpdate = true; at.aA.needsUpdate = true; at.aB.needsUpdate = true; at.aC.needsUpdate = true; at.aD.needsUpdate = true;
  q.dirty = false;
}
function phxPoolDone(pools) { for (let i = 0; i < pools.length; i++) { const q = pools[i] && pools[i].q; if (q && q.g) { try { q.g.dispose(); } catch (e) {} } } }
// small flame card helper (fire sheet frames, slight tilt/drift so each card differs)
function phxFlame(p, x, y, z, birth, life, size, tr, tg, tb, alpha, seed, fps, vy, fo) {
  phxP(p, x, y, z, 0, vy || 0, 0, birth, life, size, size, tr, tg, tb, alpha, Math.floor(phxRnd(seed) * 25), fps || 20,
    (phxRnd(seed + 1) - 0.5) * 0.16, (phxRnd(seed + 2) - 0.5) * 0.28, 0, 0.05, fo == null ? 0.88 : fo, 1, 0.82, 1.0);
}
function phxSpark(p, x, y, z, vx, vy, vz, birth, life, s0, s1, tr, tg, tb, alpha, grav) {
  phxP(p, x, y, z, vx, vy, vz, birth, life, s0, s1, tr, tg, tb, alpha, 0, 0, 0, 0, grav, 0.01, 0.55, 0, 1, 1);
}
function phxPuff(p, x, y, z, vx, vy, vz, birth, life, s0, s1, tr, tg, tb, alpha, seed, grav, rotSpd, ax, ay, fo) {
  phxP(p, x, y, z, vx, vy, vz, birth, life, s0, s1, tr, tg, tb, alpha, 0, 0, phxRnd(seed) * 6.283, rotSpd || 0.2, grav || 0, 0.16, fo == null ? 0.55 : fo, 0, ax || 1, ay || 1);
}
// ---- effect lifecycle ----
function phxPush(fx) { if (phxLive.length > 24) { const o = phxLive.shift(); try { o.done(); } catch (e) {} } phxLive.push(fx); if (!phxGT && !phxPumpOn) { phxPumpOn = true; phxPump.last = phxNow(); requestAnimationFrame(phxPump); } return fx; }
function phxPump() { if (phxGT) { phxPumpOn = false; return; } const now = phxNow(), dt = Math.min(0.1, Math.max(0.0005, now - (phxPump.last || now))); phxPump.last = now; phxStep(dt); if (phxLive.length) requestAnimationFrame(phxPump); else phxPumpOn = false; }
function phxUseGameTick() { phxGT = true; phxPumpOn = false; }
function phxStep(dt) {
  phxU.value += dt;
  for (let i = phxLive.length - 1; i >= 0; i--) {
    const fx = phxLive[i]; fx.age += dt;
    const exp = (fx._lastAge || 0) + dt, dif = fx.age - exp;
    if (Math.abs(dif) > 1e-3 && fx.shift) fx.shift(dif); // online late-join / row age jumps
    fx._lastAge = fx.age;
    try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { phxErr(e); }
    if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} phxLive.splice(i, 1); }
  }
}
function phxTick(dt) { phxStep(dt); }
function phxEnd(h) { if (!h || !h.fx) return; const i = phxLive.indexOf(h.fx); if (i >= 0) phxLive.splice(i, 1); try { h.fx.done(); } catch (e) {} }
function phxReset() { for (let i = phxLive.length - 1; i >= 0; i--) { try { phxLive[i].done(); } catch (e) {} } phxLive.length = 0; }
// cheap visibility: hide the whole effect root while its centre is far from the camera (layer off when off screen)
function phxVis(fx, x, z) { fx.cx = x; fx.cz = z; let vis = true; try { if (typeof camera !== "undefined" && camera && camera.position) { const dx = camera.position.x - x, dz = camera.position.z - z; vis = dx * dx + dz * dz < fx.maxD2; } } catch (e) {} if (fx.root.visible !== vis) fx.root.visible = vis; }
function phxEffect(ttl, pools, opt) {
  opt = opt || {};
  const root = new THREE.Group(); root.name = opt.name || "phx-fx";
  for (let i = 0; i < pools.length; i++) { root.add(pools[i].mesh); phxPiece(pools[i]); }
  if (opt.extras) for (let i = 0; i < opt.extras.length; i++) root.add(opt.extras[i]);
  try { scene.add(root); } catch (e) {}
  const fx = { age: 0, ttl: ttl, root: root, pools: pools, maxD2: (opt.maxD || 100) * (opt.maxD || 100), cx: opt.cx || 0, cz: opt.cz || 0, userTick: opt.tick || null, extraDone: opt.done || null };
  fx.tick = function (dt, age) { if (fx.userTick) fx.userTick(dt, age, fx); phxVis(fx, fx.cx, fx.cz); };
  fx.done = function () { try { scene.remove(root); } catch (e) {} phxPoolDone(pools); if (opt.ownGeos) for (let i = 0; i < opt.ownGeos.length; i++) { try { opt.ownGeos[i].dispose(); } catch (e) {} } if (fx.extraDone) try { fx.extraDone(); } catch (e) {} };
  fx.shift = function (delta) { for (let i = 0; i < pools.length; i++) { const q = pools[i].q; if (!q) continue; const arr = q.aA.array, n = q.max * 4; for (let v = 0; v < n; v++) arr[v * 4] -= delta; q.g.attributes.aA.needsUpdate = true; } };
  phxPush(fx); return { fx: fx, end: function () { phxEnd(this); } };
}

// ---- ground anchoring + continuous flame sheets (shape-level fade, no per-frame CPU work) ----
function phxSmoothJS(a, b, x) { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
function phxGround(x, z, yRef) {
  const y = yRef || 0;
  try { if (typeof groundAt === "function") { const r = groundAt(x, z, 0.22, y + 1.0); if (Number.isFinite(r) && Math.abs(r - y) < 3.0) return r; } } catch (e) {}
  return y;
}
function phxRibbonEdge(u) { return phxSmoothJS(0, 0.08, u) * (1 - phxSmoothJS(0.92, 1, u)); }
function phxRadFade(rf) { return 1 - phxSmoothJS(0.72, 1.03, rf); }
var PHX_SNOISE = "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}float f2(vec2 p){return 0.62*n2(p)+0.38*n2(p*2.13+vec2(4.7,1.3));}";
var PHX_RIBBON_VS = "uniform float uT;attribute vec2 aUv;attribute vec2 aInfo;attribute float aH;attribute float aBirth;varying vec2 vUv;varying vec2 vInfo;varying float vAge;void main(){float age=uT-aBirth;vAge=age;vec3 p=position;float gf=age<=0.0?0.0:smoothstep(0.0,0.22,age);p.y+=aUv.y*aH*gf;vUv=aUv;vInfo=aInfo;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);}";
var PHX_RIBBON_FS = "uniform float uT;" + PHX_SNOISE + "varying vec2 vUv;varying vec2 vInfo;varying float vAge;void main(){if(vAge<=0.0)discard;float d=vUv.x;float len=max(vInfo.y,0.01);float u=clamp(d/len,0.0,1.0);float v=vUv.y;float t=uT;float endFade=smoothstep(0.0,0.075,u)*(1.0-smoothstep(0.925,1.0,u));if(endFade<=0.001)discard;float n1=f2(vec2(d*0.85+vInfo.x*3.1+t*0.10,v*1.35-t*1.15));float n2=f2(vec2(d*2.2-t*0.15+vInfo.x*1.7,v*2.7-t*1.85));float endTaper=0.55+0.45*smoothstep(0.0,0.12,u)*(1.0-smoothstep(0.88,1.0,u));float topLine=(0.76+0.26*(n1-0.5)+0.18*(n2-0.5))*endTaper;float vv=v/max(topLine,0.28);float botEdge=0.02+0.11*(0.5*n1+0.5*n2);float shape=(1.0-smoothstep(0.78,1.02,vv))*smoothstep(botEdge,botEdge+0.10,v);if(shape<=0.004)discard;float base=smoothstep(0.24,0.04,v)*(0.55+0.45*n2);float hot=clamp(1.0-vv*1.15+(n2-0.5)*0.35,0.0,1.0);vec3 deep=vec3(0.42,0.06,0.02),redc=vec3(0.94,0.19,0.03),orng=vec3(1.0,0.47,0.08),yel=vec3(1.0,0.84,0.37),wgt=vec3(1.0,0.97,0.84);vec3 col=mix(deep,redc,smoothstep(0.0,0.35,hot));col=mix(col,orng,smoothstep(0.25,0.65,hot));col=mix(col,yel,smoothstep(0.60,0.90,hot));col=mix(col,wgt,smoothstep(0.84,1.0,base+(n1-0.5)*0.25));col*=0.82+0.36*n2;float streak=smoothstep(0.20,0.70,n2+0.35*base);float alpha=shape*endFade*(0.52+0.38*streak+0.20*base)*0.86;if(alpha<0.006)discard;gl_FragColor=vec4(col,alpha);}";
var PHX_CARPET_VS = "uniform float uT;attribute vec2 aCr;attribute vec2 aSize;attribute vec4 aMisc;varying vec2 vUv;varying float vSeed;varying float vRf;varying float vAge;varying float vGain;void main(){float age=uT-aMisc.z;vAge=age;vUv=vec2(aCr.x+0.5,aCr.y);vSeed=aMisc.x;vRf=aMisc.y;vGain=aMisc.w;if(age<=0.0){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}float gf=smoothstep(0.0,0.24,age);vec3 base=position;vec3 tc=vec3(cameraPosition.x-base.x,0.0,cameraPosition.z-base.z);float tl=length(tc);vec3 fwd=tl>0.001?tc/tl:vec3(0.0,0.0,1.0);vec3 rgt=normalize(cross(vec3(0.0,1.0,0.0),fwd));float y=aCr.y;float sw=(sin(uT*2.6+aMisc.x*7.3+y*3.0)+0.55*sin(uT*4.1+aMisc.x*13.7+y*5.2))*0.055*y*y;vec3 p=base+rgt*(aCr.x*aSize.x+sw)+vec3(0.0,y*aSize.y*gf,0.0);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);}";
var PHX_CARPET_FS = "uniform float uT;" + PHX_SNOISE + "varying vec2 vUv;varying float vSeed;varying float vRf;varying float vAge;varying float vGain;void main(){if(vAge<=0.0)discard;float x=vUv.x-0.5;float y=vUv.y;float t=uT;float sd=vSeed;float wave=sin(y*4.2+sd*6.3+t*3.0)*0.11*y+sin(y*7.5-t*4.4+sd*2.9)*0.06*y*y;float xn=x-wave;float taper=mix(1.0,0.16,y);float side=1.0-smoothstep(0.24*taper,0.52*taper,abs(xn));if(side<=0.004)discard;float n1=f2(vec2(sd*5.1+x*1.6+t*0.08,y*2.5-t*2.1));float n2=f2(vec2(sd*9.7+x*3.0+3.7,y*4.6-t*3.4));float topMask=1.0-smoothstep(0.72,1.02,y-(n1-0.5)*0.38-(n2-0.5)*0.16);float body=side*topMask;if(body<=0.004)discard;float base=smoothstep(0.26,0.0,y);float hot=clamp(1.0-smoothstep(0.0,0.80,vRf)+(n1-0.5)*0.35,0.0,1.0);vec3 outer=vec3(0.86,0.18,0.025),mid=vec3(0.98,0.38,0.055),brightc=vec3(1.0,0.66,0.16),hotc=vec3(1.0,0.88,0.46),core=vec3(1.0,0.97,0.82);vec3 col=mix(outer,mid,smoothstep(0.0,0.40,hot));col=mix(col,brightc,smoothstep(0.35,0.68,hot));col=mix(col,hotc,smoothstep(0.62,0.88,hot));col=mix(col,core,smoothstep(0.90,1.0,hot*0.92+0.14*(n2-0.5)));col*=0.80+0.42*n2;float edgeFade=1.0-smoothstep(0.80,1.04,vRf);float alpha=body*edgeFade*(0.34+0.24*hot+0.12*base)*vGain;if(alpha<0.006)discard;gl_FragColor=vec4(col,alpha);}";
function phxSheetMat(kind) {
  const key = "sheet|" + kind, hit = phxMatCache[key]; if (hit) return hit;
  const isRib = kind === "ribbon", isAdd = kind === "carpetAdd";
  const m = new THREE.ShaderMaterial({ uniforms: { uT: phxU }, vertexShader: isRib ? PHX_RIBBON_VS : PHX_CARPET_VS, fragmentShader: isRib ? PHX_RIBBON_FS : PHX_CARPET_FS,
    transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: isAdd ? THREE.AdditiveBlending : THREE.NormalBlending });
  m.userData.phxShared = 1; phxMatCache[key] = m; return m;
}
function phxMakeRibbon(sampler, L, seedBase, now, grow, visualH, yRef) {
  const n = Math.max(18, Math.min(84, Math.round(L / 0.16))), strips = [-0.17, 0.0, 0.17];
  const pos = [], uvA = [], infoA = [], hA = [], birthA = [], idx = []; let vi = 0;
  for (let si = 0; si < strips.length; si++) {
    const off = strips[si], seed = seedBase + si * 5.71, start = vi;
    for (let i = 0; i <= n; i++) {
      const d = L * i / n, p = sampler(d), u = d / L, bx = p.x + p.nx * off, bz = p.z + p.nz * off, gy = phxGround(bx, bz, p.y == null ? yRef : p.y), birth = now + grow * 0.55 * u;
      for (let k = 0; k < 2; k++) { pos.push(bx, gy, bz); uvA.push(d, k); infoA.push(seed, L); hA.push(visualH); birthA.push(birth); }
      if (i < n) { const a = start + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    vi += (n + 1) * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("aUv", new THREE.Float32BufferAttribute(uvA, 2));
  geo.setAttribute("aInfo", new THREE.Float32BufferAttribute(infoA, 2)); geo.setAttribute("aH", new THREE.Float32BufferAttribute(hA, 1));
  geo.setAttribute("aBirth", new THREE.Float32BufferAttribute(birthA, 1)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, phxSheetMat("ribbon")); mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.renderOrder = 4;
  return { mesh, geo };
}
function phxMakeCarpet(cx, cz, yRef, R, now, grow, op) {
  op = op || {}; const rMax = R * (op.rMax == null ? 0.97 : op.rMax), gain = op.gain == null ? 1 : op.gain, seedBase = op.seed || 1.3;
  const pos = [], cr = [], size = [], misc = [], idx = []; let vi = 0;
  function add(sd, x, z, rr) {
    const gy = phxGround(x, z, yRef), rf = Math.min(1.05, rr / R);
    const hgt = ((op.baseH || 0.38) + (op.topH == null ? 0.80 : op.topH) * Math.pow(Math.max(0, 1 - Math.min(1, rf)), 0.85)) * (0.84 + phxRnd(sd + 2) * 0.32);
    const wid = ((op.baseW || 0.64) + phxRnd(sd + 3) * (op.widVar == null ? 0.34 : op.widVar)) * (1.0 + 0.18 * (1 - rf));
    const birth = now + grow * rf + phxRnd(sd + 4) * 0.06, seed = phxRnd(sd + 5) * 10.0;
    for (let c = 0; c < 4; c++) { const cxs = (c === 1 || c === 2) ? 0.5 : -0.5, cys = c >= 2 ? 1 : 0; pos.push(x, gy, z); cr.push(cxs, cys); size.push(wid, hgt); misc.push(seed, rf, birth, gain); }
    const b = vi; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); vi += 4;
  }
  if (op.scatter) {
    const count = op.count || 180;
    for (let k = 0; k < count; k++) {
      const sd = seedBase + k * 11.37, rk = rMax * Math.sqrt((k + 0.5) / count), a = k * 2.39996 + phxRnd(sd) * 1.3, rr = Math.min(rMax, rk * (0.86 + phxRnd(sd + 1) * 0.28));
      add(sd, cx + Math.cos(a) * rr, cz + Math.sin(a) * rr, rr);
    }
  } else {
    const rings = op.rings || 7, spacing = op.spacing || 0.42;
    for (let k = 0; k < rings; k++) {
      const rk = rMax * Math.sqrt((k + 0.5) / rings), sectors = Math.max(5, Math.round(2 * Math.PI * rk / spacing)), aoff = k * 0.61 + phxRnd(seedBase + k) * 2.0;
      for (let s = 0; s < sectors; s++) {
        const sd = seedBase + k * 37.3 + s * 7.13, a = aoff + (s + (phxRnd(sd) - 0.5) * 0.55) * (Math.PI * 2 / sectors), rr = Math.min(rMax, rk * (0.82 + phxRnd(sd + 1) * 0.34));
        add(sd, cx + Math.cos(a) * rr, cz + Math.sin(a) * rr, rr);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("aCr", new THREE.Float32BufferAttribute(cr, 2));
  geo.setAttribute("aSize", new THREE.Float32BufferAttribute(size, 2)); geo.setAttribute("aMisc", new THREE.Float32BufferAttribute(misc, 4)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, phxSheetMat(op.add ? "carpetAdd" : "carpet")); mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.renderOrder = op.add ? 5 : 4;
  return { mesh, geo };
}
function phxGroundDecal(p, x, y, z, birth, life, w, l, rot, r, g, b, alpha, fi, fo) {
  phxP(p, x, y, z, 0, 0, 0, birth, life, 1, 1, r, g, b, alpha, 0, 0, rot, 0, 0, fi == null ? 0.06 : fi, fo == null ? 0.86 : fo, 0, w, l);
}
function phxGroundedFlame(p, x, z, yRef, birth, life, size, ax, ay, r, g, b, alpha, seed, fps, vy, fo, rotRange, rotSpdRange) {
  const gy = phxGround(x, z, yRef), cy = gy + 0.45 * size * ay - 0.025 * size, rr = rotRange == null ? 0.24 : rotRange;
  phxP(p, x, cy, z, 0, vy || 0.02, 0, birth, life, size, size * 1.03, r, g, b, alpha, Math.floor(phxRnd(seed) * 25), fps || 20,
    (phxRnd(seed + 1) - 0.5) * 2 * rr, (phxRnd(seed + 2) - 0.5) * 2 * (rotSpdRange == null ? 0.22 : rotSpdRange), 0, 0.05, fo == null ? 0.88 : fo, 1, ax, ay);
}

// ---- Blaze: long thin curving ribbon of fire rooted on the ground under the missile path ----
// o2: { grow, life, height }. Returns handle. The gameplay wall (blazeWall) stays authoritative.

// ---- Curveball orb flight: small orange-white flare + bright ember trail + thin short arc at the throw ----
function phxSprites() {
  if (phxSprMat) return phxSprMat;
  const T = phxTexAll().flash;
  const mk = (k, c, o) => { const m = new THREE.SpriteMaterial({ map: T ? T.tex : null, color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }); m.userData.phxShared = 1; phxSprMat = phxSprMat || {}; phxSprMat[k] = m; return m; };
  phxSprMat = {}; mk("core", 0xfff6e0, 0.95); mk("glow", 0xff7a22, 0.9); mk("halo", 0xff4a12, 0.35); mk("ball", 0xffe0a0, 0.95);
  return phxSprMat;
}
function phxArcMaterial() { if (!phxArcMat) { phxArcMat = new THREE.LineBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }); phxArcMat.userData.phxShared = 1; } return phxArcMat; }
// ---- Curveball burst: bright white-orange flash burst in the air (no floor disc, no ring) ----
// ---- Hot Hands: continuous carpet of ground-rooted flame tongues over charred floor ----

// ---- Run It Back: golden fire-form on the caster's body (mesh overlays + flame cards around the body) ----
function phxShader(k, frag, uniforms) {
  if (phxProg[k]) return phxProg[k];
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uT: phxU, uP: { value: 0 }, uSeed: { value: 0 }, uA: { value: 1 }, uInflate: { value: 0 } }, uniforms || {}),
    vertexShader: "uniform float uT;uniform float uP;uniform float uSeed;uniform float uInflate;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec3 vW;varying vec2 vUv;\n#include <skinning_pars_vertex>\nvoid main(){vUv=uv;vP=position;vec3 objectNormal=vec3(normal);vec3 transformed=vec3(position);\n#ifdef USE_SKINNING\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>\n#endif\ntransformed+=objectNormal*uInflate;vec4 w=modelMatrix*vec4(transformed,1.0);vW=w.xyz;vec4 mv=viewMatrix*w;vV=-mv.xyz;vN=normalMatrix*objectNormal;gl_Position=projectionMatrix*mv;}",
    fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.userData.phx = k; phxProg[k] = m; return m;
}
function phxMatClone(k, frag, seed) { const m = phxShader(k, frag).clone(); m.uniforms.uT = phxU; if (seed !== undefined) m.uniforms.uSeed.value = seed; return m; }
var phxNOISE = "float hash(vec3 p){p=fract(p*.3183099+vec3(.11,.23,.37));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}float fbm(vec3 p){float n=0.0;float a=.55;for(int i=0;i<3;i++){n+=a*noise(p);p=p*2.11+vec3(5.1,1.7,9.2);a*=.5;}return n;}";
var phxFORM = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec3 vW;varying vec2 vUv;\n" + phxNOISE + "\nvoid main(){float edge=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.15);float n=fbm(vec3(vW.x*3.2,vW.y*2.4-uT*3.8,vW.z*3.2));float n2=fbm(vec3(vW.x*6.0+3.0,vW.y*3.8-uT*5.6,vW.z*6.0));vec3 cold=vec3(0.62,0.18,0.04);vec3 hotc=mix(vec3(1.0,0.55,0.12),vec3(1.0,0.96,0.78),smoothstep(0.45,0.85,n2));float m=smoothstep(0.25,0.68,n+edge*0.30);vec3 c=mix(cold,hotc,m);c+=vec3(1.0,0.72,0.35)*pow(n2,3.0)*0.5;c+=vec3(1.0,0.92,0.72)*pow(edge,2.0)*0.55;float a=clamp((0.28+0.62*n+0.65*edge)*uA,0.0,0.95);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// overlay shell that follows animation: a SkinnedMesh riding the same skeleton for rigged parts
function phxShell(s, mat, flag) { let o;
  if (s.isSkinnedMesh) { o = new THREE.SkinnedMesh(s.geometry, mat); o.bind(s.skeleton, s.bindMatrix); o.frustumCulled = false; s.parent.add(o); }
  else { o = new THREE.Mesh(s.geometry, mat); s.add(o); }
  if (s.morphTargetInfluences && o.morphTargetInfluences) for (let i = 0; i < s.morphTargetInfluences.length; i++) o.morphTargetInfluences[i] = s.morphTargetInfluences[i];
  if (mat.uniforms && mat.uniforms.uInflate) mat.uniforms.uInflate.value = 0.028; mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2; o.renderOrder = 3; o.raycast = () => {}; o.userData[flag] = 1; return o; }
// ---- Run It Back: burning marker at the cast point ----
var phxRIBFX = !/[?&]noribfx\b/.test(typeof location !== "undefined" ? location.search || "" : "");
function phxRibEmbers(x, y, z, dt, rate, spread, h) { try { if (!phxRIBFX || typeof P2G === "undefined" || !P2G.emit) return; const o = phxRibEmbers; o.acc = (o.acc || 0) + dt * rate; let n = 0; while (o.acc >= 1 && n++ < 6) { o.acc--; const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * spread;
    P2G.emit(true, x + Math.cos(a) * d, y + 0.1 + Math.random() * h * 0.5, z + Math.sin(a) * d, (Math.random() - 0.5) * 0.6, 0.9 + Math.random() * 1.4, (Math.random() - 0.5) * 0.6, 0.9 + Math.random() * 0.8, 0.11, 0.02, 1, 0.5 + Math.random() * 0.25, 0.12, 0.95, 0, 0.2); } } catch (e) {} }
function phxRibBurst(x, y, z, n, sp) { try { if (!phxRIBFX || typeof P2G === "undefined" || !P2G.emit) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = sp * (0.4 + Math.random() * 0.8), up = 1.5 + Math.random() * 4;
    P2G.emit(true, x, y + 0.3 + Math.random() * 1.2, z, Math.cos(a) * s, up, Math.sin(a) * s, 0.6 + Math.random() * 0.8, 0.16, 0.03, 1, 0.55 + Math.random() * 0.3, 0.15, 1, 7, 0.5); } } catch (e) {} }
// ---- Run It Back: the return burst at the marker (column of flames, bright flash, sparks, warm ground) ----
// ---- Run It Back: the death burst where the body was lost (body turns to embers) ----
// ---- Blaze cast missile / Hot Hands thrown fireball visuals (used where a caller wants the travelling flame) ----
