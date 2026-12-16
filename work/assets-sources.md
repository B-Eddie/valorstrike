# Asset sources and licenses (original Valorstrike cosmetics pass)

Every asset added in this pass is original work generated in this repo. No external art, audio, fonts or
models were downloaded, and no existing Riot Games model or texture was changed. License for all new items:
**CC0 1.0 Universal (public domain dedication)** — credit "ValorStrike original studio asset" is welcome but
not required.

## 1. Weapon finish lines (`iondrift`, `emberforge`, `velvetnoir`)

| Item | Source | License |
| --- | --- | --- |
| Line definitions (names, tiers, palettes, variants, pattern ids, per-weapon entries) | `work/vs_original_skins.json`, written by hand for this repo; merged into `server/src/skins.json` by `work/add_original_skins.cjs` | CC0 |
| Pattern maps + emissive maps (128 px canvas, procedural): `hex` ion grid, `ember` mottled forge cells, `deco` art-deco fan lines | Drawn at runtime by `xskFinPx` / `xskFinTex` in `work/skins_runtime.js` (inlined into `index.html`) | CC0 |
| Model geometry | Reuses each weapon's existing factory model (no new mesh, no GLB, no download) | existing repo assets, untouched |

Consumers: offline Store and Collection (`xskStoreHTML`, `xskWpnHTML`, `xskPvTpl`, `xskApply`), first-person
rig (`xvFPLoad` wrapper), third-person models and bot guns (`xskApply` finish branch), online room sync
(`server/src/skins.js` reads `server/src/skins.json`; `server/test-skins.js` checks relay).

Re-import safe: `work/import_valorant_skins.py` now keeps every collection with `origin: "original"` when it
rebuilds `server/src/skins.json`.

## 2. Sprays (`crown`, `comet`, `volt`)

| Item | Source | License |
| --- | --- | --- |
| Vector art (gold crown badge; comet with tail + stars; lightning bolt in a hexagon) | Hand-written 128 px canvas drawing code in `xSpDraw`, `index.html` (`XSP` list) | CC0 |
| Server allow-list | `SPRAY_DESIGNS` in `server/src/simulation.js` (8 entries) | CC0 |

## 3. Visual effect sprites

| File | Size | Source | License |
| --- | --- | --- | --- |
| `assets/fx/duelist/vs_spark.png` | 64x64, 2.1 KB | `work/gen_vs_fx_sprites.cjs` (pure math rasteriser, no input files) | CC0 |
| `assets/fx/duelist/vs_ring.png` | 128x128, 8.1 KB | same script | CC0 |
| `assets/fx/duelist/vs_rune.png` | 128x128, 9.9 KB | same script | CC0 |

License: CC0. Total 20 KB. Registered in `dfxTDEF` (`vs_spark`, `vs_ring`, `vs_rune`) and loaded through the
existing `dfxTexGet` cache / `dfxLayer` / `dfxCard` pooled particle helpers. Used by the ability polish pass in
`index.html`: `omxParanoiaBolt` (rune halo + rune/spark embers), `asxGravityWell` (orbiting ring + rune cards +
shock ring), `neoxRelayBolt` (white-hot orb core + detonation shock ring + spark shards), `yoxFakeoutPop`
(shock ring + spark burst), `isoxDoubleTap` (rune ring + drifting runes).

## 4. Tooling and tests (code, not shipped to players)

`work/gen_vs_fx_sprites.cjs`, `work/add_original_skins.cjs`, `work/vs_skins_inject.cjs`,
`work/test_vs_cosmetics.cjs` — original code in this repo, CC0.

## Existing assets

Everything already in the repository (Riot Games weapon models / animation exports, `assets/fx/**`, audio,
fonts, maps) is unchanged and keeps its prior source notes in this repo and in `assets/skins/sources.json`.
