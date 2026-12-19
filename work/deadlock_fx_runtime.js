// ---- DEADLOCK FX ----
// Deadlock ability visuals (work/deadlock_fx_runtime.js), reference-grounded in the wiki showcase clips
// (wiki.playvalorant.com/en-us/images/Barrier_Mesh_Showcase.mp4, Sonic_Sensor_Showcase.mp4,
// GravNet_Showcase.mp4, Annihilation_Showcase.mp4; frame sheets reviewed 2026-11-04).
// Procedural approximation, not extracted game assets. Main entries keep game mechanics.
// All positions are world-space. Every entry returns a handle accepted by dlxEnd (or use h.end()).
// dlxUseGameTick() then dlxTick(dt) hands timing to the game loop (game-dt driven, never wall clock);
// otherwise a single rAF pump runs while effects exist.
// Shared geometry/programs persist; cloned per-effect materials are disposed recursively.
var dlxU = { value: 0 }, dlxLive = [], dlxPumpOn = false, dlxGT = null, dlxGeo = null, dlxProg = {};
function dlxNow() { try { return performance.now() / 1000; } catch (e) { return Date.now() / 1000; } }
function dlxGeos() { if (dlxGeo) return dlxGeo; dlxGeo = {
  sph: new THREE.SphereGeometry(1, 24, 16),
  ring: new THREE.RingGeometry(0.82, 1, 48),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10, 1, true),
  cone: new THREE.ConeGeometry(0.5, 1, 10, 4),
  plane: new THREE.PlaneGeometry(1, 1, 1, 4),
  box: new THREE.BoxGeometry(1, 1, 1) }; return dlxGeo; }
// shared shaders. uT = module clock, uP = effect progress 0..1, uSeed = per-mesh variation.
function dlxShader(k, frag, opts) { if (dlxProg[k]) return dlxProg[k]; const m = new THREE.ShaderMaterial(Object.assign({
  uniforms: { uT: dlxU, uP: { value: 0 }, uSeed: { value: 0 }, uA: { value: 1 } },
  vertexShader: "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;vP=p;vec4 mv=modelViewMatrix*vec4(p,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
  fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide }, opts || {}));
  m.userData.dlx = k; dlxProg[k] = m; return m; }
