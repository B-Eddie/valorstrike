// usage: node work/hud_icons_probe.cjs  -> work/validation/visual/hud_icons.jpg
// Draws every ability glyph the HUD can show (30 agents x C/Q/E/X = 120) into one sheet and reports collisions,
// missing agents and empty slots, so the icons can be judged against the real kits instead of by reading a table.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = '/Users/eddieb/Coding_Projects/valorstrike';
function fp() { const n = path.join(process.env.HOME || '', '.npm', '_npx'); for (const d of fs.readdirSync(n)) { const q = path.join(n, d, 'node_modules', 'playwright'); if (fs.existsSync(q)) return q; } return 'playwright'; }
const { chromium } = require(fp());
const OUT = process.env.SHOTS || path.join(ROOT, 'work/validation/visual');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.xValorantFeel={', 'window.__xe=s=>eval(s);window.xValorantFeel={')); }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ channel: 'chrome', headless: false });
  const pg = await (await b.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
  pg.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 160)));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html'); await pg.waitForTimeout(3500);
  const E = (s) => pg.evaluate((x) => window.__xe(x), s);
  const rep = JSON.parse(await E(`JSON.stringify((()=>{const ags=Object.keys(KITS),miss=[],slots=[],dup={},blank=[];for(const a of ags){const G=ABI_ICO[a];if(!G){miss.push(a);continue}if(G.length!==4)slots.push([a,G.length]);G.forEach((g,i)=>{if(!g||!g.trim())blank.push(a+"."+"cqex"[i]);(dup[g]=dup[g]||[]).push(a+"."+"cqex"[i])})}const same=Object.entries(dup).filter(([g,v])=>v.length>1).map(([g,v])=>v);return {agents:ags.length,missing:miss,badLen:slots,blank,shared:same,total:ags.length*4,distinct:Object.keys(dup).length,img:Object.keys(ABI_ICO).length}})())`));
  console.log(JSON.stringify(rep, null, 1));
  await E(`(()=>{const ags=Object.keys(KITS);const w=document.createElement("div");w.id="icoSheet";w.style.cssText="position:fixed;inset:0;z-index:99999;background:#0f1923;color:#ece8e1;font:600 13px sans-serif;padding:12px;overflow:auto;display:grid;grid-template-columns:repeat(6,1fr);gap:10px";
  for(const a of ags){const c=document.createElement("div");c.style.cssText="border:1px solid #2a3a46;padding:6px;border-radius:6px";const h=document.createElement("div");h.textContent=a;h.style.cssText="margin-bottom:4px;color:#7fd8ff";c.appendChild(h);const row=document.createElement("div");row.style.cssText="display:flex;gap:8px";["C","Q","E","X"].forEach((k,i)=>{const d=document.createElement("div");d.style.cssText="width:46px;text-align:center";const t=document.createElement("div");t.style.cssText="width:46px;height:46px;background:#141f27;border:1px solid #33454f;border-radius:4px";t.innerHTML=abIco(a,i).replace("<svg","<svg width=40 height=40");const l=document.createElement("small");l.textContent=k+(KITS[a].n&&KITS[a].n[i]?" "+KITS[a].n[i].split(" ")[0]:"");l.style.cssText="display:block;opacity:.7;font-size:9px";d.appendChild(t);d.appendChild(l);row.appendChild(d)});c.appendChild(row);w.appendChild(c)}document.body.appendChild(w);return 1})()`);
  await pg.waitForTimeout(400);
  const el = await pg.$('#icoSheet');
  await el.screenshot({ path: path.join(OUT, 'hud_icons.jpg'), type: 'jpeg', quality: 88 });
  console.log('sheet ->', path.join(OUT, 'hud_icons.jpg'));
  await pg.context().close(); await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
