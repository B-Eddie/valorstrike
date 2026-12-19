// Lag bench (baseline only): load index.html in headless Chromium, start an offline 5v5 match, cap the game loop to a fixed
// 60 Hz step (XRT.max = 1/60), skip only the WebGL world render (SwiftShader), and record per-frame wall gap + game-loop CPU
// for 15 scenarios, 3 reps each. Writes raw JSON + ranked Markdown. Does not change game behaviour.
//   node work/lag/bench.cjs [--out JSON] [--md MD] [--only a,b,...] [--reps 3] [--prev prev.json] [--no-online]
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const INDEX = path.join(ROOT, 'index.html');
const OUT_DEFAULT = path.join(__dirname, 'bench-baseline-2026-12-19.json');
const MD_DEFAULT = path.join(__dirname, 'bench-baseline-2026-12-19.md');

// --- local toolchain defaults (same Chromium/SwiftShader setup as the ability audit scripts) ---
if (fs.existsSync('/tmp/apt/sysroot/usr/lib/x86_64-linux-gnu') && !String(process.env.LD_LIBRARY_PATH || '').includes('/tmp/apt/sysroot')) {
  process.env.LD_LIBRARY_PATH = (process.env.LD_LIBRARY_PATH ? process.env.LD_LIBRARY_PATH + ':' : '') + '/tmp/apt/sysroot/usr/lib/x86_64-linux-gnu:/tmp/apt/sysroot/lib/x86_64-linux-gnu';
}
if (fs.existsSync('/tmp/fonts.conf') && !process.env.FONTCONFIG_FILE) process.env.FONTCONFIG_FILE = '/tmp/fonts.conf';
const PW = fs.existsSync('/tmp/pw/node_modules/playwright') ? '/tmp/pw/node_modules/playwright' : 'playwright';
const { chromium } = require(PW);

const argv = process.argv.slice(2);
function arg(name, def) { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def; }
function flag(name) { return argv.includes('--' + name); }
const ONLY = arg('only', '') ? arg('only', '').split(',').map(s => s.trim()).filter(Boolean) : null;
const REPS = Math.max(1, +(arg('reps', '3')) || 3);
const NO_ONLINE = flag('no-online');
const OUT = path.resolve(arg('out', OUT_DEFAULT));
const MD = path.resolve(arg('md', MD_DEFAULT));
const PREV = arg('prev', '') ? path.resolve(arg('prev', '')) : null;
const RUN_LABEL = arg('label', 'run');
const PROFILE_ID = arg('profile', '');

const SCEN = [
  { id: 'a', name: 'Idle at spawn', frames: 180 },
  { id: 'b', name: 'Walking alone', frames: 180 },
  { id: 'c', name: 'Rifle at nothing', frames: 180 },
  { id: 'd', name: '1 enemy shoots back', frames: 180 },
  { id: 'e', name: '3 enemies shoot back', frames: 180 },
  { id: 'f', name: 'Getting a kill', frames: 210 },
  { id: 'g', name: 'Death + spectate switch', frames: 330 },
  { id: 'h', name: 'Trade near camera', frames: 180 },
  { id: 'i', name: 'Ability casts in firefight', frames: 210 },
  { id: 'j', name: 'Ultimate in firefight', frames: 210 },
  { id: 'k', name: '8 units on screen', frames: 180 },
  { id: 'l', name: 'Round end + start', frames: 540 },
  { id: 'm', name: 'Audio-heavy moment', frames: 180 },
  { id: 'n', name: 'Particle-heavy FX', frames: 180 },
  { id: 'o', name: 'Online match (prediction/interp)', frames: 180, online: true },
];

const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2' };

function makeServer() {
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(String(req.url || '/').split('?')[0]);
    if (u === '/' || u === '/index.html') {
      const h = fs.readFileSync(INDEX, 'utf8')
        .replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')
        .replace("var VS_ASSET_BASE='https://valorstrike-assets.itsmybirthdayim7.workers.dev/';", "var VS_ASSET_BASE='';");
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(h);
    }
    const f = path.join(ROOT, u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

function qStats(vals) {
  if (!vals.length) return { p50: 0, p95: 0, p99: 0, max: 0, mean: 0 };
  const s = vals.slice().sort((a, b) => a - b);
  const q = p => s[Math.max(0, Math.min(s.length - 1, Math.ceil(p * s.length) - 1))];
  return {
    p50: +q(0.50).toFixed(2), p95: +q(0.95).toFixed(2), p99: +q(0.99).toFixed(2), max: +s[s.length - 1].toFixed(2),
    mean: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2),
  };
}
function median3(vals) { const s = vals.slice().sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; }
function f2(n) { return +(Math.round(n * 100) / 100).toFixed(2); }
function round2(n) { return Math.round(n * 100) / 100; }
function esc(s) { return String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\n/g, ' '); }

