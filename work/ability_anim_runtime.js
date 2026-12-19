// ---- ABILITY ANIM ----
// Ability animations that were missing (user: "some agents' abilities don't have animations"; audit work/abil_anim_audit.cjs,
// matrix work/validation/ability-anim-matrix.md). Installed by work/install_valorant.py near the end, so its xUbPost /
// xgTarget / xAfTick / jKey / mpFx-side wrappers are the outermost ones and every layer below them is untouched.
// THIRD PERSON. Every unit cast was one random generic one-shot (xCaBotGo: OverhandThrow or Spell_Simple_Shoot, 50 / 50) with
// the gun kept in the hand, and the relay path (xEqTpGo) threw a ReferenceError (xEqType was deleted with the legacy
// viewmodel in f95aa9e, so the typed throw / cast never ran; mpFx's try swallowed it). Now a cast plays a procedural upper-body
// pose typed by how Valorant casts that ability (XABA_TY): the gun is holstered (hidden) for the cast, the arms are solved with
// the weapon grip's own two-bone IK (xgIK / xgHandQ, as the Blade Storm hands and the Spike plant do) through per-style key
// poses (wind-up -> release -> recover), the torso twists / leans with them, and everything hands back exactly to the gun pose
// (bones restored before each mixer pass by the grip's save set; the grip is off while the pose runs). Upper-body arm and
// spine bones only, after xUbPost: locomotion (legs, pelvis, gait, foot planting) is never written.
// Triggers: online / P2P relays (mpFx -> xEqTpGo, fixed), offline bot abilities (xBUse inside botAb = the bot's charge
// spent, typed by its agent and key), offline bot ults (the shared FEEL ult charge XU.c dropping to 0). Blade Storm (its
// own pose, ability_fp_runtime) and units planting / defusing / on a rope are left alone.
// FIRST PERSON. Two holes in the ability viewmodel (ABILITY FIRST PERSON) are filled: (1) ONLINE, the keys the trusted server
// casts straight from the press (server_runtime netAbilityKey: Jett Updraft / Tailwind, Reyna Devour / Dismiss / Empress,
// Skye Regrowth, ...) sent the intent and returned before the page's quick-cast gesture (XCA, started on a local kit change)
// could see a change, so the arms never moved; now a sent cast the kit could make starts the same quick cast. (2) Omen From
// the Shadows (offline and online): picking the spot on the map and the 4 s shadow channel showed the gun; now the ability arms
// draw and hold the shadow orb while picking, cast as the channel starts and hold it through the channel.
var XABA = { n: 0, err: null, sent: null, ftsT: 0, fp: { on: false, t: 0, ph: "", ch: 0, k: "" }, live: [] };
// how each ability is cast in Valorant (third person): throw (overhand), under (underhand roll / toss), cast (hand pushed out
// from the shoulder), flick (side flick from the chest), place (lean forward, set it down), buff (self: hands to the chest,
// then open), bow (bow arm out, draw to the cheek, release), gaunt (fist punched forward).
var XABA_TY = {
  Jett: { c: "throw", q: "down", e: "buff" }, Phoenix: { c: "push2", q: "throw", e: "flick", x: "fists" }, Sova: { c: "gaunt", q: "bow", e: "bow", x: "bow" },
  Sage: { c: "place", q: "throw", e: "cast", x: "channel" }, Reyna: { c: "flick", q: "cast", e: "buff", x: "lift" }, Omen: { c: "claw", q: "throw", e: "throw", x: "wrist" },
  Killjoy: { c: "throw", q: "place", e: "place", x: "place" }, Raze: { c: "under", q: "throw", e: "throw", x: "shoulder" }, Skye: { c: "palm", q: "cast", e: "throw", x: "lift" },
  Breach: { c: "gaunt", q: "gaunt", e: "slam", x: "slam" }, Cypher: { c: "place", q: "throw", e: "throw", x: "mind" }, Chamber: { c: "place", q: "cast", e: "place", x: "palm" },
  // the 14 agents that used to fall back to the generic throw / cast (finding 3): every key now has its own typed style
  Astra: { c: "cast", q: "cast", e: "cast", x: "lift" }, "KAY/O": { c: "throw", q: "throw", e: "flick", x: "slam" },
  Fade: { c: "cast", q: "throw", e: "throw", x: "cast" }, Harbor: { c: "throw", q: "cast", e: "cast", x: "raise" },
  Neon: { c: "push2", q: "throw", e: "buff", x: "palm" }, Viper: { c: "cast", q: "throw", e: "cast", x: "lift" },
  Clove: { c: "buff", q: "throw", e: "throw", x: "lift" }, Deadlock: { c: "cast", q: "place", e: "cast", x: "lift" },
  Iso: { c: "push2", q: "throw", e: "buff", x: "palm" }, Miks: { c: "cast", q: "buff", e: "throw", x: "lift" },
  Tejo: { c: "throw", q: "throw", e: "throw", x: "wrist" }, Veto: { c: "buff", q: "place", e: "buff", x: "lift" },
  Vyse: { c: "place", q: "cast", e: "throw", x: "slam" }, Waylay: { c: "throw", q: "flick", e: "palm", x: "raise" },
  // the wired a18 agents: Brimstone tosses the Stim Beacon and works the bracer for the smokes / strike,
  // Gekko throws Mosh Pit and Dizzy and releases Wingman / Thrash from his hands, Yoru sends the decoy and the
  // Gatecrash tether and flicks Blindside underhand (the drift mask is its own cast)
  Brimstone: { c: "throw", q: "throw", e: "wrist", x: "wrist" }, Gekko: { c: "throw", q: "cast", e: "throw", x: "raise" }, Yoru: { c: "cast", q: "under", e: "throw", x: "mask" },
  // Hush: Flow is a quick dash (buff), the three others are thrown / launched (Flashbulb overhand, Displacement throw, Suspension cast)
  Hush: { c: "buff", q: "throw", e: "throw", x: "lift" },
};
// Key poses per style: u (0..1 of T s) -> right / left hand offsets from that shoulder in the agent frame (+x the agent's left,
// +y up, +z forward; m at the 1.92 m rig), torso twist (rad about up, + turns the chest left) and lean (rad, + forward),
// right-elbow pole. Hands start / end low in front (the gun is away) so the blend in / out reads as the gun going down / up.
var XABA_REST = { R: [-0.05, -0.42, 0.2], L: [0.05, -0.42, 0.2] };
var XABA_ST = {
  throw: { T: 0.85, K: [[0, XABA_REST], [0.24, { R: [-0.12, 0.14, -0.2], L: [0.1, -0.08, 0.42], tw: -0.38, le: -0.05, pR: [-1, 0.25, -0.6] }], [0.44, { R: [0.04, 0.02, 0.56], L: [0.1, -0.36, 0.14], tw: 0.3, le: 0.12 }], [0.72, { R: [-0.03, -0.3, 0.36], L: [0.06, -0.4, 0.16], tw: 0.1 }], [1, XABA_REST]] },
  under: { T: 0.85, K: [[0, XABA_REST], [0.24, { R: [-0.16, -0.58, -0.16], L: [0.12, -0.3, 0.3], tw: -0.25, le: 0.16 }], [0.46, { R: [-0.02, -0.34, 0.52], L: [0.1, -0.4, 0.2], tw: 0.15, le: 0.22 }], [0.74, { R: [-0.04, -0.38, 0.3], tw: 0.05, le: 0.08 }], [1, XABA_REST]] },
  cast: { T: 0.75, K: [[0, XABA_REST], [0.26, { R: [-0.02, -0.06, 0.3], L: [0.06, -0.44, 0.14], tw: -0.12 }], [0.46, { R: [0.01, 0.03, 0.58], L: [0.06, -0.45, 0.12], tw: 0.08, le: 0.06 }], [0.74, { R: [-0.02, -0.12, 0.44] }], [1, XABA_REST]] },
  flick: { T: 0.7, K: [[0, XABA_REST], [0.26, { R: [0.12, -0.14, 0.3], L: [0.06, -0.42, 0.16], tw: 0.2 }], [0.46, { R: [-0.24, 0.0, 0.48], L: [0.06, -0.42, 0.16], tw: -0.22 }], [0.74, { R: [-0.12, -0.2, 0.36] }], [1, XABA_REST]] },
  place: { T: 1.0, K: [[0, XABA_REST], [0.3, { R: [-0.02, -0.68, 0.42], L: [0.08, -0.6, 0.26], le: 0.55 }], [0.62, { R: [-0.02, -0.72, 0.46], L: [0.08, -0.6, 0.26], le: 0.58 }], [0.85, { R: [-0.04, -0.5, 0.3], le: 0.2 }], [1, XABA_REST]] },
  buff: { T: 0.8, K: [[0, XABA_REST], [0.3, { R: [0.13, -0.2, 0.26], L: [-0.13, -0.2, 0.26], le: -0.05 }], [0.52, { R: [-0.26, -0.06, 0.36], L: [0.26, -0.06, 0.36], le: -0.1 }], [0.78, { R: [-0.1, -0.3, 0.26], L: [0.1, -0.3, 0.26] }], [1, XABA_REST]] },
  bow: { T: 1.0, K: [[0, XABA_REST], [0.2, { R: [0.18, -0.06, 0.48], L: [0.02, -0.02, 0.68], tw: -0.1 }], [0.55, { R: [0.12, 0.1, 0.1], L: [0.02, 0.06, 0.74], tw: -0.25, pR: [-1, 0.3, -0.5] }], [0.66, { R: [-0.1, 0.06, -0.02], L: [0.02, 0.06, 0.74], tw: -0.25, pR: [-1, 0.3, -0.5] }], [0.86, { R: [-0.06, -0.3, 0.2], L: [0.05, -0.3, 0.3] }], [1, XABA_REST]] },
  gaunt: { T: 0.8, K: [[0, XABA_REST], [0.26, { R: [-0.06, -0.2, 0.04], L: [0.08, -0.42, 0.16], tw: -0.2 }], [0.44, { R: [0.02, -0.05, 0.6], L: [0.08, -0.44, 0.14], tw: 0.16, le: 0.1 }], [0.72, { R: [-0.02, -0.14, 0.46] }], [1, XABA_REST]] },
};
var XABA_FADE = { in: 0.08, out: 0.16, gun: 0.25 };
// Abilities that Valorant casts with NO hand / arm animation, so third person must show none either (the gun stays in the
// hand and the generic one-shot is cancelled): Jett Tailwind, whose first activation the wiki documents as castable "while
// holding a gun or another ability" with no animation.
var XABA_NONE = {}; // finding 3: every key is covered by a typed pose (Jett E, Neon E, Waylay Q/E, Hush C included)
function xAbaType(ag, k) { if (!XABA.nopp && typeof XABA_PO !== "undefined") { const o = XABA_PO[ag]; if (o && o[k]) return o[k]; } const t = XABA_TY[ag]; return (t && t[k]) || (k === "x" ? "cast" : "throw"); }
// ---- THIRD-PERSON CAST POSES, per agent / key (data table; kill switch ?notppose) ----
// What OTHER players see (relayed cast: mpFx -> xEqTpGo -> xAbaTp; offline bots: xBUse / ult poll). XABA_PO overrides the broad
// XABA_TY style for the abilities whose Valorant cast looks different: Breach slams both fists into the ground (lean forward;
// no kneel: the legs are never written), Neon holds a flat open hand out front for Overdrive, the channelled ults raise open
// hands (Sage, Omen, Skye, Yoru), Phoenix / Harbor / Waylay / Gekko raise both fists, Brimstone / Tejo work the wrist, Raze
// shoulders the launcher. Style field h: hand shape (f right fist, ff both fists, o flat open hands, else relaxed curl).
// Bone poses only (arms + upper spine), no textures or models.
XABA.nopp = /[?&]notppose\b/.test(typeof location !== "undefined" ? location.search : "");
Object.assign(XABA_ST, {
  // hands sweep down past the hips and push the air down, body lifting: Jett Updraft (the launch is in the legs, the hands press down)
  down: { T: 0.7, h: "o", K: [[0, XABA_REST], [0.28, { R: [-0.1, -0.08, 0.24], L: [0.1, -0.08, 0.24], le: -0.08 }], [0.48, { R: [-0.12, -0.74, 0.34], L: [0.12, -0.74, 0.34], le: 0.2 }], [0.78, { R: [-0.06, -0.5, 0.24], L: [0.06, -0.5, 0.24], le: 0.06 }], [1, XABA_REST]] },
  slam: { T: 1.1, h: "ff", K: [[0, XABA_REST], [0.3, { R: [0.06, 0.5, 0.1], L: [-0.06, 0.5, 0.1], tw: 0, le: -0.15 }], [0.5, { R: [0.02, -0.8, 0.5], L: [-0.02, -0.8, 0.5], le: 0.75 }], [0.8, { le: 0.6 }], [1, XABA_REST]] },
  palm: { T: 1.6, h: "o", K: [[0, XABA_REST], [0.25, { R: [0.08, -0.1, 0.3], L: [0.06, -0.44, 0.14], tw: 0.05 }], [0.4, { R: [0.02, 0.02, 0.62], tw: 0.1 }], [0.85, { R: [0.02, 0.02, 0.64] }], [1, XABA_REST]] },
  channel: { T: 1.8, h: "o", K: [[0, XABA_REST], [0.25, { R: [0.1, -0.1, 0.32], L: [-0.1, -0.1, 0.32] }], [0.45, { R: [0.14, 0.12, 0.5], L: [-0.14, 0.12, 0.5], le: -0.12 }], [0.85, { le: -0.1 }], [1, XABA_REST]] },
  // raise / lift (finding 3): hands come up in front of the chest and face with bent elbows - never straight overhead.
  raise: { T: 1.3, h: "ff", K: [[0, XABA_REST], [0.3, { R: [-0.1, 0.0, 0.24], L: [0.1, 0.0, 0.24] }], [0.5, { R: [-0.13, 0.3, 0.3], L: [0.13, 0.27, 0.3], le: -0.08 }], [0.8, { le: -0.06 }], [1, XABA_REST]] },
  lift: { T: 1.3, h: "o", K: [[0, XABA_REST], [0.3, { R: [-0.12, 0.0, 0.24], L: [0.12, 0.0, 0.24] }], [0.5, { R: [-0.16, 0.26, 0.32], L: [0.16, 0.24, 0.32], le: -0.06 }], [0.8, { le: -0.05 }], [1, XABA_REST]] },
  wrist: { T: 1.0, K: [[0, XABA_REST], [0.3, { R: [0.05, -0.08, 0.3], L: [-0.12, -0.05, 0.3] }], [0.7, { R: [0.05, -0.08, 0.3], L: [-0.12, -0.05, 0.3] }], [1, XABA_REST]] },
  shoulder: { T: 1.0, K: [[0, XABA_REST], [0.35, { R: [0.05, 0.2, 0.05], L: [-0.1, -0.05, 0.25], tw: 0.2 }], [0.7, { R: [0.05, 0.2, 0.05], L: [-0.1, -0.05, 0.25], tw: 0.2 }], [1, XABA_REST]] },
  // both hands pushed out in front, palms open: Phoenix Blaze (he holds the wall with both hands and steers it, wiki Blaze
  // "Cast" previews), Iso Contingency (the wall is pushed forward from a two-hand cast) and Neon Fast Lane (both arms
  // thrust forward). The two-hand version of "cast".
  push2: { T: 1.0, h: "o", K: [[0, XABA_REST], [0.3, { R: [-0.09, -0.04, 0.3], L: [0.09, -0.04, 0.3], le: 0.05 }], [0.55, { R: [-0.11, 0.0, 0.52], L: [0.11, 0.0, 0.52], le: 0.08 }], [0.85, { R: [-0.08, -0.18, 0.34], L: [0.08, -0.18, 0.34] }], [1, XABA_REST]] },
  // both fists up in front of the face, the right a little higher: Phoenix Run It Back (measured first person on the wiki
  // "Cast" still: left fist at mid height, right fist ~15 % higher, both in front of the face) and the channelled buffs
  // that raise closed hands.
  fists: { T: 1.0, h: "ff", K: [[0, XABA_REST], [0.28, { R: [-0.16, 0.1, 0.28], L: [0.16, 0.06, 0.3], le: -0.02 }], [0.6, { R: [-0.17, 0.16, 0.34], L: [0.16, 0.08, 0.32] }], [0.85, { R: [-0.1, -0.16, 0.3], L: [0.1, -0.2, 0.28] }], [1, XABA_REST]] },
  // right hand raised with the fingers open and splayed, held: Omen Shrouded Step (wiki Shrouded Step previews: the claw
  // is up in front of the face while the targeting ring shows and through the 0.7 s windup, the shadow pools at the feet).
  claw: { T: 1.2, h: "o", K: [[0, XABA_REST], [0.3, { R: [-0.1, 0.16, 0.3], L: [0.05, -0.44, 0.18], tw: -0.05 }], [0.72, { R: [-0.1, 0.2, 0.28], tw: -0.05 }], [1, XABA_REST]] },
  // right hand up at the temple and held: Cypher Neural Theft (wiki Neural Theft: he crouches over the fallen enemy and
  // puts his hand to his head while the reveal winds up, 2 s then 4 s). Upper body only, the crouch is in the legs.
  mind: { T: 1.1, K: [[0, XABA_REST], [0.3, { R: [-0.15, 0.3, 0.08], L: [0.05, -0.34, 0.2], tw: 0.08, pR: [-1, 0.4, 0.2] }], [0.76, { R: [-0.15, 0.32, 0.06], tw: 0.08, pR: [-1, 0.4, 0.2] }], [1, XABA_REST]] },
  // right fist pulled up to the face and held: Yoru Dimensional Drift (wiki Dimensional Drift: he pulls the rift mask out
  // of a rift and puts it on, mask visible through the 10 s, and the Oni mask with the Oni melee skin equipped).
  mask: { T: 1.3, h: "f", K: [[0, XABA_REST], [0.35, { R: [-0.1, 0.26, 0.18], L: [0.05, -0.4, 0.2], pR: [-1, 0.3, 0.1] }], [0.74, { R: [-0.08, 0.3, 0.15], pR: [-1, 0.3, 0.1] }], [1, XABA_REST]] },
});
var XABA_PO = {
  Jett: { q: "down" }, Breach: { e: "slam", x: "slam", q: "gaunt" }, Neon: { c: "push2", q: "throw", e: "buff", x: "palm" }, Sage: { c: "place", e: "cast", x: "channel" },
  Reyna: { x: "lift" }, Omen: { x: "wrist" }, Astra: { c: "cast", q: "cast", e: "cast", x: "lift" }, Skye: { x: "lift" },
  Clove: { x: "lift" }, Harbor: { c: "throw", x: "raise" }, Miks: { x: "lift" }, Viper: { c: "cast", q: "throw", e: "cast", x: "lift" }, Waylay: { x: "raise" },
  Hush: { x: "lift" }, Iso: { c: "push2", q: "throw", e: "buff", x: "palm" }, Yoru: { x: "mask" }, Gekko: { x: "raise" }, Fade: { x: "cast" },
  "KAY/O": { x: "slam" }, Tejo: { x: "wrist" }, Deadlock: { c: "cast", q: "place", x: "lift" }, Veto: { c: "buff", q: "place", e: "buff", x: "lift" },
  Vyse: { c: "place", q: "cast", x: "slam" }, Brimstone: { e: "wrist", x: "wrist" }, Raze: { x: "shoulder" }, Chamber: { x: "palm" },
};
function xAbaHandSet(ty, sd) { // finger set of a cast style for the right (sd -1) / left (sd 1) hand
  const h = (XABA_ST[ty] || {}).h; return h === "ff" || (h === "f" && sd < 0) ? XABA.fist : h === "o" ? (XABA.flat || (XABA.flat = { Index: [0, 0.02, 0], Middle: [0, 0.02, 0], Ring: [0, 0.02, 0], Pinky: [0, 0.02, 0], Thumb: [0, 0, 0] })) : XABA.curl;
}
function xAbaEase(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
// pure (tests): the pose of style ty at fraction u -> { R, L, tw, le, pR } (keys missing in a key pose carry over from the last one that set them)
function xAbaKey(ty, u) {
  const S = XABA_ST[ty] || XABA_ST.cast, K = S.K, full = [];
  let last = { R: XABA_REST.R, L: XABA_REST.L, tw: 0, le: 0, pR: null }; for (const [t, p] of K) { last = { R: p.R || last.R, L: p.L || last.L, tw: p.tw != null ? p.tw : 0, le: p.le != null ? p.le : 0, pR: p.pR || null }; full.push([t, last]); }
  u = Math.max(0, Math.min(1, u)); let i = 0; while (i < full.length - 2 && u > full[i + 1][0]) i++;
  const [t0, a] = full[i], [t1, b] = full[i + 1], f = xAbaEase((u - t0) / Math.max(1e-6, t1 - t0)), lv = (x, y) => x.map((v, j) => v + (y[j] - v) * f);
  return { R: lv(a.R, b.R), L: lv(a.L, b.L), tw: a.tw + (b.tw - a.tw) * f, le: a.le + (b.le - a.le) * f, pR: (f < 0.5 ? a.pR : b.pR) || null };
}
// pure (tests): blend weight of the pose at t s into a cast of T s
function xAbaEnv(t, T) { if (!(t >= 0) || t >= T) return 0; return Math.min(1, t / XABA_FADE.in) * Math.min(1, (T - t) / XABA_FADE.out); }
// a cast on unit u (agent ag, key k): third-person pose request (also the test hook)
function xAbaTp(u, ag, k) {
  const M = u && u.xm; if (!M || u === (typeof player !== "undefined" ? player : null) || M.dead || !/^[cqex]$/.test(k || "")) return null;
  if (ag === "Jett" && k === "x") return null; // Blade Storm: its own knife-hands pose (ability_fp_runtime xBtpHands)
  const ty = xAbaType(ag, k); M.xCast = 0; // no random generic one-shot on top (xCaBotGo)
  if ((XABA_NONE[ag] || "").indexOf(k) >= 0) { if (M.xab) { M.xab.on = false; M.xab.w = 0; } return null; } // Valorant: no cast animation at all
  const A = M.xab || (M.xab = { on: false, hid: 0 }); xAbaFxHide(A); A.fx = 0; A.on = true; A.k = k; A.ag = ag; A.ty = ty; A.t = 0; A.T = (XABA_ST[ty] || XABA_ST.cast).T; A.ph = "wind"; A.w = 0;
  if (XABA.live.indexOf(M) < 0) XABA.live.push(M); XABA.n++; return A;
}
function xAbaBusy(M) { const X = M.sx; return !!((M.btp && M.btp.on) || (X && X.w && X.w.plant > 0.05) || (X && X.xsa && X.xsa.on) || (M.unit && M.unit.rope > 0)); }
// release flash: one small additive glow at the casting hand on the release frame (pooled, max 8 sprites, same canvas glow
// texture as the first-person cast flash; zero work when nobody casts), so other players and bots visibly "pop" the ability.
XABA.sf = [];
function xAbaFxHide(A) { if (A && A.fs) { A.fs.on = false; A.fs.s.visible = false; A.fs = null; } }
function xAbaFxTick() {
  const L = XABA.sf; if (!L.length) return; const dur = (typeof XAF_CFX !== "undefined" ? XAF_CFX.dur : 0.24) * 1000, now = performance.now();
  for (let i = 0; i < L.length; i++) { const f = L[i]; if (!f.on) continue; const k = (now - f.t0) / dur; if (k >= 1) { f.on = false; f.s.visible = false; continue; } const sc = 0.22 + 0.55 * k; f.s.scale.set(sc, sc, 1); f.s.material.opacity = 0.95 * Math.pow(1 - k, 1.6); }
}
function xAbaFx(A, G) {
  if (!G || !G.R || !G.R.hand || typeof scene === "undefined") return;
  let f = null; for (const q of XABA.sf) if (!q.on) { f = q; break; }
  if (!f) { if (XABA.sf.length >= 8) return; try { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: typeof xAfCastFxTex === "function" ? xAfCastFxTex() : null, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); s.name = "xaba-cast-flash"; s.visible = false; s.renderOrder = 12; scene.add(s); f = { s, on: false, t0: 0 }; XABA.sf.push(f); } catch (e) { return; } }
  try { const sp = typeof XAF_K !== "undefined" && XAF_K[A.ag] && XAF_K[A.ag][A.k]; f.s.material.color.setHex((sp && sp.orb) || 0xffffff); } catch (e) { f.s.material.color.setHex(0xffffff); }
  G.R.hand.getWorldPosition(f.s.position); f.on = true; f.t0 = performance.now(); f.s.scale.set(0.22, 0.22, 1); f.s.material.opacity = 0.95; f.s.visible = true; A.fs = f;
}
function xAbaEnd(M) { const A = M.xab; if (!A) return; if (A.hid && M.gun && !M.xvWait && !M.dead) M.gun.visible = true; A.hid = 0; A.on = false; A.w = 0; A.ph = ""; A.fx = 0; xAbaFxHide(A); const i = XABA.live.indexOf(M); if (i >= 0) XABA.live.splice(i, 1); }
// after the stock pose + grip pass (xUbPost): the cast pose on the arms + upper spine, blended by its envelope
function xAbaPose(M, dt) {
  const A = M.xab; if (!A || !A.on) return; const X = M.sx;
  if (!X || !X.sc || X.dd || M.dead || !M.valorant) return xAbaEnd(M);
  A.t += dt > 0 ? dt : 1 / 60; if (A.t >= A.T) return xAbaEnd(M);
  const u = A.t / A.T, w = xAbaEnv(A.t, A.T), P = xAbaKey(A.ty, u); A.w = w; A.ph = u < 0.3 ? "wind" : u < 0.6 ? "release" : "recover"; xAbaFxTick();
  if (M.gun) { if (w > XABA_FADE.gun && M.gun.visible) { M.gun.visible = false; A.hid = 1; } else if (w <= XABA_FADE.gun && A.hid && !M.xvWait) { M.gun.visible = true; A.hid = 0; } }
  if (xAbaBusy(M)) return; // another full-body / two-hand layer owns the arms this frame (the gun stays holstered until the cast ends)
  const G = X.grip || (typeof xgSetup === "function" && M.gun ? xgSetup(M) : null); if (!G || !G.ok) return; if (A.ph === "release" && !A.fx) { A.fx = 1; xAbaFx(A, G); }
  const sv = A.sv || (A.sv = new Map()); for (const bn of G.R.bones.concat(G.L.bones)) { let q = sv.get(bn); if (!q) sv.set(bn, (q = new THREE.Quaternion())); q.copy(bn.quaternion); }
  const B = X.b, sp = [B.spine_02, B.spine_03, B.spine_04].filter(Boolean); // twist / lean on the upper spine (xUbPre restores these before the next mixer pass)
  if (sp.length && (Math.abs(P.tw) > 1e-4 || Math.abs(P.le) > 1e-4)) for (const s of sp) { if (P.tw) xUbRot(X, s, XUB.up, (P.tw * w) / sp.length); if (P.le) xUbRot(X, s, XUB.rt, (P.le * w) / sp.length); }
  const root = M.m; root.updateMatrixWorld(true); const rq = xgWorldQ(root, A.rq || (A.rq = new THREE.Quaternion())), V = A.v || (A.v = Array.from({ length: 6 }, () => new THREE.Vector3()));
  const ax = (x, y, z, o) => o.set(x, y, z).applyQuaternion(rq), hq = A.hq || (A.hq = new THREE.Quaternion()), curl = XABA.curl || (XABA.curl = { Index: [0.1, 0.15, 0.1], Middle: [0.15, 0.2, 0.12], Ring: [0.2, 0.22, 0.12], Pinky: [0.25, 0.22, 0.12], Thumb: [0.1, 0.12, 0.1] });
  const fist = XABA.fist || (XABA.fist = { Index: [1.2, 1.3, 0.9], Middle: [1.25, 1.3, 0.9], Ring: [1.3, 1.3, 0.9], Pinky: [1.3, 1.25, 0.9], Thumb: [0.6, 0.5, 0.4] });
  for (const [Ar, o, sd, pole] of [[G.R, P.R, -1, P.pR], [G.L, P.L, 1, null]]) {
    const t = Ar.up.getWorldPosition(V[0]).add(ax(o[0], o[1], o[2], V[1]));
    const k = ax(sd * 0.2, 0.15, 1, V[2]).normalize(), n = ax(-sd * 0.25, -1, 0.2, V[3]).normalize(); xgHandQ(Ar, k, n, hq);
    const pl = pole ? ax(pole[0] * -sd, pole[1], pole[2], V[4]).normalize() : ax(sd * 0.8, -1, -0.25, V[4]).normalize();
    xgIK(Ar, t, pl, G); xgSetWorldQ(Ar.hand, hq); xgCurl(Ar, A.ty === "gaunt" ? (sd < 0 ? fist : curl) : xAbaHandSet(A.ty, sd) || curl, k, n);
  }
  if (w < 0.999) for (const [bn, q] of sv) { bn.quaternion.slerp(q, 1 - w); bn.updateMatrixWorld(true); }
}
if (typeof xUbPost === "function") { const p0 = xUbPost; xUbPost = function (M) { p0.apply(this, arguments); try { if (M && M.xab && M.xab.on) xAbaPose(M, M.sx && M.sx.poseDt); } catch (e) { XABA.err = String(e && e.stack || e); } }; }
// the weapon grip lets go while the cast pose runs (it fades the arms to the clip pose and resets the gun's hold)
if (typeof xgTarget === "function") { const g0 = xgTarget; xgTarget = function (M) { if (M && M.xab && M.xab.on) return 0; return g0.apply(this, arguments); }; }
function xAbaTpX(u, M, A, ag, k, ty) {
  A.hold = 0; A.kn = 0; if (XABA.nopp) return; const S = XABA_ST[ty], now = performance.now() / 1000; A.kn = S && S.kn ? 1 : 0;
  if (ag === "Neon" && k === "x") { M.xod = now + 20; A.hold = 1; if (XODX.L.indexOf(M) < 0) XODX.L.push(M); try { neoxOverdrive(u.g.position, 1.2); } catch (e) {} }
  else if (ag === "Chamber" && k === "x") { M.xtdf = 5; M.xtdfT = now + 20; if (XODX.L.indexOf(M) < 0) XODX.L.push(M); try { if (!M.xtdfG && M.gun) M.xtdfG = chxGunGild(M.gun, true); } catch (e) {} }
}
function xOdGlowOff(A) { const g = A.odG; if (!g) return; A.odG = null; try { scene.remove(g); g.material.dispose(); } catch (e) {} }
function xAbaHoldT(M, A) { const n = performance.now() / 1000; if (M.xod > n && !M.dead) { const c = A.T * 0.85; if (A.t > c) A.t = c; } else { A.hold = 0; xOdGlowOff(A); } }
function xAbaEndX(M, A) { if (A.kn0 && M.unit) M.unit.cr = A.crS; A.kn0 = 0; if (A.hold) { A.hold = 0; if (M.dead) M.xod = 0; } xOdGlowOff(A); }
function xAbaPostX(M, A, G, w, dt) {
  if (A.kn && M.unit) { if (!A.kn0) { A.kn0 = 1; A.crS = M.unit.cr; } M.unit.cr = true; }
  if (A.hold && w > 0.5 && G.R && G.R.hand) {
    const hp = A.hp || (A.hp = new THREE.Vector3()); G.R.hand.getWorldPosition(hp);
    if (!A.odG) { const g = neoxGeos(); A.odG = new THREE.Mesh(g.sph, neoxBasic(0x9fd8ff, 0.8, true)); A.odG.frustumCulled = false; scene.add(A.odG); }
    A.odG.position.copy(hp); A.odG.scale.setScalar(0.04 + 0.015 * Math.sin(performance.now() * 0.05)); A.odG.material.opacity = 0.35 + 0.25 * Math.random();
    A.odN = (A.odN || 0) - dt; if (A.odN <= 0) { A.odN = 0.14 + Math.random() * 0.12; const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize(); try { const h = neoxOverdriveBeam(hp, d, 0.35 + Math.random() * 0.3, true), g = h && h.fx.objs[0]; if (g) g.remove(g.children[g.children.length - 1]); /* no impact ball on a palm crackle */ } catch (e) {} }
  }
}
const XHR = { att: 0.05, dec: 0.38, lean: 0.5, roll: 0.38, hs: 0.7, df: 0.24, ex: /blast|grenade|bomb|boom|rocket|explo|orbital|nade|frag|showstopper|molly|incendiary|shock|paint|salvo|armageddon|special delivery/i };
function xhrEquipT(w) { w = String(w || ""); return /Knife/.test(w) ? 0.18 : /Classic|Shorty|Frenzy|Ghost|Sheriff/.test(w) ? 0.18 : /Operator|Marshal/.test(w) ? 0.5 : /Odin|Ares|Judge|Bucky/.test(w) ? 0.4 : 0.3; }
const XHR_KS = 0.34;
function xhrKnife(X) { const t = X.ksT / XHR_KS, e = Math.sin(Math.PI * Math.min(1, t)), sw = -0.55 + 1.3 * Math.min(1, t * 1.15); return [e, sw]; }
function xhrLocal(X, b) { const d = b.xhd; if (!b.xhdOn || !d) return [1, 0]; b.xhdOn = 0; const ry = b.g.rotation.y, s = Math.sin(ry), c = Math.cos(ry); return [d.x * s + d.z * c, d.x * c - d.z * s]; } // [front(+) / back(-), left(+) / right(-)] of where the hit came from
function xhrStart(X, b, hs) { const L = xhrLocal(X, b); X.flF = L[0]; X.flS = L[1]; X.flH = hs ? 1 : 0; X.flT = 0; }
function xhrDeathPick(M) { const C = M.xdc || { f: 1 }; return { n: C.f < -0.2 ? "death2" : "death1", r: C.ex ? 1.6 : C.hs ? 1.3 : 1 }; }
// the relay path (P2P host / client, trusted-server replay: mpFx -> xEqTpGo): the legacy right-arm swing for non-native rigs, then the typed pose
function xEqType(k, ag) { const t = xAbaType(ag, k); return t === "throw" || t === "under" ? "throw" : "cast"; } // kept for callers of the old name (removed in f95aa9e)
if (typeof xEqTpGo === "function") { xEqTpGo = function (u, ag, k) {
  const R = u && u.xm; if (!R || u === player || R.dead) return;
  try { xCaBotGo(R); } catch (e) {} R.xCpT = performance.now(); if (typeof XEQT !== "undefined" && !XEQT.includes(R)) XEQT.push(R);
  if (R.ub) xAbaTp(u, ag, k);
}; }
// offline bots: a spent ability charge inside the bot's ability think (botAb / bot variety) is a cast
if (typeof xBUse === "function") { const u0 = xBUse; xBUse = function (b, k) { const r = u0.apply(this, arguments); try { if (r && b && b.xm && b.xm.ub) xAbaTp(b, xBAg(b), k); } catch (e) { XABA.err = String(e); } return r; }; }
function xAbaUltPoll() { // offline bot ults: the shared FEEL ult charge (XU.c, window.xBotUC) drops to 0 when a bot casts its ult
  const C = window.xBotUC; if (!C || (typeof NET !== "undefined" && NET && NET.socket) || typeof bots === "undefined") return; const L = XABA.uc || (XABA.uc = {});
  for (const U of [bots, typeof allies !== "undefined" ? allies : []]) for (const b of U) { if (!b || !b.name) continue; const v = C[b.name] || 0, was = L[b.name] || 0; L[b.name] = v;
    if (was >= 7 && v === 0 && b.alive && b.xm && b.xm.ub) { try { xAbaTp(b, xBAg(b), "x"); } catch (e) {} } }
}
// ---- first person ----
function xAbaReady(k) { // could the kit make this cast right now (pre-press state)? (online: the server decides; this only picks the animation)
  try { if (J.pick === "Reyna" && (k === "q" || k === "e") && typeof xInstOnline === "function") { const r = xInstOnline(k); if (r !== null) return r; }
    if (k === "x") return J.ult >= K().u || (J.pick === "Jett" && J.bsOn); if (J.pick === "Jett" && k === "e" && (J.dash || (typeof NET !== "undefined" && NET.tw))) return true;
    return (J[k] | 0) > 0 || !!(J.pick === "Skye" && k === "c"); } catch (e) { return false; }
}
// ---- cast pipeline: every ability press either casts with its animation or tells the player why it did not ----
// Online the trusted server owns the cast. Each cast request ('ab') carries an id n that the server echoes in its answer ('ao',
// server worker castAnswer). A press of a key the server casts straight from the press starts the quick cast at once when the
// kit looks ready (prediction); otherwise the answer decides: ok and not yet animated -> the quick cast starts now (late, never
// skipped); refused but animated -> the gesture is cut. Exactly one quick cast per confirmed cast (the request's entry is
// consumed by its answer). Was: the quick cast started only if the page's pre-press guess said yes AND no earlier quick cast
// was still playing (XCA.on): a second cast inside the 0.72 s window (the movement ability right after another cast), or a
// press guessed wrong from a stale round state, was cast by the server with no animation.
// Refusals: a kit that refuses a press with only its 120 Hz no-blip (no text of its own), and every server refusal, now show
// the reason: on cooldown (s left), no charges left, ultimate not ready, buy phase, suppressed, busy, can't be used now.
var XABC = { seq: 0, pend: [], ttl: 3000, cur: 0, nb: 0, last: null, n: { press: 0, late: 0, cut: 0, fb: 0, lost: 0 } };
var XABC_TXT = { cooldown: "on cooldown", charges: "no charges left", ult: "ultimate not ready", buy: "not usable in the buy phase", suppressed: "suppressed", busy: "finish the current ability first", state: "can't be used right now" };
function xAbcName(k) { try { const n = K().n, i = "cqex".indexOf(k); return (n && n[i]) || ""; } catch (e) { return ""; } }
// pure (tests): the line shown for a refusal of slot k with reason r (cd: seconds of cooldown left)
function xAbcText(k, r, cd) { const t = XABC_TXT[r] || XABC_TXT.state, nm = xAbcName(k), s = r === "cooldown" && cd > 0 ? t + " · " + (+cd).toFixed(1) + " s" : t; return nm ? nm + " · " + s : s; }
// why the kit would refuse slot k now, from its own state ("" = nothing obvious: no room, no target, nothing to recast ...)
function xAbcWhy(k) { try { if (k === "x") return J.ult < K().u ? "ult" : ""; if (J.cd && J.cd[k] > 0) return "cooldown"; if (!((J[k] | 0) > 0)) return "charges"; } catch (e) {} return ""; }
function xAbcSay(k, r, cd) { const t = xAbcText(k, r, cd); XABC.last = { k, r, t }; XABC.n.fb++; try { sgNo(); } catch (e) {} try { say(t, 1200); } catch (e) {} return t; }
function xAbcToast() { try { return typeof toast !== "undefined" && toast ? toast.textContent : ""; } catch (e) { return ""; } }
// the first-person quick cast of slot k (a key the trusted server casts from the press); p: its pending request, marked animated
function xAbaQuick(k, p) {
  const i = "cqex".indexOf(k), ty = (ABI_M[J.pick] || ABI_M.Jett)[i]; XAF.qk = XAF.nk = k; xCaStart(XCA_T[ty] || "cast"); if ((XAB_INST[J.pick] || "").includes(k)) xInstGo(k); XABA.fpQ = (XABA.fpQ || 0) + 1;
  if (p) { p.a = 1; XABC.cur = p.n; }
}
// the server's answer to a cast request -> true when the player was told why it was refused
function xAbcAo(m) {
  const now = performance.now(); XABC.pend = XABC.pend.filter((p) => { if (now - p.t < XABC.ttl) return true; XABC.n.lost++; return false; });
  const i = m && Number.isSafeInteger(m.n) ? XABC.pend.findIndex((p) => p.n === m.n) : -1, p = i >= 0 ? XABC.pend.splice(i, 1)[0] : null;
  if (m && m.ok) { if (p && p.el && !p.a && running && player && player.hp > 0 && J.pick === p.ag) { xAbaQuick(p.k, p); XABC.n.late++; } return false; }
  if (p && p.a && XABC.cur === p.n && XCA.on) { xCaEnd(); XABC.n.cut++; } // predicted, refused: no gesture for a cast that did not happen
  xAbcSay(m && m.k, m && typeof m.r === "string" ? m.r : "state", m && Number(m.cd)); return true;
}
if (typeof blip === "function") { const b0 = blip; blip = function (f, d, ty) { if (f === 120 && ty === "square") XABC.nb++; return b0.apply(this, arguments); }; } // the kits' shared refusal sound (no() / sgNo)
if (typeof netSend === "function") { const n0 = netSend; netSend = function (m) { try { if (m && m.t === "ab") { XABA.sent = m;
      if (!Number.isSafeInteger(m.n)) { m.n = ++XABC.seq; XABC.pend.push({ n: m.n, k: m.k, ag: J.pick, a: 1, el: 0, t: performance.now() }); if (XABC.pend.length > 32) XABC.pend.shift(); } // a: 1 = animated by its own path (equip release ...) unless the press below says otherwise
      if (m.k === "x" && J.pick === "Omen" && Array.isArray(m.p)) XABA.ftsT = typeof XPAR2 !== "undefined" && XPAR2.shadows ? XPAR2.shadows : 4; } } catch (e) {} return n0.apply(this, arguments); }; }
