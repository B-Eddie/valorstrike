# Online end-of-match screen: MVP card, scoreboard, round history

Owner: B-Eddie. Date: 2026-12-14. Scope: **end-screen client code, server match-end payload, tests**.
Not touched: ability code, movement values, collision, map features, agent select, lobby.

## What exists today

### Client
- `index.html` line ~15996 (`mpCli5`) handles the online `end` frame for 5v5: `MP.st = "post"`, and after 2.2 s it shows
  `#result` with Victory / Defeat and `Online Unrated · You X · Y`, with `#againBtn` set to "Leave room".
  `#resText` and `#xResB` carry no per-player numbers.
- `work/server_runtime.js` (inlined into `index.html` by `work/install_valorant.py`, block
  `---- TRUSTED ONLINE SERVER ----`) adds the rematch behaviour: on `end` it relabels `#againBtn` to "Play Again" and
  `#lobbyBtn` to "Back to Lobby" (`nmEndLabels`), and sends `{t:'rematch'}` when `MP.st === 'post'`.
- `#result` markup: `<h2 id="resTitle">`, `<p id="resText">`, `<div id="xResB">`, then a row with `#againBtn`,
  hidden `#xRetry` and `#lobbyBtn`.
- The **offline** end screen already draws an MVP card and a round strip from client state:
  `sbResult()` (`index.html` ~12900) writes MATCH MVP / TEAM MVP cards into `#xResB` from `SB` with `sbAcs()`
  (a client guess: `(dmg + k*50 + a*25) / rounds`), and `sbStrip()` builds the Tab-board round strip.
  The `.x-mvp`, `.x-mvps`, `.x-sbbar`, `sbTile()`, `hudPortrait()` styles / helpers exist and are reused here.
- The Tab scoreboard (`sbTable`, `#xBoard`) has the VALORANT columns: agent, name, ultimate, K, D, A, loadout, creds, ping.

### Server
- `server/src/simulation.js`: `snapshot()` sends `k` / `d` (`{name: kills}` / `{name: deaths}`) and rows. No assists,
  no damage, no economy, no combat score.
- `server/src/worker.js` `tickBody()`: when `sim.phase === 'post'` it broadcasts `{...snap, t:'end', over:<team>}` and
  stops the timer. That is the only match-end payload.
- 5v5 (`server/src/spike.js`): `finishRound(winner,text)` bumps `roundScores`, and the match ends when a side reaches
  13. Round-by-round winners are not kept. Credits are spent in `command()` (`u.credits -= cost`) and in
  `buyAbility()`.
- Kills are recorded in exactly two places: `Simulation.applyHit()` (guns / knives) and
  `abilityDamage()` in `server/src/abilities.js` (utility). Both `u.kills++`.

## Real VALORANT reference (looked up, 2026-12-14)

