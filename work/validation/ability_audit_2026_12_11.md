# Ability audit, 11 Dec 2026 — method and first findings

Companion to `ability_reference_batch1..3.md`. Those files say what each ability should look and behave like;
this one records what the running build actually does, so the next pass starts from evidence instead of stale notes.

## How each ability is checked

1. **Numbers / behaviour** — read from the single ability table `C` in `server/src/agents18.js` (offline tick,
   bots, damage) and `A18C` in `work/agents18_runtime.js` (client). The table carries a wiki citation per row,
   so a row can be checked against `wiki.playvalorant.com/en-us/<Ability>` directly. This part can be done
   without a browser and without guessing.
2. **Look** — `work/ability_sweep_probe.cjs` (casts C/Q/E/X on a fresh page per agent, one screenshot per cast
   at +1.5 s) and `work/ability_look_shot.cjs`. Contact sheets: `magick *.png -tile 4x5 -geometry 320x180+2+2`.

## Trap: the sweep probe is not a visual oracle

Three things make a single +1.5 s screenshot under-report, and none of them is a bug in the ability:

- **Windup longer than the sample.** Orbital Strike has a 2 s windup, Rolling Thunder 1.2 s, LoS Barrier 2 s —
  at +1.5 s the effect has not started. Screenshots must be timed to each ability's own timeline
  (`C.<row>.delay` / `.wind` / `.windup`), not to a fixed offset.
- **Preconditions.** Astra C/Q/E need a *placed star* (astral form), Sky Smoke / Ruse / Orbital Strike / Cosmic
  Divide place from the tactical map, Clove's Pick-me-up needs a kill inside its window, Cypher's Neural Theft
  needs a corpse. A direct key press legitimately does nothing; the probe records `ch` unchanged and no fx.
  Clove C in the 11 Dec sheet is exactly this case (`J.lastKillT` gate).
- **The X key is flaky in the probe** (leftover `J.ult` state); Overdrive and other ults were verified on their
  own fresh pages instead.

## Numbers spot-check (wiki vs code)

| Ability | Wiki (fetched 11 Dec 2026) | Code | Verdict |
|---|---|---|---|
| Orbital Strike (Brimstone X) | radius **9 m**, windup 2 s, 20/tick @ 6.67/s = 133 dps | `orbital:{delay:2,life:3,r:9,dps:133}` | matches — the reference doc said 5.5 m and has been corrected |
| Sky Smoke (Brimstone E) | 19.25 s, 3 charges, radius 4.1 m | `skysmoke:{life:19.25,r:4.15,max:3}` | matches (0.05 m rounding) |
| Incendiary (Brimstone Q) | 7 s, 60 HP/s, 4.5 m | `incend:{life:7,r:4.5,rate:60}` | matches |
| GravNet (Deadlock C) | 0.4 s windup, forced crouch + slow until removed | `gnet:{r:6,life:8,slowK:.35}`, cast sets `b.gnet={rm:0}` | behaviour fixed earlier; radius 6 vs wiki 6.5 m — cosmetic |
| Sonic Sensor (Deadlock Q) | detect ~9 m | `sensor:{r:8,...}` | 1 m short, cosmetic |

Conclusion for numbers: the table is wiki-derived and accurate; the remaining deltas are sub-metre radii, not
wrong mechanics. **No number was changed on the strength of the reference doc alone.**

## Behaviour items that were already correct (do not re-fix)

The reference docs list eight "audit items"; five are already implemented in the current runtime, which is why a
blind pass over those docs would have rewritten working code:

- Fade Prowler / Gekko Wingman target only what they **see** — `a18Seen()` does a real `los()` check before a
  target is picked (`work/agents18_runtime.js:181`).
- Gekko Thrash and Tejo's Stealth Drone are **player-controlled** (`a18DrStart("thrash")`, `"sdrone"`), not
  crosshair pops.
- Deadlock GravNet sets a **forced crouch + slow** record (`b.gnet={rm:0}`) rather than a 3 m pull.
- Veto Interceptor is **placed then re-activated** for 9 s, with the 45 s / 20 s cooldowns (`A18RC.Veto`).
- Yoru Blindside **throws and bounces** off a surface (`SovaBolt.path`, one bounce) before the 0.6 s flash.
- Waylay Lightspeed runs **two 9 m dashes** (`A.lsN`), ALT FIRE one.

