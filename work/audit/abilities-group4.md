# Ability audit, group 4: Brimstone, Astra, Viper, Harbor, Clove, Miks

Read-only audit of /Users/eddieb/Coding_Projects/valorstrike/index.html (offline path). Line numbers are from the working tree on 2026-12-18.
Specs: wiki.playvalorant.com/en-us/<Agent> and the per-ability pages Stim_Beacon, Incendiary, Sky_Smoke, Orbital_Strike, Storm_Surge, High_Tide, Cove, Reckoning (fetched). Viper, Astra, Clove, Miks: agent page tables only (their per-ability pages were NOT fetched).
Clips: assets/preview/<agent>/<c|q|e|x>.mp4 (contact sheets in the scratchpad: brimstone_x, harbor_q, viper_e, miks_c viewed; the other 20 sheets were generated but not viewed). Clips are showcase footage with no visible inputs, so input verbs come from the wiki.
NOT audited: the online server path (server/src/abilities.js, `a18CastReq`), the look of every effect, vendor/*.cjs.

## ROOT CAUSE (affects 22 of 24 abilities)
Brimstone, Astra, Viper, Harbor, Clove are in `A18SET` (index.html:38625). Their casts go `jKey` wrapper (39428+) -> `a18Key` (39057) and CAST ON KEY PRESS. The equip-then-click flow (`XAB_EQ`, ~28906; `xEqFire`, 28969) has NO entries for these agents. The only exception is `A18EQ = { Waylay:"q", Miks:"c", Iso:"c", Yoru:"c" }` (39425), so only Miks C goes equip -> FIRE / ALT FIRE.
So pressing C/Q/E/X throws or places at once at `a18Aim(14)` (the floor under the crosshair, at most 14 m, 39058/38654). There is no equip, no throw arc for most, no ALT FIRE, no hold and no steer. The generic fix is to add these abilities to `XAB_EQ` / `XAB_EQT` / `XAB_HOLD` (28906-28927), plus the `A18EQ` pattern for offline mode, and route the release through `xEqCast`.
The reference doc references/controllers-and-sentinels.md is partly wrong. It marks Brimstone X as a map-placed ability (it is not, see below) and calls Harbor Storm Surge "FAKE" (hbxSurge and hbxSurgeOrb are now called, 39070 area).

---
## BRIMSTONE

### C Stim Beacon
- SPEC (wiki Stim_Beacon): INSTANT cast on the key press. It is a Class 1 toss, active only on horizontal terrain. Zone radius 6 m, 12 s. Allies in it get Combat Stim + Haste, which lasts 4 s after they leave. Cannot be destroyed. Enemies do not benefit or see the radius.
- CODE (a18Key case Brimstone k=c, ~39131): `a18Ring` + `brxStimBeacon` at `a18Aim(14)`. The `stimz` tick (39364) gives only the PLAYER `A.stim = 0.5` while inside, with radius `C.stim.r = 4` (38627).
- MISMATCH:
  1. Radius 4 m vs wiki 6 m. Medium.
  2. Allies / bots get no buff. Only the player does. The 4 s lingering buff is missing; it is 0.5 s. Medium.
  3. No throw arc. The beacon appears at the aim point (14 m max). A toss is instant in the real game too, but the real toss flies. Low.
  4. It can land on walls or slopes. The wiki only activates it on horizontal terrain. Low.
- FIX: `C.stim.r = 6`; in the `stimz` case set `A.stim = 4` and apply it to `allies`; use `SovaBolt.orb` for the arc like Clove Q.

### Q Incendiary
- SPEC (wiki Incendiary): EQUIP (1.1 s), FIRE to launch. Class 3 projectile, bounces at most twice off horizontal terrain, then detonates on the next one. 4.5 m zone, spreads over about 0.75 s, 7 s at full size, 60 dmg/s. Hits allies and self with reduced damage, and objects. No ALT FIRE.
- CODE (39132): instant, `a18Zone` + `brxIncendiary` at `a18Aim(14)`.
- MISMATCH:
  1. No equip step and no FIRE click. Key press = instant fire. HIGH.
  2. No projectile flight or bounce. The pool appears at the aim point, at most 14 m away. Real range is far longer. HIGH.
  3. No 0.75 s spread phase in the damage zone. Low.
  4. Equip time 1.1 s is not in `XAB_EQT`. Medium.
- FIX: add `Brimstone:{q:...}` to `XAB_EQ` / `XAB_EQT`, with q = 1.1 s. In `a18Key` case Brimstone k=q, launch a bouncing projectile (reuse the `a18Orb` + `SovaBolt.orb` path, or a Class 3 arc with 2 bounces) and only create the zone on the horizontal landing.

### E Sky Smoke
- SPEC (wiki Sky_Smoke): EQUIP a tactical map (0.8 s). FIRE sets a smoke location, ALT FIRE casts the smokes that are set. 3 uses, max cast range 55 m from Brimstone, 1 s deploy, then they fall. Radius 4.15 m, 19.25 s.
- CODE: `a18Tac` (38996) -> `xTacOpen` with `range: 400`, no `from`. `confirm` (38999) casts only once all `maxN` points are placed, otherwise it says "Click the next smoke". ALT FIRE / right click, Esc or E again CANCEL the map (`xTacCancel`, 38406).
- MISMATCH:
  1. ALT FIRE cancels in code but casts in VALORANT. You cannot cast fewer smokes than charges and ALT FIRE cannot cast the early set. HIGH.
  2. Range is the whole map (400) vs 55 m from the player. Medium.
  3. The map gives no key to cancel while keeping the placed points, and there is no ALT-FIRE "cast now". Part of (1).
  4. Smokes use a flat `a18Orb(q, 0.8)` and ground at `groundAt`. Real smokes fall from the sky with an indicator. Look, low.
- FIX: in `a18Tac` Brimstone/Clove branches, make right click (`xTacCancel` on button 2) cast the pts placed so far, if at least one is placed (new `o.alt` hook in `xTacOpen` / the mousedown handler at 38403), and set `range: 55, from: [player.x, player.z]`.

### X Orbital Strike
- SPEC (wiki Orbital_Strike): EQUIP a tactical map (0.74 s), FIRE casts at a location (max range 60 m). 2 s windup with an indicator, radius 9 m, 3 s at full size + 0.75 s shrink, 20 dmg per tick at 6.67 ticks/s (about 133/s). Hits allies, self, objects. Blocks LOS.
- CODE: `a18Tac` only handles `k === "e"` for Brimstone (38997), so X falls to `a18Key` case Brimstone (39134): instant `brxOrbitalStrike` at `a18Aim(14)`.
- MISMATCH:
  1. No tactical map. The strike lands where the crosshair points, at most 14 m. The clip (brimstone_x.jpg) shows Brimstone raising the map overlay, picking, then waiting. HIGH.
  2. No range limit of 60 m and no 0.74 s equip. HIGH.
  3. No 0.75 s shrink. Low.
- FIX: add `if (J.pick==="Brimstone" && k==="x")` in `a18Tac` with `xTacOpen({name:"Orbital Strike", range:60, from:[player.x,player.z], confirm:(x,z)=>{a18TacSend("x",[x,z]); return true;}})`, and handle `k==="x"` with `p` in `a18TacLocal` (the generic fallthrough at ~38979 is Tejo's armageddon).

---
## ASTRA

### Stars + Astral Form (passive)
- SPEC (wiki Astra): X enters Astral Form (a free-flying camera in the real game). FIRE places a Star (5 Stars, 150 cr each). INTERACT recalls a Star and makes a brief smoke. Stars re-enter via cooldown (25 s after Dissipate).
- CODE (`a18Tac` Astra, 39020): X opens a top-down 2D map (`xTacOpen`), clicks place Stars. Clicking an existing star makes a short fake Nebula and returns it after 35 s (`dissipateDelay`). Buy phase: recall is instant.
- MISMATCH:
  1. Astral Form is a map overlay, not a 3D flying camera. Medium (UX/look, not a rule).
  2. Recall key: real uses INTERACT; code uses a click on the star. Low.
  3. In real VALORANT, the Star cooldown after Dissipate is 25 s (page); code uses 35 s, the Nebula figure. Low.

### C Gravity Well, Q Nova Pulse, E Nebula / Dissipate
- SPEC (wiki Astra): ACTIVATE a placed Star. Gravity Well: 1.25 s windup, 2 s pull, Vulnerable 2.5 s, 60 s. Nova Pulse: 1 s windup, concuss 2.5 s, 60 s. Nebula: 14.25 s, 35 s; Dissipate: 1 s, hard. 2 Nebula uses.
- CODE: a) from the map: press C/Q/E to "arm", click a star (`A18TAC.arm`, 39022). b) from the world: `a18Key` case Astra (39113): C/Q/E use `a18StarNear(p.x, p.z, 1e9)`, that is the star nearest the aim point, at ANY distance.
- MISMATCH:
  1. World cast picks the nearest star to wherever the crosshair lands, not the star you look at. A star behind a wall or across the map fires. Medium.
  2. `gwell` (39362) and `nova` (39363) affect only `a18BotsIn`. The player and allies are never pulled or concussed. Real: affects everyone. Medium.
  3. Gravity Well vulnerable is `b.vuln` on bots only. Same cause.
  4. Charges: 1 for C and Q, 2 for E in real. Code spends a star (`A.stars--`) and no charge count. Low. Cooldown return is modelled with `starQ` timers (60 / 35 s), fine.
- FIX: `a18StarNear` only within a view cone (dot of eye->star direction with `jAim()` > about 0.97); apply Gravity Well / Nova to `player` and `allies` the way Harbor Storm Surge does in `a18Key` (39070 area).

### X Cosmic Divide
- SPEC (wiki Astra): X to enter Astral Form, ALT FIRE equips Cosmic Divide, FIRE sets the wall start, pivot, FIRE again to create. Indestructible, blocks audio and bullets. 21 s.
- CODE: from Astral Form press X again (`A18TAC.wall = []`, 39025) and click two ends; `asxCosmicDivide`. The offline wall is bound to a floor ring.
- MISMATCH: input differs (second X vs ALT FIRE, 2 clicks vs "set, pivot, confirm"). Low. Not verified: whether the wall blocks bullets and bot sight in the code (`div` fx at 39371 only expires the object). If it does not stop shots, that is HIGH.

---
## VIPER

### C Snake Bite
- SPEC (wiki Viper): EQUIP then FIRE to launch a canister. Zone 6.5 s, low damage, Vulnerable, lingers 2 s after leaving. 300 cr.
- CODE (39138): instant `a18AcidPool` + `a18VipZone` at `a18Aim(14)`, radius 4 m, 12.5/s.
- MISMATCH: instant (no equip / FIRE) HIGH; no launcher flight (the canister must shatter) Medium; Vulnerable on victims not confirmed in this path (`a18Zone` "Snake Bite") Low, not verified.
- FIX: add Viper c to `XAB_EQ`; fire a Class-2 arc to the floor and make the pool on impact.

### Q Poison Cloud
- SPEC (wiki Viper): EQUIP, FIRE to throw, ALT FIRE to lob, REACTIVATE (Q again) to turn the cloud on. It stays on the map and can be picked up in the buy phase. Fuel is shared with Toxic Screen: 12 s max (8.5 s with both), regen about 30 s from 0 to full, 5 s after switching off. Min 2 s per activation.
- CODE (39139 + toggle at 39071): first press places the emitter at `a18Aim(14)` and the cloud turns ON AT ONCE (`A.cloudOn = true`, only buy phase places it off). Second press toggles. Fuel: `drain 8/s`, `regen 20/s` (A18C `fuel`, 38632; tick 39351). Fuel and the `J.cd[k]=0.6` pause are shared.
- MISMATCH:
  1. Placing the emitter also turns it on. In the real game the throw and the activation are separate presses. HIGH.
  2. No equip and no FIRE / ALT FIRE (lob). HIGH.
  3. Fuel regen 20/s refills in 5 s, wiki about 30 s. Drain is 8/s, which gives 12.5 s. Real figure is 12 s. When both are on, real drains to 8.5 s total; code uses a single 8/s drain for both. Medium.
  4. No 2 s minimum and no 5 s cooldown after switching off (`J.cd[k] = 0.6`). Medium.
  5. The emitter cannot be picked up again in the buy phase. Low.
- FIX: `C.fuel.regen = 100/30`; apply the drain per active emitter (`A.cloudOn*8 + A.toxOn*8` before the 8.5 s tweak); set `J.cd.q = 5` when switching off; separate "throw" from "reactivate" in `a18Key` (39071).

### E Toxic Screen
- SPEC (wiki Viper): EQUIP, FIRE to place a line of emitters (30 m, through terrain), REACTIVATE to raise the wall. Free, min 2 s, 5 s cooldown after deactivation. The clip (viper_e.jpg) shows the launcher shot, emitter boxes on the ground, then a green wall.
- CODE (39140): the first press places the emitters AND raises the wall immediately (`A.toxOn = true`) along the player's `yaw`, centred on the player. Not the aim point.
- MISMATCH: same pattern as Q. Press = placed + on. No equip / FIRE. The emitters should be fired in the aim direction, not centred on the player. HIGH. Min 2 s / 5 s cooldown missing. Medium.
- FIX: same split as Q.

### X Viper's Pit
- SPEC (wiki Viper): EQUIP, FIRE deploys, 6 s windup, up to 9 m cloud around Viper, lasts while she is inside, 8 s after she leaves, HOLD ACTIVATE cancels.
- CODE (39141 + tick 39354): instant cast, 1 s channel + 5 s growth, centred on the cast spot, decays bots in radius. X again clears it.
- MISMATCH: no equip / FIRE. Medium. The 8 s collapse timer after leaving is not seen in the tick (not verified; `pitP` is fixed where cast, stays 3600 s). Medium. Hold-to-cancel is a single press (the press clears it). Low. Vision-blocking and nearsight (it sets `blind 0.5`, not the persistent nearsight) Low.
- FIX: add `XAB_EQ.Viper.x`; track `A.pitOut` and end after 8 s outside the radius.

---
## HARBOR

### C Storm Surge
- SPEC (wiki Storm_Surge): EQUIP (0.8 s), FIRE to throw. Explodes on horizontal terrain. 0.6 s windup, radius 6 m, nearsight 2 s, slow 2 s, no LOS requirement since 12.00. Affects allies and self.
- CODE (39133): instant throw with `SovaBolt.orb` arc (it has a real flight), radius 6, near 2, slow 2, applies to bots, allies and the player. `hbxSurgeOrb` + `hbxSurge` are called.
- MISMATCH: only the equip -> FIRE step is missing (key press throws at once). Medium. Equip time 0.8 s is not in `XAB_EQT`. Low. The rest matches the wiki.
- FIX: `XAB_EQ.Harbor.c` + `XAB_EQT.Harbor.c = 0.8`.

### Q High Tide
- SPEC (wiki High_Tide): EQUIP (0.6 s), FIRE launches the sphere, HOLD FIRE steers it (up to 180 deg/s, it also changes altitude), ALT FIRE stops it early. 60 m at 25 m/s, wall up to 60 m long and 8 m tall rises from Harbor along the path, lasts 15 s, slows 30 %. The sphere passes through terrain. Without HOLD FIRE you cannot steer.
- CODE (39135 + tick 39367): instant; `hbxHighTide` goes straight along the cast yaw at `C.tide.speed = 6` m/s for `45 m`, slows bots within 2 m of the moving point (`b.hind`) for `C.tide.slow = 2`.
- MISMATCH:
  1. No steering, no ALT FIRE stop. HIGH.
  2. Speed 6 m/s vs 25; length 45 m vs 60. HIGH (the wave crawls).
  3. The slow only hits bots within 2 m of the moving head. There is no standing wall that stays 15 s and slows on touch, and no 30 % figure. Not verified whether `hbxHighTide` draws a standing wall or blocks vision (the fx module is not read). HIGH if the wall is not solid for sight.
  4. No equip / FIRE. High.
- FIX: add `XAB_HOLD.Harbor = { q: "tide" }`, steer `e.d` from `jAim()` while FIRE is held (like `Skye hawk` in `xEqTick`), ALT FIRE ends it; set speed 25, dist 60; keep the trail of wall segments and slow anyone crossing them for 0.6 s at 30 %.

### E Cove
- SPEC (wiki Cove): EQUIP (E) enters a phased map view with a smoke marker. HOLD FIRE moves it farther (up to 80 m), HOLD ALT FIRE closer, RELOAD toggles view. REACTIVATE (E again) throws the smoke, 1 s to deploy. Press E again to turn it into a shield (0.8 s windup, 680 HP, blocks gunfire). 4.6 m, 19.25 s, 30 s cooldown, 1 use.
- CODE (39136): instant smoke at `a18Aim(14)` (`a18Smoke` + `hbxCove` dome) and the `A18RC.Harbor` 30 s recharge. A second press does not do anything special.
- MISMATCH:
  1. No equip / marker / distance adjust. Cast on key press at the crosshair, at most 14 m. HIGH.
  2. No SHIELD mode, no 680 HP, so gunfire never blocks. HIGH. (the reference doc claims "REAL" with shield: not found in the cast path.)
- FIX: copy the Omen Dark Cover hold-and-mark path (`XAB_HOLD.Omen = { e: "mark" }`, `xDarkInit`, `xDarkPt`, `XDARK`) for Harbor E with max 80 m; a second E converts to a shield object with 680 HP (reuse the Chamber / Killjoy device HP code).

### X Reckoning
- SPEC (wiki Reckoning): EQUIP (0.8 s), FIRE, 0.7 s windup; wave moves at about 8 m/s (+25 % from 12.02), about 21 m wide, hits give nearsight 3 s and slow 2 s; REACTIVATE stops it for 7 s.
- CODE (39136 and 39367): instant, `C.reckon.speed = 10`, `dist = 30`, hits bots within 3 m (`near`) of the wave point, nearsight 3 s, slow 2 s. No windup, no stop.
- MISMATCH: no equip / FIRE (Medium); no 0.7 s windup (Medium); no REACTIVATE stop (7 s) (HIGH, the wiki line is the headline input); wave width: a 3 m radius sphere vs about 21 m wide (Medium); player is not affected. Low.
- FIX: `XAB_EQ.Harbor.x`; `a18Key` x: second press sets `e.t = 7` and `e.sp = 0`; widen the hit test to a 10 m half-width strip with `a18StripBots` (39368 uses it for Bassquake).

---
## CLOVE

### C Pick-me-up
- SPEC (wiki Clove): ACTIVATE on a targeted DEAD enemy that you damaged or killed. 0.7 s windup, 10 s, +10 % speed, up to 50 overheal.
- CODE (39126): allowed if you got a kill in the last 12 s (`C.pmu.window`, `J.lastKillT`), no target. Instant. Overheal to `min(150, hp+50)`. `A.haste = 10`.
- MISMATCH: no targeting of a dead enemy and no damaging-assist counting. Medium. No 0.7 s windup. Medium. The overheal should decay and is not capped at 50 total. Low. The key can be pressed anywhere after a kill. Low.
- FIX: record the last killed / damaged enemy body in `jKill` (39433) and require the crosshair within ~3 m of it; add the 0.7 s channel.

### Q Meddle
- SPEC (wiki Clove): EQUIP, FIRE throws. Explodes on landing after 0.75 s, decays everyone in radius 5 s, max 90 HP of decay.
- CODE (39127): instant throw with a real arc (`SovaBolt.orb`), 0.75 s `wind`, `cvxMeddleBurst`, `MeddleDecay.begin` on bots, allies and the player within `C.meddle.r = 4` with LOS.
- MISMATCH: no equip step (Medium); equip time 0.5 s default not the wiki figure (Low); otherwise close to spec.
- FIX: `XAB_EQ.Clove.q` + `XAB_EQT`.

### E Ruse
- SPEC (wiki Clove): EQUIP a tactical map, FIRE sets locations, ALT FIRE casts. 2 uses, 1 s windup, 14 s alive / 6 s dead, 40 s cooldown. Castable while dead.
- CODE: same `a18Tac` branch as Brimstone (38999 range 60 alive / 42.5 dead, from the player is NOT passed so the 60 m cap is measured in `confirm`). Cast only when all points are placed. ALT FIRE cancels.
- MISMATCH: ALT FIRE cancels instead of casting (HIGH, same as Sky Smoke); cannot cast one of two. The range circle is drawn only if `o.from` is passed (it is not), so the player cannot see the 60 m limit. Medium. Dead cast and the 1 s windup are present.
- FIX: as Sky Smoke, plus pass `from: [player.x, player.z]`.

### X Not Dead Yet
- SPEC (wiki Clove): ACTIVATE after death, 1.5 s revive channel, intangible at most 2 s, REACTIVATE ends the channel early. After revive you need a kill or a damaging assist within 10 s.
- CODE (39055 area, line 5 of `a18Key`): X when `P.hp <= 0 && A.ndyT > 0` starts a 1.5 s channel and spawns `cvxNotDeadYet` (wisps, butterflies).
- MISMATCH: no REACTIVATE to end early (Medium); no intangibility handling seen (Low, not verified); the window is `C.ndy.window = 12` vs 10 (Low).
- FIX: in the Clove X branch, a second X during `A.ndy > 0` should finish the channel and start the 0.8 s deactivation.

---
## MIKS

### C M-pulse (the only agent here with equip flow)
- SPEC (wiki Miks): EQUIP, FIRE throws, ALT FIRE toggles concuss / heal. 2 charges, 1 s windup, pulses every 2 s. Heal: 6.67 HP/s + 20 per pulse. Concuss: up to 2 s per pulse. 50 HP, destructible.
- CODE (39142): `A18EQ.Miks = "c"` with equip 0.71 s: FIRE = concuss, ALT FIRE = heal. After a flat 0.5 s orb flight, ONE pulse (`a18Orb(p, 0.5, ...)`), radius 6, concuss 2 s (bots only), or +40 HP to the player and allies in range.
- MISMATCH:
  1. Single pulse vs repeated pulses every 2 s. HIGH.
  2. The grenade is not destructible (50 HP). Medium.
  3. `A18C.mpulse.life = 6` is passed to the visual only. Heal is a flat 40 not 20 per pulse + 6.67/s. Medium.
  4. 1 s windup after landing is not present (0.5 s flight). Low.
  5. Concuss ignores allies in code, so allies are never concussed. In real VALORANT concuss mode hits all players in range except the thrower? Not verified.
  6. 2 charges: `J.c` of the kit not checked here. Not verified.
- FIX: loop the pulse with `e.next -= dt` like the `kncmd` case (39395 area), and add a 50 HP device record.

### Q Harmonize
- SPEC (wiki Miks): EQUIP, FIRE on a TARGETED ALLY gives both combat stim + haste 8 s, refreshed on a kill when both are alive. ALT FIRE self-cast (no refresh).
- CODE (39143): the key press gives only the player `A.stim` and `A.haste` for 8 s, no ally target. The visual `mkxHarmonize` is on the player. No ally buff, no ALT FIRE, no kill refresh.
- MISMATCH: no equip / ally targeting / alt fire (HIGH); no refresh on kill (Medium).
- FIX: `A18EQ.Miks` currently gives "c" only; extend to q, targeting the aimed ally (`allies` ray test, similar to Skye / Sage heal code) and apply `stim` to both; `jKill` hook refreshes `_mkH`.

### E Waveform
- SPEC (wiki Miks): EQUIP the map, FIRE sets locations, ALT FIRE casts. 2 uses, 1 s windup, 16.75 s.
- CODE (39144): instant `mkxWaveformSmoke` at `a18Aim(14)`. `a18Tac` has no Miks branch.
- MISMATCH: no tactical map at all; one smoke at crosshair, at most 14 m. HIGH.
- FIX: add a `J.pick === "Miks"` branch to `a18Tac` copying Clove's (maxN = 2, no dead cast) and a `Miks e` case in `a18TacLocal` (`mkxWaveformSmoke`).

### X Bassquake
- SPEC (wiki Miks): EQUIP, FIRE sends a forward zone, 1.6 s windup, deafens, knocks back, slows all players in it, 8 s.
- CODE (39145): instant `mkxBassquake`, cone `bassq` 40 m, 0.6 s travel, knocks bots back 5 m and slows. The player is deafened if in cone.
- MISMATCH: no equip / FIRE. Medium. 0.6 s vs 1.6 s windup. Medium.
- FIX: add to `XAB_EQ.Miks.x`; `t: 1.6`.

---
## TOP FIXES BY SEVERITY (ranked)
1. Wire Brimstone, Astra, Viper, Harbor, Clove, Miks Q/E/X into the equip flow (`XAB_EQ`, `XAB_EQT`, 28906) so a key press equips and FIRE casts.
2. Brimstone Orbital Strike and Miks Waveform use no tactical map (add `a18Tac` branches).
3. Tactical-map abilities: ALT FIRE should CAST the placed points (Sky Smoke, Ruse, Waveform); in code it cancels.
4. Harbor High Tide has no steering / ALT FIRE stop and moves at 6 m/s instead of 25. Harbor Cove has no marker placement and no shield mode. Harbor Reckoning has no REACTIVATE stop.
5. Viper Q / E / X place AND activate in one press; fuel regen is 6x too fast.
6. Miks M-pulse pulses once instead of repeatedly; Harmonize has no ally target.
7. Brimstone Incendiary / Viper Snake Bite do not fly; Stim Beacon radius 4 vs 6 and buffs only the player.
8. Astra stars: nearest star to the crosshair fires from anywhere; Gravity Well / Nova do not affect the player and allies.
9. Clove Pick-me-up needs no dead-body target; Not Dead Yet has no REACTIVATE.
