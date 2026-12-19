import * as THREE from 'three';

const TAU = Math.PI * 2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function paintVerts(geo, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position, n = pos.count;
  const arr = new Float32Array(n * 3); const c = new THREE.Color();
  for (let i = 0; i < n; i++) { fn(pos.getX(i), pos.getY(i), pos.getZ(i), c, i); arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

function paintFaces(geo, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position, n = pos.count;
  const arr = new Float32Array(n * 3); const c = new THREE.Color();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), cen = new THREE.Vector3(), nrm = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); d.fromBufferAttribute(pos, i + 2);
    cen.copy(a).add(b).add(d).multiplyScalar(1 / 3);
    e1.copy(b).sub(a); e2.copy(d).sub(a); nrm.copy(e1).cross(e2).normalize();
    fn(cen, nrm, c, i / 3);
    for (let k = 0; k < 3; k++) { arr[(i + k) * 3] = c.r; arr[(i + k) * 3 + 1] = c.g; arr[(i + k) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

const unlit = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...o });
const lit = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...o });

function glowSphere(r, c0, c1, ws = 14, hs = 10, pow = 2.2) {
  const g = new THREE.SphereGeometry(r, ws, hs);
  return paintVerts(g, (x, y, z, c) => { c.set(c0).lerp(new THREE.Color(c1), Math.pow(Math.min(1, Math.hypot(x, y, z) / r), pow)); });
}

// soft petal along +Y, base at origin, flattened along Z
function petalGeo(len, wid, flat = 0.32, seg = 8) {
  const prof = [[0.04, 0], [0.62, 0.10], [1.0, 0.32], [0.84, 0.56], [0.50, 0.78], [0.18, 0.93], [0.0, 1.0]];
  const pts = prof.map(([r, y]) => new THREE.Vector2(r * wid, y * len));
  const g = new THREE.LatheGeometry(pts, seg);
  g.scale(1, 1, flat);
  return paintVerts(g, (x, y, z, c) => { c.set(0x5a1c96).lerp(new THREE.Color(0x0f041a), Math.min(1, Math.abs(y) / len)); });
}

function petalMat(emissive = 0x2a0950, ei = 0.38, color = 0xffffff) {
  return new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, roughness: 0.9, metalness: 0.0, vertexColors: true, side: THREE.DoubleSide, flatShading: true });
}

// ring of petals around the Z axis, facing +Z (viewer side)
function lotus(parent, mat, { n = 9, r0 = 0.10, len = 0.30, wid = 0.085, flat = 0.3, tilt = 0.35, phase = 0, z = -0.03, seg = 7, sizeJit = 0.18 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = phase + i * TAU / n;
    const k = 1 + sizeJit * (Math.sin(i * 2.3 + phase * 3) * 0.5 + 0.5);
    const p = new THREE.Mesh(petalGeo(len * k, wid * (1 + 0.12 * Math.cos(i * 1.7)), flat, seg), mat);
    const holder = new THREE.Group();
    holder.rotation.z = -a;                 // local +Y -> radial direction (sin a, cos a, 0)
    p.position.set(0, r0, z);
    p.rotation.x = tilt;                    // lean tip toward +Z
    holder.add(p); parent.add(holder);
  }
}

// ribbon along a Catmull-Rom curve, width & colour from t
function ribbon(pts, widthFn, colorFn, segs = 20, planeUp = V3(0, 0, 1)) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const positions = [], colors = [], indices = [];
  const tang = new THREE.Vector3(), sideV = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; curve.getPoint(t, p); curve.getTangent(t, tang);
    sideV.crossVectors(tang, planeUp); if (sideV.lengthSq() < 1e-6) sideV.set(1, 0, 0); sideV.normalize();
    const w = widthFn(t); colorFn(t, c);
    positions.push(p.x - sideV.x * w, p.y - sideV.y * w, p.z - sideV.z * w, p.x + sideV.x * w, p.y + sideV.y * w, p.z + sideV.z * w);
    colors.push(c.r, c.g, c.b, c.r, c.g, c.b);
    if (i < segs) { const a = i * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

function tube(pts, r, color, segs = 14, rad = 5) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(curve, segs, r, rad, false);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, toneMapped: false }));
}

function halo(parent, r, color, opacity = 0.12) {
  // kept as a hook; translucent bubble shells read as flat discs in a GLB viewer, so nothing is added
  return new THREE.Object3D();
}

