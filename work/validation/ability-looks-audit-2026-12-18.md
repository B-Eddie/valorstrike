# Ability looks audit — 2026-12-18

Owner: Eddie B. Scope: all 30 agents x C/Q/E/X (120 abilities), on-screen effect + first-person cast motion.
Commit before this audit: `bcff69c` (main). Evidence sheets: `work/validation/ability-looks/<Agent>_sheet.jpg` (2x2 C/Q/E/X contact sheet) and the 4 per-ability JPGs in the same folder. Before-fix sheets of the five fixed agents: `work/validation/ability-looks/before-fix/`.

## How the screenshots were made

- Real `index.html` served locally, headless Chromium (Playwright 1.66, SwiftShader WebGL2), Ascent, low preset, fixed 480x270 canvas, same camera for every agent and ability: eye height, fixed yaw into the open street, pitch 0.05, 10-12 m target distance. One baseline frame per agent, then C / Q / E / X pressed in order; frames at 350 / 900 / 1700 / 2800 / 4000 ms after the cast input. The contact sheet shows the frame with the largest mean pixel change from the baseline (the active moment); all raw frames were kept for inspection.
- Cast fixtures where the ability needs a precondition: a placed Star for Astra, a soul orb for Reyna, `lastKillT` for Clove C, a corpse for Cypher X, a hurt self for Sage E, a dead ally 3 m ahead for Sage X, a tapped E for Brimstone, placed spots for Tejo E/X, `J.fts` for Omen X. Server-side/maps/collision were not used or changed.
- Limits of the probe (states honestly where an ability could not be demonstrated): trapwire needs two walls (open-space camera cannot place it); a few cast paths require holding a key or a second FIRE that the tap probe does not always reach (e.g. Omen E Dark Cover, Omen X map, Reyna Q/E/X, Yoru Q/E, Iso Q/X, Neon Q, Fade C/E, Hush Q/E, Breach C/Q/X, Brimstone X, Killjoy X, Gekko Q/Turret recast). Those rows say "not visible in the sampled frames" — that is a capture/behaviour gap to re-check, not proof that nothing exists in other views. Sage X was first missed through a stale corpse marker in the probe; after the probe fix it renders correctly (jade veil column, spirit, ground rings).
- References: **[D]** `references/duelists-and-initiators.md`; **[C]** `references/controllers-and-sentinels.md`; **[B2]** `work/validation/ability_reference_batch2.md`; **[B3]** `work/validation/ability_reference_batch3.md`; **[W]** `work/validation/abilities-wiki.json` (wiki numbers); **[P]** `work/validation/abilities-parity.md`; **[E]** `work/validation/effect-review.md`; **[A11]** `work/validation/ability_audit_2026_12_11.md`.

## Ranked wrong list (worst first)

Baseline state at `bcff69c`. `[FIXED]` = changed in this job (before/after in `ability-looks/before-fix/` and `ability-looks/`). Everything else is the follow-up queue. "not captured" = no effect visible in the 0.35-4 s frames at the fixed camera (may be a probe/cast-path limit; re-check before changing).

### Fixed in this job (were the worst 10)

1. Phoenix X Run It Back — full-screen additive orange wash `[FIXED]`
2. Sage E Healing Orb — full-screen white-green orb whiteout `[FIXED]`
3. Sage Q Slow Orb — only white cone shards, no field disc/rim `[FIXED]`
4. Clove E Ruse — glossy hot-magenta candy dome `[FIXED]`
5. Clove Q Meddle — translucent purple glass bubble dome `[FIXED]`
6. Harbor Q High Tide — foam crest floating at roof height `[FIXED]`
7. Harbor C Storm Surge — detached arc floating mid-air, wrong direction `[FIXED]`
8. Harbor X Reckoning — wave not visible (stayed at the caster) `[FIXED]`
9. Reyna C Leer — solid flat purple ball, no eye `[FIXED]`
10. Clove C Pick-me-up — opaque purple floor dome + heavy pink wash `[FIXED]` (dome removed, veil lightened)
11. Phoenix Q Hot Hands — flat neon-yellow slab `[FIXED]` (warm orange-red pool + flames)

### Remaining queue (worst first)

