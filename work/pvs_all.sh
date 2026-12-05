#!/bin/zsh
# Generate + dilate + validate the PVS for the given maps, one after another (a real GPU is needed; ~30 min a map).
#   work/pvs_all.sh bind haven split lotus breeze
# A map whose A/B check shows more than MAXPX differing pixels in any view keeps NO pvs.json (the game then draws everything: safe).
cd "$(dirname "$0")/.."; OUT=${OUT:-work/validation}; mkdir -p $OUT; MAXPX=${MAXPX:-150}
for m in "$@"; do
  echo "=== $m $(date +%H:%M)"
  node work/gen_pvs.cjs $m 1 $OUT/pvs_${m}_raw.json > $OUT/gen_$m.log 2>&1 || { echo "$m: generation failed"; continue; }
  node work/pvs_dilate.cjs $OUT/pvs_${m}_raw.json models/valorant/maps/$m/pvs.json
  MAXPX=$MAXPX OUTDIR=$OUT node work/pvs_ab.cjs $m 100 > $OUT/ab_$m.log 2>&1; rc=$?
  grep -E "^views|^worst" $OUT/ab_$m.log | cut -c1-300
  if [ $rc -ne 0 ]; then echo "$m: A/B FAILED (rc=$rc): removing pvs.json"; mv models/valorant/maps/$m/pvs.json $OUT/pvs_${m}_failed.json; else echo "$m: ok"; fi
done
echo "=== done $(date +%H:%M)"
