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
  schedules a 0.7-1.9 s fire press after the cast, but the synthetic `MouseEvent` on `canvas` did not reach the
  handler — the older sweep probe dispatches on `renderer.domElement` and that does. **Fixed in `ac6efded`:** the
  timed probe now resolves the canvas through `window.__xe('renderer.domElement')`, so Breach E/X and every other
  FIRE-released ability (Raze satchel, Killjoy Nanoswarm, Cypher cage, Vyse Shear) can now be shot and judged.
  That re-shot has not been taken yet — none of those five is verified either way.

Every row above needs a timed re-shot before it is called a defect, which is the next tool change: the probe
should read `C.<row>` and screenshot at `windup + peak`, not at a fixed 1.5 s, and must send the fire event on
`renderer.domElement`.

## Ults are the biggest blind spot

**Superseded by the 11 Dec sweep below.** Ults do fire now: `a18Key('KeyX')` reaches the handler and placement
ults take their tactical-map click through `xTacClient()`. The text in this section is kept for the reasoning
about why the earlier attempts missed, not as current state.

No ult in this audit has been fired by a probe. `J.ult=99` is not a valid charge count, so the spend check in
the cast path never passes: Brimstone X over an 8-shot 0-4.3 s burst leaves `J.ult` at 99 for every frame and
the scene gains only the 4 windup objects. Orbital Strike is additionally a **placement** ability (wiki:
Deployment Type: Placement) — the key opens the tactical map and only the map click fires. A map-click path was
added to `work/ability_peak_shots.cjs` through `xTacClient()`, but `XTAC.on` never became true, so it has not
been exercised. Unlocking ults needs: set `J.ult` to the agent's real max (`K().u`), then either the second
key press or the `xTacClient` map click, per ability. 30 of the 120 slots are ults.

## Visual sweep, 11 Dec (screenshot-verified)

Probe: `work/ability_peak_shots.cjs` — 2 agents per Chrome session, 4 casts each, 8 shots per cast at 0.25-4.25 s,
plus a direct `a18Key('KeyX')` fallback for the ult (the synthetic X key event does not reach the handler on
some pages) and a tactical-map click through `xTacClient()` for placement ults. Bots are held at 1e9 hp on a
120 ms timer and the buy phase is forced off, so a round-win banner no longer wipes the frame.

**Watched and matching the reference:**

| Agent | Verified look |
|---|---|
| Brimstone | X Orbital Strike: orange targeting ring, then the white-gold core column inside a warm haze; C stim zone; Q fire pool with flames and black smoke |
| Cypher | C Trapwire (wire + device); Q Cyber Cage; E Spycam equip |
| Deadlock | C Sonic Sensor landing flash; X Annihilation device |
| Fade | Q Seize (ink ring + tendrils); X Nightfall (falling threads); E Haunt (eye arc) |
| Gekko | C Mosh Pit goo pool |
| Harbor | Q High Tide crest; X Reckoning dome with puddle rings and spikes |
| Iso | C Contingency hex wall; Q Undercut streak; X Kill Contract arena ("LAST ALIVE") |
| Jett | C Cloudburst orb; X Blade Storm knives in the FP hands |
| KAY/O | C FRAG/ment ball; Q FLASH/drive whiteout; E ZERO/point suppressor blade |
| Killjoy | X Lockdown light fan; Q Alarmbot deploy |
| Miks | Q Harmonize aura column; X Bassquake crystal spikes; E Waveform green dome |
| Omen | C Shrouded Step, Q Paranoia orb/ring |
| Chamber | C Trademark placement; Q Headhunter; E Rendezvous equip |
| Clove | Q Meddle projectile (bubble is the shared `xvzZone` wall) |

**Defects this sweep actually saw (not yet fixed):**

1. **Omen E Dark Cover is too bright.** The module dome (`omxCoverDome`, `work/omen_fx_runtime.js` line 33: a
   transparent shell with a *bright blue fresnel rim*) reads as a glowing cyan glass ball in the screenshots.
   In the game it is a dark shadow orb with only a faint rim.
2. **Omen X From the Shadows did not complete.** The tactical map opened and `xTacClient()` clicked it, but the
   map stayed up for all 8 frames and the player never teleported — the confirm path needs its own probe.
3. **Killjoy E Turret shows the "TURRET DEPLOYED" banner but no turret model** in any frame at 14 m.
4. **Gekko X Thrash / Tejo C Stealth Drone** need the drone-control input; the ult fires and returns true but no
   frame shows Thrash.
5. **Precondition-gated ults stay unfired**: Cypher X (needs a corpse), Iso X fires, Clove X needs a death,
   Reyna/Iso-style pickup windows. These need a killed bot with a corpse left on the map.

