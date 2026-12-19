# Harbor - Cove (Q)

## The real ability
- Key: Q (purchasable basic). Harbor throws a sphere of water; on landing it grows into a water dome that blocks vision for about 15 s. Alt fire throws a shorter-range sphere that is less durable (starts closing sooner).
- Look: a smooth half-sphere dome about 4.5 m across and 2.2 m tall. At full size it is teal-blue water with cream/gold spiral bands wrapping up the sides like a carved shell, a bright cream base ring and a small gold crown/swirl on top. While it closes it shows gold/cream swirl stripes on a teal sphere.
- Colour: deep blue (#0c4878) at the base, teal (#1278a6-#2fb0c6) mid, light aqua (#63d6dc) on top; cream bands (#faf0d6) with gold shadow (#d6ac60).

## What I built
- `cove.glb`, 6504 tris, 0.27 MB, origin at ground centre, dome radius 2.0, spans X/Z -2.1..2.1, Y 0..2.2.
- Hemisphere with a canvas texture (teal gradient, soft water patches, six tapered cream/gold bezier swirl bands with curl hooks, two wavy ring lines).
- Real geometry on top of the texture: six pairs of cream+gold spiral ridge tubes running up the dome, a gold crown disc with a spiral tube and bright bead, a cream torus foam ring at the base with a scalloped collar ribbon, and nine small sparkle octahedra floating near the surface.

## What still looks off
- The real dome is glossy and slightly see-through with moving swirls; mine is opaque and matte-looking (unlit basic material), and the painted bands do not line up exactly with the ridge tubes.
- The real swirl pattern is one continuous flowing spiral like a nautilus; mine is six separate bands.
- The growth animation (small thrown sphere that unfolds into the dome, then dissolves at the end) is not modelled; this is the full open dome.
- The base rim in the real ability sits flush in the ground with a low foam splash; mine has a visible cream ring.

## Refs used (in `refs/`)
- `wiki_Cove_Image.jpg` (wiki ability image, left of preview.png)
- `wiki_Cove.png`, `wiki_Cove_Activation.jpg`, `wiki_Cove_Equip.jpg`, `wiki_Harbor_Artwork_Full.jpg`
- `showcase_t0.5s.jpg`, `showcase_t2.0s.jpg`, `showcase_t6.0s.jpg` (used in preview.png), `showcase_t9.0s.jpg`, `showcase_t14.0s.jpg` from `Cove_Showcase.mp4`
