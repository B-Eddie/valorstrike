// Online Custom / Practice hub (Area 7): every offline practice entry is listed in the online panel's Custom hub
// and each entry is wired to its online mode or solo room (Retake, 5v5, Play Versus, Duel, Rifle, Surf Boreas/Utopia,
// Aim Training, Range and the four Range drills). The hub is shown only while Custom is selected outside a room.
const assert=require('assert/strict');
const {boot}=require('./page_harness.cjs');
const H=boot({seed:31});
const xe=H.xe,doc=H.doc,$=id=>doc.getElementById(id),fails=[];
const check=(ok,msg)=>{if(!ok)fails.push(msg);};
(async()=>{
 const hub=$('xOnHub');
 check(!!hub,'#xOnHub exists in the online panel');
 if(!hub){console.log('FAIL online custom hub:\n - '+fails.join('\n - '));process.exit(1);}
 // Default mode is not Custom: hub hidden.
 xe("MP.mode='tdm';mpUI();true");
 check(hub.hidden===true,'hub hidden when a standard mode is selected');
 // Custom selected outside a room: hub visible, quick/create disabled, description names the hub.
 xe("MP.mode='custom';mpUI();true");
 check(hub.hidden===false,'hub visible when Custom is selected');
 check($('xOnQuick').disabled===true&&$('xOnCreate').disabled===true,'Quick Match / Create private disabled while Custom is selected');
 const desc=($('xOnDesc')||{}).textContent||'';
 check(/Custom \/ Practice/.test(desc)&&/every offline practice entry/.test(desc),'Custom description names the practice hub: '+JSON.stringify(desc));
 // Every offline practice entry has a hub row.
 const btns=[...hub.querySelectorAll('[data-hub-mode]')];
 const srcs=btns.flatMap(b=>(b.dataset.hubSrc||'').split(/\s+/).filter(Boolean));
 const modes=new Set(btns.map(b=>b.dataset.hubMode));
 for(const id of ['goBtn','pmRetake','pm5v5','pmMini','vsQuick','duelBtn','rifleBtn','surfBtn','utoBtn','aimBtn','xqRange'])check(srcs.includes(id),'hub lists offline practice entry #'+id);
 for(const d of ['free','strafe','spike','spray'])check(srcs.includes('xRg:'+d),'hub lists offline Range drill '+d);
 for(const m of ['retake','five','versus','duel','rifle','surf','aim','range'])check(modes.has(m),'hub maps online mode '+m);
 check(btns.some(b=>b.dataset.hubMode==='surf'&&b.dataset.hubMap==='boreas'),'hub lists Surf Boreas');
 check(btns.some(b=>b.dataset.hubMode==='surf'&&b.dataset.hubMap==='utopia'),'hub lists Surf Utopia');
 const labels=btns.map(b=>b.textContent).join(' | ');
 for(const t of ['Retake 3v3','Retake vs bots','5v5 vs bots','Play Versus','Operator Duel','Rifle 2v2','Surf · Boreas','Surf · Utopia','Aim Training','Range'])check(labels.includes(t),'hub label missing: '+t);
 // Every offline practice control exists in the page (the hub mirrors the real offline entries).
 for(const id of ['goBtn','pmRetake','pm5v5','pmMini','vsQuick','duelBtn','rifleBtn','surfBtn','utoBtn','aimBtn','xqRange','xRg'])check(!!$(id),'offline practice control missing: #'+id);
 // Custom itself never starts a server mode.
 xe("MP.mode='custom';MP.msg='';mpCreate(false,'custom');true");
 check(!/Creating|Opening/.test(xe('MP.msg')||''),'mpCreate refuses Custom as a server mode');
 // Click every hub row: it selects the online mode/map and creates the matching room.
 xe("window.__hubCalls=[];mpCreate=function(pub,mode){window.__hubCalls.push({pub:pub,mode:mode,mpMode:MP.mode,mpMap:MP.map,xq:window.xQMap});};true");
 for(const b of btns){
  xe("MP.mode='custom';MP.map='ascent';window.xQMap='ascent';MP.hubDrill=null;mpUI();true");
  b.click();
  const calls=xe('window.__hubCalls'),call=calls[calls.length-1];
  const want=b.dataset.hubMode==='versus'?null:b.dataset.hubMode;
  check(!!call,'hub row did not call mpCreate: '+b.textContent);
  if(!call)continue;
  check(call.pub===false,'hub row creates a private room: '+b.textContent);
  if(want)check(call.mode===want,'hub row mode '+want+' (got '+call.mode+'): '+b.textContent);
  else check(['duel','rifle'].includes(call.mode),'Play Versus maps to Duel or Rifle (got '+call.mode+')');
  check(call.mpMode===call.mode,'hub row selects MP.mode '+call.mode+' (got '+call.mpMode+')');
  if(b.dataset.hubMode==='surf'){
   const sm=b.dataset.hubMap;
   check(call.mpMap===sm&&call.xq===sm,'hub row Surf map '+sm+' (got '+call.mpMap+'/'+call.xq+')');
   check($('xOnMap').value===sm,'hub row sets #xOnMap to '+sm);
  }else{
   check(call.mpMap==='ascent'&&call.xq==='ascent','hub row leaves standard map Ascent (got '+call.mpMap+'/'+call.xq+'): '+b.textContent);
  }
  const drill=b.dataset.hubDrill||null;
  check(xe('MP.hubDrill')===drill,'hub row Range drill '+(drill||'none')+' (got '+xe('MP.hubDrill')+')');
 }
 // In a room the hub is hidden (Custom is a lobby-only hub).
 xe("MP.on=true;MP.mode='custom';mpUI();true");
 check(hub.hidden===true,'hub hidden inside a room');
 xe("MP.on=false;MP.mode='tdm';mpUI();true");
 const errs=H.errors.filter(e=>!/unexpected external script/.test(e.msg||''));
 check(errs.length===0,'page errors: '+JSON.stringify(errs.slice(0,3)));
 if(fails.length){console.log('FAIL online custom hub ('+fails.length+'):\n - '+fails.join('\n - '));process.exit(1);}
 console.log('Online Custom/Practice hub: '+btns.length+' entries cover every offline practice control and Range drill, wired to Retake / 5v5 / Versus / Duel / Rifle / Surf Boreas+Utopia / Aim / Range solo rooms');
 process.exit(0);
})().catch(e=>{console.error(e&&e.stack||e);process.exit(1);});
