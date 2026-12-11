# Knife / guns / particles audit: VALORANT vs Valorstrike

Write-up only; no game code changed on this branch. Base is origin/main **c1e1dfac**, which already has Phase 2A–2E. Written 2026-12-10/11 EST on the Hark aarch64 box.

Anything Phase 2A (625de229) or later already shipped is listed under "Already matched" and is not raised again as a gap. That covers the per-class muzzle star, travelling tracer, pooled brass, hit-marker variants, landing dip, per-surface impacts and atlas decals, agent hit sparks, footstep and landing dust, the weapon-switch equip raise, the spike visuals and ambient particles.

## Sources and how they were measured

| ref | what it is | used for |
|---|---|---|
| R1 `qa/sounds/src/riot/197511ac-….mp4` | Riot weapon preview, Vandal (valorant.dyn.riotcdn.net/x/videos/release-13.08/197511ac-4d5a-97fc-78f8-feb5d090dd20_default_universal.mp4), 1280x720 at 60 fps | equip, fire kick, ADS, inspect timing |
| R2 `qa/sounds/src/riot/3dce5c84-….mp4` | Riot preview, Prime Vandal, 1920x1080 at 30 fps | skin muzzle colour, reload and inspect glow |
| R3 `qa/sounds/src/riot/316137d8-….mp4` | Riot preview, Prime knife (= `qa/sounds/src/prime_knife.mp4`), 30 fps | knife equip, inspect, 3-swing combo, swing trail |
| R4 `qa/sounds/src/riot/0daab993-….mp4` | Riot preview, Operator, 1920x1080 at 60 fps | sniper flash, bolt cycle, impact glow |
| R5 | wiki.playvalorant.com/en-us/Melee and valorant.fandom.com/wiki/Melee | knife: 3-swing looping primary; alt is one jab; equip 0.6 s; **v4.01: "Knifing walls now has instant feedback when slicing up walls (predicted on the client side)"** |
| R6 | pcgamer.com/heres-how-to-read-valorants-hit-effects-following-the-latest-patch (patch 1.07) | hit VFX **moves with the hit body location**; a separate client-side **small spark where the shot lands**; headshot VFX made smaller |
| R7 | pcgamer.com/valorant-guns-damage-recoil-guide | wall penetration readout: **a bullet hole means it penetrated; a lighter closed fracture decal means it did not** |

Recipe: ffmpeg contact sheets with frame numbers (`fps=N,drawtext=%{n},tile=`), then PIL pixel counts and colour histograms on single frames. YouTube was not used because it returns 403 here; the Riot preview mp4s were already on disk from the sounds lane. Sheets are in `handoff/polish/ref/` on the box, and small JPG hstacks are in `handoff/polish/cmp/`.

Our side comes from `qa/handoff/polish/tools/fx_shot.cjs`, an audit copy of `work/ability_look_shot.cjs` with gun and knife scenes. It ran headless SwiftShader at GQ=low, 800x450, SLOWMO with 50 ms game steps, on c1e1dfac plus the handoff-abilities edits, which touch no gun or knife code. Frames are in `qa/handoff/polish/ours/` and copied into `cmp/`.

Code anchors are line numbers in index.html @ c1e1dfac. The gathered anchors have drifted by 0–170 lines since they were taken: KNIFE 2583, swing/shoot 4389, XMZ 4514, shellFx 4534, vmFire 4555, knife inspect xKnIns 4583, BFX 3511, bFx 3754, bfxTr 3784, bfx2Flesh 3675, xWall 4437, XVK/vfDuration 22342, xADu 12452, xf finishers 30838.

## Already matched (no action)

- **ADS transition.** R1 shows the Vandal going from hip to sights in 6–8 frames at 60 fps (100–130 ms). Ours is xADu 12452: 0.12 s in and 0.09 s out with cubic ease. ✔
- **Equip / reload / gun inspect / knife inspect / fire clips.** These are the native FP clips from the manifest (Equip, Reload, Inspect, Fire, Tactical_Attack_Alt, Inspect). Durations are normalised by vfDuration (22342): equip = xEq, reload = reloadTimeSeconds, fire = SequenceLength. The knife's 3-swing looping combo is xvKnCombo with XVK.chain 0.65 s, matching R5. ✔ (inspect length is a separate gap, G7)
- **Muzzle flash shape and life (2A G01), tracer (G02), brass (G03), per-surface impacts and decals (2B G04), agent spark (bfx2Flesh), dust (G06).** ✔ Two exceptions are raised below: brass for bolt and pump guns (G8) and the tint per skin (G3).

## Gaps, by priority

P1 means a visible gap you notice every round. P2 means noticeable. P3 means polish. The GPU cost is the extra draws and fill while the effect is live, on top of the pooled systems that already exist.

