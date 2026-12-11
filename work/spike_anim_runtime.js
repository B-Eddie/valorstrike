// ---- SPIKE PLANT DEFUSE ANIM ----
// Spike plant / defuse poses (work/spike_anim_runtime.js, installed last by work/install_valorant.py).
// User: "The bomb animations are really bad" (planting and defusing, first person and third person). Before this block:
//  - first person: nothing happened at all - the gun stayed up and idled the whole 4 s plant / 7 s defuse, the camera stayed
//    at standing eye height, no hands, no Spike until it popped onto the floor at the end;
//  - third person: the kneel clip played, but with the gun still in the right hand, no Spike in the hands, and only for
//    offline units: online, an enemy planting (the spike row hides pt from the defenders) and anybody defusing (the spike row
//    has no defuser) stood upright; Retake allies defused standing; spectating a teammate showed their gun idling.
// Now (procedural, on the existing rigs: no new animation assets):
//  FIRST PERSON (own view, and the first-person spectate of a teammate): the gun is holstered and the agent's own native FP
//    arms (models/valorant/<agent>-fp.glb) are posed by two-bone IK: PLANT - both hands bring the Spike up, set it down low
//    in front and hold it pressed while the right hand types on its keypad; DEFUSE - both hands reach down to the Spike
//    (toward where it is on screen) and work on it (right hand twisting, left hand tapping) with a subtle bob. The view drops
//    to kneeling height (own view: vfCamDip; spectate: xObsEye). Letting go / finishing lowers the hands out of view and the
//    gun comes back with its native equip. A finished plant leaves the world Spike where the hands put it (in front).
//  THIRD PERSON (bots, allies, online remote players of either team, P2P): the unit kneels (Fixing_Kneeling full-body
//    layer, the existing plant layer) facing the Spike, the held gun is hidden, a planter has the Spike in its hands, set down
//    in front of it; online the server's snapshot row [26] (spike.js spikeAct: 1 planting, 2 defusing) drives it.
//  Locomotion is untouched: these layers only act while a unit / the player is planting or defusing and hand everything
//    back (gun visibility, rig yaw, camera) exactly when the action's blend reaches 0.
// 2026-12-11 polish-spikeanim (Jeff: "fix the spike planting and defusing animations"), re-timed / re-posed to VALORANT refs
// (fandom Spike page + stills, Twitch clips frame-stepped at 4 fps; notes qa/spikeanim/PROGRESS.md; refs never shipped):
//  FP PLANT: the Spike is held HORIZONTALLY across the lower screen, a hand at each end, slight bob (0-2.0 s); its lights
//    ignite cyan at 2.0 s while it tilts nose-forward (2.0-2.6 s); both hands thrust it down / forward out of view
//    (2.6-3.3 s); hands leave (3.3-3.7 s); gun re-equips at 4.0 s. The view no longer drops to kneeling (it stays at eye
//    height in the refs; a 6 cm dip at the thrust only).
//  FP DEFUSE: no keypad typing - ONE hand (left, lower-left of screen) raises a hand-held defuser (our own procedural model:
//    pistol grip, boxy head, white triangle light) aimed at the Spike, a soft light beam from its head to the Spike; the
//    other hand stays out of view; small hand drift. View dip 12 cm (was 55).
//  PLANTED SPIKE: lights go RED while anyone defuses (teal again when they stop), an outer casing band rises floor -> top
//    with the defuse progress (stays at half after a cancel past 3.5 s); a defused Spike stays on the floor, lights off.
//  PLANT LANDING: the world Spike settles up from 72 % height in 0.35 s (its lights come on via the Phase 2C pass).
//  TP: unchanged clip layer (Fixing_Kneeling) + a procedural upper-body layer on top: torso raised, head up toward the Spike,
//    defusers hold the defuser out at chest height toward the Spike (beam), planters keep both hands on the Spike.
var XSPK = { rig: {}, fp: { w: 0, k: '', t: 0, kind: '', u: null, held: 0 }, off: null, prevSt: '', lastPl: null, err: null,
  PLANT: 4, DEFUSE: 7, IN: 0.22, OUT: 0.3, DROP: 0.55, SPEC_DROP: 0.12, FP_H: 0.6, TP_FWD: 0.17, last: null,
  CAM_PL: 0.06, CAM_DF: 0.12, // own-view dips (m): refs keep the eye up while planting / defusing
  PT: { IG: 2.0, TILT: 0.6, PUSH: 2.6, PUSHD: 0.7, AWAY: 3.3, AWAYD: 0.4, HIDE: 3.75 } }; // FP plant beats (s, measured tw9)
