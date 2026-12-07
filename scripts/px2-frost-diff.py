#!/usr/bin/env python3
"""PX2 (R295): matched same-stage pixel comparison of the iwagumi frames dumped by px2-frost-parity.mjs --dump.
Usage: python scripts/px2-frost-diff.py label=prefix [label=prefix ...]   e.g. f1=/tmp/px2-frost-fixed1 f2=/tmp/px2-frost-fixed2 c1=/tmp/px2-frost-control1 c2=/tmp/px2-frost-control2
Stage A = frame after a fresh load; stage B = frame after planted <-> iwagumi rebuilds. For each stage every pair of captures is compared: same build, two independent page loads (A/A, the run-to-run
floor), and fixed vs control (A/B). The fix changes nothing visible if A/B is no larger than the A/A floor at the SAME stage."""
import sys
from itertools import combinations


def load(p):
    return open(p, 'rb').read()


def diff(a, b):
    n = min(len(a), len(b))
    nd, mx, small, mid, big = 0, 0, 0, 0, 0
    for i in range(n):
        d = abs(a[i] - b[i])
        if d:
            nd += 1
            mx = max(mx, d)
            if d == 1:
                small += 1
            elif d <= 4:
                mid += 1
            else:
                big += 1
    return nd, mx, small, mid, big


caps = {}
for arg in sys.argv[1:]:
    label, prefix = arg.split('=', 1)
    caps[label] = {st: load('%s.%s.rgba' % (prefix, st)) for st in ('A', 'B')}
labels = list(caps)
for st, title in (('A', 'stage A (fresh load)'), ('B', 'stage B (after rebuilds)')):
    print('== ' + title + ': differing channel bytes of %d, max channel diff, diff==1 / 2-4 / >4' % len(caps[labels[0]][st]))
    for x, y in combinations(labels, 2):
        kind = 'A/A same build' if x[0] == y[0] else 'A/B fixed vs control'
        nd, mx, s1, s2, s3 = diff(caps[x][st], caps[y][st])
        print('  %s vs %s (%s): %d differing, max %d, %d / %d / %d' % (x, y, kind, nd, mx, s1, s2, s3))
print('== within a build, stage A vs stage B (rebuild path vs fresh load)')
for x in labels:
    nd, mx, s1, s2, s3 = diff(caps[x]['A'], caps[x]['B'])
    print('  %s: %d differing, max %d, %d / %d / %d' % (x, nd, mx, s1, s2, s3))