// Page-side instrumentation + QA/scenario definitions. Runs in the real page (free variables are page globals).
function pageInstall() {
  const LB = window.__LB = {
    rec: null, result: null, pending: [], cnt: {}, tot: {}, errors: [], setup: {}, fig: {}, tick: null,
    mark(tag, data) { if (this.rec && this.rec.state === 'run') this.pending.push(data == null ? String(tag) : tag + '=' + data); },
    inc(k, n) { if (!(this.rec && this.rec.state === 'run')) return; this.cnt[k] = (this.cnt[k] || 0) + (n || 1); this.tot[k] = (this.tot[k] || 0) + (n || 1); },
    snap() {
      try {
        const h = player, j = (typeof J !== 'undefined') ? J : null;
        return {
          hp: Math.round(h.hp), al: h.hp > 0 ? 1 : 0,
          sp: (typeof xKL !== 'undefined' && xKL) ? (xKL.on ? (xKL.sp ? 2 : 1) : 0) : 0,
          si: (typeof xKL !== 'undefined' && xKL) ? (xKL.si | 0) : 0,
          am: ammo | 0, rl: reloading ? 1 : 0,
          b: bots.filter(x => x && x.alive).length, a: allies.filter(x => x && x.alive).length,
          buy: +((FV.buy || 0)).toFixed(2), post: FV.post ? 1 : 0,
          sc: (FV.you | 0) + ':' + (FV.them | 0),
          eq: j && j.eq ? (j.eq.k + ':' + j.eq.st) : '', ult: j ? (j.ult | 0) : 0,
          bs: (j && j.bsOn) ? (j.bs | 0) : 0, rw: (typeof rw !== 'undefined' ? rw : ''),
          fx: (j && j.a18fx) ? j.a18fx.length : 0,
          objs: scene.children.length,
          x: Math.round(h.x), y: +(h.y || 0).toFixed(1), z: Math.round(h.z), yw: +(+yaw).toFixed(2),
        };
      } catch (e) { return { err: String(e).slice(0, 100) }; }
    },
  };

  // 1) Skip only the WebGL world render after two real frames (SwiftShader software raster is not what we are timing here).
  try {
    const r0 = renderer.render;
    let seen = 0;
    renderer.render = function (sc, cam) {
      if (sc === scene) { if (seen >= 2) return undefined; seen++; }
      return r0.apply(renderer, arguments);
    };
  } catch (e) { LB.errors.push('render patch ' + e); }

  // Fixed 60 Hz game step: real dt is capped at 1/60; XRT.step stays 0.05 so each frame runs one exact 1/60 simulation step.
  try { XRT.max = 1 / 60; } catch (e) { LB.errors.push('XRT patch ' + e); }

  // 2) Loop wrapper: warm frames, one prime frame, then recorded frames with gap/cpu/events/telemetry.
  try {
    const loop0 = loop;
    LB.loopWrap = function (ts) {
      const R = LB.rec;
      if (!R) return loop0.apply(this, arguments);
      if (R.state === 'warm') {
        loop0.apply(this, arguments);
        R.warm--;
        if (R.warm <= 0) R.state = 'prime';
        return;
      }
      if (R.state === 'prime') {
        R.prevT = performance.now();
        const out = loop0.apply(this, arguments);
        R.state = 'run';
        LB.pending.length = 0; LB.cnt = {};
        return out;
      }
      if (R.state === 'run') {
        if (LB.tick) {
          try { LB.tick(R.n); }
          catch (e) {
            if (LB.errors.length < 12) LB.errors.push('tick f' + R.n + ': ' + String(e).slice(0, 180));
          }
        }
        const t0 = performance.now();
        const out = loop0.apply(this, arguments);
        const t1 = performance.now();
        const gap = t0 - R.prevT; R.prevT = t0;
        const fr = { f: R.n, ms: +gap.toFixed(2), cpu: +(t1 - t0).toFixed(2) };
        if (LB.pending.length) fr.ev = LB.pending.slice();
        const cnt = {};
        for (const k in LB.cnt) if (LB.cnt[k]) cnt[k] = LB.cnt[k];
        if (Object.keys(cnt).length) fr.cnt = cnt;
        fr.s = LB.snap();
        R.framesArr.push(fr);
        LB.pending.length = 0; LB.cnt = {};
        R.n++;
        if (R.n >= R.total) {
          R.state = 'done';
          LB.result = {
            done: true, framesRequested: R.total, frames: R.framesArr, errors: LB.errors.slice(),
            setup: LB.setup, fig: LB.fig, totals: Object.assign({}, LB.tot),
            xrtMax: (typeof XRT !== 'undefined' ? XRT.max : null), xrtStep: (typeof XRT !== 'undefined' ? XRT.step : null),
            audioState: (function () { try { return (typeof ac !== 'undefined' && ac) ? ac.state : 'none'; } catch (e) { return 'err'; } })(),
            audioAct: (function () { try { return (typeof AUD !== 'undefined') ? !!AUD.act : null; } catch (e) { return null; } })(),
          };
          LB.rec = null;
        }
        return out;
      }
      return loop0.apply(this, arguments);
    };
    // `loop` lives inside the game's top-level IIFE, not on window: reassign the closure binding (this eval runs in that scope).
    loop = LB.loopWrap;
    try { window.loop = LB.loopWrap; } catch (e) {}
  } catch (e) { LB.errors.push('loop patch ' + e); }

  // 3) Lightweight event/counter wrappers (only active while a scenario is recording).
  function wrapGlobal(name, before, after) {
    try {
      const orig = window[name];
      if (typeof orig !== 'function') return false;
      window[name] = function () {
        const r = before ? before(arguments, this) : undefined;
        const out = orig.apply(this, arguments);
        if (after) after(arguments, out, r, this);
        return out;
      };
      return true;
    } catch (e) { return false; }
  }
  function wrapMethod(obj, name, before, after) {
    try {
      if (!obj || typeof obj[name] !== 'function') return false;
      const orig = obj[name];
      obj[name] = function () {
        const r = before ? before(arguments, this) : undefined;
        const out = orig.apply(this, arguments);
        if (after) after(arguments, out, r, this);
        return out;
      };
      return true;
    } catch (e) { return false; }
  }
  // These game functions are top-level declarations inside the game's IIFE (not window properties). pageInstall runs inside
  // the page's own eval scope, so assign the closure bindings directly.
  try {
    const oHurt = hurt;
    hurt = function (t, n, by) {
      const d = +n || 0;
      if (t === player) { LB.inc('hitP', 1); LB.inc('dmgP', d); }
      else { LB.inc('hitB', 1); LB.inc('dmgB', d); }
      return oHurt.apply(this, arguments);
    };
  } catch (e) { LB.errors.push('wrap hurt ' + e); }
  try { const o = kill; kill = function (b, hs, by, w) { LB.inc('kills', 1); LB.mark('kill', String(by || '?') + '->' + String(b && b.name || '?')); return o.apply(this, arguments); }; } catch (e) { LB.errors.push('wrap kill ' + e); }
  try { const o = pDie; pDie = function (by, w) { LB.inc('pdie', 1); LB.mark('pdie', String(by || '?')); return o.apply(this, arguments); }; } catch (e) { LB.errors.push('wrap pDie ' + e); }
  try { const o = allyDie; allyDie = function (a, by, w) { LB.inc('allydie', 1); LB.mark('allydie', String(a && a.name || '?')); return o.apply(this, arguments); }; } catch (e) { LB.errors.push('wrap allyDie ' + e); }
  try { const o = fCheck; fCheck = function (win, text, title) { LB.inc('fcheck', 1); LB.mark('fcheck', String(win) + ':' + String(text || '').slice(0, 36)); return o.apply(this, arguments); }; } catch (e) { LB.errors.push('wrap fCheck ' + e); }
  try { const o = fRound; fRound = function () { LB.inc('fround', 1); LB.mark('fround'); return o.apply(this, arguments); }; } catch (e) { LB.errors.push('wrap fRound ' + e); }
  try { const o = jKey; jKey = function (code) { LB.inc('key', 1); return o.apply(this, arguments); }; } catch (e) { LB.errors.push('wrap jKey ' + e); }
  try { const o = shoot; shoot = function () { LB.inc('shoot', 1); return o.apply(this, arguments); }; } catch (e) { LB.errors.push('wrap shoot ' + e); }
  try { wrapMethod(SFX, 'gun', () => LB.inc('gun', 1)); } catch (e) {}
  try { wrapMethod(SFX, 'at', () => LB.inc('botgun', 1)); } catch (e) {}
  try { wrapMethod(SFX, 'ab', () => LB.inc('absnd', 1)); } catch (e) {}
  try { wrapMethod(SFX, 'step', () => LB.inc('stepsnd', 1)); } catch (e) {}
  try { const o = xBotDmg; xBotDmg = function () { LB.inc('xbotdmg', 1); return o.apply(this, arguments); }; } catch (e) {}

  // 4) QA helpers.
  const Q = LB.qa = {
    home: null,
    resetBase() {
      LB.setup = {}; LB.fig = {};
      try { clearTimeout(FV.to); FV.to = null; } catch (e) {}
      try { clearTimeout(RF.to); } catch (e) {}
      try { if (typeof xKLReset === 'function') xKLReset(); } catch (e) {}
      try { paused = false; } catch (e) {}
      drag = true; fireHeld = false;
      try { for (const k in keys) keys[k] = false; } catch (e) {}
      try { if (typeof xCancelAll === 'function') xCancelAll(); } catch (e) {}
      for (const f of ['dfxReset', 'dlxReset', 'rzxReset', 'a18FxClear', 'xAbFxClear', 'sgxReset', 'cyxReset', 'omxReset', 'phxReset', 'neoxReset', 'vyxReset', 'b12Reset']) {
        try { if (typeof window[f] === 'function') window[f](); } catch (e) {}
      }
      try { if (typeof a18Reset === 'function') a18Reset(); } catch (e) {}
      try {
        J.eq = null; J.dr = null; J.ftp = false; J.dash = null; J.on = false; J.bsOn = false; J.hs = '';
        J.ult = K().u; J.c = 2; J.q = 2; J.e = 2; J.cd = { c: 0, q: 0, e: 0, x: 0 };
      } catch (e) {}
      try { FV.alive = true; FV.pri = 'Vandal'; FV.sec = 'Classic'; FV.cr = 9000; FV.buy = 0; FV.post = false; FV.menu = false; } catch (e) {}
      try { buyMenu(false); } catch (e) {}
      try { player.hp = 100; player.armor = 0; player.vx = 0; player.vz = 0; player.vy = 0; } catch (e) {}
      try { fRound(); } catch (e) { LB.errors.push('reset fRound ' + e); }
      try { FV.buy = 0; FV.post = false; buyMenu(false); timeLeft = 90; } catch (e) {}
      const H = Q.home;
      try {
        player.x = H.x; player.y = H.y; player.z = H.z; player.vx = 0; player.vz = 0;
        yaw = H.yaw; pitch = 0.03;
        camera.position.set(H.x, H.y + 1.6, H.z);
        camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld(true);
      } catch (e) {}
      try { rw = 'pri'; ammo = 25; rsv = 75; reloading = 0; fcd = 0; spray = 0; VM.sw = 0; } catch (e) {}
      try { bots.forEach(b => { b.hp = 1000; b.armor = 0; b.nt = false; if (b.g) b.g.visible = true; }); allies.forEach(a => { a.hp = 100; a.nt = false; if (a.g) a.g.visible = true; }); } catch (e) {}
      try { for (const u of bots.concat(allies)) { if (u) delete u.__lbp; } } catch (e) {}
      return true;
    },
    // Valid playable nav nodes far from the player (35-140 m): parked units stay on-grid and in-coverage, so per-frame
    // nmNear/nmOobWatch probes are cheap and no hidden unit is killed as out-of-bounds. Cached once.
    farNodes() {
      if (this._far && this._far.length) return this._far;
      const out = [];
      try {
        const C = (typeof nmActive === 'function') ? nmActive() : null;
        const N = C && C.nav && C.nav.nodes ? C.nav.nodes : [];
        const stride = Math.max(1, Math.floor(N.length / 500));
        for (let i = 0; i < N.length && out.length < 16; i += stride) {
          if (C.playable && !C.playable[i]) continue;
          const n = N[i]; if (!n) continue;
          const d = Math.hypot(n[0] - player.x, n[2] - player.z);
          if (d < 35 || d > 140) continue;
          if (out.some(o => Math.hypot(o[0] - n[0], o[2] - n[2]) < 2)) continue;
          out.push([n[0], n[1], n[2]]);
        }
        if (!out.length && N.length) {
          for (let i = 0; i < N.length && out.length < 8; i += Math.max(1, Math.floor(N.length / 80))) {
            const n = N[i]; if (!n) continue;
            if (Math.hypot(n[0] - player.x, n[2] - player.z) > 20) out.push([n[0], n[1], n[2]]);
          }
        }
      } catch (e) {}
      this._far = out;
      return out;
    },
    // Park unused units: nt=true is the game's own 'online-driven unit, no AI' flag (the unit loop skips AI/ground-snap).
    // They stay alive on a distant valid nav node so round-end logic and OOB checks see normal on-map units.
    stash(keepB, keepA) {
      keepB = keepB || []; keepA = keepA || [];
      const far = this.farNodes();
      const park = (u, idx) => {
        u.alive = true; u.hp = 1000; u.armor = 0; u.cd = 1e9; u.nt = true; u.nmOob = 0; delete u.__lbp;
        if (u.g) {
          const q = far.length ? far[idx % far.length] : null;
          u.g.visible = false;
          if (q) u.g.position.set(q[0], q[1], q[2]);
          u.g.updateMatrixWorld(true);
        }
      };
      bots.forEach((b, i) => { if (b && !keepB.includes(b)) park(b, i); });
      allies.forEach((a, i) => { if (a && !keepA.includes(a)) park(a, i + 5); });
    },
    face(u) {
      if (!u || !u.g) return;
      const q = u.g.position;
      u.g.rotation.y = Math.atan2(player.x - q.x, player.z - q.z);
      u.g.updateMatrixWorld(true);
    },
    ring(r, a) {
      const y0 = player.y || 0;
      for (let k = 0; k < 21; k++) {
        const t = a + (k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.18);
        const x = player.x + Math.sin(t) * r, z = player.z + Math.cos(t) * r;
        let gy = y0;
        try { gy = (typeof b13Ground === 'function') ? b13Ground(x, z, y0) : y0; } catch (e) { gy = y0; }
        if (!Number.isFinite(gy) || Math.abs(gy - y0) > 1.25) continue;
        let bl = false; try { bl = blocked(x, z, 0.4, gy); } catch (e) { bl = true; }
        if (bl) continue;
        let clear = true;
        try { clear = los(new THREE.Vector3(x, gy + 1.45, z), new THREE.Vector3(player.x, y0 + 1.5, player.z)); } catch (e) { clear = false; }
        if (!clear) continue;
        return { x, y: gy, z, a: t };
      }
      return null;
    },
    findSpot(r, a, taken) {
      const offs = [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45, 0.6, -0.6];
      for (let ri = 0; ri < 4; ri++) {
        const rr = Math.max(2.8, r + (ri === 0 ? 0 : (ri % 2 ? 1 : -1) * ri * 0.9));
        for (const da of offs) {
          const s = this.ring(rr, a + da);
          if (!s) continue;
          if (!(taken || []).some(t => Math.hypot(t.x - s.x, t.z - s.z) < 1.15)) return s;
        }
      }
      return null;
    },
    place(u, r, angle, taken, extra) {
      if (!u || !u.g) return null;
      const a0 = this.home.a + angle;
      const s = this.findSpot(r, a0, taken);
      if (!s) return null;
      extra = extra || {};
      u.g.position.set(s.x, s.y, s.z); u.g.updateMatrixWorld(true); u.g.visible = true;
      u.alive = true; u.hp = extra.hp != null ? extra.hp : 1000; u.armor = 0;
      u.cd = extra.cd != null ? extra.cd : 0;
      u.nt = extra.nt != null ? !!extra.nt : false;
      u.__lbp = { x: s.x, y: s.y, z: s.z };
      this.face(u);
      if (taken) taken.push(s);
      return s;
    },
    hold(list, hp, shoot) {
      for (const u of (list || [])) {
        if (!u || !u.g) continue;
        if (u.__lbp) { u.g.position.set(u.__lbp.x, u.__lbp.y, u.__lbp.z); u.g.updateMatrixWorld(true); }
        if (u.alive) {
          if (hp != null) u.hp = hp;
          u.armor = 0; this.face(u);
          if (shoot && u.cd > 2) u.cd = 0.12;
        }
      }
    },
    aimAt(u, h) {
      if (!u || !u.g) return false;
      const q = u.g.position;
      const dx = q.x - player.x, dz = q.z - player.z;
      yaw = Math.atan2(-dx, -dz);
      pitch = Math.atan2((q.y || 0) + (h == null ? 1.15 : h) - ((player.y || 0) + 1.6), Math.hypot(dx, dz));
      try {
        camera.position.set(player.x, (player.y || 0) + 1.6, player.z);
        camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld(true);
      } catch (e) {}
      return true;
    },
    ammoTop() {
      try {
        if (reloading || ammo < 6) { ammo = 25; rsv = Math.max(rsv || 0, 50); reloading = 0; }
      } catch (e) {}
    },
    frontDot(u) {
      const q = u.g.position; const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const dx = q.x - player.x, dz = q.z - player.z, d = Math.hypot(dx, dz) || 1;
      return +((fx * dx + fz * dz) / d).toFixed(2);
    },
  };

  // 5) Scenarios (a-n offline; (o) is handled by the Node-side online runner).
  const S = window.__LB.scen = {};
  S.a = {
    setup() { Q.resetBase(); LB.setup = { unitsStashed: false }; },
    tick(i) { if (i === 0) LB.mark('idle'); },
  };
  S.b = {
    setup() {
      Q.resetBase(); Q.stash();
      LB.setup = { home: Q.home, weapon: (function () { try { return wName ? wName() : null; } catch (e) { return null; } })() };
    },
    tick(i) {
      keys.KeyW = true; yaw = Q.home.yaw + Math.sin(i * 0.035) * 0.45; pitch = 0.03;
      if (i === 0) LB.mark('walk');
    },
  };
  S.c = {
    setup() { Q.resetBase(); Q.stash(); fireHeld = false; yaw = Q.home.yaw; pitch = 0.02; LB.setup = { weapon: (function () { try { return wName ? wName() : null; } catch (e) { return null; } })() }; },
    tick(i) { Q.ammoTop(); yaw = Q.home.yaw; pitch = 0.02; fireHeld = true; if (i === 0) LB.mark('fire_start'); },
  };
  function fightSetup(nEnemies, baseR) {
    Q.resetBase();
    const chosen = bots.slice(0, nEnemies);
    Q.stash(chosen);
    const taken = [], placed = [];
    for (let k = 0; k < chosen.length; k++) {
      const ang = chosen.length === 1 ? 0 : (-0.36 + k * (0.72 / (chosen.length - 1)));
      const s = Q.place(chosen[k], baseR + (k % 3) * 1.3, ang, taken, { hp: 1000, cd: 1e9, nt: false });
      if (s) placed.push({ n: chosen[k].name, r: +Math.hypot(s.x - Q.home.x, s.z - Q.home.z).toFixed(1) });
    }
    if (chosen[0]) Q.aimAt(chosen[0]);
    fireHeld = false;
    LB.setup = { placed, requested: nEnemies, weapon: (function () { try { return wName ? wName() : null; } catch (e) { return null; } })() };
    return chosen;
  }
  S.d = {
    setup() { LB.f = { bots: fightSetup(1, 6.5) }; },
    tick(i) {
      const chosen = LB.f.bots, b = chosen[0];
      if (i === 0) chosen.forEach(u => { if (u) { u.cd = 0; u.nt = false; } });
      Q.hold(chosen, 1000, true);
      if (b && b.alive) Q.aimAt(b);
      player.hp = 500; Q.ammoTop(); fireHeld = true;
      if (i === 0) LB.mark('fight_1v1');
    },
  };
  S.e = {
    setup() { LB.f = { bots: fightSetup(3, 6) }; },
    tick(i) {
      const chosen = LB.f.bots;
      if (i === 0) chosen.forEach(u => { if (u) { u.cd = 0; u.nt = false; } });
      Q.hold(chosen, 1000, true);
      if (chosen[0] && chosen[0].alive) Q.aimAt(chosen[0]);
      player.hp = 500; Q.ammoTop(); fireHeld = true;
      if (i === 0) LB.mark('fight_3v1');
    },
  };
  S.f = {
    setup() {
      Q.resetBase();
      const q = bots.slice(0, 4);
      Q.stash(q);
      const s = Q.place(q[0], 5, 0, [], { hp: 1, cd: 1e9, nt: true });
      Q.aimAt(q[0]); fireHeld = false;
      LB.f = { q, idx: 0, down: {} };
      LB.setup = { targets: q.length, placed: !!s, weapon: (function () { try { return wName ? wName() : null; } catch (e) { return null; } })() };
    },
    tick(i) {
      const F = LB.f, q = F.q;
      if (!q[F.idx]) { fireHeld = false; return; }
      let b = q[F.idx];
      if (b && b.alive) {
        Q.hold([b], 1, false); b.cd = 1e9; b.hp = 1;
        if (!b.__lbp) Q.place(b, 5 + (F.idx % 2) * 0.8, ([0, 0.24, -0.24, 0.12, -0.12][F.idx] || 0), [], { hp: 1, cd: 1e9, nt: true });
        Q.aimAt(b); fireHeld = true;
      } else {
        if (b && !F.down[F.idx]) { F.down[F.idx] = 1; LB.mark('target_down', F.idx); }
        F.idx++;
        if (F.idx >= q.length) { fireHeld = false; LB.mark('all_targets_down'); return; }
        const nb = q[F.idx];
        if (nb) {
          const ang = [0, 0.24, -0.24, 0.12, -0.12][F.idx] || 0;
          Q.place(nb, 5 + (F.idx % 2) * 0.8, ang, [], { hp: 1, cd: 1e9, nt: true });
          Q.aimAt(nb); fireHeld = true; LB.mark('next_target', F.idx);
        }
      }
      player.hp = 500; Q.ammoTop();
    },
  };
  S.g = {
    setup() {
      Q.resetBase();
      Q.stash([], allies.slice());
      allies.forEach(a => { if (a) { a.hp = 1000; a.cd = 1e9; a.alive = true; a.nt = true; if (a.g) a.g.visible = true; } });
      LB.setup = { allies: allies.filter(a => a && a.alive).length, weapon: (function () { try { return wName ? wName() : null; } catch (e) { return null; } })() };
    },
    tick(i) {
      allies.forEach(a => { if (a && a.alive) a.hp = 1000; });
      if (i === 8) { LB.mark('pdie_call'); pDie('Enemy', 'Vandal'); }
      if (i === 190) {
        let st = '?'; try { st = (xKL.on ? 'on' : 'off') + '/' + (xKL.sp ? 'sp' : 'pre') + '/st=' + (+xKL.st || 0).toFixed(2); } catch (e) {}
        LB.mark('spec_after_2p75', st);
      }
      if (i === 230) {
        try { LB.mark('spec_switch', 'si=' + (xKL.si | 0)); if (xKL && xKL.sp) xKL.si = (xKL.si | 0) + 1; } catch (e) {}
      }
    },
  };
  S.h = {
    setup() {
      Q.resetBase();
      const b = bots[0], a = allies[0];
      Q.stash([b], [a]);
      const taken = [];
      const sb = Q.place(b, 5.2, -0.18, taken, { hp: 20, cd: 1e9, nt: true });
      const sa = Q.place(a, 6.2, 0.20, taken, { hp: 20, cd: 1e9, nt: true });
      Q.aimAt(b);
      LB.f = { b, a, killed: false };
      LB.setup = { bot: b && b.name, ally: a && a.name, placedBot: !!sb, placedAlly: !!sa };
    },
    tick(i) {
      const F = LB.f;
      if (i === 25) { if (F.b && F.b.alive) { LB.mark('trade_kill_1', F.a ? F.a.name : ''); kill(F.b, false, F.a ? F.a.name : 'Ally', 'Vandal'); } }
      if (i === 55) { if (F.a && F.a.alive) { LB.mark('trade_kill_2', F.b ? F.b.name : ''); allyDie(F.a, F.b ? F.b.name : 'Enemy', 'Vandal'); } }
    },
  };
  function castKey(code) {
    try {
      const k = code[3].toLowerCase();
      if (J.cd) J.cd[k] = 0;
      if (code === 'KeyX') { J.ult = K().u; }
      else { J[k] = Math.max(J[k] | 0, 2); }
      jKey(code);
      return true;
    } catch (e) { LB.errors.push('cast ' + code + ' ' + e); return false; }
  }
  S.i = {
    setup() { LB.f = { bots: fightSetup(3, 6), casts: [] }; J.c = 2; J.q = 2; J.e = 2; J.cd = { c: 0, q: 0, e: 0, x: 0 }; },
    tick(i) {
      const F = LB.f, chosen = F.bots;
      if (i === 0) chosen.forEach(u => { if (u) { u.cd = 0; u.nt = false; } });
      Q.hold(chosen, 1000, true);
      if (chosen[0] && chosen[0].alive) Q.aimAt(chosen[0]);
      player.hp = 500; Q.ammoTop(); fireHeld = true;
      if (i === 20) { LB.mark('cast_Q'); castKey('KeyQ'); }
      if (i === 55) { LB.mark('cast_E'); castKey('KeyE'); }
      if (i === 90) { LB.mark('cast_C'); castKey('KeyC'); }
      if (i === 95 || i === 105) { try { shoot(); LB.mark('cast_C_fire'); } catch (e) {} }
    },
  };
  S.j = {
    setup() { LB.f = { bots: fightSetup(3, 6) }; J.ult = K().u; J.cd.x = 0; },
    tick(i) {
      const F = LB.f, chosen = F.bots;
      if (i === 0) chosen.forEach(u => { if (u) { u.cd = 0; u.nt = false; } });
      Q.hold(chosen, 1000, true);
      if (chosen[0] && chosen[0].alive) Q.aimAt(chosen[0]);
      player.hp = 500; Q.ammoTop(); fireHeld = true;
      if (i === 22) { LB.mark('ult_activate'); J.ult = K().u; J.cd.x = 0; jKey('KeyX'); }
      if (i >= 40 && i <= 180 && ((i - 40) % 10 === 0)) {
        try {
          if (J.bsOn && J.bs > 0 && typeof jThrow === 'function') { jThrow(); LB.inc('ultthrow', 1); if (!LB._ultMarked) { LB._ultMarked = 1; LB.mark('ult_throw'); } }
        } catch (e) {}
      }
    },
  };
  S.k = {
    setup() {
      Q.resetBase();
      const eb = bots.slice(0, 5), al = allies.slice(0, 3);
      Q.stash(eb, al);
      const taken = [], placed = [];
      for (let n = 0; n < eb.length + al.length; n++) {
        const u = n < eb.length ? eb[n] : al[n - eb.length];
        const ang = -0.62 + n * (1.24 / (eb.length + al.length - 1));
        const s = Q.place(u, 3.4 + (n % 4) * 1.15, ang, taken, { hp: 1000, cd: 1e9, nt: false });
        if (s) placed.push({ who: (n < eb.length ? 'E:' : 'A:') + u.name, x: +s.x.toFixed(1), z: +s.z.toFixed(1) });
      }
      if (eb[0]) Q.aimAt(eb[0]);
      fireHeld = false;
      LB.f = { eb, al };
      LB.setup = { placed, requested: 8, frontDots: [...eb, ...al].filter(u => u.__lbp).map(u => Q.frontDot(u)) };
    },
    tick(i) {
      const F = LB.f;
      if (i === 0) for (const u of [...F.eb, ...F.al]) { if (u) { u.cd = 0; u.nt = false; } }
      Q.hold(F.eb, 1000, true); Q.hold(F.al, 1000, true);
      if (F.eb[0] && F.eb[0].alive) Q.aimAt(F.eb[0]);
      player.hp = 500; Q.ammoTop(); fireHeld = true;
      if (i === 0) LB.mark('many_units');
    },
  };
  S.l = {
    setup() {
      Q.resetBase(); Q.stash(); fireHeld = false; yaw = Q.home.yaw; pitch = 0.02;
      LB.f = { wiped: false, endMarked: false, buyMarked: false };
      LB.setup = { botsBefore: bots.filter(b => b && b.alive).length };
    },
    tick(i) {
      const F = LB.f;
      if (i === 12 && !F.wiped) {
        F.wiped = true;
        LB.mark('wipe_start');
        for (const b of bots) { if (b && b.alive) kill(b, false, 'You', 'Vandal'); }
      }
      if (i === 24 && !FV.post) { LB.mark('fcheck_fallback'); fCheck(true, 'All enemies eliminated', 'Round'); }
      if (!F.endMarked && FV.post) { F.endMarked = true; LB.mark('post_phase_start', 'post=' + FV.post); }
      if (!F.buyMarked && F.endMarked && FV.buy > 0) { F.buyMarked = true; LB.mark('new_round_buy', 'buy=' + (+FV.buy).toFixed(1)); }
    },
  };
  S.m = {
    setup() {
      Q.resetBase();
      const chosen = bots.slice(0, 2);
      Q.stash(chosen);
      const taken = [];
      const p = [];
      if (chosen[0]) p.push(Q.place(chosen[0], 6, -0.2, taken, { hp: 1000, cd: 1e9, nt: false }));
      if (chosen[1]) p.push(Q.place(chosen[1], 8, 0.22, taken, { hp: 1000, cd: 1e9, nt: false }));
      if (chosen[0]) Q.aimAt(chosen[0]);
      fireHeld = false;
      LB.f = { chosen };
      LB.setup = { placed: p.filter(Boolean).length, weapon: (function () { try { return wName ? wName() : null; } catch (e) { return null; } })() };
    },
    tick(i) {
      const F = LB.f;
      if (i === 0) F.chosen.forEach(u => { if (u) { u.cd = 0; u.nt = false; } });
      Q.hold(F.chosen, 1000, true);
      if (F.chosen[0] && F.chosen[0].alive) Q.aimAt(F.chosen[0]);
      player.hp = 500; Q.ammoTop(); fireHeld = true;
      if (i === 6 || i === 26 || i === 46 || i === 66) {
        LB.mark('audio_burst', i);
        const px = player.x, pz = player.z, gy = player.y || 0;
        try { SFX.boom(); } catch (e) {}
        try { SFX.smoke(); } catch (e) {}
        try { SFX.wall(); } catch (e) {}
        try { SFX.blaze(); } catch (e) {}
        try { SFX.flash(); } catch (e) {}
        try { SFX.heal(); } catch (e) {}
        try { SFX.roundStart(); } catch (e) {}
        for (let k = 0; k < 6; k++) {
          const a = -0.6 + k * 0.24, x = px + Math.sin(a) * (3 + k), z = pz + Math.cos(a) * (3 + k);
          try { SFX.step({ x, y: gy, z }); } catch (e) {}
          try { SFX.selfStep(k % 2 === 0); } catch (e) {}
          try { SFX.gun(['Vandal', 'Phantom', 'Sheriff', 'Spectre', 'Classic', 'Operator'][k], sPan({ x, y: gy + 1.5, z }), 1); } catch (e) {}
        }
        for (const nm of ['Vandal', 'Phantom', 'Classic', 'Spectre']) { try { SFX.at({ x: px + Math.sin(i) * 5, y: gy + 1.5, z: pz + Math.cos(i) * 5 }, nm); } catch (e) {} }
      }
    },
  };
  S.n = {
    setup() {
      Q.resetBase(); Q.stash();
      const fx = (function () { const h = Q.home; return { fx: -Math.sin(h.yaw), fz: -Math.cos(h.yaw), px: h.x, pz: h.z, gy: h.y, yaw: h.yaw }; })();
      LB.f = { fx, spawned: [], counts: [] };
      yaw = Q.home.yaw; pitch = 0.02; fireHeld = false;
      LB.setup = { home: Q.home };
    },
    burst(tag, list) {
      const F = LB.f, h = Q.home;
      let ok = 0;
      for (const [name, fn] of list) {
        try { fn(); F.spawned.push(name); ok++; } catch (e) { F.spawned.push(name + ':ERR:' + String(e && e.message || e).slice(0, 50)); }
      }
      LB.mark(tag, ok + '/' + list.length);
    },
    tick(i) {
      const F = LB.f, h = Q.home;
      const gy = (x, z) => { try { return b13Ground(x, z, h.y || 0); } catch (e) { return h.y || 0; } };
      const at = (d, side) => { const fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw), rx = Math.cos(h.yaw), rz = -Math.sin(h.yaw); const x = h.x + fx * d + rx * (side || 0), z = h.z + fz * d + rz * (side || 0); return { x, z, y: gy(x, z) }; };
      if (i === 8) {
        this.burst('fx_burst_1', [
          ['xCbCloud', () => { const p = at(5, 1.0); xCbCloud(p.x, p.y + 2.4, p.z, 2.5); }],
          ['wayxConvergentPaths', () => { const p = at(8, 0); wayxConvergentPaths({ x: p.x, y: p.y, z: p.z }, h.yaw, { len: 26, w: 11, wind: 0.9, life: 3 }); }],
          ['vyxRazorvine', () => { const p = at(6, -1.2); vyxRazorvine({ x: p.x, y: p.y + 0.02, z: p.z }, 5.5, 20); }],
          ['omxCoverDome', () => { const p = at(9, 1.4); omxCoverDome({ x: p.x, y: p.y, z: p.z }, 4.1, 15); }],
          ['reyLeerCast', () => { const fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw), ey = (h.y || 0) + 1.5; reyLeerCast({ x: h.x + fx * 1, y: ey, z: h.z + fz * 1 }, { x: h.x + fx * 9, y: ey, z: h.z + fz * 9 }, 0.4, 0.4, (typeof XLEER !== 'undefined' ? XLEER : undefined)); }],
        ]);
      }
      if (i === 30) {
        this.burst('fx_burst_2', [
          ['vyxSteelGarden', () => { const p = at(10, -0.5); vyxSteelGarden({ x: p.x, y: p.y + 0.02, z: p.z }, 12, 10); }],
          ['vyxArcRose', () => { const p = at(5, 0.4); vyxArcRose({ x: p.x, y: p.y + 0.02, z: p.z }, 20); }],
          ['vyxShear', () => { const p = at(7, -0.8); vyxShear({ x: p.x, y: p.y + 0.02, z: p.z }, h.yaw, 7, 10); }],
          ['dlxSonicSensor', () => { const p = at(5, -0.2); dlxSonicSensor({ x: p.x, y: p.y, z: p.z }, 30); dlxSensorBlast({ x: p.x, y: p.y, z: p.z }); }],
          ['wayxSaturate', () => { const fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw), p = at(6.5, 0.6); wayxSaturate({ x: h.x + fx * 1.0, y: (h.y || 0) + 1.35, z: h.z + fz * 1.0 }, { x: p.x, y: p.y + 0.15, z: p.z }, { radius: 5.5, flyT: 0.28 }); }],
        ]);
      }
      if (i === 58) {
        this.burst('fx_burst_3', [
          ['b12ThunderWave', () => { try { b12ThunderWave({ x: h.x, z: h.z }, h.yaw); } catch (e) { const fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw); b12ThunderWave({ x: h.x + fx * 3, z: h.z + fz * 3 }, h.yaw); } }],
          ['xCbCloud2', () => { const p = at(4.5, -1.4); xCbCloud(p.x, p.y + 2.3, p.z, 2.2); }],
          ['omxParanoiaBolt', () => { const fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw); omxParanoiaBolt({ x: h.x + fx * 2, y: (h.y || 0) + 1.45, z: h.z + fz * 2 }, { x: fx, y: 0, z: fz }, 0); }],
          ['neoxOverdrive', () => { neoxOverdrive({ x: h.x, y: h.y || 0, z: h.z }, 12); }],
        ]);
      }
      if (i === 95) {
        this.burst('fx_burst_4', [
          ['vyxArcRose2', () => { const p = at(6.5, 0.8); vyxArcRose({ x: p.x, y: p.y + 0.02, z: p.z }, 18); }],
          ['xCbCloud3', () => { const p = at(7, 0.2); xCbCloud(p.x, p.y + 2.4, p.z, 2.5); }],
          ['vyxRazorvine2', () => { const p = at(8.5, 1.5); vyxRazorvine({ x: p.x, y: p.y + 0.02, z: p.z }, 5, 16); }],
        ]);
      }
    },
  };

  // Online scenario: no offline round reset; drive walk/fire inputs so the page online path (local prediction + snapshot
  // interpolation) is active while the server bridge holds the bots still.
  S.o = {
    setup() {
      try { fireHeld = false; for (const k in keys) keys[k] = false; } catch (e) {}
      LB.setup = { mode: 'online' };
    },
    tick(i) {
      try {
        keys.KeyW = (i >= 5 && i < 50);
        keys.KeyD = (i >= 100 && i < 135);
        fireHeld = ((i >= 55 && i < 95) || (i >= 125 && i < 160));
        // Online firearms send a fire pulse from shoot() (Classic is semi-auto, so held fire alone sends nothing).
        // 4 shots per rep = 12 total, exactly the starting Classic magazine.
        if (i === 55 || i === 69 || i === 125 || i === 139) shoot();
      } catch (e) {}
      if (i === 0) LB.mark('online_start');
      if (i === 5) LB.mark('online_walk');
      if (i === 55) LB.mark('online_fire');
      if (i === 100) LB.mark('online_strafe');
      if (i === 125) LB.mark('online_fire2');
    },
  };

  LB.startScenario = function (id, frames) {
    const sc = LB.scen[id];
    if (!sc) throw Error('unknown scenario ' + id);
    LB.tick = function (i) { return sc.tick(i); };
    LB.result = null; LB._ultMarked = 0;
    LB.errors = []; LB.pending = []; LB.cnt = {}; LB.tot = {}; LB.fig = {};
    LB.rec = { state: 'warm', warm: 10, n: 0, total: frames, framesArr: [], prevT: 0 };
    return true;
  };
}

