// All-agent ability rig check (no browser, no GPU): every agent on the roster, every ability, against the page's own
// XAF_K table and the real FP rig GLBs. Fails if a rig doesn't load, an ability's clip is missing from that rig, its
// held prop never resolves, or the rig throws while posing. Run: node work/test_ability_rig_all.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
(async () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const ALL = html.match(/const X_ALL_AG = \[([\s\S]*?)\];/)[1].split(',').map((s) => s.trim().replace(/"/g, ''));
  assert.equal(ALL.length, 30, 'roster parse: expected 30 agents');
  const FP = await import(path.join(root, 'server/tools/ability-fp-view.mjs'));
  const api = FP.runtime(), problems = [], cells = [];
  for (const ag of ALL) {
    let B;
    try { B = await FP.build(ag, api); } catch (e) { problems.push(`${ag}: rig failed to load (${String(e).slice(0, 80)})`); continue; }
    for (const k of ['c', 'q', 'e', 'x']) {
      try {
        const sp = api.xAfSpec(B.R, k), m = await FP.pose(B, k, 'cast', 0.5);
        assert.ok(sp && typeof sp === 'object', `${ag} ${k}: no ability spec`);
        if (!m.clip || !B.R.clips[m.clip]) problems.push(`${ag} ${k}: clip "${m.clip}" missing from the rig (set ${sp.s})`);
        if (sp.prop && !m.ok) problems.push(`${ag} ${k}: held prop "${sp.prop}" never resolved`);
        cells.push(`${ag}${k}`);
      } catch (e) { problems.push(`${ag} ${k}: ${String(e).slice(0, 90)}`); }
    }
  }
  assert.equal(cells.length, ALL.length * 4, `posed ${cells.length}/${ALL.length * 4} ability slots`);
  assert.deepEqual(problems, [], `ability rig problems:\n  ${problems.join('\n  ')}`);
  console.log(`ability rig (all agents): ${ALL.length} agents x C/Q/E/X, ${cells.length} slots posed on their native FP rigs; every clip resolves and every held prop loads`);
})().catch((e) => { console.error(e.message); process.exit(1); });
