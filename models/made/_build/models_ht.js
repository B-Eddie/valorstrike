// Harbor (Cascade, Cove, High Tide, Reckoning) and Tejo (Special Delivery, Guided Salvo, Armageddon)
// builders. Same house style as models.js: three.js r170, colours via canvas textures / vertex colours,
// unlit (MeshBasicMaterial) for glow. Exported through build_ht.html.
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

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; return t;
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

// curved sheet: fn(u, v) -> [x, y, z]; u along width (0..1), v up the profile (0 base .. 1 crest)
function sheet(cols, rows, fn) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows; const p = fn(u, v);
      pos.push(p[0], p[1], p[2]); uv.push(u, v);
    }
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

// flowing water texture: vertical gradient stops [[p, colour], ...] (p=0 base .. 1 top) + streaks + caustic blotches
function waterTex(stops, seed, streakCol = 'rgba(225,255,255,0.30)', blobs = 22, streakN = 46) {
  return canvasTex(512, 256, (x, w, h) => {
    const gr = x.createLinearGradient(0, h, 0, 0);
    for (const [p, c] of stops) gr.addColorStop(p, c);
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < blobs; i++) {
      x.fillStyle = `rgba(${150 + r() * 90 | 0},${225 + r() * 30 | 0},${235 + r() * 20 | 0},${0.05 + r() * 0.10})`;
      x.beginPath(); x.ellipse(r() * w, r() * h, 14 + r() * 46, 6 + r() * 14, (r() - 0.5) * 0.7, 0, TAU); x.fill();
    }
    for (let i = 0; i < streakN; i++) {
      const x0 = r() * w, y0 = h * (0.1 + r() * 0.9), len = 20 + r() * 70, wob = (r() - 0.5) * 16;
      x.strokeStyle = r() < 0.25 ? 'rgba(255,255,255,0.42)' : streakCol; x.lineWidth = 0.8 + r() * 2.2;
      x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(x0 + wob, y0 - len * 0.5, x0 + wob * 0.4, y0 - len); x.stroke();
    }
  });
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

function tube(pts, r, color, segs = 14, rad = 5) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(curve, segs, r, rad, false);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, toneMapped: false }));
}

function spiralPts(cx, cy, cz, r0, r1, turns, phase, dir, n = 26, lift = 0.10) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = phase + t * turns * TAU * dir, r = r0 + (r1 - r0) * Math.pow(t, 0.85);
    pts.push(V3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + lift * Math.sin(t * Math.PI)));
  }
  return pts;
}

// gold curl (spiral) with a small tip bead
function goldCurl(parent, cx, cy, cz, r, turns, phase, dir = 1, thick = 0.042, color = 0xf2c35c) {
  const pts = spiralPts(cx, cy, cz, 0.02, r, turns, phase, dir);
  parent.add(tube(pts, thick, color, 30, 6));
  const tip = new THREE.Mesh(new THREE.SphereGeometry(thick * 1.25, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffe9a6, toneMapped: false }));
  tip.position.copy(pts[pts.length - 1]); parent.add(tip);
}

// foam blobs along a list of points
function foamBlobs(parent, pts, seed, rMin = 0.05, rMax = 0.11, color = 0xf6ffff) {
  const r = rng(seed);
  const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  for (const p of pts) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(rMin + r() * (rMax - rMin), 0), mat);
    s.position.set(p.x + (r() - 0.5) * 0.08, p.y + (r() - 0.5) * 0.08, p.z + (r() - 0.5) * 0.08);
    s.rotation.set(r() * 3, r() * 3, r() * 3); s.scale.y = 0.8 + r() * 0.4; parent.add(s);
  }
}

// faceted diamond / flame shard along +Y, base at y=0, widest around waist
function shardGeo(len, rad, sides = 4, waist = 0.34) {
  const prof = [[0.0, 0.0], [rad * 0.72, len * waist * 0.55], [rad, len * waist], [rad * 0.82, len * (waist + 0.30)], [rad * 0.36, len * (waist + 0.56)], [0.0, len]];
  const pts = prof.map(([rr, y]) => new THREE.Vector2(rr, y));
  return new THREE.LatheGeometry(pts, sides);
}

function dirFromY(dir) { return new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize()); }

