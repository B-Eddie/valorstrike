# Astra - Nebula (E)

## The real ability
- Key: E (basic, costs star points, 2 charges). Astra places a Nebula at a star point: a purple smoke sphere that blocks vision. She can end it early (this is why the wiki files are named "Nebula - Dissipate").
- Look: in game it reads as round purple smoke domes on the ground, built from soft lobes, deep violet with lighter magenta-violet swirls, wisps floating above, and a warm orange-yellow glowing body at the bottom front sitting inside a purple lip (wiki ability image shows two clouds, one large and one small, each with the orange glow). Faint purple glow on the ground around them, a few bright sparks in the smoke.
- Colour: cloud #3a0f66 top, #57209a, #7b30c4, #8f42d8 low; wisps #d08cff; core #ff8a22 to #ffe6a0; halo #ff9a2e; ground glow #461482.

## What I built
- `nebula.glb`, 9,560 tris, 0.61 MB, 46 meshes, bounds 3.82 x 1.79 x 2.78. Two clouds on the ground: large (R 0.95) at x=-0.62, small (R 0.66) at x=+0.86.
- Each cloud: main dome sphere (squashed), 5 base lobes around the back and sides, 2 crown lobes, 3 small wisps floating above, and a shaded orange core sphere (R*0.42) placed at the front bottom, with an orange halo, a white-warm inner halo and a curved purple lip torus hugging it. Two canvas swirl textures (violet gradient, dark blotches, lighter wisps, tiny stars), a radial purple ground vignette and 7 sparks per cloud.
- Preview shows yaw 0.35, pitch 0.22 beside the wiki ability image and showcase frame t=5.0s.

## What still looks off
- The lobes read as smooth rounded "pumpkin" bumps, not the wispy, rolling smoke of the real Nebula; the real smoke has ragged, soft edges and semi-transparent thinning near the ground.
- The orange core in game glows through a smoky opening with light bleeding into the smoke; mine is a clean sphere sitting at the front.
- The swirl texture is lower contrast than the game's bright violet folds.
- No dissipation animation or shrinking; this is the full-size cloud only.

## Refs used (in `refs/`)
- `wiki_Nebula_-_Dissipate_Image.jpg` (left of preview.png), `wiki_Nebula_-_Dissipate_Cast.jpg`, `wiki_Nebula_-_Dissipate.jpg` (icon)
- `showcase_t5.0s.jpg` (right of preview.png), `showcase_t6.5s.jpg`, `showcase_t9.5s.jpg`, `showcase_t12.5s.jpg`, `showcase_t14.0s.jpg` from `Nebula_-_Dissipate_Showcase.mp4`
- `wiki_Astra_Artwork_Full.jpg` (wiki.playvalorant.com), `playvalorant_Astra_Agent_Art.jpg` (playvalorant.com agent page)
