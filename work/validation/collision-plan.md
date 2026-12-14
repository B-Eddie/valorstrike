# "Places that look like you can jump through but it doesn't let you" — Ascent and Bind

Eddie: *"there are a lot of places that look like you can jump through but it doesn't let you"* — the map's collision
does not match what the player sees.

Scope: map geometry and collision only (Ascent, Bind). Abilities and online code untouched. Tools: `work/collision_audit.mjs`,
`work/collision_wall_gaps.mjs`, `work/collision_wall_verify.mjs`, `work/collision_walk_sweep.mjs`, `work/leash_spots.mjs`,
`work/nav_fill_spots.mjs`, `work/perf_collision.mjs`, test `work/test_collision_fit.cjs`.

## 1. What the collision data actually is

| map | collision triangles (collision.bin) | after the foliage exclusion | reachable ones tested | on a visible surface | invisible |
|---|---|---|---|---|---|
| Ascent | 2,598,330 | 2,450,364 | 854,837 | 854,837 (100%) | 0 |
| Bind | 2,503,344 | 1,692,077 | 522,033 | 522,033 (100%) | 0 |

Method: every collision triangle within 2.5 m of a playable navigation node (the ones a player can stand next to); the
distance from its centroid to the visible mesh (`scene.gltf` + `geometry-*.bin`), and a ray along its normal both ways.
"On a visible surface" = a render face is hit within 12 cm and the nearest render surface is within 6 cm.

Both other directions were measured too:

* **Mesh has a floor, collision does not**: `server/tools/map-collision-patch.mjs WRITE=0` — Ascent 85,995 samples, Bind
  88,857 samples, **0 mismatches** on both maps (the existing 4-triangle Ascent patch is all that is left).
* **Mesh has a wall, collision does not (walk straight through it)**: 458,112 / 478,800 rays from every playable node at
  three heights; 8,218 / 3,178 walks at a solid visible face with no collision behind it were simulated with the shared
  motor: **0 of them pass through** (every one stops at the visible face).

**So the collision mesh is not the cause.** It follows the visible geometry on both maps, in both directions.

## 2. Reproduced: what actually blocks the player

Walking the maps with the shared motor (`server/src/motor.cjs` = `vendor/valorant-feel.js`, the same code the server and
the page run): 19,088 walks on Ascent and 19,952 on Bind (every 4th playable node x 8 directions, 1.2 s each). Where the
walk stops, the tool records what is in front of the capsule: a ray at knee (0.35 m) and chest (1.0 m) height against
the visible mesh, the distance to the nearest navigation node, and the floor under the next stand point.

A stop counts as **invisible** when the capsule fits 0.5 m further on, the floor is continuous, nothing visible is within
2.5 m at either height, and the nearest navigation node is more than 0.6 m away. That last number is the cause: the
playable **leash** (`Motor.leashOk`) refuses any horizontal move that ends more than 0.6 m from a navigation node, and the
navigation bake rejects nodes at the BOT capsule radius (0.455 m) while the player capsule is 0.4 m. Along every wall,
object and narrow gap a 0.2-0.6 m strip therefore has no node: the player walks at open floor, nothing visible is in the
way, and the move is refused.

| map | invisible stops before | clusters | what they are |
|---|---|---|---|
| Ascent | 22 samples | 17 | wall-side strips and narrow floor pockets |
| Bind | 16 samples | 15 | wall-side strips, the spawn-street edges |

Two places in Ascent are a **player clip**, not the leash: `Motor.CLIPS.ascent` "A ramp pit" and "7 cm plinth". The pit
clip is correct — `ground()` inside it returns -1, i.e. **nothing below**, so dropping in falls out of the world; the
plinth clip stops a 7 cm lip from riding a capsule up a slanted wall. Both are kept.

## 3. Fix (data only)

`work/nav_fill_spots.mjs` adds a navigation node at each blocked spot and links it. Node count, not code: the leash grid,
the bots' A* and the minimap bounds all read `navigation.json`, and nothing runs per frame. A node is added only when

* the player capsule (r 0.4, 1.8 m) fits and there is floor within 0.5 m,
* the floor continues at 8 points on a 0.35 m ring (no cliff — the rule that keeps the map-boundary guarantee),
* it is at least 0.55 m from every existing node and inside 1.2 m of a node it can link to (an unlinked node is its own
  component and the leash ignores it, so such a node is dropped instead of shipped).

