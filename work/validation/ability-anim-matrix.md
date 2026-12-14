# Ability animation matrix (lane abilanim, 2026-10-27)

User: "some agents' abilities don't have animations" (no specific agents named yet). Every agent x C / Q / E / X audited headless
(no browser): `work/abil_anim_audit.cjs` (offline page) and `ONLINE=1 work/abil_anim_audit.cjs` (page <-> in-process server),
regression `work/test_ability_anim.cjs` (real Jett / Breach / Sage / Raze TP rigs, real FP rigs, offline page 12 x 4, online
server-cast keys). Fix: `work/ability_anim_runtime.js` (ABILITY ANIM block, installed last by `work/install_valorant.py`).

Legend. FP = own first-person view. TP = what other players / spectators / bots see.
FP: `eq` agent's ability arms, equip -> idle -> cast clip (own authored or borrowed archetype); `quick` quick-cast clip;
`gun` held ult/ability gun set; `--` NOTHING (gun viewmodel frozen / held).
TP BEFORE (all agents, all keys): one random generic one-shot (OverhandThrow or Spell_Simple_Shoot 50/50, untyped) on the
upper body with the gun still in the hand; the relay path (online / P2P observers) threw `ReferenceError: xEqType` (deleted in
f95aa9e) so the typed pick never ran; no held-ability pose at all (Blade Storm excepted).
TP AFTER: typed procedural cast pose (style below), gun holstered for the cast, exact hand-back, legs untouched.

| Agent | Key | Ability | FP offline before | FP online before | FP after | TP style after |
|---|---|---|---|---|---|---|
| Jett | C | Cloudburst | quick | quick | quick | throw (offline bots / relay; online: no server cast event, see limits) |
| Jett | Q | Updraft | quick | **--** | quick (online fixed) | buff |
| Jett | E | Tailwind | quick | **--** | quick (online fixed) | buff (offline bots; online: no cast event on first press) |
| Jett | X | Blade Storm | gun (Wushu set) | gun | unchanged | own Blade Storm pose (unchanged, ours) |
| Phoenix | C/Q/E | Blaze / Hot Hands / Curveball | eq | eq | eq | cast / throw / flick |
| Phoenix | X | Run It Back | quick | quick | quick | cast |
| Sova | C/Q/E/X | Owl Drone / Shock / Recon / Hunter's Fury | eq (bow) | eq | eq | gaunt / bow / bow / bow |
| Sage | C/Q/E/X | Barrier / Slow / Heal / Resurrection | eq | eq | eq | place / throw / cast / cast (Barrier online: client drops its cast event, see limits) |
| Reyna | C | Leer | eq | eq | eq | flick |
| Reyna | Q/E | Devour / Dismiss | quick (with a soul orb) | **--** | quick (online, orb in range) | buff |
| Reyna | X | Empress | quick | **--** | quick (online fixed) | buff |
| Omen | C/Q/E | Shrouded Step / Paranoia / Dark Cover | eq | eq | eq | cast |
| Omen | X | From the Shadows | **--** | **--** | orb drawn + held while picking, cast + hold through the channel | cast |
| Killjoy | C/Q/E/X | Nanoswarm / Alarmbot / Turret / Lockdown | eq | eq | eq | throw / place / place / place |
| Raze | C/Q/E | Boom Bot / Blast Pack / Paint Shells | eq | eq | eq | under / throw / throw |
| Raze | X | Showstopper | gun (own set) | gun | unchanged | cast |
| Skye | C | Regrowth | quick | **--** | quick (online fixed) | cast |
| Skye | Q/E/X | Trailblazer / Guiding Light / Seekers | quick / eq / eq | quick / eq / eq | unchanged | cast / flick / cast |
| Breach | C/Q/E/X | Aftershock / Flashpoint / Fault Line / Rolling Thunder | eq (Fault Line hold) | eq | eq | gaunt |
| Cypher | C/Q/E/X | Trapwire / Cyber Cage / Spycam / Neural Theft | eq | eq | eq | place / under / throw / throw |
| Chamber | C/E | Trademark / Rendezvous | eq (own clips) | eq | eq | place / place |
| Chamber | Q | Headhunter | gun (Destabilize set) | native Sheriff viewmodel (server swaps the gun) | unchanged | cast |
| Chamber | X | Tour De Force | gun | gun | unchanged | cast |

