// ---- FADE FX ----
// Fade ability visuals (work/fade_fx_runtime.js), reference-grounded in the wiki showcase clips
// (wiki.playvalorant.com/en-us/images/Prowler_Showcase.mp4, Seize_Showcase.mp4,
// Haunt_Showcase.mp4, Nightfall_Showcase.mp4; frame sheets reviewed 2026-11-04).
// Procedural approximation, not extracted game assets. Mechanics (nearsight, tether, reveal,
// deafen/decay) stay in the caller; this module draws only.
//   Prowler: low dark mist creature with red glint eyes darting along the ground.
//   Seize: inky violet knot in flight; pool = small near-black stain with long thin black ground tendrils.
//   Haunt: dark navy orb with a glowing red eye; burst = watcher flash + magenta reveal pulse.
//   Nightfall: tall sweeping wall of darkness carrying glowing cyan nightmare sigils.
// Contract: entries take world positions, return a handle with .end() (movers also .move(...)).
// Game-dt driven: fdxUseGameTick() once, then fdxTick(dt) per frame; otherwise a rAF pump runs
// while effects exist. Cloned per-effect materials disposed on end; shared geometry/programs persist.
// Globals used (read-only): THREE, scene, camera?, document?. fdxReset() ends every live effect.
var fdxU = { value: 0 }, fdxLive = [], fdxPumpOn = false, fdxGT = false, fdxGeo = null, fdxProg = {};
function fdxGeos() { if (fdxGeo) return fdxGeo; fdxGeo = {
  sph: new THREE.SphereGeometry(1, 20, 14),
  ring: new THREE.RingGeometry(0.86, 1, 48),
  cone: new THREE.ConeGeometry(0.5, 1, 6),
  plane: new THREE.PlaneGeometry(1, 1, 1, 4),
  bigplane: new THREE.PlaneGeometry(1, 1, 24, 6) }; return fdxGeo; }
function fdxShader(k, frag, opts) { if (fdxProg[k]) return fdxProg[k]; const m = new THREE.ShaderMaterial(Object.assign({
  uniforms: { uT: fdxU, uP: { value: 0 }, uSeed: { value: 0 }, uA: { value: 1 } },
  vertexShader: "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
  fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide }, opts || {}));
  fdxProg[k] = m; return m; }