**29 spots fixed: 13 on Ascent, 16 on Bind.**

```
Ascent: [-22.53,6.05,25.99] [-46.63,4.02,-21.34] [-32.02,6.05,-14.54] [-13.76,7.05,10.89] [-10.92,7.05,39.5]
        [46.76,10.05,-40.76] [38.6,9.05,23.41] [52.36,9.05,-11.34] [48.37,10.05,-34.85] [15.62,8.05,38.52]
        [32.15,9.05,38.99] [32.01,9.05,37.23] [47.52,10.05,-34.85]
Bind:   [19.22,6.88,-56.23] [35.45,6.9,-26.97] [-39.72,8.9,-60.74] [26.97,6.91,-20.91] [-26.79,8.9,-55.57]
        [44.86,6.95,6.83] [34.72,6.9,-33.87] [43.84,6.9,-33.18] [39.62,6.9,-18.52] [-55.07,8.93,-23.79]
        [24.75,6.92,20.39] [-55.01,8.9,-50.86] [53.89,6.9,-8.35] [-49.79,8.9,-56.31] [33,9.9,-50.25]
        [9.55,7.9,-2.86]
```

Measured after the fix (same sweep):

| map | invisible stops | clusters |
|---|---|---|
| Ascent | 22 -> **15** | 17 -> **10** |
| Bind | 16 -> **7** | 15 -> **6** |

Still open (not fixed), all near an edge or a drop, where a node would let players walk off the map:

* Ascent `[-5,7.96,-63.25]`, `[-2.96,8.3,-63.42]` (attacker-spawn back paving, z -64), `[3.99,8.42,71]`,
  `[9.2,8.3,3.6]`, `[14.3,8.6,41.2]`, `[15.42,8.5,40.25]`, `[5.41,8.43,66.38]`, `[8.17,8.55,-49.66]`,
  `[12.75,9.13,6.22]`, `[17.74,8.62,39.26]`, `[-32.04,6.11,-17.63]`.
* Bind `[-0.75,6.36,73.5]`, `[-1.72,6.81,73.14]`, `[-0.96,5.93,69.94]` (spawn street), `[25.9,6.47,45.39]`,
  `[-28.56,8.91,10.48]`, `[-24.42,8.95,3.69]`, `[-28.37,8.91,5.32]`.
* Two Ascent spots at z -64 could not be linked (no navigation node within 1.2 m), so no node was added there.

