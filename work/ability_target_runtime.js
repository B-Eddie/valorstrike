// ---- ABILITY TARGETING ----
// Tactical-map targeting (work/ability_target_runtime.js, installed last by work/install_valorant.py).
// Valorant (wiki From_the_Shadows: "While equipped, a display of the entire map will appear. Omen can select a location to
// place and instantly cast the ability"): map-targeted abilities open a big map overlay over the game, a reticle moves on it,
// the spot under it is checked live (cyan = Omen can go there, red = he cannot), FIRE / a tap + CONFIRM casts there, ALT FIRE /
// Esc / the ability key again cancels. Before this, From the Shadows asked the player to click the 160 px corner minimap, which
// is hidden in Deathmatch / TDM / Escalation / Skirmish (#game.x-mm only in 5v5 / Retake) and 96 px on a phone, and the click
// needed a free mouse pointer: in most modes the map never showed (user 2026-10-27 23:00 "one of the ultimates says to pick
// point on map but map doesn't show up").
//   xTac.open(o): o = { name, color, range (m, 0 = whole map), from: [x, z] (range centre), valid(x, z) -> {x, y, z} | null,
//                       confirm(x, z) -> true when cast (false keeps the map open), cancel() }
//   Desktop: with pointer lock the reticle follows the mouse's movement (the OS cursor is hidden); without it, the cursor.
//   Touch (iPhone): tap / drag on the map moves the reticle; CONFIRM casts, CANCEL closes. Movement keys still work (Valorant).
// The map image and its world projection are the minimap's own (nmMapProjection + Riot's apiProjection), north-up.
const XTAC = { on: false, o: null, cx: 512, cy: 512, W: 1024, el: null, cv: null, ctx: null, ok: null, no: null, msg: null, hint: null, v: null, drawT: 0, sens: 1024 / 650, done: 0, doneV: null };
const XTAC_BEAT = 220; // ms the accepted map stays up on the confirmed spot (a click that closed the map in the same frame gave no sign that the placement was taken)
function xTacEl() {
  if (XTAC.el) return XTAC.el;
  const d = document.createElement("div"); d.id = "xTac"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Tactical map");
  d.style.cssText = "position:fixed;left:0;top:0;right:0;bottom:0;display:none;z-index:9500;background:rgba(6,11,16,.78);align-items:center;justify-content:center;flex-direction:column;touch-action:none;user-select:none;-webkit-user-select:none;font:600 13px Arial,sans-serif;color:#ece8e1";
  const t = document.createElement("div"); t.id = "xTacT"; t.style.cssText = "letter-spacing:.12em;text-transform:uppercase;margin:4px 0;font-size:15px"; d.appendChild(t);
  const cv = document.createElement("canvas"); cv.id = "xTacC"; cv.width = cv.height = XTAC.W; cv.style.cssText = "width:min(86vh,86vw);height:min(86vh,86vw);max-width:900px;max-height:900px;border:1px solid rgba(236,232,225,.25);background:#101c26;cursor:none;touch-action:none"; d.appendChild(cv);
  const row = document.createElement("div"); row.style.cssText = "display:flex;gap:10px;align-items:center;margin:6px 0";
  const h = document.createElement("span"); h.id = "xTacH"; h.style.cssText = "opacity:.8";
  const ok = document.createElement("button"); ok.id = "xTacOk"; ok.type = "button"; ok.textContent = "Confirm";
  const no = document.createElement("button"); no.id = "xTacNo"; no.type = "button"; no.textContent = "Cancel";
  for (const b of [ok, no]) b.style.cssText = "font:700 13px Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:9px 16px;border:1px solid rgba(236,232,225,.4);background:rgba(20,30,38,.9);color:#ece8e1;border-radius:2px;min-width:96px;min-height:40px";
  ok.style.background = "rgba(95,228,223,.22)"; row.append(ok, no, h); d.appendChild(row);
  const m = document.createElement("div"); m.id = "xTacM"; m.style.cssText = "min-height:16px;color:#ff6b75"; d.appendChild(m);
  (document.body || document.documentElement).appendChild(d);
  Object.assign(XTAC, { el: d, cv, ctx: cv.getContext("2d"), ok, no, msg: m, hint: h, title: t });
  // touch / free pointer: the reticle goes where the finger / cursor is on the map
  const at = (x, y) => { const r = cv.getBoundingClientRect(); if (!(r.width > 0)) return; XTAC.cx = Math.max(0, Math.min(XTAC.W, (x - r.left) * XTAC.W / r.width)); XTAC.cy = Math.max(0, Math.min(XTAC.W, (y - r.top) * XTAC.W / r.height)); xTacEval(); };
  const tch = (e) => { if (!XTAC.on) return; const t0 = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]); if (t0) at(t0.clientX, t0.clientY); e.preventDefault(); e.stopPropagation(); XTAC.touch = true; };
  cv.addEventListener("touchstart", tch, { passive: false }); cv.addEventListener("touchmove", tch, { passive: false });
  d.addEventListener("touchstart", (e) => { if (XTAC.on && e.target !== ok && e.target !== no) e.stopPropagation(); }, { passive: true });
  XTAC.at = at;
  const press = (f) => (e) => { if (!XTAC.on) return; e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); f(); };
  ok.addEventListener("click", press(() => xTacConfirm())); no.addEventListener("click", press(() => xTacCancel(true)));
  ok.addEventListener("touchend", press(() => xTacConfirm()), { passive: false }); no.addEventListener("touchend", press(() => xTacCancel(true)), { passive: false });
  return d;
}
function xTacProj() { const C = typeof nmActive === "function" && nmActive(); return C ? { C, P: nmMapProjection(C, XTAC.W, XTAC.W) } : null; }
// world [x, z] of the reticle / canvas point; page px (clientX/Y) of a world spot (tests, touch)
function xTacWorld(cx, cy) { const p = xTacProj(); return p ? p.P.world(cx, cy) : null; }
function xTacCanvas(x, z) { const p = xTacProj(); return p ? [p.P.X(x), p.P.Z(z)] : null; }
function xTacClient(x, z) { const q = xTacCanvas(x, z), r = XTAC.cv && XTAC.cv.getBoundingClientRect(); return q && r ? [r.left + q[0] * r.width / XTAC.W, r.top + q[1] * r.height / XTAC.W] : null; }
function xTacEval() { // the live check of the spot under the reticle (range, then the ability's own valid())
  const o = XTAC.o; if (!o) return null; const w = xTacWorld(XTAC.cx, XTAC.cy); let v = null, why = "";
  if (w) { if (o.range > 0 && o.from && Math.hypot(w[0] - o.from[0], w[1] - o.from[1]) > o.range) why = "Out of range"; else { try { v = o.valid ? o.valid(w[0], w[1]) : { x: w[0], y: 0, z: w[1] }; } catch (e) { v = null; } if (!v) why = "Can't go there"; } }
  XTAC.v = v; XTAC.w = w; XTAC.why = why; if (XTAC.msg) XTAC.msg.textContent = why; return v;
}
function xTacOpen(o) {
  const p = xTacProj(); if (!p) return false; xTacEl(); XTAC.o = o; XTAC.on = true; XTAC.touch = false; XTAC.done = 0; XTAC.doneV = null; if (XTAC.ok) XTAC.ok.textContent = "Confirm";
  const c = p.P, fx = o.from ? o.from[0] : player.x, fz = o.from ? o.from[1] : player.z; XTAC.cx = c.X(fx); XTAC.cy = c.Z(fz);
  XTAC.title.textContent = o.name || "Select a location"; XTAC.title.style.color = o.color || "#b9a7ff";
  XTAC.hint.textContent = xTouch ? "Tap the map, then Confirm" : "Click to confirm · Right-click / Esc / " + (o.key || "X") + " to cancel";
  XTAC.el.style.display = "flex"; try { if (typeof fireHeld !== "undefined") fireHeld = false; } catch (e) {}
  xTacEval(); xTacDraw(true); return true;
}
function xTacClose() { XTAC.on = false; XTAC.o = null; if (XTAC.el) XTAC.el.style.display = "none"; }
function xTacConfirm() { const o = XTAC.o; if (!XTAC.on || !o || XTAC.done) return false; const v = xTacEval(); if (!v) { try { sgNo(); } catch (e) {} return false; } // no valid spot: the map stays open and nothing is cast
  let ok = false; try { ok = !!o.confirm(v.x, v.z, v.y); } catch (e) { xE(e); } if (!ok) return false;
  XTAC.done = performance.now(); XTAC.doneV = { x: v.x, y: v.y, z: v.z }; // accepted: show the confirmed spot for one beat, then close
  if (XTAC.hint) XTAC.hint.textContent = "Location confirmed"; if (XTAC.msg) XTAC.msg.textContent = ""; if (XTAC.ok) XTAC.ok.textContent = "Confirmed";
  xTacDraw(true); return true; }
