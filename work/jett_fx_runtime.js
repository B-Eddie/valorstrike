// ---- JETT FX ----
// Jett ability visuals (work/jett_fx_runtime.js), reference-grounded in the wiki showcase clips
// (wiki.playvalorant.com/en-us/images/Cloudburst_Showcase.mp4, Updraft_Showcase.mp4,
// Tailwind_Showcase.mp4, Blade_Storm_Showcase.mp4; frame sheets reviewed 2026-11-04).
// Procedural approximation, not extracted game assets. Main entries preserve game mechanics.
// All positions are world-space [x,y,z] arrays or {x,y,z}. Returns handles {fx,end()}.
// jfxUseGameTick() then jfxTick(dt) hands timing to the game loop (jFxTick wires it);
// otherwise a single rAF pump runs while effects exist. Effect age is game dt only.
// Shared geometry/textures persist; cloned per-effect materials are disposed recursively.
// end() on long-lived handles (dieable) plays the dissipate phase, then cleanup runs.
var jfxU = { value: 0 }, jfxLive = [], jfxPumpOn = false, jfxGT = null, jfxGeo = null, jfxTex = {};
function jfxNow() { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } }
function jfxDomeTex() { return jfxCanvasTex("dome", 256, (g, s) => { g.clearRect(0, 0, s, s);
  g.fillStyle = "rgba(255,255,255,0.96)"; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 130; i++) { const x = Math.random() * s, y = Math.random() * s, rr = s * (0.04 + Math.random() * 0.12);
    const r = g.createRadialGradient(x, y, 1, x, y, rr); const dk = Math.random() < 0.5;
    r.addColorStop(0, dk ? "rgba(118,150,186,0.7)" : "rgba(255,255,255,0.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); }
  for (let i = 0; i < 14; i++) { const x = Math.random() * s, y = Math.random() * s, rr = s * (0.18 + Math.random() * 0.2);
    const r = g.createRadialGradient(x, y, 1, x, y, rr); r.addColorStop(0, "rgba(128,158,194,0.55)"); r.addColorStop(1, "rgba(128,158,194,0)"); g.fillStyle = r; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); }
  g.save(); g.translate(s / 2, s / 2); g.rotate(-0.55);
  for (let i = 0; i < 4; i++) { const yb = -s * 0.3 + i * s * 0.2, hh = s * 0.07;
    const rb = g.createLinearGradient(0, yb - hh, 0, yb + hh); rb.addColorStop(0, "rgba(150,185,222,0)"); rb.addColorStop(0.5, "rgba(150,185,222,0.4)"); rb.addColorStop(1, "rgba(150,185,222,0)");
    g.fillStyle = rb; g.beginPath(); for (let x = -s; x <= s; x += 8) { const yy = yb + Math.sin(x * 0.04 + i * 2.1) * s * 0.02; x === -s ? g.moveTo(x, yy - hh) : g.lineTo(x, yy - hh); }
    for (let x = s; x >= -s; x -= 8) { const yy = yb + Math.sin(x * 0.04 + i * 2.1) * s * 0.02; g.lineTo(x, yy + hh); } g.closePath(); g.fill(); }
  g.restore();
  g.globalCompositeOperation = "destination-in";
  const v = g.createLinearGradient(0, 0, 0, s); v.addColorStop(0, "rgba(255,255,255,0.85)"); v.addColorStop(0.15, "rgba(255,255,255,1)"); v.addColorStop(0.85, "rgba(255,255,255,1)"); v.addColorStop(1, "rgba(255,255,255,0.9)");
  g.fillStyle = v; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.3, x = s/2 + Math.cos(a) * s * 0.5, y = s/2 + Math.sin(a) * s * 0.5, rr = s * (0.04 + Math.random() * 0.07);
    g.globalCompositeOperation = "destination-out"; const r2 = g.createRadialGradient(x, y, 1, x, y, rr); r2.addColorStop(0, "rgba(0,0,0,0.5)"); r2.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r2; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); g.globalCompositeOperation = "destination-in"; } }); }
