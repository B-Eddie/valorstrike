def R(s,old,new):
    assert s.count(old)==1,(s.count(old),old[:80])
    return s.replace(old,new)
def apply(s):
    # BUG: xFxWarm adds the effect's objects to the scene during the loading warm-up and removes them again afterwards; the first emit during the warm-up set p.added=true so the pool's Points were never re-added (nothing from P2G was ever drawn in a match)
    return R(s,'if (!p.added) { scene.add(p.pts); p.added = true; } p.pts.visible = true;','if (!p.pts.parent) scene.add(p.pts); p.pts.visible = true; /* re-add after the xFxWarm removal (see 2H notes) */')
