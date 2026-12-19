# Skye - Guiding Light (E)

## The real ability
- Key: E (basic, 1 charge). Skye equips a carved hawk totem and launches it; the hawk flies forward with leaf wings, and Skye can detonate it (or it pops at a wall) in a bright green flash that blinds enemies who see it.
- Look: the item is a dark-brown carved wooden hawk: brow ridges, a gold hooked beak, gold cheek inlays, glowing green eyes, and gold-brown crest plumes. A wide fan of bright green leaf feathers forms the wings, with a leafy tail; green sparks and leaf blades trail behind it. On launch a green ring with a spiky leaf star bursts out (showcase t=1.8s).
- Colour: wood #3a2717 to #54381f with gold streaks; gold #c9923e to #ffe8a8; leaves #1f8f3a at the stem, #58d84a mid, #d4fa6a at the tip, vein #ecff9e; eye glow #d6ff6a.

## What I built
- `guiding_light.glb`, 5,672 tris, 0.36 MB, 79 meshes, bounds 2.32 x 0.89 x 2.73. The hawk faces +Z (flight direction), origin near the body centre.
- Wooden head and body (canvas wood-grain texture), two brow ridges, two-part gold hooked beak, gold cheek/neck inlay tubes, two glowing green eyes with halos, gold and green crest plumes.
- Per wing: 7 main leaf feathers (fan from 106 deg to 43 deg), 6 shorter upper feathers, 3 gold-brown shoulder coverts. Tail: 5 green leaf feathers plus 2 gold quills. Three short chest feathers and two leg tufts. Three translucent trailing leaf streamers behind the tail and 16 green sparks.
- Preview shows the model from behind-above (yaw 2.60, pitch 0.42): that is the angle where the hawk silhouette reads best.

## What still looks off
- The leaf feathers are flat painted blades with a vein ridge; the real totem has thicker, layered carved feathers.
- The body is a simple stretched sphere; there are no legs, talons or neck detail, and the wood has no real relief carving (only a flat texture plus a shaded beak).
- From the front the wing fan is thin, because all feathers sit near one plane. The real totem is chunkier.
- The launch flash (green ring + leaf star) is shown in the reference panel but is not part of this GLB.

## Refs used (in `refs/`)
- `wiki_Guiding_Light_Equip.jpg` (left of preview.png), `wiki_Guiding_Light_Image.jpg`, `wiki_Guiding_Light_Windup.jpg`, `wiki_Guiding_Light_Activation.jpg`, `wiki_Guiding_Light.jpg` (icon)
- `showcase_t1.8s.jpg` (right of preview.png), `showcase_t0.3s.jpg`, `showcase_t0.8s.jpg`, `showcase_t1.3s.jpg`, `showcase_t3.3s.jpg`, `showcase_t4.3s.jpg` from `Guiding_Light_Showcase.mp4`
- `wiki_Skye_Artwork_Full.jpg` (wiki.playvalorant.com), `playvalorant_Skye_Agent_Art.jpg` (playvalorant.com agent page)