// =====================================================================
// HARBOR — CASCADE (C): wall of teal water with gold swirl curls and white foam
// =====================================================================
function buildCascade() {
  const root = new THREE.Group(); root.name = 'cascade';
  const W = 3.5, H = 3.2;
  const topH = u => 1 - 0.10 * Math.pow(Math.abs(u - 0.5) * 2, 2.2);
  const surf = (u, v) => {
    const x = (u - 0.5) * W * (1 + 0.045 * Math.sin(v * 5.2 + 1.0));
    const y = v * H * topH(u) + 0.06 * Math.sin(u * 12.0) * v * v;
    const z = 0.18 * Math.sin(u * TAU * 1.15 + v * 2.6) * (0.3 + 0.7 * v) + 0.46 * Math.pow(v, 2.7) + 0.05 * Math.sin(u * 17 + v * 6);
    return [x, y, z];
  };
  const tex = waterTex([[0, '#063a5c'], [0.22, '#0b6584'], [0.5, '#0f92ad'], [0.78, '#22c3cf'], [1, '#7ff0ea']], 31, 'rgba(200,255,250,0.30)', 26, 54);
  const wall = new THREE.Mesh(sheet(28, 16, surf), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }));
  root.add(wall);
  // white foam crest along the top
  const crestPts = [];
  for (let i = 0; i <= 14; i++) { const u = 0.02 + 0.96 * i / 14; const p = surf(u, 1); crestPts.push(V3(p[0], p[1] + 0.03 + 0.045 * Math.sin(i * 2.1), p[2] + 0.04)); }
  const crest = new THREE.Mesh(ribbon(crestPts, t => 0.10 * (0.55 + 0.65 * Math.sin(t * Math.PI)) * (0.8 + 0.25 * Math.sin(t * 41)), (t, c) => { c.set(0xf2ffff).lerp(new THREE.Color(0x8fe6ee), 0.25 + 0.2 * Math.sin(t * 19)); }, 46, V3(0, 0, 1)), unlit({ side: THREE.DoubleSide }));
  root.add(crest);
  foamBlobs(root, crestPts.filter((_, i) => i % 2 === 0).map((p, i) => V3(p.x, p.y + 0.06, p.z)), 5, 0.05, 0.10);
  // foam band at the base
  const basePts = [];
  for (let i = 0; i <= 12; i++) { const u = i / 12; const p = surf(u, 0); basePts.push(V3(p[0], 0.05 + 0.03 * Math.sin(i * 2.3), p[2] + 0.06)); }
  root.add(new THREE.Mesh(ribbon(basePts, t => 0.075 * (0.6 + 0.5 * Math.sin(t * Math.PI)), (t, c) => { c.set(0xe8fbff).lerp(new THREE.Color(0x5fd2de), 0.3); }, 36, V3(0, 0, 1)), unlit({ side: THREE.DoubleSide })));
  foamBlobs(root, basePts.filter((_, i) => i % 2 === 1), 9, 0.045, 0.085, 0xeafcff);
  // gold swirl curls (the signature Harbor gold spirals)
  goldCurl(root, -1.05, 2.62, 0.42, 0.30, 1.35, 0.4, 1, 0.046);
  goldCurl(root, 1.08, 2.55, 0.42, 0.27, 1.30, 2.6, -1, 0.044);
  goldCurl(root, -1.28, 1.55, 0.26, 0.21, 1.15, 1.2, -1, 0.038, 0xe2b04e);
  goldCurl(root, 1.22, 1.30, 0.28, 0.19, 1.10, 0.2, 1, 0.036, 0xe2b04e);
  goldCurl(root, 0.15, 0.62, 0.34, 0.17, 1.0, 2.0, 1, 0.032, 0xd9a544);
  goldCurl(root, -0.42, 1.15, 0.36, 0.15, 1.0, 4.0, -1, 0.032, 0xd9a544);
  return { root };
}

