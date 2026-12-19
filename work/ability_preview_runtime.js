// ---- ABILITY PREVIEW (on-demand side-by-side compare: ValorStrike demo + official VALORANT clip) ----
// Opened from the Home top bar. Nothing here loads at page start: the picker fetches
// assets/preview/index.json and the single selected clip on demand. The ValorStrike side
// is the real game scene: an offline Deathmatch (Ascent) with the bots removed, the player
// placed at a clear spot aimed at a wall, the real ability cast through the real key path
// (KeyboardEvent -> jKey / equip flow), and the whole loop reset every few seconds.
(function () {
  if (window.XAVP) return;
  var KEYS = ["c", "q", "e", "x"], KL = ["C", "Q", "E", "X"];
  function $(id) { return document.getElementById(id); }
  function agSlug(a) { return String(a).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function portrait(a) {
    try { var u = hudPortrait(a); if (u) return u; } catch (e) {}
    return (typeof VS_ASSET_BASE === "string" ? VS_ASSET_BASE : "") + "models/valorant/agents/portraits/" + String(a).toLowerCase().replace(/[^a-z0-9]/g, "") + ".png";
  }
  // The preview's own small table: self-heal needs a hurt player; extra key presses show the recast half of an ability.
  var AVP_HP = { "Sage|e": 55 };
  var AVP_POST = {
    "Jett|e": [[1.2, "KeyE"]],      // armed Tailwind: E again dashes
    "Raze|q": [[1.0, "KeyQ"]],      // thrown Blast Pack: Q again detonates
    "Killjoy|c": [[1.6, "KeyC"]],   // placed Nanoswarm: C again triggers it
    "Cypher|q": [[1.0, "KeyQ"]],    // tossed Cyber Cage: Q again activates it
    "Chamber|e": [[1.4, "KeyE"]]    // placed Rendezvous: E again returns
  };
  var AVP_LOOP = { default: 7.4 };
  // The demo runs on its own small map ("preview", built by work/build_preview_spot.cjs): one enclosed room of
  // Ascent (B Boat House) with its walls, floor and ceiling, collision and nav nodes. Same native-map pipeline and
  // materials, but ~8 MiB instead of the whole 468 MiB map, so the phone preview does not wait for the full map load.
  var AVP_MAP = "preview";
  var AVP_SPOT = { x: -56.8, y: 4.1, z: -18.3, yaw: 2.36 };

  var A = {
    open: false, on: false, agent: "Jett", key: "c", agentSet: false,
    ref: null, refWait: null, refErr: 0,
    sceneOn: false, needSetup: false, mute: null, home: null,
    t: 0, phase: 0, eqT: 0, castT: 0, fireUpAt: 0, keyUpAt: 0, post: null, postI: 0, loopLen: 7.4,
    frames: 0, lastErr: "", lastCast: "", pend: 0, previewMap: false, pick0: null, map0: null, tdm0: false, esc0: false
  };

  function refBase() { return window.XAVP_REF_BASE || ((typeof VS_ASSET_BASE === "string" ? VS_ASSET_BASE : "") + "assets/preview/"); }

  // ---------- styles ----------
  var CSS = [
    "#xAvp{position:fixed;inset:0;z-index:2147483000;background:#0d151d;color:#ece8e1;font-family:'Segoe UI',system-ui,-apple-system,Roboto,Helvetica,Arial,sans-serif;display:flex;flex-direction:column;text-transform:none;letter-spacing:0}",
    "#xAvp[hidden]{display:none}",
    "#xAvp *{box-sizing:border-box}",
    ".x-avp-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:#111c26;border-bottom:1px solid rgba(236,232,225,.12);flex:none}",
    ".x-avp-brand b{display:block;font-size:15px;letter-spacing:.14em;color:#ff4655}",
    ".x-avp-brand span{font-size:11px;color:rgba(236,232,225,.62);letter-spacing:.04em}",
    "#xAvpClose{width:40px;height:40px;border:1px solid rgba(236,232,225,.2);background:none;color:#ece8e1;font-size:22px;line-height:1;cursor:pointer;flex:none}",
    "#xAvpPick{flex:1;display:flex;gap:14px;padding:14px;min-height:0;overflow:hidden}",
    "#xAvpPick[hidden]{display:none}",
    ".x-avp-grid{flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:6px;overflow-y:auto;align-content:start;padding-right:4px;-webkit-overflow-scrolling:touch}",
    ".x-avp-ag{position:relative;aspect-ratio:1;border:1px solid rgba(236,232,225,.14);background:#16222d center/cover no-repeat;cursor:pointer;padding:0;color:#ece8e1;overflow:hidden}",
    ".x-avp-ag span{position:absolute;left:0;right:0;bottom:0;font-size:8.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;text-align:center;padding:2px 0;background:rgba(9,14,20,.72);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".x-avp-ag.on{border-color:#ff4655;box-shadow:inset 0 -3px 0 #ff4655}",
    ".x-avp-side{width:min(42%,300px);flex:none;display:flex;flex-direction:column;gap:10px;min-width:0}",
    ".x-avp-name{font-size:20px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}",
    ".x-avp-keys{display:flex;flex-direction:column;gap:6px}",
    ".x-avp-key{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border:1px solid rgba(236,232,225,.14);background:#16222d;color:#ece8e1;cursor:pointer;text-align:left;font:inherit}",
    ".x-avp-key b{width:22px;height:22px;display:grid;place-items:center;background:rgba(236,232,225,.1);font-size:12px;flex:none}",
    ".x-avp-key i{width:22px;height:22px;display:grid;place-items:center;flex:none}",
    ".x-avp-key i svg{width:20px;height:20px;display:block}",
    ".x-avp-key span{font-size:13px;font-weight:600;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".x-avp-key em{font-size:9px;font-style:normal;letter-spacing:.06em;color:rgba(236,232,225,.5);flex:none}",
    ".x-avp-key.on{border-color:#ff4655;background:#22303d}",
    ".x-avp-play{margin-top:auto;height:50px;border:0;background:#ff4655;color:#fff;font:800 17px/1 inherit;font-family:inherit;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}",
    ".x-avp-play:disabled{opacity:.55}",
    ".x-avp-note{font-size:11px;line-height:1.45;color:rgba(236,232,225,.62);margin:0}",
    "#xAvpRun{flex:1;display:flex;flex-direction:column;min-height:0}",
    "#xAvpRun[hidden]{display:none}",
    ".x-avp-panes{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:2px;min-height:0;background:#22303d}",
    ".x-avp-pane{position:relative;overflow:hidden;background:#000;min-height:0;min-width:0}",
    ".x-avp-pane canvas{position:absolute;left:0;top:0;width:100%!important;height:100%!important;display:block}",
    ".x-avp-pane video{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;background:#000;display:block}",
    ".x-avp-tag{position:absolute;left:8px;top:8px;z-index:2;font-size:10px;font-weight:800;letter-spacing:.12em;padding:3px 6px;background:rgba(9,14,20,.72);color:#ece8e1;pointer-events:none}",
    ".x-avp-load{position:absolute;inset:0;display:grid;place-items:center;font-size:13px;color:rgba(236,232,225,.75);z-index:2;pointer-events:none;text-align:center;padding:10px}",
    ".x-avp-load[hidden]{display:none}",
    ".x-avp-noclip{position:absolute;inset:0;display:grid;place-items:center;font-size:13px;color:rgba(236,232,225,.6);padding:16px;text-align:center}",
    ".x-avp-noclip[hidden]{display:none}",
    ".x-avp-bar{flex:none;display:flex;align-items:center;gap:8px;padding:8px 10px;background:#111c26;border-top:1px solid rgba(236,232,225,.12);flex-wrap:wrap}",
    "#xAvpTitle{flex:1;min-width:120px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".x-avp-bar button{padding:9px 12px;border:1px solid rgba(236,232,225,.2);background:#16222d;color:#ece8e1;font:600 11px/1 inherit;font-family:inherit;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}",
    "#xAvpStop{border-color:#ff4655;color:#fff;background:#ff4655}",
    "body.x-avp-run #game > *{display:none!important}",
    "html body.x-avp-open #vsTop,html body.x-avp-open #vsHome,html body.x-avp-open #vsAg{display:none!important}",
    "body.vs-menu #vsTop .vt-nav #avpBtn{position:relative!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;width:auto!important;min-width:0!important;height:40px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;margin:0!important;padding:0 clamp(9px,1.35vw,20px)!important;background:none!important;border:0!important;border-radius:0!important;color:#c4cdd4!important;font:400 clamp(15px,1.32vw,19px)/1 var(--vs-t)!important;letter-spacing:.08em!important;text-transform:uppercase!important;white-space:nowrap!important;cursor:pointer!important;flex:none!important;transition:color .15s,background-color .15s}",
    "body.vs-menu #vsTop .vt-nav #avpBtn:hover{color:#fff!important}",
    "body.vs-menu #vsTop .vt-nav #avpBtn.on{background:linear-gradient(180deg,#e0414f 0%,#a92131 100%)!important;color:#fff8ef!important;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)!important}",
    "@media(max-width:820px),(max-height:500px){body.vs-menu #vsTop .vt-nav #avpBtn{height:32px!important;padding:0 6px!important;font-size:13px!important;letter-spacing:.02em!important}body.vs-menu #vsTop .vt-nav #avpBtn.on{clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)!important}}",
    "@media(max-width:520px){body.vs-menu #vsTop .vt-nav #avpBtn{padding:0 3px!important}}",
    "@media (orientation:portrait) and (max-width:820px){.x-avp-panes{grid-template-columns:1fr;grid-template-rows:1fr 1fr}}",
    "@media (max-width:760px){#xAvpPick{flex-direction:column;padding:10px;gap:10px;overflow-y:auto}.x-avp-grid{flex:none;max-height:36vh;grid-template-columns:repeat(auto-fill,minmax(50px,1fr))}.x-avp-side{width:100%;flex:none}.x-avp-play{margin-top:4px}.x-avp-top{padding:8px 10px}}"
  ].join("\n");

  var HTML =
    '<div class="x-avp-top"><div class="x-avp-brand"><b>ABILITY PREVIEW</b><span>ValorStrike demo vs the official VALORANT clip</span></div><button type="button" id="xAvpClose" aria-label="Close Ability Preview">×</button></div>' +
    '<div id="xAvpPick">' +
      '<div class="x-avp-grid" id="xAvpAgents" role="listbox" aria-label="Agent"></div>' +
      '<div class="x-avp-side">' +
        '<div class="x-avp-name" id="xAvpAgName">JETT</div>' +
        '<div class="x-avp-keys" id="xAvpKeys" role="listbox" aria-label="Ability"></div>' +
        '<button type="button" id="xAvpPlay" class="x-avp-play">▶ Play</button>' +
        '<p class="x-avp-note">Left: ValorStrike, the real ability cast in the game. Right: the official VALORANT ability clip (muted, loops). Loads only what you pick.</p>' +
      '</div>' +
    '</div>' +
    '<div id="xAvpRun" hidden>' +
      '<div class="x-avp-panes">' +
        '<div class="x-avp-pane" id="xAvpVS"><span class="x-avp-tag">VALORSTRIKE</span><span class="x-avp-load" id="xAvpLoad">Loading the game scene…</span></div>' +
        '<div class="x-avp-pane" id="xAvpRef"><span class="x-avp-tag">VALORANT · OFFICIAL</span><video id="xAvpVid" muted loop playsinline preload="auto" disablepictureinpicture></video><span class="x-avp-noclip" id="xAvpNoClip" hidden>No official clip for this agent yet</span></div>' +
      '</div>' +
      '<div class="x-avp-bar"><span id="xAvpTitle"></span><button type="button" id="xAvpReplay">Replay</button><button type="button" id="xAvpBack">Change ability</button><button type="button" id="xAvpStop">Close</button></div>' +
    '</div>';

  function build() {
    if ($("xAvp")) return;
    var st = document.createElement("style"); st.id = "xAvpCss"; st.textContent = CSS; document.head.appendChild(st);
    var d = document.createElement("div"); d.id = "xAvp"; d.hidden = true; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Ability Preview"); d.innerHTML = HTML;
    document.body.appendChild(d);
    $("xAvpClose").addEventListener("click", function () { closeAll(); });
    $("xAvpStop").addEventListener("click", function () { closeAll(); });
    $("xAvpBack").addEventListener("click", backToPick);
    $("xAvpReplay").addEventListener("click", function () { if (A.on) { try { beginRun(); } catch (e) {} } else startDemo(); });
    $("xAvpPlay").addEventListener("click", function () { play(); });
    // Home top bar button (new header #vsTop .vt-nav, old #lobby .x-lnav as fallback when #vsTop is absent)
    placeBtn();
    // The top bar can be built after this script or re-rendered: watch and put the button back if it is removed.
    try {
      if (window.MutationObserver && document.body) {
        var mo = new MutationObserver(function () { if (A.pend) return; A.pend = setTimeout(function () { A.pend = 0; placeBtn(); }, 200); });
        mo.observe(document.body, { childList: true, subtree: true });
      }
    } catch (e) {}
    try { window.addEventListener("load", placeBtn); window.addEventListener("pageshow", placeBtn); } catch (e) {}
  }
  function makeBtn() {
    var b = document.createElement("button");
    b.id = "avpBtn"; b.type = "button"; b.setAttribute("aria-label", "Ability Preview"); b.title = "Ability Preview · compare abilities with the real VALORANT clips";
    b.textContent = "Preview";
    b.addEventListener("click", function (e) { e.preventDefault(); try { blip(520, 0.06, "triangle", 0.1); } catch (er) {} openPicker(); });
    return b;
  }
  function placeBtn() {
    var nav = document.querySelector("#vsTop .vt-nav") || document.querySelector("#lobby .x-lnav");
    if (!nav) return false;
    var b = $("avpBtn"); if (!b) b = makeBtn();
    if (b.parentNode !== nav) { try { nav.appendChild(b); } catch (e) {} }
    try { b.classList.toggle("on", !!A.open); } catch (e) {}
    return true;
  }

  // ---------- reference clips ----------
  function loadRef() {
    if (A.ref) return Promise.resolve(A.ref);
    if (A.refWait) return A.refWait;
    A.refWait = fetch(refBase() + "index.json", { cache: "force-cache" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(function (j) { A.ref = j; A.refWait = null; A.refErr = 0; renderKeys(); return j; }).catch(function () { A.refWait = null; A.refErr = 1; renderKeys(); return null; });
    return A.refWait;
  }

  // ---------- picker ----------
  function renderAgents() {
    var g = $("xAvpAgents"); if (!g) return;
    if (!g.childNodes.length) {
      var names = Object.keys(KITS);
      g.innerHTML = names.map(function (a) {
        return '<button type="button" class="x-avp-ag" role="option" data-a="' + a + '" style="background-image:url(' + portrait(a) + ')" title="' + a + '"><span>' + a + "</span></button>";
      }).join("");
      g.addEventListener("click", function (e) {
        var b = e.target.closest(".x-avp-ag"); if (!b) return;
        A.agent = b.getAttribute("data-a"); renderAgents(); renderKeys();
        try { blip(520, 0.06, "triangle", 0.1); } catch (er) {}
      });
    }
    var ags = g.querySelectorAll(".x-avp-ag");
    for (var i = 0; i < ags.length; i++) { var on = ags[i].getAttribute("data-a") === A.agent; ags[i].classList.toggle("on", on); ags[i].setAttribute("aria-selected", on ? "true" : "false"); }
    var n = $("xAvpAgName"); if (n) n.textContent = String(A.agent).toUpperCase();
  }
  function renderKeys() {
    var box = $("xAvpKeys"); if (!box) return;
    var names = (KITS[A.agent] && KITS[A.agent].n) || ["", "", "", ""];
    var refA = A.ref && A.ref.agents && A.ref.agents[A.agent];
    box.innerHTML = KEYS.map(function (k, i) {
      var ic = ""; try { ic = abIco(A.agent, i); } catch (e) {}
      var tag = refA && refA[k] ? "" : (A.refErr ? "OFFLINE" : (A.ref ? "NO CLIP" : "…"));
      return '<button type="button" class="x-avp-key' + (k === A.key ? " on" : "") + '" role="option" data-k="' + k + '" aria-selected="' + (k === A.key ? "true" : "false") + '"><b>' + KL[i] + '</b><i>' + ic + "</i><span>" + (names[i] || "") + "</span>" + (tag ? "<em>" + tag + "</em>" : "") + "</button>";
    }).join("");
    box.onclick = function (e) {
      var b = e.target.closest(".x-avp-key"); if (!b) return;
      A.key = b.getAttribute("data-k"); renderKeys();
      try { blip(560, 0.05, "triangle", 0.1); } catch (er) {}
    };
  }

  function openPicker() {
    build();
    A.open = true;
    try { document.body.classList.add("x-avp-open"); } catch (e) {}
    placeBtn();
    var ov = $("xAvp"); ov.hidden = false;
    $("xAvpPick").hidden = false; $("xAvpRun").hidden = true;
    renderAgents(); renderKeys();
    loadRef();
    try { if (xQueue) xQueue.hidden = true; } catch (e) {}
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
  }
  function backToPick() {
    stopScene();
    $("xAvpRun").hidden = true; $("xAvpPick").hidden = false;
    renderKeys();
  }
  function closeAll() {
    stopScene();
    var ov = $("xAvp"); if (ov) ov.hidden = true;
    A.open = false;
    try { document.body.classList.remove("x-avp-open"); } catch (e) {}
    placeBtn();
  }

  // ---------- clip ----------
  function showClip() {
    var v = $("xAvpVid"), no = $("xAvpNoClip"); if (!v) return;
    var refA = A.ref && A.ref.agents && A.ref.agents[A.agent];
    var clip = refA && refA[A.key];
    if (clip) {
      no.hidden = true; v.hidden = false;
      var src = refBase() + clip.file + "?v=" + clip.v;
      if (v.getAttribute("data-src") !== src) { v.setAttribute("data-src", src); v.src = src; try { v.load(); } catch (e) {} }
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
    } else {
      v.hidden = true; no.hidden = false;
      try { v.pause(); v.removeAttribute("src"); v.removeAttribute("data-src"); v.load(); } catch (e) {}
    }
    var t = $("xAvpTitle"); if (t) { var nm = (KITS[A.agent] && KITS[A.agent].n && KITS[A.agent].n[KEYS.indexOf(A.key)]) || ""; t.textContent = A.agent + " · " + KL[KEYS.indexOf(A.key)] + " " + nm; }
  }
  function hideClip() {
    var v = $("xAvpVid"); if (!v) return;
    try { v.pause(); v.removeAttribute("src"); v.removeAttribute("data-src"); v.load(); } catch (e) {}
  }

  // ---------- the ValorStrike demo scene ----------
  function fit() {
    if (!A.on) return;
    var pane = $("xAvpVS"); if (!pane) return;
    var w = pane.clientWidth, h = pane.clientHeight; if (w < 8 || h < 8) return;
    try {
      var pr = 1; try { pr = (typeof xPR === "function") ? xPR() : 1; } catch (e) { pr = 1; }
      if (!(pr > 0.3) || !(pr < 4)) pr = Math.min(2, window.devicePixelRatio || 1);
      renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    } catch (e) {}
  }
  function muteGame() {
    try {
      if (!A.mute) A.mute = { m: !!S.muted, g: (typeof master !== "undefined" && master && master.gain) ? master.gain.value : -1 };
      S.muted = true; if (typeof master !== "undefined" && master && master.gain) master.gain.value = 0;
    } catch (e) {}
  }
  function unmuteGame() {
    try { if (A.mute) { S.muted = A.mute.m; if (typeof master !== "undefined" && master && master.gain && A.mute.g >= 0) master.gain.value = A.mute.g; A.mute = null; } } catch (e) {}
  }
  function pressKey(code) {
    try { keys[code] = true; } catch (e) {}
    var ev = null;
    try { ev = new KeyboardEvent("keydown", { code: code, key: code.indexOf("Key") === 0 ? code.slice(3).toLowerCase() : code, bubbles: true, cancelable: true }); } catch (e) {}
    if (ev) { try { window.dispatchEvent(ev); } catch (e) {} }
    A.keyUpAt = { t: A.t + 0.14, code: code };
  }
  function wallRay(rc, o, d) {
    rc.set(o, d); rc.far = 30;
    var h = rc.intersectObjects(solids, false)[0];
    return h ? h.distance : 0;
  }
  // Scan the 24 floor directions from the current spot for a real wall 4.5..12 m ahead (wall / flash / smoke abilities need one).
  function scanWall() {
    var gy = player.y || 0, x = player.x, z = player.z, best = null, rc = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3();
    try {
      for (var a = 0; a < 24; a++) {
        var yw = a / 24 * Math.PI * 2;
        try { yaw = yw; pitch = 0; } catch (e) {}
        d.set(-Math.sin(yw), 0, -Math.cos(yw));
        var r1 = wallRay(rc, o.set(x, gy + 2.15, z), d), r2 = wallRay(rc, o.set(x, gy + 1.05, z), d);
        var ok = false, dist = 0;
        if (r1 && r2 && Math.abs(r1 - r2) <= 0.9) { ok = true; dist = (r1 + r2) / 2; }
        var thru = false;
        try { var sp = bcWallSpot(35); if (sp && sp.far) { thru = true; if (!ok) { dist = sp.near.d; ok = dist >= 3.5 && dist <= 16; } } } catch (e) {}
        if (!ok && !thru) continue;
        if (!dist) dist = 8;
        var sc;
        if (dist >= 6.5 && dist <= 12) sc = 20 - Math.abs(dist - 8.5) * 0.8;
        else if (dist >= 4.5 && dist < 6.5) sc = 10;
        else if (dist > 12 && dist <= 26) sc = 8 - (dist - 12) * 0.4;
        else if (dist >= 3) sc = 1;
        else sc = -5;
        if (thru) sc += 8;
        if (!best || sc > best.sc) best = { sc: sc, wall: dist, yaw: yw };
      }
    } catch (e) {}
    return best;
  }
  function aimSpot() {
    var bs = null;
    if (A.previewMap) {
      // fixed spot of the small preview map: run the same wall scan from there (auto aim at a real wall)
      try { dmSpawnP(); } catch (e) {}
      if (player) { player.x = AVP_SPOT.x; player.y = AVP_SPOT.y; player.z = AVP_SPOT.z; player.vx = 0; player.vz = 0; player.vy = 0; }
      var c0 = scanWall();
      if (c0) bs = { sc: c0.sc, wall: c0.wall, yaw: c0.yaw, x: AVP_SPOT.x, y: AVP_SPOT.y, z: AVP_SPOT.z };
    }
    for (var n = 0; n < (A.previewMap ? 0 : 6); n++) {
      try { dmSpawnP(); } catch (e) {}
      var c = scanWall();
      if (c && (!bs || c.sc > bs.sc)) bs = { sc: c.sc, wall: c.wall, yaw: c.yaw, x: player.x, y: player.y || 0, z: player.z };
      if (bs && bs.sc >= 25) break;
    }
    if (bs) A.home = { x: bs.x, y: bs.y, z: bs.z, yaw: bs.yaw, pitch: 0 };
    else if (A.previewMap) A.home = { x: AVP_SPOT.x, y: AVP_SPOT.y, z: AVP_SPOT.z, yaw: AVP_SPOT.yaw, pitch: 0 };
    else A.home = { x: player.x, y: player.y || 0, z: player.z, yaw: yaw, pitch: 0 };
    A.wall = bs ? +bs.wall.toFixed(1) : 0;
    applyHome();
  }
  function applyHome() {
    var h = A.home; if (!h || !player) return;
    player.x = h.x; player.y = h.y; player.z = h.z; player.vx = 0; player.vz = 0; player.vy = 0; player.air = false; player.ch = 0;
    yaw = h.yaw; pitch = h.pitch;
  }
  function setupScene() {
    try { A.previewMap = !!(typeof NM !== "undefined" && NM && NM.current && NM.current.key === AVP_MAP); } catch (e) { A.previewMap = false; }
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    try { for (var i = 0; i < bots.length; i++) { var b = bots[i]; b.alive = false; if (b.g && b.g.parent) b.g.parent.remove(b.g); } } catch (e) {}
    try { for (var j = 0; j < allies.length; j++) { var a = allies[j]; a.alive = false; if (a.g && a.g.parent) a.g.parent.remove(a.g); } } catch (e) {}
    try { if (DM.lb) DM.lb.style.display = "none"; } catch (e) {}
    try { if (DM.el) DM.el.classList.remove("on"); } catch (e) {}
    try { FV.menu = false; } catch (e) {}
    try { var xb = $("xBuy"); if (xb) xb.classList.remove("on"); } catch (e) {}
    try { dmSpawnP(); } catch (e) {}
    aimSpot();
  }
  function beginRun() {
    A.t = 0; A.phase = 0; A.eqT = 0; A.castT = 0; A.fireUpAt = 0; A.keyUpAt = 0; A.post = null; A.postI = 0;
    var ag = A.agent, k = A.key;
    try { keys["KeyC"] = keys["KeyQ"] = keys["KeyE"] = keys["KeyX"] = false; fireHeld = false; } catch (e) {}
    try {
      J.pick = ag; J.e = 9; jRound(false);
      var M = (KITS[ag] && KITS[ag].mx) || {};
      J.c = M.c || 0; J.q = M.q || 0; J.e = M.e != null ? M.e : 1; J.ult = (KITS[ag] && KITS[ag].u) || 8;
      J.eq = null; J.cd = { c: 0, q: 0, e: 0, x: 0 }; J.hs = "";
      if (ag === "Omen") { J.oe = 0; J.oeM = J.e; }
    } catch (e) {}
    try { applyHome(); } catch (e) {}
    try { var hp = AVP_HP[ag + "|" + k]; player.hp = hp == null ? 100 : hp; player.armor = 50; } catch (e) {}
    A.post = AVP_POST[ag + "|" + k] || null;
    A.loopLen = AVP_LOOP[ag + "|" + k] || AVP_LOOP.default;
    try { if (typeof xVmAg === "function") xVmAg(ag); } catch (e) {}
    var le = $("xAvpLoad"); if (le) le.hidden = true;
  }
  function stopScene() {
    A.on = false; A.sceneOn = false; A.needSetup = false;
    try { if (typeof NM !== "undefined" && NM && NM.pending && NM.pending.key === AVP_MAP && typeof nmCancel === "function") nmCancel(false); } catch (e) {}
    try { if (A.pick0 != null) { FV.pick = A.pick0; A.pick0 = null; } if (A.map0 != null) { FV.map = A.map0; A.map0 = null; } FV.tdm = A.tdm0; FV.esc = A.esc0; } catch (e) {}
    try { running = false; } catch (e) {}
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    try { keys["KeyC"] = keys["KeyQ"] = keys["KeyE"] = keys["KeyX"] = false; fireHeld = false; } catch (e) {}
    try { jClear(); } catch (e) {}
    try { J.eq = null; J.on = false; J.dr = null; J.tw = null; J.dash = null; } catch (e) {}
    unmuteGame();
    try { var cv = renderer.domElement; $("game").prepend(cv); cv.style.width = ""; cv.style.height = ""; } catch (e) {}
    try { document.body.classList.remove("x-avp-run"); } catch (e) {}
    try { $("game").style.display = "none"; } catch (e) {}
    try { $("lobby").style.display = ""; } catch (e) {}
    try { FV.dm = false; FV.menu = false; } catch (e) {}
    hideClip();
    try { resize(); } catch (e) {}
  }
  function startDemo() {
    A.t = 0; A.phase = 0; A.frames = 0; A.lastErr = "";
    $("xAvpPick").hidden = true; $("xAvpRun").hidden = false;
    var le = $("xAvpLoad"); if (le) { le.hidden = false; le.textContent = "Loading the game scene…"; }
    if (A.sceneOn && typeof running !== "undefined" && running && mode === "five" && FV.dm) { beginRun(); return; }
    stopScene();
    try { xLob0 = false; } catch (e) {}
    try { document.body.classList.add("x-avp-run"); } catch (e) {}
    try { var pe1 = $("xPause"); if (pe1) pe1.classList.remove("on"); paused = false; } catch (e) {}
    muteGame();
    A.on = true; A.sceneOn = true; A.needSetup = true;
    try { J.pick = A.agent; } catch (e) {}
    try { if (typeof xVmAg === "function") xVmAg(A.agent); } catch (e) {}
    try { if (A.pick0 == null) { A.pick0 = FV.pick; A.map0 = FV.map; A.tdm0 = FV.tdm; A.esc0 = FV.esc; } FV.pick = AVP_MAP; FV.tdm = false; FV.esc = false; } catch (e) {}
    try { $("lobby").style.display = "none"; } catch (e) {}
    // startDM rides the match loading gate (xMatchLoad): behind the match loading screen it preloads every gun and rig
    // (all 20 guns, ~20 s on a throttled phone) and runs its own warm pass. The preview covers the scene with its own
    // loader and only holds the Classic, so hand off the gate for this call: the same Deathmatch start runs directly.
    try { var ml = window.xMatchLoad; window.xMatchLoad = null; try { startDM(); } finally { window.xMatchLoad = ml; } } catch (e) { A.lastErr = String(e); A.on = false; A.sceneOn = false; if (le) { le.hidden = false; le.textContent = "The demo scene could not start on this device."; } return; }
    try { $("game").style.display = "block"; } catch (e) {}
    try { $("xAvpVS").appendChild(renderer.domElement); } catch (e) {}
    fit();
  }
  function play() {
    startDemo();
    showClip();
    if (!A.ref && !A.refErr) loadRef().then(function () { if (A.on) showClip(); });
  }
  function demoTick(dt) {
    if (A.keyUpAt && A.t >= A.keyUpAt.t) { var ku = A.keyUpAt; A.keyUpAt = 0; try { keys[ku.code] = false; } catch (e) {} try { window.dispatchEvent(new KeyboardEvent("keyup", { code: ku.code, bubbles: true })); } catch (e) {} }
    if (A.fireUpAt && A.t >= A.fireUpAt) {
      A.fireUpAt = 0; try { fireHeld = false; } catch (e) {}
      try { var mq = J.eq; if (mq && mq.st === "mark" && xEqHold(mq) === "mark") { mq.st = "rel"; mq.t = XABT.rel; mq.alt = false; } } catch (e) {}
    }
    A.t += dt;
    if (A.phase === 0) {
      if (A.t >= 0.5) { pressKey("Key" + KL[KEYS.indexOf(A.key)]); A.phase = 1; A.eqT = 0; }
      return;
    }
    if (A.phase === 1) {
      A.eqT += dt;
      var q = null; try { q = J.eq; } catch (e) {}
      if (q && q.st === "ready") {
        var hk = ""; try { hk = xEqHold(q) || ""; } catch (e) {}
        try { fireHeld = true; xEqFire(false); } catch (e) {}
        A.fireUpAt = A.t + (hk === "mark" ? 0.1 : 0.45); A.phase = 2; A.castT = A.t + 0.22; A.postI = 0;
        return;
      }
      if (!q && A.eqT > 0.25) {
        // Chamber Headhunter (Q): the pistol is in hand through BC.eq; fire once when the 0.3 s equip is done.
        if (J.pick === "Chamber" && typeof BC !== "undefined" && BC.eq === "hp") {
          if (BC.cd > 0.06 || A.eqT > 3) { if (A.eqT > 3) { A.phase = 2; A.castT = A.t; A.postI = 0; } return; }
          try { bcFire(); } catch (e) {}
          A.phase = 2; A.castT = A.t; A.postI = 0; return;
        }
        A.phase = 2; A.castT = A.t; A.postI = 0; return;
      }
      if (A.eqT > 2.2) {
        try { fireHeld = true; xEqFire(false); } catch (e) {}
        A.fireUpAt = A.t + 0.45; A.phase = 2; A.castT = A.t + 0.22; A.postI = 0;
      }
      return;
    }
    if (A.post && A.postI < A.post.length) {
      var p = A.post[A.postI];
      if (A.t - A.castT >= p[0]) { A.postI++; pressKey(p[1]); }
    }
    if (A.t >= A.loopLen) { try { beginRun(); } catch (e) {} }
  }
  // The preview has no pointer lock and no pause menu: a lost pointer lock must not pause or cover the demo.
  try { if (paused) { paused = false; var pe0 = $("xPause"); if (pe0) pe0.classList.remove("on"); } } catch (e) {}
  // Called from fiveTick (wrapped below). Returns true while the preview owns the frame.
  function step(dt) {
    if (!A.on) return false;
    try {
      if (A.needSetup) { setupScene(); A.needSetup = false; beginRun(); }
      A.frames++;
      if (A.frames === 4) { var le = $("xAvpLoad"); if (le) le.hidden = true; }
      try { timeLeft = 900; } catch (e) {}
      tick(dt);
      demoTick(dt);
    } catch (e) { A.lastErr = String(e); try { xE(e); } catch (e2) {} }
    return true;
  }

  window.XAVP = {
    open: openPicker, close: closeAll, play: play, stop: stopScene, back: backToPick,
    step: step,
    layout: function () { if (A.on) fit(); },
    pick: function (a, k) { if (KITS[a]) A.agent = a; if (KEYS.indexOf(k) >= 0) A.key = k; renderAgents(); renderKeys(); },
    state: function () {
      var eq = null; try { eq = J.eq ? J.eq.st : null; } catch (e) {}
      var c = null; try { c = { c: J.c, q: J.q, e: J.e, ult: J.ult, cd: J.cd, tw: !!J.tw, dash: !!J.dash }; } catch (e) {}
      var v = $("xAvpVid");
      return { open: A.open, on: A.on, agent: A.agent, key: A.key, t: +A.t.toFixed(2), phase: A.phase, eq: eq, frames: A.frames, loopLen: A.loopLen, sceneOn: A.sceneOn, err: A.lastErr, wall: A.wall || 0,
        running: (typeof running !== "undefined") ? !!running : null, mode: (typeof mode !== "undefined") ? mode : null, hp: (typeof player !== "undefined" && player) ? player.hp : null,
        pos: (typeof player !== "undefined" && player) ? [+player.x.toFixed(2), +player.y.toFixed(2), +player.z.toFixed(2), +(+yaw).toFixed(2)] : null, ch: c,
        video: v ? { src: v.getAttribute("data-src") || "", paused: v.paused, t: +(+v.currentTime || 0).toFixed(2), rs: v.readyState } : null };
    },
    _press: pressKey, _A: A, _place: placeBtn,
    _probe: function () {
      var r = {};
      try { r.cy = cyCamSpot(); } catch (e) { r.cy = String(e); }
      try { r.xeqE = xEqMode("KeyE"); } catch (e) { r.xeqE = String(e); }
      try { r.cam = typeof BC !== "undefined" ? { cam: !!BC.cam, eq: BC.eq, cd: +(+BC.cd || 0).toFixed(2) } : null; } catch (e) { r.cam = String(e); }
      try { r.eye = pEye().toArray(); r.aim = jAim().toArray(); r.py = player.y; } catch (e) { r.pe = String(e); }
      return r;
    }
  };

  build();
  // Hooks: the preview owns the 5v5/DM tick while it runs; a screen resize re-fits the demo pane.
  try { var f0 = fiveTick; fiveTick = function (dt) { if (A.on) return step(dt); return f0.apply(this, arguments); }; } catch (e) {}
  try { var r0 = resize; resize = function () { r0.apply(this, arguments); try { if (A.on) fit(); } catch (e) {} }; } catch (e) {}
  try { var pz0 = pause; pause = function () { if (A.on) { try { paused = false; var pe = $("xPause"); if (pe) pe.classList.remove("on"); } catch (e) {} return; } return pz0.apply(this, arguments); }; } catch (e) {}
  window.addEventListener("resize", function () { try { if (A.on) fit(); } catch (e) {} });
  window.addEventListener("orientationchange", function () { try { if (A.on) setTimeout(fit, 250); } catch (e) {} });
})();
/* ---- B13 LOOK PASS BEGIN ---- */
// ===== BATCH 13 LOOK PASS: shared helpers + Omen =====
// Self-contained dfx look pass. No flat rings: shadow smoke, violet rune energy, cyan eyes.
function b13Ground(x, z, y) { try { const g = groundAt(x, z, 0.3, (y == null ? 3 : y) + 1); if (Number.isFinite(g)) return g; } catch (e) {} try { const g2 = xFy(x, z, y == null ? 3 : y); if (Number.isFinite(g2)) return g2; } catch (e) {} return y || 0; }
function b13RGB(h) { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }
function b13Mat(color, add, op) { return dfxMeshMat(null, add ? "add" : "norm", color, op == null ? 1 : op, false); }
function b13Cone() { return dfxGeom("b13cone", function () { return new THREE.ConeGeometry(0.5, 1, 8); }); }
function b13Mesh(parent, geo, mat, sx, sy, sz, x, y, z, rx, ry, rz) { return b5Mesh(parent, geo, mat, sx, sy, sz, x || 0, y || 0, z || 0, rx || 0, ry || 0, rz || 0); }
function b13Card(layer, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, o) { o = o || {}; dfxCard(layer, x, y, z, vx, vy, vz, birth, life, s0, s1, r, g, b, a, o.rot || 0, o.rspd == null ? 1.5 : o.rspd, o.grav || 0, o.fi == null ? 0.08 : o.fi, o.fo == null ? 0.5 : o.fo, o.shrink == null ? 0.4 : o.shrink, o.ax || 1, o.ay || 1, o.adv || 0, o.fr || 0); }
function b13E(layer, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, o) { o = o || {}; dfxCardEmit(layer, x, y, z, vx, vy, vz, dfxU.value, life, s0, s1, r, g, b, a, o.rot || 0, o.rspd == null ? 1.5 : o.rspd, o.grav || 0, o.fi == null ? 0.08 : o.fi, o.fo == null ? 0.5 : o.fo, o.shrink == null ? 0.4 : o.shrink, o.ax || 1, o.ay || 1, o.adv || 0, o.fr || 0); }
function b13Spr(fx, parent, tex, color, op, s, x, y, z) { const sp = dfxSprite(tex, color, op, s); sp.position.set(x || 0, y || 0, z || 0); (parent || scene).add(sp); return sp; }

// Omen Shrouded Step: body dissolves into dark violet shadow smoke with rising tendrils; arrival flashes violet and forms a smoke column.
function b13OmenStep(p, arrive) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.25, fx = dfxNew(TTL, p.x, gy + 1.0, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const dark = b13Mat(0x0e0820, false, 0.9), dark2 = b13Mat(0x180c36, false, 0.86), vio = b13Mat(0x7a4cff, true, 0.8), cyan = b13Mat(0x66d8ff, true, 0.88);
  b13Mesh(root, G.sph, dark, 0.34, 0.6, 0.34, 0, 0.92, 0);
  b13Mesh(root, G.cyl, dark2, 0.22, 1.2, 0.22, 0, 0.95, 0);
  const tend = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; const m = b13Mesh(root, b13Cone(), i % 2 ? dark2 : dark, 0.22 + (i % 2) * 0.08, 1.4 + (i % 3) * 0.35, 0.16, Math.cos(a) * 0.42, 0.9, Math.sin(a) * 0.42, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); tend.push({ m, a }); }
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; b13Mesh(root, b13Cone(), i % 2 ? vio : cyan, 0.10, 0.7 + (i % 2) * 0.3, 0.08, Math.cos(a) * 0.55, 1.2 + (i % 3) * 0.2, Math.sin(a) * 0.55, 0.1, 0, a); }
  const flash = b13Spr(fx, root, "magic5", arrive ? 0xb48cff : 0x8a5cff, 0.45, arrive ? 1.3 : 1.0, 0, arrive ? 0.95 : 0.8, 0);
  const glow = b13Spr(fx, root, "light1", 0x9a6cff, 0.3, 1.7, 0, 0.1, 0);
  const baseC = arrive ? 0xb08cff : 0x7a5cff;
  const cards = [["smoke", 30], ["vapor3", 26], ["magic5", 24], ["spark4", 18], ["arc2", 12], ["light1", 8]];
  const L = {}; for (const [t, m] of cards) L[t] = dfxLayer(fx, t, (t === "smoke" || t === "vapor3") ? "norm" : "add", "bill", m, true);
  for (let i = 0; i < 28; i++) { const a = i * 0.4488 + dfxRnd(i * 2.3) * 0.5, rr = 0.22 + dfxRnd(i * 1.7 + 3) * 0.7, h = 0.12 + dfxRnd(i * 3.1 + 5) * 2.1;
    b13Card(i % 2 ? L.smoke : L.vapor3, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.75, 1.5 + dfxRnd(i + 7) * 1.5, Math.sin(a) * 0.75, T0 + i * 0.008, 0.65 + dfxRnd(i + 9) * 0.35, 0.5 + (i % 3) * 0.16, 1.25 + (i % 2) * 0.35, 0.115, 0.065, 0.25, 0.93, { rot: a, rspd: 1.2, fo: 0.65, shrink: 0.3, ax: 1, ay: 1.3 }); }
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.5, rr = 0.3 + dfxRnd(i * 2.1 + 7) * 0.55, h = 0.25 + dfxRnd(i * 3.3 + 2) * 2.0;
    b13Card(L.magic5, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.5, 1.4 + dfxRnd(i + 3), Math.cos(a) * 0.5, T0 + 0.02 + i * 0.012, 0.5 + dfxRnd(i + 6) * 0.3, 0.22 + (i % 2) * 0.1, 0.6 + (i % 3) * 0.15, baseC, 0.3, 0.95, 0.32, { rot: a, rspd: 2.0, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.4 }); }
  for (let i = 0; i < 10; i++) { b13Card(L.spark4, p.x + (dfxRnd(i * 3.7) - 0.5) * 0.7, gy + 0.2 + dfxRnd(i * 4.1) * 1.6, p.z + (dfxRnd(i * 5.3) - 0.5) * 0.7, (dfxRnd(i + 2) - 0.5) * 0.9, 1.8 + dfxRnd(i + 5) * 2.0, (dfxRnd(i + 4) - 0.5) * 0.9, T0 + 0.02 + i * 0.015, 0.5 + dfxRnd(i) * 0.3, 0.18, 0.05, i % 2 ? 0.72 : 0.42, i % 2 ? 0.85 : 0.5, 1.0, 0.9, { rspd: 3.6, grav: 1.2, fo: 0.5, shrink: 0.4, ax: 1, ay: 1 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.55), die = Math.max(0, Math.min(1, (TTL - age) / 0.45)), grow = 0.5 + 0.5 * (1 - Math.pow(1 - k, 3));
    root.rotation.y += dt * (arrive ? -2.2 : 2.6); root.scale.set(1.0 + 0.45 * grow, 0.95 + 0.65 * grow, 1.0 + 0.45 * grow);
    for (const t of tend) { t.m.rotation.z = Math.sin(age * 5 + t.a) * 0.22; t.m.scale.y = (1.2 + 0.4 * k) * die; }
    flash.material.opacity = 0.42 * Math.max(0, 1 - age / 0.28) * die; flash.scale.setScalar((arrive ? 1.8 : 1.3) + age * 1.8); glow.material.opacity = 0.28 * Math.max(0, 1 - age / 0.6) * die;
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.05; for (let i = 0; i < 3; i++) { const a = dfxRnd(age * 17 + i * 4) * 6.3, rr = 0.35 + dfxRnd(age * 11 + i) * 0.65;
      b13E(i < 2 ? L.vapor3 : L.smoke, p.x + Math.cos(a) * rr, gy + 0.3 + dfxRnd(age * 13 + i) * 1.8, p.z + Math.sin(a) * rr, Math.cos(a) * 0.3, 1.2 + dfxRnd(age * 19 + i), Math.sin(a) * 0.3, 0.58, 0.7, 1.65, 0.115, 0.065, 0.25, 0.86 * die, { rot: a, rspd: 1.1, fo: 0.6, shrink: 0.3 });
      if (i === 0) b13E(L.magic5, p.x + Math.cos(a) * rr * 0.7, gy + 0.7 + dfxRnd(age * 23) * 1.4, p.z + Math.sin(a) * rr * 0.7, -Math.sin(a) * 0.4, 1.5, Math.cos(a) * 0.4, 0.4, 0.22, 0.5, baseC, 0.3, 0.95, 0.26 * die, { rot: a, rspd: 2.0, fo: 0.5, shrink: 0.3 }); } }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Omen Paranoia: bright violet-white shadow orb with dark smoke wake and cyan-white core, flies through walls.
function b13OmenParanoia(o, d, t) { try {
  o = dfxPP(o); const dx = d && d.x || 0, dy = d && d.y || 0, dz = d && d.z || 0, L0 = Math.hypot(dx, dy, dz) || 1, ux = dx / L0, uy = dy / L0, uz = dz / L0;
  const age0 = Number.isFinite(t) && t > 0 ? t : 0, SPEED = 20, RANGE = 25, TTL = Math.max(0.1, 1.48 - age0), T0 = dfxU.value, G = ifxGeos();
  const root = new THREE.Group(), yaw0 = Math.atan2(ux, uz); root.position.set(o.x + ux * SPEED * age0, o.y + uy * SPEED * age0, o.z + uz * SPEED * age0); root.rotation.y = yaw0; root.scale.setScalar(1.35); scene.add(root);
  const dark = b13Mesh(root, G.sph, b13Mat(0x0c0618, false, 0.96), 0.40, 0.36, 0.86, 0, 0, 0);
  const mid = b13Mesh(root, G.sph, b13Mat(0x2a1468, true, 0.75), 0.31, 0.28, 0.62, 0, 0.01, 0.05);
  const core = b13Mesh(root, G.sph, b13Mat(0xb48cff, true, 0.95), 0.19, 0.17, 0.30, 0, 0.02, 0.26);
  const eye = b13Mesh(root, G.sph, b13Mat(0xe8f8ff, true, 1), 0.11, 0.10, 0.16, 0, 0.02, 0.55);
  const swirl = new THREE.Group(); root.add(swirl); const arcG = dfxGeom("b13pArc", function () { return new THREE.TorusGeometry(1, 0.075, 5, 20, Math.PI * 1.3); });
  for (let i = 0; i < 4; i++) { const a = b13Mesh(swirl, arcG, b13Mat(i % 2 ? 0xc8a4ff : (i === 2 ? 0x66d8ff : 0x6a3cff), true, 0.8), 0.42 - i * 0.05, 0.42 - i * 0.04, 1.0, 0, 0, (i - 1.5) * 0.14, 0.6 * i, i * 1.9, i * 1.25); a.renderOrder = 5; }
  const sp = b13Spr(null, root, "magic5", 0xb088ff, 0.7, 3.0, 0, 0, 0.1);
  const sp2 = b13Spr(null, root, "star3", 0xe8dcff, 0.6, 1.7, 0, 0, 0.35);
  const fx = dfxNew(TTL, root.position.x, root.position.y, root.position.z); fx.objs.push(root); fx.centerObj = root;
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 44, true), vp = dfxLayer(fx, "vapor3", "norm", "bill", 40, true), gl = dfxLayer(fx, "magic5", "add", "bill", 36, true), sk = dfxLayer(fx, "spark4", "add", "bill", 20, true), arc = dfxLayer(fx, "arc2", "add", "bill", 18, true), st = dfxLayer(fx, "star3", "add", "bill", 12, true);
  for (let i = 0; i < 18; i++) { const back = (i / 18) * 7.5 + 0.3, j = 0.12 + (i % 3) * 0.08;
    b13Card(i % 2 ? sm : vp, root.position.x - ux * back + (dfxRnd(i * 1.7) - 0.5) * j * 3, root.position.y - uy * back + (dfxRnd(i + 3) - 0.5) * j * 3, root.position.z - uz * back + (dfxRnd(i + 5) - 0.5) * j * 3, -ux * 0.4, 0.2, -uz * 0.4, T0 - Math.min(age0, 0.28) + i * 0.008, 0.55 + (i % 4) * 0.1, 0.5 + (i % 3) * 0.2, 1.35 + (i % 2) * 0.4, 0.07, 0.04, 0.16, 0.8, { rspd: 1.2, fo: 0.55, shrink: 0.35, ax: 1, ay: 1.2 });
    if (i % 2 === 0) b13Card(gl, root.position.x - ux * back, root.position.y - uy * back, root.position.z - uz * back, -ux * 0.3, 0.25, -uz * 0.3, T0 + i * 0.009, 0.45, 0.5, 1.15, 0.55, 0.32, 0.95, 0.55, { rspd: 2.0, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.2 });
    if (i % 3 === 0) b13Card(arc, root.position.x - ux * back * 0.8, root.position.y - uy * back * 0.8, root.position.z - uz * back * 0.8, -ux * 0.2, 0.2, -uz * 0.2, T0 + i * 0.012, 0.38, 0.45, 0.95, 0.62, 0.42, 1.0, 0.72, { rot: i * 1.3, rspd: 3.2, fo: 0.45, shrink: 0.3, ax: 1, ay: 1.4 }); }
  fx._ne = 0; fx._ny = 0;
  fx.tick = function (dt, age) { const a = age + age0, dist = Math.min(RANGE, a * SPEED), vis = dist >= RANGE ? Math.max(0, 1 - (a - RANGE / SPEED) / 0.2) : (dist > 0.2 ? 1 : dist / 0.2);
    root.position.set(o.x + ux * dist, o.y + uy * dist, o.z + uz * dist); fx.cx = root.position.x; fx.cy = root.position.y; fx.cz = root.position.z; root.visible = vis > 0.02;
    root.scale.setScalar(1.35 + 0.08 * Math.sin(age * 17)); swirl.rotation.z += dt * 7.0; swirl.rotation.x += dt * 2.0; sp.material.opacity = 0.62 * vis; sp.scale.setScalar(2.8 + 0.4 * Math.sin(age * 12)); sp2.material.opacity = 0.55 * vis; eye.material.opacity = 0.9 * vis;
    fx._ne -= dt; if (fx._ne <= 0 && vis > 0.05) { fx._ne = 0.035; const s = 1;
      for (let k = 0; k < 2; k++) { const ox = (dfxRnd(age * 7 + k * 3.1) - 0.5) * 0.45, oz = (dfxRnd(age * 9 + k * 4.3) - 0.5) * 0.45;
        b13E(k ? vp : sm, root.position.x - ux * 0.6 + ox, root.position.y - uy * 0.6 + (dfxRnd(age * 11 + k) - 0.5) * 0.45, root.position.z - uz * 0.6 + oz, -ux * 0.7, 0.25, -uz * 0.7, 0.5, 0.55, 1.4, 0.07, 0.04, 0.16, 0.75 * vis, { rspd: 1.1, fo: 0.55, shrink: 0.35, ax: 1, ay: 1.2 });
        b13E(gl, root.position.x + ox * 0.5 - ux * 0.35, root.position.y + (dfxRnd(age * 13 + k) - 0.5) * 0.35, root.position.z + oz * 0.5 - uz * 0.35, -ux * 0.3 + (dfxRnd(age * 15 + k) - 0.5) * 0.5, 0.25, -uz * 0.3 + (dfxRnd(age * 17 + k) - 0.5) * 0.5, 0.4, 0.42, 1.0, 0.55, 0.32, 0.95, 0.55 * vis, { rspd: 2.2, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.2 }); }
      if (Math.sin(age * 19) > 0) b13E(sk, root.position.x, root.position.y, root.position.z, -ux * 0.6 + (dfxRnd(age * 21) - 0.5) * 1.2, 0.4, -uz * 0.6 + (dfxRnd(age * 23) - 0.5) * 1.2, 0.36, 0.16, 0.05, 0.68, 0.5, 1.0, 0.9 * vis, { rspd: 3.6, grav: 1, fo: 0.5, shrink: 0.4 });
      if (Math.sin(age * 13 + 1) > 0.4) b13E(arc, root.position.x, root.position.y, root.position.z, -ux * 0.25 + (dfxRnd(age * 27) - 0.5) * 0.8, 0.3, -uz * 0.25 + (dfxRnd(age * 29) - 0.5) * 0.8, 0.34, 0.42, 0.9, 0.64, 0.44, 1.0, 0.65 * vis, { rot: age * 4, rspd: 3.2, fo: 0.45, shrink: 0.3, ax: 1, ay: 1.4 });
      if (Math.sin(age * 17 + 2) > 0.6) b13E(st, root.position.x, root.position.y, root.position.z, -ux * 0.2, 0.2, -uz * 0.2, 0.3, 0.5, 1.3, 0.9, 0.82, 1.0, 0.55 * vis, { rot: age * 2, rspd: 2.2, fo: 0.45, shrink: 0.3 }); }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Omen Dark Cover: dark violet void sphere with swirling night smoke and a faint violet rim.
function b13OmenCover(p, r, seconds) { try {
  p = dfxPP(p); const R = r || 4.1, ttl = Math.max(0.9, seconds || 15), T0 = dfxU.value, gy = b13Ground(p.x, p.z, p.y), cy = gy + R * 0.86, fx = dfxNew(ttl, p.x, cy, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, cy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const core = b13Mesh(root, G.sph, b13Mat(0x05030c, false, 0.99), R * 0.72, R * 0.69, R * 0.72, 0, 0, 0); core.renderOrder = 2;
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 96, true), v1 = dfxLayer(fx, "vapor2", "norm", "bill", 70, true), v2 = dfxLayer(fx, "vapor3", "norm", "bill", 48, true), gw = dfxLayer(fx, "magic5", "add", "bill", 24, true), st = dfxLayer(fx, "star3", "add", "bill", 8, true);
  for (let i = 0; i < 34; i++) { const a = dfxRnd(i * 2.31 + 1) * 6.283, rad = R * (0.58 + 0.28 * dfxRnd(i * 1.77 + 4)), yy = (dfxRnd(i * 3.13 + 6) - 0.5) * R * 1.15; b13Card(i % 2 ? sm : v1, p.x + Math.cos(a) * rad, cy + yy, p.z + Math.sin(a) * rad, Math.cos(a) * 0.05, 0.03, Math.sin(a) * 0.05, T0 + 0.02 + i * 0.004, ttl * 0.95, R * (0.5 + 0.16 * dfxRnd(i + 3)), R * (0.74 + 0.2 * dfxRnd(i * 1.9)), 0.34, 0.18, 0.74, 0.9, { rot: dfxRnd(i * 5.7) * 6.3, rspd: (dfxRnd(i * 7.3) - 0.5) * 0.05, fo: 0.92, shrink: 0.14, ax: 1, ay: 1 }); }
  const N = 62;
  for (let i = 0; i < N; i++) { const y = 1 - (2 * (i + 0.5)) / N, a = i * 2.399963, rr = Math.sqrt(Math.max(0.01, 1 - y * y)), rad = R * (0.56 + 0.34 * dfxRnd(i * 1.7 + 3)), dx = Math.cos(a) * rr, dz = Math.sin(a) * rr, dy = y * 0.84, sh = 0.76 + 0.3 * dfxRnd(i * 3.3 + 2);
    const L = i % 2 === 0 ? sm : v1;
    b13Card(L, p.x + dx * rad, cy + dy * rad, p.z + dz * rad, dx * 0.12, 0.05 + 0.06 * dfxRnd(i + 5), dz * 0.12, T0 + i * 0.004, ttl * 0.965, R * (0.54 + 0.1 * dfxRnd(i + 9)), R * (0.72 + 0.24 * dfxRnd(i * 2.3)), 0.14 * sh, 0.075 * sh, 0.3 * sh, 0.94, { rot: dfxRnd(i * 7) * 6.3, rspd: (dfxRnd(i * 11) - 0.5) * 0.08, fo: 0.92, shrink: 0.12, ax: 1, ay: 1, adv: i % 2 === 0 ? 9 : 0, fr: i % 2 === 0 ? dfxRnd(i * 13) * 5 : 0 });
    if (i < 11) b13Card(gw, p.x + dx * rad * 0.93, cy + dy * rad + 0.1, p.z + dz * rad * 0.93, dx * 0.06, 0.06, dz * 0.06, T0 + 0.03 + i * 0.008, Math.min(ttl * 0.9, 5.5), R * 0.32, R * 0.62, 0.6, 0.34, 0.98, 0.36, { rot: dfxRnd(i * 5) * 6.3, rspd: 0.25, fo: 0.9, shrink: 0.18, adx: 0 }); }
  for (let i = 0; i < 30; i++) { const a = i * 0.2094 + 0.4, yy = -0.55 + dfxRnd(i * 2.1 + 4) * 1.0, rr = R * (0.98 + 0.06 * dfxRnd(i + 3)); b13Card(i % 2 ? sm : v1, p.x + Math.cos(a) * rr, cy + yy * R, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.5, 0.5, Math.cos(a) * 0.5, T0 + 0.02, Math.min(ttl * 0.85, 6), R * 0.42, R * 0.74, 0.5, 0.28, 0.9, 0.82, { rot: a, rspd: 0.6, fo: 0.85, shrink: 0.2, adx: 0 }); }
  for (let i = 0; i < 14; i++) { const a = i * 0.4488, yy = 0.2 + (i % 3) * 0.2; b13Card(gw, p.x + Math.cos(a) * R * 0.86, cy + yy * R - R * 0.2, p.z + Math.sin(a) * R * 0.86, Math.cos(a + 1.57) * 0.45, 0.25, Math.sin(a + 1.57) * 0.45, T0 + 0.05 + i * 0.02, Math.min(3.5, ttl * 0.6), R * 0.26, R * 0.5, 0.56, 0.3, 0.96, 0.48, { rot: a, rspd: 1.2, fo: 0.7, shrink: 0.2 }); }
  for (let i = 0; i < 16; i++) { const a = i * 0.3927 + 0.2, gy2 = gy + 0.15 + dfxRnd(i * 3.7) * 0.6; b13Card(i % 2 ? sm : v1, p.x + Math.cos(a) * R * 0.35, gy2, p.z + Math.sin(a) * R * 0.35, Math.cos(a) * 1.8, 0.8 + dfxRnd(i + 4), Math.sin(a) * 1.8, T0 + i * 0.012, 0.7 + dfxRnd(i + 3) * 0.3, R * 0.2, R * 0.55, 0.07, 0.045, 0.15, 0.8, { rot: a, rspd: 1.2, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.2 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.45), s = 0.16 + 0.84 * (1 - Math.pow(1 - grow, 3)), die = Math.max(0, Math.min(1, (ttl - age) / 0.75)), sc = Math.max(0.02, s * die);
    root.scale.set(sc, sc, sc); root.rotation.y += dt * 0.12; root.visible = sc > 0.015;
    fx._ne -= dt; if (fx._ne <= 0 && age > 0.1 && die > 0.08) { fx._ne = 0.09; const a = age * 1.9, yy = ((age * 0.22) % 1) * R * 1.15 - R * 0.55, rr = R * 0.93;
      b13E(gw, p.x + Math.cos(a) * rr, cy + yy, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.7, 0.5, Math.cos(a) * 0.7, 0.85, R * 0.26, R * 0.62, 0.55, 0.3, 0.96, 0.32 * die, { rot: a, rspd: 1.4, fo: 0.65, shrink: 0.25 }); }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Omen From the Shadows: tall dark smoke portal with violet-cyan tendrils, a hooded shade with three blue eye slits, and a rising shadow column.
function b13OmenShadows(p, opts) { try {
  p = dfxPP(p); opts = opts || {}; const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, ttl = Math.max(1.4, opts.seconds || 1.9), fx = dfxNew(ttl, p.x, gy + 1.6, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const dark = b13Mat(0x0e0720, false, 0.95), dark2 = b13Mat(0x24124e, false, 0.9), vio = b13Mat(0x7c4cff, true, 0.85), cyan = b13Mat(0x6ae0ff, true, 0.95);
  b13Mesh(root, G.sph, dark, 0.52, 0.85, 0.52, 0, 1.0, 0);
  b13Mesh(root, G.cyl, dark2, 0.34, 2.0, 0.34, 0, 1.2, 0);
  const tend = [];
  for (let i = 0; i < 7; i++) { const a = i * 0.8976, m = b13Mesh(root, b13Cone(), i % 3 === 0 ? vio : (i % 3 === 1 ? dark2 : dark), 0.24, 1.6 + (i % 3) * 0.6, 0.17, Math.cos(a) * 0.6, 1.1, Math.sin(a) * 0.6, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); tend.push({ m, a }); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.4; b13Mesh(root, b13Cone(), i % 2 ? cyan : vio, 0.09, 0.9 + (i % 2) * 0.4, 0.075, Math.cos(a) * 0.66, 1.5 + (i % 3) * 0.3, Math.sin(a) * 0.66, 0.15, 0, a); }
  const shade = new THREE.Group(); shade.position.set(0, 0, 0); root.add(shade);
  b13Mesh(shade, b13Cone(), b13Mat(0x0b0618, false, 0.97), 0.62, 1.75, 0.42, 0, 0.9, 0);
  b13Mesh(shade, G.sph, b13Mat(0x120a26, false, 0.97), 0.36, 0.42, 0.34, 0, 1.76, 0);
  const hood = b13Mesh(shade, b13Cone(), b13Mat(0x1c1040, false, 0.95), 0.46, 0.62, 0.44, 0, 2.08, -0.03, 0.12, 0, 0);
  for (let i = -1; i <= 1; i++) b13Mesh(shade, G.sph, cyan, 0.05, 0.042, 0.04, i * 0.13, 1.78, -0.31);
  const sp = b13Spr(fx, root, "magic5", 0x9c78ff, 0.42, 2.6, 0, 1.2, 0);
  const sp2 = b13Spr(fx, root, "magic5", 0x66d8ff, 0.28, 1.5, 0, 1.7, 0);
  const eyeG = b13Spr(fx, shade, "star3", 0x8ae8ff, 0.65, 0.5, 0, 1.78, -0.36);
  const L = { sm: dfxLayer(fx, "smoke", "norm", "bill", 54, true), vp: dfxLayer(fx, "vapor3", "norm", "bill", 46, true), gl: dfxLayer(fx, "magic5", "add", "bill", 40, true), sk: dfxLayer(fx, "spark4", "add", "bill", 24, true), arc: dfxLayer(fx, "arc2", "add", "bill", 20, true), gd: dfxLayer(fx, "vapor3", "norm", "ground", 10, true), gw: dfxLayer(fx, "magic5", "add", "ground", 10, true) };
  for (let i = 0; i < 38; i++) { const a = i * 0.5236 + dfxRnd(i * 2.1) * 0.4, rr = 0.35 + dfxRnd(i * 1.7 + 3) * 0.95, h = 0.12 + (i / 38) * 4.8;
    b13Card(i % 2 ? L.sm : L.vp, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.8, 1.3 + dfxRnd(i + 7) * 1.4, Math.cos(a) * 0.8, T0 + i * 0.005, 0.75 + dfxRnd(i + 9) * 0.45, 0.75 + (i % 3) * 0.25, 1.9 + (i % 2) * 0.5, 0.11, 0.06, 0.24, 0.92, { rot: a, rspd: 0.9, fo: 0.65, shrink: 0.3, ax: 1, ay: 1.35 }); }
  for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.2, rr = 0.35 + dfxRnd(i * 2.3 + 5) * 0.85, h = 0.3 + (i / 12) * 4.0;
    b13Card(L.gl, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.6, 1.5 + dfxRnd(i + 3), Math.cos(a) * 0.6, T0 + 0.02 + i * 0.01, 0.55 + dfxRnd(i + 6) * 0.35, 0.28, 0.72, i % 3 === 0 ? 0.42 : 0.56, i % 3 === 0 ? 0.82 : 0.34, 1.0, 0.4, { rot: a, rspd: 1.8, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 }); }
  for (let i = 0; i < 16; i++) { b13Card(L.sk, p.x + (dfxRnd(i * 3.7) - 0.5) * 1.1, gy + 0.2 + dfxRnd(i * 4.1) * 2.8, p.z + (dfxRnd(i * 5.3) - 0.5) * 1.1, (dfxRnd(i + 2) - 0.5) * 1.1, 2.0 + dfxRnd(i + 5) * 2.2, (dfxRnd(i + 4) - 0.5) * 1.1, T0 + 0.02 + i * 0.012, 0.55 + dfxRnd(i) * 0.35, 0.18, 0.05, i % 2 ? 0.74 : 0.42, i % 2 ? 0.86 : 0.5, 1.0, 0.92, { rspd: 3.6, grav: 1.0, fo: 0.5, shrink: 0.4 }); }
  for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.3, rr = 0.3 + dfxRnd(i + 4) * 0.7, h = 0.6 + (i / 12) * 3.2; b13Card(L.arc, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.4, 1.1, Math.cos(a) * 0.4, T0 + 0.03 + i * 0.014, 0.45, 0.4, 1.0, i % 2 ? 0.6 : 0.45, i % 2 ? 0.42 : 0.8, 1.0, 0.68, { rot: i * 1.1, rspd: 3.2, fo: 0.45, shrink: 0.3, ax: 1, ay: 1.5 }); }
  b13Card(L.gd, p.x, gy + 0.05, p.z, 0, 0, 0, T0, ttl * 0.95, 1.4, 3.4, 0.06, 0.035, 0.15, 0.85, { rot: 0, rspd: 0, fo: 0.55, shrink: 0 });
  b13Card(L.gw, p.x, gy + 0.055, p.z, 0, 0, 0, T0, ttl * 0.8, 0.8, 2.4, 0.45, 0.24, 0.9, 0.42, { rot: 0, rspd: 0, fo: 0.5, shrink: 0 });
  fx._ne = 0;
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.35), die = Math.max(0, Math.min(1, (ttl - age) / 0.5));
    root.rotation.y += dt * 1.6; root.scale.set(0.7 + 0.65 * k, 0.62 + 0.72 * k, 0.7 + 0.65 * k); root.visible = die > 0.02;
    for (const t of tend) { t.m.rotation.z = Math.sin(age * 4.2 + t.a) * 0.25; } shade.scale.setScalar(1.3); shade.position.y = (1 - k) * 0.3; hood.rotation.x = 0.12 + Math.sin(age * 2.4) * 0.08;
    sp.material.opacity = 0.42 * Math.max(0, 1 - age / 0.35) * die; sp.scale.setScalar(3.2 + age * 2.0); sp2.material.opacity = 0.28 * Math.max(0, 1 - age / 0.7) * die;
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.05; for (let i = 0; i < 3; i++) { const a = age * 2.4 + i * 2.094, rr = 0.4 + dfxRnd(age * 11 + i) * 0.9, h = dfxRnd(age * 13 + i * 3) * 4.0;
      b13E(i < 2 ? L.vp : L.sm, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.7, 1.4 + dfxRnd(age * 17 + i), Math.cos(a) * 0.7, 0.7, 0.8, 1.95, 0.11, 0.06, 0.24, 0.88 * die, { rot: a, rspd: 0.9, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.3 });
      if (i === 0) b13E(L.gl, p.x + Math.cos(a) * rr * 0.8, gy + h + 0.2, p.z + Math.sin(a) * rr * 0.8, -Math.sin(a) * 0.5, 1.5, Math.cos(a) * 0.5, 0.45, 0.24, 0.62, 0.56, 0.32, 0.95, 0.32 * die, { rot: a, rspd: 1.8, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.4 }); } }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Omen Shrouded Step destination marker: a dark violet rune flame pillar at the chosen spot (no flat disc).
function b13OmenStepMark(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, TTL = 2.4, fx = dfxNew(TTL, p.x, gy + 0.8, p.z);
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 26, true), gw = dfxLayer(fx, "magic5", "add", "bill", 22, true), sk = dfxLayer(fx, "spark4", "add", "bill", 14, true);
  const core = b13Spr(fx, scene, "star3", 0x9c78ff, 0.6, 0.92, p.x, gy + 0.55, p.z), glow = b13Spr(fx, scene, "magic5", 0x6a3cff, 0.5, 1.6, p.x, gy + 0.55, p.z);
  for (let i = 0; i < 12; i++) { const a = i * 0.5236; b13Card(gw, p.x + Math.cos(a) * 0.18, gy + 0.12 + i * 0.09, p.z + Math.sin(a) * 0.18, -Math.sin(a) * 0.2, 0.8, Math.cos(a) * 0.2, T0 + i * 0.02, 0.8, 0.26, 0.6, 0.56, 0.34, 1.0, 0.5, { rot: a, rspd: 1.8, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.6 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.4)), k = Math.min(1, age / 0.25); core.material.opacity = 0.62 * (0.75 + 0.25 * Math.sin(age * 8)) * die; core.scale.setScalar(0.8 + 0.2 * k + 0.12 * Math.sin(age * 7)); glow.material.opacity = 0.45 * die; glow.scale.setScalar(1.4 + 0.4 * k);
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.07; const a = age * 3; b13E(sm, p.x + Math.cos(a) * 0.2, gy + 0.2 + (age * 0.7 % 1) * 1.4, p.z + Math.sin(a) * 0.2, -Math.sin(a) * 0.3, 0.9, Math.cos(a) * 0.3, 0.55, 0.34, 0.82, 0.07, 0.04, 0.18, 0.75 * die, { rot: a, rspd: 1.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.4 });
      b13E(gw, p.x, gy + 0.25, p.z, (dfxRnd(age * 7) - 0.5) * 0.3, 1.1, (dfxRnd(age * 9) - 0.5) * 0.3, 0.5, 0.22, 0.55, 0.58, 0.36, 1.0, 0.5 * die, { rspd: 1.8, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.6 });
      if (Math.sin(age * 13) > 0.4) b13E(sk, p.x, gy + 0.2, p.z, (dfxRnd(age * 11) - 0.5) * 0.4, 1.4, (dfxRnd(age * 13) - 0.5) * 0.4, 0.4, 0.14, 0.04, 0.62, 0.44, 1.0, 0.85 * die, { rspd: 3.4, fo: 0.5, shrink: 0.4 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// ===== END B13 OMEN =====

// ===== BATCH 13 LOOK PASS: Reyna =====
// Leer: large violet-pink ethereal eye with dark smoke petals, magenta iris and slit pupil; Dismiss: violet spectre wisp vortex; Empress: magenta-violet frenzy burst and flame aura.
function b13ReynaLeer(a, b, travel, windup, active) { try {
  a = dfxPP(a); b = dfxPP(b); const tr = travel || 0.4, wu = windup || 0.4, act = active || 1.6, T0 = dfxU.value, ttl = tr + wu + act + 0.5, fx = dfxNew(ttl, b.x, b.y, b.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(a.x, a.y, a.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const dark = b13Mat(0x1c0838, false, 0.96), dark2 = b13Mat(0x341056, false, 0.92), mag = b13Mat(0xff58d8, true, 0.96), pink = b13Mat(0xffb0f4, true, 0.98), white = b13Mat(0xfff2ff, true, 1);
  const orbG = new THREE.Group(); root.add(orbG);
  b13Mesh(orbG, G.sph, dark, 0.42, 0.36, 0.42, 0, 0, 0);
  b13Mesh(orbG, G.sph, mag, 0.26, 0.22, 0.26, 0, 0, 0);
  b13Mesh(orbG, G.sph, pink, 0.13, 0.12, 0.13, -0.1, 0.08, 0.26);
  for (let i = 0; i < 6; i++) { const ang = i * 1.047; b13Mesh(orbG, b13Cone(), dark2, 0.16, 0.75, 0.2, Math.cos(ang) * 0.34, Math.sin(ang) * 0.3, 0, Math.sin(ang) * 0.35, 0, -Math.cos(ang) * 0.35); }
  const eye = new THREE.Group(); root.add(eye);
  const sclera = b13Mesh(eye, G.sph, dark, 0.92, 0.74, 0.56, 0, 0, 0);
  const iris = b13Mesh(eye, dfxGeom("b13disc", function () { return new THREE.CircleGeometry(1, 28); }), b13Mat(0xb024e8, true, 0.92), 0.56, 0.5, 1, 0, 0, 0.34);
  const iris2 = b13Mesh(eye, dfxGeom("b13disc", function () { return new THREE.CircleGeometry(1, 28); }), b13Mat(0xff8cf0, true, 0.95), 0.42, 0.38, 1, 0, 0, 0.46);
  const halo = b13Mesh(eye, dfxGeom("b13disc", function () { return new THREE.CircleGeometry(1, 28); }), b13Mat(0xff4ce0, true, 0.55), 0.62, 0.58, 1, 0, 0, 0.35);
  const pupil = b13Mesh(eye, dfxGeom("b13pup", function () { return new THREE.PlaneGeometry(1, 1); }), b13Mat(0x180424, false, 0.98), 0.10, 0.46, 1, 0, 0, 0.56);
  const glint = b13Spr(null, eye, "star3", 0xfff0ff, 0.85, 0.5, -0.22, 0.2, 0.6);
  const petals = [];
  for (let i = 0; i < 8; i++) { const ang = i * 0.7854, rr = 0.86 + (i % 2) * 0.15, m = b13Mesh(eye, b13Cone(), i % 2 ? dark2 : dark, 0.26, 1.0 + (i % 3) * 0.25, 0.2, Math.cos(ang) * rr, Math.sin(ang) * rr * 0.8, -0.18, Math.sin(ang) * 0.9 + Math.PI, 0, Math.cos(ang) * 0.9); petals.push({ m, ang }); }
  const aura = b13Spr(fx, eye, "magic5", 0xd44cff, 0.6, 4.6, 0, 0, 0.1), aura2 = b13Spr(fx, eye, "star3", 0xff9cf2, 0.5, 2.2, 0, 0, 0.3);
  const fly = new THREE.Group(); root.add(fly);
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 44, true), vp = dfxLayer(fx, "vapor3", "norm", "bill", 40, true), gl = dfxLayer(fx, "magic5", "add", "bill", 42, true), sk = dfxLayer(fx, "spark4", "add", "bill", 16, true), st = dfxLayer(fx, "star3", "add", "bill", 10, true);
  for (let i = 0; i < 16; i++) { const ang = i * 0.3927 + 0.3, rr = 0.55 + dfxRnd(i * 2.3 + 4) * 0.75;
    b13Card(i % 2 ? sm : vp, b.x + Math.cos(ang) * rr, b.y + Math.sin(ang) * rr * 0.8, b.z + (dfxRnd(i * 1.7) - 0.5) * 0.5, Math.cos(ang) * 0.35, 0.3 + Math.sin(ang) * 0.25, Math.sin(ang) * 0.2, T0 + tr + i * 0.008, act + 0.45, 0.8 + (i % 3) * 0.2, 1.5 + (i % 2) * 0.4, 0.09, 0.03, 0.18, 0.82, { rot: ang, rspd: 0.4, fo: 0.85, shrink: 0.2 }); }
  for (let i = 0; i < 12; i++) { const ang = i * 0.5236; b13Card(gl, b.x + Math.cos(ang) * 0.85, b.y + Math.sin(ang) * 0.7, b.z + 0.1, Math.cos(ang) * 0.4, Math.sin(ang) * 0.35 + 0.2, 0, T0 + tr + 0.02 + i * 0.01, act + 0.2, 0.6, 1.15, 1.0, 0.35, 0.86, 0.42, { rot: ang, rspd: 0.8, fo: 0.8, shrink: 0.25 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const flyK = Math.min(1, age / tr), dep = age >= tr;
    if (!dep) { const k = flyK * flyK * (3 - 2 * flyK); root.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * 0.45, a.z + (b.z - a.z) * k); orbG.visible = true; eye.visible = false; orbG.rotation.z += dt * 6;
      fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.03; const p = root.position; for (let i = 0; i < 2; i++) {
        b13E(i ? vp : sm, p.x + (dfxRnd(age * 7 + i * 3) - 0.5) * 0.3, p.y + (dfxRnd(age * 9 + i) - 0.5) * 0.3, p.z + (dfxRnd(age * 11 + i) - 0.5) * 0.3, 0, 0.25, 0, 0.45, 0.45, 1.1, 0.09, 0.03, 0.18, 0.75, { rspd: 1.2, fo: 0.6, shrink: 0.3 });
        b13E(gl, p.x, p.y, p.z, (dfxRnd(age * 13 + i) - 0.5) * 0.4, 0.3, (dfxRnd(age * 15 + i) - 0.5) * 0.4, 0.35, 0.4, 0.92, 1.0, 0.36, 0.86, 0.55, { rspd: 2.0, fo: 0.5, shrink: 0.3 }); } }
    } else { const it = age - tr, open = Math.min(1, it / 0.24), oo = 1 - Math.pow(1 - open, 3), close = Math.max(0, Math.min(1, (ttl - age) / 0.35)), pulse = 1 + 0.06 * Math.sin(it * 7);
      root.position.set(b.x, b.y + Math.sin(it * 2.2) * 0.08, b.z); orbG.visible = false; eye.visible = true;
      try { eye.lookAt(camera.position); } catch (e) {}
      eye.scale.set(0.25 + 0.75 * oo, (0.25 + 0.75 * oo) * pulse, 1) ; eye.scale.multiplyScalar(close);
      const es = 1.32 * (0.55 + 0.45 * oo); sclera.scale.set(0.92 * es, 0.74 * es, 0.56 * es); iris.scale.set(0.56 * es, 0.5 * es, 1); iris.position.z = 0.34 * es; iris2.scale.set(0.42 * es, 0.38 * es, 1); iris2.position.z = 0.46 * es; halo.scale.set(0.62 * es, 0.58 * es, 1); pupil.scale.set(0.10 * es, 0.46 * es, 1); pupil.position.z = 0.56 * es; glint.position.set(-0.22 * es, 0.2 * es, 0.6 * es); glint.scale.setScalar(0.5 * es);
      for (const pt of petals) { pt.m.rotation.z = Math.sin(it * 2.4 + pt.ang) * 0.14; pt.m.scale.set(0.26 * es, (1.0 + 0.12 * Math.sin(it * 5 + pt.ang)) * es, 0.2 * es); }
      aura.material.opacity = 0.55 * close * (0.7 + 0.3 * Math.sin(it * 5)); aura.scale.setScalar(4.2 + 0.4 * Math.sin(it * 4)); aura2.material.opacity = 0.45 * close; aura2.scale.setScalar(2.0 + 0.3 * Math.sin(it * 6));
      fx._ne -= dt; if (fx._ne <= 0 && close > 0.05) { fx._ne = 0.09; const aa = it * 2.2, rr = 0.9 + 0.2 * Math.sin(it * 3);
        b13E(gl, b.x + Math.cos(aa) * rr, b.y + Math.sin(aa) * rr * 0.7, b.z + 0.2, Math.cos(aa + 1.5) * 0.3, 0.35, 0, 0.55, 0.34, 0.75, 1.0, 0.36, 0.86, 0.42 * close, { rot: aa, rspd: 1.4, fo: 0.6, shrink: 0.3 });
        b13E(sm, b.x - Math.cos(aa) * 1.1, b.y - Math.sin(aa) * 0.8, b.z - 0.2, -Math.cos(aa) * 0.3, -0.15, 0, 0.65, 0.55, 1.1, 0.09, 0.03, 0.18, 0.55 * close, { rot: aa, rspd: 0.6, fo: 0.7, shrink: 0.3 });
        if (Math.sin(it * 11) > 0.3) b13E(sk, b.x + (dfxRnd(it * 7) - 0.5) * 1.4, b.y + (dfxRnd(it * 9) - 0.5) * 1.2, b.z + 0.2, (dfxRnd(it * 11) - 0.5) * 0.5, 0.45, 0, 0.45, 0.14, 0.04, 1.0, 0.45, 0.9, 0.85 * close, { rspd: 3.0, fo: 0.5, shrink: 0.4 });
        if (Math.sin(it * 9 + 1) > 0.4) b13E(st, b.x + (dfxRnd(it * 13) - 0.5) * 1.0, b.y + (dfxRnd(it * 15) - 0.5) * 0.9, b.z + 0.3, 0, 0.3, 0, 0.4, 0.32, 0.8, 1.0, 0.7, 1.0, 0.65 * close, { rspd: 2.2, fo: 0.5, shrink: 0.3 }); } }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Reyna Dismiss (third-person / online): violet ghost column of swirling smoke and magenta flame wisps around the caster.
function b13ReynaDismiss(obj, dur) { try {
  const TTL = Math.max(0.8, dur || 1.5), T0 = dfxU.value, p0 = obj && obj.position ? obj.position : { x: 0, y: 0, z: 0 }, gy = b13Ground(p0.x, p0.z, p0.y), fx = dfxNew(TTL, p0.x, gy + 1.0, p0.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p0.x, gy, p0.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const dark = b13Mat(0x1c0838, false, 0.9), vio = b13Mat(0x8a48ff, true, 0.8), mag = b13Mat(0xff54d4, true, 0.85);
  const shell = b13Mesh(root, G.sph, dark, 0.62, 1.0, 0.6, 0, 1.0, 0);
  for (let i = 0; i < 7; i++) { const a = i * 0.8976; b13Mesh(root, b13Cone(), i % 2 ? vio : mag, 0.16, 1.05 + (i % 3) * 0.3, 0.14, Math.cos(a) * 0.55, 1.0 + (i % 2) * 0.18, Math.sin(a) * 0.55, 0.15, 0, a); }
  const sp = b13Spr(fx, root, "magic5", 0xb65cff, 0.6, 3.4, 0, 1.1, 0), sp2 = b13Spr(fx, root, "star3", 0xff8cf0, 0.5, 1.6, 0, 1.3, 0);
  const sm = dfxLayer(fx, "vapor3", "norm", "bill", 42, true), sm2 = dfxLayer(fx, "smoke", "norm", "bill", 30, true), gl = dfxLayer(fx, "magic5", "add", "bill", 34, true), sk = dfxLayer(fx, "spark4", "add", "bill", 16, true);
  for (let i = 0; i < 18; i++) { const a = i * 0.349 + 0.2, rr = 0.45 + dfxRnd(i * 2.3) * 0.35, h = 0.15 + dfxRnd(i * 3.1 + 2) * 2.0;
    b13Card(i % 2 ? sm : sm2, p0.x + Math.cos(a) * rr, gy + h, p0.z + Math.sin(a) * rr, -Math.sin(a) * 0.9, 1.5 + dfxRnd(i + 4) * 1.5, Math.cos(a) * 0.9, T0 + i * 0.008, 0.65 + dfxRnd(i + 6) * 0.3, 0.45 + (i % 3) * 0.14, 1.05 + (i % 2) * 0.3, 0.085, 0.04, 0.19, 0.8, { rot: a, rspd: 1.5, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.4 }); }
  for (let i = 0; i < 16; i++) { const a = i * 0.3927 + 0.4, rr = 0.5 + dfxRnd(i * 1.9 + 3) * 0.35, h = 0.2 + dfxRnd(i * 2.7 + 5) * 1.9;
    b13Card(gl, p0.x + Math.cos(a) * rr, gy + h, p0.z + Math.sin(a) * rr, -Math.sin(a) * 0.8, 1.8 + dfxRnd(i + 2) * 1.4, Math.cos(a) * 0.8, T0 + 0.02 + i * 0.01, 0.5 + dfxRnd(i + 7) * 0.3, 0.3, 0.78, i % 2 ? 1.0 : 0.62, i % 2 ? 0.4 : 0.3, 0.94, 0.58, { rot: a, rspd: 2.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.4)); root.rotation.y += dt * 3.2; root.scale.setScalar(Math.min(1, 0.5 + age * 2.4)); root.visible = die > 0.02;
    sp.material.opacity = 0.58 * die * (0.8 + 0.2 * Math.sin(age * 8)); sp2.material.opacity = 0.48 * die; shell.material.opacity = 0.9 * die;
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.05; const a = age * 4.2; for (let i = 0; i < 2; i++) { const aa = a + i * 3.14, rr = 0.55 + 0.1 * Math.sin(age * 6 + i);
      b13E(i ? sm2 : sm, p0.x + Math.cos(aa) * rr, gy + 0.2 + (age * 0.8 % 1) * 1.8, p0.z + Math.sin(aa) * rr, -Math.sin(aa) * 0.7, 1.3, Math.cos(aa) * 0.7, 0.55, 0.4, 0.95, 0.085, 0.04, 0.19, 0.68 * die, { rot: aa, rspd: 1.4, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.4 });
      b13E(gl, p0.x + Math.cos(aa) * rr * 0.8, gy + 0.3 + (age * 1.1 % 1) * 1.6, p0.z + Math.sin(aa) * rr * 0.8, -Math.sin(aa) * 0.6, 1.6, Math.cos(aa) * 0.6, 0.42, 0.26, 0.7, 1.0, i % 2 ? 0.36 : 0.3, 0.9, 0.5 * die, { rot: aa, rspd: 2.0, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.5 }); }
      if (Math.sin(age * 13) > 0.2) b13E(sk, p0.x + Math.cos(a) * 0.5, gy + 0.3 + (age * 1.4 % 1) * 2.0, p0.z + Math.sin(a) * 0.5, -Math.sin(a) * 0.4, 1.4, Math.cos(a) * 0.4, 0.4, 0.14, 0.04, 1.0, 0.45, 0.9, 0.85 * die, { rspd: 3.4, grav: 0.6, fo: 0.5, shrink: 0.4 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Reyna Empress: magenta-violet frenzy eruption at the caster (ground flares, frenzied front wisps and sparks) visible in first person.
function b13ReynaEmpressCast(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, TTL = 2.1, fx = dfxNew(TTL, p.x, gy + 1.05, p.z);
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const sp = b13Spr(fx, root, "magic5", 0xd44cff, 0.55, 4.8, 0, 1.1, 0), sp2 = b13Spr(fx, root, "star3", 0xff9cf2, 0.5, 2.4, 0, 1.2, 0);
  const df = dfxLayer(fx, "smoke", "norm", "bill", 60, true), sm = dfxLayer(fx, "vapor3", "norm", "bill", 54, true), gl = dfxLayer(fx, "magic5", "add", "bill", 54, true), sk = dfxLayer(fx, "spark4", "add", "bill", 30, true), gd = dfxLayer(fx, "vapor3", "norm", "ground", 14, true), gw = dfxLayer(fx, "magic5", "add", "ground", 14, true);
  for (let i = 0; i < 34; i++) { const a = dfxRnd(i * 2.1 + 3) * 6.283, rr = 0.6 + dfxRnd(i * 1.7 + 2) * 1.5;
    b13Card(i % 2 ? df : sm, p.x + Math.cos(a) * rr, gy + 0.2 + dfxRnd(i * 3.3 + 1) * 1.9, p.z + Math.sin(a) * rr, Math.cos(a) * 1.2, 1.3 + dfxRnd(i + 4) * 1.2, Math.sin(a) * 1.2, T0 + i * 0.005, 0.65 + dfxRnd(i + 6) * 0.3, 0.6 + (i % 3) * 0.2, 1.4 + (i % 2) * 0.4, 0.115, 0.05, 0.24, 0.9, { rot: a, rspd: 1.4, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.4 }); }
  for (let i = 0; i < 26; i++) { const a = dfxRnd(i * 1.3 + 1) * 6.283, rr = 0.5 + dfxRnd(i * 2.9 + 4) * 1.3;
    b13Card(gl, p.x + Math.cos(a) * rr, gy + 0.25 + dfxRnd(i * 1.9 + 5) * 1.8, p.z + Math.sin(a) * rr, Math.cos(a) * 1.3, 1.6 + dfxRnd(i + 2) * 1.2, Math.sin(a) * 1.3, T0 + 0.01 + i * 0.007, 0.5 + dfxRnd(i + 5) * 0.35, 0.3, 0.78, i % 3 === 0 ? 0.6 : 1.0, i % 3 === 0 ? 0.3 : 0.44, 0.95, 0.45, { rot: a, rspd: 2.0, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.6 }); }
  for (let i = 0; i < 18; i++) { b13Card(sk, p.x + (dfxRnd(i * 3.7) - 0.5) * 2.6, gy + 0.15 + dfxRnd(i * 4.3) * 1.6, p.z + (dfxRnd(i * 5.1) - 0.5) * 2.6, (dfxRnd(i + 2) - 0.5) * 2.4, 2.0 + dfxRnd(i + 5) * 1.8, (dfxRnd(i + 4) - 0.5) * 2.4, T0 + 0.01 + i * 0.012, 0.55 + dfxRnd(i) * 0.35, 0.17, 0.05, i % 2 ? 1.0 : 0.62, i % 2 ? 0.42 : 0.3, 0.95, 0.92, { rspd: 3.6, grav: 1.2, fo: 0.5, shrink: 0.4 }); }
  b13Card(gd, p.x, gy + 0.05, p.z, 0, 0, 0, T0, 1.5, 1.2, 4.6, 0.09, 0.03, 0.19, 0.75, { fo: 0.5, shrink: 0 });
  b13Card(gw, p.x, gy + 0.06, p.z, 0, 0, 0, T0, 1.35, 0.8, 3.6, 0.82, 0.3, 0.82, 0.38, { fo: 0.5, shrink: 0 });
  const vTmp = new THREE.Vector3(); fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.55)), k = Math.min(1, age / 0.35); root.rotation.y += dt * 2.0; root.scale.setScalar(0.35 + 0.65 * (1 - Math.pow(1 - k, 3))); root.visible = die > 0.02;
    sp.material.opacity = 0.55 * Math.max(0, 1 - age / 0.45) * die; sp.scale.setScalar(4.4 + age * 3.2); sp2.material.opacity = 0.48 * Math.max(0, 1 - age / 0.7) * die; sp2.scale.setScalar(2.2 + age * 1.8);
    let fwx = -Math.sin(typeof yaw === "number" ? yaw : 0), fwz = -Math.cos(typeof yaw === "number" ? yaw : 0); try { camera.getWorldDirection(vTmp); const fl = Math.hypot(vTmp.x, vTmp.z) || 1; fwx = vTmp.x / fl; fwz = vTmp.z / fl; } catch (e) {}
    const rtx = -fwz, rtz = fwx; fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.055; for (let i = 0; i < 3; i++) { const lat = (i - 1) * 1.3 + (dfxRnd(age * 11 + i) - 0.5) * 0.7, fw = 2.2 + dfxRnd(age * 9 + i) * 1.3, h = 0.25 + ((age * 0.9 + i * 0.31) % 1) * 1.9;
        const x = p.x + fwx * fw + rtx * lat, z = p.z + fwz * fw + rtz * lat;
        if (i < 2) b13E(i ? sm : df, x, h, z, rtx * (i - 1) * 0.3, 1.25, rtz * (i - 1) * 0.3, 0.52, 0.36, 0.82, 0.11, 0.05, 0.24, 0.68 * die, { rot: age * 2 + i, rspd: 1.5, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.4 });
        b13E(gl, x + rtx * 0.1, h + 0.1, z + rtz * 0.1, rtx * (i - 1) * 0.2, 1.7, rtz * (i - 1) * 0.2, 0.42, 0.2, 0.55, i % 3 === 0 ? 0.62 : 1.0, i % 3 === 0 ? 0.32 : 0.44, 0.95, 0.48 * die, { rot: age * 2.4 + i, rspd: 2.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.6 });
        if (i === 1 && Math.sin(age * 13) > 0.1) b13E(sk, x, gy + 0.3 + dfxRnd(age * 17) * 1.5, z, 0, 1.6, 0, 0.4, 0.14, 0.04, 1.0, 0.5, 0.92, 0.85 * die, { rspd: 3.4, grav: 0.5, fo: 0.5, shrink: 0.4 }); } }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// First-person Dismiss / Empress screen energy: original DOM veil plus world-space wisp aura at the lower edges and front of the view (so it reads in captures and gameplay).
function b13ReynaVeil(kind, seconds) { try {
  reyCss(); const d = document.createElement("div"); d.className = "reyV reyV" + kind; document.body.appendChild(d); requestAnimationFrame(function () { d.classList.add("on"); });
  const emp = kind === "Emp", TTL = emp ? 3600 : Math.max(0.8, seconds || 1.5), fx = dfxNew(TTL, player.x, (player.y || 0) + 1.2, player.z);
  fx.doneFns = [function () { try { d.classList.remove("on"); setTimeout(function () { d.remove(); }, 300); } catch (e) {} }];
  const hc = emp ? [1.0, 0.34, 0.86] : [0.62, 0.34, 1.0], hc2 = emp ? [1.0, 0.58, 0.94] : [0.46, 0.28, 1.0], dc = emp ? [0.14, 0.04, 0.24] : [0.1, 0.05, 0.2];
  const L = { sm: dfxLayer(fx, "vapor3", "norm", "bill", 110, true), dk: dfxLayer(fx, "smoke", "norm", "bill", 70, true), gl: dfxLayer(fx, "magic5", "add", "bill", 130, true), sk: dfxLayer(fx, "spark4", "add", "bill", 50, true), st: dfxLayer(fx, "star3", "add", "bill", 34, true) };
  const aura = b13Spr(fx, scene, "magic5", emp ? 0xff5cd8 : 0x8a54ff, 0.2, 5.6, player.x, (player.y || 0) + 0.8, player.z);
  const vTmp = new THREE.Vector3(); fx._na = 0;
  fx.tick = function (dt, age) { const px = player.x, pz = player.z, gy = b13Ground(px, pz, player.y), die = emp ? Math.max(0, Math.min(1, (TTL - age) / 0.5)) : Math.max(0, Math.min(1, (TTL - age) / 0.35));
    aura.position.set(px, gy + 0.9, pz); aura.material.opacity = (emp ? 0.22 : 0.16) * die * (0.8 + 0.2 * Math.sin(age * 7)); aura.scale.setScalar(5.2 + 0.5 * Math.sin(age * 5));
    let fwx = -Math.sin(typeof yaw === "number" ? yaw : 0), fwz = -Math.cos(typeof yaw === "number" ? yaw : 0); try { camera.getWorldDirection(vTmp); const fl = Math.hypot(vTmp.x, vTmp.z) || 1; fwx = vTmp.x / fl; fwz = vTmp.z / fl; } catch (e) {}
    const rtx = -fwz, rtz = fwx;
    fx._na -= dt; if (fx._na <= 0 && die > 0.03) { fx._na = 0.045;
      for (let s = -1; s <= 1; s += 2) { const fw = 1.7 + (s > 0 ? 0.15 : 0), lat = s * (1.15 + 0.1 * Math.sin(age * 5 + s)), x = px + fwx * fw + rtx * lat, z = pz + fwz * fw + rtz * lat, h = gy + 0.35 + ((age * 1.25 + (s > 0 ? 0.55 : 0)) % 1) * (emp ? 1.85 : 1.55);
        b13E(L.gl, x, h, z, -rtx * s * 0.25, 0.95, -rtz * s * 0.25, 0.5, 0.22, 0.6, hc[0], hc[1], hc[2], (emp ? 0.56 : 0.46) * die, { rot: age * 2 + s, rspd: 2.4, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.7 });
        b13E(L.sm, x + rtx * s * 0.2, gy + 0.2 + ((age * 0.8 + (s > 0 ? 0.45 : 0.1)) % 1) * 1.5, z + rtz * s * 0.2, -rtx * s * 0.15, 0.85, -rtz * s * 0.15, 0.6, 0.36, 0.78, dc[0], dc[1], dc[2], 0.52 * die, { rspd: 1.3, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.5 });
        if (Math.sin(age * 13 + s) > 0.35) b13E(L.st, x, h + 0.2, z, 0, 0.5, 0, 0.4, 0.26, 0.62, hc2[0], hc2[1], hc2[2], 0.55 * die, { rspd: 2.2, fo: 0.5, shrink: 0.3 }); }
      for (let i = 0; i < 2; i++) { const lat = (i ? 1 : -1) * (0.4 + dfxRnd(age * 7 + i) * 0.7), fw = 2.5 + dfxRnd(age * 9 + i) * 0.9, x = px + fwx * fw + rtx * lat, z = pz + fwz * fw + rtz * lat, h = gy + 0.5 + ((age * 1.05 + i * 0.45) % 1) * (emp ? 1.7 : 1.3);
        b13E(L.gl, x, h, z, -rtx * 0.3, 0.9, -rtz * 0.3, 0.5, 0.2, 0.52, hc2[0], hc2[1], hc2[2], 0.44 * die, { rot: age * 2 + i, rspd: 2.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 });
        if (emp || age < 0.5) b13E(L.dk, x - fwx * 0.5, gy + 0.15 + ((age * 0.9 + i * 0.4) % 1) * 1.2, z - fwz * 0.5, 0, 0.7, 0, 0.55, 0.5, 0.95, dc[0], dc[1], dc[2], 0.45 * die, { rspd: 1.1, fo: 0.65, shrink: 0.3 }); }
      if (Math.sin(age * 15) > 0.1) b13E(L.sk, px + fwx * 2.0 + rtx * (dfxRnd(age * 13) - 0.5) * 2.4, gy + 0.3 + dfxRnd(age * 17) * 1.6, pz + fwz * 2.0 + rtz * (dfxRnd(age * 19) - 0.5) * 2.4, 0, 1.4, 0, 0.42, 0.14, 0.04, hc2[0], hc2[1], hc2[2], 0.85 * die, { rspd: 3.4, grav: 0.5, fo: 0.5, shrink: 0.4 });
    }
  };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// ===== END B13 REYNA =====

// ===== BATCH 13 LOOK PASS: Cypher =====
// Trapwire: two blue sensor pods with a bright cyan 3D laser beam and travelling pulses; Cyber Cage: frosted white-blue hollow cylinder with cyan ribs; Spycam: compact white/blue camera with lens glow and red LED; Neural Theft: floating cream fedora, gold-cyan scan pillar and orange silhouette.
function b13Own(color, add, op) { return new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: op == null ? 1 : op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); }

function b13CypherTrapwire(a, b) { try {
  const A = dfxPP(a), B = dfxPP(b), T0 = dfxU.value, fx = dfxNew(3600, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(fx.cx, fx.cy, fx.cz); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, len = Math.max(0.2, Math.hypot(dx, dy, dz)), ux = dx / len, uy = dy / len, uz = dz / len;
  const beamG = dfxGeom("b13beam", function () { return new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); });
  const dirV = new THREE.Vector3(ux, uy, uz), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion().setFromUnitVectors(up, dirV);
  const beam = new THREE.Mesh(beamG, b13Own(0x16bcf6, false, 1)); beam.position.set(0, 0, 0); beam.quaternion.copy(q); beam.scale.set(0.058, len, 0.058); beam.renderOrder = 6; root.add(beam); fx.doneFns = [function () { try { beam.material.dispose(); } catch (e) {} }];
  const halo = new THREE.Mesh(beamG, b13Mat(0x1cc0f8, true, 0.42)); halo.quaternion.copy(q); halo.scale.set(0.24, len, 0.24); halo.renderOrder = 5; root.add(halo);
  const coreLine = new THREE.Mesh(beamG, b13Own(0xe8fcff, true, 0.9)); coreLine.quaternion.copy(q); coreLine.scale.set(0.018, len, 0.018); coreLine.renderOrder = 7; root.add(coreLine);
  const pods = [];
  for (let s = 0; s < 2; s++) { const sx = s ? 1 : -1, pod = new THREE.Group(); pod.scale.setScalar(2.0); pod.position.set(ux * sx * len / 2, uy * sx * len / 2, uz * sx * len / 2); root.add(pod);
    b13Mesh(pod, G.cyl, b13Mat(0x16283c, false, 0.98), 0.15, 0.3, 0.15, 0, 0, 0, Math.PI / 2, 0, 0);
    b13Mesh(pod, G.sph, b13Own(0x50d8ff, false, 1), 0.14, 0.14, 0.14, 0, 0, 0);
    b13Mesh(pod, G.cyl, b13Mat(0xb8c8d8, false, 0.95), 0.18, 0.07, 0.18, -ux * sx * 0.14, -uy * sx * 0.14, -uz * sx * 0.14, Math.PI / 2, 0, 0);
    for (let i = 0; i < 3; i++) { const ang = i * 2.094 + 0.5; b13Mesh(pod, b13Cone(), b13Mat(0x2a4c70, false, 0.95), 0.06, 0.26, 0.06, Math.cos(ang) * 0.16, Math.sin(ang) * 0.16, 0, 0, 0, -ang + 1.57); }
    const gl = b13Spr(fx, pod, "magic5", 0x4cc8ff, 0.85, 0.5, 0, 0, 0), st = b13Spr(fx, pod, "star3", 0xc8f4ff, 0.78, 0.26, 0, 0, 0);
    pods.push({ pod, gl, st, mat: pod.children[1].material }); }
  const beads = []; for (let i = 0; i < 5; i++) { const sp = b13Spr(fx, root, "magic5", 0x9fe8ff, 0.85, 1.35, 0, 0, 0); beads.push(sp); }
  const L = { sp: dfxLayer(fx, "spark4", "add", "bill", 26, true), gl: dfxLayer(fx, "magic5", "add", "bill", 22, true) };
  for (let i = 0; i < 14; i++) { const k = (i + 0.5) / 14, ox = -ux * len / 2 + ux * len * k, oy = -uy * len / 2 + uy * len * k, oz = -uz * len / 2 + uz * len * k;
    b13Card(i % 2 ? L.gl : L.sp, fx.cx + ox, fx.cy + oy + (dfxRnd(i * 2.1 + 3) - 0.5) * 0.3, fx.cz + oz + (dfxRnd(i * 1.7 + 5) - 0.5) * 0.3, (dfxRnd(i * 3.3) - 0.5) * 0.15, 0.16 + dfxRnd(i + 2) * 0.2, (dfxRnd(i * 4.1) - 0.5) * 0.15, T0 + i * 0.03, 3.6, 0.36, 0.78, 0.4, 0.85, 1.0, i % 2 ? 0.48 : 0.85, { rspd: 2.4, fo: 0.6, shrink: 0.3 }); }
  fx.tick = function (dt, age) { const pulse = 0.7 + 0.3 * Math.sin(age * 5.5);
    halo.scale.set(0.22 + 0.04 * pulse, len, 0.22 + 0.04 * pulse);
    for (const p of pods) { p.gl.scale.setScalar(1.25 + 0.22 * Math.sin(age * 7)); p.glowOn = 1; }
    for (let i = 0; i < beads.length; i++) { const k = ((age * 0.42 + i / beads.length) % 1); const s = k < 0 ? -1 : 1; beads[i].position.set((-ux * len / 2) + ux * len * k, (-uy * len / 2) + uy * len * k, (-uz * len / 2) + uz * len * k); beads[i].scale.setScalar(0.75 + 0.3 * Math.sin(age * 9 + i)); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Cyber Cage: hollow frosted white-blue smoke cylinder with bright cyan vertical ribs, top/bottom trim and base glow (no flat cap).
function b13CypherCage(p, r, halfH, secs) { try {
  p = dfxPP(p); const R = r || 3.4, H = Math.min(halfH || 3.0, 3.4), T = Math.max(0.9, secs || 7.25), T0 = dfxU.value, fx = dfxNew(T, p.x, p.y + H, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, p.y, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const wallG = dfxGeom("b13cageWall", function () { return new THREE.CylinderGeometry(1, 1, 1, 28, 1, true); });
  const wall = new THREE.Mesh(wallG, b13Own(0xd6ecff, false, 0.36)); wall.scale.set(R, H * 2, R); wall.position.y = H; wall.renderOrder = 3; root.add(wall);
  const wall2 = new THREE.Mesh(wallG, b13Own(0x8fcaff, false, 0.2)); wall2.scale.set(R * 0.93, H * 2, R * 0.93); wall2.position.y = H; wall2.renderOrder = 3; root.add(wall2);
  const ribG = dfxGeom("b13rib", function () { return new THREE.CylinderGeometry(1, 1, 1, 5, 1, true); });
  const ribMat = b13Mat(0x9fe6ff, true, 0.72);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832, m = new THREE.Mesh(ribG, ribMat); m.scale.set(0.055, H * 2, 0.055); m.position.set(Math.cos(a) * R * 0.985, H, Math.sin(a) * R * 0.985); root.add(m); }
  const trimG = dfxGeom("b13trim", function () { return new THREE.TorusGeometry(1, 0.018, 5, 32); });
  const topRim = new THREE.Mesh(trimG, b13Mat(0xc4f0ff, true, 0.85)); topRim.rotation.x = Math.PI / 2; topRim.position.y = H * 2; topRim.scale.setScalar(R * 0.985); root.add(topRim);
  const botRim = new THREE.Mesh(trimG, b13Mat(0xaee6ff, true, 0.85)); botRim.rotation.x = Math.PI / 2; botRim.position.y = 0.08; botRim.scale.setScalar(R * 0.985); root.add(botRim);
  const baseGlow = new THREE.Mesh(wallG, b13Mat(0x6cc4ff, true, 0.32)); baseGlow.scale.set(R * 1.01, 0.5, R * 1.01); baseGlow.position.y = 0.25; root.add(baseGlow);
  fx.doneFns = [function () { try { wall.material.dispose(); wall2.material.dispose(); } catch (e) {} }];
  const L = { vp: dfxLayer(fx, "vapor2", "norm", "bill", 58, true), v2: dfxLayer(fx, "vapor3", "norm", "bill", 46, true), gl: dfxLayer(fx, "magic5", "add", "bill", 26, true), sk: dfxLayer(fx, "spark4", "add", "bill", 20, true), gd: dfxLayer(fx, "magic5", "add", "ground", 10, true) };
  for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.2832 + 0.1, h = 0.55 + ((i * 0.37) % 1) * H * 1.85, rr = R * (0.9 + 0.06 * dfxRnd(i + 4));
    b13Card(i % 2 ? L.vp : L.v2, p.x + Math.cos(a) * rr, p.y + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.18, 0.28 + dfxRnd(i + 2) * 0.3, Math.cos(a) * 0.18, T0 + i * 0.004, T * 0.97, 1.5 + (i % 3) * 0.45, 2.2 + (i % 2) * 0.5, 0.82, 0.92, 1.0, 0.52, { rot: a, rspd: 0.3, fo: 0.92, shrink: 0.15, ax: 1, ay: 1.5, adv: i % 2 ? 5 : 0, fr: dfxRnd(i * 7) * 5 }); }
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.2, h = 0.3 + ((i * 0.61) % 1) * H * 1.7; b13Card(L.gl, p.x + Math.cos(a) * R * 0.95, p.y + h, p.z + Math.sin(a) * R * 0.95, -Math.sin(a) * 0.2, 0.35, Math.cos(a) * 0.2, T0 + 0.02 + i * 0.01, Math.min(4.5, T * 0.9), 0.55, 1.2, 0.56, 0.84, 1.0, 0.4, { rot: a, rspd: 0.8, fo: 0.8, shrink: 0.25 }); }
  b13Card(L.gd, p.x, p.y + 0.06, p.z, 0, 0, 0, T0, T * 0.97, R * 0.6, R * 1.05, 0.4, 0.7, 1.0, 0.33, { fo: 0.6, shrink: 0 });
  fx._sh = false; fx._ne = 0;
  fx.tick = function (dt, age, k) { const grow = Math.min(1, age / 0.36), gg = 1 - Math.pow(1 - grow, 3), die = Math.max(0, Math.min(1, (T - age) / 0.55));
    root.scale.set(0.75 + 0.25 * gg, Math.max(0.02, gg * die), 0.75 + 0.25 * gg); root.visible = die > 0.02 && age < T;
    wall.material.opacity = 0.3 * (0.9 + 0.1 * Math.sin(age * 3)); topRim.scale.setScalar(R * 0.985 * (0.75 + 0.25 * gg));
    if (die < 0.99 && !fx._sh) { fx._sh = true; for (let i = 0; i < 30; i++) { const a = i * 0.2094 + 0.2, h = 0.4 + (i % 5) * H * 0.42;
        b13E(L.v2, p.x + Math.cos(a) * R, p.y + h, p.z + Math.sin(a) * R, Math.cos(a) * (1.2 + dfxRnd(i + 2) * 1.6), 1.2 + dfxRnd(i + 4) * 1.6, Math.sin(a) * (1.2 + dfxRnd(i + 6) * 1.6), 0.55, 0.55, 1.25, 0.82, 0.92, 1.0, 0.55, { rot: a, rspd: 1.6, grav: 1.4, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.3 });
        if (i % 2 === 0) b13E(L.sk, p.x + Math.cos(a) * R, p.y + h, p.z + Math.sin(a) * R, Math.cos(a) * 1.5, 1.8, Math.sin(a) * 1.5, 0.5, 0.16, 0.05, 0.8, 0.94, 1.0, 0.9, { rspd: 3.2, grav: 2.5, fo: 0.5, shrink: 0.4 }); } }
    if (die > 0.05 && age < 0.5) { fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.06; const a = age * 3; b13E(L.gl, p.x + Math.cos(a) * R * 0.98, p.y + 0.4 + ((age * 1.8) % 1) * H * 1.7, p.z + Math.sin(a) * R * 0.98, -Math.sin(a) * 0.5, 0.6, Math.cos(a) * 0.5, 0.6, 0.5, 1.1, 0.56, 0.84, 1.0, 0.4, { rot: a, rspd: 1.2, fo: 0.6, shrink: 0.3 }); } } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Spycam: compact white-and-steel wall camera with glowing cyan lens, red status LED, wall bracket and a short cyan scan beam.
function b13CypherCamPlace(p, yaw) { try {
  const P = dfxPP(p), T0 = dfxU.value, fx = dfxNew(1e9, P.x, P.y, P.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.copy(P); root.rotation.y = yaw || 0; root.scale.setScalar(3.2); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const steel = b13Mat(0x223440, false, 0.98), white = b13Mat(0x3880b0, false, 0.98), dark = b13Mat(0x090d13, false, 0.98), cyan = b13Mat(0x48d4ff, true, 0.95);
  b13Mesh(root, G.box, steel, 0.44, 0.38, 0.09, 0, 0, -0.19);
  b13Mesh(root, G.cyl, steel, 0.05, 0.2, 0.05, 0, 0.02, -0.1, Math.PI / 2, 0, 0);
  b13Mesh(root, G.box, white, 0.34, 0.24, 0.36, 0, 0.06, 0.05);
  b13Mesh(root, G.box, dark, 0.38, 0.06, 0.4, 0, 0.21, 0.04);
  b13Mesh(root, G.box, b13Mat(0x182630, false, 0.98), 0.36, 0.055, 0.12, 0, -0.08, 0.06);
  b13Mesh(root, G.box, cyan, 0.24, 0.025, 0.02, 0, 0.12, 0.235);
  const lensRing = new THREE.Mesh(dfxGeom("b13camRing", function () { return new THREE.TorusGeometry(1, 0.2, 6, 20); }), dark); lensRing.scale.setScalar(0.098); lensRing.position.set(0, 0.04, 0.235); root.add(lensRing);
  const lens = b13Mesh(root, G.sph, b13Own(0x3cc8f6, false, 1), 0.062, 0.062, 0.04, 0, 0.04, 0.24);
  const lensGlow = b13Spr(fx, root, "magic5", 0x4cc8ff, 0.3, 0.045, 0, 0.04, 0.27);
  const ledMat = b13Own(0xff3b30, false, 1), led = b13Mesh(root, G.sph, ledMat, 0.045, 0.045, 0.045, 0.13, 0.15, 0.21);
  const ledGlow = b13Spr(fx, root, "light1", 0xff4a3a, 0.65, 0.055, 0.13, 0.15, 0.24);
  b13Mesh(root, G.cyl, steel, 0.016, 0.34, 0.016, -0.15, 0.32, -0.04);
  b13Mesh(root, G.sph, b13Mat(0x9fe8ff, true, 0.8), 0.03, 0.03, 0.03, -0.15, 0.5, -0.04);
  const scanG = dfxGeom("b13scanCone", function () { return new THREE.ConeGeometry(1, 1, 16, 1, true); });
  const scan = new THREE.Mesh(scanG, b13Mat(0x4cc8ff, true, 0.18)); scan.position.set(0, 0.1, 1.1); scan.rotation.x = -Math.PI / 2; scan.scale.set(0.55, 1.5, 0.55); root.add(scan);
  const sp = b13Spr(fx, root, "magic5", 0x4cc8ff, 0.4, 0.1, 0, 0.06, 0.22);
  fx.doneFns = [function () { try { lens.material.dispose(); ledMat.dispose(); lensRing.material.dispose(); } catch (e) {} }];
  const sm = dfxLayer(fx, "vapor2", "norm", "bill", 24, true), gl = dfxLayer(fx, "magic5", "add", "bill", 20, true), sk = dfxLayer(fx, "spark4", "add", "bill", 16, true);
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; b13Card(i % 2 ? sm : gl, P.x + Math.cos(a) * 0.18, P.y + Math.sin(a) * 0.18, P.z + 0.2, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.3, T0 + i * 0.008, 0.35, 0.25, 0.6, i % 2 ? 0.78 : 0.3, i % 2 ? 0.9 : 0.8, 1.0, 0.45, { rot: a, rspd: 2.4, fo: 0.6, shrink: 0.3 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const blink = (age % 1.6) < 0.35 ? 1 : 0.08, fl = Math.max(0, 1 - age / 0.4);
    led.material.opacity = 1; led.material.color.setHex(blink > 0.5 ? 0xff3428 : 0x551410); ledGlow.material.opacity = 0.75 * blink; lensGlow.material.opacity = 0.24 + 0.1 * Math.sin(age * 6); lensGlow.scale.setScalar(0.75 + 0.12 * Math.sin(age * 6));
    sp.material.opacity = 0.32 * fl; sp.scale.setScalar(0.8 + age * 1.6); scan.material.opacity = 0.08 + 0.06 * Math.sin(age * 4);
    fx._ne -= dt; if (fx._ne <= 0 && age < 0.9) { fx._ne = 0.07; const a = age * 4.2; for (let i = 0; i < 2; i++) { const aa = a + i * 3.14;
        b13E(i ? gl : sm, P.x + Math.cos(aa) * 0.28, P.y + 0.1 + Math.sin(aa) * 0.28, P.z + 0.28, Math.cos(aa) * 0.9, 0.4 + Math.sin(aa) * 0.5, 0.4, 0.45, 0.28, 0.7, i ? 0.4 : 0.78, i ? 0.8 : 0.9, 1.0, 0.5, { rot: aa, rspd: 2.2, fo: 0.55, shrink: 0.3 }); }
      b13E(sk, P.x, P.y + 0.1, P.z + 0.32, (dfxRnd(age * 7) - 0.5) * 1.2, 0.6 + dfxRnd(age * 9), 0.4, 0.4, 0.14, 0.04, 0.62, 0.88, 1.0, 0.85, { rspd: 3.2, grav: 1.4, fo: 0.5, shrink: 0.4 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Neural Theft: floating cream fedora with dark band and cyan tech strip, gold-cyan scan pillar with rising motes and reveal rings, orange enemy silhouette at the corpse.
function b13CypherTheftCast(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, TTL = 2.5, fx = dfxNew(TTL, p.x, gy + 1.2, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const cream = b13Mat(0xf0e4c8, false, 0.98), cream2 = b13Mat(0xd8c8a4, false, 0.98), navy = b13Mat(0x1a2030, false, 0.98), gold = b13Mat(0xffc45a, true, 0.9), cyan = b13Mat(0x58d8ff, true, 0.92), orange = b13Mat(0xffa844, true, 0.95);
  const shaftG = dfxGeom("b13shaft", function () { return new THREE.CylinderGeometry(1, 1, 1, 16, 1, true); });
  const shaft = new THREE.Mesh(shaftG, b13Mat(0x64d4ff, true, 0.28)); shaft.scale.set(0.32, 6.2, 0.32); shaft.position.y = 3.1; root.add(shaft);
  const shaft2 = new THREE.Mesh(shaftG, b13Mat(0xffc86a, true, 0.34)); shaft2.scale.set(0.16, 6.4, 0.16); shaft2.position.y = 3.2; root.add(shaft2);
  const hat = new THREE.Group(); hat.position.set(0, 2.35, 0); root.add(hat);
  b13Mesh(hat, G.cyl, cream, 1.02, 0.085, 1.02, 0, 0, 0);
  b13Mesh(hat, G.cyl, cream2, 1.06, 0.045, 1.06, 0, -0.05, 0);
  b13Mesh(hat, G.cyl, cream, 0.56, 0.56, 0.56, 0, 0.32, 0);
  b13Mesh(hat, G.cyl, navy, 0.585, 0.16, 0.585, 0, 0.15, 0);
  b13Mesh(hat, G.cyl, cyan, 0.596, 0.045, 0.596, 0, 0.2, 0);
  b13Mesh(hat, G.cyl, gold, 0.24, 0.05, 0.24, 0, 0.62, 0);
  b13Mesh(hat, G.box, navy, 0.12, 0.2, 0.06, 0, 0.62, 0.5);
  b13Mesh(hat, G.sph, cyan, 0.045, 0.03, 0.03, 0, 0.64, 0.54);
  const hGlow = b13Spr(fx, hat, "magic5", 0x66d8ff, 0.5, 1.15, 0, 0.25, 0);
  const gGlow = b13Spr(fx, root, "magic5", 0xffc45a, 0.5, 1.7, 0, 1.2, 0);
  // orange revealed silhouette on the corpse
  const sil = new THREE.Group(); root.add(sil);
  b13Mesh(sil, b13Cone(), orange, 0.6, 1.7, 0.42, 0, 0.85, 0);
  b13Mesh(sil, G.sph, orange, 0.34, 0.38, 0.32, 0, 1.78, 0);
  b13Mesh(sil, b13Cone(), orange, 0.26, 0.9, 0.2, -0.48, 1.05, 0, 0, 0, 0.5);
  b13Mesh(sil, b13Cone(), orange, 0.26, 0.9, 0.2, 0.48, 1.05, 0, 0, 0, -0.5);
  const sGlow = b13Spr(fx, sil, "magic5", 0xff8a2e, 0.45, 1.4, 0, 1.2, 0);
  const L = { sm: dfxLayer(fx, "vapor3", "norm", "bill", 24, true), gl: dfxLayer(fx, "magic5", "add", "bill", 40, true), sk: dfxLayer(fx, "spark4", "add", "bill", 28, true), st: dfxLayer(fx, "star3", "add", "bill", 20, true), arc: dfxLayer(fx, "arc2", "add", "bill", 22, true), gd: dfxLayer(fx, "magic5", "add", "ground", 12, true) };
  for (let i = 0; i < 18; i++) { const a = i * 0.349, rr = 0.5 + dfxRnd(i * 2.1 + 3) * 0.55, h = 0.2 + dfxRnd(i * 3.3 + 1) * 2.0;
    b13Card(L.gl, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.4, 0.8 + dfxRnd(i + 4), Math.cos(a) * 0.4, T0 + i * 0.012, 0.65 + dfxRnd(i + 6) * 0.5, 0.32, 0.85, i % 3 === 0 ? 0.8 : (i % 3 === 1 ? 0.52 : 1.0), i % 3 === 0 ? 0.46 : (i % 3 === 1 ? 0.32 : 0.42), 1.0, 0.62, { rot: a, rspd: 1.8, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.5 }); }
  for (let i = 0; i < 16; i++) { const a = i * 0.3927, h = (i / 16) * 4.0; b13Card(L.arc, p.x + Math.cos(a) * 0.75, gy + 0.4 + h, p.z + Math.sin(a) * 0.75, -Math.sin(a) * 0.8, 1.0, Math.cos(a) * 0.8, T0 + 0.02 + i * 0.02, 0.55, 0.45, 1.05, i % 2 ? 0.95 : 0.66, i % 2 ? 0.7 : 0.42, i % 2 ? 0.3 : 1.0, 0.7, { rot: i * 1.2, rspd: 2.4, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.5 }); }
  b13Card(L.gd, p.x, gy + 0.06, p.z, 0, 0, 0, T0, TTL * 0.95, 1.0, 2.6, 0.55, 0.72, 0.95, 0.35, { fo: 0.6, shrink: 0 });
  fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.5)), rise = Math.min(1, age / 0.4), rr2 = 1 - Math.pow(1 - rise, 3);
    root.visible = die > 0.02; hat.position.y = 2.2 + 0.18 * rr2 + Math.sin(age * 3.2) * 0.07; hat.rotation.y += dt * 1.4; hat.scale.setScalar(1.15 * (0.9 + 0.1 * rr2));
    hat.scale.multiplyScalar(0.82 + 0.18 * Math.sin(Math.min(1, age * 3) * Math.PI / 2));
    shaft.material.opacity = 0.28 * die; shaft2.material.opacity = 0.34 * die; shaft.scale.set(0.32 * (0.7 + 0.3 * Math.sin(age * 4)), 6.2, 0.32 * (0.7 + 0.3 * Math.sin(age * 4)));
    hGlow.material.opacity = 0.4 * die; hGlow.scale.setScalar(1.05 + 0.15 * Math.sin(age * 6)); gGlow.material.opacity = 0.42 * die; gGlow.scale.setScalar(1.55 + 0.2 * Math.sin(age * 4));
    sil.visible = age > 0.12; const sk2 = Math.min(1, Math.max(0, (age - 0.12) / 0.35)); sil.scale.set(1.05 + 0.35 * sk2, 0.85 + 0.55 * sk2, 1.05 + 0.35 * sk2); sGlow.material.opacity = 0.45 * sk2 * die * (0.8 + 0.2 * Math.sin(age * 7));
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.055; for (let i = 0; i < 2; i++) { const a = age * 4 + i * 3.14, h = 0.2 + ((age * 1.2 + i * 0.5) % 1) * 3.8;
        b13E(i ? L.st : L.gl, p.x + Math.cos(a) * 0.7, gy + h, p.z + Math.sin(a) * 0.7, -Math.sin(a) * 0.5, 1.0, Math.cos(a) * 0.5, 0.5, 0.28, 0.72, i ? 1.0 : 0.95, i ? 0.8 : 0.68, i ? 0.4 : 0.42, 0.55 * die, { rot: a, rspd: 2.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 });
        if (i === 0) b13E(L.sk, p.x + Math.cos(a) * 0.5, gy + 0.3, p.z + Math.sin(a) * 0.5, Math.cos(a) * 0.3, 1.5 + dfxRnd(age * 9), Math.sin(a) * 0.3, 0.45, 0.14, 0.04, 0.96, 0.7, 0.42, 0.85 * die, { rspd: 3.2, grav: 0.8, fo: 0.5, shrink: 0.4 }); }
      if (Math.sin(age * 8) > 0.55) b13E(L.arc, p.x + Math.cos(age * 3) * 0.55, gy + 0.8 + ((age * 2.1) % 1) * 2.4, p.z + Math.sin(age * 3) * 0.55, -Math.sin(age * 3) * 0.6, 0.8, Math.cos(age * 3) * 0.6, 0.38, 0.42, 0.9, 0.62, 0.85, 1.0, 0.65 * die, { rot: age * 4, rspd: 3.0, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.5 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Neural Theft reveal pulse on a tracked enemy: orange spectral silhouette with scanning cyan-gold sparks.
function b13CypherTheftReveal(p, target, secs) { try {
  const TTL = Math.max(0.7, secs || 1.6), T0 = dfxU.value, tp = target && target.position ? target.position : dfxPP(p), fx = dfxNew(TTL, tp.x, tp.y + 1, tp.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(tp.x, tp.y, tp.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const orange = b13Mat(0xff9a3a, true, 0.86);
  b13Mesh(root, b13Cone(), orange, 0.62, 1.75, 0.44, 0, 0.88, 0);
  b13Mesh(root, G.sph, orange, 0.34, 0.38, 0.32, 0, 1.8, 0);
  b13Mesh(root, b13Cone(), orange, 0.26, 0.92, 0.2, -0.48, 1.06, 0, 0, 0, 0.5);
  b13Mesh(root, b13Cone(), orange, 0.26, 0.92, 0.2, 0.48, 1.06, 0, 0, 0, -0.5);
  const sp = b13Spr(fx, root, "magic5", 0xff8a2e, 0.5, 1.7, 0, 1.2, 0), sp2 = b13Spr(fx, root, "magic5", 0x66d8ff, 0.45, 1.3, 0, 1.6, 0);
  const gl = dfxLayer(fx, "magic5", "add", "bill", 28, true), sk = dfxLayer(fx, "spark4", "add", "bill", 20, true), arc = dfxLayer(fx, "arc2", "add", "bill", 16, true);
  for (let i = 0; i < 14; i++) { const a = i * 0.4488, rr = 0.5 + dfxRnd(i + 3) * 0.45, h = 0.2 + dfxRnd(i * 2.1 + 5) * 1.9;
    b13Card(gl, tp.x + Math.cos(a) * rr, tp.y + h, tp.z + Math.sin(a) * rr, -Math.sin(a) * 0.5, 0.9, Math.cos(a) * 0.5, T0 + i * 0.01, 0.6, 0.3, 0.8, 1.0, i % 2 ? 0.55 : 0.38, i % 2 ? 0.2 : 0.86, 0.6, { rot: a, rspd: 2.0, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { if (target && target.position) root.position.copy(target.position); const die = Math.max(0, Math.min(1, (TTL - age) / 0.3));
    root.rotation.y += dt * 0.6; root.scale.setScalar(Math.min(1, 0.55 + age * 3)); sp.material.opacity = 0.45 * die * (0.8 + 0.2 * Math.sin(age * 9)); sp2.material.opacity = 0.4 * die;
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.07; for (let i = 0; i < 2; i++) { const a = age * 3.2 + i * 3.14, rr = 0.45 + dfxRnd(age * 7 + i) * 0.4;
        b13E(i ? sk : gl, root.position.x + Math.cos(a) * rr, root.position.y + 0.2 + ((age * 1.2 + i * 0.4) % 1) * 1.9, root.position.z + Math.sin(a) * rr, -Math.sin(a) * 0.5, 0.9, Math.cos(a) * 0.5, 0.42, 0.18, 0.5, 1.0, i ? 0.6 : 0.55, i ? 0.25 : 0.4, 0.75 * die, { rot: a, rspd: 2.2, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.5 }); }
      if (Math.sin(age * 10) > 0.5) b13E(arc, root.position.x + (dfxRnd(age * 11) - 0.5) * 0.9, root.position.y + 0.5 + dfxRnd(age * 13) * 1.3, root.position.z + 0.2, 0, 0.5, 0, 0.35, 0.34, 0.75, 0.55, 0.8, 1.0, 0.6 * die, { rot: age * 3, rspd: 3.0, fo: 0.5, shrink: 0.3 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// ===== END B13 CYPHER =====

// ===== BATCH 13 LOOK PASS: Chamber =====
// Trademark: ornate gold/navy trap pod with glinting card emitter; Rendezvous: gold anchor spire with spinning gold cards and teleport shard burst; Tour De Force / Headhunter: gold-purple gilded viewmodel shimmer; Slow Field: golden deco spokes with amber mist.
function b13ChamberTrademarkPlace(p) { try {
  const P = dfxPP(p), gy = b13Ground(P.x, P.z, P.y), T0 = dfxU.value, fx = dfxNew(1e9, P.x, gy, P.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(P.x, gy, P.z); root.scale.setScalar(3.3); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const navy = b13Mat(0x141826, false, 0.98), gold = b13Mat(0xe8a83c, true, 0.85), goldS = b13Mat(0xffb430, false, 0.96), dark = b13Mat(0x0c0f1a, false, 0.96);
  b13Mesh(root, G.cyl, navy, 0.34, 0.09, 0.34, 0, 0.05, 0);
  b13Mesh(root, G.sph, gold, 0.38, 0.035, 0.38, 0, 0.1, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b13Mesh(root, G.cyl, goldS, 0.035, 0.28, 0.035, Math.cos(a) * 0.3, 0.15, Math.sin(a) * 0.3, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); b13Mesh(root, G.sph, gold, 0.055, 0.055, 0.055, Math.cos(a) * 0.4, 0.03, Math.sin(a) * 0.4); }
  b13Mesh(root, G.cyl, navy, 0.1, 0.36, 0.1, 0, 0.28, 0);
  const card = new THREE.Group(); card.position.set(0, 0.58, 0); root.add(card);
  b13Mesh(card, G.box, goldS, 0.3, 0.42, 0.06, 0, 0, 0);
  b13Mesh(card, G.box, navy, 0.21, 0.32, 0.07, 0, 0, 0);
  b13Mesh(card, G.sph, b13Own(0xffe09c, true, 0.95), 0.065, 0.065, 0.035, 0, 0, 0.04);
  const sp = b13Spr(fx, root, "magic5", 0xffc45a, 0.62, 0.62, 0, 0.56, 0), st = b13Spr(fx, root, "star3", 0xfff0c8, 0.8, 0.3, 0, 0.58, 0.06);
  const shG = dfxGeom("b13diam", function () { return new THREE.CylinderGeometry(0.01, 0.089, 0.09, 4); });
  const shards = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(shG, gold); m.scale.setScalar(0.9); root.add(m); shards.push({ m, a: i * 1.5708 }); }
  const beamG = dfxGeom("b13tbeam", function () { return new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); });
  const beam = new THREE.Mesh(beamG, b13Mat(0xffca66, true, 0.22)); beam.scale.set(0.07, 1.7, 0.07); beam.position.y = 1.15; root.add(beam);
  const L = { gl: dfxLayer(fx, "magic5", "add", "bill", 18, true), sk: dfxLayer(fx, "spark4", "add", "bill", 16, true) };
  for (let i = 0; i < 7; i++) { const a = i * 0.8976; b13Card(L.sk, P.x + Math.cos(a) * 0.35, gy + 0.25 + (i % 3) * 0.3, P.z + Math.sin(a) * 0.35, Math.cos(a) * 0.25, 0.5 + dfxRnd(i + 2) * 0.4, Math.sin(a) * 0.25, T0 + i * 0.08, 2.2, 0.16, 0.05, 1.0, 0.78, 0.32, 0.7, { rspd: 2.4, grav: 0.4, fo: 0.6, shrink: 0.35 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const pulse = 0.8 + 0.2 * Math.sin(age * 5.2);
    card.rotation.y += dt * 1.1; card.position.y = 0.58 + Math.sin(age * 2.2) * 0.03;
    for (const s of shards) { const a = s.a + age * 1.6; s.m.position.set(Math.cos(a) * 0.36, 0.34 + Math.sin(age * 3 + s.a) * 0.08, Math.sin(a) * 0.36); s.m.rotation.y = a * 2; }
    sp.material.opacity = 0.42 * pulse; sp.scale.setScalar(0.55 + 0.08 * Math.sin(age * 5.2)); st.material.opacity = 0.68 * pulse; st.scale.setScalar(0.26 + 0.06 * Math.sin(age * 7));
    beam.material.opacity = 0.16 + 0.08 * pulse;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.22; const a = age * 2.4; b13E(L.sk, P.x + Math.cos(a) * 0.32, gy + 0.3 + Math.sin(age * 2.7) * 0.2, P.z + Math.sin(a) * 0.32, Math.cos(a + 1.5) * 0.25, 0.35, Math.sin(a + 1.5) * 0.25, 0.7, 0.14, 0.04, 1.0, 0.8, 0.36, 0.75, { rspd: 2.6, fo: 0.55, shrink: 0.35 });
      b13E(L.gl, P.x, gy + 0.55, P.z, (dfxRnd(age * 7) - 0.5) * 0.2, 0.3, (dfxRnd(age * 9) - 0.5) * 0.2, 0.6, 0.16, 0.4, 1.0, 0.78, 0.34, 0.4, { rspd: 2.0, fo: 0.55, shrink: 0.3 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Trademark slow field: golden deco ground pattern (spokes + ornament), amber mist wall and drifting gold paper motes.
function b13ChamberSlowField(p, r, secs) { try {
  p = dfxPP(p); const R = r || 6, T = Math.max(1, secs || 4), gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(T, p.x, gy + 0.9, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const gold = b13Mat(0xf0b84a, true, 0.75), amber = b13Mat(0xffc86a, true, 0.45), dark = b13Mat(0x2a2010, false, 0.36);
  const ringG = dfxGeom("b13sRing", function () { return new THREE.TorusGeometry(1, 0.012, 5, 44); });
  const r1 = new THREE.Mesh(ringG, gold); r1.rotation.x = Math.PI / 2; r1.scale.setScalar(R); r1.position.y = 0.09; root.add(r1);
  const r2 = new THREE.Mesh(ringG, amber); r2.rotation.x = Math.PI / 2; r2.scale.setScalar(R * 0.66); r2.position.y = 0.1; root.add(r2);
  const r3 = new THREE.Mesh(ringG, amber); r3.rotation.x = Math.PI / 2; r3.scale.setScalar(R * 0.34); r3.position.y = 0.11; root.add(r3);
  for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.2; const m = new THREE.Mesh(G.box, gold); m.scale.set(R * 0.5, 0.012, 0.035); m.position.set(Math.cos(a) * R * 0.48, 0.1, Math.sin(a) * R * 0.48); m.rotation.y = -a; root.add(m);
    const t = new THREE.Mesh(G.box, amber); t.scale.set(R * 0.16, 0.012, 0.03); t.position.set(Math.cos(a + 0.3927) * R * 0.82, 0.1, Math.sin(a + 0.3927) * R * 0.82); t.rotation.y = -(a + 0.3927); root.add(t); }
  const disc = new THREE.Mesh(dfxGeom("b13sDisc", function () { return new THREE.CircleGeometry(1, 36); }), dark); disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(R * 0.98); disc.position.y = 0.07; root.add(disc);
  const sp = b13Spr(fx, root, "magic5", 0xffc45a, 0.42, R * 1.6, 0, 0.3, 0);
  const L = { vp: dfxLayer(fx, "vapor3", "norm", "bill", 46, true), gl: dfxLayer(fx, "magic5", "add", "bill", 38, true), sk: dfxLayer(fx, "spark4", "add", "bill", 26, true), gd: dfxLayer(fx, "magic5", "add", "ground", 12, true) };
  for (let i = 0; i < 24; i++) { const a = i * 0.2618 + 0.1, rr = R * (0.35 + 0.6 * dfxRnd(i * 2.1 + 3)), h = 0.15 + dfxRnd(i * 3.3 + 1) * 1.6;
    b13Card(L.vp, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.5, 0.35 + dfxRnd(i + 4) * 0.3, Math.cos(a) * 0.5, T0 + i * 0.008, 1.2 + dfxRnd(i + 6) * 0.5, 0.7 + (i % 3) * 0.2, 1.5 + (i % 2) * 0.3, 0.2, 0.13, 0.04, 0.5, { rot: a, rspd: 0.8, fo: 0.85, shrink: 0.2, ax: 1, ay: 1.4 }); }
  for (let i = 0; i < 16; i++) { const a = i * 0.3927, rr = R * (0.2 + 0.72 * dfxRnd(i * 1.7 + 5)); b13Card(L.gl, p.x + Math.cos(a) * rr, gy + 0.2 + (i % 4) * 0.22, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.3, 0.5 + dfxRnd(i + 2) * 0.4, Math.cos(a) * 0.3, T0 + 0.02 + i * 0.012, 1.3 + dfxRnd(i + 7) * 0.4, 0.35, 0.85, 1.0, 0.76, 0.32, 0.45, { rot: a, rspd: 1.2, fo: 0.75, shrink: 0.25 }); }
  b13Card(L.gd, p.x, gy + 0.08, p.z, 0, 0, 0, T0, T * 0.95, R * 0.5, R * 0.95, 1.0, 0.72, 0.28, 0.26, { fo: 0.6, shrink: 0 });
  fx._ne = 0;
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.35), die = Math.max(0, Math.min(1, (T - age) / 0.55)); root.scale.setScalar(Math.max(0.02, (0.35 + 0.65 * grow) * die)); root.rotation.y += dt * 0.25; root.visible = die > 0.02;
    sp.material.opacity = 0.4 * die * (0.8 + 0.2 * Math.sin(age * 4)); r1.position.y = 0.09 + 0.02 * Math.sin(age * 4);
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.06; const a = age * 1.6, rr = R * (0.2 + 0.68 * ((age * 0.23) % 1)); b13E(L.sk, p.x + Math.cos(a) * rr, gy + 0.15 + ((age * 0.9) % 1) * 1.4, p.z + Math.sin(a) * rr, -Math.sin(a) * 0.4, 0.6, Math.cos(a) * 0.4, 0.7, 0.16, 0.04, 1.0, 0.8, 0.36, 0.78 * die, { rspd: 2.8, fo: 0.55, shrink: 0.35 });
      b13E(L.gl, p.x + Math.cos(a + 2) * rr, gy + 0.25, p.z + Math.sin(a + 2) * rr, 0, 0.5, 0, 0.6, 0.26, 0.7, 1.0, 0.76, 0.34, 0.4 * die, { rot: a, rspd: 1.6, fo: 0.6, shrink: 0.3 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Rendezvous anchor: tall navy/gold spire with an upright glowing gold card, orbiting gold cards and a gold light shaft.
function b13ChamberAnchorPlace(p) { try {
  const P = dfxPP(p), gy = b13Ground(P.x, P.z, P.y), T0 = dfxU.value, fx = dfxNew(1e9, P.x, gy, P.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(P.x, gy, P.z); root.scale.setScalar(3.3); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const navy = b13Mat(0x121626, false, 0.98), gold = b13Mat(0xe8a83c, true, 0.85), goldS = b13Mat(0xffb430, false, 0.97), dark = b13Mat(0x0a0d16, false, 0.96);
  b13Mesh(root, G.cyl, navy, 0.3, 0.07, 0.3, 0, 0.045, 0);
  b13Mesh(root, G.sph, gold, 0.34, 0.03, 0.34, 0, 0.09, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b13Mesh(root, b13Cone(), goldS, 0.08, 0.5, 0.08, Math.cos(a) * 0.24, 0.28, Math.sin(a) * 0.24, Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32); }
  b13Mesh(root, G.cyl, navy, 0.075, 0.7, 0.075, 0, 0.4, 0);
  const card = new THREE.Group(); card.position.set(0, 1.0, 0); root.add(card);
  b13Mesh(card, G.box, goldS, 0.4, 0.58, 0.07, 0, 0, 0);
  b13Mesh(card, G.box, navy, 0.29, 0.44, 0.08, 0, 0, 0);
  b13Mesh(card, G.sph, b13Own(0xffe6a8, true, 0.98), 0.085, 0.085, 0.04, 0, 0, 0.05);
  b13Mesh(card, G.cyl, gold, 0.11, 0.03, 0.11, 0, 0, 0.04, Math.PI / 2, 0, 0);
  const sg = b13Spr(fx, root, "magic5", 0xffc45a, 0.65, 0.72, 0, 0.98, 0), sg2 = b13Spr(fx, root, "star3", 0xfff2cc, 0.82, 0.34, 0, 0.98, 0.08);
  const beam = new THREE.Mesh(dfxGeom("b13abeam", function () { return new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); }), b13Mat(0xffca66, true, 0.22)); beam.scale.set(0.085, 1.9, 0.085); beam.position.y = 1.3; root.add(beam);
  const ring = new THREE.Mesh(dfxGeom("b13aring", function () { return new THREE.TorusGeometry(1, 0.02, 5, 28); }), gold); ring.position.y = 1.0; ring.scale.setScalar(0.52); root.add(ring);
  const shG = dfxGeom("b13acard", function () { return new THREE.BoxGeometry(1, 1, 1); });
  const shards = []; for (let i = 0; i < 5; i++) { const m = b13Mesh(root, shG, goldS, 0.12, 0.17, 0.025, 0, 1, 0); shards.push({ m, a: i * 1.2566 }); }
  fx.doneFns = [function () { try { card.children[0].material.dispose(); } catch (e) {} }];
  fx._ne = 0;
  fx.tick = function (dt, age) { const pulse = 0.8 + 0.2 * Math.sin(age * 4.6);
    card.rotation.y = Math.sin(age * 1.2) * 0.45; card.position.y = 1.0 + Math.sin(age * 2.1) * 0.035;
    ring.rotation.x = Math.PI / 2 + Math.sin(age * 1.4) * 0.3; ring.rotation.y += dt * 1.2; ring.scale.setScalar(0.5 + 0.04 * Math.sin(age * 4));
    for (const s of shards) { const a = s.a + age * 1.3; s.m.position.set(Math.cos(a) * 0.48, 0.72 + Math.sin(age * 2.4 + s.a) * 0.35, Math.sin(a) * 0.48); s.m.rotation.set(age * 1.6 + s.a, a, age * 1.1); }
    sg.material.opacity = 0.44 * pulse; sg.scale.setScalar(0.62 + 0.08 * Math.sin(age * 4.6)); sg2.material.opacity = 0.72 * pulse; sg2.scale.setScalar(0.32 + 0.05 * Math.sin(age * 6)); beam.material.opacity = 0.16 + 0.08 * pulse;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.16; for (let i = 0; i < 2; i++) { const a = age * 2.2 + i * 3.14; b13E(i ? Lgl : Lsk, P.x + Math.cos(a) * 0.42, gy + 0.4 + ((age * 0.7 + i * 0.4) % 1) * 1.8, P.z + Math.sin(a) * 0.42, -Math.sin(a) * 0.3, 0.55, Math.cos(a) * 0.3, 0.75, i ? 0.18 : 0.14, i ? 0.45 : 0.04, 1.0, i ? 0.8 : 0.8, i ? 0.36 : 0.36, 0.6, { rot: a, rspd: 2.4, fo: 0.55, shrink: 0.35 }); } } };
  const Lgl = dfxLayer(fx, "magic5", "add", "bill", 22, true), Lsk = dfxLayer(fx, "spark4", "add", "bill", 18, true);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Rendezvous teleport: gold shard column, white-gold flash and violet-gold soul wisps at the arrival point.
function b13ChamberRendezvous(p, opts) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, TTL = 1.25, fx = dfxNew(TTL, p.x, gy + 1.0, p.z), G = ifxGeos();
  const root = new THREE.Group(); root.position.set(p.x, gy, p.z); scene.add(root); fx.objs.push(root); fx.centerObj = root;
  const gold = b13Mat(0xffd27a, true, 0.9), cream = b13Mat(0xfff0c8, true, 0.85), vio = b13Mat(0xb45cff, true, 0.8), shG = dfxGeom("b13rshard", function () { return new THREE.BoxGeometry(1, 1, 1); });
  const shards = []; for (let i = 0; i < 16; i++) { const a = i * 0.3927, m = b13Mesh(root, shG, i % 3 === 0 ? vio : (i % 2 ? gold : cream), 0.07 + (i % 3) * 0.03, 0.16 + (i % 2) * 0.1, 0.025, Math.cos(a) * 0.25, 0.2 + (i % 4) * 0.28, Math.sin(a) * 0.25, i * 0.7, a, i * 0.5); shards.push({ m, a, h: 0.2 + (i % 4) * 0.28, sp: 1.4 + (i % 3) * 0.5 }); }
  const flash = b13Spr(fx, root, "magic5", 0xffd27a, 0.75, 3.6, 0, 1.0, 0), flash2 = b13Spr(fx, root, "star3", 0xfff2cc, 0.7, 2.0, 0, 1.0, 0), vgl = b13Spr(fx, root, "magic5", 0xb45cff, 0.45, 2.6, 0, 0.7, 0);
  const L = { sm: dfxLayer(fx, "vapor3", "norm", "bill", 26, true), gl: dfxLayer(fx, "magic5", "add", "bill", 34, true), sk: dfxLayer(fx, "spark4", "add", "bill", 24, true), gd: dfxLayer(fx, "magic5", "add", "ground", 8, true) };
  for (let i = 0; i < 20; i++) { const a = i * 0.314 + 0.3, rr = 0.25 + dfxRnd(i * 2.1 + 3) * 0.55, h = 0.2 + dfxRnd(i * 3.3 + 1) * 2.2;
    b13Card(L.gl, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.7, 1.4 + dfxRnd(i + 4) * 1.0, Math.sin(a) * 0.7, T0 + i * 0.006, 0.55 + dfxRnd(i + 6) * 0.3, 0.3, 0.85, i % 3 === 0 ? 0.72 : 1.0, i % 3 === 0 ? 0.38 : 0.8, i % 3 === 0 ? 0.95 : 0.42, 0.62, { rot: a, rspd: 2.2, fo: 0.55, shrink: 0.3, ax: 1, ay: 1.5 }); }
  for (let i = 0; i < 14; i++) { b13Card(L.sk, p.x + (dfxRnd(i * 3.7) - 0.5) * 0.7, gy + 0.2 + dfxRnd(i * 4.1) * 1.8, p.z + (dfxRnd(i * 5.3) - 0.5) * 0.7, (dfxRnd(i + 2) - 0.5) * 1.4, 2.0 + dfxRnd(i + 5) * 1.8, (dfxRnd(i + 4) - 0.5) * 1.4, T0 + i * 0.01, 0.5, 0.16, 0.04, 1.0, 0.82, 0.42, 0.9, { rspd: 3.6, grav: 1.2, fo: 0.5, shrink: 0.4 }); }
  b13Card(L.gd, p.x, gy + 0.06, p.z, 0, 0, 0, T0, TTL * 0.9, 0.8, 2.2, 1.0, 0.78, 0.36, 0.4, { fo: 0.55, shrink: 0 });
  fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.45)), k = Math.min(1, age / 0.45);
    root.rotation.y += dt * 1.2; root.scale.setScalar(0.5 + 0.55 * (1 - Math.pow(1 - k, 3))); root.visible = die > 0.02;
    for (const s of shards) { const a = s.a + age * 1.4; s.m.position.set(Math.cos(a) * (0.25 + 0.4 * age * s.sp), s.h + age * 1.2, Math.sin(a) * (0.25 + 0.4 * age * s.sp)); s.m.rotation.x += dt * 4; s.m.rotation.y += dt * 3; }
    flash.material.opacity = 0.72 * Math.max(0, 1 - age / 0.4) * die; flash.scale.setScalar(3.2 + age * 2.2); flash2.material.opacity = 0.65 * Math.max(0, 1 - age / 0.55) * die; vgl.material.opacity = 0.36 * die;
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.05) { fx._ne = 0.06; const a = age * 4; b13E(L.sm, p.x + Math.cos(a) * 0.5, gy + 0.2 + (age * 0.9 % 1) * 1.6, p.z + Math.sin(a) * 0.5, -Math.sin(a) * 0.5, 1.0, Math.cos(a) * 0.5, 0.5, 0.45, 0.95, 0.09, 0.04, 0.18, 0.65 * die, { rot: a, rspd: 1.5, fo: 0.6, shrink: 0.3, ax: 1, ay: 1.4 });
      b13E(L.gl, p.x + Math.cos(a + 2) * 0.45, gy + 0.3 + (age * 1.3 % 1) * 1.5, p.z + Math.sin(a + 2) * 0.45, -Math.sin(a + 2) * 0.5, 1.5, Math.cos(a + 2) * 0.5, 0.42, 0.26, 0.7, 1.0, 0.8, 0.38, 0.5 * die, { rot: a, rspd: 2.0, fo: 0.5, shrink: 0.3, ax: 1, ay: 1.5 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// ===== END B13 CHAMBER =====

// ===== BATCH 13 LOOK PASS: Raze =====
// Boom Bot: larger wheeled teal/olive rover with orange belt, yellow face plate, glowing red sensor eye and front blaster; Blast Pack: chunky orange/yellow satchel with blinking red beacon and glow.
function b13RazeBoomBot() { try {
  const fx = dfxNew(1e9, 0, 0, 0), grp = new THREE.Group(); grp.scale.setScalar(1.72); scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  const G = ifxGeos(), sph = dfxGeom("bb13sph", function () { return new THREE.SphereGeometry(1, 16, 12); }), box = dfxGeom("bb13box", function () { return new THREE.BoxGeometry(1, 1, 1); }), tor = dfxGeom("bb13tor", function () { return new THREE.TorusGeometry(1, 0.2, 8, 22); }), cyl = dfxGeom("bb13cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 12); });
  const chassis = b13Mat(0x1b2228, false, 0.98), teal = b13Mat(0x2fa098, false, 0.98), teal2 = b13Mat(0x257a72, false, 0.98), orange = b13Mat(0xff7a22, false, 0.98), yellow = b13Mat(0xffd044, false, 0.98), dark = b13Mat(0x101418, false, 0.98), steel = b13Mat(0x9aa8b2, false, 0.98);
  const eyeMat = b13Own(0xff3a2a, true, 0.98), hubMat = b13Mat(0x38e0d0, true, 0.9);
  b13Mesh(grp, sph, chassis, 0.34, 0.18, 0.46, 0, 0.22, 0);
  b13Mesh(grp, sph, teal, 0.44, 0.27, 0.52, 0, 0.4, 0.03);
  b13Mesh(grp, sph, teal2, 0.3, 0.17, 0.36, 0, 0.53, 0.05);
  const belt = new THREE.Mesh(tor, orange); belt.scale.set(0.385, 0.385, 0.26); belt.position.set(0, 0.36, 0.01); belt.rotation.x = Math.PI / 2; grp.add(belt);
  const wheels = [];
  for (let sx = -1; sx <= 1; sx += 2) for (let sz = -1; sz <= 1; sz += 2) { const w = new THREE.Mesh(tor, dark); w.scale.set(0.125, 0.125, 0.095); w.position.set(sx * 0.31, 0.14, sz * 0.16); w.rotation.y = Math.PI / 2; grp.add(w); wheels.push(w);
    b13Mesh(grp, cyl, hubMat, 0.045, 0.08, 0.045, sx * 0.31, 0.14, sz * 0.16, 0, 0, Math.PI / 2); }
  b13Mesh(grp, sph, yellow, 0.22, 0.13, 0.08, 0, 0.4, 0.47);
  b13Mesh(grp, box, dark, 0.18, 0.09, 0.04, 0, 0.41, 0.53);
  const eye = b13Mesh(grp, sph, eyeMat, 0.05, 0.055, 0.035, 0, 0.42, 0.56);
  const eyeGlow = b13Spr(null, grp, "light1", 0xff4a32, 0.88, 0.34, 0, 0.42, 0.58);
  b13Mesh(grp, box, steel, 0.18, 0.13, 0.2, 0, 0.29, 0.49);
  b13Mesh(grp, cyl, steel, 0.052, 0.55, 0.052, 0, 0.29, 0.68, Math.PI / 2, 0, 0);
  b13Mesh(grp, cyl, dark, 0.075, 0.13, 0.075, 0, 0.29, 0.95, Math.PI / 2, 0, 0);
  b13Mesh(grp, cyl, hubMat, 0.038, 0.06, 0.038, 0, 0.29, 1.02, Math.PI / 2, 0, 0);
  for (let sx = -1; sx <= 1; sx += 2) { b13Mesh(grp, sph, dark, 0.1, 0.09, 0.13, sx * 0.14, 0.37, 0.31); b13Mesh(grp, b13Cone(), hubMat, 0.06, 0.18, 0.06, sx * 0.18, 0.66, -0.13); b13Mesh(grp, cyl, orange, 0.045, 0.14, 0.045, sx * 0.2, 0.28, -0.34, Math.PI / 2, 0, 0); }
  b13Mesh(grp, box, yellow, 0.1, 0.08, 0.02, 0.2, 0.44, 0.3);
  const topGlow = b13Spr(null, grp, "magic5", 0xffc85a, 0.34, 0.55, 0, 0.42, 0.1);
  const vp = dfxLayer(fx, "vapor2", "norm", "bill", 44, true), tw = dfxLayer(fx, "twirl1", "add", "bill", 26, true), gl = dfxLayer(fx, "magic5", "add", "bill", 16, true);
  fx.doneFns = [function () { try { eyeMat.dispose(); } catch (e) {} }];
  fx._ne = 0;
  fx.tick = function (dt, age) { const p = grp.position;
    eyeGlow.material.opacity = 0.8 + 0.2 * Math.sin(age * 9); eyeGlow.scale.setScalar(0.3 + 0.06 * Math.sin(age * 9)); topGlow.material.opacity = 0.26 + 0.06 * Math.sin(age * 5);
    for (let i = 0; i < wheels.length; i++) wheels[i].rotation.x += dt * 6;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.065; const a = age * 13, gy = b13Ground(p.x, p.z, p.y);
      b13E(vp, p.x + (dfxRnd(a) - 0.5) * 0.35, gy + 0.12, p.z - 0.35 + (dfxRnd(a + 3) - 0.5) * 0.25, (dfxRnd(a + 5) - 0.5) * 0.3, 0.25, -0.4 - dfxRnd(a + 7) * 0.4, 0.55, 0.32, 0.8, 0.45, 0.44, 0.42, 0.34, { rot: dfxRnd(a + 9) * 6.3, rspd: 0.9, fo: 0.6, shrink: 0.35 });
      if (Math.floor(age * 20) % 2 === 0) b13E(tw, p.x + (dfxRnd(a + 11) - 0.5) * 0.3, gy + 0.52, p.z + (dfxRnd(a + 13) - 0.5) * 0.3, (dfxRnd(a + 15) - 0.5) * 0.4, 0.35, (dfxRnd(a + 17) - 0.5) * 0.4, 0.28, 0.16, 0.3, 1.0, 0.48, 0.24, 0.66, { rspd: 2.8, fo: 0.5, shrink: 0.4 });
      if (Math.floor(age * 16) % 3 === 0) b13E(gl, p.x, gy + 0.25, p.z, (dfxRnd(a + 19) - 0.5) * 0.25, 0.3, (dfxRnd(a + 21) - 0.5) * 0.25, 0.4, 0.18, 0.45, 1.0, 0.8, 0.36, 0.45, { rspd: 2.2, fo: 0.55, shrink: 0.3 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Blast Pack: chunky orange satchel with yellow straps, dark end caps, hazard strip, blinking red beacon and a warm pulsing glow.
function b13RazeBlastPack(p) { try {
  const fx = dfxNew(1e9, 0, 0, 0), grp = new THREE.Group(); grp.scale.setScalar(3.0); scene.add(grp); fx.objs.push(grp); fx.centerObj = grp;
  if (p) { p = dfxPP(p); grp.position.set(p.x, b13Ground(p.x, p.z, p.y) + 0.02, p.z); }
  const G = ifxGeos(), box = dfxGeom("bp13box", function () { return new THREE.BoxGeometry(1, 1, 1); }), sph = dfxGeom("bp13sph", function () { return new THREE.SphereGeometry(1, 14, 10); }), cyl = dfxGeom("bp13cyl", function () { return new THREE.CylinderGeometry(1, 1, 1, 12); }), tor = dfxGeom("bp13tor", function () { return new THREE.TorusGeometry(1, 0.22, 7, 18); });
  const dark = b13Mat(0x181c22, false, 0.98), orange = b13Mat(0xff7024, false, 0.98), orange2 = b13Mat(0xff923c, false, 0.98), yellow = b13Mat(0xffdc4a, false, 0.98), steel = b13Mat(0x8c98a4, false, 0.98), red = b13Own(0xff3226, true, 0.98);
  b13Mesh(grp, sph, dark, 0.22, 0.085, 0.22, 0, 0.08, 0);
  b13Mesh(grp, sph, orange, 0.22, 0.125, 0.2, 0, 0.16, 0);
  b13Mesh(grp, sph, orange2, 0.16, 0.09, 0.14, 0, 0.25, 0);
  b13Mesh(grp, box, yellow, 0.035, 0.24, 0.36, 0, 0.19, 0);
  b13Mesh(grp, box, yellow, 0.36, 0.07, 0.07, 0, 0.2, 0.17);
  b13Mesh(grp, box, yellow, 0.06, 0.24, 0.34, 0.14, 0.17, 0);
  b13Mesh(grp, box, dark, 0.09, 0.05, 0.02, -0.09, 0.18, 0.185);
  b13Mesh(grp, box, yellow, 0.09, 0.05, 0.021, 0.02, 0.18, 0.187);
  b13Mesh(grp, box, dark, 0.09, 0.05, 0.02, 0.13, 0.18, 0.185);
  for (let sx = -1; sx <= 1; sx += 2) { b13Mesh(grp, cyl, dark, 0.095, 0.07, 0.095, sx * 0.22, 0.17, 0, 0, 0, Math.PI / 2); b13Mesh(grp, cyl, steel, 0.045, 0.09, 0.045, sx * 0.25, 0.17, 0, 0, 0, Math.PI / 2);
    const st = new THREE.Mesh(tor, yellow); st.scale.setScalar(0.07); st.position.set(sx * 0.165, 0.34, 0); st.rotation.y = Math.PI / 2; grp.add(st); }
  b13Mesh(grp, cyl, steel, 0.022, 0.16, 0.022, 0.09, 0.34, -0.05);
  const beacon = b13Mesh(grp, sph, red, 0.075, 0.075, 0.075, 0, 0.34, 0.03);
  const bglow = b13Spr(null, grp, "light1", 0xff3428, 0.9, 0.28, 0, 0.36, 0.06);
  const wglow = b13Spr(null, grp, "magic5", 0xffb040, 0.4, 0.6, 0, 0.2, 0.08);
  const L = { sm: dfxLayer(fx, "vapor3", "norm", "bill", 20, true), gl: dfxLayer(fx, "magic5", "add", "bill", 18, true), sk: dfxLayer(fx, "spark4", "add", "bill", 12, true), gd: dfxLayer(fx, "magic5", "add", "ground", 6, true) };
  fx.doneFns = [function () { try { red.dispose(); } catch (e) {} }];
  fx._ne = 0;
  fx.tick = function (dt, age) { const p = grp.position, gy = b13Ground(p.x, p.z, p.y), blink = (age % 1.0) < 0.3 ? 1 : 0.06, pulse = blink * (0.7 + 0.3 * Math.sin(age * 22));
    bglow.material.opacity = 0.9 * pulse; bglow.scale.setScalar(0.24 + 0.1 * pulse); red.opacity = 0.98 * Math.max(0.1, blink); wglow.material.opacity = 0.3 + 0.12 * Math.sin(age * 4.2); wglow.scale.setScalar(0.55 + 0.08 * Math.sin(age * 4.2));
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.11; const a = age * 3;
      b13E(L.gl, p.x + Math.cos(a) * 0.22, gy + 0.1, p.z + Math.sin(a) * 0.22, -Math.sin(a) * 0.25, 0.35, Math.cos(a) * 0.25, 0.55, 0.22, 0.58, 1.0, 0.76, 0.32, 0.42, { rot: a, rspd: 2.0, fo: 0.6, shrink: 0.3 });
      if (Math.sin(age * 9) > 0.2) b13E(L.sk, p.x + (dfxRnd(a + 3) - 0.5) * 0.3, gy + 0.25, p.z + (dfxRnd(a + 5) - 0.5) * 0.3, (dfxRnd(a + 7) - 0.5) * 0.35, 0.55, (dfxRnd(a + 9) - 0.5) * 0.35, 0.6, 0.13, 0.035, 1.0, 0.82, 0.36, 0.8, { rspd: 3.0, fo: 0.55, shrink: 0.35 });
      if (Math.sin(age * 5) > 0.3) b13E(L.sm, p.x + (dfxRnd(a + 11) - 0.5) * 0.25, gy + 0.05, p.z + (dfxRnd(a + 13) - 0.5) * 0.25, 0, 0.18, 0, 0.75, 0.22, 0.5, 0.3, 0.28, 0.28, 0.24, { rspd: 1.2, fo: 0.65, shrink: 0.35 }); } };
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// ===== END B13 RAZE =====
/* ---- B13 LOOK PASS END ---- */
/* ---- B14 LOOK PASS BEGIN ---- */

// ===== BATCH 14 LOOK PASS: shared helpers + Phoenix E, Jett C, Neon, Waylay, Tejo, KAY/O Q, Vyse =====

// B14 shared helpers: compact geometry/material/sprite/lightning builders used by the batch 5 look pass.
function b14Geo(k, make) { return dfxGeom("b14_" + k, make); }
function b14Box() { return b14Geo("box", function () { return new THREE.BoxGeometry(1, 1, 1); }); }
function b14Cyl() { return b14Geo("cyl", function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 10); }); }
function b14Sph() { return b14Geo("sph", function () { return new THREE.SphereGeometry(1, 12, 8); }); }
function b14Cone() { return b14Geo("cone", function () { return new THREE.ConeGeometry(0.5, 1, 10); }); }
function b14Plane() { return b14Geo("plane", function () { return new THREE.PlaneGeometry(1, 1); }); }
function b14Grp(fx, x, y, z, parent) { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); (parent || scene).add(g); if (fx) fx.objs.push(g); return g; }
function b14Mat(fx, color, add, op) {
  const m = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: op == null ? 1 : op, depthWrite: !add && (op == null || op >= 0.95), blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
  if (fx) { (fx._b14m || (fx._b14m = [])).push(m); }
  return m;
}
function b14Spr(fx, parent, tex, color, op, s, x, y, z, add) {
  const mat = new THREE.SpriteMaterial({ map: dfxTexGet(tex).tex, color: color, transparent: true, opacity: op, depthWrite: false, blending: add === false ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false, toneMapped: false });
  if (fx) (fx._b14m || (fx._b14m = [])).push(mat);
  const sp = new THREE.Sprite(mat); sp.scale.set(s, s, 1); sp.position.set(x || 0, y || 0, z || 0); sp.raycast = function () {}; (parent || scene).add(sp); if (!parent && fx && fx.objs) fx.objs.push(sp); return sp; }
function b14Mesh(fx, parent, geo, mat, sx, sy, sz, x, y, z, rx, ry, rz) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x || 0, y || 0, z || 0); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); m.raycast = function () {}; (parent || scene).add(m); if (!parent && fx && fx.objs) fx.objs.push(m); return m; }
function b14Done(fx, geo) {
  const m = fx && fx._b14m;
  const fn = function () { try { if (m) for (let i = 0; i < m.length; i++) { try { m[i].dispose(); } catch (e) {} } if (geo) for (let i = 0; i < geo.length; i++) { try { geo[i].dispose(); } catch (e) {} } } catch (e) {} };
  if (fx) { fx.doneFns = (fx.doneFns || []).concat([fn]); }
}
// A jagged lightning polyline between two points: core (white) + fringe (colored) cylinders, optional branch forks.
function b14Bolt(fx, ax, ay, az, bx, by, bz, col, rad, segs, jag, forkCol) {
  const grp = b14Grp(fx, 0, 0, 0); const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz) || 0.001;
  const ux = dx / len, uy = dy / len, uz = dz / len; let px = -uz, py = 0, pz = ux; const pl = Math.hypot(px, pz) || 1; px /= pl; pz /= pl;
  const qx = uy * pz - uz * py, qy = uz * px - ux * pz, qz = ux * py - uy * px;
  const pts = []; const n = Math.max(2, segs || 7);
  for (let i = 0; i <= n; i++) { const t = i / n, j = (i === 0 || i === n) ? 0 : (dfxRnd(i * 7.3 + ax + az) - 0.5) * (jag == null ? 0.4 : jag) * Math.min(1, Math.sin(t * Math.PI) * 1.6); const k = (i === 0 || i === n) ? 0 : (dfxRnd(i * 11.7 + bx) - 0.5) * (jag == null ? 0.4 : jag) * Math.min(1, Math.sin(t * Math.PI) * 1.6); pts.push([ax + dx * t + px * j + qx * k, ay + dy * t + py * j + qy * k, az + dz * t + pz * j + qz * k]); }
  const cyl = b14Cyl(), yA = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const mc = b14Mat(fx, col, true, 0.9), mw = b14Mat(fx, 0xffffff, true, 0.95);
  function seg(a, b, r, mat) { const sx = b[0] - a[0], sy = b[1] - a[1], sz = b[2] - a[2], l = Math.hypot(sx, sy, sz) || 0.001; const m = new THREE.Mesh(cyl, mat); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); q.setFromUnitVectors(yA, new THREE.Vector3(sx / l, sy / l, sz / l)); m.quaternion.copy(q); m.scale.set(r, l, r); m.raycast = function () {}; grp.add(m); return m; }
  for (let i = 0; i < n; i++) { seg(pts[i], pts[i + 1], rad * 2.6, mc); seg(pts[i], pts[i + 1], rad, mw); }
  if (forkCol != null) {
    const mf = b14Mat(fx, forkCol, true, 0.9);
    for (let i = 1; i < n - 1; i += 2) { const a = pts[i], side = (i % 4 === 1 ? 1 : -1), fl = len * (0.1 + 0.06 * dfxRnd(i + 3)); const b = [a[0] + px * side * fl + ux * fl * 0.4, a[1] + py * side * fl + uy * fl * 0.4 + fl * 0.15, a[2] + pz * side * fl + uz * fl * 0.4]; seg(a, b, rad * 0.55, mf); }
  }
  return grp;
}
// Small ice/gold prismatic spark cards helper (radial burst in 3D from a point), pre-emitted on a static layer.
function b14Spray(layer, x, y, z, birth, n, spd, colA, colB, s0, s1, life, grav) {
  for (let i = 0; i < n; i++) { const th = dfxRnd(i * 3.7 + 1) * 6.283, cp = dfxRnd(i * 5.1 + 2) * 2 - 1, sn = Math.sqrt(Math.max(0, 1 - cp * cp)), v = spd * (0.45 + 0.55 * dfxRnd(i * 1.9 + 4)), c = i % 3 === 0 ? colA : colB; b13Card(layer, x, y, z, Math.cos(th) * sn * v, cp * v + 0.6, Math.sin(th) * sn * v, birth + dfxRnd(i * 2.3) * 0.06, life * (0.7 + 0.3 * dfxRnd(i + 6)), s0, s1, c[0], c[1], c[2], 0.9, { rot: th, rspd: 2.4, grav: grav || 1.2, fo: 0.5, shrink: 0.4, ax: 1, ay: 1 }); }
}

// Phoenix Curveball (E): white-hot core in an orange-amber flame orb with a bright curved ember/comet trail; the pop is a sharp orange-white flare burst.
function b14PhxCurveFlight(m) { try {
  if (!m || !m.position) return null; const p = m.position, fx = dfxNew(1.4, p.x, p.y, p.z), G = { sph: b14Sph(), cone: b14Cone() };
  const root = b14Grp(fx, p.x, p.y, p.z); fx.centerObj = root;
  const coreM = b14Mat(fx, 0xfff8e8, true, 1), shellM = b14Mat(fx, 0xff8a28, true, 0.7), shell2M = b14Mat(fx, 0xff4a12, true, 0.32), tailM = b14Mat(fx, 0xff9a34, true, 0.66), tail2M = b14Mat(fx, 0xff5014, true, 0.36);
  b14Mesh(fx, root, G.sph, coreM, 0.105, 0.105, 0.105, 0, 0, 0);
  b14Mesh(fx, root, G.sph, shellM, 0.185, 0.185, 0.185, 0, 0, 0);
  b14Mesh(fx, root, G.sph, shell2M, 0.26, 0.24, 0.26, 0, 0, 0);
  // comet flame tail streaming behind the orb (local -Z)
  const tail = b14Mesh(fx, root, G.cone, tailM, 0.36, 1.15, 0.36, 0, 0, -0.62, -Math.PI / 2, 0, 0); tail.rotation.x = -Math.PI / 2;
  const tail2 = b14Mesh(fx, root, G.cone, tail2M, 0.5, 0.86, 0.5, 0, 0, -0.48, -Math.PI / 2, 0, 0); tail2.rotation.x = -Math.PI / 2;
  const gl = b14Spr(fx, root, "magic5", 0xffa040, 0.68, 0.72, 0, 0, 0), st = b14Spr(fx, root, "star3", 0xffffe0, 0.8, 0.42, 0, 0, 0);
  const tr = dfxLayer(fx, "magic5", "add", "bill", 130, true), em = dfxLayer(fx, "spark4", "add", "bill", 100, true), sm = dfxLayer(fx, "vapor2", "norm", "bill", 50, true);
  fx._ne = 0; let lx = p.x, ly = p.y, lz = p.z;
  fx.tick = function (dt, age) { const q = m.position; if (q) { root.position.set(q.x, q.y, q.z); fx.cx = q.x; fx.cy = q.y; fx.cz = q.z; } const vx = q.x - lx, vy = q.y - ly, vz = q.z - lz; lx = q.x; ly = q.y; lz = q.z; const hv = Math.hypot(vx, vz); if (hv > 1e-4) root.rotation.y = Math.atan2(vx, vz);
    gl.scale.setScalar(0.72 + 0.08 * Math.sin(age * 16)); st.scale.setScalar(0.42 + 0.07 * Math.sin(age * 21)); const fl = 0.9 + 0.18 * Math.sin(age * 27); tail.scale.set(0.36 * fl, 1.15 + 0.2 * Math.sin(age * 23), 0.36 * fl); tail2.scale.set(0.5 * fl, 0.86, 0.5 * fl); tailM.opacity = 0.62 + 0.14 * Math.sin(age * 31);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.018; const s = dfxU.value, bx = q.x - vx * 0.7, by = q.y - vy * 0.7, bz = q.z - vz * 0.7;
      b13E(tr, bx + (dfxRnd(age * 31) - 0.5) * 0.1, by + (dfxRnd(age * 37) - 0.5) * 0.1, bz + (dfxRnd(age * 41) - 0.5) * 0.1, -vx * 0.35 + (dfxRnd(age * 17) - 0.5) * 0.25, 0.1, -vz * 0.35 + (dfxRnd(age * 19) - 0.5) * 0.25, 0.3, 0.4, 0.08, 1.0, 0.58 + dfxRnd(age * 7) * 0.2, 0.14, 0.78, { rot: dfxRnd(age * 23) * 6.3, rspd: 1.8, fo: 0.4, shrink: 0.5 });
      b13E(em, bx, by, bz, -vx * 0.1 + (dfxRnd(age * 43) - 0.5) * 1.4, 0.4 + dfxRnd(age * 47) * 0.9, -vz * 0.1 + (dfxRnd(age * 53) - 0.5) * 1.4, 0.34, 0.12, 0.035, 1.0, 0.66, 0.18, 0.9, { rspd: 3.6, grav: 1.8, fo: 0.4, shrink: 0.4 });
      if (Math.sin(age * 30) > 0.2) b13E(sm, bx, by, bz, -vx * 0.15, 0.18, -vz * 0.15, 0.34, 0.26, 0.55, 0.58, 0.22, 0.06, 0.3, { rot: dfxRnd(age * 29) * 6.3, rspd: 0.8, fo: 0.55, shrink: 0.35 });
    } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function b14PhxCurvePop(p) { try {
  p = dfxPP(p); const T0 = dfxU.value, fx = dfxNew(0.72, p.x, p.y, p.z), G = { sph: b14Sph() };
  const root = b14Grp(fx, p.x, p.y, p.z); fx.centerObj = root;
  const core = b14Spr(fx, root, "star3", 0xfffff0, 1, 0.35, 0, 0, 0), flare = b14Spr(fx, root, "flare1", 0xffc070, 0.95, 0.5, 0, 0, 0), halo = b14Spr(fx, root, "magic5", 0xff6414, 0.55, 0.85, 0, 0, 0);
  const cm = b14Mat(fx, 0xfff4dc, true, 0.95); const c = b14Mesh(fx, root, G.sph, cm, 0.14, 0.14, 0.14, 0, 0, 0);
  const L = {}; for (const [k, t, b, m] of [["fl", "flare1", "add", 30], ["mg", "magic5", "add", 54], ["st", "star3", "add", 44], ["sp", "spark4", "add", 60], ["sm", "vapor2", "norm", 26]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 32; i++) { const a = dfxRnd(i * 2.7 + 1) * 6.283, e = (dfxRnd(i * 3.3 + 4) - 0.5) * 2.4, v = 3.4 + dfxRnd(i * 1.7 + 6) * 5.8, ce = Math.cos(e), sx = Math.cos(a) * ce, sy = Math.sin(e), sz = Math.sin(a) * ce; b13Card(L.mg, p.x + sx * 0.1, p.y + sy * 0.1, p.z + sz * 0.1, sx * v, sy * v, sz * v, T0 + 0.01, 0.44 + dfxRnd(i) * 0.16, 0.38, 0.06, 1.0, i % 2 ? 0.86 : 0.56, i % 2 ? 0.4 : 0.16, 0.95, { rot: a, rspd: 2.0, fo: 0.45, shrink: 0.55, ax: 1, ay: 1 }); }
  for (let i = 0; i < 24; i++) { const a = i * 0.2618 + 0.2, e = (dfxRnd(i * 4.1 + 2) - 0.5) * 1.5, v = 7.5 + dfxRnd(i + 3) * 7.0, ce = Math.cos(e), sx = Math.cos(a) * ce, sy = Math.sin(e), sz = Math.sin(a) * ce; b13Card(L.fl, p.x, p.y, p.z, sx * v, sy * v, sz * v, T0 + 0.005, 0.3, 0.34, 0.04, 1.0, 0.88, 0.55, 1.0, { rot: a, rspd: 0.8, fo: 0.35, shrink: 0.6, ax: 0.4, ay: 3.0 }); }
  b14Spray(L.sp, p.x, p.y, p.z, T0 + 0.01, 36, 11.0, [1.0, 0.62, 0.18], [1.0, 0.92, 0.65], 0.3, 0.05, 0.7, 2.2);
  for (let i = 0; i < 12; i++) { const a = dfxRnd(i * 2.1 + 5) * 6.283, rr = 0.35 + dfxRnd(i + 2) * 0.8; b13Card(L.sm, p.x + Math.cos(a) * rr, p.y + (dfxRnd(i * 3.7) - 0.5) * 0.8, p.z + Math.sin(a) * rr, Math.cos(a) * 0.9, 0.4, Math.sin(a) * 0.9, T0 + 0.02 + i * 0.005, 0.46, 0.7, 1.5, 0.9, 0.56, 0.3, 0.42, { rot: a, rspd: 1.2, fo: 0.5, shrink: 0.4 }); }
  b13Card(L.mg, p.x, p.y, p.z, 0, 0, 0, T0, 0.25, 1.4, 2.8, 1.0, 0.72, 0.32, 0.9, { rot: 0, rspd: 0.6, fo: 0.3, shrink: 0.2, ax: 1, ay: 1 });
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.24), o = Math.max(0, 1 - age / 0.6); core.scale.setScalar(0.35 + k * 2.0); core.material.opacity = Math.max(0, 1 - age / 0.35); flare.scale.setScalar(0.5 + k * 2.6); flare.material.opacity = 0.95 * Math.max(0, 1 - age / 0.42); halo.scale.setScalar(0.85 + k * 3.0); halo.material.opacity = 0.55 * Math.max(0, 1 - age / 0.5); c.scale.setScalar(0.14 + k * 0.8); cm.opacity = Math.max(0, 1 - age / 0.28); root.visible = o > 0.01; };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Jett Cloudburst (C): dense off-white / light-grey billowing cloud with cool blue-grey shadows and curling wisps; instant pop at expiry.
function b14JettCloud(x, y, z, dur) { try {
  const ttl = Math.max(1.2, dur || 2.5), R = 3.35, T0 = dfxU.value, gy = dfxGY(x, z, y - R * 0.9), cy = Math.max(gy + R * 0.86, y || gy + R * 0.86), fx = dfxNew(ttl, x, cy, z);
  const root = b14Grp(fx, x, cy, z); fx.centerObj = root;
  const sm = dfxLayer(fx, "smoke", "norm", "bill", 170, true), v1 = dfxLayer(fx, "vapor1", "norm", "bill", 110, true), v2 = dfxLayer(fx, "vapor2", "norm", "bill", 100, true);
  // dense opaque-ish off-white core so the sky does not show through the middle
  const coreM = b14Mat(fx, 0xe8edf3, false, 0.6); coreM.depthWrite = false; const core = b14Mesh(fx, root, b14Sph(), coreM, R * 0.68, R * 0.6, R * 0.68, 0, 0, 0); core.renderOrder = 1;
  const core2M = b14Mat(fx, 0xf4f6f9, false, 0.4); core2M.depthWrite = false; const core2 = b14Mesh(fx, root, b14Sph(), core2M, R * 0.5, R * 0.44, R * 0.5, 0, 0.05, 0);
  // full lumpy body: dense overlapping off-white puffs, cool blue-grey underside, soft curling rim wisps
  for (let i = 0; i < 92; i++) {
    const yy = 1 - (2 * (i + 0.5)) / 92, a = i * 2.399963 + 0.4, rr = Math.sqrt(Math.max(0.01, 1 - yy * yy)), rad = R * (0.32 + 0.52 * Math.sqrt(dfxRnd(i * 2.7 + 3)));
    const py = cy + yy * R * 0.7, px = x + Math.cos(a) * rr * rad, pz = z + Math.sin(a) * rr * rad, sh = 0.66 + 0.34 * Math.max(0, yy * 0.5 + 0.5);
    const L = i % 3 === 0 ? sm : (i % 3 === 1 ? v1 : v2), sz = R * (0.54 + 0.26 * dfxRnd(i * 1.9 + 5));
    b13Card(L, px, py, pz, Math.cos(a) * 0.06, 0.04, Math.sin(a) * 0.06, T0 + i * 0.0015, ttl * 0.97, sz, sz * 1.2, 0.9 * sh, 0.93 * sh, 0.96 * sh, 0.72, { rot: dfxRnd(i * 5.3) * 6.3, rspd: (dfxRnd(i * 7.1) - 0.5) * 0.08, fo: 0.94, shrink: 0.02, ax: 1, ay: 1 });
  }
  for (let i = 0; i < 34; i++) { const a = dfxRnd(i * 2.3 + 8) * 6.283, rr = R * (0.58 + 0.3 * dfxRnd(i * 1.7 + 4)), py = cy - R * 0.3 + dfxRnd(i * 3.1 + 6) * R * 0.62; b13Card(i % 2 ? sm : v2, x + Math.cos(a) * rr, py, z + Math.sin(a) * rr, Math.cos(a) * 0.05, -0.03, Math.sin(a) * 0.05, T0 + 0.02 + i * 0.002, ttl * 0.96, R * 0.56, R * 0.78, 0.72, 0.78, 0.86, 0.56, { rot: a, rspd: 0.08, fo: 0.94, shrink: 0.02 }); }
  for (let i = 0; i < 22; i++) { const a = i * 0.2856 + 0.2, yy = (dfxRnd(i * 2.7 + 3) - 0.5) * 1.1, rr = R * (0.86 + 0.08 * dfxRnd(i + 4)); b13Card(i % 2 ? v1 : v2, x + Math.cos(a) * rr, cy + yy * R * 0.6, z + Math.sin(a) * rr, Math.cos(a) * 0.35, 0.12, Math.sin(a) * 0.35, T0 + 0.03 + i * 0.002, ttl * 0.9, R * 0.44, R * 0.72, 0.8, 0.85, 0.9, 0.44, { rot: a, rspd: 0.35, fo: 0.92, shrink: 0.06 }); }
  const gl = b14Spr(fx, root, "magic5", 0xdfeeff, 0.14, R * 1.5, 0, 0, 0), gl2 = b14Spr(fx, root, "light1", 0xb8ccf0, 0.18, R * 2.2, 0, 0, 0);
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.32), g = 0.55 + 0.45 * (1 - Math.pow(1 - k, 3)); root.scale.setScalar(g); gl.material.opacity = 0.14 * g; gl2.material.opacity = 0.18 * g; root.visible = age < ttl - 0.02; };
  const pl = dfxLayer(fx, "vapor2", "norm", "bill", 24, false);
  for (let i = 0; i < 20; i++) { const a = i * 0.314 + 0.3; b13Card(pl, x + Math.cos(a) * 0.5, cy + Math.sin(i * 1.7) * 0.4, z + Math.sin(a) * 0.5, Math.cos(a) * 2.8, 0.6 + dfxRnd(i + 2) * 1.6, Math.sin(a) * 2.8, T0 + 0.01, 0.44, 1.1, 2.8, 0.86, 0.9, 0.96, 0.34, { rot: a, rspd: 0.3, fo: 0.9, shrink: 0.2 }); }
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
function b14JettCloudBody(x, y, z, dur) { try {
  const m = jM(smokeGeo, xCbM()); m.position.set(x, y, z); scene.add(m); m.visible = false; m.userData.kids = [];
  J.smokes.push({ m, p: m.position, t: dur, r: xSmk(m, XSMR.Jett), dep: XCB.dep, cb: 1, fo: 0.15 });
  b14JettCloud(x, y, z, dur); try { SFX.ab("cbPop", m.position); } catch (e) {}
  return m; } catch (e) { dfxErr(e); return null; } }
function b14JettProj() { try {
  const fx = dfxNew(1e9, 0, 0, 0), root = b14Grp(fx, 0, 0, 0); fx.objs[0] = root; fx.centerObj = root;
  const coreM = b14Mat(fx, 0xf6fbff, false, 1), shellM = b14Mat(fx, 0xbfe4ff, true, 0.2);
  b14Mesh(fx, root, b14Sph(), coreM, 0.11, 0.11, 0.11, 0, 0, 0);
  b14Mesh(fx, root, b14Sph(), shellM, 0.23, 0.23, 0.23, 0, 0, 0);
  const sp = b14Spr(fx, root, "magic5", 0xbfe6ff, 0.55, 0.75, 0, 0, 0), st = b14Spr(fx, root, "star3", 0xf2fbff, 0.7, 0.42, 0, 0, 0);
  const wl = dfxLayer(fx, "vapor1", "norm", "bill", 40, true); fx._ne = 0;
  fx.tick = function (dt, age) { root.rotation.y += dt * 6; const s = dfxU.value, p = root.position; fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.035; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 9 + i * 3.1) * 6.3; b13E(wl, p.x + Math.cos(a) * 0.12, p.y + (dfxRnd(age * 7 + i) - 0.5) * 0.12, p.z + Math.sin(a) * 0.12, -Math.cos(a) * 0.5, 0.06, -Math.sin(a) * 0.5, 0.34, 0.26, 0.8, 0.9, 0.94, 1.0, 0.5, { rot: a, rspd: 1.2, fo: 0.55, shrink: 0.4 }); } } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Neon Fast Lane (C): two tall translucent curtains of crackling blue static with white-hot filaments, rising from her and sliding forward; no solid slabs, no flat ring.
var B14_FL_FS = "uniform float uT;uniform float uFade;uniform float uSeed;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float x=vUv.x,y=vUv.y;float y2=y*5.0+uT*2.0;float streak=n(vec2(x*58.0+uSeed*7.0,y2*0.55));float vstr=pow(0.5+0.5*sin(x*92.0+sin(y*13.0+uT*4.0+uSeed)*2.4),7.0);float fine=pow(max(0.0,1.0-abs(fract(x*11.0+sin(y*6.0+uT*2.4+uSeed)*0.2)-0.5)*2.0),16.0);float bolt=pow(max(0.0,1.0-abs(fract(x*5.0+n(vec2(x*3.0,uT*0.8+uSeed))*0.35+uT*0.12)-0.5)*2.0),30.0);float zig=pow(max(0.0,1.0-abs(sin(y*22.0+sin(x*17.0+uT*5.0)*1.8+uSeed))),26.0);vec3 blue=vec3(0.04,0.30,0.98),cyan=vec3(0.26,0.74,1.0),hot=vec3(0.86,0.97,1.0);float body=0.3+0.36*streak;vec3 col=mix(blue,cyan,clamp(streak*0.95,0.0,1.0));col=mix(col,hot,clamp(vstr*0.75+bolt*0.35+fine*0.25+zig*0.12,0.0,1.0));float edge=smoothstep(0.0,0.025,x)*(1.0-smoothstep(0.975,1.0,x));float ends=smoothstep(0.0,0.07,y)*(1.0-smoothstep(0.84,1.0,y));float a=(body*0.42+vstr*0.38+bolt*0.22+fine*0.2+zig*0.08)*edge*ends*uFade;if(a<0.01)discard;gl_FragColor=vec4(col,clamp(a,0.0,0.72));}";
function b14NeonFastLane(o, yaw, seconds) { try {
  const origin = dfxPP(o), yw = yaw || 0, ttl = Math.max(1.0, seconds || 4.0), LEN = 30, back = 1.2, H = 4.2, T0 = dfxU.value;
  const dx = -Math.sin(yw), dz = -Math.cos(yw), rx = Math.cos(yw), rz = -Math.sin(yw), gy = dfxGY(origin.x, origin.z, origin.y), baseY = Number.isFinite(origin.y) ? Math.min(origin.y, gy + 0.5) : gy;
  const root = b14Grp(null, origin.x, baseY, origin.z); root.rotation.y = yw + Math.PI / 2;
  const fx = dfxNew(ttl, origin.x + dx * LEN * 0.45, baseY + H * 0.5, origin.z + dz * LEN * 0.45); fx.objs.push(root); fx.centerObj = root;
  const geos = [], mats = [], fade = { value: 0 };
  for (let side = 0; side < 2; side++) {
    const pg = new THREE.PlaneGeometry(LEN, H, 22, 2); pg.translate(LEN * 0.5 - back, H * 0.5, side ? 1.75 : -1.75); geos.push(pg);
    const mat = new THREE.ShaderMaterial({ uniforms: { uT: dfxU, uFade: fade, uSeed: { value: side ? 2.17 : 0.43 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}", fragmentShader: B14_FL_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending }); mats.push(mat);
    const m = new THREE.Mesh(pg, mat); m.renderOrder = 3; m.raycast = function () {}; root.add(m);
  }
  const ar = dfxLayer(fx, "arc1", "add", "bill", 120, false), sp = dfxLayer(fx, "spark4", "add", "bill", 70, false), st = dfxLayer(fx, "star3", "add", "bill", 30, false);
  for (let i = 0; i < 20; i++) { const sg = i % 2 ? 1 : -1, u = dfxRnd(i * 2.7 + 3), f = (u - 0.02) * LEN, x = origin.x + dx * f + rx * sg * 1.72, z = origin.z + dz * f + rz * sg * 1.72, y = gy + 0.15 + dfxRnd(i * 3.1 + 5) * H * 0.85;
    b13Card(i % 3 === 0 ? ar : sp, x, y, z, sg * rx * (0.3 + dfxRnd(i + 7) * 0.4), 0.4 + dfxRnd(i + 9) * 0.8, sg * rz * (0.3 + dfxRnd(i + 7) * 0.4), T0 + 0.03 + u * 0.25, 0.36 + dfxRnd(i + 4) * 0.22, i % 3 === 0 ? 0.3 : 0.12, i % 3 === 0 ? 0.62 : 0.04, 0.36, 0.78, 1.0, 0.75, { rot: dfxRnd(i * 5) * 6.3, rspd: 2.2, fo: 0.4, shrink: 0.4, ax: 1, ay: i % 3 === 0 ? 1.7 : 1 }); }
  for (let i = 0; i < 8; i++) { const sg = i % 2 ? 1 : -1, f = 0.4 + dfxRnd(i * 3.3 + 7) * 6, x = origin.x + dx * f + rx * sg * 1.75, z = origin.z + dz * f + rz * sg * 1.75; b13Card(st, x, gy + 0.35 + dfxRnd(i + 2) * 1.6, z, 0, 0.2, 0, T0 + 0.02 + i * 0.01, 0.3, 0.34, 0.86, 0.62, 0.88, 1.0, 0.6, { rot: 0, rspd: 1.2, fo: 0.35, shrink: 0.35 }); }
  const slide = 4.5;
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.5), e = 1 - Math.pow(1 - k, 3), die = Math.max(0, Math.min(1, (ttl - age) / 0.55)); fade.value = Math.min(1, age / 0.1) * die; root.position.set(origin.x + dx * slide * (1 - e), baseY, origin.z + dz * slide * (1 - e)); };
  fx.doneFns = [function () { try { for (let i = 0; i < mats.length; i++) mats[i].dispose(); for (let i = 0; i < geos.length; i++) geos[i].dispose(); } catch (e) {} }];
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Neon Relay Bolt (Q): compact blue-white ball of lightning with jagged arcs; lands in a crackling blue-white concussive electric field (volumetric, no flat disc).
function b14NeonRelayBolt(o, p, opts) { try {
  opts = opts || {}; const from = dfxPP(o), to = dfxPP(p), R = opts.radius || 4.6, hits = (Array.isArray(opts.hits) && opts.hits.length ? opts.hits : [{ p: to, g: to, t: opts.flyT || 0.3 }]).map(function (h) { const hp = dfxPP(h.p || to), hg = dfxPP(h.g || h.p || to); return { px: hp.x, py: hp.y, pz: hp.z, gx: hg.x, gy: hg.y, gz: hg.z, t: +h.t || 0 }; });
  const wind = Array.isArray(opts.hits) && opts.hits.length ? (opts.wind != null ? +opts.wind : 0.35) : 0, flyT = hits[hits.length - 1].t || 0.3, T0 = dfxU.value, TTL = flyT + wind + 1.9;
  const fx = dfxNew(TTL, to.x, (to.y || 0) + 1.0, to.z), G = { sph: b14Sph(), cyl: b14Cyl() };
  const orb = b14Grp(fx, from.x, from.y, from.z); const core = b14Mesh(fx, orb, G.sph, b14Mat(fx, 0xf2fdff, true, 1), 0.095, 0.095, 0.095, 0, 0, 0), sh = b14Mesh(fx, orb, G.sph, b14Mat(fx, 0x49b8ff, true, 0.75), 0.19, 0.19, 0.19, 0, 0, 0);
  const osp = b14Spr(fx, orb, "flare1", 0x8fe4ff, 0.85, 0.7, 0, 0, 0), ost = b14Spr(fx, orb, "star3", 0xf2fdff, 0.85, 0.44, 0, 0, 0);
  const trl = dfxLayer(fx, "magic5", "add", "bill", 70, true), arl = dfxLayer(fx, "arc1", "add", "bill", 60, true), arc = dfxLayer(fx, "arc3", "add", "bill", 56, true), sp = dfxLayer(fx, "spark4", "add", "bill", 70, false), vsp = dfxLayer(fx, "vs_spark", "add", "bill", 40, false);
  for (let zi = 0; zi < hits.length; zi++) {
    const h = hits[zi], gy = h.gy + 0.05, gx = h.gx, gz = h.gz, bt = T0 + h.t + wind;
    const waveM = b14Mat(fx, 0x5cc8ff, true, 0.0), waveM2 = b14Mat(fx, 0xe6fbff, true, 0.0), wg = b14Geo("relayWave", function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 36, 2, true); });
    const w1 = b14Mesh(fx, null, wg, waveM, 1, 0.7, 1, gx, gy + 0.35, gz), w2 = b14Mesh(fx, null, wg, waveM2, 0.8, 0.5, 0.8, gx, gy + 0.3, gz); w1.visible = false; w2.visible = false;
    for (let i = 0; i < 78; i++) { const a = dfxRnd(i * 2.7 + zi * 5 + 1) * 6.283, rr = R * 0.5 * Math.pow(dfxRnd(i * 3.1 + 4), 0.75), hh = 0.06 + dfxRnd(i * 1.7 + 6) * 2.0, v = 1.6 + dfxRnd(i + 3) * 3.0;
      b13Card(i % 4 === 0 ? arc : (i % 4 === 1 ? arl : sp), gx + Math.cos(a) * rr, gy + hh, gz + Math.sin(a) * rr, Math.cos(a) * v * 0.65, 1.4 + dfxRnd(i + 8) * 2.6, Math.sin(a) * v * 0.65, bt - 0.04 + dfxRnd(i * 2.3) * 0.12, 0.5 + dfxRnd(i * 1.9) * 0.4, i % 4 === 2 ? 0.16 : (i % 4 === 3 ? 0.5 : 0.34), i % 4 === 2 ? 0.05 : (i % 4 === 3 ? 1.25 : 0.9), i % 4 === 3 ? 1.0 : 0.5, i % 4 === 3 ? 0.94 : 0.82, 1.0, 0.92, { rot: a, rspd: 2.8, grav: 1.2, fo: 0.45, shrink: 0.45, ax: 1, ay: i % 4 === 3 ? 1 : (i % 4 === 0 ? 2.0 : 1.5) }); }
    b14Spray(vsp, gx, gy + 0.3, gz, bt, 26, 8.5, [0.72, 0.92, 1.0], [1.0, 0.98, 0.72], 0.32, 0.06, 0.6, 1.8);
    b13Card(arc, gx, gy + 0.9, gz, 0, 0.2, 0, bt, 0.28, 0.7, 2.6, 0.5, 0.84, 1.0, 0.9, { rot: 0.4, rspd: 1.2, fo: 0.3, shrink: 0.5, ax: 1, ay: 1.4 });
    b13Card(sp, gx, gy + 0.7, gz, 0, 0.2, 0, bt + 0.01, 0.26, 0.5, 1.9, 0.95, 0.99, 1.0, 0.9, { rot: 1.1, rspd: 1.6, fo: 0.3, shrink: 0.5 });
    h._w1 = w1; h._w2 = w2; h._w1m = waveM; h._w2m = waveM2; h._bt = bt;
  }
  fx._nt = 0;
  fx.tick = function (dt, age) {
    if (age < flyT) { const k = Math.min(1, age / Math.max(0.01, flyT)), x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k + Math.sin(k * 3.14159) * 0.5, z = from.z + (to.z - from.z) * k; orb.position.set(x, y, z); orb.rotation.y += dt * 14; orb.visible = true;
      fx._nt -= dt; if (fx._nt <= 0) { fx._nt = 0.024; const s = dfxU.value; for (let k2 = 0; k2 < 2; k2++) { b13E(k2 ? arl : trl, x + (dfxRnd(age * 31 + k2) - 0.5) * 0.16, y + (dfxRnd(age * 37 + k2) - 0.5) * 0.16, z + (dfxRnd(age * 41 + k2) - 0.5) * 0.16, (dfxRnd(age * 17 + k2) - 0.5) * 0.6, 0.2, (dfxRnd(age * 19 + k2) - 0.5) * 0.6, 0.34, 0.28, 0.8, k2 ? 0.45 : 0.34, k2 ? 0.8 : 0.68, 1.0, 0.8, { rot: dfxRnd(age * 23) * 6.3, rspd: 2.4, fo: 0.45, shrink: 0.45 }); }
        b13E(sp, x, y, z, (dfxRnd(age * 43) - 0.5) * 2.0, 0.6 + dfxRnd(age * 47) * 1.2, (dfxRnd(age * 53) - 0.5) * 2.0, 0.28, 0.12, 0.04, 0.9, 0.98, 0.76, 0.9, { rspd: 4.0, grav: 4, fo: 0.4, shrink: 0.4 }); } }
    else orb.visible = false;
    for (let zi = 0; zi < hits.length; zi++) { const h = hits[zi], t = age - (h.t); if (t < 0) continue; const pp = wind > 0 ? Math.max(0, Math.min(1, (t - wind) / 0.55)) : Math.min(1, t / 0.55), show = t >= wind && pp < 1;
      h._w1.visible = show; h._w2.visible = show; if (show) { const rr = 0.6 + R * 1.05 * (1 - Math.pow(1 - pp, 2)); h._w1.scale.set(rr, 0.42 + 0.45 * (1 - pp), rr); h._w2.scale.set(rr * 0.78, 0.3 + 0.3 * (1 - pp), rr * 0.78); h._w1m.opacity = 0.24 * (1 - pp); h._w2m.opacity = 0.36 * (1 - pp); }
      if (zi === 0 && t < wind) { const pr = t / Math.max(0.05, wind); h._w1.visible = true; h._w2.visible = true; h._w1.scale.set(0.5 + pr * 1.2, 0.32, 0.5 + pr * 1.2); h._w2.scale.set(0.4 + pr * 0.9, 0.26, 0.4 + pr * 0.9); h._w1m.opacity = 0.2 * pr; h._w2m.opacity = 0.32 * pr; }
    }
  };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Neon High Gear (E): full-body electric blue glow and arcs at hands, arms and feet with bright blue static sparks / footprints; no shield-like aura or flat ground ring.
function b14NeonHighGear(getPos, opts) { try {
  const fp = !!(opts && opts.fp), fx = dfxNew(1e9, 0, 0, 0), root = b14Grp(fx, 0, 0, 0); fx.centerObj = root;
  const ar = dfxLayer(fx, "arc1", "add", "bill", 90, true), sp = dfxLayer(fx, "spark4", "add", "bill", 60, true), ar3 = dfxLayer(fx, "arc3", "add", "bill", 44, true), st = dfxLayer(fx, "star3", "add", "bill", 24, true), fpL = dfxLayer(fx, "magic5", "add", "bill", 60, true);
  const hgL = b14Spr(fx, root, "magic5", 0x58c8ff, 0.42, 0.95, 0, 0, 0), hgR = b14Spr(fx, root, "magic5", 0x58c8ff, 0.42, 0.95, 0, 0, 0), hgC = b14Spr(fx, root, "magic5", 0x8fe0ff, 0.3, 1.5, 0, 0, 0);
  fx._ne = 0; let lastFoot = -1, side = 1;
  const cr = { x: 0, y: 0, z: 0 }, fw = { x: 0, y: 0, z: -1 }, rt = { x: 1, y: 0, z: 0 }, up = { x: 0, y: 1, z: 0 }, tmpM = new THREE.Matrix4();
  function camBasis() { if (typeof camera === "undefined" || !camera) return false; try { tmpM.copy(camera.matrixWorld); const e = tmpM.elements; rt.x = e[0]; rt.y = e[1]; rt.z = e[2]; up.x = e[4]; up.y = e[5]; up.z = e[6]; fw.x = -e[8]; fw.y = -e[9]; fw.z = -e[10]; cr.x = camera.position.x; cr.y = camera.position.y; cr.z = camera.position.z; return true; } catch (e) { return false; } }
  fx.tick = function (dt, age) { let p = null; try { p = typeof getPos === "function" ? getPos() : getPos; } catch (e) {} if (!p) p = root.position; const px = p.x || 0, py = p.y || 0, pz = p.z || 0, gy = dfxGY(px, pz, py), s = dfxU.value; fx.cx = px; fx.cz = pz;
    const hasCam = fp && camBasis();
    // blue static at the feet and trailing blue footprints on the floor
    if (hasCam) { const hxL = cr.x + fw.x * 0.66 - rt.x * 0.36 - up.x * 0.27, hyL = cr.y + fw.y * 0.66 - rt.y * 0.36 - up.y * 0.27, hzL = cr.z + fw.z * 0.66 - rt.z * 0.36 - up.z * 0.27, hxR = cr.x + fw.x * 0.66 + rt.x * 0.36 - up.x * 0.27, hyR = cr.y + fw.y * 0.66 + rt.y * 0.36 - up.y * 0.27, hzR = cr.z + fw.z * 0.66 + rt.z * 0.36 - up.z * 0.27, pw = 0.85 + 0.15 * Math.sin(age * 9);
      hgL.position.set(hxL, hyL, hzL); hgR.position.set(hxR, hyR, hzR); hgC.position.set(cr.x + fw.x * 1.1, cr.y + fw.y * 1.1 - up.y * 0.45, cr.z + fw.z * 1.1 - up.z * 0.45); hgL.scale.setScalar(0.95 * pw); hgR.scale.setScalar(0.95 * pw); hgC.scale.setScalar(1.5 * pw); hgL.material.opacity = 0.42; hgR.material.opacity = 0.42; hgC.material.opacity = 0.26;
      const fx0 = cr.x + fw.x * 1.0, fy0 = cr.y - 0.95, fz0 = cr.z + fw.z * 1.0; if (Math.sin(age * 20) > 0.35) b13E(ar, fx0 - rt.x * 0.22, fy0, fz0 - rt.z * 0.22, rt.x * 0.15, 0.2, rt.z * 0.15, 0.18, 0.14, 0.28, 0.3, 0.82, 1.0, 0.75, { rot: age * 5, rspd: 2.8, fo: 0.4, shrink: 0.4, ax: 1, ay: 1.6 }); if (Math.sin(age * 20 + 2) > 0.35) b13E(ar, fx0 + rt.x * 0.22, fy0, fz0 + rt.z * 0.22, -rt.x * 0.15, 0.2, -rt.z * 0.15, 0.18, 0.14, 0.28, 0.3, 0.82, 1.0, 0.75, { rot: age * 5 + 1, rspd: 2.8, fo: 0.4, shrink: 0.4, ax: 1, ay: 1.6 }); }
    else { hgL.material.opacity = 0; hgR.material.opacity = 0; hgC.material.opacity = 0; }
    if (Math.floor(age * 7) !== lastFoot) { lastFoot = Math.floor(age * 7); side = -side; const tx = px + rt.x * 0.22 * side, tz = pz + rt.z * 0.22 * side; b13E(fpL, tx, gy + 0.03, tz, 0, 0, 0, 0.5, 0.28, 0.42, 0.45, 0.86, 1.0, 0.85, { rot: age * 3, rspd: 0.6, fo: 0.6, shrink: 0.35, ax: 0.8, ay: 1.4 }); }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.055;
      for (let k = 0; k < 2; k++) { const sd = k ? 1 : -1, a0 = age * 15 + k * 3.3, ax0 = px + rt.x * sd * 0.24, az0 = pz + rt.z * sd * 0.24;
        b13E(ar3, ax0, gy + 0.12 + dfxRnd(a0) * 0.35, az0, sd * rt.x * 0.8 + (dfxRnd(a0 + 2) - 0.5) * 0.7, 0.5 + dfxRnd(a0 + 4) * 0.5, sd * rt.z * 0.8 + (dfxRnd(a0 + 6) - 0.5) * 0.7, 0.2, 0.16, 0.34, 0.38, 0.82, 1.0, 0.8, { rot: a0, rspd: 2.9, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.6 });
        b13E(sp, ax0, gy + 0.08 + dfxRnd(a0 + 8) * 0.4, az0, sd * (0.8 + dfxRnd(a0 + 10) * 0.9), 0.8 + dfxRnd(a0 + 12) * 1.0, (dfxRnd(a0 + 14) - 0.5) * 1.2, 0.26, 0.14, 0.05, 0.55, 0.86, 1.0, 0.85, { rspd: 4.2, grav: 5, fo: 0.42, shrink: 0.4 }); }
      if (hasCam) { // small bright arcs around both lower arms/hands in first person + hand glow sprites above
        for (let k = 0; k < 2; k++) { const sd = k ? 1 : -1, hx = cr.x + fw.x * 0.68 + rt.x * sd * 0.35 - up.x * 0.26, hy = cr.y + fw.y * 0.68 + rt.y * sd * 0.35 - up.y * 0.26, hz = cr.z + fw.z * 0.68 + rt.z * sd * 0.35 - up.z * 0.26;
          b13E(ar, hx + (dfxRnd(age * 29 + k) - 0.5) * 0.1, hy + (dfxRnd(age * 31 + k) - 0.5) * 0.1, hz + (dfxRnd(age * 37 + k) - 0.5) * 0.1, -rt.x * sd * 0.3, 0.3, -rt.z * sd * 0.3, 0.2, 0.12, 0.24, 0.38, 0.82, 1.0, 0.72, { rot: age * 8 + k, rspd: 2.6, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.6 });
          if (Math.sin(age * 23 + k * 2) > 0.7) b13E(st, hx, hy, hz, 0, 0.08, 0, 0.18, 0.1, 0.24, 0.58, 0.88, 1.0, 0.55, { rot: age * 3, rspd: 1.4, fo: 0.35, shrink: 0.5 }); }
      } else {
        for (let k = 0; k < 2; k++) { const sd = k ? 1 : -1, a1 = age * 14 + k * 3; b13E(ar, px + rt.x * sd * 0.5, gy + 0.72 + dfxRnd(a1) * 0.8, pz + rt.z * sd * 0.5, sd * 0.3, 0.3, (dfxRnd(a1 + 3) - 0.5) * 0.5, 0.2, 0.2, 0.42, 0.4, 0.84, 1.0, 0.8, { rot: a1, rspd: 2.7, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.6 }); }
      }
    }
  };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Neon Overdrive (X): full-body electric blue glow with arcs/sparks at body and hands, plus yellow-white accent sparks; no ground ring.
function b14NeonOverdrive(p, seconds) { try {
  p = dfxPP(p); const gy = dfxGY(p.x, p.z, p.y), ttl = Math.max(0.6, seconds || 12), T0 = dfxU.value, fx = dfxNew(ttl, p.x, gy + 1.15, p.z), root = b14Grp(fx, p.x, gy, p.z); fx.centerObj = root;
  const ar = dfxLayer(fx, "arc1", "add", "bill", 70, true), sp = dfxLayer(fx, "spark4", "add", "bill", 40, true), ar3 = dfxLayer(fx, "arc3", "add", "bill", 36, true), st = dfxLayer(fx, "star3", "add", "bill", 18, true);
  const ogL = b14Spr(fx, root, "magic5", 0x58c8ff, 0.45, 1.3, 0, 0, 0), ogR = b14Spr(fx, root, "magic5", 0x58c8ff, 0.45, 1.3, 0, 0, 0);
  const cr = { x: 0, y: 0, z: 0 }, fw = { x: 0, y: 0, z: -1 }, rt = { x: 1, y: 0, z: 0 }, up = { x: 0, y: 1, z: 0 }, tmpM = new THREE.Matrix4();
  function camBasis() { if (typeof camera === "undefined" || !camera) return false; try { tmpM.copy(camera.matrixWorld); const e = tmpM.elements; rt.x = e[0]; rt.y = e[1]; rt.z = e[2]; up.x = e[4]; up.y = e[5]; up.z = e[6]; fw.x = -e[8]; fw.y = -e[9]; fw.z = -e[10]; cr.x = camera.position.x; cr.y = camera.position.y; cr.z = camera.position.z; return true; } catch (e) { return false; } }
  fx._ne = 0; const hasCam = camBasis();
  fx.tick = function (dt, age) { const s = dfxU.value, a0 = age * 17, out = age > ttl - 0.35 ? Math.max(0, (ttl - age) / 0.35) : 1; const pw = 0.86 + 0.14 * Math.sin(age * 8);
    if (hasCam) { const hxL = cr.x + fw.x * 0.66 - rt.x * 0.36 - up.x * 0.27, hyL = cr.y + fw.y * 0.66 - rt.y * 0.36 - up.y * 0.27, hzL = cr.z + fw.z * 0.66 - rt.z * 0.36 - up.z * 0.27, hxR = cr.x + fw.x * 0.66 + rt.x * 0.36 - up.x * 0.27, hyR = cr.y + fw.y * 0.66 + rt.y * 0.36 - up.y * 0.27, hzR = cr.z + fw.z * 0.66 + rt.z * 0.36 - up.z * 0.27; ogL.position.set(hxL, hyL, hzL); ogR.position.set(hxR, hyR, hzR); ogL.scale.setScalar(1.3 * pw); ogR.scale.setScalar(1.3 * pw); ogL.material.opacity = 0.45 * out; ogR.material.opacity = 0.45 * out; } else { ogL.material.opacity = 0; ogR.material.opacity = 0; }
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.045;
    for (let k = 0; k < 2; k++) { const a = dfxRnd(a0 + k * 7) * 6.283, h = 0.25 + dfxRnd(a0 + 5 + k) * 1.35, r = hasCam ? 1.25 + dfxRnd(a0 + 9 + k) * 0.55 : 0.8 + dfxRnd(a0 + 9 + k) * 0.4;
      const bx = hasCam ? cr.x + fw.x * (0.9 + dfxRnd(a0 + k * 3) * 0.8) + rt.x * Math.cos(a) * r + up.x * (h - 0.9) : p.x + Math.cos(a) * r, by = hasCam ? cr.y + fw.y * 0.9 + up.y * (h - 0.8) : gy + h, bz = hasCam ? cr.z + fw.z * 0.9 + rt.z * Math.cos(a) * r + up.z * (h - 0.9) : p.z + Math.sin(a) * r;
      b13E(ar, bx, by, bz, -Math.sin(a) * 0.4, 0.3 + dfxRnd(a0 + 11 + k) * 0.4, Math.cos(a) * 0.4, 0.24, hasCam ? 0.34 : 0.28, hasCam ? 0.66 : 0.5, 0.36, 0.8, 1.0, 0.85 * out, { rot: dfxRnd(a0 + 13 + k) * 6.3, rspd: 2.8, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.7 });
      if (k === 0) b13E(ar3, bx, by + 0.1, bz, Math.cos(a) * 0.7, 0.3, Math.sin(a) * 0.7, 0.22, 0.26, 0.48, 0.38, 0.82, 1.0, 0.78 * out, { rot: a, rspd: 2.4, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.7 });
      if (k === 1) b13E(sp, bx, by, bz, Math.cos(a) * 1.1, 0.6, Math.sin(a) * 1.1, 0.26, 0.14, 0.05, 0.55, 0.86, 1.0, 0.85 * out, { rot: a, rspd: 4.2, grav: 5, fo: 0.42, shrink: 0.45 }); }
    if (hasCam) { for (let k = 0; k < 2; k++) { const sd = k ? 1 : -1, hx = cr.x + fw.x * 0.68 + rt.x * sd * 0.35 - up.x * 0.26, hy = cr.y + fw.y * 0.68 + rt.y * sd * 0.35 - up.y * 0.26, hz = cr.z + fw.z * 0.68 + rt.z * sd * 0.35 - up.z * 0.26;
      b13E(ar, hx, hy, hz, -rt.x * sd * 0.35, 0.3, -rt.z * sd * 0.35, 0.2, 0.14, 0.3, 0.36, 0.82, 1.0, 0.75 * out, { rot: a0 + k, rspd: 2.6, fo: 0.42, shrink: 0.5, ax: 1, ay: 1.6 });
      if (Math.sin(age * 23 + k * 2) > 0.6) b13E(st, hx, hy, hz, 0, 0.08, 0, 0.18, 0.12, 0.28, 0.62, 0.9, 1.0, 0.6 * out, { rot: age * 4, rspd: 1.5, fo: 0.35, shrink: 0.5 }); } }
    if (Math.sin(age * 27) > 0.6) b13E(st, p.x + (dfxRnd(a0 + 5) - 0.5) * 0.6, gy + 0.9 + dfxRnd(a0 + 7) * 0.6, p.z + (dfxRnd(a0 + 9) - 0.5) * 0.6, 0, 0, 0, 0.16, 0.12, 0.3, 0.95, 0.95, 0.66, 0.6 * out, { rot: age * 4, rspd: 1.2, fo: 0.35, shrink: 0.5 }); } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Neon Overdrive beam: jagged white-blue lightning hitscan beam with cyan fringe and small yellow-white forks, muzzle and impact flashes; no flat disc.
function b14NeonOverdriveBeam(o, d, len, fp) { try {
  const O = dfxPP(o), D = dfxPP(d), L = Math.max(1.5, len || 12), dl = Math.hypot(D.x, D.y, D.z) || 1, ux = D.x / dl, uy = D.y / dl, uz = D.z / dl, T0 = dfxU.value, K = fp ? 0.72 : 1;
  const ex = O.x + ux * L, ey = O.y + uy * L, ez = O.z + uz * L, fx = dfxNew(0.42, (O.x + ex) * 0.5, (O.y + ey) * 0.5, (O.z + ez) * 0.5);
  b14Bolt(fx, O.x, O.y, O.z, ex, ey, ez, 0x4cc4ff, 0.052 * K, 11, 0.34 * K, 0xfff0a0);
  b14Bolt(fx, O.x, O.y, O.z, ex, ey, ez, 0x9fe8ff, 0.02 * K, 8, 0.22 * K, 0xffffff);
  const arc = dfxLayer(fx, "arc1", "add", "bill", 34, false), arc3 = dfxLayer(fx, "arc3", "add", "bill", 26, false), gl = dfxLayer(fx, "magic5", "add", "bill", 12, false), st = dfxLayer(fx, "star3", "add", "bill", 8, false), sp = dfxLayer(fx, "spark4", "add", "bill", 26, false);
  for (let i = 1; i <= 12; i++) { const t = i / 13, x = O.x + ux * L * t, y = O.y + uy * L * t, z = O.z + uz * L * t;
    b13Card(arc, x + (dfxRnd(i * 3.1) - 0.5) * 0.34 * K, y + (dfxRnd(i * 5.3) - 0.5) * 0.34 * K, z + (dfxRnd(i * 7.7) - 0.5) * 0.34 * K, 0, 0, 0, T0 + 0.004 + i * 0.004, 0.22, 0.42 * K, 0.78 * K, 0.42, 0.78, 1.0, 0.9, { rot: dfxRnd(i * 11) * 6.3, rspd: 3.2, fo: 0.35, shrink: 0.55, ax: 1, ay: 1.9 });
    if (i % 3 === 0) b13Card(arc3, x, y + 0.08 * K, z, (dfxRnd(i + 2) - 0.5) * 0.6, 0.16, (dfxRnd(i + 4) - 0.5) * 0.6, T0 + 0.02 + i * 0.006, 0.2, 0.32 * K, 0.58 * K, 0.4, 0.7, 1.0, 0.76, { rot: i * 1.3, rspd: 2.6, fo: 0.35, shrink: 0.55, ax: 1, ay: 1.8 });
    if (i % 4 === 0) b13Card(sp, x, y, z, (dfxRnd(i + 6) - 0.5) * 2.2, (dfxRnd(i + 8) - 0.5) * 1.4, (dfxRnd(i + 10) - 0.5) * 2.2, T0 + 0.01 + i * 0.005, 0.26, 0.14 * K, 0.04, 1.0, 0.92, 0.55, 0.92, { rot: 0, rspd: 3.8, grav: 1.5, fo: 0.4, shrink: 0.4 }); }
  b13Card(gl, O.x + ux * 0.05, O.y + uy * 0.05, O.z + uz * 0.05, 0, 0, 0, T0, 0.3, 0.36 * K, 0.8 * K, 0.72, 0.92, 1.0, 0.92, { rot: 0, rspd: 2.0, fo: 0.35, shrink: 0.45 });
  b13Card(st, O.x, O.y, O.z, 0, 0, 0, T0, 0.22, 0.26 * K, 0.66 * K, 0.96, 1.0, 0.9, 0.9, { rot: 1.1, rspd: 2.0, fo: 0.3, shrink: 0.45 });
  b13Card(st, ex, ey, ez, 0, 0, 0, T0 + 0.015, 0.32, 0.4 * K, 1.6 * K, 0.9, 0.98, 1.0, 0.95, { rot: 0, rspd: 1.8, fo: 0.3, shrink: 0.45 });
  b13Card(gl, ex, ey, ez, 0, 0, 0, T0 + 0.015, 0.3, 0.34 * K, 1.05 * K, 0.4, 0.72, 1.0, 0.88, { rot: 0.7, rspd: 2.3, fo: 0.35, shrink: 0.45 });
  b14Spray(sp, ex, ey, ez, T0 + 0.02, 16, 7.5 * K, [0.6, 0.86, 1.0], [1.0, 0.95, 0.66], 0.16 * K, 0.05, 0.4, 1.6);
  return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Waylay Saturate (C): cluster of angular white-gold light shards around a bright core with prismatic glints; lands and bursts into radial light spokes/shards.
function b14WaySaturate(o, p, opts) { try {
  const O = opts || {}, flyT = Math.max(0.16, O.flyT || 0.3), R = O.radius || 6, from = dfxPP(o), to = dfxPP(p), T0 = dfxU.value, ttl = flyT + 1.3;
  const gy = b13Ground(to.x, to.z, to.y), ty = Math.max(gy + 0.12, Number.isFinite(to.y) ? to.y : gy + 0.12);
  const fx = dfxNew(ttl, to.x, ty + 0.8, to.z), root = b14Grp(fx, from.x, from.y, from.z); fx.centerObj = root;
  const G = { cone: b14Cone(), box: b14Box(), sph: b14Sph() };
  const gold = b14Mat(fx, 0xffe6a8, true, 0.95), white = b14Mat(fx, 0xfff8e0, true, 1), pink = b14Mat(fx, 0xff82d8, true, 0.85), cyan = b14Mat(fx, 0x7ae8ff, true, 0.85);
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2; b14Mesh(fx, root, G.cone, i % 3 === 0 ? pink : (i % 3 === 1 ? gold : cyan), 0.17, 0.78 + (i % 2) * 0.34, 0.14, Math.cos(a) * 0.24, 0.08, Math.sin(a) * 0.24, Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); }
  b14Mesh(fx, root, G.sph, white, 0.18, 0.18, 0.18, 0, 0, 0);
  const gl = b14Spr(fx, root, "magic5", 0xffe0a0, 0.85, 1.0, 0, 0, 0), st = b14Spr(fx, root, "star3", 0xfffff0, 0.9, 0.62, 0, 0, 0);
  const L = {}; for (const [k, t, b, m] of [["st", "star3", "add", 110], ["mg", "magic5", "add", 90], ["sp", "spark4", "add", 100], ["fl", "flare1", "add", 36], ["smk", "vapor2", "norm", 26]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  // trail in flight
  for (let i = 0; i < 14; i++) { const k = i / 14, x = from.x + (to.x - from.x) * k, y = from.y + (ty - from.y) * k + Math.sin(k * 3.14) * 0.45, z = from.z + (to.z - from.z) * k; b13Card(i % 2 ? L.st : L.sp, x, y, z, 0, 0.1, 0, T0 + k * flyT, 0.34, 0.26, 0.62, 1.0, 0.9, 0.62, 0.9, { rot: i * 1.7, rspd: 1.8, fo: 0.4, shrink: 0.5 }); }
  // arrival: radial white-gold light spokes + shards, prismatic edges, no flat ring / lingering field
  const bt = T0 + flyT;
  for (let i = 0; i < 36; i++) { const a = i * 0.1745 + 0.15, v = R * (2.5 + 1.0 * dfxRnd(i + 3)), c = i % 4 === 0 ? [1.0, 0.56, 0.86] : (i % 4 === 1 ? [0.58, 0.9, 1.0] : [1.0, 0.9, 0.62]);
    b13Card(i % 5 === 4 ? L.st : L.fl, to.x, ty + 0.3, to.z, Math.cos(a) * v, 0.5 + dfxRnd(i + 5) * 0.9, Math.sin(a) * v, bt + 0.01 + dfxRnd(i * 2.1) * 0.05, 0.62 + dfxRnd(i * 1.3) * 0.3, 0.46, 0.05, c[0], c[1], c[2], 0.96, { rot: a, rspd: 0.9, fo: 0.35, shrink: 0.55, ax: 0.5, ay: 2.8 }); }
  for (let i = 0; i < 34; i++) { const a = dfxRnd(i * 2.9 + 1) * 6.283, v = R * (1.7 + dfxRnd(i + 4) * 1.8), c = i % 3 === 0 ? [1.0, 0.52, 0.84] : (i % 3 === 1 ? [0.56, 0.9, 1.0] : [1.0, 0.86, 0.55]);
    b13Card(L.mg, to.x + Math.cos(a) * 0.2, ty + 0.45 + dfxRnd(i + 3) * 0.8, to.z + Math.sin(a) * 0.2, Math.cos(a) * v, 1.0 + dfxRnd(i + 7) * 1.5, Math.sin(a) * v, bt + 0.02 + i * 0.004, 0.62 + dfxRnd(i + 6) * 0.28, 0.6, 0.1, c[0], c[1], c[2], 0.94, { rot: a, rspd: 2.2, fo: 0.42, shrink: 0.55, ax: 1, ay: 1 }); }
  b14Spray(L.sp, to.x, ty + 0.4, to.z, bt + 0.01, 42, 12.5, [1.0, 0.58, 0.86], [0.62, 0.92, 1.0], 0.32, 0.06, 0.6, 2.4);
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.3, rr = 1.0 + dfxRnd(i + 2) * 1.9; b13Card(L.smk, to.x + Math.cos(a) * rr, ty + 0.25, to.z + Math.sin(a) * rr, Math.cos(a) * 1.8, 0.25, Math.sin(a) * 1.8, bt + 0.03, 0.55, 0.95, 2.3, 0.92, 0.8, 0.55, 0.32, { rot: a, rspd: 0.8, fo: 0.5, shrink: 0.45 }); }
  b13Card(L.mg, to.x, ty + 0.5, to.z, 0, 0, 0, bt, 0.34, 1.7, 4.0, 1.0, 0.9, 0.66, 0.96, { rot: 0, rspd: 0.5, fo: 0.3, shrink: 0.4, ax: 1, ay: 1 });
  b13Card(L.st, to.x, ty + 0.65, to.z, 0, 0, 0, bt + 0.005, 0.32, 1.25, 3.0, 1.0, 0.97, 0.82, 0.96, { rot: 1.3, rspd: 1.6, fo: 0.3, shrink: 0.45 });
  // 3D shard cones burst outward
  const shards = []; for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.2, m = b14Mesh(fx, null, G.cone, i % 3 === 0 ? pink : (i % 3 === 1 ? gold : cyan), 0.16, 1.02, 0.12, to.x, ty + 0.35, to.z); m.visible = false; shards.push({ m, a }); }
  fx.tick = function (dt, age) { const fly = Math.min(1, age / flyT), g = age < flyT ? fly : 1; root.position.set(from.x + (to.x - from.x) * fly, from.y + (ty - from.y) * fly + Math.sin(fly * 3.14159) * 0.45, from.z + (to.z - from.z) * fly); root.visible = age < flyT; root.rotation.y += dt * 5; root.scale.setScalar(1 + 0.12 * Math.sin(age * 22));
    for (let i = 0; i < shards.length; i++) { const sh = shards[i], k = Math.max(0, Math.min(1, (age - flyT) / 0.3)); sh.m.visible = k > 0.02 && k < 1; if (sh.m.visible) { const rr = 0.35 + R * 0.88 * (1 - Math.pow(1 - k, 2)); sh.m.position.set(to.x + Math.cos(sh.a) * rr, ty + 0.3 + Math.sin(k * 3.14) * 0.85, to.z + Math.sin(sh.a) * rr); sh.m.rotation.set(Math.sin(sh.a) * 1.2 * k, 0, -Math.cos(sh.a) * 1.2 * k); sh.m.scale.set(0.16 * (1 - k * 0.5), 1.02 * (1 - k * 0.3), 0.12 * (1 - k * 0.5)); } }
    gl.scale.setScalar(1.0 + 0.16 * Math.sin(age * 18)); st.scale.setScalar(0.62 + 0.1 * Math.sin(age * 24)); };
  b14Done(fx); return b11Reg("Waylay", dfxHandle(fx)); } catch (e) { dfxErr(e); return null; } }
// Waylay Lightspeed (Q): white-gold comet streak with prismatic afterimage, short trailing sparks; no portal / smoke puff.
function b14WayLightspeed(o, d, opts) { try {
  const O = opts || {}, from = dfxPP(o), dir = dfxPP(d); dir.y = 0; const l = Math.hypot(dir.x, dir.z) || 1; dir.x /= l; dir.z /= l; const LEN = Math.max(1.5, O.len || 9), T0 = dfxU.value, fx = dfxNew(0.8, from.x + dir.x * LEN * 0.5, (from.y || 0) + 0.9, from.z + dir.z * LEN * 0.5);
  const y0 = (from.y || 0) + 0.85, root = b14Grp(fx, from.x, y0, from.z); root.rotation.y = Math.atan2(dir.x, dir.z);
  const G = { cyl: b14Cyl(), cone: b14Cone(), sph: b14Sph() };
  // comet body: white-gold head + long tapered gold streak + prismatic edges
  const goldM = b14Mat(fx, 0xffe2a0, true, 0.95), whiteM = b14Mat(fx, 0xfff8e4, true, 1), pinkM = b14Mat(fx, 0xff7ad8, true, 0.75), cyanM = b14Mat(fx, 0x78e8ff, true, 0.75);
  const head = b14Mesh(fx, root, G.sph, whiteM, 0.2, 0.2, 0.2, 0, 0, 0); const tail = b14Mesh(fx, root, G.cone, goldM, 0.22, LEN * 0.94, 0.22, 0, 0, -LEN * 0.47, -Math.PI / 2, 0, 0); tail.rotation.x = -Math.PI / 2;
  const coreTail = b14Mesh(fx, root, G.cone, b14Mat(fx, 0xfff4d8, true, 0.7), 0.1, LEN * 0.7, 0.1, 0, 0, -LEN * 0.35, -Math.PI / 2, 0, 0); coreTail.rotation.x = -Math.PI / 2;
  const t1 = b14Mesh(fx, root, G.cone, pinkM, 0.11, LEN * 0.8, 0.11, 0.16, 0.05, -LEN * 0.42, -Math.PI / 2, 0, 0); t1.rotation.x = -Math.PI / 2; const t2 = b14Mesh(fx, root, G.cone, cyanM, 0.11, LEN * 0.8, 0.11, -0.16, -0.04, -LEN * 0.42, -Math.PI / 2, 0, 0); t2.rotation.x = -Math.PI / 2;
  pinkM.opacity = 0.55; cyanM.opacity = 0.55;
  const gl = b14Spr(fx, root, "flare1", 0xffe0a0, 0.9, 0.82, 0, 0, 0), st = b14Spr(fx, root, "star3", 0xfffff0, 0.9, 0.5, 0, 0, 0), mg = b14Spr(fx, root, "magic5", 0xffd27a, 0.6, 1.15, 0, 0, 0);
  const L = {}; for (const [k, t, b, m] of [["st", "star3", "add", 100], ["mg", "magic5", "add", 100], ["sp", "spark4", "add", 90], ["sm", "vapor2", "norm", 30]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 30; i++) { const k = 0.16 + 0.82 * dfxRnd(i * 2.3 + 1), x = from.x + dir.x * LEN * k + (dfxRnd(i * 3.1 + 2) - 0.5) * 0.24, y = y0 + (dfxRnd(i + 4) - 0.5) * 0.32, z = from.z + dir.z * LEN * k + (dfxRnd(i * 4.7 + 5) - 0.5) * 0.24, c = i % 3 === 0 ? [1.0, 0.58, 0.86] : (i % 3 === 1 ? [1.0, 0.86, 0.5] : [1.0, 0.92, 0.7]); const useSt = i % 4 === 3 && k > 0.4;
    b13Card(useSt ? L.st : L.mg, x, y, z, dir.x * 2.0, 0.14, dir.z * 2.0, T0 + 0.02 + k * 0.08, useSt ? 0.4 : 0.46, useSt ? 0.32 : 0.5, 0.08, c[0], c[1], c[2], 0.88, { rot: k * 5, rspd: 1.6, fo: 0.4, shrink: 0.5, ax: 0.5, ay: useSt ? 1.8 : 2.2 }); }
  for (let i = 0; i < 18; i++) { const k = 0.14 + 0.82 * dfxRnd(i * 1.7 + 3), x = from.x + dir.x * LEN * k + (dfxRnd(i * 5.1 + 2) - 0.5) * 0.8, y = y0 + (dfxRnd(i * 2.9 + 4) - 0.5) * 0.7, z = from.z + dir.z * LEN * k + (dfxRnd(i * 4.3 + 5) - 0.5) * 0.8; b13Card(L.mg, x, y, z, dir.x * 1.8, 0.2, dir.z * 1.8, T0 + 0.025 + k * 0.1, 0.46, 0.36, 0.07, 1.0, 0.88, 0.56, 0.76, { rot: k * 4, rspd: 1.8, fo: 0.4, shrink: 0.5, ax: 1, ay: 1 }); }
  b14Spray(L.sp, from.x + dir.x * LEN * 0.88, y0, from.z + dir.z * LEN * 0.88, T0 + 0.03, 34, 9.0, [1.0, 0.58, 0.86], [0.64, 0.92, 1.0], 0.3, 0.055, 0.5, 2.0);
  for (let i = 0; i < 8; i++) { const k = 0.15 + i * 0.1; b13Card(L.sm, from.x + dir.x * LEN * k, y0 - 0.2, from.z + dir.z * LEN * k, dir.x * 1.4, 0.2, dir.z * 1.4, T0 + 0.02 + k * 0.06, 0.42, 0.8, 1.8, 1.0, 0.9, 0.66, 0.3, { rot: k * 4, rspd: 0.6, fo: 0.55, shrink: 0.45 }); }
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.55), die = Math.max(0, Math.min(1, (0.8 - age) / 0.35)); root.position.set(from.x + dir.x * LEN * (0.1 + 0.9 * k), y0 + Math.sin(k * 3.14) * 0.12, from.z + dir.z * LEN * (0.1 + 0.9 * k)); root.visible = die > 0.01; const sc = Math.max(0.05, Math.min(1, age / 0.08)) * die; root.scale.set(Math.max(0.05, sc), Math.max(0.05, sc), Math.max(0.05, sc)); gl.material.opacity = 0.9 * die; st.material.opacity = 0.9 * die; mg.material.opacity = 0.6 * die; goldM.opacity = 0.95 * die; whiteM.opacity = die; pinkM.opacity = 0.75 * die; cyanM.opacity = 0.75 * die; };
  b14Done(fx); return b11Reg("Waylay", dfxHandle(fx)); } catch (e) { dfxErr(e); return null; } }
// Waylay Refract (E): small white-gold beacon on the floor, bright mote with a short vertical wisp and prismatic glints; no portal, clone or big circle.
function b14WayRefractBeacon(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(60, p.x, gy + 0.6, p.z), root = b14Grp(fx, p.x, gy, p.z); fx.centerObj = root;
  const G = { cone: b14Cone(), box: b14Box(), sph: b14Sph(), cyl: b14Cyl() };
  const gold = b14Mat(fx, 0xffd98c, true, 0.92), white = b14Mat(fx, 0xfff8e4, true, 1), pink = b14Mat(fx, 0xff86dc, true, 0.8), cyan = b14Mat(fx, 0x7ae8ff, true, 0.8);
  // base cluster of angular gold shards (not a flat ring)
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2; b14Mesh(fx, root, G.cone, i % 4 === 0 ? pink : (i % 4 === 1 ? cyan : gold), 0.14, 0.56 + (i % 3) * 0.16, 0.11, Math.cos(a) * 0.44, 0.24, Math.sin(a) * 0.44, Math.sin(a) * 0.48, 0, -Math.cos(a) * 0.48); }
  b14Mesh(fx, root, G.sph, white, 0.16, 0.18, 0.16, 0, 0.24, 0);
  const wisp = b14Mesh(fx, root, G.cone, b14Mat(fx, 0xffe4a6, true, 0.55), 0.3, 2.4, 0.3, 0, 1.45, 0);
  const mote = b14Mesh(fx, root, G.sph, white, 0.115, 0.115, 0.115, 0, 1.95, 0); const moteG = b14Spr(fx, mote, "magic5", 0xffe2a0, 0.88, 1.2, 0, 0, 0), moteS = b14Spr(fx, mote, "star3", 0xfffff0, 0.88, 0.75, 0, 0, 0);
  const moteF = b14Spr(fx, root, "flare1", 0xffd98c, 0.5, 2.2, 0, 1.95, 0);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 40], ["st", "star3", "add", 26], ["sp", "spark4", "add", 36], ["vp", "vapor2", "add", 28]]) L[k] = dfxLayer(fx, t, b, "bill", m, true);
  fx._ne = 0;
  fx.tick = function (dt, age) { const pulse = 0.9 + 0.1 * Math.sin(age * 3.4), s = dfxU.value; mote.position.y = 1.94 + Math.sin(age * 2.6) * 0.09; mote.rotation.y += dt * 2.2; moteG.scale.setScalar(1.12 * pulse); moteS.scale.setScalar(0.68 * pulse); moteF.scale.setScalar(2.1 * pulse); moteF.material.opacity = 0.45 * pulse; wisp.scale.set(0.28 + 0.05 * pulse, 2.35 + 0.2 * Math.sin(age * 3.1), 0.28 + 0.05 * pulse);
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.085; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 11 + i * 3.1) * 6.3, rr = 0.24 + dfxRnd(age * 13 + i) * 0.36; b13E(i ? L.vp : L.mg, p.x + Math.cos(a) * rr, gy + 0.45 + ((age * 0.45 + i * 0.5) % 1) * 1.9, p.z + Math.sin(a) * rr, Math.cos(a) * 0.14, 0.55, Math.sin(a) * 0.14, 0.7, 0.24, 0.6, 1.0, 0.9, 0.66, i ? 0.45 : 0.8, { rot: a, rspd: 1.4, fo: 0.5, shrink: 0.4 }); }
      b13E(L.sp, p.x + (dfxRnd(age * 17) - 0.5) * 0.8, gy + 0.3 + dfxRnd(age * 19) * 1.6, p.z + (dfxRnd(age * 23) - 0.5) * 0.8, (dfxRnd(age * 29) - 0.5) * 0.6, 0.4, (dfxRnd(age * 31) - 0.5) * 0.6, 0.34, 0.18, 0.05, age % 1 < 0.5 ? 1.0 : 0.6, age % 1 < 0.5 ? 0.6 : 0.9, age % 1 < 0.5 ? 0.86 : 1.0, 0.88, { rspd: 2.0, fo: 0.45, shrink: 0.45 }); } };
  b14Done(fx); return b11Reg("Waylay", dfxHandle(fx)); } catch (e) { dfxErr(e); return null; } }
// Waylay Refract return: gold-white comet mote bursts at the beacon.
function b14WayRefractReturn(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(0.85, p.x, gy + 1.0, p.z), G = { sph: b14Sph() };
  const core = b14Mesh(fx, null, G.sph, b14Mat(fx, 0xfff8e4, true, 1), 0.14, 0.14, 0.14, p.x, gy + 1.0, p.z); const gl = b14Spr(fx, null, "flare1", 0xffe0a0, 0.9, 1.4, p.x, gy + 1.0, p.z);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 46], ["st", "star3", "add", 36], ["sp", "spark4", "add", 46]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 24; i++) { const a = i * 0.2618 + 0.2, v = 3.5 + dfxRnd(i + 2) * 4.5, c = i % 3 === 0 ? [1.0, 0.86, 0.55] : (i % 3 === 1 ? [1.0, 0.55, 0.86] : [0.62, 0.92, 1.0]); b13Card(i % 2 ? L.mg : L.st, p.x, gy + 1.0, p.z, Math.cos(a) * v, 0.8 + dfxRnd(i + 4) * 2.2, Math.sin(a) * v, T0 + 0.01, 0.44, 0.34, 0.06, c[0], c[1], c[2], 0.92, { rot: a, rspd: 2.2, fo: 0.4, shrink: 0.5, ax: 0.5, ay: 2.0 }); }
  b14Spray(L.sp, p.x, gy + 1.0, p.z, T0, 26, 8.5, [1.0, 0.58, 0.86], [1.0, 0.92, 0.66], 0.24, 0.05, 0.55, 1.8);
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.3), die = Math.max(0, 1 - age / 0.85); core.scale.setScalar(0.14 + k * 0.5); gl.scale.setScalar(1.4 + k * 2.6); gl.material.opacity = 0.9 * die; core.material.opacity = die; };
  b14Done(fx); return b11Reg("Waylay", dfxHandle(fx)); } catch (e) { dfxErr(e); return null; } }
// Waylay Convergent Paths (X): rectangular white-gold light field; a white-gold central beam expands sideways to fill the lane, prismatic edges; no afterimage, no cone.
var B14_WCP_FS = "uniform float uT;uniform float uSweep;uniform float uFade;uniform float uSeed;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float u=vUv.x,v=vUv.y;float d=abs(u-0.5)*2.0;float lead=uSweep;float inside=1.0-smoothstep(lead-0.035,lead+0.02,d);float edge=smoothstep(lead-0.09,lead-0.01,d)*inside;float core=(1.0-smoothstep(0.0,0.05,d))*inside;float ends=smoothstep(0.0,0.05,v)*(1.0-smoothstep(0.94,1.0,v));float n1=n(vec2(u*6.0+v*2.0,uSeed+v*24.0-uT*1.2));float streak=pow(0.5+0.5*sin(v*96.0-uT*12.0+sin(u*22.0+uSeed)*1.4),3.0);float streak2=pow(0.5+0.5*sin(v*40.0-uT*8.0+u*9.0),5.0);float pal=0.5+0.5*sin(u*46.0+uT*2.3+uSeed);vec3 gold=vec3(1.0,0.72,0.3),goldw=vec3(1.0,0.88,0.56),hot=vec3(1.0,0.96,0.82),pink=vec3(1.0,0.56,0.86),cyan=vec3(0.58,0.9,1.0);vec3 col=mix(gold,goldw,clamp(streak*0.55+streak2*0.4,0.0,1.0));col=mix(col,hot,clamp(streak*streak2*0.6,0.0,0.5));col=mix(col,pal<0.25?pink:cyan,clamp(edge*0.75,0.0,1.0));col=mix(col,vec3(1.0,0.94,0.76),core*0.7);float body=inside*(0.2+0.24*n1+0.24*streak+0.16*streak2);float a=clamp((body+edge*0.42+core*0.85)*ends*uFade,0.0,0.9);if(a<0.012)discard;gl_FragColor=vec4(col,a);}";
function b14WayConvergentPaths(o, yaw, opts) { try {
  const O = opts || {}, L = O.len || 36, W = O.w || 13.5, WIND = Math.max(0.4, O.wind || 1.2), LIFE = O.life || 3, TTL = WIND + LIFE + 0.5, p = dfxPP(o), gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, Y = yaw || 0;
  const dx = -Math.sin(Y), dz = -Math.cos(Y), AHD = 1.8, BL = Math.max(8, L - AHD), TS = WIND * 0.25;
  const fx = dfxNew(TTL, p.x + dx * (AHD + BL * 0.5), gy + 0.8, p.z + dz * (AHD + BL * 0.5));
  const root = b14Grp(fx, p.x, gy, p.z); root.rotation.y = Y; fx.centerObj = root;
  const pg = new THREE.PlaneGeometry(W, BL, 1, 1), fade = { value: 0 }, sweep = { value: 0.015 };
  const sm = new THREE.ShaderMaterial({ uniforms: { uT: dfxU, uSweep: sweep, uFade: fade, uSeed: { value: 2.7 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}", fragmentShader: B14_WCP_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending });
  const lane = new THREE.Mesh(pg, sm); lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.09, -(AHD + BL * 0.5)); lane.renderOrder = 4; lane.raycast = function () {}; root.add(lane);
  // raised prismatic edge strips (thin 3D ribbons along both sides) + subtle corner posts so the field reads as a rectangle, not a decal
  const edgeGold = b14Mat(fx, 0xffd88c, true, 0.7), edgePink = b14Mat(fx, 0xff84da, true, 0.38), edgeCyan = b14Mat(fx, 0x78e8ff, true, 0.38), cyl = b14Cyl();
  for (let side = 0; side < 2; side++) { const sx = side ? W * 0.5 : -W * 0.5; for (let j = 0; j < 3; j++) { const x = sx * (j === 0 ? 0.985 : 0.94 - j * 0.05), h = j === 0 ? 0.1 : 0.35; const m = b14Mesh(fx, root, cyl, j === 0 ? edgeGold : (side ? edgePink : edgeCyan), j === 0 ? 0.045 : 0.025, BL, j === 0 ? 0.045 : 0.025, x, h * 0.5, -(AHD + BL * 0.5), Math.PI / 2, 0, 0); m.visible = j === 0; if (j === 0) (m.userData._e = 1); } }
  const Lc = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 80], ["st", "star3", "add", 40], ["sp", "spark4", "add", 60], ["smk", "vapor2", "add", 30]]) Lc[k] = dfxLayer(fx, t, b, "bill", m, false);
  const waves = []; for (let i = 0; i < 10; i++) waves.push({ t: WIND * (i / 10), w: 1 });
  for (let i = 0; i < 36; i++) { const u = AHD + dfxRnd(i * 2.7 + 1) * BL, side = i % 2 ? 1 : -1, off = W * 0.5 * (0.97 + 0.06 * dfxRnd(i + 2)), wx = p.x + dx * u + Math.cos(Y) * off * side, wz = p.z + dz * u - Math.sin(Y) * off * side, c = i % 3 === 0 ? [1.0, 0.55, 0.86] : (i % 3 === 1 ? [0.58, 0.9, 1.0] : [1.0, 0.9, 0.62]);
    b13Card(i % 2 ? Lc.mg : Lc.sp, wx, gy + 0.15 + dfxRnd(i + 3) * 0.8, wz, 0.25, 0.35 + dfxRnd(i + 5) * 0.5, -0.2, T0 + TS + dfxRnd(i + 6) * WIND, 0.5, 0.26, 0.7, c[0], c[1], c[2], 0.85, { rot: i * 1.7, rspd: 1.5, fo: 0.45, shrink: 0.45 }); }
  for (let i = 0; i < 16; i++) { const u = AHD + (0.2 + 0.6 * dfxRnd(i * 3.3 + 4)) * BL, side = i % 2 ? 1 : -1, off = W * 0.5 * (0.4 + 0.6 * dfxRnd(i + 7)); const wx = p.x + dx * u + Math.cos(Y) * off * side, wz = p.z + dz * u - Math.sin(Y) * off * side; b13Card(Lc.st, wx, gy + 0.25 + dfxRnd(i + 3) * 0.5, wz, 0, 0.15, 0, T0 + TS + dfxRnd(i + 5) * WIND, 0.42, 0.4, 1.2, 1.0, 0.95, 0.78, 0.7, { rot: 0, rspd: 1.4, fo: 0.4, shrink: 0.45 }); }
  for (let i = 0; i < 10; i++) { const u = AHD + (i / 9) * BL, side = i % 2 ? 1 : -1, off = W * 0.46 * side, wx = p.x + dx * u + Math.cos(Y) * off, wz = p.z + dz * u - Math.sin(Y) * off; b13Card(Lc.smk, wx, gy + 0.12, wz, 0.1, 0.4, -0.1, T0 + TS + i * 0.03, 0.9, 0.8, 1.8, 1.0, 0.86, 0.52, 0.32, { rot: i * 1.5, rspd: 0.5, fo: 0.5, shrink: 0.4 }); }
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (TTL - age) / 0.5)); fade.value = Math.min(1, age / 0.16) * die; const sw = Math.max(0, Math.min(1, (age - TS) / Math.max(0.1, WIND * 0.7))); sweep.value = 0.02 + 0.98 * (1 - Math.pow(1 - sw, 2)); root.visible = die > 0.005; };
  fx.doneFns = [function () { try { sm.dispose(); pg.dispose(); } catch (e) {} }];
  b14Done(fx); return b11Reg("Waylay", dfxHandle(fx)); } catch (e) { dfxErr(e); return null; } }

// Tejo Stealth Drone (C): small low dark charcoal/olive ground drone with amber sensor lights; scan pulse is a volumetric amber wave (no flat ring).
function b14TejoDrone(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(8.6, p.x, gy + 0.5, p.z), G = { box: b14Box(), cyl: b14Cyl(), sph: b14Sph(), cone: b14Cone() };
  const root = b14Grp(fx, p.x, gy + 0.54, p.z); root.scale.setScalar(1.45); fx.centerObj = root;
  const bodyM = b14Mat(fx, 0x33362a, false, 0.98), darkM = b14Mat(fx, 0x14160f, false, 0.98), steelM = b14Mat(fx, 0x4a4f42, false, 0.98), amberAdd = b14Mat(fx, 0xffb23c, true, 0.95), amberN = b14Mat(fx, 0xffb23c, false, 0.98);
  b14Mesh(fx, root, G.box, bodyM, 0.5, 0.2, 0.72, 0, 0, 0);
  b14Mesh(fx, root, G.box, steelM, 0.56, 0.06, 0.5, 0, 0.13, -0.04);
  b14Mesh(fx, root, G.box, darkM, 0.46, 0.1, 0.28, 0, 0.02, 0.35);
  b14Mesh(fx, root, G.box, amberAdd, 0.32, 0.035, 0.03, 0, 0.12, 0.372);
  b14Mesh(fx, root, G.sph, amberN, 0.075, 0.075, 0.06, 0, 0.03, 0.42);
  b14Mesh(fx, root, G.cyl, darkM, 0.06, 0.09, 0.06, 0, 0.18, 0.26);
  b14Mesh(fx, root, G.sph, amberAdd, 0.035, 0.035, 0.035, 0, 0.24, 0.26);
  const wheels = []; for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, sz = i > 1 ? 1 : -1; const w = b14Mesh(fx, root, G.cyl, darkM, 0.26, 0.13, 0.26, sx * 0.3, -0.12, sz * 0.24, 0, 0, Math.PI / 2); b14Mesh(fx, w, G.cyl, steelM, 0.45, 1.05, 0.45, 0, 0, 0, 0, 0, 0); wheels.push(w); }
  b14Mesh(fx, root, G.cyl, steelM, 0.015, 0.28, 0.015, 0.15, 0.31, -0.2); b14Mesh(fx, root, G.sph, amberAdd, 0.026, 0.026, 0.026, 0.15, 0.46, -0.2);
  const g1 = b14Spr(fx, root, "magic5", 0xffb23c, 0.85, 0.88, 0, 0.05, 0.42), g2 = b14Spr(fx, root, "magic5", 0xffa428, 0.55, 1.15, 0, 0.1, 0.14), g3 = b14Spr(fx, root, "star3", 0xffd27a, 0.8, 0.42, 0, 0.05, 0.42), g4 = b14Spr(fx, root, "magic5", 0xffc45a, 0.55, 1.8, 0, 0.4, 0);
  const dust = dfxLayer(fx, "vapor2", "norm", "bill", 24, true); fx._ne = 0;
  fx.tick = function (dt, age) { root.position.y += Math.sin(age * 2.6) * 0.0007; root.rotation.z = Math.sin(age * 2.2) * 0.015; const bl = (age % 1.1) < 0.55 ? 1 : 0.3; g1.material.opacity = 0.82 * bl; g2.material.opacity = 0.55; g3.material.opacity = 0.75 * bl; g4.material.opacity = 0.42; amberAdd.opacity = 0.7 + 0.3 * bl; for (let i = 0; i < wheels.length; i++) wheels[i].rotation.x += dt * 6;
    fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.12; const s = dfxU.value, q = root.position; for (let i = 0; i < 2; i++) { const a = dfxRnd(age * 13 + i * 3.1) * 6.3; b13E(dust, q.x + Math.cos(a) * 0.4, gy + 0.08, q.z + Math.sin(a) * 0.4, Math.cos(a) * 0.45, 0.2, Math.sin(a) * 0.45, 0.65, 0.3, 0.8, 0.5, 0.46, 0.36, 0.28, { rot: a, rspd: 0.8, fo: 0.55, shrink: 0.4 }); } } };
  b14Done(fx); const h = dfxHandle(fx); h.move = function (x, y, z) { root.position.set(x, (Number.isFinite(y) ? y : gy) + 0.54, z); fx.cx = x; fx.cz = z; fx.centerObj = root; }; return h; } catch (e) { dfxErr(e); return null; } }
function b14TejoDroneScan(p, r) { try {
  p = dfxPP(p); const R = r || 16, gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(1.1, p.x, gy + 0.6, p.z), G = { cyl: b14Cyl() };
  const wm = b14Mat(fx, 0xffb23c, true, 0.5), wm2 = b14Mat(fx, 0xffe0a0, true, 0.7), wg = b14Geo("droneWave", function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 36, 2, true); });
  const w1 = b14Mesh(fx, null, wg, wm, 1, 0.5, 1, p.x, gy + 0.28, p.z), w2 = b14Mesh(fx, null, wg, wm2, 0.8, 0.3, 0.8, p.x, gy + 0.24, p.z);
  const beam = b14Mesh(fx, null, G.cyl, b14Mat(fx, 0xffc24c, true, 0.4), 0.08, Math.max(0.8, (p.y || gy + 1) - gy + 0.6), 0.08, p.x, gy + 0.65, p.z);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 70], ["st", "star3", "add", 30], ["sp", "spark4", "add", 50]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 42; i++) { const a = i * 0.1496 + 0.1, rr = R * (0.35 + 0.55 * dfxRnd(i * 2.3 + 1)); b13Card(i % 3 === 0 ? L.st : L.mg, p.x + Math.cos(a) * 0.5, gy + 0.15 + dfxRnd(i + 3) * 1.3, p.z + Math.sin(a) * 0.5, Math.cos(a) * rr * 1.4, 0.35 + dfxRnd(i + 5) * 0.7, Math.sin(a) * rr * 1.4, T0 + 0.03 + (rr / R) * 0.55, 0.5, 0.4, 0.9, 1.0, 0.76, 0.32, 0.9, { rot: a, rspd: 1.2, fo: 0.45, shrink: 0.45, ax: 1, ay: 1.4 }); }
  b14Spray(L.sp, p.x, gy + 0.3, p.z, T0 + 0.05, 26, 9.0, [1.0, 0.72, 0.3], [1.0, 0.92, 0.66], 0.22, 0.04, 0.5, 1.2);
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.7), e = 1 - Math.pow(1 - k, 2), rr = 0.5 + R * 1.05 * e, die = Math.max(0, 1 - age / 1.1); w1.scale.set(rr, 0.42 + 0.4 * (1 - k), rr); w2.scale.set(rr * 0.8, 0.26 + 0.24 * (1 - k), rr * 0.8); wm.opacity = 0.42 * (1 - k) * die; wm2.opacity = 0.6 * (1 - k) * die; w1.visible = k < 1; w2.visible = k < 1; beam.material.opacity = 0.4 * (1 - Math.min(1, age / 0.5)); };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Tejo Special Delivery (Q): orange-yellow blast with grey smoke and flying dark debris; no flat ring or fire pool.
function b14TejoSpecialBoom(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, fx = dfxNew(1.35, p.x, gy + 1.0, p.z), G = { sph: b14Sph() };
  const root = b14Grp(fx, p.x, gy + 0.2, p.z); fx.centerObj = root;
  const fl = b14Spr(fx, root, "flare1", 0xffb33c, 1, 1.0, 0, 0.8, 0), st = b14Spr(fx, root, "star3", 0xffffe0, 0.95, 0.6, 0, 0.8, 0), mg = b14Spr(fx, root, "magic5", 0xff7a1e, 0.9, 1.6, 0, 0.7, 0);
  const cm = b14Mat(fx, 0xfff0c0, true, 1), core = b14Mesh(fx, null, G.sph, cm, 0.4, 0.4, 0.4, p.x, gy + 0.7, p.z);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 70], ["st", "star3", "add", 44], ["sp", "spark4", "add", 70], ["fire", "vapor2", "add", 70], ["smoke", "smoke", "norm", 60], ["smk2", "vapor3", "norm", 50]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 30; i++) { const a = dfxRnd(i * 2.3 + 1) * 6.283, rr = 0.15 + dfxRnd(i * 1.7 + 4) * 1.7, h = 0.2 + dfxRnd(i * 3.1 + 6) * 2.2; b13Card(L.fire, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.9, 0.7 + dfxRnd(i + 3) * 1.4, Math.sin(a) * 0.9, T0 + 0.005 + dfxRnd(i * 5.1) * 0.06, 0.55 + dfxRnd(i * 1.9) * 0.25, 0.9 + dfxRnd(i + 8) * 0.7, 1.9 + dfxRnd(i + 9) * 0.8, 1.0, 0.52 + dfxRnd(i + 2) * 0.2, 0.1, 0.82, { rot: a, rspd: 2.0, fo: 0.45, shrink: 0.42, ax: 1, ay: 1.5 }); }
  for (let i = 0; i < 26; i++) { const a = i * 0.2417 + 0.2, v = 6.0 + dfxRnd(i + 3) * 5.0; b13Card(i % 3 === 0 ? L.sp : L.mg, p.x, gy + 0.8, p.z, Math.cos(a) * v, 1.2 + dfxRnd(i + 5) * 3.0, Math.sin(a) * v, T0 + 0.01, 0.42 + dfxRnd(i + 6) * 0.2, i % 3 === 0 ? 0.2 : 0.42, 0.06, 1.0, i % 3 === 0 ? 0.85 : 0.65, i % 3 === 0 ? 0.45 : 0.25, 0.95, { rot: a, rspd: 0.8, fo: 0.35, shrink: 0.55, ax: i % 3 === 0 ? 0.35 : 1, ay: i % 3 === 0 ? 2.6 : 1 }); }
  b14Spray(L.st, p.x, gy + 0.8, p.z, T0, 22, 10.0, [1.0, 0.72, 0.28], [1.0, 0.94, 0.72], 0.34, 0.05, 0.6, 2.2);
  for (let i = 0; i < 16; i++) { const a = dfxRnd(i * 3.7 + 2) * 6.283, rr = 0.4 + dfxRnd(i + 4) * 1.6, h = 0.3 + dfxRnd(i * 2.1 + 7) * 1.5; b13Card(i % 2 ? L.smoke : L.smk2, p.x + Math.cos(a) * rr, gy + h, p.z + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.6 + dfxRnd(i + 6) * 0.9, Math.sin(a) * 0.5, T0 + 0.05 + i * 0.012, 0.85 + dfxRnd(i + 9) * 0.35, 1.0 + dfxRnd(i + 2) * 0.6, 2.1 + dfxRnd(i + 3) * 0.7, 0.28 + dfxRnd(i + 4) * 0.08, 0.27, 0.25, 0.62, { rot: a, rspd: 0.8, fo: 0.55, shrink: 0.35, ax: 1, ay: 1 }); }
  for (let i = 0; i < 18; i++) { const a = dfxRnd(i * 4.3 + 5) * 6.283, v = 3.5 + dfxRnd(i + 3) * 3.5, rr = 0.1; b13Card(L.sp, p.x, gy + 0.5, p.z, Math.cos(a) * v, 2.8 + dfxRnd(i + 5) * 3.2, Math.sin(a) * v, T0 + 0.01 + i * 0.004, 0.6, 0.2, 0.05, 0.34, 0.26, 0.16, 0.95, { rot: a, rspd: 5.0, grav: 7, fo: 0.5, shrink: 0.4 }); }
  b13Card(L.mg, p.x, gy + 0.8, p.z, 0, 0, 0, T0, 0.28, 1.4, 3.4, 1.0, 0.68, 0.22, 0.95, { rot: 0, rspd: 0.6, fo: 0.3, shrink: 0.4 });
  b13Card(L.st, p.x, gy + 0.9, p.z, 0, 0, 0, T0 + 0.005, 0.3, 1.0, 2.5, 1.0, 0.94, 0.66, 0.95, { rot: 0.8, rspd: 1.2, fo: 0.3, shrink: 0.45 });
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.2), o = Math.max(0, 1 - age / 0.6); fl.scale.setScalar(1.0 + k * 3.2); fl.material.opacity = 0.9 * Math.max(0, 1 - age / 0.32); st.scale.setScalar(0.6 + k * 2.3); st.material.opacity = 0.95 * Math.max(0, 1 - age / 0.3); mg.scale.setScalar(1.6 + k * 2.6); mg.material.opacity = 0.85 * Math.max(0, 1 - age / 0.5); core.scale.setScalar(0.4 + k * 1.3); cm.opacity = Math.max(0, 1 - age / 0.26); root.visible = o > 0.01; };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Tejo Guided Salvo (E): low-flying grey missiles with orange exhaust and pale smoke trails; three orange-yellow pulses in an 8 m circle (no dome bubble, no ring).
function b14TejoGuidedSalvo(pts) { try {
  if (!pts || pts.length < 2) return null; const out = [], G = { cyl: b14Cyl(), cone: b14Cone(), sph: b14Sph(), box: b14Box() };
  let delay = 0.55, gap = 0.8, pulses = 3, fly = 0.6;
  try { const S = A18C.salvo; if (S) { fly = Math.min(0.85, Math.max(0.35, Math.hypot(pts[0] - player.x, pts[1] - player.z) / (S.fly || 30))); delay = fly + 0.25; gap = S.gap || 0.8; pulses = S.pulses || 3; } } catch (e) {}
  for (let i = 0; i + 1 < pts.length && i < 4; i += 2) {
    const x = pts[i], z = pts[i + 1], gy = b13Ground(x, z, player.y || 0), T0 = dfxU.value, ttl = delay + gap * (pulses - 1) + 1.3, fx = dfxNew(ttl, x, gy + 0.8, z);
    const L = {}; for (const [k, t, b, m] of [["smoke", "smoke", "norm", 90], ["smk2", "vapor2", "norm", 70], ["fire", "vapor2", "add", 70], ["mg", "magic5", "add", 80], ["sp", "spark4", "add", 60], ["st", "star3", "add", 30]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
    const ox = (player && typeof player.x === "number" ? player.x : x - 8), oz = (player && typeof player.z === "number" ? player.z : z - 8), oy = (player && typeof player.y === "number" ? player.y : gy) + 0.8;
    const ms = []; for (let m = 0; m < 3; m++) { const g = b14Grp(fx, ox, oy, oz); const body = b14Mesh(fx, g, G.cyl, b14Mat(fx, 0x3a3d44, false, 0.98), 0.09, 0.42, 0.09, 0, 0, 0, Math.PI / 2, 0, 0); const tip = b14Mesh(fx, g, G.cone, b14Mat(fx, 0x24262c, false, 0.98), 0.1, 0.22, 0.1, 0, 0, 0.3, Math.PI / 2, 0, 0); const fin = b14Mesh(fx, g, G.box, b14Mat(fx, 0x1c1e24, false, 0.98), 0.22, 0.03, 0.12, 0, 0, -0.16); const ex = b14Mesh(fx, g, G.sph, b14Mat(fx, 0xffa030, true, 0.95), 0.11, 0.11, 0.16, 0, 0, -0.24); const eg = b14Spr(fx, g, "magic5", 0xffa030, 0.85, 0.55, 0, 0, -0.26); g.visible = false; ms.push({ g, ex, eg, start: T0 + m * 0.1 }); }
    for (let pidx = 0; pidx < pulses; pidx++) {
      const bt = T0 + delay + pidx * gap;
      for (let j = 0; j < 26; j++) { const a = dfxRnd(j * 2.7 + pidx * 7 + 1) * 6.283, rr = 0.2 + dfxRnd(j * 1.9 + 4) * 3.1, h = 0.15 + dfxRnd(j * 3.3 + 6) * 1.9; b13Card(L.fire, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.9, 0.7 + dfxRnd(j + 3) * 1.5, Math.sin(a) * 0.9, bt + dfxRnd(j * 5.1) * 0.06, 0.5 + dfxRnd(j * 1.3) * 0.22, 1.0 + dfxRnd(j + 8) * 0.7, 2.0 + dfxRnd(j + 9) * 0.9, 1.0, 0.5 + dfxRnd(j + 2) * 0.22, 0.1, 0.82, { rot: a, rspd: 2.0, fo: 0.45, shrink: 0.42, ax: 1, ay: 1.4 }); }
      for (let j = 0; j < 18; j++) { const a = j * 0.349 + pidx * 0.3, v = 4.2 + dfxRnd(j + pidx * 3 + 2) * 4.0; b13Card(j % 3 === 0 ? L.st : L.mg, x, gy + 0.8, z, Math.cos(a) * v, 1.0 + dfxRnd(j + 4) * 2.2, Math.sin(a) * v, bt + 0.01, 0.42, j % 3 === 0 ? 0.34 : 0.5, 0.07, 1.0, j % 3 === 0 ? 0.9 : 0.72, j % 3 === 0 ? 0.52 : 0.28, 0.94, { rot: a, rspd: 1.4, fo: 0.4, shrink: 0.5 }); }
      b14Spray(L.sp, x, gy + 0.8, z, bt + 0.01, 20, 9.5, [1.0, 0.72, 0.3], [1.0, 0.94, 0.7], 0.28, 0.05, 0.55, 2.0);
      for (let j = 0; j < 10; j++) { const a = dfxRnd(j * 3.1 + pidx * 5 + 3) * 6.283, rr = 0.4 + dfxRnd(j + 4) * 2.0, h = 0.4 + dfxRnd(j * 2.3 + 6) * 1.4; b13Card(j % 2 ? L.smoke : L.smk2, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.6 + dfxRnd(j + 7) * 0.9, Math.sin(a) * 0.5, bt + 0.05 + j * 0.01, 0.85, 1.1 + dfxRnd(j + 9) * 0.5, 2.0 + dfxRnd(j + 2) * 0.5, 0.3, 0.29, 0.28, 0.55, { rot: a, rspd: 0.7, fo: 0.58, shrink: 0.35 }); }
      b13Card(L.mg, x, gy + 0.8, z, 0, 0, 0, bt, 0.26, 1.2, 3.0, 1.0, 0.68, 0.24, 0.9, { rot: 0, rspd: 0.6, fo: 0.3, shrink: 0.4 });
    }
    // trails: low missile path with grey-white smoke puffs and orange exhaust (pre-emitted on each flight)
    for (let m = 0; m < ms.length; m++) { const st0 = ms[m].start; for (let k = 0; k < 14; k++) { const t = k / 14, px = ox + (x - ox) * t, pz = oz + (z - oz) * t, py = oy + (gy + 0.7 - oy) * t + Math.sin(t * 3.14) * 0.25, b = st0 + t * fly * 0.95; b13Card(L.smoke, px, py + 0.05, pz, (dfxRnd(k + m * 3) - 0.5) * 0.5, 0.35 + dfxRnd(k + 2) * 0.4, (dfxRnd(k + 5) - 0.5) * 0.5, b, 0.8, 0.42, 1.25, 0.76, 0.76, 0.78, 0.45, { rot: k * 1.3, rspd: 0.8, fo: 0.6, shrink: 0.25 }); if (k % 2 === 0) b13Card(L.mg, px, py, pz, (dfxRnd(k + m) - 0.5) * 0.3, 0.2, (dfxRnd(k + m + 4) - 0.5) * 0.3, b - 0.02, 0.26, 0.34, 0.52, 1.0, 0.5, 0.12, 0.85, { rot: k * 2.1, rspd: 2.0, fo: 0.4, shrink: 0.5 }); } }
    fx.tick = function (dt, age) { for (let m = 0; m < ms.length; m++) { const mm = ms[m], t = (age - (mm.start - T0)) / fly; mm.g.visible = t > 0 && t < 1.02; if (mm.g.visible) { const k = Math.max(0, Math.min(1, t)), px = ox + (x - ox) * k, pz = oz + (z - oz) * k, py = oy + (gy + 0.65 - oy) * k + Math.sin(k * 3.14) * 0.25; mm.g.position.set(px, py, pz); mm.g.rotation.y = Math.atan2(x - ox, z - oz); mm.eg.material.opacity = 0.75 + 0.2 * Math.sin(age * 30 + m); } } };
    b14Done(fx); out.push(dfxHandle(fx));
  }
  return out; } catch (e) { dfxErr(e); return null; } }
// Tejo Armageddon (X): rolling wave of orange-yellow fireballs with dark/grey smoke and debris along a 26 m lane; no flame wall, no single dome.
function b14TejoArmageddon(p, d) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), T0 = dfxU.value, dx0 = d && d.x != null ? d.x : 0, dz0 = d && d.z != null ? d.z : 1, dl = Math.hypot(dx0, dz0) || 1, dx = dx0 / dl, dz = dz0 / dl, rx = -dz, rz = dx;
  const fx = dfxNew(3.6, p.x + dx * 13, gy + 1.0, p.z + dz * 13), G = { sph: b14Sph() };
  const L = {}; for (const [k, t, b, m] of [["fire", "vapor2", "add", 220], ["mg", "magic5", "add", 70], ["smoke", "smoke", "norm", 150], ["smk2", "vapor3", "norm", 100], ["sp", "spark4", "add", 100], ["st", "star3", "add", 30]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  const waves = 12, W = 7.5;
  for (let i = 0; i < waves; i++) {
    const f = 1.2 + i * 1.75, cx = p.x + dx * f, cz = p.z + dz * f, b = T0 + i * 0.14, sz = 0.95 + 0.3 * dfxRnd(i * 2.1 + 3);
    for (let j = 0; j < 10; j++) { const off = (dfxRnd(i * 3.1 + j * 2.3 + 1) - 0.5) * 0.85 * W, f2 = (dfxRnd(i * 2.7 + j + 4) - 0.5) * 1.4, x = cx + rx * off + dx * f2, z = cz + rz * off + dz * f2, h = 0.18 + dfxRnd(i * 1.9 + j * 1.7 + 6) * 1.7, rr = 0.35 + dfxRnd(i + j * 2.1 + 8) * 0.9;
      b13Card(j === 0 ? L.mg : L.fire, x, gy + h, z, (dfxRnd(i + j + 2) - 0.5) * 1.0, 0.8 + dfxRnd(i * 5 + j + 4) * 1.6, (dfxRnd(i + j + 5) - 0.5) * 1.0, b + dfxRnd(j * 3.1 + i) * 0.06, 0.6 + dfxRnd(i + j + 3) * 0.3, (j === 0 ? 0.8 : 1.0 + rr * 0.8) * sz, (j === 0 ? 1.3 : 1.8 + rr * 1.3) * sz, 1.0, 0.46 + dfxRnd(j + i + 2) * 0.24, 0.08, 0.86, { rot: dfxRnd(i * 7 + j * 3) * 6.3, rspd: 1.6, fo: 0.45, shrink: 0.42, ax: 1, ay: 1.45 }); }
    for (let j = 0; j < 5; j++) { const off = (dfxRnd(i * 3.7 + j * 2.9 + 5) - 0.5) * W, f2 = (dfxRnd(i * 2.3 + j + 7) - 0.5) * 1.4, x = cx + rx * off + dx * f2, z = cz + rz * off + dz * f2, h = 0.4 + dfxRnd(i + j * 3.1 + 3) * 1.2; b13Card(j % 2 ? L.smoke : L.smk2, x, gy + h + 0.8, z, (dfxRnd(i + j + 2) - 0.5) * 0.6, 0.9 + dfxRnd(i * 4 + j + 5) * 1.2, (dfxRnd(i + j + 6) - 0.5) * 0.6, b + 0.04 + j * 0.02, 1.0 + dfxRnd(i + j + 8) * 0.35, 1.2 + dfxRnd(i + j + 9) * 0.5, 2.4 + dfxRnd(i * 3 + j + 2) * 0.6, 0.16 + dfxRnd(i + j + 4) * 0.07, 0.15, 0.14, 0.66, { rot: i + j * 1.3, rspd: 0.7, fo: 0.58, shrink: 0.35 }); }
    for (let j = 0; j < 3; j++) { const off = (dfxRnd(i * 4.3 + j * 2.1 + 2) - 0.5) * W * 0.9, x = cx + rx * off, z = cz + rz * off; b13Card(j === 0 ? L.st : L.sp, x, gy + 0.35 + dfxRnd(i + j + 4) * 1.0, z, rx * (dfxRnd(i + j + 5) - 0.5) * 4.5, 2.4 + dfxRnd(i + j + 6) * 3.2, rz * (dfxRnd(i + j + 5) - 0.5) * 4.5, b + 0.02 + j * 0.01, j === 0 ? 0.32 : 0.55, j === 0 ? 0.16 : 0.22, j === 0 ? 0.36 : 0.05, 1.0, 0.8 + dfxRnd(j + i) * 0.16, 0.32, j === 0 ? 0.7 : 0.92, { rot: i + j, rspd: j === 0 ? 1.2 : 4.0, grav: j === 0 ? 0 : 7, fo: 0.45, shrink: 0.42 }); }
    b13Card(L.fire, cx, gy + 0.65, cz, 0, 0, 0, b, 0.3, (0.7 + 0.25 * sz), (1.5 + 0.45 * sz), 1.0, 0.58, 0.18, 0.86, { rot: i * 1.1, rspd: 0.6, fo: 0.3, shrink: 0.4 });
  }
  fx.tick = function (dt, age) { };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// Tejo Guided Salvo (E) real-path visuals: low-flying grey missiles with orange exhaust and smoke trails, synced with a18Salvo pulse impacts.
function b14TejoSalvoVisual(p) { try {
  if (!p) return null; const to = dfxPP(p), ox = (typeof player !== "undefined" && player) ? player.x : to.x - 8, oz = (typeof player !== "undefined" && player) ? player.z : to.z - 8, oy = (typeof player !== "undefined" && player && Number.isFinite(player.y) ? player.y : b13Ground(ox, oz, 0)) + 0.86;
  const gy = b13Ground(to.x, to.z, 0), dx = to.x - ox, dz = to.z - oz, dist = Math.hypot(dx, dz) || 1, S = (typeof A18C !== "undefined" && A18C.salvo) || { fly: 30, wind: 1.25, pulses: 3, gap: 0.8 };
  const flight = dist / (S.fly || 30), fly = Math.max(0.38, Math.min(0.62, flight + 0.25)), delay = flight + (S.wind || 1.25), gap = S.gap || 0.8, pulses = Math.min(4, S.pulses || 3), T0 = dfxU.value, ttl = delay + gap * (pulses - 1) + 1.0;
  const fx = dfxNew(ttl, to.x, gy + 0.8, to.z); const G = { cyl: b14Cyl(), cone: b14Cone(), sph: b14Sph(), box: b14Box() };
  const L = {}; for (const [k, t, b, m] of [["smoke", "smoke", "norm", 64], ["smk2", "vapor2", "norm", 52], ["mg", "magic5", "add", 56], ["fire", "vapor2", "add", 40], ["sp", "spark4", "add", 36]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  const bodyC = b14Mat(fx, 0x4a4e56, false, 0.98), darkC = b14Mat(fx, 0x2a2d33, false, 0.98), exC = b14Mat(fx, 0xffa030, true, 0.95);
  const ms = [];
  for (let m = 0; m < pulses; m++) {
    const bt = T0 + delay + m * gap, st0 = bt - fly, g = b14Grp(fx, ox, oy, oz);
    b14Mesh(fx, g, G.cyl, bodyC, 0.1, 0.46, 0.1, 0, 0, 0, Math.PI / 2, 0, 0);
    b14Mesh(fx, g, G.cone, darkC, 0.11, 0.24, 0.11, 0, 0, 0.33, Math.PI / 2, 0, 0);
    b14Mesh(fx, g, G.box, darkC, 0.26, 0.035, 0.13, 0, 0, -0.17);
    b14Mesh(fx, g, G.sph, exC, 0.12, 0.12, 0.18, 0, 0, -0.27);
    b14Spr(fx, g, "magic5", 0xffa030, 0.9, 0.62, 0, 0, -0.3); b14Spr(fx, g, "star3", 0xffffe0, 0.7, 0.26, 0, 0, -0.32);
    g.visible = false; ms.push({ g, bt, st0 });
  }
  for (let m = 0; m < ms.length; m++) {
    const st0 = ms[m].st0;
    for (let k = 0; k < 12; k++) { const t = k / 12, x = ox + dx * t + (dfxRnd(k + m * 5 + 1) - 0.5) * 0.22, z = oz + dz * t + (dfxRnd(k + m * 7 + 3) - 0.5) * 0.22, y = oy + (gy + 0.62 - oy) * t + Math.sin(t * 3.14) * 0.22, b = st0 + t * fly * 0.94;
      b13Card(L.smoke, x, y + 0.04, z, (dfxRnd(k + m * 3) - 0.5) * 0.4, 0.32 + dfxRnd(k + 2) * 0.35, (dfxRnd(k + m + 5) - 0.5) * 0.4, b, 0.88, 0.46, 1.35, 0.62, 0.6, 0.58, 0.5, { rot: k * 1.3, rspd: 0.8, fo: 0.6, shrink: 0.25 });
      if (k % 2 === 0) b13Card(L.mg, x, y, z, 0, 0.15, 0, b - 0.02, 0.28, 0.36, 0.6, 1.0, 0.5, 0.12, 0.88, { rot: k * 2.1, rspd: 2.0, fo: 0.4, shrink: 0.5 });
      if (k % 3 === 0) b13Card(L.smk2, x, y + 0.1, z, 0, 0.3, 0, b + 0.02, 0.95, 0.7, 1.6, 0.7, 0.68, 0.66, 0.34, { rot: k * 0.9, rspd: 0.5, fo: 0.55, shrink: 0.3 });
      if (k % 3 === 1) b13Card(L.sp, x, y, z, (dfxRnd(k + m + 2) - 0.5) * 2.4, (dfxRnd(k + m + 4) - 0.5) * 1.6, (dfxRnd(k + m + 6) - 0.5) * 2.4, b, 0.24, 0.13, 0.04, 1.0, 0.7, 0.3, 0.9, { rspd: 3.6, grav: 3, fo: 0.4, shrink: 0.4 });
    }
  }
  fx.tick = function (dt, age) { const now = dfxU.value; for (let m = 0; m < ms.length; m++) { const mm = ms[m], t = (now - mm.st0) / fly; mm.g.visible = t > 0 && t < 1.02; if (mm.g.visible) { const k = Math.max(0, Math.min(1, t)), x = ox + dx * k, z = oz + dz * k, y = oy + (gy + 0.62 - oy) * k + Math.sin(k * 3.14) * 0.22; mm.g.position.set(x, y, z); mm.g.rotation.y = Math.atan2(dx, dz); mm.g.rotation.z = Math.sin(age * 14 + m) * 0.08; } } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Tejo Armageddon (X) single strike explosion (used per a18ArmagBoom call): orange-yellow fireball, dark/grey smoke, flying embers; cheap for many strikes.
function b14TejoArmagBoom(x, gy, z, size) { try {
  if (!Number.isFinite(gy)) gy = b13Ground(x, z, 0);
  const sz = Math.max(0.55, Math.min(1.45, Number(size) || 0.82)), T0 = dfxU.value, fx = dfxNew(0.9, x, gy + 0.85, z), G = { sph: b14Sph() };
  const root = b14Grp(fx, x, gy + 0.18, z); fx.centerObj = root;
  const fl = b14Spr(fx, root, "flare1", 0xffb43c, 0.92, 0.95 * sz, 0, 0.72, 0), st = b14Spr(fx, root, "star3", 0xffffe0, 0.88, 0.56 * sz, 0, 0.72, 0), mg = b14Spr(fx, root, "magic5", 0xff7a1e, 0.85, 1.45 * sz, 0, 0.62, 0);
  const cm = b14Mat(fx, 0xffd27a, true, 0.88), core = b14Mesh(fx, null, G.sph, cm, 0.34 * sz, 0.34 * sz, 0.34 * sz, x, gy + 0.68, z);
  const fire = dfxLayer(fx, "vapor2", "add", "bill", 24, false), smoke = dfxLayer(fx, "smoke", "norm", "bill", 22, false), sp = dfxLayer(fx, "spark4", "add", "bill", 16, false);
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.2 + dfxRnd(i * 2.1 + 3) * 0.5, rr = (0.25 + dfxRnd(i * 1.7 + 5) * 0.9) * sz, h = (0.18 + dfxRnd(i * 3.1 + 4) * 1.1) * sz; b13Card(fire, x + Math.cos(a) * rr, gy + h, z + Math.sin(a) * rr, Math.cos(a) * 0.5, 0.5 + dfxRnd(i + 2) * 0.8, Math.sin(a) * 0.5, T0 + dfxRnd(i * 2.3) * 0.05, 0.42 + dfxRnd(i + 7) * 0.22, (0.9 + dfxRnd(i + 6) * 0.5) * sz, (1.8 + dfxRnd(i + 8) * 0.5) * sz, 1.0, 0.5 + dfxRnd(i + 2) * 0.2, 0.1, 0.86, { rot: a, rspd: 1.8, fo: 0.45, shrink: 0.45, ax: 1, ay: 1.45 }); }
  for (let i = 0; i < 6; i++) { const a = dfxRnd(i * 3.3 + 7) * 6.283, rr = (0.3 + dfxRnd(i + 2) * 0.9) * sz, h = (0.4 + dfxRnd(i * 2.1 + 6) * 1.0) * sz; b13Card(smoke, x + Math.cos(a) * rr, gy + h + 0.5, z + Math.sin(a) * rr, Math.cos(a) * 0.35, 0.6 + dfxRnd(i + 4) * 0.8, Math.sin(a) * 0.35, T0 + 0.04 + i * 0.012, 0.82 + dfxRnd(i * 1.3 + 2) * 0.25, (1.0 + dfxRnd(i + 5) * 0.4) * sz, (2.0 + dfxRnd(i + 3) * 0.5) * sz, 0.24 + dfxRnd(i + 9) * 0.08, 0.22, 0.2, 0.66, { rot: a, rspd: 0.7, fo: 0.58, shrink: 0.4 }); }
  b14Spray(sp, x, gy + 0.6, z, T0 + 0.01, 10, 7.5, [1.0, 0.74, 0.3], [1.0, 0.9, 0.6], 0.3 * sz, 0.05, 0.55, 2.2);
  b13Card(fire, x, gy + 0.7, z, 0, 0, 0, T0, 0.24, 0.95 * sz, 2.3 * sz, 1.0, 0.6, 0.18, 0.9, { rot: 0, rspd: 0.6, fo: 0.3, shrink: 0.45 });
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.24), o = Math.max(0, 1 - age / 0.62); fl.scale.setScalar((0.95 + k * 2.4) * sz); fl.material.opacity = 0.9 * Math.max(0, 1 - age / 0.34); st.scale.setScalar((0.56 + k * 1.8) * sz); st.material.opacity = 0.9 * Math.max(0, 1 - age / 0.3); mg.scale.setScalar((1.45 + k * 2.1) * sz); mg.material.opacity = 0.8 * Math.max(0, 1 - age / 0.5); core.scale.setScalar((0.34 + k * 0.85) * sz); cm.opacity = 0.88 * Math.max(0, 1 - age / 0.28); root.visible = o > 0.01; };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// KAY/O FLASH/drive (Q): small dark metal canister with blue light bands; detonates into a brief white-hot flash with cyan-blue fringe / lens-flare burst (no orange, no flat ring).
function b14KayoFlash(p, size) { try {
  p = dfxPP ? dfxPP(p) : p; const T0 = dfxU.value, S = (size || 7) / 7, fx = dfxNew(0.62, p.x, p.y, p.z), G = { sph: b14Sph() };
  const root = b14Grp(fx, p.x, p.y, p.z); fx.centerObj = root;
  const core = b14Spr(fx, root, "star3", 0xffffff, 1, 0.6 * S, 0, 0, 0), flare = b14Spr(fx, root, "flare1", 0xdff4ff, 0.95, 1.1 * S, 0, 0, 0), gl = b14Spr(fx, root, "magic5", 0x6cc6ff, 0.9, 1.8 * S, 0, 0, 0), gl2 = b14Spr(fx, root, "magic5", 0x3a9cff, 0.7, 2.8 * S, 0, 0, 0);
  const cm = b14Mat(fx, 0xffffff, true, 1), c = b14Mesh(fx, root, G.sph, cm, 0.2 * S, 0.2 * S, 0.2 * S, 0, 0, 0);
  const L = {}; for (const [k, t, b, m] of [["st", "star3", "add", 40], ["mg", "magic5", "add", 50], ["sp", "spark4", "add", 46], ["vr", "vs_spark", "add", 24], ["smk", "vapor2", "norm", 20]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  // cyan-blue lens-flare rays (long thin cross + backlight streaks) and radial white-blue streaks
  for (let i = 0; i < 14; i++) { const a = i * 0.4488 + 0.15, v = (5.5 + dfxRnd(i + 2) * 5.5) * S; b13Card(i % 2 ? L.mg : L.st, p.x, p.y, p.z, Math.cos(a) * v, Math.sin((dfxRnd(i + 3) - 0.5) * 0.7) * v * 0.6, Math.sin(a) * v, T0 + 0.004 + i * 0.003, 0.34, 0.44 * S, 0.05, i % 3 === 0 ? 0.72 : 1.0, i % 3 === 0 ? 0.92 : 0.98, 1.0, 0.95, { rot: a, rspd: 0.7, fo: 0.3, shrink: 0.58, ax: 0.3, ay: 2.6 }); }
  for (let i = 0; i < 36; i++) { const a = dfxRnd(i * 2.7 + 1) * 6.283, e = (dfxRnd(i * 3.3 + 4) - 0.5) * 1.6, v = (7.0 + dfxRnd(i * 1.9 + 6) * 9.0) * S, ce = Math.cos(e), sx = Math.cos(a) * ce, sy = Math.sin(e), sz = Math.sin(a) * ce, c2 = i % 4 === 0 ? [1.0, 0.98, 0.82] : (i % 2 ? [0.55, 0.86, 1.0] : [0.86, 0.96, 1.0]); b13Card(i % 3 === 0 ? L.st : L.sp, p.x, p.y, p.z, sx * v, sy * v, sz * v, T0 + 0.005, 0.38 + dfxRnd(i) * 0.16, 0.22, 0.04, i % 4 === 0 ? 1.0 : c2[0], i % 4 === 0 ? 0.95 : c2[1], i % 4 === 0 ? 0.7 : c2[2], 0.95, { rot: a, rspd: 3.0, fo: 0.38, shrink: 0.55, ax: 0.6, ay: 2.2 }); }
  b14Spray(L.vr, p.x, p.y, p.z, T0 + 0.005, 26, 11.0 * S, [0.72, 0.92, 1.0], [1.0, 0.98, 0.86], 0.26 * S, 0.05, 0.55, 1.4);
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3, rr = 0.4 * S; b13Card(L.smk, p.x + Math.cos(a) * rr, p.y + (dfxRnd(i + 2) - 0.5) * 0.5 * S, p.z + Math.sin(a) * rr, Math.cos(a) * 1.2 * S, 0.3, Math.sin(a) * 1.2 * S, T0 + 0.02 + i * 0.004, 0.42, 0.7 * S, 1.5 * S, 0.78, 0.86, 0.96, 0.3, { rot: a, rspd: 1.0, fo: 0.5, shrink: 0.4 }); }
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.2), die = Math.max(0, 1 - age / 0.62); core.scale.setScalar((0.6 + k * 4.6) * S); core.material.opacity = Math.max(0, 1 - age / 0.25); flare.scale.setScalar((1.1 + k * 4.0) * S); flare.material.opacity = 0.95 * Math.max(0, 1 - age / 0.28); gl.scale.setScalar((1.8 + k * 5.5) * S); gl.material.opacity = 0.9 * Math.max(0, 1 - age / 0.44); gl2.scale.setScalar((2.8 + k * 7.0) * S); gl2.material.opacity = 0.68 * Math.max(0, 1 - age / 0.55); c.scale.setScalar((0.2 + k * 1.2) * S); cm.opacity = Math.max(0, 1 - age / 0.22); root.visible = die > 0.01; };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// KAY/O FLASH/drive canister flight: dark metal canister with cyan-blue bands, arcs from the hand to the target, then calls the pop and spawns the white-cyan flash burst.
function b14KayoOrb(p, delay, fn, hide, fly) { try {
  if (typeof J === "undefined" || !J || J.pick !== "KAY/O" || hide || fly || typeof fn !== "function" || !p) return null;
  const P = dfxPP(p), d = Math.max(0.2, +delay || 0.6), T0 = dfxU.value, fx = dfxNew(d + 0.9, P.x, P.y + 0.5, P.z), G = { sph: b14Sph(), cyl: b14Cyl() };
  let ox = -Math.sin(yaw), oz = -Math.cos(yaw), ey = (player.y || 0) + 1.35; let from = { x: player.x + ox * 0.7, y: ey - 0.15, z: player.z + oz * 0.7 };
  const grp = b14Grp(fx, from.x, from.y, from.z); fx.centerObj = grp;
  const bodyM = b14Mat(fx, 0x252f42, false, 0.98), darkM = b14Mat(fx, 0x10161f, false, 0.98), bandM = b14Mat(fx, 0x4fc4ff, true, 0.95), ledM = b14Mat(fx, 0xcfefff, true, 1);
  b14Mesh(fx, grp, G.sph, bodyM, 0.2, 0.24, 0.2, 0, 0, 0);
  b14Mesh(fx, grp, G.cyl, bandM, 0.205, 0.05, 0.205, 0, 0.085, 0); b14Mesh(fx, grp, G.cyl, bandM, 0.205, 0.034, 0.205, 0, -0.085, 0);
  b14Mesh(fx, grp, G.cyl, darkM, 0.11, 0.15, 0.11, 0, 0.26, 0); b14Mesh(fx, grp, G.sph, ledM, 0.062, 0.062, 0.062, 0, 0.35, 0);
  b14Mesh(fx, grp, G.cyl, darkM, 0.14, 0.03, 0.14, 0, -0.13, 0);
  const gl = b14Spr(fx, grp, "magic5", 0x62c8ff, 0.8, 0.72, 0, 0, 0), gl2 = b14Spr(fx, grp, "magic5", 0x3a9cff, 0.5, 1.05, 0, 0, 0);
  const tr = dfxLayer(fx, "magic5", "add", "bill", 44, true), sp = dfxLayer(fx, "spark4", "add", "bill", 40, true), arc = dfxLayer(fx, "arc1", "add", "bill", 30, true);
  fx._ne = 0; fx._pop = false; const to = { x: P.x, y: P.y + 1.1, z: P.z };
  fx.tick = function (dt, age) { const k = Math.min(1, age / d); grp.position.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + Math.sin(k * 3.14159) * 0.55, from.z + (to.z - from.z) * k); grp.rotation.x += dt * 7; grp.rotation.z += dt * 4; grp.visible = age < d;
    fx._ne -= dt; if (fx._ne <= 0 && age < d) { fx._ne = 0.035; const s = dfxU.value, q = grp.position; for (let i = 0; i < 2; i++) { b13E(i ? tr : sp, q.x, q.y, q.z, (dfxRnd(age * 17 + i) - 0.5) * 0.5, 0.1, (dfxRnd(age * 19 + i) - 0.5) * 0.5, 0.3, 0.22, 0.44, 0.38, 0.78, 1.0, 0.8, { rot: age * 4 + i, rspd: 2.4, fo: 0.45, shrink: 0.5 }); } if (Math.sin(age * 26) > 0.4) b13E(arc, q.x, q.y, q.z, (dfxRnd(age * 23) - 0.5) * 0.8, 0.3, (dfxRnd(age * 29) - 0.5) * 0.8, 0.22, 0.26, 0.5, 0.4, 0.78, 1.0, 0.82, { rot: age * 3, rspd: 2.8, fo: 0.45, shrink: 0.5 }); }
    if (age >= d && !fx._pop) { fx._pop = true; grp.visible = false; try { fn(); } catch (e) {} try { const fp = { x: P.x, y: P.y + 1.3, z: P.z }; const g = b9Burst(fp, 0xcfefff, 9.0, 0.55, { hot: 0xffffff }); } catch (e) {} b14KayoFlash({ x: P.x, y: P.y + 1.3, z: P.z }, 9.0); }
  };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

// B14 Vyse look pass: dark gunmetal / liquid-metal with violet-magenta seams (details in each builder).
var B14_VY_SHEAR_FS = "uniform float uT;uniform float uP;uniform float uSeed;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float grain=n(vUv*vec2(34.0,14.0));float brush=n(vec2(vUv.x*46.0,vUv.y*7.0+uSeed));vec3 pew=vec3(0.19,0.21,0.25),dark=vec3(0.06,0.07,0.09),sil=vec3(0.5,0.54,0.6);vec3 col=mix(dark,pew,0.35+0.5*grain);col=mix(col,sil,brush*0.22*clamp(1.0-vUv.y*0.4,0.0,1.0));float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.3);col+=vec3(0.24,0.2,0.42)*f*0.35;float seam=0.0;float sv=abs(fract(vUv.x*6.0+n(vec2(vUv.x*5.0,vUv.y*3.0+uSeed))*0.4)-0.5);seam+=pow(max(0.0,1.0-sv*2.0),22.0)*(0.45+0.55*n(vec2(vUv.x*11.0+uSeed,vUv.y*2.0-uT*0.4)));float sh=abs(fract(vUv.y*2.5+vUv.x*1.0+n(vec2(vUv.x*4.0,uT*0.2+uSeed))*0.3+uSeed)-0.5);seam+=pow(max(0.0,1.0-sh*2.0),26.0)*0.8;seam*=smoothstep(0.0,0.12,vUv.y);col+=mix(vec3(0.66,0.28,0.94),vec3(0.94,0.38,0.82),n(vUv*7.0+uSeed))*(seam*1.0+0.07*smoothstep(0.55,0.95,grain));float top=1.0-smoothstep(0.0,0.045,vUv.y);col+=vec3(0.72,0.46,0.96)*top*0.48;float a=clamp(0.97-0.1*f,0.0,1.0)*(1.0-uP);gl_FragColor=vec4(col,a);}";
function b14VyShear(p, yaw, len, seconds) { try {
  p = dfxPP(p); const L = Math.max(1.5, len || 6), H = 2.5, ttl = Math.max(1.2, seconds || 8), T0 = dfxU.value, Y = yaw || 0, gy = b13Ground(p.x, p.z, p.y);
  const dx = -Math.sin(Y), dz = -Math.cos(Y), rx = Math.cos(Y), rz = -Math.sin(Y), cx = p.x, cz = p.z;
  const fx = dfxNew(ttl, cx, gy + H * 0.5, cz);
  const root = b14Grp(fx, p.x - rx * L * 0.5, gy, p.z - rz * L * 0.5); root.rotation.y = Y;
  // jagged dark-metal wall geometry (thin closed slab, shard profile along the top edge)
  const pos = [], uv = [], ind = [], thick = 0.09, N = 34, prof = [];
  for (let i = 0; i <= N; i++) { const u = i / N, x = u * L, base = H * (0.62 + 0.22 * dfxRnd(i * 2.7 + 3) + (i % 3 === 0 ? 0.16 * dfxRnd(i + 5) : 0)); prof.push(base); }
  for (let side = 0; side < 2; side++) { const zoff = side ? thick : -thick, off = side ? N * 2 + 2 : 0;
    for (let i = 0; i <= N; i++) { const u = i / N, x = u * L, top = prof[i], tp = Math.abs(i - N / 2) / (N / 2), lean = (0.06 + 0.05 * Math.sin(i * 1.7)) * (i % 2 ? 1 : -1);
      pos.push(x, 0, zoff, x + lean, top * (0.86 + 0.14 * Math.abs(Math.sin(i * 2.1))), zoff); uv.push(u, 0, u, 1);
      if (i < N) { const k = off + i * 2; ind.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  }
  for (let i = 0; i <= N; i++) { const u = i / N, x = u * L, top = prof[i];
    if (i === 0 || i === N) { const k = pos.length / 3; pos.push(x, 0, -thick, x, 0, thick, x, top, thick, x, 0, thick); uv.push(u, 0, u, 0, u, 1, u, 0); if (i === 0) ind.push(k, k + 1, k + 2); else ind.push(k + 1, k, k + 2); }
    const k2 = pos.length / 3; pos.push(x, 0, -thick, x, 0, thick, x, top, thick, x, 0, thick); uv.push(u, 0, u, 0, u, 1, u, 0);
    if (i === N) { ind.push(k2, k2 + 1, k2 + 2); } else { const k3 = pos.length / 3; pos.push(x, 0, thick, x, 0, -thick, x, top, -thick); uv.push(u, 0, u, 0, u, 1); }
  }
  // close the side faces properly with separate quad strips (front face z=-t, back z=+t, plus edge caps)
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ind); geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: dfxU, uP: { value: 0 }, uSeed: { value: 1.37 } }, vertexShader: "varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}", fragmentShader: B14_VY_SHEAR_FS, transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.NormalBlending });
  const wall = new THREE.Mesh(geo, mat); wall.renderOrder = 2; wall.raycast = function () {}; root.add(wall);
  // 3D thorn spikes on the jagged top + shards at the base + seam crystals
  const G = { cone: b14Cone(), cyl: b14Cyl(), box: b14Box() };
  const metalM = b14Mat(fx, 0x262a33, false, 0.98), darkM = b14Mat(fx, 0x14161c, false, 0.98), silM = b14Mat(fx, 0x5a606e, false, 0.95), seamM = b14Mat(fx, 0x9a46e6, true, 0.85), magM = b14Mat(fx, 0xe64cc0, true, 0.8), whM = b14Mat(fx, 0xc8bce8, true, 0.9);
  const spikes = []; for (let i = 0; i < 13; i++) { const u = 0.04 + 0.92 * (i / 12), x = u * L, h = 0.45 + dfxRnd(i * 3.3 + 7) * 0.75, w = 0.14 + dfxRnd(i + 4) * 0.1; const top = prof[Math.round(u * N)];
    const s = b14Mesh(fx, root, G.cone, i % 4 === 0 ? silM : metalM, w, h, w * 0.7, x, top + h * 0.36, (i % 2 ? 0.04 : -0.04), (i % 2 ? 1 : -1) * 0.14, 0, (i % 3 - 1) * 0.2); spikes.push(s);
    b14Mesh(fx, s, G.cone, i % 3 === 0 ? magM : seamM, w * 0.24, h * 0.7, w * 0.2, 0, h * 0.12, 0.4); }
  for (let i = 0; i < 9; i++) { const x = 0.2 + dfxRnd(i * 2.9 + 5) * (L - 0.4), side = i % 2 ? 1 : -1, h = 0.28 + dfxRnd(i + 3) * 0.38; b14Mesh(fx, root, G.cone, i % 3 === 0 ? seamM : darkM, 0.12, h, 0.1, x, h * 0.4, side * 0.16, side * 0.42, 0, (dfxRnd(i + 6) - 0.5) * 0.3); }
  // vertical seam glow strips embedded on the face and pulsing light cards
  const seamL = dfxLayer(fx, "vapor2", "add", "bill", 44, false), mgL = dfxLayer(fx, "magic5", "add", "bill", 36, false), spL = dfxLayer(fx, "arc1", "add", "bill", 30, false);
  for (let i = 0; i < 10; i++) { const u = 0.06 + 0.88 * (i / 9), x = u * L, wxp = p.x - rx * L * 0.5 + rx * x + dx * (i % 2 ? 0.06 : -0.06), wzp = p.z - rz * L * 0.5 + rz * x + dz * (i % 2 ? 0.06 : -0.06), h = prof[Math.round(u * N)];
    b13Card(i % 2 ? seamL : spL, wxp, gy + h * 0.45, wzp, 0, 0.06, 0, T0 + 0.05 + i * 0.02, ttl * 0.9, 0.16, 0.66, 0.68, 0.34, 0.98, 0.6, { rot: i * 1.3, rspd: 0.4, fo: 0.5, shrink: 0.1 });
    if (i % 2 === 0) b13Card(mgL, wxp, gy + h * 0.62, wzp, 0, 0.05, 0, T0 + 0.04 + i * 0.03, ttl * 0.8, 0.36, 0.9, 1.0, 0.42, 0.86, 0.42, { rot: i * 0.7, rspd: 0.3, fo: 0.55, shrink: 0.1 }); }
  for (let i = 0; i < 12; i++) { const u = dfxRnd(i * 2.7 + 2), x = p.x - rx * L * 0.5 + rx * (u * L), z = p.z - rz * L * 0.5 + rz * (u * L); b13Card(mgL, x + (dfxRnd(i + 4) - 0.5) * 0.3, gy + 0.1 + dfxRnd(i * 1.9 + 5) * 0.6, z + (dfxRnd(i + 7) - 0.5) * 0.3, 0, 0.5 + dfxRnd(i + 3) * 0.7, 0, T0 + 0.1 + i * 0.04, 1.6 + dfxRnd(i + 6) * 0.7, 0.16, 0.42, 0.72, 0.34, 1.0, 0.75, { rot: i * 1.7, rspd: 1.2, fo: 0.45, shrink: 0.35 }); }
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.46), e = 1 - Math.pow(1 - grow, 3), die = Math.max(0, Math.min(1, (ttl - age) / 0.45)); const sc = Math.max(0.02, e * die); root.scale.set(1, Math.max(0.02, sc), 1); mat.uniforms.uP.value = Math.max(0, 1 - die); root.visible = sc > 0.01; };
  fx.doneFns = [function () { try { mat.dispose(); geo.dispose(); } catch (e) {} }];
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Razorvine: low spreading tangle of dark metal thorns and liquid-metal vines across a 6.25 m area with violet-magenta seams (no orange vein bed).
function b14VyRazorvine(p, r, seconds) { try {
  p = dfxPP(p); const R = Math.max(3, r || 6.25), ttl = Math.max(1.2, seconds || 30), T0 = dfxU.value, gy = b13Ground(p.x, p.z, p.y);
  const fx = dfxNew(ttl, p.x, gy + 0.7, p.z), root = b14Grp(fx, p.x, gy, p.z); root.userData.kad = 1; fx.centerObj = root;
  const G = { cone: b14Cone(), cyl: b14Cyl(), box: b14Box(), sph: b14Sph() };
  const metalM = b14Mat(fx, 0x242832, false, 0.98), darkM = b14Mat(fx, 0x12151b, false, 0.98), silM = b14Mat(fx, 0x5c6270, false, 0.95), seamM = b14Mat(fx, 0x943ee0, true, 0.85), magM = b14Mat(fx, 0xe04ab8, true, 0.8), whM = b14Mat(fx, 0xbfb3dc, true, 0.88);
  // dark metallic ground sheen patches (no orange cracks, no ring)
  const gd = dfxLayer(fx, "smoke", "norm", "ground", 46, false), gv = dfxLayer(fx, "magic5", "add", "ground", 30, false), gc = dfxLayer(fx, "vapor3", "norm", "ground", 30, false);
  for (let i = 0; i < 40; i++) { const a = i * 2.3999 + 0.3, rr = R * 0.86 * Math.sqrt((i + 0.5) / 40), x = Math.cos(a) * rr, z = Math.sin(a) * rr, sz = R * (0.28 + 0.22 * dfxRnd(i * 1.7 + 2));
    dfxGroundAdd(i % 2 ? gd : gc, p.x + x, gy + 0.045 + (i % 3) * 0.004, p.z + z, T0 + 0.02 + i * 0.012, ttl * 0.96, sz, sz * 1.45, 0.09, 0.1, 0.14, 0.62, { rot: dfxRnd(i * 5.1) * 6.3 }); }
  // low liquid-metal thorn tangle: curved chains of tapered dark cones radiating and crossing over the bed
  const thorns = [];
  for (let i = 0; i < 34; i++) {
    const a0 = i * 2.399963 + 0.2, r0 = R * (0.12 + 0.76 * dfxRnd(i * 2.3 + 1)), ox = Math.cos(a0) * r0, oz = Math.sin(a0) * r0, dir = a0 + (dfxRnd(i * 3.7 + 4) - 0.5) * 2.4, segs = 4;
    const base = new THREE.Group(); base.position.set(ox, 0, oz); base.rotation.y = dir; root.add(base);
    for (let j = 0; j < segs; j++) { const u = j / segs, len = (0.75 + 0.5 * dfxRnd(i + j * 2.1 + 6)) * (R / 6.25), h = 0.95 - u * 0.45, curl = Math.sin(u * 3.14 + i) * 0.35 + 0.25;
      const m = b14Mesh(fx, base, G.cone, j === segs - 1 ? silM : (i % 4 === 0 ? metalM : darkM), 0.14 + 0.1 * (1 - u), len * 1.5, 0.12 + 0.08 * (1 - u), 0, 0.35 + u * 0.75, u * 1.5 * (R / 6.25), -0.95 - curl * 0.2, 0, 0);
      m.rotation.x = -1.05 - curl * 0.35; thorns.push({ m, d: i * 0.008 + j * 0.012, h: 0.14 + 0.1 * (1 - u), len: len * 1.5 });
      // violet-magenta glowing seam running along the top of each thorn
      if (j < segs - 1) { const sm = b14Mesh(fx, base, G.cone, (i + j) % 3 === 0 ? magM : seamM, 0.045, len * 1.1, 0.04, 0, 0.48 + u * 0.8, u * 1.45 * (R / 6.25) - 0.05, -1.05 - curl * 0.35, 0, 0); thorns.push({ m: sm, d: i * 0.008 + j * 0.012 + 0.01, h: 0.045, len: len * 1.1 }); }
    }
    // bright tip glint
    const tip = b14Spr(fx, base, "magic5", i % 3 === 0 ? 0xd85cc0 : 0x8f4fe0, 0.38, 0.5 + 0.2 * dfxRnd(i + 3), 0, 0.95, segs * 1.45 * (R / 6.25));
    thorns.push({ m: tip, d: i * 0.008 + 0.04, spr: 1 });
  }
  // thin twisted metal vines / cables snaking low across the bed with violet seam glow
  const vineM = b14Mat(fx, 0x343944, false, 0.96), vine2M = b14Mat(fx, 0x1e2129, false, 0.96);
  for (let i = 0; i < 9; i++) { const a0 = i * 0.698 + 0.15, pts = []; for (let j = 0; j <= 8; j++) { const u = j / 8, rr = R * 0.9 * u, a = a0 + Math.sin(u * 5.2 + i * 1.3) * 0.32; pts.push([Math.cos(a) * rr, 0.12 + Math.abs(Math.sin(u * 7 + i)) * 0.32, Math.sin(a) * rr]); }
    for (let j = 0; j < 8; j++) { const a = pts[j], b = pts[j + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, mz = (a[2] + b[2]) / 2, ddx = b[0] - a[0], ddy = b[1] - a[1], ddz = b[2] - a[2], len = Math.hypot(ddx, ddy, ddz), yw = Math.atan2(ddx, ddz), pitch = Math.atan2(ddy, Math.hypot(ddx, ddz));
      const m = b14Mesh(fx, root, G.cyl, i % 2 ? vineM : vine2M, 0.075 * (1 - j * 0.06), len * 1.15, 0.075 * (1 - j * 0.06), mx, my, mz, Math.PI / 2 - pitch, yw, 0); thorns.push({ m, d: 0.06 + i * 0.018 + j * 0.02, s0: 0.075 * (1 - j * 0.06), sy: len * 1.15 });
      if (j % 2 === 0) { const sv = b14Mesh(fx, root, G.cyl, (i + j) % 3 === 0 ? magM : seamM, 0.022 * (1 - j * 0.06), len * 0.95, 0.022 * (1 - j * 0.06), mx, my + 0.075, mz, Math.PI / 2 - pitch, yw, 0); thorns.push({ m: sv, d: 0.06 + i * 0.018 + j * 0.02 + 0.012, s0: 0.022 * (1 - j * 0.06), sy: len * 0.95 }); }
    } }
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 70], ["st", "star3", "add", 26], ["sp", "spark4", "add", 44], ["arc", "arc1", "add", 34], ["sm", "smoke", "norm", 44]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 34; i++) { const a = dfxRnd(i * 2.7 + 1) * 6.283, rr = R * 0.85 * Math.sqrt(dfxRnd(i * 1.9 + 4)), x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr, y = gy + 0.12 + dfxRnd(i + 3) * 0.5; b13Card(i % 4 === 0 ? L.st : L.mg, x, y, z, Math.cos(a) * 0.25, 0.4 + dfxRnd(i + 5) * 0.5, Math.sin(a) * 0.25, T0 + 0.05 + dfxRnd(i + 6) * 0.5, 1.4 + dfxRnd(i + 7) * 0.9, 0.18, 0.42, i % 3 === 0 ? 1.0 : 0.62, i % 3 === 0 ? 0.4 : 0.32, i % 3 === 0 ? 0.86 : 1.0, 0.7, { rot: a, rspd: 1.4, fo: 0.45, shrink: 0.4 }); }
  for (let i = 0; i < 26; i++) { const a = dfxRnd(i * 4.1 + 2) * 6.283, rr = R * (0.2 + 0.62 * dfxRnd(i + 4)), x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr; b13Card(i % 2 ? L.sp : L.arc, x, gy + 0.15 + dfxRnd(i + 6) * 0.45, z, Math.cos(a) * 0.6, 0.7 + dfxRnd(i + 8) * 0.9, Math.sin(a) * 0.6, T0 + 0.08 + dfxRnd(i + 5) * 0.6, 0.7 + dfxRnd(i + 3) * 0.4, 0.18, 0.04, i % 2 ? 0.78 : 0.64, i % 2 ? 0.4 : 0.34, 1.0, 0.85, { rot: a, rspd: 3.0, fo: 0.45, shrink: 0.45 }); }
  for (let i = 0; i < 20; i++) { const a = i * 0.314 + 0.4, rr = R * (0.3 + 0.5 * dfxRnd(i + 3)); b13Card(L.sm, p.x + Math.cos(a) * rr, gy + 0.25, p.z + Math.sin(a) * rr, Math.cos(a) * 0.6, 0.25, Math.sin(a) * 0.6, T0 + 0.1 + i * 0.02, 1.6 + dfxRnd(i + 5) * 0.8, 0.8, 1.8, 0.12, 0.12, 0.16, 0.36, { rot: a, rspd: 0.6, fo: 0.55, shrink: 0.35 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const grow = Math.min(1, age / 0.55), die = Math.max(0, Math.min(1, (ttl - age) / 0.6)); const s = dfxU.value;
    for (let i = 0; i < thorns.length; i++) { const t = thorns[i], k = Math.min(1, Math.max(0, (age - (t.d || 0)) / 0.34)), e = 1 - Math.pow(1 - k, 3), m = t.m; if (!m) continue; const sc = Math.max(0.001, e * die); if (t.spr) { m.scale.setScalar((0.5 + 0.15 * Math.sin(s * 3 + i)) * sc); m.material.opacity = 0.36 * sc; } else { m.visible = sc > 0.01; m.scale.set((t.s0 || 0.16) * sc, (t.sy || t.len || 0.8) * sc, (t.s0 || 0.16) * sc); } }
    if (fx._ne <= 0 || true) { fx._ne -= dt; if (fx._ne <= 0) { fx._ne = 0.14; if (die > 0.1) { const a = dfxRnd(age * 13) * 6.283, rr = R * (0.2 + 0.6 * dfxRnd(age * 17)); b13E(age % 1 < 0.5 ? L.mg : (age % 1 < 0.75 ? L.st : L.arc), p.x + Math.cos(a) * rr, gy + 0.2 + dfxRnd(age * 19) * 0.9, p.z + Math.sin(a) * rr, 0, 0.45, 0, 0.8, 0.3, 0.6, 0.68, 0.34, 1.0, 0.7 * die, { rot: a, rspd: 1.6, fo: 0.45, shrink: 0.4 }); } } } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Arc Rose: silver-violet mechanical rose on a dark stem with glowing violet-magenta core, small base anchor and soft mote; no big halo disc.
function b14VyArcRose(p, seconds) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), ttl = Math.max(1.2, seconds || 30), T0 = dfxU.value, fx = dfxNew(ttl, p.x, gy + 0.5, p.z), root = b14Grp(fx, p.x, gy, p.z); root.userData.kad = 1; fx.centerObj = root;
  const G = { sph: b14Sph(), cyl: b14Cyl(), cone: b14Cone(), cone2: b14Geo("vyRosePetal", function () { return new THREE.ConeGeometry(0.5, 1, 6, 1, false); }), box: b14Box() };
  const darkM = b14Mat(fx, 0x1a1d25, false, 0.98), metalM = b14Mat(fx, 0x3e4354, false, 0.98), silverM = b14Mat(fx, 0x9ea5b8, false, 0.96), paleM = b14Mat(fx, 0x72688e, false, 0.96), vioM = b14Mat(fx, 0x8a40e8, true, 0.9), magM = b14Mat(fx, 0xe048b8, true, 0.88), whM = b14Mat(fx, 0xdcd2ee, true, 1);
  // floor anchor and stem
  b14Mesh(fx, root, G.cyl, darkM, 0.52, 0.07, 0.52, 0, 0.035, 0);
  b14Mesh(fx, root, G.cyl, metalM, 0.16, 0.1, 0.16, 0, 0.1, 0);
  b14Mesh(fx, root, G.cyl, darkM, 0.07, 0.55, 0.07, 0, 0.38, 0);
  b14Mesh(fx, root, G.cyl, vioM, 0.032, 0.46, 0.032, 0.035, 0.4, 0.03);
  // bloom head
  const head = b14Grp(fx, 0, 0.72, 0); root.add(head);
  const core = b14Mesh(fx, head, G.sph, magM, 0.14, 0.17, 0.14, 0, 0.04, 0);
  b14Mesh(fx, core, G.sph, whM, 0.5, 0.5, 0.5, 0, 0, 0);
  const petals = [];
  for (let ring = 0; ring < 2; ring++) { const n = ring ? 6 : 7, rr = ring ? 0.13 : 0.08, tilt = ring ? 0.72 : 0.34, sz = ring ? 0.42 : 0.32;
    for (let i = 0; i < n; i++) { const a = i * 6.283 / n + ring * 0.45, pg = new THREE.Group(); pg.position.set(Math.cos(a) * rr, ring ? 0.02 : 0.06, Math.sin(a) * rr); pg.rotation.y = -a + Math.PI / 2; pg.rotation.x = -tilt; head.add(pg);
      const petal = b14Mesh(fx, pg, G.cone2, ring ? (i % 2 ? silverM : paleM) : (i % 3 === 0 ? silverM : metalM), sz * 1.15, sz * 1.55, 0.075, 0, sz * 0.5, 0);
      const rim = b14Mesh(fx, pg, G.cone2, i % 2 ? magM : vioM, sz * 0.36, sz * 1.18, 0.03, 0, sz * 0.52, 0.045); petals.push({ petal, rim, pg, a, ring }); } }
  const gl = b14Spr(fx, head, "magic5", 0xbc64ee, 0.5, 0.95, 0, 0.1, 0), st = b14Spr(fx, head, "star3", 0xe4d8f4, 0.62, 0.56, 0, 0.1, 0);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 30], ["st", "star3", "add", 22], ["sp", "spark4", "add", 28], ["vp", "vapor2", "add", 20]]) L[k] = dfxLayer(fx, t, b, "bill", m, true);
  fx._ne = 0; fx._ny = 0;
  fx.tick = function (dt, age) { const s = dfxU.value, grow = Math.min(1, age / 0.36), e = 1 - Math.pow(1 - grow, 3), die = Math.max(0, Math.min(1, (ttl - age) / 0.5)); root.scale.setScalar(Math.max(0.03, e * die) * 1.3); root.visible = e * die > 0.01;
    head.rotation.y += dt * 0.55; head.position.y = 0.72 + Math.sin(s * 2.1) * 0.03; const pw = 0.86 + 0.14 * Math.sin(s * 3.2); gl.scale.setScalar(0.95 * pw); gl.material.opacity = 0.46 * die; st.scale.setScalar(0.56 * pw); st.material.opacity = 0.58 * die;
    for (let i = 0; i < petals.length; i++) { const pr = petals[i], br = pr.ring ? 0.72 : 0.34, op = 0.1 * Math.sin(s * 2.7 + pr.a * 2); pr.pg.rotation.x = -br - op; }
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.1) { fx._ne = 0.12; const hx = p.x, hy = gy + 0.86, hz = p.z; for (let i = 0; i < 2; i++) { const a = dfxRnd(s * 9 + i * 3.1) * 6.3, rr = 0.26 + dfxRnd(s * 11 + i) * 0.28; b13E(i ? L.vp : L.mg, hx + Math.cos(a) * rr, hy + (dfxRnd(s * 13 + i) - 0.5) * 0.4, hz + Math.sin(a) * rr, Math.cos(a) * 0.15, 0.45, Math.sin(a) * 0.15, 0.7, 0.24, 0.48, i ? 0.72 : 0.72, i ? 0.3 : 0.36, i ? 0.98 : 1.0, 0.68 * die, { rot: a, rspd: 1.6, fo: 0.5, shrink: 0.4 }); }
      if (s % 1 < 0.4) b13E(L.st, hx, hy, hz, 0, 0.1, 0, 0.34, 0.36, 0.9, 1.0, 0.86, 1.0, 0.5 * die, { rot: s * 2, rspd: 1.2, fo: 0.4, shrink: 0.45 }); }
  };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Arc Rose detonation: white-hot core bursts into violet petals, silver shards, pink-cyan prismatic glints and lavender smoke; no flat ring.
function b14VyArcRoseFlash(p) { try {
  p = dfxPP(p); const gy = b13Ground(p.x, p.z, p.y), cy = Math.max(gy + 0.9, (p.y || gy) + 1.0), T0 = dfxU.value, fx = dfxNew(1.15, p.x, cy, p.z), G = { sph: b14Sph(), cone: b14Cone() };
  const root = b14Grp(fx, p.x, cy, p.z); fx.centerObj = root;
  const core = b14Spr(fx, root, "star3", 0xffffff, 1, 0.6, 0, 0, 0), gl = b14Spr(fx, root, "magic5", 0xc46cff, 0.9, 1.5, 0, 0, 0), fl = b14Spr(fx, root, "flare1", 0xf0d8ff, 0.9, 1.1, 0, 0, 0);
  const cm = b14Mat(fx, 0xffffff, true, 1), c = b14Mesh(fx, root, G.sph, cm, 0.16, 0.16, 0.16, 0, 0, 0);
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 60], ["st", "star3", "add", 40], ["sp", "spark4", "add", 50], ["smk", "vapor3", "norm", 30], ["pet", "magic2", "add", 26]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 28; i++) { const a = i * 0.2244 + 0.15, v = 3.2 + dfxRnd(i + 2) * 3.4, c2 = i % 4 === 0 ? [1.0, 0.44, 0.86] : (i % 4 === 1 ? [0.62, 0.9, 1.0] : (i % 4 === 2 ? [0.74, 0.4, 1.0] : [0.9, 0.84, 1.0])); b13Card(i % 3 === 0 ? L.st : L.mg, p.x, cy, p.z, Math.cos(a) * v, 0.8 + dfxRnd(i + 4) * 1.8, Math.sin(a) * v, T0 + 0.01 + i * 0.003, 0.42, 0.28, 0.04, c2[0], c2[1], c2[2], 0.9, { rot: a, rspd: 1.0, fo: 0.35, shrink: 0.55, ax: 0.4, ay: 2.2 }); }
  b14Spray(L.sp, p.x, cy, p.z, T0 + 0.01, 22, 8.0, [1.0, 0.46, 0.86], [0.66, 0.9, 1.0], 0.24, 0.045, 0.6, 2.2);
  for (let i = 0; i < 18; i++) { const a = dfxRnd(i * 3.1 + 4) * 6.283, rr = 0.35 + dfxRnd(i + 3) * 1.0; b13Card(i % 2 ? L.pet : L.smk, p.x + Math.cos(a) * rr, cy + (dfxRnd(i * 2.3 + 5) - 0.5) * 0.6, p.z + Math.sin(a) * rr, Math.cos(a) * 0.9, 0.35 + dfxRnd(i + 6) * 0.5, Math.sin(a) * 0.9, T0 + 0.02 + i * 0.005, 0.48, 0.42, 0.95, i % 2 ? 0.8 : 0.36, i % 2 ? 0.38 : 0.28, i % 2 ? 0.86 : 0.5, 0.55, { rot: a, rspd: 2.4, fo: 0.5, shrink: 0.4 }); }
  // 3D silver-violet petals flying out
  const pm1 = b14Mat(fx, 0xc8cade, false, 0.95), pm2 = b14Mat(fx, 0x9a54e8, true, 0.85), pm3 = b14Mat(fx, 0xff5cd0, true, 0.85); const petals = [];
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, m = b14Mesh(fx, null, G.cone, i % 3 === 0 ? pm3 : (i % 3 === 1 ? pm2 : pm1), 0.16, 0.34, 0.05, p.x, cy, p.z); petals.push({ m, a }); }
  b13Card(L.mg, p.x, cy, p.z, 0, 0, 0, T0, 0.28, 0.68, 1.7, 0.74, 0.4, 0.96, 0.72, { rot: 0, rspd: 0.6, fo: 0.3, shrink: 0.4 });
  fx.tick = function (dt, age) { const k = Math.min(1, age / 0.24), die = Math.max(0, 1 - age / 1.15); core.scale.setScalar(0.5 + k * 3.0); core.material.opacity = Math.max(0, 1 - age / 0.5); gl.scale.setScalar(1.2 + k * 3.6); gl.material.opacity = 0.78 * Math.max(0, 1 - age / 0.9); fl.scale.setScalar(0.9 + k * 2.5); fl.material.opacity = 0.9 * Math.max(0, 1 - age / 0.55); c.scale.setScalar(0.16 + k * 0.9); cm.opacity = Math.max(0, 1 - age / 0.35);
    for (let i = 0; i < petals.length; i++) { const pt = petals[i], kk = Math.min(1, age / 0.6), rr = 0.2 + kk * (1.8 + i * 0.14); pt.m.position.set(p.x + Math.cos(pt.a) * rr, cy + Math.sin(kk * 3.14) * 0.5 + kk * 0.3, p.z + Math.sin(pt.a) * rr); pt.m.rotation.set(Math.sin(pt.a) * kk * 2.2, pt.a, -Math.cos(pt.a) * kk * 2.4); pt.m.scale.set(0.16 * (1 - kk * 0.4), 0.34 * (1 - kk * 0.5), 0.05); const mo = Math.max(0, 1 - kk); pt.m.material.opacity = 0.85 * mo; }
    root.visible = die > 0.01; };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }
// Steel Garden: gunmetal spike field with twisted metal vines racing out and tall jagged silver thorns erupting along them, violet-magenta seams; dark ground sheen, no hex grid.
function b14VySteelGarden(p, r, seconds) { try {
  p = dfxPP(p); const R = Math.max(5, r || 12), ttl = Math.max(1.8, seconds || 8), T0 = dfxU.value, gy = b13Ground(p.x, p.z, p.y), fx = dfxNew(ttl, p.x, gy + 1.4, p.z), root = b14Grp(fx, p.x, gy, p.z); root.userData.kad = 1; fx.centerObj = root;
  const G = { cone: b14Cone(), cyl: b14Cyl(), sph: b14Sph(), cone2: b14Geo("vySpike", function () { return new THREE.ConeGeometry(0.5, 1, 5); }), box: b14Box() };
  const metalM = b14Mat(fx, 0x252932, false, 0.98), darkM = b14Mat(fx, 0x12141a, false, 0.98), silM = b14Mat(fx, 0x5c6270, false, 0.95), hiM = b14Mat(fx, 0x7e8494, false, 0.92), seamM = b14Mat(fx, 0x8e3ede, true, 0.85), magM = b14Mat(fx, 0xd848bc, true, 0.8), whM = b14Mat(fx, 0xb4aad2, true, 0.88);
  // dark metallic ground sheen / cracks (no hex grid, no bright ring)
  const gd = dfxLayer(fx, "smoke", "norm", "ground", 70, false), gc = dfxLayer(fx, "vapor3", "norm", "ground", 50, false), gv = dfxLayer(fx, "magic5", "add", "ground", 26, false);
  for (let i = 0; i < 64; i++) { const a = i * 2.3999 + 0.25, rr = R * 0.92 * Math.sqrt((i + 0.5) / 64), x = Math.cos(a) * rr, z = Math.sin(a) * rr, sz = R * (0.24 + 0.2 * dfxRnd(i * 1.7 + 2));
    dfxGroundAdd(i % 2 ? gd : gc, p.x + x, gy + 0.045 + (i % 3) * 0.004, p.z + z, T0 + 0.02 + i * 0.01, ttl * 0.95, sz, sz * 1.5, 0.08, 0.09, 0.13, 0.66, { rot: dfxRnd(i * 5.1) * 6.3 }); }
  // radial metal vines (curved chains) racing out + tall spikes along them
  const vines = [], spikes = [];
  for (let i = 0; i < 10; i++) {
    const a0 = i * 0.6283 + 0.18, jit = (dfxRnd(i * 2.3 + 1) - 0.5) * 0.3; const pts = [];
    for (let j = 0; j <= 14; j++) { const u = j / 14, rr = u * R * (0.86 + 0.12 * dfxRnd(i + 2)), a = a0 + jit + Math.sin(u * 4.4 + i * 1.7) * 0.18; pts.push([Math.cos(a) * rr, 0.1 + Math.abs(Math.sin(u * 9 + i)) * 0.42 + u * 0.15, Math.sin(a) * rr]); }
    for (let j = 0; j < 14; j++) { const a = pts[j], b = pts[j + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, mz = (a[2] + b[2]) / 2, ddx = b[0] - a[0], ddy = b[1] - a[1], ddz = b[2] - a[2], len = Math.hypot(ddx, ddy, ddz), yw = Math.atan2(ddx, ddz), pitch = Math.atan2(ddy, Math.hypot(ddx, ddz)), s = 1 - (j / 14) * 0.55;
      const m = b14Mesh(fx, root, G.cyl, i % 2 ? metalM : darkM, 0.17 * s, len * 1.2, 0.17 * s, mx, my, mz, Math.PI / 2 - pitch, yw, 0); vines.push({ m, d: i * 0.06 + j * 0.055, s0: 0.17 * s, sy: len * 1.2 });
      const sm = b14Mesh(fx, root, G.cyl, j % 3 === 0 ? magM : seamM, 0.05 * s, len * 0.95, 0.05 * s, mx, my + 0.15 * s, mz, Math.PI / 2 - pitch, yw, 0); vines.push({ m: sm, d: i * 0.06 + j * 0.055 + 0.015, s0: 0.05 * s, sy: len * 0.95 });
    }
    // spikes along the vine: large jagged thorns emerging after the vine reaches each point
    for (let j = 0; j < 6; j++) { const idx = Math.min(14, Math.round(1.5 + j * 2.3)), pt = pts[idx], h = (1.3 + dfxRnd(i * 3.1 + j * 2.3 + 4) * 1.5) * (0.7 + 0.5 * (idx / 14)), w = 0.34 + dfxRnd(i + j + 3) * 0.24;
      const g = new THREE.Group(); g.position.set(pt[0], 0, pt[2]); g.rotation.set((dfxRnd(i * 2.7 + j + 6) - 0.5) * 0.6, a0 + j * 0.7, (dfxRnd(i + j * 3.1 + 7) - 0.5) * 0.6); root.add(g);
      const sp = b14Mesh(fx, g, G.cone2, j % 3 === 0 ? hiM : (j % 3 === 1 ? silM : metalM), w, h, w * 0.72, 0, h * 0.42, 0); spikes.push({ g, m: sp, d: i * 0.06 + (idx / 14) * 6.6 + 0.15, h, w });
      const sm = b14Mesh(fx, g, G.cone, j % 3 === 0 ? magM : seamM, w * 0.18, h * 0.8, w * 0.12, 0, h * 0.47, w * 0.27); spikes.push({ g, m: sm, d: i * 0.06 + (idx / 14) * 6.6 + 0.18, h: h * 0.8, w: w * 0.18, glow: 1 });
      const tip = b14Spr(fx, g, "magic5", j % 2 ? 0xd854c0 : 0x8c48dc, 0.36, 0.6 + w * 0.7, 0, h * 0.94, 0); spikes.push({ g, m: tip, d: i * 0.06 + (idx / 14) * 6.6 + 0.2, spr: 1 });
    }
  }
  const L = {}; for (const [k, t, b, m] of [["mg", "magic5", "add", 100], ["st", "star3", "add", 40], ["sp", "spark4", "add", 80], ["arc", "arc1", "add", 50], ["sm", "smoke", "norm", 70], ["smk2", "vapor3", "norm", 50]]) L[k] = dfxLayer(fx, t, b, "bill", m, false);
  for (let i = 0; i < 66; i++) { const a = dfxRnd(i * 2.7 + 1) * 6.283, rr = R * 0.88 * Math.sqrt(dfxRnd(i * 1.9 + 4)), x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr, y = gy + 0.15 + dfxRnd(i + 3) * 0.9; b13Card(i % 4 === 0 ? L.st : L.mg, x, y, z, Math.cos(a) * 0.3, 0.5 + dfxRnd(i + 5) * 0.8, Math.sin(a) * 0.3, T0 + 0.1 + (rr / R) * 1.1 + dfxRnd(i + 6) * 0.3, 1.5 + dfxRnd(i + 7) * 0.9, 0.2, 0.55, i % 3 === 0 ? 1.0 : 0.64, i % 3 === 0 ? 0.4 : 0.32, i % 3 === 0 ? 0.88 : 1.0, 0.72, { rot: a, rspd: 1.3, fo: 0.45, shrink: 0.4 }); }
  for (let i = 0; i < 50; i++) { const a = dfxRnd(i * 4.1 + 2) * 6.283, rr = R * (0.15 + 0.72 * dfxRnd(i + 4)), x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr; b13Card(i % 2 ? L.sp : L.arc, x, gy + 0.2 + dfxRnd(i + 6) * 0.8, z, Math.cos(a) * 0.8, 0.9 + dfxRnd(i + 8) * 1.2, Math.sin(a) * 0.8, T0 + 0.1 + (rr / R) * 1.0 + dfxRnd(i + 5) * 0.4, 0.75 + dfxRnd(i + 3) * 0.45, 0.18, 0.04, i % 2 ? 0.8 : 0.62, i % 2 ? 0.4 : 0.34, 1.0, 0.86, { rot: a, rspd: 3.0, fo: 0.45, shrink: 0.45 }); }
  for (let i = 0; i < 36; i++) { const a = dfxRnd(i * 3.7 + 3) * 6.283, rr = R * (0.2 + 0.7 * dfxRnd(i + 5)); b13Card(i % 2 ? L.sm : L.smk2, p.x + Math.cos(a) * rr, gy + 0.3, p.z + Math.sin(a) * rr, Math.cos(a) * 0.8, 0.3, Math.sin(a) * 0.8, T0 + 0.12 + i * 0.025, 1.7 + dfxRnd(i + 7) * 0.9, 0.85, 2.0, 0.1, 0.11, 0.15, 0.38, { rot: a, rspd: 0.6, fo: 0.55, shrink: 0.35 }); }
  fx._ne = 0;
  fx.tick = function (dt, age) { const die = Math.max(0, Math.min(1, (ttl - age) / 0.7)), s = dfxU.value;
    for (let i = 0; i < vines.length; i++) { const v = vines[i], k = Math.min(1, Math.max(0, (age - 0.04 - v.d) / 0.26)), e = 1 - Math.pow(1 - k, 3), sc = Math.max(0.001, e * die), m = v.m; m.visible = sc > 0.01; m.scale.set(v.s0 * sc, v.sy * sc, v.s0 * sc); }
    for (let i = 0; i < spikes.length; i++) { const sp = spikes[i], k = Math.min(1, Math.max(0, (age - sp.d) / 0.26)), e = 1 - Math.pow(1 - k, 3), sc = Math.max(0.001, e * die), m = sp.m; if (sp.spr) { m.scale.setScalar((0.6 + 0.2 * Math.sin(s * 3.2 + i)) * sc); m.material.opacity = 0.35 * sc; } else { m.visible = sc > 0.01; const w = sp.h > 1 ? sp.w : 0; if (sp.h > 1 && sp.glow == null && m.parent) { m.scale.set(sp.w * sc, sp.h * sc, sp.w * 0.72 * sc); } else { m.scale.set(sp.w * sc, sp.h * sc, (sp.w * 0.72) * sc); } } }
    fx._ne -= dt; if (fx._ne <= 0 && die > 0.1) { fx._ne = 0.12; const a = dfxRnd(age * 13) * 6.283, rr = R * (0.15 + 0.7 * dfxRnd(age * 17)); b13E(age % 1 < 0.5 ? L.mg : (age % 1 < 0.75 ? L.st : L.arc), p.x + Math.cos(a) * rr, gy + 0.25 + dfxRnd(age * 19) * 1.2, p.z + Math.sin(a) * rr, 0, 0.5, 0, 0.9, 0.32, 0.7, 0.66, 0.34, 1.0, 0.7 * die, { rot: a, rspd: 1.6, fo: 0.45, shrink: 0.4 }); } };
  b14Done(fx); return dfxHandle(fx); } catch (e) { dfxErr(e); return null; } }

/* ---- B14 LOOK PASS END ---- */
/* ---- B15 LOOK PASS BEGIN ---- */
// Deadlock Sonic Sensor: B6 adds the floor disc and hides the older wall-sensor placeholder once, but the old tick sets
// its group visible again each frame and the loaded sonic-sensor model is added to the scene at the placeholder's
// +2.65 m height (a second sensor floated above the floor disc). Keep the old placeholder objects hidden for the
// whole life of the handle and sit the loaded model on the floor disc.
(function () {
  try {
    if (typeof dlxSonicSensor !== "function" || dlxSonicSensor.__b15Son) return;
    var b15SonicOld = dlxSonicSensor;
    function b15SonicSensor(p, seconds) {
      var h = b15SonicOld.apply(this, arguments);
      var px = p && Number.isFinite(p.x) ? p.x : null, pz = p && Number.isFinite(p.z) ? p.z : null;
      var gy = px !== null && pz !== null && typeof dfxGY === "function" ? dfxGY(px, pz, p.y || 0) : (p && p.y || 0);
      try {
        var fx = h && h.fx, objs = fx && fx.objs;
        if (objs && objs.length) for (var i = 0; i < objs.length; i++) {
          var o = objs[i]; if (!o) continue;
          try { Object.defineProperty(o, "visible", { configurable: true, enumerable: true, get: function () { return false; }, set: function () {} }); }
          catch (e) { o.visible = false; }
        }
        if (fx && typeof fx.tick === "function" && px !== null && pz !== null) {
          var b15Tick = fx.tick;
          fx.tick = function (dt, age) {
            try {
              var live = (typeof KAD !== "undefined" && KAD && KAD.live) || [];
              for (var j = 0; j < live.length; j++) {
                var r = live[j];
                if (r && r.dev === "sonic-sensor" && r.root && !r.__b15fix) {
                  var rp = r.root.position;
                  if (Math.abs(rp.x - px) < 0.35 && Math.abs(rp.z - pz) < 0.35) { r.root.position.set(px, gy + 0.07, pz); r.__b15fix = 1; }
                }
              }
            } catch (e) {}
            return b15Tick.apply(this, arguments);
          };
        }
      } catch (e) {}
      return h;
    }
    b15SonicSensor.__b15Son = 1;
    dlxSonicSensor = b15SonicSensor;
  } catch (e) {}
})();
/* ---- B15 LOOK PASS END ---- */


// ---- END ABILITY PREVIEW ----
