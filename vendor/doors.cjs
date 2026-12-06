// Interactive map doors for the native maps, shared by the server (spike.js world / shots) and the page
// (UMD: index.html inlines it in the BOT VARIETY block and reads window.XDoors).
//
// Kinds, matching Valorant:
//   auto   - proximity sliding doors (Bind, Breeze, Fracture, Icebox); open for a nearby unit, close after it leaves
//   toggle - player-operated sliding doors (Ascent's two market/a-tree shutters, Sunset's switch door): USE to toggle
//   swing  - player-operated swinging doors (Lotus A / C): USE to toggle, drawn rotating on a hinge
//   break  - destructible doors (Abyss A Vent) and Lotus's breakable wall: bullets take HP, at 0 they are gone
//   panel  - bullet-only destructible panels (Haven Mid Doors): they never block movement, only shots
//
// Each door is an oriented box: centre (x, y, z), width w along its `ax` axis (0 = x, 1 = z), thickness t across it,
// height h from the floor y. Closed, it fills the nav chokepoint and blocks movement / shots server-side and client-side.
// The positions are fitted to each map's navigation chokepoints around the real callouts (the same approach as
// spawn-barriers); w is the measured wall-to-wall opening (clamped), h the local ceiling.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.XDoors=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const T=.3; // slab thickness: the motor's capsule radius is 0.45, so a fast step cannot cross a closed door
 const DATA={
  ascent:[
   {id:'ascent-b-market', kind:'toggle', x:-31.15, y:6.09, z:-0.95, ax:0, w:3.22, h:3.05, name:'B Market'},
   {id:'ascent-a-tree', kind:'toggle', x:35.2, y:9.07, z:-18.5, ax:1, w:3.54, h:3.2, name:'A Tree'}
  ],
  bind:[
   {id:'bind-a-short', kind:'auto', x:18.86, y:7.91, z:1.72, ax:1, w:4.77, h:3.0, name:'A Short'},
   {id:'bind-b-long', kind:'auto', x:-56.76, y:7.22, z:-4.8, ax:1, w:4.66, h:2.2, name:'B Long'}
  ],
  breeze:[
   {id:'breeze-mid', kind:'auto', x:0.74, y:6.01, z:-15.24, ax:0, w:1.7, h:2.2, name:'Mid Hall'}
  ],
  fracture:[
   {id:'fracture-a-door', kind:'auto', x:26.06, y:8.93, z:10.59, ax:1, w:1.77, h:3.2, name:'A Door'}
  ],
  icebox:[
   {id:'icebox-mid-boiler', kind:'auto', x:-3.72, y:4.32, z:-18.35, ax:1, w:1.95, h:2.9, name:'Mid Boiler'},
   {id:'icebox-a-belt', kind:'auto', x:34.5, y:4.31, z:23.27, ax:1, w:4.08, h:3.0, name:'A Belt'},
   {id:'icebox-b-green', kind:'auto', x:-31.28, y:4.3, z:24.93, ax:1, w:2.11, h:2.77, name:'B Green'}
  ],
  sunset:[
   {id:'sunset-mid-courtyard', kind:'toggle', x:0.86, y:8.02, z:-1.33, ax:0, w:4.31, h:3.2, name:'Mid Courtyard'}
  ],
  abyss:[
   {id:'abyss-a-vent-1', kind:'break', x:4.27, y:12.02, z:1.54, ax:1, w:1.73, h:3.2, hp:120, name:'A Vent'},
   {id:'abyss-a-vent-2', kind:'break', x:10.75, y:12.02, z:-5.25, ax:1, w:1.73, h:3.2, hp:120, name:'A Vent'}
  ],
  haven:[
   {id:'haven-mid-1', kind:'panel', x:-25, y:5.06, z:24.25, ax:1, w:1.3, h:2.9, hp:400, name:'Mid Doors'},
   {id:'haven-mid-2', kind:'panel', x:-25, y:5.06, z:25.55, ax:1, w:1.3, h:2.9, hp:400, name:'Mid Doors'}
  ],
  lotus:[
   {id:'lotus-a-door', kind:'swing', x:43.1, y:6.3, z:-4.27, ax:1, w:2.95, h:3.1, name:'A Door'},
   {id:'lotus-c-door', kind:'swing', x:-32.42, y:4.81, z:4.26, ax:1, w:3.62, h:3.1, name:'C Door'},
   {id:'lotus-breakable', kind:'break', x:14.5, y:6.3, z:-6.75, ax:1, w:4.4, h:3.1, hp:500, name:'A Main wall'}
  ]
 };;
 const EMPTY=[];
 function list(map){return DATA[map]||EMPTY;}
 function has(map){return !!DATA[map];}
 function door(map,id){return list(map).find(d=>d.id===id)||null;}
 function isOpen(d,s){return s.o>=.97||(d.kind==='break'&&s.hp<=0)||(d.kind==='panel'&&s.hp<=0);}
 function newState(map){
  return list(map).map(d=>({o:d.kind==='auto'||d.kind==='toggle'||d.kind==='swing'?1:0, hp:d.hp||0, tgt:d.kind==='auto'?0:1, cd:0}));
 }
 // per-round reset: auto doors start open (they close once the round runs and nobody is near), operated doors open,
 // breakable / breakable panels restored to full HP and closed
 function reset(map,st){const L=list(map);for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s)continue;if(d.kind==='auto'){s.o=1;s.tgt=0;s.cd=0;}else if(d.kind==='toggle'||d.kind==='swing'){s.o=1;s.tgt=1;}else{s.o=0;s.hp=d.hp||0;}}}
 // local frame of a door (u = along width, v = across thickness)
 function frame(d){return d.ax?{ux:0,uz:1,vx:-1,vz:0}:{ux:1,uz:0,vx:0,vz:1};}
 // blocking box of one door at its current open fraction: sliding doors move one panel clear of the opening
 function box(d,s){const F=frame(d),off=(d.o<0?s.o:s.o)*(d.w+T*.5);return {cx:d.x+F.ux*off,cz:d.z+F.uz*off,ux:F.ux,uz:F.uz,vx:F.vx,vz:F.vz,hw:d.w/2,ht:T/2,y0:d.y,y1:d.y+d.h};}
 function overlapsBox(b,x,z,r,y,h){
  if(y+h<=b.y0||y>=b.y1)return false;
  const dx=x-b.cx,dz=z-b.cz,u=dx*b.ux+dz*b.uz,v=dx*b.vx+dz*b.vz;
  const du=Math.max(0,Math.abs(u)-b.hw),dv=Math.max(0,Math.abs(v)-b.ht);
  return du*du+dv*dv<r*r;
 }
 function blocked(map,st,x,z,r,y,h){
  if(!st||!list(map).length)return false;r=r==null?.45:r;h=h==null?1.8:h;
  const L=list(map);
  for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s)continue;if(d.kind==='panel'&&s.hp>0)continue;if(isOpen(d,s))continue;if(overlapsBox(box(d,s),x,z,r,y,h))return true;}
  return false;
 }
 // ray vs the open door boxes: {distance, id} of the nearest hit, or null
 function ray(map,st,ox,oy,oz,dx,dy,dz,max){
  if(!st||!list(map).length)return null;max=max==null?200:max;const L=list(map);let best=null,bd=max;
  for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s)continue;
   if(isOpen(d,s))continue;
   const b=box(d,s);
   // slab test in the door frame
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
 function canUse(d,s){return !!d&&(d.kind==='toggle'||d.kind==='swing')&&s&&s.o<1.02;}
 function near(map,st,x,z,r,y){if(!st)return null;const L=list(map);let best=null,bd=1e9;const rr=r==null?2.2:r;
  for(let i=0;i<L.length;i++){const d=L[i];if(!canUse(d,st[i]))continue;const dx=x-d.x,dz=z-d.z,dist=Math.hypot(dx,dz);if(dist>d.w/2+rr)continue;if(y!=null&&(y<d.y-1||y>d.y+d.h+1))continue;if(dist<bd){bd=dist;best=d;}}
  return best;
 }
 function toggle(map,st,id){const d=door(map,id);if(!d)return false;const s=st[list(map).indexOf(d)];if(!canUse(d,s))return false;s.tgt=s.tgt>.5?0:1;return true;}
 function setOpen(map,st,id,open){const d=door(map,id);if(!d)return false;const s=st[list(map).indexOf(d)];if(!s)return false;if(d.kind==='toggle'||d.kind==='swing'){s.tgt=open?1:0;s.o=open?1:0;}return true;}
 function damage(map,st,id,amount){const d=door(map,id);if(!d||!(d.kind==='break'||d.kind==='panel'))return false;const s=st[list(map).indexOf(d)];if(!s||s.hp<=0)return false;s.hp=Math.max(0,s.hp-Math.max(0,amount||0));return true;}
 function dead(s){return !!s&&s.hp<=0;}
 // one tick: auto doors react to units and animate; operated doors animate toward tgt
 // units: [{x,y,z}] of live units (the player, allies, bots; the server passes its units)
 function step(map,st,units,dt){
  if(!st||!dt||dt<=0)return false;const L=list(map);let ch=false;
  for(let i=0;i<L.length;i++){const d=L[i],s=st[i];if(!s)continue;
   if(d.kind==='auto'){
    if(s.cd>0)s.cd=Math.max(0,s.cd-dt);
    let nearUnit=false;
    const rr=d.w/2+2.2;
    for(const u of units||[]){if(!u||u.hp===0||u.alive===false)continue;const dx=u.x-d.x,dz=u.z-d.z;if(dx*dx+dz*dz>rr*rr)continue;const y=u.y==null?d.y:u.y;if(y<d.y-1.2||y>d.y+d.h+1.2)continue;nearUnit=true;break;}
    if(nearUnit){s.tgt=1;s.cd=1.2;}else if(s.cd<=0){s.tgt=0;}
    const rate=s.tgt>s.o?3.2:2.4,no=clamp(s.o+(s.tgt>s.o?rate*dt:-rate*dt));if(no!==s.o){s.o=no;ch=true;}
   }else if(d.kind==='toggle'||d.kind==='swing'){
    if(s.o!==s.tgt){const rate=1.8,no=clamp(s.o+(s.tgt>s.o?rate*dt:-rate*dt));s.o=no;ch=true;}
   }
  }
  return ch;
 }
 function clamp(v){return v<0?0:v>1?1:v;}
 function rows(map,st){const L=list(map),R=[];if(!st)return R;for(let i=0;i<L.length&&i<st.length;i++)R.push([L[i].id,+st[i].o.toFixed(2),st[i].hp|0]);return R;}
 function apply(map,st,rows){
  if(!st||!rows)return false;const L=list(map);let ch=false;
  for(const r of rows){if(!Array.isArray(r)||r.length<3)continue;const i=L.findIndex(d=>d.id===r[0]);if(i<0||!st[i])continue;const s=st[i],o=clamp(+r[1]||0),hp=r[2]|0;if(s.o!==o||s.hp!==hp){s.o=o;s.hp=hp;ch=true;}}
  return ch;
 }
 return {DATA,list,has,door,newState,reset,blocked,ray,hit,near,toggle,setOpen,damage,dead,step,rows,apply,box,isOpen};
});
