# Sentinels offline verify vs wiki (10 Dec 2026)
Sage: Barrier (4x2.6 m, 400/600, fortify 2 s, 40 s, 15 m) ok; Slow Orb (7 s, 50 %) ok; Heal (100 / 5 s, 45 s) ok; Resurrection (2 s + 1.3 s, 12 m) ok. Wiki silent on slow radius: kept.
Cypher: Trapwire (0.7 windup, 1.5 deploy, 15 m wire, 20 HP, 4 m leave, 1.25 slow) ok; Cyber Cage (7.25 s, r 3.72) ok; Spycam (1 HP, 1.85 s dart removal, 20/45 s) ok; Neural Theft (2 s/4 s) ok.
Killjoy: Nanoswarm (r 4.5, 5 s, 45/s) ok; Alarmbot (20 HP, 22.5 m/s, vuln 4 s) ok; Turret (100 HP, 8/6/4, 100 deg cone, 45/20) ok; Lockdown (13 s, 32.5 m, 8 s detain) ok.
Chamber: Trademark (r 6, sight 10, 4 s) ok; Rendezvous (18 m, 1.3 s, 50 HP, 30 s) ok; Headhunter 159/55/46 ok; Tour De Force (2.3 s, 5 rds, 255/150/127, slow 6 m/4 s) ok.
Deadlock: Barrier Mesh, Sonic Sensor, GravNet (already fixed c8d88a39) ; Annihilation range 20 -> 40 m FIXED.
Veto: Crosscut, Interceptor (fixed 888502cf), Evolution 40 HP/s ok; Chokehold r 6 -> 6.58 FIXED.
Vyse: Razorvine (fixed 289d3015), Arc Rose ok, Shear detection 2.5 -> 3.5 m, 6 s FIXED; Steel Garden radius 20 -> 28, jam after 4.4 s, bots' weapon jam never read -> FIXED.
Skipped/unverified: Barrier Mesh wall length (wiki 10 m, offline uses Deadlock BarrierMesh module), Crosscut 30 m radius, Sonic Sensor area (9x8 box vs r 8), Shear wall width/height and push, visual look frames (no YouTube sheets taken).

## Follow-up (10 Dec, later)
Mechanics: Veto Crosscut FIXED (cast 20 m, teleport only within 30 m, 1.6 s delay; test_a18_crosscut). Deadlock Barrier Mesh: ok, vendor/barrier-mesh.cjs already uses 10 m arms, 680/320 -> 1200/480 HP, 3 s fortify, 30 s. Sonic Sensor 9x8 m box vs 8 m radius: SKIPPED (wiki area ambiguous). Shear wall size/push: SKIPPED (offline Shear is a visual wall only; no push model). Sage Barrier breaking on the Spike: SKIPPED (not modelled offline; needs spike-vs-segment hook).
Looks (ref frames in ~/valorstrike-wip/ref/sent/*_sheet.png, our shot ours_sage_slow.png; script work/sent_shot.cjs <Pick> "<steps>"):
- Sage Barrier: teal crystal slab matches the showcase: ok. Slow Orb: was a pale frost sheet + 26 needles; FIXED to teal crystal floor + 44 chunky shards (fc59bfd6 + mirror commit).
- Killjoy Turret / Alarmbot models: ok (authored models). Nanoswarm / Lockdown / Cypher trapwire + cage / Chamber / Deadlock / Vyse / Veto looks: NOT compared (reference sheets for Cypher/Chamber too low-res to judge, Nanoswarm shot missed the effect, rest not captured).

## Look pass, round 2 (10 Dec)
Killjoy Nanoswarm: active field is a magenta swarm disc with shards/motes, matches the showcase's pink ring: ok. Lockdown: not captured (13 s windup), unverified.
Deadlock (ref dl_sheet.png): Barrier Mesh blue line lattice + node, GravNet blue ground net, Sonic Sensor: ours blue/white device, same colour language as the showcase: ok, no change. Annihilation cocoon not captured.
Vyse (ref vy_sheet.png): Razorvine thorny metal vines with orange/purple gradient matches: ok. Arc Rose / Shear / Steel Garden not captured on screen.
Cypher / Chamber / Veto: showcase videos found were low-res or match footage with no readable effect frames (cy, ch, ve sheets); no mismatch evidenced, no change. Cyber Cage: cage canister on the floor until Q while looking at it (activation works; inside view is an opaque cyan haze, as a vision blocker).
No further look fixes were warranted beyond the Sage Slow Orb.
