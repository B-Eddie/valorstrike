MAD.add([
  // Reyna: Leer eye orb rides the cast root (b13ReynaLeer moves root along the path; eye faces +Z)
  { a: "Reyna", d: "reyna", k: "leer", fn: "reyLeerCast", o: { size: 0.95, keepY: true } },
  // Reyna: Devour soul orb + tether at the soul orb position (arg 0, world position), origin is the orb centre
  { a: "Reyna", d: "reyna", k: "devour", fn: "reyDevour",
    at: function (args) { var p = (args && args[0]) || {}; return { x: p.x || 0, y: p.y || 0, z: p.z || 0 }; },
    ttl: 3.4, o: { k: 1.15, keepY: true } },
  // Reyna: Dismiss burst around the caster (b13 root at the caster's feet)
  { a: "Reyna", d: "reyna", k: "dismiss", fn: "reyDismiss", o: { size: 0.95, ly: 1.05, keepY: true } },
  // Reyna: Empress clawed hands at the cast point, in front of the chest, palms facing +Z
  { a: "Reyna", d: "reyna", k: "empress", fn: "reyEmpressCast", o: { size: 0.8, ly: 1.15, lz: 0.24 } },

  // KAY/O: FRAG/ment grenade rides the procedural canister group (thrown, bounces)
  { a: "KAY/O", d: "kayo", k: "frag-ment", fn: "a18KCanister", o: { size: 0.34, ly: 0.02 } },
  // KAY/O: NULL/cmd overload sphere around the caster (procedural sphere is at y 1.05, radius 0.62)
  { a: "KAY/O", d: "kayo", k: "null-cmd", fn: "a18KOverload", o: { size: 1.35, ly: 1.05, keepY: true } },

  // Yoru: Fakeout decoy figure rides the decoy root (root moves and turns to the real Yoru's facing)
  { a: "Yoru", d: "yoru", k: "fakeout", fn: "yoxFakeoutFigure", o: { size: 1.85 } },
  // Yoru: Blindside orb follows the flying orb group without inheriting its spin
  { a: "Yoru", d: "yoru", k: "blindside", fn: "yoxBlindsideOrb", world: true, o: { size: 0.9, keepY: true } },
  // Yoru: Gatecrash portal on the anchor group (billboarded to the camera, portal centre at gy + 1.62)
  { a: "Yoru", d: "yoru", k: "gatecrash", fn: "yoxGatecrashAnchor", o: { size: 2.1, keepY: true, lz: 0.08 } },

  // Tejo: Special Delivery burst at the target point (explosion is 1.35 s)
  { a: "Tejo", d: "tejo", k: "special-delivery", fn: "tjxSpecialDeliveryBoom",
    at: function (args) { var p = (args && args[0]) || {}; return { x: p.x || 0, y: (p.y || 0) + 1.0, z: p.z || 0 }; },
    ttl: 1.35, world: true, o: { size: 2.2, keepY: true } },
  // Tejo: Guided Salvo shard burst at the first target point (tjxGuidedSalvo returns an array of strike handles, one per target point)
  { a: "Tejo", d: "tejo", k: "guided-salvo", fn: "tjxGuidedSalvo",
    at: function (args) { var pts = (args && args[0]) || []; var py = (typeof player !== "undefined" && player && typeof player.y === "number") ? player.y : 0; return { x: pts[0] || 0, y: py + 1.0, z: pts[1] || 0 }; },
    ttl: 3.6, world: true, o: { size: 2.4, keepY: true } },
  // Tejo: Armageddon flame pillar at the middle of the strike line (fx centre at p + dir * 13..16, gy + 1)
  { a: "Tejo", d: "tejo", k: "armageddon", fn: "tjxArmageddonStart", world: true, o: { size: 2.9, ly: -1.0 } }
]);
