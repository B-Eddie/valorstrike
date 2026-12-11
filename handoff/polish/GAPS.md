# GAPS.md - VALORANT visuals/animations that valorstrike lacks or does worse (Phase 1, 2026-12-10)

Evidence base. References (ffmpeg tile sheets, 60 fps 720p sources; full videos deleted except spike): `ref/sheet_spike.jpg`, `ref/spike_boom_tile.jpg` (0.2 s steps t=41.5-43.9 s), `ref/spike/ExZiz2FkrRc.mp4` (kept, 10 MB), `ref/sheet_game1.jpg`, `ref/sheet_game2.jpg` (ranked Ascent highlight), `ref/sheet_weap1.jpg`, `ref/sheet_weap2.jpg` (all-weapons showcase: equip/reload/inspect/shell casings). Ours: Chrome 1280x720 screenshots `ours/01..08_*.png`, `ours_sheet.jpg`; side-by-sides in `cmp/` (spike_detonation, spike_glow_ramp, shell_eject_muzzle, impacts_firstperson, kill_banner). A bullet-impact slow-mo clip could not be fetched (YouTube bot-check after the 4th download; skipped, no workaround), so impact/tracer/muzzle numbers below marked (EST) are estimates to be MEASURED by Phase 2 against fresh clips (recipe in PLAN.md "Measurement recipe").
Method honesty: most of the game is already polished (native Riot FP clips for every gun, per-weapon TP reload, Rocklan per-ability casts, spike plant/defuse IK, ACES + grade, ragdoll lane, KILLED BY card, spectate). The list below is only what the code audit + footage showed missing or weaker. Code anchors are index.html line numbers on 2026-12-10 (file churns; re-grep the function name).

Effort S<=0.5 day, M<=2 days, L>2 days. GPU risk for an 8 GB M1 Air at 1x CSS px (GPU-bound; every effect must be instanced / pooled / few quads).

## Top 15 by visibility in normal play (suggested order = rank)
| Rank | Id | Gap | Effort | GPU risk |
|---|---|---|---|---|
| 1 | G04 | Impacts: one generic puff + one hole for every surface; bots take no impact at all | M | low |
| 2 | G01 | Muzzle flash: one additive sprite, same for every weapon (0.05 s) | S | low |
| 3 | G02 | Tracers: 1 px GL line, 60 ms, one colour | S | low |
| 4 | G08 | Spike detonation: only SFX.boom + damage + banner, no visual at all | M | low |
| 5 | G03 | No shell ejection (VALORANT shows brass flying right + resting on floor) | S | low |
| 6 | G10 | Damage indicator is a non-directional red vignette | S | low |
| 7 | G06 | No footstep / landing dust, no per-surface step cues | S | low |
| 8 | G07 | Planted spike: static red glow; VALORANT ramps white halo -> bubble | S | low |
| 9 | G20 | Third-person: shared clips (strafe=walk, back=walk, knife=Sword_Idle, fire=Pistol_Shoot for all, 2 hit clips, 2 deaths, no slide/land variety) | L | low |
| 10 | G09 | Hit marker / headshot feedback differentiation | S | low |
| 11 | G14 | Camera kick / recoil / landing dip visuals | S | low |
| 12 | G11 | Ambient particles per map (dust motes, Icebox snow, Breeze sand/leaves) | M | med |
| 13 | G17 | Kill banner / multi-kill / ace motion | M | low |
| 14 | G19 | Death: ragdoll lane exists; no killer-view killcam; no death dissolve | M | low |
| 15 | G13 | Vegetation / cloth sway (vine, banners, flags) | M | med |

## 1. WEAPON feedback

