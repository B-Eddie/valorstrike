// Made ability model hooks: Breach, Brimstone, Clove, Fade.
// Breach / Brimstone / Fade cast visuals run through the b12 look-pass functions (b12Aftershock, b12Flashpoint,
// b12FaultLine, b12ThunderWave, b12Incendiary, b12Orbital, b12Prowler, b12SeizeOrb/Pool, b12HauntOrb, b12Nightfall);
// Clove through cvxMeddleBurst / cvxRuse / cvxPickMeUp / cvxNotDeadYet. The fdx* Fade functions stay wired too for
// the remote / bot rows. All are dfx handles (centerObj / objs[0] anchor, or fx.cx,cy,cz world centre).

// b12FaultLine has no yaw argument: direction (fx, fz) -> yaw captured for the model orientation getter below.
var MADE_G3 = { faultYaw: 0 };
(function () {
  var o = (typeof b12FaultLine === "function") ? b12FaultLine : null;
  if (o) {
    b12FaultLine = function (P, fx, fz, nr, L, halfW) {
      MADE_G3.faultYaw = Math.atan2(-fx, -fz);
      return o.apply(this, arguments);
    };
  }
})();

// The runtime wraps global functions through window[name]: publish the originals, then sync the bindings after MAD.add.
try { window.b12Aftershock = b12Aftershock; } catch (e) {}
try { window.b12Flashpoint = b12Flashpoint; } catch (e) {}
try { window.b12FaultLine = b12FaultLine; } catch (e) {}
try { window.b12ThunderWave = b12ThunderWave; } catch (e) {}
try { window.b12Incendiary = b12Incendiary; } catch (e) {}
try { window.b12Orbital = b12Orbital; } catch (e) {}
try { window.cvxMeddleBurst = cvxMeddleBurst; } catch (e) {}
try { window.cvxRuse = cvxRuse; } catch (e) {}
try { window.cvxPickMeUp = cvxPickMeUp; } catch (e) {}
try { window.cvxNotDeadYet = cvxNotDeadYet; } catch (e) {}
try { window.b12HauntOrb = b12HauntOrb; } catch (e) {}
try { window.fdxHauntOrb = fdxHauntOrb; } catch (e) {}
try { window.b12Prowler = b12Prowler; } catch (e) {}
try { window.fdxProwler = fdxProwler; } catch (e) {}
try { window.b12SeizePool = b12SeizePool; } catch (e) {}
try { window.fdxSeizePool = fdxSeizePool; } catch (e) {}
try { window.b12Nightfall = b12Nightfall; } catch (e) {}
try { window.fdxNightfall = fdxNightfall; } catch (e) {}

