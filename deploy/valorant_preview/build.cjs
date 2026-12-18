#!/usr/bin/env node
// Ability Preview reference clips: download the official VALORANT ability clips
// from the agent pages on playvalorant.com, convert them to small 640x360 muted
// mp4 files, and write assets/preview/index.json.
//
// Usage:
//   FFMPEG=/path/to/ffmpeg node deploy/valorant_preview/build.cjs [--raw DIR]
//
// Each agent page has 4 ability clips (Hush has a 5th trailer clip, skipped).
// The page order is NOT the C, Q, E, X order, so each clip is matched to the
// ValorStrike ability by its title in the page data.
// Output: assets/preview/<agent-slug>/<c|q|e|x>.mp4 + assets/preview/index.json.
// The raw downloads and page copies stay in the temp dir (not in the repo).

'use strict';

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'assets', 'preview');
const RAW = (() => { const i = process.argv.indexOf('--raw'); return i > 0 ? process.argv[i + 1] : path.join(os.tmpdir(), 'avp-raw'); })();
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';

// ValorStrike kits: agent -> ability display names in C, Q, E, X order (same as KITS in index.html).
const KITS = {
  Jett: ['Cloudburst', 'Updraft', 'Tailwind', 'Blade Storm'],
  Phoenix: ['Blaze', 'Hot Hands', 'Curveball', 'Run It Back'],
  Sova: ['Owl Drone', 'Shock Bolt', 'Recon Bolt', "Hunter's Fury"],
  Sage: ['Barrier Orb', 'Slow Orb', 'Healing Orb', 'Resurrection'],
  Reyna: ['Leer', 'Devour', 'Dismiss', 'Empress'],
  Omen: ['Shrouded Step', 'Paranoia', 'Dark Cover', 'From the Shadows'],
  Killjoy: ['Nanoswarm', 'Alarmbot', 'Turret', 'Lockdown'],
  Raze: ['Boom Bot', 'Blast Pack', 'Paint Shells', 'Showstopper'],
  Skye: ['Regrowth', 'Trailblazer', 'Guiding Light', 'Seekers'],
  Breach: ['Aftershock', 'Flashpoint', 'Fault Line', 'Rolling Thunder'],
  Cypher: ['Trapwire', 'Cyber Cage', 'Spycam', 'Neural Theft'],
  Chamber: ['Trademark', 'Headhunter', 'Rendezvous', 'Tour De Force'],
  Iso: ['Contingency', 'Undercut', 'Double Tap', 'Kill Contract'],
  Neon: ['Fast Lane', 'Relay Bolt', 'High Gear', 'Overdrive'],
  Yoru: ['Fakeout', 'Blindside', 'Gatecrash', 'Dimensional Drift'],
  Waylay: ['Saturate', 'Lightspeed', 'Refract', 'Convergent Paths'],
  Hush: ['Flow', 'Flashbulb', 'Displacement', 'Suspension'],
  Fade: ['Prowler', 'Seize', 'Haunt', 'Nightfall'],
  Gekko: ['Mosh Pit', 'Wingman', 'Dizzy', 'Thrash'],
  'KAY/O': ['FRAG/ment', 'FLASH/drive', 'ZERO/point', 'NULL/cmd'],
  Tejo: ['Stealth Drone', 'Special Delivery', 'Guided Salvo', 'Armageddon'],
  Brimstone: ['Stim Beacon', 'Incendiary', 'Sky Smoke', 'Orbital Strike'],
  Viper: ['Snake Bite', 'Poison Cloud', 'Toxic Screen', "Viper's Pit"],
  Astra: ['Gravity Well', 'Nova Pulse', 'Nebula', 'Cosmic Divide'],
  Harbor: ['Storm Surge', 'High Tide', 'Cove', 'Reckoning'],
  Clove: ['Pick-me-up', 'Meddle', 'Ruse', 'Not Dead Yet'],
  Miks: ['M-pulse', 'Harmonize', 'Waveform', 'Bassquake'],
  Deadlock: ['Barrier Mesh', 'Sonic Sensor', 'GravNet', 'Annihilation'],
  Vyse: ['Razorvine', 'Shear', 'Arc Rose', 'Steel Garden'],
  Veto: ['Crosscut', 'Chokehold', 'Interceptor', 'Evolution'],
};
const KEYS = ['c', 'q', 'e', 'x'];
const slug = (a) => a.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const norm = (s) => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { maxBuffer: 16 * 1024 * 1024, ...opts }, (err, stdout, stderr) => {
      if (err) reject(Object.assign(new Error(`${cmd} ${args[0] || ''} failed: ${stderr ? stderr.slice(-400) : err.message}`), { stderr }));
      else resolve({ stdout, stderr });
    });
  });
}

async function get(url, asBuffer) {
  let last;
  for (let a = 1; a <= 4; a++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return asBuffer ? Buffer.from(await res.arrayBuffer()) : await res.text();
    } catch (e) { last = e; await new Promise((r) => setTimeout(r, 600 * a)); }
  }
  throw new Error(`GET ${url}: ${last.message}`);
}

// One clip entry per ability block: "sources":[{"src":"https://cmsassets...","type":"video/..."}]},"title":"NAME"
const CLIP_RE = /"sources":\[\{"src":"(https:[^"]+?\.(?:mp4|webm))[^"]*"[^}]*\}\]\}\s*,"title":"([^"]+)"/g;

