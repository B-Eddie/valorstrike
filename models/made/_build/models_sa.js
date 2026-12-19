// Skye (Guiding Light, Seekers) and Astra (Gravity Well, Nova Pulse, Nebula, Cosmic Divide)
// builders. Same house style as models.js / models_ht.js: three.js r170, colours via canvas
// textures and vertex colours, unlit (MeshBasicMaterial) for glow. Exported through build_sa.html.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const unlit = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...o });
const flat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; return t;
}

// fake lighting for unlit geometry: vertex colour = base -> hi by how much the normal faces `dir`
function shadeGeo(geo, baseColor, opt = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const nrm = g.attributes.normal, cnt = nrm.count, arr = new Float32Array(cnt * 3);
  const base = new THREE.Color(baseColor);
  const hi = opt.hi !== undefined ? new THREE.Color(opt.hi) : base.clone().lerp(new THREE.Color(0xffffff), 0.32);
  const dir = (opt.dir ? V3(opt.dir[0], opt.dir[1], opt.dir[2]) : V3(0.35, 0.85, 0.4)).normalize();
  const lo = opt.lo !== undefined ? opt.lo : 0.5;
  const c = new THREE.Color(), v = new THREE.Vector3();
  for (let i = 0; i < cnt; i++) {
    v.set(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
    const d = Math.max(0, Math.min(1, v.dot(dir)));
    c.copy(base).lerp(hi, Math.pow(d, 1.25));
    const k = lo + (1 - lo) * Math.min(1, d * 0.85 + 0.45);
    arr[i * 3] = c.r * k; arr[i * 3 + 1] = c.g * k; arr[i * 3 + 2] = c.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

function add(parent, geo, mat, pos, rot, scl) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scl) { if (typeof scl === 'number') m.scale.setScalar(scl); else m.scale.set(scl[0], scl[1], scl[2]); }
  parent.add(m); return m;
}

function tube(pts, r, color, segs = 20, rad = 6, opt = {}) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(curve, segs, r, rad, false);
  return new THREE.Mesh(g, flat(color, opt));
}

// ribbon along a Catmull-Rom curve (flat strip facing planeUp), width can vary, colour from t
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

// curved sheet: fn(u, v) -> [x, y, z]; u along width (0..1), v up (0 base .. 1 top)
function sheet(cols, rows, fn) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / cols, v = j / rows; const p = fn(u, v);
    pos.push(p[0], p[1], p[2]); uv.push(u, v);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// leaf blade in local space: base at origin, length along +Z, width along X, cup along Y.
// vertex-coloured: cBase at the stem, cMid, cTip at the tip, cVein along the centre line.
function leafGeo(len, wid, o = {}) {
  const cols = o.cols || 4, rows = o.rows || 8;
  const cup = o.cup !== undefined ? o.cup : 0.10, bend = o.bend || 0, twist = o.twist || 0;
  const cBase = new THREE.Color(o.cBase || 0x1f8a3a), cMid = new THREE.Color(o.cMid || 0x58d84a), cTip = new THREE.Color(o.cTip || 0xc9f56a), cVein = new THREE.Color(o.cVein || 0xecff9e);
  const g = new THREE.PlaneGeometry(1, 1, cols, rows);
  const pos = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const s = uv.getX(i) * 2 - 1, t = uv.getY(i);
    const w = wid * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.70)), 0.85) * (0.30 + 0.70 * Math.min(1, t * 3.5));
    const x = s * w, z = t * len;
    let y = cup * wid * (s * s) + 0.022 * Math.exp(-s * s * 26);
    y += bend * len * t * t;
    const a = twist * t;
    pos.setXYZ(i, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z);
    const as = Math.abs(s);
    c.copy(cBase).lerp(cMid, Math.min(1, t * 1.7 + 0.12));
    c.lerp(cTip, Math.max(0, (t - 0.55) * 1.8));
    c.lerp(cVein, Math.max(0, 1 - as * 4.5) * 0.70 * (1 - t * 0.25));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// place a leaf so its +Z runs along dir from pos
function leafAt(parent, pos, dir, len, wid, opt = {}, matOpt = {}) {
  const m = new THREE.Mesh(leafGeo(len, wid, opt), unlit({ side: THREE.DoubleSide, ...matOpt }));
  const g = new THREE.Group(); g.position.copy(pos);
  g.quaternion.setFromUnitVectors(V3(0, 0, 1), dir.clone().normalize());
  g.add(m); parent.add(g); return g;
}

function spiralPts(cx, cy, cz, r0, r1, turns, phase, dir, n = 26, lift = 0.10) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = phase + t * turns * TAU * dir, r = r0 + (r1 - r0) * Math.pow(t, 0.85);
    pts.push(V3(cx + Math.cos(a) * r, cy + lift * Math.pow(t, 1.5), cz + Math.sin(a) * r));
  }
  return pts;
}

// faceted crystal shard along +Y, base at y=0
function shardGeo(len, rad, sides = 5) {
  const prof = [[0.0, 0.0], [rad * 0.78, len * 0.24], [rad, len * 0.42], [rad * 0.72, len * 0.72], [0.0, len]];
  return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), sides);
}

function sparkle(parent, p, r, color, opacity = 1) {
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), flat(color, opacity < 1 ? { transparent: true, opacity, depthWrite: false } : {}));
  m.position.copy(p); m.rotation.set(r * 31, r * 17, r * 7); parent.add(m); return m;
}

function halo(parent, p, r, color, opacity) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), flat(color, { transparent: true, opacity, depthWrite: false }));
  m.position.copy(p); parent.add(m); return m;
}

// =====================================================================
// SKYE — GUIDING LIGHT (E): carved hawk totem with glowing green leaf wings
// =====================================================================
function woodTex() {
  return canvasTex(256, 256, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a2717'); gr.addColorStop(0.5, '#54381f'); gr.addColorStop(1, '#2c1c10');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = rng(77);
    for (let i = 0; i < 70; i++) {
      const y0 = r() * h; x.strokeStyle = r() < 0.5 ? 'rgba(28,16,8,0.45)' : 'rgba(150,104,58,0.30)'; x.lineWidth = 0.6 + r() * 2.2;
      x.beginPath(); x.moveTo(0, y0); x.bezierCurveTo(w * 0.3, y0 + (r() - 0.5) * 22, w * 0.7, y0 + (r() - 0.5) * 22, w, y0 + (r() - 0.5) * 10); x.stroke();
    }
    for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(226,176,84,0.30)'; x.fillRect(0, 30 + i * 46 + r() * 10, w, 2.5); }
  });
}

