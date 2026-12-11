# Ability reference, batch 2: Hush, Iso, Jett, KAY/O, Killjoy, Miks, Neon, Omen, Phoenix, Raze

Written 11 Dec 2026. Same tags as batch 1: `[wiki]` = number/rule from wiki.playvalorant.com (cross-checked against
`work/validation/ability_spec.md`); `[obs]` = seen in gameplay / ability preview footage, colour-and-shape fidelity
but not frame-measured; `[infer]` = reasoned from the mechanic. "code now" lines are real readings of `index.html`
and `server/src/agents18.js` at the time of writing.

---

## Hush (Controller) — sonic/quiet theme

### C Flow — 200 cr, 1 charge
- mech `[wiki]`: 0.75 s windup, a thrown orb that becomes a 4 m sound-dampening smoke; allies inside are silent
  (no footsteps, no reload sound) and enemies lose directional audio.
- look `[obs]`: a pale grey-violet dome with concentric ripple rings, silent on entry.
- code now: smoke dome + silence field.

### Q Flashbulb — 250 cr, 1 charge
- mech `[wiki]`: 0.5 s windup, a thrown bulb that flashes 1.5 s after landing, 3 m / 8 m falloff.
- look `[obs]`: a white-blue pop with a glass shard burst.
- code now: flash 1.5 s.

### E Displacement — free signature, 2 kills to recharge
- mech `[wiki]`: 0.8 s windup, a short blink that concusses 1.4 s around the arrival point.
- look `[obs]`: Hush folds into a vertical slice of air and reappears, leaving a ringing ring of dust.
- code now: dash/teleport + concuss.

### X Suspension — 8 points
- mech `[wiki]`: 6 s levitation field, 4 s levitate on enemies caught; they hang and cannot shoot accurately.
- look `[obs]`: a pale violet field with suspended debris floating.
- code now: levitate field; speeds are guesses (audit: UNVERIF).

---

## Iso (Duelist) — purple/black "contract" theme

### C Contingency — 200 cr, 1 charge
- mech `[wiki]`: a wall of energy that travels forward and absorbs one bullet per segment; ALT FIRE a slower,
  smaller wall. ~4.6 s at full size.
- look `[obs]`: a translucent violet plane with hard geometric edges and a bright outline.
- code now: wall travelling 30 m at 6 m/s.

### Q Undercut — 300 cr, 1 charge
- mech `[wiki]`: a thrown orb that applies Vulnerable + Suppress for 4 s to anyone hit.
- look `[obs]`: a violet orb with a black core, leaving a trail; on hit a purple ring and a black tether.
- code now: 4 s vuln + suppress.

### E Double Tap — free, 2 kills
- mech `[wiki]`: 1 s windup, 12 s focus; a kill during focus grants a 50 HP shield and refreshes the focus.
- look `[obs]`: violet energy gathers at Iso's hands, a shield ring appears on a kill.
- code now: 12 s, shield on kill.

### X Kill Contract — 7 points
- mech `[wiki]`: 2.9 s windup, drags a chosen enemy into a 36 m arena for a 13 s duel; the loser dies.
- look `[obs]`: the world desaturates to violet-black, both players are outlined, and the arena edge glows.
- code now: 36 m, 13 s, duel arena.

---

## Jett (Duelist) — wind

### C Cloudburst — 200 cr, 2 charges
- mech `[wiki]`: 2.5 s smoke that curves with Jett's movement while held; radius 3.35 m.
- look `[obs]`: a white-grey cloud, thin and streaky, moving with her.
- code now: steer-hold smoke 2.5 s.

### Q Updraft — 150 cr, 1 charge
- mech `[wiki]`: an instant upward impulse, ~0.6 s of lift, usable while moving.
- FP `[obs]`: she pushes down with both hands, a gust ring at her feet.
- code now: impulse 0.6 s.

### E Tailwind — free, 2 kills
- mech `[wiki]`: 1 s windup, 7.5 s window, 0.45 s dash; can be used while airborne.
- FP `[obs]`: leans forward, arms back, a white streak.
- code now: 1 s + 7.5 s + 0.45 s dash 11 m.

### X Blade Storm — 8 points
- mech `[wiki]`: 5 knives, 150 body / 50 leg? / 42 head? (spec: 150/50/42), FIRE throws one, ALT FIRE throws the
  rest as a burst; a kill refreshes all knives; ult ends when knives run out.
- FP `[obs]`: the hand holds a fan of five glowing kunai, arm across the body; each throw flicks the wrist.
- look `[obs]`: knives leave white wind trails; a kill bursts into wind.
- code now: 5 knives with the right damage table.

---

## KAY/O (Initiator) — robot, blue/white

### C FRAG/ment — 200 cr, 1 charge
- mech `[wiki]`: a grenade that sticks and pulses 4 times for 25-60 damage, suppress zones between pulses.
- look `[obs]`: a blue canister with a red light, then blue energy pulses expanding in rings.
- code now: 4 pulses 25-60.