function xTacCancel(say1) { const o = XTAC.o; if (!XTAC.on) return; if (XTAC.done) { xTacClose(); return; } xTacClose(); try { o && o.cancel && o.cancel(say1); } catch (e) { xE(e); } }
// input while the map is open: it owns FIRE / ALT FIRE / Esc (capture, so the gun never fires and the pause menu stays shut)
addEventListener("mousemove", (e) => { if (!XTAC.on) return; if (document.pointerLockElement) { XTAC.cx = Math.max(0, Math.min(XTAC.W, XTAC.cx + (e.movementX || 0) * XTAC.sens)); XTAC.cy = Math.max(0, Math.min(XTAC.W, XTAC.cy + (e.movementY || 0) * XTAC.sens)); xTacEval(); } else if (e.target === XTAC.cv) XTAC.at(e.clientX, e.clientY); e.stopImmediatePropagation(); }, true); // no camera turn while the map is up
addEventListener("mousedown", (e) => { if (!XTAC.on) return; if (e.target === XTAC.ok || e.target === XTAC.no) return; e.preventDefault(); e.stopImmediatePropagation();
  if (e.button === 2) xTacCancel(true); else if (e.button === 0 && (document.pointerLockElement || e.target === XTAC.cv)) { if (!document.pointerLockElement) XTAC.at(e.clientX, e.clientY); XTAC.eat = true; xTacConfirm(); } }, true);
