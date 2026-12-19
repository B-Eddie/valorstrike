# Ability audit, group 2: Killjoy, Raze, Skye, Cypher, Chamber, Breach

Read-only audit. Offline paths only (index.html); the server (`server/src/abilities.js`, `devices.js`) was only grepped, not audited.
Nothing was run in a browser, so every "CODE does" line is from reading source; visual claims are from the official clips (contact sheets in the scratchpad).
Specs: wiki.playvalorant.com/en-us/<Ability> (fetched 2026-12-18) unless stated.

Input framework (index.html:28879-29070): an ability key press EQUIPS the ability only if the agent/key has a `XAB_EQ` test (line 28906). FIRE then casts, ALT FIRE sets `J.abAlt` and `mpAltHeld` for the alternate. `XAB_HOLD` (28927) lists the hold abilities. A key with no `XAB_EQ` entry is cast on the key press, with no equip and no click.
XAB_EQ entries: Killjoy c/q/e/x, Raze c/q/e, Skye e/x, Breach c/q/e/x, Cypher c/e/x, Chamber c/e.

## Top mismatches (ranked)
1. Skye Regrowth (C): cast on key press and runs until C again. Real: equip, HOLD FIRE to heal, release stops, needs line of sight.
2. Skye Trailblazer (Q): launched on key press. Real: equip, FIRE takes control, FIRE again leaps.
3. Cypher Spycam dart: bound to the F key, and left click is swallowed while in the camera. Real: dart is FIRE. The dart is also an aim-cone hitscan tag, not a projectile.
4. Raze Blast Pack (Q): goes through the equip-then-click flow. Real: instant throw on key press, no equip, no click.
5. Raze Paint Shells and Killjoy Nanoswarm: ALT FIRE (underhand/lob) is ignored. `J.abAlt` is set but `rsKey` and `okKey` never read it. Both are fixed-speed throws, and Nanoswarm is not a projectile at all (placed at the crosshair ground point, up to 15 m).
6. Skye Seekers: offline seekers home in a straight line through walls at 12 m/s and double up on one target when fewer than 3 enemies are alive. Real: ground-following, blocked by walls, one per enemy.
7. Chamber Headhunter scope: the code path exists (see Chamber Q); I could not run it. Likely failure points are listed there.
8. Cypher Neural Theft: no aim/LOS requirement, picks any corpse within 18 m.
9. Breach/Chamber and the rest: minor (see blocks).

---------------------------------------------------------------------------

## KILLJOY (keys: C Nanoswarm, Q Alarmbot, E Turret, X Lockdown)

### C Nanoswarm
- SPEC: equip 0.74 s, FIRE throws (projectile, sticks to horizontal terrain, goes hidden), ALT FIRE underhand lob, ACTIVATE (key again) starts ~1 s windup then 4.5 m cylinder for 5 s, 45 dmg/s (180 total), hurts allies. Grenade 20 HP. Pick-up only in the buy phase. Dies with Killjoy (reveals). (wiki Nanoswarm)
- CODE: `XAB_EQ.Killjoy.c` equips only when no pending (inactive) nano exists; C with a pending one goes to `okKey` and activates all pending at once (index.html:12186-12192). Placement: `okGround(15)` = instant drop at the ground point under the crosshair, no flight (12192).
- MISMATCH:
  1. (behaviour, medium) ALT FIRE underhand is not implemented; `J.abAlt` is never read in `okKey` KeyC.
  2. (behaviour, medium) No projectile arc: it appears instantly at the crosshair floor point up to 15 m. Cannot throw over a wall, lands where you point regardless of arc.
  3. (behaviour, low) Activate hits all pending nanos at once; real activates all landed ones too, probably the same (unverified).
  4. Pick-up in buy phase only: not verified.
- FIX: in `okKey` KeyC (12192) spawn a projectile like `cyCageKey` does (position + velocity, `cyCageTick` style) using speed XNANO throw (FIRE ~ 15 m/s, ALT FIRE ~6 m/s lob read from `J.abAlt`), set `p` on landing; keep `on:false` until landed.

