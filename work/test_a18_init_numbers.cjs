// Initiator numbers vs wiki.playvalorant.com (offline A18C table + the nullcmd/boom wiring)
const fs=require('fs');let bad=0;
for(const f of ['index.html','work/agents18_runtime.js']){const s=fs.readFileSync(__dirname+'/../'+f,'utf8');
 const need=[['nullcmd: { life: 12, pulse: 3, r: 42.5, supp: 4 }','NULL/cmd 42.5 m, 4 s'],['b.supp = C.nullcmd.supp','NULL/cmd pulse suppresses 4 s, not ZERO/point 8 s'],['haunt: { r: 30,','Haunt 30 m'],['seize: { r: 6.58,','Seize 6.58 m'],['boom: 150, boomOut: 75','Mosh Pit 150 inner / 75 outer'],['ro: 6.2','Mosh outer radius 6.2'],['wing: { life: 5, speed: 6.3','Wingman 6.3 m/s'],['sd: { r: 5.25, inner: 1.25','Special Delivery 1.25/5.25 m'],['dd <= C.sd.inner','SD falloff uses inner']];
 for(const [a,n] of need)if(!s.includes(a)){bad++;console.log('FAIL',f,n)}}
console.log(bad?'FAILED':'ok');process.exit(bad?1:0);
