// Online match flow (agent select, cancel / auto-lock, post-match rematch) on the real worker in a local cluster.
// A page asks for the pick screen with sel:1 in 'hi'; a room of pages that did not ask keeps the old instant start.
import assert from 'node:assert/strict';
import {localCluster} from './tools/local-cluster.mjs';

const C = await localCluster({env: {ALLOW_LOCAL_ORIGIN: 'true'}});
const until = async (pred, ms, why) => { const end = C.clock.now() + ms; while (!pred()) { if (C.clock.now() > end) throw Error('timed out: ' + why); await C.advance(50); } };

class Cl {
  constructor(name) { this.n = name; this.msgs = []; this.room = null; this.you = null; this.asel = null; this.start = null; }
  hook(q) {
    this.s = C.connect(q);
    this.s.on('message', (m) => {
      this.msgs.push(m);
      if (m.t === 'room') this.room = m;
      if (m.t === 'welcome') this.you = m.you;
      if (m.t === 'asel') this.asel = m;
      if (m.t === 'start') { this.start = m; this.s.send(JSON.stringify({t: 'ready'})); }
    });
    this.s.on('open', () => this.s.send(JSON.stringify({t: 'hi', n: this.n, ag: 'Jett', sel: 1, batch: 1, ack: 1})));
    return this;
  }
  send(m) { this.s.send(JSON.stringify(m)); }
  last(t) { return this.msgs.filter((m) => m.t === t).at(-1); }
  row() { return this.asel && this.asel.pl ? this.asel.pl.find((p) => p.id === this.you) : null; }
}

// 1. Start opens Agent Select, not the match: both players get the pick screen with their own row and the countdown.
{
  const code = 'ASELAA';
  const A = new Cl('Lead').hook({create: 1, code, mode: 'tdm', map: 'ascent'});
  await until(() => A.room && A.you != null, 8000, 'room');
  const B = new Cl('Mate').hook({code});
  await until(() => B.room && B.room.pl.length === 2 && A.room.pl.length === 2, 8000, 'join');
  A.send({t: 'start'});
  await until(() => A.asel && B.asel, 4000, 'agent select for both');
  const R = C.room(code);
  assert.equal(R.sim.phase, 'select', 'the match waits for the picks');
  assert.equal(A.asel.pl.length, 2);
  assert.equal(A.asel.sec > 0 && A.asel.sec <= 30, true, 'server countdown: ' + A.asel.sec);
  assert.equal(A.asel.map, 'ascent');
  assert.equal(A.row().ag, 'Jett', 'the row starts on the agent the page had');
  assert.equal(A.row().lk, 0);
  assert.equal(B.row().id === A.row().id, false, 'each player has its own row');
  // a hover changes the row only (no lock)
  A.send({t: 'pick', ag: 'Sage'});
  await until(() => A.asel.pl.find((p) => p.id === A.you).ag === 'Sage' && A.asel.pl.find((p) => p.id === A.you).lk === 0, 2000, 'hover');
  // lock both, with the agents each one hovered
  B.send({t: 'lock', ag: 'Omen'});
  await until(() => B.asel.pl.find((p) => p.id === B.you).lk === 1, 2000, 'B locked');
  A.send({t: 'lock', ag: 'Sage'});
  await until(() => A.start && B.start, 4000, 'match starts once every human locked');
  assert.equal(A.start.gm, 'tdm');
  assert.equal(R.sim.phase, 'game');
  assert.equal(R.sim.units.find((u) => u.name === 'Lead').agent, 'Sage', 'the locked agent is the unit the server seats');
  assert.equal(R.sim.units.find((u) => u.name === 'Mate').agent, 'Omen');
  console.log('Agent select: start opens the pick screen, hover then lock, the match starts with the locked agents');
}

// 2. An ally's locked agent cannot be taken (two allies, one team).
{
  const code = 'ASELBB';
  const A = new Cl('Lead').hook({create: 1, code, mode: 'tdm', map: 'ascent'});
  await until(() => A.room && A.you != null, 8000, 'room2');
  const B = new Cl('Mate').hook({code});
  await until(() => B.room && A.room.pl.length === 2, 8000, 'join2');
  A.send({t: 'start'});
  await until(() => A.asel && B.asel, 4000, 'select2');
  const R = C.room(code);
  // put both humans on one side for this check (TDM seats them on opposite teams)
  const ua = R.sim.units.find((u) => u.name === 'Lead'), ub = R.sim.units.find((u) => u.name === 'Mate');
  ub.team = ua.team;
  A.send({t: 'lock', ag: 'Sage'});
  await until(() => A.asel.pl.find((p) => p.id === A.you).lk === 1, 2000, 'A locked Sage');
  B.send({t: 'pick', ag: 'Sage'});
  await until(() => B.asel && B.asel.pl.some((p) => p.id === B.you && p.ag === 'Sage' && p.lk === 0), 2000, 'hover Sage');
  B.send({t: 'lock', ag: 'Sage'});
  await until(() => B.asel && B.asel.pl.some((p) => p.id === B.you && p.ag === 'Sage' && p.lk === 0), 2000, 'duplicate refused');
  assert.equal(R.sim.units.find((u) => u.name === 'Lead').agent, 'Sage');
  A.send({t: 'bye'}); B.send({t: 'bye'});
  await C.flush();
  console.log('Agent select: a locked ally agent cannot be locked by a teammate');
}

