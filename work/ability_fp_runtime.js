// ---- ABILITY FIRST PERSON ----
// First-person ability viewmodel (work/ability_fp_runtime.js, installed by work/install_valorant.py after ABILITY EQUIP).
// Abilities are drawn by the agent's OWN native first-person arms (models/valorant/<agent>-fp.glb, the rig the guns and
// the knife use, xvFPLoad) playing Valorant's authored first-person ability clips. Every FP rig shares one skeleton
// (102 common bones), so an agent without an authored clip for an ability borrows the archetype clip by bone name from
// models/valorant/animations/FP_Abilities.glb (work/build_ability_anims.py), exactly as the shared weapon clips work.
// Phases follow the equip flow (J.eq, work/ability_equip_runtime.js): draw = equip clip over the wiki equip time
// (XAB_EQT / q.d0), ready / hold = idle loop, rel = clip start -> release frame over XABT.rel, rec = release frame -> end
// over the ability's wiki unequip time (q.rec, xUneqT), then the gun's native equip replays over its fast / instant
// re-equip time (VM.sw, xReeqT). Instant casts (no equip in Valorant) play the cast clip over the
// XCA window. The ability item (a native prop glb or an energy orb) is held in the hand bone and leaves it at release.
// Archetype clip sets: eq / idle / cast (FIRE) / alt (ALT FIRE), the hand that holds the item, the release fraction of
// each cast clip (peak palm speed measured on the clips, work/qa/abilfx/NOTES.md) and the idle play rate.
var XAF_SET = {
  // Neutral first-person cast (no authored clip for this agent / ability): a procedural gesture built from the agent's OWN FP arm
  // bones in xAfNeutral (rest pose -> hands ready in front -> push out -> back). Never another agent's clip. Finding 1/2.
  neutral: { eq: "XAF_Neutral_Equip", idle: "XAF_Neutral_Idle", cast: "XAF_Neutral_Cast", hand: "R", rel: 0.42 },
  nade: { eq: "FP_Killjoy_S0_4_Grenade_Equip", idle: "FP_Killjoy_S0_4_Swarm_Idle", cast: "FP_Core_Grenade_OverhandThrow", alt: "FP_Killjoy_S0_4_Swarm_UnderhandThrow", hand: "R", rel: 0.13, arel: 0.14 },
  paint: { eq: "FP_Clay_S0_4_Equip", idle: "FP_Clay_S0_4_Idle", cast: "FP_Core_Grenade_OverhandThrow", alt: "FP_Core_Grenade_UnderhandThrow", hand: "R", rel: 0.13, arel: 0.05 },
  flick: { eq: "FP_Guide_S0_E_Hawk_Equip", idle: "FP_Guide_S0_E_Hawk_EquipIdle", cast: "FP_Guide_S0_E_Hawk_Cast", hand: "L", rel: 0.14 },
  wolf: { eq: "FP_Guide_S0_Q_Wolf_Equip", idle: "FP_Guide_S0_Q_Wolf_Idle", cast: "FP_Guide_S0_Q_Wolf_Cast", hand: "L", rel: 0.11 },
  place: { eq: "FP_Gumshoe_S0_E_Equip", idle: "FP_Gumshoe_S0_E_Loop", cast: "FP_Gumshoe_S0_E_Fire", hand: "R", rel: 0.09 },
  gaunt: { eq: "FP_Hunter_S0_E_Equip", idle: "FP_Hunter_S0_E_IdleAdd", cast: "FP_Hunter_S0_E_Deploy", hand: "L", rel: 0.05 },
  boom: { eq: "FP_Clay_S0_E_Equip", idle: "FP_Clay_S0_E_Idle", cast: "FP_Clay_S0_E_Cast", hand: "L", rel: 0.45 },
  bomb: { eq: "FP_Killjoy_S0_X_Bomb_Equip", idle: "FP_Killjoy_S0_X_Bomb_Idle", cast: "FP_Killjoy_S0_X_Bomb_Deploy", hand: "L", rel: 0.3 },
  trade: { eq: "FP_Deadeye_S0_4_WallTrap_Equip", idle: "FP_Deadeye_S0_4_WallTrap_Idle", cast: "FP_Deadeye_S0_4_WallTrap_Place", hand: "R", rel: 0.16 },
  rdv: { eq: "FP_Deadeye_S0_E_TetherTP_Equip", idle: "FP_Deadeye_S0_E_TetherTP_Idle", cast: "FP_Deadeye_S0_E_First_Place_ArmsDown", hand: "R", rel: 0.06 },
  rdvtp: { eq: "FP_Deadeye_S0_E_TetherTP_Equip", idle: "FP_Deadeye_S0_E_TetherTP_Idle", cast: "FP_Deadeye_S0_E_TetherTP_TraptoTP", hand: "R", rel: 0.8 }, // the 1.3 s teleport flourish (business-card face, xAfSpec key e2)
  // Jett's own authored Rocklan sets (fp-rocklan-jett donor, local-only; absent clips fall back to the nade archetype).
  // Cloudburst smoke: Intro = draw, Loop = hold, Outro = the throw (release estimated mid-clip, no authored marker).
  smoke: { eq: "FP_Wushu_S0_4_Smoke_Grenade_Intro", idle: "FP_Wushu_S0_4_Smoke_Loop", cast: "FP_Wushu_S0_4_Smoke_Grenade_Outro", hand: "L", rel: 0.35 },
  // Tailwind dash: directional clips picked from the dash keys captured at cast (XAF.ddir).
  dash: { cast: "FP_Wushu_S0_E_DashN", hand: "R", rel: 0.3, dirs: { N: "FP_Wushu_S0_E_DashN", E: "FP_Wushu_S0_E_DashE", S: "FP_Wushu_S0_E_DashS", W: "FP_Wushu_S0_E_DashW" } },
  // Phoenix (fp-rocklan-phoenix donor): Blaze wall cast with the left hand; Curveball flicked with the right (left
  // variant as ALT); Hot Hands has authored equip/idle but no throw clip in the pack, so the core grenade throw stays.
  blaze: { eq: "FP_Phoenix_S0_Q_Wall_Equip", idle: "FP_Phoenix_S0_Q_Wall_Idle", cast: "FP_Phoenix_S0_Q_Wall_Fire", hand: "L", rel: 0.03 },
  firebomb: { eq: "FP_Phoenix_S0_4_FireBomb_Equip", idle: "FP_Phoenix_S0_4_FireBomb_Idle", cast: "FP_Core_Grenade_OverhandThrow", alt: "FP_Core_Grenade_UnderhandThrow", hand: "R", rel: 0.13, arel: 0.14 },
  curveball: { eq: "FP_Phoenix_S0_E_FlashBang_Equip", idle: "FP_Phoenix_S0_E_FlashBang_Idle", cast: "FP_Phoenix_S0_E_FlashBang_ThrowRight", alt: "FP_Phoenix_S0_E_FlashBang_ThrowLeft", hand: "R", rel: 0.18, arel: 0.2 },
  // Sage (fp-rocklan-sage; Thorne): her OWN authored sets - Barrier cast, Slow Orb toss, Heal self-cast (ally as ALT), Resurrection.
  barrier: { eq: "FP_Thorne_S0_E_Equip", idle: "FP_Thorne_S0_E_Idle", cast: "FP_Thorne_S0_E_Wall_Cast", hand: "R", rel: 0.3 },
  sloworb: { eq: "FP_Thorne_S0_4_SlowGrenade_Equip", idle: "FP_Thorne_S0_4_SlowGrenade_Idle", cast: "FP_Thorne_S0_4_SlowGrenade_Activate", hand: "R", rel: 0.3 },
  heal: { eq: "FP_Thorne_S0_Q_Equip", idle: "FP_Thorne_S0_Q_Idle", cast: "FP_Thorne_S0_Q_Self_Cast", alt: "FP_Thorne_S0_Q_Ally_Cast", hand: "R", rel: 0.4 },
  resurrect: { eq: "FP_Thorne_S0_X_Resurrect_Equip", idle: "FP_Thorne_S0_X_Resurrect_Idle", cast: "FP_Thorne_S0_X_Resurrect_Activate", hand: "R", rel: 0.6 },
  // KAY/O (kayo-fp own clips): FRAG/ment set, ZERO/point knife set. Flashpoint / NULL/cmd have no own clip: neutral on his own rig.
  kayofrag: { eq: "FP_Grenadier_S0_4_Equip", idle: "FP_Grenadier_S0_4_Idle", cast: "FP_Grenadier_S0_4_Cast", alt: "FP_Grenadier_S0_4_Cast_UH", hand: "R", rel: 0.2, arel: 0.2 },
  kayoknife: { eq: "FP_Grenadier_S0_E_Knife_Equip", idle: "FP_Grenadier_S0_E_Knife_Idle", cast: "FP_Grenadier_S0_E_Knife_Cast", hand: "R", rel: 0.15 },
  // Deadlock (deadlock-fp own clips): GravNet toss, Sonic Sensor, Barrier Mesh, Annihilation.
  dlgnet: { eq: "FP_Cable_S0_4_NetToss_Equip", idle: "FP_Cable_S0_4_NetToss_IdlePose", cast: "FP_Cable_S0_4_NetToss_OverhandThrow", alt: "FP_Cable_S0_4_NetToss_UnderHandThrow", hand: "R", rel: 0.2, arel: 0.2 },
  dlsensor: { eq: "FP_Cable_S0_Q_SoundSensor_Equip", idle: "FP_Cable_S0_Q_SoundSensor_Idle", cast: "FP_Cable_S0_Q_SoundSensor_Throw", hand: "R", rel: 0.25 },
  dlbarrier: { eq: "FP_Cable_S0_E_CableJam_Equip", idle: "FP_Cable_S0_E_CableJam_Idle", cast: "FP_Cable_S0_E_CableJam_Throw", hand: "R", rel: 0.3 },
  dlanni: { eq: "FP_Cable_S0_X_Ultimate_Equip", idle: "FP_Cable_S0_X_Ultimate_Idle", cast: "FP_Cable_S0_X_Ultimate_Fire", hand: "R", rel: 0.5 },
  // Viper (viper-fp own clips): Snake Bite set and Poison Cloud cast. Toxic Screen / Viper's Pit: neutral on her own rig.
  vipersnake: { eq: "FP_Pandemic_S0_4_Grenade_Equip", idle: "FP_Pandemic_S0_4_Grenade_Idle3", cast: "FP_Core_Grenade_OverhandThrow", alt: "FP_Core_Grenade_UnderhandThrow", hand: "R", rel: 0.13, arel: 0.14 },
  vipercloud: { eq: "FP_Pandemic_S0_Q_Equip_New_Cosmetic", idle: "FP_Pandemic_S0_Q_Equip_Idle_Cosmetic", cast: "FP_Pandemic_S0_Q_Fire", hand: "R", rel: 0.3 },
  // Phoenix Run It Back: his own authored equip pose (the block below adds the full first-person layer).
  phxrebirth: { eq: "FP_Phoenix_S0_X_Equip", idle: "FP_Phoenix_S0_X_Equip", cast: "FP_Phoenix_S0_X_Equip", hand: "R", rel: 0.4 },
  // Reyna (fp-rocklan-reyna; Vampire): Leer cast with the left hand; Devour / Dismiss / Empress are instant activates.
  leer: { eq: "FP_Vampire_S0_4_Equip", idle: "FP_Vampire_S0_4_Idle", cast: "FP_Vampire_S0_4_Cast", hand: "L", rel: 0.12 },
  devour: { cast: "FP_Vampire_S0_Q_Activate", hand: "L", rel: 0.05 },
  dismiss: { cast: "FP_Vampire_S0_E_Escape_Activate", hand: "R", rel: 0.05 },
  empress: { cast: "FP_Vampire_S0_X_Steroid_Cast", hand: "R", rel: 0.87 },
  // Omen (fp-rocklan-omen; Wraith): Paranoia thrown from the left, Dark Cover placed from the right, Shrouded Step
  // quick teleport, From the Shadows channels then activates.
  shrouded: { eq: "FP_Wraith_S0_E_ShortTeleport_Equip", idle: "FP_Wraith_S0_E_ShortTeleport_Equip", cast: "FP_Wraith_S0_E_ShortTeleport_Equip", hand: "R", rel: 0.08 },
  paranoia: { eq: "FP_Wraith_S0_Q_DarkSight_Equip", idle: "FP_Wraith_S0_Q_DarkSight_IdleAnim", cast: "FP_Wraith_S0_Q_DarkSight_Fire", hand: "L", rel: 0.12 },
  darkcover: { eq: "FP_Wraith_S0_Q_DarkSight_Equip", idle: "FP_Wraith_S0_Q_DarkSight_IdleAnim", cast: "FP_Wraith_4_SmokeMissile_Activate", hand: "R", rel: 0.52 }, // orb cupped in the hand on draw / hold (own Wraith clips), hurled on FIRE
  shadows: { eq: "FP_Wraith_S0_X_Teleport_Equip", idle: "FP_Wraith_S0_X_Teleport_Idle", cast: "FP_Wraith_S0_X_Teleport_Activate", hand: "R", rel: 0.82 },
  // Killjoy (fp-rocklan-killjoy): authored Alarmbot + Turret (Nanoswarm / Lockdown clips already shipped with her rig).
  alarmbot: { eq: "FP_Killjoy_S0_Q_Equip", idle: "FP_Killjoy_S0_Q_StealthDrone_Idle1", cast: "FP_Killjoy_S0_Q_Cast", hand: "R", rel: 0.27 },
  turret: { eq: "FP_Killjoy_S0_E_Equip", idle: "FP_Killjoy_S0_E_Turret_Idle", cast: "FP_Killjoy_S0_E_Cast", hand: "R", rel: 0.8 },
  // Raze: Blast Pack is an instant satchel toss with the left hand.
  satchel: { cast: "FP_Clay_Quickcast_C4", hand: "L", rel: 0.07 },
  // Skye (fp-rocklan-skye; Guide): Regrowth channel and Seekers (hawk / wolf sets already shipped with her rig).
  regrowth: { eq: "FP_Guide_S0_4_Heal_Equip", idle: "FP_Guide_S0_4_Heal_Idle", cast: "FP_Guide_S0_4_Heal_Cast_Activate", hand: "L", rel: 0.62 },
  seekers: { eq: "FP_Guide_S0_X_Ult_Equip", idle: "FP_Guide_S0_X_Ult_Idle", cast: "FP_Guide_S0_X_Ult_Cast", hand: "L", rel: 0.25 },
  // Breach (fp-rocklan-breach): all four gauntlet casts authored; two-handed slams (orb rides the busier hand).
  aftershock: { eq: "FP_Breach_S0_4_FusionBlast_Equip", idle: "FP_Breach_S0_4_FusionBlast_Idle", cast: "FP_Breach_S0_4_FusionBlast_Fire", hand: "L", rel: 0.73 },
  flashpoint: { eq: "FP_Breach_S0_Q_FlashBang_Equip", idle: "FP_Breach_S0_Q_FlashBang_Idle", cast: "FP_Breach_S0_Q_FlashBang_Fire", hand: "L", rel: 0.6 },
  faultline: { eq: "FP_Breach_S0_E_LineFissure_Equip", idle: "FP_Breach_S0_E_LineFissure_Idle", cast: "FP_Breach_S0_E_LineFissure_Fire", hand: "L", rel: 0.03 },
  rollingthunder: { eq: "FP_Breach_S0_X_EarthShatter_Equip", idle: "FP_Breach_S0_X_EarthShatter_Idle", cast: "FP_Breach_S0_X_EarthShatter_Fire", hand: "R", rel: 0.7 },
  // Cypher (fp-rocklan-cypher; Gumshoe): Cyber Cage toss, Spycam (PrivateEye) dart cam, Neural Theft - all left-handed.
  cybercage: { cast: "FP_Gumshoe_S0_4", hand: "L", rel: 0.02 },
  spycam: { eq: "FP_Gumshoe_S0_Q_Equip", idle: "FP_Gumshoe_S0_Q_Loop", cast: "FP_Gumshoe_S0_Q_Fire", hand: "L", rel: 0.07 },
  neuraltheft: { eq: "FP_Gumshoe_S0_Q_Equip", idle: "FP_Gumshoe_S0_Q_Loop", cast: "FP_Gumshoe_S0_X_Activate", hand: "L", rel: 0.18 }, // own Gumshoe device draw / hold, then X Activate
  // Astra (fp-rocklan-astra; Rift): star casts (Gravity Well / Nova Pulse / Nebula are quick pulls from the
  // astral plane) and the Cosmic Divide wall draw. BlackHole / Nebula releases sit at the end of the clip.
  gravwell: { cast: "FP_Rift_S0_4_BlackHole_Cast", hand: "R", rel: 0.95 },
  novapulse: { cast: "FP_Rift_S0_Q_Concuss_Cast", hand: "L", rel: 0.15 },
  nebula: { cast: "FP_Rift_S0_E_Smoke_Cast", hand: "L", rel: 0.95 },
  cosmicdivide: { eq: "FP_Rift_S0_X_Wall_Equip", idle: "FP_Rift_S0_X_Wall_Idle", cast: "FP_Rift_S0_X_Wall_Cast", hand: "R", rel: 0.88 },
  // Brimstone (fp-rocklan-brimstone; Sarge): Stim Beacon quick throw, Incendiary launcher, Sky Smoke, Orbital Strike.
  stimbeacon: { cast: "FP_Sarge_S0_E_Throw", hand: "R", rel: 0.15 },
  incendiary: { eq: "FP_Sarge_S0_Q_Equip", idle: "FP_Sarge_S0_Q_Idle", cast: "FP_Sarge_S0_Q_Fire", hand: "R", rel: 0.07 },
  skysmoke: { eq: "FP_Sarge_S0_4_Smoke_Equip", idle: "FP_Sarge_S0_4_Smoke_Idle", cast: "FP_Sarge_S0_4_Smoke_Fire", hand: "R", rel: 0.72 },
  orbitalstrike: { eq: "FP_Sarge_S0_X_StarCannon_Equip", idle: "FP_Sarge_S0_X_StarCannon_Idle", cast: "FP_Sarge_S0_X_StarCannon_Fire", hand: "R", rel: 0.17 },
  // Gekko (fp-rocklan-gekko; AggroBot): Mosh Pit over/under throws, Wingman, Dizzy, Thrash - his creatures ride the right hand.
  moshpit: { eq: "FP_AggroBot_S0_4_Bubbletov_Equip", idle: "FP_AggroBot_S0_4_Bubbletov_Idle", cast: "FP_AggroBot_S0_4_Bubbletov_ThrowOver", alt: "FP_AggroBot_S0_4_Bubbletov_ThrowUnder", hand: "R", rel: 0.07, arel: 0.12 },
  wingman: { eq: "FP_AggroBot_S0_Q_BabySpikebot_Equip", idle: "FP_AggroBot_S0_Q_BabySpikebot_Idle", cast: "FP_AggroBot_S0_Q_BabySpikebot_Cast", hand: "R", rel: 0.12 },
  dizzy: { eq: "FP_AggroBot_S0_E_BabyZamboni_Equip", idle: "FP_AggroBot_S0_E_BabyZamboni_Idle", cast: "FP_AggroBot_S0_E_BabyZamboni_Cast", hand: "R", rel: 0.62 },
  thrash: { eq: "FP_AggroBot_S0_X_BabyShark_Equip", idle: "FP_AggroBot_S0_X_BabyShark_Idle", cast: "FP_AggroBot_S0_X_BabyShark_Cast", hand: "L", rel: 0.02 },
  // Yoru (fp-rocklan-yoru; Stealth): Gatecrash pull, and Dimensional Drift: the authored Invis sequence - he pulls the
  // rift mask (dimensional-drift.glb, sp.prop) onto his face in the equip, holds through the drift (Equip_Idle), and the DeCloak plays on exit.
  gatecrash: { eq: "FP_Stealth_S0_X_Invis_Equip", idle: "FP_Stealth_S0_X_Invis_Equip_Idle", cast: "FP_Stealth_S0_E_DimensionalPull_Teleport", hand: "L", rel: 0.37 }, // own Stealth rift-pull draw / hold
  drift: { eq: "FP_Stealth_S0_X_Invis_Equip", idle: "FP_Stealth_S0_X_Invis_Equip_Idle", cast: "FP_Stealth_S0_X_Invis_Activate", hand: "R", rel: 0.5 },
  // Sova's bow: the left arm raises the bow (Owl Drone gauntlet raise, left-side tracks) while the right hand holds the
  // bolt (grenade-ready right-side tracks); HOLD FIRE draws the string back with the charge (xAfBowDraw).
  bow: { eq: "FP_Hunter_S0_E_Equip", idle: "FP_Hunter_S0_E_IdleAdd", cast: "FP_Hunter_S0_E_Deploy", hand: "R", rel: 0.05, rEq: "FP_Killjoy_S0_4_Grenade_Equip", rIdle: "FP_Killjoy_S0_4_Swarm_Idle", rCast: "FP_Core_Grenade_UnderhandThrow" },
  // Sova's AUTHORED bow sets (Rocklan Hunter donor): full two-arm clips, no left/right split. HOLD FIRE charges the
  // bolt: the draw clip tracks the charge power (u = pw), the hold loops once full. Fire is the release. bowA: the
  // Shock / Recon bolt bow (Q set); bowX: Hunter's Fury (X set). When the local-only donor glb is absent the rig
  // lacks set.eq and the borrowed two-arm split above runs instead (xAfTick).
  bowA: { eq: "FP_Hunter_S0_Q_Bow_EquipV2", idle: "FP_Hunter_S0_Q_Bow_IdleV2", cast: "FP_Hunter_S0_Q_Bow_Fire", draw: "FP_Hunter_S0_Q_Bow_DrawV2", drawHold: "FP_Hunter_S0_Q_Bow_DrawHoldV2", hand: "L", rel: 0.05 },
  bowX: { eq: "FP_Hunter_S0_X_Bow_Super_Equip", idle: "FP_Hunter_S0_X_Bow_Charge_Idle", cast: "FP_Hunter_S0_X_Bow_Super_Fire", draw: "FP_Hunter_S0_X_Bow_Charge", drawHold: "FP_Hunter_S0_X_Bow_Charge_Idle", hand: "L", rel: 0.05 },
};
// Borrowed sets follow how each ability is cast in Valorant: Phoenix Curveball (Q) is a quick side flick (hawk-cast, as Skye's
// thrown flash) and Hot Hands (E) a lobbed throw with an underhand ALT (grenade set); Sage Resurrection (X) pushes the hand
// straight out (Trailblazer cast); Sage Barrier Orb (C) is set down in front (Cypher place). Sova's bow is his own
// model (agents/sova.glb Bow_Static mesh, xAfBowMesh). Nothing in models/valorant matches the rest of Breach / Reyna / Omen / Jett better.
// Per agent, per key (c q e x): archetype set + held item. prop: native glb (slug) held at its bone (WeaponMaster of the
// set's hand unless the glb's own FP bone is given) scaled to sz metres; orb: an energy orb in the palm (agent VFX colour).
var XAF_K = {
  Jett: { c: { s: "smoke", orb: 0xd8f4ff }, q: { s: "gaunt", orb: 0xd8f4ff }, e: { s: "dash", orb: 0xd8f4ff } },
  Phoenix: { c: { s: "blaze", orb: 0xff7a1a }, q: { s: "firebomb", orb: 0xfff1b0 }, e: { s: "curveball", orb: 0xff7a1a }, x: { s: "phxrebirth", orb: 0xff7a1a } },
  Sova: { c: { s: "gaunt", prop: "owl-drone", sz: 0.22, bone: "Gauntlet_Socket" }, q: { s: "bowA", prop: "shock-dart", sz: 0.32, bolt: 1 }, e: { s: "bowA", prop: "recon-bolt", sz: 0.32, bolt: 1 }, x: { s: "bowX", orb: 0x4fc3ff } },
  Sage: { c: { s: "barrier", orb: 0x5fe6c8 }, q: { s: "sloworb", orb: 0x5fe6c8 }, e: { s: "heal", orb: 0x8dffd8 }, x: { s: "resurrect", orb: 0x8dffd8 } },
  Reyna: { c: { s: "leer", orb: 0xb05cff }, q: { s: "devour", orb: 0xb05cff }, e: { s: "dismiss", orb: 0xb05cff }, x: { s: "empress", orb: 0xb05cff } },
  Omen: { c: { s: "shrouded", orb: 0x6a4cff }, q: { s: "paranoia", orb: 0x6a4cff }, e: { s: "darkcover", orb: 0x6a4cff }, x: { s: "shadows", orb: 0x6a4cff } },
  Killjoy: { c: { s: "nade", prop: "nanoswarm", sz: 0.11 }, q: { s: "alarmbot", prop: "alarmbot", sz: 0.16 }, e: { s: "turret", prop: "turret", sz: 0.2 }, x: { s: "bomb", prop: "lockdown", sz: 0.24 } },
  Raze: { c: { s: "boom", prop: "boom-bot", sz: 0.22 }, q: { s: "satchel", prop: "blast-pack", sz: 0.12 }, e: { s: "paint", prop: "paintshell", sz: 0.13 }, x: { s: "gaunt", orb: 0xff8a1f } },
  Skye: { c: { s: "regrowth", orb: 0x8aff5a }, q: { s: "wolf", orb: 0x8aff5a, prop: "trailblazer-trinket", sz: 0.22 }, e: { s: "flick", orb: 0xc8ff8a, prop: "guiding-light-trinket", sz: 0.24 }, x: { s: "seekers", orb: 0x8aff5a } },
  Breach: { c: { s: "aftershock", orb: 0xff8a3a }, q: { s: "flashpoint", orb: 0xffd36a }, e: { s: "faultline", orb: 0xff8a3a }, x: { s: "rollingthunder", orb: 0xff8a3a } },
  Cypher: { c: { s: "place", prop: "trapwire", sz: 0.12 }, q: { s: "cybercage", prop: "cyber-cage", sz: 0.12 }, e: { s: "spycam", prop: "spycam", sz: 0.12 }, x: { s: "neuraltheft", prop: "neural-theft", sz: 0.3 } },
  Chamber: { c: { s: "trade", prop: "chamber-cards", coff: [0.52, 0.0025] }, q: { s: "flick", orb: 0xd8b04a }, e: { s: "rdv", prop: "chamber-cards", coff: [0, 0.6025] }, e2: { s: "rdvtp", prop: "chamber-cards", coff: [0, 0] }, x: { s: "gaunt", orb: 0xd8b04a } },
  Astra: { c: { s: "gravwell", orb: 0xb26bff }, q: { s: "novapulse", orb: 0xb26bff }, e: { s: "nebula", orb: 0xb26bff }, x: { s: "cosmicdivide", orb: 0xb26bff } },
  Brimstone: { c: { s: "stimbeacon", prop: "stim-beacon", sz: 0.3 }, q: { s: "incendiary", orb: 0xff5a1f, prop: "incendiary", sz: 0.4 }, e: { s: "skysmoke", orb: 0xff8c42 }, x: { s: "orbitalstrike", orb: 0xff5a1f } },
  Gekko: { c: { s: "moshpit", orb: 0xb8f53d }, q: { s: "wingman", orb: 0xb8f53d }, e: { s: "dizzy", orb: 0xd4ff6a }, x: { s: "thrash", prop: "baby-thrash", sz: 0.42 } }, // ult: the baby Thrash held in hand (gekko-fp.json HeldItem for the ult clips)
  Yoru: { c: { s: "nade", orb: 0x4f7cff }, q: { s: "nade", orb: 0x4f7cff }, e: { s: "gatecrash", orb: 0x4f7cff }, x: { s: "drift", prop: "dimensional-drift", sz: 0.25, off: [0, 0.04, 0.05], em: 0x3f6cff } },
  // Agents with own clips in their <agent>-fp.glb (KAY/O, Deadlock, Viper) play those. The 11 agents with no own ability clip play
  // the shared authored VALORANT FP ability sets of FP_Abilities.glb by bone name (nade / flick / wolf / gaunt / place), picked per
  // ability the way Valorant casts it; the procedural neutral gesture stays only as the fallback when a clip is missing.
  "KAY/O": { c: { s: "kayofrag", orb: 0x6ad4ff }, q: { s: "kayoknife", prop: "flashdrive", sz: 0.17 }, e: { s: "kayoknife", prop: "zeropoint", sz: 0.35 }, x: { s: "wolf", orb: 0x6ad4ff } },
  Fade: { c: { s: "nade", orb: 0x7fe0d4 }, q: { s: "nade", orb: 0x7fe0d4 }, e: { s: "flick", orb: 0x7fe0d4 }, x: { s: "wolf", orb: 0x7fe0d4 } },
  Harbor: { c: { s: "nade", orb: 0x4fc3ff }, q: { s: "wolf", orb: 0x4fc3ff }, e: { s: "nade", orb: 0x4fc3ff }, x: { s: "flick", orb: 0x4fc3ff } },
  Neon: { c: { s: "wolf", orb: 0x7df9ff }, q: { s: "nade", orb: 0x7df9ff }, e: { s: "flick", orb: 0x7df9ff }, x: { s: "gaunt", orb: 0x7df9ff } },
  Viper: { c: { s: "vipersnake", prop: "snake-bite", sz: 0.19 }, q: { s: "vipercloud", prop: "poison-cloud", sz: 0.17 }, e: { s: "nade", prop: "toxic-screen", sz: 0.28 }, x: { s: "gaunt", orb: 0x86e04f } },
  Clove: { c: { s: "flick", orb: 0xd96bff }, q: { s: "nade", orb: 0xd96bff }, e: { s: "place", orb: 0xd96bff }, x: { s: "gaunt", orb: 0xd96bff } },
  Deadlock: { c: { s: "dlgnet", orb: 0x9fb4c8 }, q: { s: "dlsensor", orb: 0x9fb4c8 }, e: { s: "dlbarrier", orb: 0x9fb4c8 }, x: { s: "dlanni", orb: 0x9fb4c8 } },
  Iso: { c: { s: "wolf", orb: 0x8a6bff }, q: { s: "nade", orb: 0x8a6bff }, e: { s: "flick", orb: 0x8a6bff }, x: { s: "gaunt", orb: 0x8a6bff } },
  Miks: { c: { s: "flick", orb: 0xff7ad9 }, q: { s: "flick", orb: 0xff7ad9 }, e: { s: "nade", orb: 0xff7ad9 }, x: { s: "gaunt", orb: 0xff7ad9 } },
  Tejo: { c: { s: "nade", orb: 0xffc04a }, q: { s: "nade", orb: 0xffc04a }, e: { s: "nade", orb: 0xffc04a }, x: { s: "gaunt", orb: 0xffc04a } },
  Veto: { c: { s: "flick", orb: 0x6fe0b0 }, q: { s: "place", orb: 0x6fe0b0 }, e: { s: "flick", orb: 0x6fe0b0 }, x: { s: "gaunt", orb: 0x6fe0b0 } },
  Vyse: { c: { s: "place", orb: 0xc9a6ff }, q: { s: "flick", orb: 0xc9a6ff }, e: { s: "nade", orb: 0xc9a6ff }, x: { s: "gaunt", orb: 0xc9a6ff } },
  Waylay: { c: { s: "nade", orb: 0xffe066 }, q: { s: "flick", orb: 0xffe066 }, e: { s: "gaunt", orb: 0xffe066 }, x: { s: "wolf", orb: 0xffe066 } },
  Hush: { c: { s: "flick", orb: 0xff4fd8 }, q: { s: "nade", orb: 0xfff2c8 }, e: { s: "nade", orb: 0xe82ac8 }, x: { s: "gaunt", orb: 0xff4fd8 } },
};
var XAF = { rig: {}, cur: null, on: false, t: 0, mode: "", err: null, last: null };
function xAfSpec(ag, k) { const a = XAF_K[ag] || XAF_K.Jett, s = a[k] || a.c; return s; }
// Neutral first-person cast gesture (finding 1/2): no authored clip exists for this agent / ability. Built once per rig from the
// agent's OWN FP arm bones (the glb rest pose + a small shoulder / elbow rotation solved once so the hands rise into view at
// chest height and push forward for a cast). It replaces every borrowed other-agent clip; no other character's animation plays.
var XAF_NB = { S: { R: [-1.19, -0.90, -1.11], L: [-1.06, -1.12, -0.94] }, E: { R: [0.21, 0.42, 0.11], L: [0.05, 0.54, 0] } };
var XAF_NCAST = { S: { R: [-1.06, -1.67, -0.94], L: [-1.06, -0.39, -0.94] }, E: { R: [0.18, 0.54, -0.09], L: [0.46, -0.20, 0] } };
function xAfNeutral(R) {
  try {
    const bones = {}, base = {}; let ok = true;
    for (const s of ["L", "R"]) for (const [k, nm] of [["S", "Shoulder"], ["E", "Elbow"]]) { const b = R.sc.getObjectByName(s + "_" + nm); if (!b) { ok = false; continue; } bones[s + k] = b; base[s + k] = b.quaternion.clone(); }
    if (!ok) return;
    const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const qAt = (s, k, a) => base[s + k].clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(a[0], a[1], a[2], "XYZ")));
    const ready = (s, k, f) => { const a = k === "S" ? XAF_NB.S[s] : XAF_NB.E[s]; return f === undefined || f === 1 ? a : mix([0, 0, 0], a, f); };
    const cast = (s, k, f) => { const a = k === "S" ? XAF_NB.S[s] : XAF_NB.E[s], b = k === "S" ? XAF_NCAST.S[s] : XAF_NCAST.E[s]; return mix(a, b, f); };
    const mk = (name, dur, keys) => {
      const times = [], val = {}; for (const s of ["L", "R"]) for (const k of ["S", "E"]) val[s + k] = [];
      for (const [u, fn] of keys) { times.push(u * dur); for (const s of ["L", "R"]) for (const k of ["S", "E"]) qAt(s, k, fn(s, k)).toArray(val[s + k], val[s + k].length); }
      const tracks = []; for (const s of ["L", "R"]) for (const k of ["S", "E"]) tracks.push(new THREE.QuaternionKeyframeTrack(bones[s + k].name + ".quaternion", times, val[s + k]));
      R.clips[name] = new THREE.AnimationClip(name, dur, tracks);
    };
    mk("XAF_Neutral_Equip", 0.8, [[0, (s, k) => ready(s, k, 0)], [0.55, (s, k) => ready(s, k, 1.06)], [1, (s, k) => ready(s, k, 1)]]);
    mk("XAF_Neutral_Idle", 2.4, [[0, (s, k) => k === "S" ? mix(XAF_NB.S[s], [0, 0, 0], 0.03) : ready(s, k, 1)], [0.5, (s, k) => k === "S" ? mix(XAF_NB.S[s], [0, 0, 0], -0.04) : ready(s, k, 1.03)], [1, (s, k) => k === "S" ? mix(XAF_NB.S[s], [0, 0, 0], 0.03) : ready(s, k, 1)]]);
    mk("XAF_Neutral_Cast", 1, [[0, (s, k) => ready(s, k, 1)], [0.2, (s, k) => ready(s, k, 0.86)], [0.42, (s, k) => cast(s, k, 1)], [0.7, (s, k) => cast(s, k, 0.3)], [1, (s, k) => ready(s, k, 1)]]);
  } catch (e) {}
}
// Cast flash: two pooled additive sprites per ability rig (core + soft halo), drawn at the casting hand. While the ability
// is out (equip / ready / hold) they give a soft pulsing charge glow; on the release frame they pop bright and fade in
// 0.24 s, tinted with the ability colour, with a small camera kick. One 64x64 white radial canvas texture made once, the
// muzzle sprite's SpriteMaterial program (no new program, no asset fetch, no per-cast allocation); hidden when idle.
var XAF_CFX = { dur: 0.24, tex: undefined, v: null, m: null };
function xAfCastFxTex() {
  if (XAF_CFX.tex !== undefined) return XAF_CFX.tex; XAF_CFX.tex = null;
  try { if (typeof document === "undefined" || !document.createElement) return null; const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.28, "rgba(255,255,255,.82)"); g.addColorStop(0.62, "rgba(255,255,255,.2)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); XAF_CFX.tex = new THREE.CanvasTexture(c); } catch (e) {}
  return XAF_CFX.tex;
}
function xAfCastFxMake() {
  try { const mk = (nm) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: xAfCastFxTex(), transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); s.name = nm; s.visible = false; s.renderOrder = 12; return s; };
    return { core: mk("xaf-cast-flash"), halo: mk("xaf-cast-halo") }; } catch (e) { return null; }
}
function xAfCastGo(R, sp, k) { const F = R && R.cfx; if (!F) return; R.cfxT = XAF_CFX.dur; const col = (sp && sp.orb) || 0xffffff;
  F.core.material.color.setHex(col); F.halo.material.color.setHex(col);
  try { rcl += 0.022; rclH += k === "q" ? -0.014 : k === "e" ? 0.014 : 0.006; } catch (e) {} } // small cast camera kick (recovers like recoil)