### Q Alarmbot
- SPEC: equip 0.85 s, FIRE places on horizontal terrain within 10 m (pink/red indicator), no alt fire, stealths; recall 20 s cd; 20 HP; detects enemies 5.5 m, visible within 7 m; jumps/explodes within ~2 m, Vulnerable 4 s. (wiki Alarmbot)
- CODE: equip flow, `xAimPlace(10)` crosshair placement with indicator ghost and refusal on bad spot (38461-38500, okPlace wrapper); `XALB` values match; recall in `xRecall` (38813). Look: `kjxAlarmbotBody/Place` model used.
- MISMATCH: none found in behaviour. Not verified: the bot's chase/explosion visuals (contact sheet only; see look note).
- FIX: none.

### E Turret
- SPEC: equip 1.1 s, FIRE places within 4.5 m, HOLD ALT FIRE rotates, ACTIVATE flips 180 deg, deploy 2.7 s, 100 deg cone, 0.75 s windup, 100 HP, recall 20 s / destroyed 45 s (patch 13.10; our reference md says 60 s). (wiki Turret)
- CODE: equip + `XROT` rotation (28960-28975) + `xAimPlace(4.5)`; `XTUR` windup 0.75, deploy 2.7, cone 100 (13036); recall in `xRecall`.
- MISMATCH: destroyed cooldown. Check the destroy path sets 45 s, not 60 s (low; not traced). Otherwise matches.
- FIX: grep `J.tur` destroyed handler and set cooldown 45 (wiki, v13.10).

### X Lockdown
- SPEC: equip 0.8 s, FIRE plants in front, 13 s windup, 32.5 m radius, 200 HP, detain 8 s, enemies can destroy it. (wiki Lockdown)
- CODE: equip, plant 1 m in front via `okPlace(kjLd, ..., 1)`; `J.ld = {t:13, hp:200}`; 32 m ring (12205-12207).
- MISMATCH: radius 32 vs 32.5 (trivial). Otherwise OK.

---------------------------------------------------------------------------

## RAZE (C Boom Bot, Q Blast Pack, E Paint Shells, X Showstopper)

### C Boom Bot
- SPEC: equip 1.1 s, FIRE deploys after 0.7 s, bot rolls forward, bounces off walls, locks onto the first enemy in a 15 m FRONTAL cone, explodes within 2.5 m, 30-80 dmg (full inside 2 m, min at 6 m), 60 HP, 5 s life, never hurts Raze/allies. No reactivate documented. (wiki Boom Bot)
- CODE: rsKey KeyC (12424-12428): spawns the bot 1.2 m ahead instantly (no 0.7 s deploy delay visible; check `XAB_WIND`), bounces off walls (`o.dx = -o.dx`), `XBB` sight 15 / trig 2.5 / windup 0.6 / hp 60 / life 5 (12594). Target scan `xBbTg` uses ANY direction with LOS inside 15 m (12497-12498), not a frontal cone.
- MISMATCH: (behaviour, low) detection is omnidirectional (real: frontal cone, so you can walk behind it). Bot turns the whole way back on wall hits (real: bounces, similar).
- FIX: in `rsTick` Boom Bot loop, require `(q - p) . (dx,dz) > cos(cone/2)` (about 0.5 for a 120 deg cone; the real cone angle is not on the wiki: unverified) before accepting a target.

### Q Blast Pack
- SPEC: INSTANT throw on key press, no equip (wiki: "INSTANTLY throw"), sticks to first surface, arms 1.5 s, REACTIVATE detonates, auto at 5 s, 20-50 dmg, no ALT FIRE. Pack can be shot. Allies get slight knockback only. (wiki Blast Pack)
- CLIP: raze_q: hand throw with no gun equip animation, pistol remains in hand, pack lands, detonates on second press.
- CODE: `XAB_EQ.Raze.q` exists (28912) so Q equips the pack and needs a click. `XAB_EQT` has no Blast Pack entry (falls to 0.5 s). Detonation on Q again works through the replay path (12437, `rsPack`).
- MISMATCH: (behaviour, HIGH for feel) equip-then-click instead of instant. Costs a click and 0.5 s per throw; combos like pack then jump need speed.
- FIX: delete `q:` from `XAB_EQ.Raze` (28912) and add `Raze: "q"` to `XAB_INST` (29031) with `XAB_UNEQ.Raze.q` = 0.7 so the gun is put away and re-equipped as for Jett's Cloudburst; make `xInstSig` return `[J.q, RS.pk.length]` for Raze.

