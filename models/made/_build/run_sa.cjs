// Build script: renders models_sa.js (Skye + Astra) in headless Chromium and exports GLBs.
// Usage: NODE_PATH=<node_modules> node models/made/_build/run_sa.cjs <outDir> [names...]
// Needs: `npm i three@0.170.0 playwright` + headless Chromium, and a static server on 127.0.0.1:8791
// that serves the _build dir as /build and node_modules as /node_modules (see serve_sa.cjs).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2] || '/tmp/ext/out';
const names = process.argv.slice(3);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.type(), m.text()); });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto('http://127.0.0.1:8791/build/build_sa.html');
  await page.waitForFunction('window.ready === true', null, { timeout: 30000 });
  for (const n of names) {
    try {
      const r = await page.evaluate((nm) => window.exportOne(nm), n);
      fs.writeFileSync(path.join(OUT, n + '.glb'), Buffer.from(r.b64, 'base64'));
      console.log('OK', n, 'bytes=' + r.bytes, 'tris=' + r.tris, 'verts=' + r.verts, 'meshes=' + r.meshes, 'size=' + JSON.stringify(r.size));
    } catch (e) { console.log('FAIL', n, String(e).slice(0, 800)); }
  }
  await browser.close();
})();