addEventListener("mouseup", (e) => { if (XTAC.on || XTAC.eat) { if (!XTAC.on) XTAC.eat = false; if (e.target !== XTAC.ok && e.target !== XTAC.no) e.stopImmediatePropagation(); } }, true);
addEventListener("contextmenu", (e) => { if (XTAC.on) e.preventDefault(); }, true);
addEventListener("keydown", (e) => { if (XTAC.on && (e.key === "Escape" || e.code === "Escape")) { e.preventDefault(); e.stopImmediatePropagation(); xTacCancel(true); } }, true);
document.addEventListener("pointerlockchange", () => { if (XTAC.on && !document.pointerLockElement && !xTouch && !XTAC.free) xTacCancel(true); }); // Esc with the mouse locked: the browser drops the lock (and eats the key)
function xTacDraw(force) {
  if (!XTAC.on) return; const now = performance.now(); if (!force && now - XTAC.drawT < 33) return; XTAC.drawT = now;
  const p = xTacProj(); if (!p) return; const { C, P } = p, ctx = XTAC.ctx, W = XTAC.W, s = P.s, X = P.X, Z = P.Z;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, W); ctx.fillStyle = "#101c26"; ctx.fillRect(0, 0, W, W);
  if (C.image && C.image.complete && C.image.naturalWidth) { const t = C.meta.transform, a0 = C.meta.apiProjection, ca = Math.cos(t.angle), sa = Math.sin(t.angle), pt = (u, v) => { const x = (u / 1024 - a0.xScalarToAdd) / (a0.xMultiplier * 100) - t.cx, z = -(v / 1024 - a0.yScalarToAdd) / (a0.yMultiplier * 100) - t.cz; return [ca * x + sa * z, -sa * x + ca * z]; }, o = pt(0, 0), a = pt(1, 0), d = pt(0, 1);
    ctx.save(); ctx.setTransform((a[0] - o[0]) * s, (a[1] - o[1]) * s, (d[0] - o[0]) * s, (d[1] - o[1]) * s, X(o[0]), Z(o[1])); ctx.drawImage(C.image, 0, 0, 1024, 1024); ctx.restore(); }
  ctx.font = "bold 30px Arial"; ctx.textAlign = "center"; for (const [k, q] of Object.entries(C.meta.sites || {})) { ctx.fillStyle = "#18242e"; ctx.beginPath(); ctx.arc(X(q[0]), Z(q[2]), 22, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#f3efcf"; ctx.fillText(k, X(q[0]), Z(q[2]) + 10); }
  const o = XTAC.o, col = o.color || "#b9a7ff";
  if (o.marks) { try { for (const q of o.marks() || []) { const mx = X(q[0]), my = Z(q[1]); ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.PI / 4); ctx.fillStyle = "#b9a7ff"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.rect(-11, -11, 22, 22); ctx.fill(); ctx.stroke(); ctx.restore(); } } catch (e) {} } // placed markers (Astra Stars)
  if (o.range > 0 && o.from) { ctx.beginPath(); ctx.arc(X(o.from[0]), Z(o.from[1]), o.range * s, 0, Math.PI * 2); ctx.strokeStyle = col; ctx.globalAlpha = 0.7; ctx.lineWidth = 3; ctx.setLineDash([12, 8]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
  const ac = (typeof XAC !== "undefined" && XAC.on && XAC.hex) || "#5fe4df", agOf = (u) => (typeof xAg === "function" ? xAg(u) : u.agent), face = (u) => { const ry = u.g.rotation ? u.g.rotation.y || 0 : 0; return Math.atan2(Math.cos(ry), Math.sin(ry)); };
  try { for (const u of allies) if (u && u.alive && u.g) nmIcon(ctx, X(u.g.position.x), Z(u.g.position.z), 16, agOf(u), ac, face(u)); } catch (e) {}
  try { const vis = typeof mmVis !== "undefined" ? mmVis : null, ec = (typeof XEC !== "undefined" && XEC.hex) || "#ff4655"; if (vis) for (const u of bots) if (u.alive && !u.fog && vis.has(u)) nmIcon(ctx, X(u.g.position.x), Z(u.g.position.z), 16, agOf(u), ec, face(u)); } catch (e) {}
  if (player && player.hp > 0) nmIcon(ctx, X(player.x), Z(player.z), 19, (typeof J !== "undefined" && J.pick) || "Jett", "#ffffff", Math.atan2(-Math.cos(yaw), -Math.sin(yaw)));
  // the reticle: the destination ring (Omen ~0.45 m body drawn at least 18 px), cross hairs, a line from the player
  const done = !!XTAC.done, dv = XTAC.doneV, dq = done && dv ? xTacCanvas(dv.x, dv.z) : null; // after a confirm the ring sits on the spot that was taken, not under a moved reticle
  const ok = done ? true : !!XTAC.v, rc = ok ? col : "#ff4655", cx = done && dq ? dq[0] : XTAC.cx, cy = done && dq ? dq[1] : XTAC.cy;
  if (player && player.hp > 0) { ctx.beginPath(); ctx.moveTo(X(player.x), Z(player.z)); ctx.lineTo(cx, cy); ctx.strokeStyle = rc; ctx.globalAlpha = 0.45; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
  ctx.lineWidth = done ? 7 : 4; ctx.strokeStyle = rc; ctx.beginPath(); ctx.arc(cx, cy, Math.max(18, 1.2 * s), 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = done ? "rgba(185,167,255,.5)" : ok ? "rgba(185,167,255,.25)" : "rgba(255,70,85,.25)"; ctx.fill();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 10, cy); ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 34, cy); ctx.moveTo(cx, cy - 34); ctx.lineTo(cx, cy - 10); ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, cy + 34); ctx.stroke();
  if (!ok) { ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 9, cy - 9); ctx.lineTo(cx + 9, cy + 9); ctx.moveTo(cx + 9, cy - 9); ctx.lineTo(cx - 9, cy + 9); ctx.stroke(); }
  if (done) { ctx.font = "bold 28px Arial"; ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"; ctx.fillText("CONFIRMED", cx, cy + Math.max(18, 1.2 * s) + 40); }
  if (XTAC.ok) { XTAC.ok.disabled = !ok || done; XTAC.ok.style.opacity = ok ? "1" : ".45"; }
}
(window.XHK || (window.XHK = [])).push(function xTacTick() { if (!XTAC.on) return; const o = XTAC.o;
  if (XTAC.done) { if (performance.now() - XTAC.done > XTAC_BEAT) return xTacClose(); return xTacDraw(false); } // confirm beat: the accepted spot stays up, then the map closes
  if (!running || paused || !player || player.hp <= 0 || (o && o.alive && !o.alive())) return xTacCancel(false); xTacEval(); xTacDraw(false); });
window.xTac = { open: xTacOpen, close: xTacClose, confirm: xTacConfirm, cancel: xTacCancel, world: xTacWorld, canvas: xTacCanvas, client: xTacClient, eval: xTacEval, draw: xTacDraw, st: XTAC, on: () => XTAC.on };
// Omen From the Shadows (X): the tactical map instead of the corner-minimap click (old non-native maps keep the minimap pick).
// J.ftp stays the "map is up" flag the rest of the page reads (pause guard, ability FP / TP pose, okClear / round reset).
{ const ok0 = okKey; okKey = function (code) {
  if (J.pick === "Omen" && code === "KeyX" && typeof nmActive === "function" && nmActive()) {
    if (XTAC.on) { xTacCancel(true); return; }
    if (J.fts) return ok0.apply(this, arguments);
    if (J.ult < K().u) return ok0.apply(this, arguments);
    if (mode === "five" && FV.buy > 0) return sgNo(), say("From the Shadows · not in the buy phase", 900);
    J.ftp = true; MM.style.pointerEvents = "";
    const op = xTacOpen({ name: "From the Shadows · select a location", color: "#b9a7ff", range: 0, from: [player.x, player.z], key: (typeof xKbName === "function" && XS && XS.keys && XS.keys.abX ? xKbName(XS.keys.abX) : "X"),
      valid: (x, z) => okFtsValid(x, z), confirm: (x, z) => okFtsAt(x, z), alive: () => J.ftp,
      cancel: (loud) => { J.ftp = false; if (loud) say("From the Shadows cancelled", 700); } });
    if (!op) { J.ftp = false; MM.style.pointerEvents = ""; say("From the Shadows · map not ready", 900); } // no map, no pick: the ult is never committed blind
    return;
  }
  return ok0.apply(this, arguments);
}; }
// ---- Aimed placement + placement indicators (Valorant: "While equipped, his crosshair will be replaced with an indicator to place
// ... The crosshair will turn [colour] if it is placed on a viable position ... and will turn red for unviable positions").
// Before: Alarmbot / Turret went 1.5 m in front of Killjoy whatever she aimed at, Trademark and the Rendezvous anchor at Chamber's
// feet, Sage's Barrier 2.5 m ahead - and none of the placed abilities showed where they would land. Now they go where the
// crosshair meets the floor, up to each ability's wiki max (XPLACE), an indicator shows that spot while the ability is equipped
// (cyan / agent colour = viable, red = not), and a cast on an unviable spot is refused (the ability stays in hand). The trusted
// server places with the same rule (server/src/abilities.js aimFloor / PLACE_MAX).
const XPLACE = { // wiki max cast distance (m) and indicator radius (m) per agent+key
  Omen: { c: [15, 0.55, 0x8a6bff] }, Killjoy: { q: [10, 0.4, 0xf2c230], e: [4.5, 0.5, 0xf2c230] }, Sage: { c: [15, 0, 0x7fe0ff] },
  Chamber: { c: [12, 0.45, 0xd8b04a], e: [8.5, 0.7, 0xd8b04a] }, Cypher: { q: [15, 3.72, 0x3fd0c0] } };
// the floor point under the crosshair within max m (ray to the map, 0.5 m short of a hit, else max along the aim), pulled off walls;
// ok: on the nav mesh (native: a nav node within 1.5 m, playable) and not inside a wall
// lane-adad (test_combat_stress_perf): the placement preview runs every frame while a device is in hand - eye / aim from scratch
// vectors (pEyeTo, jAim's formula) and the hit list pooled (xRayPool: recycled native-mesh hits, read before the next fill);
// was 2 Vector3 + a hit (2 more) per frame. Same values.
var XAP = { o: null, d: null, hl: null };
function xAimPlace(max) {
  const o = pEyeTo(XAP.o || (XAP.o = new THREE.Vector3())), d = (XAP.d || (XAP.d = new THREE.Vector3())).set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); ray.set(o, d); ray.far = max;
  const hl = XAP.hl || (XAP.hl = typeof xRayPool === "function" ? xRayPool([]) : []); hl.length = 0; const h = ray.intersectObjects(solids, true, hl)[0], t = h ? Math.max(0, h.distance - 0.5) : max;
  let x = o.x + d.x * t, z = o.z + d.z * t; const y0 = o.y + d.y * t; let y = xFy(x, z, Math.min(y0, o.y) + 0.1);
  for (let i = 0; i < 24 && blocked(x, z, 0.3, y); i++) { const vx = player.x - x, vz = player.z - z, l = Math.hypot(vx, vz) || 1; if (l < 0.3) break; x += (vx / l) * 0.25; z += (vz / l) * 0.25; y = xFy(x, z, Math.min(y0, o.y) + 0.1); }
  return { x, y, z, ok: xPlaceOk(x, z, y) };
}
function xPlaceOk(x, z, y) { if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(y)) return false; const C = typeof nmActive === "function" && nmActive();
  if (C) { const ni = nmNear(C, x, z); if (ni < 0 || Math.hypot(C.nav.nodes[ni][0] - x, C.nav.nodes[ni][2] - z) > 1.5 || (C.playable && !C.playable[ni]) || Math.abs(C.nav.nodes[ni][1] - y) > 2.5) return false; }
  return !blocked(x, z, 0.3, y); }