12. Viper E Toxic Screen — hard rectangular lime card with white core
13. Viper Q Poison Cloud — solid glossy neon-green ball
14. Viper X Viper's Pit — black-green screen from inside
15. Viper C Snake Bite — flat lime disc
16. Astra E Nebula — glossy purple ball with pink cone spikes
17. Astra Q Nova Pulse — thin flat violet ring, no pulse
18. Veto X Evolution — white-pink overexposed wash
19. Veto Q Chokehold — flat black disc with white rim
20. Veto C Crosscut — tiny faint white arc, no crimson slash
21. Veto E Interceptor — tiny pink floor ring
22. Deadlock C GravNet — giant zigzag wire across the screen + beam
23. Deadlock E Barrier Mesh — spark dots only, no mesh wall
24. Deadlock Q Sonic Sensor — tiny unreadable blob
25. Miks E Waveform — floating wavy violet rectangular slab
26. Miks Q Harmonize — floating magenta ring, no tether
27. Miks X Bassquake — one faint ring, no shockwave
28. Miks C M-pulse — cast pose only, no pulse field
29. Yoru X Dimensional Drift — flat blue card on the left half
30. Yoru Q Blindside — not captured
31. Yoru E Gatecrash — not captured
32. Iso E Double Tap — hard rectangular striped card
33. Iso Q Undercut — not captured
34. Iso X Kill Contract — not captured
35. Skye Q Trailblazer — giant green glassy sphere with tiger inside
36. Gekko C Mosh Pit — flat neon-green disc
37. Gekko Q Wingman — tiny green speck
38. Gekko X Thrash — camera clips inside the creature
39. Sova C Owl Drone — flat cyan ring, no drone
40. Sova X Hunter's Fury — thin radial star beams, not a wide beam
41. Killjoy C Nanoswarm — tiny flat floor ring
42. Killjoy Q Alarmbot — tiny white speck
43. Killjoy E Turret — glowing pillar, no turret
44. Killjoy X Lockdown — not captured
45. Breach C Aftershock — not captured
46. Breach Q Flashpoint — not captured
47. Breach E Fault Line — very faint crack strip
48. Breach X Rolling Thunder — not captured
49. Brimstone C Stim Beacon — tiny bright cluster
50. Brimstone X Orbital Strike — not captured
51. Fade X Nightfall — flat dark-purple wash
52. Fade C Prowler — not captured
53. Fade Q Seize — tiny dark orb
54. Fade E Haunt — not captured
55. Hush C Flow — flat pink wash
56. Hush X Suspension — tiny pale box
57. Hush Q Flashbulb — not captured
58. Hush E Displacement — not captured
59. Omen Q Paranoia — hard purple star lines over black ball
60. Omen E Dark Cover — not captured
61. Omen X From the Shadows — probe camera under the map
62. Reyna Q Devour — not captured
63. Reyna E Dismiss — not captured
64. Reyna X Empress — not captured
65. Cypher C Trapwire — not captured (needs two walls)
66. Cypher Q Cyber Cage — cage not shown
67. Cypher E Spycam — tiny dot, no camera model
68. Chamber C Trademark — tiny white-gold tripod
69. Chamber E Rendezvous — tiny colourless anchor
70. Raze Q Blast Pack — pack too small/flat
71. Raze X Showstopper — rainbow-camo launcher, not orange
72. Phoenix E Curveball — flat orange disc lollipop
73. Jett C Cloudburst — smooth glassy sphere
74. Neon Q Relay Bolt — not captured
75. Neon E High Gear — sparks but no arm current
76. Waylay Q Lightspeed — sparse pink dots
77. Waylay E Refract — pose only, no light flash
78. Tejo C Stealth Drone — not visible from start camera
79. KAY/O Q FLASH/drive — not captured
80. Vyse C Razorvine — cast pose only, no vine wall
81. Vyse Q Shear — pose only, no thorn wall
82. Vyse E Arc Rose — tiny pale spot, no rose/bloom

Also GOOD-at-cast-motion but reference differs slightly (not ranked): Brimstone Q too yellow, KAY/O C too bright, Clove C veil still strongly violet, Sage Q field simpler than real frost sheet, Phoenix Q lacks bright vein cracks, Harbor C is a low burst rather than a lingering pool.

## Per-ability table

References are cited as [D]/[C]/[B2]/[B3]/[W]/[P]/[A11]; "captured" = the sheet frame and frame time in `ability-looks/<Agent>_sheet.jpg`.