function matchKey(title, names) {
  let t = title.replace(/^\s*[CQEX]\s*[-–·:]\s*/i, '');
  const nt = norm(t);
  const exact = names.findIndex((n) => norm(n) === nt);
  if (exact >= 0) return exact;
  const inside = names.findIndex((n) => { const nn = norm(n); return nn.length >= 3 && (nt.startsWith(nn) || nt.includes(nn)); });
  return inside;
}

async function main() {
  const pages = path.join(RAW, 'pages');
  await fsp.mkdir(pages, { recursive: true });
  const agents = Object.keys(KITS);
  console.log(`Agents: ${agents.length} (${agents.length * 4} abilities)`);

  // 1. Fetch the 30 agent pages.
  let next = 0, got = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (;;) {
      const i = next++; if (i >= agents.length) return;
      const a = agents[i], p = path.join(pages, slug(a) + '.html');
      let st = null; try { st = await fsp.stat(p); } catch {}
      if (!st || st.size < 50000) await fsp.writeFile(p, await get(`https://playvalorant.com/en-us/agents/${slug(a)}/`));
      if (++got % 10 === 0) console.log(`  pages ${got}/${agents.length}`);
    }
  }));

  // 2. Parse clips per agent and match title -> key.
  const plan = []; const missing = [];
  for (const a of agents) {
    const html = await fsp.readFile(path.join(pages, slug(a) + '.html'), 'utf8');
    const clips = []; let m;
    CLIP_RE.lastIndex = 0;
    while ((m = CLIP_RE.exec(html))) clips.push({ url: m[1], title: m[2] });
    const names = KITS[a], found = {};
    for (const c of clips) {
      const k = matchKey(c.title, names);
      if (k >= 0 && !found[KEYS[k]]) found[KEYS[k]] = c;
    }
    for (let k = 0; k < 4; k++) {
      const key = KEYS[k], c = found[key];
      if (!c) { missing.push(`${a} ${key} (${names[k]})`); continue; }
      plan.push({ agent: a, key, name: names[k], pageTitle: c.title, url: c.url, file: `${slug(a)}/${key}.mp4`, rawFile: path.join(RAW, 'src', slug(a), `${key}${/\.webm/.test(c.url) ? '.webm' : '.mp4'}`) });
    }
  }
  if (missing.length) { console.error('Missing clips:\n  ' + missing.join('\n  ')); process.exit(1); }

  // 3. Download the raw clips (parallel, 6 at a time).
  let dn = 0, totalRaw = 0;
  next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (;;) {
      const i = next++; if (i >= plan.length) return;
      const c = plan[i];
      await fsp.mkdir(path.dirname(c.rawFile), { recursive: true });
      const buf = await get(c.url, true);
      await fsp.writeFile(c.rawFile, buf);
      totalRaw += buf.length;
      if (++dn % 20 === 0) console.log(`  downloaded ${dn}/${plan.length}`);
    }
  }));
  console.log(`Downloaded ${plan.length} clips, ${(totalRaw / 1048576).toFixed(1)} MiB raw.`);

  // 4. Convert to 640x360, H.264 main, 30 fps, muted, fast start (iPhone Safari).
  await fsp.mkdir(OUT, { recursive: true });
  let conv = 0, totalOut = 0, big = 0, largest = 0;
  next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (;;) {
      const i = next++; if (i >= plan.length) return;
      const c = plan[i];
      const dst = path.join(OUT, c.file);
      await fsp.mkdir(path.dirname(dst), { recursive: true });
      // Black bars keep the 16:9 picture complete if a source is not 16:9.
      const vf = 'scale=640:360:force_original_aspect_ratio=decrease,pad=640:360:(ow-iw)/2:(oh-ih)/2:black,fps=30';
      await run(FFMPEG, ['-y', '-v', 'error', '-i', c.rawFile, '-vf', vf, '-c:v', 'libx264', '-profile:v', 'main', '-level', '3.1', '-pix_fmt', 'yuv420p', '-crf', '30', '-preset', 'slow', '-an', '-movflags', '+faststart', dst]);
      const st = await fsp.stat(dst);
      if (st.size < 20000) throw new Error(`converted clip too small: ${c.file} (${st.size} bytes)`);
      totalOut += st.size; if (st.size > largest) largest = st.size;
      if (st.size > 700 * 1024) big++;
      if (++conv % 20 === 0) console.log(`  converted ${conv}/${plan.length}`);
    }
  }));
  console.log(`Converted ${plan.length} clips: ${(totalOut / 1048576).toFixed(1)} MiB total, largest ${(largest / 1024).toFixed(0)} KiB, ${big} over 700 KiB.`);

  // 5. index.json (ordered like KITS, keys c q e x).
  const index = { v: 1, dir: 'assets/preview/', note: 'Official VALORANT ability clips, 640x360 muted, from playvalorant.com agent pages', agents: {} };
  for (const c of plan) {
    const buf = await fsp.readFile(path.join(OUT, c.file));
    const v = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);
    (index.agents[c.agent] = index.agents[c.agent] || {})[c.key] = { name: c.name, file: c.file, v, bytes: buf.length, official: c.pageTitle };
  }
  await fsp.writeFile(path.join(OUT, 'index.json'), JSON.stringify(index) + '\n');
  console.log(`Wrote assets/preview/index.json (${Object.keys(index.agents).length} agents).`);
}

main().catch((e) => { console.error('ERROR: ' + (e && e.message ? e.message : e)); process.exit(1); });
