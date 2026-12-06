#!/bin/zsh
# Re-dilate the raw PVS of maps whose first A/B check failed (a few views missed chunks) with RADIUS (default 2) neighbour cells and re-check.
#   RADIUS=2 zsh work/pvs_retry.sh icebox pearl fracture      (needs work/validation/pvs_<map>_raw.json from pvs_all.sh; a real GPU)
cd "$(dirname "$0")/.."; OUT=${OUT:-work/validation}; MAXPX=${MAXPX:-150}
for m in "$@"; do
  echo "=== retry $m r=${RADIUS:-2} $(date +%H:%M)"
  RADIUS=${RADIUS:-2} node work/pvs_dilate.cjs $OUT/pvs_${m}_raw.json models/valorant/maps/$m/pvs.json
  MAXPX=$MAXPX OUTDIR=$OUT node work/pvs_ab.cjs $m 100 > $OUT/ab2_$m.log 2>&1; rc=$?
  grep -E "^views|^worst" $OUT/ab2_$m.log | cut -c1-300
  if [ $rc -ne 0 ]; then echo "$m: A/B FAILED again (rc=$rc): removing pvs.json"; mv models/valorant/maps/$m/pvs.json $OUT/pvs_${m}_failed2.json; else echo "$m: ok"; fi
done
echo "=== retry done $(date +%H:%M)"
