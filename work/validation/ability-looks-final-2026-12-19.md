# Ability looks final audit — 2026-12-19

Final pass over the whole game at `45f3a8e9b38e901e50ed5ef99d342d60c77cf176` (+ this commit). All 30 agents x 4 abilities = **120 tiles** were re-captured with fresh sheets and inspected.

## Result

- **120 / 120 tiles ok** (every tile shows its ability effect; fixed batches did not regress, previously good abilities stayed good).
- **Still off:** none.
- Fixes in this pass:
  - **Waylay Q Lightspeed** (B14): near-camera `star3` cards made giant white V-beams; trail now starts further from the camera, uses compact gold-white cards and small far star glints, still a slim luminous dash beam with glints/swirl.
  - **Deadlock Q Sonic Sensor** (new B15 LOOK PASS block): the old wall-sensor placeholder re-showed itself every tick, and the loaded `sonic-sensor` model was scene-added at the placeholder's +2.65 m height (floating above the B6 floor disc). B15 keeps the old placeholder hidden and seats the loaded model on the floor disc; the probe now shows the white disc device with its blue-white concuss pulse.
  - **Probe/trigger fixes (no FX changes):** Deadlock Q direct `dlxSonicSensor` + `dlxSensorBlast` trigger; Reyna Q direct `reyDevour` tether trigger; Clove X direct `cvxNotDeadYet` trigger (was only the raise-hand cast); Viper C captured at 900 ms via `PICK=Viper:c=900` so the green pool is shown.
- Sheets: 30 new sheets saved as `work/validation/ability-looks/final_<Agent>_sheet.jpg`; old sheets left untouched.

## Per-agent status and picked frames

