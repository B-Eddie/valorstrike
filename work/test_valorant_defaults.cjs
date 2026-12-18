// VALORANT defaults audit pass 5 (real page, fresh profile and legacy saves):
//  - every Settings screen control across General, Controls, Crosshair, Video and Audio is compared with the real
//    PC VALORANT default (patch 13.11 reference; default crosshair code 0; key binds; audio and video defaults);
//  - changed defaults: Master volume 100 (was 70), Auto Re-enter Scope Off (was On), HRTF Off (was On),
//    Show inventory Off (was On), Cycle Next/Previous Weapon Wheel Up / Wheel Down (was unbound);
//  - per-row reset defaults snapshot the same values (including Medium graphics quality and Map shadows);
//  - changing settings saves sv: 3 and reloads, row resets return to the real defaults;
//  - legacy saves (old sv / no sv and old vs.keys) migrate old default values to the new defaults while keeping
//    the player's own non-default values; explicit choices in new saves reload unchanged.
//   node work/test_valorant_defaults.cjs
const { boot, lsStore } = require("./page_harness.cjs");
const assert = require("node:assert/strict");

const adv = async (H, ms) => { for (let t = 0; t < ms; t += 50) { H.advance(Math.min(50, ms - t)); await new Promise((r) => setImmediate(r)); } };

