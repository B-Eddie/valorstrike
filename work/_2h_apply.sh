#!/bin/bash
# usage: _2h_apply.sh mod... : apply patch modules to the WORKING copies (dev test); skips already-applied
cd /Users/eddieb/Coding_Projects/valorstrike
python3 - "$@" <<'PY'
import sys,importlib;sys.path.insert(0,'work')
for f in ['index.html','work/agents18_runtime.js']:
    h=open(f).read()
    for m in sys.argv[1:]:
        mod=importlib.import_module(m)
        try: h=mod.apply(h)
        except AssertionError as e: print('miss',f,m)
    open(f,'w').write(h)
PY