### E Paint Shells
- SPEC: equip 0.8 s, FIRE throws, ALT FIRE lobs underhand (shorter), explodes at 2.25 s, 4 sub-munitions after 0.667 s, 55 to 1 dmg, hits allies, 2-kill restock. (wiki Paint Shells)
- CODE: `rsKey` KeyE (12441-12444): `rsObj("nade", ..., 1.3, 14, 3)` = fixed speed 14, up 3; `XPS.fuse`. `J.abAlt` not read.
- MISMATCH: (behaviour, medium) ALT FIRE lob missing.
- FIX: in `rsKey` KeyE choose `J.abAlt ? rsObj("nade", 0xffb21f, 1.3, 6, 2) : rsObj(..., 14, 3)`; also in the online cast message (`mpCastSelf`) make sure `alt` is sent (grep shows `mpAltHeld` is set in `xEqCast`, so the server may already branch; unverified).

### X Showstopper
- SPEC: equip 1.4 s, one rocket, explodes on contact, knocks Raze back, 150 dmg inner 4 m falling to 30 at 7 m, 10 s max then permanently unequipped. (wiki Showstopper)
- CODE: `rsKey` KeyX sets `RS.ss`, `RS.sst = 10`, `RS.ssd` windup; `rsFire` on click; `rsBoom(..., XSS.outer...)`.
- MISMATCH: none found. Not verified: self-knockback magnitude; the 10 s timer starting at press (wiki: includes equip time: ok).

---------------------------------------------------------------------------

## SKYE (C Regrowth, Q Trailblazer, E Guiding Light, X Seekers)

### C Regrowth
- SPEC: equip 0.5 s, HOLD FIRE heals allies in range AND line of sight (18 m, 20 HP/s), 100 HP pool drains only when a heal happens, cannot heal self, unequip keeps the remaining pool, reuse later. (wiki Regrowth)
- CLIP: skye_c: hands up, yellow motes on the hands for as long as the heal is held, ends when released.
- CODE: `XAB_EQ.Skye` has only `e` and `x` (28915), so C is cast on key press: `rsKey` KeyC (12449-12455) creates the aura and runs until C is pressed again or the pool is empty. Heal loop (12494-12498) uses distance only, no LOS.
- MISMATCH: (behaviour, HIGH) no equip, no hold-to-heal: heals indefinitely after one tap. (behaviour, medium) no line-of-sight check, heals through walls.
- FIX: add `c: () => J.c >= 1 && J.cd.c <= 0` (or pool>0) to `XAB_EQ.Skye`, `Skye: { c: 0.5 }` in `XAB_EQT`, `c: "heal"` in `XAB_HOLD`. In `xEqTick` for the hold state, call a heal tick while `fireHeld` and stop on release (do not consume the charge until pool is spent; keep `RS.rg.pool` across equips, e.g. `RS.rgPool`). In the heal loop add `los(eyeSkye, eyeAlly)`.

### Q Trailblazer
- SPEC: equip ~0.8 s, "FIRE to take control. FIRE again to lunge and explode." Tiger moves with WASD+jump, 6 s, 80 HP, 12 m leap, 3.5 m blast, 30 bite, 2.5-4 s concuss; Skye's body stays vulnerable and damage cancels it; recasting cancels. (wiki Trailblazer)
- CLIP: skye_q: equip animation (tiger spirit in hands), then green POV with the tiger running, leap and burst.
- CODE: no `XAB_EQ.Skye.q` so Q launches the tiger immediately (12456-12461) and Q again returns; click leaps (`drDart`/`tbLeap`). Concuss/bite values correct (XTB).
- MISMATCH: (behaviour, medium) cast on key press, no equip/FIRE step. Tiger spawn point is 0.8 m ahead rather than a deployed take-control.
- FIX: add `q: () => J.q >= 1 && J.cd.q <= 0 && !J.dr` to `XAB_EQ.Skye`, `Skye.q: 0.8` in `XAB_EQT`, `XAB_UNEQ.Skye.q`; FIRE then runs the current `rsKey` KeyQ body. Leap click path unchanged.

