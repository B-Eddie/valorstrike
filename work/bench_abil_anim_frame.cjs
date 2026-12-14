// Frame-time bench for the ability animation lanes (lane abilanim, 2026-12-14).
// Boots the real page offline (work/page_harness.cjs, real three scene graph, no renderer) and, for each agent given,
// casts C / Q / E / X (equipped first when the kit needs FIRE) while timing every frame of the main loop. Prints the
// median and mean ms per frame for the cast window and for a no-cast baseline window, so a change to the cast pose /
// clip code can be compared before and after on the same machine.
//   node work/bench_abil_anim_frame.cjs                 (the six bench agents, one per fix group)
//   AGENTS=Jett,Omen node work/bench_abil_anim_frame.cjs
const AG0 = ["Jett", "Skye", "Cypher", "Yoru", "Brimstone", "Vyse"];
const AG = (process.env.AGENTS || "").split(",").filter(Boolean);
const LIST = AG.length ? AG : AG0;
const { boot } = require("./page_harness.cjs");
const H = boot({ real3: true, seed: 3 }), xe = H.xe;
const adv = async (ms) => { for (let t = 0; t < ms; t += 50) { H.advance(Math.min(50, ms - t)); await new Promise((r) => setImmediate(r)); } };
const tap = async (code, ms = 60) => { H.key(code, true); await adv(ms); H.key(code, false); };
const click = async (b = 0, ms = 60) => { H.mouse(b, true); await adv(ms); H.mouse(b, false); };
// time n frames of the page loop (one frame = 16.7 ms of page time)
async function run(n) { const t0 = process.hrtime.bigint(); for (let i = 0; i < n; i++) { H.advance(16.7); await new Promise((r) => setImmediate(r)); } return Number(process.hrtime.bigint() - t0) / 1e6 / n; }
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[(b.length / 2) | 0]; };
async function through(agent) {
  for (let t = 0; t < 20000; t += 100) {
    if (xe("running") && !xe("!!window.xLdOn") && !H.shown("pre") && !H.shown("xAg")) return true;
    if (H.shown("pre")) H.$("preGo").click();
    else if (H.shown("xAg")) { const tile = H.doc.querySelectorAll("#xAg .x-ag").find((b) => b.dataset.a === agent); if (tile && !tile.disabled) tile.click(); await adv(20); H.$("xAgL").click(); }
    await adv(100);
  }
  return false;
}
(async () => {
  const out = {};
  for (const agent of LIST) {
    H.$("pm5v5").click(); await adv(50);
    if (!(await through(agent))) { console.log(agent, "no match"); continue; }
    xe("FV.buy=0.05;true"); await adv(400);
    const base = []; for (let i = 0; i < 3; i++) base.push(await run(60)); // no cast: the match loop alone
    const cast = [];
    for (const code of ["KeyC", "KeyQ", "KeyE", "KeyX"]) {
      xe(`(()=>{const M=K().mx;J.c=Math.max(J.c|0,M.c||1);J.q=Math.max(J.q|0,M.q||1);J.e=Math.max(J.e|0,M.e||1);J.ult=K().u;J.cd={c:0,q:0,e:0,x:0};player.hp=Math.max(player.hp,100);J.dr=null;J.ftp=false;})()`);
      await adv(150); await tap(code, 80);
      if (xe('!!(J.eq&&J.eq.st!=="rec")')) { await adv(Math.round((xe("xEqT(J.eq.k)") || 0.5) * 1000) + 80); await click(0); }
      cast.push(await run(45)); // the release + recover window
      await adv(400); await tap("Digit1", 40); await adv(200);
    }
    out[agent] = { base: +med(base).toFixed(3), cast: +med(cast).toFixed(3) };
    console.log(agent.padEnd(10), "idle", out[agent].base.toFixed(3), "ms/frame   cast", out[agent].cast.toFixed(3), "ms/frame", "  (samples", base.map((v) => v.toFixed(2)).join("/"), "|", cast.map((v) => v.toFixed(2)).join("/"), ")");
    xe('if(running){FV.sp.st="carry";fCheck(true,"QA")}true'); await adv(600); H.dispatch(H.win, H.mkEvent("keydown", { key: "Escape", code: "Escape" })); await adv(100); H.$("xHome").click(); await adv(1200);
  }
  if (process.env.OUT) require("fs").writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