function ring(parent, r, t, color, rot = [0, 0, 0], arc = TAU, opacity = 1) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 6, 40, arc), new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: opacity < 1, opacity }));
  m.rotation.set(rot[0], rot[1], rot[2]); parent.add(m); return m;
}

function spike(parent, r, h, color, pos, rot) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  m.position.set(...pos); m.rotation.set(...rot); parent.add(m); return m;
}

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function recenter(root) {
  const inner = new THREE.Group(); inner.name = root.name + '-geo';
  while (root.children.length) inner.add(root.children[0]);
  root.add(inner);
  inner.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(inner); const c = b.getCenter(new THREE.Vector3());
  inner.position.sub(c);
  return inner;
}

// =====================================================================
// REYNA — LEER (C): floating magenta eye orb wrapped in dark violet smoke
// =====================================================================
function leerTex() {
  return canvasTex(512, 256, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a0740'); gr.addColorStop(0.38, '#8f1898'); gr.addColorStop(0.5, '#ff3fce'); gr.addColorStop(0.62, '#8f1898'); gr.addColorStop(1, '#2a0740');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 40; i++) {
      x.fillStyle = `rgba(${50 + r() * 60 | 0},${r() * 16 | 0},${80 + r() * 70 | 0},0.2)`;
      x.beginPath(); x.ellipse(r() * w, r() * h, 10 + r() * 24, 6 + r() * 14, r() * 3, 0, TAU); x.fill();
    }
    x.save(); x.translate(w / 2, h / 2);
    // outer hot ring
    x.strokeStyle = '#ffd0f6'; x.lineWidth = 5; x.beginPath(); x.ellipse(0, 0, 60, 54, 0, 0, TAU); x.stroke();
    // bright iris disc
    let g2 = x.createRadialGradient(0, 0, 2, 0, 0, 56); g2.addColorStop(0, '#fff4fe'); g2.addColorStop(0.4, '#ff8ae8'); g2.addColorStop(1, '#ff2cc4');
    x.fillStyle = g2; x.beginPath(); x.ellipse(0, 0, 54, 48, 0, 0, TAU); x.fill();
    // dark almond eye
    x.fillStyle = '#22052f'; x.beginPath(); x.ellipse(0, 0, 42, 24, 0, 0, TAU); x.fill();
    // iris
    g2 = x.createRadialGradient(-5, 0, 1, 0, 0, 26); g2.addColorStop(0, '#ffe0fb'); g2.addColorStop(0.5, '#ff55da'); g2.addColorStop(1, '#c0189e');
    x.fillStyle = g2; x.beginPath(); x.ellipse(-6, 0, 25, 21, 0, 0, TAU); x.fill();
    // slit pupil
    x.fillStyle = '#180224'; x.beginPath(); x.ellipse(-6, 0, 6, 20, 0, 0, TAU); x.fill();
    x.restore();
  });
}

function buildLeer() {
  const root = new THREE.Group(); root.name = 'leer';
  // eyeball with painted iris (u=0.5 faces +X in SphereGeometry; turn that to +Z)
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ map: leerTex(), toneMapped: false }));
  eye.rotation.y = -Math.PI / 2; root.add(eye);
  // white-hot glow just in front of the iris
  const core = new THREE.Mesh(glowSphere(0.06, 0xfff0fd, 0xff4fd4, 12, 8), unlit({ transparent: true, opacity: 0.55, depthWrite: false })); core.position.z = 0.085; root.add(core);
  // magenta rings around the eye
  const r1 = ring(root, 0.175, 0.016, 0xff6ae0, [0, 0, 0]); r1.position.z = 0.05;
  const r2 = ring(root, 0.215, 0.007, 0xd23cff, [0.3, 0.22, 0.0]); r2.position.z = -0.01;
  const r3 = ring(root, 0.255, 0.006, 0xff5ad6, [-0.3, -0.15, 0.5], 4.4, 0.85); r3.position.z = -0.02;
  // dark violet smoke petals wrapping the orb (outer flare, inner cup)
  const pm = petalMat();
  lotus(root, pm, { n: 8, r0: 0.115, len: 0.27, wid: 0.052, flat: 0.18, tilt: 0.22, phase: 0.2, z: -0.075, sizeJit: 0.45 });
  lotus(root, pm.clone(), { n: 6, r0: 0.11, len: 0.19, wid: 0.055, flat: 0.2, tilt: -0.55, phase: 0.55, z: -0.085, sizeJit: 0.35 });
  // magenta wisps / flares
  const r = rng(11);
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 7 + 0.3; const rr = 0.25 + r() * 0.09;
    spike(root, 0.010 + r() * 0.007, 0.13 + r() * 0.15, i % 3 === 0 ? 0xc23cff : 0xff5fd8,
      [Math.sin(a) * rr, Math.cos(a) * rr, -0.03 + r() * 0.04], [0.5 + r() * 0.35, 0, -a + (r() - 0.5) * 0.4]);
  }
  // floating dark smoke blobs
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 7 + 0.9; const rr = 0.36 + r() * 0.08;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03 + r() * 0.02, 0), lit(0x2a0c44, { roughness: 0.95, emissive: 0x2c0a50, emissiveIntensity: 0.3, flatShading: true }));
    b.position.set(Math.sin(a) * rr, Math.cos(a) * rr, -0.10 + (r() - 0.5) * 0.1); b.rotation.set(r() * 3, r() * 3, 0); root.add(b);
  }
  halo(root, 0.42, 0xff3fd0, 0.05);
  halo(root, 0.26, 0xff58d8, 0.06);
  return { root };
}

