#!/usr/bin/env node
// Upload the game's static assets to the Cloudflare Worker "valorstrike-assets"
// (Workers Static Assets, free and unlimited static requests).
//
// Reads tracked repo files under models/ assets/ audio/ vendor/ plus
// lobby-bg.png and favicon.ico, and uploads them with the Cloudflare API.
// It never deletes or changes repo files. Files over the Cloudflare 25 MiB
// per-file limit are skipped and listed (11 server/fallback collision.bin).
//
// Usage:
//   CLOUDFLARE_API_TOKEN=... node deploy/cf-assets.cjs
// Options:
//   --dry-run            build the manifest and print the summary only
//   --fetch-missing      fetch files absent from a sparse checkout from GitHub
//                        raw at HEAD (cached under the OS temp dir)
//   --clean-cache        remove that temp cache after a successful deploy
//   --ref <git-sha>      commit to use for --fetch-missing (default HEAD)
//   --name <worker-name> Worker name (default valorstrike-assets)
//   --account <id>       Cloudflare account id (default below)
//   --repo <owner/name>  GitHub repo for --fetch-missing

'use strict';

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_ACCOUNT = '43a99f29616fa11c066298d4877d3382';
const DEFAULT_NAME = 'valorstrike-assets';
const DEFAULT_REPO = 'B-Eddie/valorstrike';
const API = 'https://api.cloudflare.com/client/v4';
const MAX_FILE = 25 * 1024 * 1024;
const MAX_FILES = 20000;
const ROOTS = ['models', 'assets', 'audio', 'vendor', 'lobby-bg.png', 'favicon.ico'];
const RUN_WORKER_FIRST = ['/audio/*', '/assets/homescreens/*', '/assets/killbanners/*', '/assets/voicelines/*', '/assets/preview/*'];
const MIME = {
  bin: 'application/octet-stream', glb: 'model/gltf-binary', gltf: 'model/gltf+json',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
  svg: 'image/svg+xml', ico: 'image/x-icon',
  mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm',
  js: 'text/javascript', cjs: 'text/javascript', mjs: 'text/javascript', json: 'application/json',
  css: 'text/css', html: 'text/html', txt: 'text/plain', md: 'text/markdown', xml: 'application/xml',
  wasm: 'application/wasm', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf',
};

function parseArgs(argv) {
  const o = { dryRun: false, fetchMissing: false, cleanCache: false, ref: null, name: DEFAULT_NAME, account: DEFAULT_ACCOUNT, repo: DEFAULT_REPO };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') o.dryRun = true;
    else if (a === '--fetch-missing') o.fetchMissing = true;
    else if (a === '--clean-cache') o.cleanCache = true;
    else if (a === '--ref') o.ref = argv[++i];
    else if (a === '--name') o.name = argv[++i];
    else if (a === '--account') o.account = argv[++i];
    else if (a === '--repo') o.repo = argv[++i];
    else { console.error('Unknown option: ' + a); process.exit(2); }
  }
  return o;
}

