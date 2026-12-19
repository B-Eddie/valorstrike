# FRAG/ment — KAY/O, C

## The real ability
- **Key / type:** C (basic), Deterrent. Equip, then throw the fragment (alt fire = short underhand throw).
- **Behaviour:** the fragment sticks where it touches the ground, winds up briefly, then explodes periodically in a
  circular area (full damage inside the inner radius, falloff to the outer radius).
- **Look:** the thrown object is a jagged, faceted cyan-white crystal cluster (about 0.2-0.3 m) that forms in KAY/O's
  palm: bright cyan-white core, turquoise (#2fe2f2) to deep teal crystal shards. After it lands, the explosion is a
  purple crystal field (about 3.5 m radius) with purple spikes and a pulse ring, which the wiki image shows.
- **What I modelled:** the thrown fragment itself (the cyan crystal). The purple field is the explosion effect, not the
  object, so it is left to game VFX; the wiki field image is still in `refs/` and in the preview.
- **References used:** `refs/showcase_t1.30s.jpg` (crystal in KAY/O's gauntlet), `refs/showcase_t1.15s.jpg`,
  `refs/wiki_FRAG-ment_Image.png` (the purple field after landing), `refs/showcase_t3.00s.jpg` (field),
  `refs/wiki_KAYO_Artwork_Full.png`.

## What I built
- `frag-ment.glb`: 764 tris, 39 meshes, 145 KB, bounds 0.45 x 0.43 x 0.46 m, centred on the origin.
- 13 hexagonal crystal shards (each a body + cone tip, 6-sided, flat shaded, per-face vertex colours from bright cyan
  white at the base to turquoise at the tip, with a little random face shade) spread evenly in all directions, plus 6
  small loose chips around them and a bright icosahedron core.
- All unlit vertex-coloured basic material, so the facets stay bright cyan in any lighting.
- Cheapest model of the six.

## What still looks off
- It is a clean radial "starburst" of crystals. The real fragment in KAY/O's hand is a denser, chunkier ball with
  shorter, broken-looking chunks and more white-hot light in the middle; our shards are longer and pointier.
- No inner glow gradient or bloom inside the crystal, so it reads as flat faceted plastic more than lit ice.
- The purple crystallised ground field and pulse rings of the explosion are not in this GLB.
- No subtle sparkle or drifting shard particles.