// =====================================================================
// REYNA — DEVOUR (Q): bright magenta soul orb with tether tendrils below
// =====================================================================
function buildDevour() {
  const root = new THREE.Group(); root.name = 'devour';
  // bright core
  const core = new THREE.Mesh(glowSphere(0.105, 0xffeeff, 0xff36c8, 18, 12), unlit()); root.add(core);
  // inner shell, half transparent magenta
  const shell = new THREE.Mesh(glowSphere(0.15, 0xff7ae6, 0x8a1cc0, 12, 8), unlit({ transparent: true, opacity: 0.38, depthWrite: false }));
  root.add(shell);
  // dark violet petals cupping the back and top
  const pm = petalMat();
  lotus(root, pm, { n: 7, r0: 0.075, len: 0.22, wid: 0.07, flat: 0.22, tilt: -0.8, phase: 0.25, z: -0.03, sizeJit: 0.35 });
  // orbiting rings
  ring(root, 0.175, 0.012, 0xff62dc, [1.35, 0.0, 0.15]);
  ring(root, 0.215, 0.006, 0xb64cff, [1.15, 0.35, 0.5], 4.6, 0.9);
  // soul tendrils trailing down in a tight braided rope
  const r = rng(23);
  const cols = [0xffa2f0, 0xff3fce, 0x9a2ae0, 0x3a0d66];
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + 0.4;
    const pts = [
      V3(Math.sin(a) * 0.018, -0.09, Math.cos(a) * 0.018),
      V3(Math.sin(a + 0.6) * 0.036, -0.22, Math.cos(a + 0.6) * 0.036),
      V3(Math.sin(a + 1.3) * 0.044, -0.36, Math.cos(a + 1.3) * 0.044),
      V3(Math.sin(a + 2.0) * 0.036, -0.50 - r() * 0.05, Math.cos(a + 2.0) * 0.036),
      V3(Math.sin(a + 2.7) * 0.024, -0.62 - r() * 0.08, Math.cos(a + 2.7) * 0.024),
    ];
    const g = ribbon(pts, t => (0.006 + 0.013 * Math.sin(Math.min(1, t * 3.0) * Math.PI * 0.5)) * (1 - t * 0.8), (t, c) => {
      if (t < 0.25) c.set(cols[0]).lerp(new THREE.Color(cols[1]), t / 0.25);
      else if (t < 0.6) c.set(cols[1]).lerp(new THREE.Color(cols[2]), (t - 0.25) / 0.35);
      else c.set(cols[2]).lerp(new THREE.Color(cols[3]), (t - 0.6) / 0.4);
    }, 22, V3(0.3, 0, 1));
    const m = new THREE.Mesh(g, unlit({ side: THREE.DoubleSide })); root.add(m);
  }
  // sparks falling along the tether
  for (let i = 0; i < 8; i++) {
    const a = r() * TAU, rr = 0.05 + r() * 0.07, y = -0.16 - r() * 0.42;
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.010 + r() * 0.007, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff9aee : 0xd05cff, toneMapped: false }));
    s.position.set(Math.sin(a) * rr, y, Math.cos(a) * rr); root.add(s);
  }
  halo(root, 0.36, 0xff3fd0, 0.06);
  return { root };
}

