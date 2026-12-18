import {LagMetrics} from './lag-metrics.js';
import {encodeSnapshot} from './snapshot-codec.js';
import {DurableObject} from 'cloudflare:workers';
import {loadWorld} from './world.js';
import {Simulation} from './simulation.js';
import {createSim,SPIKE_VARIANTS,SOLO_MODES,ROUND_MODES} from './modes.js';
import {normDiff,DIFF_NAMES} from './difficulty.js';
import kits from './kits.json' with {type:'json'};
import {castRejectReason} from './abilities.js';
import {cleanSkins} from './skins.js';
import {fogView,fogCast} from './fog.js';
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store'},json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:CORS});
async function tokenHash(token){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))].map(n=>n.toString(16).padStart(2,'0')).join('');}
function weekKey(t=Date.now()){const d=new Date(t),day=(d.getUTCDay()+6)%7;d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-day);return d.toISOString().slice(0,10);}
const LEVEL_XP=500;const levelOf=xp=>Math.floor((xp||0)/LEVEL_XP)+1;
// Escalation ('esc') is a respawn team mode and ships with DM / TDM; Skirmish 1v1 ('skm', elimination rounds without the Spike) too. Every Spike round mode (Unrated 'five', Swiftplay, Spike Rush,
// Replication: modes.js) stays behind the ENABLE_SPIKE release gate (remaining-validation row 11).
const KEYS=['ascent','bind','haven','split','lotus','breeze','sunset','abyss','fracture','pearl','icebox'],MODES=['dm','tdm','esc','skm','surf','aim','range','retake','rifle','duel'];
const SURF_MAPS=['boreas','utopia'];
const SURF_WORLD={map:{key:'',attacker:[0,0,0],defender:[0,0,0],sites:{},callouts:[]},nav:{nodes:[],adj:[]},playable:[],allowed:new Set(),blocked:()=>false,ray:()=>Infinity,ground:()=>0};
const mapAllowed=(mode,map)=>KEYS.includes(map)||(mode==='surf'&&SURF_MAPS.includes(map));
// Competitive ('comp') is the real VALORANT 5v5 ranked queue (rank badges, RR, placements, matchmaking). It runs on the Spike
// simulation and sits behind the same ENABLE_SPIKE gate as Unrated ('five') and its variants.
function supportedModes(env){return env.ENABLE_SPIKE==='true'?[...MODES,'five','comp','premier',...SPIKE_VARIANTS]:MODES;}
// Lobby features a page may use (it falls back when a server lacks one): party leader mode / map switching ('mode'), queue countdown ('queue').
const FEATURES=['party-mode','queue','bots','agent-select','rematch','competitive','matchmaking','ranks','premier','battlepass'];
function localOrigin(origin,env){if(env.ALLOW_LOCAL_ORIGIN!=='true')return false;try{const u=new URL(origin);return u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname);}catch{return false;}}
// QA test hooks (local protocol tests ONLY): inert unless QA_TEST_HOOKS:'true' is set in the
// environment, values are range-validated, anything malformed falls back to the production
// defaults, and they are read from env alone - no client message or query parameter can reach
// them. wrangler.toml must never carry these vars (checked by test-qa-hooks.cjs).
function qaOverrides(env){const o={};if(!env||env.QA_TEST_HOOKS!=='true')return o;
 const c=Number(env.QA_CREDITS);if(Number.isInteger(c)&&c>=0&&c<=99999)o.qaCredits=c;
 const b=Number(env.QA_BUY_SECONDS);if(Number.isFinite(b)&&b>=1&&b<=120)o.qaBuy=b;
 const n=Number(env.QA_BOTS);if(Number.isInteger(n)&&n>=0&&n<=9)o.qaBots=n;
 const ul=Number(env.QA_ULT);if(Number.isInteger(ul)&&ul>=0&&ul<=9)o.qaUlt=ul;return o;}
