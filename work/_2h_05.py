def apply(s):
    old='if (m && c1 === 0x3a6a2a) { a18Imp("Viper_PoisonCloud_pop"'
    assert s.count(old)==1
    # the Poison Cloud body colour is 0x2fa85a (showcase-bright dome); 0x3a6a2a never matched, so the cloud pop + wisps never ran
    return s.replace(old,'if (m && (c1 === 0x2fa85a || c1 === 0x3a6a2a)) { a18Imp("Viper_PoisonCloud_pop"')
