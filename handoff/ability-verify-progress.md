# Ability verify progress (this agent: Clove, smoke limit, controllers)
- Clove Ruse (E): FIXED + committed. Map cast no longer throws a hidden-less orb from the caster (was Jett-style bubble); dome is grounded half dome (video ref _W4j1uk1dYg frames: purple/white banded half-dome); plain smoke mesh hidden under the dome (kept as sight block). test_a18_ruse_look.cjs.
- Smoke limit: probes (~/valorstrike-wip/probe2/) could not reproduce multi-cast by key mashing; casts == charges for Omen/Brimstone/Harbor/Clove/Jett; test_a18_smoke_limit.cjs. Cypher cage / Astra nebula need a placed device/star (no-op otherwise).
- Controllers Brimstone, Omen, Viper, Astra, Harbor, Miks: NOT yet verified against wiki visuals (Clove C/Q/X also not re-checked). Next: wiki page + video frames per ability.
## Update (second pass)
- Smoke bug second angle: probes round.cjs (cast -> jRound reset x3 for Omen/Brimstone/Harbor/Clove/Viper/Astra): charges and smokes restored every round, no stacking; Viper Q/E re-press toggles instead of re-placing. No failing case found, so no extra fix.
- Brimstone Sky Smoke: FIXED (offline tactical map, 1 smoke/charge up to 3), commit "Brimstone Sky Smoke offline ...", test_a18_sky_map.cjs, Chrome screenshots /tmp/vs_ruse/sh_map.png, sh_b.png (map opens, 2 tan domes).
- Brimstone C/Q/X, Omen (video 2iuhuPKAM70: indigo dark-cover dome, tuned module omxCoverDome exists): not compared in Chrome, left as is.
- NOT yet: Viper, Astra, Harbor, Miks, Clove C/Q/X wiki+video comparison. Reference videos found: Viper vaOly3cuVEI, Astra xKqz0NSHOzQ (98 s showcase), Harbor aNT7FxSW7Ns (rework showcase).
## Third pass
- Brimstone Sky Smoke look: FIXED (plain body hidden under dome; z-fight grey streaks gone; screenshot /tmp/vs_ruse/sh_b.png).
- Astra: FIXED star return after cooldown (GW/Nova 60 s, Nebula/Dissipate 35 s) + Nebula r 4.75; test_a18_astra_stars. Nebula smoke body still visible (legacy) - not hidden.
- Numbers for Harbor/Miks/Viper/Clove/Omen already match wiki_notes in A18C (audit). Viper Pit 6 s windup not modelled (UNVERIF in audit). Omen/Viper/Harbor/Miks/Clove C,Q,X looks NOT compared with showcase frames yet.
## Fourth pass (controllers)
- Nebula/Cove/Waveform: FIXED z-fight (plain body hidden under module dome). Screenshots OK for Harbor Cove, Miks Waveform, Astra Nebula.
- Viper Pit: FIXED (wiki 1 s channel + 5 s expansion to 9 m, centre stays at cast point). test_a18_viper_pit.
- Astra buy-phase recall: FIXED (instant, no smoke). test_a18_astra_stars.
- Viper Poison Cloud colour brightened; Snake Bite pool matches showcase; Toxic Screen (13 small spheres, 3.5 m tall) vs showcase tall wall: NOT changed.
- NOT verified: Omen Dark Cover look (E in harness did not spawn a smoke without equip+fire; Chrome mouse click hung), Harbor High Tide/Reckoning/Storm Surge looks, Miks C/Q/X, Clove C/Q/X, Brimstone C/Q/X looks.
- Viper Toxic Screen: FIXED (4 m tall flat wall segments; test_a18_toxscreen; screenshot /tmp/vs_ruse/sh_e.png).
- Omen Dark Cover look: FIXED (opaque indigo), index.html + work/omen_fx_runtime.js; Q/X Omen not compared.
## Fifth pass
- Brimstone C/Q/X, Clove C/Q/X, Harbor C/Q/X, Miks C/Q/X: screenshots taken (/tmp/vs_ruse/m_<Agent>.png via shot3.cjs, a18Key direct cast). Harbor compared with showcase aNT7FxSW7Ns (ref saved ~/valorstrike-wip/ref/harbor_aNT7FxSW7Ns.*): Cove (dark teal caustic dome), High Tide (tall water wall with foam edge), Reckoning (wave), Storm Surge (whirlpool) all present in the same shape family; no cheap mismatch fixed. Brimstone/Clove/Miks: no clear mismatch seen against the earlier showcase frames; no reference frames fetched for Miks.
- Viper Poison Cloud petal pattern: skipped (not cheap).
- Harbor Cove: FIXED darker teal (index.html + harbor_fx_runtime.js).
- Viper Poison Cloud petal pattern: DONE (a18Petals).
- Miks Waveform colour: FIXED lime (ref miks_kL3Vk saved in ref/). Brimstone Stim/Incendiary/Orbital: looked at, no change (Stim ring faint but present).
## Sixth pass
- Omen Paranoia (blue/purple wispy ring) / Shrouded Step: viewed, matches the showcase family; no change.
- Breach: viewed ours (Aftershock yellow marker + faint burst, Flashpoint cream starburst through the wall, Fault Line white spikes, Rolling Thunder yellow ground cracks) vs showcase NSpzNG2qfyc (orange/yellow sparks, orange crack line, tan/orange rolling wave): family matches, colours slightly paler/whiter on ours; not changed.
- KAY/O C/Q: our flash gives a cream/peach screen flash (self-flash), the showcase shows a white-yellow starburst; not changed.
- Refs saved in ~/valorstrike-wip/ref/: harbor_aNT7FxSW7Ns, miks_kL3Vk, breach_NSpzNG.
- Brimstone Stim Beacon hex pad: FIXED. Clove C/Q/X forced via a18Key: C purple screen-edge, Q purple orb burst, X dead-view only (vignette/butterflies at corpse) - ok.
- Breach: Flashpoint flare recoloured orange (ring left blue per earlier wiki-clip note); Fault Line / Rolling Thunder / Aftershock already orange-yellow (cracks, spikes, fireball), no change.
- KAY/O FLASH/drive starburst: FIXED (a18Flare at pop).
- Omen X (From the Shadows): tactical map opens with title/confirm, matches the real flow; Q Paranoia ring ok. Remaining unverified: KAY/O FRAG/ment world look (pulses start after the throw delay; not captured), Aftershock final burst frame.

