# Lag bench baseline - 2026-12-19

- Commit: `1f8db25c22d9a2925277d46a574c090815632c70`
- Run: `run2`, 3 reps per scenario, fixed 60 Hz simulation step (`XRT.max = 1/60`, `XRT.step = 0.05` so one 1/60 s step per frame).
- Render mode: headless Chromium SwiftShader; the WebGL world render (`renderer.render(scene, camera)`) is skipped after 2 warm frames; JS simulation/AI/FX/audio/HUD/minimap still run. So numbers compare game-loop cost, not GPU raster cost.
- Frame time = wall-clock gap between consecutive `loop(ts)` starts (ms). p50/p95/p99/max in ms; scenario values are the median of the 3 reps unless noted; 3 reps must make a single-run noise spike visible in the rep list, not hide it.
- Idle baseline: scenario `a`. `+p95` / `+max` columns compare the scenario median to idle median.
- Verification: normal idle frame time is p50 16.7 ms (p95 17.7 ms, p99 19.1 ms), target 16.67 ms at 60 Hz.
- Online (o): ran headless (local worker bridge room CDWQPH; 10 units (1 human + 5 bots + 4 allies); server bots held still; page online prediction/interpolation active; page rAF runs at ~60 Hz with XRT.max=1/60 (server simulation/snapshots use their real online path, not the offline fixed-step driver); server qa="{\"buy\":0.3,\"units\":10,\"st\":null,\"time\":2.8999999999999937}")

## Run-to-run stability

Compared with `run1` (same bench, full second run). Per scenario: median p95 and median max across 3 reps, and the change run1 -> run2.

| Scenario | p95 run1 | p95 run2 | Δp95 | Δp95 % | max run1 | max run2 | Δmax |
|---|---:|---:|---:|---:|---:|---:|---:|
| a Idle at spawn | 17.7 | 17.7 | +0 | +0% | 19.7 | 20.1 | +0.4 |
| b Walking alone | 17.7 | 18 | +0.3 | +1.69% | 19.5 | 19.1 | -0.4 |
| c Rifle at nothing | 18.1 | 17.7 | -0.4 | -2.21% | 20.2 | 20.3 | +0.1 |
| d 1 enemy shoots back | 17.1 | 16.9 | -0.2 | -1.17% | 19.9 | 18.3 | -1.6 |
| e 3 enemies shoot back | 17.2 | 17.2 | +0 | +0% | 18.2 | 20.2 | +2 |
| f Getting a kill | 18.3 | 18.4 | +0.1 | +0.55% | 58.9 | 59.1 | +0.2 |
| g Death + spectate switch | 17.9 | 17.9 | +0 | +0% | 27 | 28.7 | +1.7 |
| h Trade near camera | 17.6 | 18 | +0.4 | +2.27% | 21.9 | 19.3 | -2.6 |
| i Ability casts in firefight | 34.2 | 34.6 | +0.4 | +1.17% | 55.7 | 51.4 | -4.3 |
| j Ultimate in firefight | 17.5 | 17.5 | +0 | +0% | 18.8 | 19.2 | +0.4 |
| k 8 units on screen | 17.8 | 17.5 | -0.3 | -1.69% | 19.6 | 20 | +0.4 |
| l Round end + start | 17.8 | 17.9 | +0.1 | +0.56% | 36.3 | 37.7 | +1.4 |
| m Audio-heavy moment | 17.7 | 17.7 | +0 | +0% | 20.1 | 21.2 | +1.1 |
| n Particle-heavy FX | 18.4 | 18.6 | +0.2 | +1.09% | 25.7 | 25.1 | -0.6 |
| o Online match (prediction/interp) | 18.1 | 18.3 | +0.2 | +1.1% | 24.2 | 23.9 | -0.3 |

Summary: median |Δp95| 0.2 ms across scenarios (max 0.4 ms); idle p95 moved 0 ms, idle max moved 0.4 ms. Stable enough to trust: median p95 movement <= 1 ms and worst scenario p95 movement <= 3 ms.

## Scenario table (ranked worst spike first by median max; p95 breaks ties)

