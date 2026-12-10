"""Blend-layer bake for the native maps (map look, 7 Dec 2026: "Haven A Long walls are cream plaster, ours white brick").
VALORANT's layered surfaces use the BaseEnv_Blend_MAT_V4 group (two layers A / B, blended per pixel by a HeightLerp of the
vertex-painted alpha COL0.a and a height mask in a layer's diffuse ALPHA). export_native_map.py keeps only 'Diffuse A' and
drops Layer A / B Tint, so every blend surface showed raw layer A (white brick, cobble) where the game mostly shows layer B
(unpainted vertices, alpha 1 = layer B: plaster, sand). The source group (node tree, Blender 4.2 import):
  phase = (P<0 or InvertVertexAlpha ? 1-VA : VA) * MaskBlendMult           (P = Mask Blend Power, VA = COL0 alpha)
  h     = height = (UseDiffuseBAlpha ? B.a : A.a), inverted when InvertAlpha(Texture) or P<0
  f     = HeightLerp: x = clamp(h - 1 + 2*phase, 0, 1); the Blender port approximates UE's contrast by x ^ ((C*.8)^.45),
         we use UE's CheapContrast: f = clamp(-C + x*(1+2C), 0, 1), C = clamp(P,1,1e4)*MaskBlendMult (the reference
         frames show the plaster covering the brick / stone where phase > ~.5 with crisp edges; the pow showed stone everywhere)
  col   = mix(A.rgb*TintA, B*TintB, f) * DiffuseColor*Tint   B = white (Blend To Flat), A.rgb (Blend Tint Only) or Diffuse B
                                                               (Use 2 Diffuse Maps = 0: col = A.rgb*TintA)
This writes, without a re-export (triangle / vertex order, chunk plan and pvs.json stay valid):
  - phase as a byte into the spare A channel of the baked _AO attribute (work/bake_vertex_ao.cjs; 0 = layer A = the old look)
    for the vertices of blend materials, matched to the exported vertices by the exporter's own rounded (pos, normal, uv) rows
  - materials[i].extras.vsBlend = {a:TintA, b:TintB, m:0 flat B | 1 B = A.rgb | 2 / 3 B texture, h:[h0,h1] (h = h0 + h1*A.a), p: C, low:[rgb]}
    (low = the colour multiplier of the dominant layer for LOW quality, which draws no blend)
  - a B that is its own texture (grass, frost, plaster, adobe: m 2, m 3 = height from B's alpha) is saved like the exporter
    saves A (textures/<sha256(image name)/16>.png, <= 512 px) and named in the material's emissiveTexture slot, which
    GLTFLoader loads as emissiveMap; the page takes it as the B layer (texture-array layer / ground sampler, nmBlendPrep).
    Not reproduced: 'Scale Diffuse B UVs' (B tiles like A; printed as a note), B's normal / MRA maps.
Re-run after bake_vertex_ao.cjs (it rewrites A = 0); then node work/build_packed_geometry.cjs <map>.
  python work/bake_blend_layers.py -- <map> [--dry] [--notex]        (bpy 4.2 + pillow: ~/valorstrike-wip/bpyenv)
"""
import bpy,sys,json,math,re,collections
import numpy as np
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:];key=args[0];DRY='--dry' in args
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'models/valorant/maps'/key;META=json.loads((OUT/'source.json').read_text());T=META['transform'];ca,sa=math.cos(T['angle']),math.sin(T['angle'])
R=np.array([[-sa,-ca,0],[0,0,1],[-ca,sa,0]],dtype=np.float32);offset=np.array([-ca*T['cx']-sa*T['cz'],T['yOffset'],sa*T['cx']-ca*T['cz']],dtype=np.float32)
try:bpy.ops.wm.open_mainfile(filepath=str(ROOT/'work/map-source'/(key+'.blend')),load_ui=False)
except AttributeError:pass  # bpy module: the post-load view-layer update fails outside the UI; the file is loaded
g=json.loads((OUT/'scene.gltf').read_text());X=(g.get('asset',{}).get('extras') or {}).get('vsAO')
if not X:raise SystemExit(key+': no _AO bake (run work/bake_vertex_ao.cjs first)')
gmat={m['name']:i for i,m in enumerate(g['materials'])}

def val(s):
 v=s.default_value
 try:return [float(x) for x in v]
 except TypeError:return float(v)
