// Whole-map minimap (VALORANT's default, Jeff 2026-12-04): with "Keep player centered" off (vs.minictr, the default) the
// minimap shows the WHOLE map as a fixed view: every map's bounds (nav bounds + the opaque area of Riot's minimap.png)
// fit inside the frame (the canvas below the callout band) with the aspect kept, the view never moves or turns with you,
// your icon moves across it with your world position, attackers' spawn sits at the bottom on every map, and while you are
// dead the teammate you spectate is marked. The radar (centred, optional Rotate) stays behind the setting. Draw rate: the
// minimap still redraws at most every 80 ms in either mode.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),s=fs.readFileSync('work/native_maps_runtime.js','utf8'),html=fs.readFileSync('index.html','utf8'),a=s.indexOf('function nmMapProjection('),b=s.indexOf('\n{const map=minimap',a);
let T=null,arcs=[],clears=0,ss='';
const ctx=new Proxy({setTransform(...m){if(!(m[0]===1&&m[1]===0&&m[2]===0&&m[3]===1))T=m;},clearRect(){clears++;arcs=[];},arc(x,y,r){arcs.push({x,y,r,stroke:''});},beginPath(){arcs.push(null);},stroke(){const l=arcs.at(-1);if(l&&!l.stroke)l.stroke=ss;},set strokeStyle(v){ss=v;},get strokeStyle(){return ss;}},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true;}});
let now=0;const k={Math,Object,Number,performance:{now:()=>now+=1000},running:true,player:{x:0,y:0,z:0,hp:100},mode:'five',FV:{},yaw:.7,XCALL:{},minimap:{},window:{},J:{rvT:0},mmVis:new Set(),mmPrev:new Set(),mmLost:new Map(),$(){return {classList:{toggle(){}}}},MM:{width:320,height:320,getBoundingClientRect:()=>({width:160})},mmx:ctx,allies:[],bots:[],los:()=>true,pEye:()=>({x:0,y:1.5,z:0}),THREE:{Vector3:class{constructor(x,y,z){Object.assign(this,{x,y,z})}set(x,y,z){Object.assign(this,{x,y,z});return this;}}},XOB:{mr:true,vx:0,vz:0,vy:0},document:{createElement:()=>({getContext:()=>ctx})}};
vm.createContext(k);vm.runInContext(s.slice(a,b)+';globalThis.draw=nmMinimap;',k);const NV=()=>vm.runInContext('NM_MV',k);
// a stand-in for the opaque box of minimap.png (uv pixels): a little wider than the nav nodes' box on some sides
const uvOf=(m,X,Z)=>{const t=m.transform,p=m.apiProjection,ca=Math.cos(t.angle),sa=Math.sin(t.angle),x=ca*X-sa*Z,z=sa*X+ca*Z;return [((x+t.cx)*p.xMultiplier*100+p.xScalarToAdd)*1024,(-(z+t.cz)*p.yMultiplier*100+p.yScalarToAdd)*1024];};
let n=0;const W=320,H=320;
for(const name of ['ascent','bind','breeze','haven','lotus','split']){const m=JSON.parse(fs.readFileSync('models/valorant/maps/'+name+'/map.json')),nv=JSON.parse(fs.readFileSync('models/valorant/maps/'+name+'/navigation.json')),xs=nv.nodes.map(p=>p[0]),zs=nv.nodes.map(p=>p[2]);
 const bd={x1:Math.min(...xs),x2:Math.max(...xs),z1:Math.min(...zs),z2:Math.max(...zs)};
 for(const art of [false,true]){
  const C={bounds:bd,nav:nv,image:art?{complete:true,naturalWidth:1024}:null,meta:m};if(art){const cs=nv.nodes.map(q=>uvOf(m,q[0],q[2])),us=cs.map(c=>c[0]),vs=cs.map(c=>c[1]);C.mmBox=[Math.min(...us)-40,Math.min(...vs)-10,Math.max(...us)+5,Math.max(...vs)+25];C.mmArt={};}
  delete k.XOB.mc;Object.assign(k.player,{x:m.attacker[0],z:m.attacker[2],hp:100});k.yaw=.7;k.XOB.vy=.7;T=null;k.draw(C);const V=NV(),F=V.F||[0,0,0,0,0,0];
  assert.equal(V.whole,true,name+': whole map is the default (no vs.minictr key)');
  // the frame: below the callout band, inside the canvas
  const fr=V.fr;assert.ok(fr&&fr[0]>=0&&fr[2]<=W&&fr[3]<=H&&fr[1]>0,name+' frame '+fr);
  const inF=(p,l)=>assert.ok(p[0]>=fr[0]-.01&&p[0]<=fr[2]+.01&&p[1]>=fr[1]-.01&&p[1]<=fr[3]+.01,`${name} art=${art}: ${l} (${p[0].toFixed(1)}, ${p[1].toFixed(1)}) outside frame ${fr.map(v=>v.toFixed(1))}`);
  const pts=[];for(const nd of nv.nodes){const q=k.draw.P(nd[0],nd[2]).slice();inF(q,'nav node');pts.push(q);}
  if(art){assert.ok(T,name+' art drawn');const M=vm.runInContext('nmMinimap.F',k);for(const [u,v] of [[C.mmBox[0],C.mmBox[1]],[C.mmBox[2],C.mmBox[1]],[C.mmBox[0],C.mmBox[3]],[C.mmBox[2],C.mmBox[3]]]){const q=[M[0]*u+M[2]*v+M[4],M[1]*u+M[3]*v+M[5]];inF(q,'art box corner');pts.push(q);}}
  // fills the frame: the content's extent touches the frame on one axis (aspect kept, so only one axis is tight)
  const ex=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))];
  const tw=Math.abs((ex[2]-ex[0])-(fr[2]-fr[0]))<1.5,th=Math.abs((ex[3]-ex[1])-(fr[3]-fr[1]))<1.5;if(!art)assert.ok(tw||th,`${name}: nav bounds (walkable nodes) fill the frame on one axis (${(ex[2]-ex[0]).toFixed(1)}x${(ex[3]-ex[1]).toFixed(1)} in ${(fr[2]-fr[0]).toFixed(1)}x${(fr[3]-fr[1]).toFixed(1)})`);
  // aspect kept: world -> canvas is a similarity (equal scale on both axes, no shear)
  const p0=k.draw.P(0,0).slice(),px=k.draw.P(10,0).slice(),pz=k.draw.P(0,10).slice(),lx=Math.hypot(px[0]-p0[0],px[1]-p0[1]),lz=Math.hypot(pz[0]-p0[0],pz[1]-p0[1]),dot=(px[0]-p0[0])*(pz[0]-p0[0])+(px[1]-p0[1])*(pz[1]-p0[1]);
  assert.ok(Math.abs(lx-lz)<1e-6*lx&&Math.abs(dot)<1e-6*lx*lx,name+' aspect kept');
  // fixed: moving / turning yourself moves nothing but your icon; your icon follows your world position
  const sa=k.draw.P(m.sites.A[0],m.sites.A[2]).slice(),me=k.draw.P(k.player.x,k.player.z).slice();
  Object.assign(k.player,{x:m.defender[0],z:m.defender[2]});k.yaw=-2.1;k.XOB.vy=-2.1;k.XOB.vx=99;k.draw(C);
  const sa2=k.draw.P(m.sites.A[0],m.sites.A[2]).slice(),me2=k.draw.P(k.player.x,k.player.z).slice();assert.ok(Math.hypot(sa2[0]-sa[0],sa2[1]-sa[1])<1e-9,name+' map does not move or rotate with you');
  const sc=lx/10,dw=Math.hypot(m.defender[0]-m.attacker[0],m.defender[2]-m.attacker[2]);assert.ok(Math.abs(Math.hypot(me2[0]-me[0],me2[1]-me[1])-dw*sc)<1e-6,name+' your icon moves by the world distance x scale');
  assert.ok(Math.hypot(me2[0]-V.cx,me2[1]-V.cy)>5||Math.hypot(me[0]-V.cx,me[1]-V.cy)>5,name+' not player-centred');
  // orientation: attackers' spawn at the bottom
  const at=k.draw.P(m.attacker[0],m.attacker[2]).slice(),df=k.draw.P(m.defender[0],m.defender[2]).slice();assert.ok(at[1]-df[1]>Math.abs(at[0]-df[0]),`${name}: attacker spawn below defender spawn (atk ${at.map(v=>v.toFixed(0))}, def ${df.map(v=>v.toFixed(0))})`);
  n++;}
 // dead: the spectated teammate is marked (a white ring around their icon)
 {const C={bounds:bd,image:null,meta:m},al={alive:true,ag:'Sage',g:{position:{x:m.sites.B[0],y:0,z:m.sites.B[2]},rotation:{y:0}}};k.allies=[al];k.player.hp=0;k.XOB.fpU=al;k.draw(C);const q=k.draw.P(al.g.position.x,al.g.position.z);
  assert.ok(arcs.some(r=>r&&Math.hypot(r.x-q[0],r.y-q[1])<1e-6&&/^#fff|255, ?255, ?255/.test(r.stroke)),name+' dead: spectated teammate marked at their position');k.allies=[];k.XOB.fpU=null;k.player.hp=100;n++;}
 // the radar stays behind the setting: centred on you
 {const C={bounds:bd,image:null,meta:m};k.XOB.mc=true;Object.assign(k.player,{x:m.sites.B[0],z:m.sites.B[2]});k.draw(C);const V=NV(),q=k.draw.P(k.player.x,k.player.z);assert.equal(V.whole,false);assert.ok(Math.hypot(q[0]-V.cx,q[1]-V.cy)<.01,name+' radar centred with Keep player centered on');delete k.XOB.mc;n++;}}
// draw rate: no more often than before (the 80 ms throttle) in both modes, at 60 fps for 2 s
for(const mc of [false,true]){const m=JSON.parse(fs.readFileSync('models/valorant/maps/bind/map.json')),C={bounds:{x1:-60,x2:60,z1:-80,z2:80},image:null,meta:m};k.XOB.mc=mc;let t=5e6;k.performance.now=()=>t;vm.runInContext('nmMinimap.last=0',k);clears=0;for(let i=0;i<120;i++){t+=1000/60;k.draw(C);}assert.ok(clears<=25,'draws in 2 s at 60 fps (mc='+mc+'): '+clears);console.log('minimap draws in 2 s at 60 fps, centered='+mc+': '+clears);}
// the setting: "Keep player centered" in General, off by default, stored as vs.minictr
assert.ok(/id="xMiniCtr"[^>]*role="switch"(?![^>]*checked)/.test(html),'Keep player centered switch, unchecked by default');
const la=html.indexOf('function xMiniCtrLoad('),lb=html.indexOf('\n',la);assert.ok(la>0,'xMiniCtrLoad');{const st={},c2={XOB:{},xAAMem:{},localStorage:{getItem:k=>k in st?st[k]:null},$:()=>null};vm.createContext(c2);vm.runInContext(html.slice(la,lb),c2);assert.equal(vm.runInContext('xMiniCtrLoad()',c2),false,'default off (whole map)');st['vs.minictr']='1';assert.equal(vm.runInContext('xMiniCtrLoad()',c2),true,'stored on');}
console.log('Whole-map minimap: bounds inside the frame (aspect kept), fixed (no follow / rotate), your icon follows your world position, attackers at the bottom, spectated teammate marked, radar behind Keep player centered, on all six maps ('+n+' cases)');