Not fixed, needs a different change (not made, in another lane's code): the leash rule itself. A "stand on floor" rule
was tried and **removed** — measured gain 1 spot out of 207 (the rest of that earlier 207 number was a walk too short to
accelerate; see below).

## 4. Rejected / corrected during the work

* First sweep used 0.7 s walks; the motor accelerates, so slow starts were recorded as stops (207 "spots" on Ascent).
  The 1.2 s walk gives the 22 that survive the visibility test. Do not trust the 207 number.
* A navigation **grid fill** of the strips (45 Ascent / 37 Bind nodes) moved the leash boundary instead of removing it:
  stops went 207 -> 231. Reverted; the spot-by-spot fill above is what is shipped.
* The visible-mesh distance test alone calls a window/opening plug a "fit" (the frame edge is 3 cm away); the normal
  ray test is what separates a surface that is covered by the mesh from a surface in open air. Use both.

## 5. Frame time

The collision mesh is untouched (2,450,364 Ascent triangles before and after; the BVH and the per-frame query path are
unchanged). `work/perf_collision.mjs` (200,000 capsule queries, then 200,000 ground queries, same points, old vs new
navigation):

| map | capsule query | ground query | collision world build |
|---|---|---|---|
| Ascent | 1.27-1.32 us -> 1.27-1.32 us | 1.86-1.96 us -> 1.96-2.26 us | 138-187 ms -> 73-96 ms |
| Bind | 1.08-1.30 us -> 1.08-1.35 us | 1.96-2.00 us -> 2.13-2.15 us | 122-146 ms -> 73-95 ms |

Read: the first world loaded into a fresh process gives the same cost with the old and the new navigation (1.27-1.32 us
per capsule query on Ascent). Loading a second world into the same process is 25% slower, and that is what the "after"
column picks up — checked by swapping the order (the second measurement is always the slow one). Build time is
JIT-dependent in the same way. There is no per-frame cost: no triangle, texture, draw call or per-frame code changed; the
29 nodes are read once when the leash grid is built.

Not measured here: an in-browser frame time. This sandbox has no browser and the page needs the 6.5 GB model folder, so
the frame time above is the collision work the fix could have changed, not a rendered frame.

## 6. Test

`work/test_collision_fit.cjs` — pins the 29 spots: each node still exists, is valid, has bi-directional links inside the
link rules, and is in the playable component (a node outside it is ignored by the leash — the exact way the spot would
come back). With built worlds it also checks the capsule fits, the floor is there and the leash accepts the spot.

```
node work/test_collision_fit.cjs
cd server && node build-world.cjs ascent && node build-world.cjs bind   # then
VS_WORLDS_ROOT=server/worlds node work/test_collision_fit.cjs
```

`server/test-map-bounds.js` with the new navigation, both maps: Ascent holes 0 / 85,725 samples, 16 known escapes
contained, 399 sweep probes contained, 0 perches; Bind holes 0 / 88,641, 17 escapes contained, 420 probes contained,
0 perches. The map boundary is unchanged.

## 7. To finish it

1. **Online needs the world rebuild.** The page loads collision from the Cloudflare Worker (`/worlds/<map>/`); the
   navigation it uses for the leash is the map's `navigation.json` from the same world bundle. Run
   `node server/build-world.cjs <map>` and upload `server/worlds/<map>/` with the normal worker deploy, or online play
   keeps the old navigation while offline gets the fix.
2. The remaining 15 / 7 spots need the leash rule changed (or nodes added within a drop the safety ring rejects). That
   touches movement for the server and the page at once (`server/src/motor.cjs` = `vendor/valorant-feel.js`), so it
   belongs with whoever owns movement, with `server/test-map-bounds.js` and `server/test-traversal.js` as the gate.
3. Only Ascent and Bind were done. Haven, Split, Lotus and Breeze need the same three scans (the tools take a map name).

## 8. Stairs, ramps, kerbs and raised floors (Eddie: "there are stairs and stuff that don't let me walk on")

Same tools, second job: `work/stairs_audit.mjs` (walk every playable node, 8 directions, rifle run speed, and name the rule
that stopped it), `work/stairs_edges.mjs` (walk every up-edge of the map's own navigation - each step, kerb and slope the
map says a player can stand on above another node), `work/stairs_run.mjs` (walk whole staircases and ramps, measure time,
speed, airborne frames, stuck ticks) and `work/stairs_trace.mjs` (why one edge stopped). Step height can be overridden in
the tools (`--step`), so the before numbers do not need the old motor.

### What was measured (before: step height 0.40)

| map | up-edges of the navigation | walked at run speed | stopped | staircases (chains of up-edges) | walked up |
|---|---|---|---|---|---|
| Ascent | 2,855 | 2,732 (95.7%) | 123 | 238 | 207 |
| Bind | 5,640 | 5,603 (99.3%) | 37 | 367 | 333 |

Of the 123 Ascent stops: 90 are a **single riser 0.41-0.60 m** (the riser test refuses anything over the step height),
12 are the **A ramp pit clip** (x 36.97..42.98, z -23.55..-25.15: 430 of 491 sampled points inside it have no floor - it
guards a real hole next to the ramp, correct, keep), 11 are ledges over 0.6 m (a jump in the real game too), 8 were the
tool steering, 2 misc. Of the 37 Bind stops: 28 ledges over 0.6 m, 7 risers 0.5-0.6, 2 under 0.41.

Slope: a player walking up a ramp keeps the flat speed. 1.5-2 m climbs measured along the surface: 3.86 m/s on 0-5 deg,
3.92 on 5-15, 3.86 on 15-25, 3.65 on 25-35 (a 5% loss only above 25 deg). No fall-through at a top or bottom edge: 0 dips
over 0.12 m in any of the 605 stair runs, 0.3-1.6% airborne frames.

The cause is the **step height**, not the collision data, the leash, the slope limit or the ground snap: a 0.43 m step is
refused because the search only lifts 0.40 m, and the map's own navigation links that step - the data and the motor
disagree in the 0.40-0.60 band.

### Fix

`C.stepHeight` 0.40 -> **0.45 m**, the Unreal `MaxStepHeight` default (`UCharacterMovementComponent`, 45 cm; walkable
floor angle default 44.76 deg). VALORANT runs on that stack and its own value is not published, so the engine default is
the best sourced number; the movement audit kept 0.40 for lack of a measurement. `server/src/motor.cjs` and
`vendor/valorant-feel.js` stay byte identical (the page runs the vendor copy), and the inline note in `index.html` that
quoted the old value is updated.

| map | up-edges walked | staircases walked up | places with a stop (clusters) |
|---|---|---|---|
| Ascent | 2,732 -> **2,738** | 207 -> **213** | 37 -> **35** |
| Bind | 5,603 -> **5,610** | 333 -> **335** | 18 -> **14** |
| both | 8,335 -> **8,348** | 540 -> **548** | 55 -> **49** |

13 up-edges and 8 staircases now walk where a player had to jump. The new edges on Ascent: a 0.42 m step at
(-11.75, 8.07, -27.25) -> (-11.75, 8.5, -28), a 0.44 m step at (-11, 7.65, -41.5) -> (-11.75, 8.1, -40.75), a 0.2 m
plateau at (16, 10.43, -38.5) -> (16.75, 10.64, -39.25). Three more Ascent edges (0.46-0.50 m kerbs at (-1.25, 7.07, 38),
(7, 7.07, 4.25), (7, 7.07, 8.75)) reach the top on replay but stall ~0.7-1.1 s on the tall side: they are counted in the
edge table, not as fixed. No up-edge that walked before stopped (0 regressions in 8,495 edges).

### Still not walkable, and why

* **Ledges over 0.45 m** (147 up-edges, e.g. the 0.61 m ledges at Bind (-51, 7.45, 8.25) and the 0.5 m kerbs at the A
  ramp foot (7, 7.07, 4.25)): a jump in the real game too. Raising the step height further would let players walk up
  boxes and half-height cover - a gameplay change, not a bug fix.
* **The A ramp pit clip** on Ascent: 12 stops that must stay, the hole is open floor beside the ramp (see section 7 of the
  nav job: Eddie said no to walking near drops).
* **0.6 m and taller risers** on Bind (28): jump ledges.
* The bots' A* climb gate stays at 0.321 m (`index.html`), stricter than the motor, so navigation planning does not change.

### Frame time

`work/perf_stairs.mjs` (motor step() timed on 400 real stair runs, 8 repeats, step height switched in the same process):
Ascent 38.2 / 40.8 us per tick before, 37.3 / 38.1 after; Bind 10.4 / 10.5 before, 10.5 / 10.2 after. The step search does
the same work at either height - the step height is one comparison - so the change is inside the run-to-run noise. No
per-frame work is added: nothing new is queried unless a move is already blocked.

### Test

`work/test_stairs_walk.mjs` pins the game value (0.45), the two identical motor copies, four real stair runs (A heaven
3.62 m, the north walkway ramp 2.0 m, two Bind runs 2.37 and 2.24 m) that must reach the top at run speed with no stuck
tick and no embedded capsule, the 0.43 m step that only walks at 0.45, a 0.61 m ledge that must still need a jump, and
the A ramp pit clip. It fails on the old value: "ascent 0.43 m step by the north tunnel: stuck for 421 ticks on a step
edge" (checked by setting the step height back to 0.40).

## 9. Ground (Eddie: "there are also more than stairs and ramps; ground also has issues")

Tool: `work/ground_audit.mjs`. Under every playable node and four points 0.45 m around it, a downward ray on the visible
mesh and one on the collision mesh, both from just above the floor, with the motor's own floor rule (a face flatter than
63 deg from vertical). Classes: **see-through** (a visible floor with no collision at that height: you fall through it),
**invisible-floor** (collision with nothing visible), **float** (the visible floor is above the collision floor, so the
feet sink into it), **hole** (the navigation has floor and neither mesh does), **nav-off** (a navigation node off the
collision floor). Seams that stop a walking player come from the walk sweep (`work/stairs_audit.mjs`, stops on flat open
ground).