// Killjoy Alarmbot / Turret: at the crosshair (10 m / 4.5 m); Lockdown keeps its short plant in front of her (wiki 0.5 m)
{ const op0 = okPlace; okPlace = function (geo, c, dist) {
  const max = geo === kjBox ? XPLACE.Killjoy.q[0] : geo === kjTur ? XPLACE.Killjoy.e[0] : 0; if (!max) return op0.apply(this, arguments);
  const q = xAimPlace(max), m = new THREE.Mesh(geo, okMat(c)); m.position.set(q.x, q.y + geo.parameters.height / 2, q.z); m.rotation.y = yaw; scene.add(m); return m; }; }
// refuse a placed cast on an unviable spot before any charge is spent (Valorant keeps the ability in hand; the equip flow sees no cast)
function xPlaceRefuse(ag, k) { const P = XPLACE[ag] && XPLACE[ag][k]; if (!P) return false; let ok;
  if (ag === "Omen") { const g = okGround(P[0]); ok = !!okFtsValid(g.x, g.z); } else ok = xAimPlace(P[0]).ok;
  if (ok) return false; try { sgNo(); } catch (e) {} say("Can't place there", 700); return true; }
{ const ok1 = okKey; okKey = function (code) { const k = code && code[3] && code[3].toLowerCase();
  if (J.pick === "Killjoy" && (k === "q" && J.q >= 1 || k === "e" && J.e >= 1) && xPlaceRefuse("Killjoy", k)) return;
  if (J.pick === "Omen" && k === "c" && !J.om && J.c >= 1 && J.cd.c <= 0 && xPlaceRefuse("Omen", "c")) return;
  return ok1.apply(this, arguments); }; }
{ const sg1 = sgKey; sgKey = function (code) { if (code === "KeyC" && J.c >= 1 && J.cd.c <= 0 && xPlaceRefuse("Sage", "c")) return; return sg1.apply(this, arguments); }; }
{ const bc1 = bcKey; bcKey = function (code) { if (J.pick === "Chamber" && (code === "KeyC" && J.c >= 1 && J.cd.c <= 0 && xPlaceRefuse("Chamber", "c") || code === "KeyE" && !BC.an && !(J.cd.e > 0) && xPlaceRefuse("Chamber", "e"))) return; return bc1.apply(this, arguments); }; }
// the indicator: a floor ring (radius XPLACE[1]; Sage: the 10.4 m wall line across the aim) while the ability is equipped
const XPI = { ring: null, line: null, mat: null };
function xPlaceSpot(ag, k) { const P = XPLACE[ag] && XPLACE[ag][k]; if (!P) return null;
  if (ag === "Omen") { const g = okGround(P[0]), v = okFtsValid(g.x, g.z); return { x: g.x, z: g.z, y: v ? v.y : xFy(g.x, g.z, player.y + 0.1), ok: !!v, r: P[1], c: P[2] }; }
  if (ag === "Chamber" && k === "e" && BC.an) return null;
  const q = xAimPlace(P[0]); q.r = P[1]; q.c = P[2]; if (ag === "Sage") q.wall = 10.4;
  if (typeof xRotKind === "function" && J.eq && xRotKind(J.eq)) q.face = xRotFace(J.eq); return q; } // Turret facing / Barrier angle (ability_equip_runtime.js xRot*)