def inp(node,name,i=0):
 s=[x for x in node.inputs if x.name==name]
 return s[i] if len(s)>i else None
def linked_image(s):
 if not s or not s.is_linked:return None
 n=s.links[0].from_node
 return n.image if n.type=='TEX_IMAGE' else None

blend={}  # material name -> params
for mat in bpy.data.materials:
 if not mat.node_tree or mat.name not in gmat:continue
 grp=next((n for n in mat.node_tree.nodes if n.type=='GROUP' and n.node_tree and re.match(r'BaseEnv_Blend_MAT',n.node_tree.name)),None)
 if not grp:continue
 va=inp(grp,'VERTEX ALPHA')
 if not(va and va.is_linked):continue
 F=lambda k,d=0.:(val(inp(grp,k)) if inp(grp,k) is not None and not inp(grp,k).is_linked else d)
 use2=F('Use 2 Diffuse Maps');flat=F('Blend To Flat');tintonly=F('Blend Tint Only');P=F('Mask Blend Power',10.);mult=F('Mask Blend Mult',1.)
 dc=F('DiffuseColor',[1,1,1,1]);tn=F('Tint',[1,1,1,1]);ta=F('Layer A Tint',[1,1,1,1]);tb=F('Layer B Tint',[1,1,1,1])
 imB=linked_image(inp(grp,'Diffuse B'))
 if use2<.5:mode='a'
 elif tintonly>.5:mode=1
 elif flat>.5:mode=0
 elif imB is None or re.match(r'Albedo_DF',imB.name):mode=0;tb=[1,1,1,1]  # placeholder B = white
 else:mode='tex'
 if mode=='tex' and '--notex' in args:print('SKIP (texture B)',mat.name,imB.name);continue
 useBa=F('Use Diffuse B Alpha');inv=F('Invert Alpha (Texture)')>.5 or P<0
 if useBa>.5 and mode=='tex':h=[1.,-1.] if inv else [0.,1.]  # height from B's own alpha (shader: m = 3)
 elif useBa>.5:  # height from B's alpha: the placeholder / flat B has alpha 1
  h=[0.,0.] if inv else [1.,0.]
 else:h=[1.,-1.] if inv else [0.,1.]
 vinv=P<0 or F('Invert Vertex Alpha (Vertex Color)')>.5
 use_va=F('Use Vertex Alpha',1.)
 p=max(1.,min(1e4,P))*mult  # CheapContrast strength C
 base=[dc[i]*tn[i] for i in range(3)]
 blend[mat.name]=dict(mode=mode,a=[float(ta[i]) for i in range(3)],b=[float(tb[i]) for i in range(3)],h=h,p=p,vinv=vinv,use_va=use_va>.5,mult=mult,base=base,img=linked_image(inp(grp,'Diffuse A')),imB=imB if mode=='tex' else None,useBa=useBa>.5,bscale=(F('Scale Diffuse B UVs'),F('UV Scale',1.)))
print(key,'blend materials',len(blend),flush=True)

# exporter rows (export_native_map.py, same numpy ops) + COL0 alpha, for blend materials only
rows=collections.defaultdict(list);alph=collections.defaultdict(list)
for o in bpy.data.objects:
 if o.type!='MESH' or o.hide_render or not o.data.polygons:continue
 names=[(s.material.name if s.material else None) for s in o.material_slots]
 if not any(n in blend for n in names):continue
 mesh=o.data;mesh.calc_loop_triangles();nv=len(mesh.vertices);nl=len(mesh.loops);nt=len(mesh.loop_triangles)
 pos=np.empty(nv*3,np.float32);mesh.vertices.foreach_get('co',pos);pos=pos.reshape(-1,3);mw=np.array(o.matrix_world,dtype=np.float32);A=R@mw[:3,:3];tr=R@mw[:3,3]+offset;pos=pos@A.T+tr
 loops=np.empty(nt*3,np.int32);mesh.loop_triangles.foreach_get('loops',loops);loops=loops.reshape(-1,3)
 vi=np.empty(nl,np.int32);mesh.loops.foreach_get('vertex_index',vi)
 normals=np.empty(nl*3,np.float32)
 try:mesh.corner_normals.foreach_get('vector',normals)
 except:mesh.loops.foreach_get('normal',normals)
 normals=normals.reshape(-1,3)@np.linalg.inv(A);normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-9)
 uv=np.zeros((nl,2),np.float32)
 if mesh.uv_layers.active:mesh.uv_layers.active.data.foreach_get('uv',uv.ravel())
 col=np.ones(nl,np.float32)
 ca_=mesh.color_attributes.get('COL0') or (mesh.color_attributes[0] if len(mesh.color_attributes) else None)
 if ca_ is not None:
  c=np.empty(len(ca_.data)*4,np.float32);ca_.data.foreach_get('color',c);c=c.reshape(-1,4)[:,3]
  col=c if ca_.domain=='CORNER' else c[vi]
 materials=np.empty(nt,np.int32);mesh.loop_triangles.foreach_get('material_index',materials)
 for mi in np.unique(materials):
  n=names[int(mi)] if mi<len(names) else None
  if n not in blend:continue
  ls=loops[materials==mi].ravel();rows[n].append(np.concatenate([pos[vi[ls]],normals[ls],uv[ls]],axis=1));alph[n].append(col[ls])

