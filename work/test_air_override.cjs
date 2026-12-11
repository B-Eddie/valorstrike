// polish-aircontrol: ?airacc / ?airturn=0 feel-test overrides (client only). Defaults stay the footage fit (51, keep speed).
const assert=require('assert'),fs=require('fs'),path=require('path');
const M=require('../vendor/valorant-feel.js');
assert.strictEqual(M.C.airAcceleration,51);assert.strictEqual(M.C.airKeepSpeed,1);
const flat={ground:()=>0,blocked:()=>false},h=1/128;
function rev(){const P={x:0,y:0,z:0,vx:0,vz:0,vy:0};for(let i=0;i<128;i++)M.step(P,{x:1,z:0,speed:6.75},h,flat);M.step(P,{x:1,z:0,speed:6.75,jump:true},h,flat);
 let k=0;while(P.air&&P.vx>0&&k<128){M.step(P,{x:-1,z:0,speed:6.75},h,flat);k++;}return k/128;}
function turn(){const P={x:0,y:0,z:0,vx:0,vz:0,vy:0};for(let i=0;i<128;i++)M.step(P,{x:1,z:0,speed:6.75},h,flat);M.step(P,{x:1,z:0,speed:6.75,jump:true},h,flat);
 for(let k=0;k<6;k++)M.step(P,{x:0,z:1,speed:6.75},h,flat);return Math.hypot(P.vx,P.vz);}
const r51=rev(),s51=turn();
// the page's inline override, run against a fake window
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const src=html.match(/<script>(\/\* polish-aircontrol[\s\S]*?)<\/script>/)[1];
function apply(search){const C0={...M.C};const win={ValorantFeel:M,location:{search}};
 new Function('window','location','console',src)(win,win.location,{info(){}});const o=win.VS_AIR_OVERRIDE;return {o,restore(){Object.assign(M.C,C0);}};}
let r=apply('?airacc=20');assert.deepStrictEqual(r.o,{airacc:20});assert.strictEqual(M.C.airAcceleration,20);
const r20=rev();assert.ok(Math.abs(r20-6.75/20)<.02,'reverse at 20 m/s^2 in '+r20);r.restore();
r=apply('?airacc=abc&airturn=1');assert.strictEqual(r.o,undefined);assert.strictEqual(M.C.airAcceleration,51);r.restore();
r=apply('?airacc=9999');assert.strictEqual(M.C.airAcceleration,51);r.restore();
r=apply('?airturn=0');assert.strictEqual(M.C.airKeepSpeed,0);const sOff=turn();assert.ok(sOff<s51-1e-3,'airturn=0 bleeds speed in a turn ('+sOff.toFixed(3)+' < '+s51.toFixed(3)+')');r.restore();
assert.strictEqual(M.C.airKeepSpeed,1);assert.ok(Math.abs(rev()-r51)<1e-9);
console.log('air override ok: default reverse '+r51.toFixed(3)+' s, ?airacc=20 '+r20.toFixed(3)+' s, ?airturn=0 turn speed '+sOff.toFixed(2)+' vs '+s51.toFixed(2)+' m/s');
