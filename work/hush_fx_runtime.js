// ---- HUSH FX ----
// Hush ability visuals, reference-grounded in the wiki showcase clips viewed 2026-11-04
// (wiki.playvalorant.com/en-us/images/Flow_Showcase.mp4, Flashbulb_Showcase.mp4,
// Displacement_Showcase.mp4, Suspension_Showcase.mp4; ability pages /Flow, /Flashbulb,
// /Displacement, /Suspension). Procedural approximation, not extracted game assets.
//   Flow: purple launch pad ring + chevron + rising motes at the anchor, burst on propel.
//   Flashbulb: purple orb arcs out, pops into a bright magenta star flash + pink haze.
//   Displacement: a glowing purple dice tumbles through the air, lands, and a swirl of purple
//     motes spirals inward as the pull fires.
//   Suspension: a magenta X-star projectile with a trail; on impact a purple mist dome and a
//     crystalline ground web linger while the target is levitated.
// Pure client fx: damage, timing and sound stay in the caller. Self-cleaning via the shared tick.
// Globals used (read-only): THREE, scene, camera, player, xE.
//
// Contract (integrator owns wiring):
//   Entries take world positions (THREE.Vector3 or {x,y,z}) and return a handle {fx, end()} or null on error.
//   h.end() stops the effect early; per-effect materials and geometries are disposed recursively.
//   hushxEnd(h) same. hushxReset() ends everything (round reset).
//   hushxUseGameTick() then hushxTick(dt) drives all effects with the game dt; otherwise a rAF pump runs
//   while effects exist (client dt caps apply there, not wall time).
//   hushxSuspension(o, d, opts): o muzzle, d unit direction, opts {speed=12, travelT} - pass travelT when the
//   server already resolved the hit; otherwise end() triggers the burst where the projectile is.
var hushxU = { value: 0 }, hushxLive = [], hushxPumpOn = false, hushxGT = null, hushxGeo = null, hushxProg = {};
function hushxNow() { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } }
function hushxGeos() { if (hushxGeo) return hushxGeo; hushxGeo = {
  sph: new THREE.SphereGeometry(1, 20, 14),
  ring: new THREE.RingGeometry(0.85, 1, 40),
  plane: new THREE.PlaneGeometry(1, 1),
  box: new THREE.BoxGeometry(1, 1, 1) }; return hushxGeo; }
function hushxShader(k, frag, opts) { if (hushxProg[k]) return hushxProg[k]; const m = new THREE.ShaderMaterial(Object.assign({
  uniforms: { uT: hushxU, uP: { value: 0 }, uSeed: { value: 0 }, uA: { value: 1 } },
  vertexShader: "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
  fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide }, opts || {}));
  m.userData.hushx = k; hushxProg[k] = m; return m; }
// purple mist dome (Suspension landing)
const hushxMIST = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.6);\n" +
  "float w=sin(vP.x*4.0+uT*2.0+uSeed)*sin(vP.z*3.0-uT*1.5)*0.5+0.5;\n" +
  "vec3 c=mix(vec3(0.62,0.10,0.62),vec3(0.95,0.35,0.95),f)+vec3(0.4,0.05,0.35)*w*0.3;\n" +
  "float a=(0.14+0.38*f)*(0.8+0.2*w)*uA;\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// smooth transparent hemisphere (Suspension landing): glossy magenta dome, bright rim, subtle sheen
const hushxGLASS = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.2);\n" +
  "float ang=atan(vP.x,vP.z);\n" +
  "float seam=smoothstep(0.72,0.98,sin(ang*9.0+uSeed*6.0)*0.5+0.5);\n" +
  "float band=0.5+0.5*sin(vP.y*9.0-uT*2.2+sin(ang*5.0+uT*0.8)*2.2);\n" +
  "float band2=0.5+0.5*sin(vP.y*17.0+uT*3.1+ang*3.0);\n" +
  "vec3 c=mix(vec3(0.50,0.36,0.78),vec3(0.80,0.66,1.0),f);\n" +
  "c+=vec3(0.30,0.08,0.25)*band*band2;\n" +
  "c+=vec3(0.9,0.5,1.0)*seam*0.35;\n" +
  "float a=(0.22+0.55*f+0.06*band*band2+0.14*seam)*uA;\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// fine enclosing arc field (Displacement burst): partial striated arc segments on ring uv
