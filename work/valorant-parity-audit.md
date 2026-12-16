# ValorStrike ↔ VALORANT parity audit

Date: 2026-12-16 · Reference: **VALORANT PC, patch 13.11** (1 Dec 2026, last patch of the year), mobile controls noted separately.
Code reference: `index.html` (single-file client), `server/` (Node game server), `work/native_maps_runtime.js` (native minimap / maps, mirrored into `index.html`), `vendor/valorant-feel.js` / `server/src/motor.cjs` (shared weapon motor), `models/valorant/weapon-calibration.*` (weapon table).

Verdicts: **SAME** = matches; **FIXED** = changed in pass 1 or pass 2; **EXTRA (kept)** = not in PC VALORANT, kept on purpose (recorded decision); **EXTRA (hidden)** = kept in DOM/save only; **DIFFERENT** = still differs; **MISSING** = not built. Pass 2 = settings pass after Eddie's six decisions, weapons/economy checks, agent online verification, audit update. Pass 1 = code + audit commit `1e2b037` / evidence note `689069e`.

## Eddie's decisions applied in pass 2

1. **Phone-performance Video controls stay visible** (Graphics quality, Render scale, Dynamic resolution, Skyline, Limit FPS). They protect phones.
2. **Replication hidden from queue UI and menus.** Queue tab `[data-q="rep"]`, its pane and online selector `[data-om="rep"]` have `hidden` + `style="display:none!important"`; `#repBtn` and DOM stay so `work/test_offline_replication.cjs` and server/test support still run. No code deleted.
3. **Extra practice modes kept in a named Practice section.** `<section id="xPractice">` heading `PRACTICE` holds Retake vs bots, Operator Duel, Rifle 2v2, Surf Boreas, Surf Utopia, Aim Training with the same ids; `VS BOTS` keeps 5v5, `VERSUS` keeps Play Versus.
4. **Hold aim stays desktop default.** `S.adsHold` / `S.sniperHold` default Hold; touch ADS stays tap-toggle.
5. **Bandit run speed 0.8 (5.4 m/s) everywhere.** `server/src/weapons.json`, `models/valorant/weapon-calibration.js`, `models/valorant/weapon-calibration.json` Bandit `runSpeedMultiplier` changed 0.85 → 0.8; `work/test_weapon_values.cjs` API Bandit `.85` → `.8`; `server/test-wiki-weapons.js` already expected 5.4 and now passes without edit.
6. **No scope overlay visual change** in pass 2.