function git(args) {
  return execFileSync('git', ['-c', 'gc.auto=0', '-C', ROOT, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function mimeOf(p) {
  const e = path.extname(p).slice(1).toLowerCase();
  return MIME[e] || (path.basename(p).startsWith('LICENSE') ? 'text/plain' : 'application/octet-stream');
}

function fmtBytes(n) {
  if (n >= 1073741824) return (n / 1073741824).toFixed(2) + ' GiB';
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MiB';
  return (n / 1024).toFixed(1) + ' KiB';
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function api(token, url, init, label) {
  let lastErr;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url, init);
      const text = await res.text();
      let json;
      try { json = JSON.parse(text); } catch { json = null; }
      if (res.ok && json && json.success) return json;
      const msg = json && json.errors && json.errors.length ? json.errors.map((e) => `${e.code}: ${e.message}`).join('; ') : text.slice(0, 300);
      lastErr = new Error(`${label} HTTP ${res.status}: ${msg}`);
      if (res.status !== 429 && res.status < 500) throw lastErr;
    } catch (e) {
      lastErr = e;
      if (/HTTP 4\d\d/.test(String(e.message)) && !/HTTP 429/.test(String(e.message))) throw e;
    }
    await sleep(800 * attempt);
  }
  throw lastErr;
}

async function main() {
  const opt = parseArgs(process.argv.slice(2));
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!opt.dryRun && !token) { console.error('CLOUDFLARE_API_TOKEN is not set'); process.exit(2); }
  const ref = opt.ref || git(['rev-parse', 'HEAD']).trim();
  const cacheDir = path.join(os.tmpdir(), 'valorstrike-cf-assets-cache-' + ref.slice(0, 12));

  // 1. List tracked files (the git index includes sparse-checkout files).
  const out = git(['ls-files', '-z', '--', ...ROOTS]);
  const allPaths = out.split('\0').filter(Boolean);
  const picked = [];
  const skipped = [];
  for (const p of allPaths) {
    const full = path.join(ROOT, p);
    let st = null;
    try { st = await fsp.stat(full); } catch {}
    if (st && st.size > MAX_FILE) { skipped.push({ path: p, size: st.size }); continue; }
    picked.push({ path: p, local: full, size: st ? st.size : null });
  }
  console.log(`Repo ${ref.slice(0, 12)}: ${allPaths.length} tracked heavy files, ${picked.length} candidates.`);
  if (picked.length > MAX_FILES) { console.error(`Too many files: ${picked.length} > ${MAX_FILES} Cloudflare limit`); process.exit(1); }

  // 2. Download missing sparse-checkout files from GitHub raw (only if asked).
  const missing = picked.filter((f) => f.size === null);
  const remoteFile = (f) => {
    const p = f.path.split('/').map(encodeURIComponent).join('/');
    return path.join(cacheDir, ...f.path.split('/'));
  };
  if (missing.length) {
    if (!opt.fetchMissing) {
      console.error(`${missing.length} files are not in this sparse checkout (first: ${missing[0].path}).`);
      console.error('Run with --fetch-missing to fetch them from GitHub raw, or use a full clone.');
      process.exit(1);
    }
    console.log(`Fetching ${missing.length} files missing from sparse checkout (cache ${cacheDir})...`);
    const headers = process.env.GITHUB_PAT_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_PAT_TOKEN}` } : {};
    let next = 0, done = 0, bytes = 0;
    const worker = async () => {
      for (;;) {
        const i = next++;
        if (i >= missing.length) return;
        const f = missing[i];
        const dst = remoteFile(f);
        try {
          const st = await fsp.stat(dst);
          if (st.size > 0) { f.local = dst; f.size = st.size; done++; bytes += st.size; continue; }
        } catch {}
        const url = `https://raw.githubusercontent.com/${opt.repo}/${ref}/${f.path.split('/').map(encodeURIComponent).join('/')}`;
        let ok = false;
        for (let a = 1; a <= 4 && !ok; a++) {
          try {
            const res = await fetch(url, { headers });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const buf = Buffer.from(await res.arrayBuffer());
            await fsp.mkdir(path.dirname(dst), { recursive: true });
            await fsp.writeFile(dst, buf);
            f.local = dst; f.size = buf.length; bytes += buf.length; ok = true;
          } catch (e) {
            if (a === 4) throw new Error(`fetch ${f.path}: ${e.message}`);
            await sleep(500 * a);
          }
        }
        done++;
        if (done % 500 === 0 || done === missing.length) console.log(`  fetched ${done}/${missing.length} (${fmtBytes(bytes)})`);
      }
    };
    await Promise.all(Array.from({ length: 16 }, worker));
  }

  // 3. Build the manifest: hash = sha256(base64(content) + extension)[0..32] (Cloudflare direct-upload format).
  console.log('Hashing files...');
  const manifest = {};
  const byHash = new Map();
  let totalBytes = 0, dupes = 0;
  for (let i = 0; i < picked.length; i++) {
    const f = picked[i];
    const buf = await fsp.readFile(f.local);
    if (buf.length > MAX_FILE) { skipped.push({ path: f.path, size: buf.length }); continue; }
    const ext = path.extname(f.path).slice(1);
    const hash = crypto.createHash('sha256').update(buf.toString('base64')).update(ext).digest('hex').slice(0, 32);
    manifest['/' + f.path] = { hash, size: buf.length };
    totalBytes += buf.length;
    if (byHash.has(hash)) dupes++;
    else byHash.set(hash, f);
    if ((i + 1) % 2000 === 0) console.log(`  hashed ${i + 1}/${picked.length}`);
  }
  const count = Object.keys(manifest).length;
  console.log(`Manifest: ${count} files, ${fmtBytes(totalBytes)} (${totalBytes} bytes), ${dupes} duplicate contents, ${Object.keys(manifest).length <= MAX_FILES ? 'within' : 'OVER'} the ${MAX_FILES}-file limit.`);
  if (skipped.length) {
    console.log(`Skipped ${skipped.length} files over 25 MiB (${fmtBytes(skipped.reduce((s, x) => s + x.size, 0))}):`);
    for (const s of skipped) console.log(`  skip ${s.path} (${fmtBytes(s.size)})`);
  }
  if (opt.dryRun) return;

  // 4. Create the upload session.
  console.log('Starting upload session...');
  const session = await api(token,
    `${API}/accounts/${opt.account}/workers/scripts/${opt.name}/assets-upload-session`,
    { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ manifest }) },
    'assets-upload-session');
  let jwt = session.result.jwt;
  const buckets = session.result.buckets || [];
  const toUpload = buckets.reduce((s, b) => s + b.length, 0);
  console.log(`Cloudflare wants ${toUpload} unique files in ${buckets.length} bucket(s).`);

  // 5. Upload buckets (up to 3 in parallel, base64 form fields named by hash).
  let doneBuckets = 0, uploadedFiles = 0, uploadedBytes = 0;
  const totalBuckets = buckets.length;
  const maxPerBucket = buckets.reduce((m, b) => Math.max(m, b.length), 0);
  const step = Math.max(1, Math.floor(totalBuckets / 20));
  const uploadOne = async (bucket) => {
    const fd = new FormData();
    for (const hash of bucket) {
      const f = byHash.get(hash);
      if (!f) throw new Error('No file for hash ' + hash);
      const buf = await fsp.readFile(f.local);
      fd.append(hash, new Blob([buf.toString('base64')], { type: mimeOf(f.path) }), hash);
      uploadedFiles++; uploadedBytes += buf.length;
    }
    let lastErr;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const res = await fetch(`${API}/accounts/${opt.account}/workers/assets/upload?base64=true`, {
          method: 'POST', headers: { Authorization: `Bearer ${jwt}` }, body: fd,
        });
        const text = await res.text();
        let json = null; try { json = JSON.parse(text); } catch {}
        if (!res.ok || !json || !json.success) {
          const msg = json && json.errors ? json.errors.map((e) => `${e.code}: ${e.message}`).join('; ') : text.slice(0, 300);
          throw new Error(`asset upload HTTP ${res.status}: ${msg}`);
        }
        if (json.result && json.result.jwt) jwt = json.result.jwt;
        doneBuckets++;
        if (doneBuckets % step === 0 || doneBuckets === totalBuckets) console.log(`  bucket ${doneBuckets}/${totalBuckets} (${fmtBytes(uploadedBytes)} uploaded)`);
        return;
      } catch (e) {
        lastErr = e;
        if (/HTTP 4\d\d/.test(e.message) && !/HTTP 429/.test(e.message)) throw e;
        await sleep(1000 * attempt);
      }
    }
    throw lastErr;
  };
  const queue = buckets.slice();
  let qerr = null;
  const runners = Array.from({ length: Math.min(maxPerBucket > 20 ? 3 : 8, queue.length || 1) }, async () => {
    for (;;) {
      if (qerr) return;
      const b = queue.shift();
      if (!b) return;
      try { await uploadOne(b); } catch (e) { qerr = e; return; }
    }
  });
  await Promise.all(runners);
  if (qerr) throw qerr;
  if (!jwt) throw new Error('No completion token returned by Cloudflare');
  if (toUpload) console.log(`Uploaded ${uploadedFiles} file parts (${fmtBytes(uploadedBytes)}) across ${totalBuckets} bucket(s).`);

  // 6. Deploy the Worker with the asset set, _headers config, and the range worker.
  const workerSrc = await fsp.readFile(path.join(__dirname, 'cf-assets.worker.mjs'), 'utf8');
  const headersText = await fsp.readFile(path.join(__dirname, 'cf-assets.headers'), 'utf8');
  const metadata = {
    main_module: 'worker.mjs',
    compatibility_date: '2026-12-15',
    bindings: [{ type: 'assets', name: 'ASSETS' }],
    assets: {
      jwt,
      config: {
        html_handling: 'none',
        not_found_handling: 'none',
        run_worker_first: RUN_WORKER_FIRST,
        _headers: headersText,
      },
    },
  };
  const fd = new FormData();
  fd.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }), 'metadata.json');
  fd.append('worker.mjs', new Blob([workerSrc], { type: 'application/javascript+module' }), 'worker.mjs');
  const dep = await api(token, `${API}/accounts/${opt.account}/workers/scripts/${opt.name}`,
    { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: fd }, 'worker deploy');
  console.log(`Deployed ${opt.name} (version ${dep.result && dep.result.id ? String(dep.result.id).slice(0, 8) : 'ok'}).`);
  await api(token, `${API}/accounts/${opt.account}/workers/scripts/${opt.name}/subdomain`,
    { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: true, previews_enabled: false }) },
    'subdomain enable').catch((e) => console.log('Subdomain enable note: ' + e.message));
  console.log(`Done. Base URL: https://${opt.name}.itsmybirthdayim7.workers.dev/`);
  if (opt.cleanCache) {
    try { await fsp.rm(cacheDir, { recursive: true, force: true }); console.log('Removed temp cache ' + cacheDir); } catch {}
  }
}

main().catch((e) => { console.error('ERROR: ' + (e && e.message ? e.message : e)); process.exit(1); });
