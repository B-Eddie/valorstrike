# ValorStrike ↔ VALORANT parity audit

Date: 2026-12-16 · Reference: **VALORANT PC, patch 13.11** (1 Dec 2026, last patch of the year), mobile controls noted separately.
Code reference: `index.html` (single-file client), `server/` (Node game server), `work/native_maps_runtime.js` (native minimap / maps, mirrored into `index.html`), `vendor/valorant-feel.js` / `server/src/motor.cjs` (shared weapon motor), `models/valorant/weapon-calibration.*` (weapon table).

Verdicts: **SAME** = already matches; **EXTRA (remove)** = app has it, PC VALORANT has no such setting/feature (hidden in `index.html` with class `x-nv` or removed from gameplay); **MISSING (add)** = VALORANT has it, app does not; **DIFFERENT (fix)** = both have it, rules differ.
Rows marked **FIXED** in the ValorStrike column were changed in this pass; rows without FIXED are still open (see the end of this file).

## 1. Settings shell

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT (13.11 PC) does | Verdict |
|---|---|---|---|---|
| Settings shell | Tabs and order | `index.html` `#mSet` / `#xSTab`: General, Controls, Crosshair, Video, Audio (5 vertical tabs) | 5 vertical tabs: General, Controls, Crosshair, Video, Audio | SAME |
| Settings shell | Separate Mouse/Keyboard and Communication tabs | None; mouse options are in General, keybinds in the pause-menu Controls tab, comms in HUD | PC VALORANT has no separate top-level Mouse/Keyboard or Communication tab (mouse is in General; voice/voice chat under Audio) | SAME |
| Settings shell | Saved settings storage | `localStorage` `vs.set` (JSON), `vs.autoreload`, `vs.aim`, `vs.cap`, `vs.gq`, `vs.minirot`, `vs.minictr`, `vs.vsync`, crosshair `S.xc`; restore in `bind("settings persistence")`, `xcRestore` | Riot account / `GameUserSettings.ini` per-install settings, crosshair profiles | DIFFERENT (fix): storage is browser-local, not per-account; old `vs.set` saves still load, missing keys keep VALORANT defaults |
| Settings shell | Reset to default button | Not present | Individual rows have a reset arrow and "Restore Defaults" | MISSING (add) |
| Settings shell | Settings search | Not present | Search box in Settings (added 12.07) | MISSING (add) |
| Settings shell | Settings cloud sync | Not present | Account-synced settings | MISSING (add) |

## 2. General tab

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT (13.11 PC) does | Verdict |
|---|---|---|---|---|
| General · Accessibility | Enemy highlight color | `#xEnC` + `xEnemyCol` + `XEC.cols`: Red (default), Yellow (Deuteranopia), Yellow (Protanopia), Purple (Tritanopia) — FIXED (Protanopia added, labels match) | Red, Yellow (Deuteranopia), Yellow (Protanopia), Purple (Tritanopia) | SAME |
| General · Accessibility | Colourblind HUD toggle | `#xCbH` + `xCbHud`: swaps red/teal teams to orange/blue — FIXED (hidden with `x-nv`, state kept only for old saves) | No such setting; colourblind support is the enemy highlight colour list | EXTRA (remove) |
| General · Mouse | Mouse sensitivity | `#sSens` → `S.sens` (0.01–5, VALORANT scale 0.07°/count); `mousemove` handler | Sensitivity Aim (0.01–5 scale, default 0.4) | SAME |
| General · Mouse | Scoped sensitivity multiplier | `#sScoped` → `S.scopedSens` (0.1–5, default 1.00), applied in mouse look and touch look when `ads===2` — FIXED (was missing; scoped sensitivity was hard-coded 1/zoom) | Scoped Sensitivity Multiplier (default 1.0) | MISSING (add) |
| General · Mouse | ADS sensitivity multiplier | `#sAds` → `S.adsSens` (0.1–5, default 1.00), applied when `ads===1` — FIXED (added) | ADS Sensitivity Multiplier (default 1.0) | MISSING (add) |
| General · Mouse | Invert Mouse | `#xInvM` → `S.invMouse`; multiplies pitch by −1 in mouse look — FIXED (added) | Invert Mouse (Y axis) | MISSING (add) |
| General · Mouse | Raw Input Buffer | Not present (`mousemove` uses raw movement deltas; no setting) | Removed in patch 11.06; no setting in 13.11 | SAME |
| General · Minimap | Rotate minimap | `#xMiniRot` → `XOB.mr` (`xMiniRot` binding, `nmMinimap` / `minimap`) | Rotate Minimap (when centred) | SAME |
| General · Minimap | Keep player centered | `#xMiniCtr` → `XOB.mc` (`xMiniCtrLoad`); default off = whole-map | Keep Player Centered (default off = whole map) | SAME |
| General · Minimap | Minimap size | `#sMmSize` → `S.mmSize` (0.7–1.4, default 1.00), CSS var `--mm-s` on `#xMap` — FIXED (was missing) | Minimap Size slider | MISSING (add) |
| General · Minimap | Minimap zoom | `#sMmZoom` → `S.mmZoom` (0.5–1.5, default 1.00), applied in `minimap`, `nmMinimap`, `nmMmWhole`, `okMMClick` — FIXED (was missing) | Minimap Zoom slider | MISSING (add) |
| General · Minimap | Minimap vision cones | `#xMmCone` → `S.mmCone`; gates `cone()` in legacy minimap and `nmMmCone` calls in native minimap — FIXED (was missing) | Minimap Vision Cones toggle | MISSING (add) |
| General · Map | Show Map Region Names | Callouts always drawn (`XCALL`, `nmMinimap`, `xLoc`) | "Show Map Region Names" setting (Always / Buy Phase / Never) | MISSING (add) |
| General · Other | Handedness (right / left) | Viewmodel is right-handed only (`vmTick`, `VM`) | Right-handed / Left-handed viewmodel | MISSING (add) |
| General · Other | Show Inventory | Inventory is always visible (`HUD` ammo/credits) | Toggle | MISSING (add) |
| General · Other | Show Corpses / Blood / Bullet tracers / Team colour crosshair / Hide HUD / Network buffering / Spectator options | Not exposed as settings | Present in General → Other / Video | MISSING (add) |
| General · Gameplay | Auto-reload | `#xAuR` → `S.autoReload`; default changed to off (VALORANT rule); row hidden with `x-nv` — FIXED (was on by default and visible) | VALORANT never auto-reloads; an empty gun clicks until R | EXTRA (remove) |
| General · Gameplay | Bot difficulty | `.seg[data-key="diff"]` → `S.diff`; player's solo/offline choice; online leader uses `netSend({t:"diff"})` — FIXED (row hidden in Settings; online room difficulty control remains server-side) | No bot difficulty setting in PC VALORANT (bots only in Range/Practice with their own controls) | EXTRA (remove) |
| General · Outline | Enemy highlight / outline | `XEC.hex` drives enemy rim shader, minimap, killfeed (`xEnemyCol`) | Enemy highlight colour drives enemy accents | SAME |
| General · Outline | Teammate silhouette / outline | `XSIL` silhouette through walls, always on | Teammates show through walls; not a user setting | SAME |

