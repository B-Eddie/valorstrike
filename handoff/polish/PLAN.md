# PLAN.md - implementation phases for the VALORANT-faithful polish (Phase 2+)

Rules for every agent: real Chrome, one at a time (lock `until mkdir /tmp/vs_chrome.lock ...; rmdir`, never >15 min); no test suites unless asked; commit + push pre-approved but never destructive git; index.html is shared and churns (other agents): edit with exact-match Edit on function names, re-read the region right before editing, do not rewrite whole sections, mirror into the matching `work/*_runtime.js` only where a mirror exists. Paste the "ASSET NOT DOWNLOADED" comments from ASSETS.md at the listed anchors.

## Measurement recipe (do this BEFORE coding each item)
1. Get a reference clip (yt-dlp `--no-cookies`, <=720p; if blocked, skip; existing: `ref/spike/ExZiz2FkrRc.mp4`, sheets in `ref/`). The earlier gameplay/weapon videos were deleted; re-fetch with `ytsearch5:` queries if needed ("VALORANT Vandal spray slow motion", "VALORANT spike defuse"), one download at a time.
2. Native-fps frame tile of the moment: `ffmpeg -ss T -t 0.4 -i clip.mp4 -vf "crop=...,scale=480:-1,tile=4x3" -frames:v 1 out.jpg` (60 fps => 16.7 ms per frame; count frames the effect is visible = duration).
3. Colours: `ffmpeg -ss T -i clip -frames:v 1 -vf "crop=6:6:X:Y,scale=1:1" -f rawvideo -pix_fmt rgb24 - | xxd -p` (note: the first spike samples hit mid-tone regions; pick the brightest core pixel).
4. Write the measured numbers (frames, ms, hex, size relative to screen width) as a comment above the implementation.
## Acceptance protocol (per item, mandatory)
Take the reference frame and our Chrome 1280x720 screenshot at the same moment with the proven harness (`work/ability_look_shot.cjs` boilerplate; a ready example is `scratchpad/ours_shots.cjs`, copied here as `polish/ours_shots.cjs`), `ffmpeg ... hstack` into `cmp/<id>_ref_vs_ours.png`, Read it, iterate until shape, colour, size and timing match closely, then commit. GPU gate: Chrome DevTools-free check = run the existing perf probe (`work/probe_*.cjs`) or compare FPS counter (Settings -> Show FPS) before/after on Ascent at Standard resolution; reject a change that costs >0.3 ms/frame average or any new full-screen pass.

## Phases (parallel inside a phase; regions listed to avoid conflicts)
### Phase 2A - gun feel (cheapest, most visible). GPU budget +0.1 ms
| Agent | Items | Code region |
|---|---|---|
| A1 | G01 muzzle flash per class | index.html viewmodel block `vmFire`/`muzzle`/`flTex`/`mLight` (~L4312-4380) and per-weapon wrapper ~L4716 |
| A2 | G02 tracers + G03 shell ejection | `bFx` tracer part (~L3572-3580) + `bfxTick` tracer loop; new shell pool near `vmFire` (conflict risk with A1: A2 owns only new functions `shellFx`/`bfxTracer`, A1 owns `vmFire` body; A1 adds a single call `shellFx()` line which A2 provides) |
| A3 | G09 hit marker variants + G14 camera kick check | `.x-hm` CSS (~L657) + hit handler; kick `rcl` (~L10453) |
### Phase 2B - world feedback. GPU +0.2 ms
| B1 | G04 impacts per surface + bots/allies hit sparks | `BFX` system (~L3507-3640) + material tagging in map material factories (`userData.mat`) |
| B2 | G06 footstep/landing dust (reuses B1 puff pool: start after B1 lands the pool API `bfxPuff(pos, matColor, n)`) | `botStep` (~L9150), player step/land in movement (~L3809) |
| B3 | G10 directional damage indicator + low-health edge | `#dmg` CSS (~L244) + `hurt` caller |
### Phase 2C - spike and round. GPU +0.1 ms (only during the last seconds)
| C1 | G07 glow ramp/bubble + G08 detonation FX + white-out + shake | spike block (~L5009-5030), `fDetonate` + 3 `SFX.boom` call sites (L5580, L11591, L11643); also `work/spike_anim_runtime.js` mirror untouched |
| C2 | Round banner / barrier visual / G17 kill banner timing | `.x-ann` CSS (~L1126, L2214), ACE text (~L4442) |
### Phase 2D - animation (biggest effort, parallel to 2A-2C: touches only animation code). GPU ~0
| D1 | G20 clips: obtain UAL2 (user click-through download from itch), retarget strafe/back/slide/knife/equip into `models/agent_anims.glb` via a new `work/build_*` script | `XUB_ST`, `xUbLoco` (~L4793-4830), agent anim build scripts (not index.html except the map) |
| D2 | Hit-reaction variants by direction, headshot head-snap, death by cause, plant vs defuse posture | `xUbAdd`/`xUbDead` (~L4859-4995), SPIKE PLANT DEFUSE ANIM block (~L31634) |
| D3 | G19 death dissolve + killer-view 2 s | corpse code XDEAD (~L4993) and `xKL` spectate/death flow (~L3736-3790) |
### Phase 2E - environment. GPU +0.3-0.6 ms (measure on M1 Standard)
| E1 | G11 ambient particles per map (Points, 120-200) | per-map setup functions (grep `ascFog`, map `build*`) |
| E2 | G13 vegetation/banner sway shader | vine/leaf materials in map builders (~L6530-6690) + merged material hooks |
| E3 | G12 water caustics, G16 lens flare, G15 emissive halos, lobby DOF | per-map water code; `lobby-bg` CSS |
### Phase 3 (optional) - skin finishers/kill effects (G22), god rays, per-agent cast clips for agents lacking Rocklan donors.

## GPU budget summary (guess, M1 Air, 1x CSS px)
2A +0.1 ms, 2B +0.2, 2C +0.1 (late round only), 2D ~0, 2E +0.3-0.6. Total worst case about +1 ms on a 16.7 ms frame; all instanced/pooled, no new passes, no real-time lights beyond the existing single muzzle light, no bloom/composer.
