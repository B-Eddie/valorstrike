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