## 3. Controls tab

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT does | Verdict |
|---|---|---|---|---|
| Controls · Aim | Aim Down Sights (other weapons) Hold / Toggle | `#xAimMode` → `S.adsHold`; `xMD` right mouse press scopes, `xRSHoldUp` on mouseup unscopes in Hold (default Hold, VALORANT default); touch ADS button stays tap-toggle — FIXED (was click-to-toggle only) | Hold / Toggle (default Hold) | MISSING (add) |
| Controls · Aim | Sniper Rifle Aim Hold / Toggle | `#xSniperAim` → `S.sniperHold`; `xMD` chooses sniper rule for Operator / Marshal / Outlaw / Tour De Force — FIXED (added) | Hold / Toggle (default Hold) | MISSING (add) |
| Controls · Aim | Auto Re-enter Scope | `#xAutoRS` → `S.autoRescope` (default On); `xRSstep` re-scopes at bolt end only while scope input is held and `S.autoRescope !== false` — FIXED (added; behaviour fixed for Outlaw and release) | On / Off, default On (re-scope while scoped input stays held after a sniper shot) | MISSING (add) |
| Controls · Aim | Operator Zoom Cycle / Hold | `xScopeT`: RMB cycles Operator 2.5x → 5x → off; no separate zoom-mode setting | Operator 2.5x/5x zoom with its own zoom cycle/hold option | DIFFERENT (fix) |
| Controls · Movement | Toggle Walk | `#xTogWalk` → `S.togWalk`; `moveP` edge-detects Shift via `xTw` and flips walking — FIXED (added) | Toggle Walk (on/off) | MISSING (add) |
| Controls · Movement | Toggle Crouch | `#xTogCrouch` → `S.togCrouch`; `moveP` edge-detects Ctrl via `xTw` and flips crouch — FIXED (added) | Toggle Crouch (on/off) | MISSING (add) |
| Controls · Movement | Default Movement Mode | Hold Ctrl = crouch, hold Shift = walk (`keys`, `moveP`) | Hold to crouch/walk plus the two toggle options above | SAME |
| Controls · Keybinds | Rebindable keys | `XKB` (~23 actions: move, jump + `jumpW`, crouch, walk, fire, ADS, reload, use, abilities C/Q/E/X, inspect, drop Spike, ping, comms, buy, primary/secondary/melee, spray); rebound in pause-menu `#xKb` | Full keybind list incl. separate equip Spike key, cycle weapons, voice/PTT, dedicated Zoom, team/party voice | DIFFERENT (fix): no Equip Spike key or cycle-weapons bind; subset of VALORANT binds |
| Controls · Touch | Touch aim sensitivity | `#sTs` → `S.tsens`; touch look handler — kept (mobile input standing in for mouse) | PC has no slider; mobile has touch sensitivity | SAME (kept for touch) |
| Controls · Touch | Aim assist | `#xAim` → `XS.aim`; `xAssist(dt)` pulled touch aim to bot heads and could auto-fire — FIXED (row hidden with `x-nv`, `xAssist` function and loop call removed; old `vs.aim` value is ignored) | PC VALORANT has no aim assist and no auto-shoot/fire-on-tap setting | EXTRA (remove) |
| Controls · Touch | Touch buttons / layout / size / opacity / left FIRE | `#xArr` (`xTouchLayout` editor), `#sTz`, `#sTo`, `#xTf2`; `x-tch` rows only on coarse pointers — kept | PC has no touch HUD; mobile has custom HUD layout/size | SAME (kept for touch) |
| Controls · Touch | Gyro aim | Not present | PC has no gyro | SAME |
| Controls · Touch | Touch ADS mode | Touch ADS button toggles scope; Hold/Toggle rows only affect mouse (`!xTouch` guard) | PC Hold/Toggle; mobile has its own tap/hold aim option | DIFFERENT (fix) |

## 4. Crosshair tab

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT does | Verdict |
|---|---|---|---|---|
| Crosshair | Preview | `#xhPrev` canvas (`xhDraw`, `xsdDraw`) | Live preview | SAME |
| Crosshair | Colour presets | `#xhSw` + `XC_COL` (8 presets: White, Green, Yellow-Green, Green-Yellow, Yellow, Cyan, Pink, Red) | 8 presets (White, Green, Yellow-Green, Green-Yellow, Yellow, Cyan, Pink, Red) + custom hex | SAME |
| Crosshair | Custom hex colour | Only the 8 presets | Hex/custom colour option | MISSING (add) |
| Crosshair | Outlines, centre dot, inner/outer lines, movement error, firing error, sniper scope dot | `XCF` / `xcRestore` / `xcUI`: outlines, dot, inner/outer lines with thickness/length/offset/opacity, movement & firing error, sniper dot (`xsdAcc`, `xsdGate`) | Same options in Primary / ADS / Sniper Scope crosshair sections | SAME |
| Crosshair | Crosshair mode Static / Dynamic | `#xXhM` → `S.xhd` | Crosshair mode options | SAME |
| Crosshair | Separate Primary / ADS / Sniper Scope crosshairs | One shared crosshair config (`S.xc`); ADS/scoped reticles come from the scope overlay (`#scope`, `xScopeLook`) | Separate crosshair profiles for Primary, ADS, and Sniper Scope | DIFFERENT (fix) |
| Crosshair | Crosshair profiles | Not present | Multiple saved crosshair profiles | MISSING (add) |
| Crosshair | Import / export crosshair code | Not present | Crosshair code import/export | MISSING (add) |
| Crosshair | Hit marker toggle | `#mSet .seg[data-key="hm"]` → `S.hm` — FIXED (hidden with `x-nv`, default off) | No user hit-marker setting in PC VALORANT settings | EXTRA (remove) |
| Crosshair | Damage numbers toggle | `.seg[data-key="dn"]` → `S.dn` — FIXED (hidden with `x-nv`, default off) | No damage-number setting in PC VALORANT | EXTRA (remove) |