function xAfCastMaybe(R, k, set, P) { // release frame: the equip flow enters "cast"; a quick cast crosses the set's release fraction
  let go = false;
  if (P.ph === "cast") go = R.cfK !== k || R.cfPh !== "cast";
  else if (P.ph === "quick") { const rel = set.rel != null ? set.rel : 0.2; go = (R.cfK !== k || R.cfPh !== "quick" || !(R.cfU >= rel)) && P.u >= rel; }
  R.cfK = k; R.cfPh = P.ph; R.cfU = P.ph === "quick" ? P.u : -1;
  if (go) xAfCastGo(R, xAfSpec(R.ag, k), k);
}
function xAfCastFx(R, dt, sp, set, P) { // advance the release flash, or the soft held-charge glow; both at the casting palm (rig-root space)
  const F = R.cfx; if (!F) return;
  const hand = ((sp && sp.bolt) ? "R" : (set && set.hand)) || "R", soc = P && (R.cfxT > 0 || P.ph === "equip" || P.ph === "idle" || P.ph === "hold" || P.ph === "ready") ? xAfPalm(R, hand) : null;
  if (R.cfxT > 0) {
    R.cfxT -= dt; const t = Math.min(1, Math.max(0, 1 - R.cfxT / XAF_CFX.dur));
    if (t >= 1 || !soc || !R.root) { R.cfxT = 0; F.core.visible = false; F.halo.visible = false; if (t < 1) return; }
    else { const v = XAF_CFX.v || (XAF_CFX.v = new THREE.Vector3()); R.root.updateWorldMatrix(true, false); soc.getWorldPosition(v); v.applyMatrix4((XAF_CFX.m || (XAF_CFX.m = new THREE.Matrix4())).copy(R.root.matrixWorld).invert());
      const a = 1 - t, sc = 0.16 + 0.46 * t, sh = 0.34 + 0.85 * t;
      F.core.position.copy(v); F.core.scale.set(sc, sc, 1); F.core.material.opacity = 0.95 * Math.pow(a, 1.7); F.core.visible = true;
      F.halo.position.copy(v); F.halo.scale.set(sh, sh, 1); F.halo.material.opacity = 0.42 * Math.pow(a, 2.1); F.halo.visible = true; return; }
  }
  if (soc && R.root) { // held-charge glow: soft pulse at the holding hand while the ability is out
    const col = (sp && sp.orb) || 0xffffff; F.core.material.color.setHex(col); F.halo.material.color.setHex(col);
    const v = XAF_CFX.v || (XAF_CFX.v = new THREE.Vector3()); R.root.updateWorldMatrix(true, false); soc.getWorldPosition(v); v.applyMatrix4((XAF_CFX.m || (XAF_CFX.m = new THREE.Matrix4())).copy(R.root.matrixWorld).invert());
    const pu = 0.5 + 0.5 * Math.sin(XAF.t * 9), sc = 0.11 + 0.02 * pu, sh = 0.26 + 0.05 * pu;
    F.core.position.copy(v); F.core.scale.set(sc, sc, 1); F.core.material.opacity = 0.22 + 0.1 * pu; F.core.visible = true;
    F.halo.position.copy(v); F.halo.scale.set(sh, sh, 1); F.halo.material.opacity = 0.12 + 0.06 * pu; F.halo.visible = true; return;
  }
  if (F.core.visible) F.core.visible = false; if (F.halo.visible) F.halo.visible = false;
}
function xAfLoad(ag) { // the agent's native FP arms + the shared ability clips -> one cached ability rig per agent
  if (XAF.rig[ag]) return XAF.rig[ag];
  const slug = ag.toLowerCase().replace(/[^a-z0-9]/g, ""); // file stem: "KAY/O" is kayo-fp.glb, not kay/o-fp.glb
  const P = Promise.all([xvLoad(slug + "-fp"), xvLoad("animations/FP_Abilities"), xvLoad("animations/fp-rocklan-" + slug).catch(() => null)]).then(([arms, don, rock]) => {
    const sc = THREE.SkeletonUtils.clone(arms.scene), root = new THREE.Group(); root.name = "valorant-ability-viewmodel"; root.add(sc); root.rotation.y = Math.PI / 2;
    sc.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.raycast = XNR; o.renderOrder = 10; const conv = (m) => new THREE.MeshLambertMaterial({ name: m.name, color: m.color, map: m.map, side: THREE.DoubleSide }); o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); } });
    const am = new THREE.AnimationMixer(sc), clips = {};
    (don.animations || []).forEach((c) => { clips[c.name] = c; });
    const rockNames = []; if (rock) (rock.animations || []).forEach((c) => { if (!clips[c.name]) { clips[c.name] = c; rockNames.push(c.name); } }); // Rocklan donor only fills clips nobody else ships
    (arms.animations || []).forEach((c) => { clips[c.name] = c; }); // the agent's own authored clip wins
    const R = { ag, root, sc, am, clips, ac: {}, props: {}, sock: {}, cur: "", rcur: "", rock: !!rock, rockNames };
    R.cfx = xAfCastFxMake(); if (R.cfx) root.add(R.cfx.core, R.cfx.halo); // pooled cast flash core + halo (hidden until a release frame / held glow)
    const cam = sc.getObjectByName("Camera"); am.update(0); sc.updateMatrixWorld(true);
    const pos = cam ? cam.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, 1.67, 0); root.position.copy(pos).negate();
    xAfNeutral(R);
    root.visible = false; return R;
  });
  XAF.rig[ag] = P; P.then((R) => { XAF.rig[ag] = R; xAfWarm(R); }, (e) => { XAF.err = String(e); XAF.rig[ag] = { failed: String(e) }; });
  return P;
}
// Hitch lane (2 Dec 2026): the rig's programs were linked on the first cast / plant (its Lambert arms with the scene's fog and
// shadows: the gun viewmodel pass draws the same arms without fog, a different program; the palm orb; a loaded prop or ult gun
// was even fetched then). Once the rig is built (a match is running, normally behind the loading overlay) every ability's held
// item and the agent's ult gun / kunai ring are built hidden (as the first cast would), then the whole rig is compiled against
// the live scene (compileAsync: KHR_parallel_shader_compile links off the main thread) and its textures uploaded.
// New objects take their uuids from a private generator (xNoRng): the match's seeded Math.random stream is untouched.
function xAfWarm(R) {
  if (!R || !R.root || R.warm || typeof renderer === "undefined" || !renderer || !renderer.compileAsync || typeof scene === "undefined" || typeof camera === "undefined") return;
  R.warm = 1; const nr = typeof xNoRng === "function" ? xNoRng : (f) => f(); let fin = null; R.warmP = new Promise((r) => { fin = r; }); // the loading gate waits on this (capped there)
  nr(() => { try { for (const k of ["c", "q", "e", "x"]) { const sp = xAfSpec(R.ag, k); xAfProp(R, sp, XAF_SET[sp.s] || XAF_SET.neutral); }
    if (R.bow) xAfBow(R, false); for (const k in R.props) R.props[k].g.visible = false;
    for (const k in XAF_GUN) if (XAF_GUN[k].ag === R.ag) { const M = xAfGunModel(R, k); M.g.visible = false; if (M.k && M.k.length && !M.wd) { M.wd = []; for (let i = 0; i < M.k.length; i++) { const g = xAfWind(i); M.wd.push(g); M.g.add(g); } } } } catch (e) {} });
  const dv = xAfDevs(R);
  const t0 = performance.now(), done = () => { for (const k in R.props) if (!R.props[k].ok) return false; for (const k in R.guns || {}) if (!R.guns[k].ok) return false; for (const d of dv) if (!d.ok) return false; return !R.bow || R.bow.userData.pending === 0; };
  const go = () => { if (!done() && performance.now() - t0 < 20000) return setTimeout(go, 250); const ps = [];
    nr(() => { try { const roots = [R.root]; for (const k in R.guns || {}) if (!R.guns[k].g.parent) roots.push(R.guns[k].g); // the kunai ring floats in camera space, outside the rig
      if (dv.length) { R.dev = new THREE.Group(); R.dev.name = "xaf-warm-devices"; for (const d of dv) if (d.src) { const o = d.src.clone(true); o.userData.xdw = d.slug; o.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.raycast = XNR; } }); R.dev.add(o); } roots.push(R.dev); }
      for (const o of roots) { const p = renderer.compileAsync(o, camera, scene); if (p && p.catch) { p.catch(() => {}); ps.push(p); } if (typeof xWarmTex === "function") xWarmTex(o); } } catch (e) {} });
    Promise.all(ps).then(fin, fin); };
  go();
}
// hitch 2f: a thrown / placed ability device (Raze satchel, boom bot, paint shell, rocket; Killjoy's devices; ...) is drawn in the
// world by xvDevice as a static, unskinned copy of its glb (xvStatic) that shares the held prop's materials, so its first throw
// linked a second program variant live (Raze Q satchel glass: 2 programs, 41 ms). Load the player's world devices with the rig
// (same XV_DEVICE cache xvDevice reads, same build) and compile a copy of each (R.dev, never added to the scene) with the rig.
var XAF_DEVW = ["turret", "alarmbot", "lockdown", "boom-bot", "blast-pack", "paintshell", "trademark", "rendezvous", "spycam", "trapwire", "shock-dart", "recon-bolt"], XAF_DEVX = { Raze: ["showstopper"], Skye: ["trailblazer", "guiding-light"] };
function xAfDevs(R) { const out = []; try { if (typeof XV_DEVICE === "undefined" || typeof xvLoad !== "function" || typeof xvStatic !== "function" || typeof XV === "undefined" || !XV.config) return out;
  const sl = []; for (const k of ["c", "q", "e", "x"]) { const sp = (XAF_K[R.ag] || {})[k]; if (sp && sp.prop && XAF_DEVW.indexOf(sp.prop) >= 0 && sl.indexOf(sp.prop) < 0) sl.push(sp.prop); } for (const s of XAF_DEVX[R.ag] || []) sl.push(s);
  return xDevLoad(sl);
} catch (e) {} return out; }
function xDevLoad(sl) { const out = []; try { if (typeof XV_DEVICE === "undefined" || typeof xvLoad !== "function" || typeof xvStatic !== "function" || typeof XV === "undefined" || !XV.config) return out;
  for (const slug of sl) { if (!XV_DEVICE[slug] && performance.now() < (XV_DEVFAIL[slug] || 0)) continue;
    if (!XV_DEVICE[slug]) XV_DEVICE[slug] = xvLoad(slug).then((gl) => xvStatic(gl, XV.config[slug])).catch((e) => { delete XV_DEVICE[slug]; XV_DEVFAIL[slug] = performance.now() + XV_DEVRETRY; throw e; });
    const d = { ok: false, src: null, slug }; out.push(d); XV_DEVICE[slug].then((s) => { d.src = s; d.ok = true; }, () => { d.ok = true; }); }
} catch (e) {} return out; }
// hitch P1 (2 Dec 2026): the bots' world devices. Enemy and ally bots throw / place the same devices as the player (boom bots,
// satchels, Killjoy's turret / alarm bot / Lockdown, Sova's darts, Cypher's, Chamber's, Skye's): xvDevice builds each as the
// static copy above on its first cast, so a bot's first device linked its programs live. The loading gate's rigs step
// loads the world devices of every agent in the match roster the player's rig did not already warm, compiles one copy of
// each (XDW.g, never in the scene) and uploads it (xWarmStaged); a software renderer queries its programs (xPrimeProgs).
var XDW = { done: new Set(), g: null, cap: 8000 };
function xDevWarm() { try { if (typeof renderer === "undefined" || !renderer || !renderer.compileAsync || typeof XAF_K === "undefined") return null;
  const ags = []; const add = (a) => { if (a && ags.indexOf(a) < 0) ags.push(a); }; add((J && J.pick) || "Jett"); for (const b of bots.concat(allies)) { try { add(xBAg(b)); } catch (e) {} }
  const R = typeof XAF !== "undefined" && XAF.rig ? XAF.rig[(J && J.pick) || "Jett"] : null, mine = new Set();
  if (R && R.dev) R.dev.traverse((o) => { if (o.userData.xdw) mine.add(o.userData.xdw); });
  const sl = []; for (const ag of ags) { for (const k of ["c", "q", "e", "x"]) { const sp = (XAF_K[ag] || {})[k]; if (sp && sp.prop && XAF_DEVW.indexOf(sp.prop) >= 0 && sl.indexOf(sp.prop) < 0) sl.push(sp.prop); } for (const x of XAF_DEVX[ag] || []) if (sl.indexOf(x) < 0) sl.push(x); }
  const want = sl.filter((x) => !XDW.done.has(x) && !mine.has(x)); if (!want.length) return null;
  const dv = xDevLoad(want), t0 = performance.now(), nr = typeof xNoRng === "function" ? xNoRng : (f) => f();
  return new Promise((fin) => { const go = () => { if (dv.some((d) => !d.ok) && performance.now() - t0 < XDW.cap) return setTimeout(go, 100); let p = null;
    nr(() => { try { if (!XDW.g) { XDW.g = new THREE.Group(); XDW.g.name = "xdw-warm-devices"; } for (let i = 0; i < dv.length; i++) { const d = dv[i]; if (!d.src) continue; XDW.done.add(want[i]); const o = d.src.clone(true); o.userData.xdw = want[i]; o.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.raycast = XNR; } }); XDW.g.add(o); }
      p = renderer.compileAsync(XDW.g, camera, scene); if (typeof xWarmTex === "function") xWarmTex(XDW.g); } catch (e) {} });
    Promise.resolve(p).then(fin, fin); }; go(); }); } catch (e) { return null; } }