function snapshot(H) {
  return JSON.parse(H.xe(`JSON.stringify({
    enC: document.querySelector("#xEnC button.on").dataset.v, enHex: XEC.hex,
    cbH: document.querySelector("#xCbH button.on").dataset.v, cbClass: document.body.classList.contains("x-cbh"),
    sens: S.sens, scoped: S.scopedSens, ads: S.adsSens, invMouse: S.invMouse,
    miniCtr: document.getElementById("xMiniCtr").checked, miniRot: document.getElementById("xMiniRot").checked,
    mmSize: S.mmSize, mmZoom: S.mmZoom, mmCone: S.mmCone,
    mapNames: S.mapNames, hand: document.querySelector("#xHand button.on").dataset.v, invO: document.querySelector("#xInvO button.on").dataset.v,
    showInv: S.showInv, showInvCk: document.getElementById("xShowInv").checked, hideInvCls: document.getElementById("game").classList.contains("x-hideinv"),
    hideHud: S.hideHud, hideHudCk: document.getElementById("xHideHud").checked, hideHudCls: document.getElementById("game").classList.contains("x-hidehud"),
    teamXh: S.teamXh, teamXhCk: document.getElementById("xTeamXh").checked,
    netBuf: S.netBuf, netBufCk: document.getElementById("xNetBuf").checked,
    corpses: S.corpses, corpsesCk: document.getElementById("xCorp").checked,
    blood: S.blood, bloodCk: document.getElementById("xBld").checked,
    tracers: S.tracers, tracersCk: document.getElementById("xTrc").checked,
    autoReload: S.autoReload, autoReloadCk: document.getElementById("xAuR").checked,
    diff: document.querySelector('.seg[data-key="diff"] button.on').dataset.v,
    adsHold: S.adsHold, aimMode: document.querySelector("#xAimMode button.on").dataset.v,
    sniperHold: S.sniperHold, sniperMode: document.querySelector("#xSniperAim button.on").dataset.v,
    autoRescope: S.autoRescope, autoRsUi: document.querySelector("#xAutoRS button.on").dataset.v,
    opZoom: S.opZoom, opZoomUi: document.querySelector("#xOpZoom button.on").dataset.v,
    togWalk: S.togWalk, togWalkCk: document.getElementById("xTogWalk").checked,
    togCrouch: S.togCrouch, togCrouchCk: document.getElementById("xTogCrouch").checked,
    tsens: S.tsens, tsensUi: document.getElementById("sTs").value,
    aimAssist: document.querySelector("#xAim button.on").dataset.v,
    tzUi: document.getElementById("sTz").value, toUi: document.getElementById("sTo").value, tf2: document.querySelector("#xTf2 button.on").dataset.v,
    keys: XS.keys, kbRevWheel: JSON.stringify({ up: xKbRev.WheelUp, down: xKbRev.WheelDown }), kbNext: document.querySelector('#xKb button[data-a="nextW"] b').textContent, kbPrev: document.querySelector('#xKb button[data-a="prevW"] b').textContent,
    xcTgt: document.querySelector("#xcTgt button.on").dataset.v, adsSame: document.querySelector("#xcAdsSame button.on").dataset.v, adsSep: S.adsSep,
    xh: S.xh, xhSw: document.querySelector("#xhSw button.on").title, hext: document.querySelector("#mSet .x-hext").value,
    xc: S.xc, xcAds: S.xcAds, xhd: S.xhd !== false, xhdUi: document.querySelector("#xXhM button.on").dataset.v,
    hm: S.hm, hmUi: document.querySelector('.seg[data-key="hm"] button.on').dataset.v,
    dn: S.dn, dnUi: document.querySelector('.seg[data-key="dn"] button.on').dataset.v,
    gqUi: document.querySelector("#xGQ button.on").dataset.v, gqLabel: document.getElementById("vGQ").textContent,
    cap: String(XS.cap), capUi: document.querySelector("#xFpsL button.on").dataset.v,
    res: XS.res, resUi: document.querySelector("#xRes button.on").dataset.v,
    scale: XS.scale, rscUi: document.querySelector("#xRsc button.on").dataset.v,
    aa: XS.aa, aaUi: document.querySelector("#xAA button.on").dataset.v,
    shd: XS.shd, shdUi: document.querySelector("#xShd button.on").dataset.v,
    sky: XS.sky !== false, skyUi: document.querySelector("#xSky button.on").dataset.v,
    prc: XS.prc, shm: XS.shm, lod: XS.lod,
    vsync: S.vsync, vsyncUi: document.querySelector("#xVsync button.on").dataset.v,
    gov: !!(XGV && XGV.on), govUi: document.querySelector("#xGov button.on").dataset.v,
    fps: S.fps, fpsUi: document.querySelector('.seg[data-key="fps"] button.on').dataset.v,
    bri: S.bright, briUi: document.getElementById("sBri").value,
    sharpen: S.sharpen, sharpenUi: document.querySelector("#xSharp button.on").dataset.v,
    outlines: S.outlines, outlinesUi: document.querySelector("#xOutl button.on").dataset.v,
    vol: S.vol, volUi: document.getElementById("sVol").value, volLabel: document.getElementById("vVol").textContent,
    sfx: S.sfx, sfxUi: document.getElementById("sSfx").value, sfxLabel: document.getElementById("vSfx").textContent,
    voice: S.voice, voiceUi: document.getElementById("sVoice").value, voiceLabel: document.getElementById("vVoice").textContent,
    hrtf: S.hrtf, hrtfCk: document.getElementById("xHrtf").checked,
    allMus: S.allMus, allMusUi: document.getElementById("sAllMus").value, allMusLabel: document.getElementById("vAllMus").textContent,
    mvol: S.mvol, mvolUi: document.getElementById("sMus").value, mvolLabel: document.getElementById("vMus").textContent,
    agentMus: S.agentMus, agentMusUi: document.getElementById("sAgMus").value, agentMusLabel: document.getElementById("vAgMus").textContent,
    videoMus: S.videoMus, videoMusUi: document.getElementById("sVdMus").value, videoMusHidden: document.getElementById("sVdMus").closest(".st-sl").classList.contains("x-nv"),
    muteBg: S.muteBg, muteBgCk: document.getElementById("xMuteBg").checked,
    row: {
      enC: xRowDef.seg.xEnC, cbH: xRowDef.seg.xCbH, invMouse: xRowDef.ck.xInvM, sens: xRowDef.rg.sSens, scoped: xRowDef.rg.sScoped, ads: xRowDef.rg.sAds,
      miniCtr: xRowDef.ck.xMiniCtr, miniRot: xRowDef.ck.xMiniRot, mmSize: xRowDef.rg.sMmSize, mmZoom: xRowDef.rg.sMmZoom, mmCone: xRowDef.ck.xMmCone,
      mapNames: xRowDef.seg.xMapNm, hand: xRowDef.seg.xHand, invO: xRowDef.seg.xInvO,
      showInv: xRowDef.ck.xShowInv, hideHud: xRowDef.ck.xHideHud, teamXh: xRowDef.ck.xTeamXh, netBuf: xRowDef.ck.xNetBuf,
      corpses: xRowDef.ck.xCorp, blood: xRowDef.ck.xBld, tracers: xRowDef.ck.xTrc, autoReload: xRowDef.ck.xAuR, diff: xRowDef.seg["k:diff"],
      aimMode: xRowDef.seg.xAimMode, sniperMode: xRowDef.seg.xSniperAim, autoRs: xRowDef.seg.xAutoRS, opZoom: xRowDef.seg.xOpZoom,
      togWalk: xRowDef.ck.xTogWalk, togCrouch: xRowDef.ck.xTogCrouch, aimAssist: xRowDef.seg.xAim,
      xhM: xRowDef.seg.xXhM, hm: xRowDef.seg["k:hm"], dn: xRowDef.seg["k:dn"],
      gq: xRowDef.seg.xGQ, fpsL: xRowDef.seg.xFpsL, vsync: xRowDef.seg.xVsync, gov: xRowDef.seg.xGov, fpsShow: xRowDef.seg["k:fps"],
      res: xRowDef.seg.xRes, rsc: xRowDef.seg.xRsc, aa: xRowDef.seg.xAA, sharp: xRowDef.seg.xSharp, outl: xRowDef.seg.xOutl, shd: xRowDef.seg.xShd, sky: xRowDef.seg.xSky,
      vol: xRowDef.rg.sVol, sfx: xRowDef.rg.sSfx, voice: xRowDef.rg.sVoice, hrtf: xRowDef.ck.xHrtf, allMus: xRowDef.rg.sAllMus,
      mvol: xRowDef.rg.sMus, agentMus: xRowDef.rg.sAgMus, videoMus: xRowDef.rg.sVdMus, muteBg: xRowDef.ck.xMuteBg
    }
  })`));
}