// red-black ink: near-black body, dark crimson sheen, churning (Seize/Prowler look)
const fdxINK = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.5);float churn=0.5+0.5*sin(vP.x*8.0+uT*3.1+uSeed)*sin(vP.y*9.0-uT*2.3)*sin(vP.z*7.0+uT*1.7);vec3 c=mix(vec3(0.012,0.004,0.006),vec3(0.15,0.02,0.035),churn*0.5+f*0.4);c+=vec3(0.42,0.05,0.07)*f*f*0.35;float a=(0.6+0.38*f)*(0.78+0.22*churn)*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// ink tendril: black ribbon with crimson inner glow
const fdxINKS = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float d=length(vUv-0.5)*2.0;float an=atan(vUv.y-0.5,vUv.x-0.5);float wob=0.18*sin(an*5.0+uSeed)+0.12*sin(an*9.0-uT*0.7);float body=1.0-smoothstep(0.45,0.85,d+wob);float churn=0.5+0.5*sin(vP.x*8.0+uT*3.1+uSeed)*sin(vP.y*9.0-uT*2.3);vec3 c=mix(vec3(0.008,0.004,0.008),vec3(0.06,0.02,0.04),churn*0.4);float a=body*(0.78+0.2*churn)*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
const fdxINKB = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float x=vUv.x,y=vUv.y;float sway=sin(x*9.0-uT*4.0+uSeed*8.0)*0.15;float across=smoothstep(0.0,0.25,y+sway)*(1.0-smoothstep(0.75+sway,1.0,y+sway));float tail=1.0-x;float flow=0.6+0.4*sin(x*21.0-uT*6.0+uSeed);vec3 c=mix(vec3(0.004,0.006,0.012),vec3(0.08,0.20,0.28),pow(tail,2.2)*0.7);float a=across*(0.5+0.5*tail)*flow*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
const fdxINKT = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float x=vUv.x,y=vUv.y;float sway=sin(x*9.0-uT*4.0+uSeed*8.0)*0.15;float across=smoothstep(0.0,0.25,y+sway)*(1.0-smoothstep(0.75+sway,1.0,y+sway));float tail=1.0-x;float flow=0.6+0.4*sin(x*21.0-uT*6.0+uSeed);vec3 c=mix(vec3(0.02,0.005,0.01),vec3(0.45,0.06,0.09),pow(tail,1.8));float a=across*(0.3+0.7*tail)*flow*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// nightmare smoke: near-black body, violet sheen on fresnel, churning surface
const fdxSMOKE = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.4);float churn=0.5+0.5*sin(vP.x*8.0+uT*3.1+uSeed)*sin(vP.y*9.0-uT*2.3)*sin(vP.z*7.0+uT*1.7);vec3 c=mix(vec3(0.02,0.01,0.05),vec3(0.16,0.07,0.30),churn*0.6+f*0.5);c+=vec3(0.35,0.10,0.45)*f*f*0.6;float a=(0.55+0.4*f)*(0.75+0.25*churn)*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// inky tendril: dark ribbon with violet inner glow
const fdxTENDRIL = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float x=vUv.x,y=vUv.y;float sway=sin(x*9.0-uT*4.0+uSeed*8.0)*0.15;float across=smoothstep(0.0,0.25,y+sway)*(1.0-smoothstep(0.75+sway,1.0,y+sway));float tail=1.0-x;float flow=0.6+0.4*sin(x*21.0-uT*6.0+uSeed);vec3 c=mix(vec3(0.03,0.01,0.07),vec3(0.38,0.14,0.52),pow(tail,1.8));float a=across*(0.25+0.75*tail)*flow*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// nightfall wall: darkness with glowing cyan nightmare sigil patterns scrolling across
const fdxSIGIL = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float x=vUv.x,y=vUv.y;float wx=x+0.14*sin(y*13.0+uSeed)+0.07*sin(y*31.0-uT*0.4);float wy=y+0.14*sin(x*11.0-uSeed*2.0)+0.06*sin(x*27.0+uT*0.3);float curl1=abs(sin(wx*21.0+sin(wy*17.0)*3.0));float curl2=abs(sin(wy*19.0+sin(wx*15.0+uT*0.5)*3.0));float web=curl1*curl2;float sig=smoothstep(0.72,0.95,1.0-web);float knots=smoothstep(0.90,0.995,sin(wx*47.0+wy*43.0+uSeed)*sin(wx*39.0-wy*51.0));float pulse=0.5+0.5*sin(uT*1.8+x*6.0);vec3 base=mix(vec3(0.012,0.006,0.03),vec3(0.07,0.02,0.13),0.5+0.5*sin(y*5.0-uT*1.2+uSeed));vec3 c=base+vec3(0.12,0.75,0.8)*sig*(0.35+0.45*pulse)+vec3(0.3,0.95,1.0)*knots*0.7;float edge=smoothstep(0.0,0.06,x)*(1.0-smoothstep(0.94,1.0,x));float a=(0.2+sig*0.8)*edge*(1.0-abs(y-0.5)*0.15)*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// red eye glint
const fdxEYE = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){float d=length(vUv-0.5)*2.0;float core=1.0-smoothstep(0.0,0.5,d);float halo=1.0-smoothstep(0.2,1.0,d);vec3 c=vec3(1.0,0.10,0.14)*halo*0.8+vec3(1.0,0.55,0.5)*core;float a=(halo*0.75+core)*uA*(1.0-uP);if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
var fdxGlowTex = null, fdxMoteTex = null;
function fdxTexGlow() { if (fdxGlowTex) return fdxGlowTex; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,0.5)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  fdxGlowTex = new THREE.CanvasTexture(c); return fdxGlowTex; }
function fdxTexMote() { if (fdxMoteTex) return fdxMoteTex; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 1, 32, 32, 30); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.5, "rgba(255,255,255,0.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  fdxMoteTex = new THREE.CanvasTexture(c); return fdxMoteTex; }
function fdxMat(k, shader, seed, opts) { const m = fdxShader(k, shader, opts).clone(); m.uniforms.uT = fdxU; if (seed !== undefined) m.uniforms.uSeed.value = seed; return m; }
function fdxBasic(c, o, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }); }
function fdxGlow(c, o, s, add) { const m = new THREE.SpriteMaterial({ map: fdxTexGlow(), color: c, transparent: true, opacity: o, depthWrite: false, blending: add === false ? THREE.NormalBlending : THREE.AdditiveBlending }); const sp = new THREE.Sprite(m); sp.scale.setScalar(s || 1); return sp; }
function fdxFree(objs) { objs.forEach((o) => { try { scene.remove(o); o.traverse((q) => { if (q.material && q.material.dispose) q.material.dispose(); if (q.geometry && q.geometry.userData && q.geometry.userData.own) q.geometry.dispose(); }); } catch (e) {} }); }
function fdxPush(fx) { if (fdxLive.length > 24) { const o = fdxLive.shift(); try { o.done(); } catch (e) {} } fdxLive.push(fx); if (!fdxGT && !fdxPumpOn) { fdxPumpOn = true; fdxPump.last = null; requestAnimationFrame(fdxPump); } return fx; }
function fdxStep(dt) { fdxU.value += dt; for (let i = fdxLive.length - 1; i >= 0; i--) { const fx = fdxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} }
  if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} fdxLive.splice(i, 1); } } }
function fdxPump() { if (fdxGT) { fdxPumpOn = false; return; } const now = (function () { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } })();
  const dt = Math.min(0.1, Math.max(0.0005, now - (fdxPump.last || now))); fdxPump.last = now; fdxStep(dt);
  if (fdxLive.length) requestAnimationFrame(fdxPump); else fdxPumpOn = false; }
function fdxUseGameTick() { fdxGT = true; fdxPumpOn = false; }
function fdxTick(dt) { fdxStep(dt); }
function fdxFx(ttl, objs, tick, done) { const fx = { age: 0, ttl, objs, tick: tick || function () {}, done: done || function () { fdxFree(objs); } }; objs.forEach((o) => scene.add(o)); fdxPush(fx); return { fx, end: function () { fdxEnd(this); } }; }
function fdxErr(e) { try { xE(e); } catch (e2) {} return null; }
// ---- entries ----
// Prowler (observer in-game frame, wiki Prowler Image): elongated low nightmare creature of layered
// dark navy ink ribbons with violet sheen, magenta head glow, long thin black tail with a red band.
// move(x, y, z, yaw) steers.
// Seize knot in flight: inky violet orb, churning, red vein pulses. move() follows the arc.
// Seize pool (observer frames 4.2-5.5s): small near-black ink stain where the knot lands +
// a few long thin black tendrils snaking outward along the ground with faint blue edge accents.
// seconds = tether duration.
// Haunt orb in flight: dark navy orb with a visible red eye. move() follows the arc.
// Haunt burst: the watcher appears - dark entity flash, big red eye, magenta reveal pulse ring.
// Nightfall: the sweeping wall of darkness. p = start center, yaw = travel direction, dist/w/seconds
// follow the game's wave. Self-cleans at the end. Returns handle (no move needed - it advances itself).
// ---- END FADE FX ----
