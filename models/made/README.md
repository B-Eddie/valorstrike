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
| Cascade | Harbor | C | models/made/harbor/cascade/cascade.glb | 3788 | built, awaiting review |
| Cove | Harbor | Q | models/made/harbor/cove/cove.glb | 6504 | built, awaiting review |
| High Tide | Harbor | E | models/made/harbor/high-tide/high-tide.glb | 4664 | built, awaiting review |
| Reckoning | Harbor | X | models/made/harbor/reckoning/reckoning.glb | 6108 | built, awaiting review |
| Special Delivery | Tejo | Q | models/made/tejo/special-delivery/special-delivery.glb | 1561 | built, awaiting review |
| Guided Salvo | Tejo | E | models/made/tejo/guided-salvo/guided-salvo.glb | 2280 | built, awaiting review |
| Armageddon | Tejo | X | models/made/tejo/armageddon/armageddon.glb | 2488 | built, awaiting review |
| Guiding Light | Skye | E | models/made/skye/guiding_light/guiding_light.glb | 5672 | built, awaiting review |
| Seekers | Skye | X | models/made/skye/seekers/seekers.glb | 5706 | built, awaiting review |
| Gravity Well | Astra | C | models/made/astra/gravity_well/gravity_well.glb | 9544 | built, awaiting review |
| Nova Pulse | Astra | Q | models/made/astra/nova_pulse/nova_pulse.glb | 9532 | built, awaiting review |
| Nebula | Astra | E | models/made/astra/nebula/nebula.glb | 9560 | built, awaiting review |
| Cosmic Divide | Astra | X | models/made/astra/cosmic_divide/cosmic_divide.glb | 5808 | built, awaiting review |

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

## Rebuilding the Harbor and Tejo models

`models/made/_build/` has their sources too: `models_ht.js` (the seven builders), `build_ht.html`, `run_ht.cjs`
(headless Chromium export), `mkviewers_ht.cjs` (writes the seven `viewer.html` files from `viewer_template.html`)
and `previews_ht.cjs` (screenshots the previews). Same tools as above (`npm i three@0.170.0 playwright`), a static
server on 127.0.0.1:8792 for the repo root and one on 127.0.0.1:8791 that serves the `_build` dir as `/build` and
`node_modules` as `/node_modules`. All seven GLBs were parsed back with `THREE.GLTFLoader` in their viewers (tris and
size printed in each preview caption) and with a plain GLB chunk check.

## Rebuilding the Skye and Astra models

`models/made/_build/` has their sources too: `models_sa.js` (the six builders), `build_sa.html`, `run_sa.cjs`
(headless Chromium export), `serve_sa.cjs` (serves the repo root on 127.0.0.1:8792 and `_build` + `node_modules`
on 127.0.0.1:8791), `mkviewers_sa.cjs` (writes the six `viewer.html` files from `viewer_template.html`) and
`previews_sa.cjs` (screenshots the previews, optional `agent/ability` args). Same tools as above
(`npm i three@0.170.0 playwright`). In this cloud VM Chromium also needed `LD_LIBRARY_PATH` for the extracted
Chromium libs and `FONTCONFIG_FILE` for a fontconfig file with a font dir, otherwise it crashed on first paint.
All six GLBs were parsed back with `GLTFLoader` in their viewers and with a plain GLB chunk check.
