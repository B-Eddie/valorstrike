"""Re-apply the page-side copies of the Bandit/Warden audio note, lobby video wiring and golden-gun
viewmodel into index.html from their work/ modules. index.html is the shipped artifact (its hand-
edited sections, e.g. the G20 hit-reaction block, do not exist in work/), so it is patched in place
instead of running work/install_valorant.py."""
from pathlib import Path

root = Path(__file__).resolve().parents[1]
html = (root / "index.html").read_text()

# 1. audio provenance note (module -> page)
audio = (root / "work/audio_runtime.js").read_text()
note = next(l for l in audio.splitlines() if l.startswith("/* Asset (copyrighted, Riot Games): Bandit"))
anchor = "function gaWeapon(w,kind,id){const skin=gaSkin"
if note not in html:
    assert html.count(anchor) == 1
    html = html.replace(anchor, note + "\n" + anchor, 1)

# 2. lobby homescreen block (module -> page): replace the old comment + KAC.lobbyBg
ka = (root / "work/ka_content_runtime.js").read_text()
start = ka.index("/* Asset (copyrighted, Riot Games): the 57 lobby")
end = ka.index("try { KAC.lobbyBg(); }")
block = ka[start:end]
a = html.index("// ---------- lobby homescreen ----------")
b = html.index("try { KAC.lobbyBg(); }")
html = html[:a] + block + html[b:]

# 3. golden-gun viewmodel block + srGoldenSet hook (module -> page)
gr = (root / "work/game_rules_runtime.js").read_text()
gs = gr.index("// Golden Gun body:")
ge = gr.index("function srGoldenSet(on)")
gblock = gr[gs:ge]
if "var SRGOLD=" not in html:
    ha = html.index("function srGoldenSet(on)")
    html = html[:ha] + gblock + html[ha:]
old_set = next(l for l in html.splitlines() if l.startswith("function srGoldenSet(on)"))
new_set = next(l for l in gr.splitlines() if l.startswith("function srGoldenSet(on)"))
html = html.replace(old_set, new_set, 1)

(root / "index.html").write_text(html)
print("index.html patched:", len(html))
