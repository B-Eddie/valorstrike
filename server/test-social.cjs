// Friends list, party invites and voice signalling (server side).
// Directory /social: add by account code, accept/decline, online/offline, remove, invite online friend, accept/decline.
// Worker: /social route; GameRoom: room roster carries profile ids and relays authed rtc frames to one member.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const src = fs.readFileSync('src/worker.js', 'utf8'), a = src.indexOf('export class Directory'), b = src.indexOf('export class GameRoom');
let code = src.slice(a, b).replace('export class', 'class'); code += ';globalThis.Directory=Directory;';
const data = new Map(), storage = { async get(k) { return data.get(k); }, async put(k, v) { if (typeof k === 'object') Object.entries(k).forEach(([x, y]) => data.set(x, y)); else data.set(k, v); }, async transaction(f) { return f(this); }, async list({ prefix, limit }) { return new Map([...data].filter(([k]) => k.startsWith(prefix)).slice(0, limit)); } };
const ctx = { storage }, context = { DurableObject: class { constructor(ctx) { this.ctx = ctx; } }, crypto: globalThis.crypto, Date, URL, TextEncoder, Uint8Array, Response, json: (x, status = 200) => new Response(JSON.stringify(x), { status }), tokenHash: async (t) => t };
vm.createContext(context); vm.runInContext(code, context);
const html = fs.readFileSync('../index.html', 'utf8');
(async () => {
  // ---- wiring checks ----
  assert.ok(/if\(\['\/premier','\/battlepass','\/social'\]\.includes\(u\.pathname\)/.test(src), 'worker routes /social to the Directory');
  assert.ok(src.includes("if(u.pathname==='/social')return this.socialRequest(request,u);"), 'Directory handles /social');
  assert.ok(src.includes("pid:s.u.profileId||null"), 'room roster includes profile ids for voice peers');
  assert.ok(src.includes("if(m.t==='rtc'){if(!s.u.profileId)return;"), 'GameRoom relays rtc frames');
  for (const t of ['Friends', 'Account code', 'Add friend', 'Friend requests', 'Party invites', 'Invite', 'Remove']) assert.ok(html.includes(t), 'social UI text: ' + t);
  assert.ok(html.includes('xMicBtn') && html.includes('getUserMedia') && html.includes('RTCPeerConnection'), 'voice UI and WebRTC present');
  assert.ok(html.includes("if(m.t==='rtc'){try{if(window.xVoiceOnRtc)window.xVoiceOnRtc(m);}catch(e){}return;}"), 'client passes rtc frames to voice handler');
  assert.ok(html.includes('Microphone blocked. Allow microphone access'), 'clear message when mic is blocked');
  // ---- Directory behavior ----
  const d = new context.Directory(ctx, {});
  const call = (path, body) => d.fetch(new Request('https://internal' + path, body ? { method: 'POST', body: JSON.stringify(body) } : {}));
  const p1 = await (await call('/profile')).json(), p2 = await (await call('/profile')).json(), p3 = await (await call('/profile')).json();
  const soc = async (tok, action, extra) => { const r = await call('/social', Object.assign({ token: tok, action }, extra || {})); let j = null; try { j = await r.json(); } catch (e) {} return { status: r.status, j }; };
  // auth
  assert.equal((await call('/social', { action: 'status' })).status, 401);
  assert.equal((await soc('b'.repeat(64), 'status')).status, 401);
  // heartbeat: names, presence, room
  let s1 = (await soc(p1.token, 'heartbeat', { name: 'Alice', room: 'ABC234' })).j;
  let s2 = (await soc(p2.token, 'heartbeat', { name: 'Bob' })).j;
  let s3 = (await soc(p3.token, 'heartbeat', { name: 'Cara' })).j;
  assert.equal(s1.me.code.length, 8); assert.equal(s1.me.name, 'Alice'); assert.deepEqual(s1.friends, []);
  assert.notEqual(s1.me.code, s2.me.code);
  // add by account code (short code, lowercase accepted)
  let r = await soc(p2.token, 'add', { code: s1.me.code.toLowerCase() });
  assert.equal(r.status, 200); assert.equal(r.j.freqOut.length, 1); assert.equal(r.j.freqOut[0].name, 'Alice');
  s1 = (await soc(p1.token, 'status')).j; assert.equal(s1.freqIn.length, 1); assert.equal(s1.freqIn[0].id, p2.id);
  // errors
  assert.equal((await soc(p2.token, 'add', { code: 'ZZZZZZZZ' })).status, 404);
  assert.equal((await soc(p1.token, 'add', { code: s1.me.code })).status, 400);
  // accept request
  r = await soc(p2.token, 'respond', { id: p1.id, accept: true }); assert.equal(r.status, 404, 'p2 has no incoming request from p1');
  r = await soc(p1.token, 'respond', { id: p2.id, accept: true }); assert.equal(r.status, 200);
  assert.equal(r.j.friends.length, 1); assert.equal(r.j.friends[0].id, p2.id); assert.equal(r.j.friends[0].online, true);
  s2 = (await soc(p2.token, 'status')).j; assert.equal(s2.friends.length, 1); assert.equal(s2.friends[0].name, 'Alice'); assert.equal(s2.friends[0].online, true); assert.equal(s2.friends[0].room, 'ABC234');
  // decline a request
  await soc(p3.token, 'add', { code: s1.me.code });
  s1 = (await soc(p1.token, 'status')).j; const fromC = s1.freqIn.find(x => x.id === p3.id); assert.ok(fromC);
  r = await soc(p1.token, 'respond', { id: p3.id, accept: false }); assert.equal(r.j.friends.length, 1); assert.equal(r.j.freqIn.length, 0);
  assert.equal((await soc(p3.token, 'status')).j.friends.length, 0);
  // auto-accept when both add each other
  await soc(p3.token, 'add', { code: s1.me.code });
  r = await soc(p1.token, 'add', { code: s3.me.code }); assert.equal(r.j.friends.length, 2, 'mutual add becomes friends');
  // remove friend both ways
  r = await soc(p1.token, 'remove', { id: p3.id }); assert.equal(r.j.friends.length, 1);
  assert.equal((await soc(p3.token, 'status')).j.friends.length, 0);
  // offline friend cannot be invited; online can
  const now = Date.now(); await storage.put('profile:' + p2.id, Object.assign(await storage.get('profile:' + p2.id), { seen: now - 120000 }));
  assert.equal((await soc(p1.token, 'status')).j.friends[0].online, false, 'stale presence shows offline');
  assert.equal((await soc(p1.token, 'invite', { to: p2.id, code: 'ABC234', mode: 'five' })).status, 409);
  await soc(p2.token, 'heartbeat', { name: 'Bob' });
  assert.equal((await soc(p1.token, 'invite', { to: p3.id, code: 'ABC234' })).status, 403, 'cannot invite non-friend');
  assert.equal((await soc(p1.token, 'invite', { to: p2.id, code: 'bad', mode: 'five' })).status, 400, 'invalid room code');
  r = await soc(p1.token, 'invite', { to: p2.id, code: 'ABC234', mode: 'tdm' }); assert.equal(r.status, 200);
  s2 = (await soc(p2.token, 'status')).j; assert.equal(s2.invites.length, 1); assert.equal(s2.invites[0].from, p1.id); assert.equal(s2.invites[0].code, 'ABC234'); assert.equal(s2.invites[0].mode, 'tdm'); assert.equal(s2.invites[0].name, 'Alice');
  // decline then accept
  r = await soc(p2.token, 'inviteRespond', { from: p1.id, accept: false }); assert.equal(r.j.ok, true); assert.equal(r.j.join, null);
  assert.equal((await soc(p2.token, 'status')).j.invites.length, 0);
  assert.equal((await soc(p2.token, 'inviteRespond', { from: p1.id, accept: true })).status, 404, 'gone invite');
  await soc(p1.token, 'invite', { to: p2.id, code: 'ABC234', mode: 'five' });
  r = await soc(p2.token, 'inviteRespond', { from: p1.id, accept: true }); assert.equal(r.status, 200); assert.equal(r.j.join, 'ABC234'); assert.equal(r.j.mode, 'five');
  assert.equal((await soc(p2.token, 'status')).j.invites.length, 0, 'accepted invite removed');
  // heartbeat room and private fields do not leak into state
  s1 = (await soc(p1.token, 'heartbeat', { name: 'Alice', room: null })).j; assert.equal(s1.friends[0].room, null);
  assert.equal(Object.keys(s2).sort().join(','), 'freqIn,freqOut,friends,invites,me,ok');
  console.log('PASS test-social');
})().catch((e) => { console.error(e); process.exit(1); });