function xAfReady(ag) { const R = XAF.rig[ag]; return R && R.sc ? R : null; }
function xAfSide(c, side) { // a clip restricted to one arm's tracks (L_ or R_ bones), for the two-handed bow pose
  const k = c.name + "|" + side; xAfSide.c = xAfSide.c || {}; if (xAfSide.c[k]) return xAfSide.c[k];
  const re = new RegExp("^" + side + "_"); return (xAfSide.c[k] = new THREE.AnimationClip(k, c.duration, c.tracks.filter((t) => re.test(t.name.split(".")[0]))));
}
function xAfAct(R, name, side) { const c0 = R.clips[name]; if (!c0) return null; const c = side ? xAfSide(c0, side) : c0, key = c.name; return R.ac[key] || (R.ac[key] = R.am.clipAction(c)); }
function xAfIdleBase(R, name) { // some shipped Idle clips key bone positions at 0 (first key) (additive deltas): played alone they collapse the arms into the skeleton root. Returns the matching Equip clip to hold instead.
  const c = R.clips[name]; if (!c) return null;
  if (c.userData && c.userData.add === undefined || !c.userData) { c.userData = c.userData || {}; const t = c.tracks.find((x) => /_Hand\.position$/.test(x.name)); c.userData.add = !!t && t.values[0] === 0 && t.values[1] === 0 && t.values[2] === 0; }
  if (!c.userData.add) return null;
  if (name === XAF_SET.bowA.idle && R.clips[XAF_SET.bowX.idle]) return XAF_SET.bowX.idle; // the Q bow takes use a different rotation basis than the rig (arms fold): hold the known-good Hunter's Fury stance instead
  if (name === XAF_SET.bowA.idle && R.clips[XAF_SET.bowA.eq]) return XAF_SET.bowA.eq;
  const eq = name.replace(/_(Idle|EquipIdle|Loop)\w*$/, "_Equip"); if (eq !== name && R.clips[eq]) return eq;
  return R.lastEq && R.clips[R.lastEq] ? R.lastEq : null;
}
function xAfPose(R, name, u, rName, ru) { // sample clip `name` at fraction u (and, for the bow, the right arm from rName at ru)
  // The mixer skips unchanged keys. Restore the raw pose before it samples again.
  if (R.cardFingerBase) for (const entry of R.cardFingerBase.values()) if (entry.on) { entry.b.quaternion.copy(entry.q); entry.on = false; }
  if (!rName) { const eq = xAfIdleBase(R, name); if (eq) { name = eq; u = 0.999; } } // zero-position (additive-authored) idle clips: hold the end of the equip pose
  const a = xAfAct(R, name, rName ? "L" : ""), b = rName ? xAfAct(R, rName, "R") : null; if (!a) return false;
  if (/_Equip$/.test(name)) R.lastEq = name;
  const key = name + "|" + (rName || ""); if (R.cur !== key) { R.am.stopAllAction(); a.reset().play(); if (b) b.reset().play(); R.cur = key; }
  const set = (x, v) => { if (x) x.time = Math.min(x.getClip().duration - 0.001, Math.max(0, v) * x.getClip().duration); };
  set(a, u); if (b) set(b, ru); R.am.update(0); xAfPalmFix(R); return true;
}
function xAfPalmFix(R) { // the palm sockets follow the posed hand: the knuckle moves relative to the wrist as the fingers curl, so a bind-pose offset left the held item up to 6 cm off the palm
  for (const side of ["L", "R"]) { const s = R.sock["palm" + side], h = xAfBone(R, side + "_Hand"), m = xAfBone(R, side + "_Middle1"); if (!s || !h || !m) continue; R.sc.updateMatrixWorld(true); s.position.copy(h.worldToLocal(h.getWorldPosition(new THREE.Vector3()).lerp(m.getWorldPosition(new THREE.Vector3()), 0.55))); }
}
function xAfBone(R, n) { return R.sock[n] || (R.sock[n] = R.sc.getObjectByName(n)); }
function xAfPalm(R, side) { // a socket in the palm, child of the hand bone (between the wrist and the middle knuckle)
  const k = "palm" + side; if (R.sock[k]) return R.sock[k];
  const h = xAfBone(R, side + "_Hand"), m = xAfBone(R, side + "_Middle1"), s = new THREE.Object3D(); s.name = "xaf-palm-" + side;
  if (h) { h.add(s); if (m) { R.sc.updateMatrixWorld(true); const w = h.getWorldPosition(new THREE.Vector3()).lerp(m.getWorldPosition(new THREE.Vector3()), 0.55); s.position.copy(h.worldToLocal(w)); } }
  return (R.sock[k] = s);
}
function xAfProp(R, sp, set) { // the item held for this ability (cached per rig)
  const key = sp.prop ? sp.prop + (sp.coff ? "|" + sp.coff.join(",") : "") : "orb" + (sp.orb || 0).toString(16); let P = R.props[key];
  if (!P) {
    P = R.props[key] = { g: new THREE.Group(), ok: false }; P.g.name = "xaf-prop-" + key; P.g.visible = false;
    if (sp.prop) xvLoad(sp.prop).then((gl) => { const o = THREE.SkeletonUtils.clone(gl.scene), b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), m = Math.max(s.x, s.y, s.z) || 1, c = b.getCenter(new THREE.Vector3());
      o.traverse((x) => { if (x.isMesh) { x.frustumCulled = false; x.castShadow = x.receiveShadow = false; x.raycast = XNR; x.renderOrder = 11; if (sp.coff) { x.material = x.material.clone(); const mt = x.material; if (mt.map) { mt.map = mt.map.clone(); mt.map.wrapS = mt.map.wrapT = THREE.RepeatWrapping; mt.map.offset.set(sp.coff[0], sp.coff[1]); mt.map.needsUpdate = true; } } } }); // coff: card-face variant = UV offset into the shared atlas (chamber-cards: trademark 0.52,0.0025 / rendezvous 0,0.6025 / business 0,0, kingdomarchives.com/modelviewer/chamber-cards)
      // Chamber's prop is authored in the animated R_WeaponMaster frame, at native size.
      // Keep that frame and its fold tracks instead of moving the card into the palm.
      if (sp.prop === "chamber-cards") { P.card = { mixer: new THREE.AnimationMixer(o), clips: new Map(gl.animations.map(clip => [clip.name, clip])), action: null }; }
      else {const k = (sp.sz || 0.15) / m; o.scale.setScalar(k); o.position.copy(c).multiplyScalar(-k); if (sp.rot) o.rotation.set(sp.rot[0] * Math.PI / 180, sp.rot[1] * Math.PI / 180, sp.rot[2] * Math.PI / 180); if (sp.em) o.traverse((x) => { if (x.isMesh || x.isSkinnedMesh) [].concat(x.material).forEach((m) => { m.emissive = new THREE.Color(sp.em); m.emissiveIntensity = sp.emi || 0.8; }); }); } P.g.add(o); if (sp.off) P.g.position.set(sp.off[0], sp.off[1], sp.off[2]); P.ok = true; }).catch((e) => { XAF.err = String(e); });
    else { const mat = new THREE.MeshBasicMaterial({ color: sp.orb || 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
        core = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), mat), halo = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), mat.clone());
      halo.material.opacity = 0.42; [core, halo].forEach((x) => { x.frustumCulled = false; x.raycast = XNR; x.renderOrder = 11; }); P.g.add(core, halo); P.halo = halo; P.ok = true; }
  }
  const hand = sp.bolt ? "R" : set.hand || "R", bone = sp.prop === "chamber-cards" ? xAfBone(R, "R_WeaponMaster") : sp.prop ? (sp.bone && xAfBone(R, sp.bone)) || xAfPalm(R, hand) : xAfPalm(R, hand);
  if (P.g.parent !== bone && bone) bone.add(P.g);
  for (const k in R.props) if (R.props[k] !== P) R.props[k].g.visible = false;
  xAfBow(R, /^bow/.test(sp.s) ? sp.s : false);
  return P;
}
// The first-person arms and card are separate assets, but their paired takes share timing.
// Idle (and Trademark equip) has no separate prop take: use the flat hold pose.
const XAF_CARD_CLIP = {
  FP_Deadeye_S0_E_TetherTP_Equip: "AB_Deadeye_S0_E_TetherTP_Equip",
  FP_Deadeye_S0_E_First_Place_ArmsDown: "AB_Deadeye_S0_E_TetherTP_First_Place",
  FP_Deadeye_S0_E_TetherTP_TraptoTP: "AB_Deadeye_S0_E_TetherTP_TraptoTP",
  FP_Deadeye_S0_4_WallTrap_Place: "AB_Deadeye_S0_4_WallTrap_Place"
};
// Tiny socket corrections in model space (metres/radians), fitted against the skinned glove.
const XAF_CARD_FIT = {
  trade: { eq: [.006,.002,-.006,0,.065,-.065], hold: [.006,-.004,0,-.065,0,.065], cast: [.006,-.002,0,.065,.065,0] },
  rdv: { eq: [.006,.004,.004,-.065,.1,0], hold: [0,.004,.002,-.065,0,0], cast: [0,.004,.002,-.065,0,0] },
  rdvtp: { cast: [.006,.004,.002,0,-.1,0] }
};
const XAF_C_CARD_FINGER = [["R_Thumb2",-.025,-.115,.17],["R_Thumb3",-.115,-.17,-.045],["R_Index1",-.03,-.17,.17],["R_Index2",0,-.1,.1],["R_Middle1",0,.17,.1]];
const XAF_C_CARD_EARLY = [["R_Thumb2",-.055,-.17,.03],["R_Thumb3",-.025,-.115,.115],["R_Index1",-.17,-.1,.1]];
const XAF_C_CARD_LATE = [["R_Index1",.17,-.17,.1],["R_Index2",.1,-.1,.1],["R_Middle1",-.1,.17,.1],["R_Middle2",-.1,.17,0]];
const XAF_C_CARD_THUMB = [["R_Thumb1",-.07,-.17,.17],["R_Thumb2",0,-.1,.145],["R_Thumb3",-.045,-.1,.1]];
const XAF_C_CARD_HANDOFF = [["R_Thumb1",-.037,-.09,.09],["R_Thumb2",.005,0,.058],["R_Index1",-.005,0,.175],["L_Thumb2",0,-.143,-.09],["L_Index1",-.09,0,-.09],["L_Middle1",0,.09,.09]];
function xAfCardFingerFit(R, style, phase, u) {
  if (style !== "trade" || phase !== "equip") return;
  const early = u > .035 && u < .32, middle = u > .27 && u < .91;
  const late = u > .74 && u < 1;
  const thumb = u < .34;
  if (!thumb && !early && !middle && !late) return;
  const d = XAF.cardAxis || (XAF.cardAxis = new THREE.Vector3());
  const a = early ? .75*Math.sin(Math.PI*(u-.035)/.285) : 0;
  const m = middle ? .58*Math.sin(Math.PI*(u-.27)/.64) : 0;
  const apply = (list, weight) => { for (const [name,x,y,z] of list) {
    const b=xAfBone(R,name); if (!b) continue;
    const saved=R.cardFingerBase || (R.cardFingerBase=new Map());
    let e=saved.get(b); if(!e){e={b,q:new THREE.Quaternion(),on:false};saved.set(b,e);}
    if (!e.on) { e.q.copy(b.quaternion); e.on=true; }
    if(x)b.rotateOnAxis(d.set(1,0,0),weight*x);
    if(y)b.rotateOnAxis(d.set(0,1,0),weight*y);
    if(z)b.rotateOnAxis(d.set(0,0,1),weight*z);
  } };
  if (early) apply(XAF_C_CARD_EARLY,a);
  if (thumb) apply(XAF_C_CARD_THUMB,.85*(1-THREE.MathUtils.smoothstep(u,.22,.34)));
  if (u > .21 && u < .325) apply(XAF_C_CARD_HANDOFF,.85*Math.sin(Math.PI*(u-.21)/.115));
  if (middle) apply(XAF_C_CARD_FINGER,m);
  if (late) apply(XAF_C_CARD_LATE,.70*Math.sin(Math.PI*(u-.74)/.26));
}
function xAfCardPose(P, clipName, u, style, phase) {
  const C = P.card, take = C && C.clips.get(XAF_CARD_CLIP[clipName]); if (!C) return;
  const a = take ? C.mixer.clipAction(take) : null;
  if (a !== C.action) { C.mixer.stopAllAction(); C.action = a; if (a) a.reset().play(); }
  if (a) { a.time = Math.min(take.duration - 0.001, Math.max(0, u) * take.duration); C.mixer.update(0); }
  const fit = XAF_CARD_FIT[style];
  if (!fit) return;
  const kind = phase === "equip" ? "eq" : (phase === "cast" || phase === "quick") ? "cast" : "hold";
  const to = fit[kind] || fit.hold || fit.cast, from = kind === "eq" ? to : (fit.hold || to), end = kind === "eq" ? (fit.hold || to) : to;
  const f = kind === "eq" ? THREE.MathUtils.smoothstep(u, 0.8, 1) : kind === "cast" && phase !== "quick" ? THREE.MathUtils.smoothstep(u, 0, 0.06) : 1;
  P.g.position.set(THREE.MathUtils.lerp(from[0],end[0],f),THREE.MathUtils.lerp(from[1],end[1],f),THREE.MathUtils.lerp(from[2],end[2],f));
  P.g.rotation.set(THREE.MathUtils.lerp(from[3],end[3],f),THREE.MathUtils.lerp(from[4],end[4],f),THREE.MathUtils.lerp(from[5],end[5],f));
  if (style === "trade" && kind === "eq" && u < .34) {
    const a = .8 * (1-THREE.MathUtils.smoothstep(u,.14,.34));
    P.g.position.x += .0065*a; P.g.position.y -= .0035*a; P.g.position.z -= .0055*a;
    P.g.rotation.x -= .065*a; P.g.rotation.y += .04*a;
  }
  if (style === "trade" && kind === "eq" && u > .21 && u < .325) {
    const a = .8 * Math.sin(Math.PI*(u-.21)/.115);
    P.g.position.x += .0065*a; P.g.position.y -= .0035*a; P.g.position.z += .0035*a;
    P.g.rotation.y -= .04*a;
  }
  if (style === "trade" && kind === "eq" && u > .27 && u < .91) {
    const a = Math.sin(Math.PI * (u - .27) / .64);
    P.g.position.x -= .001 * a; P.g.position.y -= .0035 * a; P.g.position.z += .0035 * a;
    P.g.rotation.x += .065 * a; P.g.rotation.y -= .025 * a;
  }
}
function xAfBowMesh(gl) { // Sova's own bow: the Hunter_Bow primitives of his agent model (agents/sova.glb, skinned to the Bow_Static bone; no FP bow glb ships), baked static in that bone's space and centred on the grip
  const g = new THREE.Group(), box = new THREE.Box3();
  gl.scene.traverse((o) => { if (!o.isSkinnedMesh) return; const mats = [].concat(o.material); if (!mats.some((m) => /^Hunter_Bow/.test(m.name))) return;
    const bi = o.skeleton.bones.findIndex((b) => b.name === "Bow_Static"); if (bi < 0) return;
    const geo = o.geometry.clone(); geo.deleteAttribute("skinIndex"); geo.deleteAttribute("skinWeight"); geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(o.skeleton.boneInverses[bi], o.bindMatrix));
    const conv = (m) => new THREE.MeshLambertMaterial({ name: m.name, color: m.color, map: m.map, emissive: /Emissive/.test(m.name) ? 0x3fb8ff : 0x000000, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, Array.isArray(o.material) ? o.material.map(conv) : conv(o.material)); geo.computeBoundingBox(); box.union(geo.boundingBox); g.add(mesh); });
  const c = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3()); g.children.forEach((m) => m.position.sub(c)); g.userData.size = box.isEmpty() ? 0 : box.getSize(new THREE.Vector3()).y;
  return g;
}
function xAfBowMeshX(gl) { // Hunter's Fury bow (hunters-fury.glb): 3 skinned meshes (body, energy string, emissive wings), baked static at the bind pose, centred on the grip
  const g = new THREE.Group(), box = new THREE.Box3();
  gl.scene.updateMatrixWorld(true);
  gl.scene.traverse((o) => { if (!o.isSkinnedMesh) return;
    const geo = o.geometry.clone(); geo.deleteAttribute("skinIndex"); geo.deleteAttribute("skinWeight"); geo.applyMatrix4(o.matrixWorld);
    const conv = (m) => new THREE.MeshLambertMaterial({ name: m.name, color: m.color, map: m.map, emissive: /Emissive|String/i.test(m.name) ? 0x3fb8ff : 0x000000, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, Array.isArray(o.material) ? o.material.map(conv) : conv(o.material)); geo.computeBoundingBox(); box.union(geo.boundingBox); g.add(mesh); });
  const c = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3()); g.children.forEach((m) => m.position.sub(c)); g.userData.size = box.isEmpty() ? 0 : box.getSize(new THREE.Vector3()).y;
  return g;
}
function xAfBow(R, on) { // the bow in Sova's left fist, upright in view (limbs along the view's up axis, curve toward the aim).
  // on: false to hide, else the set name ("bow" / "bowA" = his own bow baked from agents/sova.glb; "bowX" = the Hunter's Fury energy bow, hunters-fury.glb)
  let b = R.bow;
  if (!b && on) {
    b = R.bow = new THREE.Group(); b.name = "xaf-prop-bow"; const inner = new THREE.Group(); inner.rotation.y = Math.PI / 2; b.add(inner); // bow-bone x (limb curve) -> view forward, y (limbs) -> view up
    b.userData.kinds = {}; b.userData.pending = 2;
    const addBow = (m, k) => { if (!m.children.length) return; m.scale.setScalar((k === "X" ? 1.25 : 1) * XAF.bowH / (m.userData.size || XAF.bowH)); m.traverse((x) => { if (x.isMesh) { x.frustumCulled = false; x.raycast = XNR; x.renderOrder = 11; } }); m.visible = false; inner.add(m); b.userData.kinds[k] = m; b.userData.ok = true; };
    xvLoad("agents/sova").then((gl) => addBow(xAfBowMesh(gl), "A")).catch((e) => { XAF.err = String(e); }).finally(() => { b.userData.pending--; });
    xvLoad("hunters-fury").then((gl) => addBow(xAfBowMeshX(gl), "X")).catch((e) => { XAF.err = String(e); }).finally(() => { b.userData.pending--; });
    xAfPalm(R, "L").add(b);
  }
  if (!b) return; b.visible = !!on; if (!on) return;
  const kind = on === "bowX" && b.userData.kinds.X ? "X" : "A";
  for (const k in b.userData.kinds) b.userData.kinds[k].visible = k === kind;
  const cam = R.root.parent; if (!cam || !b.parent) return; // keep the bow upright in the view whatever the fist's bone axes
  cam.updateMatrixWorld(true); const qc = cam.getWorldQuaternion(new THREE.Quaternion()), qp = b.parent.getWorldQuaternion(new THREE.Quaternion());
  const pose = (on === "bowX" || /_X_Bow/.test(R.cur)) ? (XAF.bowQX || (XAF.bowQX = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.14, -1.40)))) : (XAF.bowQ || (XAF.bowQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.75, 0.3))));
  b.quaternion.copy(qp.invert().multiply(qc).multiply(pose)); // canted and turned so the limbs read, as Valorant holds it
}
XAF.bowH = 0.78; // held bow height in view (m): the stowed model is 0.57 m on his back
function xAfBowDraw(R, pw) { // HOLD FIRE: the right hand pulls the bolt back toward the cheek with the charge (0..1)
  const s = xAfBone(R, "R_Shoulder"), e = xAfBone(R, "R_Elbow"); if (!s || !e || !(pw > 0)) return;
  const q = new THREE.Quaternion(); q.setFromEuler(new THREE.Euler(0, 0, -0.55 * pw)); s.quaternion.multiply(q); q.setFromEuler(new THREE.Euler(0, 0, 0.9 * pw)); e.quaternion.multiply(q);
}
// Crisp first-person hand action on the rig's arm group (camera-space metres / radians, keyframed from the equip flow, no
// allocation, no extra objects): the arms rise into view during the equip draw with a small settle, a held charge pulls
// them back (Breach Fault Line), the release gives a quick push follow-through and the recover lets them drop out.
function xAfAction(R, P, sp, dt, q) {
  const sc = R && R.sc; if (!sc) return; const A = R.act || (R.act = { bp: sc.position.clone(), bq: sc.quaternion.clone(), q: new THREE.Quaternion(), e: new THREE.Euler() });
  if (sp && /^bow/.test(sp.s)) { sc.position.copy(A.bp); sc.quaternion.copy(A.bq); return; } // Sova's bow sets carry their own draw clips and framing
  let fx = 0, fy = 0, fz = 0, rx = 0, rz = 0; const ph = P && P.ph, u = P && P.u >= 0 ? P.u : 0;
  if (ph === "equip") { // draw: arms rise from below, ease out and level with a small settle at the hold pose
    const t = Math.max(0, Math.min(1, u)), e = 1 - Math.pow(1 - t, 3), s = Math.sin(Math.PI * t) * (1 - t);
    fx -= (1 - e) * 0.035; fy -= (1 - e) * 0.085 + s * 0.012; rz += (1 - e) * 0.17 + s * 0.05;
  } else if (ph === "hold") { // held wind-up: pull the arms back / down with the charge power
    let pw = 0; try { if (sp && sp.s === "faultline" && q && typeof xEqHoldPw === "function") pw = xEqHoldPw(q) || 0; } catch (e) {}
    if (pw > 0) { fx -= 0.07 * pw; fy -= 0.016 * pw; rz += 0.05 * pw; }
  } else if (ph === "cast") { // release: quick push along the view then slow to the hold pose
    const a = Math.min(1, u / 0.05), b = Math.max(0, 1 - Math.max(0, u - 0.05) / 0.22), t = a * b;
    fx += 0.036 * t; fy += 0.009 * t; rz -= 0.04 * t;
  } else if (ph === "quick") { // instant cast: raise into the release fraction, then the same push follow-through
    const rel = sp && sp.rel != null ? sp.rel : 0.2, d = u - rel, t = d < 0 ? 0 : Math.min(1, d / 0.05) * Math.max(0, 1 - Math.max(0, d - 0.05) / 0.22);
    fx += 0.036 * t; fy += 0.009 * t; rz -= 0.04 * t; fy -= Math.max(0, 1 - Math.min(1, u / Math.max(0.05, rel))) * 0.05;
  } else if (ph === "recover") { // arms drop a little on the way out (gun comes back)
    const t = Math.sin(Math.PI * Math.min(1, Math.max(0, u))); fy -= 0.022 * t; rz += 0.03 * t;
  }
  sc.position.set(A.bp.x + fx, A.bp.y + fy, A.bp.z + fz);
  if (rx || rz) sc.quaternion.copy(A.bq).multiply(A.q.setFromEuler(A.e.set(rx, 0, rz, "XYZ"))); else sc.quaternion.copy(A.bq);
}
// Pure timing: which clip of the set plays at which fraction for an equip state (exported for tests).
function xAfPhase(set, q, rel, rec) {
  const c = (x) => Math.max(0, Math.min(1, x)), f = q.alt && set.alt ? set.arel || set.rel : set.rel, cast = q.alt && set.alt ? set.alt : set.cast;
  if (q.st === "draw") return { ph: "equip", clip: set.eq, u: c(1 - q.t / (q.d0 || XABT.draw)), item: true };
  if (q.st === "ready" || q.st === "hold" || q.st === "mark" || q.st === "steer") return { ph: q.st === "ready" ? "idle" : "hold", clip: set.idle, u: -1, item: true }; // mark: Omen Dark Cover marker move; steer: Skye Guiding Light held in hand
  if (q.st === "rel") return { ph: "cast", clip: cast, u: c(f * (1 - q.t / rel)), item: true };
  if (q.st === "rec") return { ph: "recover", clip: cast, u: c(f + (1 - f) * (1 - q.t / rec)), item: false };
  return null;
}
// ---- ult / ability guns on the same native arms ----
// Raze Showstopper, Chamber Headhunter / Tour De Force and Jett Blade Storm are held weapons in Valorant, each with its own
// authored first-person set on the agent's FP rig (raze-fp / chamber-fp / jett-fp .glb; durations are the SequenceLength
// of <agent>-fp.json). Showstopper ships its own skinned glb + AB_ clips (showstopper.json); Headhunter and Tour De Force
// ship no model, so the closest native weapon stands in, in the same R_WeaponMaster slot the guns use (xvFPLoad): the
// Sheriff (Valorant's heavy revolver) for Headhunter, the Operator (bolt sniper) for Tour De Force. Blade Storm floats
// its daggers around the open hands (the kunai are original 3D geometry built here, xKunai - hk-41) and throws them with the Wushu Attack01-05
// set, alternating the throwing hand as authored. Equip = the authored equip clip over the gameplay windup where one
// exists (XAB_WIND showstopper 1.4 s / tourDeForce 2.3 s), otherwise over its authored length; a fire plays the fire clip
// at authored speed (interrupted by the next fire); idle loops at its authored length.
var XAF_GUN = {
  rk: { ag: "Raze", model: "showstopper", eq: "FP_Clay_S0_X_RocketLauncher_Equip", idle: "FP_Clay_S0_X_RocketLauncher_Idle", fire: ["FP_Clay_S0_X_RocketLauncher_Fire"],
    gun: { FP_Clay_S0_X_RocketLauncher_Equip: "AB_Clay_S0_X_RocketLauncher_Equip", FP_Clay_S0_X_RocketLauncher_Idle: "AB_Clay_S0_X_RocketLauncher_Idle", FP_Clay_S0_X_RocketLauncher_Fire: "AB_Clay_S0_X_RocketLauncher_Fire" },
    L: { eq: 1.9167, idle: 3.1667, fire: [0.8333] }, wind: "showstopper" },
  hp: { ag: "Chamber", model: "headhunter", wind: "headhunter", eq: "FP_Deadeye_S0_Q_DestabilizePistol_Equip", idle: "FP_Deadeye_S0_Q_DestabilizePistol_Idle", fire: ["FP_Deadeye_S0_Q_DestabilizePistol_Fire"],
    gun: { FP_Deadeye_S0_Q_DestabilizePistol_Equip: "AB_Deadeye_S0_Q_DestabilizePistol_Equip", FP_Deadeye_S0_Q_DestabilizePistol_Idle: "Idle", FP_Deadeye_S0_Q_DestabilizePistol_Fire: "AB_Deadeye_S0_Q_DestabilizePistol_Fire" },
    L: { eq: 1, idle: 3, fire: [0.8333] } },
  // Blade Storm: daggers floating around the open hands (xAfKnifeRing); Attack01-05 flick right, left, right, left, right
  // (peak hand speed on the clips: R 0.05, L 0.05, R 0.1, L 0.1, R 0.05 of the clip); RightClickAttack is the two-handed flurry.
  bs: { ag: "Jett", knives: 1, wind: "bladeStorm", eq: "FP_Wushu_S0_X_Equip", idle: "FP_Wushu_S0_X_Idle", fire: ["FP_Wushu_S0_X_Attack01", "FP_Wushu_S0_X_Attack02", "FP_Wushu_S0_X_Attack03", "FP_Wushu_S0_X_Attack04", "FP_Wushu_S0_X_Attack05"],
    hand: ["R", "L", "R", "L", "R"], rel: [0.06, 0.06, 0.1, 0.1, 0.06], alt: "FP_Wushu_S0_X_RightClickAttack", arel: 0.08,
    L: { eq: 1.6667, idle: 3.9833, fire: [0.9667, 1.15, 0.9833, 1.0667, 0.8667], alt: 1.3 } },
  sn: { ag: "Chamber", model: "tour-de-force", eq: "FP_Deadeye_S0_X_Ultimate_Equip", idle: "FP_Deadeye_S0_X_Ultimate_Idle", fire: ["FP_Deadeye_S0_X_Ultimate_Fire"],
    gun: { FP_Deadeye_S0_X_Ultimate_Equip: "AB_Deadeye_S0_X_Ultimate_Equip", FP_Deadeye_S0_X_Ultimate_Idle: "AB_Deadeye_S0_X_Ultimate_Idle", FP_Deadeye_S0_X_Ultimate_Fire: "AB_Deadeye_S0_X_Ultimate_Fire" },
    L: { eq: 3, idle: 3, fire: [2.6167] }, wind: "tourDeForce" },
};
XAF.gs = null;
function xAfGunEqT(G) { return G.wind && typeof XAB_WIND !== "undefined" && XAB_WIND[G.wind] ? XAB_WIND[G.wind] : G.L.eq; }
// Pure timing (exported for tests): s = { t: s since the equip, f: s since the last fire (-1 none), n: fires so far, alt, fired }
function xAfGunPhase(G, s, eqT) {
  const i = Math.max(0, (s.n | 0) - 1) % G.fire.length, alt = !!(s.alt && G.alt), fc = alt ? G.alt : G.fire[i], fl = alt ? G.L.alt : G.L.fire[i], eq = eqT == null ? xAfGunEqT(G) : eqT;
  if (s.f >= 0 && s.f < fl) return { ph: "fire", clip: fc, u: s.f / fl, i, alt };
  if (!s.fired && s.t < eq) return { ph: "equip", clip: G.eq, u: Math.max(0, s.t) / eq };
  const it = s.fired ? s.f - fl : s.t - eq; return { ph: "idle", clip: G.idle, u: (Math.max(0, it) % G.L.idle) / G.L.idle };
}
function xAfGunModel(R, k) { // the gun of key k in the agent rig's weapon slot (cached per rig)
  R.guns = R.guns || {}; let M = R.guns[k]; if (M) return M; const G = XAF_GUN[k];
  M = R.guns[k] = { g: new THREE.Group(), ok: false, gm: null, ga: {} }; M.g.name = "xaf-prop-gun-" + k; M.g.visible = false;
  const slot = xAfBone(R, G.bone || "R_WeaponMaster"); if (slot) slot.add(M.g); const r = G.rot || [0, 90, 0]; M.g.rotation.set(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180);
  if (G.knives) { M.g.rotation.set(0, 0, 0); if (M.g.parent) M.g.parent.remove(M.g); M.k = []; // floating ring in camera space (xAfKnifeRing), not in the hands
    try { xvLoad("blade-storm").then((gl) => { const kn = xBsKunai(gl); for (let i = 0; i < XAF_KR.length; i++) { const w = xAfKnife(kn, i); w.children[0].scale.setScalar(XAF_KS); M.k.push(w); M.g.add(w); } M.ok = true; }).catch((e) => { XAF.err = String(e); for (let i = 0; i < XAF_KR.length; i++) { const w = xAfKnife(null, i); w.children[0].scale.setScalar(XAF_KS); M.k.push(w); M.g.add(w); } M.ok = true; }); } catch (e) { XAF.err = String(e); } } // the real Blade Storm kunai (blade-storm.glb, one of the set per dagger; xKunai procedural fallback)
  else if (G.model) xvLoad(G.model).then((gl) => { const o = THREE.SkeletonUtils.clone(gl.scene);
    o.traverse((x) => { if (x.isMesh) { x.frustumCulled = false; x.castShadow = x.receiveShadow = false; x.raycast = XNR; x.renderOrder = 11; x.material = Array.isArray(x.material) ? x.material.map((m) => m.clone()) : x.material.clone(); } });
    M.g.add(o); if (G.gun && gl.animations && gl.animations.length) { M.gm = new THREE.AnimationMixer(o); gl.animations.forEach((c) => { M.ga[c.name] = M.gm.clipAction(c); }); } M.ok = true; }).catch((e) => { XAF.err = String(e); });
  return M;
}
// Blade Storm daggers FLOAT around the view in Valorant (hands open, palms down, the kunai hovering beside them: two at the
// left edge pointing in, one under the crosshair pointing up, two at the right edge), they are never gripped. hk-37 replaced
// the old 'tactical knife in each palm' (a 26 cm combat knife poking out of an open authored hand). Slots are screen
// fractions measured off Valorant's own Blade Storm view (16:9) at ~0.7 m, knife ~0.24 m (hk-41: the kunai is built by xKunai;
// the melee.glb tactical knife stood in before); one slot per dagger left, in throw order. Pure layout (exported for tests).
// hk-44 (user: the fan "looks wrong", knives "flat side-on ... flat light-blue shapes"): re-measured off Valorant's Blade
// Storm view (RPS Jett ultimate shot, 1600x900; Reddit clip 1920x1080): same edge layout, but every kunai points IN toward
// the crosshair on screen AND away from the eye down its own line of sight (XAF_KIN = 42 deg), so it is foreshortened like Valorant's (tip smaller
// than the ring, blade length shortened) instead of lying across the screen side-on; the left pair tips slightly down, the
// upper right one down, the lower right one level, the centre one up. A slow hover bob + a small sway of the aim.
var XAF_KR = [[0.118, 0.54, 1, -0.3], [0.13, 0.7, 1, -0.15], [0.52, 0.835, 0, 1], [0.882, 0.5, -1, -0.35], [0.87, 0.685, -1, 0.08]]; // [sx, sy, dir x, dir y] (screen, y up)
var XAF_KIN = 42 * Math.PI / 180, XAF_KS = 1.2; // XAF_KS: first-person kunai drawn 1.2x (Valorant's float close and big: ~16% of the screen width each)
function xAfKnifeRing(n, aspect, fov, t) { // n daggers left -> camera-space [{p:[x,y,z], d:[x,y,z]}] for the first n slots
  const tv = Math.tan(fov * Math.PI / 360), th = tv * Math.min(aspect, 16 / 9), D = 0.7 * Math.tan(70.53 * Math.PI / 360) / tv, out = []; // across: the 16:9 frame the rig is framed in (wider phones keep the daggers by the hands);
  // D: 0.7 m at the 70.53 deg 16:9 lens, pushed out as the hip lens narrows (wider than 16:9 caps the horizontal at 103 deg, db9313f) so each dagger keeps its share of the screen (844x390: the centre one was cut 3 px at the bottom)
  const ci = Math.cos(XAF_KIN), si = Math.sin(XAF_KIN);
  for (let i = 0; i < Math.min(n | 0, XAF_KR.length); i++) { const [sx, sy, dx, dy] = XAF_KR[i], tt = t || 0, b = Math.sin(tt * 2.1 + i * 1.7) * 0.012; // a slow hover
    const x = (sx * 2 - 1) * th * D, y = -(sy * 2 - 1) * tv * D + b, a = Math.atan2(dy, dx) + Math.sin(tt * 1.3 + i * 2.3) * 0.05, k = 1 + Math.sin(tt * 1.7 + i) * 0.04; // the aim sways a little
    const pl = Math.hypot(x, y, D), s0 = x / pl, s1 = y / pl, s2 = -D / pl; let u0 = Math.cos(a), u1 = Math.sin(a), u2 = 0; const us = u0 * s0 + u1 * s1; u0 -= s0 * us; u1 -= s1 * us; u2 -= s2 * us; // the screen direction, square to the line of sight
    const ul = Math.hypot(u0, u1, u2), c = ci / ul, d0 = u0 * c * k + s0 * si, d1 = u1 * c * k + s1 * si, d2 = u2 * c * k + s2 * si, L = Math.hypot(d0, d1, d2); // tip in on screen AND away down the line of sight
    out.push({ p: [x, y, -D], d: [d0 / L, d1 / L, d2 / L] }); }
  return out;
}
// hk-41 (user 13:17 "jett's ultimate looks weird (it looks like 2d png's of knives)"): the stand-in was the black tactical melee
// knife turned flat to the eye, which read as a cut-out. Blade Storm daggers are now a KUNAI built here as real 3D geometry
// (original model, no game asset): a leaf-shaped blade with a diamond cross-section (flat-shaded facets, centre ridge both
// faces), a collar, a wrapped grip and a ring pommel, pale steel with an ice-blue emissive glow and a soft additive edge shell;
// rolled 0.5 rad about its length so the facets catch the light instead of showing a flat silhouette. Same contract as before:
// ~0.24 m long, blade end along local +z, flat-face normal along local +x (gl is unused; the callers still pass the melee set).
// hk-44 (user: still "flat light-blue shapes"): the blade was one pale-blue tone (base x emissive) on a thin diamond, so at
// any angle it read as a flat blue cut-out. Now it is shaded like Valorant's kunai: a hexagonal section with bright bevelled
// cutting edges and a dark gunmetal centre panel raised to a ridge on both faces (vertex colours on one flat-shaded mesh),
// silver steel (metalness 0.8) reflecting its own small studio environment (XKUN.env: a procedural cube, sky light above,
// warm dark floor, a bright horizon band) so the steel reads as metal in any map light, only a faint ice-blue glow; a dark
// wrapped grip with gunmetal bands, silver collar and ring; first-person kunai drawn 1.2x (XAF_KS).
var XKUN = { len: 0.25, roll: 0.5, mat: null };
function xKunEnv() { // small procedural environment cube for the steel (browser only; null in node tests)
  if (XKUN.env !== undefined) return XKUN.env; XKUN.env = null;
  try { if (typeof document === "undefined" || !document.createElement) return null; const S = 32, mk = (f) => { const c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d"); f(x); return c; };
    const side = mk((x) => { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, "#dfe8f4"); g.addColorStop(0.42, "#f8fbff"); g.addColorStop(0.5, "#9aa4b0"); g.addColorStop(0.62, "#4a4540"); g.addColorStop(1, "#1e1b18"); x.fillStyle = g; x.fillRect(0, 0, S, S); x.fillStyle = "rgba(255,255,255,0.85)"; x.fillRect(S * 0.3, S * 0.12, S * 0.18, S * 0.22); });
    const top = mk((x) => { x.fillStyle = "#eef4ff"; x.fillRect(0, 0, S, S); }), bot = mk((x) => { x.fillStyle = "#24201c"; x.fillRect(0, 0, S, S); });
    const t = new THREE.CubeTexture([side, side, top, bot, side, side]); if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; XKUN.env = t; } catch (e) { XKUN.env = null; }
  return XKUN.env;
}
function xKunMats() {
  if (XKUN.mat) return XKUN.mat;
  const S = (o) => new THREE.MeshStandardMaterial(o), env = xKunEnv();
  XKUN.mat = {
    blade: S({ color: 0xc9d1d9, metalness: 0.8, roughness: 0.3, emissive: 0x2a8ed0, emissiveIntensity: 0.1, flatShading: true, vertexColors: true }),
    edge: new THREE.MeshBasicMaterial({ color: 0x7fdcff, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }),
    grip: S({ color: 0x15120f, metalness: 0.1, roughness: 0.85, emissive: 0x020304, emissiveIntensity: 1 }),
    metal: S({ color: 0xd4dbe2, metalness: 0.85, roughness: 0.3, emissive: 0x1d5f8a, emissiveIntensity: 0.12 }),
    band: S({ color: 0x5a6068, metalness: 0.7, roughness: 0.45 }),
    trail: new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    wind: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  };
  if (env) for (const k of ["blade", "metal", "band"]) { XKUN.mat[k].envMap = env; XKUN.mat[k].envMapIntensity = 1.15; }
  return XKUN.mat;
}
function xKunBladeGeo(sc, plain) { // leaf blade from z = 0 (collar) to the tip, hexagonal section: bright bevels (cutting edges) + a dark raised centre panel; width along y, thickness along x
  const N = 14, L = 0.155, P = [], C = [], hi = [1, 1, 1], lo = plain ? hi : [0.05, 0.058, 0.07];
  const ring = (t) => { const w = (t < 0.28 ? 0.62 + 0.38 * t / 0.28 : Math.pow((1 - t) / 0.72, 0.85)) * 0.029 * sc, tb = 0.0006 + w * 0.3, tr = 0.0006 + w * 0.5;
    return [[0, w], [tb, 0.5 * w], [tr, 0], [tb, -0.5 * w], [0, -w], [-tb, -0.5 * w], [-tr, 0], [-tb, 0.5 * w]]; };
  const BEV = [1, 0, 0, 1, 1, 0, 0, 1]; // face j (point j -> j + 1): 1 = bevel (bright), 0 = centre panel (dark)
  for (let k = 0; k < N; k++) { const t0 = k / N, t1 = (k + 1) / N, A = ring(t0), B = ring(t1), z0 = t0 * L, z1 = t1 * L;
    for (let j = 0; j < 8; j++) { const a0 = A[j], a1 = A[(j + 1) % 8], b0 = B[j], b1 = B[(j + 1) % 8], c = BEV[j] ? hi : lo;
      P.push(a0[0], a0[1], z0, a1[0], a1[1], z0, b1[0], b1[1], z1, a0[0], a0[1], z0, b1[0], b1[1], z1, b0[0], b0[1], z1); for (let v = 0; v < 6; v++) C.push(c[0], c[1], c[2]); } }
  const R = ring(0); for (let j = 0; j < 8; j++) { const a = R[j], b = R[(j + 1) % 8]; P.push(0, 0, 0, b[0], b[1], 0, a[0], a[1], 0); for (let v = 0; v < 3; v++) C.push(lo[0], lo[1], lo[2]); } // the base cap
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
function xKunRingGeo() { // the pommel ring: a small circle swept around the z axis (lathe), turned into the y-z plane later
  const pts = []; for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI * 2; pts.push(new THREE.Vector2(0.0115 + Math.cos(a) * 0.0024, Math.sin(a) * 0.0024)); }
  return new THREE.LatheGeometry(pts, 18);
}
function xKunai() { // one kunai group (local frame: tip +z, flat-face normal +x), centred on its length
  const m = xKunMats(), G = XKUN.geo || (XKUN.geo = { blade: xKunBladeGeo(1), edge: xKunBladeGeo(1.22, true), grip: new THREE.CylinderGeometry(0.0056, 0.006, 0.062, 10), band: new THREE.CylinderGeometry(0.0068, 0.0068, 0.004, 10), collar: new THREE.CylinderGeometry(0.0075, 0.0062, 0.012, 10), ring: xKunRingGeo() });
  const k = new THREE.Group(), add = (geo, mat, z, rx, ry) => { const o = new THREE.Mesh(geo, mat); o.position.z = z; if (rx) o.rotation.x = rx; if (ry) o.rotation.y = ry; k.add(o); return o; };
  add(G.blade, m.blade, 0); const e = add(G.edge, m.edge, -0.004); e.scale.set(1.6, 1, 1.05);
  add(G.collar, m.metal, -0.006, Math.PI / 2); add(G.grip, m.grip, -0.043, Math.PI / 2);
  for (const z of [-0.02, -0.043, -0.066]) add(G.band, m.band, z, Math.PI / 2);
  add(G.ring, m.metal, -0.087).rotation.z = Math.PI / 2; // lathe axis (y) -> x: the ring lies in the y-z plane, in line with the blade
  k.position.z = -0.027; return k; // blade tip 0.155 .. ring end -0.101
}
function xBsKunai(gl) { // one kunai out of blade-storm.glb: 5 separate meshes (one kunai each, blade along +x, ~0.38 m), parked in a row along z.
  // Take the first, bake its node offset out, recentre, turn the blade axis to +z, scale to the xKunai length (0.256 m).
  let mm = null; gl.scene.updateMatrixWorld(true); gl.scene.traverse((x) => { if (x.isMesh && !mm) mm = x; });
  if (!mm) return xKunai();
  const mesh = new THREE.Mesh(mm.geometry, Array.isArray(mm.material) ? mm.material[0].clone() : mm.material.clone());
  const bb = new THREE.Box3().setFromObject(mm), ctr = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
  mesh.position.copy(mm.getWorldPosition(new THREE.Vector3())).sub(ctr);
  mesh.quaternion.copy(mm.getWorldQuaternion(new THREE.Quaternion())); mesh.scale.copy(mm.getWorldScale(new THREE.Vector3()));
  const g = new THREE.Group(); g.add(mesh); g.rotation.y = -Math.PI / 2; // blade +x -> +z (flip to +pi/2 if the tip reads backward)
  const wrap = new THREE.Group(); wrap.add(g); wrap.scale.setScalar(0.256 / (sz.x || 1)); return wrap; }
