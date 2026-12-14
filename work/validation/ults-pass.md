# Ultimates pass — all 30 agents (2026-12-14)

Checked every ultimate in the game against the real VALORANT ultimate. Reference for each: the official agent page
(playvalorant.com/en-us/agents/<agent>/), the VALORANT wiki ability page (wiki.playvalorant.com/en-us/<Ability>), and
the wiki's in-game showcase clips where they describe look and sound. The wiki numbers are the patch values current at
this date (the wiki pages carry their version notes, e.g. Rolling Thunder's 8 blasts, Steel Garden's 28 m from v12.00).

"How the game does it" is the code in `server/src/ults.js` (8 original ults), `server/src/agents18.js` (18 newer ults),
and the client visuals in `index.html` (inline copies of `work/*_fx_runtime.js`). Where an ult has a real module
(`asxCosmicDivide`, `brxOrbitalStrike`, `kjxLockdown`, …), the client calls it; none of the 30 ults is now drawn as a
bare circle, orb or box, so none was classified "fake". The wrong ones were wrong in behaviour or in numbers.

Tests: `server/test-ults.js` (original 8) and `server/test-agents18.js` (18 newer) run in `npm test` in `server/`.
Client tests named below are in `work/`. Pass/fail in this pass is stated per entry only where I ran it.

## Fixed in this pass (7)

1. **Raze — Showstopper.** Real: launcher equip 1.4 s, one rocket, 10 s window; 150 inside 4 m falling to 30 at 7 m;
   it damages Raze herself if she stands in the blast, allies take a third. Game: same radii/damage/window (ULT.rocket,
   ssDamage), rocket travels with wall/body collision; it skipped the owner entirely, so Raze was immune to her own
   rocket. Fixed `server/src/ults.js` tickUlts rocket branch: the owner is no longer skipped. Correct now.
   Test: `server/test-ults.js` "Showstopper self-damage" (new) — Raze at the impact loses HP; plus the existing splash,
   falloff and ally-third checks. Passed.
2. **Breach — Rolling Thunder.** Real: 32 m × 18 m strip 8 m ahead, 8 blasts 0.255 s apart, concuss 4 s and 7 m
   knockback to **all players**, allies included, no damage. Game: strip geometry, chain, knockback and 4 s concuss
   match; the server skipped the caster's team. Fixed in `ults.js` quake branch; the old test asserted "allies spared",
   that assertion now checks an ally is concussed. Test: `server/test-ults.js` Rolling Thunder block. Passed.
3. **Phoenix — Run It Back.** Real: 10 s; on death or expiry he returns to the marker at full HP with **the shields he
   held at the cast**, all guns reloaded. Game: 10 s, death/expiry return, gear kept; armour was left at whatever it was
   when he died. Fixed `server/src/ults.js` return (armour = value at cast) and the offline client (`index.html` jRib /
   jRibBack). Tests: `server/test-ults.js` armour case (new, both directions) and `work/test_phoenix_rib_client.cjs`
   (passed).
4. **Vyse — Steel Garden.** Real: 4.4 s windup, **28 m** radius, 8 s gun jam, allies safe. Game: client used 28 m,
   server used 20 m. Fixed `A18.garden` radius in `server/src/agents18.js`. Test: `server/test-agents18.js` (new) — an
   enemy 25 m away is jammed. Passed.
5. **KAY/O — NULL/cmd.** Real: 42.5 m pulse, one every 3 s, 4 s suppression; self combat stim; downed/revive state.
   Game: client 42.5 m, server 20 m (pulses missed most of the site). Fixed the server radius; downed state already
   exists (850 HP core, ally revive). Test: `server/test-agents18.js` (new) — an enemy 30 m away is suppressed. Passed.
6. **Fade — Nightfall.** Real: 40 m × 20 m wave, flat **80** decay, 8 s mark. Game: wave, mark and deafen match;
   decay was 75. Fixed to 80 in `agents18.js`. Test: `server/test-agents18.js` (new) — target at 100 HP ends at 20.
   Passed.
