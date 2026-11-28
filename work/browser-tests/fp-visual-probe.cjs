// FP visual evidence: attach a resolved xAfLoad rig to the camera through the
// production loader, play one Rocklan donor clip on its mixer, and capture
// idle-vs-clip frames with identical framing. Probe-only: drives the loaded
// rig directly, no production code changes.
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
    // Load the Jett ability rig through the production loader.
    const info = await p.evaluate(async () => {
      const R = await window.xAbilityFP.load('Jett');
      const bones = new Set(); R.sc.traverse((o) => bones.add(o.name));
      const rep = {};
      for (const n of R.rockNames) { const c = R.clips[n]; const bound = c.tracks.filter((tr) => bones.has(tr.name.split('.')[0])).length; rep[n] = { dur: +c.duration.toFixed(2), tracks: c.tracks.length, bound }; }
      return { rock: R.rock, rockCount: R.rockNames.length, totalClips: Object.keys(R.clips).length, clips: rep };
    });
    console.log(el(), 'rig', JSON.stringify(info));
    // Pick the most-bound Rocklan clip (most arm bones driven => clearest visual).
    const pickName = await p.evaluate(() => {
      const R = window.xAbilityFP.XAF.rig.Jett;
      const bones = new Set(); R.sc.traverse((o) => bones.add(o.name));
      let best = null, bestScore = -1;
      for (const n of R.rockNames) { const c = R.clips[n]; const bnd = c.tracks.filter((tr) => bones.has(tr.name.split('.')[0])).length; if (bnd > bestScore) { bestScore = bnd; best = n; } }
      return { name: best, bound: bestScore };
    });
    console.log(el(), 'pick', JSON.stringify(pickName));
    // Attach the rig to the camera exactly as xAfShow does, apply the fov scale,
    // and drive the chosen clip on the rig mixer from an in-page interval.
    await p.evaluate((clipName) => {
      const R = window.xAbilityFP.XAF.rig.Jett, cam = window.__vs.camera;
      cam.add(R.root);
      const s = Math.tan(cam.fov * Math.PI / 360) / Math.tan(43.383 * Math.PI / 360);
      R.eye0 = R.root.position.clone(); R.root.scale.set(1, s, s); R.root.position.set(R.eye0.x, R.eye0.y * s, R.eye0.z);
      R.root.visible = true;
      const act = R.am.clipAction(R.clips[clipName]); act.play();
      window.__fpAct = act; window.__fpRig = R;
      const px = window.__vs.player.x, pz = window.__vs.player.z;
      window.__fpPin = setInterval(() => {
        window.__vs.player.hp = 10000;
        window.__vs.setPos(px, 0, pz); window.__vs.aimAt(px + 5, 1.5, pz - 8); // fixed framing
        window.__vs.vmHide(true); // keep the procedural gun/knife out of the shot
        for (const c of cam.children) c.visible = (c === R.root);
        R.am.update(0.05);
      }, 50);
      for (const el2 of document.querySelectorAll('body *')) { if (el2.tagName !== 'CANVAS' && !(el2.querySelector && el2.querySelector('canvas'))) el2.style.visibility = 'hidden'; }
      for (const c of document.querySelectorAll('canvas')) { const r = c.getBoundingClientRect(); if (r.width < 400) c.style.visibility = 'hidden'; }
    }, pickName.name);
    const frame = async (name) => {
      const st = await p.evaluate(() => ({ t: +(window.__fpAct.time || 0).toFixed(2), running: window.__fpAct.isRunning(), visible: window.__fpRig.root.visible, parent: window.__fpRig.root.parent === window.__vs.camera }));
      await p.screenshot({path: '/downloads/fp-' + name + '.png'});
      console.log(el(), name, JSON.stringify(st));
    };
    // idle baseline: mixer at clip t=0, action stopped
    await p.evaluate(() => { window.__fpAct.stop(); window.__fpRig.am.update(0); });
    await new Promise(r => setTimeout(r, 400));
    await frame('idle');
    await p.evaluate(() => { window.__fpAct.reset(); window.__fpAct.play(); });
    await new Promise(r => setTimeout(r, 350));
    await frame('clip-1');
    await new Promise(r => setTimeout(r, 500));
    await frame('clip-2');
    await new Promise(r => setTimeout(r, 700));
    await frame('clip-3');
    console.log(el(), 'DONE');
  } catch (e) { console.log(el(), 'PROBE-FAIL', String(e).slice(0, 300)); }
  console.log('ERRORS', JSON.stringify(errors.slice(0, 6)));
  await b.close(); await srv.close();
  process.exit(0);
})();
