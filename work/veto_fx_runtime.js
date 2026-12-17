// ---- VETO FX ----
// Veto ability visuals (work/veto_fx_runtime.js), reference-grounded in the wiki showcase clips
// (wiki.playvalorant.com/en-us/images/Crosscut_Showcase.mp4, Chokehold_Showcase.mp4,
// Interceptor_Showcase.mp4, Evolution_Showcase.mp4; frame sheets reviewed 2026-11-04).
// Procedural approximation, not extracted game assets. Main entries keep game mechanics.
// All positions are world-space. Every entry returns a handle accepted by vtxEnd (or use h.end()).
// vtxUseGameTick() then vtxTick(dt) hands timing to the game loop (game-dt driven, never wall clock).
// Shared geometry/programs persist; cloned per-effect materials are disposed recursively.
var vtxU = { value: 0 }, vtxLive = [], vtxPumpOn = false, vtxGT = null, vtxGeo = null, vtxProg = {};
function vtxNow() { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } }
function vtxGeos() { if (vtxGeo) return vtxGeo; vtxGeo = {
  sph: new THREE.SphereGeometry(1, 24, 16),
  ring: new THREE.RingGeometry(0.82, 1, 48),
  cone: new THREE.ConeGeometry(0.5, 1, 9, 4),
  plane: new THREE.PlaneGeometry(1, 1, 1, 4),
  box: new THREE.BoxGeometry(1, 1, 1) }; for (const k in vtxGeo) vtxGeo[k].userData.shared = true; return vtxGeo; }
function vtxShader(k, frag, opts) { if (vtxProg[k]) return vtxProg[k]; const m = new THREE.ShaderMaterial(Object.assign({
  uniforms: { uT: vtxU, uP: { value: 0 }, uSeed: { value: 0 }, uA: { value: 1 } },
  vertexShader: "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;vP=p;vec4 mv=modelViewMatrix*vec4(p,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
  fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide }, opts || {}));
  m.userData.vtx = k; vtxProg[k] = m; return m; }
