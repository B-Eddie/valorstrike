# ValorStrike ↔ VALORANT parity audit

Date: 2026-12-17 · Reference: **VALORANT PC, patch 13.11** (1 Dec 2026, last patch of the year), mobile controls noted separately.
Code reference: `index.html` (single-file client), `server/` (Node game server), `work/native_maps_runtime.js` (native minimap / maps, mirrored into `index.html`), `vendor/valorant-feel.js` / `server/src/motor.cjs` (shared weapon motor), `models/valorant/weapon-calibration.*` (weapon table).

Verdicts: **SAME** = matches; **FIXED** = changed in pass 1, pass 2, pass 3, pass 4 or pass 5; **EXTRA (kept)** = not in PC VALORANT, kept on purpose (recorded decision); **EXTRA (hidden)** = kept in DOM/save only; **DIFFERENT** = still differs; **MISSING** = not built. Pass 5 = full defaults audit against real PC VALORANT 13.11 defaults (Master volume 100, Auto Re-enter Scope Off, HRTF Off, Show inventory Off, Cycle Next/Prev Weapon Wheel Up/Wheel Down, static HTML Video defaults Medium / Map; save schema `sv: 3` + legacy `vs.set`/`vs.keys` migration; test `work/test_valorant_defaults.cjs`, section 17). Pass 4 = defaults fix (ADS and Sniper Rifle Aim default Toggle, legacy `vs.set` migration via `sv: 2`, other pass 1–3 defaults audited, test `work/test_default_aim_toggle.cjs`). Pass 3 = parity pass 3 (separate crosshair colours, hide Video music slider, 4-slot spray wheel on hold T with tap quick-stamp, Show Inventory / Hide HUD / team-colour crosshair toggles, per-row reset arrows, All Music slider, HRTF toggle, screenshots + visual check). Pass 2 = settings pass after Eddie's six decisions, weapons/economy checks, agent online verification, audit update. Pass 1 = code + audit commit `1e2b037` / evidence note `689069e`.

## Decisions applied in pass 3

