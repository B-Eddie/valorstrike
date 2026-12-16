// Interactive map doors for the native maps, shared by the server (spike.js world / shots) and the page
// (UMD: index.html inlines it in the INTERACTIVE DOORS block and reads window.XDoors).
//
// What each map has in VALORANT (wiki.playvalorant.com, per map page), and the kind used here:
//   Ascent   A Door (A Link -> A Site) and B Door (Market -> B Site): switch-operated shutters, open at round start,
//            impenetrable while closed, 500 HP (destroyed = open for the round)                      -> toggle + hp
//   Bind     one automatic door in each teleporter exit room (B Exit, A Exit): closed by default, opens only for a
//            player / object inside the exit room, gunfire passes through it                           -> auto, side, shots:false
//   Fracture A Door: automatic sliding doors that open instantly for any unit near them on either side (both leaves of
//            the port's A Hall passage); the port has the A Hall -> A Main passage with both door leaves baked closed
//            and no floor / north wall                                                                 -> two auto doors + CUTS + ANNEX
//   Breeze   Mid Hall automatic door: opens instantly from either side for a player or an object (loud cue), plus the
//            A mechanical switch door (closed at start, cannot be re-activated until it finishes moving) -> auto (both
//            sides) + toggle; old Mid Hall / chute geometry is missing from the port so both are free-standing
//   Lotus    A and C rotating doors: activated from either side by a toggle button, rotate 180 degrees over 10 s
//            (v8.0), passable during the turn; plus the 400 HP breakable wall between A Main and A Link -> rotate / break
//   Sunset   B Market mechanical door: switch on the Market side, closed / opened, impenetrable closed, 500 HP
//            (destroyed = open for the round)                                                          -> toggle + hp
//   Abyss    both Vent doors: 120 HP, absorb damage and gunfire while intact (destroyed = open for the round) -> break
//   Ascent   Mid/Link destructible panels (2, 400 HP, bullets only) + A Window glass (1 HP)                   -> panel
//   Haven    Mid Garage destructible panels (2) and Mid Window panel (1): 400 HP, bullets only, do not block movement -> panel
//   Icebox, Pearl, Split: no doors (wiki Icebox / Pearl / Split; Pearl has no map mechanics; Split has rope ascenders only).
//
// Each door is an oriented box: centre (x, y, z), width w along its width axis u = (cos a, sin a) (a in degrees; the
// maps are rotated, so a follows the map's wall grid), thickness T across it (v = (-sin a, cos a)), height h from
// the floor y. A sliding door moves its whole box along +u by o * (w + T/2); a shutter raises it by o * h; a rotating
// door blocks as the closed slab outside the passable window 0.3 < o < 0.7 (the page turns its panel 180 degrees at
// the same rate). Collision, shot rays and the page's drawn panel use the same offsets and travel, so they stay in step.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.XDoors=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const T=.3; // slab thickness: the motor's capsule radius is 0.45, so a fast step cannot cross a closed door
 const DATA={
  bind:[
   {id:'bind-b-exit', kind:'auto', x:-18.67, y:10.98, z:-16.45, a:94.33, w:5.13, h:3.5, side:-1, shots:false, name:'B Teleporter Exit'},
   {id:'bind-a-exit', kind:'auto', x:55.22, y:6.95, z:1.77, a:94.33, w:5.13, h:3.5, side:-1, shots:false, name:'A Teleporter Exit'}
  ],
  sunset:[
   {id:'sunset-mid-courtyard', kind:'toggle', x:-2.36, y:8.0, z:-19.72, a:99.18, w:3.99, h:3.95, hp:500, tt:3, open0:1, name:'B Market Door'}
  ],
  abyss:[
   {id:'abyss-a-vent-1', kind:'break', x:4.27, y:12.02, z:1.54, a:90, w:1.73, h:3.2, hp:120, name:'Vent'},
   {id:'abyss-a-vent-2', kind:'break', x:10.75, y:12.02, z:-5.25, a:90, w:1.73, h:3.2, hp:120, name:'Vent'}
  ],
  fracture:[
   {id:'fracture-a-door', kind:'auto', x:34.18, y:8.91, z:8.35, a:86.6, w:3.1, h:3.9, color:0xcfc2ab, name:'A Door'},
   {id:'fracture-a-main-door', kind:'auto', x:39.34, y:8.91, z:7.75, a:86.9, w:4.0, h:3.9, color:0xcfc2ab, name:'A Main Door'}
  ],
  lotus:[
   {id:'lotus-a-door', kind:'rotate', x:39.48, y:6.29, z:-4.1, a:-6.34, w:6.06, h:3.95, tt:10, name:'A Rotating Door'},
   {id:'lotus-c-door', kind:'rotate', x:-28.2, y:4.78, z:10.59, a:83.66, w:6.06, h:3.95, tt:10, name:'C Rotating Door'},
   {id:'lotus-breakable', kind:'break', x:14.9, y:6.37, z:-10.3, a:83.66, w:2.3, h:2.6, hp:400, name:'A Destructible Wall'}
  ],
  // Ascent Mid / Link destructible panels (400 HP, bullets only, do not block movement) and A Window glass (breaks at once).
  ascent:[
   {id:'ascent-b-market', kind:'toggle', x:-19.26, y:8.05, z:-23.74, a:78.82, w:3.1, h:3.0, hp:500, tt:3, open0:1, name:'B Door (Market)'},
   {id:'ascent-a-tree', kind:'toggle', x:35.17, y:9.05, z:-18.69, a:78.82, w:3.62, h:4.0, hp:500, tt:3, open0:1, name:'A Door (A Link)'},
   {id:'ascent-mid-panel-1', kind:'panel', x:-9.14, y:7.05, z:7.18, a:79.1, w:3.6, h:3.5, hp:400, color:0x9a8c76, name:'Mid Destructible Panel'},
   {id:'ascent-mid-panel-2', kind:'panel', x:-8.32, y:6.05, z:14.60, a:-11.2, w:3.6, h:3.5, hp:400, color:0x9a8c76, name:'Mid Destructible Panel'},
   {id:'ascent-a-window-glass', kind:'panel', x:25.8, y:13.05, z:-36.13, a:0, w:2.4, h:2.4, hp:1, color:0x9fd6e8, name:'A Window Glass'}
  ],
  // Haven Mid Garage panels (2) and Mid Window panel (1): destructible gun-walls (400 HP, bullets only, do not block movement).
  haven:[
   {id:'haven-garage-panel-1', kind:'panel', x:-22.333, y:5.0, z:5.491, a:21.2, w:2.85, h:3.7, hp:400, color:0x8d7d66, name:'Mid Garage Destructible Panel'},
   {id:'haven-garage-panel-2', kind:'panel', x:-19.733, y:5.0, z:6.491, a:21.2, w:2.85, h:3.7, hp:400, color:0x8d7d66, name:'Mid Garage Destructible Panel'},
   {id:'haven-mid-window-panel', kind:'panel', x:-1.0, y:7.0, z:19.65, a:0, w:2.4, h:2.2, hp:400, color:0x8d7d66, name:'Mid Window Destructible Panel'}
  ],
  // Breeze: A mechanical switch door (closed at round start, indestructible, cannot be re-activated until it finishes
  // moving: patch 3.09 / 8.01) in the real stone frame between A Hall and A Site: jambs at x 5.48 +/- 1.97 m along a
  // 66.5 deg width axis, clear width 3.94 m, jamb height 3.64 m (collision y 12.0 -> 15.64). The Mid Hall automatic
  // door opens from either side for a player or an object (wiki); the port lacks the old Mid Hall / A Switch geometry,
  // so it stays a free-standing approximation at the callout (free:true = no jamb / passage geometry check).
  breeze:[
   {id:'breeze-mech-door', kind:'toggle', x:5.48, y:12.0, z:-25.98, a:66.5, w:3.94, h:3.64, tt:2.5, open0:0, name:'A Hall Mechanical Door'},
   {id:'breeze-chute-door', kind:'auto', x:-0.6, y:6.0, z:3.9, a:0, w:3.6, h:3.2, free:true, name:'Mid Hall Automatic Door'}
  ]
 };
 const EMPTY=[];
 // Geometry the port bakes shut or lacks around a door. CUTS: axis-aligned boxes (x0,y0,z0,x1,y1,z1, map metres); every triangle whose
 // centroid lies inside one is dropped from the collision (server world: build-world.cjs, page fallback: nmRawCollision) and made
 // degenerate in the render meshes (nmDoorCutApply, same triangle count, so the chunk plan and pvs.json stay valid). ANNEX: extra
 // triangles (floor / wall of the passage the port left open to the void) that collide like the rest and are drawn with the doors.
 const CUTS={
  fracture:[[34.0,8.93,6.5,34.35,12.7,9.95],[39.15,8.93,5.6,39.5,12.7,9.85]] // the two door leaves baked closed at both ends of the A Door passage
 };
 const ANNEX={
  fracture:{color:0x6d6761,wall:0xb9a98f,tris:(function(){const x0=33.95,x2=39.49,zn=x=>6.75-(x-x0)*.2,zs=x=>10.07-(x-x0)*.0556,yf=8.91,yt=13;
    return [[[x0,yf,zn(x0)],[x2,yf,zn(x2)],[x2,yf,zs(x2)]],[[x0,yf,zn(x0)],[x2,yf,zs(x2)],[x0,yf,zs(x0)]],
     [[x0,yf,zn(x0)],[x2,yf,zn(x2)],[x2,yt,zn(x2)]],[[x0,yf,zn(x0)],[x2,yt,zn(x2)],[x0,yt,zn(x0)]],
     [[38.9,yf,zs(38.9)],[x2,yf,zs(x2)],[x2,yt,zs(x2)]],[[38.9,yf,zs(38.9)],[x2,yt,zs(x2)],[38.9,yt,zs(38.9)]]];})()}
 };
 function cuts(map){return CUTS[map]||EMPTY;}
 function annex(map){return ANNEX[map]||null;}
 function inCut(B,P,a,b,c){const x=(P[a*3]+P[b*3]+P[c*3])/3,y=(P[a*3+1]+P[b*3+1]+P[c*3+1])/3,z=(P[a*3+2]+P[b*3+2]+P[c*3+2])/3;
  for(let i=0;i<B.length;i++){const q=B[i];if(x>=q[0]&&y>=q[1]&&z>=q[2]&&x<=q[3]&&y<=q[4]&&z<=q[5])return true;}return false;}
 // collision: the index list without the cut triangles (the same array when the map has none)
 function dropCut(map,P,I){const B=cuts(map);if(!B.length)return I;const out=[];for(let t=0;t<I.length;t+=3)if(!inCut(B,P,I[t],I[t+1],I[t+2]))out.push(I[t],I[t+1],I[t+2]);return out.length===I.length?I:(I.constructor===Array?out:new I.constructor(out));}
 // render: cut triangles collapse onto their first vertex in place (index count unchanged); returns how many
 function degenerate(map,P,I){const B=cuts(map);let n=0;if(!B.length)return 0;for(let t=0;t<I.length;t+=3)if(I[t]!==I[t+1]&&inCut(B,P,I[t],I[t+1],I[t+2])){I[t+1]=I[t+2]=I[t];n++;}return n;}
 // the annex as {positions: [x,y,z,...], indices: [...]} (collision patch; the page draws the same triangles)
 function annexGeometry(map){const A=annex(map);if(!A)return null;const positions=[],indices=[];A.tris.forEach((t,i)=>{for(const p of t)positions.push(p[0],p[1],p[2]);indices.push(i*3,i*3+1,i*3+2);});return {positions,indices};}
 function list(map){return DATA[map]||EMPTY;}
 function has(map){return !!DATA[map];}
 function door(map,id){return list(map).find(d=>d.id===id)||null;}
 function ang(d){return (d.a!=null?d.a:d.ax?90:0)*Math.PI/180;}
 function operated(d){return d.kind==='toggle'||d.kind==='rotate';}
  // a rotating door is passable while its panel is across the doorway (roughly the middle of the 180 degree turn).
 // Collision is the doorway slab outside that window and empty inside it, so a body can always cross the gap; the
 // slab never shuts on a body: the turn waits before it would leave or enter the passable window while a body is in
 // the doorway (no clip, no push).
 function rotGap(o){return o>.3&&o<.7;}
 function isOpen(d,s){
  if(d.hp&&s&&s.hp<=0&&(d.kind==='break'||d.kind==='panel'||d.kind==='toggle'))return true;
  if(d.kind==='rotate')return rotGap(s.o);
  if(d.kind==='break'||d.kind==='panel')return false;
  return s.o>=.97;
 }
 function reset(map,st){const L=list(map);for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s)continue;s.cd=0;s.hp=d.hp||0;
  if(d.kind==='toggle'){s.o=s.tgt=d.open0===0?0:1;}else{s.o=0;s.tgt=0;}}}
 function newState(map){const L=list(map);const st=new Array(L.length);for(let i=0;i<L.length;i++)st[i]={o:0,hp:0,tgt:0,cd:0};reset(map,st);return st;}
 // local frame of a door (u = along width, v = across thickness); allocates for external callers
 function frame(d){const a=ang(d),ux=Math.cos(a),uz=Math.sin(a);return {ux,uz,vx:-uz,vz:ux};}
 // scratch boxes: the hot paths (blocked, ray, occupied, step) never allocate
 const CLOSED={o:0}, _NS={o:0}, _BOXB={}, _BOXO={}, _BOXC={}, _BOXR={};
 // blocking box of one door in state s, written into `b` (new object when omitted). The offset and height follow the
 // panel: auto slides along +u by o*(w+T/2), toggle rises by o*h; rotate keeps the doorway slab box and is skipped while
 // rotGap(o) is true.
 function box(d,s,b){
  const o=s&&Number.isFinite(s.o)?s.o:0;
  const a=(d.a!=null?d.a:d.ax?90:0)*Math.PI/180;
  const ca=Math.cos(a),sa=Math.sin(a),ux=ca,uz=sa,vx=-sa,vz=ca;
  let cx=d.x,cz=d.z,y0=d.y,y1=d.y+d.h;
  if(d.kind==='auto'){const off=o*(d.w+T*.5);cx+=ux*off;cz+=uz*off;}
  else if(d.kind==='toggle'){const off=o*d.h;y0+=off;y1+=off;}
  const out=b||{};
  out.cx=cx;out.cz=cz;out.ux=ux;out.uz=uz;out.vx=vx;out.vz=vz;out.hw=d.w/2;out.ht=T/2;out.y0=y0;out.y1=y1;
  return out;
 }
 function overlapsBox(b,x,z,r,y,h){
  if(y+h<=b.y0||y>=b.y1)return false;
  const dx=x-b.cx,dz=z-b.cz,u=dx*b.ux+dz*b.uz,v=dx*b.vx+dz*b.vz;
  const du=Math.max(0,Math.abs(u)-b.hw),dv=Math.max(0,Math.abs(v)-b.ht);
  return du*du+dv*dv<r*r;
 }
 // movement: panels never block bodies; broken doors (hp 0) are gone; every other slab blocks by its real box
 function blocks(d,s){if(d.kind==='panel')return false;if(d.kind==='rotate')return !rotGap(s&&s.o);if(d.hp&&s&&s.hp<=0&&(d.kind==='break'||d.kind==='toggle'))return false;return true;}
 function blocked(map,st,x,z,r,y,h){
  if(!st||!list(map).length)return false;if(!Number.isFinite(x)||!Number.isFinite(z))return false;r=r==null?.45:r;h=h==null?1.8:h;if(!Number.isFinite(r)||!Number.isFinite(h))return false;
  const y0=y==null?0:y;if(!Number.isFinite(y0))return false;
  const L=list(map);
  for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s||!blocks(d,s))continue;const b=box(d,s,_BOXB);if(overlapsBox(b,x,z,r,y0,h))return true;}
  return false;
 }
 // ray vs the door boxes in their current pose: {distance, id} of the nearest hit, or null (Bind's exit doors let gunfire through)
 function ray(map,st,ox,oy,oz,dx,dy,dz,max){
  if(!st||!list(map).length)return null;max=max==null?200:max;const L=list(map);let best=null,bd=max;
  if(!(max>0))return null;
  for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s||d.shots===false)continue;if(d.kind==='rotate'&&rotGap(s.o))continue;
   if(d.kind==='panel'||d.kind==='break'||(d.kind==='toggle'&&d.hp)){if(s.hp<=0)continue;}
   const b=box(d,s,_BOXR);
   let t0=0,t1=bd;
   const ou=(ox-b.cx)*b.ux+(oz-b.cz)*b.uz, ov=(ox-b.cx)*b.vx+(oz-b.cz)*b.vz;
   const du=dx*b.ux+dz*b.uz, dv=dx*b.vx+dz*b.vz;
   if(Math.abs(du)<1e-9){if(ou<-b.hw||ou>b.hw)continue;}else{let a=(-b.hw-ou)/du,c=(b.hw-ou)/du;if(a>c){const q=a;a=c;c=q;}if(a>t0)t0=a;if(c<t1)t1=c;if(t0>t1)continue;}
   if(Math.abs(dv)<1e-9){if(ov<-b.ht||ov>b.ht)continue;}else{let a=(-b.ht-ov)/dv,c=(b.ht-ov)/dv;if(a>c){const q=a;a=c;c=q;}if(a>t0)t0=a;if(c<t1)t1=c;if(t0>t1)continue;}
   if(Math.abs(dy)<1e-9){if(oy<b.y0||oy>b.y1)continue;}else{let a=(b.y0-oy)/dy,c=(b.y1-oy)/dy;if(a>c){const q=a;a=c;c=q;}if(a>t0)t0=a;if(c<t1)t1=c;if(t0>t1)continue;}
   if(t0<bd){bd=t0;best={distance:t0,id:d.id,index:i};}
  }
  return best;
 }
 function hit(map,st,ox,oy,oz,dx,dy,dz,max){return ray(map,st,ox,oy,oz,dx,dy,dz,max);}
 // an operated door takes USE only at rest (VALORANT: a door cannot be re-activated until it finishes moving), and
 // never once destroyed
 function canUse(d,s){return !!d&&operated(d)&&!!s&&s.o===s.tgt&&!(d.hp&&s.hp<=0);}
 function near(map,st,x,z,r,y){if(!st||!Number.isFinite(x)||!Number.isFinite(z))return null;const L=list(map);let best=null,bd=1e9;const rr=r==null?2.2:r;
  for(let i=0;i<L.length;i++){const d=L[i];if(!canUse(d,st[i]))continue;const dx=x-d.x,dz=z-d.z,dist=Math.hypot(dx,dz);if(dist>d.w/2+rr)continue;if(y!=null&&(y<d.y-1||y>d.y+d.h+1))continue;if(dist<bd){bd=dist;best=d;}}
  return best;
 }
 function toggle(map,st,id){const d=door(map,id);if(!d)return false;const s=st[list(map).indexOf(d)];if(!canUse(d,s))return false;s.tgt=s.tgt>.5?0:1;return true;}
 function setOpen(map,st,id,open){const d=door(map,id);if(!d)return false;const s=st[list(map).indexOf(d)];if(!s)return false;if(d.kind==='toggle'){s.tgt=open?1:0;s.o=open?1:0;}else if(d.kind==='rotate'){s.o=open?.5:0;s.tgt=open?.5:0;}return true;}
 function damage(map,st,id,amount){const d=door(map,id);if(!d||!d.hp||!(d.kind==='break'||d.kind==='panel'||d.kind==='toggle'))return false;const s=st[list(map).indexOf(d)];if(!s||s.hp<=0)return false;const a=Number.isFinite(amount)?Math.max(0,amount):0;s.hp=Math.max(0,s.hp-a);return true;}
 function dead(s){return !!s&&s.hp<=0;}
 function sideOf(d,ux,uz,vx,vz,u){return (u.x-d.x)*vx+(u.z-d.z)*vz;}
 function live(u){return !!u&&u.hp!==0&&u.alive!==false&&Number.isFinite(u.x)&&Number.isFinite(u.z)&&(u.y==null||Number.isFinite(u.y));}
 // a unit standing in the closed doorway keeps a closing shutter / sliding door from shutting on it (no unit is ever
 // trapped inside or pushed by a slab). Uses the closed box: while closing, the whole doorway footprint is protected.
 function occupied(d,units){if(!units||!units.length)return false;const b=box(d,CLOSED,_BOXC);
  for(let i=0;i<units.length;i++){const u=units[i];if(!live(u))continue;const y=u.y==null?d.y:u.y;if(overlapsBox(b,u.x,u.z,.47,y,1.8))return true;}return false;}
 // one tick: auto doors react to units and animate; operated doors run toward tgt (tt seconds end to end), and pause
 // while a unit stands in the way of a closing slab / the sweep of a rotating panel
 // units: [{x,y,z}] of live units (the player, allies, bots; the server passes its units)
 function step(map,st,units,dt){
  if(!st||!Number.isFinite(dt)||dt<=0)return false;const L=list(map);let ch=false;
  for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s)continue;
   if(d.kind==='auto'){
    if(s.cd>0)s.cd=Math.max(0,s.cd-dt);
    let nearUnit=false;const a=ang(d),ca=Math.cos(a),sa=Math.sin(a),vx=-sa,vz=ca,rr=d.w/2+2.2,rr2=rr*rr;
    if(units)for(let k=0;k<units.length;k++){const u=units[k];if(!live(u))continue;const dx=u.x-d.x,dz=u.z-d.z;if(dx*dx+dz*dz>rr2)continue;const y=u.y==null?d.y:u.y;if(y<d.y-1.2||y>d.y+d.h+1.2)continue;if(d.side&&((dx*vx+dz*vz)*d.side<=0))continue;nearUnit=true;break;}
    if(nearUnit){s.tgt=1;s.cd=1.2;}else if(s.cd<=0){s.tgt=0;}
    if(s.o!==s.tgt){
     const closing=s.tgt<s.o;
     if(!(closing&&occupied(d,units))){
      const rate=s.tgt>s.o?3.2:2.4,no=clamp(s.o+(s.tgt>s.o?rate*dt:-rate*dt));
      if(no!==s.o){s.o=no;ch=true;}
     }
    }
   }else if(operated(d)){
    if(s.o!==s.tgt){const rate=1/(d.tt||3);let no=s.tgt>s.o?Math.min(s.tgt,s.o+rate*dt):Math.max(s.tgt,s.o-rate*dt);
     if(d.kind==='rotate'){
      // the gap is open while 0.3 < o < 0.7: pause a turn that would close the gap onto a body standing in the doorway
      if(s.o>.3&&s.o<.7&&rotGap(s.o)&&!rotGap(no)&&occupied(d,units))no=s.o;
     }else if(no<s.o&&occupied(d,units))no=s.o;
     if(no!==s.o){s.o=no;ch=true;}
    }
   }
  }
  return ch;
 }
 // bots: a bot pressed against a closed door that it is trying to get through (it has been stuck there for 1 s:
 // its route crosses the doorway) presses the switch (shutters / rotating doors at rest) or shoots the door down
 // (destructible doors: dps), so a door never traps a bot's route; a bot merely standing nearby leaves doors alone
 const STUCK=typeof WeakMap!=='undefined'?new WeakMap():null;
 function assist(map,st,bots,dt){
  if(!st||!bots||!bots.length||!STUCK)return false;const L=list(map);let ch=false;
  for(let b=0;b<bots.length;b++){const u=bots[b];if(!live(u))continue;const key=u.ref||u;
   let at=-1;for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s||!blocks(d,s))continue;const a=ang(d),ux=Math.cos(a),uz=Math.sin(a),vx=-uz,vz=ux,dx=u.x-d.x,dz=u.z-d.z;
    if(Math.abs(dx*ux+dz*uz)>d.w/2+.3||Math.abs(dx*vx+dz*vz)>.9)continue;const y=u.y==null?d.y:u.y;if(y<d.y-1.2||y>d.y+d.h)continue;at=i;break;}
   const m=STUCK.get(key);
   if(at<0){if(m)STUCK.delete(key);continue;}
   if(!m||m.i!==at||Math.hypot(u.x-m.x,u.z-m.z)>.25){STUCK.set(key,{i:at,x:u.x,z:u.z,t:0});continue;}
   m.t+=dt||0;if(m.t<1)continue;
   const d=L[at],s=st[at];
   if(operated(d)){if(canUse(d,s)&&(d.kind==='rotate'||s.tgt<.5)){s.tgt=d.kind==='rotate'?(s.o>.5?0:1):1;ch=true;}}
   else if(d.kind==='break'&&dt>0){s.hp=Math.max(0,s.hp-150*dt);ch=true;}
  }
  return ch;
 }
 function clamp(v){return v<0?0:v>1?1:v;}
 function rows(map,st){const L=list(map),R=[];if(!st)return R;for(let i=0;i<L.length&&i<st.length;i++)R.push([L[i].id,+st[i].o.toFixed(3),Math.ceil(st[i].hp)]);return R;}
 function apply(map,st,rows){
  if(!st||!rows)return false;const L=list(map);let ch=false;
  for(const r of rows){if(!Array.isArray(r)||r.length<3)continue;let i=-1;for(let k=0;k<L.length;k++)if(L[k].id===r[0]){i=k;break;}if(i<0||!st[i])continue;const s=st[i],o0=+r[1],o=Number.isFinite(o0)?clamp(o0):s.o,h0=+r[2],hp=Number.isFinite(h0)?Math.max(0,Math.ceil(h0)):s.hp;if(s.o!==o||s.hp!==hp){s.o=o;s.tgt=o;s.hp=hp;ch=true;}}
  return ch;
 }
 // collision-patch.bin layout ([u32 nv][u32 ni][f32 xyz * nv][u32 idx * ni]) with the map's annex triangles appended; the bytes of
 // the file (Buffer / Uint8Array / ArrayBuffer, or null) in, a Uint8Array (or the input untouched when the map has no annex) out
 function mergePatch(map,patch){const A=annexGeometry(map);if(!A)return patch;
  let u8=null;if(patch){u8=patch instanceof ArrayBuffer?new Uint8Array(patch):new Uint8Array(patch.buffer,patch.byteOffset,patch.byteLength);if(u8.length<8)u8=null;}
  const dv=u8?new DataView(u8.buffer,u8.byteOffset,u8.byteLength):null,pv=dv?dv.getUint32(0,true):0,pi=dv?dv.getUint32(4,true):0,na=A.positions.length/3,out=new Uint8Array(8+(pv+na)*12+(pi+A.indices.length)*4),o=new DataView(out.buffer);
  o.setUint32(0,pv+na,true);o.setUint32(4,pi+A.indices.length,true);
  for(let k=0;k<pv*3;k++)o.setFloat32(8+k*4,dv.getFloat32(8+k*4,true),true);for(let k=0;k<A.positions.length;k++)o.setFloat32(8+pv*12+k*4,A.positions[k],true);
  const io=8+(pv+na)*12;for(let k=0;k<pi;k++)o.setUint32(io+k*4,dv.getUint32(8+pv*12+k*4,true),true);for(let k=0;k<A.indices.length;k++)o.setUint32(io+(pi+k)*4,A.indices[k]+pv,true);return out;}
 return {DATA,T,CUTS,ANNEX,cuts,annex,dropCut,degenerate,annexGeometry,mergePatch,list,has,door,newState,reset,blocked,ray,hit,near,toggle,setOpen,damage,dead,step,assist,rows,apply,box,frame,isOpen,canUse};
});