## 1. Settings shell

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT (13.11 PC) does | Verdict |
|---|---|---|---|---|
| Settings shell | Tabs and order | `#mSet` / `#xSTab`: General, Controls, Crosshair, Video, Audio | 5 vertical tabs: General, Controls, Crosshair, Video, Audio | SAME |
| Settings shell | Saved settings storage | `localStorage` `vs.set`, `vs.autoreload`, `vs.aim`, `vs.cap`, `vs.gq`, `vs.minirot`, `vs.minictr`, `vs.vsync`, crosshair `S.xc` + `S.xcAds`; restore in `bind("settings persistence")`. Old saves load: missing keys keep defaults. Pass 2 adds `agentMus, videoMus, muteBg, mapNames, leftHand, invHoriz, netBuf, corpses, blood, tracers, sharpen, outlines, opZoom, adsSep, xcAds, xct` | Riot account / `GameUserSettings.ini`, crosshair profiles | DIFFERENT (browser-local only); old saves tested |
| Settings shell | Settings search | `.x-setq` input (no id), handler in `bind("parity settings")`: filters `.srow`/`.st-l` text across panes, shows matching panes, clears on tab click or empty query — **FIXED (pass 2)** | Search box | SAME (basic text search; no fuzzy) |
| Settings shell | Reset to default | `.x-setrst` "Restore defaults" button (`xSetResetAll`): clears `vs.*` settings keys except map/lastAg/skins/career/prof2/serverToken/portrait/spray/thud then reloads; `#xcRst` restores default crosshair (shape + colour + ADS link) — **FIXED (pass 2)** | "Restore Defaults" + per-row reset arrows | DIFFERENT: one global button + crosshair reset; no per-row reset arrows |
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
| General · Other | Inventory orientation | `#xInvO` (vertical / horizontal) → `S.invHoriz`; `#game.x-invh` toggles `.x-brs` inventory layout — **FIXED (pass 2)** | HUD option (layout) | DIFFERENT: orientation only; no Show Inventory hide toggle |
| General · Other | Network buffering display | `#xNetBuf` → `S.netBuf`; `xFpsText` appends ` · net buffer <ping> ms` when on — **FIXED (pass 2)** | Network buffering stats line | DIFFERENT: shown in FPS readout only when FPS display is on; not full network stats panel |
| General · Other | Corpses / Blood / Bullet tracers | `#xCorp` → `S.corpses` (xDie skips `XDEAD`, `xParityApply` hides existing bodies); `#xBld` → `S.blood` (red drop particles in `bfx2Flesh`, default on); `#xTrc` → `S.tracers` (tracer create in `bFx` gated, default on) — **FIXED (pass 2)** | Show Corpses / Blood / Bullet Tracers toggles | SAME (lightweight visuals) |
| General · Other | Show Inventory / Hide HUD / Team colour crosshair / Spectator options | Not exposed (inventory orientation only) | Present in VALORANT | MISSING: not added this pass |
| General · Gameplay | Auto-reload / Bot difficulty | Rows hidden (`x-nv`); auto-reload default off; bot difficulty server-side only | No such settings | EXTRA (hidden) |
| General · Outline | Enemy highlight / teammate silhouette | `XEC.hex` enemies; `XSIL` teammate/spike silhouette gated by `S.outlines` (`#xOutl`) — **FIXED (pass 2 adds toggle; default on)** | Enemy highlight colour; teammates show through walls | SAME (toggle added) |

## 3. Controls tab

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| Controls · Aim | ADS / Sniper Aim Hold / Toggle | `#xAimMode` → `S.adsHold`, `#xSniperAim` → `S.sniperHold`; default Hold; touch stays tap-toggle | Hold / Toggle, default Hold | FIXED (pass 1); touch DIFFERENT (tap-toggle) |
| Controls · Aim | Auto Re-enter Scope | `#xAutoRS` → `S.autoRescope` default On | On / Off default On | FIXED (pass 1) |
| Controls · Aim | Operator Zoom Cycle / Toggle | `#xOpZoom` (Cycle default / Toggle) → `S.opZoom`; Cycle keeps RMB 2.5x→5x→off; Toggle RMB enters/exits scope; new keybind `zoomLvl` ("Toggle Zoom Level", default unbound) calls `xZoomLvl()` — **FIXED (pass 2)** | Operator zoom cycle/hold option | SAME (Cycle/Toggle naming; no separate Hold mode) |
| Controls · Movement | Toggle Walk / Toggle Crouch | `#xTogWalk`, `#xTogCrouch` in `moveP` | Same | FIXED (pass 1) |
| Controls · Keybinds | Rebindable keys | `XKB` incl. pass 2: `spike` ("Equip Spike", default Digit4), `zoomLvl`→`ZoomLvl`, `nextW` ("Cycle to Next Weapon", default unbound), `prevW` ("Cycle to Previous Weapon", default unbound); handled in main keydown via `xCycleWeapon(dir)` and `xZoomLvl()` — **FIXED (pass 2)** | Equip Spike key, cycle weapons, Zoom bind | DIFFERENT: still a subset (no separate PTT/team/party voice binds) |
| Controls · Touch | Touch sensitivity / layout / size / opacity / left FIRE | `#sTs`, `#xArr`, `#sTz`, `#sTo`, `#xTf2` kept | Mobile only | SAME (kept for touch) |
| Controls · Touch | Aim assist / auto-shoot | Hidden/removed pass 1 | None | EXTRA (hidden) |
| Controls · Touch | Touch ADS mode | Tap-toggle; desktop Hold/Toggle rows guarded by `!xTouch` | Mobile option | DIFFERENT (unchanged) |

