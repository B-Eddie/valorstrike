// ---- NEON FX ----
// Neon ability visuals, reference-grounded in the wiki showcase clips viewed 2026-11-04
// (wiki.playvalorant.com/en-us/images/Fast_Lane_Showcase.mp4, Relay_Bolt_Showcase.mp4,
// High_Gear_Showcase.mp4, Overdrive_Showcase.mp4; ability pages /Fast_Lane, /Relay_Bolt,
// /High_Gear, /Overdrive). Procedural approximation, not extracted game assets.
//   Fast Lane: two parallel tall walls of blue flame with a yellow-gold base, running forward.
//   Relay Bolt: cyan electric bolt, yellow-green concussive dome burst with jagged blue arcs.
//   High Gear: blue lightning crackle around Neon + fading cyan trail streaks on the ground.
//   Overdrive: activation electric burst; per-shot jagged finger-lightning beam (white core, blue arcs).
// Pure client fx: damage, timing and sound stay in the caller. Self-cleaning via the shared tick.
// Globals used (read-only): THREE, scene, camera, player, xE.
//
// Contract (integrator owns wiring):
//   Entries take world positions (THREE.Vector3 or {x,y,z}) and return a handle {fx, end()} or null on error.
//   h.end() stops the effect early; per-effect materials and geometries are disposed recursively.
//   neoxEnd(h) same. neoxReset() ends everything (round reset).
//   neoxUseGameTick() then neoxTick(dt) drives all effects with the game dt; otherwise a rAF pump runs
//   while effects exist (client dt caps apply there, not wall time).
var neoxU = { value: 0 }, neoxLive = [], neoxPumpOn = false, neoxGT = null, neoxGeo = null, neoxProg = {};
function neoxNow() { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } }
function neoxGeos() { if (neoxGeo) return neoxGeo; neoxGeo = {
  sph: new THREE.SphereGeometry(1, 24, 16),
  ring: new THREE.RingGeometry(0.9, 1, 48),
  plane: new THREE.PlaneGeometry(1, 1),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12, 1, true) }; return neoxGeo; }
function neoxShader(k, frag, opts) { if (neoxProg[k]) return neoxProg[k]; const m = new THREE.ShaderMaterial(Object.assign({
  uniforms: { uT: neoxU, uP: { value: 0 }, uSeed: { value: 0 }, uA: { value: 1 } },
  vertexShader: "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
  fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide }, opts || {}));
  m.userData.neox = k; neoxProg[k] = m; return m; }
// Fast Lane flame sheet: yellow-gold base rising into cyan body with a ragged flickering top edge
const neoxFLAME = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n" +
  "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n" +
  "float fbm(vec2 p){float s=0.0,a=0.5;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=0.5;}return s;}\n" +
  "void main(){float x=vUv.x,y=vUv.y;\n" +
  "float top=0.93+0.06*fbm(vec2(x*7.0+uSeed*3.0,uT*0.7));\n" +
  "float body=1.0-smoothstep(top-0.05,top+0.02,y);\n" +
  "float vein=fbm(vec2(x*9.0+uSeed*5.0,y*3.5-uT*1.9));\n" +
  "float veinM=smoothstep(0.46,0.60,vein);\n" +
  "float lick=fbm(vec2(x*12.0+uSeed,y*2.0-uT*2.6));\n" +
  "float lickM=smoothstep(0.45,0.62,lick);\n" +
  "float base=1.0-smoothstep(0.0,0.26+0.16*lick,y);\n" +
  "vec3 c=mix(vec3(0.02,0.46,0.93),vec3(0.38,0.88,1.0),veinM*0.55);c=mix(c,vec3(0.05,0.20,0.78),smoothstep(0.78,1.0,y));\n" +
  "c=mix(c,mix(vec3(1.0,0.68,0.06),vec3(0.72,1.0,0.20),lickM),base*(0.72+0.28*lickM));\n" +
  "c+=vec3(0.5,0.9,1.0)*pow(1.0-y,2.0)*0.18;\n" +
  "float wisp=smoothstep(top-0.30,top,y)*fbm(vec2(x*16.0,y*6.0-uT*3.0));\n" +
  "c+=vec3(0.4,0.8,1.0)*wisp*0.5;\n" +
  "float a=min(1.0,body*1.6)*uA*(1.0-uP);\n" /* vision blocker (wiki): near-opaque body, only the ragged top edge fades */ +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// jagged electric arc, cyan core (Relay burst, gear crackle, beam)