## 5. Video tab

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT does | Verdict |
|---|---|---|---|---|
| Video | Graphics quality presets Low / Medium / High / Custom | `#xGQ`, `xGQP`, `xGQApply`, `xGQSync` (web performance presets over shadows, AA, render scale, LOD, texture cap) | Individual video options, no single Low/Medium/High preset | DIFFERENT (fix): kept as phone/browser performance control (not removed) |
| Video | Limit FPS | `#xFpsL` → `XS.cap` (`auto`, `0`, `60`, `120`, `144`); `xCapGates`, `xGate` | Separate limits: FPS limit Always / In Menus / In Background / Battery, plus VSync | DIFFERENT (fix) |
| Video | VSync | `#xVsync` → `S.vsync` + `vs.vsync` — FIXED (added to UI and storage) | VSync on/off | DIFFERENT (fix): stored only; canvas presentation/tearing is owned by the browser, so the switch cannot force driver VSync |
| Video | Dynamic resolution | `#xGov` → `XGV` (`xAdapt`, `xGovReset`), frame-rate governor | No direct counterpart (mobile only) | EXTRA (remove): kept for phone performance, hidden? (still visible as web adaptation — decision for Eddie) |
| Video | Render scale | `#xRsc` → `XS.scale` (Auto, 100, 85, 80, 70, 50 %) + `xRscSync` | Resolution scale is not a PC setting (Resolution list instead) | EXTRA (remove): kept for phone performance |
| Video | Resolution | `#xRes` → `XS.res` (Standard / Native) + pixel ratio `xPR` | Display mode (Fullscreen/Windowed) + resolution + aspect ratio | DIFFERENT (fix) |
| Video | Display mode / Aspect ratio | Not present | Fullscreen / Windowed / Borderless and aspect ratio | MISSING (add) |
| Video | Anti-aliasing | `#xAA` → `XS.aa` (On/Off MSAA via `xAA*`) | None / MSAA 2x / 4x / FXAA | DIFFERENT (fix) |
| Video | Shadows | `#xShd` → `XS.shd` (Off / Map only / Everything) + `xApplyShadows`, `xCastAll` | Cast Shadows quality option | DIFFERENT (fix) |
| Video | Skyline and far decor | `#xSky` → `XS.sky` (`xSkyApply`) | No such option | EXTRA (remove): web perf knob kept |
| Video | Show FPS and ping | `.seg[data-key="fps"]` → `S.fps`; `#fps` readout (`XNF`, FPS/ping) | Stats / FPS display options | SAME |
| Video | Brightness | `#sBri` → `S.bright` — FIXED (hidden with `x-nv`; old saved value still loads) | No brightness slider in PC VALORANT video settings | EXTRA (remove) |
| Video | Vignette / Bloom / Distortion / Improve clarity / Experimental sharpening / Anisotropic filtering / Material, Texture, Detail, UI quality / Multithreaded rendering / Cast shadows granular | Not present | Present as individual video options (quality tab rebuilt 12.07) | MISSING (add) |
| Video | NVIDIA Reflex / Anti-Lag | Not present | Present on supported GPUs | MISSING (add) |
| Video | Colorblind mode (video) | Handled by enemy highlight colour only | Video options include colourblind modes too | MISSING (add) |

## 6. Audio tab

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT does | Verdict |
|---|---|---|---|---|
| Audio | Master volume | `#sVol` → `S.vol`, `master` gain, now set via `audVol()` (labelled "Master volume") | Master / Overall volume | SAME |
| Audio | Sound effects volume | `#sSfx` → `S.sfx`, `AUD.sfxG` bus feeding `blip`, `sNz`, `sTn`, GA `pan`/non-positional SFX — FIXED (added; default 100 %) | Sound Effects volume | MISSING (add) |
| Audio | Voice-over volume | `#sVoice` → `S.voice`, `AUD.voiceG` bus for GA `group==='voice'` (announcer/agent lines) — FIXED (added; default 100 %) | Voice-Over volume | MISSING (add) |
| Audio | Music volume | `#sMus` → `S.mvol`, `MU.g` gain (single slider) | Separate All Music, Menu & Lobby Music, Agent Select Music sliders + "mute music when out of focus" | DIFFERENT (fix) |
| Audio | Video volume / Announcer / Voice chat volume | Not present | Video, Announcer, Voice Chat sliders | MISSING (add) |
| Audio | Mute music when window is out of focus | Not present | Present | MISSING (add) |
| Audio | Speaker configuration / HRTF | Web Audio HRTF panner for positional SFX (`pan.panningModel='HRTF'`, `sPos`); no user option | Speaker Config and HRTF settings | MISSING (add) |
| Audio | Voice chat (party/team, push-to-talk, input/output device) | No voice chat | Full voice chat controls | MISSING (add) |
| Audio | Sound occlusion / footsteps / gun audio | `vendor`/`audio` sampled SFX via `GA`/`SFX.*`, 3D panning, footstep distance caps (tested by `test_audio_*`) | Occlusion, footstep priority, HRTF mix | DIFFERENT (fix): approximate occlusion, not VALORANT's exact mix |
| Audio | Audio limiter / clipping | Peak limiter at master (`audio()`, test_audio_limiter) | In-game master limiter | SAME |

## 7. Weapons