## 4. Crosshair tab

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| Crosshair | Preview | `#xhPrev` (`xhDraw`, `xsdDraw`) follows active target | Live preview | SAME |
| Crosshair | Colour presets | `#xhSw` + `XC_COL` 8 presets | 8 presets + custom hex | SAME |
| Crosshair | Custom hex colour | `#mSet .x-hex` / `.x-hext` inputs (no id) + `xHexApply()`; lowercased `#rrggbb`, updates `--xh`, swatch state, preview, saved in `vs.set` — **FIXED (pass 2)** | Hex/custom colour | SAME |
| Crosshair | Outlines, dot, inner/outer lines, movement/firing error, sniper scope dot | `XCF` / `xcUI` / `xcRestore` / `xhDraw` | Same options | SAME |
| Crosshair | Crosshair mode Static / Dynamic | `#xXhM` → `S.xhd` | Crosshair mode | SAME |
| Crosshair | Separate Primary / ADS / Sniper Scope crosshairs | Target selector `#xcTgt` (pri/ads/sniper): ADS edits `S.xcAds` with `#xcAdsRow` / `#xcAdsSame` (default On = primary for ADS, off = separate); sniper target edits `S.xc.sd.*`; `xhDraw` uses `S.xcAds` in-game when `ads===1 && S.adsSep` — **FIXED (pass 2)**. Colour stays shared `S.xh` | Separate Primary / ADS / Sniper Scope profiles | DIFFERENT: shape separation done; ADS colour is shared |
| Crosshair | Crosshair profiles | `#xcProf` select, `#xcProfSave` / `#xcProfDel`; snapshots (`xcSnapshot`, `xcProfApply`, `xcProfStore`, `xcProfRender`, `xcProfSel`) in `localStorage` `vs.xcp` — **FIXED (pass 2)** | Multiple saved crosshair profiles | SAME (local only, not account-synced) |
| Crosshair | Import / export crosshair code | `.x-xcode` text input (no id), `#xcExp` / `#xcImp`, `VSXC1.` base64url pack/unpack (`xcCodePack` / `xcCodeUnpack`) round-trips colour + primary/ADS/sniper config — **FIXED (pass 2)** | Crosshair code import/export | DIFFERENT: app's own `VSXC1.` format, not Riot crosshair code format |
| Crosshair | Reset crosshair | `#xcRst` restores `S.xc`/`S.xcAds` defaults, shared colour `#ffffff`, ADS separation off — **FIXED (pass 2)** | Restore default | SAME |
| Crosshair | Hit marker / damage number toggles | Hidden `x-nv` | None | EXTRA (hidden) |

## 5. Video tab

