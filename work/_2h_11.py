def R(s,old,new):
    assert s.count(old)==1,(s.count(old),old[:80])
    return s.replace(old,new)
def apply(s):
    # Skye Regrowth: motes on each ally being healed (RS.rg within 18 m, hp < 100)
    s=R(s,'  function healTick(dt) { const h = J.hl;','''  /* Skye Regrowth heal motes (no reference sheet in polish/ref): every ally inside the 18 m healing radius with hp < 100 gets ~12 motes/s, additive #b8ff66 (yellow-green, wiki Regrowth showcase), 0.16 -> 0.05 m, rise 0.8-1.6 m/s, 0.9-1.3 s, 0.4-0.8 m out */
  function regrowTick(dt) { if (!(typeof RS !== "undefined" && RS && RS.rg) || typeof allies === "undefined") return; for (const a of allies) { if (!a.alive || a.hp >= 100 || Math.hypot(a.g.position.x - player.x, a.g.position.z - player.z) >= 18) continue; if (Math.random() < dt * 12) { const q = Math.random() * 6.283, d = 0.4 + Math.random() * 0.4; emit(true, a.g.position.x + Math.cos(q) * d, a.g.position.y + 0.1 + Math.random() * 1.3, a.g.position.z + Math.sin(q) * d, 0, 0.8 + Math.random() * 0.8, 0, 0.9 + Math.random() * 0.4, 0.3, 0.08, 0.72, 1, 0.4, 0.95, 0, 0.2); } } }
  function healTick(dt) { try { regrowTick(dt); } catch (e) {} const h = J.hl;''')
    # Clove Pick-me-up: pink-violet motes around the player for the buff duration
    return R(s,'{ const bi = brxIncendiary, ph = phxHotHands;','''{ const pm = cvxPickMeUp; /* Clove Pick-me-up (self buff after a kill; no reference sheet): 16 motes/s, additive #ff8ae0, 0.3 -> 0.08 m, 0.5-1.1 m around the player, rise 0.8-1.6 m/s, for the buff duration */
  if (typeof pm === "function") cvxPickMeUp = function (dur) { const h = pm.apply(this, arguments); try { P2G.rig(null, player.x, player.z, Math.max(0.8, dur || 1.8), 16, () => { const q = Math.random() * 6.283, d = 0.5 + Math.random() * 0.6; P2G.emit(true, player.x + Math.cos(q) * d, (player.y || 0) + 0.1 + Math.random() * 1.2, player.z + Math.sin(q) * d, 0, 0.8 + Math.random() * 0.8, 0, 0.9 + Math.random() * 0.4, 0.3, 0.08, 1, 0.54, 0.88, 0.95, 0, 0.2); }); } catch (e) {} return h; }; }
{ const bi = brxIncendiary, ph = phxHotHands;''')
