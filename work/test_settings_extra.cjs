// Settings parity pass 6: new real VALORANT video/audio/spectator settings — defaults and real effects.
const { boot, lsStore } = require('./page_harness.cjs');
const assert = require('assert/strict');
const store = lsStore();
const H = boot({ real3: true, seed: 3, ls: store }), xe = H.xe;
const DEF = { disp: 'fullscreen', aspect: 'letterbox', reflex: 'on', antilag: false, mt: true, matq: 'medium', texq: 'medium', detq: 'medium', uiq: 'medium', clarity: false, bloom: true, dist: true, vig: false, af: 1, vidcb: 'off', spk: 'stereo', specCnt: true, specHud: false, specWpn: false, vidVol: 100, ann: 100, vc: 100 };
for (const [k, v] of Object.entries(DEF)) assert.deepEqual(xe('S.' + k), v, 'default ' + k);
const ids = { xVidMode: 'fullscreen', xAspect: 'letterbox', xReflex: 'on', xMatQ: 'medium', xTexQ: 'medium', xDetQ: 'medium', xUiQ: 'medium', xAF: '1', xVidCB: 'off', xSpk: 'stereo' };
const seg = (id, v) => xe(`(()=>{const s=document.getElementById(${JSON.stringify(id)});const b=[...s.querySelectorAll("button")].find(b=>b.dataset.v===${JSON.stringify(v)});if(!b)return "missing";b.click();return b.classList.contains("on");})()`);
for (const [id, v] of Object.entries(ids)) { assert.equal(xe(`document.getElementById(${JSON.stringify(id)})!==null`), true, 'control ' + id); assert.equal(seg(id, v), true, id + ' default button on'); }
assert.equal(xe('(()=>{const b=document.querySelector("#xVig button.on");return !!b && b.dataset.v==="0";})()'), true, 'Vignette default off');
for (const id of ['xClarity', 'xMT', 'xAntiLag', 'xSpecCnt', 'xSpecHud', 'xSpecWpn']) assert.equal(xe(`document.getElementById(${JSON.stringify(id)})!==null`), true, 'checkbox ' + id);
for (const id of ['sVidVol', 'sAnn', 'sVc']) { assert.equal(xe(`+document.getElementById(${JSON.stringify(id)}).value`), 100, id + ' default 100'); }
// real effects
const filt = () => xe('(()=>{const c=document.querySelector("#game > canvas");return c?c.style.filter:"";})()');
assert.ok(filt().includes('xBloomF') && filt().includes('xDistF'), 'Bloom + Distortion filters on by default');
seg('xBloom', '0'); assert.ok(!filt().includes('xBloomF') && filt().includes('xDistF'), 'Bloom off removes bloom filter');
seg('xDist', '0'); assert.ok(!filt().includes('xDistF'), 'Distortion off removes distortion filter');
seg('xVidCB', 'deut'); assert.ok(filt().includes('xCbDeutF'), 'video colourblind filter applied');
seg('xVidCB', 'off');
seg('xVig', '1'); assert.equal(xe('document.getElementById("xVig").style.display'), 'block', 'Vignette overlay shown');
// aspect: Fill removes the 16:9 letterbox, Letterbox adds it
xe('document.getElementById("xAspect").querySelector("button[data-v=fill]").click()');
assert.equal(xe('document.getElementById("game").classList.contains("x-lb")'), false, 'Fill removes letterbox');
xe('document.getElementById("xAspect").querySelector("button[data-v=letterbox]").click()');
assert.equal(xe('document.getElementById("game").classList.contains("x-lb")'), true, 'Letterbox adds letterbox');
// UI / detail / material / texture quality set state + real tunables
seg('xUiQ', 'low'); assert.equal(xe('document.body.classList.contains("x-uiq-low")'), true, 'UI Quality low body class');
seg('xDetQ', 'high'); assert.equal(xe('XS.lod'), 60, 'Detail Quality sets tree LOD');
seg('xTexQ', 'low'); assert.equal(xe('S.texq'), 'low');
seg('xAF', '16'); assert.equal(xe('S.af'), 16);
seg('xMT', '0'); assert.equal(xe('S.mt'), false);
seg('xMT', '1'); assert.equal(xe('S.mt'), true, 'Multithreaded Rendering back on');
seg('xVidMode', 'windowed'); assert.equal(xe('S.disp'), 'windowed', 'Display Mode Windowed');
seg('xReflex', 'boost'); assert.equal(xe('S.reflex'), 'boost');
// audio / spectator state
xe('(()=>{const i=document.getElementById("sVidVol");i.value="40";i.dispatchEvent(new Event("input",{bubbles:true}));i.dispatchEvent(new Event("change",{bubbles:true}));})()');
assert.equal(xe('S.vidVol'), 40, 'Video Volume applies');
xe('(()=>{const i=document.getElementById("sAnn");i.value="30";i.dispatchEvent(new Event("input",{bubbles:true}));i.dispatchEvent(new Event("change",{bubbles:true}));})()');
assert.equal(xe('S.ann'), 30, 'Announcer Volume applies');
xe('(()=>{const i=document.getElementById("sVc");i.value="20";i.dispatchEvent(new Event("input",{bubbles:true}));i.dispatchEvent(new Event("change",{bubbles:true}));})()');
assert.equal(xe('S.vc'), 20, 'Voice Chat Volume applies');
seg('xAntiLag', '1');
assert.equal(xe('S.antilag'), true, 'AMD Anti-Lag 2 toggles');
xe('(()=>{const i=document.getElementById("xSpecCnt");i.checked=false;i.dispatchEvent(new Event("change",{bubbles:true}));})()');
assert.equal(xe('S.specCnt'), false, 'Show Spectator Count toggles');
(async () => {
  for (let t = 0; t < 200; t += 50) { H.advance(50); await new Promise(r => setImmediate(r)); }
  const saved = xe('JSON.parse(localStorage.getItem("vs.set")||"{}")') || {};
  assert.equal(saved.sv, 3, 'save schema stays 3');
  for (const k of Object.keys(DEF)) assert.ok(k in saved, 'saved key ' + k);
  assert.equal(saved.bloom, false); assert.equal(saved.af, 16); assert.equal(saved.vidVol, 40); assert.equal(saved.disp, 'windowed');
  console.log('VALORANT extra settings: PASS (' + Object.keys(DEF).length + ' new settings defaults, effects on filter/vignette/letterbox/UI/LOD/audio, saved sv:3)');
})().catch(e => { console.error(e); process.exit(1); });
