"""Add Bandit and Warden fire / reload / equip cuts to audio/manifest.json.

The two weapons were added after the original audio import (audio/manifest.json
had 19 weapons), so the runtime fell back to the procedural SFX synth. Their
only public previews are collection skins (Rogue Bandit, Prime Warden); the
standard rows have no streamedVideo. Cuts are measured from those previews:
Bandit reload starts ~5.0 s, Warden ~11.4 s, each cut to the game reload time.
Existing clips are not rebuilt.
"""
from pathlib import Path
import importlib.util, json

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("ga", ROOT / "work/import_game_audio.py")
ga = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ga)

CUTS = {"Bandit": (5.1, 1.5), "Warden": (12.5, 2.5)}
weapons = {}
for w, (at, dur) in CUTS.items():
    skin = ga.row(w)  # first skin row that carries a streamed preview
    url = skin["levels"][0]["streamedVideo"]
    if not url:
        raise SystemExit(w + ": no streamedVideo preview")
    p = ga.fetch(url)
    fire = ga.first_shot(p)
    weapons[w] = {
        "fire": ga.clip("standard/" + w + "/fire", p, url, fire, 0.32),
        "reload": ga.clip("standard/" + w + "/reload", p, url, at, dur),
        "equip": ga.clip("standard/" + w + "/equip", p, url, 0.1, 0.55),
    }
    print(w, skin["displayName"], url, "fire at %.2fs" % fire, flush=True)

path = ROOT / "audio/manifest.json"
manifest = json.loads(path.read_text())
manifest["weapons"].update(weapons)
manifest["files"].update(ga.FILES)
path.write_text(json.dumps(manifest, indent=1) + "\n")
print("weapons:", len(manifest["weapons"]), "clips:", len(manifest["files"]), flush=True)
