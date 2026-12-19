# Dismiss — Reyna, E

## The real ability
- **Key / type:** E (signature, shared charge with Devour), Mobility. Instant cast on a Soul Orb.
- **Behaviour:** Reyna consumes the orb and turns intangible and fast for a short time (immune to damage, cannot use
  weapons), with purple outlines; under Empress she is fully invisible. She can recast to end it early.
- **Look:** at cast her hands cross and flare hot pink; her body turns into a dark purple ethereal form with magenta
  wisps. In the world she leaves a compact dark-violet wisp orb with a hot magenta core and purple smoke trails.
- **What I modelled:** the compact wisp orb (the world marker of the Dismiss form). It is the part that can be shown as
  one object in the world; the hands and body effect stay in code.
- **References used:** `refs/wiki_Dismiss_Image.png` (ability page image: hands and magenta flare at cast),
  `refs/showcase_t1.75s.jpg` (hands cross, flare), `refs/showcase_t0.90s.jpg` (cast burst),
  `refs/showcase_t6.90s.jpg` (purple silhouette and orb in the world after Dismiss), `refs/wiki_Reyna_Artwork_Full.png`.

## What I built
- `dismiss.glb`: 2,388 tris, 23 meshes, 204 KB, bounds 0.78 x 0.78 x 0.33 m, origin at the orb centre, open front at +Z.
- Hot core: 0.08 m sphere, white-pink centre to hot magenta, set forward inside a dark faceted body (icosahedron, deep
  violet, flat shaded).
- Shell: 9 dark violet petals opening backwards around the body, coloured violet to near-black.
- A magenta rim ring (r 0.105) in front of the core, a tilted violet arc ring behind it, 5 thin magenta-to-purple wisps
  curling up from the top, and 5 small trailing droplets below.

## What still looks off
- The real Dismiss look is mostly Reyna's intangible body and crossed hands, which this orb does not show. If the game
  wants the cast moment instead, this model will feel like only the leftover marker.
- The core is a clean bright ball; in the reference the glow leaks out as uneven, soft-edged magenta smoke.
- The ring in front reads a bit like a lens or portal; the real marker is softer and darker.
- No glow sprite or bloom in the GLB.
