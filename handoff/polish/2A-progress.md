# 2A progress
Commits: 625de229 (G01-G03, G09, G14 first pass), aafea82d (tuning: flash re-measured, tracer width, brass cylinder shells, pump/bolt eject).
Refs: ref/2a/fteRz6Y59AA.mp4 (All Weapons, 720p60). Firing times found by warm-pixel spikes: Sheriff 51.1, Stinger 63.2, Spectre 85.6, Bulldog 123.2, Phantom 180.9, Guardian 217.8, Operator 241, Bucky 290.2 (s); f_all.jpg = 8 weapons x 8 frames at 60 fps.
Measured: all classes 4 visible flash frames (~67 ms), orange body (#ffa030), red-pink on last frame, thin cross spike; casing appears 2-3 frames later, goes right+up.
cmp/ holds ours-only sheets (o2_sheet.png, o2_*); no composite ref-vs-ours image yet.
Open: flash still paler (cream) than ref orange; per-gun-model port/muzzle offsets; tracer length/speed only estimated (no tracer visible in the clip); camera kick not measured against reference spray clip (VF model recoilY/recoilX, rcl); hit-marker timings are estimates (VALORANT has no hit marker); pump/bolt eject delay (0.42/0.55 s) estimated.
## Round 3
Flash now orange (commit after aafea82d); composites: cmp/muzzle_ref_vs_ours.png (pistol/rifle/shotgun rows, ref on top), cmpf_<class>.png per class.
Kick: downloaded ref/2a/-MuYRU_3I8M.mp4 (Vandal tips); the range spray clips keep the crosshair on a static target (player compensates), so per-bullet view kick cannot be measured from it; no change made to rcl/VF recoil. Needs a clean uncompensated spray (hold fire, mouse still) clip.
Not done: shell/tracer composites (no tracer visible in ref), hit-marker (VALORANT has none, stays opt-in).