function xAfKnife(gl, i) { // one dagger: the kunai, ~0.25 m, blade end along local +z, flat face along local +x
  const w = new THREE.Group(), q = new THREE.Group(), k = gl ? THREE.SkeletonUtils.clone(gl) : xKunai(); q.rotation.z = XKUN.roll; q.add(k); w.add(q); w.name = "xaf-knife-" + i;
  k.traverse((x) => { if (x.isMesh) { x.frustumCulled = false; x.castShadow = x.receiveShadow = false; x.raycast = XNR; x.renderOrder = 11; } });
  w.visible = false;
  return w;
}
function xKunTrail() { // a soft additive streak behind a thrown kunai (open cone, apex trailing)
  const g = XKUN.tg || (XKUN.tg = new THREE.ConeGeometry(0.014, 0.7, 8, 1, true)), o = new THREE.Mesh(g, xKunMats().trail.clone());
  o.rotation.x = -Math.PI / 2; o.position.z = -0.42; o.name = "xbtp-trail"; o.frustumCulled = false; o.raycast = XNR; return o;
}
function xAfDrawnBox(o) { // box of the model as DRAWN: skinned vertices through their bones (the bind-pose box of the skinned knife is turned 90 deg)
  const B = new THREE.Box3(), v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(o.matrixWorld).invert(), m = new THREE.Matrix4();
  o.traverse((x) => { if (!x.isMesh || !x.geometry || !x.geometry.attributes.position) return; const P = x.geometry.attributes.position, bt = x.isSkinnedMesh ? (x.applyBoneTransform || x.boneTransform) : null;
    if (x.isSkinnedMesh && x.skeleton) x.skeleton.update(); m.multiplyMatrices(inv, x.matrixWorld);
    for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k); if (bt) bt.call(x, k, v); v.applyMatrix4(m); B.expandByPoint(v); } });
  return B.isEmpty() ? new THREE.Box3().setFromObject(o) : B;
}
// hk-44: Valorant's floating kunai trail thin cyan wind wisps; two additive ribbons per FP dagger (a sibling group of the
// dagger under the same camera-space parent, so the dagger's own bounds stay the kunai), spiralling from near the tip
// round the blade toward the ring, fading at both ends (vertex colours, additive: black = clear), fluttering with time.
function xKunWindGeo() { const S = 16, P = [], C = [], c0 = [0.35, 0.85, 1]; // a ribbon spiralling once and a half round the kunai from near the tip to past the ring
  const f = (s) => { const z = 0.12 - s * 0.3, an = s * Math.PI * 1.5, rad = 0.02 + 0.022 * s, w = 0.005 * (1 - s) + 0.0012, a = Math.pow(Math.sin(Math.PI * s), 0.8); return { c: Math.cos(an), sn: Math.sin(an), z, rad, w, a }; };
  for (let k = 0; k < S; k++) { const A = f(k / S), B = f((k + 1) / S), q = (o, sg) => [o.c * (o.rad + sg * o.w), o.sn * (o.rad + sg * o.w), o.z + sg * o.w * 0.6];
    for (const [v, o] of [[q(A, -1), A], [q(A, 1), A], [q(B, 1), B], [q(A, -1), A], [q(B, 1), B], [q(B, -1), B]]) { P.push(v[0], v[1], v[2]); C.push(c0[0] * o.a, c0[1] * o.a, c0[2] * o.a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); return g; }
function xAfWind(i) { const g = new THREE.Group(), geo = XKUN.wg || (XKUN.wg = xKunWindGeo()), m = xKunMats().wind; g.name = "xaf-wind-" + i; g.r = [];
  for (const a of [0.9, -1.6]) { const o = new THREE.Mesh(geo, m.clone()), h = new THREE.Group(); h.rotation.z = a; o.frustumCulled = false; o.raycast = XNR; o.renderOrder = 10; h.add(o); g.add(h); g.r.push(h); }
  g.visible = false; return g; }
function xAfKnifePose(R, M, n) { // place the floating daggers (camera space: a sibling of the rig root under the camera)
  const cam = R.root.parent; if (!cam || !M.k) return 0; if (M.g.parent !== cam) cam.add(M.g);
  const fov = cam.fov || 70, asp = cam.aspect || 16 / 9, t = XAF.t || 0, ring = xAfKnifeRing(n, asp, fov, t), d = new THREE.Vector3(), nx = new THREE.Vector3(), ny = new THREE.Vector3(), B = new THREE.Matrix4();
  if (!M.wd) { M.wd = []; try { for (let i = 0; i < M.k.length; i++) { const g = xAfWind(i); M.wd.push(g); M.g.add(g); } } catch (e) { M.wd = []; } }
  for (let i = 0; i < M.k.length; i++) { const w = M.k[i], r = ring[i], wd = M.wd[i]; w.visible = !!r; if (wd) wd.visible = !!r; if (!r) continue; w.position.set(r.p[0], r.p[1], r.p[2]); d.set(r.d[0], r.d[1], r.d[2]);
    nx.set(-r.p[0], -r.p[1], -r.p[2]).normalize(); nx.addScaledVector(d, -nx.dot(d)).normalize(); nx.applyAxisAngle(d, Math.sin(t * 1.1 + i * 1.9) * 0.18); ny.crossVectors(d, nx); B.makeBasis(nx, ny, d); w.quaternion.setFromRotationMatrix(B); // point along d, flat face (mostly) to the eye, rocking slowly about the blade
    if (wd) { wd.position.copy(w.position); wd.quaternion.copy(w.quaternion); wd.scale.setScalar(XAF_KS); for (let j = 0; j < wd.r.length; j++) { const h = wd.r[j], o = h.children[0]; h.rotation.z = (j ? -1.6 : 0.9) + Math.sin(t * 3.1 + i + j * 2) * 0.35; o.scale.set(1, 1 + 0.25 * Math.sin(t * 4.3 + i * 1.3 + j), 0.85 + 0.15 * Math.sin(t * 2.7 + j + i)); o.material.opacity = 0.55 + 0.3 * Math.sin(t * 5.1 + i * 2.1 + j * 1.4); } } }
  return ring.length;
}
function xAfGunPose(R, k, P) { // arms clip + the gun's own clip at the same fraction
  const G = XAF_GUN[k]; xAfPose(R, P.clip, P.u); const M = xAfGunModel(R, k);
  if (M.gm && G.gun) { const gn = G.gun[P.clip], a = gn && M.ga[gn]; if (a) { if (M.cur !== gn) { M.gm.stopAllAction(); a.reset().play(); M.cur = gn; } a.time = Math.min(a.getClip().duration - 0.001, P.u * a.getClip().duration); M.gm.update(0); } }
  for (const x in R.guns) { const g = R.guns[x]; g.g.visible = x === k && g.ok; }
  if (G.knives && M.ok) M.g.visible = xAfKnifePose(R, M, typeof J !== "undefined" && J.bsOn ? J.bs | 0 : 0) > 0;
  for (const x in R.props) R.props[x].g.visible = false; xAfBow(R, false);
  return M;
}
// hk-37 (user: "the arms for Jett's ultimate look weird"): the FP rigs are authored for a 43.383 deg viewmodel camera
// (<agent>-fp.json Settings.FOV, every agent), but the ability rig was drawn through the 70.5 deg world camera unscaled: the
// hands sat small and close to the middle, long bare forearms crossed the view and the upper arms / shoulders poked in at
// the bottom corners (Blade Storm worst: both arms out). Scaling the rig 's' across and up in CAMERA space (depth kept) is
// exactly the authored narrower-FOV picture on the world camera (x / z and y / z grow by s = tan(fov / 2) / tan(43.383 / 2));
// the rig's eye point stays on the camera. Root local axes: x = view depth, y = up, z = across (root.rotation.y = 90 deg).
XAF.vfov = 43.383;
function xAfFov(R, fov) { if (!R || !R.root || !(fov > 0)) return 1; const s = Math.tan(fov * Math.PI / 360) / Math.tan(XAF.vfov * Math.PI / 360);
  if (!R.eye0) { R.eye0 = R.root.position.clone(); } if (R.fs === s) return s; R.fs = s;
  R.root.scale.set(1, s, s); R.root.position.set(R.eye0.x, R.eye0.y * s, R.eye0.z); return s; }
function xAfGunKey() { // the held ult / ability gun right now ("" none): Showstopper / Headhunter / Tour De Force, then a fire's tail
  if (typeof BC !== "undefined" && BC.vm && XAF_GUN[BC.vm]) return BC.vm;
  if (J.pick === "Jett" && J.bsOn && J.bs > 0 && typeof rw !== "undefined" && rw === "knife") return "bs"; // Blade Storm: the knives replace the knife viewmodel
  const s = XAF.gs; return s && s.tail > 0 ? s.k : "";
}
function xAfGunFire(k, tail, alt) { let s = XAF.gs; if (!s || s.k !== k) s = XAF.gs = { k, t: 99, f: -1, n: 0, fired: 0, tail: 0 };
  s.f = 0; s.n++; s.fired = 1; const G = XAF_GUN[k]; s.alt = !!(alt && G.alt); if (tail) s.tail = Math.min(0.6, s.alt ? G.L.alt : G.L.fire[(s.n - 1) % G.fire.length]); }
function xAfTdfHip(M, show) {
  if (!M.ok) return;
  if (!M.hip) {
    // Bind the three projection panes to the rifle's authored optic bones, not to the HUD.
    const root = M.g.getObjectByName("Root"), bones = ["A", "B", "C"].map(a => M.g.getObjectByName("Scope_" + a + "_Base"));
    if (!root || bones.some(b => !b || b.parent !== root)) return;
    M.hip = new THREE.Group(); M.hip.name = "tdf-hip-projection"; root.add(M.hip);
    const corners = [[-.058,-.039],[.058,-.039],[.073,-.024],[.073,.024],[.058,.039],[-.058,.039],[-.073,.024],[-.073,-.024]];
    for (let i=0;i<3;i++) {
      const pane=new THREE.Group(); pane.position.copy(bones[i].position); pane.position.y += .073;
      const edge = (width,color,opacity) => {
        const g=new THREE.BufferGeometry(), xyz=[];
        for(let j=0;j<corners.length;j++) {
          const a=corners[j], b=corners[(j+1)%corners.length], A=[a[0]*(1+width),a[1]*(1+width)], B=[b[0]*(1+width),b[1]*(1+width)];
          xyz.push(...a,0,...b,0,...A,0,...b,0,...B,0,...A,0);
        }
        g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
        return new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity,depthWrite:false,toneMapped:false}));
      };
      const glow=edge(.08,0xff5f22,[.29,.21,.14][i]), rim=edge(.029,0xffa46c,[1,.83,.63][i]);
      const glass=new THREE.Shape(corners.map(([x,y])=>new THREE.Vector2(x,y)));
      const face=new THREE.Mesh(new THREE.ShapeGeometry(glass),new THREE.MeshBasicMaterial({color:0x545987,side:THREE.DoubleSide,transparent:true,opacity:[.095,.065,.05][i],depthWrite:false,toneMapped:false}));
      face.renderOrder=12+i*3; glow.renderOrder=13+i*3; rim.renderOrder=14+i*3; pane.add(face,glow,rim); M.hip.add(pane);
    }
  }
  M.hip.visible = show;
}
function xAfGunTick(dt, k, ag) {
  let s = XAF.gs; if (!s || s.k !== k) s = XAF.gs = { k, t: 0, f: -1, n: 0, fired: 0, tail: 0 };
  s.t += dt; if (s.f >= 0) s.f += dt; if (s.tail > 0) s.tail -= dt;
  const G = XAF_GUN[k], P = xAfGunPhase(G, s); XAF.on = true; XAF.mode = "gun-" + P.ph;
  const R = xAfReady(ag); if (!R) { if (XAF.cur) XAF.cur.root.visible = false; XAF.last = { ag, k, gun: k, ph: P.ph, clip: P.clip, u: P.u, rig: false }; return; }
  xAfShow(R); const M = xAfGunPose(R, k, P);
  // The Tour De Force lens replaces its FP rig, just as the Operator lens replaces its viewmodel.
  // Keep sampling the animation so unscoping doesn't restart the draw or shot.
  if (k === "sn" && typeof ads !== "undefined" && ads === 2) R.root.visible = false;
  XAF.last = { ag, k, gun: k, ph: P.ph, clip: P.clip, u: P.u, item: R.root.visible && M.g.visible, rig: true };
}
function xAfHideGun() { gun.visible = false; knife.visible = false; if (typeof XV !== "undefined" && XV.fp && XV.fp.root) XV.fp.root.visible = false; }
function xAfOff() {
  const R = XAF.cur; XAF.on = false; XAF.mode = ""; xAfShowGun(); if (!R) return; R.root.visible = false; R.cfxT = 0; if (R.cfx) { R.cfx.core.visible = false; R.cfx.halo.visible = false; } if (R.act && R.sc) { R.sc.position.copy(R.act.bp); R.sc.quaternion.copy(R.act.bq); } for (const k in R.props) R.props[k].g.visible = false; for (const k in R.guns || {}) R.guns[k].g.visible = false; XAF.gs = null;
  try { if (XV.fp) { XV.fp.kind = null; xvFPPlay(XV.fp, "equip"); } } catch (e) {} // the gun comes back with its native equip
}
// xAfHideGun cleared gun / knife visibility every tick while the ability was out (even while the rig was still loading or failed);
// nothing else restores it until a weapon switch or ADS, so the gun stayed invisible after every cast (browser newmain1 / diag_kj1).
function xAfShowGun() { // the held weapon's own visibility, as the weapon-switch / ADS paths set it (5v5 / DM / TDM; duel and aim have no abilities)
  try { if (typeof mode !== "undefined" && (mode === "duel" || mode === "aim")) return; const dead = !player || player.hp <= 0, w = typeof rw !== "undefined" ? rw : "";
    knife.visible = w === "knife" && !dead; gun.visible = w !== "knife" && !dead && !(typeof ads !== "undefined" && ads === 2); } catch (e) {}
}
function xAfShow(R) { if (XAF.cur && XAF.cur !== R) { XAF.cur.root.visible = false; for (const x in XAF.cur.guns || {}) XAF.cur.guns[x].g.visible = false; } XAF.cur = R; if (R.root.parent !== camera) camera.add(R.root); R.root.visible = true; XAF.on = true; if (R.bowFrame) { R.root.rotation.set(0, Math.PI / 2, 0); R.bowFrame = false; R.fs = null; } xAfFov(R, camera.fov); }
// Cast sound of the 18 added agents (SpikeMedia first-person cast sample per slot, work/add_ability_sounds.py): played once when the
// first-person cast / quick-cast gesture starts. The pack is warmed when the agent's ability rig loads; slots without a sample
// (Neon C / Q / X have none in the archive) keep the generic effect sounds only.
function xAfSndKey(ag, k) { return "ability/a18_" + String(ag).replace("/", "") + "_" + k; }
function xAfSndWarm(ag) { try { if (typeof gaWarm !== "function" || XAF.snw === ag) return; XAF.snw = ag; for (const k of ["c", "q", "e", "x"]) gaWarm(xAfSndKey(ag, k)); } catch (e) {} }
function xAfSnd(ag, k, ph) {
  try {
    const cast = ph === "cast" || ph === "quick", id = cast ? ag + "|" + k + "|" + ph : "";
    if (id === XAF.snd) return; XAF.snd = id; if (!id || typeof gaPlay !== "function" || typeof A18SET === "undefined" || !A18SET.has(ag)) return;
    gaPlay(xAfSndKey(ag, k), "ability");
  } catch (e) {}
}
function xAfTick(dt) {
  XAF.t += dt; const q = J.eq, live = running && player && player.hp > 0 && jOn(), ag = J.pick || "Jett";
  const yd = live && ag === "Yoru" && J.a18, ydPhase = yd && (yd.driftReturn > 0 ? "return" : yd.drift > 0 ? "active" : yd.driftWind > 0 ? "enter" : "");
  const gk = live && !q && !ydPhase ? xAfGunKey() : "", quick = live && !q && !gk && XCA.on, want = live && (q || quick || gk || ydPhase);
  if (!want) { XAF.snd = ""; if (XAF.on) xAfOff(); return; }
  if (running) { xAfLoad(ag); xAfSndWarm(ag); }
  if (!xAfReady(ag)) { if (XAF.on) xAfOff(); return; } // rig still loading (or failed): keep the held gun, never hide it with no arms to show
  xAfHideGun(); // Valorant swaps straight from the gun to the ability arms: the gun is never drawn while an ability is out
  if (gk) return xAfGunTick(dt, gk, ag);
  if (XAF.cur && XAF.cur.guns) for (const x in XAF.cur.guns) { XAF.cur.guns[x].g.visible = false; if (XAF.cur.guns[x].l) XAF.cur.guns[x].l.visible = false; }
  const k = ydPhase ? "x" : q ? q.k : XAF.qk || "c", sp = xAfSpec(ag, k), set = XAF_SET[sp.s] || XAF_SET.neutral;
  let P;
  if (ydPhase === "enter") P = { ph: "enter", clip: set.cast, u: Math.min(1, 1 - yd.driftWind / 0.4), item: false };
  else if (ydPhase === "active") P = { ph: "active", clip: "FP_Stealth_S0_X_Invis_Activate_Idle", u: -1, item: false };
  else if (ydPhase === "return") P = { ph: "return", clip: "FP_StealthPrototype_S0_X_DimensionalStep_DeCloak", u: Math.min(1, 1 - yd.driftReturn / 0.8), item: false };
  else if (q) P = xAfPhase(set, q, XABT.rel, q.rec || XABT.rec); // rec: this ability's wiki unequip time (xUneqT)
  else { const T = XCA.D + XCA.G + XCA.U, u = Math.min(1, XCA.t / T), cl = set.dirs ? set.dirs[XAF.ddir || "N"] || set.cast : set.cast; P = { ph: "quick", clip: cl, u, item: u < set.rel }; }
  XAF.on = true; XAF.mode = P.ph; xAfSnd(ag, k, P.ph);
  const R = xAfReady(ag); if (!R) { if (XAF.cur) XAF.cur.root.visible = false; XAF.last = { ag, k, set: sp.s, ph: P.ph, clip: P.clip, u: P.u, item: false, rig: false }; return; } // still loading (or failed): no hands, never the old primitives
  xAfShow(R);
  const idleU = (name) => { const c = R.clips[name]; return c ? ((XAF.t * 2.5) % c.duration) / c.duration : 0; }; // authored idle loops play ~2.5x their glb time base
  const u = P.u < 0 ? idleU(P.clip) : P.u;
  let played = P.clip;
  if (sp.s === "bow") { const rc = P.ph === "equip" ? set.rEq : P.ph === "cast" || P.ph === "recover" || P.ph === "quick" ? set.rCast : set.rIdle; xAfPose(R, P.clip, u, rc, P.u < 0 ? idleU(rc) : u); if (q && P.ph === "hold") xAfBowDraw(R, xEqHoldPw(q)); }
  else if (sp.s === "bowA" || sp.s === "bowX") {
    if (!R.clips[set.eq]) { const bs = XAF_SET.bow, lc = P.ph === "equip" ? bs.eq : P.ph === "cast" || P.ph === "recover" || P.ph === "quick" ? bs.cast : bs.idle, rc = P.ph === "equip" ? bs.rEq : P.ph === "cast" || P.ph === "recover" || P.ph === "quick" ? bs.rCast : bs.rIdle; played = lc; xAfPose(R, lc, P.u < 0 ? idleU(lc) : u, rc, P.u < 0 ? idleU(rc) : u); if (q && P.ph === "hold") xAfBowDraw(R, xEqHoldPw(q)); } // no donor: the borrowed split
    else { let cl = P.clip, uu = u; if (q && P.ph === "hold") { const pw = xEqHoldPw(q); cl = pw < 1 ? set.draw : set.drawHold; uu = pw < 1 ? Math.min(0.999, Math.max(0.001, pw)) : idleU(set.drawHold); }
      // The exported bow takes omit the camera track and use the donor's Z-up framing.
      // Correct that basis in camera space before sampling; do not move the other Sova sets.
      if (R.clips[cl]) { const sc = R.fs || 1; R.bowFrame = true; R.root.rotation.set(-Math.PI / 2, 0, 0); R.root.scale.set(sc, 1, sc); R.root.position.set(-1.66 * sc, (sp.s === "bowX" ? -0.28 : -0.25) * sc, -0.12); }
      played = cl; if (!xAfPose(R, cl, uu)) { played = XAF_SET.neutral[P.ph === "equip" ? "eq" : P.ph === "hold" || P.ph === "idle" ? "idle" : "cast"]; xAfPose(R, played, P.u < 0 ? idleU(played) : u); } } }
  else if (!xAfPose(R, P.clip, u)) { played = XAF_SET.neutral[P.ph === "equip" ? "eq" : P.ph === "hold" || P.ph === "idle" ? "idle" : "cast"]; xAfPose(R, played, u); } // requested clip not in the rig (e.g. the local-only Rocklan donor absent): archetype fallback
  xAfCastMaybe(R, k, set, P); xAfCastFx(R, dt, sp, set, P);
  const it = xAfProp(R, sp, set);
  it.g.visible = !!P.item && it.ok && (sp.prop !== "chamber-cards" || !!it.g.parent);
  if (it.g.visible && it.card) { xAfCardPose(it, played, u, sp.s, P.ph); xAfCardFingerFit(R, sp.s, P.ph, u); }
  if (it.halo) it.halo.scale.setScalar(1 + 0.12 * Math.sin(XAF.t * 7));
  xAfAction(R, P, sp, dt, q);
  XAF.last = { ag, k, set: sp.s, ph: P.ph, clip: P.clip, played, u, item: it.g.visible, rig: true };
}
// fire hooks: rsFire is the click path of Showstopper and (wrapped by bcFire) Headhunter / Tour De Force
{ const r0 = rsFire; rsFire = function () { const ss = typeof RS !== "undefined" && RS.ss, k = typeof BC !== "undefined" ? BC.vm : "", n = (J.q | 0) + (BC.td | 0); const r = r0.apply(this, arguments);
  try { if (ss && !RS.ss && J.pick === "Raze") xAfGunFire("rk", true); else if ((k === "hp" || k === "sn") && (J.q | 0) + (BC.td | 0) < n) xAfGunFire(k, !BC.eq); } catch (e) {} return r; }; }
