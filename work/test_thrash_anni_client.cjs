// Offline client: Gekko Thrash detains every player in the blast (allies, the caster and the LOCAL PLAYER), and the
// Deadlock Annihilation beam reflects once off terrain so the player sees where it went. Real source from index.html,
// stub world, not rendered.
const fs = require('fs'), vm = require('vm'), assert = require('assert/strict'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

// pull one top-level `function name(...) { ... }` out of the page by brace matching
function grab(name) {
  const a = html.indexOf('function ' + name + '(');
  assert.ok(a > 0, name + ' exists in index.html');
  let i = html.indexOf('{', a), depth = 0;
  for (; i < html.length; i++) { const c = html[i]; if (c === '{') depth++; else if (c === '}') { depth--; if (!depth) break; } }
  return html.slice(a, i + 1);
}

let ray = null; // stub terrain: null = open air, else {distance, normal:[x,y,z]}
const ctx = vm.createContext({
  Math, Number, Array, Object, Infinity, JSON, console,
  xBoltRay: (o, d, max) => (ray ? ray(o, d, max) : null),
});

const src = [grab('a18ThrashDetain'), grab('a18AnniPath'), grab('a18AnniFirst')].join('\n');
vm.runInContext(src + ';this.detain=a18ThrashDetain;this.path=a18AnniPath;this.first=a18AnniFirst;', ctx);

// ---- Thrash: the local player, an ally and Gekko are detained; a far player and a dead bot are not
const blast = { x: 0, y: 0.6, z: -14 }; // a18DrBoom passes the drone point; q.y - 0.6 is the floor under it
const me = { x: 0.6, y: 0, z: -13.6, hp: 100 };                 // the local player, inside 6 m
const ally = { alive: true, g: { position: { x: -1, y: 0, z: -14 } } };
const gk = { alive: true, g: { position: { x: 1, y: 0, z: -15 } } }; // Gekko himself, inside the blast
const far = { x: 0, y: 0, z: 0 };                               // 14 m away
const dead = { alive: false, g: { position: { x: 0, y: 0, z: -14 } } };
assert.equal(ctx.detain([me, ally, gk, far, dead], blast, 6, 6), 3, 'the player, the ally and Gekko are detained');
assert.equal(me.det, 6, 'wiki Thrash: the local player is detained for the wiki duration (6 s)');
assert.ok(ally.det === 6 && gk.det === 6, 'allies and Gekko are detained, not only enemies');
assert.equal(far.det, undefined, 'a player outside the 6 m blast is free');
assert.equal(dead.det, undefined, 'a dead bot is not detained');
ctx.detain([me], blast, 6, 6); assert.equal(me.det, 6, 'a second blast does not shorten the running detain');
me.det = 1; ctx.detain([me], blast, 6, 6); assert.equal(me.det, 6, 'a new blast extends it');

// the roots are real: moveP, jKey and shoot all read the state
assert.ok(/const want = !!l && !hold && !\(P\.det > 0\)/.test(html), 'moveP stops the player while detained');
assert.ok(/if \(P\.det > 0\) P\.det = Math\.max\(0, P\.det - dt\);/.test(html), 'the detain timer runs down in the movement step');
assert.ok(/if \(player && player\.det > 0\) return true;/.test(html), 'jKey refuses abilities while detained');
assert.ok(/function shoot\(hv\) \{\n  if \(player\.det > 0\) return;/.test(html), 'shoot refuses to fire while detained');

// ---- Deadlock: one bounce off a wall, then the rest of the 40 m along the reflected aim
ray = null;
let p = ctx.path({ x: 0, y: 1.6, z: 0 }, { x: 1, y: 0, z: 0 }, 40);
assert.equal(p.segs.length, 1); assert.equal(p.segs[0].len, 40, 'open air: one 40 m beam');
assert.equal(p.end.x, 40);

ray = (o, d) => (d[0] > 0.5 ? { distance: 10, normal: [-1, 0, 0] } : null);
p = ctx.path({ x: 0, y: 1.6, z: 0 }, { x: 1, y: 0, z: 0 }, 40);
assert.equal(p.segs.length, 2, 'the beam reflects once');
assert.equal(p.segs[0].len, 10, 'first segment ends at the wall');
assert.ok(Math.abs(p.segs[1].dir.x + 1) < 1e-9, 'the second segment runs back off the wall normal');
assert.ok(Math.abs(p.segs[1].len - 30) < 1e-9, 'the remaining 30 m carries on after the bounce');
const behind = { alive: true, g: { position: { x: -8, y: 0, z: 0 } } };
assert.equal(ctx.first(p.segs, [behind], 3), behind, 'the bounced beam catches the bot behind the shooter');
assert.equal(ctx.first(p.segs, [{ alive: true, g: { position: { x: 0, y: 0, z: 12 } } }], 3), null, 'a bot off the path is not caught');
ray = (o, d) => (d[0] > 0.5 ? { distance: 30, normal: null } : null); // wall with no normal: no usable bounce
p = ctx.path({ x: 0, y: 1.6, z: 0 }, { x: 1, y: 0, z: 0 }, 40);
assert.equal(p.segs.length, 1, 'no normal means no reflection (one straight segment)');

// the cast draws every segment and cocoons the bot the beam found
assert.ok(/a18AnniBeam\(path\.segs\)/.test(html), 'the cast draws the beam path, including the bounced part');
assert.ok(/const t = a18AnniFirst\(path\.segs, bots, 3\)/.test(html), 'the cocoon target comes from the beam path');
console.log('thrash + annihilation client ok (real source, stub world, not rendered)');
