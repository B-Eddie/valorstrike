# Builds vf_keep.js / vf_approach.js / vf_ue.js from vendor/valorant-feel.js (run from this folder: python3 make_variants.py ../../../../vendor/valorant-feel.js)
import sys
s=open(sys.argv[1]).read();open('vf_keep.js','w').write(s)
old=[l for l in s.split('\n') if 'v=velocity(vx0,vz0,tx,tz,C.airAcceleration,h);' in l and l.strip().startswith('if(s0>cap+1e-9')][0]
assert s.count(old)==1
cond=old[:old.index(')v=velocity')+1]
open('vf_approach.js','w').write(s.replace(old,'    if(true)v=velocity(vx0,vz0,tx,tz,C.airAcceleration,h);'))
ue=('    if(s0>cap+1e-9)v=velocity(vx0,vz0,tx,tz,C.airAcceleration,h);'
    'else{const MA=C.ueMaxAccel,ac=(s0<.25?Math.min(1,2*C.ueAirControl):C.ueAirControl),a=Math.min(MA,ac*MA)*Math.min(1,l);'
    'let nx=vx0+tx/T*a*h,nz=vz0+tz/T*a*h;const s1=Math.hypot(nx,nz);if(s1>cap){nx*=cap/s1;nz*=cap/s1;}v={vx:nx,vz:nz,dx:(vx0+nx)*.5*h,dz:(vz0+nz)*.5*h};}'
    'if(true){}')
open('vf_ue.js','w').write(s.replace(old,ue))
