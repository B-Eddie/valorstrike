# 2D death-clip direction (HANDOFF NOT DONE #1) - result

Verdict: no swap. Nothing in play falls toward the shooter.

1. Both clips fall BACKWARD (fk_death.py: forward kinematics of models/valorant/jett-locomotion.json over models/valorant/agents/jett.glb;
   model front = +Z: Pistol_Aim hands sit at z +0.52, and the ragdoll uses fwd = (0,0,1)):
   - Death01 (2.40 s): head z +0.12 -> -0.58 m, y 1.91 -> 1.31; feet end at z +1.15; pelvis y 1.14 -> 0.08, down by 1.2 s.
   - Death02 (1.53 s): sways +x (head x +0.38 at 0.77 s), then head z -0.59 and feet z +1.17; pelvis down by 1.5 s.
   Swapping them could not fix a back hit: neither clip falls forward.
2. In play, neither clip runs. The repair pass wraps xUbDead (index.html, search "XR_ACT.max"), so every native rig (M.sx.sc) goes to the
   corpse physics. That stops all clips on its first frame and pushes the body along M.ragHit (killer -> victim), whatever way the body faces.
   No quality preset turns this off. xhrDeathPick only matters for a rig with no skeleton scene.
3. Checks on origin/main 5fe2d14e (this box):
   - work/test_death_parity.cjs passes all three parts (C: "5 rigs land along the shot").
   - work/test_ragdoll.cjs passes ("hit direction").
   - Real page (dir_verify.cjs, headless SwiftShader, Ascent, Low preset, bots[1..] kept alive, shooter = allies[0] side-on): front kill gave
     ragdoll=true, clip=null; 1.2 s later the head was 0.75 m and the pelvis 0.43 m along the shot, away from the shooter. Only that first
     pass counts in dir_raw.json: the back and side passes measured the same corpse again, because a revived bot keeps its xm.
4. cmp/2d_deathdir_ours.jpg shows idle, flinch from front / back / left / right / headshot, Operator equip at ~150 ms, and the front kill at
   ~0.4 s. On SwiftShader each screenshot takes about 60 s, so the frame times are approximate. hit_right has the bot outside the crop.
   No Riot reference clip of a third-person flinch was reachable from this box (YouTube 403).
   Still needs Jeff's eye on real hardware: flinch amplitude (425f87d3 values), equip raise and the buy-phase dissolve timing.

Code change: comment only (the measured numbers above, written next to xhrDeathPick). No runtime change, no GPU cost.
