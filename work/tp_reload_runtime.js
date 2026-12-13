// ---- TP ROCKLAN RELOAD ----
// Third-person weapon-part animations: the gun's OWN authored motion (revolver cylinder, pump, bolt, magazine),
// from the fan-extracted Rocklan GNTP_* set. The held guns bake to static meshes at load (xvStatic: one draw call
// per part, no skeleton), so an authored clip can only play on a rigged clone stood in for the held gun while the
// motion runs; the static gun returns after. The character's arms stay procedural (xgReload above does the
// support-hand magazine work; there are no authored character-arm reload clips in the pack) — this adds the
// WEAPON's motion only. Reload scrubs by the grip's own progress (G.rp, stashed in xgPose); equip is a one-shot
// on weapon swap; fire plays the authored action cycle two ways: per shot for the slow pump / lever / bolt guns
// (the shot interval covers >= 60% of the clip, so each restart reads as a fresh cycle), and as a continuous
// natural-speed loop while shots keep landing for the fast guns (62-285 ms intervals make a per-shot cycle
// impossible and 15x rate adaptation would alias to a blur); a released trigger plays out the current cycle.
// Donor glbs are LOCAL-ONLY converted assets (work/build_rocklan_tp_reload.cjs, models/valorant/animations/
// tp-rocklan-reload-<gun>.glb); where a donor is absent the procedural gun carries on. 12 of 20 reloadable guns
// have GNTP data; the other 8 use their GN_<Gun> weapon-part clips (below).
var XRWB = { gen: 0, don: {}, load: {}, state: typeof WeakMap !== 'undefined' ? new WeakMap() : new Map() };
var XRW_GUNS = {};
['Bucky', 'Bulldog', 'Classic', 'Frenzy', 'Ghost', 'Judge', 'Marshal', 'Operator', 'Phantom', 'Sheriff', 'Stinger', 'Vandal'].forEach((w) => { XRW_GUNS[w] = { donor: 'animations/tp-rocklan-reload-' + w.toLowerCase(), src: w.toLowerCase() }; });
// No GNTP data for these 8 (feel lane 2026-12-03): their own GN_<Gun> clips (the first-person weapon-part Equip / Fire / Reload in the
// pack, tracked) drive the same rigged stand-in. Every GN_<Gun> track targets a bone the <gun>.glb rig carries (checked for all 8: same
// part names, Skeleton / Root stripped below), and the parts move in the gun's own space, so the third-person gun runs its real
// magazine / bolt / cylinder motion instead of staying static.
['Ares', 'Bandit', 'Guardian', 'Odin', 'Outlaw', 'Shorty', 'Spectre', 'Warden'].forEach((w) => { XRW_GUNS[w] = { donor: 'animations/GN_' + w, src: w.toLowerCase(), gn: 1 }; });
// Detachable box magazines on the third-person donor rigs. Per-round weapons and the revolving cylinder keep their authored tracks.
const XRW_BOX = new Set(['Vandal', 'Phantom', 'Bulldog', 'Guardian', 'Spectre', 'Stinger', 'Odin', 'Ghost', 'Frenzy', 'Classic', 'Bandit', 'Operator', 'Warden', 'Ares', 'Judge']);
var XRW_FIRE = { Bucky: 1, Marshal: 1, Operator: 1 }; // pump / lever / bolt: the action cycling is the visible part, one shot a second or slower
var XRW_LOOP = { Stinger: 0.062, Ghost: 0.148, Judge: 0.285 }; // fire interval in seconds (server weapons.json): the action loops while shots land inside 1.6x it
function xrwPartClip(clip, w) {
  const c = clip.clone();
  c.tracks = c.tracks.filter(tr => !/^(Skeleton|Root)(?:_\d+)?\./.test(tr.name));
  // Ghost carries a second skeleton for its suppressor. GLTFLoader may name the
  // donor's pistol muzzle Muzzle_1, which otherwise binds to the suppressor.
  if (w === 'Warden') c.tracks = c.tracks.filter(tr => !/^Stat_TrackSocket\./.test(tr.name));
  if (w === 'Ghost') for (const tr of c.tracks) if (/^Muzzle_1\./.test(tr.name)) tr.name = tr.name.replace(/^Muzzle_1/, 'Muzzle');
  return c;
}
function xrwKick(w) { // start the donor + rigged source load once; undefined = in flight, null = unavailable
  if (XRWB.don[w] !== undefined || XRWB.load[w]) return;
  const D = XRW_GUNS[w];
  XRWB.load[w] = Promise.all([xvLoad(D.donor).catch(() => null), xvLoad(D.src).catch(() => null)]).then(([don, src]) => {
    const A = don && don.animations ? don.animations : [];
    // Every donor clip carries a STATIC Skeleton root track (~180 deg off the src rig's rest pose, verified
    // constant across all 12 donors and all clips) and a Root track (identity-equivalent): no motion, just a
    // conflicting absolute root pose that stood the whole gun muzzle-up in place of the held gun. Strip both;
    // the real motion lives on the part bones (Bolt, Magazine, Trigger, ...), which match the src rig's rest.
    const pick = (re, no) => { const c = A.find((x) => re.test(x.name) && !(no && no.test(x.name))); return c ? xrwPartClip(c,w) : null; };
    // FireAdd clips bake as absolute poses (per-bone track magnitudes sit at rest scale with motion only on the
    // moving parts), so one is a fine fallback.
    const K = src && src.scene ? { src, reload: pick(/Reload/i), equip: pick(/Equip/i), fire: pick(/Fire(?!.*Add)/i, /Zoomed/i) || pick(/Fire/i, /Zoomed/i) } : null;
    XRWB.don[w] = K && (K.reload || K.equip || K.fire) ? K : null;
    xrwWarm(w);
  }, () => { XRWB.don[w] = null; });
}
// Shader warm-up (lag when shot at, 28 Nov 2026): the rigged stand-in is a SkeletonUtils clone of the native gun with its
// own glTF (MeshStandard, skinned) materials, which nothing had drawn before. Its programs were built and linked on the
// frame a bot first reloaded / fired a pump-bolt-lever gun / swapped weapons, i.e. in the middle of a fight (measured:
// BasePistol_S0_MI, Silencer_S0_MI, Tritium_MI linking 8-11 ms each on a cool M1, 70-113 ms when it was hot). So every
// donor is fetched when the map warms up (xrwPrefetch from xPrecompile) and its rig is compiled off the critical path
// with compileAsync against the live scene (same lights / fog / output as the real draw), once per map.
function xrwWarm(w) {
  const K = XRWB.don[w];
  if (!K || K.warm === XRWB.gen || typeof renderer === 'undefined' || !renderer || !renderer.compileAsync || typeof scene === 'undefined' || typeof camera === 'undefined' || !THREE.SkeletonUtils) return;
  K.warm = XRWB.gen;
  try {
    const sc = THREE.SkeletonUtils.clone(K.src.scene);
    try { xvConstraints(sc, (typeof XV !== 'undefined' && XV.config && XV.config[w.toLowerCase()]) || null, false); } catch (e) {}
    const p = renderer.compileAsync(sc, camera, scene); if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
function xrwPrefetch() { XRWB.gen++; for (const w in XRW_GUNS) { if (XRWB.don[w] === undefined) xrwKick(w); else xrwWarm(w); } }
function xrwDrop(M, S) { if (S.rig && S.rig.parent) S.rig.parent.remove(S.rig); S.rig = null; S.rigW = null; S.mode = null; if (S.hid && M.gun) M.gun.visible = true; S.hid = false; }
function xrwRig(M, S, K, w) { // (re)build the rigged stand-in for the gun w (mode survives the rebuild; only xrwPose's own transitions end a motion)
  const mode = S.mode; xrwDrop(M, S); S.mode = mode;
  const sc = THREE.SkeletonUtils.clone(K.src.scene);
  try { xvConstraints(sc, (typeof XV !== 'undefined' && XV.config && XV.config[w.toLowerCase()]) || null, false); } catch (e) {}
  // The held model is normalized under the template's inner transform (native -X to gun -Z,
  // scaled and translated to the bore). Keep that frame when swapping to the animated mesh.
  // Otherwise the gun appears away from the IK hands for the whole reload.
  const container = new THREE.Group(), transform = new THREE.Group();
  const current = M.gun.getObjectByName('xglb'), model = current?.children[0] || (typeof XGM !== 'undefined' && XGM.T[w]?.children[0]);
  if (model) { transform.position.copy(model.position); transform.quaternion.copy(model.quaternion); transform.scale.copy(model.scale); }
  container.add(transform); transform.add(sc);
  if (current) for (const part of current.children) if (part.userData.xGmAdd) container.add(part.clone());
  S.mx = new THREE.AnimationMixer(sc); S.act = null; S.clip = null; S.rig = container; S.rigW = w;
  S.mag = XRW_BOX.has(w) ? sc.getObjectByName('Magazine_Main') : null; S.magLocal = null; S.judgeLoaded = false; S.magSeat = S.mag?.position.clone();
  if (S.mag) { const extra = sc.getObjectByName('Magazine_Extra'); if (extra) extra.scale.setScalar(1e-5); }
}
function xrwPlay(S, clip, t) { if (S.clip !== clip) { S.mx.stopAllAction(); S.act = S.mx.clipAction(clip); S.act.play(); S.clip = clip; } S.act.time = Math.max(0, Math.min(clip.duration - 0.001, t)); S.mx.update(0); }
function xrwShow(M, S) {
  if (S.rig.parent !== M.gun.parent) M.gun.parent.add(S.rig); // the held gun can be re-parented mid-motion (swap, holster)
  S.rig.position.copy(M.gun.position); S.rig.quaternion.copy(M.gun.quaternion); S.rig.scale.copy(M.gun.scale); // xgPose just solved this transform
  S.rig.visible = true; if (M.gun.visible) { M.gun.visible = false; S.hid = true; }
}
function xrwPose(M, dt) {
  if (!M || !M.sx) return;
  const X = M.sx, G = X.grip;
  // reload cancelled server-side (a shot interrupted it: the row's clock dropped to 0 with the gesture still
  // running): cut the reload override so the gun snaps back to the aim pose instead of playing out a lie.
  if (M && M.unit && M.unit.xAmCut) { M.unit.xAmCut = 0; if (X && X.uo === 'reload') { X.uo = null; X.ut = 0; } }
  let S = XRWB.state.get(M);
  const D = M && XRW_GUNS[M.w], K = D ? XRWB.don[M.w] : null;
  if (D && K === undefined) xrwKick(M.w);
  // shots: pump / lever / bolt guns cycle the action per shot, fast guns keep it looping (the TP driver bumps
  // X.shots on every server shot event)
  if (K && K.fire && (XRW_FIRE[M.w] || XRW_LOOP[M.w]) && X && S && X.shots > S.shots) {
    S.shots = X.shots;
    if (S.mode !== 'reload') {
      if (XRW_FIRE[M.w]) { S.mode = 'fire'; S.t = 0; }
      else { if (S.mode !== 'fireloop') { S.mode = 'fireloop'; S.t = 0; } S.quiet = 0; S.stopAt = 0; }
    }
  }
  // The detachable-magazine donors move the magazine away from the arm's reach.
  // Let the solved support hand drive it; keep the other authored parts.
  if (XRW_BOX.has(M.w) && K?.reload && !K.boxReload) {
    const c = K.reload.clone(); c.tracks = c.tracks.filter(t => !/^Magazine(?:_Main|_Extra)?\./.test(t.name) && !(M.w === 'Judge' && /^(?:Bullet[1-6]?|Mag_Rotator)\./.test(t.name)));
    K.boxReload = c;
  }
  const rl = !!(D && K && K.reload && G && G.rl && G.rp >= 0 && !M.dead && M.gun && M.gun.parent);
  if (!S) { S = { rig: null, rigW: null, hid: false, mode: null, t: 0, shots: X ? X.shots : 0, clip: null, act: null, mx: null }; XRWB.state.set(M, S); }
  if (rl) {
    if (!S.rig || S.rigW !== M.w) xrwRig(M, S, K, M.w);
    S.mode = 'reload';
    const clip = K.boxReload || K.reload;
    xrwPlay(S, clip, G.rp * clip.duration);
    xrwShow(M, S);
    if (M.w === 'Judge' && S.mag && !S.judgeLoaded) {
      // The donor animates the visible stack separately; keep it in the drum that the support hand carries.
      const donorRoot = S.mag.parent;
      for (let i=1;i<=6;i++) {
        const shell=donorRoot.getObjectByName('Bullet'+i);
        if (shell && shell.parent !== S.mag) S.mag.attach(shell);
      }
      S.judgeLoaded=true;
    }
    if (S.mag && G.magPath && xgGrip(M)?.mag) {
      // IK and the magazine share a world-space path. Assign after the mixer
      // has sampled its other parts and the animated holder has been placed.
      const q = S.mag.parent, v = S.magLocal || (S.magLocal = new THREE.Vector3());
      const blend=xgMagFollow(G.rp);
      v.copy(G.magPath); q.worldToLocal(v);
      S.mag.position.copy(S.magSeat).lerp(v,blend);
    }
    return;
  }
  if (S.mode === 'reload') xrwDrop(M, S); // reload over (or cut): the static gun comes back
  if (!D || !K || M.dead || !M.gun || !M.gun.parent) { if (S.rig) xrwDrop(M, S); return; }
  if (S.mode === 'fireloop') { // fast gun: the action cycles continuously while shots land; release plays out the cycle
    const clip = K.fire;
    if (!clip) { S.mode = null; return; }
    if (!S.rig || S.rigW !== M.w) xrwRig(M, S, K, M.w);
    const step = Math.min(0.1, dt || 1 / 60);
    S.t += step; S.quiet = (S.quiet || 0) + step;
    if (!S.stopAt && S.quiet > XRW_LOOP[M.w] * 1.6) S.stopAt = (Math.floor(S.t / clip.duration) + 1) * clip.duration;
    if (S.stopAt && S.t >= S.stopAt) { xrwDrop(M, S); return; }
    xrwPlay(S, clip, S.t % clip.duration); xrwShow(M, S); return;
  }
  if (S.mode === 'equip' || S.mode === 'fire') {
    const clip = S.mode === 'equip' ? K.equip : K.fire;
    if (!clip) { S.mode = null; return; }
    if (!S.rig || S.rigW !== M.w) xrwRig(M, S, K, M.w);
    S.t += Math.min(0.1, dt || 1 / 60);
    if (S.t >= clip.duration) { xrwDrop(M, S); return; }
    xrwPlay(S, clip, S.t); xrwShow(M, S);
  } else if (S.rig) xrwDrop(M, S);
}
// Each wrapper installs once (index.html carried this block twice until 28 Nov 2026: xrwPose ran twice per unit per frame,
// so equip / fire clips advanced at double speed and the pose cost doubled).
if (!xgPose.xrw) { const xgPoseTp = xgPose; xgPose = function (M, dt) { const r = xgPoseTp.apply(this, arguments); try { xrwPose(M, dt); } catch (e) {} return r; }; xgPose.xrw = 1; }
// weapon swap: the new gun rides in with its authored equip motion (xgHeldSync replaces the held gun on a change)
if (typeof xgHeldSync !== 'function' || !xgHeldSync.xrw) { const xgHeldTp = typeof xgHeldSync === 'function' ? xgHeldSync : null; if (xgHeldTp) { xgHeldSync = function (M) { const w0 = M && M.w; const r = xgHeldTp.apply(this, arguments); try { if (M && M.w !== w0 && XRW_GUNS[M.w] && !M.dead) { xrwKick(M.w); let S = XRWB.state.get(M); if (!S) { S = { rig: null, rigW: null, hid: false, mode: null, t: 0, shots: M.sx ? M.sx.shots : 0, clip: null, act: null, mx: null }; XRWB.state.set(M, S); } if (S.mode !== 'reload') { S.mode = 'equip'; S.t = 0; } /* donor still loading: xrwPose picks the pending equip up when it lands; a donor without an equip clip clears the mode */ } } catch (e) {} return r; }; xgHeldSync.xrw = 1; } }
// the grip skips dead units (xUbPost wrapper above), so a motion interrupted by death would leave the rigged stand-in frozen on the corpse: drop it here instead
if (!xUbPost.xrw) { const xUbPostTp = xUbPost; xUbPost = function (M) { const r = xUbPostTp.apply(this, arguments); try { if (M && M.dead) { const S = XRWB.state.get(M); if (S && S.rig) xrwDrop(M, S); } } catch (e) {} return r; }; xUbPost.xrw = 1; }
// Online reload clock: server rows carry [27] = reload seconds remaining (server/src/simulation.js rows()). A 0 -> >0
// edge becomes the same xAmRn magazine-start counter offline BOT AMMO sets, so remote reloads play for the server's
// own remaining time; a mid-reload join starts the gesture at the ELAPSED offset (xAmEl, consumed by the grip as
// G.re), not from zero. A >0 -> 0 drop while the gesture still runs marks a cancel (xAmCut): the shot that
// interrupted the reload is already out, and the pose follows instead of playing the reload to its end.
// Without the field (an older server) the every-magazine's-worth-of-shots guess in xUbAnim stays.
if (typeof mpCliSnap === 'function' && !mpCliSnap.xrw) { const mpCliSnapRl = mpCliSnap; mpCliSnap = function (m) { const r = mpCliSnapRl.apply(this, arguments); try { if (m && Array.isArray(m.u)) { let by = null; for (const e of m.u) { if (!Array.isArray(e) || e[0] === MP.me) continue; if (!by) { by = new Map(); for (const u of bots.concat(allies)) if (u && u.nid != null) by.set(u.nid, u); } const u = by.get(e[0]); if (!u) continue; if (e[22] === 1 || !Number.isFinite(e[27])) { if (u.rlOn) { u.rlOn = 0; u.xAmCut = 1; } continue; } if (e[27] > 0) { if (!u.rlOn) { u.rlOn = 1; u.xAmRn = (u.xAmRn || 0) + 1; u.xAmRd = Math.min(5, e[27] + 0.05); try { const W = WEAP[e[11]]; if (W && W.rld > e[27]) u.xAmEl = W.rld - e[27]; } catch (e2) {} } } else if (u.rlOn) { u.rlOn = 0; u.xAmCut = 1; } } } } catch (e) {} return r; }; mpCliSnap.xrw = 1; }
// map warm-up: fetch every donor and compile its rig while the loading screen is up
if (typeof xPrecompile === 'function' && !xPrecompile.xrw) { const xPrecompileTp = xPrecompile; xPrecompile = function () { const r = xPrecompileTp.apply(this, arguments); try { xrwPrefetch(); } catch (e) {} return r; }; xPrecompile.xrw = 1; }
// ---- END TP ROCKLAN RELOAD ----
