// Online parity inventory: every offline mode and gameplay system must map to an online mode,
// a gated online mode, or an explicit known gap. Update this table when a phase closes a gap.
//   node work/test_online_parity_matrix.cjs   (in test_all)
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const worker=fs.readFileSync(path.join(root,'server','src','worker.js'),'utf8');

// Offline mode id -> online mode id and state. `gap` names the remaining difference.
const MODES={
  unrated:{online:'five',state:'live'},
  swift:{online:'swift',state:'live'},
  sr:{online:'sr',state:'live'},
  dm:{online:'dm',state:'live'},
  tdm:{online:'tdm',state:'live'},
  esc:{online:'esc',state:'live'},
  rep:{online:'rep',state:'live'},
  retake:{online:'retake',state:'live',note:'3v3 round mode, bots fill, casual'},
  duel:{online:'duel',state:'live',note:'Operator 1v1 round mode, bots fill, casual'},
  rifle:{online:'rifle',state:'live',note:'2v2 rifle round mode, bots fill, casual'},
  surf:{online:'surf',state:'live',note:'server-backed solo time trial on Boreas/Utopia hulls, checkpoints, per-map best, not ranked'},
  aim:{online:'aim',state:'live',note:'server-backed 60 s solo target score with every AIM_W gun, not ranked'},
  range:{online:'range',state:'live',note:'server-backed solo range drills (free, strafing bots, Spike defuse, spray wall) and free buy menu, not ranked'},
  custom:{online:null,state:'hub',note:'online Custom/Practice hub lists every offline practice entry wired to its online mode or solo room, not a rules editor'}
};
// Gameplay systems: live, partial, missing, or online-only.
const SYSTEMS={
  agents:'live', abilities:'live', economy:'live', spike:'live', devices:'live',
  rounds:'live', endScreens:'live', career:'live', settings:'live', cosmetics:'live',
  mapFeatures:'live', sprays:'live', botDifficulty:'live', ranked:'live', skirmish:'online-only'
};
const OFFLINE_TABS=[...html.matchAll(/data-q="([a-z]+)"/g)].map(m=>m[1]);
const ONLINE_BUTTONS=[...html.matchAll(/data-om="([a-z]+)"/g)].map(m=>m[1]);

(async()=>{
  const modes=await import('../server/src/modes.js');
  const all=new Set(modes.ALL_MODES), spike=new Set(['five',...modes.SPIKE_VARIANTS]);
  const wc=JSON.parse(fs.readFileSync(path.join(root,'server','wrangler.jsonc'),'utf8').replace(/^\s*\/\/.*$/mg,''));
  const live=new Set(['dm','tdm','esc','skm','surf','aim','range','retake','rifle','duel']);
  if((wc.vars||{}).ENABLE_SPIKE==='true')for(const m of spike)live.add(m);
  const fails=[];
  const fail=s=>fails.push(s);

  // Every offline tab must be in the inventory. The Custom hub holds the other offline modes.
  const tabs=new Set(OFFLINE_TABS), HUB={retake:'goBtn',duel:'duelBtn',rifle:'rifleBtn',surf:'surfBtn',aim:'aimBtn',range:'xRg'};
  for(const q of tabs)if(!MODES[q])fail('offline tab has no parity entry: '+q);
  for(const q of Object.keys(MODES))if(!tabs.has(q)&&!HUB[q])fail('parity entry has no offline tab or hub control: '+q);
  for(const [q,id] of Object.entries(HUB))if(!html.includes('id="'+id+'"'))fail(q+': offline hub control missing: #'+id);

  // Every mapped online mode must exist in modes.js; every modes.js mode must be reachable from the inventory.
  const mapped=new Set(Object.values(MODES).map(m=>m.online).filter(Boolean));
  for(const m of mapped)if(!all.has(m))fail('mapped online mode is not in ALL_MODES: '+m);
  for(const m of all)if(!mapped.has(m)&&m!=='skm')fail('online mode has no offline mapping: '+m);
  if(!all.has('skm'))fail('online-only Skirmish 1v1 is missing from ALL_MODES');

  // State must agree with the mode lists and the online buttons.
  for(const [q,m] of Object.entries(MODES)){
    if(m.state==='live'&&!live.has(m.online))fail(q+': live mode is not in the live worker list: '+m.online);
    if(m.state==='hub'&&m.online!==null)fail(q+': hub entry has an online server id');
    if(m.state==='gated'&&!spike.has(m.online))fail(q+': gated mode is not a Spike-gated mode: '+m.online);
    if(m.state==='missing'&&m.online!==null)fail(q+': missing mode has an online id');
    if(m.online&&!ONLINE_BUTTONS.includes(m.online))fail(q+': online button missing for '+m.online);
  }
  for(const b of ONLINE_BUTTONS)if(!mapped.has(b)&&b!=='skm'&&b!=='custom')fail('online button has no inventory mapping: '+b);

  // The worker must still expose the live list and the Spike gate.
  if(!/const KEYS=\[[^\]]+\],MODES=\['dm','tdm','esc','skm','surf','aim','range','retake','rifle','duel'\]/.test(worker))fail('worker live mode list changed; update the parity test');
  if(!/ENABLE_SPIKE==='true'/.test(worker))fail('worker Spike gate missing');
  if((wc.vars||{}).ENABLE_SPIKE!=='true')fail('production wrangler must enable Spike');

  // Every system must have an explicit state.
  for(const [k,v] of Object.entries(SYSTEMS))if(!['live','partial','missing','online-only'].includes(v))fail('bad system state: '+k+'='+v);
  if(!ONLINE_BUTTONS.includes('custom'))fail('online Custom hub button missing');
  if(!html.includes('id="xOnHub"'))fail('online Custom/Practice hub missing');
  for(const id of ['goBtn','pmRetake','pm5v5','pmMini','vsQuick','duelBtn','rifleBtn','surfBtn','utoBtn','aimBtn','xqRange'])if(!new RegExp('data-hub-src="[^"]*\\b'+id+'\\b').test(html))fail('online Custom hub missing offline practice entry: '+id);
  for(const d of ['free','strafe','spike','spray'])if(!html.includes('data-hub-src="xRg:'+d+'"'))fail('online Custom hub missing Range drill: '+d);
  if(/createSim\([^)]*'custom'|mode==='custom'.*connect/.test(worker))fail('Custom must not start a server mode');

  if(fails.length){console.error('FAIL online parity matrix:\n - '+fails.join('\n - '));process.exit(1);}
  const missing=Object.entries(MODES).filter(([,m])=>m.state==='missing').map(([q])=>q);
  const partial=Object.entries(SYSTEMS).filter(([,v])=>v==='partial'||v==='missing').map(([k,v])=>k+'='+v);
  console.log('Online parity inventory: '+Object.keys(MODES).length+' offline modes mapped ('+missing.length+' known missing: '+missing.join(', ')+'); '+Object.keys(SYSTEMS).length+' systems tracked ('+partial.length+' partial/missing); online buttons '+ONLINE_BUTTONS.length+'; modes.js '+all.size);
})().catch(e=>{console.error(e&&e.stack||e);process.exit(1);});
