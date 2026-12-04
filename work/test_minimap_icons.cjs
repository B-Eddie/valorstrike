// Native minimap unit markers (user 2026-11-06 bug 3: "the minimap looks AI-generated" - the portrait bubbles with rings and
// pointers became plain team-coloured arrows; minimap lane 2026-12-03: back to VALORANT's radar portraits). Native maps (nmMinimap -> nmMmFace / nmMmCone / nmMmX):
//  1. every visible unit (you, living teammates, enemies only while spotted) is its agent portrait on a ring in its team colour:
//     you yellow (#f5d742), teammates teal (or the ally colour setting), enemies red (enemy colour setting);
//  2. the view cone points where the unit faces (your yaw; a bot / puppet's g.rotation.y, which faces +z);
//  3. no omniscience: an enemy out of everyone's view, or hidden by the server's fog of war (u.fog), is not drawn;
//  4. dead teammates (and you, when dead) leave an X where they died; no portrait;
//  5. drawing frame after frame creates no Images or canvases (test_frame_perf rule: no per-frame allocation);
//  7. the blockout minimap (Retake / maps while the native scene is not active) still draws agent portraits (nmIcon).
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),s=fs.readFileSync('work/native_maps_runtime.js','utf8'),html=fs.readFileSync('index.html','utf8');
const a=s.indexOf('function nmMapProjection('),b=s.indexOf('\n{const map=minimap',a);assert.ok(a>0&&b>a,'minimap block found');
let t=1000,paths=[],draws=[],color,blocked=()=>false,images=0,canvases=0;
const lastArc=()=>{for(let i=paths.length-1;i>=0;i--)if(paths[i].arcs.length)return paths[i];return null;};
const ctx={rect(){},setTransform(){},clip(){},transform(){},translate(){},rotate(){},scale(){},strokeText(){},clearRect(){paths=[];draws=[]},fillRect(){},beginPath(){paths.push({arcs:[],lines:[],alpha:ctx.globalAlpha})},closePath(){},
 arc(x,z,r,a0,a1){paths.at(-1)&&paths.at(-1).arcs.push({x,z,r,a0,a1})},fill(){const p=paths.at(-1);if(p&&!p.fill)p.fill=color},stroke(){const p=paths.at(-1);if(p)p.stroke=ctx.strokeStyle},
 moveTo(x,z){paths.at(-1)&&paths.at(-1).lines.push([x,z])},lineTo(x,z){paths.at(-1)&&paths.at(-1).lines.push([x,z])},fillText(){},save(){},restore(){},clip(){},
 drawImage(img,x,z,w,h){draws.push({art:img&&img.art,x:x+(w||0)/2,z:z+(h||0)/2,w,ring:(lastArc()||{}).fill,alpha:ctx.globalAlpha})},
 globalAlpha:1,set fillStyle(v){color=v},get fillStyle(){return color},strokeStyle:'',lineWidth:1,font:'',textAlign:''};
