# Harbor - Cascade (C)

## The real ability
- Key: C (purchasable basic, 1 charge). Harbor sends a wave of water rolling forward along the ground; the wave blocks vision and slows enemies that step through it, and stops at walls or at its max distance.
- Look: a tall wall of teal water about 3.5 m wide and 3.2 m tall, front face slightly bulged, with bright cyan caustic veins, thin gold/amber swirl curls floating on the face, a ragged white foam crest on top, and white sea foam along the base. The top edge is uneven and the sides lean a little.
- Colour: deep teal (#063a5c) at the base, teal-cyan (#0f92ad-#22c3cf) in the middle, bright aqua (#7ff0ea) at the crest; gold curls (#f2c35c), white foam (#f2ffff).

## What I built
- `cascade.glb`, 3788 tris, 0.21 MB, origin at ground centre, wall spans X -1.8..1.8, Y 0..3.3, faces +Z.
- One curved grid sheet (28 x 16) with a canvas water texture (vertical teal gradient, caustic blotches, flow streaks); top edge lowered at the corners, slight bulge and forward lean at the top.
- White foam crest ribbon with a scalloped profile and foam blobs along the top, a foam band and blobs along the base.
- Six gold spiral curls (tubes) on the face with bright tip beads; 29 meshes total.

## What still looks off
- The real wall is more translucent and has big soft caustic veins that glow; mine is an opaque textured sheet with painted streaks, so it reads flatter.
- The gold curls on the real wall are thin, elegant and loop across the whole face; mine are six separate spirals, more regular.
- The real foam is a thick 3D froth with breaking fingers on the top-left and bottom; mine is a thin ribbon plus small blobs.
- The wave animation (rolling forward, thinning, splashing at the end) is not modelled; this is the standing wall only.

## Refs used (in `refs/`)
- `wiki_Cascade_Image.jpg` (wiki ability image, left of preview.png)
- `wiki_Cascade.png`, `wiki_Cascade_Cast.jpg`, `wiki_Cascade_Equip.jpg`, `wiki_Harbor_Artwork_Full.jpg`
- `showcase_t0.5s.jpg`, `showcase_t2.0s.jpg`, `showcase_t4.5s.jpg` (used in preview.png), `showcase_t6.5s.jpg`, `showcase_t8.0s.jpg` from `Cascade_Showcase.mp4`
