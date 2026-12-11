# Phase 2B progress (impacts / dust / damage indicator)
Commits: 0768c02d (impacts G04), 45d01a43 (dust G06), 2dcad20b (grid), 2d596048 (tuning: sun-lit puffs, wispy puff, glass shards + glint, bot landing dust, regex + two grids).
G10 directional damage arcs already existed (xDmgArc).
Tools: ~/valorstrike-wip/polish/2b/ (bfx2.js = the BFX2 block; apply_blk.py replaces the block in a HEAD copy; commit.sh with MODE=blk; h.cjs harness; s_impacts.cjs per-class frame sheets; fx_cost.cjs GPU A/B).
GPU A/B (ascent, 1920x1080 dsf1, 4 rounds x 5 s): pools hidden 6.28 / 6.68 ms (spawn / mid), visible idle 5.94 / 6.56, spraying 3 shots per frame-triple + landing dust 5.79 / 6.44: no measurable cost (noise +-0.5 ms).
Reference: only far-wall range footage (ref/2b/CSHhXcZi_8E.mp4); no close-up per-surface footage found (3 more searches, nothing usable). Numbers remain EST.
Next: (1) find real close-up impact footage if available, match puff size/lifetime; (2) check material-name classification visually on every map (regexes verified only against scene.gltf names, scan verified to run on all 11 maps); (3) puffs are still unlit sprites tinted by one sun ray; (4) step dust is only on dirt/grass/sand, no visual check on real dirt in-game.