| Agent | Slot | Ability | What it looks like now (captured) | What real Valorant does (reference) | Verdict |
|---|---|---|---|---|---|
| Jett | C | Cloudburst | 1700 ms: large smooth pale-blue glassy sphere with faint wind streaks, 2x2 m | Soft white-blue cloud puff with swirling wind streaks that expands and fades; glassy sphere only for an instant [D §Jett C / B2] | WRONG — reads as a solid smooth balloon, no soft cloud texture |
| Jett | Q | Updraft | 350 ms: both hands sweep down, view lifts; wind burst under the feet is below frame | Hands push down, white wind ring bursts at the feet and lifts Jett ~4 m [D §Jett Q] | GOOD — cast motion clear; ring sits below the camera |
| Jett | E | Tailwind | 350 ms: no world effect, gun idle (first press only arms windup; dash needs second press) | First activation has no animation; second press dashes ~11 m with a white wind streak [D §Jett E / W] | GOOD — matches the two-press rule; dash streak not captured by the tap probe |
| Jett | X | Blade Storm | 2800 ms: hands up with daggers, white swirling wind arcs either side | Ring of five daggers over the hands, wind eddies; FIRE throws a blade [D §Jett X / B2] | GOOD — daggers and swirl read |
| Phoenix | C | Blaze | 1700 ms: tall bright orange-yellow flame wall along the street | Curved wall of orange fire with torn top edge, runs along the aim 1 m to 12 m [D §Phoenix C / A11] | GOOD — wall shape and colour read |
| Phoenix | Q | Hot Hands | 2800 ms (after): warm orange-red molten pool with low flames, cobbles visible; before: flat neon-yellow slab | Thrown fireball bursts into a 4.5 m molten orange pool with bright vein cracks and flames [D §Phoenix Q / A11] | FIXED — was a flat neon slab; now warm pool with flames (still simpler than the real cracks) |
| Phoenix | E | Curveball | 350 ms: small orange-yellow ball with white core and a flat disc halo | Curving red-orange swirling flare with a trailing streak, pop flash [D §Phoenix E / B2] | WRONG — reads as a flat disc lollipop, no swirl/streak |
| Phoenix | X | Run It Back | 900 ms (after): first-person flame hands, world normal; before 1700 ms: whole screen orange-white | Fists/hands ignite with fire and a burning outline, flame marker on the floor, screen-edge fire glow [D §Phoenix X / A11] | FIXED — was an additive wash over the whole lens |
| Sova | C | Owl Drone | 350 ms: flat cyan ring/disc at the launch point, no drone model | Small owl-shaped drone deploys from the arm and hovers (control view from it) [D §Sova C / B3] | WRONG — flat ring, not the drone |
| Sova | Q | Shock Bolt | 350 ms: bow fully drawn (cast pose); bolt not in frame | Bow draw, lightning bolt arrow, 1.5 m inner blast on the floor; 2 bounces [D §Sova Q / W] | GOOD — cast pose captured; flight/burst out of frame |
| Sova | E | Recon Bolt | 350 ms: bow drawn; arrow not in frame | Bow draw, sonar arrow sticks and pulses in 3 rings [D §Sova E] | GOOD — cast pose captured; arrow/rings not in frame |
| Sova | X | Hunter's Fury | 350 ms: star of thin blue radial beams from one point + blue line | Wide blue-white energy beam from the bow, three shots through walls [D §Sova X / W] | WRONG — spiky star, not a wide beam |
| Sage | C | Barrier Orb | 900 ms: pale translucent cyan ice block wall across the street | Four ice blocks (10.4 m, 3 m tall) rising out of the floor [C §Sage C / 11] | GOOD — ice wall reads |
| Sage | Q | Slow Orb | 2800 ms (after): pale blue frost ring, white shards and glowing core on the floor; before: only a few white cones | 3.5 m frosted pale-blue field with ice shards, cold mist and a soft rim [C §Sage Q / A11] | FIXED — field disc/rim now present |
| Sage | E | Healing Orb | 1700 ms (after): small mint-green orb ahead of the player, soft green mist, hands visible; before: white-green whiteout | Small cyan-green orb in the hand + restrained soft aura and a few white motes on the target [C §Sage E / A11] | FIXED — whiteout removed |
| Sage | X | Resurrection | 900-2800 ms: jade veil column, rising spirit, twin ground rings round the fallen ally (baseline probe missed it through a stale corpse marker) | 2 s channel, 1.3 s rise: jade light column and rings, ally rises [C §Sage X / 11] | GOOD — effect present and readable once the probe fixture is correct |
| Reyna | C | Leer | 350 ms (after): violet eye orb with visible pink iris and slit pupil; before: solid dark-purple ball | Floating dark-violet eye with magenta iris, slit pupil, smoky petals [D §Reyna C / B3] | FIXED — iris was inside the shell mesh |
| Reyna | Q | Devour | 350 ms: hands only, no tether/soul stream in frame | Magenta tendril stream from the soul orb into Reyna's chest, 3 s heal [D §Reyna Q / B3] | WRONG — not visible in sampled frames (probe; code has a tether module) |
| Reyna | E | Dismiss | 350 ms: no shimmer or afterimage visible | Body dissolves into a purple shimmer trail, brief invulnerable dash [D §Reyna E / B3] | WRONG — not visible in sampled frames |
| Reyna | X | Empress | 350 ms: no aura/eye glow visible | Violet aura, glowing eyes, fire-rate boost, gun glows [D §Reyna X / B3] | WRONG — not visible in sampled frames |
| Omen | C | Shrouded Step | 1700 ms: dark purple smoke burst around the new position | Dark purple smoke puff, teleport 15 m [C §Omen C / B2] | GOOD — smoke reads |
| Omen | Q | Paranoia | 350 ms: black ball with hard purple star lines | Dark violet orb with shadow trail flying forward [C §Omen Q / B2] | WRONG — hard star lines over a black ball |
| Omen | E | Dark Cover | 350 ms: nothing in sampled frames (tap probe did not place the dome) | Dark smoke sphere 4.1 m, thrown up to 15 m [C §Omen E / B2] | WRONG — not captured; known earlier look was a too-bright cyan ball |
| Omen | X | From the Shadows | 1700 ms: camera under the map showing the underside of geometry (probe path) | Map opens, pick a shadow to teleport into [C §Omen X] | WRONG / cannot judge — probe fixture put the view under the map |
| Killjoy | C | Nanoswarm | 1700 ms: tiny flat ring marker on the floor, no swarm | Magenta nanite field with crystal grid, detonates in 4.5 m [C §Killjoy C / B2] | WRONG — flat marker, no swarm field |
| Killjoy | Q | Alarmbot | 2800 ms: a tiny white speck on the floor | Small yellow/black robot that hunts and detains [C §Killjoy Q / B2] | WRONG — bot not readable |
| Killjoy | E | Turret | 350 ms: bright yellow-white glowing pillar/box | Tripod turret with a spinning gun [C §Killjoy E / B2] | WRONG — glowing pillar instead of turret |
| Killjoy | X | Lockdown | 350 ms: hands only, no device or ring visible | Deployable device with a 32.5 m yellow ring, 13 s windup [C §Killjoy X / B2] | WRONG — not visible in sampled frames |
| Raze | C | Boom Bot | 350 ms: orange-teal bot just leaving the hand | Small wheeled bot with a face, drives forward, bounces off walls [D §Raze C / B2] | GOOD — bot model and launch read |
| Raze | Q | Blast Pack | 350 ms: tiny pale pack in the air, barely readable | Small satchel charge that sticks and detonates [D §Raze Q / B2] | WRONG — pack too small/flat to read |
| Raze | E | Paint Shells | 2800 ms: orange burst on the ground with sparks | Cluster grenade; 4 sub-bursts with orange paint splats [D §Raze E] | GOOD — burst reads (cluster count not visible in the frame) |
| Raze | X | Showstopper | 2800 ms: big green/yellow/teal swirled launcher in first person | Orange rocket launcher in the hands, FIRE flies a rocket [D §Raze X] | WRONG — rainbow-camo launcher, not the orange Showstopper |
| Skye | C | Regrowth | 350 ms: teal-green glow and ground rings around the hands/feet, green mist | Green-teal healing glow around the hand and the healed allies [D §Skye C / B3] | GOOD — glow and rings read |
| Skye | Q | Trailblazer | 900 ms: view sits inside a huge glossy green sphere with the tiger model inside | Chase camera behind a spectral jade tiger; leap = amber-green burst [D §Skye Q / B3] | WRONG — glassy ball wrap, not a chase-cam creature |
| Skye | E | Guiding Light | 350 ms: bright green-white hawk shape with a green trail leaving the hand | Hawk flies out from the hand with a green-white trail, FIRE detonates [D §Skye E / B3] | GOOD — hawk silhouette reads |
| Skye | X | Seekers | 350 ms: green glow at both hands, green streaks; seekers not yet in frame | Three green seeker spirits leave the hands and hunt enemies [D §Skye X] | GOOD — cast glow reads; seekers out of frame |
| Breach | C | Aftershock | 350 ms: hands only; no tremor/burst in any sampled frame | Three charges burst through walls in 3 m after a 2.2 s windup [D §Breach C] | WRONG — not visible in sampled frames (probe; 2.2 s windup) |
| Breach | Q | Flashpoint | 350 ms: hands only; no flare in sampled frames | Bright charge flare through walls after 0.5 s [D §Breach Q] | WRONG — not visible in sampled frames |
| Breach | E | Fault Line | 1700 ms: faint pale-yellow crack strip on the floor running ahead | Glowing yellow fissure rips along the ground | [D §Breach E] | WRONG — present but very low contrast |
| Breach | X | Rolling Thunder | 900 ms: gun raised; no quake wave/cone visible | Wave of quakes in a wide cone, 8 blasts 0.255 s apart | [D §Breach X] | WRONG — not visible in sampled frames |
| Cypher | C | Trapwire | 350 ms: hands only; no wire (open-space camera has no two walls) | Glowing tripwire strung between two wall pods | [C §Cypher C / A11] | WRONG / probe — needs walls; not demonstrated |
| Cypher | Q | Cyber Cage | 4000 ms: tiny cyan marker on the floor; cage not opened in the probe | Tall hollow cylinder 3.72 m radius, 10 m high, white-grey wire mesh with cyan edge | [C §Cypher Q] | WRONG — cage cylinder not shown |
| Cypher | E | Spycam | 350 ms: tiny cyan dot on the floor | Camera body with lens and red light stuck to a wall | [C §Cypher E] | WRONG — reads as a speck, no camera model |
| Cypher | X | Neural Theft | 350 ms: cyan scan ring + red-white highlight on the dead bot | Hologram ring over the corpse, data pulse, reveals enemies | [C §Cypher X] | GOOD — scan/highlight reads |
| Chamber | C | Trademark | 350 ms: small white-gold tripod at 10 m, barely readable | Gold tripod trap with lens, 6 m slow field | [C §Chamber C] | WRONG — too tiny/white to read as the gold tripod |
| Chamber | Q | Headhunter | 1700 ms: gold heavy pistol in the hands | Gold Headhunter pistol, 4 heavy shots | [C §Chamber Q] | GOOD — pistol model reads |
| Chamber | E | Rendezvous | 1700 ms: tiny white-gold anchor on the floor, not a clear gold ring | Gold ring anchor with a lamp; teleport back 18 m | [C §Chamber E] | WRONG — tiny and colourless, no ring |
| Chamber | X | Tour De Force | 350 ms: big black-gold-orange sniper in the hands | Gold/black Tour de Force sniper with a slow field on kill | [C §Chamber X] | GOOD — rifle model reads |
| Brimstone | C | Stim Beacon | 350 ms: tiny bright cluster on the floor at 10 m | Dark canister with amber light + amber ring + sparks | [C §Brimstone C / A11] | WRONG — only a speck, beacon not readable |
| Brimstone | Q | Incendiary | 350 ms: bright yellow-orange fire patch on the floor | 4.5 m orange-red fire pool with flames and black smoke | [C §Brimstone Q] | GOOD — reads as fire (a bit too yellow) |
| Brimstone | E | Sky Smoke | 4000 ms: large grey-brown smoke cluster | Three stacked smoke domes, grey with a warm rim | [C §Brimstone E] | GOOD — smoke mass reads |
| Brimstone | X | Orbital Strike | 350 ms: hands only; no orange target ring or beam in any sampled frame | Orange targeting circle + tall orange-gold laser column | [C §Brimstone X / A11] | WRONG — not visible in sampled frames |
| Gekko | C | Mosh Pit | 350 ms: flat bright green oval puddle with no bubbles/goo lumps | 6 m bubbling yellow-green goo pool | [D §Gekko C / W] | WRONG — flat neon disc |
| Gekko | Q | Wingman | 350 ms: tiny green speck on the floor | Teal critter with a big head that runs to plant the spike | [D §Gekko Q] | WRONG — critter not readable |
| Gekko | E | Dizzy | 350 ms: small green wisp and glow leaving the hand | Dizzy creature with a plasma trail, blinds on contact | [D §Gekko E] | GOOD — launch wisp reads (creature out of frame) |
| Gekko | X | Thrash | 1700 ms: camera clips inside the creature's back/teeth, dark teal/magenta/yellow mess | Chase camera behind the teal Thrash creature; lunge = explosion | [D §Gekko X] | WRONG — camera inside the model, unreadable |
| Yoru | C | Fakeout | 350 ms: large blue-white fake Yoru silhouette with sparkling trail | Blue-white fake echo running forward | [D §Yoru C] | GOOD — silhouette reads |
| Yoru | Q | Blindside | 350 ms: nothing visible in sampled frames | Small blue-white shard flies out and pops | [D §Yoru Q] | WRONG — not visible in sampled frames |
| Yoru | E | Gatecrash | 350 ms: nothing visible in sampled frames | Blue rift line on the floor with an anchor | [D §Yoru E] | WRONG — not visible in sampled frames |
| Yoru | X | Dimensional Drift | 900 ms: flat solid blue vertical card covering the left half of the screen | Mask-like veil, dark desaturated vision with prismatic edges | [D §Yoru X] | WRONG — hard blue rectangle + hard edge |
| Iso | C | Contingency | 350 ms: deep violet wall with bright purple-white hex edges | Wall of violet hex plates | [D §Iso C / B2] | GOOD — strong barrier read |
| Iso | Q | Undercut | 350 ms: nothing visible in sampled frames | Two energy bolts, suppresses on hit | [D §Iso Q] | WRONG — not visible in sampled frames |
| Iso | E | Double Tap | 350 ms: tall striped rectangular purple-blue card in front of the hands | Small soft glowing violet barrier panel | [D §Iso E / B2] | WRONG — hard rectangular card edges |
| Iso | X | Kill Contract | 350 ms: hands only; no purple column | 36 m tall violet energy column, pulls the target into a duel | [D §Iso X / B2] | WRONG — not visible in sampled frames |
| Waylay | C | Saturate | 900 ms: cluster of pale blue-white light shards with a green trail | Exploding prism/refraction flash of light shards | [D §Waylay C / B3] | GOOD — light burst reads |
| Waylay | Q | Lightspeed | 900 ms: a few pink-violet dots and a thin green streak | Bright pink dashed light path, double-tap light-jump | [D §Waylay Q / B3] | WRONG — sparse dots, no light path |
| Waylay | E | Refract | 350 ms: arm reaches out with gold-green markings; no light flash | Brief prismatic light aura, then returns to anchor | [D §Waylay E / B3] | WRONG — pose only, no light flash |
| Waylay | X | Convergent Paths | 900 ms: bright white-cyan path strip on the ground + pale violet streaks left | Glowing corridor path with prismatic clones | [D §Waylay X] | GOOD — path strip reads |
| Fade | C | Prowler | 350 ms: nothing visible in sampled frames | Dark ink prowler creature with tendrils | [D §Fade C] | WRONG — not visible in sampled frames |
| Fade | Q | Seize | 350 ms: tiny dark orb on the floor, barely visible | Dark ink tether knot with tendrils pulling enemies | [D §Fade Q] | WRONG — too small/dark |
| Fade | E | Haunt | 350 ms: hand pose only, no eye orb | Floating eye orb that marks enemies | [D §Fade E] | WRONG — not visible in sampled frames |
| Fade | X | Nightfall | 350 ms: flat dark-purple wash with a tiny pale knot at top centre | Wave of black-violet nightmare energy with spectral eyes from the hands | [D §Fade X] | WRONG — flat wash, no wave/eyes |
| Hush | C | Flow | 1700 ms: pink/magenta wash over the scene, no dome or rings readable | Pale grey-violet sonic dome/rings | [B2 §Hush C] | WRONG — flat pink wash |
| Hush | Q | Flashbulb | 350 ms: nothing visible in sampled frames | Thrown flash bulb that pops after a short fuse | [B2 §Hush Q] | WRONG — not visible in sampled frames |
| Hush | E | Displacement | 350 ms: nothing visible in sampled frames | Short blink/afterimage | [B2 §Hush E] | WRONG — not visible in sampled frames |
| Hush | X | Suspension | 350 ms: tiny pale translucent box near the hand | Pale violet lift field that suspends enemies | [B2 §Hush X] | WRONG — tiny box, not a field |
| Neon | C | Fast Lane | 1700 ms: two tall blue walls with bright blue edges | Two parallel blue energy walls 10 m long with yellow lights | [D §Neon C / B2] | GOOD — walls read |
| Neon | Q | Relay Bolt | 350 ms: nothing visible in sampled frames | Blue-white electric bolt, bounces once, concusses | [D §Neon Q] | WRONG — not visible in sampled frames |
| Neon | E | High Gear | 350 ms: hands with small static sparks, no current arc on the arms | Electric current crackles along the arms, sprint | [D §Neon E] | WRONG — no visible arm current |
| Neon | X | Overdrive | 350 ms: blue-white electric streak shooting from the hands along the ground | Blue-white lightning bolt from the finger, 30 m | [D §Neon X] | GOOD — bolt trail reads |
| Astra | C | Gravity Well | 1700 ms: violet swirl pool with a bright core and ground ripple on the street | Violet starfield well, 5.25 m slow + pull, collapses with a concuss | [C §Astra C / B3] | GOOD — swirl and core read |
| Astra | Q | Nova Pulse | 900 ms: one thin flat violet ring on the ground, pale core | Bright violet star pulse with a white flash core and inner ring | [C §Astra Q / B3] | WRONG — thin flat ring, no pulse volume |
| Astra | E | Nebula | 4000 ms: solid glossy purple bubble with four pink cone spikes round the base | Soft violet starry smoke nebula, no hard edge | [C §Astra E / B3] | WRONG — glossy ball + pink cone spikes |
| Astra | X | Cosmic Divide | 4000 ms: tall translucent purple starfield wall across the street, bright centre seam | 30 m wide starfield wall, violet with stars, splits the map | [C §Astra X / B3] | GOOD — wall and starfield read |
| Viper | C | Snake Bite | 350 ms: flat bright-cyan-green oval disc with small lumps, slightly floating | 4.6 m bubbling acid pool, green-yellow with a darker rim | [C §Viper C / B3] | WRONG — flat green disc, no acid vat look |
| Viper | Q | Poison Cloud | 350 ms: solid glossy neon-green ball with diagonal white sheen bands | Translucent green gas dome, bright core, petal pattern, 6.5 m | [C §Viper Q / B3] | WRONG — glossy solid ball |
| Viper | E | Toxic Screen | 900 ms: tall bright lime-green rectangle with a hard card edge and a white-hot centre | 12 m long, 8 m tall gas wall with ragged top, yellow-green | [C §Viper E / B3] | WRONG — hard rectangular card, white core |
| Viper | X | Viper's Pit | 350 ms: near-black green full-screen murk, thin green gas wisps at the bottom | Large green toxic dome (12 m radius), visible inner gas | [C §Viper X] | WRONG — reads as a black-green screen |
| Harbor | C | Storm Surge | after 2800 ms: low blue wave crest with white foam sitting on the ground ahead; before: detached arc floating left mid-air | 6 m water burst/pool on the ground, nearsights | [C §Harbor C] | FIXED — now grounded at the impact point, facing forward |
| Harbor | Q | High Tide | 900 ms (after): 10 m foam wall rising from the street and advancing; before: wave hovering at roof height | Wall of water 10 m wide, 2.15 m tall, rises from the ground and runs 60 m | [C §Harbor Q] | FIXED — double ground-height offset removed |
| Harbor | E | Cove | 350 ms: translucent blue glassy dome, 4 m, with water highlights | 10 m sphere of water, translucent blue, 3 s | [C §Harbor E] | GOOD — water dome reads |
| Harbor | X | Reckoning | 350 ms (after): wide blue foam wave filling the street ahead; before: hands only, no wave | 21 m wide, 8 m tall blue water wave that runs 34 m | [C §Harbor X] | FIXED — wave now faces and travels forward |
| Clove | C | Pick-me-up | 900 ms (after): violet-pink screen-edge veil, butterflies, lighter edge wash; before: opaque purple floor dome and heavy wash | Pink-violet edge light pillars, hand glow, butterflies, 8 s haste | [C §Clove C / B3] | FIXED — floor dome removed, veil lightened (still a strong tint) |
| Clove | Q | Meddle | 4000 ms (after): flat purple decay swirl with motes on the floor; before: glass dome bubble | Thrown orb breaks into a 6 m decay cloud pool, purple with motes | [C §Clove Q / B3] | FIXED — dome flattened into a ground swirl |
| Clove | E | Ruse | 2800 ms (after): pale lavender-white domes with wavy bands; before: hot-magenta candy domes | 3 smoke spheres, pale lavender-white with wavy purple bands | [C §Clove E / B3] | FIXED — colours desaturated, alpha lowered |
| Clove | X | Not Dead Yet | 350 ms: arm thrown forward, pale lavender burst around the hand | Clove revives at the smoke with a violet burst; FIRE flies | [C §Clove X] | GOOD — cast pose reads; revive burst later |
| Deadlock | C | GravNet | 2800 ms: giant white zigzag wire across the whole screen + tall cyan beam + two pods | Net grenade; on landing a 6.5 m mesh zone slows/crouches | [C §Deadlock C / B3] | WRONG — wire stretched across the screen with beam |
| Deadlock | Q | Sonic Sensor | 350 ms: tiny white-pink blob near the ground far ahead | Small round sensor that sticks to a wall and concusses | [C §Deadlock Q / B3] | WRONG — too tiny to read |
| Deadlock | E | Barrier Mesh | 900 ms: scattered white spark dots on the floor only, no wall | Translucent white energy grid wall with glowing nodes | [C §Deadlock E / B3] | WRONG — nodes only, no mesh wall |
| Deadlock | X | Annihilation | 350 ms: bright blue-white energy glow forming between the hands | Cocoons enemies in a crystal net cocoon, energy burst from the hands | [C §Deadlock X / B3] | GOOD — cast glow reads |
| Tejo | C | Stealth Drone | 1700 ms: nothing visible from the start camera | Small stealth drone with a suppressor burst | [D §Tejo C] | WRONG — not visible in sampled frames (drone likely outside frame; re-check) |
| Tejo | Q | Special Delivery | 900 ms: orange-yellow explosion burst with sparks at the target spot | Two bombs from the sky, orange rocket bursts | [D §Tejo Q] | GOOD — explosion reads |
| Tejo | E | Guided Salvo | 1700 ms: orange target ring on the ground with a low orange dome glow | Orange target marks, then four missiles from the sky | [D §Tejo E] | GOOD — target ring reads |
| Tejo | X | Armageddon | 350 ms: arm thrust forward with yellow-black gauntlet, cast pose | Arm gesture then rapid orange missile barrage | [D §Tejo X] | GOOD — cast pose reads; barrage out of frame |
| Veto | C | Crosscut | 350 ms: character arm with orange wristband + tiny faint white arc on the road far ahead | Crimson slash line 40 m, blinks on it | [B2 §Veto C] | WRONG — tiny arc, no readable crimson slash |
| Veto | Q | Chokehold | 350 ms: flat solid black disc with a thin white rim floating ahead | Dark violet ink orb with tendrils | [B2 §Veto Q] | WRONG — flat black cut-out disc |
| Veto | E | Interceptor | 350 ms: tiny pink ring on the floor | Pink mechanical trap with a hologram | [B2 §Veto E] | WRONG — tiny flat ring |
| Veto | X | Evolution | 350 ms: overexposed white-pink wash with diagonal light rays, scene washed out | Blue-violet energy surge/lightning over the body | [B2 §Veto X] | WRONG — whiteout instead of violet surge |
| KAY/O | C | FRAG/ment | 350 ms: bright yellow-green canister with a big yellow floor ring | Dark grey grenade with a yellow pulse ring, 10 m zone (15 m) | [B2 §KAY/O C] | GOOD — canister + ring read (a bit saturated) |
| KAY/O | Q | FLASH/drive | 350 ms: hands only; flash not visible in sampled frames | Flash grenade with a bright pop + suppression | [B2 §KAY/O Q] | WRONG — not visible in sampled frames |
| KAY/O | E | ZERO/point | 4000 ms: purple suppression dome with grid lines, radial rings and violet haze | Blue-purple suppression field, 15 m dome + rings | [B2 §KAY/O E] | GOOD — field reads well |
| KAY/O | X | NULL/cmd | 2800 ms: violet-orange suppression dome with ring, bright pulses and haze | Purple-orange overdrive aura, rez pulse | [B2 §KAY/O X] | GOOD — field reads |
| Miks | C | M-pulse | 350 ms: both palms out, no visible pulse field at the cast moment | Sonar pulse wave, heals/boosts nearby allies | [B3 §Miks C] | WRONG — cast pose only, pulse not visible |
| Miks | Q | Harmonize | 350 ms: vertical magenta ring floating in front of the palms | Pink waveform tether linking two allies | [B3 §Miks Q] | WRONG — floating ring, no tether |
| Miks | E | Waveform | 350 ms: wavy violet striped rectangular slab floating ~2 m above the street | 14 m tall wall of sound waves rising from the ground | [B3 §Miks E] | WRONG — floating rectangular slab |
| Miks | X | Bassquake | 350 ms: arm gesture + a single pink ground ring at the bottom edge | Giant bass shockwave rings, damage + knockback, 7 pulses | [B3 §Miks X] | WRONG — only one faint ring, no shockwave volume |
| Vyse | C | Razorvine | 350 ms: both hands with white-violet claws out, no vine wall in frame | Bramble wall of razor vines with a purple core | [C §Vyse C] | WRONG — cast pose only, no vine wall visible |
| Vyse | Q | Shear | 350 ms: clawed hand slash pose, no wall/terrain effect | Wall of thorns erupts from the ground along the aim | [C §Vyse Q] | WRONG — cast pose only, no thorn wall |
| Vyse | E | Arc Rose | 2800 ms: tiny pale white spot on the floor at distance | Metallic rose with glowing violet bloom (flash) | [C §Vyse E] | WRONG — too small, no rose/bloom read |
| Vyse | X | Steel Garden | 2800 ms: thorny white-grey brambles with a honeycomb orange-violet floor | Arena of steel thorns, honeycomb prism floor | [C §Vyse X] | GOOD — brambles + honeycomb read |
## Fixes in this job (worst 5 agents: Phoenix, Sage, Clove, Harbor, Reyna)