const neoxARC = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){float x=vUv.x,y=vUv.y;\n" +
  "float wob=0.5+0.17*sin(y*19.0+uSeed*9.0)+0.10*sin(y*43.0-uT*15.0);\n" +
  "float d=abs(x-wob);float core=1.0-smoothstep(0.0,0.04,d);float body=1.0-smoothstep(0.02,0.15,d);\n" +
  "float ends=smoothstep(0.0,0.08,y)*(1.0-smoothstep(0.88,1.0,y));\n" +
  "vec3 c=vec3(0.15,0.65,1.0)*body+vec3(0.92,1.0,1.0)*core;\n" +
  "float a=(body*0.7+core)*ends*uA*(1.0-uP);\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// concuss dome: yellow-green flash with soft edge
const neoxDOME = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.3);\n" +
  "vec3 c=mix(vec3(0.30,0.75,1.0),vec3(0.15,0.55,1.0),f);\n" +
  "float a=(0.55-0.35*f)*uA*(1.0-uP);\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
function neoxMat(k, shader, seed, opts) { const m = neoxShader(k, shader, opts).clone(); m.uniforms.uT = neoxU; if (seed !== undefined) m.uniforms.uSeed.value = seed; return m; }
function neoxBasic(c, o, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }); }
function neoxPush(fx) { if (neoxLive.length > 24) { const o = neoxLive.shift(); try { o.done(); } catch (e) {} } neoxLive.push(fx); if (!neoxGT && !neoxPumpOn) { neoxPumpOn = true; neoxPump.last = neoxNow(); requestAnimationFrame(neoxPump); } return fx; }
function neoxPump() { if (neoxGT) { neoxPumpOn = false; return; } const now = neoxNow(), dt = Math.min(0.1, Math.max(0.0005, now - (neoxPump.last || now))); neoxPump.last = now; neoxU.value += dt;
  for (let i = neoxLive.length - 1; i >= 0; i--) { const fx = neoxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} }
    if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} neoxLive.splice(i, 1); } }
  if (neoxLive.length) requestAnimationFrame(neoxPump); else neoxPumpOn = false; }
function neoxUseGameTick() { neoxGT = true; neoxPumpOn = false; }
function neoxTick(dt) { neoxU.value += dt; for (let i = neoxLive.length - 1; i >= 0; i--) { const fx = neoxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} } if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} neoxLive.splice(i, 1); } } }
function neoxEnd(h) { if (!h || !h.fx) return; const i = neoxLive.indexOf(h.fx); if (i >= 0) neoxLive.splice(i, 1); try { h.fx.done(); } catch (e) {} }
function neoxFx(ttl, objs, tick, done, geos) { const fx = { age: 0, ttl, objs, tick, done: done || function () { objs.forEach((o) => { try { scene.remove(o); o.traverse((m) => { if (m.material && m.material.dispose) m.material.dispose(); }); } catch (e) {} }); if (geos) geos.forEach((g) => { try { g.dispose(); } catch (e) {} }); } }; objs.forEach((o) => scene.add(o)); neoxPush(fx); return { fx, end: function () { neoxEnd(this); } }; }
function neoxV3(p) { return p && p.isVector3 ? p : new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0); }
function neoxNearPlayer(p, d) { try { return player && Math.hypot(player.x - p.x, player.z - p.z) < d; } catch (e) { return false; } }
// ---- Fast Lane: twin blue flame walls. o = cast point, yaw = cast yaw (rad), seconds = wall life ----
// Fast Lane footprint (wiki: the missile flies forward and stops on terrain, which sets the wall length; two walls 3.5 m apart, 45 m ahead + 1.5 m behind).
// The base of every metre of wall rides on the floor surface under it (stepping up / down with the terrain), measured from the floor under the caster, so a cast
// while airborne puts the walls on the ground rather than in the air. Offline-only terrain lookups (groundAt / blocked) are skipped when absent.
function neoxFLPlan(o, dir) { const out = { len: 45, back: 1.5, ref: (o && Number.isFinite(o.y)) ? o.y : 0, ys: [[], []], n: 0 };
  try { if (typeof groundAt !== "function" || typeof blocked !== "function") return out;
    const gy = (x, z, y) => groundAt(x, z, 0.15, y + 0.5);
    out.ref = groundAt(o.x, o.z, 0.15, o.y || 0); if (!Number.isFinite(out.ref)) out.ref = o.y || 0; /* floor under the caster, also when jumping */
    let cur = out.ref; for (let s = 0.5; s <= 45; s += 0.5) { const x = o.x + dir.x * s, z = o.z + dir.z * s; cur = Math.max(cur - 1.5, gy(x, z, cur)); if (blocked(x, z, 0.2, cur + 0.5)) { out.len = Math.max(0, s - 0.5); break; } }
    const total = out.len + out.back, N = Math.max(1, Math.ceil(total / 1.0)); out.n = N; const sx = -dir.z, sz = dir.x;
    [-1, 1].forEach((sg, k) => { let c = out.ref; for (let i = 0; i <= N; i++) { const s = -out.back + total * i / N, x = o.x + dir.x * s + sx * sg * 1.75, z = o.z + dir.z * s + sz * sg * 1.75; c = gy(x, z, c); out.ys[k].push(c); } });
  } catch (e) { out.n = 0; } return out; }