function buildGuidingLight() {
  const root = new THREE.Group(); root.name = 'guiding_light';
  const wood = new THREE.MeshBasicMaterial({ map: woodTex(), toneMapped: false });
  const greenLeaf = { cBase: 0x1f8f3a, cMid: 0x4fd247, cTip: 0xd4fa6a, cVein: 0xefffb0 };
  const goldLeaf = { cBase: 0x6a4a22, cMid: 0xb3843a, cTip: 0xf2c566, cVein: 0xffe8a8 };
  const darkLeaf = { cBase: 0x12662c, cMid: 0x2fa43e, cTip: 0x8fe25a, cVein: 0xc6f58a };

  // --- head (facing +Z) ---
  const head = add(root, new THREE.SphereGeometry(0.27, 18, 14), wood, [0, 0.11, 0.40], null, [0.94, 0.98, 1.20]);
  // brow ridge
  add(root, new THREE.SphereGeometry(0.110, 10, 8), wood, [-0.155, 0.275, 0.585], [0.2, 0.3, 0.5], [1.25, 0.55, 1.3]);
  add(root, new THREE.SphereGeometry(0.110, 10, 8), wood, [0.155, 0.275, 0.585], [0.2, -0.3, -0.5], [1.25, 0.55, 1.3]);
  // beak: gold hooked beak
  add(root, shadeGeo(new THREE.ConeGeometry(0.125, 0.40, 10), 0xc9923e, { hi: 0xffe8a8, lo: 0.6 }), unlit(), [0, 0.06, 0.80], [Math.PI / 2 + 0.18, 0, 0]);
  add(root, shadeGeo(new THREE.ConeGeometry(0.072, 0.24, 8), 0xc9923e, { hi: 0xfff0c0, lo: 0.6 }), unlit(), [0, -0.045, 0.99], [Math.PI / 2 + 1.0, 0, 0]);
  // cheek / neck gold inlays
  const inlayL = [V3(-0.19, 0.02, 0.66), V3(-0.255, 0.0, 0.48), V3(-0.255, 0.04, 0.27), V3(-0.21, -0.02, 0.10)];
  const inlayR = inlayL.map(p => V3(-p.x, p.y, p.z));
  root.add(tube(inlayL, 0.024, 0xe2b055, 18, 5)); root.add(tube(inlayR, 0.024, 0xe2b055, 18, 5));
  // eyes: bright green glow
  for (const sx of [-1, 1]) {
    add(root, new THREE.SphereGeometry(0.060, 10, 8), flat(0xd6ff6a), [sx * 0.185, 0.165, 0.625]);
    halo(root, V3(sx * 0.185, 0.165, 0.625), 0.095, 0x5cff6a, 0.38);
  }
  // crest plumes sweeping back from the crown (gold-brown and green)
  leafAt(root, V3(0, 0.32, 0.34), V3(0, 0.62, -1), 0.36, 0.10, goldLeaf);
  leafAt(root, V3(-0.07, 0.29, 0.32), V3(-0.32, 0.52, -1), 0.32, 0.09, goldLeaf);
  leafAt(root, V3(0.07, 0.29, 0.32), V3(0.32, 0.52, -1), 0.32, 0.09, goldLeaf);
  leafAt(root, V3(0, 0.24, 0.20), V3(0, 0.32, -1), 0.36, 0.11, greenLeaf);

  // --- body / neck ---
  const body = add(root, new THREE.SphereGeometry(0.26, 16, 12), wood, [0, 0.03, -0.14], null, [0.80, 0.82, 1.75]);
  // leaf ruff hugging the chest (three short feathers, swept back)
  for (let k = 0; k < 3; k++) {
    const a = (k - 1) * 0.55;
    leafAt(root, V3(Math.sin(a) * 0.17, -0.10, 0.06 + Math.cos(a) * 0.05), V3(Math.sin(a) * 0.5, -0.22, -1), 0.24, 0.11, darkLeaf);
  }

  // --- wings: fan of glowing leaf feathers, two layers per side ---
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const a = 106 - i * 10.5; // degrees from +Z toward the side (38..106: stays behind the head)
      const ar = a * Math.PI / 180;
      const dir = V3(sx * Math.cos(ar) * 1.0, 0.16 + 0.055 * i, Math.sin(ar));
      const len = 0.74 + 0.44 * Math.pow(Math.sin((i + 0.6) / 7 * Math.PI), 0.8) - i * 0.02;
      leafAt(root, V3(sx * 0.19, 0.12, 0.0), dir, len, 0.27, greenLeaf, {});
    }
    for (let i = 0; i < 6; i++) {
      const a = 100 - i * 11;
      const ar = a * Math.PI / 180;
      const dir = V3(sx * Math.cos(ar), 0.34 + 0.05 * i, Math.sin(ar));
      leafAt(root, V3(sx * 0.18, 0.15, -0.03), dir, 0.48 + 0.10 * Math.sin(i * 0.8), 0.19, darkLeaf, {});
    }
    // shoulder coverts in gold-brown
    for (let i = 0; i < 3; i++) {
      const a = 86 - i * 20; const ar = a * Math.PI / 180;
      leafAt(root, V3(sx * 0.17, 0.17, 0.02), V3(sx * Math.cos(ar), 0.55, Math.sin(ar)), 0.24, 0.11, goldLeaf);
    }
  }

  // --- tail fan ---
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.30;
    const dir = V3(Math.sin(a), 0.22 + 0.05 * (2 - Math.abs(i)), -Math.cos(a));
    leafAt(root, V3(Math.sin(a) * 0.08, 0.02, -0.48), dir, 0.76 - Math.abs(i) * 0.09, 0.23, i === 0 ? greenLeaf : darkLeaf);
  }
  leafAt(root, V3(-0.05, 0.05, -0.50), V3(-0.22, 0.34, -1), 0.56, 0.12, goldLeaf);
  leafAt(root, V3(0.05, 0.05, -0.50), V3(0.22, 0.34, -1), 0.56, 0.12, goldLeaf);

  // --- legs tucked under the body (small leaf tufts, swept back) ---
  leafAt(root, V3(-0.10, -0.15, 0.02), V3(-0.22, -0.35, -1), 0.28, 0.11, darkLeaf);
  leafAt(root, V3(0.10, -0.15, 0.02), V3(0.22, -0.35, -1), 0.28, 0.11, darkLeaf);

  // --- faint leaf streamers trailing behind the tail and green sparks ---
  const r = rng(17);
  for (const [sx, y, len] of [[-0.28, 0.10, 0.52], [0.26, 0.14, 0.46], [0.0, 0.24, 0.40]]) {
    leafAt(root, V3(sx * 0.6, y, -1.08), V3(sx * 0.35, 0.12, -1), len, 0.16, { cBase: 0x2fbf4a, cMid: 0x7dff6a, cTip: 0xd8ffa0, cVein: 0xefffb0 }, { transparent: true, opacity: 0.72, depthWrite: false });
  }
  for (let i = 0; i < 16; i++) {
    const sx = r() < 0.5 ? -1 : 1;
    sparkle(root, V3(sx * (0.4 + r() * 0.9), 0.05 + r() * 0.5, -0.2 - r() * 1.1), 0.018 + r() * 0.03, r() < 0.5 ? 0xd8ff7a : 0x8dff6a);
  }
  return { root };
}

