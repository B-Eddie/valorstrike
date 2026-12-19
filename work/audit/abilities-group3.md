# Ability audit, group 3: Neon, Hush, Iso, Yoru, Waylay, Vyse (read-only audit, index.html not modified)

Spec sources: wiki.playvalorant.com/en-us/{Neon,Hush,Flow,Flashbulb,Displacement,Suspension,Iso,Yoru,Waylay,Vyse}
(fetched 2026-12-18; pages mark many numbers "estimated"). Clips: assets/preview/<agent>/<k>.mp4, contact sheets in the
scratchpad (neon_*.jpg, hush_*.jpg, g3_neon_q.jpg, g3_hush_q.jpg; I only studied neon q and hush c/q/e/x frame by frame,
the Iso/Yoru/Waylay/Vyse clips were NOT inspected: behaviour for them comes from wiki + code only).

## How the offline input path works (root cause of most behaviour mismatches)
- Equip-then-fire (key = equip, FIRE/ALT FIRE = cast) exists only for `XAB_EQ` agents (index.html:28906) plus, for the 18 newer
  agents, `A18EQ = { Waylay:"q", Miks:"c", Iso:"c", Yoru:"c" }` + Yoru X (index.html:39426-39429). One key per agent.
- Every other ability of my six agents is cast INSTANTLY on the key press through `a18Key` (index.html ~39060-39210) at the
  crosshair point `a18Aim(14)`. J.abAlt (ALT FIRE variant) is only true if RMB is already held when the key goes down.
- Online (`NET.socket && MP.st==="game"`) `a18EqOff` is false, so everything is instant online too.

## HUSH
Spec (wiki Hush / Flow / Flashbulb / Displacement / Suspension):
- C Flow: INSTANT. Anchor ~17 m (closer if terrain), 0.75 s windup (levitates in place if airborne), dash 22.5 m/s, max height 10 m.
- Q Flashbulb: EQUIP (~0.8 s), FIRE throws a projectile (explodes on surface/after <=3 s, 0.5 s windup, 1.5 s flash);
  ALT FIRE "prepares" it: the bulb HOVERS beside the hand (left) up to 8 s instead of being thrown. REACTIVATE: after a FIRE throw it
  redirects the in-flight bulb to the crosshair (a marker shows the target; explodes on first surface or set distance); from the
  prepared state it is sent forward. So the user's "click again to shoot" is the ALT FIRE prepare -> reactivate flow, and also
  "FIRE then reactivate to steer".
- E Displacement: same inputs as Flashbulb (prepared bulb hovers on the RIGHT). Dice detonate, 0.8 s windup, pull agents toward the
  centre (no lift), concuss 1.4 s only if the pulled agent hits a surface/agent. Hits allies and self. 2-kill reset, 1 charge.
- X Suspension (8 pts): instantly prepared (1 s equip, 6 s max), FIRE launches a missile steered by the crosshair (<=2 s),
  REACTIVATE/FIRE detonates; also detonates on first agent or horizontal surface. 7 m radius, lifts agents AND guns, 4 s levitate.
  You cannot use other items while guiding.
Clip (hush q.mp4, e.mp4): confirms throw (pink bulb/dice arcs out), then a flick of the hand redirects it, flash = full-screen pink
starburst; Displacement shows a big translucent pink dome/implosion at the target, not a blink.

CODE: `a18Key` case "Hush" index.html:39125-39128; `hushFire` 38819; `hushPrep` 38822; `hushRelease` 38823; hover tick 38824;
reactivate branch 39077-39078; modules `hushxFlashbulb` 43250, `hushxDisplacement` 43279, `hushxSuspension` 43317, `hushxFlow` 43238.

MISMATCHES (behaviour first, ranked)
1. [HIGH, user complaint a] Q and E have NO equip step. Pressing Q/E throws immediately (39127). Real: equip, then FIRE throws, or
   ALT FIRE prepares/hovers, then reactivate sends it. Ours: the prepared/hover mode is only reachable if RMB is already held when
   the key is pressed (J.abAlt), so normal play never sees it; the "lightbulb that you click again to shoot" never appears.
   Fix: generalise `A18EQ` to an array/set of keys per agent (`A18EQ.Hush = ["q","e"]`, equip time 0.8 s in `A18EQT`) so the
   existing XAB_EQ -> xEqFire -> xEqCast path calls a18Key with J.abAlt set; FIRE = throw, ALT FIRE = hushPrep.