// =====================================================================
// HARBOR — COVE (Q): teal water dome with cream/gold shell swirls
// =====================================================================
function coveTex() {
  return canvasTex(512, 256, (x, w, h) => {
    const gr = x.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, '#0c4878'); gr.addColorStop(0.45, '#1278a6'); gr.addColorStop(0.8, '#2fb0c6'); gr.addColorStop(1, '#63d6dc');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = rng(52);
    // soft lighter water patches
    for (let i = 0; i < 26; i++) {
      x.fillStyle = `rgba(170,240,245,${0.04 + r() * 0.08})`;
      x.beginPath(); x.ellipse(r() * w, r() * h, 18 + r() * 44, 8 + r() * 16, r() * 3, 0, TAU); x.fill();
    }
    // cream swirl bands (shell spirals) drawn as thick tapered arcs, wrapping around the dome
    const bands = 6;
    for (let b = 0; b < bands; b++) {
      const x0 = (b + 0.5) * w / bands + (r() - 0.5) * 14;
      for (let pass = 0; pass < 2; pass++) {
        x.strokeStyle = pass === 0 ? 'rgba(214,172,96,0.95)' : 'rgba(250,240,214,0.96)';
        x.lineWidth = pass === 0 ? 20 : 12; x.lineCap = 'round';
        x.beginPath(); x.moveTo(x0, h * 0.96);
        x.bezierCurveTo(x0 - 46, h * 0.66, x0 + 52, h * 0.42, x0 - 22, h * 0.12);
        x.stroke();
      }
      // small curl hook at the top of each band
      x.strokeStyle = 'rgba(250,240,214,0.95)'; x.lineWidth = 9; x.lineCap = 'round';
      x.beginPath(); x.arc(x0 - 22, h * 0.11, 13, 0.2, Math.PI * 1.7); x.stroke();
    }
    // two horizontal wave ring lines
    for (const yy of [h * 0.70, h * 0.38]) {
      x.strokeStyle = 'rgba(250,240,214,0.55)'; x.lineWidth = 5;
      x.beginPath(); for (let i = 0; i <= w; i += 8) { const yv = yy + Math.sin(i / w * TAU * 3) * 7; if (i === 0) x.moveTo(i, yv); else x.lineTo(i, yv); } x.stroke();
    }
  });
}

function buildCove() {
  const root = new THREE.Group(); root.name = 'cove';
  const R = 2.0;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 36, 18, 0, TAU, 0, Math.PI * 0.5), new THREE.MeshBasicMaterial({ map: coveTex(), toneMapped: false, side: THREE.DoubleSide }));
  root.add(dome);
  // cream/gold spiral ridges on the surface (real geometry over the painted swirls)
  const ridge = (phi0, turns, color, thick, off) => {
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18; const th = 0.12 + t * (Math.PI * 0.47); const phi = phi0 + t * turns * TAU * 0.55;
      const rr = R + off;
      pts.push(V3(Math.sin(th) * Math.cos(phi) * rr, Math.cos(th) * rr, Math.sin(th) * Math.sin(phi) * rr));
    }
    root.add(tube(pts, thick, color, 26, 6));
  };
  for (let k = 0; k < 6; k++) {
    ridge(k * TAU / 6 + 0.2, 0.42, 0xe6c47c, 0.050, 0.015);
    ridge(k * TAU / 6 + 0.2 + 0.09, 0.42, 0xfaf0d6, 0.040, 0.045);
  }
  // gold curl at the crown
  const crown = new THREE.Group(); crown.position.y = R - 0.02; root.add(crown);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.36, 0.07, 20), new THREE.MeshBasicMaterial({ color: 0xd9ae5a, toneMapped: false })); disc.position.y = 0.02; crown.add(disc);
  const cp = []; for (let i = 0; i <= 30; i++) { const t = i / 30, a = t * TAU * 1.6, rr = 0.03 + t * 0.24; cp.push(V3(Math.cos(a) * rr, 0.09 + t * 0.05, Math.sin(a) * rr)); }
  crown.add(tube(cp, 0.035, 0xf6d98a, 30, 6));
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3cc, toneMapped: false })); bead.position.y = 0.10; crown.add(bead);
  // cream foam ring at the base
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.085, 8, 48), new THREE.MeshBasicMaterial({ color: 0xf6ecd2, toneMapped: false }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.04; root.add(ring);
  // scalloped foam collar
  const collarPts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU; collarPts.push(V3(Math.cos(a) * (R + 0.04), 0.06 + 0.05 * Math.abs(Math.sin(i * 2.6)), Math.sin(a) * (R + 0.04))); }
  root.add(new THREE.Mesh(ribbon(collarPts, t => 0.075, (t, c) => c.set(0xfff8e4), 40, V3(0, 1, 0)), unlit({ side: THREE.DoubleSide })));
  // sparkle beads floating near the surface
  const r = rng(88);
  for (let i = 0; i < 9; i++) {
    const th = 0.35 + r() * 1.0, ph = r() * TAU, rr = R + 0.14;
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.045 + r() * 0.03, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xfff0c0 : 0xbdf8ff, toneMapped: false }));
    s.position.set(Math.sin(th) * Math.cos(ph) * rr, Math.cos(th) * rr, Math.sin(th) * Math.sin(ph) * rr); root.add(s);
  }
  return { root };
}

