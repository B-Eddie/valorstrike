const { chromium } = require('/Users/eddieb/Coding_Projects/valorstrike/local/pw/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const ROOT = '/Users/eddieb/Coding_Projects/valorstrike';
const OUT = process.argv[2] || '/tmp/hud.png';
const W = +(process.env.W || 1366), H = +(process.env.H || 768);
(async () => {
  const EXE = process.env.CHROME || '/Users/eddieb/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
  const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(EXE) ? EXE : undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('vs.gq', 'low'); localStorage.setItem('vs.aa', '0'); } catch (e) {} });
  const page = await ctx.newPage();
  page.setDefaultTimeout(180000);
  page.on('pageerror', e => console.log('PAGEERROR', String(e).slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
  await page.goto('http://127.0.0.1:8877/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.xReady === true || window.xValorantAssets, null, { timeout: 180000, polling: 1000 }).catch(e => console.log('ready wait', String(e).slice(0, 200)));
  console.log('loaded title', await page.title());
  await page.waitForTimeout(1000);
  await page.screenshot({ path: OUT.replace(/\.png$/, '-lobby.png') });
  // Launch offline five directly
  const res = await page.evaluate(() => {
    try {
      localStorage.setItem('vs.lastAg', 'Clove');
      FV.pick = 'haven';
      J.pick = 'Clove';
      window.xSwift = false;
      if (typeof hudPortrait === 'function') window.__port = hudPortrait('Clove');
      xGo(startFive);
      return 'ok';
    } catch (e) { return 'ERR ' + e.message; }
  });
  console.log('start', res, await page.evaluate(() => JSON.stringify({ mode: typeof mode !== 'undefined' ? mode : null, running: typeof running !== 'undefined' ? running : null, FV: typeof FV !== 'undefined' ? FV.map : null, J: typeof J !== 'undefined' ? J.pick : null, port: window.__port })));
  await page.waitForFunction(() => { try { return typeof running !== 'undefined' && running && mode === 'five' && !window.xLdOn; } catch (e) { return false; } }, null, { timeout: 180000, polling: 1000 }).catch(e => console.log('running wait', String(e).slice(0, 200)));
  await page.waitForTimeout(3000);
  // freeze game world / hold loop for stable shot
  await page.evaluate(() => {
    try {
      window.__oldRaf = window.requestAnimationFrame;
      window.__allow = 1;
    } catch (e) {}
  });
  await page.screenshot({ path: OUT, timeout: 60000 });
  console.log('shot saved', OUT);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
