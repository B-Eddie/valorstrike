// ---- GEKKO FX ----
// Gekko ability visuals (work/gekko_fx_runtime.js), reference-grounded in the wiki showcase clips
// (wiki.playvalorant.com/en-us/images/Mosh_Pit_Showcase.mp4, Wingman_Showcase.mp4,
// Dizzy_Showcase.mp4, Thrash_Showcase.mp4; frame sheets reviewed 2026-11-04).
// Procedural approximation, not extracted game assets. Mechanics (damage, stun, blind, detain,
// reclaim rules) stay in the caller; this module draws only.
//   Mosh Pit: green blob creature lobbed; pool = dark-green lobed goo with bubbling lumps; boom = goo geyser.
//   Wingman: yellow blob runner with little wings; boom = yellow-white star flash (plant/defuse cue).
//   Dizzy: blue winged blob flyer; bolt = blue energy streak; pop = blue splash (blind cue).
//   Thrash: big pink-red spectral shark, swishing tail; boom = pink splash + detain tendrils.
//   Globules: glowing blue-green reclaim orbs with a soft ring.
// Contract: entries take world positions, return a handle with .end() (movers also .move(...)).
// Game-dt driven: gkxUseGameTick() once, then gkxTick(dt) per frame; otherwise a rAF pump runs
// while effects exist. Cloned per-effect materials disposed on end; shared geometry/programs persist.
// Globals used (read-only): THREE, scene, camera?, document?. gkxReset() ends every live effect.
var gkxU = { value: 0 }, gkxLive = [], gkxPumpOn = false, gkxGT = false, gkxGeo = null, gkxProg = {};
function gkxGeos() { if (gkxGeo) return gkxGeo; gkxGeo = {
  sph: new THREE.SphereGeometry(1, 20, 14),
  ring: new THREE.RingGeometry(0.86, 1, 48),
  torus: new THREE.TorusGeometry(1, 0.06, 8, 40),
  cone: new THREE.ConeGeometry(0.5, 1, 6),
  plane: new THREE.PlaneGeometry(1, 1, 1, 4) }; for (const k in gkxGeo) gkxGeo[k].userData.shared = true; return gkxGeo; }
function gkxShader(k, frag, opts) { if (gkxProg[k]) return gkxProg[k]; const m = new THREE.ShaderMaterial(Object.assign({
  uniforms: { uT: gkxU, uP: { value: 0 }, uSeed: { value: 0 }, uA: { value: 1 } },
  vertexShader: "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
  fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide }, opts || {}));
  gkxProg[k] = m; return m; }