### G01 Muzzle flash per weapon class (rank 2)
- VALORANT: bright additive flash at the barrel, class-specific: pistols a short 1-2 petal burst, SMG/rifles a 3-4 petal star + small smoke wisp, shotgun a big forward cone, Operator/Marshal a long bloom; skins recolour it (Phantom Champions in `ref/sheet_game2.jpg` shows pink/orange). Lasts ~2-4 frames at 60 fps (EST 35-65 ms), appears in the weapon's 3D space (not billboard-only), also lights the gun and the wall for 1 frame.
- Ours: `muzzle` THREE.Sprite, radial-gradient `flTex`, additive, 0.2 scale, `VM.fl = 0.05` s (vmFire ~L4318, tick ~L4375), one `mLight` PointLight 2.5 for the same time. Same for all classes except small per-weapon wrapper (~L4716) that recolours (Headhunter gold).
- Target (measure first): per class: flash length (Pistol 0.12 m, SMG 0.18, Rifle 0.22, Shotgun 0.30, Sniper 0.35 EST), 2 crossed additive cards + 1 forward cone card, random roll per shot, scale pop 0.6 -> 1.0 -> 0.8 over 3 frames, colour core #fff7d6 edge #ffb347 (EST, sample from clip: crop barrel region, ffmpeg scale=1:1).
- Implementation: replace the single sprite with a pooled 3-card mesh per class in `vmFire` (`work/native_maps_runtime.js` is map-only; weapon code lives in index.html viewmodel block ~L4312-4380 and the FP weapon runtime ~L4578-4720). Texture: CC0 `assets/particles/muzzle-flash-particle-sheet` / `16-toon-muzzle-flash` (ASSETS.md). Keep the existing mLight but only on frame 1.
- Cost: 3 additive quads, no new lights: low. Effort S.
- Acceptance: ref frame of the firing frame (barrel up close, same weapon class) vs our screenshot at the same shot index (use `ours_shots.cjs` style script, click-hold 60 ms), side-by-side saved to `cmp/muzzle_<class>_ref_vs_ours.png`; flash size within +-25 % of the weapon's screen width, colour within visible hue.

### G02 Tracers (rank 3)
- VALORANT: thin bright streak travelling from muzzle to hit (first-person: faint, short, starts ~1 m ahead of the muzzle; enemy tracers visible, colour = team/skin), ~2-3 frames at 60 fps (EST).
- Ours: `bFx` writes a 2-vertex `THREE.Line` (LineBasicMaterial 0xffe2a8, opacity 0.35, 1 px) pool of 8, `tr.t = 0.06` s (L3534, L3572-3578). A 1 px line is nearly invisible at 1x and has no thickness/taper.
- Target (EST, measure): streak length 3-6 m moving at ~200 m/s along the shot (not a whole muzzle-to-hit line), width 0.012 m at head fading to 0 at tail, core #fff2c8, additive; lifetime = distance/speed capped 80 ms; first-person starts 0.6 m ahead of the muzzle.
- Impl: pooled InstancedMesh of camera-facing quads (billboard around the shot axis) driven in `bfxTick`; per-shot head position = muzzle + dir * speed * age. One draw call.
- Cost low. Effort S. Acceptance: ref frame mid-tracer vs ours at the same age, cmp image.

### G03 Shell ejection (rank 5)
- VALORANT: brass casings pop out of the ejection port right, tumble, bounce once and rest on the floor, fade after a few seconds (visible in `ref/sheet_weap1.jpg` frames "Stinger" and "Spectre": casing mid-air right of gun; `sheet_game1` frame 9: casing resting on the wooden ledge). Not for shotguns until pump, not for Operator until bolt.
- Ours: none (grep casing/shell: 0 hits besides shotgun logic).
- Target (EST): 0.018 x 0.006 m brass #c8a14a, eject velocity (1.2 right, 1.6 up, 0.3 back) m/s + spin 20 rad/s, gravity 9.8, one bounce at 0.35 restitution, lifetime 3 s with 0.5 s fade, pool 16, rifle/SMG every shot, pistol every shot, shotgun on pump anim event.
- Impl: instanced box pool in index.html next to `vmFire`; spawn point from the FP gun's ejection-port bone/offset (per weapon table ~L4533-4560). Optional 3D: CC0 `assets/models/spent-bullet-casing` is only a 16x16 sprite, so use a box.
- Cost low (<=16 instances). Effort S. Acceptance: sheet_weap1-style frame (casing right of the gun) vs ours.