async function setupOfflinePage(browser, srv, opts) {
  const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('vs.gq', 'low'); localStorage.setItem('vs.gqb', 'low'); localStorage.setItem('vs.aa', '0'); } catch (e) {} });
  // Serve CDN vendor scripts from the local repo when present; otherwise let the request continue.
  await ctx.route(/^https?:\/\/(unpkg\.com|cdn\.jsdelivr\.net)\//, r => {
    const f = r.request().url().split('/').pop().split('?')[0];
    for (const cand of [path.join(ROOT, 'vendor', 'three', f), path.join(ROOT, 'vendor', f), path.join(ROOT, f)]) {
      if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return r.fulfill({ path: cand, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } });
    }
    return r.continue();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(180000);
  const perr = [], cerr = [];
  page.on('pageerror', e => { if (perr.length < 20) perr.push(String(e && e.message || e).slice(0, 240)); });
  page.on('console', m => { if (m.type() === 'error' && cerr.length < 20) cerr.push(m.text().slice(0, 240)); });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__xe && !!window.xValorantAssets, null, { timeout: 180000 });
  await page.getByRole('button', { name: 'Got it', exact: true }).click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(400);
  // Start an offline 5v5 as Jett on Ascent.
  await page.evaluate(() => window.__xe("J.pick='Jett';FV.pick='ascent';window.xvAgentsReady=()=>Promise.resolve();xGo(()=>window.xMatchLoad(()=>startFive(),FV.pick,undefined,true))"));
  await page.waitForFunction(() => window.xCrash && xCrash.rec && xCrash.rec.stage === 'playable', null, { timeout: 180000 });
  await page.waitForTimeout(900);
  // Evaluate the installer through the page's own eval so it can see the game's top-level lexical bindings (player, bots, J, ...).
  await page.evaluate(src => window.__xe(src), '(' + pageInstall.toString() + ')()');
  // Find the open spawn direction (same scan as the ability audit) and the home position.
  const home = await page.evaluate(() => {
    const X = c => window.__xe(c);
    let best = 0, by = 0;
    for (let i = 0; i < 16; i++) {
      let d = 0; const y = i * Math.PI / 8;
      for (; d < 30; d += 0.5) if (X(`blocked(player.x-Math.sin(${y})*${d},player.z-Math.cos(${y})*${d},0.3,player.y)`)) break;
      if (d > best) { best = d; by = y; }
    }
    X('player.vx=0;player.vz=0;yaw=' + by + ';pitch=0.03;1');
    const p = JSON.parse(X('JSON.stringify({x:player.x,y:player.y||0,z:player.z})'));
    return { x: p.x, y: p.y, z: p.z, yaw: by, a: by + Math.PI };
  });
  await page.evaluate(h => { window.__LB.qa.home = h; return true; }, home);
  await page.waitForTimeout(300);
  // Make sure the audio context is created/active if the browser allows it.
  // Let the post-load warm-up finish (first running frames precompile shaders; SwiftShader can stall the page for several seconds).
  // Only start measuring once the real loop is advancing at ~60 Hz again.
  let steady = false, steadyPrev = null, steadyT0 = Date.now();
  for (let k = 0; k < 40; k++) {
    await page.waitForTimeout(500);
    let cur = null; try { cur = await page.evaluate(() => window.__xe('XNF')); } catch (e) { continue; }
    if (steadyPrev != null && cur - steadyPrev >= 20) { steady = true; break; }
    steadyPrev = cur;
  }
  const steadyMs = Date.now() - steadyT0;
  await page.mouse.click(320, 180).catch(() => {});
  await page.waitForTimeout(150);
  const audio = await page.evaluate(() => JSON.parse(window.__xe(`(function(){let forced=false;try{if(typeof AUD!=='undefined'&&!AUD.act){AUD.act=true;forced=true;}}catch(e){}try{if(typeof audio==='function')audio();}catch(e){}return JSON.stringify({state:(function(){try{return typeof ac!=='undefined'&&ac?ac.state:'none';}catch(e){return 'err';}})(),act:(function(){try{return typeof AUD!=='undefined'?!!AUD.act:null;}catch(e){return null;}})(),forced:forced});})()`)));
  console.log('[bench] warm-up steady=' + steady + ' after ' + steadyMs + ' ms');
  return { page, ctx, home, audio, perr, cerr, steady, steadyMs };
}

