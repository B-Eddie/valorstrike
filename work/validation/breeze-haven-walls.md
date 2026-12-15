# Breeze and Haven: invisible stops (14 Dec 2026)

The earlier pass added navigation nodes along the walls and shipped it on 7 maps. On Breeze and Haven the same fill
made the count worse, and nothing was committed for those two maps. This pass measured both maps, found what refuses
the move on each, tried the data fix, and did not ship it. This file is the record.

Tools: `work/leash_sweep.mjs` (the invisible-stop count and the up-edge walk, the gate of `work/test_nine_maps.mjs`),
`work/leash_spots.mjs` (the walk test), `work/nav_snap.mjs`, `work/perf_collision.mjs`, and two new ones:
`work/nav_wall_probe.mjs` (replays the walk with the shared motor and records which rule refused the move) and
`work/nav_strip_fill.mjs` (the data fix that was tried).

Method: one map at a time. `git clone --depth 1 --filter=blob:none --sparse`, sparse checkout, then fetch that map's
`collision.bin`, `collision-exclude.bin`, `collision-patch.bin`, `navigation.json`, `map.json`, `plants.json`,
`scene.gltf` and `geometry-*.bin` from raw.githubusercontent.com, `cd server && node build-world.cjs <map>`, copy
`map.json navigation.json plants.json` into `server/worlds/<map>/`, measure, then delete the map's files.

## Before (the committed data)

| metric | Breeze | Haven |
| --- | --- | --- |
| invisible stops, `leash_sweep` stride 4 (the gate) | 75 (budget 75) | 17 (budget 17) |
| invisible stops, stride 8 | 41 | 11 |
| invisible stops, stride 16 | 21 | 4 |
| walk test `leash_spots`: stops / clusters | 210 / 148 | 73 / 62 |
| up-edges a running player cannot walk | 9 of 6492 | 0 of 2011 |
| capsule query | 1.29 us | 1.23 us |
| ground query | 1.85 us | 2.38 us |

(100000 queries each, `work/perf_collision.mjs <map> 100000`.) 1 us = 0.001 ms.

The earlier pass's numbers (Breeze 39 / 45 / 41, Haven 8 / 18 / 11) are the stride 8 sweep after each round of its
fill. The committed data measures 41 and 11 today, so those two are the numbers a fill has to beat.

## What refused each stop (`work/nav_wall_probe.mjs <map> --test walk`)

The walk of `leash_spots` is replayed with the shared motor, and every world call is recorded. The motor's `moveAxis`
asks the leash first and the capsule second, so the first refusal names the cause.

| kind | Breeze | Haven | what it is |
| --- | --- | --- | --- |
| leash-gap | 39 | 0 | the leash refused: no node inside its 1.5 m radius at that point |
| leash-band | 1 | 2 | a node inside the radius but out of the height band (on a wall top 7 m above) |
| leash-rim | 1 | 0 | a node inside the radius on a floor more than 1 m away |
| wall | 73 | 28 | the capsule was refused and a visible surface is within the capsule radius (0.38-0.49 m of the axis) |
| slide | 65 | 34 | the walk slid along geometry and made no headway in the asked direction |
| invisible-collision | 25 | 6 | the capsule was refused 0.15-0.4 m before the nearest visible surface |
| slanted | 6 | 3 | the floor under the stop has a normal under 0.85 (a ramp or a kerb face) |
| total stops | 210 | 73 | |

## The four tests, one at a time (`--test floor | prop | leash | offset`)

1. **Floor lower or higher than the nav floor (a kerb or a slanted face).** Breeze: at the worst clusters the motor's
   floor, the collision floor and the visible floor are the same to 5 mm, and the ground 0.25-1.0 m ahead is flat
   (0.00 m rise) at 10 of 12; the other 2 are a 2.8 m drop and a 0.4 m step. Haven: identical floors at 8 of 8 and a
   flat ground ahead at 7 of 8. Only 6 stops (Breeze) and 3 (Haven) sit on a slanted face, and the replay found no
   stop where the ground rises over the 0.45 m step height. **Not the cause.**
2. **A prop, jamb or decor collider in the walk line.** The capsule test at 0.15-0.75 m ahead, at the motor's full
   height (0.02-1.78 m) and at the harness's (0.42-1.38 m), and collision-vs-visible rays at 0.35 and 1.0 m: the
   collision hit equals the visible hit (gap 0.00 m) at every cluster on both maps. So no collider stands where nothing
   is drawn. The 73 + 28 "wall" stops are the capsule touching a surface that is drawn. **Not the cause** (25 Breeze /
   6 Haven stops are refused 0.15-0.4 m before the drawn surface, which is a collision offset, not a prop).
