// How much do the heaviest source assets of a map shrink under meshopt simplification (positions + normal + uv weighted, error in metres)?
// Offline, reads models/valorant/maps/<map>/scene.gltf only.   node work/asset_simplify_probe.cjs <map> <regex-of-material-names> [errs=0.02,0.05,0.1,0.25]
// needs meshoptimizer (npm) - set MESHOPT=/path/to/node_modules/meshoptimizer/index.js (default: ../maichan copy)
const fs=require('node:fs'),path=require('node:path');const MAP=process.argv[2]||'icebox',RX=new RegExp(process.argv[3]||'Snow_1_M0_SnowBuildUpA|Snow_M3_SnowGroundBasicAlpha|FluorescentTubeFixtureRed|Bassalt',''),ERRS=(process.argv[4]||'0.02,0.05,0.1,0.25').split(',').map(Number);
(async()=>{const {MeshoptSimplifier:S}=await import(process.env.MESHOPT||'/Users/eddieb/Coding_Projects/maichan/node_modules/meshoptimizer/meshopt_simplifier.js');await S.ready;
const dir=path.join(__dirname,'..','models','valorant','maps',MAP)+'/';const j=JSON.parse(fs.readFileSync(dir+'scene.gltf'));const bufs=j.buffers.map(b=>null);const buf=i=>bufs[i]||(bufs[i]=fs.readFileSync(dir+j.buffers[i].uri));
const get=(ai,T)=>{const a=j.accessors[ai],v=j.bufferViews[a.bufferView];const b=buf(v.buffer);const n=a.count*({SCALAR:1,VEC2:2,VEC3:3}[a.type]);const off=b.byteOffset+(v.byteOffset||0)+(a.byteOffset||0);return new T(b.buffer.slice(off,off+n*T.BYTES_PER_ELEMENT));};
for(const n of j.nodes){if(n.mesh===undefined)continue;const me=j.meshes[n.mesh];const p=me.primitives[0];const mn=p.material!==undefined?j.materials[p.material].name:me.name;if(!RX.test(mn)||!p.indices&&p.indices!==0)continue;
 const pos=get(p.attributes.POSITION,Float32Array);const nor=p.attributes.NORMAL!==undefined?get(p.attributes.NORMAL,Float32Array):null;const uv=p.attributes.TEXCOORD_0!==undefined?get(p.attributes.TEXCOORD_0,Float32Array):null;
 const ia=j.accessors[p.indices];const idx=ia.componentType===5125?get(p.indices,Uint32Array):Uint32Array.from(get(p.indices,Uint16Array));const nv=pos.length/3;const A=new Float32Array(nv*5);for(let i=0;i<nv;i++){if(nor){A[i*5]=nor[i*3];A[i*5+1]=nor[i*3+1];A[i*5+2]=nor[i*3+2];}if(uv){A[i*5+3]=uv[i*2]*0.1;A[i*5+4]=uv[i*2+1]*0.1;}}
 const row=[mn,'verts',nv,'tris',idx.length/3];const t0=Date.now();
 for(const e of ERRS){const [out,err]=S.simplifyWithAttributes(idx,pos,3,A,5,[0.5,0.5,0.5,0.1,0.1],null,3*Math.max(3,Math.floor(idx.length/3*0.02)),e,(process.env.FLAGS||'ErrorAbsolute').split(','));row.push(e+'m:'+Math.round(out.length/3)+' ('+(100*out.length/idx.length).toFixed(0)+'%)');}
 console.log(row.join(' '),'['+((Date.now()-t0)/1000).toFixed(1)+'s]');}})();
