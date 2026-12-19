// ---- DUELISTS FX ENGINE (Jett / Reyna / Raze) ----
// Shared-material, pooled, distance-gated particle layer for the duelist abilities.
// Real effect textures from CC0 packs (references/duelists-fx-textures.md), assets/fx/duelist/.
// One shared ShaderMaterial per (texture, blend, billboard/ground/beam) key; fixed-capacity
// typed-array pools per effect layer; particles are driven by the shared clock uniform, so
// per-frame work is a clock write, optional fixed emit callback and one distance check.
// visuals use camera-facing smoke/fire cards, additive arcs/sparks/glows and ground light cards.
var dfxU = { value: 0 }, dfxLive = [], dfxTexInfo = {}, dfxMatCache = {}, dfxMatUsers = {}, dfxPhTex = null;
var dfxTDEF = {
  vapor1: { f: "vapor1.png", gx: 1, gy: 1, frames: 1 }, vapor2: { f: "vapor2.png", gx: 1, gy: 1, frames: 1 },
  vapor3: { f: "vapor3.png", gx: 1, gy: 1, frames: 1 }, vapor4: { f: "vapor4.png", gx: 1, gy: 1, frames: 1 },
  smoke: { f: "smoke_aura15.png", gx: 5, gy: 3, frames: 15 }, boom: { f: "explosion_atlas.png", gx: 3, gy: 3, frames: 9 },
  arc1: { f: "arc1.png", gx: 1, gy: 1, frames: 1 }, arc2: { f: "arc2.png", gx: 1, gy: 1, frames: 1 }, arc3: { f: "arc3.png", gx: 1, gy: 1, frames: 1 },
  magic2: { f: "magic2.png", gx: 1, gy: 1, frames: 1 }, magic5: { f: "magic5.png", gx: 1, gy: 1, frames: 1 }, twirl1: { f: "twirl1.png", gx: 1, gy: 1, frames: 1 },
  spark1: { f: "spark1.png", gx: 1, gy: 1, frames: 1 }, spark4: { f: "spark4.png", gx: 1, gy: 1, frames: 1 }, light1: { f: "light1.png", gx: 1, gy: 1, frames: 1 },
  trace1: { f: "trace1.png", gx: 1, gy: 1, frames: 1 }, slash4: { f: "slash4.png", gx: 1, gy: 1, frames: 1 }, scorch1: { f: "scorch1.png", gx: 1, gy: 1, frames: 1 },
  star3: { f: "star3.png", gx: 1, gy: 1, frames: 1 }, flare1: { f: "flare1.png", gx: 1, gy: 1, frames: 1 },
  // original Valorstrike sprites (CC0, work/gen_vs_fx_sprites.cjs): impact spark, shock ring, arcane rune disc
  vs_spark: { f: "vs_spark.png", gx: 1, gy: 1, frames: 1 }, vs_ring: { f: "vs_ring.png", gx: 1, gy: 1, frames: 1 }, vs_rune: { f: "vs_rune.png", gx: 1, gy: 1, frames: 1 } };
var DFX_FAR = 60, DFX_FAR2 = DFX_FAR * DFX_FAR;
function dfxRnd(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function dfxErr(e) { try { if (typeof xE === "function") xE(e); } catch (e2) {} }
function dfxOnTex(name, t) { const us = dfxMatUsers[name]; if (us) for (let i = 0; i < us.length; i++) { const u = us[i]; try { if (u.kind === "shader" && u.mat.uniforms && u.mat.uniforms.uMap) u.mat.uniforms.uMap.value = t; else if (u.mat.map !== undefined) { u.mat.map = t; u.mat.needsUpdate = true; } } catch (e) {} } try { if (typeof b11OnTex === "function") b11OnTex(name, t); } catch (e) {} }
function dfxTexGet(name) {
  let e = dfxTexInfo[name]; if (e) return e;
  const def = dfxTDEF[name] || dfxTDEF.vapor2; e = { def: def, tex: null, ready: false }; dfxTexInfo[name] = e;
  if (!dfxPhTex) { const d = new Uint8Array([255, 255, 255, 190]); dfxPhTex = new THREE.DataTexture(d, 1, 1, THREE.RGBAFormat); dfxPhTex.needsUpdate = true; }
  e.tex = dfxPhTex;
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
function dfxGeom(k, make) { if (dfxG[k]) return dfxG[k]; const g = dfxG[k] = make(); try { if (g && g.userData) g.userData.shared = true; } catch (e) {} return g; }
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
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.userData.dfxOwn = 1; g.userData.shared = true;
  return { g: g, pos: pos, asp: asp, vel: vel, aA: aA, aB: aB, aC: aC, aD: aD, max: max, used: 0, dyn: !!dyn, cur: 0, dirty: false };
}
var dfxBlank = 0;
function dfxFlush(layer) {
  const q = layer.q; if (!q.dirty) return; q.dirty = false;
  if (q.packedFx) { q.packedFx._packDirty = true; return; }
  q.g.setDrawRange(0, (layer.dyn ? layer.max : layer.used) * 6);
  const at = q.g.attributes; at.position.needsUpdate = true; at.aAsp.needsUpdate = true; at.aVel.needsUpdate = true; at.aA.needsUpdate = true; at.aB.needsUpdate = true; at.aC.needsUpdate = true; at.aD.needsUpdate = true;
}
var dfxRawPool = {};
function dfxRawClear(q) { try { if (q && q.aA) q.aA.fill(0); if (q && q.aB) q.aB.fill(0); } catch (e) {} }
function dfxRawPut(q, mesh, key) { try { if (mesh) scene.remove(mesh); if (q) { dfxRawClear(q); q.used = 0; q.cur = 0; q.dirty = false; } const a = dfxRawPool[key] || (dfxRawPool[key] = []); if (a.length < 12 && q && mesh) a.push({ q: q, mesh: mesh }); else if (q && q.g) q.g.dispose(); } catch (e) {} }
function dfxLayer(fx, tex, blend, mode, max, dyn) {
  const key = "C|" + tex + "|" + blend + "|" + mode + "|" + max + "|" + (dyn ? 1 : 0), mat = dfxMat(tex, blend, mode);
  const pool = dfxRawPool[key]; let ent = pool && pool.length ? pool.pop() : null, q, mesh;
  if (ent) { q = ent.q; mesh = ent.mesh; mesh.material = mat; mesh.visible = true; dfxRawClear(q); q.used = 0; q.cur = 0; q.dirty = !!dyn; }
  else { q = dfxQuadGeo(max, dyn); mesh = new THREE.Mesh(q.g, mat); mesh.frustumCulled = false; mesh.raycast = function () {}; mesh.renderOrder = mode === "ground" ? (blend === "add" ? 2 : 1) : (blend === "add" ? 5 : 4); }
  if (dyn) q.g.setDrawRange(0, max * 6); else q.g.setDrawRange(0, 0);
  if (!mesh.parent) scene.add(mesh);
  const layer = { tex: tex, mat: mat, mesh: mesh, q: q, max: max, used: 0, dyn: !!dyn, cur: 0, frames: dfxTexInfo[tex] ? dfxTexInfo[tex].def.frames : 1, blend: blend, mode: mode, _rawKey: key };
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
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.userData.dfxOwn = 1; g.userData.shared = true;
  return { g: g, p0: p0, p1: p1, aA: aA, aB: aB, aC: aC, aD: aD, max: max, used: 0, dyn: !!dyn, cur: 0, dirty: false };
}
function dfxBeamFlush(layer) {
  const q = layer.q; if (!q.dirty) return; q.dirty = false;
  if (q.packedFx) { q.packedFx._packDirty = true; return; }
  q.g.setDrawRange(0, (layer.dyn ? layer.max : layer.used) * 6);
  const at = q.g.attributes; at.aP0.needsUpdate = true; at.aP1.needsUpdate = true; at.aA.needsUpdate = true; at.aB.needsUpdate = true; at.aC.needsUpdate = true; at.aD.needsUpdate = true;
}
function dfxBeamLayer(fx, tex, blend, max, dyn) {
  const key = "B|" + tex + "|" + blend + "|" + max + "|" + (dyn ? 1 : 0), mat = dfxBeamMat(tex, blend);
  const pool = dfxRawPool[key]; let ent = pool && pool.length ? pool.pop() : null, q, mesh;
  if (ent) { q = ent.q; mesh = ent.mesh; mesh.material = mat; mesh.visible = true; dfxRawClear(q); q.used = 0; q.cur = 0; q.dirty = !!dyn; }
  else { q = dfxBeamGeo(max, dyn); mesh = new THREE.Mesh(q.g, mat); mesh.frustumCulled = false; mesh.raycast = function () {}; mesh.renderOrder = 6; }
  if (dyn) q.g.setDrawRange(0, max * 6); else q.g.setDrawRange(0, 0);
  if (!mesh.parent) scene.add(mesh);
  const layer = { tex: tex, mat: mat, mesh: mesh, q: q, max: max, used: 0, dyn: !!dyn, cur: 0, beam: true, blend: blend, mode: "beam", _rawKey: key };
  fx.layers.push(layer); return layer;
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
  if (fx._b11packed) { try { if (typeof b11PackRelease === "function") b11PackRelease(fx); } catch (e) {} }
  else for (let i = 0; i < fx.layers.length; i++) { const L = fx.layers[i]; try { dfxRawPut(L.q, L.mesh, L._rawKey); } catch (e) {} }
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
    if (fx._packDirty) { fx._packDirty = false; try { const at = fx._packG.attributes; at.position.needsUpdate = true; at.aAsp.needsUpdate = true; at.aVel.needsUpdate = true; at.aP0.needsUpdate = true; at.aP1.needsUpdate = true; at.aA.needsUpdate = true; at.aB.needsUpdate = true; at.aC.needsUpdate = true; at.aD.needsUpdate = true; } catch (e) {} }
    if (fx.age >= fx.ttl) { dfxDone(fx); dfxLive.splice(i, 1); }
  }
}
function dfxTick(dt) { dfxStep(dt); }
function dfxReset() { for (let i = dfxLive.length - 1; i >= 0; i--) { try { dfxDone(dfxLive[i]); } catch (e) {} } dfxLive.length = 0; }
function dfxHandle(fx) { return { fx: fx, end: function () { dfxEnd(this); } }; }
function dfxWarm() { try { try { try { try { try { try { try { try { dfxWarmTex(); } catch (e) {} } catch (e) {} } catch (e) {} } catch (e) {} } catch (e) {} } catch (e) {} } catch (e) {} } catch (e) {} }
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
// Updraft: short upward gust of real dust/vapor with faint straight wind wisps; no curls or spirals.
// Tailwind windup: small low dust puffs pushed back from the feet, no loops or spirals.
// Tailwind dash: one thin straight wind streak + soft dust trail; no loops, curls or ground spirals.
// Blade Storm: white-silver kunai in a hovering fan; each throw is a kunai with a bright wind trail + impact flash.
// Blade Storm throw: large steel-blue kunai with bright edge and a wide pale wind trail + impact flash.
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
function ageSafe() { return 1; }
// Leer: a floating violet eye with magenta iris rings and a dark pupil, wrapped in dark smoke petals; looks around.
// Devour: magenta tether from the orb to Reyna, streaming wisps, consume burst and ground glow.
// Dismiss: shared purple fresnel ghost shell on the body, drifting violet wisps and ground pulse.
// Empress cast: violet implosion on Reyna with a ground pulse.
// Empress body glow: shared violet aura overlay on the caster, wisps and pulsing ground glow.
// Boom Bot: small wheeled bot with a red sensor eye + trail puffs and ground glow following it.
function rzxBoomBot() { try {
  const fx = dfxNew(1e9, 0, 0, 0), grp = new THREE.Group(); scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  function part(geo, mat, sx, sy, sz, px, py, pz, rx, ry) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(px, py, pz); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; m.raycast = function () {}; grp.add(m); return m; }
  const sph = dfxGeom("bbSph", function () { return new THREE.SphereGeometry(1, 16, 12); }), box = dfxGeom("bbBox", function () { return new THREE.BoxGeometry(1, 1, 1); }), tor = dfxGeom("bbTor", function () { return new THREE.TorusGeometry(1, 0.16, 8, 24); }), cone = dfxGeom("bbCone", function () { return new THREE.ConeGeometry(0.5, 1, 8); }), cyl = dfxGeom("bbCyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 12); });
  // Rounded teal/olive shell on dark chassis, orange belt, four low wheels.
  part(sph, dfxSolid(0x171c22), 0.3, 0.16, 0.4, 0, 0.18, 0);
  part(sph, dfxSolid(0x2c6660), 0.39, 0.23, 0.46, 0, 0.34, 0.02);
  part(sph, dfxSolid(0x214a46), 0.27, 0.16, 0.32, 0, 0.45, 0.04);
  part(tor, dfxSolid(0xe06426), 0.35, 0.35, 0.2, 0, 0.30, 0, Math.PI / 2);
  for (let sx = -1; sx <= 1; sx += 2) for (let sz = -1; sz <= 1; sz += 2) { part(tor, dfxSolid(0x0f1218), 0.105, 0.105, 0.075, sx * 0.26, 0.115, sz * 0.13, 0, Math.PI / 2); part(cyl, dfxSolid(0x2fd8c8), 0.032, 0.06, 0.032, sx * 0.26, 0.115, sz * 0.13, 0, 0, Math.PI / 2); }
  part(sph, dfxSolid(0xffc23a), 0.19, 0.11, 0.07, 0, 0.35, 0.42);
  part(box, dfxSolid(0x13161e), 0.15, 0.085, 0.035, 0, 0.36, 0.47);
  const eye = part(sph, dfxSolid(0xff4030), 0.042, 0.048, 0.03, 0, 0.365, 0.497);
  // Visible front gun under the face: light metal mount, barrel, muzzle, cyan sight.
  part(box, dfxSolid(0x3a444c), 0.16, 0.12, 0.18, 0, 0.255, 0.43);
  part(cyl, dfxSolid(0x98a4ae), 0.048, 0.5, 0.048, 0, 0.255, 0.62, Math.PI / 2);
  part(cyl, dfxSolid(0x2b333a), 0.068, 0.12, 0.068, 0, 0.255, 0.87, Math.PI / 2);
  part(cyl, dfxSolid(0x2fd8c8), 0.034, 0.06, 0.034, 0, 0.255, 0.94, Math.PI / 2);
  part(sph, dfxSolid(0x20262e), 0.09, 0.08, 0.12, 0.13, 0.32, 0.28); part(sph, dfxSolid(0x20262e), 0.09, 0.08, 0.12, -0.13, 0.32, 0.28);
  part(cone, dfxSolid(0x2fd8c8), 0.06, 0.16, 0.06, 0.16, 0.57, -0.12); part(cone, dfxSolid(0x2fd8c8), 0.06, 0.14, 0.06, -0.16, 0.55, -0.12);
  const eyeGlow = dfxSprite("light1", 0xff3a2a, 0.55, 0.32); eyeGlow.position.set(0, 0.365, 0.51); grp.add(eyeGlow);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 40, true), tw = dfxLayer(fx, "twirl1", "add", "bill", 30, true);
  fx._ne = 0; fx.tick = function (dt, age) { const p = grp.position, s = dfxU.value;
    eyeGlow.scale.setScalar(0.3 + 0.08 * Math.sin(age * 7)); eye.material.color.setHex(0xff2a26);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.075; const a = age * 13;
      dfxCardEmit(vp, p.x + (dfxRnd(a) - 0.5) * 0.15, p.y + 0.16, p.z + (dfxRnd(a + 3) - 0.5) * 0.15, (dfxRnd(a + 5) - 0.5) * 0.25, 0.2, (dfxRnd(a + 7) - 0.5) * 0.25, s, 0.48, 0.26, 0.75, 0.34, 0.38, 0.38, 0.3, dfxRnd(a + 9) * 6.3, 0.9, 0, 0.12, 0.55, 0.35, 1, 1);
      if (Math.floor(age * 22) % 2 === 0) dfxCardEmit(tw, p.x, p.y + 0.25, p.z, (dfxRnd(a + 11) - 0.5) * 0.55, 0.3, (dfxRnd(a + 13) - 0.5) * 0.55, s, 0.26, 0.14, 0.28, 1.0, 0.48, 0.22, 0.68, a, 2.8, 0, 0.08, 0.45, 0.4, 0.8, 1.4); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxBbDeploy(p) { try { p = dfxPP(p); const T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), fx = dfxNew(0.75, p.x, gy + 0.2, p.z);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 28, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 10, false), gl = dfxLayer(fx, "magic5", "add", "bill", 12, false), st = dfxLayer(fx, "star3", "add", "bill", 6, false);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + dfxRnd(i * 2.1) * 0.3; dfxCard(vp, p.x + Math.cos(a) * 0.2, gy + 0.22, p.z + Math.sin(a) * 0.2, Math.cos(a) * 1.6, 0.9 + dfxRnd(i) * 0.9, Math.sin(a) * 1.6, T0 + dfxRnd(i * 3) * 0.05, 0.42 + dfxRnd(i * 5) * 0.18, 0.28, 0.92, i % 2 ? 0.86 : 1.0, 0.34, 0.86, 0.52, dfxRnd(i * 7) * 6.3, 1.8, 0, 0.06, 0.5, 0.35, 1, 1); }
  for (let i = 0; i < 4; i++) { const a = dfxRnd(i * 4.1 + 11) * 6.3; dfxCard(sm, p.x + Math.cos(a) * 0.2, gy + 0.24, p.z + Math.sin(a) * 0.2, Math.cos(a) * 0.9, 0.6, Math.sin(a) * 0.9, T0 + i * 0.025, 0.5, 0.42, 1.05, 0.86, 0.34, 0.9, 0.5, dfxRnd(i) * 6.3, 0.8, 0, 0.06, 0.5, 0.35, 1, 1, 15, 0); }
  for (let i = 0; i < 5; i++) { const a = dfxRnd(i * 5.3 + 21) * 6.3; dfxCard(gl, p.x, gy + 0.28, p.z, Math.cos(a) * 1.4, 0.8, Math.sin(a) * 1.4, T0 + i * 0.02, 0.3, 0.2, 0.48, 0.9, 0.4, 1.0, 0.62, dfxRnd(i) * 6.3, 2.5, 0, 0.05, 0.45, 0.4, 1, 1); }
  dfxCard(st, p.x, gy + 0.24, p.z, 0, 0, 0, T0, 0.26, 0.25, 0.65, 0.95, 0.55, 1.0, 0.75, 0, 1.4, 0, 0.05, 0.4, 0.4, 1, 1);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxBbLock(p) { try { p = dfxPP(p); const T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), fx = dfxNew(0.42, p.x, p.y + 0.3, p.z);
  const gl = dfxLayer(fx, "magic5", "add", "bill", 12, false), tw = dfxLayer(fx, "flare1", "add", "bill", 12, false), st = dfxLayer(fx, "star3", "add", "bill", 4, false);
  dfxCard(gl, p.x, p.y + 0.32, p.z, 0, 0, 0, T0, 0.32, 0.24, 1.05, 0.92, 0.36, 1.0, 0.95, 0, 0, 0, 0.04, 0.4, 0.35, 1, 1);
  dfxCard(st, p.x, p.y + 0.32, p.z, 0, 0, 0, T0, 0.18, 0.18, 0.48, 1.0, 0.84, 0.45, 0.9, 0, 1.2, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3; dfxCard(tw, p.x + Math.cos(a) * 0.12, p.y + 0.3, p.z + Math.sin(a) * 0.12, Math.cos(a) * 1.7, 0.5, Math.sin(a) * 1.7, T0, 0.32, 0.2, 0.42, 0.95, 0.45, 1.0, 0.8, a, 2.6, 0, 0.05, 0.45, 0.4, 0.8, 1.4); }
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
  const box = dfxGeom("bpBox", function () { return new THREE.BoxGeometry(1, 1, 1); }), sph = dfxGeom("bpSph", function () { return new THREE.SphereGeometry(1, 14, 10); }), cyl = dfxGeom("bpCyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 12); });
  function part(geo, mat, sx, sy, sz, px, py, pz, rx, rz) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(px, py, pz); if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; m.raycast = function () {}; grp.add(m); return m; }
  // Small orange/red satchel with yellow straps, twin end caps and a blinking red light.
  part(sph, dfxSolid(0x1b1e24), 0.19, 0.075, 0.19, 0, 0.075, 0);
  part(sph, dfxSolid(0xd85c20), 0.19, 0.095, 0.17, 0, 0.13, 0);
  part(box, dfxSolid(0xf2c42e), 0.07, 0.035, 0.30, 0.085, 0.185, 0);
  part(box, dfxSolid(0xf2c42e), 0.07, 0.035, 0.30, -0.085, 0.185, 0);
  part(box, dfxSolid(0x242830), 0.22, 0.04, 0.08, 0, 0.14, 0);
  part(cyl, dfxSolid(0x3a4148), 0.075, 0.07, 0.075, 0.20, 0.12, 0, 0, Math.PI / 2);
  part(cyl, dfxSolid(0x3a4148), 0.075, 0.07, 0.075, -0.20, 0.12, 0, 0, Math.PI / 2);
  part(cyl, dfxSolid(0xf2c42e), 0.085, 0.03, 0.085, 0.235, 0.12, 0, 0, Math.PI / 2);
  part(cyl, dfxSolid(0xf2c42e), 0.085, 0.03, 0.085, -0.235, 0.12, 0, 0, Math.PI / 2);
  const blink = new THREE.Mesh(dfxGeom("bpLed", function () { return new THREE.SphereGeometry(1, 10, 8); }), dfxSolid(0xff3428)); blink.scale.setScalar(0.042); blink.position.set(0, 0.205, 0.1); blink.raycast = function () {}; grp.add(blink);
  const blinkGlow = dfxSprite("light1", 0xff3428, 0.85, 0.2); blinkGlow.position.set(0, 0.205, 0.12); grp.add(blinkGlow);
  fx.tick = function (dt, age) { const on = Math.sin(age * 9) > 0.2; blink.visible = on; blinkGlow.visible = on; const sc = 0.14 + 0.07 * Math.abs(Math.sin(age * 4.5)); blinkGlow.scale.set(sc, sc, 1); const beat = 1 + 0.025 * Math.max(0, Math.sin(age * 9)); grp.scale.setScalar(beat); };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxPackBlast(p, r) { try { p = dfxPP(p); const R = r || 3.5, ttl = 1.8, T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), cx = p.x, cy = gy + R * 0.22, cz = p.z, fx = dfxNew(ttl, cx, cy, cz);
  const gl = dfxLayer(fx, "magic5", "add", "bill", 18, false), lg = dfxLayer(fx, "light1", "add", "bill", 10, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), fl = dfxLayer(fx, "flare1", "add", "bill", 8, false), tw = dfxLayer(fx, "vapor3", "norm", "bill", 32, false), sp = dfxLayer(fx, "spark1", "add", "bill", 32, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 14, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 4, false);
  dfxCard(fl, cx, cy, cz, 0, 0, 0, T0, 0.34, R * 0.45, R * 1.45, 1.0, 0.94, 0.62, 0.95, 0, 0.8, 0, 0.04, 0.35, 0.35, 1, 1);
  dfxCard(lg, cx, cy, cz, 0, 0, 0, T0, 0.26, R * 0.5, R * 1.15, 1.0, 0.92, 0.5, 0.68, 0, 0, 0, 0.04, 0.35, 0.35, 1, 1);
  dfxCard(st, cx, cy, cz, 0, 0, 0, T0 + 0.01, 0.32, R * 0.38, R * 1.05, 1.0, 0.96, 0.74, 0.86, 0, 2.0, 0, 0.04, 0.4, 0.35, 1, 1);
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0 + 0.01, 0.3, R * 0.3, R * 0.85, 1.0, 0.96, 0.72, 0.68, 1.2, 2.4, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + dfxRnd(i * 2.1) * 0.35, rr = R * (0.06 + dfxRnd(i * 1.3) * 0.18), hh = R * (0.12 + dfxRnd(i * 3.1) * 0.09), v = 3.4 + dfxRnd(i) * 2.8; dfxCard(tw, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 4) - 0.4) * 0.25, cz + Math.sin(a) * rr, Math.cos(a) * v, 1.5 + dfxRnd(i + 7) * 2.4, Math.sin(a) * v, T0 + dfxRnd(i * 7) * 0.04, 0.34 + dfxRnd(i * 5) * 0.16, hh, hh * 0.8, 1.0, 0.8, 0.3, 0.58, a + dfxRnd(i) * 2.2, 4.5, 5, 0.04, 0.45, 0.35, 0.45, 1.25); }
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.3 + dfxRnd(i * 3.7) * 0.3, v = 5.2 + dfxRnd(i * 1.9) * 4.6; dfxCard(sp, cx, cy, cz, Math.cos(a) * v, 1.5 + dfxRnd(i + 4) * 2.6, Math.sin(a) * v, T0 + 0.01, 0.45 + dfxRnd(i) * 0.25, 0.18, 0.05, i % 3 === 0 ? 0.25 : 1.0, i % 3 === 0 ? 0.9 : 0.36, i % 3 === 0 ? 0.75 : 0.4, 0.92, a, 5, 10, 0.04, 0.5, 0.35, 1, 1); }
  for (let i = 0; i < 5; i++) { const a = dfxRnd(i * 4.3 + 12) * 6.3, rr = R * (0.08 + dfxRnd(i + 4) * 0.25); dfxCard(sm, cx + Math.cos(a) * rr, cy, cz + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5, T0 + 0.03 + i * 0.02, 0.65, R * 0.2, R * 0.6, 0.12, 0.4, 0.34, 0.32, dfxRnd(i) * 6.3, 0.9, 0, 0.08, 0.55, 0.35, 1, 1); }
  dfxCard(sc, cx, gy + 0.04, cz, 0, 0, 0, T0 + 0.02, ttl * 0.85, R * 0.35, R * 0.72, 0.16, 0.8, 0.62, 0.88, 0.4, 0, 0, 0.06, 0.55, 0, 1, 1);
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); const cgeo = dfxGeom("pbCone", function () { return new THREE.ConeGeometry(0.5, 1, 8); });
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 3.1 + 51) * 6.3, rr = R * (0.08 + dfxRnd(i + 3) * 0.26), hh = R * (0.1 + dfxRnd(i * 5) * 0.09), m = new THREE.Mesh(cgeo, i % 2 ? dfxSolid(0x2fe8b0) : dfxSolid(0x17b184)); m.position.set(Math.cos(a) * rr, hh * 0.5, Math.sin(a) * rr); m.scale.set(0.16, hh, 0.16); m.rotation.set((dfxRnd(i + 7) - 0.5) * 0.5, a, (dfxRnd(i + 9) - 0.5) * 0.5); m.raycast = function () {}; root.add(m); }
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
function rzxShowBlast(p, r) { try { p = dfxPP(p); const R = (r || 6) * 0.95, ttl = 3.5, T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), cx = p.x, cy = gy + R * 0.32, cz = p.z, fx = dfxNew(ttl, cx, cy, cz);
  const bm = dfxLayer(fx, "boom", "norm", "bill", 30, false), gl = dfxLayer(fx, "magic5", "add", "bill", 24, false), lg = dfxLayer(fx, "light1", "add", "bill", 12, false), cyw = dfxLayer(fx, "magic5", "add", "bill", 16, false), fl = dfxLayer(fx, "flare1", "add", "bill", 12, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), tw = dfxLayer(fx, "vapor3", "norm", "bill", 26, false), sp = dfxLayer(fx, "spark1", "add", "bill", 32, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 46, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 8, false), dust = dfxLayer(fx, "vapor2", "norm", "bill", 24, false);
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 3.3 + 2) * 6.3, rr = R * (0.08 + dfxRnd(i * 1.7) * 0.36); dfxCard(bm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 5) - 0.25) * R * 0.5, cz + Math.sin(a) * rr, Math.cos(a) * 0.6, 0.65, Math.sin(a) * 0.6, T0 + i * 0.028, 0.68 + dfxRnd(i * 3) * 0.24, R * 0.8, R * 1.42, 1.0, 0.92, 0.82, 1, dfxRnd(i * 7) * 6.3, 0.8, 0, 0.05, 0.55, 0.3, 1, 1, 9, 0); }
  dfxCard(lg, cx, cy, cz, 0, 0, 0, T0, 0.42, R * 0.6, R * 1.7, 1.0, 0.8, 0.42, 0.66, 0, 0, 0, 0.04, 0.35, 0.35, 1, 1);
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0 + 0.01, 0.38, R * 0.55, R * 1.4, 1.0, 0.88, 0.6, 0.72, 0.4, 2.0, 0, 0.04, 0.4, 0.35, 1, 1);
  dfxCard(fl, cx, cy, cz, 0, 0, 0, T0 + 0.015, 0.34, R * 0.5, R * 1.45, 0.42, 0.78, 1.0, 0.78, 0, 1.2, 0, 0.04, 0.35, 0.4, 1, 1);
  dfxCard(st, cx, cy, cz, 0, 0, 0, T0 + 0.02, 0.3, R * 0.38, R * 1.15, 0.74, 0.94, 1.0, 0.85, 0, 2.4, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxCard(cyw, cx, cy, cz, 0, 0, 0, T0 + 0.02, 0.3, R * 0.35, R * 1.0, 0.55, 0.9, 1.0, 0.65, 0, 1.6, 0, 0.04, 0.4, 0.45, 1, 1);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.3 + dfxRnd(i * 2.3) * 0.5, v = 5.5 + dfxRnd(i * 3.7) * 5.0; dfxCard(tw, cx + Math.cos(a) * R * 0.25, cy + (dfxRnd(i + 3) - 0.25) * R * 0.32, cz + Math.sin(a) * R * 0.25, Math.cos(a) * v, 2.2 + dfxRnd(i + 7) * 3.0, Math.sin(a) * v, T0 + 0.02 + dfxRnd(i) * 0.04, 0.5 + dfxRnd(i) * 0.24, R * 0.2, R * 0.1, 1.0, 0.44 + dfxRnd(i) * 0.16, 0.12, 0.88, dfxRnd(i * 5) * 6.3, 3.4, 8.5, 0.03, 0.62, 0.15, 1, 1); }
  for (let i = 0; i < 16; i++) { const a = dfxRnd(i * 4.1 + 31) * 6.3, v = 7 + dfxRnd(i) * 6; dfxCard(sp, cx, cy, cz, Math.cos(a) * v, 2.5 + dfxRnd(i + 3) * 3.5, Math.sin(a) * v, T0 + 0.03, 0.5 + dfxRnd(i) * 0.25, 0.13, 0.04, i % 4 === 0 ? 0.45 : 1.0, i % 4 === 0 ? 0.86 : 0.75, i % 4 === 0 ? 1.0 : 0.4, 0.9, a, 5, 9, 0.04, 0.5, 0.35, 1, 1); }
  for (let i = 0; i < 14; i++) { const a = dfxRnd(i * 5.3 + 71) * 6.3, rr = R * (0.3 + dfxRnd(i + 5) * 0.9), warm = i % 2 === 0; dfxCard(sm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 9) - 0.2) * R * 0.8, cz + Math.sin(a) * rr, Math.cos(a) * 0.75, 0.85 + dfxRnd(i) * 0.6, Math.sin(a) * 0.75, T0 + 0.05 + dfxRnd(i * 7) * 0.18, 1.8 + dfxRnd(i * 3) * 1.0, R * 0.55, R * 1.4, warm ? 0.72 : 0.34, warm ? 0.36 : 0.22, warm ? 0.2 : 0.14, 0.54, dfxRnd(i * 11) * 6.3, 0.55, 0, 0.08, 0.55, 0.35, 1, 1); }
  for (let i = 0; i < 18; i++) { const a = dfxRnd(i * 4.1 + 67) * 6.3, rr = R * (0.25 + dfxRnd(i + 5) * 1.05); dfxCard(dust, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 9) - 0.2) * R * 0.7, cz + Math.sin(a) * rr, Math.cos(a) * 0.9, 1.3 + dfxRnd(i) * 0.9, Math.sin(a) * 0.9, T0 + 0.05 + dfxRnd(i * 7) * 0.15, 1.3 + dfxRnd(i * 3) * 0.7, R * 0.45, R * 1.25, 0.46, 0.4, 0.34, 0.42, dfxRnd(i * 11) * 6.3, 0.75, 0, 0.1, 0.55, 0.4, 1, 1); }
  for (let i = 0; i < 5; i++) { const a = dfxRnd(i * 3.9 + 41) * 6.3, rr = R * (0.15 + dfxRnd(i + 4) * 0.65), sz = R * (0.85 + dfxRnd(i + 7) * 0.45); dfxCard(sc, cx + Math.cos(a) * rr, gy + 0.04, cz + Math.sin(a) * rr, 0, 0, 0, T0 + 0.03 + i * 0.02, ttl * 0.9, sz * 0.45, sz, 1.0, 0.42, 0.2, 0.88, dfxRnd(i * 7) * 6.3, 0, 0, 0.06, 0.55, 0, 1, 1); }
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// ==== BATCH 2: JETT / RAZE FIXES + YORU / NEON / ISO (shared-material, pooled, distance-gated) ====
var B2_YL = 0xff3b1f, B2_CY = 0x5fd8ff;
function b2Mat(color, add, op) { return dfxMeshMat(null, add ? "add" : "norm", color, op == null ? 1 : op, false); }
function b2FloorY(x, z, y) { return dfxGY(x, z, y == null ? 0 : y); }
// ---------- YORU ----------
// Fakeout spawn: blue electric crackle + blue smoke wisp at cast. Stores the spawn point for the figure.
var dfxFakeSpawn = null;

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


// Blindside: small dark-blue spiked orb with a blue trail.

// Blindside pop: white-blue flash burst off a wall with blue shards, smoke and radiating arcs.

// Gatecrash: rift orb + rift tear anchor with glowing edges, teleport burst, fake decal.




// Dimensional Drift: blue rift glow around Yoru + the rift mask pulled to his face.

// ---------- NEON ----------
// Fast Lane: two blue energy walls that slide forward along the missile path. Keeps the old
// neoxFLPlan contract and returns {fx, end} with fx.objs[0] anchored at the floor under the caster.
var DFX_FLWALL_VS = "varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
var DFX_FLWALL_FS = "uniform float uT;varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y);}void main(){float x=vP.x+0.5,y=vP.y+0.5,t=uT;float n1=nz(vec2(x*46.0-t*2.4,y*8.0+t*0.7));float n2=nz(vec2(x*18.0+t*1.4,y*3.2-t*0.5));float top=0.935+0.06*(n1-0.5)+0.03*sin(x*92.0-t*17.0);float el=0.018+0.05*max(0.0,n2-0.42)*sin(y*22.0+t*7.0);float er=0.982-0.05*max(0.0,n2-0.42)*sin(y*19.0-t*6.0);float tm=smoothstep(top+0.01,top-0.006,y);float em=smoothstep(el-0.004,el+0.012,x)*smoothstep(er+0.004,er-0.012,x);if(tm<0.03||em<0.03)discard;float f1=nz(vec2(x*24.0-t*3.4,y*5.0+t*1.1));float f2=nz(vec2(x*74.0+t*5.2,y*13.0-t*2.3));float st=0.5+0.5*sin(x*78.0-t*24.0+f1*6.0+y*4.0);float core=exp(-pow((y-0.46)/0.23,2.0));float cs=exp(-pow((y-0.46)/0.085,2.0));float et=smoothstep(0.88,0.96,y);float eb=smoothstep(0.12,0.0,y);float rim=smoothstep(0.07,0.0,x)+smoothstep(0.93,1.0,x);vec3 deep=vec3(0.015,0.16,0.86);vec3 mid=vec3(0.04,0.48,1.0);vec3 hot=vec3(0.76,0.97,1.0);vec3 col=mix(deep,mid,clamp(f1*0.8+st*0.35,0.0,1.0));col=mix(col,hot,clamp(core*0.72+cs*0.62+et*0.62+eb*0.4+rim*0.4+(f2-0.5)*0.35,0.0,1.0));gl_FragColor=vec4(col,1.0);}";
var DFX_FLCORE_VS = "varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
var DFX_FLCORE_FS = "uniform float uT;varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y);}void main(){float x=vP.x+0.5,y=vP.y+0.5,t=uT;float n=nz(vec2(x*26.0-t*3.6,y*3.0));float b=exp(-pow((y-0.5)/0.24,2.0));float l=pow(1.0-abs(y-0.5)*2.0,2.5);float f=0.72+0.28*sin(x*58.0-t*15.0+n*5.0);float a=(0.25+0.5*b+0.45*l)*f;if(a<0.02)discard;gl_FragColor=vec4(vec3(0.68,0.94,1.0),clamp(a,0.0,1.0));}";

// Relay Bolt: bouncing blue bolt + electrified ground burst with a stun ring of lightning.

// High Gear: persistent electric sparks at feet and hands (getPos() each tick) + foot ground glow.

// Overdrive: persistent blue lightning aura + foot glow while the ultimate runs.

// Overdrive beam: white-blue lightning beam from the hand/finger with wavy bolts + muzzle/impact flashes.

// ---------- ISO ----------
// Contingency: forward-moving prismatic energy wall that absorbs bullets (ripples + arcs).

// Undercut: purple molecular orb that flies straight through walls and bursts/weakens on arrival.

// Double Tap: focus orb -> purple front-on energy shield + purple body flow.


function isoxShieldVignette() { try {
  if (!document.getElementById("b2IsoCss")) { const st = document.createElement("style"); st.id = "b2IsoCss"; st.textContent = ".b2IsoV{position:fixed;inset:0;pointer-events:none;z-index:5;background:radial-gradient(125% 125% at 50% 50%,rgba(140,80,255,0) 58%,rgba(142,82,255,.26) 86%,rgba(180,130,255,.42) 100%)}"; (document.head || document.documentElement).appendChild(st); }
  const d = document.createElement("div"); d.className = "b2IsoV"; document.body.appendChild(d);
  const fx = dfxNew(1e9, 0, 0, 0); const h = dfxHandle(fx); fx.doneFns = [function () { try { d.remove(); } catch (e) {} }]; return h;
 } catch (e) { dfxErr(e); return null; } }

// Kill Contract cast/capture: purple column + beam pull on cast, dome collapse ring on capture.

// Kill Contract arena: 30x30 analytic cell (x=10000) with the contract's floor / 4 m energy walls / 2 cover
// blocks, dressed with a pooled purple dome, rim energy and lightning. Returns {fx, end}; fx.objs[0] is the group.
var DFX_ADOME_VS = "varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vec4 wp=modelMatrix*vec4(position,1.0);vP=position;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-wp.xyz);gl_Position=projectionMatrix*viewMatrix*wp;}";
var DFX_ADOME_FS = "uniform float uT;varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.0);float ang=atan(vP.x,vP.z);float lat=abs(sin(ang*9.0+vP.y*0.55+uT*0.12));float g1=smoothstep(0.9,1.0,lat);float ring=abs(sin(vP.y*1.35+uT*0.1));float g2=smoothstep(0.94,1.0,ring);float a=(f*0.55+g1*0.34*(0.35+f)+g2*0.3*(0.35+f))*0.9;vec3 col=mix(vec3(0.32,0.15,0.86),vec3(0.74,0.52,1.0),clamp(f+g1*0.4,0.0,1.0));gl_FragColor=vec4(col,a);}";

// ---------- INITIATORS BATCH: SOVA / BREACH / SKYE ----------
function ifxGeos() { return { sph: dfxGeom("b2sph", function () { return new THREE.SphereGeometry(1, 14, 10); }), cone: dfxGeom("b2cone", function () { return new THREE.ConeGeometry(1, 1, 8); }), cyl: dfxGeom("b2cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 10); }), tor: dfxGeom("ifxTor", function () { return new THREE.TorusGeometry(1, 0.14, 6, 20); }), plane: dfxGeom("b2plane", function () { return new THREE.PlaneGeometry(1, 1); }) }; }
function ifxMesh(geo, mat, sx, sy, sz, x, y, z, parent) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.raycast = function () {}; (parent || scene).add(m); return m; }

// ---------- SOVA ----------
// Owl Drone: small hovering owl-shaped drone with rotor ring, a dart underneath and a red scan pulse.

// Shock Bolt: blue-white clap of lightning with ground ring, jagged arc cards and sparks.

// Recon Bolt: arrow sticks and emits two pulses of blue sonar rings (orange for enemy bolts).

// Hunter's Fury: wide blue-white wall-piercing beam from the bow with lightning inside and impact burst.

// ---------- BREACH ----------
// Aftershock: rolling orange-white wall of light / fireball with ground cracks, glowing spikes, smoke.

// Flashpoint: white-amber flash burst with long rays.

// Fault Line: ground tremor strip that runs forward, firing orange bursts along the line.

// Rolling Thunder: one wide orange quake blast (8 of these cascade forward in the ult).

// ---------- SKYE ----------
// Regrowth: green healing glow in her hands plus rising motes and a soft ground ring. Persists until ended.

// Trailblazer: glowing blue-white tiger creature with fins and a running cycle; leap/concuss is skxTrailLeap.

// Trailblazer leap: blue-white concuss burst ring, flash, smoke and shards.

// Guiding Light: teal-green hawk with flapping wings; move() steers it, skxHawkFlash is the flash.

// Guiding Light pop: white-green flash burst with rays, ring, smoke and sparks.

// Seekers: one floating green-white wisp creature (three are cast in the ult). move() steers it home.

// Seekers contact burst: green-white flash, ring and sparks.

// New skx handles carry .fx.__dfx: let old end() call sites clean them through dfx.
function skxEnd(h) { if (h && h.fx && h.fx.__dfx) return dfxEnd(h); if (h && h.fx && typeof h.fx.done === "function") { const fx = h.fx; try { fx.done(); } catch (e) {} } }
function skxReset() { try { if (typeof skxLive !== "undefined" && skxLive && skxLive.length) { while (skxLive.length) { const fx = skxLive[0]; try { if (fx && typeof fx.done === "function") fx.done(); } catch (e) {} skxLive.shift(); } } } catch (e) {} }

// ---------- KAY/O (shared dfx runtime) ----------
function b4Mesh(geo, mat, sx, sy, sz, x, y, z, parent, rx, ry, rz) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x || 0, y || 0, z || 0); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz; m.raycast = function () {}; (parent || scene).add(m); return m; }

// FLASH/drive grenade body: round grey-blue canister with a cyan blinking lens.

// ZERO/point: thrown suppression blade sticks point-down and pulses a red suppression ring.

// FRAG/ment: canister sticks, pulses four orange-red bursts and scatters fragments.

// NULL/cmd: large red suppression pulses out from KAY/O's body with radial red lightning.

// NULL/cmd downed override: broken armoured husk on the ground with a glowing red core.

// ---------- FADE (shared dfx runtime) ----------
// Prowler: low dark ink creature with glowing violet eyes and a black trail; move() steers.
function fdxProwler(x, y, z, yaw) { try {
  const G = ifxGeos(), gy = dfxGY(x, z, y), root = new THREE.Group(); root.position.set(x, gy, z); root.rotation.y = yaw || 0;
  const ink = dfxMeshMat(null, "norm", 0x0a0714, 0.96, false), ink2 = dfxMeshMat(null, "norm", 0x211538, 0.95, false), eye = dfxMeshMat(null, "add", 0xd896ff, 1, false), iris = dfxMeshMat(null, "add", 0x7c32ff, 0.9, false), tooth = dfxMeshMat(null, "add", 0xe8dcff, 0.85, false), fringe = dfxMeshMat(null, "add", 0x6a2ad0, 0.45, false);
  b4Mesh(G.sph, ink, 0.29, 0.23, 0.7, 0, 0.4, 0.1, root);
  b4Mesh(G.sph, ink, 0.28, 0.25, 0.33, 0, 0.43, 0.48, root);
  b4Mesh(G.sph, ink2, 0.26, 0.24, 0.3, 0, 0.41, -0.38, root);
  b4Mesh(G.sph, ink, 0.18, 0.19, 0.25, 0, 0.43, -0.64, root);
  b4Mesh(G.sph, ink2, 0.2, 0.18, 0.24, 0, 0.44, -0.8, root);
  b4Mesh(G.cone, ink, 0.125, 0.4, 0.1, 0, 0.43, -1.0, root, -Math.PI / 2, 0, 0);
  b4Mesh(G.cone, ink2, 0.1, 0.32, 0.065, 0, 0.32, -0.92, root, -Math.PI / 2 - 0.22, 0, 0);
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, zz = i < 2 ? -1.06 : -0.96; b4Mesh(G.cone, tooth, 0.024, 0.075, 0.024, s * 0.065, 0.34, zz, root, Math.PI - 0.25, 0, 0); }
  for (let i = -1; i <= 1; i += 2) { b4Mesh(G.cone, ink2, 0.06, 0.26, 0.055, i * 0.15, 0.65, -0.64, root, 0.28, 0, i * -0.28);
    b4Mesh(G.sph, iris, 0.07, 0.06, 0.05, i * 0.105, 0.5, -0.9, root); b4Mesh(G.sph, eye, 0.045, 0.042, 0.035, i * 0.105, 0.5, -0.935, root); }
  for (let i = 0; i < 5; i++) { b4Mesh(G.cone, ink2, 0.065, 0.3 + (i % 2) * 0.1, 0.055, 0, 0.63, -0.3 + i * 0.2, root, -0.42, 0, 0); }
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; b4Mesh(G.cone, fringe, 0.08, 0.5 + (i % 3) * 0.1, 0.04, s * 0.25, 0.55, -0.35 + i * 0.16, root, -0.9, 0, s * 0.75); }
  b4Mesh(G.sph, dfxMeshMat(null, "add", 0x5a24c0, 0.16, false), 0.39, 0.31, 0.9, 0, 0.42, 0.08, root);
  const legs = [];
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, zz = i < 2 ? -0.4 : 0.42, g = new THREE.Group(); g.position.set(s * 0.25, 0.35, zz);
    b4Mesh(G.cyl, ink, 0.062, 0.38, 0.062, 0, -0.17, 0, g); b4Mesh(G.sph, ink2, 0.095, 0.052, 0.15, 0, -0.34, -0.04, g); b4Mesh(G.cone, tooth, 0.024, 0.09, 0.024, 0, -0.36, -0.16, g, -Math.PI / 2, 0, 0); root.add(g); legs.push(g); }
  const tail = new THREE.Group(); tail.position.set(0, 0.42, 0.78); b4Mesh(G.cone, ink2, 0.13, 0.78, 0.095, 0, 0.14, 0.28, tail, 1.9, 0, 0); b4Mesh(G.cone, fringe, 0.08, 0.42, 0.05, 0, 0.32, 0.66, tail, 1.4, 0, 0); root.add(tail);
  root.scale.setScalar(1.2); scene.add(root);
  const fx = dfxNew(1e9, x, gy + 0.45, z); fx.objs.push(root); fx.centerObj = root;
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 64, true), tw = dfxLayer(fx, "magic5", "add", "bill", 44, true), sp = dfxLayer(fx, "spark4", "add", "bill", 28, true);
  let lx = x, lz = z, stride = 0; fx._ne = 0;
  fx.tick = function (dt, age) { const pos = root.position, dx = pos.x - lx, dz = pos.z - lz, mv = Math.hypot(dx, dz) / Math.max(1e-4, dt), run = Math.min(1, mv / 3.2); lx = pos.x; lz = pos.z; stride += mv * dt * 11;
    for (let i = 0; i < 4; i++) legs[i].rotation.x = Math.sin(stride + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.8 : 0)) * 0.75 * Math.max(0.25, run);
    tail.rotation.y = Math.sin(age * 7.5) * 0.45; root.position.y = dfxGY(pos.x, pos.z, gy) + Math.abs(Math.sin(age * 11)) * 0.035 * Math.max(0.3, run);
    const s = dfxU.value, sy = Math.sin(root.rotation.y), cy = Math.cos(root.rotation.y);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035; for (let k = 0; k < 2; k++) { const bx = pos.x + sy * (0.35 + dfxRnd(age * 7 + k * 3) * 0.5) + (dfxRnd(age * 9 + k * 5) - 0.5) * 0.55, bz = pos.z + cy * (0.35 + dfxRnd(age * 11 + k * 3) * 0.5) + (dfxRnd(age * 13 + k) - 0.5) * 0.55;
        dfxCardEmit(tr, bx, pos.y + 0.16 + dfxRnd(age * 17 + k) * 0.35, bz, sy * 0.5 + (dfxRnd(age * 19 + k * 3) - 0.5) * 0.7, 0.25, cy * 0.5 + (dfxRnd(age * 23 + k * 3) - 0.5) * 0.7, s, 0.7, 0.55, 1.25, 0.04, 0.03, 0.1, 0.78 * Math.max(0.35, run), dfxRnd(age * 29 + k) * 6.3, 1.5, 0, 0.1, 0.5, 0.4, 1, 1);
        if (k === 1) dfxCardEmit(tw, bx, pos.y + 0.3, bz, (dfxRnd(age * 31) - 0.5) * 0.5, 0.3, (dfxRnd(age * 37) - 0.5) * 0.5, s, 0.5, 0.4, 0.82, 0.55, 0.2, 0.95, 0.45 * Math.max(0.3, run), dfxRnd(age * 41) * 6.3, 1.8, 0, 0.08, 0.45, 0.45, 1, 1.3); }
      if (Math.sin(age * 2.1) > 0.72) dfxCardEmit(sp, pos.x, pos.y + 0.42, pos.z, (dfxRnd(age * 43) - 0.5) * 0.8, 0.5, (dfxRnd(age * 47) - 0.5) * 0.8, s, 0.35, 0.13, 0.035, 0.75, 0.36, 1.0, 0.85, 0, 3.6, 1, 0.05, 0.45, 0.45, 1, 1); } };
  const handle = dfxHandle(fx); handle.move = function (nx, ny, nz, yw) { root.position.set(nx, Number.isFinite(ny) ? ny : dfxGY(nx, nz, gy), nz); if (yw !== undefined) root.rotation.y = yw; fx.cx = nx; fx.cz = nz; };
  return handle;
} catch (e) { dfxErr(e); return null; } }

function fdxProwlerBurst(p) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(0.75, p.x, gy + 0.45, p.z);
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 28, false), tw = dfxLayer(fx, "magic5", "add", "bill", 24, false), sp = dfxLayer(fx, "spark1", "add", "bill", 28, false), ar = dfxLayer(fx, "arc1", "add", "bill", 16, false), st = dfxLayer(fx, "star3", "add", "bill", 8, false);
  dfxCard(st, p.x, gy + 0.45, p.z, 0, 0, 0, T0, 0.32, 0.48, 1.6, 0.76, 0.34, 1.0, 0.88, 0, 1.6, 0, 0.05, 0.35, 0.45, 1, 1);
  dfxCard(tw, p.x, gy + 0.42, p.z, 0, 0.2, 0, T0 + 0.02, 0.45, 0.6, 1.7, 0.45, 0.18, 0.85, 0.55, 0, 1.2, 0, 0.08, 0.45, 0.45, 1, 1);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3 + dfxRnd(i) * 0.4, r = 0.45 + dfxRnd(i + 2) * 1.0;
    dfxCard(sm, p.x + Math.cos(a) * 0.18, gy + 0.25 + dfxRnd(i + 4) * 0.35, p.z + Math.sin(a) * 0.18, Math.cos(a) * r * 1.45, 0.35 + dfxRnd(i) * 0.45, Math.sin(a) * r * 1.45, T0 + i * 0.008, 0.6, 0.36, 0.95, 0.06, 0.04, 0.12, 0.8, dfxRnd(i * 3) * 6.3, 1.3, 0, 0.1, 0.55, 0.4, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.3, r = 0.6 + dfxRnd(i + 5) * 0.9; dfxCard(ar, p.x + Math.cos(a) * 0.16, gy + 0.4, p.z + Math.sin(a) * 0.16, Math.cos(a) * r * 1.5, 0.6, Math.sin(a) * r * 1.5, T0 + i * 0.01, 0.32, 0.26, 0.52, 0.72, 0.36, 1.0, 0.8, a, 2.8, 0, 0.05, 0.4, 0.45, 1, 1.4); }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.3 + dfxRnd(i * 2.1) * 0.4, r = 0.55 + dfxRnd(i + 3) * 0.95; dfxCard(sp, p.x + Math.cos(a) * 0.12, gy + 0.35, p.z + Math.sin(a) * 0.12, Math.cos(a) * r * 2.1, 0.7 + dfxRnd(i) * 0.7, Math.sin(a) * r * 2.1, T0 + 0.01, 0.42, 0.14, 0.035, 0.82, 0.42, 1.0, 0.9, a, 4.4, 5, 0.04, 0.4, 0.45, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Seize orb: black-purple ink knot with red vein pulses; move() follows the arc.
function fdxSeizeOrb(x, y, z) { try {
  const G = ifxGeos(), grp = new THREE.Group(); grp.position.set(x, y, z);
  const ink = dfxMeshMat(null, "norm", 0x100a1c, 0.96, false), ink2 = dfxMeshMat(null, "norm", 0x24123c, 0.92, false), vein = dfxMeshMat(null, "add", 0xff3a5a, 0.92, false), purple = dfxMeshMat(null, "add", 0x8c4cff, 0.75, false);
  b4Mesh(G.sph, ink, 0.24, 0.27, 0.24, 0, 0, 0, grp);
  for (let i = 0; i < 5; i++) { const a = i * 1.256; b4Mesh(G.cone, i % 2 ? ink2 : ink, 0.1, 0.28, 0.085, Math.cos(a) * 0.18, Math.sin(i * 2.3) * 0.12, Math.sin(a) * 0.18, grp, Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); }
  b4Mesh(G.sph, purple, 0.085, 0.10, 0.055, 0, 0.02, -0.23, grp);
  b4Mesh(G.sph, vein, 0.045, 0.055, 0.035, 0, 0.02, -0.275, grp);
  b4Mesh(G.sph, dfxMeshMat(null, "add", 0xffd8cc, 0.9, false), 0.04, 0.022, 0.03, 0, 0.03, -0.25, grp);
  scene.add(grp); grp.scale.setScalar(0.85);
  const fx = dfxNew(1e9, x, y, z); fx.objs.push(grp); fx.centerObj = grp;
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 40, true), tw = dfxLayer(fx, "magic5", "add", "bill", 30, true), sp = dfxLayer(fx, "spark4", "add", "bill", 16, true);
  fx._ne = 0; fx.tick = function (dt, age) { grp.rotation.y += dt * 2.2; const p = grp.position, s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.04; for (let k = 0; k < 2; k++) { dfxCardEmit(tr, p.x + (dfxRnd(age * 7 + k * 3) - 0.5) * 0.22, p.y + (dfxRnd(age * 9 + k) - 0.5) * 0.22, p.z + (dfxRnd(age * 11 + k * 5) - 0.5) * 0.22, (dfxRnd(age * 13 + k) - 0.5) * 0.35, -0.1, (dfxRnd(age * 17 + k) - 0.5) * 0.35, s, 0.42, 0.24, 0.55, 0.05, 0.03, 0.11, 0.6, dfxRnd(age * 19 + k) * 6.3, 1.5, 0, 0.1, 0.5, 0.4, 1, 1);
      if (k === 1) dfxCardEmit(tw, p.x, p.y, p.z, (dfxRnd(age * 21) - 0.5) * 0.35, 0.08, (dfxRnd(age * 23) - 0.5) * 0.35, s, 0.32, 0.18, 0.4, 0.58, 0.18, 0.95, 0.42, 0, 1.8, 0, 0.08, 0.45, 0.45, 1, 1.2); }
      if (Math.sin(age * 3.1) > 0.78) dfxCardEmit(sp, p.x, p.y, p.z, (dfxRnd(age * 29) - 0.5) * 0.55, 0.25, (dfxRnd(age * 31) - 0.5) * 0.55, s, 0.28, 0.12, 0.035, 1.0, 0.36, 0.38, 0.9, 0, 3.4, 1, 0.05, 0.45, 0.45, 1, 1); } };
  const handle = dfxHandle(fx); handle.move = function (nx, ny, nz) { grp.position.set(nx, ny, nz); fx.cx = nx; fx.cy = ny; fx.cz = nz; };
  return handle;
} catch (e) { dfxErr(e); return null; } }

// Seize pool: dark pool holding a blob of black tendrils with violet-red glow.
function fdxSeizePool(p, r, seconds) { try {
  p = dfxPP(p); const R = r || 3.5, TTL = Math.max(1, seconds || 4.5), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  const ink = dfxMeshMat(null, "norm", 0x0b0714, 0.94, false), ink2 = dfxMeshMat(null, "norm", 0x1e1334, 0.92, false), rimM = dfxMeshMat(null, "add", 0x8a66ff, 0.8, false), coreM = dfxMeshMat(null, "add", 0x8f5cff, 0.6, false);
  const blob = b4Mesh(G.sph, ink, R * 0.28, 0.68, R * 0.28, 0, 0.52, 0, grp);
  const core = b4Mesh(G.sph, coreM, R * 0.085, 0.15, R * 0.085, 0, 0.62, 0, grp);
  const teth = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3, rr = R * (0.18 + 0.46 * (i % 3) / 2), g = new THREE.Group(); g.position.set(Math.cos(a) * rr, 0.1, Math.sin(a) * rr); g.rotation.y = -a;
    b4Mesh(G.cyl, i % 3 === 0 ? ink2 : ink, 0.095 + (i % 2) * 0.035, 1.15 + (i % 3) * 0.32, 0.095, 0, 0.58 + (i % 3) * 0.14, 0, g, 0.35 + (i % 2) * 0.3, 0, 0.1);
    b4Mesh(G.cone, i % 4 === 0 ? rimM : ink2, 0.11, 0.42, 0.085, 0, 1.3 + (i % 3) * 0.2, 0.25, g, -0.7, 0, 0); grp.add(g); teth.push(g); }
  grp.scale.setScalar(1.05); scene.add(grp);
  const fx = dfxNew(TTL, p.x, gy + 0.55, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 20, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 36, true), tw = dfxLayer(fx, "magic5", "add", "bill", 34, true), sp = dfxLayer(fx, "spark4", "add", "bill", 22, true), st = dfxLayer(fx, "star3", "add", "bill", 10, false);
  dfxGroundAdd(gd, p.x, gy + 0.05, p.z, T0, TTL, R * 0.5, R * 1.02, 0.05, 0.03, 0.10, 0.9, 0.15, 0.25, 0, 0);
  dfxCard(st, p.x, gy + 0.5, p.z, 0, 0, 0, T0 + 0.02, 0.36, 0.28, 0.65, 0.3, 0.18, 0.62, 0.4, 0, 1.6, 0, 0.05, 0.35, 0.45, 1, 1);
  fx._ne = 0; fx._ng = 0; fx.tick = function (dt, age) { const t = age; for (let i = 0; i < teth.length; i++) { teth[i].rotation.z = Math.sin(t * 2.0 + i * 1.3) * 0.14; teth[i].rotation.x = 0.1 + Math.sin(t * 1.6 + i) * 0.12; teth[i].scale.y = 1 + 0.08 * Math.sin(t * 3.2 + i * 1.7); }
    blob.scale.y = 0.68 + 0.05 * Math.sin(t * 3.0); var cs = 1 + 0.1 * Math.sin(t * 4.2); core.scale.set(R * 0.085 * cs, 0.15 * cs, R * 0.085 * cs);
    const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.07; for (let k = 0; k < 2; k++) { const a = dfxRnd(age * 7 + k * 3.1) * 6.3, rr = R * (0.18 + dfxRnd(age * 9 + k * 5) * 0.6);
        dfxCardEmit(sm, p.x + Math.cos(a) * rr, gy + 0.2 + dfxRnd(age * 11 + k) * 0.3, p.z + Math.sin(a) * rr, Math.cos(a) * 0.2, 0.35, Math.sin(a) * 0.2, s, 0.8, 0.32, 0.75, 0.05, 0.03, 0.1, 0.55, dfxRnd(age * 13 + k) * 6.3, 1.2, 0, 0.12, 0.55, 0.4, 1, 1);
        if (k === 1) dfxCardEmit(tw, p.x + (dfxRnd(age * 17) - 0.5) * R * 0.4, gy + 0.3 + dfxRnd(age * 19) * 0.5, p.z + (dfxRnd(age * 23) - 0.5) * R * 0.4, (dfxRnd(age * 29) - 0.5) * 0.35, 0.5, (dfxRnd(age * 31) - 0.5) * 0.35, s, 0.45, 0.14, 0.28, 0.42, 0.24, 0.82, 0.28, 0, 1.6, 0, 0.1, 0.45, 0.45, 1, 1.3); } }
      fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.2; const a = dfxRnd(age * 37) * 6.3, rr = R * (0.15 + dfxRnd(age * 41) * 0.65); dfxCardEmit(sp, p.x + Math.cos(a) * rr, gy + 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5, s, 0.42, 0.12, 0.035, 0.85, 0.55, 1.0, 0.9, 0, 3.6, 1, 0.05, 0.45, 0.45, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Haunt orb: floating black eye with red glow; move() follows the arc.
function fdxHauntOrb(x, y, z) { try {
  const G = ifxGeos(), grp = new THREE.Group(); grp.position.set(x, y, z);
  const ink = dfxMeshMat(null, "norm", 0x0b0714, 0.96, false), ink2 = dfxMeshMat(null, "norm", 0x1d1330, 0.95, false), redM = dfxMeshMat(null, "add", 0xff3048, 0.95, false), purple = dfxMeshMat(null, "add", 0xb04cff, 0.82, false), cream = dfxMeshMat(null, "add", 0xffd8cc, 0.92, false), dark = dfxMeshMat(null, "norm", 0x05040a, 1, false);
  b4Mesh(G.sph, ink, 0.22, 0.24, 0.2, 0, 0, 0, grp);
  b4Mesh(G.sph, cream, 0.135, 0.115, 0.075, 0, 0.02, -0.16, grp);
  b4Mesh(G.sph, purple, 0.095, 0.095, 0.05, 0, 0.02, -0.205, grp);
  b4Mesh(G.sph, redM, 0.072, 0.072, 0.04, 0, 0.02, -0.24, grp);
  b4Mesh(G.sph, dark, 0.028, 0.062, 0.025, 0, 0.02, -0.27, grp);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.3; b4Mesh(G.cone, ink2, 0.085, 0.34 + (i % 2) * 0.1, 0.075, Math.cos(a) * 0.16, -0.17 - (i % 2) * 0.04, Math.sin(a) * 0.13, grp, 0.45, 0, 0.35); }
  grp.scale.setScalar(0.92); scene.add(grp);
  const fx = dfxNew(1e9, x, y, z); fx.objs.push(grp); fx.centerObj = grp;
  const tr = dfxLayer(fx, "vapor3", "norm", "bill", 36, true), tw = dfxLayer(fx, "magic5", "add", "bill", 26, true), sp = dfxLayer(fx, "spark4", "add", "bill", 14, true);
  fx._ne = 0; fx.tick = function (dt, age) { grp.rotation.y = Math.sin(age * 1.8) * 0.25; const p = grp.position, s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.05; for (let k = 0; k < 2; k++) { dfxCardEmit(tr, p.x + (dfxRnd(age * 7 + k * 3) - 0.5) * 0.2, p.y + (dfxRnd(age * 9 + k) - 0.5) * 0.2, p.z + (dfxRnd(age * 11 + k * 5) - 0.5) * 0.2, (dfxRnd(age * 13 + k) - 0.5) * 0.25, -0.12, (dfxRnd(age * 17 + k) - 0.5) * 0.25, s, 0.45, 0.22, 0.5, 0.05, 0.03, 0.1, 0.55, dfxRnd(age * 19 + k) * 6.3, 1.4, 0, 0.1, 0.5, 0.4, 1, 1);
      if (k === 1) dfxCardEmit(tw, p.x, p.y - 0.04, p.z, (dfxRnd(age * 21) - 0.5) * 0.22, 0.08, (dfxRnd(age * 23) - 0.5) * 0.22, s, 0.32, 0.18, 0.36, 0.8, 0.16, 0.32, 0.4, 0, 1.8, 0, 0.08, 0.45, 0.45, 1, 1.2); }
      if (Math.sin(age * 5) > 0.8) dfxCardEmit(sp, p.x, p.y, p.z, (dfxRnd(age * 29) - 0.5) * 0.4, 0.22, (dfxRnd(age * 31) - 0.5) * 0.4, s, 0.28, 0.1, 0.03, 1.0, 0.3, 0.38, 0.9, 0, 3.4, 1, 0.05, 0.45, 0.45, 1, 1); } };
  const handle = dfxHandle(fx); handle.move = function (nx, ny, nz) { grp.position.set(nx, ny, nz); fx.cx = nx; fx.cy = ny; fx.cz = nz; };
  return handle;
} catch (e) { dfxErr(e); return null; } }

// Haunt burst: dark watcher rises with a huge red eye and a magenta reveal pulse.
function fdxHauntBurst(p) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy + 1.25, p.z);
  const ink = dfxMeshMat(null, "norm", 0x0b0714, 0.95, false), redM = dfxMeshMat(null, "add", 0xff2f46, 0.95, false), cream = dfxMeshMat(null, "add", 0xffdcd0, 0.95, false), purple = dfxMeshMat(null, "add", 0xb04cff, 0.85, false), dark = dfxMeshMat(null, "norm", 0x07050b, 1, false), rim = dfxMeshMat(null, "add", 0xc04a9a, 0.78, false);
  const body = new THREE.Group(); grp.add(body);
  b4Mesh(G.sph, ink, 0.42, 0.58, 0.36, 0, 0, 0, body);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3; b4Mesh(G.cone, rim, 0.14, 0.65, 0.1, Math.cos(a) * 0.36, -0.46, Math.sin(a) * 0.3, body, 0.4, 0, 0.4); }
  b4Mesh(G.sph, cream, 0.29, 0.22, 0.13, 0, 0.1, -0.27, body);
  b4Mesh(G.sph, purple, 0.21, 0.21, 0.09, 0, 0.1, -0.35, body);
  b4Mesh(G.sph, redM, 0.17, 0.17, 0.075, 0, 0.1, -0.39, body);
  b4Mesh(G.sph, dark, 0.07, 0.11, 0.045, 0, 0.1, -0.45, body);
  scene.add(grp);
  const fx = dfxNew(1.5, p.x, gy + 1.2, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 32, false), tw = dfxLayer(fx, "magic5", "add", "bill", 32, false), ar = dfxLayer(fx, "arc1", "add", "bill", 22, false), sp = dfxLayer(fx, "spark1", "add", "bill", 28, false), st = dfxLayer(fx, "star3", "add", "bill", 8, false), fl = dfxLayer(fx, "flare1", "add", "bill", 6, false);
  dfxCard(fl, p.x, gy + 1.25, p.z, 0, 0, 0, T0, 0.38, 0.7, 2.4, 1.0, 0.35, 0.5, 0.88, 0, 1.4, 0, 0.04, 0.35, 0.45, 1, 1);
  dfxCard(st, p.x, gy + 1.25, p.z, 0, 0, 0, T0 + 0.01, 0.32, 0.75, 2.2, 1.0, 0.78, 0.42, 0.88, 0, 2.0, 0, 0.04, 0.3, 0.45, 1, 1);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.3, r = 1.2 + dfxRnd(i + 2) * 1.5; dfxCard(ar, p.x + Math.cos(a) * 0.25, gy + 1.1 + (dfxRnd(i) - 0.5) * 0.9, p.z + Math.sin(a) * 0.25, Math.cos(a) * r * 1.7, 0.6 + dfxRnd(i + 3) * 1.0, Math.sin(a) * r * 1.7, T0 + 0.02 + i * 0.008, 0.42, 0.28, 0.65, 0.82, 0.3, 0.62, 0.82, a, 2.8, 0, 0.05, 0.4, 0.45, 1, 1.4); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.3, r = 0.25 + dfxRnd(i + 5) * 0.8; dfxCard(sp, p.x + Math.cos(a) * 0.18, gy + 1.15, p.z + Math.sin(a) * 0.18, Math.cos(a) * r * 2.0, 0.9 + dfxRnd(i) * 1.1, Math.sin(a) * r * 2.0, T0 + 0.02, 0.48, 0.18, 0.045, 1.0, 0.45, 0.6, 0.9, a, 4.4, 5, 0.04, 0.4, 0.45, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3, r = 0.2 + dfxRnd(i + 3) * 0.45; dfxCard(sm, p.x + Math.cos(a) * r, gy + 1.1 + (dfxRnd(i) - 0.5) * 0.7, p.z + Math.sin(a) * r, Math.cos(a) * 1.2, 0.45 + dfxRnd(i + 2) * 0.35, Math.sin(a) * 1.2, T0 + 0.02 + i * 0.006, 0.75, 0.42, 1.15, 0.05, 0.03, 0.1, 0.55, dfxRnd(i * 5) * 6.3, 1.2, 0, 0.1, 0.55, 0.4, 1, 1); }
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.25), out = Math.min(1, Math.max(0, (age - 0.6) / 0.9)); const s = (0.55 + 0.45 * k) * (1 - out * 0.55); grp.scale.setScalar(s); body.rotation.y += dt * 0.9; grp.position.y = gy + 1.25 + Math.min(0.3, age * 0.22); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Nightfall: forward wave of dark matter with reaching shapes and a black ground trail.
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

// Mosh Pit boom: lime goo geyser with flying blobs and shock ring.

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

// Incendiary: grenade that leaves a long burning line on the ground.

// Sky Smoke: dense dark smoke dome dropped from the sky with a falling column.

// Orbital Strike: sky beam onto a burning circle with scorched ground and rising embers.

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

// Shock Bolt: blue-white clap of lightning with ground ring, jagged arc cards and sparks.

// Shock Bolt: blue-white clap of lightning with ground ring, jagged arc cards and sparks.

// Shock Bolt: blue-white clap of lightning with ground ring, jagged arc cards and sparks.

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

// Fault Line: one hard jagged crack line torn through the ground with thin white-orange core and small branches.

// Rolling Thunder: one compact ground quake burst with rings, radial ground cracks and dust, so separate bursts read separately.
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
// ---------- BATCH 5 FIXES (Nightfall, KAY/O husk, Aftershock, Mosh Pit) ----------
// Fade Nightfall: one tall forward-rolling dark nightmare wave with a curled crest, dark ground trail, no beads or sparkles.
function fdxNightfall(p, yaw, dist, w, seconds) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), W = w || 9, D = dist || 14, TTL = Math.max(1, seconds || 2.5), T0 = dfxU.value;
  const Y = yaw || 0, ux = Math.sin(Y), uz = Math.cos(Y), sx = -uz, sz = ux, Rc = W * 0.66, TH = W / Rc, H = 4.0;
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = Y; scene.add(root);
  const geo = new THREE.CylinderGeometry(Rc, Rc + 0.15, H, 28, 3, true, -TH / 2, TH); geo.translate(0, H / 2, -Rc);
  const crestG = new THREE.CylinderGeometry(Rc + 0.3, Rc + 0.62, 0.82, 28, 2, true, -TH / 2, TH); crestG.translate(0, H - 0.3, -Rc + 0.34);
  const crest2G = new THREE.CylinderGeometry(Rc + 0.12, Rc + 0.36, 0.3, 28, 1, true, -TH / 2, TH); crest2G.translate(0, H + 0.14, -Rc + 0.12);
  const shell = b5Mesh(root, geo, dfxMeshMat("vapor3", "norm", 0x3a2c6e, 0.97, false), 1, 1, 1, 0, 0, 0); shell.renderOrder = 4; shell.material.side = THREE.DoubleSide;
  const body = b5Mesh(root, geo, dfxMeshMat(null, "norm", 0x120b28, 0.97, false), 0.96, 0.975, 0.96, 0, 0, -0.07); body.renderOrder = 3; body.material.side = THREE.DoubleSide;
  const crest = b5Mesh(root, crestG, dfxMeshMat("smoke", "norm", 0x6a56b4, 0.97, false), 1, 1, 1, 0, 0, 0); crest.renderOrder = 6; crest.material.side = THREE.DoubleSide;
  const crest2 = b5Mesh(root, crest2G, dfxMeshMat("smoke", "norm", 0x8a78d6, 0.92, false), 1, 1, 1, 0, 0, 0); crest2.renderOrder = 7; crest2.material.side = THREE.DoubleSide;
  const fx = dfxNew(TTL, p.x, gy + 1.2, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { geo.dispose(); crestG.dispose(); crest2G.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 160, true), vp = dfxLayer(fx, "vapor3", "norm", "bill", 110, true), tg = dfxLayer(fx, "vapor3", "norm", "ground", 80, true), edge = dfxLayer(fx, "magic5", "add", "bill", 70, true);
  // static crest wisps along the curled top so the rolling silhouette reads at once
  for (let i = 0; i < 15; i++) { const u = (i + 0.5) / 15, aa = (u - 0.5) * TH, lx = Math.sin(aa) * Rc, lz = -Rc + Math.cos(aa) * Rc - 0.38, q = { x: p.x + lx * Math.cos(-Y) + lz * Math.sin(-Y), z: p.z - lx * Math.sin(-Y) + lz * Math.cos(-Y) };
    dfxCard(sm, q.x, gy + H * (0.84 + 0.18 * dfxRnd(i + 3)), q.z, ux * 0.12, 0.22, uz * 0.12, T0 + i * 0.006, TTL * 0.92, 1.4, 2.7, 0.4, 0.31, 0.74, 0.9, dfxRnd(i * 5) * 6.3, 0.5, 0, 0.06, 0.6, 0.24, 1, 1, 9, dfxRnd(i * 3) * 4); }
  for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, aa = (u - 0.5) * TH, lx = Math.sin(aa) * (Rc + 0.22), lz = -Rc + Math.cos(aa) * (Rc + 0.22) - 0.3, q = { x: p.x + lx * Math.cos(-Y) + lz * Math.sin(-Y), z: p.z - lx * Math.sin(-Y) + lz * Math.cos(-Y) };
    dfxCard(edge, q.x, gy + H * (0.78 + 0.2 * dfxRnd(i + 2)), q.z, ux * 0.12, 0.2, uz * 0.12, T0 + i * 0.012, TTL * 0.88, 0.62, 2.0, i % 2 ? 0.38 : 0.64, 0.5, 1.0, 0.68, dfxRnd(i * 5) * 6.3, 0.5, 0, 0.08, 0.5, 0.25, 1, 1, 9, dfxRnd(i * 3) * 4); }
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) {
    const k = Math.min(1, age / TTL), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, px = p.x + ux * D * e, pz = p.z + uz * D * e;
    root.position.set(px, gy, pz); fx.cx = px; fx.cz = pz;
    const vis = Math.min(1, age / 0.16) * Math.min(1, (TTL - age) / 0.32), s = dfxU.value; root.visible = vis > 0.02; root.scale.setScalar(0.72 + 0.28 * Math.min(1, age / 0.35));
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035;
      for (let i = 0; i < 7; i++) { const off = (dfxRnd(age * 7 + i * 3.1) - 0.5) * W * 0.98, crestC = i < 3, h = crestC ? 3.0 + dfxRnd(age * 11 + i * 5) * 0.95 : 0.2 + dfxRnd(age * 15 + i * 5) * 2.8, ahead = crestC ? 0.32 + dfxRnd(age * 13 + i) * 0.36 : 0.05 + dfxRnd(age * 13 + i) * 0.3;
        const bx = px + sx * off + ux * ahead, bz = pz + sz * off + uz * ahead;
        if (i < 4) dfxCardEmit(sm, bx, gy + h, bz, -ux * 0.5 + (dfxRnd(age * 17 + i) - 0.5) * 0.32, crestC ? 0.22 : 0.25 + dfxRnd(age * 19 + i) * 0.3, -uz * 0.5 + (dfxRnd(age * 23 + i) - 0.5) * 0.32, s, 0.58, crestC ? 1.5 : 1.0, crestC ? 3.3 : 2.5, crestC ? 0.42 : 0.18, crestC ? 0.32 : 0.14, crestC ? 0.78 : 0.34, 0.95 * vis, dfxRnd(age * 29 + i) * 6.3, 0.9, 0, 0.06, 0.55, 0.25, 1, 1, crestC ? 9 : 0, crestC ? dfxRnd(i * 3) * 4 : 0);
        else dfxCardEmit(vp, bx + ux * 0.15, gy + h, bz + uz * 0.15, ux * 0.3, 0.15, uz * 0.3, s, 0.45, 0.9, 2.0, 0.14, 0.1, 0.26, 0.55 * vis, dfxRnd(age * 31 + i) * 6.3, 1.0, 0, 0.08, 0.5, 0.3, 1, 1);
      }
    }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.08;
      for (let i = 0; i < 3; i++) { const off = (i - 1) * W * 0.42; dfxCardEmit(tg, px + sx * off - ux * 0.35, gy + 0.05, pz + sz * off - uz * 0.35, -ux * 0.2, 0, -uz * 0.2, s, 0.5, 1.1, 2.6, 0.08, 0.06, 0.16, 0.8 * vis, dfxRnd(age * 53 + i) * 6.3, 0.5, 0, 0.15, 0.5, 0.2, 1, 1); }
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

// Breach Aftershock: rolling wall of orange energy with a soft smooth gradient, low banding and a modest leading edge.

// Gekko Mosh Pit: thin flat goo puddle with a low centre dome, small beads and thin splash tongues.
function gkxMoshPool(p, r, seconds) { try {
  p = dfxPP(p); const R = r || 3.4, TTL = Math.max(1, seconds || 3.8), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos();
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z); scene.add(grp);
  const P = b7MoshParts(grp, R, G, false);
  const fx = dfxNew(TTL, p.x, gy + 0.22, p.z); fx.objs.push(grp); fx.centerObj = grp;
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 24, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 16, true), gw = dfxLayer(fx, "magic5", "add", "bill", 10, true);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.52, R * 0.94, 0.34, 0.48, 0.12, 0.40, 0.16, 0.75, 0, 0.4);
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) {
    const fin = Math.min(1, age / 0.26), die = Math.max(0, Math.min(1, (TTL - age) / 0.55)), fade = fin * die, s = dfxU.value, vis = fade > 0.02;
    grp.visible = vis; if (!vis) return;
    const grow = 0.84 + 0.16 * (1 - Math.pow(1 - fin, 2));
    for (let i = 0; i < P.puddles.length; i++) { const b = P.puddles[i], u = b.userData; b.scale.set(u.sx * grow, u.sy * (0.65 + 0.35 * fade), u.sz * grow); }
    const pop = 0.86 + 0.14 * Math.min(1, age / 0.18);
    for (let i = 0; i < P.domes.length; i++) { const b = P.domes[i], u = b.userData; b.scale.set(u.sx * pop * grow, u.sy * pop * Math.max(0.06, fade), u.sz * pop * grow); }
    for (let i = 0; i < P.beads.length; i++) { const b = P.beads[i], u = b.userData, k = 0.84 + 0.16 * Math.sin(age * 2.1 + u.ph); b.scale.set(u.s * k, u.s * 0.42 * k, u.s * k); }
    for (let i = 0; i < P.tongues.length; i++) { const b = P.tongues[i], u = b.userData, w = 0.05 * Math.sin(age * 1.5 + u.ph); b.position.set(Math.cos(u.a) * (u.r0 + w), 0.03, Math.sin(u.a) * (u.r0 + w)); b.rotation.y = Math.PI / 2 - u.a + 0.05 * Math.sin(age * 1.8 + u.ph); b.scale.set(u.wid, u.hgt * (0.72 + 0.28 * Math.max(0, Math.sin(age * 1.7 + u.ph))) * Math.max(0.05, fade), u.len); }
    for (let i = 0; i < P.drops.length; i++) { const b = P.drops[i], u = b.userData, tt = age; if (tt > 0.75) { b.visible = false; continue; } const yy = 0.08 + u.vy * tt - 5.2 * tt * tt; const sc = u.s * (1 - 0.3 * Math.min(1, tt / 0.75)) * fade; b.visible = yy > 0.04 && sc > 0.004; b.position.set(Math.cos(u.a) * (u.r0 + u.sp * tt), Math.max(0.04, yy), Math.sin(u.a) * (u.r0 + u.sp * tt)); b.scale.set(sc, sc * 1.05, sc); }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.26; const a = dfxRnd(age * 7 + 1) * 6.3, rr = R * (0.18 + 0.55 * dfxRnd(age * 9 + 2));
      dfxCardEmit(sm, p.x + Math.cos(a) * rr, gy + 0.10, p.z + Math.sin(a) * rr, Math.cos(a) * 0.10, 0.14 + dfxRnd(age * 11) * 0.12, Math.sin(a) * 0.10, s, 0.65, 0.40, 0.95, 0.48, 0.62, 0.18, 0.18 * die, dfxRnd(age * 13) * 6.3, 0.5, 0, 0.18, 0.6, 0.3, 1, 1); }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.34; const a = dfxRnd(age * 15 + 2) * 6.3, rr = R * (0.12 + 0.45 * dfxRnd(age * 17 + 1));
      dfxCardEmit(gw, p.x + Math.cos(a) * rr, gy + 0.12, p.z + Math.sin(a) * rr, Math.cos(a) * 0.12, 0.28, Math.sin(a) * 0.12, s, 0.5, 0.22, 0.55, 0.62, 0.86, 0.22, 0.42 * die, 0, 1.2, 0, 0.18, 0.6, 0.3, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

function gkxMoshBoom(p, r) { try {
  p = dfxPP(p); const R = r || 4.2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos(), fx = dfxNew(1.05, p.x, gy + 0.5, p.z);
  const goo = dfxMeshMat(null, "norm", 0x5c8f2a, 0.94, false), goo2 = dfxMeshMat(null, "norm", 0x46701e, 0.94, false), shine = dfxMeshMat(null, "norm", 0x9bd44e, 0.92, false);
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z); scene.add(grp); fx.objs.push(grp);
  // low spreading puddle and gooey splash lobes
  const puddle = b5Mesh(grp, G.sph, goo, 1.05, 0.07, 1.05, 0, 0.05, 0);
  const puddle2 = b5Mesh(grp, G.sph, goo2, 0.68, 0.055, 0.68, 0.4, 0.045, -0.28);
  const dome = b5Mesh(grp, G.sph, goo, 1.0, 0.85, 1.0, 0, 0.22, 0);
  const sheets = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.3 + 0.25 + (dfxRnd(i + 2) - 0.5) * 0.25, len = 0.34 + dfxRnd(i + 5) * 0.22, wid = 0.24 + dfxRnd(i + 8) * 0.16, h = 0.26 + dfxRnd(i + 3) * 0.16; const b = b5Mesh(grp, G.sph, i % 3 === 0 ? shine : (i % 2 ? goo2 : goo), len, h, wid, Math.cos(a) * 0.38, 0.4, Math.sin(a) * 0.38); b.rotation.set(0.2 * dfxRnd(i + 4), -a, 0.75 + 0.5 * dfxRnd(i + 6)); b.userData = { a: a, len: len, wid: wid, h: h, sp: 2.0 + dfxRnd(i + 11) * 1.6, vy: 2.2 + dfxRnd(i + 7) * 1.3, r0: 0.36 + dfxRnd(i + 13) * 0.2, ph: dfxRnd(i) * 5, tilt: 0.75 + 0.5 * dfxRnd(i + 9) }; sheets.push(b); }
  const drops = [];
  for (let i = 0; i < 14; i++) { const a = i * 0.7 + 0.4 + (dfxRnd(i + 2) - 0.5) * 0.4, s = 0.11 + dfxRnd(i + 4) * 0.09, sp = 1.4 + dfxRnd(i + 6) * 1.8, vy = 2.6 + dfxRnd(i + 8) * 1.6; const m = b5Mesh(grp, G.sph, i % 2 ? goo2 : goo, s, s * 1.1, s, Math.cos(a) * 0.34, 0.42, Math.sin(a) * 0.34); m.userData = { a: a, s: s, sp: sp, vy: vy, ph: dfxRnd(i + 3) * 5 }; drops.push(m); }
  const gl = dfxLayer(fx, "magic5", "add", "ground", 12, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 24, false), dr = dfxLayer(fx, "vapor3", "norm", "bill", 42, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 30, false), gw = dfxLayer(fx, "magic5", "add", "bill", 18, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, 0.85, R * 0.3, R * 1.0, 0.22, 0.38, 0.12, 0.78, 0.12, 0.4, 0, 0.5);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, 0.6, R * 0.25, R * 0.8, 0.34, 0.56, 0.2, 0.18, 0.1, 0.45, 0, 0);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.3 + 0.2, r = 1.0 + dfxRnd(i + 2) * 1.8, h = 1.8 + dfxRnd(i + 4) * 1.2;
    dfxCard(dr, p.x + Math.cos(a) * 0.4, gy + 0.42, p.z + Math.sin(a) * 0.4, Math.cos(a) * r * 1.15, h, Math.sin(a) * r * 1.15, T0 + i * 0.005, 0.8, 1.2, 2.4, 0.55, 0.82, 0.3, 0.78, dfxRnd(i * 3) * 6.3, 1.6, 5.0, 0.08, 0.5, 0.3, 1, 1);
    if (i % 2 === 0) dfxCard(sm, p.x + Math.cos(a) * 0.34, gy + 0.44, p.z + Math.sin(a) * 0.34, Math.cos(a) * r * 0.8, h * 0.6, Math.sin(a) * r * 0.8, T0 + i * 0.008, 0.84, 1.0, 2.0, 0.62, 0.92, 0.36, 0.5, dfxRnd(i * 5) * 6.3, 1.2, 2.6, 0.1, 0.58, 0.3, 1, 1);
    if (i % 2 === 0) dfxCard(gw, p.x + Math.cos(a) * 0.2, gy + 0.55, p.z + Math.sin(a) * 0.2, Math.cos(a) * r * 0.7, 1.0 + dfxRnd(i + 6) * 0.9, Math.sin(a) * r * 0.7, T0 + i * 0.006, 0.6, 0.7, 1.6, 0.6, 1.0, 0.32, 0.55, dfxRnd(i * 7) * 6.3, 1.4, 2.4, 0.08, 0.5, 0.3, 1, 1); }
  fx.tick = function (dt, age) {
    const k = Math.min(1, age / 0.8), fade = Math.min(1, age / 0.07) * Math.max(0, 1 - Math.max(0, (age - 0.42) / 0.6));
    puddle.scale.set((1.1 + 0.9 * k) * fade, 0.065 * fade * (1 - 0.45 * k), (1.1 + 0.9 * k) * fade);
    puddle2.scale.set((0.68 + 0.8 * k) * fade, 0.045 * fade, (0.68 + 0.8 * k) * fade);
    const dk = Math.min(1, age / 0.24), dcol = Math.max(0, 1 - Math.max(0, (age - 0.18) / 0.5)); dome.scale.set(1.05 * dk * dcol, 0.9 * dk * dcol, 1.05 * dk * dcol); dome.visible = dcol > 0.02;
    for (let i = 0; i < sheets.length; i++) { const b = sheets[i], u = b.userData, dist = u.r0 + u.sp * age * (1 - 0.4 * k), hh = Math.max(0.07, 0.32 + u.vy * age - 4.8 * age * age); const st = 0.6 + 0.6 * Math.min(1, age / 0.3);
      b.position.set(Math.cos(u.a) * dist, hh, Math.sin(u.a) * dist); b.rotation.set(0.2 * Math.sin(age * 5 + u.ph), -u.a, u.tilt * (1 - 0.55 * k)); b.scale.set(u.len * (0.85 + 0.55 * st) * (1 - 0.3 * k), Math.max(0.15, u.h * (1.4 - 0.5 * k)) * fade, u.wid * (0.9 + 0.6 * k) * fade); b.visible = fade > 0.02; }
    for (let i = 0; i < drops.length; i++) { const d = drops[i], u = d.userData, dist = 0.36 + u.sp * age * (1 - 0.35 * k), hh = Math.max(0.07, 0.34 + u.vy * age - 5.6 * age * age); d.position.set(Math.cos(u.a) * dist, hh, Math.sin(u.a) * dist); d.rotation.x = age * 6 + u.ph; d.rotation.z = age * 4 + u.ph; const sc = u.s * (1 - 0.35 * k) * fade; d.scale.set(sc, sc * 1.15, sc); d.visible = fade > 0.02; }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// ---------- VIPER (shared dfx runtime, real CC0 textures) ----------
// Snakebite: acid pool with animated bubbles + launcher canister; Poison Cloud: dense toxic smoke; Toxic Screen: green wall with bright top edge; Viper's Pit: huge green-yellow dome dense at the rim, clear inside.




var b5OldA18Smoke = typeof a18SmokeImpl === "function" ? a18SmokeImpl : null;
var b5OldA18SmokeEnd = typeof a18SmokeEndImpl === "function" ? a18SmokeEndImpl : null;
var b5OldA18Petals = typeof a18PetalsImpl === "function" ? a18PetalsImpl : null;

// ---------- OMEN (shared dfx runtime, real CC0 textures) ----------
var b5OmH = [];
function b5OmAdd(h) { if (h) b5OmH.push(h); return h; }
function b5OmPuff(p, ttl, converge) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(ttl, p.x, gy + 0.7, p.z);
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 44, false), vp = dfxLayer(fx, "vapor3", "norm", "bill", 46, false), gr = dfxLayer(fx, "vapor3", "norm", "ground", 8, false);
  const N = 50;
  for (let i = 0; i < N; i++) {
    const a = i * 2.3999, el = (dfxRnd(i * 1.9 + 2) - 0.35) * 1.7, rr = 0.45 + dfxRnd(i * 2.7 + 5) * 1.45;
    const dx = Math.cos(a) * Math.cos(el), dz = Math.sin(a) * Math.cos(el), dy = Math.max(-0.1, Math.sin(el) + 0.35);
    const x = p.x + dx * rr, y = gy + 0.25 + Math.max(0, dy) * rr * 1.2, z = p.z + dz * rr;
    const outV = converge ? -rr * 1.7 : rr * 1.45;
    dfxCard(i % 2 ? sm : vp, x, y, z, dx * outV * 0.85, (converge ? 0.45 : 0.95) + dfxRnd(i + 4) * 0.65, dz * outV * 0.85, T0 + i * 0.004, ttl * (0.72 + 0.2 * dfxRnd(i + 7)), 0.9, 1.75, 0.024, 0.02, 0.05, 0.96, dfxRnd(i * 5) * 6.3, 0.9, 0, 0.07, 0.62, 0.2, 1, 1, i % 3 === 0 ? 9 : 0, i % 3 === 0 ? dfxRnd(i * 3) * 5 : 0);
  }
  dfxGroundAdd(gr, p.x, gy + 0.045, p.z, T0, ttl, 0.8, 2.5, 0.014, 0.012, 0.032, 0.82, 0.12, 0.5, 0, 0);
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Paranoia: dark shadow projectile flying forward with dark trail and violet/cyan core.

// Dark Cover: dense dark smoke ball with dark rim (shared dense smoke, no glass bubble).

// From the Shadows: dark pool and dense black re-forming smoke column, no bright core or sparkles.
// ---------- ASTRA (shared dfx runtime, real CC0 textures) ----------
var b5AsH = [];
function b5AsAdd(h) { if (h) b5AsH.push(h); return h; }
function asxEnd(h) { dfxEnd(h); }
function asxReset() { while (b5AsH.length) { try { dfxEnd(b5AsH.pop()); } catch (e) {} } }


// Gravity Well: purple star pulling inward, rotating rings + converging spiral cards.

// Nova Pulse: purple charge swirl then expanding shock ring + tall violet-pink pulse column/star flare.

// Nebula: dense purple smoke star (shared dense smoke + star sparkles + warm core at the base).

// Cosmic Divide: long curved starry nebula wall that follows a gentle bow with an irregular wavy top, no straight trim.

// ---------- HARBOR (shared dfx runtime, real CC0 textures) ----------
var b5HbH = [];
function b5HbAdd(h) { if (h) b5HbH.push(h); return h; }

// Thrown water orb (Cascade / Storm Surge cast) with splash trail.

// Cascade: long low rolling water wall with smooth blue face and white foam crest.
function hbxCascade(p, r, life, yaw) { try {
  p = dfxPP(p); const W = r || 6.6, D = life && life.dist ? life.dist : 13, TTL = Math.max(2.4, D / 5.2 + 1.1), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, Y = yaw || 0;
  const ux = -Math.sin(Y), uz = -Math.cos(Y), sx = -uz, sz = ux, H = 2.15;
  const cW = [0.92, 0.98, 1.0], tint = [0.03, 0.30, 0.50];
  const wkey = "b11cas_" + Math.round(W * 10) + "_" + Math.round(D * 10);
  const g = dfxGeom(wkey, function () { return b11WaveGeo2(W, H, 18, 9, 1.35, tint, cW, 24); });
  const m = b11WaveMat();
  const root = new THREE.Mesh(g, m); root.position.set(p.x, gy, p.z); root.rotation.y = Y + Math.PI; root.renderOrder = 4; root.frustumCulled = false; root.raycast = function () {}; scene.add(root);
  const fx = dfxNew(TTL, p.x, gy + 1.0, p.z); fx.objs.push(root); fx.centerObj = root; fx.doneFns = [function () { b11WaveMatPut(m); }];
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 60, true), vp = dfxLayer(fx, "vapor3", "norm", "bill", 36, true), gw = dfxLayer(fx, "magic5", "add", "bill", 16, true), tg = dfxLayer(fx, "vapor3", "norm", "ground", 40, true);
  const C = 1.35 * H * 0.44;
  function crestPt(u, t) {
    const a = t <= 0.76 ? t / 0.76 : 0, b = t > 0.76 ? (t - 0.76) / 0.24 : 0;
    const y = t <= 0.76 ? H * a : H * (1 - 0.24 * Math.pow(b, 1.5)), z = t <= 0.76 ? C * Math.pow(a, 2.35) : C * (1 + 0.34 * Math.sin(b * Math.PI * 0.5));
    const hs = 0.70 + 0.30 * Math.pow(Math.sin(u * Math.PI), 0.55), bow = 0.24 * (1 - Math.pow(2 * (u - 0.5), 2)) * Math.pow(t, 1.3);
    return { x: (u - 0.5) * W, y: Math.max(0, y * hs), z: z + bow + 0.16 * Math.sin(u * Math.PI * 3 + 0.7) * t };
  }
  for (let i = 0; i < 10; i++) { const u = dfxRnd(i * 2.3 + 1), cp = crestPt(u, 0.80), wx = p.x - cp.x * Math.cos(Y) - cp.z * Math.sin(Y), wz = p.z + cp.x * Math.sin(Y) - cp.z * Math.cos(Y);
    dfxCard(sm, wx, gy + cp.y + 0.12, wz, -ux * 0.2, 0.35, -uz * 0.2, T0 + 0.05 + i * 0.01, 0.85, 0.85, 1.65, 0.88, 0.97, 1.0, 0.55, dfxRnd(i * 5) * 6.3, 0.7, 0, 0.1, 0.6, 0.25, 1, 1); }
  fx._ne = 0; fx._ng = 0;
  fx.tick = function (dt, age) {
    const k = Math.min(1, age / TTL), e = k <= 1 ? k * (0.92 + 0.08 * k) : 1, px = p.x + ux * D * e, pz = p.z + uz * D * e;
    const grow = 1 - Math.pow(1 - Math.min(1, age / 0.18), 2), die = Math.min(1, age / 0.12) * Math.min(1, (TTL - age) / 0.4);
    if (!fx._ext) { root.position.set(px, gy, pz); fx.cx = px; fx.cz = pz; } else { px = root.position.x; pz = root.position.z; fx.cx = px; fx.cz = pz; }
    root.visible = die > 0.02; root.scale.set(0.88 + 0.12 * grow, Math.max(0.06, grow * (0.30 + 0.70 * Math.min(1, (TTL - age) / 0.35))), 0.88 + 0.12 * grow);
    m.opacity = 0.92 * die;
    const s = dfxU.value; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.055;
      const u = dfxRnd(age * 7.1 + 1), cp = crestPt(u, 0.80 + 0.10 * dfxRnd(age * 9 + 2)), wx = px - cp.x * Math.cos(Y) - cp.z * Math.sin(Y), wz = pz + cp.x * Math.sin(Y) - cp.z * Math.cos(Y);
      dfxCardEmit(sm, wx, gy + cp.y + 0.08, wz, -ux * 0.35 + (dfxRnd(age * 11) - 0.5) * 0.25, 0.25 + dfxRnd(age * 13) * 0.25, -uz * 0.35 + (dfxRnd(age * 17) - 0.5) * 0.25, s, 0.62, 0.55, 1.45, 0.88, 0.97, 1.0, 0.66 * die, dfxRnd(age * 19) * 6.3, 0.8, 0, 0.08, 0.6, 0.25, 1, 1, 9, dfxRnd(age * 3) * 4);
      const u2 = dfxRnd(age * 5.3 + 4), cp2 = crestPt(u2, 0.55 + 0.25 * dfxRnd(age * 7 + 3)), wx2 = px - cp2.x * Math.cos(Y) - cp2.z * Math.sin(Y), wz2 = pz + cp2.x * Math.sin(Y) - cp2.z * Math.cos(Y);
      dfxCardEmit(vp, wx2, gy + cp2.y, wz2, -ux * 0.25, 0.12, -uz * 0.25, s, 0.48, 0.55, 1.15, 0.55, 0.84, 0.95, 0.35 * die, dfxRnd(age * 23) * 6.3, 0.6, 0, 0.12, 0.6, 0.3, 1, 1);
      if (dfxRnd(age * 31) > 0.45) dfxCardEmit(gw, px + sx * (dfxRnd(age * 29) - 0.5) * W * 0.8 - ux * 0.2, gy + H * 0.75, pz + sz * (dfxRnd(age * 29) - 0.5) * W * 0.8 - uz * 0.2, 0, 0.24, 0, s, 0.4, 0.35, 0.95, 0.70, 0.93, 1.0, 0.20 * die, 0, 1.0, 0, 0.12, 0.55, 0.3, 1, 1);
    }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.075; for (let i = 0; i < 2; i++) { const off = (i ? 1 : -1) * W * (0.22 + 0.20 * dfxRnd(age * 41 + i));
      dfxCardEmit(tg, px + sx * off - ux * 0.35, gy + 0.05, pz + sz * off - uz * 0.35, -ux * 0.18, 0, -uz * 0.18, s, 0.55, 0.75, 1.85, 0.58, 0.85, 0.94, 0.42 * die, dfxRnd(age * 53 + i) * 6.3, 0.4, 0, 0.16, 0.55, 0.22, 1, 1);
    } }
  };
  const h = dfxHandle(fx); h.obj = root;
  h.setPos = function (q) { try { fx._ext = 1; root.position.set(q.x, q.y == null ? gy : q.y, q.z); fx.cx = q.x; fx.cy = (q.y == null ? gy : q.y) + 1; fx.cz = q.z; } catch (e) {} };
  h.setDir = function (yw) { try { root.rotation.y = yw + Math.PI; } catch (e) {} };
  h.move = function (x, y, z) { fx._ext = 1; root.position.set(x, y, z); fx.cx = x; fx.cy = y; fx.cz = z; };
  return b5HbAdd(h);
} catch (e) { dfxErr(e); return null; } }


// High Tide: long water wall extending behind the wall head; handle.setPos/setDir follow the caller.

// Cove: smooth clear water dome with a darker wet foot, soft blue edge and moving water sheen; no rings.


// Reckoning: shallow pool with branching geysers and stun shock rings.

// ---------- CLOVE (shared dfx runtime, real CC0 textures) ----------
var b5CvH = [];
function b5CvAdd(h) { if (h) b5CvH.push(h); return h; }

// Pick-me-up: green heal glow at the player/ground with rising motes and a soft pillar.

// Meddle: thrown purple orb with decaying violet trail.

// Meddle burst: purple decaying pool with soft smoke, ring and fragments.

// Ruse: rough-topped mound of lavender-grey smoke rising from the ground (lumpy lobes, no smooth ball).

// Not Dead Yet: green revive light from the ground (pillars, rings, rising motes, butterflies→stars).
// ---------- BATCH 6 SHARED (sentinels: Sage/Cypher/Killjoy/Chamber/Deadlock/Vyse) ----------
// Later assignments wrap the old sentinel fx entries: the old handle keeps every gameplay
// property (segs, setArmed, setPos, orbs, update, detonate), its old placeholder objects are hidden,
// and the new pooled dfx visual runs on the same lifetime (ended from old fx.done).
function b6HideOld(oldH) { try { if (oldH && oldH.fx && oldH.fx.objs) oldH.fx.objs.forEach(function (o) { if (o) o.visible = false; }); } catch (e) {} }
function b6Bind(oldH, newH) {
  if (!oldH) return newH;
  try {
    b6HideOld(oldH);
    var ofx = oldH.fx, nfx = newH && newH.fx ? newH.fx : newH;
    if (ofx && !ofx.__b6) {
      ofx.__b6 = 1; var d0 = ofx.done;
      ofx.done = function () {
        try { if (newH && newH.end) newH.end(); else if (nfx && nfx.__dfx) dfxEnd({ fx: nfx }); } catch (e) {}
        return d0 ? d0.apply(this, arguments) : null;
      };
      if (nfx && nfx.__dfx && ofx.ttl) { try { if (ofx.ttl >= 1e8) nfx.ttl = 1e9; else if (nfx.ttl > ofx.ttl + 0.05) nfx.ttl = ofx.ttl; } catch (e) {} }
      var hooks = ["move", "setPos", "setYaw", "setHead", "update", "setArmed", "detonate", "set", "flash", "breakSeg", "setHp"];
      for (var i = 0; i < hooks.length; i++) (function (m) {
        if (typeof oldH[m] === "function" && nfx && typeof nfx["b6_" + m] === "function") {
          var f0 = oldH[m];
          oldH[m] = function () { try { nfx["b6_" + m].apply(nfx, arguments); } catch (e) {} return f0.apply(this, arguments); };
        }
      })(hooks[i]);
    }
  } catch (e) {}
  return oldH;
}
function b6Wrap(oldFn, build) {
  return function () {
    var oldH = null; try { if (typeof oldFn === "function") oldH = oldFn.apply(this, arguments); } catch (e) { dfxErr(e); }
    var newH = null; try { newH = build.apply(null, arguments); } catch (e) { dfxErr(e); }
    if (!oldH) return newH;
    if (newH) { try { b6Bind(oldH, newH); } catch (e) {} }
    return oldH;
  };
}
function b6G(k, make) { return dfxGeom("b6_" + k, make); }
function b6M(parent, geo, mat, sx, sy, sz, x, y, z, rx, ry, rz) { return b5Mesh(parent, geo, mat, sx, sy, sz, x, y, z, rx, ry, rz); }
function b6L(fx, tex, blend, mode, max, dyn) { return dfxLayer(fx, tex, blend, mode, max, !!dyn); }
function b6GR(fx, tex, blend, x, y, z, birth, life, s0, s1, r, g, b, a, fi, fo) {
  var L = dfxLayer(fx, tex, blend, "ground", 1, false); dfxGroundAdd(L, x, y, z, birth, life, s0, s1, r, g, b, a, fi == null ? 0.12 : fi, fo == null ? 0.5 : fo, 0, 0); return L;
}
function b6C(fx, p, gy, H, R, ttl, r, g, b, a, tex, n) {
  var L = dfxLayer(fx, tex || "magic5", "add", "bill", n || 20, false), T0 = dfxU.value;
  for (var i = 0; i < (n || 20); i++) {
    var an = i * 2.3999, rr = R * (0.15 + 0.85 * dfxRnd(i * 1.7 + 2)), h = 0.2 + H * ((i * 0.618) % 1);
    dfxCard(L, p.x + Math.cos(an) * rr, gy + h, p.z + Math.sin(an) * rr, Math.cos(an) * 0.06, 0.12 + 0.18 * dfxRnd(i + 3), Math.sin(an) * 0.06, T0 + i * 0.012, ttl * 0.92, R * 0.38, R * 0.72, r, g, b, a, an, 0.4, 0, 0.14, 0.78, 0.2, 1, 1.6);
  }
  return L;
}
function b6Burst(fx, p, gy, R, tex, n, r, g, b, ttl, up) {
  var L = dfxLayer(fx, tex || "magic5", "add", "bill", n || 18, false), T0 = dfxU.value;
  for (var i = 0; i < (n || 18); i++) {
    var an = i * 2.3999, el = 0.15 + 0.8 * dfxRnd(i * 1.3 + 4), sp = R * (0.5 + 0.7 * dfxRnd(i + 7));
    dfxCard(L, p.x + Math.cos(an) * 0.15, gy + 0.2 + 0.45 * dfxRnd(i + 2), p.z + Math.sin(an) * 0.15, Math.cos(an) * sp, (up || 1.2) * (0.4 + 0.9 * dfxRnd(i + 9)), Math.sin(an) * sp, T0 + i * 0.006, ttl * (0.55 + 0.4 * dfxRnd(i + 5)), R * 0.35, R * 0.8, r, g, b, 0.85, an, 1.2, 0, 0.14, 0.62, 0.3, 1, 1);
  }
  return L;
}
function b6RingMesh(parent, R, y, col, op, rx, tube) {
  var g = b6G("torus", function () { return new THREE.TorusGeometry(1, 0.035, 8, 48); });
  return b6M(parent, g, dfxMeshMat(null, "add", col || 0xffffff, op == null ? 0.7 : op, false), R, R, R, 0, y || 0.08, 0, rx == null ? Math.PI / 2 : rx, 0, 0);
}
// ---------- SAGE (shared dfx runtime, real CC0 textures) ----------
// Barrier Orb: 3 joined smooth jade ice slabs, pale top edge, glowing seams and clear outline.
function b6SageBarrier(p, yaw, opts) { try {
  p = dfxPP(p); var Y = yaw || 0, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = 30;
  var G = b6G("slabB8", function () {
    var sh = new THREE.Shape(), w = 2.28, h = 1.92;
    sh.moveTo(-w/2+0.20,0); sh.lineTo(w/2-0.20,0); sh.quadraticCurveTo(w/2,0,w/2,0.22);
    sh.lineTo(w/2,h-0.30); sh.quadraticCurveTo(w/2,h-0.05,w/2-0.24,h);
    sh.lineTo(-w/2+0.24,h); sh.quadraticCurveTo(-w/2+0.05,h-0.05,-w/2,h-0.30);
    sh.lineTo(-w/2,0.22); sh.quadraticCurveTo(-w/2,0,-w/2+0.20,0);
    var g = new THREE.ExtrudeGeometry(sh, { depth: 0.52, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.12, bevelThickness: 0.12, curveSegments: 5 });
    g.translate(0,0,-0.26); return g;
  });
  var EG = b6G("slabEdgeB8", function () { return new THREE.EdgesGeometry(G, 32); });
  var root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = -Y;
  var matIce = dfxMeshMat(null, "norm", 0x6fc0b1, 0.95, false), matTop = dfxMeshMat(null, "norm", 0xd6f4ed, 0.95, false), matCore = dfxMeshMat(null, "norm", 0x3d9587, 0.24, false), matRim = dfxMeshMat(null, "norm", 0x8fd4c6, 0.22, false), matFrost = dfxMeshMat("vapor3", "norm", 0xeafbf7, 0.16, false), matSeam = dfxMeshMat("magic5", "add", 0xc8fff4, 0.70, false);
  var lineMat = dfxMatCache["b8SageLine"]; if (!lineMat) { lineMat = new THREE.LineBasicMaterial({ color: 0xc6f4ea, transparent: true, opacity: 0.50 }); lineMat.userData.dfxShared = 1; dfxMatCache["b8SageLine"] = lineMat; }
  var SW = 2.38, hs = [0.96, 1.0, 0.95], zs = [-0.06, 0.05, -0.04], segs = [];
  for (var i = 0; i < 3; i++) {
    var sg = new THREE.Group(); sg.position.set((i - 1) * SW, 0, zs[i]); sg.rotation.y = (i - 1) * 0.035;
    var body = b6M(sg, G, matIce, 1, 1, 1, 0, 0, 0); body.renderOrder = 5;
    b6M(sg, G, matCore, 0.88, 0.78, 1.015, 0, 0.12, -0.01).renderOrder = 4;
    var cap = b6M(sg, G, matTop, 0.985, 0.10, 1.022, 0, 1.92 * 0.90, 0.005); cap.renderOrder = 6;
    b6M(sg, G, matRim, 0.955, 0.055, 1.026, 0, 0.012, 0).renderOrder = 5;
    // soft frost patches on the smooth face, no rock chips
    b6M(sg, ifxGeos().plane, matFrost, 0.38 + 0.16 * dfxRnd(i + 2), 0.48 + 0.20 * dfxRnd(i + 5), 1, (dfxRnd(i + 1) - 0.5) * 0.9, 0.78 + 0.38 * dfxRnd(i + 4), 0.272, 0, 0, (dfxRnd(i + 7) - 0.5) * 0.35).renderOrder = 6;
    var ol = new THREE.LineSegments(EG, lineMat); ol.renderOrder = 7; ol.raycast = function () {}; ol.scale.set(1.008, 1.006, 1.04); sg.add(ol);
    root.add(sg); segs.push(sg);
  }
  var seams = [];
  for (var s = 0; s < 2; s++) {
    var sx = (s === 0 ? -1 : 1) * (SW * 0.5);
    for (var f = 0; f < 2; f++) {
      var seam = b6M(root, ifxGeos().plane, matSeam, 0.105, 1.68, 1, sx, 0.88, (f ? -1 : 1) * 0.285);
      seam.renderOrder = 8; seams.push(seam);
    }
  }
  scene.add(root);
  var fx = dfxNew(TTL, p.x, gy + 1.0, p.z); fx.objs.push(root); fx.centerObj = root;
  fx.b6segs = segs.slice();
  fx.b6_breakSeg = function (i) { var k = Math.max(0, Math.min(2, i | 0)); if (segs[k]) segs[k].visible = false; };
  var st = dfxLayer(fx, "star3", "add", "bill", 10, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 7, false), fl = dfxLayer(fx, "flare1", "add", "bill", 3, false);
  var cY = Math.cos(-Y), sY = Math.sin(-Y);
  function W(lx, lz) { return { x: p.x + lx * cY + lz * sY, z: p.z - lx * sY + lz * cY }; }
  for (var k = 0; k < 9; k++) { var u = (dfxRnd(k * 2.1 + 3) - 0.5) * 6.3, h = 0.5 + dfxRnd(k + 5) * 1.25, q = W(u, 0.32);
    dfxCard(st, q.x, gy + h, q.z, 0, 0.03, 0, T0 + 0.25 + k * 0.04, TTL * 0.85, 0.16, 0.42, 0.86, 0.98, 1.0, 0.55, dfxRnd(k) * 6.3, 0.3, 0, 0.2, 0.75, 0.24, 1, 1); }
  for (var smi = 0; smi < 6; smi++) { var u2 = (dfxRnd(smi * 1.9 + 11) - 0.5) * 6.6, q2 = W(u2, (smi % 2 ? 1 : -1) * 0.42);
    dfxCard(sm, q2.x, gy + 0.20, q2.z, 0, 0.16, 0, T0 + 0.08 + smi * 0.05, TTL * 0.6, 0.55, 1.0, 0.72, 0.92, 0.9, 0.26, dfxRnd(smi) * 6.3, 0.3, 0, 0.2, 0.7, 0.25, 1, 1); }
  for (var f2 = 0; f2 < 3; f2++) { var qf = W((f2 - 1) * SW, 0.3); dfxCard(fl, qf.x, gy + 1.32, qf.z, 0, 0.02, 0, T0 + 0.45 + f2 * 0.1, 2.2, 0.35, 0.85, 0.72, 0.96, 1.0, 0.24, 0, 0.4, 0, 0.2, 0.7, 0.25, 1, 1); }
  for (var g = 0; g < 6; g++) { var qg = W((g / 5 - 0.5) * 6.8, 0); b6GR(fx, "vapor3", "norm", qg.x, gy + 0.045, qg.z, T0, TTL, 0.42, 0.95, 0.52, 0.78, 0.72, 0.26, 0.14, 0.55, 0, 0); }
  fx.tick = function (dt, age) {
    var die = Math.min(1, Math.max(0, (TTL - age) / 0.45));
    for (var i = 0; i < 3; i++) { var g = Math.min(1, Math.max(0, (age - i * 0.10) / 0.48)), up = 1 - Math.pow(1 - g, 3); segs[i].scale.set(1, Math.max(0.02, up * die * hs[i]), 1); }
    for (var j = 0; j < seams.length; j++) { var sg2 = Math.min(1, Math.max(0, (age - 0.18) / 0.48)); seams[j].scale.y = Math.max(0.02, 1.72 * sg2 * die); seams[j].visible = sg2 * die > 0.02; }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }


// Slow Orb in flight: blue-white orb with an icy halo and pooled cold trail.
function b6SageSlowOrb(x, y, z) { try {
  var root = new THREE.Group(); root.position.set(x || 0, y || 0, z || 0), G = b6G("sph", function () { return new THREE.SphereGeometry(1, 18, 12); });
  var core = b6M(root, G, dfxMeshMat("vapor3", "norm", 0x8fd8ff, 0.97, false), 0.38, 0.38, 0.38, 0, 0, 0); core.renderOrder = 4;
  b6M(root, G, dfxMeshMat(null, "add", 0xe8fbff, 0.85, false), 0.2, 0.2, 0.2, 0, 0, 0);
  var halo = dfxSprite("magic5", 0x9fe8ff, 0.55, 1.9); root.add(halo);
  scene.add(root);
  var fx = dfxNew(1e9, root.position.x, root.position.y, root.position.z); fx.objs.push(root); fx.centerObj = root;
  var tr = dfxLayer(fx, "magic5", "add", "bill", 26, true), sp = dfxLayer(fx, "spark1", "add", "bill", 22, true);
  fx.b6_move = function (nx, ny, nz) { if (nx && nx.x !== undefined) root.position.set(nx.x, nx.y, nx.z); else root.position.set(nx || 0, ny || 0, nz || 0); };
  fx._ne = 0; fx.tick = function (dt, age) {
    core.rotation.y += dt * 2.2; halo.material.opacity = 0.62;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035; var s = dfxU.value, p = root.position;
      dfxCardEmit(tr, p.x, p.y, p.z, (dfxRnd(age * 13) - 0.5) * 0.25, 0.1 + dfxRnd(age * 17) * 0.15, (dfxRnd(age * 19) - 0.5) * 0.25, s, 0.42, 0.28, 0.06, 0.55, 0.82, 1.0, 0.5, 0, 1.2, 0, 0.1, 0.55, 0.4, 1, 1);
      dfxCardEmit(sp, p.x, p.y, p.z, (dfxRnd(age * 23) - 0.5) * 0.9, -0.25 + dfxRnd(age * 29) * 0.3, (dfxRnd(age * 31) - 0.5) * 0.9, s, 0.5, 0.12, 0.03, 0.72, 0.92, 1.0, 0.72, 0, 3.0, 4, 0.45, 0.6, 0.4, 1, 1);
    }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Slow Orb field: blue-white frost patch with radianite ice shards and cold mist.
function b6SageSlowField(p, r, seconds) { try {
  p = dfxPP(p); var R = r || 3.5, TTL = Math.max(1, seconds || 7), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 0.35, p.z);
  var coneG = b6G("cone", function () { return new THREE.ConeGeometry(0.5, 1, 5); }), discG = b6G("frostDisc", function () { return new THREE.CylinderGeometry(1, 1, 1, 28); }), grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  var disc = b6M(grp, discG, dfxMeshMat(null, "norm", 0xb4e4ee, 0.36, false), R * 0.97, 0.035, R * 0.97, 0, 0.03, 0); disc.renderOrder = 2;
  var disc2 = b6M(grp, discG, dfxMeshMat("magic5", "add", 0x9fd8c8, 0.3, false), R * 0.86, 0.02, R * 0.86, 0, 0.06, 0); disc2.renderOrder = 2;
  var rim1 = b6RingMesh(grp, R * 0.97, 0.075, 0xcaf4ff, 0.6), rim2 = b6RingMesh(grp, R * 0.55, 0.07, 0x9fe8ff, 0.38);
  var sh = [], mat = dfxMeshMat("vapor2", "norm", 0xb6e2d8, 0.97, false), mat2 = dfxMeshMat(null, "add", 0xd8f6ec, 0.4, false);
  for (var i = 0; i < 12; i++) { var a = i * 2.3999, rr = R * (0.12 + 0.76 * dfxRnd(i * 1.7 + 3)), h = 0.55 + dfxRnd(i + 7) * 0.75, sx = 0.72 + dfxRnd(i + 2) * 0.48, s = b6M(grp, coneG, i % 3 === 0 ? mat2 : mat, sx, h, sx, Math.cos(a) * rr, h * 0.42, Math.sin(a) * rr);
    s.rotation.set(Math.cos(a) * 0.22, a, Math.sin(a) * 0.22); s.userData = { h: h, d: (i % 9) * 0.025, sx: sx }; sh.push(s); }
  scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  var gd = b6L(fx, "vapor3", "norm", "ground", 2, false), gl = b6L(fx, "magic5", "add", "ground", 2, false), gr = b6L(fx, "light1", "add", "ground", 2, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.55, R * 1.04, 0.42, 0.7, 0.86, 0.84, 0.12, 0.6, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.052, p.z, T0, TTL, R * 0.3, R * 0.86, 0.32, 0.62, 0.95, 0.56, 0.1, 0.55, 0, 0);
  dfxGroundAdd(gr, p.x, gy + 0.058, p.z, T0, TTL, R * 0.4, R * 0.78, 0.5, 0.72, 1.0, 0.18, 0.12, 0.55, 0, 0);
  var st = dfxLayer(fx, "star3", "add", "bill", 20, false), sm = dfxLayer(fx, "vapor2", "add", "bill", 18, false), sp = dfxLayer(fx, "spark1", "add", "bill", 22, true);
  for (var k = 0; k < 16; k++) { var a2 = k * 2.4, rr2 = R * (0.2 + 0.72 * dfxRnd(k + 5)), h2 = 0.25 + dfxRnd(k + 8) * 1.1; dfxCard(st, p.x + Math.cos(a2) * rr2, gy + h2, p.z + Math.sin(a2) * rr2, 0, 0.06, 0, T0 + 0.06 + k * 0.025, TTL * 0.9, 0.2, 0.5, 0.72, 0.92, 1.0, 0.7, a2, 0.5, 0, 0.14, 0.8, 0.25, 1, 1); }
  for (var m = 0; m < 14; m++) { var a3 = m * 2.2, rr3 = R * (0.2 + 0.75 * dfxRnd(m + 2)); dfxCard(sm, p.x + Math.cos(a3) * rr3, gy + 0.14, p.z + Math.sin(a3) * rr3, 0, 0.12, 0, T0 + 0.05 + m * 0.04, TTL * 0.86, 0.5, 1.15, 0.52, 0.78, 0.92, 0.34, a3, 0.4, 0, 0.15, 0.78, 0.2, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) {
    var g = Math.min(1, age / 0.4), out = 1 - Math.pow(1 - g, 3), die = Math.min(1, Math.max(0, (TTL - age) / 0.55));
    for (var i = 0; i < sh.length; i++) { var s = sh[i], h = s.userData.h, sx = s.userData.sx, tg = Math.min(1, Math.max(0, (age - s.userData.d) / 0.32)); tg = tg * tg * (3 - 2 * tg); var sc = tg * die; s.scale.set(sx * sc, Math.max(0.02, h * sc), sx * sc); }
    disc.scale.set(R * 0.92, 0.035, R * 0.92); disc2.scale.set(R * 0.62, 0.02, R * 0.62);
    grp.rotation.y += dt * 0.15;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.09; var sT = dfxU.value, a4 = dfxRnd(age * 11) * 6.3, r4 = R * (0.1 + 0.8 * dfxRnd(age * 13));
      dfxCardEmit(sp, p.x + Math.cos(a4) * r4, gy + 0.12, p.z + Math.sin(a4) * r4, 0, 0.45 + dfxRnd(age * 17) * 0.4, 0, sT, 0.7, 0.12, 0.03, 0.72, 0.92, 1.0, 0.6 * die, 0, 2.2, 0, 0.1, 0.55, 0.35, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Healing Orb: green orb and soft green heal glow.
function b6SageHeal(x, y, z) { try {
  var px = x || 0, py = y || 0, pz = z || 0, gy = dfxGY(px, pz, py), TTL = 5, T0 = dfxU.value, G = b6G("sph", function () { return new THREE.SphereGeometry(1, 18, 12); });
  var root = new THREE.Group(); root.position.set(px, Math.min(py, gy + 0.25), pz);
  var orb = b6M(root, G, dfxMeshMat("vapor2", "norm", 0x58e094, 0.98, false), 0.2, 0.2, 0.2, 0, 1.22, 0); orb.renderOrder = 4;
  b6M(root, G, dfxMeshMat(null, "add", 0xd8ffe4, 0.8, false), 0.11, 0.11, 0.11, 0, 1.22, 0);
  var halo = dfxSprite("magic5", 0x7ff0b4, 0.14, 1.2); halo.position.set(0, 1.22, 0); root.add(halo);
  scene.add(root);
  var fx = dfxNew(TTL, px, gy + 1.0, pz); fx.objs.push(root); fx.b6_root = root; fx.centerObj = root;
  var gr = dfxLayer(fx, "magic5", "add", "ground", 2, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 2, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 16, false), st = dfxLayer(fx, "star3", "add", "bill", 20, false), sp = dfxLayer(fx, "spark1", "add", "bill", 24, false), col = dfxLayer(fx, "magic5", "add", "bill", 20, false), grn = dfxLayer(fx, "magic5", "add", "ground", 1, false);
  dfxGroundAdd(gr, px, gy + 0.05, pz, T0, TTL, 0.7, 2.2, 0.5, 0.95, 0.56, 0.62, 0.12, 0.5, 0, 0);
  dfxGroundAdd(gd, px, gy + 0.045, pz, T0, TTL, 0.8, 2.0, 0.34, 0.7, 0.38, 0.52, 0.12, 0.55, 0, 0);
  for (var i = 0; i < 16; i++) { var a = i * 2.4, rr = 0.2 + 0.6 * dfxRnd(i + 3), h = 0.25 + dfxRnd(i + 7) * 1.8; dfxCard(st, px + Math.cos(a) * rr, gy + h, pz + Math.sin(a) * rr, 0, 0.28 + 0.2 * dfxRnd(i), 0, T0 + 0.1 + i * 0.05, 1.4, 0.22, 0.48, 0.62, 0.98, 0.72, 0.75, a, 0.7, 0, 0.16, 0.72, 0.25, 1, 1); }
  for (var j = 0; j < 18; j++) { var a2 = j * 2.3, rr2 = 0.12 + 0.5 * dfxRnd(j + 5), h2 = 0.12 + dfxRnd(j + 9) * 2.0; dfxCard(sp, px + Math.cos(a2) * rr2, gy + h2, pz + Math.sin(a2) * rr2, Math.cos(a2) * 0.06, 0.45 + 0.35 * dfxRnd(j + 2), Math.sin(a2) * 0.06, T0 + 0.08 + j * 0.06, 1.25, 0.16, 0.03, 0.62, 0.98, 0.72, 0.8, 0, 2.0, 0, 0.12, 0.66, 0.3, 1, 1); }
  for (var k = 0; k < 12; k++) { var a3 = k * 2.2, rr3 = 0.15 + 0.55 * dfxRnd(k + 4); dfxCard(sm, px + Math.cos(a3) * rr3, gy + 0.15, pz + Math.sin(a3) * rr3, 0, 0.3, 0, T0 + 0.06 + k * 0.05, TTL * 0.8, 0.45, 1.05, 0.36, 0.82, 0.52, 0.34, a3, 0.4, 0, 0.16, 0.8, 0.2, 1, 1); }
  for (var c = 0; c < 14; c++) { var a4 = c * 2.5, rr4 = 0.1 + 0.45 * dfxRnd(c + 6), h4 = 0.3 + dfxRnd(c + 3) * 1.7; dfxCard(col, px + Math.cos(a4) * rr4, gy + h4, pz + Math.sin(a4) * rr4, 0, 0.35, 0, T0 + 0.05 + c * 0.04, TTL * 0.86, 0.55, 1.15, 0.38, 0.86, 0.52, 0.26, a4, 0.4, 0, 0.14, 0.82, 0.22, 1, 1.7); }
  fx._ne = 0; fx.tick = function (dt, age) {
    var g = Math.min(1, age / 0.35), die = Math.max(0, Math.min(1, (TTL - age) / 0.5)); orb.rotation.y += dt * 1.8; orb.position.y = 1.22 + Math.sin(age * 2.8) * 0.09; halo.position.y = orb.position.y; halo.scale.setScalar(0.7 * (0.8 + 0.15 * Math.sin(age * 4)));
    fx.centerObj = root;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.07; var sT = dfxU.value, a5 = dfxRnd(age * 9) * 6.3, r5 = 0.1 + 0.55 * dfxRnd(age * 7); dfxCardEmit(sp, px + Math.cos(a5) * r5, gy + 0.15, pz + Math.sin(a5) * r5, 0, 0.55, 0, sT, 0.8, 0.16, 0.03, 0.62, 0.98, 0.72, 0.7 * die, 0, 2.0, 0, 0.12, 0.62, 0.3, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Resurrection: green ally glow, rising light column and ground ring.
function b6SageResurrection(p) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), TTL = 3.4, T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 1.4, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var G = b6G("sph", function () { return new THREE.SphereGeometry(1, 18, 12); });
  var spirit = b6M(root, G, dfxMeshMat("magic5", "add", 0x8fffd0, 0.7, false), 0.32, 0.55, 0.32, 0, 1.0, 0); spirit.renderOrder = 5;
  b6M(root, G, dfxMeshMat(null, "add", 0xe8fff0, 0.5, false), 0.16, 0.28, 0.16, 0, 1.25, 0);
  var cylG = b6G("cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); });
  b6M(root, cylG, dfxMeshMat(null, "add", 0x7fffc0, 0.14, false), 0.78, 2.7, 0.78, 0, 1.35, 0).renderOrder = 3;
  var r1 = b6RingMesh(root, 1.05, 0.07, 0x8fffd0, 0.7), r2 = b6RingMesh(root, 0.55, 0.09, 0xe8fff4, 0.65);
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var gr = dfxLayer(fx, "magic5", "add", "ground", 3, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 2, false), col = dfxLayer(fx, "magic5", "add", "bill", 30, false), tr = dfxLayer(fx, "trace1", "add", "bill", 16, false), st = dfxLayer(fx, "star3", "add", "bill", 26, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 18, false), sp = dfxLayer(fx, "spark1", "add", "bill", 28, false);
  dfxGroundAdd(gr, p.x, gy + 0.05, p.z, T0, TTL, 0.65, 1.7, 0.42, 0.95, 0.62, 0.55, 0.1, 0.55, 0, 0);
  dfxGroundAdd(gr, p.x, gy + 0.056, p.z, T0 + 0.2, 1.4, 0.8, 2.9, 0.32, 0.85, 0.55, 0.48, 0.12, 0.55, 0, 0);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, 0.75, 1.65, 0.22, 0.58, 0.38, 0.45, 0.12, 0.6, 0, 0);
  for (var i = 0; i < 22; i++) { var a = i * 2.3999, rr = 0.85 * Math.sqrt(dfxRnd(i + 3)), h = 0.2 + dfxRnd(i + 7) * 3.0; dfxCard(col, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.05, 0.45 + 0.4 * dfxRnd(i + 2), Math.sin(a) * 0.05, T0 + 0.03 + i * 0.02, TTL * 0.95, 0.42, 1.1, 0.42, 0.95, 0.64, 0.42, a, 0.4, 0, 0.14, 0.8, 0.22, 1, 1.9); }
  for (var j = 0; j < 12; j++) { var a2 = j * 2.5, rr2 = 0.15 + 0.55 * dfxRnd(j + 5), h2 = 0.25 + dfxRnd(j + 8) * 2.5; dfxCard(tr, p.x + Math.cos(a2) * rr2, gy + h2, p.z + Math.sin(a2) * rr2, 0, 0.5, 0, T0 + 0.08 + j * 0.03, TTL * 0.85, 0.14, 0.3, 0.68, 1.0, 0.82, 0.72, a2, 0.3, 0, 0.12, 0.74, 0.2, 1, 3.4); }
  for (var k = 0; k < 20; k++) { var a3 = k * 2.4, rr3 = 0.12 + 0.8 * dfxRnd(k + 4), h3 = 0.25 + dfxRnd(k + 6) * 2.6; dfxCard(st, p.x + Math.cos(a3) * rr3, gy + h3, p.z + Math.sin(a3) * rr3, 0, 0.32, 0, T0 + 0.06 + k * 0.035, TTL * 0.82, 0.2, 0.46, 0.64, 1.0, 0.78, 0.78, a3, 0.6, 0, 0.14, 0.75, 0.25, 1, 1); }
  for (var m = 0; m < 16; m++) { var a4 = m * 2.3, rr4 = 0.2 + 0.7 * dfxRnd(m + 2); dfxCard(sm, p.x + Math.cos(a4) * rr4, gy + 0.2, p.z + Math.sin(a4) * rr4, 0, 0.35, 0, T0 + 0.04 + m * 0.05, TTL * 0.86, 0.55, 1.3, 0.36, 0.82, 0.56, 0.42, a4, 0.4, 0, 0.14, 0.8, 0.22, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) {
    var g = Math.min(1, age / 0.6), out = 1 - Math.pow(1 - g, 3), die = Math.max(0, Math.min(1, (TTL - age) / 0.5));
    root.scale.set(0.65 + 0.35 * out, Math.max(0.02, out * die), 0.65 + 0.35 * out); spirit.position.y = 0.45 + 1.25 * Math.min(1, age / 2.2); r1.rotation.z += dt * 0.8; r2.rotation.z -= dt * 1.2;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.07; var sT = dfxU.value, a5 = dfxRnd(age * 11) * 6.3, r5 = 0.1 + 0.7 * dfxRnd(age * 13); dfxCardEmit(sp, p.x + Math.cos(a5) * r5, gy + 0.15, p.z + Math.sin(a5) * r5, 0, 0.85 + dfxRnd(age * 17) * 0.6, 0, sT, 1.0, 0.14, 0.03, 0.62, 1.0, 0.76, 0.8 * die, 0, 1.8, 0, 0.1, 0.6, 0.3, 1, 1); }
  };
  fx.b6_flash = function () { fx.hidden = false; };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

(function () {
  if (typeof sgxBarrierWall === "function") sgxBarrierWall = b6Wrap(sgxBarrierWall, b6SageBarrier);
  if (typeof sgxSlowOrb === "function") sgxSlowOrb = b6Wrap(sgxSlowOrb, b6SageSlowOrb);
  if (typeof sgxSlowField === "function") sgxSlowField = b6Wrap(sgxSlowField, b6SageSlowField);
  if (typeof sgxHeal === "function") sgxHeal = b6Wrap(sgxHeal, b6SageHeal);
  if (typeof sgxResurrection === "function") sgxResurrection = b6Wrap(sgxResurrection, b6SageResurrection);
})();

// ---------- CYPHER (shared dfx runtime, real CC0 textures) ----------
// Trapwire: thin glowing tripwire between two wall pods.
function b6CypherTrapwire(a, b) { try {
  var A = dfxPP(a), B = dfxPP(b); if (!A.y) A.y = dfxGY(A.x, A.z, 2) + 0.35; if (!B.y) B.y = dfxGY(B.x, B.z, 2) + 0.35;
  var mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, mz = (A.z + B.z) / 2, T0 = dfxU.value, fx = dfxNew(1e9, mx, my, mz), armed = true;
  var root = new THREE.Group(), G = b6G("cwSph", function () { return new THREE.SphereGeometry(1, 14, 10); }), cylG = b6G("cwCyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 10); }), grpA = new THREE.Group(), grpB = new THREE.Group();
  var matBody = dfxMeshMat(null, "norm", 0x4b5560, 0.97, false), matDark = dfxMeshMat(null, "norm", 0x1b222a, 0.97, false), matCyan = dfxMeshMat(null, "add", 0x9fe8ff, 0.9, false), matRed = dfxMeshMat(null, "add", 0xff5a42, 0.85, false);
  function pod(g, P) { var d = new THREE.Vector3(B.x - A.x, 0, B.z - A.z).normalize();
    b6M(g, G, matBody, 0.065, 0.075, 0.075, 0, 0, 0);
    b6M(g, cylG, matDark, 0.052, 0.05, 0.052, 0, 0.065, 0);
    b6M(g, G, matCyan, 0.032, 0.032, 0.032, 0, 0, 0.062).renderOrder = 6;
    b6M(g, G, matRed, 0.022, 0.022, 0.022, 0, 0.095, 0).renderOrder = 7;
    b6M(g, cylG, matDark, 0.04, 0.11, 0.04, -d.x * 0.06, -0.085, -d.z * 0.06);
    g.position.set(P.x, P.y, P.z); root.add(g); }
  pod(grpA, A); pod(grpB, B);
  var rodG = b6G("cwRod", function () { var g = new THREE.CylinderGeometry(0.5, 0.5, 1, 6); g.rotateX(Math.PI / 2); return g; });
  var wdx = B.x - A.x, wdy = B.y - A.y, wdz = B.z - A.z, wlen = Math.hypot(wdx, wdy, wdz) || 1;
  var wdir = new THREE.Vector3(wdx / wlen, wdy / wlen, wdz / wlen), wq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), wdir);
  var wire = b6M(root, rodG, dfxMeshMat(null, "add", 0xc8f4ff, 0.95, false), 0.022, 0.022, wlen * 0.985, mx, my, mz); wire.quaternion.copy(wq); wire.renderOrder = 8;
  var wireGlow = b6M(root, rodG, dfxMeshMat(null, "add", 0x4fd8ff, 0.2, false), 0.07, 0.07, wlen * 0.985, mx, my, mz); wireGlow.quaternion.copy(wq); wireGlow.renderOrder = 7;
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var bl = dfxBeamLayer(fx, "trace1", "add", 3, false);
  function armBeam(w) { dfxBeamW(bl, 0, A.x, A.y, A.z, B.x, B.y, B.z, T0, 1e9, w, 0.95, 0.3, 0.72, 1.0, 0.85, 1, 0.025, 2.0, 0.025, 0.985); }
  armBeam(0.035);
  var st = dfxLayer(fx, "star3", "add", "bill", 14, false);
  for (var i = 0; i < 14; i++) { var u = (i + 0.5) / 14, x = A.x + (B.x - A.x) * u, y = A.y + (B.y - A.y) * u, z = A.z + (B.z - A.z) * u; dfxCard(st, x, y, z, 0, 0.015, 0, T0 + i * 0.03, 1e9, 0.1, 0.17, 0.62, 0.9, 1.0, armed ? 0.6 : 0.08, 0, 0.5, 0, 0.05, 0.9, 0.1, 1, 1); }
  fx.b6_setArmed = function (on) { armed = !!on; armBeam(armed ? 0.035 : 0.012); wire.visible = armed; wireGlow.visible = armed; };
  fx.tick = function (dt) { var bl = (dfxU.value % 1.6) < 0.12 ? 1 : 0; grpA.scale.setScalar(1 + 0.05 * Math.sin(dfxU.value * 4)); grpB.scale.setScalar(1 + 0.05 * Math.sin(dfxU.value * 4 + 1)); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Cyber Cage: green wire cage around a dense green smoke body.
function b6CypherCage(p, r, halfH, secs) { try {
  p = dfxPP(p); var R = r || 3.72, H = 2.8, TTL = Math.max(1.5, secs || 7.25), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value;
  var root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var segs = 32, rows = 9, pts = [], diag = [], i, k, a0, a1, y0, y1, x0, z0, x1, z1;
  for (i = 0; i < segs; i++) { a0 = i / segs * Math.PI * 2; x0 = Math.cos(a0) * R; z0 = Math.sin(a0) * R; pts.push(x0, 0.03, z0, x0, H, z0);
    a1 = (i + 1) / segs * Math.PI * 2; x1 = Math.cos(a1) * R; z1 = Math.sin(a1) * R;
    for (k = 0; k < rows; k++) { y0 = H * k / rows; y1 = H * (k + 1) / rows; pts.push(x0, y0, z0, x1, y0, z1); }
    pts.push(x0, H, z0, x1, H, z1); }
  for (i = 0; i < segs; i += 1) { a0 = i / segs * Math.PI * 2; a1 = (i + 0.5) / segs * Math.PI * 2; x0 = Math.cos(a0) * R; z0 = Math.sin(a0) * R; x1 = Math.cos(a1) * R; z1 = Math.sin(a1) * R; for (k = 0; k < rows; k += 2) { y0 = H * k / rows; y1 = H * (k + 1) / rows; diag.push(x0, y0, z0, x1, y1, z1); diag.push(x1, y0, z1, x0, y1, z0); } }
  var gridG = new THREE.BufferGeometry(); gridG.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  var gridM = new THREE.LineBasicMaterial({ color: 0xaad6ee, transparent: true, opacity: 0.58, depthWrite: false, fog: false, toneMapped: false });
  var grid = new THREE.LineSegments(gridG, gridM); grid.renderOrder = 6; root.add(grid);
  var diagG = new THREE.BufferGeometry(); diagG.setAttribute("position", new THREE.Float32BufferAttribute(diag, 3));
  var diagM = new THREE.LineBasicMaterial({ color: 0x7cc6e8, transparent: true, opacity: 0.22, depthWrite: false, fog: false, toneMapped: false });
  var grid2 = new THREE.LineSegments(diagG, diagM); grid2.renderOrder = 5; root.add(grid2);
  var fillG = new THREE.CylinderGeometry(R, R, H, 32, 1, true);
  var fillM = new THREE.MeshBasicMaterial({ color: 0x9fd4ee, transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false });
  var fill = new THREE.Mesh(fillG, fillM); fill.position.y = H * 0.5; fill.renderOrder = 4; root.add(fill);
  var rimM = new THREE.MeshBasicMaterial({ color: 0xc8e8ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  var rimG = b6G("cageRim", function () { return new THREE.TorusGeometry(1, 0.012, 5, 64); });
  var rim1 = new THREE.Mesh(rimG, rimM); rim1.rotation.x = Math.PI / 2; rim1.position.y = H; rim1.scale.setScalar(R); root.add(rim1);
  var rim2 = new THREE.Mesh(rimG, rimM); rim2.rotation.x = Math.PI / 2; rim2.position.y = 0.04; rim2.scale.setScalar(R); root.add(rim2);
  var fx = dfxNew(TTL, p.x, gy + H * 0.5, p.z);
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { gridG.dispose(); gridM.dispose(); diagG.dispose(); diagM.dispose(); fillG.dispose(); fillM.dispose(); rimM.dispose(); } catch (e) {} }];
  var gl = dfxLayer(fx, "magic5", "add", "bill", 18, false), sp = dfxLayer(fx, "spark1", "add", "bill", 18, false);
  for (var j = 0; j < 14; j++) { var a = j * 2.4, rr = R * (0.25 + 0.7 * dfxRnd(j + 3)), h = 0.3 + dfxRnd(j + 6) * (H - 0.5); dfxCard(gl, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, 0, 0.06, 0, T0 + 0.05 + j * 0.02, TTL * 0.9, 0.14, 0.32, 0.55, 0.86, 1.0, 0.3, a, 0.4, 0, 0.14, 0.85, 0.2, 1, 1); }
  for (var s = 0; s < 12; s++) { var an = s * 2.4, rr2 = R * (0.5 + 0.45 * dfxRnd(s + 5)); dfxCard(sp, p.x + Math.cos(an) * rr2, gy + 0.15 + dfxRnd(s + 8) * 1.8, p.z + Math.sin(an) * rr2, 0, 0.14, 0, T0 + 0.06 + s * 0.03, TTL * 0.8, 0.08, 0.02, 0.55, 0.88, 1.0, 0.55, 0, 1.4, 2, 0.1, 0.82, 0.3, 1, 1); }
  fx.tick = function (dt, age) { var g = Math.min(1, age / 0.35), out = 1 - Math.pow(1 - g, 3), die = Math.min(1, Math.max(0, (TTL - age) / 0.45)); root.scale.set(Math.max(0.05, out * die), Math.max(0.05, (0.25 + 0.75 * out) * die), Math.max(0.05, out * die)); var pul = 0.78 + 0.14 * Math.sin(age * 2.8); gridM.opacity = 0.58 * pul * die; diagM.opacity = 0.22 * pul * die; rimM.opacity = 0.45 * pul * die; fillM.opacity = 0.045 * pul * die; };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Spycam: small rounded camera body with a green lens and a soft green scan cone.
function b6CypherCamPlace(p, yaw) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), py = (p.y && p.y > gy + 0.4) ? p.y : gy + 2.05, Y = yaw || 0, fx = dfxNew(1e9, p.x, py, p.z);
  var root = new THREE.Group(); root.position.set(p.x, py, p.z); root.rotation.y = -Y;
  var G = b6G("camSph", function () { return new THREE.SphereGeometry(1, 18, 12); }), cylG = b6G("camCyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 16); }), boxG = b6G("camBox", function () { return new THREE.BoxGeometry(1, 1, 1); });
  var matW = dfxMeshMat(null, "norm", 0xdde6e8, 0.97, false), matB = dfxMeshMat(null, "norm", 0x5d6a78, 0.96, false), matD = dfxMeshMat(null, "norm", 0x182028, 0.97, false), matGlass = dfxMeshMat(null, "add", 0x4fc8ff, 0.92, false), matRed = dfxMeshMat(null, "add", 0xff4a36, 0.95, false);
  // Wall bracket behind the camera body.
  b6M(root, boxG, matD, 0.10, 0.14, 0.045, 0, 0.02, -0.19);
  b6M(root, cylG, matB, 0.022, 0.14, 0.022, 0, 0.01, -0.13, Math.PI / 2, 0, 0);
  // Small white/grey camera body with dark lens housing and visible blue lens.
  b6M(root, G, matW, 0.13, 0.10, 0.17, 0, 0.0, 0.0).renderOrder = 5;
  b6M(root, boxG, matB, 0.20, 0.03, 0.24, 0, 0.085, 0.01);
  var lensHouse = b6M(root, cylG, matD, 0.085, 0.07, 0.085, 0, 0.0, 0.17, Math.PI / 2, 0, 0); lensHouse.renderOrder = 6;
  var lensRim = b6M(root, cylG, matB, 0.10, 0.025, 0.10, 0, 0.0, 0.20, Math.PI / 2, 0, 0); lensRim.renderOrder = 6;
  var lens = b6M(root, G, matGlass, 0.064, 0.064, 0.03, 0, 0.0, 0.235); lens.renderOrder = 7;
  b6M(root, G, dfxMeshMat(null, "add", 0xe6f8ff, 0.95, false), 0.022, 0.022, 0.014, 0.025, 0.022, 0.258).renderOrder = 8;
  var led = b6M(root, G, matRed, 0.022, 0.022, 0.022, -0.11, 0.075, 0.08); led.renderOrder = 7;
  b6M(root, cylG, matB, 0.012, 0.09, 0.012, 0.12, 0.13, -0.04, 0.2, 0, -0.35);
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  fx.b6_setPos = function (q) { try { root.position.set(q.x, q.y, q.z); } catch (e) {} };
  fx.b6_setYaw = function (y) { try { root.rotation.y = -y; } catch (e) {} };
  fx.tick = function (dt) { var on = (dfxU.value % 1.4) < 0.7; led.visible = on; lens.scale.set(0.064 * (1 + 0.04 * Math.sin(dfxU.value * 3.2)), 0.064, 0.03); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Spycam dart: thin green-white dart trail.
function b6CypherCamDart(o, d, len) { try {
  var O = dfxPP(o); var dv = Array.isArray(d) ? { x: d[0], y: d[1] || 0, z: d[2] || 0 } : d || { x: 0, y: 0, z: 1 }; var L = len || 12, ln = Math.hypot(dv.x, dv.y, dv.z) || 1, ux = dv.x / ln, uy = dv.y / ln, uz = dv.z / ln;
  var ex = O.x + ux * L, ey = O.y + uy * L, ez = O.z + uz * L, fx = dfxNew(0.45, (O.x + ex) / 2, (O.y + ey) / 2, (O.z + ez) / 2), T0 = dfxU.value;
  var bm = dfxBeamLayer(fx, "trace1", "add", 2, false); dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.4, 0.065, 0.95, 0.62, 1.0, 0.72, 1, 0.01, 1.0, 0.04, 0.9);
  var fl = dfxLayer(fx, "flare1", "add", "bill", 2, false), sp = dfxLayer(fx, "spark1", "add", "bill", 8, false);
  dfxCard(fl, ex, ey, ez, 0, 0, 0, T0, 0.3, 0.35, 0.8, 0.55, 1.0, 0.72, 0.8, 0, 1.2, 0, 0.08, 0.5, 0.4, 1, 1);
  for (var i = 0; i < 6; i++) { var u = (i + 1) / 7; dfxCard(sp, O.x + ux * L * u, O.y + uy * L * u, O.z + uz * L * u, (dfxRnd(i + 2) - 0.5) * 0.5, 0.2, (dfxRnd(i + 5) - 0.5) * 0.5, T0 + i * 0.006, 0.3, 0.12, 0.03, 0.55, 1.0, 0.72, 0.75, 0, 2.0, 0, 0.1, 0.55, 0.35, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Neural Theft cast: green pulse over a body with floating data glyph cards.
function b6CypherTheftCast(p) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), TTL = 2.5, T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 0.7, p.z);
  var root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var G = b6G("theftSph", function () { return new THREE.SphereGeometry(1, 16, 10); }), ringG = b6G("theftRing", function () { return new THREE.TorusGeometry(1, 0.012, 6, 64); });
  var ringM = new THREE.MeshBasicMaterial({ color: 0x6fe0ff, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  var rings = []; for (var r = 0; r < 3; r++) { var rm = new THREE.Mesh(ringG, ringM.clone()); rm.rotation.x = Math.PI / 2; rm.position.y = 0.05 + r * 0.36; rm.scale.setScalar(0.55 + r * 0.42); rm.renderOrder = 5; root.add(rm); rings.push(rm); }
  b6M(root, G, dfxMeshMat("magic5", "add", 0x4fc8ff, 0.5, false), 0.32, 0.16, 0.72, 0, 0.2, 0.1).renderOrder = 5;
  var scanner = b6M(root, G, dfxMeshMat(null, "add", 0xd8f6ff, 0.75, false), 0.10, 0.16, 0.10, 0, 0.42, 0.62); scanner.renderOrder = 6;
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { rings.forEach(function (m) { m.material.dispose(); }); ringM.dispose(); } catch (e) {} }];
  var bm = dfxBeamLayer(fx, "trace1", "add", 8, false);
  for (var q = 0; q < 8; q++) { var aq = q * Math.PI / 4; dfxBeamAdd(bm, p.x + Math.cos(aq) * 2.1, gy + 0.06, p.z + Math.sin(aq) * 2.1, p.x + Math.cos(aq) * 0.25, gy + 1.15, p.z + Math.sin(aq) * 0.25, T0 + q * 0.03, TTL * 0.55, 0.035, 0.45, 0.32, 0.72, 1.0, 0.6, 1, 0.01, 1.0, 0.05, 0.9); }
  var data = dfxLayer(fx, "star3", "add", "bill", 40, false), gl = dfxLayer(fx, "magic5", "add", "bill", 26, false), sp = dfxLayer(fx, "spark4", "add", "bill", 24, false), pulse = dfxLayer(fx, "flare1", "add", "bill", 3, false);
  dfxCard(pulse, p.x, gy + 0.6, p.z, 0, 0, 0, T0, 0.65, 0.45, 1.7, 0.32, 0.72, 1.0, 0.55, 0, 1.4, 0, 0.1, 0.5, 0.35, 1, 1);
  dfxCard(pulse, p.x, gy + 0.7, p.z, 0, 0, 0, T0 + 0.55, 0.8, 0.5, 2.1, 0.28, 0.62, 1.0, 0.42, 0, 1.4, 0, 0.1, 0.5, 0.35, 1, 1);
  for (var i = 0; i < 26; i++) { var a = i * 2.3999, rr = 0.45 + 0.85 * dfxRnd(i + 3), h = 0.25 + dfxRnd(i + 7) * 1.7;
    if (i % 2 === 0) dfxCard(data, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, 0, 0.16, 0, T0 + 0.08 + i * 0.028, TTL * 0.72, 0.24, 0.62, 0.45, 0.86, 1.0, 0.85, a, 0.6, 0, 0.14, 0.8, 0.2, 1, 2.0);
    else dfxCard(gl, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, 0, 0.12, 0, T0 + 0.06 + i * 0.026, TTL * 0.7, 0.26, 0.52, 0.34, 0.72, 1.0, 0.4, a, 0.4, 0, 0.14, 0.8, 0.2, 1, 1); }
  for (var k = 0; k < 16; k++) { var a2 = k * 2.4, rr2 = 0.15 + 0.7 * dfxRnd(k + 5), h2 = 0.15 + dfxRnd(k + 8) * 1.9; dfxCard(sp, p.x + Math.cos(a2) * rr2, gy + h2, p.z + Math.sin(a2) * rr2, 0, 0.18, 0, T0 + 0.06 + k * 0.03, TTL * 0.66, 0.1, 0.025, 0.48, 0.88, 1.0, 0.72, 0, 2.2, 0, 0.08, 0.6, 0.3, 1, 1); }
  fx.tick = function (dt, age) { var g = Math.min(1, age / 0.45), out = 1 - Math.pow(1 - g, 3), die = Math.min(1, Math.max(0, (TTL - age) / 0.45)); root.scale.setScalar(Math.max(0.05, (0.5 + 0.5 * out) * die)); for (var i = 0; i < rings.length; i++) { rings[i].rotation.z += dt * (i % 2 ? -0.8 : 1.1); rings[i].material.opacity = (0.62 - i * 0.14) * die; rings[i].scale.setScalar((0.5 + i * 0.42 + 0.18 * Math.sin(age * 2.2 + i)) * (0.6 + 0.4 * out)); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

(function () {
  if (typeof cyxTrapwire === "function") cyxTrapwire = b6Wrap(cyxTrapwire, b6CypherTrapwire);
  if (typeof cyxCage === "function") cyxCage = b6Wrap(cyxCage, b6CypherCage);
  if (typeof cyxCamPlace === "function") cyxCamPlace = b6Wrap(cyxCamPlace, b6CypherCamPlace);
  if (typeof cyxCamDart === "function") cyxCamDart = b6Wrap(cyxCamDart, b6CypherCamDart);
  if (typeof cyxTheftCast === "function") cyxTheftCast = b6Wrap(cyxTheftCast, b6CypherTheftCast);
})();
// ---------- KILLJOY (shared dfx runtime, real CC0 textures) ----------
// Nanoswarm grenade: green orb thrown on an arc with a short nanobot trail.
function b6KilljoyNanoToss(o, p, secs) { try {
  var O = dfxPP(o), P = dfxPP(p), T = Math.max(0.25, secs || 0.6);
  var dx = P.x - O.x, dy = P.y - O.y, dz = P.z - O.z, dist = Math.hypot(dx, dz), lift = 0.5 + dist * 0.12, fx = dfxNew(T + 0.05, O.x, O.y, O.z), root = new THREE.Group();
  var G = b6G("ntSph", function () { return new THREE.SphereGeometry(1, 16, 10); }), cylG = b6G("ntCyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 12); });
  var core = b6M(root, G, dfxMeshMat("vapor3", "norm", 0x6f9e1a, 0.96, false), 0.105, 0.12, 0.105, 0, 0, 0); core.renderOrder = 4;
  b6M(root, cylG, dfxMeshMat(null, "norm", 0xecffc0, 0.95, false), 0.115, 0.035, 0.115, 0, 0.02, 0);
  b6M(root, G, dfxMeshMat(null, "add", 0xd8ff3c, 0.88, false), 0.065, 0.065, 0.065, 0, 0, 0);
  b6M(root, G, dfxMeshMat(null, "add", 0x9ee22a, 0.9, false), 0.035, 0.035, 0.035, 0, 0.095, 0);
  root.position.set(O.x, O.y, O.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var tr = dfxLayer(fx, "spark1", "add", "bill", 24, true), gl = dfxLayer(fx, "magic5", "add", "bill", 16, true);
  fx._ne = 0; fx.tick = function (dt, age) {
    var u = Math.min(1, age / T), x = O.x + dx * u, y = O.y + dy * u + Math.sin(u * Math.PI) * lift, z = O.z + dz * u;
    root.position.set(x, y, z); core.rotation.y += dt * 5;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035; var s = dfxU.value;
      dfxCardEmit(tr, x, y, z, (dfxRnd(age * 11) - 0.5) * 0.3, 0.1, (dfxRnd(age * 13) - 0.5) * 0.3, s, 0.35, 0.085, 0.022, 0.34, 0.76, 0.05, 0.8, 0, 2.2, 0, 0.1, 0.6, 0.35, 1, 1);
      dfxCardEmit(gl, x, y, z, 0, 0, 0, s, 0.3, 0.2, 0.045, 0.68, 1.0, 0.05, 0.45, 0, 0.4, 0, 0.1, 0.6, 0.35, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Nanoswarm armed zone: green warning ring.
function b6KilljoyNanoZone(p, r) { try {
  p = dfxPP(p); var R = r || 4.5, gy = dfxGY(p.x, p.z, p.y), TTL = 1.5, fx = dfxNew(TTL, p.x, gy + 0.3, p.z), T0 = dfxU.value;
  var ringG = b6G("nzRing", function () { return new THREE.TorusGeometry(1, 0.018, 6, 64); });
  var ringM = new THREE.MeshBasicMaterial({ color: 0x9ee22a, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  var ring = new THREE.Mesh(ringG, ringM); ring.rotation.x = Math.PI / 2; ring.position.set(p.x, gy + 0.055, p.z); ring.scale.setScalar(R * 0.92); ring.renderOrder = 5; scene.add(ring); fx.objs.push(ring);
  fx.doneFns = [function () { try { ringM.dispose(); } catch (e) {} }];
  var gr = dfxLayer(fx, "magic5", "add", "ground", 1, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), sp = dfxLayer(fx, "spark1", "add", "bill", 16, false);
  dfxGroundAdd(gr, p.x, gy + 0.05, p.z, T0, TTL, R * 0.25, R * 0.8, 0.34, 0.76, 0.05, 0.24, 0.1, 0.65, 0, 0);
  for (var i = 0; i < 10; i++) { var a = i * 2.3999, rr = R * (0.3 + 0.55 * dfxRnd(i + 3)); dfxCard(st, p.x + Math.cos(a) * rr, gy + 0.22 + dfxRnd(i + 5) * 0.45, p.z + Math.sin(a) * rr, 0, 0.24, 0, T0 + i * 0.03, TTL * 0.8, 0.12, 0.26, i % 2 ? 0.34 : 0.68, i % 2 ? 0.76 : 1.0, 0.05, 0.65, a, 0.6, 0, 0.14, 0.76, 0.25, 1, 1); }
  for (var k = 0; k < 14; k++) { var a2 = k * 2.4, rr2 = R * (0.15 + 0.75 * dfxRnd(k + 7)); dfxCard(sp, p.x + Math.cos(a2) * rr2, gy + 0.1, p.z + Math.sin(a2) * rr2, Math.cos(a2) * 0.25, 0.42, Math.sin(a2) * 0.25, T0 + 0.05 + k * 0.04, TTL * 0.7, 0.08, 0.022, 0.34, 0.76, 0.05, 0.8, 0, 2.0, 0, 0.1, 0.6, 0.35, 1, 1); }
  fx.tick = function (dt, age) { var die = Math.min(1, Math.max(0, (TTL - age) / 0.4)); ringM.opacity = (0.4 + 0.24 * Math.sin(age * 8)) * die; ring.scale.setScalar(R * 0.92 * (0.85 + 0.15 * Math.min(1, age / 0.2))); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Nanoswarm active: swarm of tiny green nanobots over the floor, low green mist and ring.
function b6KilljoyNanoActivate(p, r, secs) { try {
  p = dfxPP(p); var R = r || 4.5, ACT = secs || 5, TTL = ACT + 1.1, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 0.35, p.z);
  var G = b6G("nanoSph", function () { return new THREE.SphereGeometry(1, 10, 8); }), coneG = b6G("nanoCone", function () { return new THREE.ConeGeometry(0.5, 1, 5); }), ringG = b6G("nanoRing", function () { return new THREE.TorusGeometry(1, 0.016, 6, 64); });
  var grp = new THREE.Group(); grp.position.set(p.x, gy, p.z);
  var bots = [], matBot = dfxMeshMat(null, "add", 0x9ee22a, 0.9, false), matEye = dfxMeshMat(null, "add", 0xd8ff3c, 0.95, false);
  for (var b = 0; b < 30; b++) { var a = b * 2.3999, rr = R * (0.08 + 0.84 * dfxRnd(b * 1.7 + 3)), m = b6M(grp, G, b % 4 ? matBot : matEye, 0.13, 0.09, 0.18, Math.cos(a) * rr, 0.12, Math.sin(a) * rr); m.userData = { a: a, rr: rr, ph: dfxRnd(b + 5) * 6.3, sp: 0.6 + 0.8 * dfxRnd(b + 9) }; bots.push(m); }
  var shards = [], matShard = dfxMeshMat("magic5", "add", 0x9ee22a, 0.82, false), matShard2 = dfxMeshMat(null, "add", 0xd8ff3c, 0.8, false);
  for (var s = 0; s < 18; s++) { var sa = s * 2.3999 + 0.4, sr = R * (0.28 + 0.55 * dfxRnd(s + 11)), sh = b6M(grp, coneG, s % 2 ? matShard : matShard2, 0.16, 0.55 + 0.45 * dfxRnd(s + 7), 0.16, Math.cos(sa) * sr, 0.24, Math.sin(sa) * sr, 0, sa, (dfxRnd(s + 3) - 0.5) * 0.6); sh.userData = { y: 0.24, ph: dfxRnd(s + 5) * 6.3 }; shards.push(sh); }
  var ringM = new THREE.MeshBasicMaterial({ color: 0x9ee22a, transparent: true, opacity: 0.66, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  var ringM2 = new THREE.MeshBasicMaterial({ color: 0xd8ff3c, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  var ring = new THREE.Mesh(ringG, ringM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.055; ring.scale.setScalar(R * 0.95); ring.renderOrder = 5; grp.add(ring);
  var ring2 = new THREE.Mesh(ringG, ringM2); ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.06; ring2.scale.setScalar(R * 0.68); ring2.renderOrder = 5; grp.add(ring2);
  scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  fx.doneFns = [function () { try { ringM.dispose(); ringM2.dispose(); } catch (e) {} }];
  var gd = dfxLayer(fx, "vapor3", "norm", "ground", 2, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 22, false), sp = dfxLayer(fx, "spark1", "add", "bill", 90, true), gl = dfxLayer(fx, "magic5", "add", "bill", 44, true), st = dfxLayer(fx, "star3", "add", "bill", 16, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, R * 0.35, R * 0.95, 0.26, 0.44, 0.03, 0.34, 0.12, 0.62, 0, 0);
  for (var i = 0; i < 18; i++) { var a2 = i * 2.4, rr2 = R * (0.2 + 0.72 * dfxRnd(i + 3)), h = 0.1 + dfxRnd(i + 6) * 0.3; dfxCard(sm, p.x + Math.cos(a2) * rr2, gy + h, p.z + Math.sin(a2) * rr2, 0, 0.08, 0, T0 + 0.15 + i * 0.04, TTL * 0.86, 0.5, 1.05, 0.20, 0.34, 0.03, 0.3, a2, 0.3, 0, 0.14, 0.82, 0.2, 1, 1); }
  for (var k = 0; k < 14; k++) { var a3 = k * 2.3, rr3 = R * (0.25 + 0.65 * dfxRnd(k + 5)); dfxCard(st, p.x + Math.cos(a3) * rr3, gy + 0.18 + dfxRnd(k + 4) * 0.42, p.z + Math.sin(a3) * rr3, 0, 0.1, 0, T0 + 0.25 + k * 0.04, TTL * 0.78, 0.12, 0.26, k % 2 ? 0.34 : 0.68, k % 2 ? 0.76 : 1.0, 0.05, 0.6, a3, 0.7, 0, 0.14, 0.78, 0.25, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) {
    var s = dfxU.value, act = Math.min(1, Math.max(0, (age - 0.35) / 0.35)), die = Math.min(1, Math.max(0, (TTL - age) / 0.55)), sw = act * die;
    for (var i = 0; i < bots.length; i++) { var m = bots[i], u = m.userData, an = u.a + age * u.sp * 0.9, rr = u.rr + Math.sin(age * 1.7 + u.ph) * 0.25; m.position.set(Math.cos(an) * rr, 0.12 + 0.06 * Math.sin(age * 3.1 + u.ph), Math.sin(an) * rr); m.rotation.y = -an; var mb = Math.max(0.02, sw); m.scale.set(0.13 * mb, 0.09 * mb, 0.18 * mb); }
    for (var h = 0; h < shards.length; h++) { var sh = shards[h], yp = 0.75 + 0.25 * Math.sin(age * 4.4 + sh.userData.ph); sh.scale.y = (0.55 + 0.45 * (h % 3) / 2) * yp * Math.max(0.05, act) * die; sh.position.y = 0.24 * Math.max(0.05, act); }
    ring.scale.setScalar(R * 0.95 * Math.max(0.05, (0.5 + 0.5 * act) * die)); ring2.scale.setScalar(R * 0.68 * Math.max(0.05, (0.5 + 0.5 * act) * die));
    ringM.opacity = (0.45 + 0.24 * Math.sin(age * 3.4)) * die; ringM2.opacity = (0.25 + 0.16 * Math.sin(age * 4.1 + 1)) * die;
    fx._ne -= dt; if (fx._ne <= 0 && act > 0) { fx._ne = 0.04; for (var j = 0; j < 3; j++) { var an2 = dfxRnd(age * 17 + j * 3.7) * 6.3, rr2 = R * Math.sqrt(dfxRnd(age * 19 + j * 5.3)) * 0.96, x = p.x + Math.cos(an2) * rr2, z = p.z + Math.sin(an2) * rr2;
        dfxCardEmit(sp, x, gy + 0.1 + 0.15 * dfxRnd(age * 23 + j), z, -Math.sin(an2) * 0.55, 0.05, Math.cos(an2) * 0.55, s, 0.42, 0.1, 0.025, j % 2 ? 0.34 : 0.68, j % 2 ? 0.76 : 1.0, 0.05, 0.85 * die, 0, 2.8, 0, 0.08, 0.75, 0.3, 1, 1);
        dfxCardEmit(gl, x, gy + 0.1, z, -Math.sin(an2) * 0.3, 0.04, Math.cos(an2) * 0.3, s, 0.32, 0.18, 0.055, 0.68, 1.0, 0.05, 0.32 * die, 0, 0.6, 0, 0.1, 0.7, 0.3, 1, 1); } }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Alarmbot persistent body: small two-legged bot with a red eye.
function b6KilljoyAlarmbotBody(p, yaw) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), Y = yaw || 0, fx = dfxNew(1e9, p.x, gy + 0.22, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = -Y;
  var G = b6G("sph", function () { return new THREE.SphereGeometry(1, 18, 12); }), cylG = b6G("cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 14); }), coneG = b6G("cone", function () { return new THREE.ConeGeometry(0.5, 1, 10); });
  var matW = dfxMeshMat(null, "norm", 0xeef0ea, 0.97, false), matY = dfxMeshMat(null, "norm", 0xf6c62e, 0.96, false), matD = dfxMeshMat(null, "norm", 0x1b2126, 0.96, false), matEye = dfxMeshMat(null, "add", 0xff5538, 0.95, false);
  // Low rounded white shell with yellow belt and side pods, two tiny feet.
  for (var i = -1; i <= 1; i += 2) { b6M(root, G, matD, 0.075, 0.045, 0.11, i * 0.13, 0.045, 0.02); b6M(root, G, matY, 0.035, 0.025, 0.06, i * 0.13, 0.082, 0.02); b6M(root, cylG, matW, 0.03, 0.12, 0.03, i * 0.17, 0.10, -0.04, 0, 0, i * -0.55); }
  b6M(root, G, matW, 0.22, 0.13, 0.24, 0, 0.18, 0).renderOrder = 4;
  b6M(root, cylG, matY, 0.215, 0.035, 0.235, 0, 0.155, 0).renderOrder = 5;
  b6M(root, G, matW, 0.13, 0.055, 0.15, 0, 0.285, -0.02);
  b6M(root, G, matD, 0.115, 0.06, 0.055, 0, 0.20, 0.215).renderOrder = 6;
  var eye = b6M(root, G, matEye, 0.05, 0.042, 0.035, 0, 0.205, 0.258); eye.renderOrder = 7;
  b6M(root, cylG, matY, 0.018, 0.11, 0.018, 0.10, 0.34, -0.04, 0, 0, -0.3);
  b6M(root, coneG, matY, 0.07, 0.12, 0.07, -0.12, 0.29, -0.04, 0.1, 0, 0.55);
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var st = dfxLayer(fx, "star3", "add", "bill", 3, false);
  fx.b6_setPos = function (q) { try { root.position.set(q.x, q.y, q.z); fx.cx = q.x; fx.cz = q.z; } catch (e) {} };
  fx.b6_setYaw = function (y) { try { root.rotation.y = -y; } catch (e) {} };
  fx.tick = function (dt, age) { var s = (dfxU.value % 1.1) < 0.14 ? 1.35 : 0.95; eye.scale.set(0.05 * s, 0.042 * s, 0.035 * s); root.position.y = root.position.y; };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Alarmbot deploy flash: teal ring and dust.
function b6KilljoyAlarmbotPlace(p, yaw) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.4, fx = dfxNew(TTL, p.x, gy + 0.4, p.z);
  var gd = dfxLayer(fx, "vapor3", "norm", "ground", 1, false), st = dfxLayer(fx, "star3", "add", "bill", 16, false), sp = dfxLayer(fx, "spark1", "add", "bill", 18, false), vp = dfxLayer(fx, "vapor2", "norm", "bill", 14, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, 0.35, 1.5, 0.3, 0.36, 0.34, 0.12, 0.55, 0, 0);
  for (var i = 0; i < 12; i++) { var a = i * 2.4, rr = 1.1 * dfxRnd(i + 3); dfxCard(st, p.x + Math.cos(a) * rr, gy + 0.15 + dfxRnd(i + 5) * 0.5, p.z + Math.sin(a) * rr, 0, 0.25, 0, T0 + 0.05 + i * 0.025, TTL * 0.72, 0.13, 0.3, 1.0, 0.82, 0.34, 0.65, a, 0.6, 0, 0.14, 0.72, 0.25, 1, 1); }
  for (var k = 0; k < 12; k++) { var a2 = k * 2.3, rr2 = 1.3 * dfxRnd(k + 7); dfxCard(sp, p.x + Math.cos(a2) * rr2, gy + 0.15, p.z + Math.sin(a2) * rr2, 0, 0.65 + dfxRnd(k) * 0.5, 0, T0 + 0.08 + k * 0.03, TTL * 0.6, 0.09, 0.022, 1.0, 0.8, 0.3, 0.7, 0, 2.2, 0, 0.1, 0.55, 0.35, 1, 1); }
  for (var m = 0; m < 6; m++) { var a3 = m * 2.3; dfxCard(vp, p.x + Math.cos(a3) * 0.15, gy + 0.22, p.z + Math.sin(a3) * 0.15, Math.cos(a3) * 0.8, 0.45, Math.sin(a3) * 0.8, T0 + m * 0.02, 0.55, 0.26, 0.72, 0.55, 0.52, 0.46, 0.35, a3, 0.9, 0, 0.08, 0.55, 0.35, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Alarmbot alert: red scan pulse ring.
function b6KilljoyAlarmbotAlert(p) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.3, fx = dfxNew(TTL, p.x, gy + 0.5, p.z), ar = dfxLayer(fx, "arc2", "add", "bill", 14, false), st = dfxLayer(fx, "star3", "add", "bill", 8, false), col = dfxLayer(fx, "magic5", "add", "bill", 6, false), fl = dfxLayer(fx, "flare1", "add", "bill", 3, false);
  for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; dfxCard(ar, p.x + Math.cos(a) * 0.22, gy + 0.25, p.z + Math.sin(a) * 0.22, Math.cos(a) * 1.5, 0.25, Math.sin(a) * 1.5, T0 + i * 0.02, 0.45, 0.18, 0.5, 1.0, 0.28, 0.2, 0.85, a, 2.2, 0, 0.05, 0.4, 0.4, 1, 1.4); }
  for (var j = 0; j < 8; j++) { var a2 = j * 2.4, rr = 0.3 + 0.8 * dfxRnd(j + 3); dfxCard(st, p.x + Math.cos(a2) * rr, gy + 0.35 + dfxRnd(j + 5) * 0.5, p.z + Math.sin(a2) * rr, 0, 0.1, 0, T0 + j * 0.02, TTL * 0.65, 0.12, 0.26, 1.0, 0.32, 0.22, 0.72, a2, 0.6, 0, 0.14, 0.7, 0.25, 1, 1); }
  dfxCard(col, p.x, gy + 0.5, p.z, 0, 0.25, 0, T0, 0.35, 0.32, 1.05, 1.0, 0.25, 0.18, 0.85, 0, 0.8, 0, 0.08, 0.4, 0.4, 1, 1.5);
  dfxCard(fl, p.x, gy + 0.45, p.z, 0, 0, 0, T0, 0.32, 0.38, 0.95, 1.0, 0.36, 0.22, 0.85, 0, 1.0, 0, 0.06, 0.4, 0.4, 1, 1);
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Alarmbot boom: red-orange burst.
function b6KilljoyAlarmbotBoom(p) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y) + 0.25, T0 = dfxU.value, TTL = 1.25, fx = dfxNew(TTL, p.x, gy, p.z);
  var boom = dfxLayer(fx, "boom", "add", "bill", 1, false), fl = dfxLayer(fx, "flare1", "add", "bill", 2, false), sp = dfxLayer(fx, "spark4", "add", "bill", 20, false), sp1 = dfxLayer(fx, "spark1", "add", "bill", 20, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 14, false), st = dfxLayer(fx, "star3", "add", "bill", 8, false);
  dfxCard(boom, p.x, gy + 0.35, p.z, 0, 0.1, 0, T0, 0.55, 1.0, 3.2, 1.0, 0.55, 0.25, 0.9, 0, 1.4, 0, 0.06, 0.35, 0.3, 1, 1);
  dfxCard(fl, p.x, gy + 0.4, p.z, 0, 0, 0, T0, 0.4, 0.65, 2.5, 1.0, 0.72, 0.3, 0.9, 0, 1.8, 0, 0.05, 0.35, 0.35, 1, 1);
  dfxCard(fl, p.x, gy + 0.3, p.z, 0, 0, 0, T0 + 0.02, 0.35, 0.42, 1.8, 1.0, 0.92, 0.62, 0.8, 0, 1.1, 0, 0.05, 0.35, 0.35, 1, 1);
  dfxCard(st, p.x, gy + 0.35, p.z, 0, 0, 0, T0, 0.32, 0.55, 1.7, 1.0, 0.88, 0.5, 0.85, 0, 2.0, 0, 0.05, 0.35, 0.4, 1, 1);
  for (var i = 0; i < 18; i++) { var a = i * 2.3999, el = 0.1 + 0.85 * dfxRnd(i + 3), spd = 2.2 + 2.6 * dfxRnd(i + 5); dfxCard(sp, p.x, gy + 0.35, p.z, Math.cos(a) * spd * Math.cos(el), Math.sin(el) * spd, Math.sin(a) * spd * Math.cos(el), T0 + i * 0.004, 0.45 + 0.2 * dfxRnd(i + 7), 0.22, 0.045, 1.0, 0.56 + 0.2 * dfxRnd(i), 0.22, 0.85, 0, 3.0, 0, 0.6, 0.5, 0.4, 1, 1); }
  for (var k = 0; k < 16; k++) { var a2 = k * 2.4, rr = 0.1 + 0.35 * dfxRnd(k + 2); dfxCard(sp1, p.x + Math.cos(a2) * rr, gy + 0.25 + dfxRnd(k + 4) * 0.3, p.z + Math.sin(a2) * rr, Math.cos(a2) * 1.5, 0.8, Math.sin(a2) * 1.5, T0 + k * 0.006, 0.55, 0.12, 0.028, 1.0, 0.65, 0.3, 0.8, 0, 2.5, 0, 0.08, 0.55, 0.35, 1, 1); }
  for (var m = 0; m < 10; m++) { var a3 = m * 2.3, rr3 = 0.2 + 0.7 * dfxRnd(m + 6); dfxCard(sm, p.x + Math.cos(a3) * rr3, gy + 0.45, p.z + Math.sin(a3) * rr3, 0, 0.3, 0, T0 + 0.06 + m * 0.02, 0.8, 0.45, 1.35, 0.22, 0.22, 0.24, 0.55, a3, 0.4, 0, 0.12, 0.7, 0.25, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Turret persistent body: tripod turret with a scanning head and barrel.
function b6KilljoyTurretBody(p, yaw) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), Y = yaw || 0, fx = dfxNew(1e9, p.x, gy + 0.55, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = -Y;
  var G = b6G("sph", function () { return new THREE.SphereGeometry(1, 18, 12); }), cylG = b6G("cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 16); }), coneG = b6G("cone", function () { return new THREE.ConeGeometry(0.5, 1, 12); });
  var matW = dfxMeshMat(null, "norm", 0xeef0ea, 0.97, false), matY = dfxMeshMat(null, "norm", 0xf6c62e, 0.96, false), matD = dfxMeshMat(null, "norm", 0x1b2126, 0.96, false), matL = dfxMeshMat(null, "add", 0x8fe8ff, 0.95, false);
  // Clean white tripod legs with yellow feet, slim white column, yellow collar.
  for (var i = 0; i < 3; i++) { var a = i * Math.PI * 2 / 3 + 0.52, bx = Math.cos(a) * 0.30, bz = Math.sin(a) * 0.30;
    b6M(root, cylG, matW, 0.032, 0.58, 0.032, bx * 0.55, 0.27, bz * 0.55, Math.sin(a) * -0.5, 0, Math.cos(a) * 0.5);
    b6M(root, G, matY, 0.075, 0.035, 0.075, bx, 0.035, bz);
    b6M(root, G, matD, 0.055, 0.025, 0.055, bx, 0.015, bz); }
  b6M(root, cylG, matW, 0.095, 0.30, 0.095, 0, 0.48, 0);
  b6M(root, cylG, matY, 0.11, 0.055, 0.11, 0, 0.62, 0);
  b6M(root, G, matD, 0.11, 0.05, 0.11, 0, 0.37, 0);
  var head = new THREE.Group(); head.position.set(0, 0.78, 0);
  b6M(head, G, matW, 0.20, 0.14, 0.23, 0, 0, 0).renderOrder = 4;
  b6M(head, cylG, matY, 0.205, 0.04, 0.235, 0, 0.085, 0).renderOrder = 5;
  b6M(head, G, matW, 0.12, 0.05, 0.14, 0, -0.11, 0);
  b6M(head, cylG, matD, 0.034, 0.46, 0.034, 0, 0.0, 0.42, Math.PI / 2, 0, 0);
  b6M(head, cylG, matY, 0.055, 0.07, 0.055, 0, 0, 0.63, Math.PI / 2, 0, 0);
  b6M(head, cylG, matD, 0.05, 0.05, 0.05, 0, 0, 0.68, Math.PI / 2, 0, 0);
  b6M(head, G, matL, 0.045, 0.04, 0.035, 0.12, 0.04, 0.19).renderOrder = 6;
  b6M(head, G, matL, 0.045, 0.04, 0.035, -0.12, 0.04, 0.19).renderOrder = 6;
  root.add(head); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  fx.b6_setPos = function (q) { try { root.position.set(q.x, q.y, q.z); fx.cx = q.x; fx.cz = q.z; } catch (e) {} };
  fx.b6_setYaw = function (y) { try { root.rotation.y = -y; } catch (e) {} };
  fx.b6_setHead = function (y) { try { head.rotation.y = -(y || 0); } catch (e) {} };
  fx.tick = function (dt, age) { head.position.y = 0.78 + Math.sin(age * 1.9) * 0.006; };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Turret deploy: teal holo construct and gold/teal dust.
function b6KilljoyTurretDeploy(p, yaw) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.6, fx = dfxNew(TTL, p.x, gy + 0.6, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var cylG = b6G("ktdCyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); }), coneG = b6G("ktdCone", function () { return new THREE.ConeGeometry(0.5, 1, 10); });
  var holo = b6M(root, cylG, dfxMeshMat("arc2", "add", 0xdff4ff, 0.32, false), 0.42, 1.35, 0.42, 0, 0.68, 0); holo.renderOrder = 4; holo.material.side = THREE.DoubleSide;
  b6M(root, cylG, dfxMeshMat(null, "add", 0xf6c62e, 0.14, false), 0.36, 1.2, 0.36, 0, 0.62, 0).renderOrder = 3;
  for (var i = 0; i < 3; i++) { var a = i * Math.PI * 2 / 3 + 0.52; b6M(root, coneG, dfxMeshMat(null, "add", 0xf6c62e, 0.55, false), 0.16, 0.36, 0.16, Math.cos(a) * 0.26, 0.18, Math.sin(a) * 0.26, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5).renderOrder = 4; }
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var st = dfxLayer(fx, "star3", "add", "bill", 20, false), sp = dfxLayer(fx, "spark1", "add", "bill", 22, false), bm = dfxBeamLayer(fx, "trace1", "add", 6, false);
  for (var q = 0; q < 5; q++) { var aq = q * Math.PI * 2 / 5; dfxBeamAdd(bm, p.x + Math.cos(aq) * 0.35, gy + 0.05, p.z + Math.sin(aq) * 0.35, p.x + Math.cos(aq) * 0.18, gy + 1.35, p.z + Math.sin(aq) * 0.18, T0 + q * 0.03, TTL * 0.7, 0.03, 0.5, 0.95, 0.9, 0.65, 1, 0.01, 1.0, 0.04, 0.9); }
  for (var k = 0; k < 14; k++) { var a2 = k * 2.4, rr = 0.15 + 0.45 * dfxRnd(k + 3), h = 0.12 + dfxRnd(k + 6) * 1.15; dfxCard(st, p.x + Math.cos(a2) * rr, gy + h, p.z + Math.sin(a2) * rr, 0, 0.3, 0, T0 + 0.05 + k * 0.03, TTL * 0.72, 0.13, 0.28, 1.0, 0.88, 0.52, 0.7, a2, 0.6, 0, 0.14, 0.75, 0.25, 1, 1); }
  for (var m = 0; m < 14; m++) { var a3 = m * 2.3, rr3 = 0.15 + 0.6 * dfxRnd(m + 5), h3 = 0.1 + dfxRnd(m + 8) * 1.5; dfxCard(sp, p.x + Math.cos(a3) * rr3, gy + h3, p.z + Math.sin(a3) * rr3, 0, 0.42, 0, T0 + 0.05 + m * 0.04, TTL * 0.62, 0.09, 0.022, 1.0, 0.9, 0.6, 0.72, 0, 2.0, 0, 0.1, 0.55, 0.35, 1, 1); }
  fx.tick = function (dt, age) { var g = Math.min(1, age / 0.4), out = 1 - Math.pow(1 - g, 3), die = Math.min(1, Math.max(0, (TTL - age) / 0.45)); root.scale.set(0.75 + 0.25 * out, Math.max(0.02, out * die), 0.75 + 0.25 * out); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Turret fire: magenta tracer bolt.
function b6KilljoyTurretFire(o, d, len) { try {
  var O = dfxPP(o), dv = Array.isArray(d) ? { x: d[0], y: d[1] || 0, z: d[2] || 0 } : d || { x: 0, y: 0, z: 1 }, L = len || 30, ln = Math.hypot(dv.x, dv.y, dv.z) || 1, ux = dv.x / ln, uy = dv.y / ln, uz = dv.z / ln;
  var ex = O.x + ux * L, ey = O.y + uy * L, ez = O.z + uz * L, T0 = dfxU.value, fx = dfxNew(0.38, (O.x + ex) / 2, (O.y + ey) / 2, (O.z + ez) / 2);
  var bm = dfxBeamLayer(fx, "trace1", "add", 4, false); dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.36, 0.44, 1.0, 1.0, 0.42, 0.92, 1, 0.02, 1.2, 0.02, 0.98);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.36, 1.15, 0.55, 1.0, 0.32, 0.86, 1, 0.02, 0.8, 0.02, 0.98);
  dfxBeamAdd(bm, O.x, O.y, O.z, O.x + ux * Math.min(L, 5), O.y + uy * Math.min(L, 5), O.z + uz * Math.min(L, 5), T0, 0.32, 0.14, 1.0, 1.0, 0.9, 1.0, 1, 0.01, 0.8, 0.02, 0.98);
  var fl = dfxLayer(fx, "flare1", "add", "bill", 1, false), sp = dfxLayer(fx, "spark1", "add", "bill", 10, false);
  dfxCard(fl, O.x, O.y, O.z, 0, 0, 0, T0, 0.28, 0.55, 1.45, 1.0, 0.48, 0.95, 0.95, 0, 1.4, 0, 0.08, 0.4, 0.4, 1, 1);
  for (var i = 0; i < 9; i++) { var u = (i + 0.5) / 9; dfxCard(sp, O.x + ux * L * u, O.y + uy * L * u, O.z + uz * L * u, (dfxRnd(i + 3) - 0.5) * 0.3, 0.12, (dfxRnd(i + 6) - 0.5) * 0.3, T0 + i * 0.004, 0.3, 0.16, 0.03, 1.0, 0.46, 0.92, 0.82, 0, 2.0, 0, 0.1, 0.5, 0.35, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Lockdown: device pulsing expanding yellow rings until detonation.
function b6KilljoyLockdown(p, r, windup) { try {
  p = dfxPP(p); var R = r || 12, WU = windup || 13, TTL = WU + 1.2, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 0.5, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var G = b6G("sph", function () { return new THREE.SphereGeometry(1, 18, 12); }), cylG = b6G("cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 16); }), coneG = b6G("cone", function () { return new THREE.ConeGeometry(0.5, 1, 12); });
  var matW = dfxMeshMat(null, "norm", 0xeef0ea, 0.97, false), matY = dfxMeshMat(null, "norm", 0xf6c62e, 0.96, false), matD = dfxMeshMat(null, "norm", 0x20272c, 0.96, false), matL = dfxMeshMat(null, "add", 0xffd65a, 0.92, false);
  for (var i = 0; i < 3; i++) { var a = i * Math.PI * 2 / 3 + 0.5; b6M(root, cylG, matW, 0.035, 0.30, 0.035, Math.cos(a) * 0.16, 0.16, Math.sin(a) * 0.16, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45); b6M(root, G, matY, 0.065, 0.035, 0.065, Math.cos(a) * 0.26, 0.035, Math.sin(a) * 0.26); }
  b6M(root, cylG, matD, 0.26, 0.07, 0.26, 0, 0.07, 0);
  b6M(root, cylG, matW, 0.20, 0.26, 0.20, 0, 0.26, 0);
  b6M(root, cylG, matY, 0.215, 0.07, 0.215, 0, 0.415, 0);
  b6M(root, cylG, matW, 0.16, 0.16, 0.16, 0, 0.53, 0);
  b6M(root, G, matD, 0.13, 0.06, 0.13, 0, 0.60, 0);
  var lamp = b6M(root, G, matL, 0.085, 0.075, 0.085, 0, 0.665, 0); lamp.renderOrder = 6;
  var glow = dfxSprite("magic5", 0xffd65a, 0.35, 0.65); glow.position.set(0, 0.67, 0); root.add(glow);
  b6M(root, cylG, matD, 0.02, 0.10, 0.02, 0.12, 0.31, 0.13, 0, 0, -0.3);
  var ringG = b6G("ringTorus", function () { return new THREE.TorusGeometry(1, 0.018, 6, 64); });
  var ringM = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  var halo = new THREE.Mesh(ringG, ringM); halo.rotation.x = Math.PI / 2; halo.position.y = 0.045; halo.scale.setScalar(0.7); root.add(halo); halo.renderOrder = 6;
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var gl = dfxLayer(fx, "magic5", "add", "bill", 18, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), sp = dfxLayer(fx, "spark1", "add", "bill", 24, false);
  dfxCard(gl, p.x, gy + 0.55, p.z, 0, 0, 0, T0, 0.5, 0.4, 1.2, 1.0, 0.84, 0.34, 0.7, 0, 0.6, 0, 0.08, 0.5, 0.4, 1, 1);
  for (var k = 0; k < 12; k++) { var a2 = k * 2.4, rr = 0.28 + 1.1 * dfxRnd(k + 3), h = 0.25 + dfxRnd(k + 6) * 1.0; dfxCard(st, p.x + Math.cos(a2) * rr, gy + h, p.z + Math.sin(a2) * rr, 0, 0.18, 0, T0 + 0.08 + k * 0.05, TTL * 0.5, 0.12, 0.26, 1.0, 0.84, 0.32, 0.45, a2, 0.5, 0, 0.14, 0.8, 0.25, 1, 1); }
  for (var m = 0; m < 16; m++) { var a3 = m * 2.4, rr3 = 0.25 + 0.9 * dfxRnd(m + 5); dfxCard(sp, p.x + Math.cos(a3) * rr3, gy + 0.08, p.z + Math.sin(a3) * rr3, 0, 0.45 + dfxRnd(m) * 0.5, 0, T0 + 0.1 + m * 0.05, 0.9, 0.08, 0.02, 1.0, 0.84, 0.32, 0.55, 0, 1.8, 0, 0.1, 0.6, 0.35, 1, 1); }
  fx._b6_det = 0; fx._b6_pu = 0; fx._b6_t = 0; var pulsed = 0, wave = 0;
  fx.b6_detonate = function () { fx._b6_det = 1; };
  fx.tick = function (dt, age) {
    fx._b6_t += dt; var die = Math.min(1, Math.max(0, (TTL - age) / 0.4));
    lamp.scale.setScalar((0.085 + 0.012 * Math.sin(age * 6)) * die); glow.scale.setScalar(0.55 * (0.85 + 0.15 * Math.sin(age * 5)));
    root.scale.setScalar(Math.max(0.02, Math.min(1, age / 0.3) * die));
    if (fx._b6_det) { wave = Math.min(1, wave + dt * 1.4); ringM.opacity = 0.8 * (1 - wave * 0.75) * die; halo.scale.setScalar(0.7 + wave * R * 0.98); }
    else { ringM.opacity = (0.34 + 0.14 * Math.sin(age * 2.6)) * die; halo.scale.setScalar(0.7 + 0.35 * Math.min(1, age / WU)); if (fx._b6_t >= 2.2 && age < WU) { fx._b6_t = 0; var s = dfxU.value; for (var i = 0; i < 5; i++) { var an = i * 1.256 + age, rr = 0.3 + 0.5 * (i % 2); dfxCardEmit(sp, p.x + Math.cos(an) * rr, gy + 0.15, p.z + Math.sin(an) * rr, 0, 0.5, 0, s, 0.7, 0.07, 0.02, 1.0, 0.84, 0.32, 0.55 * die, 0, 1.8, 0, 0.1, 0.6, 0.35, 1, 1); } } }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

(function () {
  if (typeof kjxNanoToss === "function") kjxNanoToss = b6Wrap(kjxNanoToss, b6KilljoyNanoToss);
  if (typeof kjxNanoZone === "function") kjxNanoZone = b6Wrap(kjxNanoZone, b6KilljoyNanoZone);
  if (typeof kjxNanoActivate === "function") kjxNanoActivate = b6Wrap(kjxNanoActivate, b6KilljoyNanoActivate);
  if (typeof kjxAlarmbotBody === "function") kjxAlarmbotBody = b6Wrap(kjxAlarmbotBody, b6KilljoyAlarmbotBody);
  if (typeof kjxAlarmbotPlace === "function") kjxAlarmbotPlace = b6Wrap(kjxAlarmbotPlace, b6KilljoyAlarmbotPlace);
  if (typeof kjxAlarmbotAlert === "function") kjxAlarmbotAlert = b6Wrap(kjxAlarmbotAlert, b6KilljoyAlarmbotAlert);
  if (typeof kjxAlarmbotBoom === "function") kjxAlarmbotBoom = b6Wrap(kjxAlarmbotBoom, b6KilljoyAlarmbotBoom);
  if (typeof kjxTurretBody === "function") kjxTurretBody = b6Wrap(kjxTurretBody, b6KilljoyTurretBody);
  if (typeof kjxTurretDeploy === "function") kjxTurretDeploy = b6Wrap(kjxTurretDeploy, b6KilljoyTurretDeploy);
  if (typeof kjxTurretFire === "function") kjxTurretFire = function (o, d, len) { return b6KilljoyTurretFire(o, d, len); };
  if (typeof kjxLockdown === "function") kjxLockdown = b6Wrap(kjxLockdown, b6KilljoyLockdown);
})();
// ---------- CHAMBER (shared dfx runtime, real CC0 textures) ----------

// ---------- B11: real-look helpers for Chamber / Vyse (ornate ground shaders, Rendezvous veil, pickup puff) ----------
var B11_GS_VS = "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
var B11_TM_FS = "precision highp float;uniform float uT;uniform float uFade;varying vec2 vUv;void main(){vec2 c=vUv*2.0-1.0;float r=length(c);if(r>1.0)discard;float ar=atan(c.y,c.x)+uT*0.09;float fil=0.0;fil+=smoothstep(0.020,0.004,abs(r-0.962));fil+=smoothstep(0.011,0.002,abs(r-0.905))*0.85;fil+=smoothstep(0.008,0.002,abs(r-0.735))*0.7;fil+=smoothstep(0.008,0.002,abs(r-0.43))*0.72;fil+=smoothstep(0.011,0.002,abs(r-0.145))*0.9;float sc=0.845+0.045*cos(ar*16.0)+0.012*cos(ar*32.0+1.0);fil+=smoothstep(0.015,0.003,abs(r-sc))*0.85;fil+=smoothstep(0.013,0.002,abs(r-(0.635+0.115*cos(ar*8.0))))*0.82;fil+=smoothstep(0.010,0.002,abs(r-(0.475+0.065*cos(ar*16.0+1.5))))*0.7;float sw=sin(ar*6.0+r*17.0-uT*0.45);fil+=smoothstep(0.10,0.015,abs(sw))*smoothstep(0.17,0.29,r)*smoothstep(0.90,0.80,r)*0.6;float sp=sin(ar*12.0);fil+=smoothstep(0.07,0.015,abs(sp))*smoothstep(0.17,0.23,r)*smoothstep(0.45,0.38,r)*0.5;fil+=smoothstep(0.010,0.003,abs(r-0.72-0.012*sin(ar*40.0)))*0.4;fil=clamp(fil,0.0,1.3);float rim=smoothstep(1.0,0.972,r)*smoothstep(0.935,0.972,r);float baseA=0.62*smoothstep(1.0,0.90,r);vec3 base=vec3(0.055,0.038,0.125);vec3 gold=mix(vec3(0.92,0.42,0.08),vec3(1.0,0.80,0.34),smoothstep(0.25,0.95,fil));gold=mix(gold,vec3(1.0,0.94,0.72),smoothstep(1.0,1.25,fil));vec3 col=mix(base,gold,clamp(fil,0.0,1.0));col+=vec3(0.20,0.09,0.02)*(0.5+0.5*sin(uT*3.0))*smoothstep(0.9,0.2,r)*0.5;col=mix(col,mix(vec3(1.0,0.24,0.05),vec3(1.0,0.58,0.18),rim),rim*0.95);float a=clamp(baseA+fil*0.95+rim*0.95,0.0,1.0)*uFade*smoothstep(1.0,0.958,r);if(a<0.004)discard;gl_FragColor=vec4(col,a);}";
function b11Ground(fx, fs, x, y, z, R, extra) {
  var u = { uT: dfxU, uFade: { value: 1 } }; if (extra) for (var k in extra) { u[k] = { value: extra[k] }; }
  var mat = b8Shader(B11_GS_VS, fs, u, { side: THREE.DoubleSide });
  var g = b8G("b11disc", function () { return new THREE.PlaneGeometry(2, 2); });
  var m = new THREE.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(R, R, 1); m.renderOrder = 2; m.frustumCulled = false;
  scene.add(m); fx.objs.push(m); fx._b11d = fx._b11d || []; fx._b11d.push(mat); return mat;
}
function b11Dispose(fx, list) { if (!fx.doneFns) fx.doneFns = []; fx.doneFns.push(function () { for (var i = 0; i < list.length; i++) { try { list[i].dispose(); } catch (e) {} } }); }
function b11GroundDone(fx) { if (fx._b11d) b11Dispose(fx, fx._b11d); }
function b11PickupPuff(p, gy) { try {
  var T0 = dfxU.value, fx = dfxNew(0.85, p.x, gy + 0.35, p.z);
  var gr = dfxLayer(fx, "magic5", "add", "ground", 2, false), fl = dfxLayer(fx, "flare1", "add", "bill", 2, false), sp = dfxLayer(fx, "spark1", "add", "bill", 14, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false);
  var sw = dfxLayer(fx, "magic5", "add", "bill", 10, false), bm = dfxBeamLayer(fx, "trace1", "add", 2, false);
  dfxGroundAdd(gr, p.x, gy + 0.06, p.z, T0, 0.7, 0.6, 2.8, 1.0, 0.72, 0.32, 0.9, 0.05, 0.6, 0, 0);
  dfxBeamAdd(bm, p.x, gy + 0.1, p.z, p.x, gy + 2.0, p.z, T0, 0.36, 0.34, 0.85, 1.0, 0.82, 0.42, 1, 0.01, 1.0, 0.03, 0.7);
  dfxBeamAdd(bm, p.x, gy + 0.1, p.z, p.x, gy + 1.3, p.z, T0, 0.32, 0.14, 1.0, 1.0, 0.94, 0.72, 1, 0.01, 0.8, 0.03, 0.7);
  dfxCard(fl, p.x, gy + 0.7, p.z, 0, 0, 0, T0, 0.6, 0.85, 2.4, 1.0, 0.86, 0.5, 0.96, 0, 1.4, 0, 0.04, 0.42, 0.25, 1, 1);
  for (var i = 0; i < 18; i++) { var a = i * 2.3999, spd = 1.2 + 1.0 * dfxRnd(i + 3); dfxCard(sp, p.x + Math.cos(a) * 0.14, gy + 0.3, p.z + Math.sin(a) * 0.14, Math.cos(a) * spd, 1.6 + dfxRnd(i + 2) * 1.3, Math.sin(a) * spd, T0 + i * 0.006, 0.55, 0.16, 0.035, 1.0, 0.84, 0.46, 0.95, 0, 1.8, 0, 0.08, 0.7, 0.3, 1, 1); }
  for (var k = 0; k < 10; k++) { var a2 = k * 0.628 + 0.2, r2 = 0.3 + 0.3 * dfxRnd(k + 2); dfxCard(sw, p.x + Math.cos(a2) * r2, gy + 0.4 + dfxRnd(k + 5) * 0.7, p.z + Math.sin(a2) * r2, Math.cos(a2) * 0.4, 1.0, Math.sin(a2) * 0.4, T0 + 0.02 + k * 0.012, 0.55, 0.2, 0.5, 1.0, 0.82, 0.42, 0.72, a2, 0.8, 0, 0.1, 0.7, 0.2, 1, 1); }
  for (var k2 = 0; k2 < 10; k2++) { var a3 = k2 * 0.628 + 0.2; dfxCard(st, p.x + Math.cos(a3) * 0.4, gy + 0.6 + dfxRnd(k2 + 4) * 0.6, p.z + Math.sin(a3) * 0.4, 0, 0.6, 0, T0 + k2 * 0.008, 0.55, 0.18, 0.46, 1.0, 0.8, 0.4, 0.8, a3, 0.6, 0, 0.1, 0.7, 0.2, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }
// Rendezvous veil: gold chevron bars sweeping horizontally across the caster screen (driven by game time, idle when off).
var b11Rdv = { on: 0, t0: -1, el: null, bars: null, ar: null };
function b11RdvStart() { try {
  if (!b11Rdv.el) {
    var st = document.createElement("style"); st.id = "b11RdvCss"; st.textContent = "#b11Rdv{position:fixed;inset:0;pointer-events:none;z-index:30;display:none;overflow:hidden}" +
      "#b11Rdv .cb{position:absolute;left:50%;width:70vw;height:4.6vh;margin-left:-35vw;background:linear-gradient(90deg,rgba(255,214,90,0) 0%,rgba(255,204,64,.92) 20%,rgba(255,238,164,.98) 50%,rgba(255,188,44,.92) 80%,rgba(255,190,48,0) 100%);clip-path:polygon(0 0,84% 0,100% 50%,84% 100%,0 100%,16% 50%);transform-origin:50% 50%;opacity:0;filter:drop-shadow(0 0 8px rgba(255,150,30,.85))}" +
      "#b11Rdv .ar{position:absolute;left:50%;top:50%;width:62vw;height:62vw;max-height:82vh;border-radius:50%;border:1.1vh solid rgba(255,96,32,.9);box-shadow:0 0 26px rgba(255,80,26,.9),inset 0 0 26px rgba(255,80,26,.8);opacity:0}";
    document.head.appendChild(st);
    var d = document.createElement("div"); d.id = "b11Rdv";
    var bars = []; for (var i = 0; i < 5; i++) { var b = document.createElement("div"); b.className = "cb"; b.style.top = (30 + i * 10) + "%"; d.appendChild(b); bars.push(b); }
    var ar = []; for (var k = 0; k < 2; k++) { var a = document.createElement("div"); a.className = "ar"; d.appendChild(a); ar.push(a); }
    (document.getElementById("game") || document.body).appendChild(d);
    b11Rdv.el = d; b11Rdv.bars = bars; b11Rdv.ar = ar;
    (window.XHK || (window.XHK = [])).push(function () { if (!b11Rdv.on) return; var t = dfxU.value - b11Rdv.t0, D = 0.52;
      if (t < 0 || t >= D) { b11Rdv.on = 0; b11Rdv.el.style.display = "none"; return; }
      b11Rdv.el.style.display = "block";
      for (var i = 0; i < 5; i++) { var s = Math.min(1, Math.max(0, (t - i * 0.03) / (D * 0.66))), b = b11Rdv.bars[i]; if (s <= 0 || s >= 1) { b.style.opacity = "0"; continue; } var e = 1 - Math.pow(1 - s, 2); b.style.opacity = String(Math.sin(Math.PI * s) * 0.95); b.style.transform = "translateX(" + ((1 - e) * 48 - 4).toFixed(2) + "vw) skewX(-8deg) scaleY(" + (1 + 0.4 * (1 - i / 5)).toFixed(2) + ")"; }
      for (var k = 0; k < 2; k++) { var a = b11Rdv.ar[k], e2 = Math.min(1, Math.max(0, (t - k * 0.05) / (D * 0.85))); a.style.opacity = String((1 - e2) * 0.55); a.style.transform = "translate(-50%,-50%) scale(" + (0.4 + e2 * 1.15).toFixed(3) + ")"; }
    });
  }
  b11Rdv.on = 1; b11Rdv.t0 = dfxU.value; b11Rdv.el.style.display = "block";
} catch (e) {} }
// Trademark: ground trap with a red laser line and pulsing core.
function b6ChamberTrademark(p) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(1e9, p.x, gy + 0.5, p.z);
  var root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var boxG = b8G("b11box", function () { return new THREE.BoxGeometry(1, 1, 1); });
  var octG = b6G("oct", function () { return new THREE.CylinderGeometry(0.5, 0.56, 1, 8); });
  var octG2 = b6G("octa", function () { return new THREE.OctahedronGeometry(0.5, 0); });
  var matDark = dfxMeshMat("vapor3", "norm", 0x1c1a26, 0.97, false), matGold = b8Mat(0xd9ab55, false, 1, THREE.DoubleSide), matGold2 = b8Mat(0xffd88a, true, 0.9, THREE.DoubleSide), matGem = dfxMeshMat("magic5", "add", 0xff58c4, 0.96, false), matCore = b8Mat(0xffe2f6, true, 0.95, THREE.DoubleSide);
  b6M(root, octG, matDark, 0.62, 0.09, 0.62, 0, 0.045, 0);
  b6M(root, octG, matDark, 0.52, 0.025, 0.52, 0, 0.1, 0);
  b6RingMesh(root, 0.30, 0.115, 0xd9ab55, 0.95);
  b6RingMesh(root, 0.17, 0.12, 0xffd27a, 0.85);
  for (var i = 0; i < 4; i++) { var a = i * Math.PI * 0.5 + Math.PI * 0.25; b6M(root, boxG, matGold, 0.075, 0.12, 0.075, Math.cos(a) * 0.235, 0.085, Math.sin(a) * 0.235, 0, -a, 0); }
  var card = new THREE.Group(); card.position.set(0, 0.34, 0); card.rotation.x = -0.32; root.add(card);
  b6M(card, boxG, matGold, 0.42, 0.46, 0.035, 0, 0, -0.012);
  b6M(card, boxG, matDark, 0.33, 0.37, 0.022, 0, 0, 0.014);
  b6M(card, boxG, matGold2, 0.34, 0.02, 0.03, 0, 0.185, 0.026);
  b6M(card, boxG, matGold2, 0.34, 0.02, 0.03, 0, -0.185, 0.026);
  b6M(card, boxG, matGold2, 0.022, 0.37, 0.03, -0.165, 0, 0.026);
  b6M(card, boxG, matGold2, 0.022, 0.37, 0.03, 0.165, 0, 0.026);
  var gem = new THREE.Group(); gem.position.set(0, 0.02, 0.06); card.add(gem);
  b6M(gem, octG2, matGem, 0.17, 0.23, 0.11, 0, 0, 0).renderOrder = 6;
  b6M(gem, octG2, matCore, 0.07, 0.1, 0.05, 0, 0, 0.028).renderOrder = 7;
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var gr = dfxLayer(fx, "magic5", "add", "ground", 2, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 1, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), sp = dfxLayer(fx, "spark1", "add", "bill", 14, true);
  dfxGroundAdd(gr, p.x, gy + 0.052, p.z, T0, 1e9, 0.4, 1.15, 1.0, 0.62, 0.26, 0.42, 0.12, 0.85, 0, 0);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, 1e9, 0.3, 0.85, 0.30, 0.18, 0.24, 0.5, 0.12, 0.85, 0, 0);
  for (var k = 0; k < 8; k++) { var a2 = k * 0.785 + 0.2, rr = 0.35 + 0.3 * dfxRnd(k + 3); dfxCard(st, p.x + Math.cos(a2) * rr, gy + 0.25 + 0.3 * dfxRnd(k + 5), p.z + Math.sin(a2) * rr, 0, 0.12, 0, T0 + k * 0.05, 1e9, 0.1, 0.22, 1.0, 0.56, 0.78, 0.45, a2, 0.5, 0, 0.08, 0.9, 0.1, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) { var s = 0.92 + 0.08 * Math.sin(dfxU.value * 3.4); gem.scale.setScalar(0.9 + 0.12 * s); card.rotation.x = -0.32 + 0.025 * Math.sin(dfxU.value * 2.2); card.position.y = 0.34 + 0.012 * Math.sin(dfxU.value * 2.6);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.16; var sT = dfxU.value, a3 = dfxRnd(age * 7) * 6.3, r3 = 0.2 + 0.35 * dfxRnd(age * 9); dfxCardEmit(sp, p.x + Math.cos(a3) * r3, gy + 0.18, p.z + Math.sin(a3) * r3, 0, 0.42, 0, sT, 0.9, 0.07, 0.02, 1.0, 0.55, 0.82, 0.6, 0, 1.8, 0, 0.12, 0.65, 0.35, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Chamber slow zone: red-gold ground field with rising embers.
function b6ChamberSlowField(p, r, secs) { try {
  p = dfxPP(p); var R = (r || 6), TTL = Math.max(1, secs || 4), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 0.3, p.z);
  var mat = b11Ground(fx, B11_TM_FS, p.x, gy + 0.065, p.z, R), u = mat.uniforms;
  var sp = dfxLayer(fx, "spark1", "add", "bill", 30, false), st = dfxLayer(fx, "star3", "add", "bill", 16, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 12, false);
  for (var i = 0; i < 26; i++) { var a = i * 2.3999, rr = R * (0.15 + 0.8 * dfxRnd(i + 3)), h = 0.08 + dfxRnd(i + 6) * 1.3; dfxCard(sp, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 0.5 + 0.6 * dfxRnd(i + 2), Math.sin(a) * 0.25, T0 + 0.04 + i * 0.045, TTL * 0.85, 0.12, 0.03, 1.0, 0.62, 0.24, 0.8, 0, 2.2, 0, 0.1, 0.62, 0.32, 1, 1); }
  for (var k = 0; k < 14; k++) { var a2 = k * 2.4, rr2 = R * (0.2 + 0.7 * dfxRnd(k + 5)), h2 = 0.12 + dfxRnd(k + 8) * 0.9; dfxCard(st, p.x + Math.cos(a2) * rr2, gy + h2, p.z + Math.sin(a2) * rr2, 0, 0.18, 0, T0 + 0.05 + k * 0.04, TTL * 0.8, 0.13, 0.28, 1.0, 0.72, 0.3, 0.6, a2, 0.5, 0, 0.14, 0.76, 0.25, 1, 1); }
  for (var m = 0; m < 10; m++) { var a3 = m * 2.3, rr3 = R * (0.2 + 0.68 * dfxRnd(m + 2)); dfxCard(sm, p.x + Math.cos(a3) * rr3, gy + 0.15, p.z + Math.sin(a3) * rr3, 0, 0.2, 0, T0 + 0.04 + m * 0.05, TTL * 0.82, 0.5, 1.1, 0.38, 0.24, 0.13, 0.3, a3, 0.4, 0, 0.16, 0.78, 0.22, 1, 1); }
  b11GroundDone(fx);
  fx.tick = function (dt, age) { u.uFade.value = Math.min(1, Math.max(0, Math.min(age / 0.3, (TTL - age) / 0.6))); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Headhunter shot: short gold muzzle flash and thin tracer.
function b6ChamberHeadhunterShot(o, d, len) { try {
  var O = dfxPP(o), dv = Array.isArray(d) ? { x: d[0], y: d[1] || 0, z: d[2] || 0 } : d || { x: 0, y: 0, z: 1 }, L = len || 60, ln = Math.hypot(dv.x, dv.y, dv.z) || 1, ux = dv.x / ln, uy = dv.y / ln, uz = dv.z / ln;
  var ex = O.x + ux * L, ey = O.y + uy * L, ez = O.z + uz * L, T0 = dfxU.value, fx = dfxNew(1.1, (O.x + ex) / 2, (O.y + ey) / 2, (O.z + ez) / 2);
  var bm = dfxBeamLayer(fx, "trace1", "add", 5, false);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.95, 2.0, 0.34, 1.0, 0.72, 0.32, 1, 0.01, 1.4, 0.02, 0.92);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.95, 0.62, 1.0, 0.95, 0.72, 0.3, 1, 0.01, 0.9, 0.02, 0.92);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.88, 0.22, 1.0, 1.0, 0.92, 0.68, 1, 0.01, 0.8, 0.02, 0.92);
  dfxBeamAdd(bm, O.x, O.y, O.z, O.x + ux * Math.min(L, 9), O.y + uy * Math.min(L, 9), O.z + uz * Math.min(L, 9), T0, 0.5, 0.26, 1.0, 1.0, 0.9, 0.6, 1, 0.01, 0.7, 0.02, 0.98);
  var fl = dfxLayer(fx, "flare1", "add", "bill", 4, false), st = dfxLayer(fx, "star3", "add", "bill", 10, false), sp = dfxLayer(fx, "spark1", "add", "bill", 26, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 4, false);
  dfxCard(fl, O.x + ux * 0.55, O.y + uy * 0.55, O.z + uz * 0.55, ux * 0.4, uy * 0.4, uz * 0.4, T0, 0.68, 0.85, 3.8, 1.0, 0.76, 0.34, 0.96, 0, 1.2, 0, 0.04, 0.5, 0.3, 1, 1);
  dfxCard(fl, O.x + ux * 0.55, O.y + uy * 0.55, O.z + uz * 0.55, 0, 0, 0, T0, 0.42, 0.42, 2.0, 1.0, 0.95, 0.8, 0.96, 0, 0.8, 0, 0.04, 0.45, 0.35, 1, 1);
  dfxCard(st, O.x + ux * 0.65, O.y + uy * 0.65, O.z + uz * 0.65, 0, 0, 0, T0, 0.32, 0.6, 1.6, 1.0, 0.88, 0.54, 0.94, 0.4, 0.6, 0, 0.02, 0.5, 0.4, 1, 1);
  for (var i = 0; i < 10; i++) { var u = (i + 1) / 11; dfxCard(sp, O.x + ux * L * u, O.y + uy * L * u, O.z + uz * L * u, (dfxRnd(i + 3) - 0.5) * 0.3, 0.12, (dfxRnd(i + 5) - 0.5) * 0.3, T0 + i * 0.004, 0.44, 0.16, 0.035, 1.0, 0.85, 0.52, 0.82, 0, 2.0, 0, 0.1, 0.5, 0.35, 1, 1); }
  for (var m = 0; m < 3; m++) { dfxCard(sm, O.x + ux * 0.4, O.y + uy * 0.4 + 0.05, O.z + uz * 0.4, ux * 0.5 + 0.15 * m, 0.25 + 0.12 * m, uz * 0.5, T0 + 0.03 + m * 0.03, 0.55, 0.18, 0.62, 0.62, 0.55, 0.45, 0.42, 0.3 * m, 0.6, 0, 0.1, 0.5, 0.35, 1, 1); }
  dfxCard(fl, ex, ey, ez, 0, 0, 0, T0 + 0.02, 0.55, 0.4, 2.2, 1.0, 0.82, 0.44, 0.95, 0, 1.4, 0, 0.04, 0.5, 0.3, 1, 1);
  dfxCard(st, ex, ey, ez, 0, 0, 0, T0 + 0.02, 0.5, 0.4, 1.5, 1.0, 0.88, 0.52, 0.94, 0.6, 0.7, 0, 0.04, 0.55, 0.35, 1, 1);
  for (var k = 0; k < 18; k++) { var a2 = k * 2.3999, el = 0.05 + 0.85 * dfxRnd(k + 4), sd = 1.6 + 2.2 * dfxRnd(k + 6); dfxCard(sp, ex, ey, ez, Math.cos(a2) * sd, 0.2 + Math.sin(el) * sd, Math.sin(a2) * sd, T0 + 0.02 + k * 0.003, 0.55, 0.16, 0.035, 1.0, 0.82, 0.48, 0.9, 0, 2.4, 1.6, 0.06, 0.6, 0.3, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Tour de Force shot: thick purple-gold sniper tracer trail.
function b6ChamberTdfShot(o, d, len) { try {
  var O = dfxPP(o), dv = Array.isArray(d) ? { x: d[0], y: d[1] || 0, z: d[2] || 0 } : d || { x: 0, y: 0, z: 1 }, L = len || 100, ln = Math.hypot(dv.x, dv.y, dv.z) || 1, ux = dv.x / ln, uy = dv.y / ln, uz = dv.z / ln;
  var ex = O.x + ux * L, ey = O.y + uy * L, ez = O.z + uz * L, T0 = dfxU.value, fx = dfxNew(1.1, (O.x + ex) / 2, (O.y + ey) / 2, (O.z + ez) / 2);
  var bm = dfxBeamLayer(fx, "trace1", "add", 4, false);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.98, 0.55, 1.0, 0.95, 0.58, 1.0, 1, 0.02, 1.2, 0.02, 0.96);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.92, 0.22, 1.0, 1.0, 0.96, 0.82, 1, 0.01, 0.8, 0.02, 0.96);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.88, 1.25, 0.42, 0.9, 0.45, 1.0, 1, 0.01, 0.8, 0.02, 0.96);
  var fl = dfxLayer(fx, "flare1", "add", "bill", 4, false), sp = dfxLayer(fx, "spark4", "add", "bill", 30, false), sp1 = dfxLayer(fx, "spark1", "add", "bill", 22, false), st = dfxLayer(fx, "star3", "add", "bill", 8, false);
  dfxCard(fl, O.x + ux * 0.8, O.y + uy * 0.8, O.z + uz * 0.8, 0, 0, 0, T0, 0.6, 1.25, 3.6, 0.95, 0.6, 1.0, 0.95, 0, 1.4, 0, 0.05, 0.35, 0.35, 1, 1);
  dfxCard(fl, O.x + ux * 0.8, O.y + uy * 0.8, O.z + uz * 0.8, 0, 0, 0, T0, 0.5, 0.5, 1.5, 1.0, 0.86, 0.5, 0.9, 0, 1.0, 0, 0.05, 0.35, 0.35, 1, 1);
  for (var i = 0; i < 24; i++) { var u = (i + 1) / 25; dfxCard(sp, O.x + ux * L * u, O.y + uy * L * u, O.z + uz * L * u, (dfxRnd(i + 3) - 0.5) * 0.45, 0.12, (dfxRnd(i + 6) - 0.5) * 0.45, T0 + i * 0.003, 0.44 + 0.14 * dfxRnd(i), 0.24, 0.045, 0.9, 0.62, 1.0, 0.85, 0, 2.6, 0, 0.1, 0.5, 0.35, 1, 1); }
  for (var k = 0; k < 18; k++) { var u2 = (k + 1) / 19; dfxCard(sp1, O.x + ux * L * u2, O.y + uy * L * u2, O.z + uz * L * u2, (dfxRnd(k + 5) - 0.5) * 0.7, 0.2, (dfxRnd(k + 8) - 0.5) * 0.7, T0 + k * 0.004, 0.4, 0.16, 0.04, 1.0, 0.86, 0.55, 0.8, 0, 2.2, 0, 0.1, 0.5, 0.35, 1, 1); }
  dfxCard(fl, ex, ey, ez, 0, 0, 0, T0 + 0.02, 0.44, 0.45, 2.3, 0.9, 0.62, 1.0, 0.92, 0, 1.5, 0, 0.04, 0.4, 0.4, 1, 1);
  dfxCard(fl, ex, ey, ez, 0, 0, 0, T0 + 0.02, 0.34, 0.25, 1.3, 1.0, 0.88, 0.55, 0.9, 0, 0.9, 0, 0.04, 0.45, 0.4, 1, 1);
  dfxCard(st, ex, ey, ez, 0, 0, 0, T0 + 0.02, 0.32, 0.4, 1.4, 1.0, 0.66, 1.0, 0.9, 0.7, 0.8, 0, 0.04, 0.5, 0.4, 1, 1);
  for (var m = 0; m < 16; m++) { var a2 = m * 2.3999, el = 0.05 + 0.85 * dfxRnd(m + 4), sd = 1.8 + 2.4 * dfxRnd(m + 6); dfxCard(sp1, ex, ey, ez, Math.cos(a2) * sd, 0.2 + Math.sin(el) * sd, Math.sin(a2) * sd, T0 + 0.02 + m * 0.003, 0.46, 0.16, 0.035, 1.0, 0.72, 1.0, 0.85, 0, 2.4, 1.4, 0.06, 0.55, 0.35, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Rendezvous anchor: red-gold ring anchor with light pillar.
function b6ChamberAnchorPlace(p) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(1e9, p.x, gy + 0.9, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var cylG = b6G("aDisc", function () { return new THREE.CylinderGeometry(1, 1, 1, 24); });
  var boxG = b8G("b11box", function () { return new THREE.BoxGeometry(1, 1, 1); });
  var octG = b6G("octa", function () { return new THREE.OctahedronGeometry(0.5, 0); });
  var matDark = dfxMeshMat("vapor3", "norm", 0x1c1a26, 0.97, false), matGold = b8Mat(0xd9ab55, false, 1, THREE.DoubleSide), matGoldA = b8Mat(0xffd58a, true, 0.9, THREE.DoubleSide), matCore = dfxMeshMat("magic5", "add", 0xffd27a, 0.95, false);
  b6M(root, cylG, matDark, 0.46, 0.05, 0.46, 0, 0.03, 0);
  b6RingMesh(root, 0.47, 0.065, 0xf2c262, 0.95);
  b6RingMesh(root, 0.34, 0.075, 0xffdc96, 0.8);
  // gold compass-rose emblem on the floor
  for (var i = 0; i < 4; i++) { var a = i * Math.PI * 0.25; b6M(root, boxG, matGold, i % 2 ? 0.62 : 0.86, 0.018, 0.07, 0, 0.072, 0, 0, a, 0); }
  var gem = b6M(root, octG, matCore, 0.22, 0.34, 0.22, 0, 1.02, 0); gem.renderOrder = 6;
  var gemCore = b6M(root, octG, matGoldA, 0.09, 0.14, 0.09, 0, 1.02, 0); gemCore.renderOrder = 7;
  // two thin gold light beams, not a wide halo cylinder
  var beamG = b6G("aBeam", function () { return new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); });
  b6M(root, beamG, b8Mat(0xffc65a, true, 0.10, THREE.DoubleSide), 0.045, 2.3, 0.045, 0, 1.2, 0).renderOrder = 3;
  b6M(root, beamG, b8Mat(0xffe6b0, true, 0.16, THREE.DoubleSide), 0.018, 2.3, 0.018, 0, 1.2, 0).renderOrder = 3;
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var gr = dfxLayer(fx, "magic5", "add", "ground", 2, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 1, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), sp = dfxLayer(fx, "spark1", "add", "bill", 16, true);
  dfxGroundAdd(gr, p.x, gy + 0.082, p.z, T0, 1e9, 0.45, 1.35, 1.0, 0.74, 0.32, 0.42, 0.12, 0.85, 0, 0);
  dfxGroundAdd(gd, p.x, gy + 0.086, p.z, T0, 1e9, 0.35, 0.95, 0.34, 0.22, 0.14, 0.5, 0.12, 0.85, 0, 0);
  for (var k = 0; k < 10; k++) { var a2 = k * 2.4, rr = 0.4 + 0.55 * dfxRnd(k + 3), h = 0.25 + dfxRnd(k + 5) * 1.5; dfxCard(st, p.x + Math.cos(a2) * rr, gy + h, p.z + Math.sin(a2) * rr, 0, 0.15, 0, T0 + k * 0.04, 1e9, 0.12, 0.28, 1.0, 0.76, 0.36, 0.55, a2, 0.5, 0, 0.08, 0.9, 0.1, 1, 1); }
  fx._ne = 0; fx._pick = 0;
  fx.tick = function (dt, age) { gem.rotation.y += dt * 1.5; gem.scale.setScalar(0.9 + 0.1 * Math.sin(age * 4)); gemCore.rotation.y = gem.rotation.y;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.13; var s = dfxU.value, a3 = dfxRnd(age * 9) * 6.3, rr2 = 0.15 + 0.55 * dfxRnd(age * 11); dfxCardEmit(sp, p.x + Math.cos(a3) * rr2, gy + 0.15, p.z + Math.sin(a3) * rr2, 0, 0.7, 0, s, 1.0, 0.1, 0.025, 1.0, 0.78, 0.38, 0.7, 0, 2.0, 0, 0.08, 0.6, 0.35, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Rendezvous teleport puff: gold-red smoke burst and flash at destination.
function b6ChamberRendezvous(p, opts) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.25, fx = dfxNew(TTL, p.x, gy + 1.0, p.z);
  if (opts && opts.caster) b11RdvStart();
  var sm = dfxLayer(fx, "smoke", "norm", "bill", 36, false), vp = dfxLayer(fx, "vapor2", "norm", "bill", 30, false), gl = dfxLayer(fx, "magic5", "add", "bill", 34, false), fl = dfxLayer(fx, "flare1", "add", "bill", 3, false), sp = dfxLayer(fx, "spark4", "add", "bill", 32, false), sp1 = dfxLayer(fx, "spark1", "add", "bill", 22, false), col = dfxLayer(fx, "magic5", "add", "bill", 24, false), arc = dfxLayer(fx, "arc1", "add", "bill", 10, false), gr = dfxLayer(fx, "magic5", "add", "ground", 3, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 2, false);
  for (var i = 0; i < 26; i++) { var a = i * 2.3999, el = 0.1 + 0.8 * dfxRnd(i + 3), spd = 1.2 + 1.8 * dfxRnd(i + 5), h = 0.35 + 1.5 * dfxRnd(i + 7); dfxCard(i % 2 ? sm : vp, p.x + Math.cos(a) * 0.2, gy + h, p.z + Math.sin(a) * 0.2, Math.cos(a) * spd, 0.5 + 0.8 * Math.sin(el) * spd, Math.sin(a) * spd, T0 + i * 0.006, 0.8 * (0.6 + 0.3 * dfxRnd(i + 2)), 0.55, 1.5, i % 2 ? 0.40 : 0.30, i % 2 ? 0.32 : 0.24, i % 2 ? 0.22 : 0.14, 0.86, a, 0.7, 0, 0.09, 0.62, 0.28, 1, 1); }
  for (var k = 0; k < 18; k++) { var a2 = k * 2.4, rr = 0.15 + 0.85 * dfxRnd(k + 2), hh = 0.25 + 1.8 * dfxRnd(k + 4); dfxCard(gl, p.x + Math.cos(a2) * rr, gy + hh, p.z + Math.sin(a2) * rr, Math.cos(a2) * 0.6, 0.6, Math.sin(a2) * 0.6, T0 + 0.02 + k * 0.02, TTL * 0.75, 0.42, 1.25, 1.0, 0.74, 0.28, 0.55, a2, 0.7, 0, 0.12, 0.7, 0.25, 1, 1); }
  for (var c = 0; c < 14; c++) { var a3 = c * 2.3, rr3 = 0.1 + 0.5 * dfxRnd(c + 6), h3 = 0.2 + 2.0 * dfxRnd(c + 8); dfxCard(col, p.x + Math.cos(a3) * rr3, gy + h3, p.z + Math.sin(a3) * rr3, 0, 0.45, 0, T0 + 0.03 + c * 0.02, TTL * 0.8, 0.38, 0.85, 0.85, 0.45, 0.98, 0.34, a3, 0.4, 0, 0.12, 0.76, 0.22, 1, 1); }
  for (var q = 0; q < 8; q++) { var aq = q * 0.785 + 0.3, rq = 0.55 + 0.4 * dfxRnd(q + 3); dfxCard(arc, p.x + Math.cos(aq) * rq, gy + 0.8 + 0.6 * Math.sin(q * 1.7), p.z + Math.sin(aq) * rq, Math.cos(aq) * 1.4, 0.2, Math.sin(aq) * 1.4, T0 + q * 0.01, 0.42, 0.7, 1.5, 1.0, 0.46, 0.14, 0.85, aq, 1.4, 0, 0.08, 0.6, 0.3, 1, 1); }
  dfxCard(fl, p.x, gy + 0.95, p.z, 0, 0, 0, T0, 0.55, 0.85, 3.8, 1.0, 0.82, 0.38, 0.9, 0, 1.4, 0, 0.06, 0.35, 0.35, 1, 1);
  dfxCard(fl, p.x, gy + 0.95, p.z, 0, 0, 0, T0 + 0.02, 0.5, 0.5, 2.2, 1.0, 0.96, 0.74, 0.85, 0, 1.0, 0, 0.06, 0.35, 0.35, 1, 1);
  for (var m = 0; m < 22; m++) { var a4 = m * 2.3999, el2 = 0.05 + 0.85 * dfxRnd(m + 9), spd2 = 1.6 + 2.2 * dfxRnd(m + 11); dfxCard(sp, p.x, gy + 1.0, p.z, Math.cos(a4) * spd2, 0.45 + 0.7 * Math.sin(el2) * spd2, Math.sin(a4) * spd2, T0 + m * 0.004, 0.5, 0.18, 0.03, 1.0, 0.72, 0.34, 0.8, 0, 2.8, 0, 0.09, 0.55, 0.35, 1, 1);
    if (m < 14) dfxCard(sp1, p.x, gy + 1.0, p.z, Math.cos(a4) * spd2 * 0.6, 0.4 + 0.4 * Math.sin(el2) * spd2, Math.sin(a4) * spd2 * 0.6, T0 + m * 0.006, 0.6, 0.11, 0.025, 1.0, 0.86, 0.46, 0.75, 0, 2.2, 0, 0.09, 0.55, 0.35, 1, 1); }
  dfxGroundAdd(gr, p.x, gy + 0.052, p.z, T0, TTL, 0.4, 2.4, 1.0, 0.68, 0.26, 0.5, 0.1, 0.55, 0, 0); dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, 0.5, 2.0, 0.36, 0.24, 0.14, 0.55, 0.1, 0.6, 0, 0);
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Tour de Force kill: purple-gold slow field and shard dust.
function b6ChamberTdfKill(p) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.15, fx = dfxNew(TTL, p.x, gy + 1.0, p.z);
  var gd = dfxLayer(fx, "vapor3", "norm", "ground", 2, false), gr = dfxLayer(fx, "magic5", "add", "ground", 2, false), gl = dfxLayer(fx, "light1", "add", "ground", 1, false), fl = dfxLayer(fx, "flare1", "add", "bill", 3, false), sp = dfxLayer(fx, "spark4", "add", "bill", 30, false), sp1 = dfxLayer(fx, "spark1", "add", "bill", 20, false), st = dfxLayer(fx, "star3", "add", "bill", 20, false), col = dfxLayer(fx, "magic5", "add", "bill", 22, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 16, false);
  var dg = b6G("chDisc", function () { return new THREE.CylinderGeometry(1, 1, 1, 28); }), dgrp = new THREE.Group(); dgrp.position.set(p.x, gy, p.z);
  b6M(dgrp, dg, dfxMeshMat("vapor3", "norm", 0x3a2a7a, 0.78, false), 2.2, 0.035, 2.2, 0, 0.035, 0).renderOrder = 2;
  b6M(dgrp, dg, dfxMeshMat("magic5", "add", 0xa070ff, 0.34, false), 1.5, 0.025, 1.5, 0, 0.06, 0).renderOrder = 2;
  b6RingMesh(dgrp, 2.15, 0.07, 0xb58cff, 0.68); b6RingMesh(dgrp, 1.6, 0.09, 0xffd27a, 0.45);
  scene.add(dgrp); fx.objs.push(dgrp);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, 0.7, 2.9, 0.72, 0.3, 0.56, 0.72, 0.12, 0.55, 0, 0);
  dfxGroundAdd(gr, p.x, gy + 0.052, p.z, T0, TTL, 0.5, 2.8, 1.0, 0.58, 1.0, 0.6, 0.1, 0.55, 0, 0);
  dfxGroundAdd(gl, p.x, gy + 0.058, p.z, T0, TTL, 0.4, 2.2, 1.0, 0.58, 0.88, 0.4, 0.1, 0.55, 0, 0);
  dfxCard(fl, p.x, gy + 0.95, p.z, 0, 0, 0, T0, 0.55, 0.9, 3.4, 0.95, 0.52, 1.0, 0.92, 0, 1.4, 0, 0.06, 0.35, 0.35, 1, 1);
  for (var smk = 0; smk < 14; smk++) { var sak = smk * 2.4, srr = 0.2 + 0.75 * dfxRnd(smk + 5), shh = 0.3 + dfxRnd(smk + 8) * 1.9; dfxCard(sm, p.x + Math.cos(sak) * srr, gy + shh, p.z + Math.sin(sak) * srr, 0, 0.18, 0, T0 + 0.03 + smk * 0.02, TTL * 0.85, 0.55, 1.3, 0.36, 0.24, 0.62, 0.55, sak, 0.4, 0, 0.12, 0.8, 0.22, 1, 1); }
  for (var i = 0; i < 18; i++) { var a = i * 2.3999, el = 0.1 + 0.8 * dfxRnd(i + 3), spd = 1.5 + 2.0 * dfxRnd(i + 5); dfxCard(sp, p.x, gy + 0.95, p.z, Math.cos(a) * spd, 0.3 + 0.7 * Math.sin(el) * spd, Math.sin(a) * spd, T0 + i * 0.004, 0.55, 0.18, 0.03, 0.95, 0.58, 1.0, 0.82, 0, 2.6, 0, 0.36, 0.55, 0.35, 1, 1);
    if (i < 12) dfxCard(sp1, p.x, gy + 0.95, p.z, Math.cos(a) * spd * 0.6, 0.25 + 0.5 * Math.sin(el) * spd, Math.sin(a) * spd * 0.6, T0 + i * 0.006, 0.6, 0.1, 0.025, 1.0, 0.8, 0.42, 0.78, 0, 2.1, 0, 0.06, 0.55, 0.35, 1, 1); }
  for (var k = 0; k < 14; k++) { var a2 = k * 2.4, rr = 0.2 + 0.9 * dfxRnd(k + 2), h = 0.25 + dfxRnd(k + 4) * 1.5; dfxCard(st, p.x + Math.cos(a2) * rr, gy + h, p.z + Math.sin(a2) * rr, 0, 0.25, 0, T0 + k * 0.02, TTL * 0.8, 0.16, 0.34, 0.85, 0.56, 1.0, 0.75, a2, 0.6, 0, 0.36, 0.76, 0.25, 1, 1);
    if (k < 10) dfxCard(col, p.x + Math.cos(a2) * rr * 0.5, gy + h, p.z + Math.sin(a2) * rr * 0.5, 0, 0.3, 0, T0 + 0.02 + k * 0.02, TTL * 0.78, 0.34, 0.8, 0.86, 0.48, 1.0, 0.32, a2, 0.4, 0, 0.36, 0.8, 0.22, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

(function () {
  if (typeof chxTrademarkPlace === "function") chxTrademarkPlace = b6Wrap(chxTrademarkPlace, b6ChamberTrademark);
  if (typeof chxSlowField === "function") chxSlowField = b6Wrap(chxSlowField, b6ChamberSlowField);
  if (typeof chxHeadhunterShot === "function") chxHeadhunterShot = function (o, d, len) { return b6ChamberHeadhunterShot(o, d, len); };
  if (typeof chxTdfShot === "function") chxTdfShot = function (o, d, len) { return b6ChamberTdfShot(o, d, len); };
  if (typeof chxAnchorPlace === "function") { var b11AP0 = b6Wrap(chxAnchorPlace, b6ChamberAnchorPlace); chxAnchorPlace = function (p) { var h = b11AP0.apply(this, arguments); try { if (h && h.end && !h.__b11pp) { h.__b11pp = 1; var e0 = h.end; h.end = function () { try { if (!h.__b11p2) { h.__b11p2 = 1; if (typeof running !== "undefined" && running && typeof J !== "undefined" && J.pick === "Chamber" && typeof player !== "undefined" && player && player.hp > 0) { var q = dfxPP(p); b11PickupPuff(q, dfxGY(q.x, q.z, q.y)); } } } catch (e) {} return e0.apply(this, arguments); }; } } catch (e) {} return h; }; }
  if (typeof chxRendezvous === "function") { var b11RD0 = b6Wrap(chxRendezvous, b6ChamberRendezvous); chxRendezvous = function (p, opts) { if (opts && opts.caster) { try { b11RdvStart(); } catch (e) {} return b11RD0.call(this, p, { caster: false }); } return b11RD0.apply(this, arguments); }; }
  if (typeof chxTdfKill === "function") chxTdfKill = b6Wrap(chxTdfKill, b6ChamberTdfKill);
})();
// ---------- DEADLOCK (shared dfx runtime, real CC0 textures) ----------
// GravNet: green mesh net spread flat on the ground with net nodes and low mist.
function b6DeadlockGravNet(p, r, seconds) { try {
  p = dfxPP(p); var R = r || 4.2, TTL = Math.max(1.5, seconds || 8), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 0.25, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var radii = [0.55, 1.15, 1.8, 2.45, Math.max(3.0, R * 0.96)], seg = 12, verts = [], nodes = [], links = [];
  function link(x1, z1, x2, z2, w) { var dx = x2 - x1, dz = z2 - z1, ln = Math.hypot(dx, dz) || 1, nx = -dz / ln * w * 0.5, nz = dx / ln * w * 0.5, y = 0.048; verts.push(x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz, x2 - nx, y, z2 - nz, x1 + nx, y, z1 + nz, x2 - nx, y, z2 - nz, x2 + nx, y, z2 + nz); links.push([x1, z1, x2, z2]); }
  var ri, si, a, r0, r1, x0, z0, x1, z1, x2, z2;
  for (ri = 0; ri < radii.length; ri++) { r0 = radii[ri]; var ring = [];
    for (si = 0; si < seg; si++) { a = si / seg * Math.PI * 2 + ri * 0.16; x0 = Math.cos(a) * r0; z0 = Math.sin(a) * r0; ring.push([x0, z0]); nodes.push([x0, z0, ri === radii.length - 1]); }
    for (si = 0; si < seg; si++) { var p0 = ring[si], p1 = ring[(si + 1) % seg]; link(p0[0], p0[1], p1[0], p1[1], ri === radii.length - 1 ? 0.055 : 0.032); }
    if (ri > 0) { var pr = radii[ri - 1], rp = ri - 1;
      for (si = 0; si < seg; si++) { a = si / seg * Math.PI * 2 + ri * 0.16; x0 = Math.cos(a) * r0; z0 = Math.sin(a) * r0;
        a = si / seg * Math.PI * 2 + rp * 0.16; x1 = Math.cos(a) * pr; z1 = Math.sin(a) * pr; link(x0, z0, x1, z1, 0.032);
        a = (si + 0.5) / seg * Math.PI * 2 + ri * 0.16; x2 = Math.cos(a) * r0; z2 = Math.sin(a) * r0; link(x0, z0, x1, z1, 0); } }
  }
  // centre hub spokes
  for (si = 0; si < seg; si += 2) { a = si / seg * Math.PI * 2; link(0, 0, Math.cos(a) * radii[0], Math.sin(a) * radii[0], 0.035); }
  var netG = new THREE.BufferGeometry(); netG.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  var netM = new THREE.MeshBasicMaterial({ color: 0x98a8ff, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
  var net = new THREE.Mesh(netG, netM); net.renderOrder = 6; root.add(net);
  var G = b6G("gravSph", function () { return new THREE.SphereGeometry(1, 10, 8); }), matN = dfxMeshMat(null, "add", 0xe2e8ff, 0.95, false), matO = dfxMeshMat("magic5", "add", 0x8f9cff, 0.82, false), nodeMeshes = [];
  for (var n = 0; n < nodes.length; n++) { var nd = nodes[n], sz = nd[2] ? 0.095 : 0.05, nm = b6M(root, G, nd[2] ? matN : matO, sz, sz * 0.7, sz, nd[0], 0.075, nd[1]); nm.renderOrder = 7; if (nd[2]) nodeMeshes.push(nm); }
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { netG.dispose(); netM.dispose(); } catch (e) {} }];
  var bm = dfxBeamLayer(fx, "trace1", "add", 16, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 16, false), sp = dfxLayer(fx, "spark4", "add", "bill", 34, true), st = dfxLayer(fx, "star3", "add", "bill", 14, false);
  for (var b = 0; b < 10; b++) { var a2 = b * Math.PI * 2 / 10, rb = radii[radii.length - 1] * 0.92; dfxBeamAdd(bm, p.x + Math.cos(a2) * rb, gy + 0.1, p.z + Math.sin(a2) * rb, p.x + Math.cos(a2) * radii[0], gy + 0.1, p.z + Math.sin(a2) * radii[0], T0 + b * 0.025, TTL * 0.94, 0.045, 0.4, 0.56, 0.48, 1.0, 0.65, 1, 0.01, 1.0, 0.02, 0.94); }
  for (var k = 0; k < 12; k++) { var a3 = k * 2.4, rr3 = radii[radii.length - 1] * (0.2 + 0.74 * dfxRnd(k + 3)); dfxCard(sm, p.x + Math.cos(a3) * rr3, gy + 0.1, p.z + Math.sin(a3) * rr3, 0, 0.06, 0, T0 + 0.08 + k * 0.04, TTL * 0.86, 0.45, 1.0, 0.24, 0.25, 0.58, 0.26, a3, 0.4, 0, 0.14, 0.82, 0.2, 1, 1); }
  for (var s = 0; s < 12; s++) { var a4 = s * 2.3, rr4 = radii[3] * (0.4 + 0.55 * dfxRnd(s + 6)); dfxCard(st, p.x + Math.cos(a4) * rr4, gy + 0.12 + dfxRnd(s + 4) * 0.22, p.z + Math.sin(a4) * rr4, 0, 0.08, 0, T0 + 0.1 + s * 0.04, TTL * 0.8, 0.1, 0.22, 0.42, 0.56, 1.0, 0.5, a4, 0.6, 0, 0.14, 0.78, 0.25, 1, 1); }
  for (var v = 0; v < links.length; v++) { var L = links[v], xL = (L[0] + L[2]) / 2, zL = (L[1] + L[3]) / 2, aL = Math.atan2(L[3] - L[1], L[2] - L[0]); dfxCard(st, p.x + xL, gy + 0.07, p.z + zL, 0, 0.03, 0, T0 + v * 0.002, TTL * 0.92, 0.12, 0.2, 0.55, 0.64, 1.0, 0.34, aL, 0, 0, 0.08, 0.85, 0.15, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) { var g = Math.min(1, age / 0.35), out = 1 - Math.pow(1 - g, 3), die = Math.min(1, Math.max(0, (TTL - age) / 0.5)); root.scale.set(Math.max(0.05, out * die), 1, Math.max(0.05, out * die)); netM.opacity = (0.72 + 0.22 * Math.sin(age * 3.3)) * die;
    for (var i = 0; i < nodeMeshes.length; i++) nodeMeshes[i].scale.setScalar(0.09 * (0.9 + 0.16 * Math.sin(age * 4 + i * 0.7)));
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.09; var sT = dfxU.value, a5 = dfxRnd(age * 13) * 6.3, r5 = radii[3] * Math.sqrt(dfxRnd(age * 17)) * 0.95; dfxCardEmit(sp, p.x + Math.cos(a5) * r5, gy + 0.12, p.z + Math.sin(a5) * r5, 0, 0.3, 0, sT, 0.55, 0.09, 0.025, 0.42, 0.56, 1.0, 0.68 * die, 0, 2.4, 0, 0.08, 0.6, 0.35, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Sonic Sensor: small rounded device with a blue lens and pulsing sound rings.
function b6DeadlockSonicSensor(p, seconds) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), TTL = Math.max(2.5, seconds || 10), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 0.15, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var cylG = b6G("sonicDisc", function () { return new THREE.CylinderGeometry(1, 1, 1, 24); }), G = b6G("sonicSph", function () { return new THREE.SphereGeometry(1, 14, 10); }), coneG = b6G("sonicCone", function () { return new THREE.ConeGeometry(0.5, 1, 8); });
  var matD = dfxMeshMat("vapor3", "norm", 0x46505e, 0.97, false), matW = dfxMeshMat(null, "norm", 0xdce2e8, 0.96, false), matB = dfxMeshMat(null, "norm", 0x222a34, 0.97, false), matL = dfxMeshMat(null, "add", 0xff9a36, 0.95, false);
  // Small flat disc device: thick low body, white bevel, orange lens ring, three low feet.
  b6M(root, cylG, matD, 0.185, 0.045, 0.185, 0, 0.026, 0);
  b6M(root, cylG, matB, 0.195, 0.018, 0.195, 0, 0.008, 0);
  b6M(root, cylG, matW, 0.135, 0.022, 0.135, 0, 0.061, 0);
  b6M(root, cylG, matB, 0.10, 0.012, 0.10, 0, 0.073, 0);
  var lens = b6M(root, G, matL, 0.045, 0.02, 0.045, 0, 0.086, 0); lens.renderOrder = 6;
  var ledRing = new THREE.Mesh(b6G("sonicRing", function () { return new THREE.TorusGeometry(1, 0.045, 6, 32); }), dfxMeshMat(null, "add", 0xff9a36, 0.85, false)); ledRing.rotation.x = Math.PI / 2; ledRing.scale.setScalar(0.108); ledRing.position.y = 0.078; ledRing.renderOrder = 6; root.add(ledRing);
  for (var i = 0; i < 3; i++) { var a = i * Math.PI * 2 / 3 + 0.5; b6M(root, coneG, matB, 0.09, 0.075, 0.09, Math.cos(a) * 0.17, 0.022, Math.sin(a) * 0.17, Math.cos(a) * 0.45, a, Math.sin(a) * 0.45); }
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var sp = dfxLayer(fx, "spark1", "add", "bill", 26, true), gl = dfxLayer(fx, "magic5", "add", "bill", 12, false);
  dfxCard(gl, p.x, gy + 0.16, p.z, 0, 0, 0, T0, 0.45, 0.35, 1.0, 1.0, 0.55, 0.18, 0.5, 0, 0.8, 0, 0.08, 0.5, 0.35, 1, 1);
  fx._ne = 0; fx._np = 0; fx.tick = function (dt, age) {
    var die = Math.min(1, Math.max(0, (TTL - age) / 0.5)), pul = 1 + 0.22 * Math.sin(age * 5.2); lens.scale.set(0.045 * pul, 0.02, 0.045 * pul);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.12; var s = dfxU.value, a3 = dfxRnd(age * 11) * 6.3, r3 = 0.3 + 1.4 * dfxRnd(age * 13); dfxCardEmit(sp, p.x + Math.cos(a3) * r3, gy + 0.14, p.z + Math.sin(a3) * r3, 0, 0.22, 0, s, 0.55, 0.07, 0.02, 0.95, 0.62, 0.28, 0.52 * die, 0, 2.0, 0, 0.08, 0.6, 0.35, 1, 1); }
    fx._np -= dt; if (fx._np <= 0) { fx._np = 1.1; var s2 = dfxU.value; dfxCardEmit(gl, p.x, gy + 0.1, p.z, 0, 0.05, 0, s2, 0.5, 0.25, 0.85, 0.5, 0.7, 1.0, 0.3 * die, 0, 1.2, 0, 0.08, 0.6, 0.3, 1, 1); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Sonic Sensor trigger: white-blue concuss flash and expanding rings.
function b6DeadlockSensorBlast(p) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.25, fx = dfxNew(TTL, p.x, gy + 0.65, p.z);
  var fl = dfxLayer(fx, "flare1", "add", "bill", 3, false), gl = dfxLayer(fx, "magic5", "add", "bill", 22, false), ar = dfxLayer(fx, "arc2", "add", "bill", 24, false), sp = dfxLayer(fx, "spark4", "add", "bill", 28, false), sp1 = dfxLayer(fx, "spark1", "add", "bill", 22, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 12, false);
  dfxCard(fl, p.x, gy + 0.42, p.z, 0, 0, 0, T0, 0.44, 0.65, 2.2, 0.55, 0.85, 1.0, 0.95, 0, 1.5, 0, 0.05, 0.35, 0.35, 1, 1);
  dfxCard(fl, p.x, gy + 0.42, p.z, 0, 0, 0, T0 + 0.02, 0.38, 0.35, 1.45, 0.92, 0.98, 1.0, 0.9, 0, 1.0, 0, 0.05, 0.35, 0.35, 1, 1);
  for (var i = 0; i < 16; i++) { var a = i * 2.3999, el = 0.08 + 0.8 * dfxRnd(i + 3), spd = 2.0 + 2.4 * dfxRnd(i + 5); dfxCard(gl, p.x, gy + 0.42, p.z, Math.cos(a) * spd, 0.25 + Math.sin(el) * spd * 0.8, Math.sin(a) * spd, T0 + i * 0.005, 0.55, 0.38, 1.05, 0.42, 0.74, 1.0, 0.55, a, 0.8, 0, 0.1, 0.6, 0.3, 1, 1); }
  for (var q = 0; q < 12; q++) { var aq = q * Math.PI * 2 / 12 + 0.1; dfxCard(ar, p.x + Math.cos(aq) * 0.38, gy + 0.42 + 0.25 * Math.sin(aq * 2), p.z + Math.sin(aq) * 0.38, Math.cos(aq) * 1.8, 0.5 + 0.35 * Math.sin(aq * 3), Math.sin(aq) * 1.8, T0 + q * 0.008, 0.48, 0.3, 0.72, 0.6, 0.86, 1.0, 0.9, aq, 2.8, 0, 0.05, 0.4, 0.45, 1, 1.5); }
  for (var k = 0; k < 24; k++) { var a2 = k * 2.4, rr = 0.1 + 0.45 * dfxRnd(k + 2); dfxCard(sp, p.x + Math.cos(a2) * rr, gy + 0.42, p.z + Math.sin(a2) * rr, Math.cos(a2) * 2.8, 0.5, Math.sin(a2) * 2.8, T0 + k * 0.004, 0.52, 0.18, 0.035, 0.58, 0.85, 1.0, 0.85, 0, 2.8, 0, 0.08, 0.55, 0.35, 1, 1); }
  for (var m = 0; m < 16; m++) { var a3 = m * 2.3, rr3 = 0.08 + 0.45 * dfxRnd(m + 4); dfxCard(sp1, p.x + Math.cos(a3) * rr3, gy + 0.42, p.z + Math.sin(a3) * rr3, Math.cos(a3) * 2.2, 0.4, Math.sin(a3) * 2.2, T0 + m * 0.005, 0.55, 0.12, 0.03, 0.56, 0.84, 1.0, 0.8, 0, 2.4, 0, 0.08, 0.55, 0.35, 1, 1); }
  for (var s = 0; s < 10; s++) { var a4 = s * 2.4, rr4 = 0.25 + 0.9 * dfxRnd(s + 6); dfxCard(sm, p.x + Math.cos(a4) * rr4, gy + 0.25, p.z + Math.sin(a4) * rr4, 0, 0.32, 0, T0 + 0.06 + s * 0.025, 0.8, 0.5, 1.35, 0.28, 0.38, 0.5, 0.45, a4, 0.4, 0, 0.12, 0.7, 0.25, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Barrier Mesh: curved violet net wall between nodes, growing from the ground.
function b6DeadlockBarrierMesh(p, yaw, len, seconds) { try {
  p = dfxPP(p); var L = len || 8, H = 2.45, Y = yaw || 0, TTL = Math.max(2, seconds || 30), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + H * 0.5, p.z);
  var root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = -Y;
  var baseP = new THREE.CylinderGeometry(0.395, 0.395, 0.06, 6); baseP.rotateX(Math.PI / 2);
  var bp = baseP.attributes.position, idx = baseP.index, pos = [], edges = [], dx = 0.70, dy = 0.63, r, c, x, y, off, i;
  var hexR = 0.405, hv = [[0, -hexR], [0.866 * hexR, -0.5 * hexR], [0.866 * hexR, 0.5 * hexR], [0, hexR], [-0.866 * hexR, 0.5 * hexR], [-0.866 * hexR, -0.5 * hexR]];
  for (r = 0; r < 4; r++) { y = 0.36 + r * dy; off = (r % 2) ? dx * 0.5 : 0; for (c = -8; c <= 8; c++) { x = c * dx + off; if (Math.abs(x) > L * 0.5 - 0.18) continue; if (y > H - 0.28) continue;
    for (i = 0; i < idx.count; i++) { var vi = idx.getX(i); pos.push(bp.getX(vi) + x, bp.getY(vi) + y, bp.getZ(vi)); }
    for (var e = 0; e < 6; e++) { var a = hv[e], b = hv[(e + 1) % 6]; edges.push(x + a[0], y + a[1], 0.038, x + b[0], y + b[1], 0.038); } } }
  var wallG = new THREE.BufferGeometry(); wallG.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); baseP.dispose();
  var edgeG = new THREE.BufferGeometry(); edgeG.setAttribute("position", new THREE.Float32BufferAttribute(edges, 3));
  var panelM = new THREE.MeshBasicMaterial({ color: 0x5d6a9e, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: true, fog: false, toneMapped: false });
  var seamM = new THREE.LineBasicMaterial({ color: 0xdce8ff, transparent: true, opacity: 0.88, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
  var panels = new THREE.Mesh(wallG, panelM); panels.renderOrder = 4; root.add(panels);
  var seams = new THREE.LineSegments(edgeG, seamM); seams.renderOrder = 5; root.add(seams);
  var G = b6G("meshNodeSph", function () { return new THREE.SphereGeometry(1, 12, 8); }), matNode = dfxMeshMat(null, "add", 0xeaf2ff, 0.95, false), nodes = [];
  for (var n = 0; n < 5; n++) { var nx = -L * 0.5 + n * L * 0.25; var nm = b6M(root, G, matNode, 0.07, 0.11, 0.07, nx, H * 0.5, 0.09); nm.renderOrder = 6; nodes.push(nm); }
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { wallG.dispose(); edgeG.dispose(); panelM.dispose(); seamM.dispose(); } catch (e) {} }];
  var st = dfxLayer(fx, "star3", "add", "bill", 20, false), sp = dfxLayer(fx, "spark1", "add", "bill", 30, true);
  fx._ne = 0; fx.tick = function (dt, age) { var g = Math.min(1, age / 0.4), out = 1 - Math.pow(1 - g, 3), die = Math.min(1, Math.max(0, (TTL - age) / 0.5)); root.scale.set(1, Math.max(0.02, out * die), 1);
    var pul = 0.8 + 0.16 * Math.sin(age * 2.8); seamM.opacity = 0.9 * pul * die; panelM.opacity = 0.9 * die;
    for (var i = 0; i < nodes.length; i++) nodes[i].scale.setScalar(0.1 * (0.9 + 0.14 * Math.sin(age * 4 + i)));
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.1; var sT = dfxU.value, xs = (dfxRnd(age * 7) - 0.5) * L * 0.9, ys = 0.25 + dfxRnd(age * 9) * (H - 0.5); dfxCardEmit(sp, p.x + xs, gy + ys, p.z + 0.14, 0, 0.35, 0.2, sT, 0.7, 0.08, 0.02, 0.55, 0.68, 1.0, 0.55 * die, 0, 2.2, 0, 0.08, 0.6, 0.35, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Barrier Mesh flying disc: small dark disc with cyan trail.
function b6DeadlockMeshDisc(p) { try {
  p = dfxPP(p); var T0 = dfxU.value, fx = dfxNew(1e9, p.x, p.y, p.z), root = new THREE.Group(); root.position.set(p.x, p.y, p.z);
  var discG = b6G("dlDisc", function () { return new THREE.CylinderGeometry(1, 1, 1, 18); }), G = b6G("dlDiscSph", function () { return new THREE.SphereGeometry(1, 12, 8); });
  var matB = dfxMeshMat("vapor3", "norm", 0x55648c, 0.97, false), matD = dfxMeshMat(null, "norm", 0x222a40, 0.97, false), matE = dfxMeshMat(null, "add", 0xbfd4ff, 0.92, false);
  b6M(root, discG, matB, 0.145, 0.036, 0.145, 0, 0, 0);
  b6M(root, discG, matD, 0.112, 0.052, 0.112, 0, 0, 0);
  var rim = b6RingMesh(root, 0.15, 0.026, 0xdce8ff, 0.85, 0, 0.035); rim.material = matE;
  b6M(root, G, matE, 0.052, 0.052, 0.018, 0, 0.058, 0).renderOrder = 6;
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var tr = dfxLayer(fx, "magic5", "add", "bill", 20, true), sp = dfxLayer(fx, "spark1", "add", "bill", 14, true);
  fx.b6_move = function (nx, ny, nz) { if (nx && nx.x !== undefined) root.position.set(nx.x, nx.y, nx.z); else root.position.set(nx || 0, ny || 0, nz || 0); };
  fx._ne = 0; fx.tick = function (dt, age) { root.rotation.y += dt * 7; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045; var s = dfxU.value, q = root.position; dfxCardEmit(tr, q.x, q.y, q.z, 0, 0.04, 0, s, 0.3, 0.24, 0.06, 0.42, 0.6, 1.0, 0.5, 0, 0.6, 0, 0.1, 0.6, 0.35, 1, 1); dfxCardEmit(sp, q.x, q.y, q.z, (dfxRnd(age * 9) - 0.5) * 0.3, 0.08, (dfxRnd(age * 11) - 0.5) * 0.3, s, 0.34, 0.08, 0.02, 0.55, 0.7, 1.0, 0.65, 0, 2.2, 0, 0.1, 0.6, 0.35, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Annihilation cast: blue nanowire pulse trail.
function b6DeadlockAnnihilation(o, d, dist) { try {
  var O = dfxPP(o), dv = Array.isArray(d) ? { x: d[0], y: d[1] || 0, z: d[2] || 0 } : d || { x: 0, y: 0, z: 1 }, L = dist || 40, ln = Math.hypot(dv.x, dv.y, dv.z) || 1, ux = dv.x / ln, uy = dv.y / ln, uz = dv.z / ln;
  var ex = O.x + ux * L, ey = O.y + uy * L, ez = O.z + uz * L, T0 = dfxU.value, fx = dfxNew(0.95, (O.x + ex) / 2, (O.y + ey) / 2, (O.z + ez) / 2);
  var bm = dfxBeamLayer(fx, "trace1", "add", 6, false);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0, 0.82, 1.35, 0.8, 0.3, 0.56, 1.0, 0.9, 0.02, 1.0, 0.04, 0.9);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0 + 0.01, 0.76, 1.8, 1.0, 0.55, 0.8, 1.0, 0.5, 0.01, 0.9, 0.04, 0.9);
  dfxBeamAdd(bm, O.x, O.y, O.z, ex, ey, ez, T0 + 0.02, 0.7, 0.62, 1.1, 0.86, 0.94, 1.0, 0.95, 0.01, 0.8, 0.04, 0.9);
  var perpX = uy * 0 + 1, lenXZ = Math.hypot(uz, ux) || 1;
  var rx = uz / lenXZ, rz = -ux / lenXZ, ry = 0;
  var ux2 = uy * rz - uz * ry, uy2 = uz * rx - ux * rz, uz2 = ux * ry - uy * rx;
  var sp = dfxLayer(fx, "spark4", "add", "bill", 30, false), gl = dfxLayer(fx, "magic5", "add", "bill", 26, false), fl = dfxLayer(fx, "flare1", "add", "bill", 4, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false);
  dfxCard(fl, O.x + ux * 0.6, O.y + uy * 0.6, O.z + uz * 0.6, 0, 0, 0, T0, 0.38, 0.75, 2.6, 0.55, 0.75, 1.0, 0.9, 0, 1.4, 0, 0.05, 0.35, 0.35, 1, 1);
  dfxCard(st, ex, ey, ez, 0, 0, 0, T0 + 0.55, 0.42, 0.7, 2.6, 0.62, 0.82, 1.0, 0.9, 0, 1.8, 0, 0.05, 0.35, 0.45, 1, 1);
  for (var i = 0; i < 44; i++) { var u = i / 44, an = u * Math.PI * 9, rad = 0.72 * Math.sin(Math.PI * Math.min(1, u * 1.05)); if (rad < 0.08) rad = 0.08; var ox = (rx * Math.cos(an) + ux2 * Math.sin(an)) * rad, oy = (ry * Math.cos(an) + uy2 * Math.sin(an)) * rad + 0.06, oz = (rz * Math.cos(an) + uz2 * Math.sin(an)) * rad; var bx = O.x + ux * L * u, by = O.y + uy * L * u, bz = O.z + uz * L * u;
    dfxCard(gl, bx + ox, by + oy, bz + oz, -ux * 1.2, 0.05, -uz * 1.2, T0 + u * 0.03, 0.62, 0.4, 1.05, 0.36, 0.6, 1.0, 0.62, an, 1.8, 0, 0.08, 0.62, 0.25, 1, 1.5);
    dfxCard(sp, bx + ox * 1.15, by + oy * 1.15, bz + oz * 1.15, -ux * 1.5, 0.08, -uz * 1.5, T0 + u * 0.03 + 0.01, 0.55, 0.2, 0.035, 0.55, 0.75, 1.0, 0.85, an, 2.8, 0, 0.08, 0.55, 0.35, 1, 1); }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Annihilation cocoon: large violet-blue cocoon pulling inward and detaining.
function b6DeadlockAnniCocoon(p, seconds) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), TTL = Math.max(1.5, seconds || 6), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 1.3, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var G = b6G("cocoonSph", function () { return new THREE.SphereGeometry(1, 18, 12); });
  var bodyM = new THREE.MeshBasicMaterial({ color: 0x364fc0, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  var body = b6M(root, G, bodyM, 0.8, 1.45, 0.8, 0, 1.32, 0); body.renderOrder = 4;
  var wireG = new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 14, 9)), wireM = new THREE.LineBasicMaterial({ color: 0xa8d0ff, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  var wire = new THREE.LineSegments(wireG, wireM); wire.scale.set(0.86, 1.52, 0.86); wire.position.y = 1.32; wire.renderOrder = 6; root.add(wire);
  var wire2 = new THREE.LineSegments(wireG, wireM); wire2.scale.set(0.72, 1.36, 0.72); wire2.position.y = 1.32; wire2.renderOrder = 5; root.add(wire2);
  var rings = []; for (var i = 0; i < 4; i++) { var rr = b6RingMesh(root, 0.86, 0.35 + i * 0.68, i % 2 ? 0x9fc4ff : 0x6f9bff, 0.7, Math.PI / 2 + (i % 2 ? 0.28 : -0.25)); rings.push(rr); }
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  fx.doneFns = [function () { try { wireG.dispose(); wireM.dispose(); bodyM.dispose(); } catch (e) {} }];
  var bm = dfxBeamLayer(fx, "trace1", "add", 14, false), gl = dfxLayer(fx, "magic5", "add", "bill", 60, true), st = dfxLayer(fx, "star3", "add", "bill", 34, true), sp = dfxLayer(fx, "spark1", "add", "bill", 36, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 14, false);
  for (var b = 0; b < 10; b++) { var a = b * 2.4, R0 = 3.0 + 0.7 * dfxRnd(b + 3); dfxBeamAdd(bm, p.x + Math.cos(a) * R0, gy + 1.3 + 0.45 * Math.sin(b), p.z + Math.sin(a) * R0, p.x + Math.cos(a) * 0.72, gy + 1.3, p.z + Math.sin(a) * 0.72, T0 + b * 0.02, 1.1, 0.055, 0.65, 0.48, 0.66, 1.0, 1, 0.02, 2.0, 0.25, 0.7); }
  for (var k = 0; k < 12; k++) { var a2 = k * 2.4, rr = 0.85 + 0.45 * dfxRnd(k + 5), h = 0.4 + dfxRnd(k + 7) * 2.1; dfxCard(sm, p.x + Math.cos(a2) * rr, gy + h, p.z + Math.sin(a2) * rr, 0, 0.1, 0, T0 + 0.08 + k * 0.04, TTL * 0.8, 0.45, 1.0, 0.2, 0.22, 0.5, 0.28, a2, 0.4, 0, 0.14, 0.82, 0.2, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) {
    var g = Math.min(1, age / 0.4), out = 1 - Math.pow(1 - g, 3), die = Math.min(1, Math.max(0, (TTL - age) / 0.5));
    var pulse = 1 + 0.055 * Math.sin(age * 5.2); root.scale.setScalar(Math.max(0.05, (0.55 + 0.45 * out) * die) * pulse); root.rotation.y += dt * 0.45; wire2.rotation.y -= dt * 0.7; wire.rotation.y += dt * 0.25;
    for (var r = 0; r < rings.length; r++) rings[r].rotation.z += dt * (r % 2 ? -1.5 : 1.8);
    wireM.opacity = (0.62 + 0.22 * Math.sin(age * 5.2)) * die; bodyM.opacity = (0.24 + 0.1 * Math.sin(age * 5.2)) * die;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.075; var sT = dfxU.value, a3 = dfxRnd(age * 11) * 6.3, R3 = 2.8 * dfxRnd(age * 13) + 0.7, h3 = 1.3 + (dfxRnd(age * 17) - 0.5) * 2.0, x = p.x + Math.cos(a3) * R3, z = p.z + Math.sin(a3) * R3;
      dfxCardEmit(gl, x, gy + h3, z, -Math.cos(a3) * 2.4, 0.05, -Math.sin(a3) * 2.4, sT, 0.75, 0.36, 0.12, 0.42, 0.56, 1.0, 0.55 * die, 0, 1.4, 0, 0.12, 0.72, 0.3, 1, 1);
      dfxCardEmit(st, x, gy + h3, z, -Math.cos(a3) * 2.2, 0.04, -Math.sin(a3) * 2.2, sT, 0.7, 0.14, 0.045, 0.66, 0.8, 1.0, 0.8 * die, 0, 2.0, 0, 0.1, 0.7, 0.3, 1, 1);
      dfxCardEmit(sp, x, gy + h3, z, -Math.cos(a3) * 2.6, 0.06, -Math.sin(a3) * 2.6, sT, 0.62, 0.09, 0.022, 0.55, 0.72, 1.0, 0.75 * die, 0, 2.6, 0, 0.08, 0.65, 0.3, 1, 1); }
  };
  fx.b6_setPos = function (q) { try { root.position.set(q.x, q.y || gy, q.z); fx.cx = q.x; fx.cz = q.z; } catch (e) {} };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

(function () {
  if (typeof dlxGravNet === "function") dlxGravNet = b6Wrap(dlxGravNet, b6DeadlockGravNet);
  if (typeof dlxSonicSensor === "function") dlxSonicSensor = b6Wrap(dlxSonicSensor, b6DeadlockSonicSensor);
  if (typeof dlxSensorBlast === "function") dlxSensorBlast = b6Wrap(dlxSensorBlast, b6DeadlockSensorBlast);
  if (typeof dlxBarrierMesh === "function") dlxBarrierMesh = b6Wrap(dlxBarrierMesh, b6DeadlockBarrierMesh);
  if (typeof dlxMeshDisc === "function") dlxMeshDisc = b6Wrap(dlxMeshDisc, b6DeadlockMeshDisc);
  if (typeof dlxAnnihilation === "function") dlxAnnihilation = b6Wrap(dlxAnnihilation, b6DeadlockAnnihilation);
  if (typeof dlxAnniCocoon === "function") dlxAnniCocoon = b6Wrap(dlxAnniCocoon, b6DeadlockAnniCocoon);
})();
// ---------- VYSE (shared dfx runtime, real CC0 textures) ----------

// ---------- B11: Vyse real-look shaders (liquid-metal Shear wall, cracked Razorvine bed, Steel Garden mandala/vines) ----------
var B11_SH_FS = "precision highp float;uniform float uT;uniform float uFade;uniform float uBack;varying vec2 vUv;void main(){float u=vUv.x,v=vUv.y;vec3 col=mix(vec3(0.07,0.075,0.085),vec3(0.24,0.255,0.27),v);float w1=sin(6.2831*(u*2.6-v*1.7+0.10*sin(v*7.0+u*4.0)-uT*0.10));col=mix(col,vec3(0.62,0.64,0.68),smoothstep(0.72,0.98,0.5+0.5*w1)*0.55);float w2=sin(6.2831*(u*4.3+v*2.1+0.06*sin(u*9.0-v*3.0)+uT*0.16));col=mix(col,vec3(0.96,0.84,0.66),smoothstep(0.80,0.99,0.5+0.5*w2)*0.48);float dk=smoothstep(0.38,0.0,abs(sin(6.2831*(u*1.7-v*0.9+0.08*sin(v*8.0+uT*0.4)))));col=mix(col,vec3(0.07,0.035,0.025),dk*0.5);float mb=smoothstep(0.72,0.80,v)*smoothstep(0.88,0.80,v);col=mix(col,vec3(1.0,0.38,0.10),mb*0.42);float tb=smoothstep(0.80,0.95,v);vec3 rain=mix(vec3(0.78,0.16,0.06),vec3(1.0,0.80,0.40),0.5+0.5*sin(u*11.0+uT*0.5));rain=mix(rain,vec3(1.0,0.92,0.72),0.18);float spk=pow(0.5+0.5*sin(u*26.0-v*6.0+uT*1.4),10.0);col+=vec3(1.0,0.82,0.58)*spk*0.35;col=mix(col,rain,tb*0.86);col=mix(col,vec3(1.0,0.88,0.62),smoothstep(0.955,1.0,v)*0.85);float edge=smoothstep(0.05,0.0,min(u,1.0-u));col=mix(col,vec3(1.0,0.55,0.16),edge*0.85);col=mix(col,vec3(1.0,0.66,0.26),smoothstep(0.12,0.0,v)*0.55);col=mix(col,vec3(0.10,0.055,0.035),uBack*0.75);gl_FragColor=vec4(col,uFade);}";
var b11RvC = null;
function b11RvFs() { return b11RvC || (b11RvC = "precision highp float;uniform float uT;uniform float uFade;varying vec2 vUv;" + B8_NOISE + B8_HEX + "void main(){vec2 c=vUv*2.0-1.0;float r=length(c);if(r>1.0)discard;float baseA=0.86*smoothstep(1.0,0.90,r);vec3 base=vec3(0.060,0.054,0.058);vec2 jit=vec2(b8n(c*7.0+3.1),b8n(c*7.0+11.7))*0.16;vec4 hc=b8hex(c*8.5+jit);float edge=smoothstep(0.060,0.0,hc.y);float core=smoothstep(0.020,0.0,hc.y);float glow=0.75+0.25*sin(uT*2.6+hc.z+hc.w);edge*=glow*smoothstep(1.0,0.9,r);core*=smoothstep(1.0,0.9,r);vec3 col=base;col=mix(col,vec3(1.0,0.42,0.08),edge*0.95);col=mix(col,vec3(1.0,0.86,0.46),core*0.9);float rim=smoothstep(0.985,0.945,r)*smoothstep(0.90,0.945,r);float rim2=smoothstep(0.955,0.93,r)*smoothstep(0.895,0.93,r);col=mix(col,vec3(1.0,0.46,0.16),rim2*0.7);col=mix(col,vec3(1.0,0.34,0.10),rim*0.9);float a=clamp(baseA+edge*0.9+rim*0.9,0.0,1.0)*uFade*smoothstep(1.0,0.95,r);if(a<0.004)discard;gl_FragColor=vec4(col,a);}"); }
var b11SgC = null;
function b11SgFs() { return b11SgC || (b11SgC = "precision highp float;uniform float uT;uniform float uFade;uniform float uA;uniform float uWind;varying vec2 vUv;" + B8_NOISE + B8_HEX + "void main(){vec2 c=vUv*2.0-1.0;float r=length(c);if(r>1.0)discard;float wind=smoothstep(0.0,uWind,uA);float after=smoothstep(uWind,uWind+0.55,uA);float ar=atan(c.y,c.x)+uT*0.10;float lines=0.0;lines+=smoothstep(0.013,0.003,abs(r-0.965));lines+=smoothstep(0.009,0.002,abs(r-0.905))*0.82;lines+=smoothstep(0.007,0.002,abs(r-(0.745+0.055*cos(ar*12.0))))*0.85;lines+=smoothstep(0.007,0.002,abs(r-(0.565+0.075*cos(ar*8.0+1.4))))*0.82;lines+=smoothstep(0.006,0.002,abs(r-(0.385+0.050*cos(ar*16.0+0.7))))*0.78;lines+=smoothstep(0.007,0.002,abs(r-0.205))*0.72;lines+=smoothstep(0.014,0.003,abs(r-0.10))*0.85;float sw=sin(ar*8.0+r*23.0-uT*0.5);lines+=smoothstep(0.12,0.02,abs(sw))*smoothstep(0.13,0.24,r)*smoothstep(0.94,0.84,r)*0.6;float arcs=0.5+0.5*cos(ar*24.0+6.0*sin(r*9.0));lines+=smoothstep(0.90,0.99,arcs)*smoothstep(0.27,0.39,r)*smoothstep(0.88,0.72,r)*0.45;float mand=clamp(lines,0.0,1.35);float windA=smoothstep(0.02,0.22,wind)*(1.0-after*0.92)*(0.86+0.14*sin(uT*3.2));vec3 base=vec3(0.060,0.054,0.058);float baseA=after*0.84*smoothstep(1.0,0.90,r);vec2 jit=vec2(b8n(c*9.0+2.0),b8n(c*9.0+7.0))*0.26;vec4 hc=b8hex(c*13.0+jit*1.6);float ed=smoothstep(0.060,0.0,hc.y+0.018*b8n(c*37.0))*after;float core=smoothstep(0.022,0.0,hc.y)*after;float rim=smoothstep(0.985,0.94,r)*smoothstep(0.89,0.94,r)*after;vec3 col=base;float a=baseA;col=mix(col,vec3(1.0,0.40,0.10),ed*0.92);a+=ed*0.55;col=mix(col,vec3(1.0,0.88,0.62),core*0.9);a+=core*0.35;col=mix(col,vec3(1.0,0.32,0.09),rim*0.9);a+=rim*0.75;float pulse=0.82+0.18*sin(uT*3.0);vec3 wcol=mix(vec3(0.95,0.68,0.34),vec3(1.0,0.95,0.84),smoothstep(0.45,1.1,mand));float manA=mand*windA*pulse*1.15;col=mix(col,wcol,clamp(manA,0.0,1.0));a=clamp(a+manA*0.92,0.0,1.0);a=max(a,windA*0.30*smoothstep(0.92,0.25,r)*smoothstep(1.0,0.955,r));a*=uFade*smoothstep(1.0,0.955,r);if(a<0.004)discard;gl_FragColor=vec4(col,a);}"); }
// Shear: jagged steel wall of thorns and razor wire with a red-gold rim growing from the ground.
function b6VyseShear(p, yaw, len, seconds) { try {
  p = dfxPP(p); var L = len || 5, Y = yaw || 0, TTL = Math.max(1, seconds || 8), H = 2.3, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + H * 0.5, p.z);
  var root = new THREE.Group(); root.position.set(p.x, gy, p.z); root.rotation.y = -Y;
  var pos = [], uv = [], ind = [], N = 32;
  for (var i = 0; i <= N; i++) { var u = i / N, x = (u - 0.5) * L, top = H * (0.88 + 0.08 * Math.sin(u * 8.5 + 0.4) + 0.04 * Math.sin(u * 19.0 + 1.1)), z = 0.10 * Math.sin(u * 3.2 + 0.5) + 0.05 * Math.sin(u * 7.7);
    pos.push(x, 0, z, x, top, z); uv.push(u, 0, u, 1); if (i < N) { var k = i * 2; ind.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  var wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); wg.setIndex(ind);
  var matF = b8Shader(B11_GS_VS, B11_SH_FS, { uT: dfxU, uFade: { value: 1 }, uBack: { value: 0 } }, { side: THREE.DoubleSide });
  var matB = b8Shader(B11_GS_VS, B11_SH_FS, { uT: dfxU, uFade: { value: 1 }, uBack: { value: 1 } }, { side: THREE.DoubleSide });
  var mF = new THREE.Mesh(wg, matF), mB = new THREE.Mesh(wg, matB); mF.renderOrder = 4; mB.renderOrder = 3; mB.position.z = -0.11; root.add(mF, mB);
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  b11Dispose(fx, [wg, matF, matB]);
  var cY = Math.cos(-Y), sY = Math.sin(-Y); function W(lx, lz) { return { x: p.x + lx * cY + lz * sY, z: p.z - lx * sY + lz * cY }; }
  var gd = dfxLayer(fx, "vapor3", "norm", "ground", 2, false), gr = dfxLayer(fx, "magic5", "add", "ground", 2, false), st = dfxLayer(fx, "star3", "add", "bill", 18, false), sp = dfxLayer(fx, "spark1", "add", "bill", 34, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 12, false);
  var qc = W(0, 0); dfxGroundAdd(gd, qc.x, gy + 0.045, qc.z, T0, TTL, L * 0.45, L * 0.62, 0.20, 0.19, 0.19, 0.55, 0.12, 0.58, 0, 0);
  dfxGroundAdd(gr, qc.x, gy + 0.052, qc.z, T0, TTL, L * 0.35, L * 0.55, 0.85, 0.40, 0.14, 0.4, 0.1, 0.58, 0, 0);
  for (var s2 = 0; s2 < 16; s2++) { var u3 = (dfxRnd(s2 * 2.3 + 1) - 0.5) * L * 0.94, q = W(u3, 0.16 * (s2 % 2 ? 1 : -1)), h2 = 0.5 + dfxRnd(s2 + 5) * 1.75, ir = s2 % 3; dfxCard(st, q.x, gy + h2, q.z, 0, 0.08, 0, T0 + 0.14 + s2 * 0.03, TTL * 0.88, 0.11, 0.26, ir === 0 ? 1.0 : (ir === 1 ? 1.0 : 0.88), ir === 0 ? 0.62 : (ir === 1 ? 0.88 : 0.32), ir === 0 ? 0.28 : (ir === 1 ? 0.68 : 0.12), 0.55, s2, 0.5, 0, 0.14, 0.82, 0.2, 1, 1); }
  for (var m2 = 0; m2 < 10; m2++) { var u5 = (dfxRnd(m2 * 1.9 + 4) - 0.5) * L * 0.9, qm = W(u5, 0.2 * (m2 % 2 ? 1 : -1)); dfxCard(sm, qm.x, gy + 0.3 + dfxRnd(m2 + 3) * 1.1, qm.z, 0, 0.22, 0, T0 + 0.08 + m2 * 0.04, TTL * 0.82, 0.45, 1.0, 0.34, 0.28, 0.25, 0.21, m2, 0.4, 0, 0.16, 0.82, 0.2, 1, 1); }
  fx._ne = 0; fx._uF = matF.uniforms.uFade; fx._uB = matB.uniforms.uFade;
  fx.tick = function (dt, age) { var g = Math.min(1, age / 0.45), out = 1 - Math.pow(1 - g, 3), die = Math.min(1, Math.max(0, (TTL - age) / 0.5)); root.scale.set(1, Math.max(0.02, out), 1); fx._uF.value = die; fx._uB.value = die;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.09; var sT = dfxU.value, u4 = (dfxRnd(age * 7) - 0.5) * L * 0.9, q2 = W(u4, 0.2 * (dfxRnd(age * 9) - 0.5)); dfxCardEmit(sp, q2.x, gy + 0.2 + dfxRnd(age * 11) * 1.7, q2.z, 0, 0.5, 0, sT, 0.75, 0.1, 0.025, 1.0, 0.72, 0.34, 0.75 * die, 0, 2.2, 0, 0.1, 0.6, 0.35, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Arc Rose: steel rose device with a gold-red glow and ground halo.
function b6VyseArcRose(p, seconds) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), TTL = Math.max(2, seconds || 30), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 0.6, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var petalG = b8G("b11petal", function () { var g = new THREE.PlaneGeometry(1, 1, 4, 4), a = g.attributes.position; for (var i = 0; i < a.count; i++) { var px = a.getX(i), py = a.getY(i) + 0.5, w = 0.30 + 0.70 * Math.sin(Math.PI * Math.min(1, py)), z = -0.55 * px * px + 0.30 * py * py; a.setXYZ(i, px * w, py, z); } g.computeVertexNormals(); return g; });
  var cylG = b6G("cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 10); });
  var G = b6G("sph", function () { return new THREE.SphereGeometry(1, 12, 8); });
  var mSil = b8Mat(0xb4b2b0, false, 1, THREE.DoubleSide), mSil2 = b8Mat(0x8a8886, false, 1, THREE.DoubleSide), mWhite = b8Mat(0xf4efe8, false, 1, THREE.DoubleSide), mInner = b8Mat(0xfff4e0, false, 1, THREE.DoubleSide), mViolet = b8Mat(0x6a6664, false, 1, THREE.DoubleSide), mStem = b8Mat(0x2c2926, false, 1, THREE.DoubleSide), mLeaf = b8Mat(0x77706a, false, 1, THREE.DoubleSide), mCore = dfxMeshMat("magic5", "add", 0xffc070, 0.85, false);
  b6M(root, cylG, mStem, 0.12, 0.04, 0.12, 0, 0.02, 0);
  b6M(root, cylG, mStem, 0.028, 0.62, 0.028, 0, 0.33, 0);
  for (var lf = 0; lf < 3; lf++) { var la = lf * 2.094 + 0.5, lpg = new THREE.Group(); lpg.position.set(0, 0.26 + lf * 0.1, 0); lpg.rotation.y = la; root.add(lpg); var lm = new THREE.Mesh(petalG, mLeaf); lm.scale.set(0.34, 0.36, 0.3); lm.rotation.x = 1.05; lm.rotation.z = 0.2; lm.position.set(0, 0, 0.03); lpg.add(lm); }
  var head = new THREE.Group(); head.position.set(0, 0.62, 0); root.add(head);
  function petal(a, tilt, len, wid, yy, mat, roll) { var grp = new THREE.Group(); grp.position.y = yy; grp.rotation.y = a; head.add(grp); var m = new THREE.Mesh(petalG, mat); m.scale.set(wid, len, wid); m.rotation.x = tilt; m.rotation.z = roll || 0; m.position.z = 0.05; m.renderOrder = 5; grp.add(m); return m; }
  for (var i = 0; i < 8; i++) petal(i * 0.785 + 0.2, 1.28, 0.42, 0.50, -0.06, mViolet);
  for (var j = 0; j < 8; j++) petal(j * 0.785 + 0.05, 1.02, 0.46, 0.48, 0.0, mSil2);
  for (var k = 0; k < 8; k++) petal(k * 0.785 + 0.42, 0.74, 0.40, 0.42, 0.03, k % 2 ? mSil : mWhite);
  for (var q = 0; q < 5; q++) petal(q * 1.2566 + 0.8, 0.46, 0.30, 0.30, 0.05, mWhite);
  for (var r = 0; r < 3; r++) petal(r * 2.094 + 0.3, 0.22, 0.24, 0.22, 0.06, mInner);
  var core = b6M(head, G, mCore, 0.055, 0.06, 0.055, 0, 0.09, 0); core.renderOrder = 6;
  var halo = dfxSprite("magic5", 0xffb050, 0.16, 0.8); halo.position.set(0, 0.66, 0); root.add(halo);
  root.scale.setScalar(1.85);
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  var gr = dfxLayer(fx, "magic5", "add", "ground", 2, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 1, false), st = dfxLayer(fx, "star3", "add", "bill", 12, false), sp = dfxLayer(fx, "spark1", "add", "bill", 20, true);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, TTL, 0.5, 1.25, 0.18, 0.16, 0.15, 0.55, 0.12, 0.85, 0, 0);
  dfxGroundAdd(gr, p.x, gy + 0.052, p.z, T0, TTL, 0.35, 1.05, 0.95, 0.45, 0.15, 0.30, 0.1, 0.85, 0, 0);
  for (var s = 0; s < 10; s++) { var a2 = s * 2.4, rr = 0.3 + 0.55 * dfxRnd(s + 3), h = 0.2 + dfxRnd(s + 5) * 0.7; dfxCard(st, p.x + Math.cos(a2) * rr, gy + h, p.z + Math.sin(a2) * rr, 0, 0.12, 0, T0 + 0.1 + s * 0.06, TTL, 0.1, 0.24, 1.0, 0.75, 0.40, 0.45, a2, 0.5, 0, 0.08, 0.9, 0.1, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) { var s2 = 0.9 + 0.16 * Math.sin(dfxU.value * 2.4); core.scale.setScalar(0.055 * s2); halo.material.opacity = 0.16 * (0.85 + 0.15 * Math.sin(age * 2.2)); head.rotation.y = 0.06 * Math.sin(age * 0.9);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.17; var st0 = dfxU.value, a3 = dfxRnd(age * 7) * 6.3, rr2 = 0.15 + 0.55 * dfxRnd(age * 9); dfxCardEmit(sp, p.x + Math.cos(a3) * rr2, gy + 0.2, p.z + Math.sin(a3) * rr2, 0, 0.45, 0, st0, 0.8, 0.08, 0.022, 1.0, 0.70, 0.32, 0.6, 0, 2.0, 0, 0.08, 0.6, 0.35, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Arc Rose flash: bright gold-white flash with radiating petals/rays.
function b6VyseArcRoseFlash(p) { try {
  p = dfxPP(p); var gy = dfxGY(p.x, p.z, p.y), y = gy + 1.62, T0 = dfxU.value, TTL = 1.0, fx = dfxNew(TTL, p.x, y, p.z);
  var fl = dfxLayer(fx, "flare1", "add", "bill", 4, false), rayG = dfxLayer(fx, "magic5", "add", "bill", 30, false), rayL = dfxLayer(fx, "magic5", "add", "bill", 26, false), rayP = dfxLayer(fx, "magic5", "add", "bill", 22, false), st = dfxLayer(fx, "star3", "add", "bill", 22, false), sp = dfxLayer(fx, "spark4", "add", "bill", 26, false), gr = dfxLayer(fx, "magic5", "add", "ground", 3, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 2, false);
  dfxCard(fl, p.x, y + 0.15, p.z, 0, 0, 0, T0, 0.72, 1.0, 5.4, 1.0, 0.93, 0.80, 1.0, 0, 1.2, 0, 0.03, 0.62, 0.2, 1, 1);
  dfxCard(st, p.x, y + 0.15, p.z, 0, 0, 0, T0, 0.38, 0.8, 3.2, 1.0, 0.96, 0.9, 0.95, 0.3, 0.5, 0, 0.02, 0.45, 0.35, 1, 1);
  for (var i = 0; i < 16; i++) { var a = i * 0.3927 + 0.1, sd = 4.5 + 3.5 * dfxRnd(i + 3); dfxCard(st, p.x, y + 0.1, p.z, Math.cos(a) * sd, 0.25 * sd, Math.sin(a) * sd, T0 + i * 0.002, 0.5, 0.34, 0.62, 1.0, 0.90, 0.68, 0.92, a, 0.8, 0, 0.02, 0.5, 0.35, 1, 1); }
  for (var k = 0; k < 20; k++) { var a2 = k * 0.3142 + 0.22, sd2 = 5.5 + 3.6 * dfxRnd(k + 5); dfxCard(rayL, p.x, y + 0.08, p.z, Math.cos(a2) * sd2, 0.16 * sd2, Math.sin(a2) * sd2, T0 + 0.005 + k * 0.003, 0.6, 0.40, 0.72, 1.0, 0.68, 0.32, 0.86, a2, 0.5, 0, 0.04, 0.5, 0.35, 1, 1); }
  for (var m = 0; m < 18; m++) { var a3 = m * 0.3491 + 0.4, sd3 = 6.5 + 4.2 * dfxRnd(m + 7); dfxCard(rayP, p.x, y + 0.05, p.z, Math.cos(a3) * sd3, 0.14 * sd3, Math.sin(a3) * sd3, T0 + 0.01 + m * 0.003, 0.72, 0.46, 0.82, 1.0, 0.34, 0.10, 0.8, a3, 0.45, 0, 0.05, 0.55, 0.35, 1, 1); }
  for (var q = 0; q < 12; q++) { var a4 = q * 0.5236 + 0.15, rr = 1.0 + 1.4 * dfxRnd(q + 2), h = 0.3 + 1.5 * dfxRnd(q + 4); dfxCard(st, p.x + Math.cos(a4) * rr, gy + h, p.z + Math.sin(a4) * rr, 0, 0.2, 0, T0 + q * 0.012, 0.8, 0.14, 0.30, 1.0, 0.72, 0.36, 0.7, a4, 0.6, 0, 0.1, 0.66, 0.25, 1, 1); }
  for (var s = 0; s < 20; s++) { var a5 = s * 2.3999, el = 0.1 + 0.8 * dfxRnd(s + 4), sd4 = 2.2 + 3.0 * dfxRnd(s + 6); dfxCard(sp, p.x, y, p.z, Math.cos(a5) * sd4, Math.sin(el) * sd4, Math.sin(a5) * sd4, T0 + s * 0.004, 0.72, 0.16, 0.03, 1.0, 0.82, 0.55, 0.85, 0, 2.8, 1.2, 0.08, 0.55, 0.35, 1, 1); }
  dfxGroundAdd(gr, p.x, gy + 0.055, p.z, T0, 0.7, 0.4, 3.8, 1.0, 0.62, 0.26, 0.55, 0.08, 0.6, 0, 0); dfxGroundAdd(gr, p.x, gy + 0.062, p.z, T0 + 0.12, 0.7, 0.5, 4.8, 1.0, 0.42, 0.16, 0.42, 0.08, 0.6, 0, 0); dfxGroundAdd(gd, p.x, gy + 0.048, p.z, T0, TTL, 0.6, 2.6, 0.20, 0.18, 0.17, 0.5, 0.12, 0.6, 0, 0);
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Razorvine: thorny steel vines with a red-gold glow spreading over the ground from the nest.
function b6VyseRazorvine(p, r, seconds) { try {
  p = dfxPP(p); var R = (r || 4), TTL = Math.max(2, seconds || 12), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 0.4, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var mat = b11Ground(fx, b11RvFs(), p.x, gy + 0.065, p.z, R), u = mat.uniforms;
  var mSil = b8Mat(0xa8a4a0, false, 1), mLav = b8Mat(0x6e6862, false, 1), mDeep = b8Mat(0x34302c, false, 1);
  var arcs = [], ownGeos = [];
  for (var k = 0; k < 26; k++) {
    var th0 = k * 2.3999 + 0.4, cr = R * (0.16 + 0.62 * Math.sqrt((k + 0.5) / 26)), span = 0.62 + 0.60 * dfxRnd(k + 3), hh = 0.32 + 0.30 * dfxRnd(k + 5), wob = 0.16 * dfxRnd(k + 8);
    var pts = [], n = 8;
    for (var j = 0; j <= n; j++) { var uu = j / n, ang = th0 + span * uu, rad = cr + wob * Math.sin(uu * 5.5 + k * 1.7), yy = 0.06 + hh * Math.sin(Math.PI * uu) * (0.85 + 0.15 * Math.sin(uu * 9 + k)); pts.push(new THREE.Vector3(Math.cos(ang) * rad, yy, Math.sin(ang) * rad)); }
    var ox = pts[0].x, oz = pts[0].z, rel = [];
    for (var q = 0; q <= n; q++) rel.push(new THREE.Vector3(pts[q].x - ox, pts[q].y, pts[q].z - oz));
    var tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rel), 12, 0.07 + 0.055 * dfxRnd(k + 11), 5, false); ownGeos.push(tg);
    var grp = new THREE.Group(); grp.position.set(ox, 0, oz); var mesh = new THREE.Mesh(tg, k % 3 === 0 ? mDeep : (k % 2 ? mSil : mLav)); mesh.scale.setScalar(0.001); mesh.visible = false; grp.add(mesh); root.add(grp);
    arcs.push({ m: mesh, d: 0.06 + (k % 7) * 0.045 + (cr / R) * 0.12 });
  }
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  b11Dispose(fx, ownGeos); b11GroundDone(fx);
  var gd = dfxLayer(fx, "vapor3", "norm", "ground", 2, false), gr = dfxLayer(fx, "magic5", "add", "ground", 2, false), sp = dfxLayer(fx, "spark1", "add", "bill", 36, true), st = dfxLayer(fx, "star3", "add", "bill", 18, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 12, false);
  dfxGroundAdd(gr, p.x, gy + 0.09, p.z, T0, TTL, R * 0.25, R * 0.92, 0.95, 0.42, 0.14, 0.38, 0.1, 0.55, 0, 0);
  dfxGroundAdd(gd, p.x, gy + 0.085, p.z, T0, TTL, R * 0.35, R * 0.98, 0.18, 0.16, 0.15, 0.5, 0.12, 0.58, 0, 0);
  for (var i = 0; i < 20; i++) { var a2 = i * 2.4, rr2 = R * (0.22 + 0.70 * dfxRnd(i + 3)), h2 = 0.18 + dfxRnd(i + 5) * 0.8; dfxCard(st, p.x + Math.cos(a2) * rr2, gy + h2, p.z + Math.sin(a2) * rr2, 0, 0.12, 0, T0 + 0.08 + i * 0.035, TTL * 0.88, 0.12, 0.26, 1.0, 0.66, 0.32, 0.55, a2, 0.6, 0, 0.14, 0.82, 0.2, 1, 1); }
  for (var m3 = 0; m3 < 10; m3++) { var a6 = m3 * 2.3, rr6 = R * (0.25 + 0.65 * dfxRnd(m3 + 7)); dfxCard(sm, p.x + Math.cos(a6) * rr6, gy + 0.2, p.z + Math.sin(a6) * rr6, 0, 0.16, 0, T0 + 0.06 + m3 * 0.05, TTL * 0.85, 0.5, 1.15, 0.30, 0.25, 0.20, 0.3, a6, 0.4, 0, 0.16, 0.82, 0.2, 1, 1); }
  fx._ne = 0; fx.tick = function (dt, age) { var die = Math.min(1, Math.max(0, (TTL - age) / 0.6)), grow = Math.min(1, Math.max(0, age / 0.45)); u.uFade.value = die * (0.25 + 0.75 * grow);
    for (var i = 0; i < arcs.length; i++) { var a = arcs[i], t = Math.min(1, Math.max(0, (age - a.d) / 0.30)); t = t * t * (3 - 2 * t) * die; if (t > 0.002) { a.m.visible = true; a.m.scale.setScalar(Math.max(0.001, t)); } else if (a.m.visible) a.m.visible = false; }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.1; var sT = dfxU.value, a3 = dfxRnd(age * 7) * 6.3, r3 = R * (0.2 + 0.75 * dfxRnd(age * 9)); dfxCardEmit(sp, p.x + Math.cos(a3) * r3, gy + 0.16, p.z + Math.sin(a3) * r3, Math.cos(a3) * 0.25, 0.45, Math.sin(a3) * 0.25, sT, 0.78, 0.09, 0.025, 1.0, 0.62, 0.24, 0.75 * die, 0, 2.2, 0, 0.1, 0.6, 0.35, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Steel Garden: large field of rising violet-silver metal blades with a magenta vein bed.
function b6VyseSteelGarden(p, r, seconds) { try {
  p = dfxPP(p); var R = (r || 8), TTL = Math.max(2, seconds || 6), WIND = Math.min(4.4, TTL * 0.45), gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(TTL, p.x, gy + 1.2, p.z), root = new THREE.Group(); root.position.set(p.x, gy, p.z);
  var mat = b11Ground(fx, b11SgFs(), p.x, gy + 0.07, p.z, R, { uA: 0, uWind: WIND }), u = mat.uniforms;
  var mSil = b8Mat(0xb8b4b0, false, 1), mLav = b8Mat(0x7e7770, false, 1), mDeep = b8Mat(0x423e3a, false, 1);
  var vines = [], ownGeos = [], NC = 80;
  for (var i = 0; i < NC; i++) { var a = i * 2.3999 + 0.35, rr = R * Math.pow((i + 0.5) / NC, 0.90) * 0.94, bx = Math.cos(a) * rr, bz = Math.sin(a) * rr, kb = 4;
    for (var b = 0; b < kb; b++) {
      var da = a + (b - (kb - 1) / 2) * 0.52 + (dfxRnd(i * 7 + b * 3 + 1) - 0.5) * 0.6, reach = 1.0 + 1.0 * dfxRnd(i * 5 + b * 2 + 3), h = 1.1 + 1.3 * dfxRnd(i * 3 + b * 7 + 5), rad = 0.030 + 0.030 * dfxRnd(i + b * 4 + 6);
      var dx = Math.cos(da), dz = Math.sin(da), side = (b % 2 ? 1 : -1) * 0.35;
      var pts = [new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(dx * reach * 0.20 - dz * side * 0.12, h * 0.55, dz * reach * 0.20 + dx * side * 0.12), new THREE.Vector3(dx * reach * 0.62 - dz * side * 0.25, h, dz * reach * 0.62 + dx * side * 0.25), new THREE.Vector3(dx * reach * 1.02 - dz * side * 0.32, h * 0.70, dz * reach * 1.02 + dx * side * 0.32)];
      var tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 9, rad, 5, false); ownGeos.push(tg);
      var mesh = new THREE.Mesh(tg, b % 3 === 0 ? mDeep : (b % 2 ? mSil : mLav)); mesh.position.set(bx, 0, bz); mesh.scale.setScalar(0.001); mesh.visible = false; root.add(mesh);
      vines.push({ m: mesh, d: (rr / R) * 0.28 + dfxRnd(i * 3 + b + 9) * 0.22 });
    } }
  scene.add(root); fx.objs.push(root); fx.centerObj = root;
  b11Dispose(fx, ownGeos); b11GroundDone(fx);
  var gd = dfxLayer(fx, "vapor3", "norm", "ground", 2, false), st = dfxLayer(fx, "star3", "add", "bill", 28, false), sp = dfxLayer(fx, "spark1", "add", "bill", 46, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 20, false);
  dfxGroundAdd(gd, p.x, gy + 0.095, p.z, T0, TTL, R * 0.35, R * 0.98, 0.18, 0.16, 0.15, 0.5, 0.12, 0.55, 0, 0);
  for (var k = 0; k < 26; k++) { var a4 = k * 2.4, rr4 = R * (0.05 + 0.50 * dfxRnd(k + 5)), h3 = 0.25 + dfxRnd(k + 7) * 2.2; dfxCard(st, p.x + Math.cos(a4) * rr4, gy + h3, p.z + Math.sin(a4) * rr4, 0, 0.2, 0, T0 + WIND + 0.1 + k * 0.02, TTL * 0.8, 0.16, 0.38, 1.0, 0.66, 0.34, 0.55, a4, 0.5, 0, 0.14, 0.82, 0.22, 1, 1); }
  for (var m3 = 0; m3 < 16; m3++) { var a5 = m3 * 2.3, rr5 = R * (0.08 + 0.45 * dfxRnd(m3 + 2)); dfxCard(sm, p.x + Math.cos(a5) * rr5, gy + 0.18, p.z + Math.sin(a5) * rr5, 0, 0.1, 0, T0 + WIND + 0.08 + m3 * 0.03, TTL * 0.75, 0.55, 1.25, 0.30, 0.25, 0.20, 0.32, a5, 0.4, 0, 0.14, 0.82, 0.2, 1, 1); }
  fx._ne = 0;
  fx.tick = function (dt, age) { var die = Math.min(1, Math.max(0, (TTL - age) / 0.75)), grow = Math.max(0, age - WIND); u.uA.value = age; u.uFade.value = die;
    if (age > WIND - 0.02) { for (var i = 0; i < vines.length; i++) { var v = vines[i], k = Math.min(1, Math.max(0, (grow - 0.02 - v.d) / 0.30)); k = k * k * (3 - 2 * k) * die; if (k > 0.002) { v.m.visible = true; v.m.scale.setScalar(Math.max(0.001, k)); } else if (v.m.visible) v.m.visible = false; } }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.07; var sT = dfxU.value, a6 = dfxRnd(age * 7) * 6.3, r6 = R * 0.45 * Math.sqrt(dfxRnd(age * 9)); dfxCardEmit(sp, p.x + Math.cos(a6) * r6, gy + 0.2 + dfxRnd(age * 11) * 2.0, p.z + Math.sin(a6) * r6, 0, 0.55, 0, sT, 0.8, 0.1, 0.028, 1.0, 0.62, 0.26, 0.7 * die, 0, 2.4, 0, 0.08, 0.6, 0.35, 1, 1); } };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

(function () {
  if (typeof vyxShear === "function") vyxShear = b6Wrap(vyxShear, b6VyseShear);
  if (typeof vyxArcRose === "function") vyxArcRose = b6Wrap(vyxArcRose, b6VyseArcRose);
  if (typeof vyxArcRoseFlash === "function") vyxArcRoseFlash = b6Wrap(vyxArcRoseFlash, b6VyseArcRoseFlash);
  if (typeof vyxRazorvine === "function") vyxRazorvine = b6Wrap(vyxRazorvine, b6VyseRazorvine);
  if (typeof vyxSteelGarden === "function") vyxSteelGarden = b6Wrap(vyxSteelGarden, b6VyseSteelGarden);
})();

// Wrap end() helpers so old call sites that call yoxEnd/isoxEnd/neoxEnd with a new dfx handle also clean up.
var b2YoxEnd0 = typeof yoxEnd === "function" ? yoxEnd : null;
yoxEnd = function (h) { if (h && h.fx && h.fx.__dfx) return dfxEnd(h); if (b2YoxEnd0 && b2YoxEnd0 !== yoxEnd) return b2YoxEnd0(h); if (!h || !h.fx) return; const fx = h.fx, i = yoxLive.indexOf(fx); if (i < 0) return; if (fx.dieable) { fx.ttl = Math.min(fx.ttl, fx.age + (fx.die || 0.4)); return; } yoxLive.splice(i, 1); try { fx.done(); } catch (e) {} };
var b2IsoxEnd0 = typeof isoxEnd === "function" ? isoxEnd : null;
isoxEnd = function (h) { if (h && h.fx && h.fx.__dfx) return dfxEnd(h); if (b2IsoxEnd0 && b2IsoxEnd0 !== isoxEnd) return b2IsoxEnd0(h); if (!h || !h.fx) return; const i = isoxLive.indexOf(h.fx); if (i >= 0) isoxLive.splice(i, 1); try { h.fx.done(); } catch (e) {} };
var b2NeoxEnd0 = typeof neoxEnd === "function" ? neoxEnd : null;
neoxEnd = function (h) { if (h && h.fx && h.fx.__dfx) return dfxEnd(h); if (b2NeoxEnd0 && b2NeoxEnd0 !== neoxEnd) return b2NeoxEnd0(h); if (!h || !h.fx) return; const i = neoxLive.indexOf(h.fx); if (i >= 0) neoxLive.splice(i, 1); try { h.fx.done(); } catch (e) {} };
var b2IsoxReset0 = typeof isoxReset === "function" ? isoxReset : null;
isoxReset = function () { if (b2IsoxReset0 && b2IsoxReset0 !== isoxReset) b2IsoxReset0(); else while (isoxLive.length) { const fx = isoxLive[0]; isoxLive.splice(0, 1); try { fx.done(); } catch (e) {} } dfxReset(); };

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
try { try { try { try { try { try { try { try { dfxWarmTex(); } catch (e) {} } catch (e) {} } catch (e) {} } catch (e) {} } catch (e) {} } catch (e) {} } catch (e) {} } catch (e) {}

// ---------- BATCH 7: Gekko / Breach look rebuilds + Tejo real FX ----------
// Gekko Mosh Pit helpers: thin flat puddle, low centre dome, small beads, thin splash tongues and tiny droplets.
function b7MoshTongueGeo() {
  return dfxGeom("b7_mosh_tongue", function () {
    var g = new THREE.BufferGeometry(), N = 6, pos = [], idx = [];
    for (var i = 0; i <= N; i++) { var t = i / N, hw = 0.5 * Math.pow(1 - t, 1.25) + 0.012, y = 0.02 + 0.92 * Math.sin(t * Math.PI * 0.68) * (0.5 + 0.5 * t); pos.push(-hw, y, t * 0.86, hw, y, t * 0.86); }
    for (var j = 0; j < N; j++) { var a = j * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
}
function b7MoshParts(grp, R, G, boom) {
  var T0 = dfxU.value;
  var SG = dfxGeom("b7_moshSph", function () { return new THREE.SphereGeometry(1, 28, 14); });
  var goo = dfxMeshMat(null, "norm", 0x6f9a2a, 0.95, false), goo2 = dfxMeshMat(null, "norm", 0x4a7418, 0.96, false), lime = dfxMeshMat(null, "norm", 0x95c43c, 0.94, false), hi = dfxMeshMat(null, "norm", 0xb4dc56, 0.94, false), shine = dfxMeshMat("magic5", "add", 0xd9f56a, 0.32, false);
  var puddles = [], domes = [], beads = [], tongues = [], drops = [], TG = b7MoshTongueGeo();
  for (var i = 0; i < 7; i++) {
    var a = i * 2.3999 + 0.35, rr = R * (0.15 + 0.24 * dfxRnd(i + 3));
    var sx = R * (i === 0 ? 0.70 : 0.36 + 0.20 * dfxRnd(i + 7)), sy = 0.016 + 0.010 * dfxRnd(i + 2), sz = R * (i === 0 ? 0.56 : 0.28 + 0.16 * dfxRnd(i + 11));
    var b = b5Mesh(grp, SG, i % 3 === 0 ? goo2 : (i % 2 ? goo : lime), sx, sy, sz, Math.cos(a) * rr, 0.016, Math.sin(a) * rr, 0, a, 0);
    b.renderOrder = 4; b.userData = { sx: sx, sy: sy, sz: sz }; puddles.push(b);
  }
  var dm = [b5Mesh(grp, SG, goo2, R * 0.45, 0.58, R * 0.41, 0, 0.02, 0), b5Mesh(grp, SG, goo, R * 0.34, 0.52, R * 0.31, R * 0.03, 0.05, -R * 0.02), b5Mesh(grp, SG, lime, R * 0.22, 0.42, R * 0.20, -R * 0.03, 0.14, 0), b5Mesh(grp, SG, hi, R * 0.13, 0.27, R * 0.12, -R * 0.05, 0.27, 0.02), b5Mesh(grp, SG, shine, R * 0.07, 0.13, R * 0.065, -R * 0.07, 0.40, 0.03)];
  for (var d = 0; d < dm.length; d++) { dm[d].renderOrder = 5; dm[d].userData = { sx: dm[d].scale.x, sy: dm[d].scale.y, sz: dm[d].scale.z }; domes.push(dm[d]); }
  for (var j = 0; j < 8; j++) { var ba = j * 1.9 + 0.8, br = R * (0.16 + 0.56 * dfxRnd(j + 4)), bs = 0.045 + 0.05 * dfxRnd(j + 7); var bd = b5Mesh(grp, SG, j % 3 === 0 ? lime : goo, bs, bs * 0.42, bs, Math.cos(ba) * br, 0.045, Math.sin(ba) * br); bd.renderOrder = 5; bd.userData = { s: bs, ph: dfxRnd(j + 11) * 6.3 }; beads.push(bd); }
  for (var k = 0; k < 9; k++) { var ta = (k / 9) * 6.3 + 0.25 + (dfxRnd(k + 2) - 0.5) * 0.30, r0 = R * (0.26 + 0.16 * dfxRnd(k + 4)), len = R * (0.18 + 0.14 * dfxRnd(k + 8)), wid = 0.28 + 0.24 * dfxRnd(k + 9), hgt = 0.30 + 0.26 * dfxRnd(k + 6);
    var tm = b5Mesh(grp, TG, k % 3 === 0 ? lime : (k % 2 ? goo : goo2), wid, hgt, len, Math.cos(ta) * r0, 0.028, Math.sin(ta) * r0, 0, Math.PI / 2 - ta, 0);
    tm.renderOrder = 5; tm.userData = { a: ta, r0: r0, len: len, wid: wid, hgt: hgt, sp: 0.30 + 0.32 * dfxRnd(k + 12), ph: dfxRnd(k + 14) * 6.3 }; tongues.push(tm); }
  var nd = boom ? 14 : 4;
  for (var m = 0; m < nd; m++) { var da = dfxRnd(m * 2.9 + 2) * 6.3, dr = R * (0.08 + 0.20 * dfxRnd(m + 5)), ds = 0.038 + 0.036 * dfxRnd(m + 7);
    var dm2 = b5Mesh(grp, SG, m % 3 === 0 ? shine : goo, ds, ds, ds, Math.cos(da) * dr, 0.10, Math.sin(da) * dr);
    dm2.renderOrder = 5; dm2.userData = { a: da, r0: dr, s: ds, vy: (boom ? 1.3 : 0.8) + 1.3 * dfxRnd(m + 10), sp: 1.0 + 1.5 * dfxRnd(m + 9) }; drops.push(dm2); }
  return { puddles: puddles, domes: domes, beads: beads, tongues: tongues, drops: drops };
}
// Gekko impact: flat goo puddle spreads out, low dome pops, thin tongues and tiny droplets.
function b7GekkoMoshBoom(p, r) { try {
  p = dfxPP(p); const R = r || 3.3, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, G = ifxGeos(), fx = dfxNew(1.15, p.x, gy + 0.25, p.z);
  const grp = new THREE.Group(); grp.position.set(p.x, gy, p.z); scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  const P = b7MoshParts(grp, R, G, true);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 20, false), sm = dfxLayer(fx, "smoke", "norm", "bill", 14, false), vp = dfxLayer(fx, "vapor2", "norm", "bill", 10, false), gw = dfxLayer(fx, "magic5", "add", "bill", 10, false), sp = dfxLayer(fx, "spark1", "add", "bill", 12, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, 1.0, R * 0.48, R * 1.05, 0.30, 0.44, 0.12, 0.50, 0.08, 0.68, 0, 0.3);
  // green-tinted mist only around the rim, never a big cloud over the dome
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.3 + 0.2, rr = R * (0.62 + 0.28 * dfxRnd(i + 4)), h = 0.28 + 0.35 * dfxRnd(i + 6);
    dfxCard(sm, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.55, 0.28, Math.sin(a) * 0.55, T0 + 0.05 + i * 0.008, 0.85, 0.55, 1.35, 0.46, 0.58, 0.20, 0.28, dfxRnd(i * 5) * 6.3, 0.4, 0.4, 0.14, 0.7, 0.3, 1, 1); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.3 + 0.6, rr = R * (0.40 + 0.3 * dfxRnd(i + 3));
    dfxCard(vp, p.x + Math.cos(a) * rr, gy + 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.4, 0.3, Math.sin(a) * 0.4, T0 + 0.04 + i * 0.008, 0.7, 0.5, 1.15, 0.52, 0.76, 0.22, 0.34, dfxRnd(i * 7) * 6.3, 0.5, 0.5, 0.14, 0.68, 0.3, 1, 1); }
  for (let i = 0; i < 3; i++) { const a = dfxRnd(i * 4.1 + 3) * 6.3, rr = R * (0.45 + 0.35 * dfxRnd(i + 5));
    dfxCard(gw, p.x + Math.cos(a) * rr, gy + 0.18, p.z + Math.sin(a) * rr, Math.cos(a) * 0.25, 0.36, Math.sin(a) * 0.25, T0 + 0.03 + i * 0.01, 0.5, 0.28, 0.8, 0.55, 0.78, 0.20, 0.18, 0, 0.8, 0, 0.1, 0.55, 0.3, 1, 1); }
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 5.3 + 1) * 6.3, rr = R * (0.25 + 0.4 * dfxRnd(i + 2));
    dfxCard(sp, p.x + Math.cos(a) * rr, gy + 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.6, 1.2 + 1.0 * dfxRnd(i + 4), Math.sin(a) * 0.6, T0 + 0.03 + i * 0.008, 0.55, 0.10, 0.03, 0.72, 0.95, 0.28, 0.75, 0, 2.6, 4, 0.05, 0.45, 0.45, 1, 1); }
  fx.tick = function (dt, age) {
    const k = Math.min(1, age / 0.30), fade = age < 0.05 ? age / 0.05 : Math.max(0, 1 - Math.max(0, (age - 0.62) / 0.53)), s = dfxU.value, vis = fade > 0.02;
    grp.visible = vis; if (!vis) return;
    const grow = 0.45 + 0.60 * (1 - Math.pow(1 - k, 2));
    for (let i = 0; i < P.puddles.length; i++) { const b = P.puddles[i], u = b.userData; b.scale.set(u.sx * grow, u.sy * (0.6 + 0.4 * fade), u.sz * grow); }
    const dp = age < 0.18 ? 0.35 + 0.65 * Math.min(1, age / 0.10) : Math.max(0.08, 1 - 0.55 * Math.min(1, (age - 0.18) / 0.55));
    for (let i = 0; i < P.domes.length; i++) { const b = P.domes[i], u = b.userData; b.scale.set(u.sx * (0.72 + 0.28 * dp), u.sy * dp * Math.max(0.05, fade), u.sz * (0.72 + 0.28 * dp)); b.position.y = [0.02, 0.05, 0.14, 0.27, 0.40][i] * dp; }
    for (let i = 0; i < P.beads.length; i++) { const b = P.beads[i], u = b.userData, kk = 0.86 + 0.14 * Math.sin(age * 3 + u.ph); b.scale.set(u.s * kk, u.s * 0.42 * kk, u.s * kk); }
    for (let i = 0; i < P.tongues.length; i++) { const b = P.tongues[i], u = b.userData, dist = u.r0 + u.sp * age * (1 - 0.30 * k);
      b.position.set(Math.cos(u.a) * dist, 0.026, Math.sin(u.a) * dist); b.rotation.y = Math.PI / 2 - u.a + 0.08 * Math.sin(age * 6 + u.ph); b.scale.set(u.wid * (0.7 + 0.35 * Math.min(1, age / 0.18)), Math.max(0.05, u.hgt * (0.75 + 0.45 * Math.sin(Math.min(1, age / 0.55) * Math.PI)) * fade), u.len * (0.62 + 0.5 * Math.min(1, age / 0.24))); }
    for (let i = 0; i < P.drops.length; i++) { const b = P.drops[i], u = b.userData, yy = 0.09 + u.vy * age - 5.6 * age * age; if (yy < 0.04 || age > 0.6) { b.visible = false; continue; } const sc = u.s * (1 - 0.28 * k) * fade; b.visible = sc > 0.003; b.position.set(Math.cos(u.a) * (u.r0 + u.sp * age), yy, Math.sin(u.a) * (u.r0 + u.sp * age)); b.scale.set(sc, sc * 1.1, sc); }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Breach Aftershock scorch and crack decal: dark charred ground with jagged fissures, normal blending (no glow disc).
function b7AfterCrackMat() {
  var m = dfxMatCache["b7AfterCrackMat"]; if (m) return m;
  var cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
  var c = cv.getContext("2d");
  // irregular dark scorch blotches
  for (var i = 0; i < 18; i++) {
    var a = i * 2.399 + 0.4, r = 14 + ((i * 37) % 62), x = 128 + Math.cos(a) * r * 0.55, y = 128 + Math.sin(a) * r * 0.48, rr = 26 + ((i * 23) % 34);
    var gr = c.createRadialGradient(x, y, 2, x, y, rr);
    gr.addColorStop(0, "rgba(10,6,4,0.44)"); gr.addColorStop(0.65, "rgba(16,9,6,0.24)"); gr.addColorStop(1, "rgba(16,9,6,0)");
    c.fillStyle = gr; c.beginPath(); c.ellipse(x, y, rr * (0.85 + (i % 5) * 0.12), rr * (0.55 + (i % 3) * 0.16), a, 0, Math.PI * 2); c.fill();
  }
  var cg = c.createRadialGradient(128, 128, 4, 128, 128, 72);
  cg.addColorStop(0, "rgba(8,5,4,0.72)"); cg.addColorStop(0.55, "rgba(15,9,6,0.42)"); cg.addColorStop(1, "rgba(15,9,6,0)");
  c.fillStyle = cg; c.beginPath(); c.ellipse(128, 128, 76, 64, 0.3, 0, Math.PI * 2); c.fill();
  // jagged branching cracks; dark fissures with faint hot inner edges
  function crack(ang, len, w, seed, hot) {
    var x = 128 + Math.cos(ang) * 5, y = 128 + Math.sin(ang) * 5;
    c.lineCap = "round"; c.lineJoin = "round";
    for (var q = 0; q < 5; q++) {
      var aa = ang + ((((seed * 17 + q * 29) % 13) - 6) * 0.065), step = len * (0.22 + 0.035 * ((seed + q * 7) % 5));
      var nx = x + Math.cos(aa) * step, ny = y + Math.sin(aa) * step;
      c.strokeStyle = "rgba(5,3,2,0.96)"; c.lineWidth = w * (1 - q * 0.13);
      c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke();
      if (hot && q < 2) { c.strokeStyle = "rgba(255,112,36,0.58)"; c.lineWidth = Math.max(0.8, w * 0.28); c.beginPath(); c.moveTo(x, y); c.lineTo((x + nx) * 0.5, (y + ny) * 0.5); c.stroke(); }
      if (q === 1 || q === 3) { var ba = aa + ((seed + q) % 2 ? 0.8 : -0.8); c.strokeStyle = "rgba(5,3,2,0.9)"; c.lineWidth = Math.max(1, w * 0.55);
        c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx + Math.cos(ba) * len * 0.18, ny + Math.sin(ba) * len * 0.18); c.stroke(); }
      x = nx; y = ny;
    }
  }
  for (var k = 0; k < 9; k++) crack(k / 9 * 6.283 + 0.18 + ((k * 7) % 5) * 0.07, 52 + ((k * 19) % 34), 3.6 - (k % 3) * 0.6, k + 1, k % 2 === 0);
  var tex = new THREE.CanvasTexture(cv); tex.needsUpdate = true;
  m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
  m.userData.dfxShared = 1; dfxMatCache["b7AfterCrackMat"] = m; return m;
}
// Breach Aftershock: narrow player-width line of forward-moving ground bursts with short bright flame front, cracks and dust.
function b7AfterBoom(x, y, z, yaw) { try {
  const X = x, Z = z, gy = dfxGY(X, Z, Number.isFinite(y) ? y - 1 : 0), Y = yaw || 0, T0 = dfxU.value, cY = Math.cos(Y), sY = Math.sin(Y);
  const root = new THREE.Group(); root.position.set(X, gy, Z); root.rotation.y = Y; scene.add(root);
  const fx = dfxNew(1.5, X, gy + 0.7, Z); fx.objs.push(root); fx.centerObj = root;
  const fire = dfxLayer(fx, "vapor2", "add", "bill", 120, false), core = dfxLayer(fx, "vapor2", "add", "bill", 54, false), smoke = dfxLayer(fx, "smoke", "norm", "bill", 50, false), dust = dfxLayer(fx, "vapor3", "norm", "bill", 36, false), sp = dfxLayer(fx, "spark1", "add", "bill", 30, false);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 12, false);
  const crackG = dfxGeom("b7AfterCrack", function () { return new THREE.PlaneGeometry(1.9, 1.75); });
  const bursts = [];
  function wall(lx, lz) { return { x: X + lx * cY + lz * sY, z: Z - lx * sY + lz * cY }; }
  for (let k = 0; k < 3; k++) {
    const lz = 0.25 + k * 1.95, b = T0 + k * 0.25;
    const site = new THREE.Group(); site.position.set(0, 0, lz); root.add(site);
    site.visible = false;
    const crack = new THREE.Mesh(crackG, b7AfterCrackMat());
    crack.rotation.x = -Math.PI / 2; crack.position.set((dfxRnd(k * 3 + 1) - 0.5) * 0.16, 0.052, lz + (dfxRnd(k * 5 + 3) - 0.5) * 0.12); crack.renderOrder = 3; crack.raycast = function () {}; root.add(crack);
    bursts.push({ site: site, t0: k * 0.25, lz: lz, crack: crack });
    // irregular narrow flame front: soft flame cards, widest 1.0 m (player width), no triangle
    for (let j = 0; j < 11; j++) {
      const lx = (j / 10 - 0.5) * 0.80 + (dfxRnd(k * 13 + j + 1) - 0.5) * 0.10, lzz = lz + (dfxRnd(k * 5 + j + 7) - 0.5) * 0.38;
      const q = wall(lx, lzz), h = 0.26 + 0.38 * dfxRnd(k * 7 + j + 3), hotj = j === 4 || j === 5 || j === 6;
      const w = hotj ? 0.32 + 0.12 * dfxRnd(j + k + 4) : 0.40 + 0.18 * dfxRnd(j + k + 6), hh = hotj ? 0.88 + 0.30 * dfxRnd(j + k + 9) : 0.72 + 0.32 * dfxRnd(j + k + 2);
      dfxCard(fire, q.x, gy + h + hh * 0.20, q.z, (dfxRnd(j + k) - 0.5) * 0.16, 0.55 + 0.30 * dfxRnd(j + k + 5), (dfxRnd(j * 3 + k) - 0.5) * 0.16, b + 0.005 + j * 0.004, 0.54 + 0.10 * dfxRnd(k + j + 8), w, hh, 1.0, hotj ? 0.80 : 0.56 + 0.12 * dfxRnd(j + k + 11), hotj ? 0.34 : 0.16 + 0.06 * dfxRnd(k + j + 12), 0.82, (dfxRnd(j * 5 + k) * 0.5 - 0.25), 1.2, 2.2, 0.04, 0.78, 0.22, 1, 1, 9, dfxRnd(j * 3 + k) * 4);
    }
    // bright white-hot core flames (soft cards, no lens bars)
    for (let j = 0; j < 4; j++) {
      const lx = (j - 1.5) * 0.16 + (dfxRnd(k * 7 + j + 2) - 0.5) * 0.10, q = wall(lx, lz + 0.06 + (j % 2) * 0.05);
      dfxCard(core, q.x, gy + 0.44 + 0.13 * j, q.z, 0, 0.40, 0, b + 0.01 + j * 0.006, 0.38, 0.32 + 0.05 * j, 0.62 + 0.10 * j, 1.0, 0.92, 0.66, 0.68, 0, 1.5, 0, 0.04, 0.40, 0.45, 1, 1);
    }
    const qc = wall(0, lz);
    dfxGroundAdd(gd, qc.x, gy + 0.045, qc.z, b, 0.95, 0.55, 0.95, 0.16, 0.10, 0.06, 0.62, 0.08, 0.68, 0, 0);
    // dust and dark smoke close around the narrow line
    for (let j = 0; j < 9; j++) {
      const lx = (dfxRnd(k * 9 + j + 3) - 0.5) * 1.45, lzz = lz + (dfxRnd(k * 5 + j + 6) - 0.5) * 0.75, q = wall(lx, lzz), h = 0.30 + 0.42 * dfxRnd(k + j + 7);
      dfxCard(j % 2 ? smoke : dust, q.x, gy + h, q.z, (dfxRnd(j + k + 2) - 0.5) * 0.28, 0.45 + 0.35 * dfxRnd(j + k + 5), (dfxRnd(j * 3 + k) - 0.5) * 0.28, b + 0.08 + j * 0.012, 0.70 + 0.25 * dfxRnd(k + j + 2), 0.55 + 0.25 * dfxRnd(j + 4), 1.0 + 0.5 * dfxRnd(k + j + 6), j % 2 ? 0.30 : 0.46, j % 2 ? 0.26 : 0.40, j % 2 ? 0.22 : 0.32, j % 2 ? 0.34 : 0.32, dfxRnd(j * 7 + k) * 6.3, 0.5, 0.4, 0.14, 0.7, 0.28, 1, 1);
    }
    for (let j = 0; j < 6; j++) {
      const lx = (dfxRnd(k * 3 + j + 8) - 0.5) * 0.9, lzz = lz + (dfxRnd(k * 2 + j + 9) - 0.5) * 0.35, q = wall(lx, lzz);
      dfxCard(sp, q.x, gy + 0.28 + 0.45 * dfxRnd(j + k + 2), q.z, (dfxRnd(j + k + 1) - 0.5) * 0.7, 1.4 + 1.2 * dfxRnd(j + k + 3), (dfxRnd(j * 3 + k + 1) - 0.5) * 0.7, b + 0.03 + j * 0.008, 0.5, 0.11, 0.03, 0.92, 0.78, 0.30, 0.85, 0, 2.8, 5, 0.05, 0.45, 0.45, 1, 1);
    }
  }
  fx.tick = function (dt, age) {
    for (let k = 0; k < bursts.length; k++) {
      const b = bursts[k], a = age - b.t0, grp = b.site;
      if (a < 0 || a > 0.95) { grp.visible = false; }
      else {
        grp.visible = true;
        const grow = Math.min(1, a / 0.08), g = 1 - Math.pow(1 - grow, 2), die = Math.max(0, 1 - Math.max(0, (a - 0.30) / 0.62));
        grp.scale.set(0.74 + 0.30 * Math.min(1, a / 0.24), Math.max(0.04, g * die), 0.80 + 0.22 * Math.min(1, a / 0.24));
      }
      if (b.crack) {
        const cv = a >= 0 && a < 1.35; b.crack.visible = cv;
        if (cv) { const cg = 0.58 + 0.42 * Math.min(1, a / 0.16); b.crack.scale.set(cg, cg, 1); }
      }
    }
  };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Tejo blast helper: hard brief flash, hot core and flame burst; no floor ring.
function b7BlastCreate(fx, G, x, gy, z, R, t0, opts) {
  const o = opts || {}, grp = new THREE.Group(); grp.position.set(x, gy, z); scene.add(grp); fx.objs.push(grp);
  const sphG = dfxGeom("b7_blast_sph", function () { return new THREE.SphereGeometry(1, 24, 16); });
  const mkMat = function (col, op) { return new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }); };
  const coreM = mkMat(0xffd27a, 0.88), core = b5Mesh(grp, sphG, coreM, 0.1, 0.1, 0.1, 0, R * 0.16, 0); core.renderOrder = 7;
  let fm = null, flash = null;
  try {
    var flTex = dfxMatCache["b7flashTex"];
    if (!flTex) {
      var fcv = document.createElement("canvas"); fcv.width = 128; fcv.height = 128;
      var fcx = fcv.getContext("2d"), gr = fcx.createRadialGradient(64, 64, 0, 64, 64, 11);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,248,224,0.85)"); gr.addColorStop(1, "rgba(255,235,190,0)");
      fcx.fillStyle = gr; fcx.fillRect(0, 0, 128, 128);
      fcx.globalCompositeOperation = "lighter"; fcx.fillStyle = "rgba(255,248,226,0.88)";
      fcx.beginPath(); fcx.moveTo(2, 64); fcx.lineTo(64, 60); fcx.lineTo(126, 64); fcx.lineTo(64, 68); fcx.closePath(); fcx.fill();
      fcx.beginPath(); fcx.moveTo(64, 2); fcx.lineTo(60, 64); fcx.lineTo(64, 126); fcx.lineTo(68, 64); fcx.closePath(); fcx.fill();
      flTex = new THREE.CanvasTexture(fcv); dfxMatCache["b7flashTex"] = flTex;
    }
    fm = new THREE.SpriteMaterial({ map: flTex, color: o.flashColor || 0xfff2cc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
    flash = new THREE.Sprite(fm); flash.position.set(0, o.flashY || 1.0, 0); flash.scale.set(1, 1, 1); flash.renderOrder = 10; grp.add(flash);
  } catch (e) {}
  fx.doneFns = fx.doneFns || []; fx.doneFns.push(function () { try { coreM.dispose(); if (fm) fm.dispose(); } catch (e) {} });
  return { grp: grp, R: R, t0: t0, core: core, flash: flash, fm: fm };
}
function b7BlastTick(bl, age) {
  if (!bl) return;
  const a = age - bl.t0;
  if (a < 0 || a > 1.45) { bl.grp.visible = false; return; }
  bl.grp.visible = true;
  const R = bl.R, fd = Math.max(0, 1 - a / 0.20), hard = a < 0.028 ? 1 : Math.pow(fd, 1.8);
  if (bl.flash && bl.fm) { bl.fm.opacity = Math.min(1, hard * 1.45); const fs = R * (0.46 + 0.28 * Math.min(1, a / 0.06)); bl.flash.scale.set(fs, fs * 0.86, 1); }
  const kc = Math.min(1, a / 0.24), cr = R * (0.040 + 0.030 * Math.min(1, a / 0.045)) * Math.max(0.05, 1 - 0.55 * kc);
  bl.core.scale.set(cr, cr * 0.9, cr); bl.core.material.opacity = 0.88 * Math.pow(Math.max(0, 1 - kc), 1.4); bl.core.visible = kc < 1;
}

// Tejo: Special Delivery concussive blast - hard flash, fire core, flame tongues, sparks and dust thrown outward; no ring.
function tjxSpecialDeliveryBoom(p) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, R = 5.0, G = ifxGeos(), fx = dfxNew(1.35, p.x, gy + 1.2, p.z);
  const bl = b7BlastCreate(fx, G, p.x, gy, p.z, R, 0, { flashY: 1.25 });
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 4, false), fire = dfxLayer(fx, "vapor2", "add", "bill", 40, false), sp = dfxLayer(fx, "spark1", "add", "bill", 26, false), smoke = dfxLayer(fx, "smoke", "norm", "bill", 18, false), dust = dfxLayer(fx, "vapor3", "norm", "bill", 10, false);
  dfxGroundAdd(gd, p.x, gy + 0.045, p.z, T0, 1.15, 0.75, R * 0.62, 0.12, 0.09, 0.06, 0.54, 0.08, 0.7, 0, 0);
  // central turbulent fireball (irregular bright flame mass, not a ball)
  for (let i = 0; i < 10; i++) { const a = dfxRnd(i * 1.7 + 2) * 6.3, rr = 0.05 + 0.40 * dfxRnd(i + 4), h = 0.55 + 0.50 * dfxRnd(i * 1.3 + 5);
    dfxCard(fire, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.9, 0.55 + 0.35 * dfxRnd(i + 3), Math.sin(a) * 0.9, T0 + 0.004 + i * 0.003, 0.26 + 0.06 * dfxRnd(i + 7), 0.95 + 0.40 * dfxRnd(i + 6), 1.05 + 0.45 * dfxRnd(i + 9), 1.0, 0.80 + 0.18 * dfxRnd(i + 2), 0.42 + 0.18 * dfxRnd(i + 8), 0.92, a, 1.6, 2.4, 0.04, 0.80, 0.25, 1, 1, 9, dfxRnd(i * 3) * 4); }
  // hot fire flare around the blast core, bright first
  for (let i = 0; i < 28; i++) { const a = dfxRnd(i * 2.3 + 1) * 6.3, rr = 0.35 + 1.55 * dfxRnd(i + 3), h = 0.32 + 1.35 * dfxRnd(i * 1.7 + 4), hot = i < 18;
    dfxCard(fire, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 1.8, 0.45 + 0.55 * dfxRnd(i + 5), Math.sin(a) * 1.8, T0 + 0.008 + i * 0.003, 0.30 + 0.12 * dfxRnd(i + 6), 0.72 + 0.25 * dfxRnd(i + 8), 1.15 + 0.50 * dfxRnd(i + 7), 1.0, hot ? 0.78 + 0.2 * dfxRnd(i + 2) : 0.50, hot ? 0.38 + 0.16 * dfxRnd(i + 4) : 0.12, 0.90, a, 1.7, 2.6, 0.04, 0.80, 0.25, 1, 1, 9, dfxRnd(i * 3) * 4); }
  for (let i = 0; i < 20; i++) { const a = dfxRnd(i * 4.1 + 3) * 6.3, rr = 0.2 + 0.55 * dfxRnd(i + 7), h = 0.3 + 0.7 * dfxRnd(i + 8);
    dfxCard(sp, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * (2.6 + 1.8 * dfxRnd(i + 9)), 1.1 + 1.5 * dfxRnd(i + 10), Math.sin(a) * (2.6 + 1.8 * dfxRnd(i + 9)), T0 + 0.02 + i * 0.003, 0.55 + 0.2 * dfxRnd(i + 11), 0.30, 0.05, 1.0, 0.84, 0.38, 0.85, 0, 3.0, 5.5, 0.05, 0.45, 0.45, 1, 1); }
  // smoke and dust only in a ring around the blast, born slightly later
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.3 + 0.22 + (dfxRnd(i + 2) - 0.5) * 0.25, rr = 1.8 + 2.0 * dfxRnd(i + 4), h = 0.35 + 0.75 * dfxRnd(i + 6);
    dfxCard(i % 4 === 0 ? dust : smoke, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.92, 0.35 + 0.2 * dfxRnd(i + 8), Math.sin(a) * 0.92, T0 + 0.11 + i * 0.008, 0.9 + 0.25 * dfxRnd(i + 9), 0.85, 1.95, i % 4 === 0 ? 0.54 : 0.30, i % 4 === 0 ? 0.46 : 0.26, i % 4 === 0 ? 0.36 : 0.21, 0.30, dfxRnd(i * 5) * 6.3, 0.5, 0.5, 0.14, 0.72, 0.28, 1, 1, 9, dfxRnd(i * 3) * 4); }
  fx.tick = function (dt, age) { b7BlastTick(bl, age); };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Tejo: Guided Salvo missile streaks and bright concussive impact pulses (3 pulses, 0.8 s apart).
function tjxGuidedSalvo(pts) { try {
  if (!pts || pts.length < 2) return null; const out = [];
  let delay = 1.25, gap = 0.8, pulses = 3;
  try { const S = A18C.salvo; if (S) { delay = Math.hypot(pts[0] - player.x, pts[1] - player.z) / (S.fly || 30) + (S.wind || 1.25); gap = S.gap || 0.8; pulses = S.pulses || 3; } } catch (e) {}
  for (let i = 0; i + 1 < pts.length && i < 4; i += 2) {
    const x = pts[i], z = pts[i + 1], gy = dfxGY(x, z, 3), T0 = dfxU.value, G = ifxGeos(), TTL = delay + (pulses - 1) * gap + 1.35;
    const fx = dfxNew(TTL, x, gy + 1.0, z);
    const beam = dfxBeamLayer(fx, "trace1", "add", 8, false), fire = dfxLayer(fx, "vapor2", "add", "bill", 3 * 16, false), sp = dfxLayer(fx, "spark1", "add", "bill", 3 * 12, false), smoke = dfxLayer(fx, "smoke", "norm", "bill", 3 * 8, false), dust = dfxLayer(fx, "vapor3", "norm", "bill", 3 * 5, false), gd = dfxLayer(fx, "vapor3", "norm", "ground", 5, false);
    const blasts = [];
    for (let k = 0; k < pulses; k++) {
      const bs = T0 + delay + k * gap;
      // hot missile streak arriving just before each pulse
      dfxBeamAdd(beam, x - 0.45, gy + 20, z - 0.35, x, gy + 0.22, z, bs - 0.48, 0.62, 1.9, 1.0, 1.0, 0.62, 0.18, 1, 0, 0, 0.10, 1.0);
      dfxBeamAdd(beam, x - 0.22, gy + 20, z - 0.18, x, gy + 0.22, z, bs - 0.46, 0.60, 0.85, 0.95, 1.0, 0.93, 0.66, 1, 0, 0, 0.08, 1.0);
      const bl = b7BlastCreate(fx, G, x, gy, z, 3.6, delay + k * gap, { flashY: 1.0 }); blasts.push(bl);
      dfxGroundAdd(gd, x, gy + 0.045, z, bs, 1.0, 0.55, 2.35, 0.12, 0.09, 0.06, 0.48, 0.08, 0.66, 0, 0);
      for (let j = 0; j < 6; j++) { const a = dfxRnd(j * 1.9 + i * 5 + k * 4 + 2) * 6.3, rr = 0.04 + 0.34 * dfxRnd(j + 4 + k), h = 0.48 + 0.42 * dfxRnd(j * 1.3 + 5 + k);
        dfxCard(fire, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.8, 0.5 + 0.3 * dfxRnd(j + 3 + k), Math.sin(a) * 0.8, bs + 0.004 + j * 0.003, 0.25 + 0.06 * dfxRnd(j + 7 + k), 0.82 + 0.30 * dfxRnd(j + 6 + k), 0.92 + 0.35 * dfxRnd(j + 9 + k), 1.0, 0.80 + 0.16 * dfxRnd(j + 2 + k), 0.40 + 0.16 * dfxRnd(j + 8 + k), 0.90, a, 1.6, 2.4, 0.04, 0.80, 0.25, 1, 1, 9, dfxRnd(j * 3 + k) * 4); }
      for (let j = 0; j < 12; j++) { const a = dfxRnd(j * 2.7 + i * 5 + k * 3 + 1) * 6.3, rr = 0.22 + 1.15 * dfxRnd(j + 3 + k), h = 0.22 + 1.0 * dfxRnd(j * 1.7 + 4 + k), hot = j < 7;
        dfxCard(fire, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 1.55, 0.4 + 0.55 * dfxRnd(j + 5 + k), Math.sin(a) * 1.55, bs + 0.008 + j * 0.003, 0.28 + 0.12 * dfxRnd(j + 6 + k), 0.52, 1.15, 1.0, hot ? 0.75 + 0.2 * dfxRnd(j + 2) : 0.46, hot ? 0.32 + 0.12 * dfxRnd(j + 4) : 0.10, 0.88, a, 1.8, 2.5, 0.04, 0.80, 0.25, 1, 1, 9, dfxRnd(j * 3 + k) * 4); }
      for (let j = 0; j < 9; j++) { const a = dfxRnd(j * 4.1 + i * 3 + k * 5 + 3) * 6.3, rr = 0.16 + 0.42 * dfxRnd(j + 7 + k), h = 0.24 + 0.55 * dfxRnd(j + 8 + k);
        dfxCard(sp, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * (2.4 + 1.5 * dfxRnd(j + 9 + k)), 1.0 + 1.4 * dfxRnd(j + 10 + k), Math.sin(a) * (2.4 + 1.5 * dfxRnd(j + 9 + k)), bs + 0.02 + j * 0.003, 0.5 + 0.18 * dfxRnd(j + 11 + k), 0.28, 0.05, 1.0, 0.84, 0.38, 0.85, 0, 3.0, 5.5, 0.05, 0.45, 0.45, 1, 1); }
      for (let j = 0; j < 7; j++) { const a = (j / 7) * 6.3 + 0.4 + k * 0.5, rr = 1.35 + 1.45 * dfxRnd(j + 4 + k * 3), h = 0.28 + 0.55 * dfxRnd(j + 6 + k);
        dfxCard(j % 3 === 0 ? dust : smoke, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.85, 0.3 + 0.18 * dfxRnd(j + 8 + k), Math.sin(a) * 0.85, bs + 0.11 + j * 0.009, 0.82 + 0.2 * dfxRnd(j + 9 + k), 0.70, 1.55, j % 3 === 0 ? 0.50 : 0.28, j % 3 === 0 ? 0.44 : 0.25, j % 3 === 0 ? 0.35 : 0.20, 0.28, dfxRnd(j * 5 + k) * 6.3, 0.5, 0.45, 0.14, 0.72, 0.28, 1, 1, 9, dfxRnd(j * 3 + k) * 4); }
    }
    fx.tick = function (dt, age) { for (let j = 0; j < blasts.length; j++) b7BlastTick(blasts[j], age); };
    out.push(dfxHandle(fx));
  }
  return out[0] || null;
} catch (e) { dfxErr(e); return null; } }

// Tejo: Stealth Drone scan pulse.
function tjxDroneScan(p, r) { try {
  p = dfxPP(p); const R = r || 16, gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, h = Math.max(1.2, p.y - gy + 0.6), fx = dfxNew(1.3, p.x, gy + 0.8, p.z);
  const coneG = new THREE.CylinderGeometry(0.12, R * 0.55, h, 24, 1, true); const cone = new THREE.Mesh(coneG, dfxMeshMat("vapor3", "add", 0x3fd0c0, 0.16, false)); cone.position.set(p.x, gy + h / 2, p.z); cone.material.side = THREE.DoubleSide; scene.add(cone); fx.objs.push(cone); fx.doneFns = [function () { try { coneG.dispose(); } catch (e) {} }];
  // Real pulse: thin teal ring expands from the drone to 16 m over 0.7 s (no flat filled disc or static ring).
  const pulse = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x3fd0c0, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); pulse.rotation.x = -Math.PI / 2; pulse.position.set(p.x, gy + 0.06, p.z); pulse.scale.setScalar(0.1); pulse.raycast = () => {}; scene.add(pulse); fx.objs.push(pulse); fx.doneFns.push(function () { try { pulse.material.dispose(); } catch (e) {} });
  const beam = dfxBeamLayer(fx, "trace1", "add", 4, false), sp = dfxLayer(fx, "spark1", "add", "bill", 18, false);
  dfxBeamAdd(beam, p.x, p.y, p.z, p.x, gy + 0.2, p.z, T0 + 0.02, 0.5, 0.35, 0.7, 0.3, 0.9, 0.9, 1, 0, 0, 0.05, 0.9);
  for (let i = 0; i < 18; i++) { const a = dfxRnd(i * 2.9 + 1) * 6.3, rr = 0.4 + dfxRnd(i + 3) * R * 0.8, hh = 0.2 + dfxRnd(i + 5) * 1.6; dfxCard(sp, p.x + Math.cos(a) * rr, gy + hh, p.z + Math.sin(a) * rr, Math.cos(a) * 0.4, 0.8 + dfxRnd(i + 6) * 1.2, Math.sin(a) * 0.4, T0 + 0.05 + i * 0.01, 0.6, 0.1, 0.04, 0.4, 0.95, 0.95, 0.7, 0, 2.0, 3, 0.05, 0.45, 0.45, 1, 1); }
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.7); pulse.scale.setScalar(Math.max(0.1, R * (1 - (1 - k) * (1 - k)))); pulse.material.opacity = 0.85 * (1 - k) * (1 - k); pulse.visible = k < 1; };
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Tejo: Armageddon wave of explosions along the chosen line.
function tjxArmageddonStart(p, d) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, dx = d && d.x ? d.x : 0, dz = d && d.z ? d.z : 1, fx = dfxNew(4.2, p.x + dx * 16, gy + 1, p.z + dz * 16);
  const gd = dfxLayer(fx, "vapor3", "norm", "ground", 40, false), gl = dfxLayer(fx, "magic5", "add", "ground", 28, false), fire = dfxLayer(fx, "vapor2", "add", "bill", 60, false), smoke = dfxLayer(fx, "smoke", "norm", "bill", 40, false), sp = dfxLayer(fx, "spark1", "add", "bill", 40, false);
  for (let i = 0; i < 20; i++) { const f = i * 1.6, x = p.x + dx * f, z = p.z + dz * f, b = T0 + i * 0.12; dfxGroundAdd(gd, x, gy + 0.045, z, b, 1.0, 0.6, 3.2, 0.4, 0.2, 0.06, 0.55, 0.1, 0.6, 0, 0); dfxGroundAdd(gl, x, gy + 0.052, z, b, 0.9, 0.4, 2.8, 0.9, 0.5, 0.12, 0.3, 0.1, 0.5, 0, 0);
    for (let j = 0; j < 3; j++) { const a = dfxRnd(i * 7 + j * 3 + 1) * 6.3, rr = 0.3 + dfxRnd(i + j + 3) * 1.8, h = 0.3 + dfxRnd(i * 1.7 + j + 4) * 2.0; dfxCard(fire, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.4, 0.4, Math.sin(a) * 0.4, b + 0.02 + j * 0.01, 0.7, 0.7, 1.8, 0.95, 0.42, 0.1, 0.65, dfxRnd(j * 5 + i) * 6.3, 0.5, 1.0, 0.08, 0.7, 0.2, 1, 1, 9, dfxRnd(j * 3) * 4); }
    if (i % 2 === 0) dfxCard(smoke, x, gy + 1.6, z, 0, 0.4, 0, b + 0.05, 0.9, 1.0, 2.2, 0.2, 0.16, 0.1, 0.5, dfxRnd(i * 7) * 6.3, 0.4, 0, 0.12, 0.7, 0.2, 1, 1, 9, dfxRnd(i * 3) * 4);
    for (let j = 0; j < 2; j++) { const a = dfxRnd(i * 5 + j + 2) * 6.3, rr = 0.2 + dfxRnd(i + j + 5) * 1.4; dfxCard(sp, x + Math.cos(a) * rr, gy + 0.4 + dfxRnd(i + j + 6) * 1.2, z + Math.sin(a) * rr, Math.cos(a) * 0.7, 1.8 + dfxRnd(i + j + 7) * 1.6, Math.sin(a) * 0.7, b + 0.03, 0.55, 0.12, 0.04, 0.8, 0.95, 0.3, 0.85, 0, 3.0, 6, 0.05, 0.45, 0.45, 1, 1); } }
  return dfxHandle(fx);
} catch (e) { dfxErr(e); return null; } }

// Wire the new looks into the existing call sites without changing mechanics.
try {
  if (typeof gkxMoshBoom === "function") gkxMoshBoom = b7GekkoMoshBoom;
  if (typeof a18AfterBoom === "function") a18AfterBoom = b7AfterBoom;
  var oldImp = typeof a18Imp === "function" ? a18Imp : null;
  if (oldImp) a18Imp = function (name, p, vol) { try { if (name === "Tejo_SpecialDelivery_pop") tjxSpecialDeliveryBoom(p); else if (name === "Tejo_Drone_pop") tjxDroneScan(p); } catch (e) {} return oldImp.apply(this, arguments); };
  var oldSalvo = typeof a18Salvo === "function" ? a18Salvo : null;
  if (oldSalvo) a18Salvo = function (p) { try { if (p) tjxGuidedSalvo([p.x, p.z]); } catch (e) {} return oldSalvo.apply(this, arguments); };
  var oldFx = typeof a18Fx === "function" ? a18Fx : null;
  if (oldFx) a18Fx = function (e) { try { if (e && e.kind === "armag" && e.p && e.d) tjxArmageddonStart(e.p, e.d); if (e && e.kind === "sdpop") { if (e.dome) e.dome.visible = false; if (e.smoke) { e.smoke.visible = false; if (e.smoke.material) e.smoke.material.opacity = 0; } } } catch (er) {} return oldFx.apply(this, arguments); };
} catch (e) { try { window.__b7err = String(e && e.stack || e); } catch (e2) {} }
// explicit rebinds: function declarations can be block-scoped in some builds
try { gkxMoshBoom = b7GekkoMoshBoom; } catch (e) {}
try { a18AfterBoom = b7AfterBoom; } catch (e) {}