// ---- Relay Bolt: bolt flight (one bounce) + a concussive zone on the floor under each impact ----
// Reference frames (Relay Bolt throw / bounce / blast, 4 frames/s): a cyan bolt with a yellow-cyan streak; a dark scorch where it
// hits a wall; on the floor under EACH impact a thin white/yellow dashed ring marks the 5 m zone through the windup, then a bright
// yellow lightning burst at the centre, leaving a dark cracked scorch decal.
// opts: tr [[x,y,z,t],...] the shared flight (SovaBolt.relay, server rows), hits [{p:[impact], g:[floor centre], t}], wind (s, 1.0),
// radius, age0 (s already elapsed: an online row seen late). Legacy (no hits): one burst at p after flyT, no windup.
const neoxDASH = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){float an=atan(vP.y,vP.x);float d=step(0.42,fract(an*9.549+uT*0.35));\n" +
  "vec3 c=mix(vec3(1.0,0.93,0.45),vec3(1.0),0.55);float a=d*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
const neoxYARC = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){float x=vUv.x,y=vUv.y;\n" +
  "float wob=0.5+0.22*sin(y*13.0+uSeed*9.0)+0.12*sign(sin(y*31.0+uSeed*4.0-uT*21.0));\n" +
  "float d=abs(x-wob);float core=1.0-smoothstep(0.0,0.05,d);float body=1.0-smoothstep(0.03,0.2,d);\n" +
  "float ends=smoothstep(0.0,0.1,y)*(1.0-smoothstep(0.85,1.0,y));\n" +
  "vec3 c=vec3(1.0,0.86,0.12)*body+vec3(1.0,1.0,0.85)*core;\n" +
  "float a=(body*0.8+core)*ends*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
const neoxSCORCH = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "float h1(float n){return fract(sin(n*91.7+uSeed)*43758.5);}\n" +
  "void main(){vec2 q=vUv-0.5;float r=length(q)*2.0,an=atan(q.y,q.x);\n" +
  "float blot=1.0-smoothstep(0.25+0.12*sin(an*5.0+uSeed),0.62+0.1*sin(an*3.0+uSeed*2.0),r);\n" +
  "float k=an*1.432+3.0;float i=floor(k);float ca=(i+0.5+0.6*(h1(i)-0.5))/1.432-3.0/1.432;\n" +
  "float w=abs(sin((an-ca)*0.5))*r*6.0;float crack=(1.0-smoothstep(0.0,0.12+0.06*h1(i+7.0),w+0.08*sin(r*23.0+i)))*(1.0-smoothstep(0.5+0.4*h1(i+3.0),1.0,r));\n" +
  "float a=max(blot*0.62,crack*0.85)*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(vec3(0.03,0.03,0.035),a);}";
// ---- High Gear: persistent crackle + ground trail. getPos() -> position each tick. ----
// ---- Overdrive ----
// per-shot finger lightning: jagged beam from o along d for len metres
// ---- round reset / cancel hook ----
function neoxReset() { while (neoxLive.length) neoxEnd({ fx: neoxLive[0] }); }
// ---- END NEON FX ----
