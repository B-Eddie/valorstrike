# Step 5: fit image flow = a*vx + b*vz + c per air acceleration, key lag -2..3.
# Need keys3.json (clip_keys.py) and sim3.json (clip_sim.cjs).
import json,numpy as np
K=json.load(open('keys3.json'));S=json.load(open('sim3.json'))
dx=np.array(K['dx'],float);N=len(dx)
ok=np.ones(N,bool);ok[:5]=False;ok[1075:]=False
def sm(a,w=5):
    p=np.pad(a,w//2,mode='edge');return np.array([np.mean(p[i:i+w]) for i in range(len(a))])
y=sm(dx)
rows=[]
for air in sorted(S,key=float):
    vx=np.array(S[air]['vx']);vz=np.array(S[air]['vz']);af=np.array(S[air]['air'])>0
    best=None
    for lag in range(-2,4):
        X=np.stack([np.roll(vx,lag),np.roll(vz,lag),np.ones_like(vx)],1)
        c=np.linalg.lstsq(X[ok],y[ok],rcond=None)[0]
        r=y-X@c
        rm=float(np.sqrt((r[ok]**2).mean()));ra=float(np.sqrt((r[ok&af]**2).mean()))
        if best is None or rm<best[0]:best=(rm,ra,lag,c,float(af[ok].mean()))
    rows.append((air,best))
    print('air=%-5s rmse_all=%.3f rmse_air=%.3f lag=%d a=%.3f b=%.3f airfrac=%.2f'%(air,best[0],best[1],best[2],best[3][0],best[3][1],best[4]))
best=min(rows,key=lambda r:r[1][0])
print('BEST',best[0],'rmse',round(best[1][0],3))
# nagelkerke-ish separation: log likelihood gap vs best, n=usable frames
n=int(ok.sum())
for air,b in rows:
    print('  gap %6.1f  at %s'%(n*np.log(b[0]**2/best[1][0]**2),air))
