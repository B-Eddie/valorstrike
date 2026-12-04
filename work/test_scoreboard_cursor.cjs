// Tab scoreboard "[ MB3 ]: TOGGLE CURSOR" (as VALORANT): with Tab held, the middle mouse button frees the pointer and shows the
// cursor over the board; MB3 again, or letting go of Tab, takes the mouse back. Asserted (real page, offline 5v5):
//  1. Tab alone shows the board and keeps the lock; MB3 with Tab held unlocks, body gets x-sbcur, the board takes the pointer
//     (pointer-events auto), the game is NOT paused (the pause-on-lock-loss rule skips it) and no "Click to aim" prompt shows.
//  2. while the cursor is shown, a left click neither shoots (ammo unchanged) nor re-locks, and mouse moves do not turn the view.
//  3. MB3 again re-locks (a gesture) and clears x-sbcur; the board stays up while Tab is held.
//  4. MB3 on, then releasing Tab: board hidden, cursor mode off, the lock comes back (Chrome grants a re-lock after the page's
//     own exitPointerLock), not paused.
//  5. strict browser (Firefox: a re-lock only inside a gesture, keyup is none): releasing Tab leaves no lock, cursor mode off,
//     the "Click to aim" prompt shows, and the first click locks without a shot.
//  6. MB3 without Tab does nothing (lock kept, no x-sbcur).
//   node work/test_scoreboard_cursor.cjs
'use strict';
const { boot } = require('./page_harness.cjs');
const H = boot({ real3: true, seed: 4 }), xe = H.xe;
const adv = async (ms) => { for (let t = 0; t < ms; t += 50) { H.advance(Math.min(50, ms - t)); await new Promise((r) => setImmediate(r)); } };
// pointer lock as a browser grants it: inside a user gesture, or (Chrome, STRICT off) after the page dropped the lock itself
const ACT = new Set(['mousedown', 'mouseup', 'click', 'keydown', 'pointerdown', 'pointerup', 'touchend']); let act = false, STRICT = false, pageExit = false;
const d0 = H.dispatch; H.dispatch = (t, e) => { const a = act; act = a || (ACT.has(e.type) && e.key !== 'Escape' && e.code !== 'Escape'); try { return d0(t, e); } finally { act = a; } };
const cv = xe('renderer.domElement'), lockEv = () => H.dispatch(H.doc, H.mkEvent('pointerlockchange'));
cv.requestPointerLock = function () { if (!act && (STRICT || !pageExit)) { setTimeout(() => H.dispatch(H.doc, H.mkEvent('pointerlockerror')), 0); return Promise.reject(new Error('NotAllowedError: requestPointerLock needs a user gesture')); }
  pageExit = false; const was = H.doc.pointerLockElement; H.doc.pointerLockElement = this; if (was !== this) setTimeout(lockEv, 0); return Promise.resolve(); };
H.doc.exitPointerLock = function () { if (!H.doc.pointerLockElement) return; pageExit = true; H.doc.pointerLockElement = null; setTimeout(lockEv, 0); };
const locked = () => H.doc.pointerLockElement === cv;
const hint = () => xe('(()=>{const e=document.getElementById("xLockHint");return !!e&&!e.hidden&&e.style.display!=="none";})()');
const boardOn = () => xe('document.getElementById("xBoard").classList.contains("on")');
const cur = () => xe('document.body.classList.contains("x-sbcur")');
const tab = (down) => H.dispatch(H.win, H.mkEvent(down ? 'keydown' : 'keyup', { key: 'Tab', code: 'Tab' }));
const mb3 = () => { const e = H.mkEvent('mousedown', { button: 1 }); H.dispatch(H.doc.pointerLockElement ? cv : H.win, e); H.dispatch(H.win, H.mkEvent('mouseup', { button: 1 })); };
const ammo = () => xe('ammo');
const fails = []; const check = (c, m) => { if (!c) fails.push(m); };
(async () => {
  act = true; xe('J.pick="Jett";FV.pick="ascent";FV.srOn=0;FV.repOn=0;window.xSwift=0;xLob0=false;startFive();true'); act = false;
  for (let i = 0; i < 100 && !xe('running'); i++) await adv(100); await adv(300);
  xe('FV.buy=0.05;true'); await adv(400); // past the buy phase
  check(xe('running') && xe('mode') === 'five', 'setup: 5v5 running'); check(locked(), 'setup: lock held');
  // 6. MB3 without Tab
  mb3(); await adv(100); check(locked() && !cur(), '6. MB3 without Tab changed nothing');
  // 1. Tab + MB3
  tab(true); await adv(100); check(boardOn() && locked(), '1. Tab shows the board and keeps the lock');
  mb3(); await adv(300);
  check(!locked(), '1. MB3 with Tab held unlocks the pointer'); check(cur(), '1. body.x-sbcur set (cursor shown)');
  check(!xe('paused'), '1. not paused by the lock loss'); await adv(800); check(!hint(), '1. no "Click to aim" prompt while the board cursor is shown');
  // 2. clicks / moves with the cursor shown
  const a0 = ammo(), yaw0 = xe('JSON.stringify([yaw,pitch])');
  H.mouse(0, true); H.mouse(0, false); await adv(200); H.look(200, 50); await adv(100);
  check(ammo() === a0, '2. a click with the cursor shown does not shoot (' + a0 + ' -> ' + ammo() + ')'); check(!locked(), '2. a click with the cursor shown does not re-lock');
  check(xe('JSON.stringify([yaw,pitch])') === yaw0, '2. mouse moves do not turn the view');
  // 3. MB3 again
  mb3(); await adv(200); check(locked(), '3. MB3 again re-locks'); check(!cur(), '3. x-sbcur cleared'); check(boardOn(), '3. board stays while Tab is held');
  // 4. MB3 on, release Tab (Chrome)
  mb3(); await adv(200); check(!locked() && cur(), '4. setup: cursor on again'); tab(false); await adv(300);
  check(!boardOn(), '4. releasing Tab hides the board'); check(!cur(), '4. releasing Tab ends cursor mode'); check(locked(), '4. releasing Tab re-locks'); check(!xe('paused'), '4. not paused');
  // 5. strict browser
  STRICT = true; tab(true); await adv(100); mb3(); await adv(200); check(!locked() && cur(), '5. setup: cursor on (strict)');
  tab(false); await adv(1000); check(!cur() && !boardOn(), '5. cursor mode off after Tab release'); check(!xe('paused'), '5. not paused');
  check(!locked() && hint(), '5. no lock -> "Click to aim" prompt shows');
  const a1 = ammo(); H.mouse(0, true); H.mouse(0, false); await adv(200); check(locked(), '5. first click locks'); check(ammo() === a1, '5. that click does not shoot');
  const errs = H.errors.filter((e) => !/requestPointerLock needs a user gesture|unexpected external script models\/valorant\/agents\/manifest\.js/.test(e.msg)); check(!errs.length, 'page errors: ' + JSON.stringify(errs.slice(0, 3)));
  if (fails.length) { console.error('FAILED:\n - ' + fails.join('\n - ')); process.exit(1); }
  console.log('Scoreboard cursor: MB3 with Tab held frees / re-takes the pointer, Tab release re-locks (or prompts on strict browsers), no shots, no pause'); process.exit(0);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
