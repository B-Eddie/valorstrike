# Ability accuracy audit: all 30 agents (read-only, 7 Dec 2026)

Sources: wiki.playvalorant.com agent pages for all 30 agents, plus /Ruse (fetched 7 Dec 2026; the site allowed automated access). Raw wiki numbers are in /private/tmp/claude-501/s/211222683102/scratchpad/wiki_notes.md.
Code read: server/src/agents18.js (A18 table, cast18, tick18), abilities.js (castAbility0, PARITY), devices.js (DEV), ults.js (ULT), spike.js; client index.html (A18C at 31859, a18Key at 32059-32190, the bot kit at 10834-11020). work/agents18_runtime.js is a copy of index.html's A18 block, so any fix must go into both.
Probes: node-only page_harness scripts in /private/tmp/claude-501/s/211222683102/scratchpad/probe/ (clove_probe.cjs, neon_probe.cjs). Tests run, one at a time: work/test_clove_ruse_row.cjs passes; server/test-agents18.js passes; work/test_agents18.cjs passes ("all 18 picks start a match and cast c/q/e/x with effects"; for Clove E it only checks that a charge is spent and a smoke appears). None of them checks recharge, dead casting, range, duration or the map.
Skipped as instructed: Neon Relay Bolt and the concuss visuals.
**Line numbers will drift.** index.html and server/src/agents18.js were being edited by someone else during this audit (the A18 block of index.html moved about 47 lines). The numbers below were re-read at the end of the audit; if one no longer matches, search for the quoted code or constant name.

---

## Clove E: Ruse (deep check)

**Wiki (/Ruse and /Clove):** "EQUIP a tactical map. FIRE to set smoke locations. ALT FIRE to cast smokes." / "While dead, Clove can access Ruse to cast brief smokes."
- Uses: 2 alive, 1 while dead (v11.10: "Charges are now restricted to 1 maximum when Clove is dead").
- Cost: 150. Cooldown: 40 s (v10.04 raised it from 30 s). Windup: 1 s. Equip 0.6 s, unequip 0.7 s.
- Smoke radius: 4 m.
- Range: 60 m alive, 42.5 m dead. The map view is centred on Clove, or on her corpse when dead.
- Duration: 14 s alive (0.5 s forming + 0.5 s expiring included). 6 s when cast dead (v12.05: "Smoke duration 14s >> 6s when casted while dead"). Dead smokes look darker.
- The wiki does not give how long after death the cast stays available, or how to cancel it.

**What the code does (confirmed with clove_probe.cjs, offline 5v5 on Ascent):**
- Start of round: J.e=1 of max 2. Bought charges come from buy [e, Ruse, 150]. The free charge follows the usual signature rule; the wiki does not say whether it is free, so I did not check that part.
- Pressing E casts at once. No map opens (XTAC.on stays false) and there is no 1 s windup. The smoke lands at the crosshair floor point, capped at 14 m: the player stood at z 46.6 and the smoke landed at z 32.6.
- The smoke lasts 12.75 s with radius 4.15.
- 45 s after using one of two charges, J.e was still 1. **No recharge.**
- With player.hp=0 and J.e=1, pressing E made no smoke. **No casting after death.**