## Final stretch (integrated sweep on HEAD)
- KAY/O FRAG/ment (0.8 s after throw): orange 1 m / 4 m rings on the ground, shows correctly. Breach Aftershock at 2.25 s: yellow marker only in the capture window (burst not caught in frame; code path a18AfterBoom unchanged, test_a18 suites pass).
- Blind overlay: xFlashScreen uses radial #fff -> #fffaf0 -> #ffd6a0 at edges (white centre, faint warm rim, phoenix has its own orange, breach its own class). Left as is: centre is white as in VALORANT; no change.
- Sweep results (sequential): test_agents18, ability_equip, clove_ruse_row, tdm_abilities_offline, all 25 test_a18_*, sniper_rescope, bot_scope, buy_request, bot_aim, bot_shot_alignment, air_spread, bot_buy_phase_offline, asset_versions, server test-agents18 / test-bots / test-collision-parity: PASS. server/test-bot-buy-phase.js passes when run from server/ (it reads relative public/; from repo root it reports missing meta.json, not a regression).
- test_astra_tejo_map failed (stale test, not a regression): Astra dissipate return is now 35 s (wiki), test expected 25 s; Tejo salvo range is 45 m but the test picked a 55 m point. Test updated, passes, committed.
- HEAD index.html parses (13 inline scripts) and has xAfSnd( / xbSpecMuzzle( / recallDevice / SpawnBarriers. agents18_runtime.js mirror: all but 8 long lines (A18ISO, wallg/conting fx lines, Iso contingency/fastlane C lines, Sentinel SD line, a18ArenaShell/Free) are verbatim in index.html; those are other authors' lines that differ between mirror and index.
