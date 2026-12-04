// Tab scoreboard speaker icon mutes a teammate (as VALORANT: with the board's cursor shown by MB3, clicking the speaker icon on a
// player's row mutes them). This game has no voice / text chat and teammates place no pings; what teammates "say" is their
// voice lines (xVo: the line shown under the kill feed - callouts, "Spike down A!", "One left!", "That's an ace!"). Asserted
// (real page, offline 5v5):
//  1. every teammate row has a speaker icon (not muted); your own row has none.
//  2. a click on a teammate's icon (Tab held, MB3 cursor) mutes them: the icon shows muted (class mu, crossed speaker), survives
//     the 5 Hz board refresh, and the click does not shoot.
//  3. a muted teammate's voice lines are not shown (direct line, "planted the Spike" callout); another teammate's still are.
//  4. a callout said by "a teammate" (xVoMate, you dead) never picks a muted one while an unmuted one is alive.
//  5. a second click unmutes: the icon and the voice lines are back.
//  6. per match only: a new match (sbReset) clears every mute; nothing is written to localStorage.
//   node work/test_scoreboard_mute.cjs
'use strict';
const { boot } = require('./page_harness.cjs');
const H = boot({ real3: true, seed: 4 }), xe = H.xe;
const adv = async (ms) => { for (let t = 0; t < ms; t += 50) { H.advance(Math.min(50, ms - t)); await new Promise((r) => setImmediate(r)); } };
const cv = xe('renderer.domElement'), lockEv = () => H.dispatch(H.doc, H.mkEvent('pointerlockchange'));
cv.requestPointerLock = function () { const was = H.doc.pointerLockElement; H.doc.pointerLockElement = this; if (was !== this) setTimeout(lockEv, 0); return Promise.resolve(); };
H.doc.exitPointerLock = function () { if (!H.doc.pointerLockElement) return; H.doc.pointerLockElement = null; setTimeout(lockEv, 0); };
const tab = (down) => H.dispatch(H.win, H.mkEvent(down ? 'keydown' : 'keyup', { key: 'Tab', code: 'Tab' }));
const mb3 = () => { const e = H.mkEvent('mousedown', { button: 1 }); H.dispatch(H.doc.pointerLockElement ? cv : H.win, e); H.dispatch(H.win, H.mkEvent('mouseup', { button: 1 })); };
const fails = []; const check = (c, m) => { if (!c) fails.push(m); };
const row = (n) => xe('XSB.rows').find((R) => R.n === n);
const icon = (n) => { const R = row(n); return R && R.c[0].querySelector('.x-sbspk'); };
const isMu = (n) => { const i = icon(n); return !!i && String(i.className).split(/\s+/).includes('mu'); };
const click = (el) => { H.dispatch(el, H.mkEvent('mousedown', { button: 0 })); H.dispatch(el, H.mkEvent('mouseup', { button: 0 })); H.dispatch(el, H.mkEvent('click', { button: 0 })); };
const vo = () => xe('(()=>{const e=document.getElementById("xVo");return e&&e.style.display==="block"?e.textContent:"";})()');
const say = (who, txt) => { xe('xVoT=-1e9;const e=document.getElementById("xVo");if(e){e.style.display="none";e.textContent="";}true'); xe(`xVo(${JSON.stringify(who)},${JSON.stringify(txt)});true`); return vo(); };
(async () => {
  xe('J.pick="Jett";FV.pick="ascent";FV.srOn=0;FV.repOn=0;window.xSwift=0;xLob0=false;startFive();true');
  for (let i = 0; i < 100 && !xe('running'); i++) await adv(100); await adv(300);
  xe('FV.buy=0.05;true'); await adv(400);
  check(xe('running') && xe('mode') === 'five', 'setup: 5v5 running');
  tab(true); await adv(100); mb3(); await adv(300); check(xe('document.body.classList.contains("x-sbcur")'), 'setup: board cursor on');
  const mates = xe('XSB.rows.filter(R=>R.al&&R.n!=="You").map(R=>R.n)'); check(mates.length >= 2, 'setup: 2+ teammates on the board (' + mates.length + ')');
  const A = mates[0], B = mates[1];
  // 1
  check(mates.every((n) => icon(n) && !isMu(n)), '1. every teammate row has an unmuted speaker icon'); check(!icon('You'), '1. your own row has no speaker icon');
  // 2
  const a0 = xe('ammo'); click(icon(A)); await adv(450);
  check(isMu(A), '2. clicking ' + A + "'s speaker icon shows it muted"); check(!isMu(B), '2. ' + B + ' not muted');
  check(xe('ammo') === a0, '2. the click did not shoot');
  // 3
  check(say(A, 'Need backup!') === '', '3. a muted teammate\'s voice line is not shown');
  check(/Need backup/.test(say(B, 'Need backup!')), "3. an unmuted teammate's voice line is shown");
  xe('xVoT=-1e9;true'); xe(`feed(${JSON.stringify(A + ' planted the Spike on A')});true`); check(!/Spike down/.test(vo()), '3. a muted teammate\'s "Spike down" callout is not shown');
  // 4
  const mate = xe(`(()=>{const h=player.hp;player.hp=0;try{return xVoMate();}finally{player.hp=h;}})()`); check(mate !== A, '4. "a teammate" callout picks an unmuted teammate (got ' + mate + ')');
  // 5
  click(icon(A)); await adv(450); check(!isMu(A), '5. a second click unmutes'); check(/Hello/.test(say(A, 'Hello')), '5. their voice lines are back');
  // 6
  click(icon(A)); await adv(450); check(isMu(A), '6. setup: muted again');
  const ls = xe('JSON.stringify(Object.assign({},localStorage))'); check(!/mute/i.test(ls), '6. no mute kept in localStorage');
  xe('sbReset();board();true'); await adv(300); check(/Hi again/.test(say(A, 'Hi again')), '6. a new match clears the mute (voice line shown)');
  if (icon(A)) check(!isMu(A), '6. icon unmuted in the new match');
  const errs = H.errors.filter((e) => !/requestPointerLock needs a user gesture|unexpected external script models\/valorant\/agents\/manifest\.js/.test(e.msg)); check(!errs.length, 'page errors: ' + JSON.stringify(errs.slice(0, 3)));
  if (fails.length) { console.error('FAILED:\n - ' + fails.join('\n - ')); process.exit(1); }
  console.log('Scoreboard mute: the speaker icon mutes / unmutes a teammate\'s voice lines for this match'); process.exit(0);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
