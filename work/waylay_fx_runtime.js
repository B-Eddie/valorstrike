// ---- WAYLAY FX ----
// Waylay ability visuals, reference-grounded in the wiki showcase clips viewed 2026-11-04
// (wiki.playvalorant.com/en-us/images/Saturate_Showcase.mp4, Lightspeed_Showcase.mp4,
// Refract_Showcase.mp4, Convergent_Paths_Showcase.mp4; ability pages /Saturate, /Lightspeed,
// /Refract, /Convergent_Paths). Procedural approximation, not extracted game assets.
//   Saturate: a thrown light that swells into a translucent lavender iridescent dome with a cyan inner ring.
//   Lightspeed: chartreuse light streaks along the dash path, brief glow at both ends.
//   Refract: a small golden beacon mote; the return is a radial chromatic starburst + arrival flash.
//   Convergent Paths (wiki dims 36 x 13.5 m, near edge 3 m ahead, 1 s windup, beam expands from the middle
//     outward in 4 ticks 0.125 s apart): twin ground lanes, chartreuse and violet, flowing light, then fade.
// Pure client fx: damage, timing and sound stay in the caller. Self-cleaning via the shared tick.
// Globals used (read-only): THREE, scene, camera, player, xE.
//
// Contract (integrator owns wiring):
//   Entries take world positions (THREE.Vector3 or {x,y,z}) and return a handle {fx, end()} or null on error.
//   h.end() stops the effect early; per-effect materials and geometries are disposed recursively.
//   wayxEnd(h) same. wayxReset() ends everything (round reset).
//   wayxUseGameTick() then wayxTick(dt) drives all effects with the game dt; otherwise a rAF pump runs
//   while effects exist (client dt caps apply there, not wall time).
//   wayxConvergentPaths(o, yaw, opts): o is the NEAR EDGE of the lane area (the server row p, 3 m ahead of
//   the caster), yaw the cast yaw; opts {len=36, w=13.5, wind=1, life=7}. The 'paths' fx row carries yaw;
//   len/w fall back to the wiki constants when the row omits them.
var wayxU = { value: 0 }, wayxLive = [], wayxPumpOn = false, wayxGT = null, wayxGeo = null, wayxProg = {};
function wayxNow() { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } }
function wayxGeos() { if (wayxGeo) return wayxGeo; wayxGeo = {
  sph: new THREE.SphereGeometry(1, 24, 16),
  ring: new THREE.RingGeometry(0.9, 1, 48),
  plane: new THREE.PlaneGeometry(1, 1),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24, 1, true) }; return wayxGeo; }
function wayxShader(k, frag, opts) { if (wayxProg[k]) return wayxProg[k]; const m = new THREE.ShaderMaterial(Object.assign({
  uniforms: { uT: wayxU, uP: { value: 0 }, uSeed: { value: 0 }, uA: { value: 1 } },
  vertexShader: "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
  fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide }, opts || {}));
  m.userData.wayx = k; wayxProg[k] = m; return m; }
// Saturate dome: translucent lavender iridescence, fresnel sheen
const wayxDOME = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.8);\n" +
  "float w=sin(vP.x*3.0+uT*1.6+uSeed)*sin(vP.y*4.0-uT*1.2)*0.5+0.5;\n" +
  "vec3 c=mix(vec3(0.62,0.48,0.95),vec3(0.80,0.70,1.0),f);c+=vec3(0.45,0.9,1.0)*pow(f,3.0)*0.35;\n" +
  "float a=(0.28+0.45*f)*(0.85+0.15*w)*uA*(1.0-uP);\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// Convergent Paths lane sheet: twin lanes (chartreuse + violet), light flowing forward, expansion mask uP 0->1
const wayxLANE = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;uniform vec3 uCol;\n" +
  "void main(){float x=vUv.y,y=vUv.x; // x along length 0..1 (near->far), y across one strip\n" +
  "float expand=abs(x-0.5)*2.0; // 0 at middle, 1 at both ends\n" +
  "float on=1.0-smoothstep(uP*1.15-0.25,uP*1.15,expand);\n" +
  "float rag=sin(y*37.0+uSeed*11.0)*0.5+sin(y*13.0-uT*3.0)*0.5;\n" +
  "float lane=smoothstep(0.0,0.10,y+rag*0.05)*(1.0-smoothstep(0.90,1.0,y+rag*0.05));\n" +
  "float flow=0.55+0.45*sin(x*24.0-uT*8.0+uSeed);\n" +
  "float core=1.0-smoothstep(0.0,0.30,abs(y-0.5));\n" +
  "vec3 c=uCol*(0.55+0.45*flow)+vec3(1.0,1.0,0.95)*core*0.35;\n" +
  "float a=(0.45+0.35*flow+0.25*core)*lane*on*uA;\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
function wayxMat(k, shader, seed, opts) { const m = wayxShader(k, shader, opts).clone(); m.uniforms.uT = wayxU; if (seed !== undefined) m.uniforms.uSeed.value = seed; return m; }
function wayxBasic(c, o, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }); }
function wayxPush(fx) { if (wayxLive.length > 24) { const o = wayxLive.shift(); try { o.done(); } catch (e) {} } wayxLive.push(fx); if (!wayxGT && !wayxPumpOn) { wayxPumpOn = true; wayxPump.last = wayxNow(); requestAnimationFrame(wayxPump); } return fx; }
function wayxPump() { if (wayxGT) { wayxPumpOn = false; return; } const now = wayxNow(), dt = Math.min(0.1, Math.max(0.0005, now - (wayxPump.last || now))); wayxPump.last = now; wayxU.value += dt;
  for (let i = wayxLive.length - 1; i >= 0; i--) { const fx = wayxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} }
    if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} wayxLive.splice(i, 1); } }
  if (wayxLive.length) requestAnimationFrame(wayxPump); else wayxPumpOn = false; }
function wayxUseGameTick() { wayxGT = true; wayxPumpOn = false; }
function wayxTick(dt) { wayxU.value += dt; for (let i = wayxLive.length - 1; i >= 0; i--) { const fx = wayxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} } if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} wayxLive.splice(i, 1); } } }
function wayxFx(ttl, objs, tick, done, geos) { const fx = { age: 0, ttl, objs, tick, done: done || function () { objs.forEach((o) => { try { scene.remove(o); o.traverse((m) => { if (m.material && m.material.dispose) m.material.dispose(); }); } catch (e) {} }); if (geos) geos.forEach((g) => { try { g.dispose(); } catch (e) {} }); } }; objs.forEach((o) => scene.add(o)); wayxPush(fx); return { fx, end: function () { wayxEnd(this); } }; }
function wayxV3(p) { return p && p.isVector3 ? p : new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0); }
function wayxNearPlayer(p, d) { try { return player && Math.hypot(player.x - p.x, player.z - p.z) < d; } catch (e) { return false; } }
// ---- Saturate: thrown light -> lavender iridescent dome with cyan inner ring ----
// ---- Lightspeed: chartreuse streaks along the dash path ----
// ---- Refract beacon + return starburst ----
// ---- Convergent Paths: twin light lanes (violet + chartreuse) expanding from the middle outward ----
// ANCHOR INTERPRETATION UNSETTLED: the wiki's "3 m ahead" may be the area's near edge or its centre.
// opts.anchor: "near" (default; o is the near edge, matching the current server row p) or "center"
// (o is the area centre). Do not treat the default as confirmation - integrator owns the final call.
// ---- round reset / cancel hook ----
// ---- END WAYLAY FX ----
