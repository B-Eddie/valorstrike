# Duelist and initiator ability FX textures (Jett / Reyna / Raze / Yoru / Neon / Iso / Sova / Breach / Skye)

All textures are copied from free effect packs. They are used by `work/duelists_fx_runtime.js`
(embedded in `index.html`) and stored in `assets/fx/duelist/`.

| File in repo | Source | Author | License | URL |
|---|---|---|---|---|
| `vapor1.png` (from `smoke1.png`) | Smoke Vapor Particles | Fupi | CC0 1.0 | https://opengameart.org/content/smoke-vapor-particles |
| `vapor2.png` (from `smoke2.png`) | Smoke Vapor Particles | Fupi | CC0 1.0 | https://opengameart.org/content/smoke-vapor-particles |
| `vapor3.png` (from `smoke3.png`) | Smoke Vapor Particles | Fupi | CC0 1.0 | https://opengameart.org/content/smoke-vapor-particles |
| `vapor4.png` (from `smoke4.png`) | Smoke Vapor Particles | Fupi | CC0 1.0 | https://opengameart.org/content/smoke-vapor-particles |
| `smoke_aura15.png` (from `Smoke15Frames.png`, 15-frame 5x3 sheet) | Smoke Aura | Beast | CC0 1.0 | https://opengameart.org/content/smoke-aura |
| `explosion_atlas.png` (from `explosion_atlas_512x512.png`, 9-frame 3x3 atlas) | Explosion particles sprite atlas | TheJosh (derived from Kenney's smoke particles; Kenney credited as collaborator) | CC0 1.0 | https://opengameart.org/content/explosion-particles-sprite-atlas |
| `arc1.png` (from `lightning_1.png`) | lightning | wreaderror | CC0 1.0 | https://opengameart.org/content/lightning |
| `arc2.png` (from `lightning_2.png`) | lightning | wreaderror | CC0 1.0 | https://opengameart.org/content/lightning |
| `arc3.png` (from `lightning3.png`) | lightning | wreaderror | CC0 1.0 | https://opengameart.org/content/lightning |
| `magic2.png` (from `magic_02.png`) | Particle Pack (80+ sprites) | Kenney (kenney.nl) | CC0 1.0 | https://opengameart.org/content/particle-pack-80-sprites |
| `magic5.png` (from `magic_05.png`) | Particle Pack (80+ sprites) | Kenney (kenney.nl) | CC0 1.0 | https://opengameart.org/content/particle-pack-80-sprites |
| `twirl1.png` (from `twirl_01.png`) | Particle Pack (80+ sprites) | Kenney (kenney.nl) | CC0 1.0 | https://opengameart.org/content/particle-pack-80-sprites |
| `spark1.png` (from `spark_01.png`) | Particle Pack (80+ sprites) | Kenney (kenney.nl) | CC0 1.0 | https://opengameart.org/content/particle-pack-80-sprites |
| `spark4.png` (from `spark_04.png`) | Particle Pack (80+ sprites) | Kenney (kenney.nl) | CC0 1.0 | https://opengameart.org/content/particle-pack-80-sprites |
| `light1.png` (from `light_01.png`) | Particle Pack (80+ sprites) | Kenney (kenney.nl) | CC0 1.0 | https://opengameart.org/content/particle-pack-80-sprites |
| `trace1.png` (from `trace_01.png`) | Particle Pack (80+ sprites) | Kenney (kenney.nl) | CC0 1.0 | https://opengameart.org/content/particle-pack-80-sprites |
| `slash4.png` (from `slash_04.png`) | Particle Pack (80+ sprites) | Kenney (kenney.nl) | CC0 1.0 | https://opengameart.org/content/particle-pack-80-sprites |
| `scorch1.png` (from `scorch_01.png`) | Particle Pack (80+ sprites) | Kenney (kenney.nl) | CC0 1.0 | https://opengameart.org/content/particle-pack-80-sprites |
| `star3.png` (from `star_01.png`) | Particle Pack (80+ sprites) | Kenney (kenney.nl) | CC0 1.0 | https://opengameart.org/content/particle-pack-80-sprites |
| `flare1.png` (from `flare_01.png`) | Particle Pack (80+ sprites) | Kenney (kenney.nl) | CC0 1.0 | https://opengameart.org/content/particle-pack-80-sprites |

Retrieved 15 Dec 2026. Files were copied and renamed only, with no pixel edits. The effect
shader tint and composites them as camera-facing billboards, ground decals and procedural
beam ribbons. Kenney asks for credit (`Kenney.nl`) but it is not required; TheJosh asks for
credit to `Kenney.nl` for the source explosion frames (not mandatory); all packs are CC0 1.0.

## Initiator and Neon/Yoru-fix FX (Sova / Breach / Skye)

This batch uses the same downloaded CC0 image files listed in the table above. No new image
files were downloaded. The runtime composites them through the shared billboard, ground-decal
and beam-ribbon pools:

| Ability FX | Textures used | Source and licence |
|---|---|---|
| Sova Owl Drone, Shock Bolt, Recon Bolt, Hunter's Fury | `magic5.png`, `star3.png`, `flare1.png`, `spark1.png`, `spark4.png`, `arc1.png`, `arc2.png`, `arc3.png`, `light1.png`, `vapor2.png`, `trace1.png` | Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); Fupi `smoke2.png` vapor (CC0 1.0) |
| Breach Aftershock, Flashpoint, Fault Line, Rolling Thunder | `magic5.png`, `star3.png`, `flare1.png`, `spark1.png`, `spark4.png`, `arc1.png`, `arc2.png`, `arc3.png`, `boom` frame of `explosion_atlas.png`, `light1.png`, `vapor2.png`, `scorch1.png`, `trace1.png` | Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); TheJosh `explosion_atlas.png` from Kenney smoke (CC0 1.0); Fupi vapor (CC0 1.0) |
| Skye Regrowth, Trailblazer, Guiding Light, Seekers | `magic5.png`, `star3.png`, `flare1.png`, `spark1.png`, `arc1.png`, `arc2.png`, `light1.png`, `vapor2.png`, `vapor3.png`, `trace1.png` | Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); Fupi `smoke2.png` / `smoke3.png` vapor (CC0 1.0) |
| Neon Fast Lane fix | No texture: procedural GLSL solid wall/core shaders; HighGear/Overdrive/Relay Bolt reuse `magic5.png`, `arc2.png`, `spark1.png`, `spark4.png`, `vapor2.png`, `vapor3.png`, `light1.png` | Kenney (CC0 1.0); wreaderror (CC0 1.0); Fupi (CC0 1.0) |
| Yoru Fakeout fix | Roster Yoru humanoid model from the game's loaded agent kits (no box props); glow layers use `magic5.png`, `vapor3.png`, `light1.png`; Blindside/Gatecrash/Drift reuse `star3.png`, `flare1.png`, `arc1.png`, `arc2.png`, `vapor2.png`, `vapor3.png` | Game roster model; Kenney (CC0 1.0); Fupi (CC0 1.0); wreaderror (CC0 1.0) |

