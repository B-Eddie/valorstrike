# Sage - Resurrection (X)

## The real ability
- Key: X (Ultimate, 7 points). Sage places a blue soul orb / resurrection marker at a dead ally; after about 2 s a channel raises the ally back with full HP (the ally is invulnerable while rising).
- Look: at cast time there is a small glowing blue-violet lotus/flower crystal on the ground (the marker), then a bright cyan-blue beam with swirling ribbons, rising energy rings, sparkles and a glowing spirit shape lifting up. Colour is deep blue (#1f48ff) to electric cyan (#8fd4ff).

## What I built
- `resurrection.glb`, 3992 tris, 0.27 MB, origin at ground centre, about 1.9 m wide and 2.85 m tall.
- Lotus: 10 outer petals (deep blue emissive) + 7 inner petals (cyan-blue emissive) made from an extruded leaf shape, a glowing heart sphere, a halo torus and a glowing ground ring over a blue pool disc.
- Light column: two nested open cylinders with an additive vertical gradient canvas texture (fades out at the top), 4 rising torus rings, a faint crossed spirit-silhouette plane (head + body glow), and 26 rising diamond sparks.

## What still looks off
- In game the marker (small blue lotus) and the resurrection beam are separate moments; this GLB shows both together, with the lotus as the base of the beam. The node `lotus` can be scaled/hidden if only the marker is needed.
- The real spirit figure is a full glowing blue character rising while the ally model animates; mine is only two crossed glow planes, so it reads as a soft pillar, not a person.
- The real beam is wider and has more ribbon swirls; mine is a straight tube with rings.
- The lotus petals in the real marker are closer to a closed tulip/lotus bud; mine is open and wider.

## Refs used (in `refs/`)
- `Resurrection_Image.png` (wiki ability page image)
- `Resurrection_icon.png`, `Sage_Artwork.jpg`
- `Resurrection_Showcase.mp4` frames: 0.20 s, 0.64 s (lotus marker on ground), 2.38 s, 2.81 s (hands + energy), 3.25 s (ally rising in beam - used on the left of preview.png), 4.99 s
- `showcase_contact_sheet.jpg` (16 frames), `showcase_info.json`
