# Harbor - High Tide (E)

## The real ability
- Key: E (signature, 2 charges, 40 s recharge each). Harbor sends a long wave of water rolling forward along the ground; enemies that walk through it are slowed and the wave blocks vision.
- Look: a long rolling wall of water, about 8.5 m wide and 2.5-3 m tall, higher in the middle. The base is frothy sand/cream water, the body is teal-blue with pale streaks, and the crest is bright aqua with a thick white foam cap. Gold swirl curls and small gold sparks sit along the bottom front, and a white foam line runs at the base.
- Colour: sand-froth cream (#f3e6c8) at the base, teal-blue (#1b9fc2) in the body, aqua (#9ff4ee) and white foam at the crest; gold curls (#f2c35c).

## What I built
- `high-tide.glb`, 4664 tris, 0.23 MB, origin at ground centre, wall spans X -4.2..4.2, Y 0..2.9, faces +Z.
- One curved grid sheet (40 x 12): height varies along X with two sine terms, the face leans forward at the top, a canvas water texture runs from sand-froth at the bottom to aqua at the top with pale streaks.
- White foam crest ribbon with scalloped profile plus foam blobs, sand/froth band at the base, five big gold curls at the base and three smaller ones on the lower face.

## What still looks off
- The real wave has a dark hollow tube under the lip and thick rolling foam on top; mine is a single sheet with a forward lean, no barrel.
- Real caustic veins and the orange glow inside the wave are missing; the painted streaks are simpler than the real water shader.
- Real gold curls are thin lines that trail across the face; mine are local spirals at the base.
- The rolling animation is not modelled; this is one standing wave shape.

## Refs used (in `refs/`)
- `wiki_High_Tide_Image.jpg` (wiki ability image, left of preview.png)
- `wiki_High_Tide.png`, `wiki_High_Tide_Cast.jpg`, `wiki_High_Tide_Equip.jpg`, `wiki_Harbor_Artwork_Full.jpg`
- `showcase_t0.3s.jpg`, `showcase_t1.5s.jpg`, `showcase_t3.0s.jpg`, `showcase_t4.5s.jpg`, `showcase_t6.5s.jpg`, `showcase_t9.0s.jpg` (used in preview.png) from `High_Tide_Showcase.mp4`
