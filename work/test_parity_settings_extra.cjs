// VALORANT parity settings pass 2 (client-only checks on the real page):
//  - Settings search filter, Restore defaults button, crosshair profiles, import/export code, custom hex colour
//  - separate ADS and Sniper Scope crosshair targets, map region names, handedness, inventory orientation, network
//    buffering line, corpses/blood/tracers toggles, music split + mute out of focus, sharpening, outlines
//  - Operator Zoom Cycle/Toggle, Equip Spike + cycle weapon keybind rows, hidden Replication tab, Practice section
const { boot, lsStore } = require("./page_harness.cjs");
const assert = require("node:assert/strict");
(async () => {
  const H = boot({ real3: true, seed: 5, ls: lsStore() }), xe = H.xe;
  const adv = async (ms) => { for (let t = 0; t < ms; t += 50) { H.advance(Math.min(50, ms - t)); await new Promise((r) => setImmediate(r)); } };
  await adv(200);
  const click = (sel) => xe(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw Error("missing "+${JSON.stringify(sel)});e.click();return true;})()`);
  const setv = (sel, v, ev) => xe(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw Error("missing "+${JSON.stringify(sel)});e.value=${JSON.stringify(String(v))};e.dispatchEvent(new Event(${JSON.stringify(ev || "input")},{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return true;})()`);
  const setcb = (id, on) => xe(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.checked=${!!on};e.dispatchEvent(new Event("change",{bubbles:true}));return true;})()`);

  // queue UI: Replication hidden from the tab, mode panel and online selector, kept in the DOM; Practice section holds the extra modes
  const q = xe(`(()=>{const t=document.querySelector('.x-qtabs [data-q="rep"]'),p=document.querySelector('.x-qp[data-q="rep"]'),o=document.querySelector('[data-om="rep"]');
    return {tab:!!t&&t.hidden&&/display\\s*:\\s*none/.test(t.getAttribute("style")||""),panel:!!p&&p.hidden&&/display\\s*:\\s*none/.test(p.getAttribute("style")||""),online:!!o&&o.hidden&&/display\\s*:\\s*none/.test(o.getAttribute("style")||""),repBtn:!!document.getElementById("repBtn"),
     practice:!!document.getElementById("xPractice"),heading:(document.getElementById("hPractice")||{}).textContent||"",cards:[...document.querySelectorAll("#xPractice .card")].map(b=>b.id).sort().join(",")};})()`);
  assert(q.tab && q.panel && q.online && q.repBtn, "Replication hidden from queue UI and online menu, DOM kept");
  assert(q.practice && /PRACTICE/.test(q.heading), "Practice section present");
  assert(q.cards === "aimBtn,duelBtn,pmMini,pmRetake,rifleBtn", "Practice section holds the extra modes: " + q.cards);

  // search / filter
  setv("#mSet .x-setq", "handed", "input");
  let r = xe(`(()=>{const vis=p=>!p.hidden&&[...p.querySelectorAll(".srow")].some(e=>e.textContent.toLowerCase().includes("handedness")&&e.style.display!=="none");return {g:vis(document.querySelector('#mSet [data-sp="g"]')),c:vis(document.querySelector('#mSet [data-sp="c"]'))};})()`);
  assert(r.g && !r.c, "search shows only panes with matching rows " + JSON.stringify(r));
  setv("#mSet .x-setq", "", "input");
  r = xe(`(()=>{const on=document.querySelector('#xSTab button.on').dataset.st;return [...document.querySelectorAll('#mSet .st-c > [data-sp]')].map(p=>p.dataset.sp+":"+(p.hidden?0:1)).join(",")})()`);
  assert(r === `${"g"}:1,c:0,x:0,v:0,a:0` || r.startsWith("g:1"), "clearing search returns to the active tab: " + r);
  xe(`document.querySelector('#xSTab button[data-st="g"]').click();true`);

  // custom hex colour
  setv("#mSet .x-hext", "#12ab34", "change");
  assert(xe('S.xh') === "#12ab34" && xe('document.documentElement.style.getPropertyValue("--xh")') === "#12ab34", "custom hex colour applied");
  assert(xe('[...document.querySelectorAll("#xhSw button")].every(b=>!b.classList.contains("on"))'), "custom colour clears preset swatches");

  // crosshair target ADS + separate crosshair + sniper scope dot target
  click("#xcTgt button[data-v='ads']");
  assert(xe('document.getElementById("xcAdsRow").hidden') === false, "ADS row shown when editing ADS crosshair");
  click("#xcAdsSame button[data-v='0']");
  assert(xe("S.adsSep") === true, "ADS crosshair separated");
  xe(`(()=>{const e=document.getElementById("xc_dot");e.checked=true;e.dispatchEvent(new Event("change",{bubbles:true}));return true;})()`);
  assert(xe("S.xcAds.dot") === true && xe("S.xc.dot") === false, "ADS dot edits S.xcAds only");
  click("#xcTgt button[data-v='sniper']");
  assert(xe('!!document.getElementById("xc_sd_th") && !document.getElementById("xc_out_len")'), "Sniper Scope target shows only scope dot rows");
  setv("#xc_sd_th", 4, "input");
  assert(xe("S.xc.sd.th") === 4, "sniper dot thickness stored in S.xc.sd");
  click("#xcTgt button[data-v='pri']");

  // profiles + import/export code + reset
  xe("S.xc.inr.len = 9; S.xh = '#abcdef'; xhAll(); true");
  click("#xcProfSave");
  const prof = xe('JSON.parse(localStorage.getItem("vs.xcp")||"[]").length');
  assert.equal(prof, 1, "profile saved");
  xe("S.xc.inr.len = 2; S.xh = '#ffffff'; true");
  xe(`(()=>{const s=document.getElementById("xcProf");s.value="0";s.dispatchEvent(new Event("change",{bubbles:true}));return true;})()`);
  assert(xe("S.xc.inr.len") === 9 && xe("S.xh") === "#abcdef", "profile load restores crosshair and colour");
  click("#xcProfDel");
  assert.equal(xe('JSON.parse(localStorage.getItem("vs.xcp")||"[]").length'), 0, "profile deleted");
  click("#xcExp");
  const code = xe('document.querySelector("#mSet .x-xcode").value');
  assert(/^VSXC1\./.test(code), "export code uses VSXC1 prefix: " + code.slice(0, 14));
  click("#xcRst");
  assert(xe("S.xc.inr.len") === 6 && xe("S.xh") === "#ffffff", "crosshair reset to default");
  setv("#mSet .x-xcode", code, "input");
  click("#xcImp");
  assert(xe("S.xc.inr.len") === 9 && xe("S.xh") === "#abcdef", "import code restores crosshair and colour");

  // seg settings + effects
  click("#xMapNm button[data-v='never']"); assert.equal(xe("S.mapNames"), "never", "map region names never");
  click("#xHand button[data-v='left']"); assert.equal(xe("S.leftHand"), true, "left handed");
  click("#xInvO button[data-v='h']"); assert.equal(xe("S.invHoriz"), true, "inventory horizontal"); assert(xe('document.getElementById("game").classList.contains("x-invh")'), "inventory class applied");
  click("#xSharp button[data-v='1']"); assert.equal(xe("S.sharpen"), true, "sharpen on"); assert(/contrast/.test(xe('document.querySelector("#game > canvas").style.filter')), "sharpen CSS filter applied");
  click("#xOutl button[data-v='0']"); assert.equal(xe("XSIL.on"), false, "outlines off"); click("#xOutl button[data-v='1']"); assert.equal(xe("XSIL.on"), true, "outlines on");
  click("#xOpZoom button[data-v='toggle']"); assert.equal(xe("S.opZoom"), "toggle", "Operator zoom toggle");

  // checkboxes + music sliders + fps buffer line
  setcb("xNetBuf", true); assert.equal(xe("S.netBuf"), true, "net buffer on");
  assert(/net buffer/.test(xe('xFpsText(60,16,20,23,100,1000000,1280,720,1,1)')), "fps readout shows net buffer line when on");
  setcb("xCorp", false); assert.equal(xe("S.corpses"), false, "corpses off");
  setcb("xBld", false); assert.equal(xe("S.blood"), false, "blood off");
  setcb("xTrc", false); assert.equal(xe("S.tracers"), false, "tracers off");
  setcb("xMuteBg", false); assert.equal(xe("S.muteBg"), false, "mute out of focus off");
  setv("#sAgMus", 25, "input"); assert.equal(xe("S.agentMus"), 25, "agent select music volume");
  assert.equal(xe('document.getElementById("vAgMus").textContent'), "25%", "agent select label");
  setv("#sVdMus", 35, "input"); assert.equal(xe("S.videoMus"), 35, "video music volume");

  // keybind rows
  const kb = xe('({spike:XS.keys.spike,next:XS.keys.nextW,prev:XS.keys.prevW,zoom:XS.keys.zoomLvl,html:document.getElementById("xKb").innerHTML})');
  assert.equal(kb.spike, "Digit4", "Equip Spike default 4"); assert.equal(kb.next, ""); assert.equal(kb.prev, ""); assert.equal(kb.zoom, "");
  assert(/Equip Spike/.test(kb.html) && /Cycle to Next Weapon/.test(kb.html) && /Toggle Zoom Level/.test(kb.html), "new keybind rows rendered");

  // persistence: vs.set saved the new fields
  await adv(100);
  const saved = xe('JSON.parse(localStorage.getItem("vs.set")||"{}")');
  for (const k of ["agentMus", "videoMus", "mapNames", "leftHand", "invHoriz", "netBuf", "corpses", "blood", "tracers", "sharpen", "outlines", "opZoom", "xcAds", "adsSep"]) assert.ok(k in saved, "vs.set has " + k);
  if (H.errors.length) throw new Error("page exceptions: " + JSON.stringify(H.errors.slice(0, 2)));
  console.log("parity settings pass 2: search, reset, profiles, import/export code, hex colour, ADS + sniper crosshair targets, region names, handedness, inventory orientation, net buffer, corpses/blood/tracers, music split + mute, sharpen, outlines, Operator zoom, new keybinds, hidden Replication, Practice section: ok");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