## Initiator and Controller FX, batch 4 (KAY/O / Fade / Gekko / Brimstone)

This batch uses the same downloaded CC0 image files listed in the table above. No new image
files were downloaded. The runtime composites them through the shared `dfx` billboard,
ground-decal and beam-ribbon pools:

| Ability FX | Textures used | Source and licence |
|---|---|---|
| KAY/O Flash/Drive, Zero/Point, Frag/Ment, NULL/cmd, downed husk | `magic5.png`, `star3.png`, `flare1.png`, `spark1.png`, `spark4.png`, `arc1.png`, `arc2.png`, `arc3.png`, `light1.png`, `vapor2.png`, `vapor3.png`, `trace1.png`, `scorch1.png`, `twirl1.png` | Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); Fupi `smoke2.png` / `smoke3.png` vapor (CC0 1.0) |
| Fade Prowler, Seize, Haunt, Nightfall | `magic5.png`, `star3.png`, `flare1.png`, `spark1.png`, `spark4.png`, `arc1.png`, `arc2.png`, `light1.png`, `vapor2.png`, `vapor3.png`, `trace1.png`, `scorch1.png` | Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); Fupi vapor (CC0 1.0) |
| Gekko Mosh Pit, Wingman, Dizzy, Thrash, globule pickup, spike | `magic5.png`, `star3.png`, `flare1.png`, `spark1.png`, `spark4.png`, `arc1.png`, `arc2.png`, `light1.png`, `vapor2.png`, `vapor3.png`, `trace1.png`, `twirl1.png` | Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); Fupi vapor (CC0 1.0) |
| Brimstone Stim Beacon, Incendiary, Sky Smoke, Orbital Strike | `magic5.png`, `star3.png`, `flare1.png`, `spark1.png`, `spark4.png`, `arc1.png`, `light1.png`, `vapor2.png`, `vapor3.png`, `smoke_aura15.png`, `trace1.png`, `scorch1.png` | Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); Fupi vapor (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0) |
| Sova round drone fix, Breach Aftershock wall / Fault Line crack / Rolling Thunder bursts | `magic5.png`, `star3.png`, `flare1.png`, `spark1.png`, `spark4.png`, `arc1.png`, `arc2.png`, `arc3.png`, `light1.png`, `vapor2.png`, `vapor3.png`, `scorch1.png`, `trace1.png`, `boom` frame of `explosion_atlas.png` | Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); TheJosh `explosion_atlas.png` from Kenney smoke (CC0 1.0); Fupi vapor (CC0 1.0) |

