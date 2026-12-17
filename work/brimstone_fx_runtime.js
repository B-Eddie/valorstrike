// ---- BRIMSTONE FX ----
// Brimstone ability visuals (work/brimstone_fx_runtime.js), reference-grounded in the wiki showcase clips
// viewed 2026-11-04 (wiki.playvalorant.com/en-us/Stim_Beacon, /Incendiary, /Sky_Smoke, /Orbital_Strike;
// images/Stim_Beacon_Showcase.mp4, Incendiary_Showcase.mp4, Sky_Smoke_Showcase.mp4, Orbital_Strike_Showcase.mp4
// frame sheets). Procedural approximation, no extracted game assets.
// Reference look: orange military holograms, warm sandy smoke, yellow-white orbital beam.
//   Stim Beacon: small dark device with an orange top; orange hologram ring with rotating chevrons,
//     a floating chevron emblem and rising arrow markers at the edge; one teal pulse on landing.
//   Incendiary: pool of flickering orange flames (pink-magenta accents at the base) over a dark red
//     ember glow, embers rising.
//   Sky Smoke: warm orange-tan smoke sphere, soft billowing dome blooming from above.
//   Orbital Strike: 2 s targeting ring + laser dot, then a huge yellow-white core beam in an orange
//     fire column with a scorch glow, shock ring and flying sparks; orange screen edge inside.
// Mechanics (buffs, damage, timing, sound) stay in the caller; this file is pure client fx.
// Globals used (read-only): THREE, scene, player, camera, xE, and (only in brxSkySmokeAt) a18Smoke.
// All animation runs on game dt: call brxUseGameTick() once, then brxTick(dt) from the game loop
// (the same place omxTick is called in jFxTick). Without it a rAF pump runs while effects exist.
// Returns handles accepted by brxEnd; brxReset() ends everything (round reset / disconnect).
//
// Integration wiring (integrator owns index.html):
//   1. Stim Beacon (a18Key case "Brimstone" k "c"): replace the stimz a18Ring with
//      brxStimBeacon(p, A18C.stim.r, A18C.stim.life) (keep the fx row for mechanics, m: null).
//   2. Incendiary (k "q"): keep the J.zones damage record from a18Zone but hide its flat disc
//      (m.visible = false) and add brxIncendiary(p, A18C.incend.r, A18C.incend.life).
//   3. Sky Smoke (k "e"): replace `a18Smoke(p, C.skysmoke.life, C.skysmoke.r, 0x8a929a, 0xd0c8b8)` with
//      brxSkySmokeAt(p, C.skysmoke.life, C.skysmoke.r). Three charges each cast one sphere.
//   4. Orbital Strike (k "x"): replace the orbital a18Ring with
//      brxOrbitalStrike(p, A18C.orbital.r, { delay: A18C.orbital.delay, life: A18C.orbital.life }) (keep the fx row, m: null).
//   5. Online (a18NetSync): kinds stim/fire/orbital arrive as fx rows {id,o,p,r,tl}; swap their A18VIS
//      primitives for brxStimBeacon / brxIncendiary / brxOrbitalStrike and end handles when rows stop.
//      Fire rows also serve Viper's Snake Bite (sub "snake" -> kind "snake", already separate) and the
//      generic fire cloud, so gate the swap on the row owner's agent (resolve e.o via the roster).
//      Sky Smoke arrives as a plain kind "smoke" row (no ag): resolve the owner's agent from e.o first.
var brxU = { value: 0 }, brxLive = [], brxPumpOn = false, brxGT = null, brxGeo = null, brxProg = {}, brxTex = {};
function brxNow() { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } }
function brxGeos() { if (brxGeo) return brxGeo; brxGeo = {
  sph: new THREE.SphereGeometry(1, 28, 20),
  ring: new THREE.RingGeometry(0.72, 1, 56),
  circle: new THREE.CircleGeometry(1, 48),
  plane: new THREE.PlaneGeometry(1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 28, 1, true),
  cylS: new THREE.CylinderGeometry(1, 1, 1, 12, 1, false),
  torus: new THREE.TorusGeometry(1, 0.045, 8, 48),
  box: new THREE.BoxGeometry(1, 1, 1) }; return brxGeo; }
