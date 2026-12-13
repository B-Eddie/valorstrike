// Offline ability path: X equips, FIRE enters after its windup, X exits, then the gun returns.
const assert = require('node:assert/strict');
const {boot} = require('./page_harness.cjs');
(async () => {
  const H = boot({real3:true, seed:3}), xe = H.xe;
  const step = async ms => {
    for (let t = 0; t < ms; t += 20) {
      H.advance(Math.min(20, ms-t) - 1e-6);
      await new Promise(r => setImmediate(r));
    }
  };
  xe('J.pick="Yoru"; FV.pick="ascent"; xLob0=false; startFive(); true');
  await step(500);
  assert(xe('running && mode==="five"'));
  xe('FV.buy=0; bots.forEach(b=>{b.nt=true;b.g.position.set(player.x+200,player.y,player.z+200);}); J.ult=K().u; J.cd.x=0; jKey("KeyX"); true');
  assert(xe('J.eq && J.eq.st==="draw" && J.ult===K().u && !J.a18.drift'));
  await step(850);
  assert(xe('J.eq && J.eq.st==="ready" && !J.a18.drift'));
  xe('xEqFire(false); true');
  await step(180);
  assert(xe('J.ult===0 && J.a18.driftWind>0 && !J.a18.drift'));
  await step(420);
  assert(xe('J.a18.drift>9 && !J.a18.driftWind && !J.eq'));
  assert(xe('(()=>{const hp=player.hp;hurt(player,10,"test");return player.hp===hp;})()'));
  xe('jKey("KeyX"); true');
  assert(xe('J.a18.drift===0 && J.a18.driftReturn===0.8'));
  await step(850);
  assert(xe('J.a18.driftReturn===0 && !J.a18.drift'));
  console.log('Yoru Dimensional Drift: equip, windup, ten-second state, damage immunity and early return OK');
})().catch(e => { console.error(e); process.exitCode=1; });
