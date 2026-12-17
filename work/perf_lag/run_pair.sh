#!/bin/bash
cd "$(dirname "$0")/../.."
export LD_LIBRARY_PATH="$(pwd)/work/perf_lag/libs/root/usr/lib/x86_64-linux-gnu:$(pwd)/work/perf_lag/libs/root/lib/x86_64-linux-gnu" PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1
SETTLE=30000 node work/perf_lag/measure_offline.cjs after > work/perf_lag/measure_offline_after.log 2>&1
cp work/perf_lag/measure_offline_after.json work/perf_lag/measure_offline_after_final.json
IDX_GIT_HEAD=1 SETTLE=30000 node work/perf_lag/measure_offline.cjs before > work/perf_lag/measure_offline_before.log 2>&1
echo DONE > work/perf_lag/run_pair.done
