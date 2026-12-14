// Per-frame cost of the ults' simulation work (no rendering): tickUlts + tick18 over a 10-agent scene with
// live ult effects. Run: node work/bench_ult_frame.cjs [frames]
// Used by work/validation/ults-pass.md for the "frame time before / after" numbers of the 2026-12-14 ult pass.
const {tickUlts} = await import('../server/src/ults.js');
const A = await import('../server/src/agents18.js');
const {initAbilities, tickAbilities} = await import('../server/src/abilities.js');
const frames = Number(process.argv[2] || 6000);
const world = { ray: () => Infinity, ground: () => 0, blocked: () => false, near: () => 0, nav: { nodes: [[0, 0, 0]] } };
const mkSim = () => ({ time: 0, effects: [], castEvents: [], units: [], world, effectSeq: 0, events: [], scores: {}, mode: 'spike' });
const mk = (agent, team, id, x) => ({ id, agent, team, alive: true, human: false, x, y: 0, z: 0, look: 0, pitch: 0, ch: 0, hp: 100, mx: 100, armor: 0, name: agent + id, ability: null, kills: 0, deaths: 0, credits: 0, input: {}, vx: 0, vz: 0 });
const s = mkSim();
const agents = ['Viper', 'KAY/O', 'Vyse', 'Fade', 'Harbor', 'Miks', 'Sova', 'Breach', 'Killjoy', 'Skye'];
const us = agents.map((a, i) => mk(a, i % 2, i + 1, i * 3 - 12));
s.units = us;
for (const u of us) initAbilities(u, true);
// live ult effects in the shape the server makes them
const fx = (kind, ag, p, secs, radius, extra = {}) => { const e = { id: ++s.effectSeq, kind, owner: 1, ag, team: 0, p: [...p], until: s.time + secs, radius, ...extra }; s.effects.push(e); return e; };
fx('pit', 'Viper', [0, 0.1, 0], 3600, 9);
fx('nullcmd', 'KAY/O', [0, 0, 0], 12, 42.5, { next: 3 });
fx('garden', 'Vyse', [0, 0, 0], 8, 28, { at: 4.4 });
fx('nightfall', 'Fade', [0, 0, 0], 0.9, 40, { at: 0.7, yaw: 0 });
fx('reckon', 'Harbor', [0, 0, 0], 3.4, 30, { at: 0.2, yaw: 0, d: [0, 0, -1], hit: [], s: 0 });
fx('bassq', 'Miks', [0, 0, 0], 0.8, 40, { at: 0.6, yaw: 0 });
fx('lockdown', 'Killjoy', [0, 0, 0], 13, 32.5, { at: 13 });
fx('seeker', 'Skye', [0, 1, 0], 3, 0, { target: 2, at: 3 });
const step = (n) => { for (let i = 0; i < n; i++) { s.time += 0.016; tickUlts(s, 0.016); A.tick18(s, 0.016); tickAbilities(s, 0.016); } };
step(200); // warm up the JIT
const t0 = process.hrtime.bigint();
step(frames);
const t1 = process.hrtime.bigint();
const ms = Number(t1 - t0) / 1e6 / frames;
console.log('ult tick: ' + frames + ' frames, ' + ms.toFixed(4) + ' ms per frame (' + (1000 / ms).toFixed(0) + ' fps of headroom), effects live: ' + s.effects.length);
