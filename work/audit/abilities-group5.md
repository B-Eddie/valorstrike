# Ability audit group 5: Fade, Gekko, KAY/O, Deadlock, Tejo, Veto
Read-only audit. Spec = wiki.playvalorant.com/en-us/<Ability> (fetched this session). Code = /Users/eddieb/Coding_Projects/valorstrike/index.html (offline path; online uses server rows, not audited).
Clips viewed (contact sheets): fade_c, gekko_q, kay-o_e, tejo_x, veto_c. The other clips were NOT viewed; look notes for them come from the spec only.

## Cross-cutting findings (affect most abilities below)
1. NO EQUIP-THEN-FIRE for 5 of 6 agents. `XAB_EQ` (index.html:28906) only lists Deadlock.c plus Phoenix/Sova/Sage/Reyna/Omen/Killjoy/Raze/Skye/Breach/Cypher/Chamber; `A18EQ` (39427) adds Waylay q, Miks c, Iso c, Yoru c/x. Fade, Gekko, KAY/O, Tejo, Veto and Deadlock Q/E/X are absent. Pressing the key calls `jKey` -> `a18Key` (39057) and the ability fires at once (`spend()` + effect). Real VALORANT: all of them are EQUIP, then FIRE (left click), and several have ALT FIRE. Result: no equip time, no hand-held item, no gun-lowering, no click-to-throw, no ALT FIRE lob/underhand. Fix: add these abilities to `XAB_EQ`/`XAB_EQT` (wiki equip times below) the way `A18EQ` does for Iso/Yoru (`a18EqOff` path), route the release through `XABT.castKey`, and pass `J.abAlt` for the alt variants (Gekko C/Q?, KAY/O C/Q, Deadlock E, Veto Q). Mirror the server list `ABILITY_EQUIP` (server/src/abilities.js:37), which also lacks them.
2. Throws are not projectiles. `a18Aim(14)` (38654) = raycast to the first wall or a fixed 14 m, then the effect appears there after a fixed delay (`a18Orb`, 0.4-0.9 s). Fade Q/E, Gekko C/E, KAY/O C/Q/E, Tejo Q, Deadlock Q/E, Veto Q all use it. Real throws fly much farther than 14 m (Class 2 projectile, bounce/stick rules). So a throw at a far wall lands 14 m short, ALT FIRE short lob and bounces do not exist, and "sticks to horizontal surface only" rules (Mosh Pit, Chokehold, Sonic Sensor, Special Delivery, FRAG/ment) are not modelled. Fix: replace `a18Aim` for throws by the shared `SovaBolt.orb`/`xBoltRay` flight used for Clove/Harbor (39100-ish: `SovaBolt.orb([eye],[dir],xBoltRay,groundAt)` gives `fl.end`, `fl.t`) and use the flight time as the delay; add an underhand variant (shorter range) for ALT FIRE.
3. Reactivate/early-drop and recall missing for thrown devices: Fade Seize/Haunt (REACTIVATE drops early), Deadlock Sonic Sensor recall (pick up), KAY/O ZERO/point has none in spec (ok).
4. Globule (Gekko): `a18Glob` (39256) just starts a 15 s timer that refunds the charge (39357). Real: the creature turns into a physical Globule that Gekko must walk to and reclaim (instant interact); if he does not, the ability is lost. Fix: spawn a pickup at the creature's death point and refund only on pickup.

---
## FADE
### C Prowler
SPEC (wiki Prowler): EQUIP 1.1 s, FIRE launches, HOLD FIRE steers toward crosshair (without hold it cannot be steered). 10 m/s -> 12 m/s on agent, 15 m/s on trail. Detects agents 15 m, trails 10 m, frontal cone. 2.5 s search, bite windup 0.6 s, nearsight 2.75 s, 60 HP. 2 uses, 250 cr. Ground, cannot pass walls.
CODE (39163): instant on key press. `a18Seen(P,30)[0]` picks the first enemy visible within 30 m; if none, NOTHING spawns but the charge is spent (`spend()` ran first). If found it runs straight at it (`a18Fx kind:"seeker"`, speed 9).
MISMATCH: (1) no equip/click; (2) no run-forward when no enemy is seen, charge lost; (3) no HOLD FIRE steering; (4) homes through 30 m regardless of cone/15 m; no trail hunting; (5) speed 9 flat vs 10/12/15.
FIX: add to equip table (equip 1.1, hold "steer" like Skye hawk `XAB_HOLD`); spawn the Prowler always, move forward along aim, steer to crosshair while FIRE held, pick targets in a 15 m cone only; do not spend the charge until it launches.

