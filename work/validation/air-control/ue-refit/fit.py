import json,numpy as np
K=json.load(open('keys.json'));S=json.load(open('sim.json'))
dx=np.array(K['dx'],float);N=1075
def sm(a,w=5):
    p=np.pad(a,w//2,mode='edge');return np.array([np.mean(p[i:i+w]) for i in range(len(a))])
y=sm(dx);idx=np.arange(5,N)
def rmse(key,sel):
    vx=np.array(S[key]['vx']);vz=np.array(S[key]['vz']);best=1e9
    for lag in range(-2,4):
        X=np.stack([np.roll(vx,lag),np.roll(vz,lag),np.ones_like(vx)],1)
        c=np.linalg.lstsq(X[sel],y[sel],rcond=None)[0]
        best=min(best,np.sqrt(((y[sel]-X[sel]@c)**2).mean()))
    return best
res={k:rmse(k,idx) for k in S}
json.dump(res,open('rmse.json','w'),indent=0)
n=len(idx)
for m in ['keep','approach']:
    ks=sorted([k for k in S if k.startswith(m+':')],key=lambda k:float(k.split(':')[1]))
    b=min(ks,key=res.get)
    print(m,'best',b,'%.3f'%res[b])
    for a in [12,16,18,20,22,23.4375,26,30,36,40,44,48,50,52,56,60,80,120]:
        k='%s:%s'%(m,a if a!=23.4375 else 23.4375)
        if k in res: print('  %7s rmse %.3f  dNLL(n*ln MSE ratio)/2 = %.1f'%(a,res[k],n*np.log(res[k]**2/res[b]**2)/2))
for pre in ['ue:','ueX:']:
    for k in sorted([k for k in S if k.startswith(pre)],key=lambda k:float(k.split(':')[1])):
        print(k,'eff accel %.1f'%(float(k.split(':')[1])*23.4375 if True else 0),'rmse %.3f'%res[k])
