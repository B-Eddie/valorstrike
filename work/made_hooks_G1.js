// G1: Astra, Harbor, Sage, Skye made ability models.
MAD.add([
  // ---- Astra ----
  // Gravity Well: placed well on the ground (fx anchor group sits on the floor at the star point).
  { a: "Astra", d: "astra", k: "gravity_well", fn: "asxGravityWell", o: { size: 7.2, ly: 0.02 } },
  // Nova Pulse: ground detonation. The fx anchor is a flat ring mesh rotated -PI/2, so place the model in the world at the cast point.
  { a: "Astra", d: "astra", k: "nova_pulse", fn: "asxNovaPulse", ttl: 4.2,
    at: function (a) { var p = a[0] || {}; return { x: p.x || 0, y: (typeof p.y === "number" ? p.y : 0) + 0.04, z: p.z || 0 }; },
    o: { size: 8.6, ly: 0.02 } },
  // Nebula: smoke dome on the ground. fx.objs[0] is the tiny-scaled core mesh, so place in the world at the cast point.
  { a: "Astra", d: "astra", k: "nebula", fn: "asxNebula", ttl: 16,
    at: function (a) { var p = a[0] || {}; return { x: p.x || 0, y: (typeof p.y === "number" ? p.y : 0) + 0.02, z: p.z || 0 }; },
    o: { size: 8.4, ly: -1.74 } },
  // Cosmic Divide: wall. The fx group is already at the cast point and rotated by yaw; the model is a wall segment in the same XY plane.
  { a: "Astra", d: "astra", k: "cosmic_divide", fn: "asxCosmicDivide", o: { height: 6.1, ly: 0.02 } },

  // ---- Harbor ----
  // Storm Surge (C, the "Cascade" model): landing wave. hbxSurge -> hbxCascade; hbxHighTide also calls hbxCascade,
  // so hook hbxSurge (not hbxCascade) to keep one model per effect.
  { a: "Harbor", d: "harbor", k: "cascade", fn: "hbxSurge", o: { height: 2.6, ly: 0.02 } },
  // Cove: water dome. The dome mesh is squashed by fx scale, so place the model in the world at the cove centre (p.y is ground + 1.7).
  { a: "Harbor", d: "harbor", k: "cove", fn: "hbxCove", ttl: 15.5,
    at: function (a) { var p = a[0] || {}; return { x: p.x || 0, y: (typeof p.y === "number" ? p.y : 1.7) - 1.7 + 0.02, z: p.z || 0 }; },
    o: { size: 8.6, ly: 0 } },
  // High Tide: wide travelling wave on the already rotated wave root.
  { a: "Harbor", d: "harbor", k: "high-tide", fn: "hbxHighTide", o: { height: 2.9, ly: 0.02 } },
  // Reckoning: tall wave front (follows the moving wave root).
  { a: "Harbor", d: "harbor", k: "reckoning", fn: "hbxReckoning", o: { height: 4.6, ly: 0.02 } },

  // ---- Sage ----
  // Barrier Orb: wall on the rotated group.
  { a: "Sage", d: "sage", k: "barrier_orb", fn: "sgxBarrierWall", o: { height: 3.6, ly: 0.05 } },
  // Slow Orb: flying orb, then the ice field on the ground.
  { a: "Sage", d: "sage", k: "slow_orb", fn: "sgxSlowOrb", o: { size: 0.55, ly: 0 } },
  { a: "Sage", d: "sage", k: "slow_orb", fn: "sgxSlowField", o: { size: 8.6, ly: 0.05 } },
  // Healing Orb: floats at chest height (the fx aura is at y = 1.0 above the caster's feet).
  { a: "Sage", d: "sage", k: "healing_orb", fn: "sgxHeal", o: { size: 1.05, ly: 0.55 } },
  // Resurrection: jade column around the body.
  { a: "Sage", d: "sage", k: "resurrection", fn: "sgxResurrection", o: { height: 2.7, ly: 0 } },

  // ---- Skye ----
  // Guiding Light: hawk in flight (anchor is the hawk group, moves with the bird).
  { a: "Skye", d: "skye", k: "guiding_light", fn: "skxHawk", o: { size: 1.1, ly: 0 } },
  // Seekers: wisp creature (anchor is the wisp group, follows .move()).
  { a: "Skye", d: "skye", k: "seekers", fn: "skxSeeker", o: { size: 1.15, ly: 0 } }
]);