// 3. Nobody picks: VALORANT cancels the match at 0, back to the lobby (never a dead screen).
{
  const code = 'ASELCC';
  const A = new Cl('Lead').hook({create: 1, code, mode: 'tdm', map: 'ascent'});
  await until(() => A.room && A.you != null, 8000, 'room3');
  const B = new Cl('Mate').hook({code});
  await until(() => A.room.pl.length === 2, 8000, 'join3');
  A.send({t: 'start'});
  await until(() => A.asel, 4000, 'select3');
  await until(() => A.last('qx'), 34000, 'cancel at the deadline');
  assert.match(A.last('qx').why, /did not pick an agent/);
  await until(() => A.room.st === 'room', 2000, 'back in the lobby');
  assert.equal(C.room(code).sim.phase, 'room');
  A.send({t: 'bye'}); B.send({t: 'bye'}); await C.flush();
  console.log('Agent select: a player who never picked cancels the match, and the party is back in the lobby');
}

// 4. Hovered but not locked at 0: that agent is locked for the player (VALORANT) and the match starts.
{
  const code = 'ASELDD';
  const A = new Cl('Lead').hook({create: 1, code, mode: 'tdm', map: 'ascent'});
  await until(() => A.room && A.you != null, 8000, 'room4');
  const B = new Cl('Mate').hook({code});
  await until(() => A.room.pl.length === 2, 8000, 'join4');
  A.send({t: 'start'});
  await until(() => A.asel && B.asel, 4000, 'select4');
  A.send({t: 'pick', ag: 'Reyna'});
  B.send({t: 'pick', ag: 'Raze'});
  await until(() => A.start && B.start, 34000, 'auto-lock at the deadline');
  const R = C.room(code);
  assert.equal(R.sim.units.find((u) => u.name === 'Lead').agent, 'Reyna');
  assert.equal(R.sim.units.find((u) => u.name === 'Mate').agent, 'Raze');
  console.log('Agent select: a hovered pick auto-locks when the countdown reaches 0');
}

// 5. After the match: the room still takes players, and Play Again (rematch) starts a new match with the same players.
{
  const code = 'ASELEE';
  const A = new Cl('Lead').hook({create: 1, code, mode: 'tdm', map: 'ascent'});
  await until(() => A.room && A.you != null, 8000, 'room5');
  const B = new Cl('Mate').hook({code});
  await until(() => A.room.pl.length === 2, 8000, 'join5');
  A.send({t: 'start'});
  await until(() => A.asel && B.asel, 4000, 'select5');
  A.send({t: 'lock', ag: 'Sage'}); B.send({t: 'lock', ag: 'Omen'});
  await until(() => A.start && B.start, 5000, 'game5');
  const R = C.room(code);
  R.sim.phase = 'post';
  await until(() => A.last('end'), 2000, 'end frame');
  // a player who lost the socket, or a friend who joins to spectate, is seated in the finished room (no 409 dead end)
  const D = new Cl('Late').hook({code});
  await until(() => D.you != null, 4000, 'join after the match');
  A.send({t: 'rematch'});
  A.asel = null; B.asel = null; D.asel = null; // the pick screen below is the new match's, not the first one's
  await until(() => A.last('rm') && A.last('rm').ok === 1, 3000, 'rematch accepted');
  await until(() => A.last('welcome') && A.last('welcome').rematch === 1 && B.last('welcome') && B.last('welcome').rematch === 1, 3000, 'both re-seated');
  const R2 = C.room(code);
  assert.notEqual(R2.sim, R, 'a fresh simulation');
  assert.equal(R2.sim.phase, 'room');
  assert.equal(R2.sim.map, 'ascent');
  assert.equal(R2.gm(), 'tdm');
  assert.equal(R2.sim.units.filter((u) => u.human).length >= 2, true, 'the same players keep their seats');
  await until(() => A.room.q > 0, 2000, 'the rematch counts down');
  await until(() => A.asel && A.asel.sec > 0, 9000, 'back in agent select for the new match');
  assert.equal(C.room(code).sim.phase, 'select');
  A.send({t: 'bye'}); B.send({t: 'bye'}); D.send({t: 'bye'}); await C.flush();
  console.log('Rematch: a finished room takes joins, and Play Again starts a fresh match with the same players');
}
console.log('Match flow OK');
process.exit(0);