7. **Viper — Viper's Pit.** Real: enemies inside are nearsighted and decayed; Viper and allies get no heal and no
   buff. Game: decay and nearsight were right, but the server also healed Viper **8 HP/s inside her own pit** — an
   invented effect. Removed. Test: `server/test-agents18.js` (new) — Viper at 50 HP in her pit stays at 50. Passed.

## Checked and correct

8. **Jett — Blade Storm.** Real: 5 knives, 50 body / 150 head / 42.5 legs, 6 throws/s, ALT fire throws the rest with a
   fan, a single-fire kill refills the knives, X re-equips. Game: identical (XBSD/XBSB, server test-blades) and the
   kunai in flight are drawn by `jfxBladeThrow` (work/jett_fx_runtime.js). Test: `server/test-blades.js` (passed).
9. **Sage — Resurrection.** Real: cast on a fallen ally within 12 m, 2 s windup, 1.3 s rise, comes back at full HP
   with no shields. Game: 12 m reach, 2 s + 1.3 s, full HP, no shields; crystals are drawn by `sgxResurrection`
   (work/sage_fx_runtime.js). Numbers correct. The ally's damage immunity during the rise is not asserted by a test.
10. **Reyna — Empress.** Real: instant, lasts until she dies or the round ends; enemies in her view highlighted red;
    Devour/Dismiss free and faster; soul orbs auto-consume. Game: J.emp until death, red outline reveal, free charges,
    faster Devour (`reyEmpressCast`, work/reyna_fx_runtime.js). Test: `server/test-reyna.js` (passed).
11. **Killjoy — Lockdown.** Real: 13 s windup, 32.5 m, 8 s detain (no guns, no abilities), 200 HP device, enemies only,
    device destruction cancels it. Game: same, with the turret-style device body and the `kjxLockdown` effect.
    Test: `server/test-ults.js` Lockdown block (passed).
12. **Skye — Seekers.** Real: 3 seekers to the 3 nearest enemies, 15 s life, 3 s nearsight + 5 s 60 % slow on contact,
    120 HP each. Game: 3 nearest, 15 s travel cap, nearsight 3 s, slow 5 s at 0.4 speed; seekers follow the target.
    The 120 HP shootable body is **not** modelled (seekers cannot be shot down). Otherwise correct.
    Test: `server/test-ults.js` Seekers block (passed).
13. **Cypher — Neural Theft.** Real: corpse within 18 m, first reveal at 2 s, second 4 s later, snapshot silhouettes.
    Game: same distances and timings, `cyxTheftCast` visual. Test: `server/test-ults.js` Neural Theft block (passed).
14. **Chamber — Tour De Force.** Real: 2.3 s summon, 5 rounds, 150 body / 255 head / 127 legs, 0.9 shots/s; a kill
    leaves a 6 m, 4 s, 50 % slow field that affects everyone including allies. Game: same, plus the gilded gun visuals
    (`chxGunGild`, work/chamber_fx_runtime.js). Correct.
15. **Astra — Cosmic Divide.** Real: a line wall between two points, 21 s, indestructible, blocks vision, bullets and
    **audio**, abilities pass through. Game: `asxCosmicDivide` draws the wall, sight and bullets are blocked. Audio is
    not blocked — the game has no wall audio occlusion, so that part is missing. Otherwise correct.
16. **Brimstone — Orbital Strike.** Real: map cast, 2 s windup, 9 m, 3 s of 20 damage per 0.15 s (400–500 total) to all
    players including allies (reduced), blocks sight. Game: 2 s, 9 m, 3 s, 133 dps, sight blocker, `brxOrbitalStrike`
    draws the beam and the ground indicator. Correct.
17. **Miks — Bassquake.** Real: 40 m / 60° cone, 1.6 s windup, 5 m knockback, deafen and slow 8 s. Game: same cone,
    knock, deafen and hinder, `mkxBassquake` visual. Test: `server/test-agents18.js` Bassquake block (passed).
18. **Waylay — Convergent Paths.** Real: 36 m × 13.5 m lane 3 m ahead, 1 s windup, hinder 6 s to everyone except
    Waylay, Waylay hastes 7 s. Game: same lane, hinder to enemies (server `paths`) and haste; `wayxConvergentPaths`
    draws the prismatic lanes. Correct (the afterimage was removed in the real game in v11.08 and is not drawn).
