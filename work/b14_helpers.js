// B14 shared helpers: compact geometry/material/sprite/lightning builders used by the batch 5 look pass.
function b14Geo(k, make) { return dfxGeom("b14_" + k, make); }
function b14Box() { return b14Geo("box", function () { return new THREE.BoxGeometry(1, 1, 1); }); }
function b14Cyl() { return b14Geo("cyl", function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 10); }); }
function b14Sph() { return b14Geo("sph", function () { return new THREE.SphereGeometry(1, 12, 8); }); }
function b14Cone() { return b14Geo("cone", function () { return new THREE.ConeGeometry(0.5, 1, 10); }); }
function b14Plane() { return b14Geo("plane", function () { return new THREE.PlaneGeometry(1, 1); }); }
function b14Grp(fx, x, y, z, parent) { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); (parent || scene).add(g); if (fx) fx.objs.push(g); return g; }
function b14Mat(fx, color, add, op) {
  const m = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: op == null ? 1 : op, depthWrite: !add && (op == null || op >= 0.95), blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
  if (fx) { (fx._b14m || (fx._b14m = [])).push(m); }
  return m;
}
function b14Spr(fx, parent, tex, color, op, s, x, y, z, add) {
  const mat = new THREE.SpriteMaterial({ map: dfxTexGet(tex).tex, color: color, transparent: true, opacity: op, depthWrite: false, blending: add === false ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false, toneMapped: false });
  if (fx) (fx._b14m || (fx._b14m = [])).push(mat);
  const sp = new THREE.Sprite(mat); sp.scale.set(s, s, 1); sp.position.set(x || 0, y || 0, z || 0); sp.raycast = function () {}; (parent || scene).add(sp); if (!parent && fx && fx.objs) fx.objs.push(sp); return sp; }
function b14Mesh(fx, parent, geo, mat, sx, sy, sz, x, y, z, rx, ry, rz) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x || 0, y || 0, z || 0); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); m.raycast = function () {}; (parent || scene).add(m); if (!parent && fx && fx.objs) fx.objs.push(m); return m; }
function b14Done(fx, geo) {
  const m = fx && fx._b14m;
  const fn = function () { try { if (m) for (let i = 0; i < m.length; i++) { try { m[i].dispose(); } catch (e) {} } if (geo) for (let i = 0; i < geo.length; i++) { try { geo[i].dispose(); } catch (e) {} } } catch (e) {} };
  if (fx) { fx.doneFns = (fx.doneFns || []).concat([fn]); }
}
// A jagged lightning polyline between two points: core (white) + fringe (colored) cylinders, optional branch forks.
function b14Bolt(fx, ax, ay, az, bx, by, bz, col, rad, segs, jag, forkCol) {
  const grp = b14Grp(fx, 0, 0, 0); const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz) || 0.001;
  const ux = dx / len, uy = dy / len, uz = dz / len; let px = -uz, py = 0, pz = ux; const pl = Math.hypot(px, pz) || 1; px /= pl; pz /= pl;
  const qx = uy * pz - uz * py, qy = uz * px - ux * pz, qz = ux * py - uy * px;
  const pts = []; const n = Math.max(2, segs || 7);
  for (let i = 0; i <= n; i++) { const t = i / n, j = (i === 0 || i === n) ? 0 : (dfxRnd(i * 7.3 + ax + az) - 0.5) * (jag == null ? 0.4 : jag) * Math.min(1, Math.sin(t * Math.PI) * 1.6); const k = (i === 0 || i === n) ? 0 : (dfxRnd(i * 11.7 + bx) - 0.5) * (jag == null ? 0.4 : jag) * Math.min(1, Math.sin(t * Math.PI) * 1.6); pts.push([ax + dx * t + px * j + qx * k, ay + dy * t + py * j + qy * k, az + dz * t + pz * j + qz * k]); }
  const cyl = b14Cyl(), yA = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const mc = b14Mat(fx, col, true, 0.9), mw = b14Mat(fx, 0xffffff, true, 0.95);
  function seg(a, b, r, mat) { const sx = b[0] - a[0], sy = b[1] - a[1], sz = b[2] - a[2], l = Math.hypot(sx, sy, sz) || 0.001; const m = new THREE.Mesh(cyl, mat); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); q.setFromUnitVectors(yA, new THREE.Vector3(sx / l, sy / l, sz / l)); m.quaternion.copy(q); m.scale.set(r, l, r); m.raycast = function () {}; grp.add(m); return m; }
  for (let i = 0; i < n; i++) { seg(pts[i], pts[i + 1], rad * 2.6, mc); seg(pts[i], pts[i + 1], rad, mw); }
  if (forkCol != null) {
    const mf = b14Mat(fx, forkCol, true, 0.9);
    for (let i = 1; i < n - 1; i += 2) { const a = pts[i], side = (i % 4 === 1 ? 1 : -1), fl = len * (0.1 + 0.06 * dfxRnd(i + 3)); const b = [a[0] + px * side * fl + ux * fl * 0.4, a[1] + py * side * fl + uy * fl * 0.4 + fl * 0.15, a[2] + pz * side * fl + uz * fl * 0.4]; seg(a, b, rad * 0.55, mf); }
  }
  return grp;
}
// Small ice/gold prismatic spark cards helper (radial burst in 3D from a point), pre-emitted on a static layer.
function b14Spray(layer, x, y, z, birth, n, spd, colA, colB, s0, s1, life, grav) {
  for (let i = 0; i < n; i++) { const th = dfxRnd(i * 3.7 + 1) * 6.283, cp = dfxRnd(i * 5.1 + 2) * 2 - 1, sn = Math.sqrt(Math.max(0, 1 - cp * cp)), v = spd * (0.45 + 0.55 * dfxRnd(i * 1.9 + 4)), c = i % 3 === 0 ? colA : colB; b13Card(layer, x, y, z, Math.cos(th) * sn * v, cp * v + 0.6, Math.sin(th) * sn * v, birth + dfxRnd(i * 2.3) * 0.06, life * (0.7 + 0.3 * dfxRnd(i + 6)), s0, s1, c[0], c[1], c[2], 0.9, { rot: th, rspd: 2.4, grav: grav || 1.2, fo: 0.5, shrink: 0.4, ax: 1, ay: 1 }); }
}
