# 2G progress (stopped early at ~45% usage; scope far larger than one window)
DONE (commit f9981a0e): shared pooled emitter P2G in index.html A18 block (+ work/agents18_runtime.js mirror): P2G.emit/burst/gas/tick/clear, two THREE.Points (normal+additive, 256 slots, typed arrays, no alloc), ticked from jTick, cleared in a18Round0 wrapper.
 Viper: Poison Cloud edge wisps + base motes + teal silhouette glow + dissipate puffs; Pit wisps; Toxic Screen panel wisps + release puffs; Snake Bite pool bubbles/vapour/end puffs. Numbers in the comment above P2G.
 Not verified in Chrome: the expiry/dissipate puffs (cloud lasts 14 s, shots end earlier); wisps on the cloud are subtle at 1x (same colour as dome).
 Refs: ref/2g/poisoncloud.mp4, snakebite.mp4 (+ sheet*.jpg). Ours: ours2g/. Scenes added to work/ability_look_shot.cjs: Viper, KAYO (pick KAY/O), Breach.
STATE of untouched gaps (every agent has an fx module except Viper(now done), KAY/O, Breach, Reyna, Tejo):
 - Breach Aftershock/Flashpoint/Fault Line, KAY/O FRAG/FLASH/ZERO/NULL: look scenes in ability_look_shot.cjs misfire (Flashpoint "can't be used right now", Aftershock needs "aim at a wall", KAY/O flash blinds the camera); fix scene setup (equip + wall aim) before judging.
 - Reyna Leer/Devour/Dismiss: soul orb only; no cast/heal particles seen.
 - Candidates for P2G: Sage/Skye heal motes, Raze/Jett dash trails, KAY/O pulses, Breach quake debris.
UPDATE (usage ~50%): commits f9981a0e (Viper + P2G), a43d8dca + 77c107aa (Breach quake embers/dust, cloud wisps pale), f47f37b3 (flash-pop starburst in a18Flare, verified Yoru_FlarePop.png).
Look-shot helpers: WALL=1 (aim at a wall 8-14 m), TURN=<rad> (turn away 250 ms after fire), Yoru FlarePop scene (calls a18Flare directly).
Open: Viper expiry puffs unverified; Reyna already has reyDevour module (earlier note wrong); molly impacts, dash trails, trap triggers, wall build-ups, Sage/Skye heal motes not audited.
UPDATE 2 (usage ~60%): commits 8cd54585 (molly fire embers/smoke: Incendiary, Hot Hands), f75eee32 (dash wind streaks), a187330c (heal motes), 3b62648a (quake embers larger), 01fe0f2a (Sage barrier dust), plus KAY/O pulse rings.
Verified in shots: Viper release puffs (ours2g/Viper_ReleaseProbe.png), Devour motes (Reyna_Devour.png), Sage barrier rise (Sage_Barrier.png), flash starburst (Yoru_FlarePop.png).
NOT seen in any shot (code try-wrapped): Breach quake embers (a debug scene QuakeDbg showed an unexplained "reading 'array'" error from the debug expression only), KAY/O NULL/cmd sparks (ult did not visibly fire in the scene), Jett dash streaks (only the old wedge visible), molly embers (tiny at 10 m).
Breach Flashpoint now casts in look shots with WALL=1 (uses bcWall(35) probe; needs a thin wall with open far side).
Not done: Raze Paint Shells, trap triggers (Cypher/Killjoy/Sova/Chamber), Neon/Phoenix/Harbor/Jett wall edges, Skye/Clove/RunItBack heal check, Omen/Yoru teleports, Tejo, FRAG/ment, Aftershock.