## Controller FX, batch 5 (Viper / Omen / Astra / Harbor / Clove) and smoke/wall/body fixes

This batch uses the same downloaded CC0 image files listed in the table above. No new image
files were downloaded. The runtime composites them through the shared `dfx` billboard,
ground-decal and beam-ribbon pools and a small set of procedural ring, arc, dome and column
meshes (no box characters or box props; the only humanoid model is the game's roster KAY/O kit
used for the downed husk).

| Ability FX | Textures used | Source and licence |
|---|---|---|
| Viper Snakebite, Poison Cloud, Toxic Screen, Viper's Pit | `magic5.png`, `star3.png`, `flare1.png`, `spark1.png`, `spark4.png`, `light1.png`, `trace1.png`, `arc1.png`, `arc2.png`, `vapor2.png`, `vapor3.png`, `smoke_aura15.png`, `scorch1.png` | Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); Fupi `smoke2.png` / `smoke3.png` vapor (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0) |
| Omen Shrouded Step, Paranoia, Dark Cover, From the Shadows | `smoke_aura15.png`, `vapor2.png`, `vapor3.png`, `magic5.png`, `star3.png`, `spark1.png`, `spark4.png`, `flare1.png`, `light1.png`, `trace1.png`, `arc1.png`, `arc2.png`, `scorch1.png` | Beast `smoke_aura15.png` (CC0 1.0); Fupi vapor (CC0 1.0); Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0) |
| Astra Gravity Well, Nova Pulse, Nebula, Cosmic Divide | `magic5.png`, `star3.png`, `twirl1.png`, `flare1.png`, `spark1.png`, `spark4.png`, `light1.png`, `trace1.png`, `arc1.png`, `arc2.png`, `vapor2.png`, `vapor3.png`, `smoke_aura15.png`, `scorch1.png` | Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); Fupi vapor (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0) |
| Harbor Cascade, Cove, High Tide, Reckoning | `vapor2.png`, `vapor3.png`, `smoke_aura15.png`, `magic5.png`, `star3.png`, `flare1.png`, `spark1.png`, `light1.png`, `trace1.png` | Fupi vapor (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0); Kenney Particle Pack (CC0 1.0) |
| Clove Pick-me-up, Meddle, Ruse, Not Dead Yet | `smoke_aura15.png`, `vapor2.png`, `vapor3.png`, `magic5.png`, `star3.png`, `flare1.png`, `spark1.png`, `spark4.png`, `light1.png`, `trace1.png`, `scorch1.png` | Beast `smoke_aura15.png` (CC0 1.0); Fupi vapor (CC0 1.0); Kenney Particle Pack (CC0 1.0) |
| Shared dense smoke fix: Brimstone Sky Smoke, Omen Dark Cover, Astra Nebula, Clove Ruse, Viper Poison Cloud | `smoke_aura15.png`, `vapor2.png`, `vapor3.png`, `magic5.png` | Beast `smoke_aura15.png` (CC0 1.0); Fupi vapor (CC0 1.0); Kenney Particle Pack (CC0 1.0) |
| Fade Nightfall rolling wave fix | `vapor2.png`, `vapor3.png`, `smoke_aura15.png`, `magic5.png`, `trace1.png` | Fupi vapor (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0); Kenney Particle Pack (CC0 1.0) |
| KAY/O downed husk fix | Roster KAY/O humanoid kit (game asset), `magic5.png`, `vapor3.png` | Game roster model; Kenney Particle Pack (CC0 1.0); Fupi vapor (CC0 1.0) |
| Breach Aftershock wall fix, Gekko Mosh Pit fix | `magic5.png`, `light1.png`, `flare1.png`, `vapor2.png`, `vapor3.png`, `smoke_aura15.png` | Kenney Particle Pack (CC0 1.0); Fupi vapor (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0) |