1. **Crosshair code format stays `VSXC1.`** (app's own base64url pack/unpack). Do not add a Riot crosshair-code parser/exporter unless its format can be verified accurately.
2. **Each crosshair target has its own colour**: Primary `S.xh` + `S.xc.c`, ADS `S.xcAds.c` (default `#ffffff`), Sniper Scope `S.xc.sd.c` (default `#ff0000`). Selecting a target in `#xcTgt` makes both colour presets `#xhSw` and custom hex `.x-hex` edit that target only.
3. **Video music slider is hidden** (`#mSet` rows get class `x-nv`, CSS `display:none!important`). The row, binding and saved `S.videoMus` stay in place for future video music; settings search skips hidden rows. Nothing is deleted.
4. **Expression wheel built**: hold `T` opens a 4-slot wheel (`#xSpWheel`), move to pick, release `T` or click a slot to stamp; tap `T` (<150 ms) quick-stamps the last pick; slots saved in `vs.xspSlots`; Collection → Sprays has 4 slot selectors (`.x-spray__slot`); touch `SPR` button added.
5. **General toggles added**: Show Inventory (`#xShowInv`), Hide HUD in game (`#xHideHud`), Use team colour for crosshair (`#xTeamXh`).
6. **Per-row reset arrows added** (`.x-reset` in each resettable settings row, defaults snapshotted by `xRowDefInit`/`xRowDef`), in addition to the global "Restore defaults" button.
7. **All Music slider added** (`#sAllMus` → `S.allMus`, multiplies music gain in `muTick`) and **HRTF audio toggle added** (`#xHrtf` → `S.hrtf`, switches `panningModel` in `sPan`/`gaPool` and existing panners) as the remaining small Audio mismatch.

## Decisions applied in pass 4

1. **ADS and Sniper Rifle Aim default Toggle.** `S.adsHold` and `S.sniperHold` default `false` (Toggle) in `index.html`; HTML `#xAimMode` / `#xSniperAim` mark Toggle `.on`, so `xRowDefInit` snapshots Toggle for per-row reset arrows. This supersedes pass 2 decision 4 (Hold). Touch ADS stays tap-toggle.
2. **Legacy saves use the new default.** `save0` now writes schema marker `sv: 2`. On restore, saved `adsHold` / `sniperHold` are applied only when `Number(o.sv) >= 2`; saves from older versions (which always wrote the old Hold default as `true`) load all other settings but keep Toggle. Explicit Hold/Toggle choices saved by the new version reload correctly.
3. **Other pass 1–3 defaults audited, none changed.** General/Mouse: sensitivity 0.4, scoped/ADS 1, invert off, right-handed, vertical inventory, map names Always, rotate minimap on / centered off / size 1 / zoom 1 / cones on, corpses/blood/tracers on, network buffering off, Show Inventory on, Hide HUD off, team crosshair off. Controls: Auto Re-enter Scope On, Operator Zoom Cycle, Toggle Walk/Crouch off. Video: VSync off, sharpening off, outlines on. Audio: SFX 100, voice 100, all music 100, menu/lobby, agent select and hidden video music 40, mute out of focus on, HRTF on. Crosshair: default shape = VALORANT defaults (outlines .5/1, dot off 1/2, inner .8/6/2/3 with movement error off and firing error on, outer .35/2/2/10 with both error multipliers 1, sniper dot red .75/1, primary and ADS colour #ffffff, Crosshair Mode Dynamic). Show Inventory / network buffering / inventory orientation rows are app-specific mappings and keep their current defaults. Kept existing values where sources did not prove a different untouched default (Auto Re-enter Scope and HRTF). **Pass 5 supersedes this paragraph for Master volume 100, Auto Re-enter Scope Off, HRTF Off, Show inventory Off, Cycle Next/Prev Weapon Wheel Up/Wheel Down and static HTML Video Medium/Map; see section 17.**

## Decisions applied in pass 5

1. **Real PC VALORANT defaults fixed** (`index.html`): Master volume `S.vol` 70 → 100 (`#sVol` 100); Auto Re-enter Scope `S.autoRescope` true → false (`#xAutoRS` Off `.on`); HRTF `S.hrtf` true → false (`#xHrtf` unchecked); Show inventory `S.showInv` true → false (`#xShowInv` unchecked); Cycle Next Weapon `nextW` `""` → `WheelUp` and Cycle Previous Weapon `prevW` `""` → `WheelDown` (`xKbRev` maps them to `CycleNext`/`CyclePrev`). Static HTML Video defaults aligned with the fresh desktop runtime: Graphics Quality MEDIUM (`#xGQ` medium `.on`, `#vGQ` MEDIUM) and Cast Shadows Map only (`#xShd` map `.on`); runtime presets stay desktop Medium/Map and low-device Low/Off. All other defaults already matched the real 13.11 values and stay unchanged (section 17 table).
2. **Save schema `sv: 3`.** `save0` writes `sv: 3`. On restore, saves with `sv < 3` (including missing `sv`) drop old-default values before applying: `vol === 70` or `"70"` → new 100; `autoRescope === true` → false; `hrtf === true` → false; `showInv === true` → false. Non-default saved values (e.g. `vol: 42`, explicit true/false choices) are preserved; the pass 4 `sv >= 2` rule for `adsHold`/`sniperHold` is kept.
3. **Legacy `vs.keys` migration.** While loading saved keybinds, empty `nextW`/`prevW` (`""`) from older saves are ignored so the new `WheelUp`/`WheelDown` defaults apply; every other saved or rebound key is kept.
4. **Fresh-profile effects applied.** Boot calls `xParityApply()` outside the saved-object restore block, so the fresh defaults immediately hide `.x-brs` (`#game.x-hideinv`, Show inventory Off) and use `equalpower` panning (HRTF Off); existing panners update too.
5. **Full defaults verified.** New `work/test_valorant_defaults.cjs` asserts every Settings-screen default against the real VALORANT list, fresh-profile UI and per-row reset snapshots, save/reload of changed values with `sv: 3`, row resets, legacy/no-schema saves, mixed non-default saves and `sv: 2` saves; `work/test_default_aim_toggle.cjs`, `work/test_parity_settings_extra.cjs` and `work/test_crosshair_error.cjs` expectations were updated to the same real defaults.
6. **Sources checked:** Riot patch 11.06 (Raw Input Buffer removed), Riot patch 8.0 (Speaker Config Stereo), Riot support/patch notes, VALORANT wiki and community default-config references (valx/default config, volx.jp keyboard/crosshair defaults, keymap.io controls, senseos.gg / crosshair code 0 defaults, dotesports/lagofast/gaming PC settings guides for Show inventory Off, Master volume 100 defaults; conflicting audio guide recommendations kept evidence-based values as noted in section 17).

## Eddie's decisions applied in pass 2

1. **Phone-performance Video controls stay visible** (Graphics quality, Render scale, Dynamic resolution, Skyline, Limit FPS). They protect phones.
2. **Replication hidden from queue UI and menus.** Queue tab `[data-q="rep"]`, its pane and online selector `[data-om="rep"]` have `hidden` + `style="display:none!important"`; `#repBtn` and DOM stay so `work/test_offline_replication.cjs` and server/test support still run. No code deleted.
3. **Extra practice modes kept in a named Practice section.** `<section id="xPractice">` heading `PRACTICE` holds Retake vs bots, Operator Duel, Rifle 2v2, Surf Boreas, Surf Utopia, Aim Training with the same ids; `VS BOTS` keeps 5v5, `VERSUS` keeps Play Versus.
4. **Aim default (superseded in pass 4).** Pass 2 kept Hold; pass 4 sets `S.adsHold` / `S.sniperHold` default Toggle (false) and migrates legacy saves to it. Touch ADS stays tap-toggle.
5. **Bandit run speed 0.8 (5.4 m/s) everywhere.** `server/src/weapons.json`, `models/valorant/weapon-calibration.js`, `models/valorant/weapon-calibration.json` Bandit `runSpeedMultiplier` changed 0.85 → 0.8; `work/test_weapon_values.cjs` API Bandit `.85` → `.8`; `server/test-wiki-weapons.js` already expected 5.4 and now passes without edit.
6. **No scope overlay visual change** in pass 2.

## 1. Settings shell

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT (13.11 PC) does | Verdict |
|---|---|---|---|---|
| Settings shell | Tabs and order | `#mSet` / `#xSTab`: General, Controls, Crosshair, Video, Audio | 5 vertical tabs: General, Controls, Crosshair, Video, Audio | SAME |
| Settings shell | Saved settings storage | `localStorage` `vs.set`, `vs.autoreload`, `vs.aim`, `vs.cap`, `vs.gq`, `vs.minirot`, `vs.minictr`, `vs.vsync`, crosshair `S.xc` + `S.xcAds`, plus pass 3 `vs.xspSlots` (spray wheel slots); restore in `bind("settings persistence")`. Old saves load: missing keys keep defaults. Pass 2 adds `agentMus, videoMus, muteBg, mapNames, leftHand, invHoriz, netBuf, corpses, blood, tracers, sharpen, outlines, opZoom, adsSep, xcAds, xct`; pass 3 adds `allMus, hrtf, showInv, hideHud, teamXh` and `vs.xspSlots`; pass 4 adds save schema `sv: 2` and reads `adsHold`/`sniperHold` only from saves with `sv >= 2` (older saves keep Toggle default, all other values load); pass 5 writes `sv: 3` and migrates old-default `vol` 70/`"70"`, `autoRescope` true, `hrtf` true, `showInv` true to the new defaults while preserving non-default values, and ignores legacy empty `vs.keys.nextW`/`prevW` so WheelUp/WheelDown apply — **FIXED (pass 4 + pass 5)** | Riot account / `GameUserSettings.ini`, crosshair profiles | DIFFERENT (browser-local only); old saves tested |
| Settings shell | Settings search | `.x-setq` input (no id), handler in `bind("parity settings")`: filters `.srow`/`.st-l` text across panes, shows matching panes, clears on tab click or empty query — **FIXED (pass 2)** | Search box | SAME (basic text search; no fuzzy) |
| Settings shell | Reset to default | `.x-setrst` "Restore defaults" button (`xSetResetAll`, keeps `vs.xspSlots` and other non-settings keys) and per-row reset arrows `.x-reset` (`↺`, rendered by `xRowResets` from `xRowDefInit` defaults; resets segment, checkbox, range, colour and dynamic `.xrow[data-xp]` rows; skipped on hidden/profile/code/target rows); `#xcRst` restores default crosshair (shape + all 3 colours + ADS link) — **FIXED (pass 2 + pass 3)** | "Restore Defaults" + per-row reset arrows | SAME (per-row arrows + global restore) |
| Settings shell | Settings cloud sync | Not present | Account-synced settings | MISSING: needs account backend |

## 2. General tab

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| General · Accessibility | Enemy highlight color | `#xEnC` + `xEnemyCol` + `XEC.cols`: Red, Yellow (Deuteranopia), Yellow (Protanopia), Purple (Tritanopia) | Same 4 | SAME |
| General · Accessibility | Colourblind HUD toggle | `#xCbH` hidden (`x-nv`), old state loads | No such setting | EXTRA (hidden) |
| General · Mouse | Mouse sensitivity | `#sSens` → `S.sens` 0.01–5 | Same | SAME |
| General · Mouse | Scoped / ADS sensitivity multipliers | `#sScoped` → `S.scopedSens`, `#sAds` → `S.adsSens`; mouse + touch look | Scoped Sensitivity Multiplier / ADS Sensitivity Multiplier | FIXED (pass 1) |
| General · Mouse | Invert Mouse | `#xInvM` → `S.invMouse` | Invert Mouse | FIXED (pass 1) |
| General · Mouse | Raw Input Buffer | Not present; raw movement deltas | Removed in 11.06 | SAME |
| General · Minimap | Rotate minimap / Keep centered / Size / Zoom / Vision cones | `#xMiniRot`, `#xMiniCtr`, `#sMmSize`, `#sMmZoom`, `#xMmCone`; `minimap`, `nmMinimap`, `nmMmWhole`, `nmMmCone`, `okMMClick` | Same options | FIXED (pass 1) |
| General · Map | Show Map Region Names | `#xMapNm` (Always / Buy phase / Never) → `S.mapNames`; `xMapNamesOn()` gates `XCALL.visible`, callout cache/`mmStatic`, `xLoc`, and native `xLoc` in `work/native_maps_runtime.js` — **FIXED (pass 2)** | Always / Buy Phase / Never | SAME |
| General · Other | Handedness (right / left) | `#xHand` → `S.leftHand`; `vmTick` mirrors viewmodel gun/knife x position and rotations; defaults to right — **FIXED (pass 2)** | Right-handed / Left-handed viewmodel | DIFFERENT: local first-person viewmodel mirror only (no third-person/remote handedness) |
| General · Other | Inventory orientation | `#xInvO` (vertical / horizontal) → `S.invHoriz`; `#game.x-invh` toggles `.x-brs` inventory layout — **FIXED (pass 2)** | HUD option (layout) | SAME (with pass 3 Show Inventory toggle) |
| General · Other | Network buffering display | `#xNetBuf` → `S.netBuf`; `xFpsText` appends ` · net buffer <ping> ms` when on — **FIXED (pass 2)** | Network buffering stats line | DIFFERENT: shown in FPS readout only when FPS display is on; not full network stats panel |
| General · Other | Corpses / Blood / Bullet tracers | `#xCorp` → `S.corpses` (xDie skips `XDEAD`, `xParityApply` hides existing bodies); `#xBld` → `S.blood` (red drop particles in `bfx2Flesh`, default on); `#xTrc` → `S.tracers` (tracer create in `bFx` gated, default on) — **FIXED (pass 2)** | Show Corpses / Blood / Bullet Tracers toggles | SAME (lightweight visuals) |
| General · Other | Show Inventory | `#xShowInv` → `S.showInv` (default off; pass 5 fixed from on and `xParityApply()` applies `#game.x-hideinv` on fresh profiles); `#game.x-hideinv` hides `.x-brs` ammo/credits panel — **FIXED (pass 3 + pass 5 default)** | Show Inventory toggle (default Off) | SAME |
| General · Other | Hide HUD in game | `#xHideHud` → `S.hideHud`; `#game.x-hidehud` hides `.hud`, `.x-brs`, `.x-ann`, `#xSv`; touch controls stay visible — **FIXED (pass 3)** | Hide HUD (toggle) | SAME (keeps touch controls) |
| General · Other | Use team colour for crosshair | `#xTeamXh` → `S.teamXh`; `xTeamColHex()` returns `#3d8bff` with `body.x-cbh` (colourblind HUD) else `#2fd6c3`; `xhDraw`/`xsdDraw` use it for crosshair preview and HUD crosshair — **FIXED (pass 3)** | Use team colour for crosshair (ally/enemy team colour) | DIFFERENT: single ally team colour (`#2fd6c3`, blue-orange colourblind `#3d8bff`), not per-enemy outline colour |
| General · Other | Spectator options | Not present | Spectator-specific HUD options | MISSING: no spectator mode/settings |
| General · Gameplay | Auto-reload / Bot difficulty | Rows hidden (`x-nv`); auto-reload default off; bot difficulty server-side only | No such settings | EXTRA (hidden) |
| General · Outline | Enemy highlight / teammate silhouette | `XEC.hex` enemies; `XSIL` teammate/spike silhouette gated by `S.outlines` (`#xOutl`) — **FIXED (pass 2 adds toggle; default on)** | Enemy highlight colour; teammates show through walls | SAME (toggle added) |

## 3. Controls tab

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| Controls · Aim | ADS / Sniper Aim Hold / Toggle | `#xAimMode` → `S.adsHold`, `#xSniperAim` → `S.sniperHold`; default Toggle (`false`; Toggle `.on` in HTML; legacy saves without `sv: 2` ignored so they keep Toggle; pass 5 keeps schema `sv: 3`; fresh profile and reload tested); touch stays tap-toggle | Hold / Toggle, default Toggle | FIXED (pass 1; pass 4 fixed the default to Toggle and legacy-save migration); touch DIFFERENT (tap-toggle) |
| Controls · Aim | Auto Re-enter Scope | `#xAutoRS` → `S.autoRescope` default Off (pass 5 fixed from On; legacy old-default true migrates to Off, explicit new saves reload) — **FIXED (pass 5 default)** | On / Off, default Off | FIXED (pass 1; pass 5 corrected default) |
| Controls · Aim | Operator Zoom Cycle / Toggle | `#xOpZoom` (Cycle default / Toggle) → `S.opZoom`; with default Toggle aim, RMB cycles 2.5x→5x→off; Toggle RMB enters/exits scope; new keybind `zoomLvl` ("Toggle Zoom Level", default unbound) calls `xZoomLvl()` — **FIXED (pass 2 + pass 4 default aim)** | Operator zoom cycle/hold option | SAME (Cycle/Toggle naming; no separate Hold mode) |
| Controls · Movement | Toggle Walk / Toggle Crouch | `#xTogWalk`, `#xTogCrouch` in `moveP` | Same | FIXED (pass 1) |
| Controls · Keybinds | Rebindable keys | `XKB` incl. pass 2: `spike` ("Equip Spike", default Digit4), `zoomLvl`→`ZoomLvl`, `nextW` ("Cycle to Next Weapon", default `WheelUp`; pass 5 fixed from unbound), `prevW` ("Cycle to Previous Weapon", default `WheelDown`; pass 5 fixed from unbound); `xKbRev` maps WheelUp→CycleNext, WheelDown→CyclePrev; legacy empty `vs.keys` nextW/prevW migrate to the wheel defaults; handled in main keydown via `xCycleWeapon(dir)` and `xZoomLvl()` — **FIXED (pass 2 + pass 5 defaults)** | Equip Spike key, cycle weapons, Zoom bind (default wheel cycle next/prev) | DIFFERENT: still a subset (no separate PTT/team/party voice binds) |
| Controls · Touch | Touch sensitivity / layout / size / opacity / left FIRE | `#sTs`, `#xArr`, `#sTz`, `#sTo`, `#xTf2` kept | Mobile only | SAME (kept for touch) |
| Controls · Touch | Aim assist / auto-shoot | Hidden/removed pass 1 | None | EXTRA (hidden) |
| Controls · Touch | Touch ADS mode | Tap-toggle; desktop Hold/Toggle rows guarded by `!xTouch` | Mobile option | DIFFERENT (unchanged) |

## 4. Crosshair tab

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| Crosshair | Preview | `#xhPrev` (`xhDraw`, `xsdDraw`) follows active target | Live preview | SAME |
| Crosshair | Colour presets | `#xhSw` + `XC_COL` 8 presets; swatches apply to active target via `xColSet(c)` using `xColTgt`/`xColSyncUI`/`xColDef` — **FIXED (pass 3)** | 8 presets + custom hex | SAME |
| Crosshair | Custom hex colour | `#mSet .x-hex` / `.x-hext` inputs (no id) + `xHexApply()`; lowercased `#rrggbb`, updates active target colour (`xCTgt` primary/ADS/sniper), swatch state, preview, saved in `vs.set` — **FIXED (pass 2 + pass 3 per-target)** | Hex/custom colour | SAME |
| Crosshair | Outlines, dot, inner/outer lines, movement/firing error, sniper scope dot | `XCF` / `xcUI` / `xcRestore` / `xhDraw` | Same options | SAME |
| Crosshair | Crosshair mode Static / Dynamic | `#xXhM` → `S.xhd` | Crosshair mode | SAME |
| Crosshair | Separate Primary / ADS / Sniper Scope crosshairs | Target selector `#xcTgt` (pri/ads/sniper): ADS edits `S.xcAds` with `#xcAdsRow` / `#xcAdsSame` (default On = primary for ADS, off = separate); sniper target edits `S.xc.sd.*`; `xhDraw` uses `S.xcAds` in-game when `ads===1 && S.adsSep`. Each target now has its own colour: primary `S.xh` + `S.xc.c`, ADS `S.xcAds.c` (`ca` in profiles, default `#ffffff`), sniper `S.xc.sd.c` (`cs` in profiles, default `#ff0000`); `xcApplyTo` copies `c`/`sd.c`; `xcReset` resets shape and all 3 colours — **FIXED (pass 2 + pass 3)** | Separate Primary / ADS / Sniper Scope profiles and colours | SAME (local profiles) |
| Crosshair | Crosshair profiles | `#xcProf` select, `#xcProfSave` / `#xcProfDel`; snapshots (`xcSnapshot`, `xcProfApply`, `xcProfStore`, `xcProfRender`, `xcProfSel`) in `localStorage` `vs.xcp` — **FIXED (pass 2)** | Multiple saved crosshair profiles | SAME (local only, not account-synced) |
| Crosshair | Import / export crosshair code | `.x-xcode` text input (no id), `#xcExp` / `#xcImp`, `VSXC1.` base64url pack/unpack (`xcCodePack` / `xcCodeUnpack`) round-trips Primary/ADS/Sniper shapes and all 3 target colours (`c`, `ca`, `cs`) — **FIXED (pass 2 + pass 3)**; format kept `VSXC1.` by pass 3 decision 1 | Crosshair code import/export | DIFFERENT: app's own `VSXC1.` format, not Riot crosshair code format (decision) |
| Crosshair | Reset crosshair | `#xcRst` restores `S.xc`/`S.xcAds` defaults, primary colour `#ffffff`, ADS colour `#ffffff`, sniper colour `#ff0000`, ADS separation off — **FIXED (pass 2 + pass 3)** | Restore default | SAME |
| Crosshair | Hit marker / damage number toggles | Hidden `x-nv` | None | EXTRA (hidden) |

## 5. Video tab

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| Video | Quality presets / render scale / dynamic resolution / skyline | `#xGQ`, `#xRsc`, `#xGov`, `#xSky` kept visible; default Graphics Quality Medium desktop / Low low-end device (`xGQApply`), Cast shadows Map; pass 5 aligned static HTML `#xGQ`/`#vGQ` Medium and `#xShd` Map with the fresh desktop runtime snapshot — **FIXED (pass 5 static HTML defaults)** | Not PC settings (PC has separate quality options; default Medium preset) | EXTRA (kept by decision 1 for phone performance) |
| Video | Limit FPS | `#xFpsL` → `XS.cap` | Separate FPS limits + VSync | DIFFERENT (kept; single limit list) |
| Video | VSync | `#xVsync` stored only; browser owns presentation | VSync | DIFFERENT (stored only) |
| Video | Resolution / display mode / aspect ratio | `#xRes` pixel ratio only; no fullscreen/windowed/aspect | Fullscreen / Windowed / Borderless, aspect ratio | MISSING |
| Video | Anti-aliasing / shadows | `#xAA`, `#xShd` | AA (None/MSAA 2x/4x/FXAA), Cast Shadows | DIFFERENT (simplified choices) |
| Video | Show FPS and ping | `.seg[data-key="fps"]` readout | Stats / FPS display | SAME |
| Video | Brightness | Hidden (`x-nv`), old save loads | No brightness slider | EXTRA (hidden) |
| Video | Experimental sharpening | `#xSharp` → `S.sharpen`; `xVidFilter()` applies CSS `contrast(1.06) saturate(1.08)` combined with brightness, restored in `xConEnd` — **FIXED (pass 2, CSS filter not a shader)** | Experimental sharpening | DIFFERENT: CSS post-filter |
| Video | Teammate and Spike outlines | `#xOutl` → `S.outlines`; gates `XSIL.on` (default on, reload safe via init + `xParityApply`) — **FIXED (pass 2)** | Teammate outlines / Spike highlight option | SAME (toggle) |
| Video | Vignette / Bloom / Distortion / Improve clarity / Anisotropic filtering / material & texture quality / multithreaded / Reflex / CPU anti-lag / colourblind video mode | Not present | Present | MISSING (not feasible as web settings or low value) |

## 6. Audio tab

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| Audio | Master volume | `#sVol` → `S.vol` default 100 (pass 5 fixed from 70; legacy vol 70 migrates to 100, non-default e.g. 42 preserved), `audVol()` — **FIXED (pass 5 default)** | Master volume 100 | SAME |
| Audio | Sound effects | `#sSfx` → `S.sfx`, `AUD.sfxG` | Sound Effects volume | FIXED (pass 1) |
| Audio | Voice-over | `#sVoice` → `S.voice`, `AUD.voiceG` | Voice-Over volume | FIXED (pass 1) |
| Audio | Music split | `#sAllMus` (`S.allMus` default 100, multiplies overall music gain in `muTick`), `#sMus` (Menu & Lobby, `S.mvol`), `#sAgMus` (Agent Select, `S.agentMus`); `#sVdMus` (Video, `S.videoMus`) kept in DOM/save but its row is hidden (`x-nv`) by pass 3 decision 3 (no video music track yet); `muTick` gain picks via `muMode()` and multiplies `S.allMus` — **FIXED (pass 2 + pass 3)** | All Music / Menu & Lobby / Agent Select / Video | SAME (All Music + split; Video row hidden by decision) |
| Audio | Mute music when out of focus | `#xMuteBg` → `S.muteBg` (default on); `muTick` mutes when `document.hidden` — **FIXED (pass 2)** | Mute-out-of-focus | SAME |
| Audio | Video volume / Announcer / Voice chat volume | Not present | Separate sliders | MISSING: no video/announcer audio buses; voice chat absent |
| Audio | Speaker config / HRTF option | `#xHrtf` → `S.hrtf` (default off; pass 5 fixed from on; legacy old-default true migrates to Off; `xParityApply()` applies equalpower on fresh profiles); `sPan` and `gaPool` set `panningModel` to `S.hrtf ? "HRTF" : "equalpower"`; `xParityApply` updates existing `SPOOL`/`GA.slots` panners — **FIXED (pass 3 + pass 5 default)** | Speaker Config / HRTF (default Off) | DIFFERENT: HRTF toggle added; no full speaker-config choices |
| Audio | Voice chat | None | Team/party voice, PTT, devices | MISSING: needs WebRTC voice backend |
| Audio | Occlusion / footsteps / gun audio, limiter | Approximate 3D SFX, master limiter (`test_audio_*`) | Exact mix | DIFFERENT (approximate); limiter SAME |

## 7. Weapons

Shared data: `WEAP` (index.html), `BUY`, `XRSV`, `VRUN`/`vRunK`, `XSZ`, `xSC*`, shared motor `vendor/valorant-feel.js` / `server/src/motor.cjs`, `server/src/weapons.json`, `models/valorant/weapon-calibration.*`. Pass 2 check: `server/test-values-game.js`, `server/test-spread.js`, `server/test-economy.js`, `server/test-gunplay.js`, `server/test-wiki-weapons.js`, `work/test_weapon_values.cjs`, `work/test_weapon_cadence_page.cjs` all pass.

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| Weapons · Data | Prices and buy-list placement | `BUY` 20 guns with 13.11 prices | Same | SAME |
| Weapons · Data | Fire rate, magazine, reserve, damage bands, pellets | `WEAP`, `XRSV`, `weapons.json`; tests above | Wiki 13.11 / valorant-api | SAME |
| Weapons · Data | Reload times incl. Bucky / Marshal per-round, Outlaw barrels | `xRT()`, `XRLP`, `reloading`; `test-gunplay` | Same | SAME |
| Weapons · Data | Equip / holster time | Client per-gun equip times come from calibration overrides (`index.html` ~24694 incl. knife 0.6); server uses `equipTimeSeconds` from `weapons.json`; `test-gunplay` covers reload cancel / swap / knife | Per-gun equip time | SAME (calibration-driven both sides) |
| Weapons · Movement | Normal run speed + Bandit | `VRUN`/`vRunK`; Bandit 0.8 (5.4 m/s) in client, `server/src/weapons.json`, both calibration files; `work/test_weapon_values.cjs` expects `.8` — **FIXED (pass 2, decision 5)**; `server/test-wiki-weapons.js` passes | Wiki values | SAME |
| Weapons · Movement | ADS / scoped movement speed | `moveP`: ADS ×0.76; scoped Operator/Tour De Force ×0.72, Outlaw ×0.80, Marshal ×0.90 | Same | FIXED (pass 1) |
| Weapons · ADS | ADS / scoped sensitivity | `S.adsSens` / `S.scopedSens` on top of 1/zoom | Same | FIXED (pass 1) |
| Weapons · Scope | Zoom levels / overlay / re-scope / release / cancels / Auto Re-enter Off / Outlaw barrels / Hold-Toggle | `XSZ`, `xScopeT`, `xSCgo`, `xRS*`, `xRH`, `xMD`, `#xAutoRS`; tests `test_sniper_rescope*` pass; pass 2 adds Operator Cycle/Toggle + Toggle Zoom Level bind; pass 4 defaults aim to Toggle so RMB on Operator/Tour De Force goes 2.5x→5x→off (real right-click test `test_default_aim_toggle.cjs`) | Same behaviour (overlay visual unchanged by decision 6) | SAME |
| Weapons | Spread, recoil, movement/air/crouch accuracy, alt-fire, Outlaw bloom, Chamber Tour De Force | Shared motor + `gFire`/`xBurst`/`xTdfOp`; `test-spread`, `test_weapon_cadence_page`, `test_weapon_values` | Same | SAME |
| Weapons | Gun damage / mag / rate rows (Operator, Marshal, Outlaw, Vandal, Phantom, Sheriff, Ghost, Classic, Shorty, Frenzy, Bandit, Stinger, Spectre, Bucky, Judge, Bulldog, Guardian, Warden, Ares, Odin, Knife) | `WEAP`, `BUY`, `XRSV`; verified by `test_weapon_values` / `test-wiki-weapons` | Same 13.11 tables (Melee 50/100, 75/150) | SAME |

## 8. Buy menu, economy, round flow, Spike

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| Economy | Starting credits / cap / kill & plant / round win / loss ladder / survivor / endgame | `FV`, `pay`, `fEnd`, `fSurvLoss`, `LOSS_B`, `capC`; `server/test-economy.js` passes | Same | SAME |
| Economy | Buy phase timing / buy menu | 45 s first round else 30 s; click-to-buy categories | Same timing; full sell/refund/request UI | DIFFERENT: sell/refund/request flows not fully built |
| Economy | Spike Rush / Swiftplay economy | Mode rules in `server/src/modes.js` lines 69–80 with wiki comments and client mirror `index.html` ~6961–6965; code values match wiki | Spike Rush orbs / Swiftplay accelerated economy | SAME per source check; live gameplay not re-run here |
| Round flow | 5v5 Unrated rules / round timer / post-round / elimination win | `FIVE_WIN = 13`, swap at 12, Endgame 12–12, ~100 s round clock, 7 s post-round, `fEnd` | First to 13, swap at 12, Endgame 12–12, 1:40, 7 s | SAME |
| Spike | Plant / fuse / defuse / half checkpoint / radius / HUD | 4 s plant, 45 s fuse, 7 s defuse (3.5 s half), radius/damage, HUD markers | Same | SAME |
| Round flow | Competitive / Premier ranks, overtime rules | None | Competitive 13 + OT; Premier divisions/standings | MISSING: see backend list |

## 9. Agents

Roster: `KITS` (index.html) + `#mAg` roster modal; all 30 agents with names/roles match 13.11 (Veto, Miks included); `#xAgT` label 30. Offline kits work for all 30. Pass 2 checked the previously listed online gaps against the current tree (other chats closed them in `work/HANDOFF.md` updates dated Nov 5–6): server rows for the 18-agent kits (`agents18.js` `A18_NET_KINDS`, `TYPES18`), client `a18NetSync` / `a18NetMesh` / `a18NetFree` rows for all listed kinds (`susp`, `pull`, `flow`, `flash`, `seize`, `haunt`, `nightfall`, `regrowth`, `trail`, `seeker`, `hawk`, `harmon`, `mpulse`, `bassq`, `waveform`, `mesh`, `sensor`, `gnet`, `anni`, `divide`, `gwell`, `nova`, `star`, `cove`, `tide`, `reckon`, `undercut`, `conting`, `fastlane`, etc.), devices (`netSyncDevices` for Turret/Alarmbot/Trapwire/Trademark/Blast Pack/Spycam/Owl Drone), smokes, reveal shells, Reyna (`netReynaSync`), Chamber/Tour De Force, Phoenix RIB/Hot Hands, Omen Dark Cover/Paranoia, Skye regrowth/trail/seeker/hawk, Fade Haunt/seeker, Miks Waveform/Harmonize/Bassquake, Deadlock GravNet/Mesh/Sensor/Annihilation. Dedicated tests pass (listed in section 13). No agent code change was needed in pass 2. Limit: a full two-client live session could not be run here because the sparse checkout lacks `server/public/worlds` assets (`World asset missing: meta.json`); look/yaw/height remain visually unverified in this environment.

| Agents | Status |
|---|---|
| All 30 agent rows (Jett, Phoenix, Sova, Sage, Reyna, Omen, Killjoy, Raze, Skye, Breach, Cypher, Chamber, Iso, Neon, Yoru, Waylay, Hush, Fade, Gekko, KAY/O, Tejo, Brimstone, Viper, Astra, Harbor, Clove, Miks, Deadlock, Vyse, Veto) | Offline kits SAME; online rows/handlers present and covered by agent tests passed this pass; any remaining differences are visual fidelity (module look/scale/yaw) — not re-verified in a live two-client match here |

Online-related tests passed this pass: `work/test_agents18_net.cjs` (every server fx kind renders/drops), `work/test_server_effects.cjs` (Sage barrier segments), `work/test_online_devices.cjs` (real server snapshot to device models), `work/test_skye_regrowth_client.cjs`, `test_skye_seeker_client.cjs`, `test_skye_trail_client.cjs`, `test_a18_gravnet.cjs`, `test_a18_kayo_fx.cjs`, `test_mpfx_rowfx.cjs`, `test_net_trademark.cjs`, `test_net_trapwire_module.cjs`, `test_net_omen_cover.cjs`, `test_online_sprays.cjs`; server `test-agents18.js`, `test-abilities.js` (30 kits), `test-ults.js`, `test-reyna.js`, `test-device-bodies.js`, `test-skye-trail-row.js`, `test-skye-hawk-row.js`, `test-skye-regrowth-row.js`, `test-agent-seeker-rows.js`.

## 10. Maps

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| Maps | Playable maps | 11: Ascent, Bind, Breeze, Fracture, Haven, Icebox, Lotus, Pearl, Split, Sunset, Abyss | 13 at 13.11: same + Corrode + Summit | MISSING: Corrode, Summit not built |
| Maps | Competitive pool / TDM maps | All 11 in every mode; no TDM-specific maps | 7-map Competitive pool; TDM maps District, Drift, Glitch, Kasbah, Piazza | MISSING: needs map assets + mode pools |
| Maps | Map names in mode subtitles | `F_MAPN` only 6 names | All maps named | DIFFERENT (fallback for other 5) |
| Maps | Native geometry / collision / minimap / vision cones / callouts | 11 maps, pass 1 size/zoom/cone fixes, pass 2 region-names gating in legacy + native runtime | Official maps | SAME (approx subset of gimmicks) |
| Maps | Map gimmicks (teleports, doors, ropes, pits) | `nmTeleports`, `xUb*`, native features; partially tested | Full map mechanics | DIFFERENT: tested subset, not re-verified map-by-map |

## 11. Modes, practice, menus, store, collection, sprays, party

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| Modes | Play queue tabs | `#xQueue` tabs: Unrated, Swiftplay, Spike Rush, Deathmatch, Team Deathmatch, Escalation, Custom; Replication tab hidden (`hidden` + inline `display:none!important`) with DOM and server/test support kept — **FIXED (pass 2, decision 2)** | Unrated, Competitive, Premier, Swiftplay, Spike Rush, DM, TDM, Escalation, Custom; Replication retired | DIFFERENT: no Competitive/Premier |
| Modes | Replication | Hidden from UI; `#repBtn`, server mode, `FV.rep`, tests still functional | Retired | EXTRA (hidden) |
| Modes | Custom / practice cards | `VS BOTS` 5v5; `VERSUS` Play Versus; `<section id="xPractice">` `PRACTICE` holds Retake vs bots, Operator Duel, Rifle 2v2, Surf Boreas, Surf Utopia, Aim Training (same ids) — **FIXED (pass 2, decision 3)** | Range + custom rule editor | EXTRA (kept as Practice by decision) |
| Modes | Online room modes | `data-om` hub (dm, tdm, five, esc, swift, sr, retake, etc.) minus hidden `rep` | Matchmaking queues, map pools, ranks | DIFFERENT: invite-code rooms only |
| Menus | Navigation / Premier / Battlepass | Home, Agents, Play, Career, Collection, Store tab, Settings; XP strip only | Adds Premier, full Battlepass | MISSING (see backend list) |
| Menus | Career / Collection / Agents / Store | Local profile modal; 6 skin looks; all agents unlocked; skin-modal Store tab | Full progression, cosmetics, storefront, contracts | MISSING depth: needs cosmetic/economy backend |
| Menus | Friends / party | Party strip `#xParty`, room invite code | Friends list, social panel, party chat, block/report | MISSING (see backend list) |
| Menus | Ping / comms | Markers via comms key; no full radial ping wheel/quick chat categories | Ping wheel, voice, quick chat | DIFFERENT |
| Sprays | Expression wheel | 4-slot wheel on hold `T`: keydown starts 150 ms hold timer (`xSpPress`), timer opens `#xSpWheel` (`xSpWheelShow`), mouse movement selects quadrant (`xSpWheelDir`/`xSpWheelMove`), release or slot click stamps (`xSpWheelChoose`); tap <150 ms quick-stamps last pick (`XSP.pick`) without wheel (`xSpRelease`); Escape/blur cancels (`xSpCancel`). Default slots `["gg","plane","heart","lotus"]`, saved `vs.xspSlots`; Collection → Sprays section has 4 `.x-spray__slot` selects (`xSpSlotSet` swaps duplicate designs, `window.xSpSlotsSync`); touch `SPR` button added to touch layout (press/release/pointermove); aim-training/surf excludes live wheel; wheel overlay CSS has opaque radial backdrop, center name, bottom hint and mobile sizing. — **FIXED (pass 3)** | 4-slot expression wheel + spray inventory | DIFFERENT: 4 slots, 8 designs; no full cosmetic inventory |
| Sprays | Kill banner / player card | Simplified banner | Cosmetics-tied | DIFFERENT |
| Party | Ready check / queue | Online room leader flow | Party ready check/queue | DIFFERENT |

## 12. Mobile touch controls (kept)

Touch look/stick, button arranger (`#xArr`), size/opacity/left FIRE (`#sTz`, `#sTo`, `#xTf2`), touch sensitivity (incl. ADS/scoped multipliers), hold-to-use/plant, tap-toggle touch ADS; new pass 2/3 settings UI uses the same settings modal/buttons and standard inputs, so touch access is kept; pass 3 adds a touch `SPR` spray-wheel button (hold opens wheel, move picks, release stamps) in the touch layout; no new touch-only blockers added. Pointer-lock editor assertion in `work/test_touch_layout.cjs` remains pre-existing failure.

## 13. Fix summary (pass 2 + pass 3)

Client (`index.html`):
- Settings shell: search box `.x-setq` with pane/row filter; "Restore defaults" `.x-setrst` (`xSetResetAll`).
- Crosshair: profiles (`vs.xcp`, `xcProf*`), export/import code `.x-xcode` (`VSXC1.` via `xcCodePack`/`xcCodeUnpack`), custom hex colour inputs (no ids) + `xHexApply`, ADS target + `S.xcAds` + `S.adsSep` + `#xcAdsRow`/`#xcAdsSame` + `xhDraw` ADS path, sniper scope target edits `S.xc.sd`, `#xcRst` resets shape + colour + ADS link.
- General: `#xMapNm` region names toggle (client + `work/native_maps_runtime.js`), `#xHand` handedness viewmodel mirror in `vmTick`, `#xInvO` inventory orientation (`#game.x-invh`), `#xNetBuf` FPS readout line, checkboxes `#xCorp`, `#xBld`, `#xTrc` (corpse skip/hide, blood drops in `bfx2Flesh`, tracer create gated in `bFx`).
- Audio: `#sAgMus` (`S.agentMus`), `#sVdMus` (`S.videoMus`), `#xMuteBg` (`S.muteBg`); `muTick` gain by `muMode()` + `document.hidden`.
- Video: `#xSharp` (`S.sharpen`, CSS filter in `xVidFilter`), `#xOutl` (`S.outlines`, gates `XSIL`; reload-safe init + `xParityApply`).
- Controls: `#xOpZoom` (`S.opZoom`, Cycle default / Toggle; `xScopeT`), `xZoomLvl()`, `xCycleWeapon(dir)`, keybind rows Equip Spike (`Digit4` default), Toggle Zoom Level, Cycle Next/Previous Weapon; handled in main keydown.
- Queue/menu: Replication hidden in place (DOM kept); Practice section `#xPractice` with all extra modes kept.
- Persistence: `save0`/restore extended for all new fields and `xcAds`/`xct`/`adsSep`; old saves keep defaults; `xParityApply()` applies stored effects at boot.

Data (`Bandit 0.8`, decision 5): `server/src/weapons.json`, `models/valorant/weapon-calibration.js`, `models/valorant/weapon-calibration.json`, `work/test_weapon_values.cjs` (API Bandit `.85` → `.8`).

Pass 3 client (`index.html`):
- Crosshair colours per target: `xColTgt`, `xColSet`, `xColSyncUI`, `xColDef`; primary `S.xh` + `S.xc.c`, ADS `S.xcAds.c`, sniper `S.xc.sd.c`; `xcApplyTo` copies `c`/`sd.c`; profiles snapshot `c`, `ca`, `cs`; `xcReset` resets all 3; swatches and hex inputs edit active target.
- Settings rows: `.x-reset` arrows via `xRowDefInit`/`xRowDef`/`xRowResets`/`xcDefFor`, appended in `xcUI` and search clear; CSS positioned right in `.srow`/`.st-sl` with padding-right; skips `.x-nv`, `xcTgt`, profile/code rows.
- Video: Video music row hidden with `x-nv` (DOM/binding/save kept; search skips `.x-nv`).
- Audio: `#sAllMus`/`S.allMus` multiplies `muTick` music gain; `#xHrtf`/`S.hrtf` switches `panningModel` (`HRTF`/`equalpower`) in `sPan`/`gaPool` and existing panners in `xParityApply`; `xSetResetAll` keeps `vs.xspSlots`.
- General toggles: `#xShowInv` (`S.showInv`, default on; `#game.x-hideinv` hides `.x-brs`), `#xHideHud` (`S.hideHud`; `#game.x-hidehud .hud,.x-brs,.x-ann,#xSv{display:none!important}` keeps touch controls), `#xTeamXh` (`S.teamXh`; `xTeamColHex()` `#3d8bff` under `body.x-cbh` else `#2fd6c3`, used in `xhDraw`/`xsdDraw`).
- Sprays: `XSP.slots`, `vs.xspSlots`, `xSpSlotsSave`, `xSpSlotSet`, `xSpWheelBuild/Render/Select/Show/Dir/Move/Choose`, `xSpLive`, `xSpPress`, `xSpRelease`, `xSpCancel`, optional spray id in `xSpray(useId)`; T keydown/keyup wired; 4 Collection `.x-spray__slot` selects + `window.xSpSlotsSync`; touch `SPR` button in `TB` with layout coords; wheel overlay CSS with readable backdrop, center label, bottom hint, mobile sizing; `window.xSpWheelShow`/`window.xSpWheelSelect` exposed for UI inspection.
- Wheel visual fix after first screenshot review: stronger wheel backdrop/dim, center text reduced to title + selected spray name, move instruction moved to a pill below the wheel, mobile wheel/hint sizing; screenshots re-taken and viewed.

New/updated test: `work/test_parity_settings_extra.cjs` — boots the real page harness and checks pass 2 items plus pass 3: per-target colour edits/hex/reset, row reset arrows, hidden Video music row, All music gain, HRTF panning, Show Inventory / Hide HUD / team colour crosshair, default spray slots, Collection slot selectors and duplicate swap persistence, wheel open/4 slots/highlight/selection name, hold-to-open via `xSpPress`/timer, mouse move selection, release stamp, quick tap stamp, click slot stamp, close/cancel, saved keys and page exceptions.

Tests passed in pass 3:
- `work/test_parity_settings_extra.cjs` (pass 2+3 all checks), `work/test_client_settings.cjs` (29 choices, 35 checkboxes/sliders, reload), `work/test_online_sprays.cjs` (all 8 designs online render), `work/test_sniper_rescope_parity.cjs`, `work/test_weapon_values.cjs`, `work/test_global_names.cjs` (3348 top-level functions unique, no same-line self-wrappers, foot planting not shadowed).
- Real browser render: headless Chromium (Chrome for Testing 160) loaded the page (THREE present, wheel helpers ready) and took screenshots at 1280×720 and 390×844; all 8 images viewed with the image reader: `work/parity_shots/pass3_settings_general_1280x720.png`, `pass3_settings_crosshair_1280x720.png`, `pass3_settings_audio_1280x720.png`, `pass3_spray_wheel_1280x720.png`, and `pass3_settings_general_390x844.png`, `pass3_settings_crosshair_390x844.png`, `pass3_settings_audio_390x844.png`, `pass3_spray_wheel_390x844.png`. Viewed result: General rows Show inventory / Hide HUD in game / Use team colour for crosshair and reset arrows fit without overlap; Crosshair target ADS shows its own green colour swatch/hex `#00ff00`; Audio shows HRTF and All music, Video music row absent; spray wheel shows 4 slots, selected Paper Plane highlight, center name and hint without overlap on both sizes. Mobile tab strip clips horizontally as before; Crosshair screenshot is scrolled so the top profile row is partly under the tabs (scroll position only, not a layout break).

Pass 2 new test: `work/test_parity_settings_extra.cjs` — boots the real page harness and checks search filter, hex colour, profile save/load/delete, export/import code, reset, ADS + sniper crosshair targets, region names, handedness, inventory orientation, sharpening CSS, outlines toggle, Operator zoom toggle, net buffer line, corpses/blood/tracers, music split, mute-out-of-focus, keybind rows, `vs.set` new keys, hidden Replication + Practice section membership.

Tests passed in pass 2:
- Client (pass 2): `work/test_global_names.cjs` (3324 top-level functions unique at pass 2), `test_client_settings.cjs` (29 choices, 30 checkboxes/sliders at pass 2), `test_parity_settings_extra.cjs`, `test_sniper_rescope_parity.cjs`, `test_sniper_rescope.cjs`, `test_minimap.cjs`, `test_minimap_whole.cjs`, `test_minimap_cone.cjs`, `test_minimap_centre.cjs`, `test_gq_custom.cjs`, `test_touch.cjs`, `test_offline_replication.cjs`, `test_online_parity_matrix.cjs`, `test_online_custom_hub.cjs`, `test_online_end_modes.cjs`, `test_crosshair_error.cjs`, `test_crosshair_weapon.cjs`, `test_crosshair_shotgun.cjs`, `test_fps_readout.cjs`, `test_audio_voices.cjs`, `test_audio_limiter.cjs`, `test_audio_valorant.cjs`, `test_audio_levels.cjs`, `test_weapon_values.cjs`, `test_weapon_cadence_page.cjs`, agent/device tests listed in section 9.
- Server: `test-wiki-weapons.js` (now passes with Bandit 0.8), `test-values-game.js`, `test-spread.js`, `test-economy.js`, `test-gunplay.js`, agent tests listed in section 9.
- Environment failures (not caused by these edits): `work/test_client_party_modes.cjs`, `server/test-modes.js`, `work/test_client_online_abilities.cjs` — `World asset missing: meta.json` (sparse checkout has no world assets); `work/test_touch_layout.cjs` pointer-lock assertion pre-existing; tests needing missing GLB/model assets (`test_ads_align`, `test_native_crouch`, `test_online_settings`, `test_reinject_parity`) not run.
- Visual (pass 2): no browser screenshots in pass 2 (Chromium libs missing then); pass 3 took and viewed real screenshots at 1280×720 and 390×844 (see above).

## 14. Still mismatches and reasons

Backend / big items (documented only, not done):
1. **Competitive ranks** — needs accounts, ranked MMR/rating service, rank badges and season logic; app has Unrated 5v5 rules only.
2. **Premier** — needs persistent teams/divisions, weekly scheduled matches, standings and playoff service on top of accounts.
3. **Battlepass** — needs a mission/XP tier service with reward catalog and purchase/claim flow; app has only the XP strip.
4. **Friends list** — needs account identity plus social graph, presence, requests, block/report and party invites.
5. **Voice chat** — needs WebRTC/voice relay service, PTT/device handling, party/team channels and moderation.
6. **Missing maps Corrode and Summit** — need official/ported map geometry, collision, minimap and nav assets for both; TDM maps (District, Drift, Glitch, Kasbah, Piazza) also missing.
7. **Real matchmaking** — needs queue service with region/latency buckets, party MMR, map/mode pools and dedicated room allocation; app uses invite-code rooms.

Client / smaller items still open:
8. Settings shell: no cloud sync; global restore clears settings and reloads; per-row reset arrows added in pass 3. Crosshair profiles/import code are browser-local and use app's `VSXC1.` format (kept by pass 3 decision 1); Primary/ADS/Sniper each have their own shape and colour now; spectator options still missing.
9. General: handedness mirrors local viewmodel only; team-colour crosshair uses one ally colour (`#2fd6c3`, colourblind `#3d8bff`), not per-enemy outline colours; network buffering appears only inside the FPS readout and only when FPS display is on; corpse/blood/tracer visuals are lightweight approximations; spectator options missing.
10. Audio: All Music slider and HRTF toggle added in pass 3; Video music row hidden by decision 3 (DOM/save kept, no video track yet); no Video/Announcer/Voice Chat volume sliders; no full speaker-config choices besides HRTF; occlusion approximate; voice chat absent (backend item 5).
11. Video: phone-performance controls kept visible (decision 1); VSync stored only; no display mode/aspect/resolution list, no MSAA 2x/4x/FXAA choices, no granular material/texture/UI quality, multithreading, Reflex/anti-lag, colourblind video mode; sharpening is a CSS filter.
12. Controls: keybind list remains a subset (no PTT/team/party voice binds); touch ADS tap-toggle; Operator zoom exposes Cycle/Toggle only (no separate Hold).
13. Weapons/economy: Bandit fixed and tested (decision 5); equip/holster times are calibration-driven and covered by server tests; client/server gunplay tests pass; reload cancel/swap/knife, pellet spread, movement accuracy checked via existing tests; Spike Rush/Swiftplay rules match wiki in source comments + client mirror but live mode run not possible here (missing world asset); buy menu sell/refund/request flows simplified.
14. Agents: online rows/handlers exist for the 16 previously listed agents and tests pass (section 9); no live two-client visual verification possible in this environment; remaining differences are module look/scale/yaw and approximation of some effects, not missing rows.
15. Modes/menus: Replication hidden but DOM/server kept (decision 2); Practice section holds extra modes (decision 3); no Competitive/Premier mode; no VALORANT-style Range challenges; ping/comms wheel and quick chat not full; career/collection/store/agent progression depth missing; ready check simplified.
16. Sprays/party: 4-slot hold-T spray wheel, tap quick-stamp, Collection slot selectors and touch SPR button added in pass 3 (8 designs, 4 slots, saved locally); no full cosmetic spray inventory; simplified kill banner; party strip + invite codes only.
17. Tests: pass 3 checks `test_parity_settings_extra`, `test_client_settings`, `test_online_sprays`, `test_sniper_rescope_parity`, `test_weapon_values`, `test_global_names` all pass; screenshots viewed at 1280×720 and 390×844. Still not runnable/passing in this sparse checkout: `test_ads_align`, `test_native_crouch`, `test_online_settings`, `test_reinject_parity`, `test_client_party_modes` (world/meta), `server/test-modes` (world/meta), `test_client_online_abilities` (world/meta), `test_touch_layout` (pointer-lock, pre-existing).

## 15. Pass 3 decisions and remaining questions

Pass 3 decisions applied (all five pass 2 questions answered):
1. **Crosshair import code** — keep `VSXC1.` format; no Riot crosshair-code parser/exporter added.
2. **Crosshair colours** — each target (Primary / ADS / Sniper Scope) has its own colour.
3. **Video music slider** — hidden (`x-nv`), row/binding/save kept future-ready.
4. **Expression wheel** — built: 4-slot hold-`T` wheel, tap quick-stamp, saved slots, Collection selectors, touch `SPR`.
5. **General toggles** — Show Inventory, Hide HUD in game, Use team colour for crosshair added; spectator options remain open.

Smaller client items still open after pass 3 are listed in section 14 (items 8–17); the large backend items are 1–7. No new blocking questions.

## 16. Pass 4 defaults fix and verification

- Code (`index.html`): `S.adsHold = false`, `S.sniperHold = false`; HTML `#xAimMode` / `#xSniperAim` Toggle `.on`; `save0` writes `sv: 2`; restore reads `adsHold` / `sniperHold` only when `Number(o.sv) >= 2` so old saves cannot force Hold; comments updated; everything else unchanged.
- Behaviour: with Toggle default, `xMD` does not set `xRH.hold`, so a right-click on Operator / Chamber Tour De Force calls `xScopeT`: 2.5x scope, then 5x via `opZoom` Cycle, then unscoped; non-sniper ADS toggles 1.25x / off. Toggle Walk/Crouch, Auto Re-enter Scope On, Operator Cycle unchanged.
- Test: `work/test_default_aim_toggle.cjs` proves a fresh profile has Toggle selected and `S.adsHold` / `S.sniperHold` false, audits the other pass 1–3 defaults, drives real right-button events (Operator, Chamber Tour De Force and Vandal ADS in 5v5), checks legacy `vs.set` with `adsHold: true` / `sniperHold: true` migrates to Toggle while keeping other saved values, and checks that explicit Hold saves `sv: 2` and reloads; a row reset arrow returns to the Toggle default.
- Tests passed: `work/test_default_aim_toggle.cjs`, `work/test_parity_settings_extra.cjs`, `work/test_client_settings.cjs`, `work/test_sniper_rescope_parity.cjs`, `work/test_sniper_rescope.cjs`, `work/test_tdf_spread.cjs`, `work/test_tdf_round_reset.cjs`, `work/test_global_names.cjs` (3348 top-level functions unique).

## 17. Pass 5 full defaults audit and verification

Reference: real PC VALORANT 13.11 defaults. Every Settings-screen control on a fresh profile was checked with `work/test_valorant_defaults.cjs` (runtime state, HTML controls, labels, row-reset snapshot `xRowDef`, save/reload, legacy saves). Changed in pass 5 (bold): Master volume 70 → 100, Auto Re-enter Scope On → Off, HRTF On → Off, Show inventory On → Off, Cycle Next/Prev Weapon unbound → Wheel Up/Wheel Down, plus the static HTML Video defaults aligned with the fresh desktop runtime (Graphics Quality Medium, Cast Shadows Map; runtime already used these). Every other default already matched and stays unchanged.

| Tab | Setting | ValorStrike default (pass 5) | Real PC VALORANT default | Changed? |
|---|---|---|---|---|
| General | Enemy highlight color | Red (`#ff4655`) | Red | No |
| General | Colourblind HUD (hidden) | Off | No such setting | No (hidden extra) |
| General | Mouse sensitivity | 0.4 | 0.4 | No |
| General | Scoped sensitivity multiplier | 1 | 1 | No |
| General | ADS sensitivity multiplier | 1 | 1 | No |
| General | Invert Mouse | Off | Off | No |
| General | Raw Input Buffer | Not present | Removed in 11.06 (always on) | No (n/a) |
| General | Rotate minimap | On | On | No |
| General | Keep player centered | Off | Off | No |
| General | Minimap size / zoom | 1 / 1 | 1 / 1 | No |
| General | Minimap vision cones | On | On | No |
| General | Show Map Region Names | Always | Always | No |
| General | Handedness | Right | Right | No |
| General | Inventory orientation | Vertical | Vertical stock HUD layout (app mapping) | No |
| General | Network buffering display | Off | Off (app shows it in FPS readout) | No |
| General | Show Corpses / Blood / Bullet Tracers | On / On / On | On / On / On | No |
| General | Show Inventory | **Off** | Off | **Yes (was On)** |
| General | Hide HUD in game | Off | Off | No |
| General | Use team colour for crosshair | Off | Off | No |
| General | Teammate / Spike outlines | On | On | No |
| General | Auto-reload / Bot difficulty (hidden) | Off / Normal | No such settings | No (hidden extras) |
| Controls | ADS Aim Mode | Toggle | Toggle | No (pass 4) |
| Controls | Sniper Rifle Aim Mode | Toggle | Toggle | No (pass 4) |
| Controls | Auto Re-enter Scope | **Off** | Off | **Yes (was On)** |
| Controls | Operator Zoom | Cycle | Cycle | No |
| Controls | Toggle Walk / Toggle Crouch | Off / Off | Off / Off | No |
| Controls · keybinds | Forward / Back / Left / Right | W / S / A / D | W / S / A / D | No |
| Controls · keybinds | Walk / Crouch / Jump | Left Shift / Left Ctrl / Space | Left Shift / Left Ctrl / Space | No |
| Controls · keybinds | Jump (alt) | Unbound | Unbound (app extra bind) | No |
| Controls · keybinds | Use / Reload / Inspect / Drop | F / R / Y / G | F / R / Y / G | No |
| Controls · keybinds | Abilities C / Q / E / X | C / Q / E / X | C / Q / E / X | No |
| Controls · keybinds | Ping / Comms / Scoreboard / Buy | Z / Period / Tab / B | Z / app mapping / Tab / B | No |
| Controls · keybinds | Equip Primary / Secondary / Melee / Spike | 1 / 2 / 3 / 4 | 1 / 2 / 3 / 4 | No |
| Controls · keybinds | Spray / Toggle Zoom Level | T / Unbound | T / Unbound | No |
| Controls · keybinds | Cycle Next Weapon | **Wheel Up** | Wheel Up | **Yes (was unbound)** |
| Controls · keybinds | Cycle Previous Weapon | **Wheel Down** | Wheel Down | **Yes (was unbound)** |
| Controls · keybinds | Mouse4 / Mouse5 / Right-click scope | Unbound (not XKB rows) / fixed RMB action | Unbound / fixed RMB action | No |
| Controls · Touch | Touch sensitivity / button size / opacity / left FIRE | 1 / 100% / 80% / Off | Mobile only | No |
| Controls · Touch | Aim assist (hidden) | Aim (legacy) | No such setting | No (hidden extra) |
| Crosshair | Primary / ADS colour | White `#ffffff` / White `#ffffff` | White / White | No |
| Crosshair | Sniper scope dot colour | Red `#ff0000` | Red | No |
| Crosshair | Crosshair mode | Dynamic | Dynamic | No |
| Crosshair | Outlines / opacity / thickness | On / 0.5 / 1 | On / 0.5 / 1 | No |
| Crosshair | Center dot / opacity / thickness | Off / 1 / 2 | Off / 1 / 2 | No |
| Crosshair | Inner lines / opacity / length / thickness / offset | On / 0.8 / 6 / 2 / 3 | On / 0.8 / 6 / 2 / 3 | No |
| Crosshair | Inner movement error / multiplier | Off / 1 | Off / 1 | No |
| Crosshair | Inner firing error / multiplier | On / 1 | On / 1 | No |
| Crosshair | Outer lines / opacity / length / thickness / offset | On / 0.35 / 2 / 2 / 10 | On / 0.35 / 2 / 2 / 10 | No |
| Crosshair | Outer movement error / multiplier | On / 1 | On / 1 | No |
| Crosshair | Outer firing error / multiplier | On / 1 | On / 1 | No |
| Crosshair | Fade crosshair with firing error | On | On | No |
| Crosshair | Sniper scope center dot / opacity / thickness | On / 0.75 / 1 | On / 0.75 / 1 | No |
| Crosshair | Separate ADS crosshair (`adsSep`) | Off (ADS copies Primary On) | Off | No |
| Crosshair | Hit marker / damage number (hidden) | Off | No such setting | No (hidden extra) |
| Video | Graphics Quality | Medium desktop / Low low-end device | Auto-detected preset (Medium desktop reference) | HTML snapshot aligned (runtime unchanged) |
| Video | Limit FPS | Off desktop / Auto low-end | Off | No |
| Video | VSync | Off | Off | No |
| Video | Resolution / Render scale | Standard / 100% | Native display / 100% | No (app mapping) |
| Video | Anti-aliasing | On (MSAA) desktop / Off low-end | On (MSAA) | No |
| Video | Cast shadows | Map | Map / on default | HTML snapshot aligned (runtime unchanged) |
| Video | Dynamic resolution / Skyline | Off / On | App phone extras | No |
| Video | Show FPS and ping | Off | Off | No |
| Video | Brightness (hidden) | 100 | No such setting | No (hidden extra) |
| Video | Experimental sharpening | Off | Off | No |
| Video | Teammate and Spike outlines | On | On | No |
| Audio | Master volume | **100** | 100 | **Yes (was 70)** |
| Audio | Sound Effects | 100 | 100 | No |
| Audio | Voice-over | 100 | 100 | No |
| Audio | All Music | 100 | 100 | No |
| Audio | Menu & Lobby / Agent Select / Video (hidden) music | 40 / 40 / 40 | 40 / 40 / 40 | No |
| Audio | Mute music when out of focus | On | On | No |
| Audio | HRTF | **Off** | Off | **Yes (was On)** |

Real PC settings not built as ValorStrike rows (documented in section 14): display mode (Fullscreen/Windowed/Borderless), aspect ratio, anisotropic filtering, bloom, vignette, distortion, improve clarity, material/texture/UI quality, multithreading, Reflex, CPU anti-lag, colourblind video mode, Video/Announcer/Voice chat volume sliders, full speaker-config choices, spectator options; Raw Input Buffer is removed in VALORANT 11.06 and absent here too.

Save/migration verification (`work/test_valorant_defaults.cjs`): fresh profile checks every default above; changing Master volume 55, HRTF On, Show inventory On, Auto Re-enter Scope On and ADS Hold writes `vs.set.sv: 3` and reloads those explicit values; row resets return Master volume 100, HRTF Off, Show inventory Off, Auto Re-enter Scope Off, ADS Toggle and persist `sv: 3`; legacy save without schema (`vol: 70`, `autoRescope: true`, `hrtf: true`, `showInv: true`, plus non-default sens/sfx/music/Hide HUD/Toggle Crouch) migrates old defaults while preserving the non-defaults; legacy `vs.keys` with `nextW: ""`/`prevW: ""` migrates to WheelUp/WheelDown while keeping custom Jump `KeyJ`; mixed old save keeps explicit `vol: 42`; `sv: 2` save keeps explicit Hold/volume 55 while migrating old-default Auto Re-enter Scope/HRTF/Show inventory. `xKbRev.WheelUp = CycleNext`, `xKbRev.WheelDown = CyclePrev`.

Tests passed in pass 5: `work/test_valorant_defaults.cjs`, `work/test_default_aim_toggle.cjs`, `work/test_parity_settings_extra.cjs`, `work/test_client_settings.cjs`, `work/test_sniper_rescope_parity.cjs`, `work/test_sniper_rescope.cjs`, `work/test_crosshair_error.cjs` (updated expected sniper dot colour `#ff0000`), `work/test_gq_custom.cjs`, `work/test_render_quality.cjs`, `work/test_global_names.cjs` (3353 top-level functions unique). `work/test_wheel_jump.cjs` was attempted: its default/keybind checks passed, then it stopped at native map loading because this sparse checkout lacks `models/valorant/maps/ascent/map.json` (environment, not code); wheel defaults and mapping are covered in `test_valorant_defaults.cjs` and `test_parity_settings_extra.cjs`.