const V=class{constructor(x,y,z){Object.assign(this,{x,y,z})}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}};/* set: nmSpot reuses its eye / target points (combat lane) */
class Img{constructor(){images++;this.complete=false;this.naturalWidth=0;this._src='';}set src(v){this._src=v;if(c.loadOK(v)){this.complete=true;this.naturalWidth=256;}else if(c.loadFail(v)){this.complete=true;this.naturalWidth=0;}}get src(){return this._src;}}
const off=()=>{const cv={width:0,height:0,art:null};const x={save(){},restore(){},beginPath(){},arc(){},clip(){},fillRect(){},clearRect(){},fill(){},stroke(){},drawImage(img){cv.art=img.src;},set fillStyle(v){},globalAlpha:1};cv.getContext=()=>x;return cv;};
const AG=/^(jett|phoenix|sova|sage|reyna|raze|killjoy|omen|skye|chamber|breach|cypher)$/;
const c={Math,String,Number,performance:{now:()=>t+=200},running:true,player:{x:0,y:0,z:0,hp:100},mode:'five',FV:{atk:false,sp:{st:'carry'}},yaw:-Math.PI/2,XCALL:{},minimap:{},window:{devicePixelRatio:2}/* 160 px box -> 320 px backing (nmMmSize) */,J:{rvT:0,rv:[],pick:'Phoenix'},
 mmVis:new Set(),mmPrev:new Set(),mmLost:new Map(),camera:{fov:70.53,aspect:16/9},$(){return {classList:{toggle(){}}}},MM:{width:320,height:320,getBoundingClientRect:()=>({width:160})},mmx:ctx,allies:[],bots:[],
 los:(e,p)=>!blocked(e,p),pEye:()=>new V(c.player.x,1.5,c.player.z),THREE:{Vector3:V},Image:Img,document:{createElement(tag){assert.equal(tag,'canvas');canvases++;return off();}},
 hudPortrait(ag){const k=String(ag||'').toLowerCase();return AG.test(k)?'models/valorant/agents/portraits/'+k+'.png':'';},xAg:u=>u.agent,loadOK:v=>!/sage/.test(v),loadFail:v=>/sage/.test(v)};
