# Astra - Gravity Well (C)

## The real ability
- Key: C (basic, costs star points, 1 charge). Astra places a Gravity Well at a star point on the ground. It pulls nearby enemies toward its centre, then concusses them after a short delay.
- Look: a flat purple swirl disc on the ground with a bright white-yellow dome core and pink rim, thin concentric rings around the core, magenta-pink and violet spiral arms, and a hot gold inner spiral. Three pink comet arcs spiral up from the disc toward the centre. Seen from Astral Form (wiki Cast image) the whole well sits inside a big faint purple sphere with a brighter violet equator ring. Gold and pink sparks float in the column, and a faint pale-violet light column rises from the core.
- Colour: core #ffd27a to #fffbe0, halo #ff7be6; disc #7020d7 to #aa3cf0 with #ff96f0 arms; outer arms #8f3cf0; arcs #ff8fe8 to #a64bff; dome #b455ff; sparkles #ffd86a #fff0b8 #ff8fe8.

## What I built
- `gravity_well.glb`, 9,544 tris, 0.78 MB, 53 meshes, bounds 3.44 x 2.32 x 3.44. Disc on the ground (Y=0), dome radius 1.52.
- Canvas swirl disc (radial white-gold to pink to violet fade, painted spiral arms and ripple rings), 4 pink + 4 violet spiral arm tubes at slightly raised height, one gold inner spiral tube, 3 core rings plus the equator ring.
- Shaded white-gold core dome with a pink halo and a bright white inner halo, faint purple dome shell (alpha canvas texture with soft swirl streaks), 3 pink-to-violet comet arc ribbons spiralling up, a faint light column cone, 30 gold/pink sparkles.
- Preview uses zoom 4.6, yaw 0.35, pitch 0.34 beside the showcase swirl frame and the wiki Cast image.

## What still looks off
- The dome shell is a painted alpha texture, so it reads as a soft violet haze, not the crisp glowing sphere from the Cast image; its rim is only partly visible.
- The comet arcs and the swirl arms are static geometry; the real effect has particles and the arms rotating and pulling inward.
- The core is an unlit shaded dome, so it lacks bloom; the white centre is less hot than in game.
- The disc's outer edge is a plain radial alpha fade, while the real disc breaks into wispy purple mist.

## Refs used (in `refs/`)
- `showcase_t5.0s.jpg` (left of preview.png), `showcase_t2.0s.jpg`, `showcase_t3.5s.jpg`, `showcase_t8.0s.jpg`, `showcase_t9.5s.jpg` from `Gravity_Well_Showcase.mp4`
- `wiki_Gravity_Well_Cast.jpg` (right of preview.png), `wiki_Gravity_Well_Image.jpg`, `wiki_Gravity_Well.jpg` (icon)
- `wiki_Astra_Artwork_Full.jpg` (wiki.playvalorant.com), `playvalorant_Astra_Agent_Art.jpg` (playvalorant.com agent page)