function jfxGeos() { if (jfxGeo) return jfxGeo; jfxGeo = {
  sph: new THREE.SphereGeometry(1, 24, 16),
  ring: new THREE.RingGeometry(0.72, 1, 48),
  torus: new THREE.TorusGeometry(1, 0.05, 8, 40),
  plane: new THREE.PlaneGeometry(1, 1),
  cone: new THREE.ConeGeometry(0.5, 1, 8),
  blade: jfxKunaiGeo() }; return jfxGeo; }
// kunai: flat diamond blade + grip, unit length ~0.4 along +Y, tip at top
function jfxCanvasTex(key, size, draw) { if (jfxTex[key]) return jfxTex[key];
  const c = document.createElement("canvas"); c.width = c.height = size; draw(c.getContext("2d"), size);
  jfxTex[key] = new THREE.CanvasTexture(c); return jfxTex[key]; }
function jfxPuffTex() { return jfxCanvasTex("puff", 128, (g, s) => { g.clearRect(0, 0, s, s);
  for (let i = 0; i < 22; i++) { const a = Math.random() * 6.3, d = Math.random() * s * 0.20, x = s/2 + Math.cos(a) * d, y = s/2 + Math.sin(a) * d, rr = s * (0.12 + Math.random() * 0.16);
    const r = g.createRadialGradient(x, y, 1, x, y, rr); r.addColorStop(0, "rgba(255,255,255,0.5)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); }
  g.globalCompositeOperation = "destination-in";
  const r2 = g.createRadialGradient(s/2, s/2, s * 0.05, s/2, s/2, s * 0.48); r2.addColorStop(0, "rgba(0,0,0,1)"); r2.addColorStop(0.7, "rgba(0,0,0,0.95)"); r2.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r2; g.fillRect(0, 0, s, s);
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 8; i++) { const a = Math.random() * 6.3, d = s * (0.30 + Math.random() * 0.16), x = s/2 + Math.cos(a) * d, y = s/2 + Math.sin(a) * d, rr = s * (0.08 + Math.random() * 0.09);
    const r = g.createRadialGradient(x, y, 1, x, y, rr); r.addColorStop(0, "rgba(0,0,0,0.6)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); }
  g.globalCompositeOperation = "source-over"; }); }
function jfxWispTex() { return jfxCanvasTex("wisp", 64, (g, s) => { g.clearRect(0, 0, s, s);
  const r = g.createRadialGradient(s/2, s/2, 2, s/2, s/2, s/2); r.addColorStop(0, "rgba(255,255,255,0.95)"); r.addColorStop(0.35, "rgba(240,248,255,0.55)"); r.addColorStop(1, "rgba(230,244,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, s, s);
  g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 3; g.beginPath(); g.arc(s/2, s/2, s*0.22, 0.6, 2.6); g.stroke(); }); }
function jfxGlowTex() { return jfxCanvasTex("glow", 64, (g, s) => { g.clearRect(0, 0, s, s);
  const r = g.createRadialGradient(s/2, s/2, 1, s/2, s/2, s/2); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(220,240,255,0.6)"); r.addColorStop(1, "rgba(190,225,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, s, s); }); }
function jfxBasic(c, o, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); }
function jfxSprite(c, o, tex) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex || jfxWispTex(), color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); m.userData.spr = 1; return m; }
function jfxGround(x, z, y) { try { if (typeof groundAt === "function") { const g = groundAt(x, z, 0.3, y == null ? 3 : y); if (Number.isFinite(g)) return g; } } catch (e) {} return y == null ? 0 : y; }
function jfxP(p) { return Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p; }
function jfxPush(fx) { if (jfxLive.length > 24) { const o = jfxLive.shift(); try { o.done(); } catch (e) {} }
  jfxLive.push(fx); if (!jfxGT && !jfxPumpOn) { jfxPumpOn = true; jfxPump.last = jfxNow(); requestAnimationFrame(jfxPump); } return fx; }
function jfxPump() { if (jfxGT) { jfxPumpOn = false; return; } const now = jfxNow(), dt = Math.min(0.1, Math.max(0.0005, now - (jfxPump.last || now))); jfxPump.last = now;
  jfxStep(dt); if (jfxLive.length) requestAnimationFrame(jfxPump); else jfxPumpOn = false; }
function jfxStep(dt) { jfxU.value += dt;
  for (let i = jfxLive.length - 1; i >= 0; i--) { const fx = jfxLive[i]; fx.age += dt;
    try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} }
    if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} jfxLive.splice(i, 1); } } }