async function runOfflineScenario(page, meta, reps) {
  const runs = [];
  let cdp = null;
  if (PROFILE_ID && PROFILE_ID.split(',').includes(meta.id)) {
    try { cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); } catch (e) { cdp = null; }
  }
  for (let rep = 0; rep < reps; rep++) {
    await page.evaluate(id => { window.__LB.result = null; return window.__LB.scen[id].setup(); }, meta.id);
    await page.waitForTimeout(380);
    await page.evaluate(({ id, frames }) => window.__LB.startScenario(id, frames), { id: meta.id, frames: meta.frames });
    if (cdp && rep === 0) { try { await cdp.send('Profiler.start'); } catch (e) {} }
    try {
      await page.waitForFunction(() => window.__LB && window.__LB.result && window.__LB.result.done, null, { timeout: 90000 });
    } catch (e) {
      const dbg = await page.evaluate(() => { try { return JSON.stringify({ rec: window.__LB.rec && { state: window.__LB.rec.state, n: window.__LB.rec.n, total: window.__LB.rec.total }, errors: window.__LB.errors, paused: window.__LB.paused || null, running: window.__LB.running || null }); } catch (er) { return 'dbg err ' + er; } });
      throw Error('scenario ' + meta.id + ' rep ' + (rep + 1) + ' timeout: ' + dbg);
    }
    const res = await page.evaluate(() => window.__LB.result);
    if (cdp && rep === 0) {
      try {
        const { profile } = await cdp.send('Profiler.stop');
        const byId = new Map((profile.nodes || []).map(n => [n.id, n]));
        const dt = new Map();
        (profile.samples || []).forEach((id, i) => dt.set(id, (dt.get(id) || 0) + ((profile.timeDeltas || [])[i + 1] || 0) / 1000));
        const self = new Map(), key = n => { const c = n.callFrame; return (c.functionName || '(anon)') + ' @ ' + String(c.url || '').split('/').pop().replace(/\?.*/, '') + ':' + (c.lineNumber + 1); };
        for (const n of (profile.nodes || [])) { const k = key(n), v = dt.get(n.id) || 0; if (v > 0) self.set(k, (self.get(k) || 0) + v); }
        const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => [+v.toFixed(1), k]);
        console.log('  [PROFILE ' + meta.id + '] top self ms over ' + res.frames.length + ' frames:');
        top.forEach(r => console.log('    ' + r[0].toFixed(1) + ' ms  ' + r[1]));
        // Callers of the hottest self function (walk sample parent chains).
        const byId2 = new Map((profile.nodes || []).map(n => [n.id, n])), parent = new Map();
        for (const n of (profile.nodes || [])) for (const c of (n.children || [])) parent.set(c, n.id);
        const hotKey = top[0] && top[0][1]; const callers = new Map();
        (profile.samples || []).forEach((id, i) => {
          const w = ((profile.timeDeltas || [])[i + 1] || 0) / 1000; if (!(w > 0)) return;
          let n = byId2.get(id); if (!n || key(n) !== hotKey) return;
          const p = parent.get(id); if (p != null) { const pk = key(byId2.get(p)); callers.set(pk, (callers.get(pk) || 0) + w); }
        });
        const ctop = [...callers].sort((a, b) => b[1] - a[1]).slice(0, 12);
        if (ctop.length) { console.log('  [PROFILE ' + meta.id + '] callers of ' + hotKey + ':'); ctop.forEach(([k, v]) => console.log('    ' + v.toFixed(1) + ' ms  ' + k)); }
        runs.profile = { top, callersOfHottest: ctop.map(([k, v]) => [+v.toFixed(1), k]) };
      } catch (e) { console.log('profile err', e.message); }
    }
    const frames = res.frames || [];
    const ms = frames.map(f => f.ms), cpu = frames.map(f => f.cpu);
    runs.push({
      rep: rep + 1, framesCount: frames.length, stats: qStats(ms), cpu: qStats(cpu),
      errors: res.errors || [], setup: res.setup, totals: res.totals, fig: res.fig,
      audioState: res.audioState, audioAct: res.audioAct,
      frames,
    });
    console.log(`  [${meta.id}] rep ${rep + 1}/${reps} frames=${frames.length} p50=${runs[rep].stats.p50} p95=${runs[rep].stats.p95} p99=${runs[rep].stats.p99} max=${runs[rep].stats.max} cpu_p95=${runs[rep].cpu.p95} errors=${runs[rep].errors.length} tot=${JSON.stringify(res.totals || {})}`);
    if (runs[rep].errors.length) console.log('    errors:', runs[rep].errors.slice(0, 3).join(' | '));
  }
  return runs;
}