function brxChevTex() { if (asxTexSafe("chev")) return brxTex.chev; // orange double-chevron "V" emblem
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.clearRect(0, 0, 128, 128);
  g.strokeStyle = "rgba(255,190,90,0.98)"; g.lineWidth = 9; g.lineJoin = "miter"; g.lineCap = "square";
  for (const [y, w] of [[38, 1], [72, 0.72]]) { g.beginPath(); g.moveTo(64 - 44 * w, y - 14 * w); g.lineTo(64, y + 20 * w); g.lineTo(64 + 44 * w, y - 14 * w); g.stroke(); }
  brxTex.chev = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) brxTex.chev.colorSpace = THREE.SRGBColorSpace; return brxTex.chev; }
function asxTexSafe(k) { return !!brxTex[k]; }
function brxGlowTex() { if (brxTex.glow) return brxTex.glow; // dark red ember glow with hot spots
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.clearRect(0, 0, 256, 256);
  const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128); gr.addColorStop(0, "rgba(120,20,8,0.95)"); gr.addColorStop(0.7, "rgba(70,10,6,0.85)"); gr.addColorStop(1, "rgba(40,6,4,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 128, 0, 6.2832); g.fill();
  for (let i = 0; i < 34; i++) { const x = 24 + Math.random() * 208, y = 24 + Math.random() * 208, r = 3 + Math.random() * 9, h = g.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, "rgba(255,120,40,0.85)"); h.addColorStop(1, "rgba(255,60,10,0)"); g.fillStyle = h; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }
  brxTex.glow = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) brxTex.glow.colorSpace = THREE.SRGBColorSpace; return brxTex.glow; }
function brxPuffTex() { if (brxTex.puff) return brxTex.puff; // soft round ember
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  brxTex.puff = new THREE.CanvasTexture(c); return brxTex.puff; }
function brxShader(k, frag) { if (brxProg[k]) return brxProg[k]; const m = new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uP: { value: 0 }, uSeed: { value: 0 }, uA: { value: 1 } },
  vertexShader: "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;vP=p;vec4 mv=modelViewMatrix*vec4(p,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
  fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  m.userData.brx = k; brxProg[k] = m; return m; }
