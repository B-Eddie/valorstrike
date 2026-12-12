# Ability reference, batch 1: Astra, Breach, Brimstone, Chamber, Clove, Cypher, Deadlock, Fade, Gekko, Harbor

Written 11 Dec 2026 for the "every ability matches real VALORANT" pass.

How to read the confidence tags:
- `[wiki]` — number or rule taken from wiki.playvalorant.com, already cross-checked against the code tables in
  `work/validation/ability_spec.md` and the 7 Dec audit. These are the authority for mechanics.
- `[obs]` — observed in ordinary gameplay / ability-preview footage; the shape, colour and timing are as remembered
  from playing and watching, not frame-measured. Treat as "close, not pixel-exact".
- `[infer]` — reasoned from the mechanic (what must be visible for the ability to read), not from a reference image.

Every "what the code does now" line is a real reading of `index.html` / `server/src/agents18.js` at the time of
writing; if a line number no longer matches, search for the quoted constant.

Sources per agent: `https://wiki.playvalorant.com/en-us/<Agent>` and `https://wiki.playvalorant.com/en-us/<Ability>`
(e.g. `/Stars`, `/Gravity_Well`, `/Trapwire`). The wiki returns 200 to a plain fetcher; it is the numbers source for
every row below. Riot's agent pages (`playvalorant.com/en-us/agents/<agent>`) and the ability showcase clips on the
wiki file pages are the visual source. No Riot asset was downloaded for this document.

---

## Astra (Controller) — ambient star economy

Global: 5 stars per round `[wiki v9.05]`, 150 cr each, `X` 7 points. Astra is in astral form to place stars;
in astral form she floats, has no gun, and the star HUD shows the 5 charges. Leaving astral form is instant.

### C Gravity Well — 150 cr, 1 star
- mech `[wiki]`: windup 1.25 s, then pulls every player (both teams) for 2 s toward the centre, then applies
  Vulnerable 2.5 s; star recharge 60 s after use. Radius 4.75 m, pull strength ~5 m/s at the rim.
- FP `[obs]`: cast is made from astral form, so there is no first-person arm animation at all — the star is spent
  on the tactical map and the camera stays in astral view.
- 3P `[obs]`: Astra's body stands where she left it, idle, arms at her sides; the star detonates in the world.
- look `[obs]`: a violet singularity about 1.2 m across, a dark core with a bright rim, dust and star motes
  spiralling in and vanishing; a faint violet ring on the floor marks the 4.75 m radius; the whole thing collapses
  inward at the end rather than fading.
- audio `[obs]`: low rising hum during the windup, a soft "thump" on the pull, then nothing.
- code now: `xvzZone` volume for the zone; pull/vuln numbers match. The singularity core is a flat disc + ring by
  default, and the inward spiral is a simple Points swirl.

### Q Nova Pulse — 150 cr, 1 star
- mech `[wiki]`: windup 1 s, then a pulse that concusses everyone in radius for 2.5 s; 60 s star recharge.
  Radius 4.75 m. Concuss is a full-screen blur, not a flash.
- FP `[obs]`: none (astral form cast).
- smooth `[obs]`: a thin blue-white ring expands from the star's position at floor height and flattens; the air
  inside shimmers. No pillar.
- audio `[obs]`: a short high "tink" on detonation.
- code now: ring + concuss; ring is a single flat torus (reads thin from above).

### E Nebula — 2 stars, 35 s recharge
- mech `[wiki]`: creates a 4.1 m-radius smoke dome for 14.25 s; dissipating a star (interact) refunds it after
  25 s, not instantly. Two charges stocked.
- FP `[obs]`: none.
- look `[obs]`: a soft violet-pink dome, denser at the base, with tiny star sparkles drifting inside; edges are
  fuzzy, the dome is a full sphere cut by the floor.
- audio `[obs]`: a whoosh at formation, then a quiet loop while it stands.
- code now: dome via the shared smoke path, dissipate delay 1.25 s (wiki 25 s) — already flagged in the audit.

