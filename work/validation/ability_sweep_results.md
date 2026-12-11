# Ability sweep results (11 Dec 2026), real Chrome, offline 5v5 Ascent, 30 agents x C/Q/E/X

Probe: work/ability_sweep_probe.cjs (node work/ability_sweep_probe.cjs Agent1,Agent2; SHOTS=dir). Per slot it sets the charge, dispatches the key, clicks once, and samples charges / J.smokes / J.zones / J.a18fx / scene children at 0, 1.4, 1.9, 2.9, 4.9 s. Screenshots at +2.9 s per slot are written to SHOTS (not reviewed one by one).

Findings
- Page/console errors during 120 casts: none from ability code. One repeating error exists that is NOT ability code and not mine: `TypeError: Cannot read properties of undefined (reading 'length')` at xskFinTick (index.html ~30806, `XSK_FIN.pulse.length`), from the uncommitted skin-finish work in the working tree. It fires every frame in a match; the owner of that work should guard `XSK_FIN.pulse`.
- The 7 Dec audit (work/validation/ability_audit.md, the "WRONG NUM" lists) is largely stale: the current A18C table already carries the wiki numbers (Ruse 14/6 s r4 60/42.5 m 1 s windup, Not Dead Yet 1.5 s, Nightfall 40x20, Overdrive 20 s, Refract 8 s, Convergent Paths 1.6 s, Lightspeed 0.45 s, NULL/cmd 4 s, Evolution 40 HP/s, Steel Garden 4.4 s, Mosh 10/s, Reckoning 10 m/s, Razorvine 6 s 10 per 1.25 m, Interceptor 9 s act, Astra 5 stars).
- Harness limits: single-press casts (C/Q on most agents, Neon, Viper, Hush, Iso, Miks, Brimstone...) show a charge spent and/or an effect. Many E (free signature, multi-step: place then reactivate) and X rows show "not spent" in the sweep, but a fresh-page check of Waylay X spends the ult and creates an effect, so those are artifacts of running four casts back to back in one page (state left by an earlier cast), not confirmed bugs. They remain UNVERIFIED rather than OK.
- Neon: C (Fast Lane wall fx), Q (Relay Bolt), X (Overdrive) spend and render; E (High Gear) toggles fuel, not charges, so "not spent" is expected.

Not done in this pass: per-ability visual comparison against reference frames, timing measurement per ability, fixes (nothing in index.html was changed), no Riot assets were downloaded.