// =====================================================================
// REYNA — DISMISS (E): dark violet wisp orb with a hot magenta core
// =====================================================================
function buildDismiss() {
  const root = new THREE.Group(); root.name = 'dismiss';
  // hot core, visible through the open front of the shell
  const core = new THREE.Mesh(glowSphere(0.08, 0xffeeff, 0xff2fc4, 14, 10), unlit()); core.position.z = 0.055; root.add(core);
  // dark violet smoky body behind the core
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.135, 1), lit(0x240940, { roughness: 0.85, metalness: 0.1, emissive: 0x2e0a52, emissiveIntensity: 0.4, flatShading: true }));
  body.position.z = -0.045; body.scale.set(1, 1.04, 0.72); root.add(body);
  const pm = petalMat();
  lotus(root, pm, { n: 9, r0: 0.10, len: 0.25, wid: 0.06, flat: 0.2, tilt: -0.42, phase: 0.15, z: -0.04, sizeJit: 0.4 });
  // magenta rim ring framing the core
  const r1 = ring(root, 0.105, 0.011, 0xff5ad8, [0.08, 0.0, 0.0]); r1.position.z = 0.095;
  ring(root, 0.17, 0.007, 0xb44cff, [0.35, 0.25, 0.2], 4.8, 0.9).position.z = -0.01;
  // wisps curling upward / outward
  const r = rng(41);
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.45; const y0 = -0.02 + (i % 2) * 0.05;
    const pts = [
      V3(Math.sin(a) * 0.10, y0, -0.03),
      V3(Math.sin(a + 0.25) * 0.17, y0 + 0.08 + r() * 0.04, 0.0),
      V3(Math.sin(a + 0.55) * 0.22, y0 + 0.18 + r() * 0.05, 0.02),
      V3(Math.sin(a + 0.9) * 0.18, y0 + 0.27 + r() * 0.07, 0.0),
    ];
    const g = ribbon(pts, t => 0.016 * (1 - t * 0.88) * (0.4 + Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * 0.6), (t, c) => { c.set(0xff6ade).lerp(new THREE.Color(0x4a1088), Math.min(1, t * 1.3)); }, 16, V3(0, 0, 1));
    root.add(new THREE.Mesh(g, unlit({ side: THREE.DoubleSide })));
  }
  // trailing droplets
  for (let i = 0; i < 5; i++) {
    const a = r() * TAU, rr = 0.04 + r() * 0.07;
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.011 + r() * 0.008, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff7ae2 : 0xa23cff, toneMapped: false }));
    s.position.set(Math.sin(a) * rr, -0.14 - r() * 0.22, Math.cos(a) * rr - 0.03); root.add(s);
  }
  halo(root, 0.32, 0xd63cff, 0.055);
  halo(root, 0.18, 0xff4fd2, 0.07);
  return { root };
}

