# Ability reference, batch 3: Reyna, Sage, Skye, Sova, Tejo, Veto, Viper, Vyse, Waylay, Yoru

Written 11 Dec 2026. Same tags as batch 1: `[wiki]` = number/rule from wiki.playvalorant.com (cross-checked against
`work/validation/ability_spec.md`); `[obs]` = seen in gameplay / ability preview footage, shape-and-colour fidelity,
not frame-measured; `[infer]` = reasoned from the mechanic. "code now" lines are real readings of `index.html` /
`server/src/agents18.js` at the time of writing.

---

## Reyna (Duelist) — purple soul energy

### C Leer — 250 cr, 2 charges
- mech `[wiki]`: 0.4 s windup, a short-lived eye that makes enemies who look at it unable to see anything but it
  (~1.6 s); 60 HP, shootable.
- look `[obs]`: a floating purple eye with a dark iris, a pulsing aura; the world darkens around it.
- code now: leer through terrain 10 m out, blind window matches.

### Q Devour — 200 cr, 2 charges (needs a soul orb)
- mech `[wiki]`: consume a soul orb to heal 50 HP over 3 s, overheal 10 s, capped at 150.
- look `[obs]`: purple threads pull from the orb into Reyna's chest.
- code now: 50 HP / 3 s + overheal.

### E Dismiss — free, needs a soul orb, 1.5 s
- mech `[wiki]`: 1.5 s of intangibility at 12 m/s; invisible to non-near enemies; cannot shoot.
- look `[obs]`: Reyna dissolves into a purple shimmer with dark streaks.
- code now: 1.5 s, 12 m/s, intangible.

### X Empress — 7 points
- mech `[wiki]`: a stim: faster fire, faster reload, faster Devour/Dismiss, and reveals enemies on a soul-orb kill.
- look `[obs]`: purple flames over her whole body, purple hair glow, a violet HUD tint.
- code now: stim + reveal.

---

## Sage (Sentinel) — jade/white

### C Barrier Orb — 300 cr, 1 charge
- mech `[wiki]`: a wall of 4 segments, 400 HP (600 for the first 3 s fortified), 40 s life; can be rotated before
  placing.
- look `[obs]`: a jade-green crystal wall with bright seams, cracking as it takes damage, shattering into shards.
- code now: segments + HP stages.

### Q Slow Orb — 200 cr, 2 charges
- mech `[wiki]`: a thrown orb that creates a 7 s slow field (50 %) inside ~7 m, no damage.
- look `[obs]`: a pale jade sphere that shatters into a low mist with floating crystals.
- code now: slow orb + field.

### E Healing Orb — free, 45 s recharge, 100 HP over 5 s
- mech `[wiki]`: FIRE on a damaged ally in line of sight, ALT FIRE to self-cast; 100 HP over 5 s; the heal pauses
  when the target takes damage; 45 s recharge.
- FP `[obs]`: Sage raises her right hand to chest height, palm up, and a jade orb about 12 cm across forms above
  the palm with a soft glow and a thin ring of light; the gun is lowered but still in frame. When the heal lands
  she pushes the palm forward and the orb leaves as a streak.
- 3P `[obs]`: she stands with one arm raised, the orb hovering, and a steady jade glow.
- look `[obs]`: the orb is a soft jade-green sphere with a white core, not a spinning effect; the healed ally gets
  a jade aura hugging the body (roughly torso height) plus a handful of slow rising motes for the whole 5 s, and
  a thin beam from Sage's palm to the target at the start and end. No explosion.
- audio `[obs]`: a soft rising chime on cast ("Healing you"), a gentle loop while it heals.
- code now: `sgOrb` in `work/sage_fx_runtime.js` / index.html draws a jade orb + auras + rising motes (20 frames
  in a row of notes). The hand pose is a generic FP cast clip. **Gap flagged in the handoff: the orb reads as
  "only sparkles"; the orb body and the palm pose are what to check.**

### X Resurrection — 7 points
- mech `[wiki]`: 2 s cast + 1.3 s revive on a fallen ally; the ally returns with 100 HP; Sage can be interrupted.
- look `[obs]`: jade light gathers into a ring on the floor, the ally's body lifts as light coalesces, then a
  jade flash.
- code now: 2 + 1.3 s.

---

## Skye (Initiator) — nature/light

### C Regrowth — 150 cr, 1 charge
- mech `[wiki]`: hold to heal allies in front for 20 HP/s up to 100 pooled; cannot heal herself.
- look `[obs]`: green-gold light from her hand in a cone, leaves drifting.
- code now: 20 HP/s, 100 pool, no self.

### Q Trailblazer — 300 cr, 1 charge
- mech `[wiki]`: take control of a Tasmanian-tiger-like creature (6 s, 80 HP), FIRE to lunge and concuss 2.5-4 s.
- look `[obs]`: a green translucent animal with glowing eyes, leaving a grass trail.
- code now: controlled creature + concuss.

