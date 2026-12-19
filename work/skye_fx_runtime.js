// ---- SKYE FX ----
// Skye ability visuals (work/skye_fx_runtime.js), reference-grounded in the wiki showcase clips
// (wiki.playvalorant.com/en-us/images/Trailblazer_Showcase.mp4, Guiding_Light_Showcase.mp4,
// Regrowth_Showcase.mp4, Seekers_Showcase.mp4; frame sheets reviewed 2026-11-04).
// Procedural approximation, not extracted game assets. Game mechanics (damage, blind, timing,
// sound) stay in the caller; this module draws only.
//   Trailblazer: translucent jade spectral tiger, amber spine glow; leap = amber-green shock burst + red slashes.
//   Guiding Light: spectral green hawk, flapping wings, wisp trails; pop = white-green blinding flash + ring.
//   Regrowth: rising green sparkle motes + amber glints around the healer while it channels.
//   Seekers: small green wisp creatures with trails; reach = green burst.
// Contract: entries take world positions, return a handle with .end() (movers also .move(...)).
// Game-dt driven: skxUseGameTick() once, then skxTick(dt) per frame; otherwise a rAF pump runs
// while effects exist (standalone harness). Cloned per-effect materials are disposed on end;
// shared geometry/programs persist. Globals used (read-only): THREE, scene, camera?, player?, document?.
// skxReset() ends every live effect (round reset / disconnect hook).
var skxU = { value: 0 }, skxLive = [], skxPumpOn = false, skxGT = false, skxGeo = null, skxProg = {};
function skxGeos() { if (skxGeo) return skxGeo; skxGeo = {
  sph: new THREE.SphereGeometry(1, 20, 14),
  ring: new THREE.RingGeometry(0.86, 1, 48),
  torus: new THREE.TorusGeometry(1, 0.05, 8, 48),
  cone: new THREE.ConeGeometry(0.5, 1, 6),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  plane: new THREE.PlaneGeometry(1, 1, 1, 4) }; return skxGeo; }
// shared shader programs: uT = clock, uP = effect progress 0..1, uSeed = per-mesh variation, uA = master alpha
function skxShader(k, frag, opts) { if (skxProg[k]) return skxProg[k]; const m = new THREE.ShaderMaterial(Object.assign({
  uniforms: { uT: skxU, uP: { value: 0 }, uSeed: { value: 0 }, uA: { value: 1 } },
  vertexShader: "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;vP=p;vec4 mv=modelViewMatrix*vec4(p,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
  fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide }, opts || {}));
  skxProg[k] = m; return m; }
// spectral creature body: deep green interior, pale jade fresnel rim, faint amber energy veins
const skxSPIRIT = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.4);float w=sin(vP.y*9.0+uT*2.2+uSeed*7.0)*sin(vP.x*7.0-uT*1.7);float vein=pow(0.5+0.5*sin(vUv.y*22.0+vP.x*6.0+uT*3.0+uSeed),5.0);float sheen=0.5+0.5*sin(vP.y*15.0+vP.z*11.0+uSeed*3.0);vec3 c=mix(vec3(0.03,0.26,0.10),vec3(0.35,0.92,0.48),clamp(f*0.8+sheen*0.25,0.0,1.0));c+=vec3(1.0,0.80,0.28)*vein*0.6;c+=vec3(0.55,1.0,0.68)*f*f*0.35;float a=(0.66+0.34*f)*(0.92+0.08*w)*uA;if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// wisp trail ribbon: bright green core fading along length, ragged edges
const skxWISP = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float x=vUv.x,y=vUv.y;float rag=0.09*sin(x*37.0+uSeed*9.0)+0.06*sin(x*61.0-uT*5.0);float across=smoothstep(0.0,0.18+rag,y)*(1.0-smoothstep(0.82+rag,1.0,y));float head=smoothstep(0.0,0.10,x);float tail=1.0-x;vec3 c=mix(vec3(0.10,0.55,0.24),vec3(0.75,1.0,0.72),pow(tail,2.0));float a=across*head*(0.15+0.85*tail)*(0.75+0.25*sin(x*23.0-uT*8.0+uSeed))*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// red claw slash (Trailblazer leap hit): solid red core, hot edge
const skxSLASHR = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float x=vUv.x,y=vUv.y;float rag=0.08*sin(x*41.0+uSeed*9.0);float across=smoothstep(0.0,0.14+rag,y)*(1.0-smoothstep(0.86+rag,1.0,y));float head=smoothstep(0.0,0.08,x);float tail=1.0-x*0.75;vec3 c=mix(vec3(0.60,0.05,0.07),vec3(1.0,0.42,0.35),pow(1.0-x,2.0));float a=across*head*tail*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// hawk wing: green membrane with scalloped trailing edge and bright leading edge
const skxWING = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float x=vUv.x,y=vUv.y;float scallop=0.5+0.5*sin(x*18.849);float edge=smoothstep(0.0,0.10,x)*(1.0-smoothstep(0.55+0.12*scallop,0.98,y));float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.3);vec3 c=mix(vec3(0.07,0.38,0.16),vec3(0.62,1.0,0.62),pow(x,1.6)*0.8+f*0.5);c+=vec3(1.0,0.85,0.35)*pow(1.0-y,3.0)*0.4;float a=edge*(0.35+0.5*f+0.3*x)*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// soft radial glow sprite texture (canvas, lazy)
var skxGlowTex = null, skxDotTex = null;
function skxTexGlow() { if (skxGlowTex) return skxGlowTex; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,0.5)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  skxGlowTex = new THREE.CanvasTexture(c); return skxGlowTex; }
function skxTexMote() { // leaf-ish mote: soft dot with a pointed tip (Regrowth / Seekers sparks)
  if (skxDotTex) return skxDotTex; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 1, 32, 32, 30); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.5, "rgba(255,255,255,0.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.moveTo(32, 6); g.quadraticCurveTo(44, 26, 32, 40); g.quadraticCurveTo(20, 26, 32, 6); g.fill();
  skxDotTex = new THREE.CanvasTexture(c); return skxDotTex; }
