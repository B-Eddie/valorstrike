const K=require('./keys.json');const world={ground:()=>0,blocked:()=>false,ceiling:null,ropes:null,leash:null};
const out={};
function run(VF){const P={x:0,y:0,z:0,vx:0,vz:0,vy:0};const vx=[],vz=[];
 for(let i=0;i<K.dx.length;i++){const input={x:K.D[i]-K.A[i],z:K.S[i]-K.W[i],speed:6.75,jump:!!K.SP[i],duck:false};VF.step(P,input,0.02,world);vx.push(P.vx||0);vz.push(P.vz||0);}return {vx,vz};}
const grid=[];for(let a=6;a<=120;a+=2)grid.push(a);grid.push(23.4375);
for(const m of ['keep','approach']){const VF=require('./vf_'+m+'.js');for(const a of grid){VF.C.airAcceleration=a;out[m+':'+a]=run(VF);}}
{const VF=require('./vf_ue.js');VF.C.ueMaxAccel=6.75/.288;for(const ac of [0.05,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1.0]){VF.C.ueAirControl=ac;out['ue:'+ac]=run(VF);}
 // AirControl>1 with MaxAccel raised (Riot could set MaxAcceleration above ground ramp): equivalent to unclamped
 for(const ac of [1.5,2.0,2.18,2.5,3.0]){VF.C.ueAirControl=ac;VF.C.ueMaxAccel=6.75/.288*ac;const r=run(VF);VF.C.ueMaxAccel=6.75/.288;out['ueX:'+ac]=r;}}
require('fs').writeFileSync('sim.json',JSON.stringify(out));console.log(Object.keys(out).length);
