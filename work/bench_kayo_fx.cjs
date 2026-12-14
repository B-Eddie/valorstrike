// KAY/O effect cost: the frame-step time of the real page (fake DOM, real three.js scene graph, no WebGL) with
// nothing cast vs. all three KAY/O effects live. Run on the before and the after build:
//   node work/bench_kayo_fx.cjs
const { boot } = require('./page_harness.cjs');
const ms = (a, b) => (Number(b - a) / 1e6);
(async () => {
  const H = boot({ real3: true, seed: 11 }), xe = H.xe;
  xe('J.pick="KAY/O";FV.pick="ascent";FV.srOn=0;window.xSwift=false;xLob0=false;startFive();true');
  for (let i = 0; i < 20; i++) { H.advance(50); await new Promise(r => setImmediate(r)); }
  xe('FV.buy=0;true');
  for (let i = 0; i < 10; i++) { H.advance(50); await new Promise(r => setImmediate(r)); }
  const run = async (n) => { const t0 = process.hrtime.bigint(); for (let i = 0; i < n; i++) { H.advance(1000 / 60); await new Promise(r => setImmediate(r)); } return ms(t0, process.hrtime.bigint()) / n; };
  const idle = await run(180);
  // all three at once: C (fragment), E (knife), X (EMP) on the same frame
  xe('J.c=1;J.e=1;J.cd.c=0;J.cd.e=0;J.ult=8;J.cd.x=0;true');
  H.key('KeyC', true); H.key('KeyE', true); H.key('KeyX', true); H.advance(20);
  H.key('KeyC', false); H.key('KeyE', false); H.key('KeyX', false);
  const busy = await run(180);
  console.log(JSON.stringify({ build: process.env.BUILD || 'current', fps_idle: +(1000 / idle).toFixed(1), fps_all3: +(1000 / busy).toFixed(1), ms_idle: +idle.toFixed(3), ms_all3: +busy.toFixed(3), fx: xe('JSON.stringify((J.a18fx||[]).map(f=>f.kind||"fly"))') }));
  process.exit(0);
})();
