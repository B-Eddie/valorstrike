// newmaps (user, 6 Dec 2026: "some parts of the new maps look kind of corrupted"). Two checks on the five new maps:
// 1. Blended surface layers the export kept as alphaMode MASK (alpha = blend / height mask, not a silhouette) draw SOLID:
//    nmSolidCut (the page's own function) is true for each of them (they drew with 13-100 % of the surface cut away: holes with
//    the sky through them on Fracture, invisible slabs on Pearl / Sunset, a speckle on Abyss). They keep their alpha-test GL
//    state so the chunk plan and the PVS signature stay as generated (nmArrEligible lets the nmSolidCut shader hook through;
//    tools: Fracture / Pearl / Sunset / Abyss / Icebox LOW chunk signature == base): the texture-array palette layer carries +.25 and the
//    array shader sets alpha 1 for it (checked in the source and in index.html); 2D materials force alpha 1 in their shader.
//    No MASK / BLEND material of the six original maps, and no foliage / grass card / decal anywhere, matches.
// 2. The packed geometry (scene-packed.gltf, what the page loads) decodes to the source bytes, view by view (nmUnpack, the
//    page's own decoder), on the new maps (build_packed_geometry.cjs checks this when it writes; this guards the shipped files).
//   node work/test_map_newmaps_surface.cjs      (PACKED=0 skips part 2)
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),src=fs.readFileSync(path.join(__dirname,'native_maps_runtime.js'),'utf8');
const pick=re=>{const m=src.match(re);assert.ok(m,'not found: '+re);return m[0];};
const ctx={};vm.createContext(ctx);
vm.runInContext([pick(/var NM_TERRAIN=.*\n/),pick(/var NM_TERRAIN_SURF=.*\n/),pick(/function nmSolidCut\(.*\n/),pick(/\nfunction nmUnpack\([\s\S]*?\n(?=\/\/|function )/)].join('\n')+';this.S=nmSolidCut;this.U=nmUnpack;',ctx);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const t of [src,html]){assert.ok(t.includes("sc=m.userData.nmSolidCut?.25:0"),'palette flag');assert.ok(t.includes("(m.userData.nmSolidCut||m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile"),'nmArrEligible keeps nmSolidCut materials in the array path (chunk plan / PVS signature unchanged)');assert.ok(t.includes("pal.push(c.r,c.g,c.b,w[1]+sc)"),'palette layer +.25');assert.ok(t.includes("if(fract(vNmP.a)>.2)diffuseColor.a=1."),'array shader');assert.ok(t.includes("nmGroundApply(out,m.name,st);nmSolidCutApply(out);"),'prepare wiring');}
assert.ok(html.includes(pick(/function nmSolidCut\(.*\n/).trim()),'index.html carries the runtime nmSolidCut');
const MD=path.join(root,'models/valorant/maps'),OLDMAPS=['ascent','bind','breeze','haven','lotus','split'],NEW=['abyss','fracture','icebox','pearl','sunset'];
const mats=k=>JSON.parse(fs.readFileSync(path.join(MD,k,'scene.gltf'),'utf8')).materials;
let n=0;
for(const k of OLDMAPS)for(const m of mats(k)){if(!m.alphaMode||m.alphaMode==='OPAQUE')continue;assert.ok(!ctx.S(m.name),k+' '+m.name+' (original map) must not change');n++;}
const WANT={abyss:['InfinityGrass_M0_A_MI'],fracture:['Concrete_M7_GrassMossBlend_MI','Metal_PanelPlated__M7_GrassMossBlend_MI','Metal_PanelPlated__M7_GrassMossBlendB_MI','Wood_M14_CleanSlattedOffsetGrass_MI'],pearl:['Concrete_M9_PouredLargeSlabGrass_MI'],sunset:['Concrete_M9_PouredLargeSlabGrass_MI']};
for(const k of [...OLDMAPS,...NEW]){const ms=mats(k),names=new Set(ms.map(m=>m.name));for(const w of WANT[k]||[]){assert.ok(names.has(w),k+' has '+w);assert.ok(ctx.S(w),k+' '+w+' must draw solid');}
 for(const m of ms)if(/Cards|Decal|Floater|Foliage|Leaf|Leaves|Ivy|Canopy|Vines|Flower|_\d+_Clump|Grass_4_Small/i.test(m.name))assert.ok(!ctx.S(m.name),k+' '+m.name+' card/foliage made solid');}
console.log('surface rule ok ('+n+' old-map materials unchanged)');
if(process.env.PACKED!=='0'){const n8=s=>{const f=new Float32Array(s.buffer.slice(s.byteOffset,s.byteOffset+s.length)),c=f.length/3,q=new Int8Array(c*4);for(let i=0,j=0,k=0;i<c;i++,j+=3,k+=4){const x=f[j],y=f[j+1],z=f[j+2],l=127/(Math.sqrt(x*x+y*y+z*z)||1);q[k]=Math.round(x*l);q[k+1]=Math.round(y*l);q[k+2]=Math.round(z*l);}return new Uint8Array(q.buffer);};
 for(const k of NEW){const d=path.join(MD,k),g=JSON.parse(fs.readFileSync(d+'/scene.gltf')),p=JSON.parse(fs.readFileSync(d+'/scene-packed.gltf'));assert.equal(p.accessors.length,g.accessors.length,k+' accessors');
  const sb=g.buffers.map(b=>fs.readFileSync(d+'/'+b.uri)),pb=p.buffers.map(b=>fs.readFileSync(d+'/'+b.uri));let c=0;
  g.accessors.forEach((a,i)=>{if(a.bufferView==null)return;const v=g.bufferViews[a.bufferView],pv=p.bufferViews[p.accessors[i].bufferView],e=pv.extensions&&pv.extensions.VS_packed_view,s=sb[v.buffer].subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
   const want=p.accessors[i].componentType===5120&&a.componentType===5126?n8(s):s,raw=pb[pv.buffer].subarray(pv.byteOffset,pv.byteOffset+pv.byteLength),dec=e?Buffer.from(new Uint8Array(ctx.U(new Uint8Array(raw),e))):raw;
   assert.ok(Buffer.compare(dec,Buffer.from(want))===0,k+' accessor '+i+' decodes differently from scene.gltf');c++;});console.log(k,'packed geometry == source ('+c+' accessors)');}}
console.log('PASS test_map_newmaps_surface');
