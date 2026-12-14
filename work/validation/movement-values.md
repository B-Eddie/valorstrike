# Movement values: real VALORANT vs this game (2026-12-14)

Every number below has a source. Where the source is footage, the clip and the measurement method are given.
The "game" column is the shared motor (`vendor/valorant-feel.js`, mirrored byte for byte in `server/src/motor.cjs`),
measured on a flat, collision-free world at 128 Hz with `node work/bench_jump.cjs` and the small probes in this file.

## Sources

| Tag | Source | What it measures |
|---|---|---|
| STARK | "VALORANT Physics: Explained", Stark, frame counting of recorded gameplay at 240 fps — [doc](https://docs.google.com/document/u/2/d/e/2PACX-1vTsGYzGYiO78fcr_frhhBmzDaMvEqgBRd3b5u7TNzXRAhKflvFOovleWmavebIfFywh3DHppT75xHAk/pub), [post](https://www.reddit.com/r/VALORANT/comments/utc7qf/valorant_physics_derived) | top speeds, acceleration time, friction, jump launch speed, gravity, crouch time, crouch eye drop |
| RIOT2020 | Riot's 2020 weapon data, quoted in `GAME_FEEL.md` | Classic run 5.73 / walk 3.43 m/s (walk = 0.6 × run) |
| CLIP | Streamable `bu7ua2`, practice range, Ascent wall, knife, key overlay, 1280×720, **50 fps**, 23.74 s, 1187 frames — https://streamable.com/bu7ua2 (linked from https://www.reddit.com/r/ValorantCompetitive/comments/i62xwn/how_do_people_peek_like_this/) | air control (this file) |
| PATCH1209 | [Riot patch 12.09](https://playvalorant.com/en-gb/news/game-updates/valorant-patch-notes-12-09/) | airborne speed never above melee speed |

No Riot-published air-control, air-acceleration or gravity number exists. Riot's tech blog posts say nothing about them.
That is why air control is measured from footage here and not copied from another game or from Unreal's defaults.

## How the clip was measured (frame by frame)

1. `ffmpeg` decodes `bu7ua2.mp4` twice into raw frames: a **340 × 340 grey patch at (370, 80)** over the cracked orange
   wall (textured, no overlay), and a **290 × 130 RGB patch at (0, 305)** over the keyboard overlay.
2. `clip_flow.py`: consecutive-frame **2D phase correlation** on the wall patch, with a Hann window and parabolic
   sub-pixel refinement on both axes, gives the image shift per frame (dx to the side, dy up/down).
3. `clip_keys.py`: each key cell (W 70,351 · A 50,373 · S 71,373 · D 91,373 · Space 106,417 in 1280 × 720) is read as
   green-minus-red; a key is "down" above the midpoint of its 5th/95th percentile. Space uses a local median baseline
   (the overlay is translucent). The camera is never turned by the mouse in this clip, so image flow is a function of the
   player's own velocity only.
4. `clip_sim.cjs`: those key states are replayed through the real motor at 50 Hz with knife speed 6.75 m/s, once per
   candidate air acceleration (12 … 120 m/s²), and the motor's per-frame `vx`, `vz` and airborne flag are recorded.
5. `clip_fit.py`: image flow ≈ `a·vx + b·vz + c` (a, b, c free, key lag −2…+3 frames, 5-frame smoothing, frames 5–1074)
   is fitted per candidate. The air acceleration with the smallest error is the measured value.

### Result: air acceleration

| air accel (m/s²) | 12 | 18 | 23.4 | 30 | 36 | **42** | **48** | 51 | 54 | 60 | 80 | 120 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| RMSE, all frames (px) | 5.906 | 4.665 | 3.552 | 2.730 | 2.365 | **2.239** | **2.239** | 2.251 | 2.276 | 2.334 | 2.520 | 2.764 |
| RMSE, airborne frames (px) | 6.229 | 4.871 | 3.648 | 2.867 | 2.511 | **2.364** | **2.364** | 2.380 | 2.411 | 2.480 | 2.667 | 2.924 |
| log-likelihood gap vs best (n = 1070) | 2076 | 1571 | 988 | 425 | 117 | **0** | **0** | 12 | 35 | 89 | 253 | 451 |

**The minimum is flat from 42 to 54 m/s², best at 42–48.** The earlier run on the same clip (`POOLED-2026-12-03.md`,
a different sampling region and overlay map) gave 51 (bootstrap 50 ± 2.4, 5–95 % band 45.6–53.2). Two independent
readings of the same footage agree on the band 42–54 and on 51 being inside the flat bottom.

`airAcceleration = 30` is **425 log-likelihood units worse** than the best fit; it was a guess, not a measurement.
It is reverted to **51** (the pooled footage value, and a point inside this refit's flat bottom, 12 units from best).

### What the clip could not settle

A vertical-flow attempt on the same frames (integrating dy between take-off and landing) gave a jump apex of about
0.27 m against STARK's 1.165 m, so that route is **not reliable** here: the wall is a flat surface at a fixed distance,
so forward motion also moves features vertically (parallax), and the read is confounded. Jump height, airtime and
gravity therefore still rest on STARK's 240 fps frame counting, not on this clip.

## Values side by side

| Value | Real VALORANT | Source | This game | Match |
|---|---|---|---|---|
| Knife top speed | 6.75 m/s | STARK | 6.75 m/s (`knifeSpeed`) | yes |
| Rifle top speed | 5.40 m/s | STARK | 5.40 m/s (weapon calibration) | yes |
| Walk | 0.6 × run (Classic 5.73 → 3.43 m/s) | RIOT2020 | × 0.6: knife 4.05, rifle 3.24 m/s | yes |
| Crouch-walk | 2.5 m/s (0.37 × knife) | STARK | 2.5 m/s knife, 2.0 m/s rifle | yes |
| Time to top speed | 0.288 s (all stances; acceleration scales with the cap) | STARK | 0.289 s (0.472 s crouched) | yes |
| Release stop, rifle | ≈ 84 ms, ≈ 0.20 m | STARK | 85.9 ms, 0.203 m | yes |
| Release stop, knife | ≈ 99 ms | STARK | 101.6 ms, 0.293 m | yes |
| Counter-strafe stop, rifle | ≈ 66 ms | STARK | 70.3 ms | yes |
| Jump launch / gravity | 6.902 m/s / 20.45 m/s² | STARK | same constants | yes |
| Jump apex | 1.1647 m (analytic) | STARK | 1.165 m sampled at 128 Hz | yes |
| Airtime | 0.675 s | STARK | 0.672 s sampled | yes |
| Jump length, rifle (level ground) | 3.645 m (analytic), 3.670 m sampled | STARK + motor | 3.670 m | yes |
| Jump length, knife | 4.556 m (analytic), 4.588 m sampled | STARK + motor | 4.588 m | yes |
| Air speed cap | never above melee speed | PATCH1209 | 6.75 m/s | yes |
| **Air acceleration** | **42–54 m/s² from footage, best 42–48; pooled 51 ± 2.4** | CLIP | **51 m/s²** | yes, inside the band |
| Air steering keeps speed while turning | velocity keeps its magnitude | CLIP (best fit is the keep-speed model) | keeps speed, clamp to the cap | yes |
| 45° air redirect at rifle speed | not directly measured | — | 0.10 s (0.1016 s at 128 Hz) | derived from the fit |
| Curved air strafe (key held while the mouse turns with the velocity) | not directly measured | — | constant-speed arc, 541°/s at rifle speed | derived from the fit |
| Jump from a dead stop, key held after take-off | not measured from footage | — | 0.40 m/s after one step, 2.79 m/s at 50 ms, cap 5.4 m/s at 150 ms, 3.34 m of travel | **unverified** |
| Drift on a strafe jump (knife run, jump, hold A) | not measured from footage | — | 3.91 m sideways, 1.42 m forward over the 0.672 s jump | **unverified** |

## Second clip hunt (2026-12-14, evening) — no clip beats the fit

Goal: narrow the 42–54 m/s² window and answer the three open questions. Five more clips were downloaded and probed.

Hosts that work from this machine: Streamable (direct CDN mp4) and Twitch clips (`yt-dlp`). Hosts that are **blocked**,
so footage from them could not be fetched: youtube.com (every player client: "Sign in to confirm you're not a bot"),
bilibili (HTTP 412), reddit.com and v.redd.it (HTTP 403), Invidious and Piped mirrors (403 / 410 / 502). A YouTube or
Reddit-only clip therefore cannot be used here even when it looks ideal.

| Clip | Source | Duration / resolution | fps | Weapon | Key overlay | Camera | Fit |
|---|---|---|---|---|---|---|---|
| `bu7ua2` | https://streamable.com/bu7ua2 (r/ValorantCompetitive "How do people peek like this?") | 23.74 s, 1280×720 | 50 | knife | yes, bottom-left keyboard + mouse graphic | level, no mouse turn | **42–48 best, flat to 54** (unchanged) |
| `qye7le` | https://streamable.com/qye7le (same thread, "smoother with the mouse") | 16.52 s, 1280×720 | 50 | knife | yes, same layout | **turns with every strafe** | not identifiable — see below |
| `ntmctz` | https://streamable.com/ntmctz (same thread, beginner attempt) | 8.00 s, 1280×720 | **60** | knife / fists | **no** | heavy turn | not usable (no key data, camera moving) |
| shroud wallbang | Twitch clip (VALORANT clips list) | 17.70 s, 852×480 | 30 | Vandal | no (facecam) | spectate | unusable |
| configs | Twitch clip (VALORANT clips list) | 18.10 s, 852×480 | 30 | — | no | settings menu | unusable |

### Why `qye7le` cannot identify the value

It is the only new clip with a key overlay (same layout, cells verified at W 70,351 · A 50,373 · S 71,373 · D 91,373 ·
Space 106,417 in 1280×720). It has 31 Space presses in 826 frames, but **none** of them happens without a movement key
held within ±0.24 s, and the camera yaws while strafing: image flow in a distant patch is **7.57 px/frame median**
against 4.03 px/frame in the near patch, and there is **no frame** where the distant patch is still (< 0.35 px). Camera
rotation and player translation therefore cannot be separated, which is the same reason the 2023 pooled run gave this
kind of clip no weight (`POOLED-2026-12-03.md`).

`ntmctz` is the only 60 fps clip found. It has no key overlay and the camera moves throughout, so the model cannot be
driven from it. Clips from YouTube, Bilibili and Reddit — where most practice-range footage with input overlays lives —
could not be downloaded at all from this machine.

### Outcome

**No new clip beats the existing fit, so the value stays at 51 m/s² and the window stays 42–54 m/s².** No code changed
in this round. To narrow it further, the method needs a clip with (a) a still crosshair, (b) a key overlay, and (c) a
rifle as well as a knife, which needs a working YouTube or Reddit route or a direct file from a movement player.

### The three open questions after this round

| Question | Status | Numbers |
|---|---|---|
| 1. Air acceleration, and does it scale with the speed cap? | **still open**. Knife-only footage gives 42–54 m/s²; **no rifle clip with a still camera and a key overlay exists in the material reachable here**, so the rifle case (≈ 41 if it scales) is untested | game: 51 m/s² |
| 2. Jump from a dead stop: drift with and without a strafe key | **still unmeasured from footage.** Neither usable clip has a jump with no movement key held | game: no key 0 m drift; key held after take-off 0.40 m/s after one 128 Hz step, 2.79 m/s at 50 ms, 5.4 m/s cap at 150 ms, 3.34 m of travel |
| 3. Strafe jump: sideways distance over the airtime | **still unmeasured from footage** (needs a ground track under a still camera) | game: knife run, jump, hold A for the whole jump → 3.91 m sideways, 1.42 m forward, 0.672 s airtime |

## Frame time

`node work/validation/movement/frame_time.cjs` runs 8 s of run / strafe / jump / land / crouch / walk through the motor
and reports the median cost of one movement step. Raw output: `frame_time.json`.

| | before (air accel 30) | after (air accel 51) |
|---|---|---|
| µs per step, 60 Hz | 2.337 | 2.026 |
| µs per step, 128 Hz | 2.538 | 2.120 |
| µs per step, 240 Hz | 2.401 | 2.196 |
| ms of movement work per 60 Hz frame (3 internal substeps) | 0.0070 | 0.0061 |
| ms of movement work per 128 / 240 Hz frame | 0.0025 / 0.0024 | 0.0021 / 0.0022 |

The 30 → 51 change was a constant plus one boolean test that only fires when `airKeepSpeed` is 0 (`?airturn=0`), which
the default never is. The second clip round changed no code, so these numbers still hold. Both builds are the same within run-to-run noise (the after build measured *faster*); no work was
added per frame. This is movement-code time, not a rendered frame — no browser was available in this workspace
(`playwright` is not installed, no Chromium binary), so total frame time was not measured.

## Tests run

| Command | Result |
|---|---|
| `node work/test_feel.js` | 74 movement and accuracy checks passed |
| `node work/test_jump_feel.cjs` | 63 jump-feel checks passed, incl. client/server parity at 30/60/128/144/240 Hz |
| `node work/test_air_override.cjs` | ok (default reverse 0.133 s, `?airturn=0` turn speed 5.33 vs 6.75 m/s) |
| `cd server && node test-air-accel-fit.js` | air acceleration 51 pinned; 45° redirect 0.100/0.100/0.102 s at 40/60/128 Hz |

## Still open

- Jump apex, airtime and gravity rest on STARK's published frame counting. The clip measured here could not confirm them
  vertically; a recording with a moving floor pattern under a fixed pitch, or a Range clip with the height shown, is needed.
- Air acceleration is identified as kept-speed at 42–54 m/s². Whether the real game scales it with the top speed
  (rifle ≈ 41 rather than 51) is still untested; every usable clip so far is knife-only or hides velocity behind mouse motion.
- A jump from a dead stop and the drift of a strafe jump have no footage measurement; their values follow from the fitted
  acceleration and are marked unverified above.
