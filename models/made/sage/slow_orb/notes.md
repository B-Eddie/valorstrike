# Sage - Slow Orb (Q)

## The real ability
- Key: Q (Basic). Sage throws a small glowing orb; where it lands it becomes a slow field for about 7 s. Players inside are slowed and make noise.
- Look: the thrown orb is a small (about 0.3-0.4 m) turquoise sphere with a bright mint rim, a darker blue-teal swirl core and a small glowing ring floating just above it.
- On landing the orb becomes an irregular patch of turquoise crystal shards (about 4-5 m across), like a field of flat frozen petals with brighter crystal chips and small shards floating just above it. Colour is vivid turquoise / mint (#00e6ce, #4bffe8) with dark gaps between the shards.

## What I built
- `slow_orb.glb`, 2476 tris, 0.54 MB. Origin at ground centre; the patch is about 4.9 m across (radius ~2.45 m), and the orb hovers at y = 1.0.
- Field: an irregular triangulated disc (44 radius steps, jittered rim) with a canvas texture (turquoise radial gradient, swirl arcs, crack lines, bubbles) on an unlit `MeshBasicMaterial` so the colour stays vivid.
- 58 flat octahedron crystal shards lying on the patch, 22 small floating shards, 26 tiny sparks.
- Orb: 0.35 m icosahedron sphere with a teal swirl canvas texture, bright inner core, two tilted halo rings and the small ring above it.

## What still looks off
- In game the orb and the field are two separate states. This single GLB shows both together (field on the ground + the orb hovering above it) so the model reads as "Slow Orb" in one picture. Split them or hide `orb` if only the field is wanted (the orb is grouped under the node `orb`, its core is `field`).
- The real field is made of overlapping flat shard/petal shapes with darker holes; mine is a continuous glowing disc with shards on top.
- My patch is rounder and more symmetric than the real irregular spill; the real one has sharper, more fragmented edges.
- The orb in the real showcase has one clear bright rim ring; mine has three rings, which is a bit busy.

## Refs used (in `refs/`)
- `Slow_Orb_Image.png` (wiki ability page image, used on the left of preview.png)
- `Slow_Orb_icon.png`, `Sage_Artwork.jpg`
- `Slow_Orb_Showcase.mp4` frames: 0.88 s (orb in hands), 1.56 s (orb + halo), 4.29 s, 4.97 s, 5.66 s, 7.02 s (field on ground)
- `showcase_contact_sheet.jpg` (16 frames), `showcase_info.json`