// =====================================================================
// HARBOR — HIGH TIDE (E): long rolling wave wall, sand-froth base to teal crest
// =====================================================================
function buildHighTide() {
  const root = new THREE.Group(); root.name = 'high-tide';
  const W = 8.4;
  const hAt = x => 2.35 + 0.32 * Math.sin(x * 0.85 + 0.3) + 0.16 * Math.sin(x * 2.0 + 1.0);
  const surf = (u, v) => {
    const x = (u - 0.5) * W, H = hAt(x);
    const y = H * Math.pow(Math.sin(v * Math.PI * 0.5), 0.92);
    const z = 0.10 + 0.62 * Math.pow(v, 2.3) + 0.10 * Math.sin(x * 1.7 + v * 3.0) * v;
    return [x, y, z];
  };
  const tex = waterTex([[0, '#f3e6c8'], [0.10, '#fbf3e2'], [0.26, '#9bd6d4'], [0.48, '#2194b6'], [0.72, '#1b9fc2'], [0.9, '#45d2da'], [1, '#9ff4ee']], 77, 'rgba(255,250,235,0.36)', 24, 60);
  root.add(new THREE.Mesh(sheet(40, 12, surf), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide })));
  // white foam crest
  const crestPts = [];
  for (let i = 0; i <= 22; i++) { const u = 0.015 + 0.97 * i / 22; const p = surf(u, 1); crestPts.push(V3(p[0], p[1] + 0.05 + 0.05 * Math.sin(i * 1.9), p[2] + 0.05)); }
  root.add(new THREE.Mesh(ribbon(crestPts, t => 0.115 * (0.5 + 0.7 * Math.sin(t * Math.PI)) * (0.82 + 0.25 * Math.sin(t * 53)), (t, c) => { c.set(0xf6ffff).lerp(new THREE.Color(0x8fe6ee), 0.22 + 0.18 * Math.sin(t * 23)); }, 56, V3(0, 0, 1)), unlit({ side: THREE.DoubleSide })));
  foamBlobs(root, crestPts.filter((_, i) => i % 2 === 0).map(p => V3(p.x, p.y + 0.07, p.z)), 12, 0.055, 0.12);
  // sand / froth band along the base
  const basePts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; const p = surf(u, 0); basePts.push(V3(p[0], 0.05 + 0.03 * Math.sin(i * 2.4), p[2] + 0.08)); }
  root.add(new THREE.Mesh(ribbon(basePts, t => 0.085 * (0.6 + 0.5 * Math.sin(t * Math.PI)), (t, c) => { c.set(0xfff8e8).lerp(new THREE.Color(0xe8d4ac), 0.35); }, 44, V3(0, 0, 1)), unlit({ side: THREE.DoubleSide })));
  // gold curls along the front base and lower face
  const curls = [[-3.3, 0.30, 0.46, 0.22, 1, 0.040], [-1.75, 0.26, 0.52, 0.24, -1, 0.042], [-0.2, 0.28, 0.50, 0.21, 1, 0.040], [1.35, 0.26, 0.52, 0.24, -1, 0.042], [2.85, 0.30, 0.46, 0.22, 1, 0.040], [-1.0, 1.05, 0.38, 0.17, 1, 0.032], [0.85, 0.95, 0.40, 0.16, -1, 0.030], [2.1, 0.85, 0.42, 0.15, 1, 0.030]];
  curls.forEach(([x, y, z, r, dir, th], i) => goldCurl(root, x, y, z, r, 1.2, i * 1.3, dir, th, i < 5 ? 0xf2c35c : 0xdcaa4c));
  return { root };
}

