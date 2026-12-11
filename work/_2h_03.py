def apply(s):
    assert s.count('P2G.P2G.emit')==1
    return s.replace('P2G.P2G.emit','P2G.emit') # 2H_02 typo (the KAY/O ring sparks threw inside their try)
def R(s,old,new):
    assert s.count(old)==1,(s.count(old),old[:80])
    return s.replace(old,new)
_a=apply
def apply(s):
    s=_a(s)
    return R(s,'P2G.emit(true, p.x, y, p.z, Math.cos(a) * r / T, 0.2, Math.sin(a) * r / T, T, 0.34, 0.12, 0.69, 0.44, 1, 0.95, 0, 0); }','P2G.emit(true, p.x, y + Math.random() * 2.2, p.z, Math.cos(a) * r / T * 0.4, 0.2, Math.sin(a) * r / T * 0.4, Math.max(1, T * 1.6), 0.5, 0.15, 0.69, 0.44, 1, 0.95, 0, 0); } /* 2H: sparks trail the wave at 0.4 x its speed, 1+ s life, 0-2.2 m up: riding the ring (r / T = 30-50 m/s) they crossed the screen in 2 frames */')
