#!/usr/bin/env node
// Checks for the in-game Ability Preview (AVP): the clip index, the clip files, the runtime block
// inside index.html, and that nothing of the preview loads before the player opens it.
// Run: node work/test_ability_preview.cjs
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); };
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const html = read('index.html');
const rt = read('work/ability_preview_runtime.js');

// 1. KITS ability names from index.html
const kits = {};
{
  const a = html.indexOf('const KITS = {');
  ok(a > 0, 'KITS table not found in index.html');
  const seg = html.slice(a, a + 40000);
  const re = /^\s{2}[\x27"]?([A-Za-z/]+)[\x27"]?:\s*\{\s*r:\s*"[^"]*",\s*n:\s*\[([^\]]*)\]/gm;
  let m;
  while ((m = re.exec(seg))) {
    const names = m[2].split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
    if (names.length === 4) kits[m[1]] = names;
  }
}
ok(Object.keys(kits).length >= 28, 'expected >= 28 agents in KITS, got ' + Object.keys(kits).length);

// 2. index.json
const idx = JSON.parse(read('assets/preview/index.json'));
ok(idx.v === 1, 'index.json v must be 1');
ok(typeof idx.dir === 'string' && idx.dir.endsWith('/'), 'index.json dir');
const KEYS = ['c', 'q', 'e', 'x'];
let nClips = 0, bytes = 0, big = 0, badFile = [];
const agents = Object.keys(idx.agents || {});
ok(agents.length === 30, 'expected 30 agents in index.json, got ' + agents.length);
for (const ag of agents) {
  const A = idx.agents[ag];
  ok(kits[ag], 'index agent not in KITS: ' + ag);
  for (const k of KEYS) {
    const c = A[k];
    if (!c || typeof c !== 'object') { fails.push('missing clip ' + ag + '.' + k); continue; }
    nClips++;
    ok(typeof c.name === 'string' && c.name.length > 0, 'clip name ' + ag + '.' + k);
    if (kits[ag]) {
      const want = kits[ag][KEYS.indexOf(k)];
      ok(c.name === want, `clip name mismatch ${ag}.${k}: index "${c.name}" vs KITS "${want}"`);
    }
    ok(typeof c.official === 'string' && c.official.length > 3, 'official title ' + ag + '.' + k);
    ok(typeof c.v === 'string' && /^[0-9a-f]{6,}$/.test(c.v), 'version hash ' + ag + '.' + k);
    ok(typeof c.file === 'string' && c.file.endsWith('/' + k + '.mp4'), 'file name ' + ag + '.' + k + ': ' + c.file);
    const p = path.join(ROOT, 'assets/preview', String(c.file || ''));
    if (!fs.existsSync(p)) { badFile.push(c.file); continue; }
    const st = fs.statSync(p);
    ok(st.size > 4000, 'clip too small ' + c.file + ' ' + st.size);
    ok(st.size === c.bytes, 'bytes mismatch ' + c.file + ' ' + st.size + ' vs ' + c.bytes);
    ok(st.size < 2 * 1024 * 1024, 'clip over 2 MiB ' + c.file + ' ' + st.size);
    if (st.size > 700 * 1024) big++;
    const fd = fs.openSync(p, 'r');
    const head = Buffer.alloc(12);
    fs.readSync(fd, head, 0, 12, 0);
    fs.closeSync(fd);
    ok(head.toString('latin1', 4, 8) === 'ftyp', 'not an mp4 (ftyp) ' + c.file);
    bytes += st.size;
  }
}
ok(badFile.length === 0, 'missing clip files: ' + badFile.slice(0, 6).join(', '));
ok(nClips === 120, 'expected 120 clips, got ' + nClips);
console.log(`index: ${agents.length} agents, ${nClips} clips, ${(bytes / 1048576).toFixed(1)} MiB, ${big} over 700 KiB`);