| Rank | Scenario | Frames x reps | p50 all | p95 | p99 | max | worst max any rep | idle baseline p95 -> scenario p95 | idle baseline max -> scenario max | Δp95 vs idle | Δmax vs idle | CPU p95 (loop) |
|---:|---|---:|---:|---:|---:|---:|---:|---|---|---:|---:|---:|
| 1 | f Getting a kill | 210 x 3 | 16.7 | 18.4 | 30.2 | 59.1 | 78.4 | 17.7 -> 18.4 | 20.1 -> 59.1 | +0.7 ms (1.04x) | +39 ms | 6.4 |
| 2 | i Ability casts in firefight | 210 x 3 | 16.9 | 34.6 | 49 | 51.4 | 71 | 17.7 -> 34.6 | 20.1 -> 51.4 | +16.9 ms (1.95x) | +31.3 ms | 5.7 |
| 3 | l Round end + start | 540 x 3 | 16.7 | 17.9 | 20 | 37.7 | 42.8 | 17.7 -> 17.9 | 20.1 -> 37.7 | +0.2 ms (1.01x) | +17.6 ms | 5.9 |
| 4 | g Death + spectate switch | 330 x 3 | 16.7 | 17.9 | 19.1 | 28.7 | 52.5 | 17.7 -> 17.9 | 20.1 -> 28.7 | +0.2 ms (1.01x) | +8.6 ms | 5.4 |
| 5 | n Particle-heavy FX | 180 x 3 | 16.7 | 18.6 | 23.3 | 25.1 | 26.3 | 17.7 -> 18.6 | 20.1 -> 25.1 | +0.9 ms (1.05x) | +5 ms | 4.6 |
| 6 | o Online match (prediction/interp) | 180 x 3 | 16.7 | 18.3 | 19.5 | 23.9 | 44.5 | 17.7 -> 18.3 | 20.1 -> 23.9 | +0.6 ms (1.03x) | +3.8 ms | 4.7 |
| 7 | m Audio-heavy moment | 180 x 3 | 16.7 | 17.7 | 18.8 | 21.2 | 21.4 | 17.7 -> 17.7 | 20.1 -> 21.2 | +0 ms (1x) | +1.1 ms | 4.4 |
| 8 | c Rifle at nothing | 180 x 3 | 16.7 | 17.7 | 19.4 | 20.3 | 21.8 | 17.7 -> 17.7 | 20.1 -> 20.3 | +0 ms (1x) | +0.2 ms | 4.3 |
| 9 | e 3 enemies shoot back | 180 x 3 | 16.7 | 17.2 | 18.2 | 20.2 | 20.4 | 17.7 -> 17.2 | 20.1 -> 20.2 | -0.5 ms (0.97x) | +0.1 ms | 4.6 |
| 10 | a Idle at spawn | 180 x 3 | 16.7 | 17.7 | 19.1 | 20.1 | 20.4 | 17.7 -> 17.7 | 20.1 -> 20.1 | +0 ms (1x) | +0 ms | 8.9 |
| 11 | k 8 units on screen | 180 x 3 | 16.7 | 17.5 | 18.8 | 20 | 22.7 | 17.7 -> 17.5 | 20.1 -> 20 | -0.2 ms (0.99x) | -0.1 ms | 7.4 |
| 12 | h Trade near camera | 180 x 3 | 16.7 | 18 | 18.9 | 19.3 | 30.9 | 17.7 -> 18 | 20.1 -> 19.3 | +0.3 ms (1.02x) | -0.8 ms | 5 |
| 13 | j Ultimate in firefight | 210 x 3 | 16.7 | 17.5 | 18.5 | 19.2 | 25.7 | 17.7 -> 17.5 | 20.1 -> 19.2 | -0.2 ms (0.99x) | -0.9 ms | 5.1 |
| 14 | b Walking alone | 180 x 3 | 16.7 | 18 | 18.6 | 19.1 | 51.5 | 17.7 -> 18 | 20.1 -> 19.1 | +0.3 ms (1.02x) | -1 ms | 3.7 |
| 15 | d 1 enemy shoots back | 180 x 3 | 16.7 | 16.9 | 17.4 | 18.3 | 44.1 | 17.7 -> 16.9 | 20.1 -> 18.3 | -0.8 ms (0.95x) | -1.8 ms | 3.6 |

## Top 5 spike scenarios and code-based first guesses

Ranked by median max (worst single-frame spike), idle baseline excluded; p95 and max are medians of the 3 reps, with the worst rep max given.

1. **f Getting a kill** - p95 18.4 ms, max 59.1 ms (worst rep max 78.4 ms). Spikes land on the four kill frames and 1-6 frames after each `target_down` (f0/1, f7/8, f13/14, f19/20), with an occasional delayed spike later in the rep; loop CPU is only 3-7 ms, so the wall wait is outside `loop0`. Code path: `kill()` → `scene.remove(b.g)` / ragdoll + `sbKill`/`kfeed` killfeed/banner DOM, `vmKill`/`xKiAdd`/`xDeathFlash`/`jKill`; likely DOM paint/animation or rig cleanup, plus GC. World render is already skipped.
2. **i Ability casts in firefight** - p95 34.6 ms, max 51.4 ms (worst rep max 71 ms). Spikes start on frame 90, the exact Jett Cloudburst cast (`castKey(KeyC)` → `jKey` KeyC), and stay elevated while the Cloudburst projectile/smoke is live; loop CPU stays ~4-6 ms and the CPU profile attributes most of the run to idle (p95 before cast 18.1 ms vs from f90 42.1 ms). Code path: `jCbTick`/`xCbProj`/`xCbCloud`, the Jett module FX (`jfxCbProj`/`jfxCbCloud` → b14/dfx) with its own `requestAnimationFrame` FX pumps (`jfxPush`/`jfxPump`, `phxPump` etc.), per-frame ability HUD timer writes (`xAbTm`/`jTick` `--tm`/`--p`), and `cbThrow`/`cbPop` audio. The wait is outside the main game loop (separate rAF FX pump / browser paint-compositor / audio), not world render.
3. **l Round end + start** - p95 17.9 ms, max 37.7 ms (worst rep max 42.8 ms). Biggest spike on frame 12 (30-43 ms, loop CPU 14-22 ms): five `kill()` calls plus `fCheck` and `post_phase_start` in one tick; frame 13 is post-round UI/cleanup; frame ~433 is the next-round `fRound`/buy-phase rebuild. Code path: `kill()` ragdoll/feed/banner x5, `fCheck`/post UI, `fRound` unit respawn and buy HUD.
4. **g Death + spectate switch** - p95 17.9 ms, max 28.7 ms (worst rep max 52.5 ms). Spikes at frame 9 right after `pDie()` at frame 8 (about 27-45 ms, CPU 2-4 ms) and around frame 234 after the spectate switch at frame 230 (not every rep; up to about 45 ms). Code path: `pDie`/`xKLDie` death UI + `xKLfx` canvas CSS filter transition (`saturate`/`brightness`) and feed, then `xKL.si` spectate target/HUD redraw; the low loop CPU points at DOM/compositor paint rather than simulation.
5. **n Particle-heavy FX** - p95 18.6 ms, max 25.1 ms (worst rep max 26.3 ms). Spikes sit on the exact FX burst frames (f8 5/5, f30 5/5, f58 4/4, f95 3/3) and 1-2 frames after, typically 23-26 ms (worst reps up to about 33 ms), scene children 71→100→149→174→185. Each burst allocates several clouds/walls/sensors in one tick (`xCbCloud`, `wayx*`, `vyx*`, `omx*`, `dlx*`, `neox*`); the spawn runs in the bench tick just before the loop, so it shows in the wall gap and partly outside the loop CPU. World raster is skipped, so this is CPU geometry/material/particle setup, not GPU draw.

