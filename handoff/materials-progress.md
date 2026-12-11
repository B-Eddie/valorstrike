# Blend-layer materials: progress (8 Dec 2026, 00:08)

Nothing is committed yet. All the work is uncommitted in the working tree. Backups are in ~/valorstrike-wip/bak-blend/.

## What the source has
- Haven.blend and the other maps use node group BaseEnv_Blend_MAT_V4: layers A and B, blended by the HeightLerp subgroup.
- The blend is driven by the vertex-colour alpha (COL0.a) and a height mask in A's alpha (or B's alpha).
- Layer B comes in three forms:
  - Blend To Flat: a flat Layer B Tint colour. This is most of Haven: plaster walls and sand floors.
  - Blend Tint Only: A re-tinted.
  - A real Diffuse B texture: grass, frost, plaster, adobe. Most of these are on the other maps.
- Unpainted vertices (alpha 1) show layer B.
- The exporter kept only Diffuse A and dropped both Layer A Tint and Layer B Tint. That is why the walls showed white brick.

## Done (uncommitted)
- **work/bake_blend_layers.py** (bpy venv at ~/valorstrike-wip/bpyenv):
  - Writes the phase into the spare `_AO.a` channel.
  - Adds `materials[].extras.vsBlend`.
  - For texture B, saves the PNG and adds an emissiveTexture slot.
  - No re-export. Vertex matching is 100 % on all maps.
- **Baked:** all 11 maps, plus build_packed_geometry for each. scene.gltf diffs were checked: they contain only my extras, images and emissiveTexture.
- **Runtime edits** in work/native_maps_runtime.js and mirrored in index.html:
  - NM_BLEND, nmBlendPrep, nmBlendCode, a palette texture nmPalB, and an array-shader variant per material that draws a blend entry. Blend entries are flagged by layer +.125.
  - Ground shader blend, plus texture B as an extra array layer appended at the end of the array (chunk plan and PVS stay valid).
  - LOW uses the dominant-layer colour.
  - `?noblend` restores the old look.
- **Replay for commit:** `zsh ~/valorstrike-wip/bak-blend/replay_all.sh <copy of HEAD file>` turns HEAD into my edits only. It is verified identical for the runtime. patch_blend10.cjs (`?noblendtex` flag) is written but NOT applied.
- **Tests:** all node test_map_* and test_native_* tests pass. The exceptions also fail on the original runtime: opt_release, skirt, native_crouch, map_select.
- **GPU A/B** (map_cost_compare, alternating):
  - Haven, icebox: no measurable cost.
  - Fracture: about +0.5 ms.
  - Abyss: +1.0 to +1.4 ms, after the textured-B change. Over budget.

## Next
1. Apply patch_blend10, then A/B abyss with `?noblendtex` against the default to find out whether texture B is the cost.
2. If it is: gate texture B to HIGH only, or leave it off. Then re-bake with `--notex` to avoid the PNG download, or keep the PNGs.
3. Commit:
   - Stage the map files, the new PNGs, bake_blend_layers.py, bake_vertex_ao.cjs and the runtime.
   - For index.html: HEAD plus replay_all.sh, then hash-object / update-index.
   - Refresh VSV on that copy and on the working index.html.
   - Run test_asset_versions and parse-check the committed index.html.
4. Not done: 'Scale Diffuse B UVs' (fracture canyon ×8, abyss ×0.5); B normal maps.
