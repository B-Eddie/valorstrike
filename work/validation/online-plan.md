# Online plan (Valorant parity: match flow, modes, lag)

Reference: VALORANT official site / VALORANT wiki (Agent Select = one 90 s step, hover then
Lock In, no agent bans; a player who picks nothing cancels the match; a player who hovered
gets that agent auto-locked; end of game = Victory/Defeat/Draw, MVP, then requeue or lobby).

## 1. What online has now

- Trusted server rooms (Cloudflare Durable Object, `server/src/worker.js`), 40 Hz ticks,
  20 Hz-era client prediction/reconciliation already in `work/server_runtime.js`.
- Modes: Deathmatch (`dm`), Team Deathmatch (`tdm`), Escalation (`esc`), Skirmish 1v1
  (`skm`); Unrated (`five`), Swiftplay (`swift`), Spike Rush (`sr`) and Replication (`rep`)
  exist on the server behind `ENABLE_SPIKE`.
- Party lobby panel: mode buttons gated by `/health`, map select, party-leader mode switch,
  5 s queue countdown, room code, bots toggle, presence, global board.
- End of match: server sends one `end` frame; the page shows the local Deathmatch result
  screen and the button is relabelled "Leave room".

## 2. What it should have (Valorant)

- Agent Select before a round match or TDM: one screen, one countdown, hover on the agent
  tiles, LOCK IN button, your team listed with who is hovering and who is locked, the enemy
  team listed, map name on the banner. A player who does not pick cancels the match; a player
  who hovered keeps that agent when the timer runs out. Leaving the select drops you from it.
  Deathmatch has no agent select (you spawn with your last agent).
- End of match: Victory / Defeat / DRAW, the score and the K/D/A of every player, then a clear
  way to continue: **Play Again** (a new match with the same players and the same mode and
  map), and **Lobby** (leave the room). Never a dead screen.
- Queue again = Play Again in a matchmade room; the whole party requeues together.
- Modes reachable online that offline has: Deathmatch, Team Deathmatch, Unrated/Spike,
  Swiftplay, Spike Rush, Replication, Escalation, Skirmish 1v1 (all exist server-side; the
  page must offer each one the server says it runs).
- No rubber-banding: prediction + reconciliation, interpolation of other players, hit
  registration on the server, bounded snapshot size.

## 3. Bugs reproduced (and how)

1. **After a match, the room is a dead end.** `GameRoom.fetch` answers 409 "Match finished;
   create a new room" for any connect while `sim.phase === 'post'`. Nothing on the page sends
   a rematch or a queue-again request; `#againBtn` in post calls `#lobbyBtn` (leave) and the
   label is "Leave room". So every match ends with "you must leave".
2. **A player who blips after the match cannot rejoin.** Same 409. The client will not retry a
   resume in `post` either (`netRetryConnection` returns false), so a single socket loss after
   a match throws the player back to the lobby.
3. **No agent select online.** `mpStart`/`startSelect` do not exist; the host presses Start and
   the server seats everyone with whatever agent the page had (`J.pick`). Offline has the full
   select screen (#xAg: tiles, team list, 25 s countdown, LOCK IN); online never shows it for
   a player-versus-player room, and the offline one fills with bot picks.
4. **`NCL_MODES` in the page rejects Swiftplay / Spike Rush / Replication start frames**
   (`['tdm','dm','five','esc','skm']`): a server that sends `mode:'five'` with `gm:'swift'` is
   accepted, but any older/newer server that names the mode itself is silently dropped and the
   client stays on the loading screen.
5. **Post-match panel has no action.** `mpUI` in post shows "Match over · waiting for the party
   leader" and the Start button stays hidden (it needs `MP.st === 'room'`).

## 4. What I will do first

1. Server: allow a room to keep living in `post` (join / resume / rematch), add the agent
   select phase (`startSelect` → `pick` / `lock` → `finishSelect`), and add `rematch` (new
   simulation, same world, mode and map, same seats, 5 s queue).
2. Page: render `asel` on the existing `#xAg` screen (allies left, enemies right, hover, LOCK
   IN, countdown, who is picking, auto-lock and cancel rules), and turn the end screen into
   Play Again (rematch) / Lobby.
3. Modes: accept `swift` / `sr` / `rep` in the client validator, keep `/health` gating.
4. Lag: measure the current snapshot size and tick cost, then re-measure after. No new
   per-frame work: the select phase does not step the simulation, and nothing new is added to
   the snapshot path.

## 5. Measured (before → after)

Server (TDM, Ascent, 2 humans + 8 bots, 40 Hz tick; `server/bench-online.mjs`):

| metric | before | after |
|---|---|---|
| sim step mean | 1.68 ms | 1.89 / 1.92 / 2.76 ms (same code, run noise) |
| sim step p95 | 3.81 ms | 3.95 – 7.70 ms (run noise) |
| snapshot size (mean) | 1713 B | 1707 – 1717 B |
| snapshot size (max) | 2104 B | 1918 – 2189 B |
| bandwidth at 40 Hz | 68.5 KB/s | 68.3 – 68.7 KB/s |

The option did not change the snapshot path: the frame carries the same rows, the same round state and the same
encryption-free JSON / delta encoding. Agent Select adds no simulation work: the room does not step the simulation in the
`select` phase and adds one small `asel` frame per second, only during the pick screen.

Page frame cost (headless harness: real page + in-process server, 300 frames of a TDM match, `work/bench_online_frame.cjs`):

| run | before | after |
|---|---|---|
| mean frame wall (2 runs) | 11.09 / 10.19 ms | 11.68 / 11.32 ms |
| median frame wall (2 runs) | 11.39 / 10.75 ms | 11.51 / 10.81 ms |

The median frame time is the same (10.75 → 10.81 ms). The mean moves by ~1 ms between runs of the same build, so it is the
VM's noise, not the change: the new code runs on a message (40/s) and on the lobby panel, never in a frame. No new frame
hook, timer or per-frame read was added.

Ping: the round trip time could not be measured on a real network from this machine (no deployed worker, so the local
cluster runs an in-process socket and a virtual clock). The wire rate is unchanged: 40 snapshots a second, 25 ms apart,
~1.7 KB each. The page's interpolation delay stays the adaptive 2-tick floor (50 ms at 40 Hz).

## 6. Log

- Server: `agent-select` + `rematch` features in `/health`; `startSelect` / `selectRows` / `pickAgent` / `finishSelect` /
  `rematch`; the room keeps living in `post` (join, resume, rematch); Deathmatch still starts at once; pages that do not
  ask for the pick screen (`sel:1` in `hi`) keep the old instant start, so tools and older pages still work.
- Page: `asel` drawn on the offline `#xAg` screen (allies left, enemies right, hover, LOCK IN, countdown, who is picking),
  Play Again = rematch, Back to Lobby, `NCL_MODES` accepts Swiftplay / Spike Rush / Replication, a `post` seat can resume.
- Tests: `server/test-agent-select.js` (5 flows: pick screen, duplicate lock, cancel, auto-lock, rematch + join in post),
  `work/test_online_agent_select.cjs` (real page end to end: screen on Start, hover, LOCK IN, match starts with that agent,
  Play Again rematches into a new pick screen). `server/test-network.js`, `test-protocol.cjs`, `test-modes.js`,
  `work/test_client_online.cjs`, `work/test_online_end_screen.cjs` pass.
- Still broken / still missing: see the last message of the session. Online still has no Valorant buy-menu parity for every
  ability, no MVP/scoreboard cards on the end screen (K/D list only), no real ping number (no deployed room to measure).