## Sentinel FX, batch 6 (Sage / Cypher / Killjoy / Chamber / Deadlock / Vyse)

This batch uses the same downloaded CC0 image files listed in the tables above. No new image
files were downloaded. The runtime composites them through the same shared pooled,
distance-gated `dfx` billboard, ground-decal and beam-ribbon pools. Device bodies use rounded
procedural geometry (Sage's barrier slabs are extruded rounded-rectangle ice segments; Cypher,
Killjoy, Chamber, Deadlock and Vyse use rounded capsule/sphere/cylinder/ring meshes) and no box
characters or box props. New wrappers keep every old sentinel handle and gameplay hook intact.

| Ability FX | Textures used | Source and licence |
|---|---|---|
| Sage Barrier Orb, Slow Orb, Healing Orb, Resurrection | `vapor2.png`, `vapor3.png`, `magic5.png`, `star3.png`, `spark1.png`, `spark4.png`, `flare1.png`, `light1.png`, `trace1.png`, `smoke_aura15.png` | Fupi `smoke2.png` / `smoke3.png` vapor (CC0 1.0); Kenney Particle Pack (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0) |
| Cypher Trapwire, Cyber Cage, Spycam, Neural Theft | `vapor2.png`, `vapor3.png`, `magic5.png`, `star3.png`, `spark1.png`, `flare1.png`, `trace1.png`, `arc2.png`, `smoke_aura15.png` | Fupi vapor (CC0 1.0); Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0) |
| Killjoy Nanoswarm, Alarmbot, Turret, Lockdown | `vapor2.png`, `vapor3.png`, `magic5.png`, `star3.png`, `spark1.png`, `spark4.png`, `flare1.png`, `trace1.png`, `arc2.png`, `boom` frame of `explosion_atlas.png`, `smoke_aura15.png` | Fupi vapor (CC0 1.0); Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); TheJosh `explosion_atlas.png` from Kenney smoke (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0) |
| Chamber Trademark, Headhunter, Rendezvous, Tour de Force | `vapor2.png`, `vapor3.png`, `magic5.png`, `star3.png`, `spark1.png`, `spark4.png`, `flare1.png`, `light1.png`, `trace1.png`, `smoke_aura15.png` | Fupi vapor (CC0 1.0); Kenney Particle Pack (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0) |
| Deadlock GravNet, Sonic Sensor, Barrier Mesh, Annihilation | `vapor2.png`, `vapor3.png`, `magic5.png`, `star3.png`, `spark1.png`, `spark4.png`, `flare1.png`, `trace1.png`, `arc1.png`, `arc2.png`, `smoke_aura15.png` | Fupi vapor (CC0 1.0); Kenney Particle Pack (CC0 1.0); wreaderror `lightning` (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0) |
| Vyse Shear, Arc Rose, Razor Vine, Steel Garden | `vapor2.png`, `vapor3.png`, `magic5.png`, `star3.png`, `spark1.png`, `spark4.png`, `flare1.png`, `trace1.png`, `smoke_aura15.png` | Fupi vapor (CC0 1.0); Kenney Particle Pack (CC0 1.0); Beast `smoke_aura15.png` (CC0 1.0) |