| Category | Item | What ValorStrike does | What VALORANT does | Verdict |
|---|---|---|---|---|
| Video | Quality presets / render scale / dynamic resolution / skyline | `#xGQ`, `#xRsc`, `#xGov`, `#xSky` kept visible | Not PC settings | EXTRA (kept by decision 1 for phone performance) |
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
| Audio | Master volume | `#sVol` → `S.vol`, `audVol()` | Master volume | SAME |
| Audio | Sound effects | `#sSfx` → `S.sfx`, `AUD.sfxG` | Sound Effects volume | FIXED (pass 1) |
| Audio | Voice-over | `#sVoice` → `S.voice`, `AUD.voiceG` | Voice-Over volume | FIXED (pass 1) |
| Audio | Music split | `#sMus` (Menu & Lobby, `S.mvol`), `#sAgMus` (Agent Select, `S.agentMus`), `#sVdMus` (Video, `S.videoMus`); `muTick` gain picks via `muMode()` (`agent` / `video` / default) — **FIXED (pass 2)**; no video music track exists yet in `muMode()` | All Music / Menu & Lobby / Agent Select / Video | DIFFERENT: 3 sliders added (incl. Video); no separate All Music slider |
| Audio | Mute music when out of focus | `#xMuteBg` → `S.muteBg` (default on); `muTick` mutes when `document.hidden` — **FIXED (pass 2)** | Mute-out-of-focus | SAME |
| Audio | Video volume / Announcer / Voice chat volume | Not present | Separate sliders | MISSING: no video/announcer audio buses; voice chat absent |
| Audio | Speaker config / HRTF option | Web Audio `pan.panningModel='HRTF'`, no option | Speaker Config / HRTF | MISSING: option not exposed |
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
| Weapons · Scope | Zoom levels / overlay / re-scope / release / cancels / Auto Re-enter Off / Outlaw barrels / Hold-Toggle | `XSZ`, `xScopeT`, `xSCgo`, `xRS*`, `xRH`, `xMD`, `#xAutoRS`; tests `test_sniper_rescope*` pass; pass 2 adds Operator Cycle/Toggle + Toggle Zoom Level bind | Same behaviour (overlay visual unchanged by decision 6) | SAME |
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
| Sprays | Expression wheel | Single spray stamp bound to `T` (`XKB` `spray`, `xSpray`, 8 designs, online sync tested); no wheel/collection — **documented, not built this pass** (not small: needs hold/tap split, radial UI, touch controls, tests) | 4-slot expression wheel + spray inventory | DIFFERENT: kept documented |
| Sprays | Kill banner / player card | Simplified banner | Cosmetics-tied | DIFFERENT |
| Party | Ready check / queue | Online room leader flow | Party ready check/queue | DIFFERENT |

## 12. Mobile touch controls (kept)

Touch look/stick, button arranger (`#xArr`), size/opacity/left FIRE (`#sTz`, `#sTo`, `#xTf2`), touch sensitivity (incl. ADS/scoped multipliers), hold-to-use/plant, tap-toggle touch ADS; new pass 2 settings UI uses the same settings modal/buttons and standard inputs, so touch access is kept; no new touch-only blockers added. Pointer-lock editor assertion in `work/test_touch_layout.cjs` remains pre-existing failure.

## 13. Fix summary (pass 2)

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

New test: `work/test_parity_settings_extra.cjs` — boots the real page harness and checks search filter, hex colour, profile save/load/delete, export/import code, reset, ADS + sniper crosshair targets, region names, handedness, inventory orientation, sharpening CSS, outlines toggle, Operator zoom toggle, net buffer line, corpses/blood/tracers, music split, mute-out-of-focus, keybind rows, `vs.set` new keys, hidden Replication + Practice section membership.