### E Guiding Light — 250 cr, 2 charges, 50 s recharge
- mech `[wiki]`: a hawk that can be steered and detonated as a flash (1-2.25 s); 2 charges; 50 s recharge.
- look `[obs]`: a bright white-green bird of light, then a blooming flash.
- code now: steer + flash.

### X Seekers — 8 points
- mech `[wiki]`: 3 seekers that hunt the nearest enemies, on contact nearsight 3 s and slow 5 s at 60 %; 120 HP
  each, 15 s life.
- look `[obs]`: green tentacled orbs with glowing cores flying low.
- code now: 3 seekers, nearsight + slow.

---

## Sova (Initiator) — blue/white archery

### C Owl Drone — 400 cr, 1 charge
- mech `[wiki]`: control for 7 s (100 HP), FIRE a dart that reveals hit enemies for 5 s.
- look `[obs]`: a small blue drone with a camera eye and a dart barrel.
- code now: drone + dart + 5 s reveal.

### Q Shock Bolt — 150 cr, 2 charges
- mech `[wiki]`: an arrow that bounces twice, 1-75 damage by distance, 2 charges.
- look `[obs]`: a blue-white electric arrow with a crackling trail.
- code now: bounces + falloff.

### E Recon Bolt — free, 50 s recharge
- mech `[wiki]`: an arrow that sticks and reveals enemies in line of sight within 30 m, pulsing 3 times, 20 HP.
- look `[obs]`: a blue arrow in the wall emitting expanding sonar rings.
- code now: 30 m, 3 pulses.

### X Hunter's Fury — 8 points
- mech `[wiki]`: 3 shots of a bow that pierce walls, 80 damage each, 1 s reveal, 6 s window.
- FP `[obs]`: a huge energy bow drawn with both arms, blue light along the string.
- look `[obs]`: a thick blue-white beam per shot with a shockwave at the wall.
- code now: 3 wall-piercing shots.

---

## Tejo (Initiator) — missiles/drone, orange

### C Stealth Drone — 400 cr, 1 charge
- mech `[wiki]`: 0.4 s windup, take control (6 s), FIRE to reveal and suppress (8 s) in a radius; 42 HP.
- look `[obs]`: a small orange drone with a single eye; on suppress, an orange scan ring.
- code now: pops at the crosshair after 0.4 s — no control (audit item 7); suppress 8 s matches.

### Q Special Delivery — 200 cr, 1 charge
- mech `[wiki]`: 0.9 s windup, a bouncing grenade, 20-35 damage + concuss 2.5 s; ALT for a straight throw.
- look `[obs]`: an orange canister bouncing with a blinking light, then two blasts.
- code now: 20-35, no bounce variant.

### E Guided Salvo — 150 cr, 2 charges
- mech `[wiki]`: map-placed strike, 3 missiles of 50-65 each, 1.25 s windup.
- look `[obs]`: three orange missiles falling in a line with smoke trails and staggered explosions.
- code now: map placement + 3 missiles.

### X Armageddon — 9 points
- mech `[wiki]`: 3.08 s windup, a map-wide line of 4 strikes of 60 damage.
- look `[obs]`: a corridor of orange explosions marching along the line, heavy shake.
- code now: 60 x4 on the map.

---

## Veto (Duelist) — nullification, black/white

### C Crosscut — 200 cr, 2 charges
- mech `[wiki]`: a 1.6 s barrier/dash that cuts through utility and dashes forward, destroying projectiles.
- look `[obs]`: a black-and-white slash arc that erases what it touches.
- code now: 1.6 s.

### Q Chokehold — 200 cr, 1 charge
- mech `[wiki]`: a thrown device that decays 75 HP over 4.5 s in a radius.
- look `[obs]`: a black orb with a white rim, leaving a dark pool.
- code now: 4.5 s decay 75.

### E Interceptor — free, 9 s active, 45 s destroyed / 20 s recalled
- mech `[wiki]`: place a device, REACTIVATE to activate it for 9 s; it shoots down projectiles in a ~10 m radius.
- look `[obs]`: a small black disc with a white eye; when active, a white scan ring and thin beams.
- code now: always active for 30 s (audit item 8).

### X Evolution — 7 points
- mech `[wiki]`: 1 s windup, 7 s of healing 40 HP/s and a barrier while channeling (total ~12 s).
- look `[obs]`: white light spiralling into Veto, black tendrils below.
- code now: 40 HP/s matches.

---

## Viper (Controller) — toxic green