export default {async fetch(request,env){try{const u=new URL(request.url);if(request.method==='OPTIONS')return new Response(null,{status:204,headers:CORS});if(u.pathname.startsWith('/worlds/')){const v=u.searchParams.get('v')||'',asset=await env.ASSETS.fetch(v?new Request(u.origin+u.pathname,request):request),headers=new Headers(asset.headers);headers.set('Access-Control-Allow-Origin','*');/* asset versions: ?v=<content hash from meta.json> never changes meaning, so it is cached for good; meta.json itself (no v) revalidates */if(asset.status===200&&/^[0-9a-f]{8,64}$/.test(v))headers.set('Cache-Control','public, max-age=31536000, immutable');return new Response(asset.body,{status:asset.status,headers});}if(u.pathname==='/health')return json({ok:true,version:2,authority:'input-simulation',modes:supportedModes(env),features:FEATURES});if((u.pathname==='/queue'&&(request.method==='GET'||request.method==='POST'))||(u.pathname==='/profile'&&request.method==='POST'))return env.DIRECTORY.get(env.DIRECTORY.idFromName('global')).fetch(request);if(['/premier','/battlepass','/social'].includes(u.pathname)&&(request.method==='GET'||request.method==='POST'))return env.DIRECTORY.get(env.DIRECTORY.idFromName('global')).fetch(request);if(['/rooms','/leaderboard','/profile','/stats'].includes(u.pathname)&&request.method==='GET')return env.DIRECTORY.get(env.DIRECTORY.idFromName('global')).fetch(request);if(u.pathname==='/connect'){const code=(u.searchParams.get('code')||'').toUpperCase();if(!/^[A-HJ-NP-Z2-9]{6}$/.test(code))return json({error:'Invalid room code'},400);const origin=request.headers.get('Origin');if(origin&&origin!=='https://valorstrike.vercel.app'&&!origin.endsWith('.trycloudflare.com')&&!localOrigin(origin,env))return json({error:'Origin not permitted'},403);return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);}return json({error:'Not found'},404);}catch(e){return json({error:'Service temporarily unavailable'},503);}}};
export class Directory extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.rooms=new Map();}
 static weekKey(t=Date.now()){const d=new Date(t),day=(d.getUTCDay()+6)%7;d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-day);return d.toISOString().slice(0,10);}
 static levelOf(xp){return Math.floor((xp||0)/500)+1;}
 static rankOf(rp){rp=rp||0;return rp>=2000?'Diamond':rp>=1000?'Platinum':rp>=500?'Gold':rp>=250?'Silver':rp>=100?'Bronze':'Iron';}
 static compStats(p){const crr=Math.max(0,p.compRR||0),info=p.compPlaced?compRankInfo(crr):null,played=p.compPlace||0;return {placed:!!p.compPlaced,rank:info?info.name:'Unranked',tier:info?info.tier:null,division:info?info.division:0,rr:info?info.rr:0,total:crr,icon:info?info.icon:'unranked',step:info?info.step:-1,placement:{played,needed:COMP_PLACEMENT_MATCHES,remaining:Math.max(0,COMP_PLACEMENT_MATCHES-played),points:Math.round((p.compPlacePts||0)*100)/100},matches:p.compMatches||0,wins:p.compWins||0,best:p.compBest||0,last:p.compLast||null};}
 async createProfile(request,u){const day=new Date().toISOString().slice(0,10),ip=request.headers.get('CF-Connecting-IP')||'unknown',key='signup:'+day+':'+ip,count=await this.ctx.storage.get(key)||0;if(count>=10)return json({error:'Profile creation limit reached today'},429);await this.ctx.storage.put(key,count+1);const token=crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-',''),id=crypto.randomUUID();await this.ctx.storage.put({['token:'+await tokenHash(token)]:id,['profile:'+id]:{id,name:'Agent',qa:u.searchParams.get('qa')==='1',kills:0,deaths:0,matches:0,wins:0,xp:0,level:1,weeklyXp:0,week:Directory.weekKey(),badges:[],rp:0,rankedMatches:0,rankedWins:0,compRR:0,compPlaced:false,compPlace:0,compPlacePts:0,compMatches:0,compWins:0,compBest:0,compLast:null,bpXp:0,bpTier:0,bpClaimed:[],collection:{sprays:[],cards:[],titles:[],skins:[],currency:0},premierTeam:null}});return json({token,id});}
 async socialRequest(request,u){
  const now=Date.now();let m=null;
  if(request.method==='POST'){try{m=await request.json();}catch{m=null;}}else{const sp=u.searchParams;m={action:sp.get('action')||'status',token:sp.get('token'),code:sp.get('code'),id:sp.get('id'),to:sp.get('to'),from:sp.get('from'),accept:sp.get('accept')==='1'};}
  if(!m||typeof m!=='object'||Array.isArray(m))return json({error:'Invalid social request'},400);
  const action=String(m.action||'status');
  let token=typeof m.token==='string'?m.token:'';if(!token){const h=request.headers.get('Authorization')||'';if(h.startsWith('Bearer '))token=h.slice(7);}
  if(!/^[a-f0-9]{64}$/.test(token))return json({error:'Profile not connected'},401);
  const id=await this.ctx.storage.get('token:'+await tokenHash(token));
  const p=id&&await this.ctx.storage.get('profile:'+id);
  if(!p)return json({error:'Profile not connected'},401);
  const arr=(v)=>Array.isArray(v)?v:[];
  const cleanName=(v)=>String(v==null?'':v).replace(/[<>&"]/g,'').trim().slice(0,16);
  const codeOf=(pid)=>String(pid||'').replaceAll('-','').slice(0,8).toUpperCase();
  const byCode=async(code)=>{const c=String(code||'').replace(/[^a-zA-Z0-9]/g,'').toUpperCase();if(c.length<4)return null;const list=await this.ctx.storage.list({prefix:'profile:',limit:1000});for(const [,q]of list){if(!q||q.qa)continue;const pid=String(q.id||'');if(codeOf(pid)===c.slice(0,8)||pid.replaceAll('-','').toUpperCase()===c)return q;}return null;};
  const online=(q)=>!!q&&now-(q.seen||0)<35000;
  const state=async()=>{p.friends=arr(p.friends).filter(x=>typeof x==='string');p.freqIn=arr(p.freqIn).filter(x=>x&&x.id);p.freqOut=arr(p.freqOut).filter(x=>x&&x.id);p.inv=arr(p.inv).filter(x=>x&&x.from&&now-(x.at||0)<900000);const fr=[];for(const fid of p.friends){const q=await this.ctx.storage.get('profile:'+fid);if(!q)continue;fr.push({id:fid,code:codeOf(fid),name:q.name||'Agent',online:online(q),room:typeof q.room==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(q.room)?q.room:null});}return {ok:true,me:{id:p.id,code:codeOf(p.id),name:p.name||'Agent'},friends:fr,freqIn:p.freqIn.map(x=>({id:x.id,code:codeOf(x.id),name:x.n||'Agent'})),freqOut:p.freqOut.map(x=>({id:x.id,code:codeOf(x.id),name:x.n||'Agent'})),invites:p.inv.map(x=>({from:x.from,code:x.code,mode:x.mode||'five',name:x.n||'Agent',at:x.at}))};};
  if(action==='heartbeat'||action==='status'){
    p.friends=arr(p.friends);p.freqIn=arr(p.freqIn);p.freqOut=arr(p.freqOut);p.inv=arr(p.inv);
    if(action==='heartbeat'){p.seen=now;const nm=cleanName(m.name);if(nm)p.name=nm;}
    if(typeof m.room==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(m.room))p.room=m.room;else if(m.room===null||m.room==='')delete p.room;
    await this.ctx.storage.put('profile:'+p.id,p);return json(await state());
  }
  if(action==='add'){
    const t=await byCode(m.code);
    if(!t)return json({error:'Account code not found'},404);
    if(t.id===p.id)return json({error:'That is your own account code'},400);
    p.friends=arr(p.friends);if(p.friends.includes(t.id))return json(await state());
    t.friends=arr(t.friends);t.freqIn=arr(t.freqIn);t.freqOut=arr(t.freqOut);p.freqOut=arr(p.freqOut);p.freqIn=arr(p.freqIn);
    if(t.freqOut.some(x=>x&&x.id===p.id)||p.freqIn.some(x=>x&&x.id===t.id)){
      t.freqOut=t.freqOut.filter(x=>!x||x.id!==p.id);p.freqIn=p.freqIn.filter(x=>!x||x.id!==t.id);p.freqOut=p.freqOut.filter(x=>!x||x.id!==t.id);
      if(!t.friends.includes(p.id))t.friends.push(p.id);if(!p.friends.includes(t.id))p.friends.push(t.id);
    }else{
      p.freqOut=p.freqOut.filter(x=>!x||x.id!==t.id);p.freqOut.push({id:t.id,n:t.name||'Agent',at:now});
      t.freqIn=t.freqIn.filter(x=>!x||x.id!==p.id);t.freqIn.push({id:p.id,n:p.name||'Agent',at:now});
    }
    await this.ctx.storage.put('profile:'+t.id,t);await this.ctx.storage.put('profile:'+p.id,p);return json(await state());
  }
  if(action==='respond'){
    const rid=String(m.id||'');p.freqIn=arr(p.freqIn);const req=p.freqIn.find(x=>x&&x.id===rid);
    if(!req)return json({error:'Friend request not found'},404);
    p.freqIn=p.freqIn.filter(x=>!x||x.id!==rid);
    const t=await this.ctx.storage.get('profile:'+rid);
    if(t){t.friends=arr(t.friends);t.freqOut=arr(t.freqOut).filter(x=>!x||x.id!==p.id);if(m.accept){if(!t.friends.includes(p.id))t.friends.push(p.id);p.friends=arr(p.friends);if(!p.friends.includes(rid))p.friends.push(rid);}await this.ctx.storage.put('profile:'+t.id,t);}
    await this.ctx.storage.put('profile:'+p.id,p);return json(await state());
  }
  if(action==='remove'){
    const fid=String(m.id||'');p.friends=arr(p.friends).filter(x=>x!==fid);
    const t=await this.ctx.storage.get('profile:'+fid);
    if(t){t.friends=arr(t.friends).filter(x=>x!==p.id);t.freqIn=arr(t.freqIn).filter(x=>!x||x.id!==p.id);t.freqOut=arr(t.freqOut).filter(x=>!x||x.id!==p.id);await this.ctx.storage.put('profile:'+t.id,t);}
    await this.ctx.storage.put('profile:'+p.id,p);return json(await state());
  }
  if(action==='invite'){
    const to=String(m.to||'');p.friends=arr(p.friends);if(!p.friends.includes(to))return json({error:'Add this player as a friend first'},403);
    const t=await this.ctx.storage.get('profile:'+to);if(!t)return json({error:'Friend not found'},404);
    if(!online(t))return json({error:'Friend is offline'},409);
    const code=String(m.code||'').toUpperCase();if(!/^[A-HJ-NP-Z2-9]{6}$/.test(code))return json({error:'Join or create a room first'},400);
    const mode=String(m.mode||'five').slice(0,12);
    t.inv=arr(t.inv).filter(x=>x&&now-(x.at||0)<900000&&x.from!==p.id);t.inv.push({from:p.id,n:p.name||'Agent',code,mode,at:now});t.inv=t.inv.slice(-10);
    await this.ctx.storage.put('profile:'+t.id,t);return json({ok:true});
  }
  if(action==='inviteRespond'){
    const from=String(m.from||'');p.inv=arr(p.inv);const inv=p.inv.find(x=>x&&x.from===from);
    p.inv=p.inv.filter(x=>!x||x.from!==from);await this.ctx.storage.put('profile:'+p.id,p);
    if(!inv)return json({error:'Invite not found or expired'},404);
    if(m.accept)return json({ok:true,join:inv.code,mode:inv.mode||'five',from:inv.from});
    return json({ok:true,join:null});
  }
  return json({error:'Unknown social action'},400);
 }
async fetch(request){const u=new URL(request.url);if(u.pathname==='/social')return this.socialRequest(request,u);if(u.pathname==='/queue')return this.compQueueRequest(request,u);if(u.pathname==='/premier')return this.premierRequest(request,u);if(u.pathname==='/battlepass')return this.battlepassRequest(request,u);if(request.method==='POST'){const m=await request.json().catch(()=>({}));if(m.room){this.rooms.set(m.room.code,{...m.room,at:Date.now()});for(const [code,r]of this.rooms)if(Date.now()-r.at>60000)this.rooms.delete(code);return json({ok:true});}if(m.authenticate){let token=String(m.authenticate);if(!/^[a-f0-9]{64}$/.test(token))return json({error:'Invalid token'},401);const id=await this.ctx.storage.get('token:'+await tokenHash(token));return id?json({id}):json({error:'Invalid token'},401);}if(m.xcpGet||m.xcp!==undefined){const token=typeof m.token==='string'?m.token:'';if(!/^[a-f0-9]{64}$/.test(token))return json({error:'Invalid token'},401);const id=await this.ctx.storage.get('token:'+await tokenHash(token));const p=id&&await this.ctx.storage.get('profile:'+id);if(!p)return json({error:'Profile not connected'},401);if(m.xcpGet)return json({ok:true,xcp:Array.isArray(p.xcp)?p.xcp:[]});if(!Array.isArray(m.xcp)||m.xcp.length>50)return json({error:'Invalid profiles'},400);const clean=[];for(const r of m.xcp){if(!r||typeof r!=='object'||Array.isArray(r))continue;let raw='';try{raw=JSON.stringify(r);}catch(e){continue;}if(raw.length>4096)continue;const o={n:String(r.n==null?'Profile':r.n).replace(/[<>&"]/g,'').slice(0,24)||'Profile'};for(const k of ['c','ca','cs'])if(typeof r[k]==='string'&&/^#[0-9a-f]{6}$/i.test(r[k]))o[k]=r[k].toLowerCase();o.sep=!!r.sep;if(r.x&&typeof r.x==='object'&&!Array.isArray(r.x))o.x=r.x;if(r.a&&typeof r.a==='object'&&!Array.isArray(r.a))o.a=r.a;clean.push(o);}p.xcp=clean;p.updated=Date.now();await this.ctx.storage.put('profile:'+id,p);return json({ok:true,xcp:p.xcp});}if(m.results&&m.match){if(!Array.isArray(m.results)||m.results.length>20||typeof m.match!=='string'||m.match.length>100)return json({error:'Invalid results'},400);if(await this.ctx.storage.get('match:'+m.match))return json({ok:true,ranks:[]});const ranks=[];await this.ctx.storage.transaction(async tx=>{if(await tx.get('match:'+m.match))return;const diff=m.diff==='easy'?'easy':m.diff==='hard'?'hard':'normal',wk=Directory.weekKey(),comp=m.mode==='comp'&&diff!=='easy',premier=m.mode==='premier',teamOutcome=new Map();for(const r of m.results){if(!r.id||!Number.isSafeInteger(r.kills)||r.kills<0||r.kills>1000||!Number.isSafeInteger(r.deaths)||r.deaths<0||r.deaths>1000)continue;const key='profile:'+r.id,p=await tx.get(key);if(!p)continue;p.name=r.name;p.kills+=r.kills;p.deaths+=r.deaths;p.matches++;p.wins+=r.won?1:0;if(diff!=='easy'){const gain=100+r.kills*10+(r.won?100:0);p.xp=(p.xp||0)+gain;if(p.week!==wk){p.week=wk;p.weeklyXp=0;}p.weeklyXp=(p.weeklyXp||0)+gain;p.level=Directory.levelOf(p.xp);const B=new Set(Array.isArray(p.badges)?p.badges:[]);B.add('first-match');if(p.kills>=10)B.add('10-kills');if(p.wins>=5)B.add('5-wins');if(p.level>=5)B.add('level-5');p.badges=[...B];}const bpg=bpXpFor(r,m.mode||'');p.bpXp=(p.bpXp||0)+bpg;p.bpTier=Math.min(BP_MAX_TIER,Math.floor((p.bpXp||0)/BP_TIER_XP));if(premier&&p.premierTeam){const o=teamOutcome.get(p.premierTeam)||{played:false,won:false};o.played=true;if(r.won)o.won=true;teamOutcome.set(p.premierTeam,o);}if(m.ranked&&m.diff!=='easy'&&!m.bots&&(m.mode==='retake'||m.mode==='rifle')){p.rp=Math.max(0,(p.rp||0)+(r.won?25:-10));p.rankedMatches=(p.rankedMatches||0)+1;if(r.won)p.rankedWins=(p.rankedWins||0)+1;}if(comp){const assists=Number.isFinite(r.a)?Math.max(0,Math.min(60,r.a|0)):0,ul=compApply(p,{won:!!r.won,kills:r.kills,deaths:r.deaths,assists});ranks.push({id:p.id,name:p.name,...ul});}p.updated=Date.now();await tx.put(key,p);}for(const [tid,o]of teamOutcome){const tk='team:'+tid,team=await tx.get(tk);if(!team)continue;if(team.premierWeek!==wk){team.premierWeek=wk;team.premierPlayed=0;}if(o.played)team.premierPlayed=(team.premierPlayed||0)+1;if(o.won){team.score=(team.score||0)+PREMIER_WIN_POINTS;team.wins=(team.wins||0)+1;team.premierLast={won:true,at:Date.now(),week:wk};}else{team.losses=(team.losses||0)+1;team.premierLast={won:false,at:Date.now(),week:wk};}team.division=premierDivision(team.score||0).name;team.at=Date.now();await tx.put(tk,team);}await tx.put('match:'+m.match,Date.now());});return json({ok:true,ranks});}if(u.pathname==='/profile')return this.createProfile(request,u);return json({error:'Forbidden'},403);}
 if(u.pathname==='/stats'){const token=(request.headers.get('Authorization')||'').replace(/^Bearer /,'');if(!/^[a-f0-9]{64}$/.test(token))return json({error:'Profile not connected'},401);const id=await this.ctx.storage.get('token:'+await tokenHash(token)),p=id&&await this.ctx.storage.get('profile:'+id);if(!p)return json({error:'Profile not connected'},401);const wk=Directory.weekKey(),weekly=(p.week===wk?p.weeklyXp:0)||0;const pteam=p.premierTeam?await this.ctx.storage.get('team:'+p.premierTeam):null;const bp=Directory.battlepassStats(p);return json({profile:{name:p.name,kills:p.kills,deaths:p.deaths,matches:p.matches,wins:p.wins,xp:p.xp||0,level:p.level||Directory.levelOf(p.xp||0),xpNext:500,weeklyXp:weekly,week:wk,badges:Array.isArray(p.badges)?p.badges:[],rp:p.rp||0,rank:Directory.rankOf(p.rp||0),rankedMatches:p.rankedMatches||0,rankedWins:p.rankedWins||0,comp:Directory.compStats(p),compRank:p.compPlaced?compRankInfo(p.compRR||0).name:'Unranked',compRR:p.compPlaced?compRankInfo(p.compRR||0).rr:0,compIcon:p.compPlaced?compRankInfo(p.compRR||0).icon:'unranked',compPlaced:!!p.compPlaced,compPlace:p.compPlace||0,compPlaceNeeded:COMP_PLACEMENT_MATCHES,premier:pteam?premierTeamView(pteam,Date.now()):null,premierTeam:pteam?pteam.id:null,premierNextMatch:premierNextMatch(Date.now(),pteam),battlepass:bp,collection:bp.collection},scope:'Completed server-computed online matches, including bots; XP counts normal / hard rooms only (easy is practice); Competitive (comp) stores rank and RR per account (placements then RR with performance); Premier team, division and score and Battlepass XP, tier and claimed rewards are saved on the server profile per account; legacy ranked Retake / Rifle stays separate',updated:p.updated||null});}
 if(u.pathname==='/profile')return this.createProfile(request,u);
 if(u.pathname==='/leaderboard'){const profiles=await this.ctx.storage.list({prefix:'profile:',limit:1000});for(const [key,p]of profiles){if(p.name==='PersistenceQA'&&p.matches===1&&p.kills===0&&p.deaths===4&&p.wins===1){p.qa=true;await this.ctx.storage.put(key,p);}}const rows=[...profiles.values()].filter(p=>p.matches>0&&!p.qa).sort((a,b)=>(b.xp||0)-(a.xp||0)||b.kills-a.kills).slice(0,50).map(({name,kills,deaths,matches,wins,xp,level,rp,compRR,compPlaced})=>({name,kills,deaths,matches,wins,xp:xp||0,level:level||1,rp:rp||0,rank:Directory.rankOf(rp||0),compRank:compPlaced?compRankInfo(compRR||0).name:'Unranked',compRR:compPlaced?compRankInfo(compRR||0).rr:0,compIcon:compPlaced?compRankInfo(compRR||0).icon:'unranked'}));return json({rows,scope:'Server-computed online results, including bots; XP counts normal / hard rooms only; Competitive rank and RR from completed comp matches; legacy ranked Retake / Rifle separate',updated:Date.now()});}
 return json({online:[...this.rooms.values()].filter(r=>r.players>0&&r.state!=='closed'&&r.state!=='post'&&Date.now()-r.at<15000).reduce((n,r)=>n+r.players,0),scope:'Connected players in active server rooms',rooms:[...this.rooms.values()].filter(r=>r.public&&r.players>0&&['room','game'].includes(r.state)&&Date.now()-r.at<15000).map(({at,...r})=>r)});
 }
 // Competitive matchmaking queue (HTTP polling, stored in this Durable Object's SQLite). A player joins with their profile token;
 // every queue request first runs compQueue, which groups waiting players by rank (window 1 division, widening to 2 after 6 s,
 // 4 after 12 s, any rank after COMP_QUEUE_WAIT) and starts a lobby as soon as 10 fit. After COMP_QUEUE_WAIT the oldest player's
 // group starts with whatever humans wait, and the room fills the empty seats with bots. The lobby gets a fresh room code and a map
 // picked by the server from the map pool (the real VALORANT Competitive map rule: the queue picks the map, the player does not).
 async compQueue(now){
  const store=this.ctx.storage,all=await store.list({prefix:'queue:'}),entries=[...all.values()].filter(e=>e&&e.id&&now-e.joinedAt<COMP_QUEUE_TTL);
  for(const [k,e]of all)if(!e||now-e.joinedAt>=COMP_QUEUE_TTL)await store.delete(k);
  if(!entries.length)return [];
  entries.sort((a,b)=>a.joinedAt-b.joinedAt||String(a.id).localeCompare(String(b.id)));
  const taken=new Set(),made=[];
  for(let i=0;i<entries.length;i++){
   const e=entries[i];if(taken.has(e.id))continue;const wait=now-e.joinedAt;
   const w=wait>=COMP_QUEUE_WAIT?600:wait>=12000?400:wait>=6000?200:100;/* rank window in RR: 1 division, widening to 2, 4, then 2 tiers after the wait; bots fill after the wait */
   let group=entries.filter(x=>!taken.has(x.id)&&Math.abs((x.rr||0)-(e.rr||0))<=w).sort((a,b)=>(Math.abs((a.rr||0)-(e.rr||0))-Math.abs((b.rr||0)-(e.rr||0)))||(a.joinedAt-b.joinedAt));
   group=[e,...group.filter(x=>x.id!==e.id)];
   if(wait>=COMP_QUEUE_WAIT||group.length>=10){
    group=group.slice(0,10);
    const code=compQueueCode(),map=compQueueMap(),assignment={code,map,at:now,expect:group.length,mode:'comp'};
    await store.transaction(async tx=>{for(const g of group){const k='queue:'+g.id;if(await tx.get(k)){await tx.delete(k);await tx.put('qmatch:'+g.id,assignment);}}});
    for(const g of group)taken.add(g.id);made.push({...assignment,players:group.map(g=>g.id)});
   }
  }
  return made;
 }
 async compQueueRequest(request,u){
  const now=Date.now();let m=null;
  if(request.method==='POST'){try{m=await request.json();}catch{m=null;}}else{const sp=u.searchParams;m={action:sp.get('action')||'status',token:sp.get('token')};}
  if(!m||typeof m!=='object')return json({error:'Invalid queue request'},400);
  const action=String(m.action||'status'),token=typeof m.token==='string'?m.token:'';
  let id=null,p=null;
  if(/^[a-f0-9]{64}$/.test(token)){id=await this.ctx.storage.get('token:'+await tokenHash(token));p=id?await this.ctx.storage.get('profile:'+id):null;}
  if(action==='join'){
   if(!p)return json({error:'Profile not connected'},401);
   const cur=await this.ctx.storage.get('qmatch:'+id);
   if(cur&&now-cur.at<COMP_MATCH_TTL)return json({ok:true,found:true,...cur});
   if(cur)await this.ctx.storage.delete('qmatch:'+id);
   const prev=await this.ctx.storage.get('queue:'+id);
   const agent=typeof m.agent==='string'&&typeof kits!=='undefined'&&Object.hasOwn(kits,m.agent)?m.agent:'Jett';
   const name=String(m.name||p.name||'Agent').replace(/[^A-Za-z0-9 _.\-]/g,'').slice(0,16)||'Agent';
   await this.ctx.storage.put('queue:'+id,{id,name,agent,joinedAt:prev?prev.joinedAt:now,rr:p.compPlaced?(p.compRR||0):(p.compRR||0),placed:!!p.compPlaced,place:p.compPlace||0});
   await this.compQueue(now);
   return this.compQueueStatus(id,now);
  }
  if(action==='leave'){if(id){await this.ctx.storage.delete('queue:'+id);await this.ctx.storage.delete('qmatch:'+id);}return json({ok:true,left:!!id});}
  if(action==='tick'){await this.compQueue(now);return json({ok:true});}
  if(!p)return json({error:'Profile not connected'},401);
  if(action==='status'){await this.compQueue(now);return this.compQueueStatus(id,now);}
  return json({error:'Unknown queue action'},400);
 }
 async compQueueStatus(id,now){
  const cur=await this.ctx.storage.get('qmatch:'+id);
  if(cur&&now-cur.at<COMP_MATCH_TTL)return json({ok:true,found:true,code:cur.code,map:cur.map,expect:cur.expect,at:cur.at,mode:'comp'});
  if(cur)await this.ctx.storage.delete('qmatch:'+id);
  const e=await this.ctx.storage.get('queue:'+id);
  if(!e)return json({ok:true,found:false,queued:false});
  const all=await this.ctx.storage.list({prefix:'queue:'}),wait=Math.max(0,now-e.joinedAt),w=wait>=COMP_QUEUE_WAIT?600:wait>=12000?400:wait>=6000?200:100;
  const near=[...all.values()].filter(x=>x&&Math.abs((x.rr||0)-(e.rr||0))<=w).length;
  return json({ok:true,found:false,queued:true,elapsed:wait,wait:COMP_QUEUE_WAIT,players:near,max:10,rr:e.rr,placed:e.placed,place:e.place});
 }
 // ---- Premier: teams, weekly schedule, queue, division and playoff bracket ----
 async premierRequest(request,u){
  const now=Date.now();let m=null;
  if(request.method==='POST'){try{m=await request.json();}catch{m=null;}}else{const sp=u.searchParams;m={action:sp.get('action')||'status',token:sp.get('token'),name:sp.get('name'),tag:sp.get('tag'),color:sp.get('color'),code:sp.get('code')};}
  if(!m||typeof m!=='object')return json({error:'Invalid Premier request'},400);
  const action=String(m.action||'status');
  let token=typeof m.token==='string'?m.token:'';if(!token){const h=request.headers.get('Authorization')||'';if(h.startsWith('Bearer '))token=h.slice(7);}
  let id=null,p=null;
  if(/^[a-f0-9]{64}$/.test(token)){id=await this.ctx.storage.get('token:'+await tokenHash(token));p=id?await this.ctx.storage.get('profile:'+id):null;}
  const store=this.ctx.storage;
  const teamOf=async prof=>prof&&prof.premierTeam?await store.get('team:'+prof.premierTeam):null;
  const allTeams=async()=>[...(await store.list({prefix:'team:',limit:1000})).values()].filter(t=>t&&t.id);
  const status=async()=>{const team=p?await teamOf(p):null;const schedule=premierWeekSchedule(now);let queued=null;if(p){const cur=await store.get('pmatch:'+p.id),qe=await store.get('pqueue:'+p.id);if(cur&&now-cur.at<PREMIER_MATCH_TTL)queued={found:true,code:cur.code,map:cur.map,expect:cur.expect,at:cur.at,mode:'premier'};else if(qe&&now-qe.joinedAt<PREMIER_QUEUE_TTL){const wait=now-qe.joinedAt,w=wait>=PREMIER_QUEUE_WAIT?600:wait>=10000?400:wait>=5000?200:100,all=await store.list({prefix:'pqueue:'});queued={found:false,queued:true,elapsed:Math.max(0,wait),wait:PREMIER_QUEUE_WAIT,teamId:qe.teamId||null,players:[...all.values()].filter(x=>x&&Math.abs((x.rating||0)-(qe.rating||0))<=w).length};}}
   const q=queued||{found:false,queued:false};
   return json({ok:true,team:team?premierTeamView(team,now):null,division:team?premierDivision(team.score||0):premierDivision(0),schedule,nextMatch:premierNextMatch(now,team),bracket:premierBracket(await allTeams(),now),queue:q,...q});};
  if(action==='status'){await this.premierQueue(now);return status();}
  if(action==='schedule'){const team=p?await teamOf(p):null;return json({ok:true,schedule:premierWeekSchedule(now),nextMatch:premierNextMatch(now,team)});}
  if(action==='bracket'||action==='teams'){const ts=(await allTeams()).sort(premierTeamSort);return json({ok:true,teams:ts.map(t=>premierTeamView(t,now)),bracket:premierBracket(ts,now),division:premierDivision(ts.length?ts[0].score||0:0)});}
  if(action==='create'){
   if(!p)return json({error:'Profile not connected'},401);
   const cur=await teamOf(p);if(cur)return json({error:'You are already in a Premier team'},400);
   const name=premierCleanName(m.name),tag=premierCleanTag(m.tag),color=premierCleanColor(m.color);
   if(name.length<2)return json({error:'Team name needs 2 to 24 letters'},400);
   if(tag.length<2||tag.length>5)return json({error:'Team tag needs 2 to 5 letters or numbers'},400);
   const teams=await allTeams();if(teams.some(t=>t.tag===tag))return json({error:'That team tag is already used'},400);
   let code=compQueueCode();for(let i=0;i<20&&await store.get('teamcode:'+code);i++)code=compQueueCode();
   const team={id:crypto.randomUUID(),name,tag,color,code,owner:p.id,members:[{id:p.id,name:p.name}],score:0,wins:0,losses:0,division:premierDivision(0).name,created:now,at:now,premierWeek:null,premierPlayed:0,premierLast:null,premierMatch:null};
   p.premierTeam=team.id;await store.transaction(async tx=>{await tx.put('team:'+team.id,team);await tx.put('teamcode:'+code,team.id);await tx.put('profile:'+p.id,p);});
   return json({ok:true,team:premierTeamView(team,now),schedule:premierWeekSchedule(now),nextMatch:premierNextMatch(now,team),bracket:premierBracket([...teams,team],now)});
  }
  if(action==='join'){
   if(!p)return json({error:'Profile not connected'},401);
   const raw=String(m.code||'').trim().toUpperCase();if(!/^[A-HJ-NP-Z2-9]{6}$/.test(raw))return json({error:'Enter a valid 6 letter team code'},400);
   const tid=await store.get('teamcode:'+raw),team=tid?await store.get('team:'+tid):null;if(!team)return json({error:'Team not found'},404);
   if(p.premierTeam&&p.premierTeam!==team.id)return json({error:'Leave your current team first'},400);
   if(!team.members.some(x=>x.id===p.id)){if(team.members.length>=PREMIER_MAX_TEAM)return json({error:'This Premier team is full (5 players)'},400);team.members.push({id:p.id,name:p.name});team.at=now;}
   p.premierTeam=team.id;await store.transaction(async tx=>{await tx.put('team:'+team.id,team);await tx.put('profile:'+p.id,p);});
   return json({ok:true,team:premierTeamView(team,now),schedule:premierWeekSchedule(now),nextMatch:premierNextMatch(now,team),bracket:premierBracket(await allTeams(),now)});
  }
  if(action==='leave'){
   if(!p)return json({error:'Profile not connected'},401);
   const team=await teamOf(p);if(!team){p.premierTeam=null;return json({ok:true,left:false,team:null});}
   const idx=team.members.findIndex(x=>x.id===p.id);if(idx>=0)team.members.splice(idx,1);
   if(team.owner===p.id)team.owner=team.members[0]?.id||null;
   p.premierTeam=null;await store.transaction(async tx=>{if(team.members.length){await tx.put('team:'+team.id,team);}else{await tx.delete('team:'+team.id);await tx.delete('teamcode:'+team.code);}await tx.put('profile:'+p.id,p);});
   return json({ok:true,left:true,team:null,schedule:premierWeekSchedule(now),nextMatch:premierNextMatch(now,null),bracket:premierBracket(await allTeams(),now)});
  }
  if(action==='queue'){
   if(!p)return json({error:'Profile not connected'},401);
   const cur=await store.get('pmatch:'+p.id);if(cur&&now-cur.at<PREMIER_MATCH_TTL)return json({ok:true,found:true,code:cur.code,map:cur.map,expect:cur.expect,at:cur.at,mode:'premier'});if(cur)await store.delete('pmatch:'+p.id);
   const prev=await store.get('pqueue:'+p.id),team=await teamOf(p);
   const agent=typeof m.agent==='string'&&Object.hasOwn(kits,m.agent)?m.agent:'Jett';
   const name=String(m.name||p.name||'Agent').replace(/[^A-Za-z0-9 _.\-]/g,'').slice(0,16)||'Agent';
   await store.put('pqueue:'+p.id,{id:p.id,name,agent,joinedAt:prev?prev.joinedAt:now,teamId:team?team.id:null,teamName:team?team.name:null,teamTag:team?team.tag:null,teamColor:team?team.color:'#7f8c8d',rating:team?(team.score||0):0});
   await this.premierQueue(now);return this.premierQueueStatus(p.id,now);
  }
  if(action==='leaveQueue'||action==='leavequeue'){if(id){await store.delete('pqueue:'+id);await store.delete('pmatch:'+id);}return json({ok:true,left:!!id});}
  if(action==='tick'){await this.premierQueue(now);return json({ok:true});}
  return json({error:'Unknown Premier action'},400);
 }
 // Premier queue: players queue with their team (solo players queue alone and the room fills with a bot team). Teams stay
 // together in one lobby; after PREMIER_QUEUE_WAIT the lobby starts with the waiting humans and bots fill the other seats.
 async premierQueue(now){
  const store=this.ctx.storage,all=await store.list({prefix:'pqueue:'}),entries=[...all.values()].filter(e=>e&&e.id&&now-e.joinedAt<PREMIER_QUEUE_TTL);
  for(const [k,e]of all)if(!e||now-e.joinedAt>=PREMIER_QUEUE_TTL)await store.delete(k);
  if(!entries.length)return [];
  entries.sort((a,b)=>a.joinedAt-b.joinedAt||String(a.id).localeCompare(String(b.id)));
  const taken=new Set(),made=[];
  for(let i=0;i<entries.length;i++){
   const e=entries[i];if(taken.has(e.id))continue;const wait=now-e.joinedAt;
   const w=wait>=PREMIER_QUEUE_WAIT?600:wait>=10000?400:wait>=5000?200:100;
   let group=[e];if(e.teamId)for(const x of entries)if(x.id!==e.id&&!taken.has(x.id)&&x.teamId===e.teamId)group.push(x);
   const rest=entries.filter(x=>!taken.has(x.id)&&!group.includes(x)&&(x.teamId===null||x.teamId!==e.teamId)&&Math.abs((x.rating||0)-(e.rating||0))<=w).sort((a,b)=>(Math.abs((a.rating||0)-(e.rating||0))-Math.abs((b.rating||0)-(e.rating||0)))||(a.joinedAt-b.joinedAt));
   for(const x of rest)if(group.length<10)group.push(x);
   if(wait>=PREMIER_QUEUE_WAIT||group.length>=10){
    group=group.slice(0,10);const code=compQueueCode(),map=compQueueMap(),assignment={code,map,at:now,expect:group.length,mode:'premier'};
    await store.transaction(async tx=>{for(const g of group){const k='pqueue:'+g.id;if(await tx.get(k)){await tx.delete(k);await tx.put('pmatch:'+g.id,assignment);}}});
    const tids=new Set(group.map(g=>g.teamId).filter(Boolean));for(const tid of tids){const tk='team:'+tid,team=await store.get(tk);if(team){team.premierMatch={week:Directory.weekKey(now),at:now,code,map};team.at=now;await store.put(tk,team);}}
    for(const g of group)taken.add(g.id);made.push({...assignment,players:group.map(g=>g.id)});
   }
  }
  return made;
 }
 async premierQueueStatus(id,now){
  const cur=await this.ctx.storage.get('pmatch:'+id);
  if(cur&&now-cur.at<PREMIER_MATCH_TTL)return json({ok:true,found:true,code:cur.code,map:cur.map,expect:cur.expect,at:cur.at,mode:'premier'});
  if(cur)await this.ctx.storage.delete('pmatch:'+id);
  const e=await this.ctx.storage.get('pqueue:'+id);if(!e)return json({ok:true,found:false,queued:false});
  const all=await this.ctx.storage.list({prefix:'pqueue:'}),wait=Math.max(0,now-e.joinedAt),w=wait>=PREMIER_QUEUE_WAIT?600:wait>=10000?400:wait>=5000?200:100;
  const near=[...all.values()].filter(x=>x&&Math.abs((x.rating||0)-(e.rating||0))<=w).length;
  return json({ok:true,found:false,queued:true,elapsed:wait,wait:PREMIER_QUEUE_WAIT,players:near,max:10,teamId:e.teamId||null});
 }
 // ---- Battlepass: tiers, free track, rewards and collection ----
 async battlepassRequest(request,u){
  let m=null;if(request.method==='POST'){try{m=await request.json();}catch{m=null;}}else{const sp=u.searchParams;m={action:sp.get('action')||'status',token:sp.get('token'),tier:sp.get('tier')};}
  if(!m||typeof m!=='object')return json({error:'Invalid Battlepass request'},400);
  const action=String(m.action||'status');
  let token=typeof m.token==='string'?m.token:'';if(!token){const h=request.headers.get('Authorization')||'';if(h.startsWith('Bearer '))token=h.slice(7);}
  let id=null,p=null;if(/^[a-f0-9]{64}$/.test(token)){id=await this.ctx.storage.get('token:'+await tokenHash(token));p=id?await this.ctx.storage.get('profile:'+id):null;}
  if(!p)return json({error:'Profile not connected'},401);
  if(action==='status')return json({ok:true,battlepass:Directory.battlepassStats(p)});
  if(action==='claim'){
   const tier=Number(m.tier);if(!Number.isInteger(tier)||tier<1||tier>BP_MAX_TIER)return json({error:'Invalid Battlepass tier'},400);
   const reward=BP_REWARDS.find(r=>r.tier===tier);if(!reward)return json({error:'Invalid Battlepass tier'},400);
   const claimed=Array.isArray(p.bpClaimed)?p.bpClaimed:[];if(claimed.includes(tier))return json({error:'Reward already claimed'},400);
   if((p.bpXp||0)<tier*BP_TIER_XP)return json({error:'Tier not reached yet'},400);
   const col=bpNormalizeCollection(p.collection);if(reward.type==='spray'&&!col.sprays.includes(reward.id))col.sprays.push(reward.id);
   else if(reward.type==='card'&&!col.cards.includes(reward.id))col.cards.push(reward.id);
   else if(reward.type==='title'&&!col.titles.includes(reward.id))col.titles.push(reward.id);
   else if(reward.type==='skin'&&!col.skins.includes(reward.id))col.skins.push(reward.id);
   else if(reward.type==='credits')col.currency=(col.currency||0)+(reward.amount||0);
   p.collection=col;p.bpClaimed=[...claimed,tier].sort((a,b)=>a-b);p.bpTier=Math.min(BP_MAX_TIER,Math.floor((p.bpXp||0)/BP_TIER_XP));p.updated=Date.now();await this.ctx.storage.put('profile:'+p.id,p);
   return json({ok:true,tier,reward:bpReward(reward),collection:col,battlepass:Directory.battlepassStats(p)});
  }
  return json({error:'Unknown Battlepass action'},400);
 }
 static battlepassStats(p){
  const xp=Math.max(0,p?.bpXp||0),tier=Math.min(BP_MAX_TIER,Math.floor(xp/BP_TIER_XP)),claimed=Array.isArray(p?.bpClaimed)?p.bpClaimed.map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=BP_MAX_TIER):[],col=bpNormalizeCollection(p?.collection);
  return {xp,tier,maxTier:BP_MAX_TIER,tierXp:BP_TIER_XP,nextXp:tier>=BP_MAX_TIER?null:(tier+1)*BP_TIER_XP,claimed:[...claimed].sort((a,b)=>a-b),tiers:BP_REWARDS.map(r=>({tier:r.tier,xp:r.tier*BP_TIER_XP,reward:bpReward(r),earned:tier>=r.tier,claimed:claimed.includes(r.tier)})),collection:col};
 }
}
// ---- Competitive ranks, RR, placements and matchmaking helpers (inside the Directory slice so the directory tests run the same code) ----
// Real VALORANT ladder (Riot Competitive FAQ / wiki, checked 2026-12-18): 9 tiers, every tier except Radiant has 3 divisions,
// 100 RR per division. Iron 1 is 0 RR; Radiant starts at 2400 (Immortal 3 100 RR promotes into Radiant, which keeps counting RR).
const COMP_MAPS=Object.freeze(['ascent','bind','haven','split','lotus','breeze','sunset','abyss','fracture','pearl','icebox']);
const COMP_TIERS=Object.freeze(['Iron','Bronze','Silver','Gold','Platinum','Diamond','Ascendant','Immortal','Radiant']);
const COMP_PLACEMENT_MATCHES=5,COMP_QUEUE_WAIT=18000,COMP_QUEUE_TTL=300000,COMP_MATCH_TTL=120000,COMP_RADIANT=2400;
function compRankInfo(crr){crr=Math.max(0,Math.floor(Number(crr)||0));if(crr>=COMP_RADIANT){const r=crr-COMP_RADIANT;return {tier:'Radiant',tierIndex:8,division:0,name:'Radiant',rr:r,crr,step:24,icon:'radiant'};}const step=Math.floor(crr/100),division=step%3+1,tierIndex=Math.floor(step/3),tier=COMP_TIERS[tierIndex];return {tier,tierIndex,division,name:tier+' '+division,rr:crr%100,crr,step,icon:tier.toLowerCase()+division};}
// RR from one Competitive result: the result first (win adds, loss removes, a loss never gains RR), then the player's performance
// (K + 0.6 A per death against 1.0: up to +10 RR for a strong win, up to 10 less lost for a strong loss; a weak game gives less).
function compResultDelta(r){const k=Math.max(0,Math.min(60,r.kills|0)),d=Math.max(0,Math.min(60,r.deaths|0)),a=Math.max(0,Math.min(60,r.assists|0)),kda=(k+0.6*a)/Math.max(1,d),perf=Math.max(-1,Math.min(1.5,(kda-1)/2));let delta=r.won?18+Math.round(7*perf):-18+Math.round(7*perf);if(!r.won)delta=Math.min(-8,delta);return {delta:Math.max(-30,Math.min(30,delta)),perf};}
// Placement match points: a win 2 + performance (0..1), a loss only performance (0..0.75). Five matches: 0..15 -> Iron 1..Ascendant 3
// (real VALORANT caps placements at Ascendant), then the player starts at 50 RR in that division.
function compPlacementPoints(r){const {perf}=compResultDelta(r);const pts=r.won?2+Math.max(0,Math.min(1,0.5+perf/2)):Math.max(0,Math.min(0.75,(perf-0.2)/1.3*0.75));/* a below-average loss adds nothing */return Math.round(pts*1000)/1000;}
function compApply(p,r){
 p.compMatches=(p.compMatches||0)+1;if(r.won)p.compWins=(p.compWins||0)+1;
 const before=Math.max(0,p.compRR||0),d=compResultDelta(r);let last;
 if(!p.compPlaced){
  const prev=p.compPlace||0;if(p.compPlacePts===undefined)p.compPlacePts=0;
  p.compPlacePts+=compPlacementPoints(r);p.compPlace=prev+1;
  if(p.compPlace>=COMP_PLACEMENT_MATCHES){
   const step=Math.max(0,Math.min(20,Math.round(p.compPlacePts*1.55)));/* step 20 = Ascendant 3: the real placement cap */p.compRR=step*100+50;p.compPlaced=true;p.compBest=Math.max(p.compBest||0,p.compRR);const info=compRankInfo(p.compRR);
   last={before:'Placement',after:info.name,delta:d.delta,rr:info.rr,total:p.compRR,up:true,down:false,placed:true,placement:true,tier:info.tier,icon:info.icon,fromIcon:'unranked',place:p.compPlace,placeNeed:COMP_PLACEMENT_MATCHES,at:Date.now()};
  }else{
   p.compRR=Math.max(0,before+Math.round(d.delta*0.8));
   last={before:'Placement',after:'Placement',delta:d.delta,rr:0,total:p.compRR,up:false,down:false,placed:false,placement:true,tier:null,icon:'unranked',fromIcon:'unranked',place:p.compPlace,placeNeed:COMP_PLACEMENT_MATCHES,at:Date.now()};
  }
 }else{
  const from=compRankInfo(before);p.compRR=Math.max(0,before+d.delta);const to=compRankInfo(p.compRR);p.compBest=Math.max(p.compBest||0,p.compRR);
  last={before:from.name,after:to.name,delta:d.delta,rr:to.rr,total:p.compRR,up:to.step>from.step,down:to.step<from.step,placed:false,placement:false,tier:to.tier,icon:to.icon,fromIcon:from.icon,at:Date.now()};
 }
 p.compLast=last;return last;
}
function compQueueCode(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',b=new Uint8Array(6);crypto.getRandomValues(b);let s='';for(let i=0;i<6;i++)s+=A[b[i]%A.length];return s;}
function compQueueMap(){const b=new Uint8Array(1);crypto.getRandomValues(b);return COMP_MAPS[b[0]%COMP_MAPS.length];}
// ---- Premier helpers (inside the Directory slice so the directory tests run the same code) ----
// Weekly schedule like the real VALORANT Premier week: Matchday 1 Wednesday, Matchday 2 Thursday, Matchday 3 Friday, Matchday 4
// Saturday and Playoffs Sunday. Every slot is a fixed UTC date in the week; the next match is the next slot ahead, or the first
// slot of next week once the team has played its match this week.
const PREMIER_MAX_TEAM=5,PREMIER_WIN_POINTS=100,PREMIER_QUEUE_WAIT=15000,PREMIER_QUEUE_TTL=300000,PREMIER_MATCH_TTL=120000;
const PREMIER_SLOTS=Object.freeze([{day:2,time:'18:00',name:'Matchday 1'},{day:3,time:'19:00',name:'Matchday 2'},{day:4,time:'19:00',name:'Matchday 3'},{day:5,time:'18:00',name:'Matchday 4'},{day:6,time:'16:00',name:'Playoffs'}]);
const WEEKDAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const PREMIER_DIVISIONS=Object.freeze([{name:'Open',min:0},{name:'Intermediate',min:400},{name:'Advanced',min:1000},{name:'Elite',min:2000}]);
function premierDivision(score){score=Math.max(0,Math.floor(Number(score)||0));let i=0;for(let k=0;k<PREMIER_DIVISIONS.length;k++)if(score>=PREMIER_DIVISIONS[k].min)i=k;const d=PREMIER_DIVISIONS[i],n=PREMIER_DIVISIONS[i+1];return {name:d.name,index:i,min:d.min,score,next:n?n.name:null,nextAt:n?n.min:null,toNext:n?n.min-score:0};}
function premierSlotSchedule(weekStart,week){const ws=new Date(week+'T00:00:00Z');return PREMIER_SLOTS.map(s=>{const [h,mi]=s.time.split(':').map(Number),d=new Date(ws.getTime()+s.day*86400000);d.setUTCHours(h,mi,0,0);return {name:s.name,stage:s.name,week,date:d.toISOString(),day:WEEKDAYS[d.getUTCDay()],time:s.time+' UTC',at:d.getTime()};});}
function premierWeekSchedule(now=Date.now()){return premierSlotSchedule(now,Directory.weekKey(now));}
function premierNextMatch(now=Date.now(),team=null){const wk=Directory.weekKey(now),ws=new Date(wk+'T00:00:00Z'),nextWeek=new Date(ws.getTime()+7*86400000).toISOString().slice(0,10);let list=premierSlotSchedule(now,wk);if(team&&team.premierWeek===wk&&(team.premierPlayed||0)>=1)list=premierSlotSchedule(now,nextWeek);return list.find(s=>s.at>now)||premierSlotSchedule(now,nextWeek)[0];}
function premierTeamSort(a,b){return (b.score||0)-(a.score||0)||(b.wins||0)-(a.wins||0)||String(a.name||'').localeCompare(String(b.name||''));}
function premierTeamView(team,now=Date.now()){const div=premierDivision(team.score||0),wk=Directory.weekKey(now);return {id:team.id,name:team.name,tag:team.tag,color:team.color,code:team.code,owner:team.owner,members:Array.isArray(team.members)?team.members.map(x=>({id:x.id,name:x.name})):[],score:Math.max(0,team.score||0),wins:team.wins||0,losses:team.losses||0,division:div.name,divisionInfo:div,played:team.premierWeek===wk?(team.premierPlayed||0):0,nextMatch:premierNextMatch(now,team),last:team.premierLast||null,created:team.created||null};}
function premierBracket(teams,now=Date.now()){const sorted=[...(teams||[])].filter(t=>t&&t.id).sort(premierTeamSort).slice(0,8),seeds=[];for(let i=0;i<8;i++){const t=sorted[i];seeds.push(t?{seed:i+1,id:t.id,name:t.name,tag:t.tag,color:t.color,score:Math.max(0,t.score||0),wins:t.wins||0,losses:t.losses||0,division:premierDivision(t.score||0).name}:null);}const pair=(a,b)=>({a,b,winner:null});return {week:Directory.weekKey(now),size:8,qualified:seeds.filter(Boolean).length,seeds,rounds:[{name:'Quarterfinals',matches:[pair(seeds[0],seeds[7]),pair(seeds[3],seeds[4]),pair(seeds[1],seeds[6]),pair(seeds[2],seeds[5])]},{name:'Semifinals',matches:[pair(null,null),pair(null,null)]},{name:'Final',matches:[pair(null,null)]}]};}
function premierCleanName(v){return String(v||'').replace(/[\u0000-\u001f<>]/g,'').trim().replace(/\s+/g,' ').slice(0,24);}
function premierCleanTag(v){return String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);}
function premierCleanColor(v){let s=String(v||'').trim().toLowerCase();if(/^#[0-9a-f]{3}$/.test(s))s='#'+s[1]+s[1]+s[2]+s[2]+s[3]+s[3];return /^#[0-9a-f]{6}$/.test(s)?s:'#ff4655';}
// ---- Battlepass helpers ----
// Free track: 10 tiers, 1000 Battlepass XP each. Every completed online match gives Battlepass XP (base + kills), with a win
// bonus and a bigger Competitive / Premier bonus. Rewards use content the game already has: the 8 sprays, playercards from
// assets/playercards, weapon skin collections from server/src/skins.json, titles and in-game credits.
const BP_TIER_XP=1000,BP_MAX_TIER=10;
const BP_REWARDS=Object.freeze([
 {tier:1,type:'spray',id:'crown',name:'Crown Spray'},
 {tier:2,type:'title',id:'Rookie',name:'Title: Rookie'},
 {tier:3,type:'credits',amount:500,name:'500 Credits'},
 {tier:4,type:'card',id:'TestingGroundsCard',name:'Testing Grounds Player Card'},
 {tier:5,type:'skin',id:'prism',name:'Prism Collection'},
 {tier:6,type:'spray',id:'comet',name:'Comet Spray'},
 {tier:7,type:'title',id:'Valorant',name:'Title: Valorant'},
 {tier:8,type:'card',id:'LatestIssueCard',name:'Latest Issue Player Card'},
 {tier:9,type:'credits',amount:1000,name:'1,000 Credits'},
 {tier:10,type:'skin',id:'sakura',name:'Sakura Collection'}]);
function bpReward(r){const o={type:r.type,name:r.name};if(r.id)o.id=r.id;if(r.amount)o.amount=r.amount;return o;}
function bpXpFor(r,mode){const k=Math.max(0,Math.min(60,Number(r&&r.kills)||0));return 100+k*10+(r&&r.won?50:0)+((mode==='comp'||mode==='premier')?100:0);}
function bpNormalizeCollection(c){const a=v=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string').map(x=>x.slice(0,64)))].slice(0,200):[];return {sprays:a(c&&c.sprays),cards:a(c&&c.cards),titles:a(c&&c.titles),skins:a(c&&c.skins),currency:Math.max(0,Math.floor(Number(c&&c.currency)||0))};}
export class GameRoom extends DurableObject{
 /* Silence allowed from a session before the room drops it. A client whose tab is hidden says so ('vis'): browsers
    throttle its timers to about once a minute, so it gets a longer allowance. Its Worker heartbeat ('hb') normally keeps
    it well inside both limits. */
 static IDLE={ready:45000,hidden:150000,loading:180000};
 // Resume is a bearer capability scoped to this room. A transport failure keeps the original unit for RESUME; intentional
 // leave and protocol violations still release the seat immediately. No scores, inventory or input sequence are reset.
 // 90 s (was 30 s, queue 1e): the page only notices a silently dead socket after 30 s of silence, then retries with backoff,
 // so a 30 s grace could expire before its first reconnect ('Resume expired' -> the page gave up mid-round).
 static RESUME=90000;
 // Network rate (net lane, 2 Nov 2026): the room steps its simulation and sends a snapshot at TICK.hz (40; was a fixed 20 Hz,
 // 50 ms). Everything gameplay is dt / sim-time based (abilities, fire cadence, the shared motor); bots still think every
 // 50 ms of sim time (Simulation.thinkDt), so their decisions keep their 20 Hz cadence. env.TICK_HZ (10..60) overrides it,
 // e.g. TICK_HZ=20 for the old rate or 60. 40, not the approved 60: measured (qa/net/srvbench.mjs, TDM Ascent, 2 humans +
 // 8 bots, CPU time) a 60 Hz tick's p99 was 13-13.5 ms of its 16.7 ms (26 % of a core), a 40 Hz tick's 13.6-14 ms of 25 ms
 // (18 %) - the p99 is a heavy step plus fog / fanout, not the rate. Counts that were per tick are scaled to keep their time:
 // the ack window (8 ticks = 400 ms in flight), the delta keyframe period (100 ticks = 5 s), the directory advert (5 s).
 static FALLBACK=2;static RT_BOUND=1000;
 static TICK={hz:40,min:10,max:60,window:.4,keyframe:5,advert:5}
 static FLOW={window:8,events:256,hiddenMs:1000,bufferBytes:65536};
 // A burst past the credit is shed (dropped unprocessed), not closed: after a network stall the browser delivers every queued
 // input at once (20 Hz inputs + heartbeats, ~420 messages for 20 s), and a 1008 close mid-round was final for the page.
 // Only a sustained flood (more than 'shed' excess messages, decaying at perSecond) is still closed.
 static RATE={perSecond:80,burst:240,shed:480};
 // A load past IDLE.loading is kept while the client keeps reporting progress (lp every 5 s): a report within LOAD.ping and
 // the reported progress moving within LOAD.stall; never past LOAD.max. A load that does expire is told why ('Load timed out').
 static LOAD={ping:20000,stall:120000,max:600000};
 // Party queue: the leader's Start counts down QUEUE ms (every member sees it) before the match starts; a mode / map change, the
 // leader cancelling or leaving cancels it. 'start' (immediate) is kept for older pages and tools.
 static QUEUE=5000;
 // Agent Select (VALORANT: one screen, one countdown, hover then Lock In, no agent bans). 30 s, not VALORANT's 90: this is a
 // browser game and a full 90 s pick screen before a 9-minute match is too long. Deathmatch has no select (as VALORANT).
   static SELECT=30;
  static SELECT_DM=0;
  // Competitive matchmaking room: starts when all assigned humans are seated, or after this grace (bots fill the rest).
  static COMP_JOIN=10000;
 gm(){return this.sim?.gm||this.sim?.mode;}/* the room's game mode id (a Spike variant runs on a 'five' sim) */
 qa(sim){const __qa=qaOverrides(this.env);if(__qa.qaCredits!==undefined)sim.qaCredits=__qa.qaCredits;if(__qa.qaBuy!==undefined)sim.qaBuy=__qa.qaBuy;if(__qa.qaBots!==undefined)sim.qaBots=__qa.qaBots;if(__qa.qaUlt!==undefined)sim.qaUlt=__qa.qaUlt;return sim;}
 loadExpired(s,n){const age=n-s.loadStarted;if(!(age>GameRoom.IDLE.loading))return false;if(age>GameRoom.LOAD.max)return true;return !(s.loadPing&&n-s.loadPing<GameRoom.LOAD.ping&&n-(s.loadMoved||s.loadStarted)<GameRoom.LOAD.stall);}
 constructor(ctx,env){super(ctx,env);this.sessions=new Map();this.detached=new Map();this.sim=null;this.world=null;this.timer=null;this.code='';this.public=false;this.host=null;this.botsEnabled=true;this.diff='normal';this.ranked=false;this.comp=false;this.compq=null;this.last=0;this.init=null;this.finishedParticipants=[];this.lag=env?.LAG_DIAGNOSTICS==='true'&&typeof LagMetrics==='function'?new LagMetrics():null;this.metrics={ticks:0,cpuMs:0,maxTickMs:0,incoming:0,coalesced:0,bytes:0,messages:0};this.rate(env?.TICK_HZ);}
 // The room's tick rate: hz, tickMs, step (s), and the per-tick counts that keep their time at any rate.
 rate(hz){const T=GameRoom.TICK,n=Math.round(Number(hz));this.hz=Number.isFinite(n)&&n>=T.min&&n<=T.max?n:T.hz;this.tickMs=1000/this.hz;this.stepDt=1/this.hz;this.flowWindow=Math.max(GameRoom.FLOW.window,Math.round(T.window*this.hz));this.keyframe=Math.round(T.keyframe*this.hz);this.advertEvery=Math.round(T.advert*this.hz);return this.hz;}
 async fetch(request){const u=new URL(request.url);this.expire(Date.now());if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({error:'WebSocket required'},426);if(this.sim?.phase==='closed')return json({error:'Match finished; create a new room'},409);const resume=u.searchParams.get('resume'),returning=this.resumeSession(resume);if(this.sessions.size>=20||this.sessions.size>=10&&!returning)return json({error:'Room full'},409);const create=u.searchParams.get('create')==='1';if(this.init)await this.init;if(!this.sim&&!create)return json({error:'Room not found'},404);if(!this.sim){let map=u.searchParams.get('map')||'ascent';const mode=u.searchParams.get('mode')||'tdm';if(mode==='surf'&&!SURF_MAPS.includes(map))map='boreas';if(mode==='comp'&&!KEYS.includes(map))map=KEYS[Math.floor(Math.random()*KEYS.length)];if(mode==='premier'&&!KEYS.includes(map))map=KEYS[Math.floor(Math.random()*KEYS.length)];/* Competitive map rule: the server picks the map from the pool */if(!mapAllowed(mode,map)||!supportedModes(this.env).includes(mode))return json({error:'Unsupported map or mode'},400);this.code=u.searchParams.get('code');this.public=u.searchParams.get('public')==='1';this.diff=normDiff(u.searchParams.get('diff'));this.ranked=u.searchParams.get('ranked')==='1';this.comp=mode==='comp';this.premier=mode==='premier';if(this.premier)this.comp=true;if(this.comp){const ex=Number(u.searchParams.get('expect')),want=Number.isInteger(ex)&&ex>=1&&ex<=10?ex:10;this.ranked=false;this.diff='normal';this.public=false;this.botsEnabled=true;this.compq=u.searchParams.get('compq')==='1'?{expect:want,at:Date.now()}:null;}if(this.ranked&&!['retake','rifle'].includes(mode))return json({error:'Ranked is only offered for Retake and Rifle'},400);if(this.ranked&&this.diff==='easy')return json({error:'Easy is practice only; ranked needs normal or hard'},400);this.init=this.init||(mode==='surf'?Promise.resolve(SURF_WORLD):loadWorld(this.env.ASSETS,map)).then(w=>{this.world=w;this.sim=createSim(w,mode,map);this.sim.diff=this.diff;this.qa(this.sim);}).catch(e=>{this.init=null;throw e;});await this.init;}
 if(this.sim?.maxHumans===1&&!returning&&[...this.sessions.values()].some(s=>s.u))return json({error:'Solo room is full'},409);
 if(this.sim?.maxHumans===1){this.botsEnabled=false;this.sim.noBots=true;this.sim.minHumans=1;}
 if(this.ranked&&this.sim){this.botsEnabled=false;this.sim.noBots=true;this.sim.ranked=true;this.sim.minHumans=this.sim.maxHumans;}
 const pair=new WebSocketPair(),[client,server]=Object.values(pair);server.accept();const session={id:crypto.randomUUID(),u:null,window:Date.now(),count:0,last:Date.now(),ready:false,resume:crypto.randomUUID()+crypto.randomUUID(),batch:false,ackMode:false,sel:false,sent:0,acked:0};this.sessions.set(server,session);if(!this.host)this.host=session.id;server.addEventListener('message',e=>this.message(server,e.data).then(()=>this.pump()));server.addEventListener('close',()=>this.drop(server,true));server.addEventListener('error',()=>this.drop(server,true));this.startTimer();this.send(server,{t:'hello',version:2});return new Response(null,{status:101,webSocket:client});}
 // Fog of war (fog.js): the frame as this player may receive it - enemy rows and enemy device / barrier rows only when their
 // team can see, hear or has revealed them. (A guard, not a bare call: tests run this class sliced out of the module.)
 view(m,u){return typeof fogView==='function'&&u?fogView(this.sim,m,u):m;}
 send(ws,m,encoded){try{const data=encoded??JSON.stringify(m);ws.send(data);this.metrics.bytes+=data.length;if(this.lag){const bytes=new TextEncoder().encode(data).byteLength;this.lag.wireBytes=(this.lag.wireBytes||0)+bytes;this.lag.add('messageBytes',bytes);}this.metrics.messages=(this.metrics.messages||0)+1;return true;}catch(e){this.drop(ws,true);return false;}}
 // Tick pacing (net lane, 13 Nov 2026). Cloudflare's runtime hides lateness from timers: inside a timer callback Date.now() is
 // the timer's deadline, and anywhere else it is clamped to the earliest pending deadline (workerd io-context.c++: setTimeoutImpl /
 // IoContext::getClockClamp). A room ticking on a 25 ms setInterval could not see real time at all. So the timer is now only a
 // fallback (FALLBACK x the tick interval, for rooms with no input coming in), and every incoming message runs the tick once half a
 // step is owed (pump): pages send 60 inputs a second, which keeps the deadline ahead and the clock unclamped. The tick is timed
 // by the room clock (now(), below), and the accumulator in tickBody turns late time into the steps it owes (double steps while
 // two or more are owed, capped at 0.2 s) and one snapshot.
 startTimer(){if(!this.timer){this.last=this.rtLast=this.now();this.arm();}}
 arm(){this.due=this.now()+this.tickMs*.5;/* an input runs the tick once half a step is owed (tickBody's accumulator steps at half a step): inputs every 16.7 ms then carry 40 steps a second, not one tick per second input (30) */this.timer=setInterval(()=>this.beat(),this.tickMs*(GameRoom.FALLBACK||1));}
 beat(){clearInterval(this.timer);this.timer=null;this.ticking=true;try{this.tick();}finally{this.ticking=false;}if(this.stopped)this.stopped=false;else this.arm();}
 // Room clock (net lane, 13 Nov 2026). Date.now() inside a deployed Durable Object is not real time to the needed precision: measured
 // against the deployed worker with 50 ms pings (RTT a steady 26-28 ms), the object's clock wandered ~250 ms against real time
 // within seconds (offset -211 .. -464 ms), so a room stepping by Date.now() ran its whole simulation up to ~10 % fast or slow
 // for seconds at a time: remote players drifted, and every page's own prediction (real time) was corrected against it.
 // The pages' clocks are good, and only their rate matters. Each input carries its send time (ct, the page's performance.now). One
 // seat is the reference: when it takes over, its offset (cb) is set once so that the room clock carries on from where it is, and the
 // room's time is then that seat's latest input time + cb - the page's rate, no averaging (an average of the object's clock was tried:
 // it carried the wander's error for ~20 s, about 2 % slow). Another seat takes over after 500 ms without the reference's input.
 // Between inputs, and for rooms where no page sends ct (older pages, bots only), it runs on with Date.now(). It never goes back,
 // and past RT_BOUND ms from Date.now() it is re-anchored to it (a page cannot run the room fast or slow beyond that).
 rtSample(s,ct){if(!Number.isFinite(ct))return;const d=Date.now(),B=GameRoom.RT_BOUND;s.ctAt=d;
  if(this.rtRef!==s){if(this.rtRef&&d-(this.rtRef.ctAt||0)<=500)return;this.rtRef=s;s.cb=this.now()-ct;}
  let t=ct+s.cb;if(t<d-B||t>d+B){s.cb=d-ct;t=d;this.metrics.rtAnchor=(this.metrics.rtAnchor||0)+1;}this.rtT=t;this.rtD=d;}
 now(){const d=Date.now();if(this.rtT===undefined)return d;const B=GameRoom.RT_BOUND,t=Math.max(d-B,Math.min(d+B,this.rtT+(d-this.rtD)));return this.rtLast>t?this.rtLast:t;}
 stopTimer(){clearInterval(this.timer);this.timer=null;if(this.ticking)this.stopped=true;}
 pump(){if(!this.timer||this.ticking||this.now()<this.due)return;this.metrics.pumped=(this.metrics.pumped||0)+1;this.beat();}
 tick(){try{this.tickBody();}catch(e){this.fault('tick',e);}}
 resumeSession(token){if(typeof token!=='string'||token.length>100)return null;const d=this.detached.get(token);if(d&&d.until>Date.now())return {s:d.s,ws:null};for(const [ws,s]of this.sessions)if(s.u&&s.resume===token)return {s,ws};return null;}
 expire(now){for(const [token,d]of this.detached)if(d.until<=now){this.detached.delete(token);this.depart(d.s);this.broadcast(this.room());}if(this.sim&&!this.sessions.size&&!this.detached.size){this.stopTimer();if(!['post','room'].includes(this.sim.phase))this.sim.phase='closed';}}
 // State frames are replaceable; combat events are held until the next writable frame. The acknowledgement is
 // piggybacked on existing input/heartbeat traffic so the runtime never grows an unbounded queue on a slow link.
 state(ws,s,snap,now){const frame=this.view(snap,s.u),pending=s.pendingEvents||[];if(frame.ev?.length)pending.push(...frame.ev);if(pending.length>GameRoom.FLOW.events)pending.splice(0,pending.length-GameRoom.FLOW.events);s.pendingEvents=pending;
  const blocked=s.ackMode&&(s.sent||0)-(s.acked||0)>=(this.flowWindow||GameRoom.FLOW.window)||Number(ws.bufferedAmount)>GameRoom.FLOW.bufferBytes||s.hidden&&now-(s.stateAt||0)<GameRoom.FLOW.hiddenMs;
  if(blocked){this.metrics.coalesced++;return;}const out={...frame,ev:pending};if(s.ackMode)out.q=(s.sent||0)+1;if((this.sim.mode==='five'||this.sim.tdmAbil)&&s.batch)out.rs=this.wireRoundState(s.u);const encoded=s.delta&&s.ackMode&&typeof encodeSnapshot==='function'?encodeSnapshot(out,s.deltaBase,(s.u.id*17)%(this.keyframe||100),this.keyframe||100):null;if(this.send(ws,out,encoded?.data)){if(encoded)s.deltaBase=encoded.base;s.pendingEvents=[];s.stateAt=now;if(s.ackMode)s.sent=out.q;if((this.sim.mode==='five'||this.sim.tdmAbil)&&!s.batch)this.send(ws,this.wireRoundState(s.u));}}
 // Sub-millimetre positions are already quantized by rows(). Timers and status durations do not need JSON doubles
 // such as 1.2499999999999973 every tick. Quantize only the wire copy, preserving authoritative simulation values.
 wireRoundState(u){return GameRoom.wireClean(this.sim.roundState(u));}
 // Numbers rounded to 1/1000 through the whole round state, as a fresh copy (the state holds the sim's own arrays / objects).
 // perf3: plain loops - the old clean = v => ... closure built an Object.entries array of [key, value] pairs and a mapped
 // copy of it for every object, per human per batched snapshot; same keys, order and values (a key named __proto__ stays an own key).
 static wireClean(v){if(typeof v==='number')return Math.round(v*1000)/1000;if(Array.isArray(v)){const n=v.length,o=new Array(n);for(let i=0;i<n;i++)if(i in v)o[i]=GameRoom.wireClean(v[i]);return o;}if(v&&typeof v==='object'){const o={},K=Object.keys(v);for(let i=0;i<K.length;i++){const k=K[i];if(k==='__proto__')Object.defineProperty(o,k,{value:GameRoom.wireClean(v[k]),enumerable:true,writable:true,configurable:true});else o[k]=GameRoom.wireClean(v[k]);}return o;}return v;}
 broadcast(m){for(const ws of this.sessions.keys())this.send(ws,m);}
 // Cosmetic weapon skins (free): equipped skin id per weapon for every human seat, validated by cleanSkins on the way in.
 // (a guard, not a bare call: tests run this class sliced out of the module, without its imports)
 cleanSkins(m){return typeof cleanSkins==='function'?cleanSkins(m):null;}
 skinMap(){const out={};for(const u of this.sim.units)if(u.human&&u.skins&&Object.keys(u.skins).length)out[u.id]=u.skins;return out;}
 room(){return {t:'room',v:2,code:this.code,pub:this.public,mode:this.gm(),map:this.sim.map,diff:this.diff,ranked:!!this.ranked,solo:this.sim.maxHumans===1,st:this.sim.phase,sl:this.sim.phase==='select'?Math.max(0,Math.ceil((this.selectAt-Date.now())/1000)):0,q:this.queueAt?Math.max(1,Math.ceil((this.queueAt-Date.now())/1000)):0,pl:[...this.sessions.values()].filter(s=>s.u).map(s=>({id:s.u.id,pid:s.u.profileId||null,n:s.u.name,p:s.u.ping??null,h:s.id===this.host?1:0})),bots:this.sim.units.filter(u=>!u.human).length,botsEnabled:this.botsEnabled&&!this.sim.maxHumans};}
 async advertise(){/* Private service-to-service directory writes, never browser reports. */const room=this.room();await this.env.DIRECTORY.get(this.env.DIRECTORY.idFromName('global')).fetch('https://internal/rooms',{method:'POST',body:JSON.stringify({room:{code:this.code,public:this.public,players:room.pl.length,mode:room.mode,map:room.map,state:room.st,solo:!!room.solo,ranked:!!room.ranked}})}).catch(()=>{});}
 // Faults (queue 1e): an exception from one message or one tick is caught, counted (metrics.errors) and logged with the room
 // code, phase, mode, message type and unit, never left to escape the handler / interval: an uncaught throw there can take
 // the Durable Object (and every socket in the room) down, which the page reports as 'Connection to the game server was
 // interrupted'. The first 10 faults are logged, then every 200th, so a fault repeating each tick cannot flood the log.
 fault(where,e,s){this.metrics.errors=(this.metrics.errors||0)+1;const n=this.faults=(this.faults||0)+1;if(n>10&&n%200!==0)return;try{console.error('[room '+this.code+'] '+where+' fault #'+n+' (phase '+this.sim?.phase+', mode '+this.gm()+(s?.u?', unit '+s.u.id+' '+s.u.agent:'')+'): '+(e&&e.stack||e));}catch{}}
 async message(ws,data){try{await this.handle(ws,data);}catch(e){let t='?';try{t=String(JSON.parse(data).t).slice(0,12);}catch{}this.fault('message '+t,e,this.sessions.get(ws));}}
 // The answer to a cast request ('ab'): ok, the request id n echoed (the page pairs it with the press to start the cast animation
 // exactly once), on a refusal the reason (castRejectReason: cooldown with s left, charges, ult, buy, suppressed, state), and the
 // round state where abilities are on (five / TDM abilities) so the page's charges follow at once.
 castAnswer(u,m,ok,why){const o={t:'ao',k:typeof m.k==='string'?m.k.slice(0,2):'',ok:!!ok};if(Number.isSafeInteger(m.n))o.n=m.n;
  if(!ok){const R=why?{r:why}:typeof castRejectReason==='function'?castRejectReason(this.sim,u,m):{r:'state'};/* a host without the import (vm harness) still answers */o.r=R.r;if(R.cd>0)o.cd=R.cd;}if(this.sim.phase==='game'&&(this.sim.mode==='five'||this.sim.tdmAbil))o.rs=this.wireRoundState(u);return o;}
 async handle(ws,data){const s=this.sessions.get(ws);if(!s)return;const now=Date.now(),el=Math.max(0,now-(s.rateAt??now))*GameRoom.RATE.perSecond/1000;s.credit=Math.min(GameRoom.RATE.burst,(s.credit??GameRoom.RATE.burst)+el);s.shed=Math.max(0,(s.shed||0)-el);s.rateAt=now;const over=--s.credit<0;if(over){s.credit=0;s.shed++;}if(typeof data!=='string'||data.length>2048||s.shed>GameRoom.RATE.shed){this.drop(ws);ws.close(1008,'Rate or size limit');return;}if(over)return;let m;try{m=JSON.parse(data);}catch(e){return;}if(!m||typeof m!=='object'||Array.isArray(m))return;this.metrics.incoming++;s.last=now;if(m.t==='in'&&typeof m.ct==='number')this.rtSample(s,m.ct);if(s.ackMode&&Number.isSafeInteger(m.q)&&m.q>=s.acked&&m.q<=s.sent)s.acked=m.q;if(m.t==='pong'){if(s.pingToken&&m.c===s.pingToken){s.u&&(s.u.ping=Math.max(1,Math.min(60000,now-s.pingAt)));s.pingToken=null;if(this.sim.phase==='room')this.broadcast(this.room());}return;}if(m.t==='pi'||m.t==='hb')return this.send(ws,{t:'po',c:m.c,h:m.t==='hb'?1:undefined});if(m.t==='lp'){if(s.u&&!s.ready&&s.loadStarted){const f=v=>{v=Number(v);return Number.isFinite(v)?Math.max(-1,Math.min(1,v)):-1;},sig=f(m.p)+'|'+f(m.m);s.loadPing=now;if(sig!==s.loadSig){if(s.loadSig!==undefined)s.loadMoved=now;s.loadSig=sig;}}return;}if(m.t==='vis'){s.hidden=m.h===1;if(s.hidden&&s.u){s.u.input={};s.u.pendingFire=s.u.pendingHeavy=s.u.pendingAlt=s.u.wireFire=false;}return;}if(m.t==='hi'){if(s.u||s.authenticating)return;const previous=this.resumeSession(m.resume);if(m.resume&&!previous){this.drop(ws);ws.close(4003,'Resume expired');return;}if(previous&&previous.s!==s){const old=previous.s,wasReady=old.ready||old.wasReady;this.sessions.delete(ws);if(previous.ws)this.sessions.delete(previous.ws);this.detached.delete(old.resume);const resumed={...old,last:now,ready:false,wasReady:false,resuming:!!wasReady,hidden:false,pingAt:0,pingToken:null,credit:GameRoom.RATE.burst,rateAt:now,batch:m.batch===1,delta:m.delta===1,deltaBase:null,ackMode:m.ack===1,sent:0,acked:0,pendingEvents:[],stateAt:0};resumed.u.input={};resumed.u.pendingFire=resumed.u.pendingHeavy=resumed.u.pendingAlt=resumed.u.wireFire=false;resumed.u.ping=null;resumed.u.triggerHeld=false;this.sessions.set(ws,resumed);if(this.host===s.id||!this.host)this.host=resumed.id;if(previous.ws)try{previous.ws.close(4001,'Session resumed');}catch{}this.send(ws,{t:'welcome',you:resumed.u.id,name:resumed.u.name,resume:resumed.resume,resumed:1});this.send(ws,{t:'sks',m:this.skinMap()});this.broadcast(this.room());if(this.sim.phase==='game')this.begin(ws,!!wasReady);this.advertise();return;}s.batch=m.batch===1;s.delta=m.delta===1;s.deltaBase=null;s.ackMode=m.ack===1;s.sel=m.sel===1;/* 'agent-select': the page runs the pick screen for this room */s.authenticating=true;let identity=null;try{const a=await this.env.DIRECTORY.get(this.env.DIRECTORY.idFromName('global')).fetch('https://internal/auth',{method:'POST',body:JSON.stringify({authenticate:m.token})});if(a.ok)identity=await a.json();}catch(e){}if(!this.sessions.has(ws))return;if(this.sim.units.filter(u=>u.human).length>=(this.sim.maxHumans||10)){this.drop(ws);ws.close(1008,this.sim.maxHumans?'Room full: '+(this.sim.gm==='skm'?'Skirmish is 1v1':'no free seat'):'Room full');return;}s.u=this.sim.add(m.n,Object.hasOwn(kits,m.ag)?m.ag:'Jett',true,this.priorTeam(identity?.id,m.n));s.u.profileId=identity?.id||null;s.u.skins=m.sk!==undefined&&this.cleanSkins(m.sk)||{};s.resume??=crypto.randomUUID()+crypto.randomUUID();this.send(ws,{t:'welcome',you:s.u.id,name:s.u.name,resume:s.resume});this.send(ws,{t:'sks',m:this.skinMap()});this.broadcast({t:'sk',id:s.u.id,s:s.u.skins});s.u.loading=true;s.loadStarted=Date.now();s.loadPing=s.loadMoved=0;s.loadSig=undefined;this.broadcast(this.room());if(this.sim.phase==='select'){this.picks?.set(s.u.id,{ag:Object.hasOwn(kits,s.u.agent)?s.u.agent:'Jett',lk:0,chose:0});this.selectRows();}if(this.sim.phase==='game')this.begin(ws);this.advertise();return;}if(!s.u)return;if(m.t==='rtc'){if(!s.u.profileId)return;const to=String(m.to||'');if(!to||to===s.u.profileId)return;const kind=String(m.kind||'');if(!['offer','answer','ice','bye'].includes(kind))return;if(kind!=='bye'&&JSON.stringify(m.data==null?null:m.data).length>30000)return;const msg={t:'rtc',from:s.u.profileId,name:s.u.name,kind,data:m.data};for(const [w,o]of this.sessions)if(o.u&&o.u.profileId===to)this.send(w,msg);return;}if(this.sim.phase==='select'&&(m.t==='pick'||m.t==='lock')){this.pickAgent(s,m);return;}if(m.t==='rematch'){this.rematch(ws,s).catch(e=>this.fault('rematch',e,s));return;}if(m.t==='resync'){if(s.delta){s.deltaBase=null;if(s.ackMode)s.acked=s.sent;}return;}if(m.t==='sk'){const c=this.cleanSkins(m.s);if(!c)return this.send(ws,{t:'skr'});s.u.skins=c;this.broadcast({t:'sk',id:s.u.id,s:c});return;}if((m.t==='start'||m.t==='queue'&&m.on!==0)&&s.id===this.host&&this.sim.phase==='room'&&this.short()){this.send(ws,{t:'qx',why:this.short()});return;}if(m.t==='start'&&s.id===this.host&&this.sim.phase==='room'&&!this.switching){if(this.comp){if(this.compq)this.compq=null;this.startMatch();return;}if(this.gm()==='dm'||SOLO_MODES.includes(this.gm())||ROUND_MODES.includes(this.gm()))this.startMatch();else this.startSelect();return;}if(m.t==='start'&&this.sim.phase==='post'){this.rematch(ws,s).catch(e=>this.fault('rematch',e,s));return;}if(m.t==='queue'&&s.id===this.host&&this.sim.phase==='room'){if(m.on===0)this.cancelQueue('Queue cancelled by the party leader');else if(!this.queueAt&&!this.switching){this.queueAt=Date.now()+GameRoom.QUEUE;this.queueSent=0;this.broadcast(this.room());}return;}if(m.t==='bots'){if(this.comp)return;if(s.id===this.host&&this.sim.phase==='room'&&typeof m.on==='boolean'&&!this.sim.maxHumans){this.cancelQueue('Queue cancelled: bots setting changed');this.botsEnabled=m.on;this.sim.noBots=!m.on;this.broadcast(this.room());}return;}if(m.t==='mode'){this.switchMode(ws,s,m).catch(e=>this.fault('mode',e,s));return;}if(m.t==='diff'){if(this.comp)return this.send(ws,{t:'df',ok:0,why:'Competitive always uses the standard rules',diff:this.diff});if(s.id!==this.host)return this.send(ws,{t:'df',ok:0,why:'Only the party leader can change difficulty',diff:this.diff});if(this.sim.phase!=='room'||!DIFF_NAMES.includes(m.diff))return this.send(ws,{t:'df',ok:0,why:this.sim.phase!=='room'?'Difficulty can only change in the lobby':'Invalid difficulty',diff:this.diff});this.diff=m.diff;this.sim.diff=this.diff;this.send(ws,{t:'df',ok:1,diff:this.diff});for(const w of this.sessions.keys())this.send(w,this.room());return;}if(m.t==='ready'){if(!s.ready){s.ready=true;s.u.loading=false;if(this.sim.mode!=='five'&&!s.resuming&&!SOLO_MODES.includes(this.gm()))this.sim.spawn(s.u);s.resuming=false;}return;}if(m.t==='bye'){this.drop(ws);ws.close(1000,'Left');return;}if(this.sim.phase==='game'&&s.ready){const ok=this.sim.command(s.u,m);if(m.t==='ab')this.send(ws,this.castAnswer(s.u,m,ok));if(['buy','sell','pick','dropw'].includes(m.t))this.send(ws,{t:'bo',ok,n:m.n,cr:s.u.credits,ld:[s.u.primary,s.u.secondary],a:s.u.armor,rg:s.u.rgn??null,ab:s.u.ability,bl:Array.isArray(s.u.purchases)?s.u.purchases.map(p=>p.n):[]});}else if(m.t==='ab'&&s.u)this.send(ws,this.castAnswer(s.u,m,false,'state'));/* a cast outside a live game is answered too: never a silent drop */}
 // A mode with a minimum player count (Skirmish 1v1: two) does not start short: the leader is told why ('qx').
 short(){const n=this.sim?.minHumans,have=[...this.sessions.values()].filter(s=>s.u).length;return n&&have<n?(this.sim.gm==='skm'?'Skirmish 1v1 needs a second player: share the room code':'Waiting for '+(n-have)+' more player'+(n-have>1?'s':'')):'';}
 // Agent Select (VALORANT Agent Select: hover, then Lock In, one countdown, no bans). The room seats its humans, then shows the
 // pick screen before a round mode / TDM / Escalation / Skirmish. The server owns the picks: a hovering player can still change,
 // a locked player cannot, two allies cannot lock the same agent, a player who picked nothing by the deadline cancels the match,
 // and a player who hovered gets that agent locked when the time runs out.
 startSelect(){if(this.sim.phase!=='room'||this.selectAt)return;/* a room of pages that did not ask for the pick screen starts at once */if([...this.sessions.values()].some(s=>s.u&&!s.sel))return this.startMatch();this.queueAt=0;this.picks=new Map();
  for(const s of this.sessions.values())if(s.u)this.picks.set(s.u.id,{ag:Object.hasOwn(kits,s.u.agent)?s.u.agent:'Jett',lk:0,chose:0});
  this.sim.phase='select';this.selectAt=Date.now()+GameRoom.SELECT*1000;this.selectSec=-1;this.selectRows();this.broadcast(this.room());}
 teamOf(id){for(const s of this.sessions.values())if(s.u&&s.u.id===id)return s.u.team;return null;}
 selectRows(){const now=Date.now(),pl=[];
  for(const s of this.sessions.values()){if(!s.u)continue;const k=this.picks.get(s.u.id)||{ag:s.u.agent,lk:0};pl.push({id:s.u.id,n:s.u.name,ag:k.ag,lk:k.lk?1:0,tm:s.u.team});}
  this.selectSec=Math.max(0,Math.ceil((this.selectAt-now)/1000));
  const m={t:'asel',sec:this.selectSec,mode:this.gm(),map:this.sim.map,need:pl.length,pl};
  for(const ws of this.sessions.keys())this.send(ws,m);return m;}
 pickAgent(s,m){if(this.sim.phase!=='select'||!s.u)return;const k=this.picks.get(s.u.id);if(!k||k.lk)return;
  const ag=typeof m.ag==='string'?m.ag:'',lock=m.t==='lock'||m.lock===1;if(!Object.hasOwn(kits,ag))return;
  if(lock)for(const [id,p]of this.picks)if(id!==s.u.id&&p.lk&&p.ag===ag&&this.teamOf(id)===s.u.team)return this.selectRows();/* an ally took it */
  k.ag=ag;k.chose=1;if(lock)k.lk=1;s.u.agent=ag;this.selectRows();this.maybeStartSelect();}
 maybeStartSelect(){if(this.sim.phase!=='select')return;const ps=[...this.sessions.values()].filter(s=>s.u);if(!ps.length)return;
  if(ps.every(s=>this.picks.get(s.u.id)?.lk))this.finishSelect(false);}
 finishSelect(timedOut){if(this.sim.phase!=='select')return;const ps=[...this.sessions.values()].filter(s=>s.u);
  const none=timedOut?ps.filter(s=>{const k=this.picks.get(s.u.id);return !k||(!k.chose&&!k.lk);}):[];
  if(none.length){this.sim.phase='room';this.selectAt=0;this.picks=null;/* VALORANT: the match is cancelled */
   this.broadcast({t:'qx',why:'Match cancelled · '+(none.length===1?none[0].u.name+' did not pick an agent':none.length+' players did not pick an agent')});
   this.broadcast(this.room());return;}
  for(const s of ps){const k=this.picks.get(s.u.id);if(k&&Object.hasOwn(kits,k.ag)){s.u.agent=k.ag;k.lk=1;}}
  this.selectAt=0;this.picks=null;this.sim.phase='room';this.startMatch();}
 // Rematch (VALORANT: the match ends, the party stays together and starts the next game). A fresh simulation with the same
 // players, mode and map; the room requeues at once (5 s) so nobody is left on the result screen. Any seated player may ask.
 async rematch(ws,s){if(this.sim.phase!=='post'){this.send(ws,{t:'rm',ok:0,why:this.sim.phase==='game'?'The match is still running':'The match has not started'});return;}
  if(this.rematching)return this.send(ws,{t:'rm',ok:0,why:'A rematch is already starting'});
  this.rematching=true;try{const old=this.sim,mode=this.gm()||old.mode,map=old.map,sim=this.qa(createSim(this.world,mode,map));sim.diff=this.diff;if(sim.soloBest&&old.soloBest){sim.soloBest={...old.soloBest};sim.soloBestSplits={...old.soloBestSplits};}if(this.ranked){sim.ranked=true;sim.minHumans=sim.maxHumans;sim.noBots=true;this.botsEnabled=false;}
   if(this.comp){sim.comp=true;this.botsEnabled=true;this.compq=null;}
   const seats=[...this.sessions.values(),...[...this.detached.values()].map(d=>d.s)].filter(x=>x.u);
   if(sim.maxHumans&&seats.length>sim.maxHumans)return this.send(ws,{t:'rm',ok:0,why:'This mode takes '+sim.maxHumans+' players: at most '+sim.maxHumans+' players in the room'});
   for(const x of seats){const u=x.u,nu=sim.add(u.name,u.agent,true,sim.mode==='dm'?null:u.team);nu.profileId=u.profileId;nu.skins=u.skins;x.u=nu;x.deltaBase=null;x.ready=false;x.wasReady=false;x.resuming=false;x.loadStarted=0;}
   sim.noBots=sim.noBots||!this.botsEnabled;this.sim=sim;this.match=null;this.saved=false;this.finishedParticipants=[];this.departedTeams=null;this.accumulator=0;this.selectAt=0;
   for(const [w,x]of this.sessions)if(x.u){this.send(w,{t:'welcome',you:x.u.id,name:x.u.name,resume:x.resume,rematch:1});this.send(w,{t:'sks',m:this.skinMap()});}
   this.queueAt=Date.now()+GameRoom.QUEUE;this.queueSent=0;this.broadcast(this.room());this.startTimer();this.advertise();this.send(ws,{t:'rm',ok:1});
  }finally{this.rematching=false;}}
 startMatch(){this.queueAt=0;this.match=crypto.randomUUID();this.saved=false;this.saveAttempts=0;this.sim.start(this.botsEnabled);for(const w of this.sessions.keys())this.begin(w);this.accumulator=0;this.startTimer();}
 cancelQueue(why){if(!this.queueAt)return false;this.queueAt=0;this.broadcast({t:'qx',why});this.broadcast(this.room());return true;}
 // Party mode switching: the leader (host) changes the room's mode and / or map while the party is in the lobby. A new simulation
 // replaces the old one and every member is re-seated in it (same name, agent, skins, profile, team for team modes) and told its
 // new unit id ('welcome'); everyone gets the new room. A queued start is cancelled. A map change loads that world first.
 async switchMode(ws,s,m){const reply=(ok,why)=>this.send(ws,{t:'mo',ok:ok?1:0,why,mode:this.gm(),map:this.sim.map});
  if(this.comp)return reply(false,'Competitive mode and map are set by matchmaking');if(s.id!==this.host)return reply(false,'Only the party leader can change the mode');if(this.sim.phase!=='room')return reply(false,'The match has started');if(this.switching)return reply(false,'Changing mode');
  const mode=typeof m.mode==='string'?m.mode:this.gm();let map=typeof m.map==='string'?m.map:this.sim.map;
  if(mode==='surf'&&!SURF_MAPS.includes(map))map='boreas';
  if(!supportedModes(this.env).includes(mode)||!mapAllowed(mode,map))return reply(false,'Unsupported map or mode');
  if(this.ranked&&!['retake','rifle'].includes(mode))return reply(false,'Ranked rooms only switch between Retake and Rifle');
  if(mode===this.gm()&&map===this.sim.map)return reply(true);
  this.cancelQueue('Queue cancelled: the party leader changed the '+(map!==this.sim.map&&mode===this.gm()?'map':'mode'));
  this.switching=true;let world;try{world=map===this.sim.map?this.world:mode==='surf'?SURF_WORLD:await loadWorld(this.env.ASSETS,map);}catch(e){this.switching=false;return reply(false,'Map unavailable');}
  this.switching=false;if(this.sim.phase!=='room')return reply(false,'The match has started');
  const old=this.sim,sim=this.qa(createSim(world,mode,map));sim.diff=this.diff;if(sim.soloBest&&old.soloBest){sim.soloBest={...old.soloBest};sim.soloBestSplits={...old.soloBestSplits};}if(sim.maxHumans){this.botsEnabled=false;sim.noBots=true;}if(this.ranked){sim.ranked=true;sim.minHumans=sim.maxHumans;this.botsEnabled=false;sim.noBots=true;}const seats=[...this.sessions.values(),...[...this.detached.values()].map(d=>d.s)].filter(x=>x.u);
  if(sim.maxHumans&&seats.length>sim.maxHumans)return reply(false,(sim.gm==='skm'?'Skirmish is 1v1':'This mode takes '+sim.maxHumans+' players')+': at most '+sim.maxHumans+' players in the room');
  for(const x of seats){const u=x.u,nu=sim.add(u.name,u.agent,true,old.mode==='dm'||sim.mode==='dm'?null:u.team);nu.profileId=u.profileId;nu.skins=u.skins;nu.loading=u.loading;x.u=nu;}
  sim.noBots=sim.noBots||!this.botsEnabled;this.world=world;this.sim=sim;for(const [w,x]of this.sessions)if(x.u){this.send(w,{t:'welcome',you:x.u.id,name:x.u.name,resume:x.resume,switched:1});this.send(w,{t:'sks',m:this.skinMap()});}
  this.broadcast(this.room());this.advertise();reply(true);}
 begin(ws,resuming=false){const s=this.sessions.get(ws);if(!s?.u)return;s.deltaBase=null;s.resuming=resuming;s.ready=false;s.u.loading=!resuming;s.loadStarted=Date.now();s.loadPing=s.loadMoved=0;s.loadSig=undefined;this.send(ws,{t:'sks',m:this.skinMap()});this.send(ws,{t:'start',v:2,resumed:resuming?1:undefined,mode:this.sim.mode,gm:this.gm(),map:this.sim.map,you:s.u.id,team:s.u.team,tl:this.sim.remaining,len:this.sim.matchLen||570,win:this.sim.roundWin??this.sim.maxKills,diff:this.diff,u:this.view({u:this.sim.rows()},s.u).u,k:{},d:{},authoritative:true,...(this.sim.mode==='five'?{atk:this.sim.atk===0?1:0,ld:[s.u.primary,s.u.secondary],me:s.u.credits,rs:this.wireRoundState(s.u)}:this.sim.tdmAbil?{tab:1,rs:this.wireRoundState(s.u)}:{})/* tab: TDM abilities + ults on the server (tdm.js); a page without it keeps its own TDM abilities off online */});}
 tickBody(){const lag=this.lag,n=Date.now(),rn=this.rtLast=this.now()/* room clock: simulation step and serverTime (see rtSample); n: the object's clock, for timeouts / pings / queues */,start=performance.now(),bytes0=this.metrics.bytes,wireBytes0=lag?.wireBytes||0,messages0=this.metrics.messages||0,late=Math.max(0,rn-this.last-(this.tickMs||50)),raw=Math.max(0,(rn-this.last)/1000),dt=Math.min(.2,raw);this.last=rn;this.expire(n);for(const [w,s]of this.sessions)if(s.u&&(!s.pingAt||n-s.pingAt>=2000)){s.pingAt=n;s.pingToken=crypto.randomUUID();this.send(w,{t:'ping',c:s.pingToken});}if(!this.sim||this.sim.phase==='closed')return;if(this.compq&&this.sim.phase==='room'){const have=[...this.sessions.values()].filter(s=>s.u).length;if(have>=this.compq.expect||n-this.compq.at>=GameRoom.COMP_JOIN){this.compq=null;this.startMatch();}}if(this.queueAt&&this.sim.phase==='room'){if(n>=this.queueAt&&!this.switching){const why=this.short();if(why)this.cancelQueue('Queue cancelled: '+why);else if(this.gm()==='dm'||SOLO_MODES.includes(this.gm())||ROUND_MODES.includes(this.gm())||this.comp)this.startMatch();else this.startSelect();}else{const q=Math.ceil((this.queueAt-n)/1000);if(q!==this.queueSent){this.queueSent=q;this.broadcast(this.room());}}}if(this.sim.phase==='select'){const q=Math.max(0,Math.ceil((this.selectAt-n)/1000));if(q!==this.selectSec)this.selectRows();if(n>=this.selectAt)this.finishSelect(true);}const active=[...this.sessions.values()].some(s=>s.ready&&s.u);const owed=(this.accumulator||0)+dt;this.accumulator=active?Math.min(.2,owed):0;if(active&&this.sim.phase==='game')this.metrics.droppedMs=(this.metrics.droppedMs||0)+Math.round(1000*(raw-dt+owed-this.accumulator));if(lag)lag.attach(this.sim);const simStart=lag?performance.now():0;let steps=0;const step=this.stepDt||.05;/* a step is taken once half of it is owed (the clock may lead by up to half a step): a timer that fires every ~1/60 s with ms jitter then steps once per tick, where a full-step threshold sat on the boundary and alternated 0 and 2 steps (40 frames/s carrying 60 steps, bunched) *//* behind by two steps or more (a late tick, see startTimer): the time owed is made up in double steps, at most the 50 ms the room stepped by before 40 Hz - half the simulation work per second owed, so catching up cannot itself make the next tick late */while(this.accumulator>=step*.5-1e-9){const d=this.accumulator>=step*2-1e-9?Math.min(.05,step*2):step;try{this.sim.step(d);steps++;}catch(e){this.fault('tick step',e);}this.accumulator-=d;}if(lag){lag.add('simulationMs',performance.now()-simStart);lag.add('steps',steps);lag.add('timerLateMs',late);}let wireStart=lag?performance.now():0;let snap;try{snap=this.sim.snapshot();if(lag){const built=performance.now();lag.add('snapshotBuildMs',built-wireStart);wireStart=built;}snap.serverTime=rn-this.accumulator*1000;snap.tickIntervalMs=+(this.tickMs||50).toFixed(3);snap.serverMetrics={ticks:this.metrics.ticks};this.metrics.steps=(this.metrics.steps||0)+steps;/* pacing counters (metrics.steps / pumped / droppedMs / rtAnchor) stay server-side: on the wire they cost every seat ~3 KB/s */for(const [w,s]of this.sessions){try{if(n-s.last>(s.ready?(s.hidden?GameRoom.IDLE.hidden:GameRoom.IDLE.ready):GameRoom.IDLE.loading)){this.drop(w,true);w.close(1001,'Connection idle');continue;}if(this.sim.phase==='game'&&!s.ready&&s.loadStarted&&this.loadExpired(s,n)){this.drop(w);w.close(4002,'Load timed out');continue;}if(s.ready&&(steps||!s.stateAt||this.sim.phase!=='game'))this.state(w,s,snap,n)/* a timer tick with no sim step (the timer ran early) has nothing new: no duplicate frame (a session's first frame goes out at once) */;}catch(e){this.fault('tick state',e,s);}}if(this.sim.mode==='five'||this.sim.tdmAbil){for(const e of this.sim.castEvents.splice(0))for(const [ws,s]of this.sessions)this.send(ws,s.u&&typeof fogCast==='function'?fogCast(this.sim,e,s.u):e);/* fog of war: a hidden caster's eye / aim never leave the server (fog.js fogCast) */for(const e of this.sim.roundEvents.splice(0)){for(const [ws,s]of this.sessions){if(!s.u)continue;if(e.t==='rd')this.send(ws,{t:'rd',ld:[s.u.primary,s.u.secondary],cr:s.u.credits,b:this.sim.buy,atk:this.sim.atk===0?1:0});else this.send(ws,{...e,u:this.view({u:this.sim.rows()},s.u).u,k:snap.k,d:snap.d,me:s.u.credits});}}}}catch(e){this.fault('tick send',e);}const ms=performance.now()-start;if(lag){lag.add('fanoutMs',performance.now()-wireStart);lag.add('tickMs',ms);lag.add('wireBytes',(lag.wireBytes||0)-wireBytes0);lag.add('wireChars',this.metrics.bytes-bytes0);lag.add('messages',this.metrics.messages-messages0);}this.metrics.ticks++;this.metrics.cpuMs+=ms;this.metrics.maxTickMs=Math.max(ms,this.metrics.maxTickMs);if(this.metrics.ticks%(this.advertEvery||100)===0)this.advertise();if(this.sim.phase==='post'){try{this.saveResults()?.catch?.(e=>this.fault('save',e));}catch(e){this.fault('save',e);}const end={...snap,t:'end',over:this.sim.mode!=='dm'?(this.sim.scores[0]===this.sim.scores[1]?null:this.sim.scores[0]>this.sim.scores[1]?'t':'r'):this.sim.units.toSorted((a,b)=>b.kills-a.kills)[0]?.name};try{if(typeof this.sim.summary==='function')end.sum=this.sim.summary();}catch(e){this.fault('summary',e);}/* the end-screen report (MVP, scoreboard, round history): this frame only */this.broadcast(end);this.stopTimer();}}
 // After the result is stored, Directory returns the Competitive rank change of every seated profile (RR, rank up / rank down,
// placement): each such player gets one 'rank' frame for the short rank-up / rank-down moment on the end screen.
 sendRanks(rows){for(const [ws,s]of this.sessions)if(s.u&&s.u.profileId){const row=rows.find(x=>x.id===s.u.profileId);if(row)this.send(ws,{t:'rank',r:row});}}
 async saveResults(){if(this.saved||this.saving)return;this.saving=true;const sc=Array.isArray(this.sim.scores)?this.sim.scores:[0,0],win=sc[0]===sc[1]?null:sc[0]>sc[1]?0:1;const records=new Map();for(const u of this.finishedParticipants.concat(this.sim.units)){if(!u.human||!u.profileId)continue;const prior=records.get(u.profileId);records.set(u.profileId,{id:u.profileId,name:u.name,kills:(prior?.kills||0)+u.kills,deaths:(prior?.deaths||0)+u.deaths,team:u.team});}/* DM winner: compare a rejoined player's whole match (all stints), not only the last one. */const best=Math.max(0,...this.sim.units.filter(u=>!u.human||!u.profileId).map(u=>u.kills),...[...records.values()].map(r=>r.kills));const results=[...records.values()].map(({team,...r})=>({...r,a:0,s0:sc[0]|0,s1:sc[1]|0,won:this.sim.mode!=='dm'?team===win:r.kills===best}));try{const r=await this.env.DIRECTORY.get(this.env.DIRECTORY.idFromName('global')).fetch('https://internal/results',{method:'POST',body:JSON.stringify({match:this.match,results,diff:this.diff,mode:this.gm(),bots:this.sim.units.some(u=>!u.human),ranked:!!this.ranked})});if(!r.ok)throw Error('Result save failed');this.saved=true;try{const data=await r.json();if(data&&Array.isArray(data.ranks)&&data.ranks.length&&this.sim.phase==='post')this.sendRanks(data.ranks);}catch(e){}}catch(e){this.saveAttempts=(this.saveAttempts||0)+1;if(this.saveAttempts<5)this.ctx.waitUntil(new Promise(resolve=>setTimeout(resolve,1000)).then(()=>{this.saving=false;return this.saveResults();}));else console.error('Completed result save failed',this.match);}finally{this.saving=false;}}
 /* Team a returning player had before leaving (by profile, else by name for guests), so a rejoin restores their side. */
 priorTeam(profileId,name){const t=this.departedTeams;if(!t)return null;const n='n:'+String(name||'Agent').replace(/[^A-Za-z0-9 _.\-]/g,'').slice(0,16)||'Agent';return profileId&&t.has('p:'+profileId)?t.get('p:'+profileId):t.has(n)?t.get(n):null;}
 drop(ws,transient=false){const s=this.sessions.get(ws);if(!s)return;this.sessions.delete(ws);if(transient&&s.u&&s.resume&&['room','game'].includes(this.sim.phase)){s.wasReady=s.ready||s.resuming;s.ready=false;s.u.input={};s.u.pendingFire=s.u.pendingHeavy=s.u.pendingAlt=s.u.wireFire=false;s.u.triggerHeld=false;this.detached.set(s.resume,{s,until:Date.now()+GameRoom.RESUME});}else this.depart(s);if(this.host===s.id&&!(transient&&this.detached.has(s.resume))){this.host=this.sessions.values().next().value?.id||null;this.cancelQueue('Queue cancelled: the party leader left');}if(!this.sessions.size&&!this.detached.size){this.stopTimer();if(this.sim.phase!=='post')this.sim.phase='closed';}this.broadcast(this.room());this.advertise();}
 depart(s){if(this.host===s.id){this.host=[...this.sessions.values()].find(x=>x!==s&&x.u)?.id||null;this.cancelQueue('Queue cancelled: the party leader left');}if(s.u){if(this.sim.phase==='game'){this.departedTeams??=new Map();this.departedTeams.set(s.u.profileId?'p:'+s.u.profileId:'n:'+s.u.name,s.u.team);}if(this.sim.phase==='game'&&s.u.profileId)this.finishedParticipants.push(s.u);this.sim.release?.(s.u);this.sim.units=this.sim.units.filter(u=>u!==s.u);if(this.sim.phase==='game'&&this.sessions.size&&this.sim.units.length<10&&!this.sim.noBots){/* no bot takes a Skirmish seat: the round waits for the player (modes.js SkirmishSimulation) */const b=this.sim.add('Bot '+s.u.agent,s.u.agent,false,this.sim.mode==='dm'?null:s.u.team);this.sim.takeOver?.(b,s.u);}}if(this.sim.phase==='select'){this.picks?.delete?.(s.u.id);this.selectRows();this.maybeStartSelect();}}
}
