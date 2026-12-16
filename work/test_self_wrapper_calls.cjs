// Call the saved-reference wrappers directly: after load (saved reference present/same), with the saved reference
// cleared (null), with a distinct earlier reference, and after a round clear (jClear). Old handles must finish their
// done() work and new dfx handles must leave dfxLive, without a recursive wrapper call.
const assert=require('assert/strict');
const {boot}=require('./page_harness.cjs');
const H=boot({real3:true,seed:3});
const out=H.xe(`(()=>{
  const res={checked:0,failed:[]};
  const ok=(cond,msg)=>{res.checked++;if(!cond)res.failed.push(msg);};
  const call=(name,fn)=>{try{fn();return 'ok';}catch(e){return e.name+': '+e.message;}};
  const set=(n,v)=>{eval(n+'=v');};
  const orig={b2YoxEnd0,b2IsoxEnd0,b2NeoxEnd0,b2IsoxReset0};
  function checkEnd(name,fn,live,saved){
    let d=0,fx={done(){d++;}},r;live.push(fx);r=call(name+' loaded',()=>fn({fx}));
    ok(r==='ok',name+' loaded threw '+r);ok(d===1&&live.indexOf(fx)<0,name+' loaded cleanup');
    set(saved,null);d=0;fx={done(){d++;}};live.push(fx);r=call(name+' null',()=>fn({fx}));
    ok(r==='ok',name+' null threw '+r);ok(d===1&&live.indexOf(fx)<0,name+' null cleanup');
    let oldCalls=0,oldArg=null;
    set(saved,function(h){oldCalls++;oldArg=h;if(h&&h.fx){const i=live.indexOf(h.fx);if(i>=0)live.splice(i,1);h.fx.done();}});
    d=0;fx={done(){d++;}};live.push(fx);const h={fx};r=call(name+' distinct',()=>fn(h));
    ok(r==='ok',name+' distinct threw '+r);ok(oldCalls===1&&oldArg===h&&d===1,name+' distinct delegate calls='+oldCalls);
    set(saved,orig[saved]);
  }
  checkEnd('yoxEnd',yoxEnd,yoxLive,'b2YoxEnd0');
  checkEnd('isoxEnd',isoxEnd,isoxLive,'b2IsoxEnd0');
  checkEnd('neoxEnd',neoxEnd,neoxLive,'b2NeoxEnd0');
  // dfx handles still go through dfxEnd, not the old arrays.
  let d=0,fx={done(){d++;}};yoxLive.push(fx);let df=dfxNew(5,0,0,0),h={fx:df};let r=call('yoxEnd dfx',()=>yoxEnd(h));
  ok(r==='ok'&&!dfxLive.includes(df)&&d===0,'yoxEnd dfx handle cleanup '+r);
  // isoxReset: old lane + dfx lane, saved reference present (same), absent (null), and distinct.
  function checkReset(label){
    let d=0,fx={done(){d++;}};isoxLive.push(fx);let df=dfxNew(5,0,0,0);
    const r=call('isoxReset '+label,()=>isoxReset());
    ok(r==='ok','isoxReset '+label+' threw '+r);ok(d===1&&isoxLive.length===0&&!dfxLive.includes(df),'isoxReset '+label+' cleanup');
  }
  checkReset('loaded');
  set('b2IsoxReset0',null);checkReset('null');
  let oldCalls=0;set('b2IsoxReset0',function(){oldCalls++;const fx=isoxLive.shift();if(fx)fx.done();});
  df=dfxNew(5,0,0,0);checkReset('distinct');ok(oldCalls===1,'isoxReset distinct delegate calls='+oldCalls);
  // Round clear: jClear calls the wrappers; then each still handles an old handle and isoxReset handles both lanes.
  set('b2YoxEnd0',orig.b2YoxEnd0);set('b2IsoxEnd0',orig.b2IsoxEnd0);set('b2NeoxEnd0',orig.b2NeoxEnd0);set('b2IsoxReset0',orig.b2IsoxReset0);
  r=call('jClear',()=>jClear());ok(r==='ok','jClear threw '+r);
  for(const [name,fn,live] of [['yoxEnd',yoxEnd,yoxLive],['isoxEnd',isoxEnd,isoxLive],['neoxEnd',neoxEnd,neoxLive]]){
    let done=0,f={fx:{done(){done++;}}};live.push(f.fx);const rr=call(name+' after jClear',()=>fn(f));
    ok(rr==='ok'&&done===1&&live.length===0,name+' after jClear threw/leaked '+rr);
  }
  let done=0,f={fx:{done(){done++;}}};isoxLive.push(f.fx);df=dfxNew(5,0,0,0);
  r=call('isoxReset after jClear',()=>isoxReset());
  ok(r==='ok'&&done===1&&isoxLive.length===0&&!dfxLive.includes(df),'isoxReset after jClear threw/leaked '+r);
  return res;
})()`);
assert.equal(out.failed.length,0,out.failed.join('\n'));
console.log('self-wrapper calls: '+out.checked+' checks passed (yoxEnd/isoxEnd/neoxEnd/isoxReset with saved ref present, null and distinct; old and dfx handles; after jClear)');