// =====================================================================
// REYNA — EMPRESS (X): both hands and forearms with hot magenta glowing veins
// =====================================================================
function buildEmpress() {
  const root = new THREE.Group(); root.name = 'empress';
  const dark = lit(0x230840, { roughness: 0.45, metalness: 0.18, emissive: 0x35105c, emissiveIntensity: 0.45 });
  const darkLt = lit(0x32105a, { roughness: 0.5, metalness: 0.15, emissive: 0x481280, emissiveIntensity: 0.4 });
  const veinMat = new THREE.MeshBasicMaterial({ color: 0xff46d2, toneMapped: false });
  const veinDim = new THREE.MeshBasicMaterial({ color: 0xc235ff, toneMapped: false });

  function fingerSeg(len, r, bright) {
    const g = new THREE.CapsuleGeometry(r, len, 2, 6);
    if (bright) {
      return new THREE.Mesh(paintVerts(g, (x, y, z, c) => { c.set(0xd926b4).lerp(new THREE.Color(0xff6ad8), Math.min(1, (y + len / 2 + r) / (len + 2 * r))); }), unlit());
    }
    return new THREE.Mesh(g, darkLt);
  }

  function makeArm(side) { // side +1 = hand on +X side
    const g = new THREE.Group();
    // forearm (below wrist), slightly tapered
    const fa = new THREE.Mesh(paintVerts(new THREE.CylinderGeometry(0.040, 0.056, 0.30, 12, 2), (x, y, z, c) => { c.set(0x3a1064).lerp(new THREE.Color(0x1c0630), Math.min(1, Math.abs(y) / 0.15)); }), lit(0xffffff, { roughness: 0.42, metalness: 0.2, vertexColors: true, emissive: 0x30095a, emissiveIntensity: 0.45 }));
    fa.position.y = -0.17; g.add(fa);
    // glowing vein stripes along the forearm
    for (let i = 0; i < 3; i++) {
      const a = -0.8 + i * 0.8;
      const pts = [];
      for (let k = 0; k <= 4; k++) { const t = k / 4; const yy = -0.04 - t * 0.26; const rr = 0.042 + t * 0.013; pts.push(V3(Math.sin(a + t * 0.9) * rr, yy, Math.cos(a + t * 0.9) * rr)); }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0052, 5, false), i === 1 ? veinMat : veinDim));
    }
    // wrist cuff
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.050, 0.035, 12), dark); cuff.position.y = -0.03; g.add(cuff);
    ring(g, 0.050, 0.005, 0xff55d4, [Math.PI / 2, 0, 0]).position.y = -0.048;
    // palm
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), dark); palm.scale.set(0.062, 0.070, 0.026); palm.position.set(0, 0.070, 0); g.add(palm);
    const heel = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), darkLt); heel.scale.set(0.048, 0.036, 0.026); heel.position.set(0, 0.020, 0); g.add(heel);
    // glowing veins across the palm
    const veins = [
      [V3(0, -0.012, 0.028), V3(0.007, 0.035, 0.031), V3(-0.005, 0.082, 0.029), V3(-0.014, 0.124, 0.021)],
      [V3(0.007, 0.035, 0.031), V3(0.026, 0.07, 0.027), V3(0.036, 0.118, 0.019)],
      [V3(-0.005, 0.082, 0.029), V3(-0.031, 0.065, 0.026), V3(-0.047, 0.112, 0.017)],
      [V3(0.002, 0.012, 0.031), V3(0.029, 0.024, 0.024), V3(0.044, 0.058, 0.021)],
      [V3(0.007, 0.035, 0.031), V3(-0.02, 0.045, 0.028), V3(-0.03, 0.02, 0.026)],
    ];
    for (const v of veins) g.add(tube(v, 0.0048, 0xff4ad4, 10, 5));
    // fingers: index..pinky from inner to outer side
    const xs = [-0.042, -0.014, 0.014, 0.042].map(v => v * side);
    const fl = [0.092, 0.110, 0.102, 0.078];
    const curl = [0.14, 0.18, 0.14, 0.11];
    for (let f = 0; f < 4; f++) {
      const spread = (f - 1.5) * 0.14 * side;
      const rootF = new THREE.Group(); rootF.position.set(xs[f], 0.132, 0.004); rootF.rotation.z = spread; rootF.rotation.x = 0.10 + curl[f] * 0.5; g.add(rootF);
      let parent = rootF;
      const segLen = [fl[f] * 0.40, fl[f] * 0.33, fl[f] * 0.27];
      for (let s = 0; s < 3; s++) {
        const r = 0.0122 - s * 0.0013;
        const m = fingerSeg(segLen[s], r, s >= 1);
        m.position.y = segLen[s] / 2 + (s === 0 ? 0 : r * 0.6); parent.add(m);
        // glowing knuckle joint
        const j = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 6, 5), s === 0 ? darkLt : veinMat); parent.add(j);
        if (s < 2) { const nx = new THREE.Group(); nx.position.y = segLen[s] + r * 0.6; nx.rotation.x = curl[f] * (s === 0 ? 0.8 : 0.95); parent.add(nx); parent = nx; }
      }
      // finger tip glow nail
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff7ae0, toneMapped: false }));
      tip.position.y = segLen[2] + 0.004; parent.add(tip);
    }
    // thumb (inner side, pointing up + inward)
    const th = new THREE.Group(); th.position.set(-side * 0.060, 0.034, 0.014); th.rotation.z = side * 1.05; th.rotation.x = 0.3; g.add(th);
    const t1 = fingerSeg(0.046, 0.014, false); t1.position.y = 0.025; th.add(t1);
    const tj = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 6, 5), veinMat); tj.position.y = 0.052; th.add(tj);
    const th2 = new THREE.Group(); th2.position.y = 0.054; th2.rotation.z = -side * 0.4; th2.rotation.x = 0.2; th.add(th2);
    const t2 = fingerSeg(0.050, 0.0125, true); t2.position.y = 0.027; th2.add(t2);
    return g;
  }

  const L = makeArm(-1), R = makeArm(1);
  L.position.set(-0.150, -0.06, 0.0); L.rotation.set(-0.46, 0.12, 0.36);
  R.position.set(0.150, -0.06, 0.0); R.rotation.set(-0.46, -0.12, -0.36);
  root.add(L, R);
  recenter(root);
  return { root };
}

