// Buy-menu teammate request (index.html fReq / xReqTry / bCard): any weapon not already held can be requested, affordable or not.
// A teammate already holding it drops it for free (keeps / replaces with a cheaper gun); otherwise one with price + 400 spare credits buys it.
//   node work/test_buy_request.cjs
const fs=require('fs'),path=require('path'),vm=require('vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),fails=[];const ok=(c,m)=>{if(!c)fails.push(m);};
const fn=s=>{const i=html.indexOf(s);if(i<0)throw Error('missing '+s);return html.slice(i,html.indexOf('\n}',i)+2);};
const line=s=>{const i=html.indexOf(s);if(i<0)throw Error('missing '+s);return html.slice(i,html.indexOf('\n',i));};
const src=[line('const BUY = [['),line('const bItem ='),line('const bSide ='),fn('function bLog()'),line('function bBack('),fn('function bUndo(e)'),fn('function fGive('),fn('function fReq('),fn('function xReqTry(')].join('\n');
const mk=()=>{const ctx={F_MATES:['A','B','C','D'],FV:{you:0,them:0,buy:20,menu:false,cr:800,pri:null,sec:'Classic',bs:{},bt:[],req:null,reqBy:null},mode:'five',running:true,rw:'pis',ammo:0,rsv:0,reloading:0,slots:{pis:{},pri:{}},
 WEAP:new Proxy({},{get:(o,k)=>typeof k==='string'?{mag:10}:undefined,has:()=>true}),SB:{},capC:x=>Math.min(9000,x),sbSpend(){},say(){},onSkin(){},updHud(){},xHud(){},buyRender(){},swapW(){},xRsv:()=>0,setTimeout:(f)=>{ctx.pend=f;return 1;},clearTimeout(){},Math,Object,Array};
 ctx.WEAP=Object.assign(Object.create(null),Object.fromEntries(['Classic','Frenzy','Sheriff','Stinger','Spectre','Bulldog','Phantom','Vandal','Operator','Odin'].map(n=>[n,{mag:10}])));
 vm.createContext(ctx);vm.runInContext(src.replace('const BUY','var BUY').replace(/const bItem/,'var bItem').replace(/const bSide/,'var bSide'),ctx);['A','B','C','D'].forEach(n=>ctx.FV.bs[n]={cr:0,w:'Classic',arm:0,alive:true});return ctx;};
const run=(ctx,n)=>{const r=vm.runInContext(`fReq(${JSON.stringify(n)})`,ctx);if(r)ctx.pend();return r;};
let c;
// affordable weapon (player has 800, Sheriff 800): request still goes out and a teammate with spare credits buys it
c=mk();c.FV.bs.A.cr=1500;ok(run(c,'Sheriff')===true,'affordable request accepted');ok(c.FV.reqBy==='A'&&c.FV.sec==='Sheriff'&&c.FV.bs.A.cr===700&&c.FV.cr===800,'affordable request: A bought it, own credits untouched');
// unaffordable weapon
c=mk();c.FV.bs.B.cr=3400;ok(run(c,'Vandal')&&c.FV.reqBy==='B'&&c.FV.pri==='Vandal'&&c.FV.bs.B.cr===500,'unaffordable request bought by B');
// nobody can pay or drop
c=mk();run(c,'Vandal');ok(c.FV.reqNo===true&&c.FV.reqBy===null&&c.FV.pri===null,'no spare credits, no holder: ignored with reqNo');
// holder drops it (no credits needed), keeps pistol / buys a cheaper replacement
c=mk();c.FV.bs.C.w='Vandal';c.FV.bs.C.cr=100;run(c,'Vandal');ok(c.FV.reqBy==='C'&&c.FV.pri==='Vandal'&&c.FV.bs.C.w==='Classic'&&c.FV.bs.C.cr===100&&c.FV.reqDrop===true,'holder drops Vandal, keeps Classic');
c=mk();c.FV.bs.D.w='Phantom';c.FV.bs.D.cr=1700;run(c,'Phantom');ok(c.FV.pri==='Phantom'&&c.FV.bs.D.w==='Spectre'&&c.FV.bs.D.cr===100,'holder with credits buys a Spectre after dropping');
// holder preferred over a rich buyer; a different gun held does not count
c=mk();c.FV.bs.A.cr=5000;c.FV.bs.B.w='Odin';c.FV.bs.B.cr=0;run(c,'Odin');ok(c.FV.reqBy==='B'&&c.FV.bs.A.cr===5000,'holder drops instead of A paying');
c=mk();c.FV.bs.B.w='Vandal';c.FV.bs.A.cr=3400;run(c,'Phantom');ok(c.FV.reqBy==='A'&&c.FV.bs.B.w==='Vandal','bot with another gun is left alone');
// own weapon / outside buy phase refused
c=mk();ok(run(c,'Classic')===false,'cannot request the weapon you hold');c.FV.buy=0;c.FV.bs.A.cr=9000;ok(run(c,'Vandal')===false,'no request outside the buy phase');
// selling a dropped gun gives it back to the dropper; round change clears the request
c=mk();c.FV.bs.C.w='Vandal';run(c,'Vandal');vm.runInContext('bUndo(bLog().find(x=>x.by))',c);ok(c.FV.bs.C.w==='Vandal'&&c.FV.pri===null&&c.FV.req===null,'undo returns the weapon to the dropper');
c=mk();c.FV.bs.A.cr=5000;run(c,'Vandal');c.FV.you=1;vm.runInContext('bLog()',c);ok(c.FV.req===null&&c.FV.reqBy===null&&c.FV.bt.length===0,'round reset clears the request');
// UI: the card offers Request for affordable and unaffordable, not for owned
const card=fn('function bCard(');ok(card.includes('${!own && !a ? `<button type="button" class="xb-rq"')&&!card.includes('${no && !a ?'),'bCard shows Request for every unowned weapon');
if(fails.length){console.log('test_buy_request FAIL\n  '+fails.join('\n  '));process.exit(1);}console.log('test_buy_request ok');
