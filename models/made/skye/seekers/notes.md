# Skye - Seekers (X)

## The real ability
- Key: X (ultimate). Skye equips three glowing seekers and sends them out; they sweep forward across the map, reveal and near-sight the first three enemies they reach, and break on contact.
- Look: the held item (equip image and showcase t=0.8s / 1.3s) is a star-shaped blossom: three glowing teal-green bulbs with hot yellow-white tops, cradled in a dark green to gold-green leaf calyx whose tips curl up around the bulbs. Thin yellow-green needles stick out between the sepals, a small dark stem with root spikes hangs below, and dark green diamond leaves drift off around it. In flight the seekers are green glowing leaf clusters with a leaf trail.
- Colour: bulbs #fff3a0 hot core to #b4f562, #3ce4a4, #14ab8c, #0a6e62 rim; sepals #16381f to #2c6a2c with gold-green tips #d2dc52; needles #e6ff62; stem #5a4424.

## What I built
- `seekers.glb`, 5,706 tris, 0.29 MB, 61 meshes, bounds 2.37 x 1.65 x 1.75. Origin at the centre of the bulb cluster.
- Three glowing bulbs (one back-top, two front) with a canvas radial gradient (hot top, teal-green lower half) and two hot core spheres (yellow #fff06a and near-white #fffcdc) peeking out of each top, plus a faint green halo.
- Calyx: 8 sepals radiating from the stem, 5 cupped leaves that bend up around the bulbs, 3 upright leaves between the bulbs, a shaded stem cone, 6 yellow-green root needles, 9 glowing needles radiating between the sepals, 5 dark green diamond leaves drifting off, 12 sparks.
- Preview shows the model from the front-right (yaw 0.35, pitch 0.24) beside the showcase frame and the wiki equip image.

## What still looks off
- I modelled the held "seeker" bulb cluster, because it is the clearest 3D reference. The seekers in flight look like small glowing leaf animals with a leaf trail; those running animals are not in this GLB.
- The bulbs are opaque painted spheres; the real bulbs glow from inside and look slightly translucent, with a stronger bloom.
- The sepals are flat leaves with a bend; the real calyx wraps the bulbs more tightly and has thicker, sculpted gold edges.

## Refs used (in `refs/`)
- `showcase_t0.8s.jpg` (left of preview.png), `showcase_t1.3s.jpg`, `showcase_t1.8s.jpg`, `showcase_t2.3s.jpg`, `showcase_t2.8s.jpg`, `showcase_t3.3s.jpg` from `Seekers_Showcase.mp4`
- `wiki_Seekers_Equip.jpg` (right of preview.png), `wiki_Seekers_Image.jpg`, `wiki_Seekers_Cast.jpg`, `wiki_Seekers_Nearsighted.jpg`, `wiki_Seekers.jpg` (icon)
- `wiki_Skye_Artwork_Full.jpg` (wiki.playvalorant.com), `playvalorant_Skye_Agent_Art.jpg` (playvalorant.com agent page)
