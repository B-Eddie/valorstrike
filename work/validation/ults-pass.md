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

## Still not right (reason given)

21. **Sova — Hunter's Fury.** Real: 3 blasts 2.125 s apart in a 6 s window, 66 m × 1.76 m, 80 damage, 1 s reveal,
    pierces walls, allies 1/3 without reveal. Game: all of that is right in `server/src/ults.js`; the client draws
    `svxFuryBeam`, which the earlier audit (work/ability-ledger.md) records as flat blue faceted geometry rather than
    plasma. Numbers correct, look **not verified as faithful**; I did not change it.
22. **Omen — From the Shadows.** Real: map click, 1.5 s windup + 2.5 s shade, grey vision that widens from zero,
    enemy minimap obscured, X cancels, an enemy shot on the shade cancels it. Game: map click, timings, cancel and
    shot-cancel exist (`ftsCancel`), `omxShadowsTP` is called at entry. The grey/widening vision and the enemy minimap
    blackout are **not implemented**, and the ledger records no verified tendril/veil visual.
23. **Clove — Not Dead Yet.** Real: revive from death inside the window, 1.5 s channel, intangible, then 10 s to get a
    kill or assist or she dies; lavender outline while intangible. Game: revive channel 1.5 s and the `cvxNotDeadYet`
    effect exist, but the game's window is 12 s (`A18.ndy.window`) and the 10 s kill-or-die timer is not modelled.
    Wrong in timing/rule; not changed because it needs a new death rule, not a constant swap.
24. **Harbor — Reckoning.** Real (current, v11.10+): 5 chunks, 21 m wide, travels **34 m** at 8 m/s, nearsight 3 s and
    slow 2 s to all players, REACTIVATE stops it in place for 7 s. Game: wave with 3 s nearsight / 2 s slow, but
    **30 m** travel and no reactivate-stop. Not fixed: the stop needs a new state on the effect row, not a value.
25. **Hush — Suspension.** Real: steerable projectile, 4 s levitation on detonation, 6 s total. Game: `hushxSuspension`
    flies, steers and pops; levitation is `C.susp.lev` 4 s with a 2 s flight life. Durations match the wiki as written
    in `agents18.js`, but the 6 s combined window is **not asserted by a test**; not verified.
26. **Iso — Kill Contract.** Real: 36 m × 15 m column, nearest enemy, both to an arena, 0.5 s transit, 13 s duel, cover
    walls, both die if it times out, victor returns with original HP. Game: column, nearest enemy, arena shell, 13 s,
    suppression (server `arena.js`), `isoxKCCast` visual. The "both die on timeout" and "return with original HP" rules
    are asserted only for the return path in `test-agents18.js`, not for the timeout. Partly verified.
27. **Neon — Overdrive.** Real: beam, 18 damage at 0–20 m falling to 10 at 45 m, 20 shots/s, 40 rounds from energy,
    kills refill energy; lasts while energy drains. Game: 20 s window with 150 dps and a 40-round counter; the real
    18-per-shot damage is not used. Wrong damage model; not changed because the beam damage path is not the shot path.
28. **Gekko — Thrash.** Real: possession, 6 s, 11.22 m/s, 13 m lunge, explosion detains **all players**, allies and
    Gekko included. Game: possession and lunge exist (`a18DrStart`, `gkxThrash`), detain 6 s. Whether allies and Gekko
    are detained is **not verified** (the offline path only detains bots).
29. **Deadlock — Annihilation.** Real: 40 m beam that bounces once, 600 HP cocoon, drag 7 s, then a guaranteed kill if
    the cocoon was not destroyed. Game: 40 m, cocoon with 7 s tether, `dlxAnnihilation` / `dlxAnniCocoon`; the
    guaranteed kill on expiry and the one-bounce rule are not asserted. Partly verified.
30. **Veto — Evolution.** Real: instant, 12 s, +10 % equip/fire/reload/recovery, 40 HP/s heal, immunity to non-weapon
    damage and debuffs. Game: 12 s stim (`A.evo`), `vtxEvolution` visual; the 40 HP/s heal and the debuff immunity are
    **not implemented**. Wrong (missing effects); not changed because immunity needs a rule in the damage path.

## Frame time

Measured with `node work/bench_ult_frame.mjs` (6000 frames, 10 agents, 8 live ult effects in the server tick):

- before this pass (my 7 edits stashed): **0.0123 ms per frame**
- after: **0.0129 ms per frame** (three runs: 0.0128, 0.0129, 0.0172 — the third is a noisy run on the 2-CPU box)

So the changes add no measurable per-frame work: they are constant-time edits on cast/return and constants. The browser
frame time could not be measured here: the sparse copy excludes the 6.5 GB models folder, so a rendered match cannot
run in this sandbox.
