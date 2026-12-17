// HUD ability icons: all 30 agents draw their own real VALORANT glyph in each C/Q/E/X slot.
// Art source: Riot/Valorant public ability display icons (valorant-api.com displayIcon per ability),
// traced to 24x24 even-odd SVG paths in ABI_ICO. The HUD, touch rail, agent select and spectate bar all
// call abIco(). Chamber's Headhunter Q keeps its ammo count inside the reticle badge and the X ult
// charge pips are diamonds above the bar.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert(i >= 0 && j > i, 'missing ' + a + ' .. ' + b); return s.slice(i, j); };

const kits = vm.runInNewContext(cut(html, 'const KITS = {', '// Valorant kit data verified') + '\nKITS');
const lib = vm.runInNewContext(cut(html, 'const ABI_SVG = {', 'function xTbIco()') + '\n({ ABI_SVG, ABI_M, ABI_ICO, abIco })');
const agents = Object.keys(kits).sort();
assert.equal(agents.length, 30, '30 agents in KITS');
assert.equal(Object.keys(lib.ABI_ICO).length, 30, 'ABI_ICO covers every agent');

const oldTypes = new Set(Object.values(lib.ABI_SVG));
const seen = new Map(), all = [];
for (const a of agents) {
  const g = lib.ABI_ICO[a];
  assert(Array.isArray(g) && g.length === 4, a + ': four C/Q/E/X glyphs');
  const own = new Set();
  for (let i = 0; i < 4; i++) {
    const p = g[i], slot = a + '.' + 'CQEX'[i];
    assert.equal(typeof p, 'string', slot + ': path string');
    assert(/^M[MLCZ0-9 .-]+$/.test(p), slot + ': clean SVG path data only (no text, emoji or markup)');
    assert(p.length >= 400, slot + ': real detailed glyph, not a placeholder (' + p.length + ' chars)');
    assert(!oldTypes.has(p) && !/opacity=|<text|<image/.test(p), slot + ': not an old type placeholder');
    assert(!own.has(p), slot + ': distinct from the agent\'s other slots');
    own.add(p);
    assert(!seen.has(p), slot + ': distinct glyph (also used by ' + seen.get(p) + ')');
    seen.set(p, slot);
    const svg = lib.abIco(a, i);
    assert(/^<svg class="x-aic" viewBox="0 0 24 24" fill="#fff" fill-rule="evenodd" stroke="none" aria-hidden="true"><path d="/.test(svg), slot + ': abIco draws a white filled even-odd SVG');
    assert(svg.includes('<path d="' + p + '"/>'), slot + ': abIco uses the agent slot path');
    all.push(svg);
  }
}
assert.equal(new Set(all).size, 120, '120 distinct rendered HUD icons');

// Wired into every HUD surface: ability bar slots, touch rail, agent select, spectate bar.
assert(/<div class="hud x-ab" id="xAb"[\s\S]*?<div class="x-as" id="jC">[\s\S]*?id="jQ"[\s\S]*?id="jE"[\s\S]*?id="jX"/.test(html), 'HUD ability slots jC/jQ/jE/jX exist');
assert(/function xAbIcons\(\)[\s\S]*?ab\.dataset\.ag = a;[\s\S]*?d\.innerHTML = abIco\(a, i\)/.test(html), 'HUD ability bar draws abIco() and tags the shown agent');
assert(/function xTbIco\(\)[\s\S]*?b\.innerHTML = abIco\(a, i\)/.test(html), 'touch rail draws abIco()');
assert(/KITS\[a\]\.n\.map\(\(n, i\) => `<li title="\$\{n\}"><b>\$\{"CQEX"\[i\]\}<\/b>\$\{abIco\(a, i\)\}/.test(html), 'agent select draws abIco()');
assert(/function xsphKit\(a\)[\s\S]*?ab\.dataset\.ag = ag;[\s\S]*?d\.innerHTML = abIco\(ag, i\)/.test(html), 'spectate bar draws abIco() and tags the spectated agent');
assert(/#xT \.tb svg\.x-aic\{fill:currentColor;stroke:none\}/.test(html), 'touch buttons render the filled glyphs');

// Chamber: Q ammo count is inside the outlined Headhunter badge; X pips are diamonds above the bar.
const bcSl = vm.runInNewContext(cut(html, 'function bcSl(u) {', '// ---- Cypher kit') + '\nbcSl', {
  J: { pick: 'Chamber', c: 1, q: 7, cd: { c: 0, q: 0, e: 0, x: 0 }, ult: 3 },
  BC: { tm: [], eq: 'hp', cd: 0, an: null, td: 0 }, XHH: { rate: 3.5 },
});
assert.equal(bcSl(8)[1][2], '7', 'Chamber Q HUD text is the ammo count only while holding Headhunter');
assert.equal(bcSl(8)[1][3], 0, 'Headhunter shot cooldown progress stays wired');
assert(/#game \.x-ab\[data-ag="Chamber"\] #jQ em\{[^}]*left:50%[^}]*transform:translateX\(-50%\)[^}]*height:31px[^}]*font-family:var\(--hf\)[^}]*line-height:31px/.test(html), 'Chamber Q ammo count centred inside the 30 px badge');
assert(/@media \(max-width:820px\)\{\s*#game \.x-ab\[data-ag="Chamber"\] #jQ em\{[^}]*height:22px[^}]*line-height:22px/.test(html), 'Chamber Q ammo count centred inside the compact 22 px badge');
assert(/#game \.x-ab #jX \.x-pip\{border-radius:0!important\}/.test(html), 'ult pips are square diamonds, not rounded to circles');
assert(/#game \.x-ab #jX \.x-pip\{transform:rotate\(45deg\)\}/.test(html), 'ult pips stay rotated 45 degrees');
assert(/p\.id = "xPips"[\s\S]*?class="x-pip/.test(html), 'HUD builds the diamond pips row in #jX');

console.log('HUD ability icons: 30 agents x C/Q/E/X = 120 distinct real VALORANT SVG glyphs wired into ability bar, touch rail, agent select and spectate; Chamber Q ammo inside badge, X diamond pips above bar');
