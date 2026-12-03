# Air control: fitted to real VALORANT footage

Before: `airAcceleration` was 12 m/s^2, listed in GAME_FEEL.md as a feel approximation. After: 48 m/s^2.

## Footage
Streamable clip `bu7ua2` (practice range, Ascent wall, knife out, WASD/Space input overlay, 1280x720, 50 fps, 23.7 s, about 27 jumps).
Repeated jump peeks with A, D, S and W, camera not turned by the mouse, so image flow is a function of the player's own velocity.
Source: https://streamable.com/bu7ua2 (linked from https://www.reddit.com/r/ValorantCompetitive/comments/i62xwn/how_do_people_peek_like_this/).

## Method
1. `an2.py`: per frame, read the key overlay (W, A, S, D lit/unlit, Space) and the horizontal image shift of the wall region (phase correlation, sub-pixel).
2. `keys.py`: threshold the keys per frame.
3. `sim.js`: replay those keys through the shared motor (flat world, 20 ms steps, knife speed 6.75) for several `airAcceleration` values.
4. `reg2.py` / `rob.py`: fit image flow = a * lateral velocity + b * forward velocity + c (and a key lag of -2..3 frames), compare error per air acceleration.

## Result (RMSE of image flow, px/frame, 5-frame smoothing; lower is better)
| air accel (m/s^2) | 12 | 18 | 23.4 (= ground knife) | 30 | 36 | 42 | 48 | 54 | 60 | 80 | 120 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| RMSE | 2.80 | 2.35 | 2.00 | 1.72 | 1.54 | 1.44 | 1.42 | 1.43 | 1.46 | 1.54 | 1.66 |

Best 48 to 54 in the whole clip, each half separately and every smoothing window tried (1, 3, 7 frames). See `air_fit.png` (black: video, red: motor).
A fixed key now redirects a rifle run through 45 degrees in about 0.10 s (was 0.40 s). Speed is still preserved while turning.

## Limits
- One clip, one operator, knife only. The motor uses an absolute air acceleration, so rifle runs get the same value; if VALORANT scales it with speed like ground acceleration, the knife fit gives 48/6.75 = 7.1 per m/s of cap.
- Image flow is a proxy for velocity (unknown scale), so the absolute number is good to roughly +/- 10 m/s^2; the direction (well above 12 and above the 23.4 ground acceleration) is solid.
- Keys are read from a translucent overlay; a few frames of timing error remain (the fit's lag was 0 to +1 frame).
- Not checked: Space-held bunny hop speed gain (unchanged, still capped at melee speed).