// =====================================================================
// SKYE — SEEKERS (X): three glowing teal bulbs cradled in a leaf calyx
// =====================================================================
function bulbTex() {
  return canvasTex(256, 128, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#fff3a0'); gr.addColorStop(0.20, '#b4f562'); gr.addColorStop(0.46, '#3ce4a4'); gr.addColorStop(0.74, '#14ab8c'); gr.addColorStop(1, '#0a6e62');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 16; i++) {
      x.fillStyle = `rgba(240,255,210,${0.06 + r() * 0.10})`;
      x.beginPath(); x.ellipse(r() * w, h * (0.2 + r() * 0.5), 8 + r() * 22, 4 + r() * 10, r() * 3, 0, TAU); x.fill();
    }
    for (let i = 0; i < 10; i++) {
      const x0 = r() * w, y0 = h * r(); x.strokeStyle = 'rgba(220,255,220,0.22)'; x.lineWidth = 1 + r() * 2;
      x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(x0 + 14, y0 + 14, x0 + 6, y0 + 34); x.stroke();
    }
  });
}

function buildSeekers() {
  const root = new THREE.Group(); root.name = 'seekers';
  const bulbMat = new THREE.MeshBasicMaterial({ map: bulbTex(), toneMapped: false });
  const sepal = { cBase: 0x16381f, cMid: 0x2c6a2c, cTip: 0xd2dc52, cVein: 0x9cb43e };
  const sepalDark = { cBase: 0x102a18, cMid: 0x235222, cTip: 0xb2c247, cVein: 0x7f9a33 };
  const needle = (base, dir, len, rad, color) => {
    const m = add(root, new THREE.ConeGeometry(rad, len, 6), flat(color, { transparent: true, opacity: 0.92 }), null);
    m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize());
    m.position.copy(base).addScaledVector(dir.clone().normalize(), len / 2); return m;
  };

  // --- three glowing bulbs (one back-top, two front) ---
  const bulbs = [[0, 0.36, -0.10, 0.345, [1, 1.12, 1], 0], [-0.31, 0.25, 0.12, 0.305, [1, 1.08, 1], 0.20], [0.31, 0.25, 0.12, 0.305, [1, 1.08, 1], -0.20]];
  for (const [bx, by, bz, br, sc, tilt] of bulbs) {
    add(root, new THREE.SphereGeometry(br, 22, 16), bulbMat, [bx, by, bz], [0, 0, tilt], sc);
    // hot yellow-white core peeking through the top of each bulb
    add(root, new THREE.SphereGeometry(br * 0.46, 14, 10), flat(0xfff06a), [bx * 0.66, by + br * 0.50, bz + 0.02], null, [1, 0.82, 1]);
    add(root, new THREE.SphereGeometry(br * 0.30, 12, 9), flat(0xfffcdc), [bx * 0.66, by + br * 0.56, bz + 0.04], null, [1, 0.8, 1]);
    halo(root, V3(bx, by + 0.04, bz), br * 1.12, 0x8dff9a, 0.14);
  }

  // --- calyx: sepals cupping the bulbs from below ---
  const r = rng(23);
  for (let k = 0; k < 8; k++) {
    const a = k * TAU / 8 + 0.25;
    const dx = Math.cos(a), dz = Math.sin(a);
    const lift = 0.30 + (k % 2) * 0.22;
    leafAt(root, V3(dx * 0.11, -0.22, dz * 0.11), V3(dx, lift, dz), 0.66 + (k % 2) * 0.10, 0.215, k % 2 ? sepal : sepalDark);
  }
  // cup leaf blades curving up: bend is positive so the tips curl up around the bulbs
  for (const k of [0, 2, 3, 5, 6]) {
    const a = k * TAU / 8 + 0.25;
    const dx = Math.cos(a), dz = Math.sin(a);
    leafAt(root, V3(dx * 0.30, -0.16, dz * 0.30), V3(dx, 0.42, dz), 0.52, 0.18, { ...sepal, bend: 0.75 });
  }
  // upright leaves between the bulbs
  leafAt(root, V3(-0.16, 0.46, -0.22), V3(-0.30, 1, -0.35), 0.40, 0.14, { ...sepal, bend: -0.35 });
  leafAt(root, V3(0.18, 0.46, -0.20), V3(0.34, 1, -0.30), 0.38, 0.14, { ...sepalDark, bend: -0.35 });
  leafAt(root, V3(0.0, 0.40, 0.30), V3(0.0, 0.9, 0.55), 0.34, 0.13, { ...sepal, bend: -0.4 });

  // --- stem and roots ---
  add(root, shadeGeo(new THREE.ConeGeometry(0.14, 0.34, 9), 0x5a4424, { hi: 0xc9a24e, lo: 0.5 }), unlit(), [0, -0.36, 0], [Math.PI, 0, 0]);
  for (let k = 0; k < 6; k++) {
    const a = k * TAU / 6 + 0.4, dx = Math.cos(a), dz = Math.sin(a);
    needle(V3(dx * 0.06, -0.36, dz * 0.06), V3(dx * 0.7, -0.8, dz * 0.7), 0.26, 0.032, 0xd8f650);
  }
  // --- glowing yellow-green needles radiating between the sepals ---
  for (let k = 0; k < 9; k++) {
    const a = k * TAU / 9 + 0.15, dx = Math.cos(a), dz = Math.sin(a);
    needle(V3(dx * 0.30, -0.06, dz * 0.30), V3(dx, 0.28 + (k % 3) * 0.16, dz), 0.36 + (k % 2) * 0.14, 0.026, k % 2 ? 0xe6ff62 : 0xb4f24a);
  }
  // --- dark green diamond leaves drifting off (showcase t=0.8s) ---
  const drift = [[-0.95, 0.42, 0.10, 0.4, 0.6], [0.92, 0.50, -0.08, -0.5, 2.2], [-0.66, 0.88, -0.22, 0.9, 0.3], [0.68, 0.92, 0.04, 0.2, 2.8], [-1.15, 0.15, -0.18, 1.3, 1.2]];
  for (const [x, y, z, rx, ry] of drift) {
    const g = leafAt(root, V3(x, y, z), V3(Math.cos(ry), 0.15, Math.sin(ry)), 0.30, 0.17, { cBase: 0x1d6c34, cMid: 0x2f9440, cTip: 0x59b44a, cVein: 0x7fd05a, bend: 0.25 });
    g.rotation.x += rx * 0.3;
  }
  // green sparks
  for (let i = 0; i < 12; i++) sparkle(root, V3((r() - 0.5) * 1.9, 0.05 + r() * 0.9, (r() - 0.5) * 0.9), 0.015 + r() * 0.022, r() < 0.6 ? 0xe2ff7a : 0x9dffb0);
  return { root };
}

