var HOOKS = [
  // Veto C Crosscut: ground vortex fx with fx.objs[0] = rotated ground disc (do not parent a vertical
  // model to it), so place the model at the cast point on the ground, removed when the fx ends.
  { a: "Veto", d: "veto", k: "crosscut", fn: "vtxCrosscut",
    at: function (args) { var p = args[0] || {}; return { x: p.x, y: (p.y || 0), z: p.z }; },
    o: { size: 2.8 } },
  // Veto Q Chokehold: fx.centerObj root sits at gy + 1.05 (its pool ring is at local y -1.02).
  // The model is a round 2.3 m trap panel facing +Z (0.84 thick): lay it flat on the ground
  // (rx -90, kept centred) and drop its centre to the ground: centre = root.y + ly, half thickness 0.42*(1.9/2.3).
  { a: "Veto", d: "veto", k: "chokehold", fn: "vtxChokehold",
    o: { size: 1.9, rx: -Math.PI / 2, keepY: true, ly: -0.703 } },
  // Veto E Interceptor: fx.objs[0] root sits on the ground, already turned to face the caster's player.
  // Small tripod sensor (~0.5 m in the fx): the 1.74 m model is scaled to about 0.95 m tall.
  { a: "Veto", d: "veto", k: "interceptor", fn: "vtxInterceptor",
    o: { height: 0.95, ly: 0.02 } },
  // Veto X Evolution: dome aura around the caster (b11Dome fx; do not parent to the growing dome mesh).
  // Place the 2.57 m wide aura model at the caster's feet (args[0] = p), removed when the fx ends.
  { a: "Veto", d: "veto", k: "evolution", fn: "vtxEvolution",
    at: function (args) { var p = args[0] || {}; return { x: p.x, y: (p.y || 0), z: p.z }; },
    o: { size: 2.6 } },
  // Viper X Viper's Pit: a18Petals(m) is only called for the Pit smoke mesh (offline cast, relayed cast
  // and online rows). The smoke mesh m is scaled to pr / 4 while the Pit grows; the model is a radius 4
  // dome centred on its origin, so as a child with no rescale it follows the Pit radius exactly.
  { a: "Viper", d: "viper", k: "vipers_pit", fn: "a18Petals",
    o: { keepY: true } },
  // Vyse E Arc Rose: b14 fx.centerObj root sits on the ground and grows/dies by scaling.
  // Child in local space: the 1.01 m rose (upright, +Z face) scales with the root.
  { a: "Vyse", d: "vyse", k: "arc_rose", fn: "vyxArcRose",
    o: { size: 1.25, ly: 0.02 } },
  // Vyse Q Shear: b14 fx.centerObj root sits at the wall START (p - wallDir * L / 2), yawed along the wall,
  // so local +x runs down the wall for L (5 m in the casts). The 6.3 x 2.2 m wall card is centred at
  // lx = L / 2 and scaled to about 5.4 m long (1.9 m tall), standing on the ground.
  { a: "Vyse", d: "vyse", k: "shear", fn: "vyxShear",
    o: { size: 5.4, lx: 2.5 } },
  // Waylay X Convergent Paths: b14 root sits on the ground at the cast point, yawed; local -z is the lane
  // ahead. The 7.2 m lane gateway model is laid along the first 7 m of the lane.
  { a: "Waylay", d: "waylay", k: "convergent", fn: "wayxConvergentPaths",
    o: { size: 7.2, lz: -3.5 } },
  // Waylay Q Lightspeed: b14 root flies along the dash line at chest height (fx.objs[0]); the comet model
  // stays centred on the root and shrinks with its scale.
  { a: "Waylay", d: "waylay", k: "lightspeed", fn: "wayxLightspeed",
    o: { size: 1.5, keepY: true } },
  // Waylay E Refract: the placed beacon (b14 fx.centerObj root on the ground). The 2.3 x 3.4 m beacon card
  // stands on the ground, scaled to 2.8 m tall.
  { a: "Waylay", d: "waylay", k: "refract", fn: "wayxRefractBeacon",
    o: { height: 2.8, ly: 0.02 } },
  // Waylay C Saturate: the b14 root only carries the lobbed projectile (root.visible false after landing),
  // so place the 5.2 m saturate zone at the landing point args[1] on the ground; removed when the fx ends.
  { a: "Waylay", d: "waylay", k: "saturate", fn: "wayxSaturate",
    at: function (args) { var p = args[1] || {}; return { x: p.x, y: (p.y || 0), z: p.z }; },
    o: { size: 6.0, keepY: true, ly: 3.0 } }
];

// The game code lives in an IIFE, so the page functions are scope bindings, not window properties:
// hand them to MAD through window and write MAD's wrappers back into this scope.
(function () {
  var G = (0, eval)("this");
  if (!G.MAD) return;
  var N = ["vtxCrosscut", "vtxChokehold", "vtxInterceptor", "vtxEvolution", "a18Petals", "vyxArcRose", "vyxShear", "wayxConvergentPaths", "wayxLightspeed", "wayxRefractBeacon", "wayxSaturate"];
  var refs = {};
  for (var i = 0; i < N.length; i++) { try { var f = eval(N[i]); if (typeof f === "function") { refs[N[i]] = f; G[N[i]] = f; } } catch (e) {} }
  try { MAD.add(HOOKS); } finally {
    for (var j = 0; j < N.length; j++) {
      var nm = N[j];
      if (!refs[nm] || typeof G[nm] !== "function" || G[nm] === refs[nm]) continue;
      try { eval(nm + " = G[nm]"); } catch (e) {}
    }
  }
})();
