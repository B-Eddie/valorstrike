# Kingdom Archives integration - gap audit (content-ka branch, 2026-11-27)

Scope: what was downloaded from kingdomarchives.com (KA), what shipped into the game, and the
grounded list of gameplay gaps that remain. Assets (c) Riot Games, sourced via the KA fan site
(models/valorant/SOURCES.md); no rights are claimed or cleared beyond what those files state.

## Downloads (storage, separate from shipped payload)

| Category | Catalog | Stored | Where |
| --- | --- | --- | --- |
| Playercards | 1,039 catalog rows = 1,037 real cards + 2 misparsed size rows (VALORANTCard_small/wide) | 1,037 cards x 3 sizes + index.json | assets/playercards/ (shipped, lazy) |
| Kill banners | 94 sets | 999 files + sets.json (imgs/audios/swap maps) | assets/killbanners/ (shipped, lazy) |
| Voicelines (events) | 382 in-game event mp3s | all 382 + index.json | assets/voicelines/ (shipped, lazy) |
| Voicelines (full mirror) | 13,344 files | all 13,344 (~877MB) | GitHub Release asset ka-voicelines-full.tar.gz on B-Eddie/valorstrike (checksum-verified after upload); moved OFF the ka-voicelines-full orphan branch because it made every Vercel build clone ~4 min |
| Homescreen videos | 57 (YouTube embeds) | all 57 downloaded (yt-dlp, work/download_homescreens.py) and transcoded to muted 960x540 mp4s | assets/homescreens/<id>.mp4 (shipped, lazy) + the 57 thumbnail stills as poster/fallback |
| Device/creature models | wingman, dizzy, thrash, mosh-pit, sonic-sensor, gravnet, razorvine, baby-* + 34 earlier models | .glb + .json sidecars | models/valorant/ (shipped, loaded on demand) |

## Shipped features (this branch)

1. Profile playercard picker (1,037 cards) + selected card art on the Profile tab.
2. Profile kill-banner picker (94 sets) with in-picker preview; in-match banner + audio on your kills.
3. Event voicelines (kill / triple / ace / headshot / death) through the GA audio runtime.
4. Lobby homescreen video rotation: 57 local mp4s over their stills (reduced-motion and failed loads keep the still).
5. Real glb device/creature models replacing procedural placeholders for Gekko (wingman, dizzy,
   thrash), Deadlock (sonic-sensor, gravnet) and Vyse (razorvine), with run/idle clips driven by
   the fx game-dt tick; procedural visuals remain as instant placeholder and load fallback.

## Remaining gaps (grounded, not closed by this branch)

1. Golden Gun model: CLOSED (this branch): the downloaded golden-gun.glb now replaces the
   first-person Sheriff viewmodel while the powerup is active (models/valorant/golden-gun.json
   constraints + Ghost FP/GN clips, Gold/Tritium materials applied from that config); the original
   gold tint (d34e57a) remains the fallback on any load failure. Third-person model not tinted
   (accepted v1 limit).
2. Veto FP ult binding: CLOSED (365574e, hardened 5a5da6a): while Evolution is active the FP rig
   builds from veto-fp-ult.glb (xvFPArmsOverride hook); offline + online transitions covered,
   race-tested (work/test_veto_fp_ult.cjs). Third-person model not swapped (accepted v1 limit).
3. Gekko globules: CLOSED (this branch): a18Glob(k, fxHandle) spawns the baby-wingman /
   baby-dizzy / small mosh-pit glb at the creature's end position until the reclaim timer
   returns the charge (game-dt via vtxPush). Covered by work/test_ka_globules.cjs.
   baby-thrash.glb remains unused: Thrash has no reclaim path in this codebase (mechanics
   parity question, out of scope here).
4. Mosh pit: CLOSED (this branch): gkxMoshThrow rides the arc as mosh-pit.glb; the landed pool
   keeps the procedural goo (zone readability) with the model in the middle.
5. Homescreen videos: CLOSED (this branch): all 57 are local muted mp4s, played as the lobby
   background over their stills; see the Downloads table.
6. Newer-agent device coverage, per ability: CLOSED (this branch). Every downloaded device glb
   is now wired; coverage by work/test_ka_devices2.cjs (attach + cleanup per cast).
   - Wired in the final pass: Vyse E arc-rose.glb (kadStatic on vyxArcRose), Deadlock C
     barrier-mesh.glb (follows the live wall's centre node via the dlxBarrierState wrap;
     the wall gameplay indicator stays procedural), Deadlock X annihilation.glb (kadCreature
     on the dlxAnnihilation projectile; the detain cocoon stays procedural), Tejo C
     stealth-drone.glb (new kadSdrone fly handle the a18Orb throw carries, then hovers for
     sdrone.life; the reveal pop mechanic is untouched).
   - No model exists anywhere (procedural is the correct implementation): Tejo Q Special
     Delivery / E Guided Salvo / X Armageddon, Vyse Q Shear, Waylay (all four abilities are
     light effects, no device geometry), Veto C Crosscut.
   - Wired earlier on this branch: Gekko wingman/dizzy/thrash/mosh-pit/baby-*, Deadlock
     sonic-sensor / gravnet, Vyse razorvine, Veto veto-fp-ult (FP arms).

## Verification state

- Golden Gun + homescreen videos: index.html patched in place via work/_apply_bw_golden_lobby.py
  (the page's hand-edited G20 hit-reaction block is not in work/, so install_valorant.py would drop
  it); the script is idempotent. Golden config clips/materials resolve against the GLBs (static
  check); the 57 mp4s ffprobe clean.
- node tests: test_global_names, test_audio_valorant, test_fx_modules_real, test_agents18, test_ka_globules, test_ka_devices2, test_veto_fp_ult, test_veto_evo_client, test_fp_native, test_gun_draw_warm pass; index.html parses (13 inline scripts, 0 bad). test_game_rules fails on "5v5 defuse window" identically at HEAD (pre-existing).
- Vercel preview: see parent report for screenshot-verified checkpoint (playercard picker,
  banner picker + preview overlay, lobby bg, device models). Branch previews required widening
  the project's Ignored Build Step to include content-ka (restored to main-only after verify).
- Merge to main: NOT done; held for checkpoint review.
