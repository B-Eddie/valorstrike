// Two targeted checks in one duel session:
// A. TP Operator fire with the bot AIMED at the player - the donor rig follows M.gun's
//    solved transform every tick (xrwShow), so with aim on, the gun must stay leveled
//    at the player and only the bolt/trigger should move.
// B. FP production ability lifecycle (Sage C via the real xEqTick/xAfTick path):
//    production must hide the gun viewmodel while the ability is out and restore it after.
const {serve, launch, boot} = require('./lib.cjs');
(async()=>{
  const srv = await serve();
  const {b, p, errors} = await launch({profile:'mid', viewport:{width:640, height:360}, args:['--js-flags=--max-old-space-size=1024','--disable-features=site-per-process','--no-zygote']});
  const t0 = Date.now(); const el = () => ((Date.now()-t0)/1000).toFixed(0) + 's';
  try {
    await boot(p);
    await p.evaluate(() => { window.__vs.FV.pick = 'ascent'; window.__vs.light(true); window.__vs.agents(false); });
    await p.click('#mIntro [data-close]').catch(() => {});
    await p.evaluate(() => window.__vs.startDuel());
    await p.waitForFunction(() => window.__vs && window.__vs.state().running, undefined, {timeout: 420000, polling: 2000});
    await p.waitForFunction(() => window.__vs.duelBot && window.__vs.duelBot.alive && window.__vs.duelBot.xm && window.__vs.duelBot.xm.valorant, undefined, {timeout: 300000, polling: 3000});
    await p.waitForFunction(() => { const d = window.__vs.xrw().don; return d && d.Operator && d.Operator !== 'pending'; }, undefined, {timeout: 120000, polling: 1000});
    await p.evaluate(() => window.__vs.gunPrep('Operator'));
    await p.waitForFunction(() => { const t = window.__vs.duelBot; return t && t.xm && window.__vs.xrwWhy(t.xm).gripFound === true; }, undefined, {timeout: 60000, polling: 1000});
    // ---- Part A: aimed fire ----
    await p.evaluate(() => {
      const t = window.__vs.duelBot; window.__tpTarget = t;
      t.weapon = 'Operator'; if (t.xm) t.xm.w = 'Operator';
      const px = t.g.position.x, pz = t.g.position.z;
      t.xTt = null; t.xTg = null; t.strafe = 0; t.flip = 1e9; t.bolt = 1e9;
      window.__vs.vmHide(true);
      window.__tpPin = setInterval(() => {
        t.g.position.set(px, 0, pz); t.g.rotation.y = 0.6;
        window.__vs.vmHide(true);
        for (const c of window.__vs.camera.children) c.visible = false;
        const plx = px + Math.sin(0.6 + Math.PI / 2) * 3.2, plz = pz + Math.cos(0.6 + Math.PI / 2) * 3.2;
        window.__vs.setPos(plx, 0, plz);
        window.__vs.aimAt(px, 1.15, pz); // camera at the bot
        // aim the BOT at the PLAYER (xaim is a normalized direction, xBotAim shape)
        const ex = px, ey = 1.55, ez = pz, dx = plx - ex, dy = 1.5 - ey, dz = plz - ez, l = Math.hypot(dx, dy, dz) || 1;
        t.xaim = { x: dx / l, y: dy / l, z: dz / l }; t.xaimOn = true;
        window.__vs.player.hp = 10000;
      }, 25);
      for (const el2 of document.querySelectorAll('body *')) { if (el2.tagName !== 'CANVAS' && !(el2.querySelector && el2.querySelector('canvas'))) el2.style.visibility = 'hidden'; }
      for (const c of document.querySelectorAll('canvas')) { const r = c.getBoundingClientRect(); if (r.width < 400) c.style.visibility = 'hidden'; }
    });
    const frameA = async (name) => {
      const st = await p.evaluate(() => { const t = window.__tpTarget; const M = t.xm;
        return {xrw: window.__vs.xrwState(M), aimOn: t.xaimOn, xap: +(M.xap || 0).toFixed(2)}; });
      await p.screenshot({path: '/downloads/aimfire-' + name + '.png'});
      console.log(el(), name, JSON.stringify(st));
    };
    await new Promise(r => setTimeout(r, 800));
    await frameA('rest');
    await p.evaluate(() => { const t = window.__tpTarget; t.xsh = (t.xsh || 0) + 1; });
    await new Promise(r => setTimeout(r, 350)); await frameA('fire-1');
    await new Promise(r => setTimeout(r, 500)); await frameA('fire-2');
    await new Promise(r => setTimeout(r, 1400)); await frameA('fire-end');
    // ---- Part B: FP production lifecycle ----
    await p.evaluate(() => {
      clearInterval(window.__tpPin); window.__tpPin = null;
      const t = window.__tpTarget; if (t) { t.alive = false; t.g.visible = false; } // clear the bot out of frame
      window.__vs.vmHide(false); // hand visibility control back to production
      window.__vs.J.pick = 'Sage';
    });
    const sageRig = await p.evaluate(async () => { const R = await window.xAbilityFP.load('Sage'); return { rock: R.rock, rockCount: R.rockNames.length, clips: Object.keys(R.clips).length }; });
    console.log(el(), 'sage-rig', JSON.stringify(sageRig));
    await p.evaluate(() => {
      const px = window.__vs.player.x, pz = window.__vs.player.z;
      window.__fpPin = setInterval(() => {
        window.__vs.player.hp = 10000;
        window.__vs.setPos(px, 0, pz); window.__vs.aimAt(px + 5, 1.5, pz - 8); // fixed framing; production owns gun/arms visibility
      }, 50);
      window.__vs.J.eq = { k: 'c', code: 'KeyC', st: 'draw', t: 0.8, d0: 0.8, alt: false, buf: 0, h: 0, bn: 0 };
    });
    const frameB = async (name) => {
      const st = await p.evaluate(() => ({ eq: window.__vs.J.eq && { k: window.__vs.J.eq.k, st: window.__vs.J.eq.st, t: +(window.__vs.J.eq.t || 0).toFixed(2) },
        xaf: { on: window.xAbilityFP.XAF.on, mode: window.xAbilityFP.XAF.mode, last: window.xAbilityFP.XAF.last },
        vm: window.__vs.vmState() }));
      await p.screenshot({path: '/downloads/fp-prod-' + name + '.png'});
      console.log(el(), name, JSON.stringify(st));
    };
    await new Promise(r => setTimeout(r, 400)); await frameB('draw');
    await new Promise(r => setTimeout(r, 900)); await frameB('ready');
    await new Promise(r => setTimeout(r, 600)); await frameB('ready-2');
    await p.evaluate(() => { window.__vs.J.eq = null; }); // put the ability away: production must restore the gun
    await new Promise(r => setTimeout(r, 700)); await frameB('after');
    console.log(el(), 'DONE');
  } catch (e) { console.log(el(), 'PROBE-FAIL', String(e).slice(0, 300)); }
  console.log('ERRORS', JSON.stringify(errors.slice(0, 6)));
  await b.close(); await srv.close();
  process.exit(0);
})();