## Visual defects seen in the 11 Dec batch-1 sheet

Batch: Astra, Breach, Brimstone, Chamber, Clove (`work/validation/visual/b1a/`, sheet `/tmp/b1a_sheet.jpg`).

- **Clove Q Meddle** — the decay zone renders as a translucent violet **bubble**. Real Meddle leaves a purple
  pool/low cloud on the ground. Cause: `xvzZone()` (`index.html:19989`) draws an open cylinder wall of height
  `h` (1.5 m here) plus wisps; read from outside at 4 m radius it looks like a dome. This is shared by every
  zone ability, so changing it is a cross-agent decision, not a local fix.
- **Clove C Pick-me-up** — casts nothing in the probe (kill-window gate). Screenshot therefore shows an
  unrelated smoke, not a defect.
- **Chamber E Rendezvous** — no gold ring visible at the anchor in the sample; needs a timed shot at cast+0.2 s
  before calling it a gap.
- **Breach E Fault Line / X Rolling Thunder** — still not captured, and now for a third reason: both are
  **hold-FIRE** casts. Pressing E/X starts the draw (`eq:"draw:e"`), but the quake only leaves on the fire
  event; `ch` stays full and the scene gains only the 4 windup objects. `work/ability_timed_shots.cjs` now
  schedules a 0.7-1.9 s fire press after the cast, but the synthetic `MouseEvent` on `canvas` does not reach the
  handler — the older sweep probe dispatches on `renderer.domElement` and that does. Until the fire press is
  wired the same way, Breach E/X and every other FIRE-released ability (Raze satchel, Killjoy Nanoswarm,
  Cypher cage, Vyse Shear) must not be called either correct or broken.

Every row above needs a timed re-shot before it is called a defect, which is the next tool change: the probe
should read `C.<row>` and screenshot at `windup + peak`, not at a fixed 1.5 s, and must send the fire event on
`renderer.domElement`.

## Ults are the biggest blind spot

No ult in this audit has been fired by a probe. `J.ult=99` is not a valid charge count, so the spend check in
the cast path never passes: Brimstone X over an 8-shot 0-4.3 s burst leaves `J.ult` at 99 for every frame and
the scene gains only the 4 windup objects. Orbital Strike is additionally a **placement** ability (wiki:
Deployment Type: Placement) — the key opens the tactical map and only the map click fires. A map-click path was
added to `work/ability_peak_shots.cjs` through `xTacClient()`, but `XTAC.on` never became true, so it has not
been exercised. Unlocking ults needs: set `J.ult` to the agent's real max (`K().u`), then either the second
key press or the `xTacClient` map click, per ability. 30 of the 120 slots are ults.

## Tooling state

`work/ability_timed_shots.cjs` (new): one page per agent, casts C/Q/E/X with full charges and live bots, takes
seven shots across 0-5 s (0.25, 1.0, 1.75, 2.5, 3.25, 4.0, 5.0) as JPEG so a 2 s windup is actually sampled,
and logs charges / smoke count / zone count / `J.a18fx` kinds / scene children next to each shot. Validated on
Breach: Q Flashpoint shows a full-screen white blind through four shots, C Aftershock grows the scene 80 -> 96
with its two bursts. Known gap in it: the synthetic fire press misses the handler, see above.

`work/ability_peak_shots.cjs` (new): the sweep harness plus an 8-shot burst at 0.25/0.75/1.25/1.75/2.25/2.75/
3.25/4.25 s, JPEG, one state dump per shot, and a tactical-map click through `xTacClient()` for placement
abilities. Verified with it: **Brimstone Q Incendiary** shows its fire pool with flames and black smoke from
+0.25 s and it persists ~7 s; **Brimstone C Stim Beacon** spends a charge and lays the amber stim zone; Astra's
Cosmic Divide opens the astral map as it should.

## Scope state

Of 120 slots, Neon X is rebuilt and screenshot-verified; Neon C/Q/E checked numerically (no change needed);
mechanics for the 40 batch-1 slots are wiki-accurate. Visual parity for the rest is unverified — the timed-shot
change is the prerequisite for auditing it honestly, and it is written but not yet trusted for FIRE-released
abilities.