// =====================================================================
// HARBOR — RECKONING (X): dark navy breaker curling over, gold curls, white spray
// =====================================================================
function buildReckoning() {
  const root = new THREE.Group(); root.name = 'reckoning';
  const W = 3.8;
  const H0 = 3.45;
  // profile: rises to (z=0.42, y=H-0.95) then curls over forward as a hook
  function prof(s, u) {
    const H = H0 + 0.18 * Math.sin(u * 4.2 + 0.5);
    const r = 0.60 + 0.05 * Math.sin(u * 5.1);
    if (s < 0.70) {
      const k = s / 0.70;
      return [0.05 + 0.40 * Math.pow(k, 1.8), 0.08 + (H - 1.05) * Math.pow(k, 1.22)];
    }
    const k = (s - 0.70) / 0.30;                 // 0..1 around the hook
    const phi = Math.PI - k * 2.25;              // PI -> ~0.89 rad: over the top and down the lip
    const zc = 0.45 + r, yc = H - 1.0;
    return [zc + r * Math.cos(phi), yc + r * Math.sin(phi)];
  }
  const surf = (u, v) => {
    const x = (u - 0.5) * W; const [z, y] = prof(v, u);
    const zz = z + 0.09 * Math.sin(u * TAU * 1.3 + v * 3.2) + 0.04 * Math.sin(u * 19 + v * 9);
    return [x, y, zz];
  };
  const tex = waterTex([[0, '#0a1836'], [0.28, '#122f60'], [0.55, '#184a80'], [0.78, '#227aa8'], [0.92, '#3aa8c4'], [1, '#7fe2e4']], 121, 'rgba(190,240,255,0.34)', 22, 54);
  root.add(new THREE.Mesh(sheet(30, 22, surf), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide })));
  // white foam along the lip (the far edge of the hook)
  const lipPts = [];
  for (let i = 0; i <= 18; i++) { const u = 0.02 + 0.96 * i / 18; const p = surf(u, 1); lipPts.push(V3(p[0], p[1] + 0.02 + 0.04 * Math.sin(i * 2.3), p[2] + 0.05)); }
  root.add(new THREE.Mesh(ribbon(lipPts, t => 0.10 * (0.55 + 0.65 * Math.sin(t * Math.PI)) * (0.8 + 0.25 * Math.sin(t * 47)), (t, c) => { c.set(0xf4ffff).lerp(new THREE.Color(0x8fdcf0), 0.3); }, 44, V3(0, 0, 1)), unlit({ side: THREE.DoubleSide })));
  // foam along the outer back of the curl
  const backPts = [];
  for (let i = 0; i <= 14; i++) { const u = 0.05 + 0.9 * i / 14; const p = surf(u, 0.80); backPts.push(V3(p[0], p[1] + 0.08, p[2] - 0.02)); }
  root.add(new THREE.Mesh(ribbon(backPts, t => 0.085 * (0.5 + 0.6 * Math.sin(t * Math.PI)), (t, c) => { c.set(0xe6fbff).lerp(new THREE.Color(0x62bfe0), 0.35); }, 36, V3(0, 0, 0.4)), unlit({ side: THREE.DoubleSide })));
  // spray drops around the lip
  const r = rng(303);
  const spray = [];
  for (let i = 0; i < 16; i++) { const u = 0.05 + r() * 0.9; const p = surf(u, 0.9 + r() * 0.1); spray.push(V3(p[0] + (r() - 0.5) * 0.2, p[1] - 0.15 + r() * 0.3, p[2] + 0.12 + r() * 0.22)); }
  foamBlobs(root, spray, 44, 0.035, 0.085, 0xf2ffff);
  // foam blobs along the base
  const basePts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; const p = surf(u, 0); basePts.push(V3(p[0], 0.05 + 0.03 * Math.sin(i * 2.5), p[2] + 0.09)); }
  root.add(new THREE.Mesh(ribbon(basePts, t => 0.08 * (0.6 + 0.5 * Math.sin(t * Math.PI)), (t, c) => { c.set(0xe9fbff).lerp(new THREE.Color(0x5ab6d8), 0.35); }, 34, V3(0, 0, 1)), unlit({ side: THREE.DoubleSide })));
  foamBlobs(root, basePts.filter((_, i) => i % 2 === 0), 61, 0.045, 0.09, 0xeafcff);
  // gold curls: front base and up the face
  const curls = [[-1.35, 0.34, 0.42, 0.25, 1, 0.044], [-0.35, 0.30, 0.50, 0.22, -1, 0.040], [0.65, 0.32, 0.48, 0.24, 1, 0.044], [1.42, 0.34, 0.40, 0.22, -1, 0.040], [-1.05, 1.30, 0.46, 0.22, 1, 0.038, 0xe2b04e], [0.95, 1.05, 0.48, 0.21, -1, 0.038, 0xe2b04e], [0.15, 1.85, 0.62, 0.20, 1, 0.036], [-0.55, 2.25, 0.58, 0.17, -1, 0.032, 0xdcaa4c], [1.3, 2.0, 0.52, 0.16, 1, 0.032, 0xdcaa4c]];
  curls.forEach(([x, y, z, rr, dir, th, col], i) => goldCurl(root, x, y, z, rr, 1.25, i * 1.1, dir, th, col || 0xf2c35c));
  // gold heavy accent spiral at the front lip
  goldCurl(root, -0.2, 2.55, 1.02, 0.30, 1.45, 0.6, -1, 0.05, 0xffd979);
  return { root };
}