// ---- who is doing what -------------------------------------------------------------------------------------------------
function xsaClient() { try { return !!(MP.cl && MP.st === 'game' && mode === 'five' && MP.m5); } catch (e) { return false; } }
function xsaFvKind(u) { // offline / host Spike state: 'plant' while u holds the plant, 'defuse' while u is the defuser
  try { if (mode !== 'five' || !xFvOK || !FV.sp) return ''; const s = FV.sp; if (s.st === 'carry' && s.c === u && s.pt > 0) return 'plant'; if (s.st === 'plant' && s.du && s.du === u) return 'defuse'; } catch (e) {} return '';
}
function xsaPlayerKind() { // the local player
  try {
    if (!running || !player || !(player.hp > 0)) return '';
    if (mode === 'retake') { const near = Math.hypot(player.x - spike.position.x, player.z - spike.position.z) < 2.5; return near && alive4() ? 'defuse' : ''; }
    if (mode !== 'five' || !xFvOK || !FV.sp) return ''; const k = xsaFvKind(player); if (k) return k;
    if (xsaClient()) { const s = FV.sp; // online: the HUD's own rule (mpCliTick5), so the hands move on the key press, not a round trip later
      if (s.st === 'carry' && s.c === player && alive4() && inSite(player)) return 'plant';
      if (s.st === 'plant' && !FV.atk && alive4() && Math.hypot(player.x - s.x, player.z - s.z) < 2.5) return 'defuse'; }
  } catch (e) {} return '';
}
function xsaTpKind(b) { // any third-person unit: server row [26] online, the Spike state offline / on the host, Retake allies by their defuse clock
  if (!b) return ''; if (b.alive === false || b.hp <= 0) return '';
  if (b.xsa === 1) return 'plant'; if (b.xsa === 2) return 'defuse';
  const k = xsaFvKind(b); if (k) return k;
  try { if (mode === 'retake' && b.def > 0) { if (b.def !== b.xsaDef) { b.xsaDef = b.def; b.xsaDefAt = performance.now(); } return performance.now() - (b.xsaDefAt || 0) < 150 ? 'defuse' : ''; } } catch (e) {}
  return '';
}
function xsaTpAct(b) { return !!xsaTpKind(b); } // index.html xUbAnim: the kneel (plant) layer for these units too
function xsaEase(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
// where the world Spike is drawn (fsM + the visual offset of a finished plant), or null
function xsaSpikeAt(out) {
  try { if (mode === 'retake') return out.set(spike.position.x, 0, spike.position.z);
    if (mode === 'five' && FV.sp && FV.sp.st === 'plant') { out.set(FV.sp.x, FV.sp.y || 0, FV.sp.z); if (XSPK.off) { out.x = XSPK.off.x; out.z = XSPK.off.z; } return out; } } catch (e) {}
  return null;
}
// ---- first-person rig (the agent's own native FP arms, posed by IK) -----------------------------------------------------
function xsaRig(ag) {
  const R = XSPK.rig[ag]; if (R) return R.sc ? R : null;
  XSPK.rig[ag] = { loading: 1 };
  xvLoad(ag.toLowerCase() + '-fp').then((arms) => {
    const sc = THREE.SkeletonUtils.clone(arms.scene), root = new THREE.Group(); root.name = 'valorant-spike-viewmodel'; root.add(sc); root.rotation.y = Math.PI / 2;
    sc.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; if (typeof XNR !== 'undefined') o.raycast = XNR; o.renderOrder = 10;
      const conv = (m) => new THREE.MeshLambertMaterial({ name: m.name, color: m.color, map: m.map, side: THREE.DoubleSide }); o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); } });
    sc.updateMatrixWorld(true); const cam = sc.getObjectByName('Camera'), pos = cam ? cam.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, 1.67, 0); root.position.copy(pos).negate();
    const bind = []; sc.traverse((o) => { if (o.isBone) bind.push([o, o.quaternion.clone(), o.position.clone()]); });
    const b = (n) => sc.getObjectByName(n), arm = (s) => ({ up: b(s + '_Shoulder'), lo: b(s + '_Elbow'), hand: b(s + '_Hand'), mid: b(s + '_Middle1') });
    const P = new THREE.Mesh(spike.geometry, spike.material.clone()); P.name = 'xsa-fp-spike'; P.scale.setScalar(XSPK.FP_H / 0.8); P.frustumCulled = false; P.renderOrder = 11; P.visible = false;
    const D = xsaDefuser(true); D.visible = false; const Bm = xsaBeam(true); Bm.visible = false;
    root.visible = false; XSPK.rig[ag] = { ag, root, sc, bind, L: arm('L'), R: arm('R'), prop: P, dev: D, beam: Bm, v: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => new THREE.Vector3()), q: new THREE.Quaternion() };
  }).catch((e) => { XSPK.err = String(e); XSPK.rig[ag] = { failed: String(e) }; });
  return null;
}
function xsaWorldQ(o, q, fast) { if (!fast) o.updateWorldMatrix(true, false); const p = XSPK.wp || (XSPK.wp = new THREE.Vector3()), s = XSPK.ws || (XSPK.ws = new THREE.Vector3()); o.matrixWorld.decompose(p, q, s); return q; }
function xsaRotW(bone, q, fast) { // premultiply a world-space rotation onto a bone (fast: the caller keeps bone + parent matrices fresh)
  const R = XSPK.tq || (XSPK.tq = [new THREE.Quaternion(), new THREE.Quaternion()]); xsaWorldQ(bone, R[0], fast).premultiply(q); xsaWorldQ(bone.parent, R[1], fast);
  bone.quaternion.copy(R[1].invert().multiply(R[0])); bone.updateWorldMatrix(false, false); // itself only: readers of its children go through getWorldPosition (parents refreshed), the renderer redoes the subtrees (perf: a whole-subtree update per rotation was ~1.5 ms per TP unit)
}
function xsaUpd(L) { for (let i = 0; i < L.length; i++) L[i].updateWorldMatrix(false, false); } // a parent-first bone list, matrices only
function xsaPath(top, o) { const P = []; for (let q = o; q && q !== top; q = q.parent) P.push(q); return P.reverse(); } // bones below top down to o
// two-bone IK (minimal swing), world-space target and pole
function xsaIK(R, A, target, pole) {
  const [a, b, c, d, e, el, u1, u2] = R.v, q = R.q; if (!A.up || !A.lo || !A.hand) return;
  const f = R.fast; if (f) { a.setFromMatrixPosition(A.up.matrixWorld); b.setFromMatrixPosition(A.lo.matrixWorld); c.setFromMatrixPosition(A.hand.matrixWorld); } else { A.up.getWorldPosition(a); A.lo.getWorldPosition(b); A.hand.getWorldPosition(c); }
  const L1 = a.distanceTo(b), L2 = b.distanceTo(c); d.subVectors(target, a); let dist = d.length(); if (dist < 1e-5) return; d.divideScalar(dist);
  dist = Math.max(Math.abs(L1 - L2) + 1e-3, Math.min((L1 + L2) * 0.999, dist));
  e.copy(pole).addScaledVector(d, -pole.dot(d)); if (e.lengthSq() < 1e-8) e.set(0, -1, 0); e.normalize();
  const cosA = Math.max(-1, Math.min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist))), sinA = Math.sqrt(1 - cosA * cosA);
  el.copy(a).addScaledVector(d, L1 * cosA).addScaledVector(e, L1 * sinA);
  q.setFromUnitVectors(u1.subVectors(b, a).normalize(), u2.subVectors(el, a).normalize()); xsaRotW(A.up, q, f);
  if (f) { xsaUpd(A.c1); b.setFromMatrixPosition(A.lo.matrixWorld); c.setFromMatrixPosition(A.hand.matrixWorld); } else { A.lo.getWorldPosition(b); A.hand.getWorldPosition(c); } const t = u1.copy(a).addScaledVector(d, dist);
  q.setFromUnitVectors(u2.subVectors(c, b).normalize(), t.sub(b).normalize()); xsaRotW(A.lo, q, f); if (f) xsaUpd(A.c2);
}
function xsaAim(R, A, k, roll) { // knuckles of the hand toward world direction k, then roll about it
  if (!A.hand || !A.mid) return; const u1 = R.v[6], a = R.v[8]; A.hand.getWorldPosition(a); A.mid.getWorldPosition(u1); u1.sub(a).normalize();
  R.q.setFromUnitVectors(u1, k); xsaRotW(A.hand, R.q); if (roll) { R.q.setFromAxisAngle(k, roll); xsaRotW(A.hand, R.q); }
}
// ---- the defuser: our own procedural hand-held device (shared geometry / materials), and its light beam --------------------
// Shape from the refs only (pistol grip, boxy head with a white triangle light on the back face, lens in front): no Riot asset.
function xsaDefG() {
  if (XSPK.dg) return XSPK.dg;
  const tri = new THREE.Shape(); tri.moveTo(0, 0.024); tri.lineTo(-0.022, -0.015); tri.lineTo(0.022, -0.015); tri.lineTo(0, 0.024);
  const beam = new THREE.CylinderGeometry(0.012, 0.075, 1, 16, 1, true); beam.translate(0, -0.5, 0); beam.rotateX(Math.PI / 2); // apex at 0, far end at z = -1
  return (XSPK.dg = { grip: new THREE.BoxGeometry(0.034, 0.125, 0.04), band: new THREE.BoxGeometry(0.036, 0.016, 0.042), stripe: new THREE.BoxGeometry(0.006, 0.09, 0.043),
    head: new THREE.BoxGeometry(0.084, 0.07, 0.088), rim: new THREE.BoxGeometry(0.09, 0.012, 0.094), tri: new THREE.ShapeGeometry(tri), lens: new THREE.CylinderGeometry(0.019, 0.023, 0.012, 14), beam,
    dark: new THREE.MeshLambertMaterial({ color: 0x24272d }), body: new THREE.MeshLambertMaterial({ color: 0x4a4f58 }), light: new THREE.MeshLambertMaterial({ color: 0xd6dbe1 }),
    glow: new THREE.MeshBasicMaterial({ color: 0xf4fbff, side: THREE.DoubleSide }), lensM: new THREE.MeshBasicMaterial({ color: 0xffd9d4 }),
    beamM: new THREE.MeshBasicMaterial({ color: 0xffe2de, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }) });
}
function xsaDefuser(fp) { // origin = the middle of the grip (where the palm closes), +y up the grip, head toward -z (the lens end)
  const G = xsaDefG(), g = new THREE.Group(); g.name = fp ? 'xsa-fp-defuser' : 'xsa-tp-defuser';
  const add = (geo, mat, x, y, z, rx) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rx) m.rotation.x = rx; g.add(m); return m; };
  add(G.grip, G.dark, 0, 0, 0.006); add(G.band, G.body, 0, -0.058, 0.006); add(G.stripe, G.light, 0.016, 0.004, 0.006);
  add(G.head, G.body, 0, 0.097, -0.012); add(G.rim, G.dark, 0, 0.131, -0.012); add(G.tri, G.glow, 0, 0.097, 0.0325); add(G.lens, G.lensM, 0, 0.097, -0.0565, Math.PI / 2);
  g.userData.lens = new THREE.Vector3(0, 0.097, -0.064);
  g.traverse((o) => { if (o.isMesh) { if (typeof XNR !== 'undefined') o.raycast = XNR; if (fp) { o.frustumCulled = false; o.renderOrder = 11; o.castShadow = false; } else o.castShadow = true; } });
  return g;
}
function xsaBeam(fp) { const b = new THREE.Mesh(xsaDefG().beam, xsaDefG().beamM); b.name = 'xsa-beam'; b.frustumCulled = false; b.renderOrder = fp ? 12 : 3; if (typeof XNR !== 'undefined') b.raycast = XNR; return b; }
// point a beam from world point a to world point b (the beam's parent space is used for its transform)
function xsaBeamTo(B, a, b, op) {
  const par = B.parent; if (!par) return; const v = XSPK.bv || (XSPK.bv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(0, 0, -1)]);
  par.updateWorldMatrix(true, false); v[0].copy(a); par.worldToLocal(v[0]); v[1].copy(b); par.worldToLocal(v[1]); const d = v[1].sub(v[0]), L = d.length(); if (L < 0.05) { B.visible = false; return; }
  B.position.copy(v[0]); v[2].setFromUnitVectors(v[3], d.divideScalar(L)); B.quaternion.copy(v[2]); B.scale.set(1, 1, L); B.visible = op > 0.01; XSPK.dg.beamM.opacity = op;
}
// the hand-held Spike's own light materials (cloned from the native glb once it is in: the world Spike's are shared by every clone)
function xsaPropGlow(prop, g) {
  const t = prop.userData.xvDevice; if (!t || !t.root) return; let L = prop.userData.xsaMats;
  if (!L) { L = prop.userData.xsaMats = []; t.root.traverse((o) => { if (o.isMesh && o.material && /Emissive/.test(o.material.name)) { o.material = o.material.clone(); L.push(o.material); } }); }
  if (prop.userData.xsaG === g) return; prop.userData.xsaG = g; for (const m of L) { m.color.setRGB(1 - 0.7 * g, 1 - 0.1 * g, 1 - 0.1 * g); m.emissive.setRGB(0.12 * g, 0.9 * g, 0.85 * g); m.emissiveIntensity = 0.15 + 1.8 * g; }
}
// Pure pose plan (camera space, metres; -z forward, +y up): hand targets, knuckle directions, rolls and the Spike centre for
// action k at t seconds into it, w the in / out blend, bx the defuse bias toward the Spike on screen (camera-space x).
function xsaPlan(k, t, w, bx) {
  const e = xsaEase(w), down = (1 - e) * 0.42, back = (1 - e) * 0.08, P = { k, L: [0, 0, 0], R: [0, 0, 0], kL: [0, -0.55, -1], kR: [0, -0.55, -1], rL: 0, rR: 0, spike: null, sr: null, glow: 0, grip: 0, away: 0, dev: null, dr: null, beam: 0, cam: 0 };
  if (k === 'plant') { // VALORANT (tw9): horizontal in both hands -> lights at 2.0 s, tilt -> thrust down out of view 2.6-3.3 s -> hands away
    const B = XSPK.PT, ig = xsaEase((t - B.IG) / 0.35), tilt = xsaEase((t - B.IG) / B.TILT), push = xsaEase((t - B.PUSH) / B.PUSHD), away = xsaEase((t - B.AWAY) / B.AWAYD);
    const bob = (0.006 * Math.sin(t * 5.2) + 0.003 * Math.sin(t * 8.9)) * (1 - push), sway = 0.005 * Math.sin(t * 2.3) * (1 - push);
    P.spike = [-0.06 + sway, -0.19 + bob - down + 0.035 * tilt * (1 - push) - 0.62 * push, -0.52 + back - 0.2 * push];
    P.sr = [-0.12 - 0.25 * tilt - 0.75 * push, 0.42 - 0.2 * tilt, -1.48 + 0.12 * tilt]; // camera-space Euler (XYZ): lying across the view, right end nearer
    P.glow = 0.07 + 0.93 * ig; P.grip = 0.42; P.away = away; P.cam = XSPK.CAM_PL * Math.sin(Math.PI * push) * (1 - away);
    if (t >= B.HIDE) P.spike = null;
  } else if (k === 'defuse') { // VALORANT (tw2 / tw7 / fandom): one hand, defuser up at lower-left-centre aimed at the Spike, beam to it
    const x = Math.max(-0.2, Math.min(0.2, bx || 0)), dx = Math.max(-0.2, Math.min(-0.07, x - 0.2)), bob = 0.006 * Math.sin(t * 2 * Math.PI * 1.15) + 0.002 * Math.sin(t * 13.7), ad = 0.004 * Math.sin(t * 2 * Math.PI * 0.6);
    P.dev = [dx + ad, -0.13 + bob - down, -0.4 + back]; P.dr = [0.3 + 0.03 * Math.sin(t * 3.1), -0.35 - 1.2 * (x - dx), -0.12];
    P.beam = 0.2 * xsaEase((t - 0.25) / 0.2) * e * (0.9 + 0.1 * Math.sin(t * 31)); P.cam = XSPK.CAM_DF * e;
    P.R = [0.3, -0.85, -0.12]; P.kR = [0, -1, -0.3]; // right hand out of view
  }
  return P;
}
function xsaPose(R, P, S) { // apply a plan to the rig (rig root under the camera; camera space = root.parent space); S: world Spike (defuse beam)
  for (const [o, q, p] of R.bind) { o.quaternion.copy(q); o.position.copy(p); }
  R.root.updateMatrixWorld(true); const par = R.root.parent, K = R.v[4], pole = R.v[5];
  const W = (a, out) => { out.set(a[0], a[1], a[2]); return par ? par.localToWorld(out) : out; };
  const Dir = (a, out) => { out.set(a[0], a[1], a[2]).normalize(); if (par) { par.updateWorldMatrix(true, false); out.transformDirection(par.matrixWorld); } return out; };
  const hand = (s, tgC, kC, roll) => { const tg = W(tgC, R.v[7]); Dir([s === 'L' ? -0.6 : 0.6, -1, 0.2], pole); xsaIK(R, R[s], tg, pole); xsaAim(R, R[s], Dir(kC, K), roll); };
  const own = (o) => { if (par && o.parent !== par) par.add(o); };
  if (P.spike) { own(R.prop); const pr = R.prop; pr.position.set(P.spike[0], P.spike[1], P.spike[2]); pr.rotation.set(P.sr[0], P.sr[1], P.sr[2]); pr.visible = true;
    if (typeof xvDevice === 'function' && !pr.userData.xvDevice) { try { xvDevice(pr, 'spike', 0.8); } catch (e) {} } pr.traverse((o) => { o.frustumCulled = false; o.renderOrder = 11; o.castShadow = false; }); xsaPropGlow(pr, P.glow);
    // the hands at the device's two ends (its long axis, local +y), the lower-x end in the left hand
    const ax = R.v[8].set(0, 1, 0).applyEuler(pr.rotation), h = XSPK.FP_H * P.grip, sg = ax.x > 0 ? 1 : -1, w = P.away;
    const Lp = [P.spike[0] - sg * ax.x * h, P.spike[1] - sg * ax.y * h - 0.035, P.spike[2] - sg * ax.z * h + 0.025], Rp = [P.spike[0] + sg * ax.x * h, P.spike[1] + sg * ax.y * h - 0.035, P.spike[2] + sg * ax.z * h + 0.025];
    for (let i = 0; i < 3; i++) { Lp[i] += ([-0.28, -0.95, -0.15][i] - Lp[i]) * w; Rp[i] += ([0.28, -0.95, -0.15][i] - Rp[i]) * w; }
    hand('L', Lp, [0.55, -0.25, -1], 1.25); hand('R', Rp, [-0.55, -0.25, -1], -1.25);
  } else { R.prop.visible = false;
    if (P.dev) { own(R.dev); own(R.beam); R.dev.position.set(P.dev[0], P.dev[1], P.dev[2]); R.dev.rotation.set(P.dr[0], P.dr[1], P.dr[2]); R.dev.visible = true;
      hand('L', [P.dev[0] - 0.01, P.dev[1] - 0.035, P.dev[2] + 0.035], XSPK.HK || [0.25, 0.35, -1], XSPK.HR != null ? XSPK.HR : 1.6); hand('R', P.R, P.kR, 0);
      if (S) { R.dev.updateMatrixWorld(true); const a = R.dev.localToWorld(R.v[6].copy(R.dev.userData.lens)); xsaBeamTo(R.beam, a, R.v[3].set(S.x, S.y + 0.35, S.z), P.beam); } else R.beam.visible = false;
    } else { for (const s of ['L', 'R']) hand(s, P[s], P['k' + s], P['r' + s]); }
  }
  if (!P.dev) { R.dev.visible = false; R.beam.visible = false; }
}
// ---- first-person tick: own view, or the spectated teammate -------------------------------------------------------------
function xsaGunBack() { // the held weapon as the weapon-switch / ADS paths set it, then its native equip
  try { if (typeof xAfShowGun === 'function') xAfShowGun(); else { knife.visible = rw === 'knife'; gun.visible = rw !== 'knife' && !(typeof ads !== 'undefined' && ads === 2); } } catch (e) {}
  try { if (XV.fp) { XV.fp.kind = null; xvFPPlay(XV.fp, 'equip'); } } catch (e) {}
}
function xsaRigHide(R) { R.root.visible = false; R.prop.visible = false; if (R.dev) R.dev.visible = false; if (R.beam) R.beam.visible = false; }
function xsaFpTick(dt) {
  const F = XSPK.fp; dt = Math.max(0, Math.min(0.1, dt || 0));
  let u = null, kind = '', spec = false;
  if (running && player && player.hp > 0) { u = player; kind = xsaPlayerKind(); }
  else { let a = null; try { a = typeof xspvTarget === 'function' ? xspvTarget() : null; } catch (e) {} if (a) { u = a; spec = true; kind = xsaTpKind(a); } }
  if (u !== F.u) { if (F.rig) xsaRigHide(F.rig); F.w = 0; F.t = 0; F.kind = ''; F.u = u; }
  if (kind) { if (F.kind !== kind) { F.t = 0; F.kind = kind; } F.t += dt; F.w = Math.min(1, F.w + dt / XSPK.IN); if (kind === 'defuse') XSPK.defAt = performance.now(); }
  else if (F.w > 0) { F.t += dt; F.w = Math.max(0, F.w - dt / XSPK.OUT); }
  F.spec = spec; F.on = F.w > 0;
  if (!F.on) { if (F.rig) xsaRigHide(F.rig); F.kind = ''; F.cam = 0;
    if (F.held) { F.held = 0; if (u === player && player && player.hp > 0) xsaGunBack(); } XSPK.last = { on: false, kind: '', spec }; return; }
  // holster: own gun / knife / native weapon rig / ability rig; spectate: the teammate's weapon rig
  if (spec) { try { if (XSPV.F) XSPV.F.root.visible = false; } catch (e) {} }
  else { F.held = 1; gun.visible = false; knife.visible = false; try { if (XV.fp && XV.fp.root) XV.fp.root.visible = false; } catch (e) {} try { if (typeof XAF !== 'undefined' && XAF.cur && XAF.cur.root) XAF.cur.root.visible = false; } catch (e) {} }
  const ag = spec ? (typeof xspvAgent === 'function' ? xspvAgent(u) : 'Jett') : ((typeof J !== 'undefined' && J.pick) || 'Jett');
  const R = xsaRig(ag); if (F.rig && F.rig !== R) xsaRigHide(F.rig); F.rig = R;
  if (!R) { XSPK.last = { on: true, kind: F.kind, spec, rig: false }; return; }
  if (R.root.parent !== camera) camera.add(R.root); R.root.visible = true;
  let bx = 0; const S = xsaSpikeAt(XSPK.sv || (XSPK.sv = new THREE.Vector3())); if (S && F.kind === 'defuse') { camera.updateMatrixWorld(); const c = camera.worldToLocal(S.clone().setY(S.y + 0.4)); if (c.z < -0.05) bx = (c.x / -c.z) * 0.45; }
  const P = xsaPlan(F.kind, F.t, F.w, bx); xsaPose(R, P, F.kind === 'defuse' ? S : null); F.cam = P.cam;
  XSPK.last = { on: true, kind: F.kind, spec, rig: true, w: F.w, t: F.t, plan: P };
}
// ---- third-person layer (every unit with a native rig) ------------------------------------------------------------------
function xsaTpPre(b, M, dt) { // before the stock layer pass: rig yaw toward the Spike while defusing (blend in / out)
  const X = M.sx; if (!X || !X.ub) return; const kind = xsaTpKind(b), S = X.xsa || (X.xsa = { w: 0, t: 0, k: '', yaw: 0, yt: 0, gun0: null, r0: null });
  if (kind) { if (S.k !== kind) { S.k = kind; S.t = 0; } S.t += dt; S.w = Math.min(1, S.w + dt / XSPK.IN); } else if (S.w > 0) { S.t += dt; S.w = Math.max(0, S.w - dt / XSPK.OUT); if (!S.w) S.k = ''; }
  S.kind = kind; S.b = b; if (kind === 'defuse') XSPK.defAt = performance.now();
  const wr = X.contactRoot; if (!wr) return;
  if (S.w > 0 || S.r0 != null) { if (S.r0 == null) S.r0 = wr.rotation.y;
    if (kind === 'defuse') { const P = xsaSpikeAt(XSPK.tv || (XSPK.tv = new THREE.Vector3())); S.yt = 0; if (P && M.m) { M.m.updateWorldMatrix(true, false); const l = M.m.worldToLocal(P.clone()); if (Math.hypot(l.x, l.z) > 0.05) S.yt = Math.atan2(l.x, l.z); } }
    else if (kind) S.yt = 0;
    S.yaw = S.yt * xsaEase(S.w); wr.rotation.y = S.r0 + S.yaw; if (!S.w) { wr.rotation.y = S.r0; S.r0 = null; S.yaw = 0; S.yt = 0; } }
}
function xsaTpRig(X) { // arm chains + spine / head of a native third-person rig (same bone names as the FP arms)
  const b = (n) => X.sc.getObjectByName(n), arm = (s) => ({ up: b(s + '_Shoulder'), lo: b(s + '_Elbow'), hand: b(s + '_Hand'), mid: b(s + '_Middle1') });
  const R = { L: arm('L'), R: arm('R'), sp: b('Spine2'), head: b('Head'), v: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => new THREE.Vector3()), q: new THREE.Quaternion(), w: [0, 1, 2, 3, 4, 5, 6].map(() => new THREE.Vector3()) };
  if (R.sp && R.L.hand && R.R.hand && R.head) { R.fast = true; R.pre = []; const seen = new Set(); // matrices refreshed once after the spine turn: spine -> both arm chains (parent first)
    for (const A of [R.L, R.R]) { for (const o of xsaPath(R.sp, A.up)) if (!seen.has(o)) { seen.add(o); R.pre.push(o); } A.c1 = xsaPath(A.up, A.hand); A.c2 = xsaPath(A.lo, A.hand); if (A.mid) { A.c1 = A.c1.concat(xsaPath(A.hand, A.mid)); A.c2 = A.c2.concat(xsaPath(A.hand, A.mid)); } R.pre.push(...A.c1); } }
  return R;
}
function xsaTpPost(M) { // after the stock post pass: holster the gun; upper body over the kneel clip; the Spike / the defuser in the hands
  const X = M.sx, S = X && X.xsa; if (!S) return;
  const on = S.w > 0;
  if (M.gun) { if (on) { if (S.gun0 == null) S.gun0 = M.gun.visible; M.gun.visible = false; } else if (S.gun0 != null) { M.gun.visible = S.gun0; S.gun0 = null; } }
  const plant = S.k === 'plant' && on, def = S.k === 'defuse' && on;
  if (!plant && S.prop) S.prop.visible = false; if (!def) { if (S.dev) S.dev.visible = false; if (S.beam) S.beam.visible = false; }
  if (!on) return;
  const R = S.rg || (S.rg = xsaTpRig(X)); if (!R.L.hand || !R.R.hand) return;
  const e = xsaEase(S.w), W = R.w, wr = X.contactRoot || M.m; wr.updateWorldMatrix(true, false);
  const fwd = W[0].set(0, 0, 1).transformDirection(wr.matrixWorld).setY(0).normalize(), side = W[1].set(fwd.z, 0, -fwd.x), up = W[2].set(0, 1, 0); // side = the unit's left
  // torso raised out of the clip's forward hunch, head lifted toward the Spike (VALORANT TP refs: upright kneel, looking at it)
  if (R.sp) { R.q.setFromAxisAngle(side, (XSPK.SPA != null ? XSPK.SPA : S.k === 'plant' ? -0.42 : -0.56) * e); xsaRotW(R.sp, R.q); }
  if (R.head) { R.q.setFromAxisAngle(side, (XSPK.HDA != null ? XSPK.HDA : S.k === 'plant' ? 0.12 : 0.06) * e); xsaRotW(R.head, R.q); }
  if (R.fast) xsaUpd(R.pre);
  const shL = W[3].setFromMatrixPosition(R.L.up.matrixWorld), shR = W[4].setFromMatrixPosition(R.R.up.matrixWorld), chest = W[5].addVectors(shL, shR).multiplyScalar(0.5), pole = W[6];
  const reach = (A, tgt, pl) => { pole.copy(pl); xsaIK(R, A, tgt, pole); };
  if (plant) {
    if (!S.prop) { S.prop = new THREE.Mesh(spike.geometry, spike.material.clone()); S.prop.name = 'xsa-tp-spike'; S.prop.castShadow = true; if (typeof XNR !== 'undefined') S.prop.raycast = XNR; }
    if (S.prop.parent !== M.m) M.m.add(S.prop); if (typeof xvDevice === 'function' && !S.prop.userData.xvDevice) { try { xvDevice(S.prop, 'spike', 0.8); } catch (er) {} }
    const hold = 1 - xsaEase((S.t / XSPK.PLANT - 0.05) / 0.2); // first ~0.8 s carried in the hands at the chest, then set on the floor in front
    const loc = W[3].copy(fwd).multiplyScalar(0.5 + 0.05 * (1 - hold)).add(M.m.getWorldPosition(W[4])); M.m.worldToLocal(loc);
    S.prop.position.set(loc.x, 0.4 + 0.42 * hold, loc.z); S.prop.rotation.set(0, Math.atan2(fwd.x, fwd.z), 0); S.prop.visible = true; S.prop.updateWorldMatrix(true, false);
    const c = S.prop.getWorldPosition(W[5]), top = c.y + 0.4 * (1 - hold) + 0.05 * hold, tap = 0.025 * Math.max(0, Math.sin(S.t * 2 * Math.PI * 1.4)) * (1 - hold);
    const tL = W[3].copy(c).addScaledVector(side, 0.16 + 0.06 * hold).addScaledVector(fwd, -0.06); tL.y = top - tap; reach(R.L, tL, W[6].copy(side).multiplyScalar(0.6).addScaledVector(up, -1));
    const tR = W[4].copy(c).addScaledVector(side, -0.16 - 0.06 * hold).addScaledVector(fwd, -0.06); tR.y = top; reach(R.R, tR, W[6].copy(side).multiplyScalar(-0.6).addScaledVector(up, -1));
    S.pw = M.m.localToWorld(S.prop.position.clone()); XSPK.lastPl = { b: S.b, x: S.pw.x, z: S.pw.z, at: performance.now() };
  } else if (def) { // the defuser held out in front at chest height toward the Spike (left hand), its beam on the Spike
    if (!S.dev) { S.dev = xsaDefuser(false); S.dev.scale.setScalar(1.25); S.beam = xsaBeam(false); }
    if (S.dev.parent !== M.m) M.m.add(S.dev); if (S.beam.parent !== M.m) M.m.add(S.beam);
    const sp = xsaSpikeAt(R.v[8]), bob = 0.012 * Math.sin(S.t * 2 * Math.PI * 1.1);
    const tL = W[3].copy(chest).addScaledVector(fwd, 0.4 * e).addScaledVector(up, -0.2 + bob).addScaledVector(side, 0.04); reach(R.L, tL, W[6].copy(side).multiplyScalar(0.7).addScaledVector(up, -1));
    const tR = W[4].copy(R.L.hand.getWorldPosition(W[4])).addScaledVector(fwd, -0.07).addScaledVector(up, -0.07).addScaledVector(side, -0.07); reach(R.R, tR, W[6].copy(side).multiplyScalar(-0.7).addScaledVector(up, -1)); // the other hand steadies it from below
    const hp = R.L.hand.getWorldPosition(W[4]), dp = W[5].copy(hp).addScaledVector(fwd, 0.04).addScaledVector(up, 0.02); M.m.worldToLocal(dp); S.dev.position.copy(dp); S.dev.visible = true;
    const aim = W[6]; if (sp) aim.set(sp.x, sp.y + 0.35, sp.z); else aim.copy(hp).addScaledVector(fwd, 1).addScaledVector(up, -0.5);
    const dw = S.dev.getWorldPosition(W[0].set(0, 0, 0)); S.dev.lookAt(W[2].copy(dw).multiplyScalar(2).sub(aim).setY(dw.y + 0.25 * (dw.y - aim.y))); // -z (the lens) toward the Spike, grip kept fairly upright
    S.dev.updateMatrixWorld(true); xsaBeamTo(S.beam, S.dev.localToWorld(W[1].copy(S.dev.userData.lens)), aim, sp ? 0.18 * xsaEase((S.t - 0.3) / 0.25) * e : 0);
  }
}
// ---- the planted Spike stays where the hands put it ---------------------------------------------------------------------
function xsaWorldTick() {
  let st = ''; try { st = mode === 'five' && FV.sp ? FV.sp.st : ''; } catch (e) {}
  if (st === 'plant' && XSPK.prevSt === 'carry') { // the plant just finished: the hands' spot (third person) or XSPK.DROP in front of me
    XSPK.off = null; const s = FV.sp, L = XSPK.lastPl, now = performance.now();
    if (XSPK.fp.kind === 'plant' && XSPK.fp.u === player && XSPK.fp.w > 0) XSPK.off = { x: player.x - Math.sin(yaw) * XSPK.DROP, z: player.z - Math.cos(yaw) * XSPK.DROP };
    else if (L && now - L.at < 600) XSPK.off = { x: L.x, z: L.z };
    if (XSPK.off && !(Math.hypot(XSPK.off.x - s.x, XSPK.off.z - s.z) <= 0.9)) XSPK.off = null; if (XSPK.off) { XSPK.off.sx = s.x; XSPK.off.sz = s.z; }
  }
  if (st === 'plant' && XSPK.prevSt === 'carry') XSPK.popT = 0;
  if (st !== 'plant' || (XSPK.off && (FV.sp.x !== XSPK.off.sx || FV.sp.z !== XSPK.off.sz))) XSPK.off = null; /* a new plant (another round) starts clean */ XSPK.prevSt = st;
  try { if (typeof fsM !== 'undefined' && fsM) { const pt = XSPK.popT; if (pt != null) XSPK.popT = pt + (XSPK.wdt || 0.016); const pe = pt == null ? 1 : xsaEase(pt / 0.35), pop = pt == null || pe >= 1 ? 1 : 0.72 + 0.28 * pe + 0.05 * Math.sin(Math.PI * pe); if (pe >= 1) XSPK.popT = null;
    for (const c of fsM.children) { c.position.x = XSPK.off ? XSPK.off.x - fsM.position.x : 0; c.position.z = XSPK.off ? XSPK.off.z - fsM.position.z : 0;
      if (c.name === 'valorant-device') { const s0 = c.userData.xsaS0 || (c.userData.xsaS0 = c.scale.y); c.scale.y = s0 * pop; } } } } catch (e) {}
}
// ---- the planted Spike while defused / after a defuse (wraps xSpkTick, the Phase 2C tint / halo pass) -------------------
// fandom Spike page: "The spike's lights, usually light blue during countdown, turn red and the spike's outer casing begins to
// rise up from the floor to the top of the spike ... cancel: lights back to blue, casing falls back down; past 3.5 s the
// casing only falls to halfway". Our casing is our own band (dark open ring + a thin red-lit lip) moved along the native Spike.
function xsaCasing() {
  if (XSPK.cas) return XSPK.cas;
  const g = new THREE.Group(); g.name = 'xsa-casing';
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.05, 0.055, 28, 1, true), new THREE.MeshLambertMaterial({ color: 0x1c1e23, side: THREE.DoubleSide }));
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1, 0.014, 4, 36), new THREE.MeshBasicMaterial({ color: 0xff3a44 })); lip.rotation.x = Math.PI / 2; lip.position.y = 0.03;
  g.add(band, lip); g.traverse((o) => { if (o.isMesh) { o.castShadow = false; if (typeof XNR !== 'undefined') o.raycast = XNR; } }); g.visible = false; XSPK.cas = g; XSPK.lipM = lip.material; return g;
}
function xsaDefTick(dt) { // -> XSPK.dst = { on: a defuse is running now, p: 0..1 progress, done: the Spike was defused }
  const D = XSPK.dst || (XSPK.dst = { on: false, p: 0, done: false, loc: 0, x: 0, y: 0, z: 0 }); let s = null; try { s = mode === 'five' && xFvOK && FV.sp ? FV.sp : null; } catch (e) {}
  const st = s ? s.st : '', now = performance.now(); D.on = st === 'plant' && now - (XSPK.defAt || -1e9) < 160;
  if (st === 'plant') { D.done = false; if (D.on) D.loc = Math.min(XSPK.DEFUSE, D.loc + dt); else D.loc = D.loc >= XSPK.DEFUSE / 2 ? XSPK.DEFUSE / 2 : 0; // online clients: no server dt -> mirror the rule
    const sd = +s.dt || 0; D.p = Math.min(1, (sd > 0 || !xsaClient() ? sd : D.loc) / XSPK.DEFUSE); D.x = s.x; D.y = s.y || 0; D.z = s.z; if (XSPK.off) { D.x = XSPK.off.x; D.z = XSPK.off.z; } }
  else if (st === 'done' && XSPK.prevDef === 'plant' && (D.p > 0.9 || (+s.dt || 0) >= XSPK.DEFUSE - 0.05)) { D.done = true; D.p = 1; D.on = false; }
  else if (st !== 'done') { D.done = false; D.p = 0; D.loc = 0; D.on = false; }
  XSPK.prevDef = st; return D;
}
function xsaDeadSpike(D) { // a defused Spike stays where it was (fsM is hidden by the round code): a lights-off copy of the native device
  let g = XSPK.dead; if (!D.done) { if (g) g.visible = false; return; }
  if (!g) { let src = null; try { for (const c of fsM.children) if (c.name === 'valorant-device') src = c; } catch (e) {} if (!src) return; g = XSPK.dead = new THREE.Group(); g.name = 'xsa-defused-spike'; const cl = src.clone(true); cl.position.set(src.position.x - (src.parent === fsM ? 0 : 0), src.position.y, src.position.z); g.add(cl); g.userData.cl = cl; scene.add(g); }
  if (g.parent !== scene) scene.add(g); g.position.set(D.x, D.y + 0.4, D.z); g.userData.cl.position.x = 0; g.userData.cl.position.z = 0; g.visible = true;
}
if (typeof xSpkTick === 'function') { const k0 = xSpkTick; xSpkTick = function (fuse, planted, v, dt) {
  const r = k0.apply(this, arguments);
  try { const D = xsaDefTick(dt || 0), C = xsaCasing(); const show = (planted && fuse > 0 && D.p > 0.001) || D.done;
    if (show) { if (C.parent !== scene) scene.add(C); const h = 0.07 + 0.56 * D.p, r0 = 0.25 - 0.1 * D.p; C.position.set(D.x, D.y + h - 0.03, D.z); C.scale.set(r0, 1, r0); C.visible = true; XSPK.lipM.color.setHex(D.on ? 0xff3a44 : D.done ? 0x2a2c31 : 0x7fe9e0); }
    else C.visible = false;
    if (planted && fuse > 0 && D.on && !(typeof XS2C !== 'undefined' && XS2C.b)) { const k = 0.78 + 0.22 * Math.sin(performance.now() / 1000 * 2 * Math.PI * 2.2); xs2cTint(1.0 * k, 0.1 * k, 0.12 * k, 1.5); if (XS2C.hm) XS2C.hm.color.setRGB(1, 0.18, 0.2); }
    xsaDeadSpike(D);
  } catch (e) { if (!XSPK.err) XSPK.err = String(e); }
  return r; }; }
