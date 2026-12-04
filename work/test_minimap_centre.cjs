// The radar is centred on you: while you are alive your own marker sits exactly at the circle's centre, whatever the
// camera is doing (screen shake, a Trailblazer / Skye dog / drone chase camera put XOB.vx / vz elsewhere), with Rotate
// minimap on or off; while you are dead it centres on the teammate you spectate (XOB.vx / vz is their eye).
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),s=fs.readFileSync('work/native_maps_runtime.js','utf8'),a=s.indexOf('function nmMapProjection('),b=s.indexOf('\n{const map=minimap',a);
const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>{}});let now=0;
const k={Math,Object,Number,performance:{now:()=>now+=1000},running:true,player:{x:0,y:0,z:0,hp:100},mode:'five',FV:{},yaw:.7,XCALL:{},minimap:{},window:{},J:{rvT:0},mmVis:new Set(),mmPrev:new Set(),mmLost:new Map(),$(){return {classList:{toggle(){}}}},MM:{width:320,height:320,getBoundingClientRect:()=>({width:160})},mmx:ctx,allies:[],bots:[],los:()=>true,pEye:()=>({x:0,y:1.5,z:0}),THREE:{Vector3:class{constructor(x,y,z){Object.assign(this,{x,y,z})}}},XOB:{mr:true,mc:true,vx:0,vz:0,vy:0}};
vm.createContext(k);vm.runInContext(s.slice(a,b)+';globalThis.draw=nmMinimap;',k);let n=0;
for(const name of ['ascent','bind','haven','split','lotus','breeze']){const m=JSON.parse(fs.readFileSync('models/valorant/maps/'+name+'/map.json')),nv=JSON.parse(fs.readFileSync('models/valorant/maps/'+name+'/navigation.json')),xs=nv.nodes.map(p=>p[0]),zs=nv.nodes.map(p=>p[2]);
 const C={bounds:{x1:Math.min(...xs),x2:Math.max(...xs),z1:Math.min(...zs),z2:Math.max(...zs)},image:null,meta:m};
 for(const [px,pz] of [[m.attacker[0],m.attacker[2]],[m.defender[0],m.defender[2]],[m.sites.B[0],m.sites.B[2]],[0,0]])for(const mr of [true,false])for(const off of [[0,0],[.04,-.03],[23,-17]]){
  // alive: the camera (XOB.vx / vz) may be off the body; the radar still centres on you
  Object.assign(k.player,{x:px,z:pz,hp:100});Object.assign(k.XOB,{mr,mc:true,vx:px+off[0],vz:pz+off[1],vy:.7});k.draw(C);const V=k.NM_MV??vm.runInContext('NM_MV',k),q=k.draw.P(px,pz);
  assert.ok(Math.hypot(q[0]-V.cx,q[1]-V.cy)<.01,`${name} alive mr=${mr} cam off ${off}: you at (${q[0].toFixed(1)}, ${q[1].toFixed(1)}), centre (${V.cx}, ${V.cy})`);n++;
  // dead and spectating: the centre follows the spectated eye (rotate on) so the teammate you watch is in the middle
  if(mr&&off[0]){k.player.hp=0;k.draw(C);const t=k.draw.P(px+off[0],pz+off[1]);assert.ok(Math.hypot(t[0]-V.cx,t[1]-V.cy)<.01,`${name} dead: spectated eye at centre`);n++;}}}
// fixed world radius: the ring is NM_MM.rm metres from the centre on every map (zoom derived from the nav bounds the game
// projects with), about VALORANT's radar coverage (Jeff's reference: the whole map nearly fills the circle)
{const R=vm.runInContext('NM_MM.rm',k);assert.ok(R>=60&&R<=80,'radar radius '+R+' m');const out=[];
 for(const name of ['ascent','bind','haven','split','lotus','breeze']){const nv=JSON.parse(fs.readFileSync('models/valorant/maps/'+name+'/navigation.json')),m=JSON.parse(fs.readFileSync('models/valorant/maps/'+name+'/map.json')),xs=nv.nodes.map(p=>p[0]),zs=nv.nodes.map(p=>p[2]);
  const C={bounds:{x1:Math.min(...xs),x2:Math.max(...xs),z1:Math.min(...zs),z2:Math.max(...zs)},image:null,meta:m};Object.assign(k.player,{x:0,z:0,hp:100});k.XOB.mr=false;k.draw(C);
  const V=vm.runInContext('NM_MV',k),e=k.draw.P(R,0),w=Math.hypot(e[0]-V.cx,e[1]-V.cy);assert.ok(Math.abs(w-V.R)<.01,name+': '+R+' m east of you lands on the ring ('+w.toFixed(2)+' px vs R '+V.R+')');out.push(name);}
 console.log('Radar radius '+R+' m on '+out.join(', '));}
console.log('Radar centring: you sit at the circle centre while alive (camera shake / chase cameras / Rotate on or off) and the spectated eye while dead, on all six maps ('+n+' cases)');