vm.createContext(c);vm.runInContext(s.slice(a,b)+';globalThis.draw=nmMinimap;',c);
const C={bounds:{x1:-60,x2:60,z1:-60,z2:60},image:{complete:false},meta:{sites:{}}};
const unit=(agent,x,z,ry,alive=true)=>({agent,alive,g:{position:{x,y:0,z},rotation:{y:ry}}});
const frame=()=>{t+=1000;c.draw(C);};
const P2=(x,z)=>{const m=c.draw.P(x,z);return [m[0],m[1]];}; // the radar's own projection (centred on you, zoomed)
const art=(ag)=>'models/valorant/agents/portraits/'+ag+'.png';
const faces=(col)=>draws.filter(d=>d.ring===col);
const faceAt=(x,z,col)=>{const m=P2(x,z);return faces(col).find(d=>Math.hypot(d.x-m[0],d.z-m[1])<1e-6);};
// view cone: a filled wedge (moveTo the unit, one arc); its middle angle is the facing
const coneAt=(x,z)=>{const m=P2(x,z);return paths.find(p=>p.arcs.length===1&&p.lines.length===1&&p.fill&&Math.hypot(p.lines[0][0]-m[0],p.lines[0][1]-m[1])<1e-6);};
const dirOf=(p)=>{const q=p.arcs[0],m=(q.a0+q.a1)/2;return Math.atan2(Math.sin(m),Math.cos(m));};
// --- 1. portraits on team rings: you, a teammate, a spotted enemy ---
const mate=unit('Sova',-10,0,Math.PI/2),front=unit('Jett',20,0,-Math.PI/2),behind=unit('Reyna',-30,0,0);
c.allies=[mate];c.bots=[front,behind];frame();frame();
assert.equal(faces('#f5d742').length,1,'you: one portrait on a yellow ring');assert.ok(faceAt(0,0,'#f5d742'),'your portrait on your position');assert.equal(faceAt(0,0,'#f5d742').art,art(String(c.J.pick||'Jett').toLowerCase()),'your own agent');
assert.equal(faces('#5fe4df').length,1,'teammate portrait');assert.ok(faceAt(-10,0,'#5fe4df'),'teammate portrait on its position');assert.equal(faceAt(-10,0,'#5fe4df').art,art('sova'));
assert.equal(faces('#ff4655').length,1,'spotted enemy portrait');assert.ok(faceAt(20,0,'#ff4655'),'enemy portrait on its position');
// --- 3. no omniscience ---
assert.ok(!faceAt(-30,0,'#ff4655'),'enemy behind everyone in the open: not drawn');
front.fog=true;frame();assert.equal(faces('#ff4655').length,0,'enemy hidden by the server fog of war: not drawn');front.fog=false;
// colour settings: ally / enemy colour options
c.XAC={on:true,hex:'#3d8bff'};c.XEC={hex:'#c34dff'};frame();assert.ok(faceAt(-10,0,'#3d8bff'),'ally colour setting');assert.ok(faceAt(20,0,'#c34dff'),'enemy colour setting');delete c.XAC;delete c.XEC;frame();
// --- 2. facing: the view cones point along the facing ---
assert.ok(Math.abs(dirOf(coneAt(-10,0)))<1e-6,'teammate rotation.y = pi/2 faces +x on the map');
assert.ok(Math.abs(dirOf(coneAt(0,0)))<1e-6,'yaw -pi/2 looks toward +x');
c.yaw=Math.PI;frame();assert.ok(Math.abs(dirOf(coneAt(0,0))-Math.PI/2)<1e-6,'yaw pi looks toward +z (down the map)');c.yaw=-Math.PI/2;frame();
// --- 5. no Images / canvases per frame ---
const i0=images,c0=canvases;for(let i=0;i<40;i++)frame();assert.equal(images,i0,'no new Image per frame');assert.equal(canvases,c0,'no new canvas per frame');
// --- 4. dead: X where they died, no portrait ---
const xAt=(x,z)=>{const m=P2(x,z);return paths.filter(p=>p.stroke&&!p.arcs.length&&p.lines.length===4&&!p.fill&&p.lines.every(([px,pz])=>Math.hypot(px-m[0],pz-m[1])<20));};
mate.alive=false;frame();assert.ok(!faceAt(-10,0,'#5fe4df'),'dead teammate: no portrait');assert.equal(xAt(-10,0).length,1,'dead teammate: X at the death spot');mate.alive=true;
c.player.hp=0;frame();assert.equal(faces('#f5d742').length,0,'dead: no own portrait');assert.equal(xAt(0,0).length,1,'dead: X where you died');c.player.hp=100;
front.alive=false;frame();assert.equal(faces('#ff4655').length,0,'dead enemy not drawn');front.alive=true;
// --- 7. blockout minimap (mmDyn in index.html): same icons ---
{const la=html.indexOf('function mmDyn('),lb=html.indexOf('\nfunction mmSmk(',la);assert.ok(la>0&&lb>la,'legacy mmDyn found');
 paths=[];draws=[];const k={Math,String,performance:{now:()=>t},mode:'retake',spike:{visible:false,position:{}},FV:{sp:{}},mmx:ctx,allies:[unit('Omen',5,5,0)],bots:[unit('Raze',10,0,0),unit('Skye',-20,0,0)],mmVis:null,mmLost:new Map(),
  XEC:{hex:'#ff4655'},XAC:{on:false,hex:'#3fe8ff'},xAg:u=>u.agent,mmAgC:()=>'#888',mmSmk(){},player:{x:0,z:0,hp:100},yaw:0,J:{pick:'Killjoy'},window:{},
  nmIcon:(...q)=>c.nmIcon(...q)};k.mmVis=new Set([k.bots[0]]);c.mmx=ctx;
 vm.createContext(k);vm.runInContext(html.slice(la,lb)+';globalThis.dyn=mmDyn;',k);const X=x=>x*2+160;k.dyn(X,X,2);
 const at=(ag)=>draws.filter(d=>d.art==='models/valorant/agents/portraits/'+ag+'.png');
 assert.equal(at('omen').length,1,'blockout: teammate portrait');assert.equal(at('omen')[0].ring,'#5fe4df','blockout: teal teammate ring');
 assert.equal(at('raze').length,1,'blockout: spotted enemy portrait');assert.equal(at('raze')[0].ring,'#ff4655');assert.equal(at('skye').length,0,'blockout: unspotted enemy hidden');
 assert.equal(at('killjoy').length,1,'blockout: your portrait');assert.equal(at('killjoy')[0].ring,'#ffffff');}
console.log('Minimap markers: native radar draws agent portraits on team rings (you yellow, teammates teal / ally colour, spotted enemies red / enemy colour) with view cones along the facing; unspotted and fogged enemies hidden; X for the dead; no per-frame Image / canvas; blockout minimap keeps agent portraits');
