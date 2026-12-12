# Ability verify results

## Group A: Astra, Breach, Chamber, Clove, Hush (agent report, 12 Dec 2026)

Method: real Chrome (channel chrome, headed), work/ability_look_shot.cjs (first person, tiled frames), a third-person probe (unit staged 4.5 m ahead, `mpFx(unit, agent, key, eye, dir)` relay, back view). Frames are in work/validation/verify_A/. Only the frames listed here were viewed.

| Agent/slot | Checklist item | Result | Frames |
|---|---|---|---|
| Astra star markers (placed) | marker visible at placement point | PASS (small pink diamond on floor, ~9 m) | Astra_StarPlace.jpg |
| Astra C Gravity Well FP/world | violet vortex + gold core + floor ring, collapses and ends | PASS | Astra_GravityWell.jpg |
| Astra Q Nova Pulse | floor ring/ wash, ends | PASS weakly (purple wash visible at 1.4 s, ring thin; eruption peak not isolated by the 4 sample times); a red screen-edge flash shows in frame 1 (source not identified) | Astra_NovaPulse.jpg |
| Astra E Nebula | violet dome with peach inner half-dome, stays | PASS | Astra_Nebula.jpg |
| Astra X Cosmic Divide | wall | NOT CAPTURED (map-line scene not re-shot) | - |
| Astra C/Q/E/X third person | agent-specific posture/effect | FAIL: unit only plays the generic cast pose; for X only a generic red enemy ring shows; Nebula dome not visible from relay (no star) | TP_Astra_*.jpg |
| Breach C Aftershock FP | fist-slam pose, two ground rings + geyser | FAIL: probe shows aim prompt then a burst, gun stays in hand (no prosthetic punch pose), ground rings not visible at 0.5/1.5/2.5 s | Breach_Aftershock.jpg |
| Breach Q Flashpoint FP | cock-back and shove, white-yellow flash through wall | FAIL/NOT VISIBLE: "0 blinded", no flash cone visible; only the flash HUD text | Breach_Flashpoint.jpg |
| Breach C/Q/E/X third person | kneel and slam, arm thrust | FAIL: unit holds a standing two-fists-up idle for the full 4 s; no ground effect from the relay | TP_Breach_*.jpg |
| Chamber X FP and TP | gold rifle, tracer, slow zone | PARTIAL: FP frames captured but not judged in detail; TP shows only generic red ring, no gold effect: FAIL | TP_Chamber_x.jpg, Chamber_TourDeForce.jpg |
| Clove E Ruse | lavender-white half domes with diagonal purple band | PASS (matches the video-derived shader; the batch text says pink-green, contradicting the video note in the code, left as is) | Clove_Ruse.jpg |
| Clove C Pick-me-up / Q / X | pillars on kill, Not Dead Yet revive | NOT VERIFIED: probe setups do not work (dead player spectates a teammate so X never revives; Pick-me-up frames show no pillars). Needs a new setup, not done. | Clove_PickMeUpKill.jpg, Clove_NotDeadYet.jpg |
| Clove third person | posture/effect | FAIL (generic pose, generic red ring for X) | TP_Clove_*.jpg |
| Hush X Suspension colour | pale violet dome, suspended enemy | was FAIL (hot magenta, 0.55/0.05/0.45); fixed to pale violet, re-shot PASS, enemy floats and the dome ends | Hush_Suspension_before.jpg, Hush_Suspension_after.jpg |
| Hush C Flow, Q, E | pale grey-violet dome / flash / blink | NOT VERIFIED: the Flow scene was a dark Leer-blind state (probe artifact), others not judged | Hush_Flow.jpg |
| Hush third person | posture | FAIL (generic pose, generic red ring for X) | TP_Hush_*.jpg |

Common FAIL: relayed third-person casts (mpFx) draw only the generic upper-body cast one-shot and a generic enemy-coloured ring for ultimates; no per-agent posture or effect. Not fixed (large authored work).

Commit: see the commit that adds this file (Hush Suspension colour fix, index.html and work/hush_fx_runtime.js).

## Group E: leftovers from group A (agent report, 12 Dec 2026)

Method: real Chrome (headed), copy of work/ability_look_shot.cjs with SLOWMO=1 (frames land at game time), WALL=1 for Breach (aims at a wall 8-14 m away; without it the cast refuses with "Aim at a wall"). Frames in work/validation/verify_E/ (local). Probe caveat: enemy bots shoot and throw flashes at the player in these scenes, so a red screen-edge vignette (damage) and a full-screen orange flash (bot Phoenix-style flash pop, xFlashScreen sty "phoenix") appear in some frames; this is the "red edge flash" seen in the Astra Nova scene, not an Astra effect. Group A's Breach scenes also missed the bursts: the click comes 1.3 s after the key and the bursts land 2.2 s after the click.

| Agent/slot | Result | Notes |
|---|---|---|
| Breach C Aftershock FP | FIXED, PASS (pose weak) | the Rocklan FusionBlast clips put both hands below the screen (no gun and no arms during the whole equip). Now uses the nade overhand clip set: prosthetic arm swings in at the bottom, gun returns. Burst (a18AfterBoom) checked directly 7 m ahead: yellow floor rings, jagged cracks, gold fireball core. The "rock / dust geyser" of the reference is NOT done (P2G rocks added in a trial did not show and were dropped). Fault Line and Rolling Thunder clips still the Rocklan ones: hands partly off-screen in the Fault Line equip, gun stays in hand through Rolling Thunder (not fixed). |
| Breach Q Flashpoint FP | FIXED, PASS | hawk-flick clip set instead of the FlashBang clips. The flare (a18Flare 7 m: white core, radial rays, thin blue ring) checked directly; cast at a wall flashes the caster too (full orange-white screen, "0 blinded" when no bot is in the cone). |
| Chamber X Tour De Force FP | PASS (not fully) | orange-gold hands hold the sniper, HUD "Tour De Force"; the shot tracer / slow field on a kill were not captured |
| Chamber X third person | handled by commit 7f584533 (per-agent coloured remote ult rings); not re-shot here |
| Astra X Cosmic Divide | PASS | long violet starfield wall with sparkles, stays 8 s+ |
| Astra Q Nova Pulse | PASS weakly | violet charge ring then a violet floor wash that fades; no vertical eruption column (reference expects one) |
| Astra red edge flash | explained | bot damage vignette in the probe, not an Astra effect |
| Clove C Pick-me-up | PASS | needs J.lastKillT set (the probe now does): violet edge glow, both hands out, 150 HP overheal |
| Clove X Not Dead Yet | FIXED, PASS | the key handler dropped every key but E while dead, so X from the death view never cast. Offline X now reaches the revive check. Frames: dead view with violet column and butterflies, revive to 100 HP, "BACK - GET A KILL OR ASSIST IN 10 S", violet edge. Online is not changed (needs the server). |
| Hush C Flow | PASS | not a smoke dome as batch 2 says: the code (from the wiki) is a launch pad. FP: both hands out, violet pad ring at the feet, then the 17 m dash. The group A dark frame was a probe artifact |
| Hush Q Flashbulb | PASS (partly) | pop flashes the caster (full-screen cream-orange) at close range; the glass-shard look was not isolated |
| Hush E Displacement | PASS | magenta ring arcs at the departure spot; arrival ring |
| Hush abilities FP pose | FAIL, not fixed | gun stays in hand for all Hush casts (no authored ability arms for the a18 agents) |
