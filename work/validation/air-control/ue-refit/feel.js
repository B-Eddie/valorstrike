const w={ground:()=>0,blocked:()=>false};
function m(file,a){const VF=require(file);VF.C.airAcceleration=a;const hz=128,h=1/hz;
 const run=(speed,k0,k1)=>{const P={x:0,y:0,z:0,vx:0,vz:0,vy:0};for(let i=0;i<hz;i++)VF.step(P,{x:k0[0],z:k0[1],speed},h,w);VF.step(P,{x:k0[0],z:k0[1],speed,jump:true},h,w);return P;};
 // 45 deg redirect, rifle 5.4: running +x, press +z only
 let P=run(5.4,[1,0]),k=0;while(P.air&&Math.atan2(Math.abs(P.vz),Math.abs(P.vx))<Math.PI/4&&k<hz){VF.step(P,{x:0,z:1,speed:5.4},h,w);k++;}const r45=k/hz;
 // reversal knife: +x running, press -x, time to vx<=0 ; and speed at 90deg
 P=run(6.75,[1,0]);k=0;while(P.air&&P.vx>0&&k<hz){VF.step(P,{x:-1,z:0,speed:6.75},h,w);k++;}const rev=P.vx<=0?k/hz:null;
 // lateral drift in a standing jump holding D (from 0)
 P={x:0,y:0,z:0,vx:0,vz:0,vy:0};VF.step(P,{x:0,z:0,speed:6.75,jump:true},h,w);let x0=P.x;k=0;while(P.air&&k<hz*2){VF.step(P,{x:1,z:0,speed:6.75},h,w);k++;}const drift=P.x-x0;
 // jump-peek: run +x knife, jump, hold -x: net forward travel before return
 P=run(6.75,[1,0]);x0=P.x;let mx=0;k=0;while(P.air&&k<hz*2){VF.step(P,{x:-1,z:0,speed:6.75},h,w);mx=Math.max(mx,P.x-x0);k++;}
 return {r45:r45.toFixed(3),rev:rev==null?'>air':rev.toFixed(3),drift:drift.toFixed(2),peekOut:mx.toFixed(2),landV:P.vx.toFixed(2)};}
for(const [f,a] of [['./vf_keep.js',51],['./vf_keep.js',36],['./vf_keep.js',30],['./vf_keep.js',23.4375],['./vf_keep.js',18],['./vf_keep.js',12],['./vf_approach.js',36],['./vf_approach.js',30],['./vf_approach.js',23.4375]])
 console.log(f.slice(5,-3).padEnd(9),String(a).padEnd(8),JSON.stringify(m(f,a)));
