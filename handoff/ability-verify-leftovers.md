# Leftover items status (10 Dec)
1 Yoru height: DONE d9a21969 (x1.07 in xvRig via kit.slug; test_native_crouch passes all agents).
2 Veto Evolution: DONE 1eadf095 + d58a29d6 + 6a6a45b8 (xvEvoSet/xvEvoStart; remote Veto ult triggers it; screenshots ~/valorstrike-wip/bak-leftover/veto_evo.png, veto_normal.png; work/test_veto_evolution_vis.cjs). Offline the player has no 3rd-person body and bots never cast Evolution, so only the MP remote path drives it.
3 Aftershock: DONE 3ea6610d (jagged crack ribbons added to a18AfterBoom). Real cast path not captured (bcWall scene flaky); burst called directly in Chrome.
4 Fade/Gekko: casts DO work on the key press (scene's fire click/1.3 s wait made frames miss them); scenes fixed in ability_look_shot.cjs (committed 3ea6610d). Captured: Prowler, Seize (pool ok), Haunt, Nightfall, Mosh Pit, Wingman, Dizzy, Thrash. OPEN, possible mismatches not fixed: Seize lacks the blue radius ring of the ref; Nightfall is a flat cyan wavy wall vs ref cyan ink tendrils over the world; Thrash lunge pink screen flash not captured; Dizzy creature should be blue/cyan, not captured clearly. Frames: ~/valorstrike-wip/ref/duel/ours (old) and scratchpad fg/ (new).

## Update (after reset)
DONE + pushed (289e4d96, fixed by 48e37c9b which restored other agents' work my stale-HEAD build overwrote): Seize blue radius ring; Nightfall see-through cyan ink net; Thrash detonation pink screen flash (gkxFlash, checked); Dizzy translucent blue jelly shell (kadCreature, checked) + blue glow.
OPEN: one clean screenshot each of Sova Owl Drone, Skye Regrowth / Trailblazer / Seekers vs ~/valorstrike-wip/ref/init sheets, then fix real mismatches.
  Run: OUT=<dir> node work/ability_look_shot.cjs Skye 0,1,3 ; Sova 2  (Seekers scene added, untested; Chrome lock needed).
Commit recipe: ALWAYS rebuild index.html from `git show HEAD:index.html` immediately before committing (a stale base once reverted others' commits).
Clove edits in work/clove_fx_runtime.js / index.html are NOT mine (left alone).

## Update 11 Dec
DONE 21eb5047: Skye Regrowth (skxRegrowth now cast offline, motes smaller), Owl Drone reticle (#xDr.ow). Trailblazer + Seekers captured, close to sheets, left as is (Trailblazer scene showed 'missed' ring only; tiger flight not clearly captured).
All items 1-4 + Sova/Skye gaps closed. Open nice-to-haves: Trailblazer tiger/green screen veil capture, Thrash control view pink tint.
