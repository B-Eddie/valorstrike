def R(s,old,new):
    assert s.count(old)==1,(s.count(old),old[:80])
    return s.replace(old,new)
def apply(s):
    return R(s,'{ const bi = brxIncendiary, ph = phxHotHands;','''{ const cg = cyxCage, rr = xRcnRings; /* Cypher Cyber Cage + Sova Recon Bolt pulse (no reference sheet; numbers chosen to read at 6-10 m) */
  /* Cyber Cage: while up (secs) 30 / s cyan sparks (#73f2ff additive, 0.4 -> 0.08 m, 0.9 s) on the cylinder edge (radius r, 0-3.5 m up, rise 1-2 m/s) */
  if (typeof cg === "function") cyxCage = function (p, r, halfH, secs) { const h = cg.apply(this, arguments); try { const q = Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p, RR = r || 3.72; P2G.rig(null, q.x, q.z, secs || 7.25, 30, () => { const a = Math.random() * 6.283; P2G.emit(true, q.x + Math.cos(a) * RR, q.y + Math.random() * 3.5, q.z + Math.sin(a) * RR, 0, 1 + Math.random(), 0, 0.9, 0.4, 0.08, 0.45, 0.95, 1, 0.95, 0, 0.3); }); } catch (e) {} return h; };
  /* Recon Bolt pulse (xRcnRings; enemy bolts red-orange): 28 sparks (#4db8ff additive, 0.4 -> 0.1 m, 0.3-1.5 m up, 7-10 m/s out, 1.1 s) fly out with the rings */
  if (typeof rr === "function") xRcnRings = function (p, en) { const h = rr.apply(this, arguments); try { const q = Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p, c = en ? [1, 0.5, 0.2] : [0.3, 0.72, 1]; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, sp = 7 + Math.random() * 3; P2G.emit(true, q.x, q.y + 0.3 + Math.random() * 1.2, q.z, Math.cos(a) * sp, 0.3, Math.sin(a) * sp, 1.1, 0.4, 0.1, c[0], c[1], c[2], 0.95, 0, 0.3); } } catch (e) {} return h; }; }
{ const bi = brxIncendiary, ph = phxHotHands;''')