if (typeof jKey === "function") { const k0 = jKey; jKey = function (code) {
  const ab = typeof code === "string" && /^Key[CQEX]$/.test(code), k = ab ? code[3].toLowerCase() : "";
  let pre = null, fb = null; try { pre = ab && typeof NET !== "undefined" && NET.socket && running && player && player.hp > 0 ? { k, ok: xAbaReady(k) } : null; } catch (e) {}
  try { if (ab && running && player && player.hp > 0) fb = { r: xAbcWhy(k), cd: J.cd && J.cd[k], nb: XABC.nb, tx: xAbcToast() }; } catch (e) {}
  XABA.sent = null; const r = k0.apply(this, arguments);
  try { const m = XABA.sent; if (pre && m && m.k === pre.k && !J.eq && !(J.pick === "Jett" && pre.k === "x")) { // the trusted server casts it from the press: same quick cast as offline
      const p = XABC.pend.find((x) => x.n === m.n); if (p) { p.el = 1; p.a = 0; } XABC.n.press++;
      if (pre.ok) xAbaQuick(pre.k, p); } } catch (e) { XABA.err = String(e); } // otherwise its answer starts it (xAbcAo)
  try { if (fb && !XABA.sent && XABC.nb > fb.nb && xAbcToast() === fb.tx) xAbcSay(k, fb.r || "state", fb.cd); } catch (e) {} // the kit refused with a bare blip: say why
  XABA.sent = null; return r; }; }
