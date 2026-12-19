#!/usr/bin/env node
// Checks that work/install_valorant.py does not drop index.html-side code.
// It runs the installer on a copy of the current index.html (in a temp sandbox made of symlinks, so the
// repo is not touched) and compares the output with the original.
//   - Allowed differences: the asset version table line (var VSV=...) and ?v=<hash> suffixes.
//   - Everything else must be byte-identical: no dropped function, block, line or feature.
//   - Every index-only name in work/install_index_guard.json must still be in the output.
//   - If a managed runtime file loses an index-only name, the installer must restore index.html and exit with an error.
// Run: node work/test_install_index_clean.cjs
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');

const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); };
const log = (msg) => console.log(msg);

// Sandbox: temp root whose top-level entries are symlinks to the repo, except index.html (a copy) and work/
// (a real directory that holds a copy of install_valorant.py and symlinks to the other work files). overrides
// maps a work file name to its full replacement text (a real file instead of a symlink).
function sandbox(overrides = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-install-'));
  for (const e of fs.readdirSync(ROOT)) {
    if (e === 'index.html' || e === 'work' || e === 'node_modules') continue;
    fs.symlinkSync(path.join(ROOT, e), path.join(tmp, e));
  }
  fs.mkdirSync(path.join(tmp, 'work'));
  for (const e of fs.readdirSync(path.join(ROOT, 'work'))) {
    if (e === 'install_valorant.py') { fs.copyFileSync(path.join(ROOT, 'work', e), path.join(tmp, 'work', e)); continue; }
    if (Object.prototype.hasOwnProperty.call(overrides, e)) { fs.writeFileSync(path.join(tmp, 'work', e), overrides[e]); continue; }
    fs.symlinkSync(path.join(ROOT, 'work', e), path.join(tmp, 'work', e));
  }
  fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(tmp, 'index.html'));
  return tmp;
}

function runInstall(tmp) {
  return cp.spawnSync('python3', [path.join(tmp, 'work', 'install_valorant.py')], { cwd: tmp, encoding: 'utf8' });
}

function flatten(obj, pre, out) {
  for (const k of Object.keys(obj)) {
    const p = pre ? pre + '/' + k : k;
    if (obj[k] && typeof obj[k] === 'object') flatten(obj[k], p, out); else out[p] = obj[k];
  }
  return out;
}

const orig = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const names = JSON.parse(fs.readFileSync(path.join(ROOT, 'work', 'install_index_guard.json'), 'utf8')).names;
ok(Array.isArray(names) && names.length >= 10, 'guard name list is missing or too small');
ok(names.includes('xAbaFx') && names.includes('kadSdrone') && names.includes('xAvp'), 'guard list must include xAbaFx, kadSdrone and the Ability Preview entry points');

// ---- 1. Clean install on a copy of index.html ----
const tmp = sandbox();
try {
  const r = runInstall(tmp);
  ok(r.status === 0, 'install exited with ' + r.status + ': ' + (r.stderr || '').trim().slice(0, 300));
  const out = fs.readFileSync(path.join(tmp, 'index.html'), 'utf8');

  // Your guard list: every index-only name still present, with at least the original count.
  for (const n of names) {
    const a = orig.split(n).length - 1, b = out.split(n).length - 1;
    ok(a > 0, 'guard name not in index.html: ' + n);
    ok(b >= a, `install dropped code: "${n}" appears ${b} times, index.html has ${a}`);
  }

  // Block markers: no start marker lost, no managed block doubled.
  const markers = (s) => (s.match(/^\/\/ ---- (?!END )[^\n]* ----$/gm) || []);
  const m0 = markers(orig), m1 = markers(out);
  const count = (arr) => arr.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
  const c0 = count(m0), c1 = count(m1);
  for (const [m, n] of c0) {
    ok((c1.get(m) || 0) >= n, 'block marker lost: ' + m);
    if (m !== '// ---- INTERACTIVE DOORS ----') ok((c1.get(m) || 0) <= n, 'block marker duplicated: ' + m + ' x' + c1.get(m));
  }
  ok(out.length >= orig.length - 2, 'index.html shrank: ' + orig.length + ' -> ' + out.length + ' bytes');

  // VSV asset table: the script may refresh hashes and add files, but must not lose any entry.
  const vsvLine = (s) => (s.match(/^var VSV=.*$/m) || [''])[0];
  const j0 = JSON.parse(vsvLine(orig).slice('var VSV='.length).replace(/;$/, '') || '{}');
  const j1 = JSON.parse(vsvLine(out).slice('var VSV='.length).replace(/;$/, '') || '{}');
  const f0 = flatten(j0, '', {}), f1 = flatten(j1, '', {});
  const lost = Object.keys(f0).filter((k) => !(k in f1));
  ok(lost.length === 0, 'VSV lost ' + lost.length + ' asset entries, e.g. ' + lost.slice(0, 4).join(', '));
  const changed = Object.keys(f0).filter((k) => k in f1 && f0[k] !== f1[k]).length;
  const added = Object.keys(f1).filter((k) => !(k in f0)).length;
  log(`VSV: ${Object.keys(f0).length} entries in index.html, ${added} added, ${changed} hash(es) refreshed, ${lost.length} lost`);

  // Body: identical after masking the two things the script is meant to change.
  const norm = (s) => s
    .replace(/^var VSV=.*$/m, 'var VSV=@;')
    .replace(/\?v=[0-9a-f]+/g, '?v=@');
  const a = norm(orig).split('\n'), b = norm(out).split('\n');
  let diffN = 0; const sample = [];
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] !== b[i]) {
      diffN++;
      if (sample.length < 8) sample.push(`line ${i + 1}:\n  index : ${(a[i] || '<none>').slice(0, 150)}\n  output: ${(b[i] || '<none>').slice(0, 150)}`);
    }
  }
  ok(diffN === 0, `install changed ${diffN} line(s) beyond asset version hashes:\n` + sample.join('\n'));
  if (diffN === 0 && r.status === 0) log(`clean install: 0 dropped or changed lines (${a.length} lines, only the VSV asset table line and ?v= suffixes may differ)`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

// ---- 2. Guard test: a runtime file that lost index-only code must make the installer restore index.html and fail ----
{
  const tmp2 = sandbox({ 'ability_anim_runtime.js': '// ---- ABILITY ANIM ----\n// stub without the index-only cast flash\n// ---- END ABILITY ANIM ----\n' });
  try {
    const r = runInstall(tmp2);
    const after = fs.readFileSync(path.join(tmp2, 'index.html'), 'utf8');
    ok(r.status !== 0, 'guard did not stop a runtime file that drops xAbaFx (install exited 0)');
    ok(/guard failed/.test(r.stderr || ''), 'guard error message missing: ' + (r.stderr || '').slice(0, 200));
    ok(after === orig, 'guard did not restore the original index.html byte for byte');
    if (r.status !== 0 && after === orig) log('guard test: stub runtime (no xAbaFx) -> install exits ' + r.status + ', index.html restored unchanged');
  } finally {
    fs.rmSync(tmp2, { recursive: true, force: true });
  }
}

if (fails.length) {
  console.error('FAIL:\n - ' + fails.join('\n - '));
  process.exit(1);
}
console.log('PASS: work/install_valorant.py keeps all index-only code (test_install_index_clean)');
