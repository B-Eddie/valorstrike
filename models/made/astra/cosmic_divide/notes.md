# Astra - Cosmic Divide (X)

## The real ability
- Key: X (ultimate, 7 points). Astra draws a Cosmic Divide: a very tall wall of cosmic energy that stretches across the map from one star point to the opposite edge. Bullets and vision cannot pass through it; it splits the map in two for the rest of the round.
- Look: a huge, slightly curved wall. Deep violet to magenta gradient, brighter violet near the top and bottom and deepest purple in the middle, filled with tiny pink, gold and white stars, a few larger star glints, faint diagonal light arcs and big rings. The top and bottom rims glow bright magenta-pink, and the vertical ends glow violet. In the wiki Cast image the top carries a jagged crown of deep violet crystals; small stars float just in front of the wall.
- Colour: wall #a637f2 top to #560f9e mid to #c457ff bottom; rim #ff6ae6; side glow #d45cff / #a637f2; shards #2b0c66 with #b44cff highlights; stars #ffd88a #ffb0f0 #ffffff.

## What I built
- `cosmic_divide.glb`, 5,808 tris, 0.78 MB, 79 meshes, bounds 8.89 x 4.64 x 0.98 (wall sheet 8.4 wide x 3.5 tall, arched forward by 0.42 in Z).
- Curved wall sheet (36 x 10 segments) with a 1024 x 512 canvas texture: vertical violet gradient, soft light patches, 7 diagonal light arcs, 3 large rings, 520 star dots, 16 star glints, 4 faint constellation polylines. Material is transparent at 0.93 opacity.
- Glowing rim tubes along the top and bottom (magenta #ff6ae6), both vertical edges (#d45cff), plus a wider soft glow tube at the base and at both sides.
- Crystal crown: 18 deep-violet faceted shards (5-sided lathe crystals, heights 0.20 to 0.98) along the top edge, leaning outward, each with a small brighter companion crystal.
- 34 small floating star octahedra in front of the wall face and a translucent violet ground glow ribbon under the wall.

## What still looks off
- The model is 8.4 x 3.5 units; the real wall spans the whole map (tens of metres) and is taller relative to its length near the ends. Scale it up in game or repeat it.
- Stars, arcs and rings are a static painted texture plus a few 3D glints; the real wall has moving nebula light and a scrolling star field.
- The crystal crown is my reading of the wiki Cast image; in the showcase footage the top edge is mostly a clean glowing line, so the crown may be more than the normal in-game wall shows.
- The wall ends are cut straight, while the real wall ends blend into the map edges with a brighter violet fade.

## Refs used (in `refs/`)
- `showcase_t7.5s.jpg` (left of preview.png), `showcase_t5.5s.jpg`, `showcase_t6.5s.jpg`, `showcase_t8.5s.jpg`, `showcase_t9.5s.jpg` from `Cosmic_Divide_Showcase.mp4`
- `wiki_Cosmic_Divide_Cast.jpg` (right of preview.png), `wiki_Cosmic_Divide_Image.jpg`, `wiki_Cosmic_Divide_Equip.jpg`, `wiki_Cosmic_Divide_Windup.jpg`, `wiki_Cosmic_Divide.jpg` (icon)
- `wiki_Astra_Artwork_Full.jpg` (wiki.playvalorant.com), `playvalorant_Astra_Agent_Art.jpg` (playvalorant.com agent page)
