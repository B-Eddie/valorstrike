// Build BEFORE / AFTER comparison sheets for Chamber and Vyse ability looks.
//   node work/fx_make_sheets.cjs   (needs ../shots/before and ../shots/after PNGs from work/fx_look_cmp.cjs)
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), BASE = path.join(ROOT, '..');
const PW = process.env.PW || path.join(BASE, 'pw/node_modules/playwright');
const { chromium } = require(PW);
const BEFORE = path.join(BASE, 'shots/before'), AFTER = path.join(BASE, 'shots/after'), DEST = path.join(ROOT, 'screenshots');
const SLOTS = [
  ['Chamber_C', 'Chamber · C Trademark — trap device + 6 m slow field', ['C_1_trap', 'C_2_field', 'C_3_field_late'], ['placed card device', 'triggered slow field', 'field late (embers)']],
  ['Chamber_Q', 'Chamber · Q Headhunter — heavy pistol ADS + shot', ['Q_1_ads', 'Q_2_fire', 'Q_3_impact'], ['ADS optic', 'muzzle flash + tracer', 'impact spark']],
  ['Chamber_E', 'Chamber · E Rendezvous — anchor, teleport, recall pickup', ['E_1_anchor', 'E_2_tp', 'E_3_tp_late', 'E_4_pickup'], ['placed anchor', 'teleport burst', 'teleport late', 'anchor picked up']],
  ['Chamber_X', 'Chamber · X Tour de Force — scoped shot + kill burst', ['X_1_scope', 'X_2_shot', 'X_3_impact'], ['scoped frame', 'tracer + muzzle', 'impact / kill burst']],
  ['Vyse_C', 'Vyse · C Razorvine — active thorn bed', ['C_1_grow', 'C_2_zone', 'C_3_zone_late'], ['spreading', 'active bed', 'bed late']],
  ['Vyse_Q', 'Vyse · Q Shear — liquid-metal wall', ['Q_1_rise', 'Q_2_wall', 'Q_3_wall_late'], ['rising', 'wall', 'wall late']],
  ['Vyse_E', 'Vyse · E Arc Rose — placed rose + flash', ['E_1_rose', 'E_2_flash', 'E_3_flash_late'], ['placed rose', 'flash burst', 'flash late']],
  ['Vyse_X', 'Vyse · X Steel Garden — windup mandala + eruption', ['X_1_wind', 'X_2_wind_late', 'X_3_erupt', 'X_4_full'], ['windup mandala', 'windup late', 'erupting vines', 'full garden']],
];
const img = (dir, agent, tag) => { const f = path.join(dir, `${agent}_${tag}.png`); if (!fs.existsSync(f)) return null; return 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'); };
(async () => {
  const b = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage({ viewport: { width: 1560, height: 900 }, deviceScaleFactor: 1 });
  for (const [key, title, tags, notes] of SLOTS) {
    const agent = key.split('_')[0];
    const row = (dir, label, accent) => {
      let cells = '';
      tags.forEach((t, i) => {
        const src = img(dir, agent, t); if (!src) return;
        cells += `<div class="cell"><img src="${src}"><div class="note">${notes[i] || t.replace(/^[A-Z]_/, '')}</div></div>`;
      });
      return `<div class="row"><div class="side" style="border-color:${accent};color:${accent}">${label}</div><div class="cells">${cells}</div></div>`;
    };
    const html = `<!doctype html><meta charset="utf-8"><style>
      html,body{margin:0;background:#0d1017;color:#e9edf5;font-family:system-ui,Segoe UI,Arial,sans-serif}
      .sheet{width:1560px;padding:20px 24px 22px;box-sizing:border-box}
      h1{font-size:23px;margin:0 0 12px;font-weight:700;letter-spacing:.3px}
      .row{display:flex;align-items:stretch;gap:12px;margin-bottom:12px}
      .side{width:86px;flex:0 0 86px;display:flex;align-items:center;justify-content:center;border-left:5px solid;font-weight:800;font-size:17px;letter-spacing:1.6px;background:#151a24;border-radius:4px}
      .cells{display:flex;gap:8px;flex:1}
      .cell{flex:1;min-width:0}
      .cell img{width:100%;display:block;border-radius:4px;border:1px solid #2a3446;background:#000}
      .note{font-size:12px;color:#9fb0c8;padding:5px 2px 0;text-align:center}
      .foot{display:flex;justify-content:space-between;font-size:11px;color:#6b7a92;padding-top:2px}
      </style><div class="sheet"><h1>${title}</h1>
      ${row(BEFORE, 'BEFORE', '#ff7a59')}
      ${row(AFTER, 'AFTER', '#4cd58a')}
      <div class="foot"><span>Valorstrike cloud QA · headless Chromium (SwiftShader) · same camera, same frames</span><span>${key}</span></div></div>`;
    await pg.setContent(html, { waitUntil: 'load' });
    const h = await pg.evaluate(() => document.querySelector('.sheet').getBoundingClientRect().height);
    await pg.setViewportSize({ width: 1560, height: Math.ceil(h) });
    const out = path.join(DEST, `cmp_${key}.png`);
    await pg.screenshot({ path: out, fullPage: false });
    console.log('SHEET', out, path.basename(out));
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
