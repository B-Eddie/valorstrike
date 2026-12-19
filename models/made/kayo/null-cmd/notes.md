# NULL/cmd — KAY/O, X

## The real ability
- **Key / type:** X (ultimate), Empowerment. Instant cast, short windup, then KAY/O is overloaded.
- **Behaviour:** he emits a pulse that suppresses every enemy in range (no abilities for a short time) and keeps emitting
  pulses for the duration. He gets a combat stim; if killed he goes down instead and allies can stabilise his core.
- **Look:** KAY/O brings both robotic arms together and fires a blinding magenta-purple orb between his fists. The
  gauntlets are dark gunmetal and blue-grey armour plates with cyan wrist rings, cyan finger strips and large purple
  faceted energy panels on both forearms. The orb is white-pink in the middle with hot pink spikes and violet arcs;
  the pulse then shows as purple energy waves with blue-white zig-zag lightning.
- **References used:** `refs/wiki_NULL-cmd_Image.png` (ability page image: gauntlets, purple panels, orb),
  `refs/showcase_t1.40s.jpg` (both gauntlets meet, orb fires), `refs/showcase_t1.30s.jpg` (blinding orb, cyan ring),
  `refs/showcase_t2.20s.jpg` (purple pulse walls), `refs/wiki_KAYO_Artwork_Full.png`.

## What I built
- `null-cmd.glb`: 5,234 tris, 118 meshes, 428 KB, bounds 1.10 x 0.54 x 0.42 m, centred, viewed from the knuckle side (+Z).
- Two mirrored gauntlets (about 65 separate box/cylinder/torus parts each): forearm body, top armour, cuff, rails, elbow
  cap, wrist collar and joint, hand block with hand-back armour and a small cyan light, knuckle guard row, 4 fingers
  (proximal + distal + tip boxes, armour plate and cyan strip each), and a 3-part thumb.
- Materials: dark gunmetal, blue-grey plates and light steel plates as lit metallic standard materials; cyan rings,
  bars and strips unlit; two 256x128 canvas textures (faceted purple energy polygons with violet and cyan edges) on
  planes over both faces of each forearm.
- Centre orb: 0.074 m white-to-magenta core, translucent magenta shell, 4 unlit torus arcs, 9 pink/violet cone spikes.

## What still looks off
- The fists are box-built, so the silhouette is blocky; the real KAY/O gauntlets have sculpted finger joints and angled
  wrist plates, and the fingers in the reference wrap up around the orb instead of lying flat forward.
- The purple panels are flat textured planes, not modelled faceted plates with parallax.
- The orb is a big spiky "star" and sits slightly behind the knuckle line; in the reference it is brighter, more
  spherical with shorter flame-like spikes, and it hides the fingertips with bloom.
- The pulse waves, blue-white lightning and downed-core state are game VFX and are not in the GLB.
- Widest model of the six (1.10 m); the viewer default view is zoomed out, the preview uses a closer camera.