### X Cosmic Divide — 7 points
- mech `[wiki]`: a wall that splits the map, 21 s, blocks bullets (both directions), height ~30 m, cannot be
  walked through, no damage. Cast from astral form by drawing a line on the tactical map.
- FP `[obs]`: none (map draw).
- look `[obs]`: a deep violet translucent plane with a moving starfield; the surface is matte, not glassy; where
  it meets a wall it stops and the edge glows brighter.
- audio `[obs]`: a long swelling chord while it forms, silence after.
- code now: a plane with a star shader; the starfield scroll speed has no reference and was chosen by eye.

---

## Breach (Initiator) — through-wall seismic kit

Global: every ability passes through geometry; nothing is blocked by walls. Breach has a prosthetic left arm.

### C Aftershock — 200 cr, 1 charge
- mech `[wiki]`: 2.2 s windup, then two bursts of 80 damage 0.6 s apart inside 3 m (falloff to the edge); the
  bursts go through walls.
- FP `[obs]`: Breach punches the ground with the prosthetic arm — a big overhead swing that ends with the fist
  planted; the gun is lowered during the windup, then returns.
- 3P `[obs]`: he drops to one knee and slams the fist down, then rises.
- look `[obs]`: two orange-yellow shock rings on the ground at the target, each with a small rock/dust geyser
  at the centre; the ground ripples outward.
- audio `[obs]`: a muffled deep thud per burst, felt more than heard.
- code now: 2 bursts of 80 at 3 m, matching. Visual is a ring + dust puff per burst.

### Q Flashpoint — 250 cr, 2 charges
- mech `[wiki]`: 0.5 s windup, then a flash through the wall in front; blinds up to 2.25 s depending on how
  directly it was looked at. 2 charges.
- FP `[obs]`: short cock-back of the arm and a forward shove — the flash leaves the palm, quick.
- look `[obs]`: a hard white-yellow flash with a hot orange core, thrown as a cone through the surface; debris
  falls from the wall it passed through.
- audio `[obs]`: a sharp crack, then a ringing tone for the blinded player only.
- code now: flash 2.25 s, windup 0.5 s — matches.

### E Fault Line — free signature, 50 s recharge
- mech `[wiki]`: 1.1 s windup then a line quake forward ~14 m that concusses 2.5 s; goes through walls.
- FP `[obs]`: both arms thrust forward together, palms open, then a follow-through as the line travels.
- look `[obs]`: a wide orange line of cracked ground racing away, with dust kicked up along it; the crack
  glows and dies.
- audio `[obs]`: a rising rumble that travels with the line.
- code now: windup 1.1, concuss 2.5 — matches.

### X Rolling Thunder — 8 points
- mech `[wiki]`: 1.2 s windup, then a 32 x 18 m strip of four concussive waves over 4 s, knocking players up
  ~7 m; concuss 4 s.
- FP `[obs]`: he slams both fists into the ground and the camera shakes hard with each wave.
- look `[obs]`: a broad fan of orange dust and shock rings rolling forward, with big screen shake and a
  desaturated edge.
- code now: 4 waves, concuss 4 s, knock 7 m — matches.

---

## Brimstone (Controller)

### C Stim Beacon — 200 cr, 1 charge
- mech `[wiki]`: 12 s field, +10 % fire rate and no recoil bloom for allies, radius 5 m, 1 charge. (v13.00 also
  grants +10 % reload speed.)
- FP `[obs]`: he tosses a small canister underhand; the gun stays up.
- look `[obs]`: a dark green-orange canister on the ground with a pulsing amber light; a flat amber ring on the
  floor and rising heat shimmer.
- code now: `xvzZone` volume (edge wall + streaks) since 5094d872; 12 s.

### Q Incendiary — 250 cr, 1 charge
- mech `[wiki]`: a grenade that lands and burns for 7 s at 60 HP/s; radius 4.5 m; damages Brimstone too.
- FP `[obs]`: underhand toss with the off-hand while the gun stays up.
- look `[obs]`: an orange fire pool, tall flames at the centre dying to embers at the rim, black smoke rising.
- code now: fire pool with a flipbook sheet from `models/vfx/flame03_16x4.webp` (untracked).

