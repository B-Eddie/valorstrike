// Screenshots every made model's viewer.html (with its reference panel on) into preview.png.
// Needs: static server for the repo root on 127.0.0.1:8792, and `npm i playwright`.
// Usage: NODE_PATH=<node_modules> node models/made/_build/previews.cjs
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const BASE = 'http://127.0.0.1:8792/models/made';
const JOBS = [
  { p: 'reyna/leer', q: { still: 1, yaw: 0.32, pitch: 0.06, ref: 'refs/wiki_Leer_Image.png', cap1: 'VALORANT wiki - Leer ability image: the eye orb held in Reyna hand, with the world eye and the HUD eye icon.', ref2: 'refs/showcase_t2.05s.jpg', cap2: 'Leer showcase video, t=2.05s: dark violet smoke petals open around the hot magenta eye.' } },
  { p: 'reyna/devour', q: { still: 1, yaw: 0.28, pitch: 0.05, ref: 'refs/wiki_Devour_Image.png', cap1: 'VALORANT wiki - Devour ability image: bright magenta soul orb with a tether running down to Reyna hand.', ref2: 'refs/showcase_t2.20s.jpg', cap2: 'Devour showcase video, t=2.20s: the soul orb floats while the pink tether feeds Reyna.' } },
  { p: 'reyna/dismiss', q: { still: 1, yaw: 0.32, pitch: 0.08, ref: 'refs/wiki_Dismiss_Image.png', cap1: 'VALORANT wiki - Dismiss ability image: magenta energy around Reyna hand at cast.', ref2: 'refs/showcase_t1.75s.jpg', cap2: 'Dismiss showcase video, t=1.75s: hands cross and flare pink as Reyna becomes a wisp.' } },
  { p: 'reyna/empress', q: { still: 1, yaw: 0.30, pitch: 0.06, ref: 'refs/wiki_Empress_Image.png', cap1: 'VALORANT wiki - Empress ability image: both hands in dark purple with hot magenta glowing fingers and veins.', ref2: 'refs/showcase_t1.25s.jpg', cap2: 'Empress showcase video, t=1.25s: fingers and forearms glow magenta, enemy outlines turn red.' } },
  { p: 'kayo/frag-ment', q: { still: 1, yaw: 0.35, pitch: 0.10, ref: 'refs/showcase_t1.30s.jpg', cap1: 'FRAG/ment showcase video, t=1.30s: KAY/O forms the faceted cyan crystal in his palm before throwing it.', ref2: 'refs/wiki_FRAG-ment_Image.png', cap2: 'VALORANT wiki - FRAG/ment ability image: after the throw lands, a purple crystal field covers the ground (the effect, not this object).' } },
  { p: 'kayo/null-cmd', q: { still: 1, yaw: 0.14, pitch: 0.05, zoom: 2.35, ref: 'refs/wiki_NULL-cmd_Image.png', cap1: 'VALORANT wiki - NULL/cmd ability image: KAYO arms with purple grid panels and a magenta orb between his fists.', ref2: 'refs/showcase_t1.40s.jpg', cap2: 'NULL/cmd showcase video, t=1.40s: both gauntlets meet and the blinding orb fires the pulse.' } },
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
    console.log('preview', j.p, 'tris=' + (info && info.tris), 'size=' + JSON.stringify(info && info.size));
  }
  await browser.close();
})();