### Measured (14 Dec 2026, after the fix below)

| map | samples | floor faults (clusters) | see-through | float | hole | invisible-floor | nav-off |
|---|---|---|---|---|---|---|---|
| Ascent | 47,785 | 149 | 6 | 135 | 8 | 0 | 0 |
| Bind | 49,955 | 35 | 0 | 34 | 0 | 1 | 0 |

`server/tools/map-collision-patch.mjs` (the existing scan for a visible floor with no collision under it): 0 mismatches in
85,725 Ascent and 88,641 Bind samples, so no place needs a collision floor added.

**Seam stops:** the walk sweep finds 16 (Ascent) and 22 (Bind) stops on flat ground. Every one was traced: all sit beside
map-edge geometry (`standFree` false, a prop or a wall at the boundary), not on a seam between floor slabs. No seam catch.

### Fixed: 3 navigation nodes standing off the floor

Bots, the leash grid and the A* take node heights as the floor, so a node above the floor puts them in the air.

```
ascent  node [-11.75, 9.02, -59.5]  -> [-11.75, 8.07, -59.5]   (0.95 m above the floor)
bind    node [-53.25, 7.56, 21]    -> [-53.25, 6.90, 21]      (0.66 m)
bind    node [-7.5,  7.61, 21.75]  -> [-7.5,  6.93, 21.75]    (0.68 m)
```

