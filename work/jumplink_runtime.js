// ---- JUMP LINKS ----
// Offline bots jump the Abyss void gaps (navigation.json jumpLinks, written by work/nav_jumplinks_abyss.cjs; the shared motor's
// leash already lets a HUMAN cross them: motor.cjs leashLink). Page only (the server world's nav adjacency is unchanged):
//  - nmJumpLinks (run right after nmRopes, so before nmConnected, as the rope links): each link whose two ends are valid nodes
//    becomes a directed nav edge both ways (C.jumpLinks 'a>b'), so the B Danger plank and the A Secret east island join the
//    playable set (nmNear can anchor a bot standing there). Abyss: B Danger near end 89<->90, far end 98<->97, A Secret east
//    8520<->8518. A Secret west (7472-7876) stays human-only: 7876 and the whole ledge strip west of the island are invalid
//    nodes with no edges, and the leash rejects the strip's middle, so a bot landing there would have no path out.
//  - cost: every jump edge costs XJL.pen (15 m) on top of its length in the A* arrays (C.csr el; the path worker copies them),
//    so a route jumps only to reach the plank / island or when the jump saves more than 15 m per jump (crossing B Danger saves
//    ~24 m for two jumps: never taken as a shortcut). The lane re-route (BOT VARIETY xbvPath) may not add a jump the A* route
//    did not have (xjlLane). Outside 5v5 (no xStep runs) every jump edge is banned. nmClimbOk passes jump edges (90->89,
//    98->97 and 8520->8518 rise 0.44-0.61 m over the void).
//  - executing: nmNext steers a bot whose route jumps within its next hops to the link's run-up spot (up to 2.5 m behind the
//    takeoff node on the link's line, on its floor); there the xStep wrapper drives the bot with the shared motor (as a rope):
//    run at the bot's full run speed onto the link's line, jump when the floor 0.35 m ahead drops away, steer at the far node
//    in the air, land. A landing back on the takeoff side is a miss: re-plan (two misses ban that link for the bot 20 s). A
//    bot that falls into the void dies ('Fall') as a human would; nothing leaves a bot hovering or parked in the gap.
var XJL = { pen: 15, la: 0.35, back: 2.5, err: 0, fr: 0, cur: null, w: null };
function xjlVF() { return typeof window !== 'undefined' && window.ValorantFeel || null; }
function nmJumpLinks(C) {
  C.jumpLinks = new Map(); const nav = C && C.nav, raw = nav && nav.jumpLinks; if (!raw || !raw.length) return C; const N = nav.nodes, ok = (i) => !!N[i] && (!nav.valid || !!nav.valid[i]);
  for (const [a, b] of raw) { if (!ok(a) || !ok(b)) continue; for (const [s, e] of [[a, b], [b, a]]) { const A = N[s], B = N[e], len = Math.hypot(B[0] - A[0], B[2] - A[2]); if (!(len > 0.5)) continue;
    C.jumpLinks.set(s + '>' + e, { a: s, b: e, A, B, len, ux: (B[0] - A[0]) / len, uz: (B[2] - A[2]) / len, lo: Math.min(A[1], B[1]), S: null }); if (!nav.adj[s].includes(e)) nav.adj[s].push(e); } }
  if (C.jumpLinks.size && typeof nmPath === 'function') { try { if (!NM.csrMk) nmPath({ nav: { nodes: [[0, 0, 0], [1, 0, 0]], adj: [[1], [0]] } }, 0, 1); /* builds nmPath's flat-array maker (the map load clears the route cache after this) */ if (NM.csrMk) NM.csrMk(C, N, nav.adj); xjlPen(C); } catch (e) { if (!XJL.err++) console.warn('jump link costs deferred', e); } }
  return C;
}
// the penalty on the A* arrays (once per build of C.csr; the path worker is sent the arrays after this)
function xjlPen(C) { const G = C && C.csr; if (!G || C.jlCsr === G || !C.jumpLinks || !C.jumpLinks.size) return; for (const L of C.jumpLinks.values()) for (let q = G.off[L.a]; q < G.off[L.a + 1]; q++) if (G.to[q] === L.b) G.el[q] += XJL.pen; C.jlCsr = G; }
// the run-up spot: back from the takeoff node along the link's line while the floor stays level and the capsule clear (<= 2.5 m)
function xjlSpec(C, L) {
  if (L.S) return L; const A = L.A; let k = 0;
  for (let d = 0.1; d <= XJL.back + 0.3 + 1e-9; d += 0.1) { const x = A[0] - L.ux * d, z = A[2] - L.uz * d; let h; try { h = nmHeight(C, x, z, A[1] + 0.3); } catch (e) { break; } if (Math.abs(h - A[1]) > 0.35 || nmBlocked(C, x, z, 0.45, h + 0.32)) break; k = d; }
  const back = Math.max(0, Math.min(XJL.back, k - 0.3)), x = A[0] - L.ux * back, z = A[2] - L.uz * back; let y = A[1]; try { y = nmHeight(C, x, z, A[1] + 0.3); } catch (e) {}
  L.S = [x, y, z]; L.run = back; return L;
}
function xjlBanned(C, u) {
  const J = C.jumpLinks; if (!J || !J.size) return null; const all = typeof mode !== 'undefined' && mode !== 'five'; let out = null;
  if (all) { out = new Map(); for (const k of J.keys()) out.set(k, Infinity); return out; }
  const B = u && u.xjlBan; if (B && B.size) { const now = performance.now(); for (const [k, t] of B) if (t < now) B.delete(k); if (B.size) out = new Map(B); }
  return out;
}
if (typeof nmClimbOk === 'function') { const c0 = nmClimbOk; nmClimbOk = function (C, a, b) { return !!(C && C.jumpLinks && C.jumpLinks.has(a + '>' + b)) || c0.apply(this, arguments); }; }
if (typeof nmRopes === 'function') { const r0 = nmRopes; nmRopes = function (C, root) { const r = r0.apply(this, arguments); try { nmJumpLinks(C); } catch (e) { console.warn('jump links skipped', e); } return r; }; }
if (typeof nmPath === 'function') {
  const np = nmPath;
  nmPath = function (C, s, e, banned) {
    if (!C || !C.jumpLinks || !C.jumpLinks.size) return np.apply(this, arguments);
    xjlPen(C); const ban = xjlBanned(C, XJL.cur); if (ban) { if (banned) for (const [k, t] of banned) if (!ban.has(k)) ban.set(k, t); banned = ban; }
    const r = np.call(this, C, s, e, banned); if (XJL.cur) XJL.cur.xjlPath = r; return r;
  };
}
// BOT VARIETY's lane re-route keeps only the jumps the A* route had
function xjlLane(C, base, r) {
  const J = C && C.jumpLinks; if (!J || !J.size || !r || r === base) return r; let have = null;
  for (let i = 0; i + 1 < r.length; i++) { const k = r[i] + '>' + r[i + 1]; if (!J.has(k)) continue; if (!have) { have = new Set(); for (let j = 0; j + 1 < base.length; j++) have.add(base[j] + '>' + base[j + 1]); } if (!have.has(k)) return base; }
  return r;
}
// the first jump in the bot's next hops, if the bot is on the takeoff floor within 8 m of the run-up spot
function xjlAhead(C, u, path) {
  if (!path || path.length < 2) return null; const p = u.g.position;
  for (let j = 0; j < Math.min(6, path.length - 1); j++) { const L = C.jumpLinks.get(path[j] + '>' + path[j + 1]); if (!L) continue; xjlSpec(C, L); const S = L.S;
    if (Math.abs((p.y || 0) - L.A[1]) > 1) return null; return Math.hypot(p.x - S[0], p.z - S[2]) > 8 ? null : { L, k: L.a + '>' + L.b, S }; }
  return null;
}
// nmNext's stall breakers must not ban a jump edge (its chord never validates; lining up reads as no progress)
function xjlScrub(C, u) {
  if (u.xb) for (const k of [...u.xb.keys()]) if (C.jumpLinks.has(k)) u.xb.delete(k);
  if (u.xfE && C.jumpLinks.has(u.xfE)) { u.xf = 0; u.xfE = null; } if (u.xfK && C.jumpLinks.has(u.xfK)) { u.xfm = 0; u.xfK = null; }
}
if (typeof nmNext === 'function') {
  const nn = nmNext;
  nmNext = function (C, u, gx, gz) {
    if (!C || !C.jumpLinks || !C.jumpLinks.size || !u || !u.g || u === (typeof player !== 'undefined' ? player : null)) return nn.apply(this, arguments);
    xjlScrub(C, u); const prev = XJL.cur; XJL.cur = u; u.xjlPath = null; let out; try { out = nn.apply(this, arguments); } finally { XJL.cur = prev; } xjlScrub(C, u);
    const a = typeof mode === 'undefined' || mode === 'five' ? xjlAhead(C, u, u.xjlPath) : null; u.xjlPath = null;
    if (a) { u.xjq = { k: a.k, at: performance.now() }; return [a.S[0], a.S[2]]; }
    u.xjq = null; return out;
  };
}
function xjlWorld(C) { if (!XJL.w || XJL.w.C !== C) XJL.w = { C, ground: (x, z, y) => nmHeight(C, x, z, y), blocked: (x, z, r, y, h) => nmBlocked(C, x, z, r, y, h), leash: null, ceiling: null }; return XJL.w; }
function xjlDone(u, replan) { u.xjm = null; u.xjq = null; if (u.xk === -2) u.xk = null; if (replan) { u.np = null; u.npT = 0; } }
function xjlMiss(u, L) { u.xjlF = (u.xjlF || 0) + 1; if (u.xjlF >= 2) { (u.xjlBan || (u.xjlBan = new Map())).set(L.a + '>' + L.b, performance.now() + 20000); u.xjlF = 0; } }
function xjlFall(u) { xjlDone(u, true); try { if (bots.indexOf(u) >= 0) kill(u, false, 'Fall'); else if (typeof allyDie === 'function') allyDie(u, 'Fall'); } catch (e) { u.alive = false; } }
// One frame of a bot's jump: true while the motor moves the bot (the caller skips its walking). u.xk = -2 keeps the floor snaps
// (nmGroundUnits, the bot / ally loops) and xbUnembed off it; -1 is the rope's.
function xjlBot(C, u, dt) {
  const VM_ = xjlVF(); if (!VM_ || !VM_.step || !u || !u.g) return false; const p = u.g.position; let M = u.xjm;
  if (M) {
    if (!u.alive) { xjlDone(u, false); return false; }
    if (Math.abs(p.x - M.x) + Math.abs((p.y || 0) - M.y) + Math.abs(p.z - M.z) > 1e-3) { xjlDone(u, true); return false; } // moved from outside (round reset, knock-back)
    const L = M.L; let ix, iz, jump = false;
    if (!M.jumped) {
      const al = (M.x - L.A[0]) * L.ux + (M.z - L.A[2]) * L.uz, tx = L.A[0] + L.ux * (al + 1.5) - M.x, tz = L.A[2] + L.uz * (al + 1.5) - M.z, tl = Math.hypot(tx, tz) || 1; ix = tx / tl; iz = tz / tl; // onto the link's line, ahead
      if (!M.air) { let g = M.y; try { g = nmHeight(C, M.x + L.ux * XJL.la, M.z + L.uz * XJL.la, M.y + 0.3); } catch (e) {} if (g < M.y - 1) jump = M.jumped = true; else if (al > L.len * 0.6 || M.t > 3) { xjlMiss(u, L); xjlDone(u, true); return false; } }
      else if (M.y < L.lo - 0.5) M.jumped = true; // ran off the edge
    } else { const dx = L.B[0] - M.x, dz = L.B[2] - M.z, l = Math.hypot(dx, dz) || 1; ix = dx / l; iz = dz / l; }
    VM_.step(M, { x: ix, z: iz, speed: M.sp, jump }, dt, xjlWorld(C)); M.t += dt; M.n = (M.n || 0) + 1;
    p.x = M.x; p.y = M.y; p.z = M.z; u.spd = Math.hypot(M.vx || 0, M.vz || 0); u.sf = u.spd / (M.sp || 1); u.mv = true; u.xjmS = 1; if (!u.xSe && u.g.rotation) u.g.rotation.y = Math.atan2(L.ux, L.uz);
    if (M.jumped && !M.air && !jump) {
      if (Math.abs(M.y - L.B[1]) < 0.6 && Math.hypot(M.x - L.B[0], M.z - L.B[2]) < 2.2) { u.xjlF = 0; u.xjlOk = (u.xjlOk || 0) + 1; xjlDone(u, true); return true; } // landed
      if (M.y > L.lo - 1.5) { xjlMiss(u, L); xjlDone(u, true); return true; } // back on a ledge: re-plan
      xjlFall(u); return true; // the pit
    }
    if (M.y < L.lo - 6 || M.t > 6) { if (M.y < L.lo - 1) xjlFall(u); else { xjlMiss(u, L); xjlDone(u, true); } }
    return true;
  }
  const q = u.xjq; if (!q || !u.alive || performance.now() - q.at > 1500) return false; const L = C.jumpLinks.get(q.k); if (!L) return false; xjlSpec(C, L);
  if (Math.abs((p.y || 0) - L.S[1]) > 0.6 || Math.hypot(p.x - L.S[0], p.z - L.S[2]) > 0.6) return false;
  u.xjm = { x: p.x, y: p.y || 0, z: p.z, vx: 0, vy: 0, vz: 0, air: false, ch: 0, L, t: 0, jumped: false, sp: typeof botRun === 'function' ? botRun(u, false) : 5.4 }; u.xjq = null; u.xk = -2; u.xjlN = (u.xjlN || 0) + 1;
  return xjlBot(C, u, dt);
}
if (typeof xStep === 'function') { const st = xStep; xStep = function (u, dt) { try { const C = typeof nmActive === 'function' && nmActive(); if (C && C.jumpLinks && C.jumpLinks.size && u && (u.xjm || u.xjq) && xjlBot(C, u, dt)) return true; } catch (e) { if (!XJL.err++) console.warn('bot jump links disabled for a frame', e); if (u) xjlDone(u, true); } return st.apply(this, arguments); }; }
// A jumping bot whose frames stopped (stunned: the bot loop skips xStep) keeps flying / falling under the motor; a dead one or a
// map change ends it.
(window.XHK || (window.XHK = [])).push(function xjlStale() {
  if (typeof running === 'undefined' || !running || paused) return; const C = typeof nmActive === 'function' && nmActive(), now = performance.now(), dt = Math.min(0.05, Math.max(0.001, (now - (XJL.t0 || now)) / 1000)); XJL.t0 = now;
  for (const u of bots.concat(allies)) { if (!u || !u.xjm) continue; if (!C || !u.alive || !C.jumpLinks) { xjlDone(u, true); continue; } if (u.xjmS) { u.xjmS = 0; continue; } try { xjlBot(C, u, dt); u.xjmS = 0; } catch (e) { xjlDone(u, true); } }
});
window.xJumpLinks = XJL;
// ---- END JUMP LINKS ----
