# Breeze and Haven: invisible stops (14 Dec 2026, shipped)

The earlier pass added navigation nodes along the walls and shipped it on 7 maps. On Breeze and Haven the same fill made
the count worse, and nothing was committed for those two maps. This pass found the cause on each map, fixed the gate so
the number cannot move under the change, and shipped the Breeze fix.

Tools: `work/leash_sweep.mjs` (the invisible-stop count and the up-edge walk), `work/leash_spots.mjs` (the walk test),
`work/nav_snap.mjs`, `work/perf_collision.mjs`, `work/test_nine_maps.mjs` (the gate), and three new ones:
`work/nav_wall_probe.mjs` (replays the walk with the shared motor and records which rule refused the move),
`work/nav_strip_fill.mjs` (the fill), `work/make_walk_starts.mjs` (writes the fixed walk starts).

## The gate: a fixed list of walk starts

The invisible-stop count walked every 4th node of the playable component. Adding nodes re-samples the whole set (the
component order changes), so most walks become different walks and the number jumps even for an improvement: on Breeze
the fill took the same walks from 75 invisible stops to 32, and the re-sampled count from 75 to 81. That is why the
earlier pass saw 39, then 45, then 41 and could not tell what helped.

`work/nav-walk-starts.json` is now the list the gate walks from: the largest valid component of each of the 11 maps'
`navigation.json` in the state of 14 Dec 2026, every 4th node, written as positions (24,949 starts; Breeze 2,919,
Haven 2,041). Positions do not depend on node indices, so the same walks are replayed before and after any navigation
change. `work/make_walk_starts.mjs` writes the file; `work/leash_sweep.mjs` takes the list as `starts`;
`work/test_nine_maps.mjs` gates on that number and prints the old every-4th-node number next to it, labelled
"reference only", so nothing is hidden. The up-edge check, the capsule and ground cost and the ground audit are
unchanged. The budgets in `work/validation/nine-maps.json` are the same measure, so they still hold; Breeze's budget is
tightened from 75 to 33 to lock the gain in.

## Numbers, on the fixed start list

| metric | Breeze before | Breeze after | Haven before | Haven after |
| --- | --- | --- | --- | --- |
| invisible stops, fixed start list (the gate) | 75 | **33** | 17 | 17 |
| invisible stops, every-4th-node sampling (reference) | 75 | 62 | 17 | 17 |
| fixed walks | 23,352 | 23,352 | 16,328 | 16,328 |
| up-edges a running player cannot walk | 9 of 6,492 | 9 of 7,149 | 0 of 2,011 | 0 of 2,011 |
| capsule query / ground query | 2.29 / 3.26 us | 1.71 / 2.42 us | 1.23 / 2.38 us | 1.23 / 2.38 us |
| navigation nodes | 14,790 | 15,134 | 11,729 | 11,729 |

(100,000 queries each, `work/perf_collision.mjs <map> 100000`; 1 us = 0.001 ms. The collision mesh is unchanged and no
per-frame code changed, so the query cost is the same work on the same triangles; the second run is faster, which is
run-to-run noise, not a speedup.)

## The cause on each map

- **Breeze: the nav's last row sits about 3 m from the wall.** The playable leash refuses a horizontal move that ends
  more than 1.5 m from a navigation node, so the player is stopped 1.2 m before a wall he can see, with the capsule free
  0.5 m on and the floor flat. 39 of the 210 stops of the walk test were this: the nearest node exactly 1.50-1.52 m
  away. Example `-25.25, 6.01, -1` toward -x: node 1.50 m, wall 1.61 m.
- **Haven: no strip.** 0 leash-gap stops. The leash refuses at 2 of its 73 stops, and both are a node on a wall top
  7.2 m above the feet (out of the height band), which is a wall the player cannot walk into. Collision and the visible
  mesh agree to 0.00 m at 4 heights on 3 lines. Nothing to fix, so nothing was changed.

The other stops on both maps are the walk meeting drawn geometry: a stop at a wall corner or a slide along a wall
leaves the capsule 0.4 m from a drawn surface while the point 0.5 m ahead is past the corner and free, so the sweep
counts it. The maps are not missing a wall there.

## The four tests, one at a time (`work/nav_wall_probe.mjs --test floor | prop | leash | offset`)

1. **Floor lower or higher than the nav floor (a kerb or a slanted face).** The motor's floor, the collision floor and
   the visible floor are the same to 5 mm at the worst clusters on both maps, and the ground 0.25-1.0 m ahead is flat at
   10 of 12 (Breeze) and 7 of 8 (Haven). 6 Breeze and 3 Haven stops sit on a slanted face, and no stop has a rise over
   the 0.45 m step height. Not the cause.
2. **A prop, jamb or decor collider in the walk line.** The collision hit equals the visible hit (gap 0.00 m) at every
   cluster on both maps, at 0.35 and 1.0 m. No collider stands where nothing is drawn. Not the cause.
3. **The leash or the node radius reaches past the wall.** It is the other way round: the leash stops the player short
   of the floor. Breeze: 39 stops, the cause above. Haven: not the cause.
4. **The wall collider is offset from the wall you see.** Collision minus visible distance at 0.10 / 0.40 / 1.00 / 1.60 m
   on three lines 0.25 m apart: 0.00 m at every sample on Haven, and 0.00 m on Breeze except one point where the
   collision is missing under a drawn surface (a see-through, the opposite of an invisible wall). Not the cause.

## The fix (Breeze only)

`work/nav_strip_fill.mjs` scans the floor next to the footprint on a 0.5 m grid and adds a row of nodes every 0.7 m
where the leash cannot reach the floor, so the nav reaches the wall. One round: 14,790 -> 15,134 nodes (334 added, 3
dropped because they could not join the playable component), playable 11,675 -> 12,009.

Every added node was checked after the write (`work/nav_strip_fill.mjs` applies the same rules, this is the audit):

| check | failures |
| --- | --- |
| player capsule (r 0.4, 0.02-1.78 m) blocked at the node (inside a wall) | 0 of 334 |
| node not on a real collision floor face (within 0.05 m) | 0 of 334 |
| node not on the visible floor (within 0.15 m, `work/nav_snap.mjs` rule) | 0 of 334 |
| floor ring at 0.35 m fails (a drop: a node could let a player fall off) | 0 of 334 |
| node unlinked, or outside the playable component | 0 of 334 |

The fill links a strip node up to 2.9 m, not the usual 1.2 m, because a strip node is over 1.5 m from the nearest old
node by definition (any point closer is already on the footprint). Each such link is walked by the shared motor at run
speed before it is added, so no link is a step a player cannot walk: the up-edge count stays at 9 failures.

## What a player still notices

The strips along the walls on Breeze are gone: he can walk up to the wall instead of stopping 1.2 m short of it. The 33
stops that remain on the fixed list are the walk meeting a wall at a corner or sliding along it, which is the wall doing
its job. On Haven nothing changed, because there was nothing to change.

## Known, not touched

`work/test_nine_maps.mjs` fails its navigation check on main for fracture (2), icebox (1), lotus (3) and pearl (1): fix
nodes listed in `work/validation/nine-maps.json` that are outside the playable component of those maps' committed
`navigation.json`. That is older than this pass and not part of it; Breeze and Haven pass every check.
