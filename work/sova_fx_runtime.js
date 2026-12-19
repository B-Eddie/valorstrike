// ---- SOVA FX ----
// Faithful Sova ability visuals, reference-grounded in the wiki showcase clips viewed 2026-11-04
// (wiki.playvalorant.com/en-us/Owl_Drone, /Shock_Bolt, /Recon_Bolt, /Hunter's_Fury, images/<Name>_Showcase.mp4):
//   Shock Bolt: blue-white electric burst - bright core, expanding energy shell, flat + upright rings, crackle arcs, sparks.
//   Recon Bolt: expanding blue sonar sphere with a dotted grid (orange-red for an enemy bolt); enemies revealed in ORANGE.
//   Hunter's Fury: huge wall-piercing lightning blast - white-blue core beam, jagged arc planes, floating shards.
//   Owl Drone: blue hologram flash at the gauntlet on launch; bolts/darts fly as glowing orbs with a rune ring.
// Pure client fx: damage, reveal, timing and sound stay in the caller. Self-cleaning via jFx / bounded rAF shards.
// Installed after ability_fp_runtime.js. Globals used (read-only): THREE, scene, camera, jM, jMat, xAdd, jFx, groundAt, xE.
//
// Integration wiring (integrator owns index.html):
//   1. Shock Bolt land (arrow tick, kind "shock" branch, and the bot xBShock landing): replace the flat smoke puff
//      `const m = jM(smokeGeo, fireMat(0x7fd8ff, 0.4)); ... jFx(m, 0.35);` with `svxShockBurst(a.b);`
//   2. Recon pulse: in xRcnRings(p, en) replace the two flat rings with `svxReconPulse(p, en)` (or call it alongside).
//   3. Hunter's Fury: in jBeam replace the `jM(beamGeo, fireMat(0x45d0ff, 0.85))` block with `svxFuryBeam(o, d, null);`
//      and in the online mpCastFx "beam"/sovaBlast path call the same with the row's origin/dir.
//   4. Bolt/dart flight: after each jBolt(...) for Sova kinds in jArrow / drDart / xBShock / xBRecon call
//      `svxBoltFlight(m, kind)` (kind "shock" | "recon" | "dart") so the projectile reads as a glowing orb.
//   5. Owl Drone cast (svKey KeyC, after J.dr is set): `svxOwlLaunch(pEye(), jAim());`
//   6. Reveal outline: swap rvMat for svxRvMat (orange, as the clips) in jRcnPulse / xHfRv, or recolor rvMat.
//   7. Optional: svxBowAttach(viewmodelGroup) adds the nock glow + charge ring; drive handle.setCharge(0..1)
//      from the bow equip/charge flow (XABT.bolt.pw).
const svxC = {
  sph: null, ring: null, plane: null, beam: null, shard: null,
  texBolt: null, texDots: null,
  anim: [], raf: 0,
  up: null, v0: null, v1: null, v2: null, m4: null,
};
function svxGeo() {
  if (svxC.sph) return;
  svxC.sph = new THREE.SphereGeometry(1, 20, 14);
  svxC.sphHi = new THREE.SphereGeometry(1, 48, 32);
  svxC.ring = new THREE.RingGeometry(0.93, 1, 48);
  svxC.plane = new THREE.PlaneGeometry(1, 1);
  svxC.beam = new THREE.BoxGeometry(0.35, 0.35, 1);
  svxC.cone = new THREE.CylinderGeometry(3.2, 1.4, 1, 48, 1, true); svxC.cone.rotateX(Math.PI / 2); // +Z axis, widening downrange
  svxC.shard = new THREE.BoxGeometry(0.07, 0.16, 0.04);
  for (const g of [svxC.sph, svxC.sphHi, svxC.ring, svxC.plane, svxC.beam, svxC.cone, svxC.shard]) g.userData.shared = true;
  svxC.up = new THREE.Vector3(0, 1, 0);
  svxC.v0 = new THREE.Vector3();
  svxC.v1 = new THREE.Vector3();
  svxC.v2 = new THREE.Vector3();
  svxC.m4 = new THREE.Matrix4();
}
function svxTexBoltF() { // jagged vertical lightning, white core on transparent blue (tints via material color)
  if (svxC.texBolt) return svxC.texBolt;
  const c = document.createElement("canvas"); c.width = 128; c.height = 512; const g = c.getContext("2d");
  g.clearRect(0, 0, 128, 512);
  const bolt = (x0, w, a) => {
    g.strokeStyle = "rgba(255,255,255," + a + ")"; g.lineWidth = w; g.lineCap = "round"; g.beginPath();
    let x = x0, y = 0; g.moveTo(x, y);
    while (y < 512) { y += 24 + Math.random() * 30; x = Math.max(8, Math.min(120, x + (Math.random() - 0.5) * 56)); g.lineTo(x, y); }
    g.stroke();
  };
  for (let i = 0; i < 4; i++) { bolt(25 + i * 26, 5, 0.2); bolt(25 + i * 26, 2, 0.9); }
  svxC.texBolt = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) svxC.texBolt.colorSpace = THREE.SRGBColorSpace;
  svxC.texBolt.wrapS = svxC.texBolt.wrapT = THREE.RepeatWrapping;
  return svxC.texBolt;
}
function svxTexWisp() { // radial curved wisps: flowing electric curl, not straight bolts or flat rings
  if (svxC.texWisp) return svxC.texWisp;
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d");
  g.clearRect(0, 0, 256, 256);
  const wisp = (a0, curl, len, w, a) => {
    g.strokeStyle = "rgba(255,255,255," + a + ")"; g.lineWidth = w; g.lineCap = "round"; g.beginPath();
    let r = 14, th = a0, x = 128 + Math.cos(th) * r, y = 128 + Math.sin(th) * r;
    g.moveTo(x, y);
    while (r < len) {
      r += 8 + Math.random() * 10; th += curl * (0.7 + Math.random() * 0.6);
      x = 128 + Math.cos(th) * r + (Math.random() - 0.5) * 7; y = 128 + Math.sin(th) * r + (Math.random() - 0.5) * 7;
      g.lineTo(x, y);
    }
    g.stroke();
  };
  for (let i = 0; i < 7; i++) {
    const a0 = i * 0.897 + Math.random() * 0.5, curl = 0.05 + Math.random() * 0.06, len = 92 + Math.random() * 26;
    wisp(a0, curl, len, 7, 0.16); wisp(a0, curl, len, 2.5, 0.85);
  }
  svxC.texWisp = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) svxC.texWisp.colorSpace = THREE.SRGBColorSpace;
  return svxC.texWisp;
}
function svxTexBoltFat() { // one fat central jagged bolt: reads at beam scale, unlike the thin 4-bolt texture
  if (svxC.texBoltF) return svxC.texBoltF;
  const c = document.createElement("canvas"); c.width = 128; c.height = 512; const g = c.getContext("2d");
  g.clearRect(0, 0, 128, 512);
  const bolt = (w, a) => {
    g.strokeStyle = "rgba(255,255,255," + a + ")"; g.lineWidth = w; g.lineCap = "round"; g.beginPath();
    let x = 64, y = 0; g.moveTo(x, y);
    while (y < 512) { y += 20 + Math.random() * 26; x = Math.max(14, Math.min(114, x + (Math.random() - 0.5) * 70)); g.lineTo(x, y); }
    g.stroke();
  };
  bolt(26, 0.22); bolt(12, 0.5); bolt(5, 0.95);
  svxC.texBoltF = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) svxC.texBoltF.colorSpace = THREE.SRGBColorSpace;
  svxC.texBoltF.wrapS = svxC.texBoltF.wrapT = THREE.RepeatWrapping;
  return svxC.texBoltF;
}
function svxTexDotsF() { // concentric dashed sonar rings + radial dot grid
  if (svxC.texDots) return svxC.texDots;
  const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d");
  g.clearRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 3; g.setLineDash([10, 14]);
  for (let r = 60; r <= 250; r += 48) { g.beginPath(); g.arc(256, 256, r, 0, 6.2832); g.stroke(); }
  g.setLineDash([]);
  g.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; for (let r = 84; r <= 250; r += 96) { g.beginPath(); g.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 3, 0, 6.2832); g.fill(); } }
  svxC.texDots = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) svxC.texDots.colorSpace = THREE.SRGBColorSpace;
  return svxC.texDots;
}
// pooled one-shot part: grows 0.5 -> 0.5+g over t seconds while fading out (jFx semantics); self-cleaning
function svxPart(geo, mat, p, t, g) {
  const m = jM(geo, mat);
  m.position.copy(p);
  m.raycast = () => {};
  const f = jFx(m, t);
  if (g) f.g = g;
  return m;
}
// a texture clone shares the original's Source (one GL texture), but three r149's Texture.copy() ends with needsUpdate = true,
// which bumps the shared Source's version: the whole image was uploaded again on the clone's first draw - every new pooled
// material (a 512 x 512 upload on an enemy Sova's Recon pulse mid-match; Harbor's foam per cast the same). The clone keeps
// its own version (> 0), the Source's is put back: same pixels, already on the GPU.
function svxMatTex(key, tex, col, op, repY) {
  return jMat(key, () => {
    const v = tex.source.version, t = tex.clone(); t.source.version = v; if (repY) t.repeat.set(1, repY);
    return new THREE.MeshBasicMaterial({ map: t, color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
  });
}
function svxMatTexN(key, tex, col, op, repY) {
  return jMat(key, () => {
    const v = tex.source.version, t = tex.clone(); t.source.version = v; if (repY) t.repeat.set(1, repY);
    return new THREE.MeshBasicMaterial({ map: t, color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
  });
}
function svxMatShell(key, col, op, front) {
  return jMat(key, () => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: front ? THREE.FrontSide : THREE.DoubleSide, fog: false, toneMapped: false }));
}

// ---- procedural plasma shaders (soft flowing energy, no plane-ribbon or disc artifacts) ----
const svxGLSLnoise = "float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}\n";
const svxVert = "varying vec2 vUv;\nvoid main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
function svxMatPlasmaBall(col, hot) { // soft swirling electric orb: wisps curl around a hot core
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uOp: { value: 1 }, uCol: { value: new THREE.Color(col) }, uHot: { value: new THREE.Color(hot) } },
    vertexShader: svxVert,
    fragmentShader: svxGLSLnoise + "uniform float uT,uOp;uniform vec3 uCol,uHot;varying vec2 vUv;\nvoid main(){\nvec2 p=vUv*2.0-1.0;float r=length(p);if(r>1.0)discard;\nfloat ang=atan(p.y,p.x);\nfloat sw=noise(vec2(ang*2.5+uT*0.7,r*3.0-uT*1.4))+0.5*noise(vec2(ang*5.0-uT*1.1,r*6.0+uT*0.9));\nfloat wisp=smoothstep(0.42,1.0,sw)*(1.0-r);\nfloat core=exp(-r*7.0)*0.4;\nfloat body=(1.0-r)*(1.0-r)*0.15;\nfloat rim=smoothstep(0.72,0.9,r)*(1.0-smoothstep(0.9,1.0,r))*(0.28+0.55*sw);\nvec3 col=uCol*(body+wisp*2.3+rim*0.9)+uHot*core;\nfloat a=clamp(body+wisp+rim+core,0.0,1.0)*uOp*(1.0-smoothstep(0.88,1.0,r));\ngl_FragColor=vec4(col*a,a);\n}",
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
}
function svxMatPlasmaCone(col, hot, additive) { // flowing energy along the cone length, alpha-faded rims (no cap circles)
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uOp: { value: 1 }, uCol: { value: new THREE.Color(col) }, uHot: { value: new THREE.Color(hot) } },
    vertexShader: svxVert,
    fragmentShader: svxGLSLnoise + "uniform float uT,uOp;uniform vec3 uCol,uHot;varying vec2 vUv;\nvoid main(){\nfloat along=vUv.y,around=vUv.x;\nfloat n1=noise(vec2(around*9.0,along*22.0-uT*7.0));\nfloat n2=noise(vec2(around*3.0+7.0,along*8.0-uT*3.5));\nfloat e=pow(n1*0.65+n2*0.55,1.8)*1.9;\nfloat ends=smoothstep(0.0,0.14,along)*(1.0-smoothstep(0.7,1.0,along));\nfloat a=(0.10+e*0.5)*ends*uOp;\nvec3 col=mix(uCol,uHot,clamp(e,0.0,1.0));\ngl_FragColor=vec4(col*a,a);\n}",
    transparent: true, depthWrite: false, blending: additive === false ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
}
function svxMatBolt(seed, additive, amp, sway) { // jagged animated lightning path down a strip (uv.y = along the bolt)
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uOp: { value: 1 }, uSeed: { value: seed }, uAdd: { value: additive ? 1 : 0 }, uAmp: { value: amp || 0.3 }, uSway: { value: sway || 0 } },
    vertexShader: "uniform float uT,uSeed,uSway;varying vec2 vUv;\nvoid main(){\nvUv=uv;\nvec3 p=position;\nfloat v=uv.y;\np.x+=(sin(v*7.0+uSeed*37.0)+0.6*sin(v*13.0+uSeed*11.0+uT*3.0))*uSway*(0.25+0.75*v);\ngl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);\n}",
    fragmentShader: "uniform float uT,uOp,uSeed,uAdd,uAmp;varying vec2 vUv;\nfloat h1(float n){return fract(sin(n*127.1+uSeed*311.7)*43758.5453);}\nvoid main(){\nfloat v=vUv.y,u=vUv.x;\nfloat seg=floor(v*9.0),f=fract(v*9.0);f=f*f*(3.0-2.0*f);\nfloat drift=floor(uT*16.0);\nfloat xc=0.5+uAmp*(mix(h1(seg+drift),h1(seg+1.0+drift),f)-0.5)+uAmp*0.4*(h1(seg*3.7+drift*1.3)-0.5);\nfloat d=abs(u-xc);\nfloat core=(1.0-smoothstep(0.02,0.075,d));\nfloat glow=exp(-d*5.5)*0.55;\nfloat ends=smoothstep(0.0,0.04,v)*(1.0-smoothstep(0.88,1.0,v))*smoothstep(0.0,0.14,u)*(1.0-smoothstep(0.86,1.0,u));\nfloat flick=0.72+0.28*sin(uT*60.0+uSeed*47.0+v*30.0);\nfloat a=(core+glow)*ends*flick;\nif(uAdd>0.5){vec3 col=mix(vec3(0.2,0.5,1.0),vec3(1.0),core*0.3);gl_FragColor=vec4(col*a*uOp*0.6,a*uOp*0.85);}else{gl_FragColor=vec4(vec3(0.13,0.40,0.95)*(0.5+0.5*core),a*uOp*0.75);}\n}",
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, fog: false,
  });
}
function svxOrient(m, axis) { // keep the strip's length (local Y) pinned to the beam axis; face the camera as well as that allows
  camera.getWorldPosition(svxC.v0).sub(m.position);
  if (svxC.v0.lengthSq() < 0.0001) return;
  const y = svxC.v2.copy(axis).normalize(); // length along the beam, always
  const x = svxC.v1.copy(y).cross(svxC.v0); // width perpendicular to beam and view
  if (x.lengthSq() < 0.001) x.copy(y).cross(svxC.up); // camera on the beam axis: any perpendicular
  if (x.lengthSq() < 0.001) x.set(1, 0, 0);
  x.normalize();
  const z = svxC.v0.copy(x).cross(y).normalize(); // plane normal: toward the camera as much as pinning allows
  svxC.m4.makeBasis(x, y, z);
  m.quaternion.setFromRotationMatrix(svxC.m4);
}
// Axial-billboard lightning strip from a along dir for len meters: dark base + additive glow pair,
// re-oriented around its axis each frame so it reads from any viewpoint at any distance.
function svxBoltStrip(a, dir, len, width, seed, life, amp, off, sway, fade) {
  const geo = new THREE.PlaneGeometry(width, len, 1, 24); geo.userData.svxOwn = 2;
  const center = a.clone().addScaledVector(dir, len / 2);
  if (off) { // sideways offset around the beam axis: end-on the strips read as spokes around the core
    const sd = new THREE.Vector3().crossVectors(dir, svxC.up);
    if (sd.lengthSq() < 0.1) sd.set(1, 0, 0); sd.normalize();
    const u2 = new THREE.Vector3().crossVectors(sd, dir).normalize();
    center.addScaledVector(sd, Math.cos(off.a) * off.r).addScaledVector(u2, Math.sin(off.a) * off.r);
  }
  for (let layer = 0; layer < 2; layer++) {
    const m = new THREE.Mesh(geo, svxMatBolt(seed, layer === 1, amp, sway)); m.material.userData.svxOwn = 1;
    m.position.copy(center);
    m.raycast = () => {};
    m.renderOrder = layer === 1 ? 4 : 3;
    svxOrient(m, dir);
    svxFxShader(m, m.material, life, layer === 1 ? 1.0 : 0.95, { axis: dir, fade: fade || 0 });
  }
}
// a bolt strip owns its geometry (shared by its 2 layers) and each layer its material: free them when the fx ends, or they
// stay on the GPU for the page's life (the shared svxC geometries / cached materials carry no svxOwn and are kept)
function svxDrop(m) { scene.remove(m); const g = m.geometry; if (g && g.userData.svxOwn && --g.userData.svxOwn <= 0) g.dispose();
  if (m.material && m.material.userData.svxOwn) m.material.dispose(); }
