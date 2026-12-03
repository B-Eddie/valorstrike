import json, sys, numpy as np

# Fine-scan post-processing:
# rows: [t, keys{W,A,S,D,SP}, mad, ok, vw, shifts[[dx,dy,sad]x5]]
# Dedupe consecutive identical frames (mad < TH), assign distinct frame index,
# output per-distinct-frame: t, keys, dx per patch (vs previous distinct frame).

TH = 0.4

def load(path):
    rows = json.load(open(path))
    return rows

def dedupe(rows):
    frames = []  # distinct frames: dict(t0,t1,keys,vw)
    links = []   # per distinct frame>0: shifts vs previous distinct frame
    prev_row = None
    for r in rows:
        t, ks, mad, ok, vw, shifts = r
        if prev_row is None:
            frames.append({'t0': t, 't1': t, 'keys': ks, 'vw': vw})
        else:
            if 0 <= mad < TH:
                frames[-1]['t1'] = t  # same frame, extend
                # update keys: a lit key stays lit; take max luma to be safe
                for k in ks: frames[-1]['keys'][k] = max(frames[-1]['keys'][k], ks[k])
            else:
                frames.append({'t0': t, 't1': t, 'keys': ks, 'vw': vw})
                links.append(shifts)
        prev_row = r
    return frames, links

if __name__ == '__main__':
    rows = load(sys.argv[1])
    frames, links = dedupe(rows)
    ts = [(f['t0'] + f['t1']) / 2 for f in frames]
    dts = np.diff(ts)
    print('samples', len(rows), 'distinct frames', len(frames))
    if len(dts):
        print('frame dt median %.4f s -> fps %.1f' % (np.median(dts), 1/np.median(dts)))
        print('dt p10 %.4f p90 %.4f' % (np.percentile(dts,10), np.percentile(dts,90)))
    print('vw set', set(f['vw'] for f in frames))
    for k in ['W','A','S','D','SP']:
        v = np.array([f['keys'][k] for f in frames], float)
        print(k, 'min', v.min(), 'p50', np.percentile(v,50), 'p95', np.percentile(v,95), 'max', v.max())
