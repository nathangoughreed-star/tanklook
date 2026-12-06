"""PX1: split research/chatgpt/data/PO1-pareto/baseline-stats.json by configuration (PR #3 review 2026-12-06: the budget baseline must not mix full, half and quarter sizes).
python scripts/px1-baseline-split.py [path]   prints per scene and configuration the median over runs of CPU p50 / p95, GPU p50, draw gap p50 / p95 / p99, delivered fps, canvas width."""
import json, re, statistics, sys
path = sys.argv[1] if len(sys.argv) > 1 else 'research/chatgpt/data/PO1-pareto/baseline-stats.json'
d = json.load(open(path))
groups = {}
for k, v in d.items():
    m = re.match(r'(.+?)-(orbitfix-half|orbitfix-quarter|orbitfix|orbitadapt)-r\d+$', k)
    if not m: continue
    groups.setdefault((m.group(1), m.group(2)), []).append(v)
cols = ['cpuP50', 'cpuP95', 'gpuP50', 'gapP50', 'gapP95', 'gapP99', 'deliveredFps']
print('scene', 'config', 'runs', 'canvasW', *cols)
for (sc, cfg), vs in sorted(groups.items()):
    row = []
    for c in cols:
        xs = [v['stats'].get(c) for v in vs if v['stats'].get(c) is not None]
        row.append(round(statistics.median(xs), 1) if xs else None)
    print(sc, cfg, len(vs), round(statistics.median([v['canvas'][0] for v in vs])), *row)