nav-off clusters 1 + 2 -> 0. Worlds rebuilt for both maps (the navigation changed). Every other check still passes:
`test_collision_fit.cjs` (29 nav spots), `test_stairs_walk.mjs` (stair runs), `test-map-bounds.js` (0 holes, escapes
contained, 0 perches).

### Not fixed, and why

* **float: 169 places** (135 Ascent, 34 Bind) where the visible paving crests 0.15-0.58 m above the flat collision floor,
  e.g. Ascent (-2.75, 7.06, 12.2), (23.2, 10.55, -29.5), Bind (12, 4.56, 60.75). The player's feet follow the collision
  plane, so on the crest of a paving bump the feet are inside the visible ground. The fix is to rebuild the collision floor
  from the render surface for those patches (the `collision-patch` pipeline copies render triangles in, it does not raise
  existing collision), and that needs a visual check of the result. **Not done: it changes the walkable surface.**
* **see-through: 6 clusters** on Ascent, all on the A ramp pit strip (x 37.4-55.8, z -22.4..-26.2): the visible ramp deck
  over the hole. The A ramp pit clip stops a player there and stays (Eddie: no walking near drops).
* **hole: 8 clusters** on Ascent, all samples 0.45 m off a node at a paving gap (x -1.25..0.25 z 71.8-72.2, 9.2-10.5 z 65,
  16-20.5 z 49, 37.7-42.5 z -24/-25): a gap narrower than the 0.8 m capsule, so a player bridges it; the pit ones are the
  clip again. No player fault found at these points.
* **invisible-floor: 1** on Bind at (18.75, -27.75): collision floor with nothing visible. A 1.5 m wide pocket; the fix is
  the same render-to-collision rebuild. **Not done.**

### Frame time

No engine change in this job: only three navigation node heights. The ground probe and the collision surface are
untouched, so there is no new per-frame work. `work/perf_collision.mjs` (200,000 ground queries, old vs new navigation in
one process): ground 2.1-2.2 us per query and capsule 1.3 us before and after; the small delta between the two halves of
a run is the second-world-in-one-process effect measured in section 8, not the fix.

### Test

`work/test_ground_walk.mjs` runs `groundAudit` itself (no second copy of the logic) at every playable node and pins: every
node on the collision floor (no nav-off), the float and invisible-floor clusters inside the budget above, and the A ramp
pit clip still blocking. A collision or navigation change that makes the ground worse fails here.

## 10. Paving rebuild: tried, measured, not shipped (0 of the 169)

Eddie asked for the collision floor to be raised onto the visible paving. Tool: `work/paving_patch.mjs`. It samples a
0.5 m height field over the playable area, takes the visible floor where it sits 0.12-0.7 m above the collision floor,
tapers back to the old floor over about 1 m (a 30 deg ramp at the worst 0.58 m, so no new edge reaches the 0.45 m step
height), and appends the triangles to `collision-patch.bin`, which `server/build-world.cjs` already appends to the
collision world. The old flat floor stays underneath as a subfloor; no existing triangle is touched, so nothing can open.

Two runs, both reverted:

