// Motor frame-time bench (2026-12-14). Measures the cost of one movement step in the shared motor,
// for a saved motor (argv[2]) and for the current vendor/valorant-feel.js. The page calls step() once
// per substep per frame; a 60 Hz frame is 1 step, a 240 Hz build substeps 4 times.
// Run from the repository root:  node work/validation/movement/frame_time.cjs /tmp/motor_before.js
const path = require('node:path');
const world = { ground: () => 0, blocked: () => false };
const scenario = []; // 8 s of run, strafe, jump, air strafe, land, stop, crouch
for (let f = 0; f < 480; f++) {
  const t = f / 60;
  scenario.push({
    x: t < 2 ? 1 : t < 3 ? 0 : t < 4 ? 1 : t < 4.5 ? -1 : t < 6 ? 0 : 0,
    z: t < 2 ? 0 : t < 3 ? 1 : t < 4 ? 0 : t < 4.5 ? 0 : t < 6 ? 1 : 0,
    speed: 5.4, jump: f % 90 === 0, duck: t > 6, walk: t > 7,
  });
}
function run(M, reps) {
  const P = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  const t0 = process.hrtime.bigint();
  for (let r = 0; r < reps; r++) for (const I of scenario) M.step(P, I, 1 / 60, world);
  const ns = Number(process.hrtime.bigint() - t0);
  return ns / (reps * scenario.length);
}
function bench(file) {
  const M = require(path.resolve(file));
  const out = { file: path.resolve(file), airAcceleration: M.C.airAcceleration, nsPerStep: {}, msPerFrame: {}, stepsPerFrame: {}, usPerStep: {} };
  for (const [hz, reps] of [[240, 400], [128, 400], [60, 400]]) {
    run(M, 50); // warm up
    const samples = [];
    for (let k = 0; k < 7; k++) samples.push(run(M, reps));
    samples.sort((a, b) => a - b);
    const med = samples[3];
    const steps = Math.ceil(1 / hz * 128 > 1 ? 1 : 1); // the motor substeps internally at <=128 Hz
    const sub = Math.max(1, Math.ceil((1 / hz) * 128));
    out.nsPerStep[hz] = Math.round(med);
    out.usPerStep[hz] = +(med / 1000).toFixed(3);
    out.stepsPerFrame[hz] = sub;
    out.msPerFrame[hz] = +(med * sub / 1e6).toFixed(4);
  }
  return out;
}
const before = bench(process.argv[2] || '/tmp/motor_before.js');
const after = bench(path.join(__dirname, '../../../vendor/valorant-feel.js'));
console.log(JSON.stringify({ before, after, note: 'msPerFrame = median step cost x internal substeps at that rate; movement code only, not a rendered frame' }, null, 2));
