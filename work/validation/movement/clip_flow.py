# Step 2 of the clip measurement (see work/validation/movement-values.md): image shift per frame.
# Need clip.mp4 (clip_get.sh), then:
#   ffmpeg -i clip.mp4 -vf "crop=340:340:370:80,format=gray" -f rawvideo -pix_fmt gray wall.gray
# Writes flow2.json {dx, dy} for the 1187 frames, 340x340 each.
import numpy as np,json
W=H=340;N=1187
g=np.memmap('wall.gray',dtype=np.uint8,mode='r').reshape(N,H,W).astype(np.float32)
win=np.outer(np.hanning(H),np.hanning(W))
def pc(a,b):
    A=np.fft.fft2((a-a.mean())*win);B=np.fft.fft2((b-b.mean())*win)
    r=np.fft.ifft2(A*np.conj(B)).real
    iy,ix=np.unravel_index(r.argmax(),r.shape);hh,ww=r.shape
    def sub(l,c,rr):
        d=0.5*(l-rr)/(l-2*c+rr+1e-12);return d if abs(d)<1 else 0.0
    x=ix+sub(r[iy,(ix-1)%ww],r[iy,ix],r[iy,(ix+1)%ww]);y=iy+sub(r[(iy-1)%hh,ix],r[iy,ix],r[(iy+1)%hh,ix])
    if x>ww/2:x-=ww
    if y>hh/2:y-=hh
    return float(x),float(y)
dx=np.zeros(N);dy=np.zeros(N)
for i in range(1,N):
    dx[i],dy[i]=pc(g[i-1],g[i])
print('dx pct',np.percentile(np.abs(dx[1:]),[50,90,99]).round(2),'max',round(float(np.abs(dx).max()),2))
print('dy pct',np.percentile(np.abs(dy[1:]),[50,90,99]).round(2),'max',round(float(np.abs(dy).max()),2))
json.dump({'dx':dx.tolist(),'dy':dy.tolist()},open('flow2.json','w'))