const XC_DEFAULT = {
  ol: true, olo: 0.5, olt: 1, dot: false, dto: 1, dt: 2, fade: true,
  inr: { on: true, op: 0.8, len: 6, th: 2, off: 3, me: false, mm: 1, fe: true, fm: 1 },
  out: { on: true, op: 0.35, len: 2, th: 2, off: 10, me: true, mm: 1, fe: true, fm: 1 },
  sd: { on: true, op: 0.75, th: 1, c: "#ff0000" }, sgOv: false, c: "#ffffff"
};
const XC_ADS_DEFAULT = JSON.parse(JSON.stringify(XC_DEFAULT));

// Expected real PC VALORANT defaults (patch 13.11 reference) for every control in the Settings screen.
const EXPECTED = {
  // General
  enC: "red", enHex: "#ff4655", cbH: "0", cbClass: false,
  sens: 0.4, scoped: 1, ads: 1, invMouse: false,
  miniCtr: false, miniRot: true, mmSize: 1, mmZoom: 1, mmCone: true,
  mapNames: "always", hand: "right", invO: "v",
  showInv: false, showInvCk: false, hideInvCls: true,
  hideHud: false, hideHudCk: false, hideHudCls: false,
  teamXh: false, teamXhCk: false, netBuf: false, netBufCk: false,
  corpses: true, corpsesCk: true, blood: true, bloodCk: true, tracers: true, tracersCk: true,
  autoReload: false, autoReloadCk: false, diff: "normal",
  // Controls
  adsHold: false, aimMode: "toggle", sniperHold: false, sniperMode: "toggle",
  autoRescope: false, autoRsUi: "0", opZoom: "cycle", opZoomUi: "cycle",
  togWalk: false, togWalkCk: false, togCrouch: false, togCrouchCk: false,
  tsens: 1, tsensUi: "1", aimAssist: "off", tzUi: "100", toUi: "80", tf2: "0", // phone-only Aim assist row is hidden on desktop and defaults to Off here (Medium on phones)
  keys: {
    fwd: "KeyW", back: "KeyS", left: "KeyA", right: "KeyD", walk: "ShiftLeft", crouch: "ControlLeft", jump: "Space", jumpW: "",
    use: "KeyF", abC: "KeyC", abQ: "KeyQ", abE: "KeyE", abX: "KeyX", reload: "KeyR", inspect: "KeyY", drop: "KeyG",
    ping: "KeyZ", comms: "Period", board: "Tab", buy: "KeyB", pri: "Digit1", sec: "Digit2", melee: "Digit3", spike: "Digit4",
    spray: "KeyT", zoomLvl: "", nextW: "WheelUp", prevW: "WheelDown"
  },
  kbRevWheel: JSON.stringify({ up: "CycleNext", down: "CyclePrev" }), kbNext: "Wheel Up", kbPrev: "Wheel Down",
  // Crosshair
  xcTgt: "pri", adsSame: "1", adsSep: false, xh: "#ffffff", xhSw: "White", hext: "#ffffff",
  xc: XC_DEFAULT, xcAds: XC_ADS_DEFAULT, xhd: true, xhdUi: "dynamic", hm: false, hmUi: "0", dn: false, dnUi: "0",
  // Video
  gqUi: "medium", gqLabel: "MEDIUM", cap: "0", capUi: "0", res: "std", resUi: "std", scale: "1", rscUi: "1",
  aa: true, aaUi: "1", shd: "map", shdUi: "map", sky: true, skyUi: "1", prc: 2, shm: 1024, lod: 40,
  vsync: false, vsyncUi: "0", gov: false, govUi: "0", fps: false, fpsUi: "0", bri: 100, briUi: "100",
  sharpen: false, sharpenUi: "0", outlines: true, outlinesUi: "1",
  // Audio
  vol: 100, volUi: "100", volLabel: "100%", sfx: 100, sfxUi: "100", sfxLabel: "100%", voice: 100, voiceUi: "100", voiceLabel: "100%",
  hrtf: false, hrtfCk: false, allMus: 100, allMusUi: "100", allMusLabel: "100%",
  mvol: 40, mvolUi: "40", mvolLabel: "40%", agentMus: 40, agentMusUi: "40", agentMusLabel: "40%",
  videoMus: 40, videoMusUi: "40", videoMusHidden: true, muteBg: true, muteBgCk: true,
  // Per-row reset defaults = fresh-profile defaults
  row: {
    enC: "red", cbH: "0", invMouse: false, sens: "0.4", scoped: "1", ads: "1",
    miniCtr: false, miniRot: true, mmSize: "1", mmZoom: "1", mmCone: true,
    mapNames: "always", hand: "right", invO: "v", showInv: false, hideHud: false, teamXh: false, netBuf: false,
    corpses: true, blood: true, tracers: true, autoReload: false, diff: "normal",
    aimMode: "toggle", sniperMode: "toggle", autoRs: "0", opZoom: "cycle", togWalk: false, togCrouch: false, aimAssist: "off",
    xhM: "dynamic", hm: "0", dn: "0", gq: "medium", fpsL: "0", vsync: "0", gov: "0", fpsShow: "0",
    res: "std", rsc: "1", aa: "1", sharp: "0", outl: "1", shd: "map", sky: "1",
    vol: "100", sfx: "100", voice: "100", hrtf: false, allMus: "100", mvol: "40", agentMus: "40", videoMus: "40", muteBg: true
  }
};

