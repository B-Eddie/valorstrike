// ---- AGENTS 18 ----
// Offline client behavior for the 18 agents added 2026-11-03 (Astra, Brimstone, Clove, Harbor, Miks, Viper, Hush,
// Iso, Neon, Waylay, Yoru, Fade, Gekko, KAY/O, Tejo, Deadlock, Veto, Vyse). Mirrors server/src/agents18.js (same
// wiki.playvalorant.com constants, fetched 2026-11-03); known deviations are listed in work/agents18-notes.md.
const A18SET = new Set(["Astra", "Brimstone", "Clove", "Harbor", "Miks", "Viper", "Hush", "Iso", "Neon", "Waylay", "Yoru", "Fade", "Gekko", "KAY/O", "Tejo", "Deadlock", "Veto", "Vyse"]);
const A18C = { star: { wellPull: 2, wellVuln: 2.5, wellR: 4.75, novaDelay: 1, novaConcuss: 2.5, novaR: 4.5, nebulaLife: 14.25, nebulaR: 4.75, divideLife: 21, placeR: 2.5, selectR: 6, dissipateDelay: 35, fakeNebula: 0.75 },
 stim: { life: 12, r: 6 }, incend: { life: 7, r: 4.5, rate: 60 }, skysmoke: { life: 19.25, r: 4.15 }, orbital: { delay: 2, life: 3, r: 9, dps: 133 },
 pmu: { haste: 10, overheal: 50, window: 12 }, meddle: { r: 4, decay: 90, wind: 0.75 }, ruse: { life: 14, r: 4, deadLife: 6, range: 60, deadRange: 42.5, wind: 1 }, ndy: { channel: 1.5, window: 12 },
 surge: { r: 6, near: 2, slow: 2, wind: 0.6 }, tide: { dist: 60, life: 15, slow: 2, w: 2, speed: 25 }, cove: { life: 19.25, r: 4.6 }, reckon: { dist: 30, near: 3, slow: 2, speed: 10, wind: 0.7, stop: 7 },
 mpulse: { life: 6, r: 6, concuss: 2, heal: 50 }, harmon: { life: 8 }, waveform: { life: 16.75, r: 4.15 }, bassq: { dist: 40, w: 46, slow: 8, knock: 5, deafen: 8, wind: 1.6 }, /* wiki: 40 m 60 deg cone, 5 m knock, 8 s deafen + slow */
 snake: { life: 6.5, r: 4, rate: 12.5 }, fuel: { max: 100, drain: 8, regen: 100 / 30 }, pcloud: { r: 4.15 }, tscreen: { len: 30 }, pit: { r: 9, decay: 30 },
 flow: { delay: 0.75, speed: 22.5, dist: 17 }, flashb: { blind: 1.5, delay: 0.5 }, displ: { r: 5, pull: 6, delay: 1, concuss: 1.4 }, susp: { speed: 12, life: 2, lev: 4, r: 7 },
 conting: { dist: 30, speed: 6, w: 8, life: 8 }, undercut: { r: 3, range: 34.9, speed: 22.5, supp: 4, vuln: 4 }, dtap: { life: 12 }, kc: { range: 36, w: 4, duel: 13, supp: 4, wind: 2.9 },
 fastlane: { dist: 45, life: 4 }, relay: { r: 5, concuss: 2.5, wind: 1 }, gear: { drain: 6.25, regen: 1.67 }, od: { life: 20, dps: 150 },
 satur: { r: 4.5, hinder: 3 }, ls: { dash: 9, time: 0.45 }, refract: { life: 8, travel: 0.6 }, cpaths: { len: 36, w: 13.5, ahead: 3, wind: 1.6, haste: 7, hinder: 6 },
 fakeout: { life: 10, speed: 4.5, blind: 2 }, blindside: { blind: 1.5, delay: 0.6, air: 2, v: 30 }, gcrash: { life: 20, range: 30 }, drift: { life: 10 },
 prowler: { life: 2.5, speed: 9, near: 2.75 }, seize: { r: 6.58, tether: 4.5, decay: 75 }, haunt: { r: 30, reveal: 12 }, nightfall: { dist: 40, w: 20, decay: 80, mark: 8 },
 mosh: { r: 5.5, ro: 6.2, life: 3, dps: 10, boom: 150, boomOut: 75 }, wing: { life: 5, speed: 6.3, concuss: 2.5 }, dizzy: { life: 2.5, blind: 2, r: 2.5, range: 45, acq: 0.35 }, thrash: { r: 5, detain: 6, life: 6, speed: 11.22, lunge: 13, lungeT: 0.8 }, globule: { reclaim: 15 },
 frag: { r: 4, inner: 1, pulses: 4, gap: 1, dmg: 60, dmgOut: 25, wind: 0.5 }, fdrive: { blind: 2.25, delay: 1.6, altDelay: 1.0 }, zero: { r: 15, supp: 8, wind: 1 }, nullcmd: { life: 12, pulse: 3, r: 42.5, supp: 4 },
 sdrone: { life: 6, r: 16, reveal: 3, supp: 8, speed: 7 }, sd: { r: 5.25, inner: 1.25, concuss: 2.5, dmg: 35, dmgIn: 20 }, salvo: { r: 4.5, inner: 2.5, pulses: 3, gap: 0.8, dmg: 65, dmgOut: 50, wind: 1.25, fly: 30 }, armag: { len: 32, w: 12, dmg: 60, segs: 16, seg: 2, ticks: 4, tick: 0.25, gap: 0.25, wind: 3.08 },
 mesh: { life: 30, len: 7.5 }, sensor: { life: 30, r: 8, concuss: 2.5 }, gnet: { r: 6.5, life: 8, wind: 0.4, slow: 0.3, rm: 1.5 }, annih: { range: 40, detain: 7 },
 xcut: { range: 30, cast: 20, wind: 1.6 }, choke: { life: 30, r: 6.58, decay: 75, slow: 2 }, cept: { act: 9, r: 18, place: 7, recall: 20 }, evo: { life: 9999, hps: 40 },
 vine: { life: 6, wind: 0.2, r: 6.25, per: 1.25, dmg: 10, slow: 0.85 }, shear: { life: 30, r: 3.5, wall: 6 }, rose: { life: 30, blind: 2, r: 20 }, garden: { r: 28, jam: 8, wind: 4.4 } };
// Signature recharge (wiki): seconds per charge of the 18 newer agents' E. Their signatures come back on a timer, not only with
// the next round (Ruse 40, Cove 30, Haunt 50, ZERO/point 50, GravNet 50, Interceptor 45, Arc Rose 45).
// Iso offline (wiki Contingency: 27.5 m (ALT FIRE 13.75 m at half speed), 5.4 s in all; Undercut: 22.5 m/s for 1.55 s = 34.9 m through terrain, 3 m radius, vulnerable + suppressed 4 s).
// The shared A18C rows (30 m at 6 m/s, r 5 m) stay for the online display, which follows the server's numbers.
const A18ISO = { speed: 27.5 / 5.4, life: 5.4, under: { v: 22.5, range: 34.9, r: 3 } };
// Waylay offline (wiki Saturate: 6 m radius, 0.6 s windup after landing, 3 s hinder; Refract: 1 s windup, 8 s window, travel 0.35-2 s by distance (2.5-50 m), 0.2 s self-blind on arrival).
const A18WAY = { satur: { r: 6, t: 1.0 }, refract: { wind: 1, window: 8, tMin: 0.35, tMax: 2, blind: 0.2 } };
const A18RC = { Clove: 40, Harbor: 30, Fade: 50, "KAY/O": 50, Deadlock: 50, Veto: 45, Vyse: 45 };
J.a18 = null; // per-agent state (stars, fuel, anchors, slides), reset by a18Reset on the pick / round reset hooks
function a18Reset() { try { a18OdEdge(false); a18RefractFx(false, false); } catch (e) {} J.medClock=0;for(const b of bots)if(b)b.gnet=null; /* GravNet nets end with the round */for(const u of [player].concat(bots,typeof allies!=="undefined"?allies:[]))if(u)u.medDecay=null; const a = J.pick; J.a18 = { starList: [], starBack: 0, stars: a === "Astra" ? 2 : 0, fuel: a === "Viper" || a === "Neon" ? A18C.fuel.max : 0, slides: 1, slideK: 0, /* wiki v9.11: one slide charge */ dtapW: 0, cloud: 0, screen: 0, pit: 0, gate: 0, gateTp: 0, mark: 0, rose: 0, xcut: 0, gear: 0, drift: 0, od: 0, evo: 0, shield: 0, duel: 0, ndyT: 0, haste: 0, stim: 0, decay: 0, decayAmt: 0, jam: 0, supp: 0 }; }
function a18Aim(dist) { const o = pEye(), d = jAim(); ray.set(o, d); ray.far = dist || 14; const h = ray.intersectObjects(solids)[0]; const t = h ? Math.max(0, h.distance - 0.5) : (dist || 14); const p = o.clone().addScaledVector(d, t); p.y = Math.max(0.05, p.y); try { const g = xFy(p.x, p.z, Math.min(p.y, o.y) + 0.1); if (Number.isFinite(g)) p.y = Math.max(0.05, g); } catch (e) {} return p; } // lands on the floor under the aim point (was left hanging in the air at the aim height: rings, pools and devices floated ~1.5 m up)
function a18Smoke(p, dur, r, c1, c2, quiet) { const m = jM(smokeGeo, xSmokeM("a18" + (a18Smoke.n = (a18Smoke.n || 0) + 1), c1, c2)); m.position.set(p.x, (p.y || 0) + 1.7, p.z); scene.add(m); J.smokes.push({ m, p: m.position, t: dur, r: xSmk(m, r) }); if (!quiet) SFX.smoke(); return m; }
function a18SmokeImpl(p, dur, r, c1, c2, quiet) { const m = jM(smokeGeo, xSmokeM("a18" + (a18SmokeImpl.n = (a18SmokeImpl.n || 0) + 1), c1, c2)); m.position.set(p.x, (p.y || 0) + 1.7, p.z); scene.add(m); J.smokes.push({ m, p: m.position, t: dur, r: xSmk(m, r) }); if (!quiet) SFX.smoke(); return m; }
// Viper Poison Cloud (showcase): a bright half dome with a petal (flower) pattern over its top. A transparent shell child of the smoke body.
function a18Petals(m) { if (!m) return m; a18VipBody(m, 1);
  try { const mat = a18Petals.mat || (a18Petals.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending, fog: false, toneMapped: false,
    vertexShader: "varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
    fragmentShader: "varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vec3 n=normalize(vP);float ang=atan(n.z,n.x);float pol=acos(clamp(n.y,-1.0,1.0));float pet=0.66+0.26*abs(sin(ang*3.0));float pet2=pet*0.56;float l1=smoothstep(0.045,0.0,abs(pol-pet));float l2=smoothstep(0.035,0.0,abs(pol-pet2));float vein=smoothstep(0.75,1.0,abs(sin(ang*9.0+pol*4.0)));float fade=smoothstep(1.42,0.35,pol);float rim=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.4);float a=(l1*0.62+l2*0.44+vein*0.14*(l1+l2)+rim*0.28*step(0.0,n.y)+0.06)*fade;vec3 c=mix(vec3(0.36,0.80,0.34),vec3(0.74,1.0,0.52),clamp(l1*0.8+l2*0.5,0.0,1.0));gl_FragColor=vec4(c,clamp(a,0.0,0.75));}" }));
    const k = new THREE.Mesh(a18Petals.geo || (a18Petals.geo = new THREE.SphereGeometry(4.04, 28, 18)), mat); k.raycast = () => {}; k.renderOrder = 5; m.add(k); m.userData.kids = (m.userData.kids || []).concat([k]);
  } catch (e) {} return m; }
function a18PetalsImpl(m) { if (!m) return m; a18VipBody(m, 1); try { const mat = a18PetalsImpl.mat || (a18PetalsImpl.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: "varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
    fragmentShader: "varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vec3 n=normalize(vP);float ang=atan(n.z,n.x);float pol=acos(clamp(n.y,-1.0,1.0));float pet=.8+.5*abs(sin(ang*3.0));float l1=smoothstep(.035,.0,abs(pol-pet));float l2=smoothstep(.03,.0,abs(pol-pet*.62));float core=smoothstep(.55,.0,pol)*.35;float rim=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.2)*.5;float a=(l1*.75+l2*.5+core+rim)*step(-.12,n.y);float rk=pow(1.0-abs(dot(normalize(vN),normalize(vV))),3.0);gl_FragColor=vec4(mix(vec3(.62,1.0,.5),vec3(.15,.95,.72),rk)*a,a);}" }));
    const k = new THREE.Mesh(new THREE.SphereGeometry(4.04, 28, 18), mat); k.raycast = () => {}; m.add(k); m.userData.kids = (m.userData.kids || []).concat([k]); } catch (e) {} return m; }
function a18SmokeEnd(m) { if (!m) return; const s = J.smokes.find((q) => q.m === m); if (s) s.t = Math.min(s.t, 0.4); else jRel(m); } // a toggled-off / spent emitter: the cloud fades out and stops blocking sight (was: the mesh went, its sight block stayed)
function a18SmokeEndImpl(m) { if (!m) return; const s = J.smokes.find((q) => q.m === m); if (s) s.t = Math.min(s.t, 0.4); else jRel(m); } // a toggled-off / spent emitter: the cloud fades out and stops blocking sight (was: the mesh went, its sight block stayed)
// Viper Toxic Screen (VALORANT: a long line of gas emitters that raises a tall thin wall of poison through terrain): a row of small clouds along the
// cast line, each on the floor under it. Was: ONE smoke sphere 15 m in radius (a 30 m ball of green that swallowed the whole site).
/* Viper gas bodies (desktop only: phones and ?flatfx keep the flat smoke / slab). The Poison Cloud / Viper's Pit dome gets a translucent swirling gas shader (spiral arms of
   noise rising round the dome axis, deep green to lime with a teal rim) and a glowing launcher core at its base that shows through the thinner centre; the Toxic Screen
   segments get a small emitter core each; Snake Bite gets an xvzZone gas volume over its pool. The sphere's sight-block record is unchanged. */
function a18VipOn() { return true; }
const XVIP = { z: [], geo: null, mat: null, pmat: null, cmat: null }, XRMT = { ep: 0 }; // XRMT.ep: round epoch, so a remote effect's end timer never touches a mesh pooled and reused after a round reset
function a18ToxMat() { const flat = () => new THREE.MeshBasicMaterial({ color: 0x1fb040, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
  try { if (!a18VipOn()) return flat();
    const u = { uT: { value: 0 } }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
      vertexShader: "varying vec3 vW;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
      fragmentShader: "uniform float uT;varying vec3 vW;varying vec2 vUv;float h(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}" +
        "void main(){float sw=sin(vW.y*0.8+uT*0.5)*0.8;vec3 p=vec3(vW.x*0.62+sw,vW.y*0.50-uT*0.32,vW.z*0.62+cos(vW.y*0.8+uT*0.45)*0.8);float g=0.55*n(p)+0.3*n(p*2.2+vec3(uT*0.18,0.,3.))+0.15*n(p*4.5);float nx=vUv.x,y=clamp(vUv.y,0.0,1.0);float side=smoothstep(0.0,0.24,nx)*(1.0-smoothstep(0.76,1.0,nx));float bot=smoothstep(0.0,0.05,y);float top=smoothstep(0.68+0.30*g,1.0,y);float a=(0.40+0.40*g)*side*(1.0-top)*bot;vec3 c=mix(vec3(0.05,0.44,0.17),vec3(0.34,0.82,0.30),clamp(g*1.15+0.05*y,0.0,1.0));c=mix(c,vec3(0.60,0.95,0.42),smoothstep(0.60,0.90,g)*0.45);gl_FragColor=vec4(c,clamp(a*0.88,0.0,0.80));}" });
    m.onBeforeRender = () => { u.uT.value = (performance.now() % 100000) / 1000; };
    return m;
  } catch (e) { return flat(); } }
// host: the smoke mesh (scale = r / 4, centre dy m above the floor) or a wall segment; kids ride the host's userData.kids so jRel strips them. Keeps the core a constant size at the floor.
function a18VipFix(host) { try { const k = host && host.userData.vcore; if (!k) return; const s = host.scale.x || 1, dy = host.userData.vdy || 0; k.scale.setScalar(1 / s); k.position.set(0, -dy / s + 0.02, 0); } catch (e) {} }
function a18VipCore(host, dy, sz) { try { if (!a18VipOn() || !host) return;
  if (!XVIP.geo) { XVIP.geo = { can: new THREE.CylinderGeometry(0.11, 0.15, 0.3, 10), orb: new THREE.SphereGeometry(0.09, 12, 8), pt: new THREE.BufferGeometry() };
    XVIP.geo.pt.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0.3, 0]), 3)); XVIP.geo.pt.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 6);
    XVIP.cmat = new THREE.MeshBasicMaterial({ color: 0x16301c, fog: false }); XVIP.omat = new THREE.MeshBasicMaterial({ color: 0x9fe65a, fog: false, toneMapped: false });
    XVIP.pmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT: { value: 0 }, uPx: { value: 520 }, uS: { value: 1 } },
      vertexShader: "uniform float uT,uPx,uS;varying float vP;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;vP=0.85+0.15*sin(uT*5.0);gl_PointSize=clamp(0.42*uS*uPx/max(0.3,-mv.z),3.0,26.0);}",
      fragmentShader: "varying float vP;void main(){vec2 q=gl_PointCoord*2.0-1.0;float d=dot(q,q);if(d>1.0)discard;float a=pow(1.0-d,2.2)*vP;gl_FragColor=vec4(vec3(0.52,0.92,0.32)*1.25,a*0.5);}" });
    XVIP.pmat.onBeforeRender = function () { this.uniforms.uT.value = (performance.now() % 100000) / 1000; };
  }
  const g = new THREE.Group(), can = new THREE.Mesh(XVIP.geo.can, XVIP.cmat), orb = new THREE.Mesh(XVIP.geo.orb, XVIP.omat), pt = new THREE.Points(XVIP.geo.pt, XVIP.pmat);
  can.position.y = 0.15; orb.position.y = 0.3; can.raycast = orb.raycast = pt.raycast = () => {}; pt.frustumCulled = false; pt.renderOrder = 6;
  g.add(can, orb, pt); g.scale.setScalar((sz || 1) * 0.82); g.userData.sz = sz || 1; host.add(g);
  host.userData.kids = (host.userData.kids || []).concat([g]); host.userData.vcore = g; host.userData.vdy = dy; a18VipFix(host);
} catch (e) {} }
function a18VipBody(m, core) { try { if (!m || !a18VipOn()) return m;
  if (!XVIP.mat) XVIP.mat = { vs: "varying vec3 vP;varying vec3 vN;varying vec3 vV;varying vec3 vRo;void main(){vP=position;vRo=(inverse(modelMatrix)*vec4(cameraPosition,1.0)).xyz;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
    fs: "uniform float uT,uOp;uniform vec3 uCore;varying vec3 vP;varying vec3 vN;varying vec3 vV;varying vec3 vRo;float h(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}" + "void main(){vec3 nn=normalize(vN),vv=normalize(vV);float edge=clamp(1.0-abs(dot(nn,vv)),0.0,1.0);vec3 q=vP*0.42;float sw=atan(q.z,q.x)+q.y*1.7-uT*0.20;float w1=n(vec3(cos(sw)*1.05,q.y*1.15-uT*0.09,sin(sw)*1.05));float w2=n(vec3(cos(sw*1.6-uT*0.14)*2.0+2.3,q.y*2.1-uT*0.05,sin(sw*1.6-uT*0.14)*2.0));float w3=n(q*3.0+vec3(0.0,-uT*0.08,0.0));float g=clamp(w1*0.68+w2*0.30+w3*0.26,0.0,1.0);float wisp=pow(clamp(w1*0.85+w2*0.55-0.42,0.0,1.0),1.6);vec3 deep=vec3(0.030,0.120,0.050);vec3 mid=vec3(0.105,0.360,0.150);vec3 lite=vec3(0.30,0.56,0.28);vec3 c=mix(deep,mid,clamp(0.18+g*1.25,0.0,1.0));c=mix(c,lite,clamp(wisp*0.62,0.0,0.62));float soft=1.0-smoothstep(0.36,1.0,edge);float bot=smoothstep(-0.98,-0.55,vP.y*0.6);float al=clamp(0.40+0.30*g,0.0,0.68)*soft*(0.82+0.18*bot);gl_FragColor=vec4(c,al*uOp);}" };
  const u = { uT: { value: 0 }, uOp: { value: 1 }, uO: { value: 1 }, uCore: { value: new THREE.Vector3(0, -1.5, 0) }, uC: { value: new THREE.Color(0x2a6e2c) }, uR: { value: new THREE.Color(0x9be05a) } }, mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, vertexShader: XVIP.mat.vs, fragmentShader: XVIP.mat.fs });
  mat.opacity = 0.6;
  mat.onBeforeRender = function () { u.uT.value = (performance.now() % 100000) / 1000; u.uOp.value = Math.min(1, Math.max(0, this.opacity / 0.6)); const s = (this.userData.host && this.userData.host.scale.x) || 1; u.uCore.value.set(0, -1.7 / s + 0.4 / s, 0); };
  mat.userData.host = m;
  const t0 = m.material;
  if (t0 && t0.userData && t0.userData.pk && t0.userData.own === m) { t0.userData.own = null; const a = JPOOL.mat[t0.userData.pk] || (JPOOL.mat[t0.userData.pk] = []); if (!a.includes(t0)) a.push(t0); }
  m.material = mat; m.renderOrder = 3;
} catch (e) {} return m; }
// Snake Bite: a low gas volume over the acid pool (xvzZone: ground-contact wall, streaks, rim, wisps), removed with the pool
function a18VipZone(x, gy, z, r, life) { try { if (!a18VipOn()) return;
  let g = null, zv = null, fx = null;
  try { g = new THREE.Group(); g.position.set(x, gy, z); scene.add(g); zv = xvzZone(g, r, { col: 0x78e03a, h: 1.5, op: 0.8, ttl: life, wisps: 26, wh: 1.2, dome: 0.9 }); if (!zv) { scene.remove(g); g = null; } } catch (e) { g = null; zv = null; }
  try { const TTL = Math.max(1, life + 0.7), T0 = dfxU.value; fx = dfxNew(TTL, x, gy + 0.5, z);
    const gd = dfxLayer(fx, "vapor3", "norm", "ground", 44, false), gl = dfxLayer(fx, "magic5", "add", "ground", 18, false), sm = dfxLayer(fx, "vapor3", "norm", "bill", 28, false), gn = dfxLayer(fx, "smoke", "norm", "bill", 10, false);
    const cG = b11C(0x55c832), cL = b11C(0x9af062), cD = b11C(0x1f5a1c);
    for (let i = 0; i < 40; i++) { const a = dfxRnd(i * 2.3 + 1) * 6.3, rr = (0.12 + 0.82 * Math.sqrt(dfxRnd(i * 1.7 + 3))) * r, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
      dfxGroundAdd(gd, px, gy + 0.045, pz, T0 + 0.02 + i * 0.01, TTL * 0.95, r * (0.20 + 0.08 * dfxRnd(i + 2)), r * (0.38 + 0.12 * dfxRnd(i * 1.3 + 5)), i % 3 === 0 ? cL[0] : cG[0], i % 3 === 0 ? cL[1] : cG[1], i % 3 === 0 ? cL[2] : cG[2], 0.24, 0.12, 0.55, 0, dfxRnd(i) * 6.3);
      if (i % 3 === 0) dfxGroundAdd(gl, px, gy + 0.055, pz, T0 + 0.04 + i * 0.02, TTL * 0.9, r * 0.16, r * 0.30, cL[0], cL[1], cL[2], 0.28, 0.14, 0.55, 0, 0); }
    for (let i = 0; i < 24; i++) { const a = dfxRnd(i * 3.1 + 2) * 6.3, rr = (0.22 + 0.72 * dfxRnd(i + 5)) * r, h = 0.12 + dfxRnd(i + 7) * 1.1, L = i % 4 === 0 ? gn : sm;
      dfxCard(L, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.05, 0.10 + dfxRnd(i + 9) * 0.12, Math.sin(a) * 0.05, T0 + 0.05 + i * 0.015, TTL * 0.92, r * (0.18 + 0.12 * dfxRnd(i + 11)), r * (0.33 + 0.16 * dfxRnd(i * 2.1 + 1)), i % 4 === 0 ? cD[0] : cG[0], i % 4 === 0 ? cD[1] : cG[1], i % 4 === 0 ? cD[2] : cG[2], i % 4 === 0 ? 0.20 : 0.28, dfxRnd(i * 5) * 6.3, 0.15, 0, 0.12, 0.80, 0.22, 1, 1, 0, 0); }
    fx.tick = function () {};
  } catch (e) { fx = null; }
  if (g || zv || fx) XVIP.z.push({ g, zv, fx, t0: performance.now(), life: life + 0.7 });
} catch (e) {} }
function a18VipClear() { try { for (const q of XVIP.z) { try { if (q.zv) q.zv.dispose(); if (q.g) scene.remove(q.g); if (q.fx) dfxEnd(q.fx); } catch (er) {} } XVIP.z.length = 0; } catch (e) {} }
{ const t0 = jTick; jTick = function (dt) { const v = t0.apply(this, arguments); try { if (XVIP.z.length) { const n = performance.now(); XVIP.z = XVIP.z.filter((q) => { if ((n - q.t0) / 1000 < q.life) return true; try { if (q.zv) q.zv.dispose(); if (q.g) scene.remove(q.g); } catch (er) {} return false; }); } } catch (e) {} return v; };
  const r0 = jRound; jRound = function () { const v = r0.apply(this, arguments); XRMT.ep++; a18VipClear(); return v; }; }
/* Remote casts of Veto / Vyse / Yoru / Waylay / Viper (offline relay and P2P; online the server fx rows draw them): the relayed copy was only a ring / gold column. These draw the same
   module effects the owner sees, at the relayed point, ended on a timer. Kill switch ?normtfx. */
function xRmtOnline() { try { return !!(NET && NET.socket && MP.st === "game"); } catch (e) { return false; } }
function xRmtLater(fn, s) { const ep = XRMT.ep; setTimeout(() => { if (ep === XRMT.ep) { try { fn(); } catch (e) {} } }, s * 1000); } // skipped after a round reset (the reset already cleared everything; pooled meshes may be reused)
function xRmtEnd(h, s) { if (h) xRmtLater(() => { if (h.end) h.end(); }, s); return h; }
function xRmtPt(u, o, d, far, p) { const e = p ? new THREE.Vector3(p.x, p.y, p.z) : mpTgt(o, d, far, 0.5).clone(); try { const g = xFy(e.x, e.z, (u.g.position.y || 0) + 0.5); if (Number.isFinite(g)) e.y = g; } catch (er) {} return e; }
function xRmtFx(u, ag, k, o, d, p) {
  const C = A18C, up = u.g.position, f = new THREE.Vector3(d.x, 0, d.z); if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize(); const yw = Math.atan2(-f.x, -f.z), me = { x: up.x, y: up.y || 0, z: up.z };
  const pt = (far) => xRmtPt(u, o, d, far, p), q = (v) => ({ x: v.x, y: v.y || 0, z: v.z });
  if (ag === "Veto") {
    if (k === "c") xRmtEnd(vtxCrosscut(q(pt(C.xcut.cast))), 12);
    else if (k === "q") vtxChokehold(q(pt(14)), 12);
    else if (k === "e") vtxInterceptor(q(pt(C.cept.place)), C.cept.r, 12);
    else vtxEvolution(me, C.evo.life, {});
  } else if (ag === "Vyse") {
    if (k === "q") vyxShear(q(pt(10)), yw, 5, C.shear.wall);
    else if (k === "x") vyxSteelGarden(me, C.garden.r, C.garden.wind + C.garden.jam);
  } else if (ag === "Yoru") {
    if (k === "c") { const a = { x: up.x + f.x * 1.6, y: up.y || 0, z: up.z + f.z * 1.6 }; yoxFakeoutSpawn(a); const h = yoxFakeoutFigure(); xRmtEnd(h, C.fakeout ? C.fakeout.life : 10); }
    else if (k === "e") xRmtEnd(yoxGatecrashAnchor(q(pt(C.gcrash.range)), 20), 20);
    else if (k === "x") yoxDriftEnter(me);
  } else if (ag === "Waylay") {
    if (k === "x") wayxConvergentPaths({ x: up.x + f.x * C.cpaths.ahead, y: up.y || 0, z: up.z + f.z * C.cpaths.ahead }, yw, { len: C.cpaths.len, w: C.cpaths.w, wind: C.cpaths.wind, life: 3 });
    else if (k === "c") { const t = pt(12); wayxSaturate({ x: up.x, y: (up.y || 0) + 1.4, z: up.z }, q(t), { flyT: A18WAY.satur.t, radius: A18WAY.satur.r }); }
    else if (k === "q") wayxLightspeed(q({ x: up.x, y: up.y || 0, z: up.z }), { x: f.x, y: 0, z: f.z }, { len: 9 });
  } else if (ag === "Viper") {
    if (k === "c") { const t = pt(12); a18AcidPool(t.x, t.y, t.z, C.snake.r, C.snake.life); a18VipZone(t.x, t.y, t.z, C.snake.r, C.snake.life); }
    else if (k === "q") { const m = a18VipBody(a18Smoke(pt(12), 12, C.pcloud.r, 0x6cc060, 0xc0f090, true), 1); xRmtLater(() => a18SmokeEnd(m), 11.5); }
    else if (k === "e") { const L = a18ToxWall({ x: up.x, y: up.y || 0, z: up.z }, yw, C.tscreen.len); xRmtLater(() => a18ToxEnd(L), 12); }
    else { const c = { x: up.x, y: up.y || 0, z: up.z }, m = a18Petals(a18Smoke(new THREE.Vector3(c.x, (() => { try { return xFy(c.x, c.z, c.y + 0.5); } catch (e) { return c.y; } })(), c.z), 12, C.pit.r * 0.2, 0x5eb454, 0xb0e880, true)), t0 = performance.now(); // Viper's Pit: 1 s channel then 5 s of spreading, as the owner's
      const ep = XRMT.ep, tk = () => { const a = (performance.now() - t0) / 1000, pg = Math.max(0, Math.min(1, (a - 1) / 5)), pr = C.pit.r * (0.2 + 0.8 * pg); if (ep !== XRMT.ep || !m.parent || a > 12) return; m.scale.setScalar(pr / 4); try { a18VipFix(m); } catch (e) {} const rec = J.smokes.find((s2) => s2.m === m); if (rec) rec.r = pr; requestAnimationFrame(tk); }; requestAnimationFrame(tk);
      xRmtLater(() => a18SmokeEnd(m), 11.5); }
  }
}
{ const f2 = mpFx; mpFx = function (u, ag, k, o, d) { let own = false; try { own = typeof k === "string" && /^[cqex]$/.test(k) && u && u !== player && u.g && o && d && (ag === "Veto" || ag === "Vyse" || ag === "Yoru" || ag === "Waylay" || ag === "Viper") && !xRmtOnline() && !/[?&]normtfx\b/.test(location.search || ""); if (own) xRmtFx(u, ag, k, o, d, arguments[6]); } catch (e) { own = false; try { xE(e); } catch (e2) {} }
    const hide = own && ((ag === "Viper" && (k === "c" || k === "q" || k === "e")) || (ag === "Vyse" && k === "q")), n = hide ? [J.zones.length, J.walls.length, J.smokes.length, J.fx.length] : null;
    const r = f2.apply(this, arguments); if (hide) { try { [J.zones, J.walls, J.smokes, J.fx].forEach((A, i) => { for (let j = n[i]; j < A.length; j++) if (A[j] && A[j].m) A[j].m.visible = false; }); } catch (e) {} } /* the relayed copy keeps its damage / sight block but not its look (orange Hot Hands pool, Blaze wall, second smoke): the module effect above is the look */ return r; }; }
function a18ToxWall(o, yw, len) { const out = [], step = 2, n = Math.max(1, Math.floor(len / step)); /* wiki: an emitter every 2 m, a 4 m tall wall */ let y = o.y || 0;
  for (let i = 0; i < n; i++) { const t = 3.6 + i * step, x = o.x - Math.sin(yw) * t, z = o.z - Math.cos(yw) * t; try { const g = xFy(x, z, y + 0.6); if (Number.isFinite(g) && Math.abs(g - y) < 2.5) y = g; } catch (e) {} const sm = a18Smoke(new THREE.Vector3(x, y, z), 3600, 2, 0x2fa85a, 0xa6f06c, i > 0); sm.visible = false; /* the 2 m sphere record is only the sight block */ out.push(sm);
    const bx = jM(a18ToxWall.geo || (a18ToxWall.geo = new THREE.BoxGeometry(2.15, 4, 0.7)), a18ToxWall.mat || (a18ToxWall.mat = a18ToxMat())); bx.position.set(x, y + 2, z); bx.rotation.y = yw; scene.add(bx); out.push(bx); a18VipCore(bx, 2, 0.8); /* wiki: a 4 m tall wall, one flat segment per emitter */ }
  return out; }
function a18ToxEnd(L) { if (Array.isArray(L)) L.forEach(a18SmokeEnd); else if (L) a18SmokeEnd(L); }
function a18Fy(p) { try { return xFy(p.x, p.z, (p.y > 0.06 ? p.y : player.y || 0) + 0.5); } catch (e) { return 0; } } // the floor under an agents-18 effect point (native maps: the nav floor near the point's / the caster's height; old maps: 0)
function a18Zone(p, life, r, rate, name, col) { const m = jM(zoneGeo, fireMat(col || 0xff5a1a, 0.55)); m.rotation.x = -Math.PI / 2; m.position.set(p.x, a18Fy(p) + 0.05, p.z); m.scale.setScalar(r / 2.5); scene.add(m); J.zones.push({ m, p: p.clone(), t: life, R: 0, r0: r, rate, name }); return m; }
// Vision walls of the agents-18 lane (wiki Fast Lane: two walls 3.5 m apart, 45 m ahead + 1.5 m behind, a Vision Blocker; Contingency blocks bullets and vision):
// the sight segment a -> a + (rx, rz) against each wall line (J.a18fx kinds wallg with fl, conting). Ignores height (all of them are taller than a player).
function a18VisBlock(a, rx, rz) { const F = J.a18fx; if (!F || !F.length) return false;
  for (const e of F) { let ax, az, bx, bz, n = 1, ox = 0, oz = 0;
    if (e.kind === "wallg" && e.fl && e.t > 0) { const d = e.fl.d, o = e.fl.o; ax = o.x - d.x * 1.5; az = o.z - d.z * 1.5; bx = o.x + d.x * 45; bz = o.z + d.z * 45; n = 2; ox = -d.z * 1.75; oz = d.x * 1.75; }
    else if (e.kind === "conting" && e.p && e.d && e.t > 0) { const hw = A18C.conting.w / 2; ax = e.p.x + e.d.z * hw; az = e.p.z - e.d.x * hw; bx = e.p.x - e.d.z * hw; bz = e.p.z + e.d.x * hw; }
    else continue;
    for (let i = 0; i < n; i++) { const sg = n === 2 ? (i ? 1 : -1) : 0, x1 = ax + ox * sg, z1 = az + oz * sg, sx = bx - ax, sz = bz - az, qx = x1 - a.x, qz = z1 - a.z, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-6) continue; const t = (qx * sz - qz * sx) / den, u = (qx * rz - qz * rx) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true; } }
  return false; }
// Waylay Refract screen look (wiki Refract_Showcase): while empowered the view edges glow with a vertical prismatic lime / violet band on both sides; while she travels
// the whole view is a bright prismatic wash (violet, cyan, lime) that ends in a yellow-green burst on arrival (the 0.2 s self-blind).
function a18RefractFx(edge, travel) { const mk = (id, css) => { let el = document.getElementById(id); if (!el) { el = document.createElement("div"); el.id = id; el.style.cssText = css; document.body.appendChild(el); } return el; };
  const e = mk("xRfEdge", "position:fixed;inset:0;pointer-events:none;z-index:6;display:none;mix-blend-mode:screen;background:linear-gradient(90deg,rgba(215,255,120,.95) 0,rgba(170,110,255,.6) 1.2%,rgba(150,255,200,.3) 2.8%,transparent 6%,transparent 94%,rgba(150,255,200,.3) 97.2%,rgba(170,110,255,.6) 98.8%,rgba(215,255,120,.95) 100%)");
  const t = mk("xRfTravel", "position:fixed;inset:0;pointer-events:none;z-index:6;display:none;mix-blend-mode:screen;background:radial-gradient(ellipse at 50% 55%,rgba(210,255,120,.65) 0,rgba(120,240,230,.55) 35%,rgba(150,90,255,.7) 75%,rgba(120,60,230,.8) 100%)");
  const d = (el, on) => { const w = on ? "block" : "none"; if (el.style.display !== w) el.style.display = w; };
  d(e, edge); d(t, travel); }
const XSVB = { g: null, load: 0 };
function xSovaBowTick() { const want = J.pick === "Sova" && J.eq && (J.eq.k === "q" || J.eq.k === "e") && J.eq.st !== "rec" && running && player && player.hp > 0;
  if (!want) { if (XSVB.g && XSVB.g.visible) XSVB.g.visible = false; return; }
  if (!XSVB.g) { if (XSVB.load) return; XSVB.load = 1; try { xvLoad("agents/sova").then((gl) => { const m = xAfBowMesh(gl); if (!m.children.length) { XSVB.load = 2; return; } const s = 0.62 / (m.userData.size || 0.62); m.scale.setScalar(s); m.traverse((x) => { if (x.isMesh) { x.frustumCulled = false; x.renderOrder = 20; x.castShadow = false; x.raycast = () => {}; x.material = [].concat(x.material).map((q) => { q = q.clone(); q.depthTest = false; return q; }); if (x.material.length === 1) x.material = x.material[0]; } }); const g = new THREE.Group(); m.rotation.set(0, 1.45, 0); g.add(m); g.rotation.set(0, 0, -0.95); g.position.set(0.16, -0.26, -0.72); g.visible = false; camera.add(g); if (!camera.parent) scene.add(camera); XSVB.g = g; }).catch(() => { XSVB.load = 2; }); } catch (e) { XSVB.load = 2; } return; }
  if (!XSVB.g.visible) XSVB.g.visible = true; }
const xSovaBowJ = jTick; jTick = function (dt) { xSovaBowJ(dt); try { xSovaBowTick(); } catch (e) {} };
// Neon Overdrive weapon HUD (wiki Overdrive: 40 rounds, infinite reserve, replaces the gun): the ammo block reads OVERDRIVE and the rounds left while the ult is active.
function a18OdHud() { const A = J.a18; if (!A || !(A.od > 0) || J.pick !== "Neon") return; const q = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
  const rel = A.odRel > performance.now() / 1000; q("xWn", "Overdrive"); q("xMag", rel ? "…" : String(A.odAmmo === undefined ? 40 : A.odAmmo)); q("xRs", "∞"); }
const a18OdU0 = xHud; xHud = function () { const r = a18OdU0.apply(this, arguments); try { a18OdHud(); } catch (e) {} return r; };
// Neon Overdrive screen look (wiki Overdrive_Showcase: the whole view is framed by crackling blue-white lightning bars down both edges and a blue rim glow while the ult is active).
function a18OdEdge(on) { let el = document.getElementById("xOdEdge"); if (!on) { if (el && el.style.display !== "none") el.style.display = "none"; return; }
  if (!el) { el = document.createElement("div"); el.id = "xOdEdge"; el.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:6;box-shadow:inset 0 0 70px 8px rgba(70,160,255,.75),inset 0 0 14px 2px rgba(235,250,170,.85);background:linear-gradient(90deg,rgba(190,245,255,1) 0,rgba(255,255,170,.8) 0.8%,rgba(90,170,255,.55) 2.2%,transparent 5.5%,transparent 94.5%,rgba(90,170,255,.55) 97.8%,rgba(255,255,170,.8) 99.2%,rgba(190,245,255,1) 100%);mix-blend-mode:screen"; document.body.appendChild(el); }
  el.style.display = "block"; el.style.opacity = (0.72 + 0.28 * Math.sin(performance.now() / 23)).toFixed(2); }
function a18Fx(o) { if (typeof o.t !== "number") o.t = 1e9; /* age / life lanes (Armageddon chain, quake / acid fx, flares) end on their own clock; t -= dt on undefined made NaN */ (J.a18fx = J.a18fx || []).push(o); return o; }
// round reset: nothing in the agents-18 fx lane outlives the round (an Aftershock / Armageddon fireball that went off just
// before the round ended, a pending boom / pulse that would still hit in the next buy phase). Removes every mesh an entry
// holds and ends bound fx modules without their end-of-life callbacks (those can detonate); bots' own models are never
// stored here (tg is the unit, not its mesh).
function a18FxClear() { const F = J.a18fx; if (!F || !F.length) return;
  for (const e of F) { try { if (e.jx && e.jx.end) e.jx.end(); } catch (er) {}
    try { if (e.kind === "armagchain") { a18ArmagFree(e.grp); e.grp = null; } else if (e.kind === "acidfx" && !e.dead) a18AcidFree(e); } catch (er) {} /* the lanes' own frees (holder objects, disposals) */
    for (const k in e) { const v = e[k]; try { if (v && v.isObject3D) jRel(v); else if (Array.isArray(v)) for (const it of v) if (it && it.m && it.m.isObject3D) jRel(it.m); } catch (er) {} } }
  F.length = 0; }
function xOdShoot() { // Neon Overdrive: hitscan lightning beam (wiki: 40 rounds, 20/s, 18 dmg to 20 m falling to 10 by 43 m, head x3, legs x0.85, pierces agents, stops at terrain, refills energy per kill)
  try { const A = J.a18; if (!A) return; const now = performance.now() / 1000;
    if (A.odRel > now) return; if (A.odRel && A.odRel <= now) { A.odRel = 0; A.odAmmo = 40; }
    if (A.odAmmo === undefined) A.odAmmo = 40; if (A.odAmmo <= 0) { A.odRel = now + 0.5 + 0.05 * 40; return; }
    A.odAmmo--; fcd = 0.05; since = 0; kick = 0.3; SFX.gun("Spectre");
    ray.setFromCamera(XC0, camera); const o = ray.ray.origin.clone(), dir = ray.ray.direction.clone(); ray.far = 300;
    XWH.length = 0; ray.intersectObjects(solids, true, XWH); const wall = XWH.length ? XWH[0].distance : 120;
    const tg = []; for (const b of bots) if (b.alive && !b.fog) { tg.push(b.body); tg.push(b.head); }
    const hs = []; ray.far = wall; ray.intersectObjects(tg, true, hs); ray.far = 200; const seen = new Set();
    for (const h of hs) { const b = h.object.userData.bot; if (!b || seen.has(b)) continue; seen.add(b); const hd = !!h.object.userData.head, leg = !hd && b.g && h.point.y - b.g.position.y < 0.9;
      const base = h.distance <= 20 ? 18 : h.distance >= 43 ? 10 : 18 - 8 * (h.distance - 20) / 23, dmg = Math.round(base * (hd ? 3 : leg ? 0.85 : 1));
      xHS = hd; xHLeg = leg; hurt(b, dmg); vmHit(h.point, dmg, hd, b.hp <= 0.001, b, hd ? "head" : leg ? "legs" : "body"); if (b.hp <= 0.001) { A.fuel = C_FUEL_MAX(); kill(b, hd); } else flash(b); }
    try { let o = null, hf = false; try { if (typeof xOdBeamFrom === "function") o = xOdBeamFrom(dir); } catch (e) {} if (o) hf = true; else { const e0 = pEye(); o = { x: e0.x + dir.x * 0.6, y: e0.y - 0.25 + dir.y * 0.6, z: e0.z + dir.z * 0.6 }; } neoxOverdriveBeam(o, dir, Math.min(wall, 60), hf); } catch (e) {} // the beam leaves the Overdrive hand (xOdBeamFrom), not the gun muzzle
    updHud(); } catch (e) { try { xE(e); } catch (e2) {} } }
function C_FUEL_MAX() { return A18C.fuel.max; }
// ---- Device recall (offline; wiki Turret / Alarmbot / Spycam / Trademark / Rendezvous / Trapwire): pressing a spent ability's key picks the placed device up.
// Turret, Alarmbot, Spycam: 20 s before the charge returns (45 s when destroyed); Trademark, Rendezvous 30 s; Trapwire returns at once. Spycam: aim at it within 8 m.
const XRCL = { k: {} }; // key -> seconds until the recalled charge returns
function xRcTick(dt) { try { for (const k in XRCL.k) { XRCL.k[k] -= dt; if (XRCL.k[k] <= 0) { delete XRCL.k[k]; if (J[k] < 1) { J[k] = 1; say("Ability ready", 700); } } } } catch (e) {} }
function xRcAimed(p, maxd, cos) { const e = pEye(), d = jAim(), vx = p.x - e.x, vy = (p.y || 0) - e.y, vz = p.z - e.z, L = Math.hypot(vx, vy, vz) || 1; return L <= maxd && (vx * d.x + vy * d.y + vz * d.z) / L >= cos; }
function xRecall(code) {
  try { if (!/^Key[CQEX]$/.test(code) || !running || player.hp <= 0 || J.dr) return false; const k = code[3].toLowerCase(), a = J.pick; const done = (msg, cd) => { say(msg, 800); blip(420, 0.12, "triangle", 0.12); if (cd) XRCL.k[k] = cd; return true; };
    if (a === "Killjoy") { if (k === "q" && J.q < 1 && J.ab) { okRm(J.ab); J.ab = null; return done("Alarmbot recalled · 20 s", 20); } if (k === "e" && J.e < 1 && J.tur) { okRm(J.tur); J.tur = null; return done("Turret recalled · 20 s", 20); } }
    if (a === "Chamber") { if (k === "c" && J.c < 1 && BC.tm.length) { const t = BC.tm.pop(); scene.remove(t.m); return done("Trademark recalled · 30 s", 30); }
      if (k === "e" && BC.an && !BC.rdv && Math.hypot(player.x - BC.an.x, player.z - BC.an.z) > XPAR2.rdv) { scene.remove(BC.an.m); BC.an = null; J.e = 0; return done("Rendezvous recalled · 30 s", 30); } }
    if (a === "Cypher") { if (k === "c" && J.c < 2 && BC.cw.length) { let best = null, bd = 1e9; for (const W of BC.cw) { if (W.own) continue; const d = Math.min(Math.hypot(W.a.x - player.x, W.a.z - player.z), Math.hypot(W.b.x - player.x, W.b.z - player.z)); if (d < bd) { bd = d; best = W; } } if (best && bd < 6 && !best.trip) { cyRm(best); BC.cw.splice(BC.cw.indexOf(best), 1); J.c++; return done("Trapwire picked up", 0); } }
      if (k === "e" && BC.cam && !BC.cv && xRcAimed(BC.cam.p, 8, 0.97)) { scene.remove(BC.cam.m); BC.cam = null; J.e = 0; return done("Spycam recalled · 20 s", 20); } }
  } catch (e) { try { xE(e); } catch (e2) {} } return false; }
function hushLaunch(A, k, from, dir) { // live steerable Hush projectile: re-press Q / E in flight to re-aim its velocity
  const C = A18C, w = k === "q" ? C.flashb.delay : C.displ.delay, sp = 22, p = new THREE.Vector3(from.x, from.y, from.z), v = new THREE.Vector3(dir.x, dir.y, dir.z).normalize().multiplyScalar(sp);
  let m = null; try { m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: k === "q" ? 0xfff2c8 : 0xe82ac8 })); m.position.copy(p); scene.add(m); } catch (e) {}
  const pop = k === "q" ? () => { a18Blind(p, C.flashb.blind, "kayo"); } : () => { for (const b of a18BotsIn(p, C.displ.r)) { const d = [p.x - b.g.position.x, p.z - b.g.position.z], l = Math.hypot(d[0], d[1]) || 1; b.g.position.x += d[0] / l * Math.min(l, C.displ.pull); b.g.position.z += d[1] / l * Math.min(l, C.displ.pull); xConcuss(b, C.displ.concuss); } };
  const e = { kind: "hushfly", k, p, v, m, t: w, pop }; if (A) { A.hushFl = A.hushFl || {}; A.hushFl[k] = e; } a18Fx(e);
}
function hushFire(k, from, p) { // a thrown / released Flashbulb (flash) or Displacement (pull + concuss): live steerable projectile
  const C = A18C, dir = new THREE.Vector3(p.x - from.x, p.y - from.y, p.z - from.z); if (dir.lengthSq() < 1e-6) dir.set(-Math.sin(yaw), 0, -Math.cos(yaw)); dir.normalize();
  if (k === "q") { try { hushxFlashbulb(from, { x: p.x, y: p.y + 1.4, z: p.z }, { flyT: Math.min(0.45, C.flashb.delay) }); } catch (e) {} hushLaunch(J.a18, "q", from, dir); }
  else { try { hushxDisplacement(from, { x: p.x, y: p.y, z: p.z }, { delay: C.displ.delay }); } catch (e) {} hushLaunch(J.a18, "e", from, dir); } }
function hushPrep(A, k) { try { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshBasicMaterial({ color: k === "q" ? 0xfff2c8 : 0xe82ac8 })); scene.add(m); A.hov = { k, t: 8, m }; say((k === "q" ? "Flashbulb" : "Displacement") + " prepared · press " + k.toUpperCase() + " to send it to the crosshair", 1400); } catch (e) {} }
function hushRelease(A) { const h = A.hov; if (!h) return; A.hov = null; const from = h.m.position.clone(); scene.remove(h.m); hushFire(h.k, { x: from.x, y: from.y, z: from.z }, a18Aim(40)); }
function hushHoverTick(A, dt) { const h = A.hov; if (!h) return; if ((h.t -= dt) <= 0 || player.hp <= 0) { scene.remove(h.m); A.hov = null; return; } const e = pEye(), s = h.k === "q" ? -0.55 : 0.55; h.m.position.set(e.x + Math.cos(yaw) * s - Math.sin(yaw) * 0.45, e.y - 0.25 + Math.sin(performance.now() / 300) * 0.03, e.z - Math.sin(yaw) * s - Math.cos(yaw) * 0.45); }
const XHTK = { m: [], on: 0 };
function hushTkTick() { // Telekinesis: dropped guns and the Spike within 37 m glow pink through walls
  try { const want = J.pick === "Hush" && player && player.hp > 0 && running; let n = 0;
    if (want) { const items = XD.L.map((d) => [d.x, d.y || 0, d.z]); const s = typeof FV !== "undefined" && FV.sp; if (s && s.st === "drop") items.push([s.x, 0.4, s.z]);
      for (const it of items) { if (Math.hypot(it[0] - player.x, it[2] - player.z) > 37) continue; let m = XHTK.m[n]; if (!m) { m = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 20), new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: 0.85, depthTest: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 999; scene.add(m); XHTK.m[n] = m; } m.visible = true; m.position.set(it[0], it[1] + 0.12, it[2]); m.scale.setScalar(1 + 0.15 * Math.sin(performance.now() / 250)); n++; } }
    for (let i = n; i < XHTK.m.length; i++) XHTK.m[i].visible = false; } catch (e) {} }
// vs-abilanim (Jeff 2026-12-11 "Neon's sliding also doesnt actually slide"): the slide was a constant-speed 7 m shove at standing
// height that stopped dead (dashStep zeroes the velocity), so it read as a teleport-dash, not a slide. VALORANT (valorant.fandom.com/
// wiki/High_Gear: slide 0.6 s, ~7 m, "Neon will reduce herself to crouch height during the slide", forward / sideways only since
// v9.07, crouch-walk accuracy since v9.11): now a constant DECELERATION from 16.6 m/s down to run speed (6.75 m/s) over the same
// 7 m / 0.6 s (v^2 falls linearly with distance), crouched for the whole slide (the motor's duck: eye 1.6 -> 1.15 m, crouch accuracy),
// and the exit speed is carried into the run (the motor then settles it to the gun's run speed). Server agents18 slide18 = the same
// profile (prediction stays in lockstep); backward input slides forward.
var XSLD = { L: 7, T: 0.6, v1: 6.75 };
function xSlideProf(D) { if (!D) return D; D.sl = 1; D.L = D.left; D.v1 = XSLD.v1; D.v0 = 2 * D.L / XSLD.T - D.v1; D.v = D.v0; return D; }
function xSlideV(D) { if (!D || !D.sl) return; const x = Math.max(0, Math.min(1, 1 - D.left / D.L)); D.v = Math.sqrt(Math.max(D.v1 * D.v1, D.v0 * D.v0 - (D.v0 * D.v0 - D.v1 * D.v1) * x)); }
function xSlideEnd(P, D) { if (!P || !D || !D.sl) return; P.vx = D.dx * D.v1; P.vz = D.dz * D.v1; }
function xSlideKeys() { const dk = jDashKeys(); let f = Math.max(0, dk.f), s = dk.s; if (!f && !s) f = 1; return { f, s }; }
function xNeonSlide() { // High Gear ALT FIRE: slide 7 m over 0.6 s, one charge, ends High Gear (wiki)
  try { const A = J.a18; if (J.pick !== "Neon" || !A || !(A.gear > 0) || J.dash || player.hp <= 0 || !running) return false;
    const net = typeof NET !== "undefined" && NET && NET.socket && MP.st === "game"; const dk = xSlideKeys();
    if (net) { if (!(NET.hasteK > 1.3)) return false; netSend({ t: "ab", k: "e", alt: true, f: dk.f, s: dk.s }); J.dash = xSlideProf(window.ValorantFeel.dash(dk.f, dk.s, yaw, XSLD.L, XSLD.T)); A.gear = 0; try { xSlideFx(); } catch (e) {} return true; }
    if (!(A.slides > 0)) return false; if (!xBpOn()) A.slides--; A.gear = 0; J.dash = xSlideProf(window.ValorantFeel.dash(dk.f, dk.s, yaw, XSLD.L, XSLD.T)); SFX.ab("dash"); try { xSlideFx(); } catch (e) {} return true; } catch (e) { return false; } }
// Slide trail (own procedural look; ref valorant.fandom.com/wiki/High_Gear "Cast"/"Activation" stills + patch v12.09 "VFX to
// more clearly communicate the direction and origin of her slide"): a blue-white electric streak pair traced on the floor behind
// the feet, a few cyan sparks and low pale dust puffs kicked up for the 0.6 s, everything gone 0.5 s after the slide ends.
// Pooled meshes (2 ribbons of 10 segments + 8 puffs), additive, no shadows, no full-screen pass.
var XSFX = { pool: null, on: null, err: null };
function xSlideFxPool() { if (XSFX.pool) return XSFX.pool; const g = new THREE.Group(); g.name = "xslide-fx";
  const seg = new THREE.PlaneGeometry(1, 1); seg.rotateX(-Math.PI / 2); const puffG = new THREE.SphereGeometry(1, 8, 6);
  const mk = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const segs = []; for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(seg, mk(i % 2 ? 0x9ff4ff : 0x3fb8ff, 0)); m.visible = false; m.renderOrder = 4; m.raycast = () => {}; g.add(m); segs.push({ m, a: 9, life: 0.5 }); }
  const puffs = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(puffG, new THREE.MeshBasicMaterial({ color: 0xcdc3b2, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 3; m.raycast = () => {}; g.add(m); puffs.push({ m, a: 9, v: [0, 0, 0] }); }
  return (XSFX.pool = { g, segs, puffs, si: 0, pi: 0 }); }
// start the trail behind a slider: getPos() -> {x, y, z} feet, dir {dx, dz}
function xSlideTrail(getPos, D) { try { const P = xSlideFxPool(); if (P.g.parent !== scene) scene.add(P.g); XSFX.on = { getPos, D, t: 0, last: null, side: 0 }; return XSFX.on; } catch (e) { XSFX.err = String(e); return null; } }
function xSlideFx() { return xSlideTrail(() => ({ x: player.x, y: Number.isFinite(player.y) ? player.y : 0, z: player.z }), J.dash); }
function xSlideFxTick(dt) { const P = XSFX.pool; if (!P) return; const S = XSFX.on;
  if (S) { S.t += dt; let p = null; try { p = S.getPos(); } catch (e) {} const run = S.t < 0.62;
    if (p && run) { const dx = S.D ? S.D.dx : 0, dz = S.D ? S.D.dz : -1, nx = -dz, nz = dx;
      if (S.last && Math.hypot(p.x - S.last.x, p.z - S.last.z) > 0.32) { // two jittered streaks 0.18 m either side of the path
        for (const sd of [-1, 1]) { const s = P.segs[P.si = (P.si + 1) % P.segs.length], j = (Math.random() - 0.5) * 0.12, o = 0.18 * sd + j, L = Math.hypot(p.x - S.last.x, p.z - S.last.z);
          s.m.position.set((p.x + S.last.x) / 2 + nx * o, Math.max(p.y, S.last.y) + 0.04, (p.z + S.last.z) / 2 + nz * o); s.m.rotation.set(0, Math.atan2(dx, dz), (Math.random() - 0.5) * 0.5);
          s.m.scale.set(0.045 + Math.random() * 0.03, 1, L * 1.15); s.a = 0; s.life = 0.45 + Math.random() * 0.15; s.m.visible = true; }
        const u = P.puffs[P.pi = (P.pi + 1) % P.puffs.length]; u.m.position.set(p.x - dx * 0.4 + nx * (Math.random() - 0.5) * 0.5, p.y + 0.12, p.z - dz * 0.4 + nz * (Math.random() - 0.5) * 0.5);
        u.v = [nx * (Math.random() - 0.5) * 1.2 - dx * 0.8, 0.5 + Math.random() * 0.4, nz * (Math.random() - 0.5) * 1.2 - dz * 0.8]; u.a = 0; u.m.visible = true;
        S.last = { x: p.x, y: p.y, z: p.z }; }
      else if (!S.last) S.last = { x: p.x, y: p.y, z: p.z }; }
    if (!run) XSFX.on = null; }
  let live = 0;
  for (const s of P.segs) { if (!s.m.visible) continue; s.a += dt; const k = 1 - s.a / s.life; if (k <= 0) { s.m.visible = false; continue; } live++; s.m.material.opacity = 0.85 * k * (0.75 + 0.25 * Math.sin(s.a * 60)); }
  for (const u of P.puffs) { if (!u.m.visible) continue; u.a += dt; const k = 1 - u.a / 0.8; if (k <= 0) { u.m.visible = false; continue; } live++; u.m.position.x += u.v[0] * dt; u.m.position.y += u.v[1] * dt; u.m.position.z += u.v[2] * dt; u.v[1] *= 0.92;
    u.m.scale.setScalar(0.14 + 0.45 * (1 - k)); u.m.material.opacity = 0.22 * k; }
  if (!live && !XSFX.on && P.g.parent) P.g.parent.remove(P.g); }
if (typeof a18Tick === "function") { const t0 = a18Tick; a18Tick = function (dt) { const r = t0.apply(this, arguments); try { xSlideFxTick(dt); } catch (e) { XSFX.err = String(e); } return r; }; }

function xHasteK() { try { if (typeof NET !== "undefined" && NET && NET.socket && MP.st === "game") return NET.hasteK || 1; const A = J.a18; if (!A || !A18SET.has(J.pick)) return 1; return A.gear > 0 || A.od > 0 ? 1.35 : A.haste > 0 ? 1.1 : 1; } catch (e) { return 1; } }
function a18Deafen(sec) { try { if (typeof ac === "undefined" || !ac || typeof master === "undefined" || !master) return; const t = ac.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(0.0001, t); master.gain.setValueAtTime(S.muted ? 0 : S.vol / 100, t + sec); } catch (e) {} }/* Bassquake deafen: the mix ducks for the duration (wiki: deafened) */
// A thrown agents-18 projectile without its own fx module (Tejo's drone / Special Delivery, KAY/O's FLASH/drive and ZERO/point ...): the orb now
// FLIES from the hand to its point over the fuse (it used to sit at the target from the first frame) and bursts into a ground pulse when it goes off.
function a18Orb(p, delay, fn, hide, fly) {
  try { const b14h = (typeof b14KayoOrb === "function" ? b14KayoOrb(p, delay, fn, hide, fly) : null); if (b14h) return b14h; } catch (e) { dfxErr(e); } const m = jM(orbGeo, xAdd("a18orb" + (a18Fx.n = (a18Fx.n || 0) + 1), 0xfff6e8, 1)); let from = null; if (!hide || (fly && fly.move)) { try { const f = jAim(); from = pEye().clone().addScaledVector(f, 0.9); from.y -= 0.25; } catch (e) { from = null; } } /* fly: a module orb handle with move(): it travels the same path (Seize / Haunt used to hang at the caster's head, the camera inside it) */ if (fly && fly.move && from) { try { fly.move(from.x, from.y, from.z); } catch (e) {} } m.position.copy(from || p); if (from) m.scale.setScalar(0.6); scene.add(m); if (hide) m.visible = false;
  let to2 = p.clone(), dl2 = delay; if (from && typeof J !== "undefined" && J.abAlt && !(arguments[5] && arguments[5].noAlt)) { to2 = from.clone().lerp(p, 0.55); dl2 = delay * 0.6; } // ALT FIRE: underhand, shorter throw
  a18Fx({ m, t: dl2, T: Math.max(0.05, dl2), from, to: to2, phys: !!from, bounces: 1, fly: fly && fly.move ? fly : null, pop: () => { fn(); if (!hide) { try { const r = a18Ring(p, 2.6, 0xfff1d0, 0.85); a18Fx({ kind: "burst", m: r, t: 0.35 }); } catch (e) {} } } }); }
function a18Seen(P, r, dy) { const e = new RV(P.x, (P.y || 0) + 1.6, P.z), out = []; for (const t of a18BotsIn(new THREE.Vector3(P.x, 0, P.z), r, dy)) { const q = t.g.position; if (los(e, new RV(q.x, (q.y || 0) + 1, q.z))) out.push(t); } return out; } /* wiki Prowler / Wingman: chases the first enemy it SEES (a wall blocks the pick, no through-wall hunting) */
function a18UnderFloor(x, z, y) {
  try { if (typeof nmActive === "function" && nmActive() && typeof xFy === "function") { const g = xFy(x, z, y + 0.45); if (Number.isFinite(g)) return g; } } catch (e) {}
  try { if (typeof groundAt === "function") { const g = groundAt(x, z, 0.05, y - 0.05); if (Number.isFinite(g)) return g; } } catch (e) {}
  return y;
}
function a18UnderPath(P, d, U) { /* Undercut ground path: 0.25 m samples, ground snap, climb only steps <= 0.45 m */
  let dx = d.x, dz = d.z, l = Math.hypot(dx, dz);
  if (l < 1e-4) { dx = -Math.sin(typeof yaw === "number" ? yaw : 0); dz = -Math.cos(typeof yaw === "number" ? yaw : 0); l = Math.hypot(dx, dz) || 1; }
  dx /= l; dz /= l;
  const step = 0.25, n = Math.ceil(U.range / step);
  let y = a18UnderFloor(P.x, P.z, P.y || 0);
  const ys = [y];
  for (let i = 1; i <= n; i++) {
    const s = Math.min(U.range, i * step), x = P.x + dx * s, z = P.z + dz * s;
    let g = a18UnderFloor(x, z, y);
    if (!Number.isFinite(g) || g > y + 0.45 + 1e-6) g = y; /* a wall top / floor above the 0.45 m step is not climbed */
    y = g; ys.push(y);
  }
  return { dx, dz, ys, step, yAt: (s) => ys[Math.max(0, Math.min(ys.length - 1, Math.round(s / step)))] || 0 };
}
function a18BotsIn(p, r, dy) { const out = [], py = p.y > 0.06 ? p.y : (player.y || 0); /* callers that pass a flat (x, 0, z) point mean "around the caster": on a native map (floor at y 4-12) the height test against 0 never passed, so Prowler, Wingman, Annihilation and Viper's Pit found no one */ for (const b of bots) if (b.alive && Math.hypot(b.g.position.x - p.x, b.g.position.z - p.z) < r && Math.abs(b.g.position.y - py) < (dy || 4)) out.push(b); return out; }
function a18StripBots(p, d, dist, w) { const out = []; for (const b of bots) if (b.alive) { const q = [b.g.position.x - p.x, b.g.position.z - p.z], f = q[0] * d.x + q[1] * d.z, s = q[0] * -d.z + q[1] * d.x; if (f > 0 && f < dist && Math.abs(s) < w / 2) out.push(b); } return out; }
function a18Blind(p, bl) { p = p.clone(); p.y += 1.3; /* the pop is head-high over the floor point a18Aim gives */ xFlashBots(p, bl); const e = pEyeTo(PE_V), v = p.clone().sub(e), l = v.length() || 0.01; if (player.hp > 0 && l < 30 && v.dot(jAim()) / l > 0.5 && los(e, p)) xFlashPlayer(p, bl); }
function a18Ring(p, r, col, op) { try { if (typeof J !== "undefined" && J && J.pick === "Tejo" && col === 0xff6a3a && typeof b14TejoArmagBoom === "function") { const mh = new THREE.Mesh(ringGeo, fireMat(0xff6a3a, 0)); mh.visible = false; mh.position.set(p.x, a18Fy(p) + 0.06, p.z); mh.scale.setScalar(0.001); return mh; } } catch (e) {} const m = new THREE.Mesh(ringGeo, fireMat(col || 0xff9a3a, op == null ? 0.9 : op)); m.rotation.x = -Math.PI / 2; m.position.set(p.x, a18Fy(p) + 0.06, p.z); m.scale.setScalar(r); scene.add(m); return m; }
// Tactical-map targeting for Astra (Astral Form) and Tejo (Guided Salvo / Armageddon). The real kits place
// stars, salvos and the Armageddon origin from an overhead tactical view (wiki.playvalorant.com Astra "placed
// through the Astral Form map", Tejo "select target locations on a tactical map", fetched 2026-11-03), so these
// casts open the shared xTac overlay (work/ability_target_runtime.js) instead of throwing from the hand.
// Online the picked points ride the cast message as m.p (server human-only branches); offline they cast locally.
const A18TAC = { mode: null, arm: "e", wall: null, pts: null };
// A trusted-server cast request ('ab') wired into the ABILITY ANIM confirm pipeline (XABC / xAbcAo): the
// request's seq entry is marked answerable (el=1, not yet animated), and when the kit looks ready the
// first-person quick cast starts at once (the same optimistic gesture the legacy agents get; xAbcAo cuts it
// when the server refuses), otherwise the server's 'ao' answer starts it late. Was: a18 presses sent the
// request bare and returned before the ability-anim key wrapper could run, so the entry stayed "animated by
// its own path" and the confirmed cast's first-person animation never played online. Mechanics stay the
// server's; this only drives the local gesture and the refusal feedback.
function a18WingPlant(P) { // wiki Wingman: an attacking Gekko holding the Spike aims at a site and sends Wingman to plant it (the Spike's own 4 s, run on fSpike's carry branch via sp.wpl)
  a18WingPlant.jx = null;
  try {
    const sp = mode === "five" && xFvOK && FV.sp; if (!sp || sp.st !== "carry" || sp.c !== player || !FV.atk || sp.wpl) return false;
    const o = pEye(), d = jAim(); let best = 0.9, goal = null;
    for (const k of Object.keys(SITES)) { const x = SITES[k][0], z = SITES[k][1]; if (!inSite({ x, z })) continue; const vx = x - o.x, vy = (P.y || 0) - o.y, vz = z - o.z, l = Math.hypot(vx, vy, vz) || 1, c = Math.hypot(P.x - x, P.z - z) < 4 ? 1 : l > 70 ? -2 : (vx * d.x + vy * d.y + vz * d.z) / l; if (c >= best) { best = c; goal = { x, z }; } }
    if (!goal) return false;
    const w = { c: player, arr: false, age: 0, p: { x: goal.x, y: P.y || 0, z: goal.z } }; sp.wpl = w;
    const tg = { alive: true, g: { position: new THREE.Vector3(goal.x, P.y || 0, goal.z) } }; let jx = null; try { jx = gkxWingman(P.x, P.y || 0, P.z, Math.atan2(goal.x - P.x, goal.z - P.z)); } catch (er) {}
    a18Fx({ kind: "seeker", wing: 1, hp: 60, p: new THREE.Vector3(P.x, (P.y || 0) + 1, P.z), jx, jy: P.y || 0, tg, t: 14, sp: 6.3, arrive: () => { if (FV.sp === sp && sp.wpl === w) w.arr = true; } });
    say("Wingman · running to the site", 900); a18WingPlant.jx = jx; return true;
  } catch (er) { return false; }
}
function a18CastReq(k, fk) {
  const m = { t: "ab", k }; if (fk) m.fk = fk;
  const alt = !!(J.abAlt || (typeof mpAltHeld !== "undefined" && mpAltHeld)); /* ALT FIRE held: heal M-pulse, slow Contingency, single Lightspeed dash, silent Fakeout echo, KAY/O slow flash */
  if (J.pick === "Waylay" && k === "q") { const dk = jDashKeys(); m.f = dk.f; m.s = dk.s; m.r = +dk.r.toFixed(4); if (alt) m.alt = true; }
  else if ((J.pick === "Miks" && k === "c") || (J.pick === "Iso" && k === "c") || (J.pick === "Yoru" && k === "c") || (J.pick === "Neon" && k === "e") || (J.pick === "KAY/O" && k === "q")) { if (alt) m.alt = true; }
  if (J.pick === "Hush" && (k === "q" || k === "e") && alt) { m.alt = true; NET.hushHov = { k, t: performance.now() + 8000 }; }
  if (J.pick === "Hush" && k === "x") NET.suspT = performance.now() + 2400;
  netSend(m);
  try {
    const s = typeof XABA !== "undefined" && XABA.sent; if (typeof XABA !== "undefined") XABA.sent = null;
    if (!s || s.k !== k || typeof XABC === "undefined") return;
    const p = XABC.pend.find((x) => x.n === s.n); if (p) { p.el = 1; p.a = 0; }
    if (typeof xAbaReady === "function" && typeof xAbaQuick === "function" && xAbaReady(k)) { xAbaQuick(k, p); XABC.n.press++; }
  } catch (e) {}
}
// Map-placed casts (Astra stars / activations, Tejo salvo / Armageddon): the server gates the points, so no
// optimistic gesture - the entry is marked answerable and the 'ao' answer starts the cast late (or says why
// it was refused). k outside cqex (Astra's "s" star placement) keeps its own look: no first-person cast.
function a18TacSend(k, p) { if (NET.socket && MP.st === "game" && (MP.m5 || NET.tab)) { const m = { t: "ab", k }; if (p) m.p = p; netSend(m); try { const s = typeof XABA !== "undefined" && XABA.sent; if (typeof XABA !== "undefined") XABA.sent = null; if (s && s.k === k && typeof XABC !== "undefined" && "cqex".includes(k)) { const q = XABC.pend.find((x) => x.n === s.n); if (q) { q.el = 1; q.a = 0; } } } catch (e) {} } else a18TacLocal(k, p); }
// Ruse (wiki): a tactical-map smoke, radius 4, 1 s windup, 14 s alive / 6 s cast dead (the dead smoke is darker). One shared
// builder for the map path (a18TacLocal) and the crosshair fallback (a18Key); the caller owns the charge.
function a18Ruse(pts, dead, n) { const C = A18C; n = Math.max(1, Math.min(n || 1, Math.floor(pts.length / 2)));
  for (let i = 0; i < n; i++) { const x = Math.max(-200, Math.min(200, pts[i * 2])), z = Math.max(-200, Math.min(200, pts[i * 2 + 1])); let gy = 0; try { gy = groundAt(x, z, 0.3, (player && player.y) || 3); } catch (e) {}
    const q = new THREE.Vector3(x, Number.isFinite(gy) ? gy : ((player && player.y) || 0), z), life = dead ? C.ruse.deadLife : C.ruse.life;
    a18Orb(q, C.ruse.wind, () => { const sm = a18Smoke(q, life, C.ruse.r, dead ? 0x6a5a86 : 0xd8b8e8, dead ? 0x40344f : 0x8a6fd0); /* wiki: the map cast throws nothing, the dome swells up in place (hide = no flying orb); the plain smoke mesh stays only as the sight block / fallback look */ try { const h = cvxRuse({ x: q.x, y: q.y, z: q.z }, C.ruse.r, life, dead); if (h && sm) sm.visible = false; } catch (e) {} }, true); } }
function a18TacLocal(k, p) { // offline mirror of the server's m.p casts
  const A = J.a18, C = A18C;
  const fp = () => { try { if ("cqex".includes(k) && typeof xAbaQuick === "function") xAbaQuick(k); } catch (e) {} }; // map-confirmed cast: play the first-person gesture after the map beat, like the online 'ao' answer
  if (J.pick === "Clove" && k === "e") { const dead = player.hp <= 0, n = Math.max(1, Math.min(dead ? 1 : (J.e || 1), Math.floor(p.length / 2))); a18Ruse(p, dead, n); J.e = Math.max(0, (J.e || 0) - n); if (A18RC.Clove && !(A.rcT > 0)) A.rcT = A18RC.Clove; if (dead) J.e = 0; say("Ruse", 700); fp(); return; }
  if (J.pick === "Brimstone" && k === "e") { const n = Math.max(1, Math.min(J.e || 0, Math.floor(p.length / 2), 3)); if (!(J.e > 0)) return; /* one smoke per charge, never more than the pool holds */
    for (let i = 0; i < n; i++) { const x = Math.max(-200, Math.min(200, p[i * 2])), z = Math.max(-200, Math.min(200, p[i * 2 + 1])); let gy = 0; try { gy = groundAt(x, z, 0.3, (player && player.y) || 3); } catch (e) {} const q = new THREE.Vector3(x, Number.isFinite(gy) ? gy : ((player && player.y) || 0), z);
      a18Orb(q, 0.8, () => { const sm = a18Smoke(q, C.skysmoke.life, C.skysmoke.r, 0x8a929a, 0xd0c8b8); try { if (brxSkySmoke({ x: q.x, y: q.y, z: q.z }, C.skysmoke.r, C.skysmoke.life) && sm) sm.visible = false; /* the plain body z-fought the dome: grey polygon streaks; it stays only as the sight block */ } catch (e) {} }, true); }
    J.e = Math.max(0, J.e - n); J.cd.e = 0.6; say("Sky Smoke", 700); fp(); return; }
  if (J.pick === "Astra") {
    if (k === "x") { const x1 = p[0], z1 = p[1], x2 = p[2], z2 = p[3], cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, half = Math.max(4, Math.hypot(x2 - x1, z2 - z1) / 2); J.ult = 0; const m = a18Ring(new THREE.Vector3(cx, 0, cz), Math.min(half, 60), 0x9a6ff0, 0.5); /* the map-drawn wall was only this flat floor disc; the crosshair path already bound the standing 3D wall (asxCosmicDivide), so draw it along the drawn line here too */ try { let gy = 0; try { const g = groundAt(cx, cz, 0.3, player.y || 3); if (Number.isFinite(g)) gy = g; } catch (e2) {} jxBind(m, asxCosmicDivide({ x: cx, y: gy, z: cz }, Math.atan2(z2 - z1, x2 - x1), Math.min(half, 60), C.star.divideLife), 1); } catch (e) {} a18Fx({ kind: "div", m, t: C.star.divideLife }); SFX.ab("updraft"); say("Cosmic Divide", 900); fp(); return; }
    if (k === "s") { // place a persistent Star, or dissipate one that is clicked (wiki Stars / Nebula-Dissipate)
      const s0 = a18StarNear(p[0], p[1], C.star.placeR);
      if (s0 && xBpOn()) { a18StarDrop(s0); A.stars = Math.min((K().mx && K().mx.c) || 5, A.stars + 1); say("Star recalled", 700); SFX.ab("updraft"); return; } /* wiki: in the buy phase the recall has no delay and no smoke */
      if (s0) { a18StarDrop(s0); a18Smoke(new THREE.Vector3(s0.x, 0, s0.z), C.star.fakeNebula, C.star.nebulaR, 0x7a4fd0, 0xc9a8f2); (A.starQ = A.starQ || []).push(performance.now() / 1000 + C.star.dissipateDelay); /* wiki Nebula / Dissipate: the star is back after the 35 s cooldown (was 1.25 s) */ SFX.ab("updraft"); say("Dissipate", 700); return; }
      if (A.stars < 1) { blip(120, 0.08, "square", 0.1); return; }
      A.stars--; const gy = (() => { try { const g = groundAt(p[0], p[1], 0.3, typeof player !== "undefined" ? player.y : 3); return Number.isFinite(g) ? g : 0; } catch (e) { return 0; } })(); /* the marker and its activations sit on the real ground, not y=0 */
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshLambertMaterial({ color: 0xb9a7ff, emissive: 0xb9a7ff, emissiveIntensity: 0.5 })); m.position.set(p[0], gy + 1.4, p[1]); scene.add(m);
      const fx0 = { kind: "star", m, t: 400 }; a18Fx(fx0); A.starList.push({ x: p[0], y: gy, z: p[1], fx: fx0 }); SFX.ab("updraft"); say("Star placed", 700); return; }
    const s0 = a18StarNear(p[0], p[1], C.star.selectR); // c/q/e activate the placed star nearest the click
    if (!s0) { blip(120, 0.08, "square", 0.1); say("No Star there", 700); return; }
    a18StarDrop(s0); const q = new THREE.Vector3(s0.x, s0.y || 0, s0.z); (J.a18.starQ = J.a18.starQ || []).push(performance.now() / 1000 + (k === "c" || k === "q" ? 60 : 35)); /* wiki: Gravity Well / Nova Pulse 60 s, Nebula 35 s before the star returns */
    if (k === "c") { const rm = a18Ring(q, C.star.wellR, 0x8a6af0, 0.6); try { jxBind(rm, asxGravityWell({ x: q.x, y: q.y, z: q.z }, C.star.wellR, { delay: 1.25, life: C.star.wellPull }), 1); } catch (e) {} a18Fx({ kind: "gwell", p: q, t: 1.25 + C.star.wellPull, life: C.star.wellPull, m: rm, tail: 0.5 }); /* t covers the 1.25 s windup + the 2 s pull: the floating module is bound to this ring and was cut off at 0.75 s, before the vortex ever showed */ }
    else if (k === "q") { const rm = a18Ring(q, C.star.novaR, 0xb08af0, 0.6); try { jxBind(rm, asxNovaPulse({ x: q.x, y: q.y, z: q.z }, C.star.novaR, { delay: C.star.novaDelay }), 1); } catch (e) {} a18Fx({ kind: "nova", p: q, t: C.star.novaDelay, m: rm }); }
    else { const sm = a18Smoke(q, C.star.nebulaLife, C.star.nebulaR, 0x7a4fd0, 0xc9a8f2); try { if (asxNebula({ x: q.x, y: q.y, z: q.z }, C.star.nebulaR, C.star.nebulaLife) && sm) sm.visible = false; /* body z-fought the dome */ } catch (e) {} }
    SFX.ab("updraft"); fp(); return; }
  if (k === "e") { J.e--; for (let i = 0; i + 1 < p.length && i < 4; i += 2) a18Salvo(new THREE.Vector3(p[i], 0, p[i + 1])); SFX.ab("cbPop", player); fp(); return; }
  const q = new THREE.Vector3(p[0], 0, p[1]), dd = p.length >= 4 ? new THREE.Vector3(p[2] - p[0], 0, p[3] - p[1]) : new THREE.Vector3(p[0] - player.x, 0, p[1] - player.z); J.ult = 0; if (dd.lengthSq() < 1e-6) dd.set(-Math.sin(yaw || 0), 0, -Math.cos(yaw || 0)); a18Fx({ kind: "armag", p: q, d: dd.normalize(), t: C.armag.wind }); fp();
}
function a18StarNear(x, z, r) { let best = null, bd = r; const L = J.a18 && J.a18.starList || []; for (const s of L) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } } return best; }
function a18StarDrop(s0) { const L = J.a18.starList; const i = L.indexOf(s0); if (i >= 0) L.splice(i, 1); if (s0.fx) s0.fx.gone = true; }
function a18StarPts() { const out = []; for (const [, r] of a18Net) if (r.kind === "star" && r.m) out.push([r.m.position.x, r.m.position.z]); if (J.a18 && J.a18.starList) for (const s of J.a18.starList) out.push([s.x, s.z]); return out; }
function a18Tac(k) { // true = key consumed; "no" = resources short; false = not applicable (legacy maps fall through)
  const C = A18C, on = typeof XTAC !== "undefined" && XTAC.on;
  if (J.pick === "Brimstone") { /* wiki Sky Smoke: EQUIP the tactical map, FIRE to place a smoke per charge (up to 3), ALT FIRE casts; range 400 m */
    if (k === "x") { if (J.ult < K().u) return "no"; if (on && A18TAC.mode === "orbital") return true; A18TAC.mode = "orbital";
      if (!xTacOpen({ name: "Orbital Strike", color: "#ff7a2a", range: 0, key: "X", valid: (x, z) => ({ x, y: 0, z }),
        confirm: (x, z) => { A18TAC.mode = null; a18TacSend("x", [x, z]); return true; },
        cancel: () => { A18TAC.mode = null; } })) { A18TAC.mode = null; return false; }
      return true; }
    if (k !== "e") return false;
    if (!(J.e > 0) || J.cd.e > 0) return "no";
    const maxN = Math.min(3, J.e); A18TAC.mode = "sky"; A18TAC.pts = [];
    if (!xTacOpen({ name: "Sky Smoke", color: "#e0c890", range: 400, key: "E", valid: (x, z) => ({ x, y: 0, z }),
      alt: () => { const v = xTacEval(); if (!v) { try { sgNo(); } catch (e) {} return; } A18TAC.pts.push(v.x, v.z); const pts = A18TAC.pts.slice(); A18TAC.mode = null; A18TAC.pts = null; xTacCancel(false); a18TacSend("e", pts); },
      confirm: (x, z) => { if (Math.hypot(x - player.x, z - player.z) > 400) { say("Too far · 400 m", 900); return false; } A18TAC.pts.push(x, z);
        if (A18TAC.pts.length / 2 < maxN) { say("Click the next smoke · " + A18TAC.pts.length / 2 + "/" + maxN, 900); return false; }
        const pts = A18TAC.pts.slice(); A18TAC.mode = null; A18TAC.pts = null; a18TacSend("e", pts); return true; },
      cancel: () => { A18TAC.mode = null; A18TAC.pts = null; } })) { A18TAC.mode = null; return false; }
    return true; }
  if (J.pick === "Clove") { /* Ruse (wiki): EQUIP a tactical map, FIRE to set smoke locations; 60 m alive / 42.5 m from the corpse, 2 charges alive and 1 while dead (v11.10) */
    if (k !== "e") return false;
    if (!(J.e > 0)) return "no";
    const dead = player.hp <= 0, rr = dead ? C.ruse.deadRange : C.ruse.range, maxN = dead ? 1 : Math.min(2, J.e);
    A18TAC.mode = "ruse"; A18TAC.pts = [];
    if (!xTacOpen({ name: "Ruse", color: "#c8a8f0", range: rr, key: "E", valid: (x, z) => ({ x, y: 0, z }),
      alt: () => { const v = xTacEval(); if (!v) { try { sgNo(); } catch (e) {} return; } if (Math.hypot(v.x - player.x, v.z - player.z) > rr) { say("Too far · " + Math.round(rr) + " m", 900); return; } A18TAC.pts.push(v.x, v.z); const pts = A18TAC.pts.slice(); A18TAC.mode = null; A18TAC.pts = null; xTacCancel(false); a18TacSend("e", pts); },
      confirm: (x, z) => { if (Math.hypot(x - player.x, z - player.z) > rr) { say("Too far · " + Math.round(rr) + " m", 900); return false; } A18TAC.pts.push(x, z);
        if (A18TAC.pts.length / 2 < maxN) { say("Click the next smoke · " + A18TAC.pts.length / 2 + "/" + maxN, 900); return false; }
        const pts = A18TAC.pts.slice(); A18TAC.mode = null; A18TAC.pts = null; a18TacSend("e", pts); return true; },
      cancel: () => { A18TAC.mode = null; A18TAC.pts = null; } })) { A18TAC.mode = null; return false; }
    return true; }
  if (J.pick === "Astra") {
    if (on && A18TAC.mode === "astra") {
      if (k === "c" || k === "q" || k === "e") { A18TAC.arm = A18TAC.arm === k ? null : k; A18TAC.wall = null; say(A18TAC.arm ? { c: "Gravity Well", q: "Nova Pulse", e: "Nebula" }[A18TAC.arm] + " armed · click a placed Star" : "Click places a Star · click a Star to dissipate", 900); return true; }
      if (k === "x") { if (xBpOn()) return xBpNo("Cosmic Divide · not in the buy phase"), true; A18TAC.wall = []; A18TAC.arm = null; say("Cosmic Divide · click both ends", 900); return true; }
      return true; } // swallow other keys while the map is up
    if (k !== "x") return false;
    if (J.ult < K().u) return "no";
    A18TAC.mode = "astra"; A18TAC.wall = null; A18TAC.arm = null;
    if (!xTacOpen({ name: "Astral Form", color: "#b9a7ff", range: 0, key: "X", valid: (x, z) => ({ x, y: 0, z }), marks: () => a18StarPts(),
      confirm: (x, z) => { if (A18TAC.wall) { A18TAC.wall.push(x, z); if (A18TAC.wall.length < 4) { say("Click the wall's other end", 900); return false; } const pts = A18TAC.wall.slice(); A18TAC.mode = null; A18TAC.wall = null; a18TacSend("x", pts); return true; }
        if (A18TAC.arm) { const pts = a18StarPts(); let near = false; for (const q of pts) if (Math.hypot(q[0] - x, q[1] - z) < A18C.star.selectR) { near = true; break; }
          if (!near) { say("No Star there · click a placed Star", 900); return false; }
          const arm = A18TAC.arm; A18TAC.arm = null; a18TacSend(arm, [x, z]); say({ c: "Gravity Well", q: "Nova Pulse", e: "Nebula" }[arm], 700); return false; }
        if (xBpOn() && a18StarNear(x, z, A18C.star.placeR)) { say("Dissipate · not in the buy phase", 800); return false; } /* buy phase: placement only */
        a18TacSend("s", [x, z]); return false; },
      cancel: () => { if (A18TAC.mode) { A18TAC.mode = null; A18TAC.wall = null; A18TAC.arm = null; if (NET.socket && MP.st === "game" && (MP.m5 || NET.tab)) netSend({ t: "ab", k: "x" }); } } })) { A18TAC.mode = null; return false; }
    if (NET.socket && MP.st === "game" && (MP.m5 || NET.tab)) netSend({ t: "ab", k: "x" }); // the server gates map-placed stars on its own Astral Form state
    return true; }
  if (J.pick === "Miks") {
    if (k !== "e") return false; if (!(J.e > 0) || J.cd.e > 0) return "no"; if (on && A18TAC.mode === "waveform") return true; A18TAC.mode = "waveform";
    if (!xTacOpen({ name: "Waveform", color: "#6a8ad0", range: 0, key: "E", valid: (x, z) => ({ x, y: 0, z }),
      confirm: (x, z) => { A18TAC.mode = null; a18TacSend("e", [x, z]); return true; },
      cancel: () => { A18TAC.mode = null; } })) { A18TAC.mode = null; return false; }
    return true; }
  if (J.pick === "Tejo") {
    if (on && A18TAC.mode === "salvo") return true; /* E does not launch: ALT FIRE (right-click, o.alt) launches the picked spots */
    if (on && A18TAC.mode === "armag") return true;
    if (k === "e") { if (!(J.e > 0)) return "no";
      A18TAC.mode = "salvo"; A18TAC.pts = [];
      if (!xTacOpen({ name: "Guided Salvo", color: "#ff8a5a", range: 45, from: [player.x, player.z], key: "E", hint: "Click 1-2 targets · ALT FIRE (right-click) to launch · Esc to cancel",
        valid: (x, z) => ({ x, y: 0, z }),
        alt: () => { if (!A18TAC.pts || !A18TAC.pts.length) { say("Click a target first", 800); return; } const pts = A18TAC.pts.slice(); xTacCancel(false); a18TacSend("e", pts); },
        confirm: (x, z) => { if (!A18TAC.pts) A18TAC.pts = []; if (A18TAC.pts.length >= 4) { say("Two targets set · ALT FIRE to launch", 800); return false; } A18TAC.pts.push(x, z); say(A18TAC.pts.length < 4 ? "Target set · click a second or ALT FIRE to launch" : "Two targets set · ALT FIRE to launch", 900); return false; },
        cancel: () => { A18TAC.mode = null; A18TAC.pts = null; } })) { A18TAC.mode = null; return false; }
      return true; }
    if (k === "x") { if (J.ult < K().u) return "no";
      A18TAC.mode = "armag"; A18TAC.pts = [];
      if (!xTacOpen({ name: "Armageddon", color: "#ff5a2a", range: 52.5, from: [player.x, player.z], key: "X", noRmb: true, hint: "Click the origin, then click again to aim the beam · Esc to cancel",
        valid: (x, z) => ({ x, y: 0, z }),
        confirm: (x, z) => { if (!A18TAC.pts || !A18TAC.pts.length) { A18TAC.pts = [x, z]; say("Origin set · click to aim the beam", 900); return false; } const pts = [A18TAC.pts[0], A18TAC.pts[1], x, z]; A18TAC.mode = null; A18TAC.pts = null; a18TacSend("x", pts); return true; },
        cancel: () => { A18TAC.mode = null; A18TAC.pts = null; } })) { A18TAC.mode = null; return false; }
      return true; }
    return false; }
  return false; }
function a18DriftFinish(A) {
  A.drift = 0; A.driftReturn = 0.8;
  try { if (A.driftV) A.driftV.end(); yoxDriftExit({ x: player.x, y: player.y, z: player.z }); } catch (e) {}
  A.driftV = undefined;
}
function a18Key(code) {
  const k = code === "KeyC" ? "c" : code === "KeyQ" ? "q" : code === "KeyE" ? "e" : "x", A = J.a18, C = A18C, a = J.pick, P = player;
  const no = () => (blip(120, 0.08, "square", 0.1), true);
  if (J.dr && J.dr.a18) { if ((a === "Tejo" && k === "c" && J.dr.a18 === "sdrone") || (a === "Gekko" && k === "x" && J.dr.a18 === "thrash")) drEnd(); return true; } /* controlling a Stealth Drone / Thrash: recasting cancels (wiki), other ability keys wait */
  if (k === "x" && a === "Clove" && P.hp <= 0 && A.ndyT > 0) { // Not Dead Yet (wiki): self-revive channel from death
    if (J.ult < K().u) return no(); J.ult = 0; A.ndyT = 0; A.ndy = C.ndy.channel; say("Not Dead Yet", 900); SFX.ab("rewind"); try { cvxNotDeadYet({ x: P.x, y: P.y || 0, z: P.z }, C.ndy.channel + 2); } catch (e) {} return true; }
  if (P.hp <= 0) { if (a === "Clove" && k === "e") { const r = a18Tac(k); if (r === "no") return no(); if (r === false) { /* no map UI (legacy map): cast from the corpse, 42.5 m cap */ if (!(J.e > 0) || J.cd.e > 0) return no(); a18Ruse([P.x - Math.sin(yaw) * Math.min(8, C.ruse.deadRange), P.z - Math.cos(yaw) * Math.min(8, C.ruse.deadRange)], true, 1); J.e = 0; if (A18RC.Clove && !(A.rcT > 0)) A.rcT = A18RC.Clove; say("Ruse · dead", 700); } return true; } return true; } /* wiki Ruse: castable while dead, 1 charge, 6 s smoke */
  if (a === "Yoru") {
    if (A.drift > 0 && k === "x") { a18DriftFinish(A); return true; }
    if (A.driftWind > 0 || A.driftReturn > 0 || (A.drift > 0 && k !== "e")) return no();
  }
  if (A.supp > 0) return no();
  if (a === "Astra" || a === "Tejo" || a === "Clove" || (a === "Brimstone" && (k === "e" || k === "x")) || (a === "Miks" && k === "e")) { const r = a18Tac(k); if (r === true) return true; if (r === "no") return no(); }
  const chargeOk = k === "x" ? J.ult >= K().u : (a === "Astra" || (a === "Neon" && k === "e") ? true : J[k] > 0); // Astra: the placed-star check inside the case is the gate, not the pool
  if (a === "Viper" && (k === "q" && A.cloud || k === "e" && A.screen || k === "x" && A.pit)) { J.cd[k] = 0.6; if (k === "q") { A.cloudOn = !A.cloudOn; if (A.cloudOn && !A.cloudM && A.fuel > 0) A.cloudM = a18Petals(a18Smoke(A.cloud, 3600, C.pcloud.r, 0x2fa85a, 0xa6f06c /* showcase: a bright translucent green dome, not a dark ball */)); else if (!A.cloudOn && A.cloudM) { a18SmokeEnd(A.cloudM); A.cloudM = 0; } say(A.cloudOn ? "Poison Cloud on" : "Poison Cloud off", 600); } else if (k === "e") { A.toxOn = !A.toxOn; if (A.toxOn && !A.screenM && A.screenO && A.fuel > 0) A.screenM = a18ToxWall(A.screenO, A.screenO.yw, C.tscreen.len); else if (!A.toxOn && A.screenM) { a18ToxEnd(A.screenM); A.screenM = 0; } say(A.toxOn ? "Toxic Screen on" : "Toxic Screen off", 600); } /* Q / E again lowers the gas (VALORANT toggle); it used to stay up */ /* turning an emitter on (placed off in the buy phase, or after its fuel ran out) brings its cloud back */ else { A.pit = 0; if (A.pitM) { a18SmokeEnd(A.pitM); A.pitM = 0; } } return true; }
  if (a === "Veto" && k === "e" && A.cept) { const e = A.cept; if (e.st !== "idle") return no(); e.st = "on"; e.t = C.cept.act; if (e.dev) { try { e.dev.end(); } catch (er) {} e.dev = null; } try { jxBind(e.m, vtxInterceptor({ x: e.p.x, y: e.p.y || 0, z: e.p.z }, C.cept.r, C.cept.act), 1); } catch (er) {} say("Interceptor active", 700); SFX.ab("cbPop", e.p); return true; } /* REACTIVATE: 9 s active */
  if (a === "Vyse" && k === "e" && A.rose) { const p = A.rose; A.rose = 0; try { vyxArcRoseFlash({ x: p.x, y: p.y || 0, z: p.z }); if (A.roseH) A.roseH.end(); A.roseH = null; } catch (er) {} a18Blind(p, C.rose.blind); SFX.flash(); return true; }
  if (a === "Veto" && k === "c" && A.xcut) return no(); /* second C does not teleport: INTERACT (F) at the vortex does */ /* wiki Crosscut: teleport from within its 30 m radius, about 1.6 s (1 s windup + arrival) */
  if (a === "Waylay" && k === "e" && A.mark) { if (A.markW > 0 || A.refTr > 0) return no(); const W = A18WAY.refract, dist = Math.hypot(A.mark.x - P.x, A.mark.z - P.z); A.refTr = Math.max(W.tMin, Math.min(W.tMax, W.tMin + (W.tMax - W.tMin) * (dist - 2.5) / 47.5)); A.refFrom = { x: P.x, y: P.y || 0, z: P.z }; J.e = 0; SFX.ab("dash"); say("Refract", 600); try { wayxRefractReturn(A.refFrom); } catch (e) {} return true; } /* wiki Refract: 0.35-2 s of travel by distance (immune meanwhile), the move lands in a18Tick */
  if (a === "Yoru" && k === "e" && A.gate && !(A.gateTp > 0)) { A.gateTp = 1.2; say("Gatecrash", 700); return true; } /* wiki: 1.2 s total (0.5 s windup + 0.7 s arrival); the move lands in a18Tick */
  if (a === "Hush" && (k === "q" || k === "e") && A.hov && A.hov.k === k) { hushRelease(A); return true; } /* REACTIVATE: the prepared bulb flies to the crosshair */
  if (a === "Hush" && k === "x" && A.suspOn) { A.suspPop = true; return true; } /* REACTIVATE detonates Suspension */
  if (a === "Neon" && k === "e" && A.gear > 0) { A.gear = 0; say("High Gear off", 500); return true; } /* wiki: E again cancels High Gear; ALT FIRE slides (xNeonSlide) */
  if (a === "Neon" && k === "e" && !(A.fuel > 0) && !(A.gear > 0)) return no(); /* High Gear is gated by energy, not a charge (wiki) */
  if (!chargeOk || J.cd[k] > 0) return no();
  const p = a18Aim(14), d = jAim();
  const spend = () => { if (k === "x") J.ult = 0; else if (a === "Astra") A.stars--; else J[k]--; J.cd[k] = 0.6; if (k === "e" && A18RC[a] && !(A.rcT > 0) && a !== "Veto") A.rcT = A18RC[a]; }; /* Veto: the Interceptor cooldown starts when it ends (45 s) or is recalled (20 s) */ /* signature E: start its wiki recharge (A18RC) */
  switch (a) {
    case "Astra": {
      if (k === "x") { spend(); const m = a18Ring(new THREE.Vector3(P.x, 0, P.z), 30, 0x9a6ff0, 0.5); try { jxBind(m, asxCosmicDivide({ x: P.x, y: P.y || 0, z: P.z }, Math.atan2(-d.x, -d.z), 30, C.star.divideLife), 1); } catch (e) {} a18Fx({ kind: "div", m, t: C.star.divideLife }); SFX.ab("updraft"); return true; }
      const s0 = a18StarNear(p.x, p.z, 1e9); // c/q/e activate the placed Star nearest the crosshair (wiki Stars)
      if (!s0) return no();
      a18StarDrop(s0); const q = new THREE.Vector3(s0.x, s0.y || 0, s0.z); (J.a18.starQ = J.a18.starQ || []).push(performance.now() / 1000 + (k === "c" || k === "q" ? 60 : 35)); /* wiki: Gravity Well / Nova Pulse 60 s, Nebula 35 s before the star returns */
      if (k === "c") { const rm = a18Ring(q, C.star.wellR, 0x8a6af0, 0.6); try { jxBind(rm, asxGravityWell({ x: q.x, y: q.y, z: q.z }, C.star.wellR, { delay: 1.25, life: C.star.wellPull }), 1); } catch (e) {} a18Fx({ kind: "gwell", p: q, t: 1.25 + C.star.wellPull, life: C.star.wellPull, m: rm, tail: 0.5 }); /* t covers the 1.25 s windup + the 2 s pull: the floating module is bound to this ring and was cut off at 0.75 s, before the vortex ever showed */ }
      else if (k === "q") { const rm = a18Ring(q, C.star.novaR, 0xb08af0, 0.6); try { jxBind(rm, asxNovaPulse({ x: q.x, y: q.y, z: q.z }, C.star.novaR, { delay: C.star.novaDelay }), 1); } catch (e) {} a18Fx({ kind: "nova", p: q, t: C.star.novaDelay, m: rm }); }
      else { const sm = a18Smoke(q, C.star.nebulaLife, C.star.nebulaR, 0x7a4fd0, 0xc9a8f2); try { if (asxNebula({ x: q.x, y: q.y, z: q.z }, C.star.nebulaR, C.star.nebulaLife) && sm) sm.visible = false; /* body z-fought the dome */ } catch (e) {} }
      SFX.ab("updraft"); return true; }
    case "Brimstone": { spend();
      if (k === "c") { const m = a18Ring(p, C.stim.r, 0xffc04a, 0.5); try { m.visible = false; jxBind(m, b12StimBeacon({ x: p.x, y: p.y || 0, z: p.z }, C.stim.r, C.stim.life), 1); } catch (e) {} a18Fx({ kind: "stimz", m, p, t: C.stim.life }); }
      else if (k === "q") { const zm = a18Zone(p, C.incend.life, C.incend.r, C.incend.rate, "Incendiary"); zm.visible = false; try { jxBind(zm, b12Incendiary({ x: p.x, y: p.y || 0, z: p.z }, C.incend.r, C.incend.life), 1); } catch (e) {} }
      else if (k === "e") { const sm = a18Smoke(p, C.skysmoke.life, C.skysmoke.r, 0x8a929a, 0xd0c8b8); try { if (b12SkySmoke({ x: p.x, y: p.y || 0, z: p.z }, C.skysmoke.r, C.skysmoke.life) && sm) sm.visible = false; } catch (e) {} }
      else { const m = a18Ring(p, C.orbital.r, 0xff7a2a, 0.8); m.visible = false; try { jxBind(m, b12Orbital({ x: p.x, y: p.y || 0, z: p.z }, C.orbital.r, { delay: C.orbital.delay, life: C.orbital.life }), 1); } catch (e) {} a18Fx({ kind: "orbital", m, p, t: C.orbital.delay, life: C.orbital.life }); }
      return true; }
    case "Clove": { if (k === "c") { if (!(J.lastKillT != null && performance.now() / 1000 - J.lastKillT < C.pmu.window)) return no(); spend(); A.haste = C.pmu.haste; P.hp = Math.min(150, P.hp + C.pmu.overheal); say("Pick-me-up", 700); try { cvxPickMeUp(1.8); } catch (e) {} return true; }
      spend(); if (k === "q") { const eye=pEye(), fl=SovaBolt.orb([eye.x,eye.y,eye.z],[d.x,d.y,d.z],xBoltRay,(x,z,y)=>groundAt(x,z,0.05,y));p.set(...fl.end);const gen=J.medGen||0;a18Orb(p,fl.t+C.meddle.wind,()=>{ if((J.medGen||0)!==gen)return; const targets=bots.concat(typeof allies!=="undefined"?allies:[]).filter(b=>b&&b.alive&&b.g).map(b=>({u:b,p:b.g.position})); if(player.hp>0)targets.push({u:player,p:player});for(const t of targets)if(Math.hypot(t.p.x-p.x,t.p.z-p.z)<C.meddle.r&&Math.abs(t.p.y-p.y)<4&&los(new THREE.Vector3(p.x,p.y+.4,p.z),new THREE.Vector3(t.p.x,t.p.y+1,t.p.z)))MeddleDecay.begin(t.u,J.medClock||0);try{cvxMeddleBurst(p,C.meddle.r);}catch(e){} }); }
      else if (k === "e") { const pe = a18Aim(C.ruse.range); a18Ruse([pe.x, pe.z], false, 1); /* map unavailable on this map: crosshair fallback at the 60 m Ruse range, same 1 s windup / 14 s dome */ } return true; }
    case "Harbor": { spend();
      if (k === "c") { const eye=pEye(), fl=SovaBolt.orb([eye.x,eye.y,eye.z],[d.x,d.y,d.z],xBoltRay,(x,z,y)=>groundAt(x,z,0.05,y)); p.set(...fl.end); const gen=J.medGen||0; let sh=null; try { sh=hbxSurgeOrb({x:eye.x,y:eye.y,z:eye.z}); } catch(e) {} a18Orb(p, fl.t + C.surge.wind, () => { if((J.medGen||0)!==gen){ try { if(sh)sh.end(); } catch(e) {} return; } for (const b of bots.concat(typeof allies !== "undefined" ? allies : []).filter(b => b && b.alive && b.g && Math.hypot(b.g.position.x-p.x,b.g.position.z-p.z)<C.surge.r && Math.abs(b.g.position.y-p.y)<4)) { b.blind = Math.max(b.blind || 0, C.surge.near); b.tagT = Math.max(b.tagT || 0,C.surge.slow); b.tagK = 0.35; b.tagS = 0; } /* Storm Surge: all players, no LOS. Offline uses the same Class 3 arc and grounded windup/radius; arc physics remain project approximations. */ if (player.hp > 0 && Math.hypot(player.x - p.x, player.z - p.z) < C.surge.r && Math.abs((player.y || 0) - (p.y || 0)) < 4) { try { pNs(C.surge.near); player.tagT=Math.max(player.tagT||0,C.surge.slow); player.tagK=0.35; player.tagS=0; say("Nearsighted by Storm Surge", 900); } catch (e) {} } try { if(sh)sh.end(); hbxSurge({ x: p.x, y: p.y || 0, z: p.z }, C.surge.r, C.surge.near + 1.5); } catch(e) {} SFX.ab("cbPop", p); }, !!sh, sh || undefined); }
      else if (k === "q") { const m = a18Ring(new THREE.Vector3(P.x, 0, P.z), 2, 0x3fd0c0, 0.5); let jx = null; try { jx = hbxHighTide({ x: P.x, y: P.y || 0, z: P.z }, Math.atan2(-d.x, -d.z), { life: C.tide.dist / C.tide.speed + 1 }); if (jx) m.visible = false; } catch (e) {} a18Fx({ kind: "tide", m, jx, ph: 0, p: new THREE.Vector3(P.x, 0, P.z), d: new THREE.Vector3(d.x, 0, d.z).normalize(), t: C.tide.dist / C.tide.speed }); }
      else if (k === "e") { const sm = a18Smoke(p, C.cove.life, C.cove.r, 0x2a8ac2, 0x9adcf2); try { if (hbxCove({ x: p.x, y: (p.y || 0) + 1.7, z: p.z }, C.cove.r, C.cove.life) && sm) sm.visible = false; /* body z-fought the dome */ } catch (e) {} }
      else { const m = a18Ring(new THREE.Vector3(P.x, 0, P.z), 2.5, 0x3fd0c0, 0.7); try { jxBind(m, hbxReckoning({ x: P.x, y: P.y || 0, z: P.z }, Math.atan2(-d.x, -d.z), C.reckon.dist), 1); } catch (e) {} a18Fx({ kind: "reckon", m, p: new THREE.Vector3(P.x, 0, P.z), d: new THREE.Vector3(d.x, 0, d.z).normalize(), t: C.reckon.dist / C.reckon.speed, hit: [] }); }
      return true; }
    case "Miks": { spend();
      if (k === "c") { const heal = !!J.abAlt; say(heal ? "M-pulse · heal" : "M-pulse · concuss", 600);
        a18Orb(p, 0.5, () => { try { mkxMPulse({ x: p.x, y: p.y || 0, z: p.z }, C.mpulse.r, C.mpulse.life); } catch (er) {} const inR = (q) => Math.hypot(q.x - p.x, q.z - p.z) < C.mpulse.r && Math.abs((q.y || 0) - (p.y || 0)) < 4;
          const pulse = () => { if (!heal) { for (const b of a18BotsIn(p, C.mpulse.r)) xConcuss(b, C.mpulse.concuss); }
            else { if (P.hp > 0 && inR(P)) P.hp = Math.min(100, P.hp + C.mpulse.heal); if (typeof allies !== "undefined") for (const al of allies) if (al && al.alive && al.g && inR(al.g.position)) al.hp = Math.min(al.mx || 100, al.hp + C.mpulse.heal); } SFX.ab("cbPop", p); };
          pulse(); a18Fx({ kind: "mpulsep", pulse, t: 2, left: Math.max(1, Math.floor(C.mpulse.life / 2) - 1) }); /* one pulse every 2 s */ }); }
      else if (k === "q") { let tg = null; try { const o = pEye(); let best = 0.86; for (const al of allies || []) { if (!al || !al.alive || !al.g) continue; const q = al.g.position, vx = q.x - o.x, vy = (q.y || 0) + 1 - o.y, vz = q.z - o.z, L = Math.hypot(vx, vy, vz) || 1; if (L > 30) continue; const dt2 = (vx * d.x + vy * d.y + vz * d.z) / L; if (dt2 > best && los(o, new THREE.Vector3(q.x, (q.y || 0) + 1, q.z))) { best = dt2; tg = al; } } } catch (er) {} /* allied crosshair targeting */
        if (tg) { tg.haste = Math.max(tg.haste || 0, C.harmon.life); tg.stim = Math.max(tg.stim || 0, C.harmon.life); say("Harmonize · " + (tg.name || "ally"), 700); } else { A.stim = C.harmon.life; A.haste = C.harmon.life; say("Harmonize", 700); } try { const o = pEye(), h = mkxHarmonize({ x: o.x, y: o.y - 1.4, z: o.z }, null, C.harmon.life, { local: true }); if (h) J._mkH = { h, t: C.harmon.life }; } catch (er) {} }
      else if (k === "e") { const sm = a18Smoke(p, C.waveform.life, C.waveform.r, 0x6a8ad0, 0xb8c8f2); try { if (mkxWaveformSmoke({ x: p.x, y: p.y || 0, z: p.z }, C.waveform.r, C.waveform.life) && sm) sm.visible = false; /* body z-fought the dome */ } catch (er) {} /* legacy body kept visible: human occluder */ }
      else { try { mkxBassquake({ x: P.x, y: (P.y || 0) + 1.2, z: P.z }, { x: d.x, y: 0, z: d.z }, C.bassq.dist); } catch (er) {} a18Fx({ kind: "bassq", p: new THREE.Vector3(P.x, 0, P.z), d: new THREE.Vector3(d.x, 0, d.z).normalize(), t: 0.6 }); }
      return true; }
    case "Viper": { spend();
      if (k === "c") { const z = a18Zone(p, C.snake.life, C.snake.r, C.snake.rate, "Snake Bite", 0x4ad01a); z.visible = false; let gy = p.y || 0; try { const g = groundAt(p.x, p.z, 0.3, (p.y || 0) + 1); if (Number.isFinite(g)) gy = g; } catch (err) {} a18AcidPool(p.x, gy, p.z, C.snake.r, C.snake.life); a18VipZone(p.x, gy, p.z, C.snake.r, C.snake.life); try { P2G.gas(null, p.x, gy, p.z, C.snake.r, "acid", C.snake.life); } catch (e) {} }
      else if (k === "q") { A.cloud = p; if (xBpOn()) { A.cloudOn = false; A.cloudM = 0; say("Poison Cloud placed · on at round start", 800); } /* buy phase: placement only */ else { A.cloudOn = true; A.cloudM = a18VipBody(a18Smoke(p, 3600, C.pcloud.r, 0x2fa85a, 0xa6f06c /* showcase: a bright translucent green dome, not a dark ball */), 1); } }
      else if (k === "e") { A.screen = 1; const sp = new THREE.Vector3(P.x - Math.sin(yaw) * C.tscreen.len / 2, 0, P.z - Math.cos(yaw) * C.tscreen.len / 2); A.screenP = sp; A.screenO = { x: P.x, y: xFy(P.x, P.z, (P.y || 0) + 0.5), z: P.z, yw: yaw }; if (xBpOn()) { A.toxOn = false; A.screenM = 0; say("Toxic Screen placed · on at round start", 800); } /* buy phase: placement only */ else { A.toxOn = true; A.screenM = a18ToxWall(A.screenO, yaw, C.tscreen.len); } }
      else { A.pit = 1; A.pitAge = 0; A.pitP = { x: P.x, z: P.z }; /* wiki: 1 s channel + 5 s expansion, centred where it was cast */ A.pitM = a18Petals(a18Smoke(new THREE.Vector3(P.x, xFy(P.x, P.z, (P.y || 0) + 0.5), P.z), 3600, C.pit.r * 0.2, 0x2f7a2a, 0x86cc55)); }
      return true; }
    case "Hush": { if ((k === "q" || k === "e") && A.hushFl && A.hushFl[k]) { const q2 = A.hushFl[k], d2 = jAim(); q2.v.set(d2.x, d2.y, d2.z).normalize().multiplyScalar(q2.v.length() || 22); say((k === "q" ? "Flashbulb" : "Displacement") + " re-aimed", 500); return true; } /* re-press in flight: re-aim velocity */ spend();
      if (k === "c") { try { hushxFlow({ x: P.x, y: P.y || 0, z: P.z }, { delay: C.flow.delay }); } catch (e) {} A.flowT = C.flow.delay; /* wiki Flow: 0.75 s windup (hovering if airborne), then a 17 m dash at 22.5 m/s toward the anchor */ SFX.ab("updraft"); }
      else if (k === "q" || k === "e") { if (J.abAlt) hushPrep(A, k); else hushFire(k, { x: P.x, y: (P.y || 0) + 1.4, z: P.z }, p); } /* ALT FIRE prepares it hovering beside her (8 s); FIRE throws it */
      else { A.suspOn = true; A.suspPop = false; let jx = null; try { jx = hushxSuspension(pEye(), jAim(), { speed: C.susp.speed, travelT: C.susp.life, getDir: () => jAim() }); } catch (e) {} a18Fx({ kind: "susp", p: pEye(), d: jAim(), t: C.susp.life, jx }); }
      return true; }
    case "Iso": { spend();
      if (k === "c") { const m = a18Ring(new THREE.Vector3(P.x, 0, P.z), C.conting.w / 2, 0x6a9af0, 0.4); try { jxBind(m, isoxContingency({ x: P.x, y: P.y || 0, z: P.z }, { x: d.x, y: 0, z: d.z }, { width: C.conting.w, speed: A18ISO.speed * (J.abAlt ? 0.5 : 1), life: A18ISO.life }), 1); } catch (e) {} a18Fx({ kind: "conting", m, p: new THREE.Vector3(P.x, 0, P.z), d: new THREE.Vector3(d.x, 0, d.z).normalize(), t: A18ISO.life, sp: A18ISO.speed * (J.abAlt ? 0.5 : 1) }); }
      else if (k === "q") { const U = A18ISO.under, path = a18UnderPath(P, d, U), end = new THREE.Vector3(P.x + path.dx * U.range, path.ys[path.ys.length - 1] + 0.5, P.z + path.dz * U.range), fl = U.range / U.v; let ok = false; try { ok = !!isoxUndercut({ x: P.x, y: path.ys[0] + 0.5, z: P.z }, { x: end.x, y: end.y, z: end.z }, { flyT: fl, radius: U.r }); } catch (e) {} a18Orb(end, fl, () => { SFX.ab("cbPop", end); }, ok);
        for (const b of bots) { if (!b.alive) continue; const q = b.g.position, rx = q.x - P.x, rz = q.z - P.z, t = rx * path.dx + rz * path.dz; if (t < 0 || t > U.range) continue; const off = Math.abs(rx * path.dz - rz * path.dx), dy = ((q.y || 0) + 1) - (path.yAt(t) + 0.5); if (Math.hypot(off, dy) > U.r) continue; a18Orb(new THREE.Vector3(q.x, path.yAt(t) + 0.5, q.z), t / U.v, () => { b.vuln = Math.max(b.vuln || 0, C.undercut.vuln); b.supp = Math.max(b.supp || 0, C.undercut.supp); }, true); } } // ground-following wave: climbs steps <= 0.45 m, does not snap up tall walls/floors, passes through terrain along the aim
      else if (k === "e") { A.dtapW = 1; /* wiki: 1 s Focus windup, then the shield (blocks one hit) */ say("Double Tap", 700); try { isoxDoubleTap({ x: P.x, y: P.y || 0, z: P.z }, yaw); } catch (e) {} }
      else { const t = a18StripBots(new THREE.Vector3(P.x, 0, P.z), new THREE.Vector3(d.x, 0, d.z).normalize(), C.kc.range, C.kc.w)[0]; if (!t) return no(); A.kcT = C.kc.wind || 2.9; A.kcTg = t; say("Kill Contract", 600); } /* 2.9 s windup */
      return true; }
    case "Neon": { if (k !== "e") spend(); /* High Gear spends no charge at all: fuel-gated and REACTIVATE cancels (wiki) */
      if (k === "c") { const m = a18Ring(new THREE.Vector3(P.x, 0, P.z), C.fastlane.dist / 2, 0x3a8af0, 0.4); try { jxBind(m, neoxFastLane({ x: P.x, y: P.y || 0, z: P.z }, Math.atan2(-d.x, -d.z), C.fastlane.life), 1); } catch (e) {} a18Fx({ kind: "wallg", m, t: C.fastlane.life, fl: { o: new THREE.Vector3(P.x, 0, P.z), d: new THREE.Vector3(d.x, 0, d.z).normalize() } }); }
      else if (k === "q") { /* Relay Bolt (wiki): thrown instantly, bounces once; the shared flight (SovaBolt.relay = server agents18.js); a 5 m zone on the floor under each impact goes off 1.0 s later and concusses EVERY agent in it 2.5 s - the caster and teammates too, through terrain */
        const o = pEye(), dd = jAim(), wind = C.relay.wind != null ? C.relay.wind : 1; let R = null; try { R = SovaBolt.relay([o.x, o.y - 0.15, o.z], [dd.x, dd.y, dd.z], xBoltRay, (x, z, y) => groundAt(x, z, 0.05, y)); } catch (e) { xE(e); }
        if (!R || !R.hits.length) { SFX.ab("cbPop", p); return true; } const last = R.hits[R.hits.length - 1].g;
        try { neoxRelayBolt(o, { x: last[0], y: last[1], z: last[2] }, { tr: R.tr, hits: R.hits, wind, radius: C.relay.r }); } catch (e) {}
        for (const h of R.hits) { const g = new THREE.Vector3(h.g[0], h.g[1], h.g[2]); a18Orb(g, h.t + wind, () => { const near = (q) => Math.hypot(q.x - g.x, q.z - g.z) < C.relay.r && Math.abs((q.y || 0) - g.y) < 4; for (const b of bots) if (b.alive && b.g && near(b.g.position)) xConcuss(b, C.relay.concuss); if (typeof allies !== "undefined") for (const a of allies) if (a && a.alive && a.g && near(a.g.position)) xConcuss(a, C.relay.concuss); if (player.hp > 0 && near(player)) xConcuss(player, C.relay.concuss); }, true); } }
      else if (k === "e") { A.gear = 1; if (A.fuel <= 0) A.fuel = C.fuel.max; say("High Gear", 700); }
      else { A.od = C.od.life; A.odAmmo = 40; A.odRel = 0; A.stim = C.od.life; A.gear = 1; A.fuel = C.fuel.max; /* wiki: Overdrive activates High Gear and refills energy */ say("Overdrive", 900); try { const f = jAim(); neoxOverdrive({ x: P.x + f.x * 2.2, y: P.y || 0, z: P.z + f.z * 2.2 }, 1.2); } catch (e) {} }
      return true; }
    case "Waylay": { spend();
      if (k === "c") { let ok = false; try { ok = !!wayxSaturate({ x: P.x, y: (P.y || 0) + 1.4, z: P.z }, { x: p.x, y: p.y, z: p.z }, { flyT: A18WAY.satur.t, radius: A18WAY.satur.r }); } catch (e) {} a18Orb(p, A18WAY.satur.t, () => { const c = new THREE.Vector3(p.x, p.y + 1.3, p.z); for (const b of a18BotsIn(p, A18WAY.satur.r)) { const q = b.g.position; if (los(c, new THREE.Vector3(q.x, (q.y || 0) + 1, q.z))) b.hind = C.satur.hinder; } SFX.ab("cbPop", p); }, ok); } /* wiki Saturate: lands, 0.6 s windup, then every agent within 6 m that sees the cluster is hindered 3 s */
      else if (k === "q") { const dk = jDashKeys(); J.dash = window.ValorantFeel.dash(dk.f, dk.s, yaw, C.ls.dash, C.ls.time); A.lsN = J.abAlt ? 0 : 1; SFX.ab("dash"); } /* wiki Lightspeed: FIRE dashes twice, ALT FIRE once, 0.45 s per dash (9 m); the second starts in a18Tick when the first ends (was: jDash() twice, the second overwrote the first: one 11 m Jett dash) */
      else if (k === "e") { A.mark = new THREE.Vector3(P.x, P.y, P.z); A.markW = A18WAY.refract.wind; A.markT = A18WAY.refract.wind + A18WAY.refract.window; say("Refract beacon · E to return after 1 s (8 s)", 900); } /* wiki Refract: 1 s windup, then 8 s to reactivate; unused it is lost */
      else { A.cpWind = C.cpaths.wind; A.cpHaste = C.cpaths.haste; A.cpPos = { x: P.x, y: P.y, z: P.z, yaw, pitch }; const dd = new THREE.Vector3(d.x, 0, d.z).normalize(), p0 = new THREE.Vector3(P.x + dd.x * C.cpaths.ahead, 0, P.z + dd.z * C.cpaths.ahead), m = new THREE.Mesh(new THREE.PlaneGeometry(C.cpaths.w, C.cpaths.len), new THREE.MeshBasicMaterial({ color: 0xf0c04a, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(-dd.x, -dd.z); m.rotation.order = "YXZ"; m.rotation.set(-Math.PI / 2, 0, 0); m.rotation.order = "ZXY"; m.rotation.y = 0; m.position.set(p0.x + dd.x * C.cpaths.len / 2, (typeof player !== "undefined" ? player.y : 0) + 0.1, p0.z + dd.z * C.cpaths.len / 2); m.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), Math.atan2(-dd.x, -dd.z)); scene.add(m); try { jxBind(m, wayxConvergentPaths({ x: P.x, y: P.y || 0, z: P.z }, Math.atan2(-dd.x, -dd.z), { len: C.cpaths.len, w: C.cpaths.w, wind: C.cpaths.wind, life: 2.4 }), 1); } catch (e) {} a18Fx({ kind: "paths", m, p: p0, d: dd, t: C.cpaths.wind }); }
      return true; }
    case "Yoru": { spend();
      if (k === "c") { let jx = null; try { yoxFakeoutSpawn(P); jx = yoxFakeoutFigure(); } catch (e) { try { xE(e); } catch (e2) {} } a18Fx({ kind: "decoy", p: new THREE.Vector3(P.x, (P.y || 0) + 1, P.z), d: new THREE.Vector3(d.x, 0, d.z).normalize(), still: xBpOn() || !!J.abAlt /* buy phase: stationary placement only; ALT FIRE = the silent stationary echo (wiki Fakeout) */, t: C.fakeout.life, jx, m: jx ? null : jM(smokeGeo, xSmokeM("a18decoy", 0x8a92ff, 0xc9d2ff)) }); }
      else if (k === "q") { /* wiki Blindside: "FIRE to throw. After bouncing off a surface, explode, flashing all players looking at it": 0.6 s windup after the first surface hit, flash 1.5 s; no surface within 2 s of flight = it fades, no flash. Flight: the shared bolt arc (SovaBolt.path, one bounce) at C.blindside.v (throw speed not on the wiki: project value). Was: a pop at the 14 m crosshair point 0.6 s after the press */
        const o = pEye(), dd = jAim(), B = SovaBolt.BOLT; let fl = null; try { fl = SovaBolt.path([o.x, o.y - 0.15, o.z], [dd.x, dd.y, dd.z], (C.blindside.v - B.vMin) / (B.vMax - B.vMin), 1, xBoltRay, (x, z, y) => groundAt(x, z, 0.05, y)); } catch (e) { xE(e); }
        const b1 = fl && fl.pts.length >= 3 ? fl.pts[1] : null, hit = !!(b1 && b1[3] <= C.blindside.air); let jo = null; try { jo = yoxBlindsideOrb(); } catch (e) {}
        if (fl) a18Fx({ kind: "blindside", tr: fl.tr, age: 0, at: hit ? b1[3] + C.blindside.delay : Math.min(C.blindside.air, fl.t), hit, bounce: b1, jo, jx: jo ? { end: () => { try { yoxEnd(jo); } catch (e) {} } } : null }); }
      else if (k === "e") { A.gate = xBpOn() || J.abAlt ? new THREE.Vector3(P.x, P.y || 0, P.z) : (() => { const o = pEye(), gd = jAim(), hl = Math.hypot(gd.x, gd.z) || 1, dx = gd.x / hl, dz = gd.z / hl; let last = new THREE.Vector3(P.x, P.y || 0, P.z); for (let s = 1; s <= C.gcrash.range; s += 0.5) { const x = P.x + dx * s, z = P.z + dz * s; if (blocked(x, z, 0.3, P.y || 0)) break; let gy = NaN; try { gy = xFy(x, z, (P.y || 0) + 1); } catch (er) {} if (!Number.isFinite(gy)) gy = P.y || 0; last = new THREE.Vector3(x, Math.max(0.05, gy), z); } return last; })(); /* FIRE: forward along the ground (30 m); ALT FIRE: at the feet */ try { A.gateH = yoxGatecrashAnchor(A.gate, 30); } catch (e) {} }
      else { A.driftWind = 0.4; fireHeld = false; say("Dimensional Drift", 900); }
      return true; }
    case "Fade": { if (k === "c" && !a18BotsIn(new THREE.Vector3(P.x, 0, P.z), 30).length) return no(); spend(); /* Prowler: no charge if no enemy within 30 m */
      if (k === "c") { const t = a18Seen(P, 30)[0]; const aimC = a18Aim(12), fq = jAim(); let tx, tz, ty; if (t) { tx = t.g.position.x; tz = t.g.position.z; ty = (t.g.position.y || 0); } else { tx = aimC.x; tz = aimC.z; ty = P.y || 0; } const sx0 = P.x + fq.x * 2.2 - fq.z * 0.75, sz0 = P.z + fq.z * 2.2 + fq.x * 0.75, sy0 = P.y || 0; const tg = t || { alive: true, g: { position: new THREE.Vector3(tx, ty, tz) } }; let jx = null; try { jx = b12Prowler(sx0, sy0, sz0, Math.atan2(tx - sx0, tz - sz0)); } catch (e) {} a18Fx({ kind: "seeker", p: new THREE.Vector3(sx0, sy0 + 1, sz0), jy: sy0, jx, tg, t: t ? C.prowler.life : 5.5, sp: C.prowler.speed, near: C.prowler.near, jxEnd: (fe) => { try { b12ProwlerBurst({ x: fe.p.x, y: (fe.jy || 0) + 0.5, z: fe.p.z }); } catch (e) {} } }); }
      else if (k === "q") { let jo = null; try { jo = b12SeizeOrb(P.x, (P.y || 0) + 1.4, P.z); } catch (e) {} a18Orb(p, 0.5, () => { try { if (jo) jo.end(); b12SeizePool({ x: p.x, y: p.y, z: p.z }, C.seize.r, C.seize.tether + 1); } catch (e) {} for (const b of a18BotsIn(p, C.seize.r)) { b.hp -= 0; b.teth = C.seize.tether; a18DecayB(b, C.seize.decay); } SFX.ab("cbPop", p); }, !!jo, jo || undefined); }
      else if (k === "e") { let jo = null; try { jo = b12HauntOrb(P.x, (P.y || 0) + 1.4, P.z); } catch (e) {} a18Orb(p, 0.4, () => { try { if (jo) jo.end(); b12HauntBurst({ x: p.x, y: p.y, z: p.z }); } catch (e) {} for (const b of a18BotsIn(p, C.haunt.r)) b.mark = C.haunt.reveal; SFX.ab("cbPop", p); }, !!jo, jo || undefined); }
      else { try { b12Nightfall({ x: P.x, y: P.y || 0, z: P.z }, Math.atan2(d.x, d.z), 14, 9, 2.5); } catch (e) {} a18Fx({ kind: "nightfall", p: new THREE.Vector3(P.x, 0, P.z), d: new THREE.Vector3(d.x, 0, d.z).normalize(), t: 0.7 }); }
      return true; }
    case "Gekko": { spend();
      if (k === "c") { const pq = J.abAlt ? p.clone().lerp(p, 0.55) : p; a18Orb(pq, 0.6, () => { const p = pq; let mph = null; { const zm = a18Zone(p, C.mosh.life, C.mosh.r, C.mosh.dps, "Mosh Pit", 0x4ad01a); try { mph = gkxMoshPool({ x: p.x, y: p.y || 0, z: p.z }, C.mosh.r, C.mosh.life); jxBind(zm, mph, 1); } catch (er) {} } a18Fx({ kind: "boom", p, t: C.mosh.life, r: C.mosh.r, ro: C.mosh.ro, dmg: C.mosh.boom, dmgOut: C.mosh.boomOut, name: "Mosh Pit" }); a18Glob("c", mph); }, false, undefined, { noAlt: true }); }
      else if (k === "q" && a18WingPlant(P)) { a18Glob("q", a18WingPlant.jx); }
      else if (k === "q") { const t = a18Seen(P, 30)[0]; let jx = null; const sp = FV && FV.sp; const aimQ = a18Aim(12), fq = jAim(), qx = P.x + fq.x * 1.5, qz = P.z + fq.z * 1.5;
        if (!t && mode === "five" && sp && sp.st === "plant" && !FV.atk && !sp.wd) { const tg = { alive: true, g: { position: new THREE.Vector3(sp.x, P.y || 0, sp.z) } }; try { jx = gkxWingman(P.x, P.y || 0, P.z, Math.atan2(sp.x - P.x, sp.z - P.z)); } catch (er) {} a18Fx({ kind: "seeker", p: new THREE.Vector3(P.x, (P.y || 0) + 1, P.z), jx, jy: P.y || 0, tg, t: 12, sp: C.wing.speed, arrive: () => { if (FV.sp === sp && sp.st === "plant") { sp.wd = true; say("Wingman defusing", 900); } } }); say("Wingman · running to the Spike", 900); a18Glob("q", jx); }
        else { const tg = t || { alive: true, g: { position: new THREE.Vector3(aimQ.x, P.y || 0, aimQ.z) } }; const ap = new THREE.Vector3(tg.g.position.x, P.y || 0, tg.g.position.z); try { jx = gkxWingman(qx, P.y || 0, qz, Math.atan2(ap.x - qx, ap.z - qz)); } catch (er) {} a18Fx({ kind: "seeker", p: new THREE.Vector3(qx, (P.y || 0) + 1, qz), jx, jy: P.y || 0, jxEnd: (fe) => { try { gkxWingmanBoom({ x: fe.p.x, y: fe.jy || 0, z: fe.p.z }); } catch (er) {} }, tg, t: t ? C.wing.life : 6, sp: C.wing.speed, conc: t ? C.wing.concuss : 0 }); a18Glob("q", jx); } }
      else if (k === "e") { const eye = pEye(); let jo = null; try { jo = gkxDizzy(eye.x + Math.sin(yaw) * 0.6, eye.y - 0.1, eye.z + Math.cos(yaw) * 0.6, yaw + Math.PI); } catch (er) {} const tgE = a18Seen(eye, C.dizzy.range).sort((a, b) => Math.hypot(a.g.position.x - eye.x, a.g.position.z - eye.z) - Math.hypot(b.g.position.x - eye.x, b.g.position.z - eye.z))[0]; const aimE = tgE ? new THREE.Vector3(tgE.g.position.x, (tgE.g.position.y || 0) + 1.35, tgE.g.position.z) : (() => { const q0 = a18Aim(Math.min(C.dizzy.range, 5.2)); return new THREE.Vector3(q0.x, (q0.y || 0) + 1.3, q0.z); })(); const fromE = new THREE.Vector3(eye.x + Math.sin(yaw) * 0.6, eye.y - 0.1, eye.z + Math.cos(yaw) * 0.6); const flyT = Math.max(0.3, Math.hypot(aimE.x - fromE.x, aimE.z - fromE.z) / 15); const dummyE = { alive: true, g: { position: aimE.clone() }, blind: 0 }; a18Fx({ kind: "dizzyfly", jx: jo, from: fromE, to: aimE, age: 0, fly: flyT, burst: flyT + 1.75, tg: tgE || dummyE, p: aimE.clone() });
        const g0 = XRCN.g; setTimeout(() => { if (g0 !== XRCN.g) return; const t2 = (tgE && tgE.alive) ? tgE : dummyE; const q = t2.g.position; try { gkxDizzyBolt({ x: aimE.x, y: aimE.y, z: aimE.z }, { x: q.x, y: (q.y || 0) + 1.3, z: q.z }); } catch (er) {} SFX.ab("cbPop", q); setTimeout(() => { if (g0 !== XRCN.g || !t2.alive) return; for (const b of a18BotsIn(new THREE.Vector3(q.x, q.y, q.z), C.dizzy.r)) b.blind = Math.max(b.blind || 0, C.dizzy.blind); if (typeof t2.blind === "number") t2.blind = Math.max(t2.blind || 0, C.dizzy.blind); }, 220); }, Math.max(350, flyT * 1000 + 1350)); a18Glob("e", jo); }
      else a18DrStart("thrash"); /* wiki Thrash: "FIRE to take control. FIRE again to lunge and explode, detaining all players. FIRE while lunging to explode early"; was a pop at the crosshair after 0.7 s */
      return true; }
    case "KAY/O": { spend();
      if (k === "c") a18Frag(p);
      else if (k === "q") a18Orb(p, J.abAlt ? C.fdrive.altDelay : C.fdrive.delay, () => { a18Imp("KAYO_Flash_pop", p); try { const fp = p.clone(); fp.y += 1.3; a18Flare(fp, 7); /* showcase: a white-yellow starburst at the pop */ } catch (e) {} a18Blind(p, C.fdrive.blind); });
      else if (k === "e") a18ZeroPoint(p, d);
      else a18NullCmd(P);
      return true; }
    case "Tejo": { spend();
      if (k === "c") a18DrStart("sdrone"); /* wiki Stealth Drone: "FIRE to take control. FIRE again to reveal and suppress nearby enemies in range and line of sight" (a18DrStart / a18DrFire); was a pop at the 14 m crosshair point */
      else if (k === "q") a18Orb(p, 0.9, () => { const sdD = (q) => { const dd = Math.hypot(q.x - p.x, q.z - p.z); return dd <= C.sd.inner ? C.sd.dmg : Math.max(C.sd.dmgIn, C.sd.dmg - (C.sd.dmg - C.sd.dmgIn) * (dd - C.sd.inner) / (C.sd.r - C.sd.inner)); }; const sdD0 = sdD; /* a18Orb(p, 0.9, () => { for (const b of a18BotsIn(p, C.sd.r)) */ for (const b of a18BotsIn(p, C.sd.r)) { const dd = Math.hypot(b.g.position.x - p.x, b.g.position.z - p.z); jHit(b, dd <= C.sd.inner ? C.sd.dmg : Math.max(C.sd.dmgIn, C.sd.dmg - (C.sd.dmg - C.sd.dmgIn) * (dd - C.sd.inner) / (C.sd.r - C.sd.inner)), "Special Delivery"); xConcuss(b, C.sd.concuss); } for (const al of allies || []) if (al && al.alive && al.g && Math.hypot(al.g.position.x - p.x, al.g.position.z - p.z) < C.sd.r) { jHit(al, sdD0(al.g.position) / 3, "Special Delivery"); xConcuss(al, C.sd.concuss); } if (P.hp > 0 && Math.hypot(P.x - p.x, P.z - p.z) < C.sd.r) { hurt(P, sdD0(P), "Special Delivery"); xConcuss(P, C.sd.concuss); } a18Imp("Tejo_SpecialDelivery_pop", p); try { const gr = a18Ring(p, C.sd.r, 0xffc04a, 0.28), gi = a18Ring(p, C.sd.inner + 0.4, 0xff8a1a, 0.5); a18Fx({ kind: "burst", m: gr, t: 0.6 }); a18Fx({ kind: "burst", m: gi, t: 0.45 });
        const py = Number.isFinite(p.y) ? p.y : ((typeof groundAt === "function" ? groundAt(p.x, p.z, 0.3, player.y) : 0) || 0);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb03a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
        dome.position.set(p.x, py + 0.06, p.z); scene.add(dome);
        const smk = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0x241a12, transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
        smk.position.set(p.x, py + 1.0, p.z); scene.add(smk);
        a18Fx({ kind: "sdpop", dome, smoke: smk, r: C.sd.inner + 0.6, age: 0, life: 1.15 }); } catch (e) {} /* wiki Special Delivery showcase: a golden dome flash over the concussion zone, a hot ring, then a dark smoke ball that lifts and thins */ });
      else if (k === "e") a18Salvo(p);
      else a18Fx({ kind: "armag", p: new THREE.Vector3(P.x, 0, P.z), d: new THREE.Vector3(d.x, 0, d.z).normalize(), t: C.armag.wind });
      return true; }
    case "Deadlock": { if(k==="c"){const eye=pEye(),plan=a18MeshPlan([eye.x,eye.y,eye.z],[d.x,d.y,d.z]);if(!plan)return no();spend();a18MeshFlights.push({plan,age:0,yaw:Math.atan2(-d.x,-d.z),h:dlxMeshDisc(plan.tr[0].slice(0,3))});return true;}spend();
      if (k === "q") { let jx = null; try { jx = dlxSonicSensor({ x: p.x, y: p.y || 0, z: p.z }, C.sensor.life); } catch (er) {} a18Fx({ kind: "sensor", p, jx, jxEnd: (fe) => { try { if (fe.t > 0) dlxSensorBlast({ x: fe.p.x, y: fe.p.y || 0, z: fe.p.z }); } catch (er) {} }, t: C.sensor.life, arm: 1 }); }
      else if (k === "e") a18Orb(p, C.gnet.wind, () => { try { dlxGravNet({ x: p.x, y: p.y || 0, z: p.z }, C.gnet.r, C.gnet.life); } catch (er) {} for (const b of a18BotsIn(p, C.gnet.r)) b.gnet = { rm: 0 }; for (const al of allies || []) if (al && al.alive && al.g && Math.hypot(al.g.position.x - p.x, al.g.position.z - p.z) < C.gnet.r) al.gnet = { rm: 0 }; if (P.hp > 0 && Math.hypot(P.x - p.x, P.z - p.z) < C.gnet.r) { player.tagT = Math.max(player.tagT || 0, C.gnet.life); player.tagK = 0.7; } SFX.ab("cbPop", p); }); /* wiki GravNet: 0.4 s windup, 6.5 m, enemies forced to crouch and slowed 70 % until they remove the net (1.5 s channel; a18Tick / botK). Was: b.teth = 8 (a field nothing read offline) */
      else { /* wiki Annihilation: 40 m beam, one bounce off terrain, first enemy touched is cocooned (server: annihPath/annihFirst) */ const eye = pEye(), path = a18AnniPath({ x: eye.x, y: eye.y, z: eye.z }, d, C.annih.range); try { a18AnniBeam(path.segs); } catch (er) { try { xE(er); } catch (e2) {} }
        const t = a18AnniFirst(path.segs, bots, 3); if (t) { t.teth = C.annih.detain; let jx = null; try { jx = dlxAnniCocoon({ x: t.g.position.x, y: t.g.position.y || 0, z: t.g.position.z }, C.annih.detain); } catch (er) {} { const pts = [new THREE.Vector3(P.x, P.y || 0, P.z)]; for (const s of path.segs) pts.push(new THREE.Vector3(s.p.x + s.dir.x * s.len, s.p.y + s.dir.y * s.len, s.p.z + s.dir.z * s.len)); let pi = 0, bd = 1e9; pts.forEach((q, i) => { const dd = Math.hypot(q.x - t.g.position.x, q.z - t.g.position.z); if (dd < bd) { bd = dd; pi = i; } }); a18Fx({ kind: "anni", tg: t, jx, jxEnd: () => {}, t: Math.min(C.annih.detain, 10), wind: 0.5, pts, pi }); } /* 0.5 s windup, 10 s timeout, pulls along the recorded path */ /* 0.5 s windup, 10 s timeout */ } }
      return true; }
    case "Veto": { spend();
      if (k === "c") { const p = a18Aim(7.5); /* fixed-camera probe: cast on the open ground in front (short of the far parapet) */ A.xcut = p; const rm = a18Ring(p, 1, 0xd04a8a, 0.6); rm.visible = false; try { A.xcutH = jxBind(rm, vtxCrosscut({ x: p.x, y: p.y || 0, z: p.z }), 1); } catch (er) {} }
      else if (k === "q") { const q = a18Aim(7); let jx = null; try { jx = vtxChokehold({ x: q.x, y: q.y || 0, z: q.z }, C.choke.life); } catch (er) {} a18Fx({ kind: "choke", p: q, jx, jxEnd: (fe) => { try { if (fe.done) vtxChokeSnare({ x: fe.p.x, y: fe.p.y || 0, z: fe.p.z }, 2.5); } catch (er) {} }, t: C.choke.life, arm: 1 }); }
      else if (k === "e") { const q = a18Aim(C.cept.place), m = a18Ring(q, 0.45, 0x8fe0d0, 0.55); let dev = null; try { dev = vtxInterceptor({ x: q.x, y: q.y || 0, z: q.z }, C.cept.r, 1e9, true); } catch (er) {} A.cept = a18Fx({ kind: "ceptor", st: "idle", m, dev, p: q, t: 1e9 }); say("Interceptor placed · E to activate · F to recall", 1100); } /* wiki Interceptor: "FIRE to place. REACTIVATE to activate", deploys 7 m ahead, 9 s active, 18 m; was: active at once for 30 s (10 m) */
      else { A.evo = C.evo.life; A._evoWas = true; try { a18EvoFPRefresh(true); } catch (er) {} A.stim = C.evo.life; say("Evolution", 900); try { vtxEvolution({ x: P.x, y: P.y || 0, z: P.z }, C.evo.life, { local: true }); } catch (er) {} }
      return true; }
    case "Vyse": { spend();
      if (k === "c") { const m = a18Ring(p, 0.45, 0x8a2af0, 0.35); a18Fx({ kind: "vine", st: "idle", m, p, t: 1e9 }); say("Razorvine placed · F to activate", 1000); } /* wiki Razorvine: lands and stealths (a faint marker for Vyse only); INTERACT creates the zone (xdUse below): 6 s incl. a 0.2 s windup, 6.25 m, 10 damage per 1.25 m an enemy moves inside, 15 % slow. Was: a 15/s damage zone live at once for 30 s */
      else if (k === "q") a18Fx({ kind: "shear", p, jyw: Math.atan2(-d.x, -d.z), t: C.shear.life, arm: 1 });
      else if (k === "e") { A.rose = p; const rm = a18Ring(p, 1, 0xd04a8a, 0.6); try { A.roseH = jxBind(rm, vyxArcRose({ x: p.x, y: p.y || 0, z: p.z }, C.rose.life), 1); } catch (er) {} }
      else { const m = a18Ring(new THREE.Vector3(P.x, 0, P.z), C.garden.r, 0xd04a8a, 0.5); try { jxBind(m, vyxSteelGarden({ x: P.x, y: P.y || 0, z: P.z }, C.garden.r, 4), 1); } catch (er) {} a18Fx({ kind: "garden", m, p: new THREE.Vector3(P.x, 0, P.z), t: C.garden.wind }); }
      return true; }
  }
  return true;
}
// Tejo Stealth Drone / Gekko Thrash: controlled devices on the Owl Drone / Trailblazer control (J.dr: first-person view from the device,
// WASD steers, mouse looks, FIRE = drDart, the body stays put, damage to the body or the timer ends it, drEnd restores the view).
// J.dr.a18 marks these two; drTick / drDart / drEnd are wrapped below, Sova's and Skye's paths are untouched.
// Drone: flies 0.3 .. 4.5 m over the floor at 7 m/s (speed not on the wiki: the Owl Drone's), 6 s; FIRE = a pulse that reveals 3 s and
// suppresses 8 s every enemy within 16 m in its sight, then control ends. Thrash: runs the floor at 11.22 m/s; control time not on the wiki
// (6 s here, as Trailblazer); FIRE = a 13 m lunge over 0.8 s (FIRE again explodes early), exploding on a wall or at its end: 5 m, enemies detained 6 s.
function a18DrStart(kind) { const P = player, C = A18C, gnd = kind === "thrash", fx = -Math.sin(yaw), fz = -Math.cos(yaw); let x = P.x, z = P.z; if (!blocked(P.x + fx * 0.8, P.z + fz * 0.8, 0.25, P.y || 0)) { x += fx * 0.8; z += fz * 0.8; }
  let fl = P.y || 0; try { const g = xFy(x, z, (P.y || 0) + 0.5); if (Number.isFinite(g)) fl = g; } catch (e) {}
  const d = { a18: kind, gnd, p: { x, y: fl + (gnd ? 0.6 : 1.4), z }, x, y: 0, z, t: gnd ? C.thrash.life : C.sdrone.life, yw: yaw, pt: pitch, dcd: 0, h: null };
  try { d.h = gnd ? gkxThrash(x, fl, z, yaw) : typeof kadSdrone === "function" ? kadSdrone({ x, y: fl, z }) : null; } catch (e) {}
  J.dr = d; fireHeld = false; try { setScope(false); } catch (e) {} try { $("xDr").classList.add("on"); } catch (e) {} a18DrPose(d);
  say(gnd ? "Thrash · WASD · click to lunge · X to cancel" : "Stealth Drone · WASD fly · click to pulse · C to cancel", 1300); SFX.ab("drone"); }
// d.p = the device; d.x / y / z = the view the page camera reads (J.dr): the drone's own eye with its model kept just behind it (it filled the
// lower screen), Thrash a chase view 2.6 m behind and 1.2 m over it (first person sat inside the shark model)
function a18DrPose(d) { const sx = Math.sin(yaw), cz = Math.cos(yaw), q = d.p;
  if (d.gnd) { d.x = q.x + sx * 5.0; d.y = q.y + 1.95; d.z = q.z + cz * 5.0; } else { d.x = q.x; d.y = q.y; d.z = q.z; }
  try { if (d.h && d.h.move) { if (d.gnd) d.h.move(q.x, q.y - 0.6, q.z, yaw); else d.h.move(q.x + sx * 0.9, q.y - 0.45, q.z + cz * 0.9); } } catch (e) {} }
function a18DrTick(d, dt) { const C = A18C, q = d.p; d.t -= dt;
  if (d.lunge > 0) { const sp = C.thrash.lunge / C.thrash.lungeT * dt, nx = q.x + d.ld[0] * sp, nz = q.z + d.ld[1] * sp; d.lunge -= dt; if (blocked(nx, nz, 0.25, q.y - 0.5)) return a18DrBoom(d); q.x = nx; q.z = nz; try { const g = xFy(q.x, q.z, q.y); if (Number.isFinite(g) && Math.abs(g + 0.6 - q.y) < 2.5) q.y = g + 0.6; } catch (e) {} a18DrPose(d); if (d.lunge <= 0) return a18DrBoom(d); return; }
  if (d.t <= 0 || player.hp <= 0 || !running) return drEnd();
  const f = jAim(), rx = Math.cos(yaw), rz = -Math.sin(yaw), sp = (d.gnd ? C.thrash.speed : C.sdrone.speed) * dt; if (d.gnd) { const l = Math.hypot(f.x, f.z) || 1; f.x /= l; f.z /= l; }
  const w = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), nx = q.x + (f.x * w + rx * s) * sp, nz = q.z + (f.z * w + rz * s) * sp;
  if (!blocked(nx, q.z, 0.25, q.y - 0.7)) q.x = nx; if (!blocked(q.x, nz, 0.25, q.y - 0.7)) q.z = nz;
  if (d.gnd) { const g = drFloor(q.x, q.z, q.y + 0.5) + 0.6; if (Number.isFinite(g) && Math.abs(g - q.y) < 2.5) q.y = g; }
  else { const fl = drFloor(q.x, q.z, q.y), ny = Math.max(fl + 0.3, Math.min(fl + 4.5, q.y + f.y * w * sp)); if (!blocked(q.x, q.z, 0.25, ny - 0.7)) q.y = ny; }
  a18DrPose(d); }
function a18DrFire(d) { const C = A18C, q = d.p;
  if (d.gnd) { if (d.lunge > 0) return a18DrBoom(d); /* FIRE while lunging: explode early */ d.lunge = C.thrash.lungeT; d.ld = [-Math.sin(yaw), -Math.cos(yaw)]; say("Thrash · lunge", 500); SFX.ab("dash"); return; }
  const e = new RV(q.x, q.y, q.z), hit = [];
  for (const b of bots) { if (!b.alive || !b.g) continue; const v = b.g.position; if (Math.hypot(v.x - q.x, v.z - q.z) > C.sdrone.r || Math.abs(v.y - q.y) > 6) continue; if (!los(e, new RV(v.x, (v.y || 0) + 1.2, v.z))) continue; b.mark = Math.max(b.mark || 0, C.sdrone.reveal); b.supp = Math.max(b.supp || 0, C.sdrone.supp); hit.push(b); }
  try { a18Imp("Tejo_Drone_pop", { x: q.x, y: q.y, z: q.z }); } catch (er) {} try { const r = a18Ring(new THREE.Vector3(q.x, q.y - 1, q.z), C.sdrone.r, 0x3fd0c0, 0.5); a18Fx({ kind: "burst", m: r, t: 0.7 }); } catch (er) {}
  say(hit.length ? "Stealth Drone · " + hit.length + " suppressed" : "Stealth Drone · nobody in sight", 900); if (hit.length) feed("Stealth Drone ▸ " + hit.map((b) => b.name).join(", ")); drEnd(); }
function a18DrBoom(d) { const C = A18C, q = d.p; if (d.boom) return; d.boom = 1; const fl = q.y - 0.6, p = { x: q.x, y: fl, z: q.z }; let n = 0;
  try { gkxThrashBoom(p, C.thrash.r); gkxFlash(); } catch (er) {} for (const b of bots) { if (!b.alive || !b.g) continue; const v = b.g.position; if (Math.hypot(v.x - q.x, v.z - q.z) < C.thrash.r && Math.abs(v.y - fl) < 3) { b.det = Math.max(b.det || 0, C.thrash.detain); n++; } }
  SFX.ab("cbPop", p); say(n ? "Thrash · " + n + " detained" : "Thrash · missed", 900); drEnd(); }
function a18ThrashDetain(list, q, r, dur) { let n = 0; for (const u of list) { if (!u || u.alive === false) continue; const v = u.g ? u.g.position : u; if (!v || !Number.isFinite(v.x) || !Number.isFinite(v.z)) continue;
  if (Math.hypot(v.x - q.x, v.z - q.z) < r && Math.abs((v.y || 0) - (q.y - 0.6)) < 3) { u.det = Math.max(u.det || 0, dur); n++; } } return n; }
{ const drT0 = drTick; drTick = function (dt) { const d = J.dr; if (d && d.a18) return a18DrTick(d, dt); return drT0.apply(this, arguments); }; }
{ const drF0 = drDart; drDart = function () { const d = J.dr; if (d && d.a18) return a18DrFire(d); return drF0.apply(this, arguments); }; }
{ const drE0 = drEnd; drEnd = function () { const d = J.dr; if (d && d.a18) { try { if (d.h && d.h.end) d.h.end(); } catch (e) {} d.h = null; } return drE0.apply(this, arguments); }; }
function a18GnetFree(b) { return !(b.see > 0); } // a netted bot channels the GravNet removal only with no enemy in sight
{ const bk0 = botK; botK = function (b) { let k = bk0.apply(this, arguments); if (b && b.vine > 0) k *= A18C.vine.slow; return b && b.gnet ? (b.gnet.rm > 0 ? 0 : k * A18C.gnet.slow) : k; }; } // GravNet: 70 % slow; standing still while channelling the removal. Razorvine: 15 % slow inside an active zone
function a18Glob(k) { (J.a18gl = J.a18gl || {})[k] = A18C.globule.reclaim; }
function a18DecayB(b, amt) { b.hp = Math.max(1, b.hp - amt * 0.5); } // offline bot decay: half lands now (bots have no decay regen model)
// Iso Kill Contract pocket arena - the client mirror of server/src/arena.js (same numbers): the duel cell is a
// flat 30 x 30 platform with 4 m energy walls and two cover blocks, far outside every map (first cell at x = 10000,
// simultaneous duels stack every 100). The page's movement / prediction / sight all funnel through the blocked /
// groundAt / los globals, so wrapping those three covers the offline sim AND online reconciliation in the arena.
const A18_ARENA_X = 10000, A18_ARENA_STRIDE = 100, A18_ARENA_REACH = 5000, A18_ARENA_HALF = 15, A18_ARENA_WALL_H = 4, A18_ARENA_COVER = [[-6, -5, 3, 2, 1.4], [6, 5, 3, 2, 1.4]];
const a18ArenaIn = (x, z) => Math.abs(x) > A18_ARENA_REACH || Math.abs(z) > A18_ARENA_REACH;
const a18ArenaCell = (x) => A18_ARENA_X + Math.round((x - A18_ARENA_X) / A18_ARENA_STRIDE) * A18_ARENA_STRIDE;
function a18ArenaGround(x, z, y) { return Math.abs(x) <= A18_ARENA_HALF && Math.abs(z) <= A18_ARENA_HALF ? 0 : (y || 0) - 10; }
function a18ArenaBlocked(x, z, r, y, h) { h = h || 1.8; if (x - r < -A18_ARENA_HALF || x + r > A18_ARENA_HALF || z - r < -A18_ARENA_HALF || z + r > A18_ARENA_HALF) return true;
  for (const [cx, cz, w, d, hh] of A18_ARENA_COVER) if (y < hh && y + h > 0 && x + r > cx - w / 2 && x - r < cx + w / 2 && z + r > cz - d / 2 && z - r < cz + d / 2) return true; return false; }
function a18ArenaCast(o, d, max) { let best = Infinity; // slab tests: floor, 4 walls, cover blocks (mirror of arena.js castA)
  if (Math.abs(d[1]) > 1e-9) { const t = -o[1] / d[1]; if (t > 1e-6 && t < max) { const px = o[0] + d[0] * t, pz = o[2] + d[2] * t; if (Math.abs(px) <= A18_ARENA_HALF && Math.abs(pz) <= A18_ARENA_HALF) best = t; } }
  for (const a of [0, 2]) for (const sg of [1, -1]) { const dd = d[a]; if (Math.abs(dd) < 1e-9) continue; const t = (sg * A18_ARENA_HALF - o[a]) / dd; if (t <= 1e-6 || t >= max) continue; const py = o[1] + d[1] * t, pq = o[2 - a] + d[2 - a] * t; if (py >= 0 && py <= A18_ARENA_WALL_H && Math.abs(pq) <= A18_ARENA_HALF && t < best) best = t; }
  for (const [cx, cz, w, d2, hh] of A18_ARENA_COVER) { const mn = [cx - w / 2, 0, cz - d2 / 2], mx = [cx + w / 2, hh, cz + d2 / 2]; let t0 = 0, t1 = max, ok = true;
    for (let a = 0; a < 3; a++) { if (Math.abs(d[a]) < 1e-9) { if (o[a] < mn[a] || o[a] > mx[a]) { ok = false; break; } continue; } let ta = (mn[a] - o[a]) / d[a], tb = (mx[a] - o[a]) / d[a]; if (ta > tb) { const q = ta; ta = tb; tb = q; } if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) { ok = false; break; } }
    if (ok && t0 > 1e-6 && t0 < max && t0 < best) best = t0; }
  return best; }
function a18ArenaShell(ox) { // the visible cell, styled toward the real Kill Contract arena (dark platform, glowing Iso-blue energy walls with a bright grid + top rail, two cover blocks); still an approximation, not Riot's hex-field shader
  const g = new THREE.Group(); g.userData.jp = 1; /* not a pooled mesh: freed as a group */
  const floor = new THREE.Mesh(new THREE.BoxGeometry(A18_ARENA_HALF * 2, 0.2, A18_ARENA_HALF * 2), new THREE.MeshLambertMaterial({ color: 0x232a36 })); floor.position.set(0, -0.1, 0); g.add(floor);
  const edgeM = new THREE.MeshBasicMaterial({ color: 0x6a8cf0 });
  for (const [ex, ez, ew, ed] of [[0, -A18_ARENA_HALF + .1, A18_ARENA_HALF * 2, .18], [0, A18_ARENA_HALF - .1, A18_ARENA_HALF * 2, .18], [-A18_ARENA_HALF + .1, 0, .18, A18_ARENA_HALF * 2], [A18_ARENA_HALF - .1, 0, .18, A18_ARENA_HALF * 2]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(ew, .06, ed), edgeM); e.position.set(ex, .03, ez); g.add(e); } // glowing floor rim
  const wallM = () => new THREE.MeshBasicMaterial({ color: 0x4a6cf0, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const lineM = () => new THREE.LineBasicMaterial({ color: 0x8ab0ff, transparent: true, opacity: .55 });
  for (const [rx, rz, ry] of [[0, -A18_ARENA_HALF, 0], [0, A18_ARENA_HALF, 0], [-A18_ARENA_HALF, 0, Math.PI / 2], [A18_ARENA_HALF, 0, Math.PI / 2]]) {
    const geo = new THREE.PlaneGeometry(A18_ARENA_HALF * 2, A18_ARENA_WALL_H, 8, 3);
    const w = new THREE.Mesh(geo, wallM()); w.position.set(rx, A18_ARENA_WALL_H / 2, rz); w.rotation.y = ry; g.add(w);
    const grid = new THREE.LineSegments(new THREE.WireframeGeometry(geo), lineM()); grid.position.copy(w.position); grid.rotation.y = ry; g.add(grid); // the energy-field shimmer
    const rail = new THREE.Mesh(new THREE.BoxGeometry(A18_ARENA_HALF * 2, .12, .12), edgeM); rail.position.set(rx, A18_ARENA_WALL_H, rz); rail.rotation.y = ry; g.add(rail); }
  for (const [cx, cz, w, d, hh] of A18_ARENA_COVER) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), new THREE.MeshLambertMaterial({ color: 0x39445c, emissive: 0x2a4aaa, emissiveIntensity: 0.55 })); b.position.set(cx, hh / 2, cz); g.add(b);
    const be = new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), lineM()); be.position.copy(b.position); g.add(be); }
  g.position.set(ox, 0, 0); scene.add(g); return g; }
function a18ArenaShell0(ox) { // the visible cell, styled toward the real Kill Contract arena (dark platform, glowing Iso-blue energy walls with a bright grid + top rail, two cover blocks); still an approximation, not Riot's hex-field shader
  const g = new THREE.Group(); g.userData.jp = 1; /* not a pooled mesh: freed as a group */
  const floor = new THREE.Mesh(new THREE.BoxGeometry(A18_ARENA_HALF * 2, 0.2, A18_ARENA_HALF * 2), new THREE.MeshLambertMaterial({ color: 0x232a36 })); floor.position.set(0, -0.1, 0); g.add(floor);
  const edgeM = new THREE.MeshBasicMaterial({ color: 0x6a8cf0 });
  for (const [ex, ez, ew, ed] of [[0, -A18_ARENA_HALF + .1, A18_ARENA_HALF * 2, .18], [0, A18_ARENA_HALF - .1, A18_ARENA_HALF * 2, .18], [-A18_ARENA_HALF + .1, 0, .18, A18_ARENA_HALF * 2], [A18_ARENA_HALF - .1, 0, .18, A18_ARENA_HALF * 2]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(ew, .06, ed), edgeM); e.position.set(ex, .03, ez); g.add(e); } // glowing floor rim
  const wallM = () => new THREE.MeshBasicMaterial({ color: 0x4a6cf0, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const lineM = () => new THREE.LineBasicMaterial({ color: 0x8ab0ff, transparent: true, opacity: .55 });
  for (const [rx, rz, ry] of [[0, -A18_ARENA_HALF, 0], [0, A18_ARENA_HALF, 0], [-A18_ARENA_HALF, 0, Math.PI / 2], [A18_ARENA_HALF, 0, Math.PI / 2]]) {
    const geo = new THREE.PlaneGeometry(A18_ARENA_HALF * 2, A18_ARENA_WALL_H, 8, 3);
    const w = new THREE.Mesh(geo, wallM()); w.position.set(rx, A18_ARENA_WALL_H / 2, rz); w.rotation.y = ry; g.add(w);
    const grid = new THREE.LineSegments(new THREE.WireframeGeometry(geo), lineM()); grid.position.copy(w.position); grid.rotation.y = ry; g.add(grid); // the energy-field shimmer
    const rail = new THREE.Mesh(new THREE.BoxGeometry(A18_ARENA_HALF * 2, .12, .12), edgeM); rail.position.set(rx, A18_ARENA_WALL_H, rz); rail.rotation.y = ry; g.add(rail); }
  for (const [cx, cz, w, d, hh] of A18_ARENA_COVER) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), new THREE.MeshLambertMaterial({ color: 0x39445c, emissive: 0x2a4aaa, emissiveIntensity: 0.55 })); b.position.set(cx, hh / 2, cz); g.add(b);
    const be = new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), lineM()); be.position.copy(b.position); g.add(be); }
  g.position.set(ox, 0, 0); scene.add(g); return g; }
function a18ArenaFree(g) { if (!g) return; for (const c of [...g.children]) { g.remove(c); if (c.geometry && c.geometry.dispose) c.geometry.dispose(); const t = c.material; if (t && t.dispose) t.dispose(); } scene.remove(g); }
const a18Blk0 = blocked; blocked = function (x, z, r, y) { return a18ArenaIn(x, z) ? a18ArenaBlocked(x - a18ArenaCell(x), z, r, y || 0, 1.8) : a18Blk0(x, z, r, y); };
const a18Gnd0 = groundAt; groundAt = function (x, z, r, y) { return a18ArenaIn(x, z) ? a18ArenaGround(x - a18ArenaCell(x), z, y) : a18Gnd0(x, z, r, y); };
const a18Los0 = los; los = function (a, b) { const ia = a18ArenaIn(a[0], a[2]), ib = a18ArenaIn(b[0], b[2]); if (ia !== ib) return false; if (!ia) return a18Los0(a, b);
  const q = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(q[0], q[1], q[2]); if (len < 0.01) return true;
  const d = [q[0] / len, q[1] / len, q[2] / len]; return a18ArenaCast([a[0] - a18ArenaCell(a[0]), a[1], a[2]], d, Math.max(0, len - 0.4)) === Infinity; };
function a18Duel(t) { const A = J.a18, C = A18C; A.duel = C.kc.duel; A.duelT = t; t.duel = C.kc.duel; t.supp = C.kc.supp; const p = new THREE.Vector3(player.x, player.y, player.z); A.duelHome = p; t.duelHome = t.g.position.clone(); A.duelM = a18ArenaShell(A18_ARENA_X); player.x = A18_ARENA_X - 4; player.y = 0.1; player.z = 0; player.vy = 0; t.g.position.set(A18_ARENA_X + 4, 0.1, 0); say("Kill Contract", 1000); SFX.ab("rewind"); }
function a18Tick(dt) {
  try { a18OdHud(); } catch (e) {}
  J.medClock=(J.medClock||0)+dt;for(const u of [player].concat(bots,typeof allies!=="undefined"?allies:[]))if(u)MeddleDecay.tick(u,J.medClock,u===player?u.hp>0:u.alive,u.mx||100);

  { const A = J.a18; if (A && A.starQ && A.starQ.length) { const tn = performance.now() / 1000; for (let i = A.starQ.length - 1; i >= 0; i--) if (tn >= A.starQ[i]) { A.starQ.splice(i, 1); A.stars = Math.min((K().mx && K().mx.c) || 5, A.stars + 1); say("Star reformed", 700); } } } // Dissipate: the star returns after 25 s (wiki Nebula)

  if (!J.a18) return; const A = J.a18, C = A18C, P = player, T = dt;
  A.haste = Math.max(0, A.haste - dt); A.stim = Math.max(0, A.stim - dt); A.jam = Math.max(0, A.jam - dt); A.supp = Math.max(0, A.supp - dt);
  for (const b of bots) if (b && b.jamB > 0) b.jamB -= dt; /* Steel Garden: weapon jam runs down */
  for (const b of bots) if (b && b.supp > 0) b.supp -= dt; /* KAY/O suppression runs down (ZERO/point 8 s, NULL/cmd 4 s) */
  for (const b of bots) if (b && b.vine > 0) b.vine -= dt; /* Razorvine slow window, refreshed while inside an active zone */
  for (const b of bots) if (b && b.gnet) { if (!b.alive) { b.gnet = null; continue; } b.cr = true; const g = b.gnet; g.rm = a18GnetFree(b) ? g.rm + dt : 0; if (g.rm >= C.gnet.rm - 1e-9) { b.gnet = null; say(b.name + " removed the GravNet", 700); } } /* GravNet: crouched (pose), slowed (botK), the removal channel runs while the bot has no enemy in sight (the Spycam dart rule) and restarts when it sees one */
  if (A.lsN > 0 && !J.dash) { A.lsN--; if (P.hp > 0 && running && J.pick === "Waylay") { const dk = jDashKeys(); J.dash = window.ValorantFeel.dash(dk.f, dk.s, yaw, C.ls.dash, C.ls.time); SFX.ab("dash"); } } /* Lightspeed FIRE: the second dash */
  if (A.xcutTp > 0) { A.xcutTp -= dt; if (A.xcutTp <= 0 && A.xcut) { try { vtxCrosscutTP({ x: P.x, y: P.y || 0, z: P.z }, { x: A.xcut.x, y: A.xcut.y || 0, z: A.xcut.z }, { caster: true }); if (A.xcutH) A.xcutH.end(); A.xcutH = null; } catch (er) {} P.x = A.xcut.x; P.z = A.xcut.z; P.y = A.xcut.y; A.xcut = 0; SFX.ab("dash"); } } /* Crosscut arrival */
  a18RefractFx(!!A.mark && !(A.markW > 0) && !(A.refTr > 0) && P.hp > 0, A.refTr > 0 && P.hp > 0);
  if (A.mark && !(A.refTr > 0)) { if (A.markW > 0) A.markW -= dt; if ((A.markT -= dt) <= 0) { A.mark = 0; A.markT = 0; say("Refract faded", 700); } }
  if (A.refTr > 0 && (A.refTr -= dt) <= 0 && A.mark) { const m = A.mark; try { wayxRefractReturn({ x: m.x, y: m.y || 0, z: m.z }); } catch (e) {} P.x = m.x; P.y = m.y; P.z = m.z; P.vy = 0; A.mark = 0; A.refTr = 0; try { const f = jAim(); xFlashPlayer(new THREE.Vector3(P.x + f.x, (P.y || 0) + 1.5 + f.y, P.z + f.z), A18WAY.refract.blind); } catch (e) {} }
  if (A.gateTp > 0) { A.gateTp -= dt; if (A.gateTp <= 0 && A.gate) { try { yoxGatecrashTP({ x: P.x, y: P.y, z: P.z }); if (A.gateH) yoxEnd(A.gateH); A.gateH = null; } catch (e) {} P.x = A.gate.x; P.y = A.gate.y; P.z = A.gate.z; A.gate = 0; SFX.ab("dash"); } }
  if (A.driftReturn > 0) A.driftReturn = Math.max(0, A.driftReturn - dt);
  if (A.drift > 0 && (A.drift -= dt) <= 0) a18DriftFinish(A);
  if (A.driftWind > 0 && (A.driftWind -= dt) <= 0 && P.hp > 0) {
    A.driftWind = 0; A.drift = C.drift.life;
    if (J.eq?.k === "x" && J.eq.st === "rec") J.eq = null;
    try { yoxDriftEnter({ x: P.x, y: P.y, z: P.z }); A.driftV = yoxDriftVeil(C.drift.life); } catch (e) {}
  } if (A.od > 0) A.od -= dt; a18OdEdge(A.od > 0 && P.hp > 0);  if (A.evo > 0) { A.evo -= dt; if (P.hp > 0) P.hp = Math.min(100, P.hp + C.evo.hps * dt); if (A.evo <= 0 && A._evoWas) { A._evoWas = false; try { a18EvoFPRefresh(false); } catch (er) {} } }
  if (A.ncmd > 0) { A.ncmd -= dt; if (A.ovl) A.ovl.position.set(P.x, (P.y || 0), P.z); if (A.ncmd <= 0 && A.ovl) { a18KFree(A.ovl); A.ovl = null; } }
  if (A.shieldT > 0 && (A.shieldT -= dt) <= 0) A.shield = 0;
  if (A.ndy > 0) { A.ndy -= dt; if (A.ndy <= 0 && P.hp <= 0) { P.hp = 100; A.ndyK = 10; say("Back · get a kill or assist in 10 s", 1400); } }
  if (A.ndyK > 0 && (A.ndyK -= dt) <= 0 && P.hp > 0) { A.ndyK = 0; say("Not Dead Yet ended", 900); try { pDie("Not Dead Yet", "Ability"); } catch (e) { P.hp = 0; } } /* wiki: a kill or assist after the revive keeps you alive, else you die again */
  if (P.hp <= 0 && J.pick === "Clove" && A.ndyT <= 0 && J.ult >= K().u) A.ndyT = C.ndy.window; else if (P.hp > 0) A.ndyT = 0;
  if (A.ndyT > 0) A.ndyT -= dt;
  if (A.hov) hushHoverTick(A, dt);
  if (J.pick === "Hush" || XHTK.m.length) hushTkTick();
  if (A.flowT > 0) { A.flowT -= dt; if (P.y > groundAt(P.x, P.z, 0.3, P.y) + 0.05) { P.vy = 0; } if (A.flowT <= 0) { const dd = Math.cos(pitch), f = jAim(); J.dash = window.ValorantFeel.dash(1, 0, yaw, C.flow.dist * Math.max(0.3, dd), C.flow.dist / C.flow.speed); P.vy = Math.min(10 / (C.flow.dist / C.flow.speed), Math.max(0, f.y) * C.flow.speed); } }
  if (A.levs && A.levs.length) { for (let i = A.levs.length - 1; i >= 0; i--) { const l = A.levs[i]; l.t -= dt; if (!l.b.alive || l.t <= 0) { if (l.b.alive) l.b.g.position.y = l.y0; A.levs.splice(i, 1); } else l.b.g.position.y = l.y0 + 2.2 * Math.min(1, (C.susp.lev - l.t) / 0.4); } }
  if (A.dtapW > 0 && (A.dtapW -= dt) <= 0) { A.dtapW = 0; A.shield = 1; A.shieldT = C.dtap.life; }
  if (A.kcT > 0 && (A.kcT -= dt) <= 0) { const t = A.kcTg; A.kcTg = null; if (t && t.alive && P.hp > 0) { try { isoxKCCast({ x: t.g.position.x, y: t.g.position.y || 0, z: t.g.position.z }); } catch (e) {} a18Duel(t); } }
  if (A.cpWind > 0) { A.cpWind -= dt; if (A.cpPos) { P.x = A.cpPos.x; P.y = A.cpPos.y; P.z = A.cpPos.z; try { yaw = A.cpPos.yaw; pitch = A.cpPos.pitch; } catch (er) {} } if (A.cpWind <= 0) { A.cpPos = null; A.haste = A.cpHaste || C.cpaths.haste; } } /* aim and movement locked for the 1.6 s windup */
  if (A.gear > 0) { if (!xBpOn()) A.fuel = Math.max(0, A.fuel - C.gear.drain * dt); /* buy phase: no energy drain */ if (A.fuel <= 0) A.gear = 0; else A.haste = Math.max(A.haste, 0.3); }
  else if (J.pick === "Neon" && A.fuel < C.fuel.max) A.fuel = Math.min(C.fuel.max, A.fuel + C.gear.regen * dt);
  if (A.rcT > 0) { A.rcT -= dt; if (A.rcT <= 0) { const mx = (K().mx && K().mx.e) || 1; if (J.e < mx) { J.e++; say("Signature ready · E", 700); } A.rcT = J.e < mx ? (A18RC[J.pick] || 0) : 0; } } /* timed signature recharge (A18RC) */
  if (J.pick === "Viper" && !A.cloudOn && !A.toxOn && A.fuel < C.fuel.max) A.fuel = Math.min(C.fuel.max, A.fuel + C.fuel.regen * dt);
  if ((A.cloudOn || A.toxOn) && A.fuel > 0) A.fuel = Math.max(0, A.fuel - C.fuel.drain * (A.cloudOn && A.toxOn ? 2 : 1) * dt); // both smokes drain twice as fast
  if (A.fuel <= 0 && (A.cloudOn || A.toxOn)) { A.cloudOn = A.toxOn = 0; if (A.cloudM) { a18SmokeEnd(A.cloudM); A.cloudM = 0; } if (A.screenM) { a18ToxEnd(A.screenM); A.screenM = 0; } say("Out of fuel", 700); }
  if (A.pit) { A.pitAge = (A.pitAge || 0) + dt; const pg = Math.max(0, Math.min(1, (A.pitAge - 1) / 5)), pr = C.pit.r * (0.2 + 0.8 * pg), pc = A.pitP || P; /* Viper's Pit: 1 s channel, then 5 s of spreading from the caster; the cloud stays where it was cast */
    if (A.pitM && pg < 1 || A.pitM && A.pitM.scale.x * 4 < C.pit.r - 0.01) { A.pitM.scale.setScalar(pr / 4); a18VipFix(A.pitM); const rec = J.smokes.find((q) => q.m === A.pitM); if (rec) rec.r = pr; }
    if (A.pitAge > 1) for (const b of a18BotsIn(new THREE.Vector3(pc.x, 0, pc.z), pr, 6)) { a18DecayB(b, C.pit.decay * dt); b.blind = Math.max(b.blind || 0, 0.5); } }  /* no self-heal: Viper's Pit has none in VALORANT (wiki) */
  if (J.a18gl) for (const k in J.a18gl) { J.a18gl[k] -= dt; if (J.a18gl[k] <= 0) { J[k] = Math.min(1, J[k] + 1); delete J.a18gl[k]; } }
  if (A.duel > 0) { A.duel -= dt; const t = A.duelT; if (A.duel <= 0 || !t || !t.alive) { P.x = A.duelHome.x; P.y = A.duelHome.y; P.z = A.duelHome.z; P.vy = 0; if (t && t.alive) { t.g.position.copy(t.duelHome); t.duel = 0; } if (A.duelM) { a18ArenaFree(A.duelM); A.duelM = 0; } A.duel = 0; } }
  const F = J.a18fx; if (!F) return; let w = 0;
  for (let i = 0; i < F.length; i++) { const e = F[i]; e.t -= dt; let keep = true;
    switch (e.kind) {
      case "gwell": { if (e.t <= C.star.wellPull) { for (const b of a18BotsIn(e.p, C.star.wellR)) { const d = [e.p.x - b.g.position.x, e.p.z - b.g.position.z], l = Math.hypot(d[0], d[1]) || 1; b.g.position.x += d[0] / l * 4 * dt; b.g.position.z += d[1] / l * 4 * dt; b.vuln = C.star.wellVuln; } for (const al of allies || []) if (al && al.alive && al.g && Math.hypot(al.g.position.x - e.p.x, al.g.position.z - e.p.z) < C.star.wellR) { const d = [e.p.x - al.g.position.x, e.p.z - al.g.position.z], l = Math.hypot(d[0], d[1]) || 1; al.g.position.x += d[0] / l * 4 * dt; al.g.position.z += d[1] / l * 4 * dt; al.vuln = C.star.wellVuln; } if (P.hp > 0) { const dx = e.p.x - P.x, dz = e.p.z - P.z, l = Math.hypot(dx, dz) || 1; if (l < C.star.wellR) { P.x += dx / l * Math.min(l, 4 * dt); P.z += dz / l * Math.min(l, 4 * dt); } } } if (e.t <= 0) { if (e.m) { const rm0 = e.m; setTimeout(() => jRel(rm0), (e.tail || 0) * 1000); } keep = false; } break; }
      case "nova": if (e.t <= 0) { for (const b of a18BotsIn(e.p, C.star.novaR)) xConcuss(b, C.star.novaConcuss); for (const al of allies || []) if (al && al.alive && al.g && Math.hypot(al.g.position.x - e.p.x, al.g.position.z - e.p.z) < C.star.novaR) xConcuss(al, C.star.novaConcuss); if (P.hp > 0 && Math.hypot(P.x - e.p.x, P.z - e.p.z) < C.star.novaR) xConcuss(P, C.star.novaConcuss); SFX.ab("cbPop", e.p); if (e.m) { const rm0 = e.m; setTimeout(() => jRel(rm0), 1700); /* the eruption plays 1.6 s past the detonation; the module dies with its ring */ } keep = false; } break;
      case "stimz": if (Math.hypot(P.x - e.p.x, P.z - e.p.z) < C.stim.r && P.hp > 0) A.stim = Math.max(A.stim, 0.5); if (e.t <= 0) { jRel(e.m); keep = false; } break;
      case "orbital": if (e.t <= 0) { e.life -= dt; for (const b of a18BotsIn(e.p, C.orbital.r)) jHit(b, C.orbital.dps * dt, "Orbital Strike"); if (Math.hypot(P.x - e.p.x, P.z - e.p.z) < C.orbital.r && P.hp > 0) hurt(P, C.orbital.dps * dt, "Orbital Strike"); if (e.life <= 0) { jRel(e.m); keep = false; } } break;
      case "decay": if (e.t <= 0) { for (const b of a18BotsIn(e.p, e.r)) a18DecayB(b, e.amt); SFX.ab("cbPop", e.p); keep = false; } break;
      case "tide": case "conting": case "reckon": { if (e.kind === "reckon") { if (e.wind == null) e.wind = C.reckon.wind; if (e.wind > 0) { e.wind -= dt; break; } if (!e.stopped) { e.runT = (e.runT || 0) + dt; if (e.runT >= C.reckon.stop) { e.stopped = true; e.stopT = C.reckon.stop; break; } } else { e.stopT -= dt; if (e.stopT <= 0) { try { if (e.jx && e.jx.end) e.jx.end(); } catch (er) {} jRel(e.m); keep = false; } break; } } e.p.addScaledVector(e.d, (e.kind === "tide" ? C.tide.speed : e.kind === "conting" ? (e.sp || C.conting.speed) : C.reckon.speed) * dt); { let fy = 0; try { fy = xFy(e.p.x, e.p.z, (Number.isFinite(e.fy) ? e.fy : P.y || 0) + 0.6); if (Number.isFinite(e.fy) && Math.abs(fy - e.fy) > 1.5) fy = e.fy; } catch (er) {} e.fy = fy; e.m.position.set(e.p.x, fy + 0.06, e.p.z); try { if (e.jx && e.jx.setPos) e.jx.setPos({ x: e.p.x, y: fy + (e.ph || 0), z: e.p.z }); } catch (er) {} } /* the moving wall rides the floor it crosses (was y 0) */ if (e.kind === "tide") for (const b of a18BotsIn(e.p, 2)) b.hind = C.tide.slow; if (e.kind === "reckon") for (const b of a18BotsIn(e.p, C.reckon.near)) if (!e.hit.includes(b)) { e.hit.push(b); b.blind = Math.max(b.blind || 0, C.reckon.near); b.hind = C.reckon.slow; } if (e.t <= 0) { try { if (e.jx && e.jx.end) e.jx.end(); } catch (er) {} jRel(e.m); keep = false; } break; }
      case "bassq": if (e.t <= 0) { if (e.wind == null) e.wind = C.bassq.wind; if ((e.wind -= dt) > 0) break; for (const b of a18StripBots(e.p, e.d, C.bassq.dist, C.bassq.w)) { const d = [b.g.position.x - e.p.x, b.g.position.z - e.p.z], l = Math.hypot(d[0], d[1]) || 1; b.g.position.x += d[0] / l * C.bassq.knock; b.g.position.z += d[1] / l * C.bassq.knock; b.hind = C.bassq.slow; } const px = P.x - e.p.x, pz = P.z - e.p.z, pl = Math.hypot(px, pz) || 1; if (pl < C.bassq.dist && (px * e.d.x + pz * e.d.z) / pl > 0.5) { player.tagT = Math.max(player.tagT || 0, C.bassq.slow); player.tagK = .5; a18Deafen(C.bassq.deafen); say("Deafened \u00b7 Bassquake", 1200); } SFX.ab("cbPop", e.p); keep = false; } break;
      case "pull": if (e.t <= 0) { for (const b of a18BotsIn(e.p, C.displ.r)) { const d = [e.p.x - b.g.position.x, e.p.z - b.g.position.z], l = Math.hypot(d[0], d[1]) || 1; b.g.position.x += d[0] / l * Math.min(l, C.displ.pull); b.g.position.z += d[1] / l * Math.min(l, C.displ.pull); xConcuss(b, C.displ.concuss); } keep = false; } break;
      case "susp": { const A = J.a18; if (e.jx && e.jx.pos) e.p.copy(e.jx.pos); else { e.d.lerp(jAim(), Math.min(1, 5 * dt)).normalize(); e.p.addScaledVector(e.d, C.susp.speed * dt); } const fl = (typeof xFy === "function" ? xFy(e.p.x, e.p.z, e.p.y + 0.5) : 0), t = a18BotsIn(e.p, 1.2)[0]; if (t || e.t <= 0 || A.suspPop || e.p.y <= fl + 0.25) { /* wiki Suspension: detonates on an agent, a horizontal surface, REACTIVATE or after 2 s; lifts every agent within ~7 m for 4 s (no suppression); Hush is not lifted */ A.levs = A.levs || []; for (const b of a18BotsIn(e.p, C.susp.r)) if (b.alive && !A.levs.some((l) => l.b === b)) { A.levs.push({ b, y0: b.g.position.y, t: C.susp.lev }); b.teth = Math.max(b.teth || 0, C.susp.lev); } try { if (e.jx && e.jx.burst) e.jx.burst(e.p); else if (e.jx && e.jx.end) e.jx.end(); } catch (er) {} A.suspOn = false; A.suspPop = false; keep = false; } break; }
      case "div": case "wallg": case "meshw": case "paths": case "garden": if (e.kind === "paths" && !e.done && e.t <= 0) { e.done = true; for (const b of a18StripBots(e.p, e.d, C.cpaths.len, C.cpaths.w)) b.hind = C.cpaths.hinder; } if (e.kind === "garden" && !e.done && e.t <= 0) { e.done = true; for (const b of a18BotsIn(e.p, C.garden.r)) b.jamB = C.garden.jam; } if (e.t <= 0) { if (e.m) jRel(e.m); keep = false; } break;
      case "pulses": if (e.led) e.led.material.opacity = e.t < 0.22 ? 1 : 0.1; if (e.t <= 0) { const fall = d => e.inner == null ? e.dmg : d <= e.inner ? e.dmg : e.dmg - (e.dmg - e.dmgOut) * (d - e.inner) / (e.r - e.inner); for (const b of a18BotsIn(e.p, e.r)) jHit(b, fall(Math.hypot(b.g.position.x - e.p.x, b.g.position.z - e.p.z)), e.name); if (e.inner != null) { for (const al of allies) if (al && al.alive) { const dd = Math.hypot(al.g.position.x - e.p.x, al.g.position.z - e.p.z); if (dd <= e.r) jHit(al, fall(dd) / 3, e.name); } const dp = Math.hypot(P.x - e.p.x, P.z - e.p.z); if (P.hp > 0 && dp <= e.r) hurt(P, fall(dp), e.name); try { const gy0 = groundAt(e.p.x, e.p.z, 0.3, typeof player !== "undefined" ? player.y : 3); a18ArmagBoom(e.p.x, Number.isFinite(gy0) ? gy0 : 0, e.p.z, 1.3); } catch (err) {} } if (e.name === "FRAG/ment") a18Imp("KAYO_Frag_pop", e.p, 400); else SFX.ab("cbPop", e.p); const bm = a18Ring(e.p, e.r, e.name === "Guided Salvo" ? 0xff6a3a : 0xffa03a, 0.75); try { const gy = groundAt(e.p.x, e.p.z, 0.3, typeof player !== "undefined" ? player.y : 3); if (Number.isFinite(gy)) bm.position.y = gy + 0.06; } catch (err) {} a18Fx({ kind: "burst", m: bm, t: 0.45 }); if (e.name === "FRAG/ment") { a18KRing(e.p, e.r, 0xe6f8ff, 0.55); a18KRing(e.p, e.inner * 1.6, 0x9ff0ff, 0.3); } if (--e.left > 0) e.t = e.gap; else { if (e.can) a18KFree(e.can); keep = false; } } break;
      case "kring": { e.age += dt; const k = e.age / e.life; if (k >= 1) { jRel(e.m); keep = false; } else { e.m.scale.setScalar(Math.max(0.01, e.r * (1 - (1 - k) * (1 - k)))); e.m.material.opacity = 0.7 * (1 - k); } break; }
      case "crack": { e.age += dt; const u = Math.min(1, e.age / e.life); e.m.material.opacity = 0.95 * Math.pow(1 - u, 1.2); if (u >= 1) { scene.remove(e.m); e.m.geometry.dispose(); e.m.material.dispose(); keep = false; } break; }
      case "burst": if (e.t <= 0) { jRel(e.m); keep = false; } break; /* short-lived impact ring (Guided Salvo / FRAG/ment detonations had no mesh at all) */
      case "boom": if (e.t <= 0) { for (const b of a18BotsIn(e.p, e.ro || e.r)) jHit(b, e.dmgOut != null && Math.hypot(b.g.position.x - e.p.x, b.g.position.z - e.p.z) > e.r ? e.dmgOut : e.dmg, e.name); try { if (e.name === "Mosh Pit") gkxMoshBoom({ x: e.p.x, y: e.p.y || 0, z: e.p.z }, e.r); } catch (er) {} SFX.ab("cbPop", e.p); keep = false; } break;
      case "armag": if (e.t <= 0) { SFX.flash(); a18Fx({ kind: "armagchain", p: e.p.clone(), d: e.d.clone(), age: 0, fired: [], grp: a18ArmagGroup(e.p.x, e.p.z, e.d.x, e.d.z, false) }); keep = false; } break;
      /* wiki Armageddon: 16 segments x 2 m, 12 m wide; segment i starts 0.25 s after i-1 and detonates 4x at 0.25 s for 60 each (offline mirror of server agents18.js) */
      case "quakefx": { e.age += dt; const A = e.age; for (const it of e.items) { const m = it.m;
        if (it.t === "spike") { const u = Math.max(0, A - it.d), up = Math.min(1, u / 0.12), dn = Math.max(0, (u - 0.7) / 0.6); m.scale.y = Math.max(0.01, it.h * up * (1 - dn)); }
        else if (it.t === "rock") { it.v[1] -= 22 * dt; m.position.x += it.v[0] * dt; m.position.y = Math.max(m.position.y + it.v[1] * dt, 0.05); m.position.z += it.v[2] * dt; m.rotation.x += it.r[0] * dt; m.rotation.y += it.r[1] * dt; }
        else if (it.t === "smoke") { const u = Math.max(0, A - it.d); m.position.y += it.v * dt * Math.max(0.2, 1 - u / 1.5); m.scale.setScalar(it.s0 * (1 + u * 1.6)); m.visible = A >= it.d; } }
        e.mats.spike.opacity = e.mats.spike2.opacity = Math.max(0, Math.min(1, (1.3 - A) / 0.5)); e.mats.rock.opacity = Math.min(1, Math.max(0, (1.4 - A) / 0.5)); e.mats.smoke.opacity = 0.4 * Math.max(0, 1 - A / 1.7); e.mats.crack.opacity = Math.max(0, Math.min(1, (e.life - A) / 1.2));
        if (A >= e.life) { for (const it of e.items) { scene.remove(it.m); if (it.t === "crack") it.m.geometry.dispose(); } for (const k in e.mats) e.mats[k].dispose(); keep = false; } break; }
      case "acidfx": { e.age += dt; const A = e.age; for (const it of e.items) { const m = it.m; if (it.t === "pool") { const g = Math.min(1, Math.max(0, (A - 0.18) / 0.45)); m.scale.setScalar(Math.max(0.05, e.r * (1 - Math.pow(1 - g, 3)) * (1 + Math.sin(A * 3) * 0.015))); m.material.uniforms.uT.value = A; } else if (it.t === "drop") { const u = A - it.d; if (u < 0 || u > it.tt) { m.visible = false; } else { m.visible = true; m.position.set(it.x0 + it.vx * u, it.y0 + it.vy * u - 4.9 * u * u, it.z0 + it.vz * u); } } else if (it.t === "bub") { const ph = (A * 0.52 + it.ph) % 1.0; m.visible = ph < 0.78; if (m.visible) { const s = it.sc * (0.35 + 0.9 * ph); m.scale.set(s, s * 1.2, s); m.position.set(it.x, it.y + 0.16 * ph, it.z); } } else { const u = Math.max(0, A - it.d), up = Math.min(1, u / 0.1), dn = Math.min(1, Math.max(0, (u - 0.3) / 0.35)); m.scale.y = Math.max(0.01, it.h * up * (1 - dn)); m.visible = dn < 1; } }
        e.mats.pool.uniforms.uFade.value = e.online ? 1 : Math.max(0, Math.min(1, (e.life - A) / 0.8)); if (!e.online && A >= e.life) { a18AcidFree(e); keep = false; } if (e.dead) keep = false; break; }
      case "flare": { e.age += dt; const u = Math.min(1, e.age / e.life); e.sp.scale.setScalar(e.size * (0.4 + u * 1.1)); e.sp.material.opacity = 1 - u; if (u >= 1) { scene.remove(e.sp); e.sp.material.dispose(); keep = false; } break; }
      case "armagboom": { e.age += dt; const u = Math.min(1, e.age / e.life), sc = 0.6 + u * 2.6; e.core.scale.set(sc * (e.size || 1), sc * 1.3 * (e.size || 1), sc * (e.size || 1)); e.core.material.opacity = 0.6 * Math.pow(1 - u, 1.4); e.core.material.color.setHex(u < 0.35 ? 0xffb030 : u < 0.7 ? 0xff6810 : 0xb02a10); e.ring.scale.setScalar((1 + u * 4.2) * (e.size || 1)); e.ring.material.opacity = 0.8 * (1 - u); if (e.smoke) { e.smoke.position.y += dt * 1.6; e.smoke.scale.setScalar((0.8 + u * 2.2) * (e.size || 1)); e.smoke.material.opacity = 0.5 * Math.max(0, 1 - u); } if (u >= 1) { scene.remove(e.core); scene.remove(e.ring); if (e.smoke) { scene.remove(e.smoke); e.smoke.material.dispose(); } e.core.material.dispose(); e.ring.material.dispose(); keep = false; } break; }
      case "sdpop": { e.age += dt; const u = Math.min(1, e.age / e.life); if (e.dome) { const g = Math.min(1, e.age / 0.18); e.dome.scale.setScalar((e.r || 2) * (0.3 + 0.7 * g) * (1 + u * 0.3)); e.dome.material.opacity = 0.8 * Math.max(0, 1 - u * 1.6); } if (e.smoke) { e.smoke.position.y += dt * 0.9; e.smoke.scale.setScalar((e.r || 2) * (0.7 + u * 0.9)); e.smoke.material.opacity = 0.55 * Math.max(0, 1 - u); } if (u >= 1) { for (const m of [e.dome, e.smoke]) if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } keep = false; } break; }
      case "armagchain": { e.age += dt; const AG = C.armag; let done = true; for (let i = 0; i < AG.segs; i++) for (let j = 0; j < AG.ticks; j++) { const id = i * AG.ticks + j; if (e.fired[id]) continue; done = false; if (e.age < i * AG.gap + j * AG.tick) continue; e.fired[id] = 1; const o = new THREE.Vector3(e.p.x + e.d.x * AG.seg * i, 0, e.p.z + e.d.z * AG.seg * i); for (const b of a18StripBots(o, e.d, AG.seg, AG.w)) jHit(b, AG.dmg, "Armageddon"); /* wiki: affects allies and self (allies take a third, the server abilityDamage rule) */ { const inS = (x, z) => { const f = (x - o.x) * e.d.x + (z - o.z) * e.d.z, sd = (x - o.x) * -e.d.z + (z - o.z) * e.d.x; return f > 0 && f < AG.seg && Math.abs(sd) < AG.w / 2; }; for (const al of allies) if (al && al.alive && inS(al.g.position.x, al.g.position.z)) jHit(al, AG.dmg / 3, "Armageddon"); if (P.hp > 0 && inS(P.x, P.z)) hurt(P, AG.dmg, "Armageddon"); } for (let b = 0; b < 2; b++) { const f = (i + Math.random()) * AG.seg, sd = (Math.random() - 0.5) * (AG.w - 2), x = e.p.x + e.d.x * f - e.d.z * sd, z = e.p.z + e.d.z * f + e.d.x * sd; let gy = 0; try { const g = groundAt(x, z, 0.3, typeof player !== "undefined" ? player.y : 3); if (Number.isFinite(g)) gy = g; } catch (err) {} a18ArmagBoom(x, gy, z); } } if (done && e.age > AG.segs * AG.gap + AG.ticks * AG.tick) { a18ArmagFree(e.grp); keep = false; } break; }
      case "nightfall": if (e.t <= 0) { for (const b of a18StripBots(e.p, e.d, C.nightfall.dist, C.nightfall.w)) { a18DecayB(b, C.nightfall.decay); b.mark = C.nightfall.decay ? C.nightfall.mark : 0; } SFX.ab("cbPop", e.p); keep = false; } break;
      case "decoy": { if (!e.still) { const nx = e.p.x + e.d.x * C.fakeout.speed * dt, nz = e.p.z + e.d.z * C.fakeout.speed * dt; if (blocked(nx, nz, 0.3, e.p.y - 1)) e.still = 1; else { e.p.x = nx; e.p.z = nz; const g = groundAt(nx, nz, 0.3, e.p.y); if (Number.isFinite(g) && Math.abs(g + 1 - e.p.y) < 1.2) e.p.y = g + 1; } } /* the decoy walks the floor and stops at a wall (it ran through walls at a fixed height) */ if (e.m) { e.m.position.set(e.p.x, (groundAt(e.p.x, e.p.z, 0.3, (e.p.y || 0) + 1) || 0) + 1, e.p.z); scene.add(e.m); } try { if (e.jx && e.jx.fx && e.jx.fx.objs && e.jx.fx.objs[0]) { const o = e.jx.fx.objs[0]; o.position.set(e.p.x, groundAt(e.p.x, e.p.z, 0.3, e.p.y + 1) || 0, e.p.z); o.rotation.y = Math.atan2(e.d.x, e.d.z); } } catch (er) {} /* wiki Fakeout: the image flashes only after an enemy shoots / sees it fight back (0.6 s windup, max 2 s); it expires silently after 10 s. An enemy that sees it within 30 m triggers it (a bot's shot), it turns to face them. */
        if (!e.trig && e.t > 0) { for (const b of bots) { if (!b.alive) continue; const bx = b.g.position.x, bz = b.g.position.z, vx = e.p.x - bx, vz = e.p.z - bz, dd = Math.hypot(vx, vz) || 0.01, ry = b.g.rotation.y; if (dd < 30 && (vx * Math.sin(ry) + vz * Math.cos(ry)) / dd > 0.5 && los(new RV(bx, (b.g.position.y || 0) + 1.6, bz), new RV(e.p.x, e.p.y, e.p.z))) { e.trig = 0.6; e.still = 1; e.d.set(-vx / dd, 0, -vz / dd); break; } } }
        if (e.trig > 0 && (e.trig -= dt) <= 0) { try { if (e.jx) { yoxEnd(e.jx); yoxFakeoutPop(e.p); } } catch (er) {} if (e.m) jRel(e.m); a18Blind(e.p, C.fakeout.blind); keep = false; break; }
        if (e.t <= 0) { if (e.m) jRel(e.m); try { if (e.jx) { yoxEnd(e.jx); yoxFakeoutPop(e.p); } } catch (er) {} keep = false; } break; }
      case "hushfly": { const old = e.p.clone(); e.p.addScaledVector(e.v, dt); e.t -= dt; let hit = false; try { ray.set(old, e.p.clone().sub(old).normalize()); ray.far = old.distanceTo(e.p); if (ray.intersectObjects(solids, true)[0]) hit = true; } catch (er) {} let gy = NaN; try { gy = groundAt(e.p.x, e.p.z, 0.05, e.p.y + 0.2); } catch (er) {} if (Number.isFinite(gy) && e.p.y <= gy + 0.05) { e.p.y = gy + 0.05; hit = true; } if (hit || e.t <= 0) { if (e.m) { scene.remove(e.m); try { e.m.geometry.dispose(); e.m.material.dispose(); } catch (er) {} } const A2 = J.a18; if (A2 && A2.hushFl && A2.hushFl[e.k] === e) delete A2.hushFl[e.k]; e.pop(); keep = false; } else if (e.m) e.m.position.copy(e.p); break; }
      case "mpulsep": if (e.t <= 0) { try { e.pulse(); } catch (er) {} if (--e.left > 0) e.t = 2; else keep = false; } break;
      case "dizzyfly": { e.age += dt; const u = Math.min(1, e.age / e.fly), k = 1 - Math.pow(1 - u, 2), arc = Math.sin(u * Math.PI) * 0.9; const x = e.from.x + (e.to.x - e.from.x) * k, y = e.from.y + (e.to.y - e.from.y) * k + arc, z = e.from.z + (e.to.z - e.from.z) * k; if (e.jx && e.jx.move) try { e.jx.move(x, y, z, Math.atan2(-(e.to.x - e.from.x), -(e.to.z - e.from.z))); } catch (er) {} if (e.jx && e.jx.fx) { e.jx.fx.cx = x; e.jx.fx.cy = y; e.jx.fx.cz = z; } if (e.age >= e.burst) { keep = false; try { if (e.jx && e.jx.end) e.jx.end(); } catch (er) {} } break; }
      case "seeker": { const t = e.tg; if (!t || !t.alive) { keep = false; break; } const d = [t.g.position.x - e.p.x, t.g.position.z - e.p.z], l = Math.hypot(d[0], d[1]); if (l < 0.8 || e.t <= 0) { if (e.arrive && l < 0.8) e.arrive(); if (e.near) t.blind = Math.max(t.blind || 0, e.near); if (e.conc) xConcuss(t, e.conc); keep = false; } else { e.p.x += d[0] / l * e.sp * dt; e.p.z += d[1] / l * e.sp * dt; } break; }
      case "sensor": if (e.arm > 0) e.arm -= dt; else { const t = a18BotsIn(e.p, C.sensor.r)[0]; if (t) { for (const b of a18BotsIn(e.p, C.sensor.r)) xConcuss(b, C.sensor.concuss); SFX.ab("cbPop", e.p); keep = false; } } if (e.t <= 0) keep = false; break;
      case "choke": { const t = a18BotsIn(e.p, C.choke.r)[0]; if (t && !e.done) { e.done = true; for (const b of a18BotsIn(e.p, C.choke.r)) { a18DecayB(b, C.choke.decay); b.hind = C.choke.slow; } SFX.ab("cbPop", e.p); keep = false; } if (e.t <= 0) keep = false; break; }
      case "shear": { const t = a18BotsIn(e.p, C.shear.r)[0]; if (t && !e.done) { e.done = true; const m = a18Ring(e.p, C.shear.r, 0xd04a8a, 0.6); try { jxBind(m, vyxShear({ x: e.p.x, y: e.p.y || 0, z: e.p.z }, e.jyw || 0, 5, C.shear.wall), 1); } catch (er) {} a18Fx({ kind: "meshw", m, t: C.shear.wall }); } if (e.t <= 0) keep = false; break; }
      case "vine": if (e.st === "on") { if (C.vine.life - e.t >= C.vine.wind) { const L = e.last || (e.last = new Map()); for (const b of bots) { if (!b.alive || !b.g) { L.delete(b); continue; } const q = b.g.position; if (Math.hypot(q.x - e.p.x, q.z - e.p.z) >= C.vine.r || Math.abs(q.y - (e.p.y || 0)) > 3) { L.delete(b); continue; } b.vine = 0.15; const s = L.get(b); if (!s) { L.set(b, { x: q.x, z: q.z, acc: 0 }); continue; } const mv = Math.hypot(q.x - s.x, q.z - s.z); s.x = q.x; s.z = q.z; if (mv > 3) continue; /* a teleport / respawn, not a walk */ s.acc += mv; while (s.acc >= C.vine.per && b.alive) { s.acc -= C.vine.per; jHit(b, C.vine.dmg, "Razorvine"); } } } if (e.t <= 0) { jRel(e.m); keep = false; } } else if (e.t <= 0) { jRel(e.m); keep = false; } break; /* damage by distance moved inside (10 per 1.25 m), slowed while inside (botK) */
      case "ceptor": if (e.st === "on" && e.t > 0) { const o0 = new RV(e.p.x, (e.p.y || 0) + 0.6, e.p.z); for (let i = J.orbs.length - 1; i >= 0; i--) { const o = J.orbs[i], q = o && o.en && o.m && o.m.position; if (!q || Math.hypot(q.x - e.p.x, q.z - e.p.z) >= C.cept.r || Math.abs(q.y - o0.y) > 8 || !los(o0, new RV(q.x, q.y, q.z))) continue; try { vtxInterceptorZap({ x: o0.x, y: o0.y, z: o0.z }, { x: q.x, y: q.y, z: q.z }); } catch (er) {} jRel(o.m); J.orbs.splice(i, 1); } } /* active: enemy thrown utility in range and sight is shot down before it pops */
        if (e.st === "gone" || e.t <= 0) { jRel(e.m); keep = false; const A2 = J.a18; if (A2 && A2.cept === e) { A2.cept = null; if (!(A2.rcT > 0)) A2.rcT = A18RC.Veto || 45; } } break; /* ended (9 s): the 45 s cooldown; recalled ("gone"): xdUse set 20 s */
      case "blindside": { e.age += dt; const q = SovaBolt.at(e.tr, Math.min(e.age, e.hit ? Math.max(0, e.bounce[3] - 0.01) : e.at), [0, 0, 0]); e.p = q; try { const o = e.jo && e.jo.fx && e.jo.fx.objs && e.jo.fx.objs[0]; if (o) o.position.set(q[0], q[1], q[2]); } catch (er) {} /* the fragment flies the arc to its first surface and winds up there for 0.6 s (wiki: after the collision it becomes visible, winds up, detonates), held ~0.3 m off the surface on its way in */
        if (e.age >= e.at) { try { if (e.jx) e.jx.end(); } catch (er) {} if (e.hit) { try { yoxBlindsidePop({ x: q[0], y: q[1], z: q[2] }); } catch (er) {} a18Blind(new THREE.Vector3(q[0], q[1] - 1.3, q[2]), C.blindside.blind); } keep = false; } break; } /* a18Blind lifts its point 1.3 m (floor points): the air point goes in 1.3 m lower */
      case "kncmd": { e.age += dt; e.next -= dt; if (e.next <= 0 && e.left > 0) { e.left--; e.next = C.nullcmd.pulse; a18KEmp(P, C.nullcmd.r); } if (e.t <= 0) { if (e.left > 0) a18KEmp(P, C.nullcmd.r); keep = false; } /* the 5th tick lands on the 12 s mark (wiki) */ break; } /* 5 pulses x 3 s out of KAY/O (wiki) */
      case "kzero": { e.age += dt; if (!e.fired) { if (e.age < e.wind) { e.knife.visible = (e.age % 0.25) < 0.15; } else { e.fired = 1; e.knife.visible = true; e.sph = a18KSphere(e.p, e.r); for (const b of a18BotsIn(e.p, e.r)) b.supp = Math.max(b.supp || 0, e.supp); a18Imp("KAYO_ZeroPoint_pop", e.p); a18KRing(e.p, e.r, 0xb070ff, 0.55); } } else { const t = e.age - e.wind, u = Math.min(1, t / 0.35); e.sph.scale.setScalar(Math.max(0.4, e.r * (0.22 + 0.78 * u))); e.sph.material.uniforms.uT.value = t; e.sph.material.uniforms.uOp.value = Math.min(1, u) * (t > e.supp - 1 ? Math.max(0, e.supp - t) : 1); if (t >= e.supp + 0.6) { a18KFree(e.sph); a18KFree(e.knife); keep = false; } } if (e.dead) { a18KFree(e.sph); a18KFree(e.knife); keep = false; } break; } /* ZERO/point: 1 s windup, 15 m sphere, 8 s suppression */
      case "kemp": { e.age += dt; const u = Math.min(1, e.age / e.life); if (e.dome) { const g = Math.min(1, e.age / 0.16), rr = e.r * (0.2 + 0.8 * g); e.dome.scale.set(rr, 6 + 5 * u, rr); e.dome.material.uniforms.uT.value = e.age; e.dome.material.uniforms.uOp.value = 0.9 * Math.max(0, 1 - u * u); } if (e.bolts) e.bolts.material.opacity = 0.9 * Math.max(0, 1 - u * 1.7); if (u >= 1) { if (e.dome) { a18KFree(e.dome); e.dome.material.dispose(); } if (e.bolts) { a18KFree(e.bolts); e.bolts.geometry.dispose(); e.bolts.material.dispose(); } keep = false; } break; }
      case "anni": { if (e.wind > 0) { e.wind -= dt; break; } const t = e.tg; if (!t || !t.alive || e.t <= 0) { if (t && t.alive && e.t <= 0) jHit(t, 999, "Annihilate"); keep = false; break; } let ax, az; if (e.pts && e.pts.length) { if (e.pi > 0 && Math.hypot(t.g.position.x - e.pts[e.pi].x, t.g.position.z - e.pts[e.pi].z) < 0.5) e.pi--; const q = e.pts[Math.max(0, e.pi)]; ax = q.x; az = q.z; } else { ax = P.x; az = P.z; } const d = [ax - t.g.position.x, az - t.g.position.z], l = Math.hypot(d[0], d[1]) || 1; if (l > 0.6) { const st = Math.min(l, 2.5 * dt); t.g.position.x += d[0] / l * st; t.g.position.z += d[1] / l * st; } break; }
      case "star": if (e.t <= 0 || e.gone) { if (e.m) jRel(e.m); keep = false; } break;
      default: if (e.pop) { if (e.m && e.from && e.to) {
        if (e.phys) { // real projectile: ballistic arc, bounces off walls once, sticks on the floor, gravity 18
          if (!e.v) { const T = Math.max(0.05, e.T), g = 18; e.v = new THREE.Vector3((e.to.x - e.from.x) / T, (e.to.y - e.from.y) / T + 0.5 * g * T, (e.to.z - e.from.z) / T); e.bounces = e.bounces == null ? 1 : e.bounces; }
          const p0 = e.m.position.clone(), g = 18; e.v.y -= g * dt; const np = p0.clone().addScaledVector(e.v, dt); let bounced = false;
          try { ray.set(p0, np.clone().sub(p0).normalize()); ray.far = p0.distanceTo(np); const hh = ray.intersectObjects(solids, true)[0]; if (hh) { if (e.bounces > 0) { e.bounces--; e.v.reflect(hh.face && hh.face.normal ? hh.face.normal.clone().transformDirection(hh.object.matrixWorld) : new THREE.Vector3(0, 1, 0)).multiplyScalar(0.45); e.m.position.copy(p0); bounced = true; } else { e.m.position.copy(hh.point); e.t = 0; } } } catch (er) {}
          let gy = NaN; try { gy = groundAt(np.x, np.z, 0.05, np.y + 0.15); } catch (er) {}
          if (!bounced && e.t > 0) { if (Number.isFinite(gy) && np.y <= gy + 0.03) { if (e.bounces > 0) { e.bounces--; e.v.y = Math.abs(e.v.y) * 0.4; e.v.x *= 0.6; e.v.z *= 0.6; np.y = gy + 0.04; e.m.position.copy(np); } else { np.y = gy + 0.04; e.m.position.copy(np); e.v.set(0, 0, 0); e.stuck = 1; if (e.t > 0.12) e.t = 0.12; } } else e.m.position.copy(np); }
          if (e.fly) { try { e.fly.move(e.m.position.x, e.m.position.y, e.m.position.z); } catch (er) {} }
        } else { const u = Math.min(1, Math.max(0, 1 - e.t / e.T)); e.m.position.lerpVectors(e.from, e.to, u); e.m.position.y += Math.sin(u * Math.PI) * 0.9 + u * 0.2; if (e.fly) { try { e.fly.move(e.m.position.x, e.m.position.y, e.m.position.z); } catch (er) {} } }
      } if (e.t <= 0) { e.pop(); if (e.m && !e.popped) jRel(e.m); keep = false; } } else if (e.t <= 0) keep = false;
    }
    if (e.jx) { try { const o0 = e.jx.fx && e.jx.fx.objs && e.jx.fx.objs[0]; if (keep) { if (e.kind === "seeker") { if (e.jx.move) { const q = e.jxl || e.p; const yw = (Math.abs(e.p.x - q.x) + Math.abs(e.p.z - q.z) > 1e-4) ? Math.atan2(e.p.x - q.x, e.p.z - q.z) : (e.jyw || 0); e.jyw = yw; e.jxl = { x: e.p.x, z: e.p.z }; e.jx.move(e.p.x, (Number.isFinite(e.jy) ? e.jy : e.p.y - 1), e.p.z, yw); } else if (o0) o0.position.set(e.p.x, o0.position.y, e.p.z); } } else { if (e.jxEnd) e.jxEnd(e); else if (e.kind === "seeker") fdxProwlerBurst({ x: e.p.x, y: e.p.y - 0.5, z: e.p.z }); e.jx.end(); e.jx = null; } } catch (er) {} }
    if (keep) F[w++] = e; else if (e.m && !e.popped && e.kind === undefined) jRel(e.m);
  }
  F.length = w;
}
// Iso Double Tap shield + Yoru Dimensional Drift: the player ignores one hit / all hits (offline, player-side)
const a18Hurt0 = hurt;
hurt = function (t, n, by) { if (t === player && J.a18) { if (J.a18.shield) { J.a18.shield = 0; blip(880, 0.1, "sine", 0.1); return; } if (J.a18.drift > 0 || J.a18.refTr > 0 || J.a18.evo > 0 && n < 0) return; } return a18Hurt0(t, n, by); };
// round start: fresh stars / fuel / anchors (jRound resets J.c/q/e from KITS already)
const a18Round0 = jRound; jRound = function (match) { a18Round0(match); a18FxClear(); try { P2G.clear(); } catch (e) {} try { A18IMP.epoch++; } catch (e) {} J.medGen=(J.medGen||0)+1; for(const u of [player].concat(bots,typeof allies!=="undefined"?allies:[]))if(u)u.medDecay=null; J.medClock=0; if (A18SET.has(J.pick)) a18Reset(); };
// kill credit: signature 2-kill resets (Iso Double Tap, Waylay Refract, Yoru Gatecrash), Neon slide charges, Clove Pick-me-up window
const a18Kill0 = jKill; jKill = function () { a18Kill0(); if (!A18SET.has(J.pick) || !J.a18) return; const A = J.a18; if (A.ndyK > 0) { A.ndyK = 0; say("Not Dead Yet · kept alive", 900); } J.lastKillT = performance.now() / 1000; if (["Iso", "Waylay", "Yoru"].includes(J.pick) && J.e < 1 && ++J.tk >= 2) { J.e = 1; J.tk = 0; say(K().n[2] + " ready", 700); } if (J.pick === "Neon" && A.slides < 1 && ++A.slideK >= 2) { A.slides = 1; A.slideK = 0; } };
// hook the key dispatch and the frame tick (same wrapper pattern as the other runtime blocks)
// Offline equip-then-fire for the 18-agent casts whose ALT FIRE picks a mode (the press draws the ability, FIRE / ALT FIRE releases it
// through xEqCast, which sets J.abAlt): Waylay Lightspeed (wiki: FIRE two dashes, ALT FIRE one), Miks M-pulse (ALT FIRE: heal mode). Online keeps the instant cast.
const A18EQ = { Waylay: "cqx", Miks: "cqx", Iso: "cqx", Yoru: "cqex", Hush: "qex", Vyse: "cqex", Fade: "cqex", Gekko: "cqex", "KAY/O": "cqe", Tejo: "cq", Deadlock: "qex", Veto: "cqe", Brimstone: "q", Harbor: "cqx", Clove: "q", Viper: "c" }; /* agent -> every key that EQUIPS first (key = in hand, nothing cast; FIRE casts, ALT FIRE the alternate); instant abilities (Hush Flow, Neon, Clove Pick-me-up, Waylay Refract, map casts, recasts) stay off this list */
const A18EQT = { Waylay: { q: 0.8, c: 0.8, x: 0.7 }, Iso: { c: 0.8, q: 0.8, x: 0.8 }, Yoru: { c: 0.8, x: 0.8, q: 0.8, e: 0.8 }, Miks: { c: 0.71 }, Hush: { q: 0.8, e: 0.8, x: 1 }, Fade: { c: 1.1, q: 0.8, e: 0.85, x: 0.7 }, Gekko: { c: 0.9, q: 0.9, e: 0.9, x: 0.9 }, "KAY/O": { c: 0.7, q: 0.8, e: 0.8 }, Tejo: { c: 0.8, q: 0.5 }, Deadlock: { q: 0.8, e: 0.8, x: 1.1 }, Veto: { c: 0.8, q: 0.8, e: 0.8 }, Brimstone: { q: 1.1 }, Harbor: { c: 0.8, q: 0.6, x: 0.8 }, Vyse: { c: 0.8, q: 0.8, e: 0.8, x: 0.8 } }; /* equip times: wiki "Equip time" rows (the others: XABT.draw) */
/* a recast state of the same key (REACTIVATE / INTERACT) keeps the instant path: a prepared Hush bulb, a placed Gatecrash / Arc Rose / Crosscut / Interceptor, a running Suspension, a controlled drone */
addEventListener("keydown", (e) => { if (e.code !== "KeyF" || e.repeat || xKbSkip(e) || !running || paused || !player || player.hp <= 0) return; const A = J.a18; if (J.pick !== "Veto" || !A || !A.xcut || A.xcutTp > 0) return; if (Math.hypot(player.x - A.xcut.x, player.z - A.xcut.z) > A18C.xcut.range) return; e.preventDefault(); e.stopImmediatePropagation(); A.xcutTp = A18C.xcut.wind; say("Crosscut", 700); }, true);
const A18EQX = { Hush: { q: (A) => !A.hov, e: (A) => !A.hov, x: (A) => !A.suspOn }, Yoru: { e: (A) => !A.gate }, Vyse: { e: (A) => !A.rose }, Veto: { c: (A) => !A.xcut, e: (A) => !A.cept } };
function a18EqOff(code) { try { return !(typeof NET !== "undefined" && NET.socket && MP.st === "game") && typeof code === "string" && /^Key[CQEX]$/.test(code) && (A18EQ[J.pick] || "").includes(code[3].toLowerCase()); } catch (e) { return false; } }
try { for (const a in A18EQ) for (const k of A18EQ[a]) { const code = "Key" + k.toUpperCase(), xf = A18EQX[a] && A18EQX[a][k]; (XAB_EQ[a] = XAB_EQ[a] || {})[k] = () => { const A = J.a18 || {}; return a18EqOff(code) && (k === "x" ? J.ult >= K().u : J[k] >= 1) && J.cd[k] <= 0 && !J.dr && !(A.supp > 0) && !(a === "Yoru" && (A.drift > 0 || A.driftWind > 0 || A.driftReturn > 0)) && (!xf || xf(A)); }; } for (const a in A18EQT) XAB_EQT[a] = Object.assign(XAB_EQT[a] || {}, A18EQT[a]); } catch (e) {}
const a18KeyJ = jKey; jKey = function (code) { if (code === "KeyX" && J.pick === "Yoru" && J.a18?.drift > 0 && a18EqOff(code) && running && player.hp > 0 && jOn()) { if (J.eq?.k === "x") J.eq = null; if (NET.socket && MP.st === "game" && (MP.m5 || NET.tab)) { a18CastReq("x"); return true; } /* online: the server clears driftUntil, the rs clock runs the DeCloak (a18DriftSync) */ return a18Key(code); } if (((J.pick === "Deadlock" && code === "KeyC") || (typeof a18EqOff === "function" && a18EqOff(code) && (J.eq || xEqMode(code)))) && !XABT.casting) return a18KeyJ(code); if (A18SET.has(J.pick) && typeof code === "string" && /^Key[CQEX]$/.test(code)) { /* only the ability keys reach the 18-agent kit: slot keys (1/2/3), reload and the rest fall through (a18Key read any other code as the ult) */ if (mode === "five" && FV.buy > 0 && FV.menu) return true; /* buy menu open: its keys buy, never cast (= main jKey / xEqKey); the buy phase itself allows abilities (VALORANT; user 2026-11-06) */ if (NET.socket && MP.st === "game" && (MP.m5 || NET.tab)) { if (["KeyC", "KeyQ", "KeyE", "KeyX"].includes(code)) { const k0 = code[3].toLowerCase(); if ((J.pick === "Astra" || J.pick === "Tejo" || J.pick === "Clove" || (J.pick === "Brimstone" && k0 === "e")) && a18Tac(k0)) return; if (running && (player.hp > 0 || (J.pick === "Clove" && (k0 === "e" || k0 === "x")))) a18CastReq(k0); } return; } if (!J.a18) a18Reset(); return a18Key(code), true; } return a18KeyJ(code); };
addEventListener("keydown", (e) => { if (e.repeat || typeof xRecall !== "function" || (typeof paused !== "undefined" && paused)) return; if (typeof NET !== "undefined" && NET && NET.socket && MP.st === "game") { /* online: the server recalls (abilities.js recallDevice) */ const k = /^Key[CQEX]$/.test(e.code) ? e.code[3].toLowerCase() : "", a = J.pick; const pn = performance.now(); if (running && player.hp > 0 && a === "Hush" && ((NET.hushHov && NET.hushHov.k === k && pn < NET.hushHov.t) || (k === "x" && pn < (NET.suspT || 0)))) { if (k === "x") NET.suspT = 0; else NET.hushHov = null; netSend({ t: "ab", k }); e.stopImmediatePropagation(); e.preventDefault(); return; } /* Hush REACTIVATE: release the prepared bulb / detonate Suspension */ if (running && player.hp > 0 && k !== "x" && k && ((a === "Killjoy" && (k === "q" || k === "e") && J[k] < 1) || (a === "Chamber" && k === "c" && J.c < 1) || (a === "Cypher" && k === "c" && J.c < 1) || (a === "Cypher" && k === "e" && J.e < 1 && (() => { const ey = pEye(), d = jAim(); for (const o of netOwnDevs.values()) { if (o.k !== "spycam") continue; const vx = o.p[0] - ey.x, vy = o.p[1] - ey.y, vz = o.p[2] - ey.z, L = Math.hypot(vx, vy, vz) || 1; if (L <= 8 && (vx * d.x + vy * d.y + vz * d.z) / L >= 0.97) return true; } return false; })()) || (a === "Chamber" && k === "e" && BC.an && Math.hypot(player.x - BC.an.x, player.z - BC.an.z) > 18)) && !(FV.buy > 0)) { netSend({ t: "ab", k, recall: true }); e.stopImmediatePropagation(); e.preventDefault(); } return; } if (xRecall(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); // recall runs before the equip flow sees the key
{ const bpK0 = jKey; jKey = function (code) { if (typeof code === "string" && /^Key[CQEX]$/.test(code) && typeof xBpBlock === "function" && xBpBlock(code[3].toLowerCase())) return true; return bpK0.apply(this, arguments); }; } // outermost: the buy phase casts only the VALORANT setup abilities (XBPA, base page; = server BUY_PHASE), placement only where listed
// FP ability anims for the 18 agents (work/ability_fp_runtime.js XAF): the a18 wrapper above returns
// before the core cast-signature hook can run, so C/Q/E/X casts of these agents never reached the
// first-person layer. Same signature check as the core hook, offline only (online casts return at the
// netSend branch before any local state changes; buy-menu keys are swallowed by the wrapper above).
{ const a18FpJ = jKey; jKey = function (code) {
    if (typeof XAF !== "undefined" && typeof code === "string" && /^Key[CQEX]$/.test(code)) XAF.nk = code[3].toLowerCase(); // the nk wrapper in the FP block sits under the a18 wrapper: a18 keys never reach it
    const on = A18SET.has(J.pick) && typeof code === "string" && /^Key[CQEX]$/.test(code) && typeof jOn === "function" && jOn() && player.hp > 0 && !(mode === "five" && FV.buy > 0 && FV.menu) && !(NET.socket && MP.st === "game" && (MP.m5 || NET.tab));
    const dr0 = !!(J.dr && J.dr.a18), s0 = on ? xCaSig() : 0, g0 = on && J.pick === "Neon" && code === "KeyE" ? ((J.a18 && J.a18.gear) | 0) : 0, st0 = on && J.pick === "Astra" && code !== "KeyX" ? ((J.a18 && J.a18.starList && J.a18.starList.length) || 0) : 0, r = a18FpJ.apply(this, arguments);
    if (on && !dr0 && (!(J.dr && J.dr.a18) || (J.pick === "Gekko" && code === "KeyX") || (J.pick === "Tejo" && code === "KeyC"))) { try { const g1 = J.pick === "Neon" && code === "KeyE" ? ((J.a18 && J.a18.gear) | 0) : 0, st1 = J.pick === "Astra" && code !== "KeyX" ? ((J.a18 && J.a18.starList && J.a18.starList.length) || 0) : 0; if (xCaSig() !== s0 || (J.pick === "Neon" && code === "KeyE" && !g0 && g1 > 0) || (J.pick === "Astra" && code !== "KeyX" && st0 > 0 && st1 < st0)) xCaStart(XCA_T[(ABI_M[J.pick] || ABI_M.Jett)["CQEX".indexOf(code[3])]] || "cast"); } catch (e) {} } // Tejo C (Stealth Drone) / Gekko X (Thrash): cast gesture first, then the device camera; Neon E (High Gear) toggles without spending a charge; Astra C/Q/E consume a placed Star
    return r; }; }
// Equip release must reach this final dispatch, not the pre-A18 captured jKey. Other kits retain their prior release path.
const a18CastKey0 = XABT.castKey; XABT.castKey = code => (J.pick === "Deadlock" && code === "KeyC") || (typeof a18EqOff === "function" && a18EqOff(code)) ? jKey(code) : (a18CastKey0 || xEqKey0)(code);
// Veto Interceptor recall (wiki "Can be recalled", 20 s cooldown after a recall): USE (F) aimed at the placed device within 8 m, offline
{ const u0 = xdUse; xdUse = function () { try { const A = J.a18; if (J.pick === "Veto" && A && A.cept && running && player.hp > 0 && !(NET.socket && MP.st === "game") && xRcAimed(A.cept.p, 8, 0.9)) { A.cept.st = "gone"; A.cept = null; A.rcT = A18C.cept.recall; say("Interceptor recalled · 20 s", 800); blip(420, 0.12, "triangle", 0.12); return true; } } catch (e) {} return u0.apply(this, arguments); }; }
// Vyse Razorvine (wiki: "INTERACT to create a zone"): USE (F) turns every placed, stealthed Razorvine into its 6 s zone, offline, not in the buy phase
{ const u0 = xdUse; xdUse = function () { try { if (J.pick === "Vyse" && running && player.hp > 0 && !(NET.socket && MP.st === "game") && !xBpOn()) { const L = (J.a18fx || []).filter((e) => e.kind === "vine" && e.st === "idle"); if (L.length) { for (const e of L) { e.st = "on"; e.t = A18C.vine.life; try { jxBind(e.m, vyxRazorvine({ x: e.p.x, y: e.p.y || 0, z: e.p.z }, A18C.vine.r, A18C.vine.life), 1); } catch (er) {} } say("Razorvine", 600); return true; } } } catch (e) {} return u0.apply(this, arguments); }; }
// USE fakes Gatecrash (wiki: the same audio cue, no teleport, a 30 s decal); online the server decides whether an anchor is up
const a18Use0 = xdUse; xdUse = function () { if (J.pick === "Yoru" && xBpOn() && player && player.hp > 0) return xBpNo("Gatecrash · placement only in the buy phase"), true; if (J.pick === "Yoru") { if (NET.socket && MP.st === "game" && (MP.m5 || NET.tab)) { if (running && player.hp > 0 && !(mode === "five" && FV.buy > 0 && FV.menu)) a18CastReq("e", 1); return true; } if (J.a18 && J.a18.gate && !(J.a18.gateTp > 0)) { const g = J.a18.gate; SFX.ab("dash"); a18Fx({ kind: "gfk", m: a18Ring(new THREE.Vector3(g.x, 0, g.z), 1.2, 0x8a92ff, 0.6), t: 30 }); say("Fake teleport", 900); return true; } } return a18Use0.apply(this, arguments); };
/* ===== Phase 2G: shared pooled particle emitter (P2G) + Viper gas fx. Two THREE.Points (normal + additive blend, 256 soft-dot slots each), ring-allocated,
   per-frame work is a typed-array loop (no allocation, no lights, no passes). emit(add, x,y,z, vx,vy,vz, life, s0,s1 (world m), r,g,b, a0, grav, drag).
   Viper numbers (approximate, from the Poison Cloud / Snake Bite showcase frame sheets in polish/ref/2g, read by eye; ours: 1280x720 Chrome sheets in polish/ours2g):
   Poison Cloud dome = lime #a6ff3c body with a soft teal-cyan #26f0b4 silhouette glow (about 0.4 m band) and a darker leaf pattern; ours: edge wisps 14/s per cloud, 1.7 s life,
   rise 0.35-0.8 m/s, 0.9 -> 1.9 m, alpha .30 -> 0, colour #5ff0a0; base glow motes additive 8/s; dissipate burst 20 puffs (out 1.2-2.4 m/s, 1.1 s, 1.6 -> 3.4 m) when the cloud is released.
   Snake Bite pool: bubbles 10/s per 3 m pool (rise 0.7-1.3 m/s, 0.7 s, 0.14 -> 0.06 m, additive #9dff5a), thin vapour 5/s (0.8 m/s up, 1.4 s, #6fe03a alpha .22), 14 puffs at the end.
   Toxic Screen: 5 wisps/s per emitter on the 2.15 x 4 m panel face (up 0.6 m/s, 1.3 s, #4fe07a) + 6 puffs per emitter at release. */
const P2G = (() => {
  const N = 256, S = {}, G = [], tmp = new THREE.Vector3();
  function mk(add) { const pos = new Float32Array(N * 3), col = new Float32Array(N * 4), sz = new Float32Array(N), g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("aCol", new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("aSz", new THREE.BufferAttribute(sz, 1).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uS: { value: 600 } },
      vertexShader: "attribute vec4 aCol; attribute float aSz; uniform float uS; varying vec4 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vC = vec4(aCol.rgb, aCol.a * smoothstep(0.8, 3.5, -mv.z)); gl_PointSize = min(300.0, aSz * uS / max(0.1, -mv.z)); gl_Position = projectionMatrix * mv; }",
      fragmentShader: "varying vec4 vC; void main(){ vec2 c = gl_PointCoord - 0.5; float d = dot(c, c) * 4.0; if (d > 1.0) discard; float a = 1.0 - d; gl_FragColor = vec4(vC.rgb, vC.a * a * a); }" });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 12; pts.raycast = () => {}; pts.visible = false;
    return { pts, pos, col, sz, g, mat, vel: new Float32Array(N * 3), age: new Float32Array(N).fill(9), life: new Float32Array(N).fill(1), s0: new Float32Array(N), s1: new Float32Array(N), a0: new Float32Array(N), gr: new Float32Array(N), dr: new Float32Array(N), c: new Float32Array(N * 3), cur: 0, live: 0, added: false }; }
  function pool(add) { const k = add ? "a" : "n"; return S[k] || (S[k] = mk(add)); }
  function emit(add, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a0, grav, drag) { const p = pool(add), i = p.cur; p.cur = (i + 1) % N; if (!p.pts.parent) scene.add(p.pts); p.pts.visible = true; /* re-add after the xFxWarm removal (see 2H notes) */
    p.pos[i * 3] = x; p.pos[i * 3 + 1] = y; p.pos[i * 3 + 2] = z; p.vel[i * 3] = vx; p.vel[i * 3 + 1] = vy; p.vel[i * 3 + 2] = vz; p.age[i] = 0; p.life[i] = life; p.s0[i] = s0; p.s1[i] = s1; p.a0[i] = a0; p.gr[i] = grav || 0; p.dr[i] = drag || 0; p.c[i * 3] = r; p.c[i * 3 + 1] = g; p.c[i * 3 + 2] = b; p.live++; }
  const R = Math.random;
  function burst(x, y, z, rad, n, out, life, s0, s1, r, g, b, a0) { for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * rad, sp = out * (0.5 + R() * 0.5); emit(false, x + Math.cos(a) * d, y + R() * rad * 0.6, z + Math.sin(a) * d, Math.cos(a) * sp, 0.25 + R() * 0.5, Math.sin(a) * sp, life * (0.8 + R() * 0.4), s0, s1, r, g, b, a0, 0, 1.2); } }
  // gas = a persistent emitter: kind cloud | pit | acid | tox; m = the mesh whose removal ends it (null: timed by life)
  function gas(m, x, y, z, rad, kind, life) { G.push({ m, x, y, z, rad, kind, age: 0, life: life || 1e9, acc: 0, acc2: 0 }); }
  function rig(m, x, z, life, rate, f) { G.push({ m, x, y: 0, z, rad: 0, kind: "rig", age: 0, life: life || 1e9, acc: 0, acc2: 0, rate, f }); }
  function endGas(e) { const k = e.kind; if (k === "cloud") burst(e.x, e.y + 0.8, e.z, e.rad * 0.8, 20, 2.4, 1.1, 1.6, 3.4, 0.45, 0.95, 0.55, 0.34); else if (k === "pit") burst(e.x, e.y + 0.8, e.z, e.rad * 0.8, 24, 2.6, 1.2, 1.8, 3.8, 0.3, 0.85, 0.35, 0.3); else if (k === "fire") burst(e.x, e.y + 0.8, e.z, e.rad * 0.6, 8, 0.6, 1.8, 0.9, 2.6, 0.2, 0.18, 0.17, 0.22); else if (k === "acid") burst(e.x, e.y + 0.3, e.z, e.rad * 0.8, 14, 1.6, 0.9, 0.9, 2.0, 0.45, 0.88, 0.22, 0.26); else if (k === "tox") burst(e.x, e.y + 1.8, e.z, 1.0, 6, 1.4, 1.0, 1.2, 2.6, 0.31, 0.88, 0.48, 0.3); }
  function tick(dt) { if (!(dt > 0)) return; if (dt > 0.05) dt = 0.05; const cx = camera.position.x, cz = camera.position.z; try { dashTick(dt); healTick(dt); } catch (e) {}
    for (let gi = G.length - 1; gi >= 0; gi--) { const e = G[gi]; e.age += dt; const gone = (e.m && !e.m.parent) || e.age > e.life;
      if (gone) { G.splice(gi, 1); if (Math.abs(e.x - cx) + Math.abs(e.z - cz) < 60) endGas(e); continue; }
      if (Math.abs(e.x - cx) + Math.abs(e.z - cz) > 60) continue; const k = e.kind;
      if (k === "cloud" || k === "pit") { const rr = k === "pit" && e.m && e.m.scale ? e.rad * Math.max(0.2, Math.min(1, e.m.scale.x || 1)) : e.rad; e.acc += dt * 14; while (e.acc >= 1) { e.acc--; const a = R() * 6.283, d = rr * (0.95 + R() * 0.2), cs = Math.cos(a), sn = Math.sin(a); if (k === "cloud") { const el = -0.25 + R() * 1.5, R3 = Math.sqrt(rr * rr + 2.9) * 1.06, ce = Math.cos(el), se = Math.sin(el); emit(false, e.x + cs * ce * R3, Math.max(e.y + 0.1, e.y + 1.7 + se * R3), e.z + sn * ce * R3, cs * ce * 0.7, 0.3 + R() * 0.4, sn * ce * 0.7, 1.9, 1.6, 3.2, 0.88, 1, 0.9, 0.6, 0, 0.6); continue; } emit(false, e.x + cs * d, e.y + 0.1 + R() * 1.6, e.z + sn * d, -sn * 0.25 + cs * 0.3, 0.45 + R() * 0.6, cs * 0.25 + sn * 0.3, 1.9, 1.6, 3.2, k === "cloud" ? 0.88 : 0.55, k === "cloud" ? 1 : 0.95, k === "cloud" ? 0.9 : 0.5, k === "cloud" ? 0.45 : 0.2, 0, 0.6); } /* 2H: pale (#e0ffe6 cloud) wisps 1.6 -> 3.2 m, alpha .6 */
        e.acc2 += dt * 5; while (e.acc2 >= 1) { e.acc2--; const a = R() * 6.283, d = rr * (0.75 + R() * 0.25); emit(true, e.x + Math.cos(a) * d, e.y + 0.05, e.z + Math.sin(a) * d, 0, 0.5 + R() * 0.5, 0, 0.9, 0.5, 0.2, 0.12, 0.7, 0.9, 0.7, 0.16, 0, 0.5); } }
      else if (k === "acid") { e.acc += dt * 10 * (e.rad / 3); while (e.acc >= 1) { e.acc--; const a = R() * 6.283, d = Math.sqrt(R()) * e.rad * 0.85; emit(true, e.x + Math.cos(a) * d, e.y + 0.1, e.z + Math.sin(a) * d, 0, 0.7 + R() * 0.6, 0, 0.7, 0.34, 0.14, 0.62, 1, 0.35, 0.9, 0, 0.3); }
        e.acc2 += dt * 5 * (e.rad / 3); while (e.acc2 >= 1) { e.acc2--; const a = R() * 6.283, d = Math.sqrt(R()) * e.rad * 0.9; emit(false, e.x + Math.cos(a) * d, e.y + 0.15, e.z + Math.sin(a) * d, 0.1 * (R() - 0.5), 0.8, 0.1 * (R() - 0.5), 1.4, 1.2, 2.6, 0.44, 0.88, 0.23, 0.34, 0, 0.5); } }
      else if (k === "fire") { /* molly ground fire (Incendiary / Hot Hands; by eye from the Hot Hands + Incendiary showcase sheets in polish/ref/2g): embers #ff8c26 additive, 1 per 0.07 s per 3 m pool, rise 1.2-3 m/s, 1.1-1.8 s, 0.09 -> 0.03 m;
          dark smoke wisps #2e2a28 alpha .22, 3/s, rise 1 m/s, 2.2 s, 0.9 -> 2.4 m; 8 smoke puffs when the fire dies */
        const q = e.rad / 3; e.acc += dt * 30 * q; while (e.acc >= 1) { e.acc--; const a = R() * 6.283, d = Math.sqrt(R()) * e.rad * 0.9; emit(true, e.x + Math.cos(a) * d, e.y + 0.2 + R() * 0.4, e.z + Math.sin(a) * d, (R() - 0.5) * 0.8, 1.2 + R() * 1.8, (R() - 0.5) * 0.8, 1.1 + R() * 0.7, 0.3, 0.08, 1, 0.55, 0.15, 0.95, 0, 0.3); }
        e.acc2 += dt * 3 * q; while (e.acc2 >= 1) { e.acc2--; const a = R() * 6.283, d = Math.sqrt(R()) * e.rad * 0.7; emit(false, e.x + Math.cos(a) * d, e.y + 1.0, e.z + Math.sin(a) * d, (R() - 0.5) * 0.4, 1.0, (R() - 0.5) * 0.4, 2.2, 1.6, 4.2, 0.2, 0.18, 0.17, 0.45, 0, 0.4); } }
      else if (k === "rig") { e.acc += dt * e.rate; while (e.acc >= 1) { e.acc--; try { e.f(e); } catch (er) { e.life = 0; break; } } }
      else if (k === "tox") { e.acc += dt * 5; while (e.acc >= 1) { e.acc--; const h = R() * 3.8, o = (R() - 0.5) * 2; emit(false, e.x + o * e.rad * 0.9, e.y + h, e.z + (R() - 0.5) * 0.5, 0, 0.6, 0, 1.3, 0.7, 1.4, 0.31, 0.88, 0.48, 0.26, 0, 0.5); } } }
    for (const key in S) { const p = S[key]; if (!p.live) { if (p.pts.visible) p.pts.visible = false; continue; } let live = 0;
      for (let i = 0; i < N; i++) { const a = p.age[i]; if (a >= p.life[i]) continue; const na = a + dt; p.age[i] = na; const j = i * 3;
        if (na >= p.life[i]) { p.sz[i] = 0; p.col[i * 4 + 3] = 0; continue; } live++; const dr = 1 - Math.min(1, p.dr[i] * dt); p.vel[j] *= dr; p.vel[j + 1] = p.vel[j + 1] * dr - p.gr[i] * dt; p.vel[j + 2] *= dr;
        p.pos[j] += p.vel[j] * dt; p.pos[j + 1] += p.vel[j + 1] * dt; p.pos[j + 2] += p.vel[j + 2] * dt; const u = na / p.life[i];
        p.sz[i] = p.s0[i] + (p.s1[i] - p.s0[i]) * u; p.col[i * 4] = p.c[j]; p.col[i * 4 + 1] = p.c[j + 1]; p.col[i * 4 + 2] = p.c[j + 2]; p.col[i * 4 + 3] = p.a0[i] * Math.min(1, u / 0.12) * (1 - u); }
      p.live = live; p.g.attributes.position.needsUpdate = true; p.g.attributes.aCol.needsUpdate = true; p.g.attributes.aSz.needsUpdate = true;
      p.mat.uniforms.uS.value = (renderer.domElement.height || 720) / (2 * Math.tan(camera.fov * Math.PI / 360)); if (!live) p.pts.visible = false; } }
  /* dash wind trail (all J.dash movers: Jett Tailwind, Neon Fast Lane / High Gear slide, Waylay Lightspeed, ...): 70 particles/s of speed streaks left behind the player, additive,
     0.35 s, 0.22 -> 0.05 m, tinted per agent (by eye: Jett pale blue-white #cfe8ff, Neon #3fd0ff, Waylay #c9a0ff, others white-grey); 3 puffs of dust at the start foot. */
  const DT = { Jett: [0.81, 0.91, 1], Neon: [0.25, 0.82, 1], Waylay: [0.79, 0.63, 1], Yoru: [0.4, 0.6, 1], Omen: [0.55, 0.45, 0.9], Raze: [1, 0.7, 0.3] }, WH = [0.9, 0.92, 0.95]; let lx = 0, lz = 0, ld = false, dacc = 0;
  function dashTick(dt) { const on = !!(J.dash && player && player.hp > 0); if (!on) { ld = false; return; } const vx = ld ? (player.x - lx) / dt : 0, vz = ld ? (player.z - lz) / dt : 0; lx = player.x; lz = player.z; ld = true; const sp = Math.hypot(vx, vz); if (sp < 3) return;
    const c = DT[J.pick] || WH; dacc += dt * 70; while (dacc >= 1) { dacc--; const t = Math.random(), h = 0.1 + Math.random() * 2.2; const ax = vx / sp, az = vz / sp, la = (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 2), ah = 2 + Math.random() * 6; /* 2H: farther ahead + wider + 0.4 m (the 0.18 m dots 1-4 m ahead flew past the camera in <0.2 s and were never in a frame) */ /* around + ahead of the camera so the streaks pass the screen edges in first person (and trail behind for onlookers) */ emit(true, player.x + ax * ah - az * la, (player.y || 0) + h, player.z + az * ah + ax * la, -vx * 0.45, 0, -vz * 0.45, 0.4, 0.4, 0.08, c[0], c[1], c[2], 0.85, 0, 0); } }
  /* heal motes (J.hl: Sage Healing Orb 100 HP / 5 s, Reyna Devour 50 HP / 3 s): 18 soft motes/s rising 0.8-1.6 m/s around the healed player (0.5-1.1 m out, so they pass the screen edges in first person),
     0.9-1.3 s, 0.14 -> 0.04 m, additive, tinted per agent (Sage #7dffe0, Reyna #d070ff, others #9dff9d). By eye from the Healing Orb / Devour showcase frames. */
  const HT = { Sage: [0.49, 1, 0.88], Reyna: [0.82, 0.44, 1] }; let hacc = 0;
  /* Skye Regrowth heal motes (no reference sheet in polish/ref): every ally inside the 18 m healing radius with hp < 100 gets ~12 motes/s, additive #b8ff66 (yellow-green, wiki Regrowth showcase), 0.16 -> 0.05 m, rise 0.8-1.6 m/s, 0.9-1.3 s, 0.4-0.8 m out */
  function regrowTick(dt) { if (!(typeof RS !== "undefined" && RS && RS.rg) || typeof allies === "undefined") return; for (const a of allies) { if (!a.alive || a.hp >= 100 || Math.hypot(a.g.position.x - player.x, a.g.position.z - player.z) >= 18) continue; if (Math.random() < dt * 12) { const q = Math.random() * 6.283, d = 0.4 + Math.random() * 0.4; emit(true, a.g.position.x + Math.cos(q) * d, a.g.position.y + 0.1 + Math.random() * 1.3, a.g.position.z + Math.sin(q) * d, 0, 0.8 + Math.random() * 0.8, 0, 0.9 + Math.random() * 0.4, 0.3, 0.08, 0.72, 1, 0.4, 0.95, 0, 0.2); } } }
  function healTick(dt) { try { regrowTick(dt); } catch (e) {} const h = J.hl; if (!h || h.tg !== player || !(player.hp > 0) || player.hp >= (h.cap || 100)) return; const c = HT[J.pick] || [0.62, 1, 0.62]; hacc += dt * 18; while (hacc >= 1) { hacc--; const a = Math.random() * 6.283, d = 0.5 + Math.random() * 0.6; emit(true, player.x + Math.cos(a) * d, (player.y || 0) + 0.1 + Math.random() * 1.2, player.z + Math.sin(a) * d, 0, 0.8 + Math.random() * 0.8, 0, 0.9 + Math.random() * 0.4, 0.14, 0.04, c[0], c[1], c[2], 0.85, 0, 0.2); } }
  function clear() { G.length = 0; for (const key in S) { const p = S[key]; p.age.fill(9); p.sz.fill(0); p.live = 0; p.pts.visible = false; p.g.attributes.aSz.needsUpdate = true; } }
  function mark() { return G.slice(); }
  function prune(keep) { const k = new Set(keep); for (let i = G.length - 1; i >= 0; i--) if (!k.has(G[i])) G.splice(i, 1); }
  return { emit, burst, gas, rig, tick, clear, mark, prune };
})();
{ const t0 = jTick; jTick = function (dt) { t0(dt); try { P2G.tick(dt); } catch (e) { xE(e); } }; }
{ const sb = sgxBarrierWall; /* Sage Barrier Orb build-up: ground dust kicked up along the 10 m line as the four slabs rise (by eye from the Barrier Orb showcase: pale dust, ~1 s): 20 puffs #a89f88, alpha .3, 0.8 -> 2.2 m, rise 0.6 m/s, 1.1 s; 10 bright jade motes (additive #bfeaff) */
  if (typeof sb === "function") sgxBarrierWall = function (p, yaw) { const h = sb.apply(this, arguments); try { if (h) { const c = Math.cos(yaw || 0), sn = -Math.sin(yaw || 0), y = p.y || 0; for (let i = 0; i < 30; i++) { const u = (Math.random() - 0.5) * 10; P2G.emit(false, p.x + c * u, y + 0.15, p.z + sn * u, (Math.random() - 0.5) * 0.8, 0.6, (Math.random() - 0.5) * 0.8, 1.3, 1.2, 3, 0.7, 0.66, 0.57, 0.55, 0, 0.8); } for (let i = 0; i < 10; i++) { const u = (Math.random() - 0.5) * 10; P2G.emit(true, p.x + c * u, y + 0.3, p.z + sn * u, 0, 1.5 + Math.random() * 1.5, 0, 0.9, 0.34, 0.1, 0.75, 0.92, 1, 0.9, 0, 0.3); } } } catch (e) {} return h; }; }
{ const kr = a18KRing; /* KAY/O ZERO/point + NULL/cmd pulse rings: 32 violet sparks ride the ring outward (speed r / life, additive #b070ff, 0.14 -> 0.05 m, 0.7 s life) and 10 white-violet motes rise from the centre; ring radius from the call (15 m ZERO/point, 42.5 m NULL/cmd) */
  if (typeof kr === "function") a18KRing = function (p, r, col, life) { const h = kr.apply(this, arguments); try { const T = Math.max(0.3, life || 0.6), n = 32, y = (p.y || 0) + 0.3; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.1; P2G.emit(true, p.x, y + Math.random() * 2.2, p.z, Math.cos(a) * r / T * 0.4, 0.2, Math.sin(a) * r / T * 0.4, Math.max(1, T * 1.6), 0.5, 0.15, 0.69, 0.44, 1, 0.95, 0, 0); } /* 2H: sparks trail the wave at 0.4 x its speed, 1+ s life, 0-2.2 m up: riding the ring (r / T = 30-50 m/s) they crossed the screen in 2 frames */ for (let i = 0; i < 10; i++) P2G.emit(true, p.x + (Math.random() - 0.5) * 0.8, y, p.z + (Math.random() - 0.5) * 0.8, 0, 1 + Math.random(), 0, 0.8, 0.14, 0.04, 0.85, 0.75, 1, 0.8, 0, 0.3); } catch (e) {} return h; }; }
{ const pb = rzxPaintBlast; /* Raze Paint Shells cluster blast (no reference sheet in polish/ref; sizes from the 3 m blast radius): 28 dark-orange paint droplets (#d94810, 0.4 -> 0.15 m (orange ones vanished against the fireball), out 3-9 m/s, up 2-7, gravity 9, 0.8-1.3 s) + 16 yellow additive sparks (#ffe680, 0.42 -> 0.1 m); submunitions (sub) get 0.4 x */
  if (typeof pb === "function") rzxPaintBlast = function (p, sub) { const h = pb.apply(this, arguments); try { const q = Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p, k = sub ? 0.4 : 1, R = Math.random; for (let i = 0; i < Math.round(28 * k); i++) { const a = R() * 6.283, sp = (3 + R() * 6) * (sub ? 0.7 : 1); P2G.emit(false, q.x, q.y + 0.4, q.z, Math.cos(a) * sp, 2 + R() * 5, Math.sin(a) * sp, 0.8 + R() * 0.5, 0.4, 0.15, 0.85, 0.28, 0.04, 0.95, 9, 0.3); } for (let i = 0; i < Math.round(16 * k); i++) { const a = R() * 6.283, sp = 2 + R() * 7; P2G.emit(true, q.x, q.y + 0.5, q.z, Math.cos(a) * sp, 2 + R() * 6, Math.sin(a) * sp, 0.5 + R() * 0.5, 0.42, 0.1, 1, 0.9, 0.5, 1, 7, 0.2); } } catch (e) {} return h; }; }
{ const N3 = (p) => Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p; /* teleports (no reference sheet in polish/ref; sizes from the 2 m / 0.8 s tendril bursts of the existing modules): */
  const ov = omxStepVanish, oa = omxStepArrive, yg = yoxGatecrashTP;
  /* Omen Shrouded Step: 10 dark violet smoke puffs (#38244f, alpha .5, 1.0 -> 2.6 m, rise .6-1.3 m/s, 1.3 s) + 14 violet-white motes (#b890ff additive, 0.3 -> 0.08 m, spiral up 1-2.5 m/s); arrival = 6 + 10 */
  const omen = (p, n1, n2) => { const q = N3(p), R = Math.random; for (let i = 0; i < n1; i++) { const a = R() * 6.283, d = R() * 0.8; P2G.emit(false, q.x + Math.cos(a) * d, q.y + 0.3 + R() * 1.4, q.z + Math.sin(a) * d, Math.cos(a) * 0.5, 0.6 + R() * 0.7, Math.sin(a) * 0.5, 1.3, 1.0, 2.6, 0.22, 0.14, 0.31, 0.5, 0, 0.5); } for (let i = 0; i < n2; i++) { const a = R() * 6.283, d = 0.3 + R() * 0.6; P2G.emit(true, q.x + Math.cos(a) * d, q.y + 0.1 + R() * 0.6, q.z + Math.sin(a) * d, -Math.sin(a) * 1.4, 1 + R() * 1.5, Math.cos(a) * 1.4, 0.9 + R() * 0.4, 0.3, 0.08, 0.72, 0.56, 1, 0.9, 0, 0.3); } };
  if (typeof ov === "function") omxStepVanish = function (p) { const h = ov.apply(this, arguments); try { omen(p, 10, 14); } catch (e) {} return h; };
  if (typeof oa === "function") omxStepArrive = function (p) { const h = oa.apply(this, arguments); try { omen(p, 6, 10); } catch (e) {} return h; };
  /* Yoru Gatecrash teleport: blue-white rift flash (2 soft cores 1.4 -> 2.8 m, 0.3 s, additive) + 24 blue sparks (#4d8cff, 0.3 -> 0.06 m) flung out 3-6 m/s, up 1-3, 0.6 s */
  if (typeof yg === "function") yoxGatecrashTP = function (p) { const h = yg.apply(this, arguments); try { const q = N3(p), R = Math.random; for (let i = 0; i < 2; i++) P2G.emit(true, q.x, q.y + 1.0, q.z, 0, 0, 0, 0.35, 1.4, 2.8, 0.55, 0.75, 1, 0.55, 0, 0); for (let i = 0; i < 24; i++) { const a = R() * 6.283, sp = 3 + R() * 3; P2G.emit(true, q.x, q.y + 0.5 + R(), q.z, Math.cos(a) * sp, 1 + R() * 2, Math.sin(a) * sp, 0.4 + R() * 0.3, 0.3, 0.06, 0.3, 0.55, 1, 0.95, 2, 0.5); } } catch (e) {} return h; };
}
{ const N3 = (p) => Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : (p && p.isVector3 ? p : p); /* trap triggers (no reference sheet in polish/ref; numbers chosen to read at 6 m): */
  const wt = cyxWireTrigger, ab = kjxAlarmbotAlert, bb = kjxAlarmbotBoom, nn = kjxNanoActivate;
  /* Cypher Trapwire trigger: 16 white-cyan sparks (#b8f4ff additive, 0.55 -> 0.1 m) radial 2-5 m/s at wire height 0.3-1 m, 0.45 s; a revealed target (2nd arg) adds 10 more */
  if (typeof wt === "function") cyxWireTrigger = function (p, target) { const h = wt.apply(this, arguments); try { const q = N3(p), R = Math.random; for (let i = 0; i < (target ? 36 : 22); i++) { const a = R() * 6.283, sp = 2 + R() * 3; P2G.emit(true, q.x, q.y + 0.3 + R() * 0.7, q.z, Math.cos(a) * sp, 0.5 + R() * 1.5, Math.sin(a) * sp, 0.3 + R() * 0.25, 0.55, 0.1, 0.72, 0.96, 1, 1, 2, 0.4); } } catch (e) {} return h; };
  /* Killjoy Alarmbot: alert = 12 yellow pings (#ffe040 additive, 0.28 -> 0.08 m) ring-out 3 m/s + 4 up; boom = 28 yellow-orange embers (#ffb020, 0.34 -> 0.08, gravity 7, 5-9 m/s) + 6 grey puffs 1.2 -> 3 m */
  if (typeof ab === "function") kjxAlarmbotAlert = function (p) { const h = ab.apply(this, arguments); try { const q = N3(p), R = Math.random; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; P2G.emit(true, q.x, q.y + 0.4, q.z, Math.cos(a) * 3, 0.3, Math.sin(a) * 3, 0.5, 0.28, 0.08, 1, 0.88, 0.25, 1, 0, 0.5); } for (let i = 0; i < 4; i++) P2G.emit(true, q.x, q.y + 0.3, q.z, 0, 2 + R() * 2, 0, 0.6, 0.3, 0.08, 1, 0.9, 0.3, 1, 0, 0.2); } catch (e) {} return h; };
  if (typeof bb === "function") kjxAlarmbotBoom = function (p) { const h = bb.apply(this, arguments); try { const q = N3(p), R = Math.random; for (let i = 0; i < 28; i++) { const a = R() * 6.283, sp = 5 + R() * 4; P2G.emit(true, q.x, q.y + 0.4, q.z, Math.cos(a) * sp, 2 + R() * 5, Math.sin(a) * sp, 0.6 + R() * 0.5, 0.34, 0.08, 1, 0.69, 0.13, 1, 7, 0.3); } for (let i = 0; i < 6; i++) P2G.emit(false, q.x + (R() - 0.5), q.y + 0.4, q.z + (R() - 0.5), (R() - 0.5) * 1.5, 0.8, (R() - 0.5) * 1.5, 1.2, 1.2, 3, 0.4, 0.38, 0.36, 0.4, 0, 0.5); } catch (e) {} return h; };
  /* Killjoy Nanoswarm activation: while the swarm is active (secs) 40 / s yellow-green motes (#d8ff40 additive, 0.2 -> 0.06 m, 0.9 s) swirl at 0.8 m/s inside the radius, rising 0.4-1 m/s; 24 motes burst at the start */
  if (typeof nn === "function") kjxNanoActivate = function (p, r, secs) { const h = nn.apply(this, arguments); try { const q = N3(p), R = Math.random, RR = r || 4.5, T = (secs || 5) + 1; const one = () => { const a = R() * 6.283, d = Math.sqrt(R()) * RR; P2G.emit(true, q.x + Math.cos(a) * d, q.y + 0.1 + R() * 0.5, q.z + Math.sin(a) * d, -Math.sin(a) * 0.8, 0.4 + R() * 0.6, Math.cos(a) * 0.8, 0.9, 0.2, 0.06, 0.85, 1, 0.25, 0.9, 0, 0.2); }; for (let i = 0; i < 24; i++) one(); P2G.rig(null, q.x, q.z, T, 40, one); } catch (e) {} return h; };
}
{ /* wall edges (no reference sheet in polish/ref; numbers chosen to read at 6-10 m): rigs emit along the wall near the camera (the section within -12..+20 m of the camera's projection on the wall, so the 256 slots are not spent 40 m away) */
  const nf = neoxFastLane, pb = phxBlazePath, ht = hbxHighTide, Rn = Math.random;
  const near = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, tp = (camera.position.x - ax) * ux + (camera.position.z - az) * uz; const t = Math.max(0, Math.min(L, tp - 12 + Rn() * 32)); return [ax + ux * t, az + uz * t]; };
  /* Neon Fast Lane: 2 walls 3.5 m apart, 4.2 m tall, ~45 m long (neoxFLPlan): 70 sparks/s total, #4dc8ff additive, 0.6 -> 0.12 m (0.34 m did not read against the wall), rise 1-3 m/s, 1.0 s, anywhere on the wall height, plus drifting white-blue motes */
  if (typeof nf === "function") neoxFastLane = function (o, yaw, seconds) { const h = nf.apply(this, arguments); try { const oo = Array.isArray(o) ? { x: o[0], y: o[1] || 0, z: o[2] } : o, dx = -Math.sin(yaw || 0), dz = -Math.cos(yaw || 0), sx = -dz, sz = dx, pl = neoxFLPlan(oo, { x: dx, z: dz }), LEN = (pl.len || 45) + (pl.back || 1.5), y0 = pl.n ? pl.ref : (oo.y || 0), ax = oo.x - dx * (pl.back || 1.5), az = oo.z - dz * (pl.back || 1.5), bx = ax + dx * LEN, bz = az + dz * LEN;
      P2G.rig(null, oo.x, oo.z, Math.max(1, seconds || 6), 70, () => { const s = Rn() < 0.5 ? -1 : 1, [x, z] = near(ax, az, bx, bz); P2G.emit(true, x + sx * s * 1.75, y0 + Rn() * 4.2, z + sz * s * 1.75, 0, 1 + Rn() * 2, 0, 1.0, 0.6, 0.12, 0.45, 0.85, 1, 1, 0, 0.3); }); } catch (e) {} return h; };
  /* Phoenix Blaze: embers (#ff8c26 additive, 0.34 -> 0.08 m, rise 1.2-3.2 m/s, 1.0 s) from the wall's base to its height (3 m), 34 / s along the polyline, for grow + life seconds */
  if (typeof pb === "function") phxBlazePath = function (pts, o2) { const h = pb.apply(this, arguments); try { const op = o2 || {}, life = (op.grow || 0.6) + (op.life || 8), H = op.height || 3, n = pts.length, c0 = pts[0], cl = pts[n - 1]; P2G.rig(null, (c0.x + cl.x) / 2, (c0.z + cl.z) / 2, life, 34, () => { const i = Math.min(n - 2, Math.floor(Rn() * (n - 1))), a = pts[i], b = pts[i + 1], [x, z] = n === 2 ? near(a.x, a.z, b.x, b.z) : (() => { const t = Rn(); return [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]; })(); P2G.emit(true, x, (a.y || 0) + 0.1 + Rn() * H * 0.6, z, (Rn() - 0.5) * 0.5, 1.2 + Rn() * 2, (Rn() - 0.5) * 0.5, 1.0, 0.34, 0.08, 1, 0.55, 0.15, 1, 0, 0.3); }); } catch (e) {} return h; };
  /* Harbor High Tide: foam droplets (#e0f8ff, normal blend, 0.34 -> 0.14 m, alpha .8, gravity 5, 1.1 s) thrown from the curling lip (4.4 m) + 12 / s additive mist motes at the base, riding the wall group (it moves with the aim) */
  if (typeof ht === "function") hbxHighTide = function (p0, yaw0, opts) { const h = ht.apply(this, arguments); try { const g = h && h.obj, W = (opts && opts.width) || 10, H = (opts && opts.height) || 4.4, RAD = W * 0.85, TH = W / RAD; if (g) P2G.rig(g, p0.x, p0.z, ((opts && opts.life) || 12) + 0.8, 40, () => { const th = (Rn() - 0.5) * TH, lx = RAD * Math.sin(th), lz = -RAD + RAD * Math.cos(th), c = Math.cos(g.rotation.y), sn = Math.sin(g.rotation.y), x = g.position.x + lx * c + lz * sn, z = g.position.z - lx * sn + lz * c, lip = Rn() < 0.7; P2G.emit(!lip, x, g.position.y + (lip ? H - 0.3 + Rn() * 0.6 : 0.2 + Rn() * 1.5), z, (Rn() - 0.5) * 1.2, lip ? 1 + Rn() * 2 : 0.8, (Rn() - 0.5) * 1.2, 1.1, lip ? 0.34 : 0.5, lip ? 0.14 : 0.2, 0.88, 0.97, 1, lip ? 0.8 : 0.4, lip ? 5 : 0, 0.3); }); } catch (e) {} return h; };
}
{ const pm = cvxPickMeUp; /* Clove Pick-me-up (self buff after a kill; no reference sheet): 16 motes/s, additive #ff8ae0, 0.3 -> 0.08 m, 0.5-1.1 m around the player, rise 0.8-1.6 m/s, for the buff duration */
  if (typeof pm === "function") cvxPickMeUp = function (dur) { const h = pm.apply(this, arguments); try { P2G.rig(null, player.x, player.z, Math.max(0.8, dur || 1.8), 16, () => { const q = Math.random() * 6.283, d = 0.5 + Math.random() * 0.6; P2G.emit(true, player.x + Math.cos(q) * d, (player.y || 0) + 0.1 + Math.random() * 1.2, player.z + Math.sin(q) * d, 0, 0.8 + Math.random() * 0.8, 0, 0.9 + Math.random() * 0.4, 0.3, 0.08, 1, 0.54, 0.88, 0.95, 0, 0.2); }); } catch (e) {} return h; }; }
{ const cg = cyxCage, rr = xRcnRings; /* Cypher Cyber Cage + Sova Recon Bolt pulse (no reference sheet; numbers chosen to read at 6-10 m) */
  /* Cyber Cage: while up (secs) 30 / s cyan sparks (#73f2ff additive, 0.4 -> 0.08 m, 0.9 s) on the cylinder edge (radius r, 0-3.5 m up, rise 1-2 m/s) */
  if (typeof cg === "function") cyxCage = function (p, r, halfH, secs) { const h = cg.apply(this, arguments); try { const q = Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p, RR = r || 3.72; P2G.rig(null, q.x, q.z, secs || 7.25, 30, () => { const a = Math.random() * 6.283; P2G.emit(true, q.x + Math.cos(a) * RR, q.y + Math.random() * 3.5, q.z + Math.sin(a) * RR, 0, 1 + Math.random(), 0, 0.9, 0.4, 0.08, 0.45, 0.95, 1, 0.95, 0, 0.3); }); } catch (e) {} return h; };
  /* Recon Bolt pulse (xRcnRings; enemy bolts red-orange): 28 sparks (#4db8ff additive, 0.4 -> 0.1 m, 0.3-1.5 m up, 7-10 m/s out, 1.1 s) fly out with the rings */
  if (typeof rr === "function") xRcnRings = function (p, en) { const h = rr.apply(this, arguments); try { const q = Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p, c = en ? [1, 0.5, 0.2] : [0.3, 0.72, 1]; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, sp = 7 + Math.random() * 3; P2G.emit(true, q.x, q.y + 0.3 + Math.random() * 1.2, q.z, Math.cos(a) * sp, 0.3, Math.sin(a) * sp, 1.1, 0.4, 0.1, c[0], c[1], c[2], 0.95, 0, 0.3); } } catch (e) {} return h; }; }
{ const sb = svxShockBurst, sf = chxSlowField; /* Sova Shock Dart burst + Chamber Trademark slow field (no reference sheet; numbers chosen to read at 6-10 m) */
  /* Shock burst: 2 white-blue flash cores (1.2 -> 2.4 m, 0.25 s) + 30 electric sparks (#9ed8ff additive, 0.4 -> 0.08 m, 4-9 m/s out, 1-4 up, gravity 4, 0.4-0.8 s) */
  if (typeof sb === "function") svxShockBurst = function (p) { const h = sb.apply(this, arguments); try { const q = Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p; for (let i = 0; i < 2; i++) P2G.emit(true, q.x, q.y, q.z, 0, 0, 0, 0.25, 1.2, 2.4, 0.6, 0.8, 1, 0.5, 0, 0); for (let i = 0; i < 30; i++) { const a = Math.random() * 6.283, sp = 4 + Math.random() * 5; P2G.emit(true, q.x, q.y + 0.2, q.z, Math.cos(a) * sp, 1 + Math.random() * 3, Math.sin(a) * sp, 0.4 + Math.random() * 0.4, 0.4, 0.08, 0.62, 0.85, 1, 1, 4, 0.3); } } catch (e) {} return h; };
  /* Trademark slow field (radius r, secs): 26 gold motes/s (#ffd68a additive, 0.4 -> 0.1 m, 1.1 s) swirling inside the radius, rising 0.5-1.2 m/s */
  if (typeof sf === "function") chxSlowField = function (p, r, secs) { const h = sf.apply(this, arguments); try { const q = Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] } : p, RR = r || 6; P2G.rig(null, q.x, q.z, secs || 4, 26, () => { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * RR; P2G.emit(true, q.x + Math.cos(a) * d, q.y + 0.1 + Math.random() * 0.6, q.z + Math.sin(a) * d, -Math.sin(a) * 0.8, 0.5 + Math.random() * 0.7, Math.cos(a) * 0.8, 1.1, 0.4, 0.1, 1, 0.84, 0.54, 0.9, 0, 0.2); }); } catch (e) {} return h; }; }
{ const bi = brxIncendiary, ph = phxHotHands; /* molly fires: ground embers + smoke wisps (P2G fire) on top of the module's flames */
  if (typeof bi === "function") brxIncendiary = function (p, r, life) { const h = bi.apply(this, arguments); try { if (h) P2G.gas(null, p.x, (p.y || 0) + 0.05, p.z, r || 4.5, "fire", Math.max(1, life || 7)); } catch (e) {} return h; };
  if (typeof ph === "function") phxHotHands = function (c, R, life) { const h = ph.apply(this, arguments); try { if (h) P2G.gas(null, c.x, (c.y || 0) + 0.05, c.z, R || 3, "fire", Math.max(1, life || 6)); } catch (e) {} return h; }; }
const a18TickJ = jTick; jTick = function (dt) { a18TickJ(dt); try { a18Tick(dt); } catch (e) { xE(e); } };

// ---- AGENTS 18 ONLINE ----
// Server-authoritative online rendering for the 18 agents: fx rows (server/src/agents18.js fx kinds) synced from
// netSyncEffects, and the rs status block (supp/jam/hind/haste/stim/decay, spike.js roundState) on the HUD.
// Shapes follow the offline a18 visuals: clouds for fields/smokes, flat rings for zones/pulses, walls for
// barriers, small meshes for devices/movers. Colors match the offline casts above.
const A18VIS = { star: ["star", 0xb9a7ff, .9], divide: ["wall", 0x9a6ff0, .5], conting: ["wall", 0x6a9af0, .45], fastlane: ["wall", 0x3a8af0, .45], shear: ["wall", 0xd04a8a, .5], tscreen: ["wall", 0x7ac24a, .4],
 tide: ["wave", 0x3fd0c0, .5], reckon: ["wave", 0x3fd0c0, .6], bassq: ["wave", 0x3fd0c0, .5], nightfall: ["wave", 0x241a40, .7], armag: ["armag", 0xff5a2a, .55], surge: ["wave", 0x3fd0c0, .5], paths: ["ring", 0xf0c04a, .5],
 pit: ["cloud", 0x6ab23a, .4], cove: ["cloud", 0x3fd0c0, .4], garden: ["cloud", 0xd04a8a, .35], choke: ["cloud", 0x8a6af0, .4], vine: ["cloud", 0xd04a8a, .4], gnet: ["cloud", 0x6a4af0, .5], seize: ["cloud", 0x4a2a8a, .5], mosh: ["cloud", 0xff7a1a, .5], fire: ["cloud", 0xff5a1a, .5], orbital: ["cloud", 0xff8a3a, .45], frag: ["cloud", 0xffa03a, .45], salvo: ["cloud", 0xff6a3a, .5], snake: ["cloud", 0x6ab23a, .45], susp: ["cloud", 0xc04af0, .35],
 gwell: ["ring", 0x8a6af0, .6], nova: ["ring", 0xb08af0, .6], pull: ["ring", 0x8a6af0, .5], displ: ["ring", 0x9a6ff0, .5], stim: ["ring", 0xf0e0b0, .5], mpulse: ["ring", 0x3fd0c0, .55], nullcmd: ["ring", 0x8a2af0, .45], haunt: ["ring", 0xd04a8a, .45], blast: ["ring", 0xff8a5a, .6], sd: ["ring", 0x3fd0c0, .55], sensor: ["ring", 0xf0c04a, .4], undercut: ["ring", 0x6a9af0, .55], satur: ["ring", 0xf0c04a, .5], zero: ["ring", 0x8a2af0, .5],
 emitter: ["dev", 0x8a6af0], ceptor: ["dev", 0x3fd0c0], rose: ["dev", 0xd04a8a], sdrone: ["dev", 0x3fd0c0], xcut: ["dev", 0x3fd0c0], mesh: ["dev", 0xc0c8d0], sensor2: ["dev", 0xf0c04a],
 cage: ["dev", 0x5a6a6c, .6], gatefake: ["ring", 0x8a92ff, .5], seeker: ["orb", 0x3fd0c0], decoy: ["orb", 0x8a92ff], dizzy: ["orb", 0x3fd0c0], anni: ["orb", 0xff4a6a], wing: ["orb", 0x3fd0c0] };

// Armageddon strike path: a thin ground outline (12 m x 32 m, 15 seam ticks) while it runs; the damage is shown as per-detonation
// explosions (a18ArmagBoom: expanding fireball + shock ring + lit core), not slabs. Used offline and by the online fx row.
let a18BoomGeo = null, a18BoomRing = null;
function a18ArmagGroup(px, pz, dx, dz, online) {
  try { if (typeof J !== "undefined" && J && J.pick === "Tejo" && typeof b14TejoArmagBoom === "function") return { grp: new THREE.Group(), segs: [], flash: [], fired: [] }; } catch (e) {}
  const AG = A18C.armag, grp = new THREE.Group(), pts = [], rx = -dz, rz = dx, hw = AG.w / 2;
  const gy = (x, z) => { try { const g = groundAt(x, z, 0.3, typeof player !== "undefined" ? player.y : 3); return Number.isFinite(g) ? g + 0.08 : 0.08; } catch (err) { return 0.08; } };
  const P = (f, sd) => { const x = px + dx * f + rx * sd, z = pz + dz * f + rz * sd; return [x, gy(x, z), z]; };
  const seg = (a, b) => { pts.push(...a, ...b); };
  const N = AG.segs, L = AG.seg;
  for (let k = 0; k < N; k++) { seg(P(k * L, -hw), P((k + 1) * L, -hw)); seg(P(k * L, hw), P((k + 1) * L, hw)); }
  for (let k = 0; k <= N; k++) seg(P(k * L, -hw), P(k * L, hw));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  grp.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xff7a30, transparent: true, opacity: 0.55, depthWrite: false })));
  scene.add(grp); return { grp, segs: [], flash: [], fired: [] };
}
function a18ArmagFree(g) { if (!g) return; scene.remove(g.grp); g.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }

// Breach Rolling Thunder blast, built from the wiki showcase clip (Rolling_Thunder_Showcase.mp4): the ground fractures into dark cracks glowing orange,
// jagged orange-yellow spikes burst up out of it, rock debris flies, dark grey smoke puffs rise. One call = one blast slice (w x seg m).
let a18QkTex = null, a18QkCone = null, a18QkBox = null, a18QkSph = null;
let a18AcidTex = null, a18AcidSpike = null, a18AcidDrop = null;
/* Viper Snake Bite (wiki Snake_Bite showcase clip, frames viewed): the canister bursts into jagged translucent green fronds that
   settle into a flat, bright lime acid pool with darker bubble rings, pale blobs and a ragged edge. Not a plain disc. */
function a18AcidPool(cx, gy, cz, r, life, online) {
  if (!a18AcidTex) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.clearRect(0, 0, 256, 256);
    const N = 48, edge = []; for (let i = 0; i < N; i++) edge.push(0.8 + Math.random() * 0.2);
    g.beginPath(); for (let i = 0; i <= N; i++) { const a = (i % N) / N * Math.PI * 2, k = edge[i % N] * (i % 2 ? 0.96 : 1); const x = 128 + Math.cos(a) * 124 * k, y = 128 + Math.sin(a) * 124 * k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.save(); g.clip();
    const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "#7dff3a"); gr.addColorStop(0.75, "#58e022"); gr.addColorStop(1, "#3cb818"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) { const x = 20 + Math.random() * 216, y = 20 + Math.random() * 216, rr = 6 + Math.random() * 16; g.strokeStyle = "rgba(20,110,10,0.55)"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.stroke(); g.fillStyle = "rgba(190,255,120,0.28)"; g.beginPath(); g.arc(x - rr * 0.25, y - rr * 0.25, rr * 0.45, 0, 6.3); g.fill(); }
    g.restore(); g.strokeStyle = "rgba(190,255,130,0.9)"; g.lineWidth = 4; g.stroke();
    a18AcidTex = new THREE.CanvasTexture(c);
    a18AcidSpike = new THREE.ConeGeometry(0.35, 1, 3); a18AcidSpike.translate(0, 0.5, 0);
  }
  const poolMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uT: { value: 0 }, uFade: { value: 1 }, uSeed: { value: Math.random() * 50 } },
    vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 vP; uniform float uT, uSeed, uFade; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);} void main(){ vec2 p=vP; float r=length(p), an=atan(p.y,p.x); float edge=0.68+0.17*n(vec2(an*2.5+uSeed,uSeed))+0.09*n(vec2(an*6.+uSeed,uSeed+3.))+0.045*n(vec2(an*15.+uSeed,uT*0.7)); float a=smoothstep(edge,edge-0.04,r); if(a<0.01) discard; float w=n(p*6.+vec2(uT*0.8,-uT*0.5))*0.65+n(p*13.-uT*0.9)*0.35; vec3 col=mix(vec3(0.12,0.80,0.08),vec3(0.42,1.0,0.22),w); vec2 pw=p+vec2(n(p*4.+uSeed),n(p*4.-uSeed))*0.18; vec2 g=pw*6.; vec2 gi=floor(g), gf=fract(g)-0.5; float rad=0.10+0.16*h(gi+11.); float d=length(gf+(vec2(h(gi),h(gi+7.))-0.5)*0.55); float b=smoothstep(rad,rad-0.04,d)*step(0.55,h(gi+3.)); col=mix(col,vec3(0.78,1.0,0.5),b*0.55); float ring=smoothstep(0.05,0.0,abs(d-rad))*step(0.55,h(gi+3.)); col*=1.0-ring*0.25; float sp=smoothstep(0.90,1.0,n(p*16.+uT*0.8)); col+=sp*0.45; col*=mix(0.72,1.0,smoothstep(edge,edge-0.14,r)); float lip=smoothstep(edge-0.10,edge-0.03,r)*a; col=mix(col,vec3(0.62,1.0,0.36),lip*0.4); gl_FragColor=vec4(col,0.95*a*uFade); }" });
  const mats = { pool: poolMat, spike: new THREE.MeshBasicMaterial({ color: 0x5cff30, transparent: true, opacity: 0.6, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }), drop: new THREE.MeshBasicMaterial({ color: 0x6dff3a, transparent: true, opacity: 0.85, depthWrite: false, fog: false, toneMapped: false }), bub: new THREE.MeshBasicMaterial({ color: 0xc6ff82, transparent: true, opacity: 0.55, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }) };
  const E = { kind: "acidfx", age: 0, life, r, items: [], mats, online: !!online };
  const pm = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mats.pool); pm.rotation.x = -Math.PI / 2; pm.rotation.z = Math.random() * 6.28; pm.position.set(cx, gy + 0.07, cz); pm.scale.setScalar(0.1); scene.add(pm); E.items.push({ m: pm, t: "pool" });
  for (let k = 0; k < 0; k++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r * 0.85, m = new THREE.Mesh(a18AcidSpike, mats.spike); m.position.set(cx + Math.cos(a) * d, gy, cz + Math.sin(a) * d); const lean = 0.25 + Math.random() * 0.5; m.rotation.set(Math.sin(a) * lean, 0, -Math.cos(a) * lean); m.scale.set(0.35 + Math.random() * 0.5, 0.01, 0.35 + Math.random() * 0.5); scene.add(m); E.items.push({ m, t: "spike", h: 0.5 + Math.random() * 1.1 * (1 - d / r * 0.5), d: Math.random() * 0.12 }); }
  if (!a18AcidDrop) a18AcidDrop = new THREE.SphereGeometry(1, 6, 5);
  for (let k = 0; k < 64; k++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r * 1.05, vy = 2.2 + Math.random() * 3.6, tt = 2 * vy / 9.8, m = new THREE.Mesh(a18AcidDrop, mats.drop), sc = 0.04 + Math.random() * 0.1; m.scale.setScalar(sc); m.visible = false; scene.add(m); E.items.push({ m, t: "drop", x0: cx, z0: cz, y0: gy + 0.1, vx: Math.cos(a) * d / tt, vz: Math.sin(a) * d / tt, vy, tt, d: Math.random() * 0.25, sc }); }
  for (let k = 0; k < 18; k++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r * 0.84, m = new THREE.Mesh(a18AcidDrop, mats.bub), sc = 0.055 + Math.random() * 0.11; m.scale.setScalar(sc); m.visible = false; scene.add(m); E.items.push({ m, t: "bub", x: cx + Math.cos(a) * d, y: gy + 0.11, z: cz + Math.sin(a) * d, sc, ph: Math.random() * 2.0 }); }
  a18Fx(E); return E;
}
function a18AcidFree(E) { for (const it of E.items) { scene.remove(it.m); if (it.t === "pool") it.m.geometry.dispose(); } for (const k in E.mats) E.mats[k].dispose(); E.dead = true; }
let a18DustT = null;
function a18DustTex() { if (a18DustT) return a18DustT; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); for (let i = 0; i < 26; i++) { const x = 64 + (Math.random() - 0.5) * 60, y = 64 + (Math.random() - 0.5) * 60, r = 16 + Math.random() * 22, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,0.28)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } a18DustT = new THREE.CanvasTexture(c); return a18DustT; }
function a18QuakeBlast(cx, gy, cz, yaw, w, seg, fault) {
  if (!a18QkTex) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.clearRect(0, 0, 256, 256); g.lineCap = "round";
    const crack = (x, y, a, len, wd, d) => { if (d > 3 || len < 8) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      g.strokeStyle = "rgba(255,150,30,0.9)"; g.lineWidth = wd + 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = "rgba(25,15,10,0.95)"; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = "rgba(255,230,120,0.9)"; g.lineWidth = Math.max(1, wd * 0.35); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      crack(x2, y2, a + (Math.random() - 0.5) * 0.9, len * 0.75, wd * 0.8, d + 1); if (Math.random() < 0.7) crack(x2, y2, a + (Math.random() < 0.5 ? 1 : -1) * (0.5 + Math.random() * 0.7), len * 0.6, wd * 0.7, d + 1); };
    for (let i = 0; i < 9; i++) crack(128, 128, (i / 9) * Math.PI * 2 + Math.random() * 0.5, 40 + Math.random() * 50, 5, 0);
    a18QkTex = new THREE.CanvasTexture(c);
    a18QkCone = new THREE.ConeGeometry(0.45, 1, 4); a18QkCone.translate(0, 0.5, 0); a18QkBox = new THREE.BoxGeometry(1, 1, 1); a18QkSph = new THREE.SphereGeometry(1, 8, 6);
  }
  const mk = (c, o, add) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const E = { kind: "quakefx", age: 0, life: 2.2, items: [], mats: { crack: new THREE.MeshBasicMaterial({ map: a18QkTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), spike: mk(0xff7a10, 1), spike2: mk(0xffc030, 1), rock: mk(0x3a2a20, 1), smoke: new THREE.SpriteMaterial({ map: a18DustTex(), color: 0xb89a78, transparent: true, depthWrite: false, opacity: 0.4 }) } };
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), add = (m, o) => { scene.add(m); E.items.push(Object.assign({ m }, o)); return m; };
  const R = (a, b) => a + Math.random() * (b - a), P = (u, v) => [cx + fx * v - fz * u, cz + fz * v + fx * u]; /* u: across (w), v: along (seg) */
  for (let k = 0; k < 3; k++) { const [x, z] = P(R(-w / 3, w / 3), R(-seg / 2, seg / 2)), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), E.mats.crack); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.random() * 6.28; m.position.set(x, gy + 0.06 + k * 0.004, z); m.scale.setScalar(fault ? 5 : R(7, 10)); add(m, { t: "crack" }); }
  for (let k = 0, nk = fault ? 4 : 14; k < nk; k++) { const [x, z] = P(R(-w / 2, w / 2), R(-seg * 0.75, seg * 0.75)), m = new THREE.Mesh(a18QkCone, k % 3 ? E.mats.spike : E.mats.spike2), h = R(1.6, 4.2); m.position.set(x, gy, z); m.rotation.set(R(-0.35, 0.35), R(0, 6.28), R(-0.35, 0.35)); m.scale.set(R(0.8, 1.8), 0.01, R(0.8, 1.8)); add(m, { t: "spike", h, d: R(0, 0.12) }); }
  for (let k = 0, nk = fault ? 5 : 16; k < nk; k++) { const [x, z] = P(R(-w / 2, w / 2), R(-seg * 0.6, seg * 0.6)), m = new THREE.Mesh(a18QkBox, E.mats.rock); m.position.set(x, gy + 0.3, z); const s2 = R(0.12, 0.4); m.scale.set(s2, s2 * R(0.5, 1.2), s2 * R(0.7, 1.5)); add(m, { t: "rock", v: [R(-4, 4), R(5, 11), R(-4, 4)], r: [R(-9, 9), R(-9, 9), R(-9, 9)] }); }
  for (let k = 0, nk = fault ? 0 : 5; k < nk; k++) { const [x, z] = P(R(-w / 2.5, w / 2.5), R(-seg / 2, seg / 2)), m = new THREE.Sprite(E.mats.smoke); m.position.set(x, gy + 0.8, z); add(m, { t: "smoke", s0: R(2.2, 3.8), v: R(1.4, 2.6), d: R(0, 0.25) }); }
  /* 2G: pooled embers + ground dust (wiki Rolling_Thunder / Fault_Line showcase frames, by eye): orange sparks #ffa030 fly up 2-6 m/s with gravity 6, 0.9-1.5 s, 0.12 -> 0.04 m, additive;
     grey-brown dust #7a6a5a puffs 1.0 -> 2.6 m, alpha .3, 1.4 s. Blast: 18 embers + 10 puffs; Fault Line strip: 8 + 6. */
  try { const ne = fault ? 14 : 30, nd = fault ? 8 : 14; /* 2H: embers 0.4 m, dust alpha .45 (0.26 m / alpha .3 did not read at 5 m in a 1280x720 shot) */ for (let k = 0; k < ne; k++) { const [x, z] = P(R(-w / 2, w / 2), R(-seg * 0.6, seg * 0.6)); P2G.emit(true, x, gy + 0.2, z, R(-1.2, 1.2), R(2, 6), R(-1.2, 1.2), R(1.0, 1.7), 0.4, 0.12, 1, 0.63, 0.19, 1, 6, 0.2); }
    for (let k = 0; k < nd; k++) { const [x, z] = P(R(-w / 2, w / 2), R(-seg * 0.6, seg * 0.6)); P2G.emit(false, x, gy + 0.3, z, R(-0.5, 0.5), R(0.5, 1.4), R(-0.5, 0.5), 1.4, 1.4, 3.6, 0.52, 0.45, 0.37, 0.45, 0, 0.8); } } catch (e) {}
  a18Fx(E); return E;
}

// Breach Fault Line (wiki Fault_Line_Showcase.mp4): a yellow line, then the ground cracks open along it glowing orange with a few spikes, no smoke.
function a18FaultVis(px, pz, fx, fz, nr, L, w) {
  const yaw = Math.atan2(-fx, -fz), seg = 5, n = Math.max(1, Math.ceil(L / seg));
  for (let i = 0; i < n; i++) { const v = nr + Math.min(L, i * seg + seg / 2), cx = px + fx * v, cz = pz + fz * v; let gy = typeof player !== "undefined" ? player.y : 0; try { const g = groundAt(cx, cz, 0.3, gy + 1); if (Number.isFinite(g)) gy = g; } catch (err) {} a18QuakeBlast(cx, gy, cz, yaw, w * 2, seg, true); }
}
// Breach Aftershock (wiki Aftershock_Showcase.mp4): a bright fireball with concentric expanding rings at the wall.
// Aftershock burst look (wiki showcase NSpzNG2qfyc frames): besides the fire flash, thin jagged orange-yellow cracks fan out of the burst and fade in ~0.6 s
function a18AfterCracks(x, y, z) { const pos = [], R = Math.random, N = 9, W = 0.022;
  for (let i = 0; i < N; i++) { const th = R() * Math.PI * 2, ph = (R() - 0.5) * 1.5, dx = Math.cos(th) * Math.cos(ph), dy = Math.sin(ph), dz = Math.sin(th) * Math.cos(ph), L = 1.6 + R() * 1.9, S = 5;
    let jx = -dz, jy = 0, jz = dx; const jl = Math.hypot(jx, jz) || 1; jx /= jl; jz /= jl; let wx = dy * jz, wy = dz * jx - dx * jz, wz = -dy * jx; const wl = Math.hypot(wx, wy, wz) || 1; wx = wx / wl * W; wy = wy / wl * W; wz = wz / wl * W;
    let prev = [x, y, z];
    for (let k = 1; k <= S; k++) { const t = L * k / S, j = k === S ? 0 : (k % 2 ? 1 : -1) * (0.25 + R() * 0.3), q = [x + dx * t + jx * j, y + dy * t + jy * j, z + dz * t + jz * j];
      pos.push(prev[0] - wx, prev[1] - wy, prev[2] - wz, prev[0] + wx, prev[1] + wy, prev[2] + wz, q[0] - wx, q[1] - wy, q[2] - wz, prev[0] + wx, prev[1] + wy, prev[2] + wz, q[0] + wx, q[1] + wy, q[2] + wz, q[0] - wx, q[1] - wy, q[2] - wz); prev = q; } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff9a28, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m);
  a18Fx({ kind: "crack", m, age: 0, life: 0.6, t: 99 }); }
function a18RockGeyser(x, fy, z) { // fy = floor height: dark rock chunks thrown up and falling back, a grey-brown dust column billowing out of the cracks
  if (!a18GeyBox) a18GeyBox = new THREE.BoxGeometry(1, 1, 1);
  const E = { kind: "quakefx", age: 0, life: 1.9, items: [], mats: { rock: new THREE.MeshBasicMaterial({ color: 0x5a4636, transparent: true, opacity: 1, depthWrite: false }), smoke: new THREE.SpriteMaterial({ map: a18DustTex(), color: 0xc2a684, transparent: true, depthWrite: false, opacity: 0.6 }), crack: new THREE.MeshBasicMaterial({ visible: false }), spike: new THREE.MeshBasicMaterial({ visible: false }), spike2: new THREE.MeshBasicMaterial({ visible: false }) } };
  const R = (a, b) => a + Math.random() * (b - a), add = (m, o) => { scene.add(m); E.items.push(Object.assign({ m }, o)); return m; };
  for (let k = 0; k < 16; k++) { const a = R(0, 6.28), d = R(0, 1.3), m = new THREE.Mesh(a18GeyBox, E.mats.rock), s2 = R(0.14, 0.42); m.position.set(x + Math.cos(a) * d, fy + 0.2, z + Math.sin(a) * d); m.scale.set(s2, s2 * R(0.6, 1.2), s2 * R(0.7, 1.4)); add(m, { t: "rock", f: fy + 0.05, v: [Math.cos(a) * R(1, 4), R(6, 12), Math.sin(a) * R(1, 4)], r: [R(-9, 9), R(-9, 9), R(-9, 9)] }); }
  for (let k = 0; k < 8; k++) { const a = R(0, 6.28), d = R(0, 1.1), m = new THREE.Sprite(E.mats.smoke); m.position.set(x + Math.cos(a) * d, fy + 0.5, z + Math.sin(a) * d); add(m, { t: "smoke", s0: R(1.6, 2.8), v: R(2.2, 4), d: R(0, 0.3) }); }
  a18Fx(E); return E;
}
function a18AfterBoom(x, y, z) { try { a18AfterCracks(x, y + 0.2, z); } catch (e) {} a18ArmagBoom(x, y - 1, z, 0.8); for (const r of [1.5, 3]) { const m = a18Ring({ x, z }, r, 0xffb040, 0.55); m.position.y = y - 0.9; a18Fx({ kind: "burst", m, t: 0.45 }); } }

// Breach Flashpoint (wiki Flashpoint clip): a small orange orb with a thin blue ring that bursts into a white-orange flare with long radiating light rays.
let a18FlareTex = null;
function a18Flare(p, size) {
  try { if (typeof J !== "undefined" && J && J.pick === "KAY/O" && typeof b14KayoFlash === "function") { b14KayoFlash(p, size); return; } } catch (e) { dfxErr(e); }
  if (!a18FlareTex) { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,244,200,1)"); gr.addColorStop(0.12, "rgba(255,176,60,0.95)"); gr.addColorStop(0.5, "rgba(255,110,20,0.22)"); gr.addColorStop(1, "rgba(255,120,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + Math.random() * 0.2, l = 70 + Math.random() * 58, w = 0.035 + Math.random() * 0.05; g.fillStyle = "rgba(255,190,80," + (0.45 + Math.random() * 0.4) + ")"; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a - w) * l, 128 + Math.sin(a - w) * l); g.lineTo(128 + Math.cos(a) * (l + 12), 128 + Math.sin(a) * (l + 12)); g.lineTo(128 + Math.cos(a + w) * l, 128 + Math.sin(a + w) * l); g.closePath(); g.fill(); }
    a18FlareTex = new THREE.CanvasTexture(c); }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: a18FlareTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1 })); sp.position.set(p.x, p.y, p.z); sp.scale.setScalar(size || 6); scene.add(sp);
  const ring = a18Ring({ x: p.x, z: p.z }, 0.6, 0x60b0ff, 0.9); ring.rotation.set(0, 0, 0); ring.position.set(p.x, p.y, p.z); a18Fx({ kind: "burst", m: ring, t: 0.35 });
  /* 2G flash-pop starburst (all agents-18 / Breach / enPop flash pops go through a18Flare): 16 pooled sparks fly out in a sphere 6-11 m/s (drag 3), 0.35-0.55 s, 0.22 -> 0.05 m,
     white-yellow (1, .95, .7) additive; 4 soft glow puffs 1.2 -> 2.6 m, 0.4 s. By eye from the Curveball / FLASH/drive showcase frames: white core with short radial streaks. */
  try { const q = (size || 6) / 6; for (let i = 0; i < 16; i++) { const th = Math.random() * 6.283, cp = Math.random() * 2 - 1, sn = Math.sqrt(1 - cp * cp), sp2 = (6 + Math.random() * 5) * q; P2G.emit(true, p.x, p.y, p.z, Math.cos(th) * sn * sp2, cp * sp2, Math.sin(th) * sn * sp2, 0.35 + Math.random() * 0.2, 0.22, 0.05, 1, 0.95, 0.7, 0.95, 0, 3); }
    for (let i = 0; i < 4; i++) P2G.emit(true, p.x + (Math.random() - 0.5) * 0.4, p.y + (Math.random() - 0.5) * 0.4, p.z + (Math.random() - 0.5) * 0.4, 0, 0, 0, 0.4, 1.2 * q, 2.6 * q, 1, 0.92, 0.65, 0.5, 0, 0); } catch (e) {}
  a18Fx({ kind: "flare", sp, age: 0, life: 0.45, size: size || 6 });
}
function a18ArmagBoom(x, gy, z, size) {
  try { if (typeof J !== "undefined" && J && J.pick === "Tejo" && typeof b14TejoArmagBoom === "function") { const hb = b14TejoArmagBoom(x, gy, z, size); if (hb) return hb; } } catch (e) { try { dfxErr(e); } catch (e2) {} }
  size = size || 1;
  if (!a18BoomGeo) { a18BoomGeo = new THREE.SphereGeometry(1, 14, 10); a18BoomRing = new THREE.RingGeometry(0.85, 1, 28); a18BoomRing.rotateX(-Math.PI / 2); }
  const core = new THREE.Mesh(a18BoomGeo, new THREE.MeshBasicMaterial({ color: 0xffb030, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  core.position.set(x, gy + 1.0, z); scene.add(core);
  const ring = new THREE.Mesh(a18BoomRing, new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.position.set(x, gy + 0.1, z); scene.add(ring);
  const smoke = new THREE.Mesh(a18BoomGeo, new THREE.MeshBasicMaterial({ color: 0x241a12, transparent: true, opacity: 0.5, depthWrite: false })); // wiki Armageddon: each strike is an orange fireball that leaves dark smoke, not a clean ball
  smoke.position.set(x, gy + 1.6, z); scene.add(smoke);
  a18Fx({ kind: "armagboom", core, ring, smoke, size, age: 0, life: 0.8, t: 99 });
}
// KAY/O (showcase video, Kayo Abilities Explained): ZERO/point and NULL/cmd read violet; an expanding ring marks the ZERO/point pulse (15 m) and each NULL/cmd pulse (42.5 m)
function a18KRing(p, r, col, life) { const m = a18Ring(p, 0.01, col, 0.7); m.material = m.material.clone(); return a18Fx({ kind: "kring", m, r, age: 0, life }); }
// ---- KAY/O VFX (real abilities: wiki.playvalorant.com/en-us/FRAG-ment, ZERO-point, NULL-cmd + in-game captures) ----
// FRAG/ment: a stick grenade that lands, blinks cyan and pulses 4 times 1 s apart (60 -> 25 damage, 1 m / 4 m).
// ZERO/point: a knife that sticks to the first surface, 1 s windup, then a 15 m violet suppression sphere for 8 s.
// NULL/cmd: 5 violet EMP pulses 3 s apart out of KAY/O; each is a shockwave ring, a dome blooming over the floor and
// lightning crawling outward, 4 s suppression; the Overloaded state runs 12 s with the +10 % combat stim.
// Shared geometries and materials are built once; a canister / knife / sphere / dome is freed by a18KFree (not pooled).
let a18KG = null;
function a18KGeos() {
  if (a18KG) return a18KG;
  const lam = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0x000000 });
  a18KG = {
    can: { body: new THREE.CylinderGeometry(0.075, 0.085, 0.23, 10), cap: new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10), stick: new THREE.CylinderGeometry(0.021, 0.021, 0.46, 8), band: new THREE.TorusGeometry(0.083, 0.013, 6, 14), led: new THREE.SphereGeometry(0.042, 10, 8) },
    knife: { blade: new THREE.BoxGeometry(0.014, 0.26, 0.075), tip: new THREE.ConeGeometry(0.052, 0.12, 4), guard: new THREE.BoxGeometry(0.022, 0.022, 0.13), grip: new THREE.CylinderGeometry(0.017, 0.021, 0.12, 8) },
    sph: new THREE.SphereGeometry(1, 44, 26), dome: new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), glow: new THREE.SphereGeometry(0.07, 10, 8),
    m: { body: lam(0x2b323a, 0x0a2f3a), steel: lam(0x1a1f27, 0x2a1450),
      band: new THREE.MeshBasicMaterial({ color: 0x8ee8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
      led: new THREE.MeshBasicMaterial({ color: 0xc8f6ff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }),
      edge: new THREE.MeshBasicMaterial({ color: 0x9a5cff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }),
      bolt: new THREE.LineBasicMaterial({ color: 0xc9a4ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }) } };
  a18KG.shell = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uT: { value: 0 }, uOp: { value: 1 } },
    vertexShader: "varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
    fragmentShader: "varying vec3 vP;varying vec3 vN;varying vec3 vV;uniform float uT;uniform float uOp;void main(){vec3 n=normalize(vP);float lat=asin(clamp(n.y,-1.0,1.0));float lon=atan(n.z,n.x);vec2 q=vec2(lon,lat)*3.2;vec2 f=abs(fract(q)-0.5);float grid=smoothstep(0.40,0.5,max(f.x,f.y));float rim=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.4);float sweep=smoothstep(0.09,0.0,abs(fract(lat*0.9-uT*0.55)-0.5)-0.06);float a=(0.05+grid*0.5+rim*0.7+sweep*0.3)*uOp;gl_FragColor=vec4(mix(vec3(0.42,0.16,0.95),vec3(0.88,0.74,1.0),rim),a);}" });
  return a18KG;
}
function a18KFy(x, z) { try { const g = groundAt(x, z, 0.3, typeof player !== "undefined" ? (player.y || 0) + 1 : 3); if (Number.isFinite(g)) return g; } catch (e) {} return typeof player !== "undefined" ? (player.y || 0) : 0; }
function a18KFree(o) { if (!o) return; try { scene.remove(o); } catch (e) {} }
function a18KCanister() {
  const K = a18KGeos(), g = new THREE.Group();
  const body = new THREE.Mesh(K.can.body, K.m.body); body.position.y = 0.19; g.add(body);
  const cap = new THREE.Mesh(K.can.cap, K.m.body); cap.position.y = 0.33; g.add(cap);
  const stick = new THREE.Mesh(K.can.stick, K.m.body); stick.position.y = -0.06; g.add(stick);
  for (const y of [0.1, 0.25]) { const b = new THREE.Mesh(K.can.band, K.m.band); b.rotation.x = Math.PI / 2; b.position.y = y; g.add(b); }
  const led = new THREE.Mesh(K.can.led, K.m.led.clone()); led.position.y = 0.375; g.add(led); g.userData.led = led;
  return g;
}
function a18KKnife(yaw) {
  const K = a18KGeos(), g = new THREE.Group();
  const blade = new THREE.Mesh(K.knife.blade, K.m.steel); blade.position.y = 0.2; g.add(blade);
  const tip = new THREE.Mesh(K.knife.tip, K.m.steel); tip.position.y = 0.4; g.add(tip);
  const edge = new THREE.Mesh(K.knife.blade, K.m.edge); edge.scale.set(1.7, 1, 1.02); edge.position.y = 0.2; g.add(edge);
  const guard = new THREE.Mesh(K.knife.guard, K.m.steel); guard.position.y = 0.07; g.add(guard);
  const grip = new THREE.Mesh(K.knife.grip, K.m.steel); g.add(grip);
  const glow = new THREE.Mesh(K.glow, K.m.edge.clone()); glow.position.y = 0.06; glow.scale.setScalar(1.5); g.add(glow);
  g.rotation.y = Number.isFinite(yaw) ? yaw : 0; g.rotation.x = -1.15; g.userData.glow = glow;
  return g;
}
function a18KSphere(p, r) { const K = a18KGeos(), m = new THREE.Mesh(K.sph, K.shell()); m.position.set(p.x, (p.y || 0) + 0.2, p.z); m.scale.setScalar(Math.max(0.4, r * 0.22)); scene.add(m); return m; }
function a18KBolts(cx, cz, r) {
  const pos = [], R = Math.random, N = 26;
  for (let i = 0; i < N; i++) { const a = R() * Math.PI * 2, L = r * (0.22 + R() * 0.7);
    let px = cx + Math.cos(a) * r * 0.05, pz = cz + Math.sin(a) * r * 0.05, py = a18KFy(px, pz) + 0.08;
    for (let k = 1; k <= 6; k++) { const f = k / 6, ja = a + (R() - 0.5) * 0.14, rr = r * 0.05 + L * f * 0.95;
      const nx = cx + Math.cos(ja) * rr, nz = cz + Math.sin(ja) * rr, ny = a18KFy(nx, nz) + 0.06 + (R() - 0.5) * 0.45 * (1 - f);
      pos.push(px, py, pz, nx, ny, nz); px = nx; py = ny; pz = nz; } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(g, a18KGeos().m.bolt.clone()); m.frustumCulled = false; scene.add(m); return m;
}
function a18KEmp(P, r) {
  const gy = a18KFy(P.x, P.z), N = A18C.nullcmd;
  a18KRing(P, r, 0xb070ff, 0.85); a18KRing(P, r * 0.4, 0xe0ccff, 0.4);
  const dome = new THREE.Mesh(a18KGeos().dome, a18KGeos().shell());
  dome.position.set(P.x, gy + 0.04, P.z); dome.scale.set(r * 0.2, 6, r * 0.2); scene.add(dome);
  a18Fx({ kind: "kemp", age: 0, life: 1.15, dome, bolts: a18KBolts(P.x, P.z, r), r });
  a18Imp("KAYO_NullCmd_pulse", P, 500);
  for (const b of a18BotsIn(new THREE.Vector3(P.x, 0, P.z), r)) b.supp = Math.max(b.supp || 0, N.supp);
}
function a18KOverload() { const g = new THREE.Group(), m = new THREE.Mesh(a18KGeos().sph, a18KGeos().m.edge.clone()); m.scale.setScalar(0.62); m.position.y = 1.05; g.add(m); scene.add(g); return g; }
function a18ZeroPoint(p, d) {
  const Z = A18C.zero, yaw = d && Number.isFinite(d.x) ? Math.atan2(-d.x, -d.z) : 0, gy = a18KFy(p.x, p.z);
  const knife = a18KKnife(yaw); scene.add(knife);
  let from = null; try { const f = jAim(); from = pEye().clone().addScaledVector(f, 0.8); from.y -= 0.2; } catch (e) {}
  const to = new THREE.Vector3(p.x, gy + 0.02, p.z);
  knife.position.copy(from || to);
  a18Fx({ m: knife, t: 0.32, T: 0.32, from, to, pop: () => {}, popped: 1 });
  a18Fx({ kind: "kzero", age: 0, fired: 0, p: to, knife, r: Z.r, wind: Z.wind, supp: Z.supp });
}
function a18NullCmd(P) {
  const N = A18C.nullcmd, A = J.a18;
  A.stim = N.life; A.ncmd = N.life;
  try { if (A.ovl) a18KFree(A.ovl); A.ovl = a18KOverload(); } catch (e) {}
  say("NULL/cmd \\u00b7 overloaded", 900);
  a18Fx({ kind: "kncmd", age: 0, t: N.life, next: 0, left: 5 }); /* 5 ticks in the 12 s (wiki) */
}
// Guided Salvo (wiki Guided_Salvo): missile flight (speed unsourced, 30 m/s placeholder) + 1.25 s windup, then 3 pulses 0.8 s apart; inner 2.5 m 65, outer 4.5 m 65->50;
// affects allies (1/3) and self. A flat inner + outer marker shows the target through the windup.
function a18SalvoMissiles(p, delay, gap, n) { try { const gy = groundAt(p.x, p.z, 0.3, player.y), y0 = Number.isFinite(gy) ? gy : (player.y || 0);
  for (let i = 0; i < n; i++) { const m = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.8, 8), new THREE.MeshBasicMaterial({ color: 0xff7a2a })), tr = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.4, 10, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    tr.position.y = 5.9; body.raycast = tr.raycast = () => {}; m.add(body, tr); m.visible = false; scene.add(m);
    const from = new THREE.Vector3(p.x - 7 + Math.random() * 2, y0 + 34, p.z - 4), to = new THREE.Vector3(p.x + (Math.random() - 0.5) * 1.2, y0 + 0.2, p.z + (Math.random() - 0.5) * 1.2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize()); A18SM.push({ m, t: -(delay + i * gap - 0.45), dur: 0.45, from, to }); } } catch (e) {} }
function a18Salvo(p) {
  try { if (typeof J !== "undefined" && J && J.pick === "Tejo" && typeof b14TejoSalvoVisual === "function") b14TejoSalvoVisual(p); } catch (e) { try { dfxErr(e); } catch (e2) {} }
  const S = A18C.salvo, d = Math.hypot(p.x - player.x, p.z - player.z), delay = d / S.fly + S.wind;
  const o = a18Fx({ kind: "pulses", p, t: delay, gap: S.gap, left: S.pulses, r: S.r, inner: S.inner, dmg: S.dmg, dmgOut: S.dmgOut, name: "Guided Salvo" });
  for (const [r, op] of [[S.r, 0.35], [S.inner, 0.55]]) { const m = a18Ring(p, r, 0xff6a3a, op); try { const gy = groundAt(p.x, p.z, 0.3, typeof player !== "undefined" ? player.y : 3); if (Number.isFinite(gy)) m.position.y = gy + 0.05; } catch (err) {} a18Fx({ kind: "burst", m, t: delay }); }
  return o;
}
// KAY/O FRAG/ment (wiki): 0.5 s windup after landing, 4 pulses 1 s apart, inner 1 m 60 falling to 25 at 4 m; allies (1/3) and self too.
function a18Frag(p) {
  if (typeof J !== "undefined" && J.abAlt) { try { p = pEye().clone().lerp(p, 0.55); } catch (e) {} } // ALT FIRE: underhand
  const F = A18C.frag, gy = a18KFy(p.x, p.z), can = a18KCanister();
  scene.add(can); let from = null; try { const f = jAim(); from = pEye().clone().addScaledVector(f, 0.8); from.y -= 0.2; } catch (e) {}
  can.position.copy(from || new THREE.Vector3(p.x, gy + 0.2, p.z));
  a18Fx({ m: can, t: 0.45, T: 0.45, from, to: new THREE.Vector3(p.x, gy + 0.14, p.z), phys: true, bounces: 1, pop: () => {}, popped: 1 }); /* real projectile: ballistic arc, bounce/stick */
  const o = a18Fx({ kind: "pulses", p, t: F.wind, gap: F.gap, left: F.pulses, r: F.r, inner: F.inner, dmg: F.dmg, dmgOut: F.dmgOut, name: "FRAG/ment", can, led: can.userData.led });
  for (const [r, op] of [[F.r, 0.3], [F.inner, 0.5]]) { const m = a18Ring(p, r, 0xffa03a, op); try { const gy = groundAt(p.x, p.z, 0.3, typeof player !== "undefined" ? player.y : 3); if (Number.isFinite(gy)) m.position.y = gy + 0.05; } catch (err) {} a18Fx({ kind: "burst", m, t: F.wind }); }
  return o;
}
const a18Net = new Map(); // server effect id -> {m, kind}
function a18NetMesh(kind, e) {
  const v = A18VIS[kind] || ["orb", 0xc0c8d0]; const [shape, col, op] = v; let m;
  if (kind === "cage") { m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.36, 10), new THREE.MeshLambertMaterial({ color: 0x5a6a6c, emissive: 0x3fd0c0, emissiveIntensity: .35 })); m.position.set(e.p[0], (e.p[1] || 0) + 1.4, e.p[2]); }
    /* Viper's Pit (finding 4): the offline pit is the green two-tone gas dome grown to r, so the row draws the same smoke material at full radius. */
  else if (kind === "pit") { m = jM(smokeGeo, xSmokeM("a18pit" + (a18NetMesh.np = (a18NetMesh.np || 0) + 1), 0x2a5a1a, 0x6ab23a)); m.material.opacity = 0.55; m.position.set(e.p[0], (e.p[1] || 0) + 1.7, e.p[2]); m.scale.setScalar(Math.max(0.4, (e.r || 9) / 4)); }
  else if (shape === "wall") { m = new THREE.Mesh(new THREE.BoxGeometry((e.r || 8) * 2, 3, .6), new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: op })); m.position.set(e.p[0], 1.5, e.p[2]); if (Number.isFinite(e.yaw)) m.rotation.y = -e.yaw; }
  else if (shape === "wave") { m = new THREE.Mesh(new THREE.BoxGeometry(e.r && e.r > 2 ? e.r * 2 : 8, 2.2, 1.2), new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: op })); m.position.set(e.p[0], 1.1, e.p[2]); }
  else if (shape === "ring") { m = jM(ringGeo, fireMat(col, op)); m.rotation.x = -Math.PI / 2; m.position.set(e.p[0], .06, e.p[2]); m.scale.setScalar(e.r || 4); }
  else if (shape === "dev") { m = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .5), new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: .4 })); m.position.set(e.p[0], (e.p[1] || 0) + .3, e.p[2]); }
  else if (shape === "star") { m = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.5 })); m.position.set(e.p[0], (e.p[1] || 0) + 1.4, e.p[2]); }
  else if (shape === "orb") { m = new THREE.Mesh(orbGeo, new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: .5 })); m.position.set(e.p[0], (e.p[1] || 0) + 1, e.p[2]); }
  else { m = jM(smokeGeo, xSmokeM("a18net" + (a18NetMesh.n = (a18NetMesh.n || 0) + 1), col, col)); m.material.opacity = op; m.position.set(e.p[0], (e.p[1] || 0) + 1.5, e.p[2]); m.scale.setScalar((e.r || 4) / 4); }
  try { const q = { x: e.p[0], y: e.p[1] || 0, z: e.p[2] }, yw = Number.isFinite(e.yaw) ? e.yaw : 0, dd = Array.isArray(e.d) ? { x: e.d[0], y: 0, z: e.d[2] } : { x: -Math.sin(yw), y: 0, z: -Math.cos(yw) }; let h = null;
    if (kind === "conting") h = isoxContingency(q, dd, { width: (e.r || 4) * 2, speed: A18C.conting.speed, life: Math.max(1, e.tl || 5) });
    else if (kind === "fastlane") h = neoxFastLane(q, yw, Math.max(1, e.tl || 6));
    else if (kind === "undercut") { const U = A18C.undercut || {}, dx = Array.isArray(e.d) ? e.d[0] : dd.x, dz = Array.isArray(e.d) ? e.d[2] : dd.z, fly = Math.max(0.08, Math.min((U.range || 34.9) / (U.speed || 22.5), e.tl || 0.2)); h = isoxUndercut(q, { x: q.x + dx * (U.range || 34.9), y: q.y, z: q.z + dz * (U.range || 34.9) }, { flyT: fly, radius: e.r || 3 }); }
    else if (kind === "satur") h = wayxSaturate(q, q, { flyT: 0.05, radius: e.r || 4.5 });
    else if (kind === "gwell") h = asxGravityWell(q, e.r || 3.5, { delay: 0.05, life: Math.max(1, e.tl || 2) });
    else if (kind === "nova") h = asxNovaPulse(q, e.r || 4.5, { delay: Math.max(0.05, e.tl || 1) });
    else if (kind === "stim") h = brxStimBeacon(q, e.r || 4, Math.max(1, e.tl || 12));
    else if (kind === "orbital") h = brxOrbitalStrike(q, e.r || 5, { delay: 0.05, life: Math.max(1, e.tl || 4) });
    else if (kind === "nightfall" && Number.isFinite(e.yaw)) { jxBind(m, fdxNightfall({ x: q.x, y: q.y, z: q.z }, Math.atan2(dd.x, dd.z), 14, 9, 2.5), 1); }
    else if (kind === "bassq" && Number.isFinite(e.yaw)) { jxBind(m, mkxBassquake({ x: q.x, y: q.y + 1.2, z: q.z }, { x: dd.x, y: 0, z: dd.z }, A18C.bassq.dist), 1); }
    else if (kind === "sensor" || kind === "sensor2") { jxBind(m, dlxSonicSensor({ x: q.x, y: q.y, z: q.z }, Math.max(1, e.tl || 30)), 1); }
    else if (kind === "fire" && e.ag === "Brimstone" && typeof brxIncendiary === "function") h = brxIncendiary(q, e.r || 4.5, Math.max(1, e.tl || 7));
    else if (kind === "snake" && typeof a18AcidPool === "function") h = a18AcidPool(q.x, q.y, q.z, e.r || 4.2, Math.max(1, e.tl || 6), true);
        /* ---- finding 4: the 10 kinds that used the plain placeholder shapes now draw the pooled offline effect (close version for moving/row-bound ones) ---- */
    else if (kind === "divide") { h = asxCosmicDivide({ x: q.x, y: q.y, z: q.z }, yw, e.r || 30, Math.max(1, e.tl || 21)); }
    else if (kind === "tide") { h = hbxHighTide({ x: q.x, y: q.y, z: q.z }, Math.atan2(-dd.x, -dd.z), { life: Math.max(2, (e.tl || 7.5) + 1), width: 10 }); }
    else if (kind === "reckon") { h = hbxReckoning({ x: q.x, y: q.y, z: q.z }, Math.atan2(-dd.x, -dd.z), (A18C.reckon && A18C.reckon.dist) || 34, { width: 21, speed: 8 }); }
    else if (kind === "susp") { h = hushxSuspension(q, dd, { speed: 0, travelT: Math.max(0.2, e.tl || 2) }); }
    else if (kind === "choke") { h = vtxChokehold({ x: q.x, y: q.y, z: q.z }, Math.max(1, e.tl || 30)); }
    else if (kind === "dizzy") { h = gkxDizzy(q.x, (q.y || 0) + 1.2, q.z, yw); }
    else if (kind === "sdrone") { if (typeof kadSdrone === "function") h = kadSdrone({ x: q.x, y: q.y, z: q.z }); }
    else if (kind === "star") { const fxS = asxStar({ x: q.x, y: (e.p[1] || 0) + 1.4, z: q.z }); if (fxS) h = { end: function () { try { asxEnd({ fx: fxS }); } catch (er) {} } }; }
    else if (kind === "gatefake") { h = yoxGatecrashFake({ x: q.x, y: q.y, z: q.z }, Math.max(1, e.tl || 30)); }
    else if (kind === "tscreen") { /* finding 5: Vipers Toxic Screen (row p = wall centre, r = half length = 15): rebuild the caster grain-anchor 15 m back along the wall yaw and draw the offline emitter wall */
      const L = a18ToxWall({ x: q.x + Math.sin(yw) * (e.r || 15), y: q.y, z: q.z + Math.cos(yw) * (e.r || 15) }, yw, 2 * (e.r || 15));
      h = { end: function () { try { a18ToxEnd(L); } catch (er) {} } }; }    else if (kind === "pull") { const ou = typeof units !== "undefined" && e.o != null ? units.get(e.o) : null, og = ou && ou.g && ou.g.position; if (og) jxBind(m, hushxDisplacement({ x: og.x, y: og.y + 1.4, z: og.z }, { x: q.x, y: q.y, z: q.z }, { delay: Math.max(0.1, e.tl || 1) }), 1); }
    else if (kind === "seize") { jxBind(m, fdxSeizePool({ x: q.x, y: q.y, z: q.z }, e.r || 4, Math.max(1, e.tl || 5)), 1); }
    else if (kind === "mpulse") { jxBind(m, mkxMPulse({ x: q.x, y: q.y, z: q.z }, e.r || 5, Math.max(1, e.tl || 4)), 1); }
    else if (kind === "ceptor") { jxBind(m, vtxInterceptor({ x: q.x, y: q.y, z: q.z }, e.r || 4, Math.max(1, e.tl || 12)), 1); }
    else if (kind === "xcut") { jxBind(m, vtxCrosscut({ x: q.x, y: q.y, z: q.z }), 1); }
    else if (kind === "vine") { jxBind(m, vyxRazorvine({ x: q.x, y: q.y, z: q.z }, e.r || 4, Math.max(1, e.tl || 6)), 1); }
    else if (kind === "rose") { jxBind(m, vyxArcRose({ x: q.x, y: q.y, z: q.z }, Math.max(1, e.tl || 6)), 1); }
    else if (kind === "garden") { jxBind(m, vyxSteelGarden({ x: q.x, y: q.y, z: q.z }, e.r || 6, Math.max(1, e.tl || 4)), 1); }
    else if (kind === "shear") { jxBind(m, vyxShear({ x: q.x, y: q.y, z: q.z }, yw, 5, Math.max(1, e.tl || 5)), 1); }
    else if (kind === "mesh") { jxBind(m, dlxBarrierMesh({ x: q.x, y: q.y, z: q.z }, yw, (e.r || 3.75) * 2, Math.max(1, e.tl || 30)), 1); }
    else if (kind === "mosh") { jxBind(m, gkxMoshPool({ x: q.x, y: q.y, z: q.z }, e.r || 3.5, Math.max(1, e.tl || 3.6)), 1); }
    else if (kind === "gnet") { jxBind(m, dlxGravNet({ x: q.x, y: q.y, z: q.z }, e.r || 6, Math.max(1.2, e.tl || 8)), 1); }
    else if (kind === "cove") { jxBind(m, hbxCove({ x: q.x, y: q.y + 1.7, z: q.z }, e.r || 4.5, Math.max(1, e.tl || 10)), 0); }
    if (h) { jxBind(m, h, 1); if (kind === "tide" || kind === "susp" || kind === "sdrone" || kind === "dizzy") m.userData.jxm = h; } } catch (er) {}
  if (kind === "pit") { try { a18Petals(m); a18VipFix(m); } catch (er) {} }
  scene.add(m); return m;
}
function a18NetFree(r, cleared) { if (r.kind === "agentseekerLocal") return; if (r.kind === "neonr") return; /* Relay Bolt: the fx runs its own course (burst + scorch) */ if (r.kind === "agentseeker") { try { (r.ag === "Fade" ? fdxEnd : gkxEnd)(r.h); } catch (e) {} return; } if (r.kind === "skseekLocal") return; if (r.kind === "harmon0") return; if (r.kind === "harmon") { try { mkxEnd(r.h); } catch (e) {} return; } if (r.kind === "skpop") return; /* burst only on the server dn:1 signal, never on a drop */ if (r.kind === "skhawk") { try { if (r.jx) skxEnd(r.jx); } catch (e) {} return; } if (r.kind === "haunt0") return; if (r.kind === "anni0") return; if (r.kind === "anni") { try { dlxEnd(r.h); } catch (e) {} return; } if (r.kind === "fdhaunt") { try { if (r.h) fdxEnd(r.h); } catch (e) {} return; } /* the pop is driven only by the server dn flag, never by the drop */ if (r.kind === "skseek") { try { skxEnd(r.h); } catch (e) {} return; } if (r.kind === "yoxd" || r.kind === "yoxf") { try { yoxEnd(r.h); (r.kind === "yoxd" ? yoxFakeoutPop : yoxBlindsidePop)(r.p); } catch (e) {} return; } if (r.kind === "blazeNet") { if (r.w) r.w.t = 0; return; } if (r.kind === "acid") { a18AcidFree(r.ac); return; } if (r.kind === "phxhh") { try { if (r.h) phxEnd(r.h); } catch (e) {} return; } if (r.kind === "phxrib") { try { if (r.h) phxEnd(r.h); } catch (e) {} return; } if (r.kind === "salvo") { for (const m of r.ms) jRel(m); if (r.can) a18KFree(r.can); return; } if (r.kind === "kzeroNet" || r.kind === "kncmdNet") { const e = r.fx; if (e) { e.dead = 1; a18KFree(e.sph); a18KFree(e.knife); const i = (J.a18fx || []).indexOf(e); if (i >= 0) J.a18fx.splice(i, 1); } return; } if (r.kind === "armag") { a18ArmagFree(r.ag); return; } if (!r.m) return; if (r.kind === "duel") a18ArenaFree(r.m); else jRel(r.m); }
function a18NetSync(rows) {
  const seen = new Set();
  for (const e of rows) { if (!e || e.kind !== "blast" || e.ag !== "Neon" || !Number.isFinite(e.id) || !Array.isArray(e.p) || e.p.length !== 3 || !e.p.every(Number.isFinite)) continue; seen.add(e.id); if (a18Net.has(e.id)) continue;
    /* Neon Relay Bolt (server agents18.js, one row per floor zone): the bolt flies fr -> h from ls to la s from now (the caster's eye -> the bounce, then the bounce -> the final impact), the dashed zone holds through the windup and bursts at fa; a row first seen after its blast (dn) only marks the id. The visuals outlive the row (scorch decal); the concuss itself is the server's status.concuss. */
    let h = null; if (!e.dn) { const H = Array.isArray(e.h) && e.h.every(Number.isFinite) ? e.h : e.p, F = Array.isArray(e.fr) && e.fr.every(Number.isFinite) ? e.fr : H, ls = Number.isFinite(e.ls) ? e.ls : 0, la = Number.isFinite(e.la) ? e.la : 0, fa = Number.isFinite(e.fa) ? e.fa : la + 1, t = Math.max(0, la), tr = la > 0 ? [[F[0], F[1], F[2], Math.max(0, ls)], [H[0], H[1], H[2], la]] : null;
      try { h = neoxRelayBolt({ x: F[0], y: F[1], z: F[2] }, { x: e.p[0], y: e.p[1], z: e.p[2] }, { tr, hits: [{ p: H, g: e.p, t }], wind: Math.max(0, fa - t), radius: Number.isFinite(e.r) ? e.r : A18C.relay.r }); } catch (er) {} }
    a18Net.set(e.id, { kind: "neonr", h }); }
  for (const e of rows) { if (!e || e.kind !== "blast" || (e.ag !== "Clove" && e.ag !== "Harbor") || !Number.isFinite(e.id) || !Array.isArray(e.p) || e.p.length !== 3 || !e.p.every(Number.isFinite)) continue; seen.add(e.id); let r = a18Net.get(e.id);
    /* Clove Meddle / Harbor Storm Surge: the server blast row carries ag + the explicit impact flag dn:1 (it lingers 0.25 s). The module splash plays once on dn, never on a drop (cancel/reset/death stay silent). The owner uses the authoritative row too; the legacy ring is not built for these rows. */
    if (!r) { r = { kind: "cvmed", done: false }; a18Net.set(e.id, r); } /* authoritative online casts do not run the offline kit branch: owner also needs the row splash */
    if (e.dn && !r.done) { r.done = true; try { (e.ag === "Harbor" ? hbxSurge : cvxMeddleBurst)({ x: e.p[0], y: e.p[1], z: e.p[2] }, e.r || 4.5); } catch (er) {} } }
  for (const e of rows) { if (!e || e.kind !== "seeker" || (e.ag !== "Fade" && e.ag !== "Gekko") || !Number.isFinite(e.id) || !Array.isArray(e.p) || e.p.length !== 3 || !e.p.every(Number.isFinite) || !Number.isFinite(e.tl)) continue; seen.add(e.id); let r = a18Net.get(e.id);
    /* Explicit server agent identity, authoritative moving position; no impact on disappearance (expiry/death/reset are indistinguishable). A18 online casts are intent-only, so owner also draws the row. */
    if (!r && e.ag === "Fade" && typeof MP !== "undefined" && MP && e.o === MP.me && (J.a18fx || []).some((f) => f.kind === "seeker" && f.jx)) { a18Net.set(e.id, { kind: "agentseekerLocal" }); continue; }
    if (r && r.kind === "agentseekerLocal") { if (e.ag === "Fade" && (J.a18fx || []).some((f) => f.kind === "seeker" && f.jx)) continue; a18Net.delete(e.id); r = null; }
    if (!r) { let h = null; try { h = (e.ag === "Fade" ? b12Prowler : gkxWingman)(e.p[0], e.p[1] - 1, e.p[2], Number.isFinite(e.yaw) ? e.yaw : 0); } catch (er) {} if (!h) continue; r = { kind: "agentseeker", ag: e.ag, h, p: e.p.slice(), yaw: Number.isFinite(e.yaw) ? e.yaw : 0 }; a18Net.set(e.id, r); }
    const dx = e.p[0] - r.p[0], dz = e.p[2] - r.p[2]; if (Math.hypot(dx, dz) > 1e-5) r.yaw = Math.atan2(-dx, -dz); r.p = e.p.slice(); if (r.h && r.h.move) r.h.move(e.p[0], e.p[1] - 1, e.p[2], r.yaw); }
  for (const e of rows) { if (!e || e.kind !== "seeker" || e.ag !== "Skye" || !Number.isFinite(e.id) || !Array.isArray(e.p) || e.p.length !== 3 || !e.p.every(Number.isFinite) || !Number.isFinite(e.tl)) continue; seen.add(e.id); let r = a18Net.get(e.id);
    if (!r && typeof MP !== "undefined" && MP && e.o === MP.me && typeof RS !== "undefined" && RS.sk && RS.sk.some(s=>s && s.jx)) { a18Net.set(e.id, { kind: "skseekLocal" }); continue; } if(r && r.kind === "skseekLocal") { if(typeof RS !== "undefined" && RS.sk && RS.sk.some(s=>s && s.jx)) continue; a18Net.delete(e.id); r=null; } /* legacy local handle disappeared: reconstruct from the still-live authoritative row */
    if (!r) { const ou = typeof units !== "undefined" && e.o != null ? units.get(e.o) : null, og = ou && ou.g && ou.g.position, s0 = og ? [og.x, og.y + 1, og.z] : e.p.slice(); let h = null; try { h = skxSeeker(s0[0], s0[1], s0[2]); } catch (er) {} if (!h) continue; r = { kind: "skseek", h, s0, tl0: Math.max(0.05, e.tl) }; a18Net.set(e.id, r); }
    const k = Math.min(1, Math.max(0, 1 - e.tl / r.tl0)); if (r.h.move) r.h.move(r.s0[0] + (e.p[0] - r.s0[0]) * k, r.s0[1] + (e.p[1] - r.s0[1]) * k, r.s0[2] + (e.p[2] - r.s0[2]) * k); }
  for (const e of rows) { if (!e || e.kind !== "anni" || !Number.isFinite(e.id) || !Array.isArray(e.p) || e.p.length !== 3 || !e.p.every(Number.isFinite) || !Number.isFinite(e.tl)) continue; seen.add(e.id); let r = a18Net.get(e.id); /* Deadlock Annihilation cocoon: server row 'anni' follows the captive (p) and lives until detain end, a snap (death / lost line / out of range) or a kill; the module follows p and ends when the row drops. Own row: skipped only while the local cast's own cocoon is live (J.a18fx kind anni with jx); online the local cast finds no bots, so the caster sees it from the row. */
    if (r && r.kind === "anni0") continue;
    if (!r) { /* A18 online is intent-only, including after stale offline cocoon */ let h = null; try { h = dlxAnniCocoon({ x: e.p[0], y: e.p[1], z: e.p[2] }, Math.max(0.8, e.tl)); } catch (er) {} if (!h) continue; r = { kind: "anni", h }; a18Net.set(e.id, r); }
    if (r.h && r.h.setPos) r.h.setPos({ x: e.p[0], y: e.p[1], z: e.p[2] }); }
  for (const e of rows) { if (!e || e.kind !== "haunt" || !Number.isFinite(e.id) || !Array.isArray(e.p) || e.p.length !== 3 || !e.p.every(Number.isFinite) || !Number.isFinite(e.tl)) continue; seen.add(e.id); let r = a18Net.get(e.id);
    /* Fade Haunt: the server keeps the row until the mark time ends and sets dn:1 once the 0.4 s windup has fired (the pop). Orb flies owner -> p before dn; the burst plays on the first row with dn (explicit signal, once). A row that drops without dn (reset, cancel, death) ends silently. Own rows are authoritative too (A18 online input is intent-only). */
    /* Fade is A18: its online input sends intent without running the offline cast, so the owner needs the same authoritative row visual. */
    if (!r) { if (e.dn) { a18Net.set(e.id, { kind: "fdhaunt", h: null, s0: null, t0: e.tl, p: e.p.slice(), popped: true }); try { fdxHauntBurst({ x: e.p[0], y: e.p[1], z: e.p[2] }); } catch (er) {} continue; } /* first seen after the pop: burst now, no orb */
      const ou = typeof units !== "undefined" && e.o != null ? units.get(e.o) : null, og = ou && ou.g && ou.g.position, s0 = og ? [og.x, og.y + 1.4, og.z] : [e.p[0], e.p[1] + 1.4, e.p[2]]; let h = null; try { h = fdxHauntOrb(s0[0], s0[1], s0[2]); } catch (er) {} if (!h) continue; r = { kind: "fdhaunt", h, s0, t0: e.tl, p: e.p.slice(), popped: false }; a18Net.set(e.id, r); }
    if (e.dn && !r.popped) { r.popped = true; try { if (r.h) fdxEnd(r.h); r.h = null; fdxHauntBurst({ x: e.p[0], y: e.p[1], z: e.p[2] }); } catch (er) {} }
    else if (!r.popped && r.h && r.h.move) { const k = Math.min(1, Math.max(0, (r.t0 - e.tl) / 0.4)); r.h.move(r.s0[0] + (e.p[0] - r.s0[0]) * k, r.s0[1] + (e.p[1] + 1.4 - r.s0[1]) * k, r.s0[2] + (e.p[2] - r.s0[2]) * k); } }
  for (const e of rows) { if (e && e.kind === "duel" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3) { seen.add(e.id); if (!a18Net.has(e.id)) a18Net.set(e.id, { m: a18ArenaShell(e.p[0]), kind: "duel" }); continue; }
    if (e && e.kind === "armag" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3 && Number.isFinite(e.yaw) && Number.isFinite(e.tl)) { seen.add(e.id); let r = a18Net.get(e.id); if (!r) { r = { kind: "armag", ag: a18ArmagGroup(e.p[0], e.p[2], -Math.sin(e.yaw), -Math.cos(e.yaw), true) }; a18Net.set(e.id, r); } const AG = A18C.armag, el = AG.wind + (AG.segs - 1) * AG.gap + AG.ticks * AG.tick + 0.2 - e.tl; let spawned = 0; for (let i = 0; i < AG.segs; i++) for (let j = 0; j < AG.ticks; j++) { const id = i * AG.ticks + j, dt0 = el - (AG.wind + i * AG.gap + j * AG.tick); if (dt0 < 0 || r.ag.fired[id]) continue; r.ag.fired[id] = 1; if (dt0 > 0.6 || spawned > 6) continue; spawned++; const fw = [-Math.sin(e.yaw), -Math.cos(e.yaw)]; for (let b = 0; b < 2; b++) { const f = (i + Math.random()) * AG.seg, sd = (Math.random() - 0.5) * (AG.w - 2), x = e.p[0] + fw[0] * f - fw[1] * sd, z = e.p[2] + fw[1] * f + fw[0] * sd; let gy = 0; try { const g = groundAt(x, z, 0.3, typeof player !== "undefined" ? player.y : 3); if (Number.isFinite(g)) gy = g; } catch (err) {} a18ArmagBoom(x, gy, z); } } continue; }
    if (e && e.kind === "zero" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3) { seen.add(e.id); if (!a18Net.has(e.id)) { const Z = A18C.zero, gy = a18KFy(e.p[0], e.p[2]), knife = a18KKnife(Number.isFinite(e.yaw) ? -e.yaw : 0), p0 = new THREE.Vector3(e.p[0], gy + 0.02, e.p[2]); knife.position.copy(p0); scene.add(knife); const fx0 = a18Fx({ kind: "kzero", age: Math.max(0, (Z.wind + Z.supp + 0.6) - e.tl), fired: 0, p: p0, knife, r: Z.r, wind: Z.wind, supp: Z.supp }); a18Net.set(e.id, { kind: "kzeroNet", fx: fx0 }); } continue; }
    if (e && e.kind === "nullcmd" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3 && Number.isFinite(e.tl)) { seen.add(e.id); const N = A18C.nullcmd; let r = a18Net.get(e.id); if (!r) { const fx0 = a18Fx({ kind: "kncmd", age: 0, t: Math.min(N.life, e.tl), next: 0, left: Math.min(5, Math.max(1, Math.ceil(e.tl / N.pulse))) }); r = { kind: "kncmdNet", fx: fx0 }; a18Net.set(e.id, r); } else if (r.fx) r.fx.t = Math.max(r.fx.t, Math.min(e.tl, N.life)); continue; }
    if (e && (e.kind === "salvo" || e.kind === "frag") && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3 && Number.isFinite(e.tl)) { seen.add(e.id); const S = e.kind === "frag" ? A18C.frag : A18C.salvo; let r = a18Net.get(e.id); if (!r) { const ms = []; for (const [rad, op] of [[S.r, 0.35], [S.inner, 0.55]]) { const m = a18Ring({ x: e.p[0], z: e.p[2] }, rad, e.kind === "frag" ? 0xffa03a : 0xff6a3a, op); try { const gy = groundAt(e.p[0], e.p[2], 0.3, e.p[1] + 1); if (Number.isFinite(gy)) m.position.y = gy + 0.05; } catch (err) {} ms.push(m); } r = { kind: "salvo", ms, n: 0 }; if (e.kind === "frag") { r.can = a18KCanister(); r.can.position.set(e.p[0], a18KFy(e.p[0], e.p[2]) + 0.14, e.p[2]); scene.add(r.can); } a18Net.set(e.id, r); }
      const el = e.w > 0 ? -e.w : S.pulses * S.gap + 1 - e.tl; /* both rows last pulses*gap+1 s after landing */ while (r.n < S.pulses && el >= r.n * S.gap) { r.n++; let gy = e.p[1]; try { const g = groundAt(e.p[0], e.p[2], 0.3, e.p[1] + 1); if (Number.isFinite(g)) gy = g; } catch (err) {} a18ArmagBoom(e.p[0], gy, e.p[2], e.kind === "frag" ? 0.8 : 1.3); if (e.kind === "frag") { a18Imp("KAYO_Frag_pop", { x: e.p[0], y: gy, z: e.p[2] }, 400); a18KRing({ x: e.p[0], z: e.p[2] }, S.r, 0xe6f8ff, 0.55); } } continue; }
    if (e && e.kind === "paths" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3 && Number.isFinite(e.yaw)) { seen.add(e.id); let r = a18Net.get(e.id); if (!r) { const L = e.len || A18C.cpaths.len, W = e.w || A18C.cpaths.w, m = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshBasicMaterial({ color: 0xf0c04a, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.rotation.set(-Math.PI / 2, 0, 0); m.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), e.yaw); m.position.set(e.p[0] - Math.sin(e.yaw) * L / 2, (e.p[1] || 0) + 0.1, e.p[2] - Math.cos(e.yaw) * L / 2); scene.add(m); r = { m, kind: "paths", t0: performance.now() }; a18Net.set(e.id, r); } const age = (performance.now() - r.t0) / 1000; r.m.visible = age < 2; r.m.material.opacity = 0.35 * Math.max(0, 1 - age / 2); continue; }
    if (e && e.kind === "fire" && e.ag === "Phoenix" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3 && e.p.every(Number.isFinite) && Number.isFinite(e.tl)) { seen.add(e.id); /* Phoenix Hot Hands (server row: fu full radius, gr spread time, age since cast, tl left): persistent row-bound module pool rebuilt at the row's current age (late join / reconnect: no placement replay), ended when the row drops (cancel / reset / expiry). The caster's own cast already drew its local pool. */ if (!a18Net.has(e.id)) { const own = typeof MP !== "undefined" && MP && e.o != null && e.o === MP.me; let h = null; if (!own && typeof phxHotHands === "function") { try { const ag0 = Number.isFinite(e.age) && e.age > 0 ? Math.min(e.age, 30) : 0, gy = groundAt(e.p[0], e.p[2], 0.3, e.p[1] + 1); h = phxHotHands({ x: e.p[0], y: Number.isFinite(gy) ? gy : e.p[1], z: e.p[2] }, e.fu || 4.5, ag0 + e.tl, e.gr || 0.75); if (h && h.fx) h.fx.age = ag0; } catch (er) {} } a18Net.set(e.id, { kind: "phxhh", h }); } continue; }
    if (e && e.kind === "rib" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3 && e.p.every(Number.isFinite) && Number.isFinite(e.tl)) { seen.add(e.id); if (e.o != null && typeof MP !== "undefined" && MP && e.o === MP.me && typeof xRibNet === "function") xRibNet(e.tl); /* own Run It Back: the screen-edge glow + 10 s bar and the FP cast (xRibTick) */ /* Phoenix Run It Back marker (server state row: p = the cast point, lives until the return / death / reset): row-bound, rebuilt for a late join, ended with the row. The return / death bursts are the server's 'return' / 'retdeath' cast events (mpCastFx). Own: the local ult draws its own. */ if (!a18Net.has(e.id)) { const own = typeof MP !== "undefined" && MP && e.o != null && e.o === MP.me; let h = null; if (typeof phxRibMarker === "function") { try { h = phxRibMarker({ x: e.p[0], y: e.p[1], z: e.p[2] }, Math.max(0.5, e.tl)); } catch (er) {} } a18Net.set(e.id, { kind: "phxrib", h }); } continue; }
    if (e && e.kind === "snake" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3) { seen.add(e.id); if (!a18Net.has(e.id)) { let gy = e.p[1]; try { const g = groundAt(e.p[0], e.p[2], 0.3, e.p[1] + 1); if (Number.isFinite(g)) gy = g; } catch (err) {} a18Net.set(e.id, { kind: "acid", ac: a18AcidPool(e.p[0], gy, e.p[2], e.r || 4, 99, true) }); } continue; }
    if (e && e.kind === "blaze" && typeof MP !== "undefined" && MP && e.o != null && e.o === MP.me) { seen.add(e.id); if (!a18Net.has(e.id)) a18Net.set(e.id, { kind: "blazeNet", w: null }); continue; } /* own Blaze: the local cast already drew this wall (ci16: two walls on the caster) */
    if (e && e.kind === "blaze" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3 && Array.isArray(e.q) && e.q.length === 3 && Number.isFinite(e.tl)) { seen.add(e.id); if (!a18Net.has(e.id)) { /* Phoenix Blaze (server row, visual only: nd = no local damage / heal): p is 1 m ahead of his feet, q the far end */ const dx = e.q[0] - e.p[0], dz = e.q[2] - e.p[2], l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; let w = null; try { w = blazeWall(e.p[0] - fx, e.p[1], e.p[2] - fz, fx, fz, { own: player, en: false, nd: true, net: 1, len: l + 1 }); if (w) w.t = Math.max(0.1, e.tl); } catch (err) { xE(err); } a18Net.set(e.id, { kind: "blazeNet", w }); } continue; }
    if (e && e.kind === "quake" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3 && Number.isFinite(e.yaw) && Number.isFinite(e.tl)) { seen.add(e.id); let r = a18Net.get(e.id); if (!r) { r = { kind: "quake", n: 0 }; a18Net.set(e.id, r); }
      const Q = { ticks: 8, gap: 0.255, near: 8, len: 32, w: 18 }, seg = Q.len / Q.ticks, el = e.w > 0 ? -e.w : Q.ticks * Q.gap + 0.3 - e.tl, fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw); /* Rolling Thunder: one blast per 4 m slice, 0.255 s apart (wiki), as the offline bcSlice */
      while (r.n < Q.ticks && el >= r.n * Q.gap) { const i = r.n++; if (el - i * Q.gap > 0.6) continue; const lo = Q.near + seg * i, cx = e.p[0] + fx * (lo + seg / 2), cz = e.p[2] + fz * (lo + seg / 2); let gy = e.p[1]; try { const g = groundAt(cx, cz, 0.3, e.p[1] + 1); if (Number.isFinite(g)) gy = g; } catch (err) {}
        try { a18QuakeBlast(cx, gy, cz, e.yaw, Q.w, seg); blip(60, 0.5, "sawtooth", 0.15); } catch (err) {} }
      continue; }
    if (e && e.kind === "harmon" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3 && e.p.every(Number.isFinite) && Number.isFinite(e.tl)) { seen.add(e.id); /* Miks Harmonize: one server row per buffed unit (tg), p follows the unit; ends with the buff, death or reset. The buffed player gets the screen tint + pillar, everyone else a pillar. The caster's own local cast already draws its own pillar+veil. */ let r = a18Net.get(e.id); if (!r) { const me = typeof MP !== "undefined" && MP ? MP.me : null, mine = e.tg != null && e.tg === me, loc = false; /* A18 intent-only online route does not create local Harmonize */ if (loc) { r = { kind: "harmon0" }; } else { let h = null; try { h = mkxHarmonize({ x: e.p[0], y: e.p[1], z: e.p[2] }, null, Math.max(1, e.tl), { local: mine }); } catch (er) {} r = { kind: "harmon", h }; } a18Net.set(e.id, r); } if (r.h && r.h.setTargets) r.h.setTargets({ x: e.p[0], y: e.p[1], z: e.p[2] }, null); continue; }
    if (e && e.kind === "hawk" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3 && e.p.every(Number.isFinite)) { seen.add(e.id); /* Guiding Light hawk: server-simulated straight flight (abilities.js tickHawks); row drops when popped (re-use / end of life / owner death). Own hawk is the local RS.hk, skipped. */ let r = a18Net.get(e.id); if (!r) { const own = typeof MP !== "undefined" && MP && e.o != null && e.o === MP.me; let jx = null; if (!own) { const hd = Array.isArray(e.hd) ? e.hd : [0, 0, -1]; try { jx = skxHawk(e.p[0], e.p[1], e.p[2], Math.atan2(-hd[0], -hd[2])); } catch (er) {} } r = { kind: "skhawk", jx, hd: Array.isArray(e.hd) ? e.hd : [0, 0, -1] }; a18Net.set(e.id, r); } if (r.jx && r.jx.move) r.jx.move(e.p[0], e.p[1], e.p[2], Math.atan2(-r.hd[0], -r.hd[2])); continue; }
    if (e && e.kind === "flash" && e.ag === "Skye" && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3 && e.p.every(Number.isFinite)) { seen.add(e.id); /* Guiding Light flash windup (server fa = seconds to detonation): the burst fires when the row drops at detonation (a round reset or clear does not burst); own caster's local hawk already bursts */ let r = a18Net.get(e.id); if (!r) { r = { kind: "skpop", p: e.p.slice(), own: typeof MP !== "undefined" && MP && e.o != null && e.o === MP.me, burst: 0 }; a18Net.set(e.id, r); } if (e.dn === 1 && !r.burst) { r.burst = 1; if (!r.own) { try { skxHawkFlash({ x: e.p[0], y: e.p[1], z: e.p[2] }); } catch (er) {} } } continue; }
    if (e && ((e.kind === "decoy" && e.ag === "Yoru") || (e.kind === "flash" && e.ag === "Yoru")) && Number.isFinite(e.id) && Array.isArray(e.p) && e.p.length === 3) { seen.add(e.id); const dec = e.kind === "decoy"; let r = a18Net.get(e.id); if (!r) { let h = null; try { if (dec) yoxFakeoutSpawn(e.p); h = dec ? yoxFakeoutFigure() : yoxBlindsideOrb(); } catch (er) {} r = { kind: dec ? "yoxd" : "yoxf", h, p: e.p.slice() }; a18Net.set(e.id, r); }
      r.p = e.p.slice(); try { const o = r.h && r.h.fx && r.h.fx.objs && r.h.fx.objs[0]; if (o) { if (r.kind === "yoxd") { o.position.set(e.p[0], groundAt(e.p[0], e.p[2], 0.3, e.p[1] + 1) || 0, e.p[2]); if (e.d) o.rotation.y = Math.atan2(e.d[0], e.d[2]); } else o.position.set(e.p[0], (e.p[1] || 0) + 1, e.p[2]); } } catch (er) {} continue; }
    if (e && e.kind === "seeker" && (e.ag === "Skye" || e.ag === "Fade" || e.ag === "Gekko") && a18Net.has(e.id)) continue; if (e && e.kind === "haunt" && a18Net.has(e.id)) continue; if (e && e.kind === "blast" && (e.ag === "Clove" || e.ag === "Harbor" || e.ag === "Neon")) continue; if (e && e.kind === "anni" && a18Net.has(e.id)) continue; if (!e || !A18VIS[e.kind] || !Number.isFinite(e.id) || !Array.isArray(e.p) || e.p.length !== 3) continue; seen.add(e.id);
    let r = a18Net.get(e.id); if (!r) { r = { m: a18NetMesh(e.kind, e), kind: e.kind }; a18Net.set(e.id, r); }
    else if (r.m) { const k = A18VIS[e.kind][0]; if (k === "orb" || k === "wave" || k === "dev" || k === "star") r.m.position.set(e.p[0], k === "orb" ? (e.p[1] || 0) + 1 : k === "star" ? (e.p[1] || 0) + 1.4 : r.m.position.y === 1.1 ? 1.1 : (e.p[1] || 0) + .3, e.p[2]); else r.m.position.x = e.p[0], r.m.position.z = e.p[2]; if (Number.isFinite(e.yaw) && k === "wall") r.m.rotation.y = -e.yaw;
      try { const jm = r.m.userData && r.m.userData.jxm; if (jm) { if (e.kind === "tide" && jm.setPos) { let gy = e.p[1] || 0; try { const g = groundAt(e.p[0], e.p[2], 0.3, gy + 1); if (Number.isFinite(g)) gy = g; } catch (er) {} jm.setPos({ x: e.p[0], y: gy, z: e.p[2] }); } else if (e.kind === "susp" && jm.pos) { jm.pos.set(e.p[0], e.p[1] != null ? e.p[1] : jm.pos.y, e.p[2]); } else if (e.kind === "sdrone" && jm.move) jm.move(e.p[0], e.p[1] || 0, e.p[2]); else if (e.kind === "dizzy" && jm.move) jm.move(e.p[0], (e.p[1] || 0) + 1.2, e.p[2]); } } catch (er) {} } }
  for (const [id, r] of a18Net) if (!seen.has(id)) { a18NetFree(r); a18Net.delete(id); }
}
// KAY/O suppression on the bots (wiki Suppress): a suppressed bot cannot cast or equip any ability while the timer runs.
{ if (typeof botAb === "function") { const ba0 = botAb; botAb = function (b) { if (b && b.supp > 0) return; return ba0.apply(this, arguments); }; } }
// NULL/cmd Overloaded: the wiki Combat Stim, +10 % fire rate / reload / equip (xStimK feeds xRT, xEq and vfRateK)
{ if (typeof xStimK === "function") { const k0 = xStimK; xStimK = function () { try { if (player.hp > 0 && J.pick === "KAY/O" && J.a18 && J.a18.ncmd > 0) return 1.1; } catch (e) {} return k0.apply(this, arguments); }; } }
const a18FxSync0 = netSyncEffects; netSyncEffects = function (rows) { a18FxSync0(rows); try { a18NetSync(rows); } catch (e) { xE(e); } };
// ---- Impact sounds of the 18 added agents (work/ability_impact_plan.json -> audio/ability-a18i_<Agent>_<Ability>_<dep|pop|end|tp|on|zap|pulse>) ----
// The visual modules (asx/brx/... above) are the shared offline + online effect layer, so each is wrapped once here: it plays its deploy / pop / expire
// sound at the effect position (SFX.ab -> gaPlay with the 3D panner: inverse-distance attenuation, same as the older agents' ability sounds) and schedules
// the later ones from the module's own timings. Server rows without a module (KAY/O, Tejo, Neon, Viper ...) go through a18ImpRows below.
const A18IMP = { last: new Map(), epoch: 0, primed: false };
function a18Imp(n, p, gap) { // n e.g. "Hush_Flash_pop"; p {x,y,z}; same sound within gap ms and 5 m is dropped (module + net row can both announce one pop)
  try {
    const key = "a18i_" + n; if (typeof GA === "undefined" || !GA.manifest || !GA.manifest.abilities[key] || !running) return;
    if (p && typeof camera !== "undefined" && Math.hypot(p.x - camera.position.x, (p.y || 0) - camera.position.y, p.z - camera.position.z) > 110) return;
    const now = performance.now(), pr = A18IMP.last.get(key), q = p ? { x: p.x, y: p.y || 0, z: p.z } : null;
    if (pr && now - pr.t < (gap || 900) && (!q || !pr.p || Math.hypot(q.x - pr.p.x, q.z - pr.p.z) < 5)) return;
    A18IMP.last.set(key, { t: now, p: q }); SFX.ab(key, q);
  } catch (e) {}
}
function a18ImpLater(sec, n, p, gap) { if (!(sec >= 0) || sec > 120) return; const ep = A18IMP.epoch; setTimeout(() => { if (ep === A18IMP.epoch) a18Imp(n, p, gap); }, sec * 1000); }
(function a18ImpWrap() {
  const V = (v) => v ? { x: v.x, y: v.y || 0, z: v.z } : null;
  const at = (v, dx, dy, dz) => v ? { x: v.x + (dx || 0), y: (v.y || 0) + (dy || 0), z: v.z + (dz || 0) } : null;
  const nz = (v, d) => v == null ? d : v;
  // [function name, (args) => [[delay s, sound name, position], ...]]
  const T = [
    ["asxGravityWell", (a) => [[nz((a[2] || {}).delay, 0.75), "Astra_GravityWell_pop", V(a[0])]]],
    ["asxNebula", (a) => [[0, "Astra_Nebula_dep", V(a[0])], [Math.max(1, a[2] || 12), "Astra_Nebula_end", V(a[0])]]],
    ["asxNovaPulse", (a) => [[nz((a[2] || {}).delay, 1.25), "Astra_NovaPulse_pop", V(a[0])]]],
    ["asxCosmicDivide", (a) => [[0, "Astra_Divide_dep", V(a[0])], [Math.max(1, a[3] || 21), "Astra_Divide_end", V(a[0])]]],
    ["brxStimBeacon", (a) => [[0, "Brimstone_Stim_dep", V(a[0])], [Math.max(1, a[2] || 12.5), "Brimstone_Stim_end", V(a[0])]]],
    ["brxSkySmoke", (a) => [[0, "Brimstone_SkySmoke_dep", V(a[0])], [Math.max(1, a[2] || 19), "Brimstone_SkySmoke_end", V(a[0])]]],
    ["brxIncendiary", (a) => [[0, "Brimstone_Incendiary_pop", V(a[0])], [Math.max(1, a[2] || 7), "Brimstone_Incendiary_end", V(a[0])]]],
    ["brxOrbitalStrike", (a) => [[nz((a[2] || {}).delay, 2), "Brimstone_Orbital_pop", V(a[0])]]],
    ["cvxRuse", (a) => [[0, "Clove_Ruse_dep", V(a[0])], [Math.max(1, a[2] || 12.75), "Clove_Ruse_end", V(a[0])]]],
    ["cvxMeddleBurst", (a) => [[0, "Clove_Meddle_pop", V(a[0])]]],
    ["dlxGravNet", (a) => [[0, "Deadlock_GravNet_pop", V(a[0])]]],
    ["dlxBarrierMesh", (a) => [[0, "Deadlock_Barrier_dep", V(a[0])]]],
    ["dlxSonicSensor", (a) => [[0, "Deadlock_Sensor_dep", V(a[0])]]],
    ["dlxSensorBlast", (a) => [[0, "Deadlock_Sensor_pop", V(a[0])]]],
    ["dlxAnniCocoon", (a) => [[0, "Deadlock_Annihilate_dep", V(a[0])], [Math.max(0.8, a[1] || 7), "Deadlock_Annihilate_end", V(a[0])]]],
    ["fdxProwlerBurst", (a) => [[0, "Fade_Prowler_pop", V(a[0])]]],
    ["fdxHauntBurst", (a) => [[0, "Fade_Haunt_pop", V(a[0])]]],
    ["fdxSeizePool", (a) => [[0, "Fade_Seize_pop", V(a[0])], [Math.max(1, a[2] || 4.5), "Fade_Seize_end", V(a[0])]]],
    ["fdxNightfall", (a) => [[0, "Fade_Nightfall_pop", V(a[0])]]],
    ["gkxMoshPool", (a) => [[0, "Gekko_Mosh_dep", V(a[0])]]],
    ["gkxMoshBoom", (a) => [[0, "Gekko_Mosh_pop", V(a[0])]]],
    ["gkxDizzyBolt", (a) => [[0, "Gekko_Dizzy_pop", V(a[1])]]],
    ["gkxWingmanBoom", (a) => [[0, "Gekko_Wingman_pop", V(a[0])]]],
    ["gkxThrashBoom", (a) => [[0, "Gekko_Thrash_pop", V(a[0])]]],
    ["hbxSurge", (a) => [[0, "Harbor_Surge_pop", V(a[0])]]],
    ["hbxHighTide", (a) => [[0, "Harbor_HighTide_dep", V(a[0])], [Math.max(2, (a[2] || {}).life || 12), "Harbor_HighTide_end", V(a[0])]]],
    ["hbxCove", (a) => [[0, "Harbor_Cove_dep", V(a[0])], [Math.max(1, a[2] || 12), "Harbor_Cove_end", V(a[0])]]],
    ["hbxReckoning", (a) => [[0, "Harbor_Reckoning_dep", V(a[0])], [(a[2] || 30) / ((a[3] || {}).speed || 7), "Harbor_Reckoning_end", at(a[0], 0, 0, 0)]]],
    ["hushxFlashbulb", (a) => [[((a[2] || {}).flyT || 0.45) + 0.55, "Hush_Flash_pop", V(a[1])]]], // flight + the module's 0.55 s fuse
    ["hushxDisplacement", (a) => [[((a[2] || {}).flyT || 0.4) + nz((a[2] || {}).delay, 1), "Hush_Displacement_pop", V(a[1])]]],
    ["isoxContingency", (a) => [[0, "Iso_Contingency_dep", V(a[0])], [(a[2] || {}).life || 5, "Iso_Contingency_end", V(a[0])]]],
    ["isoxUndercut", (a) => [[(a[2] || {}).flyT || 0.22, "Iso_Undercut_pop", V(a[1])]]],
    ["isoxDuelArena", (a) => [[0, "Iso_KillContract_dep", { x: a[0] || 0, y: 0, z: 0 }], [A18C.kc.duel, "Iso_KillContract_end", { x: a[0] || 0, y: 0, z: 0 }]]],
    ["mkxMPulse", (a) => [[0, "Miks_MPulse_pop", V(a[0])]]],
    ["mkxWaveformSmoke", (a) => [[0, "Miks_Waveform_dep", V(a[0])], [Math.max(1, a[2] || 14), "Miks_Waveform_end", V(a[0])]]],
    ["mkxHarmonize", (a) => [[0, "Miks_Harmonize_on", V(a[0])]]],
    ["mkxBassquake", (a) => [[0, "Miks_Bassquake_pop", V(a[0])]]],
    ["neoxFastLane", (a) => [[Math.max(1, a[2] || 6), "Neon_FastLane_end", V(a[0])]]],
    ["neoxRelayBolt", (a) => { const o = a[2] || {}; return Array.isArray(o.hits) && o.hits.length ? o.hits.map((h) => [Math.max(0, h.t + (o.wind != null ? o.wind : 1) - (o.age0 || 0)), "Neon_Relay_pop", ((g) => ({ x: g[0], y: g[1], z: g[2] }))(h.g || h.p)]) : [[o.flyT || 0.28, "Neon_Relay_pop", V(a[1])]]; }], /* Relay Bolt: one pop per floor zone, at its impact + windup */
    ["neoxOverdriveBeam", (a) => [[0, "Neon_Overdrive_pop", V(a[0])]]],
    ["vtxCrosscut", (a) => [[0, "Veto_Crosscut_dep", V(a[0])]]],
    ["vtxCrosscutTP", (a) => [[0, "Veto_Crosscut_tp", V(a[1])]]],
    ["vtxInterceptor", (a) => [[0, "Veto_Interceptor_dep", V(a[0])], [Math.max(1, a[2] || 30), "Veto_Interceptor_end", V(a[0])]]],
    ["vtxInterceptorZap", (a) => [[0, "Veto_Interceptor_zap", V(a[0])]]],
    ["vtxChokehold", (a) => [[0, "Veto_Chokehold_dep", V(a[0])]]],
    ["vtxChokeSnare", (a) => [[0, "Veto_Chokehold_pop", V(a[0])]]],
    ["vyxRazorvine", (a) => [[0, "Vyse_Razorvine_dep", V(a[0])]]],
    ["vyxArcRose", (a) => [[0, "Vyse_ArcRose_dep", V(a[0])]]],
    ["vyxArcRoseFlash", (a) => [[0, "Vyse_ArcRose_pop", V(a[0])]]],
    ["vyxShear", (a) => [[0, "Vyse_Shear_dep", V(a[0])]]],
    ["vyxSteelGarden", (a) => [[0, "Vyse_Garden_pop", V(a[0])]]],
    ["wayxSaturate", (a) => [[(a[2] || {}).flyT || 0.3, "Waylay_Saturate_pop", V(a[1])]]],
    ["wayxRefractReturn", (a) => [[0, "Waylay_Refract_tp", V(a[0])]]],
    ["wayxLightspeed", (a) => [[0, "Waylay_Lightspeed_tp", V(a[0])]]],
    ["wayxConvergentPaths", (a) => [[nz((a[2] || {}).wind, 1), "Waylay_Paths_pop", V(a[0])]]],
    ["yoxFakeoutSpawn", (a) => [[0, "Yoru_Fakeout_dep", V(a[0])]]],
    ["yoxFakeoutPop", (a) => [[0, "Yoru_Fakeout_pop", V(a[0])]]],
    ["yoxBlindsidePop", (a) => [[0, "Yoru_Blindside_pop", V(a[0])]]],
    ["yoxGatecrashTP", (a) => [[0, "Yoru_Gatecrash_tp", V(a[0])]]],
    ["yoxDriftEnter", (a) => [[0, "Yoru_Drift_dep", V(a[0])]]],
    ["yoxDriftExit", (a) => [[0, "Yoru_Drift_end", V(a[0])]]],
  ];
  const W = (orig, f) => typeof orig !== "function" ? orig : function () { const r = orig.apply(this, arguments); try { for (const [d, n, p] of f(arguments)) if (p) { if (d > 0) a18ImpLater(d, n, p); else a18Imp(n, p); } } catch (e) {} return r; };
  const F = new Map(T);
  try { asxGravityWell = W(asxGravityWell, F.get("asxGravityWell")); } catch (e) {}
  try { asxNebula = W(asxNebula, F.get("asxNebula")); } catch (e) {}
  try { asxNovaPulse = W(asxNovaPulse, F.get("asxNovaPulse")); } catch (e) {}
  try { asxCosmicDivide = W(asxCosmicDivide, F.get("asxCosmicDivide")); } catch (e) {}
  try { brxStimBeacon = W(brxStimBeacon, F.get("brxStimBeacon")); } catch (e) {}
  try { brxSkySmoke = W(brxSkySmoke, F.get("brxSkySmoke")); } catch (e) {}
  try { brxIncendiary = W(brxIncendiary, F.get("brxIncendiary")); } catch (e) {}
  try { brxOrbitalStrike = W(brxOrbitalStrike, F.get("brxOrbitalStrike")); } catch (e) {}
  try { cvxRuse = W(cvxRuse, F.get("cvxRuse")); } catch (e) {}
  try { cvxMeddleBurst = W(cvxMeddleBurst, F.get("cvxMeddleBurst")); } catch (e) {}
  try { dlxGravNet = W(dlxGravNet, F.get("dlxGravNet")); } catch (e) {}
  try { dlxBarrierMesh = W(dlxBarrierMesh, F.get("dlxBarrierMesh")); } catch (e) {}
  try { dlxSonicSensor = W(dlxSonicSensor, F.get("dlxSonicSensor")); } catch (e) {}
  try { dlxSensorBlast = W(dlxSensorBlast, F.get("dlxSensorBlast")); } catch (e) {}
  try { dlxAnniCocoon = W(dlxAnniCocoon, F.get("dlxAnniCocoon")); } catch (e) {}
  try { fdxProwlerBurst = W(fdxProwlerBurst, F.get("fdxProwlerBurst")); } catch (e) {}
  try { fdxHauntBurst = W(fdxHauntBurst, F.get("fdxHauntBurst")); } catch (e) {}
  try { fdxSeizePool = W(fdxSeizePool, F.get("fdxSeizePool")); } catch (e) {}
  try { fdxNightfall = W(fdxNightfall, F.get("fdxNightfall")); } catch (e) {}
  try { gkxMoshPool = W(gkxMoshPool, F.get("gkxMoshPool")); } catch (e) {}
  try { gkxMoshBoom = W(gkxMoshBoom, F.get("gkxMoshBoom")); } catch (e) {}
  try { gkxDizzyBolt = W(gkxDizzyBolt, F.get("gkxDizzyBolt")); } catch (e) {}
  try { gkxWingmanBoom = W(gkxWingmanBoom, F.get("gkxWingmanBoom")); } catch (e) {}
  try { gkxThrashBoom = W(gkxThrashBoom, F.get("gkxThrashBoom")); } catch (e) {}
  try { hbxSurge = W(hbxSurge, F.get("hbxSurge")); } catch (e) {}
  try { hbxHighTide = W(hbxHighTide, F.get("hbxHighTide")); } catch (e) {}
  try { hbxCove = W(hbxCove, F.get("hbxCove")); } catch (e) {}
  try { hbxReckoning = W(hbxReckoning, F.get("hbxReckoning")); } catch (e) {}
  try { hushxFlashbulb = W(hushxFlashbulb, F.get("hushxFlashbulb")); } catch (e) {}
  try { hushxDisplacement = W(hushxDisplacement, F.get("hushxDisplacement")); } catch (e) {}
  try { isoxContingency = W(isoxContingency, F.get("isoxContingency")); } catch (e) {}
  try { isoxUndercut = W(isoxUndercut, F.get("isoxUndercut")); } catch (e) {}
  try { isoxDuelArena = W(isoxDuelArena, F.get("isoxDuelArena")); } catch (e) {}
  try { mkxMPulse = W(mkxMPulse, F.get("mkxMPulse")); } catch (e) {}
  try { mkxWaveformSmoke = W(mkxWaveformSmoke, F.get("mkxWaveformSmoke")); } catch (e) {}
  try { mkxHarmonize = W(mkxHarmonize, F.get("mkxHarmonize")); } catch (e) {}
  try { mkxBassquake = W(mkxBassquake, F.get("mkxBassquake")); } catch (e) {}
  try { neoxFastLane = W(neoxFastLane, F.get("neoxFastLane")); } catch (e) {}
  try { neoxRelayBolt = W(neoxRelayBolt, F.get("neoxRelayBolt")); } catch (e) {}
  try { neoxOverdriveBeam = W(neoxOverdriveBeam, F.get("neoxOverdriveBeam")); } catch (e) {}
  try { vtxCrosscut = W(vtxCrosscut, F.get("vtxCrosscut")); } catch (e) {}
  try { vtxCrosscutTP = W(vtxCrosscutTP, F.get("vtxCrosscutTP")); } catch (e) {}
  try { vtxInterceptor = W(vtxInterceptor, F.get("vtxInterceptor")); } catch (e) {}
  try { vtxInterceptorZap = W(vtxInterceptorZap, F.get("vtxInterceptorZap")); } catch (e) {}
  try { vtxChokehold = W(vtxChokehold, F.get("vtxChokehold")); } catch (e) {}
  try { vtxChokeSnare = W(vtxChokeSnare, F.get("vtxChokeSnare")); } catch (e) {}
  try { vyxRazorvine = W(vyxRazorvine, F.get("vyxRazorvine")); } catch (e) {}
  try { vyxArcRose = W(vyxArcRose, F.get("vyxArcRose")); } catch (e) {}
  try { vyxArcRoseFlash = W(vyxArcRoseFlash, F.get("vyxArcRoseFlash")); } catch (e) {}
  try { vyxShear = W(vyxShear, F.get("vyxShear")); } catch (e) {}
  try { vyxSteelGarden = W(vyxSteelGarden, F.get("vyxSteelGarden")); } catch (e) {}
  try { wayxSaturate = W(wayxSaturate, F.get("wayxSaturate")); } catch (e) {}
  try { wayxRefractReturn = W(wayxRefractReturn, F.get("wayxRefractReturn")); } catch (e) {}
  try { wayxLightspeed = W(wayxLightspeed, F.get("wayxLightspeed")); } catch (e) {}
  try { wayxConvergentPaths = W(wayxConvergentPaths, F.get("wayxConvergentPaths")); } catch (e) {}
  try { yoxFakeoutSpawn = W(yoxFakeoutSpawn, F.get("yoxFakeoutSpawn")); } catch (e) {}
  try { yoxFakeoutPop = W(yoxFakeoutPop, F.get("yoxFakeoutPop")); } catch (e) {}
  try { yoxBlindsidePop = W(yoxBlindsidePop, F.get("yoxBlindsidePop")); } catch (e) {}
  try { yoxGatecrashTP = W(yoxGatecrashTP, F.get("yoxGatecrashTP")); } catch (e) {}
  try { yoxDriftEnter = W(yoxDriftEnter, F.get("yoxDriftEnter")); } catch (e) {}
  try { yoxDriftExit = W(yoxDriftExit, F.get("yoxDriftExit")); } catch (e) {}
  // Suspension pops where the projectile ends (handle.end(), or at its travel limit)
  const sus = hushxSuspension;
  if (typeof sus === "function") hushxSuspension = function (o, d, opts) {
    const h = sus.apply(this, arguments); if (!h) return h; let done = false;
    const pop = () => { if (done) return; done = true; const p = h.pos ? { x: h.pos.x, y: h.pos.y, z: h.pos.z } : null; if (!p) return; a18Imp("Hush_Suspension_pop", p); a18ImpLater((A18C.susp && A18C.susp.life) || 6, "Hush_Suspension_end", p); };
    try { const e0 = h.end; h.end = function () { pop(); return e0.apply(this, arguments); }; } catch (e) {}
    const ep = A18IMP.epoch; setTimeout(() => { if (ep === A18IMP.epoch) pop(); }, (((opts || {}).travelT == null ? 4 : opts.travelT) + 0.05) * 1000);
    return h; };
  // Armageddon bombs (a18ArmagBoom without a size; Salvo / FRAG/ment pass one): throttled so a chain of 60 blasts stays a rumble
  const boom = a18ArmagBoom;
  if (typeof boom === "function") a18ArmagBoom = function (x, gy, z, size) { if (size == null) a18Imp("Tejo_Armageddon_pop", { x, y: gy, z }, 220); return boom.apply(this, arguments); };
  // Viper has no module: his smoke bodies are told apart by their colours (cloud 0x3a6a2a, pit 0x2a5a1a); the toxic wall by its builder
  const sm = a18Smoke, se = a18SmokeEnd, tw = a18ToxWall, te = a18ToxEnd;
  if (typeof sm === "function") a18Smoke = function (p, dur, r, c1) { const m = sm.apply(this, arguments); try { if (m && (c1 === 0x2fa85a || c1 === 0x3a6a2a)) { a18Imp("Viper_PoisonCloud_pop", p); P2G.gas(m, m.position.x, m.position.y - 1.7 + 0.05, m.position.z, Math.sqrt(Math.max(1, arguments[2] * arguments[2] - 2.9)), "cloud"); } else if (m && c1 === 0x2a5a1a) { m.userData.a18end = "Viper_Pit_end"; a18Imp("Viper_Pit_dep", p); P2G.gas(m, m.position.x, m.position.y - 1.7 + 0.05, m.position.z, Math.sqrt(Math.max(1, arguments[2] * arguments[2] - 2.9)), "pit"); } } catch (e) {} return m; };
  if (typeof se === "function") a18SmokeEnd = function (m) { try { if (m && m.userData && m.userData.a18end) { const n = m.userData.a18end; m.userData.a18end = null; a18Imp(n, m.position); } } catch (e) {} return se.apply(this, arguments); };
  if (typeof tw === "function") a18ToxWall = function (o) { const L = tw.apply(this, arguments); try { if (o) a18Imp("Viper_ToxicScreen_dep", o); if (Array.isArray(L)) for (const q of L) if (q && q.isMesh && !q.visible) P2G.gas(q, q.position.x, q.position.y - 1.7 + 0.05, q.position.z, 1.1, "tox"); } catch (e) {} return L; };
  if (typeof te === "function") a18ToxEnd = function (L) { try { const m = Array.isArray(L) ? L[0] : L; if (m && m.position) a18Imp("Viper_ToxicScreen_end", m.position); } catch (e) {} return te.apply(this, arguments); };
})();
// Online rows that no module draws (netSyncEffects rows carry id / kind / owner o / p / tl; flash rows also ag): first sight = deploy, detonation = row life - fuse, drop = end.
const A18IMPR = {
  flash: { "KAY/O": { pop: ["KAYO_Flash_pop", 0.2] }, Hush: { pop: ["Hush_Flash_pop", 0.2] }, Yoru: { pop: ["Yoru_Blindside_pop", 0.2] }, Vyse: { pop: ["Vyse_ArcRose_pop", 0.2] } },
  blast: { "KAY/O": { pop: ["KAYO_ZeroPoint_pop", 0.1] }, Tejo: { pop: ["Tejo_SpecialDelivery_pop", 0.1] }, Neon: { pop: ["Neon_Relay_pop", 0.1] }, Iso: { pop: ["Iso_Undercut_pop", 0.1] }, Waylay: { pop: ["Waylay_Saturate_pop", 0.1] }, Gekko: { pop: ["Gekko_Thrash_pop", 0.1] } },
  sdrone: { Tejo: { pop: ["Tejo_Drone_pop", -0.5] } },
  nullcmd: { "KAY/O": { on: "KAYO_NullCmd_pulse" } },
  pit: { Viper: { on: "Viper_Pit_dep", off: "Viper_Pit_end" } },
  tscreen: { Viper: { on: "Viper_ToxicScreen_dep", off: "Viper_ToxicScreen_end" } },
  smoke: { Viper: { on: "Viper_PoisonCloud_pop" } },
};
const A18IMPN = new Map();
function a18AgOf(o) { try { if (typeof MP !== "undefined" && MP && o === MP.me) return J.pick; const u = typeof units !== "undefined" ? units.get(o) : null; return u && u.agent || null; } catch (e) { return null; } }
function a18ImpRows(rows) {
  const seen = new Set(), quiet = !A18IMP.primed; A18IMP.primed = true;
  for (const e of rows) {
    const T = e && A18IMPR[e.kind]; if (!T || !Number.isFinite(e.id) || !Array.isArray(e.p) || e.p.length !== 3) continue;
    const ag = e.ag || a18AgOf(e.o), R = ag && T[ag]; if (!R) continue; seen.add(e.id);
    const p = { x: e.p[0], y: e.p[1] || 0, z: e.p[2] }; let s = A18IMPN.get(e.id);
    if (!s) { s = { R, p }; A18IMPN.set(e.id, s); if (!quiet) { if (R.on) a18Imp(R.on, p); if (R.pop) a18ImpLater(Math.max(0, (e.tl || 0) - R.pop[1]), R.pop[0], p); } }
    s.p = p;
  }
  for (const [id, s] of A18IMPN) if (!seen.has(id)) { A18IMPN.delete(id); if (s.R.off) a18Imp(s.R.off, s.p); }
}
const a18FxSync1 = netSyncEffects; netSyncEffects = function (rows) { a18FxSync1(rows); try { a18ImpRows(rows); } catch (e) {} };
var a18EvoVeil = null;

// Veto ult first-person arms: while Evolution is active the FP rig swaps to the veto-fp-ult arms (same rig
// layout and weapon attach, mutated arms). xvFPArmsOverride feeds xvFPKey/xvFPData; a18EvoFPRefresh
// invalidates cached Veto viewmodels on transitions so the next tick rebuilds with the right arms.
window.xvFPArmsOverride=function(ag){return ag==='Veto'&&typeof XV!=='undefined'&&XV.fpUlt?'veto-fp-ult':null;};
function a18EvoFPRefresh(on){if(typeof XV==='undefined'||J.pick!=='Veto')return;XV.fpUlt=!!on;
if(XVFP&&XVFP.c)for(const k of[...XVFP.c.keys()])if(k.startsWith('Veto|')&&!k.endsWith('#')){xvFPClear(XVFP.c.get(k));XVFP.c.delete(k);}
if(XV.failures)for(const k of Object.keys(XV.failures))if(k.startsWith('Veto|'))delete XV.failures[k];
if(XV.fp&&XV.fp.ag==='Veto'){xvFPClear(XV.fp);XV.fp=null;}}

function a18EvoSync(st) { const t = st && Number.isFinite(st.evo) ? Math.max(0, Math.min(60, st.evo)) : 0;
  const a18EvoValid = !!(NET.socket && J.pick === "Veto" && player.hp > 0 && t > 0);
  try { if (typeof XV !== "undefined" && !!XV.fpUlt !== a18EvoValid) a18EvoFPRefresh(a18EvoValid); } catch (er) {}
  if (!a18EvoValid) { if (a18EvoVeil) { a18EvoVeil.end(); a18EvoVeil = null; } return; }
  if (a18EvoVeil && vtxLive.indexOf(a18EvoVeil.fx) < 0) a18EvoVeil = null;
  if (!a18EvoVeil) a18EvoVeil = vtxVeil("Evo", t);
  if (a18EvoVeil && a18EvoVeil.fx) { a18EvoVeil.fx.age = Math.max(0, a18EvoVeil.fx.ttl - t); }
}
function a18DriftSync(st) { // Dimensional Drift online: the server's driftUntil clock drives the same enter / veil / DeCloak presentation as the offline cast (a18Key); no client wind-up, the server starts driftUntil at the cast
  if (J.pick !== "Yoru" || !NET.socket) return; if (!J.a18) a18Reset(); const A = J.a18;
  const t = st && Number.isFinite(st.drift) ? Math.max(0, Math.min(60, st.drift)) : 0;
  if (t > 0 && player.hp > 0) {
    if (!(A.drift > 0)) { A.driftWind = 0; A.driftReturn = 0; say("Dimensional Drift", 900); try { yoxDriftEnter({ x: player.x, y: player.y || 0, z: player.z }); A.driftV = yoxDriftVeil(t); } catch (e) {} }
    A.drift = t; // the server clock owns the remaining time; the local tick only smooths between round-state updates
  } else if (A.drift > 0) a18DriftFinish(A);
}
const a18ClearFx0 = netClearEffects; netClearEffects = function () { a18ClearFx0(); if (a18EvoVeil) { a18EvoVeil.end(); a18EvoVeil = null; } for (const [, r] of netTb) { try { skxEnd(r.h); } catch (e) {} } netTb.clear(); for (const [, h] of netWf) { try { mkxEnd(h); } catch (e) {} } netWf.clear(); for (const [, r] of a18Net) a18NetFree(r, true); a18Net.clear(); };
// rs status: suppress (abilities locked), jam (devices jammed), hinder (slow), haste, stim, decaying HP
const a18Chips0 = netStatusChips; netStatusChips = function (st) {
  try { if (J.pick === "KAY/O" && J.a18 && st && st.stim > 0) { let el0 = document.getElementById("netKayo"); if (!el0) { el0 = document.body.appendChild(document.createElement("div")); el0.id = "netKayo"; el0.className = "x-nst"; } el0.textContent = "OVERLOADED " + st.stim.toFixed(1) + "s"; el0.style.display = "block"; } } catch (e) {}
  a18EvoSync(st); a18DriftSync(st); const on = a18Chips0(st); let el = document.getElementById("netSt");
  if (st.supp > 0) on.push("SUPPRESSED " + st.supp.toFixed(1) + "s");
  if (st.jam > 0) on.push("JAMMED " + st.jam.toFixed(1) + "s");
  if (st.hind > 0) { on.push("HINDERED " + st.hind.toFixed(1) + "s"); player.tagT = Math.max(player.tagT || 0, st.hind); if (!(player.tagK > 0 && player.tagK <= .5)) { player.tagK = .5; player.tagS = 0; } }
  if (st.haste > 0) on.push("HASTE " + st.haste.toFixed(1) + "s");
  NET.hasteK = st.stim === 2 ? 1.35 : (st.stim > 0 || st.haste > 0) ? 1.1 : 1;
  if (st.stim > 0) on.push("STIM");
  if (st.decay > 0) on.push("DECAYING " + Math.round(st.decay) + " HP");
  if (st.deaf > 0) { on.push("DEAFENED " + st.deaf.toFixed(1) + "s"); if (typeof a18Deafen === "function") a18Deafen(st.deaf); }
  if (!el && on.length) { el = document.body.appendChild(document.createElement("div")); el.id = "netSt"; el.className = "x-nst"; }/* the base returns early when only an agents18 status is up */
  if (el) { el.textContent = on.join(" \u00b7 "); el.style.display = on.length ? "block" : "none"; }
  return on;
};
// Only triangle rays, no nav/ground fallback, matching the server terrain API.
function a18MeshWorld(){return {ray:(o,d,max)=>{const h=xBoltRay(o,d,max);return h?h.distance:Infinity;},rayN:(o,d,max)=>xBoltRay(o,d,max)};}
function a18MeshPlan(o,d){return BarrierMesh.flight(o,d,a18MeshWorld(),SovaBolt);}
// Offline shared-mesh consumer. Creation stays explicit until throw/cast migration is complete.
var a18Meshes=[],a18MeshFlights=[];
function a18MeshDrop(e){if(!e)return;try{e.h.end();}catch(er){}for(const m of e.hitboxes){scene.remove(m);const i=XLDH.indexOf(m);if(i>=0)XLDH.splice(i,1);m.geometry.dispose();m.material.dispose();}const i=a18Meshes.indexOf(e);if(i>=0)a18Meshes.splice(i,1);}
function a18MeshSync(e){e.h.update(e.state);e.hitboxes.forEach((m,i)=>{const n=e.state.nodes[i];m.visible=!!n&&n.hp>0&&!e.state.dead;});}
function a18MeshCreate(p,yaw,world,en=false){const state=BarrierMesh.create(p,yaw,BarrierMesh.terrainResolver(world)),h=dlxBarrierState(state);if(!h)throw Error('Barrier Mesh renderer failed');const e={state,h,hitboxes:[],en};
 try{for(let i=0;i<5;i++){const n=state.nodes[i],m=new THREE.Mesh(new THREE.SphereGeometry(n?n.r:.2,12,8),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
   if(n)m.position.set(n.p[0],n.p[1]+BarrierMesh.C.nodeLift,n.p[2]);
   const ld={};Object.defineProperty(ld,'hp',{get:()=>state.nodes[i]?.hp||0,set:value=>{const n=state.nodes[i];if(n&&Number.isFinite(value)&&value<n.hp){BarrierMesh.damage(state,i,n.hp-value);a18MeshSync(e);}}});m.userData.ld=ld;m.userData.meshNode=i;const cast=m.raycast;m.raycast=function(rc,out){if(!state.dead&&state.nodes[i]?.hp>0)return cast.call(this,rc,out);};e.hitboxes.push(m);scene.add(m);XLDH.push(m);m.updateMatrixWorld(true);}
  a18Meshes.push(e);a18MeshSync(e);return e;
 }catch(er){a18MeshDrop(e);throw er;}}
{const reset=a18Reset;a18Reset=function(){for(const f of a18MeshFlights)f.h.end();a18MeshFlights.length=0;while(a18Meshes.length)a18MeshDrop(a18Meshes[a18Meshes.length-1]);return reset.apply(this,arguments);};
 const tick=a18Tick;a18Tick=function(dt){const landed=new Set();for(const f of [...a18MeshFlights]){f.age+=dt;const q=[0,0,0];SovaBolt.at(f.plan.tr,f.age,q);f.h.move(q);if(f.age>=f.plan.t){f.h.end();a18MeshFlights.splice(a18MeshFlights.indexOf(f),1);const e=a18MeshCreate(f.plan.end,f.yaw,a18MeshWorld());BarrierMesh.advance(e.state,Math.min(30,Math.max(0,f.age-f.plan.t)));a18MeshSync(e);landed.add(e);}}for(const e of [...a18Meshes]){if(landed.has(e))continue;BarrierMesh.advance(e.state,e.state.age+dt);if(e.state.dead)a18MeshDrop(e);else a18MeshSync(e);}return tick.apply(this,arguments);};
 const block=sgBlk;sgBlk=function(x,z,r,y){if(!(typeof NET!=='undefined'&&NET.socket))for(const e of a18Meshes)if(BarrierMesh.blocked(e.state,x,z,r,y||0,1.8))return true;return block.apply(this,arguments);};}
// Include opposing offline meshes in the existing bot utility choice, never as opaque LOS solids.
{const candidates=xUtilCands;xUtilCands=function(en){const L=candidates.apply(this,arguments);for(const e of a18Meshes){if(e.en===undefined||e.en===en||e.state.dead)continue;const n=e.state.nodes[0];L.push({kind:'barrier',o:e,bm:e.state,x:n.p[0],y:n.p[1],z:n.p[2],d:0,los:false,blocking:false,hit:(amount,index)=>{BarrierMesh.damage(e.state,index,amount);a18MeshSync(e);}});}return L;};}
// ---- END AGENTS 18 ----
