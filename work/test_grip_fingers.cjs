// Third-person finger clearance regression on the native meshes. Sample the
// centerlines between phalange joints; this is not a skin/mesh collision solver.
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.join(__dirname, '..');
const warn = console.warn;
console.warn = (...args) => { if (!/boneTransform.*applyBoneTransform/.test(String(args[0]))) warn(...args); };

(async () => {
  const { build } = await import(path.join(root, 'server/tools/grip-view.mjs'));
  const { DoubleSide, Raycaster, Vector3 } = await import(path.join(root, 'server/node_modules/three/build/three.module.js'));
  const ray = new Raycaster();
  const directions = [[1, .01, .02], [.01, 1, .02], [.01, .02, 1]].map(a => new Vector3(...a).normalize());
  const pairs = { vandal: 0, sheriff: 0, phantom: 2, operator: 1 };
  for (const [weapon, max] of Object.entries(pairs)) {
    const rig = await build('jett', weapon);
    rig.step(45);
    const meshes = [];
    rig.M.gun.traverse(mesh => {
      if (!mesh.isMesh) return;
      meshes.push(mesh);
      for (const material of [mesh.material].flat()) material.side = DoubleSide;
    });
    assert.ok(meshes.length, weapon + ' has a native mesh');
    // A point inside a closed part has an odd number of surfaces ahead of it.
    // Require agreement in two directions to reject seams in the model.
    const inside = p => directions.filter(dir => {
      ray.set(p, dir);
      return meshes.some(mesh => {
        const hits = ray.intersectObject(mesh, false);
        return hits.filter((hit, i) => !i || hit.distance - hits[i - 1].distance > 0.0001).length % 2;
      });
    }).length >= 2;
    let intersections = 0;
    for (const side of ['R', 'L']) for (const digit of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {
      const bone = i => rig.bone(side + '_' + digit + i).getWorldPosition(new Vector3());
      for (const i of [1, 2]) {
        const a = bone(i), b = bone(i + 1);
        for (let s = 0; s <= 5; s++) intersections += +inside(a.clone().lerp(b, s / 5));
      }
    }
    assert.ok(intersections <= max, `${weapon}: ${intersections} finger centerline samples inside the gun (expected at most ${max})`);
    console.log(`${weapon}: ${intersections}/120 centerline samples inside the gun`);
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