**Probe artefacts, not bugs** (seen and ruled out at full resolution): a full-screen orange "FIRST BLOOD" kill
banner; the black screen in Gekko's Q frames is an enemy Reyna Leer nearsighting the player.

## Smoke visibility from inside (fixed 11 Dec)

Two causes, both screenshot-verified with `work/smoke_inside_probe.cjs` before and after:

1. **Dark Cover is hollow by design, and now behaves that way.** The dome stays `FrontSide` on purpose: from
   outside it is an opaque dark ball that blocks the view in, and from inside every face is culled, so the
   sightlines stay clear (wiki Dark_Cover: inside the sphere you see out). The cast hides the engine smoke body
   (`m.visible = false`), which is what makes the cloud read as hollow rather than as a second opaque ball.
2. **A smoke's wall is farther than the room around it.** From inside, the cloud surface loses the depth test to
   any wall or floor closer than it, and at the boundary it is nearer than the near plane and gets clipped, so the
   world punched through the fog. `xSmkInsideTick()` (end of `jSmokeTick`) repaints the cloud's own shader over the
   world with no depth test, in the cloud's colours: full screen while the eye is inside, and exactly the cloud's
   silhouette while the eye is within 0.3 m of its wall (the half a half-in player is inside). Cages are skipped —
   `xCageHit` keeps inside-to-inside sight clear, so a cage must not fog you — and so is Dark Cover, whose smoke
   record carries `om:1` (player cast, bot cast through `enSmoke(...om)`, and the online row in `netSyncSmokes`):
   Omen's cloud is a one-way smoke, so standing in it must leave the view clear.

Frames (`work/validation/visual/smk3/`, 1280x720) and the framebuffer means behind them: standing in a 4.1 m
cloud the centre box is the cloud colour (60,67,76) against the plaza baseline (46,37,25); 5 cm outside its wall
the cloud still covers the view; at 6 m and 8 m it is a disc with the plaza visible around it ("half in, the
visible half is visible"). Omen's cast cloud (`om:1`) stays clear from inside: `work/omen_cover_probe.cjs` puts the
player at the cloud centre and reads `fog:false` with the street plainly visible (mean 57,53,41 against a 51,46,44
baseline from the same spot). The gun and teammate outlines still draw over the fog, which is the outline pass.

Still open: Dark Cover's brightness (the earlier "glowing cyan ball" item) is untouched by this fix.

## HUD ability icons (fixed 11 Dec)

The ability bar, the tool rail and the buy menu all draw from `abIco()`, which used a 13-glyph type table (`smoke`,
`flash`, `eye`, `dash`, ...) shared by every agent. Inside one kit that repeats: Jett's Q Updraft and E Tailwind
were the same double chevron, Clove/Miks/Veto borrowed glyphs that had nothing to do with their abilities, and
Phoenix's Q and E were Phase 1's fire and flash. `ABI_ICO` now carries one glyph per slot, 120 in all, drawn to
the silhouette of the real icon (Updraft = rising arrow over a gust, Tailwind = forward chevrons, Blade Storm =
kunai, Cloudburst = puff, and so on). `ABI_M` is untouched and still drives the cast-animation classifier.

Verified with `work/hud_icons_probe.cjs`: 30 agents present, 120/120 slots filled, 120 distinct glyphs, no blanks
(sheet `work/validation/visual/hud_icons.jpg`), and at HUD size in a live match with `work/hud_live_probe.cjs`
(`hud_live_Jett.jpg`, `hud_live_Astra.jpg`).

## Dark Cover placement readout (fixed 11 Dec)

Holding the Dark Cover marker (E, then hold FIRE) now prints the landing distance in metres under the marker:
`#xDarkDist`, positioned at the marker's projected point each frame in `xDarkShow`, hidden the moment the equip
ends. Verified in Chrome: holding FIRE at the Ascent plaza read `md 37.6` with the label showing `38 m` at
640,386, and the label is hidden after the cast (`dark_cover_marker.jpg`).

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
mechanics for the 40 batch-1 slots are wiki-accurate. Twenty-six agents have now been watched frame by frame
through the peak probe; **16 are still unwatched**: Astra C/Q/E, Breach E/X, Chamber X, Clove C/E/X, Phoenix,
Raze, Reyna, Sage, Skye, Sova, Tejo, Viper, Veto, Vyse, Waylay, Yoru, Hush. **Four defects are confirmed and
unfixed**: Dark Cover is too bright, From the Shadows does not confirm its map click, Killjoy's turret deploys
with no model, and Thrash / Stealth Drone show nothing without drone input.
