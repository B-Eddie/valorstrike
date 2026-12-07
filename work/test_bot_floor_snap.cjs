// Bots falling under the floor (user, 7 Dec 2026: "either bots are falling under floor or its because parts of the floor dont
// have collision"). The page's bot floor snap (nmGroundUnits, and the ally loop's groundAt) was one ray under the capsule centre
// (nmHeight), so a page bot walking a nav edge over a crack between collision pieces / a steep sliver snapped 1-10 m down (or 10 m
// into nothing, then on down every frame). Collision floors were not missing (server/tools/map-collision-patch.mjs WRITE=0: no
// render-floor clusters without collision on any of the 11 maps); the server's bots stand on the motor's footprint support and
// never fell (server/tools/eval-round-falls.mjs: 0 falls). nmUnitFloor is that support for the page's bots.
//  1. nmUnitFloor / NM_UF4 are the same text in work/native_maps_runtime.js and the generated index.html, and all three bot floor snaps
//     (nmGroundUnits, the ally loop, bcTick) use it.
//  2. Every flat nav edge between playable nodes on all 11 maps (server world = the page's collision), walked in 0.1 m moves gated
//     by the page's blocked() rule: the old centre snap drops a unit more than 1 m below the edge (the repro), nmUnitFloor never does.
//  3. Synthetic: a unit walking off a real ledge still lands on the floor below; over nothing at all it keeps its height.
//   node work/test_bot_floor_snap.cjs   (MAPS=ascent,icebox to limit)
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),src=fs.readFileSync(path.join(root,'work/native_maps_runtime.js'),'utf8');
const line=(s,k)=>{const i=s.indexOf(k);assert(i>=0,'missing '+k);assert.equal(s.indexOf(k,i+1),-1,'once: '+k);return s.slice(i,s.indexOf('\n',i));};
const code=line(html,'const NM_UF4=')+'\n'+line(html,'function nmUnitFloor(C,x,z,y)');
assert.equal(line(src,'const NM_UF4='),line(html,'const NM_UF4='),'NM_UF4 mirrored');assert.equal(line(src,'function nmUnitFloor(C,x,z,y)'),line(html,'function nmUnitFloor(C,x,z,y)'),'nmUnitFloor mirrored');
for(const s of [html,src])assert.ok(line(s,'function nmGroundUnits()').includes('p.y=nmUnitFloor(C,p.x,p.z,p.y);'),'enemy bot snap uses nmUnitFloor');
assert.ok((i=>html.slice(html.lastIndexOf('\n',i)+1,html.indexOf('\n',i)))(html.indexOf('// bots stand on box tops / ledges like the player')).includes('q.y = C5 ? nmUnitFloor(C5, q.x, q.z, q.y)'),'bcTick bot snap uses nmUnitFloor');
assert.ok((i=>html.slice(html.lastIndexOf('\n',i)+1,html.indexOf('\n',i)))(html.indexOf('// allies climb steps like bots')).includes('p.y = C5 ? nmUnitFloor(C5, p.x, p.z, p.y)'),'ally snap uses nmUnitFloor');
const make=nmHeight=>new Function('nmHeight',code+'\nreturn nmUnitFloor;')(nmHeight);
// 3. synthetic floors: a 2 m ledge (x < 0 at y 2, x >= 0 at y 0), and nothing at all past x > 10 (nmHeight's last resort, reference - 10)
{const H=(C,x,z,y)=>{const top=y+.32;if(x>10)return y-10;if(x<0&&top>=2)return 2;return 0;},uf=make(H);let y=2;
 for(let x=-1;x<=1.001;x+=.05)y=uf(null,x,0,y);assert.equal(y,0,'walked off the ledge: lands on the floor below');
 y=2;y=uf(null,-.1,0,y);assert.equal(y,2,'centre still on the ledge');y=uf(null,.25,0,y);assert.equal(y,2,'centre 0.25 m past the lip: the footprint still stands on it');
 assert.equal(uf(null,11,0,5),5,'nothing below: keeps its height');assert.equal(uf(null,5,0,.2),0,'a 0.2 m step down: the centre ray');}
const MAPS=(process.env.MAPS||'ascent,bind,breeze,haven,split,lotus,sunset,icebox,pearl,fracture,abyss').split(',');
(async()=>{const {loadWorld}=await import(path.join(root,'server/src/world.js'));process.chdir(path.join(root,'server'));
 const assets={fetch:async r=>new Response(await fs.promises.readFile('public'+new URL(r.url).pathname))};let oldTotal=0;const out=[];
 for(const key of MAPS){const w=await loadWorld(assets,key),N=w.nav.nodes,nmH=(C,x,z,y)=>w.ground(x,z,y),uf=make(nmH),centre=(x,z,y)=>w.ground(x,z,y+.01),neu=(x,z,y)=>uf(null,x,z,y);
  const pageBlocked=(x,z,r,y)=>{if(!w.blocked(x,z,r,y,1.8))return false;const f=w.ground(x,z,y+.32);return !(f<=y+.32&&!w.blocked(x,z,r,y+.32,1.8));};
  const walk=snap=>{let drops=0,first=null;for(const a of w.playable)for(const b of w.nav.adj[a]){if(!w.allowed.has(b)||Math.abs(N[b][1]-N[a][1])>.5)continue;const A=N[a],B=N[b],l=Math.hypot(B[0]-A[0],B[2]-A[2]),s=Math.max(1,Math.ceil(l/.1)),lo=Math.min(A[1],B[1]);let y=snap(A[0],A[2],A[1]);
    for(let k=1;k<=s;k++){const t=k/s,x=A[0]+(B[0]-A[0])*t,z=A[2]+(B[2]-A[2])*t;if(pageBlocked(x,z,.45,y))break;y=snap(x,z,y);if(y<lo-1){drops++;first=first||[+x.toFixed(2),+y.toFixed(2),+z.toFixed(2),'nav',lo];break;}}}return {drops,first};};
  const o=walk(centre),n=walk(neu);oldTotal+=o.drops;out.push(key+' '+o.drops+'->'+n.drops);
  assert.equal(n.drops,0,key+': nmUnitFloor dropped a unit through the floor at '+JSON.stringify(n.first));}
 if(MAPS.length>=9)assert.ok(oldTotal>50,'the repro still finds the old centre snap falling ('+oldTotal+')');
 console.log('Bot floor snap (nmUnitFloor = motor floorNear support): flat nav edges, page blocked() gating, old centre snap -> nmUnitFloor drops >1 m:',out.join(', '),'; ledge drop lands, void keeps height, mirrored, all three bot snaps use it');})().catch(e=>{console.error(e);process.exit(1);});