Offline bots: their ability casts (`xBUse` = a charge spent in the bot ability think) and ults (FEEL ult charge `XU.c` -> 0)
now trigger the typed TP pose; before, only bot casts that wrote a "Agent ▸ Ability" feed line got the random generic clip.

## Limits (open)
- No real browser / GPU check; poses judged on the node rigs + raster sheet `abilanim/tp-cast-styles-jett-after.jpg`.
- Online TP has no HELD-ability pose (remote player with an ability equipped but not yet thrown): the server does not know the
  client-side equip state. Needs a server change: client input field (equipped key + draw/ready/hold) -> unit -> snapshot row
  field (fog-hidden) -> page holds the cast style's wind-up pose with the gun holstered. Not done here (row [26] is taken by
  the spike-anim lane; would be [27] after it lands).
- Online TP with no server cast event: Jett Cloudburst (snapshot projectile only), Jett Tailwind first press, Sage Barrier Orb
  (server_runtime drops 'ac' Sage c). Offline / P2P get the pose.
- Chamber Headhunter online shows the native Sheriff viewmodel (offline: the authored Destabilize set).
- Quick casts reuse borrowed archetype clips (no authored Updraft / Tailwind / Empress FP clips ship).

## Real-animation check, 2026-12-14 (lane abilanim, "make sure the animations also look correct")

Method: for every C / Q / E / X of all 30 agents (120 slots) the animation is compared against the real VALORANT cast, taken
from the ability pages of the VALORANT wiki (valorant.fandom.com / wiki.playvalorant.com: the "Stats" tables mark each equip,
windup and unequip value as game files / patch notes / estimated) and from the in-game first-person and third-person "Equip" /
"Cast" previews. No source writes hand or arm motion in text: where a value or a pose is an observation of those previews it
is marked "preview". Third person (TP) means what other players see; first person (FP) means the own ability viewmodel.
Verdicts: **correct** (the game already matches), **fixed** (changed in this lane), **close** (differs only where the real
motion is not documented, or only in the borrowed FP art), **open** (still wrong, with the reason).
Timings compared: wiki equip (draw) and unequip (return to the weapon) against the page's XAB_EQT / XAB_UNEQ and the equip
flow (work/ability_equip_runtime.js); third-person style = XABA_TY / XABA_PO in work/ability_anim_runtime.js.
Frame time: `node work/bench_abil_anim_frame.cjs` (real page offline, work/page_harness.cjs, whole match loop per frame).

### Group 1: Jett, Phoenix, Sova, Sage, Reyna