| # | Bug | Offline (client) | Online (server) | Wiki |
|---|---|---|---|---|
| R1 | **Charges never recharge (40 s cooldown missing)** | index.html has no a18 recharge. Only Omen has one (index.html:9882, a model to copy) | abilities.js:57: the `seconds` table has no Clove, and that line is never reached for the 18 newer agents anyway, because castAbility0 returns `cast18()` at abilities.js:56. agents18.js has no recharge at all | "Cooldown: 40 seconds" |
| R2 | **Cannot be cast while dead** | index.html:32061 `if (P.hp <= 0) return true;` (only Not Dead Yet gets past it, at :32059). The key wrapper also needs `player.hp > 0` (index.html:32319). Online, the client never even sends a dead E: the online send path needs `running&&player.hp>0` (index.html:22629 = work/server_runtime.js:355), so a server-only fix is not enough | abilities.js:56: `(!u.alive&&!(u.agent==='Clove'&&k==='x'))` rejects E | "While dead, Clove can access Ruse to cast brief smokes"; 1 charge, 6 s, 42.5 m from the corpse |
| R3 | **No tactical map; 14 m crosshair cast instead of 60 m map placement** | index.html:32074 `const p = a18Aim(14)`. a18Tac (index.html:32019) only handles Astra and Tejo | agents18.js:141 `const p=land(sim,u,14)`. The client sends no map point for Clove | "EQUIP a tactical map. FIRE to set smoke locations. ALT FIRE to cast smokes." Range 60 m. Both smokes are set first, then cast together |
| R4 | Wrong duration and radius | A18C.ruse `{life:12.75,r:4.15}` at index.html:31861 and work/agents18_runtime.js:8 | agents18.js:26 `ruse:{life:12.75,r:4.15}` | 14 s alive, 6 s dead; radius 4 m |
| R5 | No 1 s windup | Instant cast | Instant cast | "Windup: 1 second" |
| R6 | Offline bots never cast Ruse | The bot smoke block only runs for Jett and Omen (index.html ~11015, `(ag === "Jett" \|\| ag === "Omen")`). XBK_RC (index.html:10834) has no Clove, so a bot's charge would not recharge either | Server bots do smoke with it: spike.js:346-352 planUtility picks a 'smoke' type (TYPES18 Clove e='smoke') with 13 m reach | n/a |
| R7 | Visual / net side is fine | test_clove_ruse_row.cjs passes (dome rebuilt from the row age) | Smoke rows reach netSyncSmokes | Dead-cast smokes should look darker (not done) |

Related Clove findings:
- Not Dead Yet: the channel is 3.3 s (agents18.js:27 and A18C `ndy.channel:3.3`); the wiki gives "Windup: 1.5 s (Revive)". The 10 s kill-or-die window after the revive matches (agents18.js:340 `ndyEnd=T+10`).
- Pick-me-up: the 0.7 s windup is not modelled; the numbers (10 s, 50 overheal, +10 % speed) match.

---

## Summary table (all 30 agents x C/Q/E/X)

Labels: OK, WRONG MECH(anic), WRONG NUM(bers), MISSING (absent in one mode), UNVERIF(iable: the wiki gives no number for it). "both" means offline and online behave the same.