// =====================================================================
// KAY/O — FRAG/ment (C): faceted cyan crystal fragment
// =====================================================================
function buildFrag() {
  const root = new THREE.Group(); root.name = 'frag-ment';
  const r = rng(77);
  const crystalMat = unlit({ vertexColors: true });
  // inner core
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.072, 1), new THREE.MeshBasicMaterial({ color: 0xd8ffff, toneMapped: false }));
  root.add(core);
  // crystal shards
  function shard(len, rad, dir, roll, tint) {
    const g = new THREE.Group();
    const bodyLen = len * 0.62, tipLen = len * 0.38;
    const body = new THREE.CylinderGeometry(rad * 0.82, rad, bodyLen, 6, 1, false);
    const tip = new THREE.ConeGeometry(rad * 0.82, tipLen, 6, 1, false);
    const c0 = new THREE.Color(tint);
    const paint = (geo, yOff, isTip) => paintFaces(geo, (cen, nrm, c, fi) => {
      const h = Math.min(1, Math.max(0, (cen.y + yOff) / len));       // 0 base .. 1 tip
      const coreness = Math.min(1, Math.hypot(cen.x, cen.z) / (rad * 0.95));
      const shade = 0.82 + 0.28 * r();
      c.copy(new THREE.Color(0xbdfcff)).lerp(c0, Math.min(1, 0.25 + h * 0.85 + coreness * 0.45));
      c.multiplyScalar(shade * (isTip ? 1.06 : 0.98));
    });
    const bm = new THREE.Mesh(paint(body, bodyLen / 2, false), crystalMat); bm.position.y = bodyLen / 2; g.add(bm);
    const tm = new THREE.Mesh(paint(tip, bodyLen + tipLen / 2, true), crystalMat); tm.position.y = bodyLen + tipLen / 2; g.add(tm);
    // orient: +Y -> dir
    const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize());
    g.quaternion.copy(q); g.rotateY(roll);
    return g;
  }
  const tints = [0x2fe2f2, 0x1fc6e2, 0x36f0ff, 0x1aa8d6, 0x58f4ff];
  const n = 13;
  for (let i = 0; i < n; i++) {
    // spread directions (fibonacci-ish) so the cluster reads round from every side
    const y = 1 - (i + 0.5) / n * 2; const rr = Math.sqrt(1 - y * y); const a = i * 2.39996 + 0.4;
    const dir = V3(Math.cos(a) * rr, y, Math.sin(a) * rr);
    const len = 0.15 + r() * 0.085; const rad = 0.030 + r() * 0.016;
    const s = shard(len, rad, dir, r() * TAU, tints[i % tints.length]);
    const base = 0.028 + r() * 0.02; s.position.copy(dir).multiplyScalar(base); root.add(s);
  }
  // small loose chips
  for (let i = 0; i < 6; i++) {
    const y = 1 - (i + 0.5) / 6 * 2; const rr = Math.sqrt(1 - y * y); const a = i * 2.4 + 1.1;
    const dir = V3(Math.cos(a) * rr, y, Math.sin(a) * rr);
    const s = shard(0.07 + r() * 0.03, 0.016 + r() * 0.008, dir, r() * TAU, 0x4ff0ff);
    s.position.copy(dir).multiplyScalar(0.115 + r() * 0.02); root.add(s);
  }
  halo(root, 0.30, 0x2fe6ff, 0.06);
  halo(root, 0.18, 0x7ff6ff, 0.06);
  return { root };
}