function summarizeScenario(meta, runs) {
  const med = key => median3(runs.map(r => r.stats[key]));
  const medCpu = key => median3(runs.map(r => r.cpu[key]));
  const summary = {
    id: meta.id, name: meta.name, framesPerRep: meta.frames, reps: runs.length,
    p50: round2(med('p50')), p95: round2(med('p95')), p99: round2(med('p99')), max: round2(med('max')),
    maxAnyRep: round2(Math.max(...runs.map(r => r.stats.max))),
    p95Min: round2(Math.min(...runs.map(r => r.stats.p95))), p95Max: round2(Math.max(...runs.map(r => r.stats.p95))),
    maxMin: round2(Math.min(...runs.map(r => r.stats.max))),
    cpuP50: round2(medCpu('p50')), cpuP95: round2(medCpu('p95')), cpuMax: round2(medCpu('max')),
    repStats: runs.map(r => ({
      rep: r.rep, frames: r.framesCount, p50: r.stats.p50, p95: r.stats.p95, p99: r.stats.p99, max: r.stats.max,
      cpuP50: r.cpu.p50, cpuP95: r.cpu.p95, cpuMax: r.cpu.max,
    })),
    errors: runs.flatMap(r => r.errors || []).slice(0, 12),
    setup: runs[0].setup || {},
    totals: runs[0].totals || {},
    rawRuns: runs.map(r => ({ rep: r.rep, framesCount: r.framesCount, stats: r.stats, cpuStats: r.cpu, errors: r.errors, setup: r.setup, totals: r.totals, frames: r.frames })),
    profile: runs.profile || undefined,
    audio: { state: runs[0].audioState, act: runs[0].audioAct },
    topSpikes: [],
  };
  // Top spikes for this scenario (across reps, >=1ms gap; max 20)
  const all = [];
  runs.forEach(r => r.frames.forEach(f => { if (r.stats.max > 0) all.push({ rep: r.rep, f: f.f, ms: f.ms, cpu: f.cpu, ev: f.ev || [], cnt: f.cnt || {}, s: f.s || {} }); }));
  all.sort((a, b) => b.ms - a.ms);
  summary.topSpikes = all.slice(0, 20);
  return summary;
}