### E Sky Smoke — 3 charges, placed on the minimap
- mech `[wiki]`: 3 smokes placed on the tactical map at once, 19.25 s each, radius 4.1 m, range 5.5 km.
- look `[obs]`: tall orange-brown smoke columns, cylindrical not domed, thick at the bottom.
- code now: dome path rather than a column; 19.25 s matches.

### X Orbital Strike — 8 points
- mech `[wiki]`: 2 s windup, then a 3 s laser column at 133 HP/s inside a 9 m radius, through ceilings.
  (Corrected 11 Dec 2026: this line said 5.5 m; wiki.playvalorant.com/en-us/Orbital_Strike gives
  **Radius 9 meters / 20 damage per tick at 6.67 ticks per second / windup 2 s**, which is what the code
  table already has. Do not "fix" the 9 m.)
- FP `[obs]`: he holds a targeting tablet, no gun.
- look `[obs]`: a white-hot beam from the sky, a burning circle on the ground, heavy screen shake and orange
  light spilling on nearby walls.
- code now: beam + ground burn; damage per tick matches.

---

## Chamber (Sentinel)

### C Trademark — 200 cr, 1 charge
- mech `[wiki]`: 2 s arm, then a trap that spots enemies within 10 m and creates a 4 s 50 % slow field; recall
  after 30 s or by re-pressing.
- look `[obs]`: a small gold-and-blue disc trap on the floor, a thin vertical light; when it spots, a gold flare
  and the slow field shows as a wide amber circle.
- code now: spotted + field; body is a small disc.

### Q Headhunter — 100 cr per bullet, up to 8
- mech `[wiki]`: a heavy gold revolver, 159/55/46 at 0-30/30-50/50+ m, ADS 2.5x, fire rate 2.75/s, 8 rounds
  bought individually.
- FP `[obs]`: the hand comes up with the revolver, gold plating, slow heavy inspect.
- code now: weapon swap with the real viewmodel.

### E Rendezvous — free, 30 s recharge
- mech `[wiki]`: place an anchor, re-activate within 30 s to teleport back to it (1.3 s), 50 HP shield on
  arrival, 18 m range.
- look `[obs]`: a gold ring standing on the floor with a slow rotating inner ring; on teleport a vertical gold
  column and a burst of gold flakes.
- code now: `chxAnchorPlace` module body; 1.3 s + 50 HP matches.

### X Tour De Force — 8 points
- mech `[wiki]`: 2.3 s equip, 5 rounds of a 255/150/127 sniper with a slow field on kill, 4 s; the weapon is
  lost on round end.
- look `[obs]`: a huge gold rifle, a bright tracer, and on a kill a gold slow zone at the corpse.
- code now: launcher window + slow zone; matches.

---

## Clove (Controller) — pink/green palette, dead-casting signature

### C Pick-me-up — 200 cr, 1 charge
- mech `[wiki]`: 0.7 s windup, 10 s of +10 % speed; a kill during it grants 50 overheal for 10 s.
- look `[obs]`: a green-pink aura around Clove, small petals drifting up; on the kill the aura flashes brighter.
- code now: speed + overheal, no windup modelled (audit R-note).

### Q Meddle — 250 cr, 1 charge
- mech `[wiki]`: 0.75 s windup, a thrown orb that applies 90 decay over 5 s in a radius.
- look `[obs]`: a pink-violet orb with a spinning ring, leaving a petal trail; on landing a purple decay cloud
  and green numbers on the victim.
- code now: decay 90; orb is a sphere + ring.

### E Ruse — 150 cr, 2 charges alive / 1 dead, 40 s recharge
- mech `[wiki]`: tactical map, place up to 2 smokes, 60 m range alive / 42.5 m from the corpse dead, 14 s alive
  / 6 s dead (dead smokes are darker), 1 s windup, radius 4 m.
