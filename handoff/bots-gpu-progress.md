# bots-gpu progress (jump links agent) — paused for usage limit
State (uncommitted, nothing pushed):
- NEW work/jumplink_runtime.js (JUMP LINKS block) inserted in index.html after END INTERACTIVE DOORS (apply script: ~/valorstrike-wip/bak-bots/apply_jl.py in out; idempotent; also patches xbvPath line).
- work/bot_variety_runtime.js xbvPath: r=xjlLane(C,path,r0).
- NEW work/test_bot_jump_links.cjs (harness: page nav fns from index.html + block + motor on abyss BVH). First run: fails 'arrived with a jump' seed 1 in 0.5 s -> debug driver (probably start/goal or immediate arrival check).
- Backups: ~/valorstrike-wip/bak-bots/*.pre-jl. index.html has OTHER agents' uncommitted edits: commit via HEAD+apply_jl.py + hash-object.
Findings: bot links 89<->90, 98<->97, 8520<->8518 (both ways sim-jumpable 5.06-6.75 m/s, edge-detect jump); 7472-7876 human-only (strip nodes invalid, leash rejects strip middle). Leash grid unchanged with jump edges. Penalty 15 m/jump.
Next: debug test, run test-bots/buy-phase/offline buy/nav_allmaps/ropes tests, refresh_vsv + asset versions, commit, push. Then Part 2 GPU.
## 01:0x: Part 1 committed+pushed c556a67a (tests: jump links, ropes, nav_allmaps, floor_snap, buy offline, server buy, test-bots, test-jump-links, asset versions; full-page smoke: Viper walked from spawn and jumped onto plank). Next: Part 2 GPU.
## 01:15 Part 2 numbers so far (spawn, 8 yaws, GPU timer, interleaved BASE, 2540x1246 Standard)
- FrontSide all opaque strip mats: icebox ~14.8 -> ~12.0 ms (-2.8) but up to 9.9k px/view change; fracture ~14.9 -> ~12.0 (-2.9), up to 2.0k px/view. Floors-only needs splitting strips by side (materials agent's code) -> not done.
- Ground-named-only FrontSide (1 strip mat): no gain.
- Hide chunks >=50% snow (icebox, 58 chunks 741k tris): -4.6 ms upper bound; fracture moss chunks -2.2 upper bound.
- Simplify (simplify_map_assets): Snow_1 571k->557k @5cm (clumps, not simplifiable), Snow_M3 206k->102k@2cm/46k@5cm (~42-65k drawn tris/view saved ~0.2-0.3 ms by 5ms/Mtri model); fracture moss 559k->409k@5cm (~0.3 ms). Rejected (<1 ms).
- Running: front-to-back chunk ordering in nmRuns (probe scratch side_probe.cjs ONLYSIDE=ftb).
## 10 Dec 18:5x STOPPED at 91% usage (user instruction). Locks released, no half-edited repo files of mine (only scratch in /private/tmp/claude-501/s/211222683102/scratchpad: side_probe.cjs = mat_cost_probe + FrontSide/hide/ftb configs + pixdiff; env ONLYSIDE=1|ftb REP=n NV=8 TAG=x; run: until mkdir /tmp/vs_chrome.lock...; node side_probe.cjs <map>).
Pushed: c556a67a (Abyss bot jump links + test_bot_jump_links.cjs). Nothing else committed. No map bake started (abyss/icebox blend bakes NOT touched).
Part 2 status: front-to-back chunk ordering A/B never completed (job killed twice by memory alerts) -> rerun `ONLYSIDE=ftb REP=4 node side_probe.cjs icebox` then fracture.
FrontSide plan (not started): in nmStripBuild (work/native_maps_runtime.js ~line 405, mirror into index.html via HEAD-based copy; doors agent has uncommitted edits in both) reorder each chunk's triangles [two-sided first | up-facing (normal.y>~0.6, not alphaTest) last], chunk gets n1; second proxy per strip sharing geometry with a FrontSide material clone (must copy onBeforeCompile/customProgramCacheKey/uniform updates of nmArrMaterial, nmSolidCut, ground/AO/sun-shadow hooks: check line ~330 nmArrMaterial); nmRuns emits two multi-draw lists (second uses ch.s+n1..). Toggle B.side at runtime for same-session interleaved GPU + pixel A/B (8 yaws); ship only if >=1 ms and 0 visible diff. Earlier all-opaque FrontSide upper bound: icebox -2.8 ms (up to 9.9k px/view differ), fracture -2.9 ms (<=2k px).
Rejected by numbers: snow/moss simplification (Snow_1 not simplifiable: 571k->557k@5cm; Snow_M3 206k->46k@5cm = ~0.3 ms; fracture moss 559k->409k@5cm = ~0.3 ms); ground-named-only FrontSide no gain; hide-upper-bound snow chunks -4.6 ms icebox / moss -2.2 ms fracture (not reachable by simplification).
Task 2 (abyss/icebox blend bakes from ~/valorstrike-wip/bak-blend/{abyss,icebox}-blend) not started.

## Update (Dec 10, after ftb) - stopped on coordinator order
- SHIPPED 8a8d1099 (pushed): front-to-back strips. Icebox 14.2->10.6 ms, Fracture 15.2->12.0 ms (interleaved A/B, <=25 px/view diff).
- FLOORS-ONLY FRONTSIDE REJECTED (after ftb): Icebox gain ~0.3..1.1 ms, inconsistent between runs, 2-8k px/view differ. Patch removed from working tree (bak-fs/unpatch_fs.py; patch_fs.py kept).
- ABYSS BLEND BAKE: re-baked on current files (works, 50 blend mats), then REVERTED in the tree (cost not measured yet). Baked set saved in ~/valorstrike-wip/bak-fs/abyss-baked/ (scene.gltf, scene-packed.gltf, geometry-12.bin, geometry-packed-12.bin, textures/3 PNGs); pre-bake in bak-fs/abyss-pre/.
  Re-bake: lock /tmp/vs_map_abyss.lock; source ~/valorstrike-wip/bpyenv/bin/activate; python work/bake_blend_layers.py -- abyss; node work/build_packed_geometry.cjs abyss.
- NEXT: (1) restore abyss-baked into models/valorant/maps/abyss (+textures), run `Q= node ~/valorstrike-wip/bak-blend/blend_cost.cjs abyss 4 5` and with Q=?noblendtex in the Chrome lock; ship if net cost <=0.5 ms (after ftb gain Abyss likely nets negative); else cheaper path (texture B HIGH only, MEDIUM tint-only, LOW dominant). (2) Icebox same: current icebox files lack vsBlend (backup in bak-blend/icebox-blend is stale vs current geometry; re-bake with the script). (3) Commit map files + PNGs only; refresh_vsv + test_asset_versions.

## Update (Dec 11): blend bakes shipped
- b6e2d9e6 Abyss (texture B HIGH-only; medium path +0.24 spawn / +0.57 mid ms; full texture B +0.5/+1.1). Icebox commit after it: +0.16 / +0.07 ms. Nothing pending from this agent.
