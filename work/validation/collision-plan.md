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
