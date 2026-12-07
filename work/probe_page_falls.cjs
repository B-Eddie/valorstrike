// Page bot-round fall probe (bots falling under the floor, 7 Dec 2026): the real page (work/page_harness.cjs native, real three
// scene, shipped collision / nav / bot code) plays a five-a-side Unrated round with the player dead; every 0.2 s each living bot
// (not mid knock-up / drop / rope / Updraft) is checked against the playable nav nodes within 1.5 m: more than 1.5 m below the
// lowest of them (or with none near) is a fall. OLD=1 rebinds nmUnitFloor to the old centre-only snap (nmHeight) as an A/B.
//   node work/probe_page_falls.cjs   (MAP=icebox SECS=150 SEED=3 OLD=0; one map per process, run them one after another)
const {boot}=require('./page_harness.cjs');
const MAP=process.env.MAP||'icebox',SECS=+(process.env.SECS||150),SEED=+(process.env.SEED||3),OLD=process.env.OLD==='1';
(async()=>{const H=boot({real3:true,seed:SEED,native:true}),xe=H.xe,adv=async ms=>{for(let t=0;t<ms;t+=50){H.advance(Math.min(50,ms-t)-1e-6);await new Promise(r=>setImmediate(r));}};
 xe(`J.pick="Jett";FV.pick=${JSON.stringify(MAP)};FV.srOn=0;FV.repOn=0;window.xSwift=0;xLob0=false;startFive();true`);
 for(let i=0;i<300&&!xe('!!(typeof nmActive==="function"&&nmActive()&&running)');i++)await adv(200);
 if(!xe('!!nmActive()'))throw Error('native map not loaded');
 if(OLD)xe('nmUnitFloor=function(C,x,z,y){return nmHeight(C,x,z,y+.01);};true');
 let falls=0;const flagged=new Set();
 for(let k=0;k<SECS*5;k++){await adv(200);if(xe('player.hp>0'))xe('pDie(null,"Vandal");true');
  const r=JSON.parse(xe(`JSON.stringify((()=>{const C=nmActive(),o=[],G=C.cg||nmCellGrid(C);for(const L of [bots,allies])for(const u of L){if(!u||!u.g||!u.alive)continue;const p=u.g.position;let lo=Infinity;
   for(let j=0;j<G.id.length;j++){const dx=G.px[j]-p.x,dz=G.pz[j]-p.z;if(dx*dx+dz*dz<=2.25&&G.py[j]<lo)lo=G.py[j];}
   o.push([u.name,+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2),lo===Infinity?null:+lo.toFixed(2),u.xk!=null||u.xj!=null||!!u.xup||u.ku>0,FV.buy>0?1:0]);}return o;})())`));
  for(const [nm,x,y,z,lo,special,buy] of r){if(special)continue;const bad=lo==null||y<lo-1.5;if(!bad){flagged.delete(nm);continue;}if(flagged.has(nm))continue;flagged.add(nm);falls++;console.log('  FALL',MAP,'t',(k*.2).toFixed(1),nm,'at',x,y,z,'navLow',lo,'buy',buy);}}
 console.log(MAP,OLD?'OLD centre snap':'nmUnitFloor','seed',SEED,'secs',SECS,'falls',falls);process.exit(0);})().catch(e=>{console.error('ERR',MAP,e&&e.message);process.exit(1);});