### Q Seize
SPEC: EQUIP 0.8, FIRE throws, REACTIVATE drops early, max air 1.5 s then falls vertically. 0.7 s wind after landing, 6.58 m, 4.5 s, 75 decay, tether + deafen needing LOS. 200 cr.
CODE (39164): instant; orb flies 0.5 s to <=14 m point; pool + `b.teth` + decay for bots within radius (no LOS check, `a18BotsIn`).
MISMATCH: no equip/FIRE; no REACTIVATE drop; 14 m cap; no 0.7 s wind (0.5 s flight only); no LOS requirement; no deafen.
FIX: equip entry, flight via shared bolt path with 1.5 s max, recast handler in `a18Key` (like the Veto cept branch at 39072) to land early, LOS filter via `los()`.

### E Haunt
SPEC: EQUIP 0.85, FIRE throws, REACTIVATE drops early; 0.825 s wind, 30 m LOS reveal, 1.5 s eye, 12 s Terror Trail, 1 HP, 50 s cd.
CODE (39165): instant, orb 0.4 s, `b.mark = reveal(12)` on every bot within 30 m (no LOS test).
MISMATCH: no equip/FIRE; no REACTIVATE; reveal ignores walls (real needs line of sight); no 1.5 s eye vs 12 s trail split; the watcher cannot be shot (1 HP) offline (not seen in code, unverified).
FIX: as Seize; filter by `los()`.

### X Nightfall
SPEC: EQUIP 0.7, FIRE, 0.6 s wind, 40 m x 20 m wave travelling forward, 80 decay (10 ticks), deafen + Terror Trail 8 s, screech on hit.
CODE (39166 + case "nightfall" 39391): instant; `fdxNightfall(...,14,9,2.5)` visual is 14 m by 9 m; after 0.7 s the bots in a 40x20 strip (`a18StripBots`) take 75 decay all at once and mark 12 s.
MISMATCH: no equip/FIRE; wave is instantaneous (no travel, no wall stop); visual size 14x9 vs real 40x20; decay 75 vs 80; mark 12 s vs 8 s; no deafen; strip ignores walls.
FIX: equip 0.7; `C.nightfall` decay 80, mark 8; make visual and hit strip travel together and stop at walls; pass the real length/width to `fdxNightfall`.

