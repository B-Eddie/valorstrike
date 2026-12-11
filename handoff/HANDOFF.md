# valorstrike handoff: work NOT finished by 7am (for you to do yourself)
Updated automatically at ~06:40 on 11 Dec. Each item: what, where, how, why it was not done.

## Known remaining (as of 22:25, 10 Dec)
1. GPU / blend bakes (Abyss, Icebox): ~/valorstrike-wip/bots-gpu-progress.md. Abyss baked set saved in ~/valorstrike-wip/bak-fs/abyss-baked/; ship only if net cost <= ~0.5 ms (measure with work/blend_cost.cjs, with/without ?noblendtex). Icebox needs a fresh bake with work/bake_blend_layers.py.
2. Sova Owl Drone and Skye Regrowth/Trailblazer/Seekers: compare a Chrome shot (work/ability_look_shot.cjs, Skye Seekers scene added, untested) with the reference sheets; notes in ~/valorstrike-wip/ability-verify-leftovers.md.
3. Visual polish phases: plan in ~/valorstrike-wip/polish/PLAN.md (2A gun feel, 2B impacts/footsteps/damage indicator, 2C spike/round, 2D animations, 2E environment). Progress files: polish/2A-progress.md, 2B-progress.md.
4. Assets needing a browser: Kenney packs (script downloads are blocked), Quaternius Universal Animation Library 2 on itch.io (strafe/slide/climb/knife clips). See polish/ASSETS.md.
5. Riot-owned assets are NOT downloaded: ASSETS.md section "Copyrighted: not fetched (links)" has links + code places + marker comments.
6. Uncommitted leftover edits in the working tree: work/clove_fx_runtime.js (Clove Ruse dome), small stale diffs in index.html / work/native_maps_runtime.js (the working copy is slightly older than HEAD in 2 places: nosunshadow switch, nav-fit comment). Safest: copy HEAD versions of those regions.
7. Breeze Mid door: deliberately not built (no floor plan reference). Haven/Ascent/Breeze A Hall doors: skipped, references show none.
8. Online/server parity: deliberately deferred (user: do not queue).
9. Stale tests (left alone): test_agents18_net, test_deadlock_equip_route, test_mixed_owner_rows, test_iso_arena, test_floor_pickup, test_map_opt_release, test_map_skirt.
## Rule learned
Commits built from stale index.html wiped work twice (3ea6610d, ac71bfcd; restored in df29ecae). Always rebuild from `git show HEAD:index.html` right before committing; check markers nmSunBake, vsBlend, NM_FTB, xpdWatch, nmDoorCutApply.