// =====================================================================
// ASTRA — GRAVITY WELL (C): purple swirl disc, hot core, faint dome, comet arcs
// =====================================================================
function gravityDiscTex() {
  return canvasTex(512, 512, (x, w, h) => {
    const cx = w / 2, cy = h / 2, R = w / 2;
    const gr = x.createRadialGradient(cx, cy, 0, cx, cy, R);
    gr.addColorStop(0.0, 'rgba(255,246,190,0.98)'); gr.addColorStop(0.07, 'rgba(255,190,120,0.96)'); gr.addColorStop(0.13, 'rgba(255,110,225,0.92)');
    gr.addColorStop(0.22, 'rgba(170,60,240,0.80)'); gr.addColorStop(0.46, 'rgba(112,30,215,0.55)'); gr.addColorStop(0.72, 'rgba(84,20,170,0.30)'); gr.addColorStop(1, 'rgba(50,8,110,0)');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    // swirl arms painted on the disc
    for (let k = 0; k < 5; k++) {
      const ph = k * TAU / 5 + 0.3;
      for (const [col, lw] of [['rgba(255,150,240,0.85)', 9], ['rgba(255,235,190,0.55)', 3.5]]) {
        x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath();
        for (let i = 0; i <= 40; i++) {
          const t = i / 40, a = ph + t * 0.75 * TAU, rr = R * (0.14 + 0.78 * Math.pow(t, 0.85));
          const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
          if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
        }
        x.stroke();
      }
    }
    // fine concentric ripples
    for (let rr of [R * 0.18, R * 0.25, R * 0.33, R * 0.42]) { x.strokeStyle = 'rgba(255,225,250,0.45)'; x.lineWidth = 2.5; x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.stroke(); }
  });
}

function gravityDomeTex() {
  return canvasTex(256, 128, (x, w, h) => {
    // v=0 bottom .. v=1 top (flipY): canvas top = zenith, canvas bottom = below ground
    const gr = x.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0.0, 'rgba(120,40,220,0.00)'); gr.addColorStop(0.30, 'rgba(150,60,255,0.05)'); gr.addColorStop(0.55, 'rgba(180,85,255,0.14)');
    gr.addColorStop(0.70, 'rgba(205,110,255,0.20)'); gr.addColorStop(0.82, 'rgba(160,70,245,0.10)'); gr.addColorStop(1.0, 'rgba(120,40,220,0.03)');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = rng(41);
    for (let i = 0; i < 14; i++) {
      x.strokeStyle = `rgba(230,170,255,${0.03 + r() * 0.05})`; x.lineWidth = 2 + r() * 4;
      const y0 = h * (0.42 + r() * 0.32), x0 = r() * w;
      x.beginPath(); x.moveTo(x0, y0); x.bezierCurveTo(x0 + 30, y0 - 12, x0 + 60, y0 + 10, x0 + 100, y0 - 4); x.stroke();
    }
  });
}