function vtxMat(k, shader, seed, opts) { const m = vtxShader(k, shader, opts).clone(); m.uniforms.uT = vtxU; if (seed !== undefined) m.uniforms.uSeed.value = seed; return m; }
function vtxBasic(c, o, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }); }
function vtxPush(fx) { if (vtxLive.length > 24) { const o = vtxLive.shift(); try { o.done(); } catch (e) {} } vtxLive.push(fx); if (!vtxGT && !vtxPumpOn) { vtxPumpOn = true; vtxPump.last = vtxNow(); requestAnimationFrame(vtxPump); } return fx; }
function vtxStep(dt) { vtxU.value += dt; for (let i = vtxLive.length - 1; i >= 0; i--) { const fx = vtxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} } if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} vtxLive.splice(i, 1); } } }
function vtxPump() { if (vtxGT) { vtxPumpOn = false; return; } const now = vtxNow(), dt = Math.min(0.1, Math.max(0.0005, now - (vtxPump.last || now))); vtxPump.last = now; vtxStep(dt); if (vtxLive.length) requestAnimationFrame(vtxPump); else vtxPumpOn = false; }
function vtxUseGameTick() { vtxGT = true; vtxPumpOn = false; }
function vtxTick(dt) { vtxStep(dt); }
function vtxDispose(o) { o.traverse((m) => { if (m.material && m.material.dispose) m.material.dispose(); if (m.userData && m.userData.vtxOwnGeo && m.geometry && m.geometry.dispose) m.geometry.dispose(); }); }
function vtxFx(ttl, objs, tick, done) { const fx = { age: 0, ttl, objs, tick, done: done || function () { objs.forEach((o) => { try { scene.remove(o); vtxDispose(o); } catch (e) {} }); } }; objs.forEach((o) => scene.add(o)); vtxPush(fx); return { fx, end: function () { vtxEnd(this); } }; }
function vtxNearPlayer(p, d) { try { return player && Math.hypot(player.x - p.x, player.z - p.z) < d; } catch (e) { return false; } }
// crosscut vortex: swirling cyan-blue liquid spiral (wiki clip)
const vtxVORTEX = "uniform float uT;uniform float uP;uniform float uSeed;varying vec2 vUv;void main(){vec2 q=(vUv-0.5)*2.0;float r=length(q);if(r>1.0)discard;float a=atan(q.y,q.x);float sw=sin(a*3.0-r*9.0+uT*4.0);vec3 c=mix(vec3(0.02,0.15,0.45),vec3(0.30,0.80,1.0),0.5+0.5*sw);c+=vec3(0.6,0.95,1.0)*smoothstep(0.9,1.0,sw)*0.7;c=mix(c,vec3(0.75,0.97,1.0),(1.0-smoothstep(0.0,0.25,r)));float a2=(0.35+0.6*(0.5+0.5*sw))*(1.0-smoothstep(0.9,1.0,r))*(1.0-uP);gl_FragColor=vec4(c,a2);}";
// chokehold tendril: near-black viscous strand, violet-blue sheen, viscous drip falloff
const vtxGOO = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.4);float w=sin(vUv.y*8.0+uT*2.6+uSeed*7.0)*sin(vUv.x*6.0-uT*1.9);vec3 c=mix(vec3(0.03,0.03,0.09),vec3(0.25,0.20,0.65),f)*(0.85+0.3*w);c+=vec3(0.20,0.60,1.0)*f*f*0.4;float width=0.30*(1.0-vUv.y*0.55);float edge=1.0-smoothstep(width*0.4,width,abs(vUv.x-0.5));float a=edge*smoothstep(0.0,0.15,vUv.y)*(1.0-smoothstep(0.6,1.0,vUv.y))*(0.6+0.4*w)*(1.0-uP);if(a<0.003)discard;gl_FragColor=vec4(c,a);}";
// interceptor lens: teal-green glowing core
const vtxLENS = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.4);float p=0.7+0.3*sin(uT*4.0+uSeed);vec3 c=mix(vec3(0.55,1.0,0.75),vec3(0.05,0.55,0.35),f)*p;float a=(0.95-0.5*f)*(1.0-uP);gl_FragColor=vec4(c,a);}";
// evolution shard: dark red crystal with glowing crimson veins
const vtxVEIN = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.2);float vein=smoothstep(0.75,0.95,abs(sin(vUv.y*14.0+vUv.x*9.0+uSeed*5.0)));float pulse=0.6+0.4*sin(uT*5.0+uSeed*3.0);vec3 c=mix(vec3(0.10,0.02,0.03),vec3(1.0,0.15,0.08),vein*pulse);c+=vec3(1.0,0.3,0.15)*f*0.35;float a=(0.9-0.3*f)*(1.0-uP);gl_FragColor=vec4(c,a);}";
// ---- screen veils (DOM, CSS injected once) ----
function vtxCss() { if (document.getElementById("vtxCss")) return; const s = document.createElement("style"); s.id = "vtxCss"; s.textContent =
  ".vtxV{position:fixed;inset:0;pointer-events:none;z-index:6;background-repeat:no-repeat;opacity:0;transition:opacity .15s}" +
  "@keyframes vtxPulse{0%,100%{opacity:.75}50%{opacity:1}}" +
  ".vtxVTp{background:radial-gradient(80% 80% at 50% 50%,rgba(40,140,255,.55) 0%,rgba(10,60,180,.75) 55%,rgba(4,20,70,.92) 100%)}" +
  ".vtxVEvo{background:radial-gradient(130% 130% at 50% 50%,rgba(255,255,255,0) 50%,rgba(255,250,240,.12) 78%,rgba(255,255,255,.24) 100%),repeating-conic-gradient(from 20deg at 50% 50%,rgba(255,255,255,0) 0deg 14deg,rgba(255,244,224,.10) 15deg 16deg,rgba(255,255,255,0) 17deg 33deg);animation:vtxPulse 0.9s ease-in-out infinite}";
  (document.head || document.documentElement).appendChild(s); }
function vtxVeil(kind, seconds) { try { vtxCss(); const d = document.createElement("div"); d.className = "vtxV vtxV" + kind; document.body.appendChild(d); d.style.opacity = "1";
  const life = seconds || (kind === "Evo" ? 12 : 0.7);
  return vtxFx(life, [], (dt, age) => { d.style.opacity = String(Math.min(1, Math.max(0, (life - age) / 0.3))); }, () => d.remove()); } catch (e) { return null; } }
// ---- entries ----
// Crosscut vortex marker: swirling blue liquid disc + orbiting wisps; handle lives until end()
// Crosscut teleport: blue liquid-energy swirl column at both ends + cyan veil for the caster
// Chokehold: stealthed viscous fragment, faint dark shimmer + tiny blue glint; handle lives until end()/trigger
// Chokehold trigger: dark viscous tendrils lash up over a glossy goo pool
// Interceptor: angular device with a teal-green lens; scan ring pulses over its radius while active
// Interceptor zap: bright green beam from the device to the destroyed utility + spark burst
// Evolution: red vein-crack screen edge veil for the duration + crimson crystal shard burst at cast
// ---- END VETO FX ----
