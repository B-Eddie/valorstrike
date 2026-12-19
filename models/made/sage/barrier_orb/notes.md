# Sage - Barrier Orb (C)

## The real ability
- Key: C (Basic). Sage casts a solid jade wall in front of her; it has 400 HP, lasts about 30 s (after a short 1.5 s build-up where it looks like a dim crystal outline), and is 4 tiles wide / 3-4 tiles tall in game.
- Look: one long faceted slab of translucent jade/emerald crystal, about 8 m wide, 4.4 m tall and 0.4 m thick. Two vertical folds split it into three panels. The top is gently rounded and uneven, the base is darker teal, the crown glows bright mint, and the inside has soft marble swirls and sparkles.
- Colour: deep teal (#04484e) at the base, jade (#0fbf93) in the middle, bright mint (#b6ffe2) on top.

## What I built
- `barrier_orb.glb`, 674 tris, 0.59 MB, origin at ground centre, wall spans X -4.2..4.2, Y 0..4.8, faces +Z.
- Three extruded rounded panels (2.85 / 2.95 / 2.85 m wide, 4.3-4.5 m tall, 0.54 m deep with bevel), angled slightly like the real folds, with a canvas jade/marble texture (soft blurred clouds + veins, vertical dark-to-mint gradient) used for both base colour and emissive.
- Two bright glowing seam strips, a mint crown strip on top, nine small crystal chips on the crown, and a soft additive aura plane behind the wall.

## What still looks off
- The real wall reads as one continuous crystal sheet with smooth folds; mine reads as three clear rounded panels with sharp seam lines.
- Real marble swirls are bigger and softer; mine are smaller blotches, and there is no inner refraction/depth (no interior glow like the live shader).
- The real build-up state (dim translucent outline that hardens) is not modelled; this is the finished wall only.
- Corners in the real wall are slightly wavy and the height varies per segment; mine is close but cleaner.

## Refs used (in `refs/`)
- `Barrier_Orb_Image.png` (wiki ability page image, used on the left of preview.png)
- `Barrier_Orb_icon.png`, `Sage_Artwork.jpg`
- `Barrier_Orb_Showcase.mp4` frames: 1.36 s (orb in hands), 4.85 s (wall), 7.17 s, 8.33 s, 11.82 s (break), 17.63 s (wall top view)
- `showcase_contact_sheet.jpg` (16 frames), `showcase_info.json`