function xPlaceTick() {
  const q = J.eq, show = q && (q.st === "draw" || q.st === "ready" || q.st === "hold") && running && player && player.hp > 0 && jOn(), s = show ? xPlaceSpot(J.pick, q.k) : null;
  if (!XPI.ring) { XPI.mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }); XPI.ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), XPI.mat); XPI.ring.rotation.x = -Math.PI / 2; XPI.ring.name = "xPlaceRing"; XPI.ring.raycast = () => {}; XPI.line = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.12), XPI.mat); XPI.line.name = "xPlaceLine"; XPI.line.raycast = () => {}; }
  if (!XPI.arrow) { const g = new THREE.ConeGeometry(0.22, 0.55, 12); g.rotateX(-Math.PI / 2); XPI.arrow = new THREE.Mesh(g, XPI.mat); XPI.arrow.name = "xPlaceArrow"; XPI.arrow.raycast = () => {}; } // Turret facing arrow (points along -z, turned by rotation.y)
  if (!s || s.wall || !Number.isFinite(s.face)) { if (XPI.arrow.parent) scene.remove(XPI.arrow); }
  else { if (!XPI.arrow.parent) scene.add(XPI.arrow); const d = Math.max(0.3, s.r) + 0.35; XPI.arrow.position.set(s.x - Math.sin(s.face) * d, s.y + 0.08, s.z - Math.cos(s.face) * d); XPI.arrow.rotation.set(0, s.face, 0); }
  if (!s) { if (XPI.ring.parent) scene.remove(XPI.ring); if (XPI.line.parent) scene.remove(XPI.line); xPlaceDevHide(); XPI.s = null; return; }
  XPI.s = s; XPI.mat.color.setHex(s.ok ? s.c : 0xff4655);
  if (s.wall) { xPlaceDevHide(); if (XPI.ring.parent) scene.remove(XPI.ring); if (!XPI.line.parent) scene.add(XPI.line); XPI.line.scale.set(s.wall, 1, 1); XPI.line.position.set(s.x, s.y + 0.05, s.z); XPI.line.rotation.set(0, Number.isFinite(s.face) ? s.face : yaw, 0); }
  else { if (XPI.line.parent) scene.remove(XPI.line);
    const dn = XPDEV[J.pick + "." + q.k], ghost = dn ? xPlaceDev(J.pick + "." + q.k, s) : (xPlaceDevHide(), false);
    // the device ghost only takes over once its model is in the scene (it loads async): until then the ring is the indicator, so a
    // slow or failed model load can never leave the ability in hand with no placement preview at all (test_place_indicator)
    if (ghost) { if (XPI.ring.parent) scene.remove(XPI.ring); }
    else { if (!XPI.ring.parent) scene.add(XPI.ring); XPI.ring.scale.setScalar(Math.max(0.3, s.r)); XPI.ring.position.set(s.x, s.y + 0.05, s.z); } }
}
(window.XHK || (window.XHK = [])).push(function xPlaceHook() { try { xPlaceTick(); } catch (e) { xE(e); } });
// device placement ghosts: a hologram of the actual device model at the aim spot instead of a bare ring
// (official: placing Trademark/Rendezvous/Alarmbot/Turret shows the device as a translucent ghost; zone abilities like Cyber Cage keep the ring)
const XPDEV = { "Chamber.c": ["trademark", 0.42], "Chamber.e": ["rendezvous", 0.55], "Killjoy.q": ["alarmbot", 0.45], "Killjoy.e": ["turret", 0.95] };
function xPlaceDev(name, s) { const D = XPI.dev || (XPI.dev = { key: "", g: null, mats: [], dy: 0 }); /* true when the ghost is in the scene and drawn */
  if (D.key !== name) { if (D.g && D.g.parent) D.g.parent.remove(D.g); D.key = name; D.g = null; D.mats = []; D.dy = 0;
    const def = XPDEV[name]; xvLoad(def[0]).then((gl) => { if (D.key !== name) return; const o = THREE.SkeletonUtils.clone(gl.scene);
      const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()), m = Math.max(sz.x, sz.y, sz.z) || 1, k = def[1] / m;
      o.scale.setScalar(k); const b2 = new THREE.Box3().setFromObject(o);
      o.traverse((x) => { if (x.isMesh || x.isSkinnedMesh) { x.castShadow = x.receiveShadow = false; x.raycast = () => {}; x.frustumCulled = false;
        const ms = [].concat(x.material).map((mm) => { const c = mm.clone(); c.map = null; c.transparent = true; c.opacity = 0.55; c.depthWrite = false; if ("emissive" in c) c.emissive = new THREE.Color(0); return c; });
        x.material = ms.length === 1 ? ms[0] : ms; D.mats.push(...ms); } });
      D.g = o; D.dy = -b2.min.y; }).catch((e) => { D.key = ""; }); return false; }
  if (!D.g) return false;
  if (!D.g.parent) scene.add(D.g);
  D.g.position.set(s.x, s.y + D.dy + 0.02, s.z); D.g.rotation.y = Number.isFinite(s.face) ? s.face : yaw + Math.PI;
  const tint = s.ok ? 0xbfe8ff : 0xff4655;
  for (const mt of D.mats) { if (mt.color) mt.color.setHex(tint); if (mt.emissive) mt.emissive.setHex(tint).multiplyScalar(0.35); } return true; }
