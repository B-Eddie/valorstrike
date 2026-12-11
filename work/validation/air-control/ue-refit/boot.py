import json,numpy as np
K=json.load(open('keys.json'));S=json.load(open('sim.json'))
dx=np.array(K['dx'],float);N=1075
def sm(a,w=5):
    p=np.pad(a,w//2,mode='edge');return np.array([np.mean(p[i:i+w]) for i in range(len(a))])
y=sm(dx)
pre={}
for k in S:
    if not (k.startswith('keep:') or k.startswith('approach:')): continue
    vx=np.array(S[k]['vx']);vz=np.array(S[k]['vz'])
    pre[k]=[np.stack([np.roll(vx,l),np.roll(vz,l),np.ones_like(vx)],1) for l in range(-2,4)]
def best(sel,m):
    ks=[k for k in pre if k.startswith(m+':')];r={}
    for k in ks:
        b=1e9
        for X in pre[k]:
            c=np.linalg.lstsq(X[sel],y[sel],rcond=None)[0];b=min(b,((y[sel]-X[sel]@c)**2).mean())
        r[float(k.split(':')[1])]=b
    return min(r,key=r.get)
rng=np.random.default_rng(7);B=50;starts=np.arange(5,N-B)
out={'keep':[],'approach':[]}
for t in range(200):
    sel=np.concatenate([np.arange(s,s+B) for s in rng.choice(starts,(N-5)//B)])
    for m in out: out[m].append(best(sel,m))
for m,v in out.items():
    v=np.array(v);print(m,'boot median %.1f p5 %.1f p95 %.1f  frac<=25: %.3f frac<=30: %.3f'%(np.median(v),np.percentile(v,5),np.percentile(v,95),(v<=25).mean(),(v<=30).mean()))
json.dump(out,open('boot.json','w'))