All 20 guns + Knife exist. Shared data: `WEAP` (index.html), `BUY`, `XRSV` (reserve), `VRUN` / `vRunK` (run speed), `XSZ` (scopes), `xSC*` (scope), shared motor `vendor/valorant-feel.js` / `server/src/motor.cjs` (spread, recoil, spray, bloom) and `server/src/weapons.json` / `models/valorant/weapon-calibration.*`.

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT does | Verdict |
|---|---|---|---|---|
| Weapons · Data | Prices and buy-list placement | `BUY` (index.html): 20 guns with 13.11 prices (Classic 0 … Operator 4,700, Outlaw 2,400, Bandit 600, Warden 2,900) | Same prices (bandit 600, Warden 2,900, Outlaw 2,400, Operator 4,700) | SAME |
| Weapons · Data | Fire rate, magazine, reserve, damage bands (head/body/legs), pellets | `WEAP`, `XRSV`, `weapons.json`; verified by `server/test-wiki-weapons.js` and `work/test_weapon_values.cjs` | Wiki 13.11 / valorant-api tables | SAME |
| Weapons · Data | Reload times (incl. per-round Bucky / Marshal, Outlaw 3.8 s both / 2.3 s one barrel) | `xRT()`, `XRLP`, `reloading`; tested | Same per-gun reload rules | SAME |
| Weapons · Data | Equip / holster time | Client uses draw/holster timers (`VM.sw`, `VM.draw`, weapon switch); server uses `equipTimeSeconds` from weapons.json | Per-gun equip time (Shorty 0.75 … Operator 1.5) | DIFFERENT (fix): client animation timers approximate the per-gun equip value |
| Weapons · Movement | Normal run speed per class | `VRUN` + `vRunK`: knife 6.75; pistols/SMGs 0.85 (5.73); shotguns Bucky/Judge 0.75 (5.06) — FIXED (Bucky/Judge added); rifles, Sheriff, Marshal, Outlaw, Bandit default 0.8 (5.4); Operator/Odin/Ares 0.76 (5.13) | Knife 6.75 m/s; Classic/Frenzy/Ghost/Stinger/Spectre 5.73; Bucky/Judge 5.06; rifles/Sheriff/Marshal/Outlaw/Shorty 5.4; Operator/Odin/Ares 5.13 | SAME |
| Weapons · Movement | Bandit run speed (server) | `server/src/weapons.json` Bandit `runSpeedMultiplier` = 0.85 (5.73); page default = 0.8 (5.4) | Wiki lists Bandit 5.4 m/s (0.8); valorant-api lists 0.85 | DIFFERENT (fix) — open, pre-existing failure of `server/test-wiki-weapons.js` (conflicts with `test_weapon_values.cjs` which checks the API value) |
| Weapons · Movement | ADS / scoped movement speed | `moveP` wrapper: ADS `ads===1` ×0.76; scoped Operator / Tour De Force ×0.72, Outlaw ×0.80, Marshal ×0.90; duel Operator ×0.72 — FIXED (was ×0.4 for every scoped sniper) | ADS 76 %; scoped Operator 72 % (3.69 m/s), Outlaw 80 % (4.32), Marshal 90 % (4.86) | DIFFERENT (fix) |
| Weapons · ADS | ADS / scoped sensitivity scaling | Mouse and touch look multiply by `S.adsSens` / `S.scopedSens` on top of the FOV-based 1/zoom scale — FIXED | ADS/scoped sensitivity multipliers applied to zoomed sensitivity | DIFFERENT (fix) |
| Weapons · Scope | Sniper zoom levels | `XSZ`: Operator / Tour De Force 2.5x and 5x; Marshal 3.5x; Outlaw 3.5x; `xScopeT`, `xSCgo`, `xADu` | Operator 2.5x/5x, Marshal 3.5x, Outlaw 3.5x | SAME |
| Weapons · Scope | Scope overlay | `#scope` CSS + `xScopeLook` (lens classes `o`, `m`, `l`, `tdf`), `xScD` sniper dot gated by `xsdAcc`/`xsdGate` | Scope vignette / lens, centre dot and reticle per sniper | SAME |
| Weapons · Scope | Sniper shot drops scope for the bolt cycle, then auto re-scopes while aim is held | `xRH`, `xRS`, `xRSwrap`, `xRSstep`: shot drops lens (`setScope(false)`), pending `xRS = {w, lv}`; when bolt ends and `xRH.down` is still true, re-scopes at the same zoom — FIXED (verified by `test_sniper_rescope.cjs` and new `test_sniper_rescope_parity.cjs`) | Scope drops to the bolt animation and returns at the same zoom while scope input is held | SAME |
| Weapons · Scope | Release of scope input cancels re-scope / unscopes immediately | `xRH.down` false on mouseup; `xRSstep` cancels pending `xRS`; `xRSHoldUp` unscopes on right-mouse release in Hold mode — FIXED | Releasing scope leaves the scope down; Hold aim means the scope only stays up while right mouse is held | SAME |
| Weapons · Scope | Reload / weapon swap / death / round end cancels re-scope | `xRSstep`, `xRSwrap`, `jKey` wrapper, `XHK` safety hook (tested) | Cancelled by reload, weapon swap, death, round end | SAME |
| Weapons · Scope | Auto Re-enter Scope Off | `S.autoRescope === false` clears pending `xRS` in `xRSstep`; row `#xAutoRS` — FIXED | Setting On/Off; Off leaves the scope down after every shot | SAME |
| Weapons · Scope | Outlaw first barrel vs last barrel | `xRSwrap`: for Outlaw, if rounds remain after the shot the scope is kept; only the last barrel drops the scope and arms auto re-scope — FIXED | Outlaw stays scoped after the first barrel; only the second shot drops the scope and can auto re-scope | DIFFERENT (fix) |
| Weapons · Scope | Hold / Toggle aim | `S.adsHold`, `S.sniperHold` (default Hold) in `xMD`/`xRSHoldUp`; touch keeps tap-toggle — FIXED | Hold / Toggle, default Hold | SAME |
| Weapons | Hipfire / ADS spread and first-shot accuracy | Shared motor `spread`, `sprayBloom`, `gSpread`, `FSA`; verified by `test_weapon_values`, `test_weapon_cadence_page` | Wiki spread rows, first-shot accuracy | SAME |
| Weapons | Recoil / spray patterns | Shared motor `sprayStep`, `recoilMove`, `REC`; camera kick `gFire` (`rcl`, `rclH`) | Per-gun spray patterns and recovery | SAME |
| Weapons | Movement / air / crouch accuracy penalties | Shared motor `spread` state (`sf`, `mv`, `cr`, `air`, `lp`) + `air spread` tests | Movement, jumping, crouch penalties | SAME |
| Weapons | Alt-fire (Classic burst, Bucky alt, Bulldog/Stinger ADS bursts, Odin spin-up, Judge) | `gFire`, `xBurst`, cadence code; tested by `test_weapon_cadence_page` | Same alt-fire rules and rates | SAME |
| Weapons | Outlaw scoped bloom | Shared motor (`SPREAD.Outlaw`, recovery 0.15 s, 2.25° max) | First shot accurate, second scoped shot blooms ~2.14° | SAME |
| Weapons | Chamber Tour De Force | `xTdfOp`, `xChSightGun`: shares Operator zoom 2.5x/5x, scoped speed 72 %, reticle `tdf` | Chamber ultimate sniper with Operator-style zoom | SAME |
| Weapons | Operator | `WEAP.Operator` (mag 5, 0.6/s, 150/255/120, 4,700) + scope rules above | Operator 13.11 | SAME |
| Weapons | Marshal | `WEAP.Marshal` (mag 5, 1.5/s, 101/202/85, 950), scope 3.5x, scoped 90 % | Marshal 13.11 | SAME |
| Weapons | Outlaw | `WEAP.Outlaw` (mag 2, 2.75/s, 140/238/119, 2,400), scope 3.5x, scoped 80 %, first barrel keeps scope | Outlaw 13.11 | SAME |
| Weapons | Vandal / Phantom | `WEAP`: 40/160/34 (Vandal), 39/156/33 (Phantom), rates 9.75 / 11, spray patterns | Vandal / Phantom 13.11 | SAME |
| Weapons | Sheriff / Ghost / Classic / Shorty / Frenzy / Bandit | `WEAP`, `BUY`, `XRSV`: damage, mag, price; Bandit 8 rds 5.1/s 600 | Same 13.11 tables | SAME |
| Weapons | Stinger / Spectre / Bucky / Judge | `WEAP`: rates, mags, pellet counts, alt-fire | Same 13.11 tables | SAME |
| Weapons | Bulldog / Guardian / Warden | `WEAP`: Bulldog 24 rds 10/s ADS burst; Guardian 12 rds 5.25/s; Warden 18 rds 7/s 200/50/42 | Same 13.11 tables | SAME |
| Weapons | Ares / Odin | `WEAP`: Ares 50 rds 13/s; Odin 100 rds 12/s spin-up 15.6/s | Same 13.11 tables | SAME |
| Weapons | Knife | Knife damage 50 / 100, no head bonus, alt swing | VALORANT Melee | SAME |