function dlxMat(k, shader, seed, opts) { const m = dlxShader(k, shader, opts).clone(); m.uniforms.uT = dlxU; if (seed !== undefined) m.uniforms.uSeed.value = seed; return m; }
function dlxBasic(c, o, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }); }
function dlxPush(fx) { if (dlxLive.length > 24) { const o = dlxLive.shift(); try { o.done(); } catch (e) {} } dlxLive.push(fx); if (!dlxGT && !dlxPumpOn) { dlxPumpOn = true; dlxPump.last = dlxNow(); requestAnimationFrame(dlxPump); } return fx; }
function dlxStep(dt) { dlxU.value += dt; for (let i = dlxLive.length - 1; i >= 0; i--) { const fx = dlxLive[i]; fx.age += dt; try { fx.tick(dt, fx.age, Math.min(1, fx.age / fx.ttl)); } catch (e) { try { xE(e); } catch (e2) {} } if (fx.age >= fx.ttl) { try { fx.done(); } catch (e) {} dlxLive.splice(i, 1); } } }
function dlxPump() { if (dlxGT) { dlxPumpOn = false; return; } const now = dlxNow(), dt = Math.min(0.1, Math.max(0.0005, now - (dlxPump.last || now))); dlxPump.last = now; dlxStep(dt); if (dlxLive.length) requestAnimationFrame(dlxPump); else dlxPumpOn = false; }
function dlxUseGameTick() { dlxGT = true; dlxPumpOn = false; } // integrator then calls dlxTick(dt) per frame
function dlxTick(dt) { dlxStep(dt); }
function dlxEnd(h) { if (!h || !h.fx) return; const i = dlxLive.indexOf(h.fx); if (i >= 0) dlxLive.splice(i, 1); try { h.fx.done(); } catch (e) {} }
function dlxDispose(o) { o.traverse((m) => { if (m.material && m.material.dispose) m.material.dispose(); if (m.userData && m.userData.dlxOwnGeo && m.geometry && m.geometry.dispose) m.geometry.dispose(); }); }
function dlxFx(ttl, objs, tick, done) { const fx = { age: 0, ttl, objs, tick, done: done || function () { objs.forEach((o) => { try { scene.remove(o); dlxDispose(o); } catch (e) {} }); } }; objs.forEach((o) => scene.add(o)); dlxPush(fx); return { fx, end: function () { dlxEnd(this); } }; }
function dlxNearPlayer(p, d) { try { return player && Math.hypot(player.x - p.x, player.z - p.z) < d; } catch (e) { return false; } }
// nanowire strand: pale blue additive line with a soft pulse travelling along its length
const dlxSTRAND = "uniform float uT;uniform float uP;uniform float uSeed;varying vec2 vUv;void main(){float pulse=0.55+0.45*sin(vUv.x*9.0-uT*5.0+uSeed*6.0);vec3 c=mix(vec3(0.35,0.65,1.0),vec3(0.75,0.92,1.0),pulse);float a=(0.35+0.5*pulse)*(1.0-uP);gl_FragColor=vec4(c,a);}";
// glowing node orb: hot cyan core, blue fresnel shell
const dlxNODE = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.4);float p=0.75+0.25*sin(uT*3.2+uSeed*9.0);vec3 c=mix(vec3(0.55,0.85,1.0),vec3(0.10,0.35,0.95),f)*p;c+=vec3(0.4,0.8,1.0)*(1.0-f)*0.6;float a=(0.95-0.55*f)*(1.0-uP);gl_FragColor=vec4(c,a);}";
// cocoon wire: dark translucent blue body, bright vertical+dagonal nanowire lines, slow swirl
const dlxWIRE = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.6);float a1=vUv.x*28.0+uT*1.8+uSeed;float a2=vUv.x*28.0-uT*1.8+uSeed+vUv.y*10.0;float w1=smoothstep(0.92,1.0,abs(sin(a1)));float w2=smoothstep(0.94,1.0,abs(sin(a2)));float hor=smoothstep(0.96,1.0,abs(sin(vUv.y*22.0-uT*2.4)));float w=clamp(w1+w2+hor,0.0,1.0);vec3 c=mix(vec3(0.10,0.28,0.62),vec3(0.55,0.88,1.0),w);c+=vec3(0.3,0.7,1.0)*f*0.5;float al=(0.55+0.45*w)*(0.85+0.15*sin(uT*5.0))*(1.0-uP);gl_FragColor=vec4(c,al);}";
// gravnet ground lattice: dark blue field, cyan net lines, breathing rim
const dlxNET = "uniform float uT;uniform float uP;uniform float uSeed;varying vec2 vUv;void main(){vec2 q=(vUv-0.5)*2.0;float r=length(q);if(r>1.0)discard;float an=atan(q.y,q.x);vec2 rq=vec2(an/3.14159*3.0+r*2.4-uT*0.4,r*4.4-uT*0.22);vec2 c1=abs(fract(vec2(rq.x+rq.y,rq.x-rq.y)*1.0)-0.5);float line=1.0-smoothstep(0.04,0.12,min(c1.x,c1.y));float cell=0.5+0.5*sin(rq.x*6.2832)*sin(rq.y*6.2832);float rim=smoothstep(0.84,0.975,r)*(0.65+0.35*sin(uT*3.2));float breathe=0.72+0.28*sin(uT*2.6-r*4.2);vec3 base=vec3(0.10,0.05,0.32);vec3 mid=vec3(0.42,0.26,0.92);vec3 hot=vec3(0.86,0.90,1.0);vec3 c=mix(base,mid,clamp(line*0.95+cell*0.22+breathe*0.18,0.0,1.0));c=mix(c,hot,clamp(rim*0.65+line*0.22,0.0,1.0));float a=(0.40+0.42*line+0.12*cell+0.32*rim)*breathe*(1.0-smoothstep(0.94,1.0,r))*(1.0-uP);gl_FragColor=vec4(c,clamp(a,0.0,0.96));}";
// energy burst ring (sensor blast / net pop)
const dlxBURST = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.2);vec3 c=mix(vec3(0.85,0.95,1.0),vec3(0.25,0.60,1.0),f);float a=(0.85-0.55*f)*(1.0-uP);gl_FragColor=vec4(c,a);}";
// annihilation spiral ribbon: translucent blue energy band with bright core edge
const dlxSPIRAL = "uniform float uT;uniform float uP;uniform float uSeed;varying vec2 vUv;void main(){float across=smoothstep(0.0,0.25,vUv.y)*(1.0-smoothstep(0.70,1.0,vUv.y));float flow=0.6+0.4*sin(vUv.x*14.0-uT*10.0+uSeed*5.0);vec3 c=mix(vec3(0.15,0.45,1.0),vec3(0.75,0.92,1.0),pow(1.0-abs(vUv.y-0.5)*2.0,2.0))*flow;float a=across*(0.55+0.35*flow)*(1.0-uP);gl_FragColor=vec4(c,a);}";
function dlxStrand(a, b, r, seed) { // pale blue energy wire between two Vector3-ish points
  const d = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z), L = d.length();
  const m = new THREE.Mesh(dlxGeos().cyl, dlxMat("strand", dlxSTRAND, seed)); m.userData.dlxStrand = true;
  m.scale.set(r || 0.03, L, r || 0.03); m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; }
