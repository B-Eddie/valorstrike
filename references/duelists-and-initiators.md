# Duelist and Initiator agents — reference sheet

Reference for the 15 Duelist and Initiator agents in the game: what each ability is in real
VALORANT, what it must look and sound like, how it behaves, and whether this project already
draws a real effect for it.

- Sources: the official VALORANT site (playvalorant.com agent pages) and the official VALORANT
  wiki (wiki.playvalorant.com ability pages), read on 14 Dec 2026. Each agent heading cites its
  pages; a wiki ability page is cited where a number comes from it.
- Code check: `index.html` (offline client effect modules — `jfx*`, `xCb*`, `blz*`, `phx*`,
  `rey*`, `rz*`, `rs*`, `svx*`, `bc*`/`a18QuakeBlast`, `skx*`, `yox*`, `isox*`, `neox*`,
  `wayx*`, `fdx*`, `gkx*`, `kad*` — and the shared `a18*` builders), plus the server tables in
  `server/src/agents18.js` (`A18`), `server/src/abilities.js`, `server/src/devices.js`,
  `server/src/ults.js` and `server/src/kits.json`.
- The check below describes the **caster's own view** in the client. Some remote or online
  copies still fall back to a generic shape from the `A18VIS` table; those lines say so.
- Fidelity notes (how close a drawn effect is to Riot's art) come from
  `work/ability-ledger.md` and `work/agents18-notes.md`. "REAL" here means a dedicated effect
  module exists — not that it matches the reference clip pixel for pixel.

**Legend for the "In this game" line**

| Word | Meaning |
|---|---|
| **REAL** | The game builds a dedicated effect module for this ability (shape, colour, motion, often sound). |
| **FAKE** | No real effect. The player sees a plain orb, a flat ring, or nothing that looks like the thing. |

**Fake abilities in this build: 3 of 60** (4 ability slots for each of the 15 agents).

| Agent | Ability | What the player sees now |
|---|---|---|
| KAY/O | C FRAG/ment | A thrown glowing orb, then two flat expanding rings and a fireball per pulse. No canister body, no stuck fragment. |
| KAY/O | E ZERO/point | A thrown orb, then one flat expanding ring. No knife stuck in the ground, no suppression dome. |
| KAY/O | X NULL/cmd | One faint fixed ring and one expanding ring on the floor. No dome, no lightning, no body overload. |

Everything else in this sheet has a real module. Many are stylised primitives, not Riot's VFX.

---

## Jett — Duelist

Sources: [Jett (official)](https://playvalorant.com/en-us/agents/jett/) ·
[Jett (wiki)](https://wiki.playvalorant.com/en-us/Jett).
Code: `jfx*` module (Updraft, Tailwind), `xCbCloud`/`vendor/cloudburst.cjs` (Cloudburst),
kunai viewmodel + thrown-knife path (Blade Storm). All four are **REAL**.

### C Cloudburst (basic, 200 cr, 2 charges)
- **What it is:** A small cloud projectile thrown forward. It becomes a round smoke ball when it
  hits a surface or after its flight time runs out.
- **Look and sound:** A pale blue-grey glassy sphere with a bright rim and soft wind streaks
  inside, about 3.35 m across. It swells in place, holds for about 2.5 s, then vanishes at once.
  An airy whoosh on the throw and a soft pop and hiss when it bursts.
- **How it behaves:** Thrown from the hand. Holding the ability key curves the flight; letting go
  restores gravity. It bursts on the first wall or floor it meets, and at the end of its flight
  time. The smoke blocks sight for both teams, stops bullets' view only (no damage), and is not
  destroyed by gunfire. Two charges.
- **In this game:** REAL. `vendor/cloudburst.cjs` flies the projectile (shared with the server),
  and `xCbCloud` draws the blue-grey sphere. The server smoke row keeps human occlusion. The
  interior wind streaks and the throw swirl rings are not drawn.

### Q Updraft (basic, 150 cr, 1 charge)
- **What it is:** Jett launches herself straight up into the air. No damage, no effect on anyone
  else.
- **Look and sound:** A short burst of white wind under her feet, with a small dust ring on the
  floor and a quick upward whoosh. She rises about 6 m, hangs a moment, then falls normally.
- **How it behaves:** Instant, self only, works while standing or moving. It is not stopped by
  walls (it is vertical), and it does not break the floor or ceiling. One charge.
- **In this game:** REAL. `jfxUpdraft` builds the wind burst under the feet and the camera gets
  the vertical impulse.

### E Tailwind (signature, free, 2-kill reset)
- **What it is:** Jett prepares a dash, then dashes forward (or in the direction she is moving).
  It works in the air.
- **Look and sound:** Wind gusts around her legs and a pale streak behind her path; other players
  see a bright flash of her hair. A short sharp wind sound at the dash.
- **How it behaves:** About 1 s prepare time, then 0.45 s of dash covering about 11 m. Walls stop
  the dash. Self only. The charge comes back after 2 kills.
- **In this game:** REAL. The dash runs on the shared motor (0.45 s, wall-clamped) and
  `jfxTailwindDash` draws the streak between the start and end points.

### X Blade Storm (ultimate, 8 points)
- **What it is:** Jett draws five throwing knives. A body hit does 50, a head hit kills. Kills
  refill the knives.
- **Look and sound:** Silver kunai with a cyan glow, one in each hand; on the throw, blue-white
  wind arcs and a thin cyan tracer. A metallic draw sound and a ding on a hit.
- **How it behaves:** FIRE throws one knife; ALT FIRE throws all that are left (with falloff past
  12 m). Full accuracy while running and in the air. Knives refresh on a kill, not on alt-fire
  kills. Lasts until the knives are used or Jett dies.
- **In this game:** REAL. The ult swaps the gun for the kunai pair (captured in `jbs` frames) and
  the thrown knife is a real projectile with the ult's damage. The thrown-knife flight has not
  been captured in an online two-client run.

---

## Phoenix — Duelist

Sources: [Phoenix (official)](https://playvalorant.com/en-us/agents/phoenix/) ·
[Phoenix (wiki)](https://wiki.playvalorant.com/en-us/Phoenix). Code: `blazeWall`/`blz*`
(Blaze), `phxHotHands` (Hot Hands), `xCbOrb`/`xCbRing` (Curveball), `phxRib*` (Run It Back).
All four are **REAL**.

### C Blaze (basic, 150 cr, 1 charge)
- **What it is:** A wall of fire that runs forward along the ground, blocks vision and burns
  everyone who stands in it. It also heals Phoenix.
- **Look and sound:** A coral-orange flame sheet with a jagged top, a bright base and slow
  scrolling swirls, about 1 to 21 m long and 5.5 m tall. A roaring fire loop while it burns.
- **How it behaves:** FIRE sends it forward; HOLD FIRE bends the path toward the crosshair. It
  runs along the floor, passes through some terrain, and lasts about 8 s. It damages enemies,
  allies (reduced) and Phoenix is healed instead of hurt. One charge.
- **In this game:** REAL. `blazeWall` (which calls `phxBlaze`) draws the flame sheet and the same
  wall blocks sight for the server. The wall is straight only: the curve while holding fire is
  not modelled, and there is no arm flame or rising animation.

### Q Hot Hands (basic, 200 cr, 1 charge)
- **What it is:** A thrown fireball that makes a round fire zone where it lands. It burns
  everyone and heals Phoenix.
- **Look and sound:** A glowing orange ball that arcs out of the hand, then a molten pool with
  bright vein cracks that slowly flows, about 4.5 m across, for about 4 s. Crackling fire.
- **How it behaves:** FIRE throws it overhand, ALT FIRE lobs it underhand. It lands on the floor
  and spreads to full size in about 0.75 s. 60 damage a second to enemies, reduced to allies and
  Phoenix heals. It does not go through walls; it fills the floor where it lands.
- **In this game:** REAL. `phxHotHands` draws the molten pool with vein cracks for the player, the
  bots and online fire rows. The thrown fireball with its trail is not drawn: the pool appears at
  the landing point.

### E Curveball (signature, 250 cr, 2 charges, 2-kill reset)
- **What it is:** A thrown flash that curves left or right and pops after a delay, blinding
  anyone who looks at it.
- **Look and sound:** A red-orange swirling flare with a hot core and a streak, a thin white ring
  at the pop, and an orange wash over the screen of a blinded player. A whoosh, then a sharp pop.
- **How it behaves:** FIRE curves it left, ALT FIRE curves it right. It pops 0.6 s after the
  throw and blinds for 1.5 s, falling off with angle. Walls block it. It flashes allies too. Two
  charges, 2-kill reset.
- **In this game:** REAL. `xCbOrb` draws the orb, `xCbRing` the pop, and the offline player and
  bot get the orange-tinted flash screen. The orb is flat concentric discs (no swirl), and the
  online flash path does not use the Phoenix tint.

### X Run It Back (ultimate, 7 points)
- **What it is:** Phoenix marks a spot. If he dies during the next 10 s he comes back at the mark
  with full health, and the death does not count.
- **Look and sound:** A burning orange-gold flame marker on the floor, plus a flaming outline on
  Phoenix while it is active. A warm whoosh on the cast; a burst at the marker when he returns.
- **How it behaves:** The marker is placed where he stands. It lasts 10 s. On death or at the end
  of the timer he returns to it at full HP. Self only. The killing shot in Run It Back gives no
  ult point to the enemy.
- **In this game:** REAL. `phxRibMarker` draws the marker, `phxRibReturn` and `phxRibDeath` draw
  the return and death bursts. The server sends the explicit return and death events.

---

## Reyna — Duelist

Sources: [Reyna (official)](https://playvalorant.com/en-us/agents/reyna/) ·
[Reyna (wiki)](https://wiki.playvalorant.com/en-us/Reyna). Code: `rey*` module
(`reySoul`, `reyLeerCast`, `reyDevour`, `reyDismiss`, `reyEmpressCast`), plus `server/src/reyna.js`.
All four are **REAL**.

### C Leer (basic, 250 cr, 2 charges)
- **What it is:** A destructible floating eye that nearsights every enemy who looks at it.
- **Look and sound:** A violet-magenta eye with a bright iris and smoke petals, about the size of
  a head, floating at eye height. A soft hum and a sting when it pops. A nearsighted enemy sees a
  heavy purple vignette with a small clear centre.
- **How it behaves:** Thrown forward and held in the air for 15 m. 0.4 s windup, then 1.6 s of
  nearsight to enemies who have line of sight to it. It has 60 HP and can be shot down. Enemies
  only; no range limit on the blind. Two charges.
- **In this game:** REAL. `reyLeerCast` draws the eye and the pop. The screen effect is the
  shared purple nearsight overlay (`#xNs`); the full-screen blur was removed for performance.
  The online eye is reported as too large and is not accepted yet.

### Q Devour (signature, 200 cr, shares 2 charges with Dismiss)
- **What it is:** Reyna eats a Soul Orb to heal; extra health becomes overheal.
- **Look and sound:** A purple orb pulled toward her by a magenta tether, then a purple glow on
  her body. A wet, low drain sound.
- **How it behaves:** Needs a Soul Orb (dropped when she kills, or for enemies who die near her,
  for 3 s). Heals 50 HP over 3 s (2.5 s in Empress). Overheal lasts 10 s and caps at 150. The
  tether breaks if a wall comes between her and the orb. Self only.
- **In this game:** REAL. `reySoul` draws the orb on the ground, `reyDevour` the tether and the
  pull. The heal amount follows the server (`XDEV`, 50 HP).

### E Dismiss (signature, same 2 charges as Devour)
- **What it is:** Reyna becomes an intangible purple streak and moves fast. She cannot shoot.
  Reactivate to cancel early.
- **Look and sound:** A purple shimmer with an afterimage trail. From outside, other players see
  a purple ring on the floor and a glow around her body for 1.5 s. A soft rush of air.
- **How it behaves:** 1.5 s of travel at 12 m/s. She is invisible and cannot be hit; she can move
  through walls and through players. Self only. It needs a Soul Orb.
- **In this game:** REAL. `reyDismiss` draws the trail and the shimmer. The remote copy in P2P
  used to be only a ring; the module now draws the same effect at the relayed point.

### X Empress (ultimate, 7 points)
- **What it is:** A combat stim that lasts until death. Reyna fires and reloads faster, sees
  further, and her Devour and Dismiss become free and endless.
- **Look and sound:** A violet aura and glowing eyes; purple energy wisps curl in from the screen
  edges in first person. A low choir-like swell on the cast.
- **How it behaves:** +10 % equip, fire rate, reload and recovery. Devour heals to 150 and does not
  use charges. Ends on death or at the end of the round. Self only.
- **In this game:** REAL. `reyEmpressCast` draws the aura and the HUD chip; the +10 % fire rate and
  the free orbs run in the shared code (`J.emp`).

---

## Raze — Duelist

Sources: [Raze (official)](https://playvalorant.com/en-us/agents/raze/) ·
[Raze (wiki)](https://wiki.playvalorant.com/en-us/Raze). Code: `rs*` and `rz*` modules
(`rsBotMesh`, `rzFire`, `rsBoom`), devices in `server/src/devices.js`. All four are **REAL**.

### C Boom Bot (basic, 300 cr, 1 charge)
- **What it is:** A small rolling bot that chases the first enemy it sees and explodes on contact.
- **Look and sound:** A dark teal faceted body with an orange belt and side panels and a glowing
  yellow face, about knee height. It rolls on the floor and leaves a faint trail. A loud warning
  beep when it locks on, and a boom on the explosion.
- **How it behaves:** It runs forward, turns at walls, and looks in a 15 m frontal cone. It
  explodes within 2.5 m of an enemy after 0.6 s. 30 to 80 damage inside 2 m, falling to 6 m. 60
  HP, 5 s life, and it can be shot. It never hurts allies. One charge.
- **In this game:** REAL. `rsBotMesh` builds the bot body, and the server hunts and explodes it
  (60 HP, 6 m/s). The body is low-poly and did not read as the reference in the last capture.

### Q Blast Pack (basic, 200 cr, 2 charges)
- **What it is:** A satchel that sticks where it lands and can be detonated to throw things away
  from it, Raze included.
- **Look and sound:** A small flat red-orange pack with a blinking light. On the blast, a hard
  yellow-white flash, star-shaped blades and sparks. A short beep, then a bang.
- **How it behaves:** It sticks to the first surface it touches. It arms after 1.5 s and goes off
  after 5 s or on the recast. Everyone within 5 m is launched away (Raze and allies too); enemies
  take 50 inside 2 m falling to 20 at 5 m, only after it arms. 20 HP, can be shot. Two charges.
- **In this game:** REAL. The pack is thrown on the shared arc, sticks, and pops with `rzFire`
  ("pack"). The server sends the detonation event, so all clients see the same blast.

### E Paint Shells (signature, free, 2-kill reset)
- **What it is:** A grenade that bursts into four damaging sub-munitions.
- **Look and sound:** A lobed orange-red fireball with a yellow core and a ragged orange ground
  splat with teal sparks. A dull thump, then four smaller cracks.
- **How it behaves:** It bursts 2.25 s after the throw (55 inside 2.5 m falling to 1 at 5.5 m),
  then drops 4 sub-munitions 0.667 s later, each 5.25 m. It damages everyone, allies included.
  FIRE throws, ALT FIRE lobs. 2-kill reset.
- **In this game:** REAL. `rzFire` ("paint") draws the fireball and the splat. The online path
  plays it for other players on the server burst event; the caster draws it locally.

### X Showstopper (ultimate, 8 points)
- **What it is:** A rocket launcher with one rocket. It explodes on any surface.
- **Look and sound:** The launcher replaces the gun. The rocket flies with an orange trail and
  makes a big orange fireball with a cyan-white flash halo and a pink ground splat. A launch
  thump and a heavy boom; the blast pushes Raze back.
- **How it behaves:** One rocket in a 10 s window, 1.4 s equip. 150 damage inside 4 m, falling to
  30 at 7 m, x10 against devices. It hurts Raze (reduced), not allies. It stops at walls.
- **In this game:** REAL. The rocket is a real projectile; the detonation uses `rzFire` ("show").
  The remote detonation event is wired for other players but has not been captured in a two-page run.

---

## Neon — Duelist

Sources: [Neon (official)](https://playvalorant.com/en-us/agents/neon/) ·
[Neon (wiki)](https://wiki.playvalorant.com/en-us/Neon). Code: `neox*` module (`neoxFastLane`,
`neoxRelayBolt`, `neoxOverdrive`, `neoxOverdriveBeam`), slide trail `xSlideTrail`, neon fuel in
`server/src/agents18.js`. All four are **REAL**.

### C Fast Lane (basic, 300 cr, 1 charge)
- **What it is:** Two parallel walls of static energy that run forward and block vision.
- **Look and sound:** Two blue-cyan crackling walls, 3.5 m apart, up to 46.5 m long and about
  3.5 m tall, with electric arcs crawling over them. An electric hum that changes pitch just
  before they vanish.
- **How it behaves:** They start just ahead of her and extend until they hit a surface. They last
  4 s, then dissolve from her end over 2 s. They block sight and stop bullets' view but deal no
  damage. They stop at walls but can pass over low terrain. Allies and enemies can both use them.
- **In this game:** REAL. `neoxFastLane` draws the crackling walls and the server sends them as a
  wall row with yaw. The soft flowing field vs the reference's flame tongues is an open gap.

### Q Relay Bolt (basic, 200 cr, 1 charge)
- **What it is:** A bolt that bounces once and concusses everyone near each impact point.
- **Look and sound:** A blue energy orb with arcs around it and a thin trail. A zap at the throw
  and a crack at each burst, then a low ringing while the zone holds.
- **How it behaves:** It flies, bounces off the first surface, and leaves a 5 m zone under each
  impact. Each zone bursts 1 s after impact and concusses for 2.5 s. It hits **every** agent in
  the zone, including Neon and her allies, through terrain. One charge.
- **In this game:** REAL. `neoxRelayBolt` draws the orb, the trail and the zone; the burst and the
  concuss (caster included) run in the shared code and on the server.

### E High Gear (signature, free, fuel-driven)
- **What it is:** Neon sprints on electricity and can slide (ALT FIRE). The slide charge comes
  back after 2 kills.
- **Look and sound:** Blue electricity around her body and motion lines; the slide leaves a
  crackling trail on the floor. A rising electric whine while she runs and a scrape on the slide.
- **How it behaves:** It drains fuel (100 fuel, about 16 s of running, 60 s to refill). About
  +35 % speed. The slide is 0.6 s, about 7 m, crouch height, and ends High Gear. She can fire
  during the slide. Reactivate to cancel. The slide resets after 2 kills.
- **In this game:** REAL. The slide uses the calibrated 0.6 s / 7 m profile and `xSlideTrail`
  draws the trail. Sliding is a straight dash and does not lower her hitbox.

### X Overdrive (ultimate, 8 points)
- **What it is:** A hitscan lightning beam from her hands. It fires while she sprints and goes
  through agents, not walls.
- **Look and sound:** Thick blue-white lightning from both hands, a hot muzzle flare, and
  crackling blue-white bars down the edges of the screen while the ult runs. A continuous electric
  roar.
- **How it behaves:** 40 rounds, infinite reserve, 20 s. 18 damage at close range falling to 10
  past 20 m, x3 for headshots. It pierces agents but not walls. Kills refill the fuel tank.
- **In this game:** REAL. `neoxOverdrive` and `neoxOverdriveBeam` draw the cast, the beam and the
  screen edge bars; the ammo block shows OVERDRIVE with the rounds left.

---

## Yoru — Duelist

Sources: [Yoru (official)](https://playvalorant.com/en-us/agents/yoru/) ·
[Yoru (wiki)](https://wiki.playvalorant.com/en-us/Yoru) ·
[Fakeout](https://wiki.playvalorant.com/en-us/Fakeout) ·
[Gatecrash](https://wiki.playvalorant.com/en-us/Gatecrash) ·
[Dimensional Drift](https://wiki.playvalorant.com/en-us/Dimensional_Drift). Code: `yox*` module
(`yoxFakeoutFigure`, `yoxBlindsideOrb`, `yoxGatecrashAnchor`, `yoxDriftEnter`, `yoxDriftVeil`),
plus the `gatefake` row. All four are **REAL**.

### C Fakeout (basic, 200 cr, 1 charge)
- **What it is:** A copy of Yoru runs forward, so enemies think he is pushing. Enemies who shoot
  it get flashed.
- **Look and sound:** A dark-blue humanoid Yoru silhouette, running with swinging arms, with a
  blue electric edge. It makes real footstep audio. When shot, it turns and bursts into a bright
  flash in a forward cone.
- **How it behaves:** It runs forward for up to 10 s and has 150 HP. It stops at a wall it hits
  head-on. The flash is a forward cone, 0.6 s windup, up to 2 s blind, and it hits allies too.
  ALT FIRE places a stationary echo instead. One charge.
- **In this game:** REAL. `yoxFakeoutFigure` builds the running figure with the electric edge and
  the footsteps. The buy-phase stationary echo is a plain smoke body, not a figure.

### Q Blindside (basic, 250 cr, 1 charge)
- **What it is:** A thrown fragment that bounces off a wall, then flashes everyone looking at it.
- **Look and sound:** The fragment is nearly invisible in flight; 0.6 s before it pops it becomes
  a small unstable blue-white shard, then bursts into a bright white-gold flash. A crack, then a
  high ringing tone.
- **How it behaves:** It must hit a surface within 2 s of flight or it fades with no flash. It
  bounces once, arms for 0.6 s, then blinds up to 1.5 s (less at an angle). Walls block it, and it
  flashes Yoru and his allies too. One charge.
- **In this game:** REAL. `yoxBlindsideOrb` draws the shard and the burst; the flight uses the
  shared bolt arc with one bounce, and the blind is the server's status.

### E Gatecrash (signature, 150 cr, 2 charges, 2-kill reset)
- **What it is:** Yoru sends a rift tether forward. Recast to teleport to it, or use INTERACT to
  fake the teleport with the same sound.
- **Look and sound:** A thin blue rift line along the floor with a small glowing anchor. Enemies
  only see and hear it within 4 m, and the teleport audio carries 12.5 m. A fake teleport leaves a
  small blue decal for 30 s.
- **How it behaves:** The tether runs along terrain (it does not pass through walls) for up to
  20 m and lives 20 s. The teleport takes 1.2 s (0.5 s windup, 0.7 s arrival). Two charges, 2-kill
  reset.
- **In this game:** REAL. `yoxGatecrashAnchor` draws the rift and anchor; the fake teleport sends a
  `gatefake` decal row and plays the same cue. The 1.2 s teleport timing is exact.

### X Dimensional Drift (ultimate, 8 points)
- **What it is:** Yoru goes invisible and intangible to reposition. He cannot use weapons, but can
  still use Gatecrash.
- **Look and sound:** The screen goes dark and desaturated with a mask-like veil, and prismatic
  edges frame the view. Enemies see a faint blue outline that grows darker as they turn toward
  him, and they hear his footsteps within 15 m. A rising whoosh on entry.
- **How it behaves:** 10 s, 0.4 s cast delay, 0.8 s on exit, reactivate to leave early. He cannot
  fire and cannot be shot. Gatecrash can be used and recast inside it.
- **In this game:** REAL. `yoxDriftEnter` and `yoxDriftVeil` draw the entry burst and the veil, and
  the fog of war hides him from enemies. The distant-fog footsteps radius is 15 m as on the wiki.

---

## Iso — Duelist

Sources: [Iso (official)](https://playvalorant.com/en-us/agents/iso/) ·
[Iso (wiki)](https://wiki.playvalorant.com/en-us/Iso) ·
[Kill Contract](https://wiki.playvalorant.com/en-us/Kill_Contract). Code: `isox*` module
(`isoxContingency`, `isoxUndercut`, `isoxDoubleTap`, `isoxKCCast`), pocket arena in
`server/src/arena.js`. All four are **REAL**.

### C Contingency (basic, 200 cr, 1 charge)
- **What it is:** A curved energy wall that pushes forward, blocking sight and bullets.
- **Look and sound:** A violet panel with edges bent inward, with a soft glow along the rim. It
  forms in 0.4 s, hums, then shrinks into the floor when its time runs out.
- **How it behaves:** It starts 5 m ahead and travels 27.5 m (ALT FIRE: 13.75 m at half speed). It
  lives 5.4 s. It blocks bullets but not abilities, passes through terrain, and rises and falls
  with the floor. One charge.
- **In this game:** REAL. `isoxContingency` draws the violet wall; the server sends it as a wall row
  with yaw. The clean hex wire look vs the reference's full-height cells is an open gap.

### Q Undercut (basic, 300 cr, 1 charge)
- **What it is:** A bolt that passes through walls and gives every agent it touches Vulnerable and
  Suppress.
- **Look and sound:** A small glowing bolt with a bright streak. A hit agent gets a warning
  overlay on screen and a muffled, cut-out audio feel while suppressed.
- **How it behaves:** It flies at 22.5 m/s for 1.55 s, about 34.9 m, with a 3 m radius. It gives
  4 s Vulnerable and 4 s Suppress. It goes through walls, so it hits allies and Iso himself too.
  One charge.
- **In this game:** REAL. `isoxUndercut` draws the wave and the hit effect; the suppress and the
  vulnerable run as status on the server.

### E Double Tap (signature, free, 1 charge)
- **What it is:** Iso channels Focus to form a shield that blocks one hit from any source.
- **Look and sound:** A short 1 s channel where he cannot fire, then a cracking glass sound and a
  small glowing barrier in front of him, about 1 m wide. It breaks with a sharp crack when it
  takes a hit.
- **How it behaves:** The shield blocks one instance of damage (not the Spike explosion). Focus
  lasts 12 s and is refreshed by killing or damaging enemies. A break slows him and shows a damage
  direction. One charge.
- **In this game:** REAL. `isoxDoubleTap` draws the shield forming in front of him; the shield
  absorbs one hit in the shared code and on the server.

### X Kill Contract (ultimate, 7 points)
- **What it is:** Iso throws a zone that pulls him and the first enemy caught into a 1v1 arena.
- **Look and sound:** A big purple energy column (36 m long, 15 m wide) with a purple ground marker
  where each player was taken. Vision is cut during the 0.5 s transport. A deep hum and a rising
  chord while the arena builds.
- **How it behaves:** 0.9 s capture windup, 1.5 s arena build, 13 s duel. Both are refilled and
  suppressed inside. Only the pair can damage each other. A timeout kills both. Allies are not
  affected.
- **In this game:** REAL. The duel runs in an analytic pocket arena (`arena.js` plus the client
  mirror): both teleport to a 30 m platform with 4 m energy walls, the caught duelist is revealed
  and suppressed, and both return to their spots. The server sends one `duel` row per cell.

---

## Waylay — Duelist

Sources: [Waylay (official)](https://playvalorant.com/en-us/agents/waylay/) ·
[Waylay (wiki)](https://wiki.playvalorant.com/en-us/Waylay) ·
[Refract](https://wiki.playvalorant.com/en-us/Refract) ·
[Convergent Paths](https://wiki.playvalorant.com/en-us/Convergent_Paths). Code: `wayx*` module
(`wayxSaturate`, `wayxLightspeed`, `wayxRefractBeacon`, `wayxRefractReturn`,
`wayxConvergentPaths`), prismatic edge overlays `a18RefractFx`. All four are **REAL**.

### C Saturate (basic, 300 cr, 1 charge)
- **What it is:** A thrown cluster of light that sticks to the ground and bursts, hindering
  everyone nearby.
- **Look and sound:** A glowing prismatic orb that arcs out; if it is still in the air at 1 s it
  drops straight down. It fires a 12 m light burst from the landing point and leaves bright shards.
  A chime, then a sharp crack.
- **How it behaves:** 0.6 s windup after landing, then a 6 m burst. It gives 3 s Hinder (movement
  and weapon slow) to every agent that can see the cluster — allies and Waylay too. It needs line
  of sight. One charge.
- **In this game:** REAL. `wayxSaturate` flies the orb and draws the burst; the hinder status is
  applied on the server and to bots offline.

### Q Lightspeed (basic, 300 cr, 1 charge)
- **What it is:** Two quick dashes forward. ALT FIRE does only one.
- **Look and sound:** She becomes a prismatic light trail: a bright head with rainbow streaks
  behind it, about 9 m per dash. A bright zip of light.
- **How it behaves:** 0.45 s per dash. The first dash can go where she aims, including up; the
  second is horizontal or down. She takes no fall damage after the cast. Walls stop the dash. One
  charge.
- **In this game:** REAL. `wayxLightspeed` draws the streak. The two dashes are separate and the
  second starts when the first ends.

### E Refract (signature, free, 1 charge, 2-kill reset)
- **What it is:** She drops a beacon, then recasts to snap back to it as a mote of light, immune
  while she travels.
- **Look and sound:** A small glowing prismatic beacon on the ground; while empowered, prismatic
  outlines frame her screen and her arms glow for enemies. A soft chime at the beacon and a bright
  flash on arrival.
- **How it behaves:** 1 s activation windup, then an 8 s window. The return trip takes 0.35 to 2 s
  by distance; she is immune during it and lands with a 0.2 s self-blind. The path goes around
  walls, not through them. Unused, the charge is lost. 2-kill reset.
- **In this game:** REAL. `wayxRefractBeacon` draws the beacon, `wayxRefractReturn` the travel, and
  `a18RefractFx` the prismatic screen edges.

### X Convergent Paths (ultimate, 8 points)
- **What it is:** A beam field that expands in front of her: enemies in it are hindered, and Waylay
  moves faster.
- **Look and sound:** Bright light lanes sweep outward from the centre of a 36 x 13.5 m zone that
  starts 3 m ahead, with a shard burst at the centre. A rising shimmer, then a heavy sustained hum.
- **How it behaves:** 0.6 s channel and 1 s windup; she is locked from aiming and moving for 1 s.
  It gives 6 s Hinder to every agent hit (allies included, not Waylay) and +10 % Haste to her for
  7 s. The zone is 36 x 13.5 m starting 3 m ahead.
- **In this game:** REAL. `wayxConvergentPaths` draws the lanes for the full windup plus 3 s. The
  3 m near edge vs centre is still an open question (near edge used).

---

## Sova — Initiator

Sources: [Sova (official)](https://playvalorant.com/en-us/agents/sova/) ·
[Sova (wiki)](https://wiki.playvalorant.com/en-us/Sova). Code: `svx*` module (`svxShockBurst`,
`svxReconPulse`, `svxFuryBeam`, `svxOwlLaunch`, `svxRvMat`), bow in `xSovaBowTick`. All four are
**REAL**.

### C Owl Drone (basic, 400 cr, 1 charge)
- **What it is:** A flyable owl drone that Sova controls. Its darts tag enemies and reveal them.
- **Look and sound:** A small owl-like drone with a rotating ring of plates on launch. In the drone
  view the screen shows a white bracket circle and two coloured arcs, no tint. Enemies hear rotor
  noise, and a warning loop when the drone spots them. Sova says "Deploying drone".
- **How it behaves:** 7 s, 100 HP, dart cooldown 5 s. It flies where he steers it and does not pass
  through walls. The dart reveals enemies twice (0.6 s each, first ping 1.6 s after impact). It
  can be shot down, and the link ends if Sova's body is hit. Enemies only.
- **In this game:** REAL. `svxOwlLaunch` draws the launch and the drone POV uses the CSS bracket
  view (`#xDr.owl`). The launch itself is still a flat cyan ring with a disc; it is not accepted as
  the reference's deploy visual.

### Q Shock Bolt (basic, 150 cr, 2 charges)
- **What it is:** A bow-fired explosive arrow that bursts on any surface.
- **Look and sound:** A bolt with a blue-white energy trail, then a compact bright blue burst with
  thin jagged arcs and a flat ground ring. A bow release, then a sharp electric crack.
- **How it behaves:** 75 damage inside 1.5 m falling to 1 at 4 m, with a 0.4 s windup. It does not
  go through walls. HOLD FIRE charges the bow for range; ALT FIRE adds up to 2 bounces. It damages
  allies and Sova too (reduced). Two charges.
- **In this game:** REAL. `svxBoltFlight` and `svxShockBurst` draw the flight and the burst, and the
  cleanup back to the baseline scene count is proven. The arcs are thin lines, not flowing plasma.

### E Recon Bolt (signature, free, 50 s cooldown)
- **What it is:** An arrow that sticks to a surface and pulses sonar, revealing enemies in line of
  sight.
- **Look and sound:** A bolt stuck in the wall, then blue sonar rings that expand from it, with a
  small bright core. Revealed enemies are outlined in orange through walls. A sonar ping each
  pulse.
- **How it behaves:** 30 m radius, two pulses 1.6 s apart, 0.75 s reveal each. It has 20 HP and can
  be shot. It does not pass through walls; only enemies in line of sight are revealed. Enemies
  only. 50 s cooldown.
- **In this game:** REAL. `svxReconPulse` draws the rings, and the reveal uses visible orange shells
  that follow the agent's real skin and bones (not a capsule). The orange reveal has not been
  checked in a live match.

### X Hunter's Fury (ultimate, 8 points)
- **What it is:** Up to three long energy blasts that go through walls, damage and reveal.
- **Look and sound:** A wide blue-white beam with lightning inside it, filling the view from the
  bow; Sova is pushed back 1.5 m. A heavy electric boom per shot. He says "I am the hunter".
- **How it behaves:** Three shots in a 6 s window. Each beam is 66 m long and 1.76 m wide, 80
  damage, 1 s reveal. It pierces terrain and hits allies (reduced, no reveal) and map objects.
- **In this game:** REAL. `svxFuryBeam` draws the beam with radial streaks and a bright core. It is
  still flat blue geometry and the bow model did not show in the last capture.

---

## Breach — Initiator

Sources: [Breach (official)](https://playvalorant.com/en-us/agents/breach/) ·
[Breach (wiki)](https://wiki.playvalorant.com/en-us/Breach) ·
[Rolling Thunder](https://wiki.playvalorant.com/en-us/Rolling_Thunder). Code: shared `a18*`
builders `a18AfterBoom`, `a18Flare`, `a18FaultVis`, `a18QuakeBlast`. All four are **REAL**.

### C Aftershock (basic, 200 cr, 1 charge)
- **What it is:** A charge fired into terrain that bursts on the far side of the wall.
- **Look and sound:** The aim indicator turns yellow when the point is valid and red when blocked.
  The burst is a fireball with dark cracks in the ground, glowing orange spikes and two expanding
  rings. A dull thump, then rubble.
- **How it behaves:** Up to 35 m away, a 10 m long, 3 m radius cylinder on the far side of the wall.
  2.2 s windup, then two ticks of 80 damage. It hits allies and Breach too (reduced) and damages
  devices. One charge.
- **In this game:** REAL. `a18AfterBoom` draws the cracks, the fireball and the rings. The aim
  circle and the viewmodel arm cannon are not built.

### Q Flashpoint (basic, 250 cr, 2 charges)
- **What it is:** A charge punched through a wall that flashes everyone looking at it.
- **Look and sound:** A yellow-amber charge, then a bright pink-white burst with rays and a red
  border on the screen of a blinded player. A muffled thud through the wall, then a sharp crack.
- **How it behaves:** Up to 35 m, through up to 10 m of wall. 0.5 s windup, up to 2.25 s blind,
  falling off with angle. It flashes allies and enemies alike, if they have line of sight to the
  burst. Two charges.
- **In this game:** REAL. `a18Flare` draws the ray burst and the blind uses the pink wash overlay
  (`#game #xDr.bfl`). The wall-placed orb and its aim ring are not built.

### E Fault Line (signature, free, 50 s cooldown)
- **What it is:** A ground wave that concusses everyone standing in its strip.
- **Look and sound:** A glowing orange rectangle on the ground in front of him that grows while
  he charges, then cracks open with a few orange spikes along the strip. A low rumble, then a
  cracking report.
- **How it behaves:** 8 to 56 m long and 8 m wide, starting 8 m ahead. HOLD FIRE extends it. 1 s
  windup, then 2.5 s concuss. It runs along the ground and does not cross walls. It concusses allies
  too. 50 s cooldown.
- **In this game:** REAL. `a18FaultVis` draws the cracks and spikes along the strip. The pale
yellow cracks have weak contrast, and the aim line is not built.

### X Rolling Thunder (ultimate, 8 points)
- **What it is:** A cascading quake that runs forward, concusses and knocks up everyone it hits.
- **Look and sound:** Eight orange shockwave blasts in a row, 0.255 s apart, with cracks, orange
  spikes, rock debris and rising grey smoke at each blast. A heavy rolling rumble and screen shake.
- **How it behaves:** 32 m long and 18 m wide, starting 8 m ahead. 0.6 s channel, then 8 blasts.
  Each blast knocks players back 7 m and concusses 4 s. It affects allies and enemies. 8 points.
- **In this game:** REAL. The server runs the 8-blast chain with knockback; the client draws
  `a18QuakeBlast` (cracks, spikes, debris, smoke) offline and from the `quake` row online. The
  blast slice width (4 m) is a hypothesis, and the offline knockback covers bots only.

---

## Skye — Initiator

Sources: [Skye (official)](https://playvalorant.com/en-us/agents/skye/) ·
[Skye (wiki)](https://wiki.playvalorant.com/en-us/Skye). Code: `skx*` module (`skxRegrowth`,
`skxHawk`, `skxHawkFlash`, `skxSeeker`, `skxSeekerBurst`), Trailblazer view in `#xDr.tb`. All four
are **REAL**.

### C Regrowth (basic, 150 cr, 1 charge)
- **What it is:** Skye holds fire to heal nearby allies from a limited pool. She cannot heal
  herself.
- **Look and sound:** A green-teal aura with rising motes and a soft ring, centred on her, plus a
  glow on each healed ally. A gentle chime loop while healing; "Out of healing" when the pool is
  empty.
- **How it behaves:** 18 m radius, 20 HP a second, 100 HP pool that only drains while someone is
  actually healed. It does not go through walls. Allies only, not herself. Reusable until the pool
  is empty; C stops it.
- **In this game:** REAL. `skxRegrowth` replaces the flat 18 m disc with the aura and motes. The
  beam drawn from her to each ally is not finished.

### Q Trailblazer (basic, 300 cr, 1 charge)
- **What it is:** A controllable tiger that can leap and explode, concussing and biting the enemy
  it lands on.
- **Look and sound:** A glowing blue-white four-legged creature with fins, seen from behind in a
  green-graded view while she controls it. A growl and paw sounds; a crack on the leap.
- **How it behaves:** 6 s, 80 HP, 12 m jump, 3.5 m explosion radius, 30 direct damage, 2.5 to 4 s
  concuss by distance. It runs on the ground and cannot pass walls. It is destroyed by gunfire;
  Q again cancels. One charge.
- **In this game:** REAL. The creature is a real model with the chase camera, the green multiply
  grade for the POV (`#xDr.tb`), and the leap concusses and bites.

### E Guiding Light (signature, 250 cr, 2 charges, 2-kill reset)
- **What it is:** A steerable hawk that turns into a flash.
- **Look and sound:** A teal-green hawk that flies forward; it glows orange with a rising audio
  cue when the flash is fully charged, then bursts in a bright white flash. A wing beat loop.
- **How it behaves:** Flies 2 s at 18 m/s; E stops it and it flashes 0.3 s later. Blind 1 to 2.25 s
  by flight time. Walls stop the flash. It flashes allies and enemies in line of sight. Two
  charges, 2-kill reset.
- **In this game:** REAL. `skxHawk` draws the bird and `skxHawkFlash` the pop; the flash timer is
  driven by the hawk's flight time.

### X Seekers (ultimate, 8 points)
- **What it is:** Three seekers hunt the three closest enemies and nearsight and slow them on
  contact.
- **Look and sound:** Three glowing green-white wisps that run along the ground. The target sees a
  yellow directional warning, then a blurred nearsight with a heavy slow. A hunting screech.
- **How it behaves:** 120 HP each, 15 s life, enemies only. On contact: 3 s nearsight (7.5 m
  vision) and 5 s of 60 % slow. They follow the ground and do not pass walls. All three are sent at
  once.
- **In this game:** REAL. `skxSeeker` builds the wisps and `skxSeekerBurst` the contact burst; the
  server seeker rows now carry the Skye tag so the wisps follow the server position online.

---

## KAY/O — Initiator

Sources: [KAY/O (official)](https://playvalorant.com/en-us/agents/kay-o/) ·
[KAY/O (wiki)](https://wiki.playvalorant.com/en-us/KAY/O) ·
[ZERO/point](https://wiki.playvalorant.com/en-us/ZERO/point) ·
[NULL/cmd](https://wiki.playvalorant.com/en-us/NULL/cmd). Code: `a18Frag`, `a18Orb`,
`a18KRing`, `a18Flare`, `a18Blind`. One ability is **REAL**, three are **FAKE**.

### C FRAG/ment (basic, 200 cr, 1 charge)
- **What it is:** A fragment that sticks to the floor and pulses four explosions.
- **Look and sound:** A small canister with a blinking light that sticks to the ground, then four
  pulses of orange-red shockwave rings and a fireball in the middle, plus black scorch marks. A
  rising beep, then four booms.
- **How it behaves:** It sticks where it lands. 0.5 s windup, then 4 pulses 1 s apart. 60 damage
  inside 1 m falling to 25 at 4 m, with no line of sight needed. It damages allies (reduced) and
  KAY/O himself. One charge.
- **In this game:** FAKE. The player sees a thrown glowing orb, then two flat expanding rings and
  one fireball per pulse. There is no canister body and no stuck fragment. The damage and timing
  are correct.

### Q FLASH/drive (basic, 250 cr, 2 charges)
- **What it is:** A thrown flash grenade that blinds anyone who can see it.
- **Look and sound:** A grey-blue grenade with a blinking light. On the pop, a white-yellow
  starburst with a hard ring, then a full white screen for a blinded player. A short beep, then a
  sharp crack and a high ring.
- **How it behaves:** Fuse 1.6 s overhand, 1 s underhand. If it bounces, a 0.8 s windup starts with
  its own sound. Blind up to 2.25 s, falling off with angle. Walls block it. It blinds allies too.
  Two charges.
- **In this game:** REAL. `a18Orb` flies it, `a18Flare` draws the starburst, `a18Blind` applies the
  blind to players and bots.

### E ZERO/point (signature, free, 50 s cooldown)
- **What it is:** A suppression knife thrown into the ground that pulses through walls and
  suppresses enemies.
- **Look and sound:** A blue-white knife that sticks point-down in the floor, then a white-blue
  expanding sphere of suppression, about 15 m across. KAY/O calls out "One suppressed" for each
  enemy caught. A metallic pin, then a low pulsing hum.
- **How it behaves:** 1 s windup, then 8 s Suppress in 15 m, through terrain and without line of
  sight. Enemies only; allies are immune. It shows the identity (not the position) of suppressed
  enemies. 20 HP, can be shot. 50 s cooldown.
- **In this game:** FAKE. The player sees a thrown orb, then one flat purple expanding ring. There
  is no knife, no sphere, no stuck device. The suppress itself works.

### X NULL/cmd (ultimate, 8 points)
- **What it is:** KAY/O overloads: a huge pulse that suppresses enemies and buffs his team, and if
  he is downed he can be stabilised and rebooted by allies.
- **Look and sound:** A huge electric-blue dome with lightning, expanding from his body with a
  bright flash and a loud power surge; then a weaker re-pulse every 3 s. If he is downed, a broken
  core lies on the ground, a warning tone plays, and a reboot bar shows while an ally holds Use.
- **How it behaves:** 1 s windup, 42.5 m pulse, re-pulses every 3 s (5 ticks) for 4 s Suppress each
  time. His team gets a 12 s combat stim. If he takes lethal damage during it he goes down instead
  of dying: 850 HP body, 15 s bleedout, 1.5 s stabilise plus 1.55 s reboot. 8 points.
- **In this game:** FAKE in the world. The player sees one faint fixed ring and one expanding flat
  ring on the floor. The dome, lightning and body effect are not drawn. The suppress, stim and the
  downed/revive/bleedout rules do work.

---

## Fade — Initiator

Sources: [Fade (official)](https://playvalorant.com/en-us/agents/fade/) ·
[Fade (wiki)](https://wiki.playvalorant.com/en-us/Fade) ·
[Nightfall](https://wiki.playvalorant.com/en-us/Nightfall). Code: `fdx*` module (`fdxProwler`,
`fdxProwlerBurst`, `fdxSeizeOrb`, `fdxSeizePool`, `fdxHauntOrb`, `fdxHauntBurst`, `fdxNightfall`).
All four are **REAL**.

### C Prowler (basic, 250 cr, 2 charges)
- **What it is:** A small ink creature that runs forward and nearsights the first enemy it bites.
- **Look and sound:** A black ink beast with glowing eyes and a trailing body, low to the ground.
  A screech when it spots its target and a wet snap on the bite.
- **How it behaves:** It runs forward and steers toward the crosshair while fire is held. Detection
  15 m ahead (10 m on a Terror Trail), 2.5 s life, 60 HP, 0.6 s bite windup, then 2.75 s nearsight.
  It runs on the ground and cannot pass walls. Enemies only. Two charges.
- **In this game:** REAL. `fdxProwler` builds the body and the run; the seeker row follows the
  server position online. The body reads slimmer than the reference.

### Q Seize (basic, 200 cr, 1 charge)
- **What it is:** A thrown ink knot that drops and bursts into a zone that decays, tethers and
  deafens enemies.
- **Look and sound:** A black-purple ball that falls after 1.5 s, then a dark pool with tendrils
  that reach for anyone inside. A heavy splat and a low drone while it holds.
- **How it behaves:** 6.58 m radius, 4.5 s. It decays 75 HP and tethers, both needing line of
  sight. The decayed HP returns over 5 s after the zone ends. Enemies only. Reactivate to drop it
  early.
- **In this game:** REAL. `fdxSeizeOrb` flies the knot, `fdxSeizePool` draws the pool and tendrils.
  The online pool now binds the module instead of the legacy ring.

### E Haunt (signature, free, 50 s cooldown)
- **What it is:** A watcher that rises and reveals enemies in line of sight, and leaves a Terror
  Trail.
- **Look and sound:** A floating black eye with a red glow and a drop of ink below it. A whisper
  while it rises, then a scanning tone.
- **How it behaves:** 30 m radius, 1.5 s active, 12 s Terror Trail. It can be shot (1 HP). Walls
  block the reveal. Reactivate to drop it. 50 s cooldown.
- **In this game:** REAL. `fdxHauntOrb` and `fdxHauntBurst` draw the drop and the reveal burst; the
  server `haunt` row drives the same module for other players.

### X Nightfall (ultimate, 8 points)
- **What it is:** A forward wave of nightmare that deafens, decays and marks enemies with a Terror
  Trail.
- **Look and sound:** A dark purple wave about 40 m long and 20 m wide, with jagged edges and
  reaching shapes. A low roar, then an alerting screech when it hits someone.
- **How it behaves:** 0.6 s windup, then the wave runs forward. 80 HP decay (returned over 5 s) and
  8 s of Terror Trail to enemies hit. It runs on the ground and does not pass walls. Enemies only.
- **In this game:** REAL. `fdxNightfall` draws the wave and the online row binds the same module
  with the server yaw.

---

## Gekko — Initiator

Sources: [Gekko (official)](https://playvalorant.com/en-us/agents/gekko/) ·
[Gekko (wiki)](https://wiki.playvalorant.com/en-us/Gekko). Code: `gkx*` module (`gkxMoshPool`,
`gkxWingman`, `gkxWingmanBoom`, `gkxDizzy`, `gkxThrash`, `gkxThrashBoom`), drone control
`a18DrStart`, globule reclaim. All four are **REAL**.

### C Mosh Pit (basic, 250 cr, 1 charge)
- **What it is:** A thrown blob that spreads a damaging zone, then explodes.
- **Look and sound:** A yellow-green goo ball that splats into a bubbling pool about 6 m across and
  fizzes for 3 s, then a triple blast. A wet splat and a rising fizz.
- **How it behaves:** 30 damage a second to everyone standing in it, then 150 inside 5.5 m falling
  to 75 at 6.2 m. It hurts allies and Gekko. It returns as a reclaimable Globule after 15 s. One
  charge.
- **In this game:** REAL. `gkxMoshPool` draws the pool; the blast uses a real damage zone. The
  Globule returns to the reclaim point.

### Q Wingman (basic, 300 cr, 1 charge)
- **What it is:** A small creature that runs forward, concusses the first enemy it sees, or plants
  and defuses the Spike.
- **Look and sound:** A turquoise critter with a big head and quick legs, with a puff on the
  concuss. A chirp when it starts, a clap-blast on the concuss.
- **How it behaves:** 60 HP, 5 s life, 6.3 m/s. It looks in a 65-degree cone (15 m) and concusses
  2.5 s inside 6 m. ALT FIRE sends it to plant or defuse the Spike with the Spike's own 4 s / 7 s.
  It bounces off walls. It concusses allies in range. One charge.
- **In this game:** REAL. `gkxWingman` draws the critter and `gkxWingmanBoom` the concuss; the
  plant and defuse run on the real Spike state.

### E Dizzy (signature, free, 1 charge)
- **What it is:** A floating orb that flies forward and fires plasma at the enemies it sees,
  blinding them.
- **Look and sound:** A floating blue-white orb with a shell of plates; plasma bolts splash in a
  2.5 m radius, with a bright pop. A hum in flight, then a zap.
- **How it behaves:** It looks 45 m, needs line of sight, targets in 0.35 s and is active for 1 s.
  Blind 2 s (1 s full, 1 s fade), less at an angle. The splash blinds allies in range. It can be
  shot (20 HP).
- **In this game:** REAL. `gkxDizzy` draws the orb and the plasma; the blind applies to bots and to
  the player, and the Globule returns.

### X Thrash (ultimate, 8 points)
- **What it is:** Gekko pilots a creature forward; FIRE again lunges 13 m and detonates, detaining
  everyone.
- **Look and sound:** A teal shark-like beast seen from a chase camera, with a glowing fin, then a
  bright burst and a dark web on the ground. A growl in control, a heavy boom on the lunge.
- **How it behaves:** 6 s of control, about 11 m/s, 5 m blast radius. Detain 6 s to all players in
  range, allies and Gekko too. Walls stop it. It can be shot, and X cancels.
- **In this game:** REAL. `gkxThrash` builds the beast and the chase view (`a18DrStart`), and
  `gkxThrashBoom` the lunge blast.

---

## Tejo — Initiator

Sources: [Tejo (official)](https://playvalorant.com/en-us/agents/tejo/) ·
[Tejo (wiki)](https://wiki.playvalorant.com/en-us/Tejo) ·
[Guided Salvo](https://wiki.playvalorant.com/en-us/Guided_Salvo) ·
[Armageddon](https://wiki.playvalorant.com/en-us/Armageddon). Code: `kadSdrone`, drone control
`a18DrStart`, `a18Orb`, `a18Salvo`, `a18ArmagGroup`, `a18ArmagBoom`. All four are **REAL**.

### C Stealth Drone (basic, 400 cr, 1 charge)
- **What it is:** A cloaked ground drone that Tejo pilots; fire again to pulse, revealing and
  suppressing enemies.
- **Look and sound:** A small low drone with a flat body and a sensor eye, seen from its own camera.
  A quiet motor loop and a rising pulse tone.
- **How it behaves:** 6 s, 18 m vision, 16 m pulse over 0.7 s after a 0.4 s windup. It needs line of
  sight for the reveal. It can be shot; C cancels. Enemies only.
- **In this game:** REAL. `kadSdrone` builds the drone, the chase view comes from `a18DrStart`, and
  the pulse applies the reveal and suppress.

### Q Special Delivery (basic, 200 cr, 1 charge)
- **What it is:** A launched sticky grenade that concusses and damages.
- **Look and sound:** A golden-orange grenade that sticks, then a golden dome flash over the zone,
  a hot ring and a dark smoke ball that lifts and thins. A launch pop and a concussive thump.
- **How it behaves:** 0.9 s windup, 1.25 m inner / 5.25 m outer radius. 35 damage at the centre
  falling to 20, plus 2.5 s concuss. ALT FIRE adds a bounce. The concuss zone passes through
  terrain and hits all players (allies take reduced damage). One charge.
- **In this game:** REAL. The dome, rings and rising smoke ball are built for this ability, and the
  damage and concuss match the wiki numbers.

### E Guided Salvo (basic, 150 cr, 2 charges)
- **What it is:** Open a map, mark spots, and missiles fall and pulse there.
- **Look and sound:** Red circular markers on the ground; orange missiles drop out of the sky with
  streaks, then a fireball and rings per pulse. A whistle, then three booms 0.8 s apart.
- **How it behaves:** Two charges, up to two spots per charge. 45 m range. 65 damage inside 2.5 m
  falling to 50 at 4.5 m, three pulses 0.8 s apart after a 1.25 s windup. It damages all players.
- **In this game:** REAL. `a18Salvo` draws the markers, missiles and pulses; the tactical map pick
  sends the points to the server. The missile speed is a placeholder, and there is no flight
  animation for the missile arc beyond the streak.

### X Armageddon (ultimate, 9 points)
- **What it is:** A rolling line of explosions 32 m long and 12 m wide.
- **Look and sound:** A thin lit ground outline of the path, then a chain of fireballs and shock
  rings down the line, one segment at a time, with smoke rising. A long rumbling roar.
- **How it behaves:** 3.08 s windup, then 16 segments of 2 m. Each segment starts 0.25 s after the
  one before and detonates 4 times at 0.25 s for 60 each; overlapping segments stack. It damages
  allies (one third) and Tejo himself. 9 points.
- **In this game:** REAL. The server runs the 16-segment chain, and the client draws the outline
  plus a fireball and shock ring per detonation. The VFX are stylised primitives, not Riot's.

---

## Summary

- 60 abilities covered: 15 agents, 4 slots each.
- **57 REAL, 3 FAKE.** The three fakes are all KAY/O: C FRAG/ment, E ZERO/point and X NULL/cmd.
  Their damage, suppress and timing work; only the look is missing (plain orb and flat rings).
- Every other agent draws a dedicated effect module for every ability. Many of those modules are
  stylised primitives, so "REAL" does not mean "matches the reference clip".
- Open visual gaps worth knowing: Phoenix Blaze cannot curve, KAY/O and Sova viewmodels, Sova Owl
  Drone launch, Neon and Waylay shapes, and several online remote copies that still use a generic
  `A18VIS` shape.