All changes are visual only, inside `index.html` (section 18 / FX blocks); no maps, collision or server code was touched. Before/after frames use the same harness camera: `ability-looks/before-fix/<Agent>_sheet.jpg` vs `ability-looks/<Agent>_sheet.jpg` and the per-ability JPGs.

| Agent | Slot | What changed |
|---|---|---|
| Phoenix | X Run It Back | `b9FlamePool` (used only by the marker `phxRibMarker`) had additive flame cards spawning 1.2-2.0 m around the camera at full alpha; lowered card heights/sizes/alphas and ground glow. Result: first-person burning hands at 350 ms, street stays readable (no wash). |
| Phoenix | Q Hot Hands | Colour `0xffd8a8` -> `0xbf8758`; lowered `B10_FIRE_FS` ground/cluster alpha. Result: warm orange-red flame pool instead of a neon-yellow slab. |
| Sage | E Healing Orb | Self cast was `pEye()-1.2` (orb and 2.8 m halo around the lens) and `b6SageHeal` orb 0.58 m / halo 2.8; orb -> 0.2 m, core 0.11, halo opacity 0.14 / scale 1.2, self cast target 2.6 m ahead. Result: small mint orb + faint mist, no whiteout. |
| Sage | Q Slow Orb | `b6SageSlowField`: disc material opaque-ish `0xb4e4ee` at 0.36 alpha (scale .97), second disc .86 / .3, added outer and inner frost rim meshes (0.6 / 0.38 alpha), taller shards (0.55-1.3 m), stronger ground glow (.42 -> .56). Result: frosted disc + rims + shards read. |
| Clove | E Ruse | `cvxRuse` colours `0x8a2ad0/0xff8aff` -> `0x7d6ec4/0xcfc0ee`, lighter smoke cards, `B11_DOME_FS` mode-1 alpha 0.60 -> 0.36. Result: pale lavender-white domes with wavy bands. |
| Clove | Q Meddle | `cvxMeddleBurst` dome y-scale 0.78 -> 0.05 and y offset 0.05. Result: flat purple ground swirl with motes instead of a glass bubble. |
| Clove | C Pick-me-up | Removed the `b11Dome` floor ring (1.8); kept velours/butterflies, lightened wash. Result: no opaque purple dome; edge veil + butterflies read (veil tint still noticeable). |
| Harbor | Q High Tide | `hbxCascade`: ground y from ground query only, direction flipped to forward (`ux=-sin yaw, uz=-cos yaw`), root rotation `yaw+PI`, smoke sign fixed, `setPos/move` sets `_ext=1` so the a18 tide tick controls position; `a18Key` Q `ph: P.y||0` -> `0` (ground height was added twice, floating the crest at roof height). Synced `work/agents18_runtime.js` line. Result: 10 m foam wall rises from the street and advances. |
| Harbor | C Storm Surge | `hbxSurge`: ground-clamped p removed (uses real p.y), yaw fallback, calls `hbxCascade` with `dist:-1.4` so the burst sits just in front of the impact point instead of buried in the wall; synced with `hbxCascade` change in `work/duelists_fx_runtime.js`. Result: blue foam crest on the ground at impact. |
| Harbor | X Reckoning | `b11Wave`: root rotation `yaw+PI`, advances 34 m along forward in tick, smoke coordinates aligned with the rotated wave. Result: 21 m wide wave directly ahead. |
| Reyna | C Leer | `reyLeerCast`: iris/ring/irisIn/pupil/glint were inside the shell (z 0.226 < shell 0.24); shell z 0.19, parts moved to z 0.196-0.206, brighter colours. Result: violet eye orb with visible pink iris and slit pupil. |

