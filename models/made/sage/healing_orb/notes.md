# Sage - Healing Orb (E)

## The real ability
- Key: E (Signature). Sage holds a mint orb in her hands; 2 s after the cast it pops and heals Sage and nearby allies for 100 HP over a short time.
- Look: a glassy mint-turquoise orb about 0.4 m across, translucent, with a bright white-cyan facet/cube visible inside, a strong cyan halo ring around it, a second swirl arc, and a few sparkles. When it pops it bursts into a cyan-green ring of light.
- Colour: mint / cyan (#66e8df, #1cc0c6, rings #2fe0d4).

## What I built
- `healing_orb.glb`, 2768 tris, 0.18 MB, centred on the origin (orb centre at 0,0,0) so it can sit in a hand or float.
- Translucent 0.23 m outer sphere with a swirl/hex facet canvas texture, a rotated white-mint cube inside (the white facet seen through the glass), a bright inner core sphere.
- Two large halo rings, two partial swirl arcs (all with high-emissive cyan), a faint bloom sphere around it, and 12 small diamond sparks orbiting the orb.

## What still looks off
- The real orb is softer and more liquid, with the halo looking like a strong cyan bloom ring; mine has crisp hard-edged rings.
- The white inner shape in the real orb is a small frosted cube/dice; mine is an emissive cube, close but flatter.
- The real pop/burst effect (flower-shaped ring, green ribbons, healing arcs) is not part of this model.
- Rings read slightly pale mint in the viewer because of tone mapping; the live game glow is more saturated.

## Refs used (in `refs/`)
- `Healing_Orb_Image.png` (wiki ability page image, used on the left of preview.png)
- `Healing_Orb_icon.png`, `Sage_Artwork.jpg`
- `Healing_Orb_Showcase.mp4` frames: 0.20 s, 0.82 s (orb in hand), 1.13 s (orb + halo), 1.43 s, 1.74 s, 2.05 s (burst)
- `showcase_contact_sheet.jpg` (16 frames), `showcase_info.json`
