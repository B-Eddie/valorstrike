# Duelist ability verification (offline page), wiki fetched 2026-12-10
Commits (all pushed to origin/main): 4a0b0448 Phoenix Blaze bend; 614a778f Iso + Neon; 4c5d1932 Yoru Fakeout; c470388d Waylay Refract + Saturate.
Earlier, not redone: 34c7a48b (Neon High Gear, Relay Bolt, concuss overlay, signature recharge, numbers), Waylay Lightspeed, Yoru Blindside.

Jett: Cloudburst ok (2 x 200, 2.5 s incl 0.6 s deploy, r 3.35, 2 s air, hold steers) | Updraft ok (earlier audit) | Tailwind ok (1 s windup, 7.5 s window, 0.45 s dash, 11 m, 2-kill restock) | Blade Storm ok (8 pts, 5 knives, 50/150/42.5, 6/s, ALT burst, kills refill)
Phoenix: Blaze FIXED (hold FIRE bends the wall; 16 m/s, 3 rad/s turn, 12 m straight / 21 m held; wall laid as straight pieces; offline only) | Hot Hands numbers ok (r 4.5, 0.75 s spread, 4 s, thrown arc); ALT FIRE underhand lob NOT implemented (skipped: short-range variant only) | Curveball ok (2 charges, 2-kill restock, FIRE left / ALT right, 0.6 s windup, 1.5 s flash) | Run It Back ok (10 s, full HP return)
Reyna: Leer ok-ish (1.6 s nearsight, 10 m, 2 charges; eye flight 0.4 s vs wiki 0.55 s + 0.4 s active: wiki marks it an estimate, kept) | Devour ok (50 HP / 3 s, 2.5 s Empress, overheal 10 s) | Dismiss ok (1.5 s) | Empress ok (until death, 7 pts)
Raze: Boom Bot ok (5 s, 15 m, 2.5 m trigger, 60 HP, 30-80, r 2/6) | Blast Pack ok (5 s, 1.5 s arm, 20-50, r 2/5) | Paint Shells ok (2.25 s fuse, 4 subs 0.667 s, 55 -> 1, r 2.5/5.5) | Showstopper ok (4/7 m, 30-150)
Iso: Contingency FIXED (27.5 m / 5.4 s, ALT half speed 13.75 m, equip 0.8 s, now blocks bot sight) | Undercut FIXED (22.5 m/s wave 34.9 m through terrain, 3 m radius, vuln + suppress 4 s) | Double Tap ok (windup 1 s, 12 s, one-hit shield, 1 charge) | Kill Contract ok (36 m, earlier commit)
Neon: Fast Lane FIXED vision (walls now block bot sight: 45 m + 1.5 m behind, 3.5 m apart); drawn spacing 4.1 m vs wiki 3.5 m left (shared fx module neon_fx_runtime) | Relay Bolt / High Gear / Overdrive: earlier commit 34c7a48b (Overdrive 20 s, 40 rounds, 20/s, reload 0.5 + 0.05 x 40 matches wiki)
Waylay: Saturate FIXED (6 m, 0.6 s windup, hinder only agents seeing it) | Lightspeed ok (earlier) | Refract FIXED (1 s windup, 8 s window, travel 0.35-2 s, immune, 0.2 s self-blind) | Convergent Paths ok (1.6 s = 1 s + 0.6 s channel, 36 x 13.5, hinder 6 s, +10 % 7 s)
Yoru: Fakeout FIXED (flash only after an enemy sees / shoots it, 0.6 s windup, 2 s; silent 10 s expiry; ALT FIRE stationary echo; equip 0.8 s; decoy 150 HP not shootable by bots, trigger is sight-based) | Blindside ok (earlier) | Gatecrash ok-ish (offline 30 m place range, 1.2 s teleport, 20 s tether; wiki 3 m deploy, speed unit unknown: kept) | Dimensional Drift ok (10 s)
Not verified visually: no Chrome screenshots taken (mechanics-only changes, deterministic tests instead).
Tests added: work/test_a18_blaze_bend.cjs, test_a18_iso_neon.cjs, test_a18_yoru_fakeout.cjs, test_a18_waylay.cjs

## Follow-up (look pass request)
5a24e8ef: Phoenix Hot Hands ALT FIRE lob (~6 m) implemented (test_a18_hothands_lob); Neon Fast Lane walls drawn 3.5 m apart, 46.5 m long (index.html only; work/neon_fx_runtime.js is an older copy, LEN 30 / GAP 3, left untouched).
Look pass vs YouTube/wiki frames NOT done in this run (seven_day at 89 %, each ability needs yt-dlp + Chrome under the lock). Already frame-matched in earlier sessions: Cloudburst, Blaze (Blaze_Showcase.mp4), Neon concuss/Relay Bolt (ref/neon_sheet.png). Not yet compared: Jett Updraft/Tailwind/Blade Storm, Curveball, Hot Hands, Leer/Devour/Dismiss, Blast Pack/Boom Bot/Paint Shells/Showstopper, Fakeout/Gatecrash/Drift, Overdrive, Undercut/Contingency/Kill Contract, Saturate/Refract.

