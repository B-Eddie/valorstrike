# Tejo - Guided Salvo (E)

## The real ability
- Key: E (signature, 2 charges). Tejo opens a targeting map, picks a path, then fires two homing missiles that fly in and explode along it, damaging and concussing enemies in the strike zone.
- Look: the wiki ability image shows the golden targeting ring HUD on the map with a dome blast silhouette. The wiki cast image shows the physical effect at the hand/muzzle: a burst of square/faceted shards with dark purple faces, gold/orange edges and tips, and a hot yellow-gold core and glow around them. The showcase video is first person and the impacts land off-screen, so the cast image is the best reference for the effect object.
- Colour: dark purple (#2c1b45-#4c2c6e) for the shard bodies, gold (#ffd166) for the tips and rims, orange-yellow flame core (#ff9a2e -> #ffe680).

## What I built
- `guided-salvo.glb`, 2280 tris, 0.22 MB, origin at centre, spans X -1.2..1.2, Y -1.1..1.0, Z -1.25..1.25.
- A radial burst of 14 faceted four-sided shards (0.7-1.1 long, dark purple bodies with gold tips and warm face sheen), 9 small orange-gold flame shards near the core, a white-gold core icosahedron, three thin gold shock arcs (partial torus rings) and 10 floating gold sparks.

## What still looks off
- The real shards in the cast image are flatter, more square/plate-like, and the gold is an outline rim around each dark face; mine are elongated diamond shards with gold tips.
- The ability's main in-game visual is the missile strike and the golden target ring; neither is modelled here. This is the shard burst only.
- The glow around the burst in the real effect is soft and additive; mine is a hard unlit colour with no soft halo.

## Refs used (in `refs/`)
- `wiki_Guided_Salvo_Cast.jpg` (wiki cast image, left of preview.png)
- `wiki_Guided_Salvo_Image.jpg` (wiki ability image, right of preview.png), `wiki_Guided_Salvo.png`, `wiki_Guided_Salvo_Equip.jpg`, `wiki_Tejo_Artwork_Full.jpg`
- `showcase_t0.5s.jpg`, `showcase_t1.5s.jpg`, `showcase_t3.0s.jpg`, `showcase_t4.5s.jpg`, `showcase_t6.0s.jpg`, `showcase_t8.0s.jpg` from `Guided_Salvo_Showcase.mp4`