## 8. Buy menu, economy, round flow, Spike

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT does | Verdict |
|---|---|---|---|---|
| Economy | Starting credits | `FV.cr = 800` (`FV` object) | 800 | SAME |
| Economy | Credit cap | `capC = 9000` | 9,000 | SAME |
| Economy | Kill / plant rewards | +200 per kill; +300 plant (`fEnd`, `pay`, plant code) | +200 kill, +300 plant | SAME |
| Economy | Round win reward | 3,000 | 3,000 | SAME |
| Economy | Loss bonus ladder | `LOSS_B = [1900, 2400, 2900]` (`pay`, `fEco`) | 1,900 / 2,400 / 2,900 | SAME |
| Economy | Endgame / survivor bonuses | `fSurvLoss`, `fEnd` (endgame 5,000 branch) | Endgame bonus 5,000; survivor rules | SAME |
| Economy | Buy phase timing | `FV.buy`: 45 s first round of a half, 30 s otherwise | Buy phase 30 s (45 s pistol round) | SAME |
| Economy | Buy menu | `BUY` categories, click-to-buy, `FV.menu`, `fBotBuy` for bots | Buy menu with categories, sell, refund, request, team economy | DIFFERENT (fix): weapon prices/categories match; sell/refund/request flows not audited as present |
| Economy | Spike Rush / Swiftplay economy | Mode-specific code (`FV.sr`, `xGo`, `fEco`) | Spike Rush orbs, Swiftplay accelerated economy | DIFFERENT (fix): mode economy simplified vs VALORANT |
| Round flow | 5v5 Unrated rules | `FIVE_WIN = 13`, side swap at round 12, Endgame/sudden death at 12–12 (`fEnd`, `FV`) | Unrated: first to 13, swap at 12; 12–12 goes to Endgame/Sudden Death | SAME |
| Round flow | Competitive / Premier rules (overtime, ranks, divisions) | No Competitive or Premier mode; only unranked 5v5 vs bots / online rooms | Competitive 13 rounds + overtime; Premier divisions and standings | MISSING (add) |
| Round flow | Round timer | `timeLeft` round clock (~100 s in 5v5) | 1:40 round timer | SAME |
| Round flow | Round end / post-round | `fPost` (7 s), `fEnd` round end/buy reset | 7 s post-round before buy phase | SAME |
| Round flow | Team elimination win | `end(false, "Your team was eliminated")`, `fEnd` | Round ends when a team is eliminated | SAME |
| Spike | Plant time / fuse | Plant 4 s, fuse 45 s (`s.t = 45`, `timeLeft = 45`, plant code) | 4 s plant, 45 s fuse | SAME |
| Spike | Defuse time and half checkpoint | 7 s defuse, 3.5 s half point (defuse code, client 6358–6364) | 7 s, half at 3.5 s | SAME |
| Spike | Drop / carry / plant / detonate radius and damage | Spike entity, `SPIKE_R = 32.5` detonation radius, `fDetonate`, `fSurvLoss` | Spike explosion radius/damage, dropped Spike rules | SAME |
| Spike | Spike HUD / icon | Spike icon on minimap/HUD, `xSpkC`, plant/defuse progress | Spike HUD, carrier icon, planted timer | SAME |

## 9. Agents (roster and abilities)

Roster: `KITS` (index.html) + `#mAg` roster modal (`data-a` buttons, line ~2462). All 30 agents and their C/Q/E/X names + roles match VALORANT 13.11 (Veto and Miks included; the stale `#xAgT` count `25` was fixed to `30`). Agent kits are implemented offline (ability state on `J`, ability loop/tick handlers, `K()` returns the kit). Online parity gaps are documented in `work/HANDOFF.md` "Remaining scope"; rows marked DIFFERENT below are agents with a documented missing online row/handler or visual, not a missing offline kit.

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT does | Verdict |
|---|---|---|---|---|
| Agents · Roster | Agent count label | `#xAgT` "30" — FIXED (was stale "25") | 30 agents at 13.11 | SAME |
| Agents | Jett — Duelist · Cloudburst / Updraft / Tailwind / Blade Storm | `KITS.Jett`, `jTick`, `jKey`, `jDash`, Blade Storm handlers | Jett | SAME |
| Agents | Phoenix — Duelist · Blaze / Hot Hands / Curveball / Run It Back | `KITS.Phoenix`, Phoenix handlers; remote Hot Hands + Run It Back present | Phoenix | SAME |
| Agents | Sova — Initiator · Owl Drone / Shock Bolt / Recon Bolt / Hunter's Fury | `KITS.Sova`, `J.dr` drone, recon/hunter handlers | Sova | SAME |
| Agents | Sage — Sentinel · Barrier Orb / Slow Orb / Healing Orb / Resurrection | `KITS.Sage`, sage handlers | Sage | SAME |
| Agents | Reyna — Duelist · Leer / Devour / Dismiss / Empress | `KITS.Reyna`, `rySoul` etc.; older online-list gaps remain | Reyna | DIFFERENT (fix): online rows/handlers listed as older open items in HANDOFF |
| Agents | Omen — Controller · Shrouded Step / Paranoia / Dark Cover / From the Shadows | `KITS.Omen`, `okMMClick`/`okFtsAt` (From the Shadows pick), Omen online rows present | Omen | SAME |
| Agents | Killjoy — Sentinel · Nanoswarm / Alarmbot / Turret / Lockdown | `KITS.Killjoy`, killjoy deployables; online deploy signals present, older online gaps listed | Killjoy | DIFFERENT (fix): older online gaps remain per HANDOFF |
| Agents | Raze — Duelist · Boom Bot / Blast Pack / Paint Shells / Showstopper | `KITS.Raze`, `J.dash` satchel, Boom Bot online rows present | Raze | SAME |
| Agents | Skye — Initiator · Regrowth / Trailblazer / Guiding Light / Seekers | `KITS.Skye`, offline kit; Guiding Light hawk online, Trailblazer/Seekers + heal beam online missing | Skye | DIFFERENT (fix): server rows/client handlers missing (HANDOFF) |
| Agents | Breach — Initiator · Aftershock / Flashpoint / Fault Line / Rolling Thunder | `KITS.Breach`, breach handlers | Breach | SAME |
| Agents | Cypher — Sentinel · Trapwire / Cyber Cage / Spycam / Neural Theft | `KITS.Cypher`, offline kit; online Trapwire/Cyber Cage/Spycam rows tracked in HANDOFF | Cypher | DIFFERENT (fix): online gaps listed in HANDOFF |
| Agents | Chamber — Sentinel · Trademark / Headhunter / Rendezvous / Tour De Force | `KITS.Chamber`, `xChSightGun`, `BC.eq`, Tour De Force (`xTdfOp`) | Chamber | DIFFERENT (fix): older online gaps listed |
| Agents | Iso — Duelist · Contingency / Undercut / Double Tap / Kill Contract | `KITS.Iso`, iso handlers | Iso | DIFFERENT (fix): older online gaps listed |
| Agents | Neon — Duelist · Fast Lane / Relay Bolt / High Gear / Overdrive | `KITS.Neon`, `xNeonSlide`, neon handlers | Neon | DIFFERENT (fix): older online gaps listed |
| Agents | Yoru — Duelist · Fakeout / Blindside / Gatecrash / Dimensional Drift | `KITS.Yoru`, yoru handlers | Yoru | SAME |
| Agents | Waylay — Duelist · Saturate / Lightspeed / Refract / Convergent Paths | `KITS.Waylay`, waylay handlers | Waylay | DIFFERENT (fix): older online gaps listed |
| Agents | Hush — Duelist · Flow / Flashbulb / Displacement / Suspension | `KITS.Hush`, offline kit | Hush | DIFFERENT (fix): online rows/handlers missing (HANDOFF) |
| Agents | Fade — Initiator · Prowler / Seize / Haunt / Nightfall | `KITS.Fade`, offline kit; Haunt/Seekers online missing | Fade | DIFFERENT (fix): server rows/client handlers missing (HANDOFF) |
| Agents | Gekko — Initiator · Mosh Pit / Wingman / Dizzy / Thrash | `KITS.Gekko`, gekko handlers | Gekko | SAME |
| Agents | KAY/O — Initiator · FRAG/ment / FLASH/drive / ZERO/point / NULL/cmd | `KITS['KAY/O']`, KAY/O handlers | KAY/O | SAME |
| Agents | Tejo — Initiator · Stealth Drone / Special Delivery / Guided Salvo / Armageddon | `KITS.Tejo`, tejo handlers | Tejo | SAME |
| Agents | Brimstone — Controller · Stim Beacon / Incendiary / Sky Smoke / Orbital Strike | `KITS.Brimstone`, brimstone handlers | Brimstone | SAME |
| Agents | Viper — Controller · Snake Bite / Poison Cloud / Toxic Screen / Viper's Pit | `KITS.Viper`, viper handlers | Viper | SAME |
| Agents | Astra — Controller · Gravity Well / Nova Pulse / Nebula / Cosmic Divide | `KITS.Astra`, astra handlers / `a18TacLocal` offline stars | Astra | DIFFERENT (fix): older online gaps listed |
| Agents | Harbor — Controller · Storm Surge / High Tide / Cove / Reckoning | `KITS.Harbor`, harbor handlers | Harbor | DIFFERENT (fix): older online gaps listed |
| Agents | Clove — Controller · Pick-me-up / Meddle / Ruse / Not Dead Yet | `KITS.Clove`, clove handlers | Clove | DIFFERENT (fix): older online gaps listed |
| Agents | Miks — Controller · M-pulse / Harmonize / Waveform / Bassquake | `KITS.Miks`, offline kit; Harmonize rows present, Waveform online missing | Miks | DIFFERENT (fix): online rows/handlers missing (HANDOFF) |
| Agents | Deadlock — Sentinel · Barrier Mesh / Sonic Sensor / GravNet / Annihilation | `KITS.Deadlock`, deadlock handlers; Annihilation online missing | Deadlock | DIFFERENT (fix): online rows/handlers missing (HANDOFF) |
| Agents | Vyse — Sentinel · Razorvine / Shear / Arc Rose / Steel Garden | `KITS.Vyse`, vyse handlers | Vyse | SAME |
| Agents | Veto — Sentinel · Crosscut / Chokehold / Interceptor / Evolution | `KITS.Veto`, veto handlers | Veto | SAME |

