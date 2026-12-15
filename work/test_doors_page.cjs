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
ctx.NM={current:{key:'ascent',M:{g:new G()}}};ctx.mode='five';ctx.FV={map:'ascent'};ctx.running=false;ctx.MP={on:false,role:null};ctx.player={x:35.17,y:9.05,z:-18.69,hp:100};ctx.allies=[];ctx.bots=[];ctx.rw='Vandal';ctx.paused=false;
ctx.WEAP={Vandal:{body:40}};ctx.wName=()=>'Vandal';
vm.createContext(ctx);vm.runInContext(block,ctx);
assert.equal(ctx.XDOOR.hooks,7,'all seven game-scope hooks installed by rebinding the names');
ctx.xDoorTick();
assert(ctx.XDOOR.st&&ctx.XDOOR.st.length===5,'door state built (2 shutters + 3 destructible panels)');
ctx.mpSend(null,{t:'s'});assert(Array.isArray(ctx.sent.dr)&&ctx.sent.dr.length===5,'snapshot rows attached');
const X=ctx.XDoors,st=ctx.XDOOR.st,A='ascent-a-tree',d=X.door('ascent',A),F=X.frame(d);
// mesh placement: the frame turns local x onto the door's width axis (three.js: local x -> (cos t, 0, -sin t))
{const m=ctx.XDOOR.meshes[1],t=m.frame.rotation.y;assert(Math.abs(Math.cos(t)-F.ux)<1e-9&&Math.abs(-Math.sin(t)-F.uz)<1e-9,'panel along the yaw');assert.deepEqual([m.frame.position.x,m.frame.position.y,m.frame.position.z],[d.x,d.y,d.z],'panel at the door');}
X.setOpen('ascent',st,A,false);
assert(ctx.nmBlocked(ctx.NM.current,d.x,d.z,.45,d.y,1.8),'closed door blocks');
const o={x:d.x-F.vx*3,y:d.y+1,z:d.z-F.vz*3},dir={x:F.vx,y:0,z:F.vz};
assert(ctx.xSbShotD(o,dir,100)<3.5,'closed door stops shots');
ctx.shoot();ctx.xSbShotD(o,dir,100);assert.equal(st[1].hp,500-80,'each trigger pull (the first check + this one) takes the gun body damage once');ctx.xSbShotD(o,dir,100);assert.equal(st[1].hp,420,'once per pull');
X.setOpen('ascent',st,A,true);
assert(!ctx.nmBlocked(ctx.NM.current,d.x,d.z,.45,d.y,1.8),'open door passes');
assert(ctx.xSbShotD(o,dir,100)===100,'open door passes shots');
ctx.mpCliSnap({dr:[[A,0,500]]});assert(ctx.XDOOR.st[1].o===0,'snapshot applied');
X.setOpen('ascent',st,A,true);ctx.MP={on:true,role:'host'};ctx.mpHost5({}, {x:d.x,y:d.y,z:d.z}, {t:'door',id:A});assert(ctx.XDOOR.st[1].tgt===0,'host USE toggles');
console.log('doors page wiring OK');