## Look pass (wiki Showcase mp4 frames in ref/duel/*_sheet.png, our shots in ref/duel/ours/, tool work/ability_look_shot.cjs)
Fixed + pushed: Yoru Fakeout figure (dark humanoid), Neon Overdrive screen edge lightning + rim, Iso Contingency honeycomb wall (5 m).
Compared, ok / close enough: Jett Blade Storm (knives orbiting hands), Phoenix Hot Hands pool (lava veins shader), Curveball flash (orange starburst wash), Reyna Leer (magenta eye orb), Raze Showstopper launcher model, Blast Pack, Yoru Gatecrash, Dimensional Drift (a bit darker than wiki).
Not conclusive (shot caught fakeouts/bots): Iso Undercut, Kill Contract, Waylay Saturate/Refract, Raze Boom Bot / Paint Shells, Jett Updraft/Tailwind.
Also fixed + pushed: Waylay Refract screen edges/wash, Jett Updraft/Tailwind wind streaks. Compared ok: Waylay Saturate dome. Boom Bot / Kill Contract shots not conclusive (arena needs target pull).

## Session addendum (Dec 10, late)
- Neon Overdrive: HUD now reads OVERDRIVE / rounds left / infinity (xHud wrapper a18OdHud). Wiki gives no viewmodel, hands/gun left as is. Commit 096ee680.
- Iso Kill Contract: offline arena now uses isoxDuelArena (violet hex floor, lattice walls, lightning dome) matching wiki/yt frames. Commit 59086a9f.
- Neon Fast Lane: per-metre floor-following walls (airborne cast snaps to floor under caster; wiki silent on air cast), stops at terrain (wiki: missile stops on contact), body now opaque saturated blue + yellow flame base (was see-through above ~60% height); sight block uses same length. test_a18_fastlane_ground. Commit 6a09f4e2.
- Neon Relay Bolt (Q): ok. Instant throw, 2 impacts (one bounce), zone per impact, 1.0 s windup, 2.5 s concuss, bots + player + allies. test_a18_relay_bolt (harness note: frame loop does not tick the A18 lane, test steps a18Tick by hand). Look: dashed ring windup then yellow burst + scorch, matches Relay_Bolt_Showcase; reference has a faint pale-blue disc under the ring, not added.
- Waylay/Iso-Neon/Fakeout/Lightspeed tests re-run on HEAD: pass.
- Still not compared: Raze Boom Bot, Reyna Devour/Dismiss (yt sheets downloaded to ref/yt: PEpR-NCURjo, tTdBteFCqS8).
- Reyna Devour: FIXED (22249048): magenta tether from the orb into her (reyDevour was never called offline). Dismiss: purple tint ok. Leer unchanged.
- Raze Boom Bot: ok vs wiki (our orange/teal bot + yellow-magenta burst follows the wiki page; the YouTube clip is a different patch with a red fire burst).
- Phoenix Blaze: FIXED (f5042d29): wall alpha .48-.78 -> .74-.96, salmon-coral colour like Blaze_Showcase.
- Tejo (not mine, unresolved): Special Delivery has only a flying orb + pale ring (no golden dome like Special_Delivery sheet); Armageddon/Guided Salvo use a full-screen square map, the showcase shows a small circular hologram. Screenshot capture of the pop failed (bots crowd the shot); left untouched.
- Blaze face-on checked in Chrome: coral body + yellow base adjusted (9b6ea9b0). Tejo Special Delivery gold zone ring (11f33ffc, checked).
- Initiator showcase sheets (wiki mp4) saved in ref/init for Sova/Skye/Fade/Gekko/Tejo (not Hunter's Fury: apostrophe URL). Our captures in ref/duel/ours/<Agent>_*.png. Sova Recon/Fade Haunt captures did not trigger the effect (no enemies in view / equip flow) so are inconclusive; the visible gap there is the viewmodel (Sova bow, Fade orb) which is a model task, not an fx fix. Tejo Armageddon hologram: left (full-screen map UI change is not contained).
- Sova: FIXED (4abc700b) first-person bow now shown while Shock/Recon bolt is out (xSovaBowTick; bow mesh from agents/sova.glb via xAfBowMesh; no FP bow glb or FP bow animation ships; no hands holding it). Recon reveal outline (orange silhouette) looks right vs sheet.
- Skye Guiding Light: matches sheet (hands + green hawk). Regrowth/Trailblazer/Seekers not compared in detail.
- Fade Prowler/Seize/Haunt, Gekko Dizzy/Wingman/Mosh Pit: scene casts did not show the effect (Fade: fade-fp.json ships no ability animations, so the FP hand pose cannot be wired; Gekko Dizzy needs a reclaimable globule). Missing FP viewmodels (would need new animation/models, not invented): Fade orb/Prowler throw poses, Gekko globule/Wingman holds, Sova Owl Drone, Tejo items. Hunter's Fury sheet not retried (apostrophe URL gave nothing).
