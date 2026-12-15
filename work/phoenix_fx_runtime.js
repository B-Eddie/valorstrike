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
var PHX_VS = "uniform float uT,uGX,uGY,uAtlas,uMode;attribute vec2 aCorner,aAsp;attribute vec3 aVel;attribute vec4 aA,aB,aC,aD;varying vec2 vUv;varying vec4 vCol;varying float vK;varying float vEdge;void main(){float age=uT-aA.x;float life=max(aA.y,0.0001);float k=age/life;if(age<0.0||k>=1.0){gl_Position=vec4(2.0,2.0,2.0,1.0);vUv=vec2(0.0);vCol=vec4(0.0);vK=1.0;vEdge=1.0;return;}float kk=clamp(k,0.0,1.0);float fi=smoothstep(0.0,max(aD.y,0.001),kk);float fz=min(aD.z,0.999);float fo=1.0-smoothstep(fz,1.0,kk);float sh=1.0-0.82*smoothstep(fz,1.0,kk)*aD.w;float sz=mix(aA.z,aA.w,kk)*sh;vec3 c=position+aVel*age;c.y-=0.5*aD.x*age*age;float ang=aC.z+aC.w*age;float cs=cos(ang),sn=sin(ang);vec2 q=vec2(aCorner.x*cs-aCorner.y*sn,aCorner.x*sn+aCorner.y*cs)*sz*aAsp;vec4 mv;if(uMode<0.5){mv=modelViewMatrix*vec4(c,1.0);mv.xy+=q;}else{mv=modelViewMatrix*vec4(c+vec3(q.x,0.0,q.y),1.0);}gl_Position=projectionMatrix*mv;vec2 cell=vec2(0.0);float ed=1.0;if(uAtlas>0.5){float fr=mod(aC.x+age*aC.y,25.0);cell=vec2(mod(fr,uGX),floor(fr/uGX));float lx=aCorner.x+0.5;float ly=aCorner.y+0.5;ed=smoothstep(0.0,0.06,lx)*smoothstep(0.0,0.06,1.0-lx)*smoothstep(0.0,0.06,ly)*smoothstep(0.0,0.06,1.0-ly);}vUv=vec2((aCorner.x+0.5+cell.x)/uGX,(aCorner.y+0.5+(uGY-1.0-cell.y))/uGY);vK=kk;vEdge=ed;vCol=vec4(aB.rgb,aB.a*fi*fo);}";
var PHX_FS = "uniform sampler2D uMap;uniform float uKey;varying vec2 vUv;varying vec4 vCol;varying float vK;varying float vEdge;void main(){vec4 t=texture2D(uMap,vUv);float a=t.a*vCol.a*vEdge*mix(1.0,max(t.r,max(t.g,t.b)),uKey);if(a<0.004)discard;vec3 col=t.rgb*vCol.rgb;col=mix(col,col*vec3(0.58,0.28,0.20),smoothstep(0.82,1.0,vK));gl_FragColor=vec4(col,a);}";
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
// ---- Blaze: curving ribbon of fire following the ground under the missile path ----
// o2: { grow, life, height }. Returns handle. The gameplay wall (blazeWall) stays authoritative.
function phxBlaze(o, dir, len, o2) { try { return phxBlazePath([o, { x: o.x + dir.x * len, y: o.y, z: o.z + dir.z * len }], o2); } catch (e) { phxErr(e); return null; } }
function phxBlazePath(pts, o2) { try {
  if (!pts || pts.length < 2) return null;
  const op = o2 || {}, grow = op.grow || 0.6, life = op.life || 8, H = op.height || 3, fall = 0.4, total = grow + life, ttl = total + fall, now = phxU.value;
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const L = Math.max(0.001, cum[cum.length - 1]);
  const at = (d) => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
    const t = Math.min(1, Math.max(0, (d - cum[i - 1]) / Math.max(0.001, cum[i] - cum[i - 1])));
    const ax = pts[i - 1].x, ay = pts[i - 1].y || 0, az = pts[i - 1].z, bx = pts[i].x, by = pts[i].y || 0, bz = pts[i].z;
    let dx = bx - ax, dz = bz - az; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, z: az + (bz - az) * t, nx: -dz, nz: dx }; };
  const M = Math.max(10, Math.min(56, Math.round(L / 0.34)));
  const fireN = phxPool("fire", "norm", "bill", 280), fireA = phxPool("fire", "add", "bill", 140), smokeN = phxPool("smoke", "norm", "bill", 32), smokeA = phxPool("smoke", "add", "bill", 48), ember = phxPool("flash", "add", "bill", 84), glowG = phxPool("flash", "add", "ground", 28);
  const y0 = pts[0].y || 0;
  // body flames: 3 cards per segment at different lateral depths (ribbon ~0.5 m thick), plus a bright core; top flicker and smoke overlap the upper body
  for (let j = 0; j < M; j++) {
    const d = L * (j + 0.5) / M, p = at(d), u = d / L, delay = grow * 0.65 * u, birth = now + delay, lifeP = Math.max(0.4, ttl - delay), sb = j * 17.31 + 3.7;
    for (let k = 0; k < 3; k++) {
      const sd = sb + k * 5.13, lat = (phxRnd(sd) - 0.5) * 0.46, off = (phxRnd(sd + 1) - 0.5) * 0.34, q = at(Math.min(L, Math.max(0, d + off)));
      const hgt = (1.28 + phxRnd(sd + 2) * 1.22) * (H / 3), size = hgt;
      phxFlame(fireN, q.x + p.nx * lat, y0 + size * 0.43, q.z + p.nz * lat, birth + phxRnd(sd + 3) * 0.08, lifeP, size, 1.0, 0.62 + phxRnd(sd + 4) * 0.16, 0.36, 0.93, sd, 20 + phxRnd(sd + 5) * 8, 0, 0.91);
    }
    for (let k = 0; k < 2; k++) {
      const sd = sb + 31.7 + k * 4.41, lat = (phxRnd(sd) - 0.5) * 0.24, size = 0.72 + phxRnd(sd + 1) * 0.55;
      phxFlame(fireA, p.x + p.nx * lat, y0 + size * 0.36, p.z + p.nz * lat, birth + phxRnd(sd + 2) * 0.06, lifeP, size, 1.0, 0.94, 0.78, 0.86, sd, 22, 0, 0.89);
    }
    if (j % 3 !== 1) {
      // red-black flicker tucked into the tops of the flames (not a separate row)
      const sd = sb + 51.3, lat = (phxRnd(sd) - 0.5) * 0.34, size = 0.56 + phxRnd(sd + 1) * 0.36, cy = y0 + 1.1 + phxRnd(sd + 2) * 0.36;
      phxP(fireN, p.x + p.nx * lat, cy, p.z + p.nz * lat, 0, 0.12, 0, birth + phxRnd(sd + 3) * 0.1, Math.min(lifeP, 2.2), size, size * 1.08, 0.48, 0.075, 0.04, 0.42, Math.floor(phxRnd(sd + 4) * 25), 16, (phxRnd(sd + 5) - 0.5) * 0.2, (phxRnd(sd + 6) - 0.5) * 0.4, 0, 0.10, 0.80, 1, 0.70, 1.05);
    }
    if (j % 2 === 0) {
      const gs = sb + 61.9, sd = gs;
      phxP(smokeN, p.x + p.nx * (phxRnd(gs) - 0.5) * 0.25, y0 + 1.15 + phxRnd(gs + 1) * 0.55, p.z + p.nz * (phxRnd(gs) - 0.5) * 0.25, 0, 0.32 + phxRnd(gs + 2) * 0.22, 0, birth + phxRnd(gs + 3) * 0.12, Math.min(lifeP, 2.8), 0.8, 1.55, 0.11, 0.09, 0.08, 0.18, 0, 0, phxRnd(gs + 4) * 6.283, 0.22, 0, 0.18, 0.72, 0, 1, 1);
    }
  }
  // heat shimmer / warm haze behind the wall (low-alpha additive smoke cards rising slowly)
  for (let i = 0; i < 28; i++) {
    const sd = 700.3 + i * 3.17, d = L * phxRnd(sd), p = at(d), u = d / L, delay = grow * 0.65 * u + phxRnd(sd + 1) * Math.max(0.1, total - 1.6), birth = now + delay;
    const sgn = phxRnd(sd + 2) < 0.5 ? -1 : 1, lat = sgn * (0.38 + phxRnd(sd + 3) * 0.30), h = 1.3 + phxRnd(sd + 4) * 0.7, cy = y0 + 0.75 + phxRnd(sd + 5) * 1.3;
    phxP(smokeA, p.x + p.nx * lat, cy, p.z + p.nz * lat, 0, 0.32 + phxRnd(sd + 6) * 0.30, 0, birth, 1.5, h * 0.55, h, 1.0, 0.55, 0.28, 0.09, 0, 0, phxRnd(sd + 7) * 6.283, (phxRnd(sd + 8) - 0.5) * 0.3, 0, 0.25, 0.55, 0, 1, 1);
  }
  // embers rising off the wall (waves across its life)
  for (let w = 0; w < 6; w++) for (let i = 0; i < 8; i++) {
    const sd = 1100.7 + w * 29.3 + i * 4.77, d = L * phxRnd(sd), p = at(d);
    const birth = now + grow * 0.5 + (w + phxRnd(sd + 1) * 0.7) * Math.min(1.4, (total - 0.6) / 6), lat = (phxRnd(sd + 2) - 0.5) * 0.5, ye = y0 + 0.15 + phxRnd(sd + 3) * Math.min(1.8, H * 0.7);
    phxP(ember, p.x + p.nx * lat, ye, p.z + p.nz * lat, (phxRnd(sd + 4) - 0.5) * 0.45, 0.8 + phxRnd(sd + 5) * 1.4, (phxRnd(sd + 6) - 0.5) * 0.45, birth, 1.1 + phxRnd(sd + 7) * 0.8, 0.09, 0.025, 1.0, 0.68 + phxRnd(sd + 8) * 0.25, 0.24, 0.95, 0, 0, 0, 0, -0.25, 0.04, 0.55, 0, 1, 1);
  }
  // ground light: warm wash plus a hot strip at the base (reads as fire light on the floor)
  for (let i = 0; i < 12; i++) {
    const sd = 1600.9 + i * 2.71, d = L * (i + 0.5) / 12, p = at(Math.min(L, d + (phxRnd(sd) - 0.5) * 0.6)), delay = grow * 0.65 * (d / L), birth = now + delay, lifeP = Math.max(0.4, ttl - delay);
    const ws = Math.min(3.8, Math.max(2.0, L / 12 * 2.8));
    phxP(glowG, p.x, y0 + 0.045, p.z, 0, 0, 0, birth, lifeP, ws, ws, 1.0, 0.52, 0.20, 0.46, 0, 0, phxRnd(sd + 1) * 6.283, 0, 0, 0.03, 0.87, 0, 1, 1);
    phxP(glowG, p.x, y0 + 0.05, p.z, 0, 0, 0, birth, lifeP, ws * 0.34, ws * 0.34, 1.0, 0.88, 0.62, 0.62, 0, 0, 0, 0, 0, 0.03, 0.87, 0, 1.0, 0.6);
  }
  const mid = at(L * 0.5);
  return phxEffect(ttl, [fireN, fireA, smokeN, smokeA, ember, glowG], { cx: mid.x, cz: mid.z, maxD: 130, name: "phx-blaze" });
} catch (e) { phxErr(e); return null; } }
// ---- Curveball orb flight: small orange-white flare + bright ember trail + thin short arc at the throw ----
function phxSprites() {
  if (phxSprMat) return phxSprMat;
  const T = phxTexAll().flash;
  const mk = (k, c, o) => { const m = new THREE.SpriteMaterial({ map: T ? T.tex : null, color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }); m.userData.phxShared = 1; phxSprMat = phxSprMat || {}; phxSprMat[k] = m; return m; };
  phxSprMat = {}; mk("core", 0xfff6e0, 0.95); mk("glow", 0xff7a22, 0.9); mk("halo", 0xff4a12, 0.35); mk("ball", 0xffe0a0, 0.95);
  return phxSprMat;
}
function phxArcMaterial() { if (!phxArcMat) { phxArcMat = new THREE.LineBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }); phxArcMat.userData.phxShared = 1; } return phxArcMat; }
function phxCurveFlight(m) { try {
  if (!m) return null;
  const SM = phxSprites(), orb = new THREE.Group(), ARCN = 6;
  const sHalo = new THREE.Sprite(SM.halo); sHalo.scale.set(0.82, 0.82, 1);
  const sGlow = new THREE.Sprite(SM.glow); sGlow.scale.set(0.50, 0.50, 1);
  const sCore = new THREE.Sprite(SM.core); sCore.scale.set(0.26, 0.26, 1);
  orb.add(sHalo, sGlow, sCore);
  const trailFire = phxPool("fire", "add", "bill", 40, true), trailEmber = phxPool("flash", "add", "bill", 64, true);
  const arcPos = new Float32Array(ARCN * 3), arcGeo = new THREE.BufferGeometry(); arcGeo.setAttribute("position", new THREE.BufferAttribute(arcPos, 3).setUsage(THREE.DynamicDrawUsage));
  const arcLine = new THREE.Line(arcGeo, phxArcMaterial()); arcLine.frustumCulled = false; arcLine.raycast = () => {};
  for (let i = 0; i < ARCN; i++) { arcPos[i * 3] = m.position.x; arcPos[i * 3 + 1] = m.position.y; arcPos[i * 3 + 2] = m.position.z; }
  let tF = 0, accF = 0, seed = 1, arcOn = true;
  const fx = phxEffect(3, [trailFire, trailEmber], { extras: [orb, arcLine], ownGeos: [arcGeo], cx: m.position.x, cz: m.position.z, maxD: 110, name: "phx-curve", tick: function (dt, age, f) {
    if (!m.parent) { f.age = f.ttl; arcLine.visible = false; return; }
    const px = m.position.x, py = m.position.y, pz = m.position.z; orb.position.set(px, py, pz); f.cx = px; f.cz = pz;
    const pulse = 1 + 0.07 * Math.sin(phxU.value * 38), inv = 2 - pulse; sCore.scale.set(0.26 * inv, 0.26 * inv, 1); sGlow.scale.set(0.50 * pulse, 0.50 * pulse, 1); sHalo.scale.set(0.82 * (0.94 + 0.06 * pulse), 0.82 * (0.94 + 0.06 * pulse), 1);
    // thin short arc at the moment of the throw (only ~0.2 s; no persistent cast indicator)
    if (arcOn) {
      if (tF < 0.20) {
        for (let i = ARCN - 1; i > 0; i--) { arcPos[i * 3] = arcPos[(i - 1) * 3]; arcPos[i * 3 + 1] = arcPos[(i - 1) * 3 + 1]; arcPos[i * 3 + 2] = arcPos[(i - 1) * 3 + 2]; }
        arcPos[0] = px; arcPos[1] = py; arcPos[2] = pz; arcGeo.attributes.position.needsUpdate = true; arcLine.visible = true;
      } else { arcOn = false; arcLine.visible = false; }
    }
    tF += dt;
    // bright ember trail: two white-orange motes per frame, capped ring buffer (no alloc)
    for (let e = 0; e < 2; e++) { seed += 1.7;
      phxEmit(trailEmber, px + (phxRnd(seed) - 0.5) * 0.12, py + (phxRnd(seed + 1) - 0.5) * 0.12, pz + (phxRnd(seed + 2) - 0.5) * 0.12, (phxRnd(seed + 3) - 0.5) * 0.55, 0.08 + phxRnd(seed + 4) * 0.35, (phxRnd(seed + 5) - 0.5) * 0.55, phxU.value + phxRnd(seed + 6) * 0.025, 0.34 + phxRnd(seed + 7) * 0.24, e ? 0.13 : 0.17, 0.03, 1.0, 0.84 + phxRnd(seed + 8) * 0.15, 0.50, 0.95, 0, 0, 0, 0, 0.30, 0.01, 0.50, 0, 1, 1);
    }
    // small flame puffs left behind along the curve (dense, short-lived)
    accF += dt;
    while (accF > 0.026) { accF -= 0.026; seed += 2.1;
      phxEmit(trailFire, px + (phxRnd(seed) - 0.5) * 0.10, py + (phxRnd(seed + 1) - 0.5) * 0.10, pz + (phxRnd(seed + 2) - 0.5) * 0.10, (phxRnd(seed + 3) - 0.5) * 0.22, 0.06 + phxRnd(seed + 4) * 0.14, (phxRnd(seed + 5) - 0.5) * 0.22, phxU.value, 0.16 + phxRnd(seed + 6) * 0.13, 0.20, 0.27, 1.0, 0.72, 0.40, 0.62, Math.floor(phxRnd(seed + 7) * 25), 20, (phxRnd(seed + 8) - 0.5) * 0.3, 0, 0.15, 0.03, 0.5, 1, 0.82, 1.0);
    }
  } });
  return fx;
} catch (e) { phxErr(e); return null; } }
// ---- Curveball burst: bright white-orange flash burst in the air (no floor disc, no ring) ----
function phxCurvePop(p) { try {
  const now = phxU.value, x = p.x, y = p.y, z = p.z, ttl = 0.62;
  const flashA = phxPool("flash", "add", "bill", 56), fireA = phxPool("fire", "add", "bill", 28);
  // white-hot core, orange bloom and tilted flame cards at different depths: a 3D burst, not one flat card
  phxP(flashA, x, y, z, 0, 0, 0, now, 0.16, 1.05, 1.95, 1.0, 0.97, 0.86, 1.0, 0, 0, 0, 0.8, 0, 0.01, 0.30, 0, 1, 1);
  phxP(flashA, x, y, z, 0, 0, 0, now, 0.32, 1.35, 3.15, 1.0, 0.60, 0.24, 0.85, 0, 0, 0.9, 0.5, 0, 0.01, 0.45, 0, 1, 1);
  phxP(flashA, x + 0.08, y + 0.07, z, 0.8, 0.5, 0, now, 0.28, 0.65, 1.65, 1.0, 0.80, 0.44, 0.80, 0, 0, 2.1, 0, 0, 0.01, 0.5, 0, 1, 1);
  for (let i = 0; i < 10; i++) {
    const sd = 40.3 + i * 5.71, a = sd * 2.39996, b = (phxRnd(sd + 1) - 0.5) * 1.8, ce = Math.cos(b), dx = Math.cos(a) * ce, dy = Math.sin(b), dz = Math.sin(a) * ce, r = 0.08 + phxRnd(sd + 2) * 0.22;
    phxP(fireA, x + dx * r, y + dy * r, z + dz * r, dx * (1.4 + phxRnd(sd + 3) * 1.5), dy * (1.4 + phxRnd(sd + 3) * 1.5) + 0.45, dz * (1.4 + phxRnd(sd + 3) * 1.5), now + phxRnd(sd + 4) * 0.04, 0.28 + phxRnd(sd + 5) * 0.18, 0.36, 1.08, 1.0, 0.78 + phxRnd(sd + 6) * 0.18, 0.46, 0.86, Math.floor(phxRnd(sd + 7) * 25), 22, (phxRnd(sd + 8) - 0.5) * 0.6, (phxRnd(sd + 9) - 0.5) * 0.8, 0, 0.02, 0.55, 1, 0.84, 1.0);
  }
  for (let i = 0; i < 20; i++) {
    const sd = 90.1 + i * 4.37, a = i * 2.39996 + phxRnd(sd) * 0.8, el = (phxRnd(sd + 1) - 0.35) * 1.5, ce = Math.cos(el), sp = 3.2 + phxRnd(sd + 2) * 5.2;
    phxSpark(flashA, x, y, z, Math.cos(a) * ce * sp, Math.sin(el) * sp + 0.9, Math.sin(a) * ce * sp, now, 0.28 + phxRnd(sd + 3) * 0.32, 0.13, 0.025, 1.0, 0.82 + phxRnd(sd + 4) * 0.15, 0.5, 0.95, 1.8);
  }
  return phxEffect(ttl, [flashA, fireA], { cx: x, cz: z, maxD: 110, name: "phx-curve-pop" });
} catch (e) { phxErr(e); return null; } }
// ---- Hot Hands: fire zone spreading from the impact point ----
function phxHotHands(c, R, life, grow) { try {
  R = R || 4.5; life = life || 4; grow = grow || 0.75;
  const now = phxU.value, ttl = life + 0.6, cx = c.x, cy = c.y || 0, cz = c.z;
  const fireN = phxPool("fire", "norm", "bill", 180), fireA = phxPool("fire", "add", "bill", 120), flashA = phxPool("flash", "add", "bill", 90), smokeN = phxPool("smoke", "norm", "bill", 30), charG = phxPool("char", "norm", "ground", 24), glowG = phxPool("flash", "add", "ground", 12);
  // black char underneath: irregular burnt patches (smoke card tinted near-black), not a painted ring or clean disc
  phxP(charG, cx, cy + 0.032, cz, 0, 0, 0, now, ttl, R * 1.68, R * 1.68, 0.36, 0.36, 0.36, 0.50, 0, 0, 0.3, 0, 0, 0.03, 0.88, 0, 1, 1);
  for (let i = 0; i < 14; i++) {
    const sd = 13.1 + i * 4.73, a = sd * 2.39996, rr = R * (0.18 + phxRnd(sd) * 0.56), sz = R * (0.42 + phxRnd(sd + 1) * 0.34);
    phxP(charG, cx + Math.cos(a) * rr, cy + 0.036, cz + Math.sin(a) * rr, 0, 0, 0, now, ttl, sz, sz, 0.34, 0.34, 0.34, 0.42 + phxRnd(sd + 2) * 0.28, 0, 0, phxRnd(sd + 3) * 6.283, 0.05, 0, 0.04, 0.88, 0, 1, 1);
  }
  // ground light: broad soft warm wash and a modest hotter centre (no flat bright disc)
  phxP(glowG, cx, cy + 0.045, cz, 0, 0, 0, now, ttl, R * 2.2, R * 2.2, 1.0, 0.44, 0.17, 0.24, 0, 0, 0, 0, 0, 0.05, 0.88, 0, 1, 1);
  phxP(glowG, cx, cy + 0.05, cz, 0, 0, 0, now, ttl, R * 0.66, R * 0.66, 1.0, 0.72, 0.42, 0.28, 0, 0, 0, 0, 0, 0.05, 0.88, 0, 1, 1);
  // impact burst: small fire burst and sparks where the fireball lands
  for (let i = 0; i < 5; i++) {
    const sd = 140.7 + i * 3.71, a = sd * 2.39996, rr = phxRnd(sd) * 0.35;
    phxP(fireN, cx + Math.cos(a) * rr, cy + 0.55 + phxRnd(sd + 1) * 0.25, cz + Math.sin(a) * rr, (phxRnd(sd + 2) - 0.5) * 1.2, 0.6 + phxRnd(sd + 3) * 0.9, (phxRnd(sd + 4) - 0.5) * 1.2, now, 0.42 + phxRnd(sd + 5) * 0.2, 0.60, 1.35, 1.0, 0.82, 0.54, 0.92, Math.floor(phxRnd(sd + 6) * 25), 22, (phxRnd(sd + 7) - 0.5) * 0.3, 0, 0, 0.03, 0.55, 1, 0.84, 1.0);
  }
  for (let i = 0; i < 12; i++) {
    const sd = 180.3 + i * 4.17, a = i * 2.39996 + phxRnd(sd) * 0.7, sp = 2.6 + phxRnd(sd + 1) * 3.8, el = 0.25 + phxRnd(sd + 2) * 1.0;
    phxSpark(flashA, cx, cy + 0.3, cz, Math.cos(a) * sp * 0.8, Math.sin(el) * sp + 1.2, Math.sin(a) * sp * 0.8, now, 0.30 + phxRnd(sd + 3) * 0.25, 0.12, 0.025, 1.0, 0.78 + phxRnd(sd + 4) * 0.18, 0.42, 0.95, 2.4);
  }
  // fire zone: 118 flame cards (waist-high, larger/hotter in the centre) + 48 bright core cards, spreading outward from the impact
  for (let i = 0; i < 118; i++) {
    const sd = 220.5 + i * 3.71, rr = Math.sqrt((i + 0.5) / 118) * R * 0.88, a = i * 2.39996 + phxRnd(sd) * 0.9, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
    const edge = rr / R, size = (1.34 - 0.44 * edge) * (0.86 + phxRnd(sd + 1) * 0.26), delay = grow * (rr / R) + phxRnd(sd + 2) * 0.06, birth = now + delay, lifeP = Math.max(0.5, ttl - delay);
    phxFlame(fireN, x, cy + size * 0.43, z, birth, lifeP, size, 1.0, 0.58 + phxRnd(sd + 3) * 0.16, 0.32, 0.92, sd, 22, 0, 0.90);
  }
  for (let i = 0; i < 48; i++) {
    const sd = 320.9 + i * 4.33, rr = Math.sqrt((i + 0.5) / 48) * R * 0.60, a = i * 2.39996 + phxRnd(sd) * 1.1, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
    const size = (1.06 - 0.24 * rr / R) * (0.82 + phxRnd(sd + 1) * 0.26), delay = grow * (rr / R) + phxRnd(sd + 2) * 0.06, birth = now + delay, lifeP = Math.max(0.5, ttl - delay);
    phxFlame(fireA, x, cy + size * 0.42, z, birth, lifeP, size, 1.0, 0.92, 0.72, 0.52, sd, 24, 0, 0.88);
  }
  // embers rising off the zone (4 waves x 9)
  for (let w = 0; w < 4; w++) for (let i = 0; i < 9; i++) {
    const sd = 420.1 + w * 41.3 + i * 4.49, rr = Math.sqrt(phxRnd(sd)) * R * 0.82, a = phxRnd(sd + 1) * 6.283, birth = now + grow + (w + phxRnd(sd + 2) * 0.8) * Math.max(0.35, (life - 0.6) / 4);
    phxP(flashA, cx + Math.cos(a) * rr, cy + 0.15 + phxRnd(sd + 3) * 0.6, cz + Math.sin(a) * rr, (phxRnd(sd + 4) - 0.5) * 0.6, 0.9 + phxRnd(sd + 5) * 1.1, (phxRnd(sd + 6) - 0.5) * 0.6, birth, 0.95 + phxRnd(sd + 7) * 0.8, 0.085, 0.025, 1.0, 0.68 + phxRnd(sd + 8) * 0.24, 0.26, 0.95, 0, 0, 0, 0, -0.2, 0.04, 0.55, 0, 1, 1);
  }
  // smoke: dark and warm puffs drifting up from the zone (kept high/soft so they do not fog the flames)
  for (let i = 0; i < 16; i++) {
    const sd = 520.3 + i * 3.91, rr = Math.sqrt(phxRnd(sd)) * R * 0.72, a = phxRnd(sd + 1) * 6.283, birth = now + grow + phxRnd(sd + 2) * Math.max(0.1, life - 0.7), dark = phxRnd(sd + 3) < 0.62;
    if (dark) phxPuff(smokeN, cx + Math.cos(a) * rr, cy + 0.65 + phxRnd(sd + 4) * 0.45, cz + Math.sin(a) * rr, (phxRnd(sd + 5) - 0.5) * 0.22, 0.34 + phxRnd(sd + 6) * 0.26, (phxRnd(sd + 7) - 0.5) * 0.22, birth, 1.25 + phxRnd(sd + 8) * 0.6, 0.65, 1.55, 0.13, 0.11, 0.10, 0.16, sd, 0, 0.18, 1, 1, 0.6);
    else phxPuff(smokeN, cx + Math.cos(a) * rr, cy + 0.65 + phxRnd(sd + 4) * 0.45, cz + Math.sin(a) * rr, (phxRnd(sd + 5) - 0.5) * 0.22, 0.34 + phxRnd(sd + 6) * 0.26, (phxRnd(sd + 7) - 0.5) * 0.22, birth, 1.15 + phxRnd(sd + 8) * 0.55, 0.6, 1.4, 0.65, 0.48, 0.38, 0.07, sd, 0, 0.15, 1, 1, 0.6);
  }
  return phxEffect(ttl, [fireN, fireA, flashA, smokeN, charG, glowG], { cx: cx, cz: cz, maxD: 95, name: "phx-hothands" });
} catch (e) { phxErr(e); return null; } }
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
function phxRibForm(obj) { try {
  const mat = phxMatClone("rbf", phxFORM, obj.id % 7), ovs = [];
  obj.traverse((s) => { if (s.isMesh && !s.userData.phxOv && s.geometry) { const o = phxShell(s, mat, "phxOv"); ovs.push([s, o]); } });
  const now = phxU.value, TTL = 12;
  const fireN = phxPool("fire", "norm", "bill", 32), fireA = phxPool("fire", "add", "bill", 12), flashA = phxPool("flash", "add", "bill", 20);
  // flame cards hugging the body (local space; root follows the unit)
  for (let i = 0; i < 12; i++) {
    const sd = 30.7 + i * 4.91, a = i / 12 * 6.283 + phxRnd(sd) * 0.7, rad = 0.25 + phxRnd(sd + 1) * 0.14, yy = 0.25 + phxRnd(sd + 3) * 1.35, size = 0.48 + phxRnd(sd + 2) * 0.36, delay = phxRnd(sd + 4) * 0.12;
    phxFlame(fireN, Math.cos(a) * rad, yy + size * 0.28, Math.sin(a) * rad, now + delay, Math.max(0.5, TTL - delay), size, 1.0, 0.70 + phxRnd(sd + 5) * 0.16, 0.42, 0.82, sd, 20, 0, 0.90);
  }
  for (let i = 0; i < 5; i++) {
    const sd = 70.3 + i * 5.33, a = i * 2.39996 + phxRnd(sd) * 0.6, rad = 0.20 + phxRnd(sd + 1) * 0.1, yy = 0.5 + phxRnd(sd + 2) * 1.0, size = 0.38 + phxRnd(sd + 3) * 0.22;
    phxFlame(fireA, Math.cos(a) * rad, yy, Math.sin(a) * rad, now + 0.05 + phxRnd(sd + 4) * 0.1, TTL - 0.2, size, 1.0, 0.93, 0.74, 0.84, sd, 22, 0, 0.88);
  }
  // a few rising embers around the body (short-lived waves so they rise instead of hanging)
  for (let w = 0; w < 4; w++) for (let i = 0; i < 3; i++) {
    const sd = 120.5 + w * 31.7 + i * 4.63, a = phxRnd(sd) * 6.283, rad = 0.2 + phxRnd(sd + 1) * 0.2, yy = 0.2 + phxRnd(sd + 2) * 1.3;
    phxP(flashA, Math.cos(a) * rad, yy, Math.sin(a) * rad, (phxRnd(sd + 3) - 0.5) * 0.35, 0.75 + phxRnd(sd + 4) * 0.8, (phxRnd(sd + 5) - 0.5) * 0.35, now + 0.4 + w * 2.6 + phxRnd(sd + 6) * 0.8, 1.2 + phxRnd(sd + 7) * 0.5, 0.07, 0.02, 1.0, 0.74 + phxRnd(sd + 8) * 0.2, 0.30, 0.9, 0, 0, 0, 0, -0.2, 0.06, 0.6, 0, 1, 1);
  }
  const fx = phxEffect(TTL, [fireN, fireA, flashA], { maxD: 150, name: "phx-rib-form", tick: function (dt, age, f) {
    if (!obj.parent) { f.age = f.ttl; return; }
    obj.getWorldPosition(phxV0); f.root.position.set(phxV0.x, phxV0.y, phxV0.z); f.cx = phxV0.x; f.cz = phxV0.z;
    mat.uniforms.uA.value = Math.min(1, age / 0.3);
    if (phxRIBFX) phxRibEmbers(phxV0.x, phxV0.y, phxV0.z, dt, 14, 0.35, 1.7);
  }, done: function () { for (let i = 0; i < ovs.length; i++) { const s = ovs[i][0], o = ovs[i][1]; try { (o.isSkinnedMesh ? o.parent : s).remove(o); } catch (e) {} } try { mat.dispose(); } catch (e) {} } });
  return fx;
} catch (e) { phxErr(e); return null; } }
// ---- Run It Back: burning marker at the cast point ----
var phxRIBFX = !/[?&]noribfx\b/.test(typeof location !== "undefined" ? location.search || "" : "");
function phxRibEmbers(x, y, z, dt, rate, spread, h) { try { if (!phxRIBFX || typeof P2G === "undefined" || !P2G.emit) return; const o = phxRibEmbers; o.acc = (o.acc || 0) + dt * rate; let n = 0; while (o.acc >= 1 && n++ < 6) { o.acc--; const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * spread;
    P2G.emit(true, x + Math.cos(a) * d, y + 0.1 + Math.random() * h * 0.5, z + Math.sin(a) * d, (Math.random() - 0.5) * 0.6, 0.9 + Math.random() * 1.4, (Math.random() - 0.5) * 0.6, 0.9 + Math.random() * 0.8, 0.11, 0.02, 1, 0.5 + Math.random() * 0.25, 0.12, 0.95, 0, 0.2); } } catch (e) {} }
