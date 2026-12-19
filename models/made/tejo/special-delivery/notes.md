# Tejo - Special Delivery (Q)

## The real ability
- Key: Q (purchasable basic, 2 charges). Tejo throws a concussion grenade; it bounces off walls and explodes, concussing enemies in a radius. The projectile in his hand is a gold/yellow wedge-shaped device (the showcase frames show it and the cast hand), and the blast is what the wiki ability image shows.
- Look of the blast (what I modelled): a low faceted dome of translucent amber/gold crystal, like a cut gem hemisphere about 2.5 m across and 1.2 m tall, with sharp bright white-gold spikes bursting inside and out, hot orange at the base and pale yellow at the top, sitting on a gold ground ring.
- Colour: orange (#ff9a2c) at the base, amber-gold (#ffc45c) in the body, pale gold (#ffe386) on top; inner shards white-gold (#fffbea -> #ffb23c).

## What I built
- `special-delivery.glb`, 1561 tris, 0.16 MB, origin at ground centre, spans X/Z -1.43..1.43, Y 0..1.26.
- Translucent faceted dome (SphereGeometry upper half, 11 x 6, flat painted faces, opacity 0.66) in amber/gold vertex colours.
- Bright core sphere, nine hot white-gold faceted shards bursting up and out from the centre, nine smaller orange-gold shards around the base pointing out, and a gold torus ground ring.

## What still looks off
- The real dome reads as a hard cut crystal with crisp bright edges and inner refraction; my translucent shell is flat-lit and has no refraction.
- The real blast has many thin white-gold needles and a bright flash in the centre; mine has a few larger, chunkier shards.
- The translucent shell depends on draw order in some viewers (it is drawn with depthWrite off). In the repo viewer it looks right.
- The thrown grenade device itself (gold wedge with dark sensor and orange lines) is not modelled; this is the explosion only.

## Refs used (in `refs/`)
- `wiki_Special_Delivery_Image.jpg` (wiki ability image, left of preview.png)
- `wiki_Special_Delivery.png`, `wiki_Special_Delivery_Cast.jpg`, `wiki_Special_Delivery_Equip.jpg`, `wiki_Tejo_Artwork_Full.jpg`
- `showcase_t0.5s.jpg`, `showcase_t1.6s.jpg`, `showcase_t2.3s.jpg`, `showcase_t2.8s.jpg` (used in preview.png), `showcase_t3.3s.jpg` from `Special_Delivery_Showcase.mp4`
