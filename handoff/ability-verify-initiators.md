# Initiator ability verification (offline), wiki.playvalorant.com, 10 Dec 2026
Commit 8f78262e fixed the numbers below; test work/test_a18_init_numbers.cjs (+ test_agents18 passes). No screenshots (numbers only).
Sova: Owl Drone ok (7 s,100 HP,5 s dart,2 pings 0.6 s); Shock Bolt ok (75->1, 1.5/4 m); Recon Bolt ok (2 pulses 1.6 s, 0.75 s, 30 m); Hunter's Fury ok (3x80, 6 s)
Breach: Aftershock ok (2.2 s, 2x80, 3 m); Flashpoint ok (0.5 s, 2.25 s, 35 m/10 m wall); Fault Line ok (8-56 m x 8, 1.1 s, concuss 2.5); Rolling Thunder ok (32x18, 4 s, 7 m, 8 ticks 0.255)
Skye: Regrowth ok; Trailblazer ok (80 HP? 6 s, 3.5 m, 2.5-4 s, bite 30); Guiding Light ok (cd 50 kept: wiki page says 60 but v13.00 note says 50, earlier commit chose 50); Seekers ok (3, 15 s, ns 3, slow 5 s 60 %)
KAY/O: FRAG/ment ok; FLASH/drive ok (1.6 s fuse; alt-fire lob 1.0 s fuse still missing - skipped); ZERO/point ok (15 m, 8 s); NULL/cmd FIXED (radius 20->42.5, pulse suppress 8->4 s offline)
Fade: Prowler ok; Seize FIXED (zone 4.5->6.58 m); Haunt FIXED (30 m, was 25); Nightfall ok (40x20; wiki decay now 80 total vs 75 kept: the 75 is the per-ability recovery model, left)
Gekko: Mosh Pit FIXED (explosion 150 inner 5.5 m / 75 outer 6.2 m, was flat 70 in 5 m); Wingman FIXED (6.3 m/s, was 9); Dizzy skipped (wiki: seeks within 45 m, plasma 2.5 m, blind 2 s with fade; offline blinds a flat 15 m, 1 s - needs seek model); Thrash ok
Tejo: Stealth Drone ok (6 s, 16 m pulse, suppress 8); Special Delivery FIXED (radii 1.25/5.25 m, 20-35, concuss 2.5; windup 0.9 vs 0.4 offline not changed); Guided Salvo ok (65/50 x3 0.8 s, 1.25 s; wiki max range 45 m not enforced - not checked); Armageddon ok (3.08 s, 60x4, 32x12)
Server (server/src) left untouched by instruction: mosh boom 70, nullcmd r 20, haunt r 25, seize r 4.5, wing speed still differ online.
Not done: YouTube frame comparison of looks (all VFX left as is), sounds.

## Round 2 (10 Dec)
e2af17b9 mechanics: Dizzy seek model (nearest seen enemy <=45 m, 0.35 s, 2.5 m blast, blind 2 s), FLASH/drive alt-fire fuse 1.0 s, Special Delivery windup 0.9 s, Guided Salvo placement 45 m (2 charges already), Armageddon 52.5 m.
85822825 look: Tejo Stealth Drone view tan wash (showcase: tan tint + bracket HUD); screenshot checked (scratchpad tejo_drone.png).
4184f6d0 look: KAY/O ZERO/point + NULL/cmd violet expanding pulse rings (they had no visual; showcase video Kayo Abilities Explained); NULL/cmd static 42.5 m disc made faint.
Looks reviewed from wiki showcase mp4 (Tejo: Stealth Drone, Special Delivery, Guided Salvo, Armageddon: mostly viewmodel/map-UI, little world VFX to compare) and a YouTube KAY/O guide (frames in ref/init/).
Looks NOT re-checked: Sova/Skye/Fade/Gekko (already built from showcase frame sheets, own fx runtimes), Breach (a18FaultVis etc., no reference pass), KAY/O FRAG/ment + FLASH/drive world look (orange rings, flash burst), Tejo Special Delivery/Salvo/Armageddon world VFX.
