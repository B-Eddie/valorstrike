// Chamber animation timing guards (2026-12-13): the Rendezvous teleport flourish must span the wiki 1.3 s
// teleport window (was the 0.72 s generic quick-cast clock), and Headhunter's equip animation must use the
// wiki 0.3 s equip time (was the authored 1.0 s clip length). Values: wiki.playvalorant.com (game files).
const fs = require('fs'), path = require('path'), assert = require('assert/strict'), vm = require('vm');
const root = path.join(__dirname, '..'), html = fs.readFileSync(root + '/index.html', 'utf8');
let checks = 0; const ok = (c, m) => { assert(c, m); checks++; };

// XAB_WIND carries the Headhunter wiki equip time, and the hp gun uses it
const wind = vm.runInNewContext('(' + html.match(/const XAB_WIND = \{[^}]+\}/)[0].replace('const XAB_WIND =', '') + ')');
ok(wind.headhunter === 0.3, 'XAB_WIND.headhunter = 0.3 (wiki Headhunter equip)');
const src = fs.readFileSync(root + '/work/ability_fp_runtime.js', 'utf8');
const hp = src.match(/hp: \{ ag: "Chamber"[^}]+/)[0];
ok(/wind: "headhunter"/.test(hp), 'XAF_GUN.hp drives its equip from the wiki windup');
const hpInHtml = html.match(/hp: \{ ag: "Chamber"[^}]+/)[0];
ok(/wind: "headhunter"/.test(hpInHtml), 'inlined XAF_GUN.hp matches');

// the equip phase now ends at 0.3 s under the pure timing function (xAfGunPhase, exported for tests)
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); return s.slice(i, j); };
const ctx = { console, Math, XAB_WIND: wind };
vm.createContext(ctx);
vm.runInContext(cut(src, 'var XAF_GUN', 'XAF.gs = null;') + cut(src, 'function xAfGunEqT', 'function xAfGunModel'), ctx);
const G = ctx.XAF_GUN.hp;
ok(ctx.xAfGunEqT(G) === 0.3, 'xAfGunEqT(hp) = 0.3 s');
ok(ctx.xAfGunPhase(G, { t: 0.5, f: -1, n: 0, fired: 0, alt: 0 }).ph === 'idle', 't=0.5 s: past the draw (was mid-equip at 1.0 s)');
ok(ctx.xAfGunPhase(G, { t: 0.15, f: -1, n: 0, fired: 0, alt: 0 }).ph === 'equip', 't=0.15 s: still drawing');

// the teleport flourish spans the wiki 1.3 s window (0.1 windup + 1.2 arrival), matching the server clock
const call = html.match(/XAF\.qk = XAF\.nk = "e2"; xCaStart\("cast"\);[^}]+}/)[0];
ok(/XCA\.D = 0\.1; XCA\.G = 1\.1; XCA\.U = 0\.1/.test(call), 'rdvtp flourish on a 1.3 s clock (was 0.72 s)');
const xpar = html.match(/rdvT: ([\d.]+)/); ok(xpar && +xpar[1] === 1.3, 'offline teleport clock rdvT = 1.3 s');
const par = fs.readFileSync(root + '/server/src/abilities.js', 'utf8').match(/rdvTime: ?([\d.]+)/);
ok(par && +par[1] === 1.3, 'server PARITY.rdvTime = 1.3 s (unchanged; animation now matches it)');
const fp = JSON.parse(fs.readFileSync(root + '/models/valorant/chamber-fp.json', 'utf8'));
const tp = fp.Animations.find(a => a.Name === 'FP_Deadeye_S0_E_TetherTP_TraptoTP');
ok(Math.abs(tp.SequenceLength - 1.3333) < 0.01, 'authored TraptoTP clip = 1.333 s (plays at ~1x over the 1.3 s window)');
// Blade Storm initial windup follows the wiki 1.02 s (was the authored 1.67 s clip); GravNet's put-away is 0.7 s, not the 0.45 s fallback
ok(wind.bladeStorm === 1.02, 'XAB_WIND.bladeStorm = 1.02 (wiki Blade Storm initial windup)');
const bs = ctx.XAF_GUN.bs;
ok(/wind: "bladeStorm"/.test(bs && src.match(/bs: \{ ag: "Jett"[^}]+/)[0]), 'XAF_GUN.bs drives its draw from the wiki windup');
ok(ctx.xAfGunEqT(bs) === 1.02, 'xAfGunEqT(bs) = 1.02 s');
const uneq = vm.runInNewContext('(' + html.match(/const XAB_UNEQ = \{[\s\S]+?\};/)[0].replace('const XAB_UNEQ =', '').replace(/;\s*$/, '') + ')');
ok(uneq.Deadlock && uneq.Deadlock.c === 0.7, 'XAB_UNEQ.Deadlock.c = 0.7 (wiki GravNet unequip; client no longer falls back to 0.45 while the server uses 0.7)');
console.log('Chamber timing: headhunter equip 0.3 s + rendezvous flourish 1.3 s + blade storm windup 1.02 s + deadlock unequip 0.7 s guards (' + checks + ' checks)');