// =====================================================================
// TEJO — SPECIAL DELIVERY (Q): amber faceted concussion dome with hot shards inside
// =====================================================================
function buildSpecialDelivery() {
  const root = new THREE.Group(); root.name = 'special-delivery';
  const R = 1.05;
  // translucent amber faceted shell (upper hemisphere, a bit more than half so it meets the ground)
  const shellGeo = paintFaces(new THREE.SphereGeometry(R, 11, 6, 0, TAU, 0, Math.PI * 0.56), (cen, nrm, c) => {
    const h = (cen.y + 0.3) / (R + 0.3);
    c.set(0xff9a2c).lerp(new THREE.Color(0xffe386), Math.min(1, Math.max(0, h)));
    if (cen.y < 0.05) c.lerp(new THREE.Color(0xff7a1e), 0.5);
  });
  shellGeo.computeVertexNormals();
  const shell = new THREE.Mesh(shellGeo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.66, depthWrite: false, side: THREE.DoubleSide }));
  root.add(shell);
  // bright inner core
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 9), new THREE.MeshBasicMaterial({ color: 0xfff6d2, toneMapped: false })); core.position.y = 0.24; root.add(core);
  // hot white-gold shards bursting up and out
  const dirs = [[0, 1, 0], [0.62, 0.74, 0.12], [-0.6, 0.76, 0.2], [0.1, 0.72, 0.68], [-0.15, 0.7, -0.68], [0.68, 0.52, -0.5], [-0.66, 0.5, -0.52], [0.42, 0.42, 0.8], [-0.5, 0.44, 0.74]];
  dirs.forEach((d, i) => {
    const len = 0.72 + (i % 3) * 0.13, rad = 0.085 + (i % 2) * 0.02;
    const g = paintFaces(shardGeo(len, rad, 4, 0.3), (cen, nrm, c) => {
      const k = Math.min(1, cen.y / len);
      c.set(0xfffbea).lerp(new THREE.Color(0xffb23c), Math.min(1, k * 1.25));
      if (k > 0.6) c.lerp(new THREE.Color(0xfff0b8), 0.4);
    });
    const m = new THREE.Mesh(g, unlit({ flatShading: true })); m.material.side = THREE.DoubleSide;
    m.quaternion.copy(dirFromY(V3(...d))); m.position.set(d[0] * 0.12, 0.18 + d[1] * 0.08, d[2] * 0.12); root.add(m);
  });
  // outward base shards / ground spikes
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + 0.3; const len = 0.34 + (i % 3) * 0.08;
    const g = paintFaces(shardGeo(len, 0.075, 4, 0.34), (cen, nrm, c) => { c.set(0xff8a22).lerp(new THREE.Color(0xffe28a), Math.min(1, cen.y / len)); });
    const m = new THREE.Mesh(g, unlit({ flatShading: true })); m.material.side = THREE.DoubleSide;
    m.quaternion.copy(dirFromY(V3(Math.cos(a) * 0.92, 0.38, Math.sin(a) * 0.92)));
    m.position.set(Math.cos(a) * (R - 0.03), 0.05, Math.sin(a) * (R - 0.03)); root.add(m);
  }
  // golden ground ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 6, 44), new THREE.MeshBasicMaterial({ color: 0xffe6a0, toneMapped: false }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; root.add(ring);
  return { root };
}

