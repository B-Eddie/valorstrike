// Neon Relay Bolt (wiki.playvalorant.com/Relay_Bolt): thrown instantly, bounces once, and on EACH surface impact a concussive
// zone forms on the floor under it after a 1.0 s windup (v11.00): 5 m, 2.5 s concuss (v11.08), friendly fire yes (the caster
// too), through terrain. Also: the generic 'blast' row status payload (concuss / suppress / vulnerable / hinder / detain) lands.
// Run: node test-relay-bolt.js
import assert from 'node:assert';
import SovaBolt from '../vendor/sova-bolt.cjs';
import {A18,cast18} from './src/agents18.js';
import {initAbilities,tickAbilities} from './src/abilities.js';

// a wall at x = 10 (facing -x), a thin wall at x = 3 (z > 2 only, so it blocks the line from the bounce zone to a unit
// standing behind it but not the bolt), flat floor y = 0
const rayN=(o,d,m)=>{let best=null;const hit=(t,n)=>{if(t>=0&&t<=m&&(!best||t<best.distance))best={distance:t,normal:n};};
 if(d[0]>0&&o[0]<10)hit((10-o[0])/d[0],[-1,0,0]);
 if(Math.abs(d[0])>1e-9){const t=(3-o[0])/d[0],z=o[2]+d[2]*t;if(z>2&&o[0]!==3)hit(t,[d[0]>0?-1:1,0,0]);}
 return best;};
const world={ray:(o,d,m)=>{const h=rayN(o,d,m);return h?h.distance:Infinity;},rayN,ground:()=>0,blocked:()=>false,near:()=>0,nav:{nodes:[[0,0,0]]}};
const mkSim=()=>({time:0,effects:[],castEvents:[],units:[],world,effectSeq:0,events:[],scores:{},mode:'spike'});
const mk=(agent,team,id,x,z=0)=>({id,agent,team,alive:true,human:false,x,y:0,z,look:0,pitch:0,ch:0,hp:100,mx:100,armor:0,name:agent+id,ability:null,kills:0,deaths:0,credits:0,input:{},vx:0,vz:0});

// shared flight: one bounce off the wall, two impacts, the zone on the floor under each
{const R=SovaBolt.relay([0,1.6,0],[1,0,0],rayN,()=>0);
 assert.equal(R.hits.length,2,'bounce + final impact');
 assert.ok(Math.abs(R.hits[0].p[0]-10)<.1,'first impact on the wall');assert.equal(R.hits[0].g[1],0,'zone on the floor under the wall impact');
 assert.ok(R.hits[1].p[0]<10&&R.hits[1].t>R.hits[0].t,'comes back off the wall');assert.equal(R.hits[1].g[1],0);
 const R2=SovaBolt.relay([0,1.6,0],[1,0,0],rayN,()=>0);assert.deepStrictEqual(R2.hits,R.hits,'deterministic');
 const up=SovaBolt.relay([0,1.6,0],[0,1,0],null,()=>-Infinity);assert.equal(up.hits.length,0,'no surface within 5 s: no blast');}

// server: two rows at impact + 1.0 s; everyone in 5 m is concussed 2.5 s (enemy, ally, the caster, through a wall); outside not
{const s=mkSim(),neon=mk('Neon',0,1,0),R=SovaBolt.relay([0,1.6,0],[1,0,0],rayN,()=>0),b=R.hits[0].g,f=R.hits[1].g;
 const foe=mk('Jett',1,2,b[0]-1),ally=mk('Sage',0,3,b[0]-2,.5),walled=mk('Reyna',1,4,2.5,3.5),far=mk('Omen',1,5,25,10);
 assert.ok(Math.hypot(walled.x-f[0],walled.z-f[2])<5,'walled unit inside the final zone');
 s.units=[neon,foe,ally,walled,far];for(const u of s.units)initAbilities(u,true);neon.ability.q=1;
 assert.equal(cast18(s,neon,{k:'q'},[0,1.6,0],[1,0,0]),true);assert.equal(neon.ability.q,0,'one charge (v8.11)');
 const rows=s.effects.filter(e=>e.kind==='blast'&&e.ag==='Neon');assert.equal(rows.length,2,'one blast row per impact');
 assert.ok(Math.abs(rows[0].at-(R.hits[0].t+A18.relay.wind))<1e-9&&Math.abs(rows[1].at-(R.hits[1].t+A18.relay.wind))<1e-9,'1.0 s windup after each impact');
 assert.deepStrictEqual(rows.map(e=>e.p[1]),[0,0],'zones on the floor');assert.equal(rows[0].radius,5);
 const at=rows.map(e=>e.at);/* dnLinger sets e.at = Infinity once it fires */
 const tick=n=>{for(let i=0;i<n;i++){s.time+=.01;tickAbilities(s,.01);}};
 while(s.time<at[0]-.02)tick(1);assert.ok(!(foe.concussUntil>s.time),'nothing before the windup ends');
 tick(4);const t1=s.time;
 assert.ok(foe.concussUntil>t1&&Math.abs(foe.concussUntil-(at[0]+2.5))<.02,'enemy concussed 2.5 s');
 assert.ok(foe.slowUntil>=foe.concussUntil-1e-9,'concuss slows (wiki: severely slowed)');
 assert.ok(ally.concussUntil>t1,'friendly fire: ally concussed');
 while(s.time<at[1]+.03)tick(1);
 assert.ok(neon.concussUntil>s.time||Math.hypot(neon.x-f[0],neon.z-f[2])>=5,'caster concussed when inside');
 assert.ok(walled.concussUntil>s.time,'through terrain');assert.ok(!(far.concussUntil>0),'outside the radius: no concuss');}

// generic blast payload: enemies only with line of sight
{const s=mkSim(),kay=mk('KAY/O',0,1,0),foe=mk('Jett',1,2,0,-14),mate=mk('Sage',0,3,1,-14);s.units=[kay,foe,mate];for(const u of s.units)initAbilities(u,true);
 s.effects.push({id:9,kind:'blast',owner:1,ag:'Iso',team:0,p:[0,0,-14],until:1,radius:5,supp:4,vuln:4,hinder:3,detain:2,concuss:1.5,at:.1});
 for(let i=0;i<20;i++){s.time+=.01;tickAbilities(s,.01);}
 for(const k of ['suppressUntil','vulnerableUntil','hinderUntil','detainUntil','concussUntil'])assert.ok(foe[k]>s.time,'enemy '+k);
 assert.ok(!(mate.concussUntil>0)&&!(mate.suppressUntil>0),'allies untouched without e.ff');}
console.log('relay-bolt: 1 bounce, 2 floor zones at impact + 1.0 s, 5 m / 2.5 s concuss on all agents through terrain, concuss slows; blast status payload lands');