function jfxUseGameTick() { jfxGT = true; jfxPumpOn = false; } // integrator then calls jfxTick(dt) per frame
function jfxTick(dt) { jfxStep(dt); }
function jfxDefaultDone(objs, parts) { return function () { objs.forEach((o) => { try { scene.remove(o); o.traverse((m) => { if (m.material && m.material.dispose) m.material.dispose(); if (m.userData.ownGeo && m.geometry) m.geometry.dispose(); }); } catch (e) {} });
  if (parts) parts.forEach((pt) => { try { scene.remove(pt.m); if (pt.m.material) pt.m.material.dispose(); } catch (e) {} }); }; }
function jfxFx(ttl, objs, tick, opts) { opts = opts || {}; const parts = opts.parts || null;
  const fx = { age: 0, ttl, objs, tick, die: opts.die || 0, dieable: !!opts.die, parts, done: opts.done || jfxDefaultDone(objs, parts) };
  objs.forEach((o) => scene.add(o)); jfxPush(fx); return { fx, end: function () { jfxEnd(this); } }; }
function jfxLogErr(e) { try { window.jfxErr = String(e && e.stack || e).slice(0, 300); xE(e); } catch (e2) {} }
// Integration hook for a round reset/cancel. Game logic must call this at its reset boundary.

// ---- Cloudburst ----
// reference: small bright white wind-orb, wispy curly trail; pop = soft burst; cloud = pale blue-white
// translucent lumpy sphere, slow internal swirl, bottom near ground, fast ~0.4s shrink cleanup.

// ---- Updraft ----
// reference: instant flat radial white wispy wind ring at the feet + short vertical white streak column, gone <1s.
// Jett Updraft / Tailwind screen look (wiki Updraft_Showcase / Tailwind_Showcase): white wind streaks rush past the edges of the view (clear centre) and fade in about half a second.
function xJettWind(sec) { let el = document.getElementById("xJWind"); if (!el) { el = document.createElement("div"); el.id = "xJWind"; const m = "radial-gradient(ellipse at 50% 50%,transparent 32%,#000 88%)"; el.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:6;opacity:0;background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,255,255,.5) 0deg .5deg,transparent .5deg 6deg),radial-gradient(ellipse at 50% 50%,transparent 45%,rgba(235,248,255,.45) 100%);-webkit-mask-image:" + m + ";mask-image:" + m; document.body.appendChild(el); }
  el.style.transition = "none"; el.style.opacity = "0.95"; void el.offsetWidth; el.style.transition = "opacity " + (sec || 0.6) + "s ease-out"; el.style.opacity = "0"; }

// ---- Tailwind ----
// reference: ~1s windup of white wisps curling around the hands; the dash is radial white speed-line
// streaks along the travel direction, world trail fading in ~0.3-0.5s.

// ---- Blade Storm ----
// reference: white-silver kunai with a blue-white glow materialize one-by-one into a hovering fan;
// the throw is a kunai with a thin bright white-blue streak; impact is a small bright flash + brief ring.
function fxRel(h) { return h && h.fx && h.fx.ttl - h.fx.age <= (h.fx.die || 0.4) + 0.001 && h.fx.ttl < 1e8; }


// drop all cached shared GPU resources (textures, geometries); next use recreates them lazily.
// integrator: call on full reconnect/reset cycles so retained memory stays bounded.
function jfxDisposeShared() { for (const k in jfxTex) { try { jfxTex[k].dispose(); } catch (e) {} delete jfxTex[k]; }
  if (jfxGeo) { for (const k in jfxGeo) { try { jfxGeo[k].dispose(); } catch (e) {} } jfxGeo = null; } }
// ---- END JETT FX ----
