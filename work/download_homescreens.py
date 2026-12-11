"""Download the lobby homescreen videos listed in assets/homescreens/index.json.

The index carries the Kingdom Archives patch videos as YouTube ids and ships a
thumbnail still each. yt-dlp fetches the video (muted), ffmpeg transcodes it to
a small H.264 mp4 next to the still (assets/homescreens/<id>.mp4). Re-runs skip
files that already exist. Failures are logged and left to the still fallback.
"""
from pathlib import Path
import json, subprocess, sys, tempfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/homescreens"
rows = json.loads((OUT / "index.json").read_text())
raw = Path(tempfile.mkdtemp(prefix="hs-video-"))
ok = fail = 0
for i, r in enumerate(rows, 1):
    vid, dst = r.get("video"), OUT / (r.get("video", "") + ".mp4")
    if not vid:
        continue
    if dst.exists() and dst.stat().st_size > 20000:
        print(i, vid, "exists", flush=True)
        ok += 1
        continue
    src = raw / (vid + ".mp4")
    try:
        subprocess.run(
            ["yt-dlp", "--no-warnings", "--no-playlist", "-f",
             "bv*[height<=540][ext=mp4]/b[height<=540]/b", "-o", str(src), vid and
             "https://www.youtube.com/watch?v=" + vid],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        subprocess.run(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(src),
             "-an", "-vf", "scale=960:-2", "-c:v", "libx264", "-preset", "veryfast",
             "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(dst)],
            check=True)
        print(i, vid, "ok", dst.stat().st_size, flush=True)
        ok += 1
    except Exception as e:
        msg = str(e)
        if isinstance(e, subprocess.CalledProcessError) and e.stderr:
            msg = e.stderr.decode("utf-8", "replace").strip().splitlines()[-1]
        print(i, vid, "FAIL", msg, flush=True)
        fail += 1
    finally:
        if src.exists():
            src.unlink()
print("done", ok, "ok", fail, "failed", flush=True)
sys.exit(0 if fail == 0 else 2)
