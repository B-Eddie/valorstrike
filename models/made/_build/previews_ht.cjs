// Screenshots the Harbor + Tejo viewer.html files (reference panel on) into preview.png.
// Needs: static server for the repo root on 127.0.0.1:8792, and `npm i playwright`.
// Usage: NODE_PATH=<node_modules> node models/made/_build/previews_ht.cjs
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const BASE = 'http://127.0.0.1:8792/models/made';
const JOBS = [
  { p: 'harbor/cascade', q: { still: 1, yaw: 0.16, pitch: 0.10, ref: 'refs/wiki_Cascade_Image.jpg', cap1: 'VALORANT wiki - Cascade ability image: a wall of teal water with gold swirl curls and white foam edges.', ref2: 'refs/showcase_t4.5s.jpg', cap2: 'Cascade showcase, t=4.5s: the water wall stands on site; teal body, white foam base, gold curls.' } },
  { p: 'harbor/cove', q: { still: 1, yaw: 0.35, pitch: 0.20, ref: 'refs/wiki_Cove_Image.jpg', cap1: 'VALORANT wiki - Cove ability image: a teal water dome with cream/gold shell swirls.', ref2: 'refs/showcase_t6.0s.jpg', cap2: 'Cove showcase, t=6.0s: the closed teal dome with a bright white rim and pale swirl veins.' } },
  { p: 'harbor/high-tide', q: { still: 1, yaw: 0.22, pitch: 0.12, ref: 'refs/wiki_High_Tide_Image.jpg', cap1: 'VALORANT wiki - High Tide ability image: a long rolling wave wall, sand-froth base to teal crest, gold curls.', ref2: 'refs/showcase_t9.0s.jpg', cap2: 'High Tide showcase, t=9.0s: the tall teal wave with a white foam crest and gold curls at the base.' } },
  { p: 'harbor/reckoning', q: { still: 1, yaw: 0.62, pitch: 0.14, ref: 'refs/wiki_Reckoning_Image.jpg', cap1: 'VALORANT wiki - Reckoning ability image: a dark navy breaker curling over with gold swirl curls and white foam.', ref2: 'refs/showcase_t7.0s.jpg', cap2: 'Reckoning showcase, t=7.0s: the dark wave with gold/orange curls sweeps forward.' } },
  { p: 'tejo/special-delivery', q: { still: 1, yaw: 0.35, pitch: 0.12, ref: 'refs/wiki_Special_Delivery_Image.jpg', cap1: 'VALORANT wiki - Special Delivery ability image: an amber faceted dome with bright shards inside.', ref2: 'refs/showcase_t2.8s.jpg', cap2: 'Special Delivery showcase, t=2.8s: the gold wedge grenade bursts into the amber dome.' } },
  { p: 'tejo/guided-salvo', q: { still: 1, yaw: 0.45, pitch: 0.14, ref: 'refs/wiki_Guided_Salvo_Cast.jpg', cap1: 'VALORANT wiki - Guided Salvo cast image: the burst of dark purple shards with gold tips and a hot gold core.', ref2: 'refs/wiki_Guided_Salvo_Image.jpg', cap2: 'VALORANT wiki - Guided Salvo ability image: the golden targeting ring on the ground (the HUD side of the ability).' } },
  { p: 'tejo/armageddon', q: { still: 1, yaw: 0.30, pitch: 0.10, ref: 'refs/wiki_Armageddon_Image.jpg', cap1: 'VALORANT wiki - Armageddon ability image: a pillar of dark purple faceted flame shards with gold rims over a hot orange base.', ref2: 'refs/showcase_t8.25s.jpg', cap2: 'Armageddon showcase, t=8.25s: the strike burns in a line across the site.' } },
];
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  page.on('console', m => { if (m.type() === 'error') console.log('[page error]', m.text()); });
  for (const j of JOBS) {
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