3. **The leash or the node radius reaches past the wall.** It is the other way round: the leash stops the player
   *short* of the floor. 39 Breeze stops are refused with the nearest node exactly 1.50-1.52 m away, the capsule free
   0.5 m on and the floor flat: the nav's last row is about 3 m from the wall, so the player is stopped 1.2 m before a
   wall he can see (`-25.25, 6.01, -1` toward -x: node 1.50 m, wall 1.61 m). Haven has **no** such stop. The leash is the refusing rule at 2 of
   Haven's 73 stops, and both are a node on a wall top 7.2 m above the feet (out of the height band), which is a wall
   the player cannot walk into. **Breeze: the cause of 39 of 210 stops. Haven: not the cause of any strip.**
4. **The wall collider is offset from the wall you see.** Collision minus visible distance at 0.10 / 0.40 / 1.00 /
   1.60 m, on three lines 0.25 m apart: 0.00 m at every sample on Haven, and 0.00 m on Breeze except one point where
   the collision is missing under a drawn surface (a see-through, the opposite of an invisible wall). The capsule
   clearance and the distance to the nearest drawn surface agree within 0.1 m at 70 of the 104 stopped points (within
   0.25 m at 83). **Not the
   cause.**

## Why the counted stops are not all invisible walls

`leash_sweep` calls a stop invisible when the walk stops before 1.8 m, the capsule fits 0.5 m on (radius 0.38 m,
0.42-1.38 m above the feet) and the nearest node is over 0.6 m away. The motor's capsule is radius 0.4 m from 0.02 to
1.78 m. A player who walks into a wall corner, or slides along a wall, stops with a drawn surface 0.4 m from his axis;
the point 0.5 m ahead is past the corner and free, so the sweep calls it an invisible stop. 73 + 65 of Breeze's 210
stops and 28 + 34 of Haven's 73 are this pattern. The maps are not missing a wall there.

## The trial fix, and why it did not ship

`work/nav_strip_fill.mjs` scans the floor next to the footprint on a 0.5 m grid and adds a row of nodes every 0.7 m
where the leash cannot reach the floor, with the safety rules of `work/nav_fill_spots.mjs` (capsule fits, headroom, the
floor within 0.65 m of the nearest playable node, a flat 0.35 m ring so no node sits at a drop, a walkable line to the
nearest node, links both ways, and an unlinked node dropped). Breeze, one round:

- nodes 14790 -> 15190 (400 added, 45 dropped because they could not join the playable component), playable 11675 -> 12024.
- invisible stops, the same 2919 walk starts as before the change: **75 -> 32** (stops 210 -> 171). The strips are gone.
- walk test `leash_spots`: 210 -> 202 stops.
- up-edges: 9 of 6894 (9 of 6492 before), so no new up-edge fails.
- invisible stops as the gate measures it, stride 4: **75 -> 81**; stride 8: 41 -> 40; stride 16: 21 -> 15.

The gate number rises because the sweep takes every 4th node of the playable component as a walk start: adding nodes
re-samples the whole set (23352 -> 24048 walks, and most of them are different walks), and each new start inside the
filled strip walks to the next footprint edge and stops there with floor ahead. The earlier pass's wobble (39, 45, 41)
is the same effect. With the starts held still (`work/nav_wall_probe.mjs`-style A/B, same 2919 starts) the fill removes
43 of the 75.

A change that raises the number the repository gates on does not ship, so the Breeze navigation is unchanged. A second round was tried to push the gate number down: it could not join 232 of its
nodes to the playable component, so the trial stopped there.

Haven has nothing to fill: 0 leash-gap stops, and the leash is never the refusing rule. Its 17 invisible stops are the
walk meeting drawn geometry (28 wall, 34 slide, 6 collision 0.15-0.4 m proud, 3 slanted, 2 band). No change was made.

## What would fix it

- **Breeze, the 39 leash strips:** the fill above, shipped together with a gate that does not re-sample its walk starts
  (`leash_sweep` on a fixed start list, or a count per stop location instead of per walk). Both are `work/` changes,
  not `navigation.json`, so this pass did not make them.
- **Both maps, the counted walls:** nothing is wrong with the map at those stops. The count is the 0.5 m look-ahead and
  the smaller stand probe of `leash_sweep` / `leash_spots`, which reports a wall corner and a wall slide as an
  invisible stop.
- **No collision or capsule change is needed:** collision and the visible mesh agree within 0.1 m at these stops, and
  the step height was not touched.