// Stim ring (polar): orange hologram - rotating dashed chevrons, scanline flicker, hard edge lines
const brxHOLO = "uniform float uT;uniform float uP;uniform float uSeed;varying vec2 vUv;\nvoid main(){vec2 q=vUv*2.0-1.0;float r=length(q);if(r>1.0)discard;float a=atan(q.y,q.x);float seg=step(0.35,fract(a/6.2832*14.0+uT*0.35+uSeed));float band=smoothstep(.78,.82,r)*(1.0-smoothstep(.95,1.0,r));float inner=smoothstep(.30,.34,r)*(1.0-smoothstep(.62,.66,r))*step(0.5,fract(a/6.2832*8.0-uT*0.5));float scan=.78+.22*sin(vUv.y*260.0+uT*24.0);vec3 c=vec3(1.0,.62,.22);float al=(band*(.30+.45*seg)+inner*.4)*scan*(1.0-uP);vec2 hp=q*5.5;vec2 hh=vec2(1.0,1.7320508);vec2 ha=mod(hp,hh)-hh*.5;vec2 hb=mod(hp+hh*.5,hh)-hh*.5;vec2 hg=abs(dot(ha,ha)<dot(hb,hb)?ha:hb);float hd=max(dot(hg,vec2(.5,.8660254)),hg.x);float hexl=smoothstep(.40,.47,hd);float fill=(1.0-smoothstep(.0,1.0,r))*.45+.12;float pul=.75+.25*sin(uT*2.2-r*7.0);float hexA=(hexl*.6+fill)*pul*(1.0-smoothstep(.9,1.0,r))*(1.0-uP);gl_FragColor=vec4(mix(c,vec3(1.0,.85,.5),hexl*.5),min(1.0,al*.6+hexA));}";
// Incendiary flame sheet (uv.y up): orange body, yellow core, faint magenta tinge low, ragged tip
const brxFLAME = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec2 vUv;\nvoid main(){float y=vUv.y;float x=vUv.x;float n=sin(x*17.0+uT*9.0+uSeed)*sin(y*7.0-uT*12.0+uSeed*2.0)*.5+.5;float n2=sin(x*29.0-uT*6.0)*sin(y*15.0-uT*9.0)*.5+.5;vec3 c=mix(vec3(1.0,.42,.08),vec3(1.0,.78,.25),n);c=mix(c,vec3(1.0,.93,.6),pow(1.0-y,2.0)*(.4+.6*n2));c=mix(c,vec3(.95,.30,.62),(1.0-smoothstep(0.0,.30,y))*.30);float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.0);float side=smoothstep(0.0,.18,x)*(1.0-smoothstep(.82,1.0,x));float a=side*smoothstep(0.0,.05,y)*(1.0-smoothstep(.45,.95,y+.20*n2-.10))*(.6+.4*n)*(.8+.3*f)*(1.0-uP);gl_FragColor=vec4(c,a);}";
// Sky Smoke sphere: warm sandy-orange billows, soft light rim
const brxSMOKE = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;\nfloat bh(vec3 p){p=fract(p*.3183099+vec3(.11,.23,.37));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat bn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}\nvoid main(){float facing=abs(dot(normalize(vN),normalize(vV)));float rim=pow(1.0-facing,1.8);vec3 q=vP*2.6+vec3(uT*.06,-uT*.045,uT*.05)+uSeed;float n=bn(q)*.55+bn(q*2.6)*.45;float wrap=atan(vP.z,vP.x);float band=smoothstep(.46,.54,sin(wrap*12.0+vP.y*5.5-uT*1.5+n*.6)*.5+.5);vec3 c=mix(vec3(.50,.36,.23),vec3(.66,.50,.36),smoothstep(.2,.85,n));c*=.85+band*.45;c+=vec3(.9,.78,.6)*smoothstep(.78,.95,n)*.15;c=mix(c,vec3(.86,.76,.62),rim*.42);gl_FragColor=vec4(c,(0.98)*(1.0-uP));}";
// Orbital beam (uv.y up): bright orange column, hot streaks, fade at both ends
const brxBEAM = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec2 vUv;\nvoid main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),.9);float n=sin(vUv.x*23.0+uSeed)*sin(vUv.y*30.0-uT*16.0)*.5+.5;float n2=sin(vUv.x*47.0-uSeed*2.0)*sin(vUv.y*65.0-uT*27.0+n*4.0)*.5+.5;vec3 c=mix(vec3(1.0,.55,.12),vec3(1.0,.82,.45),n);c=mix(c,vec3(1.0,.96,.85),f*.85);c=mix(c,vec3(1.05,1.0,.95),pow(n2,2.0)*.8);float a=(.30+.65*f)*(.45+.75*n2)*smoothstep(0.0,.05,vUv.y)*(1.0-smoothstep(.92,1.0,vUv.y))*(1.0-uP);gl_FragColor=vec4(c,a);}";
function brxMat(k, shader, seed) { const m = brxShader(k, shader).clone(); delete m.userData.brx; m.uniforms.uT = brxU; if (seed !== undefined) m.uniforms.uSeed.value = seed; return m; } // clone is disposable; cached program keeps userData.brx
function brxBasic(c, o, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); }
function brxPush(fx) { if (brxLive.length > 24) { const o = brxLive.shift(); try { o.done(); } catch (e) {} } brxLive.push(fx); if (!brxGT && !brxPumpOn) { brxPumpOn = true; brxPump.last = brxNow(); requestAnimationFrame(brxPump); } return fx; }
function brxPump() { if (brxGT) { brxPumpOn = false; return; } const now = brxNow(), dt = Math.min(0.1, Math.max(0.0005, now - (brxPump.last || now))); brxPump.last = now; brxU.value += dt;
  for (let i = brxLive.length - 1; i >= 0; i--) { const fx = brxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} }
    if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} brxLive.splice(i, 1); } }
  if (brxLive.length) requestAnimationFrame(brxPump); else brxPumpOn = false; }
