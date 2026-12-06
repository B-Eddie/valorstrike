// ---- INTERACTIVE DOORS (native maps) ----
// Client half of vendor/doors.cjs: builds a panel for every door of the loaded native map inside that map's group,
// mirrors the host / server state, animates auto + operated doors, blocks movement through nmBlocked and shots through
// xSbShotD, and turns USE (F) near an operated door into a toggle on the host / server. Offline / host: the local tick
// drives the state; online client: the snapshot's `dr` rows do.
(function(){
 const XD={key:'',group:null,st:null,meshes:[],last:0,shotHit:false};
 window.XDOOR=XD;
 function auth(){try{return !(typeof MP!=='undefined'&&MP&&MP.on&&MP.role==='client');}catch(e){return true;}}
 function active(){try{return typeof NM!=='undefined'&&NM.current&&mode==='five'&&FV&&FV.map===NM.current.key?NM.current:null;}catch(e){return null;}}
 function dispose(){
  if(XD.group){try{XD.group.parent&&XD.group.parent.remove(XD.group);XD.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}catch(e){}}
  XD.group=null;XD.meshes=[];XD.st=null;
 }
 function ensure(C){
  if(!C)return null;const X=window.XDoors;if(!X||!X.has(C.key)){if(XD.key!==C.key)dispose();XD.key=C.key;return null;}
  if(XD.key===C.key&&XD.group&&XD.group.parent===C.M.g&&XD.st)return XD;
  dispose();XD.key=C.key;XD.st=X.newState(C.key);
  const g=new THREE.Group();g.name='doors-'+C.key;C.M.g.add(g);XD.group=g;
  const L=X.list(C.key);
  for(let i=0;i<L.length;i++){const d=L[i];
   const mat=new THREE.MeshLambertMaterial({color:d.kind==='break'?0x9b7a58:d.kind==='panel'?0x565c63:d.kind==='swing'?0x74563c:0x7d838b});
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(d.w,d.h,.18),mat);mesh.castShadow=false;mesh.receiveShadow=true;
   mesh.position.y=d.h/2;
   const frame=new THREE.Group();frame.position.set(d.x,d.y,d.z);frame.rotation.y=d.ax?Math.PI/2:0;
   let pivot=null;
   if(d.kind==='swing'){pivot=new THREE.Group();pivot.position.x=-d.w/2;mesh.position.x=d.w/2;pivot.add(mesh);frame.add(pivot);}
   else frame.add(mesh);
   // a thin frame post on both sides, so an open door still reads as a doorway
   const postMat=new THREE.MeshLambertMaterial({color:0x3f444a});
   for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.16,d.h+.12,.24),postMat);p.position.set(s*d.w/2,(d.h+.12)/2,0);frame.add(p);}
   g.add(frame);
   XD.meshes.push({d,frame,mesh,pivot});
  }
  xDoorPaint();
  return XD;
 }
 function xDoorPaint(){
  const st=XD.st;if(!st)return;
  for(let i=0;i<XD.meshes.length;i++){const m=XD.meshes[i],d=m.d,s=st[i];if(!s)continue;
   const dead=(d.kind==='break'||d.kind==='panel')&&s.hp<=0;
   m.frame.visible=!dead;if(dead)continue;
   if(m.pivot)m.pivot.rotation.y=-s.o*Math.PI/2;
   else m.mesh.position.x=s.o*(d.w+.12);
  }
 }
 function units(){
  const U=[];
  try{if(player&&player.hp>0)U.push({x:player.x,y:player.y,z:player.z});}catch(e){}
  try{for(const a of allies)if(a&&a.alive!==false&&a.hp!==0)U.push({x:a.g.position.x,y:a.g.position.y,z:a.g.position.z});}catch(e){}
  try{for(const b of bots)if(b&&b.alive)U.push({x:b.g.position.x,y:b.g.position.y,z:b.g.position.z});}catch(e){}
  return U;
 }
 function xDoorTick(){
  const C=active();if(!C)return;const X=window.XDoors;if(!X)return;
  ensure(C);
  const now=performance.now(),dt=XD.last?Math.min(.05,(now-XD.last)/1000):.016;XD.last=now;
  if(XD.st&&auth()&&running)X.step(C.key,XD.st,units(),dt);
  xDoorPaint();
 }
 window.xDoorTick=xDoorTick;
 function xDoorRows(){const C=active();if(!C||!XD.st)return 0;try{return window.XDoors.rows(C.key,XD.st);}catch(e){return 0;}}
 function xDoorApply(rows){const C=active();if(!C||!XD.st||!rows)return;try{if(window.XDoors.apply(C.key,XD.st,rows))xDoorPaint();}catch(e){}}
 window.xDoorRows=xDoorRows;window.xDoorApply=xDoorApply;
 // movement collision: nmBlocked already answered for static geometry / spawn walls / clips
 {const b0=window.nmBlocked;window.nmBlocked=function(C,x,z,r,y,h){
   if(b0.apply(this,arguments))return true;
   try{if(XD.st&&XD.group&&C&&C.key===XD.key&&mode==='five'&&!FV.dm)return window.XDoors.blocked(C.key,XD.st,x,z,r,y,h);}catch(e){}
   return false;
  };}
 // shots: the door slab caps the ray; destructible doors take the bullet's body damage (once per trigger pull)
 {const s0=window.xSbShotD;window.xSbShotD=function(o,d,max){
   let dist=s0.apply(this,arguments);
   try{
    const C=active();if(!C||!XD.st||!XD.group)return dist;
    const hit=window.XDoors.hit(C.key,XD.st,o.x,o.y,o.z,d.x,d.y,d.z,max);
    if(!hit||hit.distance>=dist)return dist;
    dist=hit.distance;
    if(!XD.shotHit&&typeof rw!=='undefined'&&rw!=='knife'){
     XD.shotHit=true;
     if(auth())window.XDoors.damage(C.key,XD.st,hit.id,30);
     else try{if(typeof MP!=='undefined'&&MP&&MP.on)mpSend(MP.hc,{t:'doorhit',id:hit.id});}catch(e){}
    }
    return dist;
   }catch(e){return dist;}
  };}
 {const sh0=window.shoot;window.shoot=function(){XD.shotHit=false;return sh0.apply(this,arguments);};}
 // online: door state travels in the host's snapshots; a client's USE / hits go to the host
  {const send0=window.mpSend;window.mpSend=function(conn,m){
   try{if(m&&m.t==='s'){const dr=xDoorRows();if(dr&&dr.length)m.dr=dr;}}catch(e){}
   return send0.apply(this,arguments);
  };} 
 {const snap0=window.mpCliSnap;window.mpCliSnap=function(m){const r=snap0.apply(this,arguments);try{if(m&&m.dr)xDoorApply(m.dr);}catch(e){}return r;};}
 {const host0=window.mpHost5;window.mpHost5=function(c,u,m){
   try{
    if(m&&m.t==='door'){const C=active();if(C&&XD.st){const d=window.XDoors.near(C.key,XD.st,u.x,u.z,2.6,u.y);if(d&&d.id===m.id)window.XDoors.toggle(C.key,XD.st,d.id);}return true;}
    if(m&&m.t==='doorhit'){const C=active();if(C&&XD.st)window.XDoors.damage(C.key,XD.st,String(m.id||''),30);return true;}
   }catch(e){}
   return host0.apply(this,arguments);
  };}
 // a new round restores doors (auto doors open + close again, shootable doors full HP)
 {const sp0=window.fSpawn;window.fSpawn=function(){const C=active();if(C&&XD.st&&auth()){try{window.XDoors.reset(C.key,XD.st);xDoorPaint();}catch(e){}}return sp0.apply(this,arguments);};}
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