| Agent | Key | Ability | Real animation (FP / TP) and wiki timing | What this game did | Verdict |
|---|---|---|---|---|---|
| Jett | C | Cloudburst | Right hand flings a wind wisp forward, the gun is lowered; TP a forward arm sweep, the tornado leaves the hand and blooms on landing. No equip, unequip 0.25 s | FP Pick/Wushu smoke set (intro / loop / outro), TP throw 0.85 s, gun holstered; equip instant, unequip 0.25 s | correct |
| Jett | Q | Updraft | No equip; the body is launched 0.6 s and the blast is at the feet (the visible motion is in the legs, not the arms) | FP borrowed gaunt quick cast; TP buff (both hands to the chest) | open: no documented arm motion; the chest buff reads as a self-buff, not a launch (needs an owned launch pose) |
| Jett | E | Tailwind | The FIRST activation has no animation: the wiki documents it as castable while holding a gun or another ability. Wind gust around the legs while the 7.5 s window runs, unequip 0.2 s | Every dash press played the buff pose in TP (both hands to the chest) and a quick cast in FP | fixed: no pose and no generic one-shot in TP (XABA_NONE), gun kept; the dash clips stay in FP |
| Jett | X | Blade Storm | Knife drawn into the right hand, arm across the chest; initial windup 1.02 s, quick equip 0.15 s, reequip 0.5 s | Own knife-hands pose (xBtpHands) + Wushu set in FP, own pose in TP | correct |
| Phoenix | C | Blaze | Both hands thrust forward and stay up while he steers the wall; equip 0.8 s, unequip 0.5 s | FP authored Blaze wall set (left-hand cast); TP was "cast" (one hand pushed out) | fixed TP: push2 (both open hands forward, held) |
| Phoenix | Q | Hot Hands | Underhand lob (ALT FIRE is the underhand variant), the fireball arcs to the ground; equip 0.8 s, unequip 0.7 s | FP FireBomb set with the core overhand / underhand throws, TP throw | correct |
| Phoenix | E | Curveball | Sidearm flick from the chest, FIRE curves left and ALT FIRE right; equip 0.8 s, windup 0.6 s, unequip 0.48 s | FP FlashBang ThrowRight / ThrowLeft, TP flick | correct |
| Phoenix | X | Run It Back | Both hands come up as FISTS in front of the face, right fist higher, forearms in flame; 1 s activation inside the 10 s | FP owns the 1 s two-fist activation (XRIB, measured on the wiki still); TP was "cast" | fixed TP: fists (both fists in front of the face) |
| Sova | C | Owl Drone | The drone leaves the arm and the view swaps to it (equip 0.9 s, deploy 0.25 s) | FP gaunt clip with the owl drone on Gauntlet_Socket, TP gaunt | correct |
| Sova | Q | Shock Bolt | Bow raised, left hand on the riser, right hand draws, charge tiers at 0 / 0.33 / 0.67 / 1 s; equip 0.8 s | FP authored bow set (the draw clip tracks the charge), TP bow | correct |
| Sova | E | Recon Bolt | Same bow draw, the arrow sticks and pulses every 1.6 s; equip 0.8 s, unequip 0.7 s | FP bow set, TP bow | correct |
| Sova | X | Hunter's Fury | Raises the energy bow, then draw-and-release per charge over 6 s; equip 0.8 s, unequip 1 s | FP bowX set, TP bow | correct |
| Sage | C | Barrier Orb | Orb cupped in the right hand, then both arms push the wall out and down; equip 0.8 s, deploy 1.35 s | FP barrier set (place, right hand), TP place | correct |
| Sage | Q | Slow Orb | A low toss, the orb shatters into the slow field; equip 0.5 s, unequip 0.4 s | FP overhand grenade throw, TP throw | close: no documented underarm, the release is a plain toss |
| Sage | E | Healing Orb | Orb in the palm, a gentle push toward the ally; equip 0.5 s, 20 HP/s channel | FP heal set, TP cast | correct |
| Sage | X | Resurrection | Both hands raised over the corpse for the whole channel; 2 s windup, 1.3 s revive, unequip 1 s | FP holds the Resurrect idle arms with the jade orb through the channel (SGR), TP channel | correct |
| Reyna | C | Leer | Right hand extends and the eye is pushed forward; equip 0.77 s, unequip 0.5 s | FP Vampire cast (left hand), TP flick | close: the real push is right-handed, the authored FP clip is left-handed (art, not timing) |
| Reyna | Q | Devour | Hand thrust toward the soul orb, the tether held while healing; no equip, unequip 0.5 s | TP was buff (both hands to the chest) | fixed TP: cast (hand pushed out from the shoulder) |
| Reyna | E | Dismiss | A quick absorb gesture, then the body goes translucent; no equip, unequip 0.6 s | FP Vampire escape activate, TP buff | correct |
| Reyna | X | Empress | Channels briefly with the arms spread and raised, purple energy; 1 s windup | FP Vampire steroid cast, TP lift (both hands up) | correct |

Group 1: 20 abilities checked, 13 already correct, 4 fixed, 3 close, 1 open.

### Group 2: Omen, Killjoy, Raze, Skye, Breach

