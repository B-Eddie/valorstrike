# Leer — Reyna, C

## The real ability
- **Key / type:** C (basic), Blind. Reyna equips it, then casts an ethereal eye that flies a fixed distance through
  terrain and parks in the air (about head height, roughly 0.4 m wide in game).
- **Behaviour:** enemies who can see the eye's pupil are nearsighted while it lasts; the eye can be shot and destroyed.
- **Look:** a hot magenta / pink orb with a dark violet, smoky petal-like shell opening around it. The front shows an
  eye: bright pink iris disc, dark almond outline, magenta slit pupil. Thin magenta rings and wisps circle the orb.
- **References used:** `refs/wiki_Leer_Image.png` (ability page image: eye orb in hand, world eye and HUD eye icon),
  `refs/showcase_t2.05s.jpg`, `refs/showcase_t8.00s.jpg`, `refs/showcase_t1.35s.jpg` (frames from
  `Leer_Showcase.mp4`), `refs/wiki_Reyna_Artwork_Full.png`.

## What I built
- `leer.glb`: 3,714 tris, 33 meshes, 329 KB, bounds 0.95 x 0.92 x 0.37 m, centred on the origin, eye faces +Z.
- Eyeball: 0.13 m sphere with a 512x256 canvas texture (magenta sclera, hot pink iris, dark almond, slit pupil, rim ring).
- Smoke shell: two rings of dark violet petals (8 outer, 6 inner cupped) built from lathed petals, vertex colours from
  violet at the base to near-black at the tip, plus 7 floating dark smoke chunks.
- Magenta rings (3, one full and two tilted arcs), 7 pink/violet flare cones, and a white-hot glow disc in front of the iris.
- Materials: unlit vertex-coloured basic materials for every glowing part (so the glow survives any lighting), lit
  standard materials for the dark petals and smoke.

## What still looks off
- The dark smoke shell reads as a tidy lotus flower; the real Leer smoke is irregular and wispy, with ragged, uneven
  edges and a softer falloff into the air.
- The iris texture is painted, not modelled; from very close the mottling on the sclera looks flat.
- There is no bloom or particle layer in the GLB. In game the orb needs an additive glow sprite and drifting smoke to
  match the reference brightness.
- Only the idle look is modelled. The throw flight and the windup flash are not in the file.
