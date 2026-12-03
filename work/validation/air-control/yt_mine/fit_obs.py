import json, numpy as np, subprocess, sys
# Build observations from fine-scan row files, replay keys through the motor, fit airAcceleration.
# Usage: python3 fit_obs.py rows1.json [rows2.json ...]
from proc import dedupe
F=[];L=[]
for p in sys.argv[1:]:
    rows=json.load(open(p));frames,links=dedupe(rows)
    F+=frames; L+=[None]+links
n=len(F)
A=np.array([f['keys']['A']>120 for f in F],int); D=np.array([f['keys']['D']>120 for f in F],int)
W=np.array([f['keys']['W']>110 for f in F],int); S=np.array([f['keys']['S']>95 for f in F],int)
dx=np.full(n,np.nan);dy=np.full(n,np.nan);rot=np.full(n,np.nan);qual=np.zeros(n,bool)
for i in range(1,n):
    sh=L[i]
    if not sh or len(sh)<5: continue
    sh=np.array(sh); raws=sh[:,:2]
    if np.abs(raws).max()>27: continue            # SAD search rail
    ref=np.median(raws[[0,1]],axis=0)             # sky patches: yaw/pitch reference
    near=raws[[2,3,4]]-ref                        # near patches minus rotation
    rot[i]=np.hypot(*ref)
    if near[:,0].std()>4.0: continue              # patches disagree: blur/cut/parallax mix
    dx[i]=np.median(near[:,0]); dy[i]=np.median(near[:,1]); qual[i]=True
jump=np.zeros(n,int)                              # wheel-jump: Space never lights; takeoff = fast world-drop
for i in range(1,n):
    if qual[i] and dy[i]>2.2: jump[i]=1
last=-99
for i in range(n):
    if jump[i]:
        if i-last<=25: jump[i]=0                  # debounce to one per jump
        else: last=i
ts=np.array([(f['t0']+f['t1'])/2 for f in F])
json.dump({'A':A.tolist(),'D':D.tolist(),'W':W.tolist(),'S':S.tolist(),'SP':jump.tolist(),
 'dx':[None if np.isnan(x) else x for x in dx],'dy':[None if np.isnan(x) else x for x in dy],
 'qual':qual.tolist(),'ts':ts.tolist(),'rot':[None if np.isnan(x) else x for x in rot]},open('newkeys.json','w'))
subprocess.run(['node','newsim.js'],check=True)   # writes newsim.json (needs vf path + newkeys.json)
K=json.load(open('newkeys.json')); Sm=json.load(open('newsim.json'))
dxv=np.array([np.nan if x is None else x for x in K['dx']],float)
ok=qual&(rot<22)
for air in sorted(Sm,key=float):
    vx=np.array(Sm[air]['vx']);vz=np.array(Sm[air]['vz']);best=None
    for lag in range(-2,4):
        X=np.stack([np.roll(vx,lag),np.roll(vz,lag),np.ones(len(vx))],1)
        m=ok&~np.isnan(dxv)
        c=np.linalg.lstsq(X[m],dxv[m],rcond=None)[0]
        r=np.sqrt(((dxv-X@c)[m]**2).mean())
        if best is None or r<best[0]:best=(r,lag,float(c[0]))
    print('%6s rmse=%.3f lag=%d scale=%.2f  (n=%d)'%(air,best[0],best[1],best[2],int(m.sum())))
