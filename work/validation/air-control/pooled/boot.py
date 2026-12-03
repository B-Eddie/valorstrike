import json,numpy as np
K=json.load(open('keys.json'));S=json.load(open('sim.json'))
dx=np.array(K['dx'],float);N=1075
def sm(a,w=5):
    p=np.pad(a,w//2,mode='edge');return np.array([np.mean(p[i:i+w]) for i in range(len(a))])
y=sm(dx);idx=np.arange(5,N)
airs=sorted(S,key=float,)
def fitall(sel,w=None):
    out={}
    for a in airs:
        vx=np.array(S[a]['vx']);vz=np.array(S[a]['vz']);best=1e9
        for lag in range(-2,4):
            X=np.stack([np.roll(vx,lag),np.roll(vz,lag),np.ones_like(vx)],1)
            c=np.linalg.lstsq(X[sel],y[sel],rcond=None)[0]
            r=np.sqrt(((y-X@c)[sel]**2).mean());best=min(best,r)
        out[float(a)]=best
    return out
base=fitall(idx)
for a in sorted(base): print('%6.1f %.3f'%(a,base[a]))
b=min(base,key=base.get);print('best',b,base[b])
# quadratic-refined min via parabola on MSE near min
xs=np.array(sorted(base));ys=np.array([base[x]**2 for x in xs])
def refine(xs,ys):
    i=ys.argmin();i=min(max(i,1),len(xs)-2);p=np.polyfit(xs[i-1:i+2],ys[i-1:i+2],2);return -p[1]/(2*p[0]) if p[0]>0 else xs[ys.argmin()]
print('refined',refine(xs,ys))
rng=np.random.default_rng(1);bs=[];B=40
for t in range(300):
    sel=np.zeros(len(y),bool)
    nb=(N-5)//B
    for k in rng.integers(0,nb,nb): sel[5+k*B:5+(k+1)*B]=True
    f=fitall(sel);xs2=np.array(sorted(f));ys2=np.array([f[x]**2 for x in xs2]);bs.append(refine(xs2,ys2) if True else 0)
bs=np.array(bs);print('bootstrap mean %.1f sd %.1f  p5 %.1f p50 %.1f p95 %.1f'%(bs.mean(),bs.std(),*np.percentile(bs,[5,50,95])))
json.dump({'base':{str(k):v for k,v in base.items()},'boot':bs.tolist()},open('boot.json','w'))