// ---- entries ----
// Barrier Mesh: node orbs with vertical beams joined by crisscrossing nanowire strands (wiki clip)
function dlxBarrierMesh(p, yaw, len, seconds) { try { /* yaw: radians (Three.js rotation.y) */ const G = dlxGeos(), L = len || 7.5, ttl = Math.max(1, seconds || 30);
  const grp = new THREE.Group(); grp.position.set(p.x, (p.y || 0), p.z); grp.rotation.y = yaw || 0;
  const posts = [], xs = [-L / 2, -L / 6, L / 6, L / 2], strands = [];
  xs.forEach((x, i) => { const node = new THREE.Mesh(G.sph, dlxMat("node", dlxNODE, i * 1.7)); node.scale.setScalar(0.14); node.position.set(x, 0.10, 0);
    const beam = new THREE.Mesh(G.cyl, dlxMat("beam", dlxBURST, i)); beam.scale.set(0.035, 2.0, 0.035); beam.position.set(x, 1.0, 0);
    grp.add(node); grp.add(beam); posts.push({ x, y: 1.9, z: 0 }); });
  const A = [{ x: xs[0], y: 1.9 }, { x: xs[1], y: 0.25 }, { x: xs[2], y: 1.9 }, { x: xs[3], y: 0.25 }];
  const B = [{ x: xs[0], y: 0.25 }, { x: xs[1], y: 1.9 }, { x: xs[2], y: 0.25 }, { x: xs[3], y: 1.9 }];
  for (let i = 0; i < 3; i++) { strands.push(dlxStrand({ x: A[i].x, y: A[i].y, z: 0 }, { x: A[i + 1].x, y: A[i + 1].y, z: 0 }, 0.035, i));
    strands.push(dlxStrand({ x: B[i].x, y: B[i].y, z: 0 }, { x: B[i + 1].x, y: B[i + 1].y, z: 0 }, 0.035, i + 4)); }
  strands.push(dlxStrand({ x: xs[0], y: 1.95, z: 0 }, { x: xs[3], y: 1.95, z: 0 }, 0.028, 9));
  strands.forEach((s) => grp.add(s));
  const fx = dlxFx(ttl, [grp], (dt, age, k) => { const grow = Math.min(1, age / 0.4), die = Math.max(0, (age - (ttl - 0.5)) / 0.5);
    grp.children.forEach((m) => { if (m.userData.dlxStrand) { m.material.uniforms.uP.value = Math.min(1, die + (1 - grow)); } else { m.material.uniforms.uP.value = die; m.visible = age > 0.08; } });
    grp.scale.set(1, Math.max(0.05, grow * (1 - die)), 1); });
  return fx; } catch (e) { try { window.dlxErr = String(e && e.stack || e).slice(0, 300); xE(e); } catch (e2) {} return null; } }