| Agent | Key | Ability | Real animation (FP / TP) and wiki timing | What this game did | Verdict |
|---|---|---|---|---|---|
| Omen | C | Shrouded Step | Right hand raised with the fingers splayed, shadow pooling at the feet while the ring shows and through the 0.7 s windup, the body collapses into shadow; equip 0.5 s, unequip 0.7 s | TP was "cast" (one hand pushed out over 0.75 s) | fixed TP: claw (hand up in front of the face, open, held) |
| Omen | Q | Paranoia | Cradles a shadow orb in one hand, then sweeps and releases it forward; equip 1.1 s, unequip 0.7 s | TP was "cast" (push from the shoulder) | fixed TP: throw (wind-up past the shoulder, release forward) |
| Omen | E | Dark Cover | Orb held up, then hurled skyward (it sinks onto the floor below the marker); equip 0.6 s estimate, deploy windup 1 s | TP was "cast" (push) | fixed TP: throw |
| Omen | X | From the Shadows | Both hands hold a holographic map and tap the spot, the arms drop as the body dissolves; 1.5 s windup + 2.5 s shade | TP was "channel" (both palms held out, as if pushing) | fixed TP: wrist (the map / bracer worked with the hand) |
| Killjoy | C | Nanoswarm | Underhand lob low over the ground; equip 0.74 s, unequip 0.7 s | TP throw (overhand), FP nade set with the underhand ALT FIRE | close: the wiki's "underhand lob" is the ALT FIRE variant here, the FIRE toss is overhand |
| Killjoy | Q | Alarmbot | Placed at her feet with both hands, a brief crouch; equip 0.85 s (estimated), deploy 1.85 s | TP place | correct |
| Killjoy | E | Turret | Both hands set the tripod down in front of her; equip 1.1 s, deploy 2.7 s | TP place, FP authored Turret set | correct |
| Killjoy | X | Lockdown | Plants the canister into the ground with both hands; equip 0.8 s, deploy 0.52 s, unequip 0.15 s | TP place, FP authored bomb set | correct |
| Raze | C | Boom Bot | Winds the bot back and rolls / tosses it forward low; equip 1.1 s, deploy 0.7 s, unequip 0 | TP under (low release), FP authored Boom Bot set | correct |
| Raze | Q | Blast Pack | A quick satchel fling, no equip recorded; unequip 0.7 s | TP throw, FP instant satchel clip | correct |
| Raze | E | Paint Shells | Overhand throw, ALT FIRE underhand; equip 0.8 s, unequip 0.7 s | TP throw, FP paint set | correct |
| Raze | X | Showstopper | The launcher is swung up into both hands and shouldered; equip 1.4 s | TP shoulder (the launcher stock at the shoulder), FP own ult gun | correct |
| Skye | C | Regrowth | Trinket cupped in the left hand, the right hand held out toward the ally while the 20 HP/s channel runs; equip 0.5 s, unequip 0.7 s | TP was "cast" (single push over 0.75 s) | fixed TP: palm (open hand held out for the channel) |
| Skye | Q | Trailblazer | The tiger trinket is raised, then the view snaps to the tiger and the body stands in a channel; equip 0.8 s, deploy 0.18 s | TP cast, FP wolf set | correct |
| Skye | E | Guiding Light | Hawk perched on the raised forearm, then flung forward with the arm held out to steer it; equip 0.8 s, unequip 0.85 s | TP was "flick" (side flick from the chest) | fixed TP: throw (forward release) |
| Skye | X | Seekers | Trinket lifted overhead, both arms raised, then a forward sweep as the seekers scatter; equip 0.8 s, unequip 0.55 s | TP was "channel" | fixed TP: lift (both hands raised overhead) |
| Breach | C | Aftershock | Charge loaded into the mechanical arm, straight punch into the wall; equip 0.9 s, windup 2.2 s, unequip 0.7 s | TP gaunt, FP authored Fusion Blast set | correct |
| Breach | Q | Flashpoint | Snap punch, the charge thrust through the wall; equip 1.1 s, windup 0.5 s, unequip 0.7 s | TP was "place" (set down in front) | fixed TP: gaunt (straight arm thrust) |
| Breach | E | Fault Line | Fist drawn back and held to charge, then slammed into the ground; equip 0.8 s, charge 1 s, windup 1.1 s | TP slam, FP authored Line Fissure set | correct |
| Breach | X | Rolling Thunder | Both fists raised, then driven into the ground; equip 1.1 s, channel 0.6 s, unequip 0.4 s | TP slam, FP authored Earth Shatter set | correct |

