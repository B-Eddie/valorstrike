// Made ability models: Neon, Omen, Phoenix.
MAD.add([
  // ---- Neon ----
  // Fast Lane: two tall side planes along the lane (b14 root local +X = lane direction, wall from X -1.2 to 28.8, height 4.2).
  // The card is 9 x 2.7 m: height 4.2 -> 14 m long, laid over the first 14 m of the 30 m lane.
  { a: "Neon", d: "neon", k: "fast_lane", fn: "neoxFastLane", o: { height: 4.2, lx: 5.8 } },
  // High Gear: body aura around the runner (b14 root stays at 0,0,0; fx.cx/cz follow the runner). First person skips the model.
  { a: "Neon", d: "neon", k: "high_gear", fn: "neoxHighGear", world: true, o: { size: 1.9 }, at: function (args) {
      try { if (args[1] && args[1].fp) return null; var gp = typeof args[0] === "function" ? args[0]() : args[0]; if (!gp) return null; return { x: gp.x || 0, y: gp.y || 0, z: gp.z || 0 }; } catch (e) { return null; }
    } },
  // Overdrive: electric aura on the caster (root at the caster's feet).
  { a: "Neon", d: "neon", k: "overdrive", fn: "neoxOverdrive", o: { size: 1.85 } },
  // Relay Bolt: lightning ball on the flying orb group (fx.objs[0], centre of the projectile).
  { a: "Neon", d: "neon", k: "relay_bolt", fn: "neoxRelayBolt", o: { size: 0.62, keepY: true } },

  // ---- Omen ----
  // Dark Cover: smoke dome on the dome core (root at the dome centre gy + 0.86 R, core radius 0.72 R). Model radius 1 m -> k 2.95,
  // ly -3.53 (0.86 * 4.1) puts its bottom on the ground under the dome centre.
  { a: "Omen", d: "omen", k: "dark_cover", fn: "omxCoverDome", o: { k: 2.95, ly: -3.53 } },
  // From the Shadows: portal disc standing at the target (root at the ground point, 2.2 m tall figure there).
  { a: "Omen", d: "omen", k: "from_the_shadows", fn: "omxShadowsTP", o: { size: 2.2, ly: 0.15 } },
  // Paranoia: shadow bolt flying forward (root local +Z is forward, model long axis +X -> yaw -90 deg).
  { a: "Omen", d: "omen", k: "paranoia", fn: "omxParanoiaBolt", o: { size: 1.5, keepY: true, yaw: -Math.PI / 2 } },
  // Shrouded Step: apparition at the placed mark (world fx at gy + 0.8) and at the vanish / arrive bursts (root at the ground).
  { a: "Omen", d: "omen", k: "shrouded_step", fn: "omxStepMark", o: { size: 2.2, ly: -0.8 } },
  { a: "Omen", d: "omen", k: "shrouded_step", fn: "omxStepVanish", o: { size: 1.9 } },
  { a: "Omen", d: "omen", k: "shrouded_step", fn: "omxStepArrive", o: { size: 1.9 } },

  // ---- Phoenix ----
  // Blaze: flame wall card (2.8 x 1.25 m plane in XY) at the wall centre (fx at gy + H/2, H = 2.2). Yaw is set per cast in the
  // wrapper below from the wall direction so the card lies along the wall.
  { a: "Phoenix", d: "phoenix", k: "blaze", fn: "phxBlaze", o: { height: 2.2, ly: -1.1, yaw: 0 } },
  // Curveball: flare orb in flight and at its pop.
  { a: "Phoenix", d: "phoenix", k: "curveball", fn: "phxCurveFlight", o: { size: 0.5, keepY: true } },
  { a: "Phoenix", d: "phoenix", k: "curveball", fn: "phxCurvePop", o: { size: 1.0, keepY: true } },
  // Hot Hands: fireball at the centre of the fire pool (root is the ground plane mesh, so place from the pool centre and let
  // the runtime follow the ground plane).
  { a: "Phoenix", d: "phoenix", k: "hot_hands", fn: "phxHotHands", o: { size: 1.3 }, at: function (args) {
      try { var c = args[0] || {}; return { x: c.x || 0, y: (typeof c.y === "number" ? c.y : 0), z: c.z || 0 }; } catch (e) { return null; }
    } },
  // Run It Back: ember figure at the return mark, on the player's return form, and at the return / death bursts.
  { a: "Phoenix", d: "phoenix", k: "run_it_back", fn: "phxRibMarker", o: { size: 1.3, ly: -0.5 } },
  { a: "Phoenix", d: "phoenix", k: "run_it_back", fn: "phxRibForm", o: { size: 1.75, ly: 0.02 } },
  { a: "Phoenix", d: "phoenix", k: "run_it_back", fn: "phxRibReturn", o: { size: 1.5, keepY: true } },
  { a: "Phoenix", d: "phoenix", k: "run_it_back", fn: "phxRibDeath", o: { size: 1.5, keepY: true } }
]);

// Per-cast wall direction for Blaze: the card's local X must point along the wall (dir.x, dir.z).
(function () {
  try {
    if (typeof phxBlaze === "function" && !phxBlaze.__madYaw) {
      var inner = phxBlaze;
      var w = function (o, dir, len, o2) {
        try {
          if (dir && (typeof dir.x === "number" || typeof dir.z === "number")) {
            for (var i = 0; i < MAD.hooks.length; i++) { var e = MAD.hooks[i]; if (e.a === "Phoenix" && e.k === "blaze" && e.fn === "phxBlaze") e.o.yaw = Math.atan2(-(dir.z || 0), dir.x || 0); }
          }
        } catch (er) {}
        return inner.apply(this, arguments);
      };
      w.__madYaw = 1;
      phxBlaze = w;
    }
  } catch (er) {}
  var G = (0, eval)("this");
  // High Gear: keep the aura model on the runner (the b14 effect stores the runner's ground position in fx.cx / fx.cz).
  (G.XHK || (G.XHK = [])).push(function () {
    try {
      if (!MAD.live || !MAD.live.length) return;
      for (var i = 0; i < MAD.live.length; i++) {
        var r = MAD.live[i];
        if (r && r.root && r.root.name === "made-high_gear" && r.fx && !r.fx.__dead) {
          var gy = 0;
          try { gy = typeof dfxGY === "function" ? dfxGY(r.fx.cx, r.fx.cz, (typeof player !== "undefined" && player) ? player.y : 0) : 0; } catch (er) {}
          r.root.position.set(r.fx.cx || 0, gy, r.fx.cz || 0);
        }
      }
    } catch (er) {}
  });
})();