function xPlaceDevHide() { const D = XPI.dev; if (D && D.g && D.g.parent) D.g.parent.remove(D.g); }
window.xPlace = { aim: xAimPlace, ok: xPlaceOk, spot: xPlaceSpot, tick: xPlaceTick, st: XPI, max: XPLACE };
// ---- From the Shadows online: the trusted server roots Omen through the 1.5 s windup (origin) and the 2.5 s Shade (target) and sends him
// back when the Shade is hit or X is pressed again (server tickShadows / shadeCancel; roundState channel {kind:'shadows', shade}). The page
// holds still too, so prediction does not walk off and get snapped back; offline the same rule is okTick's J.fts (ftsPin / ftsCancel).
const XFTS = { ph: "", p: null, veil: null };
function xFtsNetTick() {
  const on = typeof NET !== "undefined" && NET.socket && J.pick === "Omen" && player && player.hp > 0, ch = on && typeof netChannel !== "undefined" && netChannel && netChannel.kind === "shadows" && netChannel.remaining > 0 ? netChannel : null;
  if (!ch) { if (XFTS.veil) { try { omxEnd(XFTS.veil); } catch(e) {} XFTS.veil=null; } if (XFTS.ph) { XFTS.ph = ""; XFTS.p = null; if (typeof XABA !== "undefined") XABA.ftsT = 0; } return; } // over or cancelled: the FP channel pose ends with it
  const ph = ch.shade ? "shade" : "wind";
  if (XFTS.ph !== ph) { if(XFTS.veil) { try { omxEnd(XFTS.veil); } catch(e) {} XFTS.veil=null; } XFTS.ph = ph; XFTS.p = ph === "wind" ? [player.x, player.y, player.z] : null; if(ph === "shade") { /* persistent owner overlay from private authoritative channel, no observer burst replay */ try { XFTS.veil=omxVeil("Shade",ch.remaining); } catch(e) {} } }
  if (!XFTS.p) { const d = typeof XABA !== "undefined" && XABA.sent && Array.isArray(XABA.sent.p) ? XABA.sent.p : null; if (d && Math.hypot(player.x - d[0], player.z - d[1]) > 1.5) return; XFTS.p = [player.x, player.y, player.z]; } // Shade: hold where the server's snap put him
  player.x = XFTS.p[0]; player.y = XFTS.p[1]; player.z = XFTS.p[2]; player.vx = player.vz = 0;
}
(window.XHK || (window.XHK = [])).push(function xFtsHook() { try { xFtsNetTick(); } catch (e) { xE(e); } });
window.xFts = { tick: xFtsNetTick, st: XFTS };
// ---- Surface placement indicators (Valorant: the crosshair becomes an indicator, coloured on a viable spot, red on an unviable one):
//  Cypher Trapwire (C): the wire line between its two anchors (cyWireSpot: 20 m reach, 15 m wire); Spycam (E): a disc on the wall facing out
//  (cyCamSpot: vertical terrain within 20 m, <= 4.5 m up); Reyna Leer (C): the eye's spot 10 m ahead (ryLeerSpot); Breach Aftershock (C) /
//  Flashpoint (Q): a ring on the near face where the crosshair meets the wall and a floor ring where the charge comes out on the far side
//  (bcWallSpot: 35 m reach, 10 m through). Shown while the ability is in hand (J.eq drawing / ready); was: none of these showed anything.
const XSURF = { Cypher: { c: "wire", e: "cam" }, Reyna: { c: "leer" }, Breach: { c: "breach", q: "breach" } };
const XSI = { m: {} };
function xSurfMesh(name, geo) { /* geo: a factory, called once */ let m = XSI.m[name]; if (!m) { m = XSI.m[name] = new THREE.Mesh(geo(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); m.name = name; m.raycast = () => {}; } return m; }
function xSurfShow(m, on) { if (on && !m.parent) scene.add(m); else if (!on && m.parent) scene.remove(m); }
function xSurfSpot() { const q = J.eq, t = q && XSURF[J.pick], kind = t && t[q.k]; if (!kind) return null;
  try { if (kind === "wire") return Object.assign({ kind }, cyWireSpot() || { ok: false, none: true }); if (kind === "cam") return Object.assign({ kind }, cyCamSpot() || { ok: false, none: true });
    if (kind === "leer") return Object.assign({ kind }, ryLeerSpot()); const b = bcWallSpot(); return { kind, near: b && b.near, far: b && b.far, ok: !!(b && b.far), none: !b }; } catch (e) { xE(e); return null; } }
function xSurfTick() {
  const q = J.eq, show = q && (q.st === "draw" || q.st === "ready" || q.st === "hold") && running && player && player.hp > 0 && jOn(), s = show ? xSurfSpot() : null; XSI.s = s;
  const line = xSurfMesh("xSurfWire", () => new THREE.BoxGeometry(1, 0.05, 0.05)), cam = xSurfMesh("xSurfCam", () => new THREE.RingGeometry(0.12, 0.3, 24)), eye = xSurfMesh("xSurfLeer", () => new THREE.RingGeometry(0.35, 0.5, 24)),
    nr = xSurfMesh("xSurfNear", () => new THREE.RingGeometry(0.4, 0.55, 32)), fr = xSurfMesh("xSurfFar", () => new THREE.RingGeometry(0.8, 1, 40)), bad = 0xff4655;
  xSurfShow(line, !!s && s.kind === "wire" && !s.none); xSurfShow(cam, !!s && s.kind === "cam" && !s.none); xSurfShow(eye, !!s && s.kind === "leer"); xSurfShow(nr, !!s && s.kind === "breach" && !!s.near); xSurfShow(fr, !!s && s.kind === "breach" && !!s.far);
  if (!s) return;
  if (s.kind === "wire" && !s.none) { const L = Math.hypot(s.a.x - s.b.x, s.a.z - s.b.z); line.material.color.setHex(s.ok ? 0x3fd0c0 : bad); line.scale.set(L, 1, 1); line.position.set((s.a.x + s.b.x) / 2, s.fy + 0.35, (s.a.z + s.b.z) / 2); line.rotation.set(0, Math.atan2(-(s.a.z - s.b.z), s.a.x - s.b.x), 0); }
  if (s.kind === "cam" && !s.none) { cam.material.color.setHex(s.ok ? 0x3fd0c0 : bad); cam.position.set(s.x, s.y, s.z); cam.lookAt(s.x + s.nx, s.y + s.ny, s.z + s.nz); }
  if (s.kind === "leer") { eye.material.color.setHex(0xc04cff); eye.position.set(s.x, s.y, s.z); eye.lookAt(pEye()); }
  if (s.kind === "breach") { const c = s.ok ? 0xf2a93a : bad; nr.material.color.setHex(c); fr.material.color.setHex(c);
    if (s.near) { const n = s.near; nr.position.set(n.x + (n.nx || 0) * 0.03, n.y + (n.ny || 0) * 0.03, n.z + (n.nz || 0) * 0.03); nr.lookAt(n.x + (n.nx || 0), n.y + (n.ny || 0), n.z + (n.nz || 0)); }
    if (s.far) { fr.position.set(s.far.x, s.far.y + 0.05, s.far.z); fr.rotation.set(-Math.PI / 2, 0, 0); } }
}
(window.XHK || (window.XHK = [])).push(function xSurfHook() { try { xSurfTick(); } catch (e) { xE(e); } });
window.xSurf = { spot: xSurfSpot, tick: xSurfTick, st: XSI };
// ---- OMEN SHROUDED STEP LOOK (lane vs-abilanim, Jeff 2026-12-11 11:42 "Omen's shrouded step hand animation and indicator doesnt
// look like actual valorant") ----
// Before: the held item was the generic additive energy ball (a bright lilac sphere) and the aim indicator was the shared flat
// placement ring in a light violet. Reference (visual only; qa/abilanim/ref/omen_sheet.jpg = valorant.fandom.com/wiki/
// Shrouded_Step "Equip", "Cast", "Activation", 3P stills): dark gloved hands with smoke; the cast drags long dark violet-black
// smoke tendrils across the view with cyan-blue accents; wiki: 0.5 s equip, 15 m max cast distance, 0.7 s windup + 0.5 s
// arrival = 1.2 s. Our take (procedural, own shapes): the orb in the hand is a near-black smoky ball with a violet rim and
// violet wisps curling up off it; the target marker is a dark swirling disc (violet arms turning on a near-black core, cyan
// rim) with a thin dark shadow pillar rising out of it (fades to the top), red when the spot cannot be reached; the same
// disc + pillar stand at the destination through the 1.2 s step (beside the existing flame mark and tendril bursts).
var XSHD = { err: null, ind: null, u: { value: 0 } };
var XSHD_SWIRL = "uniform float uT;uniform float uA;uniform vec3 uC;uniform vec3 uR;varying vec2 vUv;void main(){vec2 p=vUv*2.0-1.0;float r=length(p);if(r>1.0)discard;" +
  "float a=atan(p.y,p.x);float arms=0.5+0.5*sin(a*3.0+r*7.5-uT*3.2);arms=smoothstep(0.55,1.0,arms)*smoothstep(1.0,0.25,r);" +
  "float rim=smoothstep(0.86,0.95,r)*smoothstep(1.0,0.96,r);float core=smoothstep(0.95,0.2,r);" +
  "vec3 c=mix(vec3(0.03,0.01,0.06),uC,arms*0.9)+uR*rim*1.2;float al=(core*0.72+arms*0.35+rim*0.9)*uA;gl_FragColor=vec4(c,al);}";
var XSHD_PILLAR = "uniform float uT;uniform float uA;uniform vec3 uC;varying vec2 vUv;void main(){float e=abs(vUv.x*2.0-1.0);" +
  "float w=0.5+0.5*sin(vUv.y*14.0-uT*4.0+vUv.x*6.283);float edge=smoothstep(0.25,0.95,abs(sin(vUv.x*6.283)));" +
  "float fade=smoothstep(1.0,0.35,vUv.y)*smoothstep(0.0,0.06,vUv.y);vec3 c=mix(vec3(0.02,0.0,0.05),uC,edge*0.55+w*0.15);" +
  "gl_FragColor=vec4(c,(0.55+0.3*edge)*fade*uA);}";
var XSHD_VS = "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
function xShdMat(frag, add) { return new THREE.ShaderMaterial({ uniforms: { uT: XSHD.u, uA: { value: 1 }, uC: { value: new THREE.Color(0x8a5cff) }, uR: { value: new THREE.Color(0x5fd8ff) } },
  vertexShader: XSHD_VS, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }); }
// disc (r 0.75 m) + pillar (2.2 m) group; reused by the aim indicator and the destination mark
function xShdMarkGroup() { const g = new THREE.Group(); g.name = "xshd-mark";
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), xShdMat(XSHD_SWIRL)); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.04; disc.renderOrder = 2;
  const pg = new THREE.CylinderGeometry(0.06, 0.13, 2.2, 14, 1, true); pg.translate(0, 1.1, 0); const pil = new THREE.Mesh(pg, xShdMat(XSHD_PILLAR)); pil.renderOrder = 3;
  const mote = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xa98bff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  mote.position.y = 2.25; for (const o of [disc, pil, mote]) { o.raycast = () => {}; o.frustumCulled = false; g.add(o); } g.userData.p = { disc, pil, mote }; return g; }
