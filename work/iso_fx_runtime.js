// ---- ISO FX ----
// Iso ability visuals, reference-grounded in the wiki showcase clips viewed 2026-11-04
// (wiki.playvalorant.com/en-us/images/Contingency_Showcase.mp4, Undercut_Showcase.mp4,
// Double_Tap_Showcase.mp4, Kill_Contract_Showcase.mp4; ability pages wiki.playvalorant.com/en-us/Contingency,
// /Undercut, /Double_Tap, /Kill_Contract). Procedural approximation, not extracted game assets.
//   Contingency: tall translucent violet wall of glowing hex cells, bright lavender hex edges, rises then advances.
//   Undercut: violet orb bolt with crackling trail -> dark violet jagged burst + lingering suppression wisp ring.
//   Double Tap: violet energy pillars rise around Iso; shield hold = orbiting hex plates + faint bubble; break = shard scatter.
//   Kill Contract: violet capture tendrils on the caught duelist; the pocket arena as dark platform + bright
//     hex-lattice energy walls + violet dome sky with flickering blue lightning arcs.
// Pure client fx: damage, timing and sound stay in the caller. Self-cleaning via the shared tick.
// Installed after ability_fp_runtime.js. Globals used (read-only): THREE, scene, camera, player, xE.
//
// Contract (integrator owns wiring):
//   Entries take world positions (THREE.Vector3 or {x,y,z}) and return a handle {fx, end()} or null on error.
//   h.end() stops the effect early (row dropped, round reset, shield consumed); per-effect materials and
//   geometries are disposed recursively. isoxEnd(h) does the same. isoxReset() ends everything (round reset).
//   isoxUseGameTick() then isoxTick(dt) drives all effects with the game dt; without it a rAF pump runs
//   while effects exist (client dt caps apply there, not wall time).
//   Movers: pass speed>0 to self-advance with game dt (offline mirror of the server tick), or speed:0 and
//   drive handle.setPos(x,y,z) from snapshot rows (online).
var isoxU = { value: 0 }, isoxLive = [], isoxPumpOn = false, isoxGT = null, isoxGeo = null, isoxProg = {};
function isoxNow() { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } }
function isoxGeos() { if (isoxGeo) return isoxGeo; isoxGeo = {
  sph: new THREE.SphereGeometry(1, 24, 16),
  ring: new THREE.RingGeometry(0.9, 1, 48),
  plane: new THREE.PlaneGeometry(1, 1),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 48, 1, true) }; return isoxGeo; }
function isoxShader(k, frag, opts) { if (isoxProg[k]) return isoxProg[k]; const m = new THREE.ShaderMaterial(Object.assign({
  uniforms: { uT: isoxU, uP: { value: 0 }, uSeed: { value: 0 }, uA: { value: 1 } },
  vertexShader: "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
  fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide }, opts || {}));
  m.userData.isox = k; isoxProg[k] = m; return m; }
// hex-cell energy field: translucent violet fill, bright lavender-white hex edges, slow upward drift
const isoxHEX = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}\n" +
  "void main(){vec2 uv=vec2(vUv.x*6.5,vUv.y*3.4+uSeed);\n" +
  "uv+=0.38*vec2(sin(uv.y*1.9+uT*0.45+uSeed*3.0),sin(uv.x*2.2-uT*0.35+uSeed));\n" +
  "vec2 g=floor(uv),f=fract(uv);float f1=8.0,f2=8.0;\n" +
  "for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));vec2 r=o+h22(g+o)-f;float d=dot(r,r);if(d<f1){f2=f1;f1=d;}else if(d<f2){f2=d;}}}\n" +
  "float e=sqrt(f2)-sqrt(f1);\n" +
  "float wall=1.0-smoothstep(0.015,0.09,e);\n" +
  "float inner=1.0-smoothstep(0.012,0.05,abs(e-0.30-0.06*sin(f1*25.0)));\n" +
  "float pulse=0.7+0.3*sin(uT*2.1+f1*16.0+uSeed*5.0);\n" +
  "vec3 fill=vec3(0.24,0.13,0.78)*(0.55+0.45*pulse);\n" +
  "vec3 c=fill+vec3(0.78,0.68,1.0)*(wall*0.95+inner*0.4*pulse);\n" +
  "float a=(0.52+0.43*wall+0.18*inner)*uA*(1.0-uP);\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// bright arena lattice: white-lavender hex lattice, strong edges, deep violet fill, slow scroll + shimmer