## 10. Maps

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT does | Verdict |
|---|---|---|---|---|
| Maps | Playable map list | `#xMp`, queue map grid: Ascent, Bind, Breeze, Fracture, Haven, Icebox, Lotus, Pearl, Split, Sunset, Abyss (11); native map data exists for all 11 (`models/valorant/maps/*`) | Standard maps at 13.11 (13): the same 11 + Corrode + Summit | MISSING (add): Corrode and Summit are absent |
| Maps | Competitive map pool | App offers all 11 in every mode | Competitive/Premier pool (7 at 13.11: Abyss, Bind, Corrode, Haven, Lotus, Summit, Sunset) | DIFFERENT (fix): no mode-specific pools; Corrode/Summit missing |
| Maps | TDM maps | TDM uses the standard map list | TDM maps: District, Drift, Glitch, Kasbah, Piazza | MISSING (add) |
| Maps | Map names in mode subtitles | `F_MAPN` lists only 6 names (ascent, bind, haven, split, lotus, breeze) | All maps named | DIFFERENT (fix): subtitle falls back for the other 5 maps |
| Maps | Native map geometry / collision / nav | Native map loader (`nm*`, `models/valorant/maps/*`, `server/public/worlds`) for 11 maps | Official maps | SAME |
| Maps | Minimap whole-map default, radar behind Keep player centered, vision cones, callouts | `nmMinimap`, `nmMmWhole`, `nmMmCone`, `xLoc`; with new size/zoom/cone settings (fixed) | Whole-map default, radar optional, FOV vision cones, callout names | SAME |
| Maps | Map-specific gimmicks (Bind teleports, doors, ropes, ziplines, Breakable doors, Lotus doors, Abyss pits) | `nmTeleports`, `xUb*`, native collision features; partially tested (`test_rocklan_*`, `test_minimap_*`) | Full map mechanics | DIFFERENT (fix): approximated/tested subset; not re-verified map-by-map in this pass |