// 3. runtime block inside index.html equals the work file and sits inside the main IIFE
const M0 = '// ---- ABILITY PREVIEW', M1 = '// ---- END ABILITY PREVIEW ----';
const i0 = html.indexOf(M0), i1 = html.indexOf(M1);
ok(i0 > 0 && i1 > i0, 'AVP markers not found in index.html');
ok(html.indexOf(M0, i0 + 1) < 0, 'AVP block appears more than once in index.html');
if (i0 > 0 && i1 > i0) {
  const block = html.slice(html.lastIndexOf('\n', i0) + 1, html.indexOf('\n', i1) + 1);
  const norm = (s) => s.replace(/\r\n/g, '\n').trim();
  ok(norm(block) === norm(rt), 'index.html AVP block differs from work/ability_preview_runtime.js (run the sync step)');
  const mainStart = html.search(/(?:^|\n)\s*\(function \(\) \{\s*\n\s*const \$ = \(id\) => document\.getElementById/);
  ok(mainStart > 0 && i0 > mainStart, 'AVP block is not after the start of the main IIFE');
}

// 4. no clip is loaded before the player opens the preview
ok(!/src=["'][^"']*assets\/preview/i.test(html), 'a static src points at assets/preview');
ok(!/url\([^)]*assets\/preview/i.test(html), 'a CSS url() points at assets/preview');
const vidTag = (html.match(/<video[^>]*id="xAvpVid"[^>]*>/) || [''])[0];
ok(vidTag && !/\ssrc=/.test(vidTag), 'the preview <video> has no static src attribute');
ok(/muted/.test(vidTag) && /playsinline/.test(vidTag) && /loop/.test(vidTag), 'preview <video> must be muted loop playsinline');
ok(/avpBtn/.test(html) && rt.indexOf("#vsTop .vt-nav") >= 0, 'top-bar button anchor (#vsTop .vt-nav) missing from the runtime');
ok(/"vsTop"/.test(html) && /class="vt-nav"/.test(html), 'main menu top bar (#vsTop .vt-nav) missing in index.html');
ok(/body\.x-avp-open #vsTop/.test(rt), 'the preview must hide #vsTop while it is open');
ok(/MutationObserver/.test(rt) && /appendChild\(b\)/.test(rt), 'the top-bar button must be re-added when the bar changes');
// video src is removed when the preview stops or closes
const hide = (rt.match(/function hideClip\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/removeAttribute\("src"\)/.test(hide), 'hideClip must remove the video src');
ok(/hideClip\(\)/.test(rt.slice(rt.indexOf('function stopScene()'), rt.indexOf('function startDemo()'))), 'stopScene must call hideClip');
// the preview must not use SVG filters or full-screen post passes
const css = (rt.match(/<style>[\s\S]*?<\/style>/) || [''])[0] + (rt.match(/AVP_CSS = "[\s\S]*?";/) || [''])[0];
ok(!/filter\s*:/i.test(rt), 'AVP runtime must not use CSS filter');
ok(!/backdrop-filter|blur\(/i.test(rt), 'AVP runtime must not use backdrop-filter/blur');

// 5. AVP_POST / AVP_HP / AVP_LOOP keys must be valid agents and abilities
const tableKeys = (name) => {
  const a = rt.indexOf('var ' + name + ' = {');
  if (a < 0) return null;
  const b = rt.indexOf('};', a);
  const seg = rt.slice(a, b);
  const out = {};
  const re = /"([A-Za-z/]+)\|([cqex])":\s*(\[\[[^\n]*?\]\])/g;
  let m;
  while ((m = re.exec(seg))) out[m[1] + '|' + m[2]] = m[3];
  return out;
};
for (const t of ['AVP_POST', 'AVP_HP', 'AVP_LOOP']) {
  const T = tableKeys(t);
  ok(!!T, t + ' not found in runtime');
  if (!T) continue;
  for (const k of Object.keys(T)) {
    const [ag, key] = k.split('|');
    ok(!!kits[ag], t + ' has unknown agent: ' + k);
    ok(KEYS.indexOf(key) >= 0, t + ' has bad key: ' + k);
    if (t === 'AVP_POST') {
      let v; try { v = JSON.parse(T[k]); } catch (e) { v = null; }
      ok(Array.isArray(v), 'AVP_POST value not an array: ' + k);
      if (Array.isArray(v)) for (const e of v) ok(Array.isArray(e) && typeof e[0] === 'number' && /^Key[CQEX]$/.test(e[1]), 'AVP_POST bad entry in ' + k + ': ' + JSON.stringify(e));
    } else if (t === 'AVP_HP') ok(Number.isFinite(+T[k]), 'AVP_HP not numeric: ' + k);
    else ok(+T[k] > 2 && +T[k] < 20, 'AVP_LOOP bad value: ' + k);
  }
}
const postN = Object.keys(tableKeys('AVP_POST') || {}).length;
console.log(`runtime: ${rt.length} bytes, ${postN} post-cast entries`);

// 6. every inline <script> in index.html parses
{
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let m, n = 0;
  while ((m = re.exec(html))) {
    n++;
    try { new Function(m[1]); } catch (e) { fails.push(`inline script #${n} does not parse: ${e.message}`); }
  }
  console.log(`inline scripts parsed: ${n}`);
  ok(n > 0, 'no inline scripts found');
}

// 7. small preview map (models/valorant/maps/preview): Ascent around one enclosed spot, loaded by the preview only
{
  const dir = path.join(ROOT, 'models/valorant/maps/preview');
  const need = ['scene.gltf', 'geometry.bin', 'collision.bin', 'navigation.json', 'map.json', 'plants.json'];
  ok(fs.existsSync(dir), 'preview map folder missing: models/valorant/maps/preview');
  if (fs.existsSync(dir)) {
    let total = 0;
    for (const f of need) { const p = path.join(dir, f); ok(fs.existsSync(p), 'preview map missing ' + f); if (fs.existsSync(p)) total += fs.statSync(p).size; }
    const gl = JSON.parse(fs.readFileSync(path.join(dir, 'scene.gltf'), 'utf8'));
    ok(Array.isArray(gl.materials) && gl.materials.length > 0 && gl.materials.length <= 100, 'preview scene.gltf must keep only a small material set (<= 100), got ' + (gl.materials || []).length);
    ok(Array.isArray(gl.images) && gl.images.length > 0 && gl.images.length <= 100, 'preview scene.gltf must keep only the local textures (<= 100), got ' + (gl.images || []).length);
    for (const im of gl.images || []) {
      const u = String(im.uri || '');
      ok(/^textures\/[0-9a-f]+\.(png|jpg)$/i.test(u), 'preview image uri must be a local texture file: ' + u);
      const p = path.join(dir, u);
      if (!fs.existsSync(p)) fails.push('preview texture missing: ' + u); else total += fs.statSync(p).size;
    }
    for (const b of gl.buffers || []) {
      const u = String(b.uri || '');
      ok(/^[A-Za-z0-9_.-]+$/.test(u), 'preview buffer uri must be local: ' + u);
      const p = path.join(dir, u);
      if (!fs.existsSync(p)) fails.push('preview buffer missing: ' + u);
    }
    const cb = fs.readFileSync(path.join(dir, 'collision.bin'));
    const nv = cb.readUInt32LE(0), ni = cb.readUInt32LE(4); // header: vertex count, index count
    ok(nv > 100 && ni > 100, 'preview collision.bin header looks empty: ' + nv + ' verts, ' + ni + ' indices');
    ok(ni % 3 === 0 && cb.length === 8 + nv * 12 + ni * 4, 'preview collision.bin size does not match its header');
    ok(cb.length < 3 * 1024 * 1024, 'preview collision.bin too big: ' + cb.length);
    const nav = JSON.parse(fs.readFileSync(path.join(dir, 'navigation.json'), 'utf8'));
    const nodes = Array.isArray(nav) ? nav : (nav.nodes || nav.points || []);
    ok(nodes.length > 10 && nodes.length < 2000, 'preview navigation.json node count out of range: ' + nodes.length);
    const map = JSON.parse(fs.readFileSync(path.join(dir, 'map.json'), 'utf8'));
    ok(map && typeof map === 'object', 'preview map.json unreadable');
    ok(total < 9 * 1024 * 1024, 'preview map folder should stay under 9 MiB, got ' + (total / 1048576).toFixed(2) + ' MiB');
    console.log(`preview map: ${gl.materials.length} materials, ${gl.images.length} textures, ${(total / 1048576).toFixed(2)} MiB, ${nodes.length} nav nodes`);
  }
  ok(/var AVP_MAP = "preview";/.test(rt), 'runtime must point AVP_MAP at the preview map');
  ok(/window\.xMatchLoad = null;/.test(rt), 'runtime must hand off the match loading gate (xMatchLoad) while the demo starts');
  ok(/FV\.pick = AVP_MAP/.test(rt), 'runtime must select the preview map through FV.pick');
}

if (fails.length) {
  console.error('FAIL (' + fails.length + ')');
  for (const f of fails.slice(0, 30)) console.error('  - ' + f);
  process.exit(1);
}
console.log('PASS ability preview');
