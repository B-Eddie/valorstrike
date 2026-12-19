# Ability audit, group 1: Jett, Phoenix, Sova, Sage, Reyna, Omen (read-only; line numbers = index.html at HEAD 4d47084e)

Specs: wiki.playvalorant.com/en-us/<Ability> (Tailwind, Cloudburst, Blaze, Hot_Hands, Curveball, Run_It_Back, Owl_Drone, Shock_Bolt, Recon_Bolt,
Hunter's_Fury, Barrier_Orb, Slow_Orb, Healing_Orb, Resurrection, Leer, Devour, Dismiss, Empress, Shrouded_Step, Paranoia, Dark_Cover, From_the_Shadows), all fetched this session.
Clips: contact sheets in the scratchpad (assets/preview/<agent>/<k>.mp4 -> /private/tmp/claude-501/s/012751978045/scratchpad/<agent>_<k>.jpg). Only jett c/e and phoenix c were
inspected visually; the clips are effect showcases (little input behaviour visible). Everything else is from wiki + code. Behaviour first, look second.

Input plumbing (28879-29080): XAB_EQ = equip-then-FIRE set; XAB_INST = instant set (Jett "ce", Reyna "qe"); XAB_HOLD = hold abilities (Sova bow, Omen mark).
Agents' key to set: Jett: none equip (Q/C/E instant, X equips knives); Phoenix c/q/e equip, X instant; Sova c/q/e/x equip; Sage c/q/e/x equip;
Reyna c equip, q/e/x instant; Omen c/q/e equip, x opens map (no equip). This matches the wiki for every ability below (input verb for CAST is right everywhere).
Remaining mismatches are inside the abilities.

## JETT
### C Cloudburst
SPEC: INSTANT on key press; HOLD the ability key to curve toward the crosshair; release = falls with gravity, cannot steer again; 2 s max flight; smoke 2.5 s (incl 0.6 s deploy), r 3.35; 2 charges.
CODE: jKey KeyC 13501 (instant, Cloudburst.start), steering in jCbTick 13582 via `keys.KeyC` -> vendor/cloudburst.cjs step (held drops for good on release, turn-rate limited). Matches.
MISMATCH (low): (1) steer reads the hard-coded `keys.KeyC`, not the remapped ability key (XS.keys / xAbMigrate) -> remapped C never curves (unverified, check xKbRender mapping). (2) Pressing C for the 2nd charge while cloud 1 is still held-eligible re-steers cloud 1 (all J.cbs with held=true share keys.KeyC); in the real game each is per-cast. (3) Smoke is not destroyed by shots (correct).
FIX: in jCbTick use the live key code for the ability (the same code xAbKeyLbl maps) and set `c.st.held=false` on the cloud when its own press has ended (record press-up per projectile).
### Q Updraft
SPEC: INSTANT, self only, vertical impulse. CODE 13500: instant, P.vy = sqrt(2*18*6) (~6 m). Matches. Low: no weapon-unequip lock (XAB_UNEQ has no Jett.q; wiki unequip exists).
### E Tailwind
SPEC: INSTANT prepare (1 s windup), 7.5 s window, REACTIVATE dashes in movement direction, forward if still; 0.45 s, ~11 m, works in air; 2-kill recharge; wall stops it.
CODE 13508 + jDash 17805 + ValorantFeel.dash (valorant-feel.js:488: movement keys at the time of the 2nd press, forward if none), jTick window 13721. Matches (windup refusal during arm shows blip only: fine).
MISMATCH (low): reactivation reads WASD at press time; with touch/gamepad the keys.* map is what is used (unverified). Dash is allowed while a prior dash runs? J.dash guard not seen; low.
### X Blade Storm
SPEC: X equips 5 knives (instant to equip), FIRE one knife, ALT FIRE all remaining; 6/s; kills refill (not alt-fire kills).
CODE 13514 jKey X, jThrow 13539 / jBurst 13549. Matches the input verbs. MISMATCH (medium, behaviour): jThrow/jBurst are HITSCAN rays (instant hit) while the real knife is a fast projectile with travel time and the kunai visual (jfxBladeThrow) is only cosmetic from xAbFxSync; no knife can be dodged/blocked by moving smokes/walls mid-flight. Low: Tailwind/Updraft/Cloudburst while knives out are blocked? (not checked).

## PHOENIX
### C Blaze
SPEC: equip 0.8 s, FIRE sends the wall; HOLD FIRE (only if held at the cast) bends it toward the crosshair; 1-21 m, 8 s, damages enemies/allies, heals Phoenix.
CODE phKey C 11852 -> xBlzStart (offline) with `held = xFireDown||keys.KeyC`; xBlzTick 13566 bends at 3 rad/s while held, stops 0.3 m short of walls, builds straight pieces. Online path (NET.socket) casts a straight wall (blazeWall) with no bend.
MISMATCH: (medium) online (trusted server / NET.socket) never bends: no hold-fire steering. (low) wall pieces are flat on the floor y; real wall also curves up/down with the crosshair pitch ("altitude controlled by steering" per wiki). (low) XBLZ.maxBend 21 but minimum length 1 m only by wall hit.
FIX: send hold state with the cast message (server needs a steer path) or document online as straight. For pitch: sample aim pitch in xBlzTick and raise pts y.
### Q Hot Hands
SPEC: equip, FIRE throws, ALT FIRE lobs underhand; 1.5 s max air then drops; detonates on horizontal ground; 0.75 s spread, 4 s, r ~4.5.
CODE phKey Q 11865: SovaBolt.orb arc, J.abAlt -> shorter lob (6 m); phHotLand 11838. Matches verbs. LOOK (low): flight is a generic orb (xCbOrb scaled 1.25), not the fireball with trail; pool only spawns on landing (that is correct).
### E Curveball
SPEC wiki: equip, FIRE curves LEFT, ALT FIRE curves RIGHT; 0.6 s windup, pops after fuse; flash max 1.5 s; walls block; 2 charges + 2-kill reset.
CODE 11858: default left, ALT (mpAltHeld) right; phCurve = 5 m ahead then 2.5 m sideways (a fixed quadratic Bezier, not a projectile that collides in flight); pop at xWf("curveball").
MISMATCH: (medium) path is a fixed pre-computed 5 m + 2.5 m curve, so it does not fly through the air along the aim pitch (always flat from the eye) and a thrown-up/down curveball cannot be aimed (real: flies on the aim line, curves, stops at the first wall/floor/ceiling). (low) fuse timing = windup only. UNVERIFIED: I could not confirm the left/right assignment in-game; wiki says FIRE=left.
FIX: phCurve should march the aim direction with a lateral bend and a ray against solids each step (reuse xBoltRay), incl. pitch and gravity.
### X Run It Back
SPEC: INSTANT, marker at feet, 10 s (incl 1 s activation), return at marker on lethal damage OR timeout with the shield he had, facing at cast, weapons reloaded.
CODE 11875 (J.rib 10, ribP, ribA armor), return jRibBack on death/timeout (jFxTick). Matches mostly. UNVERIFIED: facing restore and ammo refill in jRibBack. Low: no 1 s activation lock.

## SOVA
### C Owl Drone
SPEC: equip 0.9 s; FIRE deploys (0.25 s) and Sova controls it; FIRE again = recon dart (5 s cooldown); 7 s, 100 HP, can be shot; ends if Sova's body is hit; WASD flies.
CODE svKey C 11882: C again calls drEnd (ends control AND the drone is gone: J.dr = null). Drone is control-only; no world object enemies can shoot (HP/destroyable absent offline); drTick moves in aim direction.
MISMATCH: (high) the drone is not a destroyable entity offline (wiki: enemies can destroy it; 100 HP) - enemy bots cannot kill it; no hit-feedback. (medium) re-press C ends the drone immediately: in VALORANT the drone stays out and Sova can leave/return control while it lives (wiki "FIRE takes control"; exit input not documented: UNVERIFIED). (low) "fireHeld=false; setScope(false)" ok.
FIX: represent the drone as a bot-targetable entity with 100 HP in J.dr (bots' los/target scan), keep it alive after control exit until 7 s.
### Q Shock Bolt
SPEC: equip, HOLD FIRE charges (0/0.33/0.67/1.0 s), ALT FIRE adds up to 2 bounces; recast while charging cancels; 75 dmg r1.5 -> 1 at r4; windup 0.4 s.
CODE XAB_HOLD bow + xEqFire alt bounce (29000 bn+1 mod 3); SovaBolt.path; burst jFxTick. Matches.
MISMATCH (low): ability key during the hold is "busy" (xEqBusy), not cancel (wiki: recasting while charging resets the charge); bounces cycle 0->1->2->0 on each ALT click (real shows pips that add; cycle is arguably fine).
### E Recon Bolt
SPEC: same bow input; sticks to surface; 2 pulses 1.6 s apart, 30 m, line of sight only, 0.75 s reveal; 20 HP, destroyable; 50 s.
CODE jReveal 11743 (pulses [0.9, 2.5]), xRcnSees LOS. MISMATCH: (high) bolt is not destroyable offline (no hp / no hit test on a.m; wiki 20 HP) -> bots cannot shoot it, nor can the player's gun. Pulse offset starts at 0.9 s (wiki: brief windup after stick; fine).
FIX: register the stuck bolt as a hittable (solids-like list with hp 20) and cancel pending pulses (XRCN.g style token per bolt) when destroyed.
### X Hunter's Fury
SPEC: equip 0.8 s; FIRE blast (66 m, r1.76, 80, reveal ~1 s, through walls); 3 blasts over 6 s (2.125 s cycle); Sova pushed back ~1.5 m on each shot; unequip 1 s.
CODE svKey X 11890 + jBeam 11828. Matches damage/len/radius/window. MISMATCH: (medium) no recoil pushback (grep finds none); (low) shooting allies do reduced damage via xFFArea (ok); first shot happens at equip-fire (ok).
FIX: in jBeam add a 1.5 m velocity/position shove opposite aim over ~0.3 s via moveP.

## SAGE
### C Barrier Orb
SPEC: equip, FIRE places (<=15 m, on ground), ALT FIRE hold rotates freely, C again rotates 90 deg; 4x400 -> 600 after 2 s; 40 s; 1.35 s deploy.
CODE sgKey C 11997 + XROT/xRotKey/xEqFire: all supported. Matches. UNVERIFIED: 1.35 s deploy rise animation (sgxBarrierWall) and "segment without ground contact does not form".
### Q Slow Orb
SPEC: equip, FIRE throw, class-3 projectile, detonates on horizontal ground; 7 s, 50 % slow (dash speed also halved for enemies). CODE sgKey Q 12003 via SovaBolt.orb arc; field 7 s r3.5; sgSlow = 0.5 for the player. MISMATCH (low): dash-speed reduction in the field (Tailwind etc.) is not applied (only move speed, sgSlow); applies to everyone incl. Sage (ok).
### E Healing Orb
SPEC: equip, FIRE heals the targeted ALLY in line of sight, ALT FIRE heals self; 100 HP over 5 s (paused on damage); 45 s; refused at full HP.
CODE sgKey E 12010: `tg = a || (P.hp < 100 ? P : null)` where a = ally in 20 m / cos 0.96 only when not alt.
MISMATCH: (high) FIRE with no ally in sight heals SELF; real: FIRE with no ally target does nothing (only ALT FIRE is self). (medium) heal does not pause while target takes damage (jTick J.hl just ticks; wiki "briefly paused if the target takes damage"). (low) cooldown spent only after a valid target: correct.
FIX: `tg = J.abAlt ? (P.hp<100?P:null) : sgLook(...)` and no fallback; add a pause timer to J.hl on hurt().
### X Resurrection
SPEC: equip 0.8 s, FIRE on a targeted dead ally <=12 m, 2 s windup + 1.3 s rise, full HP (no shield); unequip 1 s.
CODE sgKey X 12021: sgLook cos 0.8 within 12 m (XPAR2.rez.reach), J.rz channel. Matches. UNVERIFIED: whether Sage is movement-locked / what cancels the channel (death only, via sgClear); wiki does not say. Low: look cone 0.8 cos is loose vs "targeted" (real needs the target ring on the body).

## REYNA
### C Leer
SPEC: equip, FIRE sends eye 10 m (through terrain), 0.55 s to arrive, nearsight 1.6 s after 0.4 s; 60 HP, destroyable; enemies only.
CODE ryKey C 12057, ryLeerSpot (10 m, pulled back inside terrain), J.leer tick 12093 (bots in <30 m, facing >0.3, LOS). MISMATCH: (high) eye has no HP / not shootable (J.leer entries have no hp, no hit test) -> cannot be destroyed (wiki 60 HP). (low) nearsight offline is `b.blind=2` generic, wiki 1.6 s nearsight with 6 m vision radius; facing cone 0.3 is not "looking at it".
FIX: add `hp:60` and register the eye mesh in a hittable list (as barrier segments are in solids with userData), cancelling nearsight application when destroyed.
### Q Devour / E Dismiss
SPEC: both INSTANT (0.1 s Devour); need a Soul Orb from Vitality (3 s lifetime); Devour tether breaks if terrain blocks; Dismiss: 1.5 s, 12 m/s, intangible, cannot shoot, REACTIVATE cancels; Empress version: also invisible.
CODE ryKey Q/E 12065: nearest orb within 15 m, no LOS test; J.dis 1.5 s: speed x1.6 (7762) i.e. ~10.8 m/s not 12; damage ignored; bots lose the target.
MISMATCH: (high) Dismiss cannot be cancelled by pressing E again (re-press tries to consume another orb / "No soul orb nearby"). (medium) cannot-shoot while J.dis is not seen enforced (grep: only damage + speed): you can fire during Dismiss -> check shoot() guard. (medium) Devour/Dismiss ignore line of sight to the orb (wiki: viable only if terrain does not block). (low) speed 6.75*1.6=10.8 vs wiki 12 m/s ("+12" at 26371 online path: 1.6x as well, comment says 12 m/s). (low) Dismiss pass-through-walls not modelled (wiki page silent; reference md says through walls: unverified).
FIX: in ryKey E: `if (J.dis>0) { J.dis=0; ... return; }`; add `los(player eye, orb)` to the soul-orb pick; in shoot() early-return when J.dis>0; use 12/6.75=1.78.
### X Empress
SPEC: instant, until death; +10 % equip/fire rate/reload; free Devour/Dismiss; Vitality orbs auto-Devour. CODE ryKey X + rySoul auto Devour (12048). Matches. UNVERIFIED: enemy highlight (red) and vision darkening are not visible (wiki says enemies in view highlighted red).

## OMEN
### C Shrouded Step
SPEC: equip 0.5 s, FIRE: channel 0.7 s then teleport (0.5 s arrival), 15 m, valid placement only (invalid -> "Not there"); 2 charges; hit by KAY/O ZERO/point or Annihilation cancels the windup.
CODE okKey C 12159: target = okGround(15) at the moment of FIRE (aim ray, wall/floor clamp, pushed back if blocked) - never refuses an invalid spot except the spawn barrier. MISMATCH: (medium) no "Not there" rejection (aim at the sky / far past 15 m silently picks a nearer floor point); the 0.7 s channel is a flat 1.2 s timer. (low) suppression/cancel not modelled; Omen can move during the 1.2 s? (J.om only schedules the teleport; check moveP lock - UNVERIFIED).
FIX: if the ray hits nothing within 15 m or point is not on a floor (xPlaceOk false in the ability_target_runtime), return sgNo()+"Not there" and refund.
### Q Paranoia
SPEC: equip 1.1 s, FIRE sends; 20 m/s, 25 m, r4.3, through walls, nearsight 2 s + deafen, affects allies too (not Omen).
CODE okKey Q 12163: direction = flat (fx, 0, fz) from yaw only - `omxParanoiaBolt(pEye(), Vector3(fx,0,fz))`; hit test is 2D. MISMATCH: (medium) ignores pitch (real flies along the crosshair incl. up/down and a 3D radius; UNVERIFIED whether real Paranoia follows pitch: wiki says straight along aim). (low) no deafen effect.
FIX: use jAim() with y component and a 3D distance in the J.par tick.
### E Dark Cover
SPEC (wiki): equip 0.6 s -> phased view; FIRE moves marker farther, ALT FIRE closer (<=80 m); REACTIVATE (E) casts; 15 s, r4.1, 40 s recharge, orb 64 m/s with 1 s deploy.
CODE XAB_HOLD mark 28927: FIRE tap (<0.2 s) casts immediately, HOLD FIRE farther, HOLD ALT closer, E again casts (12156 jKey wrapper 29016); smoke instant at the marker (no orb travel, no 1 s deploy), marker is a translucent dome (xDarkMake). MISMATCH: (medium) FIRE tap casts directly - wiki says FIRE only moves the marker and E reactivates; if the in-game text is "FIRE to throw, HOLD to adjust" this is fine (UNVERIFIED, wiki and in-game sources differ). (medium) no phased/third-person Shadow Vision camera (Omen's view floats); (low) no orb flight at 64 m/s / 1 s deploy; (low) recharge: J.oe 40 s ok.
FIX: decide the tap semantics from an in-game capture; add a 0.3-1 s fly-in before the smoke grows.
### X From the Shadows
SPEC: equip the map; FIRE selects the spot (starts); REACTIVATE cancels; 1.5 s windup then 2.5 s shade; shooting the shade or recast returns Omen, ult lost.
CODE okKey X: X opens the tactical map (pointer lock released), a click confirms (okFtsAt), X cancels, hit on shade cancels (hurt override 12105). Matches; Known (reference md): the map-click path could not be confirmed in the 11 Dec probe; the code is now reworked (tactical map via ability_target_runtime) - UNVERIFIED in browser.

## TOP MISMATCHES
1. Sage Healing Orb: FIRE with no ally heals self (should do nothing; self only on ALT FIRE) 12010.
2. Reyna Dismiss cannot be reactivated to cancel, shooting not blocked, Devour/Dismiss ignore soul-orb line of sight 12065.
3. Destroyable deployables are not destroyable offline: Reyna Leer (60 HP), Sova Recon Bolt (20 HP), Sova Owl Drone (100 HP).
4. Phoenix Curveball is a fixed flat 5 m + 2.5 m Bezier, ignores pitch/collision (11858); online Blaze never bends.
5. Sova Hunter's Fury lacks the 1.5 m recoil; Jett Blade Storm knives are hitscan, not projectiles.
6. Omen Paranoia flies flat (ignores pitch); Shrouded Step accepts invalid targets; Dark Cover tap-cast vs wiki's reactivate; no Shadow Vision.
7. Jett Cloudburst curve is bound to the physical C key and shared across live clouds (remap / double-cast edge).
8. Sova Owl Drone: re-press ends the drone entirely (exit input unverified).
Verified OK: Jett C/Q/E instant + curve-on-hold + Tailwind 1 s windup/7.5 s window/movement-direction dash, Phoenix C/Q/E/X verbs, Sova bow (charge/bounces), Sage Barrier/Slow/Res, Reyna Leer/Empress, Omen X flow.