// =====================================================================
// KAY/O — NULL/cmd (X): two robotic gauntlets with a magenta energy orb
// =====================================================================
function nullPanelTex(seed) {
  return canvasTex(256, 128, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#3d0b86'); gr.addColorStop(0.5, '#8a2be2'); gr.addColorStop(1, '#4c0f9c');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = rng(seed);
    // faceted energy polygons
    for (let i = 0; i < 26; i++) {
      const cx = r() * w, cy = r() * h, s = 14 + r() * 26;
      x.beginPath();
      const k = 4 + (r() * 2 | 0);
      for (let j = 0; j < k; j++) { const a = j * TAU / k + r() * 0.5; const d = s * (0.6 + r() * 0.6); const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.7; if (j === 0) x.moveTo(px, py); else x.lineTo(px, py); }
      x.closePath();
      x.fillStyle = `rgba(${120 + r() * 90 | 0},${40 + r() * 60 | 0},255,${0.18 + r() * 0.22})`; x.fill();
      x.strokeStyle = r() < 0.22 ? 'rgba(110,240,255,0.85)' : 'rgba(214,140,255,0.85)'; x.lineWidth = 1.6 + r() * 1.6; x.stroke();
    }
    x.strokeStyle = 'rgba(230,180,255,0.75)'; x.lineWidth = 4; x.strokeRect(3, 3, w - 6, h - 6);
    // bright rim
    const rg = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6); rg.addColorStop(0, 'rgba(255,140,250,0.35)'); rg.addColorStop(1, 'rgba(40,0,90,0.25)');
    x.fillStyle = rg; x.fillRect(0, 0, w, h);
  });
}