function xShdColor(g, ok, a) { const p = g.userData.p; p.disc.material.uniforms.uC.value.setHex(ok ? 0x8a5cff : 0xff4655); p.disc.material.uniforms.uR.value.setHex(ok ? 0x5fd8ff : 0xff8a8a); p.pil.material.uniforms.uC.value.setHex(ok ? 0x8a5cff : 0xff4655);
  p.disc.material.uniforms.uA.value = a; p.pil.material.uniforms.uA.value = a; p.mote.material.color.setHex(ok ? 0xa98bff : 0xff7a85); p.mote.material.opacity = 0.8 * a; p.mote.position.y = 2.25 + 0.06 * Math.sin(XSHD.u.value * 3); p.pil.rotation.y = XSHD.u.value * 0.8; }
// the aim indicator: replaces the shared ring for Omen C while it is equipped
if (typeof xPlaceTick === "function") { const t0 = xPlaceTick; xPlaceTick = function () { const r = t0.apply(this, arguments);
  try { const s = XPI.s, q = J.eq, on = !!(s && q && q.k === "c" && J.pick === "Omen"); XSHD.u.value = (typeof performance !== "undefined" ? performance.now() : 0) / 1000;
    if (on) { if (!XSHD.ind) XSHD.ind = xShdMarkGroup(); if (XPI.ring.parent) scene.remove(XPI.ring); if (XSHD.ind.parent !== scene) scene.add(XSHD.ind); XSHD.ind.position.set(s.x, s.y + 0.01, s.z); xShdColor(XSHD.ind, !!s.ok, 1); }
    else if (XSHD.ind && XSHD.ind.parent) XSHD.ind.parent.remove(XSHD.ind); } catch (e) { XSHD.err = String(e); } return r; }; }