const isoxLATTICE = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "float hexDist(vec2 p){p=abs(p);return max(dot(p,normalize(vec2(1.0,1.73))),p.x);}\n" +
  "vec2 hexGv(vec2 uv){vec2 r=vec2(1.0,1.73);vec2 h=r*0.5;vec2 a=mod(uv,r)-h;vec2 b=mod(uv-h,r)-h;return dot(a,a)<dot(b,b)?a:b;}\n" +
  "void main(){vec2 uv=vec2(vUv.x*7.5,vUv.y*1.05+uT*0.10+uSeed);vec2 gv=hexGv(uv);float hd=hexDist(gv);\n" +
  "float edge=smoothstep(0.38,0.5,hd);float petal=0.5+0.5*sin(uT*1.4+uv.x*2.1+uv.y*4.0+uSeed*3.0);\n" +
  "vec3 fill=vec3(0.16,0.10,0.38)*(0.7+0.3*petal);vec3 edgeC=mix(vec3(0.72,0.64,1.0),vec3(0.95,0.93,1.0),petal);\n" +
  "vec3 c=mix(fill,edgeC,edge);\n" +
  "float a=(0.42+0.55*edge)*uA*(1.0-uP);\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// Contingency wall look (wiki Contingency_Showcase): a short panel of small honeycomb cells, each a pale-lavender hexagon outline with an inner ring and a glowing centre on translucent violet
const isoxCONT = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "float hexDist(vec2 p){p=abs(p);return max(dot(p,normalize(vec2(1.0,1.73))),p.x);}\n" +
  "vec2 hexGv(vec2 uv){vec2 r=vec2(1.0,1.73);vec2 h=r*0.5;vec2 a=mod(uv,r)-h;vec2 b=mod(uv-h,r)-h;return dot(a,a)<dot(b,b)?a:b;}\n" +
  "void main(){vec2 uv=vec2(vUv.x*8.0,vUv.y*5.0+uSeed);vec2 gv=hexGv(uv);float hd=hexDist(gv);\n" +
  "float edge=smoothstep(0.43,0.46,hd);float ring=1.0-smoothstep(0.012,0.04,abs(hd-0.25));float dot0=1.0-smoothstep(0.03,0.11,length(gv));\n" +
  "float pulse=0.75+0.25*sin(uT*2.0+uSeed*3.0+uv.y*1.7);\n" +
  "vec3 fill=vec3(0.30,0.18,0.85)*(0.7+0.3*pulse);vec3 c=fill+vec3(0.80,0.74,1.0)*(edge*0.9+ring*0.55*pulse+dot0*0.5);\n" +
  "float a=(0.5+0.4*edge+0.25*ring+0.2*dot0)*uA*(1.0-uP);\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,min(a,1.0));}";
// arena floor: bright smooth violet-blue energy surface, soft irregular veins (reference: KC arena floor is bright and liquid, not a dark grid)
const isoxFLOOR = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}\n" +
  "void main(){vec2 uv=vec2(vUv.x*6.5,vUv.y*3.4+uSeed);\n" +
  "uv+=0.5*vec2(sin(uv.y*1.6+uT*0.4+uSeed*3.0),sin(uv.x*1.9-uT*0.3+uSeed));\n" +
  "vec2 g=floor(uv),f=fract(uv);float f1=8.0,f2=8.0;\n" +
  "for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));vec2 r=o+h22(g+o)-f;float d=dot(r,r);if(d<f1){f2=f1;f1=d;}else if(d<f2){f2=d;}}}\n" +
  "float e=sqrt(f2)-sqrt(f1);\n" +
  "float wall=1.0-smoothstep(0.0,0.07,e);\n" +
  "float pulse=0.7+0.3*sin(uT*1.6+f1*14.0+uSeed*4.0);\n" +
  "vec3 c=vec3(0.42,0.36,1.0)*(0.68+0.32*pulse)+vec3(0.9,0.85,1.0)*wall*0.28;\n" +
  "float a=(0.80+0.15*wall)*uA*(1.0-uP);\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// dome sky: deep violet night with slow cloud swirl and a faint fresnel horizon glow
const isoxDOME = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "float hash(vec3 p){p=fract(p*.3183099+vec3(.11,.23,.37));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n" +
  "float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}\n" +
  "void main(){vec3 q=normalize(vP);float n=noise(q*4.0+vec3(uT*0.03,-uT*0.02,uT*0.025))*0.6+noise(q*9.0-vec3(0.0,uT*0.02,0.0))*0.4;\n" +
  "vec3 c=mix(vec3(0.030,0.020,0.075),vec3(0.10,0.06,0.22),n);\n" +
  "float hor=pow(1.0-abs(q.y),6.0);c+=vec3(0.30,0.20,0.62)*hor*0.55;\n" +
  "gl_FragColor=vec4(c,1.0-uP);}";
