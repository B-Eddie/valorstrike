# 2C progress
Done (commit c2ebf205): spike floor ring, native-Spike emissive tint (teal -> white), halo + fresnel bubble (pings at 20 s / 10 s), arcs + shards from 4 s, boom flash/disc/shockwave/white-out/shake. Code: block "Phase 2C" after the spike block in index.html (XS2C, xSpkTick, xSpkBoom). Measured numbers are in its comments.
Key finding: xvDevice() hides all original children of spike/fsM (old spHalo/spRing never show), so effects live in a world rig.
Test harness: /tmp/vs2c/shots.cjs (may be cleared); based on polish/ours_shots.cjs.
Next: C2 round banner timing (ref: banner after white-out, ~+1.5 s; ours shows at once), compare thickness/colour of arcs, plant/defuse beam, spike y on elevated floors (fsM y fixed 0.4), optional CC0 explosion sprite for core flash.

## Update (second window)
Done: banner delay 1.5 s after detonation (xRes xA), curling arcs/swirl, airborne shards, scorch pool, core layer, brighter 2nd white-out peak, fsM floor height at plant. Side-by-side: polish/cmp/spike_2c_ref_vs_ours.png (top ref / bottom ours per group).
Left: ours arcs still thinner/less zig-zag than ref; ref shards cover more floor with huge pieces; no plant/defuse beam seen in ref (ring only); ref floor disc at boom is grey translucent ellipse (ours brighter).
