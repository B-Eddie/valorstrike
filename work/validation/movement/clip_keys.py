# Step 3: key states from the practice-range key overlay (green minus red per key cell).
# Need clip.mp4, then:
#   ffmpeg -i clip.mp4 -vf "crop=290:130:0:305" -f rawvideo -pix_fmt rgb24 keys2.rgb
# Writes keys3.json {W,A,S,D,SP,dx}.
import numpy as np,json
N=1187
k=np.memmap('keys2.rgb',dtype=np.uint8,mode='r').reshape(N,130,290,3).astype(np.float32)
# absolute -> local (x, y-305)
cells={'W':(70,46),'A':(50,68),'S':(71,68),'D':(91,68),'SP':(106,112)}
sig={n:np.array([float((k[i,y-1:y+2,x-1:x+2,1]-k[i,y-1:y+2,x-1:x+2,0]).mean()) for i in range(N)]) for n,(x,y) in cells.items()}
for n,v in sig.items():
    print(n,'min',round(v.min(),1),'med',round(float(np.median(v)),1),'max',round(v.max(),1),'p90',round(float(np.percentile(v,90)),1))
st={}
for n,v in sig.items():
    if n=='SP':
        base=np.array([np.median(v[max(0,i-25):i+25]) for i in range(N)]);st[n]=(v-base)>20
    else:
        lo,hi=np.percentile(v,5),np.percentile(v,95);st[n]=v>(lo+hi)/2
print({n:int(b.sum()) for n,b in st.items()})
for i in range(0,200,4):
    print(i,''.join('%d'%st[n][i] for n in ['W','A','S','D','SP']),[round(sig[n][i],0) for n in ['W','A','S','D','SP']])
json.dump({n:sig[n].tolist() for n in sig},open('keys2.json','w'))