MAD.add([
  // ---------------- Breach ----------------
  // C Aftershock: burst out of the wall / ground (b12Aftershock returns the raw fx, world centre = x, gy+1, z)
  { a: "Breach", d: "breach", k: "aftershock", fn: "b12Aftershock", yawFrom: 3, o: { size: 2.8, ly: -0.95 } },
  // Q Flashpoint: orange orb in flight on the grp (fx.objs[0]), centred on the orb
  { a: "Breach", d: "breach", k: "flashpoint", fn: "b12Flashpoint", o: { size: 0.72, keepY: true } },
  // E Fault Line: card along the line (X axis), world centre = strip mid point at gy+0.4
  { a: "Breach", d: "breach", k: "fault_line", fn: "b12FaultLine", o: { size: 8.0, ly: -0.38, get yaw() { return MADE_G3.faultYaw; } } },
  // X Rolling Thunder: wave strip centre (b12ThunderWave: cx, cy, cz world, ry argument 1)
  { a: "Breach", d: "breach", k: "rolling_thunder", fn: "b12ThunderWave", yawFrom: 1, o: { size: 8.2, ly: -0.35 } },

  // ---------------- Brimstone ----------------
  // C Incendiary: fire pool at p (a18 cast path calls b12Incendiary(p, r, life))
  { a: "Brimstone", d: "brimstone", k: "incendiary", fn: "b12Incendiary", world: true, at: function (a) { var p = a[0] || {}; return { x: p.x, y: p.y, z: p.z }; }, o: { size: 3.6, ly: 0.04 } },
  // X Orbital Strike: target pattern at p (b12Orbital(p, r, opts))
  { a: "Brimstone", d: "brimstone", k: "orbital_strike", fn: "b12Orbital", world: true, at: function (a) { var p = a[0] || {}; return { x: p.x, y: p.y, z: p.z }; }, o: { size: 6.4, ly: 0.06 } },

  // ---------------- Clove ----------------
  // C Meddle: blob at the ground root group (fx.objs[0], at p.x, gy, p.z)
  { a: "Clove", d: "clove", k: "meddle", fn: "cvxMeddleBurst", o: { size: 3.4, ly: 0.02 } },
  // Q Ruse: dome shell over the smoke (b11Dome objs[0] is the scaled dome mesh: place at p in the world)
  { a: "Clove", d: "clove", k: "ruse", fn: "cvxRuse", world: true, at: function (a) { var p = a[0] || {}; return { x: p.x, y: p.y, z: p.z }; }, o: { size: 6.8, ly: 0.02 } },
  // E Pick-me-up: butterfly / motes column at the caster (fx.cx, cy = gy+1.1, cz)
  { a: "Clove", d: "clove", k: "pick_me_up", fn: "cvxPickMeUp", o: { size: 1.7, ly: -1.08 } },
  // X Not Dead Yet: jade-purple revival dome (b11Dome, radius 1.6: use p in the world)
  { a: "Clove", d: "clove", k: "not_dead_yet", fn: "cvxNotDeadYet", world: true, at: function (a) { var p = a[0] || {}; return { x: p.x, y: p.y, z: p.z }; }, o: { size: 3.0, ly: 0.02 } },

  // ---------------- Fade ----------------
  // C Haunt: eye orb in flight (b12HauntOrb + fdxHauntOrb, grp at the orb centre)
  { a: "Fade", d: "fade", k: "haunt", fn: "b12HauntOrb", o: { size: 1.0, keepY: true } },
  { a: "Fade", d: "fade", k: "haunt", fn: "fdxHauntOrb", o: { size: 1.0, keepY: true } },
  // Q Prowler: hunched shadow creature on the prowler's own root group (at gy, rotation.y = yaw)
  { a: "Fade", d: "fade", k: "prowler", fn: "b12Prowler", o: { size: 1.35, ly: 0.0 } },
  { a: "Fade", d: "fade", k: "prowler", fn: "fdxProwler", o: { size: 1.35, ly: 0.0 } },
  // E Seize: dark tether pool (b12SeizePool + fdxSeizePool, root group at p.x, gy, p.z)
  { a: "Fade", d: "fade", k: "seize", fn: "b12SeizePool", o: { size: 5.2, ly: 0.02 } },
  { a: "Fade", d: "fade", k: "seize", fn: "fdxSeizePool", o: { size: 5.2, ly: 0.02 } },
  // X Nightfall: wave of nightmare shapes (root group at ground, rotation.y = yaw)
  { a: "Fade", d: "fade", k: "nightfall", fn: "b12Nightfall", o: { size: 9.0, ly: 0.05 } },
  { a: "Fade", d: "fade", k: "nightfall", fn: "fdxNightfall", o: { size: 9.0, ly: 0.05 } }
]);

// Point the page's function bindings at the wrapped globals (browser: same binding; audit harness: outer scope).
try { if (typeof b12Aftershock === "function") b12Aftershock = window.b12Aftershock; } catch (e) {}
try { if (typeof b12Flashpoint === "function") b12Flashpoint = window.b12Flashpoint; } catch (e) {}
try { if (typeof b12FaultLine === "function") b12FaultLine = window.b12FaultLine; } catch (e) {}
try { if (typeof b12ThunderWave === "function") b12ThunderWave = window.b12ThunderWave; } catch (e) {}
try { if (typeof b12Incendiary === "function") b12Incendiary = window.b12Incendiary; } catch (e) {}
try { if (typeof b12Orbital === "function") b12Orbital = window.b12Orbital; } catch (e) {}
try { if (typeof cvxMeddleBurst === "function") cvxMeddleBurst = window.cvxMeddleBurst; } catch (e) {}
try { if (typeof cvxRuse === "function") cvxRuse = window.cvxRuse; } catch (e) {}
try { if (typeof cvxPickMeUp === "function") cvxPickMeUp = window.cvxPickMeUp; } catch (e) {}
try { if (typeof cvxNotDeadYet === "function") cvxNotDeadYet = window.cvxNotDeadYet; } catch (e) {}
try { if (typeof b12HauntOrb === "function") b12HauntOrb = window.b12HauntOrb; } catch (e) {}
try { if (typeof fdxHauntOrb === "function") fdxHauntOrb = window.fdxHauntOrb; } catch (e) {}
try { if (typeof b12Prowler === "function") b12Prowler = window.b12Prowler; } catch (e) {}
try { if (typeof fdxProwler === "function") fdxProwler = window.fdxProwler; } catch (e) {}
try { if (typeof b12SeizePool === "function") b12SeizePool = window.b12SeizePool; } catch (e) {}
try { if (typeof fdxSeizePool === "function") fdxSeizePool = window.fdxSeizePool; } catch (e) {}
try { if (typeof b12Nightfall === "function") b12Nightfall = window.b12Nightfall; } catch (e) {}
try { if (typeof fdxNightfall === "function") fdxNightfall = window.fdxNightfall; } catch (e) {}