// A small procedural disc follows an authoritative world position, never a guessed impact burst.
function dlxMeshDisc(p){const m=new THREE.Mesh(dlxGeos().cyl,dlxMat('node',dlxNODE,2));m.scale.set(.16,.06,.16);m.position.set(...p);const h=dlxFx(3600,[m],()=>{});h.move=q=>m.position.set(...q);return h;}
// Node/arm state renderer for the shared BarrierMesh model. Kept separate from legacy entry until all gameplay consumers migrate.
// The row is persistent state: first sight of a missing node is silent; update never invents a destruction burst.
function dlxBarrierState(state) { try { const G = dlxGeos(), grp = new THREE.Group(), orbs = [], arms = [];
  const BNET = "uniform float uT;uniform float uP;uniform float uSeed;varying vec2 vUv;varying vec3 vP;void main(){float dx=vUv.x*5.0+vUv.y*2.3, dy=vUv.x*5.0-vUv.y*2.3;float l1=1.0-smoothstep(0.03,0.085,abs(fract(dx)-0.5));float l2=1.0-smoothstep(0.03,0.085,abs(fract(dy)-0.5));float line=max(l1,l2);float flow=0.62+0.38*sin(vUv.x*17.0-uT*2.4+vUv.y*4.0);float edge=smoothstep(0.0,0.05,vUv.x)*(1.0-smoothstep(0.95,1.0,vUv.x))*smoothstep(0.0,0.06,vUv.y)*(1.0-smoothstep(0.94,1.0,vUv.y));float top=1.0-smoothstep(0.02,0.12,vUv.y);vec3 base=vec3(0.42,0.52,0.62);vec3 hot=vec3(0.90,0.97,1.0);vec3 c=mix(base,hot,clamp(line*flow+top*0.5,0.0,1.0));float a=(0.14+line*0.52*flow+top*0.35)*edge*(1.0-uP);gl_FragColor=vec4(c,clamp(a,0.0,0.92));}";
  for (let i = 0; i < 5; i++) {
    const orb = new THREE.Mesh(G.sph, dlxMat("node", dlxNODE, i * 1.7)); orb.userData.meshNode = i; grp.add(orb); orbs.push(orb);
    if (i) {
      const arm = new THREE.Group(); arm.userData.meshArm = i;
      const netMat = dlxMat("bnet", BNET, i * 0.7), net = new THREE.Mesh(G.plane, netMat); net.position.set(0.5, 1.30, 0); net.scale.set(1, 2.35, 1); net.renderOrder = 3; net.raycast = function () {};
      arm.add(net);
      const top = dlxStrand({ x: 0, y: 2.46, z: 0 }, { x: 1, y: 2.46, z: 0 }, 0.018, i * 19), bot = dlxStrand({ x: 0, y: 0.16, z: 0 }, { x: 1, y: 0.16, z: 0 }, 0.016, i * 23);
      arm.add(top); arm.add(bot); arm.userData.net = net; arm.userData.netMat = netMat; arm.userData.top = top; arm.userData.bot = bot;
      grp.add(arm); arms[i] = arm;
    }
  }
  let current = state;
  const apply = () => { if (!current || !Array.isArray(current.nodes) || current.nodes.length !== 5) throw Error("Barrier Mesh state needs five node slots");
    const centre = current.nodes[0]; if (!centre || !Array.isArray(centre.p)) throw Error("Barrier Mesh centre missing");
    grp.visible = !current.dead;
    current.nodes.forEach((n, i) => { const orb = orbs[i], live = !!n && n.hp > 0 && !current.dead; orb.visible = live;
      if (n) { orb.position.set(n.p[0], n.p[1] + 0.14, n.p[2]); orb.scale.setScalar(i ? 0.10 : 0.15); orb.material.uniforms.uP.value = 1 - Math.max(0, Math.min(1, n.hp / (n.max || n.hp || 1))); }
      if (i) { const arm = arms[i], up = live && (current.age || 0) >= 1 && centre.hp > 0; arm.visible = up; if (n) { const dx = n.p[0] - centre.p[0], dz = n.p[2] - centre.p[2], L = Math.hypot(dx, dz), dy = n.p[1] - centre.p[1];
        arm.position.set(centre.p[0], centre.p[1], centre.p[2]); arm.rotation.y = Math.atan2(-dz, dx);
        arm.userData.net.scale.set(L, 2.35, 1); arm.userData.net.position.set(L * 0.5, 1.30, 0); arm.userData.netMat.uniforms.uP.value = 0;
        for (const [m, ya] of [[arm.userData.top, 2.46], [arm.userData.bot, 0.16]]) { const A = new THREE.Vector3(0, ya, 0), B = new THREE.Vector3(L, ya + dy, 0), D = B.clone().sub(A); m.position.copy(A.add(B).multiplyScalar(0.5)); m.scale.set(ya > 1 ? 0.018 : 0.016, D.length(), ya > 1 ? 0.018 : 0.016); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); m.material.uniforms.uP.value = 0; }
      } }
    });
  };
  const h = dlxFx(3600, [grp], () => {}); h.update = (st) => { current = st; apply(); }; h.orbs = orbs; h.arms = arms; h.update(state); return h;
} catch (e) { try { xE(e); } catch (er) {} return null; } }
// Sonic Sensor: small wall/ground device, dark body + pulsing blue lens + periodic faint scan ring
function dlxSonicSensor(p, seconds) { try { const G = dlxGeos(), ttl = Math.max(1, seconds || 30), gy = p.y || 0;
  const grp = new THREE.Group(); grp.position.set(p.x, gy + 2.65, p.z); grp.scale.setScalar(1.9);
  const add = (m, x, y, z, sx, sy, sz) => { m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.raycast = function () {}; grp.add(m); return m; };
  add(new THREE.Mesh(G.cyl, dlxBasic(0x2a323c, 0.96, false)), 0, 0.09, 0, 0.42, 0.12, 0.42);
  add(new THREE.Mesh(G.cyl, dlxBasic(0x1a2028, 0.96, false)), 0, 0.16, 0, 0.33, 0.07, 0.33);
  add(new THREE.Mesh(G.cyl, dlxBasic(0x3c4652, 0.96, false)), 0, 0.34, 0, 0.26, 0.30, 0.26);
  add(new THREE.Mesh(G.box, dlxBasic(0x2f3842, 0.95, false)), 0, 0.44, 0, 0.08, 0.34, 0.46);
  const LENS = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.3);float p=0.72+0.28*sin(uT*4.5+uSeed);vec3 c=mix(vec3(1.0,0.88,0.62),vec3(0.95,0.42,0.08),f)*p;c+=vec3(1.0,0.75,0.35)*(1.0-f)*0.4;float a=(0.96-0.35*f)*(1.0-uP);gl_FragColor=vec4(c,clamp(a,0.0,0.96));}";
  const lensM = dlxMat("lensO", LENS, 1.7), lens = add(new THREE.Mesh(G.sph, lensM), 0, 0.47, 0, 0.13, 0.13, 0.13); lens.renderOrder = 4;
  const hotM = dlxBasic(0xfff1d0, 0.95, true), hot = add(new THREE.Mesh(G.sph, hotM), 0, 0.47, 0, 0.055, 0.055, 0.055); hot.renderOrder = 5;
  const haloM = dlxBasic(0xffa63a, 0.34, true), halo = add(new THREE.Mesh(G.sph, haloM), 0, 0.47, 0, 0.28, 0.28, 0.28); halo.renderOrder = 4;
  const beamM = dlxBasic(0xffd28a, 0.5, true), beamUp = add(new THREE.Mesh(G.cyl, beamM), 0, 0.82, 0, 0.022, 0.34, 0.022); beamUp.renderOrder = 4;
  const rg = dlxSonicSensor._rg || (dlxSonicSensor._rg = new THREE.RingGeometry(0.93, 1.0, 64));
  const baseM = dlxBasic(0xffb45a, 0.55, true), baseRing = new THREE.Mesh(rg, baseM); baseRing.rotation.x = -Math.PI / 2; baseRing.position.set(p.x, gy + 2.66, p.z); baseRing.scale.setScalar(1.05); baseRing.renderOrder = 3; baseRing.raycast = function () {};
  const sA = dlxBasic(0xffc56a, 0.0, true), rA = new THREE.Mesh(rg, sA); rA.rotation.x = -Math.PI / 2; rA.position.set(p.x, gy + 2.67, p.z); rA.renderOrder = 3; rA.raycast = function () {};
  const sB = dlxBasic(0xffa040, 0.0, true), rB = new THREE.Mesh(rg, sB); rB.rotation.x = -Math.PI / 2; rB.position.set(p.x, gy + 2.685, p.z); rB.renderOrder = 3; rB.raycast = function () {};
  const fx = dlxFx(ttl, [grp, baseRing, rA, rB], (dt, age) => { const die = Math.max(0, Math.min(1, (ttl - age) / 0.4)), pu = 0.5 + 0.5 * Math.sin(dlxU.value * 4.2);
    lensM.uniforms.uP.value = 1 - die; lensM.uniforms.uT = dlxU; hot.scale.setScalar((0.045 + 0.016 * pu) * die); hotM.opacity = 0.95 * (1 - die); haloM.opacity = (0.26 + 0.14 * pu) * die; beamM.opacity = (0.4 + 0.2 * pu) * die; grp.visible = die > 0.01;
    baseM.opacity = (0.52 + 0.26 * pu) * die; baseRing.scale.setScalar(1.05 + 0.08 * pu);
    const per = 2.4; for (const [rm, mat, off, rr] of [[rA, sA, 0, 4.4], [rB, sB, per * 0.5, 3.2]]) { const ao = age + off - per * 0.5; if (ao < 0) { mat.opacity = 0; continue; } const e = (ao % per) / per; rm.scale.setScalar(0.55 + e * rr); mat.opacity = 0.8 * Math.pow(1 - e, 1.15) * (0.7 + 0.3 * pu) * Math.min(1, age / 0.12) * die; }
  }); return fx;
} catch (e) { try { window.dlxErr = String(e && e.stack || e).slice(0, 300); xE(e); } catch (e2) {} return null; } }
// Sonic Sensor trigger: white-blue concuss flash + expanding rings
function dlxSensorBlast(p) { try { const G = dlxGeos();
  const core = new THREE.Mesh(G.sph, dlxMat("burst", dlxBURST, 0)); core.scale.setScalar(0.3); core.position.set(p.x, (p.y || 0) + 0.4, p.z);
  const r1 = new THREE.Mesh(G.ring, dlxBasic(0x9fd4ff, 0.8, true)); r1.rotation.x = -Math.PI / 2; r1.position.set(p.x, (p.y || 0) + 0.08, p.z);
  const r2 = r1.clone(); r2.material = dlxBasic(0x4a9aff, 0.5, true); r2.position.y += 0.02;
  return dlxFx(0.85, [core, r1, r2], (dt, age, k) => { core.scale.setScalar(0.3 + age * 5); core.material.uniforms.uP.value = k * k;
    r1.scale.setScalar(0.4 + age * 9); r1.material.opacity = 0.8 * (1 - k); r2.scale.setScalar(0.3 + age * 6.5); r2.material.opacity = 0.5 * (1 - k * k); }); } catch (e) { try { window.dlxErr = String(e && e.stack || e).slice(0, 300); xE(e); } catch (e2) {} return null; } }
