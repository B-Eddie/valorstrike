# Yoru - Gatecrash (E)

## The real ability
- Key: E (Signature). Yoru sends a rift tether to a point (or into a wall); pressing E again from anywhere teleports him to that point (wall tether opens the portal on the other side). One charge, 35 s cooldown.
- Look: a bright cyan-blue rift ring with a swirling portal inside it, a dark blue pool of cracks on the ground below it, broken energy arcs around the ring, blue onibi flames at the base and blue sparks. The placed tether beacon in the world is a small glowing blue eye/marker with a blue crack pool under it; the portal itself is a blue ring with a spiral vortex.
- Colour: electric blue (#1f7dff, #2f9cff) with pale cyan highlights (#8fd0ff).

## What I built
- `gatecrash.glb`, 4558 tris, 0.72 MB, origin at ground centre, about 2.1 m wide and 2.1 m tall.
- Upright rift ring: main torus (r 0.70, tube 0.068, deep blue emissive), thin outer ring, 4 broken arc shards around it.
- Portal disc inside the ring: unlit canvas spiral-vortex texture (white-cyan core, blue arms, sparkles), plus 3 counter-rotating swirl arcs in front.
- Ground pool: unlit disc with radial blue cracks and spiral wisps, a glowing ground ring, 7 blue flame cones at the base, 18 floating sparks.

## What still looks off
- In game the placed object is the small tether marker (a blue eye on a dark blue pool) and the ring portal only appears when Yoru teleports. This GLB combines the portal ring standing on the ground pool, so the marker state alone is not represented.
- The real portal has a richer swirling, partially transparent interior with moving onibi shapes; mine is a flat texture disc with 3 arcs.
- The real ring is slightly irregular and hand-drawn-looking; mine is a clean torus.
- The blue "mask/flame" burst around Yoru's hands at cast time is not in the model.

## Refs used (in `refs/`)
- `Gatecrash_Image.png` (wiki ability page image, shows the tether marker on the ground)
- `Gatecrash_icon.png`, `Yoru_Artwork.jpg`
- `Gatecrash_Showcase.mp4` frames: 1.00 s (hands + rift ring - used on the left of preview.png), 1.79 s, 3.38 s (ring marker in the distance), 6.56 s, 7.36 s (blue cracks on floor), 8.15 s
- `showcase_contact_sheet.jpg` (16 frames), `showcase_info.json`
