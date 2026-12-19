// Screenshots a viewer.html (with reference panel) into preview.png.
// Usage: node shoot.cjs <out.png> <http://.../viewer.html URL> "<query string>" [width] [height]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [out, viewer, query, w, h] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +(w || 1600), height: +(h || 900) } });
  page.on('console', m => { if (m.type() === 'error') console.log('[page error]', m.text()); });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(viewer + (query ? '?' + query : ''));
  try { await page.waitForFunction('window.__viewerReady === true', null, { timeout: 30000 }); }
  catch (e) { console.log('NOT READY', viewer, await page.evaluate(() => document.getElementById('err').textContent)); }
  await page.waitForTimeout(400);
  const info = await page.evaluate(() => window.__info || null);
  await page.screenshot({ path: out });
  console.log('shot', path.basename(path.dirname(viewer)) + '/' + path.basename(out), JSON.stringify(info));
  await browser.close();
})();