## 11. Modes, practice, menus, store, collection, sprays, party

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT does | Verdict |
|---|---|---|---|---|
| Modes | Play queue tabs | `#xQueue` tabs: Unrated, Swiftplay, Spike Rush, Deathmatch, Team Deathmatch, Escalation, Replication, Custom | Unrated, Competitive, Premier, Swiftplay, Spike Rush, Deathmatch, Team Deathmatch, Escalation, Custom (Replication retired) | DIFFERENT (fix): no Competitive/Premier; Replication still offered |
| Modes | Replication mode | `#repBtn`, `data-q="rep"`, `FV.rep`, server mode | Replication was removed from VALORANT (retired) | EXTRA (remove): still in queue UI; kept pending Eddie's call (server/tests use it) |
| Modes | Custom / practice cards | Retake 3v3, 5v5 vs bots, Retake vs bots, Play Versus, Operator Duel, Rifle 2v2, Surf Boreas, Surf Utopia, Aim Training (`#xQueue` custom pane) | Range (with bot/practice controls), custom games with full rule editor | DIFFERENT (fix): custom cards are app-specific shortcuts, not VALORANT's rule editor |
| Modes | Aim Training / Surf maps / Operator Duel / Rifle 2v2 / Retake vs bots | Extra practice modes in custom pane | Not VALORANT modes | EXTRA (remove): kept as practice/training modes by design (do not slow the game) |
| Modes | Shooting Range | Aim Training mode; no VALORANT-style Range with bot difficulty controls, practice toggles (infinite ammo, ability resets), range challenges | Range: bots, practice toggles, shooting tests, aim courses | DIFFERENT (fix) |
| Modes | Online room modes | `data-om` online hub: dm, tdm, five, esc, swift, sr, retake etc. (`MP`, `mpUI`) | Matchmaking queues per mode with map pools, ranks | DIFFERENT (fix): invite-code rooms, no matchmaking/ranks |
| Menus | Top navigation | `Home, Agents, Play, Career, Collection, Store (skin modal tab), Settings` (`index.html` nav, `xsk` tabs) | Home, Play, Premier, Collection, Agents, Career, Store, Battlepass | DIFFERENT (fix): Premier missing; Battlepass only XP strip |
| Menus | Home / XP bar / Battlepass strip | `.x-bp` XP progress bar + level/XP (`S.xp`, `xHud`) | Full Battlepass (tiers, rewards, purchase, act missions) | DIFFERENT (fix): static strip only, no tiers/rewards |
| Menus | Play menu | Queue tabs + custom cards + Start (`#xQueue`, `xGo`, `startFive`, `startDM` etc.) | Mode queues with party readiness, map/mode info, estimated times, Free Rewards | DIFFERENT (fix): subset |
| Menus | Premier | Not present | Premier: divisions, weekly matches, standings, playoffs | MISSING (add) |
| Menus | Career / Profile modal | `#mProf` tabs: Profile, Weekly board, Badges, Career (`mProf` markup/bindings) | Career: Overview, Act Rank, Agents, Matches, Progression | DIFFERENT (fix): local profile/stat tabs, no match history/act rank/agent contracts |
| Menus | Collection modal | `#mInv` "Inventory" skins with 6 original looks (Default, Arctic, Ember, Jade, Neon Pulse, Sandstorm); `xsk` tabs Collection/Store/Sprays | Collection: weapons, skins, player cards, sprays, gun buddies, titles, expressions, loadouts, upgrades via Kingdom Credits/VP/Radianite | DIFFERENT (fix): only weapon skins; no cosmetics inventory/upgrades/loadouts |
| Menus | Agents modal | `#mAg`: roster of 30 with roles/abilities + agent picker (`agRoster`) | Agents: roster, contracts/unlock, agent gear, abilities detail | DIFFERENT (fix): all agents available without contracts/agent store/gear |
| Menus | Store | Only a Store tab inside the skin modal (`xsk` nav); no storefront modal | Store: Featured, Daily Offers, Night Market, Accessories, Bundles, VP/Radianite purchase | MISSING (add): no real storefront, bundles, daily rotation or currency purchase |
| Menus | Battlepass screen | XP strip only (`.x-bp`) | Battlepass tiers/rewards/XP boost screen | MISSING (add) |
| Menus | Friends / party | Party strip `#xParty` (`#xPtMe`, invite button `xPtInv`), online rooms via invite code (`MP`) | Social panel: friends list, requests, party invite/join, party chat, party size/queue rules, status, block/report | DIFFERENT (fix): local party strip + room code only; no friends list/social panel |
| Menus | Ping / comms wheel | `XKB` comms key, ping markers `xCMk`, `xPG`, in-world ping actors (`xPLock`, `okMark`) | Ping wheel (spike/enemy/danger/on my way), voice comms, quick chat | DIFFERENT (fix): markers exist; no full radial ping wheel/quick chat preset categories |
| Sprays | Spray key / expression wheel | Single spray bound to `T` (`XKB` `spray`), `.x-spray` stamps | Expression wheel: 4 assignable sprays/emotes, hold wheel, spray inventory | DIFFERENT (fix): single stamp, no wheel or spray collection |
| Sprays | Kill banner / player card | Kill feed/banner (`xKsInit`, `xKsPush`, `kfeed`) | Kill banner tied to player card, killjoy/etc. cosmetics | DIFFERENT (fix): simplified banner, no cosmetics |
| Party | Ready check / queue | `xGo` starting logic, online room leader (`netLeader`) | Party ready check and queue flow | DIFFERENT (fix) |

## 12. Mobile touch controls (kept where they stand in for keyboard/mouse)

| Category | Item | What ValorStrike does (file · symbol) | What VALORANT does | Verdict |
|---|---|---|---|---|
| Mobile | Touch look and move stick | Touch look handler (`aim(dx,dy)`), virtual stick, button grid (`TO`, `XTAC`), coarse-pointer rows `x-tch` | PC has no touch on-screen controls; mobile has its own | SAME (kept as mobile input) |
| Mobile | Touch button arranger / size / opacity / left FIRE | `#xArr` editor, `#sTz`, `#sTo`, `#xTf2`, `test_touch*` | Mobile custom HUD options | SAME (kept) |
| Mobile | Touch aim assist / auto-shoot | Hidden and removed (`xAim` row `x-nv`, `xAssist` deleted) — FIXED | PC VALORANT has none | EXTRA (remove) |
| Mobile | Touch sensitivity | `#sTs` → `S.tsens`, now also scaled by ADS/scoped multipliers — FIXED | Mobile touch sensitivity (PC uses mouse) | SAME |
| Mobile | Hold to use / plant | Use/plant are holds (`test_touch`) | Mobile hold-to-use/plant conventions | SAME |
| Mobile | Touch ADS tap-toggle | Touch ADS button toggles; mouse Hold/Toggle is desktop-only | Mobile tap/hold ADS (mode option) | DIFFERENT (fix) |

## 13. Fix summary (this pass)

Removed / hidden because VALORANT (PC) has no such thing:
- Aim assist + auto-shoot (`#xAim`, `xAssist(dt)` loop call, `xRay/xV/xC/xD/xO/xAF` helpers) — deleted; hidden row `x-nv` retains old saved state only.
- Auto-reload row `#xAuR`, bot difficulty row `.seg[data-key=diff]`, colourblind HUD `#xCbH`, hit marker `hm`, damage numbers `dn`, brightness `#sBri` — hidden with `x-nv`; default auto-reload is now off.
- Touch/dev rows kept on purpose for phone use: graphics quality/render scale/dynamic resolution/skyline/limit FPS (browser & phone performance), touch layout rows. `Replication` and extra practice modes are kept pending decision.

Added:
- General → Mouse: Scoped sensitivity multiplier (`#sScoped`, `S.scopedSens`), ADS sensitivity multiplier (`#sAds`, `S.adsSens`), Invert Mouse (`#xInvM`, `S.invMouse`).
- General → Accessibility: Yellow (Protanopia) enemy highlight option.
- General → Minimap: Minimap size (`#sMmSize`, `S.mmSize`, `--mm-s`), Minimap zoom (`#sMmZoom`, `S.mmZoom` in `minimap`/`nmMinimap`/`nmMmWhole`/`okMMClick`), Minimap vision cones (`#xMmCone`, `S.mmCone` gates in legacy + native minimap).
- Controls → Aim/Movement: Aim Hold/Toggle (`#xAimMode`, `S.adsHold`), Sniper Rifle Aim Hold/Toggle (`#xSniperAim`, `S.sniperHold`), Auto Re-enter Scope On/Off (`#xAutoRS`, `S.autoRescope`), Toggle Walk (`#xTogWalk`, `S.togWalk`), Toggle Crouch (`#xTogCrouch`, `S.togCrouch`).
- Audio: Master volume label, Sound effects slider (`#sSfx`, `S.sfx`, `AUD.sfxG`), Voice-over slider (`#sVoice`, `S.voice`, `AUD.voiceG`), `audVol()`.
- Video: VSync row (`#xVsync`, `S.vsync`) — stored/UI only because the browser owns presentation.
- Agent count `#xAgT` 25 → 30.