function checkDefaults(actual, label) {
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(EXPECTED).sort(), label + ": snapshot covers every default key");
  for (const k of Object.keys(EXPECTED)) assert.deepEqual(actual[k], EXPECTED[k], label + ": " + k + " default is not the expected real VALORANT value");
}

(async () => {
  // 1. Fresh profile: every control's default, effects and per-row reset snapshot
  const store = lsStore();
  const H = boot({ real3: true, seed: 9, ls: store });
  await adv(H, 150);
  const e0 = H.errors.length;
  checkDefaults(snapshot(H), "fresh profile");

  // 2. Changing values across all tabs saves sv: 3, applies effects, and reloads unchanged
  const xe = H.xe;
  const setv = (sel, v) => xe(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw Error("missing "+${JSON.stringify(sel)});e.value=${JSON.stringify(String(v))};e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return true;})()`);
  const setcb = (id, on) => xe(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.checked=${!!on};e.dispatchEvent(new Event("change",{bubbles:true}));return true;})()`);
  const click = (sel) => xe(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw Error("missing "+${JSON.stringify(sel)});e.click();return true;})()`);
  setv("#sVol", 55);
  setcb("xHrtf", true);
  setcb("xShowInv", true);
  click("#xAutoRS button[data-v='1']");
  click("#xAimMode button[data-v='hold']");
  await adv(H, 80);
  const saved = JSON.parse(store.getItem("vs.set"));
  assert.equal(saved.sv, 3, "new save writes schema marker sv: 3");
  assert.equal(saved.vol, 55, "saved Master volume 55");
  assert.equal(saved.hrtf, true, "saved HRTF On");
  assert.equal(saved.showInv, true, "saved Show inventory On");
  assert.equal(saved.autoRescope, true, "saved Auto Re-enter Scope On");
  assert.equal(saved.adsHold, true, "saved ADS Hold");
  assert.equal(xe('document.getElementById("game").classList.contains("x-hideinv")'), false, "Show inventory On shows the inventory panel");

  const store2 = lsStore([...store]);
  const H2 = boot({ real3: true, seed: 10, ls: store2 });
  await adv(H2, 150);
  const afterReload = snapshot(H2);
  assert.equal(afterReload.vol, 55, "reload keeps Master volume 55"); assert.equal(afterReload.volUi, "55", "reload keeps Master volume slider 55");
  assert.equal(afterReload.hrtf, true, "reload keeps HRTF On"); assert.equal(afterReload.hrtfCk, true, "reload keeps HRTF checkbox On");
  assert.equal(afterReload.showInv, true, "reload keeps Show inventory On"); assert.equal(afterReload.showInvCk, true, "reload keeps Show inventory checkbox On"); assert.equal(afterReload.hideInvCls, false, "reload keeps inventory panel shown");
  assert.equal(afterReload.autoRescope, true, "reload keeps Auto Re-enter Scope On"); assert.equal(afterReload.autoRsUi, "1", "reload keeps Auto Re-enter Scope On button");
  assert.equal(afterReload.adsHold, true, "reload keeps ADS Hold"); assert.equal(afterReload.aimMode, "hold", "reload keeps ADS Hold button");
  assert.deepEqual(afterReload.row, EXPECTED.row, "per-row reset defaults still equal the real VALORANT defaults after reload");

  // row reset returns changed settings to the new defaults
  const resetRow = (rootSel) => H2.xe(`(()=>{const e=document.querySelector(${JSON.stringify(rootSel)});if(!e)return false;const r=(e.closest(".srow")||e).querySelector(".x-reset")||(e.closest(".st-sl")||e).querySelector(".x-reset");if(!r)return false;r.click();return true;})()`);
  assert(resetRow("#sVol"), "Master volume row reset arrow exists");
  assert.equal(H2.xe("S.vol"), 100, "row reset returns Master volume to 100");
  assert(resetRow("#xHrtf"), "HRTF row reset arrow exists");
  assert.equal(H2.xe("S.hrtf"), false, "row reset returns HRTF to Off");
  assert(resetRow("#xShowInv"), "Show inventory row reset arrow exists");
  assert.equal(H2.xe("S.showInv"), false, "row reset returns Show inventory to Off");
  assert.equal(H2.xe('document.getElementById("game").classList.contains("x-hideinv")'), true, "row reset hides the inventory panel again");
  assert(resetRow("#xAutoRS"), "Auto Re-enter Scope row reset arrow exists");
  assert.equal(H2.xe("S.autoRescope"), false, "row reset returns Auto Re-enter Scope to Off");
  assert(resetRow("#xAimMode"), "ADS row reset arrow exists");
  assert.equal(H2.xe("S.adsHold"), false, "row reset returns ADS to Toggle");
  await adv(H2, 80);
  const savedReset = JSON.parse(store2.getItem("vs.set"));
  assert.equal(savedReset.sv, 3, "row reset keeps schema sv: 3");
  assert.equal(savedReset.vol, 100, "row reset persists Master volume 100");
  assert.equal(savedReset.hrtf, false, "row reset persists HRTF Off");
  assert.equal(savedReset.showInv, false, "row reset persists Show inventory Off");
  assert.equal(savedReset.autoRescope, false, "row reset persists Auto Re-enter Scope Off");
  assert.equal(savedReset.adsHold, false, "row reset persists ADS Toggle");

  // 3. Legacy save (old defaults, no schema): old default values migrate; non-default values load; vs.keys migrates too
  const legacyOld = { sens: 1.37, vol: 70, sfx: 77, adsHold: true, sniperHold: true, autoRescope: true, opZoom: "cycle", agentMus: 33, videoMus: 22, hrtf: true, showInv: true, hideHud: true, togCrouch: true };
  const oldStore = lsStore([["vs.set", JSON.stringify(legacyOld)], ["vs.keys", JSON.stringify({ jump: "KeyJ", nextW: "", prevW: "", zoomLvl: "" })]]);
  const Ho = boot({ ls: oldStore });
  await adv(Ho, 80);
  const legacy = JSON.parse(Ho.xe(`JSON.stringify({ sens: S.sens, vol: S.vol, sfx: S.sfx, autoRescope: S.autoRescope, hrtf: S.hrtf, showInv: S.showInv, hideHud: S.hideHud, togCrouch: S.togCrouch, adsHold: S.adsHold, sniperHold: S.sniperHold, agentMus: S.agentMus, videoMus: S.videoMus, volUi: document.getElementById("sVol").value, autoUi: document.querySelector("#xAutoRS button.on").dataset.v, hrtfCk: document.getElementById("xHrtf").checked, showInvCk: document.getElementById("xShowInv").checked, hideInvCls: document.getElementById("game").classList.contains("x-hideinv"), hideHudCls: document.getElementById("game").classList.contains("x-hidehud"), nextW: XS.keys.nextW, prevW: XS.keys.prevW, jump: XS.keys.jump, zoomLvl: XS.keys.zoomLvl, kbNext: document.querySelector('#xKb button[data-a="nextW"] b').textContent, kbPrev: document.querySelector('#xKb button[data-a="prevW"] b').textContent })`));
  assert.equal(legacy.vol, 100, "legacy vol 70 migrates to 100"); assert.equal(legacy.volUi, "100", "legacy volume slider shows 100");
  assert.equal(legacy.autoRescope, false, "legacy autoRescope true migrates to Off"); assert.equal(legacy.autoUi, "0", "legacy Auto Re-enter Scope shows Off");
  assert.equal(legacy.hrtf, false, "legacy HRTF true migrates to Off"); assert.equal(legacy.hrtfCk, false, "legacy HRTF checkbox shows Off");
  assert.equal(legacy.showInv, false, "legacy showInv true migrates to Off"); assert.equal(legacy.showInvCk, false, "legacy Show inventory checkbox shows Off"); assert.equal(legacy.hideInvCls, true, "legacy Show inventory Off hides inventory panel");
  assert.equal(legacy.adsHold, false, "legacy adsHold true migrates to Toggle"); assert.equal(legacy.sniperHold, false, "legacy sniperHold true migrates to Toggle");
  assert.equal(legacy.sens, 1.37, "legacy sens preserved"); assert.equal(legacy.sfx, 77, "legacy sfx preserved"); assert.equal(legacy.agentMus, 33, "legacy agent music preserved");
  assert.equal(legacy.videoMus, 22, "legacy video music preserved"); assert.equal(legacy.hideHud, true, "legacy Hide HUD choice preserved"); assert.equal(legacy.togCrouch, true, "legacy Toggle Crouch preserved"); assert.equal(legacy.hideHudCls, true, "legacy Hide HUD class applied");
  assert.equal(legacy.nextW, "WheelUp", "legacy unbound nextW migrates to Wheel Up"); assert.equal(legacy.prevW, "WheelDown", "legacy unbound prevW migrates to Wheel Down");
  assert.equal(legacy.kbNext, "Wheel Up", "keybind row shows Wheel Up after migration"); assert.equal(legacy.kbPrev, "Wheel Down", "keybind row shows Wheel Down after migration");
  assert.equal(legacy.jump, "KeyJ", "custom legacy keybind preserved"); assert.equal(legacy.zoomLvl, "", "legacy unbound Toggle Zoom Level stays unbound");
  // Changing a migrated setting in the new version writes sv: 3 and reloads that explicit choice
  Ho.xe('(()=>{const e=document.getElementById("xHrtf");e.checked=true;e.dispatchEvent(new Event("change",{bubbles:true}));const a=document.getElementById("xAutoRS").querySelector("button[data-v=\\"1\\"]");a.click();return true;})()');
  await adv(Ho, 80);
  const legSave = JSON.parse(oldStore.getItem("vs.set"));
  assert.equal(legSave.sv, 3, "save after legacy load writes sv: 3");
  assert.equal(legSave.hrtf, true, "new explicit HRTF On saved");
  assert.equal(legSave.autoRescope, true, "new explicit Auto Re-enter Scope On saved");

  // 4. Older save with non-old-default values keeps them; old default values still migrate
  const legacyMixed = { sens: 1.37, vol: 42, adsHold: true, sniperHold: true, autoRescope: true, hrtf: false, showInv: false, togCrouch: true };
  const mixedStore = lsStore([["vs.set", JSON.stringify(legacyMixed)]]);
  const Hm = boot({ ls: mixedStore });
  await adv(Hm, 80);
  const mixed = JSON.parse(Hm.xe('JSON.stringify({ vol: S.vol, autoRescope: S.autoRescope, hrtf: S.hrtf, showInv: S.showInv, adsHold: S.adsHold, sens: S.sens, togCrouch: S.togCrouch })'));
  assert.equal(mixed.vol, 42, "legacy non-default volume 42 preserved");
  assert.equal(mixed.autoRescope, false, "legacy old-default autoRescope true still migrates Off");
  assert.equal(mixed.hrtf, false, "legacy HRTF Off preserved"); assert.equal(mixed.showInv, false, "legacy Show inventory Off preserved");
  assert.equal(mixed.adsHold, false, "legacy Hold migrates Toggle (pass 4 schema)");
  assert.equal(mixed.sens, 1.37, "legacy sens preserved"); assert.equal(mixed.togCrouch, true, "legacy Toggle Crouch preserved");

  // 5. sv: 2 save (pass 4): explicit Hold and non-default volume are preserved; old pass-4 defaults migrate
  const sv2 = { sv: 2, sens: 1.2, vol: 55, adsHold: true, sniperHold: false, autoRescope: true, hrtf: true, showInv: true, hideHud: false, teamXh: false };
  const sv2Store = lsStore([["vs.set", JSON.stringify(sv2)]]);
  const Hv = boot({ ls: sv2Store });
  await adv(Hv, 80);
  const v2 = JSON.parse(Hv.xe('JSON.stringify({ sens: S.sens, vol: S.vol, adsHold: S.adsHold, sniperHold: S.sniperHold, autoRescope: S.autoRescope, hrtf: S.hrtf, showInv: S.showInv })'));
  assert.equal(v2.sens, 1.2, "sv 2 sens preserved"); assert.equal(v2.vol, 55, "sv 2 explicit volume 55 preserved");
  assert.equal(v2.adsHold, true, "sv 2 explicit ADS Hold preserved"); assert.equal(v2.sniperHold, false, "sv 2 explicit sniper Toggle preserved");
  assert.equal(v2.autoRescope, false, "sv 2 old-default Auto Re-enter Scope On migrates Off");
  assert.equal(v2.hrtf, false, "sv 2 old-default HRTF On migrates Off"); assert.equal(v2.showInv, false, "sv 2 old-default Show inventory On migrates Off");

  assert.equal(H.errors.length, e0, "fresh profile no page errors");
  console.log("VALORANT defaults pass 5: PASS (every Settings screen default checked against the real VALORANT list; changed Master volume 100, Auto Re-enter Scope Off, HRTF Off, Show inventory Off, Next/Prev Weapon Wheel Up/Down, Medium/Map preset defaults; save sv:3, reload, row resets, legacy and sv:2 migrations)");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