const hushxFIELD = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){vec2 p=vUv*2.0-1.0;float ang=atan(p.y,p.x);\n" +
  "float win=smoothstep(0.05,0.45,sin(ang*2.0+uSeed*6.0+uT*0.9));\n" +
  "float striate=0.55+0.45*sin(ang*36.0-uT*2.6+uSeed*9.0);\n" +
  "vec3 c=mix(vec3(0.60,0.16,0.90),vec3(1.0,0.50,1.0),striate);\n" +
  "float a=win*striate*uA*(1.0-uP);\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// radial ground core glow (Displacement burst center)
const hushxGLOW = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){vec2 p=vUv*2.0-1.0;float r=length(p);\n" +
  "float g=1.0-smoothstep(0.0,1.0,r);\n" +
  "vec3 c=mix(vec3(0.55,0.10,0.70),vec3(1.0,0.55,0.95),g*g);\n" +
  "float a=g*g*uA*(1.0-uP);\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// vertical curling energy stream (Displacement burst)
const hushxCURL = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){float x=vUv.x,y=vUv.y;\n" +
  "float wob=0.5+0.28*sin(y*5.0+uT*2.6+uSeed*5.0)+0.12*sin(y*11.0-uT*4.0);\n" +
  "float d=abs(x-wob);float core=1.0-smoothstep(0.0,0.05,d);float band=1.0-smoothstep(0.03,0.22,d);\n" +
  "float ends=smoothstep(0.0,0.15,y)*(1.0-smoothstep(0.75,1.0,y));\n" +
  "vec3 c=vec3(0.75,0.15,0.85)*band+vec3(1.0,0.6,1.0)*core;\n" +
  "float a=(band*0.55+core)*ends*uA;\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
function hushxMat(k, shader, seed, opts) { const m = hushxShader(k, shader, opts).clone(); m.uniforms.uT = hushxU; if (seed !== undefined) m.uniforms.uSeed.value = seed; return m; }
function hushxBasic(c, o, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }); }
function hushxPush(fx) { if (hushxLive.length > 24) { const o = hushxLive.shift(); try { o.done(); } catch (e) {} } hushxLive.push(fx); if (!hushxGT && !hushxPumpOn) { hushxPumpOn = true; hushxPump.last = hushxNow(); requestAnimationFrame(hushxPump); } return fx; }
function hushxPump() { if (hushxGT) { hushxPumpOn = false; return; } const now = hushxNow(), dt = Math.min(0.1, Math.max(0.0005, now - (hushxPump.last || now))); hushxPump.last = now; hushxU.value += dt;
  for (let i = hushxLive.length - 1; i >= 0; i--) { const fx = hushxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} }
    if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} hushxLive.splice(i, 1); } }
  if (hushxLive.length) requestAnimationFrame(hushxPump); else hushxPumpOn = false; }
function hushxUseGameTick() { hushxGT = true; hushxPumpOn = false; }
function hushxTick(dt) { hushxU.value += dt; for (let i = hushxLive.length - 1; i >= 0; i--) { const fx = hushxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} } if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} hushxLive.splice(i, 1); } } }
function hushxFx(ttl, objs, tick, done, geos) { const fx = { age: 0, ttl, objs, tick, done: done || function () { objs.forEach((o) => { try { scene.remove(o); o.traverse((m) => { if (m.material && m.material.dispose) m.material.dispose(); }); } catch (e) {} }); if (geos) geos.forEach((g) => { try { g.dispose(); } catch (e) {} }); } }; objs.forEach((o) => scene.add(o)); hushxPush(fx); return { fx, end: function () { hushxEnd(this); } }; }
function hushxV3(p) { return p && p.isVector3 ? p : new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0); }
// ---- Flow: launch pad ring + chevron + rising motes, burst on propel ----
// ---- Flashbulb: orb arc -> magenta star flash + pink haze ----
// ---- Displacement: tumbling purple dice -> inward pull swirl ----
// ---- Suspension: X-star projectile -> mist dome + ground web ----
// First-person blind overlay: full-screen magenta starburst + white flash for a FLASHED VICTIM's client only.
// The server decides who is flashed; call this on that client (never as a world-space effect).
const hushxBLIND = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){vec2 c=vUv-0.5;float r=length(c)*2.0;float a0=atan(c.y,c.x);\n" +
  "float rays=0.5+0.5*sin(a0*10.0+uSeed*7.0+uT*2.0);\n" +
  "float star=pow(rays,3.0)*(1.0-smoothstep(0.0,1.35,r));\n" +
  "float core=1.0-smoothstep(0.0,0.75,r);\n" +
  "vec3 col=vec3(0.30,0.015,0.27)+vec3(1.0,0.30,0.85)*star*1.1+vec3(1.0,0.85,1.0)*core*core;\n" +
  "float a=(0.95+0.05*core)*uA*(1.0-uP);\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(col,a);}";
function hushxBlindOverlay(seconds) { try {
  const ttl = Math.max(0.3, seconds || 1.6);
  const geo = new THREE.PlaneGeometry(2.4, 2.4);
  const m = new THREE.Mesh(geo, hushxMat("blind", hushxBLIND, Math.random() * 10, { depthTest: false }));
  m.position.set(0, 0, -0.7); m.renderOrder = 999;
  camera.add(m); if (!camera.parent) scene.add(camera);
  const fx = { age: 0, ttl, objs: [], tick: function (dt, age) { m.material.uniforms.uP.value = Math.min(1, age / ttl); m.material.uniforms.uA.value = age < 0.08 ? age / 0.08 : 1; },
    done: function () { try { camera.remove(m); m.material.dispose(); geo.dispose(); } catch (e) {} } };
  hushxPush(fx);
  return { fx, end: function () { hushxEnd(this); } }; } catch (e) { try { window.hushxErr = String(e && e.stack || e).slice(0, 300); xE(e); } catch (e2) {} return null; } }
// ---- round reset / cancel hook ----
// ---- END HUSH FX ----