function buildGravityWell() {
  const root = new THREE.Group(); root.name = 'gravity_well';
  // --- ground swirl disc ---
  const disc = add(root, new THREE.CircleGeometry(1.72, 56), new THREE.MeshBasicMaterial({ map: gravityDiscTex(), toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide }), [0, 0.012, 0], [-Math.PI / 2, 0, 0]);
  // --- raised spiral arms (tubes) for real geometry relief ---
  for (let k = 0; k < 4; k++) {
    const ph = k * TAU / 4 + 0.3;
    root.add(tube(spiralPts(0, 0.035, 0, 0.36, 1.42, 0.52, ph, 1, 22, 0.03), 0.036, 0xff6fe2, 40, 5));
    root.add(tube(spiralPts(0, 0.03, 0, 0.42, 1.56, 0.56, ph + 0.42, 1, 24, 0.02), 0.030, 0x8f3cf0, 40, 5));
  }
  root.add(tube(spiralPts(0, 0.045, 0, 0.25, 0.64, 0.95, 0.1, 1, 24, 0.10), 0.026, 0xffedb4, 44, 5));
  // concentric rings around the core
  for (const [rr, col, tb, op] of [[0.36, 0xffe9b0, 0.026, 1], [0.52, 0xff9be8, 0.028, 1], [0.70, 0xd06bff, 0.024, 1], [1.42, 0xff7be6, 0.030, 0.85]]) {
    add(root, new THREE.TorusGeometry(rr, tb, 6, 48), flat(col, op < 1 ? { transparent: true, opacity: op, depthWrite: false } : {}), [0, 0.06, 0], [Math.PI / 2, 0, 0]);
  }
  // --- core dome: white-yellow hot dome with pink halo ---
  add(root, shadeGeo(new THREE.SphereGeometry(0.24, 20, 12, 0, TAU, 0, Math.PI * 0.5), 0xffd27a, { hi: 0xfffbe0, lo: 0.8, dir: [0.2, 0.9, 0.4] }), unlit(), [0, 0.06, 0], null, [1, 0.85, 1]);
  halo(root, V3(0, 0.14, 0), 0.34, 0xff7be6, 0.42);
  halo(root, V3(0, 0.10, 0), 0.20, 0xfff3c4, 0.75);
  // --- faint purple dome over the area ---
  const dome = add(root, new THREE.SphereGeometry(1.52, 40, 18, 0, TAU, 0, Math.PI * 0.56), new THREE.MeshBasicMaterial({ map: gravityDomeTex(), toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.95 }), [0, 0, 0]);
  add(root, new THREE.TorusGeometry(1.455, 0.026, 6, 56), flat(0xc07bff, { transparent: true, opacity: 0.55, depthWrite: false }), [0, 0.05, 0], [Math.PI / 2, 0, 0]);
  // --- pink comet arcs spiralling up from the disc toward the centre ---
  const arcs = [[0.4, 0.3], [0.4 + TAU / 3, 0.2], [0.4 + 2 * TAU / 3, 0.5]];
  for (const [a0, ph] of arcs) {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20, a = a0 + t * 2.3, rr = 1.32 * (1 - t) + 0.08 + 0.10 * Math.sin(t * Math.PI);
      pts.push(V3(Math.cos(a) * rr, 0.09 + Math.pow(t, 1.7) * 1.55 + 0.05 * Math.sin(t * 6 + ph), Math.sin(a) * rr));
    }
    root.add(new THREE.Mesh(ribbon(pts, t => 0.050 * (1 - t * 0.80), (t, c) => { c.set(0xff8fe8).lerp(new THREE.Color(0xa64bff), Math.min(1, t * 1.5)); }, 40, V3(0, 1, 0)), unlit({ side: THREE.DoubleSide })));
  }
  // --- faint central light column ---
  const beamTex = canvasTex(16, 128, (x, w, h) => { const gr = x.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,190,255,0.55)'); gr.addColorStop(0.4, 'rgba(190,110,255,0.22)'); gr.addColorStop(1, 'rgba(150,70,255,0.0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  add(root, new THREE.CylinderGeometry(0.055, 0.19, 1.7, 14, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide }), [0, 0.95, 0]);
  // --- gold and pink sparkles floating in the well ---
  const r = rng(51);
  for (let i = 0; i < 30; i++) {
    const a = r() * TAU, rr = 0.15 + r() * 1.25, y = 0.12 + r() * 1.9;
    sparkle(root, V3(Math.cos(a) * rr, y, Math.sin(a) * rr), 0.016 + r() * 0.030, r() < 0.62 ? 0xffd86a : (r() < 0.5 ? 0xfff0b8 : 0xff8fe8));
  }
  return { root };
}

// =====================================================================
// ASTRA — NOVA PULSE (Q): purple shockwave dome, golden core and orbs, arcs
// =====================================================================
function shockTex() {
  return canvasTex(512, 256, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); // canvas top = zenith
    gr.addColorStop(0.0, 'rgba(55,10,105,0.05)'); gr.addColorStop(0.30, 'rgba(95,25,175,0.24)'); gr.addColorStop(0.52, 'rgba(165,55,250,0.46)');
    gr.addColorStop(0.72, 'rgba(225,85,255,0.72)'); gr.addColorStop(0.86, 'rgba(255,110,230,0.80)'); gr.addColorStop(1.0, 'rgba(190,70,255,0.35)');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = rng(63);
    // flame-like magenta streaks rising from the equator
    for (let i = 0; i < 46; i++) {
      const x0 = r() * w, y0 = h * (0.55 + r() * 0.32), len = 20 + r() * 70, wob = (r() - 0.5) * 30;
      x.strokeStyle = `rgba(255,${130 + r() * 70 | 0},245,${0.12 + r() * 0.22})`; x.lineWidth = 1.5 + r() * 4; x.lineCap = 'round';
      x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(x0 + wob, y0 - len * 0.5, x0 + wob * 0.5, y0 - len); x.stroke();
    }
  });
}
function radialGlowTex(inner, outer) {
  return canvasTex(256, 256, (x, w, h) => {
    const c = w / 2, gr = x.createRadialGradient(c, c, 0, c, c, c);
    inner.forEach(([p, s]) => gr.addColorStop(p, s)); outer.forEach(([p, s]) => gr.addColorStop(p, s));
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
  });
}

