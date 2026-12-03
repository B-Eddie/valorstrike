const VF=require(process.env.HOME+'/vs/vendor/valorant-feel.js');const K=require('/tmp/newkeys.json');
const world={ground:()=>0,blocked:()=>false,ceiling:null,ropes:null,leash:null};
const res={};const dt=1/60;
for(const air of [12,18,23.4,30,36,42,48,54,60,80,120]){
 VF.C.airAcceleration=air;
 const P={x:0,y:0,z:0,vx:0,vz:0,vy:0};const vx=[],vz=[],airf=[],yy=[];
 for(let i=0;i<K.dx.length;i++){
  const input={x:K.D[i]-K.A[i],z:K.S[i]-K.W[i],speed:6.75,jump:!!K.SP[i],duck:false};
  VF.step(P,input,dt,world);vx.push(P.vx||0);vz.push(P.vz||0);airf.push(P.air?1:0);yy.push(P.y||0);
 }
 res[air]={vx,vz,air:airf,y:yy};
}
require('fs').writeFileSync('/tmp/newsim.json',JSON.stringify(res));
console.log('sim ok');
