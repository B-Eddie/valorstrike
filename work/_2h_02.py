def R(s,old,new):
    assert s.count(old)==1,(s.count(old),old[:80])
    return s.replace(old,new)
def apply(s):
    s=R(s,'R(1.0, 1.7), 0.26, 0.08, 1, 0.63, 0.19, 1, 6, 0.2); }','R(1.0, 1.7), 0.4, 0.12, 1, 0.63, 0.19, 1, 6, 0.2); }')
    s=R(s,'const ne = fault ? 8 : 18, nd = fault ? 6 : 10;','const ne = fault ? 14 : 30, nd = fault ? 8 : 14; /* 2H: embers 0.4 m, dust alpha .45 (0.26 m / alpha .3 did not read at 5 m in a 1280x720 shot) */')
    s=R(s,'R(-0.5, 0.5), 1.4, 1.0, 2.6, 0.48, 0.42, 0.35, 0.3, 0, 0.8); } } catch','R(-0.5, 0.5), 1.4, 1.4, 3.6, 0.52, 0.45, 0.37, 0.45, 0, 0.8); } } catch')
    s=R(s,'e.acc += dt * 22 * q;','e.acc += dt * 30 * q;')
    s=R(s,'1.1 + R() * 0.7, 0.18, 0.05, 1, 0.55, 0.15, 0.95, 0, 0.3); }','1.1 + R() * 0.7, 0.3, 0.08, 1, 0.55, 0.15, 0.95, 0, 0.3); }')
    s=R(s,'2.2, 1.2, 3.2, 0.2, 0.18, 0.17, 0.34, 0, 0.4); }','2.2, 1.6, 4.2, 0.2, 0.18, 0.17, 0.45, 0, 0.4); }')
    s=R(s,'const t = Math.random(), h = 0.2 + Math.random() * 1.5; const ax = vx / sp, az = vz / sp, la = (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 1.2), ah = 1.2 + Math.random() * 3;','const t = Math.random(), h = 0.1 + Math.random() * 2.2; const ax = vx / sp, az = vz / sp, la = (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 2), ah = 2 + Math.random() * 6; /* 2H: farther ahead + wider + 0.4 m (the 0.18 m dots 1-4 m ahead flew past the camera in <0.2 s and were never in a frame) */')
    s=R(s,'-vx * 0.7, 0, -vz * 0.7, 0.3, 0.18, 0.04, c[0], c[1], c[2], 0.6, 0, 0); } }','-vx * 0.45, 0, -vz * 0.45, 0.4, 0.4, 0.08, c[0], c[1], c[2], 0.85, 0, 0); } }')
    s=R(s,'emit(true, p.x, y, p.z, Math.cos(a) * r / T, 0.2, Math.sin(a) * r / T, T, 0.14, 0.05, 0.69, 0.44, 1, 0.9, 0, 0); }','emit(true, p.x, y, p.z, Math.cos(a) * r / T, 0.2, Math.sin(a) * r / T, T, 0.34, 0.12, 0.69, 0.44, 1, 0.95, 0, 0); }'.replace('emit','P2G.emit'))
    return s