2. [HIGH] No REACTIVATE after a normal FIRE throw (steer the in-flight bulb/dice to the crosshair). hushFire (38819) fires a fixed
   0.45 s tween to a precomputed point; there is no "hov"-like state for the thrown projectile. Fix: keep the thrown bulb as a
   live entity (A.hov2 = {k, pos, vel, t<=3}) so a second press of Q/E retargets it to a18Aim(40) and detonates on first contact.
3. [HIGH] Thrown bulb/dice are not real projectiles: hushFire(k, from, p) with p=a18Aim(14) is just an instant crosshair point
   (max 14 m, floor-snapped) + fake orb tween. Real: gravity arc, bounces, explodes on surface or at 3 s. Reuse `SovaBolt.orb/path`
   like Clove/Harbor (39100) for the flight and detonate at the real impact.
4. [HIGH] Displacement visual is a "blink" (vanish burst at caster, arrival burst at target, `hushxDisplacement` 43283 comment says
   "no projectile"), contradicting both the wiki and the clip (dice projectile + pink pull dome). Needs a projectile + implosion
   dome at the detonation point. Pull logic `kind:"pull"` (39369) pulls bots 6 m toward the centre within 5 m and concusses ALL
   pulled bots 1.4 s; real: concuss only if the pulled agent hits a surface/agent, pull also applies to the caster/allies
   (player not pulled offline), windup is 0.8 s after detonation (ours 1.0 s `C.displ.delay`).
5. [MED] Suspension (X): casts instantly on key and the missile flies at once (39129). Real: key = prepare (1 s equip, can use
   other items, 6 s limit), FIRE launches, FIRE/key again detonates. Also offline lift only affects bots, not guns, allies, or the
   caster's allies/player (wiki: all agents and guns, Hush not excluded) - unverified for self-lift.
6. [MED] Flow: dash uses the aim direction at the end of the windup (39345), not a fixed anchor created at cast time;
   cast stored anchor is "17 m or terrain" in `hushxFlow` visual only, the move does not target it. Real: anchor fixed at cast
   (dash goes to the anchor even if you turn). Visual: clip shows a small pink anchor glint; ours spawns a 4 m magenta smoke dome
   at the landing point (43240), not seen in the clip.
7. [LOW] Flashbulb flash offline requires dot>0.5 and LOS (a18Blind 38910): ok. Fuse 0.5 s ok. 1.5 s ok.

## NEON
Spec (wiki Neon): C Fast Lane INSTANT, two walls extend to first surface, 4 s, dissolve from behind over 2 s, no damage.
Q Relay Bolt INSTANT throw, bounces once, explodes on EACH surface, 1 s windup, 5 m(?), concuss 2.5 s all players.
E High Gear INSTANT, +35 % speed, 100 fuel / 16 s; E again cancels; ALT FIRE slide (7 m, 0.6 s), slide resets every 2 kills.
X Overdrive: instant, refreshes High Gear, beam fires with FIRE while sprinting, 8 pts, kills refill fuel. So INSTANT casts are
correct for all four (no equip needed).

CODE: case "Neon" 39137-39146; `SovaBolt.relay` 28797; `neoxRelayBolt` 41728; `neoxFastLane` 41699; `xNeonSlide` 38843;
RMB hook 6027; sight blocker 38752-38756; fuel tick 39348.