### Q FLASH/drive — 250 cr, 2 charges
- mech `[wiki]`: 1.6 s (right-click 1.0 s) flash, 2.25 s blind; the ALT variant is a lob.
- look `[obs]`: a blue-white flashbang with a hard bright core and a blue ring.
- code now: 1.6 s, 2.25 s; no lob variant (audit).

### E ZERO/point — free, 50 s recharge
- mech `[wiki]`: 1 s windup, a suppression dagger in a ~12 m radius for 8 s; suppresses abilities.
- look `[obs]`: a blue blade stuck in the ground, radiating a blue suppression field with floating cubes.
- code now: 8 s suppression; no recharge.

### X NULL/cmd — 8 points
- mech `[wiki]`: 12 s overclock, pulses suppress 4 s per pulse, and on "downed" allies can stabilize him for
  1.5 s + 1.55 s reboot.
- FP `[obs]`: the chest core opens, blue light floods the camera, arms spread.
- code now: pulses, 4 s suppress, downed + stabilize.

---

## Killjoy (Sentinel) — yellow/black tech

### C Nanoswarm — 200 cr, 2 charges
- mech `[wiki]`: a hidden grenade; re-activate to trigger a 4.5 m swarm, 5 s, 45 HP/s.
- look `[obs]`: a small black-yellow canister; when active a churning yellow-green nanobot cloud with a bright core.
- code now: `xvzZone` volume since 0c410ad2; damage/duration match.

### Q Alarmbot — 200 cr, 1 charge
- mech `[wiki]`: 1.85 s deploy, detects at 5.5 m, 0.5 s alert, runs at 22.5 m/s, 0.5 s windup at 2 m, then
  Vulnerable 4 s; inactive if Killjoy is dead or 40 m away; 20 HP.
- look `[obs]`: a small black-yellow disc bot with a glowing red eye and a tiny antenna; on alert it pops open and
  legs out; on detonation a yellow burst + Vulnerable outline.
- code now: real model via `xvDevice('alarmbot')` + `kjxAlarmbotPlace/Alert/Boom`; mechanics match the wiki.

### E Turret — free, 45 s destroyed / 20 s recalled
- mech `[wiki]`: 2.7 s deploy, 100 HP, 100° cone, 3-shot bursts every 1.25 s, 8/6/4 damage by distance, 40 m
  active radius, tags enemies.
- look `[obs]`: a tripod turret that unfolds, a yellow scan cone, muzzle flashes.
- code now: model + cone + bursts match.

### X Lockdown — 9 points
- mech `[wiki]`: 13 s windup at 32.5 m, then detains every enemy inside for 8 s; 200 HP device, destroyable;
  the windup is visible to enemies and the ring pulses.
- look `[obs]`: a large black-yellow device that rises out of the ground, a tall yellow beam, a wide ground ring
  that pulses faster as the timer runs down; on detain, a yellow shockwave and the player's hands cuffed.
- code now: device + 13 s + 8 s detain; ring is a flat circle (`kjxLockdown`).

---

## Miks (Controller) — music/bass theme

### C M-pulse — 250 cr, 2 charges
- mech `[wiki]`: 1 s windup, a pulse that either concusses enemies in radius 2 s or heals allies (ALT toggles);
  the heal is 50 HP.
- look `[obs]`: concentric violet sound rings on the floor, pulsing with the beat.
- code now: offline always concusses AND self-heals 40 at any range (audit item 12).

### Q Harmonize — 200 cr, 1 charge
- mech `[wiki]`: 8 s link to the nearest ally granting a shared buff (heals over time).
- look `[obs]`: a pink waveform line between the two players.
- code now: nearest ally, self only offline.

### E Waveform — 100 cr, 2 charges
- mech `[wiki]`: a 16.75 s wall of sound that blocks vision and dampens.
- look `[obs]`: a standing wave of violet ripples, semi-transparent.
- code now: wall 16.75 s.

### X Bassquake — 8 points
- mech `[wiki]`: 1.6 s windup, a large low-frequency blast: slow + deafen 8 s in a wide radius.
- FP `[obs]`: Miks slams a speaker down, the camera judders.
- look `[obs]`: massive bass rings, screen distortion, dust jumping off the floor.
- code now: slow + deafen 8 s.

---

## Neon (Duelist) — electricity, blue

### C Fast Lane — 300 cr, 1 charge
- mech `[wiki]`: two energy walls that rise and travel forward, 4 s, block vision (not bullets).
- look `[obs]`: two parallel walls of blue lightning with heavy bloom.
- code now: walls fine (handoff note).

### Q Relay Bolt — 200 cr, 1 charge
- mech `[wiki]`: a bolt that bounces once and detonates, concuss 2.5 s in ~3.5 m.
- look `[obs]`: a blue-white spark ball with an arc trail.
- code now: bounce flight exists; skipping visual work per the audit.