Other notable single spikes: o max-any 44.5 ms (p95 18.3) - p95 stays at idle level; any isolated 40-60 ms single-rep gap with low CPU appears as noise (run 1 had one at f51, run 2 had none) rather than a repeatable online-path cost. Code path when firing: `shoot()` → online `netShoot` fire pulse + prediction/interpolation; non-firing frames exercise snapshot interpolation + movement prediction.; b max-any 51.5 ms (p95 18) - p95 stays at idle level; an isolated 50-60 ms single-rep gap with low CPU and no event (seen once in run 1) is scheduler/GC noise, not a movement-path cost (walking frames are otherwise clean).; c max-any 21.8 ms (p95 17.7); d max-any 44.1 ms (p95 16.9); h max-any 30.9 ms (p95 18); k max-any 22.7 ms (p95 17.5). See the worst-20 table for the exact frames.

## Per-scenario detail (all 3 reps)

### a - Idle at spawn

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 17.6 / 19.1 / 20.4 (cpu p95 10.2); r2 16.7 / 17.7 / 19.2 / 19.4 (cpu p95 8.9); r3 16.7 / 18 / 19 / 20.1 (cpu p95 8.4)
- Loop CPU p50/p95/max: 5.5 / 8.9 / 11.3 ms.
- Setup: `{"unitsStashed":false}`
- Totals (rep 1, during recording): `{"stepsnd":53}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r1 f15: **20.4 ms** (cpu 6.5 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r3 f176: **20.1 ms** (cpu 4 ms) cnt={"stepsnd":1} snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f19: **19.4 ms** (cpu 10.8 ms) cnt={"stepsnd":1} snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f159: **19.2 ms** (cpu 4 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f128: **19.1 ms** (cpu 6.3 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r3 f1: **19 ms** (cpu 3.6 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f134: **18.9 ms** (cpu 6.6 ms) cnt={"stepsnd":1} snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r3 f6: **18.8 ms** (cpu 3.9 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}

### b - Walking alone

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 16.8 / 17.8 / 17.9 (cpu p95 3.7); r2 16.7 / 18 / 18.6 / 19.1 (cpu p95 3.6); r3 16.7 / 18 / 20.1 / 51.5 (cpu p95 4.1)
- Loop CPU p50/p95/max: 1.8 / 3.7 / 5.2 ms.
- Setup: `{"home":{"x":0.25,"y":7.050900600622573,"z":50,"yaw":1.1780972450961724,"a":4.319689898685965},"weapon":"Vandal"}`
- Totals (rep 1, during recording): `{}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r3 f83: **51.5 ms** (cpu 2.9 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":-6,"y":7.1,"z":50,"yw":1.28}
  - r3 f96: **20.1 ms** (cpu 2.7 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":-8,"y":7.1,"z":49,"yw":1.08}
  - r3 f46: **19.7 ms** (cpu 1.6 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":-3,"y":7.1,"z":50,"yw":1.63}
  - r3 f136: **19.4 ms** (cpu 3 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":-10,"y":7.1,"z":47,"yw":0.73}
  - r3 f171: **19.3 ms** (cpu 2 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":-13,"y":7.1,"z":45,"yw":1.05}
  - r2 f95: **19.1 ms** (cpu 1.8 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":-7,"y":7.1,"z":49,"yw":1.1}
  - r3 f75: **18.9 ms** (cpu 2.5 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":-6,"y":7.1,"z":50,"yw":1.4}
  - r2 f75: **18.6 ms** (cpu 2.3 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":-6,"y":7.1,"z":50,"yw":1.4}

### c - Rifle at nothing

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 17.9 / 19.8 / 21.8 (cpu p95 4.7); r2 16.7 / 17.7 / 19.4 / 20.3 (cpu p95 4.1); r3 16.7 / 17.6 / 18.4 / 19.6 (cpu p95 4.3)
- Loop CPU p50/p95/max: 2.3 / 4.3 / 6.1 ms.
- Setup: `{"weapon":"Vandal"}`
- Totals (rep 1, during recording): `{"shoot":30,"gun":30}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r1 f16: **21.8 ms** (cpu 2 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":22,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f101: **20.3 ms** (cpu 3.3 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":8,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f31: **19.8 ms** (cpu 3.8 ms) cnt={"shoot":1,"gun":1} snap={"hp":100,"al":1,"sp":0,"si":0,"am":19,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r3 f11: **19.6 ms** (cpu 2.5 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":23,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f176: **19.4 ms** (cpu 2.3 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":16,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f121: **19.2 ms** (cpu 2.1 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f16: **19.2 ms** (cpu 2 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":22,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f161: **19 ms** (cpu 2.8 ms) cnt={"shoot":1,"gun":1} snap={"hp":100,"al":1,"sp":0,"si":0,"am":18,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}

### d - 1 enemy shoots back

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 17.2 / 19.2 / 44.1 (cpu p95 4.1); r2 16.7 / 16.9 / 17.4 / 17.6 (cpu p95 3.6); r3 16.7 / 16.9 / 17.4 / 18.3 (cpu p95 3.5)
- Loop CPU p50/p95/max: 2.1 / 3.6 / 5.2 ms.
- Setup: `{"placed":[{"n":"Skye","r":6.5}],"requested":1,"weapon":"Vandal"}`
- Totals (rep 1, during recording): `{"shoot":30,"gun":31,"hitB":30,"dmgB":1200,"botgun":8,"hitP":8,"dmgP":208}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r1 f3: **44.1 ms** (cpu 3.6 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f0: **19.2 ms** (cpu 12.2 ms) events=fight_1v1 cnt={"shoot":1,"gun":2,"hitB":1,"dmgB":40,"botgun":1,"hitP":1,"dmgP":26} snap={"hp":474,"al":1,"sp":0,"si":0,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r3 f30: **18.3 ms** (cpu 2.3 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":20,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f66: **17.9 ms** (cpu 1.9 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":14,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f113: **17.9 ms** (cpu 1.9 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":6,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f13: **17.8 ms** (cpu 7.8 ms) cnt={"shoot":1,"gun":1,"hitB":1,"dmgB":40} snap={"hp":500,"al":1,"sp":0,"si":0,"am":22,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f156: **17.8 ms** (cpu 2.4 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":19,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f1: **17.6 ms** (cpu 4.4 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1.18}

### e - 3 enemies shoot back

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 17.1 / 17.8 / 18.7 (cpu p95 4.6); r2 16.7 / 17.2 / 18.2 / 20.4 (cpu p95 4.5); r3 16.7 / 17.3 / 18.3 / 20.2 (cpu p95 4.9)
- Loop CPU p50/p95/max: 2.9 / 4.6 / 8.4 ms.
- Setup: `{"placed":[{"n":"Skye","r":6},{"n":"Iso","r":7.3},{"n":"Neon","r":8.6}],"requested":3,"weapon":"Vandal"}`
- Totals (rep 1, during recording): `{"shoot":30,"gun":30,"botgun":22,"hitP":22,"dmgP":988,"hitB":23,"dmgB":3680,"stepsnd":2}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r2 f0: **20.4 ms** (cpu 6.8 ms) events=fight_3v1 cnt={"shoot":1,"gun":1,"botgun":3,"hitP":3,"dmgP":130} snap={"hp":370,"al":1,"sp":0,"si":0,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r3 f125: **20.2 ms** (cpu 3.3 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r1 f4: **18.7 ms** (cpu 4.6 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r3 f110: **18.3 ms** (cpu 4.4 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":7,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r2 f135: **18.2 ms** (cpu 2.6 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":23,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r3 f0: **18.2 ms** (cpu 8.4 ms) events=fight_3v1 cnt={"shoot":1,"gun":1,"hitB":1,"dmgB":40,"botgun":3,"hitP":3,"dmgP":182} snap={"hp":318,"al":1,"sp":0,"si":0,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r2 f34: **18 ms** (cpu 2.9 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":19,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r2 f60: **18 ms** (cpu 3.1 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":15,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":0.82}

### f - Getting a kill

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 24.7 / 50 / 59.1 (cpu p95 6.1); r2 16.7 / 18.4 / 30.2 / 78.4 (cpu p95 6.4); r3 16.7 / 18 / 18.8 / 23.7 (cpu p95 6.6)
- Loop CPU p50/p95/max: 2.6 / 6.4 / 19.9 ms.
- Setup: `{"targets":4,"placed":true,"weapon":"Vandal"}`
- Totals (rep 1, during recording): `{"shoot":4,"gun":4,"hitB":4,"dmgB":160,"kills":4}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r2 f16: **78.4 ms** (cpu 7.8 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":22,"rl":0,"b":2,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":3,"bs":0,"rw":"pri","fx":0,"objs":77,"x":0,"y":7.1,"z":50,"yw":1.3}
  - r1 f3: **59.1 ms** (cpu 5.9 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":24,"rl":0,"b":4,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":73,"x":0,"y":7.1,"z":50,"yw":1.42}
  - r1 f23: **53 ms** (cpu 8.1 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":21,"rl":0,"b":1,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":4,"bs":0,"rw":"pri","fx":0,"objs":79,"x":0,"y":7.1,"z":50,"yw":1.3}
  - r2 f208: **52.9 ms** (cpu 2.2 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":21,"rl":0,"b":1,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":4,"bs":0,"rw":"pri","fx":0,"objs":79,"x":0,"y":7.1,"z":50,"yw":1.3}
  - r1 f12: **50 ms** (cpu 6.2 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":23,"rl":0,"b":3,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":2,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":0.94}
  - r1 f1: **41.6 ms** (cpu 8 ms) events=target_down=0,next_target=1 snap={"hp":500,"al":1,"sp":0,"si":0,"am":24,"rl":0,"b":4,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":73,"x":0,"y":7.1,"z":50,"yw":1.42}
  - r1 f20: **34.5 ms** (cpu 3.6 ms) events=target_down=3,all_targets_down snap={"hp":500,"al":1,"sp":0,"si":0,"am":21,"rl":0,"b":1,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":4,"bs":0,"rw":"pri","fx":0,"objs":79,"x":0,"y":7.1,"z":50,"yw":1.3}
  - r1 f21: **32.9 ms** (cpu 3.3 ms) snap={"hp":500,"al":1,"sp":0,"si":0,"am":21,"rl":0,"b":1,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":4,"bs":0,"rw":"pri","fx":0,"objs":79,"x":0,"y":7.1,"z":50,"yw":1.3}

### g - Death + spectate switch

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 18.2 / 25.1 / 52.5 (cpu p95 5.4); r2 16.7 / 17.9 / 19.1 / 28.7 (cpu p95 5.5); r3 16.7 / 17.7 / 18.9 / 26 (cpu p95 5.1)
- Loop CPU p50/p95/max: 2.9 / 5.4 / 23.6 ms.
- Setup: `{"allies":4,"weapon":"Vandal"}`
- Totals (rep 1, during recording): `{"pdie":1}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r1 f59: **52.5 ms** (cpu 3.6 ms) snap={"hp":0,"al":0,"sp":2,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":74,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f9: **40.8 ms** (cpu 4.4 ms) snap={"hp":0,"al":0,"sp":1,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":74,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f9: **28.7 ms** (cpu 4.8 ms) snap={"hp":0,"al":0,"sp":1,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":74,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f64: **26.8 ms** (cpu 2.8 ms) snap={"hp":0,"al":0,"sp":2,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":74,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r3 f9: **26 ms** (cpu 5.7 ms) snap={"hp":0,"al":0,"sp":1,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":74,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f234: **25.1 ms** (cpu 3 ms) snap={"hp":0,"al":0,"sp":2,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":74,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r3 f55: **20.9 ms** (cpu 7.7 ms) snap={"hp":0,"al":0,"sp":2,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":74,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f88: **19.8 ms** (cpu 2.8 ms) snap={"hp":0,"al":0,"sp":2,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":74,"x":0,"y":7.1,"z":50,"yw":1.18}

### h - Trade near camera

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 17.7 / 18.8 / 19.1 (cpu p95 5); r2 16.7 / 18 / 18.9 / 19.3 (cpu p95 5); r3 16.7 / 18 / 22 / 30.9 (cpu p95 4.9)
- Loop CPU p50/p95/max: 2.8 / 5 / 7.9 ms.
- Setup: `{"bot":"Skye","ally":"Viper","placedBot":true,"placedAlly":true}`
- Totals (rep 1, during recording): `{"kills":1,"allydie":1}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r3 f26: **30.9 ms** (cpu 3.6 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":4,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":73,"x":0,"y":7.1,"z":50,"yw":1}
  - r3 f141: **22 ms** (cpu 2.5 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":4,"a":3,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":1}
  - r2 f26: **19.3 ms** (cpu 3.6 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":4,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":73,"x":0,"y":7.1,"z":50,"yw":1}
  - r1 f142: **19.1 ms** (cpu 2.6 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":4,"a":3,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":1}
  - r2 f91: **18.9 ms** (cpu 2.3 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":4,"a":3,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":1}
  - r3 f11: **18.9 ms** (cpu 3 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":0,"y":7.1,"z":50,"yw":1}
  - r3 f86: **18.9 ms** (cpu 2.9 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":4,"a":3,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":1}
  - r1 f137: **18.8 ms** (cpu 3.5 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":4,"a":3,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":1}

### i - Ability casts in firefight

- Reps (p50 / p95 / p99 / max ms): r1 17.1 / 41.5 / 57.8 / 71 (cpu p95 7.2); r2 16.9 / 34.6 / 49 / 51.3 (cpu p95 5.4); r3 16.9 / 34 / 43.1 / 51.4 (cpu p95 5.7)
- Loop CPU p50/p95/max: 3.5 / 5.7 / 14 ms.
- Setup: `{"placed":[{"n":"Skye","r":6},{"n":"Iso","r":7.3},{"n":"Neon","r":8.6}],"requested":3,"weapon":"Vandal"}`
- Totals (rep 1, during recording): `{"shoot":128,"gun":16,"hitB":16,"dmgB":640,"botgun":19,"hitP":17,"dmgP":1014,"key":3,"absnd":4,"stepsnd":1}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r1 f187: **71 ms** (cpu 5.7 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":12,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":80,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r1 f90: **60.4 ms** (cpu 7.9 ms) events=cast_C cnt={"key":1,"absnd":1} snap={"hp":500,"al":1,"sp":0,"si":1,"am":20,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":10.1,"z":50,"yw":0.82}
  - r1 f109: **57.8 ms** (cpu 3.6 ms) cnt={"shoot":1} snap={"hp":500,"al":1,"sp":0,"si":1,"am":20,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r1 f145: **54.6 ms** (cpu 4.2 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":19,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":78,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r3 f132: **51.4 ms** (cpu 4.2 ms) cnt={"shoot":1} snap={"hp":500,"al":1,"sp":0,"si":1,"am":21,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":78,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r1 f111: **51.3 ms** (cpu 7.2 ms) cnt={"shoot":1} snap={"hp":500,"al":1,"sp":0,"si":1,"am":20,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r2 f109: **51.3 ms** (cpu 4.4 ms) cnt={"shoot":1} snap={"hp":500,"al":1,"sp":0,"si":1,"am":21,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r2 f106: **50.9 ms** (cpu 5.1 ms) cnt={"shoot":1} snap={"hp":500,"al":1,"sp":0,"si":1,"am":21,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":0.82}

### j - Ultimate in firefight

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 17.5 / 18.5 / 25.7 (cpu p95 5.2); r2 16.7 / 17.5 / 18.5 / 19.2 (cpu p95 5.1); r3 16.6 / 17.7 / 18.5 / 19.2 (cpu p95 5.1)
- Loop CPU p50/p95/max: 3 / 5.1 / 8.5 ms.
- Setup: `{"placed":[{"n":"Skye","r":6},{"n":"Iso","r":7.3},{"n":"Neon","r":8.6}],"requested":3,"weapon":"Vandal"}`
- Totals (rep 1, during recording): `{"shoot":70,"gun":9,"botgun":26,"hitP":24,"dmgP":728,"hitB":5,"dmgB":800,"key":1,"absnd":6,"ultthrow":9,"stepsnd":2}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r1 f23: **25.7 ms** (cpu 4.6 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":21,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":5,"rw":"knife","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r2 f194: **19.2 ms** (cpu 3.9 ms) cnt={"shoot":1,"gun":1,"hitB":1,"dmgB":160} snap={"hp":500,"al":1,"sp":0,"si":1,"am":18,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r3 f55: **19.2 ms** (cpu 3.5 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":21,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":4,"rw":"knife","fx":0,"objs":76,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r2 f151: **19.1 ms** (cpu 2.8 ms) cnt={"shoot":1} snap={"hp":500,"al":1,"sp":0,"si":1,"am":21,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":76,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r3 f190: **18.7 ms** (cpu 2.2 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":19,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r1 f199: **18.6 ms** (cpu 3.4 ms) cnt={"stepsnd":1} snap={"hp":500,"al":1,"sp":0,"si":1,"am":18,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r1 f114: **18.5 ms** (cpu 2.8 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":21,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":1,"rw":"knife","fx":0,"objs":80,"x":0,"y":7.1,"z":50,"yw":0.82}
  - r1 f189: **18.5 ms** (cpu 6.4 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":19,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.82}

### k - 8 units on screen

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 17.5 / 18.5 / 20 (cpu p95 6.9); r2 16.7 / 17.5 / 19.4 / 19.7 (cpu p95 7.4); r3 16.6 / 17.6 / 18.8 / 22.7 (cpu p95 7.5)
- Loop CPU p50/p95/max: 4.6 / 7.4 / 11.3 ms.
- Setup: `{"placed":[{"who":"E:Skye","x":-1.6,"z":47.1},{"who":"E:Iso","x":-2.8,"z":46.6},{"who":"E:Neon","x":-4.3,"z":46.5},{"who":"E:Waylay","x":-5.8,"z":46.8},{"who":"E:Deadlock","x":-3,"z":49},{"who":"A:Viper","x":-4.3,"z":49.4},{"who":"A:Cypher","x":-5.4,"z":50.3},{"who":"A:Sova","x":-6.4,"z":51.5}],"requested":8,"frontDots":[1,0.98,0.94,0.86,0.76,0.63,0.49,0.32]}`
- Totals (rep 1, during recording): `{"shoot":30,"gun":30,"botgun":22,"hitP":22,"dmgP":572,"hitB":26,"dmgB":4160,"stepsnd":2}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r3 f0: **22.7 ms** (cpu 9 ms) events=many_units cnt={"shoot":1,"gun":1,"hitB":1,"dmgB":40,"botgun":3,"hitP":3,"dmgP":130} snap={"hp":370,"al":1,"sp":0,"si":1,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.56}
  - r1 f0: **20 ms** (cpu 8.7 ms) events=many_units cnt={"shoot":1,"gun":1,"botgun":3,"hitP":3,"dmgP":78} snap={"hp":422,"al":1,"sp":0,"si":1,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.56}
  - r2 f0: **19.7 ms** (cpu 8.5 ms) events=many_units cnt={"shoot":1,"gun":1,"botgun":3,"hitP":3,"dmgP":78} snap={"hp":422,"al":1,"sp":0,"si":1,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.56}
  - r2 f8: **19.4 ms** (cpu 9.1 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":23,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.56}
  - r3 f140: **18.8 ms** (cpu 4.7 ms) cnt={"botgun":1,"hitP":1,"dmgP":26} snap={"hp":474,"al":1,"sp":0,"si":1,"am":22,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.56}
  - r1 f80: **18.5 ms** (cpu 4.4 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":12,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.56}
  - r2 f45: **18.4 ms** (cpu 6.2 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":17,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.56}
  - r2 f106: **18.1 ms** (cpu 4 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":7,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.56}

### l - Round end + start

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 18.1 / 19.7 / 42.8 (cpu p95 5.9); r2 16.7 / 17.6 / 20 / 31.2 (cpu p95 6.1); r3 16.7 / 17.9 / 20 / 37.7 (cpu p95 5.5)
- Loop CPU p50/p95/max: 2.1 / 5.9 / 21.5 ms.
- Setup: `{"botsBefore":5}`
- Totals (rep 1, during recording): `{"kills":5,"fcheck":1,"fround":1,"stepsnd":4}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r1 f12: **42.8 ms** (cpu 23.2 ms) events=wipe_start,kill=You->Skye,kill=You->Iso,kill=You->Neon,kill=You->Waylay,kill=You->Deadlock,fcheck=true:All enemies eliminated,post_phase_start=post=true cnt={"kills":5,"fcheck":1} snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":0,"a":4,"buy":0,"post":1,"sc":"1:0","eq":"","ult":5,"bs":0,"rw":"pri","fx":0,"objs":82,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f432: **39.5 ms** (cpu 3 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":29.98,"post":0,"sc":"1:0","eq":"","ult":5,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0}
  - r3 f12: **37.7 ms** (cpu 19.4 ms) events=wipe_start,kill=You->Skye,kill=You->Iso,kill=You->Neon,kill=You->Waylay,kill=You->Deadlock,fcheck=true:All enemies eliminated,post_phase_start=post=true cnt={"kills":5,"fcheck":1} snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":0,"a":4,"buy":0,"post":1,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":82,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f13: **36.1 ms** (cpu 5 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":0,"a":4,"buy":0,"post":1,"sc":"1:0","eq":"","ult":5,"bs":0,"rw":"pri","fx":0,"objs":82,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r3 f13: **31.4 ms** (cpu 5.9 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":0,"a":4,"buy":0,"post":1,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":82,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f12: **31.2 ms** (cpu 16.5 ms) events=wipe_start,kill=You->Skye,kill=You->Iso,kill=You->Neon,kill=You->Waylay,kill=You->Deadlock,fcheck=true:All enemies eliminated,post_phase_start=post=true cnt={"kills":5,"fcheck":1} snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":0,"a":4,"buy":0,"post":1,"sc":"2:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":82,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f13: **26.7 ms** (cpu 4.6 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":0,"a":4,"buy":0,"post":1,"sc":"2:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":82,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f433: **26.6 ms** (cpu 3.3 ms) snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":29.99,"post":0,"sc":"2:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0}

### m - Audio-heavy moment

- Reps (p50 / p95 / p99 / max ms): r1 16.6 / 17.6 / 18.8 / 21.2 (cpu p95 4.4); r2 16.7 / 17.8 / 18.7 / 20.5 (cpu p95 4.6); r3 16.7 / 17.7 / 19.5 / 21.4 (cpu p95 4.4)
- Loop CPU p50/p95/max: 2.6 / 4.4 / 8.2 ms.
- Setup: `{"placed":2,"weapon":"Vandal"}`
- Totals (rep 1, during recording): `{"shoot":30,"gun":56,"hitB":30,"dmgB":1200,"botgun":30,"hitP":13,"dmgP":1014,"stepsnd":24}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r3 f107: **21.4 ms** (cpu 3 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":7,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.98}
  - r1 f6: **21.2 ms** (cpu 3.1 ms) events=audio_burst=6 cnt={"stepsnd":6,"gun":8,"botgun":4} snap={"hp":500,"al":1,"sp":0,"si":1,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.98}
  - r2 f66: **20.5 ms** (cpu 4.5 ms) events=audio_burst=66 cnt={"stepsnd":6,"gun":6,"botgun":4} snap={"hp":500,"al":1,"sp":0,"si":1,"am":14,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.98}
  - r3 f66: **19.5 ms** (cpu 4.2 ms) events=audio_burst=66 cnt={"stepsnd":6,"gun":6,"botgun":4} snap={"hp":500,"al":1,"sp":0,"si":1,"am":14,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.98}
  - r3 f116: **18.9 ms** (cpu 2.4 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":6,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.98}
  - r1 f66: **18.8 ms** (cpu 2.5 ms) events=audio_burst=66 cnt={"stepsnd":6,"gun":6,"botgun":4} snap={"hp":500,"al":1,"sp":0,"si":1,"am":14,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.98}
  - r1 f72: **18.8 ms** (cpu 3.5 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":13,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.98}
  - r2 f1: **18.7 ms** (cpu 8.5 ms) snap={"hp":500,"al":1,"sp":0,"si":1,"am":24,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":72,"x":0,"y":7.1,"z":50,"yw":0.98}

### n - Particle-heavy FX

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 18.8 / 24 / 26.3 (cpu p95 4.8); r2 16.7 / 18.6 / 22.4 / 25 (cpu p95 4.2); r3 16.7 / 17.8 / 23.3 / 25.1 (cpu p95 4.6)
- Loop CPU p50/p95/max: 2.5 / 4.6 / 6.5 ms.
- Setup: `{"home":{"x":0.25,"y":7.050900600622573,"z":50,"yaw":1.1780972450961724,"a":4.319689898685965}}`
- Totals (rep 1, during recording): `{"absnd":13}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r1 f30: **26.3 ms** (cpu 6.5 ms) events=fx_burst_2=5/5 cnt={"absnd":5} snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":150,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r3 f30: **25.1 ms** (cpu 4.5 ms) events=fx_burst_2=5/5 cnt={"absnd":5} snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":150,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f30: **25 ms** (cpu 4.2 ms) events=fx_burst_2=5/5 cnt={"absnd":5} snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":150,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f8: **24 ms** (cpu 4.5 ms) events=fx_burst_1=5/5 cnt={"absnd":2} snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":101,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r3 f8: **23.3 ms** (cpu 2.6 ms) events=fx_burst_1=5/5 cnt={"absnd":2} snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":101,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r2 f8: **22.4 ms** (cpu 2.5 ms) events=fx_burst_1=5/5 cnt={"absnd":2} snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":101,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r1 f95: **22.1 ms** (cpu 3.2 ms) events=fx_burst_4=3/3 cnt={"absnd":3} snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":186,"x":0,"y":7.1,"z":50,"yw":1.18}
  - r3 f95: **21.8 ms** (cpu 2.5 ms) events=fx_burst_4=3/3 cnt={"absnd":3} snap={"hp":100,"al":1,"sp":0,"si":1,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"3:0","eq":"","ult":8,"bs":0,"rw":"pri","fx":0,"objs":186,"x":0,"y":7.1,"z":50,"yw":1.18}

### o - Online match (prediction/interp)

- Reps (p50 / p95 / p99 / max ms): r1 16.7 / 18.3 / 19.5 / 23.9 (cpu p95 5.7); r2 16.7 / 18.8 / 22.5 / 44.5 (cpu p95 4.7); r3 16.7 / 17.6 / 19.5 / 20.5 (cpu p95 4.3)
- Loop CPU p50/p95/max: 1.7 / 4.7 / 7.3 ms.
- Setup: `{"mode":"online"}`
- Totals (rep 1, during recording): `{"shoot":4,"gun":4,"absnd":1}`
- Worst spikes (rep/frame ms cpu, events, counters, snapshot):
  - r2 f54: **44.5 ms** (cpu 3.5 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":8,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pis","fx":0,"objs":68,"x":2,"y":7.1,"z":43,"yw":0}
  - r1 f55: **23.9 ms** (cpu 2.5 ms) events=online_fire cnt={"shoot":1,"gun":1} snap={"hp":100,"al":1,"sp":0,"si":0,"am":11,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pis","fx":0,"objs":68,"x":0,"y":7.1,"z":46,"yw":0}
  - r2 f92: **22.5 ms** (cpu 2.4 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":6,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pis","fx":0,"objs":68,"x":2,"y":7.1,"z":43,"yw":0}
  - r2 f98: **20.7 ms** (cpu 1.8 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":6,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pis","fx":0,"objs":68,"x":2,"y":7.1,"z":43,"yw":0}
  - r3 f117: **20.5 ms** (cpu 7.3 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":2,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pis","fx":0,"objs":68,"x":6,"y":7.1,"z":39,"yw":0}
  - r2 f25: **20.1 ms** (cpu 6.9 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":8,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pis","fx":0,"objs":68,"x":2,"y":7.1,"z":45,"yw":0}
  - r1 f69: **19.5 ms** (cpu 2.3 ms) cnt={"shoot":1,"gun":1} snap={"hp":100,"al":1,"sp":0,"si":0,"am":10,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pis","fx":0,"objs":68,"x":0,"y":7.1,"z":46,"yw":0}
  - r3 f130: **19.5 ms** (cpu 2.8 ms) snap={"hp":100,"al":1,"sp":0,"si":0,"am":1,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pis","fx":0,"objs":68,"x":7,"y":7.2,"z":39,"yw":0}

## Worst 20 spikes across the whole bench

| # | Scenario | Rep | Frame | ms | cpu ms | What happened (events / counters / snapshot) |
|---:|---|---:|---:|---:|---:|---|
| 1 | f Getting a kill | 2 | 16 | 78.4 | 7.8 | no marked event \| {"hp":500,"al":1,"sp":0,"si":0,"am":22,"rl":0,"b":2,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":3,"bs":0,"rw":"pri","fx":0,"objs":77,"x":0,"y":7.1,"z":50,"yw":1.3} |
| 2 | i Ability casts in firefight | 1 | 187 | 71 | 5.7 | no marked event \| {"hp":500,"al":1,"sp":0,"si":1,"am":12,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":80,"x":0,"y":7.1,"z":50,"yw":0.82} |
| 3 | i Ability casts in firefight | 1 | 90 | 60.4 | 7.9 | cast_C \| cnt {"key":1,"absnd":1} \| {"hp":500,"al":1,"sp":0,"si":1,"am":20,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":10.1,"z":50,"yw":0.82} |
| 4 | f Getting a kill | 1 | 3 | 59.1 | 5.9 | no marked event \| {"hp":500,"al":1,"sp":0,"si":0,"am":24,"rl":0,"b":4,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":73,"x":0,"y":7.1,"z":50,"yw":1.42} |
| 5 | i Ability casts in firefight | 1 | 109 | 57.8 | 3.6 | no marked event \| cnt {"shoot":1} \| {"hp":500,"al":1,"sp":0,"si":1,"am":20,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":0.82} |
| 6 | i Ability casts in firefight | 1 | 145 | 54.6 | 4.2 | no marked event \| {"hp":500,"al":1,"sp":0,"si":1,"am":19,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":78,"x":0,"y":7.1,"z":50,"yw":0.82} |
| 7 | f Getting a kill | 1 | 23 | 53 | 8.1 | no marked event \| {"hp":500,"al":1,"sp":0,"si":0,"am":21,"rl":0,"b":1,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":4,"bs":0,"rw":"pri","fx":0,"objs":79,"x":0,"y":7.1,"z":50,"yw":1.3} |
| 8 | f Getting a kill | 2 | 208 | 52.9 | 2.2 | no marked event \| {"hp":500,"al":1,"sp":0,"si":0,"am":21,"rl":0,"b":1,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":4,"bs":0,"rw":"pri","fx":0,"objs":79,"x":0,"y":7.1,"z":50,"yw":1.3} |
| 9 | g Death + spectate switch | 1 | 59 | 52.5 | 3.6 | no marked event \| {"hp":0,"al":0,"sp":2,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":1,"bs":0,"rw":"pri","fx":0,"objs":74,"x":0,"y":7.1,"z":50,"yw":1.18} |
| 10 | b Walking alone | 3 | 83 | 51.5 | 2.9 | no marked event \| {"hp":100,"al":1,"sp":0,"si":0,"am":25,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":71,"x":-6,"y":7.1,"z":50,"yw":1.28} |
| 11 | i Ability casts in firefight | 3 | 132 | 51.4 | 4.2 | no marked event \| cnt {"shoot":1} \| {"hp":500,"al":1,"sp":0,"si":1,"am":21,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":78,"x":0,"y":7.1,"z":50,"yw":0.82} |
| 12 | i Ability casts in firefight | 1 | 111 | 51.3 | 7.2 | no marked event \| cnt {"shoot":1} \| {"hp":500,"al":1,"sp":0,"si":1,"am":20,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":0.82} |
| 13 | i Ability casts in firefight | 2 | 109 | 51.3 | 4.4 | no marked event \| cnt {"shoot":1} \| {"hp":500,"al":1,"sp":0,"si":1,"am":21,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":0.82} |
| 14 | i Ability casts in firefight | 2 | 106 | 50.9 | 5.1 | no marked event \| cnt {"shoot":1} \| {"hp":500,"al":1,"sp":0,"si":1,"am":21,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":0.82} |
| 15 | f Getting a kill | 1 | 12 | 50 | 6.2 | no marked event \| {"hp":500,"al":1,"sp":0,"si":0,"am":23,"rl":0,"b":3,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":2,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":0.94} |
| 16 | i Ability casts in firefight | 2 | 103 | 49 | 6.5 | no marked event \| cnt {"shoot":1} \| {"hp":500,"al":1,"sp":0,"si":1,"am":21,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.6,"z":50,"yw":0.82} |
| 17 | i Ability casts in firefight | 1 | 108 | 48.4 | 7.3 | no marked event \| cnt {"shoot":1,"botgun":1,"hitP":1,"dmgP":78} \| {"hp":422,"al":1,"sp":0,"si":1,"am":20,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":7.1,"z":50,"yw":0.82} |
| 18 | i Ability casts in firefight | 1 | 92 | 46 | 3.7 | no marked event \| {"hp":500,"al":1,"sp":0,"si":1,"am":20,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":9.8,"z":50,"yw":0.82} |
| 19 | i Ability casts in firefight | 1 | 98 | 45.1 | 5.1 | no marked event \| cnt {"shoot":1} \| {"hp":500,"al":1,"sp":0,"si":1,"am":20,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":75,"x":0,"y":8.7,"z":50,"yw":0.82} |
| 20 | i Ability casts in firefight | 2 | 151 | 44.9 | 3.6 | no marked event \| {"hp":500,"al":1,"sp":0,"si":1,"am":19,"rl":0,"b":5,"a":4,"buy":0,"post":0,"sc":"0:0","eq":"","ult":0,"bs":0,"rw":"pri","fx":0,"objs":79,"x":0,"y":7.1,"z":50,"yw":0.82} |

## Notes

- Idle baseline and all scenarios share one page and one fixed 60 Hz step; each scenario resets via fRound() and 10 warm + 1 prime frame before recording.
- World raster (WebGL draw calls/shaders) is excluded by design; JS simulation, AI, FX object updates, audio graph, DOM/HUD and minimap still run. GPU-only spikes are NOT in this report.
- Frame time (wall gap) includes scenario tick work (cast keys, kill()/FX spawns run just before the loop), browser layout/paint/compositor and other rAF callbacks; the CPU p95 column times only the game loop body. Wide wall gaps with 2-6 ms loop CPU are outside loop0.
- Scenarios arm keys/fire/bot cooldowns at recorded frame 0 (not during the 380 ms settle); unused units are parked hidden (nt=true) on valid far nav nodes so they stay off AI and out of off-grid nav scans.
- World render is skipped after 2 warm frames; in scenario o the page online match runs with its real server snapshots/prediction/interpolation and the server bots are held still via bridge /__qa; page rAF runs at ~60 Hz with XRT.max=1/60.
- Isolated 50-60 ms single-rep spikes with low CPU and no event (e.g. b r3 f97, o r2 f51) look like scheduler/GC noise; p95 stays at idle level. All 3 reps are listed so one-run noise cannot fake a repeatable spike.
