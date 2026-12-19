# Devour — Reyna, Q

## The real ability
- **Key / type:** Q (basic, shared charge with Dismiss), Sustain. Instant cast on a Soul Orb dropped by an enemy Reyna
  damaged and who then died.
- **Behaviour:** creates a tether from Reyna to the orb and heals her quickly for the duration (up to 150 with overheal);
  the tether breaks if terrain blocks it.
- **Look:** a bright magenta-pink soul orb (about 0.3 m across) that hovers, with a tight hot-pink to purple energy
  braid running straight down from the orb to Reyna's hand, and dark violet petals around the top and back of the orb.
  A thin magenta halo ring circles the orb.
- **References used:** `refs/wiki_Devour_Image.png` (ability page image), `refs/showcase_t2.20s.jpg`,
  `refs/showcase_t3.20s.jpg`, `refs/showcase_t0.75s.jpg` (frames from `Devour_Showcase.mp4`),
  `refs/wiki_Reyna_Artwork_Full.png`.

## What I built
- `devour.glb`: 2,620 tris, 24 meshes, 223 KB, bounds 0.57 x 0.99 x 0.53 m, origin at the orb centre, tether runs down -Y.
- Core: 0.105 m sphere, white-pink centre blending to hot magenta, with a 0.15 m translucent magenta shell over it.
- Cup: 7 dark violet petals opening backwards around the orb.
- Tether: 5 vertex-coloured ribbon strips braided around each other from the bottom of the orb down 0.6 m, colour going
  from light pink at the orb to deep violet at the tail, plus 8 falling sugar-cube sparks.
- Two rings (one full, one arc) and unlit basic materials for all glowing parts.

## What still looks off
- The tether is a fixed straight braid. In game it bends and shakes between the orb and the moving hand, and it has a
  brighter, more orange-pink core at the top.
- The petals are still fairly regular; the real orb's dark shell is more like ragged smoke around a very round, very
  bright ball.
- The separate little soul flame that rises from a freshly dropped orb is not in the GLB.
- No additive glow sprite or bloom; the game will need one on top of the orb to match the reference.
