# Doors: game data and real VALORANT reference

All 11 maps, every entry in `vendor/doors.cjs` DATA (the same entries are rendered and simulated in `index.html`).
Positions are map metres `(x, y, z)`; `a` is the door width axis yaw in degrees. `Icebox`, `Pearl` and `Split` have no
interactive doors in the map data (Pearl has no map mechanics; Split has ropes only; Icebox has ziplines and ropes only).

## Door list (map, id, type, position, size)

| Map | Door id | Type | Position x,y,z | Yaw a | Width × height | HP | Notes |
|---|---|---|---|---|---|---|---|
| abyss | abyss-a-vent-1 | break (destructible) | 4.27, 12.02, 1.54 | 90 | 1.73 × 3.20 | 120 | A Vent |
| abyss | abyss-a-vent-2 | break (destructible) | 10.75, 12.02, -5.25 | 90 | 1.73 × 3.20 | 120 | A Vent |
| ascent | ascent-b-market | toggle (shutter) | -19.26, 8.05, -23.74 | 78.82 | 3.10 × 3.00 | 500 | B Door (Market ↔ B Site), starts open |
| ascent | ascent-a-tree | toggle (shutter) | 35.17, 9.05, -18.69 | 78.82 | 3.62 × 4.00 | 500 | A Door (A Link ↔ A Site), starts open |
| ascent | ascent-mid-panel-1 | panel (destructible wall) | -4.74, 7.05, 6.88 | 79.7 | 3.60 × 3.50 | 400 | Mid/Link, bullets only, no body block |
| ascent | ascent-mid-panel-2 | panel (destructible wall) | -3.41, 7.05, 14.17 | 79.7 | 3.60 × 3.50 | 400 | Mid/Link, bullets only, no body block |
| ascent | ascent-a-window-glass | panel (breakable glass) | 25.8, 13.05, -36.13 | 0 | 2.40 × 2.40 | 1 | A Window glass, bullets only, no body block |
| bind | bind-b-exit | auto (one-way teleporter exit) | -18.67, 10.98, -16.45 | 94.33 | 5.13 × 3.50 | – | opens only from inside B Exit; gunfire passes |
| bind | bind-a-exit | auto (one-way teleporter exit) | 55.22, 6.95, 1.77 | 94.33 | 5.13 × 3.50 | – | opens only from inside A Exit; gunfire passes |
| breeze | breeze-mech-door | toggle (mechanical switch door) | 6.2, 12.0, -26.3 | -16.5 | 4.50 × 3.40 | – | starts closed; free-standing port approximation |
| breeze | breeze-chute-door | auto (two-sided automatic) | -0.6, 6.0, 3.9 | 0 | 3.60 × 3.20 | – | both sides; free-standing port approximation |
| fracture | fracture-a-door | auto (two-sided sliding) | 34.18, 8.91, 8.35 | 86.6 | 3.10 × 3.90 | – | A Door (A Hall passage, west leaf) |
| fracture | fracture-a-main-door | auto (two-sided sliding) | 39.34, 8.91, 7.75 | 86.9 | 4.00 × 3.90 | – | A Main passage east leaf |
| haven | haven-garage-panel-1 | panel (destructible wall) | -22.55, 5.0, 6.05 | 21.2 | 2.85 × 3.70 | 400 | Mid Garage, bullets only, no body block |
| haven | haven-garage-panel-2 | panel (destructible wall) | -19.95, 5.0, 7.05 | 21.2 | 2.85 × 3.70 | 400 | Mid Garage, bullets only, no body block |
| haven | haven-mid-window-panel | panel (destructible wall) | -1.0, 7.0, 19.65 | 0 | 2.40 × 2.20 | 400 | Mid Window, bullets only, no body block |
| lotus | lotus-a-door | rotate (rotating stone doorway) | 39.48, 6.29, -4.10 | -6.34 | 6.06 × 3.95 | – | A Main ↔ A Tree, 180° in 10 s |
| lotus | lotus-c-door | rotate (rotating stone doorway) | -28.2, 4.78, 10.59 | 83.66 | 6.06 × 3.95 | – | C Mound ↔ B Main, 180° in 10 s |
| lotus | lotus-breakable | break (destructible wall) | 14.9, 6.37, -10.3 | 83.66 | 2.30 × 2.60 | 400 | A Main ↔ A Link |
| sunset | sunset-mid-courtyard | toggle (shutter) | -2.36, 8.0, -19.72 | 99.18 | 3.99 × 3.95 | 500 | B Market ↔ Mid Courtyard, starts open |

