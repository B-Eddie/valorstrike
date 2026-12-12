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

## Group C (Veto, Viper, Vyse, Waylay, Yoru), run 12 Dec

Probe: a copy of work/ability_look_shot.cjs with Veto/Vyse/Yoru/Waylay/Viper scenes, real hardware Chrome, fresh page per scene, plus the third-person probe (tp.cjs). Why earlier agents saw nothing for Veto / Vyse / Yoru: the probe aimed level, so the small Crosscut disc, Arc Rose and Razorvine marker landed 14-20 m away and were a few pixels; the Shear trap and Fakeout decoy are triggered by a bot, and the pinned bot at 10 m popped the decoy at once. Not missing effects (except the real bugs below).

| Agent/slot | Result | Notes |
|---|---|---|
| Veto C Crosscut | PASS | blue swirl disc with wisps at the marker (pitched down to see it); teleport recast moves the caster, cyan column visible. No cast hand pose (gun stays in hand) |
| Veto Q Chokehold | PASS (weak) | dark pool with blue rim and violet tendrils at 0.4 s; pool is removed as soon as a bot is in range (by design), snare look not isolated |
| Veto E Interceptor | PASS | pink placement ring, teal device, white beam at a projectile/bot, faint green scan ring |
| Veto X Evolution | PASS | red crystal rays over the screen as in the reference sheet (ve_sheet); hand pose not checked |
| Vyse C Razorvine | FIXED, PASS | placement shows a violet ring (stealth marker); activated field was a huge pale grey slab (the real razorvine.glb with its "Inactive" material). Now tinted dark steel with a violet glow, shows the vein bed (purple ground with orange-gold specks), matches vy_sheet |
| Vyse Q Shear | FIXED, PASS | nothing at all was visible after the cast (invisible armed trap): now an owner-visible violet footprint ring, removed when it fires. Wall was pale lavender; now deep indigo-blue with violet and magenta streaks and a warm top edge like vy_sheet |
| Vyse E Arc Rose | PASS | rose at the wall, full-screen warm white flash on trigger |
| Vyse X Steel Garden | FIXED, PASS (weak) | the visual was bound to the 4.4 s windup ring and vanished at 4 s, before the 8 s jam: now lives windup + jam, vines grow over the windup, denser thorns. Silver/magenta vines are thin; no glowing field |
| Yoru C Fakeout | FIXED, PASS (weak) | the figure spawned at the camera (screen filled navy for 0.5 s): now steps out 1.6 m ahead and walks away; flat navy mannequin, no electric rim, flash on expiry not isolated |
| Yoru Q Blindside | PASS (flash only) | white flash on bounce; the orb in flight was not seen |
| Yoru E Gatecrash | FIXED, PASS (weak) | small blue ring and spark anchor matches the reference; teleport had only a burst at the departure spot: now a full-screen cyan burst with a dark centre and the swirl at the arrival |
| Yoru X Dimensional Drift | PASS (weak) | world tinted blue, "Dimensional Drift" label; not blue-black, no mask overlay |
| Waylay X Convergent Paths | FIXED, PASS | beam was cut off the instant its 1.6 s windup ended (lanes bound to a plane released at windup end), so it showed for one frame. Now violet and chartreuse lanes for ~3 s. FIRE clicked during the windup does not cancel the cast (checked with a click 1.3 s in: lanes appear) |
| Viper Q Poison Cloud / E Toxic Screen / X Viper's Pit exterior | FIXED (colour), FAIL (look) | bodies were near-black green balls; now a visible toxic green dome. Still a flat opaque smooth dome: no swirl, no glow core marker as in the reference |
| Third person, all five | FAIL (effects) / PASS (pose) | per-agent cast poses from commit 7f584533 show (hands up + ring + halo). The relayed effects are missing: Waylay beam, Viper pit/cloud, Yoru gate, Vyse wall (a gold column shows for Shear), Veto marker are not drawn for other players |

Not verified: Veto/Vyse/Yoru/Waylay/Viper first-person cast hand poses (the gun stays in hand for the a18 agents), Waylay C/Q/E, Viper C/E, Vyse E recharge. Commits: fdbfc63b (Vyse), a46257ec (Yoru, Waylay, Viper).

