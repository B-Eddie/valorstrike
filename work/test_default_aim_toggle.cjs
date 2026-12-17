// VALORANT defaults: ADS and Sniper Rifle Aim start on Toggle for a fresh profile, and old saves cannot force Hold.
// Real right-button events through xMD: first click scopes in, next clicks cycle Operator / Chamber Tour De Force
// 2.5x -> 5x, next click scopes out; Vandal ADS toggles in/out. A legacy vs.set with adsHold/sniperHold true loads
// all other values but starts on Toggle; new saves write schema sv: 3 and keep an explicit Hold across a reload.
// Pass 5 defaults also checked here: volume 100, Auto Re-enter Scope Off, HRTF Off, Show inventory Off.
//   node work/test_default_aim_toggle.cjs
const { boot, lsStore } = require("./page_harness.cjs");
const assert = require("node:assert/strict");

const advFor = async (H, ms) => { for (let t = 0; t < ms; t += 50) { H.advance(Math.min(50, ms - t)); await new Promise((r) => setImmediate(r)); } };

function segState(H, id) {
  return JSON.parse(H.xe(`JSON.stringify({ on: [...document.getElementById(${JSON.stringify(id)}).querySelectorAll("button.on")].map((b) => b.dataset.v), holdOn: document.querySelector("#${id} button[data-v='hold']").classList.contains("on"), toggleOn: document.querySelector("#${id} button[data-v='toggle']").classList.contains("on") })`));
}
function assertToggleUi(H) {
  for (const id of ["xAimMode", "xSniperAim"]) {
    const s = segState(H, id);
    assert.deepEqual(s.on, ["toggle"], id + " selects Toggle on a fresh profile: " + JSON.stringify(s));
    assert.equal(s.toggleOn, true, id + " Toggle has .on");
    assert.equal(s.holdOn, false, id + " Hold is not .on");
  }
  const raw = H.xe('JSON.stringify({ a: xRowDef.seg.xAimMode, s: xRowDef.seg.xSniperAim })');
  assert.deepEqual(JSON.parse(raw), { a: "toggle", s: "toggle" }, "per-row reset defaults snapshot Toggle: " + raw);
}
function scopeState(H) {
  return JSON.parse(H.xe(`JSON.stringify({ ads, duScoped: du.scoped, lv: xSC.lv, tz: xSC.tz, hold: xRH.hold || 0, scope: document.getElementById("scope").style.display, cross: document.getElementById("cross").style.display, lens: document.getElementById("scope").className })`));
}
const settle = (H) => H.xe("xADu(0.4); true");
const fov = (H) => +H.xe("+camera.fov.toFixed(3)");
const wantFov = (H, z) => +H.xe(`+xSCf(${z}).toFixed(3)`);
const rclick = (H) => { H.mouse(2, true); H.mouse(2, false); };
const errs = (H, from) => JSON.stringify(H.errors.slice(from).map((e) => String((e && e.stack) || e.message || e)).slice(0, 3));