## Batch 7 look fixes (sentinels and deferred polish)

No new image files were downloaded. This batch changes only the runtime builders and their
procedural meshes; every texture above is reused through the same pooled `dfx` layers.

- Sage Barrier: solid jade slabs (no transparent vapor body), mottled front chips and a
  raised core relief; the wall now reads as a solid crystal barrier instead of a flat board.
- Cypher: solid tripwire rod plus glow, a smaller and stronger Spycam cone, and quieter cage rings.
- Killjoy: larger bots, a tighter alarmbot eye, a taller turret and a thicker tracer; the turret
  shot wrapper calls the new builder directly so the tracer keeps its full lifetime.
- Chamber: wider Headhunter and Tour de Force beams/flares; the shot wrappers call the new
  builders directly so the trails keep their full lifetime. Anchor and Rendezvous are staged apart.
- Deadlock: a denser diamond net over a translucent violet barrier, a taller sensor and wider
  blast flares/ground rings.
- Vyse: silver metal Arc Rose petals, a compact bright flash, a more transparent Shear wall with
  front silver/violet thorns, and a fixed local `fx` name shadowing bug in the new Shear builder.
- Viper: Toxic Screen is a curved billowing wall with ragged edges (no neon box edges); the Pit
  cards are redistributed with a lower dome and a wider rim.
- Astra: gentle wavy top, translucent cosmic wall, front-biased stars/nebula and no tall end pillars.
- Harbor: sheared forward water walls, larger foam rolls and a top curl; High Tide emits foam.
- Clove: smaller, darker core blobs with a taller rough top cluster.
- Omen: near-black navy/violet puffs and shadows, with no rings or glow.
- Fade Nightfall: lighter violet crest, crest curl and static/top wisps over a dark rolling wave.
- Gekko Mosh Pit: low goo lobes, a central dome, flying droplets, a wider puddle and green
  smoke/glow cards; it no longer reads as a tall agave plant.
- Breach Aftershock: solid orange fill arc with stronger outer/inner fire edges; the null-material
  crash is fixed.

Benchmark on the 36-group, n=90 offline harness: before median 8.952 ms / p95 14.024 ms;
this build median 9.409 ms / p95 11.082 ms. The p95 is lower than the previous 11.591 ms.

## Batch 7 (look fixes + Tejo)

- Sage Barrier Orb: six-face extruded slabs now use textured vapor material, instanced rough rock
  chips on the front face and chunkier silhouettes; the flat mint read is gone.
- Gekko Mosh Pit: irregular puddle, two-part dome, wide goo splash lobes, droplets, visible smoke
  cards and fewer bright green fingers.
- Viper Toxic Screen: a second outer curved layer, front billows, vertical gas strands and a
  ragged smoky top replace the flat wall; the top glow bar was removed.
- Harbor Cascade: breaking-wave curl and front foam over a translucent water face; the old
  dark inner sheet and opaque curtain edge were removed. Cove keeps its dome with a water-tinted rim.
- Astra Cosmic Divide: star/spark cards start at 18% wall height instead of 3%, removing the
  jagged blue/purple cards along the bottom edge.
- Breach Aftershock: custom tapered wall geometry with a broken top, side flames, fire tongues and
  smoke replaces the rectangular fill and straight top bar.
- Tejo (previously no dedicated module): Special Delivery concuss blast, Guided Salvo missile
  streaks and impact puffs, Stealth Drone scan cone/ring, and Armageddon wave of ground fires and
  smoke, all in pooled dfx layers with distance gating.

Benchmark on the same 36-group, n=90 offline harness: median 8.574 ms / p95 9.612 ms (previous
baseline 9.409 / 11.082 ms).