// jagged electric arc: bright violet-white core with dark violet body, vertical falloff (used for Undercut + dome lightning)
const isoxARC = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){float x=vUv.x,y=vUv.y;\n" +
  "float wob=0.5+0.16*sin(y*21.0+uSeed*9.0)+0.09*sin(y*47.0-uT*13.0);\n" +
  "float d=abs(x-wob);float core=(1.0-smoothstep(0.0,0.045,d));float body=(1.0-smoothstep(0.02,0.16,d));\n" +
  "float ends=smoothstep(0.0,0.10,y)*(1.0-smoothstep(0.86,1.0,y));\n" +
  "vec3 c=vec3(0.42,0.24,0.95)*body+vec3(0.95,0.90,1.0)*core;\n" +
  "float a=(body*0.7+core)*ends*uA*(1.0-uP);\n" +
  "if(a<0.004)discard;gl_FragColor=vec4(c,a);}";
// violet tendril (Kill Contract capture): dark violet body, lavender fresnel edge, wispy vertical falloff
const isoxTENDRIL = "uniform float uT;uniform float uP;uniform float uSeed;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;\n" +
  "void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.6);\n" +
  "float w=sin(vUv.y*9.0+uT*3.0+uSeed*7.0)*sin(vUv.x*5.0-uT*2.0+uSeed*3.0);\n" +
  "vec3 c=mix(vec3(0.10,0.05,0.24),vec3(0.55,0.40,1.0),f)*(0.85+0.3*w);c+=vec3(0.72,0.60,1.0)*f*f*0.4;\n" +
  "float width=0.24*(1.0-vUv.y*0.65);float curve=0.5+0.10*sin(vUv.y*7.0+uT*2.0+uSeed);\n" +
  "float edge=1.0-smoothstep(width*0.35,width,abs(vUv.x-curve));\n" +
  "float a=edge*smoothstep(0.0,0.18,vUv.y)*(1.0-smoothstep(0.55,1.0,vUv.y))*(0.55+0.45*w)*(1.0-uP)*uA;\n" +
  "if(a<0.003)discard;gl_FragColor=vec4(c,a*0.9);}";
function isoxMat(k, shader, seed, opts) { const m = isoxShader(k, shader, opts).clone(); m.uniforms.uT = isoxU; if (seed !== undefined) m.uniforms.uSeed.value = seed; return m; }
function isoxBasic(c, o, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }); }
function isoxPush(fx) { if (isoxLive.length > 24) { const o = isoxLive.shift(); try { o.done(); } catch (e) {} } isoxLive.push(fx); if (!isoxGT && !isoxPumpOn) { isoxPumpOn = true; isoxPump.last = isoxNow(); requestAnimationFrame(isoxPump); } return fx; }
function isoxPump() { if (isoxGT) { isoxPumpOn = false; return; } const now = isoxNow(), dt = Math.min(0.1, Math.max(0.0005, now - (isoxPump.last || now))); isoxPump.last = now; isoxU.value += dt;
  for (let i = isoxLive.length - 1; i >= 0; i--) { const fx = isoxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} }
    if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} isoxLive.splice(i, 1); } }
  if (isoxLive.length) requestAnimationFrame(isoxPump); else isoxPumpOn = false; }
function isoxUseGameTick() { isoxGT = true; isoxPumpOn = false; }
function isoxTick(dt) { isoxU.value += dt; for (let i = isoxLive.length - 1; i >= 0; i--) { const fx = isoxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} } if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} isoxLive.splice(i, 1); } } }
function isoxEnd(h) { if (!h || !h.fx) return; const i = isoxLive.indexOf(h.fx); if (i >= 0) isoxLive.splice(i, 1); try { h.fx.done(); } catch (e) {} }
function isoxFx(ttl, objs, tick, done, geos) { const fx = { age: 0, ttl, objs, tick, done: done || function () { objs.forEach((o) => { try { scene.remove(o); o.traverse((m) => { if (m.material && m.material.dispose) m.material.dispose(); }); } catch (e) {} }); if (geos) geos.forEach((g) => { try { g.dispose(); } catch (e) {} }); } }; objs.forEach((o) => scene.add(o)); isoxPush(fx); return { fx, end: function () { isoxEnd(this); } }; }
function isoxV3(p) { return p && p.isVector3 ? p : new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0); }
function isoxNearPlayer(p, d) { try { return player && Math.hypot(player.x - p.x, player.z - p.z) < d; } catch (e) { return false; } }
// ---- Contingency: the moving hex-cell vision wall ----
// ---- Undercut: bolt flight + suppression burst ----
// ---- Double Tap ----
// persistent shield hold: orbiting hex plates + faint bubble. getPos() -> Vector3-like each tick (or fixed point).
// Focus orb: DESTRUCTIBLE energy orb that spawns above a killed enemy's corpse (wiki.playvalorant.com/en-us/Double_Tap:
// "a destructible energy orb will immediately spawn above the location of the corpse that remains there for a brief
// period"). Iso shoots it to refresh Focus + gain the shield; enemies can destroy it to deny. Distinct from the
// protective body shield (isoxShieldHold) - never attach this orb to the player.
// First-person shield indicator: violet hex-lattice vignette at the screen edges (reference: Double Tap active
// first-person view frames the screen borders in glowing hex panels). Attach only on the shielded player's client.
// ---- Kill Contract ----
// The pocket arena shell. Mirrors work/agents18_runtime.js A18_ARENA_* placement (30x30 platform, 4 m walls,
// cover at [-6,-5] and [6,5]) so it can replace a18ArenaShell one-for-one: a18ArenaShell(ox) -> isoxDuelArena(ox),
// a18ArenaFree(g) -> h.end(). Persistent: the caller ends it when the duel row drops / the duel timer ends.
// ---- round reset / cancel hook: game logic calls this at its reset boundary ----
function isoxReset() { while (isoxLive.length) isoxEnd({ fx: isoxLive[0] }); }
// ---- END ISO FX ----
