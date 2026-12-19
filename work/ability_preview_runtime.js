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
// ---- END ABILITY PREVIEW ----