// creature skin: glossy colored blob with lighter belly, subtle wobble sheen. uSeed picks palette slot via uCol uniforms baked per clone.
const gkxBLOB = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;uniform vec3 uColA;uniform vec3 uColB;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.5);float belly=(1.0-smoothstep(-0.5,0.4,vP.y));float sheen=0.5+0.5*sin(vP.x*6.0+uT*3.0+uSeed)*sin(vP.y*5.0-uT*2.0);vec3 c=mix(uColA,uColB,belly*0.7+sheen*0.15);c+=vec3(1.0)*f*f*0.35;float a=(0.92+0.08*f)*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// goo pool: dark lobed surface, bubbling sheen
const gkxGOO = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float x=vUv.x-0.5,y=vUv.y-0.5;float r=length(vec2(x,y))*2.0;float lobe=0.82+0.10*sin(atan(y,x)*7.0+uSeed)+0.06*sin(atan(y,x)*13.0-uT*0.8);float edge=1.0-smoothstep(lobe-0.12,lobe,r);float bub=0.5+0.5*sin(x*31.0+uT*2.6+uSeed)*sin(y*27.0-uT*2.1);vec3 c=mix(vec3(0.07,0.30,0.04),vec3(0.30,0.70,0.10),bub*0.4+pow(1.0-r,2.0)*0.25);c+=vec3(0.45,0.95,0.25)*pow(bub,7.0)*0.45;float a=edge*0.94*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// spectral shark skin: hot pink-red energy, white-hot fresnel rim, flame stripes
const gkxSHARK = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.4);float flame=0.5+0.5*sin(vUv.y*16.0+vP.x*5.0-uT*4.0+uSeed);vec3 c=mix(vec3(0.55,0.04,0.22),vec3(1.0,0.35,0.55),flame*0.45+f*0.5);c+=vec3(1.0,0.75,0.85)*f*f*0.5;float a=(0.5+0.45*f)*(0.85+0.15*flame)*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// detain tendril: pink-red ribbon
const gkxTETH = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float x=vUv.x,y=vUv.y;float sway=sin(x*8.0-uT*5.0+uSeed*8.0)*0.14;float across=smoothstep(0.0,0.25,y+sway)*(1.0-smoothstep(0.75+sway,1.0,y+sway));float tail=1.0-x;float flow=0.6+0.4*sin(x*19.0-uT*7.0+uSeed);vec3 c=mix(vec3(0.45,0.05,0.20),vec3(1.0,0.45,0.60),pow(tail,1.7));float a=across*(0.25+0.75*tail)*flow*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
var gkxGlowTex = null, gkxMoteTex = null;
function gkxTexGlow() { if (gkxGlowTex) return gkxGlowTex; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,0.5)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  gkxGlowTex = new THREE.CanvasTexture(c); return gkxGlowTex; }
function gkxTexMote() { if (gkxMoteTex) return gkxMoteTex; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 1, 32, 32, 30); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.5, "rgba(255,255,255,0.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  gkxMoteTex = new THREE.CanvasTexture(c); return gkxMoteTex; }
function gkxMat(k, shader, seed, colA, colB, opts) { const m = gkxShader(k, shader, opts).clone(); m.uniforms.uT = gkxU; if (seed !== undefined) m.uniforms.uSeed.value = seed;
  if (colA !== undefined) { m.uniforms.uColA = { value: new THREE.Vector3(...colA) }; m.uniforms.uColB = { value: new THREE.Vector3(...colB) }; } return m; }
// gkxBLOB needs palette uniforms on the shared program too (first creation)
function gkxBlobMat(seed, colA, colB) { const m = gkxShader("blob", gkxBLOB).clone(); m.uniforms.uT = gkxU; m.uniforms.uSeed.value = seed;
  m.uniforms.uColA = { value: new THREE.Vector3(...colA) }; m.uniforms.uColB = { value: new THREE.Vector3(...colB) }; return m; }
function gkxBasic(c, o, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }); }
function gkxGlow(c, o, s, add) { const m = new THREE.SpriteMaterial({ map: gkxTexGlow(), color: c, transparent: true, opacity: o, depthWrite: false, blending: add === false ? THREE.NormalBlending : THREE.AdditiveBlending }); const sp = new THREE.Sprite(m); sp.scale.setScalar(s || 1); return sp; }
function gkxFree(objs) { objs.forEach((o) => { try { scene.remove(o); o.traverse((q) => { if (q.material && q.material.dispose) q.material.dispose(); if (q.geometry && q.geometry.userData && q.geometry.userData.own) q.geometry.dispose(); }); } catch (e) {} }); }
function gkxPush(fx) { if (gkxLive.length > 24) { const o = gkxLive.shift(); try { o.done(); } catch (e) {} } gkxLive.push(fx); if (!gkxGT && !gkxPumpOn) { gkxPumpOn = true; gkxPump.last = null; requestAnimationFrame(gkxPump); } return fx; }
function gkxStep(dt) { gkxU.value += dt; for (let i = gkxLive.length - 1; i >= 0; i--) { const fx = gkxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} }
  if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} gkxLive.splice(i, 1); } } }
function gkxPump() { if (gkxGT) { gkxPumpOn = false; return; } const now = (function () { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } })();
  const dt = Math.min(0.1, Math.max(0.0005, now - (gkxPump.last || now))); gkxPump.last = now; gkxStep(dt);
  if (gkxLive.length) requestAnimationFrame(gkxPump); else gkxPumpOn = false; }
