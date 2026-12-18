// Crosshair profiles on the player account (server side) + client settings wiring.
// Directory: POST /profile with {token, xcp} saves profiles on the profile, {token, xcpGet} reads them; auth and bounds are checked.
// Client: saving/deleting a crosshair profile pushes to /profile, opening Settings pulls; VSXC1 import/export and local vs.xcp stay.
const fs = require('fs'), vm = require('vm'), assert = require('assert/strict');
const src = fs.readFileSync('src/worker.js', 'utf8'), a = src.indexOf('export class Directory'), b = src.indexOf('export class GameRoom');
let code = src.slice(a, b).replace('export class', 'class'); code += ';globalThis.Directory=Directory;';
const data = new Map(), storage = { async get(k) { return data.get(k); }, async put(k, v) { if (typeof k === 'object') Object.entries(k).forEach(([x, y]) => data.set(x, y)); else data.set(k, v); }, async transaction(f) { return f(this); }, async list({ prefix, limit }) { return new Map([...data].filter(([k]) => k.startsWith(prefix)).slice(0, limit)); } };
const ctx = { storage }, context = { DurableObject: class { constructor(ctx) { this.ctx = ctx; } }, crypto: globalThis.crypto, Date, URL, TextEncoder, Uint8Array, Response, json: (x, status = 200) => new Response(JSON.stringify(x), { status }), tokenHash: async (t) => t };
vm.createContext(context); vm.runInContext(code, context);
const html = fs.readFileSync('../index.html', 'utf8');
(async () => {
  const d = new context.Directory(ctx, {});
  const call = (path, body) => d.fetch(new Request('https://internal' + path, body ? { method: 'POST', body: JSON.stringify(body) } : {}));
  // worker route forwards POST /profile to the Directory (GET /profile still creates a profile)
  assert.ok(/u\.pathname==='\/profile'&&request\.method==='POST'\)\)return env\.DIRECTORY\.get\(env\.DIRECTORY\.idFromName\('global'\)\)\.fetch\(request\)/.test(src), 'worker routes POST /profile to Directory');
  assert.ok(src.includes("async createProfile(request,u){const day=new Date().toISOString().slice(0,10)") && src.includes("if(u.pathname==='/profile')return this.createProfile(request,u);"), 'GET and bodyless POST /profile still create a profile');
  const p = await (await call('/profile')).json(); assert.equal(p.token.length, 64);
  const pPost = await (await call('/profile', {})).json(); assert.equal(pPost.token.length, 64, 'POST /profile with an empty body still returns a token');
  // auth
  let r = await call('/profile', { xcpGet: true }); assert.equal(r.status, 401);
  r = await call('/profile', { token: 'a'.repeat(64), xcpGet: true }); assert.equal(r.status, 401, 'unknown token rejected');
  r = await call('/profile', { token: 'not-a-token', xcp: [] }); assert.equal(r.status, 401);
  // empty read
  r = await call('/profile', { token: p.token, xcpGet: true }); assert.equal(r.status, 200);
  assert.deepEqual((await r.json()).xcp, [], 'new account has no saved profiles');
  // save + sanitize
  const x = { ol: true, olo: 0.5, inr: { on: true, len: 6, off: 3 }, out: { on: true, len: 2, off: 10 }, sgOv: false, c: '#00ff00' };
  const prof = { n: 'Main <b>', c: '#00FF00', ca: '#ffffff', cs: '#ff0000', sep: false, x, a: x };
  r = await call('/profile', { token: p.token, xcp: [prof, { n: 'Bad', c: 'red', x: [1, 2] }, null, 'x', { n: 'Big', x: { pad: 'y'.repeat(5000) } }] });
  assert.equal(r.status, 200);
  const saved = (await r.json()).xcp;
  assert.equal(saved.length, 2, 'invalid entries skipped, over-long skipped');
  assert.equal(saved[0].n, 'Main b', 'name tags stripped, 24 chars');
  assert.equal(saved[0].c, '#00ff00', 'colour kept lowercase');
  assert.equal(saved[1].c, undefined, 'invalid colour dropped');
  assert.equal(saved[1].x, undefined, 'array x dropped');
  assert.deepEqual(saved[0].x, x, 'crosshair values stored');
  // read back from a fresh object (same storage)
  const d2 = new context.Directory(ctx, {});
  r = await d2.fetch(new Request('https://internal/profile', { method: 'POST', body: JSON.stringify({ token: p.token, xcpGet: true }) }));
  const got = (await r.json()).xcp;
  assert.equal(got.length, 2); assert.equal(got[0].n, 'Main b'); assert.deepEqual(got[0].x, x);
  // replace (delete removes it on the server)
  r = await call('/profile', { token: p.token, xcp: [prof] }); assert.equal((await r.json()).xcp.length, 1);
  // bounds
  r = await call('/profile', { token: p.token, xcp: Array.from({ length: 51 }, (_, i) => ({ n: 'P' + i })) }); assert.equal(r.status, 400);
  r = await call('/profile', { token: p.token, xcp: 'nope' }); assert.equal(r.status, 400);
  // client wiring
  assert.ok(html.includes('function xcpSyncPush') && html.includes('function xcpSyncPull'), 'client has crosshair profile sync');
  assert.ok(html.includes('fetch(NET.url + "/profile", { method: "POST"') && html.includes('xcpGet: true'), 'client posts to /profile');
  assert.ok(html.includes('function xcCodePack') && html.includes('"VSXC1."') && html.includes('function xcCodeUnpack'), 'VSXC1 import/export kept');
  assert.ok(html.includes('xcProfStore = function (arr) { xHolder.s(arr); try { xcpSyncPush(arr); } catch (e) {} };'), 'profile save/delete pushes to account');
  for (const s of ['Display Mode', 'Aspect Ratio Method', 'Anisotropic Filtering', 'Bloom', 'Vignette', 'Distortion', 'Improve Clarity', 'Texture Quality', 'Detail Quality', 'Material Quality', 'UI Quality', 'Multithreaded Rendering', 'NVIDIA Reflex Low Latency', 'AMD Anti-Lag 2', 'Colourblind Mode', 'Video Volume', 'Announcer Volume', 'Voice Chat Volume', 'Speaker Configuration', 'Show Spectator Count', 'Color HUD to Team Color When Spectating', 'Hide First-Person View Weapon (Spectators Only)']) assert.ok(html.includes(s), 'setting present: ' + s);
  console.log('PASS test-profiles');
})().catch((e) => { console.error(e); process.exit(1); });
