def R(s,old,new):
    assert s.count(old)==1,(s.count(old),old[:80])
    return s.replace(old,new)
def apply(s):
    return R(s,'{ const bi = brxIncendiary, ph = phxHotHands;','''{ const sb = svxShockBurst, sf = chxSlowField; /* Sova Shock Dart burst + Chamber Trademark slow field (no reference sheet; numbers chosen to read at 6-10 m) */
  /* Shock burst: 2 white-blue flash cores (1.2 -> 2.4 m, 0.25 s) + 30 electric sparks (#9ed8ff additive, 0.4 -> 0.08 m, 4-9 m/s out, 1-4 up, gravity 4, 0.4-0.8 s) */
  if (typeof sb === "function") svxShockBurst = function (p) { const h = sb.apply(this, arguments); try { const q = Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p; for (let i = 0; i < 2; i++) P2G.emit(true, q.x, q.y, q.z, 0, 0, 0, 0.25, 1.2, 2.4, 0.6, 0.8, 1, 0.5, 0, 0); for (let i = 0; i < 30; i++) { const a = Math.random() * 6.283, sp = 4 + Math.random() * 5; P2G.emit(true, q.x, q.y + 0.2, q.z, Math.cos(a) * sp, 1 + Math.random() * 3, Math.sin(a) * sp, 0.4 + Math.random() * 0.4, 0.4, 0.08, 0.62, 0.85, 1, 1, 4, 0.3); } } catch (e) {} return h; };
  /* Trademark slow field (radius r, secs): 26 gold motes/s (#ffd68a additive, 0.4 -> 0.1 m, 1.1 s) swirling inside the radius, rising 0.5-1.2 m/s */
  if (typeof sf === "function") chxSlowField = function (p, r, secs) { const h = sf.apply(this, arguments); try { const q = Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p, RR = r || 6; P2G.rig(null, q.x, q.z, secs || 4, 26, () => { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * RR; P2G.emit(true, q.x + Math.cos(a) * d, q.y + 0.1 + Math.random() * 0.6, q.z + Math.sin(a) * d, -Math.sin(a) * 0.8, 0.5 + Math.random() * 0.7, Math.cos(a) * 0.8, 1.1, 0.4, 0.1, 1, 0.84, 0.54, 0.9, 0, 0.2); }); } catch (e) {} return h; }; }
{ const bi = brxIncendiary, ph = phxHotHands;''')