- look `[obs]`: rounded pink-green smoke domes, softer and more colourful than Brimstone's.
- code now: map placement + dead cast + 14/6 s (the 7 Dec audit's R2-R5 are fixed in the current table).

### X Not Dead Yet — 8 points
- mech `[wiki]`: 1.5 s revive windup, then 10 s to get a kill or die; can be used while dead, and while dead
  she can still cast Ruse.
- look `[obs]`: green energy gathers around the corpse, a hard flash, then Clove stands with a pink-green aura
  and a 10 s ring draining on the HUD.
- code now: 1.5 s channel, 10 s window, dead cast.

---

## Cypher (Sentinel) — recon

### C Trapwire — 200 cr, 2 charges
- mech `[wiki]`: place between two surfaces (max ~10 m apart, wall-to-wall or floor-to-ceiling), 0.7 s windup,
  20 HP, invisible until 4 m, tethers and reveals for ~3 s then dazes 3 s and 5 damage if not destroyed.
- FP `[obs]`: he holds a small spool and flicks the wire out; the gun is lowered.
- look `[obs]`: a thin cyan-white laser between two small anchors, humming; when tripped it flashes red and the
  victim is outlined.
- code now: wall-to-wall tether, daze, one use — mechanics OK. **Visual gap: the wire is drawn as a straight line
  between two anchors with a stub box; it does not sag or show the anchors' bodies.**

### Q Cyber Cage — 100 cr, 2 charges
- mech `[wiki]`: thrown cage, 7.25 s, blocks vision, re-activate to slow anyone inside.
- look `[obs]`: a yellow-green wireframe cage that becomes a solid fog block.
- code now: smoke + optional slow.

### E Spycam — free, 15 s pickup / 45 s death cooldown
- mech `[wiki]`: place a camera on a vertical surface within 20 m, stealths, re-activate to control, FIRE a dart
  that snapshots the hit enemy until removed (1 HP device).
- FP `[obs]`: he throws the cam up at the wall, arm extended.
- look `[obs]`: a small rounded camera with a glowing blue lens; a thin cone of blue light while controlled.
- code now: control model reusing Owl Drone; **visual gap: the camera body is a small box with no lens/cone.**

### X Neural Theft — 7 points
- mech `[wiki]`: 2 s channel on a corpse, reveals all living enemies twice (at 2 s and 6 s), range 15 m.
- look `[obs]`: Cypher crouches, a green data stream rises from the corpse, and enemy silhouettes show.
- code now: corpse targeting + two reveals.

---

## Deadlock (Sentinel)

### C GravNet — 300 cr, 1 charge
- mech `[wiki]`: 0.4 s windup, thrown net; on hit, everyone in radius must crouch and move at 70 % slow until
  they remove the net (interact, ~1 s), 8 s max.
- look `[obs]`: a blue-white mesh net expanding into a dome; strands glow where they touch a player.
- code now: tether + pull 3 m (audit item 10: should be forced crouch + 70 % slow, no pull).

### Q Sonic Sensor — 200 cr, 2 charges
- mech `[wiki]`: placed on the floor, detects footsteps within ~9 m, concusses 2.5 s; re-callable.
- look `[obs]`: a three-legged blue tripod with a spinning top ring; on trigger a blue ring and a sharpen sound.
- code now: tripod stand-in + concuss.

### E Barrier Mesh — free, 3 s fortify, 30 s life
- mech `[wiki]`: a 4-segment barrier, 400/600 HP for the first 3 s (fortified), then 400; lasts 30 s, can be
  destroyed segment by segment.
- look `[obs]`: grey-blue hexagonal mesh panels with bright seams; cracks appear per hit stage.
- code now: segments + HP stages.

### X Annihilation — 7 points
- mech `[wiki]`: 1.1 s windup, a cocoon beam to the first enemy hit; on a kill they are cocooned 7 s (600 HP).
- look `[obs]`: a dark blue beam, then a translucent cocoon pod with the victim inside.
- code now: beam, cocoon 600 HP, 7 s.

---

## Fade (Initiator) — nightmare/ink palette

### C Prowler — 250 cr, 2 charges
- mech `[wiki]`: 2 s, a creature that chases the first enemy or trail it **sees** (sight-checked), 60 HP, on
  contact nearsight 2.75 s.
- look `[obs]`: a black ink creature with two red eyes, running with a wet trail; bursts into ink on contact.
- code now: homing on the nearest enemy through walls (audit item 4) — mechanic still wrong.

### Q Seize — 200 cr, 1 charge
- mech `[wiki]`: thrown orb, on landing a 4.5 s zone that decays 75 HP over time and prevents jumping/abilities.
- look `[obs]`: a black ink pool with tendrils grabbing players' legs.
- code now: 4.5 s, decay 75, zone volume.

### E Haunt — free, 50 s recharge
- mech `[wiki]`: a thrown eye that reveals enemies in line of sight, leaving a trail for 12 s.
- look `[obs]`: a black heart-shaped eye, a red glow when it spots, a thin trail of ink.
- code now: reveal + trail; no 50 s recharge (audit item 2).

### X Nightfall — 8 points
- mech `[wiki]`: a 40 x 20 m wave of nightmare, deafens and decays 75; 8 s trail.
- look `[obs]`: a wall of black ink and faces rolling forward, with heavy desaturation.
- code now: 40 x 20 matches; visual is a dark plane.

---

## Gekko (Initiator) — creature kit, pink-green goo

### C Mosh Pit — 250 cr, 1 charge
- mech `[wiki]`: thrown, 3 s windup with 10 HP/s inside, then three bursts of 25/50/50; globule can be reclaimed
  for 15 s.
- look `[obs]`: a green goo pool with bubbles, then a big burst.
- code now: goo zone + 3 bursts; dps 10 during windup matches.

### Q Wingman — 300 cr, 1 charge
- mech `[wiki]`: a creature that runs at the first enemy it **sees**, concusses 2.5 s on contact, 60 HP; can plant
  or defuse the Spike.
- look `[obs]`: a green blob with tiny arms, waddling then sprinting.
- code now: nearest-enemy homing through walls (audit item 4).

### E Dizzy — free, 20 HP
- mech `[wiki]`: 0.65 s windup, a flying creature that shoots blinding orbs at enemies in view (1 s blind).
- look `[obs]`: a green bird-like drone, eyes glowing, firing pink light darts.
- code now: blind 1 s; body is a small sphere + eyes.

### X Thrash — 8 points
- mech `[wiki]`: take control of Thrash (6 s), FIRE to lunge and detonate, detaining everyone for 6 s; 180 HP;
  globule reclaim 15 s.
- look `[obs]`: a green shark-like creature with a glowing maw.
- code now: fires at the crosshair after 0.7 s (audit item 7: no control).

---

## Harbor (Controller) — water

### C Storm Surge — 200 cr, 1 charge
- mech `[wiki]`: 0.6 s windup, a wall of water that nearsights and slows for 2 s along its path.
- look `[obs]`: a low wave of blue water with white foam, travelling forward.
- code now: wave + nearsight/slow.

### Q High Tide — 300 cr, 1 charge
- mech `[wiki]`: 2 s windup, 15 s of a water wall along the aimed line, 30 % slow to anyone crossing.
- look `[obs]`: a tall clear-blue wall with foam at the top, slightly transparent.
- code now: wall 15 s.

### E Cove — free, 30 s recharge
- mech `[wiki]`: a 680 HP water dome, 19.25 s, blocks bullets and vision.
- look `[obs]`: a translucent blue sphere with a rippling surface; shots make ripples.
- code now: 680 HP (fixed), dome.

### X Reckoning — 7 points
- mech `[wiki]`: 0.7 s windup, 7 s of geyser strikes along a line at 10 m/s (v12.02), nearsight 3 s and slow
  2 s on hit.
- look `[obs]`: columns of water erupting in sequence, with spray and a blue glow.
- code now: geysers, 10 m/s, slow 2 s.