function buildNovaPulse() {
  const root = new THREE.Group(); root.name = 'nova_pulse';
  // --- ground glow + shock rings ---
  add(root, new THREE.CircleGeometry(2.05, 48), new THREE.MeshBasicMaterial({ map: radialGlowTex([[0, 'rgba(255,170,90,0.75)'], [0.22, 'rgba(220,90,255,0.55)'], [0.55, 'rgba(140,45,240,0.32)']], [[1, 'rgba(70,15,150,0)']]), toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide }), [0, 0.015, 0], [-Math.PI / 2, 0, 0]);
  add(root, new THREE.TorusGeometry(1.80, 0.055, 6, 48), flat(0xb44cff, { transparent: true, opacity: 0.9, depthWrite: false }), [0, 0.035, 0], [Math.PI / 2, 0, 0]);
  add(root, new THREE.TorusGeometry(1.58, 0.028, 6, 48), flat(0xff7ae8, { transparent: true, opacity: 0.9, depthWrite: false }), [0, 0.05, 0], [Math.PI / 2, 0, 0]);

  // --- translucent purple shockwave shell (flattened sphere, waist ring bright) ---
  const R = 1.42, CY = 1.02;
  add(root, new THREE.SphereGeometry(R, 34, 18), new THREE.MeshBasicMaterial({ map: shockTex(), toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide }), [0, CY, 0], null, [1, 0.76, 1]);
  add(root, new THREE.TorusGeometry(R, 0.040, 6, 56), flat(0xff6ae0, { transparent: true, opacity: 0.95, depthWrite: false }), [0, CY, 0], [Math.PI / 2, 0, 0]);
  add(root, new THREE.TorusGeometry(R * 0.965, 0.030, 6, 56), flat(0xd45cff, { transparent: true, opacity: 0.65, depthWrite: false }), [0, CY + 0.42, 0], [Math.PI / 2, 0, 0], [1, 1, 0.86]);
  add(root, new THREE.TorusGeometry(R * 0.86, 0.034, 6, 48), flat(0xff8ce8, { transparent: true, opacity: 0.60, depthWrite: false }), [0, CY - 0.32, 0], [Math.PI / 2, 0, 0], [1, 1, 0.9]);

  // --- golden burst core ---
  const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  add(root, shadeGeo(new THREE.SphereGeometry(0.235, 18, 12), 0xff9d2c, { hi: 0xfff3c0, lo: 0.7 }), coreMat, [0, CY, 0]);
  halo(root, V3(0, CY, 0), 0.42, 0xffc45a, 0.40);
  halo(root, V3(0, CY, 0), 0.20, 0xfff6d2, 0.85);
  // glowing golden-orange orbs around the core
  const orbs = [[0.62, 0.95, 0.30, 0.17], [-0.55, 1.18, 0.28, 0.15], [-0.30, 0.80, -0.48, 0.13], [0.20, 1.62, -0.22, 0.14], [0.72, 0.52, 0.36, 0.105], [-0.85, 0.62, -0.15, 0.10], [0.12, 0.42, 0.62, 0.10]];
  for (const [ox, oy, oz, orad] of orbs) {
    add(root, shadeGeo(new THREE.SphereGeometry(orad, 14, 10), 0xff9a26, { hi: 0xfff2b8, lo: 0.62 }), coreMat, [ox, oy, oz]);
    halo(root, V3(ox, oy, oz), orad * 1.55, 0xffb23c, 0.30);
  }
  // burst rays from the core
  for (let k = 0; k < 12; k++) {
    const a = k * TAU / 12 + 0.2, y = (k % 3 - 1) * 0.36, dir = V3(Math.cos(a), y, Math.sin(a)).normalize();
    const len = 0.52 + (k % 2) * 0.18 + (k % 3 === 0 ? 0.2 : 0);
    const m = add(root, new THREE.ConeGeometry(0.036, len, 5), flat(k % 2 ? 0xfff0b4 : 0xffd06a), null);
    m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); m.position.set(dir.x * (0.26 + len / 2), CY + dir.y * (0.26 + len / 2), dir.z * (0.26 + len / 2));
  }
  // gold lightning arcs from the orbs to the core
  const rr = rng(87);
  for (const [ox, oy, oz] of orbs) {
    const from = V3(ox, oy, oz), to = V3(0, CY, 0), pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6, p = from.clone().lerp(to, t);
      if (i > 0 && i < 6) { p.x += (rr() - 0.5) * 0.24; p.y += (rr() - 0.5) * 0.24; p.z += (rr() - 0.5) * 0.24; }
      pts.push(p);
    }
    root.add(new THREE.Mesh(ribbon(pts, () => 0.022, (t, c) => { c.set(0xffe98c).lerp(new THREE.Color(0xffb040), t); }, 26, V3(0.3, 0.2, 1)), unlit({ side: THREE.DoubleSide })));
  }
  // dark purple star shards half sunk in the ground at the rim
  for (let k = 0; k < 9; k++) {
    const a = k * TAU / 9 + 0.4, r = 1.28 + (k % 3) * 0.10;
    const g = shadeGeo(new THREE.OctahedronGeometry(0.17 + (k % 2) * 0.06, 0), 0x4a1088, { hi: 0xb05cff, lo: 0.45 });
    const m = add(root, g, coreMat, [Math.cos(a) * r, 0.10 + (k % 3) * 0.05, Math.sin(a) * r], [rr() * 3, rr() * 3, rr() * 3], [1.5, 0.75, 0.9]); m.rotation.y = a;
  }
  // orange / gold / magenta sparks
  for (let i = 0; i < 34; i++) {
    const a = rr() * TAU, r = 0.5 + rr() * 1.35, y = 0.1 + rr() * 2.3;
    sparkle(root, V3(Math.cos(a) * r, y, Math.sin(a) * r), 0.016 + rr() * 0.030, rr() < 0.55 ? 0xffc04a : (rr() < 0.6 ? 0xffe9a0 : 0xff7ae8));
  }
  return { root };
}

// =====================================================================
// ASTRA — NEBULA (E): two purple smoke clouds with a warm glowing core
// =====================================================================
function nebulaTex(seed) {
  return canvasTex(256, 128, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); // canvas top = top of cloud
    gr.addColorStop(0.0, '#3a0f66'); gr.addColorStop(0.28, '#57209a'); gr.addColorStop(0.55, '#7b30c4'); gr.addColorStop(0.8, '#8f42d8'); gr.addColorStop(1.0, '#4f168e');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = rng(seed);
    // soft darker blotches and bright violet swirl wisps
    for (let i = 0; i < 16; i++) {
      x.fillStyle = `rgba(40,10,80,${0.10 + r() * 0.16})`;
      x.beginPath(); x.ellipse(r() * w, r() * h, 12 + r() * 30, 8 + r() * 16, r() * 3, 0, TAU); x.fill();
    }
    for (let i = 0; i < 22; i++) {
      const x0 = r() * w, y0 = h * (0.25 + r() * 0.6), len = 20 + r() * 46, wob = (r() - 0.5) * 26;
      x.strokeStyle = `rgba(208,140,255,${0.12 + r() * 0.22})`; x.lineWidth = 1.2 + r() * 3.0; x.lineCap = 'round';
      x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(x0 + wob, y0 - len * 0.5, x0 + wob * 0.4, y0 - len); x.stroke();
    }
    for (let i = 0; i < 20; i++) { x.fillStyle = `rgba(240,200,255,${0.25 + r() * 0.4})`; x.fillRect(r() * w, r() * h, 1.6, 1.6); }
  });
}