// Omen From the Shadows: the arms hold the shadow orb while the spot is picked (J.ftp), cast as the channel starts and hold it
// through the channel (J.fts offline; online the sent cast's 4 s). Fed to the ability viewmodel as an equip state of key x.
function xAbaFpSus(dt) {
  const F = XABA.fp; if (XABA.ftsT > 0) XABA.ftsT = Math.max(0, XABA.ftsT - (dt || 0));
  const live = running && player && player.hp > 0 && typeof jOn === "function" && jOn(), ch = !!(J.fts || XABA.ftsT > 0), pick = !!J.ftp;
  if (!live || J.pick !== "Omen" || !(ch || pick)) { if (!live || J.pick !== "Omen") XABA.ftsT = 0; F.on = false; F.t = 0; F.ch = 0; F.ph = ""; return null; }
  F.on = true; F.k = "x"; F.t += dt || 0;
  if (ch) { if (!F.ch) { F.ch = 1; try { XAF.qk = XAF.nk = "x"; xCaStart("cast"); } catch (e) {} } F.ph = "hold"; return { k: "x", code: "KeyX", st: "hold", t: 0, d0: 0.5, h: 0, bn: 0, alt: false }; }
  F.ph = F.t < 0.5 ? "draw" : "ready"; return { k: "x", code: "KeyX", st: F.ph, t: Math.max(0, 0.5 - F.t), d0: 0.5, h: 0, bn: 0, alt: false };
}
if (typeof xAfTick === "function") { const a0 = xAfTick; xAfTick = function (dt) { let s = null; try { s = xAbaFpSus(dt); } catch (e) { XABA.err = String(e); } if (!s || J.eq || XCA.on) return a0.apply(this, arguments); const q0 = J.eq; J.eq = s; try { return a0.apply(this, arguments); } finally { J.eq = q0; } }; }
(window.XHK = window.XHK || []).push(() => { try { xAbaUltPoll(); } catch (e) {} });
window.xAbilityAnim = { XABA, XABA_TY, XABA_ST, XABC, key: xAbaKey, env: xAbaEnv, type: xAbaType, tp: xAbaTp, pose: xAbaPose, end: xAbaEnd, text: xAbcText, ao: xAbcAo };
// ---- SAGE RESURRECTION ANIMATION (kill switch ?noresanim) ----
// User: "the Resurrection has NO animations": Sage's hands dropped to the gun the moment the cast clip ended (the ability viewmodel was put
// away after ~1.4 s of a 3.3 s channel), and the teammate simply popped alive. Now: (1) first person: the ability arms (FP_Thorne_S0_X_Resurrect
// Idle, the hand raised with the jade orb) stay up for the whole channel with the gun hidden and unusable, then drop and the gun comes back;
// (2) the fallen teammate's body gets up: its own death clip played backwards over the last 1.3 s (the crystal rise), then the standing
// model takes over with a jade burst (offline player Sage and offline bot Sage); (3) a revived player sees themselves come back: a jade-white
// flash and the camera rising from the floor. Third person for remote viewers is unchanged: the typed cast pose is a one-shot (not extended).
var SGR = { rise: [], rv: 0, last: 0, end: 0, rec: 0 };
function sgrOn() { try { return !/[?&]noresanim\b/.test(location.search); } catch (e) { return true; } }
function sgRiseStart(a) { try { if (!sgrOn() || !a || !a.xm || !a.xm.m) return; const c = a.xm; if (SGR.rise.some((r) => r.c === c)) return;
  const X = c.sx; for (let i = XDEAD.length - 1; i >= 0; i--) if (XDEAD[i].c === c) XDEAD.splice(i, 1); // out of the corpse fade / dissolve while it rises
  const r = { c, X, t: 0, dur: XPAR2.rez.r, act: null };
  if (X && X.a && X.dn && X.a[X.dn] && X.mx) { const act = X.a[X.dn], cl = act.getClip(); for (const k in X.a) if (X.a[k] !== act) X.a[k].setEffectiveWeight(0);
    act.reset(); act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; act.timeScale = -cl.duration / r.dur; act.time = cl.duration; act.play(); act.setEffectiveWeight(1); r.act = act; }
  else if (X && X.sc && X.mx && c.ub) { // ragdoll corpse (the bones belong to the ragdoll solver): freeze its pose, hand the rig back to the mixer, and blend that pose into the standing idle
    const cap = []; X.sc.traverse((b) => { if (b.isBone) cap.push([b, b.position.clone(), b.quaternion.clone()]); });
    c.ragdoll = null; c.dead = 0; X.dd = 0; X.dt = 0; if (X.cur !== undefined) { /* xUbPre picks the idle again */ }
    if (typeof XSOL !== "undefined" && XSOL.mx.indexOf(c) < 0) XSOL.mx.push(c);
    r.rg = cap; }
  SGR.rise.push(r); } catch (e) { try { xE(e); } catch (e2) {} } }
