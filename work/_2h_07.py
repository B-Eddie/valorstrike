def R(s,old,new):
    assert s.count(old)==1,(s.count(old),old[:80])
    return s.replace(old,new)
def apply(s):
    # P2G.rig: a persistent emitter whose f() emits one particle per tick-credit (rate/s) while m has a parent (or for life s)
    s=R(s,'  function endGas(e) {','  function rig(m, x, z, life, rate, f) { G.push({ m, x, y: 0, z, rad: 0, kind: "rig", age: 0, life: life || 1e9, acc: 0, acc2: 0, rate, f }); }\n  function endGas(e) {')
    s=R(s,'      else if (k === "tox") {','      else if (k === "rig") { e.acc += dt * e.rate; while (e.acc >= 1) { e.acc--; try { e.f(e); } catch (er) { e.life = 0; break; } } }\n      else if (k === "tox") {')
    s=R(s,'return { emit, burst, gas, tick, clear };','return { emit, burst, gas, rig, tick, clear };')
    # Raze Paint Shells: paint droplets + hot sparks
    return R(s,'{ const bi = brxIncendiary, ph = phxHotHands;','''{ const pb = rzxPaintBlast; /* Raze Paint Shells cluster blast (no reference sheet in polish/ref; sizes from the 3 m blast radius): 28 dark-orange paint droplets (#d94810, 0.4 -> 0.15 m (orange ones vanished against the fireball), out 3-9 m/s, up 2-7, gravity 9, 0.8-1.3 s) + 16 yellow additive sparks (#ffe680, 0.42 -> 0.1 m); submunitions (sub) get 0.4 x */
  if (typeof pb === "function") rzxPaintBlast = function (p, sub) { const h = pb.apply(this, arguments); try { const q = Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p, k = sub ? 0.4 : 1, R = Math.random; for (let i = 0; i < Math.round(28 * k); i++) { const a = R() * 6.283, sp = (3 + R() * 6) * (sub ? 0.7 : 1); P2G.emit(false, q.x, q.y + 0.4, q.z, Math.cos(a) * sp, 2 + R() * 5, Math.sin(a) * sp, 0.8 + R() * 0.5, 0.4, 0.15, 0.85, 0.28, 0.04, 0.95, 9, 0.3); } for (let i = 0; i < Math.round(16 * k); i++) { const a = R() * 6.283, sp = 2 + R() * 7; P2G.emit(true, q.x, q.y + 0.5, q.z, Math.cos(a) * sp, 2 + R() * 6, Math.sin(a) * sp, 0.5 + R() * 0.5, 0.42, 0.1, 1, 0.9, 0.5, 1, 7, 0.2); } } catch (e) {} return h; }; }
{ const bi = brxIncendiary, ph = phxHotHands;''')