### E Guiding Light
- SPEC: equip 0.8 s, FIRE sends the hawk, HOLD FIRE steers (crosshair), reactivate flashes (0.3 s windup), 18 m/s, 2 s, blind 1 to 2.25 s by flight time, auto flash at end. (wiki Guiding Light)
- CODE: `XAB_HOLD.Skye.e = "hawk"`, steer latch via `fireHeld` (12470-12472, 12511), `XGL` values match, flash blocked by LOS (12409).
- MISMATCH: none in behaviour. Not verified: whether a left click (not only E) pops the hawk while flying; wiki lists REACTIVATE only. The hawk flash hits bots with a facing dot > 0.3 test (a "looking at it" rule) which is more lenient than "in LOS" but is plausible.

### X Seekers
- SPEC: equip 0.8 s, FIRE sends up to 3 seekers, one per closest enemy, ground units, 120 HP, 15 s, nearsight 3 s / slow 5 s 60 %. (wiki Seekers)
- CODE: `rsKey` KeyX (12462-12467): `tg: live[i] || live[0]` (duplicates onto live[0] if fewer than 3), seekers move straight toward the target through walls at 12 m/s (12514-12521) with no ground follow.
- MISMATCH: (behaviour, medium) passes through walls; (low) double-targeting.
- FIX: path the seekers over the nav mesh (reuse the Boom Bot `blocked()` slide logic at 12504-12505) and skip creating a seeker when no unique enemy remains.

---------------------------------------------------------------------------

## CYPHER (C Trapwire, Q Cyber Cage, E Spycam, X Neural Theft)

### C Trapwire
- SPEC: equip 0.8 s, FIRE places between two opposing surfaces (20 m reach, 15 m max wire, blue/red indicator), arm 0.7 s windup, slow 1.25 s, reveal if the wire is not destroyed, 20 HP, pick up for a refund. (wiki Trapwire)
- CODE: equip, `cyWireSpot` (refuse when not between two surfaces, 12945), recall via `xRecall`.
- MISMATCH: reveal/slow timing not traced (offline `cyWire`). Ref md says "slow 50 % and reveal after 0.9 s" vs wiki "slow 1.25 s"; unverified which constant the code uses.

### Q Cyber Cage
- SPEC: instant toss on the key (wiki: "Firing throws the cage instantly" / description "INSTANTLY toss"), second press (aimed) activates it, 0.75 s form + 6 s + 0.5 s = 7.25 s, 3.72 m radius, blocks vision only (no slow), buy-phase pickup. (wiki Cyber Cage)
- CODE: `cyCageKey` (12928-12942) instant toss, or activate the cage you aim at (`CYCG.aim`) else nearest; `XPLACE.Cypher.q` indicator. Matches the clip (cypher_q): toss, cylinder grows, translucent cylinder with blue rim.
- MISMATCH: none in behaviour. Look: not compared pixel by pixel.

### E Spycam
- SPEC: equip 0.8 s, FIRE places on a vertical wall within 20 m and up to 4.5 m above, deploy 1.15 s, REACTIVATE (E) to control, FIRE inside the camera = tracking dart (6 s cd), dart reveals every 2 s until removed (1.85 s channel), damage ends control, 1 HP, 20 s recall / 45 s destroyed. (wiki Spycam)
- CODE: `cyKey` KeyE (12975+): placement + `XCAM` checks OK, E again to view, E to exit, damage exits view (13157). Dart: `addEventListener("keydown", ... e.code !== "KeyF" ...)` (the dart is F) and `shoot` returns early while `BC.cv` so LEFT CLICK DOES NOTHING in the camera. `cyDart` picks the best enemy inside a 0.985-cosine cone (about 10 deg) with LOS and tags instantly (no projectile flight/miss).
- MISMATCH: (behaviour, HIGH) dart on F instead of left click; (behaviour, medium) aim-assist cone and no projectile; the Spycam hint text says "F tracking dart" (12988). (low) the dart cooldown and reveal numbers match.
- FIX: in the `shoot` wrapper (12968) replace `if (BC.cv) return;` with `if (BC.cv) { cyDart(); return; }` and drop the KeyF listener (keep it as an extra bind if wanted). Make `cyDart` a short ray/projectile: ray from `C.p` along the camera direction, hit-test head/body (`bots[].body/head`) like `bcFire`, tag only on a hit; update the say() texts.