function skxMat(k, shader, seed, opts) { const m = skxShader(k, shader, opts).clone(); m.uniforms.uT = skxU; if (seed !== undefined) m.uniforms.uSeed.value = seed; return m; }
function skxBasic(c, o, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }); }
function skxGlow(c, o, s) { const m = new THREE.SpriteMaterial({ map: skxTexGlow(), color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }); const sp = new THREE.Sprite(m); sp.scale.setScalar(s || 1); return sp; }
function skxFree(objs) { objs.forEach((o) => { try { scene.remove(o); o.traverse((q) => { if (q.material && q.material.dispose) q.material.dispose(); if (q.geometry && q.geometry.userData && q.geometry.userData.own) q.geometry.dispose(); }); } catch (e) {} }); }
function skxPush(fx) { if (skxLive.length > 24) { const o = skxLive.shift(); try { o.done(); } catch (e) {} } skxLive.push(fx); if (!skxGT && !skxPumpOn) { skxPumpOn = true; skxPump.last = null; requestAnimationFrame(skxPump); } return fx; }
function skxStep(dt) { skxU.value += dt; for (let i = skxLive.length - 1; i >= 0; i--) { const fx = skxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} }
  if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} skxLive.splice(i, 1); } } }
function skxPump() { if (skxGT) { skxPumpOn = false; return; } const now = (function () { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } })();
  const dt = Math.min(0.1, Math.max(0.0005, now - (skxPump.last || now))); skxPump.last = now; skxStep(dt);
  if (skxLive.length) requestAnimationFrame(skxPump); else skxPumpOn = false; }