### G1 (P1) Knife hits on walls: no feedback at all
- **VALORANT:** since v4.01 (R5), a knife swing that connects with a wall gives instant client-side feedback: a slash mark plus a small surface puff or spark, with the hit sound.
- **Ours:** `if (!kn) bFx(...)` at index.html ~4407 skips every impact effect for the knife. A swing into a wall makes only the swing sound; there is no decal and no particle. Shot: pending (our knife capture still to come).
- **Approach:** in shoot() for `kn`, raycast the world (the same xSurfHit path) to KNIFE_RANGE 2 m. On a hit, call the existing per-surface puff (bfx2 surface pools) at the point, and add one new atlas tile, a 3-line slash about 0.25 x 0.06 m, oriented along the swing's screen direction. Alt-fire gets a single deeper stab mark. Use the same 20 s fade. Add a short wall-hit SFX (GA 'foley').
- **GPU:** 0 new draws, because it uses the already-instanced decal and particle pools; about 8 particles per swing. **Cost: negligible.**

### G2 (P1) Wall-penetration readability: one decal for every hit
- **VALORANT:** the decal tells you whether the bullet went through (R7, and the in-game rule players rely on). A dark bullet hole means the wall is wallbangable and the round penetrated. A lighter, closed "fracture" mark means it did not. An exit hole also appears on the far side.
- **Ours:** xWall (4437) already draws the exit hole (`bFx(ex.point, XWD, ex)`). The entry decal from bFx/bfx2 is the same "dark pin hole with a lighter halo" whether or not the wall is penetrable for that gun (xThin / xPen tier). The cue players read for wallbang spots is therefore missing.
- **Approach:** the shot already computes `xWall(hit, dir, w)` right after `bFx`. Pass the result (penetrated or not) to the decal pick: a penetrated hit gets the current dark hole, and a non-penetrated hit gets a new light "closed fracture" tile (pale grey #c9c3b8, no dark core, about 1.2x size). This is one extra atlas tile, built in the same canvas.
- **GPU:** 0 draws. **Cost: negligible.** It also needs an order fix: bFx runs before xWall today, so the decal has to be chosen after the xWall result.

### G3 (P1, Jeff's "cool ones") Premium skin VFX tint: flash, tracer and glow are always the default orange
- **VALORANT:** VFX-level skins recolour the muzzle flash and tracer and add emissive glow. Prime Vandal (R2) measured a **cyan-white flash (#e0f0f0 / #d0f0f0)** on the shot frames (frames 7/10/13 at 30 fps, so every 3 frames, which is about Vandal's 9.75/s). Each flash is visible for 2 frames (about 66 ms) at about 6.8k bright px against a 3.4k baseline in a 540x400 crop around the muzzle. The Operator skin in R4 has a **red-orange bloom** (2 frames at 20 fps) and a red tracer.
- **Ours:** XMZ (4514) bakes one orange/cream palette (#fff7d6 to #ffb347) into five class textures. The tracer (BFX.tm, 3538) is fixed #fff2c8. Skins (xsk*) change only the model and audio, plus finishers for prime/blastx (30838).
- **Approach:** a small table `XSKFX[skinId] = { flash: 0xe0f0f0, tracer: 0x9fdcff, glow: … }` sourced per skin from its Riot preview (the same recipe). In vmFire, set `muzzle.material.color` (the textures are near-white cores, so a multiply tint works). In bfxTr, set the pooled tracer material colour per shot, which means one material per tint or vertex colour. Default stays as now.
- **GPU:** 0 draws. Tracer tint needs at most 1 extra material in the pool. **Cost: negligible.** Data work: about 1 preview measurement per skin line.

### G4 (P2) Knife swing smear (trail)
- **VALORANT:** a swing shows a thin crescent smear along the blade path. Prime knife (R3) measured **4 frames at 30 fps (about 133 ms)** for each primary slash and 3–4 frames for the heavy (vertical) one. The smear has a core of #d0f0f0 to #c0f0f0, edges of #80c0f0 to #8080d0, and spans about 25–45 % of screen width. The standard knife's smear is faint and white. *I could not get a clean standard-knife clip here; its trail strength is unverified.*
- **Ours:** no trail. The native swing clip only. Shot: pending (our knife capture still to come).
- **Approach:** one pooled ribbon (a 12-segment strip) in viewmodel space, fed by the blade-tip bone position each frame of the swing's active window (0.06–0.28 s per the measured montage note at 22337). It is additive, fades over 0.13 s, uses the per-skin colour from the G3 table, and defaults to white at alpha 0.25.
- **GPU:** 1 draw for about 0.2 s per swing, in a small screen area. **Cost: very low.**

### G5 (P2) Knife hits on agents: no hit spark
- **VALORANT:** a knife hit on an agent plays the standard body hit VFX (the white starburst, attached to the body, R6) and the hit marker.
- **Ours:** the knife skips bFx, so `bfx2Flesh` never fires for knife hits. Only vmHit (the marker and numbers) runs.
- **Approach:** in the knife branch, on a bot hit, call `bfx2Flesh(point, -dir)`, the same as a bullet. It shares G1's code path.
- **GPU:** 0 draws (pooled). **Cost: negligible.**

### G6 (P2) Hit VFX should ride the body
- **VALORANT (R6, patch 1.07):** the confirmed-hit VFX **moves with the hit location on the body**, and a separate client-side small spark stays where the shot landed.
- **Ours:** bfx2Flesh spawns world-space particles at the impact point. They hang in the air while the bot strafes or crouches. Life is about 0.066 s for the card and 0.15–0.22 s for the sparks, so the drift is up to about 0.3 m at 6.75 m/s.
- **Approach:** store `{bot, local offset}` (hit point in `b.g` local space) on the starburst card only. In bfx2Pool, re-derive its origin from `b.g.matrixWorld` each frame while it lives. The sparks stay world-space, matching the "small spark where it landed" behaviour.
- **GPU:** 0. **CPU:** one matrix multiply per live card. **Cost: negligible.**

### G7 (P2) Gun inspect squeezed into 2.2 s
- **VALORANT:** gun inspects play their authored length. The Vandal inspect in R1 runs about 3.4 s (it starts about 8.3 s and the gun is back at rest about 11.7 s).
- **Ours:** xInsT (4580) returns a flat 2.2 s for every gun, and vfDuration plays the native Inspect clip over that window, so gun inspects run about 1.5x fast. The knife already uses its SequenceLength (3.22 s).
- **Approach:** use the clip's `SequenceLength` for guns too (the same lookup as the knife, with weaponAnimations[gun].Inspect), keeping 2.2 s only as a fallback. It is still cancelled by fire, ADS, reload or switch, so it does not affect gameplay.
- **GPU:** 0. **Cost: none.**

### G8 (P3) Brass for bolt and pump guns
- **VALORANT:** Operator, Marshal and Outlaw eject on the bolt or lever cycle and Bucky/Judge on the pump, not on the shot frame. R4 has the bolt cycle at 20 fps frames 10–20, that is 0.5–1.0 s after the shot. The casing is not clearly readable in this skin preview, so the size is an estimate.
- **Ours:** vmFire (4555) skips shellFx entirely for `XMZ.shotgun` and `XMZ.sniper`, so these guns never eject.
- **Approach:** schedule shellFx at the cycle point of the fire clip: about 0.55 s for bolt guns and about 0.35 s for pump guns, scaled by vfDuration. Use a larger casing scale (x1.6 for sniper, a red-hull shotgun shell box 0.022 x 0.012).
- **GPU:** 0 (the same instanced pool). **Cost: negligible.**

### G9 (P3) Hot impact glow on high-calibre hits
- **VALORANT (R4):** the Operator impact on the far wall glows orange for about 4–5 frames at 20 fps (about 0.25 s), then cools to a dark mark by about frame 12 (0.6 s). *This may be skin-specific; it needs a standard-Operator clip to confirm.*
- **Ours:** sniper hits use the generic surface puff and decal (2B).
- **Approach:** if confirmed, add an additive ember tile in the same decal atlas for sniper-class hits, with alpha going 1 to 0 over 0.5 s.
- **GPU:** 0 draws. **Cost: negligible.**

### Not raised (checked, no gap or out of scope)
- Fire kick and recovery: R1 shows the flash for 4 frames and the gun recovering in about 6 more frames (about 100 ms). We get it from the native Fire clip plus `kick` decay (10/s), and it reads the same in `cmp/ours_vandal_fire.jpg`.
- Finishers and kill banners: prime/blastx finishers exist (xf, 30838), and banner art is the downloaded original. More finishers are asset work (Jeff's Mac lane, after 06:40), not code.
- Muzzle smoke wisps: not seen in any VALORANT reference, so they are not added.

## Top 5 by priority
1. **G1** knife wall-hit feedback (slash mark + surface puff + sound): it is missing entirely; VALORANT added it in v4.01.
2. **G2** penetration-readable decals (dark hole = went through, pale closed fracture = did not): a gameplay readout we lack.
3. **G3** per-skin muzzle and tracer tint (Prime cyan-white #e0f0f0, Operator-skin red): Jeff's "cool ones", at 0 draws.
4. **G4** knife swing smear (about 133 ms crescent, per-skin colour): 1 short-lived draw.
5. **G5 + G6** knife hits spark on agents, and the body hit card follows the body (patch 1.07 behaviour).

G7 (inspect length), G8 (bolt/pump brass) and G9 (hot impact) follow.
