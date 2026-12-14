# Controller and Sentinel agents — reference sheet

Reference for the 12 Controller and Sentinel agents in the game: what each ability is in
real VALORANT, what it must look and sound like, how it behaves, and whether this project
already draws a real effect for it.

- Sources: the VALORANT wiki (valorant.fandom.com) agent and ability pages, read on 14 Dec 2026.
  Each agent heading cites its page; the ability pages are cited where a number comes from them.
- Code check: `index.html` (offline client effect modules, `asx`/`brx`/`cvx`/`hbx`/`sgx`/`omx`/
  `kjx`/`cyx`/`chx`/`dlx`/`vyx` and the shared `a18*` builders), plus the server tables in
  `server/src/abilities.js`, `server/src/devices.js` and `server/src/ults.js`.
- Visual confirmations come from `work/validation/ability_audit_2026_12_11.md` where a
  screenshot pass exists. Where no pass exists, the line below says what the code builds and
  that it has not been watched.

**Legend for the "In this game" line**

| Word | Meaning |
|---|---|
| **REAL** | The game builds a dedicated effect module for this ability (shape, colour, motion, often sound). |
| **FAKE** | No real effect. The player sees a plain mesh, a flat ring, or nothing. |

**Fake abilities in this build: 5 of 49 entries** (4 ability slots per agent = 48; Astra's Stars are the extra entry).

| Agent | Ability | What the player sees now |
|---|---|---|
| Harbor | C Storm Surge | A generic orb projectile, then a nearsight. No whirlpool, no pool on the ground. |
| Cypher | E Spycam | A plain 0.25 m box. The camera model module (`cyxCamPlace`) exists but is never called. |
| Cypher | X Neural Theft | Nothing at the body. Only the two reveal pulses fire. `cyxTheftCast` is never called. |
| Killjoy | Q Alarmbot | A plain 0.45 m box with an accent. `kjxAlarmbotPlace` is never called on the player cast. |
| Killjoy | E Turret | A plain 0.5 x 0.9 x 0.5 box. `kjxTurretDeploy` is never called on the player cast. |

---

## Brimstone — Controller

Source: [Brimstone](https://valorant.fandom.com/wiki/Brimstone). Code: `brx*` module + shared smoke/zone
builders. All four abilities are **REAL**. Stim, Incendiary and Orbital Strike were seen in the
11 Dec 2026 screenshot pass; Sky Smoke was not.

### C Stim Beacon (basic, 200 cr, 1 use, 12 s)
- **What it is:** A small beacon grenade tossed down. It lands and makes a round buff field.
  Allies inside get Combat Stim and a speed boost: +10 % equip, fire rate, reload, recovery and speed.
- **Look and sound:** A dark canister with an amber/orange light, a soft amber ring on the floor,
  and small rising sparks. A short electronic beep as it lands and a low hum while it runs.
  Enemies do not see the radius and gain nothing from it.
- **How it behaves:** Lands where it is thrown, on the floor. The field does not stop at walls;
  it is a floor area. Allies only, one charge, 12 s.
- **In this game:** REAL. `brxStimBeacon` draws the beacon and the amber zone; the zone also
  grants the buff. Seen in the 11 Dec sweep.

### Q Incendiary (basic, 250 cr, 1 use, 7 s, 60 HP/s)
- **What it is:** A grenade launcher shot. The grenade lands, stops, and makes a lasting fire
  zone that damages everyone standing in it, allies and Brimstone too.
- **Look and sound:** An orange-red fire pool with licking flames, black smoke wisps and
  embers, about 4.5 m across. A whoosh on impact and a crackling fire loop. The pool spreads
  slightly to full size in the first moment, then holds.
- **How it behaves:** Bounces and comes to rest on the floor, then detonates. The fire stops at
  walls (it fills the floor it lands on). 7 s at full size, 60 damage a second. It also damages
  enemy devices.
- **In this game:** REAL. `brxIncendiary` plus a particle gas layer; the 11 Dec sweep saw the
  flames, black smoke and the ~7 s life.

### E Sky Smoke (signature, 3 uses, 100 cr, 19.25 s)
- **What it is:** A tactical map. Brimstone marks up to three spots; the smokes fall from orbit
  and block vision.
- **Look and sound:** Three grey-white domes, about 4.15 m across and about as tall as a wall,
  with a soft edge. A quiet whistle while they fall and a soft thump on landing. A light and
  sound cue plays about 1.5 s before each smoke fades.
- **How it behaves:** Placement is anywhere on the map (no line of sight needed). Deploy takes
  about 1 s. Smokes block sight from both sides; they do not stop bullets. No wall test: they
  land on the floor.
- **In this game:** REAL. `brxSkySmoke` dome, 19.25 s, radius 4.15 m, 3 charges from the tactical
  map. Not watched in a screenshot pass yet.

### X Orbital Strike (ultimate, 8 points, 2 s windup, 3 s)
- **What it is:** A laser strike called from Brimstone's satellite on a spot picked on the map.
- **Look and sound:** A bright orange targeting ring on the ground, then a white-gold column of
  light inside a warm haze, about 9 m across, with dust and embers. A rising charge sound, then
  a heavy continuous roar. It blocks vision like a smoke while it burns.
- **How it behaves:** Placement from the map, 2 s windup, then 3 s of damage at 20 per tick
  (about 133 a second) to everyone inside, allies included. It goes through cover.
- **In this game:** REAL. `brxOrbitalStrike`; seen in the 11 Dec sweep (orange ring, then the
  white-gold column).

---

## Viper — Controller

Source: [Viper](https://valorant.fandom.com/wiki/Viper). Code: no dedicated Viper module. Her
effects use the shared gas builders (`a18Smoke`, `a18Petals`, `a18ToxWall`, `a18AcidPool`,
`a18VipZone`). All four are **REAL**, but built from shared parts, so they are simpler than the
real game. Passive: **Toxin** (decay) and **Fuel** (a shared resource for Q and E).

### C Snake Bite (basic, 300 cr, 1 use, 6.5 s)
- **What it is:** A chemical canister fired at the floor. It shatters and leaves an acid pool
  that damages and applies Vulnerable (double damage taken).
- **Look and sound:** A flat, bright lime-green acid pool about 4 m across with darker bubble
  rings and a ragged edge, plus a short burst of green fronds on impact. A glass shatter sound,
  then a low bubbling hiss. The Vulnerable mark shows on the victim for 2 s after they leave.
- **How it behaves:** The canister must hit the floor. The pool lasts 6.5 s, does 12.5 a second,
  and everyone in it takes it, allies too. Vulnerable lasts 2 s after leaving.
- **In this game:** REAL. `a18AcidPool` (a shader pool with bubbles and an uneven edge, not a
  plain disc) plus `a18VipZone` and a gas layer.

### Q Poison Cloud (basic, 200 cr, 1 use, minimum 2 s per activation)
- **What it is:** A gas emitter thrown on the floor. It stays for the whole round. Re-using the
  ability turns the emitter on: a toxic cloud that decays enemies inside it, at the cost of fuel.
- **Look and sound:** A bright translucent green dome, about 4.15 m across, with a petal pattern
  over the top and slow swirling gas inside. A hiss when it opens and a soft loop while it runs.
  Enemies inside lose health (decay) and the screen edges show the decay effect.
- **How it behaves:** The emitter can be picked up and moved in the buy phase. Turning it on and
  off costs fuel, has a 5 s cooldown after switching off, and needs at least 2 s of run time.
  Allies are not decayed. It stays at the round end. If Viper dies while it is on, it lasts 2 s more.
- **In this game:** REAL. `a18Smoke` + `a18Petals` + the Viper gas shader (`a18VipBody`); fuel is
  tracked in `A18C.fuel`.

### E Toxic Screen (signature, free, 1 use, minimum 2 s per activation)
- **What it is:** A launcher that fires a long line of emitters through terrain. Re-using the
  ability raises a tall wall of poison gas along that line.
- **Look and sound:** A 30 m line of gas slabs, about 4 m tall and thin, deep green to lime,
  each with a small emitter core on the floor. A rising hiss as the wall forms, one segment
  after another. Crossing it decays you.
- **How it behaves:** The line goes through walls; the wall itself still blocks sight where it
  stands. Fuel is used while it is up. 5 s cooldown after switching it off (0.8 s deactivation
  delay). Enemies are decayed, allies are not. It can be placed in the buy phase.
- **In this game:** REAL. `a18ToxWall` builds a row of 2.15 x 4 x 0.7 gas slabs every 2 m along
  the cast line (the old version was one 15 m smoke ball). Online, the server row draws a
  simpler green wall box.

### X Viper's Pit (ultimate, 9 points, 6 s windup, indefinite while inside)
- **What it is:** A huge toxic cloud centred on Viper. It nearsights everyone inside and decays
  enemies. She can drop it early.
- **Look and sound:** A very large green dome (about 9 m radius) that spreads out over about 5 s
  from a small cloud, with swirling gas and a bright edge. A heavy spray sound at the cast.
  Enemies inside see a red glow at the edge of their blurred vision, and their minimap is blocked.
- **How it behaves:** Centred where Viper stands at the cast, not where she aims. It stays up
  while she is inside; after she leaves it collapses in 8 s. It blocks vision from outside.
  Allies are not decayed.
- **In this game:** REAL. `a18Petals(a18Smoke(...))` with a growing radius from `C.pit.r` and a
  decay + nearsight tick on bots.

---

## Omen — Controller

Source: [Omen](https://valorant.fandom.com/wiki/Omen). Code: `omx*` module. All four are **REAL**.
Shrouded Step and Paranoia were seen in the 11 Dec sweep. Dark Cover is real but too bright
(a known defect, see below). From the Shadows' map confirm did not complete in the probe.

### C Shrouded Step (basic, 100 cr, 2 uses, 15 m)
- **What it is:** A short teleport to a marked spot on the floor.
- **Look and sound:** A small purple ground marker where Omen will land, a puff of dark shadow
  where he leaves and a swirl where he appears. A soft whoosh. Enemies can hear the arrival sound
  from about 20 m.
- **How it behaves:** Range 15 m, needs floor. 0.7 s channel, then about 0.5 s to arrive (1.2 s
  in all). Walls do not block the marker; the landing point must be open.
- **In this game:** REAL. `omxStepMark` / `omxStepVanish` / `omxStepArrive`.

### Q Paranoia (basic, 250 cr, 1 use, 25 m)
- **What it is:** A dark orb thrown forward. It goes straight through walls and nearsights and
  deafens everyone it touches.
- **Look and sound:** A dark violet orb about the size of a head, moving at 20 m/s, with a
  purple trail. A rising whoosh on the throw. Victims get blurred sight for 2 s and a muffled
  audio effect; their screen darkens at the edges.
- **How it behaves:** Travels 25 m in a straight line along the aim, through walls. Radius 4.3 m
  around the orb's path. Affects everyone it touches except Omen, allies included. No line of
  sight check.
- **In this game:** REAL. `omxParanoiaBolt`, radius 4.3 m, 2 s nearsight; seen in the 11 Dec sweep.

### E Dark Cover (signature, 150 cr, 2 charges, 15 s, 40 s recharge)
- **What it is:** A shadow orb thrown to a marked spot, where it makes a dark sphere that blocks
  vision.
- **Look and sound:** A dark violet-black sphere, about 4.1 m across, with a faint rim. A soft
  deep whoosh. It is hollow: from inside you see out, from outside you cannot see in.
- **How it behaves:** The marker moves along the aim through walls while FIRE (farther) or ALT
  FIRE (closer) is held, up to 80 m; the orb sinks to the floor below the marker. 15 s, then a
  40 s recharge for one charge. It blocks bullets' line of sight as a smoke does, not the bullets.
- **In this game:** REAL. `omxCoverDome`, radius 4.1 m, hollow (`om:1`). **Known defect:** the
  dome's rim is too bright and reads as a glowing cyan ball; it should be a dark shadow orb.

### X From the Shadows (ultimate, 7 points, 4 s)
- **What it is:** A map teleport. Omen becomes a shade at the target; enemies can shoot the
  shade to cancel it.
- **Look and sound:** A dark shadow mass at the destination with drifting tendrils and a purple
  ground mark, plus a low rumble. The shade is easy to see and can be shot.
- **How it behaves:** 1.5 s rooted at the start point, then 2.5 s as a rooted shade at the
  target (you can turn, you cannot shoot). A bullet on the shade, or X again, sends Omen back
  unhurt; the ult stays spent. A spot that became blocked cancels it.
- **In this game:** REAL visuals (`omxShadowsTP`, `omMark`). **Known defect:** the tactical map
  click did not confirm in the 11 Dec probe, so the teleport itself is unverified.

---

## Astra — Controller

Source: [Astra](https://valorant.fandom.com/wiki/Astra). Code: `asx*` module. All four are
**REAL**. None of Astra's casts were watched in a screenshot pass yet. Passive: **Astral Form**
(X opens the map, where Stars are placed).

### Stars (signature, 5 stars, 150 cr each)
- **What it is:** Small purple star markers placed from Astral Form across the map. Each can be
  turned into a Gravity Well, a Nova Pulse or a Nebula later.
- **Look and sound:** A small violet octahedron floating about 1.4 m over the floor, with a soft
  glow and a slow spin. A chime when placed. Enemies see the star.
- **How it behaves:** Placed from the map, anywhere, with no line of sight. 5 stars. A star used
  for a Gravity Well or Nova Pulse is away for 60 s; for a Nebula 35 s (Dissipate brings it back
  sooner). A star can be dissipated to make a short fake Nebula.
- **In this game:** REAL. An octahedron marker with the astral glow, placed from the Astral Form
  tactical map (`xTacOpen`).

### C Gravity Well (basic, 1 use, 60 s cooldown, 2 s pull)
- **What it is:** A star becomes a gravity well. Players are pulled to the centre, then it
  explodes and leaves everyone inside Vulnerable.
- **Look and sound:** A violet swirling vortex with arms curling into a bright centre, about
  3.5 m across, on the floor. A deep pulling drone, then a pop. Vulnerable shows on the victim.
- **How it behaves:** 1.25 s windup, then 2 s of pull, then Vulnerable for 2.5 s. It affects
  everyone in the area, allies too, and also pulls players who are defusing.
- **In this game:** REAL. `asxGravityWell` bound to the star's floor ring.

### Q Nova Pulse (basic, 1 use, 60 s cooldown)
- **What it is:** A star becomes a pulse that concusses everyone in its area.
- **Look and sound:** A bright violet ring that snaps outward from a point, with a hard flash,
  about 4.5 m across. A sharp bang. Victims' screens shake and their aim drifts.
- **How it behaves:** 1 s windup, then concuss 2.5 s to everyone in the area, allies included.
- **In this game:** REAL. `asxNovaPulse`.

### E Nebula (basic, 2 uses, 35 s cooldown, 14.25 s)
- **What it is:** A star becomes a smoke dome. Dissipate turns it back into a star.
- **Look and sound:** A violet-purple starry dome about 4.5 m across, with a soft sparkle and a
  low shimmer sound. A cue plays 1.5 s before it ends.
- **How it behaves:** Blocks vision both ways; bullets pass. 14.25 s. Dissipate recovers the star
  after 35 s. Two uses.
- **In this game:** REAL. `asxNebula` dome.

### X Cosmic Divide (ultimate, 7 points, 21 s)
- **What it is:** A huge wall drawn between two points on the map. It blocks bullets and sound.
- **Look and sound:** A tall translucent violet wall with a starfield texture and a bright edge,
  running along the line drawn on the map, floor to sky. A deep hum. Sound on the other side is
  cut away, not just muffled.
- **How it behaves:** Picked as two points in Astral Form. 21 s. Bullets and sound stop at it;
  players can walk through it.
- **In this game:** REAL. `asxCosmicDivide` along the drawn line (the map path used to draw only a
  flat floor disc; it now binds the standing wall too).

---

## Harbor — Controller

Source: [Harbor](https://valorant.fandom.com/wiki/Harbor). Code: `hbx*` module. Three of four
are **REAL**. **Storm Surge is FAKE.**

### C Storm Surge (basic, 200 cr, 1 use, 0.6 s windup)
- **What it is:** A thrown ball of water that lands and makes a whirlpool. Enemies inside are
  slowed and nearsighted.
- **Look and sound:** A blue-white water orb in flight, then an exploding whirlpool on the
  ground: a spinning disc of water with a raised rim and spray, about 6 m across. A splash and a
  rush of water. Nearsight blurs the victim's screen for 2 s.
- **How it behaves:** Lands on the floor after a short arc. 0.6 s windup, then 2 s nearsight and
  slow to enemies inside. It does not pass through walls as a wall would; it is a floor area.
- **In this game:** **FAKE.** The cast throws a generic orb (`a18Orb`) and applies nearsight and
  slow, but no whirlpool is drawn. The `hbxSurge` / `hbxSurgeOrb` modules exist in `index.html`
  and are never called.

### Q High Tide (basic, 300 cr, 1 use, 15 s, 60 m max)
- **What it is:** A wave of water sent along the ground, steered with the crosshair, that leaves
  a vision-blocking wall behind it. Everyone crossing it is slowed.
- **Look and sound:** A moving crest of teal water about 1.5 m high with foam, rising into a
  wall up to 8 m tall along the path. A loud rushing water loop. 30 % slow on anyone crossing.
- **How it behaves:** Press FIRE to send it, hold to steer, ALT FIRE to stop early. Up to 60 m
  long, 15 s. Slows allies and enemies. It follows the floor, so steps and ramps work.
- **In this game:** REAL. `hbxHighTide`; the 11 Dec sweep saw the crest.

### E Cove (signature, 1 use, 30 s cooldown, 19.25 s)
- **What it is:** A water smoke placed at a marked spot. Re-using it turns the smoke into a
  shield that stops bullets until it is destroyed.
- **Look and sound:** A round dome of swirling blue water, about 4.6 m across, with foam at the
  base; the shield mode is brighter and less transparent, and flakes as it takes damage. A water
  loop, and a cracking sound when it breaks.
- **How it behaves:** Placement from the marker (through walls). Blocks vision; in shield mode it
  also stops bullets (680 HP). 19.25 s, 30 s cooldown.
- **In this game:** REAL. `hbxCove` dome.

### X Reckoning (ultimate, 7 points, 0.7 s windup)
- **What it is:** A surge of water that runs forward in a line and nearsights and slows the
  enemies it hits.
- **Look and sound:** A wide rolling wall of teal water with a foaming edge, about 10 m/s, with a
  clear ground indicator of its path. A heavy rush. It can be stopped in place for 7 s.
- **How it behaves:** 0.7 s windup, then the wave runs forward. 3 s nearsight, 2 s slow. Press
  again to stop it; a stopped wave lasts 7 s.
- **In this game:** REAL. `hbxReckoning`; seen in the 11 Dec sweep (dome, puddle rings, spikes).

---

## Clove — Controller

Source: [Clove](https://valorant.fandom.com/wiki/Clove). Code: `cvx*` module plus the shared
smoke and zone builders. All four are **REAL**.

### C Pick-me-up (basic, 200 cr, 1 use, 10 s)
- **What it is:** Clove absorbs the life of an enemy they killed or damaged, and gets speed and
  temporary health.
- **Look and sound:** A pink-violet glow at the screen edges and a soft pulse of light motes
  around Clove, with a rising chime. The HUD shows the overheal.
- **How it behaves:** Only after a kill or a damaging assist inside the window (about 6 s). 0.7 s
  windup, then +15 % speed and up to 50 overheal for 10 s. Self only.
- **In this game:** REAL. `cvxPickMeUp` screen-edge vignette plus pink particle motes around the
  player. It has no 3D glow on the player model.

### Q Meddle (basic, 250 cr, 1 use, 5 s)
- **What it is:** A fragment thrown to the floor. It erupts after a short delay and decays
  everyone caught in the area.
- **Look and sound:** A spiky purple orb in flight, then a purple burst and a low pool of decay
  gas about 4 m across with shards. A glass shatter, then a hiss. Decay drains health.
- **How it behaves:** 0.75 s windup after it lands on the floor, 5 s duration, 90 HP max decay.
  Affects everyone in the radius, allies too, and does not go through walls.
- **In this game:** REAL. `cvxMeddleOrb` in flight, `cvxMeddleBurst` on landing, plus a zone. The
  zone is drawn by the shared open-cylinder builder, so from outside it can read as a dome.

### E Ruse (signature, 2 uses, 150 cr, 14 s alive / 6 s dead)
- **What it is:** Smokes placed from a tactical map, like Sky Smoke. Clove can also cast it while
  dead.
- **Look and sound:** Pale violet domes about 4 m across with a soft sparkle; the dead-cast
  domes are darker and grey. A soft puff. A cue plays before they fade.
- **How it behaves:** Placement from the map, 1 s windup, 14 s alive or 6 s if cast while dead.
  One charge while dead. 40 s cooldown. Blocks vision, not bullets.
- **In this game:** REAL. `cvxRuse` dome plus the smoke body.

### X Not Dead Yet (ultimate, 8 points, 10 s)
- **What it is:** After dying, Clove revives. After the revive they must get a kill or a damaging
  assist in the window or they die again.
- **Look and sound:** Pale white wisps rising from the body, purple butterflies, and a soft
  vignette; the revive itself is a rising white glow. A chime.
- **How it behaves:** Cast after death. 1.5 s revive windup, 2 s of intangibility at most, 10 s to
  get the kill. REACTIVATE to cancel early. The dead-cast smokes still work in the window.
- **In this game:** REAL. `cvxNotDeadYet` wisps and butterflies.

---

## Sage — Sentinel

Source: [Sage](https://valorant.fandom.com/wiki/Sage). Code: `sgx*` module. All four are **REAL**.
None of Sage's casts has a screenshot pass yet.

### C Barrier Orb (basic, 300 cr, 1 use, 40 s)
- **What it is:** A wall of ice segments that blocks movement and bullets, and gets stronger
  after 2 s.
- **Look and sound:** Four ice-blue translucent blocks in a line, 10.4 m long, 3 m tall and 0.4 m
  thick, with a bright edge and a frosty texture. A heavy ice crack on cast; a shatter sound per
  segment destroyed.
- **How it behaves:** Placed on the floor at the crosshair, up to 15 m. ALT FIRE (or C again)
  rotates it. 400 HP per segment, 600 once fortified after 2 s, 40 s. It stops bullets and
  blocks movement; a destroyed segment leaves a gap.
- **In this game:** REAL. `sgxBarrierWall` plus the segment/H P model in `abilities.js`
  `BARRIER` (4 segments, 400/600 HP, 2 s fortify, 40 s).

### Q Slow Orb (basic, 200 cr, 2 uses, 7 s)
- **What it is:** An orb thrown forward. It lands and makes a field that slows everyone inside
  and cuts dash speed.
- **Look and sound:** A pale blue-white orb in flight, then a frosted field about 3.5 m across
  with a soft rim and floating ice dust. A soft chime, then a quiet looping hum.
- **How it behaves:** The orb follows a short arc and breaks on horizontal ground. 7 s,
  50 % slow to everyone inside, allies and Sage included. It also slows dashes.
- **In this game:** REAL. `sgxSlowOrb` in flight, `sgxSlowField` for the field; the arc is the
  shared `SovaBolt.orb` path (server agrees).

### E Healing Orb (signature, free, 45 s cooldown, 5 s)
- **What it is:** A healing over time on Sage or one ally.
- **Look and sound:** A soft teal-green glow around the healed player with rising motes and a warm
  choir-like tone. The HUD health bar climbs.
- **How it behaves:** FIRE on a hurt ally (100 HP over 5 s), ALT FIRE to heal Sage herself. 45 s
  cooldown. Refused at full HP (the orb stays in hand).
- **In this game:** REAL. `sgxHeal` aura.

### X Resurrection (ultimate, 7 points, 3.3 s)
- **What it is:** Sage brings a dead teammate back at full health.
- **Look and sound:** A glowing jade crystal and a column of light rising from the body, with
  rings and drifting light beams. A choir-like swell, then a soft burst when the ally stands.
- **How it behaves:** Needs a visible dead ally within 12 m. 2 s channel, then 1.3 s for the body
  to rise. Interrupting the channel wastes the ult. The revived ally has 100 HP.
- **In this game:** REAL. `sgxResurrection` (veil, spirit, rings, beams).

---

## Cypher — Sentinel

Source: [Cypher](https://valorant.fandom.com/wiki/Cypher). Code: `cyx*` module (Trapwire, Cyber
Cage) and the `cyKey` kit. Trapwire and Cyber Cage are **REAL**. **Spycam and Neural Theft are
FAKE.**

### C Trapwire (basic, 200 cr, 2 uses, 20 HP)
- **What it is:** A wire stretched between two walls. An enemy who crosses it is slowed at once
  and then revealed if they do not destroy the device in time.
- **Look and sound:** A thin cyan wire with a small device at each end, a faint glow while armed.
  A short beep when it arms; a zap and a loud alarm when triggered; a red outline on the caught
  enemy.
- **How it behaves:** Placed between two walls, up to 15 m long, within 20 m. 0.7 s to arm. 50 %
  slow on contact, reveal after 0.9 s if the wire is not destroyed (20 HP). It can be picked up
  and re-placed; destroyed wires are gone.
- **In this game:** REAL. `cyxTrapwire` drawn by `cyWire` between the nearest walls, plus
  `cyxWireTrigger` for the zap and reveal.

### Q Cyber Cage (basic, 100 cr, 2 uses, 7.25 s)
- **What it is:** A cage tossed on the floor. Re-using the ability opens it: a hollow cylinder
  that blocks vision and beeps when an enemy walks through.
- **Look and sound:** A white-grey hollow open cylinder, about 3.72 m radius and 10 m tall, made
  of a wire mesh. A soft hiss when it opens and a short alarm blip when an enemy crosses the wall.
- **How it behaves:** Tossed as a projectile, invisible until activated (Cypher must look at it
  and press Q again). It blocks vision across the wall but not from inside to inside and not down
  through the open top. No slow. 7.25 s.
- **In this game:** REAL. `cyxCage` open-ended cylinder; the server models it as a hollow
  cylinder for line of sight too.

### E Spycam (signature, free, 1 HP, 15 s recall / 60 s destroyed)
- **What it is:** A camera placed on a wall. Cypher can look through it and fire a tracking dart
  that reveals the player it hits.
- **Look and sound:** A small camera body with a lens and a red light on the wall. A soft servo
  sound when placed, a low whirr while Cypher is watching, and a ping when the dart tags someone.
  The tagged enemy shows a red outline and is revealed again every 2 s.
- **How it behaves:** Placed on vertical terrain within 20 m. 1 HP, so any bullet breaks it.
  Watching takes over the view. The dart travels in a straight line. Recall gives a 15 s cooldown,
  destruction 60 s.
- **In this game:** **FAKE.** The client places a plain 0.25 m box. The camera model module
  `cyxCamPlace` and the dart visuals `cyxCamDart` exist but are never called. Online, the device
  row draws a slightly better body.

### X Neural Theft (ultimate, 7 points, 2 s / 6 s)
- **What it is:** Cypher downloads a dead enemy's brain and reveals every living enemy, twice.
- **Look and sound:** Cypher kneels at the body; a data pulse travels out from it and a hologram
  ring shows over the corpse. A digital scanning sound, then pings. Revealed enemies show a red
  outline.
- **How it behaves:** Needs a dead enemy within 18 m and in view. First reveal 2 s after the cast,
  second 6 s, each 1.6 s. Reveals through walls. Cypher's death does not cancel it.
- **In this game:** **FAKE.** The cast only schedules the two reveal pulses and two blips. No
  effect is drawn at the body: `cyxTheftCast` and `cyxTheftReveal` exist but are never called.

---

## Killjoy — Sentinel

Source: [Killjoy](https://valorant.fandom.com/wiki/Killjoy). Code: `kjx*` module plus
`server/src/devices.js`. Nanoswarm and Lockdown are **REAL**. **Alarmbot and Turret are FAKE.**

### C Nanoswarm (basic, 200 cr, 2 uses, 4.5 m, 5 s)
- **What it is:** A hidden nanoswarm grenade. Re-using the ability detonates it: a damaging field.
- **Look and sound:** A faint yellow-green device on the floor while hidden; when it triggers, a
  burst of magenta crystal spikes, then a magenta field with a teal edge. A sharp buzz and a
  crackle loop.
- **How it behaves:** Thrown and hidden, no timer until triggered. 1 s activation windup after the
  trigger, then 45 damage a second for 5 s in 4.5 m. It damages everyone, allies too. 20 HP, so it
  can be shot once it is visible.
- **In this game:** REAL. Field disc (`nanoMat` / `zoneGeo`) plus `kjxNanoActivate` / spikes;
  server values are 4.5 m, 5 s, 45/s, 1 s delay.

### Q Alarmbot (basic, 200 cr, 1 use, 20 HP)
- **What it is:** A small bot placed on the floor. It hunts the first enemy in range, chases them
  and explodes, applying Vulnerable.
- **Look and sound:** A small yellow robot with legs; it becomes visible and beeps when it spots
  someone, runs at them with a rising whine, then jumps and bursts. The victim gets a purple
  Vulnerable glow.
- **How it behaves:** Hidden until an enemy is within 5.5 m; enemies can see it within 7 m. It
  chases at speed, needs 2 m to explode, 0.5 s alert + 0.5 s windup, then Vulnerable 4 s in 3 m.
  It deactivates if Killjoy is more than 40 m away or dead.
- **In this game:** **FAKE.** The client places a plain 0.45 m box with an accent light. The bot
  model module `kjxAlarmbotPlace` exists but the player cast never calls it (the alert and boom
  sounds do play).

### E Turret (signature, free, 100 HP, 60 s cooldown if destroyed)
- **What it is:** A turret placed on the floor. It watches a cone and fires three-round bursts at
  enemies in it.
- **Look and sound:** A small yellow tripod turret with a lens and a rotating head. A servo sound
  on deploy, a lock-on beep, then gunfire in bursts; a spark burst and a broken metal sound when
  destroyed.
- **How it behaves:** 2.7 s deploy, 100° cone, 0.75 s lock, bursts of 3 shots every 1.375 s,
  damage falls with range (8 / 6 / 4 a shot at 0-20 / 20-35 / 35+ m). It tags players (slow).
  Deactivates if Killjoy is more than 40 m away or dead. Recall 20 s, destroyed 60 s.
- **In this game:** **FAKE.** The client places a plain 0.5 x 0.9 x 0.5 box. `kjxTurretDeploy`
  exists but is never called on the player cast; the 11 Dec audit also saw "TURRET DEPLOYED" with
  no model. The shots, damage and cone logic are real.

### X Lockdown (ultimate, 9 points, 13 s windup)
- **What it is:** A device that charges for 13 s, then detains every enemy in a huge radius.
- **Look and sound:** A dark tripod device with a yellow light fan, and a large translucent
  yellow ring on the floor at 32.5 m. A rising charge whine; enemies inside hear warning beeps;
  a hard pulse and a red restraint effect on detain.
- **How it behaves:** Placed at Killjoy's feet. 13 s windup, then a 0.15 s pulse detains enemies
  for 8 s. 200 HP, so enemies can shoot it to stop it.
- **In this game:** REAL. `kjxLockdown` device plus the 32 m floor ring; server windup 13 s,
  radius 32.5 m, detain 8 s.

---

## Chamber — Sentinel

Source: [Chamber](https://valorant.fandom.com/wiki/Chamber),
[Trademark](https://valorant.fandom.com/wiki/Trademark),
[Tour De Force](https://valorant.fandom.com/wiki/Tour_De_Force). Code: `chx*` module. All four are
**REAL**. Trademark and Rendezvous were seen in the 11 Dec sweep (the anchor's gold ring was not
visible at the sample time).

### C Trademark (basic, 200 cr, 1 use, 20 HP)
- **What it is:** A trap placed on the floor. An enemy in range is scanned, then the ground under
  them destabilises into a slowing field.
- **Look and sound:** A small gold tripod with a lens. A chime when armed, a rising scan tone, then
  a gold burst and a slow field of swirl dust about 6 m across. The slowed victim sees gold motes.
- **How it behaves:** 2 s to arm, scan radius 10 m, 0.9 s windup if the target stays in sight, then
  a 6 m slow field for 4 s (50 %, allies included). Deactivates if Chamber is more than 40 m away
  or dead. Recall 30 s, destroyed for good.
- **In this game:** REAL. `chxTrademarkPlace` + `chxSlowField` (gold motes); server values 2 s arm,
  10 m scan, 0.9 s windup, 6 m, 4 s.

### Q Headhunter (basic, 100 cr per bullet, up to 8)
- **What it is:** A custom heavy pistol with a scope, one bullet bought at a time.
- **Look and sound:** A gold-trimmed pistol in the hand, a bright gold bullet trail, a sharp crack
  with a ringing echo. Scoped view is 1.5x.
- **How it behaves:** Hitscan, 55 body / 159 head (project values), 8 bullets. Bullets are bought
  in the buy phase.
- **In this game:** REAL. Gold tracer plus the gold-trimmed gun model (`chxHeadhunterShot`,
  `chxGunGild`).

### E Rendezvous (signature, 1 use, 30 s cooldown, 50 HP)
- **What it is:** A teleport anchor placed on the floor. Chamber can teleport to it while in range.
- **Look and sound:** A gold ring anchor with a small lamp; a chime on placement, a rising whoosh
  and a gold flash on the teleport. The anchor is visible to everyone.
- **How it behaves:** Range 18 m, teleport takes 1.3 s. 50 HP, so it can be destroyed (no recharge
  that round). Recall from out of range. 30 s cooldown.
- **In this game:** REAL. `chxAnchorPlace` + `chxRendezvous`. Not clearly visible in the 11 Dec
  sample; it needs a timed shot at cast +0.2 s.

### X Tour De Force (ultimate, 8 points, 2.3 s equip)
- **What it is:** A summoned sniper rifle that kills with any upper-body hit. A kill leaves a slow
  field under the victim.
- **Look and sound:** A large gold-and-black rifle built from Chamber's tattoos, a heavy boom, and
  a gold slow field about 6 m across under the body for 4 s.
- **How it behaves:** 5 rounds, 0.9 shots a second, 150 body, high wall penetration, 2.3 s to
  equip. The slow affects everyone in the field, allies included.
- **In this game:** REAL. `chxTdfShot` / `chxTdfKill` plus the slow field; server `ULT.tdf`.

---

## Deadlock — Sentinel

Source: [Deadlock](https://valorant.fandom.com/wiki/Deadlock). Code: `dlx*` module. All four are
**REAL**. The Sonic Sensor landing flash and the Annihilation device were seen in the 11 Dec sweep.

### C Barrier Mesh (basic, 300 cr, 1 use, 30 s)
- **What it is:** A disc thrown forward that grows a web of nanowire barriers. It blocks movement,
  not bullets.
- **Look and sound:** A grey metallic disc that opens into a web of thin grey-white strands with
  glowing nodes, up to 10 m long and about 2 m tall. A metallic snap on landing and a low hum.
- **How it behaves:** Lands, then fortifies after 3 s. 320/680 HP before fortifying, 480/1200 after
  (outer/central nodes). 30 s. It stops players, not bullets.
- **In this game:** REAL. `dlxMeshDisc` in flight, `dlxBarrierMesh` when it lands.

### Q Sonic Sensor (basic, 200 cr, 2 uses, 20 HP)
- **What it is:** A sensor that listens for sound (steps, shots) and concusses the area.
- **Look and sound:** A small grey disc with an orange light. A ping when deployed, a loud
  concuss bang, and a shake on the victim's screen.
- **How it behaves:** Detects sound in its area; 0.5 s to concuss 2.5 s. 20 HP. It can be recalled
  and re-placed. Enemies inside hear a light version of its audio.
- **In this game:** REAL. `dlxSonicSensor` + `dlxSensorBlast`.

### E GravNet (signature, free, 60 s cooldown, 0.4 s windup)
- **What it is:** A net grenade that forces everyone caught to crouch and move slowly until they
  take it off.
- **Look and sound:** A violet energy net with a twisting web over the ground, about 6.5 m across,
  and a net over the victim. A humming whirr, then a net-strain sound as they remove it.
- **How it behaves:** 6.5 m, forced crouch, about 70 % slow until removed (1.5 s channel). It
  affects everyone, allies included. The net can be removed early.
- **In this game:** REAL. `dlxGravNet`; the forced crouch and slow are modelled on both sides.

### X Annihilation (ultimate, 7 points, 1.1 s windup, 10 s)
- **What it is:** A pulse of nanowires that catches the first enemy hit and pulls them along a
  wire in a cocoon. They die unless a teammate frees them.
- **Look and sound:** A blue spiral ribbon flying forward, then a blue cocoon of wire around the
  victim with a bright core. A rising whine, then a straining cable sound. The cocoon can be shot
  (600 HP).
- **How it behaves:** Range 40 m, windup 1.1 s, cocoon 10 s, detain 7 s. If the cocoon is not
  destroyed, the victim dies.
- **In this game:** REAL. `dlxAnnihilation` ribbon + `dlxAnniCocoon`; server `anni` with 600 HP.

---

## Vyse — Sentinel

Source: [Vyse](https://valorant.fandom.com/wiki/Vyse),
[Arc Rose](https://valorant.fandom.com/wiki/Arc_Rose). Code: `vyx*` module. All four are **REAL**,
though the un-triggered traps show only a small footprint ring to Vyse (by design). No Vyse cast
has a screenshot pass yet.

### C Razorvine (basic, 150 cr, 2 uses, 20 HP, 6 s)
- **What it is:** A nest of liquid metal that lands, turns invisible, and when activated becomes a
  large thorny nest that slows and damages anyone moving through it.
- **Look and sound:** While armed, a violet nest that grows into a tangled web of dark purple
  vines and gold thorns about 6 m across. A metallic scrape and a crackle; damage on the victim is
  per metre moved.
- **How it behaves:** Invisible after landing (enemies see it when close). Activation takes 0.2 s,
  lasts 6 s, 6.25 m radius, 10 damage per 1.25 m travelled, 15 % slow, and it concusses. 20 HP.
- **In this game:** REAL. `vyxRazorvine`; the placed nest shows a faint marker ring to Vyse only.

### Q Shear (basic, 200 cr, 1 use, 6 s)
- **What it is:** A hidden wall trap. When an enemy crosses it, a wall of liquid metal bursts out
  behind them and blocks the way.
- **Look and sound:** A small floor footprint while hidden; then a burst of black-violet metal
  blades forming a wall about 6 m long and 3 m tall, with glowing seams. A hard metallic slam.
  Enemies hear a quiet cue as they step into the trigger zone.
- **How it behaves:** Triggers when an enemy enters and leaves the zone. The wall is indestructible
  and lasts 6 s. Walls do not need to be nearby.
- **In this game:** REAL. `vyxShear` when triggered; the armed trap is a violet footprint ring.

### E Arc Rose (signature, 1 use, 2 s blind, 60 s cooldown if destroyed)
- **What it is:** A hidden rose placed on a surface. Re-using the ability flashes everyone looking
  at it.
- **Look and sound:** A small dark metal rose with a faint red light; it turns invisible after
  placement. On activation it opens with a bright white-violet flash and a sharp crack.
- **How it behaves:** Placed on a wall or the floor within view (ALT FIRE places it through the
  surface). Invisible until used; enemies see it when close. Blind 2 s to everyone in line of sight,
  allies included. Can be recalled or destroyed (60 s cooldown).
- **In this game:** REAL. `vyxArcRose` placed and `vyxArcRoseFlash` on activation.

### X Steel Garden (ultimate, 8 points, 4.4 s windup, 8 s)
- **What it is:** A torrent of metal thorns erupts around Vyse and jams the enemy's primary weapon.
- **Look and sound:** A storm of dark metal thorns bursting from the ground in a 28 m radius, with
  a red-violet glow and drifting metal petals. A grinding roar, then a metallic buzz on the
  victim's gun. A jammed player cannot fire the primary weapon.
- **How it behaves:** 4.4 s windup, radius 28 m, jams primaries for 8 s. Allies are not jammed.
- **In this game:** REAL. `vyxSteelGarden` (the jam is `jamUntil` on both sides).

---

## Code notes

- The offline client draws with per-agent modules: `asx*` Astra, `brx*` Brimstone, `cvx*` Clove,
  `hbx*` Harbor, `sgx*` Sage, `omx*` Omen, `kjx*` Killjoy, `cyx*` Cypher, `chx*` Chamber,
  `dlx*` Deadlock, `vyx*` Vyse. Viper has no module and uses the shared `a18*` gas builders.
- A module can exist and still not be called. That is the case for `hbxSurge`, `cyxCamPlace`,
  `cyxCamDart`, `cyxTheftCast`, `kjxAlarmbotPlace` and `kjxTurretDeploy`: the 5 fake abilities.
- Online, server effect rows are drawn by `a18NetMesh` (`A18VIS` table). It rebinds the same
  modules where it can, so most abilities look the same online. Kinds without a binding fall back
  to a flat ring, a box wall or a smoke sphere (Viper's pit and toxic screen are the clearest
  cases).
- The 11 Dec 2026 audit (`work/validation/ability_audit_2026_12_11.md`) lists four known visual
  defects that are not in the table above: Dark Cover is too bright, From the Shadows did not
  confirm its map click in the probe, Killjoy's turret had no model, and Thrash / Stealth Drone
  need drone input to show.