Fixed:
- Sniper re-scope: held scope input returns the scope at the same zoom after the bolt (Operator/Tour De Force 2.5x/5x, Marshal 3.5x, Outlaw 3.5x); release cancels and stays down; reload / swap / death / round end / ability cast cancel; Auto Re-enter Scope Off disables it; Outlaw first barrel keeps the scope and only the last barrel drops it; new Hold aim unscopes on right-mouse release (`xRH`, `xRS`, `xRSwrap`, `xRSstep`, `xRSHoldUp`, `xMD`).
- Scoped movement: Operator / Tour De Force 72 %, Outlaw 80 %, Marshal 90 % (was 40 % for all scoped snipers); other ADS 76 %; duel Operator 72 %; bot sniper bolt-cycle strafe 72 % (`moveP`, `xSCw`, duel line, `xbSnipe`).
- Scoped / ADS mouse & touch sensitivity multipliers and Invert Mouse applied in look handlers.
- Shotgun run speed: Bucky/Judge 0.75 (5.06 m/s) added to `VRUN`.
- Minimap click inverse projection updated for zoom (`okMMClick`).
- Agent count label and old-save compatibility (`vs.set` merges new keys; old `vs.aim`, `vs.autoreload`, `vs.set` load without errors).

Test evidence (run in this pass):
- `work/test_sniper_rescope.cjs` — pass; new `work/test_sniper_rescope_parity.cjs` — pass (held returns, released stays down, Outlaw first barrel, Auto Re-enter Scope off, hold release).
- `work/test_client_settings.cjs` — pass (21 choices / 49 checkboxes-sliders + reload, including new controls).
- `work/test_minimap_whole.cjs`, `test_minimap_cone.cjs`, `test_minimap_centre.cjs`, `test_minimap.cjs` — pass.
- `work/test_gq_custom.cjs`, `test_ads_align.cjs` (needs model assets), `test_touch.cjs`, `test_touch_layout.cjs` (layout part; pointer-lock block pre-existing), `test_crouch_jump.cjs`, `test_bot_scope.cjs`, `test_weapon_values.cjs`, `test_weapon_cadence_page.cjs`, `test_crosshair_weapon.cjs`, `test_audio_voices.cjs`, `test_audio_limiter.cjs`, `test_audio_valorant.cjs`, `test_audio_levels.cjs` — pass.
- `server/test-wiki-weapons.js` — still fails only on Bandit run speed (pre-existing conflict: wiki 5.4 m/s vs valorant-api 0.85; `work/test_weapon_values.cjs` expects the API 0.85, so server data was left unchanged).
- Screenshots rendered with headless Chromium (SwiftShader) at 1280×720, `GQ=low`, `VS_ASSET_BASE=''`: `work/parity_shots/settings_g.png`, `settings_g_minimap.png`, `settings_c.png`, `settings_x.png`, `settings_v.png`, `settings_a.png` — reviewed: tabs show new rows, hidden rows absent, no layout overlap.

## 14. Still mismatches and reasons

1. Competitive/Premier/ranks/overtime — no ranked mode/server rules; app 5v5 is Unrated rules (Endgame at 12–12), vs bots or invite-code rooms. Needs game-design work, not a settings fix.
2. Store/Battlepass/Collection depth — only weapon skins (6 looks) and a skin-modal Store tab; no VP/Radianite, daily offers, bundles, player cards, buddies, sprays inventory, titles, contracts, agent gear. Requires cosmetic/economy backend.
3. Maps — Corrode and Summit missing (no native map data); TDM maps missing; mode-specific map pools missing; `F_MAPN` only six names.
4. Audio — single music slider (no All/Menu/Agent Select/Video split, no mute-out-of-focus), no voice chat/PTT, no speaker config/HRTF option; occlusion approximate.
5. Video — web-only knobs (quality presets, render scale, dynamic resolution, skyline, limit-FPS list) kept for phone performance; VSync row is stored only; no display mode/aspect, Reflex, per-material quality, sharpening, MSAA 2x/4x/FXAA choice, granular shadows, colourblind video mode.
6. General/Crosshair — no settings search, reset-to-default, crosshair profiles, crosshair import/export, custom hex colour, separate ADS/sniper-scope crosshairs, map region names toggle, handedness, inventory toggle, network buffering, corpses/blood/tracer toggles.
7. Controls — keybind subset (no Equip Spike key / cycle weapons / PTT), Operator zoom cycle/hold setting missing, touch ADS stays tap-toggle, touch buttons kept.
8. Weapons — Bandit server run speed conflict (see section 7), client equip timers approximate, mode economy (Spike Rush/Swiftplay) simplified vs VALORANT.
9. Agent online gaps — 16 agents marked DIFFERENT above have documented online rows/client handlers or visuals missing (Skye, Hush, Fade, Miks, Deadlock, and older items for Reyna, Killjoy, Cypher, Chamber, Iso, Neon, Waylay, Astra, Harbor, Clove, plus online smoke kinds). Offline kits exist.
10. Modes — Replication still offered (retired in VALORANT); extra practice modes (Surf, Aim Training, Operator Duel, Rifle 2v2, Retake vs bots) kept deliberately; no real matchmaking, friends list, social panel, party chat; no VALORANT-style Range challenges.
11. Sprays/party — single spray on T instead of expression wheel; simplified kill banner; party strip only.
12. Tests not run / environment limitations — full `test_all` was not run; push-server/browser-visual `test_online_settings.cjs` not run; sparse checkout lacks most `models/`, `assets/`, `audio/` files, so some tests needing full native assets (`test_ads_align` needs jett-fp.glb, `test_native_crouch`, `test_online_settings`, `test_reinject_parity`) could not be run here. `work/test_touch_layout.cjs` pointer-lock assertion fails at HEAD too (`relock` now calls `xLockEl` which the test slice does not load).

## 15. Decisions for Eddie

1. **Web performance controls in Video** — hidden or kept? They are not in PC VALORANT but protect phones (quality presets, render scale, dynamic resolution, skyline, limit FPS). Currently kept visible; say if you want them hidden/dimmed as "device" options.
2. **Replication tab** — VALORANT retired it. Hide from the queue UI (server/tests still support it) or leave it?
3. **Extra practice modes** — Surf, Aim Training, Operator Duel, Rifle 2v2, Retake vs bots, custom cards: keep (currently kept) or hide behind "Practice"?
4. **Hold aim default** — I changed mouse ADS/sniper aim to Hold (VALORANT default) and right-mouse-release now unscopes; touch ADS remains tap-toggle. Say if you want Toggle default on desktop instead.
5. **Bandit run speed** — wiki says 5.4 m/s (0.8), valorant-api says 5.73 (0.85). Client uses 5.4; server data/calibration still 0.85 so `server/test-wiki-weapons.js` fails. Pick one and update server + calibration + `test_weapon_values`.
6. **Scope overlay** — overlay CSS/lens/dot were reviewed (classes + `xsdAcc`/`xScopeLook`), only movement speed, sensitivity and re-scope logic changed. If you want a specific overlay visual change, name the sniper/zoom to compare.