MISMATCHES
1. [HIGH, user complaint b] Relay Bolt shows NOTHING at the landing/first bounce. The live `neoxRelayBolt` (41728) was rewritten:
   the dashed 5 m zone ring is `visible=false` until `t >= h.t + wind` (tick, 41760) so during the 1 s windup there is no zone marker,
   and at the moment of impact (h.t) there is no flash, no scorch, no spark: the orb just stops (`orb.visible=false` once
   `t >= flyT`) and a ring/sparks appear 1.0 s later. The first (bounce) impact gets no effect at all until that same +1 s.
   The older reference-grounded version (comment at 20000-20003: "thin white/yellow dashed ring marks the 5 m zone through the
   windup, then a bright yellow burst, dark scorch decal") and its shaders `neoxDASH` / `neoxYARC` / `neoxSCORCH` (20008-20018) are
   defined but UNUSED (grep: no references). Fix in neoxRelayBolt: (a) show the dashed ring (neoxDASH) from h.t to h.t+wind,
   (b) emit an impact flash + scorch decal at (h.px,h.py,h.pz) at t>=h.t for every hit, (c) keep orb visible until the final hit,
   continuing from the bounce.
2. [MED] Relay Bolt zone centre: SovaBolt.relay (28797) puts each zone on the FLOOR under the impact (`g`), even for a wall impact
   at height. Real Valorant explodes at the impact point (wall or floor). Verified only against wiki text "explodes on each surface";
   if the first bounce is a wall 3 m up, ours draws/concusses a floor circle below. `near()` also allows |dy|<4. Consider centering
   the blast at the impact point `h.p` (and keep radius).
3. [MED] Relay Bolt returns no effect (just a pop sound 39140) if the flight times out in the air (maxT 5 s, `!P.n`) - single
   timed-out impact skipped. Real: it keeps flying/falls; rare.
4. [MED] Fast Lane: sight block uses a fixed 45 m line (38755) while the visual stops at the first surface (neoxFLPlan len), so bots
   lose sight through a wall-limited lane; no 2 s dissolve in the logic (visual dissolves); `life 4` matches. Block bullets? wiki:
   vision only. OK.
5. [LOW/unverified] High Gear: slide always sets `A.gear=0` (ends High Gear, 38847). Reference doc says so; in game the slide
   consumes the slide charge and High Gear speed continues only for the slide - not verified. Drain 6.25/s = 16 s matches the
   wiki's "100 fuel / 16 s" but the wiki also lists "up to 10 s" in the ability box (inconsistent source). ALT FIRE slide requires
   High Gear active (xNeonSlide 38844); real game also allows the slide while airborne/at any time High Gear is active: ours
   refuses when `J.dash` is set. Sprint inputs: speed 1.35 via `xHasteK` (38881); no "no speed bonus while airborne" rule (wiki v12.09).
6. [LOW] Slide charge refill: 2 kills (`jKill` hook) ok. Overdrive: beam fire path not audited.

## ISO
Spec (wiki Iso): C Contingency EQUIP then FIRE (wall) or ALT FIRE (half speed, same duration 4.6 s+). Q Undercut EQUIP then FIRE.
E Double Tap INSTANT 1 s channel, shield one hit, Focus 12 s. X Kill Contract EQUIP then FIRE a zone (36 m), 2.9 s windup, 13 s.
CODE: case "Iso" 39130-39136; equip list `A18EQ.Iso = "c"`.
MISMATCHES
1. [HIGH] Undercut (Q) has no equip step; casts instantly (39132). Fix: A18EQ.Iso = ["c","q","x"] (see Hush fix 1).
2. [HIGH] Kill Contract (X): instant; needs a bot in a 36 m x 4 m strip, else "no" (39135); real is FIRE a travelling zone that
   captures the first enemy it touches over 2.9 s (windup). Ours has no projectile and no 2.9 s windup (`a18Duel` immediate).
   Equip step missing too.
3. [MED] Contingency life 5.4 s vs wiki 4.6 s min (reference doc says 5.4): conflict, unverified.
4. [LOW] Undercut hits bots via a hand-rolled strip (not through walls check) fine.

## YORU
Spec: C Fakeout EQUIP; FIRE sends clone, ALT FIRE places a marker, INTERACT turns it into a clone. Q Blindside EQUIP, FIRE (0.6 s,
bounces then flash 1.5 s). E Gatecrash EQUIP; FIRE sends tether forward, ALT FIRE places it where you stand, REACTIVATE teleports,
INTERACT fakes. X Dimensional Drift EQUIP then FIRE; REACTIVATE exits.
CODE: case "Yoru" 39148-39155; `A18EQ.Yoru = "c"` + X special-case 39429.
MISMATCHES
1. [HIGH] Gatecrash (E) is instant and snaps the anchor to the crosshair point within 30 m (`A.gate = a18Aim(C.gcrash.range)`, 39153).
   Real: equip, FIRE = tether travels forward along the ground from Yoru (stops at walls), ALT FIRE = place at feet. Needs
   equip + FIRE/ALT split (A18EQ.Yoru = ["c","e","x"]) and a ground-following tether.
2. [HIGH] Blindside (Q) has no equip step (instant on key, 39151). Equip + FIRE needed (SovaBolt flight itself matches wiki:
   bounce, 0.6 s, 1.5 s, no flash if no surface within 2 s).
3. [MED] Fakeout ALT FIRE places a still echo (ok); INTERACT-to-activate the marker not implemented (`still` clone stays
   stationary forever) unverified.
4. [LOW] Drift enter/exit 0.4 s, reactivate to exit: implemented (39066, a18DriftFinish).

## WAYLAY
Spec: C Saturate EQUIP+FIRE (changed from instant in v12.06; 0.6 s, 6 m radius, hinder 3 s, all players that see it).
Q Lightspeed EQUIP, FIRE 2 dashes, ALT FIRE 1 dash, first can go up. E Refract INSTANT marker, REACTIVATE after 1 s; 8 s, travel
0.35-2 s, immune. X Convergent Paths EQUIP+FIRE, 1.6 s windup restricts aim/move, haste 7 s +10 %, hinder 6 s.
CODE: case "Waylay" 39137-39142; A18EQ.Waylay = "q" only.
MISMATCHES
1. [HIGH] Saturate (C) is instant at the crosshair (a18Aim(14)): no equip, no throw arc. Fix: A18EQ.Waylay = ["c","q","x"] and arc via
   SovaBolt.orb like Clove (the in-code comment 39138 even mentions "if still in air at 1 s it drops": not modelled).
2. [HIGH] Convergent Paths (X) instant, no equip; no aim/move lock during the 1.6 s windup (only a visual 1.6 s, `C.cpaths.wind`);
   hinder applies to bots only (not player/allies: wiki says all players; Waylay is excluded from hinder but gets haste).
3. [MED] Lightspeed: second dash only horizontal/down - first dash direction: uses `jDashKeys` (movement keys), not aim, and cannot
   go upward (wiki: first dash can launch up toward aim). Unverified in play.
4. [LOW] Refract ok (marker + 1 s lock + E to return, immune `refTr`).

## VYSE
Spec: C Razorvine (2 charges) EQUIP, FIRE throws, INTERACT activates, 0.2 s windup, 6 s, 10 dmg/1.25 m, 15 % slow, 20 HP, can be
recalled in buy phase. Q Shear EQUIP+FIRE place (0.8 s windup, 6 s ... wall, stealths). E Arc Rose EQUIP, FIRE place, ALT FIRE
place through a wall, REACTIVATE flash 2 s; 20 HP. X Steel Garden EQUIP+FIRE, 4.4 s windup, 28 m, jam 8 s.
CODE: case "Vyse" 39205-39210; reactivate Rose 39065; Razorvine tick 39380 ("vine").
MISMATCHES
1. [HIGH] No equip step for any Vyse ability (all instant, placed at crosshair 14 m via a18Aim, no throw arc, no stealth/destructible
   HP offline). Add Vyse to the generalised A18EQ: c,q,e,x with equip + FIRE (E also ALT FIRE = through wall).
2. [MED] Arc Rose ALT FIRE through-wall variant not implemented (always a18Aim; 39208). Reactivate flash is by key press (ok).
3. [MED] Shear: wiki "place" with 0.8 s windup; ours arms at once, `shear.life 30`; wiki stealth 6 s duration ambiguous.
4. [LOW] Steel Garden: 28 m radius / 8 s jam / 4.4 s windup constants match the wiki.

## TOP-LEVEL FIX PROPOSAL
`A18EQ` (index.html:39428) is one key per agent. Change to a key list and add
Hush q,e; Iso q,x; Yoru q,e,(c,x already); Waylay c,x,(q); Vyse c,q,e,x with equip times in `A18EQT` (wiki: Hush 0.8 s est.,
Vyse/Iso defaults XABT.draw 0.5 s). Then ALT FIRE reaches a18Key as J.abAlt (Hush prepare, Vyse Rose through wall, Yoru Gatecrash
place). Online stays instant (a18EqOff false) so server parity needs the same change in the online path separately.
