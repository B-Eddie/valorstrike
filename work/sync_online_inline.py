#!/usr/bin/env python3
"""Copy the work/ runtime online block into index.html (the deployed page reads the inline copy).

index.html keeps the online layer between two markers; work/server_runtime.js is that same text (the file starts and ends
with the markers). This replaces only that region, so every other part of index.html (and other chats' edits there) stays.
Run it after any edit to work/server_runtime.js.
"""
from pathlib import Path

root = Path(__file__).resolve().parents[1]
a = '// ---- TRUSTED ONLINE SERVER ----'
b = '// ---- END TRUSTED ONLINE SERVER ----'
page = (root / 'index.html').read_text()
src = (root / 'work/server_runtime.js').read_text()
assert src.startswith(a), 'work/server_runtime.js must start with the marker'
assert src.rstrip().endswith(b), 'work/server_runtime.js must end with the marker'
i, j = page.index(a), page.index(b)
page = page[:i] + src.rstrip('\n') + page[j + len(b):]
(root / 'index.html').write_text(page)
print('inline online block synced:', len(src), 'chars')