// =====================================================================
// TEJO — GUIDED SALVO (E): burst of dark purple shards with gold tips and a hot gold core
// =====================================================================
function buildGuidedSalvo() {
  const root = new THREE.Group(); root.name = 'guided-salvo';
  const r = rng(707);
  const N = 14;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + 0.5) / N * 2; const rr = Math.sqrt(1 - y * y); const a = i * 2.39996 + 0.5;
    const dir = V3(Math.cos(a) * rr, y * 0.92 + 0.08, Math.sin(a) * rr);
    const len = 0.72 + r() * 0.42, rad = 0.11 + r() * 0.065;
    const g = paintFaces(shardGeo(len, rad, 4, 0.36), (cen, nrm, c) => {
      const k = Math.min(1, cen.y / len);
      if (k > 0.74) c.set(0xffd166).lerp(new THREE.Color(0xfff2b8), 0.35);           // gold tip
      else if (k > 0.42) c.set(0x4c2c6e).lerp(new THREE.Color(0x6a3c92), (k - 0.42) / 0.32);
      else c.set(0x2c1b45).lerp(new THREE.Color(0x45276a), k / 0.42);
      if (Math.abs(nrm.y) > 0.75 && k < 0.72) c.lerp(new THREE.Color(0x8a5a2a), 0.35); // warm edge sheen
    });
    const m = new THREE.Mesh(g, unlit({ flatShading: true, side: THREE.DoubleSide }));
    m.quaternion.copy(dirFromY(dir)); m.position.copy(dir).multiplyScalar(0.10 + r() * 0.05); root.add(m);
  }
  // hot gold flame core (shorter shards)
  for (let i = 0; i < 9; i++) {
    const y = 1 - (i + 0.5) / 9 * 2; const rr = Math.sqrt(1 - y * y); const a = i * 2.39996 + 1.7;
    const dir = V3(Math.cos(a) * rr, y, Math.sin(a) * rr);
    const len = 0.34 + r() * 0.26, rad = 0.065 + r() * 0.03;
    const g = paintFaces(shardGeo(len, rad, 4, 0.3), (cen, nrm, c) => { const k = Math.min(1, cen.y / len); c.set(0xff9a2e).lerp(new THREE.Color(0xffe680), Math.min(1, k * 1.3)); });
    const m = new THREE.Mesh(g, unlit({ flatShading: true, side: THREE.DoubleSide }));
    m.quaternion.copy(dirFromY(dir)); m.position.copy(dir).multiplyScalar(0.04); root.add(m);
  }
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), new THREE.MeshBasicMaterial({ color: 0xfff3c4, toneMapped: false })); root.add(core);
  // thin gold arcs / shock rings
  for (const [rad, t, c, rot] of [[0.86, 0.018, 0xffcf6e, [1.35, 0.2, 0.25]], [0.98, 0.014, 0xf2a73c, [-1.1, 0.5, 0.7]], [0.74, 0.014, 0xffe39a, [0.3, 1.2, -0.4]]]) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(rad, t, 5, 40, 4.4), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
    m.rotation.set(rot[0], rot[1], rot[2]); root.add(m);
  }
  // floating gold sparks
  for (let i = 0; i < 10; i++) {
    const a = r() * TAU, y = (r() - 0.35) * 2, rr = 0.55 + r() * 0.45;
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.03 + r() * 0.03, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd166 : 0xff9a2e, toneMapped: false }));
    s.position.set(Math.cos(a) * rr, y * 0.6, Math.sin(a) * rr); root.add(s);
  }
  return { root };
}

