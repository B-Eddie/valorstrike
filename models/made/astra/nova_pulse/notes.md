# Astra - Nova Pulse (Q)

## The real ability
- Key: Q (basic, costs star points, 1 charge). Astra places a Nova Pulse at a star point. It charges briefly, then bursts: enemies in range take damage and are briefly disoriented (concussed).
- Look: a burst of purple light on the ground: a translucent violet shockwave dome with a bright magenta waist ring, a hot orange-gold core with a white-hot centre, golden glowing orbs thrown out around it and hovering after the burst, jagged gold lightning arcs between the orbs and the core, purple shock rings on the ground, dark violet star shards poking out at the rim, and orange, gold and magenta sparks. At the charge peak a purple "vase" of light with the gold core rises in the middle (wiki Activation image).
- Colour: shell #370a69 to #a537fa to #ff6ee6; ground rings #b44cff and #ff7ae8; core #ff9d2c to #fff3c0; orbs #ff9a26 to #fff2b8; arcs #ffe98c to #ffb040; shards #4a1088 to #b05cff.

## What I built
- `nova_pulse.glb`, 9,532 tris, 0.77 MB, 86 meshes, bounds 4.10 x 2.62 x 4.10. Origin at the ground centre of the burst.
- Translucent purple shockwave shell (flattened sphere R 1.42, canvas alpha texture with magenta flame streaks), 3 waist rings on the shell, radial ground glow disc and 2 ground torus rings.
- Shaded gold core with orange halo and white inner halo, 7 shaded golden orbs with halos, 12 cone burst rays, 7 zigzag lightning ribbons from the orbs to the core, 9 dark violet star shards half sunk in the ground at the rim, 34 orange/gold/magenta sparks.
- Preview shows yaw 0.45, pitch 0.20 beside the wiki Activation image and showcase frame t=5.5s (the hovering orbs).

## What still looks off
- The real burst has a tall purple "vase" of light around the core at the charge peak; mine is a flattened sphere shell only.
- The shell is a smooth sphere with a painted alpha texture; the real shockwave has ragged flame edges and a stronger glow.
- Lightning arcs are short 6-point zigzag ribbons with no branching and no animation.
- The ground rings are clean tori, while the real ones are uneven and fade out.

## Refs used (in `refs/`)
- `wiki_Nova_Pulse_Activation.jpg` (left of preview.png), `wiki_Nova_Pulse_Image.jpg`, `wiki_Nova_Pulse.jpg` (icon)
- `showcase_t5.5s.jpg` (right of preview.png), `showcase_t3.5s.jpg`, `showcase_t4.5s.jpg`, `showcase_t6.5s.jpg` from `Nova_Pulse_Showcase.mp4`
- `wiki_Astra_Artwork_Full.jpg` (wiki.playvalorant.com), `playvalorant_Astra_Agent_Art.jpg` (playvalorant.com agent page)
