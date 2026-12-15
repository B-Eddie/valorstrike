// ---- DUELISTS FX ENGINE (Jett / Reyna / Raze) ----
// Shared-material, pooled, distance-gated particle layer for the duelist abilities.
// Real effect textures from CC0 packs (references/duelists-fx-textures.md), assets/fx/duelist/.
// One shared ShaderMaterial per (texture, blend, billboard/ground/beam) key; fixed-capacity
// typed-array pools per effect layer; particles are driven by the shared clock uniform, so
// per-frame work is a clock write, optional fixed emit callback and one distance check.
// visuals use camera-facing smoke/fire cards, additive arcs/sparks/glows and ground light cards.
var dfxU = { value: 0 }, dfxLive = [], dfxTexInfo = {}, dfxMatCache = {}, dfxMatUsers = {};
var dfxTDEF = {
  vapor1: { f: "vapor1.png", gx: 1, gy: 1, frames: 1 }, vapor2: { f: "vapor2.png", gx: 1, gy: 1, frames: 1 },
  vapor3: { f: "vapor3.png", gx: 1, gy: 1, frames: 1 }, vapor4: { f: "vapor4.png", gx: 1, gy: 1, frames: 1 },
  smoke: { f: "smoke_aura15.png", gx: 5, gy: 3, frames: 15 }, boom: { f: "explosion_atlas.png", gx: 3, gy: 3, frames: 9 },
  arc1: { f: "arc1.png", gx: 1, gy: 1, frames: 1 }, arc2: { f: "arc2.png", gx: 1, gy: 1, frames: 1 }, arc3: { f: "arc3.png", gx: 1, gy: 1, frames: 1 },
  magic2: { f: "magic2.png", gx: 1, gy: 1, frames: 1 }, magic5: { f: "magic5.png", gx: 1, gy: 1, frames: 1 }, twirl1: { f: "twirl1.png", gx: 1, gy: 1, frames: 1 },
  spark1: { f: "spark1.png", gx: 1, gy: 1, frames: 1 }, spark4: { f: "spark4.png", gx: 1, gy: 1, frames: 1 }, light1: { f: "light1.png", gx: 1, gy: 1, frames: 1 },
  trace1: { f: "trace1.png", gx: 1, gy: 1, frames: 1 }, slash4: { f: "slash4.png", gx: 1, gy: 1, frames: 1 }, scorch1: { f: "scorch1.png", gx: 1, gy: 1, frames: 1 },
  star3: { f: "star3.png", gx: 1, gy: 1, frames: 1 }, flare1: { f: "flare1.png", gx: 1, gy: 1, frames: 1 } };
var DFX_FAR = 60, DFX_FAR2 = DFX_FAR * DFX_FAR;
function dfxRnd(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function dfxErr(e) { try { if (typeof xE === "function") xE(e); } catch (e2) {} }
function dfxOnTex(name, t) { const us = dfxMatUsers[name]; if (!us) return; for (let i = 0; i < us.length; i++) { const u = us[i]; try { if (u.kind === "shader" && u.mat.uniforms && u.mat.uniforms.uMap) u.mat.uniforms.uMap.value = t; else if (u.mat.map !== undefined) { u.mat.map = t; u.mat.needsUpdate = true; } } catch (e) {} } }
function dfxTexGet(name) {
  let e = dfxTexInfo[name]; if (e) return e;
  const def = dfxTDEF[name] || dfxTDEF.vapor2; e = { def: def, tex: null, ready: false }; dfxTexInfo[name] = e;
  const d = new Uint8Array([255, 255, 255, 190]), ph = new THREE.DataTexture(d, 1, 1, THREE.RGBAFormat); ph.needsUpdate = true; e.tex = ph;
  try {
    if (typeof document !== "undefined" && typeof THREE.TextureLoader === "function") {
      new THREE.TextureLoader().load("assets/fx/duelist/" + def.f, function (t) {
        try { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; e.tex = t; e.ready = true; dfxOnTex(name, t); } catch (er) {}
      }, undefined, function () {});
    }
  } catch (err) {}
  return e;
}
function dfxWarmTex() { for (const k in dfxTDEF) dfxTexGet(k); }
function dfxReady() { for (const k in dfxTDEF) { const e = dfxTexInfo[k]; if (!e || !e.ready) return false; } return true; }
var DFX_VS = "uniform float uT,uGX,uGY,uFrames,uMode;attribute vec2 aCorner,aAsp;attribute vec3 aVel;attribute vec4 aA,aB,aC,aD;varying vec2 vUv;varying vec2 vLoc;varying vec4 vCol;void main(){float age=uT-aA.x;float life=max(aA.y,0.0001);float k=age/life;if(age<0.0||k>=1.0){gl_Position=vec4(2.0,2.0,2.0,1.0);vUv=vec2(0.0);vLoc=vec2(0.5);vCol=vec4(0.0);return;}float kk=clamp(k,0.0,1.0);float fi=smoothstep(0.0,max(aD.y,0.001),kk);float fz=min(aD.z,0.999);float fo=1.0-smoothstep(fz,1.0,kk);float sh=1.0-aD.w*smoothstep(fz,1.0,kk);float sz=mix(aA.z,aA.w,kk)*sh;vec3 c=position+aVel*age;c.y-=0.5*aD.x*age*age;float ang=aC.z+aC.w*age;float cs=cos(ang),sn=sin(ang);vec2 q=vec2(aCorner.x*cs-aCorner.y*sn,aCorner.x*sn+aCorner.y*cs)*sz*aAsp;vec4 mv;if(uMode<0.5){mv=modelViewMatrix*vec4(c,1.0);mv.xy+=q;}else{mv=modelViewMatrix*vec4(c+vec3(q.x,0.0,q.y),1.0);}if(length(mv.xyz)>63.0){gl_Position=vec4(2.0,2.0,2.0,1.0);vUv=vec2(0.0);vLoc=vec2(0.5);vCol=vec4(0.0);return;}gl_Position=projectionMatrix*mv;vec2 cell=vec2(0.0);if(uFrames>1.5){float fr=min(uFrames-1.0,aC.x+floor(kk*aC.y));cell=vec2(mod(fr,uGX),floor(fr/uGX));}vUv=vec2((aCorner.x+0.5+cell.x)/uGX,(aCorner.y+0.5+(uGY-1.0-cell.y))/uGY);vLoc=aCorner+0.5;vCol=vec4(aB.rgb,aB.a*fi*fo);}";
var DFX_FS = "uniform sampler2D uMap;varying vec2 vUv;varying vec2 vLoc;varying vec4 vCol;void main(){vec4 t=texture2D(uMap,vUv);float ed=smoothstep(0.0,0.05,vLoc.x)*smoothstep(0.0,0.05,1.0-vLoc.x)*smoothstep(0.0,0.05,vLoc.y)*smoothstep(0.0,0.05,1.0-vLoc.y);float a=t.a*vCol.a*ed;if(a<0.004)discard;gl_FragColor=vec4(t.rgb*vCol.rgb,a);}";
var DFX_BEAM_VS = "uniform float uT,uTr;attribute vec3 aP0,aP1;attribute vec2 aCorner;attribute vec4 aA,aB,aC,aD;varying vec2 vUv;varying vec4 vCol;varying vec2 vLoc;void main(){float age=uT-aA.x;float life=max(aA.y,0.0001);float k=age/life;if(age<0.0||k>=1.0){gl_Position=vec4(2.0,2.0,2.0,1.0);vUv=vec2(0.0);vCol=vec4(0.0);vLoc=vec2(0.5);return;}float kk=clamp(k,0.0,1.0);float fi=smoothstep(0.0,max(aD.x,0.001),kk);float fo=1.0-smoothstep(min(aD.y,0.999),1.0,kk);vec4 v0=modelViewMatrix*vec4(aP0,1.0);vec4 v1=modelViewMatrix*vec4(aP1,1.0);vec4 m=mix(v0,v1,aCorner.x);vec2 d=normalize(v1.xy-v0.xy+vec2(0.0001,0.0001));vec2 n=vec2(-d.y,d.x);float wob=sin(aCorner.x*aC.w+uT*aC.z)*aC.y;float w=aA.z*(0.55+0.45*sin(aCorner.x*3.14159));m.xy+=n*(aCorner.y*w*0.5+wob);if(length(m.xyz)>63.0){gl_Position=vec4(2.0,2.0,2.0,1.0);vUv=vec2(0.0);vCol=vec4(0.0);vLoc=vec2(0.5);return;}gl_Position=projectionMatrix*m;float cu=aCorner.x*aC.x;float cv=aCorner.y*0.5+0.5;vUv=uTr>0.5?vec2(0.5+(cv-0.5)*0.26,cu):vec2(cu,cv);vCol=vec4(aB.rgb,aA.w*fi*fo*(0.72+0.28*sin(uT*19.0+aC.z)));vLoc=vec2(aCorner.x,aCorner.y*0.5+0.5);}";
function vUvLenFix() { return 0.0; }
var DFX_BEAM_FS = "uniform sampler2D uMap;varying vec2 vUv;varying vec4 vCol;varying vec2 vLoc;void main(){vec4 t=texture2D(uMap,vUv);float ed=smoothstep(0.0,0.08,vLoc.x)*smoothstep(0.0,0.08,1.0-vLoc.x)*smoothstep(0.0,0.05,vLoc.y)*smoothstep(0.0,0.05,1.0-vLoc.y);float a=t.a*vCol.a*ed;if(a<0.004)discard;gl_FragColor=vec4(t.rgb*vCol.rgb,a);}";
function dfxMat(tex, blend, mode) {
  const key = tex + "|" + blend + "|" + mode; if (dfxMatCache[key]) return dfxMatCache[key];
  const e = dfxTexGet(tex);
  const m = new THREE.ShaderMaterial({ uniforms: { uT: dfxU, uMap: { value: e.tex }, uGX: { value: e.def.gx }, uGY: { value: e.def.gy }, uFrames: { value: e.def.frames }, uMode: { value: mode === "ground" ? 1 : 0 } }, vertexShader: DFX_VS, fragmentShader: DFX_FS, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: blend === "add" ? THREE.AdditiveBlending : THREE.NormalBlending });
  m.userData.dfxShared = 1; dfxMatCache[key] = m; (dfxMatUsers[tex] = dfxMatUsers[tex] || []).push({ mat: m, kind: "shader" }); return m;
}
function dfxBeamMat(tex, blend) {
  const key = "beam|" + tex + "|" + blend; if (dfxMatCache[key]) return dfxMatCache[key];
  const e = dfxTexGet(tex);
  const m = new THREE.ShaderMaterial({ uniforms: { uT: dfxU, uMap: { value: e.tex }, uTr: { value: tex === "trace1" ? 1 : 0 } }, vertexShader: DFX_BEAM_VS, fragmentShader: DFX_BEAM_FS, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: blend === "add" ? THREE.AdditiveBlending : THREE.NormalBlending });
  m.userData.dfxShared = 1; dfxMatCache[key] = m; (dfxMatUsers[tex] = dfxMatUsers[tex] || []).push({ mat: m, kind: "shader" }); return m;
}
function dfxMeshMat(tex, blend, color, op, dw) {
  const key = "mm|" + tex + "|" + blend + "|" + color + "|" + op + "|" + (dw ? 1 : 0); if (dfxMatCache[key]) return dfxMatCache[key];
  const e = tex ? dfxTexGet(tex) : null;
  const m = new THREE.MeshBasicMaterial({ map: e ? e.tex : null, color: color == null ? 0xffffff : color, transparent: op < 1 || !!tex, opacity: op == null ? 1 : op, depthWrite: dw == null ? !tex : !!dw, blending: blend === "add" ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, toneMapped: false, side: THREE.DoubleSide });
  m.userData.dfxShared = 1; dfxMatCache[key] = m; if (tex) (dfxMatUsers[tex] = dfxMatUsers[tex] || []).push({ mat: m, kind: "basic" }); return m;
}
function dfxSolid(color) { const key = "solid|" + color; if (dfxMatCache[key]) return dfxMatCache[key]; const m = new THREE.MeshBasicMaterial({ color: color, fog: true }); m.userData.dfxShared = 1; dfxMatCache[key] = m; return m; }
function dfxSprite(tex, color, op, s) {
  const key = "spr|" + tex + "|" + color + "|" + op; let m = dfxMatCache[key];
  if (!m) { const e = dfxTexGet(tex); m = new THREE.SpriteMaterial({ map: e.tex, color: color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }); m.userData.dfxShared = 1; dfxMatCache[key] = m; (dfxMatUsers[tex] = dfxMatUsers[tex] || []).push({ mat: m, kind: "basic" }); }
  const sp = new THREE.Sprite(m); sp.scale.set(s || 1, s || 1, 1); sp.raycast = function () {}; return sp;
}
var dfxG = {};
function dfxGeom(k, make) { return dfxG[k] || (dfxG[k] = make()); }
function dfxPP(p) { return Array.isArray(p) ? { x: p[0], y: p[1] || 0, z: p[2] || 0 } : { x: p.x || 0, y: p.y || 0, z: p.z || 0 }; }
function dfxGY(x, z, y) { try { if (typeof groundAt === "function") { const g = groundAt(x, z, 0.05, y == null ? 3 : y); if (Number.isFinite(g)) return g; } } catch (e) {} return y == null ? 0 : y; }
function dfxQuadGeo(max, dyn) {
  const nV = max * 4, idx = new Uint16Array(max * 6);
  const pos = new Float32Array(nV * 3), cor = new Float32Array(nV * 2), asp = new Float32Array(nV * 2), vel = new Float32Array(nV * 3);
  const aA = new Float32Array(nV * 4), aB = new Float32Array(nV * 4), aC = new Float32Array(nV * 4), aD = new Float32Array(nV * 4);
  for (let i = 0; i < max; i++) {
    const b = i * 4, j = i * 6;
    cor[b * 2] = -0.5; cor[b * 2 + 1] = -0.5; cor[(b + 1) * 2] = 0.5; cor[(b + 1) * 2 + 1] = -0.5;
    cor[(b + 2) * 2] = 0.5; cor[(b + 2) * 2 + 1] = 0.5; cor[(b + 3) * 2] = -0.5; cor[(b + 3) * 2 + 1] = 0.5;
    for (let v = b * 2, e = v + 8; v < e; v++) asp[v] = 1;
    idx[j] = b; idx[j + 1] = b + 1; idx[j + 2] = b + 2; idx[j + 3] = b; idx[j + 4] = b + 2; idx[j + 5] = b + 3;
  }
  const g = new THREE.BufferGeometry(), use = dyn ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage;
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aCorner", new THREE.BufferAttribute(cor, 2));
  g.setAttribute("aAsp", new THREE.BufferAttribute(asp, 2).setUsage(use));
  g.setAttribute("aVel", new THREE.BufferAttribute(vel, 3).setUsage(use));
  g.setAttribute("aA", new THREE.BufferAttribute(aA, 4).setUsage(use));
  g.setAttribute("aB", new THREE.BufferAttribute(aB, 4).setUsage(use));
  g.setAttribute("aC", new THREE.BufferAttribute(aC, 4).setUsage(use));
  g.setAttribute("aD", new THREE.BufferAttribute(aD, 4).setUsage(use));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.userData.dfxOwn = 1;
  return { g: g, pos: pos, asp: asp, vel: vel, aA: aA, aB: aB, aC: aC, aD: aD, max: max, used: 0, dyn: !!dyn, cur: 0, dirty: false };
}
var dfxBlank = 0;
function dfxFlush(layer) {
  const q = layer.q; if (!q.dirty) return; q.dirty = false;
  q.g.setDrawRange(0, (layer.dyn ? layer.max : layer.used) * 6);
  const at = q.g.attributes; at.position.needsUpdate = true; at.aAsp.needsUpdate = true; at.aVel.needsUpdate = true; at.aA.needsUpdate = true; at.aB.needsUpdate = true; at.aC.needsUpdate = true; at.aD.needsUpdate = true;
}
function dfxLayer(fx, tex, blend, mode, max, dyn) {
  const q = dfxQuadGeo(max, dyn), mat = dfxMat(tex, blend, mode), mesh = new THREE.Mesh(q.g, mat);
  mesh.frustumCulled = false; mesh.raycast = function () {}; mesh.renderOrder = mode === "ground" ? (blend === "add" ? 2 : 1) : (blend === "add" ? 5 : 4);
  if (dyn) q.g.setDrawRange(0, max * 6); else q.g.setDrawRange(0, 0);
  scene.add(mesh);
  const layer = { tex: tex, mat: mat, mesh: mesh, q: q, max: max, used: 0, dyn: !!dyn, cur: 0, frames: dfxTexInfo[tex] ? dfxTexInfo[tex].def.frames : 1 };
  fx.layers.push(layer); return layer;
}
function dfxWrite(layer, i, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, fr, adv, rot, rspd, grav, fi, fo, shrink, ax, ay) {
  const q = layer.q;
  for (let v = i * 4, e = v + 4; v < e; v++) {
    q.pos[v * 3] = x; q.pos[v * 3 + 1] = y; q.pos[v * 3 + 2] = z;
    q.vel[v * 3] = vx; q.vel[v * 3 + 1] = vy; q.vel[v * 3 + 2] = vz;
    q.asp[v * 2] = ax; q.asp[v * 2 + 1] = ay;
    q.aA[v * 4] = birth; q.aA[v * 4 + 1] = life; q.aA[v * 4 + 2] = s0; q.aA[v * 4 + 3] = s1;
    q.aB[v * 4] = r; q.aB[v * 4 + 1] = g; q.aB[v * 4 + 2] = b; q.aB[v * 4 + 3] = a;
    q.aC[v * 4] = fr; q.aC[v * 4 + 1] = adv; q.aC[v * 4 + 2] = rot; q.aC[v * 4 + 3] = rspd;
    q.aD[v * 4] = grav; q.aD[v * 4 + 1] = fi; q.aD[v * 4 + 2] = fo; q.aD[v * 4 + 3] = shrink;
  }
  q.dirty = true;
}
function dfxAdd(layer, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, fr, adv, rot, rspd, grav, fi, fo, shrink, ax, ay) {
  if (!layer || layer.used >= layer.max) return; const i = layer.used++; dfxWrite(layer, i, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, fr, adv, rot, rspd, grav, fi, fo, shrink, ax, ay);
}
function dfxEmit(layer, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, fr, adv, rot, rspd, grav, fi, fo, shrink, ax, ay) {
  if (!layer) return; const i = layer.cur; layer.cur = (i + 1) % layer.max; dfxWrite(layer, i, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, fr, adv, rot, rspd, grav, fi, fo, shrink, ax, ay);
}
function dfxBeamGeo(max, dyn) {
  const nV = max * 4, idx = new Uint16Array(max * 6);
  const pos = new Float32Array(nV * 3), p0 = new Float32Array(nV * 3), p1 = new Float32Array(nV * 3), cor = new Float32Array(nV * 2);
  const aA = new Float32Array(nV * 4), aB = new Float32Array(nV * 4), aC = new Float32Array(nV * 4), aD = new Float32Array(nV * 4);
  const cx = [0, 0, 1, 1], cy = [-1, 1, 1, -1];
  for (let i = 0; i < max; i++) {
    const b = i * 4, j = i * 6;
    for (let v = 0; v < 4; v++) { cor[(b + v) * 2] = cx[v]; cor[(b + v) * 2 + 1] = cy[v]; }
    idx[j] = b; idx[j + 1] = b + 1; idx[j + 2] = b + 2; idx[j + 3] = b; idx[j + 4] = b + 2; idx[j + 5] = b + 3;
  }
  const g = new THREE.BufferGeometry(), use = dyn ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage;
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aP0", new THREE.BufferAttribute(p0, 3).setUsage(use));
  g.setAttribute("aP1", new THREE.BufferAttribute(p1, 3).setUsage(use));
  g.setAttribute("aCorner", new THREE.BufferAttribute(cor, 2));
  g.setAttribute("aA", new THREE.BufferAttribute(aA, 4).setUsage(use));
  g.setAttribute("aB", new THREE.BufferAttribute(aB, 4).setUsage(use));
  g.setAttribute("aC", new THREE.BufferAttribute(aC, 4).setUsage(use));
  g.setAttribute("aD", new THREE.BufferAttribute(aD, 4).setUsage(use));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.userData.dfxOwn = 1;
  return { g: g, p0: p0, p1: p1, aA: aA, aB: aB, aC: aC, aD: aD, max: max, used: 0, dyn: !!dyn, cur: 0, dirty: false };
}
function dfxBeamFlush(layer) {
  const q = layer.q; if (!q.dirty) return; q.dirty = false;
  q.g.setDrawRange(0, (layer.dyn ? layer.max : layer.used) * 6);
  const at = q.g.attributes; at.aP0.needsUpdate = true; at.aP1.needsUpdate = true; at.aA.needsUpdate = true; at.aB.needsUpdate = true; at.aC.needsUpdate = true; at.aD.needsUpdate = true;
}
function dfxBeamLayer(fx, tex, blend, max, dyn) {
  const q = dfxBeamGeo(max, dyn), mat = dfxBeamMat(tex, blend), mesh = new THREE.Mesh(q.g, mat);
  mesh.frustumCulled = false; mesh.raycast = function () {}; mesh.renderOrder = 6;
  if (dyn) q.g.setDrawRange(0, max * 6); else q.g.setDrawRange(0, 0);
  scene.add(mesh); const layer = { tex: tex, mat: mat, mesh: mesh, q: q, max: max, used: 0, dyn: !!dyn, cur: 0, beam: true }; fx.layers.push(layer); return layer;
}
function dfxBeamW(layer, i, x0, y0, z0, x1, y1, z1, birth, life, width, alpha, r, g, b, uRep, wob, wf, fi, fo) {
  const q = layer.q;
  for (let v = i * 4, e = v + 4; v < e; v++) {
    q.p0[v * 3] = x0; q.p0[v * 3 + 1] = y0; q.p0[v * 3 + 2] = z0;
    q.p1[v * 3] = x1; q.p1[v * 3 + 1] = y1; q.p1[v * 3 + 2] = z1;
    q.aA[v * 4] = birth; q.aA[v * 4 + 1] = life; q.aA[v * 4 + 2] = width; q.aA[v * 4 + 3] = alpha;
    q.aB[v * 4] = r; q.aB[v * 4 + 1] = g; q.aB[v * 4 + 2] = b; q.aB[v * 4 + 3] = 1;
    q.aC[v * 4] = uRep || 1; q.aC[v * 4 + 1] = wob || 0; q.aC[v * 4 + 2] = wf || 0; q.aC[v * 4 + 3] = 0;
    q.aD[v * 4] = fi == null ? 0.08 : fi; q.aD[v * 4 + 1] = fo == null ? 0.65 : fo;
  }
  q.dirty = true;
}
function dfxBeamAdd(layer, x0, y0, z0, x1, y1, z1, birth, life, width, alpha, r, g, b, uRep, wob, wf, fi, fo) {
  if (!layer || layer.used >= layer.max) return; const i = layer.used++; dfxBeamW(layer, i, x0, y0, z0, x1, y1, z1, birth, life, width, alpha, r, g, b, uRep, wob, wf, fi, fo);
}
function dfxBeamEmit(layer, x0, y0, z0, x1, y1, z1, birth, life, width, alpha, r, g, b, uRep, wob, wf, fi, fo) {
  if (!layer) return; const i = layer.cur; layer.cur = (i + 1) % layer.max; dfxBeamW(layer, i, x0, y0, z0, x1, y1, z1, birth, life, width, alpha, r, g, b, uRep, wob, wf, fi, fo);
}
function dfxBeamSet(layer, i, x0, y0, z0, x1, y1, z1, birth, life, width, alpha, r, g, b, uRep, wob, wf, fi, fo) { if (layer) dfxBeamW(layer, i, x0, y0, z0, x1, y1, z1, birth, life, width, alpha, r, g, b, uRep, wob, wf, fi, fo); }
function dfxNew(ttl, cx, cy, cz) {
  const fx = { __dfx: 1, age: 0, ttl: ttl || 1, cx: cx || 0, cy: cy || 0, cz: cz || 0, layers: [], objs: [], doneFns: null, tick: null, hidden: false };
  dfxLive.push(fx); return fx;
}
function dfxDone(fx) {
  if (!fx || fx.__dead) return; fx.__dead = 1;
  for (let i = 0; i < fx.layers.length; i++) { const L = fx.layers[i]; try { scene.remove(L.mesh); L.q.g.dispose(); } catch (e) {} }
  if (fx.doneFns) { for (let i = 0; i < fx.doneFns.length; i++) { try { fx.doneFns[i](); } catch (e) {} } }
  for (let i = 0; i < fx.objs.length; i++) { try { scene.remove(fx.objs[i]); } catch (e) {} }
  fx.layers.length = 0; fx.objs.length = 0; fx.doneFns = null; fx.tick = null;
}
function dfxEnd(h) { if (!h) return; const fx = h.fx || h; if (!fx || !fx.__dfx) return; const i = dfxLive.indexOf(fx); if (i >= 0) dfxLive.splice(i, 1); dfxDone(fx); }
function dfxStep(dt) {
  if (!(dt > 0)) dt = 0.016; dfxU.value += dt;
  const cam = typeof camera !== "undefined" ? camera : null;
  for (let i = dfxLive.length - 1; i >= 0; i--) {
    const fx = dfxLive[i]; fx.age += dt;
    if (fx.tick) { try { fx.tick(dt, fx.age); } catch (e) { dfxErr(e); } }
    if (fx.centerObj) { const o = fx.centerObj; fx.cx = o.position.x; fx.cy = o.position.y; fx.cz = o.position.z; }
    let far = false; if (cam) { const dx = fx.cx - cam.position.x, dy = fx.cy - cam.position.y, dz = fx.cz - cam.position.z; far = dx * dx + dy * dy + dz * dz > DFX_FAR2; }
    for (let j = 0; j < fx.layers.length; j++) { const L = fx.layers[j]; if (L.q.dirty) { if (L.beam) dfxBeamFlush(L); else dfxFlush(L); } L.mesh.visible = !far && !fx.hidden; }
    if (fx.age >= fx.ttl) { dfxDone(fx); dfxLive.splice(i, 1); }
  }
}
function dfxTick(dt) { dfxStep(dt); }
function dfxReset() { for (let i = dfxLive.length - 1; i >= 0; i--) { try { dfxDone(dfxLive[i]); } catch (e) {} } dfxLive.length = 0; }
function dfxHandle(fx) { return { fx: fx, end: function () { dfxEnd(this); } }; }
function dfxWarm() { dfxWarmTex(); }
window.dfxReady = dfxReady; window.dfxWarmTex = dfxWarmTex; window.dfxResetAll = dfxReset;
function dfxStepWarm() { dfxReset(); }
function dfxCard(layer, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, rot, rspd, grav, fi, fo, shrink, ax, ay, adv, fr) {
  if (!layer || layer.used >= layer.max) return; dfxWrite(layer, layer.used++, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, fr || 0, adv || 0, rot || 0, rspd || 0, grav || 0, fi == null ? 0.06 : fi, fo == null ? 0.7 : fo, shrink == null ? 0.3 : shrink, ax || 1, ay || 1);
}
function dfxCardEmit(layer, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, rot, rspd, grav, fi, fo, shrink, ax, ay, adv, fr) {
  if (!layer) return; dfxEmit(layer, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, fr || 0, adv || 0, rot || 0, rspd || 0, grav || 0, fi == null ? 0.06 : fi, fo == null ? 0.7 : fo, shrink == null ? 0.3 : shrink, ax || 1, ay || 1);
}
function dfxGroundAdd(layer, x, y, z, birth, life, s0, s1, r, g, b, a, fi, fo, shrink, rot) {
  if (!layer || layer.used >= layer.max) return; dfxWrite(layer, layer.used++, x, y, z, 0, 0, 0, birth, life, s0, s1, r, g, b, a, 0, 0, rot || 0, 0, 0, fi == null ? 0.1 : fi, fo == null ? 0.35 : fo, shrink == null ? 0 : shrink, 1, 1);
}
function dfxKunaiGeoNew() {
  return dfxGeom("kunai", function () { const g = new THREE.BufferGeometry();
    const v = [0, 0.22, 0, 0.05, 0.02, 0.018, -0.05, 0.02, 0.018, 0, -0.06, 0, 0, 0.22, 0, -0.05, 0.02, -0.018, 0.05, 0.02, -0.018, 0, -0.06, 0];
    const idx = [0, 1, 2, 0, 2, 3, 0, 3, 1, 1, 3, 2, 4, 5, 6, 4, 7, 5, 4, 6, 7, 5, 7, 6];
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.shared = 1; return g; });
}
function jfxKunaiGeo() { return dfxKunaiGeoNew(); }
// Kunai: large steel-blue blade with a bright outer edge, dark fuller, wrapped grip and pommel ring.
function jfxKunai() { const grp = new THREE.Group(), geo = dfxKunaiGeoNew();
  const edge = new THREE.Mesh(geo, dfxMeshMat(null, "add", 0xd2edff, 0.92, false)); edge.scale.set(1.6, 1.54, 1.42); edge.position.y = 0.08; edge.raycast = function () {};
  const body = new THREE.Mesh(geo, dfxSolid(0x6f9bc4)); body.scale.set(1.52, 1.44, 1.3); body.position.y = 0.08; body.position.z = 0.01; body.raycast = function () {};
  const fuller = new THREE.Mesh(geo, dfxSolid(0x38597a)); fuller.scale.set(1.16, 1.08, 1.12); fuller.position.y = 0.075; fuller.position.z = 0.02; fuller.raycast = function () {};
  const shine = new THREE.Mesh(geo, dfxMeshMat(null, "add", 0xeaf8ff, 0.9, false)); shine.scale.set(0.32, 1.04, 0.3); shine.position.y = 0.09; shine.position.z = 0.028; shine.raycast = function () {};
  const boxG = dfxGeom("b2box", function () { return new THREE.BoxGeometry(1, 1, 1); });
  const grip = new THREE.Mesh(boxG, dfxSolid(0x17222f)); grip.scale.set(0.05, 0.16, 0.05); grip.position.y = -0.16; grip.raycast = function () {};
  const wrap1 = new THREE.Mesh(boxG, dfxSolid(0x4f7694)); wrap1.scale.set(0.058, 0.032, 0.058); wrap1.position.y = -0.125; wrap1.raycast = function () {};
  const wrap2 = wrap1.clone(); wrap2.position.y = -0.185; grp.add(wrap2);
  const guard = new THREE.Mesh(boxG, dfxSolid(0x8fb2cf)); guard.scale.set(0.16, 0.022, 0.07); guard.position.y = -0.088; guard.raycast = function () {};
  const ring = new THREE.Mesh(dfxGeom("b2torus", function () { return new THREE.TorusGeometry(1, 0.22, 6, 14); }), dfxSolid(0x93b6d4)); ring.scale.setScalar(0.048); ring.position.y = -0.265; ring.rotation.x = Math.PI / 2; ring.raycast = function () {};
  const glow = dfxSprite("magic5", 0xbfe2ff, 0.4, 0.7); glow.position.y = 0.08; glow.scale.set(0.62, 0.96, 1);
  grp.add(edge, body, fuller, shine, grip, wrap1, guard, ring, glow); grp.userData.baseScale = 2.75; grp.scale.setScalar(2.75); return grp; }
// Cloudburst: soft rounded cloud of real vapor textures in a 3D shell + inner billow + ground light.
function jfxCbProj() { try {
  const fx = dfxNew(1e9, 0, 0, 0), root = new THREE.Group(); fx.objs.push(root); fx.centerObj = root;
  const core = new THREE.Mesh(dfxGeom("sph", function () { return new THREE.SphereGeometry(1, 14, 10); }), dfxSolid(0xf2fbff)); core.scale.setScalar(0.115); core.raycast = function () {}; root.add(core);
  const gl = dfxSprite("magic5", 0xbfe8ff, 0.85, 0.82); root.add(gl);
  const tr = dfxLayer(fx, "trace1", "add", "bill", 64, true), pf = dfxLayer(fx, "vapor2", "norm", "bill", 40, true); fx._ne = 0;
  fx.tick = function (dt, age) { if (!root.parent) return; fx._ne -= dt; if (fx._ne > 0) return; fx._ne = 0.028;
    const p = root.position, s = dfxU.value, a = age * 19;
    dfxCardEmit(tr, p.x, p.y, p.z, (dfxRnd(a) - 0.5) * 0.35, 0.12, (dfxRnd(a + 7) - 0.5) * 0.35, s, 0.3, 0.2, 0.06, 0.85, 0.95, 1, 0.55, dfxRnd(a + 3) * 6.3, 2.4, 0, 0.05, 0.45, 0.35, 1, 1);
    dfxCardEmit(pf, p.x, p.y, p.z, (dfxRnd(a + 11) - 0.5) * 0.25, 0.18, (dfxRnd(a + 17) - 0.5) * 0.25, s, 0.38, 0.22, 0.62, 0.84, 0.93, 1.0, 0.42, dfxRnd(a + 5) * 6.3, 0.9, 0, 0.08, 0.5, 0.3, 1, 1); };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function jfxCbPop(p) { try { p = dfxPP(p); const T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y - 1.4), cx = p.x, cy = p.y, cz = p.z, fx = dfxNew(0.7, cx, cy, cz);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 28, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 10, false), gl = dfxLayer(fx, "magic5", "add", "bill", 14, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  for (let i = 0; i < 10; i++) { const a = dfxRnd(i * 3.1) * 6.3, r = 0.15 + dfxRnd(i * 1.7) * 0.35; dfxCard(vp, cx + Math.cos(a) * r, cy + (dfxRnd(i + 2) - 0.3) * 0.4, cz + Math.sin(a) * r, Math.cos(a) * 1.7, 0.8 + dfxRnd(i * 2.3), Math.sin(a) * 1.7, T0, 0.48 + dfxRnd(i) * 0.2, 0.35, 1.15, 0.84, 0.93, 1.0, 0.5, dfxRnd(i * 5) * 6.3, 1.2, 0, 0.05, 0.45, 0.35, 1, 1); }
  for (let i = 0; i < 4; i++) { const a = dfxRnd(i + 21) * 6.3; dfxCard(sm, cx + Math.cos(a) * 0.25, cy, cz + Math.sin(a) * 0.25, Math.cos(a) * 0.5, 0.5, Math.sin(a) * 0.5, T0 + i * 0.03, 0.5, 0.5, 1.35, 0.82, 0.92, 1, 0.55, dfxRnd(i + 8) * 6.3, 0.6, 0, 0.05, 0.45, 0.35, 1, 1, 15, 0); }
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 4.3) * 6.3; dfxCard(gl, cx, cy, cz, Math.cos(a) * 1.5, 0.4, Math.sin(a) * 1.5, T0 + i * 0.012, 0.3, 0.35, 0.9, 0.72, 0.9, 1, 0.7, dfxRnd(i * 9) * 6.3, 2.5, 0, 0.04, 0.4, 0.4, 1, 1); }
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, 0.65, 1.2, 4.0, 0.55, 0.78, 1.0, 0.45, 0.08, 0.3, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function jfxCbCloud(p, r, seconds) { try { p = dfxPP(p); const R = r || 3.04, ttl = Math.max(0.8, seconds || 4.25), T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y - 1.2), cx = p.x, cy = p.y + R * 0.18, cz = p.z;
  const fx = dfxNew(ttl, cx, cy, cz);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 44, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 16, false), gw = dfxLayer(fx, "magic5", "add", "bill", 14, false), grn = dfxLayer(fx, "vapor2", "norm", "ground", 6, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  for (let i = 0; i < 28; i++) { const a = dfxRnd(i * 2.7) * 6.3, el = (dfxRnd(i * 1.9 + 3) - 0.5) * 2.0, rr = R * (0.12 + dfxRnd(i * 3.3 + 7) * 0.58), vx = Math.cos(a) * (0.08 + dfxRnd(i) * 0.14), vv = 0.05 + dfxRnd(i * 5.7) * 0.12, vz = Math.sin(a) * (0.08 + dfxRnd(i) * 0.14);
    const tex = i % 4; const L = tex === 0 ? vp : vp;
    dfxCard(L, cx + Math.cos(a) * Math.cos(el) * rr, cy + Math.sin(el) * rr * 0.6, cz + Math.sin(a) * Math.cos(el) * rr, vx, vv, vz, T0 + dfxRnd(i * 7.1) * 0.22, ttl * (0.9 + dfxRnd(i * 9) * 0.08), R * (0.86 + dfxRnd(i * 11) * 0.42), R * (1.05 + dfxRnd(i * 13) * 0.5), 0.86 + dfxRnd(i * 17) * 0.09, 0.92 + dfxRnd(i * 19) * 0.06, 0.99, 0.6, dfxRnd(i * 23) * 6.3, (dfxRnd(i * 29) - 0.5) * 0.25, 0, 0.18, 0.82, 0.28, 1, 1); }
  for (let i = 0; i < 9; i++) { const a = dfxRnd(i * 4.1 + 50) * 6.3, rr = R * (0.05 + dfxRnd(i + 60) * 0.32);
    dfxCard(sm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 70) - 0.35) * R * 0.5, cz + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.16, Math.sin(a) * 0.15, T0 + 0.05 + i * 0.07, Math.min(1.4, ttl * 0.55), R * 0.9, R * 1.5, 0.86, 0.93, 1, 0.56, dfxRnd(i + 80) * 6.3, 0.18, 0, 0.12, 0.6, 0.35, 1, 1, 15, 0); }
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 6.7 + 90) * 6.3, rr = R * 0.28 * dfxRnd(i + 95); dfxCard(gw, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 99) - 0.5) * R * 0.25, cz + Math.sin(a) * rr, 0, 0.05, 0, T0 + dfxRnd(i + 3) * 0.2, ttl * 0.95, R * 0.9, R * 1.25, 0.75, 0.88, 1.0, 0.12, dfxRnd(i + 5) * 6.3, 0.4, 0, 0.25, 0.8, 0.25, 1, 1); }
  dfxCard(grn, cx, gy + 0.035, cz, 0, 0, 0, T0, ttl, R * 1.15, R * 1.4, 0.35, 0.42, 0.5, 0.12, 0, 0, 0, 0.25, 0.8, 0.2, 1, 1, 0, 0);
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, ttl, R * 0.95, R * 1.9, 0.58, 0.78, 1.0, 0.3, 0.2, 0.82, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Updraft: short upward gust of real dust/vapor with faint straight wind wisps; no curls or spirals.
function jfxUpdraft(p) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, cx = p.x, cy = gy, cz = p.z, fx = dfxNew(0.82, cx, cy, cz);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 30, false), du = dfxLayer(fx, "vapor3", "norm", "bill", 18, false), bm = dfxBeamLayer(fx, "trace1", "add", 4, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.3 + dfxRnd(i * 2.1) * 0.5, r = 0.12 + dfxRnd(i * 1.3) * 0.4, up = 1.35 + dfxRnd(i * 3.7) * 1.15;
    dfxCard(vp, cx + Math.cos(a) * r, gy + 0.14 + dfxRnd(i) * 0.2, cz + Math.sin(a) * r, Math.cos(a) * 0.16, up, Math.sin(a) * 0.16, T0 + dfxRnd(i * 7) * 0.09, 0.38 + dfxRnd(i * 9) * 0.22, 0.36, 1.05, 0.8, 0.78, 0.72, 0.3, dfxRnd(i * 11) * 6.3, 0.5 + dfxRnd(i) * 0.5, 0, 0.06, 0.52, 0.42, 1, 1.25);
    if (i < 11) dfxCard(du, cx + Math.cos(a) * (r + 0.05), gy + 0.25 + dfxRnd(i * 5) * 0.3, cz + Math.sin(a) * (r + 0.05), Math.cos(a) * 0.12, up * 1.15, Math.sin(a) * 0.12, T0 + dfxRnd(i * 4) * 0.1, 0.32 + dfxRnd(i * 6) * 0.18, 0.3, 0.78, 0.86, 0.86, 0.82, 0.2, dfxRnd(i * 13) * 6.3, 0.6, 0, 0.06, 0.5, 0.45, 1, 1.1); }
  dfxBeamAdd(bm, cx, gy + 0.06, cz, cx + 0.03, gy + 1.9, cz, T0 + 0.01, 0.36, 0.26, 0.36, 0.86, 0.94, 1.0, 1, 0.015, 24, 0.06, 0.45);
  dfxBeamAdd(bm, cx + 0.26, gy + 0.05, cz - 0.14, cx + 0.16, gy + 1.55, cz - 0.09, T0 + 0.05, 0.3, 0.14, 0.22, 0.82, 0.9, 1.0, 1, 0.015, 27, 0.06, 0.45);
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, 0.55, 0.5, 1.5, 0.62, 0.68, 0.66, 0.16, 0.08, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Tailwind windup: small low dust puffs pushed back from the feet, no loops or spirals.
function jfxTailwindWindup(p, seconds) { try { p = dfxPP(p); const life = Math.max(0.3, seconds || 0.8), T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y - 1), fx = dfxNew(life, p.x, p.y, p.z);
  const du = dfxLayer(fx, "vapor2", "norm", "bill", 36, true), vp = dfxLayer(fx, "vapor2", "norm", "bill", 28, true), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, life, 0.5, 1.5, 0.6, 0.72, 0.74, 0.15, 0.14, 0.6, 0);
  fx._ne = 0; fx.tick = function (dt, age) { fx._ne -= dt; if (fx._ne > 0) return; fx._ne = 0.06; const s = dfxU.value;
    for (let k = 0; k < 2; k++) { const an = k * Math.PI + 0.6, x = p.x + Math.cos(an) * 0.32, z = p.z + Math.sin(an) * 0.32;
      dfxCardEmit(du, x, gy + 0.12, z, -Math.cos(an) * 0.35, 0.45 + dfxRnd(age * 7 + k) * 0.4, -Math.sin(an) * 0.35, s, 0.42, 0.28, 0.78, 0.78, 0.8, 0.82, 0.24, an, 0.8, 0, 0.1, 0.55, 0.4, 1, 1);
      dfxCardEmit(vp, x, gy + 0.3, z, -Math.cos(an) * 0.25, 0.6, -Math.sin(an) * 0.25, s, 0.4, 0.24, 0.56, 0.84, 0.9, 0.95, 0.24, an + 1, 1.0, 0, 0.1, 0.55, 0.4, 1, 1.3); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Tailwind dash: one thin straight wind streak + soft dust trail; no loops, curls or ground spirals.
function jfxTailwindDash(a, b) { try { a = dfxPP(a); b = dfxPP(b); const T0 = dfxU.value, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.max(0.5, Math.hypot(dx, dy, dz)), ux = dx / len, uy = dy / len, uz = dz / len, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, mz = (a.z + b.z) / 2;
  const fx = dfxNew(0.62, mx, my - 0.3, mz); const bm = dfxBeamLayer(fx, "trace1", "add", 6, false), du = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), vp = dfxLayer(fx, "vapor3", "norm", "bill", 18, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  const px = -uz, pz = ux, pl = Math.hypot(px, pz) || 1;
  dfxBeamAdd(bm, a.x, a.y, a.z, b.x, b.y, b.z, T0 + 0.01, 0.42, 0.46, 0.95, 0.86, 0.95, 1.0, 1, 0.01, 26, 0.06, 0.45);
  dfxBeamAdd(bm, a.x, a.y + 0.14, a.z, b.x, b.y + 0.14, b.z, T0 + 0.012, 0.38, 0.16, 0.55, 0.86, 0.95, 1.0, 1, 0.01, 29, 0.06, 0.45);
  dfxBeamAdd(bm, a.x, a.y - 0.2, a.z, b.x, b.y - 0.2, b.z, T0 + 0.016, 0.34, 0.1, 0.35, 0.88, 0.96, 1.0, 1, 0.01, 31, 0.06, 0.45);
  for (let i = 0; i < 18; i++) { const t = 0.04 + (i / 18) * 0.92, ox = (px / pl) * (dfxRnd(i * 5.1) - 0.5) * 0.55, oz = (pz / pl) * (dfxRnd(i * 5.1) - 0.5) * 0.55, oy = -0.62 + dfxRnd(i * 7.7) * 0.45;
    dfxCard(du, a.x + dx * t + ox, a.y + dy * t + oy, a.z + dz * t + oz, -ux * 0.45 + (dfxRnd(i * 3.1) - 0.5) * 0.45, 0.26 + dfxRnd(i * 2.3) * 0.3, -uz * 0.45 + (dfxRnd(i * 3.7) - 0.5) * 0.45, T0 + t * 0.08, 0.36 + dfxRnd(i) * 0.18, 0.32, 0.85, 0.82, 0.86, 0.9, 0.26, dfxRnd(i * 13) * 6.3, 0.7, 0, 0.09, 0.52, 0.45, 1, 1.2);
    if (i % 2 === 0) dfxCard(vp, a.x + dx * t + ox * 0.7, a.y + dy * t + oy + 0.12, a.z + dz * t + oz * 0.7, -ux * 0.4, 0.22, -uz * 0.4, T0 + t * 0.08 + 0.01, 0.3, 0.26, 0.68, 0.88, 0.9, 0.92, 0.18, dfxRnd(i * 17) * 6.3, 0.7, 0, 0.09, 0.5, 0.45, 1, 1.15); }
  const g1 = dfxGY(a.x, a.z, a.y - 0.9), g2 = dfxGY(b.x, b.z, b.y - 0.9);
  dfxGroundAdd(gr, a.x, g1 + 0.04, a.z, T0, 0.48, 0.4, 1.1, 0.62, 0.7, 0.72, 0.12, 0.1, 0.4, 0); dfxGroundAdd(gr, b.x, g2 + 0.04, b.z, T0, 0.48, 0.45, 1.2, 0.62, 0.7, 0.72, 0.12, 0.1, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Blade Storm: white-silver kunai in a hovering fan; each throw is a kunai with a bright wind trail + impact flash.
function jfxBladeFan(p, n, seconds) { try { p = dfxPP(p); const N = Math.max(1, n || 5), ttl = Math.max(1, seconds || 1e9), T0 = dfxU.value, root = new THREE.Group(); root.position.set(p.x, p.y, p.z); scene.add(root);
  const fx = dfxNew(ttl, p.x, p.y, p.z); fx.objs.push(root); fx.centerObj = root; const ks = [];
  for (let i = 0; i < N; i++) { const k = jfxKunai(), t = N === 1 ? 0.5 : i / (N - 1), a = (t - 0.5) * 1.55; k.position.set(Math.sin(a) * 2.25, Math.cos(a * 0.8) * 1.12, 0); k.rotation.z = -a * 0.7; k.visible = false; k.userData.born = i * 0.11; root.add(k); ks.push(k); }
  const tw = dfxLayer(fx, "magic5", "add", "bill", 16, false);
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 4.4 + 2) * 6.3; dfxCard(tw, p.x + Math.cos(a) * 0.8, p.y + (dfxRnd(i) - 0.4) * 0.65, p.z + Math.sin(a) * 0.8, -Math.sin(a) * 0.3, 0.12, Math.cos(a) * 0.3, T0 + i * 0.12, 1.4, 0.18, 0.34, 0.72, 0.86, 1, 0.34, dfxRnd(i * 5) * 6.3, 0.9, 0, 0.15, 0.65, 0.35, 1, 1); }
  fx.tick = function (dt, age) { try { if (typeof camera !== "undefined" && camera) root.lookAt(camera.position); } catch (e) {} for (let i = 0; i < ks.length; i++) { const kk = ks[i], born = kk.userData.born; if (kk.userData.gone) { kk.visible = false; continue; } if (age >= born) { kk.visible = true; kk.scale.setScalar((kk.userData.baseScale || 1) * (0.01 + 0.99 * Math.min(1, (age - born) / 0.18))); kk.position.y = Math.cos(kk.rotation.z * 0.8) * 1.12 + Math.sin(dfxU.value * 2.2 + born * 8) * 0.06; } } };
  const h = dfxHandle(fx); h.setCount = function (left) { for (let i = 0; i < ks.length; i++) if (i >= left) { ks[i].userData.gone = 1; ks[i].visible = false; } }; h.kunai = ks; return h;
 } catch (e) { dfxErr(e); return null; } }
// Blade Storm throw: large steel-blue kunai with bright edge and a wide pale wind trail + impact flash.
function jfxBladeThrow(o, t) { try { o = dfxPP(o); t = dfxPP(t); const T0 = dfxU.value, dx = t.x - o.x, dy = t.y - o.y, dz = t.z - o.z, len = Math.max(0.3, Math.hypot(dx, dy, dz)), ux = dx / len, uy = dy / len, uz = dz / len, fly = Math.min(0.16, len / 90), ttl = fly + 0.62, gy = dfxGY(t.x, t.z, t.y - 1);
  const fx = dfxNew(ttl, (o.x + t.x) / 2, (o.y + t.y) / 2, (o.z + t.z) / 2), k = jfxKunai(); k.position.set(o.x, o.y, o.z); k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(ux, uy, uz)); k.scale.setScalar(3.6); scene.add(k); fx.objs.push(k);
  const bm = dfxBeamLayer(fx, "trace1", "add", 6, false), gl = dfxLayer(fx, "magic5", "add", "bill", 24, false), sp = dfxLayer(fx, "spark1", "add", "bill", 14, false), st = dfxLayer(fx, "star3", "add", "bill", 8, false), fl = dfxLayer(fx, "flare1", "add", "bill", 6, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  dfxBeamAdd(bm, o.x, o.y, o.z, t.x, t.y, t.z, T0 + 0.012, 0.44, 0.56, 1.0, 0.72, 0.87, 1.0, 1, 0.015, 22, 0.04, 0.42);
  dfxBeamAdd(bm, o.x, o.y, o.z, t.x, t.y, t.z, T0 + 0.02, 0.38, 0.24, 0.85, 0.9, 0.96, 1.0, 1, 0.02, 26, 0.04, 0.42);
  for (let i = 0; i < 14; i++) { const kk = 0.06 + (i / 14) * 0.88, x = o.x + dx * kk, y = o.y + dy * kk + (dfxRnd(i * 3.7) - 0.5) * 0.32, z = o.z + dz * kk + (dfxRnd(i * 5.1) - 0.5) * 0.32;
    dfxCard(gl, x, y, z, ux * 1.2, 0.15, uz * 1.2, T0 + 0.02 + kk * 0.1, 0.28 + dfxRnd(i) * 0.12, 0.3, 0.72, 0.66, 0.84, 1.0, 0.42, dfxRnd(i * 7) * 6.3, 1.8, 0, 0.08, 0.45, 0.5, 1, 1.5); }
  dfxCard(fl, t.x, t.y, t.z, 0, 0, 0, T0 + fly, 0.32, 0.5, 2.0, 0.86, 0.95, 1.0, 0.95, 0, 1.0, 0, 0.04, 0.35, 0.4, 1, 1);
  dfxCard(st, t.x, t.y, t.z, 0, 0, 0, T0 + fly, 0.36, 0.45, 2.1, 0.78, 0.9, 1.0, 0.92, dfxRnd(5) * 6.3, 1.9, 0, 0.04, 0.35, 0.45, 1, 1);
  for (let i = 0; i < 12; i++) { const a = dfxRnd(i * 3.3 + 4) * 6.3, b = (dfxRnd(i * 5.1 + 2) - 0.5) * 2.2, v = 2.4 + dfxRnd(i) * 2.8; dfxCard(sp, t.x, t.y, t.z, Math.cos(a) * v, Math.sin(b) * v + 1, Math.sin(a) * v, T0 + fly, 0.3 + dfxRnd(i) * 0.14, 0.18, 0.06, 0.68, 0.86, 1.0, 0.9, dfxRnd(i * 7) * 6.3, 3.2, 0, 0.04, 0.4, 0.4, 1, 1.6); }
  dfxGroundAdd(gr, t.x, gy + 0.04, t.z, T0 + fly, 0.48, 0.65, 1.9, 0.6, 0.78, 1.0, 0.45, 0.05, 0.3, 0);
  fx.tick = function (dt, age) { const kk = Math.min(1, age / fly); k.position.set(o.x + dx * kk, o.y + dy * kk, o.z + dz * kk); k.rotateY(dt * 20); if (age > fly) k.visible = false; };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Reyna shared shell shader (Dismiss ghost outline + Empress body glow).
var DFX_GHOST_VS = "uniform float uT,uInflate;varying vec3 vN,vV,vP,vW;varying vec2 vUv;\n#include <skinning_pars_vertex>\nvoid main(){vUv=uv;vP=position;vec3 objectNormal=vec3(normal);vec3 transformed=vec3(position);\n#ifdef USE_SKINNING\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>\n#endif\ntransformed+=objectNormal*uInflate;vec4 w=modelMatrix*vec4(transformed,1.0);vW=w.xyz;vec4 mv=viewMatrix*w;vV=-mv.xyz;vN=normalMatrix*objectNormal;gl_Position=projectionMatrix*mv;}";
var DFX_GHOST_FS = "uniform float uT;uniform vec3 uCol;uniform float uA;varying vec3 vN,vV,vP,vW;varying vec2 vUv;float dh(vec3 p){p=fract(p*0.3183099+vec3(0.11,0.23,0.37));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float dn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}float dfbm(vec3 p){float n=0.0;float a=0.55;for(int i=0;i<3;i++){n+=a*dn(p);p=p*2.11+vec3(5.1,1.7,9.2);a*=0.5;}return n;}void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.35);float n=dfbm(vec3(vW.x*3.0,vW.y*2.4-uT*2.8,vW.z*3.0));vec3 c=mix(uCol*0.35,uCol,f)*(0.7+0.65*n);c+=vec3(1.0,0.78,1.0)*f*f*0.7;float a=(0.2+0.8*f+0.24*n*f)*uA;if(a<0.004)discard;gl_FragColor=vec4(c,min(a,1.0));}";
function dfxGhostMat(kind) {
  const key = "_ghost" + kind; if (dfxMatCache[key]) return dfxMatCache[key];
  const col = kind === "aura" ? 0xb43cff : 0x9d3cff;
  const m = new THREE.ShaderMaterial({ uniforms: { uT: dfxU, uInflate: { value: 0.05 }, uCol: { value: new THREE.Color(col) }, uA: { value: 0.95 } }, vertexShader: DFX_GHOST_VS, fragmentShader: DFX_GHOST_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  m.userData.dfxShared = 1; dfxMatCache[key] = m; return m;
}
function dfxShell(obj, mat, flag) {
  const ovs = [];
  try { obj.traverse(function (s) { if (!s.isMesh || !s.geometry || s.userData[flag] || s.userData.dfxOv) return; let o;
    if (s.isSkinnedMesh && s.skeleton && s.bindMatrix && s.parent) { o = new THREE.SkinnedMesh(s.geometry, mat); o.bind(s.skeleton, s.bindMatrix); o.frustumCulled = false; s.parent.add(o); }
    else { o = new THREE.Mesh(s.geometry, mat); s.add(o); }
    if (s.morphTargetInfluences && o.morphTargetInfluences) for (let i = 0; i < s.morphTargetInfluences.length; i++) o.morphTargetInfluences[i] = s.morphTargetInfluences[i];
    o.userData[flag] = 1; o.userData.dfxOv = 1; o.renderOrder = 3; o.raycast = function () {}; ovs.push([s, o]); }); } catch (e) {}
  return ovs;
}
function dfxShellRm(ovs) { for (let i = 0; i < ovs.length; i++) { const s = ovs[i][0], o = ovs[i][1]; try { (o.isSkinnedMesh ? o.parent : s).remove(o); } catch (e) {} } }
// Soul orb: hot magenta core, dark violet turning smoke, rising wisps and a ground glow under it.
function reySoul(p, ttl) { try { p = dfxPP(p); const life = ttl || 3, T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), cx = p.x, cy = p.y + 1.2, cz = p.z;
  const fx = dfxNew(life, cx, cy, cz); const gl = dfxLayer(fx, "light1", "add", "bill", 8, false), m5 = dfxLayer(fx, "magic5", "add", "bill", 8, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 16, false), vp = dfxLayer(fx, "vapor2", "norm", "bill", 56, true), tw = dfxLayer(fx, "twirl1", "add", "bill", 48, true), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0, life, 0.85, 1.05, 1.0, 0.5, 0.95, 0.8, 0, 0, 0, 0.1, 0.8, 0.35, 1, 1);
  dfxCard(m5, cx, cy, cz, 0, 0, 0, T0, life, 0.5, 0.62, 1.0, 0.82, 1.0, 0.9, dfxRnd(ageSafe()) * 6.3, 0.8, 0, 0.08, 0.8, 0.3, 1, 1);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.3; dfxCard(sm, cx + Math.cos(a) * 0.3, cy + (dfxRnd(i + 15) - 0.5) * 0.35, cz + Math.sin(a) * 0.3, -Math.sin(a) * 0.16, 0.16, Math.cos(a) * 0.16, T0 + i * 0.06, Math.min(1.3, life * 0.55), 0.62, 1.0, 0.42, 0.12, 0.6, 0.55, dfxRnd(i * 3) * 6.3, 0.55, 0, 0.15, 0.62, 0.35, 1, 1, 15, 0); }
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, life, 0.9, 2.2, 0.82, 0.25, 0.95, 0.42, 0.15, 0.8, 0);
  fx._ne = 0; fx.tick = function (dt, age) { fx._ne -= dt; if (fx._ne > 0) return; fx._ne = 0.055; const s = dfxU.value, a = age * 2.8;
    for (let k = 0; k < 2; k++) { const an = a + k * 3.14, r = 0.34 + k * 0.08;
      dfxCardEmit(vp, cx + Math.cos(an) * r, cy + ((age * 0.5 + k * 0.5) % 1) * 0.95 - 0.25, cz + Math.sin(an) * r, -Math.sin(an) * 0.7, 0.5, Math.cos(an) * 0.7, s, 0.5, 0.38, 0.85, 0.44, 0.12, 0.64, 0.52, an, 1.6, 0, 0.1, 0.55, 0.35, 1, 1);
      if (k === 0) dfxCardEmit(tw, cx + Math.cos(an) * 0.32, cy + 0.1, cz + Math.sin(an) * 0.32, -Math.sin(an) * 0.9, 0.85, Math.cos(an) * 0.9, s, 0.55, 0.28, 0.52, 0.98, 0.45, 1.0, 0.72, an, 2.8, 0, 0.08, 0.55, 0.4, 0.8, 1.4); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function ageSafe() { return 1; }
// Leer: a floating violet eye with magenta iris rings and a dark pupil, wrapped in dark smoke petals; looks around.
function reyLeerCast(a, b, travel, windup, active) { try { a = dfxPP(a); b = dfxPP(b); const tr = travel || 0.55, wu = windup || 0.4, act = active || 1.6, T0 = dfxU.value, ttl = tr + wu + act + 0.4, gy = dfxGY(b.x, b.z, b.y - 1.2);
  const fx = dfxNew(ttl, b.x, b.y, b.z), eye = new THREE.Group(); scene.add(eye); fx.objs.push(eye); eye.position.set(a.x, a.y, a.z);
  const dark = new THREE.Mesh(dfxGeom("sph", function () { return new THREE.SphereGeometry(1, 22, 14); }), dfxSolid(0x16042a)); dark.scale.setScalar(0.5); dark.raycast = function () {}; eye.add(dark);
  const disc = new THREE.Mesh(dfxGeom("plane1", function () { return new THREE.PlaneGeometry(1, 1); }), dfxMeshMat("light1", "add", 0xd23cff, 0.95, false)); disc.scale.setScalar(1.05); disc.position.z = 0.40; disc.raycast = function () {}; eye.add(disc);
  const ringO = new THREE.Mesh(dfxGeom("torus", function () { return new THREE.TorusGeometry(1, 0.07, 8, 36); }), dfxMeshMat(null, "add", 0xff58ee, 0.95, false)); ringO.scale.setScalar(0.38); ringO.position.z = 0.47; ringO.raycast = function () {}; eye.add(ringO);
  const ringI = new THREE.Mesh(dfxGeom("torus", function () { return new THREE.TorusGeometry(1, 0.05, 8, 32); }), dfxMeshMat(null, "add", 0xffd0ff, 0.9, false)); ringI.scale.setScalar(0.2); ringI.position.z = 0.5; ringI.raycast = function () {}; eye.add(ringI);
  const pupil = new THREE.Mesh(dfxGeom("sph", function () { return new THREE.SphereGeometry(1, 14, 10); }), dfxSolid(0x12021c)); pupil.scale.setScalar(0.16); pupil.position.z = 0.42; pupil.raycast = function () {}; eye.add(pupil);
  const glint = dfxSprite("magic5", 0xffe8ff, 0.95, 0.23); glint.position.set(-0.13, 0.08, 0.55); eye.add(glint);
  const halo = dfxLayer(fx, "light1", "add", "bill", 12, false), vp = dfxLayer(fx, "vapor2", "norm", "bill", 36, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 12, false), tw = dfxLayer(fx, "twirl1", "add", "bill", 20, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  for (let i = 0; i < 8; i++) { const a2 = (i / 8) * 6.3, r = 0.58; dfxCard(vp, b.x + Math.cos(a2) * r, b.y + Math.sin(a2) * r * 0.65, b.z - 0.06, -Math.sin(a2) * 0.22, Math.cos(a2) * 0.18, 0.06, T0 + tr, wu + act + 0.3, 0.52, 0.72, 0.36, 0.08, 0.52, 0.62, a2 + 1.57, 0.7, 0, 0.08, 0.65, 0.35, 0.45, 1.25); }
  for (let i = 0; i < 4; i++) { const a2 = dfxRnd(i * 5.3 + 21) * 6.3; dfxCard(sm, b.x + Math.cos(a2) * 0.42, b.y + Math.sin(a2) * 0.3, b.z - 0.02, -Math.sin(a2) * 0.2, Math.cos(a2) * 0.12, 0.04, T0 + tr + i * 0.04, Math.min(1.5, wu + act), 0.62, 1.05, 0.34, 0.08, 0.52, 0.55, dfxRnd(i * 3 + 4) * 6.3, 0.45, 0, 0.1, 0.62, 0.35, 0.75, 1.15, 15, 0); }
  for (let i = 0; i < 8; i++) { const t = i / 8, a2 = dfxRnd(i * 3.1) * 6.3; dfxCard(tw, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, Math.cos(a2) * 0.4, 0.2, Math.sin(a2) * 0.4, T0 + t * tr * 0.8, 0.36, 0.22, 0.55, 0.5, 0.12, 0.75, 0.72, a2, 3.1, 0, 0.06, 0.5, 0.4, 0.8, 1.4); }
  for (let i = 0; i < 7; i++) { const a2 = dfxRnd(i * 4.4 + 33) * 6.3, r = 0.45 + dfxRnd(i + 9) * 0.2; dfxCard(tw, b.x + Math.cos(a2) * r, b.y + Math.sin(a2) * r * 0.6, b.z + 0.05, -Math.sin(a2) * 0.35, 0.5, Math.cos(a2) * 0.35, T0 + tr + i * 0.07, 0.65, 0.24, 0.55, 0.95, 0.32, 0.98, 0.75, a2, 2.7, 0, 0.1, 0.55, 0.4, 0.8, 1.4); }
  dfxCard(halo, b.x, b.y, b.z, 0, 0, 0, T0 + tr, wu + act + 0.3, 1.6, 1.95, 0.9, 0.22, 0.95, 0.35, 0, 0, 0, 0.1, 0.78, 0.3, 1, 1);
  dfxGroundAdd(gr, b.x, gy + 0.04, b.z, T0 + tr, wu + act + 0.3, 1.3, 2.8, 0.78, 0.22, 0.95, 0.5, 0.1, 0.78, 0);
  let lx = 0, ly = 0, lz = 0, hasLook = false;
  fx.setLookAt = function (v) { if (v && Number.isFinite(v.x)) { lx = v.x; ly = v.y; lz = v.z; hasLook = true; } };
  fx.tick = function (dt, age) { const dep = age >= tr, s = dep ? Math.min(0.82, 0.5 + 0.32 * Math.min(1, (age - tr) / Math.max(0.05, wu))) : (0.42 + 0.16 * Math.min(1, age / tr));
    if (dep) eye.position.set(b.x, b.y + 0.05 * Math.sin(dfxU.value * 2.2), b.z); else { const u = Math.min(1, age / tr); eye.position.set(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u); }
    const pulse = 1 + (dep && age < tr + wu ? 0.08 * Math.sin(age * 25) : 0.03 * Math.sin(age * 8)); eye.scale.setScalar(Math.max(0.06, s * pulse));
    if (hasLook) eye.lookAt(lx, ly, lz); else { const sw = age * 1.25; eye.lookAt(b.x + Math.sin(sw) * 4.2, b.y + Math.sin(sw * 0.7) * 1.1, b.z + 3.6 + Math.cos(sw) * 1.4); }
    gr.mesh.visible = true; };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Devour: magenta tether from the orb to Reyna, streaming wisps, consume burst and ground glow.
function reyDevour(a, b, dur) { try { dur = dur || 3; const T0 = dfxU.value; const av = a && a.isVector3 ? a : (a && a.position ? a.position : { x: 0, y: 0, z: 0 }); const bv0 = b && b.isVector3 ? b : (b && b.position ? b.position : { x: 0, y: 0, z: 0 });
  const ax = av.x || 0, ay = av.y || 0, az = av.z || 0, bx0 = bv0.x || 0, by0 = bv0.y || 0, bz0 = bv0.z || 0, gyA = dfxGY(ax, az, ay - 1.2);
  const fx = dfxNew(dur + 0.35, (ax + bx0) / 2, (ay + by0) / 2, (az + bz0) / 2);
  const bm = dfxBeamLayer(fx, "trace1", "add", 4, true), bm2 = dfxBeamLayer(fx, "trace1", "add", 4, true), vp = dfxLayer(fx, "vapor2", "norm", "bill", 64, true), tw = dfxLayer(fx, "twirl1", "add", "bill", 64, true), gl = dfxLayer(fx, "magic5", "add", "bill", 16, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false), grd = dfxLayer(fx, "light1", "add", "ground", 8, true);
  dfxCard(gl, ax, ay, az, 0, 0, 0, T0, 0.42, 0.45, 1.55, 1.0, 0.72, 1.0, 0.95, 0, 0, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 8; i++) { const a2 = (i / 8) * 6.3, v = 2.1 + dfxRnd(i) * 1.8; dfxCard(tw, ax + Math.cos(a2) * 0.18, ay + Math.sin(a2) * 0.12, az + Math.sin(a2) * 0.18 * 0.4, Math.cos(a2) * v, Math.sin(a2) * v * 0.7, Math.sin(a2) * v * 0.4, T0, 0.42 + dfxRnd(i * 3) * 0.18, 0.26, 0.58, 1.0, 0.36, 0.95, 0.85, a2, 3.5, 0, 0.04, 0.45, 0.4, 0.8, 1.4); }
  dfxGroundAdd(gr, ax, gyA + 0.04, az, T0, dur + 0.1, 0.9, 2.3, 0.8, 0.24, 0.95, 0.5, 0.1, 0.75, 0);
  let bpx = bx0, bpy = by0, bpz = bz0; fx._ne = 0; fx._ng = 0;
  function readB() { const bp = b && b.isVector3 ? b : (b && b.position ? b.position : null); if (bp && Number.isFinite(bp.x)) { bpx = bp.x; bpy = bp.y; bpz = bp.z; } }
  readB(); fx.cx = (ax + bpx) / 2; fx.cy = (ay + bpy) / 2; fx.cz = (az + bpz) / 2;
  fx.tick = function (dt, age) { readB(); fx.cx = (ax + bpx) / 2; fx.cy = (ay + bpy) / 2; fx.cz = (az + bpz) / 2;
    dfxBeamSet(bm, 0, ax, ay, az, bpx, bpy, bpz, T0, dur + 0.25, 0.34, 0.95, 1.0, 0.3, 0.9, 1, 0.07, 9, 0.03, 0.7);
    dfxBeamSet(bm2, 0, ax, ay + 0.03, az, bpx, bpy + 0.03, bpz, T0, dur + 0.25, 0.16, 0.9, 1.0, 0.78, 1.0, 1, 0.09, 13, 0.04, 0.65);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.038; const s = dfxU.value, dx = bpx - ax, dy = bpy - ay, dz = bpz - az, u = (age * 1.3) % 1, ph = age * 37; const px = ax + dx * u + (dfxRnd(ph) - 0.5) * 0.25, py = ay + dy * u + (dfxRnd(ph + 5) - 0.5) * 0.25, pz = az + dz * u + (dfxRnd(ph + 9) - 0.5) * 0.25;
      dfxCardEmit(tw, px, py, pz, dx * 1.8 + (dfxRnd(ph + 3) - 0.5), dy * 1.2 + 0.4, dz * 1.8 + (dfxRnd(ph + 7) - 0.5), s, 0.26, 0.2, 0.42, 1.0, 0.42, 0.95, 0.82, ph, 3.2, 0, 0.08, 0.5, 0.4, 0.8, 1.4);
      if (Math.floor(age * 26) % 3 === 0) dfxCardEmit(vp, px, py, pz, (dfxRnd(ph + 13) - 0.5) * 0.5, 0.4, (dfxRnd(ph + 17) - 0.5) * 0.5, s, 0.55, 0.32, 0.72, 0.55, 0.16, 0.72, 0.42, ph, 1.4, 0, 0.12, 0.6, 0.35, 1, 1); }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.12; const gyB = dfxGY(bpx, bpz, bpy - 1); dfxCardEmit(grd, bpx, gyB + 0.04, bpz, 0, 0, 0, dfxU.value, 0.32, 0.8, 2.1, 0.85, 0.28, 0.95, 0.38, 0, 0, 0, 0.12, 0.35, 0, 1, 1); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Dismiss: shared purple fresnel ghost shell on the body, drifting violet wisps and ground pulse.
function reyDismiss(obj, dur) { try { const life = dur || 1.5, T0 = dfxU.value, p = obj && obj.position ? obj.position : { x: 0, y: 0, z: 0 }, fx = dfxNew(life + 0.35, p.x, p.y + 1, p.z); fx.centerObj = obj;
  const mat = dfxGhostMat("ghost"), ovs = dfxShell(obj, mat, "dfxGhost"); let vis = true;
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 56, true), tw = dfxLayer(fx, "twirl1", "add", "bill", 40, true), grd = dfxLayer(fx, "light1", "add", "ground", 8, true);
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { if (!obj.parent) fx.ttl = Math.min(fx.ttl, fx.age + 0.06); if (!vis) return; const op = obj.position, s = dfxU.value;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.065; const a = age * 4.2;
      for (let k = 0; k < 2; k++) { const an = a + k * 3.14; dfxCardEmit(vp, op.x + Math.cos(an) * 0.32, op.y + 0.15 + ((age * 0.65 + k * 0.5) % 1) * 1.65, op.z + Math.sin(an) * 0.32, -Math.sin(an) * 0.3, 0.5, Math.cos(an) * 0.3, s, 0.52, 0.32, 0.72, 0.48, 0.12, 0.85, 0.5, an, 1.8, 0, 0.12, 0.55, 0.35, 1, 1); }
      dfxCardEmit(tw, op.x + Math.cos(a) * 0.35, op.y + 0.3 + ((age * 0.9) % 1) * 1.5, op.z + Math.sin(a) * 0.35, -Math.sin(a) * 0.45, 0.75, Math.cos(a) * 0.45, s, 0.45, 0.24, 0.5, 0.82, 0.32, 1.0, 0.72, a, 2.8, 0, 0.08, 0.5, 0.4, 0.8, 1.4); }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.14; const gy = dfxGY(op.x, op.z, op.y); dfxCardEmit(grd, op.x, gy + 0.04, op.z, 0, 0, 0, dfxU.value, 0.3, 0.8, 2.2, 0.72, 0.22, 0.98, 0.36, 0, 0, 0, 0.12, 0.35, 0, 1, 1); } };
  fx.doneFns = [function () { dfxShellRm(ovs); }];
  const h = dfxHandle(fx); h.setVisible = function (v) { vis = !!v; fx.hidden = !vis; for (let i = 0; i < ovs.length; i++) { try { ovs[i][1].visible = vis; } catch (e) {} } }; return h;
 } catch (e) { dfxErr(e); return null; } }
// Empress cast: violet implosion on Reyna with a ground pulse.
function reyEmpressCast(p) { try { p = dfxPP(p); const T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), cx = p.x, cy = p.y + 1.15, cz = p.z, fx = dfxNew(0.95, cx, cy, cz);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 36, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 12, false), tw = dfxLayer(fx, "twirl1", "add", "bill", 32, false), gl = dfxLayer(fx, "magic5", "add", "bill", 12, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3 + dfxRnd(i * 2.1) * 0.3, r = 2.0 + dfxRnd(i) * 0.9, v = 4.5 + dfxRnd(i * 3.1) * 2.2, d = dfxRnd(i * 5.1) * 0.12;
    dfxCard(vp, cx + Math.cos(a) * r, cy + (dfxRnd(i + 7) - 0.5) * 1.8, cz + Math.sin(a) * r, -Math.cos(a) * v, 0.9 + dfxRnd(i) * 1.2, -Math.sin(a) * v, T0 + d, 0.48, 0.62, 1.15, 0.46, 0.12, 0.72, 0.55, dfxRnd(i * 7) * 6.3, 2.2, 0, 0.06, 0.55, 0.4, 1, 1);
    dfxCard(tw, cx + Math.cos(a) * (r + 0.3), cy + (dfxRnd(i + 17) - 0.5) * 1.6, cz + Math.sin(a) * (r + 0.3), -Math.cos(a) * (v + 2), 1.0, -Math.sin(a) * (v + 2), T0 + d, 0.42, 0.4, 0.78, 0.86, 0.28, 1.0, 0.8, a, 3.2, 0, 0.05, 0.5, 0.4, 0.75, 1.35); }
  for (let i = 0; i < 5; i++) { const a = dfxRnd(i * 3.7 + 30) * 6.3; dfxCard(sm, cx + Math.cos(a) * 1.1, cy + (dfxRnd(i + 3) - 0.5) * 1.1, cz + Math.sin(a) * 1.1, -Math.cos(a) * 1.7, 0.5, -Math.sin(a) * 1.7, T0 + i * 0.02, 0.65, 0.7, 1.4, 0.42, 0.1, 0.6, 0.52, dfxRnd(i) * 6.3, 1.2, 0, 0.06, 0.58, 0.35, 1, 1, 15, 0); }
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0 + 0.26, 0.42, 0.8, 3.2, 0.95, 0.35, 1.0, 0.95, 0, 0, 0, 0.06, 0.4, 0.35, 1, 1);
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0 + 0.05, 0.55, 1.6, 0.7, 0.85, 0.22, 0.95, 0.45, 0, 0, 0, 0.1, 0.6, 0.4, 1, 1);
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, 0.85, 1.0, 4.0, 0.78, 0.2, 0.95, 0.55, 0.08, 0.5, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Empress body glow: shared violet aura overlay on the caster, wisps and pulsing ground glow.
function reyEmpressAura(obj) { try { const p = obj && obj.position ? obj.position : { x: 0, y: 0, z: 0 }, fx = dfxNew(3600, p.x, p.y + 1, p.z); fx.centerObj = obj;
  const mat = dfxGhostMat("aura"), ovs = dfxShell(obj, mat, "dfxAura");
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 56, true), tw = dfxLayer(fx, "twirl1", "add", "bill", 48, true), grd = dfxLayer(fx, "light1", "add", "ground", 8, true);
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { if (!obj.parent) fx.ttl = Math.min(fx.ttl, fx.age + 0.05); const op = obj.position, s = dfxU.value;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.06; const a = age * 4.6;
      for (let k = 0; k < 2; k++) { const an = a + k * 3.14; dfxCardEmit(vp, op.x + Math.cos(an) * 0.34, op.y + 0.1 + ((age * 0.8 + k * 0.5) % 1) * 1.75, op.z + Math.sin(an) * 0.34, -Math.sin(an) * 0.35, 0.55, Math.cos(an) * 0.35, s, 0.5, 0.3, 0.7, 0.45, 0.12, 0.86, 0.5, an, 1.8, 0, 0.12, 0.55, 0.35, 1, 1); }
      dfxCardEmit(tw, op.x + Math.cos(a) * 0.36, op.y + 0.25 + ((age * 1.0) % 1) * 1.55, op.z + Math.sin(a) * 0.36, -Math.sin(a) * 0.5, 0.8, Math.cos(a) * 0.5, s, 0.44, 0.24, 0.52, 0.92, 0.34, 1.0, 0.8, a, 3.1, 0, 0.08, 0.5, 0.4, 0.8, 1.4); }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.11; const gy = dfxGY(op.x, op.z, op.y); dfxCardEmit(grd, op.x, gy + 0.04, op.z, 0, 0, 0, dfxU.value, 0.34, 0.9, 2.5, 0.8, 0.25, 0.98, 0.4, 0, 0, 0, 0.12, 0.35, 0, 1, 1); } };
  fx.doneFns = [function () { dfxShellRm(ovs); }]; return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Boom Bot: small wheeled bot with a red sensor eye + trail puffs and ground glow following it.
function rzxBoomBot() { try {
  const fx = dfxNew(1e9, 0, 0, 0), grp = new THREE.Group(); scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  function part(geo, mat, sx, sy, sz, px, py, pz, rx, ry) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(px, py, pz); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; m.raycast = function () {}; grp.add(m); return m; }
  const sph = dfxGeom("sph", function () { return new THREE.SphereGeometry(1, 16, 12); }), box = dfxGeom("box", function () { return new THREE.BoxGeometry(1, 1, 1); }), tor = dfxGeom("torusW", function () { return new THREE.TorusGeometry(1, 0.16, 8, 24); }), cone = dfxGeom("cone", function () { return new THREE.ConeGeometry(0.5, 1, 8); });
  part(box, dfxSolid(0x181b22), 0.4, 0.2, 0.46, 0, 0.18, 0);
  part(sph, dfxSolid(0x47503f), 0.46, 0.3, 0.52, 0, 0.35, 0);
  part(tor, dfxSolid(0x2fd8c8), 0.34, 0.34, 0.34, 0, 0.28, 0, Math.PI / 2);
  part(sph, dfxSolid(0x39422f), 0.14, 0.16, 0.3, 0.25, 0.22, 0); part(sph, dfxSolid(0x39422f), 0.14, 0.16, 0.3, -0.25, 0.22, 0);
  part(tor, dfxSolid(0x10131a), 0.12, 0.12, 0.07, 0.27, 0.13, 0.12, 0, Math.PI / 2); part(tor, dfxSolid(0x10131a), 0.12, 0.12, 0.07, -0.27, 0.13, 0.12, 0, Math.PI / 2);
  part(tor, dfxSolid(0x10131a), 0.12, 0.12, 0.07, 0.27, 0.13, -0.12, 0, Math.PI / 2); part(tor, dfxSolid(0x10131a), 0.12, 0.12, 0.07, -0.27, 0.13, -0.12, 0, Math.PI / 2);
  part(box, dfxSolid(0xffc03a), 0.27, 0.18, 0.03, 0, 0.40, 0.47, -0.15);
  const eye = part(sph, dfxSolid(0xff2a26), 0.07, 0.07, 0.04, 0, 0.42, 0.5); part(box, dfxSolid(0x14161e), 0.05, 0.065, 0.02, -0.085, 0.42, 0.49); part(box, dfxSolid(0x14161e), 0.05, 0.065, 0.02, 0.085, 0.42, 0.49);
  const eyeGlow = dfxSprite("light1", 0xff3a2a, 0.7, 0.42); eyeGlow.position.set(0, 0.42, 0.53); grp.add(eyeGlow);
  const teal = dfxSprite("light1", 0x35e6c8, 0.35, 0.5); teal.position.set(0, 0.3, 0.25); grp.add(teal);
  part(cone, dfxSolid(0x2fd8c8), 0.08, 0.18, 0.08, 0.14, 0.66, -0.1);
  const ug = new THREE.Mesh(dfxGeom("plane1", function () { return new THREE.PlaneGeometry(1, 1); }), dfxMeshMat("light1", "add", 0x2fd8c8, 0.28, false)); ug.rotation.x = -Math.PI / 2; ug.position.y = 0.025; ug.scale.setScalar(1.15); ug.raycast = function () {}; grp.add(ug);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 48, true), tw = dfxLayer(fx, "twirl1", "add", "bill", 32, true), grd = dfxLayer(fx, "light1", "add", "ground", 8, true); fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { const p = grp.position, s = dfxU.value;
    eyeGlow.scale.setScalar(0.36 + 0.1 * Math.sin(age * 7)); eye.material.color.setHex(0xff2a26);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.075; const a = age * 13;
      dfxCardEmit(vp, p.x + (dfxRnd(a) - 0.5) * 0.15, p.y + 0.16, p.z + (dfxRnd(a + 3) - 0.5) * 0.15, (dfxRnd(a + 5) - 0.5) * 0.3, 0.22, (dfxRnd(a + 7) - 0.5) * 0.3, s, 0.5, 0.3, 0.82, 0.38, 0.42, 0.42, 0.34, dfxRnd(a + 9) * 6.3, 0.9, 0, 0.12, 0.55, 0.35, 1, 1);
      if (Math.floor(age * 22) % 2 === 0) dfxCardEmit(tw, p.x, p.y + 0.28, p.z, (dfxRnd(a + 11) - 0.5) * 0.7, 0.35, (dfxRnd(a + 13) - 0.5) * 0.7, s, 0.28, 0.18, 0.38, 1.0, 0.26, 0.22, 0.7, a, 2.8, 0, 0.08, 0.45, 0.4, 0.8, 1.4); }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.09; const gy = dfxGY(p.x, p.z, p.y); dfxCardEmit(grd, p.x, gy + 0.04, p.z, 0, 0, 0, s, 0.26, 0.5, 1.45, 0.25, 0.9, 0.78, 0.34, 0, 0, 0, 0.12, 0.35, 0, 1, 1); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxBbDeploy(p) { try { p = dfxPP(p); const T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), fx = dfxNew(0.75, p.x, gy + 0.2, p.z);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 28, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 10, false), gl = dfxLayer(fx, "magic5", "add", "bill", 12, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + dfxRnd(i * 2.1) * 0.3; dfxCard(vp, p.x + Math.cos(a) * 0.2, gy + 0.22, p.z + Math.sin(a) * 0.2, Math.cos(a) * 1.6, 0.9 + dfxRnd(i) * 0.9, Math.sin(a) * 1.6, T0 + dfxRnd(i * 3) * 0.05, 0.42 + dfxRnd(i * 5) * 0.18, 0.28, 0.92, i % 2 ? 0.86 : 1.0, 0.34, 0.86, 0.52, dfxRnd(i * 7) * 6.3, 1.8, 0, 0.06, 0.5, 0.35, 1, 1); }
  for (let i = 0; i < 4; i++) { const a = dfxRnd(i * 4.1 + 11) * 6.3; dfxCard(sm, p.x + Math.cos(a) * 0.2, gy + 0.24, p.z + Math.sin(a) * 0.2, Math.cos(a) * 0.9, 0.6, Math.sin(a) * 0.9, T0 + i * 0.025, 0.5, 0.42, 1.05, 0.86, 0.34, 0.9, 0.5, dfxRnd(i) * 6.3, 0.8, 0, 0.06, 0.5, 0.35, 1, 1, 15, 0); }
  for (let i = 0; i < 5; i++) { const a = dfxRnd(i * 5.3 + 21) * 6.3; dfxCard(gl, p.x, gy + 0.28, p.z, Math.cos(a) * 1.4, 0.8, Math.sin(a) * 1.4, T0 + i * 0.02, 0.3, 0.25, 0.62, 0.9, 0.4, 1.0, 0.7, dfxRnd(i) * 6.3, 2.5, 0, 0.05, 0.45, 0.4, 1, 1); }
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 0.6, 0.7, 2.1, 0.8, 0.3, 0.98, 0.42, 0.08, 0.35, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxBbLock(p) { try { p = dfxPP(p); const T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), fx = dfxNew(0.42, p.x, p.y + 0.3, p.z);
  const gl = dfxLayer(fx, "magic5", "add", "bill", 12, false), tw = dfxLayer(fx, "flare1", "add", "bill", 12, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  dfxCard(gl, p.x, p.y + 0.32, p.z, 0, 0, 0, T0, 0.32, 0.24, 1.05, 0.92, 0.36, 1.0, 0.95, 0, 0, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3; dfxCard(tw, p.x + Math.cos(a) * 0.12, p.y + 0.3, p.z + Math.sin(a) * 0.12, Math.cos(a) * 1.7, 0.5, Math.sin(a) * 1.7, T0, 0.32, 0.2, 0.42, 0.95, 0.45, 1.0, 0.8, a, 2.6, 0, 0.05, 0.45, 0.4, 0.8, 1.4); }
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 0.38, 0.5, 2.0, 0.82, 0.3, 1.0, 0.48, 0.06, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxBoomBotBlast(p, r) { try { p = dfxPP(p); const R = (r || 4) * 0.55, ttl = 1.9, T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), cx = p.x, cy = gy + R * 0.28, cz = p.z, fx = dfxNew(ttl, cx, cy, cz);
  const bm = dfxLayer(fx, "boom", "norm", "bill", 16, false), gl = dfxLayer(fx, "magic5", "add", "bill", 24, false), lg = dfxLayer(fx, "light1", "add", "bill", 12, false), tw = dfxLayer(fx, "vapor3", "norm", "bill", 40, false), sm = dfxLayer(fx, "vapor3", "norm", "bill", 40, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 4, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 3.1 + 2) * 6.3, rr = R * (0.12 + dfxRnd(i * 1.7) * 0.32); dfxCard(bm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 5) - 0.2) * R * 0.4, cz + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.5, Math.sin(a) * 0.5, T0 + i * 0.025, 0.6 + dfxRnd(i * 3) * 0.14, R * 0.85, R * 1.45, 1.0, 0.9, 0.8, 1, dfxRnd(i * 7) * 6.3, 0.8, 0, 0.06, 0.55, 0.3, 1, 1, 9, 0); }
  dfxCard(lg, cx, cy, cz, 0, 0, 0, T0, 0.32, R * 0.55, R * 1.35, 1.0, 0.72, 0.38, 0.6, 0, 0, 0, 0.04, 0.35, 0.35, 1, 1);
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0 + 0.01, 0.34, R * 0.55, R * 1.25, 1.0, 0.78, 0.45, 0.7, dfxRnd(9) * 6.3, 2.2, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.3 + dfxRnd(i * 2.3) * 0.5, v = 3.4 + dfxRnd(i * 3.7) * 4.4; dfxCard(tw, cx + Math.cos(a) * R * 0.2, cy + (dfxRnd(i + 3) - 0.2) * R * 0.3, cz + Math.sin(a) * R * 0.2, Math.cos(a) * v, 1.8 + dfxRnd(i + 7) * 2.5, Math.sin(a) * v, T0 + 0.02 + dfxRnd(i) * 0.04, 0.55 + dfxRnd(i) * 0.24, R * 0.24, R * 0.13, 1.0, 0.5 + dfxRnd(i) * 0.14, 0.14, 0.95, dfxRnd(i * 5) * 6.3, 3.2, 8.5, 0.02, 0.62, 0.15, 1, 1); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + dfxRnd(i * 4.1) * 0.4, rr = R * (0.25 + dfxRnd(i * 3) * 0.6); dfxCard(sm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 5) - 0.3) * R * 0.7, cz + Math.sin(a) * rr, Math.cos(a) * 0.7, 0.8 + dfxRnd(i) * 0.7, Math.sin(a) * 0.7, T0 + 0.04 + dfxRnd(i * 7) * 0.12, 1.15 + dfxRnd(i * 5) * 0.45, R * 0.42, R * 1.05, i % 3 === 0 ? 0.46 : 0.58, i % 3 === 0 ? 0.25 : 0.3, i % 3 === 0 ? 0.5 : 0.42, 0.5, dfxRnd(i * 9) * 6.3, 0.75, 0, 0.08, 0.55, 0.35, 1, 1); }
  dfxCard(sc, cx, gy + 0.04, cz, 0, 0, 0, T0 + 0.02, ttl * 0.95, R * 0.6, R * 1.2, 0.09, 0.08, 0.07, 0.7, dfxRnd(3) * 6.3, 0, 0, 0.08, 0.55, 0, 1, 1);
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, 0.9, R * 0.9, R * 2.4, 1.0, 0.6, 0.3, 0.42, 0.05, 0.35, 0);
  dfxGroundAdd(gr, cx, gy + 0.045, cz, T0 + 0.03, 0.8, R * 0.7, R * 1.9, 0.85, 0.3, 0.7, 0.36, 0.06, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Blast Pack: dark satchel with teal strips and a blinking red light; blast = yellow flash, sharp yellow blades, red ribbons + teal sparks.
function rzxBlastPack(p) { try {
  const fx = dfxNew(1e9, 0, 0, 0), grp = new THREE.Group(); scene.add(grp); fx.objs.push(grp); fx.centerObj = grp; if (p) { p = dfxPP(p); grp.position.set(p.x, p.y, p.z); }
  const box = dfxGeom("box", function () { return new THREE.BoxGeometry(1, 1, 1); });
  function part(mat, sx, sy, sz, px, py, pz) { const m = new THREE.Mesh(box, mat); m.scale.set(sx, sy, sz); m.position.set(px, py, pz); m.raycast = function () {}; grp.add(m); return m; }
  part(dfxSolid(0x1e2026), 0.36, 0.15, 0.27, 0, 0.08, 0); part(dfxSolid(0x111216), 0.38, 0.04, 0.07, 0, 0.16, 0); part(dfxSolid(0x2fe8b0), 0.06, 0.04, 0.22, 0.14, 0.155, 0); part(dfxSolid(0x2fe8b0), 0.06, 0.04, 0.22, -0.14, 0.155, 0); part(dfxSolid(0x2fe8b0), 0.18, 0.025, 0.05, 0, 0.15, 0.11);
  const halo = dfxSprite("light1", 0x2fe8b0, 0.35, 0.65); halo.position.set(0, 0.18, 0); grp.add(halo);
  const blink = new THREE.Mesh(dfxGeom("sph", function () { return new THREE.SphereGeometry(1, 10, 8); }), dfxSolid(0xff3a2a)); blink.scale.setScalar(0.045); blink.position.set(0, 0.21, 0.1); blink.raycast = function () {}; grp.add(blink);
  const blinkGlow = dfxSprite("light1", 0xff3a2a, 0.9, 0.22); blinkGlow.position.set(0, 0.21, 0.12); grp.add(blinkGlow);
  const ug = new THREE.Mesh(dfxGeom("plane1", function () { return new THREE.PlaneGeometry(1, 1); }), dfxMeshMat("light1", "add", 0x2fe8b0, 0.32, false)); ug.rotation.x = -Math.PI / 2; ug.position.y = 0.02; ug.scale.setScalar(0.9); ug.raycast = function () {}; grp.add(ug);
  fx.tick = function (dt, age) { const on = Math.sin(age * 9) > 0.2; blink.visible = on; blinkGlow.visible = on; const sc = 0.17 + 0.07 * Math.abs(Math.sin(age * 4.5)); blinkGlow.scale.set(sc, sc, 1); halo.scale.setScalar(0.58 + 0.08 * Math.sin(age * 3)); };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxPackBlast(p, r) { try { p = dfxPP(p); const R = r || 3.5, ttl = 1.9, T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), cx = p.x, cy = gy + R * 0.22, cz = p.z, fx = dfxNew(ttl, cx, cy, cz);
  const gl = dfxLayer(fx, "magic5", "add", "bill", 20, false), lg = dfxLayer(fx, "light1", "add", "bill", 8, false), tw = dfxLayer(fx, "vapor3", "norm", "bill", 40, false), sp = dfxLayer(fx, "spark1", "add", "bill", 32, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 16, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 4, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  dfxCard(lg, cx, cy, cz, 0, 0, 0, T0, 0.26, R * 0.5, R * 1.1, 1.0, 0.92, 0.5, 0.62, 0, 0, 0, 0.04, 0.35, 0.35, 1, 1);
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0 + 0.01, 0.3, R * 0.3, R * 0.8, 1.0, 0.96, 0.7, 0.72, 1.2, 2.4, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3 + dfxRnd(i * 2.1) * 0.4, rr = R * (0.05 + dfxRnd(i * 1.3) * 0.18), hh = R * (0.11 + dfxRnd(i * 3.1) * 0.10), v = 3.0 + dfxRnd(i) * 2.6; dfxCard(tw, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 4) - 0.4) * 0.25, cz + Math.sin(a) * rr, Math.cos(a) * v, 1.4 + dfxRnd(i + 7) * 2.2, Math.sin(a) * v, T0 + dfxRnd(i * 7) * 0.04, 0.34 + dfxRnd(i * 5) * 0.16, hh, hh * 0.85, 1.0, 0.86, 0.35, 0.58, a + dfxRnd(i) * 2.2, 4.5, 5, 0.04, 0.45, 0.35, 0.45, 1.25); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.3 + dfxRnd(i * 3.7) * 0.3, v = 5.5 + dfxRnd(i * 1.9) * 4.5; dfxCard(sp, cx, cy, cz, Math.cos(a) * v, 1.6 + dfxRnd(i + 4) * 2.6, Math.sin(a) * v, T0 + 0.01, 0.45 + dfxRnd(i) * 0.25, 0.2, 0.06, i % 3 === 0 ? 0.25 : 1.0, i % 3 === 0 ? 0.9 : 0.36, i % 3 === 0 ? 0.75 : 0.4, 0.92, a, 5, 10, 0.04, 0.5, 0.35, 1, 1); }
  for (let i = 0; i < 5; i++) { const a = dfxRnd(i * 4.3 + 12) * 6.3, rr = R * (0.08 + dfxRnd(i + 4) * 0.25); dfxCard(sm, cx + Math.cos(a) * rr, cy, cz + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5, T0 + 0.03 + i * 0.02, 0.65, R * 0.2, R * 0.6, 0.12, 0.42, 0.36, 0.32, dfxRnd(i) * 6.3, 0.9, 0, 0.08, 0.55, 0.35, 1, 1); }
  dfxCard(sc, cx, gy + 0.04, cz, 0, 0, 0, T0 + 0.02, ttl * 0.85, R * 0.35, R * 0.72, 0.16, 0.85, 0.68, 0.88, 0.4, 0, 0, 0.06, 0.55, 0, 1, 1);
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, 0.7, R * 0.55, R * 1.5, 1.0, 0.88, 0.42, 0.4, 0.05, 0.35, 0);
  dfxGroundAdd(gr, cx, gy + 0.045, cz, T0 + 0.03, 0.6, R * 0.4, R * 1.05, 0.25, 0.92, 0.75, 0.3, 0.06, 0.4, 0);
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); const cgeo = dfxGeom("cone", function () { return new THREE.ConeGeometry(0.5, 1, 8); });
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 3.1 + 51) * 6.3, rr = R * (0.08 + dfxRnd(i + 3) * 0.26), hh = R * (0.1 + dfxRnd(i * 5) * 0.09), m = new THREE.Mesh(cgeo, i % 2 ? dfxSolid(0x2fe8b0) : dfxSolid(0x17b184)); m.position.set(Math.cos(a) * rr, hh * 0.5, Math.sin(a) * rr); m.scale.set(0.18, hh, 0.18); m.rotation.set((dfxRnd(i + 7) - 0.5) * 0.5, a, (dfxRnd(i + 9) - 0.5) * 0.5); m.raycast = function () {}; root.add(m); }
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function dfxRazeTrail(grp, scale, c1, c2) { try {
  const p = grp && grp.position ? grp.position : { x: 0, y: 0, z: 0 }, S = scale || 1, fx = dfxNew(1e9, p.x, p.y, p.z); fx.centerObj = grp;
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 72, true), tw = dfxLayer(fx, "flare1", "add", "bill", 48, true), grd = dfxLayer(fx, "light1", "add", "ground", 8, true); fx._ne = 0; fx._ng = 0;
  const cr1 = ((c1 >> 16) & 255) / 255, cg1 = ((c1 >> 8) & 255) / 255, cb1 = (c1 & 255) / 255, cr2 = ((c2 >> 16) & 255) / 255, cg2 = ((c2 >> 8) & 255) / 255, cb2 = (c2 & 255) / 255;
  fx.tick = function (dt, age) { if (grp && !grp.parent && age > 0.1) fx.ttl = Math.min(fx.ttl, fx.age + 0.05); const g = grp && grp.position ? grp.position : { x: 0, y: 0, z: 0 }, s = dfxU.value;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.03; const a = age * 37;
      for (let k = 0; k < 2; k++) { const r0 = k ? cr1 : cr2, g0 = k ? cg1 : cg2, b0 = k ? cb1 : cb2; dfxCardEmit(vp, g.x + (dfxRnd(a + k) - 0.5) * 0.2, g.y + (dfxRnd(a + k + 4) - 0.5) * 0.2, g.z + (dfxRnd(a + k + 8) - 0.5) * 0.2, (dfxRnd(a + k + 13) - 0.5) * 0.9, 0.35 + dfxRnd(a + k + 17) * 0.5, (dfxRnd(a + k + 21) - 0.5) * 0.9, s, 0.45 + dfxRnd(a + k + 25) * 0.2, 0.22 * S, 0.55 * S, r0, g0, b0, 0.42, dfxRnd(a + k + 29) * 6.3, 1.8, 0, 0.08, 0.55, 0.35, 1, 1); }
      if (Math.floor(age * 60) % 2 === 0) dfxCardEmit(tw, g.x, g.y, g.z, (dfxRnd(a + 31) - 0.5) * 1.1, 0.5 + dfxRnd(a + 33) * 0.5, (dfxRnd(a + 35) - 0.5) * 1.1, s, 0.34, 0.15 * S, 0.32 * S, 1.0, 0.78, 0.4, 0.62, a, 3.2, 0, 0.06, 0.5, 0.4, 0.8, 1.4); }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.09; const gy = dfxGY(g.x, g.z, g.y - 0.5); dfxCardEmit(grd, g.x, gy + 0.04, g.z, 0, 0, 0, s, 0.25, 0.34 * S, 0.9 * S, 1.0, 0.56, 0.2, 0.26, 0, 0, 0, 0.12, 0.35, 0, 1, 1); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxPaintTrail(grp) { return dfxRazeTrail(grp, 0.85, 0xff9a2a, 0xffc63a); }
function rzxRocketTrail(grp) { return dfxRazeTrail(grp, 1.5, 0xff6a10, 0xff3814); }
// Paint Shells: cluster of small grenades bursting into one-colour chunky orange paint splash; no ribbons/beams.
function rzxPaintBlast(p, sub) { try { p = dfxPP(p); const S = sub ? 0.55 : 1, R = 3.2 * S, ttl = sub ? 1.9 : 3.5, T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), cx = p.x, cy = gy + R * 0.24, cz = p.z, fx = dfxNew(ttl, cx, cy, cz);
  const bm = dfxLayer(fx, "boom", "norm", "bill", sub ? 4 : 8, false), pd = dfxLayer(fx, "vapor3", "norm", "bill", sub ? 28 : 56, false), pv = dfxLayer(fx, "vapor2", "norm", "bill", sub ? 20 : 40, false), sm = dfxLayer(fx, "vapor3", "norm", "bill", sub ? 8 : 20, false), gl = dfxLayer(fx, "magic5", "add", "bill", 12, false), sp = dfxLayer(fx, "spark1", "add", "bill", 20, false), pg = dfxLayer(fx, "vapor3", "norm", "ground", sub ? 8 : 18, false), grn = dfxLayer(fx, "vapor2", "norm", "ground", sub ? 3 : 6, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", sub ? 2 : 4, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  for (let i = 0; i < (sub ? 2 : 4); i++) { const a = dfxRnd(i * 3.3 + 3) * 6.3, rr = R * (0.08 + dfxRnd(i * 1.7) * 0.22); dfxCard(bm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 4) - 0.2) * R * 0.3, cz + Math.sin(a) * rr, Math.cos(a) * 0.4, 0.45, Math.sin(a) * 0.4, T0 + i * 0.03, 0.48 + dfxRnd(i * 5) * 0.14, R * 0.55, R * 1.0, 1.0, 0.86, 0.68, 0.95, dfxRnd(i * 7) * 6.3, 0.8, 0, 0.06, 0.55, 0.3, 1, 1, 9, 0); }
  // soft paint clouds in one orange colour family
  for (let i = 0; i < (sub ? 8 : 18); i++) { const a = (i / (sub ? 8 : 18)) * 6.3 + dfxRnd(i * 3.7 + 7) * 0.45, v = 2.6 + dfxRnd(i * 5.1) * 3.2, rr = R * 0.16 * dfxRnd(i + 6);
    dfxCard(pv, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 9) - 0.3) * R * 0.22, cz + Math.sin(a) * rr, Math.cos(a) * v, 1.4 + dfxRnd(i + 11) * 2.0, Math.sin(a) * v, T0 + 0.02 + dfxRnd(i) * 0.04, 0.7 + dfxRnd(i * 5) * 0.28, R * 0.28, R * 0.78, 1.0, 0.44 + dfxRnd(i) * 0.14, 0.06 + dfxRnd(i * 2) * 0.06, 0.72, a, 2.2, 5.2, 0.03, 0.68, 0.25, 1, 1); }
  // chunky paint blobs / droplets (big opaque spheres of paint)
  for (let i = 0; i < (sub ? 14 : 30); i++) { const a = (i / (sub ? 14 : 30)) * 6.3 + dfxRnd(i * 3.1 + 5) * 0.55, e = 0.15 + dfxRnd(i * 4.3 + 2) * 1.05, v = 3.2 + dfxRnd(i * 6.7) * 3.6, ce = Math.cos(e), sz = R * (0.2 + dfxRnd(i * 1.9 + 8) * 0.16);
    dfxCard(pd, cx + Math.cos(a) * R * 0.12, cy + 0.1 * R, cz + Math.sin(a) * R * 0.12, Math.cos(a) * ce * v, Math.sin(e) * v + 1.0, Math.sin(a) * ce * v, T0 + 0.015 + dfxRnd(i * 2.3) * 0.04, 0.62 + dfxRnd(i * 5.7) * 0.34, sz, sz * 0.58, 1.0, 0.38 + dfxRnd(i * 7.1) * 0.16, 0.035 + dfxRnd(i * 3.3) * 0.05, 0.98, a, 3.6, 9.8, 0.02, 0.72, 0.06, 1, 1); }
  // dark smoke behind the paint splash
  for (let i = 0; i < (sub ? 4 : 9); i++) { const a = dfxRnd(i * 4.4 + 31) * 6.3, rr = R * (0.2 + dfxRnd(i + 5) * 0.48); dfxCard(sm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 3) - 0.2) * R * 0.45, cz + Math.sin(a) * rr, Math.cos(a) * 0.55, 0.8 + dfxRnd(i) * 0.55, Math.sin(a) * 0.55, T0 + 0.05 + dfxRnd(i * 7) * 0.12, 1.1 + dfxRnd(i * 3) * 0.5, R * 0.34, R * 0.9, 0.3, 0.24, 0.2, 0.5, dfxRnd(i * 9) * 6.3, 0.6, 0, 0.1, 0.55, 0.4, 1, 1); }
  // orange sparks
  for (let i = 0; i < (sub ? 8 : 14); i++) { const a = (i / (sub ? 8 : 14)) * 6.3 + dfxRnd(i * 5.3) * 0.4, v = 4 + dfxRnd(i) * 4; dfxCard(sp, cx, cy, cz, Math.cos(a) * v, 1.8 + dfxRnd(i + 3) * 2.4, Math.sin(a) * v, T0 + 0.01, 0.4 + dfxRnd(i) * 0.22, 0.16, 0.05, 1.0, 0.66, 0.24, 0.9, a, 4.6, 9, 0.04, 0.5, 0.35, 1, 1); }
  // pooled chunky paint splats on the ground
  for (let i = 0; i < (sub ? 6 : 13); i++) { const a = (i / (sub ? 6 : 13)) * 6.3 + dfxRnd(i * 3.9 + 51) * 0.6, rr = R * (0.22 + dfxRnd(i + 4) * 0.7), sz = R * (0.42 + dfxRnd(i * 1.7 + 7) * 0.48);
    dfxCard(pg, cx + Math.cos(a) * rr, gy + 0.045, cz + Math.sin(a) * rr, 0, 0, 0, T0 + 0.02 + i * 0.018, ttl * 0.9, sz * 0.5, sz, 1.0, 0.38 + dfxRnd(i * 2.3) * 0.14, 0.04 + dfxRnd(i * 3.7) * 0.05, 0.95, dfxRnd(i * 7) * 6.3, 0, 0, 0.06, 0.45, 0, 1, 1); }
  dfxCard(grn, cx, gy + 0.038, cz, 0, 0, 0, T0 + 0.02, ttl * 0.85, R * 0.65, R * 1.15, 0.98, 0.4, 0.06, 0.52, 0, 0, 0, 0.08, 0.5, 0, 1, 1);
  for (let i = 0; i < (sub ? 1 : 2); i++) { const a = dfxRnd(i * 3.9 + 41) * 6.3, rr = R * (0.15 + dfxRnd(i + 4) * 0.45), sz = R * (0.7 + dfxRnd(i + 7) * 0.35); dfxCard(sc, cx + Math.cos(a) * rr, gy + 0.04, cz + Math.sin(a) * rr, 0, 0, 0, T0 + 0.03, ttl * 0.85, sz * 0.45, sz, 0.3, 0.2, 0.12, 0.55, dfxRnd(i * 7) * 6.3, 0, 0, 0.08, 0.55, 0, 1, 1); }
  dfxGroundAdd(gr, cx, gy + 0.042, cz, T0, 0.85, R * 0.7, R * 1.9, 1.0, 0.5, 0.14, 0.4, 0.05, 0.35, 0);
  // the cluster of small thrown grenades that produced the splash
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z); scene.add(grp); fx.objs.push(grp);
  const cylG = dfxGeom("b2GrenadeCyl", function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 10); });
  for (let i = 0; i < (sub ? 3 : 5); i++) { const a = (i / (sub ? 3 : 5)) * 6.3 + 0.4, rr = (0.55 + dfxRnd(i * 2.3 + 1) * 0.55) * S, g1 = new THREE.Group(); g1.position.set(Math.cos(a) * rr, 0.15 + dfxRnd(i + 3) * 0.18, Math.sin(a) * rr); g1.rotation.set((dfxRnd(i + 5) - 0.5) * 1.6, a, Math.PI / 2 + (dfxRnd(i + 7) - 0.5) * 0.5);
    const b = new THREE.Mesh(cylG, dfxSolid(0xd85a16)); b.scale.set(0.26, 0.46, 0.26); b.raycast = function () {}; g1.add(b); const band = new THREE.Mesh(cylG, dfxSolid(0x241812)); band.scale.set(0.275, 0.1, 0.275); band.position.y = 0.06; band.raycast = function () {}; g1.add(band); const cap = new THREE.Mesh(cylG, dfxSolid(0x8a8f98)); cap.scale.set(0.16, 0.14, 0.16); cap.position.y = 0.28; cap.raycast = function () {}; g1.add(cap); grp.add(g1); }
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Showstopper: yellow-white muzzle star, huge fireball with pink smoke, shards, ground blast.
function rzxShowMuzzle(p, d) { try { p = dfxPP(p); const T0 = dfxU.value, fx = dfxNew(0.36, p.x, p.y, p.z);
  const gl = dfxLayer(fx, "magic5", "add", "bill", 8, false), lg = dfxLayer(fx, "light1", "add", "bill", 6, false);
  dfxCard(gl, p.x, p.y, p.z, 0, 0, 0, T0, 0.3, 0.24, 0.95, 1.0, 0.96, 0.82, 0.85, 0.3, 1.5, 0, 0.04, 0.4, 0.35, 1, 1);
  dfxCard(lg, p.x, p.y, p.z, 0, 0, 0, T0, 0.3, 0.22, 0.75, 1.0, 0.72, 0.3, 0.6, 0, 0, 0, 0.04, 0.35, 0.35, 1, 1, 0, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxShowBlast(p, r) { try { p = dfxPP(p); const R = (r || 6) * 0.75, ttl = 3.5, T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), cx = p.x, cy = gy + R * 0.32, cz = p.z, fx = dfxNew(ttl, cx, cy, cz);
  const bm = dfxLayer(fx, "boom", "norm", "bill", 28, false), gl = dfxLayer(fx, "magic5", "add", "bill", 24, false), lg = dfxLayer(fx, "light1", "add", "bill", 12, false), tw = dfxLayer(fx, "vapor3", "norm", "bill", 26, false), sp = dfxLayer(fx, "spark1", "add", "bill", 32, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 48, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 8, false), gr = dfxLayer(fx, "light1", "add", "ground", 12, false), dust = dfxLayer(fx, "vapor2", "norm", "bill", 24, false);
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 3.3 + 2) * 6.3, rr = R * (0.08 + dfxRnd(i * 1.7) * 0.36); dfxCard(bm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 5) - 0.25) * R * 0.5, cz + Math.sin(a) * rr, Math.cos(a) * 0.6, 0.65, Math.sin(a) * 0.6, T0 + i * 0.028, 0.65 + dfxRnd(i * 3) * 0.22, R * 0.78, R * 1.36, 1.0, 0.92, 0.82, 1, dfxRnd(i * 7) * 6.3, 0.8, 0, 0.05, 0.55, 0.3, 1, 1, 9, 0); }
  dfxCard(lg, cx, cy, cz, 0, 0, 0, T0, 0.4, R * 0.6, R * 1.6, 1.0, 0.8, 0.42, 0.62, 0, 0, 0, 0.04, 0.35, 0.35, 1, 1);
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0 + 0.01, 0.36, R * 0.55, R * 1.35, 1.0, 0.88, 0.6, 0.68, 0.4, 2.0, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.3 + dfxRnd(i * 2.3) * 0.5, v = 5.5 + dfxRnd(i * 3.7) * 5.0; dfxCard(tw, cx + Math.cos(a) * R * 0.25, cy + (dfxRnd(i + 3) - 0.25) * R * 0.32, cz + Math.sin(a) * R * 0.25, Math.cos(a) * v, 2.2 + dfxRnd(i + 7) * 3.0, Math.sin(a) * v, T0 + 0.02 + dfxRnd(i) * 0.04, 0.5 + dfxRnd(i) * 0.24, R * 0.2, R * 0.1, 1.0, 0.44 + dfxRnd(i) * 0.16, 0.12, 0.88, dfxRnd(i * 5) * 6.3, 3.4, 8.5, 0.03, 0.62, 0.15, 1, 1); }
  for (let i = 0; i < 14; i++) { const a = dfxRnd(i * 4.1 + 31) * 6.3, v = 7 + dfxRnd(i) * 6; dfxCard(sp, cx, cy, cz, Math.cos(a) * v, 2.5 + dfxRnd(i + 3) * 3.5, Math.sin(a) * v, T0 + 0.03, 0.5 + dfxRnd(i) * 0.25, 0.13, 0.04, 1.0, 0.75, 0.4, 0.9, a, 5, 9, 0.04, 0.5, 0.35, 1, 1); }
  for (let i = 0; i < 14; i++) { const a = dfxRnd(i * 5.3 + 71) * 6.3, rr = R * (0.3 + dfxRnd(i + 5) * 0.9), warm = i % 2 === 0; dfxCard(sm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 9) - 0.2) * R * 0.8, cz + Math.sin(a) * rr, Math.cos(a) * 0.75, 0.85 + dfxRnd(i) * 0.6, Math.sin(a) * 0.75, T0 + 0.05 + dfxRnd(i * 7) * 0.18, 1.8 + dfxRnd(i * 3) * 1.0, R * 0.55, R * 1.4, warm ? 0.72 : 0.34, warm ? 0.36 : 0.22, warm ? 0.2 : 0.14, 0.54, dfxRnd(i * 11) * 6.3, 0.55, 0, 0.08, 0.55, 0.35, 1, 1); }
  for (let i = 0; i < 18; i++) { const a = dfxRnd(i * 4.1 + 67) * 6.3, rr = R * (0.25 + dfxRnd(i + 5) * 1.05); dfxCard(dust, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 9) - 0.2) * R * 0.7, cz + Math.sin(a) * rr, Math.cos(a) * 0.9, 1.3 + dfxRnd(i) * 0.9, Math.sin(a) * 0.9, T0 + 0.05 + dfxRnd(i * 7) * 0.15, 1.3 + dfxRnd(i * 3) * 0.7, R * 0.45, R * 1.25, 0.46, 0.4, 0.34, 0.42, dfxRnd(i * 11) * 6.3, 0.75, 0, 0.1, 0.55, 0.4, 1, 1); }
  for (let i = 0; i < 4; i++) { const a = dfxRnd(i * 3.9 + 41) * 6.3, rr = R * (0.15 + dfxRnd(i + 4) * 0.65), sz = R * (0.85 + dfxRnd(i + 7) * 0.45); dfxCard(sc, cx + Math.cos(a) * rr, gy + 0.04, cz + Math.sin(a) * rr, 0, 0, 0, T0 + 0.03 + i * 0.02, ttl * 0.9, sz * 0.45, sz, 1.0, 0.42, 0.2, 0.88, dfxRnd(i * 7) * 6.3, 0, 0, 0.06, 0.55, 0, 1, 1); }
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, 1.1, R * 0.9, R * 2.6, 1.0, 0.58, 0.28, 0.42, 0.05, 0.4, 0);
  dfxGroundAdd(gr, cx, gy + 0.045, cz, T0 + 0.04, 1.0, R * 0.7, R * 2.0, 0.95, 0.4, 0.56, 0.34, 0.06, 0.45, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// ==== BATCH 2: JETT / RAZE FIXES + YORU / NEON / ISO (shared-material, pooled, distance-gated) ====
var B2_YL = 0xff3b1f, B2_CY = 0x5fd8ff;
function b2Mat(color, add, op) { return dfxMeshMat(null, add ? "add" : "norm", color, op == null ? 1 : op, false); }
function b2FloorY(x, z, y) { return dfxGY(x, z, y == null ? 0 : y); }
// ---------- YORU ----------
// Fakeout spawn: blue electric crackle + blue smoke wisp at cast. Stores the spawn point for the figure.
var dfxFakeSpawn = null;
function yoxFakeoutSpawn(p) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(0.55, p.x, gy + 0.9, p.z);
  dfxFakeSpawn = { x: p.x, y: gy, z: p.z, yaw: (typeof yaw === "number" ? yaw : 0) };
  const ar = dfxLayer(fx, "arc1", "add", "bill", 16, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 16, false), st = dfxLayer(fx, "star3", "add", "bill", 8, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  for (let i = 0; i < 9; i++) { const a = dfxRnd(i * 3.1 + 2) * 6.3, r = 0.12 + dfxRnd(i * 1.7) * 0.34, h = 0.35 + dfxRnd(i * 2.3 + 4) * 1.35;
    dfxCard(ar, p.x + Math.cos(a) * r, gy + h, p.z + Math.sin(a) * r, Math.cos(a) * 0.4, 0.5, Math.sin(a) * 0.4, T0 + i * 0.014, 0.22 + dfxRnd(i) * 0.12, 0.36, 0.62, 0.45, 0.72, 1.0, 0.9, dfxRnd(i * 5) * 6.3, 2.5, 0, 0.05, 0.45, 0.4, 1, 1.6); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.3; dfxCard(sm, p.x + Math.cos(a) * 0.16, gy + 0.35 + dfxRnd(i + 3) * 0.9, p.z + Math.sin(a) * 0.16, Math.cos(a) * 0.7, 0.8, Math.sin(a) * 0.7, T0 + i * 0.015, 0.42 + dfxRnd(i * 2) * 0.12, 0.26, 0.85, 0.3, 0.5, 0.95, 0.5, dfxRnd(i * 7) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  dfxCard(st, p.x, gy + 1.05, p.z, 0, 0, 0, T0, 0.32, 0.4, 1.35, 0.72, 0.86, 1.0, 0.85, 0, 1.4, 0, 0.06, 0.4, 0.45, 1, 1);
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 0.5, 0.5, 1.7, 0.34, 0.6, 1.0, 0.38, 0.08, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Fakeout body: clones an existing humanoid character rig from the game's roster (Yoru's kit when
// loaded, else any loaded kit / actor rig), tints it dark blue with a light emissive and an additive
// blue rim shell. No box props. The root walks forward, then turns to face the player/camera.
function yoxFakeHuman() {
  const root = new THREE.Group(), wr = new THREE.Group(); root.add(wr);
  const out = { root: root, wr: wr, mixer: null, mats: [], shellMat: null, act: null, idleClip: null, src: "none" };
  try {
    let kit = null, K = null;
    try { K = (typeof XVA !== "undefined" && XVA && XVA.kits) || {}; kit = K["yoru"] || K["Yoru"] || null; if (!kit) { for (const k in K) if (K[k]) { kit = K[k]; break; } } } catch (e) {}
    let sc = null;
    if (kit && kit.gl && kit.gl.scene && THREE.SkeletonUtils && THREE.SkeletonUtils.clone) {
      try { sc = THREE.SkeletonUtils.clone(kit.gl.scene); out.src = kit.slug || "roster"; } catch (e) { sc = null; }
    }
    if (!sc) {
      let srcSc = null;
      try { const L = (typeof allies !== "undefined" ? allies : []).concat(typeof bots !== "undefined" ? bots : []); for (let i = 0; i < L.length; i++) { const s = L[i] && L[i].xm && L[i].xm.sx && L[i].xm.sx.sc; if (s) { srcSc = s; break; } } } catch (e) {}
      if (srcSc && THREE.SkeletonUtils && THREE.SkeletonUtils.clone) { try { sc = THREE.SkeletonUtils.clone(srcSc); out.src = "actor"; } catch (e) { sc = null; } }
    }
    if (!sc) return out;
    wr.add(sc); sc.updateMatrixWorld(true);
    const bx = new THREE.Box3().setFromObject(sc), hh = Math.max(0.1, bx.max.y - bx.min.y), sca = 1.92 / hh * (kit && kit.slug === "yoru" ? 1.07 : 1);
    wr.scale.setScalar(sca); sc.position.y = -bx.min.y * sca;
    const darkMul = new THREE.Color(0x617fe0), emis = new THREE.Color(0x1c3fbe);
    const mm = new Map();
    sc.traverse(function (o) {
      if (!o.isMesh || Array.isArray(o.material)) return;
      const srcm = o.material; let m = mm.get(srcm.uuid);
      if (!m) {
        const col = srcm.color ? srcm.color.clone().multiply(darkMul) : darkMul.clone();
        m = new THREE.MeshLambertMaterial({ name: "fake-yoru", color: col, map: srcm.map || null, side: THREE.DoubleSide, transparent: !!srcm.transparent, alphaTest: srcm.alphaTest || 0, emissive: emis.clone(), emissiveIntensity: 1.05 });
        mm.set(srcm.uuid, m); out.mats.push(m);
      }
      o.material = m;
    });
    if (kit) {
      let clip = null, idle = null, L = kit.L || {};
      for (const k in L) { if (!clip && /run|jog|walk/i.test(k) && L[k]) clip = L[k]; if (!idle && /idle/i.test(k) && L[k]) idle = L[k]; }
      if (!idle && kit.C && kit.C.idle) idle = kit.C.idle;
      if (!clip && kit.C && kit.C.run) clip = kit.C.run;
      if (kit.gl && kit.gl.animations) { for (let i = 0; i < kit.gl.animations.length; i++) { const nm = kit.gl.animations[i].name || ""; if (!clip && /run|jog|walk/i.test(nm)) clip = kit.gl.animations[i]; if (!idle && /idle/i.test(nm)) idle = kit.gl.animations[i]; } if (!clip) clip = kit.gl.animations[0] || null; if (!idle) idle = clip; }
      if (idle) out.idleClip = idle;
      if (clip) { out.mixer = new THREE.AnimationMixer(sc); const act = out.mixer.clipAction(clip); act.setLoop(THREE.LoopRepeat, Infinity); act.play(); out.act = act; }
    }
    const gl = dfxSprite("magic5", 0x4a86ff, 0.5, 1.15); gl.position.set(0, 1.15, 0); root.add(gl);
  } catch (e) { dfxErr(e); }
  return out;
}
function yoxFakeoutFigure() { try {
  const sp = dfxFakeSpawn || { x: (typeof player !== "undefined" && player ? player.x : 0), y: (typeof player !== "undefined" && player ? (player.y || 0) : 0), z: (typeof player !== "undefined" && player ? player.z : 0), yaw: (typeof yaw === "number" ? yaw : 0) };
  const H = yoxFakeHuman(), root = H.root; root.position.set(sp.x, sp.y, sp.z); root.rotation.y = sp.yaw + Math.PI;
  const fx = dfxNew(1e9, sp.x, sp.y + 1, sp.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 48, true), gl = dfxLayer(fx, "magic5", "add", "bill", 28, true), gr = dfxLayer(fx, "light1", "add", "ground", 10, true);
  fx.doneFns = [function () { for (let i = 0; i < H.mats.length; i++) { try { H.mats[i].dispose(); } catch (e) {} } if (H.shellMat) { try { H.shellMat.dispose(); } catch (e) {} } }];
  fx._ne = 0; fx._ng = 0; fx.walkT = 0; fx.yaw0 = sp.yaw; fx.setX = sp.x; fx.setZ = sp.z; fx.ext = 0;
  let lx = sp.x, lz = sp.z;
  fx.tick = function (dt, age) {
    const pos = root.position;
    if (fx.walkT >= 0.95 && !fx.idled) {
      fx.idled = 1;
      try { H.mixer.stopAllAction(); if (H.idleClip && H.mixer) { const ia = H.mixer.clipAction(H.idleClip); ia.reset(); ia.setLoop(THREE.LoopRepeat, Infinity); ia.play(); } } catch (e) {}
    }
    if (H.mixer) { try { H.mixer.update(dt); } catch (e) {} }
    if (Math.abs(pos.x - fx.setX) > 0.08 || Math.abs(pos.z - fx.setZ) > 0.08) fx.ext = 1;
    if (!fx.ext) {
      if (fx.walkT < 0.95) {
        const fxdir = -Math.sin(fx.yaw0), fzdir = -Math.cos(fx.yaw0), spd = 3.2;
        pos.x += fxdir * spd * dt; pos.z += fzdir * spd * dt;
        pos.y = dfxGY(pos.x, pos.z, sp.y) + Math.abs(Math.sin(age * 11.5)) * 0.035;
        root.rotation.y = fx.yaw0 + Math.PI;
        fx.walkT += dt;
      } else {
        let tx = pos.x, tz = pos.z;
        try { if (typeof camera !== "undefined" && camera) { tx = camera.position.x; tz = camera.position.z; } else if (typeof player !== "undefined" && player) { tx = player.x; tz = player.z; } } catch (e) {}
        const want = Math.atan2(tx - pos.x, tz - pos.z);
        let d = want - root.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        root.rotation.y += d * Math.min(1, dt * 6.0);
        pos.y = dfxGY(pos.x, pos.z, sp.y);
      }
      fx.setX = pos.x; fx.setZ = pos.z;
    }
    const s = dfxU.value, gy = dfxGY(pos.x, pos.z, sp.y);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.055; const dx = pos.x - lx, dz = pos.z - lz, mv = Math.hypot(dx, dz) / Math.max(0.001, dt), run = Math.min(1, mv / 3.0); lx = pos.x; lz = pos.z;
      const a0 = age * 13;
      for (let k = 0; k < 2; k++) { const a = dfxRnd(a0 + k * 3.7) * 6.3;
        dfxCardEmit(sm, pos.x + (dfxRnd(a0 + k * 5) - 0.5) * 0.38, gy + 0.15 + dfxRnd(a0 + k * 7) * 0.55, pos.z + (dfxRnd(a0 + k * 9) - 0.5) * 0.38, Math.cos(a) * 0.35, 0.25, Math.sin(a) * 0.35, s, 0.42, 0.28, 0.72, 0.2, 0.34, 0.85, 0.42 * Math.max(0.35, run), dfxRnd(a0 + k * 11) * 6.3, 1.4, 0, 0.12, 0.55, 0.4, 1, 1); }
      dfxCardEmit(gl, pos.x, gy + 0.55 + dfxRnd(a0 + 2) * 0.95, pos.z, (dfxRnd(a0 + 4) - 0.5) * 0.25, 0.45, (dfxRnd(a0 + 6) - 0.5) * 0.25, s, 0.36, 0.32, 0.72, 0.28, 0.55, 1.0, 0.55, dfxRnd(a0 + 8) * 6.3, 2.0, 0, 0.08, 0.45, 0.45, 1, 1.25);
    }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.22; dfxCardEmit(gr, pos.x, gy + 0.045, pos.z, 0, 0, 0, s, 0.28, 0.75, 1.7, 0.22, 0.46, 1.0, 0.4, 0, 0, 0, 0.12, 0.35, 0, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

function yoxFakeoutPop(p) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(0.75, p.x, gy + 0.9, p.z);
  const st = dfxLayer(fx, "star3", "add", "bill", 12, false), fl = dfxLayer(fx, "magic5", "add", "bill", 14, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 22, false), ar = dfxLayer(fx, "arc1", "add", "bill", 16, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  dfxCard(st, p.x, gy + 1.05, p.z, 0, 0.3, 0, T0, 0.42, 0.7, 2.5, 0.72, 0.78, 1.0, 0.95, 0, 2.2, 0, 0.05, 0.4, 0.45, 1, 1);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.2, r = 0.12 + dfxRnd(i) * 0.2; dfxCard(fl, p.x + Math.cos(a) * r, gy + 1.0 + (dfxRnd(i + 3) - 0.5) * 0.5, p.z + Math.sin(a) * r, Math.cos(a) * 2.6, 0.6, Math.sin(a) * 2.6, T0 + 0.01, 0.34, 0.5, 1.15, 0.6, 0.55, 1.0, 0.8, a, 3.2, 0, 0.06, 0.45, 0.5, 1, 1.4); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + dfxRnd(i * 3.7) * 0.4; dfxCard(sm, p.x + Math.cos(a) * 0.18, gy + 0.6 + dfxRnd(i + 2) * 0.9, p.z + Math.sin(a) * 0.18, Math.cos(a) * 1.5, 0.7 + dfxRnd(i) * 0.5, Math.sin(a) * 1.5, T0 + 0.02, 0.6, 0.34, 1.2, 0.34, 0.3, 0.8, 0.5, dfxRnd(i * 5) * 6.3, 1.5, 0, 0.1, 0.55, 0.4, 1, 1); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.3; dfxCard(ar, p.x + Math.cos(a) * 0.2, gy + 1.0, p.z + Math.sin(a) * 0.2, Math.cos(a) * 2.2, 0.8, Math.sin(a) * 2.2, T0 + i * 0.01, 0.32, 0.36, 0.62, 0.55, 0.72, 1.0, 0.85, a, 2.5, 0, 0.05, 0.4, 0.4, 1, 1.4); }
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 0.6, 0.6, 2.2, 0.42, 0.5, 1.0, 0.5, 0.08, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Blindside: small dark-blue spiked orb with a blue trail.
function yoxBlindsideOrb() { try {
  const grp = new THREE.Group(), core = new THREE.Mesh(dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 14, 10); }), dfxSolid(0xbecfff)); core.scale.setScalar(0.1); grp.add(core);
  const shell = new THREE.Mesh(dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 14, 10); }), dfxSolid(0x0d1540)); shell.scale.setScalar(0.145); grp.add(shell);
  const glow = dfxSprite("magic5", 0x5b8cff, 0.95, 0.62); grp.add(glow); const spikeG = dfxGeom("b2cone", function () { return new THREE.ConeGeometry(1, 1, 6); }), spikeM = dfxMeshMat(null, "add", 0x6fa2ff, 0.9, false);
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(spikeG, spikeM); const v = new THREE.Vector3(Math.sin(i * 2.1), Math.cos(i * 1.3) * 0.8, Math.cos(i * 2.7)).normalize(); m.position.copy(v).multiplyScalar(0.15); m.scale.set(0.045, 0.16, 0.045); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); m.raycast = function () {}; grp.add(m); }
  scene.add(grp); const fx = dfxNew(1e9, 0, 1, 0); fx.objs.push(grp); fx.centerObj = grp;
  const tr = dfxLayer(fx, "magic5", "add", "bill", 48, true), ar = dfxLayer(fx, "arc1", "add", "bill", 24, true);
  fx._ne = 0; fx.tick = function (dt, age) { grp.rotation.y += dt * 7; grp.rotation.x += dt * 4; const s = dfxU.value; fx._ne -= dt; if (fx._ne > 0) return; fx._ne = 0.03; const p = grp.position;
    dfxCardEmit(tr, p.x, p.y, p.z, (dfxRnd(age * 9) - 0.5) * 0.35, 0.12, (dfxRnd(age * 13) - 0.5) * 0.35, s, 0.32, 0.2, 0.55, 0.42, 0.68, 1.0, 0.8, dfxRnd(age * 17) * 6.3, 1.6, 0, 0.08, 0.45, 0.5, 1, 1);
    dfxCardEmit(ar, p.x + (dfxRnd(age * 19) - 0.5) * 0.15, p.y + (dfxRnd(age * 23) - 0.5) * 0.15, p.z, (dfxRnd(age * 29) - 0.5) * 0.3, 0.2, (dfxRnd(age * 31) - 0.5) * 0.3, s, 0.22, 0.2, 0.36, 0.5, 0.75, 1.0, 0.75, 0, 2.1, 0, 0.08, 0.4, 0.5, 1, 1.4); };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Blindside pop: white-blue flash burst off a wall with blue shards, smoke and radiating arcs.
function yoxBlindsidePop(p) { try { p = dfxPP(p); const T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y - 1), fx = dfxNew(0.8, p.x, p.y + 0.2, p.z);
  const st = dfxLayer(fx, "star3", "add", "bill", 16, false), fl = dfxLayer(fx, "flare1", "add", "bill", 10, false), sh = dfxLayer(fx, "vapor3", "norm", "bill", 26, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 24, false), ar = dfxLayer(fx, "arc2", "add", "bill", 16, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  dfxCard(fl, p.x, p.y, p.z, 0, 0, 0, T0, 0.45, 0.5, 3.2, 0.9, 0.96, 1.0, 0.98, 0, 0.8, 0, 0.04, 0.35, 0.4, 1, 1);
  dfxCard(st, p.x, p.y, p.z, 0, 0, 0, T0, 0.5, 0.5, 3.6, 0.78, 0.88, 1.0, 0.95, dfxRnd(3) * 6.3, 1.8, 0, 0.04, 0.35, 0.45, 1, 1);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.3 + dfxRnd(i * 3.1) * 0.5, e = (dfxRnd(i * 5.3) - 0.5) * 2.0, v = 4.2 + dfxRnd(i * 1.7) * 5.2, ce = Math.cos(e);
    dfxCard(sh, p.x, p.y, p.z, Math.cos(a) * ce * v, Math.sin(e) * v + 0.8, Math.sin(a) * ce * v, T0 + 0.01, 0.55 + dfxRnd(i * 2) * 0.25, 0.2, 0.08, 0.42 + dfxRnd(i) * 0.2, 0.62 + dfxRnd(i + 2) * 0.22, 1.0, 0.9, a, 4.5, 5.5, 0.03, 0.5, 0.35, 0, 1); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + dfxRnd(i * 4.1) * 0.4, r = 0.14 + dfxRnd(i + 3) * 0.3; dfxCard(sm, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.5, p.z + Math.sin(a) * r * 0.4, Math.cos(a) * 1.7, 0.35 + dfxRnd(i) * 0.4, Math.sin(a) * 1.7 + 0.6, T0 + 0.02, 0.62, 0.34, 1.25, 0.36, 0.42, 0.95, 0.46, dfxRnd(i * 7) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3 + 0.3, rr = 0.45 + dfxRnd(i + 9) * 0.45; dfxCard(ar, p.x, p.y, p.z, Math.cos(a) * rr, 0.45 + dfxRnd(i) * 0.4, Math.sin(a) * rr, T0 + i * 0.012, 0.36, 0.55, 0.95, 0.62, 0.8, 1.0, 0.85, a, 2.8, 0, 0.05, 0.45, 0.45, 1, 1.7); }
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 0.7, 0.7, 2.6, 0.5, 0.66, 1.0, 0.45, 0.08, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Gatecrash: rift orb + rift tear anchor with glowing edges, teleport burst, fake decal.
function yoxGatecrashOrb() { try {
  const grp = new THREE.Group(), core = new THREE.Mesh(dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 14, 10); }), dfxSolid(0x1a2a66)); core.scale.set(0.16, 0.26, 0.08); grp.add(core);
  const rim = dfxSprite("magic5", 0x5590ff, 0.9, 0.78); rim.scale.set(0.62, 0.95, 1); grp.add(rim);
  scene.add(grp); const fx = dfxNew(1e9, 0, 1, 0); fx.objs.push(grp); fx.centerObj = grp;
  const tr = dfxLayer(fx, "magic5", "add", "bill", 48, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 36, true), ar = dfxLayer(fx, "arc1", "add", "bill", 20, true);
  fx._ne = 0; fx.tick = function (dt, age) { grp.rotation.y += dt * 5; const p = grp.position, s = dfxU.value; fx._ne -= dt; if (fx._ne > 0) return; fx._ne = 0.035;
    for (let k = 0; k < 2; k++) { dfxCardEmit(tr, p.x, p.y, p.z, (dfxRnd(age * 7 + k) - 0.5) * 0.5, 0.15, (dfxRnd(age * 11 + k) - 0.5) * 0.5, s, 0.36, 0.22, 0.62, 0.36, 0.62, 1.0, 0.78, dfxRnd(age * 13 + k) * 6.3, 1.8, 0, 0.08, 0.45, 0.5, 1, 1.5);
      dfxCardEmit(sm, p.x, p.y, p.z, (dfxRnd(age * 17 + k) - 0.5) * 0.4, 0.25, (dfxRnd(age * 19 + k) - 0.5) * 0.4, s, 0.42, 0.26, 0.78, 0.14, 0.18, 0.45, 0.6, dfxRnd(age * 23 + k) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
    dfxCardEmit(ar, p.x + (dfxRnd(age * 29) - 0.5) * 0.3, p.y + (dfxRnd(age * 31) - 0.5) * 0.35, p.z, 0, 0.25, 0, s, 0.24, 0.34, 0.56, 0.5, 0.75, 1.0, 0.72, 0, 2.0, 0, 0.08, 0.4, 0.45, 1, 1.6); };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

function yoxGatecrashAnchor(p, seconds) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), ttl = Math.max(1, seconds || 30), T0 = dfxU.value, fx = dfxNew(ttl, p.x, gy + 1.15, p.z);
  const grp = new THREE.Group(); grp.position.set(p.x, gy + 1.15, p.z); scene.add(grp); fx.objs.push(grp);
  const tearG = dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 16, 12); });
  const dark = new THREE.Mesh(tearG, dfxSolid(0x02030c)); dark.scale.set(0.26, 1.02, 0.05); dark.raycast = function () {}; grp.add(dark);
  const planeG = dfxGeom("b2plane", function () { return new THREE.PlaneGeometry(1, 1); });
  const edgeM = dfxMeshMat("arc2", "add", 0x4f8cff, 0.95, false), stripM = dfxMeshMat(null, "add", 0xcfe6ff, 0.95, false), midM = dfxMeshMat("magic5", "add", 0x3f7dff, 0.7, false);
  for (let sd = -1; sd <= 1; sd += 2) {
    const e = new THREE.Mesh(planeG, edgeM); e.scale.set(0.34, 1.55, 1); e.position.set(sd * 0.16, 0, 0.04); e.rotation.z = sd * -0.06; e.raycast = function () {}; grp.add(e);
    const strip = new THREE.Mesh(planeG, stripM); strip.scale.set(0.035, 1.9, 1); strip.position.set(sd * 0.27, 0.02, 0.06); strip.rotation.z = sd * -0.08; strip.raycast = function () {}; grp.add(strip);
    const gl = dfxSprite("star3", 0x9cc8ff, 0.9, 0.3); gl.position.set(sd * 0.24, 0.78, 0.08); grp.add(gl); const gl2 = dfxSprite("star3", 0x6fa6ff, 0.8, 0.24); gl2.position.set(sd * 0.2, -0.84, 0.08); grp.add(gl2);
    const side = new THREE.Mesh(planeG, midM); side.scale.set(0.14, 1.25, 1); side.position.set(sd * 0.1, -0.02, 0.07); side.raycast = function () {}; grp.add(side);
  }
  const core = dfxSprite("flare1", 0x5f9cff, 0.65, 0.6); core.scale.set(0.9, 2.2, 1); core.position.z = 0.05; grp.add(core);
  const bg = dfxLayer(fx, "arc2", "add", "bill", 22, false), ar = dfxLayer(fx, "arc1", "add", "bill", 20, false), sm = dfxLayer(fx, "vapor3", "norm", "bill", 24, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  for (let i = 0; i < 12; i++) { const a = dfxRnd(i * 3.1 + 1) * 6.3, r = 0.18 + dfxRnd(i * 1.7) * 0.5, h = 0.3 + dfxRnd(i * 2.3 + 4) * 1.55;
    dfxCard(bg, p.x + Math.cos(a) * r, gy + h, p.z + Math.sin(a) * r, 0, 0.1, 0, T0 + dfxRnd(i * 5) * 1.1, 0.75 + dfxRnd(i * 2) * 0.35, 0.42, 0.95, 0.32, 0.58, 1.0, 0.62, dfxRnd(i * 7) * 6.3, 1.2, 0, 0.18, 0.65, 0.4, 1, 1.8);
    if (i < 9) dfxCard(ar, p.x + Math.cos(a) * (r + 0.1), gy + h, p.z + Math.sin(a) * (r + 0.1), 0, 0.2, 0, T0 + dfxRnd(i * 9) * 1.4, 0.42 + dfxRnd(i) * 0.25, 0.32, 0.64, 0.5, 0.76, 1.0, 0.72, 0, 2.4, 0, 0.1, 0.5, 0.45, 1, 1.7); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3; dfxCard(sm, p.x + Math.cos(a) * 0.18, gy + 0.5 + dfxRnd(i + 2) * 1.3, p.z + Math.sin(a) * 0.18, Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3, T0 + dfxRnd(i * 4) * 1.2, 1.1, 0.38, 1.05, 0.06, 0.09, 0.32, 0.55, dfxRnd(i * 7) * 6.3, 0.45, 0, 0.2, 0.6, 0.4, 1, 1); }
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 0.9, 0.85, 2.5, 0.32, 0.56, 1.0, 0.45, 0.1, 0.4, 0);
  fx.tick = function (dt, age) { const left = fx.ttl - age, k = left < 0.6 ? Math.max(0, left / 0.6) : Math.min(1, age / 0.4), pulse = 0.86 + 0.14 * Math.sin(dfxU.value * 6); grp.scale.set(k * pulse, k * pulse, k * pulse); core.material.opacity = 0.55 * k; };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

function yoxGatecrashTP(p) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(0.95, p.x, gy + 1.0, p.z);
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), gl = dfxLayer(fx, "arc2", "add", "bill", 20, false), ar = dfxLayer(fx, "arc1", "add", "bill", 22, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.3 + dfxRnd(i * 2.7) * 0.3, r = 0.15 + dfxRnd(i * 1.9) * 0.42, h = 0.15 + dfxRnd(i * 3.1) * 1.8;
    dfxCard(sm, p.x + Math.cos(a) * r, gy + h, p.z + Math.sin(a) * r, -Math.cos(a) * 1.7, 0.65, -Math.sin(a) * 1.7, T0 + 0.01 + dfxRnd(i) * 0.08, 0.52, 0.36, 1.05, 0.1, 0.14, 0.42, 0.66, dfxRnd(i * 5) * 6.3, 1.8, 0, 0.08, 0.5, 0.45, 1, 1);
    dfxCard(gl, p.x + Math.cos(a) * r * 0.7, gy + h, p.z + Math.sin(a) * r * 0.7, -Math.cos(a) * 1.5, 0.55, -Math.sin(a) * 1.5, T0 + 0.01, 0.4, 0.36, 0.85, 0.45, 0.68, 1.0, 0.78, a, 2.4, 0, 0.06, 0.45, 0.5, 1, 1.7); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + dfxRnd(i * 3.7) * 0.4, r = 0.4 + dfxRnd(i + 2) * 0.5; dfxCard(ar, p.x + Math.cos(a) * 0.2, gy + 0.9, p.z + Math.sin(a) * 0.2, Math.cos(a) * r, 0.6 + dfxRnd(i) * 0.5, Math.sin(a) * r, T0 + i * 0.012, 0.36, 0.4, 0.76, 0.55, 0.78, 1.0, 0.85, a, 2.5, 0, 0.06, 0.45, 0.45, 1, 1.6); }
  dfxCard(st, p.x, gy + 0.95, p.z, 0, 0, 0, T0, 0.36, 0.6, 2.1, 0.7, 0.86, 1.0, 0.9, 0, 2.2, 0, 0.05, 0.4, 0.45, 1, 1);
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 0.8, 0.7, 2.4, 0.36, 0.6, 1.0, 0.48, 0.08, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

function yoxGatecrashFake(p, seconds) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), ttl = Math.max(1, seconds || 30), T0 = dfxU.value, fx = dfxNew(ttl, p.x, gy + 0.1, p.z);
  const gl = dfxLayer(fx, "arc2", "add", "ground", 6, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 8, false), sl = dfxLayer(fx, "slash4", "add", "bill", 6, false);
  dfxGroundAdd(gl, p.x, gy + 0.045, p.z, T0, ttl, 0.7, 1.6, 0.22, 0.45, 1.0, 0.42, 0.25, 0.5, 0); dfxGroundAdd(gl, p.x, gy + 0.05, p.z, T0, ttl, 0.25, 0.8, 0.5, 0.75, 1.0, 0.5, 0.3, 0.5, 0);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.3; dfxCard(sm, p.x + Math.cos(a) * 0.3, gy + 0.25, p.z + Math.sin(a) * 0.3, Math.cos(a) * 0.15, 0.18, Math.sin(a) * 0.15, T0 + i * 0.9, ttl * 0.8, 0.35, 0.75, 0.16, 0.26, 0.7, 0.32, a, 0.7, 0, 0.2, 0.6, 0.35, 1, 1); }
  dfxCard(sl, p.x, gy + 0.55, p.z, 0, 0, 0, T0, ttl, 0.34, 0.42, 0.42, 0.66, 1.0, 0.5, 0, 0.4, 0, 0.2, 0.6, 0.35, 1, 2.2);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Dimensional Drift: blue rift glow around Yoru + the rift mask pulled to his face.
function yoxDriftMask(grp) {
  const face = new THREE.Mesh(dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 16, 12); }), dfxSolid(0x0c1838)); face.scale.set(0.17, 0.22, 0.085); face.raycast = function () {}; grp.add(face);
  const plate = new THREE.Mesh(dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 16, 12); }), dfxMeshMat("arc2", "add", 0x3e7dff, 0.55, false)); plate.scale.set(0.21, 0.26, 0.075); plate.position.z = 0.025; plate.raycast = function () {}; grp.add(plate);
  const eyeM = dfxMeshMat(null, "add", 0x9fe0ff, 0.98, false);
  for (let s = -1; s <= 1; s += 2) { const e = new THREE.Mesh(dfxGeom("b2box", function () { return new THREE.BoxGeometry(1, 1, 1); }), eyeM); e.scale.set(0.085, 0.03, 0.02); e.position.set(s * 0.07, 0.04, 0.118); e.rotation.z = s * -0.28; e.raycast = function () {}; grp.add(e);
    const brow = new THREE.Mesh(dfxGeom("b2box", function () { return new THREE.BoxGeometry(1, 1, 1); }), eyeM); brow.scale.set(0.012, 0.12, 0.02); brow.position.set(s * 0.075, -0.01, 0.12); brow.rotation.z = s * 0.3; brow.raycast = function () {}; grp.add(brow);
    const horn = new THREE.Mesh(dfxGeom("b2cone", function () { return new THREE.ConeGeometry(1, 1, 6); }), dfxSolid(0x1b3f88)); horn.scale.set(0.055, 0.26, 0.06); horn.position.set(s * 0.13, 0.17, 0.01); horn.rotation.z = -s * 0.38; horn.raycast = function () {}; grp.add(horn); }
  const mouth = new THREE.Mesh(dfxGeom("b2box", function () { return new THREE.BoxGeometry(1, 1, 1); }), dfxMeshMat(null, "add", 0x4d8cff, 0.75, false)); mouth.scale.set(0.1, 0.012, 0.02); mouth.position.set(0, -0.115, 0.115); mouth.raycast = function () {}; grp.add(mouth);
  const glow = dfxSprite("magic5", 0x4f8cff, 0.75, 0.72); glow.position.z = 0.08; glow.scale.set(0.52, 0.72, 1); grp.add(glow);
}
function yoxDriftEnter(p) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(1.35, p.x, gy + 1.2, p.z);
  const grp = new THREE.Group(); grp.position.set(p.x, gy + 1.52, p.z); yoxDriftMask(grp); scene.add(grp); fx.objs.push(grp);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), gl = dfxLayer(fx, "arc2", "add", "bill", 22, false), ar = dfxLayer(fx, "arc1", "add", "bill", 20, false), gr = dfxLayer(fx, "light1", "add", "ground", 6, false);
  for (let i = 0; i < 18; i++) { const a = dfxRnd(i * 2.7 + 3) * 6.3, r = 0.25 + dfxRnd(i * 1.9) * 0.55, h = 0.25 + dfxRnd(i * 3.3) * 1.65;
    dfxCard(vp, p.x + Math.cos(a) * r, gy + h, p.z + Math.sin(a) * r, -Math.cos(a) * 1.4, 0.8, -Math.sin(a) * 1.4, T0 + dfxRnd(i) * 0.12, 0.62, 0.3, 1.05, 0.16, 0.24, 0.66, 0.5, dfxRnd(i * 5) * 6.3, 1.8, 0, 0.08, 0.55, 0.4, 1, 1);
    if (i < 12) dfxCard(gl, p.x + Math.cos(a) * r * 0.7, gy + h, p.z + Math.sin(a) * r * 0.7, -Math.cos(a) * 1.5, 0.7, -Math.sin(a) * 1.5, T0 + dfxRnd(i * 7) * 0.15, 0.45, 0.34, 0.85, 0.38, 0.62, 1.0, 0.7, a, 2.4, 0, 0.06, 0.45, 0.45, 1, 1.6); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.3 + 0.3, r = 0.35 + dfxRnd(i + 5) * 0.4; dfxCard(ar, p.x + Math.cos(a) * 0.2, gy + 0.4 + dfxRnd(i + 7) * 1.5, p.z + Math.sin(a) * 0.2, Math.cos(a) * r, 0.7, Math.sin(a) * r, T0 + i * 0.025, 0.34, 0.32, 0.62, 0.5, 0.75, 1.0, 0.8, a, 2.6, 0, 0.06, 0.45, 0.45, 1, 1.6); }
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 0.95, 0.8, 2.7, 0.4, 0.62, 1.0, 0.42, 0.08, 0.42, 0);
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.35), out = age > fx.ttl - 0.35 ? Math.max(0, (fx.ttl - age) / 0.35) : 1; grp.scale.setScalar(k * out); grp.position.y = gy + 1.52 + Math.sin(age * 3.1) * 0.04; grp.rotation.y = Math.sin(age * 1.6) * 0.25; };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function yoxDriftExit(p) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(0.75, p.x, gy + 1.1, p.z);
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 22, false), gl = dfxLayer(fx, "arc2", "add", "bill", 12, false), ar = dfxLayer(fx, "arc1", "add", "bill", 12, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3, r = 0.2 + dfxRnd(i * 1.7) * 0.4; dfxCard(sm, p.x + Math.cos(a) * 0.16, gy + 0.5 + dfxRnd(i + 2) * 1.0, p.z + Math.sin(a) * 0.16, Math.cos(a) * 1.8, 0.7, Math.sin(a) * 1.8, T0 + 0.01, 0.5, 0.3, 0.95, 0.2, 0.3, 0.7, 0.55, dfxRnd(i * 5) * 6.3, 1.5, 0, 0.08, 0.5, 0.45, 1, 1); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3 + 0.4; dfxCard(ar, p.x, gy + 0.95, p.z, Math.cos(a) * 2.2, 0.7, Math.sin(a) * 2.2, T0 + i * 0.012, 0.3, 0.34, 0.6, 0.5, 0.75, 1.0, 0.8, a, 2.4, 0, 0.06, 0.45, 0.45, 1, 1.6); }
  dfxCard(gl, p.x, gy + 1.0, p.z, 0, 0, 0, T0, 0.34, 0.5, 1.6, 0.55, 0.76, 1.0, 0.85, 0, 2, 0, 0.05, 0.4, 0.45, 1, 1);
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 0.55, 0.6, 1.9, 0.34, 0.55, 1.0, 0.38, 0.08, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// ---------- NEON ----------
// Fast Lane: two blue energy walls that slide forward along the missile path. Keeps the old
// neoxFLPlan contract and returns {fx, end} with fx.objs[0] anchored at the floor under the caster.
var DFX_FLWALL_VS = "varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
var DFX_FLWALL_FS = "uniform float uT;varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y);}void main(){float x=vP.x+0.5,y=vP.y+0.5,t=uT;float n1=nz(vec2(x*46.0-t*2.4,y*8.0+t*0.7));float n2=nz(vec2(x*18.0+t*1.4,y*3.2-t*0.5));float top=0.935+0.06*(n1-0.5)+0.03*sin(x*92.0-t*17.0);float el=0.018+0.05*max(0.0,n2-0.42)*sin(y*22.0+t*7.0);float er=0.982-0.05*max(0.0,n2-0.42)*sin(y*19.0-t*6.0);float tm=smoothstep(top+0.01,top-0.006,y);float em=smoothstep(el-0.004,el+0.012,x)*smoothstep(er+0.004,er-0.012,x);if(tm<0.03||em<0.03)discard;float f1=nz(vec2(x*24.0-t*3.4,y*5.0+t*1.1));float f2=nz(vec2(x*74.0+t*5.2,y*13.0-t*2.3));float st=0.5+0.5*sin(x*78.0-t*24.0+f1*6.0+y*4.0);float core=exp(-pow((y-0.46)/0.23,2.0));float cs=exp(-pow((y-0.46)/0.085,2.0));float et=smoothstep(0.88,0.96,y);float eb=smoothstep(0.12,0.0,y);float rim=smoothstep(0.07,0.0,x)+smoothstep(0.93,1.0,x);vec3 deep=vec3(0.015,0.16,0.86);vec3 mid=vec3(0.04,0.48,1.0);vec3 hot=vec3(0.76,0.97,1.0);vec3 col=mix(deep,mid,clamp(f1*0.8+st*0.35,0.0,1.0));col=mix(col,hot,clamp(core*0.72+cs*0.62+et*0.62+eb*0.4+rim*0.4+(f2-0.5)*0.35,0.0,1.0));gl_FragColor=vec4(col,1.0);}";
var DFX_FLCORE_VS = "varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
var DFX_FLCORE_FS = "uniform float uT;varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y);}void main(){float x=vP.x+0.5,y=vP.y+0.5,t=uT;float n=nz(vec2(x*26.0-t*3.6,y*3.0));float b=exp(-pow((y-0.5)/0.24,2.0));float l=pow(1.0-abs(y-0.5)*2.0,2.5);float f=0.72+0.28*sin(x*58.0-t*15.0+n*5.0);float a=(0.25+0.5*b+0.45*l)*f;if(a<0.02)discard;gl_FragColor=vec4(vec3(0.68,0.94,1.0),clamp(a,0.0,1.0));}";
function neoxFastLane(o, yaw, seconds) { try {
  const origin = dfxPP(o), yw = yaw || 0, ttl = Math.max(0.6, seconds || 6);
  const dir = { x: -Math.sin(yw), z: -Math.cos(yw) };
  let plan = null; try { if (typeof neoxFLPlan === "function") plan = neoxFLPlan(origin, dir); } catch (e) {}
  if (!plan) plan = { len: 30, back: 1.5, ref: origin.y || 0, ys: [[], []], n: 0 };
  const LEN = Math.max(2, (plan.len || 30) + (plan.back || 1.5)), back = plan.back || 1.5, base = plan.n ? plan.ref : (Number.isFinite(origin.y) ? origin.y : 0), T0 = dfxU.value;
  const slideG = new THREE.Group(); slideG.position.set(origin.x, base, origin.z); scene.add(slideG);
  const midS = (plan.len - back) * 0.5, cx = origin.x + dir.x * midS, cz = origin.z + dir.z * midS;
  const fx = dfxNew(ttl, cx, base + 1.3, cz); fx.objs.push(slideG); fx.centerObj = slideG;
  const sx = -dir.z, sz = dir.x, GAP = 1.75, H = 4.4, TH = 0.34;
  let wallMat = dfxMatCache["b2FLWallM"];
  if (!wallMat) { wallMat = new THREE.ShaderMaterial({ uniforms: { uT: dfxU }, vertexShader: DFX_FLWALL_VS, fragmentShader: DFX_FLWALL_FS, transparent: false, depthWrite: true, depthTest: true, blending: THREE.NoBlending, side: THREE.FrontSide, fog: false, toneMapped: false }); wallMat.userData.dfxShared = 1; dfxMatCache["b2FLWallM"] = wallMat; }
  let coreMat = dfxMatCache["b2FLCoreM"];
  if (!coreMat) { coreMat = new THREE.ShaderMaterial({ uniforms: { uT: dfxU }, vertexShader: DFX_FLCORE_VS, fragmentShader: DFX_FLCORE_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); coreMat.userData.dfxShared = 1; dfxMatCache["b2FLCoreM"] = coreMat; }
  let lineMat = dfxMatCache["b2FLLineM"];
  if (!lineMat) { lineMat = new THREE.MeshBasicMaterial({ color: 0xb8eeff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }); lineMat.userData.dfxShared = 1; dfxMatCache["b2FLLineM"] = lineMat; }
  let footMat = dfxMatCache["b2FLFootM"];
  if (!footMat) { footMat = new THREE.MeshBasicMaterial({ color: 0x2f9cff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }); footMat.userData.dfxShared = 1; dfxMatCache["b2FLFootM"] = footMat; }
  const boxG = dfxGeom("b2FLbox", function () { return new THREE.BoxGeometry(1, 1, 1); });
  for (let side = 0; side < 2; side++) { const sg = side === 0 ? -1 : 1, ox = dir.x * midS + sx * sg * GAP, oz = dir.z * midS + sz * sg * GAP;
    const wm = new THREE.Mesh(boxG, wallMat); wm.position.set(ox, H * 0.5, oz); wm.rotation.y = yw + Math.PI / 2; wm.scale.set(LEN, H, TH); wm.renderOrder = 1; wm.raycast = function () {}; slideG.add(wm);
    const cm = new THREE.Mesh(boxG, coreMat); cm.position.set(ox, H * 0.46, oz); cm.rotation.y = yw + Math.PI / 2; cm.scale.set(LEN * 0.985, H * 0.62, TH + 0.28); cm.renderOrder = 2; cm.raycast = function () {}; slideG.add(cm);
    const lm = new THREE.Mesh(boxG, lineMat); lm.position.set(ox, 0.065, oz); lm.rotation.y = yw + Math.PI / 2; lm.scale.set(LEN, 0.05, 0.16); lm.renderOrder = 2; lm.raycast = function () {}; slideG.add(lm);
    const fm = new THREE.Mesh(boxG, footMat); fm.position.set(ox, 0.045, oz); fm.rotation.y = yw + Math.PI / 2; fm.scale.set(LEN, 0.03, 0.62); fm.renderOrder = 2; fm.raycast = function () {}; slideG.add(fm);
  }
  const fl = dfxLayer(fx, "flare1", "add", "bill", 8, false), st = dfxLayer(fx, "star3", "add", "bill", 8, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  dfxCard(fl, origin.x, base + 1.1, origin.z, 0, 0, 0, T0, 0.45, 1.4, 3.4, 0.5, 0.82, 1.0, 0.85, 0, 1.6, 0, 0.04, 0.4, 0.5, 1, 1);
  dfxCard(st, origin.x, base + 1.3, origin.z, 0, 0, 0, T0 + 0.01, 0.38, 1.0, 2.4, 0.72, 0.92, 1.0, 0.9, 0, 2.0, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxGroundAdd(gr, origin.x, base + 0.05, origin.z, T0, 0.55, 1.2, 2.8, 0.3, 0.66, 1.0, 0.55, 0.08, 0.45, 0, 0);
  const slideDist = LEN * 0.34;
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.55), e = 1 - (1 - k) * (1 - k) * (1 - k), off = -slideDist * (1 - e); slideG.position.set(origin.x + dir.x * off, base, origin.z + dir.z * off); };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Relay Bolt: bouncing blue bolt + electrified ground burst with a stun ring of lightning.
function neoxRelayBolt(o, p, opts) { try {
  opts = opts || {}; const from = dfxPP(o), to = dfxPP(p), R = opts.radius || 4.5;
  const hits = (Array.isArray(opts.hits) && opts.hits.length ? opts.hits : [{ p: to, g: to, t: opts.flyT || 0.28 }]).map(function (h) {
    const hp = dfxPP(h.p || to), hg = dfxPP(h.g || h.p || to); return { px: hp.x, py: hp.y, pz: hp.z, gx: hg.x, gy: hg.y, gz: hg.z, t: +h.t || 0, burst: false };
  });
  const wind = Array.isArray(opts.hits) && opts.hits.length ? (opts.wind != null ? +opts.wind : 1) : 0, tr = Array.isArray(opts.tr) && opts.tr.length > 1 ? opts.tr : null;
  const flyT = hits[hits.length - 1].t || 0.28, age0 = Math.max(0, +opts.age0 || 0), ttl = Math.max(0.8, flyT + wind + 2.7), T0 = dfxU.value - age0;
  const orb = new THREE.Group();
  const core = new THREE.Mesh(dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 12, 8); }), b2Mat(0xcaf4ff, true, 1)); core.scale.setScalar(0.075); orb.add(core);
  const halo = dfxSprite("flare1", 0x4fb8ff, 0.95, 0.52); orb.add(halo); scene.add(orb);
  const fx = dfxNew(ttl, to.x, (to.y || 0) + 1, to.z); fx.objs.push(orb); fx.centerObj = orb;
  const trl = dfxLayer(fx, "magic5", "add", "bill", 96, true), arcL = dfxLayer(fx, "arc1", "add", "bill", 80, true), arcB = dfxLayer(fx, "arc3", "add", "bill", 64, false),
    ringL = dfxLayer(fx, "light1", "add", "ground", 24, false), mag = dfxLayer(fx, "arc2", "add", "ground", 24, false), smoke = dfxLayer(fx, "vapor2", "norm", "bill", 36, false),
    st = dfxLayer(fx, "star3", "add", "bill", 24, false), sp = dfxLayer(fx, "spark1", "add", "bill", 48, false), gr = dfxLayer(fx, "light1", "add", "ground", 24, false), gsc = dfxLayer(fx, "vapor3", "norm", "ground", 16, false);
  // flight trail
  for (let i = 0; i < 20; i++) { const k = i / 20, x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k + Math.sin(k * 3.14) * 0.6, z = from.z + (to.z - from.z) * k;
    dfxCard(trl, x, y, z, 0, 0, 0, T0 + k * flyT, 0.22, 0.3, 0.55, 0.3, 0.68, 1.0, 0.62, dfxRnd(i) * 6.3, 1.8, 0, 0.1, 0.35, 0.6, 1, 1.4); }
  // ground zones: pre-charge crackle at each impact + burst after windup
  for (let zi = 0; zi < hits.length; zi++) { const h = hits[zi], t0 = h.t, gx = h.gx, gy = h.gy + 0.05, gz = h.gz;
    dfxCard(gsc, gx, gy, gz, 0, 0, 0, T0 + t0 + wind, 2.2, R * 1.1, R * 1.65, 0.1, 0.3, 0.62, 0.5, 0, 0, 0, 0.12, 0.4, 0, 1, 1);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.3 + zi * 1.2; dfxCard(arcL, gx + Math.cos(a) * R * 0.35, gy + 0.14, gz + Math.sin(a) * R * 0.35, 0, 0.15, 0, T0 + t0, 0.55, 0.45, 0.7, 0.34, 0.7, 1.0, 0.7, a, 2.0, 0, 0.15, 0.15, 0.5, 1, 2.2); }
    dfxCard(ringL, gx, gy + 0.07, gz, 0, 0, 0, T0 + t0, Math.max(0.4, wind + 0.8), R * 0.25, R * 1.75, 0.25, 0.62, 1.0, 0.6, 0, 0, 0, 0.15, 0.1, 0, 1, 1);
    dfxCard(mag, gx, gy + 0.075, gz, 0, 0, 0, T0 + t0 + wind, 1.0, 0.3, R * 2.0, 0.35, 0.72, 1.0, 0.75, 0, 0, 0, 0.16, 0.16, 0, 1, 1);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.3 + 0.4, r = R * (0.3 + dfxRnd(i + zi * 5) * 0.6); dfxCard(smoke, gx + Math.cos(a) * r * 0.5, gy + 0.28, gz + Math.sin(a) * r * 0.5, Math.cos(a) * 1.0, 0.45, Math.sin(a) * 1.0, T0 + t0 + wind + dfxRnd(i) * 0.08, 0.82, 0.55, 1.45, 0.3, 0.55, 0.95, 0.42, dfxRnd(i * 7) * 6.3, 1.2, 0, 0.12, 0.55, 0.4, 1, 1); }
  }
  fx._nt = 0; fx._b = new Uint8Array(hits.length);
  fx.tick = function (dt, age) { const t = age + age0;
    if (t < flyT) { orb.visible = true; let q = null; try { if (tr && typeof SovaBolt !== "undefined" && SovaBolt.at) { q = [0, 0, 0]; SovaBolt.at(tr, t, q); } } catch (e) {}
      if (q) orb.position.set(q[0], q[1], q[2]); else { const k = Math.min(1, t / Math.max(0.01, flyT)); orb.position.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + Math.sin(k * 3.14159) * 0.55, from.z + (to.z - from.z) * k); }
      orb.rotation.y += dt * 12; fx._nt -= dt; if (fx._nt <= 0) { fx._nt = 0.024; const p = orb.position, s = dfxU.value;
        dfxCardEmit(trl, p.x, p.y, p.z, (dfxRnd(t * 23) - 0.5) * 0.45, 0.12, (dfxRnd(t * 29) - 0.5) * 0.45, s, 0.3, 0.24, 0.62, 0.35, 0.7, 1.0, 0.82, dfxRnd(t * 31) * 6.3, 2.0, 0, 0.08, 0.4, 0.55, 1, 1.5);
        dfxCardEmit(arcL, p.x + (dfxRnd(t * 37) - 0.5) * 0.26, p.y + (dfxRnd(t * 41) - 0.5) * 0.26, p.z + (dfxRnd(t * 43) - 0.5) * 0.26, (dfxRnd(t * 47) - 0.5) * 0.5, 0.2, (dfxRnd(t * 53) - 0.5) * 0.5, s, 0.22, 0.3, 0.52, 0.55, 0.82, 1.0, 0.78, 0, 2.4, 0, 0.08, 0.4, 0.5, 1, 1.6); }
    } else orb.visible = false;
    for (let zi = 0; zi < hits.length; zi++) { const h = hits[zi]; if (fx._b[zi]) continue; if (t < h.t + wind) continue; fx._b[zi] = 1; // burst zone
      const gy = h.gy, gx = h.gx, gz = h.gz, s = dfxU.value, b = T0 + h.t + wind;
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3 + 0.25, rr = R * 0.85;
        dfxCardEmit(arcB, gx + Math.cos(a) * 0.4, gy + 0.55, gz + Math.sin(a) * 0.4, Math.cos(a) * rr * 0.7, 2.6 + dfxRnd(i + zi * 3) * 2.6, Math.sin(a) * rr * 0.7, s, 0.52, 1.15, 1.85, 0.42, 0.75, 1.0, 0.9, a, 2.2, 0, 0.06, 0.45, 0.5, 1, 1.9);
        const a2 = a + 0.4; dfxCardEmit(arcL, gx + Math.cos(a2) * (rr * 0.55), gy + 0.22, gz + Math.sin(a2) * (rr * 0.55), 0, 0.5, 0, s, 0.5, 0.5, 0.86, 0.42, 0.72, 1.0, 0.78, a2, 1.8, 0, 0.1, 0.2, 0.5, 1, 2.3); }
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + 0.15, v = 4.5 + dfxRnd(i + zi * 7) * 4.5; dfxCardEmit(sp, gx + Math.cos(a) * 0.25, gy + 0.35, gz + Math.sin(a) * 0.25, Math.cos(a) * v, 1.8 + dfxRnd(i + zi) * 3.4, Math.sin(a) * v, s, 0.45, 0.16, 0.05, 0.72, 0.92, 1.0, 0.95, a, 4.5, 9, 0.04, 0.4, 0.4, 1, 1); }
      dfxCardEmit(st, gx, gy + 0.65, gz, 0, 0, 0, s, 0.42, 0.85, R * 1.45, 0.62, 0.86, 1.0, 0.92, 0, 2.0, 0, 0.05, 0.35, 0.45, 1, 1);
      dfxCardEmit(arcL, gx, gy + 0.35, gz, 0, 0, 0, s, 0.55, 1.6, R * 1.9, 0.45, 0.75, 1.0, 0.85, 0, 0.8, 0, 0.08, 0.3, 0.55, 1, 1.6);
      dfxCardEmit(ringL, gx, gy + 0.055, gz, 0, 0, 0, s, 1.0, R * 0.7, R * 2.6, 0.35, 0.72, 1.0, 0.72, 0, 0, 0, 0.12, 0.12, 0, 1, 1);
      dfxGroundAdd(gr, gx, gy + 0.06, gz, s, 0.8, R * 0.9, R * 2.2, 0.35, 0.65, 1.0, 0.5, 0.1, 0.35, 0); }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// High Gear: persistent electric sparks at feet and hands (getPos() each tick) + foot ground glow.
function neoxHighGear(getPos, opts) { try {
  const fp = !!(opts && opts.fp), root = new THREE.Group(); scene.add(root);
  const fx = dfxNew(1e9, 0, 0, 0); fx.objs.push(root); fx.centerObj = root;
  const arc = dfxLayer(fx, "arc1", "add", "bill", 48, true), sc = dfxLayer(fx, "spark4", "add", "bill", 48, true), gl = dfxLayer(fx, "light1", "add", "bill", 24, true),
    sp = dfxLayer(fx, "spark1", "add", "bill", 32, true), gr = dfxLayer(fx, "light1", "add", "ground", 8, true);
  const halo = dfxSprite("magic5", 0x4fc0ff, 0.35, 0.9); halo.position.y = 1.0; root.add(halo); halo.visible = !fp;
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { let p = null; try { p = typeof getPos === "function" ? getPos() : getPos; } catch (e) {} if (!p) p = root.position;
    const px = p.x || 0, py = p.y || 0, pz = p.z || 0, gy = dfxGY(px, pz, py); root.position.set(px, py, pz);
    const s = dfxU.value, a0 = age * 13; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.04;
      // feet sparks: both sides close to the ground
      for (let k = 0; k < 2; k++) { const sd = k ? 1 : -1, ax = px + sd * (0.18 + dfxRnd(a0 + k) * 0.16), az = pz + (dfxRnd(a0 + 3 + k) - 0.5) * 0.35, ay = gy + 0.08 + dfxRnd(a0 + 7 + k) * 0.35;
        dfxCardEmit(arc, ax, ay, az, (dfxRnd(a0 + 11 + k) - 0.5) * 1.1, 0.45 + dfxRnd(a0 + 13 + k) * 0.7, (dfxRnd(a0 + 17 + k) - 0.5) * 1.1, s, 0.24, 0.34, 0.6, 0.45, 0.78, 1.0, 0.82, dfxRnd(a0 + 19 + k) * 6.3, 2.8, 0, 0.08, 0.4, 0.45, 1, 1.6);
        dfxCardEmit(sc, ax, ay, az, (dfxRnd(a0 + 23 + k) - 0.5) * 1.8, 0.8 + dfxRnd(a0 + 29 + k) * 1.2, (dfxRnd(a0 + 31 + k) - 0.5) * 1.8, s, 0.3, 0.2, 0.08, 0.55, 0.86, 1.0, 0.92, a0, 4.2, 6, 0.04, 0.45, 0.45, 1, 1);
        if (Math.sin(age * 17 + k * 2.4) > 0.55) dfxCardEmit(sp, ax, gy + 0.05, az, sd * 1.7, 0.6, (dfxRnd(a0 + 37) - 0.5) * 1.2, s, 0.24, 0.16, 0.06, 0.65, 0.9, 1.0, 0.9, 0, 4.5, 8, 0.04, 0.4, 0.4, 1, 1); }
      // hand arcs (skip in first person: they would orbit the camera)
      if (!fp) { for (let k = 0; k < 2; k++) { const sd = k ? 1 : -1, ax = px + sd * 0.42, ay = gy + 1.15 + Math.sin(age * 9 + k * 2) * 0.1, az = pz + 0.12;
          dfxCardEmit(arc, ax, ay, az, sd * 0.2 + (dfxRnd(a0 + 41 + k) - 0.5) * 0.5, 0.35, (dfxRnd(a0 + 43 + k) - 0.5) * 0.5, s, 0.24, 0.28, 0.52, 0.5, 0.82, 1.0, 0.85, dfxRnd(a0 + 47 + k) * 6.3, 2.8, 0, 0.08, 0.4, 0.45, 1, 1.7);
          if (Math.sin(age * 15 + k * 3) > 0.2) dfxCardEmit(gl, ax + sd * 0.12, ay, az, 0, 0.1, 0, s, 0.25, 0.3, 0.62, 0.4, 0.75, 1.0, 0.55, 0, 1.8, 0, 0.1, 0.45, 0.45, 1, 1.2); } } }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.14; dfxCardEmit(gr, px, gy + 0.045, pz, 0, 0, 0, s, 0.26, 1.2, 2.2, 0.26, 0.55, 1.0, 0.45, 0, 0, 0, 0.12, 0.35, 0, 1, 1); }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Overdrive: persistent blue lightning aura + foot glow while the ultimate runs.
function neoxOverdrive(p, seconds) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), ttl = Math.max(0.5, seconds || 12), T0 = dfxU.value, fx = dfxNew(ttl, p.x, gy + 1.1, p.z);
  const ar = dfxLayer(fx, "arc1", "add", "bill", 40, true), sp = dfxLayer(fx, "spark4", "add", "bill", 36, true), gl = dfxLayer(fx, "magic5", "add", "bill", 24, true), gr = dfxLayer(fx, "light1", "add", "ground", 8, true);
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { const s = dfxU.value, a0 = age * 15, out = age > ttl - 0.4 ? Math.max(0, (ttl - age) / 0.4) : 1; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045;
      dfxCardEmit(gl, p.x, gy + 0.15, p.z, (dfxRnd(a0) - 0.5) * 0.2, 0.25, (dfxRnd(a0 + 3) - 0.5) * 0.2, s, 0.26, 0.75, 1.35, 0.3, 0.6, 1.0, 0.42 * out, 0, 1.4, 0, 0.12, 0.4, 0.45, 1, 1.5);
      for (let k = 0; k < 2; k++) { const a = dfxRnd(a0 + k * 7) * 6.3, r = 0.35 + dfxRnd(a0 + 5 + k) * 0.3;
        dfxCardEmit(ar, p.x + Math.cos(a) * r, gy + 0.25 + dfxRnd(a0 + 9 + k) * 1.45, p.z + Math.sin(a) * r, Math.cos(a) * 0.9, 0.5 + dfxRnd(a0 + 11 + k) * 0.5, Math.sin(a) * 0.9, s, 0.25, 0.42, 0.78, 0.42, 0.78, 1.0, 0.82 * out, dfxRnd(a0 + 13 + k) * 6.3, 2.4, 0, 0.08, 0.4, 0.45, 1, 1.7);
        dfxCardEmit(sp, p.x + Math.cos(a) * r, gy + 0.2 + dfxRnd(a0 + 17 + k) * 1.1, p.z + Math.sin(a) * r, -Math.sin(a) * 1.4, 0.8, Math.cos(a) * 1.4, s, 0.3, 0.16, 0.05, 0.55, 0.86, 1.0, 0.9 * out, a, 4.2, 5, 0.04, 0.45, 0.45, 1, 1); } }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.12; dfxCardEmit(gr, p.x, gy + 0.04, p.z, 0, 0, 0, s, 0.3, 0.9, 2.1, 0.3, 0.62, 1.0, 0.42 * out, 0, 0, 0, 0.12, 0.35, 0, 1, 1); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Overdrive beam: white-blue lightning beam from the hand/finger with wavy bolts + muzzle/impact flashes.
function neoxOverdriveBeam(o, d, len, fp) { try { const O = dfxPP(o), D = dfxPP(d), L = len || 12, dl = Math.hypot(D.x, D.y, D.z) || 1, ux = D.x / dl, uy = D.y / dl, uz = D.z / dl, T0 = dfxU.value;
  const ex = O.x + ux * L, ey = O.y + uy * L, ez = O.z + uz * L, K = fp ? 0.55 : 1;
  const fx = dfxNew(0.36, (O.x + ex) * 0.5, (O.y + ey) * 0.5, (O.z + ez) * 0.5);
  const bm = dfxBeamLayer(fx, "trace1", "add", 6, false), arc = dfxLayer(fx, "arc1", "add", "bill", 32, false), arc3 = dfxLayer(fx, "arc3", "add", "bill", 24, false), gl = dfxLayer(fx, "magic5", "add", "bill", 16, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), sp = dfxLayer(fx, "spark4", "add", "bill", 24, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  // core + outer jagged beams (wobble makes them arc like lightning)
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.32, 0.46 * K, 1.0, 0.86, 0.96, 1.0, 0.6, 0.12 * K, 28, 0.03, 0.35);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0 + 0.01, 0.28, 0.95 * K, 0.78, 0.35, 0.68, 1.0, 0.5, 0.34 * K, 22, 0.05, 0.35);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0 + 0.02, 0.24, 0.26 * K, 0.95, 0.74, 0.9, 1.0, 0.4, 0.2 * K, 34, 0.03, 0.35);
  // lightning crackle cards along the beam + perpendicular spurs
  for (let i = 1; i <= 12; i++) { const t = i / 13, x = O.x + ux * L * t, y = O.y + uy * L * t, z = O.z + uz * L * t, side = i % 2 ? 1 : -1;
    dfxCard(arc, x + (dfxRnd(i * 3.1) - 0.5) * 0.36 * K, y + (dfxRnd(i * 5.3) - 0.5) * 0.36 * K, z + (dfxRnd(i * 7.7) - 0.5) * 0.36 * K, 0, 0, 0, T0 + 0.005 + i * 0.006, 0.22 + dfxRnd(i) * 0.1, 0.5 * K, 0.85 * K, 0.42, 0.76, 1.0, 0.88, dfxRnd(i * 11) * 6.3, 3.2, 0, 0.1, 0.35, 0.55, 1, 1.9);
    if (i % 3 === 0) dfxCard(arc3, x + side * 0.18 * K, y + 0.12 * K, z + side * 0.16 * K, side * 0.4, 0.2, side * 0.3, T0 + 0.02 + i * 0.008, 0.2, 0.42 * K, 0.68 * K, 0.38, 0.7, 1.0, 0.78, side * 1.4, 2.6, 0, 0.1, 0.35, 0.55, 1, 1.8); }
  // muzzle charge / finger flare + impact burst
  dfxCard(gl, O.x + ux * 0.05, O.y + uy * 0.05, O.z + uz * 0.05, 0, 0, 0, T0, 0.34, 0.55 * K, 0.95 * K, 0.68, 0.88, 1.0, 0.95, 0, 2.5, 0, 0.05, 0.35, 0.45, 1, 1);
  dfxCard(st, O.x, O.y, O.z, 0, 0, 0, T0, 0.25, 0.35 * K, 0.9 * K, 0.72, 0.9, 1.0, 0.9, dfxRnd(5) * 6.3, 2.0, 0, 0.05, 0.35, 0.45, 1, 1);
  dfxCard(st, ex, ey, ez, 0, 0, 0, T0 + 0.02, 0.36, 0.55 * K, 2.1 * K, 0.68, 0.88, 1.0, 0.95, 0, 1.8, 0, 0.05, 0.35, 0.45, 1, 1);
  dfxCard(gl, ex, ey, ez, 0, 0, 0, T0 + 0.02, 0.34, 0.45 * K, 1.5 * K, 0.4, 0.72, 1.0, 0.9, dfxRnd(7) * 6.3, 2.3, 0, 0.05, 0.35, 0.45, 1, 1);
  for (let i = 0; i < 12; i++) { const a = dfxRnd(i * 3.3 + 5) * 6.3, e = (dfxRnd(i * 5.7) - 0.5) * 2.3, v = 3.4 + dfxRnd(i * 1.9) * 4.2, ce = Math.cos(e);
    dfxCard(sp, ex, ey, ez, Math.cos(a) * ce * v, Math.sin(e) * v, Math.sin(a) * ce * v, T0 + 0.02, 0.32 + dfxRnd(i) * 0.1, 0.18 * K, 0.05, 0.6, 0.86, 1.0, 0.95, a, 4.5, 7, 0.04, 0.4, 0.45, 1, 1); }
  const gy = dfxGY(ex, ez, ey - 1); dfxGroundAdd(gr, ex, gy + 0.04, ez, T0 + 0.02, 0.5, 0.6 * K, 2.1 * K, 0.36, 0.66, 1.0, 0.55, 0.08, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// ---------- ISO ----------
// Contingency: forward-moving prismatic energy wall that absorbs bullets (ripples + arcs).
function isoxContingency(o, d, opts) { try {
  o = dfxPP(o); opts = opts || {}; const D = dfxPP(d), dl = Math.hypot(D.x, D.z) || 1, ux = D.x / dl, uz = D.z / dl, px = -uz, pz = ux;
  const W = opts.width || 8, speed = opts.speed || 8.5, life = Math.max(0.6, opts.life || 4.6), T0 = dfxU.value, gy = dfxGY(o.x, o.z, o.y);
  const sx = o.x + ux * 1.2, sz = o.z + uz * 1.2, fx = dfxNew(life, sx, gy + 1.4, sz);
  const bodyM = dfxLayer(fx, "arc1", "add", "bill", 56, false), bodyV = dfxLayer(fx, "vapor3", "norm", "bill", 56, false), rimA = dfxLayer(fx, "arc2", "add", "bill", 56, false), rimS = dfxLayer(fx, "star3", "add", "bill", 16, false), gnd = dfxLayer(fx, "light1", "add", "ground", 32, false), gr = dfxLayer(fx, "light1", "add", "ground", 24, false);
  const rip = dfxLayer(fx, "magic5", "add", "bill", 60, true), rarc = dfxLayer(fx, "arc1", "add", "bill", 42, true);
  const cols = 9, rows = 3;
  for (let r = 0; r < rows; r++) { const h = [0.55, 1.48, 2.38][r]; for (let c = 0; c < cols; c++) { const off = (c / (cols - 1) - 0.5) * W, x = sx + px * off, z = sz + pz * off, y = gy + h;
      dfxCard(bodyM, x, y, z, ux * speed, 0, uz * speed, T0 + c * 0.008, life, 1.1, 1.3, 0.36, 0.52, 1.0, 0.42, 0, 0.3, 0, 0.08, 0.32, 0.45, 1, 1.25);
      dfxCard(bodyV, x, y, z, ux * speed, 0, uz * speed, T0 + 0.02 + c * 0.008, life, 1.28, 1.42, 0.36, 0.28, 0.92, 0.48, 0, 0.5, 0, 0.1, 0.34, 0.4, 1, 1.2);
      if (c === 0 || c === cols - 1) dfxCard(rimA, x, y, z, ux * speed, 0, uz * speed, T0 + 0.015, life, 0.62, 0.95, 0.56, 0.76, 1.0, 0.78, 0, 1.2, 0, 0.08, 0.3, 0.55, 1, 1.7);
      if (r === rows - 1) dfxCard(rimA, x, y + 0.42, z, ux * speed, 0, uz * speed, T0 + 0.025 + c * 0.006, life, 1.15, 0.45, 0.58, 0.78, 1.0, 0.72, 0, 1.2, 0, 0.08, 0.3, 0.55, 1, 1.5);
      dfxCard(gnd, x, gy + 0.045, z, ux * speed, 0, uz * speed, T0 + c * 0.006, life, 1.7, 1.9, 0.42, 0.55, 1.0, 0.45, 0, 0, 0, 0.1, 0.32, 0, 1, 1);
      dfxCard(gr, x, gy + 0.05, z, ux * speed, 0, uz * speed, T0 + c * 0.006, life, 1.3, 1.7, 0.3, 0.5, 1.0, 0.35, 0, 0, 0, 0.1, 0.32, 0, 1, 1); } }
  // bright hover rims at both ends
  for (let sd = -1; sd <= 1; sd += 2) for (let h = 0; h < 3; h++) { const off = sd * (W * 0.5 + 0.05), x = sx + px * off, z = sz + pz * off, y = gy + 0.35 + h * 1.05; dfxCard(rimS, x, y, z, ux * speed, 0, uz * speed, T0 + 0.04 * (h + 1), life, 0.55, 0.75, 0.62, 0.78, 1.0, 0.82, 0, 1.6, 0, 0.08, 0.3, 0.55, 1, 1.45); }
  fx._ne = 0; fx.tick = function (dt, age) { fx.cx = sx + ux * speed * age; fx.cz = sz + uz * speed * age; fx.cy = gy + 1.4;
    fx._ne -= dt; if (fx._ne > 0) return; fx._ne = 0.11; const s = dfxU.value, a = fx.age * 2.4;
    // bullet absorb ripple on the moving plane
    const off = (dfxRnd(a * 3.7) - 0.5) * W * 0.84, h = 0.55 + dfxRnd(a * 5.1 + 2) * 1.85, bx = fx.cx + px * off, bz = fx.cz + pz * off, by = gy + h;
    dfxCardEmit(rip, bx, by, bz, ux * speed * 0.35, 0.15, uz * speed * 0.35, s, 0.34, 0.22, 0.85, 0.62, 0.78, 1.0, 0.85, 0, 2.2, 0, 0.06, 0.35, 0.5, 1, 1.45);
    dfxCardEmit(rarc, bx, by, bz, (dfxRnd(a * 7) - 0.5) * 0.9, 0.4, (dfxRnd(a * 9) - 0.5) * 0.9, s, 0.26, 0.34, 0.58, 0.55, 0.76, 1.0, 0.78, 0, 2.4, 0, 0.08, 0.35, 0.5, 1, 1.6); };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Undercut: purple molecular orb that flies straight through walls and bursts/weakens on arrival.
function isoxUndercut(o, p, opts) { try {
  o = dfxPP(o); p = dfxPP(p); opts = opts || {}; const dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z, dist = Math.max(0.5, Math.hypot(dx, dy, dz)), flyT = Math.max(0.12, opts.flyT || dist / 26), T0 = dfxU.value, ttl = flyT + 0.85;
  const grp = new THREE.Group(); grp.position.set(o.x, o.y, o.z); scene.add(grp);
  const core = new THREE.Mesh(dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 14, 10); }), dfxSolid(0xe2ceff)); core.scale.setScalar(0.1); grp.add(core);
  const shell = new THREE.Mesh(dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 14, 10); }), dfxMeshMat("arc2", "add", 0x9a4cff, 0.75, false)); shell.scale.setScalar(0.24); grp.add(shell);
  const glow = dfxSprite("flare1", 0xa35cff, 0.95, 0.72); grp.add(glow);
  const fx = dfxNew(ttl, o.x, o.y, o.z); fx.objs.push(grp); fx.centerObj = grp;
  const tr = dfxLayer(fx, "magic5", "add", "bill", 72, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 56, true), st = dfxLayer(fx, "star3", "add", "bill", 18, false), ar = dfxLayer(fx, "arc2", "add", "bill", 26, false), ring = dfxLayer(fx, "arc2", "add", "ground", 16, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false), sp = dfxLayer(fx, "spark1", "add", "bill", 24, true);
  fx._ne = 0; fx._done = 0;
  fx.tick = function (dt, age) { const t = Math.min(1, age / flyT), p2 = grp.position, s = dfxU.value;
    if (age <= flyT) { p2.set(o.x + dx * t, o.y + dy * t, o.z + dz * t); grp.rotation.y += dt * 7; grp.rotation.z += dt * 5;
      fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.024;
        dfxCardEmit(tr, p2.x, p2.y, p2.z, (dfxRnd(age * 23) - 0.5) * 0.4, 0.12, (dfxRnd(age * 29) - 0.5) * 0.4, s, 0.36, 0.3, 0.72, 0.52, 0.32, 1.0, 0.8, dfxRnd(age * 31) * 6.3, 1.8, 0, 0.08, 0.45, 0.5, 1, 1.4);
        dfxCardEmit(sm, p2.x, p2.y, p2.z, (dfxRnd(age * 37) - 0.5) * 0.45, 0.15, (dfxRnd(age * 41) - 0.5) * 0.45, s, 0.45, 0.3, 0.8, 0.26, 0.12, 0.58, 0.52, dfxRnd(age * 43) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); } }
    else { grp.visible = false; if (fx._done) return; fx._done = 1; const gx = p.x, gyy = dfxGY(p.x, p.z, p.y - 1) + 0.04, gz = p.z;
      dfxCardEmit(st, gx, p.y, gz, 0, 0, 0, s, 0.42, 0.65, 2.25, 0.66, 0.46, 1.0, 0.92, 0, 2.2, 0, 0.05, 0.35, 0.45, 1, 1);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.3 + dfxRnd(i + 3) * 0.3, r = 0.2 + dfxRnd(i * 3.1 + 5) * 0.45;
        dfxCardEmit(sm, gx + Math.cos(a) * r * 0.4, p.y + (dfxRnd(i + 7) - 0.4) * 0.6, gz + Math.sin(a) * r * 0.4, Math.cos(a) * 1.4, 0.45, Math.sin(a) * 1.4, s, 0.58, 0.4, 1.15, 0.34, 0.16, 0.72, 0.52, dfxRnd(i * 7) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1);
        dfxCardEmit(ar, gx, p.y, gz, Math.cos(a) * 1.9, 0.5, Math.sin(a) * 1.9, s, 0.34, 0.36, 0.72, 0.5, 0.34, 1.0, 0.8, a, 2.2, 0, 0.06, 0.45, 0.45, 1, 1.5);
        if (i < 8) dfxCardEmit(sp, gx, p.y, gz, Math.cos(a) * (3 + dfxRnd(i + 11) * 3), 1.2 + dfxRnd(i + 13) * 2.2, Math.sin(a) * (3 + dfxRnd(i + 17) * 3), s, 0.36, 0.15, 0.05, 0.66, 0.46, 1.0, 0.9, a, 4.2, 6, 0.04, 0.45, 0.45, 1, 1); }
      dfxCardEmit(ring, gx, gyy + 0.01, gz, 0, 0, 0, s, 0.62, 0.4, 2.9, 0.55, 0.3, 1.0, 0.55, 0, 0, 0, 0.1, 0.25, 0, 1, 1);
      dfxGroundAdd(gr, gx, gyy + 0.015, gz, s, 0.55, 0.8, 2.5, 0.5, 0.3, 1.0, 0.42, 0.1, 0.4, 0); }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Double Tap: focus orb -> purple front-on energy shield + purple body flow.
function isoxDoubleTap(p) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(4.8, p.x, gy + 1.25, p.z);
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root);
  const front = new THREE.Group(); front.position.set(0, 1.22, 0); root.add(front);
  const planeG = dfxGeom("b2plane", function () { return new THREE.PlaneGeometry(1, 1); });
  const surfM = dfxMeshMat("vapor3", "norm", 0x9a5cff, 0.62, false), arcM = dfxMeshMat("arc2", "add", 0xb07cff, 0.9, false), rimM = dfxMeshMat(null, "add", 0xdcbcff, 0.95, false);
  // curved prismatic front barrier: soft violet energy body + arc strands + bright solid rim
  const surf = new THREE.Mesh(planeG, surfM); surf.scale.set(2.3, 2.15, 1); surf.position.set(0, 0, 0.12); surf.raycast = function () {}; front.add(surf);
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.36, z = 0.32 - Math.abs(i - 2) * 0.1;
    const a = new THREE.Mesh(planeG, arcM); a.scale.set(0.62, 2.05 - Math.abs(i - 2) * 0.08, 1); a.position.set(x, 0, z + 0.05); a.rotation.y = (i - 2) * -0.22; a.raycast = function () {}; front.add(a);
    const r = new THREE.Mesh(planeG, rimM); r.scale.set(0.045, 2.16 - Math.abs(i - 2) * 0.06, 1); r.position.set(x + 0.27, 0, z + 0.08); r.rotation.y = (i - 2) * -0.22; r.raycast = function () {}; front.add(r); }
  const top = new THREE.Mesh(planeG, rimM); top.scale.set(2.15, 0.05, 1); top.position.set(0, 1.06, 0.2); top.raycast = function () {}; front.add(top);
  const core = dfxSprite("magic5", 0xb37cff, 0.5, 1.0); core.scale.set(2.4, 2.4, 1); core.position.z = 0.08; front.add(core);
  const body = new THREE.Group(); body.position.set(0, 0, -0.55); root.add(body);
  const bcore = dfxSprite("magic5", 0xa35cff, 0.45, 1.0); bcore.scale.set(1.2, 1.7, 1); bcore.position.y = 1.0; body.add(bcore);
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 34, false), gl = dfxLayer(fx, "magic5", "add", "bill", 24, false), ar = dfxLayer(fx, "arc2", "add", "bill", 20, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false), ring = dfxLayer(fx, "light1", "add", "ground", 8, false);
  dfxCard(st, p.x, gy + 1.25, p.z, 0, 0, 0, T0, 0.4, 0.6, 2.3, 0.68, 0.55, 1.0, 0.9, 0, 2.1, 0, 0.05, 0.4, 0.45, 1, 1);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + 0.25, r = 0.45 + dfxRnd(i * 2.7) * 0.55; dfxCard(sm, p.x + Math.cos(a) * r * 0.6, gy + 0.3 + dfxRnd(i + 4) * 1.7, p.z + Math.sin(a) * r * 0.5, 0, 0.12, 0, T0 + 0.02, 1.9 + dfxRnd(i) * 0.9, 0.6, 1.25, 0.34, 0.22, 0.72, 0.42, dfxRnd(i * 5) * 6.3, 0.5, 0, 0.15, 0.55, 0.4, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3; dfxCard(gl, p.x + Math.cos(a) * 0.65, gy + 0.45 + (i % 3) * 0.7, p.z + Math.sin(a) * 0.45, 0, 0.05, 0, T0 + i * 0.05, 2.0, 0.75, 1.15, 0.55, 0.36, 1.0, 0.55, a, 1.1, 0, 0.15, 0.6, 0.45, 1, 1.5); }
  dfxCard(ring, p.x, gy + 0.05, p.z, 0, 0, 0, T0, 3.2, 1.4, 2.6, 0.55, 0.34, 1.0, 0.5, 0, 0, 0, 0.12, 0.3, 0, 1, 1);
  dfxGroundAdd(gr, p.x, gy + 0.055, p.z, T0, 3.0, 1.1, 2.4, 0.5, 0.3, 1.0, 0.4, 0.12, 0.35, 0);
  fx._ne = 0; fx.tick = function (dt, age) { const k = age > fx.ttl - 0.5 ? Math.max(0, (fx.ttl - age) / 0.5) : Math.min(1, age / 0.2); front.scale.set(k, k, k); front.position.y = 1.22 + Math.sin(age * 2.6) * 0.03; core.material.opacity = 0.45 * k; bcore.material.opacity = 0.36 * k;
    fx._ne -= dt; if (fx._ne > 0) return; fx._ne = 0.16; const s = dfxU.value, a = age * 2.7;
    dfxCardEmit(gl, p.x + Math.cos(a) * 0.75, gy + 0.5 + (age * 0.4 % 1) * 1.35, p.z + Math.sin(a) * 0.35, 0, 0.1, 0, s, 0.5, 0.25, 0.6, 0.6, 0.45, 1.0, 0.5, a, 1.5, 0, 0.12, 0.5, 0.5, 1, 1.5); };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

function isoxShieldHold(getPos) { try {
  const root = new THREE.Group(); scene.add(root); const fx = dfxNew(1e9, 0, 0, 0); fx.objs.push(root);
  const gl = dfxLayer(fx, "magic5", "add", "bill", 24, true), ar = dfxLayer(fx, "arc2", "add", "bill", 20, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 24, true);
  fx._ne = 0; fx._ne2 = 0; fx.tick = function (dt, age) { let p = null; try { p = typeof getPos === "function" ? getPos() : getPos; } catch (e) {} if (!p) p = root.position; const px = p.x || 0, py = p.y || 0, pz = p.z || 0; root.position.set(px, py, pz); fx.cx = px; fx.cy = py + 1.1; fx.cz = pz;
    const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.12; dfxCardEmit(gl, px + Math.sin(age * 2.1) * 0.1, py + (age * 0.7 % 1) * 1.8 + 0.15, pz + Math.cos(age * 2.6) * 0.1, 0, 0.25, 0, s, 0.45, 0.4, 0.9, 0.55, 0.35, 1.0, 0.5, age * 1.7, 1.2, 0, 0.12, 0.55, 0.45, 1, 1.3); }
    fx._ne2 -= dt; if (fx._ne2 <= 0) { fx._ne2 = 0.3; dfxCardEmit(ar, px + (dfxRnd(age * 9) - 0.5) * 0.4, py + 0.4 + dfxRnd(age * 13) * 1.2, pz + (dfxRnd(age * 17) - 0.5) * 0.4, 0, 0.3, 0, s, 0.32, 0.35, 0.62, 0.5, 0.36, 1.0, 0.7, 0, 2.0, 0, 0.1, 0.45, 0.5, 1, 1.6); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function isoxShieldBreak(p) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(0.9, p.x, gy + 1.2, p.z);
  const gl = dfxLayer(fx, "arc2", "add", "bill", 22, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 24, false), ar = dfxLayer(fx, "arc2", "add", "bill", 18, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  dfxCard(st, p.x, gy + 1.2, p.z, 0, 0, 0, T0, 0.4, 0.6, 2.2, 0.72, 0.58, 1.0, 0.95, 0, 2.0, 0, 0.05, 0.4, 0.45, 1, 1);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3 + dfxRnd(i * 3.1) * 0.4, v = 3.5 + dfxRnd(i * 1.7) * 4.5; dfxCard(gl, p.x + Math.cos(a) * 0.2, gy + 1.1 + (dfxRnd(i + 4) - 0.5) * 0.9, p.z + Math.sin(a) * 0.2, Math.cos(a) * v, 0.8 + dfxRnd(i + 7) * 2.2, Math.sin(a) * v, T0 + 0.01, 0.5 + dfxRnd(i) * 0.18, 0.32, 0.1, 0.62, 0.42, 1.0, 0.85, a, 4.5, 5, 0.05, 0.45, 0.45, 0, 1.4);
    if (i < 8) dfxCard(sm, p.x, gy + 1.1, p.z, Math.cos(a) * 1.8, 0.45, Math.sin(a) * 1.8, T0 + 0.02, 0.6, 0.4, 1.05, 0.34, 0.22, 0.72, 0.46, a, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.3 + 0.3; dfxCard(ar, p.x, gy + 1.1, p.z, Math.cos(a) * 1.8, 0.5, Math.sin(a) * 1.8, T0 + i * 0.01, 0.32, 0.4, 0.78, 0.55, 0.36, 1.0, 0.8, a, 2.3, 0, 0.06, 0.45, 0.45, 1, 1.5); }
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 0.6, 0.7, 2.3, 0.52, 0.32, 1.0, 0.45, 0.08, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

function isoxFocusOrb(p, opts) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y - 1), ttl = Math.max(0.5, (opts && opts.life) || 6), T0 = dfxU.value, cy = gy + 1.25, fx = dfxNew(ttl, p.x, cy, p.z);
  const grp = new THREE.Group(); grp.position.set(p.x, cy, p.z); scene.add(grp); fx.objs.push(grp);
  const core = new THREE.Mesh(dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 16, 12); }), dfxMeshMat("arc2", "add", 0x9c56ff, 0.85, false)); core.scale.setScalar(0.32); core.raycast = function () {}; grp.add(core);
  const glow = dfxSprite("flare1", 0xa266ff, 0.95, 0.92); grp.add(glow);
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 26, false), gl = dfxLayer(fx, "arc2", "add", "bill", 14, false), ar = dfxLayer(fx, "arc2", "add", "bill", 12, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, ttl, 0.8, 1.6, 0.5, 0.3, 1.0, 0.4, 0.12, 0.5, 0);
  fx.tick = function (dt, age) { const k = age > ttl - 0.4 ? Math.max(0, (ttl - age) / 0.4) : Math.min(1, age / 0.3); grp.scale.setScalar(k); grp.rotation.y += dt * 2.2; grp.position.y = cy + Math.sin(age * 2.4) * 0.08;
    if (age % 0.4 < dt) { const s = dfxU.value; dfxCardEmit(gl, p.x, cy, p.z, (dfxRnd(age * 5) - 0.5) * 0.3, 0.1, (dfxRnd(age * 7) - 0.5) * 0.3, s, 0.42, 0.5, 0.95, 0.6, 0.36, 1.0, 0.45, 0, 1.1, 0, 0.15, 0.5, 0.45, 1, 1.2); dfxCardEmit(ar, p.x, cy, p.z, 0, 0.2, 0, s, 0.3, 0.45, 0.75, 0.52, 0.36, 1.0, 0.65, 0, 2.1, 0, 0.1, 0.45, 0.5, 1, 1.5); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function isoxShieldVignette() { try {
  if (!document.getElementById("b2IsoCss")) { const st = document.createElement("style"); st.id = "b2IsoCss"; st.textContent = ".b2IsoV{position:fixed;inset:0;pointer-events:none;z-index:5;background:radial-gradient(125% 125% at 50% 50%,rgba(140,80,255,0) 58%,rgba(142,82,255,.26) 86%,rgba(180,130,255,.42) 100%)}"; (document.head || document.documentElement).appendChild(st); }
  const d = document.createElement("div"); d.className = "b2IsoV"; document.body.appendChild(d);
  const fx = dfxNew(1e9, 0, 0, 0); const h = dfxHandle(fx); fx.doneFns = [function () { try { d.remove(); } catch (e) {} }]; return h;
 } catch (e) { dfxErr(e); return null; } }

// Kill Contract cast/capture: purple column + beam pull on cast, dome collapse ring on capture.
function isoxKCCast(p) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(1.5, p.x, gy + 2.0, p.z);
  const bm = dfxBeamLayer(fx, "trace1", "add", 4, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 36, false), gl = dfxLayer(fx, "arc2", "add", "bill", 20, false), ar = dfxLayer(fx, "arc1", "add", "bill", 20, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  dfxBeamAdd(bm, p.x, gy + 0.2, p.z, p.x, gy + 11, p.z, T0, 0.9, 1.4, 0.8, 0.62, 0.42, 1.0, 1.2, 0.16, 14, 0.1, 0.65);
  dfxBeamAdd(bm, p.x, gy + 0.2, p.z, p.x, gy + 9, p.z, T0 + 0.06, 0.78, 0.5, 0.9, 0.82, 0.7, 1.0, 1, 0.08, 18, 0.1, 0.65);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3 + dfxRnd(i * 2.7) * 0.4, r = 0.35 + dfxRnd(i * 1.9) * 0.75, h = 0.15 + dfxRnd(i * 3.3) * 2.8;
    dfxCard(sm, p.x + Math.cos(a) * r, gy + h, p.z + Math.sin(a) * r, -Math.cos(a) * 1.4, 0.7, -Math.sin(a) * 1.4, T0 + dfxRnd(i) * 0.18, 0.9, 0.55, 1.35, 0.32, 0.16, 0.72, 0.52, dfxRnd(i * 5) * 6.3, 1.4, 0, 0.1, 0.55, 0.4, 1, 1);
    if (i < 8) dfxCard(ar, p.x + Math.cos(a) * r * 0.7, gy + h, p.z + Math.sin(a) * r * 0.7, -Math.cos(a) * 1.2, 0.6, -Math.sin(a) * 1.2, T0 + dfxRnd(i * 7) * 0.2, 0.5, 0.45, 0.85, 0.55, 0.36, 1.0, 0.78, a, 2.2, 0, 0.08, 0.45, 0.45, 1, 1.6); }
  dfxCard(st, p.x, gy + 1.2, p.z, 0, 0, 0, T0, 0.45, 0.8, 2.9, 0.7, 0.5, 1.0, 0.92, 0, 2.0, 0, 0.05, 0.4, 0.45, 1, 1);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.3; dfxCard(gl, p.x + Math.cos(a) * 0.55, gy + 0.4 + i * 0.35, p.z + Math.sin(a) * 0.55, 0, 0.4, 0, T0 + 0.04 * i, 0.85, 0.55, 1.15, 0.6, 0.42, 1.0, 0.5, a, 1.8, 0, 0.12, 0.55, 0.4, 1, 1.5); }
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 1.2, 0.8, 3.0, 0.55, 0.36, 1.0, 0.5, 0.12, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function isoxKCCapture(p) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(1.1, p.x, gy + 1.3, p.z);
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), gl = dfxLayer(fx, "arc2", "add", "bill", 20, false), ar = dfxLayer(fx, "arc1", "add", "bill", 20, false), ring = dfxLayer(fx, "arc2", "add", "ground", 12, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false);
  dfxCard(st, p.x, gy + 1.2, p.z, 0, 0, 0, T0, 0.45, 0.7, 2.7, 0.72, 0.52, 1.0, 0.92, 0, 2.2, 0, 0.05, 0.4, 0.45, 1, 1);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.3 + dfxRnd(i * 2.7) * 0.3, r = 0.4 + dfxRnd(i * 1.9) * 0.9; dfxCard(sm, p.x + Math.cos(a) * r, gy + 0.3 + dfxRnd(i * 3.1) * 2.2, p.z + Math.sin(a) * r, -Math.cos(a) * 2.6, 0.5, -Math.sin(a) * 2.6, T0 + dfxRnd(i) * 0.1, 0.65, 0.55, 1.25, 0.32, 0.18, 0.72, 0.5, dfxRnd(i * 5) * 6.3, 1.4, 0, 0.1, 0.55, 0.4, 1, 1);
    if (i < 10) dfxCard(ar, p.x + Math.cos(a) * r * 0.8, gy + 0.6 + dfxRnd(i + 4) * 1.8, p.z + Math.sin(a) * r * 0.8, -Math.cos(a) * 2.2, 0.4, -Math.sin(a) * 2.2, T0 + i * 0.012, 0.4, 0.42, 0.8, 0.55, 0.36, 1.0, 0.78, a, 2.4, 0, 0.08, 0.45, 0.45, 1, 1.6); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3; dfxCard(gl, p.x + Math.cos(a) * 0.55, gy + 0.5 + i * 0.3, p.z + Math.sin(a) * 0.55, -Math.cos(a) * 1.4, 0.4, -Math.sin(a) * 1.4, T0 + 0.03 * i, 0.6, 0.5, 1.0, 0.6, 0.42, 1.0, 0.5, a, 1.8, 0, 0.12, 0.55, 0.4, 1, 1.5); }
  dfxGroundAdd(ring, p.x, gy + 0.055, p.z, T0, 0.9, 4.2, 0.7, 0.68, 0.45, 1.0, 0.7, 0.25, 0.35, 0); dfxGroundAdd(gr, p.x, gy + 0.05, p.z, T0, 0.9, 1.0, 3.2, 0.55, 0.36, 1.0, 0.48, 0.12, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Kill Contract arena: 30x30 analytic cell (x=10000) with the contract's floor / 4 m energy walls / 2 cover
// blocks, dressed with a pooled purple dome, rim energy and lightning. Returns {fx, end}; fx.objs[0] is the group.
var DFX_ADOME_VS = "varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vec4 wp=modelMatrix*vec4(position,1.0);vP=position;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-wp.xyz);gl_Position=projectionMatrix*viewMatrix*wp;}";
var DFX_ADOME_FS = "uniform float uT;varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.0);float ang=atan(vP.x,vP.z);float lat=abs(sin(ang*9.0+vP.y*0.55+uT*0.12));float g1=smoothstep(0.9,1.0,lat);float ring=abs(sin(vP.y*1.35+uT*0.1));float g2=smoothstep(0.94,1.0,ring);float a=(f*0.55+g1*0.34*(0.35+f)+g2*0.3*(0.35+f))*0.9;vec3 col=mix(vec3(0.32,0.15,0.86),vec3(0.74,0.52,1.0),clamp(f+g1*0.4,0.0,1.0));gl_FragColor=vec4(col,a);}";
function isoxDuelArena(ox, opts) { try {
  const HALF = 15, WALL_H = 4, T0 = dfxU.value;
  const boxG = dfxGeom("b2box", function () { return new THREE.BoxGeometry(1, 1, 1); });
  const wallG = dfxGeom("b2arenaWall", function () { return new THREE.PlaneGeometry(30, 4); });
  const domeG = dfxGeom("b2arenaDome", function () { return new THREE.SphereGeometry(22, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2); });
  let floorM = dfxMatCache["b2ArenaFloor"]; if (!floorM) { floorM = new THREE.MeshLambertMaterial({ color: 0x1c1738, transparent: true, opacity: 0.9 }); floorM.userData.dfxShared = 1; dfxMatCache["b2ArenaFloor"] = floorM; }
  let coverM = dfxMatCache["b2ArenaCover"]; if (!coverM) { coverM = new THREE.MeshLambertMaterial({ color: 0x241c4a, emissive: 0x3a1f8a, emissiveIntensity: 0.55, transparent: true, opacity: 0.92 }); coverM.userData.dfxShared = 1; dfxMatCache["b2ArenaCover"] = coverM; }
  let wallM = dfxMatCache["b2ArenaWallM"]; if (!wallM) { wallM = new THREE.MeshBasicMaterial({ color: 0x4a2bd0, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); wallM.userData.dfxShared = 1; dfxMatCache["b2ArenaWallM"] = wallM; }
  let edgeM = dfxMatCache["b2ArenaEdgeM"]; if (!edgeM) { edgeM = new THREE.LineBasicMaterial({ color: 0xb78cff, transparent: true, opacity: 0.85 }); edgeM.userData.dfxShared = 1; dfxMatCache["b2ArenaEdgeM"] = edgeM; }
  let domeM = dfxMatCache["b2ArenaDomeM"]; if (!domeM) { domeM = new THREE.ShaderMaterial({ uniforms: { uT: dfxU }, vertexShader: DFX_ADOME_VS, fragmentShader: DFX_ADOME_FS, transparent: true, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); domeM.userData.dfxShared = 1; dfxMatCache["b2ArenaDomeM"] = domeM; }
  const boxEdgesG = dfxGeom("b2boxEdges", function () { return new THREE.EdgesGeometry(boxG); });
  const railM = dfxMeshMat(null, "add", 0xb596ff, 0.9, false), railS = dfxMeshMat(null, "add", 0x7a5cff, 0.38, false);
  const grp = new THREE.Group(); grp.position.set(ox || 0, 0, 0);
  const floor = new THREE.Mesh(dfxGeom("b2arenaFloor", function () { return new THREE.BoxGeometry(30, 0.2, 30); }), floorM); floor.position.y = -0.1; floor.raycast = function () {}; grp.add(floor);
  const walls = [];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.sin(a) * (HALF - 0.1), z = Math.cos(a) * (HALF - 0.1);
    const w = new THREE.Mesh(wallG, wallM); w.position.set(x, WALL_H / 2, z); w.rotation.y = a + Math.PI; w.raycast = function () {}; grp.add(w); walls.push(w);
    const rail = new THREE.Mesh(boxG, railM); rail.position.set(x, WALL_H, z); rail.rotation.y = a + Math.PI; rail.scale.set(30, 0.09, 0.09); rail.raycast = function () {}; grp.add(rail);
    for (let yy = 0; yy <= 1; yy++) { const r2 = new THREE.Mesh(boxG, railS); r2.position.set(x, yy ? 2.0 : 0.35, z); r2.rotation.y = a + Math.PI; r2.scale.set(30, yy ? 0.035 : 0.05, 0.05); r2.raycast = function () {}; grp.add(r2); } }
  const covers = [[-6, -5, 3, 2, 1.4], [6, 5, 3, 2, 1.4]];
  for (let i = 0; i < 2; i++) { const c = covers[i], b = new THREE.Mesh(boxG, coverM); b.position.set(c[0], c[4] / 2, c[1]); b.scale.set(c[2], c[4], c[3]); b.raycast = function () {}; grp.add(b);
    const ed = new THREE.LineSegments(boxEdgesG, edgeM); ed.position.copy(b.position); ed.scale.set(c[2] + 0.01, c[4] + 0.01, c[3] + 0.01); ed.raycast = function () {}; grp.add(ed); }
  // low floor rim glow box strips (basic, not Lambert; keeps the analytic cell's 1 floor + 2 cover contract)
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.sin(a) * (HALF - 0.3), z = Math.cos(a) * (HALF - 0.3), rim = new THREE.Mesh(boxG, railM); rim.position.set(x, 0.03, z); rim.rotation.y = a + Math.PI; rim.scale.set(30, 0.06, 0.16); rim.raycast = function () {}; grp.add(rim); }
  const dome = new THREE.Mesh(domeG, domeM); dome.position.y = 0; dome.scale.set(0.98, 0.85, 0.98); dome.raycast = function () {}; grp.add(dome);
  scene.add(grp);
  const fx = dfxNew(1e9, ox || 0, 2, 0); fx.objs.push(grp);
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 64, false), gl = dfxLayer(fx, "arc2", "add", "bill", 48, false), ar = dfxLayer(fx, "arc1", "add", "bill", 44, false), grd = dfxLayer(fx, "light1", "add", "ground", 40, false), gr = dfxLayer(fx, "light1", "add", "ground", 32, false), beams = dfxBeamLayer(fx, "trace1", "add", 16, false);
  // purple dome ground glow ring + inside mist
  dfxGroundAdd(grd, ox || 0, 0.06, 0, T0, 1e9, 22, 30, 0.5, 0.3, 1.0, 0.22, 0.1, 0.4, 0); dfxGroundAdd(gr, ox || 0, 0.065, 0, T0, 1e9, 14, 24, 0.42, 0.3, 1.0, 0.2, 0.08, 0.45, 0);
  for (let i = 0; i < 28; i++) { const a = i * 2.39996, r = 2 + dfxRnd(i * 3.3 + 1) * 17, h = 0.4 + dfxRnd(i * 5.7 + 2) * 6.2, x = (ox || 0) + Math.cos(a) * r, z = Math.sin(a) * r;
    dfxCard(sm, x, h, z, Math.cos(a) * 0.15, 0.24, Math.sin(a) * 0.15, T0 + dfxRnd(i) * 2.2, 3.4 + dfxRnd(i * 2) * 1.5, 1.0, 2.0, 0.36, 0.2, 0.72, 0.3, dfxRnd(i * 7) * 6.3, 0.4, 0, 0.2, 0.65, 0.4, 1, 1);
    if (i < 18) dfxCard(gl, x, h * 0.7 + 0.3, z, 0, 0.12, 0, T0 + dfxRnd(i * 7) * 2.6, 2.2 + dfxRnd(i * 3) * 1.2, 0.9, 1.8, 0.58, 0.36, 1.0, 0.28, dfxRnd(i * 9) * 6.3, 0.6, 0, 0.22, 0.65, 0.4, 1, 1.4); }
  // perimeter lightning bolts + ground rim light segments
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3, x = (ox || 0) + Math.cos(a) * (HALF - 0.4), z = Math.sin(a) * (HALF - 0.4);
    dfxCard(ar, x, 1.8 + dfxRnd(i * 3.7) * 1.6, z, 0, 0.2, 0, T0 + dfxRnd(i * 2.3) * 3.4, 0.34 + dfxRnd(i) * 0.2, 1.5, 2.5, 0.55, 0.4, 1.0, 0.62, dfxRnd(i * 5) * 6.3, 1.4, 0, 0.1, 0.35, 0.55, 1, 1.8);
    dfxBeamAdd(beams, (ox || 0) + Math.cos(a) * (HALF - 0.6), 0.15, Math.sin(a) * (HALF - 0.6), (ox || 0) + Math.cos(a + 0.12) * (HALF - 0.6), 0.15, Math.sin(a + 0.12) * (HALF - 0.6), T0 + dfxRnd(i * 4.1) * 2.8, 0.65, 0.7, 0.55, 0.55, 0.34, 1.0, 1, 0.05, 16, 0.12, 0.55);
    dfxGroundAdd(grd, (ox || 0) + Math.cos(a) * (HALF - 1.2), 0.07, Math.sin(a) * (HALF - 1.2), T0 + dfxRnd(i * 1.9) * 2.8, 2.6, 2.4, 4.4, 0.55, 0.35, 1.0, 0.34, 0.12, 0.3, 0); }
  // four tall violet light pillars at the corners + lightning strikes inside the dome
  for (let i = 0; i < 4; i++) { const a = Math.PI * 0.25 + i * Math.PI * 0.5, x = (ox || 0) + Math.cos(a) * (HALF - 0.5), z = Math.sin(a) * (HALF - 0.5);
    for (let j = 0; j < 5; j++) dfxCard(gl, x, 0.9 + j * 1.05, z, 0, 0.15, 0, T0 + dfxRnd(i * 3.1 + j) * 3.0, 1.0 + dfxRnd(j + i) * 0.8, 0.9, 1.5, 0.62, 0.38, 1.0, 0.46, dfxRnd(j * 5 + i) * 6.3, 0.8, 0, 0.15, 0.55, 0.45, 1, 1.5); }
  for (let i = 0; i < 4; i++) { const a = dfxRnd(i * 3.9 + 5) * 6.3, x = (ox || 0) + Math.cos(a) * (6 + dfxRnd(i + 4) * 7), z = Math.sin(a) * (6 + dfxRnd(i + 7) * 7);
    dfxBeamAdd(beams, x, 0.3, z, x + (dfxRnd(i + 2) - 0.5) * 3.2, 5.5 + dfxRnd(i + 3) * 2.5, z + (dfxRnd(i + 9) - 0.5) * 3.2, T0 + 0.4 + i * 0.9, 0.5, 1.2, 0.72, 0.62, 0.44, 1.0, 1.1, 0.2, 18, 0.08, 0.55); }
  // dome energy ribbons near the rim
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.3, rr = 20.4; dfxCard(gl, (ox || 0) + Math.cos(a) * rr, 1.4, Math.sin(a) * rr, 0, 0.2, 0, T0 + dfxRnd(i * 3) * 1.8, 2.4, 2.8, 3.8, 0.5, 0.32, 1.0, 0.24, dfxRnd(i * 5) * 6.3, 0.5, 0, 0.18, 0.6, 0.4, 1, 1.2); }
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// ---------- INITIATORS BATCH: SOVA / BREACH / SKYE ----------
function ifxGeos() { return { sph: dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 14, 10); }), cone: dfxGeom("b2cone", function () { return new THREE.ConeGeometry(1, 1, 8); }), cyl: dfxGeom("b2cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 10); }), tor: dfxGeom("ifxTor", function () { return new THREE.TorusGeometry(1, 0.14, 6, 20); }), plane: dfxGeom("b2plane", function () { return new THREE.PlaneGeometry(1, 1); }) }; }
function ifxMesh(geo, mat, sx, sy, sz, x, y, z, parent) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.raycast = function () {}; (parent || scene).add(m); return m; }

// ---------- SOVA ----------
// Owl Drone: small hovering owl-shaped drone with rotor ring, a dart underneath and a red scan pulse.
function svxOwlLaunch(p, d) { try {
  const P = dfxPP(p), D = dfxPP(d), dl = Math.hypot(D.x, D.y, D.z) || 1, dx = D.x / dl, dy = D.y / dl, dz = D.z / dl, T0 = dfxU.value;
  const gy = dfxGY(P.x, P.z, P.y - 1.4), start = { x: P.x + dx * 2.2, y: P.y - 0.15, z: P.z + dz * 2.2 };
  const G = ifxGeos(), grp = new THREE.Group(); grp.position.set(start.x, start.y, start.z); grp.rotation.y = Math.atan2(dx, dz);
  const matBody = dfxSolid(0x24344e), matDark = dfxSolid(0x121b2b), matLight = dfxMeshMat(null, "add", 0x7fdcff, 0.85, false), matRed = dfxMeshMat(null, "add", 0xff5a3c, 0.95, false);
  const body = new THREE.Mesh(G.sph, matBody); body.scale.set(0.34, 0.26, 0.42); grp.add(body);
  const head = new THREE.Mesh(G.sph, matBody); head.scale.set(0.24, 0.22, 0.22); head.position.set(0, 0.16, 0.22); grp.add(head);
  const face = new THREE.Mesh(G.sph, matDark); face.scale.set(0.18, 0.16, 0.1); face.position.set(0, 0.15, 0.4); grp.add(face);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(G.cone, matDark); ear.scale.set(0.07, 0.16, 0.07); ear.position.set(s * 0.13, 0.32, 0.2); ear.rotation.z = -s * 0.35; grp.add(ear);
    const eye = new THREE.Mesh(G.sph, matRed); eye.scale.setScalar(0.045); eye.position.set(s * 0.075, 0.18, 0.49); grp.add(eye);
    const pod = new THREE.Mesh(G.cyl, matDark); pod.scale.set(0.12, 0.1, 0.12); pod.position.set(s * 0.42, 0.02, 0); grp.add(pod);
    const ring = new THREE.Mesh(G.tor, matLight); ring.scale.setScalar(0.22); ring.rotation.x = Math.PI / 2; ring.position.set(s * 0.42, 0.1, 0); grp.add(ring);
    const blade = new THREE.Mesh(G.plane, dfxMeshMat(null, "add", 0x9fe8ff, 0.5, false)); blade.scale.set(0.48, 0.04, 1); blade.rotation.x = -Math.PI / 2; blade.position.set(s * 0.42, 0.11, 0); blade.name = "rotor"; grp.add(blade);
  }
  const tail = new THREE.Mesh(G.cone, matDark); tail.scale.set(0.14, 0.3, 0.08); tail.position.set(0, -0.05, -0.42); tail.rotation.x = Math.PI / 2; grp.add(tail);
  const dart = new THREE.Group(); const ds = new THREE.Mesh(G.cyl, dfxMeshMat(null, "add", 0x6fd4ff, 0.95, false)); ds.scale.set(0.018, 0.34, 0.018); ds.rotation.x = Math.PI / 2; dart.add(ds);
  const dtip = new THREE.Mesh(G.cone, dfxMeshMat(null, "add", 0xd9f7ff, 1, false)); dtip.scale.set(0.04, 0.12, 0.04); dtip.rotation.x = Math.PI / 2; dtip.position.z = 0.2; dart.add(dtip); dart.position.set(0, -0.24, 0.12); grp.add(dart);
  scene.add(grp);
  const fx = dfxNew(5.2, start.x, start.y, start.z); fx.objs.push(grp); fx.centerObj = grp;
  const gl = dfxLayer(fx, "magic5", "add", "bill", 30, true), tr = dfxLayer(fx, "magic5", "add", "bill", 20, false), sp = dfxLayer(fx, "star3", "add", "bill", 10, false), fl = dfxLayer(fx, "flare1", "add", "bill", 6, false), rp = dfxLayer(fx, "arc2", "add", "ground", 24, false), gr = dfxLayer(fx, "light1", "add", "ground", 20, false), spk = dfxLayer(fx, "spark4", "add", "bill", 24, false);
  dfxCard(fl, start.x, start.y, start.z, 0, 0, 0, T0, 0.45, 0.9, 2.2, 0.55, 0.85, 1.0, 0.85, 0, 1.4, 0, 0.05, 0.4, 0.45, 1, 1);
  dfxCard(sp, start.x, start.y, start.z, 0, 0, 0, T0 + 0.01, 0.4, 0.7, 1.6, 0.72, 0.9, 1.0, 0.85, 0, 1.8, 0, 0.05, 0.35, 0.45, 1, 1);
  for (let k = 0; k < 2; k++) { const b = T0 + 1.15 + k * 1.0, R = 3.5 + k * 1.4;
    dfxGroundAdd(rp, start.x, gy + 0.06, start.z, b, 0.9, 0.4, R, 1.0, 0.26, 0.14, 0.9, 0.08, 0.6, 0, 0);
    dfxGroundAdd(gr, start.x, gy + 0.05, start.z, b, 0.8, 0.8, R * 1.2, 1.0, 0.25, 0.12, 0.5, 0.08, 0.6, 0, 0);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3; dfxCard(spk, start.x + Math.cos(a) * 0.3, gy + 0.3, start.z + Math.sin(a) * 0.3, Math.cos(a) * R * 0.9, 0.4, Math.sin(a) * R * 0.9, b + 0.01, 0.7, 0.16, 0.06, 1.0, 0.3, 0.18, 0.9, a, 3.2, 0, 0.05, 0.4, 0.4, 1, 1); }
  }
  let fired = false, rotorT = 0;
  fx.tick = function (dt, age) {
    grp.position.y = start.y + Math.sin(age * 2.8) * 0.08; grp.position.x = start.x + dx * Math.min(0.8, age * 0.35); grp.position.z = start.z + dz * Math.min(0.8, age * 0.35);
    grp.rotation.z = Math.sin(age * 2.2) * 0.06;
    grp.traverse(function (o) { if (o.name === "rotor") o.rotation.z += dt * 24; });
    const s = dfxU.value;
    if (!fired && age > 1.1) { fired = true; dart.visible = false; for (let i = 0; i < 14; i++) { const k = i / 14, b = T0 + 1.12 + k * 0.35; dfxCard(tr, start.x + dx * (k * 6), start.y - 0.2 + dy * (k * 6) + 0.15, start.z + dz * (k * 6), 0, 0, 0, b, 0.34, 0.18, 0.42, 0.55, 0.86, 1.0, 0.85, 0, 2.4, 0, 0.05, 0.35, 0.45, 1, 1); } }
    rotorT -= dt; if (rotorT <= 0) { rotorT = 0.08; dfxCardEmit(gl, grp.position.x + (dfxRnd(age * 5) - 0.5) * 0.35, grp.position.y - 0.15, grp.position.z + (dfxRnd(age * 7) - 0.5) * 0.35, 0, -0.4, 0, s, 0.35, 0.25, 0.55, 0.38, 0.72, 1.0, 0.45, 0, 1.8, 0, 0.1, 0.5, 0.45, 1, 1.2); }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Shock Bolt: blue-white clap of lightning with ground ring, jagged arc cards and sparks.
function svxShockBurst(p) { try {
  const P = dfxPP(p), px = P.x, gy = dfxGY(px, P.z, P.y), py = Number.isFinite(P.y) ? P.y : gy + 0.2, pz = P.z, T0 = dfxU.value, fx = dfxNew(0.95, px, py, pz);
  const st = dfxLayer(fx, "star3", "add", "bill", 18, false), fl = dfxLayer(fx, "flare1", "add", "bill", 10, false), ar1 = dfxLayer(fx, "arc1", "add", "bill", 30, false), ar2 = dfxLayer(fx, "arc2", "add", "bill", 20, false), ar3 = dfxLayer(fx, "arc3", "add", "bill", 20, false), sp = dfxLayer(fx, "spark1", "add", "bill", 26, false), mg = dfxLayer(fx, "magic5", "add", "bill", 22, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 22, false), gr = dfxLayer(fx, "light1", "add", "ground", 12, false), garc = dfxLayer(fx, "arc2", "add", "ground", 12, false);
  dfxCard(fl, px, py, pz, 0, 0, 0, T0, 0.42, 0.9, 3.2, 0.55, 0.85, 1.0, 0.95, 0, 1.2, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxCard(st, px, py, pz, 0, 0, 0, T0 + 0.01, 0.36, 1.0, 3.6, 0.76, 0.92, 1.0, 0.95, 0, 2.1, 0, 0.04, 0.3, 0.4, 1, 1);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + dfxRnd(i) * 0.4, r = 0.8 + dfxRnd(i + 3) * 1.2; dfxCard(i % 2 ? ar1 : ar3, px, py, pz, Math.cos(a) * r * 2.4, 0.8 + dfxRnd(i + 5) * 1.4, Math.sin(a) * r * 2.4, T0 + i * 0.008, 0.42, 0.32, 0.68, 0.55, 0.85, 1.0, 0.92, a, 2.8, 0, 0.05, 0.4, 0.45, 1, 1.6); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + 0.2, r = 0.25 + dfxRnd(i + 7) * 0.5; dfxCard(ar2, px + Math.cos(a) * r, py + 0.2 + dfxRnd(i) * 0.5, pz + Math.sin(a) * r, Math.cos(a) * 1.2, 0.9, Math.sin(a) * 1.2, T0 + 0.02 + i * 0.006, 0.38, 0.22, 0.46, 0.6, 0.88, 1.0, 0.88, a, 3.1, 0, 0.05, 0.4, 0.45, 1, 1.5); }
  for (let i = 0; i < 14; i++) { const a = dfxRnd(i * 3.3 + 4) * 6.3, e = (dfxRnd(i * 5.1) - 0.5) * 2.0, v = 4.4 + dfxRnd(i * 1.9) * 5.0, ce = Math.cos(e); dfxCard(sp, px, py, pz, Math.cos(a) * ce * v, Math.sin(e) * v + 1.4, Math.sin(a) * ce * v, T0 + 0.01, 0.46 + dfxRnd(i) * 0.15, 0.18, 0.05, 0.68, 0.9, 1.0, 0.95, a, 5.0, 9, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3, r = 0.25 + dfxRnd(i + 11) * 0.35; dfxCard(sm, px + Math.cos(a) * r, gy + 0.35 + dfxRnd(i) * 0.5, pz + Math.sin(a) * r, Math.cos(a) * 1.8, 0.8 + dfxRnd(i) * 0.6, Math.sin(a) * 1.8, T0 + 0.02, 0.7, 0.55, 0.36, 1.25, 0.55, 0.75, 1.0, 0.4, dfxRnd(i * 5) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  dfxCard(mg, px, gy + 0.7, pz, 0, 0.3, 0, T0 + 0.02, 0.5, 1.0, 3.0, 0.35, 0.68, 1.0, 0.55, 0, 1.2, 0, 0.08, 0.45, 0.45, 1, 1);
  dfxGroundAdd(gr, px, gy + 0.05, pz, T0 + 0.01, 0.55, 0.8, 3.4, 0.4, 0.72, 1.0, 0.7, 0.06, 0.45, 0, 0);
  dfxGroundAdd(garc, px, gy + 0.06, pz, T0 + 0.02, 0.5, 0.7, 3.2, 0.5, 0.82, 1.0, 0.8, 0.06, 0.45, 0, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Recon Bolt: arrow sticks and emits two pulses of blue sonar rings (orange for enemy bolts).
function svxReconPulse(p, en) { try {
  const P = dfxPP(p), px = P.x, pz = P.z, gy = dfxGY(px, pz, P.y), py = Number.isFinite(P.y) ? P.y : gy + 0.4, T0 = dfxU.value, fx = dfxNew(2.35, px, py, pz);
  const cr = en ? 1.0 : 0.28, cg = en ? 0.42 : 0.68, cb = en ? 0.18 : 1.0, hr = en ? 1.0 : 0.66, hg = en ? 0.62 : 0.9, hb = en ? 0.32 : 1.0;
  const G = ifxGeos(), grp = new THREE.Group(); grp.position.set(px, gy + 0.02, pz);
  const shaft = new THREE.Mesh(G.cyl, dfxMeshMat(null, "add", en ? 0xff8a4a : 0x5cc8ff, 0.95, false)); shaft.scale.set(0.035, 0.9, 0.035); shaft.position.y = 0.42; grp.add(shaft);
  const tip = new THREE.Mesh(G.cone, dfxMeshMat(null, "add", en ? 0xffe0b0 : 0xe2f7ff, 1, false)); tip.scale.set(0.08, 0.24, 0.08); tip.position.y = 0.98; grp.add(tip);
  const fin = new THREE.Mesh(G.plane, dfxMeshMat(null, "add", en ? 0xffb080 : 0x9fe4ff, 0.8, false)); fin.scale.set(0.26, 0.3, 1); fin.position.set(0, 0.84, 0); fin.rotation.y = 0.6; grp.add(fin);
  const ring = new THREE.Mesh(G.tor, dfxMeshMat(null, "add", en ? 0xffaa70 : 0x9fe4ff, 0.85, false)); ring.scale.setScalar(0.16); ring.rotation.x = Math.PI / 2; ring.position.y = 0.74; grp.add(ring);
  grp.rotation.set(0.16, 0.45, 0.12); scene.add(grp); fx.objs.push(grp);
  const rl = dfxLayer(fx, "light1", "add", "ground", 16, false), arc = dfxLayer(fx, "arc2", "add", "ground", 16, false), gl = dfxLayer(fx, "magic5", "add", "bill", 20, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), sp = dfxLayer(fx, "spark4", "add", "bill", 24, false);
  for (let k = 0; k < 2; k++) { const b = T0 + 0.15 + k * 1.05;
    for (let r = 0; r < 3; r++) { const R = 2.5 + k * 0.8 + r * 1.8; dfxGroundAdd(rl, px, gy + 0.055, pz, b + r * 0.07, 0.95 - r * 0.15, 0.4, R, cr, cg, cb, 0.9 - r * 0.2, 0.06, 0.55, 0, 0); if (r === 0) dfxGroundAdd(arc, px, gy + 0.065, pz, b, 0.8, 0.4, R * 1.05, hr, hg, hb, 0.75, 0.06, 0.5, 0, 0); }
    dfxCard(st, px, py + 0.55, pz, 0, 0, 0, b, 0.35, 0.4, 1.5, hr, hg, hb, 0.85, 0, 1.6, 0, 0.06, 0.4, 0.45, 1, 1);
    dfxCard(gl, px, gy + 0.6, pz, 0, 0, 0, b, 0.55, 0.6, 1.6, cr, cg, cb, 0.45, 0, 1.2, 0, 0.08, 0.45, 0.45, 1, 1);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + dfxRnd(i + k * 3) * 0.4, R = 2.2 + dfxRnd(i + 2) * 1.2; dfxCard(sp, px + Math.cos(a) * 0.15, gy + 0.3 + dfxRnd(i + 4) * 0.6, pz + Math.sin(a) * 0.15, Math.cos(a) * R * 1.5, 0.5, Math.sin(a) * R * 1.5, b + 0.01, 0.55, 0.16, 0.05, hr, hg, hb, 0.9, a, 4.2, 5, 0.04, 0.4, 0.45, 1, 1); }
  }
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Hunter's Fury: wide blue-white wall-piercing beam from the bow with lightning inside and impact burst.
function svxFuryBeam(o, d, hitPoint) { try {
  const O = dfxPP(o), D = dfxPP(d), dl = Math.hypot(D.x, D.y, D.z) || 1, ux = D.x / dl, uy = D.y / dl, uz = D.z / dl, T0 = dfxU.value;
  const HP = hitPoint ? dfxPP(hitPoint) : { x: O.x + ux * 66, y: O.y + uy * 66, z: O.z + uz * 66 }; const ex = HP.x, ey = HP.y, ez = HP.z;
  const mx = O.x + (ex - O.x) * 0.45, my = O.y + (ey - O.y) * 0.45, mz = O.z + (ez - O.z) * 0.45, fx = dfxNew(1.25, mx, my, mz);
  const bm = dfxBeamLayer(fx, "trace1", "add", 8, false), bl = dfxBeamLayer(fx, "arc1", "add", 8, false), core = dfxBeamLayer(fx, "magic5", "add", 6, false);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.95, 2.4, 0.72, 0.12, 0.42, 1.0, 1.6, 0.07, 20, 0.05, 0.5);
  dfxBeamAdd(bl, O.x, O.y, O.z, ex, ey, ez, T0 + 0.02, 0.88, 1.9, 0.85, 0.55, 0.85, 1.0, 3.0, 0.28, 24, 0.05, 0.5);
  dfxBeamAdd(core, O.x, O.y, O.z, ex, ey, ez, T0 + 0.03, 0.82, 0.62, 0.95, 0.88, 0.96, 1.0, 1.2, 0.02, 26, 0.05, 0.5);
  const gl = dfxLayer(fx, "magic5", "add", "bill", 28, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), fl = dfxLayer(fx, "flare1", "add", "bill", 8, false), sp = dfxLayer(fx, "spark4", "add", "bill", 32, false), ar = dfxLayer(fx, "arc2", "add", "bill", 24, false), gr = dfxLayer(fx, "light1", "add", "ground", 10, false);
  dfxCard(fl, O.x, O.y, O.z, 0, 0, 0, T0, 0.5, 1.2, 3.2, 0.6, 0.88, 1.0, 0.9, 0, 1.5, 0, 0.04, 0.4, 0.45, 1, 1);
  dfxCard(st, O.x, O.y, O.z, 0, 0, 0, T0 + 0.01, 0.42, 0.9, 2.6, 0.8, 0.95, 1.0, 0.9, 0, 2.2, 0, 0.04, 0.35, 0.45, 1, 1);
  for (let i = 0; i < 10; i++) { const k = i / 10, b = T0 + k * 0.12, x = O.x + (ex - O.x) * k, y = O.y + (ey - O.y) * k, z = O.z + (ez - O.z) * k; dfxCard(i % 2 ? ar : gl, x, y + (dfxRnd(i * 3) - 0.5) * 0.8, z + (dfxRnd(i * 5) - 0.5) * 0.8, 0, 0, 0, b, 0.5, 0.55, 1.3, 0.55, 0.86, 1.0, 0.62, dfxRnd(i * 7) * 6.3, 1.6, 0, 0.08, 0.45, 0.45, 1, 1.4); }
  for (let i = 0; i < 16; i++) { const a = dfxRnd(i * 3.3 + 2) * 6.3, e = (dfxRnd(i * 5.7) - 0.5) * 2.2, v = 5.5 + dfxRnd(i * 1.7) * 6, ce = Math.cos(e); dfxCard(sp, ex, ey, ez, Math.cos(a) * ce * v, Math.sin(e) * v, Math.sin(a) * ce * v, T0 + 0.62, 0.45 + dfxRnd(i) * 0.2, 0.2, 0.05, 0.72, 0.92, 1.0, 0.95, a, 5.2, 8, 0.04, 0.4, 0.45, 1, 1); }
  dfxCard(st, ex, ey, ez, 0, 0, 0, T0 + 0.64, 0.4, 1.0, 2.8, 0.8, 0.94, 1.0, 0.85, 0, 1.8, 0, 0.05, 0.35, 0.45, 1, 1);
  const gy = dfxGY(O.x, O.z, O.y - 1); dfxGroundAdd(gr, O.x, gy + 0.05, O.z, T0, 0.7, 1.2, 3.0, 0.35, 0.66, 1.0, 0.45, 0.08, 0.45, 0, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// ---------- BREACH ----------
// Aftershock: rolling orange-white wall of light / fireball with ground cracks, glowing spikes, smoke.
function a18AfterBoom(x, y, z) { try {
  const X = x, Z = z, gy = dfxGY(X, Z, Number.isFinite(y) ? y - 1 : 0), T0 = dfxU.value, fx = dfxNew(1.45, X, gy + 1.0, Z);
  const boom = dfxLayer(fx, "boom", "add", "bill", 6, false), st = dfxLayer(fx, "star3", "add", "bill", 14, false), fl = dfxLayer(fx, "flare1", "add", "bill", 10, false), ar = dfxLayer(fx, "arc1", "add", "bill", 26, false), sp = dfxLayer(fx, "spark1", "add", "bill", 26, false), mg = dfxLayer(fx, "magic5", "add", "bill", 24, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 6, false), gr = dfxLayer(fx, "light1", "add", "ground", 16, false), garc = dfxLayer(fx, "arc2", "add", "ground", 12, false), gb = dfxBeamLayer(fx, "trace1", "add", 10, false);
  dfxCard(boom, X, gy + 1.0, Z, 0, 0.3, 0, T0, 0.85, 1.6, 5.6, 1.0, 0.55, 0.16, 1.0, 0, 0.4, 0, 0.04, 0.35, 0.5, 1, 1);
  dfxCard(st, X, gy + 1.0, Z, 0, 0.2, 0, T0 + 0.02, 0.55, 1.2, 4.4, 1.0, 0.82, 0.42, 0.95, 0, 1.4, 0, 0.04, 0.4, 0.45, 1, 1);
  dfxCard(fl, X, gy + 1.0, Z, 0, 0.2, 0, T0, 0.45, 1.0, 3.6, 1.0, 0.72, 0.28, 0.85, 0, 1.4, 0, 0.04, 0.4, 0.45, 1, 1);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.3 + 0.1, r = 1.2 + dfxRnd(i) * 0.4;
    dfxCard(mg, X + Math.cos(a) * r, gy + 0.6 + dfxRnd(i + 2) * 0.8, Z + Math.sin(a) * r, Math.cos(a) * 5.6, 0.25, Math.sin(a) * 5.6, T0 + 0.06 + i * 0.006, 0.62, 0.8, 2.2, 1.0, 0.62, 0.22, 0.9, a, 1.8, 0, 0.06, 0.45, 0.5, 1, 1.6);
    dfxCard(sm, X + Math.cos(a) * 1.4, gy + 1.1 + dfxRnd(i + 3) * 0.8, Z + Math.sin(a) * 1.4, Math.cos(a) * 3.4, 1.0, Math.sin(a) * 3.4, T0 + 0.1 + i * 0.01, 1.0, 0.9, 0.5, 1.15, 0.68, 0.34, 0.45, dfxRnd(i * 5) * 6.3, 1.1, 0, 0.1, 0.55, 0.4, 1, 1); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3 + dfxRnd(i + 5) * 0.5, len = 2.4 + dfxRnd(i + 7) * 2.2; dfxBeamAdd(gb, X + Math.cos(a) * 0.4, gy + 0.08, Z + Math.sin(a) * 0.4, X + Math.cos(a) * len, gy + 0.08, Z + Math.sin(a) * len, T0 + 0.02 + i * 0.008, 0.95, 0.26, 0.9, 1.0, 0.56, 0.18, 1.0, 0.04, 18, 0.06, 0.5); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + dfxRnd(i + 3) * 0.6, len = 1.6 + dfxRnd(i + 9) * 1.6; dfxCard(sp, X + Math.cos(a) * 0.4, gy + 0.25, Z + Math.sin(a) * 0.4, Math.cos(a) * len * 3.0, 3.0 + dfxRnd(i) * 2.5, Math.sin(a) * len * 3.0, T0 + 0.02 + i * 0.006, 0.65, 0.22, 0.05, 1.0, 0.55, 0.2, 0.95, a, 4.0, 8, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.3 + 0.4, r = 0.7 + dfxRnd(i + 4) * 0.5; dfxCard(ar, X + Math.cos(a) * r, gy + 0.8 + dfxRnd(i) * 0.6, Z + Math.sin(a) * r, Math.cos(a) * 1.6, 1.2, Math.sin(a) * 1.6, T0 + 0.03 + i * 0.01, 0.48, 0.34, 0.72, 1.0, 0.65, 0.22, 0.85, a, 2.8, 0, 0.05, 0.4, 0.45, 1, 1.5); }
  dfxGroundAdd(sc, X, gy + 0.04, Z, T0 + 0.05, 1.3, 2.0, 2.8, 0.04, 0.03, 0.02, 0.72, 0.05, 0.45, 0, 0);
  dfxGroundAdd(gr, X, gy + 0.055, Z, T0 + 0.02, 0.95, 0.8, 5.2, 1.0, 0.48, 0.12, 0.7, 0.06, 0.45, 0, 0);
  dfxGroundAdd(garc, X, gy + 0.065, Z, T0 + 0.03, 0.85, 0.7, 4.4, 1.0, 0.62, 0.22, 0.8, 0.06, 0.45, 0, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Flashpoint: white-amber flash burst with long rays.
function a18Flare(p, size) { try {
  const P = dfxPP(p), R = Math.max(1, (size || 7)) / 7, T0 = dfxU.value, fx = dfxNew(0.7, P.x, P.y, P.z);
  const st = dfxLayer(fx, "star3", "add", "bill", 12, false), fl = dfxLayer(fx, "flare1", "add", "bill", 8, false), sp = dfxLayer(fx, "spark1", "add", "bill", 28, false), ar = dfxLayer(fx, "arc1", "add", "bill", 18, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 18, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false), ray = dfxBeamLayer(fx, "trace1", "add", 12, false);
  dfxCard(fl, P.x, P.y, P.z, 0, 0, 0, T0, 0.45, 0.9 * R, 3.6 * R, 1.0, 0.95, 0.82, 1.0, 0, 1.0, 0, 0.03, 0.35, 0.45, 1, 1);
  dfxCard(st, P.x, P.y, P.z, 0, 0, 0, T0 + 0.01, 0.38, 1.1 * R, 4.2 * R, 1.0, 0.98, 0.9, 1.0, 0, 2.0, 0, 0.03, 0.3, 0.45, 1, 1);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + dfxRnd(i) * 0.2, rr = 3.0 * R + dfxRnd(i + 2) * 2.2 * R; dfxBeamAdd(ray, P.x, P.y, P.z, P.x + Math.cos(a) * rr, P.y + (dfxRnd(i + 4) - 0.5) * rr * 0.5, P.z + Math.sin(a) * rr, T0 + i * 0.006, 0.36, 0.26 * R, 0.95, 1.0, 0.94, 0.74, 1.0, 0.03, 26, 0.04, 0.5); }
  for (let i = 0; i < 16; i++) { const a = dfxRnd(i * 3.3 + 2) * 6.3, e = (dfxRnd(i * 5.1) - 0.5) * 2.0, v = 5.5 + dfxRnd(i * 1.7) * 5.5, ce = Math.cos(e); dfxCard(sp, P.x, P.y, P.z, Math.cos(a) * ce * v, Math.sin(e) * v, Math.sin(a) * ce * v, T0 + 0.01, 0.42 + dfxRnd(i) * 0.16, 0.22, 0.05, 1.0, 0.92, 0.72, 0.95, a, 5.0, 6, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.3 + 0.3, r = 0.25 + dfxRnd(i) * 0.3; dfxCard(ar, P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, P.z + Math.sin(a * 1.3) * r, Math.cos(a) * 2.4, 1.2, Math.sin(a) * 2.4, T0 + 0.02, 0.38, 0.35, 0.8, 1.0, 0.85, 0.55, 0.85, a, 2.8, 0, 0.05, 0.4, 0.45, 1, 1.5); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3, r = 0.4 + dfxRnd(i + 3) * 0.5; dfxCard(sm, P.x + Math.cos(a) * r, P.y + Math.sin(a) * r * 0.5, P.z + Math.sin(a) * r, Math.cos(a) * 1.6, 0.6, Math.sin(a) * 1.6, T0 + 0.02, 0.55, 0.5, 0.8, 1.1, 1.0, 0.86, 0.35, dfxRnd(i * 5) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  const gy = dfxGY(P.x, P.z, P.y - 1); dfxGroundAdd(gr, P.x, gy + 0.055, P.z, T0 + 0.01, 0.5, 0.8, 3.4 * R, 1.0, 0.92, 0.7, 0.6, 0.06, 0.45, 0, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Fault Line: ground tremor strip that runs forward, firing orange bursts along the line.
function a18FaultVis(px, pz, fx, fz, nr, L, w) { try {
  const dl = Math.hypot(fx, fz) || 1, ux = fx / dl, uz = fz / dl, start = Math.max(0, nr || 0), len = Math.max(1, L || 8), halfW = Math.max(0.5, w || 4), T0 = dfxU.value, end = start + len;
  const steps = Math.max(4, Math.min(18, Math.round(len / 1.6))), cx = px + ux * (start + len * 0.5), cz = pz + uz * (start + len * 0.5), gy0 = dfxGY(px + ux * start, pz + uz * start, 0);
  const out = dfxNew(1.9, cx, gy0 + 0.6, cz);
  const gl = dfxLayer(out, "magic5", "add", "bill", 40, false), st = dfxLayer(out, "star3", "add", "bill", 26, false), ar = dfxLayer(out, "arc1", "add", "bill", 24, false), ar3 = dfxLayer(out, "arc3", "add", "bill", 20, false), sp = dfxLayer(out, "spark1", "add", "bill", 40, false), sm = dfxLayer(out, "vapor2", "norm", "bill", 36, false), gr = dfxLayer(out, "light1", "add", "ground", 48, false), garc = dfxLayer(out, "arc2", "add", "ground", 26, false), sc = dfxLayer(out, "scorch1", "norm", "ground", 24, false), bm = dfxBeamLayer(out, "trace1", "add", 18, false);
  const sx = -uz, sz = ux;
  dfxBeamAdd(bm, px + ux * start, gy0 + 0.07, pz + uz * start, px + ux * end, gy0 + 0.07, pz + uz * end, T0, 1.55, halfW * 0.5, 0.75, 1.0, 0.55, 0.16, 3.0, 0.06, 18, 0.12, 0.55);
  for (let i = 0; i < steps; i++) { const k = i / steps, s = start + len * (i + 0.5) / steps, x = px + ux * s, z = pz + uz * s, gy = dfxGY(x, z, gy0), b = T0 + k * 0.78;
    dfxCard(i % 2 ? ar : ar3, x, gy + 0.25, z, sx * 1.6 * (dfxRnd(i) - 0.5), 0.3, sz * 1.6 * (dfxRnd(i + 3) - 0.5), b, 0.55, 0.45, 1.1, 1.0, 0.62, 0.22, 0.8, dfxRnd(i * 5) * 6.3, 2.2, 0, 0.06, 0.45, 0.45, 1, 1.5);
    dfxCard(gl, x, gy + 0.55, z, 0, 0.5, 0, b, 0.6, 0.65, 1.5, 1.0, 0.58, 0.2, 0.65, 0, 1.4, 0, 0.08, 0.45, 0.45, 1, 1.4);
    dfxCard(sm, x, gy + 0.5, z, sx * 1.2 * (dfxRnd(i + 7) - 0.5), 1.2, sz * 1.2 * (dfxRnd(i + 9) - 0.5), b + 0.04, 0.85, 0.65, 1.5, 0.68, 0.56, 0.46, 0.35, dfxRnd(i * 7) * 6.3, 1.0, 0, 0.12, 0.55, 0.4, 1, 1);
    if (i % 2 === 0) dfxCard(st, x + (dfxRnd(i) - 0.5) * halfW, gy + 0.22, z + (dfxRnd(i + 2) - 0.5) * halfW, 0, 0.6, 0, b + 0.02, 0.42, 0.35, 0.9, 1.0, 0.72, 0.3, 0.8, dfxRnd(i * 3) * 6.3, 1.6, 0, 0.06, 0.4, 0.45, 1, 1);
    dfxGroundAdd(gr, x, gy + 0.055, z, b + 0.02, 0.6, 1.0, halfW * 1.2, 1.0, 0.45, 0.12, 0.42, 0.08, 0.45, 0, 0);
    for (let sd = -1; sd <= 1; sd += 2) { const x2 = x + sx * sd * halfW, z2 = z + sz * sd * halfW; dfxGroundAdd(garc, x2, dfxGY(x2, z2, gy) + 0.06, z2, b + 0.04, 0.35, 0.4, 0.9, 1.0, 0.65, 0.24, 0.65, 0.06, 0.45, 0, 0); }
    if (i % 2 === 0) dfxCard(sp, x, gy + 0.25, z, (dfxRnd(i * 3) - 0.5) * 4, 3.0 + dfxRnd(i) * 3.0, (dfxRnd(i * 5) - 0.5) * 4, b + 0.02, 0.55, 0.18, 0.05, 1.0, 0.62, 0.22, 0.95, 0, 4.5, 9, 0.04, 0.4, 0.45, 1, 1);
    if (i % 3 === 0) dfxCard(sc, x, gy + 0.035, z, 0, 0, 0, b, 1.4, 1.1, 1.4, 0.04, 0.03, 0.02, 0.65, dfxRnd(i) * 6.3, 0, 0, 0.08, 0.45, 0.4, 1, 1.2);
  }
  const ex = px + ux * end, ez = pz + uz * end, egy = dfxGY(ex, ez, gy0);
  dfxCard(gl, ex, egy + 0.6, ez, 0, 0.3, 0, T0 + 0.82, 0.7, 1.4, 3.2, 1.0, 0.6, 0.2, 0.7, 0, 1.4, 0, 0.08, 0.45, 0.45, 1, 1.5);
  dfxCard(st, ex, egy + 0.5, ez, 0, 0, 0, T0 + 0.82, 0.45, 0.8, 2.0, 1.0, 0.78, 0.32, 0.85, 0, 1.8, 0, 0.06, 0.4, 0.45, 1, 1);
  return dfxHandle(out); } catch (e) { dfxErr(e); return null; } }

// Rolling Thunder: one wide orange quake blast (8 of these cascade forward in the ult).
function a18QuakeBlast(cx, gy, cz, yaw, w, seg, fault) { try {
  const GYv = Number.isFinite(gy) ? gy : dfxGY(cx, cz, 0), W = Math.max(2, w || 10), SG = Math.max(1, seg || 4), T0 = dfxU.value, fx = dfxNew(1.25, cx, GYv + 0.7, cz);
  const gl = dfxLayer(fx, "magic5", "add", "bill", 26, false), st = dfxLayer(fx, "star3", "add", "bill", 14, false), fl = dfxLayer(fx, "flare1", "add", "bill", 8, false), ar = dfxLayer(fx, "arc1", "add", "bill", 20, false), sp = dfxLayer(fx, "spark4", "add", "bill", 30, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), gr = dfxLayer(fx, "light1", "add", "ground", 24, false), garc = dfxLayer(fx, "arc2", "add", "ground", 18, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 10, false), bm = dfxBeamLayer(fx, "trace1", "add", 10, false);
  const ux = -Math.sin(yaw || 0), uz = -Math.cos(yaw || 0), sx = -uz, sz = ux;
  dfxCard(gl, cx, GYv + 0.65, cz, 0, 0.3, 0, T0, 0.65, 1.6, 4.0, 1.0, 0.58, 0.2, 0.72, 0, 1.2, 0, 0.07, 0.45, 0.45, 1, 1.6);
  dfxCard(st, cx, GYv + 0.55, cz, 0, 0, 0, T0 + 0.01, 0.42, 0.9, 2.5, 1.0, 0.76, 0.3, 0.88, 0, 1.8, 0, 0.05, 0.4, 0.45, 1, 1);
  dfxCard(fl, cx, GYv + 0.7, cz, 0, 0, 0, T0, 0.36, 1.2, 3.0, 1.0, 0.7, 0.28, 0.7, 0, 1.4, 0, 0.04, 0.4, 0.45, 1, 1);
  for (let i = 0; i < 10; i++) { const off = (i / 9 - 0.5) * W * 0.9, x = cx + sx * off, z = cz + sz * off, gy2 = dfxGY(x, z, GYv);
    dfxCard(i % 2 ? gl : st, x, gy2 + 0.5 + dfxRnd(i + 3) * 0.5, z, 0, 0.4, 0, T0 + 0.03 + i * 0.008, 0.62, 0.9, 2.3, 1.0, 0.62, 0.22, 0.72, dfxRnd(i * 5) * 6.3, 1.5, 0, 0.07, 0.45, 0.45, 1, 1.4);
    dfxCard(sm, x + (dfxRnd(i + 2) - 0.5) * 1.2, gy2 + 0.8, z + (dfxRnd(i + 4) - 0.5) * 1.2, (dfxRnd(i + 5) - 0.5) * 1.6, 1.5 + dfxRnd(i) * 1.2, (dfxRnd(i + 6) - 0.5) * 1.6, T0 + 0.06 + i * 0.01, 0.95, 0.9, 1.9, 0.62, 0.58, 0.52, 0.42, dfxRnd(i * 7) * 6.3, 1.0, 0, 0.12, 0.55, 0.4, 1, 1);
    dfxCard(sp, x, gy2 + 0.25, z, (dfxRnd(i * 3) - 0.5) * 5, 4.0 + dfxRnd(i * 2) * 4.0, (dfxRnd(i * 5) - 0.5) * 5, T0 + 0.02 + i * 0.006, 0.6, 0.22, 0.05, 1.0, 0.58, 0.2, 0.95, dfxRnd(i) * 6.3, 5.0, 10, 0.04, 0.4, 0.45, 1, 1);
    if (i % 3 === 0) dfxCard(ar, x, gy2 + 0.6, z, sx * (dfxRnd(i) - 0.5) * 2.4, 1.0, sz * (dfxRnd(i) - 0.5) * 2.4, T0 + 0.03 + i * 0.01, 0.42, 0.4, 0.85, 1.0, 0.7, 0.28, 0.8, dfxRnd(i) * 6.3, 2.4, 0, 0.05, 0.4, 0.45, 1, 1.5);
  }
  for (let i = 0; i < 6; i++) { const off = (i / 5 - 0.5) * SG * 0.9, x0 = cx + sx * off, z0 = cz + sz * off; dfxBeamAdd(bm, x0 - ux * 0.3, GYv + 0.07, z0 - uz * 0.3, x0 + ux * 1.8 + (dfxRnd(i) - 0.5) * 1.4, GYv + 0.07, z0 + uz * 1.8 + (dfxRnd(i + 3) - 0.5) * 1.4, T0 + 0.02 + i * 0.008, 0.85, 0.24, 0.9, 1.0, 0.56, 0.18, 1.0, 0.05, 18, 0.06, 0.5); }
  dfxGroundAdd(sc, cx, GYv + 0.04, cz, T0 + 0.05, 1.1, 1.6, W * 0.75, 0.04, 0.03, 0.02, 0.65, 0.05, 0.45, 0, 0);
  dfxGroundAdd(gr, cx, GYv + 0.055, cz, T0 + 0.02, 0.75, 0.9, W * 1.05, 1.0, 0.48, 0.12, 0.6, 0.06, 0.45, 0, 0);
  dfxGroundAdd(garc, cx, GYv + 0.065, cz, T0 + 0.02, 0.65, 0.8, W * 0.95, 1.0, 0.6, 0.22, 0.75, 0.06, 0.45, 0, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// ---------- SKYE ----------
// Regrowth: green healing glow in her hands plus rising motes and a soft ground ring. Persists until ended.
function skxRegrowth(x, y, z, radius, own) { try {
  const gy = dfxGY(x, z, typeof y === "number" ? y : 0), root = new THREE.Group(); root.position.set(x, gy, z); scene.add(root);
  const handM = dfxMeshMat("magic5", "add", 0x6dffb0, 0.9, false);
  const hl = new THREE.Sprite(handM); hl.scale.set(0.85, 0.85, 1); hl.position.set(-0.34, 1.16, 0.28); hl.raycast = function () {}; root.add(hl);
  const hr = new THREE.Sprite(handM); hr.scale.set(0.85, 0.85, 1); hr.position.set(0.34, 1.16, 0.28); hr.raycast = function () {}; root.add(hr);
  const core = new THREE.Sprite(handM); core.scale.set(0.6, 0.6, 1); core.position.set(0, 1.28, 0.2); core.raycast = function () {}; root.add(core);
  const fx = dfxNew(1e9, x, gy + 1.0, z); fx.objs.push(root); fx.centerObj = root;
  const mot = dfxLayer(fx, "magic5", "add", "bill", 80, true), sp = dfxLayer(fx, "spark1", "add", "bill", 50, true), st = dfxLayer(fx, "star3", "add", "bill", 20, true), sm = dfxLayer(fx, "vapor3", "norm", "bill", 32, true), gr = dfxLayer(fx, "light1", "add", "ground", 12, true), ringL = dfxLayer(fx, "arc2", "add", "ground", 16, false);
  dfxGroundAdd(ringL, x, gy + 0.055, z, dfxU.value, 999, 2.4, 2.8, 0.28, 1.0, 0.55, 0.55, 0.1, 0.55, 0, 0);
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { const s = dfxU.value, p = root.position;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.05;
      for (let k = 0; k < 2; k++) { const a = dfxRnd(age * 7 + k * 3.1) * 6.3, rr = 0.5 + dfxRnd(age * 9 + k * 5) * 2.1;
        dfxCardEmit(mot, p.x + Math.cos(a) * rr, dfxGY(p.x, p.z, gy) + 0.15 + dfxRnd(age * 11 + k) * 1.6, p.z + Math.sin(a) * rr, Math.sin(a) * 0.14, 0.55 + dfxRnd(age * 13 + k) * 0.45, -Math.cos(a) * 0.14, s, 0.9, 0.24, 0.52, 0.4, 0.95, 0.62, 0.8, dfxRnd(age * 17 + k) * 6.3, 1.8, 0, 0.12, 0.55, 0.45, 1, 1.25);
        if (k === 1) dfxCardEmit(st, p.x + (dfxRnd(age * 19) - 0.5) * 0.3, dfxGY(p.x, p.z, gy) + 1.18 + (dfxRnd(age * 21) - 0.5) * 0.18, p.z + 0.22 + (dfxRnd(age * 23) - 0.5) * 0.2, (dfxRnd(age * 25) - 0.5) * 0.3, 0.45, (dfxRnd(age * 27) - 0.5) * 0.3, s, 0.5, 0.26, 0.68, 0.55, 1.0, 0.7, 0.7, dfxRnd(age * 29) * 6.3, 2.4, 0, 0.08, 0.45, 0.45, 1, 1.3); } }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.16; dfxCardEmit(sm, p.x + (dfxRnd(age * 31) - 0.5) * 1.4, dfxGY(p.x, p.z, gy) + 0.25, p.z + (dfxRnd(age * 37) - 0.5) * 1.4, 0, 0.35, 0, s, 0.95, 0.55, 1.25, 0.18, 0.55, 0.38, 0.24, dfxRnd(age * 41) * 6.3, 0.8, 0, 0.15, 0.6, 0.4, 1, 1); dfxCardEmit(gr, p.x, dfxGY(p.x, p.z, gy) + 0.045, p.z, 0, 0, 0, s, 0.3, 1.3, 2.6, 0.25, 0.8, 0.5, 0.35, 0, 0, 0, 0.1, 0.4, 0, 1, 1); }
    const pulse = 0.85 + 0.15 * Math.sin(age * 5.2); hl.scale.set(0.8 * pulse, 0.8 * pulse, 1); hr.scale.set(0.8 * pulse, 0.8 * pulse, 1); core.scale.set(0.55 * pulse, 0.55 * pulse, 1);
  };
  const handle = dfxHandle(fx);
  handle.move = function (nx, ny, nz) { root.position.set(nx, Number.isFinite(ny) ? dfxGY(nx, nz, ny) : dfxGY(nx, nz, gy), nz); fx.cx = nx; fx.cz = nz; };
  return handle; } catch (e) { dfxErr(e); return null; } }

// Trailblazer: glowing blue-white tiger creature with fins and a running cycle; leap/concuss is skxTrailLeap.
function skxTrailblazer(x, y, z, yaw) { try {
  const G = ifxGeos(), gy = dfxGY(x, z, typeof y === "number" ? y : 0), root = new THREE.Group(); root.position.set(x, gy, z); root.rotation.y = yaw || 0;
  const bodyM = dfxSolid(0x1b4b5c), glowM = dfxMeshMat(null, "add", 0x7fe8ff, 0.9, false), darkM = dfxSolid(0x0c2230);
  ifxMesh(G.sph, bodyM, 0.34, 0.32, 0.62, 0, 0.62, 0, root); ifxMesh(G.sph, bodyM, 0.38, 0.36, 0.34, 0, 0.68, 0.36, root); ifxMesh(G.sph, bodyM, 0.26, 0.24, 0.28, 0, 0.84, 0.66, root);
  const snout = ifxMesh(G.cone, darkM, 0.14, 0.2, 0.14, 0, 0.78, 0.88, root); snout.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { ifxMesh(G.cone, bodyM, 0.08, 0.14, 0.08, s * 0.13, 1.0, 0.6, root); ifxMesh(G.sph, glowM, 0.035, 0.035, 0.035, s * 0.085, 0.88, 0.86, root); }
  for (let i = 0; i < 5; i++) { const sp = ifxMesh(G.cone, glowM, 0.08 - i * 0.008, 0.32 - i * 0.03, 0.08, 0, 0.92 + Math.sin(i * 0.9) * 0.02, 0.35 - i * 0.22, root); sp.rotation.x = -0.35; }
  const legs = []; for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, g = new THREE.Group(); g.position.set(s * 0.24, 0.46, i < 2 ? 0.36 : -0.38); const l = ifxMesh(G.cyl, bodyM, 0.085, 0.52, 0.085, 0, -0.26, 0, g); l.raycast = function () {}; ifxMesh(G.sph, glowM, 0.1, 0.07, 0.14, 0, -0.52, 0.04, g); root.add(g); legs.push(g); }
  const tail = new THREE.Group(); tail.position.set(0, 0.72, -0.52); const t1 = ifxMesh(G.cyl, bodyM, 0.07, 0.5, 0.07, 0, 0.08, -0.24, tail); t1.rotation.x = 1.15; const t2 = ifxMesh(G.cone, glowM, 0.1, 0.34, 0.1, 0, 0.3, -0.52, tail); t2.rotation.x = -0.7; root.add(tail);
  const glow = dfxSprite("magic5", 0x6fe8ff, 0.35, 1.3); glow.position.set(0, 0.65, 0.1); root.add(glow);
  scene.add(root);
  const fx = dfxNew(1e9, x, gy + 0.6, z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "magic5", "add", "bill", 64, true), sm = dfxLayer(fx, "vapor3", "norm", "bill", 32, true), grd = dfxLayer(fx, "light1", "add", "ground", 8, true);
  fx._ne = 0; fx._ng = 0; let lx = x, lz = z, stride = 0;
  fx.tick = function (dt, age) { const pos = root.position, dx = pos.x - lx, dz = pos.z - lz, mv = Math.hypot(dx, dz) / Math.max(1e-4, dt), run = Math.min(1, mv / 3.4); lx = pos.x; lz = pos.z; stride += mv * dt * 7.5;
    for (let i = 0; i < 4; i++) legs[i].rotation.x = Math.sin(stride + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.7 : 0)) * 0.72 * Math.max(0.25, run);
    root.position.y = dfxGY(pos.x, pos.z, gy) + Math.abs(Math.sin(age * 10)) * 0.03; tail.rotation.y = Math.sin(age * 7) * 0.4;
    const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045; for (let k = 0; k < 2; k++) { const cy = Math.cos(root.rotation.y), sy = Math.sin(root.rotation.y), bx = pos.x - sy * 0.3 + (dfxRnd(age * 7 + k * 3) - 0.5) * 0.4, bz = pos.z - cy * 0.3 + (dfxRnd(age * 9 + k * 5) - 0.5) * 0.4;
        dfxCardEmit(tr, bx, pos.y + 0.35 + dfxRnd(age * 11 + k) * 0.5, bz, -sy * 0.6 + (dfxRnd(age * 13 + k) - 0.5) * 0.7, 0.35, -cy * 0.6 + (dfxRnd(age * 17 + k) - 0.5) * 0.7, s, 0.38, 0.32, 0.62, 0.42, 0.82, 1.0, 0.65 * Math.max(0.3, run), dfxRnd(age * 19 + k) * 6.3, 1.8, 0, 0.08, 0.45, 0.45, 1, 1.35);
        if (k === 1) dfxCardEmit(sm, bx, pos.y + 0.18, bz, (dfxRnd(age * 23 + k) - 0.5) * 0.4, 0.35, (dfxRnd(age * 29 + k) - 0.5) * 0.4, s, 0.5, 0.36, 0.72, 0.22, 0.48, 0.75, 0.42 * Math.max(0.25, run), dfxRnd(age * 31 + k) * 6.3, 1.2, 0, 0.12, 0.55, 0.4, 1, 1); } }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.2; dfxCardEmit(grd, pos.x, pos.y + 0.045, pos.z, 0, 0, 0, s, 0.28, 0.9, 1.8, 0.28, 0.62, 1.0, 0.35, 0, 0, 0, 0.12, 0.4, 0, 1, 1); } };
  const handle = dfxHandle(fx);
  handle.move = function (nx, ny, nz, yw) { root.position.set(nx, Number.isFinite(ny) ? ny : dfxGY(nx, nz, gy), nz); if (yw !== undefined) root.rotation.y = yw; fx.cx = nx; fx.cz = nz; };
  return handle; } catch (e) { dfxErr(e); return null; } }

// Trailblazer leap: blue-white concuss burst ring, flash, smoke and shards.
function skxTrailLeap(p) { try {
  const P = dfxPP(p), gy = dfxGY(P.x, P.z, P.y), px = P.x, py = gy + 0.35, pz = P.z, T0 = dfxU.value, fx = dfxNew(0.9, px, py, pz);
  const st = dfxLayer(fx, "star3", "add", "bill", 14, false), fl = dfxLayer(fx, "flare1", "add", "bill", 8, false), mg = dfxLayer(fx, "magic5", "add", "bill", 22, false), ar = dfxLayer(fx, "arc1", "add", "bill", 20, false), sp = dfxLayer(fx, "spark1", "add", "bill", 24, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 24, false), gr = dfxLayer(fx, "light1", "add", "ground", 14, false), garc = dfxLayer(fx, "arc2", "add", "ground", 12, false);
  dfxCard(fl, px, py, pz, 0, 0, 0, T0, 0.42, 0.9, 2.8, 0.72, 0.95, 0.88, 0.9, 0, 1.4, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxCard(st, px, py, pz, 0, 0, 0, T0 + 0.01, 0.38, 0.8, 2.4, 0.82, 0.96, 0.86, 0.9, 0, 2.0, 0, 0.04, 0.35, 0.45, 1, 1);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + dfxRnd(i) * 0.3, r = 0.9 + dfxRnd(i + 2) * 1.0; dfxCard(mg, px + Math.cos(a) * 0.4, gy + 0.45 + dfxRnd(i + 3) * 0.5, pz + Math.sin(a) * 0.4, Math.cos(a) * r * 2.6, 0.5, Math.sin(a) * r * 2.6, T0 + 0.03 + i * 0.006, 0.55, 0.6, 1.5, 0.35, 0.94, 0.78, 0.65, a, 1.8, 0, 0.06, 0.45, 0.45, 1, 1.4); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.3 + 0.2, r = 0.5 + dfxRnd(i + 5) * 0.5; dfxCard(i % 2 ? ar : mg, px + Math.cos(a) * r, gy + 0.5 + dfxRnd(i) * 0.4, pz + Math.sin(a) * r, Math.cos(a) * 1.8, 0.9, Math.sin(a) * 1.8, T0 + 0.02 + i * 0.008, 0.42, 0.6, 1.3, 0.6, 0.94, 0.82, 0.7, a * 2.0, 2.8, 0, 0.05, 0.4, 0.45, 1, 1.5); }
  for (let i = 0; i < 12; i++) { const a = dfxRnd(i * 3.1 + 4) * 6.3, e = (dfxRnd(i * 5.3) - 0.5) * 1.8, v = 4.2 + dfxRnd(i * 1.7) * 4.0, ce = Math.cos(e); dfxCard(sp, px, py, pz, Math.cos(a) * ce * v, Math.sin(e) * v + 1.2, Math.sin(a) * ce * v, T0 + 0.01, 0.45, 0.18, 0.05, 0.7, 0.96, 0.84, 0.92, a, 4.6, 7, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3, r = 0.25 + dfxRnd(i + 7) * 0.4; dfxCard(sm, px + Math.cos(a) * r, gy + 0.32, pz + Math.sin(a) * r, Math.cos(a) * 1.8, 0.7, Math.sin(a) * 1.8, T0 + 0.03, 0.6, 0.55, 0.4, 1.2, 0.55, 0.72, 0.42, dfxRnd(i * 5) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  dfxGroundAdd(gr, px, gy + 0.055, pz, T0 + 0.01, 0.6, 0.7, 3.6, 0.42, 0.9, 0.66, 0.65, 0.06, 0.45, 0, 0);
  dfxGroundAdd(garc, px, gy + 0.065, pz, T0 + 0.02, 0.55, 0.6, 3.2, 0.6, 0.96, 0.78, 0.75, 0.06, 0.45, 0, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Guiding Light: teal-green hawk with flapping wings; move() steers it, skxHawkFlash is the flash.
function skxHawk(x, y, z, yaw) { try {
  const G = ifxGeos(), root = new THREE.Group(); root.position.set(x, y, z); root.rotation.y = yaw || 0;
  const bodyM = dfxSolid(0x165a5c), darkM = dfxSolid(0x0a2a2c), glowM = dfxMeshMat(null, "add", 0x8effd8, 0.95, false), hotM = dfxMeshMat(null, "add", 0xffd27a, 0.9, false);
  ifxMesh(G.sph, bodyM, 0.22, 0.18, 0.46, 0, 0, 0, root); ifxMesh(G.sph, bodyM, 0.16, 0.15, 0.18, 0, 0.08, 0.36, root);
  const beak = ifxMesh(G.cone, hotM, 0.07, 0.2, 0.07, 0, 0.04, 0.55, root); beak.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { ifxMesh(G.sph, glowM, 0.035, 0.025, 0.035, s * 0.065, 0.13, 0.44, root); }
  for (let i = 0; i < 3; i++) { const tf = ifxMesh(G.cone, i === 1 ? glowM : dfxSolid(0x0e3a3c), 0.08, 0.34, 0.03, 0, 0.02, -0.45 - i * 0.03, root); tf.rotation.x = 1.25; tf.rotation.z = (i - 1) * 0.32; }
  const wings = [];
  for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.16, 0.08, 0.04);
    const a = ifxMesh(G.sph, bodyM, 0.62, 0.03, 0.28, s * 0.5, 0, 0, w); a.rotation.y = -s * 0.35;
    const b = ifxMesh(G.cone, glowM, 0.2, 0.3, 0.04, s * 0.84, 0.01, -0.06, w); b.rotation.z = -s * Math.PI / 2; b.rotation.y = -s * 0.3;
    root.add(w); wings.push(w); }
  const glow = dfxSprite("magic5", 0x7dffd0, 0.4, 1.1); glow.position.set(0, 0.02, 0.05); root.add(glow);
  scene.add(root);
  const fx = dfxNew(1e9, x, y, z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "magic5", "add", "bill", 64, true), tr2 = dfxLayer(fx, "spark1", "add", "bill", 32, true), sm = dfxLayer(fx, "vapor3", "norm", "bill", 24, true);
  let lx = x, ly = y, lz = z;
  fx._ne = 0;
  fx.tick = function (dt, age) { const pos = root.position, dx = pos.x - lx, dy = pos.y - ly, dz = pos.z - lz, sp = Math.hypot(dx, dy, dz) / Math.max(1e-4, dt); lx = pos.x; ly = pos.y; lz = pos.z;
    const flap = Math.sin(age * (7 + Math.min(10, sp * 0.5)));
    wings[0].rotation.z = -(0.12 + flap * 0.6); wings[1].rotation.z = (0.12 + flap * 0.6);
    root.position.y = pos.y + Math.sin(age * 3.2) * 0.025; root.rotation.z = Math.sin(age * 2.6) * 0.12;
    const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045; const cy = Math.cos(root.rotation.y), sy = Math.sin(root.rotation.y);
      for (let k = 0; k < 2; k++) { const bx = pos.x - sy * 0.35 + (dfxRnd(age * 7 + k * 3) - 0.5) * 0.3, by = root.position.y + (dfxRnd(age * 9 + k * 5) - 0.5) * 0.3, bz = pos.z - cy * 0.35 + (dfxRnd(age * 11 + k) - 0.5) * 0.3;
        dfxCardEmit(tr, bx, by, bz, (dfxRnd(age * 13 + k) - 0.5) * 0.5, 0.25, (dfxRnd(age * 17 + k) - 0.5) * 0.5, s, 0.42, 0.26, 0.58, 0.46, 0.95, 0.82, 0.7, dfxRnd(age * 19 + k) * 6.3, 2.0, 0, 0.08, 0.45, 0.45, 1, 1.3);
        if (k === 1) dfxCardEmit(tr2, bx, by, bz, (dfxRnd(age * 21) - 0.5) * 0.8, 0.35, (dfxRnd(age * 23) - 0.5) * 0.8, s, 0.4, 0.14, 0.05, 0.7, 0.96, 0.84, 0.9, 0, 4.2, 2, 0.05, 0.45, 0.45, 1, 1.2); } } };
  const handle = dfxHandle(fx);
  handle.move = function (nx, ny, nz, yw) { root.position.set(nx, ny, nz); if (yw !== undefined) root.rotation.y = yw; fx.cx = nx; fx.cy = ny; fx.cz = nz; };
  return handle; } catch (e) { dfxErr(e); return null; } }

// Guiding Light pop: white-green flash burst with rays, ring, smoke and sparks.
function skxHawkFlash(p) { try {
  const P = dfxPP(p), T0 = dfxU.value, fx = dfxNew(0.72, P.x, P.y, P.z);
  const st = dfxLayer(fx, "star3", "add", "bill", 12, false), fl = dfxLayer(fx, "flare1", "add", "bill", 8, false), mg = dfxLayer(fx, "magic5", "add", "bill", 20, false), ar = dfxLayer(fx, "arc2", "add", "bill", 18, false), sp = dfxLayer(fx, "spark1", "add", "bill", 26, false), sm = dfxLayer(fx, "vapor3", "norm", "bill", 18, false), gr = dfxLayer(fx, "light1", "add", "ground", 10, false), ray = dfxBeamLayer(fx, "trace1", "add", 10, false);
  dfxCard(fl, P.x, P.y, P.z, 0, 0, 0, T0, 0.42, 1.0, 4.0, 0.86, 1.0, 0.9, 1.0, 0, 1.2, 0, 0.03, 0.35, 0.45, 1, 1);
  dfxCard(st, P.x, P.y, P.z, 0, 0, 0, T0 + 0.01, 0.36, 1.0, 3.8, 0.9, 1.0, 0.92, 1.0, 0, 2.0, 0, 0.03, 0.3, 0.45, 1, 1);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + dfxRnd(i) * 0.2, rr = 3.2 + dfxRnd(i + 2) * 2.0; dfxBeamAdd(ray, P.x, P.y, P.z, P.x + Math.cos(a) * rr, P.y + (dfxRnd(i + 4) - 0.5) * rr * 0.5, P.z + Math.sin(a) * rr, T0 + i * 0.006, 0.34, 0.26, 0.9, 0.82, 1.0, 0.86, 1.0, 0.03, 26, 0.04, 0.5); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.3, r = 0.25 + dfxRnd(i) * 0.3; dfxCard(ar, P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, P.z + Math.sin(a * 1.3) * r, Math.cos(a) * 2.4, 1.2, Math.sin(a) * 2.4, T0 + 0.02, 0.38, 0.35, 0.8, 0.82, 1.0, 0.86, 0.85, a, 2.8, 0, 0.05, 0.4, 0.45, 1, 1.5); }
  for (let i = 0; i < 14; i++) { const a = dfxRnd(i * 3.3 + 2) * 6.3, e = (dfxRnd(i * 5.1) - 0.5) * 2.0, v = 5.5 + dfxRnd(i * 1.7) * 5.0, ce = Math.cos(e); dfxCard(sp, P.x, P.y, P.z, Math.cos(a) * ce * v, Math.sin(e) * v, Math.sin(a) * ce * v, T0 + 0.01, 0.42 + dfxRnd(i) * 0.16, 0.22, 0.05, 0.86, 1.0, 0.9, 0.95, a, 5.0, 6, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3, r = 0.3 + dfxRnd(i + 3) * 0.45; dfxCard(mg, P.x + Math.cos(a) * r, P.y + Math.sin(a) * r * 0.5, P.z + Math.sin(a) * r, Math.cos(a) * 1.6, 0.5, Math.sin(a) * 1.6, T0 + 0.02, 0.5, 0.45, 0.9, 0.55, 1.0, 0.75, 0.6, dfxRnd(i * 5) * 6.3, 1.4, 0, 0.08, 0.5, 0.45, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3, r = 0.35 + dfxRnd(i + 5) * 0.4; dfxCard(sm, P.x + Math.cos(a) * r, P.y + Math.sin(a) * r * 0.5, P.z + Math.sin(a) * r, Math.cos(a) * 1.7, 0.6, Math.sin(a) * 1.7, T0 + 0.03, 0.55, 0.5, 0.75, 0.6, 0.95, 0.78, 0.38, dfxRnd(i * 7) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  const gy = dfxGY(P.x, P.z, P.y - 1); dfxGroundAdd(gr, P.x, gy + 0.055, P.z, T0 + 0.01, 0.5, 0.8, 3.4, 0.7, 0.98, 0.78, 0.65, 0.06, 0.45, 0, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Seekers: one floating green-white wisp creature (three are cast in the ult). move() steers it home.
function skxSeeker(x, y, z) { try {
  const G = ifxGeos(), root = new THREE.Group(); root.position.set(x, y, z);
  const coreM = dfxSolid(0xf4ffe8), glowM = dfxMeshMat(null, "add", 0x6cf58c, 0.95, false), petalM = dfxMeshMat(null, "add", 0x8dff9e, 0.85, false);
  ifxMesh(G.sph, coreM, 0.18, 0.2, 0.22, 0, 0, 0, root);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2, p = ifxMesh(G.cone, petalM, 0.11, 0.42, 0.05, Math.cos(a) * 0.2, 0.02, Math.sin(a) * 0.2, root); p.rotation.z = Math.cos(a) * 0.7; p.rotation.x = Math.sin(a) * 0.7; }
  const tail = ifxMesh(G.cone, glowM, 0.1, 0.5, 0.1, 0, -0.26, 0, root); tail.rotation.x = Math.PI;
  const glow = dfxSprite("magic5", 0x76ff98, 0.55, 1.2); root.add(glow);
  scene.add(root);
  const fx = dfxNew(1e9, x, y, z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "magic5", "add", "bill", 64, true), sp = dfxLayer(fx, "spark1", "add", "bill", 28, true), sm = dfxLayer(fx, "vapor3", "norm", "bill", 24, true), grd = dfxLayer(fx, "light1", "add", "ground", 8, true), garc = dfxLayer(fx, "arc2", "add", "ground", 8, true);
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { root.rotation.y += dt * 1.2; const p = root.position, s = dfxU.value;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.06; for (let k = 0; k < 2; k++) { const a = dfxRnd(age * 7 + k * 3.1) * 6.3, r = 0.08 + dfxRnd(age * 9 + k * 5) * 0.16;
      dfxCardEmit(tr, p.x + Math.cos(a) * r, p.y - 0.05 + (dfxRnd(age * 11 + k) - 0.5) * 0.2, p.z + Math.sin(a) * r, (dfxRnd(age * 13 + k) - 0.5) * 0.4, -0.35, (dfxRnd(age * 17 + k) - 0.5) * 0.4, s, 0.45, 0.3, 0.55, 0.48, 0.98, 0.58, 0.75, dfxRnd(age * 19 + k) * 6.3, 1.9, 0, 0.08, 0.45, 0.45, 1, 1.3);
      if (k === 1) dfxCardEmit(sp, p.x, p.y - 0.1, p.z, (dfxRnd(age * 21) - 0.5) * 0.6, -0.4, (dfxRnd(age * 23) - 0.5) * 0.6, s, 0.42, 0.16, 0.05, 0.65, 1.0, 0.66, 0.9, 0, 4.4, 1, 0.05, 0.45, 0.45, 1, 1.2); } }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.18; const gy = dfxGY(p.x, p.z, p.y - 1); dfxCardEmit(sm, p.x + (dfxRnd(age * 29) - 0.5) * 0.4, gy + 0.2, p.z + (dfxRnd(age * 31) - 0.5) * 0.4, 0, 0.3, 0, s, 0.65, 0.38, 0.7, 0.22, 0.72, 0.42, 0.3, dfxRnd(age * 37) * 6.3, 1.0, 0, 0.12, 0.55, 0.4, 1, 1); dfxCardEmit(grd, p.x, gy + 0.045, p.z, 0, 0, 0, s, 0.28, 0.6, 1.3, 0.28, 0.8, 0.45, 0.35, 0, 0, 0, 0.12, 0.4, 0, 1, 1); if (Math.sin(age * 1.1) > 0.6) dfxGroundAdd(garc, p.x, gy + 0.055, p.z, s, 0.75, 0.4, 1.8, 0.42, 1.0, 0.55, 0.6, 0.1, 0.55, 0, 0); } };
  const handle = dfxHandle(fx);
  handle.move = function (nx, ny, nz) { root.position.set(nx, ny, nz); fx.cx = nx; fx.cy = ny; fx.cz = nz; };
  return handle; } catch (e) { dfxErr(e); return null; } }

// Seekers contact burst: green-white flash, ring and sparks.
function skxSeekerBurst(p) { try {
  const P = dfxPP(p), gy = dfxGY(P.x, P.z, P.y), px = P.x, py = gy + 0.55, pz = P.z, T0 = dfxU.value, fx = dfxNew(0.75, px, py, pz);
  const st = dfxLayer(fx, "star3", "add", "bill", 10, false), fl = dfxLayer(fx, "flare1", "add", "bill", 6, false), mg = dfxLayer(fx, "magic5", "add", "bill", 18, false), sp = dfxLayer(fx, "spark1", "add", "bill", 22, false), sm = dfxLayer(fx, "vapor3", "norm", "bill", 18, false), gr = dfxLayer(fx, "light1", "add", "ground", 10, false), garc = dfxLayer(fx, "arc2", "add", "ground", 8, false);
  dfxCard(fl, px, py, pz, 0, 0, 0, T0, 0.4, 0.8, 2.8, 0.72, 1.0, 0.72, 0.95, 0, 1.4, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxCard(st, px, py, pz, 0, 0, 0, T0 + 0.01, 0.36, 0.8, 2.4, 0.85, 1.0, 0.78, 0.95, 0, 2.0, 0, 0.04, 0.35, 0.45, 1, 1);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + dfxRnd(i) * 0.3, r = 0.7 + dfxRnd(i + 2) * 0.8; dfxCard(mg, px + Math.cos(a) * 0.25, gy + 0.35 + dfxRnd(i + 3) * 0.5, pz + Math.sin(a) * 0.25, Math.cos(a) * r * 2.4, 0.6, Math.sin(a) * r * 2.4, T0 + 0.02 + i * 0.006, 0.45, 0.45, 1.0, 0.42, 1.0, 0.5, 0.65, a, 1.8, 0, 0.06, 0.45, 0.45, 1, 1.4); }
  for (let i = 0; i < 12; i++) { const a = dfxRnd(i * 3.1 + 3) * 6.3, e = (dfxRnd(i * 5.3) - 0.5) * 1.8, v = 4.0 + dfxRnd(i * 1.7) * 3.6, ce = Math.cos(e); dfxCard(sp, px, py, pz, Math.cos(a) * ce * v, Math.sin(e) * v + 1.0, Math.sin(a) * ce * v, T0 + 0.01, 0.42, 0.18, 0.05, 0.68, 1.0, 0.62, 0.92, a, 4.4, 7, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3, r = 0.25 + dfxRnd(i + 5) * 0.3; dfxCard(sm, px + Math.cos(a) * r, gy + 0.3, pz + Math.sin(a) * r, Math.cos(a) * 1.5, 0.6, Math.sin(a) * 1.5, T0 + 0.03, 0.55, 0.5, 0.36, 0.4, 0.9, 0.5, 0.4, dfxRnd(i * 5) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  dfxGroundAdd(gr, px, gy + 0.055, pz, T0 + 0.01, 0.55, 0.6, 3.2, 0.36, 0.9, 0.42, 0.62, 0.06, 0.45, 0, 0);
  dfxGroundAdd(garc, px, gy + 0.065, pz, T0 + 0.02, 0.5, 0.5, 2.8, 0.5, 1.0, 0.56, 0.7, 0.06, 0.45, 0, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// New skx handles carry .fx.__dfx: let old end() call sites clean them through dfx.
function skxEnd(h) { if (h && h.fx && h.fx.__dfx) return dfxEnd(h); if (h && h.fx && typeof h.fx.done === "function") { const fx = h.fx; try { fx.done(); } catch (e) {} } }
function skxReset() { try { if (typeof skxLive !== "undefined" && skxLive && skxLive.length) { while (skxLive.length) { const fx = skxLive[0]; try { if (fx && typeof fx.done === "function") fx.done(); } catch (e) {} skxLive.shift(); } } } catch (e) {} }

// ---------- KAY/O (shared dfx runtime) ----------
function b4Mesh(geo, mat, sx, sy, sz, x, y, z, parent, rx, ry, rz) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x || 0, y || 0, z || 0); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz; m.raycast = function () {}; (parent || scene).add(m); return m; }

// FLASH/drive grenade body: round grey-blue canister with a cyan blinking lens.
function kayxFlashNade(x, y, z) { try {
  const G = ifxGeos(), grp = new THREE.Group(); grp.position.set(x, y, z);
  const body = dfxMeshMat(null, "norm", 0x2c3b55, 0.95, false), band = dfxMeshMat(null, "add", 0x8fd8ff, 0.9, false), lensM = dfxMeshMat(null, "add", 0xcfefff, 1, false);
  b4Mesh(G.sph, body, 0.12, 0.15, 0.12, 0, 0, 0, grp);
  b4Mesh(G.cyl, band, 0.125, 0.035, 0.125, 0, 0.02, 0, grp);
  b4Mesh(G.sph, lensM, 0.05, 0.05, 0.05, 0, 0.14, 0, grp);
  const fx = dfxNew(1e9, x, y, z); scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  const gl = dfxLayer(fx, "magic5", "add", "bill", 28, true), sp = dfxLayer(fx, "spark4", "add", "bill", 24, false);
  fx._ne = 0; fx.tick = function (dt, age) { fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.05; const s = dfxU.value; dfxCardEmit(gl, x, y, z, 0, 0.08, 0, s, 0.3, 0.12, 0.42, 0.42, 0.75, 1.0, 0.45, 0, 1.6, 0, 0.1, 0.45, 0.5, 1, 1); } };
  const handle = dfxHandle(fx); handle.move = function (nx, ny, nz) { grp.position.set(nx, ny, nz); fx.cx = nx; fx.cy = ny; fx.cz = nz; };
  return handle;
} catch (e) { dfxErr(e); return null; } }
function kayxFlash(p, size) { return a18Flare(p, size || 8); }

// ZERO/point: thrown suppression blade sticks point-down and pulses a red suppression ring.
function kayxKnife(p, yaw, seconds) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), TTL = Math.max(2.5, seconds || 6), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z); grp.rotation.y = yaw || 0; grp.rotation.z = 0.08;
  const edge = dfxMeshMat(null, "add", 0x9fdcff, 0.95, false), hilt = dfxMeshMat(null, "norm", 0x111b2c, 0.95, false), red = dfxMeshMat(null, "add", 0xff3040, 1, false);
  b4Mesh(G.cone, edge, 0.075, 0.55, 0.026, 0, 0.46, 0, grp, Math.PI, 0, 0);
  b4Mesh(G.cyl, hilt, 0.026, 0.3, 0.026, 0, 0.88, 0, grp);
  b4Mesh(G.sph, red, 0.05, 0.05, 0.05, 0, 1.04, 0, grp);
  b4Mesh(G.cone, edge, 0.022, 0.18, 0.08, 0.07, 0.78, 0, grp, 0, 0, -0.55);
  b4Mesh(G.cone, edge, 0.022, 0.18, 0.08, -0.07, 0.78, 0, grp, 0, 0, 0.55);
  scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + 1.0, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const rl = dfxLayer(fx, "light1", "add", "ground", 36, false), ar = dfxLayer(fx, "arc2", "add", "ground", 30, false), sp = dfxLayer(fx, "spark4", "add", "bill", 48, false), gl = dfxLayer(fx, "magic5", "add", "bill", 24, false), st = dfxLayer(fx, "star3", "add", "bill", 16, false), em = dfxLayer(fx, "arc1", "add", "bill", 28, true), bm = dfxBeamLayer(fx, "trace1", "add", 10, false);
  const pulses = Math.max(2, Math.min(5, Math.floor((TTL - 0.5) / 1.0) + 1));
  dfxCard(gl, p.x, gy + 0.95, p.z, 0, 0, 0, T0, 0.55, 0.5, 1.5, 1.0, 0.2, 0.18, 0.7, 0, 1.5, 0, 0.08, 0.45, 0.45, 1, 1);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3; dfxBeamAdd(bm, p.x, gy + 0.1, p.z, p.x + Math.cos(a) * 7.2, gy + 0.1, p.z + Math.sin(a) * 7.2, T0 + 0.2, 0.8, 0.2, 0.8, 1.0, 0.24, 0.18, 1.4, 0.04, 24, 0.06, 0.5); }
  for (let k = 0; k < pulses; k++) {
    const b = T0 + 0.22 + k * 1.0, R = 6.8 + (k % 2) * 0.7;
    for (let r = 0; r < 3; r++) { const RR = R * (0.42 + r * 0.29);
      dfxGroundAdd(rl, p.x, gy + 0.05, p.z, b + r * 0.07, 0.9 - r * 0.12, 0.35, RR, 1.0, 0.20, 0.16, 0.9 - r * 0.18, 0.05, 0.55, 0, 0);
      if (r === 0) dfxGroundAdd(ar, p.x, gy + 0.062, p.z, b, 0.8, 0.3, RR * 1.04, 1.0, 0.38, 0.28, 0.8, 0.06, 0.5, 0, 0);
    }
    dfxCard(st, p.x, gy + 1.1, p.z, 0, 0, 0, b, 0.36, 0.4, 1.7, 1.0, 0.34, 0.28, 0.85, 0, 1.8, 0, 0.06, 0.4, 0.45, 1, 1);
    dfxCard(gl, p.x, gy + 0.8, p.z, 0, 0, 0, b, 0.5, 0.6, 1.8, 1.0, 0.16, 0.16, 0.55, 0, 1.2, 0, 0.08, 0.45, 0.45, 1, 1);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3 + k * 0.4, r0 = R * (0.55 + 0.4 * dfxRnd(i + k * 3)); dfxCard(sp, p.x + Math.cos(a) * 0.2, gy + 0.3, p.z + Math.sin(a) * 0.2, Math.cos(a) * r0 * 1.5, 0.5 + dfxRnd(i) * 0.7, Math.sin(a) * r0 * 1.5, b + 0.01, 0.55, 0.18, 0.05, 1.0, 0.45, 0.3, 0.9, a, 4.0, 4, 0.04, 0.4, 0.45, 1, 1); }
  }
  fx._ne = 0; fx.tick = function (dt, age) {
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.12; const s = dfxU.value; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 9 + i * 3) * 6.3, r = 0.2 + dfxRnd(age * 11 + i) * 0.5; dfxCardEmit(em, p.x + Math.cos(a) * r, gy + 0.7 + dfxRnd(age * 13 + i) * 0.6, p.z + Math.sin(a) * r, Math.cos(a) * 0.4, 0.3, Math.sin(a) * 0.4, s, 0.28, 0.25, 0.55, 1.0, 0.28, 0.24, 0.65, a, 2.4, 0, 0.1, 0.45, 0.45, 1, 1.3); } } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// FRAG/ment: canister sticks, pulses four orange-red bursts and scatters fragments.
function kayxFrag(p) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), TTL = 4.9, T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  const body = dfxMeshMat(null, "norm", 0x1b2638, 0.95, false), band = dfxMeshMat(null, "add", 0xff8a3a, 0.95, false), led = dfxMeshMat(null, "add", 0xffd0a0, 1, false);
  b4Mesh(G.sph, body, 0.14, 0.17, 0.14, 0, 0.16, 0, grp);
  b4Mesh(G.cyl, band, 0.145, 0.04, 0.145, 0, 0.16, 0, grp);
  b4Mesh(G.cone, body, 0.06, 0.16, 0.06, 0.11, 0.22, 0, grp, 0, 0, -0.9);
  b4Mesh(G.cone, body, 0.06, 0.16, 0.06, -0.11, 0.22, 0, grp, 0, 0, 0.9);
  const ledM = b4Mesh(G.sph, led, 0.055, 0.055, 0.055, 0, 0.36, 0, grp);
  const burstM = dfxMeshMat(null, "add", 0xd85818, 0.34, false), bursts = [];
  for (let i = 0; i < 4; i++) { const bm = b4Mesh(G.sph, burstM, 0.01, 0.01, 0.01, 0, 0.3, 0, grp); bursts.push(bm); }
  scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + 0.7, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const rl = dfxLayer(fx, "light1", "add", "ground", 48, false), garc = dfxLayer(fx, "arc2", "add", "ground", 30, false), st = dfxLayer(fx, "star3", "add", "bill", 24, false), fl = dfxLayer(fx, "flare1", "add", "bill", 16, false), sp = dfxLayer(fx, "spark1", "add", "bill", 48, false), sp4 = dfxLayer(fx, "spark4", "add", "bill", 40, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 40, false), mg = dfxLayer(fx, "magic5", "add", "bill", 36, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 8, false), shard = dfxLayer(fx, "star3", "add", "bill", 24, false), boom = dfxLayer(fx, "boom", "add", "bill", 8, false);
  dfxGroundAdd(sc, p.x, gy + 0.04, p.z, T0 + 0.05, 4.5, 1.2, 3.2, 0.03, 0.03, 0.03, 0.7, 0.05, 0.45, 0, 0);
  for (let k = 0; k < 4; k++) {
    const b = T0 + 0.5 + k * 1.0;
    dfxGroundAdd(rl, p.x, gy + 0.055, p.z, b, 0.65, 0.5, 4.5, 1.0, 0.46, 0.14, 0.8, 0.06, 0.45, 0, 0);
    dfxGroundAdd(garc, p.x, gy + 0.066, p.z, b, 0.55, 0.4, 4.1, 1.0, 0.66, 0.3, 0.85, 0.06, 0.45, 0, 0);
    dfxCard(fl, p.x, gy + 0.55, p.z, 0, 0, 0, b, 0.32, 0.7, 3.1, 1.0, 0.78, 0.4, 0.95, 0, 1.3, 0, 0.04, 0.35, 0.45, 1, 1);
    dfxCard(boom, p.x, gy + 0.55, p.z, 0, 0.15, 0, b, 0.46, 1.0, 3.4, 1.0, 0.62, 0.22, 0.95, 0, 1.2, 0, 0.04, 0.35, 0.45, 1, 1, 1, 0);
    dfxCard(st, p.x, gy + 0.55, p.z, 0, 0, 0, b + 0.01, 0.3, 0.8, 3.3, 1.0, 0.9, 0.62, 0.95, 0, 2.0, 0, 0.04, 0.3, 0.45, 1, 1);
    dfxCard(mg, p.x, gy + 0.65, p.z, 0, 0.2, 0, b + 0.02, 0.45, 0.9, 2.6, 1.0, 0.55, 0.2, 0.65, 0, 1.4, 0, 0.08, 0.45, 0.45, 1, 1);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.3 + k * 0.7, r = 1.3 + dfxRnd(i + k * 5) * 2.3, e = 0.4 + dfxRnd(i + k * 3) * 0.9;
      dfxCard(sp, p.x + Math.cos(a) * 0.25, gy + 0.35, p.z + Math.sin(a) * 0.25, Math.cos(a) * r * 2.6, 2.2 + e * 3.0, Math.sin(a) * r * 2.6, b + i * 0.006, 0.55 + dfxRnd(i) * 0.2, 0.24, 0.05, 1.0, 0.62, 0.26, 0.95, a, 5.2, 7, 0.04, 0.4, 0.45, 1, 1);
      if (i % 3 === 0) dfxCard(shard, p.x + Math.cos(a) * 0.3, gy + 0.8, p.z + Math.sin(a) * 0.3, Math.cos(a) * 4.2, 3.2 + dfxRnd(i) * 2.0, Math.sin(a) * 4.2, b + 0.02, 0.5, 0.32, 0.14, 1.0, 0.72, 0.34, 0.9, a, 8.0, 10, 0.05, 0.4, 0.45, 1, 0.7, 1, 2.6);
      dfxCard(sp4, p.x + Math.cos(a) * 0.2, gy + 0.3, p.z + Math.sin(a) * 0.2, Math.cos(a) * r * 1.6, 1.8 + e * 1.6, Math.sin(a) * r * 1.6, b + 0.01, 0.45, 0.15, 0.04, 1.0, 0.72, 0.35, 0.9, a, 3.4, 8, 0.04, 0.4, 0.45, 1, 1);
    }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.3 + 0.3, rr = 0.4 + dfxRnd(i + 7) * 0.6; dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.35 + dfxRnd(i + 2) * 0.4, p.z + Math.sin(a) * rr, Math.cos(a) * 1.5, 0.8 + dfxRnd(i) * 0.6, Math.sin(a) * 1.5, b + 0.02 + i * 0.008, 0.85, 0.45, 1.55, 0.95, 0.62, 0.4, 0.42, dfxRnd(i * 5) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  }
  fx.tick = function (dt, age) { const b = 0.85 + 0.25 * Math.sin(age * 18); ledM.scale.setScalar(0.05 * b + 0.02); for (let i = 0; i < bursts.length; i++) { const k = age - (0.5 + i * 1.0); const s = k > 0 && k < 0.36 ? (0.12 + 0.88 * Math.sin(Math.min(1, k / 0.36) * Math.PI)) * 0.48 : 0.01; bursts[i].scale.setScalar(s); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// NULL/cmd: large red suppression pulses out from KAY/O's body with radial red lightning.
function kayxNullPulse(p, opts) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), O = opts || {}, R = Math.max(5, O.radius || 10.5), TTL = Math.max(1.5, O.ttl || 4.6), T0 = dfxU.value;
  const fx = dfxNew(TTL, p.x, gy + 1.3, p.z);
  const rl = dfxLayer(fx, "light1", "add", "ground", 90, false), garc = dfxLayer(fx, "arc2", "add", "ground", 48, false), ar1 = dfxLayer(fx, "arc1", "add", "bill", 64, false), ar2 = dfxLayer(fx, "arc2", "add", "bill", 40, false), ar3 = dfxLayer(fx, "arc3", "add", "bill", 36, false), sp = dfxLayer(fx, "spark1", "add", "bill", 64, false), sp4 = dfxLayer(fx, "spark4", "add", "bill", 48, false), mg = dfxLayer(fx, "magic5", "add", "bill", 80, false), st = dfxLayer(fx, "star3", "add", "bill", 30, false), fl = dfxLayer(fx, "flare1", "add", "bill", 18, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 48, false), bm = dfxBeamLayer(fx, "trace1", "add", 28, false);
  const cx = p.x, cy = gy + 1.15, cz = p.z;
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.3; dfxBeamAdd(bm, cx, gy + 0.1, cz, cx + Math.cos(a) * 9.5, gy + 0.1, cz + Math.sin(a) * 9.5, T0 + 0.18, 0.9, 0.22, 0.85, 1.0, 0.22, 0.16, 1.4, 0.05, 24, 0.06, 0.5); }
  for (let k = 0; k < 3; k++) {
    const b = T0 + 0.18 + k * 1.1, RK = R * (0.72 + k * 0.14);
    for (let r = 0; r < 3; r++) { const RR = RK * (0.45 + r * 0.28);
      dfxGroundAdd(rl, cx, gy + 0.05, cz, b + r * 0.06, 1.0 - r * 0.1, 0.6, RR, 1.0, 0.15, 0.13, 0.85 - r * 0.16, 0.05, 0.55, 0, 0);
      dfxGroundAdd(garc, cx, gy + 0.063, cz, b + r * 0.03, 0.85, 0.5, RR * 1.04, 1.0, 0.34, 0.24, 0.8, 0.06, 0.5, 0, 0);
    }
    dfxCard(fl, cx, cy, cz, 0, 0, 0, b, 0.45, 1.2, 5.6, 1.0, 0.36, 0.26, 0.95, 0, 1.4, 0, 0.04, 0.35, 0.45, 1, 1);
    dfxCard(st, cx, cy, cz, 0, 0, 0, b + 0.01, 0.38, 1.0, 4.8, 1.0, 0.78, 0.5, 0.9, 0, 2.2, 0, 0.04, 0.3, 0.45, 1, 1);
    dfxCard(mg, cx, cy, cz, 0, 0.2, 0, b + 0.02, 0.55, 1.2, 4.6, 1.0, 0.2, 0.16, 0.6, 0, 1.6, 0, 0.08, 0.45, 0.45, 1, 1);
    dfxBeamAdd(bm, cx, gy + 0.08, cz, cx, gy + 8.5, cz, b, 0.55, 1.5, 0.55, 1.0, 0.3, 0.24, 2.2, 0.08, 22, 0.05, 0.55);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.3 + k * 0.5, rr = RK * (0.35 + dfxRnd(i + k * 3) * 0.55);
      dfxBeamAdd(bm, cx, gy + 0.09, cz, cx + Math.cos(a) * rr, gy + 0.09, cz + Math.sin(a) * rr, b + 0.02 + i * 0.004, 0.45, 0.16, 0.85, 1.0, 0.34, 0.22, 1.6, 0.18, 20, 0.05, 0.5);
      dfxCard(i % 2 ? ar1 : ar3, cx + Math.cos(a) * 0.5, cy + (dfxRnd(i) - 0.5) * 1.7, cz + Math.sin(a) * 0.5, Math.cos(a) * 3.2, 0.9 + dfxRnd(i + 2) * 1.8, Math.sin(a) * 3.2, b + 0.01 + i * 0.006, 0.48, 0.5, 1.15, 1.0, 0.42, 0.28, 0.85, a, 3.0, 0, 0.05, 0.4, 0.45, 1, 1.5);
      if (i % 2 === 0) dfxCard(sp, cx + Math.cos(a) * 0.3, gy + 0.4, cz + Math.sin(a) * 0.3, Math.cos(a) * 5.5, 2.2 + dfxRnd(i) * 3.5, Math.sin(a) * 5.5, b + i * 0.005, 0.6, 0.22, 0.05, 1.0, 0.48, 0.25, 0.95, a, 5.0, 7, 0.04, 0.4, 0.45, 1, 1);
      if (i % 3 === 0) dfxCard(sp4, cx + Math.cos(a) * 0.25, gy + 0.4 + dfxRnd(i) * 0.9, cz + Math.sin(a) * 0.25, Math.cos(a) * 2.6, 1.0, Math.sin(a) * 2.6, b + i * 0.006, 0.5, 0.18, 0.05, 1.0, 0.5, 0.26, 0.9, a, 4.2, 5, 0.04, 0.4, 0.45, 1, 1);
    }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.3, rr = 0.5 + dfxRnd(i + 9) * 1.2; dfxCard(sm, cx + Math.cos(a) * rr, gy + 0.4 + dfxRnd(i + 3) * 0.7, cz + Math.sin(a) * rr, Math.cos(a) * 1.5, 0.8 + dfxRnd(i) * 0.7, Math.sin(a) * 1.5, b + 0.03 + i * 0.01, 0.95, 0.6, 2.0, 0.5, 0.22, 0.2, 0.4, dfxRnd(i * 5) * 6.3, 1.1, 0, 0.1, 0.55, 0.4, 1, 1); }
  }
  fx._ne = 0; fx.tick = function (dt, age) {
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045; const s = dfxU.value; for (let i = 0; i < 3; i++) { const a = dfxRnd(age * 11 + i * 3.1) * 6.3, r = 0.25 + dfxRnd(age * 13 + i) * 1.3; dfxCardEmit(mg, cx + Math.cos(a) * r, gy + 0.2 + dfxRnd(age * 17 + i) * 1.9, cz + Math.sin(a) * r, Math.cos(a) * 0.5, 0.9, Math.sin(a) * 0.5, s, 0.5, 0.28, 0.7, 1.0, 0.24, 0.18, 0.65, a, 2.2, 0, 0.1, 0.45, 0.45, 1, 1.2); if (i === 0) dfxCardEmit(sp4, cx + (dfxRnd(age * 19) - 0.5) * 0.8, gy + 0.3 + dfxRnd(age * 23) * 1.4, cz + (dfxRnd(age * 29) - 0.5) * 0.8, (dfxRnd(age * 31) - 0.5) * 1.5, 1.8, (dfxRnd(age * 37) - 0.5) * 1.5, s, 0.55, 0.15, 0.04, 1.0, 0.42, 0.24, 0.9, 0, 3.8, 3, 0.05, 0.45, 0.45, 1, 1); } } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }
function kayxNullCmd(p, opts) { return kayxNullPulse(p, opts); }

// NULL/cmd downed override: broken armoured husk on the ground with a glowing red core.
function kayxHusk(p, opts) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), O = opts || {}, TTL = Math.max(3, O.ttl || 15), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z); grp.rotation.y = O.yaw || 0;
  const shell = dfxMeshMat(null, "norm", 0x161a22, 0.96, false), shell2 = dfxMeshMat(null, "norm", 0x232a36, 0.95, false), hot = dfxMeshMat(null, "add", 0xff3a2a, 0.95, false), hot2 = dfxMeshMat(null, "add", 0xff9a5a, 0.95, false), wire = dfxMeshMat(null, "norm", 0x090b10, 0.95, false);
  b4Mesh(G.sph, shell, 0.56, 0.24, 0.8, 0, 0.25, 0, grp, 0.08, 0, 0.05);
  b4Mesh(G.sph, shell2, 0.34, 0.2, 0.34, 0.05, 0.38, -0.62, grp, 0.15, 0.4, 0.1);
  b4Mesh(G.sph, shell, 0.26, 0.2, 0.32, 0.08, 0.34, 0.86, grp, -0.15, 0, 0.2);
  b4Mesh(G.sph, hot, 0.25, 0.16, 0.28, 0, 0.42, 0.08, grp);
  b4Mesh(G.cyl, hot2, 0.07, 0.42, 0.07, 0.18, 0.42, -0.2, grp, 0.4, 0, 1.0);
  b4Mesh(G.cyl, wire, 0.03, 0.55, 0.03, -0.25, 0.22, 0.28, grp, 0.2, 0, 1.2);
  b4Mesh(G.cyl, wire, 0.03, 0.45, 0.03, 0.3, 0.2, 0.46, grp, -0.1, 0, -1.1);
  b4Mesh(G.sph, shell2, 0.3, 0.16, 0.46, -0.66, 0.14, -0.16, grp, 0.3, 0.5, 0.4);
  b4Mesh(G.cone, shell2, 0.18, 0.5, 0.2, 0.52, 0.16, 0.3, grp, 1.3, 0.4, 0.4);
  b4Mesh(G.cone, hot, 0.08, 0.36, 0.08, -0.32, 0.5, -0.36, grp, 0.4, 0, 0.9);
  b4Mesh(G.sph, hot2, 0.12, 0.09, 0.12, 0.02, 0.5, 0.08, grp);
  scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + 0.45, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const gl = dfxLayer(fx, "magic5", "add", "bill", 56, false), rl = dfxLayer(fx, "light1", "add", "ground", 40, false), garc = dfxLayer(fx, "arc2", "add", "ground", 24, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 40, false), em = dfxLayer(fx, "spark4", "add", "bill", 60, true), spark = dfxLayer(fx, "arc1", "add", "bill", 24, true);
  for (let k = 0; k < 4; k++) {
    const b = T0 + 0.1 + k * 0.95;
    dfxCard(gl, p.x, gy + 0.5, p.z, 0, 0.15, 0, b, 0.7, 0.9, 2.4, 1.0, 0.25, 0.18, 0.55, 0, 1.2, 0, 0.08, 0.45, 0.45, 1, 1);
    dfxGroundAdd(rl, p.x, gy + 0.05, p.z, b, 0.8, 0.4, 2.8, 1.0, 0.18, 0.12, 0.5, 0.06, 0.55, 0, 0);
    dfxGroundAdd(garc, p.x, gy + 0.062, p.z, b, 0.65, 0.35, 2.5, 1.0, 0.32, 0.2, 0.7, 0.06, 0.5, 0, 0);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.3 + k * 0.7, rr = 0.2 + dfxRnd(i + k * 3) * 0.35; dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.35 + dfxRnd(i + k) * 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.4, 0.55 + dfxRnd(i) * 0.4, Math.sin(a) * 0.4, b + 0.04 + i * 0.01, 1.0, 0.35, 1.25, 0.38, 0.3, 0.32, 0.34, dfxRnd(i * 5) * 6.3, 0.9, 0, 0.12, 0.55, 0.4, 1, 1); }
  }
  fx._ne = 0; fx._na = 0; fx.tick = function (dt, age) { const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.06; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 7 + i * 3.1) * 6.3, rr = 0.15 + dfxRnd(age * 9 + i * 5) * 0.45; dfxCardEmit(em, p.x + Math.cos(a) * rr, gy + 0.25 + dfxRnd(age * 11 + i) * 0.5, p.z + Math.sin(a) * rr, Math.cos(a) * 0.3, 0.8, Math.sin(a) * 0.3, s, 0.7, 0.16, 0.04, 1.0, 0.42, 0.24, 0.9, 0, 3.8, 3, 0.05, 0.45, 0.45, 1, 1); } }
    fx._na -= dt; if (fx._na <= 0) { fx._na = 0.42; const a = dfxRnd(age * 13) * 6.3; dfxCardEmit(spark, p.x + Math.cos(a) * 0.2, gy + 0.5, p.z + Math.sin(a) * 0.2, Math.cos(a) * 0.5, 0.6, Math.sin(a) * 0.5, s, 0.3, 0.3, 0.5, 1.0, 0.42, 0.24, 0.75, a, 2.8, 0, 0.08, 0.45, 0.45, 1, 1.3); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// ---------- FADE (shared dfx runtime) ----------
// Prowler: low dark ink creature with glowing violet eyes and a black trail; move() steers.
function fdxProwler(x, y, z, yaw) { try {
  const G = ifxGeos(), gy = dfxGY(x, z, y), root = new THREE.Group(); root.position.set(x, gy, z); root.rotation.y = yaw || 0;
  const ink = dfxMeshMat(null, "norm", 0x0d0a18, 0.96, false), ink2 = dfxMeshMat(null, "norm", 0x1a1430, 0.95, false), eye = dfxMeshMat(null, "add", 0xc86bff, 1, false), fringe = dfxMeshMat(null, "add", 0x6a2ad0, 0.55, false);
  b4Mesh(G.sph, ink, 0.32, 0.26, 0.78, 0, 0.38, 0.1, root);
  b4Mesh(G.sph, ink2, 0.27, 0.22, 0.34, 0, 0.42, 0.72, root);
  b4Mesh(G.sph, ink, 0.25, 0.22, 0.32, 0, 0.44, -0.58, root);
  b4Mesh(G.cone, ink, 0.12, 0.36, 0.12, 0, 0.38, -0.9, root, -Math.PI / 2, 0, 0);
  b4Mesh(G.sph, eye, 0.1, 0.085, 0.06, 0.12, 0.5, -0.79, root);
  b4Mesh(G.sph, eye, 0.1, 0.085, 0.06, -0.12, 0.5, -0.79, root);
  b4Mesh(G.sph, dfxMeshMat(null, "add", 0x7a2ad0, 0.18, false), 0.42, 0.34, 0.92, 0, 0.38, 0.1, root);
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; b4Mesh(G.cone, fringe, 0.09, 0.55, 0.05, s * 0.16, 0.72, -0.34 + i * 0.17, root, -0.5, 0, s * 0.35); }
  const legs = [];
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, zz = i < 2 ? -0.42 : 0.42, g = new THREE.Group(); g.position.set(s * 0.27, 0.34, zz);
    b4Mesh(G.cyl, ink, 0.075, 0.36, 0.075, 0, -0.16, 0, g); b4Mesh(G.sph, ink2, 0.1, 0.06, 0.15, 0, -0.34, -0.04, g); root.add(g); legs.push(g); }
  const tail = new THREE.Group(); tail.position.set(0, 0.42, 0.86); b4Mesh(G.cone, ink, 0.14, 0.75, 0.1, 0, 0.12, 0.28, tail, 1.9, 0, 0); b4Mesh(G.sph, fringe, 0.1, 0.07, 0.22, 0, 0.28, 0.62, tail); root.add(tail);
  const glow = dfxSprite("magic5", 0xb35cff, 0.34, 1.35); glow.position.set(0, 0.45, -0.1); root.add(glow);
  root.scale.setScalar(1.45); scene.add(root);
  const fx = dfxNew(1e9, x, gy + 0.5, z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 70, true), tw = dfxLayer(fx, "magic5", "add", "bill", 52, true), sp = dfxLayer(fx, "spark4", "add", "bill", 32, true), grd = dfxLayer(fx, "light1", "add", "ground", 8, true);
  let lx = x, lz = z, stride = 0; fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { const pos = root.position, dx = pos.x - lx, dz = pos.z - lz, mv = Math.hypot(dx, dz) / Math.max(1e-4, dt), run = Math.min(1, mv / 3.2); lx = pos.x; lz = pos.z; stride += mv * dt * 11;
    for (let i = 0; i < 4; i++) legs[i].rotation.x = Math.sin(stride + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.8 : 0)) * 0.75 * Math.max(0.25, run);
    tail.rotation.y = Math.sin(age * 7.5) * 0.45; root.position.y = dfxGY(pos.x, pos.z, gy) + Math.abs(Math.sin(age * 11)) * 0.035 * Math.max(0.3, run);
    const s = dfxU.value, sy = Math.sin(root.rotation.y), cy = Math.cos(root.rotation.y);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035; for (let k = 0; k < 2; k++) { const bx = pos.x - sy * (0.35 + dfxRnd(age * 7 + k * 3) * 0.5) + (dfxRnd(age * 9 + k * 5) - 0.5) * 0.55, bz = pos.z - cy * (0.35 + dfxRnd(age * 11 + k * 3) * 0.5) + (dfxRnd(age * 13 + k) - 0.5) * 0.55;
        dfxCardEmit(tr, bx, pos.y + 0.16 + dfxRnd(age * 17 + k) * 0.35, bz, -sy * 0.5 + (dfxRnd(age * 19 + k * 3) - 0.5) * 0.7, 0.25, -cy * 0.5 + (dfxRnd(age * 23 + k * 3) - 0.5) * 0.7, s, 0.7, 0.6, 1.35, 0.04, 0.03, 0.1, 0.78 * Math.max(0.35, run), dfxRnd(age * 29 + k) * 6.3, 1.5, 0, 0.1, 0.5, 0.4, 1, 1);
        if (k === 1) dfxCardEmit(tw, bx, pos.y + 0.3, bz, (dfxRnd(age * 31) - 0.5) * 0.5, 0.3, (dfxRnd(age * 37) - 0.5) * 0.5, s, 0.5, 0.45, 0.9, 0.55, 0.2, 0.95, 0.5 * Math.max(0.3, run), dfxRnd(age * 41) * 6.3, 1.8, 0, 0.08, 0.45, 0.45, 1, 1.3); }
      if (Math.sin(age * 2.1) > 0.72) dfxCardEmit(sp, pos.x, pos.y + 0.42, pos.z, (dfxRnd(age * 43) - 0.5) * 0.8, 0.5, (dfxRnd(age * 47) - 0.5) * 0.8, s, 0.35, 0.14, 0.04, 0.75, 0.36, 1.0, 0.85, 0, 3.6, 1, 0.05, 0.45, 0.45, 1, 1); }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.16; dfxCardEmit(grd, pos.x, dfxGY(pos.x, pos.z, gy) + 0.045, pos.z, 0, 0, 0, s, 0.3, 1.2, 2.4, 0.36, 0.14, 0.62, 0.4, 0, 0, 0, 0.12, 0.4, 0, 1, 1); } };
  const handle = dfxHandle(fx); handle.move = function (nx, ny, nz, yw) { root.position.set(nx, Number.isFinite(ny) ? ny : dfxGY(nx, nz, gy), nz); if (yw !== undefined) root.rotation.y = yw; fx.cx = nx; fx.cz = nz; };
  return handle;
} catch (e) { dfxErr(e); return null; } }

function fdxProwlerBurst(p) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(0.7, p.x, gy + 0.5, p.z);
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 28, false), tw = dfxLayer(fx, "magic5", "add", "bill", 24, false), sp = dfxLayer(fx, "spark1", "add", "bill", 28, false), ar = dfxLayer(fx, "arc1", "add", "bill", 16, false), rl = dfxLayer(fx, "light1", "add", "ground", 10, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false);
  dfxCard(st, p.x, gy + 0.55, p.z, 0, 0, 0, T0, 0.35, 0.6, 2.2, 0.78, 0.34, 1.0, 0.9, 0, 1.6, 0, 0.05, 0.35, 0.45, 1, 1);
  dfxCard(tw, p.x, gy + 0.5, p.z, 0, 0.2, 0, T0 + 0.02, 0.5, 0.8, 2.4, 0.45, 0.18, 0.85, 0.55, 0, 1.2, 0, 0.08, 0.45, 0.45, 1, 1);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + dfxRnd(i) * 0.4, r = 0.5 + dfxRnd(i + 2) * 1.1;
    dfxCard(sm, p.x + Math.cos(a) * 0.2, gy + 0.3 + dfxRnd(i + 4) * 0.4, p.z + Math.sin(a) * 0.2, Math.cos(a) * r * 1.6, 0.4 + dfxRnd(i) * 0.5, Math.sin(a) * r * 1.6, T0 + i * 0.008, 0.6, 0.4, 1.1, 0.06, 0.04, 0.12, 0.8, dfxRnd(i * 3) * 6.3, 1.3, 0, 0.1, 0.55, 0.4, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.3, r = 0.7 + dfxRnd(i + 5) * 1.1; dfxCard(sp, p.x + Math.cos(a) * 0.15, gy + 0.45, p.z + Math.sin(a) * 0.15, Math.cos(a) * r * 2.4, 0.8 + dfxRnd(i) * 0.8, Math.sin(a) * r * 2.4, T0 + 0.01, 0.42, 0.18, 0.05, 0.85, 0.42, 1.0, 0.9, a, 4.4, 5, 0.04, 0.4, 0.45, 1, 1);
    if (i % 2 === 0) dfxCard(ar, p.x + Math.cos(a) * 0.2, gy + 0.5, p.z + Math.sin(a) * 0.2, Math.cos(a) * 1.6, 0.7, Math.sin(a) * 1.6, T0 + i * 0.01, 0.34, 0.32, 0.62, 0.72, 0.36, 1.0, 0.8, a, 2.8, 0, 0.05, 0.4, 0.45, 1, 1.4); }
  dfxGroundAdd(rl, p.x, gy + 0.055, p.z, T0 + 0.01, 0.5, 0.5, 3.0, 0.48, 0.18, 0.72, 0.55, 0.06, 0.45, 0, 0);
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Seize orb: black-purple ink knot with red vein pulses; move() follows the arc.
function fdxSeizeOrb(x, y, z) { try {
  const G = ifxGeos(), grp = new THREE.Group(); grp.position.set(x, y, z);
  const ink = dfxMeshMat(null, "norm", 0x120b20, 0.95, false), ink2 = dfxMeshMat(null, "norm", 0x24123c, 0.92, false), vein = dfxMeshMat(null, "add", 0xff3a5a, 0.95, false), eyeM = dfxMeshMat(null, "add", 0xffd0c8, 1, false);
  b4Mesh(G.sph, ink, 0.3, 0.34, 0.3, 0, 0, 0, grp);
  for (let i = 0; i < 5; i++) { const a = i * 1.256, s = b4Mesh(G.cone, ink2, 0.12, 0.34, 0.1, Math.cos(a) * 0.22, Math.sin(i * 2.3) * 0.14, Math.sin(a) * 0.22, grp, Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); }
  b4Mesh(G.sph, eyeM, 0.11, 0.13, 0.08, 0, 0.02, -0.3, grp);
  b4Mesh(G.sph, vein, 0.055, 0.065, 0.04, 0, 0.02, -0.36, grp);
  const glow = dfxSprite("magic5", 0xa03aff, 0.5, 1.25); grp.add(glow);
  scene.add(grp);
  const fx = dfxNew(1e9, x, y, z); fx.objs.push(grp); fx.centerObj = grp;
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 44, true), tw = dfxLayer(fx, "magic5", "add", "bill", 36, true), sp = dfxLayer(fx, "spark4", "add", "bill", 20, true);
  fx._ne = 0; fx.tick = function (dt, age) { grp.rotation.y += dt * 2.2; const p = grp.position, s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.04; for (let k = 0; k < 2; k++) { dfxCardEmit(tr, p.x + (dfxRnd(age * 7 + k * 3) - 0.5) * 0.25, p.y + (dfxRnd(age * 9 + k) - 0.5) * 0.25, p.z + (dfxRnd(age * 11 + k * 5) - 0.5) * 0.25, (dfxRnd(age * 13 + k) - 0.5) * 0.4, -0.1, (dfxRnd(age * 17 + k) - 0.5) * 0.4, s, 0.45, 0.28, 0.62, 0.05, 0.03, 0.11, 0.6, dfxRnd(age * 19 + k) * 6.3, 1.5, 0, 0.1, 0.5, 0.4, 1, 1);
    if (k === 1) dfxCardEmit(tw, p.x, p.y, p.z, (dfxRnd(age * 21) - 0.5) * 0.4, 0.1, (dfxRnd(age * 23) - 0.5) * 0.4, s, 0.34, 0.24, 0.5, 0.58, 0.18, 0.95, 0.45, 0, 1.8, 0, 0.08, 0.45, 0.45, 1, 1.2); }
      if (Math.sin(age * 3.1) > 0.78) dfxCardEmit(sp, p.x, p.y, p.z, (dfxRnd(age * 29) - 0.5) * 0.7, 0.3, (dfxRnd(age * 31) - 0.5) * 0.7, s, 0.3, 0.14, 0.04, 1.0, 0.36, 0.38, 0.9, 0, 3.4, 1, 0.05, 0.45, 0.45, 1, 1); } };
  const handle = dfxHandle(fx); handle.move = function (nx, ny, nz) { grp.position.set(nx, ny, nz); fx.cx = nx; fx.cy = ny; fx.cz = nz; };
  return handle;
} catch (e) { dfxErr(e); return null; } }

// Seize pool: dark pool holding a blob of black tendrils with violet-red glow.
function fdxSeizePool(p, r, seconds) { try {
  p = dfxPP(p); const R = r || 3.5, TTL = Math.max(1, seconds || 4.5), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  const ink = dfxMeshMat(null, "norm", 0x0c0816, 0.92, false), ink2 = dfxMeshMat(null, "norm", 0x1c1030, 0.92, false), rimM = dfxMeshMat(null, "add", 0xff3a6a, 0.8, false), coreM = dfxMeshMat(null, "add", 0xb04aff, 0.75, false);
  const blob = b4Mesh(G.sph, ink, R * 0.34, 0.48, R * 0.34, 0, 0.45, 0, grp);
  const core = b4Mesh(G.sph, coreM, R * 0.17, 0.3, R * 0.17, 0, 0.52, 0, grp);
  const teth = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3, rr = R * (0.22 + 0.5 * (i % 3) / 2), g = new THREE.Group(); g.position.set(Math.cos(a) * rr, 0.1, Math.sin(a) * rr); g.rotation.y = -a;
    b4Mesh(G.cyl, i % 3 === 0 ? ink2 : ink, 0.11 + (i % 2) * 0.04, 1.8 + (i % 3) * 0.5, 0.11, 0, 0.85 + (i % 3) * 0.2, 0, g, 0.35 + (i % 2) * 0.3, 0, 0.1);
    b4Mesh(G.cone, i % 4 === 0 ? rimM : ink2, 0.14, 0.5, 0.1, 0, 1.85 + (i % 3) * 0.25, 0.3, g, -0.7, 0, 0); grp.add(g); teth.push(g); }
  grp.scale.setScalar(1.25); scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + 0.6, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 44, false), gl = dfxLayer(fx, "magic5", "add", "ground", 30, false), rl = dfxLayer(fx, "arc2", "add", "ground", 24, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 40, true), tw = dfxLayer(fx, "magic5", "add", "bill", 40, true), sp = dfxLayer(fx, "spark4", "add", "bill", 26, true), st = dfxLayer(fx, "star3", "add", "bill", 12, false);
  dfxGroundAdd(gd, p.x, gy + 0.05, p.z, T0, TTL, R * 0.5, R * 1.02, 0.05, 0.03, 0.10, 0.86, 0.15, 0.25, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.058, p.z, T0, TTL, R * 0.35, R * 0.86, 0.52, 0.12, 0.75, 0.32, 0.15, 0.3, 0, 0);
  dfxGroundAdd(rl, p.x, gy + 0.066, p.z, T0 + 0.02, 0.62, R * 0.25, R * 1.06, 1.0, 0.26, 0.34, 0.85, 0.08, 0.45, 0, 0);
  dfxCard(st, p.x, gy + 0.5, p.z, 0, 0, 0, T0 + 0.02, 0.45, 0.7, 2.3, 0.9, 0.36, 0.65, 0.85, 0, 1.6, 0, 0.05, 0.35, 0.45, 1, 1);
  fx._ne = 0; fx._ng = 0; fx.tick = function (dt, age) { const t = age; for (let i = 0; i < teth.length; i++) { teth[i].rotation.z = Math.sin(t * 2.0 + i * 1.3) * 0.14; teth[i].rotation.x = 0.1 + Math.sin(t * 1.6 + i) * 0.12; teth[i].scale.y = 1 + 0.08 * Math.sin(t * 3.2 + i * 1.7); }
    blob.scale.y = 0.48 + 0.04 * Math.sin(t * 3.0); core.scale.setScalar(1 + 0.08 * Math.sin(t * 4.2));
    const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.07; for (let k = 0; k < 2; k++) { const a = dfxRnd(age * 7 + k * 3.1) * 6.3, rr = R * (0.18 + dfxRnd(age * 9 + k * 5) * 0.6);
        dfxCardEmit(sm, p.x + Math.cos(a) * rr, gy + 0.2 + dfxRnd(age * 11 + k) * 0.3, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 0.35, Math.sin(a) * 0.2, s, 0.8, 0.36, 0.85, 0.05, 0.03, 0.1, 0.55, dfxRnd(age * 13 + k) * 6.3, 1.2, 0, 0.12, 0.55, 0.4, 1, 1);
        if (k === 1) dfxCardEmit(tw, p.x + (dfxRnd(age * 17) - 0.5) * R * 0.4, gy + 0.3 + dfxRnd(age * 19) * 0.5, p.z + (dfxRnd(age * 23) - 0.5) * R * 0.4, (dfxRnd(age * 29) - 0.5) * 0.35, 0.5, (dfxRnd(age * 31) - 0.5) * 0.35, s, 0.55, 0.28, 0.62, 0.56, 0.18, 0.95, 0.4, 0, 1.6, 0, 0.1, 0.45, 0.45, 1, 1.3); } }
      fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.2; const a = dfxRnd(age * 37) * 6.3, rr = R * (0.15 + dfxRnd(age * 41) * 0.65); dfxCardEmit(sp, p.x + Math.cos(a) * rr, gy + 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5, s, 0.42, 0.14, 0.04, 1.0, 0.34, 0.45, 0.9, 0, 3.6, 1, 0.05, 0.45, 0.45, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Haunt orb: floating black eye with red glow; move() follows the arc.
function fdxHauntOrb(x, y, z) { try {
  const G = ifxGeos(), grp = new THREE.Group(); grp.position.set(x, y, z);
  const ink = dfxMeshMat(null, "norm", 0x0d0918, 0.96, false), redM = dfxMeshMat(null, "add", 0xff2a3a, 0.95, false), cream = dfxMeshMat(null, "add", 0xffd8cc, 0.95, false), dark = dfxMeshMat(null, "norm", 0x09060e, 1, false);
  b4Mesh(G.sph, ink, 0.32, 0.34, 0.28, 0, 0, 0, grp);
  b4Mesh(G.sph, cream, 0.2, 0.16, 0.1, 0, 0.02, -0.23, grp);
  b4Mesh(G.sph, redM, 0.12, 0.12, 0.06, 0, 0.02, -0.29, grp);
  b4Mesh(G.sph, dark, 0.055, 0.08, 0.04, 0, 0.02, -0.33, grp);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; b4Mesh(G.cone, ink, 0.14, 0.48, 0.12, Math.cos(a) * 0.25, -0.25 - i * 0.04, Math.sin(a) * 0.2, grp, 0.5, 0, 0.3); }
  const glow = dfxSprite("magic5", 0xff2a4a, 0.35, 1.05); grp.add(glow);
  grp.scale.setScalar(1.3); scene.add(grp);
  const fx = dfxNew(1e9, x, y, z); fx.objs.push(grp); fx.centerObj = grp;
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 44, true), tw = dfxLayer(fx, "magic5", "add", "bill", 34, true), sp = dfxLayer(fx, "spark4", "add", "bill", 20, true);
  fx._ne = 0; fx.tick = function (dt, age) { grp.rotation.y = Math.sin(age * 1.8) * 0.25; grp.position.y += 0; const p = grp.position, s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045; for (let k = 0; k < 2; k++) { dfxCardEmit(tr, p.x + (dfxRnd(age * 7 + k * 3) - 0.5) * 0.3, p.y + (dfxRnd(age * 9 + k) - 0.5) * 0.3, p.z + (dfxRnd(age * 11 + k * 5) - 0.5) * 0.3, (dfxRnd(age * 13 + k) - 0.5) * 0.3, -0.15, (dfxRnd(age * 17 + k) - 0.5) * 0.3, s, 0.5, 0.3, 0.65, 0.05, 0.03, 0.1, 0.55, dfxRnd(age * 19 + k) * 6.3, 1.4, 0, 0.1, 0.5, 0.4, 1, 1);
      if (k === 1) dfxCardEmit(tw, p.x, p.y - 0.05, p.z, (dfxRnd(age * 21) - 0.5) * 0.3, 0.1, (dfxRnd(age * 23) - 0.5) * 0.3, s, 0.38, 0.26, 0.5, 0.8, 0.16, 0.26, 0.45, 0, 1.8, 0, 0.08, 0.45, 0.45, 1, 1.2); }
      if (Math.sin(age * 5) > 0.8) dfxCardEmit(sp, p.x, p.y, p.z, (dfxRnd(age * 29) - 0.5) * 0.5, 0.25, (dfxRnd(age * 31) - 0.5) * 0.5, s, 0.3, 0.14, 0.04, 1.0, 0.3, 0.35, 0.9, 0, 3.4, 1, 0.05, 0.45, 0.45, 1, 1); } };
  const handle = dfxHandle(fx); handle.move = function (nx, ny, nz) { grp.position.set(nx, ny, nz); fx.cx = nx; fx.cy = ny; fx.cz = nz; };
  return handle;
} catch (e) { dfxErr(e); return null; } }

// Haunt burst: dark watcher rises with a huge red eye and a magenta reveal pulse.
function fdxHauntBurst(p) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy + 1.35, p.z);
  const ink = dfxMeshMat(null, "norm", 0x0b0714, 0.94, false), redM = dfxMeshMat(null, "add", 0xff2f46, 0.95, false), cream = dfxMeshMat(null, "add", 0xffdcd0, 0.95, false), dark = dfxMeshMat(null, "norm", 0x07050b, 1, false), rim = dfxMeshMat(null, "add", 0xc04a9a, 0.78, false);
  const body = new THREE.Group(); grp.add(body);
  b4Mesh(G.sph, ink, 0.5, 0.7, 0.42, 0, 0, 0, body);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3; b4Mesh(G.cone, rim, 0.16, 0.75, 0.12, Math.cos(a) * 0.42, -0.55, Math.sin(a) * 0.35, body, 0.4, 0, 0.4); }
  b4Mesh(G.sph, cream, 0.36, 0.26, 0.16, 0, 0.12, -0.32, body);
  b4Mesh(G.sph, redM, 0.22, 0.22, 0.1, 0, 0.12, -0.43, body);
  b4Mesh(G.sph, dark, 0.1, 0.14, 0.06, 0, 0.12, -0.49, body);
  const glow = dfxSprite("magic5", 0xff3a5a, 0.55, 1.8); grp.add(glow);
  scene.add(grp);
  const fx = dfxNew(1.5, p.x, gy + 1.3, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 36, false), tw = dfxLayer(fx, "magic5", "add", "bill", 36, false), rl = dfxLayer(fx, "light1", "add", "ground", 20, false), garc = dfxLayer(fx, "arc2", "add", "ground", 16, false), ar = dfxLayer(fx, "arc1", "add", "bill", 24, false), sp = dfxLayer(fx, "spark1", "add", "bill", 30, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), fl = dfxLayer(fx, "flare1", "add", "bill", 8, false);
  dfxCard(fl, p.x, gy + 1.35, p.z, 0, 0, 0, T0, 0.42, 0.9, 3.8, 1.0, 0.35, 0.5, 0.9, 0, 1.4, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxCard(st, p.x, gy + 1.35, p.z, 0, 0, 0, T0 + 0.01, 0.35, 1.0, 3.4, 1.0, 0.78, 0.42, 0.9, 0, 2.0, 0, 0.04, 0.3, 0.45, 1, 1);
  dfxGroundAdd(rl, p.x, gy + 0.055, p.z, T0 + 0.02, 0.95, 0.5, 9.5, 0.85, 0.2, 0.55, 0.7, 0.06, 0.5, 0, 0);
  dfxGroundAdd(garc, p.x, gy + 0.066, p.z, T0 + 0.03, 0.85, 0.4, 9.0, 0.95, 0.34, 0.62, 0.75, 0.06, 0.45, 0, 0);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.3, r = 1.4 + dfxRnd(i + 2) * 1.9; dfxCard(ar, p.x + Math.cos(a) * 0.3, gy + 1.2 + (dfxRnd(i) - 0.5) * 1.0, p.z + Math.sin(a) * 0.3, Math.cos(a) * r * 2.0, 0.7 + dfxRnd(i + 3) * 1.2, Math.sin(a) * r * 2.0, T0 + 0.02 + i * 0.008, 0.45, 0.35, 0.8, 0.82, 0.3, 0.62, 0.82, a, 2.8, 0, 0.05, 0.4, 0.45, 1, 1.4); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3, r = 0.3 + dfxRnd(i + 5) * 0.9; dfxCard(sp, p.x + Math.cos(a) * 0.2, gy + 1.25, p.z + Math.sin(a) * 0.2, Math.cos(a) * r * 2.4, 1.0 + dfxRnd(i) * 1.3, Math.sin(a) * r * 2.4, T0 + 0.02, 0.5, 0.2, 0.05, 1.0, 0.45, 0.6, 0.9, a, 4.4, 5, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3, r = 0.25 + dfxRnd(i + 3) * 0.5; dfxCard(sm, p.x + Math.cos(a) * r, gy + 1.2 + (dfxRnd(i) - 0.5) * 0.8, p.z + Math.sin(a) * r, Math.cos(a) * 1.4, 0.5 + dfxRnd(i + 2) * 0.4, Math.sin(a) * 1.4, T0 + 0.02 + i * 0.006, 0.8, 0.5, 1.4, 0.05, 0.03, 0.1, 0.55, dfxRnd(i * 5) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.25), out = Math.min(1, Math.max(0, (age - 0.6) / 0.9)); const s = (0.55 + 0.45 * Math.min(1, k)) * (1 - out * 0.5); grp.scale.setScalar(s); body.rotation.y += dt * 0.9; grp.position.y = gy + 1.35 + Math.min(0.35, age * 0.25); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Nightfall: forward wave of dark matter with reaching shapes and a black ground trail.
function fdxNightfall(p, yaw, dist, w, seconds) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), W = w || 9, D = dist || 14, TTL = Math.max(1, seconds || 2.5), T0 = dfxU.value, ux = Math.sin(yaw || 0), uz = Math.cos(yaw || 0), sx = -uz, sz = ux;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = yaw || 0; root.scale.set(1.0, 1.0, 1.0); scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + 1.2, p.z); fx.objs.push(root); fx.centerObj = root;
  const wallM = dfxMeshMat(null, "norm", 0x10081c, 0.86, false), purpleM = dfxMeshMat(null, "add", 0x8a2ad0, 0.45, false), redM = dfxMeshMat(null, "add", 0xff2f5a, 0.85, false);
  for (let i = 0; i < 13; i++) { const off = (i / 12 - 0.5) * W * 0.98, h = 0.7 + dfxRnd(i * 3.1) * 0.55;
    b4Mesh(ifxGeos().cone, wallM, 0.95 + dfxRnd(i) * 0.35, h, 0.8, off, h * 0.42, 0, root, -0.75, 0, (dfxRnd(i + 2) - 0.5) * 0.35);
    b4Mesh(ifxGeos().sph, wallM, 1.05, 0.85, 0.78, off, 0.55 + dfxRnd(i + 4) * 0.35, 0.15, root);
    b4Mesh(ifxGeos().sph, wallM, 0.62, 0.5, 0.5, off + (dfxRnd(i + 7) - 0.5) * 0.4, 0.3, 0.55, root);
    if (i % 3 === 0) b4Mesh(ifxGeos().sph, redM, 0.08, 0.06, 0.05, off + (dfxRnd(i + 5) - 0.5) * 0.3, 0.7 + dfxRnd(i + 6) * 0.6, -0.5, root); }
  const glow = dfxSprite("magic5", 0x8a2ad0, 0.4, 3.6); glow.position.set(0, 1.3, 0); root.add(glow);
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 110, true), tw = dfxLayer(fx, "magic5", "add", "bill", 80, true), ar = dfxLayer(fx, "arc1", "add", "bill", 40, true), trG = dfxLayer(fx, "vapor3", "norm", "ground", 80, true), rl = dfxLayer(fx, "light1", "add", "ground", 30, true), st = dfxLayer(fx, "spark4", "add", "bill", 40, true);
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { const k = Math.min(1, age / TTL), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; const px = p.x + ux * D * e, pz = p.z + uz * D * e; root.position.set(px, gy, pz); fx.cx = px; fx.cz = pz;
    const die = Math.min(1, age / 0.18) * Math.min(1, (TTL - age) / 0.35); root.visible = die > 0.02; const s = dfxU.value;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045; for (let i = 0; i < 5; i++) { const off = (dfxRnd(age * 7 + i * 3.1) - 0.5) * W, h = dfxRnd(age * 11 + i * 5) * 2.8, back = dfxRnd(age * 13 + i) * 1.0;
        const bx = px + sx * off - ux * back, bz = pz + sz * off - uz * back;
        dfxCardEmit(sm, bx, gy + 0.35 + h, bz, (dfxRnd(age * 17 + i) - 0.5) * 0.7 - ux * 0.7, 0.45 + dfxRnd(age * 19 + i) * 0.5, (dfxRnd(age * 23 + i) - 0.5) * 0.7 - uz * 0.7, s, 0.85, 0.65, 1.4, 0.05, 0.03, 0.11, 0.78 * die, dfxRnd(age * 29 + i) * 6.3, 1.3, 0, 0.1, 0.5, 0.4, 1, 1.2);
        if (i < 3) dfxCardEmit(tw, bx, gy + 0.5 + h * 0.8, bz, (dfxRnd(age * 31 + i) - 0.5) * 0.5, 0.3, (dfxRnd(age * 37 + i) - 0.5) * 0.5, s, 0.62, 0.55, 1.15, 0.5, 0.16, 0.86, 0.42 * die, dfxRnd(age * 41 + i) * 6.3, 1.7, 0, 0.08, 0.45, 0.45, 1, 1.3);
        if (i === 0) dfxCardEmit(ar, bx, gy + 0.7 + h, bz, (dfxRnd(age * 43) - 0.5) * 0.5, 0.6, (dfxRnd(age * 47) - 0.5) * 0.5, s, 0.4, 0.4, 0.72, 0.78, 0.26, 0.66, 0.72 * die, dfxRnd(age * 43) * 6.3, 2.6, 0, 0.06, 0.45, 0.45, 1, 1.5);
        if (i < 2) { dfxCardEmit(trG, bx, gy + 0.05, bz, -ux * 0.2, 0, -uz * 0.2, s, 0.9, 0.8, 1.5, 0.04, 0.02, 0.08, 0.62 * die, dfxRnd(age * 53 + i) * 6.3, 0.6, 0, 0.15, 0.5, 0.3, 1, 1); } }
        if (Math.sin(age * 9) > 0.4) { for (let i = 0; i < 2; i++) { const off = (dfxRnd(age * 59 + i * 3) - 0.5) * W * 0.85; dfxCardEmit(st, px + sx * off, gy + 0.3 + dfxRnd(age * 61 + i) * 1.4, pz + sz * off, (dfxRnd(age * 67 + i) - 0.5) * 0.9, 0.8, (dfxRnd(age * 71 + i) - 0.5) * 0.9, s, 0.4, 0.16, 0.04, 0.82, 0.36, 0.9, 0.85 * die, 0, 3.8, 2, 0.05, 0.45, 0.45, 1, 1); } } }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.1; for (let i = 0; i < 4; i++) { const off = (i / 3 - 0.5) * W * 0.95; dfxCardEmit(rl, px + sx * off, gy + 0.05, pz + sz * off, 0, 0, 0, s, 0.35, 1.2, 2.4, 0.42, 0.12, 0.62, 0.28 * die, 0, 0, 0, 0.12, 0.4, 0, 1, 1.6); } } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }
// ---------- GEKKO (shared dfx runtime) ----------
// Mosh Pit: thrown lime goo glob with trailing drips; move() follows the arc.
function gkxMoshThrow(x, y, z) { try {
  const G = ifxGeos(), grp = new THREE.Group(); grp.position.set(x, y, z);
  const goo = dfxMeshMat(null, "norm", 0x6fae2c, 0.95, false), goo2 = dfxMeshMat(null, "add", 0xb6ff4a, 0.65, false), dark = dfxMeshMat(null, "norm", 0x31521a, 0.95, false);
  b4Mesh(G.sph, goo, 0.3, 0.28, 0.3, 0, 0, 0, grp);
  b4Mesh(G.sph, goo, 0.19, 0.17, 0.19, 0.22, 0.12, 0.08, grp);
  b4Mesh(G.sph, goo, 0.16, 0.14, 0.16, -0.18, 0.15, -0.12, grp);
  b4Mesh(G.sph, dark, 0.13, 0.12, 0.13, 0.02, -0.2, 0.14, grp);
  b4Mesh(G.sph, goo2, 0.1, 0.08, 0.1, -0.1, 0.22, 0.1, grp);
  const glow = dfxSprite("magic5", 0x9dff3a, 0.45, 1.15); grp.add(glow);
  grp.scale.setScalar(1.3); scene.add(grp);
  const fx = dfxNew(1e9, x, y, z); fx.objs.push(grp); fx.centerObj = grp;
  const tr = dfxLayer(fx, "magic5", "add", "bill", 34, true), sp = dfxLayer(fx, "spark1", "add", "bill", 26, true), sm = dfxLayer(fx, "vapor3", "norm", "bill", 22, true);
  fx._ne = 0; fx.tick = function (dt, age) { grp.rotation.x += dt * 3.2; const p = grp.position, s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045; for (let k = 0; k < 2; k++) { dfxCardEmit(tr, p.x + (dfxRnd(age * 7 + k * 3) - 0.5) * 0.25, p.y + (dfxRnd(age * 9 + k) - 0.5) * 0.25, p.z + (dfxRnd(age * 11 + k * 5) - 0.5) * 0.25, (dfxRnd(age * 13 + k) - 0.5) * 0.3, -0.5, (dfxRnd(age * 17 + k) - 0.5) * 0.3, s, 0.38, 0.26, 0.56, 0.62, 0.95, 0.28, 0.55, 0, 1.5, 0, 0.08, 0.45, 0.45, 1, 1.2);
        if (k === 1) dfxCardEmit(sm, p.x, p.y, p.z, 0, -0.3, 0, s, 0.5, 0.26, 0.55, 0.26, 0.4, 0.16, 0.5, 0, 1.2, 0, 0.1, 0.5, 0.35, 1, 1); }
      if (Math.sin(age * 4) > 0.5) dfxCardEmit(sp, p.x, p.y - 0.1, p.z, (dfxRnd(age * 19) - 0.5) * 0.5, -0.4, (dfxRnd(age * 23) - 0.5) * 0.5, s, 0.35, 0.14, 0.04, 0.7, 1.0, 0.32, 0.85, 0, 3.2, 7, 0.05, 0.45, 0.45, 1, 1); } };
  const handle = dfxHandle(fx); handle.move = function (nx, ny, nz) { grp.position.set(nx, ny, nz); fx.cx = nx; fx.cy = ny; fx.cz = nz; };
  return handle;
} catch (e) { dfxErr(e); return null; } }

// Mosh Pit pool: green splat blob bubbling on the ground.
function gkxMoshPool(p, r, seconds) { try {
  p = dfxPP(p); const R = r || 3.4, TTL = Math.max(1, seconds || 3.8), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  const goo = dfxMeshMat(null, "norm", 0x5f9a26, 0.94, false), goo2 = dfxMeshMat(null, "norm", 0x3d6818, 0.94, false), bright = dfxMeshMat(null, "add", 0xb4ff42, 0.6, false);
  b4Mesh(G.sph, goo, R * 0.48, 0.11, R * 0.42, 0, 0.04, 0, grp);
  b4Mesh(G.sph, goo2, R * 0.28, 0.09, R * 0.24, R * 0.34, 0.03, -R * 0.18, grp);
  b4Mesh(G.sph, goo, R * 0.22, 0.16, R * 0.2, -R * 0.3, 0.06, R * 0.22, grp);
  const bubbles = [];
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3 + 0.4, rr = R * (0.1 + 0.38 * dfxRnd(i + 2)), s = 0.1 + dfxRnd(i + 5) * 0.16; const b = b4Mesh(G.sph, i % 3 === 0 ? bright : goo, s, s * 0.8, s, Math.cos(a) * rr, 0.1 + s * 0.3, Math.sin(a) * rr, grp); bubbles.push(b); }
  grp.scale.setScalar(1.15); scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + 0.3, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 34, false), gl = dfxLayer(fx, "magic5", "add", "ground", 28, false), sp = dfxLayer(fx, "spark1", "add", "bill", 34, true), tw = dfxLayer(fx, "magic5", "add", "bill", 32, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 26, true);
  dfxGroundAdd(gd, p.x, gy + 0.05, p.z, T0, TTL, R * 0.45, R * 0.98, 0.24, 0.42, 0.12, 0.85, 0.16, 0.28, 0, 0.5);
  dfxGroundAdd(gl, p.x, gy + 0.058, p.z, T0, TTL, R * 0.35, R * 0.8, 0.48, 0.86, 0.2, 0.42, 0.15, 0.3, 0, 0);
  fx._ne = 0; fx._nb = 0; fx.tick = function (dt, age) { const s = dfxU.value; for (let i = 0; i < bubbles.length; i++) { const k = 0.7 + 0.35 * Math.abs(Math.sin(age * 3.2 + i * 1.4)); bubbles[i].scale.y = k * (0.8 + 0.2 * Math.sin(age * 5 + i)); }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.09; for (let k = 0; k < 2; k++) { const a = dfxRnd(age * 7 + k * 3.1) * 6.3, rr = R * (0.12 + dfxRnd(age * 9 + k * 5) * 0.56); dfxCardEmit(tw, p.x + Math.cos(a) * rr, gy + 0.18 + dfxRnd(age * 11 + k) * 0.2, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 0.45, Math.sin(a) * 0.25, s, 0.55, 0.3, 0.5, 0.62, 0.95, 0.28, 0.4, 0, 1.7, 0, 0.1, 0.45, 0.45, 1, 1.3);
        if (k === 0) dfxCardEmit(sm, p.x + Math.cos(a) * rr, gy + 0.2, p.z + Math.sin(a) * rr, Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3, s, 0.65, 0.32, 0.72, 0.26, 0.42, 0.14, 0.42, dfxRnd(age * 13 + k) * 6.3, 1.2, 0, 0.12, 0.55, 0.4, 1, 1); } }
      fx._nb -= dt; if (fx._nb <= 0) { fx._nb = 0.1; const a = dfxRnd(age * 15) * 6.3, rr = R * (0.08 + dfxRnd(age * 17) * 0.5); dfxCardEmit(sp, p.x + Math.cos(a) * rr, gy + 0.16, p.z + Math.sin(a) * rr, Math.cos(a) * 0.3, 1.0 + dfxRnd(age * 19) * 0.9, Math.sin(a) * 0.3, s, 0.4, 0.16, 0.05, 0.68, 1.0, 0.3, 0.9, 0, 4.0, 7, 0.05, 0.45, 0.45, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Mosh Pit boom: lime goo geyser with flying blobs and shock ring.
function gkxMoshBoom(p, r) { try {
  p = dfxPP(p); const R = r || 4.2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const fx = dfxNew(1.1, p.x, gy + 0.9, p.z);
  const rl = dfxLayer(fx, "light1", "add", "ground", 22, false), garc = dfxLayer(fx, "arc2", "add", "ground", 18, false), tw = dfxLayer(fx, "magic5", "add", "bill", 40, false), st = dfxLayer(fx, "star3", "add", "bill", 14, false), sp = dfxLayer(fx, "spark1", "add", "bill", 40, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 30, false), bm = dfxBeamLayer(fx, "trace1", "add", 14, false);
  dfxGroundAdd(rl, p.x, gy + 0.055, p.z, T0, 0.7, 0.6, R * 1.15, 0.62, 0.95, 0.28, 0.8, 0.05, 0.5, 0, 0);
  dfxGroundAdd(garc, p.x, gy + 0.066, p.z, T0 + 0.01, 0.6, 0.5, R, 0.72, 1.0, 0.36, 0.85, 0.06, 0.45, 0, 0);
  dfxCard(st, p.x, gy + 1.0, p.z, 0, 0, 0, T0, 0.38, 1.0, 4.0, 0.8, 1.0, 0.42, 0.9, 0, 1.7, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxBeamAdd(bm, p.x, gy + 0.1, p.z, p.x, gy + 6.0, p.z, T0, 0.48, 1.4, 0.75, 0.66, 1.0, 0.3, 2.0, 0.15, 18, 0.05, 0.5);
  const blob = b4Mesh(G.sph, dfxMeshMat(null, "norm", 0x6fae2c, 0.9, false), 0.7, 0.9, 0.7, 0, 0, 0, null); blob.position.set(p.x, gy + 0.9, p.z); fx.objs.push(blob);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.3 + 0.2, r = 1.2 + dfxRnd(i + 2) * 2.3, h = 2.8 + dfxRnd(i + 4) * 3.2;
    dfxCard(tw, p.x + Math.cos(a) * 0.25, gy + 0.5, p.z + Math.sin(a) * 0.25, Math.cos(a) * r * 1.9, h, Math.sin(a) * r * 1.9, T0 + i * 0.006, 0.65, 0.6, 1.55, 0.6, 0.95, 0.28, 0.78, dfxRnd(i * 3) * 6.3, 1.6, 5, 0.08, 0.4, 0.45, 1, 1.2);
    dfxCard(sp, p.x + Math.cos(a) * 0.2, gy + 0.35, p.z + Math.sin(a) * 0.2, Math.cos(a) * r * 2.8, 2.6 + h * 0.8, Math.sin(a) * r * 2.8, T0 + 0.01, 0.6, 0.2, 0.05, 0.64, 1.0, 0.3, 0.95, a, 5.0, 8, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.5, r = 0.5 + dfxRnd(i + 7) * 0.9; dfxCard(sm, p.x + Math.cos(a) * r, gy + 0.4 + dfxRnd(i) * 0.7, p.z + Math.sin(a) * r, Math.cos(a) * 1.6, 1.0 + dfxRnd(i + 3) * 0.8, Math.sin(a) * 1.6, T0 + 0.03 + i * 0.01, 0.85, 0.5, 1.45, 0.26, 0.4, 0.14, 0.45, dfxRnd(i * 5) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  // Goo blobs thrown into the air (organic spheres, no boxes).
  const bm1 = dfxSolid(0x7fbf30), bm2 = dfxMeshMat(null, "add", 0xbcff4a, 0.65, false), blobs = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3, spd = 1.6 + dfxRnd(i) * 2.2, g = new THREE.Group(); const s = 0.11 + dfxRnd(i + 2) * 0.12; b4Mesh(G.sph, i % 3 ? bm1 : bm2, s, s * 1.15, s, 0, 0, 0, g); g.position.set(p.x, gy + 0.45, p.z); scene.add(g); fx.objs.push(g); blobs.push({ g: g, vx: Math.cos(a) * spd, vy: 4.0 + dfxRnd(i + 5) * 3.0, vz: Math.sin(a) * spd }); }
  fx.tick = function (dt, age) { for (let i = 0; i < blobs.length; i++) { const b = blobs[i]; b.g.position.set(p.x + b.vx * age, gy + 0.45 + b.vy * age - 8.5 * age * age, p.z + b.vz * age); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Wingman: small yellow runner with wing-like fins and a visor.
function gkxWingman(x, y, z, yaw) { try {
  const G = ifxGeos(), gy = dfxGY(x, z, y), root = new THREE.Group(); root.position.set(x, gy, z); root.rotation.y = yaw || 0;
  const gold = dfxMeshMat(null, "norm", 0xd9a62c, 0.96, false), gold2 = dfxMeshMat(null, "norm", 0xf0c04a, 0.95, false), belly = dfxMeshMat(null, "norm", 0xffe6a0, 0.95, false), plate = dfxMeshMat(null, "norm", 0x262a30, 0.95, false), visor = dfxMeshMat(null, "add", 0x7fe8ff, 0.95, false), eyeM = dfxMeshMat(null, "add", 0xffffff, 1, false);
  b4Mesh(G.sph, gold, 0.24, 0.22, 0.32, 0, 0.34, 0, root);
  b4Mesh(G.sph, belly, 0.17, 0.15, 0.2, 0, 0.28, 0.12, root);
  b4Mesh(G.sph, gold2, 0.27, 0.23, 0.25, 0, 0.6, 0.14, root);
  b4Mesh(G.sph, plate, 0.25, 0.12, 0.2, 0, 0.68, 0.1, root, -0.2, 0, 0);
  b4Mesh(G.sph, visor, 0.12, 0.06, 0.05, 0, 0.55, -0.11, root);
  b4Mesh(G.sph, eyeM, 0.035, 0.035, 0.025, 0.075, 0.55, -0.13, root);
  b4Mesh(G.sph, eyeM, 0.035, 0.035, 0.025, -0.075, 0.55, -0.13, root);
  b4Mesh(G.cone, gold, 0.08, 0.26, 0.05, 0.28, 0.5, 0.06, root, 0, 0, 0.9);
  b4Mesh(G.cone, gold, 0.08, 0.26, 0.05, -0.28, 0.5, 0.06, root, 0, 0, -0.9);
  b4Mesh(G.cone, gold2, 0.1, 0.24, 0.08, 0, 0.5, 0.36, root, -0.9, 0, 0);
  const legs = [];
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, zz = i < 2 ? -0.14 : 0.16, g = new THREE.Group(); g.position.set(s * 0.16, 0.26, zz); b4Mesh(G.cyl, gold, 0.06, 0.26, 0.06, 0, -0.12, 0, g); b4Mesh(G.sph, plate, 0.09, 0.055, 0.13, 0, -0.25, -0.03, g); root.add(g); legs.push(g); }
  const glow = dfxSprite("magic5", 0xffd45a, 0.22, 1.0); glow.position.set(0, 0.5, 0); root.add(glow);
  root.scale.setScalar(1.5); scene.add(root);
  const fx = dfxNew(1e9, x, gy + 0.45, z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 36, true), gl = dfxLayer(fx, "magic5", "add", "bill", 26, true), sp = dfxLayer(fx, "spark4", "add", "bill", 20, true);
  let lx = x, lz = z, stride = 0; fx._ne = 0;
  fx.tick = function (dt, age) { const pos = root.position, dx = pos.x - lx, dz = pos.z - lz, mv = Math.hypot(dx, dz) / Math.max(1e-4, dt), run = Math.min(1, mv / 3.0); lx = pos.x; lz = pos.z; stride += mv * dt * 13;
    for (let i = 0; i < 4; i++) legs[i].rotation.x = Math.sin(stride + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.7 : 0)) * 0.9 * Math.max(0.25, run);
    root.position.y = dfxGY(pos.x, pos.z, gy) + Math.abs(Math.sin(age * 12)) * 0.05 * Math.max(0.3, run); root.rotation.z = Math.sin(age * 12) * 0.06 * Math.max(0.3, run);
    const s = dfxU.value, sy = Math.sin(root.rotation.y), cy = Math.cos(root.rotation.y); fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.05; const bx = pos.x - sy * 0.28, bz = pos.z - cy * 0.28; dfxCardEmit(tr, bx, pos.y + 0.15, bz, -sy * 0.3, 0.2, -cy * 0.3, s, 0.45, 0.26, 0.55, 0.34, 0.26, 0.1, 0.5 * Math.max(0.3, run), 0, 1.4, 0, 0.1, 0.5, 0.4, 1, 1);
      if (Math.sin(age * 3.4) > 0.55) dfxCardEmit(gl, pos.x, pos.y + 0.45, pos.z, (dfxRnd(age * 7) - 0.5) * 0.4, 0.35, (dfxRnd(age * 11) - 0.5) * 0.4, s, 0.36, 0.24, 0.46, 0.85, 0.68, 0.24, 0.45, 0, 1.8, 0, 0.08, 0.45, 0.45, 1, 1.2);
      if (Math.sin(age * 4.4) > 0.75) dfxCardEmit(sp, pos.x, pos.y + 0.3, pos.z, (dfxRnd(age * 13) - 0.5) * 0.6, 0.3, (dfxRnd(age * 17) - 0.5) * 0.6, s, 0.3, 0.13, 0.04, 0.95, 0.76, 0.3, 0.85, 0, 3.4, 1, 0.05, 0.45, 0.45, 1, 1); } };
  const handle = dfxHandle(fx); handle.move = function (nx, ny, nz, yw) { root.position.set(nx, Number.isFinite(ny) ? ny : dfxGY(nx, nz, gy), nz); if (yw !== undefined) root.rotation.y = yw; fx.cx = nx; fx.cz = nz; };
  return handle;
} catch (e) { dfxErr(e); return null; } }

function gkxWingmanBoom(p) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(0.7, p.x, gy + 0.55, p.z);
  const rl = dfxLayer(fx, "light1", "add", "ground", 14, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), fl = dfxLayer(fx, "flare1", "add", "bill", 8, false), sp = dfxLayer(fx, "spark1", "add", "bill", 24, false), tw = dfxLayer(fx, "magic5", "add", "bill", 22, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 16, false);
  dfxGroundAdd(rl, p.x, gy + 0.055, p.z, T0, 0.5, 0.4, 3.6, 1.0, 0.78, 0.3, 0.8, 0.06, 0.45, 0, 0);
  dfxCard(fl, p.x, gy + 0.55, p.z, 0, 0, 0, T0, 0.3, 0.6, 2.8, 1.0, 0.86, 0.44, 0.95, 0, 1.5, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxCard(st, p.x, gy + 0.55, p.z, 0, 0, 0, T0 + 0.01, 0.28, 0.7, 2.9, 1.0, 0.94, 0.68, 0.9, 0, 2.0, 0, 0.04, 0.3, 0.45, 1, 1);
  dfxCard(tw, p.x, gy + 0.5, p.z, 0, 0.2, 0, T0 + 0.02, 0.42, 0.7, 2.0, 0.95, 0.72, 0.3, 0.55, 0, 1.4, 0, 0.08, 0.45, 0.45, 1, 1);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + 0.3, r = 0.8 + dfxRnd(i + 2) * 1.5; dfxCard(sp, p.x + Math.cos(a) * 0.2, gy + 0.5, p.z + Math.sin(a) * 0.2, Math.cos(a) * r * 2.3, 0.8 + dfxRnd(i) * 1.1, Math.sin(a) * r * 2.3, T0 + 0.01, 0.42, 0.18, 0.05, 1.0, 0.8, 0.36, 0.9, a, 4.4, 5, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.3, r = 0.35 + dfxRnd(i + 5) * 0.5; dfxCard(sm, p.x + Math.cos(a) * r, gy + 0.3 + dfxRnd(i) * 0.3, p.z + Math.sin(a) * r, Math.cos(a) * 1.0, 0.6, Math.sin(a) * 1.0, T0 + 0.02, 0.6, 0.3, 1.1, 0.5, 0.38, 0.24, 0.4, 0, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Dizzy: blue-white flying creature with round body and fins; move() steers it.
function gkxDizzy(x, y, z, yaw) { try {
  const G = ifxGeos(), root = new THREE.Group(); root.position.set(x, y, z); root.rotation.y = yaw || 0;
  const blue = dfxMeshMat(null, "norm", 0x3b8bc4, 0.95, false), ice = dfxMeshMat(null, "norm", 0xbfe9ff, 0.95, false), dark = dfxMeshMat(null, "norm", 0x1a3a5c, 0.95, false), glowM = dfxMeshMat(null, "add", 0x9fe8ff, 0.95, false), eyeM = dfxMeshMat(null, "add", 0xffffff, 1, false);
  b4Mesh(G.sph, blue, 0.26, 0.24, 0.3, 0, 0, 0, root);
  b4Mesh(G.sph, ice, 0.22, 0.14, 0.26, 0, 0.06, -0.02, root);
  b4Mesh(G.sph, blue, 0.2, 0.18, 0.2, 0, 0.1, 0.25, root);
  b4Mesh(G.sph, glowM, 0.11, 0.08, 0.1, 0, 0.04, -0.26, root);
  b4Mesh(G.sph, eyeM, 0.045, 0.045, 0.04, 0.08, 0.1, -0.18, root);
  b4Mesh(G.sph, eyeM, 0.045, 0.045, 0.04, -0.08, 0.1, -0.18, root);
  b4Mesh(G.cone, blue, 0.1, 0.42, 0.05, 0.28, 0.1, 0.02, root, 0, 0, 0.95);
  b4Mesh(G.cone, blue, 0.1, 0.42, 0.05, -0.28, 0.1, 0.02, root, 0, 0, -0.95);
  b4Mesh(G.cone, dark, 0.07, 0.36, 0.07, 0, 0.0, 0.42, root, -1.1, 0, 0);
  b4Mesh(G.sph, glowM, 0.09, 0.07, 0.12, 0, 0.26, -0.05, root);
  for (let i = 0; i < 4; i++) { const a = i * 1.57; b4Mesh(G.sph, glowM, 0.05, 0.05, 0.05, Math.cos(a * 1.3) * 0.16, 0.22 + (i % 2) * 0.08, Math.sin(a * 1.7) * 0.14, root); }
  root.scale.setScalar(1.4); scene.add(root);
  const fx = dfxNew(1e9, x, y, z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "magic5", "add", "bill", 34, true), sp = dfxLayer(fx, "spark4", "add", "bill", 24, true);
  fx._ne = 0; fx.tick = function (dt, age) { const p = root.position, s = dfxU.value; root.rotation.z = Math.sin(age * 3) * 0.12; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045; const sy = Math.sin(root.rotation.y), cy = Math.cos(root.rotation.y); dfxCardEmit(tr, p.x - sy * 0.3, p.y - 0.05, p.z - cy * 0.3, -sy * 0.2, 0.1, -cy * 0.2, s, 0.42, 0.3, 0.62, 0.45, 0.78, 1.0, 0.45, 0, 1.8, 0, 0.1, 0.45, 0.45, 1, 1.2);
      if (Math.sin(age * 4.4) > 0.2) dfxCardEmit(sp, p.x, p.y, p.z, (dfxRnd(age * 7) - 0.5) * 0.6, -0.2 + (dfxRnd(age * 11) - 0.5) * 0.4, (dfxRnd(age * 13) - 0.5) * 0.6, s, 0.32, 0.14, 0.04, 0.78, 0.94, 1.0, 0.9, 0, 3.6, 1, 0.05, 0.45, 0.45, 1, 1); } };
  const handle = dfxHandle(fx); handle.move = function (nx, ny, nz, yw) { root.position.set(nx, ny, nz); if (yw !== undefined) root.rotation.y = yw; fx.cx = nx; fx.cy = ny; fx.cz = nz; };
  return handle;
} catch (e) { dfxErr(e); return null; } }

function gkxDizzyBolt(from, to) { try {
  const a = dfxPP(from), b = dfxPP(to), T0 = dfxU.value, fx = dfxNew(0.5, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  const bm = dfxBeamLayer(fx, "trace1", "add", 8, false), st = dfxLayer(fx, "star3", "add", "bill", 8, false), gl = dfxLayer(fx, "magic5", "add", "bill", 12, false), sp = dfxLayer(fx, "spark4", "add", "bill", 16, false), rl = dfxLayer(fx, "light1", "add", "ground", 8, false);
  dfxBeamAdd(bm, a.x, a.y, a.z, b.x, b.y, b.z, T0, 0.2, 0.4, 0.95, 0.64, 0.88, 1.0, 2.2, 0.06, 20, 0.04, 0.45);
  dfxCard(st, b.x, b.y, b.z, 0, 0, 0, T0, 0.3, 0.5, 2.3, 0.8, 0.94, 1.0, 0.95, 0, 1.7, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxCard(gl, b.x, b.y, b.z, 0, 0, 0, T0 + 0.01, 0.4, 0.6, 2.2, 0.45, 0.74, 1.0, 0.55, 0, 1.2, 0, 0.08, 0.45, 0.45, 1, 1);
  for (let i = 0; i < 8; i++) { const ang = (i / 8) * 6.3, r = 0.5 + dfxRnd(i) * 0.8; dfxCard(sp, b.x, b.y, b.z, Math.cos(ang) * r * 2.2, Math.sin(ang) * r * 2.2, (dfxRnd(i + 3) - 0.5) * r * 2, T0 + 0.01, 0.32, 0.14, 0.04, 0.72, 0.9, 1.0, 0.9, ang, 4.0, 2, 0.04, 0.4, 0.45, 1, 1); }
  dfxGroundAdd(rl, b.x, dfxGY(b.x, b.z, b.y) + 0.055, b.z, T0 + 0.01, 0.4, 0.4, 2.4, 0.5, 0.8, 1.0, 0.6, 0.06, 0.45, 0, 0);
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Thrash: teal finned hunter that runs/leaps; move() steers it.
function gkxThrash(x, y, z, yaw) { try {
  const G = ifxGeos(), gy = dfxGY(x, z, y), root = new THREE.Group(); root.position.set(x, gy, z); root.rotation.y = yaw || 0;
  const teal = dfxMeshMat(null, "norm", 0x167a78, 0.96, false), teal2 = dfxMeshMat(null, "norm", 0x22b0a2, 0.95, false), dark = dfxMeshMat(null, "norm", 0x0c2e3c, 0.95, false), fin = dfxMeshMat(null, "add", 0x6bffe2, 0.75, false), eyeM = dfxMeshMat(null, "add", 0xfff0a0, 1, false), pinkM = dfxMeshMat(null, "add", 0xff4f9a, 0.85, false);
  b4Mesh(G.sph, teal, 0.38, 0.34, 0.82, 0, 0.46, 0.05, root);
  b4Mesh(G.sph, teal2, 0.3, 0.25, 0.38, 0, 0.42, 0.58, root);
  b4Mesh(G.sph, teal, 0.34, 0.32, 0.42, 0, 0.48, -0.48, root);
  b4Mesh(G.sph, dark, 0.26, 0.18, 0.24, 0, 0.36, -0.66, root);
  b4Mesh(G.sph, eyeM, 0.06, 0.055, 0.04, 0.14, 0.56, -0.68, root);
  b4Mesh(G.sph, eyeM, 0.06, 0.055, 0.04, -0.14, 0.56, -0.68, root);
  for (let i = 0; i < 4; i++) { const zz = -0.25 + i * 0.16, s = i === 0 ? 0.9 : 0.65; b4Mesh(G.cone, fin, 0.1, 0.42 * s, 0.06, 0, 0.82, zz, root, -0.35, 0, 0); if (i < 2) b4Mesh(G.sph, pinkM, 0.07, 0.06, 0.13, 0, 0.82 - i * 0.03, zz + 0.03, root); }
  let fg = new THREE.Group(); fg.position.set(0, 0.5, 0.85); b4Mesh(G.cone, teal2, 0.17, 0.8, 0.13, 0, 0.02, 0.35, fg, 1.7, 0, 0); b4Mesh(G.cone, fin, 0.1, 0.45, 0.07, 0, 0.12, 0.16, fg, 1.85, 0, 0); root.add(fg);
  const legs = [];
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, zz = i < 2 ? 0.36 : -0.4, g = new THREE.Group(); g.position.set(s * 0.3, 0.36, zz); b4Mesh(G.cyl, teal, 0.09, 0.34, 0.09, 0, -0.14, 0, g); b4Mesh(G.sph, dark, 0.13, 0.07, 0.18, 0, -0.32, -0.05, g); root.add(g); legs.push(g); }
  const glow = dfxSprite("magic5", 0x3fe8d0, 0.3, 1.5); glow.position.set(0, 0.5, 0); root.add(glow);
  root.scale.setScalar(1.3); scene.add(root);
  const fx = dfxNew(1e9, x, gy + 0.5, z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 44, true), tw = dfxLayer(fx, "magic5", "add", "bill", 34, true), sp = dfxLayer(fx, "spark4", "add", "bill", 24, true), grd = dfxLayer(fx, "light1", "add", "ground", 8, true);
  let lx = x, lz = z, stride = 0; fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { const pos = root.position, dx = pos.x - lx, dz = pos.z - lz, mv = Math.hypot(dx, dz) / Math.max(1e-4, dt), run = Math.min(1, mv / 3.0); lx = pos.x; lz = pos.z; stride += mv * dt * 10;
    for (let i = 0; i < 4; i++) legs[i].rotation.x = Math.sin(stride + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.7 : 0)) * 0.85 * Math.max(0.25, run);
    fg.rotation.y = Math.sin(age * 6.5) * 0.35; root.rotation.z = Math.sin(age * 8) * 0.04 * Math.max(0.3, run);
    const s = dfxU.value, sy = Math.sin(root.rotation.y), cy = Math.cos(root.rotation.y); fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045; for (let k = 0; k < 2; k++) { const bx = pos.x - sy * (0.4 + dfxRnd(age * 7 + k * 3) * 0.5) + (dfxRnd(age * 9 + k) - 0.5) * 0.5, bz = pos.z - cy * (0.4 + dfxRnd(age * 11 + k * 3) * 0.5) + (dfxRnd(age * 13 + k) - 0.5) * 0.5;
        dfxCardEmit(tr, bx, pos.y + 0.2 + dfxRnd(age * 17 + k) * 0.45, bz, -sy * 0.4, 0.25, -cy * 0.4, s, 0.55, 0.34, 0.78, 0.08, 0.2, 0.2, 0.5 * Math.max(0.3, run), dfxRnd(age * 19 + k) * 6.3, 1.4, 0, 0.1, 0.5, 0.4, 1, 1);
        if (k === 1) dfxCardEmit(tw, bx, pos.y + 0.35, bz, (dfxRnd(age * 21) - 0.5) * 0.4, 0.25, (dfxRnd(age * 23) - 0.5) * 0.4, s, 0.45, 0.3, 0.58, 0.3, 0.9, 0.82, 0.42 * Math.max(0.3, run), 0, 1.7, 0, 0.08, 0.45, 0.45, 1, 1.2); }
      if (Math.sin(age * 5) > 0.6) dfxCardEmit(sp, pos.x, pos.y + 0.4, pos.z, (dfxRnd(age * 29) - 0.5) * 0.8, 0.6, (dfxRnd(age * 31) - 0.5) * 0.8, s, 0.35, 0.15, 0.04, 0.4, 0.95, 0.85, 0.9, 0, 3.6, 3, 0.05, 0.45, 0.45, 1, 1); }
      fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.16; dfxCardEmit(grd, pos.x, dfxGY(pos.x, pos.z, gy) + 0.045, pos.z, 0, 0, 0, s, 0.3, 0.9, 1.8, 0.28, 0.85, 0.8, 0.3, 0, 0, 0, 0.12, 0.4, 0, 1, 1); } };
  const handle = dfxHandle(fx); handle.move = function (nx, ny, nz, yw) { root.position.set(nx, Number.isFinite(ny) ? ny : dfxGY(nx, nz, gy), nz); if (yw !== undefined) root.rotation.y = yw; fx.cx = nx; fx.cz = nz; };
  return handle;
} catch (e) { dfxErr(e); return null; } }

// Thrash detain burst: teal/pink binding shockwave and sticky strands.
function gkxThrashBoom(p, r) { try {
  p = dfxPP(p); const R = r || 4.5, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(1.1, p.x, gy + 0.8, p.z);
  const rl = dfxLayer(fx, "light1", "add", "ground", 22, false), garc = dfxLayer(fx, "arc2", "add", "ground", 18, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), sp = dfxLayer(fx, "spark1", "add", "bill", 30, false), tw = dfxLayer(fx, "magic5", "add", "bill", 30, false), ar = dfxLayer(fx, "arc1", "add", "bill", 26, false), bm = dfxBeamLayer(fx, "trace1", "add", 18, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 20, false);
  dfxGroundAdd(rl, p.x, gy + 0.055, p.z, T0, 0.7, 0.5, R * 1.1, 0.32, 0.9, 0.82, 0.78, 0.05, 0.5, 0, 0);
  dfxGroundAdd(garc, p.x, gy + 0.066, p.z, T0 + 0.01, 0.65, 0.4, R * 1.06, 0.3, 0.95, 0.88, 0.85, 0.06, 0.45, 0, 0);
  dfxCard(st, p.x, gy + 0.75, p.z, 0, 0, 0, T0, 0.35, 0.7, 2.8, 0.6, 0.98, 0.86, 0.9, 0, 1.8, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxCard(tw, p.x, gy + 0.7, p.z, 0, 0.1, 0, T0 + 0.02, 0.5, 0.8, 2.4, 0.3, 0.85, 0.78, 0.5, 0, 1.3, 0, 0.08, 0.45, 0.45, 1, 1);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3 + 0.2, rr = R * (0.4 + dfxRnd(i + 3) * 0.5), e = 0.8 + dfxRnd(i) * 1.3;
    dfxBeamAdd(bm, p.x, gy + 0.1, p.z, p.x + Math.cos(a) * rr, gy + 0.12, p.z + Math.sin(a) * rr, T0 + i * 0.005, 0.45, 0.16, 0.8, 0.28, 0.9, 0.8, 1.4, 0.22, 20, 0.05, 0.5);
    dfxCard(ar, p.x + Math.cos(a) * 0.25, gy + 0.6 + e * 0.3, p.z + Math.sin(a) * 0.25, Math.cos(a) * rr * 2.2, e, Math.sin(a) * rr * 2.2, T0 + 0.01 + i * 0.006, 0.45, 0.34, 0.72, i % 3 === 0 ? 1.0 : 0.3, i % 3 === 0 ? 0.36 : 0.9, i % 3 === 0 ? 0.62 : 0.82, 0.82, a, 2.8, 0, 0.05, 0.4, 0.45, 1, 1.5);
    dfxCard(sp, p.x + Math.cos(a) * 0.2, gy + 0.4, p.z + Math.sin(a) * 0.2, Math.cos(a) * rr * 2.6, 1.4 + e * 1.2, Math.sin(a) * rr * 2.6, T0 + 0.01, 0.5, 0.18, 0.05, 0.42, 0.95, 0.86, 0.9, a, 4.4, 5, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.3, rr = 0.4 + dfxRnd(i + 5) * 0.5; dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.35 + dfxRnd(i) * 0.3, p.z + Math.sin(a) * rr, Math.cos(a) * 1.1, 0.6, Math.sin(a) * 1.1, T0 + 0.03, 0.65, 0.3, 1.05, 0.08, 0.24, 0.24, 0.35, 0, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Globule: glowing re-pickup orb left by Gekko's creatures.
function gkxGlobule(p, seconds) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), TTL = Math.max(1.5, seconds || 8), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy + 0.38, p.z);
  const gooM = dfxMeshMat(null, "norm", 0x4f9e3a, 0.9, false), core = dfxMeshMat(null, "add", 0xb8ff6a, 0.95, false), rimM = dfxMeshMat(null, "add", 0x7fe8ff, 0.75, false);
  b4Mesh(G.sph, gooM, 0.2, 0.2, 0.2, 0, 0, 0, grp);
  const cr = b4Mesh(G.sph, core, 0.12, 0.12, 0.12, 0, 0, 0, grp);
  const ring = b4Mesh(G.tor, rimM, 0.36, 0.36, 0.36, 0, 0, 0, grp, Math.PI / 2, 0, 0);
  const glow = dfxSprite("magic5", 0x8dff6a, 0.62, 1.5); grp.add(glow);
  grp.scale.setScalar(1.4);
  // small orbiting motes as spheres, no boxes
  const motes = [];
  for (let i = 0; i < 3; i++) { const m = b4Mesh(G.sph, rimM, 0.045, 0.045, 0.045, 0, 0, 0, grp); motes.push(m); }
  scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + 0.4, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const rl = dfxLayer(fx, "light1", "add", "ground", 20, false), garc = dfxLayer(fx, "arc2", "add", "ground", 16, false), up = dfxLayer(fx, "magic5", "add", "bill", 30, true), sp = dfxLayer(fx, "spark4", "add", "bill", 26, true);
  for (let k = 0; k < 3; k++) { const b = T0 + 0.1 + k * 1.1; dfxGroundAdd(rl, p.x, gy + 0.055, p.z, b, 0.8, 0.3, 2.2, 0.5, 0.95, 0.42, 0.55, 0.06, 0.5, 0, 0); dfxGroundAdd(garc, p.x, gy + 0.066, p.z, b + 0.02, 0.7, 0.25, 2.0, 0.4, 0.9, 0.95, 0.65, 0.06, 0.45, 0, 0); }
  fx._ne = 0; fx.tick = function (dt, age) { const t = age, y0 = gy + 0.38 + Math.sin(t * 2.6) * 0.08; grp.position.y = y0; cr.scale.setScalar(0.12 * (1 + 0.14 * Math.sin(t * 5.2))); ring.rotation.z = t * 1.6; ring.rotation.x = Math.PI / 2 + Math.sin(t * 1.7) * 0.25;
    for (let i = 0; i < motes.length; i++) { const a = t * 2.2 + i * 2.1; motes[i].position.set(Math.cos(a) * 0.42, Math.sin(t * 2.8 + i) * 0.22 + 0.05, Math.sin(a) * 0.42); }
    const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.08; const a = dfxRnd(age * 7) * 6.3, rr = 0.18 + dfxRnd(age * 9) * 0.35; dfxCardEmit(up, p.x + Math.cos(a) * rr, gy + 0.28 + dfxRnd(age * 11) * 0.2, p.z + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.7, Math.sin(a) * 0.15, s, 0.7, 0.24, 0.44, 0.55, 0.96, 0.42, 0.56, 0, 1.6, 0, 0.1, 0.45, 0.45, 1, 1.2);
      if (Math.sin(age * 3.3) > 0.4) dfxCardEmit(sp, p.x + Math.cos(a) * 0.2, gy + 0.35, p.z + Math.sin(a) * 0.2, Math.cos(a) * 0.3, 0.8 + dfxRnd(age * 13) * 0.6, Math.sin(a) * 0.3, s, 0.45, 0.14, 0.04, 0.56, 0.98, 0.5, 0.9, 0, 3.2, 3, 0.05, 0.45, 0.45, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Planted spike prop for Wingman's plant (round device, no boxes).
function gkxSpike(p) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), G = ifxGeos(), grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  const metal = dfxMeshMat(null, "norm", 0x3a414a, 0.95, false), dark = dfxMeshMat(null, "norm", 0x171c22, 0.95, false), hot = dfxMeshMat(null, "add", 0x6fffe0, 0.95, false), rim = dfxMeshMat(null, "add", 0x9fffe8, 0.8, false);
  b4Mesh(G.cyl, dark, 0.28, 0.12, 0.28, 0, 0.06, 0, grp);
  b4Mesh(G.cyl, metal, 0.2, 0.24, 0.2, 0, 0.22, 0, grp);
  b4Mesh(G.cone, metal, 0.16, 0.2, 0.16, 0, 0.42, 0, grp);
  b4Mesh(G.sph, hot, 0.09, 0.09, 0.09, 0, 0.5, 0, grp);
  b4Mesh(G.tor, rim, 0.24, 0.24, 0.24, 0, 0.1, 0, grp, Math.PI / 2, 0, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.09; b4Mesh(G.cone, metal, 0.05, 0.18, 0.04, Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2, grp, 0, 0, 0.4); }
  const glow = dfxSprite("magic5", 0x7fffe0, 0.5, 1.2); glow.position.set(0, 0.48, 0); grp.add(glow);
  scene.add(grp);
  const fx = dfxNew(1e9, p.x, gy + 0.4, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const gl = dfxLayer(fx, "magic5", "add", "bill", 24, true), rl = dfxLayer(fx, "light1", "add", "ground", 12, false);
  dfxGroundAdd(rl, p.x, gy + 0.05, p.z, dfxU.value, 1e9, 0.5, 1.4, 0.3, 1.0, 0.82, 0.4, 0.1, 0.5, 0, 0);
  fx._ne = 0; fx.tick = function (dt, age) { const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.12; dfxCardEmit(gl, p.x + (dfxRnd(age * 7) - 0.5) * 0.3, gy + 0.35 + dfxRnd(age * 11) * 0.4, p.z + (dfxRnd(age * 13) - 0.5) * 0.3, 0, 0.35, 0, s, 0.7, 0.16, 0.3, 0.4, 1.0, 0.8, 0.55, 0, 1.6, 0, 0.1, 0.45, 0.45, 1, 1.2); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// ---------- BRIMSTONE (shared dfx runtime) ----------
function b4RingMesh(G, mat, R, y, grp) { return b4Mesh(G.tor, mat, R, R, R, 0, y, 0, grp, Math.PI / 2, 0, 0); }

// Stim Beacon: placed orange beacon with a pulsing ring zone.
function brxStimBeacon(p, r, life) { try {
  p = dfxPP(p); const R = r || 5, TTL = Math.max(2, life || 12.5), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  const metal = dfxMeshMat(null, "norm", 0x2c333c, 0.95, false), orange = dfxMeshMat(null, "add", 0xff9a3a, 0.95, false), hot = dfxMeshMat(null, "add", 0xffd9a0, 1, false), ringM = dfxMeshMat(null, "add", 0xff8a2a, 0.8, false);
  b4Mesh(G.cyl, metal, 0.22, 0.2, 0.22, 0, 0.1, 0, grp);
  b4Mesh(G.sph, metal, 0.16, 0.24, 0.16, 0, 0.32, 0, grp);
  b4Mesh(G.sph, orange, 0.11, 0.11, 0.11, 0, 0.56, 0, grp);
  b4Mesh(G.cyl, metal, 0.025, 0.45, 0.025, 0.13, 0.42, 0, grp, 0, 0, -0.25);
  b4Mesh(G.sph, hot, 0.045, 0.045, 0.045, 0.18, 0.63, 0, grp);
  b4Mesh(G.tor, ringM, 0.3, 0.3, 0.3, 0, 0.1, 0, grp, Math.PI / 2, 0, 0);
  b4Mesh(G.cone, orange, 0.09, 0.22, 0.05, 0.26, 0.5, 0, grp, 0, 0, -0.9);
  b4Mesh(G.cone, orange, 0.09, 0.22, 0.05, -0.26, 0.5, 0, grp, 0, 0, 0.9);
  const glow = dfxSprite("magic5", 0xffa040, 0.5, 1.6); glow.position.set(0, 0.52, 0); grp.add(glow);
  scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + 0.5, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const rl = dfxLayer(fx, "light1", "add", "ground", 48, false), garc = dfxLayer(fx, "arc2", "add", "ground", 36, false), up = dfxLayer(fx, "magic5", "add", "bill", 44, true), sp = dfxLayer(fx, "spark4", "add", "bill", 44, true), st = dfxLayer(fx, "star3", "add", "bill", 12, false), bm = dfxBeamLayer(fx, "trace1", "add", 8, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 20, true);
  dfxGroundAdd(garc, p.x, gy + 0.052, p.z, T0, TTL, 0.5, R * 2, 1.0, 0.52, 0.2, 0.42, 0.2, 0.3, 0, 0);
  const pulses = Math.max(2, Math.floor(TTL / 1.15));
  for (let k = 0; k < pulses; k++) { const b = T0 + 0.15 + k * 1.15; dfxGroundAdd(rl, p.x, gy + 0.06, p.z, b, 0.95, 0.4, R * 2, 1.0, 0.5, 0.16, 0.62, 0.05, 0.5, 0, 0); dfxGroundAdd(garc, p.x, gy + 0.068, p.z, b + 0.02, 0.8, 0.35, R * 2.04, 1.0, 0.7, 0.3, 0.72, 0.06, 0.45, 0, 0); dfxCard(st, p.x, gy + 0.56, p.z, 0, 0, 0, b, 0.32, 0.4, 1.6, 1.0, 0.62, 0.28, 0.85, 0, 1.8, 0, 0.04, 0.35, 0.45, 1, 1); }
  dfxBeamAdd(bm, p.x, gy + 0.15, p.z, p.x, gy + 5.5, p.z, T0, TTL, 0.65, 0.34, 1.0, 0.56, 0.24, 1.6, 0.05, 20, 0.1, 0.3);
  fx._ne = 0; fx.tick = function (dt, age) { const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.09; for (let k = 0; k < 2; k++) { const a = dfxRnd(age * 7 + k * 3.1) * 6.3, rr = R * (0.1 + dfxRnd(age * 9 + k) * 0.42); dfxCardEmit(up, p.x + Math.cos(a) * rr, gy + 0.2 + dfxRnd(age * 11 + k) * 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 0.8, Math.sin(a) * 0.2, s, 0.75, 0.2, 0.42, 1.0, 0.55, 0.24, 0.55, 0, 1.6, 0, 0.1, 0.45, 0.45, 1, 1.2);
        if (k === 0) dfxCardEmit(sp, p.x + Math.cos(a) * rr, gy + 0.3, p.z + Math.sin(a) * rr, Math.cos(a) * 0.4, 1.2 + dfxRnd(age * 13) * 0.8, Math.sin(a) * 0.4, s, 0.55, 0.14, 0.04, 1.0, 0.62, 0.28, 0.9, 0, 3.8, 2, 0.05, 0.45, 0.45, 1, 1);
        if (Math.sin(age * 2.1) > 0.7) dfxCardEmit(sm, p.x, gy + 0.55, p.z, (dfxRnd(age * 15) - 0.5) * 0.2, 0.5, (dfxRnd(age * 17) - 0.5) * 0.2, s, 0.7, 0.2, 0.5, 0.3, 0.26, 0.22, 0.3, 0, 1.2, 0, 0.12, 0.55, 0.4, 1, 1); } } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Incendiary: grenade that leaves a long burning line on the ground.
function brxIncendiary(p, r, life, yaw) { try {
  p = dfxPP(p); const R = r || 2.2, TTL = Math.max(2, life || 7.5), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, Y = yaw || 0, len = Math.max(7, Math.min(18, R * 4.2)), ux = Math.sin(Y), uz = Math.cos(Y), sx = -uz, sz = ux;
  const G = ifxGeos(), grp = new THREE.Group(); grp.position.set(p.x, gy, p.z); grp.rotation.y = Y;
  const metal = dfxMeshMat(null, "norm", 0x2a3038, 0.95, false), hot = dfxMeshMat(null, "add", 0xff8a2a, 0.95, false), band = dfxMeshMat(null, "add", 0xffc070, 0.95, false);
  b4Mesh(G.sph, metal, 0.14, 0.17, 0.14, 0, 0.16, 0, grp); b4Mesh(G.cyl, band, 0.145, 0.035, 0.145, 0, 0.16, 0, grp); b4Mesh(G.cone, metal, 0.06, 0.16, 0.06, 0.11, 0.22, 0, grp, 0, 0, -0.8); b4Mesh(G.sph, hot, 0.045, 0.045, 0.045, 0, 0.36, 0, grp);
  scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + 0.5, p.z); fx.objs.push(grp); fx.centerObj = grp; fx.cy = gy + 0.5;
  const gd = dfxLayer(fx, "scorch1", "norm", "ground", 26, false), rl = dfxLayer(fx, "light1", "add", "ground", 60, false), arcG = dfxLayer(fx, "arc2", "add", "ground", 30, false), fl = dfxLayer(fx, "vapor3", "add", "bill", 110, true), tw = dfxLayer(fx, "magic5", "add", "bill", 70, true), sp = dfxLayer(fx, "spark4", "add", "bill", 56, true), spk = dfxLayer(fx, "spark1", "add", "bill", 56, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 44, true), bm = dfxBeamLayer(fx, "trace1", "add", 12, false), st = dfxLayer(fx, "star3", "add", "bill", 14, false);
  // Burn line: scorch strip, glowing core, arcs and initial flash.
  for (let i = 0; i < 10; i++) { const off = (i / 9 - 0.5) * len, oz = (dfxRnd(i * 2.7) - 0.5) * R * 0.35; dfxGroundAdd(gd, p.x + ux * off + sx * oz, gy + 0.045, p.z + uz * off + sz * oz, T0 + 0.04 + i * 0.015, TTL, R * 0.7, R * 1.15, 0.05, 0.03, 0.02, 0.65, 0.1, 0.25, 0, dfxRnd(i * 5) * 6.3);
    dfxGroundAdd(rl, p.x + ux * off + sx * oz, gy + 0.055, p.z + uz * off + sz * oz, T0 + 0.05 + i * 0.02, TTL * 0.92, R * 0.5, R * 0.9, 1.0, 0.46, 0.14, 0.55, 0.05, 0.3, 0, 0); }
  for (let j = -1; j <= 1; j++) { const oz = j * R * 0.2; dfxGroundAdd(arcG, p.x + sx * oz, gy + 0.066, p.z + sz * oz, T0 + 0.06, TTL * 0.9, 0.3, R * 1.0, 1.0, 0.66, 0.26, 0.6, 0.12, 0.35, 0, 0); }
  for (let j = -1; j <= 1; j++) { const oz = j * R * 0.28; dfxBeamAdd(bm, p.x - ux * len * 0.5 + sx * oz, gy + 0.075, p.z - uz * len * 0.5 + sz * oz, p.x + ux * len * 0.5 + sx * oz, gy + 0.075, p.z + uz * len * 0.5 + sz * oz, T0 + 0.06, TTL * 0.92, j === 0 ? 0.5 : 0.26, j === 0 ? 0.85 : 0.55, 1.0, j === 0 ? 0.82 : 0.55, j === 0 ? 0.42 : 0.2, 1.8, 0.22, 26, 0.08, 0.35); }
  dfxCard(st, p.x + ux * len * 0.5, gy + 0.55, p.z + uz * len * 0.5, 0, 0, 0, T0 + 0.05, 0.4, 0.8, 3.0, 1.0, 0.8, 0.4, 0.95, 0, 1.6, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxCard(tw, p.x + ux * len * 0.5, gy + 0.5, p.z + uz * len * 0.5, 0, 0.2, 0, T0 + 0.06, 0.5, 1.0, 2.8, 1.0, 0.5, 0.16, 0.6, 0, 1.3, 0, 0.08, 0.45, 0.45, 1, 1);
  // Static first flames across the line then dynamic burning.
  for (let i = 0; i < 14; i++) { const t = (i + 0.5) / 14, off = (t - 0.5) * len, oz = (dfxRnd(i * 3.3) - 0.5) * R * 0.7; const bx = p.x + ux * off + sx * oz, bz = p.z + uz * off + sz * oz, h = 0.9 + dfxRnd(i + 5) * 1.0;
    dfxCard(fl, bx, gy + 0.25, bz, (dfxRnd(i + 2) - 0.5) * 0.3, h, (dfxRnd(i + 3) - 0.5) * 0.3, T0 + 0.08 + t * 0.32, 0.5, 0.42, 1.15, 1.0, 0.58, 0.2, 0.85, dfxRnd(i * 7) * 6.3, 1.8, 0, 0.06, 0.4, 0.45, 1, 1.5);
    dfxCard(tw, bx, gy + 0.3, bz, 0, h * 0.8, 0, T0 + 0.1 + t * 0.32, 0.42, 0.42, 0.9, 1.0, 0.86, 0.46, 0.72, 0, 1.5, 0, 0.08, 0.4, 0.45, 1, 1.3);
    for (let q = 0; q < 2; q++) dfxCard(sp, bx + (dfxRnd(i + q * 5) - 0.5) * 0.5, gy + 0.4, bz + (dfxRnd(i + q * 7 + 2) - 0.5) * 0.5, (dfxRnd(i + q * 3) - 0.5) * 0.7, 1.4 + dfxRnd(i + q) * 1.6, (dfxRnd(i + q * 11) - 0.5) * 0.7, T0 + 0.1 + t * 0.3 + q * 0.05, 0.7, 0.15, 0.04, 1.0, 0.64, 0.26, 0.92, 0, 3.8, 3, 0.05, 0.45, 0.45, 1, 1); }
  fx._ne = 0; fx._ns = 0;
  fx.tick = function (dt, age) { const s = dfxU.value, alive = Math.min(1, age / 0.25) * Math.min(1, (TTL - age) / 0.7); if (alive <= 0) return;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035; for (let k = 0; k < 3; k++) { const t = dfxRnd(age * 7 + k * 3.1), off = (t - 0.5) * len, oz = (dfxRnd(age * 11 + k * 5) - 0.5) * R * 0.75, bx = p.x + ux * off + sx * oz, bz = p.z + uz * off + sz * oz, h = 0.7 + dfxRnd(age * 13 + k) * 0.8, s0 = 0.34 + dfxRnd(age * 17 + k) * 0.22;
        dfxCardEmit(fl, bx, gy + 0.16, bz, (dfxRnd(age * 19 + k) - 0.5) * 0.25, h, (dfxRnd(age * 23 + k) - 0.5) * 0.25, s, 0.42, s0, s0 * 1.5, 1.0, 0.56 + dfxRnd(age * 29 + k) * 0.1, 0.2, 0.8 * alive, dfxRnd(age * 31 + k) * 6.3, 1.8, 0, 0.08, 0.45, 0.45, 1, 1.4);
        if (k < 2) dfxCardEmit(tw, bx, gy + 0.2 + h * 0.35, bz, 0, h * 0.65, 0, s, 0.36, s0 * 0.7, s0 * 0.9, 1.0, 0.82, 0.42, 0.6 * alive, 0, 1.5, 0, 0.1, 0.45, 0.45, 1, 1.2);
        if (k === 0) dfxCardEmit(sm, bx, gy + 0.45 + h * 0.4, bz, (dfxRnd(age * 37 + k) - 0.5) * 0.3, 0.55, (dfxRnd(age * 41 + k) - 0.5) * 0.3, s, 0.85, 0.36, 0.95, 0.2, 0.18, 0.16, 0.42 * alive, dfxRnd(age * 43 + k) * 6.3, 1.1, 0, 0.12, 0.55, 0.4, 1, 1); } }
      fx._ns -= dt; if (fx._ns <= 0) { fx._ns = 0.03; for (let k = 0; k < 2; k++) { const t = dfxRnd(age * 47 + k * 3.1), off = (t - 0.5) * len, oz = (dfxRnd(age * 53 + k * 5) - 0.5) * R * 0.7; dfxCardEmit(k ? sp : spk, p.x + ux * off + sx * oz, gy + 0.35, p.z + uz * off + sz * oz, (dfxRnd(age * 59 + k) - 0.5) * 0.6, 1.3 + dfxRnd(age * 61 + k) * 1.4, (dfxRnd(age * 67 + k) - 0.5) * 0.6, s, 0.6, 0.14, 0.04, 1.0, 0.62, 0.24, 0.85 * alive, 0, 3.8, 3, 0.05, 0.45, 0.45, 1, 1); } } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Sky Smoke: dense dark smoke dome dropped from the sky with a falling column.
function brxSkySmoke(p, r, life) { try {
  p = dfxPP(p); const R = r || 4.6, TTL = Math.max(3, life || 18), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy + 24, p.z);
  const domeM = dfxMeshMat(null, "norm", 0x3b414c, 0.26, false), coreM = dfxMeshMat(null, "norm", 0x2c333d, 0.22, false), rimM = dfxMeshMat(null, "add", 0x7a8494, 0.14, false);
  const dome = b4Mesh(G.sph, domeM, R, R * 0.86, R, 0, 0, 0, grp); dome.renderOrder = 4;
  b4Mesh(G.sph, coreM, R * 0.82, R * 0.7, R * 0.82, 0, -0.05, 0, grp).renderOrder = 3;
  b4Mesh(G.tor, rimM, R * 0.85, R * 0.85, R * 0.85, 0, -R * 0.5, 0, grp, Math.PI / 2, 0, 0);
  scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + R * 0.8, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 56, false), dk = dfxLayer(fx, "vapor3", "norm", "bill", 56, false), rl = dfxLayer(fx, "light1", "add", "ground", 16, false), col = dfxLayer(fx, "vapor2", "norm", "bill", 44, false), rl2 = dfxLayer(fx, "arc2", "add", "ground", 14, false);
  // Falling column puffs during the drop.
  for (let i = 0; i < 12; i++) { const h = 3 + i * 1.9, a = dfxRnd(i * 2.3) * 6.3, rr = R * 0.18 * dfxRnd(i + 4); dfxCard(col, p.x + Math.cos(a) * rr, gy + 24 - h * 0.72, p.z + Math.sin(a) * rr, 0, -16, 0, T0 + 0.04 + i * 0.032, 0.42, 0.8, 1.7, 0.26, 0.28, 0.32, 0.42, dfxRnd(i * 5) * 6.3, 0.8, 0, 0.1, 0.4, 0.5, 1, 1); }
  // Dense shell puffs at final position.
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.3 + dfxRnd(i * 1.7) * 0.2, ph = -0.45 + (i % 5) * 0.23, rr = R * (0.82 + 0.18 * dfxRnd(i + 3)), yy = gy + R * 0.8 + Math.sin(ph * 1.6) * R * 0.62, rad = Math.abs(Math.cos(ph * 1.6)) * rr + 0.4;
    dfxCard(i % 2 ? sm : dk, p.x + Math.cos(a) * rad, yy, p.z + Math.sin(a) * rad, Math.cos(a) * 0.25, 0.12, Math.sin(a) * 0.25, T0 + 0.48 + i * 0.008, TTL - 0.6, 2.0, 3.4, i % 2 ? 0.32 : 0.28, i % 2 ? 0.35 : 0.3, i % 2 ? 0.4 : 0.36, 0.68, dfxRnd(i * 3) * 6.3, 0.5, 0, 0.2, 0.45, 0.25, 1, 1); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3, rr = R * 0.95; dfxCard(dk, p.x + Math.cos(a) * rr, gy + 0.6, p.z + Math.sin(a) * rr, Math.cos(a) * 0.35, 0.15, Math.sin(a) * 0.35, T0 + 0.5 + i * 0.01, TTL - 0.7, 1.4, 2.4, 0.27, 0.3, 0.34, 0.62, dfxRnd(i * 5) * 6.3, 0.5, 0, 0.18, 0.5, 0.25, 1, 1); }
  dfxGroundAdd(rl, p.x, gy + 0.05, p.z, T0 + 0.46, 1.0, R * 0.4, R * 1.6, 0.3, 0.34, 0.4, 0.55, 0.06, 0.5, 0, 0);
  dfxGroundAdd(rl2, p.x, gy + 0.062, p.z, T0 + 0.48, 0.85, R * 0.3, R * 1.5, 0.46, 0.5, 0.58, 0.55, 0.08, 0.45, 0, 0);
  fx.tick = function (dt, age) { const baseY = gy + R * 0.8; const t = Math.min(1, age / 0.55), e = 1 - Math.pow(1 - t, 3); const drop = Math.max(0, 1 - age / 0.58); const fall = 20 + R * 1.4; grp.position.y = baseY + (1 - e) * fall; const sc = 0.35 + 0.65 * e; grp.scale.set(sc, sc, sc); grp.rotation.y += dt * 0.05; const out = Math.min(1, Math.max(0, (age - (TTL - 1.6)) / 1.4)); grp.visible = out < 0.95; grp.scale.multiplyScalar(1 + out * 0.18); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Orbital Strike: sky beam onto a burning circle with scorched ground and rising embers.
function brxOrbitalStrike(p, r, opts) { try {
  p = dfxPP(p); const O = opts || {}, R = r || 6, delay = O.delay !== undefined ? O.delay : 1.1, burn = O.life || 2.2, TTL = delay + burn + 1.6, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const fx = dfxNew(TTL, p.x, gy + 1.2, p.z);
  const rl = dfxLayer(fx, "light1", "add", "ground", 70, false), garc = dfxLayer(fx, "arc2", "add", "ground", 44, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 10, false), bm = dfxBeamLayer(fx, "trace1", "add", 18, false), bm2 = dfxBeamLayer(fx, "magic5", "add", 12, false), fl = dfxLayer(fx, "vapor3", "add", "bill", 100, true), tw = dfxLayer(fx, "magic5", "add", "bill", 64, true), sp = dfxLayer(fx, "spark1", "add", "bill", 64, true), sp4 = dfxLayer(fx, "spark4", "add", "bill", 48, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 48, true), st = dfxLayer(fx, "star3", "add", "bill", 18, false), flr = dfxLayer(fx, "flare1", "add", "bill", 12, false);
  // Targeting guide before impact.
  dfxGroundAdd(rl, p.x, gy + 0.05, p.z, T0, delay + burn, 0.6, R * 2, 1.0, 0.3, 0.12, 0.45, 0.1, 0.3, 0, 0);
  dfxGroundAdd(garc, p.x, gy + 0.062, p.z, T0, delay + burn, R * 0.7, R * 2, 1.0, 0.42, 0.18, 0.6, 0.25, 0.3, 0, 0);
  dfxBeamAdd(bm, p.x, gy + 45, p.z, p.x, gy + 0.1, p.z, T0, delay, 0.24, 0.5, 1.0, 0.34, 0.18, 2.8, 0.02, 22, 0.08, 0.35);
  // Main strike beam.
  const Ti = T0 + delay;
  dfxBeamAdd(bm, p.x, gy + 55, p.z, p.x, gy + 0.05, p.z, Ti, burn, 4.8, 0.82, 1.0, 0.42, 0.14, 2.6, 0.04, 20, 0.04, 0.4);
  dfxBeamAdd(bm2, p.x, gy + 55, p.z, p.x, gy + 0.05, p.z, Ti, burn, 2.1, 0.95, 1.0, 0.86, 0.56, 2.2, 0.03, 22, 0.03, 0.4);
  dfxBeamAdd(bm2, p.x, gy + 55, p.z, p.x, gy + 0.05, p.z, Ti + 0.02, burn * 0.85, 0.8, 1.0, 1.0, 0.98, 0.9, 2.0, 0.02, 26, 0.03, 0.45);
  dfxGroundAdd(sc, p.x, gy + 0.045, p.z, Ti + 0.03, TTL - delay, R * 0.7, R * 1.25, 0.03, 0.02, 0.02, 0.82, 0.06, 0.25, 0, 0);
  for (let k = 0; k < 4; k++) { const b = Ti + k * (burn * 0.24);
    dfxGroundAdd(rl, p.x, gy + 0.058, p.z, b, 0.95, 0.6, R * (1.5 + k * 0.22), 1.0, 0.46, 0.14, 0.8 - k * 0.12, 0.05, 0.5, 0, 0);
    dfxGroundAdd(garc, p.x, gy + 0.07, p.z, b + 0.02, 0.8, 0.5, R * (1.62 + k * 0.22), 1.0, 0.68, 0.28, 0.75 - k * 0.1, 0.06, 0.45, 0, 0); }
  dfxCard(flr, p.x, gy + 0.8, p.z, 0, 0, 0, Ti, 0.55, 1.6, 7.5, 1.0, 0.6, 0.26, 0.95, 0, 1.4, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxCard(st, p.x, gy + 0.8, p.z, 0, 0, 0, Ti + 0.01, 0.48, 1.4, 6.4, 1.0, 0.92, 0.7, 0.92, 0, 2.2, 0, 0.04, 0.3, 0.45, 1, 1);
  dfxCard(tw, p.x, gy + 1.0, p.z, 0, 0.2, 0, Ti + 0.02, 0.65, 1.6, 5.8, 1.0, 0.48, 0.16, 0.62, 0, 1.6, 0, 0.08, 0.45, 0.45, 1, 1);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.3 + 0.2, rr = R * (0.3 + dfxRnd(i + 3) * 0.65) * 2.0; dfxCard(sp, p.x + Math.cos(a) * 0.4, gy + 0.5, p.z + Math.sin(a) * 0.4, Math.cos(a) * rr, 3.0 + dfxRnd(i) * 5.0, Math.sin(a) * rr, Ti + 0.01 + i * 0.005, 0.8, 0.24, 0.05, 1.0, 0.6, 0.24, 0.95, a, 5.0, 7, 0.04, 0.4, 0.45, 1, 1);
    if (i % 2 === 0) dfxCard(sp4, p.x + Math.cos(a) * 0.3, gy + 0.4, p.z + Math.sin(a) * 0.3, Math.cos(a) * rr * 0.7, 2.0 + dfxRnd(i + 5) * 2.4, Math.sin(a) * rr * 0.7, Ti + 0.02, 0.65, 0.16, 0.045, 1.0, 0.68, 0.3, 0.9, a, 4.2, 6, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3, rr = R * (0.25 + dfxRnd(i + 2) * 0.45); dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.5 + dfxRnd(i + 4) * 0.5, p.z + Math.sin(a) * rr, Math.cos(a) * 1.0, 1.3 + dfxRnd(i) * 0.9, Math.sin(a) * 1.0, Ti + 0.06 + i * 0.015, 1.6, 0.7, 2.0, 0.24, 0.22, 0.2, 0.5, dfxRnd(i * 5) * 6.3, 1.0, 0, 0.1, 0.55, 0.4, 1, 1); }
  fx._ne = 0; fx._nf = 0; fx.tick = function (dt, age) { const s = dfxU.value, on = age > delay - 0.05 ? Math.min(1, (age - delay + 0.05) / 0.15) * Math.min(1, Math.max(0, (delay + burn + 0.5 - age) / 0.7)) : 0; if (on <= 0) return;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035; for (let k = 0; k < 3; k++) { const a = dfxRnd(age * 7 + k * 3.1) * 6.3, rr = R * (0.08 + dfxRnd(age * 11 + k * 5) * 0.62), h = 0.8 + dfxRnd(age * 13 + k) * 1.1, bx = p.x + Math.cos(a) * rr, bz = p.z + Math.sin(a) * rr, s0 = 0.36 + dfxRnd(age * 17 + k) * 0.26;
        dfxCardEmit(fl, bx, gy + 0.14, bz, Math.cos(a) * 0.25, h, Math.sin(a) * 0.25, s, 0.45, s0, s0 * 1.5, 1.0, 0.5 + dfxRnd(age * 19 + k) * 0.16, 0.16, 0.8 * on, dfxRnd(age * 23 + k) * 6.3, 1.8, 0, 0.08, 0.45, 0.45, 1, 1.4);
        if (k < 2) dfxCardEmit(tw, bx, gy + 0.2 + h * 0.4, bz, 0, h * 0.7, 0, s, 0.36, s0 * 0.72, s0 * 0.9, 1.0, 0.8, 0.4, 0.62 * on, 0, 1.5, 0, 0.1, 0.45, 0.45, 1, 1.2);
        if (k === 0) dfxCardEmit(sm, bx, gy + 0.55 + h * 0.5, bz, Math.cos(a) * 0.4, 0.8, Math.sin(a) * 0.4, s, 1.0, 0.45, 1.3, 0.22, 0.2, 0.18, 0.42 * on, dfxRnd(age * 29 + k) * 6.3, 1.1, 0, 0.12, 0.55, 0.4, 1, 1); } }
      fx._nf -= dt; if (fx._nf <= 0) { fx._nf = 0.038; for (let k = 0; k < 3; k++) { const a = dfxRnd(age * 31 + k * 3.1) * 6.3, rr = R * (0.1 + dfxRnd(age * 37 + k * 5) * 0.8), bx = p.x + Math.cos(a) * rr, bz = p.z + Math.sin(a) * rr; dfxCardEmit(k ? sp : sp4, bx, gy + 0.25, bz, Math.cos(a) * 0.4, 1.6 + dfxRnd(age * 41 + k) * 2.0, Math.sin(a) * 0.4, s, 0.7, 0.16, 0.045, 1.0, 0.6 + dfxRnd(age * 43 + k) * 0.2, 0.24, 0.9 * on, 0, 3.6, 2, 0.05, 0.45, 0.45, 1, 1); } } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// ---------- End/reset wrappers for dfx handles ----------
function b4EndH(handle, live) { if (handle && handle.fx && handle.fx.__dfx) return dfxEnd(handle); if (!handle || !handle.fx) return; const i = live ? live.indexOf(handle.fx) : -1; if (i >= 0) live.splice(i, 1); try { if (handle.fx.done) handle.fx.done(); } catch (e) {} }
function b4ResetLive(live) { try { if (live && live.length) { while (live.length) { const fx = live.shift(); try { if (fx && fx.done) fx.done(); } catch (e) {} } } } catch (e) {} }
function fdxEnd(h) { return b4EndH(h, typeof fdxLive !== "undefined" ? fdxLive : null); }
function fdxReset() { b4ResetLive(typeof fdxLive !== "undefined" ? fdxLive : null); }
function gkxEnd(h) { if (typeof gkxVeil === "function") { try { gkxVeil(false); } catch (e) {} } return b4EndH(h, typeof gkxLive !== "undefined" ? gkxLive : null); }
function gkxReset() { if (typeof gkxVeil === "function") { try { gkxVeil(false); } catch (e) {} } b4ResetLive(typeof gkxLive !== "undefined" ? gkxLive : null); }
function brxEnd(h) { return b4EndH(h, typeof brxLive !== "undefined" ? brxLive : null); }
function brxReset() { b4ResetLive(typeof brxLive !== "undefined" ? brxLive : null); }
// ---------- SOVA + BREACH FIXES (override earlier visuals in this insert) ----------
// Sova Owl Drone: small round hovering drone, spherical hull with two round ducted fans (no box body, no bar rotors).
function svxOwlLaunch(p, d) { try {
  const P = dfxPP(p), D = dfxPP(d), dl = Math.hypot(D.x, D.y, D.z) || 1, dx = D.x / dl, dy = D.y / dl, dz = D.z / dl, T0 = dfxU.value;
  const gy = dfxGY(P.x, P.z, P.y - 1.4), start = { x: P.x + dx * 2.2, y: P.y - 0.15, z: P.z + dz * 2.2 };
  const G = ifxGeos(), grp = new THREE.Group(); grp.position.set(start.x, start.y, start.z); grp.rotation.y = Math.atan2(dx, dz);
  const hull = dfxMeshMat(null, "norm", 0x5d7388, 0.96, false), hullD = dfxMeshMat(null, "norm", 0x1c2c40, 0.96, false), trim = dfxMeshMat(null, "norm", 0xd6e4ee, 0.95, false), lens = dfxMeshMat(null, "add", 0x8fe6ff, 0.95, false), lensD = dfxMeshMat(null, "add", 0xff6a4a, 0.95, false), fanM = dfxMeshMat(null, "add", 0x9fe8ff, 0.55, false), duct = dfxMeshMat(null, "norm", 0x2d4058, 0.95, false);
  // Round body: central sphere + top cap + belly + collar ring.
  b4Mesh(G.sph, hull, 0.3, 0.25, 0.34, 0, 0, 0, grp);
  b4Mesh(G.sph, hullD, 0.25, 0.12, 0.28, 0, -0.13, 0, grp);
  b4Mesh(G.sph, trim, 0.2, 0.1, 0.2, 0, 0.19, 0.02, grp);
  b4Mesh(G.tor, trim, 0.24, 0.24, 0.24, 0, 0.02, 0, grp, Math.PI / 2, 0, 0);
  // Front round camera eye.
  b4Mesh(G.sph, hullD, 0.14, 0.14, 0.1, 0, 0.01, 0.31, grp);
  b4Mesh(G.sph, lens, 0.085, 0.085, 0.06, 0, 0.01, 0.37, grp);
  b4Mesh(G.sph, lensD, 0.035, 0.035, 0.03, 0.015, 0.03, 0.42, grp);
  b4Mesh(G.cyl, trim, 0.022, 0.16, 0.022, 0.19, 0.22, -0.12, grp, 0.2, 0, -0.45);
  b4Mesh(G.sph, lens, 0.03, 0.03, 0.03, 0.23, 0.33, -0.12, grp);
  // Rear round thruster + small curved fin cones.
  b4Mesh(G.sph, hullD, 0.13, 0.13, 0.16, 0, 0, -0.34, grp);
  b4Mesh(G.sph, lens, 0.07, 0.07, 0.05, 0, 0, -0.49, grp);
  b4Mesh(G.cone, trim, 0.09, 0.3, 0.06, 0, 0.16, -0.36, grp, -0.85, 0, 0);
  b4Mesh(G.cone, trim, 0.07, 0.22, 0.05, 0.24, 0.04, -0.22, grp, -0.4, 0, -0.9);
  b4Mesh(G.cone, trim, 0.07, 0.22, 0.05, -0.24, 0.04, -0.22, grp, -0.4, 0, 0.9);
  // Two round ducted fans: torus shroud with 3 curved fan blades each (no bar rotors).
  const fans = [];
  for (let s = -1; s <= 1; s += 2) {
    const fan = new THREE.Group(); fan.position.set(s * 0.43, 0.03, 0);
    b4Mesh(G.sph, duct, 0.14, 0.1, 0.14, 0, 0, 0, fan);
    b4Mesh(G.tor, trim, 0.19, 0.19, 0.19, 0, 0.08, 0, fan, Math.PI / 2, 0, 0);
    b4Mesh(G.cyl, hullD, 0.07, 0.14, 0.07, 0, -0.04, 0, fan);
    const spin = new THREE.Group(); spin.position.set(0, 0.1, 0);
    for (let b = 0; b < 3; b++) { const blade = b4Mesh(G.cone, fanM, 0.055, 0.15, 0.03, Math.cos(b * 2.09) * 0.08, 0, Math.sin(b * 2.09) * 0.08, spin, 0.35, -b * 2.09, 0); }
    b4Mesh(G.sph, hullD, 0.03, 0.025, 0.03, 0, 0.02, 0, spin);
    fan.add(spin); fans.push(spin); grp.add(fan);
  }
  // Small teal dart slung below the round hull.
  const dart = new THREE.Group();
  b4Mesh(G.cyl, dfxMeshMat(null, "add", 0x6fd4ff, 0.95, false), 0.018, 0.26, 0.018, 0, 0, 0, dart, Math.PI / 2, 0, 0);
  b4Mesh(G.cone, dfxMeshMat(null, "add", 0xd9f7ff, 1, false), 0.04, 0.12, 0.04, 0, 0, 0.17, dart, Math.PI / 2, 0, 0);
  b4Mesh(G.cone, dfxMeshMat(null, "add", 0x6fd4ff, 0.95, false), 0.06, 0.12, 0.02, 0, 0, -0.15, dart, -Math.PI / 2, 0, 0);
  dart.position.set(0, -0.26, 0.06); grp.add(dart);
  scene.add(grp);
  const fx = dfxNew(5.2, start.x, start.y, start.z); fx.objs.push(grp); fx.centerObj = grp;
  const gl = dfxLayer(fx, "magic5", "add", "bill", 30, true), tr = dfxLayer(fx, "magic5", "add", "bill", 20, false), sp = dfxLayer(fx, "star3", "add", "bill", 10, false), fl = dfxLayer(fx, "flare1", "add", "bill", 6, false), rp = dfxLayer(fx, "arc2", "add", "ground", 26, false), gr = dfxLayer(fx, "light1", "add", "ground", 22, false), spk = dfxLayer(fx, "spark4", "add", "bill", 24, false), bm = dfxBeamLayer(fx, "trace1", "add", 8, false);
  dfxCard(fl, start.x, start.y, start.z, 0, 0, 0, T0, 0.45, 0.9, 2.2, 0.55, 0.85, 1.0, 0.85, 0, 1.4, 0, 0.05, 0.4, 0.45, 1, 1);
  dfxCard(sp, start.x, start.y, start.z, 0, 0, 0, T0 + 0.01, 0.4, 0.7, 1.6, 0.72, 0.9, 1.0, 0.85, 0, 1.8, 0, 0.05, 0.35, 0.45, 1, 1);
  for (let k = 0; k < 2; k++) { const b = T0 + 1.15 + k * 1.0, R = 3.5 + k * 1.4;
    dfxGroundAdd(rp, start.x, gy + 0.06, start.z, b, 0.9, 0.4, R, 1.0, 0.26, 0.14, 0.9, 0.08, 0.6, 0, 0);
    dfxGroundAdd(gr, start.x, gy + 0.05, start.z, b, 0.8, 0.8, R * 1.2, 1.0, 0.25, 0.12, 0.5, 0.08, 0.6, 0, 0);
    dfxBeamAdd(bm, start.x - dx * R, gy + 0.06, start.z - dz * R, start.x + dx * R, gy + 0.06, start.z + dz * R, b + 0.02, 0.35, 0.2, 0.55, 1.0, 0.34, 0.2, 1.4, 0.02, 24, 0.06, 0.45);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3; dfxCard(spk, start.x + Math.cos(a) * 0.3, gy + 0.3, start.z + Math.sin(a) * 0.3, Math.cos(a) * R * 0.9, 0.4, Math.sin(a) * R * 0.9, b + 0.01, 0.7, 0.16, 0.06, 1.0, 0.3, 0.18, 0.9, a, 3.2, 0, 0.05, 0.4, 0.4, 1, 1); }
  }
  let fired = false, rotorT = 0;
  fx.tick = function (dt, age) {
    grp.position.y = start.y + Math.sin(age * 2.8) * 0.08; grp.position.x = start.x + dx * Math.min(0.8, age * 0.35); grp.position.z = start.z + dz * Math.min(0.8, age * 0.35); grp.rotation.z = Math.sin(age * 2.2) * 0.06;
    for (let i = 0; i < fans.length; i++) fans[i].rotation.y += dt * 28;
    const s = dfxU.value;
    if (!fired && age > 1.1) { fired = true; dart.visible = false; for (let i = 0; i < 14; i++) { const k = i / 14, b = T0 + 1.12 + k * 0.35; dfxCard(tr, grp.position.x + dx * (k * 6), grp.position.y - 0.2 + dy * (k * 6) + 0.15, grp.position.z + dz * (k * 6), 0, 0, 0, b, 0.34, 0.18, 0.42, 0.55, 0.86, 1.0, 0.85, 0, 2.4, 0, 0.05, 0.35, 0.45, 1, 1); } }
    rotorT -= dt; if (rotorT <= 0) { rotorT = 0.08; dfxCardEmit(gl, grp.position.x + (dfxRnd(age * 5) - 0.5) * 0.35, grp.position.y - 0.15, grp.position.z + (dfxRnd(age * 7) - 0.5) * 0.35, 0, -0.4, 0, s, 0.35, 0.25, 0.55, 0.38, 0.72, 1.0, 0.45, 0, 1.8, 0, 0.1, 0.5, 0.45, 1, 1.2); }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Shared jagged crack strip geometry (cached, no per-frame geometry work).
function ifxCrackStrip() {
  return dfxGeom("ifxCrackStrip", function () {
    const N = 34, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const x = i / N, z = (dfxRnd(i * 7.3 + 1.7) - 0.5) * 0.85, w = 0.028 + 0.05 * dfxRnd(i * 3.1 + 0.4);
      pos.push(x, 0, z - w, x, 0, z + w);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.userData.shared = 1; return g;
  });
}
function ifxCrackMat(hot) { return hot ? dfxMeshMat(null, "add", 0xffe0a4, 0.96, false) : dfxMeshMat(null, "norm", 0x180c07, 0.82, false); }

// Aftershock: rolling wall of orange-white light (three advancing rows), hard ground light line, no fireball.
function a18AfterBoom(x, y, z, yaw) { try {
  const X = x, Z = z, gy = dfxGY(X, Z, Number.isFinite(y) ? y - 1 : 0), Y = yaw || 0, T0 = dfxU.value, fx = dfxNew(1.35, X, gy + 1.0, Z);
  const ux = Math.sin(Y), uz = Math.cos(Y), sx = -uz, sz = ux;
  const wallA = dfxLayer(fx, "magic5", "add", "bill", 64, false), wallB = dfxLayer(fx, "vapor3", "add", "bill", 44, false), core = dfxLayer(fx, "star3", "add", "bill", 26, false), flr = dfxLayer(fx, "flare1", "add", "bill", 10, false), ar = dfxLayer(fx, "arc1", "add", "bill", 20, false), sp = dfxLayer(fx, "spark1", "add", "bill", 44, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), gr = dfxLayer(fx, "light1", "add", "ground", 20, false), garc = dfxLayer(fx, "arc2", "add", "ground", 14, false), bm = dfxBeamLayer(fx, "trace1", "add", 12, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 6, false);
  const W = 5.2;
  // Hard bright line across the front of the wave on the ground.
  dfxBeamAdd(bm, X - sx * W * 0.52, gy + 0.08, Z - sz * W * 0.52, X + sx * W * 0.52, gy + 0.08, Z + sz * W * 0.52, T0, 0.95, 0.6, 0.95, 1.0, 0.86, 0.52, 1.2, 0.015, 30, 0.04, 0.45);
  dfxBeamAdd(bm, X - sx * W * 0.44, gy + 0.065, Z - sz * W * 0.44, X + sx * W * 0.44, gy + 0.065, Z + sz * W * 0.44, T0 + 0.03, 0.85, 0.26, 0.85, 1.0, 0.62, 0.26, 1.5, 0.015, 34, 0.04, 0.5);
  dfxGroundAdd(gr, X, gy + 0.055, Z, T0 + 0.02, 0.95, 1.0, 3.2, 1.0, 0.52, 0.18, 0.55, 0.06, 0.45, 0, 0);
  dfxGroundAdd(sc, X, gy + 0.04, Z, T0 + 0.08, 1.25, 1.4, 2.8, 0.04, 0.03, 0.02, 0.55, 0.08, 0.45, 0, 0);
  // Three advancing wall rows so it reads as a rolling wall of light, not a fireball.
  for (let row = 0; row < 3; row++) {
    const fb = T0 + row * 0.09, fw = row * 0.85, amp = 1 - row * 0.12, rX = X + ux * fw, rZ = Z + uz * fw;
    for (let i = 0; i < 11; i++) { const t = i / 10, off = (t - 0.5) * W, edge = 1 - Math.pow(Math.abs(t - 0.5) * 2, 2.2), h = 0.5 + edge * 2.15 * amp, bx = rX + sx * off, bz = rZ + sz * off, b = fb + Math.abs(t - 0.5) * 0.16;
      // tall thin billboard cards form the vertical curtain of light
      dfxCard(wallA, bx, gy + h * 0.48, bz, -ux * 0.28, 0.1, -uz * 0.28, b, 0.62, 0.55 + edge * 0.5, 1.25 + edge * 0.45, 1.0, 0.62 + edge * 0.18, 0.26 + edge * 0.16, 0.8, 0, 0.4, 0, 0.05, 0.4, 0.45, 0.5, 1.75);
      if (i % 2 === 0) dfxCard(core, bx, gy + h * 0.5, bz, -ux * 0.2, 0.12, -uz * 0.2, b + 0.02, 0.42, 0.32 + edge * 0.32, 0.62 + edge * 0.32, 1.0, 0.92, 0.68, 0.95, dfxRnd(i * 3) * 6.3, 1.4, 0, 0.05, 0.35, 0.45, 0.5, 1.15);
      if (i % 2 === 1) dfxCard(wallB, bx, gy + 0.45 + edge * 0.5, bz - ux * 0.25, -ux * 0.5, 0.25, -uz * 0.5, b + 0.03, 0.72, 0.65, 1.35, 1.0, 0.46, 0.15, 0.5, dfxRnd(i * 5) * 6.3, 1.1, 0, 0.1, 0.5, 0.4, 0.8, 1.35);
      if (i % 3 === 0) dfxCard(sm, bx - ux * 0.55, gy + 0.45, bz - uz * 0.55, -ux * 0.7, 0.7, -uz * 0.7, b + 0.05, 0.8, 0.65, 1.25, 0.5, 0.36, 0.24, 0.35, dfxRnd(i * 7) * 6.3, 1.0, 0, 0.12, 0.55, 0.4, 1, 1);
      if (i % 2 === 0) dfxCard(ar, bx, gy + h * 0.72, bz, -ux * 0.5, 0.25, -uz * 0.5, b + 0.01, 0.42, 0.34, 0.62, 1.0, 0.86, 0.52, 0.85, dfxRnd(i * 3 + row) * 6.3, 2.2, 0, 0.05, 0.4, 0.45, 0.7, 1.35);
    }
    if (row === 0) dfxCard(flr, X, gy + 1.05, Z, 0, 0, 0, T0, 0.4, 1.0, 2.6, 1.0, 0.82, 0.46, 0.85, 0, 1.2, 0, 0.04, 0.35, 0.45, 0.62, 1.4);
  }
  for (let i = 0; i < 14; i++) { const t = dfxRnd(i * 3.7 + 2) - 0.5, off = t * W * 0.9; dfxCard(sp, X + sx * off, gy + 0.25, Z + sz * off, ux * (0.6 + dfxRnd(i) * 1.4) + sx * t * 0.4, 1.8 + dfxRnd(i + 4) * 2.4, uz * (0.6 + dfxRnd(i) * 1.4) + sz * t * 0.4, T0 + dfxRnd(i + 9) * 0.22, 0.55, 0.2, 0.05, 1.0, 0.66, 0.28, 0.95, 0, 4.2, 6, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 10; i++) { const t = dfxRnd(i * 5.1 + 3) - 0.5, off = t * W * 0.9; dfxCard(ar, X + sx * off, gy + 0.3, Z + sz * off, ux * 1.2, 0.7 + dfxRnd(i) * 1.0, uz * 1.2, T0 + 0.04 + i * 0.01, 0.4, 0.3, 0.58, 1.0, 0.72, 0.3, 0.8, dfxRnd(i) * 6.3, 2.8, 0, 0.05, 0.4, 0.45, 0.6, 1.4); }
  dfxGroundAdd(garc, X, gy + 0.068, Z, T0 + 0.03, 0.8, 0.8, 5.4, 1.0, 0.62, 0.24, 0.7, 0.06, 0.45, 0, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Fault Line: one hard jagged crack line torn through the ground with thin white-orange core and small branches.
function a18FaultVis(px, pz, fx, fz, nr, L, w) { try {
  const dl = Math.hypot(fx, fz) || 1, ux = fx / dl, uz = fz / dl, start = Math.max(0, nr || 0), len = Math.max(1, L || 8), T0 = dfxU.value;
  const hy = (typeof player !== "undefined" && player && Number.isFinite(player.y)) ? player.y : 0;
  const sx0 = px + ux * start, sz0 = pz + uz * start, gy0 = dfxGY(sx0, sz0, hy), cx = px + ux * (start + len * 0.5), cz = pz + uz * (start + len * 0.5);
  const ry = Math.atan2(-uz, ux), geo = ifxCrackStrip(), out = dfxNew(1.95, cx, gy0 + 0.4, cz);
  const grp = new THREE.Group(); grp.position.set(sx0, gy0 + 0.05, sz0); grp.rotation.y = ry; scene.add(grp); out.objs.push(grp);
  const hotM = ifxCrackMat(true), darkM = ifxCrackMat(false);
  const under = b4Mesh(geo, darkM, 0.0001, 1, 2.6, 0, 0.0, 0, grp); under.renderOrder = 1;
  const crack = b4Mesh(geo, hotM, 0.0001, 1, 0.95, 0, 0.012, 0, grp); crack.renderOrder = 3;
  const branches = [];
  const bGeo = geo;
  for (let i = 0; i < 5; i++) { const t = 0.16 + i * 0.16 + (dfxRnd(i * 3.1) - 0.5) * 0.06, sd = i % 2 ? 1 : -1, ang = sd * (0.5 + dfxRnd(i + 2) * 0.45), bl = (0.7 + dfxRnd(i * 5.3 + 1) * 0.85) / len; const br = b4Mesh(bGeo, i % 2 ? hotM : darkM, 0.0001, 1, i % 2 ? 0.7 : 1.8, t, i % 2 ? 0.014 : 0.002, 0, grp); br.rotation.y = ang; br.userData.mb = i * 0.1; br.renderOrder = 2; branches.push(br); }
  const gl = dfxLayer(out, "magic5", "add", "bill", 12, false), st = dfxLayer(out, "star3", "add", "bill", 8, false), ar = dfxLayer(out, "arc1", "add", "bill", 14, false), sp = dfxLayer(out, "spark4", "add", "bill", 26, false), sm = dfxLayer(out, "vapor2", "norm", "bill", 20, false), sc = dfxLayer(out, "scorch1", "norm", "ground", 12, false), bm = dfxBeamLayer(out, "trace1", "add", 10, false);
  // Thin bright and dark-seamed lines along the crack path.
  const ex = px + ux * (start + len), ez = pz + uz * (start + len);
  dfxBeamAdd(bm, sx0, gy0 + 0.07, sz0, ex, gy0 + 0.07, ez, T0, 1.7, 0.24, 0.9, 1.0, 0.88, 0.56, 1.6, 0.03, 28, 0.12, 0.5);
  dfxBeamAdd(bm, sx0, gy0 + 0.06, sz0, ex, gy0 + 0.06, ez, T0 + 0.01, 1.6, 0.65, 0.45, 0.9, 0.34, 0.1, 2.0, 0.03, 26, 0.12, 0.55);
  const steps = Math.max(5, Math.min(14, Math.round(len / 1.2)));
  for (let i = 0; i < steps; i++) { const t = (i + 0.5) / steps, d = len * t, x = sx0 + ux * d, z = sz0 + uz * d, gy = dfxGY(x, z, gy0), b = T0 + t * 0.7;
    if (i % 2 === 0) dfxCard(sp, x, gy + 0.2, z, sx0 * 0 + (ux * 1.2) + (dfxRnd(i) - 0.5) * 2.0, 1.4 + dfxRnd(i + 2) * 1.6, uz * 1.2 + (dfxRnd(i + 4) - 0.5) * 2.0, b, 0.42, 0.16, 0.05, 1.0, 0.7, 0.3, 0.9, 0, 4.2, 8, 0.04, 0.4, 0.45, 1, 1);
    if (i % 2 === 1) dfxCard(sm, x, gy + 0.35, z, (dfxRnd(i + 3) - 0.5) * 0.8, 0.8, (dfxRnd(i + 5) - 0.5) * 0.8, b + 0.02, 0.8, 0.36, 0.85, 0.48, 0.4, 0.34, 0.28, dfxRnd(i * 5) * 6.3, 1.0, 0, 0.12, 0.55, 0.4, 1, 1);
    if (i % 3 === 0) dfxGroundAdd(sc, x, gy + 0.035, z, b + 0.02, 1.45, 0.55, 0.95, 0.04, 0.03, 0.02, 0.55, 0.1, 0.45, 0, dfxRnd(i) * 6.3); }
  for (let i = 0; i < 8; i++) { const t = dfxRnd(i * 3.3 + 5) - 0.5, d = len * (0.12 + 0.76 * dfxRnd(i * 4.1 + 2)), x = sx0 + ux * d, z = sz0 + uz * d, gy = dfxGY(x, z, gy0); dfxCard(i % 2 ? ar : gl, x, gy + 0.16, z, 0, 0.15, 0, T0 + 0.05 + d / len * 0.65, 0.36, 0.28, 0.55, i % 2 ? 1.0 : 1.0, i % 2 ? 0.68 : 0.38, i % 2 ? 0.26 : 0.14, 0.72, dfxRnd(i) * 6.3, 2.0, 0, 0.06, 0.4, 0.45, 0.65, 1.3); }
  dfxCard(gl, ex, dfxGY(ex, ez, gy0) + 0.35, ez, 0, 0.1, 0, T0 + 0.68, 0.5, 0.7, 2.1, 1.0, 0.52, 0.18, 0.6, 0, 1.4, 0, 0.08, 0.45, 0.45, 1, 1.4);
  dfxCard(st, ex, dfxGY(ex, ez, gy0) + 0.3, ez, 0, 0, 0, T0 + 0.68, 0.34, 0.6, 1.7, 1.0, 0.8, 0.36, 0.85, 0, 1.8, 0, 0.06, 0.4, 0.45, 1, 1);
  out.tick = function (dt, age) { const t = Math.min(1, age / 0.72), e = 1 - Math.pow(1 - t, 2.4); const sx = Math.max(0.0001, len * e); crack.scale.x = sx; under.scale.x = sx; for (let i = 0; i < branches.length; i++) { const a = Math.max(0, age - 0.18 - i * 0.09), k = Math.min(1, a / 0.34); branches[i].scale.x = Math.max(0.0001, len * branches[i].userData.mb * (1 - Math.pow(1 - k, 2))); } grp.visible = true; };
  return dfxHandle(out); } catch (e) { dfxErr(e); return null; } }

// Rolling Thunder: one compact ground quake burst with rings, radial ground cracks and dust, so separate bursts read separately.
function a18QuakeBlast(cx, gy, cz, yaw, w, seg, fault) { try {
  const hy = (typeof player !== "undefined" && player && Number.isFinite(player.y)) ? player.y : 0;
  const GYv = Number.isFinite(gy) ? gy : dfxGY(cx, cz, hy), W = Math.max(2, w || 8), T0 = dfxU.value, fx = dfxNew(1.15, cx, GYv + 0.5, cz), geo = ifxCrackStrip();
  const grp = new THREE.Group(); grp.position.set(cx, GYv + 0.05, cz); scene.add(grp); fx.objs.push(grp);
  const hotM = ifxCrackMat(true), darkM = ifxCrackMat(false), cracks = [];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.3 + 0.3 + dfxRnd(i * 3.1) * 0.4, len = W * (0.55 + dfxRnd(i + 2) * 0.35); const br = b4Mesh(geo, i % 2 ? darkM : hotM, 0.0001, 1, i % 2 ? 1.6 : 0.7, 0, i % 2 ? 0.002 : 0.012, 0, grp); br.rotation.y = a; br.userData.len = len; br.userData.delay = 0.02 + i * 0.025; cracks.push(br); }
  const rl = dfxLayer(fx, "light1", "add", "ground", 18, false), garc = dfxLayer(fx, "arc2", "add", "ground", 16, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 6, false), gl = dfxLayer(fx, "magic5", "add", "bill", 18, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), ar = dfxLayer(fx, "arc1", "add", "bill", 16, false), sp = dfxLayer(fx, "spark4", "add", "bill", 34, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), bm = dfxBeamLayer(fx, "trace1", "add", 8, false);
  dfxGroundAdd(rl, cx, GYv + 0.055, cz, T0 + 0.01, 0.7, 0.6, W * 0.95, 1.0, 0.5, 0.14, 0.6, 0.06, 0.45, 0, 0);
  dfxGroundAdd(garc, cx, GYv + 0.066, cz, T0 + 0.02, 0.6, 0.5, W * 0.88, 1.0, 0.66, 0.28, 0.75, 0.06, 0.45, 0, 0);
  dfxGroundAdd(sc, cx, GYv + 0.04, cz, T0 + 0.04, 1.05, 1.1, W * 0.62, 0.04, 0.03, 0.02, 0.62, 0.06, 0.45, 0, 0);
  dfxCard(gl, cx, GYv + 0.4, cz, 0, 0.15, 0, T0, 0.42, 0.8, 2.3, 1.0, 0.56, 0.2, 0.55, 0, 1.2, 0, 0.07, 0.45, 0.45, 1, 1.2);
  dfxCard(st, cx, GYv + 0.35, cz, 0, 0, 0, T0 + 0.01, 0.3, 0.55, 1.55, 1.0, 0.82, 0.42, 0.82, 0, 1.8, 0, 0.05, 0.4, 0.45, 1, 1);
  // Dust columns kick up around the rim; sparks and shards fly upward.
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.3 + 0.2, r = W * (0.22 + dfxRnd(i + 3) * 0.34), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, gy2 = dfxGY(x, z, GYv), h = 0.8 + dfxRnd(i + 5) * 1.0;
    dfxCard(sm, x, gy2 + 0.3, z, Math.cos(a) * 0.5, h, Math.sin(a) * 0.5, T0 + 0.03 + i * 0.01, 0.75, 0.5, 1.2, 0.56, 0.46, 0.36, 0.4, dfxRnd(i * 7) * 6.3, 1.1, 0, 0.1, 0.55, 0.4, 1, 1);
    if (i % 2 === 0) dfxCard(ar, x, gy2 + 0.35, z, Math.cos(a) * 0.8, 0.9, Math.sin(a) * 0.8, T0 + 0.02 + i * 0.008, 0.36, 0.32, 0.56, 1.0, 0.68, 0.26, 0.8, dfxRnd(i) * 6.3, 2.6, 0, 0.05, 0.4, 0.45, 0.65, 1.35);
    for (let q = 0; q < 2; q++) dfxCard(sp, x, gy2 + 0.2, z, Math.cos(a) * (2.0 + q * 1.4), 2.4 + dfxRnd(i + q * 3) * 2.6, Math.sin(a) * (2.0 + q * 1.4), T0 + 0.02 + i * 0.006, 0.55, 0.17, 0.045, 1.0, 0.64, 0.26, 0.92, 0, 4.4, 8, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 4; i++) { const a = dfxRnd(i * 3.3 + 6) * 6.3, r = W * 0.42; dfxBeamAdd(bm, cx, GYv + 0.07, cz, cx + Math.cos(a) * r, GYv + 0.07, cz + Math.sin(a) * r, T0 + 0.02 + i * 0.02, 0.45, 0.16, 0.7, 1.0, 0.74, 0.34, 1.4, 0.03, 24, 0.06, 0.45); }
  fx.tick = function (dt, age) { for (let i = 0; i < cracks.length; i++) { const k = Math.min(1, Math.max(0, (age - cracks[i].userData.delay) / 0.28)); cracks[i].scale.x = Math.max(0.0001, cracks[i].userData.len * (1 - Math.pow(1 - k, 2.2))); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// ---------- BATCH 5 SHARED (dense smoke helper, real textures, pooled dfx) ----------
function b5Mesh(parent, geo, mat, sx, sy, sz, x, y, z, rx, ry, rz) {
  const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x || 0, y || 0, z || 0);
  if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
  m.raycast = function () {}; if (parent) parent.add(m); return m;
}
// Dense opaque smoke: matte dark core sphere + overlapping alpha smoke/vapor billboards + inner-lit additive wisps.
// Real CC0 textures via dfxLayer (smoke_aura15 atlas, vapor2/3, magic5, light1). Center is the smoke ball center.
function b5DenseSmoke(cx, cy, cz, R, ttl, pal, opts) { try {
  const T0 = dfxU.value, fx = dfxNew(ttl, cx, cy, cz);
  const coreG = dfxGeom("b5sph", function () { return new THREE.SphereGeometry(1, 18, 12); });
  const core = b5Mesh(null, coreG, dfxMeshMat(null, "norm", pal.core, 1, false), R * 0.7, R * 0.64, R * 0.7, cx, cy, cz);
  core.renderOrder = 3; scene.add(core); fx.objs.push(core);
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 38, false), v1 = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), v2 = dfxLayer(fx, "vapor3", "norm", "bill", 30, false);
  const gw = dfxLayer(fx, "magic5", "add", "bill", 16, false), gr = dfxLayer(fx, "vapor3", "norm", "ground", 4, false), glr = dfxLayer(fx, "light1", "add", "ground", 3, false);
  const N = 74;
  for (let i = 0; i < N; i++) {
    const a = i * 2.399963, yy = 1 - (2 * (i + 0.5)) / N, rr = Math.sqrt(Math.max(0, 1 - yy * yy));
    const dx = Math.cos(a) * rr, dz = Math.sin(a) * rr, rad = R * (0.5 + 0.28 * dfxRnd(i * 1.7 + 3));
    const x = cx + dx * rad, y = cy + yy * rad * 0.78, z = cz + dz * rad, L = i % 3 === 0 ? sm : (i % 3 === 1 ? v1 : v2);
    const s0 = R * (0.74 + 0.1 * dfxRnd(i + 9)), s1 = R * (0.94 + 0.22 * dfxRnd(i * 2.3)), sh = 0.72 + 0.32 * dfxRnd(i * 3.3 + 2);
    dfxCard(L, x, y, z, dx * 0.12, 0.06 + 0.1 * dfxRnd(i + 5), dz * 0.12, T0 + i * 0.003, ttl * 0.96, s0, s1, pal.sh[0] * sh, pal.sh[1] * sh, pal.sh[2] * sh, 0.97, dfxRnd(i * 7) * 6.3, (dfxRnd(i * 11) - 0.5) * 0.06, 0, 0.005, 0.93, 0.14, 1, 1, i % 3 === 0 ? 9 : 0, i % 3 === 0 ? dfxRnd(i * 13) * 5 : 0);
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, yy = 0.55 - 1.1 * dfxRnd(i * 1.9 + 4), rr = Math.sqrt(Math.max(0, 1 - yy * yy)), rad = R * (0.42 + 0.28 * dfxRnd(i + 2));
    dfxCard(gw, cx + Math.cos(a) * rr * rad, cy + yy * rad * 0.7, cz + Math.sin(a) * rr * rad, 0, 0.05, 0, T0 + 0.03 + i * 0.006, ttl * 0.9, R * 0.7, R * 1.0, pal.lit[0], pal.lit[1], pal.lit[2], 0.13, dfxRnd(i * 5) * 6.3, 0.2, 0, 0.006, 0.93, 0.18, 1, 1);
  }
  const gy = cy - R * 0.62;
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, ttl, R * 0.75, R * 1.35, pal.gnd[0], pal.gnd[1], pal.gnd[2], 0.5, 0.12, 0.5, 0, 0);
  dfxGroundAdd(glr, cx, gy + 0.05, cz, T0, ttl, R * 0.6, R * 1.2, pal.lit[0], pal.lit[1], pal.lit[2], 0.22, 0.12, 0.6, 0, 0);
  const glow = dfxSprite("magic5", pal.litC || 0xffffff, 0.14, R * 1.35); glow.position.set(cx, cy, cz); scene.add(glow); fx.objs.push(glow);
  fx.tick = function (dt, age) {
    const g = Math.min(1, age / 0.42), s = 0.18 + 0.82 * (1 - Math.pow(1 - g, 3)), d = Math.max(0, Math.min(1, (ttl - age) / 0.55));
    core.scale.set(R * 0.9 * s * d, R * 0.82 * s * d, R * 0.9 * s * d);
    glow.material.opacity = 0.14 * d; glow.scale.setScalar(R * 1.35 * s);
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }
var B5PAL = {
  sky: { core: 0x23262d, sh: [0.27, 0.29, 0.33], lit: [0.42, 0.44, 0.5], gnd: [0.18, 0.2, 0.24], litC: 0x8d96a4 },
  dark: { core: 0x0b0916, sh: [0.07, 0.06, 0.13], lit: [0.22, 0.17, 0.46], gnd: [0.1, 0.08, 0.22], litC: 0x7a6ad8 },
  purple: { core: 0x1c1030, sh: [0.25, 0.15, 0.43], lit: [0.62, 0.36, 0.96], gnd: [0.32, 0.16, 0.55], litC: 0xa878f0 },
  ruse: { core: 0x3a3448, sh: [0.4, 0.35, 0.49], lit: [0.8, 0.66, 0.98], gnd: [0.3, 0.25, 0.4], litC: 0xc8b0f0 },
  green: { core: 0x0d2410, sh: [0.11, 0.3, 0.1], lit: [0.3, 0.58, 0.18], gnd: [0.16, 0.4, 0.12], litC: 0x5fc034 }
};
// Brimstone Sky Smoke: same dense opaque smoke look, no glass dome.
function brxSkySmoke(p, r, life) { try {
  p = dfxPP(p); const R = r || 4.6, TTL = Math.max(3, life || 18), gy = dfxGY(p.x, p.z, p.y);
  return b5DenseSmoke(p.x, gy + R * 0.82, p.z, R, TTL, B5PAL.sky);
} catch (e) { dfxErr(e); return null; } }
// ---------- BATCH 5 FIXES (Nightfall, KAY/O husk, Aftershock, Mosh Pit) ----------
// Fade Nightfall: one rolling dark wave (curved dense shell + soft dark leading edge), no separate shards.
function fdxNightfall(p, yaw, dist, w, seconds) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), W = w || 9, D = dist || 14, TTL = Math.max(1, seconds || 2.5), T0 = dfxU.value;
  const Y = yaw || 0, ux = Math.sin(Y), uz = Math.cos(Y), sx = -uz, sz = ux, Rc = W * 0.72, TH = W / Rc, H = 3.3;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = Y; scene.add(root);
  const geo = new THREE.CylinderGeometry(Rc, Rc, H, 28, 3, true, -TH / 2, TH); geo.translate(0, H / 2, -Rc);
  const shell = b5Mesh(root, geo, dfxMeshMat("vapor3", "norm", 0x0b0515, 0.98, false), 1, 1, 1, 0, 0, 0); shell.renderOrder = 4;
  const body = b5Mesh(root, geo, dfxMeshMat(null, "norm", 0x05020a, 0.98, false), 0.985, 0.985, 0.985, 0, 0, -0.05); body.renderOrder = 3;
  const fx = dfxNew(TTL, p.x, gy + 1.0, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { geo.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 130, true), vp = dfxLayer(fx, "vapor3", "norm", "bill", 100, true), tw = dfxLayer(fx, "magic5", "add", "bill", 28, true);
  const tg = dfxLayer(fx, "vapor3", "norm", "ground", 80, true), rl = dfxLayer(fx, "light1", "add", "ground", 30, true);
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) {
    const k = Math.min(1, age / TTL), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, px = p.x + ux * D * e, pz = p.z + uz * D * e;
    root.position.set(px, gy, pz); fx.cx = px; fx.cz = pz;
    const vis = Math.min(1, age / 0.16) * Math.min(1, (TTL - age) / 0.32), s = dfxU.value; root.visible = vis > 0.02; root.scale.setScalar(0.75 + 0.25 * Math.min(1, age / 0.35));
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035;
      for (let i = 0; i < 7; i++) { const off = (dfxRnd(age * 7 + i * 3.1) - 0.5) * W * 0.98, h = 0.2 + dfxRnd(age * 11 + i * 5) * 2.9, ahead = 0.08 + dfxRnd(age * 13 + i) * 0.35;
        const bx = px + sx * off + ux * ahead, bz = pz + sz * off + uz * ahead;
        dfxCardEmit(sm, bx, gy + h, bz, -ux * 0.35 + (dfxRnd(age * 17 + i) - 0.5) * 0.35, 0.25 + dfxRnd(age * 19 + i) * 0.35, -uz * 0.35 + (dfxRnd(age * 23 + i) - 0.5) * 0.35, s, 0.5, 1.1, 2.7, 0.21, 0.17, 0.34, 0.92 * vis, dfxRnd(age * 29 + i) * 6.3, 0.9, 0, 0.06, 0.55, 0.25, 1, 1, 9, dfxRnd(i * 3) * 4);
        if (i < 3) dfxCardEmit(vp, bx + ux * 0.12, gy + h, bz + uz * 0.12, ux * 0.25, 0.15, uz * 0.25, s, 0.42, 0.7, 1.6, 0.2, 0.14, 0.34, 0.55 * vis, dfxRnd(age * 31 + i) * 6.3, 1.0, 0, 0.08, 0.5, 0.3, 1, 1);
        if (i === 0 && Math.sin(age * 12) > 0.2) dfxCardEmit(tw, px + sx * off, gy + 0.35 + h * 0.5, pz + sz * off, ux * 0.45, 0.3, uz * 0.45, s, 0.3, 0.55, 1.25, 0.3, 0.14, 0.5, 0.18 * vis, dfxRnd(age * 37) * 6.3, 1.4, 0, 0.1, 0.5, 0.3, 1, 1);
      }
    }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.08;
      for (let i = 0; i < 3; i++) { const off = (i - 1) * W * 0.42; dfxCardEmit(tg, px + sx * off - ux * 0.35, gy + 0.05, pz + sz * off - uz * 0.35, -ux * 0.2, 0, -uz * 0.2, s, 0.45, 1.0, 2.4, 0.05, 0.03, 0.1, 0.72 * vis, dfxRnd(age * 53 + i) * 6.3, 0.5, 0, 0.15, 0.5, 0.2, 1, 1);
        dfxCardEmit(rl, px + sx * off, gy + 0.055, pz + sz * off, 0, 0, 0, s, 0.3, 1.0, 2.0, 0.38, 0.12, 0.58, 0.24 * vis, 0, 0, 0, 0.12, 0.4, 0, 1, 1.8); }
    }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// KAY/O NULL/cmd downed husk: roster humanoid body laid flat, dark with a glowing red core.
function kayxHusk(p, opts) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), O = opts || {}, TTL = Math.max(3, O.ttl || 15), T0 = dfxU.value;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = O.yaw != null ? O.yaw : 0.55;
  let kit = null; try { const K = (typeof XVA !== "undefined" && XVA && XVA.kits) || {}; for (const k in K) { if (/kay/i.test(k) && K[k]) { kit = K[k]; break; } } if (!kit) for (const k in K) { if (K[k] && K[k].gl && K[k].gl.scene) { kit = K[k]; break; } } } catch (e) {}
  let sc = null; if (kit && kit.gl && kit.gl.scene && THREE.SkeletonUtils && THREE.SkeletonUtils.clone) { try { sc = THREE.SkeletonUtils.clone(kit.gl.scene); } catch (e) {} }
  const wr = new THREE.Group(); root.add(wr);
  const darkM = dfxMeshMat(null, "norm", 0x191c24, 0.98, false), dark2 = dfxMeshMat(null, "norm", 0x252a35, 0.97, false);
  if (sc) {
    sc.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(sc), hh = Math.max(0.4, bx.max.y - bx.min.y), k = 2.0 / hh;
    const mm = new Map();
    sc.traverse(function (o) { if (!o.isMesh) return; const sm = o.material; const arr = Array.isArray(sm) ? sm : [sm];
      const out = arr.map(function (a) { let m = mm.get(a && a.uuid); if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7b8498), map: a && a.map || null, side: THREE.DoubleSide, transparent: !!(a && a.transparent), alphaTest: a && a.alphaTest || 0, fog: false, toneMapped: false }); mm.set(a && a.uuid, m); } return m; });
      o.material = Array.isArray(sm) ? out : out[0]; o.visible = true; o.raycast = function () {};
    });
    wr.add(sc); sc.scale.setScalar(k); sc.rotation.x = -Math.PI / 2; sc.position.set(-((bx.min.x + bx.max.x) / 2) * k, 0.38, 1.0);
  } else {
    // fallback humanoid silhouette from rounded primitives (no boxes)
    const capG = dfxGeom("b5cap", function () { return new THREE.CapsuleGeometry(0.16, 0.55, 4, 10); });
    b5Mesh(wr, capG, darkM, 1.25, 1.0, 1.0, 0, 0.3, 0.25, Math.PI / 2, 0, 0); b5Mesh(wr, capG, darkM, 0.9, 0.55, 0.9, 0, 0.34, 0.95, Math.PI / 2, 0, 0);
    b5Mesh(wr, capG, darkM, 0.55, 0.75, 0.55, 0.34, 0.24, 0.05, Math.PI / 2, 0, 0.35); b5Mesh(wr, capG, darkM, 0.55, 0.75, 0.55, -0.34, 0.24, 0.05, Math.PI / 2, 0, -0.35);
  }
  const core = b5Mesh(root, ifxGeos().sph, dfxMeshMat(null, "add", 0xff3b26, 0.98, false), 0.15, 0.1, 0.24, 0, 0.5, -0.12);
  const core2 = b5Mesh(root, ifxGeos().sph, dfxMeshMat(null, "add", 0xffb060, 0.95, false), 0.075, 0.055, 0.12, 0, 0.53, -0.16);
  const glow = dfxSprite("magic5", 0xff3a24, 0.24, 1.0); glow.position.set(0, 0.53, -0.12); root.add(glow);
  scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + 0.35, p.z); fx.objs.push(root); fx.centerObj = root;
  const rl = dfxLayer(fx, "light1", "add", "ground", 24, false), arcg = dfxLayer(fx, "arc2", "add", "ground", 16, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 34, false), em = dfxLayer(fx, "spark4", "add", "bill", 44, true), sp = dfxLayer(fx, "arc1", "add", "bill", 16, true);
  for (let k = 0; k < 3; k++) {
    const b = T0 + 0.15 + k * 1.4;
    dfxGroundAdd(rl, p.x, gy + 0.05, p.z, b, 1.1, 0.45, 2.0, 1.0, 0.2, 0.12, 0.3, 0.08, 0.55, 0, 0);
    dfxGroundAdd(arcg, p.x, gy + 0.062, p.z, b, 0.9, 0.4, 1.9, 1.0, 0.3, 0.18, 0.4, 0.08, 0.5, 0, 0);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.3 + k * 0.7, rr = 0.25 + dfxRnd(i + k * 3) * 0.45; dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.25 + dfxRnd(i + k) * 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 0.42 + dfxRnd(i) * 0.35, Math.sin(a) * 0.25, b + 0.03 + i * 0.01, 1.1, 0.35, 1.2, 0.24, 0.2, 0.25, 0.35, dfxRnd(i * 5) * 6.3, 0.8, 0, 0.12, 0.55, 0.35, 1, 1, 9, 0); }
  }
  fx._ne = 0; fx._na = 0; fx.tick = function (dt, age) {
    const s = dfxU.value, pulse = 0.85 + 0.15 * Math.sin(age * 5.5); core.material.opacity = 0.98; core.scale.set(0.15 * pulse, 0.1 * pulse, 0.24 * pulse); glow.scale.setScalar(1.35 + 0.25 * Math.sin(age * 4.2));
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.07; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 7 + i * 3.1) * 6.3, rr = 0.1 + dfxRnd(age * 9 + i * 5) * 0.32; dfxCardEmit(em, p.x + Math.cos(a) * rr, gy + 0.28 + dfxRnd(age * 11 + i) * 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 0.7 + dfxRnd(age * 13 + i) * 0.4, Math.sin(a) * 0.2, s, 0.65, 0.14, 0.04, 1.0, 0.4, 0.22, 0.85, 0, 3.4, 2, 0.05, 0.45, 0.45, 1, 1); } }
    fx._na -= dt; if (fx._na <= 0) { fx._na = 0.55; const a = dfxRnd(age * 19) * 6.3; dfxCardEmit(sp, p.x + Math.cos(a) * 0.12, gy + 0.42, p.z + Math.sin(a) * 0.12, Math.cos(a) * 0.4, 0.45, Math.sin(a) * 0.4, s, 0.3, 0.26, 0.48, 1.0, 0.42, 0.26, 0.65, a, 2.4, 0, 0.08, 0.45, 0.45, 1, 1.3); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Breach Aftershock: solid rolling wall of light (layered curved shells) with a bright leading edge, no flame cards.
function a18AfterBoom(x, y, z, yaw) { try {
  const X = x, Z = z, gy = dfxGY(X, Z, Number.isFinite(y) ? y - 1 : 0), Y = yaw || 0, T0 = dfxU.value;
  const Rc = 5.0, W = 7.4, TH = W / Rc, H = 4.2;
  const root = new THREE.Group(); root.position.set(X, gy, Z); root.rotation.y = Y; scene.add(root);
  const geos = [];
  function arc(r, h, yoff, zoff) { const g = new THREE.CylinderGeometry(r, r, h, 28, 2, true, -TH / 2, TH); g.translate(0, h / 2, -r + zoff); geos.push(g); const m = b5Mesh(root, g, null, 1, 1, 1, 0, yoff, 0); return m; }
  const outer = arc(Rc, H, 0, 0.0); outer.material = dfxMeshMat(null, "add", 0xff5210, 0.34, false); outer.renderOrder = 5;
  const mid = arc(Rc - 0.16, H * 0.94, 0.02, 0.04); mid.material = dfxMeshMat(null, "add", 0xff8224, 0.4, false); mid.renderOrder = 6;
  const inner = arc(Rc - 0.34, H * 0.84, 0.04, 0.08); inner.material = dfxMeshMat(null, "add", 0xffb24c, 0.46, false); inner.renderOrder = 7;
  const edge = arc(Rc + 0.06, 0.26, H - 0.3, 0.05); edge.material = dfxMeshMat(null, "add", 0xfff0c0, 0.9, false); edge.renderOrder = 8;
  const edgeL = arc(Rc + 0.06, 0.2, 0.06, 0.05); edgeL.material = dfxMeshMat(null, "add", 0xffe2a0, 0.82, false); edgeL.renderOrder = 8;
  const sideG = new THREE.PlaneGeometry(0.45, H); geos.push(sideG);
  const fade = dfxNew(1.25, X, gy + 1.2, Z); fade.objs.push(root); fade.centerObj = root;
  fade.doneFns = [function () { for (let i = 0; i < geos.length; i++) { try { geos[i].dispose(); } catch (e) {} } }];
  const glr = dfxLayer(fade, "light1", "add", "ground", 10, false), garc = dfxLayer(fade, "arc2", "add", "ground", 8, false);
  dfxGroundAdd(glr, X, gy + 0.05, Z, T0, 0.9, 1.2, W * 1.25, 0.9, 0.46, 0.16, 0.6, 0.07, 0.5, 0, 0);
  dfxGroundAdd(garc, X, gy + 0.062, Z, T0 + 0.01, 0.8, 1.0, W * 1.1, 1.0, 0.7, 0.3, 0.55, 0.08, 0.45, 0, 0);
  fade.tick = function (dt, age) {
    const k = Math.min(1, age / 1.1), grow = Math.min(1, age / 0.14), die = Math.max(0, 1 - Math.max(0, (age - 0.55) / 0.6));
    root.position.set(X + Math.sin(Y) * 1.6 * k, gy, Z + Math.cos(Y) * 1.6 * k);
    root.scale.set(0.86 + 0.14 * grow, Math.max(0.08, (0.25 + 0.75 * grow) * die), 0.86 + 0.14 * grow);
    root.rotation.x = -0.06 * Math.sin(k * Math.PI);
  };
  return dfxHandle(fade);
} catch (e) { dfxErr(e); return null; } }

// Gekko Mosh Pit: softer, gooey green pool and burst (round droplets, low glow, no spiky bright cards).
function gkxMoshPool(p, r, seconds) { try {
  p = dfxPP(p); const R = r || 3.4, TTL = Math.max(1, seconds || 3.8), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  const goo = dfxMeshMat(null, "norm", 0x3f6a22, 0.9, false), goo2 = dfxMeshMat(null, "norm", 0x2c4d18, 0.9, false), shine = dfxMeshMat(null, "add", 0x86b648, 0.3, false);
  b5Mesh(grp, G.sph, goo, R * 0.5, 0.09, R * 0.44, 0, 0.04, 0);
  b5Mesh(grp, G.sph, goo2, R * 0.3, 0.075, R * 0.26, R * 0.34, 0.03, -R * 0.18);
  b5Mesh(grp, G.sph, goo, R * 0.24, 0.12, R * 0.22, -R * 0.3, 0.05, R * 0.22);
  const bubbles = [];
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3 + 0.4, rr = R * (0.1 + 0.38 * dfxRnd(i + 2)), s = 0.09 + dfxRnd(i + 5) * 0.12; const b = b5Mesh(grp, G.sph, i % 3 === 0 ? shine : goo, s, s * 0.85, s, Math.cos(a) * rr, 0.08 + s * 0.3, Math.sin(a) * rr, 0, 0, 0); b.userData = { r: rr, a: a, s: s, ph: dfxRnd(i + 11) * 6.3, baseS: s }; bubbles.push(b); }
  scene.add(grp); const fx = dfxNew(TTL, p.x, gy + 0.3, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 30, false), gl = dfxLayer(fx, "magic5", "add", "ground", 20, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 40, true), dr = dfxLayer(fx, "vapor3", "norm", "bill", 30, true), sp = dfxLayer(fx, "spark1", "add", "bill", 16, true);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.5, R * 0.98, 0.22, 0.38, 0.12, 0.82, 0.18, 0.28, 0, 0.5);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, R * 0.35, R * 0.72, 0.34, 0.56, 0.18, 0.2, 0.16, 0.3, 0, 0);
  fx._ne = 0; fx._nb = 0; fx.tick = function (dt, age) {
    const s = dfxU.value, fade = Math.min(1, age / 0.35) * Math.min(1, (TTL - age) / 0.6);
    for (let i = 0; i < bubbles.length; i++) { const u = bubbles[i].userData, k = 0.7 + 0.3 * Math.abs(Math.sin(age * 2.6 + i * 1.4)), bs = u.baseS || 0.14; bubbles[i].scale.set(bs, bs * 0.85 * k * (0.85 + 0.15 * Math.sin(age * 4 + i)) * fade, bs); }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.12; for (let k = 0; k < 2; k++) { const a = dfxRnd(age * 7 + k * 3.1) * 6.3, rr = R * (0.12 + dfxRnd(age * 9 + k * 5) * 0.56);
      dfxCardEmit(dr, p.x + Math.cos(a) * rr, gy + 0.16 + dfxRnd(age * 11 + k) * 0.14, p.z + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.28 + dfxRnd(age * 12 + k) * 0.25, Math.sin(a) * 0.15, s, 0.55, 0.16, 0.42, 0.25, 0.44, 0.14, 0.7 * fade, dfxRnd(age * 13 + k) * 6.3, 1.2, 0, 0.14, 0.55, 0.35, 1, 1);
      if (k === 0) dfxCardEmit(sm, p.x + Math.cos(a) * rr, gy + 0.28, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 0.25, Math.sin(a) * 0.2, s, 0.75, 0.4, 0.95, 0.24, 0.38, 0.15, 0.34 * fade, dfxRnd(age * 17 + k) * 6.3, 1.0, 0, 0.14, 0.55, 0.35, 1, 1); } }
    fx._nb -= dt; if (fx._nb <= 0) { fx._nb = 0.2; const a = dfxRnd(age * 15) * 6.3, rr = R * (0.1 + dfxRnd(age * 17) * 0.45); dfxCardEmit(sp, p.x + Math.cos(a) * rr, gy + 0.16, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 0.6 + dfxRnd(age * 19) * 0.5, Math.sin(a) * 0.2, s, 0.4, 0.1, 0.04, 0.55, 0.8, 0.3, 0.5 * fade, 0, 2.4, 4, 0.06, 0.45, 0.45, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }
function gkxMoshBoom(p, r) { try {
  p = dfxPP(p); const R = r || 4.2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos(), fx = dfxNew(1.0, p.x, gy + 0.7, p.z);
  const goo = dfxMeshMat(null, "norm", 0x447022, 0.88, false), goo2 = dfxMeshMat(null, "norm", 0x31541a, 0.88, false);
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z); scene.add(grp); fx.objs.push(grp);
  const blob = b5Mesh(grp, G.sph, goo, 0.82, 0.85, 0.82, 0, 0.55, 0);
  const blobs = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.3, rr = 0.9 + dfxRnd(i + 2) * 1.4, s = 0.22 + dfxRnd(i + 5) * 0.2; const b = b5Mesh(grp, G.sph, i % 2 ? goo2 : goo, s, s * 0.9, s, Math.cos(a) * rr, 0.3 + dfxRnd(i) * 0.5, Math.sin(a) * rr); b.userData = { x0: Math.cos(a) * rr, z0: Math.sin(a) * rr, vy: 2.0 + dfxRnd(i + 7) * 1.6, a: a }; blobs.push(b); }
  const gl = dfxLayer(fx, "magic5", "add", "ground", 12, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 24, false), dr = dfxLayer(fx, "vapor3", "norm", "bill", 42, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 30, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, 0.85, R * 0.3, R * 1.0, 0.22, 0.38, 0.12, 0.75, 0.12, 0.4, 0, 0.5);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, 0.6, R * 0.25, R * 0.8, 0.34, 0.56, 0.2, 0.22, 0.1, 0.45, 0, 0);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.3 + 0.2, r = 1.0 + dfxRnd(i + 2) * 2.0, h = 2.2 + dfxRnd(i + 4) * 1.8;
    dfxCard(dr, p.x + Math.cos(a) * 0.25, gy + 0.3, p.z + Math.sin(a) * 0.25, Math.cos(a) * r * 1.2, h, Math.sin(a) * r * 1.2, T0 + i * 0.006, 0.65, 0.32, 0.75, 0.25, 0.43, 0.14, 0.82, dfxRnd(i * 3) * 6.3, 1.4, 5.5, 0.1, 0.45, 0.3, 1, 1);
    if (i % 2 === 0) dfxCard(sm, p.x + Math.cos(a) * 0.2, gy + 0.4, p.z + Math.sin(a) * 0.2, Math.cos(a) * r * 0.9, h * 0.7, Math.sin(a) * r * 0.9, T0 + i * 0.008, 0.75, 0.45, 1.15, 0.24, 0.38, 0.15, 0.45, dfxRnd(i * 5) * 6.3, 1.0, 2, 0.12, 0.55, 0.3, 1, 1); }
  fx.tick = function (dt, age) {
    const k = Math.min(1, age / 0.75), fade = Math.min(1, age / 0.08) * Math.max(0, 1 - Math.max(0, (age - 0.45) / 0.5));
    blob.scale.set(0.82 * fade * (0.5 + 0.5 * Math.min(1, age / 0.2)), 0.85 * fade * (0.4 + 0.6 * Math.min(1, age / 0.22)), 0.82 * fade * (0.5 + 0.5 * Math.min(1, age / 0.2)));
    for (let i = 0; i < blobs.length; i++) { const b = blobs[i], u = b.userData; b.position.set(u.x0 * (0.5 + 0.6 * k), Math.max(0.1, 0.35 + u.vy * age - 4.2 * age * age), u.z0 * (0.5 + 0.6 * k)); b.scale.setScalar((0.2 + 0.12 * dfxRnd(i + 5)) * (1 - k * 0.7)); b.visible = fade > 0.02; }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }
// ---------- VIPER (shared dfx runtime, real CC0 textures) ----------
// Snakebite: acid pool with animated bubbles + launcher canister; Poison Cloud: dense toxic smoke; Toxic Screen: green wall with bright top edge; Viper's Pit: huge green-yellow dome dense at the rim, clear inside.
function vpxSnakebite(p, r, life) { try {
  p = dfxPP(p); const R = r || 4, TTL = Math.max(1.5, life || 6.5), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  const acidM = dfxMeshMat(null, "norm", 0x3f7a1e, 0.78, false), acid2 = dfxMeshMat(null, "add", 0x9ae63a, 0.4, false);
  b5Mesh(grp, G.sph, acidM, R * 0.96, 0.045, R * 0.9, 0, 0.03, 0);
  b5Mesh(grp, G.sph, acidM, R * 0.42, 0.06, R * 0.38, R * 0.55, 0.025, -R * 0.3, 0, 0, 0.4);
  b5Mesh(grp, G.sph, acidM, R * 0.36, 0.055, R * 0.34, -R * 0.5, 0.025, R * 0.24, 0, 0, -0.5);
  // launcher canister lying at the rim
  const can = b5Mesh(grp, dfxGeom("b5cyl", function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 12); }), dfxMeshMat(null, "norm", 0x2c3a2a, 0.96, false), 0.15, 0.46, 0.15, R * 0.72, 0.18, R * 0.42, 0.25, 0.4, Math.PI / 2);
  b5Mesh(grp, G.sph, dfxMeshMat(null, "add", 0x9cff4a, 0.8, false), 0.075, 0.11, 0.075, R * 0.72, 0.2, R * 0.42, 0, 0, 0);
  const bubbles = [];
  for (let i = 0; i < 10; i++) { const a = i * 2.3999, rr = R * 0.75 * Math.sqrt(dfxRnd(i + 3)), s = 0.09 + dfxRnd(i + 7) * 0.14; const b = b5Mesh(grp, G.sph, i % 3 === 0 ? acid2 : acidM, s, s * 0.85, s, Math.cos(a) * rr, 0.08, Math.sin(a) * rr); b.userData = { r: rr, a: a, s: s, ph: dfxRnd(i + 11) * 6.3 }; bubbles.push(b); }
  scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + 0.5, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 24, false), gl = dfxLayer(fx, "magic5", "add", "ground", 20, false), garc = dfxLayer(fx, "arc2", "add", "ground", 14, false);
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 44, true), gw = dfxLayer(fx, "magic5", "add", "bill", 28, true), sp = dfxLayer(fx, "spark1", "add", "bill", 30, true);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.55, R * 0.98, 0.2, 0.46, 0.12, 0.86, 0.1, 0.72, 0, 0.8);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, R * 0.35, R * 0.8, 0.42, 0.85, 0.2, 0.35, 0.1, 0.5, 0, 0);
  dfxGroundAdd(garc, p.x, gy + 0.058, p.z, T0 + 0.05, 0.7, R * 0.25, R * 1.15, 0.72, 1.0, 0.3, 0.65, 0.08, 0.6, 0, 0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3 + 0.2, rr = R * (0.35 + 0.55 * dfxRnd(i + 5)), h = 0.5 + dfxRnd(i) * 1.6; dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.2, p.z + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.55 + dfxRnd(i + 3) * 0.5, Math.sin(a) * 0.15, T0 + 0.05 + i * 0.03, 0.9 + h * 0.25, 0.35, 1.0, 0.28, 0.55, 0.2, 0.62, dfxRnd(i * 5) * 6.3, 0.9, 0, 0.12, 0.55, 0.35, 1, 1); }
  fx._ne = 0; fx._nb = 0; fx.tick = function (dt, age) {
    const s = dfxU.value, die = Math.max(0, Math.min(1, (TTL - age) / 0.5));
    for (let i = 0; i < bubbles.length; i++) { const b = bubbles[i], u = b.userData, ph = (age * 0.55 + u.ph * 0.12) % 1; b.position.set(Math.cos(u.a + ph * 0.5) * u.r, 0.07 + ph * 0.32 * die, Math.sin(u.a + ph * 0.5) * u.r); const sc = u.s * (0.55 + 0.7 * Math.sin(ph * Math.PI)); b.scale.set(sc, sc * 0.85, sc); b.visible = ph < 0.92 && die > 0.05; }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.08; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 7 + i * 3.1) * 6.3, rr = R * (0.15 + dfxRnd(age * 9 + i * 5) * 0.7); dfxCardEmit(gw, p.x + Math.cos(a) * rr, gy + 0.12 + dfxRnd(age * 11 + i) * 0.2, p.z + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.45, Math.sin(a) * 0.15, s, 0.6, 0.35, 0.85, 0.62, 1.0, 0.28, 0.3 * die, 0, 1.4, 0, 0.15, 0.5, 0.3, 1, 1); } }
    fx._nb -= dt; if (fx._nb <= 0) { fx._nb = 0.11; const a = dfxRnd(age * 19) * 6.3, rr = R * (0.1 + dfxRnd(age * 21) * 0.7); dfxCardEmit(sp, p.x + Math.cos(a) * rr, gy + 0.14, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 1.3 + dfxRnd(age * 23) * 1.1, Math.sin(a) * 0.25, s, 0.45, 0.11, 0.04, 0.72, 1.0, 0.32, 0.75 * die, 0, 4.0, 7, 0.05, 0.45, 0.45, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

function vpxPoisonCloud(p, r, life) { try {
  p = dfxPP(p); const R = r || 4, TTL = Math.max(1.5, life || 14), gy = dfxGY(p.x, p.z, p.y), cy = gy + R * 0.52;
  const h = b5DenseSmoke(p.x, cy, p.z, R, TTL, B5PAL.green);
  if (h) { const fx = h.fx; const em = b5Mesh(null, ifxGeos().sph, dfxMeshMat(null, "add", 0x7ae83c, 0.9, false), 0.16, 0.22, 0.16, p.x, gy + 0.35, p.z); scene.add(em); fx.objs.push(em);
    const em2 = b5Sprite("magic5", 0xb4ff5a, 0.6, 1.5); em2.position.set(p.x, gy + 0.45, p.z); scene.add(em2); fx.objs.push(em2);
    const fx0 = fx.tick; fx.tick = function (dt, age) { if (fx0) fx0(dt, age); em.scale.setScalar(0.9 + 0.12 * Math.sin(age * 4)); em2.material.opacity = 0.5 * Math.max(0, Math.min(1, (TTL - age) / 0.5)); }; }
  return h;
} catch (e) { dfxErr(e); return null; } }

function vpxToxicScreen(p, yaw, len, life) { try {
  p = dfxPP(p); const L = len || 24, TTL = Math.max(1.5, life || 16), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, H = 4.7, TH = 0.8, Y = yaw || 0;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = Y;
  const boxG = new THREE.BoxGeometry(L, H, TH); const wall = b5Mesh(root, boxG, dfxMeshMat("vapor3", "norm", 0x2d7a2a, 0.95, false), 1, 1, 1, 0, H / 2, 0); wall.renderOrder = 4;
  const inner = b5Mesh(root, boxG, dfxMeshMat(null, "norm", 0x0e3312, 0.9, false), 0.995, 0.96, 0.62, 0, H / 2, 0); inner.renderOrder = 3;
  const edge = b5Mesh(root, boxG, dfxMeshMat(null, "add", 0x86d636, 0.5, false), 0.998, 0.016, 0.12, 0, H + 0.01, 0); edge.renderOrder = 7;
  const edge2 = b5Mesh(root, new THREE.BoxGeometry(L, 0.12, 0.06), dfxMeshMat(null, "add", 0x7ac82e, 0.46, false), 1, 1, 1, 0, H - 0.2, TH * 0.52); edge2.renderOrder = 7;
  scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + H / 2, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { boxG.dispose(); edge2.geometry.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 84, false), gw = dfxLayer(fx, "magic5", "add", "bill", 26, false), top = dfxLayer(fx, "smoke", "norm", "bill", 40, false), grd = dfxLayer(fx, "vapor3", "norm", "ground", 22, false), glr = dfxLayer(fx, "light1", "add", "ground", 14, false);
  const cY = Math.cos(Y), sY = Math.sin(Y);
  for (let i = 0; i < 36; i++) { const u = (i / 35 - 0.5) * L, zoff = (i % 2 ? 1 : -1) * (TH * 0.55), h = 0.5 + dfxRnd(i * 2.3) * 3.7, sgn = i % 2 ? 1 : -1;
    const lx = u, lz = zoff; const wx = p.x + lx * cY + lz * sY, wz = p.z - lx * sY + lz * cY;
    dfxCard(sm, wx, gy + h, wz, Math.sin(Y) * 0.12 + sgn * -cY * 0.18, 0.18, Math.cos(Y) * 0.12 + sgn * sY * 0.18, T0 + 0.04 + i * 0.006, TTL * 0.95, 1.1, 2.2, 0.22, 0.46, 0.16, 0.9, dfxRnd(i * 5) * 6.3, 0.4, 0, 0.12, 0.9, 0.18, 1, 1, 0, 0); }
  for (let i = 0; i < 20; i++) { const u = (i / 19 - 0.5) * L, wx = p.x + u * cY, wz = p.z - u * sY; dfxCard(top, wx, gy + H + 0.1, wz, 0, 0.35, 0, T0 + 0.05 + i * 0.01, TTL * 0.94, 1.3, 2.0, 0.34, 0.62, 0.2, 0.45, dfxRnd(i * 7) * 6.3, 0.4, 0, 0.12, 0.85, 0.2, 1, 1, 9, dfxRnd(i * 3) * 5); }
  for (let i = 0; i < 12; i++) { const u = (i / 11 - 0.5) * L, wx = p.x + u * cY, wz = p.z - u * sY;
    dfxCard(gw, wx, gy + H + 0.1, wz, 0, 0.1, 0, T0 + 0.05 + i * 0.01, TTL * 0.9, 0.7, 1.2, 0.72, 1.0, 0.3, 0.42, 0, 0.2, 0, 0.15, 0.8, 0.2, 1, 0.5);
    dfxGroundAdd(grd, wx, gy + 0.045, wz, T0, TTL, 0.8, 1.8, 0.2, 0.42, 0.14, 0.62, 0.12, 0.6, 0, 0);
    dfxGroundAdd(glr, wx, gy + 0.052, wz, T0, TTL, 0.5, 1.1, 0.45, 0.85, 0.22, 0.22, 0.12, 0.6, 0, 0); }
  // emitter canisters along the ground line
  const capG = dfxGeom("b5cyl", function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 10); });
  for (let i = 0; i < 6; i++) { const u = (i / 5 - 0.5) * L * 0.76; b5Mesh(root, capG, dfxMeshMat(null, "norm", 0x263829, 0.95, false), 0.12, 0.34, 0.12, u, 0.17, 0); b5Mesh(root, ifxGeos().sph, dfxMeshMat(null, "add", 0xb4ff4a, 0.85, false), 0.07, 0.1, 0.07, u, 0.38, 0); }
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.45), g = 1 - Math.pow(1 - grow, 3), die = Math.min(1, (TTL - age) / 0.5); root.scale.y = Math.max(0.02, g * (0.25 + 0.75 * die)); fx.cx = p.x; fx.cy = gy + H / 2; fx.cz = p.z; };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

function vpxPit(p, r, life) { try {
  p = dfxPP(p); const R = r || 9, TTL = Math.max(3, life || 22), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + R * 0.55, p.z);
  const domeG = new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const dome = b5Mesh(null, domeG, dfxMeshMat("vapor3", "norm", 0x2d6b22, 0.5, false), 1, 0.9, 1, p.x, gy, p.z); dome.renderOrder = 4; scene.add(dome); fx.objs.push(dome);
  fx.doneFns = [function () { try { domeG.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 84, false), v1 = dfxLayer(fx, "vapor2", "norm", "bill", 76, false), v2 = dfxLayer(fx, "vapor3", "norm", "bill", 60, false);
  const gw = dfxLayer(fx, "magic5", "add", "bill", 26, false), grd = dfxLayer(fx, "vapor3", "norm", "ground", 10, false), glr = dfxLayer(fx, "light1", "add", "ground", 8, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false);
  // dense outer dome shell only: cards on the hemisphere rim, lower/mid dome especially dense, upper cap sparse -> clear inside
  const N = 190;
  for (let i = 0; i < N; i++) {
    const a = i * 2.399963, u = (i + 0.5) / N, el = Math.asin(Math.sqrt(u)) * 0.94, rr = Math.cos(el) * R, yy = Math.sin(el) * R * 0.9;
    const rad = R * (0.9 + 0.1 * dfxRnd(i * 1.7 + 3));
    const x = p.x + Math.cos(a) * Math.cos(el) * rad, y = gy + Math.max(0.35, Math.sin(el) * rad * 0.92), z = p.z + Math.sin(a) * Math.cos(el) * rad;
    const L = i % 3 === 0 ? sm : (i % 3 === 1 ? v1 : v2), edge = el < 0.42 ? 1 : 0.82;
    const s0 = R * (0.32 + 0.14 * dfxRnd(i + 9)) * edge, s1 = R * (0.56 + 0.16 * dfxRnd(i * 2.3)) * edge, sh = 0.78 + 0.28 * dfxRnd(i * 3.3 + 2);
    dfxCard(L, x, y, z, Math.cos(a) * 0.08, 0.05, Math.sin(a) * 0.08, T0 + i * 0.002, TTL * 0.96, s0, s1, 0.26 * sh, 0.52 * sh, 0.15 * sh, 0.96, dfxRnd(i * 7) * 6.3, 0.25, 0, 0.015, 0.92, 0.16, 1, 1, i % 3 === 0 ? 9 : 0, i % 3 === 0 ? dfxRnd(i * 13) * 5 : 0);
  }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.3, rr = R * (0.75 + 0.22 * dfxRnd(i + 4)); dfxCard(gw, p.x + Math.cos(a) * rr, gy + 1.0 + dfxRnd(i + 2) * 2.4, p.z + Math.sin(a) * rr, 0, 0.1, 0, T0 + 0.08 + i * 0.012, TTL * 0.9, R * 0.22, R * 0.42, 0.7, 0.95, 0.28, 0.18, 0, 0.25, 0, 0.18, 0.84, 0.2, 1, 1); }
  dfxGroundAdd(grd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.75, R * 1.04, 0.22, 0.46, 0.14, 0.55, 0.12, 0.55, 0, 0);
  dfxGroundAdd(glr, p.x, gy + 0.052, p.z, T0, TTL, R * 0.85, R * 1.02, 0.7, 0.95, 0.28, 0.36, 0.12, 0.5, 0, 0);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3; dfxCard(st, p.x + Math.cos(a) * R * 0.8, gy + 1.2 + dfxRnd(i + 3) * 2.2, p.z + Math.sin(a) * R * 0.8, 0, 0.1, 0, T0 + 0.1 + i * 0.04, TTL * 0.86, 0.6, 1.5, 0.85, 1.0, 0.32, 0.16, a, 0.4, 0, 0.2, 0.82, 0.3, 1, 1); }
  const glow = dfxSprite("magic5", 0xb8ff4a, 0.22, R * 1.25); glow.position.set(p.x, gy + 1.6, p.z); scene.add(glow); fx.objs.push(glow);
  fx.tick = function (dt, age) { const g = Math.min(1, age / 1.6), d = Math.max(0, Math.min(1, (TTL - age) / 1.2)); glow.scale.setScalar(R * 1.25 * (0.4 + 0.6 * g)); glow.material.opacity = 0.2 * d * g; };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

function a18AcidPool(x, y, z, r, life) { return vpxSnakebite({ x: x, y: y, z: z }, r, life); }
function a18VipZone() { return null; }
function a18ToxWall(o, yaw0, len) { return vpxToxicScreen({ x: o.x, y: o.y || 0, z: o.z }, yaw0, len, 18); }
function a18ToxEnd(h) { dfxEnd(h); }
var b5OldA18Smoke = typeof a18Smoke === "function" ? a18Smoke : null;
var b5OldA18SmokeEnd = typeof a18SmokeEnd === "function" ? a18SmokeEnd : null;
var b5OldA18Petals = typeof a18Petals === "function" ? a18Petals : null;
function a18Smoke(p, dur, r, c1, c2, quiet) {
  const m = b5OldA18Smoke ? b5OldA18Smoke.apply(this, arguments) : null;
  try {
    if (m && (c1 === 0x2fa85a || c1 === 0x2a5a1a)) {
      m.visible = false; const mp = m.position, RR = r || 4;
      if (c1 === 0x2fa85a) m.userData.b5fx = b5DenseSmoke(mp.x, mp.y, mp.z, RR * 0.9, Math.min(3600, dur || 14), B5PAL.green);
      else m.userData.b5fx = vpxPit({ x: mp.x, y: mp.y - 1.7, z: mp.z }, RR, Math.min(3600, dur || 22));
    }
  } catch (e) { dfxErr(e); }
  return m;
}
function a18Petals(m) { try { if (m && m.userData && m.userData.b5fx) return m; } catch (e) {} return b5OldA18Petals ? b5OldA18Petals.apply(this, arguments) : m; }
function a18SmokeEnd(m) { let fx = null; try { if (m && m.userData) fx = m.userData.b5fx; } catch (e) {} const r = b5OldA18SmokeEnd ? b5OldA18SmokeEnd.apply(this, arguments) : null; if (fx) dfxEnd(fx); return r; }
// ---------- OMEN (shared dfx runtime, real CC0 textures) ----------
var b5OmH = [];
function b5OmAdd(h) { if (h) b5OmH.push(h); return h; }
function omxEnd(h) { dfxEnd(h); }
function omxReset() { while (b5OmH.length) { try { dfxEnd(b5OmH.pop()); } catch (e) {} } try { const d = document.querySelectorAll(".omxV"); for (let i = 0; i < d.length; i++) d[i].remove(); } catch (e) {} }
function b5OmPuff(p, ttl, converge) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(ttl, p.x, gy + 0.7, p.z);
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 34, false), vp = dfxLayer(fx, "vapor3", "norm", "bill", 36, false), tw = dfxLayer(fx, "magic5", "add", "bill", 22, false), ar = dfxLayer(fx, "arc2", "add", "ground", 10, false), gr = dfxLayer(fx, "vapor3", "norm", "ground", 8, false);
  const N = 46;
  for (let i = 0; i < N; i++) {
    const a = i * 2.3999, el = (dfxRnd(i * 1.9 + 2) - 0.35) * 1.7, rr = 0.45 + dfxRnd(i * 2.7 + 5) * 1.35;
    const dx = Math.cos(a) * Math.cos(el), dz = Math.sin(a) * Math.cos(el), dy = Math.max(-0.1, Math.sin(el) + 0.35);
    const x = p.x + dx * rr, y = gy + 0.3 + Math.max(0, dy) * rr * 1.15, z = p.z + dz * rr;
    const outV = converge ? -rr * 1.8 : rr * 1.5;
    dfxCard(i % 2 ? sm : vp, x, y, z, dx * outV * 0.9, (converge ? 0.5 : 1.0) + dfxRnd(i + 4) * 0.7, dz * outV * 0.9, T0 + i * 0.004, ttl * (0.72 + 0.2 * dfxRnd(i + 7)), 0.85, 1.65, 0.11, 0.095, 0.2, 0.96, dfxRnd(i * 5) * 6.3, 0.9, 0, 0.09, 0.62, 0.2, 1, 1, i % 2 ? 9 : 0, i % 2 ? dfxRnd(i * 3) * 5 : 0);
    if (i % 6 === 0) dfxCard(tw, x, y + 0.35, z, dx * outV * 0.6, 0.45, dz * outV * 0.6, T0 + 0.02 + i * 0.004, ttl * 0.62, 0.5, 1.3, 0.26, 0.16, 0.56, 0.26, a, 1.8, 0, 0.1, 0.55, 0.3, 1, 1);
  }
  dfxGroundAdd(ar, p.x, gy + 0.055, p.z, T0, ttl * 0.7, 0.4, 2.8, 0.36, 0.26, 0.78, 0.55, 0.08, 0.45, 0, 0);
  dfxGroundAdd(gr, p.x, gy + 0.045, p.z, T0, ttl, 0.8, 2.2, 0.06, 0.05, 0.12, 0.65, 0.12, 0.5, 0, 0);
  const core = dfxSprite("magic5", 0x4a32a8, 0.4, 2.0); core.position.set(p.x, gy + 0.75, p.z); scene.add(core); fx.objs.push(core);
  fx.tick = function (dt, age) { const k = Math.min(1, age / ttl), s = converge ? 1.3 - 0.9 * k : 0.7 + 0.5 * k; core.scale.setScalar(2.0 * s); core.material.opacity = 0.34 * Math.max(0, 1 - k); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }
function omxStepVanish(p) { return b5OmAdd(b5OmPuff(p, 0.85, false)); }
function omxStepArrive(p) { return b5OmAdd(b5OmPuff(p, 0.75, true)); }
function omxStepMark(p) { return omxStepArrive(p); }

// Paranoia: dark shadow projectile flying forward with dark trail and violet/cyan core.
function omxParanoiaBolt(o, d, t) { try {
  o = dfxPP(o); const dx = d && d.x || 0, dy = d && d.y || 0, dz = d && d.z || 0, L0 = Math.hypot(dx, dy, dz) || 1, ux = dx / L0, uy = dy / L0, uz = dz / L0;
  const age0 = Number.isFinite(t) && t > 0 ? t : 0, SPEED = 20, RANGE = 25, TTL = Math.max(0.06, 1.48 - age0), T0 = dfxU.value, G = ifxGeos();
  const root = new THREE.Group(); root.position.set(o.x + ux * SPEED * age0, o.y + uy * SPEED * age0, o.z + uz * SPEED * age0);
  b5Mesh(root, G.sph, dfxMeshMat(null, "norm", 0x0d0818, 0.96, false), 0.34, 0.28, 0.75, 0, 0, 0, 0, Math.atan2(ux, uz), 0);
  b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0x6a3cff, 0.55, false), 0.26, 0.2, 0.5, 0, 0.02, 0, 0, Math.atan2(ux, uz), 0);
  const eye = b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0x9ef2ff, 0.95, false), 0.1, 0.08, 0.17, 0, 0.02, -0.18 * Math.sin(Math.atan2(ux, uz)), 0, 0, 0);
  const gl = dfxSprite("magic5", 0x6a3cff, 0.55, 1.7); root.add(gl);
  scene.add(root);
  const fx = dfxNew(TTL, root.position.x, root.position.y, root.position.z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 90, true), sm = dfxLayer(fx, "smoke", "norm", "bill", 44, true), tw = dfxLayer(fx, "magic5", "add", "bill", 54, true), sp = dfxLayer(fx, "spark4", "add", "bill", 30, true);
  // pre-laid trail along path up to current position + tick emission ahead
  for (let i = 0; i < 14; i++) { const back = (i / 14) * 7; const x = root.position.x - ux * back, y = root.position.y - uy * back, z = root.position.z - uz * back;
    dfxCard(i % 2 ? tr : sm, x + (dfxRnd(i) - 0.5) * 0.25, y + (dfxRnd(i + 3) - 0.5) * 0.25, z + (dfxRnd(i + 5) - 0.5) * 0.25, -ux * 0.2, 0.15, -uz * 0.2, T0 - Math.min(age0, 0.35) + i * 0.01, 0.42 + i * 0.015, 0.35, 1.15, 0.06, 0.045, 0.12, 0.68, dfxRnd(i * 5) * 6.3, 1.0, 0, 0.08, 0.55, 0.35, 1, 1);
    if (i % 2 === 0) dfxCard(tw, x, y, z, 0, 0.1, 0, T0 + i * 0.01, 0.34, 0.42, 0.98, 0.48, 0.24, 0.95, 0.42, 0, 1.8, 0, 0.1, 0.5, 0.3, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) { const a = age + age0, dist = Math.min(RANGE, a * SPEED), vis = dist >= RANGE ? Math.max(0, 1 - (a - RANGE / SPEED) / 0.2) : 1;
    root.position.set(o.x + ux * dist, o.y + uy * dist, o.z + uz * dist); fx.cx = root.position.x; fx.cy = root.position.y; fx.cz = root.position.z; root.visible = dist > 0.15 && vis > 0.02;
    gl.material.opacity = 0.5 * vis; eye.material.opacity = 0.95 * vis; root.scale.setScalar(0.9 + 0.15 * Math.sin(age * 20));
    const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.028;
      for (let k = 0; k < 2; k++) { const off = (dfxRnd(age * 7 + k * 3.1) - 0.5) * 0.45; dfxCardEmit(tr, root.position.x - ux * 0.4 + off, root.position.y + (dfxRnd(age * 9 + k) - 0.5) * 0.45, root.position.z - uz * 0.4 + off, -ux * 0.8, 0.2, -uz * 0.8, s, 0.42, 0.35, 1.15, 0.06, 0.045, 0.12, 0.7 * vis, dfxRnd(age * 13 + k) * 6.3, 1.2, 0, 0.1, 0.55, 0.35, 1, 1);
        if (k === 1) dfxCardEmit(tw, root.position.x, root.position.y, root.position.z, -ux * 0.4 + (dfxRnd(age * 17) - 0.5) * 0.5, 0.25, -uz * 0.4 + (dfxRnd(age * 19) - 0.5) * 0.5, s, 0.34, 0.42, 0.95, 0.46, 0.24, 0.95, 0.42 * vis, 0, 2.0, 0, 0.1, 0.5, 0.3, 1, 1); }
      if (Math.sin(age * 8) > 0.5) dfxCardEmit(sp, root.position.x, root.position.y, root.position.z, -ux * 0.5 + (dfxRnd(age * 23) - 0.5) * 1.0, 0.4, -uz * 0.5 + (dfxRnd(age * 29) - 0.5) * 1.0, s, 0.32, 0.13, 0.04, 0.62, 0.36, 1.0, 0.85 * vis, 0, 3.4, 1, 0.05, 0.45, 0.45, 1, 1); }
    fx.cy = root.position.y; };
  return b5OmAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Dark Cover: dense dark smoke ball with dark rim (shared dense smoke, no glass bubble).
function omxCoverDome(p, r, seconds) { try {
  p = dfxPP(p); const R = r || 4.1, ttl = Math.max(0.8, seconds || 15);
  return b5OmAdd(b5DenseSmoke(p.x, p.y, p.z, R, ttl, B5PAL.dark));
} catch (e) { dfxErr(e); return null; } }

// From the Shadows: dark pool on the ground with a dark re-forming column and violet core.
function omxShadowsTP(p, options) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, ttl = 1.7, fx = dfxNew(ttl, p.x, gy + 0.8, p.z);
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 54, false), vp = dfxLayer(fx, "vapor3", "norm", "bill", 54, false), tw = dfxLayer(fx, "magic5", "add", "bill", 34, false), ar = dfxLayer(fx, "arc1", "add", "bill", 20, false);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 22, false), gl = dfxLayer(fx, "magic5", "add", "ground", 16, false), garc = dfxLayer(fx, "arc2", "add", "ground", 12, false), rl = dfxLayer(fx, "light1", "add", "ground", 12, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, ttl, 0.7, 3.4, 0.04, 0.03, 0.09, 0.92, 0.1, 0.4, 0, 0.6);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, ttl * 0.85, 0.45, 2.6, 0.42, 0.2, 0.82, 0.42, 0.12, 0.45, 0, 0);
  dfxGroundAdd(garc, p.x, gy + 0.058, p.z, T0 + 0.02, 1.0, 0.4, 3.0, 0.5, 0.32, 0.95, 0.55, 0.08, 0.5, 0, 0);
  dfxGroundAdd(rl, p.x, gy + 0.05, p.z, T0, ttl, 0.6, 2.8, 0.1, 0.08, 0.22, 0.35, 0.12, 0.55, 0, 0);
  for (let i = 0; i < 42; i++) { const a = i * 2.3999, rr = 0.3 + dfxRnd(i * 1.7 + 3) * 1.5, h = 0.2 + dfxRnd(i + 5) * 2.4;
    dfxCard(i % 2 ? sm : vp, p.x + Math.cos(a) * rr * (1 - h * 0.1), gy + h, p.z + Math.sin(a) * rr * (1 - h * 0.1), Math.cos(a) * -0.15, 0.65 + dfxRnd(i + 7) * 0.55, Math.sin(a) * -0.15, T0 + i * 0.006, 0.95 + dfxRnd(i) * 0.35, 0.55, 1.35, 0.05, 0.04, 0.1, 0.92, dfxRnd(i * 5) * 6.3, 0.8, 0, 0.12, 0.6, 0.2, 1, 1.25, i % 2 ? 8 : 0, i % 2 ? dfxRnd(i * 3) * 5 : 0);
    if (i % 3 === 0) dfxCard(tw, p.x + Math.cos(a) * rr * 0.7, gy + h, p.z + Math.sin(a) * rr * 0.7, Math.cos(a) * -0.1, 0.6, Math.sin(a) * -0.1, T0 + 0.03 + i * 0.007, 0.8, 0.4, 1.0, 0.44, 0.22, 0.86, 0.42, a, 1.6, 0, 0.12, 0.55, 0.3, 1, 1);
    if (i % 5 === 0) dfxCard(ar, p.x + Math.cos(a) * rr * 0.8, gy + h, p.z + Math.sin(a) * rr * 0.8, Math.cos(a) * 0.2, 0.5, Math.sin(a) * 0.2, T0 + 0.05 + i * 0.006, 0.55, 0.32, 0.7, 0.52, 0.26, 0.9, 0.5, a, 2.2, 0, 0.08, 0.5, 0.35, 1, 1.4); }
  const core = b5Mesh(null, ifxGeos().sph, dfxMeshMat(null, "add", 0x7a5cff, 0.85, false), 0.16, 0.26, 0.16, p.x, gy + 0.75, p.z); scene.add(core); fx.objs.push(core);
  const glow = dfxSprite("magic5", 0x6a4cff, 0.5, 2.2); glow.position.set(p.x, gy + 0.8, p.z); scene.add(glow); fx.objs.push(glow);
  fx.tick = function (dt, age) { const g = Math.min(1, age / 0.45), die = Math.max(0, Math.min(1, (ttl - age) / 0.4)); core.scale.set(0.16 * (0.4 + 0.9 * g), 0.26 * (0.4 + 1.2 * g) * die, 0.16 * (0.4 + 0.9 * g)); core.position.y = gy + 0.55 + 0.6 * g; glow.scale.setScalar(2.2 * (0.4 + 0.6 * g)); glow.material.opacity = 0.45 * die; };
  return b5OmAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
// ---------- ASTRA (shared dfx runtime, real CC0 textures) ----------
var b5AsH = [];
function b5AsAdd(h) { if (h) b5AsH.push(h); return h; }
function asxEnd(h) { dfxEnd(h); }
function asxReset() { while (b5AsH.length) { try { dfxEnd(b5AsH.pop()); } catch (e) {} } }

function asxStar(p) { try {
  p = dfxPP(p); const T0 = dfxU.value, fx = dfxNew(1e9, p.x, p.y, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, p.y, p.z);
  const core = b5Mesh(root, G.oct === undefined ? (G.oct = new THREE.OctahedronGeometry(1)) : G.oct, dfxMeshMat(null, "add", 0xc8b0ff, 0.95, false), 0.22, 0.32, 0.22, 0, 0, 0);
  b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0x8a5ff0, 0.35, false), 0.42, 0.42, 0.42, 0, 0, 0);
  const band = b5Mesh(root, new THREE.TorusGeometry(1, 0.05, 8, 40), dfxMeshMat(null, "add", 0xffd24a, 0.7, false), 0.62, 0.62, 0.62, 0, 0, 0, Math.PI / 2.4, 0, 0);
  root.children[root.children.length - 2].userData = {};
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const gl = dfxLayer(fx, "magic5", "add", "bill", 10, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), gr = dfxLayer(fx, "magic5", "add", "ground", 4, false);
  for (let i = 0; i < 3; i++) dfxCard(st, p.x + (i - 1) * 0.3, p.y + 0.15 + i * 0.1, p.z + (i % 2 ? 0.2 : -0.2), 0, 0.06, 0, T0 + i * 0.05, 1.4, 0.35, 0.55, 1.0, 0.88, 0.5, 0.8, i, 0.6, 0, 0.15, 0.7, 0.2, 1, 1);
  dfxCard(gl, p.x, p.y, p.z, 0, 0, 0, T0, 1.2, 0.9, 1.5, 0.5, 0.32, 0.9, 0.28, 0, 0.3, 0, 0.15, 0.7, 0.2, 1, 1);
  dfxGroundAdd(gr, p.x, p.y + 0.05, p.z, T0, 1.4, 0.5, 1.4, 0.45, 0.28, 0.8, 0.35, 0.12, 0.5, 0, 0);
  fx.tick = function (dt, age) { core.rotation.y += dt * 1.6; core.rotation.x += dt * 0.5; core.position.y = Math.sin(age * 1.8) * 0.08; band.rotation.z += dt * 2.2; };
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Gravity Well: purple star pulling inward, rotating rings + converging spiral cards.
function asxGravityWell(p, r, opts) { try {
  p = dfxPP(p); const R = r || 3.5, O = opts || {}, delay = O.delay != null ? O.delay : 0.75, L1 = O.life != null ? O.life : 2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = delay + L1 + 0.5, G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  const star = b5Mesh(root, G.oct, dfxMeshMat(null, "add", 0xe8dcff, 0.95, false), 0.28, 0.42, 0.28, 0, 0.9, 0);
  const glow = dfxSprite("star3", 0xffd24a, 0.95, 1.7); glow.position.set(0, 0.95, 0); root.add(glow);
  const r1 = b5Mesh(root, new THREE.TorusGeometry(1, 0.035, 8, 48), dfxMeshMat(null, "add", 0xb088f8, 0.75, false), R * 0.62, R * 0.62, R * 0.62, 0, 0.35, 0, Math.PI / 2 + 0.25, 0, 0);
  const r2 = b5Mesh(root, new THREE.TorusGeometry(1, 0.028, 8, 48), dfxMeshMat(null, "add", 0xffd870, 0.65, false), R * 0.34, R * 0.34, R * 0.34, 0, 0.75, 0, Math.PI / 2 - 0.3, 0, 0);
  scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + 0.8, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { r1.geometry.dispose(); r2.geometry.dispose(); } catch (e) {} }];
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 20, false), gl = dfxLayer(fx, "magic5", "add", "ground", 18, false), sw = dfxLayer(fx, "magic5", "add", "ground", 20, false), gw = dfxLayer(fx, "magic5", "add", "bill", 24, false), st = dfxLayer(fx, "star3", "add", "bill", 14, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0 + 0.15, delay + L1, R * 0.6, R * 1.0, 0.14, 0.07, 0.3, 0.78, 0.14, 0.35, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0 + 0.15, delay + L1, R * 0.4, R * 0.92, 0.44, 0.2, 0.82, 0.55, 0.12, 0.4, 0, 0);
  for (let i = 0; i < 16; i++) { const a = i * 2.3999, rr = R * (0.35 + 0.55 * dfxRnd(i + 3)), b = T0 + delay + 0.05 + i * 0.02; dfxCard(sw, p.x + Math.cos(a) * rr, gy + 0.07, p.z + Math.sin(a) * rr, -Math.cos(a) * rr / (L1 * 0.8), 0, -Math.sin(a) * rr / (L1 * 0.8), b, L1 * 0.8, 0.5, 0.22, 0.64, 0.34, 0.95, 0.6, a, 2.2, 0, 0.1, 0.7, 0.4, 1, 1); }
  for (let i = 0; i < 18; i++) { const a = i * 2.4, rr = R * (0.55 + 0.35 * dfxRnd(i + 5)), h = 0.25 + dfxRnd(i + 7) * 1.5; dfxCard(gw, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.cos(a) * rr * 0.45, 0.15, -Math.sin(a) * rr * 0.45, T0 + delay + i * 0.02, L1 * 0.75, 0.45, 0.85, 0.5, 0.3, 0.86, 0.36, a, 1.8, 0, 0.14, 0.55, 0.35, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = i * 0.785; dfxCard(st, p.x + Math.cos(a) * R * 0.42, gy + 0.9 + dfxRnd(i + 3) * 0.5, p.z + Math.sin(a) * R * 0.42, 0, 0.15, 0, T0 + delay + 0.05 + i * 0.04, L1 * 0.8, 0.3, 0.6, 0.85, 0.9, 1.0, 0.65, a, 0.8, 0, 0.15, 0.7, 0.25, 1, 1); }
  fx.tick = function (dt, age) { const grow = Math.min(1, Math.max(0, age / Math.max(0.1, delay))), act = age < delay ? 0.35 + 0.65 * grow : 1, die = age > delay + L1 ? Math.max(0, 1 - (age - delay - L1) / 0.45) : 1;
    const s = Math.max(0.02, (0.35 + 0.65 * act) * die); root.scale.setScalar(s); root.rotation.y -= dt * 2.2; r1.rotation.z -= dt * 2.8; r2.rotation.z += dt * 3.4; star.rotation.y += dt * 1.9;
    glow.material.opacity = 0.95 * act * die; glow.scale.setScalar(1.7 * (0.8 + 0.18 * Math.sin(age * 9))); };
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Nova Pulse: purple charge swirl then expanding shock ring + tall violet-pink pulse column/star flare.
function asxNovaPulse(p, r, opts) { try {
  p = dfxPP(p); const R = r || 4.5, O = opts || {}, delay = O.delay != null ? O.delay : 1.25, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = delay + 1.35, fx = dfxNew(TTL, p.x, gy + 1.2, p.z);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 20, false), sw = dfxLayer(fx, "magic5", "add", "ground", 24, false), ring = dfxLayer(fx, "magic5", "add", "ground", 16, false), col = dfxLayer(fx, "magic5", "add", "bill", 34, false), sm = dfxLayer(fx, "vapor2", "add", "bill", 26, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), fl = dfxLayer(fx, "flare1", "add", "bill", 6, false), glr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.3, R * 0.72, 0.14, 0.07, 0.3, 0.7, 0.12, 0.5, 0, 0);
  for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = R * 0.52; dfxCard(sw, p.x + Math.cos(a) * rr, gy + 0.06, p.z + Math.sin(a) * rr, -Math.cos(a) * rr * 0.5, 0, -Math.sin(a) * rr * 0.5, T0 + 0.05 + i * 0.03, Math.max(0.4, delay - 0.05), 0.55, 0.3, 0.55, 0.28, 0.9, 0.55, a, 2.6, 0, 0.1, 0.8, 0.4, 1, 1); }
  // detonation ground shock rings
  dfxGroundAdd(ring, p.x, gy + 0.07, p.z, T0 + delay, 0.65, R * 0.25, R * 2.1, 0.8, 0.48, 1.0, 0.75, 0.06, 0.55, 0, 0);
  dfxGroundAdd(sw, p.x, gy + 0.065, p.z, T0 + delay + 0.02, 0.55, R * 0.2, R * 1.4, 0.5, 0.24, 0.85, 0.5, 0.08, 0.5, 0, 0);
  dfxGroundAdd(glr, p.x, gy + 0.075, p.z, T0 + delay, 0.7, R * 0.4, R * 1.5, 0.65, 0.36, 0.95, 0.42, 0.1, 0.5, 0, 0);
  // eruption column cards (tall, vertical) + flare
  for (let i = 0; i < 18; i++) { const a = i * 2.3999, rr = 0.15 + dfxRnd(i + 3) * 0.7, h = 0.4 + dfxRnd(i + 5) * 3.6;
    dfxCard(col, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 1.6 + dfxRnd(i + 7) * 1.2, Math.sin(a) * 0.25, T0 + delay + i * 0.006, 0.55, 0.7, 2.1, 0.62, 0.26, 0.92, 0.78, a, 1.2, 0, 0.06, 0.5, 0.3, 1, 1.35); }
  for (let i = 0; i < 10; i++) { const a = i * 2.4, rr = 0.25 + dfxRnd(i + 9) * 0.9; dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.5 + dfxRnd(i + 2) * 1.7, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 1.8, Math.sin(a) * 0.2, T0 + delay + 0.02 + i * 0.008, 0.65, 0.8, 2.2, 0.55, 0.24, 0.85, 0.45, a, 1.0, 0, 0.08, 0.55, 0.3, 1, 1.3); }
  dfxCard(fl, p.x, gy + 1.4, p.z, 0, 0, 0, T0 + delay, 0.4, 1.2, 4.0, 0.85, 0.42, 1.0, 0.9, 0, 1.6, 0, 0.04, 0.35, 0.4, 1, 1);
  dfxCard(st, p.x, gy + 1.2, p.z, 0, 0, 0, T0 + delay + 0.02, 0.45, 0.7, 2.8, 0.78, 0.66, 1.0, 0.9, 0, 2.0, 0, 0.05, 0.35, 0.4, 1, 1);
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Nebula: dense purple smoke star (shared dense smoke + star sparkles + warm core at the base).
function asxNebulaSmoke(p, dur, r, opts) { try {
  p = dfxPP(p); const R = r || 4.15, TTL = Math.max(1.5, dur || 14), gy = dfxGY(p.x, p.z, p.y), cy = gy + R * 0.52;
  const h = b5DenseSmoke(p.x, cy, p.z, R, TTL, B5PAL.purple);
  if (h) { const fx = h.fx, T0 = dfxU.value;
    const sm = dfxLayer(fx, "magic5", "add", "bill", 26, false), st = dfxLayer(fx, "star3", "add", "bill", 18, false), warm = dfxLayer(fx, "flare1", "add", "bill", 6, false);
    for (let i = 0; i < 10; i++) { const a = i * 2.4, yy = (dfxRnd(i * 1.7 + 3) - 0.5) * R * 0.8, rr = R * (0.55 + 0.2 * dfxRnd(i + 5)); dfxCard(st, p.x + Math.cos(a) * rr, cy + yy, p.z + Math.sin(a) * rr, 0, 0.06, 0, T0 + 0.1 + i * 0.03, TTL * 0.85, 0.45, 1.2, 0.88, 0.82, 1.0, 0.7, a, 0.5, 0, 0.18, 0.8, 0.3, 1, 1); }
    dfxCard(warm, p.x, gy + 1.3, p.z, 0, 0, 0, T0 + 0.1, TTL * 0.5, 1.2, 2.4, 0.9, 0.46, 0.2, 0.32, 0, 0.4, 0, 0.2, 0.8, 0.25, 1, 1); }
  return b5AsAdd(h);
} catch (e) { dfxErr(e); return null; } }
function asxNebula(p, r, life, opts) { return asxNebulaSmoke(p, life, r, opts); }

// Cosmic Divide: long dark starry curtain across the map with bright violet edges and end pillars.
function asxCosmicDivide(p, yaw, halfLen, life) { try {
  p = dfxPP(p); const HL = halfLen || 30, L = HL * 2, TTL = Math.max(3, life || 20), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, H = 5.8, TH = 0.8, Y = yaw || 0;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = -Y;
  const boxG = new THREE.BoxGeometry(L, H, TH);
  const wall = b5Mesh(root, boxG, dfxMeshMat("vapor3", "norm", 0x1a0d38, 0.96, false), 1, 1, 1, 0, H / 2, 0); wall.renderOrder = 4;
  const inner = b5Mesh(root, boxG, dfxMeshMat(null, "norm", 0x0c061f, 0.94, false), 0.996, 0.96, 0.6, 0, H / 2, 0); inner.renderOrder = 3;
  const top = b5Mesh(root, new THREE.BoxGeometry(L, 0.16, 0.34), dfxMeshMat(null, "add", 0xa88cff, 0.6, false), 1, 1, 1, 0, H + 0.06, 0); top.renderOrder = 7;
  const base = b5Mesh(root, new THREE.BoxGeometry(L, 0.14, 0.34), dfxMeshMat(null, "add", 0x8a5ee0, 0.5, false), 1, 1, 1, 0, 0.1, 0); base.renderOrder = 7;
  scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + H / 2, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { boxG.dispose(); top.geometry.dispose(); base.geometry.dispose(); } catch (e) {} }];
  const st = dfxLayer(fx, "star3", "add", "bill", 150, false), sp = dfxLayer(fx, "spark4", "add", "bill", 120, false), gw = dfxLayer(fx, "magic5", "add", "bill", 54, false), grd = dfxLayer(fx, "vapor3", "norm", "ground", 22, false), glr = dfxLayer(fx, "light1", "add", "ground", 14, false);
  const cs = Math.cos(-Y), sn = Math.sin(-Y);
  function W(lx, lz) { return { x: p.x + lx * cs + lz * sn, z: p.z - lx * sn + lz * cs }; }
  for (let i = 0; i < 110; i++) { const u = (dfxRnd(i * 2.3 + 1) - 0.5) * L, h = 0.3 + dfxRnd(i * 1.7 + 4) * (H - 0.5), side = i % 2 ? 1 : -1, q = W(u, side * (TH * 0.55));
    if (i % 3 === 0) dfxCard(st, q.x, gy + h, q.z, 0, 0.04, 0, T0 + 0.1 + i * 0.004, TTL * 0.94, 0.28 + dfxRnd(i + 7) * 0.35, 0.35 + dfxRnd(i + 7) * 0.4, 0.92, 0.9, 1.0, 0.78 + 0.18 * dfxRnd(i + 9), dfxRnd(i) * 6.3, 0.3, 0, 0.14, 0.86, 0.2, 1, 1);
    else dfxCard(sp, q.x, gy + h, q.z, 0, 0.03, 0, T0 + 0.1 + i * 0.004, TTL * 0.94, 0.12, 0.2, 0.85, 0.78, 1.0, 0.8, 0, 0.2, 0, 0.14, 0.86, 0.2, 1, 1); }
  for (let i = 0; i < 24; i++) { const u = (dfxRnd(i * 3.7 + 11) - 0.5) * L, h = 0.8 + dfxRnd(i + 5) * (H - 1.2), side = i % 2 ? 1 : -1, q = W(u, side * (TH * 0.62));
    dfxCard(gw, q.x, gy + h, q.z, 0, 0.06, 0, T0 + 0.1 + i * 0.015, TTL * 0.9, 1.6, 2.6, 0.46, 0.26, 0.85, 0.26, dfxRnd(i * 5) * 6.3, 0.3, 0, 0.16, 0.85, 0.2, 1, 1); }
  for (let i = 0; i < 12; i++) { const u = (i / 11 - 0.5) * L, q = W(u, 0); dfxGroundAdd(grd, q.x, gy + 0.045, q.z, T0, TTL, 1.0, 2.0, 0.16, 0.08, 0.34, 0.5, 0.12, 0.55, 0, 0); dfxGroundAdd(glr, q.x, gy + 0.052, q.z, T0, TTL, 0.7, 1.4, 0.55, 0.32, 0.92, 0.22, 0.12, 0.55, 0, 0); }
  // end light pillars
  const p1 = W(-HL, 0), p2 = W(HL, 0);
  const pg = new THREE.CylinderGeometry(0.75, 0.95, H * 1.7, 14, 1, true); fx.doneFns.push(function () { try { pg.dispose(); } catch (e) {} });
  const pill = [b5Mesh(null, pg, dfxMeshMat(null, "add", 0x8a5af0, 0.28, false), 1, 1, 1, p1.x, gy + H * 0.85, p1.z), b5Mesh(null, pg, dfxMeshMat(null, "add", 0x8a5af0, 0.28, false), 1, 1, 1, p2.x, gy + H * 0.85, p2.z)];
  for (let i = 0; i < 2; i++) { pill[i].renderOrder = 6; scene.add(pill[i]); fx.objs.push(pill[i]); }
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.6), g = 1 - Math.pow(1 - grow, 3), die = Math.min(1, (TTL - age) / 0.6); root.scale.y = Math.max(0.02, g * (0.3 + 0.7 * die)); };
  return b5AsAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
// ---------- HARBOR (shared dfx runtime, real CC0 textures) ----------
var b5HbH = [];
function b5HbAdd(h) { if (h) b5HbH.push(h); return h; }
function hbxEnd(h) { dfxEnd(h); }
function hbxReset() { while (b5HbH.length) { try { dfxEnd(b5HbH.pop()); } catch (e) {} } }

// Thrown water orb (Cascade / Storm Surge cast) with splash trail.
function hbxSurgeOrb(p0) { try {
  const G = ifxGeos(), root = new THREE.Group(); if (p0) root.position.set(p0.x, p0.y || 1, p0.z);
  const orb = b5Mesh(root, G.sph, dfxMeshMat("vapor3", "norm", 0x9be8ee, 0.8, false), 0.28, 0.28, 0.28, 0, 0, 0);
  b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0xbff6fa, 0.65, false), 0.13, 0.13, 0.13, 0, 0, 0);
  const gl = dfxSprite("magic5", 0x7adce8, 0.5, 1.0); root.add(gl);
  scene.add(root);
  const fx = dfxNew(600, root.position.x, root.position.y, root.position.z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "vapor2", "norm", "bill", 40, true), sp = dfxLayer(fx, "spark1", "add", "bill", 26, true);
  fx._ne = 0; fx.tick = function (dt, age) { orb.rotation.y += dt * 3; const p = root.position, s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.04;
    for (let k = 0; k < 2; k++) { dfxCardEmit(tr, p.x + (dfxRnd(age * 7 + k) - 0.5) * 0.2, p.y + (dfxRnd(age * 9 + k) - 0.5) * 0.2, p.z + (dfxRnd(age * 11 + k) - 0.5) * 0.2, (dfxRnd(age * 13 + k) - 0.5) * 0.3, -0.35, (dfxRnd(age * 17 + k) - 0.5) * 0.3, s, 0.4, 0.22, 0.62, 0.62, 0.86, 0.92, 0.55, 0, 1.2, 0, 0.1, 0.5, 0.35, 1, 1);
      if (k === 1) dfxCardEmit(sp, p.x, p.y, p.z, (dfxRnd(age * 21) - 0.5) * 0.6, 0.2, (dfxRnd(age * 25) - 0.5) * 0.6, s, 0.3, 0.1, 0.04, 0.75, 0.95, 1.0, 0.7, 0, 3.0, 2, 0.05, 0.45, 0.45, 1, 1); } } };
  const h = dfxHandle(fx);
  h.setPos = function (p) { try { root.position.set(p.x, p.y, p.z); fx.cx = p.x; fx.cy = p.y; fx.cz = p.z; } catch (e) {} };
  h.move = function (x, y, z) { root.position.set(x, y, z); fx.cx = x; fx.cy = y; fx.cz = z; };
  return b5HbAdd(h);
} catch (e) { dfxErr(e); return null; } }

// Cascade: rolling wall of water with foam crest, advances forward.
function hbxCascade(p, r, life, yaw) { try {
  p = dfxPP(p); const W = r || 7, D = life && life.dist ? life.dist : 12, TTL = 2.2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, Y = yaw || 0;
  const ux = Math.sin(Y), uz = Math.cos(Y), sx = -uz, sz = ux, H = 2.5, Rc = W * 0.9, TH = W / Rc;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = Y;
  const geo = new THREE.CylinderGeometry(Rc, Rc + 0.5, H, 28, 3, true, -TH / 2, TH); geo.translate(0, H / 2, -Rc); scene.add(root);
  const wall = b5Mesh(root, geo, dfxMeshMat("vapor3", "norm", 0x2f9ab8, 0.9, false), 1, 1, 1, 0, 0, 0); wall.renderOrder = 4;
  const inner = b5Mesh(root, geo, dfxMeshMat(null, "norm", 0x0e5b7a, 0.82, false), 0.985, 0.96, 0.98, 0, 0, -0.04); inner.renderOrder = 3;
  const lipG = new THREE.CylinderGeometry(Rc + 0.18, Rc + 0.38, 0.55, 28, 1, true, -TH / 2, TH); lipG.translate(0, H - 0.2, -Rc + 0.1); const lip = b5Mesh(root, lipG, dfxMeshMat("smoke", "norm", 0xeafcff, 0.92, false), 1, 1, 1, 0, 0, 0); lip.renderOrder = 6;
  const fx = dfxNew(TTL, p.x, gy + 1.2, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { geo.dispose(); lipG.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 80, true), vp = dfxLayer(fx, "vapor3", "norm", "bill", 60, true), gw = dfxLayer(fx, "magic5", "add", "bill", 24, true), tg = dfxLayer(fx, "vapor3", "norm", "ground", 50, true), rl = dfxLayer(fx, "light1", "add", "ground", 20, true);
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) { const k = Math.min(1, age / TTL), e = 1 - Math.pow(1 - k, 2), px = p.x + ux * D * e, pz = p.z + uz * D * e, die = Math.min(1, age / 0.15) * Math.min(1, (TTL - age) / 0.45);
    root.position.set(px, gy, pz); fx.cx = px; fx.cz = pz; root.visible = die > 0.02; root.scale.setScalar(0.7 + 0.3 * Math.min(1, age / 0.4));
    const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.04;
      for (let i = 0; i < 4; i++) { const off = (dfxRnd(age * 7 + i * 3.1) - 0.5) * W * 0.95, h = 0.25 + dfxRnd(age * 11 + i * 5) * 2.3, back = 0.15 + dfxRnd(age * 13 + i) * 0.7, wx = px + sx * off - ux * back, wz = pz + sz * off - uz * back;
        dfxCardEmit(i % 2 ? sm : vp, wx, gy + h, wz, -ux * 0.5 + (dfxRnd(age * 17 + i) - 0.5) * 0.35, 0.3 + dfxRnd(age * 19 + i) * 0.3, -uz * 0.5 + (dfxRnd(age * 23 + i) - 0.5) * 0.35, s, 0.52, 0.8, 1.75, 0.68, 0.88, 0.95, 0.82 * die, dfxRnd(age * 29 + i) * 6.3, 0.9, 0, 0.08, 0.55, 0.25, 1, 1, i % 2 ? 9 : 0, i % 2 ? dfxRnd(i * 3) * 4 : 0);
        if (i === 0) dfxCardEmit(gw, px + sx * off + ux * 0.1, gy + h * 0.7, pz + sz * off + uz * 0.1, ux * 0.2, 0.2, uz * 0.2, s, 0.35, 0.5, 1.0, 0.72, 0.94, 1.0, 0.3 * die, 0, 1.4, 0, 0.1, 0.5, 0.3, 1, 1); } }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.07; for (let i = 0; i < 3; i++) { const off = (i - 1) * W * 0.42; dfxCardEmit(tg, px + sx * off - ux * 0.4, gy + 0.05, pz + sz * off - uz * 0.4, -ux * 0.25, 0, -uz * 0.25, s, 0.5, 0.9, 2.2, 0.16, 0.42, 0.54, 0.65 * die, dfxRnd(age * 53 + i) * 6.3, 0.5, 0, 0.15, 0.5, 0.2, 1, 1);
      dfxCardEmit(rl, px + sx * off, gy + 0.055, pz + sz * off, 0, 0, 0, s, 0.32, 0.9, 2.0, 0.4, 0.65, 0.82, 0.24 * die, 0, 0, 0, 0.12, 0.4, 0, 1, 1.7); } } };
  return b5HbAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
function hbxSurge(p, r, life) { return hbxCascade(p, r, life, 0); }

// High Tide: long water wall extending behind the wall head; handle.setPos/setDir follow the caller.
function hbxHighTide(p0, yaw0, opts) { try {
  const O = opts || {}, L = O.dist || 18, W = O.width || 9, H = O.height || 4.2, TTL = Math.max(2, O.life || 12) + 0.8, T0 = dfxU.value;
  const pc = p0 ? dfxPP(p0) : { x: 0, y: 0, z: 0 }, gy = dfxGY(pc.x, pc.z, pc.y);
  const root = new THREE.Group(); root.position.set(pc.x, gy, pc.z); root.rotation.y = yaw0 || 0;
  const Rr = L * 0.7, THw = W / Rr;
  const boxG = new THREE.CylinderGeometry(Rr, Rr + 0.25, H, 28, 3, true, -THw / 2, THw); boxG.translate(0, H / 2, -Rr);
  const wall = b5Mesh(root, boxG, dfxMeshMat("vapor3", "norm", 0x2a86a6, 0.72, false), 1, 1, 1, 0, 0, 0); wall.renderOrder = 4;
  const inner = b5Mesh(root, boxG, dfxMeshMat(null, "norm", 0x0b4664, 0.34, false), 0.985, 0.94, 0.985, 0, 0, -0.02); inner.renderOrder = 3;
  const lipG = new THREE.CylinderGeometry(Rr + 0.12, Rr + 0.28, 0.32, 28, 1, true, -THw / 2, THw); lipG.translate(0, H - 0.02, -Rr);
  const lip = b5Mesh(root, lipG, dfxMeshMat("smoke", "norm", 0xe8fbff, 0.82, false), 1, 1, 1, 0, 0, 0); lip.renderOrder = 6;
  scene.add(root);
  const fx = dfxNew(TTL, pc.x - Math.sin(yaw0 || 0) * L * 0.5, gy + H / 2, pc.z - Math.cos(yaw0 || 0) * L * 0.5);
  fx.objs.push(root);
  fx.doneFns = [function () { try { boxG.dispose(); lipG.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 100, false), vp = dfxLayer(fx, "vapor2", "norm", "bill", 80, false), gw = dfxLayer(fx, "magic5", "add", "bill", 30, false), grd = dfxLayer(fx, "vapor3", "norm", "ground", 34, false), glr = dfxLayer(fx, "light1", "add", "ground", 22, false);
  // cards placed in world along the wall centerline behind head
  for (let i = 0; i < 40; i++) { const u = (dfxRnd(i * 2.3 + 1) - 0.5) * (W - 0.6), zl = -dfxRnd(i + 3) * L, h = 0.4 + dfxRnd(i * 1.7 + 4) * (H - 0.6), side = i % 2 ? 1 : -1;
    const wx = pc.x + u * Math.cos(yaw0 || 0) + zl * Math.sin(yaw0 || 0), wz = pc.z - u * Math.sin(yaw0 || 0) + zl * Math.cos(yaw0 || 0);
    dfxCard(i % 2 ? sm : vp, wx + Math.cos(yaw0 || 0) * side * (W * 0.25), gy + h, wz - Math.sin(yaw0 || 0) * side * (W * 0.25), 0, 0, 0, T0 + 0.08 + i * 0.006, TTL * 0.93, 1.0, 2.0, 0.68, 0.9, 0.97, 0.65, dfxRnd(i * 5) * 6.3, 0.4, 0, 0.12, 0.85, 0.18, 1, 1, i % 2 ? 9 : 0, i % 2 ? dfxRnd(i * 3) * 4 : 0); }
  for (let i = 0; i < 12; i++) { const zl = -(i / 11) * L, u = 0; const wx = pc.x + zl * Math.sin(yaw0 || 0), wz = pc.z + zl * Math.cos(yaw0 || 0);
    dfxCard(gw, wx, gy + H + 0.1, wz, 0, 0.25, 0, T0 + 0.1 + i * 0.012, TTL * 0.9, 0.55, 1.0, 0.72, 0.94, 1.0, 0.3, 0, 0.3, 0, 0.14, 0.82, 0.2, 1, 0.5);
    dfxGroundAdd(grd, wx, gy + 0.045, wz, T0, TTL, 1.0, 2.0, 0.14, 0.4, 0.52, 0.6, 0.12, 0.55, 0, 0);
    dfxGroundAdd(glr, wx, gy + 0.052, wz, T0, TTL, 0.7, 1.4, 0.42, 0.68, 0.84, 0.22, 0.12, 0.55, 0, 0); }
  const h = dfxHandle(fx);
  h.obj = root;
  h.setPos = function (p) { try { const yy = Number.isFinite(p.y) ? p.y : gy; root.position.set(p.x, yy, p.z); const yw = root.rotation.y; fx.cx = p.x - Math.sin(yw) * L * 0.5; fx.cy = yy + H / 2; fx.cz = p.z - Math.cos(yw) * L * 0.5; } catch (e) {} };
  h.setDir = function (yw) { try { root.rotation.y = yw; } catch (e) {} };
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.5), g = 1 - Math.pow(1 - grow, 3), die = Math.min(1, (TTL - age) / 0.7); root.scale.y = Math.max(0.02, g * (0.25 + 0.75 * die)); };
  return b5HbAdd(h);
} catch (e) { dfxErr(e); return null; } }

// Cove: sphere of water shield with foam rim and real vapor texture.
function hbxCove(p, r, life) { try {
  p = dfxPP(p); const R = r || 4.3, TTL = Math.max(1.2, life || 14), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const cy = gy + R * 0.52, root = new THREE.Group(); root.position.set(p.x, cy, p.z);
  const G2 = dfxGeom("b5coveG", function () { return new THREE.SphereGeometry(1, 26, 18); });
  const shell = b5Mesh(root, G2, dfxMeshMat("vapor3", "norm", 0x42c4d2, 0.55, false), R, R * 0.82, R, 0, 0, 0); shell.renderOrder = 3;
  const shell2 = b5Mesh(root, G2, dfxMeshMat("vapor2", "norm", 0x2a8ba4, 0.42, false), R * 0.93, R * 0.77, R * 0.93, 0, 0, 0); shell2.renderOrder = 2;
  const rim = b5Mesh(root, new THREE.TorusGeometry(1, 0.055, 8, 48), dfxMeshMat(null, "add", 0xd8fbff, 0.7, false), R * 0.98, R * 0.98, R * 0.98, 0, -R * 0.42, 0, Math.PI / 2, 0, 0);
  const innerGlow = dfxSprite("magic5", 0x8fe8f2, 0.3, R * 1.0); root.add(innerGlow);
  scene.add(root);
  const fx = dfxNew(TTL, p.x, cy, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { rim.geometry.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 60, false), gw = dfxLayer(fx, "magic5", "add", "bill", 30, false), grd = dfxLayer(fx, "vapor3", "norm", "ground", 10, false), glr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.3 + 0.2, yy = (i % 4) * 0.35 - 0.55, rr = Math.sqrt(Math.max(0.01, 1 - yy * yy)) * R * 0.95;
    dfxCard(sm, p.x + Math.cos(a) * rr, cy + yy * R * 0.78, p.z + Math.sin(a) * rr, Math.cos(a) * 0.08, 0.08, Math.sin(a) * 0.08, T0 + 0.05 + i * 0.008, TTL * 0.95, 0.9, 1.6, 0.7, 0.92, 0.97, 0.34, dfxRnd(i * 5) * 6.3, 0.3, 0, 0.14, 0.85, 0.2, 1, 1, 9, dfxRnd(i * 3) * 4);
    if (i % 3 === 0) dfxCard(gw, p.x + Math.cos(a) * rr * 0.9, cy + yy * R * 0.75, p.z + Math.sin(a) * rr * 0.9, 0, 0.05, 0, T0 + 0.08 + i * 0.01, TTL * 0.9, 0.45, 0.95, 0.5, 0.88, 0.98, 0.24, a, 0.4, 0, 0.15, 0.8, 0.2, 1, 1); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3, rr = R * 0.94; dfxCard(sm, p.x + Math.cos(a) * rr, gy + 0.3, p.z + Math.sin(a) * rr, 0, 0.2, 0, T0 + 0.08 + i * 0.01, TTL * 0.92, 0.65, 1.25, 0.8, 0.95, 0.98, 0.3, dfxRnd(i * 7) * 6.3, 0.4, 0, 0.14, 0.85, 0.2, 1, 1, 9, dfxRnd(i * 3) * 4); }
  dfxGroundAdd(grd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.7, R * 1.02, 0.14, 0.4, 0.52, 0.52, 0.12, 0.55, 0, 0);
  dfxGroundAdd(glr, p.x, gy + 0.052, p.z, T0, TTL, R * 0.75, R * 1.02, 0.42, 0.68, 0.84, 0.25, 0.12, 0.55, 0, 0);
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.45), g = 1 - Math.pow(1 - grow, 3), die = Math.max(0, Math.min(1, (TTL - age) / 0.55)); const s = Math.max(0.02, (0.22 + 0.78 * g) * die); root.scale.setScalar(s); root.rotation.y += dt * 0.12; rim.rotation.z += dt * 0.6; innerGlow.material.opacity = 0.28 * die * g; };
  return b5HbAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
function hbxCoveAt(p, dur, r) { try { const m = a18Smoke(p, dur, r, 0x3fa0c0, 0xbfeef2); if (m) m.visible = false; } catch (e) {} return hbxCove(p, r, dur); }

// Reckoning: shallow pool with branching geysers and stun shock rings.
function hbxReckoning(p, yaw, dist, opts) { try {
  p = dfxPP(p); const O = opts || {}, D = dist || 14, TTL = 2.4, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, Y = yaw || 0, ux = Math.sin(Y), uz = Math.cos(Y);
  const fx = dfxNew(TTL, p.x, gy + 1.2, p.z);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 34, false), gl = dfxLayer(fx, "magic5", "add", "ground", 26, false), ring = dfxLayer(fx, "magic5", "add", "ground", 14, false), rl = dfxLayer(fx, "light1", "add", "ground", 14, false);
  const wl = dfxLayer(fx, "vapor3", "norm", "bill", 60, false), sp = dfxLayer(fx, "smoke", "norm", "bill", 44, false), gw = dfxLayer(fx, "magic5", "add", "bill", 30, false), st = dfxLayer(fx, "spark1", "add", "bill", 26, false), beam = dfxBeamLayer(fx, "trace1", "add", 8, false);
  // ground pool along the line
  for (let i = 0; i < 12; i++) { const u = (i / 11) * D, wx = p.x + ux * u, wz = p.z + uz * u, rr = 2.6 + 1.2 * Math.sin(i / 11 * Math.PI);
    dfxGroundAdd(gd, wx, gy + 0.045, wz, T0 + 0.02 + i * 0.02, TTL * 0.9, rr * 0.5, rr, 0.12, 0.36, 0.46, 0.62, 0.14, 0.5, 0, dfxRnd(i) * 6.3);
    dfxGroundAdd(gl, wx, gy + 0.052, wz, T0 + 0.02 + i * 0.02, TTL * 0.85, rr * 0.4, rr * 0.85, 0.56, 0.72, 0.5, 0.26, 0.12, 0.45, 0, dfxRnd(i + 3) * 6.3);
    dfxGroundAdd(rl, wx, gy + 0.058, wz, T0 + 0.02 + i * 0.02, TTL * 0.8, rr * 0.5, rr * 0.9, 0.42, 0.68, 0.82, 0.22, 0.12, 0.5, 0, 0); }
  // geysers along line
  for (let i = 0; i < 6; i++) { const u = 1.5 + (i / 5) * (D - 3), wx = p.x + ux * u, wz = p.z + uz * u, b = T0 + 0.14 + i * 0.13, h = 5.2 + dfxRnd(i + 3) * 2.2;
    dfxBeamAdd(beam, wx, gy + 0.1, wz, wx + (dfxRnd(i + 7) - 0.5) * 0.3, gy + h, wz + (dfxRnd(i + 9) - 0.5) * 0.3, b, 0.9, 1.6, 0.7, 0.55, 0.9, 1.0, 2.2, 0.12, 24, 0.06, 0.55);
    dfxGroundAdd(ring, wx, gy + 0.06, wz, b, 0.6, 0.5, 3.2, 0.6, 0.86, 0.95, 0.65, 0.08, 0.5, 0, 0);
    dfxCard(gw, wx, gy + 1.0, wz, 0, 0.8, 0, b, 0.55, 1.0, 3.2, 0.65, 0.9, 1.0, 0.55, 0, 1.2, 0, 0.08, 0.5, 0.3, 1, 1.7);
    for (let k = 0; k < 8; k++) { const a = k * 0.785 + i * 0.6, rr = 0.2 + dfxRnd(k + i * 3) * 0.75, hh = 1.0 + dfxRnd(k + i + 5) * (h * 0.6);
      dfxCard(k % 2 ? wl : sp, wx + Math.cos(a) * rr, gy + hh, wz + Math.sin(a) * rr, Math.cos(a) * 0.5, 2.2 + dfxRnd(k + i * 2) * 1.4, Math.sin(a) * 0.5, b + 0.02 + k * 0.02, 0.6, 0.65, 1.55, k % 2 ? 0.62 : 0.8, k % 2 ? 0.86 : 0.94, k % 2 ? 0.94 : 1.0, 0.78, a, 1.5, 4, 0.08, 0.5, 0.3, 1, 1.25, k % 2 ? 0 : 8, k % 2 ? 0 : dfxRnd(k + 2) * 4);
      if (k % 3 === 0) dfxCard(st, wx + Math.cos(a) * rr, gy + hh * 0.6, wz + Math.sin(a) * rr, Math.cos(a) * 0.9, 3.0 + dfxRnd(k + i) * 1.6, Math.sin(a) * 0.9, b + 0.03, 0.5, 0.12, 0.04, 0.72, 0.95, 1.0, 0.8, 0, 4.0, 6, 0.05, 0.45, 0.45, 1, 1); } }
  return b5HbAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }
// ---------- CLOVE (shared dfx runtime, real CC0 textures) ----------
var b5CvH = [];
function b5CvAdd(h) { if (h) b5CvH.push(h); return h; }
function cvxEnd(h) { dfxEnd(h); }
function cvxReset() { while (b5CvH.length) { try { dfxEnd(b5CvH.pop()); } catch (e) {} } try { const d = document.getElementById("cvxVeil"); if (d) d.remove(); const d2 = document.getElementById("cvxPmu"); if (d2) d2.remove(); } catch (e) {} }

// Pick-me-up: green heal glow at the player/ground with rising motes and a soft pillar.
function cvxPickMeUp(dur, p) { try {
  const TTL = Math.max(0.8, dur || 1.8); if (!p) { try { p = { x: player.x, y: player.y || 0, z: player.z }; } catch (e) { p = { x: 0, y: 0, z: 0 }; } }
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 1.0, p.z);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 14, false), gl = dfxLayer(fx, "magic5", "add", "ground", 12, false), rn = dfxLayer(fx, "arc2", "add", "ground", 8, false), glr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 44, false), gw = dfxLayer(fx, "magic5", "add", "bill", 30, true), st = dfxLayer(fx, "star3", "add", "bill", 18, false), bm = dfxBeamLayer(fx, "trace1", "add", 5, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, 0.9, 2.2, 0.18, 0.5, 0.22, 0.6, 0.12, 0.5, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, 0.7, 1.9, 0.44, 0.92, 0.34, 0.55, 0.12, 0.4, 0, 0);
  dfxGroundAdd(rn, p.x, gy + 0.058, p.z, T0 + 0.02, TTL * 0.8, 0.5, 2.4, 0.72, 1.0, 0.48, 0.65, 0.08, 0.45, 0, 0);
  dfxGroundAdd(glr, p.x, gy + 0.05, p.z, T0, TTL, 0.8, 1.9, 0.55, 0.95, 0.42, 0.35, 0.12, 0.5, 0, 0);
  for (let i = 0; i < 24; i++) { const a = i * 2.3999, rr = 0.25 + dfxRnd(i * 1.7 + 3) * 0.85, b = T0 + 0.04 + i * 0.02;
    dfxCard(i % 2 ? sm : gw, p.x + Math.cos(a) * rr, gy + 0.25 + dfxRnd(i + 5) * 1.6, p.z + Math.sin(a) * rr, Math.cos(a) * 0.1, 0.8 + dfxRnd(i + 7) * 0.8, Math.sin(a) * 0.1, b, 0.9, 0.45, 1.2, i % 2 ? 0.4 : 0.62, i % 2 ? 0.8 : 1.0, i % 2 ? 0.35 : 0.45, i % 2 ? 0.55 : 0.4, a, 0.9, 0, 0.12, 0.6, 0.3, 1, 1.25, i % 2 ? 8 : 0, i % 2 ? dfxRnd(i * 3) * 4 : 0); }
  for (let i = 0; i < 10; i++) { const a = i * 0.628, rr = 0.35 + dfxRnd(i + 2) * 0.45; dfxCard(st, p.x + Math.cos(a) * rr, gy + 0.5 + dfxRnd(i + 4) * 1.4, p.z + Math.sin(a) * rr, 0, 0.65, 0, T0 + 0.08 + i * 0.05, TTL * 0.7, 0.28, 0.66, 0.72, 1.0, 0.5, 0.8, a, 0.8, 0, 0.15, 0.7, 0.25, 1, 1); }
  dfxBeamAdd(bm, p.x, gy + 0.08, p.z, p.x, gy + 3.4, p.z, T0 + 0.02, TTL * 0.85, 0.8, 0.38, 0.55, 0.98, 0.42, 2.0, 0.08, 22, 0.06, 0.6);
  dfxBeamAdd(bm, p.x - 0.55, gy + 0.06, p.z, p.x - 0.4, gy + 2.7, p.z, T0 + 0.06, TTL * 0.8, 0.34, 0.26, 0.62, 1.0, 0.5, 1.8, 0.06, 26, 0.06, 0.6);
  dfxBeamAdd(bm, p.x + 0.55, gy + 0.06, p.z, p.x + 0.4, gy + 2.7, p.z, T0 + 0.08, TTL * 0.8, 0.34, 0.26, 0.62, 1.0, 0.5, 1.8, 0.06, 28, 0.06, 0.6);
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.3), die = Math.max(0, Math.min(1, (TTL - age) / 0.4)); };
  return b5CvAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Meddle: thrown purple orb with decaying violet trail.
function cvxMeddleOrb(p0) { try {
  const G = ifxGeos(), root = new THREE.Group(); if (p0) root.position.set(p0.x, p0.y || 1, p0.z);
  b5Mesh(root, G.sph, dfxMeshMat(null, "norm", 0x231038, 0.96, false), 0.3, 0.3, 0.3, 0, 0, 0);
  b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0xa45cff, 0.7, false), 0.2, 0.2, 0.2, 0, 0, 0);
  const gl = dfxSprite("magic5", 0xb06aff, 0.55, 1.5); root.add(gl);
  const ring = b5Mesh(root, new THREE.TorusGeometry(1, 0.05, 8, 36), dfxMeshMat(null, "add", 0xd0a0ff, 0.75, false), 0.48, 0.48, 0.48, 0, 0, 0);
  scene.add(root);
  const fx = dfxNew(600, root.position.x, root.position.y, root.position.z); fx.objs.push(root); fx.centerObj = root; fx.doneFns = [function () { try { ring.geometry.dispose(); } catch (e) {} }];
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 44, true), tw = dfxLayer(fx, "magic5", "add", "bill", 34, true), sp = dfxLayer(fx, "spark4", "add", "bill", 24, true);
  fx._ne = 0; fx.tick = function (dt, age) { const p = root.position, s = dfxU.value; root.rotation.y += dt * 3; ring.rotation.x += dt * 2.2; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.04;
    for (let k = 0; k < 2; k++) { dfxCardEmit(tr, p.x + (dfxRnd(age * 7 + k * 3) - 0.5) * 0.25, p.y + (dfxRnd(age * 9 + k) - 0.5) * 0.25, p.z + (dfxRnd(age * 11 + k * 5) - 0.5) * 0.25, (dfxRnd(age * 13 + k) - 0.5) * 0.3, -0.25, (dfxRnd(age * 17 + k) - 0.5) * 0.3, s, 0.48, 0.3, 0.66, 0.24, 0.1, 0.4, 0.65, dfxRnd(age * 19 + k) * 6.3, 1.4, 0, 0.1, 0.5, 0.3, 1, 1, 8, dfxRnd(k * 3) * 4);
      if (k === 1) dfxCardEmit(tw, p.x, p.y, p.z, (dfxRnd(age * 21) - 0.5) * 0.4, 0.2, (dfxRnd(age * 23) - 0.5) * 0.4, s, 0.35, 0.3, 0.62, 0.58, 0.26, 0.95, 0.5, 0, 1.8, 0, 0.08, 0.45, 0.3, 1, 1); }
      if (Math.sin(age * 4) > 0.6) dfxCardEmit(sp, p.x, p.y, p.z, (dfxRnd(age * 29) - 0.5) * 0.8, 0.35, (dfxRnd(age * 31) - 0.5) * 0.8, s, 0.32, 0.13, 0.04, 0.72, 0.4, 1.0, 0.85, 0, 3.4, 1, 0.05, 0.45, 0.45, 1, 1); } };
  const h = dfxHandle(fx);
  h.setPos = function (p) { try { root.position.set(p.x, p.y, p.z); fx.cx = p.x; fx.cy = p.y; fx.cz = p.z; } catch (e) {} };
  h.move = function (x, y, z) { root.position.set(x, y, z); fx.cx = x; fx.cy = y; fx.cz = z; };
  return b5CvAdd(h);
} catch (e) { dfxErr(e); return null; } }

// Meddle burst: purple decaying pool with soft smoke, ring and fragments.
function cvxMeddleBurst(p, r) { try {
  p = dfxPP(p); const R = r || 4.5, TTL = 4.2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos(), fx = dfxNew(TTL, p.x, gy + 0.6, p.z);
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  const pool = b5Mesh(root, G.sph, dfxMeshMat(null, "norm", 0x2a1244, 0.84, false), R * 0.42, 0.11, R * 0.38, 0, 0.05, 0);
  const pool2 = b5Mesh(root, G.sph, dfxMeshMat(null, "add", 0x8a4add, 0.4, false), R * 0.28, 0.09, R * 0.25, R * 0.22, 0.04, R * 0.15);
  scene.add(root); fx.objs.push(root);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 26, false), gl = dfxLayer(fx, "magic5", "add", "ground", 22, false), ring = dfxLayer(fx, "magic5", "add", "ground", 10, false), sm = dfxLayer(fx, "vapor3", "norm", "bill", 58, false), gw = dfxLayer(fx, "magic5", "add", "bill", 34, false), sp = dfxLayer(fx, "spark4", "add", "bill", 28, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.45, R * 0.98, 0.16, 0.07, 0.3, 0.8, 0.12, 0.45, 0, 0.4);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, R * 0.35, R * 0.85, 0.42, 0.22, 0.78, 0.45, 0.12, 0.4, 0, 0);
  dfxGroundAdd(ring, p.x, gy + 0.06, p.z, T0 + 0.02, 0.55, R * 0.25, R * 1.55, 0.68, 0.4, 0.98, 0.72, 0.07, 0.5, 0, 0);
  dfxCard(st, p.x, gy + 0.7, p.z, 0, 0, 0, T0 + 0.02, 0.4, 0.8, 2.5, 0.8, 0.5, 1.0, 0.85, 0, 1.4, 0, 0.05, 0.35, 0.45, 1, 1);
  for (let i = 0; i < 26; i++) { const a = i * 2.3999, rr = R * (0.15 + 0.72 * dfxRnd(i * 1.7 + 3)), h = 0.2 + dfxRnd(i + 5) * 1.3;
    dfxCard(sm, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 0.55 + dfxRnd(i + 7) * 0.45, Math.sin(a) * 0.25, T0 + 0.06 + i * 0.02, 2.6, 0.55, 1.4, 0.22, 0.1, 0.38, 0.58, dfxRnd(i * 5) * 6.3, 1.0, 0, 0.14, 0.7, 0.25, 1, 1, 9, dfxRnd(i * 3) * 4);
    if (i % 3 === 0) dfxCard(gw, p.x + Math.cos(a) * rr * 0.7, gy + h, p.z + Math.sin(a) * rr * 0.7, Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3, T0 + 0.08 + i * 0.02, 1.8, 0.4, 1.0, 0.55, 0.26, 0.92, 0.36, a, 1.6, 0, 0.14, 0.65, 0.3, 1, 1); }
  for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = R * (0.2 + 0.4 * dfxRnd(i + 9)), v = 2.0 + dfxRnd(i) * 2.2; dfxCard(sp, p.x + Math.cos(a) * 0.3, gy + 0.4, p.z + Math.sin(a) * 0.3, Math.cos(a) * v, 2.2 + dfxRnd(i + 3) * 1.8, Math.sin(a) * v, T0 + 0.03 + i * 0.01, 0.7, 0.18, 0.05, 0.68, 0.36, 0.95, 0.85, a, 3.6, 5, 0.05, 0.45, 0.45, 1, 1); }
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.35), g = 1 - Math.pow(1 - grow, 3), die = Math.max(0, Math.min(1, (TTL - age) / 0.9)); pool.scale.set(R * 0.42 * (0.3 + 0.7 * g), 0.11 * die, R * 0.38 * (0.3 + 0.7 * g)); pool2.scale.set(R * 0.28 * (0.3 + 0.7 * g), 0.09 * die, R * 0.25 * (0.3 + 0.7 * g)); };
  return b5CvAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Ruse: dense lavender-grey smoke that rises where Clove dies (shared dense smoke, no glass bubble).
function cvxRuse(p, r, life) { try {
  p = dfxPP(p); const R = r || 4.15, TTL = Math.max(1.5, life || 12.75), gy = dfxGY(p.x, p.z, p.y), cy = gy + R * 0.52;
  const h = b5DenseSmoke(p.x, cy, p.z, R, TTL, B5PAL.ruse);
  if (h) { const fx = h.fx, T0 = dfxU.value; const sm = dfxLayer(fx, "vapor2", "norm", "bill", 34, true), gw = dfxLayer(fx, "magic5", "add", "bill", 22, true);
    fx._ne = 0; const f0 = fx.tick; fx.tick = function (dt, age) { if (f0) f0(dt, age); const s = dfxU.value, die = Math.max(0, Math.min(1, (TTL - age) / 0.6)); fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.07;
      for (let k = 0; k < 2; k++) { const a = dfxRnd(age * 7 + k * 3.1) * 6.3, rr = R * (0.3 + dfxRnd(age * 9 + k * 5) * 0.55); dfxCardEmit(sm, p.x + Math.cos(a) * rr, cy + (dfxRnd(age * 11 + k) - 0.3) * R * 0.5, p.z + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.65 + dfxRnd(age * 12 + k) * 0.4, Math.sin(a) * 0.15, s, 0.8, 0.75, 1.5, 0.45, 0.4, 0.54, 0.45 * die, dfxRnd(age * 13 + k) * 6.3, 0.8, 0, 0.15, 0.65, 0.25, 1, 1);
        if (k === 1) dfxCardEmit(gw, p.x + Math.cos(a) * rr * 0.7, cy + (dfxRnd(age * 15) - 0.2) * R * 0.4, p.z + Math.sin(a) * rr * 0.7, 0, 0.5, 0, s, 0.6, 0.5, 1.1, 0.62, 0.48, 0.9, 0.22 * die, 0, 1.4, 0, 0.14, 0.6, 0.3, 1, 1); } } }; }
  return b5CvAdd(h);
} catch (e) { dfxErr(e); return null; } }
function cvxRuseAt(p, dur, r) { let m = null; try { m = a18Smoke(p, dur, r, 0xb9a8d8, 0xe8e0f4); m.visible = false; } catch (e) {} return cvxRuse(p, r, dur); }

// Not Dead Yet: green revive light from the ground (pillars, rings, rising motes, butterflies→stars).
function cvxNotDeadYet(p, dur) { try {
  p = dfxPP(p); const TTL = Math.max(2, dur || 5.3), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 1.2, p.z);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 26, false), gl = dfxLayer(fx, "magic5", "add", "ground", 22, false), rn = dfxLayer(fx, "arc2", "add", "ground", 12, false), glr = dfxLayer(fx, "light1", "add", "ground", 12, false);
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 64, true), gw = dfxLayer(fx, "magic5", "add", "bill", 54, true), st = dfxLayer(fx, "star3", "add", "bill", 28, true), fl = dfxLayer(fx, "flare1", "add", "bill", 8, false), bm = dfxBeamLayer(fx, "trace1", "add", 12, false), sp = dfxLayer(fx, "spark4", "add", "bill", 40, true);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, 0.8, 3.2, 0.16, 0.46, 0.2, 0.78, 0.12, 0.45, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, 0.7, 2.9, 0.4, 0.92, 0.34, 0.65, 0.1, 0.4, 0, 0);
  dfxGroundAdd(rn, p.x, gy + 0.058, p.z, T0 + 0.02, 1.2, 0.5, 3.8, 0.68, 1.0, 0.5, 0.85, 0.06, 0.45, 0, 0);
  dfxGroundAdd(rn, p.x, gy + 0.064, p.z, T0 + 0.55, 1.1, 0.4, 3.1, 0.75, 0.98, 0.55, 0.6, 0.08, 0.45, 0, 0);
  dfxGroundAdd(glr, p.x, gy + 0.05, p.z, T0, TTL, 0.9, 2.8, 0.5, 0.95, 0.4, 0.42, 0.12, 0.5, 0, 0);
  dfxCard(fl, p.x, gy + 1.4, p.z, 0, 0, 0, T0 + 0.05, 0.65, 1.0, 4.0, 0.55, 1.0, 0.55, 0.8, 0, 1.4, 0, 0.05, 0.35, 0.4, 1, 1);
  dfxCard(st, p.x, gy + 1.5, p.z, 0, 0, 0, T0 + 0.05, 0.7, 0.9, 3.2, 0.8, 1.0, 0.7, 0.85, 0, 2.0, 0, 0.05, 0.35, 0.4, 1, 1);
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3, rr = 0.5 + dfxRnd(i + 2) * 0.9, h = 3.2 + dfxRnd(i + 4) * 2.2, b = T0 + 0.08 + i * 0.06;
    dfxBeamAdd(bm, p.x + Math.cos(a) * rr, gy + 0.06, p.z + Math.sin(a) * rr, p.x + Math.cos(a) * rr * 0.7, gy + h, p.z + Math.sin(a) * rr * 0.7, b, 1.3, 0.7 + (i % 3) * 0.2, 0.55, 0.5, 1.0, 0.48, 2.2, 0.14, 22 + i * 2, 0.07, 0.55); }
  for (let i = 0; i < 30; i++) { const a = i * 2.3999, rr = 0.25 + dfxRnd(i * 1.7 + 3) * 1.7, h = 0.2 + dfxRnd(i + 5) * 2.8, b = T0 + 0.05 + i * 0.025;
    dfxCard(i % 2 ? sm : gw, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.75 + dfxRnd(i + 7) * 0.7, Math.sin(a) * 0.15, b, 1.2, 0.55, 1.45, i % 2 ? 0.35 : 0.55, i % 2 ? 0.8 : 1.0, i % 2 ? 0.35 : 0.5, i % 2 ? 0.5 : 0.42, a, 0.9, 0, 0.14, 0.65, 0.25, 1, 1.2, i % 2 ? 8 : 0, i % 2 ? dfxRnd(i * 3) * 4 : 0); }
  for (let i = 0; i < 14; i++) { const a = i * 0.9 + 0.4, rr = 0.5 + dfxRnd(i + 6) * 1.3, h = 0.7 + dfxRnd(i + 8) * 2.2, b = T0 + 0.12 + i * 0.07;
    dfxCard(st, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.sin(a) * 0.2, 0.55 + dfxRnd(i + 3) * 0.4, -Math.cos(a) * 0.2, b, 1.5, 0.3, 0.72, 0.74, 1.0, 0.62, 0.8, a, 1.2, 0, 0.15, 0.7, 0.25, 1, 1);
    if (i % 2 === 0) dfxCard(sp, p.x + Math.cos(a) * rr * 0.8, gy + 0.4 + dfxRnd(i + 9) * 1.3, p.z + Math.sin(a) * rr * 0.8, Math.cos(a) * 0.3, 0.8, Math.sin(a) * 0.3, b + 0.04, 0.8, 0.14, 0.04, 0.7, 1.0, 0.55, 0.85, a, 2.8, 1, 0.06, 0.45, 0.45, 1, 1); }
  const glow = dfxSprite("magic5", 0x8cff6a, 0.4, 4.2); glow.position.set(p.x, gy + 1.2, p.z); scene.add(glow); fx.objs.push(glow);
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.5), die = Math.max(0, Math.min(1, (TTL - age) / 0.8)); glow.scale.setScalar(4.2 * (0.6 + 0.4 * grow)); glow.material.opacity = 0.34 * die * grow; };
  return b5CvAdd(dfxHandle(fx));
} catch (e) { dfxErr(e); return null; } }

// Wrap end() helpers so old call sites that call yoxEnd/isoxEnd/neoxEnd with a new dfx handle also clean up.
var b2YoxEnd0 = typeof yoxEnd === "function" ? yoxEnd : null; function yoxEnd(h) { if (h && h.fx && h.fx.__dfx) return dfxEnd(h); if (b2YoxEnd0) return b2YoxEnd0(h); }
var b2IsoxEnd0 = typeof isoxEnd === "function" ? isoxEnd : null; function isoxEnd(h) { if (h && h.fx && h.fx.__dfx) return dfxEnd(h); if (b2IsoxEnd0) return b2IsoxEnd0(h); }
var b2NeoxEnd0 = typeof neoxEnd === "function" ? neoxEnd : null; function neoxEnd(h) { if (h && h.fx && h.fx.__dfx) return dfxEnd(h); if (b2NeoxEnd0) return b2NeoxEnd0(h); }
var b2IsoxReset0 = typeof isoxReset === "function" ? isoxReset : null; function isoxReset() { if (b2IsoxReset0) b2IsoxReset0(); dfxReset(); }

// ==== DUELISTS FX HOOKS ====
function jfxReset() { for (let i = jfxLive.length - 1; i >= 0; i--) { try { jfxLive[i].done(); } catch (e) {} } jfxLive.length = 0; dfxReset(); }
function jfxEnd(h) { if (!h) return; if (h.fx && h.fx.__dfx) return dfxEnd(h); if (!h.fx) return; const i = jfxLive.indexOf(h.fx); if (i >= 0) jfxLive.splice(i, 1); try { h.fx.done(); } catch (e) {} }
function reyReset() { for (let i = reyLive.length - 1; i >= 0; i--) { try { reyLive[i].done(); } catch (e) {} } reyLive.length = 0; dfxReset(); }
function reyEnd(h) { if (!h) return; if (h.fx && h.fx.__dfx) return dfxEnd(h); if (!h.fx) return; const i = reyLive.indexOf(h.fx); if (i >= 0) reyLive.splice(i, 1); try { h.fx.done(); } catch (e) {} }
function rzxReset() { for (let i = rzxLive.length - 1; i >= 0; i--) { try { rzxLive[i].done(); } catch (e) {} } rzxLive.length = 0; dfxReset(); }
function rzxEnd(h) { if (!h) return; if (h.fx && h.fx.__dfx) return dfxEnd(h); if (!h.fx) return; const i = rzxLive.indexOf(h.fx); if (i >= 0) rzxLive.splice(i, 1); try { h.fx.done(); } catch (e) {} }
// ==== DUELISTS FX END ====
var dfxOldPhxTick = phxTick;
phxTick = function (dt) { dfxOldPhxTick(dt); dfxTick(dt); };
dfxWarmTex();