function sgrPlayerRise() { if (sgrOn()) { SGR.rv = 1.6; sgrFlash(); } }
function sgrFlash() { try { let d = document.getElementById("xRevFx"); if (!d) { d = document.createElement("div"); d.id = "xRevFx"; d.style.cssText = "position:fixed;inset:0;z-index:40;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 55%,rgba(220,255,245,.85),rgba(110,240,200,.55) 45%,rgba(40,160,130,.25) 100%);transition:opacity 1.5s ease-out"; document.body.appendChild(d); }
  d.style.transition = "none"; d.style.opacity = "1"; void d.offsetWidth; d.style.transition = "opacity 1.5s ease-out"; d.style.opacity = "0"; } catch (e) {} }
(window.XHK || (window.XHK = [])).push(() => { try { const now = performance.now(), dt = Math.min(0.1, Math.max(0, (now - (SGR.last || now)) / 1000)); SGR.last = now;
  if (SGR.rv > 0) SGR.rv = Math.max(0, SGR.rv - dt);
  const R = J.rz; if (R && !R.up && R.t <= XPAR2.rez.r + 0.001 && sgrOn()) { R.up = 1; sgRiseStart(R.a); }
  for (let i = SGR.rise.length - 1; i >= 0; i--) { const r = SGR.rise[i], c = r.c; r.t += dt;
    if (!c.m.parent || r.t > r.dur + 0.6) { SGR.rise.splice(i, 1); continue; }
    if (r.act) { xUbPre(c); r.X.mx.update(dt); xUbCarry(r.X); } else if (!c.ub) { const f = Math.max(0, 1 - r.t / r.dur); c.m.rotation.x = -1.48 * f * f; } } } catch (e) {} });