Total: 20 entries on 8 maps; 0 entries on Icebox, Pearl, Split.

## Real-game behaviour, numbers and sources

| Type / map | Real VALORANT behaviour | Numbers used in the port | Source |
|---|---|---|---|
| Ascent A/B doors (toggle, 500 HP) | Open at round start. A switch on the site side closes/reopens. Closed door is impenetrable (blocks shots and bodies), 500 HP; destroyed = open for the rest of the round. (Wiki does not publish travel time.) | Toggle only at rest; travel 3.0 s end to end (`tt:3`); closes/reopens via USE near the door; 500 HP; closed box blocks body and shots; 0 HP stays open until round reset. | https://wiki.playvalorant.com/en-us/Ascent , https://wiki.playvalorant.com/en-us/Health |
| Sunset B Market door (toggle, 500 HP) | B Market ↔ Mid Courtyard mechanical door; switch on the Market side; impenetrable while closed; 500 HP; destroyed = open rest of round. Starts open in the port. (Wiki does not publish travel time.) | `tt:3` s; 500 HP; blocks body/shots when closed; destroyed stays open. | https://wiki.playvalorant.com/en-us/Sunset , https://wiki.playvalorant.com/en-us/Health |
| Breeze A mechanical door (toggle) | Mechanical switch door at A Hall; closed at start; cannot be re-activated until it finishes opening/closing; bullets pass while open; indestructible. (Wiki does not publish travel time.) | Starts closed (`open0:0`), `tt:2.5` s, indestructible, USE only at rest, both sides allowed by proximity. | https://wiki.playvalorant.com/en-us/Breeze (update history: patch notes referenced there) |
| Breeze Mid Hall automatic door (auto) | Opens for a player or object from either side; loud audio cue. Port has no Mid Hall / old chute geometry, so it is free-standing at the Mid Hall callout. | `side` removed (both sides); 2.2 m proximity beyond half width, y ±1.2 m; opens 0.31 s (rate 3.2/s), holds 1.2 s after leave, closes 0.42 s (rate 2.4/s); blocks body/shots. | https://wiki.playvalorant.com/en-us/Breeze |
| Bind teleporter exit doors (auto, one-way) | Closed by default in each exit room; auto-open only for players/objects inside the exit room near the door; outside cannot open them; gunfire penetrates. Teleport use gives a global audio cue. (Wiki does not publish timings.) | `side:-1`, `shots:false`; same proximity/open/hold/close timings as above (0.31 s / 1.2 s / 0.42 s). | https://wiki.playvalorant.com/en-us/Bind |
| Fracture A Door (auto, two-sided) | Automatic sliding doors at A Hall; open instantly for a player/object near them from either side; loud audio cue; block shots and bodies while closed. (Wiki does not publish timings.) | Two leaves (`fracture-a-door`, `fracture-a-main-door`); two-sided proximity; open 0.31 s, hold 1.2 s, close 0.42 s; blocks body/shots. | https://wiki.playvalorant.com/en-us/Fracture |
| Lotus A/C doors (rotate) | Toggle button usable from either side; rotates 180° in 10 s (patch 8.0, down from 8 s); passable during the turn; loud audible to all players plus minimap cue; destroys utility in path; same spin direction. | `tt:10` s; canUse only at rest (`o===tgt`); collision is the doorway slab outside 0.3<o<0.7 and empty inside that passable window; rotation pauses before closing the gap on a body. Sound one-shot; no minimap cue (no minimap event in this block). | https://wiki.playvalorant.com/en-us/Lotus , https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-8-0 , https://playvalorant.com/en-us/news/dev/lotus-unearthing-valorant-s-lost-city |
| Lotus breakable wall (break, 400 HP) | A Main ↔ A Link wall; 400 HP; absorbs gunfire while intact; destroyed = open rest of round. | Blocks body and shots until 0 HP; stays open until round reset. | https://wiki.playvalorant.com/en-us/Lotus , https://wiki.playvalorant.com/en-us/Health |
| Abyss Vent doors (break, 120 HP) | Both Vent entrances; 120 HP; absorb damage/gunfire while intact; destroyed = passage clear rest of round. | 120 HP, 30-damage shots need 4 hits; blocks body/shots until 0 HP; reset restores. | https://wiki.playvalorant.com/en-us/Abyss |
| Ascent destructible panels / A Window glass (panel) | Mid/Link two panels 400 HP each: bullets only, absorb shots until destroyed, then wallbang; do not block movement. A Window glass 1 HP breaks at once. | `blocks()` false (no body collision); shots absorbed by box until HP 0, then pass; mesh hides when destroyed; round reset restores. | https://wiki.playvalorant.com/en-us/Ascent , https://wiki.playvalorant.com/en-us/Health |
| Haven Mid Garage panels + Mid Window panel (panel) | Two Mid Garage panels and one Mid Window panel; 400 HP each; absorb gunfire and cannot be penetrated while intact; destroyed enables wallbangs; do not block movement in the port. | `blocks()` false; 400 HP each; bullets only; mesh hides when destroyed; reset restores. | https://wiki.playvalorant.com/en-us/Haven , https://wiki.playvalorant.com/en-us/Health |
| Shared sliding/shutter mechanics | Real game doors never close through a player or push a player; two players in a doorway keep an auto door open and stop a closing shutter. | Auto: closes only when no unit is in the closed footprint, holds with target closed (no reopen/flip) while a body is there. Toggle/rotate: close/turn waits while any live unit overlaps the doorway footprint (0.47 m radius, 1.8 m height). Positions are validated finite; apply() rejects NaN snapshot rows. | Derived from the per-map pages above; timing for machines is not published by Riot/wiki, so port timings are used and marked here. |
| Sound cues | Wiki notes loud audio cues for Fracture/Lotus/Breeze automatic/rotating doors and mechanical shutter sounds; Bind teleport gives a global cue. | One-shot existing audio manifest keys `scifi/doorOpen_000..002` / `scifi/doorClose_000..002` (about 0.53 s) through `window.xGameAudio.play(key,'ui',{position,gain})`; warmed once; no looping source, no sound after close. No new audio files, lights, shadows or shaders. | Audio manifest in the repo (`audio` / `xGameAudio`); door sound files are not published by the wiki. |

