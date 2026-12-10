// Navigation nodes for the passages the door annex (vendor/doors.cjs ANNEX) opens: a 0.75 m grid inside each annex floor, linked
// 8-way to itself and to the existing nodes at its ends, like the exporter's nodes. Idempotent: a map whose nodes are there is left alone.
//   node work/door_nav_patch.cjs [map ...]      (default: the maps with an annex; WRITE=0 dry run)
const fs=require('fs'),path=require('path'),Doors=require('../vendor/doors.cjs');
const PASS={ // per map: the grid of the passage (x columns, z rows inside the walls, floor y), and the links to the nodes beside it
 fracture:{xs:[34.0,34.75,35.5,36.25,37.0,37.75,38.5,39.25],zs:[7.25,8.0,8.75,9.5],y:8.91,ends:[[-1,[33.25]],[1,[40.0]]]}
};
for(const key of (process.argv.slice(2).length?process.argv.slice(2):Object.keys(PASS))){
 const P=PASS[key];if(!P)continue;const f=path.join(__dirname,'../models/valorant/maps',key,'navigation.json'),nav=JSON.parse(fs.readFileSync(f,'utf8'));
 const step=nav.step||.75,near=(x,y,z)=>{let b=-1,bd=1e9;nav.nodes.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[2]-z)+Math.abs(p[1]-y);if(d<bd){bd=d;b=i;}});return bd<.05?b:-1;};
 const ids=new Map();let added=0;
 for(const x of P.xs)for(const z of P.zs){let i=near(x,P.y,z);if(i<0){i=nav.nodes.length;nav.nodes.push([x,P.y,z]);nav.adj.push([]);nav.valid.push(1);added++;}ids.set(x+','+z,i);}
 const link=(a,b)=>{if(a===b)return;if(!nav.adj[a].includes(b))nav.adj[a].push(b);if(!nav.adj[b].includes(a))nav.adj[b].push(a);};
 for(const x of P.xs)for(const z of P.zs)for(const dx of [-1,0,1])for(const dz of [-1,0,1]){if(!dx&&!dz)continue;const o=ids.get((x+dx*step)+','+(z+dz*step));if(o===undefined){const i=ids.get(x+','+z);continue;}link(ids.get(x+','+z),o);}
 // the links to the nodes beyond each end of the passage (any existing node within one grid step of an end column, +-1 row)
 for(const [dir,cols] of P.ends){const edge=dir<0?P.xs[0]:P.xs[P.xs.length-1];for(const z of P.zs){const a=ids.get(edge+','+z);nav.nodes.forEach((p,i)=>{if(ids.has(p[0]+','+p[2]))return;if(Math.abs(p[0]-(edge+dir*step))>.3||Math.abs(p[2]-z)>step+.01||Math.abs(p[1]-P.y)>.6)return;if(!nav.valid[i])return;link(a,i);});}}
 console.log(key,'added',added,'nodes ->',nav.nodes.length);
 // server/tools/spawn-zones.json is per node index (ignored when the count no longer matches): the passage is neutral ground (its neighbours are 'N'); extended here, also on a re-run
 {const zf=path.join(__dirname,'../server/tools/spawn-zones.json'),Z=JSON.parse(fs.readFileSync(zf,'utf8'));const z=Z[key];if(z&&z.nodes<nav.nodes.length&&z.zone.length===z.nodes){const nb=ids=>[...ids.values()].filter(i=>i>=z.nodes);const add=nav.nodes.length-z.nodes;z.zone+= 'N'.repeat(add);z.nodes=nav.nodes.length;if(process.env.WRITE!=='0')fs.writeFileSync(zf,JSON.stringify(Z));console.log(key,'spawn zones +',add,'neutral nodes');}}
 if(process.env.WRITE!=='0'&&added)fs.writeFileSync(f,JSON.stringify(nav));
}
