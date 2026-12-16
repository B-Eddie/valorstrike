// Merges the original Valorstrike finish collections (work/vs_original_skins.json) into server/src/skins.json.
// Idempotent: existing entries with origin 'original' (or the same id) are replaced, authentic collections stay untouched.
// Run: node work/add_original_skins.cjs   (then node work/vs_skins_inject.cjs to refresh index.html)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), file = path.join(root, 'server', 'src', 'skins.json');
const cat = JSON.parse(fs.readFileSync(file, 'utf8')), orig = JSON.parse(fs.readFileSync(path.join(__dirname, 'vs_original_skins.json'), 'utf8'));
const ids = new Set(orig.map((c) => c.id));
// keep Standard first (xskSw / store helpers assume collections[0] is standard)
const std = cat.collections.find((c) => c.id === 'standard');
cat.collections = (std ? [std] : []).concat(cat.collections.filter((c) => c !== std && c.origin !== 'original' && !ids.has(c.id)), orig);
const note = 'Original Riot Games weapon models, textures and native animation exports downloaded from Kingdom Archives, plus original Valorstrike finish collections (origin: original, procedural finish in work/skins_runtime.js; no external model). Local, on-demand assets. Fan project, not endorsed by Riot Games.';
cat.note = note;
fs.writeFileSync(file, JSON.stringify(cat, null, 1) + '\n');
console.log('skins.json:', cat.collections.length, 'collections;', cat.collections.map((c) => c.id).join(', '));