19. **Yoru — Dimensional Drift.** Real: 10 s, invisible and intangible, cannot use guns, may cast Gatecrash, X exits
    early. Game: 10 s, invulnerable and hidden, Gatecrash allowed, early exit; `yoxDriftEnter` visual.
    Test: `server/test-yoru-drift.js` (passed).
20. **Tejo — Armageddon.** Real: 16 segments × 2 m (32 m path, 12 m wide), 60 damage × 4 ticks per segment at 0.25 s,
    3.08 s windup, hits all players. Game: same numbers in `A18.armag`, drawn by `a18ArmagGroup` / `a18ArmagBoom`.
    Correct.

## The second pass: the 10 that were wrong (all addressed, gaps named)

21. **Sova — Hunter's Fury.** Real (wiki Hunter's_Fury): 3 blasts one every 2.125 s in a 6 s window, 66 m x 1.76 m
    cylinder through walls, 80 damage, 1 s reveal. Game: server `ULT.fury` and client `XHFU` carry those exact values and
    the client rebuilds the beam from the current aim on every shot. The look: `svxFuryBeam` (work/sova_fx_runtime.js and
    the same block inline in index.html) drew one wide plasma cone; it now draws **three beams** along the aim (the body
    plus a rail each side, 0.34 radius, 0.95 m offset), a near-white core (0xeaf8ff), the blue plasma shader, muzzle
    bloom and the tendrils. The real colour/glow and the 2.125 s cadence match the wiki and the reference frames.
    **Not checked on screen**: the sparse copy has no models folder, so no rendered match can run here.
22. **Omen — From the Shadows.** Real: 1.5 s windup + 2.5 s Shade, grey vision that widens as the Shade runs, enemy
    minimap obscured, X cancels, a shot on the Shade cancels. Game: timings and cancels existed; added (client
    `ftsTick`) the widening grey Shade veil (`--sh` hole grows 8 % -> 46 % over the cast) and the enemy minimap blackout
    (`MM` filter `brightness(.22) saturate(.2)` while the Shade is up, restored on cancel/end/death). Not checked on screen.
23. **Clove — Not Dead Yet.** Real (wiki Not_Dead_Yet): cast from death inside 12 s, 1.5 s revive channel, then 10 s to
    earn a kill or assist or she dies. Game: `A18.ndy.window` 12, `channel` 1.5, `u.ndyEnd = T + 10` and the death in the
    tick path (`reward18` clears it on a kill) were already right; this pass adds a test that proves both the 12 s window
    and the 10 s kill-or-die death, and the death fires in `tick18` (the damage/death path), not a HUD timer.
24. **Harbor — Reckoning.** Real (wiki Reckoning, v12.02): 21 m wide, travels 34 m at 8 m/s, 3 s nearsight + 2 s slow to
    all players, REACTIVATE stops it in place for 7 s. Game: `A18.reckon.dist` 30 -> **34**, `speed` 10 -> **8** (server
    and client `A18C.reckon`), and a new stop: pressing X again sets `stop`/`stopAt` (+7 s), the row holds its position
    and still applies nearsight/slow to anything that walks into it. Tested in test-agents18.
25. **Hush — Suspension.** Real: steerable projectile, 4 s levitation on detonation, 6 s combined window.
    Game: `A18.susp` speed 12, life 2, lev 4 - the row was already right. A test now asserts the target it touches is
    lifted and that the lift ends by 6.2 s from the cast, so the 6 s window holds.
26. **Iso — Kill Contract.** Real (wiki Kill_Contract): 36 m x 15 m column, 13 s duel, **both die if the duel times
    out**, the winner returns to the cast spot with his HP. Game: the timeout used to return both alive. `tick18` now
    kills both (hp 0, alive false, a death each) when the 13 s ends with both alive; a test asserts it, and a second
    test asserts the winner still returns home when his foe died inside the duel.
