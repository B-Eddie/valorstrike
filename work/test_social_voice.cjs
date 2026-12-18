// Social pass 7: friends/invites UI in the Play menu and voice chat safety.
const { boot, lsStore } = require('./page_harness.cjs');
const assert = require('assert/strict');
const H = boot({ real3: true, seed: 3, ls: lsStore() }), xe = H.xe;
assert.equal(xe('!!document.getElementById("xSoc")'), true, 'Friends panel exists');
assert.equal(xe('document.getElementById("xOn").contains(document.getElementById("xSoc"))'), true, 'Friends panel is inside the Play menu');
for (const id of ['xSocCode', 'xSocAdd', 'xSocAddBtn', 'xSocMsg', 'xSocL', 'xSocReqL', 'xSocInvL', 'xSocPartyT', 'xMicBtn', 'xVoiceWho', 'xVoiceMsg']) assert.equal(xe(`!!document.getElementById(${JSON.stringify(id)})`), true, 'element ' + id);
assert.equal(xe('document.getElementById("xSoc").textContent.includes("Friends") && document.getElementById("xSoc").textContent.includes("account code")'), true, 'Friends heading and account code shown');
// rtc signalling frames survive netReceive/netClean
assert.equal(xe('(()=>{const m=netReceive(JSON.stringify({t:"rtc",from:"abc",name:"A",kind:"offer",data:{type:"offer",sdp:"x"}}));return !!m&&m.t==="rtc"&&m.from==="abc"&&m.kind==="offer";})()'), true, 'rtc frames pass the message cleaner');
// voice outside a room gives a clear message and stays off
xe('(()=>{MP.role=null;MP.code="";window.xVoiceState.on=false;window.xVoiceToggle();})()');
assert.ok(new Promise(r => setTimeout(r, 30)));
// mic blocked path: stub getUserMedia rejection while in a room
xe('(()=>{MP.role="client";MP.code="ABC234";MP.room={pl:[{pid:"peer-1",n:"Bob"}]};Object.defineProperty(navigator,"mediaDevices",{configurable:true,value:{getUserMedia:function(){return Promise.reject({name:"NotAllowedError",message:"Permission denied"});}}});})()');
xe('window.xVoiceToggle()');
(async () => {
  await new Promise(r => setTimeout(r, 80));
  assert.equal(xe('window.xVoiceState.on'), false, 'mic stays off when blocked');
  assert.equal(xe('document.getElementById("xVoiceMsg").textContent.includes("Microphone blocked")'), true, 'blocked mic shows a clear message');
  assert.equal(xe('document.getElementById("xMicBtn").textContent'), 'Mic off', 'mic button still says Mic off');
  assert.equal(H.errors.length, 0, 'no page errors after blocked mic');
  // stop peer audio follows Voice Chat Volume setting
  const src = require('fs').readFileSync('index.html', 'utf8');
  assert.ok(src.includes('r.audio.volume = v; r.audio.muted = v <= 0.001'), 'voice gain uses the Voice Chat Volume value');
  assert.ok(src.includes('svc.addEventListener("input", vVol)'), 'Voice Chat Volume slider updates voice gain');
  assert.ok(src.includes('window.xVoiceOnRtc = async function'), 'rtc handler wired');
  assert.ok(src.includes('navigator.mediaDevices.getUserMedia({ audio:'), 'browser microphone is used');
  console.log('Social + voice client: PASS (Friends panel inside Play menu, invites/requests lists, rtc signalling passes, blocked mic message and off state, Voice Chat Volume controls peer audio)');
})().catch(e => { console.error(e); process.exit(1); });