function gkxUseGameTick() { gkxGT = true; gkxPumpOn = false; }
function gkxTick(dt) { gkxStep(dt); }
function gkxFx(ttl, objs, tick, done) { const fx = { age: 0, ttl, objs, tick: tick || function () {}, done: done || function () { gkxFree(objs); } }; objs.forEach((o) => scene.add(o)); gkxPush(fx); return { fx, end: function () { gkxEnd(this); } }; }
function gkxErr(e) { try { xE(e); } catch (e2) {} return null; }
function gkxSparks(p, n, col, speed, size) { try { const N = n || 18, pos = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.2, s = (speed || 4) * (0.5 + Math.random()); vel.push([Math.cos(a) * Math.sin(b) * s, Math.cos(b) * s, Math.sin(a) * Math.sin(b) * s]); }
  const pg = new THREE.BufferGeometry(); pg.userData.own = 1; pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: gkxTexMote(), color: col, size: size || 0.3, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.position.set(p.x, p.y, p.z);
  return gkxFx(0.8, [pts], (dt, age, k) => { const a3 = pg.attributes.position.array; for (let i = 0; i < N; i++) { vel[i][1] -= 6 * dt; a3[i * 3] += vel[i][0] * dt; a3[i * 3 + 1] += vel[i][1] * dt; a3[i * 3 + 2] += vel[i][2] * dt; }
    pg.attributes.position.needsUpdate = true; pts.material.opacity = 1 - k; });
 } catch (e) { return gkxErr(e); } }
// ---- entries ----
// Mosh Pit: the lobbed green blob. move() follows the arc; on land the caller swaps to gkxMoshPool.
// Mosh pool: lobed dark-green goo, bubbling lumps rising. seconds = pit duration; end shrinks it.
// Mosh boom: the pit detonates - goo geyser + green shock ring.
// Wingman: yellow blob runner with little wings and feet nubs. move(x, y, z, yaw) steers.
// Wingman boom: yellow-white star flash (plant/defuse complete cue).
// Dizzy: blue winged blob flyer. move(x, y, z, yaw) steers.
// Dizzy bolt: blue energy streak from the creature to the victim.
// Thrash: the big steered pink-red spectral shark. move(x, y, z, yaw) steers; gkxThrashBoom on detonate.
// Thrash boom: pink splash explosion + a ring of detain tendrils.
// Globule: the reclaim orb left after a creature ends. Glowing blue-green orb + soft ring, gentle pulse.
// optional Thrash control tint (the reference's pink first-person filter). The game's own drone
// overlay (#xDr) may already cover this; call gkxVeil(true) only if it does not.
function gkxVeil(on) { try { if (!on) { document.querySelectorAll(".gkxV").forEach((e) => e.remove()); return; }
  if (!document.getElementById("gkxCss")) { const s = document.createElement("style"); s.id = "gkxCss";
    s.textContent = ".gkxV{position:fixed;inset:0;pointer-events:none;z-index:6;background:radial-gradient(120% 120% at 50% 50%,rgba(90,20,50,0) 55%,rgba(90,15,45,.5) 100%),rgba(255,80,150,.13)}";
    (document.head || document.documentElement).appendChild(s); }
  const d = document.createElement("div"); d.className = "gkxV"; document.body.appendChild(d); } catch (e) {} }
// Thrash detonation (wiki Thrash_Showcase): the whole view floods hot pink for a moment, then clears.
function gkxFlash() { try { const d = document.createElement("div"); d.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:6;background:radial-gradient(120% 120% at 50% 50%,rgba(255,90,200,.55),rgba(255,40,170,.85));opacity:1;transition:opacity .9s ease-out"; document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = "0"; })); setTimeout(() => d.remove(), 1100); } catch (e) {} }
// ---- END GEKKO FX ----