| Agent | C | Q | E | X | Status | Notes |
|---|---|---|---|---|---|---|
| Astra | 1700ms (6.70) | 900ms (6.76) | 1700ms (15.88) | 900ms (16.52) | ok | C/Q/E/X good. |
| Breach | 900ms (9.81) | 900ms (9.41) | 1700ms (8.78) | 350ms (10.86) | ok | C/Q/E/X good. |
| Brimstone | 350ms (5.05) | 1700ms (4.37) | 2800ms (8.92) | 2800ms (8.90) | ok | C/Q/E/X good. |
| Chamber | 900ms (4.40) | 1700ms (3.83) | 1700ms (5.74) | 350ms (13.54) | ok | C/Q/E/X good. |
| Clove | 900ms (24.85) | 2800ms (8.25) | 1700ms (16.82) | 900ms (32.15) | ok (probe fixed) | X Not Dead Yet: probe triggers cvxNotDeadYet revive directly; green/gold revive columns and purple butterflies captured. C/Q/E good. |
| Cypher | 1700ms (9.56) | 2800ms (23.32) | 350ms (30.95) | 350ms (9.01) | ok | C/Q/E/X good. |
| Deadlock | 900ms (9.49) | 350ms (6.99) | 1700ms (7.18) | 350ms (14.89) | fixed | Q Sonic Sensor: B15 hides old wall placeholder and seats loaded sonic-sensor model on the floor disc (was floating 2.65 m above it); probe shows device + blue-white concuss pulse. C/E/X good. |
| Fade | 350ms (6.98) | 1700ms (6.38) | 350ms (6.76) | 350ms (19.73) | ok | C/Q/E/X good. |
| Gekko | 900ms (4.76) | 350ms (4.55) | 900ms (5.24) | 350ms (26.82) | ok | Q Wingman fixed look intact; C/E/X good. |
| Harbor | 2800ms (5.89) | 350ms (47.86) | 350ms (5.89) | 350ms (59.48) | ok | C/Q/E/X good. |
| Hush | 1700ms (128.89) | 350ms (10.80) | 1700ms (11.30) | 350ms (31.57) | ok | C/Q/E/X good. |
| Iso | 350ms (16.53) | 350ms (15.12) | 350ms (33.61) | 350ms (8.59) | ok | C/Q/E/X good. |
| Jett | 1700ms (22.69) | 350ms (30.51) | 350ms (4.20) | 900ms (11.06) | ok | C Cloudburst fixed look intact; Q Updraft, E Tailwind (movement tile shows the forward dash view shift), X Blade Storm good. |
| KAYO | 350ms (8.12) | 350ms (18.62) | 2800ms (16.98) | 2800ms (35.73) | ok | Q fixed look intact; C/E/X good. |
| Killjoy | 350ms (3.58) | 2800ms (4.36) | 350ms (11.40) | 350ms (25.11) | ok | C/q/E/X good. |
| Miks | 2800ms (9.36) | 2800ms (12.43) | 350ms (7.49) | 350ms (12.40) | ok | C/Q/E/X good. |
| Neon | 350ms (32.53) | 900ms (7.99) | 900ms (14.35) | 2800ms (12.02) | ok | fixed look intact; C/Q/E/X good. |
| Omen | 900ms (4.71) | 350ms (4.27) | 2800ms (9.13) | 350ms (6.74) | ok | C/Q/E/X good. |
| Phoenix | 1700ms (12.05) | 350ms (7.09) | 350ms (7.44) | 350ms (32.35) | ok | E Curveball fixed look intact; C/Q/X good. |
| Raze | 2800ms (4.69) | 2800ms (7.06) | 350ms (6.41) | 900ms (16.98) | ok | C/Q/E/X good. |
| Reyna | 350ms (5.34) | 1700ms (4.28) | 350ms (6.14) | 350ms (11.12) | ok (probe fixed) | Q Devour: probe uses reyDevour orb-to-hand tether directly; magenta tether captured. C/E/X good. |
| Sage | 900ms (7.49) | 2800ms (7.70) | 2800ms (10.01) | 900ms (18.16) | ok | C/Q/E/X good (fresh sheet; no FX change since capture). |
| Skye | 350ms (16.12) | 900ms (24.54) | 350ms (10.87) | 350ms (7.34) | ok | C/Q/E/X good. |
| Sova | 350ms (20.58) | 350ms (11.08) | 350ms (12.05) | 350ms (14.42) | ok | A18 looks intact; C/Q/E/X good. |
| Tejo | 350ms (4.95) | 350ms (7.09) | 1700ms (4.81) | 350ms (16.12) | ok | fixed look intact; C/Q/E/X good. |
| Veto | 350ms (8.70) | 350ms (4.31) | 350ms (6.96) | 2800ms (36.64) | ok | C/Q/E/X good. |
| Viper | 900ms (3.98) | 350ms (7.25) | 900ms (36.42) | 350ms (47.66) | ok (probe fixed) | C Snake Bite: frame pick set to 900 ms (pool visible; 350 ms was pre-pool). Q/E/X good. |
| Vyse | 2800ms (7.58) | 900ms (3.11) | 900ms (5.46) | 2800ms (7.78) | ok | fixed look intact; C/Q/E/X good. |
| Waylay | 350ms (4.40) | 350ms (2.47) | 1700ms (3.53) | 900ms (6.03) | fixed | Q Lightspeed: near-camera star cards removed/reduced; compact gold-white beam trail with glints; C/E/X unchanged and good. |
| Yoru | 350ms (26.72) | 350ms (47.48) | 2800ms (8.76) | 900ms (31.09) | ok | C/Q/E/X good. |

Frame cells are picked capture time (ms) and diff vs the empty baseline frame.

## Verification

- All **30 inline scripts parse** (`new Function` check).
- Function declarations: parent `45f3a8e9` 3970 lines / 3931 unique names; current 3971 / 3932 unique; **0 lost**, added `b15SonicSensor` inside the B15 IIFE. `xAvp` reference count 56 -> 56 (intact).
- Frame bench (`AGENTS=Waylay,Deadlock node work/bench_abil_anim_frame.cjs`, current vs parent `45f3a8e9`):
  - Waylay: idle 34.297 vs 34.184 ms/frame; cast 36.018 vs 36.093 ms/frame (no slowdown).
  - Deadlock: idle 33.136 vs 34.005 ms/frame; cast 39.236 vs 39.468 ms/frame (no slowdown).
- Tests: `node work/test_cast_fps.cjs` -> PASS (719 checks); `AGENTS=Waylay,Deadlock node work/test_ability_anim.cjs` -> PASS (634 checks, exit 0).
- `git diff --stat`: `index.html` (+50/-? B15 + B14), `work/b14_waylay.js`, `work/ability_looks_audit.cjs`; new report + 30 `final_*_sheet.jpg` files.

