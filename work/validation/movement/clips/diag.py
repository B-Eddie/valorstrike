import subprocess,sys,os,json,numpy as np
from imageio_ffmpeg import get_ffmpeg_exe
FF=get_ffmpeg_exe()
def probe(f):
    p=subprocess.run([FF,'-hide_banner','-i',f],capture_output=True,text=True).stderr
    fps=None;dur=None;size=None
    for line in p.split('\n'):
        if 'Duration:' in line: dur=line.split('Duration:')[1].split(',')[0].strip()
        if 'Stream #0:0' in line and 'fps' in line:
            for t in line.split(','):
                if 'fps' in t: fps=t.strip().split(' ')[0]
            for t in line.split(','):
                if 'x' in t and ('1280' in t or '720' in t or '854' in t or '640' in t or '480' in t): size=t.strip()
    return fps,dur,size
def frames(f,W=640,H=360):
    raw=subprocess.run([FF,'-v','error','-i',f,'-vf',f'scale={W}:{H},format=gray','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
    return np.frombuffer(raw,dtype=np.uint8).reshape(-1,H,W).astype(np.float32)
def pc(a,b):
    A=np.fft.fft2((a-a.mean())*np.outer(np.hanning(a.shape[0]),np.hanning(a.shape[1])))
    B=np.fft.fft2((b-b.mean())*np.outer(np.hanning(a.shape[0]),np.hanning(a.shape[1])))
    r=np.fft.ifft2(A*np.conj(B)).real
    iy,ix=np.unravel_index(r.argmax(),r.shape);hh,ww=r.shape
    def sub(l,c,rr):
        d=0.5*(l-rr)/(l-2*c+rr+1e-12); return d if abs(d)<1 else 0.0
    x=ix+sub(r[iy,(ix-1)%ww],r[iy,ix],r[iy,(ix+1)%ww]);y=iy+sub(r[(iy-1)%hh,ix],r[iy,ix],r[(iy+1)%hh,ix])
    if x>ww/2:x-=ww
    if y>hh/2:y-=hh
    return float(x),float(y)
for f in sys.argv[1:]:
    fps,dur,size=probe(f)
    g=frames(f); n=len(g)
    W=g.shape[2];H=g.shape[1]
    top=[];bot=[];whole=[];vert=[]
    step=max(1,n//300)
    for i in range(step,n,step):
        a,b=g[i-step],g[i]
        dx,dy=pc(a[60:260,120:520],b[60:260,120:520]);whole.append(dx);vert.append(dy)
        t,_=pc(a[20:100,120:520],b[20:100,120:520]);bo,_=pc(a[250:330,120:520],b[250:330,120:520])
        top.append(t);bot.append(bo)
    whole=np.array(whole);top=np.array(top);bot=np.array(bot);vert=np.array(vert)
    rot=np.median(np.abs(top-bot))
    print(json.dumps({'file':f,'fps':fps,'duration':dur,'size':size,'frames':n,
      'median_abs_dx_px':round(float(np.median(np.abs(whole))),2),
      'p95_abs_dx_px':round(float(np.percentile(np.abs(whole),95)),2),
      'median_dy_px':round(float(np.median(vert)),2),'p95_abs_dy_px':round(float(np.percentile(np.abs(vert),95)),2),
      'rotation_proxy_px':round(float(rot),2),
      'translation_only': bool(rot<1.5)}))