// =====================================================================
// TEJO — ARMAGEDDON (X): pillar of dark purple faceted flame shards with gold rims and a hot base
// =====================================================================
function buildArmageddon() {
  const root = new THREE.Group(); root.name = 'armageddon';
  const r = rng(909);
  const gold = new THREE.MeshBasicMaterial({ color: 0xffc45a, toneMapped: false });
  const goldLow = new THREE.MeshBasicMaterial({ color: 0xe8963a, toneMapped: false });
  // outer dark purple flame shards ringing the pillar
  const ring = [[2.75, 0.30, 0.06, 0.0], [2.35, 0.27, 0.24, 0.55], [2.5, 0.28, 0.26, 1.25], [2.15, 0.26, 0.25, 1.95], [2.4, 0.28, 0.24, 2.6], [2.05, 0.24, 0.22, 3.25], [2.3, 0.27, 0.25, 3.95], [1.95, 0.24, 0.22, 4.65], [2.2, 0.25, 0.23, 5.35], [1.8, 0.22, 0.2, 6.0]];
  ring.forEach(([len, rad, off, ang], i) => {
    const dir = V3(Math.cos(ang) * (0.10 + off * 0.5), 1, Math.sin(ang) * (0.10 + off * 0.5)).normalize();
    const g = paintFaces(shardGeo(len, rad, 5, 0.32), (cen, nrm, c) => {
      const k = Math.min(1, cen.y / len);
      c.set(0x35183f).lerp(new THREE.Color(0x6b2f78), Math.pow(k, 1.4));
      if (k > 0.72) c.lerp(new THREE.Color(0x8a3f92), 0.5);
      if (nrm.x * Math.cos(ang) + nrm.z * Math.sin(ang) > 0.35) c.lerp(new THREE.Color(0x8a4a2a), 0.30); // warm front rim
    });
    const m = new THREE.Mesh(g, unlit({ flatShading: true, side: THREE.DoubleSide }));
    m.quaternion.copy(dirFromY(dir)); m.position.set(Math.cos(ang) * off, 0, Math.sin(ang) * off); root.add(m);
    // gold tip cap on each outer shard
    const tip = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.24, 0.20 + (i % 2) * 0.08, 5), i % 2 ? goldLow : new THREE.MeshBasicMaterial({ color: 0xb86a3a, toneMapped: false }));
    tip.position.copy(dir.clone().multiplyScalar(len + 0.05)).add(m.position); tip.quaternion.copy(dirFromY(dir)); root.add(tip);
  });
  // gold edge veins on the two front shards
  [[0.34, 2.15, 0.32], [-0.42, 1.95, -0.28]].forEach(([ox, len, oz], idx) => {
    const pts = [];
    for (let k = 0; k <= 7; k++) { const t = k / 7; const rr = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.26; pts.push(V3(ox * (1 - t * 0.3) + rr * Math.cos(t * 5 + idx * 2), 0.18 + t * len * 0.86, oz + rr * Math.sin(t * 5 + idx * 2) + 0.16)); }
    root.add(tube(pts, 0.032, 0xffbe52, 22, 5));
  });
  // hot orange-gold inner flame column (front centre)
  [[1.95, 0.21, 0.22, 0.5], [1.55, 0.17, 0.10, 2.2], [1.30, 0.15, 0.34, 4.0], [1.05, 0.13, -0.12, 5.4], [0.85, 0.11, 0.42, 1.4]].forEach(([len, rad, off, ang]) => {
    const dir = V3(Math.cos(ang) * 0.18, 1, Math.sin(ang) * 0.18).normalize();
    const g = paintFaces(shardGeo(len, rad, 4, 0.30), (cen, nrm, c) => { const k = Math.min(1, cen.y / len); c.set(0xff8a22).lerp(new THREE.Color(0xffd45a), Math.min(1, k * 1.2)); if (k > 0.7) c.lerp(new THREE.Color(0xfff4c4), 0.55); });
    const m = new THREE.Mesh(g, unlit({ flatShading: true, side: THREE.DoubleSide }));
    m.quaternion.copy(dirFromY(dir)); m.position.set(Math.cos(ang) * off + 0.15, 0.04, Math.sin(ang) * off + 0.20); root.add(m);
  });
  // glowing core bead at the base
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 9), new THREE.MeshBasicMaterial({ color: 0xfff0b0, toneMapped: false })); core.position.set(0.12, 0.22, 0.22); root.add(core);
  // low ring of gold-orange flame tongues spreading on the ground
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12 + 0.2; const len = 0.34 + (i % 3) * 0.10;
    const g = paintFaces(shardGeo(len, 0.085, 4, 0.32), (cen, nrm, c) => { c.set(0xff8a22).lerp(new THREE.Color(0xffe07a), Math.min(1, cen.y / len)); });
    const m = new THREE.Mesh(g, unlit({ flatShading: true, side: THREE.DoubleSide }));
    m.quaternion.copy(dirFromY(V3(Math.cos(a) * 0.85, 0.55, Math.sin(a) * 0.85))); m.position.set(Math.cos(a) * 0.42, 0.02, Math.sin(a) * 0.42); root.add(m);
  }
  // ember ring on the ground
  const ember = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.04, 6, 40), gold); ember.rotation.x = Math.PI / 2; ember.position.y = 0.03; root.add(ember);
  // floating sparks
  for (let i = 0; i < 12; i++) {
    const a = r() * TAU, rr = 0.45 + r() * 0.55, y = 0.5 + r() * 2.0;
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.03 + r() * 0.03, 0), i % 2 ? gold : goldLow);
    s.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); root.add(s);
  }
  return { root };
}

export const BUILD = {
  'cascade': buildCascade,
  'cove': buildCove,
  'high-tide': buildHighTide,
  'reckoning': buildReckoning,
  'special-delivery': buildSpecialDelivery,
  'guided-salvo': buildGuidedSalvo,
  'armageddon': buildArmageddon,
};
