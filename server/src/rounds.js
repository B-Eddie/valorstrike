// Round-based online modes: Retake 3v3, Rifle 2v2 and Operator Duel 1v1.
// The server owns rounds, buy phase, elimination, round wins, weapons and bot seats. Round state rides in the skm
// snapshot block (same wire shape as Skirmish 1v1) so the page's round HUD and end screen reuse it.
import {Simulation,weapons,reserveOf} from './simulation.js';
const SIDE=['Classic','Shorty','Frenzy','Ghost','Bandit','Sheriff'];
export const ROUND_RULES=Object.freeze({
 retake:{teams:3,win:4,seconds:480,kit:{pri:'Vandal',sec:'Classic'},guns:null,buy:5,end:3,cap:1200,forfeit:60,loadHold:20},
 rifle:{teams:2,win:5,seconds:420,kit:{pri:'Vandal',sec:'Classic'},guns:['Vandal','Phantom','Knife'],buy:3,end:3,cap:1200,forfeit:60,loadHold:20},
 duel:{teams:1,win:5,seconds:300,kit:{pri:'Operator',sec:'Knife'},guns:['Operator','Knife'],buy:0,end:3,cap:1200,forfeit:60,loadHold:20}
});
export const ROUND_MODES=Object.freeze(['retake','rifle','duel']);
const BOT_NAMES=['Sage','Omen','Raze','Sova','Breach','Phoenix','Cypher','Skye','Killjoy','Gekko'];
export class RoundSimulation extends Simulation{
 constructor(world,mode='retake',map='ascent',random=Math.random){
  super(world,'skm',map,random);
  const R=ROUND_RULES[mode]||ROUND_RULES.retake;
  this.gm=mode;this.roundMode=mode;this.rules=R;this.teamSize=R.teams;
  this.maxHumans=R.teams*2;this.minHumans=1;this.noBots=false;this.tdmAbil=false;
  this.matchLen=R.seconds;this.remaining=R.seconds;this.maxKills=Infinity;this.roundWin=R.win;
  this.guns=R.guns;this.skm=this.fresh();
 }
 fresh(){return {r:0,sc:[0,0],ph:'room',t:0,lw:-1,why:'',at:0,waitAt:0,ld:0};}
 add(name,agent='Jett',human=true,want=null){
  if(human&&this.units.filter(u=>u.human).length>=this.maxHumans)throw Error('full');
  const n0=this.units.filter(u=>u.team===0).length,n1=this.units.filter(u=>u.team===1).length;
  const team=(want===0||want===1)&&((want===0?n0:n1)<this.teamSize)?want:n0<=n1&&n0<this.teamSize?0:n1<this.teamSize?1:n0<=n1?0:1;
  if((team===0?n0:n1)>=this.teamSize)throw Error('full');
  const u=Simulation.prototype.add.call(this,name,agent,human,team);
  u.kit=u.kit||{...this.rules.kit};return u;
 }
 start(fill=true){
  if(fill&&!this.noBots){
   for(const name of BOT_NAMES){
    const counts=[0,1].map(t=>this.units.filter(u=>u.team===t).length);
    if(counts[0]>=this.teamSize&&counts[1]>=this.teamSize)break;
    const team=counts[0]<=counts[1]&&counts[0]<this.teamSize?0:1;
    if(counts[team]>=this.teamSize)continue;
    const u=Simulation.prototype.add.call(this,'Bot '+name,name,false,team);u.kit={...this.rules.kit};
   }
  }
  this.skm=this.fresh();Simulation.prototype.start.call(this,false);this.remaining=this.matchLen;this.newRound();
 }
 newRound(){const S=this.skm;S.r++;S.ph='buy';S.t=this.gm==='duel'?0:this.rules.buy;S.at=this.time;S.lw=-1;S.why='';this.roundSpawn=true;try{for(const u of this.units)this.spawn(u);}finally{this.roundSpawn=false;}}
 spawn(u){const S=this.skm;if(this.phase==='game'&&!this.roundSpawn&&!u.alive&&S&&!['buy','wait'].includes(S.ph)){u.respawnAt=Infinity;return;}
  u.kit=u.kit||{...this.rules.kit};u.weapon=u.kit.pri&&weapons[u.kit.pri]?u.kit.pri:u.kit.sec;Simulation.prototype.spawn.call(this,u);
  const inv={},res={};for(const w of [u.kit.pri,u.kit.sec])if(w&&weapons[w]){inv[w]=weapons[w].magazineSize;res[w]=reserveOf(w);}
  u.inventory=inv;u.reserves=res;u.ammo=inv[u.weapon];u.reserve=res[u.weapon];u.reloadAt=0;u.armor=50;u.rgn=null;u.protectedUntil=0;u.respawnAt=Infinity;}
 command(u,m){
  const t=m?.t;if(['buy','sell','pick','dropw','drop','ab','blade'].includes(t))return false;
  if(t==='equip'&&typeof m.w==='string'){
   if(!Object.hasOwn(weapons,m.w)||weapons[m.w].abilityOnly)return false;
   if(this.guns&&!this.guns.includes(m.w))return false;
   if(this.gm!=='duel'&&this.skm.ph!=='buy')return false;
   const slot=this.gm==='duel'?(m.w==='Knife'?'sec':'pri'):(SIDE.includes(m.w)?'sec':'pri');
   u.kit=u.kit||{...this.rules.kit};u.kit[slot]=m.w;
   u.inventory=u.inventory||{};u.reserves=u.reserves||{};
   for(const w of Object.keys(u.inventory))if(!Object.values(u.kit).includes(w)){delete u.inventory[w];delete u.reserves[w];}
   u.inventory[m.w]=weapons[m.w].magazineSize;u.reserves[m.w]=reserveOf(m.w);
   return Simulation.prototype.command.call(this,u,{t:'equip',w:m.w});
  }
  return Simulation.prototype.command.call(this,u,m);
 }
 fire(u){if(this.skm.ph!=='live')return false;return Simulation.prototype.fire.call(this,u);}
 alive(t){return this.units.some(u=>u.team===t&&u.alive);}
 endRound(w){const S=this.skm;S.ph='end';S.t=this.rules.end;S.lw=w;if(w===0||w===1){S.sc[w]++;S.why='eliminated';}else S.why='draw';if(Math.max(...S.sc)>=this.roundWin){this.phase='post';S.ph='over';}}
 step(dt){if(this.phase!=='game')return Simulation.prototype.step.call(this,dt);const S=this.skm,d=Math.min(.05,Math.max(0,dt));
  const empty=[0,1].filter(t=>!this.units.some(u=>u.team===t));
  if(empty.length&&S.ph!=='wait'){S.ph='wait';S.waitAt=this.time;S.t=this.rules.forfeit;}else if(!empty.length&&S.ph==='wait')this.newRound();
  if(S.ph==='buy'){const w=this.units.some(u=>u.loading)?this.rules.loadHold-(this.time-S.at):0;S.ld=w>0?w:0;if(!(S.ld>0))S.t-=d;for(const u of this.units)if(u.input)u.input={...u.input,forward:0,side:0,fire:false};if(S.t<=0){S.ph='live';S.t=0;}}
  Simulation.prototype.step.call(this,dt);for(const u of this.units)if(!u.alive)u.respawnAt=Infinity;
  if(this.phase==='game'){
   if(S.ph==='wait'){S.t=Math.max(0,this.rules.forfeit-(this.time-S.waitAt));if(S.t<=0){const t=[0,1].find(t=>!empty.includes(t));if(t!==undefined){S.sc[t]=Math.max(S.sc[t],this.roundWin);S.lw=t;}S.why='forfeit';S.ph='over';this.phase='post';}}
   else if(S.ph==='live'){const a0=this.alive(0),a1=this.alive(1);if(!a0||!a1)this.endRound(a0?0:a1?1:-1);}
   else if(S.ph==='end'){S.t-=d;if(S.t<=0)this.newRound();}
  }else if(this.phase==='post'&&S.ph!=='over'){S.ph='over';}
  this.scores=[...S.sc];
 }
 snapshot(){const s=Simulation.prototype.snapshot.call(this),S=this.skm;s.skm={r:S.r,sc:[...S.sc],win:this.roundWin,ph:S.ph,t:Math.max(0,Math.round(S.t*10)/10),lw:S.lw,why:S.why};if(S.ph==='buy'&&S.ld>0)s.skm.ld=Math.max(.1,Math.round(S.ld*10)/10);return s;}
}
export function roundSim(world,mode,map,random){return new RoundSimulation(world,mode,map,random);}
