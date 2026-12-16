// Mobile heavy-map load (iPhone Safari report 2026-12-16: Icebox stayed in stage "map-prepare" for 62+ s with no progress
// events and no error; the diagnostic record showed DPR 3 / Apple GPU). On phones map-prepare ran as one long main-thread
// block: nmPrepareScene's per-texture nmTexStats decode fallback for the maps without a texstats table (Icebox, Fracture,
// Abyss, Pearl), full-size 512 px WebKit <img> decodes resized by canvases, nmOptimizeScene's merge without a yield, and
// nmBudget's microtask-only awaits. Checked here:
//  1. the four maps now ship texstats.json made by the same nmTexStats (code hash, file size / hash, PNG size, entries);
//  2. nmTexStatsOf takes a table row for the capped textures-m copy (256 px) without drawing, refuses a wrong aspect, and on
//     nmMemSave devices returns null instead of decoding every texture when the table misses;
//  3. vsAssetUrl maps models/valorant/maps/<key>/textures/<file> to the pre-shrunk textures-m/<file> (its own ?v= hash)
//     only when window.__vsSmallTex is set (capped phones / LOW), leaving desktop textures and other files untouched;
//  4. nmOptimizeScene driven as a generator (its mobile path) yields progress, gives bit-identical geometry to the sync
//     path, and stops at the prep deadline into a playable low-detail map: unmerged source meshes stay in the scene with a
//     material, processed chunks/strips are built, userData.nmLite is set and nmPvsLoad skips the now-partial PVS;
//  5. the generated page carries the mobile prepare wiring (yields, deadline fallback, budget progress, lite PVS skip).
//   node work/test_map_mobile_heavy.cjs
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.join(__dirname,'..'),src=fs.readFileSync(path.join(__dirname,'native_maps_runtime.js'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const THREE=require(require.resolve('three',{paths:[path.join(root,'server')]}));
const sha16=b=>crypto.createHash('sha256').update(b).digest('hex').slice(0,16);
const pick=n=>{const i=src.indexOf('function '+n+'(');assert(i>=0,n+' missing');return src.slice(i,src.indexOf('\n',i));};
const fn=n=>{let i=src.indexOf('\nfunction '+n+'(');if(i<0)return '';i++;const re=/\n(?:function |async function |var |\/\/ |\(window|if\(typeof)/g;re.lastIndex=i+1;const m=re.exec(src);return src.slice(i,m?m.index:src.length);};
const val=n=>eval('('+src.match(new RegExp('var '+n+'=(\\{[^}]*\\})'))[1]+')');
// 1. texstats tables for the maps that had none
{const CODE=sha16(pick('nmTexStats')),rt=/var NM_TEXSTATS=\{on:true,code:'([0-9a-f]{16})'/.exec(src);assert.equal(rt[1],CODE,'NM_TEXSTATS.code');
 for(const m of ['icebox','fracture','abyss','pearl']){const dir=path.join(root,'models/valorant/maps',m),T=JSON.parse(fs.readFileSync(path.join(dir,'texstats.json'),'utf8')),g=JSON.parse(fs.readFileSync(path.join(dir,'scene.gltf'),'utf8'));
  assert.equal(T.code,CODE,m+': table made by another nmTexStats');const need=new Set();
  for(const mat of g.materials||[]){const t=mat.pbrMetallicRoughness&&mat.pbrMetallicRoughness.baseColorTexture;if(!t)continue;const im=g.images[g.textures[t.index].source];need.add(im.uri.split('/').pop());}
  assert(need.size>100,m+': textures');for(const f of need){const e=T.t[f];assert(Array.isArray(e)&&e.length===11,m+': '+f+' not in texstats.json');const b=fs.readFileSync(path.join(dir,'textures',f));
   assert.equal(e[2],b.length,m+': '+f+' size changed');assert.equal(e[3],sha16(b),m+': '+f+' content changed');assert.deepEqual([e[0],e[1]],[b.readUInt32BE(16),b.readUInt32BE(20)],m+': '+f+' size in pixels');}}
 console.log('  texstats: icebox, fracture, abyss, pearl tables match their files (code '+CODE+')');}
// 2. nmTexStatsOf on the phone path
{let draws=0;const c={console,Object,Array,Number,Math,JSON,Promise,document:{createElement(){draws++;return {width:0,height:0,getContext(){return {drawImage(){},getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4).fill(200)};}};}};}},nmMemSave:()=>true};
 vm.createContext(c);vm.runInContext(['var NM_TEXSTATS='+/var NM_TEXSTATS=(\{[^}]*\})/.exec(src)[1]+';',pick('nmTexStats'),pick('nmTexStatsOf')].join('\n'),c);
 const row=[512,256,123,'x',7,.5,.25,3,9,100,.4],T={code:'x',t:{'a.png':row}},hit={minAlpha:7,white:.5,cut:.25,lum:3,alpha:9,am:100,lin:.4};
 draws=0;let st=c.nmTexStatsOf({image:{width:256,height:128},userData:{nmUri:'a.png'}},T);assert.deepEqual(JSON.parse(JSON.stringify(st)),hit,'capped textures-m image takes the table row');assert.equal(draws,0);
 st=c.nmTexStatsOf({image:{width:512,height:256},userData:{nmUri:'a.png'}},T);assert.deepEqual(JSON.parse(JSON.stringify(st)),hit,'full-size image takes the table row');assert.equal(draws,0);
 draws=0;st=c.nmTexStatsOf({image:{width:256,height:256},userData:{nmUri:'a.png'}},T);assert.equal(st,null,'wrong aspect: phone path does not decode');assert.equal(draws,0,'no drawImage on the phone path');
 st=c.nmTexStatsOf({image:{width:256,height:128},userData:{nmUri:'b.png'}},T);assert.equal(st,null);assert.equal(draws,0,'missing table row: no decode on a phone');
 c.nmMemSave=()=>false;st=c.nmTexStatsOf({image:{width:256,height:256},userData:{nmUri:'a.png'}},T);assert(st&&draws===1,'desktop fallback still computes missing stats');
 console.log('  nmTexStatsOf: textures-m capped rows hit the table, phone misses never decode');}
// 3. vsAssetUrl remaps map textures to textures-m only when capped
{const av=fs.readFileSync(path.join(__dirname,'asset_version_runtime.js'),'utf8');
 const hash={textures:{'a.png':'orig000000'},'textures-m':{'a.png':'small00000'}},V={models:{valorant:{maps:{icebox:hash,ascent:{textures:{'b.png':'bbbbbbbbbb'}}}}},assets:{fx:{'x.png':'fx00000000'}}};
 const c={location:{origin:'https://valorstrike.vercel.app',href:'https://valorstrike.vercel.app/'},document:{baseURI:'https://valorstrike.vercel.app/'},URL,window:{},console};c.window=c;vm.createContext(c);
 vm.runInContext(av.replace('/*ASSET_VERSIONS*/null',JSON.stringify(V)),c);
 const CF='https://valorstrike-assets.itsmybirthdayim7.workers.dev/';
 assert.equal(c.vsAssetUrl('models/valorant/maps/icebox/textures/a.png'),CF+'models/valorant/maps/icebox/textures/a.png?v=orig000000','desktop: original texture, own hash');
 c.__vsSmallTex=true;
 assert.equal(c.vsAssetUrl('models/valorant/maps/icebox/textures/a.png'),CF+'models/valorant/maps/icebox/textures-m/a.png?v=small00000','capped: textures-m copy, its own version hash');
 assert.equal(c.vsAssetUrl('models/valorant/maps/ascent/textures/b.png'),CF+'models/valorant/maps/ascent/textures/b.png?v=bbbbbbbbbb','no textures-m copy: original stays');
 assert.equal(c.vsAssetUrl('assets/fx/x.png'),CF+'assets/fx/x.png?v=fx00000000','non-map texture untouched');
 c.__vsSmallTex=false;assert.equal(c.vsAssetUrl('models/valorant/maps/icebox/textures/a.png'),CF+'models/valorant/maps/icebox/textures/a.png?v=orig000000');
 console.log('  vsAssetUrl: map textures/ -> textures-m/ with its hash only when window.__vsSmallTex');}
// 4. generator nmOptimizeScene: identical sync output, progress yields, deadline -> low-detail fallback
{const NM_SMALL=val('NM_SMALL'),NM_STRIP=val('NM_STRIP'),NM_OPT={ratio:2,minPiece:2000};
 const NAMES=['nmDetailDistance','nmChunkPlan','nmSpanOver','nmMatKey','nmSphere','nmCentroids','nmGather','nmOffset','nmCopy3','nmCopy2','nmCopyN','nmSmallDist','nmDetailSplit','nmOptLast','nmOptRelease','nmOptimizeScene','nmStrips','nmStripBuild','nmStripChunk','nmRunRange','nmRunReset'];
 const api=new Function('THREE','NM_OPT','NM_SMALL','NM_STRIP','nmQuality','NM',NAMES.map(fn).join('\n')+'\nreturn {nmOptimizeScene};')(THREE,NM_OPT,NM_SMALL,Object.assign({},NM_STRIP,{on:false}),()=>'high',{});
 const scene=()=>{let seed=11;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};const s=new THREE.Group(),mats=[];
  for(let i=0;i<26;i++){const P=[],N=[],U=[],I=[],n=900,x=(i%6)*60-150,z=Math.floor(i/6)*60-120;for(let t=0;t<n;t++){const bx=x+R()*24,bz=z+R()*24,y=R()*5;for(let j=0;j<3;j++){P.push(bx+R()*2,y+R(),bz+R()*2);N.push(0,1,0);U.push(R(),R());}I.push(t*3,t*3+1,t*3+2);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(new Uint32Array(I),1));
   const mt=new THREE.MeshLambertMaterial({name:'Wall_'+i,map:new THREE.Texture(),side:THREE.DoubleSide});s.add(new THREE.Mesh(g,mt));}return s;};
 const hashScene=s=>{const h=crypto.createHash('sha256'),gs=new Set();s.traverse(o=>{if(o.isMesh&&o.geometry&&!gs.has(o.geometry)){gs.add(o.geometry);h.update(o.name+'|');for(const k of Object.keys(o.geometry.attributes).sort()){const a=o.geometry.attributes[k].array;h.update(k);h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}if(o.geometry.index){const a=o.geometry.index.array;h.update('i');h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}}});return h.digest('hex');};
 const s1=scene(),sync=api.nmOptimizeScene(s1);assert(!sync.lite);
 (async()=>{
  // full async drain = sync output
  const s2=scene(),gen=api.nmOptimizeScene(s2,()=>false);assert(gen&&typeof gen.next==='function','async path returns the generator');
  let r=gen.next(),steps=0,yields=[];while(!r.done){steps++;if(r.value&&r.value.phase)yields.push(r.value.phase);await new Promise(x=>setTimeout(x,0));r=gen.next();}
  assert(r.value&&!r.value.lite,'full drain is not lite');assert(steps>=2,'mobile merge yields ('+steps+' steps)');assert(yields.includes('merge')&&yields.includes('plan'),'progress steps');
  assert.equal(hashScene(s2),hashScene(s1),'async generator output is bit-identical to the sync path');assert.equal(r.value.chunks,sync.chunks);
  // deadline: stop after the first merge yield
  const s3=scene();let calls=0;const g3=api.nmOptimizeScene(s3,()=>++calls>=2);let q=g3.next(),n=0;while(!q.done){await new Promise(x=>setTimeout(x,0));q=g3.next();n++;}
  const lite=q.value;assert(lite&&lite.lite===1,'deadline returns the low-detail result');assert(lite.chunks>0&&lite.chunks<lite.total,'partial chunk merge ('+lite.chunks+'/'+lite.total+')');
  assert.equal(s3.userData.nmLite,1,'scene is marked lite');assert((s3.userData.nmChunks||[]).length===lite.chunks,'chunk list is the merged prefix');
  let kept=0,chunks=0;s3.children.forEach(o=>{if(o.isMesh){if(o.userData.nmChunk)chunks++;else if(o.geometry&&o.geometry.attributes&&o.geometry.attributes.position){kept++;assert(o.material,'kept source mesh has a material');}}});
  assert(chunks>0&&kept>0,'scene has merged chunks and the unmerged rest ('+chunks+' chunks, '+kept+' source meshes)');
  // a deadline before the merge starts (sched true at once) keeps every source mesh
  const s4=scene();const g4=api.nmOptimizeScene(s4,()=>true);let q4=g4.next();while(!q4.done)q4=g4.next();assert(q4.value.lite===1&&q4.value.chunks===0,'stop before the loop');
  let src4=0;s4.children.forEach(o=>{if(o.isMesh&&!o.userData.nmChunk){src4++;assert(o.material&&o.geometry.attributes.position);}});assert(src4===26,'all 26 source meshes kept at once');
  console.log('  nmOptimizeScene: '+steps+' yielded steps, async output = sync output ('+sync.chunks+' chunks), deadline keeps low-detail scene ('+lite.chunks+'/'+lite.total+' chunks + '+kept+' sources)');
  // 5. wiring in runtime and generated page
  for(const s of [src,html]){
   assert(/const mapOpt=mob\?await nmMobileOptimize\(gl\.scene,ticket,controller,arm\):nmOptimizeScene\(gl\.scene\)/.test(s),'nmEnsure uses the chunked mobile optimize');
   assert(/NM\.budgetProg=mob\?nmMobileBudgetProg\(ticket,controller,arm\):null;const mem=await nmBudget\(gl\.scene,nmTexCap\(\)\);/.test(s),'nmBudget progress hook wired');
   assert(/const mem=await nmBudget\(gl\.scene,nmTexCap\(\)\);/.test(s)&&/scene\.add\(root\);[^\n]*await nmUpload\(mem\.textures,\(\)=>ticket===NM\.ticket\);[^\n]*nmOverlay\(null\);return C;/.test(s),'loader wiring kept');
   assert(/function nmMobileOptimize\(/.test(s)&&/function nmMobileBudgetProg\(/.test(s)&&/function nmPrepCheck\(/.test(s),'mobile helpers present');
   assert(/scene\.userData\.nmLite\)return null;/.test(s),'nmPvsLoad skips the partial PVS');
   assert(/window\.__vsSmallTex=nmTexCap\(\)>0/.test(s),'capped tiers flag textures-m');
  }
  assert(html.includes(fn('nmOptimizeScene').trim())&&html.includes(fn('nmMobileOptimize').trim())&&html.includes(fn('nmMobileBudgetProg').trim()),'generated page carries the runtime (python3 work/install_valorant.py)');
  console.log('Map mobile heavy path: texstats tables, capped texture stats without decode, textures-m URLs, chunked optimizer with deadline low-detail fallback, lite PVS skip, page wiring OK');
 })().catch(e=>{console.error(e.stack||e);process.exit(1);});}