Tests passed in pass 2:
- Client: `work/test_global_names.cjs` (3324 top-level functions unique), `test_client_settings.cjs` (29 choices, 30 checkboxes/sliders, reload), `test_parity_settings_extra.cjs`, `test_sniper_rescope_parity.cjs`, `test_sniper_rescope.cjs`, `test_minimap.cjs`, `test_minimap_whole.cjs`, `test_minimap_cone.cjs`, `test_minimap_centre.cjs`, `test_gq_custom.cjs`, `test_touch.cjs`, `test_offline_replication.cjs`, `test_online_parity_matrix.cjs`, `test_online_custom_hub.cjs`, `test_online_end_modes.cjs`, `test_crosshair_error.cjs`, `test_crosshair_weapon.cjs`, `test_crosshair_shotgun.cjs`, `test_fps_readout.cjs`, `test_audio_voices.cjs`, `test_audio_limiter.cjs`, `test_audio_valorant.cjs`, `test_audio_levels.cjs`, `test_weapon_values.cjs`, `test_weapon_cadence_page.cjs`, agent/device tests listed in section 9.
- Server: `test-wiki-weapons.js` (now passes with Bandit 0.8), `test-values-game.js`, `test-spread.js`, `test-economy.js`, `test-gunplay.js`, agent tests listed in section 9.
- Environment failures (not caused by these edits): `work/test_client_party_modes.cjs`, `server/test-modes.js`, `work/test_client_online_abilities.cjs` — `World asset missing: meta.json` (sparse checkout has no world assets); `work/test_touch_layout.cjs` pointer-lock assertion pre-existing; tests needing missing GLB/model assets (`test_ads_align`, `test_native_crouch`, `test_online_settings`, `test_reinject_parity`) not run.
- Visual: no browser screenshots this pass (Chromium sysroot removed, native map/model assets missing here). All new UI rows were exercised in the fake-DOM real-page harness; layout/look on desktop and phone was **not viewed**, so Eddie should glance at Settings (all tabs) on desktop + phone.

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
8. Settings shell: no per-row reset arrows; global restore clears settings and reloads; no cloud sync. Crosshair profiles/import code are browser-local and use app's `VSXC1.` format; ADS has its own shape but shares colour with primary; Show Inventory / Hide HUD / team-colour crosshair / spectator options not added.
9. General: handedness mirrors local viewmodel only; inventory option is vertical/horizontal only; network buffering appears only inside the FPS readout and only when FPS display is on; corpse/blood/tracer visuals are lightweight approximations.
10. Audio: no separate All Music slider (only Menu & Lobby, Agent Select, Video), no Video/Announcer/Voice Chat volume sliders, no speaker config/HRTF option; Video music slider has no video music track yet; occlusion approximate; voice chat absent (backend item 5).
11. Video: phone-performance controls kept visible (decision 1); VSync stored only; no display mode/aspect/resolution list, no MSAA 2x/4x/FXAA choices, no granular material/texture/UI quality, multithreading, Reflex/anti-lag, colourblind video mode; sharpening is a CSS filter.
12. Controls: keybind list remains a subset (no PTT/team/party voice binds); touch ADS tap-toggle; Operator zoom exposes Cycle/Toggle only (no separate Hold).
13. Weapons/economy: Bandit fixed and tested (decision 5); equip/holster times are calibration-driven and covered by server tests; client/server gunplay tests pass; reload cancel/swap/knife, pellet spread, movement accuracy checked via existing tests; Spike Rush/Swiftplay rules match wiki in source comments + client mirror but live mode run not possible here (missing world asset); buy menu sell/refund/request flows simplified.
14. Agents: online rows/handlers exist for the 16 previously listed agents and tests pass (section 9); no live two-client visual verification possible in this environment; remaining differences are module look/scale/yaw and approximation of some effects, not missing rows.
15. Modes/menus: Replication hidden but DOM/server kept (decision 2); Practice section holds extra modes (decision 3); no Competitive/Premier mode; no VALORANT-style Range challenges; ping/comms wheel and quick chat not full; career/collection/store/agent progression depth missing; ready check simplified.
16. Sprays/party: expression wheel not built (kept documented; single spray on T with 8 designs and online sync); simplified kill banner; party strip + invite codes only.
17. Tests: `test_ads_align`, `test_native_crouch`, `test_online_settings`, `test_reinject_parity`, `test_client_party_modes` (world/meta), `server/test-modes` (world/meta), `test_client_online_abilities` (world/meta), `test_touch_layout` (pointer-lock, pre-existing) not runnable/passing in this sparse checkout; browser visual check not done. `work/test_sniper_rescope_parity` etc. passed.

## 15. Decisions for Eddie

Pass 1 decisions all applied (1 phone Video controls kept, 2 Replication hidden, 3 Practice section, 4 Hold aim default, 5 Bandit 0.8 everywhere, 6 no scope overlay visual change). New questions for the next pass:
1. **Crosshair import code** — app uses its own `VSXC1.` format. Do you want a Riot crosshair-code compatible parser/exporter (format reverse-engineering) or keep `VSXC1.`?
2. **ADS crosshair colour** — ADS has separate shape settings but shares `S.xh` colour with primary. Separate colour per target, or is shared colour fine?
3. **Video music slider** — stored and wired to `muMode() === "video"` but there is no video music track/player yet. Keep the row as future-ready, or hide until a video track exists?
4. **Expression wheel** — kept documented only this pass (not small). Implement a 4-slot wheel on hold T next pass, or leave the single-spray `T` stamp?
5. **Show Inventory / Hide HUD / team-colour crosshair** — add these General toggles next, or are handedness + inventory orientation enough?