// the destination during the 1.2 s step: the same disc + pillar (beside omxStepMark's flame / tendrils), shrinking into the arrival
if (typeof omxStepMark === "function") { const m0 = omxStepMark; omxStepMark = function (p) { const h = m0.apply(this, arguments);
  try { const g = xShdMarkGroup(); g.position.set(p.x, (p.y || 0) + 0.01, p.z); const T = 1.25; omxFx(T, [g], (dt, age, k) => { XSHD.u.value = omxU.value; xShdColor(g, true, Math.min(1, age / 0.12) * (1 - k * k)); g.scale.set(1 - 0.35 * k, 1 + 0.2 * k, 1 - 0.35 * k); }); } catch (e) { XSHD.err = String(e); } return h; }; }
// the shadow orb in the hand (all of Omen's held items: the same smoky ball)
function xShdOrb(P) { try { while (P.g.children.length) P.g.remove(P.g.children[0]); P.halo = null;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.034, 18, 14), new THREE.MeshBasicMaterial({ color: 0x0c0614, transparent: true, opacity: 0.96, depthWrite: true, fog: false }));
  const rim = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 14), new THREE.ShaderMaterial({ uniforms: { uT: XSHD.u }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
    fragmentShader: "uniform float uT;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.0-abs(dot(vN,vV)),2.2);float n=0.75+0.25*sin(uT*7.0+vN.y*9.0);gl_FragColor=vec4(vec3(0.55,0.32,1.0)*f*n,f);}" }));
  const wisps = []; for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x7a4cff : 0x5fd8ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); wisps.push(w); }
  for (const o of [core, rim].concat(wisps)) { o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = 11; P.g.add(o); } P.shd = { core, rim, wisps }; P.ok = true; } catch (e) { XSHD.err = String(e); } }
function xShdOrbTick(P) { const S = P.shd; if (!S) return; const t = XSHD.u.value = (typeof performance !== "undefined" ? performance.now() : 0) / 1000;
  S.core.scale.setScalar(1 + 0.06 * Math.sin(t * 5)); S.wisps.forEach((w, i) => { const ph = (t * 0.9 + i / S.wisps.length) % 1, a = i * 2.1 + t * 2.4; w.position.set(Math.cos(a) * (0.035 + 0.02 * ph), -0.01 + 0.09 * ph, Math.sin(a) * (0.035 + 0.02 * ph)); w.material.opacity = 0.75 * (1 - ph); w.scale.setScalar(1 + ph * 1.5); }); }
if (typeof xAfProp === "function") { const p0 = xAfProp; xAfProp = function (R, sp, set) { const P = p0.apply(this, arguments); try { if (R && R.ag === "Omen" && sp && !sp.prop && P) { if (!P.shd) xShdOrb(P); xShdOrbTick(P); } } catch (e) { XSHD.err = String(e); } return P; }; }
window.xShadeStep = { XSHD, group: xShdMarkGroup, orb: xShdOrb };
// ---- END ABILITY TARGETING ----
