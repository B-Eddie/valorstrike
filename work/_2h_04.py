def R(s,old,new):
    assert s.count(old)==1,(s.count(old),old[:80])
    return s.replace(old,new)
def apply(s):
    # Poison Cloud / Pit wisps: pale near-white (the lime wisps on the lime dome were invisible), bigger, taller rise
    s=R(s,'emit(false, e.x + cs * d, e.y + 0.1 + R() * 0.5, e.z + sn * d, -sn * 0.25, 0.35 + R() * 0.45, cs * 0.25, 1.7, 1.3, 2.6, k === "cloud" ? 0.8 : 0.3, k === "cloud" ? 1 : 0.8, k === "cloud" ? 0.55 : 0.35, 0.5, 0, 0.6); }','emit(false, e.x + cs * d, e.y + 0.1 + R() * 1.6, e.z + sn * d, -sn * 0.25 + cs * 0.3, 0.45 + R() * 0.6, cs * 0.25 + sn * 0.3, 1.9, 1.6, 3.2, k === "cloud" ? 0.88 : 0.55, k === "cloud" ? 1 : 0.95, k === "cloud" ? 0.9 : 0.5, 0.6, 0, 0.6); } /* 2H: pale (#e0ffe6 cloud) wisps 1.6 -> 3.2 m, alpha .6 */')
    # Sage barrier build-up: dust alpha .3 -> .55, bigger; motes bigger
    s=R(s,'P2G.emit(false, p.x + c * u, y + 0.15, p.z + sn * u, (Math.random() - 0.5) * 0.8, 0.6, (Math.random() - 0.5) * 0.8, 1.1, 0.8, 2.2, 0.66, 0.62, 0.53, 0.3, 0, 0.8);','P2G.emit(false, p.x + c * u, y + 0.15, p.z + sn * u, (Math.random() - 0.5) * 0.8, 0.6, (Math.random() - 0.5) * 0.8, 1.3, 1.2, 3, 0.7, 0.66, 0.57, 0.55, 0, 0.8);')
    s=R(s,'1.5 + Math.random() * 1.5, 0, 0.9, 0.16, 0.04, 0.75, 0.92, 1, 0.8, 0, 0.3);','1.5 + Math.random() * 1.5, 0, 0.9, 0.34, 0.1, 0.75, 0.92, 1, 0.9, 0, 0.3);')
    s=R(s,'for (let i = 0; i < 20; i++) { const u = (Math.random() - 0.5) * 10; P2G.emit(false','for (let i = 0; i < 30; i++) { const u = (Math.random() - 0.5) * 10; P2G.emit(false')
    return s