### C Snake Bite — 300 cr, 1 charge
- mech `[wiki]`: a grenade that leaves a 6.5 s acid pool at 12.5 HP/s plus Vulnerable 2 s.
- look `[obs]`: a green acid splash with bubbling pools.
- code now: 6.5 s, 12.5/s, vuln 2 s.

### Q Poison Cloud — 200 cr, 1 charge
- mech `[wiki]`: a gas emitter that can be re-used; creates a green toxic cloud (fuel-gated), 4.1 m.
- look `[obs]`: a heavy green cloud, dense at the bottom.
- code now: fuel-gated cloud.

### E Toxic Screen — free
- mech `[wiki]`: a long green wall of gas, fuel-gated, ~30 m.
- look `[obs]`: a tall green wall with a wavy top edge.
- code now: 30 m wall (tscreen).

### X Viper's Pit — 9 points
- mech `[wiki]`: a large green cloud that hides enemies' minimap, drains fuel, 6 s windup; enemies inside get
  decayed vision.
- look `[obs]`: a huge green dome that swallows the site, with a glowing green core marker.
- code now: pit; 6 s windup not modelled (audit: UNVERIF).

---

## Vyse (Sentinel) — metal/rose, gold-red

### C Razorvine — 150 cr, 2 charges
- mech `[wiki]`: a stealth vine; INTERACT to activate it into a zone for 6 s that deals 10 damage per 1.25 m
  travelled and slows 15 %.
- look `[obs]`: a red-gold thorned vine on the ground; when active, a growing bramble field.
- code now: live DPS zone from landing, 15/s for 30 s (audit item 9).

### Q Shear — 200 cr, 1 charge
- mech `[wiki]`: a thrown blade that sticks and, on re-activation, forms a wall of metal.
- look `[obs]`: a gold blade with a red glow, then a wall of metal shards.
- code now: wall.

### E Arc Rose — free, 45/20 s recharge
- mech `[wiki]`: a flash rose placed on a wall, re-activate to flash (2 s).
- look `[obs]`: a red-gold flower of metal; on trigger a bright white flash with petals.
- code now: flash 2 s.

### X Steel Garden — 8 points
- mech `[wiki]`: 4.4 s windup, a field that jams (disables) the primary weapon of enemies inside for 8 s.
- look `[obs]`: a growing garden of metal thorns and roses, with a red-gold field.
- code now: 4.4 s windup; earlier flat ring. **Gap flagged in the handoff: never checked for a flat effect.**

---

## Waylay (Duelist) — light/prism

### C Saturate — 300 cr, 1 charge
- mech `[wiki]`: 0.6 s windup, a burst that hinders (slows + reduces) 3 s in a cone.
- look `[obs]`: a prismatic fan of light, cyan-white.
- code now: hinder 3 s.

### Q Lightspeed — 300 cr, 1 charge, two dashes
- mech `[wiki]`: FIRE to dash forward twice, ALT FIRE once; only the first can launch upward; 0.45 s per dash.
- look `[obs]`: two bright streaks with prism trails; the character is a blur.
- code now: one 11 m dash offline; online one merged 18 m dash (audit item 6).

### E Refract — free, 8 s charged, 2 kills
- mech `[wiki]`: place a light marker, re-activate within 8 s to return to it and become briefly invulnerable.
- look `[obs]`: a floating shard of light; on return a prism burst.
- code now: marker 8 s.

### X Convergent Paths — 8 points
- mech `[wiki]`: 1.6 s windup, a beam of light that hinders 6 s in a line and grants Waylay +10 % speed for 7 s.
- look `[obs]`: a wide white-cyan beam with prismatic edges.
- code now: 1.6 s, hinder 6 s.

---

## Yoru (Duelist) — dimension/blue

### C Fakeout — 200 cr, 1 charge
- mech `[wiki]`: a decoy that walks forward and, when shot or on expiry, flashes 2 s; 150 HP; 10 s life.
- look `[obs]`: a blue hologram of Yoru with a flicker and a step sound.
- code now: decoy + flash.

### Q Blindside — 250 cr, 2 charges
- mech `[wiki]`: 0.6 s windup, thrown, bounces off a surface then flashes 1.5 s.
- look `[obs]`: a blue cube/bolt that bounces with a ringing sound, then a bright flash.
- code now: pops at the crosshair after 0.6 s, no throw/bounce (audit item 11).

### E Gatecrash — free, 20 s, 2 kills
- mech `[wiki]`: place a gate, re-activate to teleport; ALT sends a fake gate that makes a sound.
- look `[obs]`: a blue portal ring with a swirling dimension inside.
- code now: gate + fake + 20 s.

### X Dimensional Drift — 8 points
- mech `[wiki]`: 10 s of invisibility + speed in another dimension, can peek; enemies hear the shift.
- look `[obs]`: the world desaturates to blue-black, Yoru is translucent, a mask overlay.
- code now: 10 s drift.