// the standing model comes in with a jade burst; the corpse's record is dropped (sgRevive removes its model)
if (typeof sgRevive === "function") { const rv0 = sgRevive; sgRevive = function (a) { try { if (a && a.xm) { const i = SGR.rise.findIndex((r) => r.c === a.xm); if (i >= 0) SGR.rise.splice(i, 1); } if (a && a.g && sgrOn() && typeof sgxShardBurst === "function") sgxShardBurst({ x: a.g.position.x, y: (a.g.position.y || 0) + 0.9, z: a.g.position.z }, 20, 0x8dffd8, 1.4); } catch (e) {} return rv0.apply(this, arguments); }; }
// first person: hold the Resurrect arms through the channel (idle clip = hand up with the orb), then drop them; the gun stays down and silent
function sgrFpSus(dt) { const live = running && player && player.hp > 0 && typeof jOn === "function" && jOn() && J.pick === "Sage" && sgrOn();
  if (!live) { SGR.end = 0; return null; }
  if (J.rz && (!J.eq || J.eq.st === "rec")) { SGR.end = 0.5; SGR.rec = 1; return { k: "x", code: "KeyX", st: "hold", t: 0, d0: 0.5, h: 0, bn: 0, alt: false }; }
  if (SGR.end > 0 && !J.eq) { SGR.end -= dt || 0; if (SGR.end <= 0) { SGR.end = 0; try { VM.sw = VM.swT = xReeqT("x", xEqWeap()); VM.ins = 0; } catch (e) {} return null; } return { k: "x", code: "KeyX", st: "rec", t: SGR.end, rec: 0.5, d0: 0.5, h: 0, bn: 0, alt: false }; }
  return null; }
if (typeof xAfTick === "function") { const a1 = xAfTick; xAfTick = function (dt) { let s = null; try { s = sgrFpSus(dt); } catch (e) {} if (!s) return a1.apply(this, arguments); const q0 = J.eq; J.eq = s; try { return a1.apply(this, arguments); } finally { J.eq = q0; } }; }
if (typeof shoot === "function") { const s1 = shoot; shoot = function () { try { if (J.rz && J.pick === "Sage" && jOn() && sgrOn()) return; } catch (e) {} return s1.apply(this, arguments); }; }
// the revived player's own view: the camera rises off the floor while the flash fades
try { const rr = renderer.render; renderer.render = function (s, c) { if (c === camera && SGR.rise.length) { const q = new THREE.Quaternion(); for (const r of SGR.rise) if (r.rg && r.c.m.parent) { const x = Math.min(1, r.t / r.dur), e = x * x * (3 - 2 * x); for (const [b, p0, q0] of r.rg) { b.position.lerpVectors(p0, b.position, e); q.copy(q0).slerp(b.quaternion, e); b.quaternion.copy(q); } r.c.m.updateMatrixWorld(true); } }
  if (SGR.rv > 0 && c === camera) { const k = SGR.rv / 1.6, e = k * k; c.position.y -= 0.9 * e; c.rotation.x += 0.6 * e; c.updateMatrixWorld(true); } return rr.apply(this, arguments); }; } catch (e) {}
// ---- PHOENIX RUN IT BACK FIRST PERSON (lane vs-abilanim, Jeff 2026-12-11 11:42 "pheonix ult animation doesnt exist") ----
// Before: X played the generic quick flick (Hawk cast, one hand) and nothing else showed the 10 s ult on the player's own screen.
// Reference (visual only, nothing shipped from it; qa/abilanim/ref/phx_sheet.jpg = valorant.fandom.com/wiki/Run_It_Back "Cast",
// "Marker", "Revive" stills, 1920x1080), measured: cast = BOTH hands come up as fists in front of the face (left fist ~37% of
// the width from the left at mid height, right fist ~68% across and ~15% higher), forearms wrapped in orange flame licks
// (licks ~1/3 forearm long, yellow-white at the root to orange at the tips); wiki stats: 10 s incl. a 1 s activation
// animation, revive = 1 s dissipate + 1.4 s respawn. Our take (procedural, own shapes): the ability arms take the shared
// two-handed Hawk cast pose as a base, each arm is solved by a two-bone IK to the fist points below, the fingers curl to
// fists, flame tongues (the Run It Back marker's own flame shader) ride the forearms; while the ult runs a warm screen-edge
// glow (one static DOM gradient, no GL pass) and a 10 s bar sit on the HUD. Offline from J.rib, online from the own 'rib'
// state row (xRibNet).
var XRIBFX = !/[?&]noribfx\b/.test(typeof location !== "undefined" ? location.search || "" : ""); // ?noribfx: back to the old bare Run It Back visuals
var XRIB = { T: 1.0, t: -1, base: "FP_Guide_S0_E_Hawk_Cast", bu: 0.3, rib0: 0, l0: 10, net: 0, netT: 0, err: null, last: null, el: null,
  // camera-space fist targets (m; x right, y up, -z forward) and knuckle directions; u = fraction of the 1 s activation
  K: [[0, { L: [-0.22, -0.46, -0.5], R: [0.24, -0.46, -0.5], c: 0 }], [0.24, { L: [-0.15, -0.02, -0.66], R: [0.19, 0.03, -0.67], c: 1 }],
    [0.7, { L: [-0.145, -0.01, -0.65], R: [0.185, 0.04, -0.66], c: 1 }], [1, { L: [-0.22, -0.46, -0.5], R: [0.24, -0.46, -0.5], c: 0.2 }]],
  kn: { L: [0.42, 0.62, -0.66], R: [-0.18, 0.8, -0.57] } };
