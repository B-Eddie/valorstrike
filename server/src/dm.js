// Deathmatch with agent abilities and ultimates, matching the offline page's DM (index.html dmStart0 / dmTick):
// free-for-all first to 40 kills or 540 s, the base Simulation respawn / health-pack rules, and the kit on:
//  - opening charges are full (tdmAb at match start);
//  - every 40 s all charges refill to full for every unit (DM.abT = 40, "Ability charges refilled");
//  - ult points come from kills only (+1 per kill, jUlt), no TDM points / orbs / cooldown table;
//  - Jett / Phoenix / Raze signature charges also refill after 2 kills while empty (jKill).
// No buy phase, rounds, Spike, spawn rooms, loadout armour or TDM orbs.
import {TdmSimulation} from './tdm.js';
import {Simulation} from './simulation.js';
import {initAbilities,tickAbilities,gainUlt} from './abilities.js';
import kits from './kits.json' with {type:'json'};
const K=u=>kits[u.agent]||kits.Jett;
const SIG2=new Set(['Jett','Phoenix','Raze']);
export const DM_REFILL=40;
export function dmAbInit(u){const A=u.ability;if(!A)return;const M=K(u).mx||{};A.c=M.c||0;A.q=M.q||0;if(M.e!=null)A.e=M.e;A.ult=0;A.tp=0;A.tdUlt=0;A.rechargeAt=0;A.signatureKills=0;A.tdp={};A.dmKills=u.kills||0;A.dmSigKills=0;}
export function dmAbTick(sim,dt){
 sim.dmAbT=(sim.dmAbT??DM_REFILL)-dt;const refill=sim.dmAbT<=1e-9;if(refill)sim.dmAbT=DM_REFILL;
 for(const u of sim.units){const A=u.ability;if(!A)continue;const M=K(u).mx||{};
  const dk=(u.kills||0)-(A.dmKills??0);A.dmKills=u.kills||0;
  if(dk>0){gainUlt(u,dk);if(SIG2.has(u.agent)&&(A.e||0)<1){A.dmSigKills=(A.dmSigKills||0)+dk;if(A.dmSigKills>=2){A.e=1;A.dmSigKills=0;}}}
  A.rechargeAt=0;A.signatureKills=0;A.tp=0;
  if(refill){A.c=M.c||0;A.q=M.q||0;if(M.e!=null)A.e=M.e;}
 }
}
export class DmSimulation extends TdmSimulation{
 constructor(world,mode='dm',map='ascent',random=Math.random){super(world,'dm',map,random);this.mode='dm';this.gm='dm';this.spawnRooms=false;this.tdmOrbs=false;this.loadoutArmor=false;this.matchLen=540;this.remaining=540;this.maxKills=40;this.scores=[0,0];this.dmAbT=DM_REFILL;}
 add(...args){const u=super.add(...args);dmAbInit(u);return u;}
 start(fill=true){super.start(fill);this.scores=[0,0];this.dmAbT=DM_REFILL;for(const u of this.units)dmAbInit(u);}
 spawn(u){Simulation.prototype.spawn.call(this,u);}
 step(dt){if(this.phase!=='game')return;Simulation.prototype.step.call(this,dt);if(this.phase==='game'){tickAbilities(this,dt);dmAbTick(this,dt);}}
 snapshot(){const s=super.snapshot();delete s.ts;delete s.tuo;delete s.tuz;delete s.trm;return s;}
 roundState(u){const r=super.roundState(u);delete r.tp;delete r.uc;delete r.room;r.tab=1;r.tl=this.remaining;return r;}
}
