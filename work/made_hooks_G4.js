// Made ability models: Hush, Iso, Jett, Miks.
// World placement helpers run inside the page, so they can read dfxGY / jAim / blocked / yaw.
MAD.add([
  // ---------------- Hush ----------------
  // Flow: the made model is the thrown dice; it lands where the dash anchor is (destination ground point).
  { a: "Hush", d: "hush", k: "flow", fn: "hushxFlow", world: true, ttl: 3.6, o: { size: 0.55 },
    at: function (args) {
      var p = args[0] || {}, fxw = 0, fzw = 0, dmax = 17;
      try { var d = jAim(), l = d ? Math.hypot(d.x, d.z) : 0; if (l > 0.01) { fxw = d.x / l; fzw = d.z / l; } } catch (e) {}
      if (!fxw && !fzw) { var ay = (typeof yaw === "number") ? yaw : 0; fxw = -Math.sin(ay); fzw = -Math.cos(ay); }
      var dist = dmax;
      try { for (var st = 1; st <= dmax; st += 0.5) { if (typeof blocked === "function" && blocked(p.x + fxw * st, p.z + fzw * st, 0.3, (p.y || 0) + 0.3)) { dist = Math.max(1.5, st - 0.8); break; } } } catch (e) {}
      var ax = p.x + fxw * dist, az = p.z + fzw * dist, gy = p.y || 0;
      try { gy = dfxGY(ax, az, p.y); } catch (e) {}
      return { x: ax, y: gy, z: az };
    } },
  // Displacement: dice appears at the blink destination.
  { a: "Hush", d: "hush", k: "displacement", fn: "hushxDisplacement", world: true, ttl: 3.7, o: { size: 0.55 },
    at: function (args) {
      var to = args[1] || {}, gy = to.y || 0;
      try { gy = dfxGY(to.x, to.z, to.y); } catch (e) {}
      return { x: to.x, y: gy, z: to.z };
    } },
  // Suspension: mist dome at the projectile impact point (origin + direction * speed * travelT).
  { a: "Hush", d: "hush", k: "suspension", fn: "hushxSuspension", world: true, ttl: 5.4, o: { size: 4.6 },
    at: function (args) {
      var o = args[0] || {}, d = args[1] || {}, op = args[2] || {}, sp = op.speed || 12, tt = op.travelT || 2;
      var hx = o.x + d.x * sp * tt, hz = o.z + d.z * sp * tt, gy = o.y || 0;
      try { gy = dfxGY(hx, hz, o.y); } catch (e) {}
      return { x: hx, y: gy, z: hz };
    } },

  // ---------------- Iso ----------------
  // Contingency: the sliding wall card rides the wall group (root at ground, rotated to the wall plane).
  { a: "Iso", d: "iso", k: "contingency", fn: "isoxContingency", o: { height: 2.55, ly: 0 } },
  // Undercut: plated orb rides the projectile group (centred on the orb).
  { a: "Iso", d: "iso", k: "undercut", fn: "isoxUndercut", o: { size: 2.0, ly: -0.68 } },
  // Double Tap: shield shell around the caster (root at the caster's feet, facing yaw + PI).
  { a: "Iso", d: "iso", k: "double_tap", fn: "isoxDoubleTap", o: { size: 2.3, ly: 0 } },
  // Kill Contract: the violet cage that closes on the target at the cast (root group at ground, effect is a tall pillar).
  { a: "Iso", d: "iso", k: "kill_contract", fn: "isoxKCCast", o: { size: 9.4, ly: 0 } },

  // ---------------- Jett ----------------
  // Cloudburst: the smoke dome base sits on the ground at the cloud centre.
  { a: "Jett", d: "jett", k: "cloudburst", fn: "jfxCbCloud", world: true, ttl: 2.5, o: { size: 6.4 },
    at: function (args) {
      var p = args[0] || {}, gy = p.y || 0;
      try { gy = dfxGY(p.x, p.z, p.y); } catch (e) {}
      return { x: p.x, y: gy, z: p.z };
    } },
  // Jett Cloudburst is drawn by the B14 look pass (b14JettCloudBody) when it is present: xCbCloud returns it before jfxCbCloud runs.
  // Signature: (x, y, z, dur) with y at the cloud centre (gy + R * 0.82); the model sits on the ground under it.
  { a: "Jett", d: "jett", k: "cloudburst", fn: "b14JettCloudBody", world: true, ttl: 2.5, o: { size: 6.4 },
    at: function (args) { var a = args || []; return { x: a[0] || 0, y: (a[1] || 0) - 2.7, z: a[2] || 0 }; } },
  // Tailwind: wind streak at the middle of the dash.
  { a: "Jett", d: "jett", k: "tailwind", fn: "jfxTailwindDash", world: true, ttl: 0.55, o: { size: 3.0 },
    at: function (args) {
      var a = args[0] || {}, b = args[1] || {};
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 0.2, z: (a.z + b.z) / 2 };
    } },
  // Updraft: wind base on the ground at the caster.
  { a: "Jett", d: "jett", k: "updraft", fn: "jfxUpdraft", world: true, ttl: 0.72, o: { size: 2.6 },
    at: function (args) {
      var p = args[0] || {}, gy = p.y || 0;
      try { gy = dfxGY(p.x, p.z, p.y); } catch (e) {}
      return { x: p.x, y: gy, z: p.z };
    } },

  // ---------------- Miks ----------------
  // Bassquake: wave front rides the forward-facing ground group.
  { a: "Miks", d: "miks", k: "bassquake", fn: "mkxBassquake", o: { size: 7.5, ly: 0 } },
  // Harmonize: pink/gold tuning shell at the caster's feet.
  { a: "Miks", d: "miks", k: "harmonize", fn: "mkxHarmonize", world: true, ttl: 8, o: { size: 2.0 },
    at: function (args) {
      var p = args[0] || {}, gy = p.y || 0;
      try { gy = dfxGY(p.x, p.z, p.y); } catch (e) {}
      return { x: p.x, y: gy, z: p.z };
    } },
  // MPulse: pulse disc on the ground group.
  { a: "Miks", d: "miks", k: "mpulse", fn: "mkxMPulse", o: { size: 11.0, ly: 0 } },
  // Waveform: violet sound dome at the smoke centre, on the ground.
  { a: "Miks", d: "miks", k: "waveform", fn: "mkxWaveformSmoke", world: true, ttl: 14, o: { size: 8.0 },
    at: function (args) {
      var p = args[0] || {}, gy = p.y || 0;
      try { gy = dfxGY(p.x, p.z, p.y); } catch (e) {}
      return { x: p.x, y: gy, z: p.z };
    } }
]);