// GravNet: translucent blue net dome pops, then a persistent hex-lattice ground field
function dlxGravNet(p, r, seconds) { try { const G = dlxGeos(), R = r || 6, ttl = Math.max(1.2, seconds || 8), gy = p.y || 0;
  const VN = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec2 vUv;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.3);float p=0.7+0.3*sin(uT*3.4+uSeed*9.0);vec3 c=mix(vec3(0.86,0.78,1.0),vec3(0.36,0.16,0.95),f)*p;c+=vec3(0.7,0.5,1.0)*(1.0-f)*0.6;float a=(0.95-0.5*f)*(1.0-uP);gl_FragColor=vec4(c,clamp(a,0.0,0.95));}";
  const field = new THREE.Mesh(new THREE.CircleGeometry(R, 48), dlxMat("net", dlxNET, 0)); field.userData.dlxOwnGeo = true; field.rotation.x = -Math.PI / 2; field.position.set(p.x, gy + 0.075, p.z); field.scale.setScalar(0.05); field.renderOrder = 2;
  const glowM = dlxBasic(0x5a34c8, 0.2, true), glow = new THREE.Mesh(new THREE.CircleGeometry(R * 0.97, 36), glowM); glow.userData.dlxOwnGeo = true; glow.rotation.x = -Math.PI / 2; glow.position.set(p.x, gy + 0.064, p.z); glow.scale.setScalar(0.05); glow.renderOrder = 1;
  const rimM = dlxBasic(0xb28cff, 0.85, true), rim = new THREE.Mesh(G.ring, rimM); rim.rotation.x = -Math.PI / 2; rim.position.set(p.x, gy + 0.09, p.z); rim.scale.setScalar(0.05); rim.renderOrder = 3;
  const rim2M = dlxBasic(0x5f7cff, 0.5, true), rim2 = new THREE.Mesh(G.ring, rim2M); rim2.rotation.x = -Math.PI / 2; rim2.position.set(p.x, gy + 0.082, p.z); rim2.scale.setScalar(0.05); rim2.renderOrder = 3;
  const dome = new THREE.Mesh(G.sph, dlxMat("burst", dlxBURST, 1.3)); dome.scale.setScalar(0.35); dome.position.set(p.x, gy + 0.5, p.z);
  const nodes = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3, m = new THREE.Mesh(G.sph, dlxMat("vnode", VN, i * 1.3)); m.position.set(p.x + Math.cos(a) * R * 0.87, gy + 0.14, p.z + Math.sin(a) * R * 0.87); m.scale.setScalar(0.12); m.renderOrder = 4; nodes.push(m); }
  // GravNet: sagging web cords between anchor pegs + conical spiral strands that wrap and twist around targets
  const web = new THREE.Group(); web.position.set(p.x, gy, p.z);
  const wM = dlxBasic(0xc9b0ff, 0.82, true), wM2 = dlxBasic(0x8e5cff, 0.7, true), wM3 = dlxBasic(0xf0e6ff, 0.9, true);
  const upV = new THREE.Vector3(0, 1, 0);
  const seg = (par, ax, ay, az, bx, by, bz, rad, mat) => { const m = new THREE.Mesh(G.cyl, mat); const d = new THREE.Vector3(bx - ax, by - ay, bz - az); const L = d.length() || 0.001; m.scale.set(rad, L, rad); m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); m.quaternion.setFromUnitVectors(upV, d.multiplyScalar(1 / L)); m.raycast = function () {}; par.add(m); return m; };
  const NA = 8, Ra = R * 0.86, ax = [], az = [], ty = [];
  for (let i = 0; i < NA; i++) { const a = i / NA * Math.PI * 2 + 0.18; ax.push(Math.cos(a) * Ra); az.push(Math.sin(a) * Ra); ty.push(1.30 + 0.10 * Math.sin(i * 2.1)); }
  for (let i = 0; i < NA; i++) { const nx = ax[i] * 1.04, nz = az[i] * 1.04, t = ty[i]; seg(web, ax[i], 0.02, az[i], nx * 0.62, t * 0.55, nz * 0.62, 0.034, wM2); seg(web, nx * 0.62, t * 0.55, nz * 0.62, nx, t, nz, 0.028, wM2); }
  for (let i = 0; i < NA; i++) { const j = (i + 1) % NA, sag = 0.52 + 0.14 * Math.sin(i * 1.9); let px = ax[i] * 1.04, py = ty[i], pz = az[i] * 1.04; for (let k = 1; k <= 6; k++) { const t = k / 6, u = 1 - t; const qx = u * ax[i] * 1.04 + t * ax[j] * 1.04, qz = u * az[i] * 1.04 + t * az[j] * 1.04, qy = u * ty[i] + t * ty[j] - sag * Math.sin(Math.PI * t); seg(web, px, py, pz, qx, qy, qz, 0.030, wM); px = qx; py = qy; pz = qz; } }
  for (let i = 0; i < NA; i++) { let px = 0, py = 0.16, pz = 0; for (let k = 1; k <= 4; k++) { const t = k / 4; const qx = t * ax[i] * 1.04, qz = t * az[i] * 1.04, qy = 0.16 + t * (ty[i] - 0.16) - 0.34 * Math.sin(Math.PI * t); seg(web, px, py, pz, qx, qy, qz, 0.026, wM); px = qx; py = qy; pz = qz; } }
  const wrap = new THREE.Group(); web.add(wrap);
  const spiral = (turns, r0, r1, y0, y1, steps, rad, mat, dir, phase) => { let px = null, py = 0, pz = 0; for (let k = 0; k <= steps; k++) { const t = k / steps, a = phase + dir * turns * Math.PI * 2 * t, rr = r0 + (r1 - r0) * t, qx = Math.cos(a) * rr, qz = Math.sin(a) * rr, qy = y0 + (y1 - y0) * t; if (px !== null) seg(wrap, px, py, pz, qx, qy, qz, rad, mat); px = qx; py = qy; pz = qz; } };
  for (let k = 0; k < 3; k++) spiral(1.35, R * 0.70, R * 0.30, 0.12, 2.24, 16, 0.032, wM3, 1, k * 2.094);
  for (let k = 0; k < 3; k++) spiral(-1.0, R * 0.52, R * 0.22, 0.24, 2.04, 13, 0.024, wM, -1, 1.047 + k * 2.094);
  const knot = new THREE.Mesh(G.sph, wM3); knot.position.set(0, 2.28, 0); knot.scale.setScalar(0.16); knot.raycast = function () {}; wrap.add(knot);
  const xzg = new THREE.Group(); xzg.position.set(p.x, gy, p.z); try { xvzZone(xzg, R, { col: 0x6a4cff, h: 1.4, op: 0.45, ttl: ttl, wisps: 20 }); } catch (e) {}
  const objs = [glow, field, rim, rim2, dome, xzg, web].concat(nodes);
  return dlxFx(ttl, objs, (dt, age) => { const dk = Math.min(1, age / 0.3); dome.scale.setScalar(0.35 + dk * 1.25); dome.material.uniforms.uP.value = age < 0.18 ? 0 : Math.min(1, (age - 0.18) / 0.32); dome.visible = age < 0.55;
    const g = Math.min(1, Math.max(0, (age - 0.06) / 0.35)), out = 1 - Math.pow(1 - g, 3), die = Math.max(0, Math.min(1, (ttl - age) / 0.6)), ds = Math.max(0.04, die);
    field.scale.setScalar(Math.max(0.05, out) * ds); field.material.uniforms.uT = dlxU; field.material.uniforms.uP.value = 1 - die; field.visible = true;
    glow.scale.setScalar(Math.max(0.05, out) * ds); glowM.opacity = (0.20 + 0.08 * Math.sin(dlxU.value * 2.4)) * out * ds; glow.visible = true;
    const br = 0.68 + 0.32 * Math.sin(dlxU.value * 2.8); rim.scale.setScalar(Math.max(0.05, out) * R * ds); rim2.scale.setScalar(Math.max(0.05, out) * R * 0.52 * ds);
    rimM.opacity = 0.9 * br * ds; rim2M.opacity = 0.5 * (1 - br * 0.4) * ds; rim.visible = true; rim2.visible = true;
    for (let i = 0; i < nodes.length; i++) { const n = nodes[i]; n.scale.setScalar((0.085 + 0.035 * Math.sin(dlxU.value * 3.2 + i * 1.4)) * out * ds); n.material.uniforms.uP.value = 1 - die; n.visible = true; }
    web.scale.setScalar(Math.max(0.05, 0.18 + 0.82 * out)); web.rotation.y = age * 0.30 + dlxU.value * 0.12; wrap.rotation.y = -age * 1.05 - Math.sin(age * 1.3) * 0.22; wrap.position.y = 0.05 * Math.sin(dlxU.value * 2.1);
    wM.opacity = 0.74 * ds * (0.82 + 0.18 * Math.sin(dlxU.value * 2.2)); wM2.opacity = 0.62 * ds; wM3.opacity = 0.88 * ds * (0.84 + 0.16 * Math.sin(dlxU.value * 3.1)); web.visible = die > 0.02;
  });
} catch (e) { try { window.dlxErr = String(e && e.stack || e).slice(0, 300); xE(e); } catch (e2) {} return null; } }
// Annihilation cast: blue nanowire energy spirals racing forward
function dlxAnnihilation(o, d, dist) { try { const G = dlxGeos(), dir = new THREE.Vector3(d.x, d.y || 0, d.z).normalize(), origin = new THREE.Vector3(o.x, o.y, o.z), D = dist || 20;
  const grp = new THREE.Group(); grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  const strips = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(G.plane, dlxMat("spiral", dlxSPIRAL, i * 2.1)); m.scale.set(1.4, 0.55, 1); m.userData.a0 = i * Math.PI / 2; grp.add(m); strips.push(m); }
  const core = new THREE.Mesh(G.sph, dlxBasic(0x8fd0ff, 0.85, true)); core.scale.setScalar(0.22); grp.add(core);
  const SPEED = D / 0.7;
  const fx = dlxFx(1.0, [grp], (dt, age, k) => { const s = Math.min(D, age * SPEED); grp.position.copy(origin).addScaledVector(dir, s); grp.position.y = Math.max(0.6, origin.y);
    strips.forEach((m) => { const a = m.userData.a0 + age * 9; m.position.set(Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0); m.rotation.z = a + Math.PI / 2; m.material.uniforms.uP.value = k; });
    core.material.opacity = 0.85 * (1 - k); core.scale.setScalar(0.22 + age * 0.4); });
  return fx; } catch (e) { try { window.dlxErr = String(e && e.stack || e).slice(0, 300); xE(e); } catch (e2) {} return null; } }
