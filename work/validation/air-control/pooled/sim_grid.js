const VF=require('./vf.js');const K=require('./keys.json');
const world={ground:()=>0,blocked:()=>false,ceiling:null,ropes:null,leash:null};
const res={};const airs=[];for(let a=12;a<=120;a+=4)airs.push(a);airs.push(23.4);
for(const air of airs){VF.C.airAcceleration=air;
 const P={x:0,y:0,z:0,vx:0,vz:0,vy:0};const vx=[],vz=[];
 for(let i=0;i<K.dx.length;i++){const input={x:K.D[i]-K.A[i],z:K.S[i]-K.W[i],speed:6.75,jump:!!K.SP[i],duck:false};
  VF.step(P,input,0.02,world);vx.push(P.vx||0);vz.push(P.vz||0);}
 res[air]={vx,vz};}
require('fs').writeFileSync('sim.json',JSON.stringify(res));
