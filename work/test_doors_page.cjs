// Interactive doors, page half (work/doors_runtime.js = the INTERACTIVE DOORS block of index.html): the block builds
// the map panels and door state, blocks movement / shots when closed and passes both when open, carries the rows in host
// snapshots, applies snapshot rows on a client, and turns USE into a host-side toggle. No browser: a VM context with
// the three.js object calls the block touches.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');const a='// ---- INTERACTIVE DOORS ----',b='// ---- END INTERACTIVE DOORS ----';
const block=html.slice(html.indexOf(a),html.indexOf(b)+b.length);
class G{constructor(){this.children=[];this.parent=null;this.position={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}};this.rotation={x:0,y:0,z:0};this.visible=true;}add(...c){for(const x of c){x.parent=this;this.children.push(x);}}remove(c){this.children=this.children.filter(x=>x!==c);c.parent=null;}traverse(f){f(this);for(const c of this.children)c.traverse(f);}dispose(){}}
const ctx={console,Math,performance:{now:()=>1000},setInterval:()=>0,addEventListener:(t,f)=>{ctx.key=f;},THREE:{Group:G,Mesh:G,BoxGeometry:G,MeshLambertMaterial:G}};
ctx.window=ctx;ctx.globalThis=ctx;
ctx.nmBlocked=()=>false;ctx.xSbShotD=()=>100;ctx.shoot=()=>{};ctx.mpSend=(c,m)=>{ctx.sent=m;};ctx.mpCliSnap=()=>{};ctx.mpHost5=()=>false;ctx.fSpawn=()=>{};
ctx.NM={current:{key:'ascent',M:{g:new G()}}};ctx.mode='five';ctx.FV={map:'ascent'};ctx.running=false;ctx.MP={on:false,role:null};ctx.player={x:35.2,y:9.07,z:-18.5,hp:100};ctx.allies=[];ctx.bots=[];ctx.rw='Vandal';ctx.paused=false;
vm.createContext(ctx);vm.runInContext(block,ctx);
ctx.xDoorTick();
assert(ctx.XDOOR.st&&ctx.XDOOR.st.length===2,'door state built');
ctx.mpSend(null,{t:'s'});assert(Array.isArray(ctx.sent.dr)&&ctx.sent.dr.length===2,'snapshot rows attached');
const X=ctx.XDoors,st=ctx.XDOOR.st,A='ascent-a-tree';
X.setOpen('ascent',st,A,false);
assert(ctx.nmBlocked(ctx.NM.current,X.door('ascent',A).x,-18.5,.45,9.97,1.8),'closed door blocks');
assert(ctx.xSbShotD({x:35.2,y:10,z:-18.5},{x:-1,y:0,z:0},100)<5,'closed door stops shots');
X.setOpen('ascent',st,A,true);
assert(!ctx.nmBlocked(ctx.NM.current,X.door('ascent',A).x,-18.5,.45,9.97,1.8),'open door passes');
assert(ctx.xSbShotD({x:35.2,y:10,z:-18.5},{x:-1,y:0,z:0},100)===100,'open door passes shots');
ctx.mpCliSnap({dr:[[A,0,0]]});assert(ctx.XDOOR.st[1].o===0,'snapshot applied');
ctx.MP={on:true,role:'host'};ctx.mpHost5({}, {x:35.2,y:9.07,z:-18.5}, {t:'door',id:A});assert(ctx.XDOOR.st[1].tgt===0,'host USE toggles');
console.log('doors page wiring OK');
