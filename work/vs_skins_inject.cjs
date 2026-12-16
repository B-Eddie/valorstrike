// Copies work/skins_runtime.js (with server/src/skins.json inlined) into index.html's WEAPON SKINS block, exactly as
// work/install_valorant.py does, without regenerating the rest of index.html. Use after editing skins_runtime.js or skins.json.
// Run: node work/vs_skins_inject.cjs
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), hp = path.join(root, 'index.html');
const html = fs.readFileSync(hp, 'utf8');
const a = '// ---- WEAPON SKINS ----', b = '// ---- END WEAPON SKINS ----';
const i = html.indexOf(a), j = html.indexOf(b); if (i < 0 || j < 0 || j < i) throw Error('WEAPON SKINS markers not found');
const cat = fs.readFileSync(path.join(root, 'server', 'src', 'skins.json'), 'utf8').trim();
const src = fs.readFileSync(path.join(__dirname, 'skins_runtime.js'), 'utf8').replace('/*SKINS_JSON*/null', () => cat).replace(/\n+$/, '');
fs.writeFileSync(hp, html.slice(0, i) + src + html.slice(j + b.length));
console.log('index.html skins block refreshed (' + src.length + ' chars)');