| run | paving points | triangles | Ascent float | Ascent sink | Ascent nav-off | Bind float | Bind sink |
|---|---|---|---|---|---|---|---|
| before | - | - | 135 | 0 | 0 | 34 | 0 |
| any floor face over 0.45 flat, raise up to 0.7 m | 924 | 1,104 | 126 | **28** | **2** | - | - |
| only flat floor faces over 0.7, raise up to 0.35 m, lowest of five samples | 694 | 144 | 135 | **6** | 0 | 33 | **4** |

**Why it does not work.** The 169 "float" places are not paving slabs sitting above the floor. At those points the
visible surface is a rough rubble/decor face with a normal of 0.25-0.4 (a slope of 66-76 deg), and the game's own floor
rule - the motor's ground probe, `|normal.y| > 0.45` - does not treat such a face as floor. Raising collision to it
therefore adds geometry the floor rule ignores, while the interpolated grid surface between samples lands slightly above
the real paving: that is where the 28 and 6 new **sink** spots and the 2 new **nav-off** nodes come from. Net effect of
both runs: float unchanged, up to 28 places made worse. The rule was "regressions must be 0", so nothing is shipped: the
collision files are back to the committed state (Ascent's 4-triangle pit patch only, Bind none).

The flat, walkable paving already sits at the collision floor height: `tools/map-collision-patch.mjs` (opaque floor,
`|normal.y| > 0.7`, within a step of the node, no collision within 0.3 m) finds **0** mismatches in 85,725 Ascent and
88,641 Bind samples. So the feet are on the floor for every surface the floor rule calls floor; the crests above are decor
the game lets you walk through, as it does in VALORANT.

**Undo / retry one command.** Nothing to undo now. To retry the rebuild (and undo it again):
`WRITE=1 node work/paving_patch.mjs ascent bind && cd server && node build-world.cjs ascent && node build-world.cjs bind`
then `git checkout HEAD -- models/valorant/maps/ascent/collision-patch.bin models/valorant/maps/bind/collision-patch.bin`
(bind has no patch file: `rm -f models/valorant/maps/bind/collision-patch.bin`) and rebuild both worlds.

**The 8 paving gaps** (x -1.25..0.25 z 71.8-72.2, 9.2-10.5 z 65, 16-20.5 z 49, 37.7-42.5 z -24/-25): every one is a
sample 0.45 m off a node, and that node has floor (`work/test_ground_walk.mjs` measures 0 holes at the node points). The
gap is narrower than the 0.8 m capsule, so the player bridges it: **hidden by the paving, left as it is.** Two of them are
in the A ramp pit strip, where the clip already stops a player.

**The Bind invisible floor** at (18.75, -27.75) is not fixed: its visible floor is 10.55, the navigation floor 10.0 (the
probe's node fallback) and there is no collision in 20 m below. The pocket path of the tool needs three flat samples of
five and got fewer there, and raising it to 10.55 is a 0.55 m step at its rim - the same rebuild that overshoots
elsewhere. It stays counted in `work/test_ground_walk.mjs` (budget 1).

**Frame time:** not re-measured on the patched state, because it was reverted. The patch added 144 triangles (6 KB) to a
1.7 M triangle world - no per-frame change is possible from that; the shipped state is byte-identical to the measurement
in section 9 (ground 2.1-2.2 us and capsule 1.3 us per query).

## 11. The Bind invisible floor, and whether the rubble touches a walk

### 11a. Bind (18.75, -27.75): no invisible floor. Measured, no data change

`work/invisible_floor_probe.mjs` and `work/fix_invisible_floor_bind.mjs` took the collision and visible triangles in the
band y 7.0-8.3 within 1.6 m: **1,655 collision triangles, and every one has visible geometry within 0.12 m of its
centroid (0 with nothing visible)**. At the point itself the flat collision face at y 7.60 sits **0.00 m** from the
visible mesh: it is the top of the solar-panel kit (`ModernTech_7_M3_SolarPanelKitD_MI`), whose visible face there is the
slanted panel (|normal.y| 0.14). The player stands on a visible frame, not on air.

The audit had called it invisible because it only looked for a visible *floor* face (|normal.y| > 0.2) within +-0.6 m,
and the nearest visible floor is 1.26 m lower. `work/ground_audit.mjs` now checks for visible geometry at all before it
calls a collision face invisible (and `work/test_ground_walk.mjs` asserts the 0.00 m distance at this point, so it cannot
silently become an invisible surface). Bind invisible-floor clusters: **1 -> 0**. No triangle was removed: there was
nothing stray to remove, and removing the panel top would only drop the player into the panel array.

### 11b. The 169 rubble spots: do they slow or stop a walk?

`work/decor_walk.mjs`: every rubble (float) spot and a 200-point flat-paving control, walked 1.4 s at rifle run speed in
8 directions with the shared motor.

| map | set | spots | walks | avg distance | avg speed | walks stopped |
|---|---|---|---|---|---|---|
| Ascent | rubble (the float spots) | 736 samples | 5,888 | 4.17 m | **2.98 m/s** | 766 (13.0%) |
| Ascent | flat paving control | 200 | 1,600 | 4.42 m | **3.16 m/s** | 253 (15.8%) |
| Bind | rubble | 51 samples | 408 | 2.62 m | **1.87 m/s** | 224 (55%) |
| Bind | flat paving control | 200 | 1,600 | 5.89 m | **4.21 m/s** | 18 (1.1%) |

Ascent: the rubble walks like flat paving - 0.18 m/s slower on average and a **lower** stop rate than the control (13.0%
against 15.8%): no spot needs a fix.

Bind: the 51 rubble samples sit at the map edge (x -53..-63, z 20, 60, -69) where props and boundary geometry stop a
player. The collision mesh has no rubble in it at all (the floor there is the flat walkable surface the audit measured,
and the rubble is a render-only surface with normal 0.25-0.4 that the floor rule ignores), so rubble cannot change the
walk physics; the stops are the boundary geometry that also stops a walk next to those points. No fix applied.

**Tests:** `test_ground_walk.mjs` (budgets now float 154 / 4, invisible-floor 0 / 0, plus the panel check),
`test_stairs_walk.mjs` and `test_collision_fit.cjs` all pass. No collision, navigation or engine file changed, so the
world bundles are unchanged and no rebuild is needed. Frame time unchanged from section 9 (ground 2.1-2.2 us, capsule
1.3 us per query).

## 12. The other nine maps: abyss, breeze, fracture, haven, icebox, lotus, pearl, split, sunset

Same three scans, same tools, same rules as sections 3, 8 and 9, one map at a time (the map data is 7 GB, so each map's
files were fetched from raw.githubusercontent.com, measured, and deleted). Nothing in the movement, the abilities or the
animation code changed: the step height is still 0.45 m, the leash rule is untouched, and no collision `.bin` was edited
or rebuilt. The only data change is navigation nodes, plus one node height on Icebox.

| map | dead wall strips (leash stops with open floor, no node within 0.6 m) | nodes added | ground faults (clusters) | fixed | stairs: up-edges that walk at 0.40 -> 0.45 | shipped |
|---|---|---|---|---|---|---|
| abyss | 11 -> **7** | 2 | 228 (float 171, hole 47, nav-off 7, see-through 3) | 0 | 2,869 -> 2,873 | yes |
| breeze | 39 -> 45 (round 1), 41 (round 2) | 0 | 170 (float 158, see-through 10, hole 1, nav-off 1) | 0 | 6,815 -> 6,815 (13 edges) | **no** |
| fracture | 21 -> **18** | 5 | 143 (float 125, invisible-floor 6, hole 8, sink 2, see-through 2) | 0 | 2 walk only at 0.45 | yes |
| haven | 8 -> 18 (round 1), 11 (round 2) | 0 | 29 (float 21, see-through 8) | 0 | 2 walk only at 0.45 | **no** |
| icebox | 23 -> 21 -> **14** | 22 | 20 -> 18 (float 14 -> 12, nav-off 4, hole 2) | 1 node | 10 walk only at 0.45 | yes |
| lotus | 15 -> 12 -> **10** | 7 | 114 (float 102, see-through 10, invisible-floor 1, nav-off 1) | 0 | 9 walk only at 0.45 | yes |
| pearl | 23 -> **16** (round 2: 18) | 14 | 120 (float 118, nav-off 2) | 0 | 3 walk only at 0.45 | yes |
| split | 11 -> 8 -> **5** | 14 | 17 (float 16, see-through 1) | 0 | 2 walk only at 0.45 | yes |
| sunset | 10 -> 6 -> **5** | 9 | 75 -> 76 (float 67 -> 68, see-through 8) | 0 | 2 walk only at 0.45 | yes |

### Why two maps are not shipped

Breeze and Haven got the same node fill and it made the leash **worse**, so nothing was committed for them (Eddie's rule:
a fix that adds a regression does not ship).

* Breeze: 39 invisible stops before; round 1 added 28 nodes and the count went to 45, round 2 to 41. The strips are wider
  than one node, so the fill moves the boundary outward instead of removing it: 30 old stops disappear and 36 new ones
  appear 1.5-2 m further in.
* Haven: 8 before; round 1 (7 nodes) 18, round 2 (15 more) 11. Same cause.

Both need a different change (the leash rule itself, which belongs with the movement owner), not more nodes.

### Ground: what was fixed and what was left

One node was snapped onto the collision floor (Icebox, [-69.75,4.80,1.25]). Every other candidate was refused by
`work/nav_snap.mjs`, which only snaps when the capsule fits at the new height, the floor ring passes (no drop) and the
floor you SEE is at the collision floor:

* **visible paving over a slanted collision face** (|normal.y| 0.16): the node height is what holds the player on the
  visible floor, so a snap sinks the feet 0.2-0.3 m. Abyss 7 clusters, fracture 12 nodes, icebox 3, lotus 2, pearl 1,
  split 7, sunset 11.
* **more than 1 m up**: a prop top, a rope-room floor (Split has `ROPES.split`) or a visible ledge with no collision under
  it (abyss [-36.25,11.78,12.75], floor 4.0). Needs collision data, which stays unedited.
* **capsule blocked at the floor**: the node stands over a riser or a wall, so the floor under it is not standable.
* **float / see-through / invisible-floor / hole clusters**: the paving-crest, fall-through and missing-collision classes
  section 10 measured on Ascent and Bind. The paving rebuild was tried there and reverted (it made 28 places worse), so it
  is not retried here.

### Stairs

The 0.45 m step height (section 8) is a code change and already applies to all nine maps: it is what turns the "walk only
at 0.45" column above into walking steps. The failed up-edges that remain are risers over 0.45 m (a jump in the real game,
kept) and the slanted-kerb class: a navigation node on a kerb whose collision top is slanted, where the walk ends level
with its start 0.06-0.87 m from the top node. No navigation change fixes that class without collision data.

### Frame cost

No collision triangle, draw call or per-frame code changed on any of the nine maps; the only change is navigation data
read once when the world loads. `work/perf_collision.mjs`, 100,000 capsule and 100,000 ground queries per map, before and
after (the second world measured in one process is the slow one, section 5):

| map | capsule us/query | ground us/query | nodes |
|---|---|---|---|
| abyss | 1.00 -> 1.25 | 1.56 -> 1.52 | 10,272 -> 10,274 |
| fracture | 1.04 -> 1.23 | 1.86 -> 1.96 | 10,460 -> 10,465 |
| icebox | 1.48 -> 1.69 | 3.16 -> 3.04 | 16,854 -> 16,876 |
| lotus | 1.69 -> 1.44 | 1.52 -> 1.97 | 9,421 -> 9,428 |
| pearl | 1.14 -> 1.99 | 2.42 -> 2.33 | 14,215 -> 14,229 |
| split | 1.77 -> 2.00 | 2.54 -> 2.71 | 11,725 -> 11,739 |
| sunset | 1.20 -> 1.29 | 1.71 -> 1.77 | 11,890 -> 11,899 |

### Test

`work/test_nine_maps.mjs` runs the same gates as the Ascent and Bind tests on all nine maps, with the measured state in
`work/validation/nine-maps.json` (written by `work/nine_maps_report.mjs`): the added nodes are present, valid, linked both
ways and inside the playable component; with the worlds built, the capsule fits at each one, the floor is there and the
leash accepts the move; the leash sweep and the up-edge walk stay inside the measured budget; and, when the map's render
data is present, the ground audit stays inside its budget per class.

```
node work/nine_maps_report.mjs                 # rewrite the budgets from the audit JSON
node work/test_nine_maps.mjs                   # nav checks only
node work/test_nine_maps.mjs --worlds          # + the walks (cd server && node build-world.cjs <map>)
```
