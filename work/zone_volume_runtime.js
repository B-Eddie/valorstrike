// ---- ZONE VOLUME (xvz) ----
// Gives a flat ground-zone effect (pool / field / heal ring) a 3D body: an open cylinder wall whose brightness climbs from the
// ground-contact line and fades with height (so the edge reads from the side), scrolling vertical noise streaks, a fresnel rim,
// an optional dome cap, plus a few rising wisps (one Points draw call, positions computed in the vertex shader, no texture).
// Visual only. Desktop only: phones (xLowDev / nmIOSWebKit / nmMemSave) and ?flatfx get null and keep the old flat look.
var xvzT = { value: 0 }, xvzGeo = null, xvzMat = {};
function xvzOn() { try { if (typeof xLowDev !== "undefined" && xLowDev) return false; if (typeof nmIOSWebKit === "function" && nmIOSWebKit()) return false; if (typeof nmMemSave === "function" && nmMemSave()) return false; return !/[?&]flatfx\b/.test(location.search || ""); } catch (e) { return false; } }
function xvzWallMat(col, op) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
  uniforms: { uT: xvzT, uC: { value: new THREE.Color(col) }, uOp: { value: op }, uSeed: { value: Math.random() * 40 } },
  vertexShader: "varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}",
  fragmentShader: "uniform float uT,uOp,uSeed;uniform vec3 uC;varying vec2 vUv;varying vec3 vN;varying vec3 vV;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y);}void main(){float y=vUv.y;float a=vUv.x*6.2832;float grad=pow(max(0.0,1.0-y),1.7);float streak=n(vec2(a*3.0+uSeed,y*2.5-uT*0.7))*0.65+n(vec2(a*7.0-uSeed,y*5.0-uT*1.3))*0.35;float fr=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.5);float base=exp(-y*28.0)*0.9;float al=clamp((grad*(0.45+0.85*streak)+base)*(0.55+0.9*fr)*uOp,0.0,1.0);gl_FragColor=vec4(uC*1.35,al);}" });
  m.onBeforeRender = function () { xvzT.value = (performance.now() / 1000) % 1000; }; return m; }
function xvzPointMat(col, R, h) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  uniforms: { uT: xvzT, uC: { value: new THREE.Color(col) }, uOp: { value: 1 }, uR: { value: R }, uH: { value: h }, uPx: { value: 520 } },
  vertexShader: "attribute vec4 aS;uniform float uT,uR,uH,uPx;varying float vA;void main(){float ph=fract(aS.z+uT*(0.12+0.16*aS.w));float ang=aS.x*6.2832+uT*0.15*(aS.w-0.5);float rr=sqrt(aS.y)*uR*0.96;vec3 p=vec3(cos(ang)*rr+sin(uT*0.9+aS.x*20.0)*0.12,ph*uH,sin(ang)*rr+cos(uT*0.8+aS.y*20.0)*0.12);vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;vA=sin(ph*3.1416);gl_PointSize=clamp((0.05+0.07*aS.w)*uPx/max(0.3,-mv.z),1.5,28.0);}",
  fragmentShader: "uniform vec3 uC;uniform float uOp;varying float vA;void main(){vec2 q=gl_PointCoord*2.0-1.0;float d=dot(q,q);if(d>1.0)discard;float a=(1.0-d)*(1.0-d)*vA*uOp;gl_FragColor=vec4(uC*1.7,a);}" });
  return m; }
// parent: THREE.Group at the zone centre (y = ground). R: radius (m). o: { col, h, op, dome, wisps, y, ttl }. Fades in over 0.5 s and, with ttl (s), out over the last 0.5 s.
// Returns { set(f), dispose() } or null (phones / ?flatfx). Materials are disposed by the host effect's own traverse on removal; the wisp geometry carries every host's own-geometry flag.
function xvzZone(parent, R, o) { try { if (!xvzOn() || !parent || !(R > 0)) return null; o = o || {}; const col = o.col == null ? 0x66ffcc : o.col, h = o.h || Math.min(2.2, 0.45 + R * 0.28), y0 = o.y == null ? 0.02 : o.y, op = o.op == null ? 0.75 : o.op;
  if (!xvzGeo) xvzGeo = { cyl: new THREE.CylinderGeometry(1, 1, 1, 56, 1, true), dome: new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2) };
  const st = { born: performance.now() / 1000, ttl: o.ttl || 0, f: 1 }, own = [];
  const fade = function () { const age = performance.now() / 1000 - st.born; const f = Math.min(1, age / 0.5) * (st.ttl ? Math.min(1, Math.max(0, (st.ttl - age) / 0.5)) : 1) * st.f; this.uniforms.uOp.value = this.userData.b * f; };
  const root = new THREE.Group(); root.position.y = y0; parent.add(root);
  const add = function (m, b) { m.userData.b = b; m.uniforms.uOp.value = 0; const t = m.onBeforeRender || function () {}; m.onBeforeRender = function () { t.apply(this, arguments); fade.call(this); }; own.push(m); return m; };
  const wall = new THREE.Mesh(xvzGeo.cyl, add(xvzWallMat(col, op), op)); wall.scale.set(R, h, R); wall.position.y = h / 2; wall.renderOrder = 4; root.add(wall);
  if (o.dome) { const d = new THREE.Mesh(xvzGeo.dome, add(xvzWallMat(col, op), op * 0.5)); d.scale.set(R, o.dome === true ? R * 0.6 : o.dome, R); d.renderOrder = 4; root.add(d); }
  const nW = o.wisps == null ? Math.min(36, Math.round(8 + R * 3)) : o.wisps;
  if (nW > 0) { const g = new THREE.BufferGeometry(), a = new Float32Array(nW * 4), pos = new Float32Array(nW * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aS", new THREE.BufferAttribute(a, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h / 2, 0), R + h);
    g.userData.own = g.userData.kjxOwn = g.userData.chxOwn = g.userData.dlxOwnGeo = g.userData.mkxOwnGeo = g.userData.og = 1;
    const pts = new THREE.Points(g, add(xvzPointMat(col, R, h * (o.wh || 1.3)), 1)); pts.frustumCulled = false; pts.renderOrder = 5; pts.userData.og = pts.userData.dlxOwnGeo = pts.userData.mkxOwnGeo = 1; root.add(pts); }
  return { root, set(f) { st.f = f; }, dispose() { try { parent.remove(root); for (const m of own) m.dispose(); } catch (e) {} } }; } catch (e) { return null; } }