bufs={}
def acc(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];b=v['buffer']
 if b not in bufs:bufs[b]=bytearray((OUT/g['buffers'][b]['uri']).read_bytes())
 nc={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];dt={5126:np.float32,5125:np.uint32,5121:np.uint8}[a['componentType']]
 off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(bufs[b],dt,a['count']*nc,off).reshape(a['count'],nc),b,off

def texmean(im):
 if im is None:return [1,1,1]
 try:
  from PIL import Image
  t=g['textures'][g['materials'][gmat[cur]]['pbrMetallicRoughness']['baseColorTexture']['index']];f=OUT/g['images'][t['source']]['uri']
  a=np.asarray(Image.open(f).convert('RGB'),np.float32)/255.;a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);return a.reshape(-1,3).mean(0).tolist()
 except Exception as e:print('texmean',e);return [1,1,1]

report={};stats={}
import hashlib
def meanpng(f):
 from PIL import Image
 a=np.asarray(Image.open(f).convert('RGB'),np.float32)/255.;a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);return a.reshape(-1,3).mean(0).tolist()
def texB(im):
 # the exporter's naming (sha256 of the Blender image name) and size cap: a B layer that is some other material's A shares its file
 nm=hashlib.sha256(im.name.encode()).hexdigest()[:16]+'.png';f=OUT/'textures'/nm
 if not f.exists() and not DRY:
  if max(im.size)>512:im.scale(max(1,round(im.size[0]*512/max(im.size))),max(1,round(im.size[1]*512/max(im.size))))
  im.filepath_raw=str(f);im.file_format='PNG';im.save()
 uri='textures/'+nm;ii=next((i for i,x in enumerate(g['images']) if x.get('uri')==uri),None)
 if ii is None:ii=len(g['images']);g['images'].append({'uri':uri})
 ti=next((i for i,t in enumerate(g['textures']) if t.get('source')==ii),None)
 if ti is None:ti=len(g['textures']);g['textures'].append({'source':ii,'sampler':0})
 return ti,f