### Frame time before / after

`AGENTS=Phoenix,Sage,Clove,Harbor,Reyna node work/bench_abil_anim_frame.cjs` (offline page harness, real scene graph, no renderer, median ms per frame, 3 idle x 60 frames + 4 cast windows x 45 frames). `index.before.html` at `bcff69c` vs fixed `index.html`, same machine back to back. The harness numbers are dominated by the fake-DOM/page loop (~33-36 ms), so the comparison matters, not the absolute value.

| Agent | Idle before | Idle after | Cast before | Cast after |
|---|---|---|---|---|
| Phoenix | 33.224 | 32.200 | 34.007 | 34.548 |
| Sage | 34.278 | 34.341 | 44.931 | 44.849 |
| Clove | 33.636 | 36.157 | 35.508 | 36.061 |
| Harbor | 35.183 | 36.250 | 34.806 | 34.545 |
| Reyna | 34.629 | 34.943 | 35.233 | 34.096 |

Within run-to-run noise (idle moves in both directions by the same 1-2 ms; cast medians track). No new per-frame allocation or work was added: all edits change numeric material/colour constants, existing pooled/ticked groups, or add static rim meshes once per cast (Sage Q).

### Function declarations before vs after (proof nothing disappeared)

Regex `function\s+([A-Za-z_$][\w$]*)\s*\(` on `index.html` at `bcff69c` vs the fixed file: 3889 declarations in both (3844 unique names in both). `GONE = []`, `ADDED = []`. Sorted name lists: `/tmp/fns_before.txt`, `/tmp/fns_after.txt` (not committed; reproducible). `index.html` was edited in place, never rebuilt from an old copy.

