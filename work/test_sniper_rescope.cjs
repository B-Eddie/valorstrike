// Sniper auto re-scope: a scoped shot drops the lens for the bolt cycle and brings it back (same zoom level) while the aim button is held.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const i=html.indexOf('var xRH = { down: false }'),j=html.indexOf('(window.XHK = window.XHK || []).push(xRSstep);');assert(i>0&&j>i,'block present');
const src=html.slice(i,j)+'(window.XHK=window.XHK||[]).push(xRSstep);';
function mk(){const L={mouse:{},blur:[]};
 const c={mode:'five',running:true,reloading:0,fcd:0,ammo:5,ads:0,player:{hp:100},XSZ:{Operator:[2.5,5],Marshal:[3.5],Outlaw:[3.5]},xSC:{lv:0,soft:0},du:{bolt:0,reload:0,scoped:false},AM:{cd:0,rl:0},weapon:'Operator',lens:[],XHK:[],
  addEventListener:(t,f)=>{(L[t]=L[t]||[]).push(f);},
  xSCw:()=>c.weapon,xSCgo:(z)=>c.lens.push(z),
  setScope(on){c.ads=on&&!(c.fcd>0)&&!c.reloading?2:0;if(c.ads){if(!c.xSC.lv)c.xSC.lv=1;}else c.xSC.lv=0;},
  shoot(){if(c.fcd>0||c.ammo<=0)return;c.ammo--;c.fcd=1/0.6;}};
 c.window=c;vm.createContext(c);vm.runInContext('var shoot=this.shoot,setScope=this.setScope,ads=0,xSC=this.xSC;Object.defineProperty(this,"ads",{get(){return this._ads||0},set(v){this._ads=v}});',c);
 // expose live bindings through c: the page uses globals, so run the block in the same context
 c._ads=0;Object.defineProperty(c,'ads',{get:()=>c._ads,set:v=>{c._ads=v}});
 vm.runInContext(src,c);
 c.fire=()=>c.shoot();c.tick=(dt)=>{if(c.fcd>0)c.fcd=Math.max(0,c.fcd-dt);c.XHK.forEach(f=>f());};
 c.down=()=>(L.mousedown||[]).forEach(f=>f({button:2}));c.up=()=>(L.mouseup||[]).forEach(f=>f({button:2}));
 return c;}
function scoped(c,lv){c.down();c.setScope(true);c.xSC.lv=lv||1;}
// 1. shot while scoped, aim held -> unscoped during the bolt, re-scoped at the end, same level
{const c=mk();scoped(c,2);assert.equal(c.ads,2);c.fire();assert.equal(c.ads,0,'lens drops after the shot');c.tick(1);assert.equal(c.ads,0,'still cycling');c.tick(0.7);assert.equal(c.ads,2,'re-scoped');assert.equal(c.xSC.lv,2,'5x kept');assert.equal(c.lens.at(-1),5);}
{const c=mk();c.weapon='Marshal';scoped(c,1);c.fire();c.fcd=0.5;c.tick(0.6);assert.equal(c.ads,2);}
// 2. aim released during recovery -> stays unscoped
{const c=mk();scoped(c);c.fire();c.tick(0.5);c.up();c.tick(5);assert.equal(c.ads,0);assert.equal(c.xRS||vm.runInContext('xRS',c),null);}
// 3. reload / weapon switch / death / round end cancel
for(const [n,f] of [['reload',c=>{c.reloading=2;}],['switch',c=>{c.weapon='Vandal';}],['death',c=>{c.player.hp=0;}],['round end',c=>{c.running=false;}]]){const c=mk();scoped(c);c.fire();c.tick(0.5);f(c);c.tick(5);assert.equal(c.ads,0,n);c.reloading=0;c.weapon='Operator';c.player.hp=100;c.running=true;c.tick(1);assert.equal(c.ads,0,n+' does not resurrect');}
// 4. unscoped shot never arms; manual re-scope during recovery is not doubled
{const c=mk();c.down();c.fire();c.tick(5);assert.equal(c.ads,0,'hip shot stays hip');}
// 5. non-sniper scoped (rifle ADS = ads 1) untouched
{const c=mk();c.weapon='Vandal';c.ads=1;c.down();c.fire();c.tick(5);assert.equal(c.ads,1);}
console.log('sniper auto re-scope: ok');