### X Neural Theft
- SPEC: ACTIVATE on a targeted corpse (18 m), instant hat throw, reveals all enemies at 2 s and then 4 s later (6 s total), time limit on corpses removed in v5.10. (wiki Neural Theft)
- CODE: nearest dead bot within 18 m (12991-12996), reveal at 2 s and 6 s for 1.6 s.
- MISMATCH: (behaviour, medium) no need to look at the corpse. Reveals the nearest corpse's pulse origin only.
- FIX: require `xRcAimed(corpse, 18, 0.9)` (exists, 38811) plus `los`.

---------------------------------------------------------------------------

## CHAMBER (C Trademark, Q Headhunter, E Rendezvous, X Tour De Force)

### C Trademark
- SPEC: equip 1 s, FIRE places (12 m, horizontal), arm 2 s, 10 m scan, 0.9 s windup, 6 m slow field 4 s, 20 HP, recall 30 s. (wiki Trademark)
- CODE: equip + `xAimPlace(12)` + indicator ghost, `XTMK`, recall. Matches.

### Q Headhunter (reported: "no scope")
- SPEC: instant-key weapon equip (0.3 s), FIRE shoots (semi 4/s, 8 rounds bought in the buy phase), ALT FIRE aims down sights at 1.5x ("FIRE to shoot. ALT FIRE to aim down sights"), 55 body / 159 head / 46 legs, high wall pen. (wiki Headhunter)
- CLIP: chamber_q: pistol equip, reticle with a gold/orange hexagonal ADS frame on one frame, kill shot.
- CODE: `bcKey` KeyQ (12771-12772) sets `BC.eq = "hp"`; `xChSightGun()` returns "Headhunter" (14622) so right-click reaches `xScopeT` -> `setScope(true)` -> `ads = 1` (7976 includes `Headhunter: 1`), `XZ.Headhunter = 1.5` (14535), the frame is the SVG `#xChHpSight` (`xADov`, 14554). Right-click path (6026-6036) keeps right-click for ADS when `xChSightGun()` is set.
- MISMATCH: scope plumbing exists offline, so the "no scope" report could not be reproduced by reading alone. Candidates (unverified, need a browser):
  1. `setScope` has the safety net at 7595 and `xAD` gate (`xADu` line 14548 `XZ[xSCw()]`): fine for hp, but the 3D hip gun is hidden by `bcVm` and the FP rig (`XAF_GUN.hp`) has no ADS pose, so the weapon never moves to the eye and only the faint overlay frame shows. That would look like "no scope".
  2. Online: `xChRounds`/NET path (12838, 27364) loads the real ammo into the gun; the server weapon "Headhunter" may lack an ADS entry so the client unscopes.
  3. Hold-vs-toggle: right-click is hold by default (`S.adsHold`), so tapping looks like nothing.
- FIX: in a browser, press Q then right-click and read `ads` and `camera.fov` (expect 1 and about 47.5 deg vertical). If `ads` is 1 but nothing is visible: make `xADov` draw `#xChHpSight` at full opacity regardless of `xAD.k`, and hide `R.root` for `k === "hp"` when `ads === 1` (like the existing `k === "sn" && ads === 2` rule at 29736+52). If `ads` stays 0: look at who calls `setScope(false)` after Q (grep `setScope(false)` in `jKey` wrapper 29040 area; the "ability cast unscopes" wrapper triggers for ANY ability key and for Q itself).
- Also (low): Q again holsters, correct.

