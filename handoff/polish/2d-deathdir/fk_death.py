# FK over jett.glb rest pose + jett-locomotion.json clips: where do Death01 / Death02 carry the body (model frame)?
import json,struct,sys,numpy as np
W=sys.argv[1]; AG=sys.argv[2] if len(sys.argv)>2 else 'jett'
f=open(f'{W}/models/valorant/agents/{AG}.glb','rb').read(); l=struct.unpack('<I',f[12:16])[0]; j=json.loads(f[20:20+l])
N=j['nodes']; names=[n.get('name') for n in N]; par={}
for i,n in enumerate(N):
  for c in n.get('children',[]): par[c]=i
def qm(q):
  x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def mat(i,ov):
  n=N[i]; M=np.eye(4)
  if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
  t=ov.get(names[i]+'.position',n.get('translation',[0,0,0])); r=ov.get(names[i]+'.quaternion',n.get('rotation',[0,0,0,1])); s=n.get('scale',[1,1,1])
  M[:3,:3]=qm(r)@np.diag(s); M[:3,3]=t; return M
def world(nm,ov):
  i=names.index(nm); M=mat(i,ov)
  while i in par: i=par[i]; M=mat(i,ov)@M
  return M[:3,3]
clips={c['name']:c for c in json.load(open(f'{W}/models/valorant/{AG}-locomotion.json'))}
def ov_at(c,t):
  o={}
  for tr in c['tracks']:
    T=np.array(tr['times']); V=np.array(tr['values']); k=4 if tr['name'].endswith('quaternion') else 3; V=V.reshape(-1,k)
    i=int(np.searchsorted(T,t,side='right')-1); i=max(0,min(i,len(T)-1)); o[tr['name']]=list(V[i])
  return o
P=['Head','Pelvis','L_Hand','R_Hand','L_Knee','R_Knee','L_Foot','R_Foot']
o=ov_at(clips['Pistol_Aim_Neutral'],0.0); w={p:world(p,o) for p in P}
print('aim: hands-mid minus pelvis', ((w['L_Hand']+w['R_Hand'])/2-w['Pelvis']).round(3))
o=ov_at(clips['Idle_Loop'],0.0); w={p:world(p,o) for p in P}
print('idle: knees-mid minus feet-mid', ((w['L_Knee']+w['R_Knee'])/2-(w['L_Foot']+w['R_Foot'])/2).round(3), 'head',w['Head'].round(3),'L_Hand x',w['L_Hand'].round(3))
for nm in ['Death01','Death02']:
  c=clips[nm]; d=c['duration']; h0=world('Head',ov_at(c,0)); p0=world('Pelvis',ov_at(c,0))
  for t in [0.4,0.8,1.2,d]:
    o=ov_at(c,min(t,d)); print(nm,'t=%.2f'%t,'head',(world('Head',o)-h0).round(3),'pelvis',(world('Pelvis',o)-p0).round(3))
print('--- absolute')
for nm in ['Idle_Loop','Death01','Death02']:
  c=clips[nm]; d=c['duration']
  for t in [0,d*0.5,d]:
    o=ov_at(c,t); print(nm,'t=%.2f'%t,{p:world(p,o).round(2).tolist() for p in ['Head','Pelvis','L_Foot','R_Foot']})