function buildNull() {
  const root = new THREE.Group(); root.name = 'null-cmd';
  const dark = lit(0x191c24, { roughness: 0.5, metalness: 0.78 });
  const dark2 = lit(0x252a35, { roughness: 0.48, metalness: 0.7 });
  const plate = lit(0x3d4760, { roughness: 0.42, metalness: 0.72 });
  const plateLt = lit(0x6d7d9c, { roughness: 0.36, metalness: 0.65 });
  const cyan = new THREE.MeshBasicMaterial({ color: 0x49ecff, toneMapped: false });
  const cyanSoft = new THREE.MeshBasicMaterial({ color: 0x2bc8ee, toneMapped: false });
  const panA = new THREE.MeshBasicMaterial({ map: nullPanelTex(5), toneMapped: false });
  const panB = new THREE.MeshBasicMaterial({ map: nullPanelTex(9), toneMapped: false });

  function gauntlet(side) {
    const g = new THREE.Group();
    // Local +X points from forearm to fingertips, +Z is the knuckle face toward the viewer.
    // For the right-hand gauntlet (side=+1) local +X maps to world -X.
    const px = v => -side * v;
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px(x), y, z); m.rotation.set(rx, -side * ry, -side * rz); g.add(m); return m; };
    const bx = (w, h, d, mat, x, y, z, rx, ry, rz) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);

    // --- forearm ---
    bx(0.25, 0.108, 0.094, dark, 0.165, 0.0, 0.0);                                   // main body (x 0.04..0.34)
    bx(0.19, 0.028, 0.072, plate, 0.17, 0.066, 0.0);                                 // top armor
    bx(0.11, 0.036, 0.106, plate, 0.085, 0.0, 0.0);                                  // cuff block near wrist
    bx(0.16, 0.034, 0.030, plate, 0.17, 0.0, 0.057);                                 // front rail (+Z = camera side)
    bx(0.16, 0.034, 0.030, plate, 0.17, 0.0, -0.057);                                // back rail
    bx(0.085, 0.024, 0.104, plateLt, 0.275, 0.0, 0.0);                                // elbow cap
    bx(0.05, 0.084, 0.100, dark2, 0.045, 0.0, 0.0);                                  // wrist collar
    // purple energy grid panels (camera side and back side)
    add(new THREE.PlaneGeometry(0.19, 0.084), panA, 0.17, 0.0, 0.0485);
    add(new THREE.PlaneGeometry(0.19, 0.084), panB, 0.17, 0.0, -0.0485, 0, Math.PI, 0);
    // cyan wrist rings
    add(new THREE.TorusGeometry(0.050, 0.007, 6, 20), cyan, 0.012, 0.0, 0.0, 0, Math.PI / 2, 0);
    bx(0.012, 0.012, 0.100, cyan, 0.292, 0.0, 0.0);
    bx(0.03, 0.008, 0.03, cyan, 0.10, 0.083, 0.0);

    // --- wrist joint ---
    const wj = add(new THREE.CylinderGeometry(0.044, 0.044, 0.055, 12), dark2, -0.005, 0.0, 0.0, 0, 0, 0); wj.rotation.z = Math.PI / 2;
    add(new THREE.TorusGeometry(0.046, 0.006, 6, 20), cyanSoft, -0.005, 0.0, 0.0, 0, 0, 0).rotation.y = Math.PI / 2;

    // --- hand ---
    bx(0.115, 0.125, 0.092, dark, -0.075, 0.0, 0.0);                                 // hand block (x -0.13..-0.02)
    bx(0.095, 0.098, 0.024, plate, -0.075, 0.0, 0.052);                              // hand back armor (towards viewer)
    bx(0.030, 0.030, 0.020, cyan, -0.105, 0.0, 0.060);                               // small cyan core light
    bx(0.034, 0.024, 0.016, plateLt, -0.05, 0.040, 0.062);
    bx(0.034, 0.024, 0.016, plateLt, -0.05, -0.040, 0.062);
    // knuckle guard row
    for (let i = 0; i < 4; i++) { const y = 0.046 - i * 0.0305; bx(0.040, 0.028, 0.034, plate, -0.138, y, 0.024); bx(0.024, 0.007, 0.016, cyan, -0.140, y, 0.044); }

    // --- fingers: 4 curled fingers, proximal + distal + tip ---
    const fy = [0.047, 0.016, -0.016, -0.047];
    for (let i = 0; i < 4; i++) {
      const y = fy[i];
      bx(0.062, 0.028, 0.030, dark2, -0.172, y, 0.028);                             // proximal
      bx(0.028, 0.020, 0.032, plateLt, -0.160, y, 0.041);                           // proximal armor
      bx(0.052, 0.025, 0.027, dark, -0.212, y, 0.062, 0.55, 0, 0);                   // distal (curls forward +Z)
      bx(0.024, 0.022, 0.030, plate, -0.238, y, 0.080, 0.55, 0, 0);                  // knuckle tip
      bx(0.018, 0.006, 0.024, cyanSoft, -0.188, y, 0.040);                           // cyan strip
    }
    // thumb (inner/lower side)
    bx(0.052, 0.030, 0.032, dark2, -0.075, -0.070, 0.030, 0, -0.35, 0);
    bx(0.044, 0.026, 0.026, dark, -0.115, -0.080, 0.060, 0, -0.55, 0);
    bx(0.026, 0.020, 0.028, plate, -0.140, -0.084, 0.082, 0, -0.55, 0);
    bx(0.020, 0.006, 0.016, cyan, -0.090, -0.056, 0.044, 0, -0.35, 0);
    return g;
  }

  const R = gauntlet(1); R.position.x = 0.300; root.add(R);
  const L = gauntlet(-1); L.position.x = -0.300; root.add(L);

  // --- central energy orb between the palms ---
  const orb = new THREE.Group(); orb.position.set(0, 0.0, 0.035); root.add(orb);
  orb.add(new THREE.Mesh(glowSphere(0.074, 0xffffff, 0xff45d2, 16, 12), unlit()));
  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff4fd6, transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false })); orb.add(mid);
  const out = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12), new THREE.MeshBasicMaterial({ color: 0xc23cff, transparent: true, opacity: 0.10, depthWrite: false, toneMapped: false })); orb.add(out);
  // swirling energy arcs
  const arcs = [[0.150, 0.008, 2.3, 0xff7ae4, [0.4, 0.2, 0.3]], [0.166, 0.007, 2.0, 0xc45cff, [1.4, 0.6, 0.9]], [0.140, 0.006, 1.7, 0xff9aec, [-0.7, 1.2, 0.4]], [0.176, 0.005, 1.4, 0x9a4cff, [0.2, -1.1, 1.3]]];
  for (const [r, t, arc, c, rot] of arcs) ring(orb, r, t, c, rot, arc);
  // radiating pink flares
  const r = rng(64);
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + r() * 0.3; const len = 0.11 + r() * 0.08;
    const s = spike(orb, 0.016 + r() * 0.008, len, i % 2 ? 0xff7ae4 : 0xd65cff, [Math.sin(a) * (0.11 + len / 2), Math.cos(a) * (0.11 + len / 2), (r() - 0.5) * 0.06], [0, 0, 0]);
    s.rotation.set(0, 0, -a + (r() - 0.5) * 0.4);
  }
  recenter(root);
  return { root };
}

export const BUILD = { leer: buildLeer, devour: buildDevour, dismiss: buildDismiss, empress: buildEmpress, 'frag-ment': buildFrag, 'null-cmd': buildNull };
