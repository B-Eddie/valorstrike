# Made ability models

Hand-built GLB models for VALORANT abilities that have no Kingdom Archives model yet.
Each folder holds `<ability>.glb`, a `viewer.html` (three.js, dark background), `preview.png` (real VALORANT reference beside the model) and `refs/` (the reference images and showcase frames used). See each `notes.md` for what still looks off.
Nothing here is wired into the game yet.

| Ability | Agent | Key | File | Tris | Status |
|---|---|---|---|---|---|
| Barrier Orb | Sage | C | models/made/sage/barrier_orb/barrier_orb.glb | 674 | built, awaiting review |
| Slow Orb | Sage | Q | models/made/sage/slow_orb/slow_orb.glb | 2476 | built, awaiting review |
| Healing Orb | Sage | E | models/made/sage/healing_orb/healing_orb.glb | 2768 | built, awaiting review |
| Resurrection | Sage | X | models/made/sage/resurrection/resurrection.glb | 3992 | built, awaiting review |
| Fakeout | Yoru | C | models/made/yoru/fakeout/fakeout.glb | 2036 | built, awaiting review |
| Blindside | Yoru | Q | models/made/yoru/blindside/blindside.glb | 2464 | built, awaiting review |
| Gatecrash | Yoru | E | models/made/yoru/gatecrash/gatecrash.glb | 4558 | built, awaiting review |
| Leer | Reyna | C | models/made/reyna/leer/leer.glb | 3714 | built, awaiting review |
| Devour | Reyna | Q | models/made/reyna/devour/devour.glb | 2620 | built, awaiting review |
| Dismiss | Reyna | E | models/made/reyna/dismiss/dismiss.glb | 2388 | built, awaiting review |
| Empress | Reyna | X | models/made/reyna/empress/empress.glb | 8240 | built, awaiting review |
| FRAG/ment | KAY/O | C | models/made/kayo/frag-ment/frag-ment.glb | 764 | built, awaiting review |
| NULL/cmd | KAY/O | X | models/made/kayo/null-cmd/null-cmd.glb | 5234 | built, awaiting review |

## Viewers

The Reyna and KAY/O viewers use the repo's own `vendor/three/three.min.js` + `vendor/three/GLTFLoader.js` (three r170).
Open them through a local static server from the repo root (for example `python3 -m http.server 8080`, then
`http://localhost:8080/models/made/reyna/leer/viewer.html`). `file://` does not work because the browser blocks
`fetch` of the GLB. Drag to turn, wheel to zoom; the model auto-spins. Add `?ref=refs/wiki_Leer_Image.png` (and
`&ref2=refs/showcase_t2.05s.jpg`) to show reference images beside the model, as in `preview.png`.

## Rebuilding the Reyna and KAY/O models

`models/made/_build/` has the sources: `models.js` (all six builders, three.js r170, colours via vertex colours and
canvas textures, unlit materials for glow), `build.html` (runs `GLTFExporter`), `run.cjs` (headless Chromium export),
`viewer_template.html` + `mkviewers.cjs` (writes the six `viewer.html` files) and `previews.cjs` (screenshots the
previews). They need `npm i three@0.170.0 playwright` and a static server; see the header comments in those files.
All six GLBs were parsed back with `THREE.GLTFLoader` in the viewers and with a plain GLB chunk check.
