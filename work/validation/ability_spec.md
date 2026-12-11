# Ability spec: real VALORANT numbers per ability (research record)

Source: wiki.playvalorant.com agent pages (one page per agent, ability sub-pages such as /Ruse, /Stars, /Reckoning), fetched 2026-12-07 by an earlier read-only audit, plus patch-note lines quoted on those pages (v9.01, v10.04, v11.08, v12.02, v12.05, v13.09). URL pattern: https://wiki.playvalorant.com/<Agent> and https://wiki.playvalorant.com/<Ability_Name>. No Riot assets (models, sounds, textures) were downloaded; every effect is procedural.
Format per line: Agent: slot Ability charges x cost, durations, damage, other key facts. "free" = signature ability with a free charge. cd = recharge cooldown in seconds. ult = ult points.

- Jett: C Cloudburst 2x 200 dur2.5 steer-hold; Q Updraft 1x 150 0.6s; E Tailwind free windup1 charged7.5 dash0.45 2kill; X 5 knives 150/50/42 ult8
- Phoenix: C Blaze 1x150 8s 30/s steer; Q HotHands 1x200 throw/lob 3.25s 60/s; E Curveball 2x250 windup0.6 flash1.5 2kill; X RIB 10s ult7
- Sova: C Owl 1x400 7s 100hp dart cd5 reveal; Q Shock 2x150 1-75 dmg 2 bounces; E Recon free 50s cd 3.2s 20hp; X Fury 3 shots 80dmg 6s ult8
- Sage: C Barrier 1x300 fort 2s 40s 400/600hp; Q Slow 2x200 7s 50%; E Heal free 45s 100hp over5s; X Res 3.3 ult7
- Reyna: C Leer 2x250 windup.4 1.6s? 60hp; Q Devour 2x200 50hp 3s overheal 10s; E Dismiss 1.5s intangible; X Empress ult7 stim
- Omen: C Step 2x100 teleport; Q Paranoia 1x250 nearsight2 deafen; E DarkCover 2x150 cd40 15s; X FtS 4s ult7
- Killjoy: C Nano 2x200 5s 45/s 20hp; Q Alarm 1x200 vuln4 recall20; E Turret free cd45/20 dmg 8/6/4 100hp; X Lockdown windup13 detain8 ult9 200hp
- Raze: C Boombot 1x300 5s 60hp 30-80; Q Satchel 2x200 arm1.5 20-50 5s; E Paint free 2kill 1-55 subs; X Showstopper windup1.4 10s 30-150 ult8
- Skye: C Regrowth 1x150 20/s pool100 no self; Q Trailblazer 1x300 6s 80hp 30 dmg concuss2.5-4; E GuidingLight 2x250 cd50 2s flash1-2.25; X Seekers 3 ult8 15s 120hp nearsight3 slow5 60%
- Breach: C Aftershock 1x200 windup2.2 80x2; Q Flashpoint 2x250 windup0.5 flash2.25; E FaultLine free 50 windup1.1 concuss2.5; X RT windup1.2 concuss4 knock7m ult8
- Cypher: C Trapwire 2x200 0.7 windup tether/reveal 20hp; Q Cage 2x100 7.25s; E Spycam free 20/45 dart 6s 1hp; X NeuralTheft 2s/4s reveals ult7
- Chamber: C Trademark 1x200 windup2 slow4 50% recall30; Q Headhunter 100/bullet 8 max 159/55/46; E Rendezvous free cd30 1.3s 50hp; X TdF windup2.3 5 ammo 255/150/127 slow zone 4s ult8
- Astra: stars 5x150; GravWell windup1.25 dur2 vuln2.5 cd60; Nova windup1 concuss2.5 cd60; Nebula 2 cd35 14.25s dissipate 1s cd25; Divide 21s ult7
- Brimstone: C Stim 1x200 12s +10% speed; Q Incendiary 1x250 7s 60/s; E SkySmoke 3x100 19.25s; X Orbital windup2 3s 20/tick 6.67/s ult8
- Clove: C PMU 1x200 windup0.7 10s +10% speed 50 overheal; Q Meddle 1x250 windup.75 decay90 5s; E Ruse 2x150 cd40 windup1 14/6s r4 range60/42.5 dead 1 charge; X NDY ult8 revive windup1.5 10s
- Harbor: C StormSurge 1x200 windup0.6 nearsight+slow 2s; Q HighTide 1x300 windup2 15s slow30%; E Cove cd30 19.25s 680hp windup.8 shield; X Reckoning ult7 windup.7 7s nearsight3 slow2, speed 10m/s(v12.02)
- Miks: C Mpulse 2x250 windup1 concuss2/heal; Q Harmonize 1x200 8s; E Waveform 2x100 16.75s; X Bassquake ult8 windup1.6 slow+deafen 8s
- Viper: C Snake 1x300 6.5s 12.5/s vuln2; Q Poison 1x200; E Screen free; X Pit ult9 windup6
- Hush: C Flow 1x200 windup.75; Q Flashbulb 1x250 windup.5 3/8s flash1.5; E Displacement free windup.8 concuss1.4 2kill; X Suspension ult8 6s levitate4
- Iso: C Contingency 1x200 4.6s alt slower; Q Undercut 1x300 vuln+suppress 4s; E DoubleTap free windup1 focus 12s; X KillContract ult7 windup2.9 13s 36m
- Neon: C FastLane 1x300 4s; Q Relay 1x200 windup1 concuss2.5 (SKIP); E HighGear 10s +35% slide 2kill; X Overdrive ult8 20s beam 18-10 body
- Waylay: C Saturate 1x300 windup.6 hinder3; Q Lightspeed 1x300 2 dashes (alt 1) 0.45s each; E Refract free windup1 8s 2kill immune; X Convergent ult8 windup1.6 hinder6 +10% 7s
- Yoru: C Fakeout 1x200 10s 150hp flash2; Q Blindside 1x250 windup.6 flash1.5 bounce; E Gatecrash 2x150 20s 2kill fake; X Drift ult8 10s
- Fade: C Prowler 2x250 2.5s 60hp nearsight2.75; Q Seize 1x200 4.5s decay75; E Haunt free cd50 1.5s trail12; X Nightfall ult8 decay75 trail8
- Gekko: C Mosh 1x250 windup3 10/s then 25/50x3; Q Wingman 1x300 concuss2.5 5s 60hp; E Dizzy free windup.65 blind1 20hp; X Thrash ult8 6s detain6 180hp; globule 15s
- KAYO: C Frag 1x200 4s 25-60/tick 1/s; Q Flash 2x250 1.6/1 windup flash2.25; E Zero free cd50 windup1 suppress8; X Null ult8 12s pulses suppress4 downed 15s
- Tejo: C Drone 1x400 windup.4 6s 42hp suppress8; Q SpecialDelivery 1x200 windup.9 20-35 concuss2.5; E Salvo 2x150 windup1.25 50-65x3; X Armageddon ult9 windup3.08 60x4
- Deadlock: C Mesh 1x300 fort3 30s; Q Sensor 2x200 concuss2.5; E GravNet free cd50 windup.4 crouch70% slow; X Annihilation ult7 windup1.1 cocoon7 600hp
- Veto: C Crosscut 2x200 1.6s; Q Chokehold 1x200 4.5s decay75; E Interceptor free 9s 45/20; X Evolution ult7 windup1 40hp/s
- Vyse: C Razorvine 2x150 6s 10dmg/1.25m slow15%; Q Shear 1x200 windup.8; E ArcRose free 45/20 flash2; X SteelGarden ult8 windup4.4 jam8