// pure (tests): pose at fraction u -> { L, R, c (fist curl 0..1), w (blend weight) }
function xRibKey(u) { const K = XRIB.K; u = Math.max(0, Math.min(1, u)); let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++;
  const [t0, a] = K[i], [t1, b] = K[i + 1], f0 = (u - t0) / Math.max(1e-6, t1 - t0), f = f0 * f0 * (3 - 2 * f0), lv = (x, y) => x.map((v, j) => v + (y[j] - v) * f);
  return { L: lv(a.L, b.L), R: lv(a.R, b.R), c: a.c + (b.c - a.c) * f, w: Math.min(1, u / 0.08) * Math.min(1, (1 - u) / 0.12) }; }
function xRibV() { return XRIB.v || (XRIB.v = [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3())); }
function xRibQ() { return XRIB.q || (XRIB.q = [0, 1, 2].map(() => new THREE.Quaternion())); }
// turn bone o so that world direction a maps onto world direction b (a premultiplied world rotation, written back in local space)
function xRibTurn(o, a, b) { if (!o || !o.parent) return; const [q] = xRibQ(); // turn bone o so world direction a maps onto world direction b
  // xAfFov scales the rig root (1, s, s): a premultiplied world rotation under that shear under-rotates and overshoots
  // sideways and never lands (and getWorldQuaternion cannot represent a sheared world matrix). Solve in the parent's
  // local space instead: N = parent world 3x3 maps local directions to world ones, so l = N^-1 * a is the feature's
  // parent-space direction and one local-space turn l -> N^-1 * b lands on b exactly, at any rig scale.
  const inv = XRIB.mi || (XRIB.mi = new THREE.Matrix4()); o.parent.updateWorldMatrix(true, false); inv.copy(o.parent.matrixWorld).invert();
  const l = a.clone().transformDirection(inv).normalize(), t = b.clone().transformDirection(inv).normalize();
  o.quaternion.premultiply(q.setFromUnitVectors(l, t)); o.updateMatrixWorld(true); }
// two-bone IK (shoulder -> elbow -> hand) to world target t, elbow bent toward world pole direction p
function xRibIK(R, side, t, p) { const up = xAfBone(R, side + "_Shoulder"), lo = xAfBone(R, side + "_Elbow"), h = xAfBone(R, side + "_Hand"); if (!up || !lo || !h) return;
  const [a, b, c, d, e, el] = xRibV(); up.getWorldPosition(a); lo.getWorldPosition(b); h.getWorldPosition(c);
  const L1 = a.distanceTo(b), L2 = b.distanceTo(c); d.subVectors(t, a); let D = d.length(); if (D < 1e-5) return; d.divideScalar(D); D = Math.max(Math.abs(L1 - L2) + 1e-3, Math.min((L1 + L2) * 0.995, D));
  e.copy(p).addScaledVector(d, -p.dot(d)); if (e.lengthSq() < 1e-8) e.set(0, -1, 0); e.normalize();
  const cA = Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), sA = Math.sqrt(1 - cA * cA); el.copy(a).addScaledVector(d, L1 * cA).addScaledVector(e, L1 * sA);
  xRibTurn(up, b.clone().sub(a).normalize(), el.clone().sub(a).normalize()); lo.getWorldPosition(b); h.getWorldPosition(c);
  xRibTurn(lo, c.clone().sub(b).normalize(), d.clone().multiplyScalar(D).add(a).sub(b).normalize()); }
// fist curl: each finger joint turns about the bone-local axis that brings its tip toward the palm (found once per rig on the
// base pose by trying the six axis signs), by an angle per joint
var XRIB_FING = [["Index", [1.25, 1.45, 0.9]], ["Middle", [1.3, 1.5, 0.9]], ["Ring", [1.3, 1.5, 0.9]], ["Pinky", [1.3, 1.45, 0.85]], ["Thumb", [0.35, 0.55, 0.5]]];
function xRibCurlAx(R) { if (R.ribAx) return R.ribAx; const out = []; R.sc.updateMatrixWorld(true);
  const AX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((v) => new THREE.Vector3(...v)), q = new THREE.Quaternion(), tip = new THREE.Vector3(), pal = new THREE.Vector3();
  for (const side of ["L", "R"]) { const h = xAfBone(R, side + "_Hand"), m1 = xAfBone(R, side + "_Middle1"), i1 = xAfBone(R, side + "_Index1"); if (!h || !m1) continue;
    for (const [f, ang] of XRIB_FING) for (let j = 1; j <= 3; j++) { const b = xAfBone(R, side + "_" + f + j), end = xAfBone(R, side + "_" + f + "3"); if (!b || !end) continue;
      const goal = () => (f === "Thumb" && i1 ? i1.getWorldPosition(pal) : h.getWorldPosition(pal).lerp(m1.getWorldPosition(tip), 0.55)), q0 = b.quaternion.clone(); let best = null, bd = 1e9;
      for (const ax of AX) { b.quaternion.copy(q0).multiply(q.setFromAxisAngle(ax, 0.5)); b.updateMatrixWorld(true); const g = goal().clone(); end.updateMatrixWorld(true); const dd = end.getWorldPosition(tip).distanceTo(g); if (dd < bd) { bd = dd; best = ax; } }
      b.quaternion.copy(q0); b.updateMatrixWorld(true); out.push([b, best, ang[j - 1]]); } }
  return (R.ribAx = out); }
function xRibCurl(R, c) { if (!(c > 0)) return; const q = xRibQ()[0]; for (const [b, ax, a] of xRibCurlAx(R)) b.quaternion.multiply(q.setFromAxisAngle(ax, a * c)); R.sc.updateMatrixWorld(true); }
// the flame tongues on the forearms (camera-space planes, upright, facing the camera; the marker's flame shader)
function xRibFlames(R) { if (R.ribFl) return R.ribFl; const g = new THREE.Group(); g.name = "xrib-flames"; const fl = [];
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
  for (let i = 0; i < 8; i++) { const m = typeof phxMat === "function" && typeof phxMARK !== "undefined" ? phxMat("rbm", phxMARK, 11 + i * 1.7) : new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true });
    m.blending = THREE.AdditiveBlending; m.depthWrite = false; m.fog = false; const o = new THREE.Mesh(geo, m); o.renderOrder = 12; o.frustumCulled = false; o.raycast = () => {}; g.add(o); fl.push(o); }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
  glow.renderOrder = 12; glow.raycast = () => {}; g.add(glow);
  const glow2 = glow.clone(); glow2.material = glow.material.clone(); g.add(glow2); R.ribGl2 = glow2;
  g.visible = false; return (R.ribFl = { g, fl, glow }); }
function xRibFlamePlace(R, w, t) { const F = xRibFlames(R); if (F.g.parent !== camera) camera.add(F.g); F.g.visible = w > 0.02;
  const [a, b] = xRibV(), cinv = XRIB.ci || (XRIB.ci = new THREE.Matrix4()); camera.updateMatrixWorld(true); cinv.copy(camera.matrixWorld).invert(); let i = 0;
  for (const side of ["L", "R"]) { const lo = xAfBone(R, side + "_Elbow"), h = xAfBone(R, side + "_Hand"), m = xAfBone(R, side + "_Middle1"); if (!lo || !h) continue; lo.getWorldPosition(a).applyMatrix4(cinv); h.getWorldPosition(b).applyMatrix4(cinv); const mk = m ? m.getWorldPosition(new THREE.Vector3()).applyMatrix4(cinv) : b.clone();
    for (let k = 0; k < 4; k++) { const o = F.fl[i++]; const f = [0.35, 0.62, 0.9, 1.15][k], p = k < 3 ? a.clone().lerp(b, f) : b.clone().lerp(mk, 0.6); const s = 2.4 * (k < 3 ? 0.045 + 0.012 * k : 0.07) * (0.85 + 0.15 * Math.sin(t * 13 + i * 2.3));
      o.position.set(p.x + (k % 2 ? 0.02 : -0.02), p.y - 0.01, p.z + 0.06); o.scale.set(s * 0.8, s * 2.3, 1); o.rotation.set(0, 0, (side === "L" ? -0.25 : 0.25) * (k < 3 ? 1 : 0.4));
      if (o.material.uniforms && o.material.uniforms.uA) o.material.uniforms.uA.value = w; else o.material.opacity = w; } }
  const h2 = xAfBone(R, "R_Hand"); if (h2) { h2.getWorldPosition(a).applyMatrix4(cinv); F.glow.position.copy(a); F.glow.scale.setScalar(0.16 + 0.03 * Math.sin(t * 9)); F.glow.material.opacity = 0.3 * w; }
  const h3 = xAfBone(R, "L_Hand"); if (h3 && R.ribGl2) { h3.getWorldPosition(a).applyMatrix4(cinv); R.ribGl2.position.copy(a); R.ribGl2.scale.setScalar(0.16 + 0.03 * Math.sin(t * 9 + 1)); R.ribGl2.material.opacity = 0.3 * w; } }
// HUD: screen-edge fire glow + the 10 s bar (DOM, static gradient; opacity only)
function xRibHud(left) { try { let E = XRIB.el; if (!E) { if (typeof document === "undefined" || !document.body) return; E = XRIB.el = { v: document.createElement("div"), b: document.createElement("div"), f: document.createElement("i"), s: 0 };
      XRIB.bg = "radial-gradient(ellipse 72% 68% at 50% 50%,rgba(255,120,30,0) 62%,rgba(255,110,25,.26) 80%,rgba(255,170,60,.6) 100%)"; E.v.id = "xRibVig"; E.v.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:6;opacity:0;transition:opacity .25s"; E.v.style.background = XRIB.bg;
      E.b.id = "xRibBar"; E.b.style.cssText = "position:fixed;left:50%;top:29%;width:190px;height:6px;margin-left:-95px;box-shadow:0 0 10px rgba(255,120,30,.7);background:rgba(40,16,6,.6);pointer-events:none;z-index:7;opacity:0;transition:opacity .2s;border-radius:2px;overflow:hidden";
      E.f.style.cssText = "display:block;height:100%;width:100%;background:linear-gradient(90deg,#ffb347,#ff6a1a);transform-origin:0 50%"; E.b.appendChild(E.f); document.body.appendChild(E.v); document.body.appendChild(E.b);
      E.t = document.createElement("div"); E.t.id = "xRibTxt"; E.t.style.cssText = "position:fixed;left:50%;top:calc(29% - 22px);width:190px;margin-left:-95px;text-align:center;font:700 13px/1 system-ui,sans-serif;letter-spacing:.14em;color:#ffd08a;text-shadow:0 0 8px #ff6a1a,0 1px 2px #000;pointer-events:none;z-index:7;opacity:0;transition:opacity .2s"; document.body.appendChild(E.t); }
    const on = left > 0; if ((E.s > 0) !== on) { E.v.style.opacity = on ? "1" : "0"; E.b.style.opacity = on ? "1" : "0"; if (E.t) E.t.style.opacity = on ? "1" : "0"; } if (on && E.t) E.t.textContent = "RUN IT BACK  " + left.toFixed(1) + " S"; E.s = left; if (on) E.f.style.transform = "scaleX(" + Math.max(0, Math.min(1, left / 10)).toFixed(3) + ")"; } catch (e) { XRIB.err = String(e); } }
