// VALORANT parity sniper scope: same block as test_sniper_rescope.cjs plus the parity rules:
//  - held scope input: the scope returns after the shot when the gun is ready; released: it stays down
//  - Outlaw: the first barrel keeps the scope, only the second barrel drops it and arms auto re-scope
//  - Auto Re-enter Scope Off: the scope stays down after the shot
//  - Hold aim release (xRSHoldUp): letting go of right mouse leaves the scope
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("node:assert/strict");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const i = html.indexOf("var xRH = { down: false }"), j = html.indexOf("(window.XHK = window.XHK || []).push(xRSstep);");
assert(i > 0 && j > i, "scope block present");
const src = html.slice(i, j) + "(window.XHK=window.XHK||[]).push(xRSstep);";

function mk(weapon, ammo) {
  const L = {};
  const c = {
    mode: "five", running: true, reloading: 0, fcd: 0, ammo: ammo == null ? 5 : ammo, ads: 0, player: { hp: 100 },
    S: { autoRescope: true, muted: true }, XSZ: { Operator: [2.5, 5], Marshal: [3.5], Outlaw: [3.5] },
    xSC: { lv: 0, soft: 0 }, du: { bolt: 0, reload: 0, scoped: false }, AM: { cd: 0, rl: 0, ammo: 0 }, weapon, lens: [], XHK: [],
    addEventListener: (t, f) => { (L[t] = L[t] || []).push(f); },
    xSCw: () => c.weapon, xSCgo: (z) => c.lens.push(z),
    setScope(on) { c.ads = on && !(c.fcd > 0) && !c.reloading ? 2 : 0; if (c.ads) { if (!c.xSC.lv) c.xSC.lv = 1; } else c.xSC.lv = 0; },
    shoot() { if (c.fcd > 0 || c.ammo <= 0) return; c.ammo--; c.fcd = c.weapon === "Outlaw" ? 1 / 2.75 : 1 / 0.6; },
  };
  c.window = c; vm.createContext(c);
  vm.runInContext('var shoot=this.shoot,setScope=this.setScope,ads=0,xSC=this.xSC;Object.defineProperty(this,"ads",{get(){return this._ads||0},set(v){this._ads=v}});', c);
  c._ads = 0; vm.runInContext(src, c);
  c.fire = () => c.shoot();
  c.tick = (dt) => { if (c.fcd > 0) c.fcd = Math.max(0, c.fcd - dt); c.XHK.forEach((f) => f()); };
  c.down = () => (L.mousedown || []).forEach((f) => f({ button: 2 }));
  c.up = () => (L.mouseup || []).forEach((f) => f({ button: 2 }));
  return c;
}
function scoped(c, lv) { c.down(); c.setScope(true); c.xSC.lv = lv || 1; }

// 1. Scope input held: scope returns after the bolt, same zoom level (Operator 5x, Marshal 3.5x)
{ const c = mk("Operator"); scoped(c, 2); c.fire(); assert.equal(c.ads, 0, "scope drops for the bolt"); c.tick(1); assert.equal(c.ads, 0, "still bolt cycling"); c.tick(0.7); assert.equal(c.ads, 2, "scope returns while input held"); assert.equal(c.xSC.lv, 2, "5x kept"); }
{ const c = mk("Marshal"); scoped(c, 1); c.fire(); c.tick(1.7); assert.equal(c.ads, 2, "Marshal scope returns while held"); }
// 2. Scope input released: stays down, pending re-scope cancelled
{ const c = mk("Operator"); scoped(c); c.fire(); c.tick(0.5); c.up(); c.tick(5); assert.equal(c.ads, 0, "released: stays unscoped"); assert.equal(vm.runInContext("xRS", c), null); }
// 3. Outlaw: first barrel keeps the scope; second barrel drops it and re-scopes while held
{ const c = mk("Outlaw", 2); scoped(c, 1); c.fire(); assert.equal(c.ammo, 1); assert.equal(c.ads, 2, "Outlaw first barrel stays scoped"); c.tick(1); assert.equal(c.ads, 2, "still scoped after first bolt");
  c.fire(); assert.equal(c.ammo, 0); assert.equal(c.ads, 0, "second barrel drops the scope"); c.tick(0.1); assert.equal(c.ads, 0, "cycling"); c.tick(0.4); assert.equal(c.ads, 2, "re-scopes after last barrel while held"); }
{ const c = mk("Outlaw", 2); scoped(c, 1); c.fire(); c.fcd = 0.45; c.tick(0.5); assert.equal(c.ads, 2, "scoped again after first barrel ready"); c.fire(); c.up(); c.tick(5); assert.equal(c.ads, 0, "Outlaw second barrel released stays down"); }
// 4. Auto Re-enter Scope Off: stays down
{ const c = mk("Operator"); c.S.autoRescope = false; scoped(c); c.fire(); c.tick(5); assert.equal(c.ads, 0, "Auto Re-enter Scope Off"); }
// 5. Hold aim release helper: right mouse up leaves the scope
{ const c = mk("Operator"); scoped(c); vm.runInContext("xRH.hold=1", c); vm.runInContext("xRSHoldUp()", c); assert.equal(c.ads, 0, "hold release unscopes"); }
console.log("sniper re-scope parity (held returns, released stays down, Outlaw first barrel, auto re-scope off, hold release): ok");