function skxUseGameTick() { skxGT = true; skxPumpOn = false; } // integrator then calls skxTick(dt) per frame
function skxTick(dt) { skxStep(dt); }
function skxFx(ttl, objs, tick, done) { const fx = { age: 0, ttl, objs, tick: tick || function () {}, done: done || function () { skxFree(objs); } }; objs.forEach((o) => scene.add(o)); skxPush(fx); return { fx, end: function () { skxEnd(this); } }; }
function skxErr(e) { try { xE(e); } catch (e2) {} return null; }
// ---- creature builders (spectral: shared SPIRIT material, cloned per creature) ----
function skxTiger() { const G = skxGeos(), g = new THREE.Group(), body = skxMat("spirit", skxSPIRIT, 1.3), dark = skxBasic(0x0b3a1c, 0.85, false), gold = skxBasic(0xffdc66, 0.95, true);
  const torso = new THREE.Mesh(G.sph, body); torso.scale.set(0.4, 0.34, 0.72); torso.position.y = 0.55; g.add(torso);
  const chest = new THREE.Mesh(G.sph, body); chest.scale.set(0.36, 0.35, 0.36); chest.position.set(0, 0.58, -0.54); g.add(chest);
  const head = new THREE.Mesh(G.sph, body); head.scale.set(0.27, 0.24, 0.28); head.position.set(0, 0.78, -0.82); g.add(head);
  const snout = new THREE.Mesh(G.sph, body); snout.scale.set(0.18, 0.14, 0.2); snout.position.set(0, 0.72, -1.03); g.add(snout);
  [-1, 1].forEach((s) => { const ear = new THREE.Mesh(G.cone, body); ear.scale.set(0.14, 0.22, 0.12); ear.position.set(s * 0.16, 0.98, -0.74); g.add(ear); const eye = new THREE.Mesh(G.sph, gold); eye.scale.setScalar(0.055); eye.position.set(s * 0.13, 0.82, -1.03); g.add(eye); });
  for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(G.sph, dark); st.scale.set(0.42, 0.075, 0.09); st.position.set(0, 0.78 - i * 0.025, -0.32 + i * 0.26); g.add(st); const gl = new THREE.Mesh(G.sph, gold); gl.scale.set(0.3, 0.035, 0.055); gl.position.set(0, 0.83 - i * 0.025, -0.32 + i * 0.26); g.add(gl); }
  const legs = []; [[-0.2, -0.46], [0.2, -0.46], [-0.2, 0.44], [0.2, 0.44]].forEach(([x, z]) => { const l = new THREE.Mesh(G.cyl, body); l.scale.set(0.12, 0.58, 0.12); l.position.set(x, 0.29, z); g.add(l); const paw = new THREE.Mesh(G.sph, body); paw.scale.set(0.14, 0.08, 0.19); paw.position.set(x, 0.04, z - 0.06); g.add(paw); legs.push(l); });
  const tail = new THREE.Mesh(G.cone, body); tail.scale.set(0.11, 0.68, 0.11); tail.rotation.x = 2.25; tail.position.set(0, 0.68, 0.82); g.add(tail);
  const glow = skxGlow(0x63ff9a, 0.55, 2.2); glow.position.y = 0.6; g.add(glow);
  return { g, legs, tail, body, glow }; }
function skxBird() { const G = skxGeos(), g = new THREE.Group(), body = skxMat("spiritB", skxSPIRIT, 3.1);
  const torso = new THREE.Mesh(G.sph, body); torso.scale.set(0.26, 0.22, 0.56); g.add(torso);
  const head = new THREE.Mesh(G.sph, body); head.scale.setScalar(0.2); head.position.set(0, 0.1, -0.5); g.add(head);
  const crest = new THREE.Mesh(G.cone, body); crest.scale.set(0.1, 0.28, 0.1); crest.position.set(0, 0.26, -0.42); crest.rotation.x = -0.35; g.add(crest);
  const beak = new THREE.Mesh(G.cone, skxBasic(0xffd24a, 0.95, true)); beak.scale.set(0.1, 0.26, 0.1); beak.rotation.x = -Math.PI / 2; beak.position.set(0, 0.08, -0.74); g.add(beak);
  [-1, 1].forEach((s) => { const e = new THREE.Mesh(G.sph, skxBasic(0xfff3a8, 0.95, true)); e.scale.setScalar(0.045); e.position.set(s * 0.11, 0.14, -0.62); g.add(e); });
  const wings = []; [-1, 1].forEach((s) => { const w = new THREE.Group(); w.position.set(s * 0.14, 0.08, 0.0);
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(G.plane, skxMat("wing", skxWING, s + i * 0.4)); f.scale.set(0.95 - i * 0.18, 0.55, 1); f.position.set(s * (0.38 + i * 0.08), -i * 0.03, 0.06 + i * 0.16); f.rotation.z = s * (0.12 + i * 0.18); f.rotation.y = s * 0.25; if (s < 0) f.scale.x *= -1; w.add(f); }
    g.add(w); wings.push(w); });
  const tail = new THREE.Mesh(G.plane, skxMat("wingT", skxWING, 7)); tail.scale.set(0.5, 0.55, 1); tail.rotation.x = 0.35; tail.position.set(0, 0.02, 0.62); g.add(tail);
  const trails = []; [-1, 1].forEach((s) => { const tm = skxMat("wisp", skxWISP, s * 2.7); [Math.PI / 2, 0].forEach((rx, pi) => { const t = new THREE.Mesh(G.plane, pi ? tm : tm.clone()); t.material.uniforms.uT = skxU; t.scale.set(2.1, pi ? 0.22 : 0.3, 1); t.position.set(s * 0.5, 0.04, 1.05); t.rotation.x = rx; if (!pi) t.rotation.y = Math.PI / 2; g.add(t); trails.push(t); }); });
  const glow = skxGlow(0x63ff9a, 0.65, 1.6); glow.position.set(0, 0.06, -0.1); g.add(glow);
  return { g, wings, trails, glow }; }
