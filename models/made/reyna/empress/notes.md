# Empress — Reyna, X

## The real ability
- **Key / type:** X (ultimate), Empowerment. Instant cast after a short channel.
- **Behaviour:** Reyna enters a frenzy: faster fire/equip/reload, enemies in her view are highlighted red, Devour and
  Dismiss become free and empowered (Dismiss also gives invisibility). It lasts until she dies or the round ends.
- **Look:** on cast her hands and forearms turn deep purple with hot magenta veins and the fingers glow bright pink, like
  claws; a magenta energy edge runs down the wrist. The view also darkens with a purple vignette and red enemy outlines.
- **What I modelled:** the pair of glowing hands and forearms, the only physical object of the ability.
- **References used:** `refs/wiki_Empress_Image.png` (ability page image: both clawed hands in dark purple with magenta
  glow), `refs/showcase_t1.25s.jpg` (fingers and forearms glowing, red enemy outlines),
  `refs/showcase_t1.55s.jpg`, `refs/showcase_t1.05s.jpg` (frames from `Empress_Showcase.mp4`),
  `refs/wiki_Reyna_Artwork_Full.png`.

## What I built
- `empress.glb`: 8,240 tris, 88 meshes, 548 KB, bounds 0.52 x 0.56 x 0.28 m, centred, palms face +Z, fingers up.
- Two mirrored arms: tapered forearm (0.30 m) with a wrist cuff, palm, 4 fingers with 3 capsule segments each and a
  2-segment thumb.
- Colours: dark purple lit standard materials for forearm, palm and thumb base; hot magenta unlit gradient capsules
  (#d926b4 to #ff6ad8) for the outer finger segments and thumb tip, with glowing pink knuckles and fingertips.
- Magenta vein tubes: 5 branching veins on each palm, 3 stripes along each forearm, and one ring at each wrist.

## What still looks off
- The hands are stylised capsules and spheres, so they read as a clean game-hand rather than the real detailed glove and
  skin; the fingers look a little like thick pink pills, and the knuckle shapes are simple.
- The real effect has glowing vein cracks that spread over the whole forearm and a purple screen vignette; the vignette
  is not modelled (GLB) and the forearm veins are only 3 straight stripes per arm.
- Pose is a symmetric spread-claw pose; the showcase has the hands crossing and flexing.
- Highest tri count of the six because of the 10 fingers x 3 segments x 4 meshes per hand; could be merged later.