| Agent | C | Q | E | X |
|---|---|---|---|---|
| Jett | Cloudburst OK (2.5 s) | Updraft OK | Tailwind OK (1 s windup / 7.5 s / 0.45 s, 2 kills) | Blade Storm OK |
| Phoenix | Blaze OK (8 s, 30/s) | Hot Hands OK (0.75 + 3.25 s, 60/s) | Curveball OK (1.5 s flash) | Run It Back OK (10 s) |
| Sova | Owl Drone OK (7 s, 100 HP, 5 s dart) | Shock Bolt OK (1-75, bounces) | Recon Bolt OK (50 s, 0.75 s reveal) | Hunter's Fury OK (3x80, 6 s) |
| Sage | Barrier OK (400/600, 2 s fortify, 40 s) | Slow Orb OK (7 s, 50 %) | Healing Orb OK (100/5 s, 45 s) | Resurrection OK (2 + 1.3 s) |
| Reyna | Leer OK | Devour OK (50 HP/3 s) | Dismiss OK (1.5 s) | Empress OK |
| Omen | Shrouded Step OK | Paranoia OK (nearsight 2 s) | Dark Cover OK (15 s, 40 s recharge) | From the Shadows OK (4 s) |
| Killjoy | Nanoswarm OK (5 s, 45/s) | Alarmbot OK (vuln 4 s, recall 20 s) | Turret OK (8/6/4, 45/20 s) | Lockdown OK (13 s windup, 8 s detain) |
| Raze | Boom Bot OK (5 s, 30-80) | Blast Pack OK (1.5 s arm, 20-50) | Paint Shells OK (1-55, subs) | Showstopper OK (1.4 s, 30-150) |
| Skye | Regrowth OK (20/s, 100 pool) | Trailblazer OK (6 s, concuss 2.5-4) | Guiding Light OK (50 s, 1-2.25) | Seekers OK (3, 15 s, ns 3 / slow 5 s 60 %) |
| Breach | Aftershock OK (2.2 s, 80x2) | Flashpoint OK (2.25 s) | Fault Line OK (2.5 s, 50 s) | Rolling Thunder OK (4 s, 7 m knock) |
| Cypher | Trapwire OK (0.7 s, slow 50 %) | Cyber Cage OK (7.25 s) | Spycam OK (20/45 s, 1 HP) | Neural Theft OK (2 s / 4 s) |
| Chamber | Trademark OK (2 s, slow 4 s 50 %) | Headhunter OK (159/55/46) | Rendezvous OK (1.3 s, 30 s) | Tour De Force OK (2.3 s, 5 rds, slow 4 s) |
| Astra | Gravity Well WRONG NUM (pull starts at 0.75 s; wiki windup 1.25 s) | Nova Pulse WRONG NUM (1.25 s; wiki windup 1 s) | Nebula/Dissipate WRONG NUM (star back after 1.25 s; wiki 25 s); **star pool 4, wiki 5** | Cosmic Divide OK (21 s) |
| Brimstone | Stim Beacon WRONG NUM (12.5 s; wiki 12 s) | Incendiary OK (7 s, 60/s) | Sky Smoke OK (3x, 19.25 s); map OK | Orbital Strike OK (2 s + 3 s, 133/s) |
| Clove | Pick-me-up OK (no 0.7 s windup) | Meddle OK (0.75 s, 90 decay) | **Ruse WRONG MECH + MISSING** (see above) | Not Dead Yet WRONG NUM (3.3 s channel; wiki 1.5 s) |
| Harbor | Storm Surge OK (0.6 s, 2 s) | High Tide OK (15 s) | **Cove WRONG NUM** (shield 500 HP; wiki 680) + no 30 s recharge | **Reckoning WRONG NUM** (7 m/s; wiki 10 m/s since v12.02; slow 4 s, wiki 2 s) |
| Miks | M-pulse WRONG MECH offline (no ALT toggle: always concusses AND heals self 40 at any range) | Harmonize OK-ish (online: nearest ally, not a targeted one; offline: self only) | Waveform OK (16.75 s) | Bassquake OK (8 s) |
| Viper | Snake Bite OK (6.5 s, 12.5/s, vuln 2 s) | Poison Cloud OK | Toxic Screen OK | Viper's Pit UNVERIF (6 s windup not modelled; the cloud is instant) |
| Hush | Flow OK | Flashbulb OK | Displacement OK | Suspension OK (speeds guessed, see memory) |
| Iso | Contingency UNVERIF (travels 30 m at 6 m/s = 5 s; the wiki's 4.6 s is "minimum at full size", so not clearly wrong) | Undercut OK (4 s) | **Double Tap WRONG NUM** (shield window 20 s; wiki: v9.01 cut it 20 -> 12 s) | **Kill Contract WRONG NUM** (40 m; wiki: v11.08 cut it 48 -> 36 m) |
| Neon | Fast Lane OK (4 s) | (skipped) | **High Gear WRONG MECH: one use per round, both modes**; fuel numbers wrong | **Overdrive WRONG NUM** (10 s; wiki "20 s min.") |
| Waylay | Saturate OK (hinder 3 s) | **Lightspeed WRONG MECH** (offline: one 11 m Jett dash; online: one merged dash; no ALT single dash offline; 0.35 s vs wiki 0.45 s per dash) | Refract WRONG NUM (marker 20 s; wiki 8 s charged) | Convergent Paths WRONG NUM (1 s windup; wiki 1.6 s) |
| Yoru | Fakeout OK (10 s) | **Blindside WRONG MECH** (pops at the 14 m crosshair point after 0.6 s; no throw / bounce) | Gatecrash OK (20 s, fake, 2 kills) | Dimensional Drift OK (10 s) |
| Fade | **Prowler WRONG MECH** (homes on the nearest enemy through walls, no sight check; online and offline) + nearsight 2.5 s, wiki 2.75 s | Seize OK (4.5 s, 75) | Haunt OK-ish (no 50 s recharge) | Nightfall WRONG NUM (25 m x 14 m: agents18.js nightfall {dist:25,w:14}; the client draws 14 m. wiki /Nightfall: "40-meter length" and "20-meter width", v11.08 "Width decreased from 24m → 20m") |
| Gekko | Mosh Pit WRONG NUM (20/s; wiki 10/s during the windup) | **Wingman WRONG MECH** (homes through walls, as Prowler) | Dizzy OK (1 s blind) | **Thrash WRONG MECH** (fx at the crosshair after 0.7 s, not controllable) ; globules auto-return after 10 s, wiki 15 s and no pickup |
| KAY/O | FRAG/ment OK (4 pulses, 25-60) | FLASH/drive OK (1.6 s, 2.25 s); no lob variant | ZERO/point OK (8 s) + no 50 s recharge | **NULL/cmd WRONG NUM** (8 s suppress per pulse; wiki 4 s) |
| Tejo | **Stealth Drone WRONG MECH** (no control: pop at the crosshair) + suppress 6 s, wiki 8 s | **Special Delivery WRONG NUM** (40 dmg; wiki 20-35); no ALT bounce | Guided Salvo OK (50-65 x3, map) | Armageddon OK (3.08 s, 60x4, map) |
| Deadlock | Barrier Mesh OK (30 s) | Sonic Sensor OK (2.5 s) | GravNet WRONG MECH (both modes tether / hold the target for 8 s: server agents18.js:320 `status(v,'tetheredUntil',...)` plus a 3 m pull, and `gnet.slowK` is never read; offline `b.teth = 8`. Wiki: "forcing all players to crouch and move slowly until they remove the net", 70 % slow) + no 50 s recharge | Annihilation OK (7 s, 600 HP) |
| Veto | Crosscut OK | Chokehold OK (75 decay) | **Interceptor WRONG MECH** (always on for 30 s; wiki: REACTIVATE, 9 s active, 45/20 s cooldown) | **Evolution WRONG NUM** (10 HP/s; wiki 40 HP/s) |
| Vyse | **Razorvine WRONG MECH** (zone live at once, 15/s for 30 s; wiki: stealths, INTERACT to activate, 6 s, 10 dmg per 1.25 m moved, 15 % slow) | Shear OK | Arc Rose OK (2 s flash) + no 45/20 s recharge | **Steel Garden WRONG NUM** (jam after 1.2 s; wiki windup 4.4 s) |

For the 12 original agents, I checked the numbers against the server tables (DEV, ULT, PARITY, WINDUP, SLOW_ORB, BARRIER, FAULT, FLASH_BLIND) and every wiki number above matches. I did not re-test their behaviour (bounce, steering) in this pass. Earlier sessions did (memory notes).

---

## Prioritized fix list (most visible / gameplay-breaking first)

1. **Neon High Gear works once per round (both modes).**
   - Offline (neon_probe.cjs): E1 turns gear on and sets J.e 1 -> 0; E2 cancels; E3 with fuel at 100 does nothing.
   - Cause offline: index.html:32064 `chargeOk` needs `J[k] > 0`, and the `spend()` in case "Neon" (E branch :32127) used up the only E charge.
   - Cause online: agents18.js:198 `spend()` and the gate at agents18.js:140 `else if(!(A[k]>0))return false`. Also online, E without ALT while gear is on never cancels: it falls through to that gate.
   - Wiki: "INSTANTLY consume fuel to gain haste. REACTIVATE to cancel." The ability is gated by fuel, not by charges.
   - Neon's fuel rates are also wrong. Neon uses `gear.drain` 10 / `gear.regen` 20: client A18C (index.html:31866), server agents18.js:49, used at agents18.js:339/343. Wiki Battery: "16 s to completely drain", "60 s to replenish from 0-100", which works out to about 6.25/s drain and 1.67/s regen. Change only `gear.*`. The `fuel:{drain:8,regen:20}` row (agents18.js:37) is Viper's fuel; leave it alone, since the Battery numbers are Neon's.
2. **No timed recharge for any of the 18 newer agents' signatures (both modes, outside TDM).** TDM has its own recharge table (server/src/tdmabil.js TDM_CD; index.html ~30484), so this applies to 5v5 Plant/Defuse and the other non-TDM modes. The probe ran in 5v5. Ruse 40 s, Cove 30 s, Haunt 50 s, ZERO/point 50 s, GravNet 50 s, Interceptor 45/20 s, Arc Rose 45/20 s.
   - Online, castAbility0 hands off to cast18 at abilities.js:56, before the `seconds` table at abilities.js:57, so that table never applies to these agents. agents18.js has no recharge.
   - Offline: only Omen (index.html:9882) and Sova/Skye/Sage have one. The bot table XBK_RC (index.html:10834) is the same.
   - Wiki examples: Ruse "Cooldown: 40 seconds"; Haunt "Cooldown/recharge: 50 s".
3. **Clove Ruse.** Fix R2 (cast while dead), R3 (map placement, 60 m / 42.5 m), R4 (14 s / 6 s, r 4), R5 (1 s windup) from the table above. Wiki: "While dead, Clove can access Ruse to cast brief smokes."
4. **Fade Prowler and Gekko Wingman hit through walls.**
   - Online: agents18.js:214 and :222 pick the nearest enemy on the whole map with no sight check. The tick at agents18.js:328 (case 'seeker') moves the seeker straight at 9 m/s through walls and applies the effect on arrival.
   - Offline: index.html:32143 and :32151 use `a18BotsIn(P,30)[0]`, the first bot within 30 m, also with no sight check (a18BotsIn at index.html:31951).
   - Wiki: "Chases the first enemy or Terror Trail it sees"; Wingman: "Chases the first enemy it sees."
5. **Astra has 4 stars; the wiki says 5.** Confirmed on wiki.playvalorant.com/Stars: "v9.05: Charges increased from 4 >>> 5" (the code matches the older v4.04 value "Max Stars reduced 5 >>> 4"). The same page says "25 seconds after being dissipated". How many stars are free at round start is not stated on the page (the code gives 2). kits.json Astra mx {c:4} (offline probe: mx {"c":4}) and agents18.js:19 `star:{max:4}`. Dissipate gives the star back after 1.25 s (agents18.js:19 dissipateDelay); wiki: "Cooldown: 25 s (after using Dissipate)". Nova Pulse windup is 1.25 s (wiki 1 s). Gravity Well's pull starts at 0.75 s (agents18.js:125 / :152 `at:sim.time+.75`); wiki windup 1.25 s.
6. **Waylay Lightspeed is not two dashes.**
   - Offline, index.html:32132 `J.dash = jDash(); J.dash = jDash();`: the second call overwrites the first, leaving one 11 m Jett dash (probe: moved 11 m). The ALT single-dash variant is missing offline.
   - Online, agents18.js:203 merges both into one dash of 18 m / 0.7 s.
   - Wiki: "FIRE to dash forward twice. ALT FIRE to dash forward once. Only the first dash can launch upward." Each dash lasts 0.45 s; the code uses ls.time 0.35.
7. **Controllable devices missing: Tejo Stealth Drone and Gekko Thrash.** Both are a pop at the 14 m crosshair point (Tejo index.html:32162 / agents18.js:233; Thrash index.html:32153 / agents18.js:224). Wiki: "FIRE to take control. FIRE again to reveal and suppress" (drone); "FIRE to take control. FIRE again to lunge and explode, detaining all players" (Thrash). Owl, Trailblazer and Spycam already have the control model to reuse.
8. **Veto Interceptor** is always active for 30 s (agents18.js:246 / index.html:32175; cept.life 30). Wiki: "FIRE to place. REACTIVATE to activate." Duration 9 s, cooldown 45 s destroyed / 20 s recalled.
9. **Vyse Razorvine** is a damage-per-second zone from the moment it lands (agents18.js:250 / index.html:32179; vine {life:30, dps:15}). Wiki: "Razorvine stealths after landing. INTERACT to create a zone that slows and deals damage when players move through it." 6 s, "10 per 1.25 meters traveled", 15 % slow.
10. **Wrong numbers.** Each change must go in both server/src/agents18.js A18 and index.html A18C, plus work/agents18_runtime.js.
    - Harbor Cove shieldHp 500 -> 680 (agents18.js:30). Wiki "Health: 680 HP".
    - Harbor Reckoning speed 7 -> 10 m/s, slow 4 -> 2 s (agents18.js:31). Wiki "Debuff: 3 s Nearsight, 2 s Slow"; v12.02 "wave speed of 10 m/s".
    - Iso Double Tap dtap.life 20 -> 12 (agents18.js:46). Wiki v9.01 "Focus duration was reduced from 20 s to 12 s".
    - Iso Kill Contract kc.range 40 -> 36 (agents18.js:47). Wiki v11.08 "48m to 36m".
    - Fade Nightfall dist 25 -> 40, w 14 -> 20 (agents18.js nightfall; client fdxNightfall call passes 14). Wiki "40-meter length", "20-meter width".
    - Neon Overdrive od.life 10 -> 20 (agents18.js:48 / A18C). Wiki "Duration: 20 s min."
    - Waylay Refract life 20 -> 8. Wiki "Duration: 8 s (Charged)".
    - Waylay Convergent Paths wind 1 -> 1.6. Wiki "Windup: 1.6 s total".
    - Waylay Lightspeed ls.time 0.35 -> 0.45. Wiki "0.45 s per dash".
    - KAY/O NULL/cmd supp 8 -> 4 (agents18.js:60 nullcmd.supp). Wiki "4 s Suppression per pulse".
    - Tejo Stealth Drone supp 6 -> 8 (agents18.js:61). Wiki "8 s Suppress".
    - Tejo Special Delivery dmg 40 -> 20-35 falloff. Wiki "Damage: 20–35".
    - Veto Evolution hps 10 -> 40 (agents18.js:66). Wiki "Healing: 40 HP/s".
    - Vyse Steel Garden: jam at +1.2 s -> 4.4 s windup (agents18.js:253, index.html:32182). Wiki "Windup: 4.4 s".
    - Fade Prowler near 2.5 -> 2.75. Wiki "2.75 s Nearsight".
    - Gekko Mosh dps 20 -> 10. Wiki "10/sec during windup".
    - Gekko globule reclaim 10 -> 15 s. Wiki "15 s (granted by Globules)".
    - Brimstone Stim life 12.5 -> 12 and k 1.15 -> +10 %. Wiki "Duration: 12 s", "+10% Speed boost". Movement already uses 1.1 (spike.js:101), so only the constant's comment / k is off.
    - Clove Not Dead Yet channel 3.3 -> 1.5 s. Wiki "Windup: 1.5 s (Revive)".
    - Deadlock GravNet: replace the 8 s tether with forced crouch + 70 % slow until removed. `slowK` (.35) is unused today.
11. **Yoru Blindside** pops at the crosshair point (index.html:32138, agents18.js:209) with no throw and no bounce. Wiki: "FIRE to throw. After bouncing off a surface, explode." Neon Relay Bolt already has a bounce flight (SovaBolt.relay) to reuse.
12. **Miks M-pulse offline** (index.html:32102) always concusses bots and also heals the player 40 HP at any distance. Online it honours ALT (agents18.js:171 `heal:m.alt===true`). Wiki: "ALT FIRE to toggle between concuss or heal"; heal 50 HP.

Unverifiable (no number on the wiki): Paranoia, Shrouded Step and Fast Lane range; Viper fuel rates; Hush orb speed and pickup reach; Evolution total duration (code 12 s).