### G04 Bullet impacts per surface + decals + bots (rank 1)
- VALORANT: wall hit = small dust puff in surface colour (concrete grey-tan, wood splinters light brown, metal bright sparks + ring flash, dirt/grass darker brown puff, glass = shatter shards + crack decal, water = splash), puff rises ~0.3 m over ~0.4 s (EST), decal ~6-8 cm dark hole + chip halo that lingers (~10-30 s then fades). Hitting a player: small white/red hit spark at the body (no blood), plus the red-outline hit marker.
- Ours: ONE pooled system `BFX` (L3507-3640): 64 hole decals (24 low) drawn from one canvas texture (`bfxHoleTex`), 12 spark sprites 0.2 s with a beige radial puff (normal blend, grows 0.12 -> 0.30), tracers. No surface type is read (xSurfHit only returns point/normal). `if (... userData.bot ...) return;` so enemy/ally bodies get NO impact. Decal fade is only an owner-visibility check, no timed fade (L3608). No glass shatter (ours: solids only).
- Target (EST, measure): puff 5 sprites (CC0 smoke-puff / smoke-vapor) per hit, 0.35 s life, size 0.10 -> 0.35 m, colour by material: concrete #b9b2a5, wood #a8794a + 6 splinter quads, metal #ffd37a sparks (spark-effect strip, 6 frames @ 30 fps) + 1 white flash card 2 frames, dirt #6b5236, glass: 8 shard triangles + crack decal. Decal 0.07 m, fade alpha over last 2 s of a 20 s life. Body hit: white-hot starburst 0.15 m 2 frames at the hit point on bots/allies/enemies (there is already a hit-starburst for ability hits ~L23569: reuse for gun hits).
- Impl: extend `bFx(from, dir, hit, far)` to read `hit.object.userData.mat` (map builders set material names: need a tag pass in `work/native_maps_runtime.js` / map material factories, grep `userData.sw`); pooled InstancedMesh per sprite sheet row. Decal textures from CC0 `bullet-decal`. Keep pool sizes (<=64 decals, <=24 puffs).
- Cost low (instanced, <=1 extra draw call per material). Effort M (material tagging is the work). Acceptance: ref wall-hit frames vs ours for concrete + metal + wood spots on Ascent (same distance, same weapon), `cmp/impacts_*`.

### G09 Hit marker / headshot / damage feedback (rank 10)
- VALORANT: white X hit marker 4 ticks that flash ~0.1 s; headshot = red-tinted marker + sharper "tink"; kill = bigger marker + red flash; no damage numbers in VALORANT (do not add).
- Ours: `.x-hm` CSS 4-tick marker (L657) exists; audio synthesised. Not verified: red headshot variant and kill variant (code audit only; check `.x-hm` classes).
- Target: marker 26 px, ticks 8x2 px, white #ffffff 100 % -> 0 over 100 ms (EST), headshot ticks #ff4655, kill adds 1.4x scale pop. Effort S, cost low. Acceptance: ref frame vs ours at hit.

