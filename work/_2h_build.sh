#!/bin/bash
# builds /tmp/vs2h_index.html = HEAD index.html + patch modules (dev test copy; working tree untouched)
cd /Users/eddieb/Coding_Projects/valorstrike
python3 - "$@" <<'PY'
import sys,importlib,subprocess;sys.path.insert(0,'work')
h=subprocess.check_output(['git','show','HEAD:index.html']).decode()
for m in sys.argv[1:]: h=importlib.import_module(m).apply(h)
open('/tmp/vs2h_index.html','w').write(h)
PY