- **Combat score / ACS** (the match MVP is the highest ACS across all ten players; team MVP is the highest on your
  team). Riot never published the arithmetic; the community formula below was re-derived and verified round by round
  over 12k matches ([valosquare](https://valosquare.eu/en/blog/stats/acs-combat-score-formula-verified),
  [Tracker](https://tracker.gg/valorant/articles/what-is-acs-in-valorant-and-how-does-it-work)):
  - 1 point per HP of useful damage (overkill and friendly fire excluded);
  - kill value by enemies still alive on the victim's team: 5 → 150, 4 → 130, 3 → 110, 2 → 90, 1 → 70;
  - +50 for each kill after the first in the same round;
  - +25 for an assist with no damage;
  - deaths, plants, defuses, headshots and first bloods add nothing on their own;
  - ACS = total combat score / rounds played, rounded.
  Riot's own description of the inputs: [Ask VALORANT #7](https://playvalorant.com/en-us/news/dev/ask-valorant-7).
- **End-of-match screens**: VICTORY / DEFEAT hero screen with the team's MVP in the middle, then the scoreboard and
  the round history ([Riot UI preview](https://playvalorant.com/en-us/news/game-updates/preview-the-future-of-valorant-s-interface),
  [interfaceingame scoreboard](https://interfaceingame.com/screenshots/valorant-scoreboard/)). Per-player columns on
  the end scoreboard (same order as the Tab board): agent, name, K, D, A, Avg. Combat Score, Econ Rating, plus
  first bloods and plants / defuses.
- **Econ Rating** = damage dealt per 1,000 credits spent ([Dexerto](https://www.dexerto.com/valorant/econ-rating-valorant-guide-1375322)).

Note: patch 13.06 replaced ACS with an unpublished 0-500 Performance Score, which cannot be reproduced. This build
keeps the reproducible combat score and names it "Combat Score" / "ACS", as the scoreboard already does.

## Server design (source of truth)

New per-unit counters, created in `Simulation.add()` (so a rejoined player's seat and a rematch start clean):

| field | meaning |
|---|---|
| `u.dmg` | useful damage dealt (HP + shield absorbed, overkill excluded) |
| `u.cs` | combat score total |
| `u.a` | assists (damaging assists; a kill credits every same-team attacker who damaged the victim) |
| `u.fb` | first bloods (first enemy kill of a round) |
| `u.spent` | credits spent on guns, armour and abilities (`u.roundCr - u.credits` is not enough: a round reset refills) |
| `u.rk` | kills this round (multi-kill bonus) |

- `Simulation.acctDamage(u, target, amount)` — called from `applyHit()` and `abilityDamage()`: adds `u.dmg` and `u.cs`,
  and records the damage on the victim for assist credit. Friendly fire records nothing.
- `Simulation.acctKill(u, target)` — called from both kill sites: adds the kill value by enemies alive on the victim's
  team (flat 150 in the respawn modes), the +50 multi-kill step, first blood, and one assist for every other
  same-team attacker who damaged the victim this round/life.
- `SpikeSimulation.finishRound()` appends the winner to `this.roundHist`, and `newRound()` resets `u.rk` and the
  per-life damage map. `start()` clears both.
- `Simulation.summary()` returns the match report:

```
sum: {
  rt: <rounds played>,                 // 1 in the respawn modes
  tw: <winning team 0|1|null>,         // the winning team (null on a draw)
  mvp: <unit id>,  tm: [<id>, <id>],   // match MVP, and each team's MVP
  rd: [<team 0|1>, ...],               // who won each round (5v5 / Swiftplay / Spike Rush)
  pl: [{i,tm,n,ag,k,d,a,cs,acs,dm,ec,fb}, ...]   // sorted: team, then cs desc
}
```
`acs = round(cs / rt)`, `dm` = average damage per round, `ec` = econ rating (`round(dmg / spent * 1000)`, 0 when
nothing was spent), `fb` = first bloods.

`server/src/worker.js` adds that object to the `end` frame only (`{...snap, t:'end', over, sum}`), so no snapshot
grows and the in-match wire is unchanged.

## Client design

All new client code lives in `work/server_runtime.js` (inlined into `index.html` by `work/install_valorant.py`), so it
sits after `mpCli5` and can wrap it. On `end` with `m.sum`:

1. store it (`MP.sum`), clear it on `mpReset` (`mpCliStart` goes through it);
2. render into `#xResB`:
   - **MATCH MVP** card (`MATCH MVP` label, agent portrait, name, team colour, `ACS · K / D / A`) and a **TEAM MVP**
     card when it is a different player, reusing `.x-mvps` / `.x-mvp` / `sbTile()` / `hudPortrait()`;
   - **scoreboard**: two blocks, winning team first, team colour (ally teal `#3ee6c1`, enemy red `#ff4655`), one row per
     player: agent portrait, name, K, D, A, Combat Score, Avg. Damage, Econ, first bloods. Header labels:
     `COMBAT SCORE`, `AVG. DAMAGE`, `ECON`, `FIRST BLOODS`, as VALORANT's end board;
   - **round history strip**: one cell per round, coloured by the winner, `W` / `L` against your team, with the half
     divider after round 12 (5v5). Hidden when the mode has no rounds.
3. buttons: `#againBtn` "Play Again" (rematch, unchanged), `#lobbyBtn` "Back to Lobby" (unchanged), and a new
   `#xLeave` "Leave" that leaves the online room.
4. the 5v5 `mpCli5` `end` handler sets `#resText` / `#againBtn` 2.2 s later: the wrapper re-asserts the labels after it.

Nothing runs per frame: the cards are built once per match, from the server's `sum`.

## Tests

- `server/test-match-summary.js`: plays a 5v5 match to the end through the real worker (`tools/local-cluster.mjs`),
  with real kills and damage, and asserts the `end` frame's `sum`: MVP = the highest combat score, per-player
  K/D/A/damage/econ/first bloods agree with the simulation, 13 round winners in `rd`, and the payload shape.
  Added to the `npm test` script.
- `work/test_online_end_cards.cjs`: real page (`page_harness`) against a real local server; ends a 5v5 match and
  checks the MATCH MVP card (agent, name, team colour), ten scoreboard rows with the server's numbers, the round
  strip, and Play Again / Back to Lobby / Leave.

## Frame time

Fixed scene, same harness before and after (temporary script, page harness, offline Deathmatch on Ascent with the default
bots, 400 animation frames of the page's own work, same seed):

| | mean | median | p95 |
|---|---|---|---|
| before | 4.414 ms | 4.355 ms | 4.800 ms |
| after | 4.428 ms | 4.287 ms | 4.858 ms |

The end-screen work adds no per-frame code (the cards are built once, on the end frame), so the frame time does not move
(the ±0.04 ms spread is run-to-run noise; one 12.7 ms outlier frame is GC). The online `work/bench_online_frame.cjs` cannot
run in this clone: it needs `server/public/worlds` (gitignored build output; `npm run build:worlds` needs ~470 MB of map
sources that are outside the sparse checkout).

## Test results (2026-12-14, this clone)

- `server/test-match-summary.js` PASS, `work/test_online_end_cards.cjs` PASS.
- Server chain before the world-dependent tests: `test.js`, `test-spike.js`, `test-match-summary.js`, `test-agents18.js`
  PASS. The `npm test` chain then stops at `test-placement.js` with `ENOENT public/worlds/ascent/meta.json`: the built
  worlds are gitignored and not in this sparse checkout.
- Also PASS: weapons, weapon cadence, spread, TDM abilities, bot human, protocol, economy, values-game, combat, gunplay,
  bots, abilities, ability-equip, parity-rules, game-rules, reconnect.
- Pre-existing failures in this clone (identical on the untouched tree / missing build assets): placement, ult-orbs, TDM
  orbs, bot buy / brain, fog, skirmish, agent select, net tick rate, tick alloc (`World asset missing`), wiki weapons
  (Stinger page price, fails at HEAD too), release gate (`src/motor.cjs must not import local QA tools`).

## Icon / texture sources

Agent portraits come from the page's own asset map (`hudPortrait(ag)`, `agIco(ag)`) — the real agent art already in
`assets/`. No new image is added, so no new source URL is needed.