## What changed in the port (glitch fixes)

- Closing auto doors now hold while a unit occupies the closed doorway footprint and keep target closed instead of reopening/flipping; they close once clear.
- Closing shutters and rotating doors wait for a body in the doorway (no clipping, no pushed player, no NaN).
- Rotating doors keep the 10 s 180° turn and the passable mid-turn window, and pause before the gap closes on a body; collision and visuals stay in step.
- Auto mesh offset matches collision (`o * (w + T/2)`, `T=0.3`), toggle mesh rise matches collision (`o * h`), rotate mesh turns the same 180° as the gap state.
- Breeze Mid Hall automatic door opens from both sides (`side:-1` removed); Bind keeps one-way exit-room opening.
- Tick and paint hot paths reuse scratch arrays/objects; meshes are only rewritten while a door moves; sound is one-shot, no shadow; no per-frame allocation in door step/blocked/ray/tick unit collection.
- Snapshot rows/apply reject non-finite values; reset restores initial poses without sounds.

## Ziplines and ropes audit (not fixed in this job)

Compared `ROPES` / `ZIPLINES` in `vendor/valorant-feel.js` and `server/src/motor.cjs` with the map callouts and VALORANT wiki pages:

- Split: 7 ropes (B Hell–B Tower; A Sewer–A Lobby north/south; Vent–A Tower side north/south; Mid Vent north/south) - all present.
- Abyss: 4 ropes (A Site–A Tower; B Main–Mid Bend; Attacker Spawn; Mid Catwalk jump rope) - all present.
- Breeze: 2 ropes (Bridge Ascender; A Lobby Rope) - present (current wiki text names one rope at back of A Site plus the old A Lobby rope in Liquipedia; nothing missing).
- Fracture: 2 ropes (A Rope; B Tower Ascender) + 2 one-way cross-map ziplines - all present.
- Icebox: 4 rope ascenders (B Site; A Site south/north; A Nest) + 1 A Site horizontal zipline with two end callouts - all present.
- Lotus: 1 rope (A Site–A Top) - present.
- Ascent, Bind, Haven, Sunset, Pearl: no rope ascender or zipline in wiki/gameplay; the Riot detail JSON contains decorative rope mesh props on Ascent and Sunset (`Rope_0_MI`, `Rope_1_M0_MI`) but these are not climbable features.
- Missing list from the 11 maps: **none found** in the current map data. (Breeze's rope/door area changed in patch 12.00 and the port's Breeze parameters are pre-12.00 landmarks; this is an update note, not a missing marker.)