// wiki Annihilation: the beam leaves Deadlock, reflects ONCE off terrain and carries the rest of its 40 m. The online
// server picks the cocoon this way (annihPath/annihFirst in agents18.js); offline the client draws the same path.
function a18AnniPath(o, d, max) { let dir = { x: d.x, y: d.y || 0, z: d.z }; const L = Math.hypot(dir.x, dir.y, dir.z) || 1; dir = { x: dir.x / L, y: dir.y / L, z: dir.z / L };
  const segs = []; let p = { x: o.x, y: o.y, z: o.z }, rem = max || 40;
  for (let i = 0; i < 2; i++) { const h = typeof xBoltRay === "function" ? xBoltRay([p.x, p.y, p.z], [dir.x, dir.y, dir.z], rem) : null;
    if (!h) { segs.push({ p, dir: { x: dir.x, y: dir.y, z: dir.z }, len: rem }); p = { x: p.x + dir.x * rem, y: p.y + dir.y * rem, z: p.z + dir.z * rem }; break; }
    const dist = h.distance != null ? h.distance : h; segs.push({ p, dir: { x: dir.x, y: dir.y, z: dir.z }, len: dist });
    const at = { x: p.x + dir.x * dist, y: p.y + dir.y * dist, z: p.z + dir.z * dist }, n = h.normal; rem -= dist;
    if (!n || rem < 0.5) { p = at; break; }
    const dot = dir.x * n[0] + dir.y * n[1] + dir.z * n[2]; dir = { x: dir.x - 2 * dot * n[0], y: dir.y - 2 * dot * n[1], z: dir.z - 2 * dot * n[2] };
    const dl = Math.hypot(dir.x, dir.y, dir.z) || 1; dir = { x: dir.x / dl, y: dir.y / dl, z: dir.z / dl }; p = { x: at.x, y: at.y, z: at.z }; }
  return { segs, end: p }; }