Group 2: 20 abilities checked, 11 already correct, 8 fixed, 1 close.
Frame time (`node work/bench_abil_anim_frame.cjs`, median ms/frame of the whole match loop, idle / mid-cast): Omen 37.08 / 33.95,
Killjoy 37.27 / 40.86, Raze 41.86 / 39.76, Skye 38.35 / 33.79 (before this group's edit: 38.99 / 29.08), Breach 41.11 / 36.63.
The cast window is not slower than idle: the pose path is unchanged, only the style name a cast picks changed.

### Group 3: Cypher, Chamber, Iso, Neon, Yoru

| Agent | Key | Ability | Real animation (FP / TP) and wiki timing | What this game did | Verdict |
|---|---|---|---|---|---|
| Cypher | C | Trapwire | Wrist deployer out, the device set against the surface, then the wire spools across the gap; equip 0.8 s, windup 1.5 s, unequip 0.7 s | TP place (both hands low in front), FP Gumshoe place set | correct |
| Cypher | Q | Cyber Cage | Forward toss of the cage, which is invisible until it is triggered; unequip 0.7 s (no equip in the wiki) | TP was "under" (underhand lob) | fixed TP: throw |
| Cypher | E | Spycam | The cam is thrown / hucked onto a surface and the view swaps to it; equip 0.8 s, deploy 1.15 s | TP throw, FP Gumshoe cam set | correct |
| Cypher | X | Neural Theft | Crouches over the fallen enemy with the hand to the head through the reveal (2 s, then 4 s); unequip 1 s | TP was "throw" (a throw for an ability that throws nothing) | fixed TP: mind (hand to the temple, held) |
| Chamber | C | Trademark | Bends to set the gold trap on the ground, it deploys over 2 s; equip 1.0 s, unequip 0.7 s | TP place, FP card place set | correct |
| Chamber | Q | Headhunter | The gold pistol materialises into the right hand, muzzle up, ADS 1.5x; equip 0.3 s | Online the server swaps in the native Sheriff viewmodel; offline FP shows the flick set with an energy orb | close: the offline first-person prop is an orb, not the gold pistol (needs a pistol prop) |
| Chamber | E | Rendezvous | Anchor tossed to the ground, the jacket turns gold in range, teleport cue at both ends; equip 0.8 s | TP place, FP card toss / teleport flourish | correct |
| Chamber | X | Tour De Force | A slow, showy summon of the gold sniper (2.3 s wind-up), then the rifle is shouldered | TP palm (one open hand held out) | close: the real summon is a two-hand flourish; no authored flourish pose |
| Iso | C | Contingency | Both hands push the wall forward, it travels 27.5 m; equip 0.8 s, unequip 0.5 s | TP was "place" (hands set down in front) | fixed TP: push2 (both hands pushed forward) |
| Iso | Q | Undercut | The energy bolt is hurled forward; equip 0.8 s, unequip 0.5 s | TP was "cast" (push from the shoulder) | fixed TP: throw |
| Iso | E | Double Tap | Hands pulled in for the 1 s channel, the shield forms at the end of it (the shield sound plays there), re-equip instant | TP was "cast" (push out) | fixed TP: buff (both hands pulled in to the chest) |
| Iso | X | Kill Contract | A column of energy hurled forward, then both players are taken out of the fight; equip 1.1 s, capture 0.9 s | TP palm (one open hand out) | close: a hurl, not a held palm; no authored column pose |
| Neon | C | Fast Lane | Both arms thrust forward, the static lines race out and rise into walls; cast 1 s, deploy 0.4 s | TP was "cast" (one arm) | fixed TP: push2 |
| Neon | Q | Relay Bolt | Overhand throw of the bolt, one bounce, then the ground is electrified; unequip 0.7 s | TP throw | correct |
| Neon | E | High Gear | The 0.7 s activation is a sprinter's pose in the legs, the arms do nothing; re-equip fast | TP played "buff" (both hands to the chest) on every activation | fixed: no arm pose in TP (XABA_NONE); the legs are never written by this layer, so nothing is faked |
| Neon | X | Overdrive | 1 s wind-up, then the beam leaves the flat open hand (this game owns that first-person pose); 40 rounds at 20/s | TP palm, FP own Overdrive hand | correct |
| Yoru | C | Fakeout | A clone is spat out of a rift and sent walking, it turns and flashes when shot; equip 0.8 s, clone 10 s | TP cast, FP Stealth set | correct |
| Yoru | Q | Blindside | Underhand throw that bounces and then flashes; equip 0.8 s, unequip 0.5 s | TP under, FP set | correct |
| Yoru | E | Gatecrash | The rift anchor is flung forward, the teleport plays a cue at both ends; equip 0.8 s, teleport 1.2 s | TP throw | correct |
| Yoru | X | Dimensional Drift | Pulls the rift mask out of a rift and puts it on, the mask stays on the face through the 10 s; equip 0.8 s | TP was "channel" (both palms pushed out) | fixed TP: mask (right fist up to the face, held) |

Group 3: 20 abilities checked, 9 already correct, 8 fixed, 3 close.
Frame time (`node work/bench_abil_anim_frame.cjs`, median ms/frame, idle / mid-cast): Cypher 33.46 / 31.09, Chamber 36.96 / 32.40,
Iso 33.53 / 35.06, Neon 35.71 / 35.28, Yoru 37.71 / 43.02 (that window caught a bot-cast frame; the same bench on this agent
later read 28.6 / 30.3). No per-frame work was added: the new styles are entries in the same key-pose table.

### Group 4: Waylay, Hush, Fade, Gekko, KAY/O

| Agent | Key | Ability | Real animation (FP / TP) and wiki timing | What this game did | Verdict |
|---|---|---|---|---|---|
| Waylay | C | Saturate | A light cluster thrown forward, it sticks to the ground and winds up; equip not recorded, windup 0.6 s, unequip 0.3 s | TP throw (default style) | correct |
| Waylay | Q | Lightspeed | A dash: no prop is drawn and no cast animation is documented; equip 0.8 s, 0.45 s per dash, unequip 0 | TP threw an overhand object on every dash press | fixed: no pose in TP (XABA_NONE) |
| Waylay | E | Refract | **No cast animation at all** (wiki: it can be fired while holding a gun or another ability); a beacon drops at her feet, unequip 0.8 s | TP threw an object | fixed: no pose in TP (XABA_NONE) |
| Waylay | X | Convergent Paths | Equip 0.7 s, then a 0.6 s channel with aim and movement briefly restricted, then the beam | TP raise (both hands up) | close: no documented arm pose; the raised channel stands in |
| Hush | C | Flow | Instant, no equip: an anchor deploys 17 m out; windup 0.75 s, unequip 0.3 s | TP threw an object | fixed: no pose in TP (XABA_NONE) |
| Hush | Q | Flashbulb | Overhand throw (ALT FIRE prepares the bulb in the hand); equip 0.8 s, windup 0.5 s | TP throw | correct |
| Hush | E | Displacement | Throws the dice (prepared dice hover at her right); equip 0.8 s, windup 0.8 s, unequip 0.45 s | TP throw | correct |
| Hush | X | Suspension | Summoned in hand, then launched forward as a guided missile; equip 1.0 s, reequip 0.4 s | TP threw it overhand | fixed TP: cast (pushed forward from the shoulder) |
| Fade | C | Prowler | The prowler is released forward and steered with the crosshair; equip 1.1 s, search 2.5 s | TP throw | correct |
| Fade | Q | Seize | Thrown (the patch notes name its throw animation); equip 0.8 s, windup 0.7 s, unequip 0.7 s | TP throw | correct |
| Fade | E | Haunt | A watcher is thrown, it rises and lashes out; equip 0.85 s, windup 0.825 s | TP throw | correct |
| Fade | X | Nightfall | A forward wave fired from her position; equip 0.7 s, windup 0.6 s, unequip 1 s | TP was "lift" (both hands raised overhead) | fixed TP: cast (pushed forward) |
| Gekko | C | Mosh Pit | Overhand throw, ALT FIRE underhand; equip 0.9 s, unequip 0.85 s | TP throw, FP Bubbletov set with both throws | correct |
| Gekko | Q | Wingman | Wingman is sent forward out of his hands; equip 0.9 s, cast delay 0.4 s | TP cast, FP baby spikebot set | correct |
| Gekko | E | Dizzy | Thrown up and forward; equip 0.9 s, windup 0.65 s | TP throw, FP set | correct |
| Gekko | X | Thrash | Thrash is released and FIRE takes control of it (possession); equip 0.9 s, deploy 0.6 s | TP raise (both fists up) | close: the real cast is a release forward; no authored release pose |
| KAY/O | C | FRAG/ment | Overhand throw, ALT FIRE underhand lob; equip 0.7 s, windup 0.5 s, unequip 0.6 s | TP throw | correct |
| KAY/O | Q | FLASH/drive | Overhand throw, ALT FIRE underhand; equip 0.8 s, windup 1.6 s, unequip 0.6 s | TP throw | correct |
| KAY/O | E | ZERO/point | A suppression blade thrown at the first surface; equip 0.8 s, windup 1 s, unequip 0.5 s | TP throw | correct |
| KAY/O | X | NULL/cmd | KAY/O overloads and pulses the dome; 1 s windup, no arm pose documented | TP slam (both fists driven into the ground) | open: a ground slam is not in the real cast and no reference pose was found; needs an owned pose |

Group 4: 20 abilities checked, 12 already correct, 5 fixed, 2 close, 1 open.
Frame time (`node work/bench_abil_anim_frame.cjs`, median ms/frame, idle / mid-cast): Waylay 37.86 / 40.16, Hush 36.04 / 43.05,
Fade 43.37 / 36.18, Gekko 29.88 / 35.76, KAY/O 28.91 / 41.48. The spread between runs of one agent is large in this fake-DOM
harness (KAY/O's idle samples alone read 25.97 / 28.91 / 51.00), so these numbers show "no regression" only, not a speed-up.

### Group 5: Tejo, Brimstone, Viper, Astra, Harbor

| Agent | Key | Ability | Real animation (FP / TP) and wiki timing | What this game did | Verdict |
|---|---|---|---|---|---|
| Tejo | C | Stealth Drone | The drone is thrown forward, then the view takes it over; equip 0.8 s, deploy 0.3 s, windup 0.4 s | TP throw, FP drone prop | correct |
| Tejo | Q | Special Delivery | Sticky grenade launched overhand, ALT FIRE bounces it; equip 0.5 s, windup 0.9 s | TP throw | correct |
| Tejo | E | Guided Salvo | Tactical map, markers placed and fired; equip 0.7 s, windup 1.25 s | TP wrist (the bracer / map worked with the hand) | correct |
| Tejo | X | Armageddon | Tactical map, origin then direction, 16 segments; equip 0.6 s, windup 3.08 s | TP wrist | correct |
| Brimstone | C | Stim Beacon | Instant toss forward, no equip; unequip 0.7 s | TP throw, FP Sarge throw clip | correct |
| Brimstone | Q | Incendiary | Grenade launched from the hand, arcing with bounces; equip 1.1 s, unequip 0.7 s | TP was "cast" (push from the shoulder) | fixed TP: throw |
| Brimstone | E | Sky Smoke | Tactical map: markers placed, then ALT FIRE casts the smokes; equip 0.8 s, deploy 1 s | TP was "cast" (arm pushed out) | fixed TP: wrist (map hand, no arm push) |
| Brimstone | X | Orbital Strike | Tactical map, single placement, then the laser winds up; equip 0.74 s, windup 2 s | TP wrist | correct |
| Viper | C | Snake Bite | The canister is launched forward from the chemical launcher, it shatters on the ground; equip 0.8 s, unequip 0.7 s | TP was "under" (low underhand toss) | fixed TP: cast (launcher pushed forward) |
| Viper | Q | Poison Cloud | Emitter thrown (ALT FIRE the underhand lob), it sticks; equip 0.8 s, windup 0.75 s | TP was "cast" (push) | fixed TP: throw |
| Viper | E | Toxic Screen | The launcher fires a projectile that drops emitters along its path; equip 0.8 s, windup 0.5 s | TP cast | correct |
| Viper | X | Viper's Pit | The sprayer is raised and the cloud spreads from her; equip 0.5 s, 1 s channel + 5 s expansion, unequip 1.35 s | TP lift, FP fuel sprayer | correct |
| Astra | C | Gravity Well | A placed star is activated from Astral Form; the body channels in place with a blue outline; windup 1.25 s | TP cast | correct |
| Astra | Q | Nova Pulse | Star detonated from Astral Form; windup 1 s | TP cast | correct |
| Astra | E | Nebula | Star dissolved into smoke (F recalls it); windup 0.75 s | TP cast | correct |
| Astra | X | Cosmic Divide | Two placements in Astral Form, the wall drawn through the map; windup 2.667 s, unequip 0.4 s | TP lift | correct |
| Harbor | C | Storm Surge | Overhand throw of the water sphere, it activates on the ground; equip 0.8 s, windup 0.6 s | TP was "cast" (push) | fixed TP: throw |
| Harbor | Q | High Tide | Sphere sent forward and steered with the crosshair; equip 0.6 s, windup 2 s | TP cast, FP water sphere | correct |
| Harbor | E | Cove | Phased targeting view, then the missile is released (64 m/s); equip 0.6 s, deploy 1 s | TP throw | correct |
| Harbor | X | Reckoning | The wave spawns at his position and rolls forward; equip 0.8 s, cast 0.7 s | TP raise | correct |

Group 5: 20 abilities checked, 15 already correct, 5 fixed.
Frame time (`node work/bench_abil_anim_frame.cjs`, median ms/frame, idle / mid-cast): Tejo 37.97 / 38.76, Brimstone 37.55 / 38.64
(before this group's edit, in the first run: 33.35 / 37.35), Viper 33.17 / 37.67, Astra 34.46 / 33.69, Harbor 37.20 / 35.10.