## F2: third person (what other players see), Neon / Breach / Astra / Chamber extras
Frames: scratchpad f2/shots (TP_<Agent>_<key>.png, oblique camera 0.9 rad, 0.6 s and 1.1 s after the relayed cast mpFx), shots_b (Breach X 5 frames), shots_n (Astra Nebula, Chamber X). Kill switch for all of it: ?notppose.
| Item | Result |
|---|---|
| Neon X Overdrive TP | PASS: 20 s hold of the flat open hand (pose held at 85 % of the palm style while M.xod runs), blue glow + random palm crackles at the hand, activation burst (neoxOverdrive), and every shot the unit fires during the ult (bFx from a bot tracer or net shot near the unit) is a lightning beam from the hand instead of a gun tracer. Seen with synthetic bFx shots; not seen with a real online Neon. |
| Breach / KAY/O / Vyse slam kneel | PASS (modest): the crouch flag is held while the slam style runs, so legs bend and the torso leans with fists low (Breach X frames); not a full knee-down kneel (uses the crouch clip). |
| Astra Nebula remote | PASS offline-simulated: netSyncSmokes now binds asxNebula (violet hollow sphere, warm core) to a server smoke row whose owner is Astra (agent from row ag or roster e.o), hides the smoke body, ends with the row. Row driven by a synthetic netSyncSmokes call; the e.o roster lookup is untested online. |
| Chamber X remote | PASS: gun gets the Tour De Force gilding (violet glow + gold shards) and his next 5 shots (20 s) are the heavy gold-violet chxTdfShot tracer. Gold ring from MP_ULTC already existed. |
| Phoenix fire form | seen: fists-raised X pose, flame ring; fire form itself not re-verified. |
| Oblique X shots, 26 agents | Looked at all: lift/raise = both arms overhead (Astra, Clove, Harbor, Miks, Hush, Fade, Reyna, Deadlock, Veto, Phoenix, Waylay), channel = open hands at chest (Sage, Omen, Skye, Yoru), palm/wrist/shoulder one arm out (Iso, Chamber, Tejo, Brimstone, Raze); no arm-through-body, hands do not float. Not individually verified: finger shape of every open hand at this camera size, KAY/O/Vyse slam crouch (figure cropped out of frame). C/Q/E strips were looked at for Breach, Sage, Phoenix, Reyna only (stock guard pose for most casts, as before). |
Not mirrored into work/ability_anim_runtime.js (the new block lives only in index.html; install_valorant.py would drop it).

---

## Group B: Reyna, Sage, Skye, Sova, Tejo (first and third person, 12 Dec 2026)

Real hardware Chrome, fresh page per cast, offline Ascent, frames in `work/validation/verify_B/`. Third person via mpFx on a pinned unit (tp.cjs recipe). Commit with the fixes below.

| Ability | Result | Notes |
|---|---|---|
| Reyna Q Devour FP | PASS | hand sweeps in at ~100 ms, purple thread from the orb to the chest, HP ticks up; was only judged on a round-end contaminated run before |
| Reyna E Dismiss FP | PASS | purple screen wash 1.5 s, gun lifts and drops back |
| Reyna X Empress FP | PASS (weak) | violet edge glow + HUD label, hands raised; no flames on the hands |
| Reyna Q TP | FIXED | the heal ring under her was Sage jade; now purple |
| Reyna E TP | FIXED | nothing showed for Dismiss; now a purple ring + body glow for 1.5 s |
| Reyna X TP | PASS | arms up, purple ring + halo (MP_ULTC) |
| Sage C Barrier FP | PASS | two-handed place, teal wall rises with segments |
| Sage Q Slow Orb FP | PASS | overhand throw, orb, shards + mist field |
| Sage E Healing Orb FP | PASS | open palm orb held, hp ticks 40 to 100 over 5 s; self-cast push gesture seen. The healed ally's jade aura is faint in daylight; the motes were small white dots and are now larger jade-white (sgxHeal, 16 motes, stronger aura) |
| Sage X Resurrection FP/TP | PASS | arms up with the orb for the whole channel, column + floor ring, corpse lifts inside the column, shard burst, gun back |
| Sage X revived player's own view | PASS (seen) | jade flash, camera starts low looking up and settles in about 1.5 s |
| Skye Q Trailblazer | PASS | green controlled creature view, HUD hint, lunge |
| Skye E Guiding Light | PASS | held fire steers the hawk (green wing streak), both hands out |
| Skye X Seekers | PARTIAL | seekers are flat green leaf shapes, not tentacled orbs; nearsight ring + label work |
| Sova Q Shock Bolt | PASS | arrow + blue burst on the target |
| Sova E Recon Bolt | PARTIAL | reveal shows; sonar rings only judged through the enemy-recon sphere that filled the screen in one run (that is an enemy bot's Recon, not the player's) |
| Sova X Hunter's Fury | PASS | blue ribbon beam authored from the reference clip; the bow arms are off screen |
| Tejo Q Special Delivery | FAIL (open) | instant cast (no equip) with a 0.25 s hand flick; the orb is a small white dot and the pop is behind the gate at 14 m. Not changed |
| Tejo E Guided Salvo | FIXED | the markers showed but no missile ever fell; three orange missiles with streaks now drop onto each pulse (A18SM) |
| Tejo X Armageddon | PASS | map opens, click confirms (out of range is flagged), orange domes march along the line |
| Third person Sage/Skye/Sova/Tejo poses and rings | PASS | XABA_PO poses look right (Sage hands together, Skye channel, Sova bow, Tejo wrist); ring colours per agent |

Unverified: Tejo Q pop visuals in the open (the aim point lands behind the wall at this angle), Sova Recon rings under the player's own cast, Seekers in flight at distance.