---
## GEKKO
### C Mosh Pit
SPEC: EQUIP 0.9, FIRE throw, ALT FIRE lob (underhand), splash on horizontal surface, 3 s then 150/75 explosion, 30 DoT, hurts allies/self, becomes Globule.
CODE (39169): instant; pool at `a18Aim(14)`; `a18Fx kind:"boom"`; `a18Glob`.
MISMATCH: no equip/FIRE/ALT FIRE; 14 m cap; globule auto-refunds (cross-cutting 4); DoT constant `dps:10` vs 10/s (30 total over 3 s: ok).
### Q Wingman
SPEC: EQUIP 0.9, FIRE sends it forward, ALT FIRE sends it to plant/defuse the spike; 6.3 m/s, 65 degree cone 15 m, concuss 2.5 s within 6 m after 0.6 s clap, 60 HP, 5 s, jumps over obstacles, can be concussed, Globule.
CODE (39170-39171): instant on press. `a18WingPlant(P)` is tried first: if Gekko carries the spike and stands at a site, ANY press (no ALT FIRE) sends it to plant. Otherwise chases the first seen enemy (30 m), or goes to defuse if no enemy seen and a spike is planted.
MISMATCH: plant/defuse is chosen by state, not ALT FIRE (a normal FIRE near a site auto-plants, ALT never defuses on purpose); no equip; with no enemy and no spike nothing spawns but the charge is spent; real Wingman runs forward regardless; speed ok; concuss at arrival, not a cone clap.
FIX: ALT FIRE flag selects plant/defuse; plain FIRE runs forward along aim; do not spend when nothing spawns.
### E Dizzy
SPEC: EQUIP 0.9, FIRE throws; floats, acquires enemies in LOS within 45 m, 0.35 s later plasma 2.5 m blind 2 s (1 s full + 1 s fade), 20 HP, 1 s active; globule.
CODE (39172-39173): instant, orb flies to `a18Aim(14)` in 0.5 s, then picks the NEAREST SEEN enemy within 45 m of the landing spot and blinds around it.
MISMATCH: no equip/FIRE; 14 m flight cap; blind applies to bots only and ignores the player/allies in range (spec: allies can be blinded); blind does not fade, no angle falloff. Dizzy is a projectile that flies and then floats; here it appears at the landing point.
### X Thrash
SPEC: EQUIP 0.9, FIRE takes control (first person, limited vision), movement keys steer, FIRE again lunges 13 m/0.8 s with third-person camera, FIRE during the lunge explodes early, ability key again ends; 6 s, 11.22 m/s, 5 m, detain 6 s incl. allies/self, 180 HP, body vulnerable.
CODE (39174, `a18DrStart("thrash")` 39220, `a18DrTick/Fire/Boom`): instant start on X (no equip), FIRE lunges, FIRE again booms, X cancels (39060). Speed 11.22, lunge 13/0.8, r 5, detain 6.
MISMATCH: no equip step; camera is chase view from the start (real: first person then third person on lunge); `a18DrBoom` detains bots only (not allies/self); Thrash has no HP offline (cannot be shot); cancelled Thrash should stay in place (it ends the device here).
---
## KAY/O
### C FRAG/ment
SPEC: EQUIP 0.7, FIRE throws, ALT FIRE lobs; sticks to horizontal surfaces; 0.5 s wind, 4 pulses 1 s apart 60 -> 25, damages allies/self/Fade's Prowler, no LOS needed.
CODE (39176 -> `a18Frag` 39805): instant, throws to `a18Aim(14)`, canister arcs 0.45 s, pulses as spec.
MISMATCH: no equip/ALT FIRE; 14 m cap, no sticking to walls/bounce; allies/self damage: comment says reduced; unverified.
### Q FLASH/drive
SPEC: EQUIP 0.8, FIRE overhand (1.6 s fuse), ALT FIRE underhand (1.0 s), bounce starts 0.8 s windup, blind 2.25 s max, allies too.
CODE (39177): `a18Orb(p, J.abAlt ? 1.0 : 1.6, ...)` + `a18Blind`. Offline cast is instant on key; ALT FIRE flag is only seen online (`a18CastReq` m.alt) because no equip click exists.
MISMATCH: no equip/click so ALT FIRE underhand is unreachable offline; no bounce-fuse (0.8 s after bounce); lands within 14 m; blind only by distance, no look-away.
FIX: add KAY/O q (and c) to `A18EQ`/`A18EQT {q:0.8,c:0.7,e:0.8}` and let `xEqFire(alt)` set `J.abAlt`.
### E ZERO/point
SPEC: EQUIP 0.8, FIRE throws (knife sticks to first surface), 1 s wind, 15 m, suppress 8 s, no exact positions, 20 HP, enemies only.
CODE (39178 -> `a18ZeroPoint` 39775): instant; knife arcs 0.32 s to the 14 m aim floor point (floor only); pulses at the spot.
MISMATCH: no equip/FIRE; floor only (cannot stick to a wall/ceiling, no 'first surface'); 14 m cap; knife HP/destroy-by-shot unverified; no "One suppressed" callout (not checked).
### X NULL/cmd
SPEC: X instant, 1 s wind, 42.5 m, 5 pulses every 3 s over 12 s, 4 s suppress, +10% fire/reload/equip, downed mode 850 HP/15 s/1.5 s revive.
CODE (39179 -> `a18NullCmd` 39784): matches life 12, pulse 3, r 42.5, supp 4 (A18C 38626); stim in `xStimK` 1.1.
MISMATCH: none in behaviour found (X is instant in real VALORANT too). Not verified: downed/revive path, 1 s wind and the dome look (reference notes say the world dome and lightning are not drawn).
---
## DEADLOCK
### C Barrier Mesh
SPEC: EQUIP 0.8, FIRE throws; lands, deploy 1 s, fortifies at 3 s, HP 320/680 -> 480/1200, 10 m, 30 s, blocks movement only.
CODE (39182, XAB_EQ.Deadlock.c): this is the ONE correctly equipped ability. `a18MeshPlan`, `dlxMeshDisc`, equip 0.8 (XAB_EQT) and unequip 0.7 present.
MISMATCH: none found at the input level. Not verified: allies passing through (spec silent).
### Q Sonic Sensor
SPEC: EQUIP 0.8, FIRE places (max 14 m, 2 uses), 1.75 s deploy, triggers on run/jump/shoot/reload/plant; 0.5 s then concuss 2.5 s; area 9x8 m; 20 HP; pick up (27 m) to refund.
CODE (39182): instant place at `a18Aim(14)`; `kind:"sensor"`, `arm:1`, life 30, concuss 2.5 on sound (bots).
MISMATCH: no equip/FIRE; no pickup/recall; trigger only by bots' noise (not checked which sounds); area is a circle r 8 vs 9x8 box; no 1.75 s deploy.
### E GravNet
SPEC: EQUIP 0.8, FIRE throws, ALT FIRE lobs, 0.4 s after landing 6.5 m wave through terrain, crouch + 70% slow until a 1.5 s removal channel; affects allies/self.
CODE: instant, `a18Orb(p, 0.4)`, `b.gnet` for enemy bots in 6.5 m, slow 0.3 factor, removal 1.5 s only when `b.see` is 0 (39254 comment).
MISMATCH: no equip/ALT FIRE; 14 m cap; applies to bots only (not the player or allies); removal channel is blocked by `b.see` (spec: channel is always possible); wave through walls: yes (a18BotsIn, no LOS) OK.
### X Annihilation
SPEC: EQUIP 1.1, FIRE, 0.5 s wind; 82.5 m/s pulse, 40 m, bounces once; 3 m radius pulse expands to 6.5 m at end; cocoon 600 HP; pulled along the path; 7 s; victim dies unless the cocoon is destroyed; 10 s max after equip.
CODE: instant on X; `a18AnniPath` + `a18AnniBeam` (draws immediately); `a18AnniFirst(segs,bots,3)` first bot within radius 3; `b.teth = 7`.
MISMATCH: no equip, no 10 s hold timeout; no 0.5 s wind; pulse is hitscan not 82.5 m/s; no pull along the path (victim stays put), no expanding radius; death on cocoon timeout not checked (unverified).
---
## TEJO
### C Stealth Drone
SPEC: EQUIP 0.8, FIRE takes control, jumping/FIRE pulses (16 m, 0.7 s, LOS, reveal + suppress 8 s), 6 s, 42 HP, ability key again cancels, Tejo vulnerable.
CODE (`a18DrStart("sdrone")`, 39181): starts on C immediately (no equip) -> drone camera, click = `a18DrFire` pulse (r 16, LOS, mark 3 s, supp 8 s), C cancels. Speed 7.
MISMATCH: no equip step; reveal 3 s vs spec (spec silent; reveal likely longer, unverified); drone has no HP offline and Tejo body not marked vulnerable (unverified); the wiki says JUMP (and fire) trigger the pulse, only the click does here.
### Q Special Delivery
SPEC: EQUIP 0.5, FIRE launches a sticky grenade (class 5, sticks anywhere), ALT FIRE adds one bounce; 0.9 s then 1.25/5.25 m, 35 -> 20 dmg, 2.5 s concuss through terrain; allies/self.
CODE (39182-39190): instant on key; `a18Orb(p, 0.9)`; damage only to bots `a18BotsIn` (jHit) and concuss bots; golden dome + smoke visuals.
MISMATCH: no equip/FIRE/ALT FIRE; 14 m cap, no stick-anywhere (wall/ceiling) and no bounce variant; does not damage/concuss the player or allies (spec: self too).
### E Guided Salvo
SPEC: EQUIP map, FIRE sets up to 2 locations, ALT FIRE launches (each missile = one charge); range 45 m; 1.25 s wind, 3 pulses 0.8 s apart, 65/50 dmg, hits everyone.
CODE (`a18Tac` Tejo/e 39035-39045 + `a18TacLocal` 38963): E opens the map; left-click confirms points; at 1 point the player must press E (hint says so); right-click CANCELS; J.e-- once for any number of points; pulses damage `bots`.
MISMATCH: launch is on E, not ALT FIRE (right click cancels instead: inverted); charges: 2 points cost 1 charge (spec 1 per missile); damage to the player/allies not applied (unverified for `kind:"pulses"`); missile flight speed 30 m/s placeholder.
FIX: in `xTacOpen` hook for salvo make `button===2` call the confirm-launch when points exist; decrement `J.e` by point count.
### X Armageddon
SPEC: map, FIRE sets the origin (within 52.5 m), FIRE again pivots the direction and casts; ALT FIRE cancels; 3.08 s wind; 12 x 32 m, 16 segments 2 m, 0.25 s sequence, 60 x 4.
CODE (39043-39047, 38963-38993): single click; direction = origin minus the player's position (`dd` pointing away from Tejo); no second click.
MISMATCH: no pivot/direction click (path always runs radially away from Tejo); ult cost matches 9? (C `armag`) fine.
FIX: second `xTacOpen` stage that previews the line with the cursor and confirms with a second FIRE.
---
## VETO
### C Crosscut
SPEC: EQUIP 0.8, FIRE places (max 20 m, 0.75 s deploy), INTERACT teleports from inside the 30 m cylinder while looking at it (1 s wind + 0.8 s arrival), 20 HP, 2 uses, recall in buy phase.
CODE (39200 + 39074): instant place at `a18Aim(20)`; pressing C again (not INTERACT) teleports; range check 30 m horizontally; no 'looking at it' requirement; no HP; no recall.
MISMATCH: no equip/FIRE; teleport verb is C (spec: INTERACT/F); no look-at check; cannot be destroyed (unverified offline); recast allows only 1 marker (the second charge replaces `A.xcut`?).
FIX: move the teleport to `xdUse` (like the Vyse/Veto handlers at 39446-39448) with a `xRcAimed` check.
### Q Chokehold
SPEC: EQUIP 0.8, FIRE throws, ALT FIRE underhand; sticks to horizontal terrain; 1.5 s deploy + 0.5 s wind; enemy detection 6.58 m with LOS; tether + deafen + 75 decay; 4.5 s; 20 HP; recall in buy phase.
CODE (39201): instant placement at `a18Aim(14)`, `kind:"choke"` armed trap, snare on trigger (`vtxChokeSnare`, 2.5).
MISMATCH: no equip/FIRE/ALT FIRE; 14 m cap; no ceiling/wall check; snare 2.5 s vs tether+decay 75 over 4.5 s (C `choke` has decay 75 slow 2: partially modelled); no deafen; no recall; no shootable 20 HP (unverified).
### E Interceptor
SPEC: EQUIP 0.8, FIRE places 7 m ahead, REACTIVATE activates, 9 s, 18 m LOS, destroys bounce/shootable utility, 20 HP, recall 20 s, cooldown 45 s.
CODE (39202, reactivate 39072): E places at 7 m (`a18Aim(C.cept.place)`), E again activates; F recalls within 8 m (xdUse 39446). Matches the verbs EXCEPT equip/FIRE (placement is on key press).
MISMATCH: only the missing equip step; whether 18 m radius requires LOS and whether it kills Sova/Fade projectiles: partly (`case "ceptor"` 39401 scans `J.orbs`; others unverified).
### X Evolution
SPEC: X, 1 s wind, indefinite duration (until death/round end), heal 40 HP/s, immune to debuffs (not weapon damage), Combat Stim.
CODE (39203, `C.evo` life 12): lasts 12 s, heals 40/s capped at 100 (39336), `A.stim`.
MISMATCH: duration 12 s vs until death/round end; no 1 s wind; no debuff immunity (not checked); healing cap at 100 hp (spec lets it overheal? unverified).
FIX: set `A.evo` to a very large value reset in `a18Round0`; apply `xCleanse`-style immunity.

---
## Top ranked fixes
1. Equip-then-click for Fade C/Q/E/X, Gekko C/Q/E/X, KAY/O C/Q/E, Tejo C/Q, Deadlock Q/E/X, Veto C/Q/E (cross-cutting 1) including ALT FIRE variants (KAY/O C/Q, Gekko C, Deadlock E, Veto Q, Tejo Q).
2. 14 m throw clamp / no projectile flight (cross-cutting 2).
3. Fade Prowler: spends the charge and does nothing with no visible enemy; no HOLD FIRE steering.
4. Tejo Salvo uses E to launch and right-click cancels (spec: ALT FIRE launches); Armageddon has no direction pivot.
5. Veto Evolution 12 s instead of indefinite; Crosscut teleports on C instead of INTERACT.
6. Gekko Globule auto-refunds; Wingman plant/defuse not tied to ALT FIRE; Wingman no-target spawns nothing.
7. Fade Seize/Haunt have no REACTIVATE early drop; Haunt reveals through walls; Nightfall instantaneous, visual 14x9.
8. Annihilation is a hitscan with no pull; Sonic Sensor has no recall.