function buildNebula() {
  const root = new THREE.Group(); root.name = 'nebula';
  const r = rng(33);
  const cloudMat = [new THREE.MeshBasicMaterial({ map: nebulaTex(3), toneMapped: false }), new THREE.MeshBasicMaterial({ map: nebulaTex(8), toneMapped: false })];
  const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const buildCloud = (cx, cz, R, texI, seed) => {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); root.add(g);
    const rr = rng(seed);
    const a0 = 0.42; // direction of the glowing opening (toward the viewer side)
    // main dome + lobes around the base and crown (cauliflower silhouette), leaving a gap at a0 for the core
    const lobes = [[0, R * 0.62, 0, R, [1.06, 0.92, 1.06]]];
    for (let k = 0; k < 5; k++) {
      const a = a0 + TAU * (k + 0.55) / 5 + (rr() - 0.5) * 0.22, rad = R * (0.40 + rr() * 0.12);
      lobes.push([Math.cos(a) * R * 0.74, R * (0.28 + rr() * 0.10), Math.sin(a) * R * 0.74, rad, [1.05, 0.88, 1.05]]);
    }
    for (let k = 0; k < 2; k++) {
      const a = a0 + Math.PI + (k - 0.5) * 1.5, rad = R * (0.34 + rr() * 0.10);
      lobes.push([Math.cos(a) * R * 0.36, R * (0.98 + rr() * 0.10), Math.sin(a) * R * 0.36, rad, [1.0, 0.88, 1.0]]);
    }
    for (const [lx, ly, lz, lr, sc] of lobes) {
      add(g, new THREE.SphereGeometry(lr, 18, 12), cloudMat[texI], [lx, ly, lz], [0, rr() * TAU, 0], sc);
    }
    // glowing orange core at the bottom front, wrapped by a purple lip
    const fx = Math.cos(a0) * R * 0.80, fz = Math.sin(a0) * R * 0.80, fy = R * 0.36;
    const cr = R * 0.42;
    add(g, shadeGeo(new THREE.SphereGeometry(cr, 16, 11), 0xff8a22, { hi: 0xffe6a0, lo: 0.6, dir: [Math.cos(a0) * 0.5, 0.45, Math.sin(a0) * 0.5] }), coreMat, [fx, fy, fz], null, [1.10, 0.95, 1.10]);
    halo(g, V3(fx * 1.04, fy, fz * 1.04), cr * 0.62, 0xffe7a6, 0.9);
    halo(g, V3(fx * 1.02, fy, fz * 1.02), cr * 1.22, 0xff9a2e, 0.36);
    const lip = add(g, new THREE.TorusGeometry(cr * 0.96, cr * 0.26, 7, 20, Math.PI * 1.45), cloudMat[texI], [fx * 0.86, fy + 0.02, fz * 0.86]);
    lip.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(Math.cos(a0), 0.18, Math.sin(a0)).normalize()); lip.rotateZ(-0.75);
    // wisps floating above the cloud
    for (let k = 0; k < 3; k++) {
      const a = rr() * TAU, rad = R * (0.13 + rr() * 0.07);
      add(g, new THREE.SphereGeometry(rad, 10, 8), cloudMat[texI], [Math.cos(a) * R * 0.50, R * (1.14 + rr() * 0.26), Math.sin(a) * R * 0.50], [rr(), rr() * 3, 0], [1.2, 0.72, 1.2]);
    }
    // faint purple ground vignette
    add(g, new THREE.CircleGeometry(R * 1.45, 32), new THREE.MeshBasicMaterial({ map: radialGlowTex([[0, 'rgba(70,20,130,0.45)'], [0.6, 'rgba(60,15,110,0.22)']], [[1, 'rgba(40,8,80,0)']]), toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide }), [0, 0.012, 0], [-Math.PI / 2, 0, 0]);
    // sparks in the smoke
    for (let i = 0; i < 7; i++) { const a = rr() * TAU, rad = R * (0.3 + rr() * 0.75); sparkle(g, V3(Math.cos(a) * rad, R * (0.2 + rr() * 0.85), Math.sin(a) * rad), 0.018 + rr() * 0.02, rr() < 0.5 ? 0xffc45a : 0xd68cff); }
  };
  buildCloud(-0.62, 0.05, 0.95, 0, 71);
  buildCloud(0.86, -0.10, 0.66, 1, 29);
  return { root };
}

// =====================================================================
// ASTRA — COSMIC DIVIDE (X): tall starry violet wall with crystal crown
// =====================================================================
function cosmicWallTex() {
  return canvasTex(1024, 512, (x, w, h) => {
    // canvas top = wall top
    const gr = x.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0.0, '#a637f2'); gr.addColorStop(0.08, '#8a24de'); gr.addColorStop(0.28, '#6d16c0'); gr.addColorStop(0.52, '#560f9e');
    gr.addColorStop(0.76, '#6c1ab6'); gr.addColorStop(0.92, '#9532dc'); gr.addColorStop(1.0, '#c457ff');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    // soft light patches
    for (const [px, py, pr, col] of [[0.18, 0.2, 160, 'rgba(200,90,255,0.16)'], [0.72, 0.35, 190, 'rgba(150,50,240,0.18)'], [0.48, 0.72, 150, 'rgba(210,100,255,0.12)']]) {
      const g2 = x.createRadialGradient(px * w, py * h, 0, px * w, py * h, pr); g2.addColorStop(0, col); g2.addColorStop(1, 'rgba(90,20,170,0)'); x.fillStyle = g2; x.fillRect(0, 0, w, h);
    }
    // faint diagonal light arcs and big rings (the wall's "cosmic lines")
    const r = rng(101);
    for (let i = 0; i < 7; i++) {
      const x0 = -80 + i * 170 + r() * 40, y0 = h * (0.2 + r() * 0.75);
      x.strokeStyle = `rgba(236,170,255,${0.10 + r() * 0.12})`; x.lineWidth = 5 + r() * 16; x.lineCap = 'round';
      x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(x0 + 190, y0 - 130, x0 + 420, y0 - 240 - r() * 80); x.stroke();
    }
    for (const [cx, cy, cr] of [[0.28, 0.45, 190], [0.78, 0.55, 230], [0.55, 0.2, 130]]) {
      x.strokeStyle = 'rgba(226,150,255,0.16)'; x.lineWidth = 3; x.beginPath(); x.arc(cx * w, cy * h, cr, 0.2, 4.4); x.stroke();
      x.strokeStyle = 'rgba(226,150,255,0.10)'; x.lineWidth = 2; x.beginPath(); x.arc(cx * w, cy * h, cr - 46, 1.2, 5.6); x.stroke();
    }
    // stars: tiny pink/gold/white dots
    for (let i = 0; i < 520; i++) {
      const sx = r() * w, sy = r() * h, rad = 0.5 + r() * 1.5, k = r();
      x.fillStyle = k < 0.45 ? `rgba(255,225,246,${0.45 + r() * 0.5})` : (k < 0.8 ? `rgba(255,200,140,${0.4 + r() * 0.45})` : `rgba(255,255,255,${0.5 + r() * 0.4})`);
      x.beginPath(); x.arc(sx, sy, rad, 0, TAU); x.fill();
    }
    // a few larger star glints with a cross
    for (let i = 0; i < 16; i++) {
      const sx = r() * w, sy = r() * h, s = 5 + r() * 9;
      x.strokeStyle = 'rgba(255,225,250,0.75)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(sx - s, sy); x.lineTo(sx + s, sy); x.moveTo(sx, sy - s); x.lineTo(sx, sy + s); x.stroke();
      x.fillStyle = 'rgba(255,240,255,0.95)'; x.beginPath(); x.arc(sx, sy, 1.8, 0, TAU); x.fill();
    }
    // faint constellation lines
    for (let k = 0; k < 4; k++) {
      let px = r() * w, py = h * (0.15 + r() * 0.7);
      x.strokeStyle = 'rgba(255,200,250,0.22)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py);
      for (let j = 0; j < 5; j++) { px += (r() - 0.3) * 80; py += (r() - 0.5) * 60; x.lineTo(px, py); }
      x.stroke();
    }
  });
}

