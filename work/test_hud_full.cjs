// Full HUD pass (Eddie reference 2026-12-17): static guards for the <style id="xHudFull"> layer, the new HUD nodes and the
// change-only sync hook. Browser evidence: screenshots/hud_full/after-* (1280x720 + 390x844, offline + online).
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const i0 = html.indexOf('<style id="xHudValorant">'), i1 = html.indexOf('<style id="xHudFull">');
assert(i0 > 0 && i1 > i0, 'xHudFull follows xHudValorant (its rules win the cascade)');
const css = html.slice(i1, html.indexOf('</style>', i1));
// layout features asked for in the reference: outlined hex timer + notch, large map + meta, portrait strips, kill feed,
// rosters, vitals/nameplate, ability bar + ult emblem + slow status, weapon panel, big ammo, credits, replay hint.
for (const s of [
  '#game.x-hideinv:not(.x-hidehud) .x-brs{display:flex!important}',
  '#game .x-top .x-tm::before{', '#game .x-top::after{', '#game .x-top .x-pp i.dead{',
  '#game #xMap{', '#game .x-mapmeta{', '#game .x-mapmeta b{',
  '#game #feed .kf.kf--k{height:28px!important',
  '#xObs{top:auto!important;bottom:132px!important',
  '#xObs .x-obr{height:30px!important', '#xObs .x-obc.en .x-obr{',
  '#game .hud.x-bl{', '#game .x-bl .x-hp{', '#game .x-vb{',
  '#game .x-ab .x-as::after{', '#game .x-ab #jX{', '#game .x-ab #jX.rdy .x-ai{', '#game .x-ult{', '#game .x-ult.on{display:flex}', '#game .x-st.on{display:flex}',
  '#game .x-wpn{', '#game .x-br #xMag::before{', '#game #xCr{', '#game .x-replay{',
  '#game .x-plate{', '#game .x-pla{', '#game .x-pli{',
  '#xMpHud.x-mphud{', 'body.x-obs-on #xPlate{display:none!important}', 'body.x-obs-on #xReplay{display:none!important}', 'body.x-ld-on #xMap', '#game #xSpkC{',
  '@media (min-width:481px) and (pointer:fine){', '@media (max-width:820px){', '@media (max-width:480px){', '@media (pointer:coarse){'
]) assert(css.includes(s), 'xHudFull rule missing: ' + s);
assert(!css.includes('#game #xObs'), '#xObs is a body child, not inside #game');
// new nodes inside #game, old ids kept
for (const id of ['xMapMeta', 'xMapLoc', 'xMapFps', 'xWpn', 'xWpnS', 'xWpnN', 'xReplay', 'xPlate', 'xPlateA', 'xPlateN', 'xPlateI', 'xUlt', 'xUltI', 'xUltP', 'xSt', 'xStT',
  'xMap', 'xHp', 'xArm', 'xMag', 'xRs', 'xCr', 'xCrN', 'xAb', 'jC', 'jQ', 'jE', 'jX']) assert(new RegExp('id="' + id + '"').test(html), 'HUD id missing: ' + id);
