// Cast animations + cast flash (user: "can you make the gameplay look better? I think casting is still missing animations").
//  1. FIRST PERSON: no agent / key relies on the procedural neutral gesture any more. The 11 agents with no own ability clip
//     (Fade, Harbor, Neon, Clove, Iso, Miks, Tejo, Veto, Vyse, Waylay, Hush) and the neutral keys of the others (Jett Q,
//     Yoru C/Q, KAY/O E/X, Viper E/X, Raze X, Chamber Q/X) play the shared authored VALORANT FP ability sets built into
//     models/valorant/animations/FP_Abilities.glb (nade / flick / wolf / gaunt / place), borrowed by bone name like the
//     weapon clips; KAY/O E plays his own FP_Grenadier_S0_E_Knife set. Every set referenced by XAF_K exists and has a cast clip.
//  2. CAST FLASH: one pooled additive sprite per ability rig (first person) and a small pool of 8 for third-person casts,
//     drawn at the casting hand on the release frame, sharing one 64x64 canvas texture (no new asset, no new program).
//  3. work/ability_fp_runtime.js matches the block installed in index.html.
//   node work/test_cast_fps.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// ---- 1. first-person set matrix (pure data) ----
const a = html.indexOf('var XAF_SET = {'), b = html.indexOf('var XAF = { rig:');
ok(a > 0 && b > a, 'XAF_SET / XAF_K present');
const C = {}; vm.createContext(C); vm.runInContext(html.slice(a, b) + ';this.SET=XAF_SET;this.K=XAF_K;', C);
const SET = C.SET, K = C.K;
const SHARED = { nade: ['FP_Killjoy_S0_4_Grenade_Equip', 'FP_Killjoy_S0_4_Swarm_Idle', 'FP_Core_Grenade_OverhandThrow', 'FP_Core_Grenade_UnderhandThrow', 'FP_Killjoy_S0_4_Swarm_UnderhandThrow'],
  flick: ['FP_Guide_S0_E_Hawk_Equip', 'FP_Guide_S0_E_Hawk_EquipIdle', 'FP_Guide_S0_E_Hawk_Cast'],
  wolf: ['FP_Guide_S0_Q_Wolf_Equip', 'FP_Guide_S0_Q_Wolf_Idle', 'FP_Guide_S0_Q_Wolf_Cast'],
  gaunt: ['FP_Hunter_S0_E_Equip', 'FP_Hunter_S0_E_IdleAdd', 'FP_Hunter_S0_E_Deploy'],
  place: ['FP_Gumshoe_S0_E_Equip', 'FP_Gumshoe_S0_E_Loop', 'FP_Gumshoe_S0_E_Fire'] };
const FP_ABILITIES = 17; // clips built by work/build_ability_anims.py into models/valorant/animations/FP_Abilities.glb
const ALL_SHARED_CLIPS = [];
for (const s of Object.keys(SHARED)) { const st = SET[s]; ok(st, 'shared set ' + s + ' exists');
  for (const f of ['eq', 'idle', 'cast']) ok(SHARED[s].includes(st[f]), s + '.' + f + ' is a shipped FP_Abilities clip: ' + st[f]);
  for (const f of ['eq', 'idle', 'cast']) ALL_SHARED_CLIPS.push(st[f]); }
