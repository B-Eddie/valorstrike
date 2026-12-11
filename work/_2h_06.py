def R(s,old,new):
    assert s.count(old)==1,(s.count(old),old[:80])
    return s.replace(old,new)
def apply(s):
    # Poison Cloud wisps spawned on the dome's own surface (sphere centred 1.7 m above the ground, r = sqrt(ground r^2 + 2.9)) drifting outward: the edge wisps were hidden behind / inside the bright dome shell
    return R(s,'const a = R() * 6.283, d = rr * (0.95 + R() * 0.2), cs = Math.cos(a), sn = Math.sin(a); emit(false, e.x + cs * d, e.y + 0.1 + R() * 1.6,','const a = R() * 6.283, d = rr * (0.95 + R() * 0.2), cs = Math.cos(a), sn = Math.sin(a); if (k === "cloud") { const el = -0.25 + R() * 1.5, R3 = Math.sqrt(rr * rr + 2.9) * 1.06, ce = Math.cos(el), se = Math.sin(el); emit(false, e.x + cs * ce * R3, Math.max(e.y + 0.1, e.y + 1.7 + se * R3), e.z + sn * ce * R3, cs * ce * 0.7, 0.3 + R() * 0.4, sn * ce * 0.7, 1.9, 1.6, 3.2, 0.88, 1, 0.9, 0.6, 0, 0.6); continue; } emit(false, e.x + cs * d, e.y + 0.1 + R() * 1.6,')
