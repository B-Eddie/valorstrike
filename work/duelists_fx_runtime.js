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
  trace1: { f: "trace1.png", gx: 1, gy: 1, frames: 1 }, slash4: { f: "slash4.png", gx: 1, gy: 1, frames: 1 }, scorch1: { f: "scorch1.png", gx: 1, gy: 1, frames: 1 }
};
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
function jfxKunai() { const grp = new THREE.Group(); const blade = new THREE.Mesh(dfxKunaiGeoNew(), dfxSolid(0xdcecff)); blade.position.y = 0.08; blade.raycast = function () {}; const grip = new THREE.Mesh(dfxGeom("plane1", function () { return new THREE.PlaneGeometry(1, 1); }), dfxSolid(0x22303c)); grip.scale.set(0.035, 0.12, 1); grip.position.y = -0.13; grip.raycast = function () {}; const glow = dfxSprite("magic5", 0x9fd4ff, 0.5, 0.34); glow.position.y = 0.08; grp.add(blade, grip, glow); grp.userData.baseScale = 1.9; grp.scale.setScalar(1.9); return grp; }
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
// Updraft: soft rising gust cards + wind curls + vertical wisps, ground lit under the feet.
function jfxUpdraft(p) { try { p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), T0 = dfxU.value, cx = p.x, cy = gy, cz = p.z, fx = dfxNew(0.95, cx, cy, cz);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 32, false), tw = dfxLayer(fx, "twirl1", "add", "bill", 18, false), bm = dfxBeamLayer(fx, "trace1", "add", 4, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.3 + dfxRnd(i * 2.1) * 0.4, r = 0.16 + dfxRnd(i * 1.3) * 0.36, sp = 1.7 + dfxRnd(i * 3.7) * 1.1;
    dfxCard(vp, cx + Math.cos(a) * r, gy + 0.22 + dfxRnd(i) * 0.2, cz + Math.sin(a) * r, Math.cos(a) * 0.6, 2.9 + dfxRnd(i * 5) * 1.7, Math.sin(a) * 0.6, T0 + dfxRnd(i * 7) * 0.1, 0.55 + dfxRnd(i * 9) * 0.28, 0.42, 1.7, 0.84, 0.94, 1.0, 0.55, dfxRnd(i * 11) * 6.3, 2.4 + dfxRnd(i) * 1.8, 0, 0.04, 0.5, 0.4, 1, 1);
    if (i < 12) dfxCard(tw, cx + Math.cos(a + 0.5) * (r + 0.08), gy + 0.3, cz + Math.sin(a + 0.5) * (r + 0.08), -Math.sin(a) * sp * 0.4, 3.2 + dfxRnd(i * 1.1) * 1.2, Math.cos(a) * sp * 0.4, T0 + dfxRnd(i * 4) * 0.12, 0.4 + dfxRnd(i * 6) * 0.22, 0.3, 0.56, 0.76, 0.9, 1, 0.55, dfxRnd(i * 13) * 6.3, 4 + dfxRnd(i) * 3, 0, 0.04, 0.45, 0.45, 0.8, 1.4); }
  dfxBeamAdd(bm, cx, gy + 0.05, cz, cx + 0.06, gy + 2.7, cz, T0 + 0.01, 0.42, 0.36, 0.42, 0.78, 0.92, 1.0, 1, 0.05, 28, 0.05, 0.4);
  dfxBeamAdd(bm, cx + 0.35, gy + 0.05, cz - 0.2, cx + 0.12, gy + 2.2, cz - 0.08, T0 + 0.06, 0.35, 0.1, 0.26, 0.75, 0.9, 1.0, 1, 0.05, 31, 0.05, 0.4);
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, 0.7, 0.6, 2.1, 0.62, 0.8, 1.0, 0.36, 0.08, 0.35, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Tailwind windup: soft wind cards spiralling in around the hands with a faint ground glow.
function jfxTailwindWindup(p, seconds) { try { p = dfxPP(p); const life = Math.max(0.3, seconds || 0.8), T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y - 1), fx = dfxNew(life, p.x, p.y, p.z);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 48, true), tw = dfxLayer(fx, "twirl1", "add", "bill", 40, true), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, life, 0.7, 1.9, 0.6, 0.78, 1, 0.24, 0.15, 0.7, 0);
  fx._ne = 0; fx.tick = function (dt, age) { fx._ne -= dt; if (fx._ne > 0) return; fx._ne = 0.055; const s = dfxU.value, a = age * 5.6, rr = 0.62 + 0.18 * Math.sin(age * 2.2);
    for (let k = 0; k < 2; k++) { const an = a + k * Math.PI, r = rr * (0.8 + k * 0.25);
      dfxCardEmit(vp, p.x + Math.cos(an) * r, p.y + 0.35 + Math.sin(age * 3 + k * 2) * 0.18, p.z + Math.sin(an) * r, -Math.sin(an) * 1.4, 0.35, Math.cos(an) * 1.4, s, 0.45, 0.28, 0.62, 0.82, 0.93, 1, 0.42, an + 1.2, 2.6, 0, 0.1, 0.55, 0.35, 1, 1);
      dfxCardEmit(tw, p.x + Math.cos(an) * r, p.y + 0.5, p.z + Math.sin(an) * r, -Math.sin(an) * 2.0, 0.5, Math.cos(an) * 2.0, s, 0.36, 0.3, 0.55, 0.76, 0.9, 1, 0.62, an, 3.5, 0, 0.08, 0.5, 0.4, 0.8, 1.4); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Tailwind dash: faint pale wind streaks and soft puffs along the travel line, plus ground light at both ends.
function jfxTailwindDash(a, b) { try { a = dfxPP(a); b = dfxPP(b); const T0 = dfxU.value, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.max(0.5, Math.hypot(dx, dy, dz)), ux = dx / len, uy = dy / len, uz = dz / len, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, mz = (a.z + b.z) / 2;
  const fx = dfxNew(0.65, mx, my, mz); const bm = dfxBeamLayer(fx, "trace1", "add", 8, false), vp = dfxLayer(fx, "vapor2", "norm", "bill", 32, false), tw = dfxLayer(fx, "twirl1", "add", "bill", 20, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  const px = -uz, pz = ux, pl = Math.hypot(px, pz) || 1;
  dfxBeamAdd(bm, a.x, a.y, a.z, b.x, b.y, b.z, T0 + 0.01, 0.42, 0.72, 1.0, 0.8, 0.92, 1, 1, 0.02, 30, 0.04, 0.5);
  for (let i = 0; i < 5; i++) { const oy = (dfxRnd(i * 3.1) - 0.5) * 0.8, op = (dfxRnd(i * 4.7) - 0.5) * 0.65, ox = (px / pl) * op, oz = (pz / pl) * op;
    dfxBeamAdd(bm, a.x + ox, a.y + oy, a.z + oz, b.x + ox, b.y + oy, b.z + oz, T0 + 0.02 + i * 0.015, 0.3 + dfxRnd(i) * 0.12, 0.22 + dfxRnd(i * 2) * 0.18, 0.78, 0.78, 0.9, 1, 1, 0.02, 34 + i, 0.04, 0.5); }
  for (let i = 0; i < 12; i++) { const t = 0.08 + (i / 12) * 0.86, ox = (px / pl) * (dfxRnd(i * 5.1) - 0.5) * 1.1 + ux * (dfxRnd(i * 2.3) - 0.5) * 0.4, oy = (dfxRnd(i * 7.7) - 0.5) * 1.0, oz = (pz / pl) * (dfxRnd(i * 5.1) - 0.5) * 1.1 + uz * (dfxRnd(i * 2.3) - 0.5) * 0.4;
    dfxCard(vp, a.x + dx * t + ox, a.y + dy * t + oy, a.z + dz * t + oz, ux * 1.8, 0.2, uz * 1.8, T0 + t * 0.1, 0.34 + dfxRnd(i) * 0.16, 0.3, 0.82, 0.82, 0.92, 1, 0.26, dfxRnd(i * 13) * 6.3, 1.6, 0, 0.08, 0.5, 0.4, 1, 1);
    if (i % 2 === 0) dfxCard(tw, a.x + dx * t - ux * 0.2, a.y + dy * t + oy * 0.5, a.z + dz * t - uz * 0.2, ux * 2.2, 0.1, uz * 2.2, T0 + t * 0.1 + 0.02, 0.3, 0.28, 0.56, 0.78, 0.9, 1, 0.55, dfxRnd(i * 17) * 6.3, 2.5, 0, 0.08, 0.48, 0.4, 0.8, 1.5); }
  const g1 = dfxGY(a.x, a.z, a.y - 1), g2 = dfxGY(b.x, b.z, b.y - 1);
  dfxGroundAdd(gr, a.x, g1 + 0.04, a.z, T0, 0.55, 0.5, 1.4, 0.6, 0.78, 1, 0.22, 0.1, 0.35, 0); dfxGroundAdd(gr, b.x, g2 + 0.04, b.z, T0, 0.55, 0.6, 1.6, 0.6, 0.78, 1, 0.24, 0.1, 0.35, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Blade Storm: white-silver kunai in a hovering fan; each throw is a kunai with a bright wind trail + impact flash.
function jfxBladeFan(p, n, seconds) { try { p = dfxPP(p); const N = Math.max(1, n || 5), ttl = Math.max(1, seconds || 1e9), T0 = dfxU.value, root = new THREE.Group(); root.position.set(p.x, p.y, p.z); scene.add(root);
  const fx = dfxNew(ttl, p.x, p.y, p.z); fx.objs.push(root); fx.centerObj = root; const ks = [];
  for (let i = 0; i < N; i++) { const k = jfxKunai(), t = N === 1 ? 0.5 : i / (N - 1), a = (t - 0.5) * 1.5; k.position.set(Math.sin(a) * 0.68, Math.cos(a * 0.8) * 0.34, 0); k.rotation.z = -a * 0.9; k.visible = false; k.userData.born = i * 0.11; root.add(k); ks.push(k); }
  const tw = dfxLayer(fx, "twirl1", "add", "bill", 16, false);
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 4.4 + 2) * 6.3; dfxCard(tw, p.x + Math.cos(a) * 0.55, p.y + (dfxRnd(i) - 0.4) * 0.5, p.z + Math.sin(a) * 0.55, -Math.sin(a) * 0.3, 0.12, Math.cos(a) * 0.3, T0 + i * 0.12, 1.4, 0.26, 0.5, 0.72, 0.88, 1, 0.42, dfxRnd(i * 5) * 6.3, 1.8, 0, 0.15, 0.65, 0.35, 0.8, 1.4); }
  fx.tick = function (dt, age) { try { if (typeof camera !== "undefined" && camera) root.lookAt(camera.position); } catch (e) {} for (let i = 0; i < ks.length; i++) { const kk = ks[i], born = kk.userData.born; if (kk.userData.gone) { kk.visible = false; continue; } if (age >= born) { kk.visible = true; kk.scale.setScalar((kk.userData.baseScale || 1) * (0.01 + 0.99 * Math.min(1, (age - born) / 0.18))); kk.position.y = Math.cos(kk.rotation.z * 0.8) * 0.34 + Math.sin(dfxU.value * 2.2 + born * 8) * 0.05; } } };
  const h = dfxHandle(fx); h.setCount = function (left) { for (let i = 0; i < ks.length; i++) if (i >= left) { ks[i].userData.gone = 1; ks[i].visible = false; } }; h.kunai = ks; return h;
 } catch (e) { dfxErr(e); return null; } }
function jfxBladeThrow(o, t) { try { o = dfxPP(o); t = dfxPP(t); const T0 = dfxU.value, dx = t.x - o.x, dy = t.y - o.y, dz = t.z - o.z, len = Math.max(0.3, Math.hypot(dx, dy, dz)), ux = dx / len, uy = dy / len, uz = dz / len, fly = Math.min(0.16, len / 90), ttl = fly + 0.55, gy = dfxGY(t.x, t.z, t.y - 1);
  const fx = dfxNew(ttl, (o.x + t.x) / 2, (o.y + t.y) / 2, (o.z + t.z) / 2), k = jfxKunai(); k.position.set(o.x, o.y, o.z); k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(ux, uy, uz)); scene.add(k); fx.objs.push(k);
  const bm = dfxBeamLayer(fx, "trace1", "add", 4, false), gl = dfxLayer(fx, "magic5", "add", "bill", 14, false), sp = dfxLayer(fx, "spark1", "add", "bill", 12, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  dfxBeamAdd(bm, o.x, o.y, o.z, t.x, t.y, t.z, T0 + 0.015, 0.42, 0.62, 1.0, 0.68, 0.85, 1, 1, 0.02, 22, 0.04, 0.45);
  dfxCard(gl, t.x, t.y, t.z, 0, 0, 0, T0 + fly, 0.3, 0.12, 1.55, 0.86, 0.95, 1, 0.95, 0, 0, 0, 0.04, 0.35, 0.35, 1, 1);
  for (let i = 0; i < 8; i++) { const a = dfxRnd(i * 3.3 + 4) * 6.3, b = (dfxRnd(i * 5.1 + 2) - 0.5) * 2.2, v = 2.2 + dfxRnd(i) * 2.4; dfxCard(sp, t.x, t.y, t.z, Math.cos(a) * v, Math.sin(b) * v + 1, Math.sin(a) * v, T0 + fly, 0.28 + dfxRnd(i) * 0.14, 0.12, 0.36, 0.72, 0.88, 1, 0.85, dfxRnd(i * 7) * 6.3, 3, 0, 0.04, 0.4, 0.4, 1, 1); }
  dfxGroundAdd(gr, t.x, gy + 0.04, t.z, T0 + fly, 0.45, 0.6, 1.7, 0.6, 0.78, 1, 0.45, 0.05, 0.3, 0);
  fx.tick = function (dt, age) { const kk = Math.min(1, age / fly); k.position.set(o.x + dx * kk, o.y + dy * kk, o.z + dz * kk); k.rotateY(dt * 30); if (age > fly) k.visible = false; };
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
  const gl = dfxLayer(fx, "magic5", "add", "bill", 12, false), tw = dfxLayer(fx, "twirl1", "add", "bill", 12, false), gr = dfxLayer(fx, "light1", "add", "ground", 4, false);
  dfxCard(gl, p.x, p.y + 0.32, p.z, 0, 0, 0, T0, 0.32, 0.24, 1.05, 0.92, 0.36, 1.0, 0.95, 0, 0, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3; dfxCard(tw, p.x + Math.cos(a) * 0.12, p.y + 0.3, p.z + Math.sin(a) * 0.12, Math.cos(a) * 1.7, 0.5, Math.sin(a) * 1.7, T0, 0.32, 0.2, 0.42, 0.95, 0.45, 1.0, 0.8, a, 2.6, 0, 0.05, 0.45, 0.4, 0.8, 1.4); }
  dfxGroundAdd(gr, p.x, gy + 0.04, p.z, T0, 0.38, 0.5, 2.0, 0.82, 0.3, 1.0, 0.48, 0.06, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxBoomBotBlast(p, r) { try { p = dfxPP(p); const R = (r || 4) * 0.55, ttl = 1.9, T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), cx = p.x, cy = gy + R * 0.28, cz = p.z, fx = dfxNew(ttl, cx, cy, cz);
  const bm = dfxLayer(fx, "boom", "norm", "bill", 16, false), gl = dfxLayer(fx, "magic5", "add", "bill", 24, false), lg = dfxLayer(fx, "light1", "add", "bill", 12, false), tw = dfxLayer(fx, "twirl1", "add", "bill", 36, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 40, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 4, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false), rb = dfxBeamLayer(fx, "trace1", "add", 8, false);
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 3.1 + 2) * 6.3, rr = R * (0.12 + dfxRnd(i * 1.7) * 0.32); dfxCard(bm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 5) - 0.2) * R * 0.4, cz + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.5, Math.sin(a) * 0.5, T0 + i * 0.025, 0.6 + dfxRnd(i * 3) * 0.14, R * 0.85, R * 1.45, 1.0, 0.9, 0.8, 1, dfxRnd(i * 7) * 6.3, 0.8, 0, 0.06, 0.55, 0.3, 1, 1, 9, 0); }
  dfxCard(lg, cx, cy, cz, 0, 0, 0, T0, 0.32, R * 0.55, R * 1.35, 1.0, 0.72, 0.38, 0.6, 0, 0, 0, 0.04, 0.35, 0.35, 1, 1);
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0 + 0.01, 0.34, R * 0.55, R * 1.25, 1.0, 0.78, 0.45, 0.7, dfxRnd(9) * 6.3, 2.2, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.3 + dfxRnd(i * 2.3) * 0.4, v = 4.8 + dfxRnd(i * 3.7) * 4.8; dfxCard(tw, cx + Math.cos(a) * R * 0.25, cy + (dfxRnd(i + 3) - 0.3) * R * 0.3, cz + Math.sin(a) * R * 0.25, Math.cos(a) * v, 2.2 + dfxRnd(i + 7) * 2.8, Math.sin(a) * v, T0 + 0.03, 0.5 + dfxRnd(i) * 0.22, R * 0.13, R * 0.065, 0.92, 0.34, 0.82, 0.46, dfxRnd(i * 5) * 6.3, 4.5, 8, 0.04, 0.5, 0.35, 0.8, 1.4); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.3 + dfxRnd(i * 4.1) * 0.4, rr = R * (0.25 + dfxRnd(i * 3) * 0.6); dfxCard(sm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 5) - 0.3) * R * 0.7, cz + Math.sin(a) * rr, Math.cos(a) * 0.7, 0.8 + dfxRnd(i) * 0.7, Math.sin(a) * 0.7, T0 + 0.04 + dfxRnd(i * 7) * 0.12, 1.15 + dfxRnd(i * 5) * 0.45, R * 0.42, R * 1.05, i % 3 === 0 ? 0.46 : 0.58, i % 3 === 0 ? 0.25 : 0.3, i % 3 === 0 ? 0.5 : 0.42, 0.5, dfxRnd(i * 9) * 6.3, 0.75, 0, 0.08, 0.55, 0.35, 1, 1); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.3 + 0.3; dfxBeamAdd(rb, cx, cy, cz, cx + Math.cos(a) * R * 1.3, cy + (dfxRnd(i) - 0.3) * R * 0.5, cz + Math.sin(a) * R * 1.3, T0 + 0.02, 0.36, 0.15, 0.7, 0.95, 0.42, 0.62, 1, 0.04, 16, 0.04, 0.5); }
  dfxCard(sc, cx, gy + 0.04, cz, 0, 0, 0, T0 + 0.02, ttl * 0.95, R * 0.6, R * 1.2, 0.28, 0.12, 0.32, 0.85, dfxRnd(3) * 6.3, 0, 0, 0.08, 0.55, 0, 1, 1);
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
  const gl = dfxLayer(fx, "magic5", "add", "bill", 20, false), lg = dfxLayer(fx, "light1", "add", "bill", 8, false), tw = dfxLayer(fx, "twirl1", "add", "bill", 40, false), sp = dfxLayer(fx, "spark1", "add", "bill", 32, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 16, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 4, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false), rb = dfxBeamLayer(fx, "trace1", "add", 8, false);
  dfxCard(lg, cx, cy, cz, 0, 0, 0, T0, 0.26, R * 0.5, R * 1.1, 1.0, 0.92, 0.5, 0.62, 0, 0, 0, 0.04, 0.35, 0.35, 1, 1);
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0 + 0.01, 0.3, R * 0.3, R * 0.8, 1.0, 0.96, 0.7, 0.72, 1.2, 2.4, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3 + dfxRnd(i * 2.1) * 0.4, rr = R * (0.05 + dfxRnd(i * 1.3) * 0.18), hh = R * (0.11 + dfxRnd(i * 3.1) * 0.10), v = 3.0 + dfxRnd(i) * 2.6; dfxCard(tw, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 4) - 0.4) * 0.25, cz + Math.sin(a) * rr, Math.cos(a) * v, 1.4 + dfxRnd(i + 7) * 2.2, Math.sin(a) * v, T0 + dfxRnd(i * 7) * 0.04, 0.34 + dfxRnd(i * 5) * 0.16, hh, hh * 0.85, 1.0, 0.86, 0.35, 0.58, a + dfxRnd(i) * 2.2, 4.5, 5, 0.04, 0.45, 0.35, 0.45, 1.25); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.3 + dfxRnd(i * 3.7) * 0.3, v = 5.5 + dfxRnd(i * 1.9) * 4.5; dfxCard(sp, cx, cy, cz, Math.cos(a) * v, 1.6 + dfxRnd(i + 4) * 2.6, Math.sin(a) * v, T0 + 0.01, 0.45 + dfxRnd(i) * 0.25, 0.2, 0.06, i % 3 === 0 ? 0.25 : 1.0, i % 3 === 0 ? 0.9 : 0.36, i % 3 === 0 ? 0.75 : 0.4, 0.92, a, 5, 10, 0.04, 0.5, 0.35, 1, 1); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.3 + 0.25, c2 = i % 2 === 0; dfxBeamAdd(rb, cx, cy, cz, cx + Math.cos(a) * R * 0.78, cy + (dfxRnd(i + 3) - 0.3) * R * 0.38, cz + Math.sin(a) * R * 0.78, T0 + 0.015, 0.36, 0.13, 0.82, c2 ? 0.95 : 0.25, c2 ? 0.24 : 0.82, c2 ? 0.38 : 0.62, 1, 0.03, 22, 0.04, 0.5); }
  for (let i = 0; i < 5; i++) { const a = dfxRnd(i * 4.3 + 12) * 6.3, rr = R * (0.08 + dfxRnd(i + 4) * 0.25); dfxCard(sm, cx + Math.cos(a) * rr, cy, cz + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5, T0 + 0.03 + i * 0.02, 0.65, R * 0.2, R * 0.6, 0.12, 0.42, 0.36, 0.32, dfxRnd(i) * 6.3, 0.9, 0, 0.08, 0.55, 0.35, 1, 1); }
  dfxCard(sc, cx, gy + 0.04, cz, 0, 0, 0, T0 + 0.02, ttl * 0.85, R * 0.35, R * 0.72, 0.16, 0.85, 0.68, 0.88, 0.4, 0, 0, 0.06, 0.55, 0, 1, 1);
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, 0.7, R * 0.55, R * 1.5, 1.0, 0.88, 0.42, 0.4, 0.05, 0.35, 0);
  dfxGroundAdd(gr, cx, gy + 0.045, cz, T0 + 0.03, 0.6, R * 0.4, R * 1.05, 0.25, 0.92, 0.75, 0.3, 0.06, 0.4, 0);
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); const cgeo = dfxGeom("cone", function () { return new THREE.ConeGeometry(0.5, 1, 8); });
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 3.1 + 51) * 6.3, rr = R * (0.08 + dfxRnd(i + 3) * 0.26), hh = R * (0.1 + dfxRnd(i * 5) * 0.09), m = new THREE.Mesh(cgeo, i % 2 ? dfxSolid(0x2fe8b0) : dfxSolid(0x17b184)); m.position.set(Math.cos(a) * rr, hh * 0.5, Math.sin(a) * rr); m.scale.set(0.18, hh, 0.18); m.rotation.set((dfxRnd(i + 7) - 0.5) * 0.5, a, (dfxRnd(i + 9) - 0.5) * 0.5); m.raycast = function () {}; root.add(m); }
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function dfxRazeTrail(grp, scale, c1, c2) { try {
  const p = grp && grp.position ? grp.position : { x: 0, y: 0, z: 0 }, S = scale || 1, fx = dfxNew(1e9, p.x, p.y, p.z); fx.centerObj = grp;
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 72, true), tw = dfxLayer(fx, "twirl1", "add", "bill", 64, true), grd = dfxLayer(fx, "light1", "add", "ground", 8, true); fx._ne = 0; fx._ng = 0;
  const cr1 = ((c1 >> 16) & 255) / 255, cg1 = ((c1 >> 8) & 255) / 255, cb1 = (c1 & 255) / 255, cr2 = ((c2 >> 16) & 255) / 255, cg2 = ((c2 >> 8) & 255) / 255, cb2 = (c2 & 255) / 255;
  fx.tick = function (dt, age) { if (grp && !grp.parent && age > 0.1) fx.ttl = Math.min(fx.ttl, fx.age + 0.05); const g = grp && grp.position ? grp.position : { x: 0, y: 0, z: 0 }, s = dfxU.value;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.03; const a = age * 37;
      for (let k = 0; k < 2; k++) { const r0 = k ? cr1 : cr2, g0 = k ? cg1 : cg2, b0 = k ? cb1 : cb2; dfxCardEmit(vp, g.x + (dfxRnd(a + k) - 0.5) * 0.2, g.y + (dfxRnd(a + k + 4) - 0.5) * 0.2, g.z + (dfxRnd(a + k + 8) - 0.5) * 0.2, (dfxRnd(a + k + 13) - 0.5) * 0.9, 0.35 + dfxRnd(a + k + 17) * 0.5, (dfxRnd(a + k + 21) - 0.5) * 0.9, s, 0.45 + dfxRnd(a + k + 25) * 0.2, 0.22 * S, 0.55 * S, r0, g0, b0, 0.42, dfxRnd(a + k + 29) * 6.3, 1.8, 0, 0.08, 0.55, 0.35, 1, 1); }
      if (Math.floor(age * 60) % 2 === 0) dfxCardEmit(tw, g.x, g.y, g.z, (dfxRnd(a + 31) - 0.5) * 1.1, 0.5 + dfxRnd(a + 33) * 0.5, (dfxRnd(a + 35) - 0.5) * 1.1, s, 0.34, 0.15 * S, 0.32 * S, 1.0, 0.78, 0.4, 0.62, a, 3.2, 0, 0.06, 0.5, 0.4, 0.8, 1.4); }
    fx._ng -= dt; if (fx._ng <= 0) { fx._ng = 0.09; const gy = dfxGY(g.x, g.z, g.y - 0.5); dfxCardEmit(grd, g.x, gy + 0.04, g.z, 0, 0, 0, s, 0.25, 0.34 * S, 0.9 * S, 1.0, 0.56, 0.2, 0.26, 0, 0, 0, 0.12, 0.35, 0, 1, 1); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxPaintTrail(grp) { return dfxRazeTrail(grp, 0.85, 0xff9a2a, 0xffc63a); }
function rzxRocketTrail(grp) { return dfxRazeTrail(grp, 1.5, 0xff6a10, 0xff3814); }
// Paint Shells: orange fire burst, paint-like splats and droplets, teal sparks.
function rzxPaintBlast(p, sub) { try { p = dfxPP(p); const S = sub ? 0.55 : 1, R = 3.0 * S, ttl = sub ? 1.8 : 3.2, T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), cx = p.x, cy = gy + R * 0.24, cz = p.z, fx = dfxNew(ttl, cx, cy, cz);
  const bm = dfxLayer(fx, "boom", "norm", "bill", 14, false), gl = dfxLayer(fx, "magic5", "add", "bill", 16, false), tw = dfxLayer(fx, "twirl1", "add", "bill", 20, false), sp = dfxLayer(fx, "spark1", "add", "bill", 24, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 32, false), pd = dfxLayer(fx, "vapor2", "norm", "bill", 40, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 8, false), grn = dfxLayer(fx, "vapor2", "norm", "ground", 4, false), gr = dfxLayer(fx, "light1", "add", "ground", 8, false);
  for (let i = 0; i < (sub ? 3 : 4); i++) { const a = dfxRnd(i * 3.3 + 3) * 6.3, rr = R * (0.1 + dfxRnd(i * 1.7) * 0.28); dfxCard(bm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 4) - 0.2) * R * 0.35, cz + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.55, Math.sin(a) * 0.5, T0 + i * 0.03, 0.58 + dfxRnd(i * 5) * 0.15, R * 0.72, R * 1.3, 1.0, 0.92, 0.82, 1, dfxRnd(i * 7) * 6.3, 0.9, 0, 0.06, 0.55, 0.3, 1, 1, 9, 0); }
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0 + 0.01, 0.32, R * 0.42, R * 1.05, 1.0, 0.8, 0.45, 0.65, dfxRnd(4) * 6.3, 2.2, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.3 + dfxRnd(i * 2.7) * 0.4, v = 5.2 + dfxRnd(i * 3.1) * 4.5, rr = R * 0.16 * dfxRnd(i + 5); dfxCard(tw, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 9) - 0.4) * R * 0.25, cz + Math.sin(a) * rr, Math.cos(a) * v, 2.2 + dfxRnd(i + 11) * 2.8, Math.sin(a) * v, T0 + 0.02 + dfxRnd(i) * 0.04, 0.44 + dfxRnd(i * 5) * 0.18, R * 0.12, R * 0.055, 1.0, 0.48 + dfxRnd(i) * 0.18, 0.1, 0.52, a, 4.8, 8, 0.04, 0.5, 0.35, 0.8, 1.3); }
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.3 + dfxRnd(i * 3.7 + 7) * 0.4, v = 3.4 + dfxRnd(i * 5.1) * 3.8, rr = R * 0.18 * dfxRnd(i + 6); dfxCard(pd, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 9) - 0.3) * R * 0.25, cz + Math.sin(a) * rr, Math.cos(a) * v, 2.0 + dfxRnd(i + 11) * 2.6, Math.sin(a) * v, T0 + 0.02 + dfxRnd(i) * 0.04, 0.62 + dfxRnd(i * 5) * 0.28, R * 0.18, R * 0.07, 1.0, 0.34 + dfxRnd(i) * 0.16, 0.06, 0.95, a, 3.6, 11, 0.02, 0.72, 0.1, 1, 1); }
  for (let i = 0; i < 7; i++) { const a = dfxRnd(i * 4.4 + 31) * 6.3, rr = R * (0.2 + dfxRnd(i + 5) * 0.5); dfxCard(sm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 3) - 0.2) * R * 0.5, cz + Math.sin(a) * rr, Math.cos(a) * 0.6, 0.8 + dfxRnd(i) * 0.6, Math.sin(a) * 0.6, T0 + 0.04 + dfxRnd(i * 7) * 0.12, 1.1 + dfxRnd(i * 3) * 0.5, R * 0.34, R * 0.9, 0.42, 0.3, 0.32, 0.48, dfxRnd(i * 9) * 6.3, 0.7, 0, 0.08, 0.55, 0.35, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + dfxRnd(i * 5.3) * 0.4, v = 5 + dfxRnd(i) * 4; dfxCard(sp, cx, cy, cz, Math.cos(a) * v, 1.8 + dfxRnd(i + 3) * 2.5, Math.sin(a) * v, T0 + 0.01, 0.45 + dfxRnd(i) * 0.25, 0.18, 0.06, 0.25, 0.9, 0.78, 0.9, a, 5, 10, 0.04, 0.5, 0.35, 1, 1); }
  for (let i = 0; i < (sub ? 2 : 4); i++) { const a = dfxRnd(i * 3.9 + 51) * 6.3, rr = R * (0.15 + dfxRnd(i + 4) * 0.55), sz = R * (0.65 + dfxRnd(i + 7) * 0.35); dfxCard(sc, cx + Math.cos(a) * rr, gy + 0.04, cz + Math.sin(a) * rr, 0, 0, 0, T0 + 0.02 + i * 0.02, ttl * 0.9, sz * 0.45, sz, 1.0, 0.48, 0.13, 0.9, dfxRnd(i * 7) * 6.3, 0, 0, 0.06, 0.55, 0, 1, 1); }
  dfxCard(grn, cx, gy + 0.035, cz, 0, 0, 0, T0 + 0.02, ttl * 0.85, R * 0.55, R * 0.9, 1.0, 0.42, 0.08, 0.4, 0, 0, 0, 0.08, 0.55, 0, 1, 1);
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, 0.85, R * 0.7, R * 1.9, 1.0, 0.56, 0.18, 0.42, 0.05, 0.35, 0);
  dfxGroundAdd(gr, cx, gy + 0.045, cz, T0 + 0.03, 0.7, R * 0.5, R * 1.3, 1.0, 0.8, 0.4, 0.32, 0.06, 0.4, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Showstopper: yellow-white muzzle star, huge fireball with pink smoke, shards, ground blast.
function rzxShowMuzzle(p, d) { try { p = dfxPP(p); const T0 = dfxU.value, fx = dfxNew(0.36, p.x, p.y, p.z);
  const gl = dfxLayer(fx, "magic5", "add", "bill", 8, false), lg = dfxLayer(fx, "light1", "add", "bill", 6, false);
  dfxCard(gl, p.x, p.y, p.z, 0, 0, 0, T0, 0.3, 0.24, 0.95, 1.0, 0.96, 0.82, 0.85, 0.3, 1.5, 0, 0.04, 0.4, 0.35, 1, 1);
  dfxCard(lg, p.x, p.y, p.z, 0, 0, 0, T0, 0.3, 0.22, 0.75, 1.0, 0.72, 0.3, 0.6, 0, 0, 0, 0.04, 0.35, 0.35, 1, 1, 0, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function rzxShowBlast(p, r) { try { p = dfxPP(p); const R = (r || 6) * 0.75, ttl = 3.5, T0 = dfxU.value, gy = dfxGY(p.x, p.z, p.y), cx = p.x, cy = gy + R * 0.32, cz = p.z, fx = dfxNew(ttl, cx, cy, cz);
  const bm = dfxLayer(fx, "boom", "norm", "bill", 24, false), gl = dfxLayer(fx, "magic5", "add", "bill", 24, false), lg = dfxLayer(fx, "light1", "add", "bill", 12, false), tw = dfxLayer(fx, "twirl1", "add", "bill", 24, false), sp = dfxLayer(fx, "spark1", "add", "bill", 32, false), sm = dfxLayer(fx, "vapor2", "norm", "bill", 48, false), sc = dfxLayer(fx, "scorch1", "norm", "ground", 8, false), gr = dfxLayer(fx, "light1", "add", "ground", 12, false), rb = dfxBeamLayer(fx, "trace1", "add", 10, false);
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 3.3 + 2) * 6.3, rr = R * (0.08 + dfxRnd(i * 1.7) * 0.36); dfxCard(bm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 5) - 0.25) * R * 0.5, cz + Math.sin(a) * rr, Math.cos(a) * 0.6, 0.65, Math.sin(a) * 0.6, T0 + i * 0.028, 0.65 + dfxRnd(i * 3) * 0.22, R * 0.78, R * 1.36, 1.0, 0.92, 0.82, 1, dfxRnd(i * 7) * 6.3, 0.8, 0, 0.05, 0.55, 0.3, 1, 1, 9, 0); }
  dfxCard(lg, cx, cy, cz, 0, 0, 0, T0, 0.4, R * 0.6, R * 1.6, 1.0, 0.8, 0.42, 0.62, 0, 0, 0, 0.04, 0.35, 0.35, 1, 1);
  dfxCard(gl, cx, cy, cz, 0, 0, 0, T0 + 0.01, 0.36, R * 0.55, R * 1.35, 1.0, 0.88, 0.6, 0.68, 0.4, 2.0, 0, 0.04, 0.4, 0.35, 1, 1);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.3 + dfxRnd(i * 2.3) * 0.4, v = 7.5 + dfxRnd(i * 3.7) * 5.5; const cR = i === 1 ? 0.32 : 1.0, cG = i === 1 ? 0.88 : (i === 2 ? 0.42 : 0.82), cB = i === 1 ? 0.92 : (i === 2 ? 0.66 : 0.45); dfxCard(tw, cx + Math.cos(a) * R * 0.3, cy + (dfxRnd(i + 3) - 0.3) * R * 0.35, cz + Math.sin(a) * R * 0.3, Math.cos(a) * v, 2.5 + dfxRnd(i + 7) * 3.4, Math.sin(a) * v, T0 + 0.02 + dfxRnd(i) * 0.04, 0.45 + dfxRnd(i) * 0.22, R * 0.13, R * 0.06, cR, cG, cB, 0.8, dfxRnd(i * 5) * 6.3, 4.2, 8, 0.04, 0.5, 0.35, 0.75, 1.3); }
  for (let i = 0; i < 14; i++) { const a = dfxRnd(i * 4.1 + 31) * 6.3, v = 7 + dfxRnd(i) * 6; dfxCard(sp, cx, cy, cz, Math.cos(a) * v, 2.5 + dfxRnd(i + 3) * 3.5, Math.sin(a) * v, T0 + 0.03, 0.5 + dfxRnd(i) * 0.25, 0.13, 0.04, 1.0, 0.75, 0.4, 0.9, a, 5, 9, 0.04, 0.5, 0.35, 1, 1); }
  for (let i = 0; i < 12; i++) { const a = dfxRnd(i * 5.3 + 71) * 6.3, rr = R * (0.3 + dfxRnd(i + 5) * 0.9), pink = i % 2 === 0; dfxCard(sm, cx + Math.cos(a) * rr, cy + (dfxRnd(i + 9) - 0.2) * R * 0.8, cz + Math.sin(a) * rr, Math.cos(a) * 0.75, 0.85 + dfxRnd(i) * 0.6, Math.sin(a) * 0.75, T0 + 0.05 + dfxRnd(i * 7) * 0.18, 1.7 + dfxRnd(i * 3) * 1.0, R * 0.5, R * 1.3, pink ? 0.92 : 0.42, pink ? 0.42 : 0.28, pink ? 0.66 : 0.36, 0.52, dfxRnd(i * 11) * 6.3, 0.6, 0, 0.08, 0.55, 0.35, 1, 1); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3 + 0.3, teal = i % 2 === 0; dfxBeamAdd(rb, cx, cy, cz, cx + Math.cos(a) * R * 1.5, cy + (dfxRnd(i + 3) - 0.3) * R * 0.55, cz + Math.sin(a) * R * 1.5, T0 + 0.02, 0.42, 0.18, 0.72, teal ? 0.25 : 1.0, teal ? 0.9 : 0.36, teal ? 0.9 : 0.58, 1, 0.05, 19, 0.04, 0.5); }
  for (let i = 0; i < 4; i++) { const a = dfxRnd(i * 3.9 + 41) * 6.3, rr = R * (0.15 + dfxRnd(i + 4) * 0.65), sz = R * (0.85 + dfxRnd(i + 7) * 0.45); dfxCard(sc, cx + Math.cos(a) * rr, gy + 0.04, cz + Math.sin(a) * rr, 0, 0, 0, T0 + 0.03 + i * 0.02, ttl * 0.9, sz * 0.45, sz, 1.0, 0.42, 0.2, 0.88, dfxRnd(i * 7) * 6.3, 0, 0, 0.06, 0.55, 0, 1, 1); }
  dfxGroundAdd(gr, cx, gy + 0.04, cz, T0, 1.1, R * 0.9, R * 2.6, 1.0, 0.58, 0.28, 0.42, 0.05, 0.4, 0);
  dfxGroundAdd(gr, cx, gy + 0.045, cz, T0 + 0.04, 1.0, R * 0.7, R * 2.0, 0.95, 0.4, 0.56, 0.34, 0.06, 0.45, 0);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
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
