// ---- INTERACTIVE DOORS (native maps) ----
// Client half of vendor/doors.cjs: builds a panel for every door of the loaded native map inside that map's group,
// mirrors the host / server state, animates auto + operated doors, blocks movement through nmBlocked and shots through
// xSbShotD, and turns USE (F) near an operated door into a toggle on the host / server. Offline / host: the local tick
// drives the state (bots press switches / break doors through XDoors.assist); online client: the snapshot's `dr` rows do.
// Door meshes are rewritten only while a door moves (the panel pose uses the same offsets as XDoors.box: rotate turns
// the mesh about its centre, toggle rises by d.h, auto slides by d.w + T/2), the tick uses reused scratch arrays (no
// per-frame allocation), open / close play one-shot audio cues (no looping source, no lights, no shadows, no new shaders).
// This block runs inside the game scope: nmBlocked, xSbShotD, shoot, mpSend, mpCliSnap, mpHost5 and fSpawn are that
// scope's function bindings, so the hooks reassign the bindings themselves (window.nmBlocked = ... was never called).
(function(){
 const XD={key:'',group:null,st:null,meshes:[],last:0,shotHit:false,hooks:0,units:[],bots:[],warm:0};
 window.XDOOR=XD;
 function auth(){try{return !(typeof MP!=='undefined'&&MP&&MP.on&&MP.role==='client');}catch(e){return true;}}
 function active(){try{return typeof NM!=='undefined'&&NM.current&&mode==='five'&&FV&&FV.map===NM.current.key?NM.current:null;}catch(e){return null;}}
 function dispose(){
  if(XD.group){try{XD.group.parent&&XD.group.parent.remove(XD.group);XD.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}catch(e){}}
  XD.group=null;XD.meshes=[];XD.st=null;if(XD.units)XD.units.length=0;if(XD.bots)XD.bots.length=0;
 }
 function doorSnd(m,dir){
  try{const A=window.xGameAudio;if(!A||!A.play)return;const k=(dir>0?'scifi/doorOpen_':'scifi/doorClose_')+(m.idx%3<10?'00':'0')+(m.idx%3);const d=m.d;
   A.play(k,'ui',{position:{x:d.x,y:d.y+d.h/2,z:d.z},gain:dir>0?.6:.5});}catch(e){}
 }
 function ensure(C){
  if(!C)return null;const X=window.XDoors;if(!X||!X.has(C.key)){if(XD.key!==C.key)dispose();XD.key=C.key;return null;}
  if(XD.key===C.key&&XD.group&&XD.group.parent===C.M.g&&XD.st)return XD;
  dispose();XD.key=C.key;XD.st=X.newState(C.key);
  if(!XD.warm){XD.warm=1;try{const A=window.xGameAudio;if(A&&A.warm)for(let k=0;k<3;k++){A.warm('scifi/doorOpen_00'+k);A.warm('scifi/doorClose_00'+k);}}catch(e){}}
  const g=new THREE.Group();g.name='doors-'+C.key;C.M.g.add(g);XD.group=g;
  const L=X.list(C.key);
  for(let i=0;i<L.length;i++){const d=L[i];
   const mat=new THREE.MeshLambertMaterial({color:d.color!=null?d.color:d.kind==='break'?0x9b7a58:d.kind==='panel'?0x565c63:d.kind==='rotate'?0x74563c:d.kind==='toggle'?0x5d646c:0x7d838b});
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(d.w,d.h,.18),mat);mesh.castShadow=false;mesh.receiveShadow=true;
   mesh.position.y=d.h/2;
   // the frame's local x is the door's width axis u = (cos a, sin a): three.js turns local x to (cos t, -sin t), so t = -a
   const frame=new THREE.Group();frame.position.set(d.x,d.y,d.z);frame.rotation.y=-(d.a!=null?d.a:d.ax?90:0)*Math.PI/180;
   frame.add(mesh);
   if(d.kind!=='panel'){// a thin frame post on both sides, so an open door still reads as a doorway
    const postMat=new THREE.MeshLambertMaterial({color:0x3f444a});
    for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.16,d.h+.12,.24),postMat);p.position.set(s*d.w/2,(d.h+.12)/2,0);frame.add(p);}}
   g.add(frame);
   XD.meshes.push({d,frame,mesh,idx:i,po:null,lastDir:0,atEnd:true,dead:false});
  }
  // the map's door annex (floor / wall of a passage the port left open to the void; vendor/doors.cjs ANNEX): the same triangles the collision has
  try{const A=X.annex(C.key),G=A&&X.annexGeometry(C.key);if(G){const mk=(wall)=>{const pos=[],n=G.indices.length/3;for(let t=0;t<n;t++){const a=[0,1,2].map(k=>G.indices[t*3+k]),P=a.map(i=>[G.positions[i*3],G.positions[i*3+1],G.positions[i*3+2]]),
     ux=P[1][0]-P[0][0],uy=P[1][1]-P[0][1],uz=P[1][2]-P[0][2],vx=P[2][0]-P[0][0],vy=P[2][1]-P[0][1],vz=P[2][2]-P[0][2],ny=uz*vx-ux*vz,len=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)||1,isFloor=Math.abs(ny/len)>.5;
     if(isFloor===!wall)for(const q of P)pos.push(q[0],q[1],q[2]);}
     if(!pos.length)return;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));geo.computeVertexNormals();
     const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:wall?A.wall:A.color,side:THREE.DoubleSide}));m.castShadow=false;m.receiveShadow=true;g.add(m);};mk(false);mk(true);}}catch(e){}
  xDoorPaint();
  return XD;
 }
 function xDoorPaint(){
  const st=XD.st;if(!st)return;
  const X=window.XDoors,T=X&&Number.isFinite(X.T)?X.T:.3;
  for(let i=0;i<XD.meshes.length;i++){const m=XD.meshes[i],d=m.d,s=st[i];if(!s)continue;
   const dead=!!d.hp&&s.hp<=0;
   if(dead!==m.dead){m.dead=dead;m.mesh.visible=!dead;}
   if(dead)continue;
   const o=Number.isFinite(s.o)?s.o:0;
   if(o===m.po)continue;
   if(d.kind==='rotate')m.mesh.rotation.y=-o*Math.PI;           // turns with XDoors.box (a + o*PI)
   else if(d.kind==='toggle')m.mesh.position.y=d.h/2+o*d.h;     // shutter rises into the lintel by d.h
   else if(d.kind==='auto')m.mesh.position.x=o*(d.w+T*.5);      // slides along +u, as XDoors.box
   if(m.po!==null&&m.po!==undefined){
    let dir=0;
    if(o>m.po){if(m.lastDir!==1||m.atEnd)dir=1;m.lastDir=1;m.atEnd=false;}
    else if(o<m.po){if(m.lastDir!==-1||m.atEnd)dir=-1;m.lastDir=-1;m.atEnd=false;}
    if(o<=1e-5||o>=1-1e-5)m.atEnd=true;
    if(dir)doorSnd(m,dir);
   }
   m.po=o;
  }
 }
 function fillUnits(){
  const U=XD.units,B=XD.bots;U.length=0;B.length=0;let n=0;
  const put=(x,y,z,bot,ref)=>{let s=U[n];if(!s)s=U[n]={x:0,y:0,z:0,bot:0,ref:null};s.x=x;s.y=y;s.z=z;s.bot=bot;s.ref=ref;n++;if(bot)B.push(s);};
  try{if(player&&player.hp>0&&Number.isFinite(player.x)&&Number.isFinite(player.z))put(player.x,player.y,player.z,0,null);}catch(e){}
  try{for(const a of allies)if(a&&a.alive!==false&&a.hp!==0&&a.g&&a.g.position&&Number.isFinite(a.g.position.x)&&Number.isFinite(a.g.position.z))put(a.g.position.x,a.g.position.y,a.g.position.z,1,a);}catch(e){}
  try{for(const b of bots)if(b&&b.alive&&b.g&&b.g.position&&Number.isFinite(b.g.position.x)&&Number.isFinite(b.g.position.z))put(b.g.position.x,b.g.position.y,b.g.position.z,1,b);}catch(e){}
  U.length=n;
 }
 function xDoorTick(){
  const C=active();if(!C)return;const X=window.XDoors;if(!X)return;
  ensure(C);
  const now=performance.now(),dt=XD.last?Math.min(.05,(now-XD.last)/1000):.016;XD.last=now;
  if(XD.st&&auth()&&running){fillUnits();X.step(C.key,XD.st,XD.units,dt);X.assist(C.key,XD.st,XD.bots,dt);}
  xDoorPaint();
 }
 window.xDoorTick=xDoorTick;
 function xDoorRows(){const C=active();if(!C||!XD.st)return 0;try{return window.XDoors.rows(C.key,XD.st);}catch(e){return 0;}}
 function xDoorApply(rows){const C=active();if(!C||!XD.st||!rows)return;try{if(window.XDoors.apply(C.key,XD.st,rows))xDoorPaint();}catch(e){}}
 window.xDoorRows=xDoorRows;window.xDoorApply=xDoorApply;
 // movement collision: nmBlocked already answered for static geometry / spawn walls / clips
 if(typeof nmBlocked==='function'){const b0=nmBlocked;nmBlocked=function(C,x,z,r,y,h){
   if(b0.apply(this,arguments))return true;
   try{if(XD.st&&XD.group&&C&&C.key===XD.key&&mode==='five'&&!FV.dm)return window.XDoors.blocked(C.key,XD.st,x,z,r,y,h);}catch(e){}
   return false;
  };window.nmBlocked=nmBlocked;XD.hooks++;}
 // shots: the door slab caps the ray (no wallbang through it); destructible doors take the gun's body damage (once per trigger pull)
 if(typeof xSbShotD==='function'){const s0=xSbShotD;xSbShotD=function(o,d,max){
   let dist=s0.apply(this,arguments);
   try{
    const C=active();if(!C||!XD.st||!XD.group||FV.dm)return dist;
    const hit=window.XDoors.hit(C.key,XD.st,o.x,o.y,o.z,d.x,d.y,d.z,max);
    if(!hit||hit.distance>=dist)return dist;
    dist=hit.distance;
    if(!XD.shotHit&&typeof rw!=='undefined'&&rw!=='knife'){
     XD.shotHit=true;let dmg=30;try{const W=WEAP[wName()];if(W&&W.body>0)dmg=W.body;}catch(e){}
     if(auth())window.XDoors.damage(C.key,XD.st,hit.id,dmg);
     else try{if(typeof MP!=='undefined'&&MP&&MP.on&&!(typeof NET!=='undefined'&&NET.socket))mpSend(MP.hc,{t:'doorhit',id:hit.id,dmg});}catch(e){}
    }
    return dist;
   }catch(e){return dist;}
  };window.xSbShotD=xSbShotD;XD.hooks++;}
 if(typeof shoot==='function'){const sh0=shoot;shoot=function(){XD.shotHit=false;return sh0.apply(this,arguments);};window.shoot=shoot;XD.hooks++;}
 // online: door state travels in the host's snapshots; a client's USE / hits go to the host (or the server)
 if(typeof mpSend==='function'){const send0=mpSend;mpSend=function(conn,m){
   try{if(m&&m.t==='s'&&auth()){const dr=xDoorRows();if(dr&&dr.length)m.dr=dr;}}catch(e){}
   return send0.apply(this,arguments);
  };window.mpSend=mpSend;XD.hooks++;}
 if(typeof mpCliSnap==='function'){const snap0=mpCliSnap;mpCliSnap=function(m){const r=snap0.apply(this,arguments);try{if(m&&m.dr)xDoorApply(m.dr);}catch(e){}return r;};window.mpCliSnap=mpCliSnap;XD.hooks++;}
 if(typeof mpHost5==='function'){const host0=mpHost5;mpHost5=function(c,u,m){
   try{
    if(m&&m.t==='door'){const C=active();if(C&&XD.st&&u){const d=window.XDoors.near(C.key,XD.st,u.x,u.z,2.6,u.y);if(d&&d.id===m.id)window.XDoors.toggle(C.key,XD.st,d.id);}return true;}
    if(m&&m.t==='doorhit'){const C=active();if(C&&XD.st)window.XDoors.damage(C.key,XD.st,String(m.id||''),Math.max(0,Math.min(160,+m.dmg||30)));return true;}
   }catch(e){}
   return host0.apply(this,arguments);
  };window.mpHost5=mpHost5;XD.hooks++;}
 // a new round restores doors (shutters open, auto / rotating doors closed, destructible doors full HP)
 if(typeof fSpawn==='function'){const sp0=fSpawn;fSpawn=function(){const C=active();if(C&&XD.st&&auth()){try{window.XDoors.reset(C.key,XD.st);for(const m of XD.meshes){m.po=null;m.lastDir=0;m.atEnd=true;}xDoorPaint();}catch(e){}}return sp0.apply(this,arguments);};window.fSpawn=fSpawn;XD.hooks++;}
 // USE near an operated door
 addEventListener('keydown',e=>{
  if(e.code!=='KeyF'||e.repeat)return;
  try{if(typeof xKbSkip==='function'&&xKbSkip(e))return;if(mode!=='five'||!running||paused||!player||player.hp<=0)return;}catch(err){return;}
  const C=active();if(!C||!XD.st)return;
  let d=null;try{d=window.XDoors.near(C.key,XD.st,player.x,player.z,2.6,player.y);}catch(err){}
  if(!d)return;
  if(auth()){try{window.XDoors.toggle(C.key,XD.st,d.id);xDoorPaint();}catch(err){}}
  else try{if(typeof MP!=='undefined'&&MP&&MP.on)mpSend(MP.hc,{t:'door',id:d.id});}catch(err){}
  e.stopImmediatePropagation();e.preventDefault();
 },true);
 setInterval(xDoorTick,50);
})();
