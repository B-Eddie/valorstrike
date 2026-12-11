# 2D progress
Done (commit 280a5e36): directional hit flinch (xhrPost, spine lean/roll from hit side), Hit_Head only on real headshots + head snap, death clip/rate by cause and hit side (xhrDeathPick), equip raise on weapon switch, corpse scale-dissolve during sink (respawn modes).
Findings: strafe/back already use real Rocklan directional clips (rocklan movement overlay); plant vs defuse already separated by the xsa layer (spike_anim_runtime). killer-view death camera exists (work/death_runtime.js).
No other real TP hit/death/knife clips exist in the repo. Next: verify Death01/02 fall direction with screenshots (bot[0] kept dying to other bots in ours_2d_shots.cjs; freeze other bots), knife swing (needs asset or procedural arm slash), explosion-specific death, round-reset dissolve (buy phase removal is still instant).

## Round 2 (commit after 280a5e36)
Added: knife slash (xhrKnife), equip time per class (xhrEquipT), explosion ragdoll x2.4 (M.ragEx, index + work/repair_runtime.js), buy-phase corpse dissolve (work/death_runtime.js + index). Verified with solo-bot frames (ours_2d_verify.cjs, sheets in polish/ours2d/sheetA/B.jpg): hit flinch visible but subtle, explosion launch tumbles, dissolve not captured. NOT resolved: which way Death01/02 fall (frames inconclusive; front/back assignment unverified). Next: freeze the ragdoll (or capture at 0.8 s from side) to confirm; strengthen flinch amplitude if too subtle.

## Round 3
Flinch amplitude raised (lean 0.5 / roll 0.38 / hs 0.7, decay 0.38). Death direction: ragdoll (death_runtime ragHit) already throws bodies away from the killer; clip front/back pick (Death01 front / Death02 back) still not isolated in frames (ours_2d_dir.cjs -> ours2d5: bodies leave frame; note killing the last enemy ends the round, keep bots[1] alive). Equip raise, buy-phase dissolve, knife swing: no new frames this round; ref side-by-side not done.
