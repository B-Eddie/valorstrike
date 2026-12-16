// Sniper bots scope like a human: stop + scope in beyond 15 m, fire scoped (server spread, ads 2), re-scope after the bolt, unscoped
// close / when the target is lost / reloading; scoped shots are dead centre standing, hip shots keep the 5 deg Operator cone.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),M=require(path.join(root,'vendor/valorant-feel.js')),weapons=require(path.join(root,'server/src/weapons.json')).weapons;
const i=html.indexOf('const XBSN = {'),j=html.indexOf('function bSpread(b, w, W, dir, d, D) {');assert(i>0&&j>i);
const c={reloading:false,THREE:{Mesh:function(){this.position={set(){}};}, MeshBasicMaterial:function(){}},xG:()=>({}),xbReloading:b=>c.reloading};vm.createContext(c);vm.runInContext(html.slice(i,j),c);
const mk=(w='Operator')=>({w,cd:0,xsc:false,g:{add(){}}});
const run=(b,dt,sk,d)=>{const k=c.xbSnipe(b,dt,sk,d);b.cd=Math.max(0,b.cd-dt);return k;};
{const b=mk();assert.equal(run(b,0.1,true,30),0,'stops at range');assert(!b.xsc,'not scoped yet');run(b,0.05,true,30);assert(!b.xsc);run(b,0.06,true,30);assert(b.xsc,'scoped after 0.2 s');}
// shot-time bookkeeping mirrors the loop (xscS, drop lens, rescope 0.1 s after the bolt)
{const b=mk();for(let k=0;k<6;k++)run(b,0.05,true,30);assert(b.xsc);b.xscS=!!b.xsc;b.xsc=false;b.xscT=0.1;b.cd=1.67;assert.equal(b.xscS,true);
 for(let t=0;t<1.6;t+=0.1){run(b,0.1,true,30);assert(!b.xsc,'unscoped through the bolt cycle');}
 let n=0;while(!b.xsc&&n++<10)run(b,0.05,true,30);assert(b.xsc&&n<=4,'re-scoped ~0.1 s after the bolt ('+n+')');}
// strafe scale: slow while the bolt cycles, planted for the shot
{const b=mk();b.cd=1;assert.equal(run(b,0.01,true,30),0.72);b.cd=0.3;assert.equal(run(b,0.01,true,30),0);} // VALORANT Operator scoped move 72%
// close range / hysteresis / lost target / reload / other weapons
{const b=mk();assert.equal(run(b,0.1,true,10),1);assert(!b.xscW,'inside 15 m: hip');for(let k=0;k<6;k++)run(b,0.05,true,20);assert(b.xsc);run(b,0.05,true,13);assert(b.xsc,'hysteresis: 13 m stays scoped');run(b,0.05,true,11);assert(!b.xsc,'inside 12 m drops the lens');}
{const b=mk();for(let k=0;k<6;k++)run(b,0.05,true,30);assert(b.xsc);run(b,0.05,false,30);assert(!b.xsc&&!b.xscW,'target lost');}
{const b=mk();for(let k=0;k<6;k++)run(b,0.05,true,30);c.reloading=true;run(b,0.05,true,30);assert(!b.xsc,'reload');c.reloading=false;}
{const b=mk('Vandal');for(let k=0;k<6;k++)run(b,0.05,true,30);assert(!b.xsc&&!b.xscW,'rifles do not scope');}
{for(const w of ['Marshal','Outlaw']){const b=mk(w);for(let k=0;k<6;k++)run(b,0.05,true,30);assert(b.xsc,w);}}
// scoped spread = server spread with ads 2 (dead centre standing); hip keeps the cone; the loop uses both
assert(html.includes('ads: b.xscS ? 2 : 0')&&html.includes('botCanShoot(b) && (!b.xscW || b.xsc) && b.xs')&&html.includes('xbSnipe(b, dt, see || keep, d)'),'wired into the bot loop');
const P=weapons.Operator,still={sf:0,mv:false};
assert.equal(M.spread(Object.assign({ads:2},still),'Operator',P),0,'scoped still: 0');assert(M.spread(Object.assign({ads:0},still),'Operator',P)>0.08,'hip still ~5 deg');
assert(M.spread({sf:1,mv:true,ads:2},'Operator',P)>0,'scoped moving is not accurate');
console.log('bot sniper scope: ok');