assert(html.includes('p.id = "xPips"'), 'dynamic ult pips kept');
assert(/#game \.x-ab\[data-ag="Chamber"\] #jQ em\{top:50%!important[^}]*transform:translate\(-50%,-50%\)!important/.test(css), 'Chamber Q badge centred inside the reticle over the generic em rule');
assert(/#game \.x-ab #jX em\{font-size:0!important/.test(css), 'X fraction text hidden; diamond pips stay visible');
assert(/function xChRounds\(\)[\s\S]*?NET\.socket && BC\.eq === "hp"[\s\S]*?n \+= a/.test(html), 'xChRounds adds the loaded Headhunter round online');
assert(html.includes('const hq = xChRounds();') && html.includes('id === "jQ" && J.pick === "Chamber"'), 'Chamber Q badge and charge pips use live Headhunter rounds');
assert(/<div class="hud x-fr x-mapmeta" id="xMapMeta"><b id="xMapLoc">/.test(html), 'map meta markup');
assert(/FPS del cliente:<\/i> <em id="xMapFps">/.test(html) && /Latencia de renderizado \(GPU\): 0\.2ms/.test(html), 'FPS / GPU line');
assert(/<div class="hud x-plate" id="xPlate">/.test(html) && /Mostrar interfaz de repetición/.test(html), 'plate + replay hint');
assert(/<div class="hud x-ult" id="xUlt"[\s\S]*?<div class="hud x-st" id="xSt"[\s\S]*?RALENTIZADO/.test(html), 'ult emblem + slow status');
assert(/<div class="hud x-wpn" id="xWpn"><svg id="xWpnS"/.test(html) && html.indexOf('id="xWpn"') < html.indexOf('id="xCr"'), 'weapon panel above credits');
// change-only sync: cached fields, FPS 2 Hz, map label + nameplate + weapon + ult emblem + slow status
const sync = html.slice(html.indexOf('function xHudFullSync() {'), html.indexOf('function xHud() {'));
assert(sync.length > 200, 'xHudFullSync present');
for (const s of ['now - H.ft >= 500', 'H.fps !== fps', 'H.plN !== nm', 'H.plAg !== ag', 'H.wn !== w', 'BUY_SIL', 'H.ultOn !== on', 'H.ultAg !== ag || H.ultN !== ultN', 'abIco(ag, 3)', 'xTagK(player) < 0.99', 'sgSlow(player) < 0.99', 'BC.pst > now', 'H.slow !== slow', 'se.classList.toggle("on", slow)', 'bd.classList.toggle("x-obs-on", obsOn)', 'bd.classList.toggle("x-ld-on", ldOn)'])
  assert(sync.includes(s), 'xHudFullSync missing: ' + s);
assert(/try \{ xHudFullSync\(\); \} catch \(e\) \{\}/.test(html), 'xHud calls the sync hook');
// bottom HUD reference pass (Eddie crop 2026-12-17): trapezoid plates + teal ready fill + X diamond pips + ticks + angular health/ammo lines
const ref = css.slice(css.indexOf('/* Bottom HUD reference pass'));
assert(ref.length > 1000, 'bottom HUD reference pass present at the end of xHudFull');
for (const s of [
  '#game #xAb{--slot-w:86px;--slot-h:104px;--slot-gap:16px;',
  'background-size:16px 1px,16px 1px,16px 1px!important;background-position:left 86px top 36px,left 188px top 36px,left 290px top 36px!important',
  '#game #xAb .x-as{width:var(--slot-w)!important;height:var(--slot-h)!important;',
  'opacity:1!important;-webkit-backdrop-filter:none!important',
  '#game #xAb .x-as::before{', 'clip-path:polygon(evenodd,0 0,100% 0,85% 100%,15% 100%,0 0,1.5px 1.5px,',
  'background:rgba(244,240,232,.95)!important',
  '#game #xAb .x-as:not(.off)::before{background:#dcfff6!important;filter:drop-shadow(0 0 9px rgba(95,231,201,.75))',
  '#game #xAb .x-as>i{', 'clip-path:polygon(0 0,100% 0,85% 100%,15% 100%)!important',
  'linear-gradient(180deg,rgba(232,228,220,.84),rgba(186,182,174,.72))!important',
  '#game #xAb .x-as.off>i{background:linear-gradient(180deg,rgba(232,228,220,.84),rgba(186,182,174,.72))!important}',
  '#game #xAb .x-as:not(.off)>i{background:conic-gradient(rgba(6,18,18,.22) calc(var(--p,0) * 1turn),transparent 0),#63e7ca!important}',
  '#game #xAb .x-as::after{', 'bottom:var(--ul-b)!important;width:var(--ul-w)!important;height:2px!important',
  '#game #xAb .x-as:not(.off)::after{background:#a9fff0!important;box-shadow:0 0 6px rgba(95,231,201,.85)!important}',
  '#game #xAb .x-as b{', 'color:#fff!important;opacity:.96!important',
  '#game #xAb .x-as>em{display:none!important}', '#game #xAb .x-as .x-pp{display:none!important}',
  '#game #xAb #xPips{', 'bottom:var(--pip-b)!important;margin:0!important;', 'opacity:1!important;pointer-events:none;z-index:3}',
  '#game #xAb #jX .x-pip{width:6px!important;height:6px!important;min-width:6px;margin:0!important;',
  'transform:rotate(45deg)!important;border-radius:0!important;border:1px solid #162426!important;background:#4d6063!important',
  '#game #xAb #jX .x-pip.on{background:#61f0d5!important;border-color:#c4fff4!important',
  '#game #xAb #jX:not(.rdy) .x-ai{opacity:.36!important',
  '#game #xAb.x-ab[data-ag="Chamber"] #jQ em{display:block!important;top:calc(var(--xi-top) + var(--xi-size) - 1px)!important',
  '#game .x-bl::before{', 'M0 100L100 0', 'left 183px bottom 67px / calc(100% - 183px) 1.5px no-repeat',
  '#game .x-brs::before{', 'M0 0L100 100', 'right 175px bottom 67px / calc(100% - 175px) 1.5px no-repeat',
  '#game .x-brs .x-br #xMag::before{display:none!important}',
  '#game .x-brs .x-br #xRs::after{content:"";display:inline-block!important;width:14px!important;height:16px!important',
  '@media (max-width:820px){', '--slot-w:42px;--slot-h:70px;--slot-gap:3px;', '--pip-b:34px;',
  '#game #xAb #jX .x-pip{width:4px!important;height:4px!important;min-width:4px}',
  '#game #xAb #xPips{gap:1px!important}',
  '#game .x-brs .x-br #xRs::after{width:10px!important;height:12px!important;margin-left:3px!important}'
]) assert(ref.includes(s), 'bottom HUD reference rule missing: ' + s);
assert(ref.indexOf('#game #xAb .x-as>i{') > 0 && ref.indexOf('#game #xAb .x-as>i{') < ref.indexOf('#game #xAb .x-as:not(.off)>i{'), 'plate fill targets direct child i only (never the X pips)');
assert(ref.indexOf('#game #xAb #jX .x-pip{') > 0 && ref.indexOf('#game #xAb #jX .x-pip{') < ref.indexOf('#game #xAb #jX .x-pip.on{'), 'X pips idle dark grey before charged teal');
console.log('HUD full pass: xHudFull after xHudValorant, top bar / map + meta / feed / rosters / vitals + nameplate / ability bar + ult emblem + slow status / weapon panel + ammo + credits + replay hint; old ids kept; change-only sync hook');
