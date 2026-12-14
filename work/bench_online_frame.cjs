// Online frame cost in the page (headless harness: real page code, fake DOM, in-process server). Boots a TDM match, runs
// N animation frames and reports the page's own VSLag series (frameCpuMs, render CPU, snapshot apply, interpolation delay,
// rtt) plus the wall time of the frame calls. Same harness, same seed: comparable before / after a client change.
//   node work/bench_online_frame.cjs before|after
const { boot } = require('./page_harness.cjs');
(async () => {
  const label = process.argv[2] || 'run';
  const H = boot({ seed: 5 });
  const xe = H.xe, $ = (id) => H.doc.getElementById(id);
  const { localCluster } = await import('../server/tools/local-cluster.mjs');
  const cluster = await localCluster({ env: { ALLOW_LOCAL_ORIGIN: 'true' } });
  const codes = new Set(); let pending = 0;
  const settle = async () => { const end = Date.now() + 120000; const busy = () => pending > 0 || [...codes].some((c) => { const r = cluster.room(c); return r && [...r.sessions.values()].some((s) => s.authenticating && !s.u); }); while (busy() && Date.now() < end) await new Promise((r) => setTimeout(r, 2)); };
  class WS {
    constructor(url) {
      const q = Object.fromEntries(new URL(url.replace(/^ws/, 'http')).searchParams);
      this.readyState = 0; const api = cluster.connect(q); this.api = api; pending++; let settled = false;
      const done = () => { if (!settled) { settled = true; pending--; } };
      if (q.code) codes.add(q.code);
      api.on('open', () => { done(); this.readyState = 1; this.onopen && this.onopen({}); });
      api.on('message', (m) => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data: JSON.stringify(m) }); });
      api.on('close', (e) => { if (this.readyState === 3) return; this.readyState = 3; this.onclose && this.onclose({ code: e.code, reason: e.reason }); });
      api.on('error', () => { done(); this.readyState = 3; });
    }
    send(d) { if (this.readyState !== 1) throw Error('send on closed socket'); this.api.send(d); }
    close() { if (this.readyState === 3) return; this.readyState = 3; this.api.close(); }
  }
  WS.OPEN = 1; H.win.WebSocket = WS;
  const f0 = H.win.fetch;
  H.win.fetch = function (u) { u = String(u); if (/\/health$/.test(u)) return cluster.fetch('/health'); return f0(u); };
  H.win.__ls = new Map(); H.win.__ls.getItem = (k) => H.win.__ls.has(k) ? H.win.__ls.get(k) : null;
  H.win.__ls.setItem = (k, v) => H.win.__ls.set(k, String(v)); H.win.__ls.removeItem = (k) => H.win.__ls.delete(k);
  xe('nmEnsure=function(){return Promise.resolve(null);};window.xvAgentsReady=xvAgentsReady=function(){return Promise.resolve([]);};xvPreloadAgents=function(){};true');
  const step = async (ms) => { for (let t = 0; t < ms; t += 50) { if (xe('MP.code')) codes.add(xe('MP.code')); await settle(); await cluster.advance(50); H.advance(50); } };
  const until = async (c, ms, w) => { for (let t = 0; t < ms; t += 50) { if (c()) return; await step(50); } throw Error('timed out: ' + w); };
  xe("MP.name='Bench';window.xQMap='ascent';MP.map='ascent';mpCreate(false,'tdm');true");
  await until(() => xe('MP.st') === 'room' && xe('NET.host') === true, 15000, 'room');
  xe('mpStart()');
  await until(() => xe('MP.st') === 'game' && xe('NET.ready'), 60000, 'game');
  await step(1500);
  const N = 300, wall = [];
  xe('try{window.VSLag.start()}catch(e){}true');
  for (let i = 0; i < N; i++) {
    const t = process.hrtime.bigint();
    await settle();
    await cluster.advance(1000 / 60);
    H.frameMs(1000 / 60);
    wall.push(Number(process.hrtime.bigint() - t) / 1e6);
  }
  const report = JSON.parse(xe('JSON.stringify(window.VSLag.report())'));
  const pct = (a, p) => { const v = [...a].sort((x, y) => x - y); return +v[Math.min(v.length - 1, Math.floor(v.length * p))].toFixed(3); };
  const out = { label, frames: N, wallFrameMs: { mean: +(wall.reduce((a, b) => a + b, 0) / wall.length).toFixed(3), p50: pct(wall, .5), p95: pct(wall, .95) }, page: {} };
  for (const k of ['frameCpuMs', 'frameGapMs', 'renderSubmitMs', 'snapshotApplyMs', 'remoteInterpolationMs', 'effectSyncMs', 'rttMs', 'interpolationDelayMs', 'incomingMessageChars'])
    if (report[k]) out.page[k] = { mean: +report[k].mean.toFixed(3), p95: +report[k].recentP95.toFixed(3) };
  console.log(JSON.stringify(out));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