function skxWisp() { const G = skxGeos(), g = new THREE.Group(); // Seekers_Activation frame: a cream-white core (#fefffa .. #eafdd0) in a three-petal green star (petals #68f078, light edges #a8f890), ribbon trail
  const core = new THREE.Mesh(G.sph, skxBasic(0xf4ffe0, 0.95, true)); core.scale.setScalar(0.085); g.add(core);
  const star = new THREE.Group(), pm = skxBasic(0x68f078, 0.82, false); for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 0.35, pt = new THREE.Mesh(G.cone, pm); pt.scale.set(0.17, 0.38, 0.05); pt.position.set(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0); pt.rotation.z = a - Math.PI / 2; star.add(pt); } g.add(star); /* 4 draws, as the old core + nose + 2 fins */
  const tmm = skxMat("wispT", skxWISP, 4.4), trail = new THREE.Group(); [Math.PI / 2, 0].forEach((rx, pi) => { const t = new THREE.Mesh(G.plane, pi ? tmm : tmm.clone()); t.material.uniforms.uT = skxU; t.scale.set(1.2, pi ? 0.12 : 0.16, 1); t.position.set(0, 0, 0.7); t.rotation.x = rx; if (!pi) t.rotation.y = Math.PI / 2; trail.add(t); }); g.add(trail);
  const glow = skxGlow(0xa8f890, 0.8, 0.7); g.add(glow);
  return { g, trail, glow, star }; }
// ---- entries ----
// Trailblazer: the steered tiger. move(x, y, z, yaw) each frame; end() dissolves it.
// Trailblazer leap: amber-green shock ring + upburst + red claw slashes hanging a beat (the concuss).
// Guiding Light: the hawk. move(x, y, z, yaw) steers; the pop is skxHawkFlash.
// Guiding Light pop: white-green blinding flash, expanding ring, sparkle burst (the blind itself is the caller's).
// shared dissolve: small mote burst (creature despawn)
function skxDissolve(p, s, col) { try { const N = 16, pos = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) { const a = Math.random() * 6.28; vel.push([Math.cos(a) * (1 + Math.random()), 1.5 + Math.random() * 2, Math.sin(a) * (1 + Math.random())]); }
  const pg = new THREE.BufferGeometry(); pg.userData.own = 1; pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: skxTexMote(), color: col || 0x9dffb0, size: 0.3 * (s || 1), transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.position.set(p.x, (p.y || 0) + 0.4, p.z);
  return skxFx(0.7, [pts], (dt, age, k) => { const a3 = pg.attributes.position.array; for (let i = 0; i < N; i++) { a3[i * 3] += vel[i][0] * dt; a3[i * 3 + 1] += vel[i][1] * dt; a3[i * 3 + 2] += vel[i][2] * dt; } pg.attributes.position.needsUpdate = true; pts.material.opacity = 0.95 * (1 - k); });
 } catch (e) { return skxErr(e); } }
// Regrowth: channel aura - rising green motes + amber glints around the caster, a soft ground ring. move() follows the caster.
// Seekers: one wisp creature per seeker. move() steers it home; skxSeekerBurst on reach.
// optional Trailblazer control tint (the reference's green first-person filter). The game's own drone
// overlay (#xDr) may already cover this; call skxVeil(true) only if it does not.
function skxVeil(on) { try { if (!on) { document.querySelectorAll(".skxV").forEach((e) => e.remove()); return; }
  if (!document.getElementById("skxCss")) { const s = document.createElement("style"); s.id = "skxCss";
    s.textContent = ".skxV{position:fixed;inset:0;pointer-events:none;z-index:6;background:radial-gradient(120% 120% at 50% 50%,rgba(30,90,40,0) 55%,rgba(20,80,35,.45) 100%),rgba(40,120,55,.14)}";
    (document.head || document.documentElement).appendChild(s); }
  const d = document.createElement("div"); d.className = "skxV"; document.body.appendChild(d); } catch (e) {} }
function skxSyncTick() { try {
  if (RS.hk && RS.hk.jx && RS.hk.m.parent) { const p = RS.hk.m.position, d = RS.hk.d; RS.hk.jx.move(p.x, p.y, p.z, Math.atan2(-d.x, -d.z)); }
  RS.sk.forEach((q) => { if (q.jx && q.m.parent) q.jx.move(q.m.position.x, q.m.position.y, q.m.position.z); });
  const tb = !!(J.dr && J.dr.tb && running);
  if (tb) { if (!J._skT) J._skT = skxTrailblazer(J.dr.x, xFy(J.dr.x, J.dr.z), J.dr.z, yaw); if (J._skT && J._skT.move) J._skT.move(J.dr.x, xFy(J.dr.x, J.dr.z), J.dr.z, yaw); }
  else if (J._skT) { try { J._skT.end(); } catch (er) {} J._skT = null; }
} catch (er) {} }
// ---- END SKYE FX ----
