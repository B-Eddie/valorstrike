// VALORANT parity settings pass 2 + 3 (client-only checks on the real page):
//  - pass 3: separate Primary / ADS / Sniper crosshair colours, hidden Video music, All music slider,
//    HRTF toggle, Show inventory / Hide HUD / team-colour crosshair, per-row reset arrows, 4-slot spray wheel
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

  // pass 3: Primary / ADS / Sniper Scope crosshairs each keep their own colour
  click("#xcTgt button[data-v='ads']");
  setv("#mSet .x-hext", "#00ff00", "change");
  assert.equal(xe("S.xcAds.c"), "#00ff00", "ADS colour stored separately");
  assert.equal(xe("S.xh"), "#abcdef", "ADS colour change leaves primary colour alone");
  assert.equal(xe("xColTgt()"), "#00ff00", "colour editor follows ADS target");
  click("#xcTgt button[data-v='sniper']");
  setv("#mSet .x-hext", "#0000ff", "change");
  assert.equal(xe("S.xc.sd.c"), "#0000ff", "Sniper scope colour stored separately");
  assert.equal(xe('document.getElementById("xScD").style.background'), "#0000ff", "scope dot uses its own colour");
  click("#xcTgt button[data-v='pri']");
  setv("#mSet .x-hext", "#123456", "change");
  assert.equal(xe("S.xh"), "#123456", "primary colour edited again");
  assert.equal(xe("S.xcAds.c"), "#00ff00", "primary colour change leaves ADS colour alone");
  assert.equal(xe("S.xc.sd.c"), "#0000ff", "primary colour change leaves Sniper colour alone");
  click("#xcProfSave");
  setv("#mSet .x-hext", "#ff00ff", "change");
  assert.equal(xe("S.xh"), "#ff00ff", "primary colour changed after profile save");
  xe(`(()=>{const s=document.getElementById("xcProf");s.value="0";s.dispatchEvent(new Event("change",{bubbles:true}));return true;})()`);
  assert.equal(xe("S.xh"), "#123456", "profile load restores primary colour");
  assert.equal(xe("S.xcAds.c"), "#00ff00", "profile load restores ADS colour");
  assert.equal(xe("S.xc.sd.c"), "#0000ff", "profile load restores Sniper colour");
  click("#xcProfDel");
  click("#xcRst");
  assert(xe('S.xh === "#ffffff" && S.xcAds.c === "#ffffff" && S.xc.sd.c === "#ff0000"'), "reset restores all three crosshair colours");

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

  // pass 3: hidden Video music row, All music slider, HRTF, Show inventory / Hide HUD / team colour
  assert(xe('document.getElementById("sVdMus").closest(".st-sl").classList.contains("x-nv")'), "Video music row hidden (x-nv)");
  setv("#mSet .x-setq", "video music", "input");
  assert(xe(`document.querySelector('#mSet [data-sp="a"]').hidden`), "hidden Video music row is not shown by search");
  setv("#mSet .x-setq", "", "input");
  setv("#sAllMus", 55, "input");
  assert.equal(xe("S.allMus"), 55, "All music slider stores value");
  assert.equal(xe('document.getElementById("vAllMus").textContent'), "55%", "All music label");
  setcb("xHrtf", false); assert.equal(xe("S.hrtf"), false, "HRTF toggle off");
  setcb("xHrtf", true); assert.equal(xe("S.hrtf"), true, "HRTF toggle on");
  setcb("xShowInv", false); assert.equal(xe("S.showInv"), false, "show inventory off");
  assert(xe('document.getElementById("game").classList.contains("x-hideinv")'), "show inventory hides inventory panel");
  setcb("xHideHud", true); assert.equal(xe("S.hideHud"), true, "hide HUD on");
  assert(xe('document.getElementById("game").classList.contains("x-hidehud")'), "hide HUD class applied");
  setcb("xTeamXh", true); assert.equal(xe("S.teamXh"), true, "team colour crosshair on");
  const teamFill = xe(`(()=>{const c=document.getElementById("xhC"),g=c.getContext("2d"),of=g.fillRect.bind(g),fills=[];S.xh="#123456";g.fillRect=function(){fills.push(String(g.fillStyle));return of.apply(this,arguments);};xhDraw();g.fillRect=of;return fills.some(x=>/2fd6c3/i.test(x));})()`);
  assert(teamFill, "team colour crosshair draws ally colour");

  // pass 3: per-row reset arrows
  const nres = xe('document.querySelectorAll("#mSet .x-reset").length');
  assert(nres >= 40, "per-row reset arrows rendered: " + nres);
  assert(xe(`!!document.querySelector('#xcSet .srow[data-xp="inr.len"] .x-reset')`), "dynamic crosshair row has reset arrow");
  const resetRow = (label) => xe(`(()=>{const r=[...document.querySelectorAll("#mSet .srow")].find(x=>new RegExp(${JSON.stringify(label)},"i").test(x.textContent));if(!r)return false;const b=r.querySelector(":scope > .x-reset");if(!b)return false;b.click();return true;})()`);
  click("#xHand button[data-v='left']");
  assert(resetRow("Handedness"), "handedness reset arrow clicked");
  assert.equal(xe("S.leftHand"), false, "row reset restores handedness default");
  assert(xe(`document.querySelector('#xHand button[data-v="right"]').classList.contains("on")`), "row reset restores segmented button");
  const arow = xe(`(()=>{const b=document.getElementById("sAllMus").closest(".st-sl").querySelector(".x-reset");if(!b)return false;b.click();return true;})()`);
  assert(arow, "slider row reset arrow clicked");
  assert.equal(xe("S.allMus"), 100, "row reset restores All music default");
  assert.equal(xe('document.querySelector("#sAllMus").value'), "100", "row reset restores All music slider");
  assert(resetRow("Show inventory"), "show inventory reset arrow clicked");
  assert.equal(xe("S.showInv"), false, "row reset restores Show inventory default Off");
  assert(xe('document.getElementById("game").classList.contains("x-hideinv")'), "row reset keeps inventory hidden (Show inventory default Off)");
  assert(resetRow("Hide HUD in game"), "hide HUD reset arrow clicked");
  assert.equal(xe("S.hideHud"), false, "row reset restores Hide HUD default");
  assert(xe('!document.getElementById("game").classList.contains("x-hidehud")'), "row reset clears HUD hide class");
  assert(resetRow("Use team colour for crosshair"), "team colour reset arrow clicked");
  assert.equal(xe("S.teamXh"), false, "row reset restores team colour default");
  setv("#xc_inr_len", 11, "input");
  assert.equal(xe("S.xc.inr.len"), 11, "crosshair inner length changed");
  click('#xcSet .srow[data-xp="inr.len"] .x-reset');
  assert.equal(xe("S.xc.inr.len"), 6, "crosshair row reset restores default");
  assert.equal(xe('document.getElementById("xc_inr_len").value'), "6", "crosshair row reset updates slider");

  // pass 3: 4-slot spray wheel: choose slots, hold T opens wheel and stamps picked slot, tap stamps last pick
  assert.equal(xe('XSP.slots.join(",")'), "gg,plane,heart,lotus", "default spray wheel slots");
  assert.equal(xe('document.querySelectorAll(".x-spray__slot").length'), 4, "four slot selectors in Collection");
  xe('xSpSlotSet(0, "volt"); xSpSlotSet(1, "volt"); true');
  assert.equal(xe('XSP.slots.join(",")'), "plane,volt,heart,lotus", "slot picker swaps duplicate designs");
  assert.equal(xe('JSON.parse(localStorage.getItem("vs.xspSlots")||"null").join(",")'), "plane,volt,heart,lotus", "slots saved in localStorage");
  assert.equal(xe(`document.querySelector('.x-spray__slot[data-slot="1"] option[selected]').textContent`), "Volt", "slot selector shows saved design");
  xe('xSpWheelShow(true); xSpWheelSelect(2); true');
  assert(xe('document.getElementById("xSpWheel").classList.contains("on") && document.querySelectorAll("#xSpWheel .x-spw-slot").length === 4'), "wheel overlay opens with 4 slots");
  assert(xe('document.querySelector("#xSpWheel .x-spw-slot.on").dataset.s') === "2", "wheel highlights selected slot");
  assert.equal(xe('document.getElementById("xSpWName").textContent'), "Heart eyes", "wheel centre names selected spray");
  xe('xSpWheelShow(false); window.__sprayed=[]; window.__oS=xSpray; window.__oL=xSpLive; xSpray=function(id){window.__sprayed.push(id);}; xSpLive=function(){return true;}; true');
  xe('xSpPress("key"); true');
  await adv(250);
  assert(xe('!!(XSP.hold && XSP.hold.open) && document.getElementById("xSpWheel").classList.contains("on")'), "holding T opens the wheel after the hold delay");
  xe('xSpWheelMove(40, 0, false); true');
  assert(xe('XSP.wheelSel') === 1, "moving right selects the right wheel slot");
  xe('xSpRelease("key"); true');
  assert.equal(xe('window.__sprayed.join(",")'), "volt", "releasing T stamps the picked slot spray");
  assert.equal(xe('XSP.pick'), "volt", "wheel pick becomes the quick-tap spray");
  assert(xe('!document.getElementById("xSpWheel").classList.contains("on")'), "wheel closes after release");
  xe('xSpPress("key"); true');
  await adv(40);
  xe('xSpRelease("key"); true');
  assert.equal(xe('window.__sprayed.join(",")'), "volt,volt", "quick tap T stamps last pick without wheel");
  xe('xSpPress("key"); true');
  await adv(250);
  xe(`document.querySelector('#xSpWheel .x-spw-slot[data-s="2"]').click(); true`);
  assert.equal(xe('window.__sprayed.join(",")'), "volt,volt,heart", "clicking a wheel slot stamps it");
  assert(xe('XSP.hold === null && !document.getElementById("xSpWheel").classList.contains("on")'), "wheel closes after slot click");
  xe('xSpray=window.__oS; xSpLive=window.__oL; delete window.__oS; delete window.__oL; true');

  // keybind rows
  const kb = xe('({spike:XS.keys.spike,next:XS.keys.nextW,prev:XS.keys.prevW,zoom:XS.keys.zoomLvl,html:document.getElementById("xKb").innerHTML})');
  assert.equal(kb.spike, "Digit4", "Equip Spike default 4"); assert.equal(kb.next, "WheelUp", "Cycle Next Weapon default Wheel Up"); assert.equal(kb.prev, "WheelDown", "Cycle Previous Weapon default Wheel Down"); assert.equal(kb.zoom, "", "Toggle Zoom Level default unbound");
  assert(/Equip Spike/.test(kb.html) && /Cycle to Next Weapon/.test(kb.html) && /Toggle Zoom Level/.test(kb.html), "new keybind rows rendered");

  // persistence: vs.set saved the new fields
  await adv(100);
  const saved = xe('JSON.parse(localStorage.getItem("vs.set")||"{}")');
  for (const k of ["agentMus", "videoMus", "allMus", "hrtf", "showInv", "hideHud", "teamXh", "mapNames", "leftHand", "invHoriz", "netBuf", "corpses", "blood", "tracers", "sharpen", "outlines", "opZoom", "xcAds", "adsSep"]) assert.ok(k in saved, "vs.set has " + k);
  if (H.errors.length) throw new Error("page exceptions: " + JSON.stringify(H.errors.slice(0, 2)));
  console.log("parity settings pass 2+3: search, reset, profiles, import/export code, separate Primary/ADS/Sniper colours, row reset arrows, hidden Video music, All music, HRTF, Show inventory / Hide HUD / team colour crosshair, 4-slot spray wheel + tap, region names, handedness, inventory orientation, net buffer, corpses/blood/tracers, music split + mute, sharpen, outlines, Operator zoom, new keybinds, hidden Replication, Practice section: ok");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
