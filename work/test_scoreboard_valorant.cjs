// Tab scoreboard laid out as VALORANT's (minimap lane 2026-12-03, Jeff's reference frame files/uploads/image-a85c41001fdb.webp):
//  - one header row NAME / ULTIMATE / KDA / LOADOUT / CREDS / PING over the own team; 5 teal own rows then 5 maroon enemy rows;
//  - own rows: portrait (+ speaker), name, ult "x / y" or READY, K D A, gun silhouette (+ shield when armoured), "¤ <creds>", ping;
//    the local row carries class "me"; enemy rows have an empty loadout cell;
//  - the round-history strip sits between the tables: your side (DEF / ATK) with your score, the other side with theirs, a mark
//    per round won in the winner's row, a dot in the other row, a line at the half (after round 12);
//  - "[ MB3 ]: TOGGLE CURSOR" under the enemy table;
//  - refreshes write only the cells that changed: a second board() with nothing changed writes no cell; one kill rewrites only
//    that row's K cell (and nothing is rebuilt: the same row elements stay).
// Real page through page_harness (offline 5v5, seed 5).
const assert = require('assert/strict'), { boot } = require('./page_harness.cjs');
const H = boot({ seed: 5 }), xe = H.xe, errs0 = H.errors.length;
const adv = async (ms) => { for (let t = 0; t < ms; t += 50) { H.advance(Math.min(50, ms - t)); await new Promise((r) => setImmediate(r)); } };
const through = async () => { for (let t = 0; t < 30000; t += 100) { if (xe('running') && !xe('!!window.xLdOn') && !H.shown('pre') && !H.shown('xAg')) return true;
  if (H.shown('pre')) H.$('preGo').click(); else if (H.shown('xAg')) { const tiles = H.doc.querySelectorAll('#xAg .x-ag').filter((b) => !b.disabled); if (tiles.length) tiles[0].click(); await adv(20); H.$('xAgL').click(); }
  await adv(100); } return false; };
(async () => {
  H.$('pm5v5').click(); await adv(50); assert.ok(await through(), '5v5 did not start');
  const r = JSON.parse(xe(`(()=>{xRes.h=[[1,'','ELIMINATION'],[0,'','SPIKE DETONATED'],[1,'ACE','SPIKE DEFUSED']];for(let i=3;i<13;i++)xRes.h.push([i%2,'','TIME EXPIRED']);
    board();const b=document.getElementById('xBoard'),T=[...b.querySelectorAll('table')],rows=T.map(t=>[...t.querySelectorAll('tbody tr')].map(tr=>({cls:tr.className,c:[...tr.children].map(c=>c.textContent),w:tr.children[6].innerHTML})));
    const th=[...b.querySelectorAll('thead th')].map(t=>t.textContent),rh=b.querySelector('.x-sbrh'),R=rh?[...rh.querySelectorAll('.r')].map(r=>({sd:r.querySelector('.sd').textContent,sc:r.querySelector('.sc').textContent,w:r.querySelectorAll('i.w').length,o:r.querySelectorAll('i.o').length,hf:r.querySelectorAll('i.hf').length})):null;
    return JSON.stringify({th,rows,R,ft:(b.querySelector('.x-sbft')||{}).textContent,tables:T.map(t=>t.className),atk:!!FV.atk,s:sbScore()});})()`));
  assert.deepEqual(r.tables, ['x-sbt al', 'x-sbt en'], 'own table, then the enemy table');
  assert.deepEqual(r.th.map((t) => t.trim()), ['', 'Name', 'Ultimate', 'KDA', 'Loadout', 'Creds', 'Ping'], 'one header row (CSS upper-cases it)');
  assert.equal(r.rows[0].length, 5); assert.equal(r.rows[1].length, 5);
  const me = r.rows[0].filter((q) => /\bme\b/.test(q.cls)); assert.equal(me.length, 1, 'the local row is highlighted'); assert.equal(me[0].c[1], 'You');
  for (const q of r.rows[0]) { assert.match(q.c[2], /^(READY|\d+ \/ \d+)$/, 'ult x / y or READY: ' + q.c[2]); assert.match(q.c[7], /^¤ [\d,]+$/, 'creds with the ¤ sign: ' + q.c[7]); assert.match(q.w, /x-sbload|x-sbunknown/, 'own loadout cell'); }
  assert.ok(r.rows[0].every((q) => /<svg viewbox="0 0 64 20"/i.test(q.w) || /x-sbunknown/.test(q.w)), 'own rows: gun silhouette '+JSON.stringify(r.rows[0].map(q=>q.w.slice(0,160))));
  for (const q of r.rows[1]) { assert.equal(q.w, '', 'enemy loadout cell empty'); assert.match(q.c[2], /^(READY|\d+ \/ \d+)$/); assert.match(q.c[7], /^¤ /); }
  assert.ok(r.R && r.R.length === 2, 'round strip between the tables');
  const mine = r.atk ? 'ATK' : 'DEF', theirs = r.atk ? 'DEF' : 'ATK';
  assert.deepEqual([r.R[0].sd, r.R[1].sd], [mine, theirs], 'your side first'); assert.deepEqual([+r.R[0].sc, +r.R[1].sc], [r.s[0], r.s[1]], 'scores beside the sides');
  const won = 1 + 1 + 5; assert.deepEqual([r.R[0].w, r.R[0].o, r.R[1].w, r.R[1].o], [won, 13 - won, 13 - won, won], 'a mark in the winner row, a dot in the other');
  assert.deepEqual([r.R[0].hf, r.R[1].hf], [1, 1], 'half line after round 12');
  assert.equal(r.ft, '[ MB3 ]: TOGGLE CURSOR', 'footer');
  // change-only writes: wrap every cell's textContent / innerHTML setters and count
  const w = JSON.parse(xe(`(()=>{const n0=[...document.querySelectorAll('#xBoard tbody tr')];let writes=[];
    for(const R of XSB.rows)for(const el of R.c.concat([R.ul])){for(const k of ['textContent','innerHTML']){let d=el;while(d&&!Object.getOwnPropertyDescriptor(d,k))d=Object.getPrototypeOf(d);const D=d&&Object.getOwnPropertyDescriptor(d,k);if(!D||!D.set)continue;
      Object.defineProperty(el,k,{configurable:true,get(){return D.get.call(this);},set(v){writes.push(R.n+':'+(R.c.indexOf(el))+':'+k);D.set.call(this,v);}});}}
    board();const same=writes.slice();writes=[];SB[XSB.rows[1].n].k++;board();const kill=writes.slice();
    const n1=[...document.querySelectorAll('#xBoard tbody tr')];return JSON.stringify({same,kill,kept:n0.length===n1.length&&n0.every((t,i)=>t===n1[i]),n:XSB.rows[1].n});})()`));
  assert.deepEqual(w.same, [], 'nothing changed: no cell written');
  assert.deepEqual(w.kill, [w.n + ':3:textContent'], 'one kill: only that K cell is written');
  assert.ok(w.kept, 'rows are not rebuilt');
  assert.deepEqual(H.errors.slice(errs0), [], 'page errors');
  console.log('Scoreboard as VALORANT: header NAME/ULTIMATE/KDA/LOADOUT/CREDS/PING, 5 teal own rows (you highlighted, ult x / y, gun + shield, ¤ creds), DEF/ATK round strip with scores and half line, 5 maroon enemy rows without loadout, MB3 footer; refreshes write only changed cells');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