function xRibNet(tl) { XRIB.net = Math.max(0, +tl || 0); XRIB.netT = typeof performance !== "undefined" ? performance.now() : 0; }
// time left on the own Run It Back (offline J.rib, online the own state row; a row not refreshed for 0.6 s is over)
function xRibLeft() { if (typeof J !== "undefined" && J.rib > 0) return J.rib; if (XRIB.net > 0) { const age = ((typeof performance !== "undefined" ? performance.now() : 0) - XRIB.netT) / 1000; if (age < 0.6) return Math.max(0, XRIB.net - age); XRIB.net = 0; } return 0; }
function xRibTick(dt) { const left = (typeof running !== "undefined" && running && player && player.hp > 0 && J.pick === "Phoenix") ? xRibLeft() : 0;
  if (left > XRIB.rib0 + 1 && left > 8.5) { XRIB.t = 0; XRIB.l0 = left; } // a new cast (the time left jumped up to ~10 s): the 1 s activation starts
  XRIB.rib0 = left; xRibHud(left); if (left > 0 && XRIBFX && typeof phxRibEmbers === "function") phxRibEmbers(player.x, player.y || 0, player.z, dt, 18, 0.7, 2.0); if (XRIB.t >= 0) { XRIB.t = Math.max(XRIB.t, XRIB.l0 - left); if (XRIB.t >= XRIB.T || !(left > 0)) XRIB.t = -1; } } // game time: the ult's own countdown
// the first-person cast, after the ability viewmodel pass: true when it drew this frame
function xRibFp(dt) { if (!(XRIB.t >= 0) || !XRIBFX) return false;
  const R = xAfReady("Phoenix"); if (!R) { if (running) xAfLoad("Phoenix"); return false; }
  xAfHideGun(); xAfShow(R); if (!xAfPose(R, XRIB.base, XRIB.bu)) return false;
  const u = XRIB.t / XRIB.T, P = xRibKey(u), [, , , , , el] = xRibV(), t = new THREE.Vector3(), pole = new THREE.Vector3(); R.sc.updateMatrixWorld(true); camera.updateMatrixWorld(true);
  const shake = 0.004 * Math.sin(XRIB.t * 41) * (u > 0.24 && u < 0.7 ? 1 : 0); xRibCurlAx(R);
  // targets are authored for the unscaled rig (xAfFov scales the rig root about its origin to the viewmodel FOV): map them through
  // the same scale so the fists land where the arms can reach at any FOV
  const rt = R.root, M0 = XRIB.m0 || (XRIB.m0 = new THREE.Matrix4()), one = XRIB.one || (XRIB.one = new THREE.Vector3(1, 1, 1)); M0.compose(rt.position, rt.quaternion, one).invert(); rt.updateMatrixWorld(true);
  for (const side of ["L", "R"]) { const s = P[side]; t.set(s[0], s[1] + shake, s[2]).applyMatrix4(camera.matrixWorld); pole.set(side === "L" ? -0.6 : 0.6, -1, 0.2).transformDirection(camera.matrixWorld); xRibIK(R, side, t, pole);
    const h = xAfBone(R, side + "_Hand"), m1 = xAfBone(R, side + "_Middle1"); if (h && m1) { const a = h.getWorldPosition(new THREE.Vector3()), k = m1.getWorldPosition(new THREE.Vector3()).sub(a).normalize(), kk = new THREE.Vector3(...XRIB.kn[side]).normalize().transformDirection(camera.matrixWorld); xRibTurn(h, k, k.clone().lerp(kk, Math.min(1, P.c * 1.2)).normalize()); } }
  xRibCurl(R, P.c); xAfPalmFix(R); xRibFlamePlace(R, P.c * P.w, XRIB.t);
  try { for (const k in R.props) if (R.props[k] && R.props[k].g) R.props[k].g.visible = false; } catch (e) {}
  XAF.last = { ag: "Phoenix", k: "x", set: "rib", ph: "rib", clip: XRIB.base, played: XRIB.base, u, item: false, rig: true }; XAF.on = true; XAF.mode = "rib"; return true; }
if (typeof xAfTick === "function") { const r0 = xAfTick; xAfTick = function (dt) { try { xRibTick(dt); } catch (e) { XRIB.err = String(e); } // the cast owns the arms for its 1 s (another ability equipped takes them back)
  if (XRIB.t >= 0 && !J.eq) { let ok = false; try { ok = xRibFp(dt); } catch (e) { if (!XRIB.err) XRIB.err = String(e); XRIB.t = -1; } if (ok) return; }
  try { const R0 = XAF.rig && XAF.rig.Phoenix; if (R0 && R0.ribFl) R0.ribFl.g.visible = false; } catch (e) {} return r0.apply(this, arguments); }; }
// the return seen from inside: the fire burst is around the camera, so the screen edge flares white-gold and fades (0.6 s)
function xRibFlash() { try { xRibHud(xRibLeft()); const E = XRIB.el; if (!E) return; E.v.style.transition = "none"; E.v.style.background = "radial-gradient(ellipse 70% 65% at 50% 50%,rgba(255,200,90,.18) 30%,rgba(255,150,40,.55) 75%,rgba(255,230,160,.85) 100%)"; E.v.style.opacity = "1"; try { const r = document.createElement("div"); r.style.cssText = "position:fixed;left:50%;top:50%;width:60vmin;height:60vmin;margin:-30vmin 0 0 -30vmin;border-radius:50%;pointer-events:none;z-index:7;background:radial-gradient(circle,rgba(255,240,190,0) 48%,rgba(255,190,80,.9) 62%,rgba(255,110,25,0) 72%);transform:scale(.3);opacity:1;transition:transform .5s cubic-bezier(.1,.7,.3,1),opacity .5s"; document.body.appendChild(r); requestAnimationFrame(() => requestAnimationFrame(() => { r.style.transform = "scale(3.2)"; r.style.opacity = "0"; })); setTimeout(() => { try { r.remove(); } catch (e) {} }, 700); } catch (e) {}
  setTimeout(() => { try { E.v.style.transition = "opacity .6s"; E.v.style.opacity = "0"; setTimeout(() => { E.v.style.background = XRIB.bg; E.s = 0; }, 650); } catch (e) {} }, 120); } catch (e) { XRIB.err = String(e); } }
if (typeof phxRibReturn === "function") { const rr0 = phxRibReturn; phxRibReturn = function (p) { const h = rr0.apply(this, arguments); try { if (p && player && Math.hypot(player.x - p.x, player.z - p.z) < 1.5 && J.pick === "Phoenix") xRibFlash(); } catch (e) {} return h; }; }
window.xRibFP = { XRIB, key: xRibKey, tick: xRibTick, fp: xRibFp, net: xRibNet, left: xRibLeft };
// ---- NEON OVERDRIVE FIRST PERSON ----
// Reference (visual only, nothing shipped from it): wiki /Overdrive (8 points, 20 s, a sustained electric beam fired from the
// HAND, 40 rounds at 20/s, the gun is hidden) and the Overdrive showcase / ability preview stills. In Valorant Neon holds her
// right hand out FLAT in front of her chest, palm turned out toward the aim, fingers extended (no fist, no prop, no gun in
// frame), blue-white arcs crawling over the hand, and the beam erupts from the palm. Neon has no authored first-person clip
// of her own (the Rocklan FP pack has no Neon folder; her slots borrow Skye's Hawk flick), so the pose is built here on the
// rig from the shared Hawk equip gesture: the hand comes up over 0.2 s (clip fraction XOD.K), is held flat (every finger
// straightened joint by joint, the palm rolled a half turn about the knuckles so it faces the aim instead of the eye), and
// lowers over 0.24 s when the ult ends. The hold carries a small electric tremble in the clip time and the hand roll.
var XOD = { base: "FP_Guide_S0_E_Hawk_Equip", u: 0.42, up: 0.2, dn: 0.24, roll: 0, t: -1, w: 0, err: null,
  // hand point (camera space m: x right, y up, -z forward) held flat out in front of the chest, and its rest point low at
  // the hip; k = knuckle direction (fingers up and into the aim); pole bends the elbow down and out
  h: [0.16, -0.18, -0.46], h0: [0.26, -0.58, -0.3], k: [-0.25, 0.1, -0.96], pole: [0.8, -1, 0.3],
  l: [-0.3, -0.78, -0.12], l0: [-0.34, -0.82, -0.12] };
function xOdV() { return XOD.v || (XOD.v = [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3())); }
function xOdQ() { return XOD.q || (XOD.q = [0, 1, 2].map(() => new THREE.Quaternion())); }
// pure (tests): the hand point at weight u -> [x, y, z] camera space (rest h0 -> held h)
function xOdKey(u) { u = Math.max(0, Math.min(1, u)); const f = u * u * (3 - 2 * u); return XOD.h0.map((v, i) => v + (XOD.h[i] - v) * f); }
// flat open hand: every phalanx in line with the one before it (the base clip holds the hand in a loose grip)
function xOdStraight(R, side) {
  const [a, c, p, cur, want] = XOD.sv || (XOD.sv = [0, 1, 2, 3, 4].map(() => new THREE.Vector3())), h = xAfBone(R, side + "_Hand");
  for (const F of ["Index", "Middle", "Ring", "Pinky", "Thumb"]) { let prev = h;
    for (let j = 1; j <= 3; j++) { const b = xAfBone(R, side + "_" + F + j), nx = xAfBone(R, side + "_" + F + (j + 1)); if (!b) break;
      if (nx && prev) { b.getWorldPosition(a); nx.getWorldPosition(c); prev.getWorldPosition(p); cur.subVectors(c, a).normalize(); want.subVectors(a, p).normalize();
        if (cur.dot(want) < 0.9995) xRibTurn(b, cur, want); }
      prev = b; } }
  // fingers together: every phalanx of the index, ring and pinky (and 70 % of the thumb) turns parallel to the middle finger,
  // because the wrist-to-knuckle line the straightening above follows fans the fingers out by about 20 degrees
  const m1 = xAfBone(R, side + "_Middle1"), m2 = xAfBone(R, side + "_Middle2");
  if (m1 && m2) { const md = m2.getWorldPosition(new THREE.Vector3()).sub(m1.getWorldPosition(new THREE.Vector3())).normalize();
    for (const [F, k] of [["Index", 1], ["Ring", 1], ["Pinky", 1], ["Thumb", 0.7]]) for (let j = 1; j <= 3; j++) { const b1 = xAfBone(R, side + "_" + F + j), b2 = xAfBone(R, side + "_" + F + (j + 1)); if (!b1 || !b2) break;
      const cd = b2.getWorldPosition(new THREE.Vector3()).sub(b1.getWorldPosition(new THREE.Vector3())).normalize(); xRibTurn(b1, cd, cd.clone().lerp(md, k).normalize()); } }
}
// the Overdrive finger gun: ring and pinky curl into the palm (full), the thumb partly; index and middle stay extended.
// Same per-rig bend axes as the Phoenix fist curl (bone-local, computed once on the base pose).
function xOdGunCurl(R, side) { const q = (XOD.cq || (XOD.cq = new THREE.Quaternion()));
  for (const [b, ax, a] of xRibCurlAx(R)) { if (!b || !b.name) continue; if (b.name.indexOf(side + "_") !== 0) continue;
    const c = /_(Ring|Pinky)/.test(b.name) ? 1 : /_Thumb/.test(b.name) ? 0.35 : 0; if (!c) continue;
    b.quaternion.multiply(q.setFromAxisAngle(ax, a * c)); }
  R.sc.updateMatrixWorld(true); }
