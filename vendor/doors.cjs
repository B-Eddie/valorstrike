// Interactive map doors for the native maps, shared by the server (spike.js world / shots) and the page
// (UMD: index.html inlines it in the INTERACTIVE DOORS block and reads window.XDoors).
//
// What each map has in VALORANT (wiki.playvalorant.com, per map page), and the kind used here:
//   Ascent   A Door (A Link -> A Site) and B Door (Market -> B Site): switch-operated shutters, open at round start,
//            impenetrable while closed, 500 HP (destroyed = open for the round)                      -> toggle + hp
//   Bind     one automatic door in each teleporter exit room (B Exit, A Exit): opens only for a unit inside the room,
//            gunfire passes through it                                                                  -> auto, side, shots:false
//   Breeze   Mid automatic door (opens for anyone close, either side)                                  -> auto
//   Fracture A Hall automatic door                                                                       -> auto
//   Sunset   one mechanical door between B Market and Mid (switch on the Market side), 500 HP            -> toggle + hp
//   Lotus    two rotating doors (A Main <-> A Tree, C Mound <-> C Main side): a switch turns the door 180 degrees over
//            10 s, passable only mid-turn; and the 400 HP destructible wall between A Main and A Link -> rotate / break
//   Abyss    the two Vent doors (120 HP each, destructible)                                              -> break
//   Haven    Mid Doors / Garage door panels (400 HP, stop gunfire until destroyed, never walkable)       -> panel
//   Icebox, Pearl, Split: no doors.
//
// Each door is an oriented box: centre (x, y, z), width w along its width axis u = (cos a, sin a) (a in degrees; the
// maps are rotated, so a follows the map's wall grid), thickness T across it (v = (-sin a, cos a)), height h from
// the floor y. Positions are measured from each map's collision: the doorway's jambs (rays along u), its lintel (ray
// up) and the nav route between the two callouts the wiki names.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.XDoors=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const T=.3; // slab thickness: the motor's capsule radius is 0.45, so a fast step cannot cross a closed door
 const DATA={
  ascent:[
   {id:'ascent-b-market', kind:'toggle', x:-19.26, y:8.05, z:-23.74, a:78.82, w:3.1, h:3.0, hp:500, tt:3, open0:1, name:'B Door (Market)'},
   {id:'ascent-a-tree', kind:'toggle', x:35.17, y:9.05, z:-18.69, a:78.82, w:3.62, h:4.0, hp:500, tt:3, open0:1, name:'A Door (A Link)'}
  ],
  bind:[
   {id:'bind-b-exit', kind:'auto', x:-18.67, y:10.98, z:-16.45, a:94.33, w:5.13, h:3.5, side:-1, shots:false, name:'B Teleporter Exit'},
   {id:'bind-a-exit', kind:'auto', x:55.22, y:6.95, z:1.77, a:94.33, w:5.13, h:3.5, side:-1, shots:false, name:'A Teleporter Exit'}
  ],
  breeze:[
   {id:'breeze-mid', kind:'auto', x:0.74, y:6.01, z:-15.24, a:0, w:1.7, h:2.2, name:'Mid Hall'}
  ],
  fracture:[
   {id:'fracture-a-door', kind:'auto', x:26.06, y:8.93, z:10.59, a:90, w:1.77, h:3.2, name:'A Hall'}
  ],
  sunset:[
   {id:'sunset-mid-courtyard', kind:'toggle', x:-2.36, y:8.0, z:-19.72, a:99.18, w:3.99, h:3.95, hp:500, tt:3, open0:1, name:'B Market Door'}
  ],
  abyss:[
   {id:'abyss-a-vent-1', kind:'break', x:4.27, y:12.02, z:1.54, a:90, w:1.73, h:3.2, hp:120, name:'Vent'},
   {id:'abyss-a-vent-2', kind:'break', x:10.75, y:12.02, z:-5.25, a:90, w:1.73, h:3.2, hp:120, name:'Vent'}
  ],
  haven:[
   {id:'haven-mid-1', kind:'panel', x:-25, y:5.06, z:24.25, a:90, w:1.3, h:2.9, hp:400, name:'Mid Doors'},
   {id:'haven-mid-2', kind:'panel', x:-25, y:5.06, z:25.55, a:90, w:1.3, h:2.9, hp:400, name:'Mid Doors'}
  ],
  lotus:[
   {id:'lotus-a-door', kind:'rotate', x:39.48, y:6.29, z:-4.1, a:-6.34, w:6.06, h:3.95, tt:10, name:'A Rotating Door'},
   {id:'lotus-c-door', kind:'rotate', x:-28.2, y:4.78, z:10.59, a:83.66, w:6.06, h:3.95, tt:10, name:'C Rotating Door'},
   {id:'lotus-breakable', kind:'break', x:14.9, y:6.37, z:-10.3, a:83.66, w:2.3, h:2.6, hp:400, name:'A Destructible Wall'}
  ]
 };
 const EMPTY=[];
 function list(map){return DATA[map]||EMPTY;}
 function has(map){return !!DATA[map];}
 function door(map,id){return list(map).find(d=>d.id===id)||null;}
 function ang(d){return (d.a!=null?d.a:d.ax?90:0)*Math.PI/180;}
 function operated(d){return d.kind==='toggle'||d.kind==='rotate';}
 // a rotating door blocks at rest and lets units through only in the middle of its turn
 function rotGap(o){return o>.3&&o<.7;}
 function isOpen(d,s){
  if(d.hp&&s.hp<=0&&(d.kind==='break'||d.kind==='panel'||d.kind==='toggle'))return true;
  if(d.kind==='rotate')return rotGap(s.o);
  if(d.kind==='break'||d.kind==='panel')return false;
  return s.o>=.97;
 }
 function reset(map,st){const L=list(map);for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s)continue;s.cd=0;s.hp=d.hp||0;
  if(d.kind==='toggle'){s.o=s.tgt=d.open0===0?0:1;}else{s.o=0;s.tgt=0;}}}
 function newState(map){const st=list(map).map(()=>({o:0,hp:0,tgt:0,cd:0}));reset(map,st);return st;}
 // local frame of a door (u = along width, v = across thickness)
 function frame(d){const a=ang(d),ux=Math.cos(a),uz=Math.sin(a);return {ux,uz,vx:-uz,vz:ux};}
 // blocking box of one door at its current state: auto doors slide one panel along u, shutters rise into the lintel
 function box(d,s){const F=frame(d),o=s&&s.o||0,off=d.kind==='auto'?o*(d.w+T*.5):0,y0=d.y+(d.kind==='toggle'?o*d.h:0);
  return {cx:d.x+F.ux*off,cz:d.z+F.uz*off,ux:F.ux,uz:F.uz,vx:F.vx,vz:F.vz,hw:d.w/2,ht:T/2,y0,y1:d.y+d.h+(d.kind==='toggle'?o*d.h:0)};}
 function overlapsBox(b,x,z,r,y,h){
  if(y+h<=b.y0||y>=b.y1)return false;
  const dx=x-b.cx,dz=z-b.cz,u=dx*b.ux+dz*b.uz,v=dx*b.vx+dz*b.vz;
  const du=Math.max(0,Math.abs(u)-b.hw),dv=Math.max(0,Math.abs(v)-b.ht);
  return du*du+dv*dv<r*r;
 }
 function blocks(d,s){if(d.kind==='panel')return false;return !isOpen(d,s);}
 function blocked(map,st,x,z,r,y,h){
  if(!st||!list(map).length)return false;r=r==null?.45:r;h=h==null?1.8:h;
  const L=list(map);
  for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s||!blocks(d,s))continue;if(overlapsBox(box(d,s),x,z,r,y,h))return true;}
  return false;
 }
 // ray vs the closed door boxes: {distance, id} of the nearest hit, or null (Bind's exit doors let gunfire through)
 function ray(map,st,ox,oy,oz,dx,dy,dz,max){
  if(!st||!list(map).length)return null;max=max==null?200:max;const L=list(map);let best=null,bd=max;
  for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s||d.shots===false)continue;
   if(d.kind==='panel'?s.hp<=0:isOpen(d,s))continue;
   const b=box(d,s);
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
 function near(map,st,x,z,r,y){if(!st)return null;const L=list(map);let best=null,bd=1e9;const rr=r==null?2.2:r;
  for(let i=0;i<L.length;i++){const d=L[i];if(!canUse(d,st[i]))continue;const dx=x-d.x,dz=z-d.z,dist=Math.hypot(dx,dz);if(dist>d.w/2+rr)continue;if(y!=null&&(y<d.y-1||y>d.y+d.h+1))continue;if(dist<bd){bd=dist;best=d;}}
  return best;
 }
 function toggle(map,st,id){const d=door(map,id);if(!d)return false;const s=st[list(map).indexOf(d)];if(!canUse(d,s))return false;s.tgt=s.tgt>.5?0:1;return true;}
 function setOpen(map,st,id,open){const d=door(map,id);if(!d)return false;const s=st[list(map).indexOf(d)];if(!s)return false;if(d.kind==='toggle'){s.tgt=open?1:0;s.o=open?1:0;}else if(d.kind==='rotate'){s.o=open?.5:0;s.tgt=open?.5:0;}return true;}
 function damage(map,st,id,amount){const d=door(map,id);if(!d||!d.hp||!(d.kind==='break'||d.kind==='panel'||d.kind==='toggle'))return false;const s=st[list(map).indexOf(d)];if(!s||s.hp<=0)return false;s.hp=Math.max(0,s.hp-Math.max(0,amount||0));return true;}
 function dead(s){return !!s&&s.hp<=0;}
 function sideOf(d,F,u){return (u.x-d.x)*F.vx+(u.z-d.z)*F.vz;}
 function live(u){return !!u&&u.hp!==0&&u.alive!==false;}
 // a unit standing in the doorway keeps a closing door from shutting on it (no unit is ever trapped inside a slab)
 function occupied(d,units){const b=box(d,{o:0});for(const u of units||[]){if(!live(u))continue;const y=u.y==null?d.y:u.y;if(overlapsBox(b,u.x,u.z,.47,y,1.8))return true;}return false;}
 // one tick: auto doors react to units and animate; operated doors run toward tgt (tt seconds end to end)
 // units: [{x,y,z}] of live units (the player, allies, bots; the server passes its units)
 function step(map,st,units,dt){
  if(!st||!dt||dt<=0)return false;const L=list(map);let ch=false;
  for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s)continue;
   if(d.kind==='auto'){
    if(s.cd>0)s.cd=Math.max(0,s.cd-dt);
    let nearUnit=false;const F=frame(d),rr=d.w/2+2.2;
    for(const u of units||[]){if(!live(u))continue;const dx=u.x-d.x,dz=u.z-d.z;if(dx*dx+dz*dz>rr*rr)continue;const y=u.y==null?d.y:u.y;if(y<d.y-1.2||y>d.y+d.h+1.2)continue;if(d.side&&sideOf(d,F,u)*d.side<=0)continue;nearUnit=true;break;}
    if(nearUnit){s.tgt=1;s.cd=1.2;}else if(s.cd<=0&&!occupied(d,units)){s.tgt=0;}
    const rate=s.tgt>s.o?3.2:2.4,no=clamp(s.o+(s.tgt>s.o?rate*dt:-rate*dt));if(no!==s.o){s.o=no;ch=true;}
   }else if(operated(d)){
    if(s.o!==s.tgt){const rate=1/(d.tt||3);let no=s.tgt>s.o?Math.min(s.tgt,s.o+rate*dt):Math.max(s.tgt,s.o-rate*dt);
     if(isOpen(d,s)&&!isOpen(d,{o:no,hp:s.hp})&&occupied(d,units))no=s.o;
     if(no!==s.o){s.o=no;ch=true;}}
   }
  }
  return ch;
 }
 // bots: a bot at a closed door it walks into presses its switch (shutters / rotating doors at rest) or shoots it
 // down (destructible doors: dps), so a door never traps a bot's route; one-way and closing doors it waits on
 function assist(map,st,bots,dt){
  if(!st||!bots||!bots.length)return false;const L=list(map);let ch=false;
  for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s||!blocks(d,s))continue;const F=frame(d);
   for(const u of bots){if(!live(u))continue;const dx=u.x-d.x,dz=u.z-d.z,along=Math.abs(dx*F.ux+dz*F.uz),across=Math.abs(dx*F.vx+dz*F.vz);
    if(along>d.w/2+.6||across>1.6)continue;const y=u.y==null?d.y:u.y;if(y<d.y-1.2||y>d.y+d.h)continue;
    if(operated(d)){if(canUse(d,s)){if(d.kind==='rotate'||s.tgt<.5){s.tgt=d.kind==='rotate'?(s.o>.5?0:1):1;ch=true;}}}
    else if(d.kind==='break'&&dt>0){s.hp=Math.max(0,s.hp-150*dt);ch=true;}
    break;}
  }
  return ch;
 }
 function clamp(v){return v<0?0:v>1?1:v;}
 function rows(map,st){const L=list(map),R=[];if(!st)return R;for(let i=0;i<L.length&&i<st.length;i++)R.push([L[i].id,+st[i].o.toFixed(3),Math.ceil(st[i].hp)]);return R;}
 function apply(map,st,rows){
  if(!st||!rows)return false;const L=list(map);let ch=false;
  for(const r of rows){if(!Array.isArray(r)||r.length<3)continue;const i=L.findIndex(d=>d.id===r[0]);if(i<0||!st[i])continue;const s=st[i],o=clamp(+r[1]||0),hp=r[2]|0;if(s.o!==o||s.hp!==hp){s.o=o;s.tgt=o;s.hp=hp;ch=true;}}
  return ch;
 }
 return {DATA,T,list,has,door,newState,reset,blocked,ray,hit,near,toggle,setOpen,damage,dead,step,assist,rows,apply,box,frame,isOpen,canUse};
});