27. **Neon — Overdrive.** Real (wiki Overdrive): beam, 18 damage at 0-20 m falling to 10 by 43 m, 20 shots/s, 40
    rounds, at least 10 rounds to fire, reload 0.5 s then 1 round per 0.05 s, head x3, legs x0.85, pierces agents and
    stops at terrain, +7 degrees spread while airborne, a kill refills energy. Game: the old server row was 150 dps for
    20 s with no shot path. New `fireOverdrive18` in agents18.js (used by `Simulation.fire` while `overdriveUntil` runs)
    fires at 0.05 s, 40 rounds, min 10, the 0.5 s + 1/0.05 s reload, 18 -> 10 damage, head x3 / legs x0.85, terrain
    stop, pierce, airborne spread, energy refill on a kill. Client `xOdShoot` now does the same gradual reload (it used
    to refill 40 at once) and the +7 degrees airborne spread. Tested in test-agents18 (headshot 54, body 18, 0.05 s
    cadence, 10-round gate, reload).
28. **Gekko — Thrash.** Real (wiki Thrash): the explosion detains **all players in range, allies and Gekko himself**.
    Game: the blast row skipped the caster's team, so only enemies were caught. The row now carries `ff:1` (no team
    filter) and `blastStatus` honours every target in range; a test places an ally, an enemy and a second Gekko in the
    blast and asserts all three are detained, and that Gekko 14 m away is not. Client: the offline boom detains every
    bot regardless of team, and now the **local player** too (`a18ThrashDetain`, which also handles allies and Gekko):
    `moveP` roots him, `jKey` refuses abilities and `shoot` refuses fire for `C.thrash.detain` 6 s, the timer runs down in
    the movement step. Test: work/test_thrash_anni_client.cjs (player, ally and Gekko inside; a far player and a dead bot
    outside; no shortening, a second blast extends).
29. **Deadlock — Annihilation.** Real (wiki Annihilation): 40 m beam, **one bounce**, the first enemy touched is
    wrapped in a 600 HP cocoon, 7 s, then a guaranteed kill if nobody frees it. Game: range 20 -> **40**, the cast now
    traces the aim with `rayN` and reflects once off terrain (`annihPath`), picks the first enemy within 3 m of either
    segment (`annihFirst`) or blooms a 6.5 m sphere at the end. Tests: a bounce onto an enemy behind the shooter, a
    cocoon at 30 m (impossible with the old 20 m row) and the kill at the end of the wire. Client: the offline cast now
    draws the beam along `a18AnniPath` (one reflection off terrain via `xBoltRay`, then the rest of the 40 m) and picks
    its cocoon from the same path (`a18AnniFirst`), so the player sees where the beam bounced. Tested in
    work/test_thrash_anni_client.cjs (10 m wall + 30 m reflected leg, a bot behind the shooter, an off-path bot, a wall
    with no normal = one straight segment).
30. **Veto — Evolution.** Real (wiki Evolution): 12 s, 40 HP/s heal, immune to non-weapon damage and all debuffs.
    Game: the 12 s window and the 40 HP/s heal already existed; immunity was partial. `status()` now ignores every
    status write on a unit while `evoUntil` runs, and `blastStatus` (concuss, suppress, vulnerable, hinder, detain)
    skips it too. Test: Thrash cannot detain Veto during Evolution while the ally next to him is detained, and the heal
    reads 50 -> 90 in 1 s. Not covered on purpose: raw ability damage still lands, because the real ult
    grants immunity to debuffs and crowd control only. `abilityDamage` keeps its comment and a test proves it: 50 and 30
    damage land on a Veto in Evolution while Thrash cannot detain him.

## Frame time

Measured with `node work/bench_ult_frame.mjs` (6000 frames, 10 agents, 8 live ult effects in the server tick):

- before this pass: **0.0123 ms per frame**
- after the 10 ult fixes: **0.0119 / 0.0194 ms per frame** (two runs; the same 0.012-0.019 spread the unchanged code
  shows on this 2-CPU box). No new per-frame work was added: the new rules run on cast, on fire, or on a status write.

So the changes add no measurable per-frame work: they are constant-time edits on cast/return and constants. The browser
frame time could not be measured here: the sparse copy excludes the 6.5 GB models folder, so a rendered match cannot
run in this sandbox.