### E Rendezvous
- SPEC: equip 0.8 s, FIRE places anchor (8.5 m) visible to all, E (within 18 m, grounded) teleports in 1.3 s (0.1 + 1.2), recall from range 0.7 s, 50 HP, 30 s cd, instant weapon re-equip. (wiki Rendezvous)
- CODE: equip flow, `xAimPlace(8.5)`, teleport check on `XPAR2.rdv` distance (12782-12786), recall when out of range (38815), 1.3 s `BC.rdv`.
- MISMATCH: (behaviour, low) does not require Chamber to be grounded; does not make the anchor destroyable (not traced: grep `BC.an` damage). Cooldown only starts at teleport (30 s ok).

### X Tour De Force
- SPEC: summon 2.3 s, 5 rounds, semi 0.9/s, 150 body / 255 head, ALT FIRE ADS (2.5x-5x estimate, Operator-like), kill leaves a 6 m slow field for 4 s, unequip 1 s when empty, re-equip 0.667 s. (wiki Tour De Force)
- CODE: `bcKey` KeyX (12789-12795), `XTDF` (12718), `xTdfOp` uses the Operator zoom table (`XSZ.Operator` 2.5x/5x) and the `tdf` scope overlay (`xScopeLook`). Slow field `bcTdfField`.
- MISMATCH: none in behaviour. The scope is implemented. Re-equip time on X toggling uses a fresh 2.3 s only for the first summon (BC.td > 0 toggles instantly): wiki re-equip 0.667 s, so ours is too fast (low).

---------------------------------------------------------------------------

## BREACH (C Aftershock, Q Flashpoint, E Fault Line, X Rolling Thunder)

All four equip (XAB_EQ) as the wiki says. Equip times in XAB_EQT: c 0.9, q 1.1, e 0.8, x 1.1: all match the wiki.

### C Aftershock
- SPEC: FIRE sends the charge through a wall (35 m, wall required, yellow/red crosshair), 2.2 s windup, two ticks of 80 at 0.6 s, 3 m radius, 10 m long. (wiki Aftershock)
- CODE: `bcWall(XBRW.reach)`; refuses with "Aim at a wall within 35 m"; ticks 0.6 s apart, 80 dmg, radius 3 (12752, 12806-12810).
- MISMATCH: (look/behaviour, low) no yellow/red aim indicator while equipped; no projectile travel (charge appears at the far side at once). Fault line has the same absence of an aim line.
- FIX: reuse `xPlaceTick` ring with `bcWall` result (green/red).

### Q Flashpoint
- SPEC: 1.1 s equip, 0.5 s windup, up to 2.25 s blind, through up to 10 m of wall, flashes allies and Breach. (wiki Flashpoint)
- CODE: windup via `xWf("flashpoint")`, `bcFlash(p)`; same wall requirement.
- MISMATCH: not traced whether the player is flashed by his own Flashpoint (low).

### E Fault Line
- SPEC: HOLD FIRE to extend 8-56 m over 1 s, spawns 8 m ahead, 8 m wide, 1.1 s windup, 2.5 s concuss; no ALT FIRE. (wiki Fault Line)
- CODE: `XAB_HOLD.Breach.e = "fault"`, `xEqHoldPw`, `bcLine`; ALT FIRE ignored; HUD charge bar `xBowHud`.
- MISMATCH: none in behaviour; no ground aim strip (look, low).

### X Rolling Thunder
- SPEC: equip 1.1 s, FIRE sends the wave: 8 m ahead, 32 m long, 18 m wide, 0.6 s channel, 7 m knock-up, 4 s concuss. (wiki Rolling Thunder)
- CODE: `BC.fq` k:"rt" built at the player's position and yaw; the offline knockback only moves bots (ref md note).
- MISMATCH: (low) the offline player is not knocked up if he stands in his own wave (real: yes for allies and self). Not verified.

---------------------------------------------------------------------------

## Could not verify
- Any runtime behaviour (no browser run). Headhunter scope is the main unknown.
- Boom Bot frontal cone angle (wiki gives only "frontal cone 15 m").
- Whether FIRE pops the Skye hawk in addition to E.
- Server-side parity for each item (only grepped).
- Visual comparison per frame; contact sheets were viewed for Chamber q/x/e/c, Cypher q/c/e, Killjoy e, Raze q, Skye q/c only. Clips not viewed: killjoy c/q/x, raze c/e/x, skye e/x, cypher x, breach c/q/e/x.
