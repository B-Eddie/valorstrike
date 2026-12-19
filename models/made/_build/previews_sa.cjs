// Screenshots the Skye + Astra viewer.html files (reference panel on) into preview.png.
// Needs: static server for the repo root on 127.0.0.1:8792 (serve_sa.cjs), and `npm i playwright`.
// Usage: NODE_PATH=<node_modules> node models/made/_build/previews_sa.cjs [agent/ability ...]
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const BASE = 'http://127.0.0.1:8792/models/made';
const JOBS = [
  { p: 'skye/guiding_light', q: { still: 1, yaw: 2.60, pitch: 0.42, ref: 'refs/wiki_Guiding_Light_Equip.jpg', cap1: 'VALORANT wiki - Guiding Light equip image: the carved hawk totem in Skye\'s hands with its fanned green leaf wings.', ref2: 'refs/showcase_t1.8s.jpg', cap2: 'Guiding Light showcase, t=1.8s: the green ring and leaf-star flash that bursts out when the hawk is launched.' } },
  { p: 'skye/seekers', q: { still: 1, yaw: 0.35, pitch: 0.24, ref: 'refs/showcase_t0.8s.jpg', cap1: 'Seekers showcase, t=0.8s: the three glowing teal bulbs in a gold-green leaf calyx, held in Skye\'s hands.', ref2: 'refs/wiki_Seekers_Equip.jpg', cap2: 'VALORANT wiki - Seekers equip image: the same bulb cluster close up in first person.' } },
  { p: 'astra/gravity_well', q: { still: 1, yaw: 0.35, pitch: 0.34, zoom: 4.6, ref: 'refs/showcase_t5.0s.jpg', cap1: 'Gravity Well showcase, t=5.0s: the bright white-pink core, concentric rings and purple swirl disc on the ground.', ref2: 'refs/wiki_Gravity_Well_Cast.jpg', cap2: 'VALORANT wiki - Gravity Well cast image: the purple sphere of the well with its bright star core and gold sparks.' } },
  { p: 'astra/nova_pulse', q: { still: 1, yaw: 0.45, pitch: 0.20, ref: 'refs/wiki_Nova_Pulse_Activation.jpg', cap1: 'VALORANT wiki - Nova Pulse activation image: the golden core and purple shockwave with floating gold orbs.', ref2: 'refs/showcase_t5.5s.jpg', cap2: 'Nova Pulse showcase, t=5.5s: the burst ends in hovering golden orbs and orange sparks.' } },
  { p: 'astra/nebula', q: { still: 1, yaw: 0.35, pitch: 0.22, ref: 'refs/wiki_Nebula_-_Dissipate_Image.jpg', cap1: 'VALORANT wiki - Nebula ability image: two purple smoke domes with a warm orange core at their base.', ref2: 'refs/showcase_t5.0s.jpg', cap2: 'Nebula showcase, t=5.0s: the purple smoke cloud on the ground with the glowing orange core in the doorway.' } },
  { p: 'astra/cosmic_divide', q: { still: 1, yaw: 0.30, pitch: 0.12, ref: 'refs/showcase_t7.5s.jpg', cap1: 'Cosmic Divide showcase, t=7.5s: the tall purple wall across the lane, with bright rim edges and small pink and gold stars.', ref2: 'refs/wiki_Cosmic_Divide_Cast.jpg', cap2: 'VALORANT wiki - Cosmic Divide cast image: the wall with its jagged violet crystal crown along the top.' } },
];
const only = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  page.on('console', m => { if (m.type() === 'error') console.log('[page error]', m.text()); });
  for (const j of JOBS) {
    if (only.length && !only.includes(j.p)) continue;
    const qs = Object.keys(j.q).map(k => k + '=' + encodeURIComponent(j.q[k])).join('&');
    await page.goto(BASE + '/' + j.p + '/viewer.html?' + qs);
    try { await page.waitForFunction('window.__viewerReady === true', null, { timeout: 30000 }); }
    catch (e) { console.log('NOT READY', j.p, await page.evaluate(() => document.getElementById('err').textContent)); }
    await page.waitForTimeout(500);
    const info = await page.evaluate(() => window.__info || null);
    const out = path.join(ROOT, j.p, 'preview.png');
    await page.screenshot({ path: out });
    console.log('preview', j.p, JSON.stringify(info));
  }
  await browser.close();
})();
