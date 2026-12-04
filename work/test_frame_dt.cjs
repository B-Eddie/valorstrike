// Frame pacing (perf2, 3 Dec 2026, Jeff: "investigate why playing on high quality, 50% render scale, shadow off, decor off is choppy").
// Game time per frame must follow the rAF timestamp (vsync-aligned frame start), not a clock read part-way into loop(): the hooks
// that run before it (minimap redraw every 80 ms, blobs, teleporters, xAdapt, xGate) cost a different amount each frame, so a
// performance.now() read after them gave uneven deltas at a perfectly steady frame rate (motion judder).
//  A. xFrameDt with timestamps advances exactly by the timestamp deltas, whatever the wall clock reads when it is called.
//  B. no timestamp / stub clock / patched getDelta / clock not started -> the clock's own getDelta (tests and harnesses that
//     drive time through it keep working).
//  C. a clock reset after the frame began (resume, round start: clock.getDelta()) gives 0, never a negative step.
//  D. loop() passes its rAF timestamp to xRealDt (XRT.ts) and xRealDt uses xFrameDt.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const fn = (nm) => { const i = html.indexOf('\nfunction ' + nm + '('); assert(i >= 0, nm + ' missing'); let d = 0, j = html.indexOf('{', i); for (; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}' && !--d) break; } return html.slice(i + 1, j + 1); };
const xFrameDt = new Function(fn('xFrameDt') + '\nreturn xFrameDt;')();
let wall = 0; // a THREE.Clock work-alike on a controllable wall clock
class Clock { constructor() { this.running = false; this.oldTime = 0; this.elapsedTime = 0; this.startTime = 0; }
  start() { this.startTime = wall; this.oldTime = this.startTime; this.elapsedTime = 0; this.running = true; }
  getDelta() { let d = 0; if (!this.running) { this.start(); return 0; } const n = wall; d = (n - this.oldTime) / 1000; this.oldTime = n; this.elapsedTime += d; return d; } }
const GD = Clock.prototype.getDelta;
// A: frames every 16.667 ms; the call happens 0..6 ms into each frame (uneven hook cost)
{ const c = new Clock(); wall = 1000; c.getDelta(); const out = [], ref = []; let ts = 1000;
  for (let i = 0; i < 120; i++) { ts += 1000 / 60; wall = ts + [0, 6, 1, 4, 0.5, 5][i % 6]; out.push(xFrameDt(c, ts, GD) * 1000); }
  for (const v of out.slice(1)) assert.ok(Math.abs(v - 1000 / 60) < 1e-6, 'steady 60 Hz frames give steady 16.667 ms steps (got ' + v.toFixed(3) + ')');
  // the old way (clock read after the hooks) for contrast: same frames, steps swing by the hook cost
  const c2 = new Clock(); wall = 1000; c2.getDelta(); ts = 1000; for (let i = 0; i < 120; i++) { ts += 1000 / 60; wall = ts + [0, 6, 1, 4, 0.5, 5][i % 6]; ref.push(c2.getDelta() * 1000); }
  assert.ok(Math.max(...ref.slice(1)) - Math.min(...ref.slice(1)) > 8, 'reference: a clock read inside the frame swings with hook cost');
  assert.ok(Math.abs(c.elapsedTime * 1000 - (ts - 1000)) < 1e-6, 'elapsedTime follows the timestamps'); }
// B
{ const c = new Clock(); wall = 50; assert.equal(xFrameDt(c, 60, GD), 0, 'clock not started: getDelta starts it'); assert.equal(c.running, true);
  wall = 80; assert.equal(xFrameDt(c, 0, GD), 0.03, 'no timestamp: getDelta'); wall = 90; assert.equal(xFrameDt(c, undefined, GD), (90 - 80) / 1000, 'undefined timestamp: getDelta');
  const p = new Clock(); p.start(); p.getDelta = () => 0.25; assert.equal(xFrameDt(p, 5000, GD), 0.25, 'patched getDelta (test harness) wins');
  const stub = { getDelta: () => 0 }; assert.equal(xFrameDt(stub, 5000, GD), 0, 'stub clock (no running / oldTime) -> its getDelta'); }
// C
{ const c = new Clock(); wall = 0; c.start(); wall = 500; c.getDelta(); /* reset at 500 */ assert.equal(xFrameDt(c, 490, GD), 0, 'frame began before the reset: 0');
  assert.equal(c.oldTime, 500); assert.ok(Math.abs(xFrameDt(c, 516.5, GD) - 0.0165) < 1e-9, 'next frame: from the reset'); }
// D
assert.match(html, /function loop\(ts\) \{\n  loop\.id = requestAnimationFrame\(loop\); XRT\.ts = typeof ts === "number" \? ts : 0;/, 'loop() stores its rAF timestamp');
assert.match(fn('xRealDt'), /const ts = XRT\.ts; XRT\.ts = 0; const r = xFrameDt\(clock, ts, THREE\.Clock\.prototype\.getDelta\)/, 'xRealDt uses the frame timestamp');
console.log('PASS test_frame_dt');
