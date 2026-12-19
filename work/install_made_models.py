from pathlib import Path

# Install the made ability models block (work/made_models_runtime.js + work/made_hooks_*.js) into
# index.html right after the Kingdom Archives ability models block.
root = Path(__file__).resolve().parents[1]
p = root / 'index.html'
s = p.read_text()
A = '// ---- MADE MODELS ----'
B = '// ---- END MADE MODELS ----'
if A in s:
    s = s[:s.index(A)] + s[s.index(B) + len(B):]
core = (root / 'work/made_models_runtime.js').read_text().rstrip('\n')
parts = [core]
for f in sorted((root / 'work').glob('made_hooks_*.js')):
    txt = f.read_text().strip()
    if not txt:
        continue
    parts.append('// ' + f.name + '\n(function () {\nvar MAD = (0, eval)("this").MAD;\nif (!MAD) return;\n' + txt + '\n})();')
block = '\n' + A + '\n' + '\n'.join(parts) + '\n' + B
anchor = '// ---- END ABILITY MODELS ----'
i = s.index(anchor) + len(anchor)
s = s[:i] + block + s[i:]
p.write_text(s)
print('made models block installed: %d bytes, %d hook files' % (len(block), len(parts) - 1))
