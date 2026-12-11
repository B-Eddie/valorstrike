# ASSETS.md - sources for the polish work (Phase 1 research)

Downloaded = in `~/valorstrike-wip/polish/assets/<category>/<slug>/` (data files only, checked with `file`; nothing executed; 50 MB total; zips NOT extracted yet, extract in Phase 2 into an empty dir and use `unzip -d`, never run anything inside).
All OpenGameArt pages: https://opengameart.org/content/<slug>. Licence read from the page's licence field on 2026-12-10.

## Downloaded (CC0 unless noted)
| Item | Slug / URL | Author (OGA user) | Licence | Size | Serves gap |
|---|---|---|---|---|---|
| Muzzle flash particle sheet (512x128, RGB, 4 frames) | muzzle-flash-particle-sheet | Snabisch | CC0 | 15 KB | G01 muzzle flash (use as additive sprite sheet; black bg = additive) |
| 16 toon muzzle flashes (zip + 1024 preview) | 16-toon-muzzle-flash | tir2 | CC0 | 1.7 MB | G01 (stylised, closer to VALORANT's flat-shaded flash) |
| Gun muzzle flash effects fire/ion/melee (zip, collage, smk jpgs) | gun-muzzle-flash-effects-fire-and-ion-and-melee | rc_art | CC0 | 2.6 MB | G01 muzzle smoke wisps, G02 |
| Spent bullet casing (16x16 sprite) | spent-bullet-casing | FiveBrosStopMosYT | CC0 | 4 KB | G03 shell ejection (sprite fallback; a 3D casing is a 6-vertex cylinder in code, no asset needed) |
| Spark sprite strip, 9 frames 288x32 | spark-effect | (OGA user, see page) | CC0 | 8 KB | G04 impact sparks (metal) |
| Explosion particles atlas 1536x1536 + 512 | explosion-particles-sprite-atlas | Snabisch | CC0 | 2.3 MB | G08 spike detonation fireball/smoke |
| Explosion sheet boom3 1024x1024 | explosion-sheet | paul5473 | CC0 | 0.4 MB | G08 detonation core flash |
| Smoke particle assets (zip 13 MB, previews) | smoke-particle-assets | raoulwb | CC0 | 14 MB | G05 impact dust puffs, G06 footstep puffs, smokes |
| Smoke puff small sprites | smoke-puff | AntumDeluge | CC0 | 8 KB | G05/G06 (tiny, cheap) |
| Smoke / vapor particles (4 PNG) | smoke-vapor-particles | (see page) | CC0 | 0.6 MB | G05/G06/G11 |
| Bullet hole decals (512x512, 1011x588) | bullet-decal | scratchwolf8 | CC0 | ~1.3 MB | G04 bullet holes per surface (current hole is a canvas drawing, bfxHoleTex) |
| Blender particle effects previews + volumetric zip | 25-special-effects-rendered-with-blender | tinyboat | CC0 | 25 MB | G11 ambient dust/god-ray cards (check frames before use) |
| Caustics with colour split | caustics-with-color-split | medicinestorm | CC0 | 0.6 MB | G12 water caustics (Pearl/Breeze) |
| Lens flares and particles (3 zips) | lens-flares-and-particles | pauliuw | **CC-BY 3.0** | 1.3 MB | G16 lens flare. ATTRIBUTION: credit "pauliuw (OpenGameArt)" + link in models/LICENSES.txt |
| Snow flakes sprite | snow-flakes | qubodup | **CC-BY 3.0** (page lists several licences: pick CC0 variant if the file offers it, else credit) | 0.25 MB | G11 Icebox snow. ATTRIBUTION as above |

## Candidate sources found, NOT downloaded (blocked / needs click-through; do not work around)
| Item | URL | Licence | Why not fetched | Serves |
|---|---|---|---|---|
| Kenney Particle Pack (80 sprites) | https://kenney.nl/assets/particle-pack | CC0 | download endpoint returns "forbidden" to scripts; user can click "Continue without donating" in a browser and drop the zip into polish/assets/ | G01/G04/G05/G08 |
| Kenney Smoke Particles (70) | https://kenney.nl/assets/smoke-particles | CC0 | same | G05/G06 |
| Kenney Foliage Sprites (50) | https://kenney.nl/assets/foliage-sprites | CC0 | same | G11 leaves |
| Kenney Impact Sounds (130) | https://kenney.nl/assets/impact-sounds | CC0 | same | G04 per-surface impact sounds |
| Quaternius Universal Animation Library 2 (130+ clips: melee combos, parkour/climb, zombie loco, etc., same rig family as the 19-clip UAL in models/agent_anims.glb) | https://quaternius.itch.io/universal-animation-library-2 (info: https://quaternius.com/packs/universalanimationlibrary2.html) | CC0 (Standard free version) | itch.io download needs an interactive click; the original UAL is what agent_anims.glb already is | G20-G24 third-person per-action clips (see GAPS section 2) |
| ambientCG decals (Leaking / RoadLines / Manhole, 127 decals, CC0; no bullet holes) | https://ambientcg.com/list?type=decal | CC0 | not useful for bullet holes; skipped | - |
| Poly Haven / ambientCG tileable dust, dirt, concrete roughness | https://polyhaven.com , https://ambientcg.com | CC0 | not needed for this phase | optional G12 |

## Copyrighted: not fetched (links)
User decision: do NOT download these. Phase 2 agents paste the marker comment at the code location, then implement the procedural / CC0 fallback so the game works without the file. Only links to where the real thing is visible are recorded (Riot's own wiki shows reference imagery/video; no site hosting rips was linked or fetched).

| # | What | Where it is visible | Code location (index.html, anchors as of 2026-12-10) | Gap |
|---|---|---|---|---|
| A1 | VALORANT per-weapon muzzle flash sprites / VFX | https://wiki.playvalorant.com/en-us/Weapons | `vmFire()` (~L4318, `muzzle` Sprite + `flTex` ~L4314) and the per-weapon wrapper ~L4716 | G01 |
| A2 | VALORANT tracer / bullet trail VFX | https://wiki.playvalorant.com/en-us/Weapons | `bFx()` tracer pool (`BFX.t`, ~L3534 / L3572) | G02 |
| A3 | VALORANT bullet-hole decals + impact puff sprites per surface | https://wiki.playvalorant.com/en-us/Weapons | `bfxHoleTex()` (~L3511), `bfxInit()` spark/decal materials (~L3525) | G04 |
| A4 | VALORANT shell casing model + eject VFX | https://wiki.playvalorant.com/en-us/Weapons | new `shellFx` next to `vmFire()` (~L4318) | G03 |
| A5 | VALORANT spike detonation VFX (white bubble, lightning arcs, black shards, white-out) | https://wiki.playvalorant.com/en-us/Spike | `fDetonate(s)` (~L11645, FV spike logic) and `SFX.boom()` call sites L5580 / L11591 / L11643 | G08 |
| A6 | VALORANT spike model + plant/beep sounds | https://wiki.playvalorant.com/en-us/Spike | spike hex build block ~L5009-5030 (`spCore`, `spHalo`, `spRing`); beep cadence `xSpHz` ~L5017 | G07 |
| A7 | VALORANT hit-marker / headshot / body impact sound set | https://wiki.playvalorant.com/en-us/Gameplay | `.x-hm` CSS ~L657 and the hit SFX in `hurt`/`SFX` (grep `SFX.hit`); `GA_MANIFEST` ~L30382 | G09 |
| A8 | VALORANT footstep / landing sounds per surface | https://wiki.playvalorant.com/en-us/Gameplay | `botStep()` ~L9150, `SFX.step` ~L2783 | G06 |
| A9 | VALORANT directional damage indicator art | https://wiki.playvalorant.com/en-us/Gameplay | `#dmg` CSS ~L244 (radial vignette only) | G10 |
| A10 | Per-agent third-person hurt / death / equip clips beyond the shipped Rocklan sets | https://wiki.playvalorant.com/en-us/Agents | `XUB_ST` map ~L4793, `xUbDead` ~L4935 | G20-G24 |

Ready-to-paste comments (exact required form):

```
/* ASSET NOT DOWNLOADED (copyrighted, Riot Games): per-weapon muzzle flash sprites -> https://wiki.playvalorant.com/en-us/Weapons ; serves gap G01 ; using procedural/CC0 fallback: CC0 muzzle sheet (muzzle-flash-particle-sheet) + 2-card additive flash per weapon class */
/* ASSET NOT DOWNLOADED (copyrighted, Riot Games): bullet tracer VFX -> https://wiki.playvalorant.com/en-us/Weapons ; serves gap G02 ; using procedural/CC0 fallback: camera-facing additive quad streak, 0.5 m long, per-weapon colour */
/* ASSET NOT DOWNLOADED (copyrighted, Riot Games): bullet hole decals and per-surface impact puffs -> https://wiki.playvalorant.com/en-us/Weapons ; serves gap G04 ; using procedural/CC0 fallback: CC0 bullet-decal + smoke-puff sprites tinted per surface */
/* ASSET NOT DOWNLOADED (copyrighted, Riot Games): shell casing model and eject VFX -> https://wiki.playvalorant.com/en-us/Weapons ; serves gap G03 ; using procedural/CC0 fallback: instanced 6-sided brass cylinder with ballistic arc and floor rest */
/* ASSET NOT DOWNLOADED (copyrighted, Riot Games): spike detonation VFX -> https://wiki.playvalorant.com/en-us/Spike ; serves gap G08 ; using procedural/CC0 fallback: expanding white sphere shell + CC0 explosion atlas + black shard quads + white-out overlay */
/* ASSET NOT DOWNLOADED (copyrighted, Riot Games): spike model and plant/beep sounds -> https://wiki.playvalorant.com/en-us/Spike ; serves gap G07 ; using procedural/CC0 fallback: existing procedural hex spike + glow ramp driven by time left */
/* ASSET NOT DOWNLOADED (copyrighted, Riot Games): hit-marker, headshot and body impact sounds -> https://wiki.playvalorant.com/en-us/Gameplay ; serves gap G09 ; using procedural/CC0 fallback: WebAudio synthesised ticks (existing SFX) */
/* ASSET NOT DOWNLOADED (copyrighted, Riot Games): per-surface footstep and landing sounds -> https://wiki.playvalorant.com/en-us/Gameplay ; serves gap G06 ; using procedural/CC0 fallback: existing synthesised steps + dust-puff sprite per surface */
/* ASSET NOT DOWNLOADED (copyrighted, Riot Games): directional damage indicator art -> https://wiki.playvalorant.com/en-us/Gameplay ; serves gap G10 ; using procedural/CC0 fallback: CSS conic/arc wedge rotated to the shooter bearing */
/* ASSET NOT DOWNLOADED (copyrighted, Riot Games): extra per-agent third-person animation clips -> https://wiki.playvalorant.com/en-us/Agents ; serves gap G20 ; using procedural/CC0 fallback: Quaternius UAL2 clips retargeted onto the existing rig */
```
Note: the repo already contains Riot-derived native FP / Rocklan clips (models/valorant/animations/*.glb, 271 MB); those are not touched by this list.