ok(SHARED.nade.includes(SET.nade.alt), 'nade alt is the shipped underhand throw');
ok(new Set(ALL_SHARED_CLIPS).size <= FP_ABILITIES, 'shared sets use clips from FP_Abilities.glb only');
const NEUTRAL_AGENTS = ['Fade', 'Harbor', 'Neon', 'Clove', 'Iso', 'Miks', 'Tejo', 'Veto', 'Vyse', 'Waylay', 'Hush'];
const AGENTS = Object.keys(K);
ok(AGENTS.length >= 30 && NEUTRAL_AGENTS.every((g) => AGENTS.includes(g)), 'all agents in XAF_K (' + AGENTS.length + ')');
for (const ag of AGENTS) {
  for (const k of ['c', 'q', 'e', 'x']) {
    if (ag === 'Jett' && k === 'x') continue; // Blade Storm: own gun set (XAF_GUN.bs)
    const sp = K[ag][k]; ok(sp && sp.s, ag + ' ' + k + ' has a clip set');
    ok(sp.s !== 'neutral', ag + ' ' + k + ' plays an authored cast clip, not the neutral gesture (' + sp.s + ')');
    const set = SET[sp.s]; ok(set && (set.cast || set.dirs), ag + ' ' + k + ' set ' + sp.s + ' has a cast clip');
    ok(!set.eq || set.idle, ag + ' ' + k + ' set ' + sp.s + ' has an idle clip with its equip clip');
  }
}
for (const ag of NEUTRAL_AGENTS) for (const k of ['c', 'q', 'e', 'x']) ok(['nade', 'flick', 'wolf', 'gaunt', 'place'].includes(K[ag][k].s), ag + ' ' + k + ' uses a shared authored set: ' + K[ag][k].s);
ok(K['KAY/O'].e.s === 'kayoknife', 'KAY/O E (ZERO/point) plays his own FP_Grenadier_S0_E_Knife set');
ok(K.Jett.q.s === 'gaunt' && K.Yoru.c.s === 'nade' && K.Yoru.q.s === 'nade' && K.Viper.e.s === 'nade' && K.Viper.x.s === 'gaunt' && K['KAY/O'].x.s === 'wolf', 'neutral keys of clip owners now play authored sets');
ok(!/XAF_K[^;]*"neutral"/.test(html), 'XAF_K has no neutral entries left');
// ---- 2. cast flash (behaviour on stubs + wiring) ----
const p0 = html.indexOf('var XAF_CFX = {'), p1 = html.indexOf('function xAfLoad(ag) {', p0);
ok(p0 > 0 && p1 > p0, 'cast flash helpers before xAfLoad');
const mkCtx = () => { const made = []; class V3 { constructor(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; } applyMatrix4(m) { this.x += m.dx || 0; return this; } } class M4 { copy() { return this; } invert() { return this; } }
  class SpriteM { constructor(o) { Object.assign(this, o); this.color = { hex: null, setHex(h) { this.hex = h; } }; } }
  class Sprite { constructor(m) { this.material = m; this.visible = false; this.position = new V3(); this.scale = new V3(1, 1, 1); } }
  class CanvasTexture { constructor(c) { this.canvas = c; made.push(this); } }
  const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, set fillStyle(v) {} }) }) };
  const ctx = { THREE: { Sprite, SpriteMaterial: SpriteM, CanvasTexture, AdditiveBlending: 2, Vector3: V3, Matrix4: M4 }, document: doc, Math, performance: { now: () => 1000 }, xAfPalm: (R, h) => R.sock, xAfSpec: (ag, k) => ({ orb: 0x123456 }), XAF: { t: 1 } };
  vm.createContext(ctx); vm.runInContext(html.slice(p0, p1), ctx); return { ctx, made }; };
{ const { ctx, made } = mkCtx();
  const t1 = ctx.xAfCastFxTex(), t2 = ctx.xAfCastFxTex(); ok(t1 && t1 === t2 && made.length === 1, 'one shared 64x64 cast flash texture');
  const R = { cfx: ctx.xAfCastFxMake(), cfxT: 0, sock: { getWorldPosition(v) { v.x = 0.2; v.y = -0.1; v.z = -0.6; return v; }, x: 0.2, y: -0.1, z: -0.6 }, root: { updateWorldMatrix() {}, matrixWorld: {} } };
  ok(R.cfx && R.cfx.core.visible === false && R.cfx.halo.visible === false && R.cfx.core.material.map === t1 && R.cfx.halo.material.map === t1, 'flash core + halo sprites made hidden with the shared texture');
  const set = { hand: 'L', rel: 0.2 };
  ctx.xAfCastMaybe(R, 'q', set, { ph: 'draw', u: 0.5 }); ok(!(R.cfxT > 0), 'no release flash during the draw');
  ctx.xAfCastMaybe(R, 'q', set, { ph: 'cast', u: 0 }); ok(R.cfxT > 0 && R.cfx.core.material.color.hex === 0x123456 && R.cfx.halo.material.color.hex === 0x123456, 'equip cast: flash at the cast clip start, tinted with the ability colour');
  const T0 = R.cfxT; ctx.xAfCastMaybe(R, 'q', set, { ph: 'cast', u: 0.3 }); ok(R.cfxT === T0, 'equip cast: no second flash inside the same cast');
  R.cfxT = 0; ctx.xAfCastMaybe(R, 'q', set, { ph: 'recover', u: 0.8 }); ok(!(R.cfxT > 0), 'no flash in recover');
  R.cfxT = 0; R.cfPh = ''; ctx.xAfCastMaybe(R, 'q', set, { ph: 'cast', u: 0 });
  ctx.xAfCastFx(R, 0.05, { orb: 1 }, set, { ph: 'cast', u: 0 }); ok(R.cfxT > 0 && R.cfx.core.visible && R.cfx.halo.visible && R.cfx.core.material.opacity > 0.5 > R.cfx.halo.material.opacity && R.cfx.halo.scale.x > R.cfx.core.scale.x, 'flash core + wider halo drawn and fading at the palm');
  for (let i = 0; i < 10; i++) ctx.xAfCastFx(R, 0.05, { orb: 1 }, set, { ph: 'recover', u: 0.8 }); ok(!R.cfx.core.visible && !R.cfx.halo.visible && ctx.XAF_CFX.v !== null, 'flash ends hidden, scratch vectors reused');
  // held-charge glow: soft pulse at the holding hand while the ability is out
  ctx.xAfCastFx(R, 0.016, { orb: 0x223344 }, set, { ph: 'hold', u: -1 }); ok(R.cfxT === 0 && R.cfx.core.visible && R.cfx.halo.visible && R.cfx.core.material.opacity < 0.4 && R.cfx.core.material.color.hex === 0x223344, 'held-charge glow pulses low while the ability is out');
  ctx.xAfCastFx(R, 0.016, { orb: 0x223344 }, set, { ph: 'recover', u: 0.8 }); ok(!R.cfx.core.visible && !R.cfx.halo.visible, 'held glow hidden when the cast recovers');
  // quick cast: crosses the release fraction once
  ctx.xAfCastMaybe(R, 'c', set, { ph: 'quick', u: 0.05 }); ok(!(R.cfxT > 0), 'quick cast: no flash before the release fraction');
  ctx.xAfCastMaybe(R, 'c', set, { ph: 'quick', u: 0.25 }); ok(R.cfxT > 0, 'quick cast: flash at the release fraction');
  R.cfxT = 0; ctx.xAfCastMaybe(R, 'c', set, { ph: 'quick', u: 0.5 }); ok(!(R.cfxT > 0), 'quick cast: once per cast');
}
ok(/R\.cfx = xAfCastFxMake\(\); if \(R\.cfx\) root\.add\(R\.cfx\.core, R\.cfx\.halo\)/.test(html), 'flash core + halo created once per ability rig (pooled, children of the rig root)');
ok(/R\.cfxT = 0; if \(R\.cfx\) \{ R\.cfx\.core\.visible = false; R\.cfx\.halo\.visible = false; \}/.test(html), 'flash hidden when the ability viewmodel turns off');
ok(/xAfCastMaybe\(R, k, set, P\); xAfCastFx\(R, dt, sp, set, P\);/.test(html), 'xAfTick drives the flash');
ok(/rcl \+= 0\.022; rclH \+= k === "q" \? -0\.014/.test(html), 'release adds a small camera kick that recovers like recoil');
// ---- 3. third-person cast flash + typed poses ----
const t0 = html.indexOf('var XABA_TY = {'), t1 = html.indexOf('// Key poses per style', t0);
const T = {}; vm.createContext(T); vm.runInContext(html.slice(t0, t1) + ';this.TY=XABA_TY;', T);
for (const ag of AGENTS) { const ty = T.TY[ag]; ok(ty, 'third-person cast style for ' + ag);
  for (const k of ['c', 'q', 'e', 'x']) { if (ag === 'Jett' && k === 'x') continue; ok(ty[k] && /^[a-z0-9]+$/.test(ty[k]), ag + ' ' + k + ' third-person cast style: ' + ty[k]); } }
ok(/xAfCastFxTex\(\)/.test(html.slice(html.indexOf('function xAbaFx(A, G)'), html.indexOf('function xAbaEnd(M)'))), 'third-person flash reuses the first-person glow texture');
ok(/XABA\.sf\.length >= 8/.test(html), 'third-person flash pool capped at 8 sprites');
ok(/if \(A\.ph === "release" && !A\.fx\) \{ A\.fx = 1; xAbaFx\(A, G\); \}/.test(html), 'third-person flash fires on the release frame');
ok(/A\.fx = 0; xAbaFxHide\(A\);/.test(html), 'third-person flash hidden when the cast ends');
// ---- 4. source copy in sync ----
const i0 = html.indexOf('// ---- ABILITY FIRST PERSON ----'), i1 = html.indexOf('// ---- END ABILITY FIRST PERSON ----');
ok(fs.readFileSync(path.join(__dirname, 'ability_fp_runtime.js'), 'utf8') === html.slice(i0, i1) + '// ---- END ABILITY FIRST PERSON ----\n', 'work/ability_fp_runtime.js matches the block in index.html');
console.log('test_cast_fps: PASS (' + n + ' checks)');