function svxFxShader(mesh, mat, life, op0, opts) { // register a shader/billboard fx on the anim lane
  opts = opts || {};
  if (svxC.anim.length > 48) { svxDrop(mesh); return; }
  scene.add(mesh);
  svxC.fxT0 = performance.now();
  svxC.anim.push({ fx: 1, m: mesh, mat, t0: svxC.fxT0, pt: svxC.fxT0, life: life * 1000 * (svxC.lifeScale || 1), op0, s: mesh.scale.x, grow: opts.grow || 0, fade: opts.fade || 0, bill: !!opts.bill, axis: opts.axis ? opts.axis.clone() : null });
  if (!svxC.raf) svxC.raf = requestAnimationFrame(svxAnimTick);
}
// ---- Shock Bolt: the blue-white electric sphere + rings + crackle (clip frames 7-10) ----
function svxShockBurst(p) {
  try {
    svxGeo();
    const P = p.isVector3 ? p : new THREE.Vector3(p.x, p.y, p.z);
    const ball = new THREE.Mesh(svxC.plane, svxMatPlasmaBall(0x3fb4ff, 0xe6f8ff));
    ball.scale.setScalar(9.2); ball.position.copy(P); ball.raycast = () => {}; ball.renderOrder = 3;
    ball.lookAt(camera.position);
    svxFxShader(ball, ball.material, 0.7, 1.0, { grow: 0.35, bill: true });
    const core = new THREE.Mesh(svxC.plane, svxMatPlasmaBall(0x7fd4ff, 0xffffff));
    core.scale.setScalar(3.8); core.position.copy(P); core.raycast = () => {}; core.renderOrder = 4;
    core.lookAt(camera.position);
    svxFxShader(core, core.material, 0.5, 0.95, { grow: 0.5, bill: true });
    const rgm = new THREE.MeshBasicMaterial({ color: 0x63ccff, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); rgm.userData.svxOwn = 1;
    const rg = new THREE.Mesh(svxC.ring, rgm); rg.scale.setScalar(4.8); rg.position.set(P.x, P.y - 0.55, P.z); rg.rotation.x = -Math.PI / 2; rg.raycast = () => {}; rg.renderOrder = 3;
    svxFxShader(rg, rgm, 0.55, 0.85, {});
    const rbm = new THREE.MeshBasicMaterial({ color: 0x9fe4ff, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); rbm.userData.svxOwn = 1;
    const rb = new THREE.Mesh(svxC.ring, rbm); rb.scale.setScalar(2.7); rb.position.copy(P); rb.raycast = () => {}; rb.renderOrder = 4; rb.lookAt(camera.position);
    svxFxShader(rb, rbm, 0.4, 0.75, {});
    svxBoltStrip(P, new THREE.Vector3(0, 1, 0), 5.2, 1.4, Math.random() * 90, 0.55, 0.55, null, 0.4, 0);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + Math.random() * 0.4, e = (Math.random() - 0.35) * 1.3, ce = Math.cos(e);
      const bd = new THREE.Vector3(Math.cos(a) * ce, Math.sin(e), Math.sin(a) * ce).normalize();
      svxBoltStrip(P, bd, 2.8 + Math.random() * 2.2, 0.7 + Math.random() * 0.5, Math.random() * 90, 0.55, 0.62, null, 0.36, 0);
    }
    svxShards(P, null, 22, 0xa8e8ff, 6.2, 0.75, 0);
  } catch (e) { xE(e); }
}
// ---- Recon Bolt: expanding blue sonar sphere with a dotted grid (enemy bolt: red-orange) ----
function svxReconPulse(p, en) {
  try {
    svxGeo();
    const P = p.isVector3 ? p : new THREE.Vector3(p.x, p.y, p.z), col = en ? 0xff5a2a : 0x3fb4ff, hotC = en ? 0xffd0b0 : 0xe6f8ff;
    const ball = new THREE.Mesh(svxC.plane, svxMatPlasmaBall(col, hotC));
    ball.scale.setScalar(7.4); ball.position.copy(P); ball.raycast = () => {}; ball.renderOrder = 4; ball.lookAt(camera.position);
    svxFxShader(ball, ball.material, 1.15, 1.0, { grow: 0.55, bill: true });
    const core = new THREE.Mesh(svxC.plane, svxMatPlasmaBall(en ? 0xff8a5a : 0x8fd8ff, 0xffffff));
    core.scale.setScalar(3.2); core.position.copy(P); core.raycast = () => {}; core.renderOrder = 5; core.lookAt(camera.position);
    svxFxShader(core, core.material, 0.75, 0.95, { grow: 0.4, bill: true });
    let gy = P.y;
    try { const g = groundAt(P.x, P.z, 0.05, P.y); if (Number.isFinite(g)) gy = g; } catch (e) {}
    // bright expanding sonar lattice shell
    const shm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, wireframe: true, fog: false, toneMapped: false }); shm.userData.svxOwn = 1;
    const sh = new THREE.Mesh(svxC.sphHi, shm); sh.scale.setScalar(7.5); sh.position.set(P.x, gy + 2.0, P.z); sh.raycast = () => {}; sh.renderOrder = 3;
    svxFxShader(sh, shm, 1.2, 0.22, { grow: 2.8 });
    // ground dot grid + crossed vertical grids
    const texD = svxTexDotsF();
    const mkGrid = (scale, rx, ry, op, key) => {
      const mm = svxMatTex(key, texD, col, op).clone(); mm.userData.svxOwn = 1;
      const m = new THREE.Mesh(svxC.plane, mm); m.scale.set(scale, scale, 1); m.position.set(P.x, gy + 0.18, P.z); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; m.raycast = () => {}; m.renderOrder = 3;
      svxFxShader(m, mm, 1.2, op, {});
    };
    mkGrid(56, -Math.PI / 2, 0, 0.55, "svxRcnG" + (en ? "E" : ""));
    mkGrid(52, 0, 0.35, 0.24, "svxRcnV0" + (en ? "E" : ""));
    mkGrid(52, 0, 0.35 + Math.PI / 2, 0.24, "svxRcnV1" + (en ? "E" : ""));
    // vertical searchlight beams rising around the pulse
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.2832 + 0.25, r = 2.4 + (i % 3) * 2.6;
      const bm = new THREE.MeshBasicMaterial({ color: i % 2 ? col : hotC, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }); bm.userData.svxOwn = 1;
      const b = new THREE.Mesh(svxC.beam, bm); b.scale.set(0.13, 11.5, 0.13); b.position.set(P.x + Math.cos(a) * r, gy + 5.6, P.z + Math.sin(a) * r); b.raycast = () => {}; b.renderOrder = 3;
      svxFxShader(b, bm, 1.0, 0.8, {});
      const hm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }); hm.userData.svxOwn = 1;
      const h = new THREE.Mesh(svxC.sph, hm); h.scale.setScalar(0.32); h.position.set(P.x + Math.cos(a) * r, gy + 0.25, P.z + Math.sin(a) * r); h.raycast = () => {}; h.renderOrder = 4;
      svxFxShader(h, hm, 0.8, 0.7, {});
    }
    // vertical scan fans around the bolt
    for (let i = 0; i < 2; i++) {
      const fm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); fm.userData.svxOwn = 1;
      const f = new THREE.Mesh(svxC.plane, fm); f.scale.set(12, 16, 1); f.position.set(P.x, gy + 7.5, P.z); f.rotation.y = i * Math.PI / 2 + 0.4; f.raycast = () => {}; f.renderOrder = 2;
      svxFxShader(f, fm, 0.95, 0.3, {});
    }
    svxShards(P, null, 16, en ? 0xffc0a0 : 0xbfe9ff, 5.5, 0.9, 0);
  } catch (e) { xE(e); }
}
// ---- Hunter's Fury: the huge wall-piercing lightning blast (66 m, XHFU.len; wiki/server) ----
function svxFuryBeam(o, d, hitPoint) {
  try {
    svxGeo();
    const L = 66, dir = svxC.v1.copy(d).normalize().clone();
    svxC.lastF = { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z], dl: Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z) };
    const start = o.clone().addScaledVector(dir, 1.7), end = o.clone().addScaledVector(dir, L), len = L - 1.7;
    const base = new THREE.Mesh(svxC.cone, svxMatPlasmaCone(0x2a7fe8, 0x8fd6ff, false));
    base.scale.set(0.34, 0.34, len); base.position.copy(start).addScaledVector(dir, len / 2); base.lookAt(end);
    base.raycast = () => {}; base.renderOrder = 2;
    svxFxShader(base, base.material, 1.1, 0.7, { fade: 1 });
    const cone = new THREE.Mesh(svxC.cone, svxMatPlasmaCone(0x2f9df0, 0xb8ecff, true));
    cone.scale.set(0.46, 0.46, len); cone.position.copy(start).addScaledVector(dir, len / 2); cone.lookAt(end);
    cone.raycast = () => {}; cone.renderOrder = 3;
    svxFxShader(cone, cone.material, 1.1, 0.9, { fade: 1 });
    const hotM = new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }); hotM.userData.svxOwn = 1;
    const hot = new THREE.Mesh(svxC.beam, hotM); hot.scale.set(0.95, 0.95, len - 0.4); hot.position.copy(start).addScaledVector(dir, (len - 0.4) / 2); hot.lookAt(end); hot.raycast = () => {}; hot.renderOrder = 4;
    svxFxShader(hot, hotM, 0.95, 0.9, { fade: 1 });
    const hot2M = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }); hot2M.userData.svxOwn = 1;
    const hot2 = new THREE.Mesh(svxC.beam, hot2M); hot2.scale.set(0.42, 0.42, len - 0.4); hot2.position.copy(start).addScaledVector(dir, (len - 0.4) / 2); hot2.lookAt(end); hot2.raycast = () => {}; hot2.renderOrder = 5;
    svxFxShader(hot2, hot2M, 0.65, 0.95, {});
    const flare = new THREE.Mesh(svxC.plane, svxMatPlasmaBall(0x4fb8f8, 0xffffff));
    flare.scale.setScalar(1.9); flare.position.copy(start.clone().addScaledVector(dir, 0.2)); flare.raycast = () => {}; flare.renderOrder = 5; flare.lookAt(camera.position);
    svxFxShader(flare, flare.material, 0.55, 0.95, { grow: 0.3, bill: true });
    for (let i = 0; i < 5; i++) {
      const tdir = dir.clone(); tdir.x += (Math.random() - 0.5) * 0.045; tdir.y += (Math.random() - 0.5) * 0.04; tdir.z += (Math.random() - 0.5) * 0.045; tdir.normalize();
      svxBoltStrip(start.clone().addScaledVector(dir, 0.25), tdir, 62, 2.2 + Math.random() * 1.1, Math.random() * 90, 1.1, 0.42, { a: i * 1.257 + Math.random() * 0.5, r: 0.32 + Math.random() * 0.42 }, 1.6, 1);
    }
    for (let i = 0; i < 4; i++) {
      const tdir = dir.clone(); tdir.x += (Math.random() - 0.5) * 0.03; tdir.y += (Math.random() - 0.5) * 0.03; tdir.z += (Math.random() - 0.5) * 0.03; tdir.normalize();
      svxBoltStrip(start.clone().addScaledVector(dir, 0.1), tdir, 48, 1.0 + Math.random() * 0.6, Math.random() * 90, 0.85, 0.3, { a: Math.random() * 6.28, r: 0.2 + Math.random() * 0.28 }, 1.2, 1);
    }
    svxShards(start, dir, 16, 0x8fd8ff, 3.8, 0.9, 30);
  } catch (e) { window.__svxErr = "fury: " + String(e && e.stack || e).slice(0, 300); xE(e); }
}
// ---- Owl Drone: the blue hologram flash as it leaves the gauntlet ----
function svxOwlLaunch(p, d) {
  try {
    svxGeo();
    const fw = svxC.v1.copy(d).normalize().clone(), rt = new THREE.Vector3().crossVectors(fw, svxC.up).normalize();
    const at = new THREE.Vector3().copy(p).addScaledVector(fw, 3.2).addScaledVector(rt, 0.25); at.y -= 0.4;
    const grp = new THREE.Group(); grp.position.copy(at); grp.lookAt(at.clone().add(fw)); grp.scale.setScalar(0.66);
    const mk = (geo, col, op, sx, sy, sz, x, y, z, rx, ry, rz, add) => { const mm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: add === false ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); const m = new THREE.Mesh(geo, mm); m.scale.set(sx, sy, sz); m.position.set(x, y, z); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz; m.raycast = () => {}; grp.add(m); return m; };
    // owl drone body: white-blue shell, dark visor band, cyan eyes, gold beak, swept wings, thruster
    mk(svxC.sph, 0xb6d8f2, 0.92, 0.34, 0.28, 0.52, 0, 0, 0, 0, 0, 0, false);
    mk(svxC.sph, 0x3f8fd8, 0.85, 0.37, 0.13, 0.34, 0, 0.1, 0.08, 0, 0, 0, false);
    mk(svxC.sph, 0xcfe6fa, 0.95, 0.28, 0.25, 0.27, 0, 0.06, 0.4, 0, 0, 0, false);
    mk(svxC.sph, 0x1c4f8c, 0.85, 0.29, 0.085, 0.12, 0, 0.1, 0.58, 0, 0, 0, false);
    for (const sx of [-1, 1]) {
      mk(svxC.sph, 0x8ff4ff, 1, 0.075, 0.075, 0.06, sx * 0.13, 0.1, 0.62, 0, 0, 0, true);
      mk(svxC.sph, 0xffffff, 1, 0.032, 0.032, 0.03, sx * 0.13, 0.1, 0.655, 0, 0, 0, true);
      mk(svxC.cone, 0x3f8de0, 0.88, 0.44, 0.09, 0.34, sx * 0.52, 0.08, -0.04, 0, sx * -0.35, sx * -0.28, false);
      mk(svxC.cone, 0xd8ecff, 0.92, 0.2, 0.42, 0.12, sx * 0.74, 0.18, 0.02, 0.25, sx * -0.4, sx * -0.9, false);
      mk(svxC.cone, 0x2f7fd0, 0.85, 0.1, 0.28, 0.09, sx * 0.2, -0.24, 0.06, 0, 0, 0, false);
    }
    mk(svxC.cone, 0xffc84a, 0.98, 0.085, 0.24, 0.085, 0, 0.02, 0.72, Math.PI / 2, 0, 0, false);
    mk(svxC.cone, 0xbfe0ff, 0.85, 0.14, 0.32, 0.08, 0, 0.16, -0.28, -0.65, 0, 0, false);
    mk(svxC.sph, 0xbfe9ff, 0.55, 0.11, 0.08, 0.08, 0, -0.02, -0.55, 0, 0, 0, true);
    mk(svxC.sph, 0x7fd4ff, 0.3, 0.17, 0.14, 0.15, 0, -0.02, -0.58, 0, 0, 0, true);
    // forward scan fan planes
    const fanM = new THREE.MeshBasicMaterial({ color: 0x9fe4ff, transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
    for (const rz of [0, 0.95, -0.95]) { const f = new THREE.Mesh(svxC.plane, fanM); f.scale.set(0.42, 2.4, 1); f.position.set(0, 0.02, 1.55); f.rotation.x = -Math.PI / 2 + 0.12; f.rotation.z = rz * 0.8; f.raycast = () => {}; f.renderOrder = 4; grp.add(f); }
    scene.add(grp);
    const rootM = new THREE.MeshBasicMaterial({ color: 0xd8ecff, transparent: true, opacity: 0.01, depthWrite: false }); rootM.userData.svxOwn = 1;
    const root = new THREE.Mesh(svxC.sph, rootM); root.scale.setScalar(0.01); root.raycast = () => {}; grp.add(root);
    const holder = (function () { const h = new THREE.Mesh(svxC.plane, svxMatPlasmaBall(0x7fd4ff, 0xffffff)); h.visible = false; return h; })();
    svxFxShader(holder, holder.material, 0.001, 0.0, { bill: true });
    svxC.anim.push({ fx: 1, m: grp, mat: rootM, t0: performance.now(), pt: performance.now(), life: 1600 * (svxC.lifeScale || 1), op0: 0, s: 1, grow: 0, fade: 0, bill: false, axis: null, isGroup: true });
    if (!svxC.raf) svxC.raf = requestAnimationFrame(svxAnimTick);
    const ringM = new THREE.MeshBasicMaterial({ color: 0x63ccff, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); ringM.userData.svxOwn = 1;
    const ring = new THREE.Mesh(svxC.ring, ringM); ring.scale.setScalar(1.15); ring.position.copy(at).addScaledVector(fw, 0.55); ring.raycast = () => {}; ring.renderOrder = 3; ring.lookAt(camera.position);
    svxFxShader(ring, ringM, 0.9, 0.8, { grow: 0.8, bill: true });
    const core = new THREE.Mesh(svxC.plane, svxMatPlasmaBall(0x4fb8f8, 0xeaffff)); core.scale.setScalar(0.85); core.position.copy(at).addScaledVector(fw, 0.1); core.raycast = () => {}; core.renderOrder = 4; core.lookAt(camera.position);
    svxFxShader(core, core.material, 0.8, 0.4, { grow: 0.45, bill: true });
    svxShards(at.clone().addScaledVector(fw, 0.6), fw, 12, 0x9fe4ff, 2.6, 0.9, 22);
  } catch (e) { xE(e); }
}
// ---- bolt / dart in flight: a glowing orb with a rune ring, as the clips (kids of the caller's jBolt mesh) ----
function svxBoltFlight(m, kind) {
  try {
    svxGeo();
    const col = kind === "shock" ? 0x4fc3ff : kind === "dart" ? 0x5fd0ff : 0x35c0f0;
    const gm = svxMatShell("svxBoltGlow" + kind, col, 0.95);
    const glow = new THREE.Mesh(svxC.sph, gm);
    glow.scale.setScalar(0.24); glow.raycast = () => {}; glow.renderOrder = 2;
    const hm = svxMatShell("svxBoltHot" + kind, 0xffffff, 1); hm.userData.svxOwn = 0;
    const hot = new THREE.Mesh(svxC.sph, hm);
    hot.scale.setScalar(0.11); hot.raycast = () => {}; hot.renderOrder = 3;
    const ring = new THREE.Mesh(svxC.ring, svxMatShell("svxBoltRing" + kind, col, 0.9));
    ring.scale.setScalar(0.78); ring.raycast = () => {}; ring.renderOrder = 2;
    m.add(glow); m.add(hot); m.add(ring); ring.lookAt(camera.position);
    m.userData.kids = (m.userData.kids || []).concat([glow, hot, ring]); // jRel strips kids when the bolt lands
  } catch (e) { xE(e); }
}
// ---- bow viewmodel: nock glow + charge ring (integrator drives setCharge with XABT.bolt.pw) ----
function svxBowAttach(viewmodelGroup) {
  svxGeo();
  const grp = new THREE.Group(); grp.name = "svx-bow";
  const nock = new THREE.Mesh(svxC.sph, svxMatShell("svxBowNock", 0x7fd8ff, 0.9));
  nock.scale.setScalar(0.05); nock.raycast = () => {}; nock.renderOrder = 12;
  const ring = new THREE.Mesh(svxC.ring, svxMatShell("svxBowRing", 0x9fe4ff, 0.8));
  ring.scale.setScalar(0.1); ring.visible = false; ring.raycast = () => {}; ring.renderOrder = 12;
  grp.add(nock); grp.add(ring);
  (viewmodelGroup || scene).add(grp);
  return {
    g: grp,
    setCharge(p) { // 0..1 bow charge: the rune ring tightens and brightens as the clip's charge circles
      const on = p > 0.02;
      ring.visible = on;
      if (on) { ring.scale.setScalar(0.16 - 0.07 * p); ring.material.opacity = 0.35 + 0.55 * p; }
      nock.scale.setScalar(0.04 + 0.04 * p);
    },
  };
}
// ---- orange reveal outline of the clips (swap for the red rvMat; BackSide shell over body+head) ----
const svxRvMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false, side: THREE.BackSide });
// ---- bounded rAF shards (sparks / floating charge shards); shared materials, scale-fade, hard cap ----
function svxShards(p, dir, n, col, spd, life, spread) {
  svxGeo();
  if (svxC.anim.length > 48) return; // bounded: never pile up across bursts
  const mat = svxMatShell("svxShard" + col, col, 0.55);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(svxC.shard, mat);
    m.raycast = () => {};
    const along = dir ? 4 + Math.random() * spread : 0;
    m.position.set(
      p.x + (dir ? dir.x * along : 0) + (Math.random() - 0.5) * (dir ? 2.4 : 0.4),
      Math.max(0.1, p.y + (dir ? dir.y * along : 0) + (Math.random() - 0.5) * 2.2),
      p.z + (dir ? dir.z * along : 0) + (Math.random() - 0.5) * (dir ? 2.4 : 0.4));
    const a = Math.random() * 6.2832, up = dir ? 1.1 : 0.5;
    scene.add(m);
    svxC.fxT0 = performance.now();
    svxC.anim.push({ m, t0: svxC.fxT0, pt: svxC.fxT0, life: life * 1000 * (svxC.lifeScale || 1), s: 0.5 + Math.random() * 0.5,
      v: new THREE.Vector3(Math.cos(a) * spd * (dir ? 0.25 : 1), up * (0.6 + Math.random()), Math.sin(a) * spd * (dir ? 0.25 : 1)),
      rx: (Math.random() - 0.5) * 2.4, ry: (Math.random() - 0.5) * 2.4 });
  }
  if (!svxC.raf) svxC.raf = requestAnimationFrame(svxAnimTick);
}
function svxAnimTick() {
  const A = svxC.anim;
  if (!A.length) { svxC.raf = 0; return; }
  svxC.raf = requestAnimationFrame(svxAnimTick);
  const now = performance.now();
  for (let i = A.length - 1; i >= 0; i--) {
    const s = A[i], u = (now - s.t0) / s.life;
    if (u >= 1) { if (s.isGroup) { scene.remove(s.m); if (s.mat && s.mat.userData && s.mat.userData.svxOwn) s.mat.dispose(); } else svxDrop(s.m); A.splice(i, 1); continue; }
    const dt = Math.min(0.1, (now - s.pt) / 1000); s.pt = now;
    if (s.fx) { // shader / fade lane: no velocity, no gravity
      if (s.mat.uniforms) { s.mat.uniforms.uT.value += dt; let f; if (s.fade === 1) { const r = u < 0.15 ? u / 0.15 : 1; const dec = u < 0.78 ? 1 : 1 - (u - 0.78) / 0.22; f = r * dec; } else if (s.fade === 2) { f = u < 0.72 ? 1 : Math.pow(1 - (u - 0.72) / 0.28, 1.5); } else { f = Math.pow(1 - u, 1.5); } s.mat.uniforms.uOp.value = s.op0 * f; }
      else s.mat.opacity = s.op0 * (1 - u);
      if (s.isGroup) { if (u > 0.78) s.m.scale.setScalar(Math.max(0.01, 1 - (u - 0.78) / 0.22)); continue; }
      if (s.bill) s.m.lookAt(camera.position);
      if (s.axis) svxOrient(s.m, s.axis);
      if (s.grow) s.m.scale.setScalar(s.s * (1 + s.grow * u));
      continue;
    }
    s.m.position.addScaledVector(s.v, dt);
    s.v.y -= 2.5 * dt; // sparks sink a little
    s.m.rotation.x += s.rx; s.m.rotation.y += s.ry;
    s.m.scale.setScalar(s.s * (1 - u * 0.7));
  }
}
function svxSetLifeScale(x) { svxC.lifeScale = Math.max(0.1, +x || 1); }
function svxFxAge() { return svxC.fxT0 ? Math.round(performance.now() - svxC.fxT0) : -1; }
function svxAnimN() { return svxC.anim.length + (window.__svxErr ? " ERR " + window.__svxErr : ""); }
function svxDumpEnds() {
  const out = [];
  for (const s of svxC.anim) {
    if (!s.axis) continue;
    s.m.updateMatrixWorld(true);
    const a = s.m.localToWorld(new THREE.Vector3(0, -31, 0));
    const b = s.m.localToWorld(new THREE.Vector3(0, 31, 0));
    out.push([a, b].map(v => v.toArray().map(n => +n.toFixed(1)).join(",")).join(" -> "));
  }
  return out.join(" ;; ");
}
function svxDump() {
  if (svxC.lastF) return JSON.stringify(svxC.lastF);
  return svxC.anim.map(s => {
    const m = s.m;
    return [m.geometry && m.geometry.type, m.position.toArray().map(v => +v.toFixed(1)).join(","), "s" + m.scale.x.toFixed(2), "op" + (m.material.uniforms ? m.material.uniforms.uOp.value : m.material.opacity).toFixed(2), "vis" + m.visible, "par" + (m.parent === scene)].join("|");
  }).join(" ;; ");
}
// ---- END SOVA FX ----
