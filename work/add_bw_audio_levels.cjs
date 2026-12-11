#!/usr/bin/env node
// Add the Bandit / Warden level + trim rows to audio/levels.json and the page's inline GA_LEVELS table.
// Reuses audio_asset_audit.analyse and audio_levels_build's role/target math for just the new clips.
'use strict';
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const { analyse } = require('./audio_asset_audit.cjs');
const { role, TARGET } = require('./audio_levels_build.cjs');

const man = JSON.parse(fs.readFileSync(path.join(root, 'audio/manifest.json'), 'utf8'));
const keys = ['Bandit', 'Warden'].flatMap((w) => ['fire', 'reload', 'equip'].map((k) => `standard/${w}/${k}`));
const rows = keys.map((k) => analyse(k, man.files[k]));
const levelPath = path.join(root, 'audio/levels.json');
const levels = JSON.parse(fs.readFileSync(levelPath, 'utf8'));
for (const r of rows) {
  const f = man.files[r.key], ro = role(r.key), T = TARGET[ro === 'equip' ? 'foley' : ro];
  let g = T == null ? 0 : T - r.lufsM;
  g = g > 0 ? Math.min(g, 18, Math.max(0, 1 - r.peakDb)) : Math.max(g, -12);
  const trim = new Set(['fire', 'knife', 'step', 'impact', 'ui', 'voice', 'death', 'ability', 'feedback', 'kill', 'event', 'equip']);
  const o = trim.has(ro) && r.leadMs > 5 ? Math.min((r.leadMs - 3) / 1000, Math.max(0, f.duration - 0.05)) : 0;
  levels.files[r.key] = { sha256: f.sha256, role: ro, lufs: r.lufsM, peak: r.peakDb, g: +g.toFixed(1), o: +o.toFixed(3) };
  console.log(r.key, 'g', +g.toFixed(1), 'o', +o.toFixed(3));
}
fs.writeFileSync(levelPath, JSON.stringify(levels, null, 1) + '\n');

// index.html carries {key:[gain,trim]} as a compact table (install_valorant.py's GA_LEVELS line).
const htmlPath = path.join(root, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
const start = html.indexOf('var GA_LEVELS=');
if (start < 0) throw Error('GA_LEVELS not found in index.html');
const jsonStart = start + 'var GA_LEVELS='.length;
const end = html.indexOf('};', jsonStart);
const table = JSON.parse(html.slice(jsonStart, end + 1));
for (const r of rows) table[r.key] = [levels.files[r.key].g, levels.files[r.key].o];
html = html.slice(0, jsonStart) + JSON.stringify(table) + html.slice(end + 1);
fs.writeFileSync(htmlPath, html);
console.log('levels.json', Object.keys(levels.files).length, 'page GA_LEVELS', Object.keys(table).length);
