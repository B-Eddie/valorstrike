#!/bin/bash
AGENTS=(Jett Phoenix Sova Sage Reyna Omen Killjoy Raze Breach Skye Chamber Cypher Iso Neon Yoru Waylay Hush Fade Gekko KAY/O Tejo Brimstone Viper Astra Harbor Clove Miks Deadlock Vyse Veto)
for a in "${AGENTS[@]}"; do
  ( timeout 90 node work/bench_combat.cjs --agent "$a" --reps 1 --frames 180 --json "work/perf_lag/bench_${a//\//_}.json" > "work/perf_lag/bench_${a//\//_}.log" 2>&1 ) &
  while [ $(jobs -rp | wc -l) -ge 5 ]; do sleep 1; done
done
wait
echo DONE
