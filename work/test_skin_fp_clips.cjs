// Every first-person clip a skin descriptor asks for must exist in the pack it names. A declared-but-missing clip is
// worse than a missing entry: xvFPPlay finds the entry, stops both mixers and then has no clip to start, so the rig
// freezes mid-reload instead of ignoring the call. Two such descriptors shipped (BlastX melee 'Attack 5' pointed at a
// pack without it; the Silkleaf fan declared 'Attack 3' twice so 'Attack 4' could never be requested).
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const root = path.join(__dirname, '..'), dir = path.join(root, 'models/valorant/skins'), animsDir = path.join(root, 'models/valorant/animations');
const cache = new Map();
function clips(pack) {
  if (cache.has(pack)) return cache.get(pack);
  let names = null; const p = path.join(animsDir, pack + '.glb');
  try { const b = fs.readFileSync(p), len = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + len).toString('utf8')); names = (j.animations || []).map((a) => a.name); } catch (e) {}
  cache.set(pack, names); return names;
}
const bad = [], dupes = [], packs = new Set();
let entries = 0, checked = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), fp = d.fp || {};
  const list = ((fp.WEAPONS_ANIMS_JSON || {}).Animations) || [], seen = new Map();
  for (const a of list) {
    const t = a.Translatable, n = a.Name, src = a.File;
    if (!t || !n) continue;
    entries++;
    if (seen.has(t) && seen.get(t) !== n) dupes.push(f + ': ' + t + ' -> ' + seen.get(t) + ' / ' + n);
    seen.set(t, n);
    if (!src) continue; // internal entries play from the weapon glb itself
    checked++; packs.add(src);
    const names = clips(src);
    if (!names) bad.push(f + ': ' + t + ' -> ' + src + ' (no pack)');
    else if (!names.includes(n)) bad.push(f + ': ' + t + ' -> ' + n + ' missing from ' + src);
  }
}
assert.equal(bad.length, 0, 'clips declared but not packaged:\n  ' + bad.join('\n  '));
assert.equal(dupes.length, 0, 'Translatable overridden inside one descriptor:\n  ' + dupes.join('\n  '));
// the two repairs this test was written for
const blastx = JSON.parse(fs.readFileSync(path.join(dir, 'blastx-melee.95d98780b999.json'), 'utf8'));
const a5 = blastx.fp.WEAPONS_ANIMS_JSON.Animations.find((a) => a.Translatable === 'Attack 5');
assert.equal(a5.File, 'FP_Melee', 'BlastX melee fifth swing plays the stock Attack5 it has');
assert.ok(clips('FP_Melee').includes(a5.Name), 'stock pack carries ' + a5.Name);
const fan = JSON.parse(fs.readFileSync(path.join(dir, 'silkleaf-melee.9a28d00e73da.json'), 'utf8'));
const fanEnts = fan.fp.WEAPONS_ANIMS_JSON.Animations;
assert.ok(fanEnts.some((a) => a.Translatable === 'Attack 4' && a.Name === 'FP_Core_Melee_S0_Fan_Attack4'), 'fan Attack 4 is reachable');
// a custom reload is what the skin layer is for: Prime ships its own, every other Vandal skin falls back to the stock one
const custom = [];
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), fp = d.fp || {};
  for (const a of ((fp.WEAPONS_ANIMS_JSON || {}).Animations) || []) if (a.Translatable === 'Reload' && a.Name && !/_S0_/.test(a.Name) && !/ReloadEmpty$/.test(a.Name)) custom.push(f + ' -> ' + a.Name);
}
assert.ok(custom.length >= 5, 'custom reloads still wired: ' + JSON.stringify(custom));
console.log('Skin FP clips: ' + entries + ' declared entries (' + checked + ' external) across ' + packs.size + ' packs, 0 missing, 0 duplicate Translatables; custom reloads: ' + custom.length);