for cur,B in blend.items():
 if cur not in rows:continue
 data=np.round(np.concatenate(rows[cur]),5).astype(np.float32);al=np.concatenate(alph[cur])
 u,ix=np.unique(data,axis=0,return_inverse=True);ix=ix.ravel();s=np.bincount(ix,al,len(u));c=np.bincount(ix,None,len(u));va=s/np.maximum(c,1)
 mi=gmat[cur];prims=[p for me in g['meshes'] for p in me['primitives'] if p['material']==mi]
 if len(prims)!=1:raise SystemExit(cur+': %d primitives'%len(prims))
 p=prims[0];P_,_,_=acc(p['attributes']['POSITION']);N_,_,_=acc(p['attributes']['NORMAL']);U_,_,_=acc(p['attributes']['TEXCOORD_0'])
 ex=np.concatenate([P_,N_,U_],axis=1).astype(np.float32)
 if ex.shape==u.shape and np.array_equal(ex.view(np.uint32),u.view(np.uint32)):vv=va;match=1.
 else:  # look up by exact row bytes
  d={r.tobytes():k for k,r in enumerate(u)};idx=np.array([d.get(r.tobytes(),-1) for r in ex])
  # vertices moved after the export (floor / z-fight fixes edit y): fall back to (x, z, uv) at 1 mm, then to (uv, nearest xyz)
  kq=lambda r:(round(float(r[0])*1000),round(float(r[2])*1000),round(float(r[6])*1e4),round(float(r[7])*1e4))
  d2={kq(r):k for k,r in enumerate(u)}
  for j in np.where(idx<0)[0]:idx[j]=d2.get(kq(ex[j]),-1)
  if (idx<0).any():
   cuv={}
   for k,r in enumerate(u):cuv.setdefault((round(float(r[6])*1e4),round(float(r[7])*1e4)),[]).append(k)
   for j in np.where(idx<0)[0]:
    cand=cuv.get((round(float(ex[j][6])*1e4),round(float(ex[j][7])*1e4)))
    if cand:
     dd=np.linalg.norm(u[cand,:3]-ex[j][:3],axis=1);k=int(np.argmin(dd))
     if dd[k]<.5:idx[j]=cand[k]
  exact=float((idx>=0).mean());match=exact;vv=np.where(idx>=0,va[np.maximum(idx,0)],1.)
 if match<1 and '--debug' in args:
  bad=np.where(idx<0)[0][:5];pk={r[:3].tobytes():k for k,r in enumerate(u)}
  for b_ in bad:
   k=pk.get(ex[b_][:3].tobytes());print('EX',ex[b_].tolist());print('SRC',u[k].tolist() if k is not None else None)
 if match<.995:raise SystemExit('%s: only %.4f of the exported vertices matched the source rows'%(cur,match))
 ph=vv if B['use_va'] else np.ones_like(vv)
 if B['vinv']:ph=1-ph
 ph=np.clip(ph*B['mult'],0,1);byte=np.round(ph*255).astype(np.uint8)
 AO,bi,off=acc(p['attributes']['_AO'])
 # dominant layer for LOW: mean f over the vertices with the texture's mean height (am / 255 from texstats-like mean)
 hm=B['h'][0]+B['h'][1]*.5;fm=float(np.mean(np.clip(-B['p']+np.clip(hm-1+2*ph,0,1)*(1+2*B['p']),0,1)))
 if B['mode']=='a':fm=0.
 tm=texmean(B['img']) if B['mode'] in(0,'tex') else None
 if B['mode']=='tex':
  bti,bf=texB(B['imB']);mb=meanpng(bf) if bf.exists() else [1,1,1]
  if B['bscale'][0]:print('  note: Scale Diffuse B UVs',B['bscale'],cur)
 if fm<.5:low=B['a']
 elif B['mode']==1:low=B['b']
 elif B['mode']=='tex':low=[B['b'][i]*mb[i]/max(.02,tm[i]) for i in range(3)]
 else:low=[B['b'][i]/max(.02,tm[i]) for i in range(3)]
 if not DRY:
  view=np.frombuffer(bufs[bi],np.uint8,AO.size,off).reshape(-1,4);view[:,3]=byte if B['mode']!='a' else 0
 mcode={'a':-1,0:0,1:1,'tex':3 if B['useBa'] else 2}[B['mode']]
 if B['mode']=='tex':g['materials'][mi]['emissiveTexture']={'index':bti}  # loaded by GLTFLoader (emissiveMap); nmPrepareScene takes it as the B layer
 ext={'a':[round(x,5) for x in B['a']],'b':[round(x,5) for x in B['b']],'m':mcode,'h':B['h'],'p':round(B['p'],4),'low':[round(x,5) for x in low],'fm':round(fm,3)}
 g['materials'][mi].setdefault('extras',{})['vsBlend']=ext
 report[cur]=dict(match=round(match,5),verts=len(ex),phase=round(float(ph.mean()),3),fm=round(fm,3),mode=ext['m'])
 print('%-52s match %.4f verts %7d phase %.3f f %.3f mode %s'%(cur,match,len(ex),ph.mean(),fm,ext['m']),flush=True)
# materials no longer blended (a previous bake) keep A = 0: strip stale extras
for m in g['materials']:
 if m['name'] not in report and 'extras' in m and 'vsBlend' in m['extras']:
  del m['extras']['vsBlend']
  if not m['extras']:del m['extras']
if DRY:raise SystemExit(0)
for b,data in bufs.items():
 if b==X['buffers']:(OUT/g['buffers'][b]['uri']).write_bytes(bytes(data))
g['asset']['extras']['vsBlend']={'tool':'work/bake_blend_layers.py','materials':len(report)}
(OUT/'scene.gltf').write_text(json.dumps(g,separators=(',',':')))
print(key,'wrote',len(report),'blend materials; now: node work/build_packed_geometry.cjs',key)