function phxRibBurst(x, y, z, n, sp) { try { if (!phxRIBFX || typeof P2G === "undefined" || !P2G.emit) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = sp * (0.4 + Math.random() * 0.8), up = 1.5 + Math.random() * 4;
    P2G.emit(true, x, y + 0.3 + Math.random() * 1.2, z, Math.cos(a) * s, up, Math.sin(a) * s, 0.6 + Math.random() * 0.8, 0.16, 0.03, 1, 0.55 + Math.random() * 0.3, 0.15, 1, 7, 0.5); } } catch (e) {} }
function phxRibMarker(p, ttl) { try {
  const now = phxU.value, life = ttl || 10, x = p.x, y = p.y || 0, z = p.z;
  const fireN = phxPool("fire", "norm", "bill", 24), fireA = phxPool("fire", "add", "bill", 12), flashA = phxPool("flash", "add", "bill", 24), smokeN = phxPool("smoke", "norm", "bill", 12), charG = phxPool("char", "norm", "ground", 4), glowG = phxPool("flash", "add", "ground", 4);
  // small burn mark + warm ground glow at his feet (no flat ring)
  phxP(charG, x, y + 0.035, z, 0, 0, 0, now, life, 1.4, 1.4, 1, 1, 1, 0.72, 0, 0, 0.4, 0, 0, 0.04, 0.88, 0, 1, 1);
  phxP(glowG, x, y + 0.045, z, 0, 0, 0, now, life, 1.7, 1.7, 1.0, 0.58, 0.25, 0.42, 0, 0, 0, 0, 0, 0.04, 0.88, 0, 1, 1);
  // compact cluster of flames rising off the mark
  for (let i = 0; i < 10; i++) {
    const sd = 10.3 + i * 4.31, a = i * 2.39996 + phxRnd(sd) * 0.8, rad = 0.04 + phxRnd(sd + 1) * 0.24, size = 0.62 + phxRnd(sd + 2) * 0.42, delay = phxRnd(sd + 3) * 0.08;
    phxFlame(fireN, x + Math.cos(a) * rad, y + size * 0.42, z + Math.sin(a) * rad, now + delay, Math.max(0.4, life - delay), size, 1.0, 0.66 + phxRnd(sd + 4) * 0.14, 0.40, 0.92, sd, 18, 0, 0.90);
  }
  for (let i = 0; i < 4; i++) {
    const sd = 50.7 + i * 3.97, a = i * 2.39996 + 0.4, rad = 0.03 + phxRnd(sd) * 0.12, size = 0.46 + phxRnd(sd + 1) * 0.22;
    phxFlame(fireA, x + Math.cos(a) * rad, y + size * 0.40, z + Math.sin(a) * rad, now + 0.04, Math.max(0.4, life - 0.1), size, 1.0, 0.94, 0.76, 0.78, sd, 20, 0, 0.88);
  }
  // a few small smoke wisps (close to the flames) and rising embers
  for (let i = 0; i < 3; i++) { const sd = 80.1 + i * 4.1, b = now + 0.2 + i * Math.max(0.4, (life - 1.5) / 3); phxPuff(smokeN, x + 0.05 * (phxRnd(sd) - 0.5), y + 0.36 + phxRnd(sd + 1) * 0.30, z + 0.05 * (phxRnd(sd + 2) - 0.5), 0.04, 0.28, 0.02, b, 1.3, 0.22, 0.72, 0.14, 0.12, 0.10, 0.20, sd, 0, 0.2, 1, 1, 0.6); }
  for (let w = 0; w < 3; w++) for (let i = 0; i < 5; i++) {
    const sd = 110.9 + w * 27.3 + i * 4.41, a = phxRnd(sd) * 6.283, rad = phxRnd(sd + 1) * 0.25, b = now + 0.15 + (w + phxRnd(sd + 2) * 0.7) * Math.max(0.4, (life - 0.8) / 3);
    phxP(flashA, x + Math.cos(a) * rad, y + 0.15 + phxRnd(sd + 3) * 0.7, z + Math.sin(a) * rad, (phxRnd(sd + 4) - 0.5) * 0.45, 0.8 + phxRnd(sd + 5) * 1.0, (phxRnd(sd + 6) - 0.5) * 0.45, b, 0.8 + phxRnd(sd + 7) * 0.5, 0.065, 0.02, 1.0, 0.70 + phxRnd(sd + 8) * 0.22, 0.28, 0.95, 0, 0, 0, 0, -0.2, 0.04, 0.6, 0, 1, 1);
  }
  return phxEffect(life, [fireN, fireA, flashA, smokeN, charG, glowG], { cx: x, cz: z, maxD: 95, name: "phx-rib-marker", tick: function (dt, age) { if (phxRIBFX) phxRibEmbers(x, y, z, dt, 16, 0.8, 2.6); } });
} catch (e) { phxErr(e); return null; } }
// ---- Run It Back: the return burst at the marker (column of flames, bright flash, sparks, warm ground) ----
function phxRibReturn(p) { try {
  const now = phxU.value, ttl = 0.95, x = p.x, y = p.y || 0, z = p.z;
  const fireN = phxPool("fire", "norm", "bill", 40), fireA = phxPool("fire", "add", "bill", 24), flashA = phxPool("flash", "add", "bill", 48), smokeN = phxPool("smoke", "norm", "bill", 12), glowG = phxPool("flash", "add", "ground", 6);
  // column of flames around him: varied heights/depths, rising a little
  for (let i = 0; i < 20; i++) {
    const sd = 20.7 + i * 3.77, a = sd * 2.39996, rad = 0.06 + phxRnd(sd) * 0.42, hgt = 0.85 + phxRnd(sd + 1) * 1.45, size = hgt * 0.8, yy = y + size * 0.36 + phxRnd(sd + 2) * 0.25, birth = now + phxRnd(sd + 3) * 0.10, lifeP = 0.55 + phxRnd(sd + 4) * 0.30;
    phxFlame(fireN, x + Math.cos(a) * rad, yy, z + Math.sin(a) * rad, birth, lifeP, size, 1.0, 0.66 + phxRnd(sd + 5) * 0.16, 0.40, 0.92, sd, 20, 0.55 + phxRnd(sd + 6) * 1.1, 0.60);
  }
  for (let i = 0; i < 8; i++) {
    const sd = 60.1 + i * 4.51, a = i * 2.39996 + 0.3, rad = 0.05 + phxRnd(sd) * 0.28, size = 0.62 + phxRnd(sd + 1) * 0.55, yy = y + size * 0.36 + phxRnd(sd + 2) * 0.5;
    phxFlame(fireA, x + Math.cos(a) * rad, yy, z + Math.sin(a) * rad, now + phxRnd(sd + 3) * 0.08, 0.5 + phxRnd(sd + 4) * 0.25, size, 1.0, 0.94, 0.76, 0.86, sd, 22, 0.4 + phxRnd(sd + 5) * 0.8, 0.58);
  }
  // bright core flash + sparks + ground light
  phxP(flashA, x, y + 1.05, z, 0, 0.25, 0, now, 0.30, 1.0, 2.2, 1.0, 0.96, 0.82, 1.0, 0, 0, 0.3, 0.7, 0, 0.01, 0.40, 0, 1, 1);
  phxP(flashA, x, y + 1.0, z, 0, 0.2, 0, now, 0.42, 1.1, 2.8, 1.0, 0.60, 0.24, 0.75, 0, 0, 1.2, 0.4, 0, 0.02, 0.5, 0, 1, 1);
  for (let i = 0; i < 22; i++) {
    const sd = 100.3 + i * 4.29, a = i * 2.39996 + phxRnd(sd) * 0.6, el = 0.25 + phxRnd(sd + 1) * 1.1, sp = 2.0 + phxRnd(sd + 2) * 4.0;
    phxSpark(flashA, x, y + 0.4 + phxRnd(sd + 3) * 1.0, z, Math.cos(a) * sp * 0.65, Math.sin(el) * sp + 1.2, Math.sin(a) * sp * 0.65, now, 0.35 + phxRnd(sd + 4) * 0.35, 0.10, 0.02, 1.0, 0.80 + phxRnd(sd + 5) * 0.16, 0.45, 0.95, 2.2);
  }
  phxP(glowG, x, y + 0.045, z, 0, 0, 0, now, 0.8, 2.6, 4.0, 1.0, 0.56, 0.24, 0.55, 0, 0, 0, 0, 0, 0.02, 0.55, 0, 1, 1);
  for (let i = 0; i < 6; i++) {
    const sd = 140.7 + i * 3.61, a = phxRnd(sd) * 6.283, rad = phxRnd(sd + 1) * 0.4;
    phxPuff(smokeN, x + Math.cos(a) * rad, y + 0.7 + phxRnd(sd + 2) * 0.8, z + Math.sin(a) * rad, 0, 0.4, 0, now + phxRnd(sd + 3) * 0.1, 0.8, 0.5, 1.3, 0.16, 0.12, 0.10, 0.22, sd, 0, 0.2, 1, 1, 0.55);
  }
  if (phxRIBFX) phxRibBurst(x, y, z, 28, 4.0);
  return phxEffect(ttl, [fireN, fireA, flashA, smokeN, glowG], { cx: x, cz: z, maxD: 95, name: "phx-rib-return" });
} catch (e) { phxErr(e); return null; } }
// ---- Run It Back: the death burst where the body was lost (body turns to embers) ----
function phxRibDeath(p) { try {
  const now = phxU.value, ttl = 0.95, x = p.x, y = p.y || 0, z = p.z;
  const fireN = phxPool("fire", "norm", "bill", 28), fireA = phxPool("fire", "add", "bill", 12), flashA = phxPool("flash", "add", "bill", 80), smokeN = phxPool("smoke", "norm", "bill", 16), glowG = phxPool("flash", "add", "ground", 6);
  // small flames peeling off the body
  for (let i = 0; i < 8; i++) {
    const sd = 200.1 + i * 4.13, a = phxRnd(sd) * 6.283, rad = 0.12 + phxRnd(sd + 1) * 0.26, yy = y + 0.3 + phxRnd(sd + 2) * 1.25, size = 0.45 + phxRnd(sd + 3) * 0.38;
    phxP(fireN, x + Math.cos(a) * rad, yy, z + Math.sin(a) * rad, Math.cos(a) * 0.5, 0.5 + phxRnd(sd + 4) * 0.8, Math.sin(a) * 0.5, now + phxRnd(sd + 5) * 0.06, 0.36 + phxRnd(sd + 6) * 0.20, size, size * 1.05, 1.0, 0.64 + phxRnd(sd + 7) * 0.14, 0.38, 0.72, Math.floor(phxRnd(sd + 8) * 25), 22, (phxRnd(sd + 9) - 0.5) * 0.5, 0, 0, 0.03, 0.5, 1, 0.82, 1.0);
  }
  for (let i = 0; i < 4; i++) {
    const sd = 240.7 + i * 3.71, a = i * 2.39996, rad = 0.08 + phxRnd(sd) * 0.16, yy = y + 0.55 + phxRnd(sd + 1) * 0.8, size = 0.42 + phxRnd(sd + 2) * 0.26;
    phxP(fireA, x + Math.cos(a) * rad, yy, z + Math.sin(a) * rad, 0, 0.6, 0, now, 0.32 + phxRnd(sd + 3) * 0.16, size, size * 1.1, 1.0, 0.92, 0.72, 0.62, Math.floor(phxRnd(sd + 4) * 25), 22, (phxRnd(sd + 5) - 0.5) * 0.4, 0, 0, 0.02, 0.5, 1, 0.84, 1.0);
  }
  // embers from head to feet drifting out and up (the body dissolves into embers)
  for (let i = 0; i < 44; i++) {
    const sd = 280.3 + i * 4.57, a = phxRnd(sd) * 6.283, rad = phxRnd(sd + 1) * 0.26, yy = y + 0.1 + phxRnd(sd + 2) * 1.68, sp = 0.8 + phxRnd(sd + 3) * 2.1;
    phxP(flashA, x + Math.cos(a) * rad, yy, z + Math.sin(a) * rad, Math.cos(a) * sp, 0.45 + phxRnd(sd + 4) * 1.7, Math.sin(a) * sp, now + phxRnd(sd + 5) * 0.10, 0.55 + phxRnd(sd + 6) * 0.40, 0.11, 0.028, 1.0, 0.68 + phxRnd(sd + 7) * 0.26, 0.28, 0.95, 0, 0, 0, 0, -0.2, 0.03, 0.55, 0, 1, 1);
  }
  // compact white-orange flash core (not a giant blob) + dark smoke
  phxP(flashA, x, y + 1.0, z, 0, 0.15, 0, now, 0.22, 0.80, 1.55, 1.0, 0.94, 0.80, 0.62, 0, 0, 0.4, 0.6, 0, 0.01, 0.35, 0, 1, 1);
  phxP(flashA, x, y + 1.0, z, 0, 0.1, 0, now, 0.34, 1.0, 2.2, 1.0, 0.58, 0.22, 0.42, 0, 0, 1.1, 0.3, 0, 0.02, 0.5, 0, 1, 1);
  phxP(flashA, x, y + 1.0, z, 0, 0.1, 0, now, 0.5, 0.45, 1.2, 1.0, 0.76, 0.40, 0.34, 0, 0, 2.2, 0.3, 0, 0.03, 0.5, 0, 1, 1);
  for (let i = 0; i < 6; i++) {
    const sd = 340.9 + i * 4.03, a = phxRnd(sd) * 6.283, rad = phxRnd(sd + 1) * 0.3;
    phxPuff(smokeN, x + Math.cos(a) * rad, y + 0.45 + phxRnd(sd + 2) * 1.25, z + Math.sin(a) * rad, Math.cos(a) * 0.25, 0.42 + phxRnd(sd + 3) * 0.3, Math.sin(a) * 0.25, now + phxRnd(sd + 4) * 0.08, 0.85 + phxRnd(sd + 5) * 0.3, 0.55, 1.4, 0.16, 0.12, 0.10, 0.20, sd, 0, 0.2, 1, 1, 0.55);
  }
  phxP(glowG, x, y + 0.045, z, 0, 0, 0, now, 0.6, 1.8, 2.8, 1.0, 0.56, 0.24, 0.34, 0, 0, 0, 0, 0, 0.02, 0.5, 0, 1, 1);
  if (phxRIBFX) phxRibBurst(x, y, z, 36, 4.4);
  return phxEffect(ttl, [fireN, fireA, flashA, smokeN, glowG], { cx: x, cz: z, maxD: 95, name: "phx-rib-death" });
} catch (e) { phxErr(e); return null; } }
// ---- Blaze cast missile / Hot Hands thrown fireball visuals (used where a caller wants the travelling flame) ----
function phxBallFlight(a, b, dur, name, coreScale) { try {
  const now = phxU.value, ttl = dur + 0.45, SM = phxSprites(), grp = new THREE.Group(), sH = new THREE.Sprite(SM.halo), sG = new THREE.Sprite(SM.glow), sC = new THREE.Sprite(SM.core);
  sH.scale.setScalar(0.7 * coreScale); sG.scale.setScalar(0.48 * coreScale); sC.scale.setScalar(0.26 * coreScale); grp.add(sH, sG, sC);
  const trail = phxPool("fire", "add", "bill", 24, true);
  let acc = 0, seed = 3; const fx = phxEffect(ttl, [trail], { extras: [grp], maxD: 110, name: name || "phx-ball", tick: function (dt, age, f) {
    const u = Math.min(1, age / dur); phxV0.set(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * 0.75, a.z + (b.z - a.z) * u);
    grp.position.copy(phxV0); f.cx = phxV0.x; f.cz = phxV0.z;
    acc += dt; while (acc > 0.04) { acc -= 0.04; seed += 1.9; phxEmit(trail, phxV0.x, phxV0.y, phxV0.z, (phxRnd(seed) - 0.5) * 0.3, 0.15 + phxRnd(seed + 1) * 0.3, (phxRnd(seed + 2) - 0.5) * 0.3, phxU.value, 0.25 + phxRnd(seed + 3) * 0.16, 0.26, 0.30, 1.0, 0.76, 0.44, 0.85, Math.floor(phxRnd(seed + 4) * 25), 20, (phxRnd(seed + 5) - 0.5) * 0.3, 0, 0, 0.04, 0.5, 1, 0.82, 1.0); }
    if (u >= 1) { const fade = Math.max(0, 1 - (age - dur) / 0.3); grp.visible = fade > 0; sH.scale.setScalar((0.7 + (1 - fade) * 1.2) * coreScale); sG.scale.setScalar((0.48 + (1 - fade) * 0.8) * coreScale); }
  } });
  return fx;
} catch (e) { phxErr(e); return null; } }
function phxBlazeTrail(o, dir, len, dur) { try { return phxBallFlight(o, { x: o.x + dir.x * len, y: o.y, z: o.z + dir.z * len }, dur || 0.5, "phx-blaze-missile", 0.85); } catch (e) { phxErr(e); return null; } }
function phxFireball(a, b, dur) { try { return phxBallFlight(a, b, dur || 0.55, "phx-fireball", 1.05); } catch (e) { phxErr(e); return null; } }
