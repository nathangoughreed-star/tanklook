#!/usr/bin/env python3
"""PX2 (R295): cross-build pixel diff of the iwagumi frames dumped by px2-frost-parity.mjs --dump. Usage: python scripts/px2-frost-diff.py <fixed-prefix> <control-prefix>
Compares frame A (fresh load) and frame B (after planted <-> iwagumi rebuilds) of the fixed build against the same frame of the unfixed control build. Same seeds, same viewport, swim/sway off:
the only expected difference is the +-1 shading noise the parity run measured between two frames of one build."""
import sys

W, H = 420, 442


def load(p):
    return open(p, 'rb').read()


def diff(a, b):
    n = min(len(a), len(b))
    nd, mx, hist = 0, 0, {}
    for i in range(n):
        d = abs(a[i] - b[i])
        if d:
            nd += 1
            if d > mx:
                mx = d
            k = 1 if d == 1 else 2 if d <= 4 else 3
            hist[k] = hist.get(k, 0) + 1
    return {'bytes': n, 'differing': nd, 'maxChannelDiff': mx, 'diff==1': hist.get(1, 0), 'diff2-4': hist.get(2, 0), 'diff>4': hist.get(3, 0)}


fx, ct = sys.argv[1], sys.argv[2]
for f in ('A', 'B'):
    a, b = load('%s.%s.rgba' % (fx, f)), load('%s.%s.rgba' % (ct, f))
    print('frame', f, 'fixed vs control:', diff(a, b), 'sizes', len(a), len(b))
print('fixed A vs fixed B (rebuild path vs fresh load):', diff(load(fx + '.A.rgba'), load(fx + '.B.rgba')))
print('control A vs control B:', diff(load(ct + '.A.rgba'), load(ct + '.B.rgba')))