### Mirror sync

All changed top-level constructs (`sgKey`, `hbxCascade`, `b6SageSlowField`, `b6SageHeal`, `a18Key`, `reyLeerCast`, `b9FlamePool`, `phxHotHands`, `b11Wave`, `cvxPickMeUp`, `cvxMeddleBurst`, `cvxRuse`, `hbxSurge` plus their material constants) were checked against `work/*_runtime.js`: only `work/duelists_fx_runtime.js` held matching pre-edit bodies (`hbxCascade`, `b6SageSlowField`, `b6SageHeal`) and was synced; `work/agents18_runtime.js` had the `a18Key` `ph: P.y || 0` line and was synced. Other `_runtime.js` files only reference the names or hold older independent wrappers, not the FX code.

## Tests

Run against the fixed `index.html` (offline harnesses; `server/node_modules` installed with `npm ci --ignore-scripts` for `three`; `node_modules` is not committed).

| Test | Result | Detail |
|---|---|---|
| `node work/test_cast_fps.cjs` | PASS | 719 checks |
| `QUICK=1 AGENTS=<group> node work/test_ability_anim.cjs` (all 30 agents, 6 groups of 5) | PASS | 715 + 718 + 719 + 716 + 716 + 718 = 4302 checks, RC 0 each. The single full 30-agent run was stopped after ~9.5 min because of the 5-min tool limit; the same checks were run by `AGENTS` groups as the test script allows |
| `AGENTS=Jett,Reyna,Skye,Clove node work/test_ability_anim.cjs` (includes online section through `work/abil_anim_audit_online.cjs` against the in-process server) | PASS | 697 checks, RC 0 |
| `node work/test_ability_first_cast_warm.cjs` | FAIL (pre-existing) | 4 agents report 1 texture upload on the first casts: `xaba-cast-flash<Scene | El 64x64` (Phoenix, Raze, Skye, Chamber). Raze, Skye and Chamber were not edited in this job, so the lazy third-person cast-flash texture is an existing issue at `bcff69c`, not caused by the look fixes. No new shader program was reported for any agent (programs 0). |

Note on `abil_anim_audit_online.cjs`: it exports `online()`; it has no standalone entry point, so its online checks run as section 6 of `test_ability_anim.cjs` (non-QUICK). The 697-check run above covered Jett, Reyna, Skye and Clove; the other agents in its `want0` map (Brimstone, Gekko, Yoru, Hush, Neon, Tejo, Astra) were not run online in this job.
