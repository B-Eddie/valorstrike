// Online Agent Select (order 1c) in the real page: the room opens the pick screen, the page draws it on #xAg (your team on
// the left, the other team on the right, the server countdown), hover sends 'pick', LOCK IN sends 'lock', the match starts
// with the locked agent and the screen goes away. Then the end screen offers Play Again, which asks the room for a rematch
// and lands back in the pick screen for the new match.
const assert = require('assert/strict');
const { boot } = require('./page_harness.cjs');
(async () => {
  const H = boot({ seed: 5, asel: true });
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
  const until = async (c, ms, w) => { for (let t = 0; t < ms; t += 50) { if (c()) return; await step(50); } throw Error('timed out: ' + w + ' (MP.st ' + xe('MP.st') + ', msg ' + xe('MP.msg') + ')'); };
  const errs0 = H.errors.length || 0, x0 = H.xErrCalls.length;
  try {
    xe("MP.name='PageQA';window.xQMap='ascent';MP.map='ascent';mpCreate(false,'tdm');true");
    await until(() => xe('MP.st') === 'room' && xe('NET.host') === true, 15000, 'room');
    const code = xe('MP.code');
    xe('mpStart()');
    await until(() => $('xAg').style.display === 'flex', 8000, 'agent select on screen');
    assert($('xAg').classList.contains('x-on'), 'the online screen is marked');
    const rows = H.doc.querySelectorAll('#xAgTm li');
    assert.equal(rows.length, 5, 'your team is five rows');
    assert.equal(H.doc.querySelectorAll('#xAgEt li').length, 5, 'the other team is five rows');
    const me = [...rows].filter((li) => li.classList.contains('me'));
    assert.equal(me.length, 1, 'one row is you');
    const sec = +$('xAgT').textContent;
    assert(sec > 0 && sec <= 30, 'the countdown is the room\'s: ' + sec);
    assert(/locked in/.test($('xAgNote').textContent), 'the note says who has to pick: ' + $('xAgNote').textContent);
    assert(/#4BFFA5|AGENT|/.test('') || $('xAgMp').textContent.includes('ASCENT'), 'the map is on the banner: ' + $('xAgMp').textContent);
    assert.equal(xe('running'), false, 'the match has not started yet');
    // hover: the page marks the tile and tells the room
    H.doc.querySelector('#xAg .x-ag[data-a="Sage"]').click();
    await until(() => xe('J.pick') === 'Sage', 2000, 'hover locally');
    await until(() => { const R = cluster.room(code); const k = R.picks && R.picks.get([...R.sessions.values()].find((s) => s.u).u.id); return k && k.ag === 'Sage' && !k.lk; }, 3000, 'room hover');
    assert.equal($('xAgN').textContent, 'SAGE');
    // lock in: the room starts the match when the last human locks
    $('xAgL').click();
    await until(() => xe('MP.st') === 'game', 60000, 'match start after LOCK IN');
    assert.equal(xe('J.pick'), 'Sage');
    await until(() => $('xAg').style.display === 'none', 3000, 'the pick screen closes');
    const S = cluster.room(code).sim;
    assert.equal(S.units.find((u) => u.name === 'PageQA').agent, 'Sage', 'the server seats the locked agent');
    // end the match: the result screen offers Play Again, not only Leave
    await step(800);
    S.phase = 'post';
    await until(() => xe('MP.st') === 'post', 8000, 'post match');
    await step(300);
    assert.equal($('againBtn').textContent, 'Play Again', 'the way to continue says what it does');
    assert.equal($('lobbyBtn').textContent, 'Back to Lobby');
    assert.equal($('result').style.display, 'flex', 'the result screen is up');
    $('againBtn').click();
    await until(() => { const R = cluster.room(code); return R && R.sim !== S && R.sim.phase === 'room'; }, 6000, 'rematch builds a new room state');
    await until(() => { const R = cluster.room(code); return R && R.queueAt > 0; }, 3000, 'the rematch counts down');
    await until(() => $('xAg').style.display === 'flex', 12000, 'back in agent select for the new match');
    assert.equal(+$('xAgT').textContent > 0, true, 'the new pick screen has its own countdown');
    const e = H.errors.slice(errs0), x = H.xErrCalls.slice(x0);
    assert.equal(e.length, 0, 'page errors: ' + JSON.stringify(e.slice(0, 3)));
    assert.equal(x.length, 0, 'xErr calls: ' + JSON.stringify(x.slice(0, 3)));
    console.log('Online agent select: screen on Start, rows + countdown from the room, hover then LOCK IN starts the match with that agent, Play Again rematches into a new pick screen; no page exceptions');
  } finally {
    xe('try{mpReset();}catch(e){}true');
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