// Blade Storm throw (offline jThrow, or the online wrapper sending 'blade'): each throw starts J.cd.x
{ const t0 = jThrow; jThrow = function () { const c = J.cd.x, n0 = J.bsOn ? J.bs | 0 : 0, sl = !(c > 0) && n0 > 0 ? xBtpFpSlots() : null; const r = t0.apply(this, arguments); try { if (J.pick === "Jett" && !(c > 0) && J.cd.x > 0) { xAfGunFire("bs", !(J.bsOn && J.bs > 0)); xBtpFlyFP(sl, n0, false); } } catch (e) {} return r; }; }
// Blade Storm ALT FIRE (jBurst offline / 'blade' alt:1 online): the two-handed RightClickAttack clip, the rig stays for its tail while the gun comes back
{ const b0 = jBurst; jBurst = function () { const c = J.cd.x, n0 = J.bsOn ? J.bs | 0 : 0, sl = !(c > 0) && n0 > 0 ? xBtpFpSlots() : null; const r = b0.apply(this, arguments); try { if (J.pick === "Jett" && !(c > 0) && J.cd.x > 0) { xAfGunFire("bs", true, true); xBtpFlyFP(sl, n0, true); } } catch (e) {} return r; }; }
{ const v2 = vmTick; vmTick = function (dt) { v2.apply(this, arguments); try { xAfTick(dt); } catch (e) { if (!XAF.err) { XAF.err = String(e); console.warn("ability viewmodel", e); } } }; }
{ const s1 = xCaStart; xCaStart = function () { try { XAF.qk = XAF.nk || "c"; if (XAF.nk === "e" && (J.pick || "Jett") === "Jett" && typeof jDashKeys === "function") { const d = jDashKeys(), i = Math.round(((Math.atan2(-d.s, d.f) / (Math.PI / 2)) + 4) % 4) % 4; XAF.ddir = ["N", "W", "S", "E"][i]; } } catch (e) {} return s1.apply(this, arguments); }; }
{ const k1 = jKey; jKey = function (code) { if (typeof code === "string" && /^Key[CQEX]$/.test(code)) XAF.nk = code[3].toLowerCase(); return k1.apply(this, arguments); }; }
// the agent's ability rig is warmed with the weapons once a match runs (no hitch on the first equip)
(window.XHK = window.XHK || []).push(() => { try { if (running && player && jOn()) xAfLoad(J.pick || "Jett"); } catch (e) {} });
window.xAbilityFP = { XAF, XAF_SET, XAF_K, XAF_GUN, phase: xAfPhase, gunPhase: xAfGunPhase, load: xAfLoad };
// ---- Blade Storm THIRD PERSON (hk-39, user 10:31 "third-person Blade Storm looks weird") ----
// The server keeps u.weapon = the gun while Jett's knives are out (fireBlade swaps it only for the throw), so every remote
// player / bot drew Blade Storm as a rifle. Now: online rows carry [24] = knives left (server simulation.js rows; 0 = none,
// fog-hidden rows 0); offline a bot Jett's Blade Storm (FEEL bot ult, XU.b) is 5 knives as the player's: one knife per
// shot, refilled to 5 by a kill (the kill with the last knife too), over at 0 knives. While knives are out the TP rig drops
// the gun for the knife-hands upper body (the native Sword_Idle hands pose, M.w 'Knife' as the melee pose), the daggers
// float in an arc in front of the hands (one per knife left, in the FP slot order: two left, one centre pointing up, two
// right; slow hover; the arc pitches with the aim), and every throw plays Jett's OverhandThrow on the upper body with the
// thrown dagger flying off along the aim; a right-click burst (several knives in one server step) plays one faster,
// two-armed-weight throw and launches every dagger together in the 2.5 deg fan. Kept to Blade Storm: locomotion untouched.
// spd: Blade Storm is HITSCAN (valorant.fandom.com/wiki/Blade_Storm "deployment: Hitscan"; the damage already lands on the click),
// so the drawn kunai fly like a tracer: 300 m/s (a 20 m throw in 0.07 s; was 45 m/s = 0.44 s, drawn long after the hit) and stop
// at the first solid on their line (xBtpRange: where the hitscan knife landed; they flew through walls for a fixed life before).
// far: open-air flight cap (m); trl: the streak stretches up to trl x its 0.7 m cone with the distance flown (a fast blade's blur).
var XBTP = { len: 0.3, single: 0.42, burst: 0.62, tail: 0.5, fly: 0.22, spd: 300, far: 90, trl: 4, gl: null, ld: 0, live: [], free: [] };
// arc slots in the agent frame (+x = the agent's left, +y up, +z forward), metres; [x, y, z, dir x, dir y]
var XBTP_SLOT = [[0.36, 1.36, 0.36, 0.3, 0.05], [0.27, 1.17, 0.44, 0.15, -0.05], [0, 1.08, 0.5, 0, 0.55], [-0.27, 1.17, 0.44, -0.15, -0.05], [-0.36, 1.36, 0.36, -0.3, 0.05]];
function xBtpRing(n, t) { // pure layout (tests): n knives left -> [{p:[x,y,z], d:[x,y,z] unit}] for the first n slots, hovering
  const out = []; for (let i = 0; i < Math.min(n | 0, XBTP_SLOT.length); i++) { const [x, y, z, dx, dy] = XBTP_SLOT[i], b = Math.sin((t || 0) * 2.1 + i * 1.7) * 0.015, L = Math.hypot(dx, dy, 1);
    out.push({ p: [x, y + b, z], d: [dx / L, dy / L, 1 / L] }); }
  return out;
}
function xBtpOn() { return typeof NET !== "undefined" && NET && NET.socket; }
function xBtpK(b) { // knives out on a remote player / bot: 0 none, else knives left
  if (!b || b.alive === false || !(b.hp > 0)) return 0;
  if (b.nt || xBtpOn()) return Math.max(0, Math.min(5, b.bsK | 0)); // online: server row [24]
  const UB = window.xBotUB; if (!UB || !UB[b.name]) { if (b.bsK) b.bsK = 0; return 0; } // offline: the FEEL bot ult (death / round reset clear it)
  return Math.max(0, Math.min(5, b.bsK | 0));
}
// offline knife count: one knife per shot sound (xUbShot runs before the shot's damage), a kill refills to 5
function xBtpShots() {
  if (xBtpOn()) return; const UB = window.xBotUB; if (!UB) return;
  for (const L of [bots, allies]) for (const b of L) { if (!b || !UB[b.name]) continue;
    if (b.bsEnd) { b.bsEnd = 0; b.bsK = 0; delete UB[b.name]; continue; } // no kill with the last knife: Blade Storm is over
    if (!(b.bsK > 0)) continue; const s = b.xsh || 0; if (b.bsSn == null) b.bsSn = s;
    if (s > b.bsSn) { b.bsK = Math.max(0, b.bsK - (s - b.bsSn)); b.bsSn = s; if (!b.bsK) b.bsEnd = 1; } }
}
function xBtpRefill(by) { // the kill with the last knife refills too (its shot sound came first: bsEnd is still pending)
  if (xBtpOn() || !by) return; const UB = window.xBotUB; if (!UB || !UB[by]) return;
  for (const L of [bots, allies]) for (const b of L) if (b && b.name === by && (b.bsK > 0 || b.bsEnd)) { b.bsK = 5; b.bsEnd = 0; b.bsSn = b.xsh || 0; }
}
function xBtpKnife(i) { // a TP dagger: the FP kunai builder at TP size, normal depth order (the additive edge shell casts no shadow)
  const w = xAfKnife(null, i); w.scale.setScalar(XBTP.len / (typeof XKUN !== "undefined" ? XKUN.len : 0.25)); w.name = "xbtp-knife-" + i;
  w.traverse((o) => { if (o.isMesh) { o.renderOrder = 0; o.castShadow = !o.material.transparent; } }); return w;
}
function xBtpRig(M) { // the floating daggers group on the agent root (built once per model)
  if (M.btp) return M.btp;
  const g = new THREE.Group(); g.name = "xbtp"; g.position.set(0, 1.4, 0); const k = []; for (let i = 0; i < XBTP_SLOT.length; i++) { const w = xBtpKnife(i); k.push(w); g.add(w); }
  M.m.add(g); M.btp = { g, k, on: false, tail: 0, sn: null, th: 0, burst: 0, n: 0, w0: null }; return M.btp;
}
function xBtpRange(from, dir, max) { // distance along dir to the first solid (the hitscan knife's landing point), max when nothing is in the way
  try { if (typeof solids === "undefined" || !solids || !solids.length) return max; const R = XBTP.rc || (XBTP.rc = new THREE.Raycaster()); R.set(from, dir); R.near = 0; R.far = max; const h = R.intersectObjects(solids, false)[0]; return h ? Math.max(0.05, h.distance - 0.05) : max; } catch (e) { return max; }
}
function xBtpStreak(tr, k) { tr.scale.y = k; tr.position.z = -0.07 - 0.35 * k; } // the 0.7 m trail cone stretched k x, its wide end kept at the kunai's tail
function xBtpLaunch(from, v, life, fp) { // one flying kunai with its trail (pooled), world space
  let f = XBTP.free.pop(); if (!f) { f = { w: xBtpKnife(0), v: new THREE.Vector3(), t: 0, life: XBTP.fly }; f.tr = typeof xKunTrail === "function" ? xKunTrail() : null; if (f.tr) (f.w.children[0] || f.w).add(f.tr); }
  f.w.visible = true; f.t = 0; f.life = life || XBTP.fly; f.w.position.copy(from); f.v.copy(v); f.sp = v.length(); if (f.tr) { f.tr.material.opacity = 0.45; xBtpStreak(f.tr, 1); }
  f.w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.v.clone().normalize());
  f.w.traverse((o) => { if (o.isMesh) o.renderOrder = fp ? 11 : 0; }); scene.add(f.w); XBTP.live.push(f); return f;
}
function xBtpFly(M, from, d, n) { // the thrown dagger(s) leave along the aim (burst = the 2.5 deg fan)
  if (typeof scene === "undefined") return; const up = new THREE.Vector3(0, 1, 0), fan = n > 1 && typeof jBurstDirs === "function" ? jBurstDirs(n) : [0];
  for (const a of fan) { const dir = d.clone().applyAxisAngle(up, a).normalize(); xBtpLaunch(from, dir.clone().multiplyScalar(XBTP.spd), Math.max(0.016, xBtpRange(from, dir, XBTP.far) / XBTP.spd)); } // stops at the first solid
}
// FIRST PERSON (hk-41): the player's own throw sends the kunai that leaves the fan flying from its slot toward the crosshair (every
// knife of a right-click burst, fanned as its hits), so a throw reads as a thrown blade instead of a dagger blinking out of view.
function xBtpFpSlots() { try { const R = xAfReady("Jett"), M = R && R.guns && R.guns.bs; if (!M || !M.ok || !M.g.visible) return null; return M.k.map((w) => (w.visible ? w.getWorldPosition(new THREE.Vector3()) : null)); } catch (e) { return null; } }
function xBtpFlyFP(slots, n0, burst) {
  if (!slots || typeof scene === "undefined" || typeof camera === "undefined") return 0; const o = camera.getWorldPosition(new THREE.Vector3()), f = camera.getWorldDirection(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0);
  const idx = burst ? Array.from({ length: n0 }, (_, i) => i) : [n0 - 1], fan = burst && typeof jBurstDirs === "function" ? jBurstDirs(n0) : null; let c = 0;
  idx.forEach((i, j) => { const p = slots[i]; if (!p) return; const aim = fan ? f.clone().applyAxisAngle(up, fan[j]) : f, tg = o.clone().addScaledVector(aim, xBtpRange(o, aim, XBTP.far)), L = tg.distanceTo(p) || 0.01, v = tg.sub(p).multiplyScalar(XBTP.spd / L); xBtpLaunch(p, v, Math.max(0.016, L / XBTP.spd), true); c++; }); // from its slot to the crosshair's hit point (the hitscan knife's), at XBTP.spd
  XBTP.fp = (XBTP.fp || 0) + c; return c;
}
function xBtpTick(dt) { for (let i = XBTP.live.length - 1; i >= 0; i--) { const f = XBTP.live[i]; f.t += dt; f.w.position.addScaledVector(f.v, Math.min(dt, Math.max(0, f.life - f.t + dt))); if (f.tr) xBtpStreak(f.tr, Math.max(1, Math.min(XBTP.trl, (f.sp || 0) * Math.min(f.t, f.life) / 0.7))); if (f.tr) f.tr.material.opacity = 0.45 * Math.max(0, 1 - f.t / f.life); if (f.t >= f.life) { scene.remove(f.w); f.w.visible = false; XBTP.live.splice(i, 1); XBTP.free.push(f); } } }
function xBtpPre(b, M) { // before the stock layer pass: knife hands instead of the gun, throws instead of fire recoil
  const k = xBtpK(b), X = M.sx; if (!X || (!M.btp && !(k > 0))) return; const R = xBtpRig(M); if (!R) return; /* the dagger rig is built on a unit's first Blade Storm only */ const sn = b.xsh || 0, ds = R.sn == null ? 0 : sn - R.sn; R.sn = sn;
  if (!(k > 0 || R.on)) return;
  if (!R.on) { R.on = true; R.w0 = M.w; R.n = k; R.tail = 0; }
  if (ds > 0 && (k > 0 || R.n > 0)) { const burst = ds > 1 || (R.n > 1 && k === 0); // a right-click burst lands as several knives in one server step
    xUbOnce(X, "throw", "U", burst ? XBTP.burst : XBTP.single); R.th++; if (burst) R.burst++; R.tail = XBTP.tail;
    try { const P = M.m.getWorldPosition(new THREE.Vector3()), ry = b.g.rotation.y, p = M.xap || 0, d = new THREE.Vector3(Math.sin(ry) * Math.cos(p), Math.sin(p), Math.cos(ry) * Math.cos(p)); P.y += 1.4; P.addScaledVector(d, 0.5); xBtpFly(M, P, d, burst ? Math.max(2, R.n) : 1); } catch (e) {} }
  R.n = k; M.w = "Knife"; X.sn = sn; X.shots = 0; // knife hands (Sword_Idle) + grip off (xgTarget); no Pistol_Shoot recoil, no visual reload
}
function xBtpEnd(b, M) { const R = M.btp; if (!R) return; if (R.on) { R.on = false; R.tail = 0; M.w = R.w0 || M.w; R.w0 = null; if (M.gun && !M.xvWait) M.gun.visible = true; if (M.sx) { M.sx.sn = b.xsh || 0; M.sx.shots = 0; } } R.g.visible = false; }
function xBtpPost(b, M, dt) {
  const R = M.btp; if (!R) return; if (!R.on) { R.g.visible = false; return; }
  const k = xBtpK(b); if (k === 0) R.tail -= dt; if (!(k > 0 || R.tail > 0)) return xBtpEnd(b, M);
  if (M.gun) M.gun.visible = false; R.g.visible = true; R.g.rotation.x = -(M.xap || 0) * 0.8;
  const ring = xBtpRing(k, (typeof performance !== "undefined" ? performance.now() : 0) / 1000 + (b.nid || 0)), d = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < R.k.length; i++) { const w = R.k[i], r = ring[i]; w.visible = !!r; if (!r) continue; w.position.set(r.p[0], r.p[1] - 1.4, r.p[2]); d.set(r.d[0], r.d[1], r.d[2]); w.quaternion.setFromUnitVectors(z, d); }
}
if (typeof xUbAnim === "function") { const a0 = xUbAnim; xUbAnim = function (b, M, sp, dt) { try { if (dt) xBtpPre(b, M); } catch (e) { XBTP.err = String(e); } const r = a0.apply(this, arguments); try { if (dt) xBtpPost(b, M, dt); } catch (e) { XBTP.err = String(e); } return r; }; }
// A Blade Storm knife from a remote player / bot (online server 's' event with weapon 'Blade Storm', or an offline bot Jett's
// knife, index.html xBsBot): the throw counts on the unit (xUbShot -> TP OverhandThrow + the flying dagger, xBtpPre) and plays
// the knife-throw sound at it (SFX.ab bsThrow, 3D) - never the gun chain (Vandal fallback sound, bfxBot tracer); the P2P host
// still relays it. One throw sound per unit per frame (a burst lands as several knives in one server step).
if (typeof SFX !== "undefined" && typeof SFX.at === "function") { const at0 = SFX.at; SFX.at = function (p, w) {
  if (w !== "Blade Storm") return at0.apply(this, arguments); if (!p) return;
  try { xUbShot(p); } catch (e) {}
  try { if (typeof MP !== "undefined" && MP.role === "host" && MP.st === "game") { const u = [].concat(bots, allies).find((x) => x && x.g && x.g.position === p); if (u) MP.ev.push(["s", u.nid, "Blade Storm"]); } } catch (e) {}
  try { const f = typeof renderer !== "undefined" && renderer.info ? renderer.info.render.frame : 0; if (p.xbsF !== f) { p.xbsF = f; SFX.ab("bsThrow", p); XBTP.snd = (XBTP.snd || 0) + 1; } } catch (e) {}
}; }
if (typeof xUbShot === "function") { const s0 = xUbShot; xUbShot = function () { const r = s0.apply(this, arguments); try { xBtpShots(); } catch (e) {} return r; }; }
if (typeof kill === "function") { const k0 = kill; kill = function (b, hs, by) { const was = b && b.alive, r = k0.apply(this, arguments); try { if (was && b && !b.alive) xBtpRefill(by); } catch (e) {} return r; }; }
if (typeof allyDie === "function") { const d0 = allyDie; allyDie = function (a, by) { const was = a && a.alive, r = d0.apply(this, arguments); try { if (was && a && !a.alive) xBtpRefill(by); } catch (e) {} return r; }; }
if (typeof pDie === "function") { const p0 = pDie; pDie = function (by) { const was = player && player.hp > 0, r = p0.apply(this, arguments); try { if (was && player.hp <= 0) xBtpRefill(by); } catch (e) {} return r; }; }
if (typeof mpCliSnap === "function") { const c0 = mpCliSnap; mpCliSnap = function (m) { try { if (xBtpOn() && m && Array.isArray(m.u)) { const all = bots.concat(allies); for (const e of m.u) { if (!Array.isArray(e) || e[0] === MP.me) continue; const u = all.find((x) => x.nid === e[0]); if (u) u.bsK = e[22] === 1 ? 0 : Math.max(0, Math.min(5, e[24] | 0)); } } } catch (e) {} return c0.apply(this, arguments); }; }
if (typeof xDie === "function") { const x0 = xDie; xDie = function (b) { try { if (b && b.xm && !b.xd) xBtpEnd(b, b.xm); } catch (e) {} return x0.apply(this, arguments); }; } // the gun drops (not the daggers)
(window.XHK = window.XHK || []).push(() => { try { const n = performance.now(), d = XBTP.t0 ? Math.min(0.1, (n - XBTP.t0) / 1000) : 0; XBTP.t0 = n; if (XBTP.live.length) xBtpTick(d); } catch (e) {} });
window.xBladeTP = { XBTP, XBTP_SLOT, ring: xBtpRing, k: xBtpK };
// hk-42 (user: TP Blade Storm "arms hang low"): the native Sword_Idle upper body holds the hands down at the hips, so a third-person
// Jett with her knives out looked unarmed with daggers floating in front of her belt. In Valorant her Blade Storm stance raises both
// hands in front of the chest, elbows bent and out, palms down and fingers open, the kunai hovering around them. Now, after the
// stock pose + grip pass (xUbPost), a unit with knives out solves both arms (the grip's two-bone IK, xgIK / xgHandQ / xgCurl on the
// arm + finger bones it already restores before each mixer pass) to XBTP_HANDS: hands 0.32 m ahead of and 0.2 m below the
// shoulders, 0.04 m outside them, pitched with the aim (x0.6), palms down, knuckles forward and a little out, fingers open (rest).
// Blends in over ~0.15 s; during a throw (OverhandThrow) it eases to 0.2 so the throwing arm still swings; off with the knives.
var XBTP_HANDS = { fwd: 0.32, down: 0.2, out: 0.04, pit: 0.6, rate: 9, thr: 0.2 };
function xBtpHandT(n) { // pure (tests): agent-frame hand offsets from each shoulder at aim pitch n -> {R:[x,y,z], L:[x,y,z]}
  const H = XBTP_HANDS, p = Math.max(-1.2, Math.min(1.2, n || 0)) * H.pit, c = Math.cos(p), s = Math.sin(p), y = -H.down, z = H.fwd;
  const yy = y * c + z * s, zz = -y * s + z * c; return { R: [-H.out, yy, zz], L: [H.out, yy, zz] };
}
function xBtpHands(M, dt) {
  const R = M.btp, X = M.sx; if (!R || !X || !X.sc || X.dd || M.dead || !M.valorant) return;
  const want = R.on ? (X.uo === "throw" ? XBTP_HANDS.thr : 1) : 0; R.hw = (R.hw || 0) + (want - (R.hw || 0)) * Math.min(1, (dt || 1 / 60) * XBTP_HANDS.rate);
  if (R.hw < 0.01) { R.hw = 0; return; }
  const G = X.grip || (typeof xgSetup === "function" ? xgSetup(M) : null); if (!G || !G.ok) return;
  const sv = R.hsv || (R.hsv = new Map()); for (const bn of G.R.bones.concat(G.L.bones)) { let q = sv.get(bn); if (!q) sv.set(bn, (q = new THREE.Quaternion())); q.copy(bn.quaternion); }
  const root = M.m; root.updateWorldMatrix(true, false); const rq = xgWorldQ(root, R.hq || (R.hq = new THREE.Quaternion()));
  const V = R.hv || (R.hv = Array.from({ length: 6 }, () => new THREE.Vector3())), ax = (x, y, z, o) => o.set(x, y, z).applyQuaternion(rq), T = xBtpHandT(X.pit || 0), hq = R.hq2 || (R.hq2 = new THREE.Quaternion());
  for (const [A, o, sd] of [[G.R, T.R, -1], [G.L, T.L, 1]]) {
    const t = A.up.getWorldPosition(V[0]).add(ax(o[0], o[1], o[2], V[1]));
    const k = ax(sd * 0.25, 0.1, 1, V[2]).normalize(), n = ax(0, -1, 0.15, V[3]).normalize(); xgHandQ(A, k, n, hq);
    xgIK(A, t, ax(sd * 0.8, -1, -0.25, V[4]).normalize(), G); xgSetWorldQ(A.hand, hq); xgCurl(A, XBTP_HANDS.curl || (XBTP_HANDS.curl = {}), k, n);
  }
  if (R.hw < 0.999) for (const [bn, q] of sv) { bn.quaternion.slerp(q, 1 - R.hw); bn.updateMatrixWorld(true); }
}
if (typeof xUbPost === "function") { const hp0 = xUbPost; xUbPost = function (M) { hp0.apply(this, arguments); try { if (M && M.btp) xBtpHands(M, M.sx && M.sx.poseDt); } catch (e) { XBTP.err = String(e); } }; }
// ---- END ABILITY FIRST PERSON ----