### E High Gear — signature, fuel-gated (not charges)
- mech `[wiki]`: instant haste +35 % speed while fuel lasts (16 s full drain), slide on crouch, sprint; regen
  60 s from empty (6.25/s drain, 1.67/s regen); REACTIVATE to cancel.
- look `[obs]`: blue arcs crawl over Neon's arms and legs, hair lifts, faint crackle trail.
- code now: fuel numbers fixed; toggling matches. **Check: E must not be gated by a charge.**

### X Overdrive — 8 points, 20 s
- mech `[wiki]`: 20 s of a sustained electric beam fired from the hand, 18-10 body damage by distance, piercing;
  +35 % speed; the gun is hidden.
- FP `[obs]`: Neon holds one hand out flat, palm forward, fingers spread, arm slightly bent; the beam leaves the
  palm in a white core with blue arcs wrapping it; the other arm is down; no gun in frame.
- 3P `[obs]`: she leans back, one arm extended, blue arcs over the whole body.
- code now: `xOdShoot` replaces the gun; the beam is `neoxOverdriveBeam`; **the FP pose is the open question from
  the handoff — it must be a flat open hand, not a fist or a grip.**

---

## Omen (Controller) — shadow

### C Shrouded Step — 100 cr, 2 charges
- mech `[wiki]`: a marker then a 1.2 s teleport; can be used in the air; the shadow leaves a trail.
- look `[obs]`: a purple-black shadow form that collapses into smoke and reappears.
- code now: marker + 1.2 s; Omen C uses the Equip clip so the hand stays in view (09488a14).

### Q Paranoia — 250 cr, 1 charge
- mech `[wiki]`: a shadow projectile that nearsights (2 s) and deafens anyone it passes, through walls.
- look `[obs]`: a black crescent with purple edges, fast, leaving a smoke trail.
- code now: nearsight + deafen.

### E Dark Cover — 150 cr, 2 charges, 40 s recharge
- mech `[wiki]`: a smoke placed on the map at 15-40 m, 15 s, radius 4.1 m, can be made to travel.
- look `[obs]`: a dark purple-black sphere with star specks, sinking to the floor.
- code now: map placement + 15 s.

### X From the Shadows — 7 points
- mech `[wiki]`: 4 s of channel, then teleport to any point on the map; can be cancelled; enemies can see the
  shade.
- look `[obs]`: Omen becomes a black cloud with a purple core, and a shade of himself stands at the destination.
- code now: 4 s + shade.

---

## Phoenix (Duelist) — fire

### C Blaze — 150 cr, 1 charge
- mech `[wiki]`: a curved wall of fire, 8 s, 30 HP/s to enemies, heals Phoenix; it can be curved while held.
- look `[obs]`: an orange-yellow flame wall with ember particles, thick at the base.
- code now: wall with burn/heal.

### Q Hot Hands — 200 cr, 1 charge
- mech `[wiki]`: thrown fireball, 3.25 s pool at 60 HP/s, heals Phoenix, 0.75 s windup.
- look `[obs]`: an arcing fireball, then a fire pool with a low flame sheet.
- code now: pool + self-heal.

### E Curveball — 250 cr, 2 charges
- mech `[wiki]`: 0.6 s windup, a curved flash that blinds 1.5 s; can be curved around corners.
- look `[obs]`: a yellow-white orb with a flaring trail, bright flash on burst.
- code now: curve + 1.5 s.

### X Run It Back — 7 points
- mech `[wiki]`: 10 s; on death or expiry Phoenix returns to his mark with full HP; no kill credit.
- look `[obs]`: a burning orange marker on the ground and a fire aura on Phoenix; on return, a fire burst.
- code now: 10 s + return.

---

## Raze (Duelist) — explosives, orange

### C Boom Bot — 300 cr, 1 charge
- mech `[wiki]`: 5 s life, 60 HP, 30-80 damage on contact, runs at 5 m/s and can be shot.
- look `[obs]`: a small orange robot with a glowing eye, a red scan beam, then a blast.
- code now: model + blast.

### Q Blast Pack — 200 cr, 2 charges
- mech `[wiki]`: thrown satchel, 1.5 s arm, 20-50 damage, can be detonated for a boost; 5 s fuse.
- look `[obs]`: a small orange pack with a blinking light, then a big orange burst + shockwave.
- code now: 1.5 s arm, 20-50, boost.

### E Paint Shells — free, 2 kills
- mech `[wiki]`: a cluster grenade, 2.25 s fuse, 55-1 over 2.5-5.5 m, 4 sub-munitions.
- look `[obs]`: an orange shell with a paint trail, then four smaller bursts.
- code now: 2.25 s, 4 sub-munitions.

### X Showstopper — 8 points
- mech `[wiki]`: 1.4 s launcher equip, 10 s window, a rocket with 30-150 damage and a big radius.
- FP `[obs]`: Raze hoists a large orange launcher onto her shoulder, both hands.
- look `[obs]`: the rocket leaves a thick smoke trail, then a huge orange explosion and screen shake.
- code now: launcher + rocket.
