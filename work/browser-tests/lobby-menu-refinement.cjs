// Local-only render checks: no online actions or match starts.
// Run with playwright-core installed and Chrome available via VS_CHROME.
const assert = require('node:assert/strict');
const { serve, launch, boot } = require('./lib.cjs');

(async () => {
  const port = 8879, origin = `http://127.0.0.1:${port}`;
  const srv = await serve(port);
  try {
    for (const [width, height] of [[1280, 720], [1024, 576], [844, 390], [390, 844], [320, 640]]) {
      const { b, p } = await launch({ profile: 'heavy', viewport: { width, height } });
      try {
        await p.route('**/*', r => r.request().url().startsWith(origin + '/') ? r.continue() : r.abort());
        await p.emulateMedia({ reducedMotion: 'reduce' });
        await p.addInitScript(() => { localStorage.setItem('vs.portrait', '1'); });
        const errors = [];
        p.on('pageerror', e => errors.push(e.message));
        await boot(p, origin + '/?no2d');
        const queue = p.locator('#xQueue');
        const nav = go => p.locator(`#vsTop .vt-nav [data-go="${go}"]`);
        const hit = s => p.locator(s).evaluate(el => {
          const { x, y, width: w, height: h } = el.getBoundingClientRect();
          const t = document.elementFromPoint(x + w / 2, y + h / 2);
          return t === el || el.contains(t);
        });
        await p.locator('#vsHome').waitFor();
        for (const page of ['home', 'agents', 'play', 'career', 'collection', 'store']) {
          assert(await hit(`#vsTop .vt-nav [data-go="${page}"]`), `${width}×${height}: ${page} nav`);
        }
        assert(await hit('#vsTop .vt-gear'), `${width}×${height}: Settings icon`);
        await p.locator("#vsTop button:visible").first().focus();
        await p.keyboard.press('Tab');
        assert(await p.locator('#vsTop :focus-visible').count(), 'keyboard tab reaches nav');
        assert.equal(await p.locator('#vsTop :focus-visible').evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
        await nav('play').click();
        await queue.waitFor();
        assert.equal(await nav('play').getAttribute('aria-current'), 'page');
        assert.equal(await p.locator('#vsHome').isVisible(), false, 'Home is absent from Play');
        assert.equal(await queue.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(16, 23, 30)');
        assert(await hit('#xqPlay'), `${width}×${height}: Start is in view`);
        assert.equal(await p.locator('#xqPlay').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
        const mode = queue.locator('[role="tab"][data-q="swift"]');
        await mode.click();
        assert.equal(await mode.getAttribute('aria-selected'), 'true');
        const map = queue.locator('button[data-map="haven"]');
        const image = p.waitForResponse(r => r.url().endsWith('/haven/loading.jpg') && r.ok());
        await map.click();
        await image;
        assert.equal(await map.getAttribute('aria-pressed'), 'true');
        assert.equal(await queue.locator('#vqSub').textContent(), 'Swiftplay · Haven');
        assert.equal(await p.locator('#xOnMap').inputValue(), 'haven');
        await queue.locator('#xOnQuick').scrollIntoViewIfNeeded();
        assert(await hit('#xOnQuick'), 'online controls are reachable without joining a match');
        await p.keyboard.press('Escape');
        await queue.waitFor({ state: 'hidden' });
        await p.locator('#vsHome').waitFor();
        assert.equal(await p.locator('#vhQ').textContent(), 'Swiftplay · Haven');
        await p.locator('#vsTop .vt-gear').click();
        await p.locator('#mSet.on').waitFor();
        await nav('store').click();
        await p.locator('#xSk:not([hidden])').waitFor();
        assert.equal(await nav('store').getAttribute('aria-current'), 'page');
        assert.deepEqual(errors, []);
        console.log(`${width}×${height}: menu, focus, map art and state, Start, online panel, Settings, and Store OK`);
      } finally { await b.close(); }
    }
  } finally { srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
