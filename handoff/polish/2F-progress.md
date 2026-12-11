# 2F progress
DONE (commits on main): stacked own-kill banner rows + multi-kill label; ability ready flash + ULT READY card; round banner line-wipe; hp/armor damage trail; kill feed row slide-in.
Refs: ref/2f/ (Champions banner + ult voice clips: no usable HUD; only sheet_game1 tile 4 gives the real banner layout). cmp/2f_killbanner_ref_vs_ours.png, cmp/2f_round_banner_motion_ours.png. Harness: ours_2f_*.cjs.
NOT DONE / not close: timings are estimates (no clean 60 fps HUD footage found; try 'valorant gameplay ace 1v5 no commentary'); banner ability icon uses weapon icon, portraits are our own; banner rows don't FLIP-animate on expiry; ult orb fill animation, buy-phase UI, scoreboard, KILLED BY card, directional damage arcs/hit marker (xDmgArc exists) not reviewed; spectate card untouched.

## Round 2
Ref: ref/2f/gzvpAFBlPHs.webm (60 fps, 1280x720, real HUD: ACE, Hunter's Fury ult ready, BUY PHASE); frames in ref/2f/fr, sheets sheet_gzv/ace2/buy.
Measured + implemented (commit "Phase 2F round 2"): ACE panel 380x95 glass at y97, line-open 0-100 ms, yellow flash to ~0.35 s, white text ~0.5 s, hold >=3.4 s, "Me" strip y203; ult card glyph y~110, name y175, "PRESS key ULT READY" +0.5 s. cmp/2f_ace_ref_vs_ours.png.
Banner rows: no glide needed (bottom-anchored, oldest leaves from top); ability icon already copied from the feed row (KF_AB).
Not done: damage trail timing not measured (clip has no damage); BUY PHASE label (white condensed bold ~y140, no panel) not compared; cooldown ring / ult orb fill, hp bar styling, KILLED BY/spectate card, scoreboard untouched.

## Round 2 continued
Committed: ability charge bars + low-HP number colour (cmp/2f_hud_bottom_ref_vs_ours.png), BUY PHASE glass panel (cmp/2f_buy_ref_vs_ours.png), buy menu restyle (cmp/2f_buymenu_ref_vs_ours.png; ref ref/2f/walk.mkv, 9 min of a real shop walkthrough).
Not done: top bar team gradient fills (tried; .x-al/.x-en are not the visible strips, reverted; cmp/2f_top_ref_vs_ours.png shows the gap), KILLED BY / spectate card and scoreboard (no reference clip found: searches for spectate / scoreboard returned unrelated videos), ult orb animation (ours already mint dots like the ref), full buy-menu layout (ref has weapon tiles with silhouettes centred + abilities strip along the bottom, ours is tall columns + REQUEST buttons).
