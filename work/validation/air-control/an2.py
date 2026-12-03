import numpy as np, glob, json
from PIL import Image
fs=sorted(glob.glob('fr/f*.png'))
cells={'W':(36,175),'A':(24,186),'S':(36,186),'D':(47,186),'SP':(60,209)}
prev=None;out=[]
def hann(h,w): return np.outer(np.hanning(h),np.hanning(w))
for i,f in enumerate(fs):
    im=np.asarray(Image.open(f).convert('RGB')).astype(float)
    k={}
    for n,(x,y) in cells.items():
        p=im[y-2:y+3,x-2:x+3]; k[n]=float((p[...,1]-p[...,0]).mean())
    reg=im.mean(2)[15:150,110:360]
    sh=0.0
    if prev is not None:
        a=prev-prev.mean();b=reg-reg.mean();w=hann(*a.shape)
        R=np.fft.fft2(a*w)*np.conj(np.fft.fft2(b*w));R/=np.abs(R)+1e-9;r=np.fft.ifft2(R).real
        iy,ix=np.unravel_index(r.argmax(),r.shape);H,Wd=r.shape
        l,c,rr=r[iy,(ix-1)%Wd],r[iy,ix],r[iy,(ix+1)%Wd]
        d=0.5*(l-rr)/(l-2*c+rr+1e-9)
        x=ix+d
        if x>Wd/2:x-=Wd
        y=iy if iy<H/2 else iy-H
        sh=x
    prev=reg;out.append((i,k,float(sh)))
json.dump(out,open('rows2.json','w'))
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
sx=np.array([o[2] for o in out]);cum=np.cumsum(sx)
fig,ax=plt.subplots(3,1,figsize=(24,9),sharex=True)
ax[0].plot(sx);ax[0].set_ylabel('dx/frame')
ax[1].plot(cum);ax[1].set_ylabel('cum x')
for kk in ['W','A','S','D','SP']:ax[2].plot([o[1][kk] for o in out],label=kk)
ax[2].legend();plt.tight_layout();plt.savefig('plot2.png',dpi=55)