function brxUseGameTick() { brxGT = true; brxPumpOn = false; } // integrator then calls brxTick(dt) per frame
function brxTick(dt) { brxU.value += dt; for (let i = brxLive.length - 1; i >= 0; i--) { const fx = brxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} } if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} brxLive.splice(i, 1); } } }
function brxFx(ttl, objs, tick, done) { const fx = { age: 0, ttl, objs, tick, done: done || function () { objs.forEach((o) => { try { scene.remove(o); o.traverse((m) => { if (m.material && m.material.dispose && !m.material.userData.brx) m.material.dispose(); if (m.userData.og && m.geometry && m.geometry.dispose) m.geometry.dispose(); }); } catch (e) {} }); } }; objs.forEach((o) => { o.traverse ? o.traverse((m) => { m.raycast = () => {}; }) : 0; scene.add(o); }); brxPush(fx); return { fx, end: function () { brxEnd(this); } }; }
function brxSprite(tex, col, op, scale) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); s.scale.setScalar(scale); return s; }
function brxNearPlayer(p, d) { try { return player && Math.hypot(player.x - p.x, player.z - p.z) < d; } catch (e) { return false; } }
// ---- Stim Beacon: device + orange hologram ring + floating chevron + edge arrows + landing pulse ----
// Downloaded flipbook sheets (models/vfx/flame03_16x4.webp: 16x4 flame frames, cloud01_8x8.webp: 8x8 smoke
// puffs; 64 frames each). One TextureLoader per sheet and the callback runs when it has decoded; callers keep
// their procedural look until then and if the download fails, so nothing regresses offline.
var brxSheet = {};
function brxFlipSheet(url, cols, rows, cb) {
  var s = brxSheet[url];
  if (!s) s = brxSheet[url] = { tex: null, cbs: [] };
  if (s.tex) { try { cb(s.tex); } catch (e) {} return; }
  s.cbs.push(cb);
  if (s.cbs.length > 1) return;
  try {
    new THREE.TextureLoader().load(url, function (t) {
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.repeat.set(1 / cols, 1 / rows); t.offset.set(0, 1 - 1 / rows);
      t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
      if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      s.tex = t; var q = s.cbs; s.cbs = []; q.forEach(function (f) { try { f(t); } catch (e) {} });
    }, undefined, function () { s.cbs = []; });
  } catch (e) { s.cbs = []; }
}
function brxSheetMat(tex, cols, rows, o) {
  // Each mesh gets its own copy of the texture: the frame lives in map.offset, so a shared map would
  // move every flame and smoke puff to the same cell. clone() shares the decoded image, so it costs no upload.
  var map = tex.clone(); map.needsUpdate = true;
  var m = new THREE.MeshBasicMaterial({ map: map, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, color: (o && o.color) || 0xffffff, blending: o && o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
  return m;
}
function brxSheetFrame(m, cols, rows, f) { var N = cols * rows, fr = (((f | 0) % N) + N) % N, cw = 1 / cols, ch = 1 / rows, iw = cw * 0.985, ih = ch * 0.985; m.map.repeat.set(iw, ih); m.map.offset.set((fr % cols) * cw + (cw - iw) / 2, 1 - (((fr / cols) | 0) + 1) * ch + (ch - ih) / 2); }
// ---- Incendiary: flame pool over ember glow, rising embers ----
// ---- Sky Smoke sphere (visual only; brxSkySmokeAt keeps the J.smokes record) ----
function brxSkySmokeAt(p, dur, r) { let m = null; try { m = a18Smoke(p, dur, r, 0x8a929a, 0xd0c8b8); m.visible = false; } catch (e) { try { xE(e); } catch (e2) {} }
  return brxSkySmoke({ x: p.x, y: p.y || 0, z: p.z }, r, dur); }
// ---- Orbital Strike: targeting ring + laser dot, then the beam column; orange veil inside ----
// ---- END BRIMSTONE FX ----