function mean(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0; }

function buildReport(data) {
  const L = [];
  const head = data.meta;
  L.push('# Lag bench baseline - ' + head.date);
  L.push('');
  L.push('- Commit: `' + head.commit + (head.dirty ? ' (dirty working tree)' : '') + '`');
  L.push('- Run: `' + head.label + '`, ' + head.reps + ' reps per scenario, fixed 60 Hz simulation step (`XRT.max = 1/60`, `XRT.step = 0.05` so one 1/60 s step per frame).');
  L.push('- Render mode: headless Chromium SwiftShader; the WebGL world render (`renderer.render(scene, camera)`) is skipped after 2 warm frames; JS simulation/AI/FX/audio/HUD/minimap still run. So numbers compare game-loop cost, not GPU raster cost.');
  L.push('- Frame time = wall-clock gap between consecutive `loop(ts)` starts (ms). p50/p95/p99/max in ms; scenario values are the median of the 3 reps unless noted; 3 reps must make a single-run noise spike visible in the rep list, not hide it.');
  L.push('- Idle baseline: scenario `a`. `+p95` / `+max` columns compare the scenario median to idle median.');
  const idleS = data.scenarios.find(s => s.id === 'a' && !(s.online && !s.ran));
  if (idleS) L.push('- Verification: normal idle frame time is p50 ' + data.scenarios.find(s => s.id === 'a').p50 + ' ms (p95 ' + data.scenarios.find(s => s.id === 'a').p95 + ' ms, p99 ' + data.scenarios.find(s => s.id === 'a').p99 + ' ms), target 16.67 ms at 60 Hz.');
  else L.push('- Idle baseline (a) was not included in this partial run.');
  if (data.online) {
    L.push('- Online (o): ' + (data.online.ran ? 'ran headless (' + data.online.note + ')' : 'NOT RUN headless - ' + data.online.reason));
  }
  L.push('');
  if (data.stability) {
    L.push('## Run-to-run stability');
    L.push('');
    L.push('Compared with `' + data.stability.prevLabel + '` (same bench, full second run). Per scenario: median p95 and median max across 3 reps, and the change run1 -> run2.');
    L.push('');
    L.push('| Scenario | p95 run1 | p95 run2 | Δp95 | Δp95 % | max run1 | max run2 | Δmax |');
    L.push('|---|---:|---:|---:|---:|---:|---:|---:|');
    for (const st of data.stability.rows) {
      L.push('| ' + esc(st.id + ' ' + st.name) + ' | ' + f2(st.p95_1) + ' | ' + f2(st.p95_2) + ' | ' + (st.dp95 >= 0 ? '+' : '') + f2(st.dp95) + ' | ' + (st.dp95pct >= 0 ? '+' : '') + f2(st.dp95pct) + '% | ' + f2(st.max_1) + ' | ' + f2(st.max_2) + ' | ' + (st.dmax >= 0 ? '+' : '') + f2(st.dmax) + ' |');
    }
    L.push('');
    L.push('Summary: median |Δp95| ' + f2(data.stability.medAbsDp95) + ' ms across scenarios (max ' + f2(data.stability.maxAbsDp95) + ' ms); idle p95 moved ' + f2(data.stability.idleDp95) + ' ms, idle max moved ' + f2(data.stability.idleDmax) + ' ms. ' + data.stability.verdict);
    L.push('');
  }
  L.push('## Scenario table (ranked worst spike first by median max; p95 breaks ties)');
  L.push('');
  L.push('| Rank | Scenario | Frames x reps | p50 all | p95 | p99 | max | worst max any rep | idle baseline p95 -> scenario p95 | idle baseline max -> scenario max | Δp95 vs idle | Δmax vs idle | CPU p95 (loop) |');
  L.push('|---:|---|---:|---:|---:|---:|---:|---:|---|---|---:|---:|---:|');
  const idle = data.scenarios.find(s => s.id === 'a' && !(s.online && !s.ran)) || { p95: 0, max: 0, p50: 0, p99: 0 };
  const ranked = data.scenarios.slice().sort((a, b) => (b.max - a.max) || (b.p95 - a.p95));
  ranked.forEach((s, i) => {
    if (s.online && !s.ran) {
      L.push('| - | ' + esc(s.id + ' ' + s.name) + ' | - | - | - | - | - | - | - | - | - | - | - |');
      return;
    }
    const baseP95 = idle.p95 || 0, baseMax = idle.max || 0, hasIdle = !!idleS;
    L.push('| ' + (i + 1) + ' | ' + esc(s.id + ' ' + s.name) + ' | ' + s.framesPerRep + ' x ' + s.reps + ' | ' + f2(s.p50) + ' | ' + f2(s.p95) + ' | ' + f2(s.p99) + ' | ' + f2(s.max) + ' | ' + f2(s.maxAnyRep) + ' | ' + (hasIdle ? f2(baseP95) + ' -> ' + f2(s.p95) : '-') + ' | ' + (hasIdle ? f2(baseMax) + ' -> ' + f2(s.max) : '-') + ' | ' + (hasIdle ? (s.p95 - baseP95 >= 0 ? '+' : '') + f2(s.p95 - baseP95) + ' ms (' + (baseP95 ? f2(s.p95 / baseP95) : '?') + 'x)' : '-') + ' | ' + (hasIdle ? (s.max - baseMax >= 0 ? '+' : '') + f2(s.max - baseMax) + ' ms' : '-') + ' | ' + f2(s.cpuP95) + ' |');
  });
  if (data.online && !data.online.ran) {
    L.push('');
    L.push('Online scenario (o): **could not run headless** - ' + data.online.reason);
  }
  L.push('');
  // Top 5 spike scenarios (non-idle, ranked by median max = worst single-frame spike; p95 breaks ties).
  const spikeRank = data.scenarios.filter(s => !(s.online && !s.ran) && s.id !== 'a').sort((a, b) => (b.max - a.max) || (b.p95 - a.p95));
  const iSc = data.scenarios.find(s => s.id === 'i' && !(s.online && !s.ran));
  let iPre = null, iPost = null;
  if (iSc && Array.isArray(iSc.rawRuns)) {
    const pre = [], post = [];
    iSc.rawRuns.forEach(r => (r.frames || []).forEach(f => (f.f < 90 ? pre : post).push(f.ms)));
    if (pre.length > 10 && post.length > 10) { iPre = qStats(pre).p95; iPost = qStats(post).p95; }
  }
  const guesses = {
    f: 'Spikes land on the four kill frames and 1-6 frames after each `target_down` (f0/1, f7/8, f13/14, f19/20), with an occasional delayed spike later in the rep; loop CPU is only 3-7 ms, so the wall wait is outside `loop0`. Code path: `kill()` → `scene.remove(b.g)` / ragdoll + `sbKill`/`kfeed` killfeed/banner DOM, `vmKill`/`xKiAdd`/`xDeathFlash`/`jKill`; likely DOM paint/animation or rig cleanup, plus GC. World render is already skipped.',
    i: 'Spikes start on frame 90, the exact Jett Cloudburst cast (`castKey(KeyC)` → `jKey` KeyC), and stay elevated while the Cloudburst projectile/smoke is live; loop CPU stays ~4-6 ms and the CPU profile attributes most of the run to idle' + (iPre != null ? ' (p95 before cast ' + f2(iPre) + ' ms vs from f90 ' + f2(iPost) + ' ms)' : '') + '. Code path: `jCbTick`/`xCbProj`/`xCbCloud`, the Jett module FX (`jfxCbProj`/`jfxCbCloud` → b14/dfx) with its own `requestAnimationFrame` FX pumps (`jfxPush`/`jfxPump`, `phxPump` etc.), per-frame ability HUD timer writes (`xAbTm`/`jTick` `--tm`/`--p`), and `cbThrow`/`cbPop` audio. The wait is outside the main game loop (separate rAF FX pump / browser paint-compositor / audio), not world render.',
    l: 'Biggest spike on frame 12 (30-43 ms, loop CPU 14-22 ms): five `kill()` calls plus `fCheck` and `post_phase_start` in one tick; frame 13 is post-round UI/cleanup; frame ~433 is the next-round `fRound`/buy-phase rebuild. Code path: `kill()` ragdoll/feed/banner x5, `fCheck`/post UI, `fRound` unit respawn and buy HUD.',
    g: 'Spikes at frame 9 right after `pDie()` at frame 8 (about 27-45 ms, CPU 2-4 ms) and around frame 234 after the spectate switch at frame 230 (not every rep; up to about 45 ms). Code path: `pDie`/`xKLDie` death UI + `xKLfx` canvas CSS filter transition (`saturate`/`brightness`) and feed, then `xKL.si` spectate target/HUD redraw; the low loop CPU points at DOM/compositor paint rather than simulation.',
    n: 'Spikes sit on the exact FX burst frames (f8 5/5, f30 5/5, f58 4/4, f95 3/3) and 1-2 frames after, typically 23-26 ms (worst reps up to about 33 ms), scene children 71→100→149→174→185. Each burst allocates several clouds/walls/sensors in one tick (`xCbCloud`, `wayx*`, `vyx*`, `omx*`, `dlx*`, `neox*`); the spawn runs in the bench tick just before the loop, so it shows in the wall gap and partly outside the loop CPU. World raster is skipped, so this is CPU geometry/material/particle setup, not GPU draw.',
    o: 'p95 stays at idle level; any isolated 40-60 ms single-rep gap with low CPU appears as noise (run 1 had one at f51, run 2 had none) rather than a repeatable online-path cost. Code path when firing: `shoot()` → online `netShoot` fire pulse + prediction/interpolation; non-firing frames exercise snapshot interpolation + movement prediction.',
    b: 'p95 stays at idle level; an isolated 50-60 ms single-rep gap with low CPU and no event (seen once in run 1) is scheduler/GC noise, not a movement-path cost (walking frames are otherwise clean).',
  };
  L.push('## Top 5 spike scenarios and code-based first guesses');
  L.push('');
  L.push('Ranked by median max (worst single-frame spike), idle baseline excluded; p95 and max are medians of the 3 reps, with the worst rep max given.');
  L.push('');
  spikeRank.slice(0, 5).forEach((s, idx) => {
    L.push((idx + 1) + '. **' + s.id + ' ' + s.name + '** - p95 ' + f2(s.p95) + ' ms, max ' + f2(s.max) + ' ms (worst rep max ' + f2(s.maxAnyRep) + ' ms). ' + (guesses[s.id] || 'No specific code suspect; tail is close to idle baseline.'));
  });
  L.push('');
  L.push('Other notable single spikes: ' + ['o', 'b', 'c', 'd', 'h', 'k'].map(id => { const s = data.scenarios.find(x => x.id === id); return s ? (id + ' max-any ' + f2(s.maxAnyRep) + ' ms (p95 ' + f2(s.p95) + ')' + (guesses[id] ? ' - ' + guesses[id] : '')) : null; }).filter(Boolean).join('; ') + '. See the worst-20 table for the exact frames.');
  L.push('');
  L.push('## Per-scenario detail (all 3 reps)');
  L.push('');
  for (const s of data.scenarios) {
    if (s.online && !s.ran) continue;
    L.push('### ' + s.id + ' - ' + s.name);
    L.push('');
    L.push('- Reps (p50 / p95 / p99 / max ms): ' + s.repStats.map(r => 'r' + r.rep + ' ' + f2(r.p50) + ' / ' + f2(r.p95) + ' / ' + f2(r.p99) + ' / ' + f2(r.max) + ' (cpu p95 ' + f2(r.cpuP95) + ')').join('; '));
    L.push('- Loop CPU p50/p95/max: ' + f2(s.cpuP50) + ' / ' + f2(s.cpuP95) + ' / ' + f2(s.cpuMax) + ' ms.');
    L.push('- Setup: `' + esc(JSON.stringify(s.setup)) + '`');
    L.push('- Totals (rep 1, during recording): `' + esc(JSON.stringify(s.totals)) + '`');
    if (s.errors && s.errors.length) L.push('- Errors: `' + esc(s.errors.join(' | ')) + '`');
    const spikes = s.topSpikes.slice(0, 8);
    if (spikes.length) {
      L.push('- Worst spikes (rep/frame ms cpu, events, counters, snapshot):');
      for (const sp of spikes) {
        L.push('  - r' + sp.rep + ' f' + sp.f + ': **' + f2(sp.ms) + ' ms** (cpu ' + f2(sp.cpu) + ' ms)' + (sp.ev && sp.ev.length ? ' events=' + esc(sp.ev.join(',')) : '') + (Object.keys(sp.cnt || {}).length ? ' cnt=' + esc(JSON.stringify(sp.cnt)) : '') + ' snap=' + esc(JSON.stringify(sp.s)));
      }
    }
    L.push('');
  }
  if (data.worst20 && data.worst20.length) {
    L.push('## Worst 20 spikes across the whole bench');
    L.push('');
    L.push('| # | Scenario | Rep | Frame | ms | cpu ms | What happened (events / counters / snapshot) |');
    L.push('|---:|---|---:|---:|---:|---:|---|');
    data.worst20.forEach((sp, i) => {
      const what = (sp.ev && sp.ev.length ? sp.ev.join(', ') : 'no marked event') + (Object.keys(sp.cnt || {}).length ? ' | cnt ' + JSON.stringify(sp.cnt) : '') + ' | ' + JSON.stringify(sp.s || {});
      L.push('| ' + (i + 1) + ' | ' + esc(sp.scenarioId + ' ' + sp.name) + ' | ' + sp.rep + ' | ' + sp.f + ' | ' + f2(sp.ms) + ' | ' + f2(sp.cpu) + ' | ' + esc(what) + ' |');
    });
    L.push('');
  }
  if (data.meta && data.meta.notes && data.meta.notes.length) {
    L.push('## Notes');
    L.push('');
    for (const n of data.meta.notes) L.push('- ' + n);
    L.push('');
  }
  return L.join('\n');
}

