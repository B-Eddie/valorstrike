// Bot-round fall survey: full five-a-side Spike rounds of server bots (one idle human seat, the rest bots) on each map,
// logging any living unit that ends up more than DROP m (default 3) below every playable nav floor within 1.5 m of it
// (or below the map's lowest nav floor): the unit fell through the floor. Reports map, seed, time, position, the
// unit's last good position and its velocity.
// Usage: node tools/eval-round-falls.mjs [seconds] [seeds] [maps...]
import fs from 'node:fs';import {loadWorld} from '../src/world.js';import {SpikeSimulation} from '../src/spike.js';
process.chdir(new URL('..',import.meta.url).pathname);
const MAPS=['ascent','bind','breeze','haven','split','lotus','sunset','icebox','pearl','fracture','abyss'],DROP=+process.env.DROP||3;
const assets={fetch:async r=>new Response(await fs.promises.readFile('public'+new URL(r.url).pathname))};
const secs=+process.argv[2]||240,seeds=+process.argv[3]||2,maps=process.argv.slice(4).length?process.argv.slice(4):MAPS;let total=0;
for(const key of maps){const w=await loadWorld(assets,key),N=w.nav.nodes,cell=new Map();let minNav=Infinity;
 for(const i of w.playable){const n=N[i];minNav=Math.min(minNav,n[1]);const k=Math.floor(n[0])+','+Math.floor(n[2]);(cell.get(k)||cell.set(k,[]).get(k)).push(n);}
 const navLow=(x,z)=>{let m=Infinity;const fx=Math.floor(x),fz=Math.floor(z);for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(const n of cell.get((fx+dx)+','+(fz+dz))||[])if(Math.hypot(n[0]-x,n[2]-z)<=1.5)m=Math.min(m,n[1]);return m;};
 let falls=0;
 for(let seed=1;seed<=seeds;seed++){let r=seed*9973;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;const s=new SpikeSimulation(w,'five',key,rnd);const h=s.add('idle');s.start(true);
  const last=new Map(),flagged=new Set();
  for(let t=0;t<secs;t+=.05){h.hp=Math.max(h.hp,1);s.step(.05);
   for(const u of s.units){if(!u.alive||u===h)continue;const lo=navLow(u.x,u.z),bad=u.y<Math.min(lo===Infinity?minNav:lo,minNav+50)-DROP||u.y<minNav-DROP;
    if(!bad){last.set(u.id,[u.x,u.y,u.z].map(v=>+v.toFixed(2)));flagged.delete(u.id);continue;}
    if(flagged.has(u.id))continue;flagged.add(u.id);falls++;total++;
    console.log('  FALL',key,'seed',seed,'t',t.toFixed(2),'round',s.round,u.name,'at',[u.x,u.y,u.z].map(v=>+v.toFixed(2)).join(),'navLow',lo===Infinity?'none':lo.toFixed(2),'last',(last.get(u.id)||[]).join(),'v',[u.vx||0,u.vy||0,u.vz||0].map(v=>+(+v).toFixed(2)).join(),'air',!!u.air);}}}
 console.log(key,'seconds',secs,'seeds',seeds,'falls',falls);}
console.log('TOTAL falls',total);
