# valorstrike: paused tasks (7 Dec 2026, 17:02)

Everything committed is on origin/main (last d7d6f39b). The stopped agents' unfinished edits are still
UNCOMMITTED in the working tree (see changed-files.txt); a copy of that diff is uncommitted-*.patch.
Apply it again with `git apply <patch>` if the tree ever loses it. Nothing in it is verified.

General rules: never run work/install_valorant.py (overwrites hand edits in index.html); every index.html
edit has a mirror in a work/*_runtime.js file (tests compare them); before committing index.html or assets:
`python3 work/refresh_vsv.py && node work/test_asset_versions.cjs`; Mac has 8 GB: run at most 2 node/Chrome
jobs at once, Blender bakes one at a time.

## 1. Map collision vs visuals ("hitboxes")
State: agent was about to write the scan tool. Uncommitted: server/tools/map-render-walls.mjs,
work/build_foliage_exclude.py (collision exclusion of foliage/thin props; review the diff before keeping).
Next: write server/tools/map-hitbox-compare.mjs: from playable nav nodes cast horizontal rays (heights
0.3/1.0/1.6 m, 16 directions) against render mesh (opaque, non-foliage) and collision; report (a) visible
surface with no collision (walk/shoot through), (b) collision with nothing visible (invisible wall); cluster,
rank by nav nodes affected. Fix causes in the collision pipeline (build_foliage_exclude.py, map-collision-patch.mjs,
refine_native_collision.js), rebuild worlds `node server/build-all.cjs`. Verify: server/test-collision-parity.js,
test-spawn-barriers.js, SBL_MAPS=<map> node server/test-spawn-barrier-leaks.js, test-bots.js,
(cd server && node test-bot-buy-phase.js), work/test_nav_allmaps.cjs. Related tool: server/tools/map-floor-compare.mjs.

## 2. Neon Relay Bolt + concuss effect (offline)
State: implementation mostly written, screenshot check not done. Uncommitted: work/neon_fx_runtime.js,
vendor/sova-bolt.cjs (bounce physics), parts of index.html, maybe server/src/agents18.js/abilities.js/spike.js.
Wiki: bolt bounces ONCE; each impact blasts the ground below after a short delay, concussing everyone in radius.
Reference frames: ref/concuss_neon_onset.png, concuss_breach_onset.png, concuss_sheet.png, neon_bolt_detail.png
(source mp4s in ref/). Concussed view: ~0.25 s white flash, then full greyscale, ragged dark "ink" vignette ring
around a clear centre, radial speed-line streaks outside, viewmodel hidden, quick ~0.25 s fade back to colour.
Durations: Neon 3.5 s, Breach Fault Line 3.5 s, Rolling Thunder 6 s, Skye 2.5-4 s, Cypher 3 s, Deadlock 3.5 s,
Harbor Reckoning 2 s/hit. Bolt: cyan electric bolt, wall scorch at bounce, yellow lightning + dashed ring on the
ground per blast, cracked scorch decal after. Make every concuss source use ONE shared overlay (cheap CSS/canvas
or one pass, only while concussed). Verify: work/test_agents18.cjs, server/test-agents18.js, screenshots.

## 3. Offline ability fixes (audit)
State: agent had only started (read the A18 block). Uncommitted: work/agents18_runtime.js, work/test_agents18.cjs,
index.html A18 block. Full list with file:line and wiki quotes: ability_audit.md (line numbers drifted; search the
quoted code); wiki numbers: wiki_notes.md; harness probes: probe/clove_probe.cjs, neon_probe.cjs.
Order: 1 timed recharge for the 18 newer agents (copy Omen's offline recharge); 2 Clove Ruse (cast while dead,
tactical map like a18Tac for Astra/Tejo, 60 m / 42.5 m dead, 14 s / 6 s dead, radius 4, 1 s windup, bots cast it;
Not Dead Yet 1.5 s); 3 Neon High Gear reusable, 16 s drain / 60 s refill (gear.* only, not Viper's fuel row);
4 Prowler/Wingman need line of sight; 5 Astra 5 stars, 25 s dissipate return, windups; 6 Waylay two dashes;
7 Tejo drone + Gekko Thrash controllable (reuse Sova/Skye control); 8 Veto Interceptor, Vyse Razorvine, Deadlock
GravNet mechanics; 9 the wrong-number list; 10 Yoru Blindside bounce, Miks M-pulse ALT offline.

## 4. Map look
Nothing changed in the repo. Comparison screenshots in look/. Plan (see chat): bake AO (+ sun light) into vertex
colours in Blender (Cycles bake -> Color Attribute, export COLOR_0, multiply in nmArrShader ~index.html:20953 /
work/native_maps_runtime.js), grade (tone mapping index.html:3111, lights 3233-3235), cheap Blinn specular on
floors/metal (High only if > 0.5 ms), light per-map haze. Measure: work/map_cost_compare.cjs (run twice),
work/mat_cost_probe.cjs; heavy maps icebox, fracture, abyss.