function buildCosmicDivide() {
  const root = new THREE.Group(); root.name = 'cosmic_divide';
  const W = 8.4, H = 3.5;
  const topOff = u => 0.07 * Math.sin(u * 21 + 0.4) + 0.05 * Math.sin(u * 47 + 1.3);
  const surf = (u, v) => {
    const x = (u - 0.5) * W;
    const y = Math.max(0, v * H + topOff(u) * v * v);
    const z = 0.42 * (1 - Math.pow(2 * u - 1, 2)) + 0.05 * Math.sin(u * 17 + v * 4.5);
    return [x, y, z];
  };
  // --- the starry wall sheet ---
  const wall = add(root, sheet(36, 10, surf), new THREE.MeshBasicMaterial({ map: cosmicWallTex(), toneMapped: false, transparent: true, opacity: 0.93, depthWrite: false, side: THREE.DoubleSide }));
  // --- glowing rim tubes: top, bottom and both vertical edges ---
  const edge = (fn, r, col, segs = 44, op = 1) => {
    const pts = []; for (let i = 0; i <= segs; i++) { const [x, y, z] = fn(i / segs); pts.push(V3(x, y, z)); }
    const m = tube(pts, r, col, segs * 2, 5, op < 1 ? { transparent: true, opacity: op, depthWrite: false } : {}); root.add(m); return m;
  };
  edge(u => surf(u, 1), 0.052, 0xff6ae6, 44);
  edge(u => surf(u, 0), 0.060, 0xff6ae6, 44);
  edge(u => { const p = surf(u, 0); return [p[0], p[1] + 0.14, p[2]]; }, 0.085, 0xc04cff, 30, 0.35);
  edge(u => surf(0, u), 0.060, 0xd45cff, 14);
  edge(u => surf(1, u), 0.060, 0xd45cff, 14);
  edge(u => { const p = surf(0, u); return [p[0] + 0.05, p[1], p[2] + 0.03]; }, 0.11, 0xa637f2, 12, 0.30);
  edge(u => { const p = surf(1, u); return [p[0] - 0.05, p[1], p[2] + 0.03]; }, 0.11, 0xa637f2, 12, 0.30);

  // --- crystal crown along the top edge (deep violet shards with magenta highlight faces) ---
  const r = rng(303);
  const matDark = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const shardAt = (u, len, rad, tilt, colBase, colHi) => {
    const p = surf(u, 1);
    const g = new THREE.Group(); g.position.set(p[0], p[1] - 0.04, p[2]); root.add(g);
    g.rotation.z = tilt; g.rotation.x = (r() - 0.5) * 0.35; g.rotation.y = (r() - 0.5) * 0.6;
    add(g, shadeGeo(shardGeo(len, rad, 5), colBase, { hi: colHi, lo: 0.45, dir: [0.6, 0.6, 0.5] }), matDark);
    // small companion crystal
    const g2 = new THREE.Group(); g2.position.set(rad * 0.7, 0, 0.05); g2.rotation.z = -tilt * 0.4 + 0.25; g.add(g2);
    add(g2, shadeGeo(shardGeo(len * 0.42, rad * 0.55, 4), 0x5a1ab4, { hi: 0xe07bff, lo: 0.55, dir: [0.5, 0.7, 0.4] }), matDark);
  };
  const crown = [[0.02, 0.92, 0.20, 0.26], [0.07, 0.62, 0.15, 0.14], [0.12, 0.46, 0.12, 0.05], [0.17, 0.34, 0.10, -0.08], [0.24, 0.30, 0.10, -0.22],
    [0.34, 0.42, 0.12, -0.05], [0.41, 0.24, 0.09, 0.08], [0.50, 0.50, 0.14, 0.02], [0.59, 0.24, 0.09, -0.10], [0.67, 0.40, 0.12, 0.06],
    [0.77, 0.32, 0.10, 0.22], [0.84, 0.48, 0.13, 0.06], [0.89, 0.70, 0.16, -0.10], [0.94, 0.98, 0.21, -0.24], [0.985, 0.60, 0.14, -0.34],
    [0.30, 0.20, 0.08, 0.30], [0.72, 0.22, 0.08, -0.30], [0.55, 0.22, 0.08, 0.12]];
  for (const [u, len, rad, tilt] of crown) shardAt(u, len, rad, tilt, 0x2b0c66, 0xb44cff);

  // --- small floating stars in front of the wall for 3D sparkle ---
  for (let i = 0; i < 34; i++) {
    const u = r(), v = 0.08 + r() * 0.88, p = surf(u, v);
    const col = r() < 0.5 ? 0xffd88a : (r() < 0.6 ? 0xffb0f0 : 0xffffff);
    sparkle(root, V3(p[0], p[1], p[2] + 0.08 + r() * 0.25), 0.015 + r() * 0.026, col);
  }
  // --- ground glow strip under the wall ---
  const gp = []; for (let i = 0; i <= 30; i++) { const p = surf(i / 30, 0); gp.push(V3(p[0], 0.03, p[2] + 0.14)); }
  root.add(new THREE.Mesh(ribbon(gp, t => 0.10 * (0.7 + 0.3 * Math.sin(t * 34)), (t, c) => { c.set(0xd45cff).lerp(new THREE.Color(0x7a1fd0), 0.4 + 0.3 * Math.sin(t * 19)); }, 60, V3(0, 1, 0)), unlit({ side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false })));
  return { root };
}

export const BUILD = {
  guiding_light: buildGuidingLight,
  seekers: buildSeekers,
  gravity_well: buildGravityWell,
  nova_pulse: buildNovaPulse,
  nebula: buildNebula,
  cosmic_divide: buildCosmicDivide,
};
