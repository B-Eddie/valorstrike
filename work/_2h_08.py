def R(s,old,new):
    assert s.count(old)==1,(s.count(old),old[:80])
    return s.replace(old,new)
def apply(s):
    return R(s,'{ const bi = brxIncendiary, ph = phxHotHands;','''{ const N3 = (p) => Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p; /* teleports (no reference sheet in polish/ref; sizes from the 2 m / 0.8 s tendril bursts of the existing modules): */
  const ov = omxStepVanish, oa = omxStepArrive, yg = yoxGatecrashTP;
  /* Omen Shrouded Step: 10 dark violet smoke puffs (#38244f, alpha .5, 1.0 -> 2.6 m, rise .6-1.3 m/s, 1.3 s) + 14 violet-white motes (#b890ff additive, 0.3 -> 0.08 m, spiral up 1-2.5 m/s); arrival = 6 + 10 */
  const omen = (p, n1, n2) => { const q = N3(p), R = Math.random; for (let i = 0; i < n1; i++) { const a = R() * 6.283, d = R() * 0.8; P2G.emit(false, q.x + Math.cos(a) * d, q.y + 0.3 + R() * 1.4, q.z + Math.sin(a) * d, Math.cos(a) * 0.5, 0.6 + R() * 0.7, Math.sin(a) * 0.5, 1.3, 1.0, 2.6, 0.22, 0.14, 0.31, 0.5, 0, 0.5); } for (let i = 0; i < n2; i++) { const a = R() * 6.283, d = 0.3 + R() * 0.6; P2G.emit(true, q.x + Math.cos(a) * d, q.y + 0.1 + R() * 0.6, q.z + Math.sin(a) * d, -Math.sin(a) * 1.4, 1 + R() * 1.5, Math.cos(a) * 1.4, 0.9 + R() * 0.4, 0.3, 0.08, 0.72, 0.56, 1, 0.9, 0, 0.3); } };
  if (typeof ov === "function") omxStepVanish = function (p) { const h = ov.apply(this, arguments); try { omen(p, 10, 14); } catch (e) {} return h; };
  if (typeof oa === "function") omxStepArrive = function (p) { const h = oa.apply(this, arguments); try { omen(p, 6, 10); } catch (e) {} return h; };
  /* Yoru Gatecrash teleport: blue-white rift flash (2 soft cores 1.4 -> 2.8 m, 0.3 s, additive) + 24 blue sparks (#4d8cff, 0.3 -> 0.06 m) flung out 3-6 m/s, up 1-3, 0.6 s */
  if (typeof yg === "function") yoxGatecrashTP = function (p) { const h = yg.apply(this, arguments); try { const q = N3(p), R = Math.random; for (let i = 0; i < 2; i++) P2G.emit(true, q.x, q.y + 1.0, q.z, 0, 0, 0, 0.35, 1.4, 2.8, 0.55, 0.75, 1, 0.55, 0, 0); for (let i = 0; i < 24; i++) { const a = R() * 6.283, sp = 3 + R() * 3; P2G.emit(true, q.x, q.y + 0.5 + R(), q.z, Math.cos(a) * sp, 1 + R() * 2, Math.sin(a) * sp, 0.4 + R() * 0.3, 0.3, 0.06, 0.3, 0.55, 1, 0.95, 2, 0.5); } } catch (e) {} return h; };
}
{ const bi = brxIncendiary, ph = phxHotHands;''')