// ---- hooks --------------------------------------------------------------------------------------------------------------
{ const a0 = xUbAnim; xUbAnim = function (b, M, sp, dt) { try { if (dt) xsaTpPre(b, M, dt); } catch (e) { if (!XSPK.err) XSPK.err = String(e); } return a0.apply(this, arguments); }; }
{ const p0 = xUbPost; xUbPost = function (M) { const r = p0.apply(this, arguments); try { xsaTpPost(M); } catch (e) { if (!XSPK.err) XSPK.err = String(e); } return r; }; }
{ const v0 = vmTick; vmTick = function (dt) { const r = v0.apply(this, arguments); try { XSPK.wdt = Math.max(0, Math.min(0.1, dt || 0)); xsaWorldTick(); xsaFpTick(dt); } catch (e) { if (!XSPK.err) { XSPK.err = String(e); console.warn('spike anim', e); } } return r; }; }
if (typeof vfCamDip === 'function') { const c0 = vfCamDip; vfCamDip = function (dt) { const y = c0.apply(this, arguments); try { const F = XSPK.fp; if (F.on && !F.spec && F.u === player) return y - Math.max(0, (F.cam || 0) - (player.ch || 0)); } catch (e) {} return y; }; }
if (typeof xObsEye === 'function') { const o0 = xObsEye; xObsEye = function (a) { const e = o0.apply(this, arguments); try { const F = XSPK.fp; if (F.on && F.spec && F.u === a) e.y -= xsaEase(F.w) * XSPK.SPEC_DROP; } catch (er) {} return e; }; }
// online: snapshot row [26] -> u.xsa (a fogged row: 0); P2P host rows carry [26] (neutral fill for the server-only fields)
if (typeof mpCliSnap === 'function') { const s0 = mpCliSnap; mpCliSnap = function (m) { const r = s0.apply(this, arguments); try { if (m && Array.isArray(m.u)) { const by = new Map(); for (const u of bots.concat(allies)) if (u && u.nid != null) by.set(u.nid, u); for (const e of m.u) { if (!Array.isArray(e) || e[0] === MP.me) continue; const u = by.get(e[0]); if (u) u.xsa = e[22] === 1 ? 0 : e[26] === 1 || e[26] === 2 ? e[26] : 0; } } } catch (e) {} return r; }; }
function xsaRow(e, k) { while (e.length < 26) { const i = e.length; e.push(i === 21 ? -1 : i >= 22 ? 0 : null); } e[26] = k; return e; }
if (typeof mpEnts === 'function') { const e0 = mpEnts; mpEnts = function () { const E = e0.apply(this, arguments); try { const by = new Map(); for (const u of allies.concat(bots)) if (u) by.set(u.nid, u); E.forEach((e, i) => { const u = i === 0 ? player : by.get(e[0]), k = u ? xsaFvKind(u) : ''; if (k) xsaRow(e, k === 'plant' ? 1 : 2); }); } catch (er) {} return E; }; }
// ---- END SPIKE PLANT DEFUSE ANIM ----