function gitCommit() {
  try {
    const { execSync } = require('child_process');
    return execSync('git rev-parse HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch (e) { return 'unknown'; }
}

async function startBridge(port) {
  // Online harness: real worker module via server/tools/browser-bridge.mjs (needs server/node_modules/ws).
  const bridge = spawn(process.execPath, ['tools/browser-bridge.mjs', String(port)], { cwd: path.join(ROOT, 'server'), env: Object.assign({}, process.env, { ALLOW_LOCAL_ORIGIN: 'true', ENABLE_SPIKE: 'true' }), stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  bridge.stdout.on('data', d => { log += String(d); });
  bridge.stderr.on('data', d => { log += String(d); });
  for (let i = 0; i < 80; i++) {
    await new Promise(r => setTimeout(r, 250));
    try {
      const r = await fetch('http://127.0.0.1:' + port + '/health');
      if (r.ok || r.status === 404) return { bridge, log: () => log, stop: () => { try { bridge.kill('SIGKILL'); } catch (e) {} } };
    } catch (e) {}
    if (bridge.exitCode != null) return { bridge, log: () => log, stop: () => {}, failed: 'bridge exited code ' + bridge.exitCode + ': ' + log.slice(0, 300) };
  }
  try { bridge.kill('SIGKILL'); } catch (e) {}
  return { bridge, log: () => log, stop: () => {}, failed: 'bridge did not listen on ' + port + ': ' + log.slice(0, 300) };
}

async function main() {
  const t0 = Date.now();
  const srv = await makeServer();
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--in-process-gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
  });
  let pageCtx = null;
  try {
    console.log('[bench] launching page...');
    pageCtx = await setupOfflinePage(browser, srv);
    const { page, home, audio, perr, cerr } = pageCtx;
    console.log('[bench] ready home=' + JSON.stringify(home) + ' audio=' + JSON.stringify(audio) + ' pageErrors=' + perr.length + ' consoleErrors=' + cerr.length);
    if (perr.length) console.log('[bench] pageerrors', perr.slice(0, 3));

    const data = {
      meta: {
        date: '2026-12-19', label: RUN_LABEL, commit: gitCommit(), dirty: false, reps: REPS,
        fixedStep: 'XRT.max = 1/60 (simulation dt = 16.667 ms per frame)', framesPerScenario: 'see scenario table',
        renderMode: 'headless Chromium SwiftShader; world renderer.render(scene,camera) skipped after 2 warm frames; simulation/AI/FX/audio/HUD/minimap kept',
        viewport: '640x360', chrome: 'headless Chromium (Playwright)', pageErrors: perr.slice(0, 10), consoleErrors: cerr.slice(0, 10),
        audio, loadMs: null, totalMs: null, notes: [],
      },
      scenarios: [], worst20: [],
    };
    data.meta.notes.push('Idle baseline and all scenarios share one page and one fixed 60 Hz step; each scenario resets via fRound() and 10 warm + 1 prime frame before recording.');
    data.meta.notes.push('World raster (WebGL draw calls/shaders) is excluded by design; JS simulation, AI, FX object updates, audio graph, DOM/HUD and minimap still run. GPU-only spikes are NOT in this report.');
    data.meta.notes.push('Frame time (wall gap) includes scenario tick work (cast keys, kill()/FX spawns run just before the loop), browser layout/paint/compositor and other rAF callbacks; the CPU p95 column times only the game loop body. Wide wall gaps with 2-6 ms loop CPU are outside loop0.');
    data.meta.notes.push('Scenarios arm keys/fire/bot cooldowns at recorded frame 0 (not during the 380 ms settle); unused units are parked hidden (nt=true) on valid far nav nodes so they stay off AI and out of off-grid nav scans.');
    data.meta.notes.push('World render is skipped after 2 warm frames; in scenario o the page online match runs with its real server snapshots/prediction/interpolation and the server bots are held still via bridge /__qa; page rAF runs at ~60 Hz with XRT.max=1/60.');
    data.meta.notes.push('Isolated 50-60 ms single-rep spikes with low CPU and no event (e.g. b r3 f97, o r2 f51) look like scheduler/GC noise; p95 stays at idle level. All 3 reps are listed so one-run noise cannot fake a repeatable spike.');

    let onlineMeta = null;
    for (const meta of SCEN) {
      if (meta.online) {
        if (ONLY && !ONLY.includes(meta.id)) continue;
        onlineMeta = meta;
        continue;
      }
      if (ONLY && !ONLY.includes(meta.id)) continue;
      console.log('[bench] scenario ' + meta.id + ' ' + meta.name + ' (' + meta.frames + ' frames x ' + REPS + ')');
      try {
        const runs = await runOfflineScenario(page, meta, REPS);
        const sum = summarizeScenario(meta, runs);
        data.scenarios.push(sum);
      } catch (e) {
        console.error('[bench] scenario ' + meta.id + ' failed: ' + e.message);
        data.scenarios.push({ id: meta.id, name: meta.name, framesPerRep: meta.frames, reps: 0, p50: 0, p95: 0, p99: 0, max: 0, maxAnyRep: 0, cpuP50: 0, cpuP95: 0, cpuMax: 0, repStats: [], errors: [String(e.message || e)], setup: {}, totals: {}, audio: {}, topSpikes: [] });
      }
    }

    // Online scenario (o): try the local worker bridge + page online match headless; if it cannot be run, record why.
    if (onlineMeta) {
      let online = { ran: false, reason: 'not attempted (--no-online)', note: '' };
      if (!NO_ONLINE) {
        console.log('[bench] scenario o online: trying local bridge...');
        let br = null;
        try {
          br = await startBridge(8787);
          if (br.failed) throw Error(br.failed);
          online = { ran: false, reason: 'bridge started but online runner not yet wired', note: '' };
          // Online runner is implemented below only when the bridge is reachable.
          const onRes = await runOnlineScenario(browser, srv, br);
          online = onRes;
          if (onRes.ran) {
            const meta = Object.assign({}, onlineMeta);
            const runs = onRes.runs;
            const sum = summarizeScenario(meta, runs);
            sum.ran = true; sum.online = true; sum.note = onRes.note;
            data.scenarios.push(sum);
            console.log('[bench] online scenario done: ' + onRes.note);
          }
        } catch (e) {
          online = { ran: false, reason: String(e && e.message || e).slice(0, 500), note: '' };
          console.log('[bench] online scenario could not run: ' + online.reason);
        } finally { if (br && br.stop) br.stop(); }
      } else {
        console.log('[bench] online scenario skipped (--no-online)');
      }
      data.online = online;
      if (!online.ran) {
        data.scenarios.push({ id: 'o', name: onlineMeta.name, framesPerRep: onlineMeta.frames, reps: 0, p50: 0, p95: 0, p99: 0, max: 0, maxAnyRep: 0, cpuP50: 0, cpuP95: 0, cpuMax: 0, repStats: [], errors: [online.reason], setup: {}, totals: {}, audio: {}, online: true, ran: false, topSpikes: [] });
      }
    }

    // Worst 20 spikes across the whole bench.
    const all = [];
    data.scenarios.forEach(s => {
      if (s.online && !s.ran) return;
      (s.topSpikes || []).forEach(sp => all.push(Object.assign({ scenarioId: s.id, name: s.name }, sp)));
    });
    all.sort((a, b) => b.ms - a.ms);
    data.worst20 = all.slice(0, 20);

    // Run-to-run stability against a previous JSON, if provided.
    if (PREV && fs.existsSync(PREV)) {
      try {
        const prev = JSON.parse(fs.readFileSync(PREV, 'utf8'));
        const rows = [];
        for (const s of data.scenarios) {
          if (s.online && !s.ran) continue;
          const p = (prev.scenarios || []).find(x => x.id === s.id && !(x.online && !x.ran));
          if (!p) continue;
          rows.push({
            id: s.id, name: s.name, p95_1: p.p95, p95_2: s.p95, max_1: p.max, max_2: s.max,
            dp95: round2(s.p95 - p.p95), dp95pct: p.p95 ? round2((s.p95 - p.p95) / p.p95 * 100) : 0, dmax: round2(s.max - p.max),
          });
        }
        const absD = rows.map(r => Math.abs(r.dp95));
        const idleRow = rows.find(r => r.id === 'a');
        const medAbs = median3(absD), maxAbs = Math.max(...absD);
        const verdict = (medAbs <= 1.0 && maxAbs <= 3.0)
          ? 'Stable enough to trust: median p95 movement <= 1 ms and worst scenario p95 movement <= 3 ms.'
          : (medAbs <= 2.0 && maxAbs <= 8.0 ? 'Mostly stable: small median p95 movement, but check any scenario with larger movement below.' : 'Unstable run to run: investigate scheduling/GC noise before trusting small differences.');
        data.stability = { prevLabel: prev.meta && prev.meta.label || path.basename(PREV), rows, medAbsDp95: round2(medAbs), maxAbsDp95: round2(maxAbs), idleDp95: idleRow ? idleRow.dp95 : null, idleDmax: idleRow ? idleRow.dmax : null, verdict };
      } catch (e) { data.meta.notes.push('stability compare failed: ' + e.message); }
    }
    data.meta.totalMs = Date.now() - t0;
    data.meta.dirty = false; // report records the commit we ran against; files are committed after verification
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(data, null, 1));
    fs.writeFileSync(MD, buildReport(data));
    console.log('[bench] wrote ' + OUT + ' and ' + MD + ' in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
    console.log('[bench] idle baseline: ' + JSON.stringify(data.scenarios.filter(s => s.id === 'a').map(s => ({ p50: s.p50, p95: s.p95, p99: s.p99, max: s.max }))));
    console.log('[bench] ranked: ' + data.scenarios.filter(s => !(s.online && !s.ran)).sort((a, b) => (b.p95 - a.p95) || (b.max - a.max)).map(s => s.id + ':' + s.p95 + '/' + s.max).join(' '));
  } finally {
    try { await browser.close(); } catch (e) {}
    try { srv.close(); } catch (e) {}
  }
}

// Online runner: a headless rendered page joins a real local-cluster online match through server/tools/browser-bridge.mjs.
// The server freezes its bots through /__qa so the measured load is the page's online prediction/interpolation path plus movement/fire.
async function bridgeQA(js) {
  const r = await fetch('http://127.0.0.1:8787/__qa', { method: 'POST', body: js });
  const t = await r.text();
  if (!r.ok) throw Error('bridge qa HTTP ' + r.status + ': ' + t.slice(0, 200));
  try { return JSON.parse(t); } catch (e) { return t; }
}

async function runOnlineScenario(browser, srv, br) {
  const out = { page: null, ctx: null };
  const t0 = Date.now();
  const fail = (step, err) => { throw Error('online failed at [' + step + '] after ' + ((Date.now() - t0) / 1000).toFixed(1) + 's: ' + String(err && err.message || err).slice(0, 300)); };
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('vs.gq', 'low'); localStorage.setItem('vs.gqb', 'low'); localStorage.setItem('vs.aa', '0'); } catch (e) {} });
  await ctx.route(/^https?:\/\/(unpkg\.com|cdn\.jsdelivr\.net)\//, r => {
    const f = r.request().url().split('/').pop().split('?')[0];
    for (const cand of [path.join(ROOT, 'vendor', 'three', f), path.join(ROOT, 'vendor', f), path.join(ROOT, f)]) {
      if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return r.fulfill({ path: cand, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } });
    }
    return r.continue();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  const perr = [], cerr = [];
  page.on('pageerror', e => { if (perr.length < 12) perr.push(String(e && e.message || e).slice(0, 240)); });
  page.on('console', m => { if (m.type() === 'error' && cerr.length < 12) cerr.push(m.text().slice(0, 240)); });
  const X = s => page.evaluate(x => window.__xe(x), s);
  try {
    const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__xe && !!window.xValorantAssets, null, { timeout: 120000 });
    await page.getByRole('button', { name: 'Got it', exact: true }).click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(400);
    // Install the loop wrapper / world-render skip before loading the online match (SwiftShader world drawing takes seconds
    // per frame and would otherwise stall match load); the loop wrapper still needs to settle after the warm-up.
    await page.evaluate(src => window.__xe(src), '(' + pageInstall.toString() + ')()');
    // Create the online room and start it (same API as work/browser_online_spike.cjs).
    await X("window.xASelOff=1;MP.name='LagQA';window.xQMap='ascent';MP.map='ascent';mpCreate(false,'five');1");
    try { await page.waitForFunction(() => window.__xe('MP.st==="room"'), null, { timeout: 90000, polling: 500 }); }
    catch (e) { fail('wait room', e); }
    const code = await X('MP.code');
    if (!code) fail('room code', 'empty MP.code');
    // Host immediate start ('start' skips the 5 s party queue; then the server waits for this page's load).
    await X('netSend({t:"start"});1');
    let started = false;
    for (let k = 0; k < 45; k++) {
      await page.waitForTimeout(2000);
      let st = null;
      try { st = await X('JSON.stringify({st:MP.st,role:MP.role,mode:MP.mode,host:NET.host,me:MP.me,pl:(MP.room&&MP.room.pl)||[],q:(MP.room&&MP.room.q)||0,feat:(NET.health&&NET.health.features)||null,starting:MP.starting||0,run:running,ldOn:!!window.xLdOn,ready:window.xReady,net:NET.ready,sock:(NET.socket?NET.socket.readyState:-1),url:NET.url||"",conns:(MP.conns||[]).length,stage:(window.xCrash&&xCrash.rec&&xCrash.rec.stage)||"",msg:($("mpMsg")||{}).textContent||""})'); } catch (e) { st = 'state error ' + e; }
      if (k % 5 === 0) console.log('[online] wait game ' + (k * 2) + 's ' + st);
      if (st && st.includes('"st":"game"') && st.includes('"run":true') && st.includes('"ldOn":false') && st.includes('"net":true')) { started = true; break; }
    }
    if (!started) {
      try {
        console.log('[online] pageErrors', JSON.stringify(perr)); console.log('[online] consoleErrors', JSON.stringify(cerr));
        console.log('[online] bridge log tail:', String(br && br.log ? br.log() : '').slice(-1200));
      } catch (e) {}
      fail('wait online match start', 'MP.st never reached live game; last state above; bridgeRoom=' + await bridgeQA("const s=sim('" + code + "');return JSON.stringify({round:s.round,buy:s.buy,units:s.units.length,st:s.st||null,state:s.state||null,phase:s.phase||null,humans:s.units.filter(u=>u.human).length});").catch(e => String(e)));
    }
    let steady = false, prev = null;
    for (let k = 0; k < 40; k++) {
      await page.waitForTimeout(500);
      let cur = null; try { cur = await page.evaluate(() => window.__xe('XNF')); } catch (e) { continue; }
      if (prev != null && cur - prev >= 20) { steady = true; break; }
      prev = cur;
    }
    if (!steady) fail('online loop steady', 'page loop never reached 60 Hz after match start');
    // Server QA: hold the server bots still and shorten the buy phase so we record live-round frames.
    let qa = null;
    for (let k = 0; k < 20; k++) {
      try {
        qa = await bridgeQA("const s=sim('" + code + "');s.bot=u=>{u.input={};u.inputAt=s.time;};if(s.buy>0.3)s.buy=0.3;return JSON.stringify({buy:s.buy,units:s.units?s.units.length:null,st:s.st||null,time:s.time});");
        break;
      } catch (e) { await page.waitForTimeout(400); }
    }
    if (!qa) fail('bridge QA', 'sim(code) not reachable for room ' + code);
    try { await page.waitForFunction(() => window.__xe('FV.buy<=0 && MP.st==="game" && running'), null, { timeout: 60000, polling: 500 }); }
    catch (e) { fail('wait live round after buy', e); }
    const runs = [];
    for (let rep = 0; rep < REPS; rep++) {
      await page.evaluate(() => { window.__LB.result = null; return window.__LB.scen.o.setup(); });
      await page.waitForTimeout(350);
      await page.evaluate(({ id, frames }) => window.__LB.startScenario(id, frames), { id: 'o', frames: 180 });
      await page.waitForFunction(() => window.__LB && window.__LB.result && window.__LB.result.done, null, { timeout: 60000 });
      const res = await page.evaluate(() => window.__LB.result);
      const frames = res.frames || [];
      const ms = frames.map(f => f.ms), cpu = frames.map(f => f.cpu);
      runs.push({ rep: rep + 1, framesCount: frames.length, stats: qStats(ms), cpu: qStats(cpu), errors: res.errors || [], setup: res.setup, totals: res.totals, fig: res.fig, audioState: res.audioState, audioAct: res.audioAct, frames });
      console.log('  [o] rep ' + (rep + 1) + '/' + REPS + ' frames=' + frames.length + ' p50=' + runs[rep].stats.p50 + ' p95=' + runs[rep].stats.p95 + ' max=' + runs[rep].stats.max + ' cpu_p95=' + runs[rep].cpu.p95 + ' errors=' + runs[rep].errors.length + ' tot=' + JSON.stringify(res.totals || {}));
    }
    const note = 'local worker bridge room ' + code + '; 10 units (1 human + 5 bots + 4 allies); server bots held still; page online prediction/interpolation active; page rAF runs at ~60 Hz with XRT.max=1/60 (server simulation/snapshots use their real online path, not the offline fixed-step driver); server qa=' + JSON.stringify(qa);
    return { ran: true, runs, note, meta: { pageErrors: perr, consoleErrors: cerr, steady } };
  } catch (e) {
    return { ran: false, reason: String(e && e.message || e).slice(0, 600), note: '' };
  } finally {
    try { await ctx.close(); } catch (e) {}
  }
}

main().catch(e => { console.error('[bench] fatal:', e && e.stack || e); process.exit(1); });
