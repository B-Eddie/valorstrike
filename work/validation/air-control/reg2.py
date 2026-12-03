import json,numpy as np
K=json.load(open('keys.json'));S=json.load(open('sim.json'))
dx=np.array(K['dx'],float);N=1075
ok=np.ones(len(dx),bool);ok[:5]=False;ok[N:]=False
def sm(a,w=5):
    p=np.pad(a,w//2,mode='edge');return np.array([np.mean(p[i:i+w]) for i in range(len(a))])
y=sm(dx)
# fix transform coefs using best global (air=36) then evaluate error per air value, airborne frames (any model says air) vs all
for air in S:
    vx=np.array(S[air]['vx']);vz=np.array(S[air]['vz']);af=np.array(S[air]['air'])>0
    best=None
    for lag in range(-2,4):
        X=np.stack([np.roll(vx,lag),np.roll(vz,lag),np.ones_like(vx)],1)
        c=np.linalg.lstsq(X[ok],y[ok],rcond=None)[0]
        r=(y-X@c)
        rm=np.sqrt((r[ok]**2).mean());ra=np.sqrt((r[ok&af]**2).mean())
        if best is None or rm<best[0]:best=(rm,ra,lag,c,af[ok].mean())
    print(air,'rmse_all=%.3f rmse_air=%.3f lag=%d scale=%.2f airfrac=%.2f'%(best[0],best[1],best[2],best[3][0],best[4]))
