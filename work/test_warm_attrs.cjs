// iPhone warm:draw-done crash (Split): the staging draw used one plain MeshBasicMaterial, and three uploads only the
// geometry attributes the material's shader actually reads (position). Normal / uv / uv2 / color / _ao / skin buffers
// stayed on the CPU and were uploaded together by the real map materials in the first warm draw.
// This test models three's program-attribute binding: a staging draw uploads a geometry attribute only when the
// material's vertex shader reads it. After xWarmStaged every geometry attribute is on the "GPU", and the warm draw
// uploads 0 more bytes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const THREE=require(require.resolve('three',{paths:[path.join(__dirname,'..','server')]}));
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const A='// ---- WARM STAGED ----',B='// ---- END WARM STAGED ----';
assert(src.includes(A)&&src.includes(B),'WARM STAGED block found');
const block=src.slice(src.indexOf(A),src.indexOf(B));
const wt=src.match(/\nfunction xWarmTex\(root, skip\) \{[^\n]*\n/); assert(wt,'xWarmTex found');
// which attributes the material's shader reads (three binds only program attributes)
function shaderAttrs(m){
  const vs=String(m&&m.vertexShader||''),body=vs.slice(vs.indexOf('void main')).replace(/\/\/.*$/gm,'');
  const out=[]; let r; const re=/attribute\s+\w+\s+([A-Za-z_]\w*)\s*;/g;
  while((r=re.exec(vs))){ if(new RegExp('\\b'+r[1]+'\\b').test(body)) out.push(r[1]); }
  return out;
}
(async()=>{
  const up=new WeakMap(),upBytes={n:0},tags=new Set();let cur=0;
  const uploadAttr=(a)=>{ if(!a||up.get(a))return; up.set(a,1); const b=a.array?a.array.byteLength:0; cur+=b; upBytes.n++; tags.add(a); };
  const uploadGeo=(g,names)=>{ for(const k of names){ const a=g.attributes[k]; if(a) uploadAttr(a.isInterleavedBufferAttribute?a.data:a); } if(g.index) uploadAttr(g.index); };
  const renderer={
    initTexture(){},getRenderTarget:()=>null,setRenderTarget(){},getContext:()=>({flush(){}}),compile(){},
    render(sc){ sc.updateMatrixWorld(); const walk=(o)=>{ if(o.visible===false)return;
      if(o.isMesh&&o.geometry){ const m=o.material;
        if(m&&m.isRawShaderMaterial){ const names=shaderAttrs(m); assert(names.includes('position'),'staging shader reads position'); uploadGeo(o.geometry,names); }
        else uploadGeo(o.geometry,Object.keys(o.geometry.attributes)); // real map / rig materials use every attribute
      }
      for(const c of o.children)walk(c); }; walk(sc); }
  };
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.1,500);
  // map chunk geometry with every attribute kind, packed normal (Int8 vec4) like nmPackGeometry, and skinned attrs
  const n=600;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
  geo.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(n*4),4,true));
  geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));
  geo.setAttribute('uv2',new THREE.BufferAttribute(new Float32Array(n*2),2));
  geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));
  geo.setAttribute('_ao',new THREE.BufferAttribute(new Float32Array(n*4),4));
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(n*4),4));
  geo.setAttribute('skinWeight',new THREE.BufferAttribute(new Float32Array(n*4),4));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(900),1));
  const mapRoot=new THREE.Group();scene.add(mapRoot);
  const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({name:'mapMat'}));mapRoot.add(mesh);
  const G={THREE,renderer,scene,camera,running:true,bots:[],allies:[],xDbOK:false,duelBot:null,NM:{current:{M:{g:mapRoot}}},nmActive:()=>false,
    location:{search:''},nmIOSWebKit:()=>true,nmMemSave:()=>true,xNoRng:f=>f(),VF_WARMQ:[],XVFP:{c:new Map()},VF_RIGS:new Map(),XV:{fp:null},
    xWarmLazy:()=>[]};
  // no async timers: every yield runs at once
  G.setTimeout=f=>f();G.requestAnimationFrame=f=>f();G.performance={now:()=>0};G.window={};
  // geometry walker must see the mesh even behind the map root skip (the skip is textures only)
  const api=new Function(...Object.keys(G),wt[0]+'\n'+block+'\nreturn {xwsGeoMat,xwsAttrType,xWarmStaged,xWarmTex};')(...Object.values(G));
  // unit: the staging material reads every attribute, with a zero uniform so the linker keeps them
  const cache=new Map(),m=api.xwsGeoMat(geo,cache);
  assert(m.isRawShaderMaterial,'staging material is a raw shader'); assert.equal(api.xwsGeoMat(geo,cache),m,'one material per attribute signature');
  for(const k of Object.keys(geo.attributes)){ assert(new RegExp('attribute\\s+\\w+\\s+'+k+';').test(m.vertexShader),'declares '+k); assert(shaderAttrs(m).includes(k),'shader reads '+k); }
  assert(/uniform float xwsZ;/.test(m.vertexShader)&&/xwsZ/.test(m.vertexShader.slice(m.vertexShader.indexOf('void main'))),'attributes multiplied by a uniform (not constant folded)');
  // real staging pass: every attribute buffer is uploaded step by step, not at the warm draw
  const R=await api.xWarmStaged(()=>true);
  assert(R.steps.length>0,'staging ran');
  for(const k of Object.keys(geo.attributes)){ const a=geo.attributes[k]; assert(up.get(a===undefined?a:a),'staging uploaded '+k); }
  assert(up.get(geo.index),'staging uploaded the index');
  const afterStage=cur;cur=0;
  renderer.render(scene,camera); // warm draw: real material reads every attribute
  assert.equal(cur,0,'warm draw uploaded '+cur+' more geometry bytes after staging');
  console.log('test_warm_attrs OK (staged geometry attributes: '+tags.size+', warm draw upload: 0 bytes)');
})().catch(e=>{console.error(e.stack||e);process.exit(1);});