// first bot the beam touches (3 m of either segment), the same rule as the server
function a18AnniFirst(segs, list, w) { let best = null, bs = Infinity; for (let i = 0; i < segs.length; i++) { const s = segs[i];
    for (const b of list) { if (!b || !b.alive || !b.g) continue; const v = b.g.position, qx = v.x - s.p.x, qy = (v.y || 0) + 1 - s.p.y, qz = v.z - s.p.z;
      const t = qx * s.dir.x + qy * s.dir.y + qz * s.dir.z; if (t <= 0 || t > s.len) continue; const off = Math.sqrt(Math.max(0, qx * qx + qy * qy + qz * qz - t * t)), sc = i * 1e6 + t;
      if (off < (w || 3) && sc < bs) { bs = sc; best = b; } } } return best; }
// draw every segment: the beam leaves, reflects at the wall and continues (one shared look with the straight eye)
function a18AnniBeam(segs) { const out = []; for (const s of segs) { try { out.push(dlxAnnihilation({ x: s.p.x, y: s.p.y, z: s.p.z }, { x: s.dir.x, y: s.dir.y, z: s.dir.z }, s.len)); } catch (e) { try { xE(e); } catch (e2) {} } } return out; }
// Annihilation cocoon: pulsing nanowire capsule around the caught target; setPos follows the drag
function dlxAnniCocoon(p, seconds) { try { const G = dlxGeos(), ttl = Math.max(0.8, seconds || 7);
  const grp = new THREE.Group(); grp.position.set(p.x, (p.y || 0), p.z);
  const cage = new THREE.Mesh(G.cyl, dlxMat("wire", dlxWIRE, 0)); cage.scale.set(0.9, 2.1, 0.9); cage.position.y = 1.05; grp.add(cage);
  const glow = new THREE.Mesh(G.sph, dlxBasic(0x3f8aff, 0.30, true)); glow.scale.set(1.05, 1.35, 1.05); glow.position.y = 1.05; grp.add(glow);
  const wisps = []; for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(G.plane, dlxMat("spiral", dlxSPIRAL, 7 + i)); w.scale.set(0.5, 0.3, 1); grp.add(w); wisps.push(w); }
  const fx = dlxFx(ttl, [grp], (dt, age, k) => { const grow = Math.min(1, age / 0.3), die = Math.max(0, (age - (ttl - 0.35)) / 0.35);
    cage.material.uniforms.uP.value = die; cage.scale.set(0.9 * grow * (1 - die * 0.5), 2.1 * grow * (1 - die), 0.9 * grow * (1 - die * 0.5));
    glow.material.opacity = 0.30 * (0.7 + 0.3 * Math.sin(dlxU.value * 4)) * grow * (1 - die);
    wisps.forEach((w, i) => { const a = dlxU.value * 2.4 + i * Math.PI * 2 / 3; w.position.set(Math.cos(a) * 1.0, 0.6 + i * 0.45 + Math.sin(dlxU.value * 3 + i) * 0.1, Math.sin(a) * 1.0); w.rotation.y = -a + Math.PI / 2; w.material.uniforms.uP.value = Math.min(1, die + (1 - grow)); }); });
  fx.setPos = function (np) { grp.position.set(np.x, (np.y || 0), np.z); };
  return fx; } catch (e) { try { window.dlxErr = String(e && e.stack || e).slice(0, 300); xE(e); } catch (e2) {} return null; } }
// round reset / cleanup hook (integrator calls from the same boundary as omxReset)
function dlxReset() { while (dlxLive.length) dlxEnd({ fx: dlxLive[0] }); }
// ---- END DEADLOCK FX ----
