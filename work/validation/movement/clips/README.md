# Clips downloaded for the air-control measurement (2026-12-14, subagent)

Hosts that work from this machine: Streamable (direct CDN mp4), Twitch clips (`https://clips.twitch.tv/<slug>`,
yt-dlp), Medal pages. Hosts that are **blocked** and were not usable: youtube.com (yt-dlp: "Sign in to confirm you're
not a bot", all player clients), bilibili (HTTP 412), reddit.com and v.redd.it (403), Invidious/Piped mirrors
(403/410/502). Reddit *pages* can be read with the reader tool, but their `v.redd.it` media cannot be downloaded here,
so Reddit video posts are not usable as footage.

## Candidates

| # | file | source | dur | res | fps | weapon | key overlay | crosshair / camera | movement shown |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `streamable/bu7ua2.mp4` | https://streamable.com/bu7ua2 (from r/ValorantCompetitive "How do people peek like this?") | 23.74 s | 1280x720 | 50 | knife | **yes**, bottom-left keyboard+mouse graphic | camera stays level, no mouse turn | straight runs at knife speed, ~27 jumps with A/D/S/W held in the air, landing and re-jump |
| 2 | `streamable/qye7le.mp4` | https://streamable.com/qye7le (same thread, "smoother with the mouse") | 16.52 s | 1280x720 | 50 | knife | **yes**, same layout as #1 | camera **turns** with the strafe (mouse-driven) | jump + air strafe while turning the mouse, several reps, flat range floor |
| 3 | `streamable/ntmctz.mp4` | https://streamable.com/ntmctz (same thread, a beginner attempt) | 8.00 s | 1280x720 | **60** | fists/knife | **no** | heavy camera turn (looks at walls/lockers) | walk up, jump, strafe attempts |
| 4 | `twitch/shroud_wallbang.mp4` | Twitch clip via game clips list | 17.70 s | 852x480 | 30 | Vandal | no (facecam only) | spectate view | kill highlight — **unusable** |
| 5 | `twitch/configs_brabo.mp4` | Twitch clip via game clips list | 18.10 s | 852x480 | 30 | n/a | no | settings menu | **unusable** (menu, not gameplay) |

Key-overlay cells in #1/#2, in 1280x720 pixels (green-minus-red per key, verified on #1): W (70, 351), A (50, 373),
S (71, 373), D (91, 373), Space (106, 417). The overlay sits at about x 0-130, y 320-420, so it never overlaps the
measurable wall area at x 370-710, y 80-420.

## Objective diagnostics (`python3 diag.py <files>`)

`rotation_proxy_px` is the median difference in horizontal shift between the top and the bottom band of the frame. It
mixes real camera rotation with perspective (a near wall shifts more than a far one), so treat it as a rough warning,
not a measurement.

| file | median abs dx (px/frame) | p95 abs dx | median dy | p95 abs dy | rotation proxy |
|---|---|---|---|---|---|
| bu7ua2 | 4.05 | 16.47 | 0.00 | 4.94 | 5.36 |
| qye7le | 4.69 | 49.20 | -0.05 | 12.98 | 4.97 |
| ntmctz | 2.11 | 25.73 | -0.01 | 7.28 | 1.50 |
| shroud_wallbang | 0.92 | 59.03 | 0.01 | 8.97 | 0.73 |
| configs_brabo | 0.00 | 0.01 | 0.00 | 4.77 | 0.00 |

## What is worth measuring

- **#1 bu7ua2** is the existing reference clip; it is still the best one: still camera, key overlay, flat floor, many
  jumps, knife only.
- **#2 qye7le** is the only *new* clip with a key overlay. Its camera turns with the strafe, so only the frames where
  the crosshair is still (start of each strafe) are usable for a translation-only fit.
- **#3 ntmctz** is 60 fps but has no key overlay and the camera moves constantly; usable only for a method that derives
  the key timing from the velocity itself.
- **#4 and #5 are unusable.**

## How the files were made

`clip_get.sh` in the parent folder fetches #1. All files here were fetched with
`https://api.streamable.com/videos/<slug>` → `files.mp4.url`, then probed with the bundled ffmpeg binary.