### G14 Camera kick / ADS / recoil visuals (rank 11)
- VALORANT: per-shot view kick + gun back-translation, brief crosshair-gap bloom, ADS FOV change with snap; landing dip and slight screen drop on high falls. Ours has `rcl` camera kick and VM recoil (L4312, L10453), ADS scope overlays (#scope). Not measured; Phase 2 should record Vandal first 5 shots pitch rise (deg) from a clip and compare with `Motor.REC` numbers. Effort S, low.

### G21 Equip / inspect / reload / knife (verified present)
Native FP clips per gun exist for Equip/Fire/Inspect/Reload (models/valorant/animations/FP_<gun>.glb) and knife Attack1-5 + Alt + Inspect (FP_Melee*). Gap only: confirm knife left/right/heavy alternate and the Judge/Odin/Shorty clips are wired (no clip list for FP_Judge etc. checked in this phase).

## 2. CHARACTER ANIMATION (third person + first person arms)
Clip inventory: `models/agent_anims.glb` = 19 clips (Crouch_Fwd_Loop, Crouch_Idle_Loop, Death01, Death02, Fixing_Kneeling, Hit_Chest, Hit_Head, Idle_Loop, Jog_Fwd_Loop, Jump_Land, Jump_Loop, Jump_Start, Pistol_Aim_Neutral, Pistol_Reload, Pistol_Shoot, Spell_Simple_Shoot, Sword_Idle, Walk_Loop, OverhandThrow) (Quaternius UAL family, CC0). Native: models/valorant/animations (121 files: FP_<gun>, GN_<gun> weapon parts, tp-rocklan-reload-<12 guns>, fp-rocklan-<14 agents>), models/valorant/*-locomotion.json per agent (retargeted from the same 19), agent-fp.glb arms.
Mapping `XUB_ST` (index.html ~L4793) and layer logic ~L4830-4995:
| Action | Current clip | Reuses another action's clip? | Fix without new assets |
|---|---|---|---|
| idle / walk / run / crouch idle / crouch walk | Idle_Loop / Walk_Loop / Jog_Fwd_Loop / Crouch_* | no (speed-scaled) | ok |
| strafe left/right, backpedal | Walk_Loop, same clip, reversed rate for back | YES (strafeL=strafeR=back=walk) | procedural lean/hip yaw offset on lower layer; real clips need UAL2 (G20) |
| jump / fall / land | Jump_Start / Jump_Loop / Jump_Land (land layered by speed) | no | ok |
| ladder / rope / slide / vault | none | n/a (VALORANT has no ladder except Icebox ropes; Jett/Neon slide) | Neon slide: reuse Crouch_Fwd_Loop with lean as stop-gap; UAL2 has slide/climb (not downloaded) |
| shoot | Pistol_Shoot additive 0.9 for EVERY gun class | YES, one fire clip for pistol/rifle/shotgun/sniper | per-class additive kick scale + aim pose; GN_<gun> Fire clips exist for part motion; real class fire clips need new assets |
| reload | Pistol_Reload generic; native tp-rocklan reload for 12 guns, GN_ clips for 8 | partly fixed already | ok (verify the 8 fall-backs visually) |
| equip / holster | none distinct for TP (aim pose swap) | YES | FP_<gun>_Equip bones are not TP-compatible; use 0.25 s lerp of upper layer from Sword_Idle -> Pistol_Aim_Neutral |
| knife idle/attack | Sword_Idle for all knife states (no attack in TP) | YES | UAL2 melee combos (CC0, not downloaded) or Spell_Simple_Shoot as stop-gap |
| plant / defuse | Fixing_Kneeling + procedural IK (SPIKE PLANT DEFUSE ANIM ~L31634) | plant == defuse clip (same kneel) | IK hand differences already; add different head/torso lean per action |
| ability casts | Rocklan per-ability sets via XAF_SET (nade/paint/flick/wolf/place/gaunt/boom/bomb/trade/rdv/smoke/dash...) from FP clips; fallback Spell_Simple_Shoot / OverhandThrow | each archetype shared by agents with similar casts; agents without a Rocklan donor (only 14 fp-rocklan-<agent>.glb files exist) fall back to cast/throw | produce cast clips from the FP_Abilities.glb 17 clips for the rest; real remaining need: agent-specific casts |
| hit reaction | Hit_Chest 70 % / Hit_Head 30 % random, additive | YES, no direction/limb | choose by hit direction: 4 additive variants via bone offset (procedural) |
| death | Death01/Death02 chosen by name length parity; ragdoll lane (L22208) | not by cause (headshot/knife/spike) | headshot: add head-snap additive before ragdoll; explosion: ragdoll impulse away from blast |
| first person arms (own view) | native FP clips | no | ok |
Needs new assets (not in repo): real strafe / backpedal / slide / climb / knife-swing TP clips -> Quaternius UAL2 (CC0) is the recommended source (ASSETS.md); G20 effort L (retarget through `work/` retarget scripts, same rig family so bone names should match the 19-clip set).

### G20 Per-action TP clips (rank 9) - effort L, GPU low, anim memory low
Target: each listed action above gets its own clip (strafe L/R, backpedal, knife swing x3, equip, plant vs defuse, slide); blend 0.12-0.2 s, same as the existing layer system. Implementation: `XUB_ST` map + `xUbLoco` (strafe weight from move direction relative to yaw) in index.html ~L4793-4830; extra clips merged into agent_anims.glb by the retarget script (`work/build_*`). Acceptance: frame sequences of bot strafing vs a VALORANT clip of a player strafing (two 12-tile sheets, feet phases checked).

## 3. MOVEMENT / ENVIRONMENT particles
- G06 (rank 7) Footstep dust + landing puff: VALORANT shows a small dust puff at the feet on landing / running over dusty ground (Ascent/Bind) and splashes on water; ours has none (grep: 0). Target (EST): landing puff 6 sprites, 0.5 s, radius 0.5 m, colour by floor material; running steps puff only on sandy surfaces, 2 sprites, 0.3 s. Impl: reuse the G04 puff instance pool; hook `botStep` (L9150) and the player's step/land in the movement block (~L3809). Cost low. Effort S.
- G11 (rank 12) Ambient particles: VALORANT: floating dust motes in sun shafts (Ascent, Bind, Split), drifting snow (Icebox), sand haze (Breeze), embers/fireflies on Lotus/Sunset. Ours: `ascFog` haze only (L7291); no ambient particles. Target: 120 Points (size 1.6 px, non-attenuated, alpha 0.25), box around the camera, slow drift 0.1-0.3 m/s, per-map colour (dust #ffe9b8, snow #ffffff, sand #e6c88a). Impl: one THREE.Points per map, updated in the main tick; CC0 snow-flakes sprite (CC-BY). Cost med if >200 points / big sprites, low at 120 points. Effort M.
- G12 Water ripples / caustics Pearl/Breeze: shader tweak on water plane, CC0 `caustics-with-color-split`. Effort M, cost med. Not verified whether water planes exist (Breeze/Pearl map builders); Phase 2 verify first.
- G13 (rank 15) Vegetation / banner sway: vine/leaf quads are static (map builders L6530-6690). Vertex-shader sway via `onBeforeCompile` on the merged vine/leaf materials (uTime uniform, sin on height). Cost med (a few merged draws, vertex-only). Effort M.
- G12b Flickering lights / torches (Bind/Lotus): not verified in code; low priority.

## 4. SPIKE and ROUND visuals
Reference timeline measured from `ref/spike/ExZiz2FkrRc.mp4` (60 fps, countdown overlay in the clip): after plant (t~4 s) a thin white circle (the defuse radius) is drawn on the floor around the spike and stays; the spike body glows teal (#3fe6d8 eyeballed; core brightest) and holds a steady glow until ~16 s left, then a soft white halo appears (radius ~0.5 m) and brightens at 12 s; at ~8 s a translucent glass-like WHITE BUBBLE shell (radius ~0.55 m, fresnel rim, #f4f8ff) appears around it with inner glow; in the last second (`ref/spike_boom_tile.jpg`, rows 2-3) white lightning arcs (thin 2-4 px white polylines, 6-10 of them, reaching 1.5-2 m) and black debris shards (2-6 px black quads on the floor/air) burst out together with a translucent expanding white disc on the floor (radius -> ~3 m in ~0.25 s), then a full-screen white-out (last frame of `sheet_spike.jpg`, screen ~#ece9e6 fading to normal over ~1 s) with the round banner. Beeps accelerate (same cadence as ours, already implemented xSpHz).
- G07 (rank 8) Planted spike: ours = hex body + `spCore` red core + `spHalo` red additive sprite + `spRing` red torus pulse (L5009-5030, plus floor plate ~L7090 "dark hex plate + red ring + red glow pool"); no halo ramp, no bubble. Target: core colour keeps red/orange for attackers' side if wanted but follow VALORANT's brightening: halo scale 0.9 -> 1.6 and opacity 0.2 -> 0.9 as time left goes 16 s -> 0, bubble sphere (additive fresnel, 0.55 m) from 8 s. Impl: drive `spHalo.scale/opacity` and a new fresnel sphere from `FV.sp.t` in the existing spike tick; 1 sphere draw + 1 sprite. Cost low. Effort S. Acceptance: ref frames at 16 s / 8 s / 4 s left vs ours with FV.sp.t set to the same values (script already proven in `ours_shots.cjs`, `cmp/spike_glow_ramp_ref_vs_ours.png`).
- G08 (rank 4) Detonation: ours = `SFX.boom(); fDetonate(s)` (L11591/11643/5580), kills in 32.5 m, banner; screenshot `ours/08_spike_boom.png` shows the ROUND WIN banner on a normal world frame, no effect. Target: sequence above: arcs + shards + expanding disc over 0.25-0.4 s, then white-out overlay (CSS div, opacity 1 -> 0 over 1.0 s, #f2efe9), screen shake 0.4 s (amplitude 0.04 rad decaying), and the ground shockwave ring to 32.5 m radius visible as a fast alpha-fading disc (0.6 s). Impl: new `spikeBoomFx(pos)` called at the three `SFX.boom()` + `fDetonate` call sites; line-arcs as 10 pooled `Line2`-like quads (3 px wide screen-space via camera-facing quads), shards 40 InstancedMesh quads, CC0 `explosion-particles-sprite-atlas` for the core flash. Cost low (one-off, 2 s). Effort M. Acceptance: ref frames 43.1/43.3/43.7 s of the spike clip vs ours at +0.0/+0.2/+0.6 s after detonation, `cmp/spike_detonation_ref_vs_ours.png`.
- Round start/end banners: exist (ROUND WIN, FIRST BLOOD seen in `ours_sheet.jpg`); VALORANT banners slide in with a thin cyan line wipe. Compare timing in Phase 2 (effort S, low). Buy-phase barrier visual: a translucent barrier cylinder showed in `ours/07` (blue-white vertical stripes cylinder); VALORANT barrier is a subtle hex-grid dome. Check for readability. Effort S.

## 5. HUD/UI motion
- G10 (rank 6) Directional damage indicator: VALORANT shows red arc wedge(s) at the screen edge pointing toward the shooter, ~0.6-1 s fade. Ours: `#dmg` radial red vignette (L244) with no direction. Target: 60-degree wedge #ff4655 alpha 0.7 -> 0, 700 ms ease-out, rotated by (shooter bearing - yaw), up to 3 simultaneous. Impl: `hurt(t, ..)` -> DOM pool of 3 wedges (CSS conic-gradient mask, transform rotate; no per-frame layout). Cost low. Effort S. Acceptance: screenshot with shooter at 90 deg right vs ref.
- G17 (rank 13) Kill banners / multi-kill / ace: ours has ACE/DOUBLE... text (L4442) and the `assets/killbanners` set; ref `sheet_game1` shows the VALORANT kill feed row cyan-highlighted for own kills with agent portraits. Compare banner pop timing (VALORANT: scale 1.2 -> 1 over 120 ms, +line wipe) in Phase 2. Effort M, low.
- Low-health effect: VALORANT has a subtle desaturating red edge at <=30 HP (EST); ours: not verified. Effort S.
- Already present (no gap, per code): ability cooldown ring (conic-gradient L742), ult orb minimap dots (L12550), scoreboard/results, spectate bar, KILLED BY card, flash/concuss overlays.

## 6. POST-PROCESSING / LIGHTING
- Already: ACES + saturation/tint grade patched into the tone-mapping chunk (L3114), baked AO + static sun shadows. No EffectComposer (0 hits): bloom is therefore absent (a real bloom pass is HIGH cost on this GPU: reject; fake it with additive halo sprites on emissives and the G01/G07 cards).
- G15 Bloom-look on emissives (cheap): additive sprite halos on neon/signs/spike/muzzle. Effort S, low. Whole-screen bloom: high risk, do not do (measured GPU-bound, see memory notes).
- G16 Lens flare / sun glare: three Lensflare-style 3-4 sprite chain at the sun, occlusion-tested by one ray per frame; CC0/CC-BY `lens-flares-and-particles` (attribution). Effort S, low. VALORANT only has a very faint sun glow, so low priority.
- God rays / light shafts: add 2-3 additive tall quads per map in doorways with dust-mote texture; effort M, cost med (overdraw). Only on maps where the reference shows them (Ascent mid, Bind hookah). Depth of field in menus: CSS blur on lobby background `lobby-bg.png` (cheap), effort S.

## 7. DEATH and KILL
- G19 (rank 14) Ours: death clip (2 variants) then ragdoll lane (L22208, user-approved 2026-12-03), corpse fade (XDEAD), KILLED BY card + spectate of living teammates (VALORANT shows the killer's view for ~2 s, then the team; the user rule of 2026-10-26 forbids third-person spectate). Gaps: killer's-view replay (2 s) is not implemented (xKL card only); no headshot-specific head snap; no death dissolve (VALORANT bodies persist then vanish quickly with a short dissolve of ~0.5 s). Target: dissolve via `alphaTest` noise uniform on corpse materials over 0.5 s, killer-view = switch camera to killer's eye for 2.0 s with the red outline on the killed-by. Effort M, cost low.

## 8. Other findings from footage
- Enemy outlines: VALORANT enemy highlight = thick red (#ff4655-ish) rim; ours shows a thin red ring on the ground plus emissive outline (ours/04 shows a red ring + bot with outline; OK, compare thickness).
- Kill feed: ours at top right in VALORANT style (`ours/08`), OK.
- Skins: ours has 6 skin collections (Arctic, Ember, Jade, Neon Pulse, Sandstorm, default) but no finishers/kill effects (VALORANT skins have per-kill FX): G22, effort M-L, optional.
- HUD shows weapon in killfeed etc. fine.