(async () => {
  // 1. Fresh profile: defaults, UI, other pass 1-3 defaults
  const H = boot({ real3: true, seed: 5, ls: lsStore() });
  const e0 = H.errors.length;
  const xe = H.xe;
  assert.equal(xe("S.adsHold"), false, "fresh S.adsHold default Toggle");
  assert.equal(xe("S.sniperHold"), false, "fresh S.sniperHold default Toggle");
  assertToggleUi(H);
  const expected = JSON.parse(xe(`JSON.stringify({
    adsHold: S.adsHold, sniperHold: S.sniperHold, autoRescope: S.autoRescope, opZoom: S.opZoom, togWalk: S.togWalk, togCrouch: S.togCrouch,
    sens: S.sens, scopedSens: S.scopedSens, adsSens: S.adsSens, invMouse: S.invMouse, vol: S.vol,
    sfx: S.sfx, voice: S.voice, allMus: S.allMus, agentMus: S.agentMus, videoMus: S.videoMus, muteBg: S.muteBg, hrtf: S.hrtf,
    sharpen: S.sharpen, outlines: S.outlines, vsync: S.vsync, mapNames: S.mapNames, leftHand: S.leftHand, invHoriz: S.invHoriz, netBuf: S.netBuf,
    corpses: S.corpses, blood: S.blood, tracers: S.tracers, showInv: S.showInv, hideHud: S.hideHud, teamXh: S.teamXh,
    mmSize: S.mmSize, mmZoom: S.mmZoom, mmCone: S.mmCone, autoReload: S.autoReload, xh: S.xh, xcAds: S.xcAds.c,
    miniRot: !!document.getElementById("xMiniRot").checked, miniCtr: !!document.getElementById("xMiniCtr").checked,
    xc: S.xc, xsd: S.xc.sd, xhd: S.xhd !== false
  })`));
  assert.equal(expected.autoRescope, false, "Auto Re-enter Scope default Off");
  assert.equal(expected.opZoom, "cycle", "Operator Zoom default Cycle");
  assert.equal(expected.togWalk, false, "Toggle Walk default off");
  assert.equal(expected.togCrouch, false, "Toggle Crouch default off");
  assert.equal(expected.sens, 0.4, "mouse sensitivity default 0.4");
  assert.equal(expected.scopedSens, 1, "scoped sensitivity multiplier default 1");
  assert.equal(expected.adsSens, 1, "ADS sensitivity multiplier default 1");
  assert.equal(expected.invMouse, false, "invert mouse default off");
  assert.equal(expected.autoReload, false, "auto-reload default off");
  assert.equal(expected.vol, 100, "Master volume default 100");
  assert.equal(expected.sfx, 100, "SFX volume default 100");
  assert.equal(expected.voice, 100, "voice-over volume default 100");
  assert.equal(expected.allMus, 100, "all music default 100");
  assert.equal(expected.agentMus, 40, "agent select music default 40");
  assert.equal(expected.videoMus, 40, "video music default 40");
  assert.equal(expected.muteBg, true, "mute music out of focus default on");
  assert.equal(expected.hrtf, false, "HRTF default off");
  assert.equal(expected.sharpen, false, "experimental sharpening default off");
  assert.equal(expected.outlines, true, "outlines default on");
  assert.equal(expected.vsync, false, "VSync default off");
  assert.equal(expected.mapNames, "always", "map region names default Always");
  assert.equal(expected.leftHand, false, "handedness default right");
  assert.equal(expected.invHoriz, false, "inventory orientation default vertical");
  assert.equal(expected.netBuf, false, "network buffering display default off");
  assert.equal(expected.corpses, true, "corpses default on");
  assert.equal(expected.blood, true, "blood default on");
  assert.equal(expected.tracers, true, "tracers default on");
  assert.equal(expected.showInv, false, "show inventory default off");
  assert.equal(expected.hideHud, false, "hide HUD default off");
  assert.equal(expected.teamXh, false, "team-colour crosshair default off");
  assert.equal(expected.mmSize, 1, "minimap size default 1");
  assert.equal(expected.mmZoom, 1, "minimap zoom default 1");
  assert.equal(expected.mmCone, true, "minimap vision cones default on");
  assert.equal(expected.miniRot, true, "rotated minimap default on");
  assert.equal(expected.miniCtr, false, "keep player centered default off");
  assert.equal(expected.xh, "#ffffff", "primary crosshair colour default white");
  assert.equal(expected.xcAds, "#ffffff", "ADS crosshair colour default white");
  assert.equal(expected.xhd, true, "crosshair mode default Dynamic");
  assert.equal(expected.xc.ol, true, "crosshair outlines on");
  assert.deepEqual(expected.xc.olo, 0.5); assert.deepEqual(expected.xc.olt, 1);
  assert.equal(expected.xc.dot, false, "crosshair dot default off"); assert.equal(expected.xc.dt, 2); assert.equal(expected.xc.dto, 1);
  assert.deepEqual(expected.xc.inr, { on: true, op: 0.8, len: 6, th: 2, off: 3, me: false, mm: 1, fe: true, fm: 1 }, "inner lines = VALORANT defaults");
  assert.deepEqual(expected.xc.out, { on: true, op: 0.35, len: 2, th: 2, off: 10, me: true, mm: 1, fe: true, fm: 1 }, "outer lines = VALORANT defaults");
  assert.equal(expected.xc.fade, true); assert.equal(expected.xc.sgOv, false); assert.equal(expected.xc.c, "#ffffff");
  assert.deepEqual(expected.xsd, { on: true, op: 0.75, th: 1, c: "#ff0000" }, "sniper scope dot = VALORANT defaults");

  // 2. Real 5v5: Operator, Chamber Tour De Force and Vandal ADS through real right-button events
  await advFor(H, 100);
  xe('J.pick = "Chamber"; FV.pick = "ascent"; FV.srOn = 0; window.xSwift = false; xLob0 = false; startFive(); true');
  await advFor(H, 450);
  xe('FV.buy = 0; FV.menu = false; paused = false; running = true; player.hp = 100; reloading = 0; fcd = 0; BC.eq = ""; BC.td = 0; BC.cd = 0; FV.pri = "Operator"; rw = "pri"; slots.pri = { ammo: 5, rsv: 15 }; ammo = 5; rsv = 15; document.pointerLockElement = renderer.domElement; true');
  await advFor(H, 100);
  assert.equal(xe("running && mode === 'five'"), true, "5v5 running for Operator / Tour De Force");
  assert.equal(xe("xSCw()"), "Operator", "Operator equipped");
  rclick(H);
  let s = scopeState(H);
  assert.equal(s.ads, 2, "Operator first click scopes in: " + JSON.stringify(s));
  assert.equal(s.lv, 1, "Operator first zoom level 1");
  assert.equal(s.tz, 2.5, "Operator target zoom 2.5x");
  assert.equal(s.hold, 0, "Toggle does not arm Hold release");
  assert.equal(s.scope, "block", "sniper lens shown"); assert.equal(s.cross, "none", "hip crosshair hidden while scoped");
  assert.equal(s.lens, "hud o", "Operator lens");
  settle(H); const f1 = fov(H);
  assert.ok(Math.abs(f1 - wantFov(H, 2.5)) < 0.05, `Operator 2.5x FOV ${f1} != ${wantFov(H, 2.5)}`);
  rclick(H);
  s = scopeState(H);
  assert.equal(s.ads, 2, "Operator second click stays scoped: " + JSON.stringify(s));
  assert.equal(s.lv, 2, "Operator second zoom level 2"); assert.equal(s.tz, 5, "Operator target zoom 5x"); assert.equal(s.hold, 0);
  settle(H); const f2 = fov(H);
  assert.ok(Math.abs(f2 - wantFov(H, 5)) < 0.05, `Operator 5x FOV ${f2} != ${wantFov(H, 5)}`);
  assert.ok(f2 < f1, "5x is tighter than 2.5x");
  rclick(H);
  s = scopeState(H);
  assert.equal(s.ads, 0, "Operator third click scopes out: " + JSON.stringify(s));
  assert.equal(s.lv, 0, "zoom level reset"); assert.equal(s.tz, 1, "zoom target back to hip"); assert.equal(s.hold, 0);
  assert.equal(s.scope, "none", "sniper lens hidden"); assert.notEqual(s.cross, "none", "hip crosshair back");
  settle(H); const f3 = fov(H);
  assert.ok(Math.abs(f3 - wantFov(H, 1)) < 0.05, `Operator unscoped FOV ${f3} != ${wantFov(H, 1)}`);
  assert.ok(f3 > f2, "unscoped FOV wider than 5x");

  // Chamber Tour De Force uses the same Operator zoom cycle
  xe('J.pick = "Chamber"; BC.eq = "sn"; BC.td = 5; BC.cd = 0; true');
  assert.equal(xe("xTdfOp()"), true, "Chamber holds Tour De Force");
  assert.equal(xe("xSCw()"), "Operator", "Tour De Force uses Operator zoom levels");
  rclick(H);
  s = scopeState(H);
  assert.equal(s.ads, 2, "TDF first click scopes in: " + JSON.stringify(s));
  assert.equal(s.lv, 1); assert.equal(s.tz, 2.5, "TDF first zoom 2.5x"); assert.equal(s.hold, 0); assert.equal(s.lens, "hud tdf", "TDF lens");
  settle(H); const t1 = fov(H);
  assert.ok(Math.abs(t1 - wantFov(H, 2.5)) < 0.05, `TDF 2.5x FOV ${t1} != ${wantFov(H, 2.5)}`);
  rclick(H);
  s = scopeState(H);
  assert.equal(s.ads, 2, "TDF second click stays scoped: " + JSON.stringify(s));
  assert.equal(s.lv, 2); assert.equal(s.tz, 5, "TDF second zoom 5x"); assert.equal(s.hold, 0); assert.equal(s.lens, "hud tdf");
  settle(H); const t2 = fov(H);
  assert.ok(Math.abs(t2 - wantFov(H, 5)) < 0.05, `TDF 5x FOV ${t2} != ${wantFov(H, 5)}`);
  assert.ok(t2 < t1, "TDF 5x tighter than 2.5x");
  rclick(H);
  s = scopeState(H);
  assert.equal(s.ads, 0, "TDF third click scopes out: " + JSON.stringify(s));
  assert.equal(s.lv, 0); assert.equal(s.tz, 1, "TDF zoom target back to hip"); assert.equal(s.hold, 0); assert.equal(s.scope, "none", "TDF lens hidden");
  settle(H); const t3 = fov(H);
  assert.ok(Math.abs(t3 - wantFov(H, 1)) < 0.05, `TDF unscoped FOV ${t3} != ${wantFov(H, 1)}`);

  // Vandal: ADS is Toggle too (first right-click 1.25x, second right-click off)
  xe('J.pick = "Jett"; BC.eq = ""; BC.td = 0; FV.pri = "Vandal"; rw = "pri"; slots.pri = { ammo: 25, rsv: 75 }; ammo = 25; rsv = 75; reloading = 0; fcd = 0; player.hp = 100; true');
  assert.equal(xe("xSCw()"), "Vandal", "Vandal equipped");
  rclick(H);
  s = scopeState(H);
  assert.equal(s.ads, 1, "Vandal first click ADS in: " + JSON.stringify(s));
  assert.equal(s.tz, 1.25, "Vandal ADS zoom 1.25x"); assert.equal(s.hold, 0, "Vandal ADS Toggle does not arm Hold release");
  settle(H); const v1 = fov(H);
  assert.ok(Math.abs(v1 - wantFov(H, 1.25)) < 0.05, `Vandal ADS FOV ${v1} != ${wantFov(H, 1.25)}`);
  rclick(H);
  s = scopeState(H);
  assert.equal(s.ads, 0, "Vandal second click ADS out: " + JSON.stringify(s));
  assert.equal(s.tz, 1, "Vandal ADS target back to hip"); assert.equal(s.hold, 0);
  settle(H); const v2 = fov(H);
  assert.ok(Math.abs(v2 - wantFov(H, 1)) < 0.05, `Vandal hip FOV ${v2} != ${wantFov(H, 1)}`);
  assert.ok(v2 > v1, "Vandal hip FOV wider than ADS");
  assert.equal(H.errors.length, e0, "5v5 scope clicks: no page errors " + errs(H, e0));

  // 4. Legacy save with old Hold values: other saved settings load, ADS/sniper start on Toggle
  const old = { sens: 1.37, vol: 42, sfx: 77, adsHold: true, sniperHold: true, autoRescope: true, opZoom: "cycle", agentMus: 33, videoMus: 22, hrtf: false, showInv: false, togCrouch: true }; // legacy non-default vol 42 kept; old default autoRescope On migrates Off
  const store = lsStore([["vs.set", JSON.stringify(old)]]);
  const Ho = boot({ ls: store });
  await advFor(Ho, 100);
  const migrated = JSON.parse(Ho.xe('JSON.stringify({ adsHold: S.adsHold, sniperHold: S.sniperHold, autoRescope: S.autoRescope, sens: S.sens, vol: S.vol, sfx: S.sfx, agentMus: S.agentMus, videoMus: S.videoMus, hrtf: S.hrtf, showInv: S.showInv, togCrouch: S.togCrouch, hrtfUi: document.getElementById("xHrtf").checked, showInvUi: document.getElementById("xShowInv").checked, autoUi: document.querySelector("#xAutoRS button.on").dataset.v })'));
  assert.equal(migrated.adsHold, false, "legacy adsHold:true does not force Hold");
  assert.equal(migrated.sniperHold, false, "legacy sniperHold:true does not force Hold");
  assert.equal(migrated.autoRescope, false, "legacy autoRescope:true migrates to Off"); assert.equal(migrated.autoUi, "0", "legacy Auto Re-enter Scope shows Off");
  assertToggleUi(Ho);
  assert.equal(migrated.sens, 1.37, "legacy sens preserved"); assert.equal(migrated.vol, 42, "legacy vol preserved"); assert.equal(migrated.sfx, 77, "legacy sfx preserved");
  assert.equal(migrated.agentMus, 33, "legacy agentMus preserved"); assert.equal(migrated.videoMus, 22, "legacy videoMus preserved");
  assert.equal(migrated.hrtf, false, "legacy HRTF choice preserved"); assert.equal(migrated.showInv, false, "legacy show inventory choice preserved"); assert.equal(migrated.togCrouch, true, "legacy toggle crouch preserved");
  assert.equal(migrated.hrtfUi, false, "legacy HRTF checkbox reflects saved value"); assert.equal(migrated.showInvUi, false, "legacy show inventory checkbox reflects saved value");

  // 5. Choosing Hold in the new version saves sv:2 and survives a reload
  Ho.xe('document.querySelector("#xAimMode button[data-v=\'hold\']").click(); document.querySelector("#xSniperAim button[data-v=\'hold\']").click(); true');
  await advFor(Ho, 100);
  const saved = JSON.parse(store.getItem("vs.set"));
  assert.equal(saved.sv, 3, "new save writes schema marker sv:3: " + JSON.stringify({ sv: saved.sv, adsHold: saved.adsHold, sniperHold: saved.sniperHold }));
  assert.equal(saved.adsHold, true, "explicit Hold saved for ADS"); assert.equal(saved.sniperHold, true, "explicit Hold saved for sniper");
  assert.equal(saved.sens, 1.37, "new save keeps migrated settings");
  const Ho2 = boot({ ls: store });
  await advFor(Ho2, 100);
  assert.equal(Ho2.xe("S.adsHold"), true, "reload keeps explicit ADS Hold");
  assert.equal(Ho2.xe("S.sniperHold"), true, "reload keeps explicit sniper Hold");
  assert.equal(Ho2.xe("S.sens"), 1.37, "reload keeps other migrated settings");
  for (const id of ["xAimMode", "xSniperAim"]) {
    const h = segState(Ho2, id);
    assert.deepEqual(h.on, ["hold"], id + " shows saved Hold after reload: " + JSON.stringify(h));
    assert.equal(h.holdOn, true); assert.equal(h.toggleOn, false);
  }
  assert.equal(Ho2.xe('xRowDef.seg.xAimMode + "," + xRowDef.seg.xSniperAim'), "toggle,toggle", "row reset defaults still Toggle after reload");
  // Row reset arrow returns the saved Hold to the Toggle default and persists it
  Ho2.xe('(() => { const row = document.getElementById("xAimMode").closest(".srow"); row.querySelector(".x-reset").click(); return true; })()');
  await advFor(Ho2, 100);
  assert.equal(Ho2.xe("S.adsHold"), false, "row reset returns ADS to Toggle default");
  const reset = JSON.parse(store.getItem("vs.set"));
  assert.equal(reset.sv, 3); assert.equal(reset.adsHold, false, "row reset persists Toggle with sv:3");

  console.log("default aim toggle: PASS (fresh Toggle defaults, volume 100, Auto Re-enter Scope Off, HRTF Off, Show inventory Off; Operator 2.5x -> 5x -> off; Tour De Force 2.5x -> 5x -> off; Vandal ADS on/off; legacy Hold/default saves migrate while keeping other settings; explicit Hold saves sv:3 and reloads; row reset returns Toggle)");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
