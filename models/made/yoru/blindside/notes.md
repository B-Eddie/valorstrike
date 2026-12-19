# Yoru - Blindside (Q)

## The real ability
- Key: Q (Basic, 2 charges). Yoru throws a small flare orb that flashes after a moment and blinds players who look at it.
- Look: a small (about 0.25-0.35 m) dark indigo-violet sphere wrapped in bright electric-blue swirl cracks, with a white-blue core glowing through the gaps and thin blue swirl ribbons around it. On the flash it bursts into a bright cyan-white light. In the game it has a blue flash trail.
- Colour: deep indigo (#0a0640), electric blue (#3f9dff), white-blue core.

## What I built
- `blindside.glb`, 2464 tris, 0.28 MB, centred on the origin (about 0.45 m across the orb, 0.85 m with ribbons and bloom).
- 0.2 m icosahedron shell with a canvas texture: indigo base, mottled violet patches, glowing wavy electric-blue swirl cracks with bright white centres, bright energy spots. Same texture as colour and emissive map.
- White-blue emissive core sphere inside (seen through the shell), an inner "eye" torus around the core, 3 swirl ribbons (partial tori) wrapped around the orb, a faint additive-style bloom sphere, and 9 small trailing sparks.

## What still looks off
- The real orb is a tighter swirl of jagged blue flame lines (more like a spiral galaxy of crackling energy); mine has a smooth wavy-line texture, so it reads softer.
- The real flash burst (big cyan-white screen flash + ring) is a separate effect and is not in the model.
- Ribbons in the real effect wrap tighter to the sphere; mine stick out a bit.
- My orb is slightly larger than the real thrown orb so it reads at model-viewer distance.

## Refs used (in `refs/`)
- `Blindside_Image.png` (wiki ability page image, used on the left of preview.png)
- `Blindside_icon.png`, `Yoru_Artwork.jpg`
- `Blindside_Showcase.mp4` frames: 0.20 s (orb glow in hand), 0.47 s, 0.74 s, 1.01 s, 2.08 s, 3.42 s
- `showcase_contact_sheet.jpg` (16 frames), `showcase_info.json`
