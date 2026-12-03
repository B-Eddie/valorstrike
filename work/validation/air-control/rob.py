import json,numpy as np
K=json.load(open('keys.json'));S=json.load(open('sim.json'))
dx=np.array(K['dx'],float);N=1075
def sm(a,w):
    if w==1:return a
    p=np.pad(a,w//2,mode='edge');return np.array([np.mean(p[i:i+w]) for i in range(len(a))])
airs=sorted(S,key=float)
for name,(a,b) in {'first half':(5,540),'second half':(540,N),'all':(5,N)}.items():
  for w in (1,3,7):
    y=sm(dx,w);ok=np.zeros(len(dx),bool);ok[a:b]=True
    best=None
    for air in airs:
        vx=np.array(S[air]['vx']);vz=np.array(S[air]['vz'])
        for lag in range(-2,4):
            X=np.stack([np.roll(vx,lag),np.roll(vz,lag),np.ones_like(vx)],1)
            c=np.linalg.lstsq(X[ok],y[ok],rcond=None)[0];r=np.sqrt(((y-X@c)[ok]**2).mean())
            if best is None or r<best[0]:best=(r,air,lag)
    print(name,'smooth',w,'best air',best[1],'lag',best[2],'rmse %.2f'%best[0])