// the hand's electric crackle: a soft additive glow plus three arc planes in camera space at the palm (no texture, ~0.1 m)
function xOdGlow(w, t) {
  let F = XOD.gl;
  if (!F) { const g = new THREE.Group(); g.name = "xod-glow"; const geo = new THREE.PlaneGeometry(1, 1);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    glow.renderOrder = 12; glow.raycast = () => {}; g.add(glow);
    const arcs = []; for (let i = 0; i < 3; i++) { let m = null; try { if (typeof neoxMat === "function" && typeof neoxARC !== "undefined") m = neoxMat("odh" + i, neoxARC, 13 + i * 3.1); } catch (e) {}
      if (!m) m = new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      m.depthWrite = false; m.fog = false; m.side = THREE.DoubleSide; const o = new THREE.Mesh(geo, m); o.renderOrder = 12; o.frustumCulled = false; o.raycast = () => {}; g.add(o); arcs.push(o); }
    g.visible = false; F = XOD.gl = { g, glow, arcs }; }
  if (!w) { F.g.visible = false; return; }
  const R = XAF.rig && XAF.rig.Neon; if (!R || !R.sc) { F.g.visible = false; return; }
  const h = xAfBone(R, "R_Middle3") || xAfBone(R, "R_Middle1") || xAfBone(R, "R_Hand"); if (!h) { F.g.visible = false; return; }
  if (F.g.parent !== camera) camera.add(F.g);
  const v = xOdV(), inv = XOD.ci || (XOD.ci = new THREE.Matrix4());
  camera.updateMatrixWorld(true); inv.copy(camera.matrixWorld).invert(); h.getWorldPosition(v[0]).applyMatrix4(inv);
  F.g.visible = true; F.g.position.copy(v[0]); F.g.quaternion.identity(); // camera space: the arcs face the view
  F.glow.scale.setScalar(0.045 + 0.008 * Math.sin(t * 23)); F.glow.material.opacity = 0.34 * w * (0.7 + 0.3 * Math.sin(t * 31));
  for (let i = 0; i < F.arcs.length; i++) { const o = F.arcs[i], an = t * 1.7 + i * 2.1, sc = 0.10 + 0.03 * Math.sin(t * 9 + i);
    o.position.set(Math.cos(an) * sc * 0.7, Math.sin(an * 1.3) * sc, 0.004 * i); o.scale.set(sc * 1.6, sc * 2.2, 1); o.rotation.z = an;
    if (o.material.uniforms && o.material.uniforms.uP) o.material.uniforms.uP.value = 0.2 + 0.4 * Math.abs(Math.sin(t * 17 + i * 2.7)); else o.material.opacity = 0.45 * w; }
}
function xOdActive() { try { return !!(typeof running !== "undefined" && running && player && player.hp > 0 && J.pick === "Neon" && J.a18 && J.a18.od > 0 && typeof jOn === "function" && jOn()); } catch (e) { return false; } }
function xOdTick(dt) {
  const on = xOdActive(), d = Math.max(0, Math.min(0.1, dt || 0));
  if (on) { XOD.t = XOD.t < 0 ? 0 : XOD.t + d; XOD.w = Math.min(1, XOD.t / XOD.up); }
  else if (XOD.t >= 0) { XOD.w -= d / XOD.dn; if (XOD.w <= 0) { XOD.w = 0; XOD.t = -1; if (XOD.gl) XOD.gl.g.visible = false; } }
}
// two-bone IK written for this pose (shoulder -> elbow -> hand): lengths cached from the first call so the solve never
// depends on the previous frame's result, target clamped to the arm's reach, fresh vectors (no shared pools)
function xOdArm(R, side, target, pole) {
  const SH = xAfBone(R, side + "_Shoulder"), EL = xAfBone(R, side + "_Elbow"), HA = xAfBone(R, side + "_Hand"); if (!SH || !EL || !HA) return false;
  // bone lengths are measured every call: the rig root is rescaled by the field of view (xAfFov), so lengths cached on the first
  // frame went stale when it changed and the arm stretched or shrank to the wrong reach
  R.sc.updateMatrixWorld(true); const S = SH.getWorldPosition(new THREE.Vector3()), EP = EL.getWorldPosition(new THREE.Vector3());
  const L1 = S.distanceTo(EP), L2 = EP.distanceTo(HA.getWorldPosition(new THREE.Vector3())); if (!(L1 > 1e-4 && L2 > 1e-4)) return false;
  const d = target.clone().sub(S); const raw = d.length(); if (raw < 1e-4) return false;
  const D = Math.max(Math.abs(L1 - L2) + 1e-3, Math.min((L1 + L2) * 0.999, raw)); d.divideScalar(raw);
  const e = pole.clone().addScaledVector(d, -pole.dot(d)); if (e.lengthSq() < 1e-8) e.set(0, -1, 0); e.normalize();
  const cosA = Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), sinA = Math.sqrt(1 - cosA * cosA);
  const elT = S.clone().addScaledVector(d, L1 * cosA).addScaledVector(e, L1 * sinA), hdT = S.clone().addScaledVector(d, D);
  const dir = (a, b) => b.clone().sub(a).normalize();
  xRibTurn(SH, dir(S, EL.getWorldPosition(new THREE.Vector3())), dir(S, elT));
  const E2 = EL.getWorldPosition(new THREE.Vector3()), H2 = HA.getWorldPosition(new THREE.Vector3());
  xRibTurn(EL, dir(E2, H2), dir(E2, hdT));
  return true;
}
// the first-person Overdrive view: true when it drew this frame (the gun stays hidden while the ult runs)
function xOdFp(dt) {
  const R = xAfReady("Neon"); if (!R) { if (typeof running !== "undefined" && running) xAfLoad("Neon"); return false; }
  if (!xAfPose(R, XOD.base, XOD.u)) return false;
  xAfHideGun(); xAfShow(R);
  R.sc.updateMatrixWorld(true); camera.updateMatrixWorld(true);
  const w = XOD.w, tr = w * (0.0030 * Math.sin(XOD.t * 37.0) + 0.0017 * Math.sin(XOD.t * 61.0 + 1.7));
  const p = XOD.h0.map((v, i) => v + (XOD.h[i] - v) * w), kk = XOD.k;
  const tgt = new THREE.Vector3(p[0] + tr, p[1] + tr * 0.6, p[2]).applyMatrix4(camera.matrixWorld);
  if (!xOdArm(R, "R", tgt, new THREE.Vector3(XOD.pole[0], XOD.pole[1], XOD.pole[2]).normalize().transformDirection(camera.matrixWorld))) return false;
  // the free left hand rests low at the hip, out of the frame (it held the base gesture's item)
  const l = XOD.l0.map((v, i) => v + (XOD.l[i] - v) * w);
  xOdArm(R, "L", new THREE.Vector3(l[0], l[1], l[2]).applyMatrix4(camera.matrixWorld), new THREE.Vector3(-0.5, -1, 0.1).normalize().transformDirection(camera.matrixWorld));
  xOdStraight(R, "R");
  xOdGunCurl(R, "R");
  // the knuckle alignment runs LAST of the bone work: a turn measured here lands exactly, while an earlier
  // turn drifted off target after the curl / palm-socket passes (verified in the isolated FP harness)
  const h = xAfBone(R, "R_Hand"), m1 = xAfBone(R, "R_Middle1");
  if (h && m1) {
    const kn = new THREE.Vector3(kk[0], kk[1], kk[2]).normalize().transformDirection(camera.matrixWorld);
    // xAfFov scales the rig root (1, s, s): a premultiplied world turn under-rotates and overshoots under that
    // shear and never lands. Solve in the hand parent's local space instead: N = parent world 3x3 maps local
    // directions to world ones, so the parent-space target is N^-1 * kn and one local-space turn is exact.
    { const cur = m1.getWorldPosition(new THREE.Vector3()).sub(h.getWorldPosition(new THREE.Vector3())).normalize();
      const inv = XOD.mi || (XOD.mi = new THREE.Matrix4()); inv.copy(h.parent.matrixWorld).invert();
      const o = cur.clone().transformDirection(inv), t = kn.clone().transformDirection(inv);
      h.quaternion.premultiply(xOdQ()[0].setFromUnitVectors(o, t));
      // the roll follows in the same parent space, about the parent-space knuckle axis, so it can never
      // pull the finger line off the target the way a world-space roll does under the (1, s, s) shear
      h.quaternion.premultiply(xOdQ()[1].setFromAxisAngle(t, XOD.roll + 0.03 * Math.sin(XOD.t * 29.0)));
      h.updateMatrixWorld(true); }
  }
  xAfPalmFix(R); xOdGlow(w, XOD.t);
  try { for (const k2 in R.props) if (R.props[k2] && R.props[k2].g) R.props[k2].g.visible = false; for (const k2 in R.guns || {}) if (R.guns[k2] && R.guns[k2].g) R.guns[k2].g.visible = false; } catch (e) {}
  XAF.last = { ag: "Neon", k: "x", set: "od", ph: "od", clip: XOD.base, played: XOD.base, u: XOD.u, item: false, rig: true }; XAF.on = true; XAF.mode = "od"; return true;
}
if (typeof xAfTick === "function") { const o0 = xAfTick; xAfTick = function (dt) {
  try { xOdTick(dt); } catch (e) { if (!XOD.err) XOD.err = String(e); }
  if (XOD.t >= 0 && !J.eq && !XCA.on) { let ok = false; try { ok = xOdFp(dt); } catch (e) { if (!XOD.err) XOD.err = String(e); XOD.t = -1; } if (ok) return; }
  if (XOD.gl && XOD.t < 0) XOD.gl.g.visible = false;
  return o0.apply(this, arguments); }; }
// the beam leaves the palm / fingertips, not the gun muzzle: the knuckles of the posed Overdrive hand (null when the rig is not drawn)
function xOdBeamFrom(dir) {
  try { const R = XOD.t >= 0 ? xAfReady("Neon") : null; if (!R || !R.sc) return null;
    R.sc.updateMatrixWorld(true); const h = xAfBone(R, "R_Middle3") || xAfBone(R, "R_Middle1") || xAfBone(R, "R_Hand"); if (!h) return null;
    const p = h.getWorldPosition(new THREE.Vector3()); if (dir) p.addScaledVector(dir, 0.05); return p; } catch (e) { XOD.err = String(e); return null; }
}
window.xOdFP = { XOD, key: xOdKey, tick: xOdTick, fp: xOdFp, beam: xOdBeamFrom, active: xOdActive };
// ---- END ABILITY ANIM ----
