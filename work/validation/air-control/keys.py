import json,numpy as np
out=json.load(open('rows2.json'))
n=len(out)
def sig(k): return np.array([o[1][k] for o in out])
res={}
for k in ['W','A','S','D']:
    v=sig(k);lo,hi=np.percentile(v,5),np.percentile(v,95);res[k]=(v>(lo+hi)/2).astype(int).tolist()
sp=sig('SP')
from numpy.lib.stride_tricks import sliding_window_view
base=np.array([np.median(sp[max(0,i-25):i+25]) for i in range(n)])
res['SP']=((sp-base)>25).astype(int).tolist()
res['dx']=[o[2] for o in out]
json.dump(res,open('keys.json','w'))
for k in 'WASD':print(k,sum(res[k]))
print('SP',sum(res['SP']),[i for i in range(1,n) if res['SP'][i] and not res['SP'][i-1]][:40])
