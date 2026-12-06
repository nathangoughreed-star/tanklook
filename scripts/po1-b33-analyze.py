# B-33: per-scene fish pose-update cadence vs draw-gap CV from po1-bench run JSONs.  python scripts/po1-b33-analyze.py <dir> ...
import json,glob,sys,statistics as st
for d in sys.argv[1:]:
    print('==',d); sc={}
    for f in sorted(glob.glob(f'{d}/run-*.json')):
        j=json.load(open(f)); sc.setdefault(j['cfg']['id'].split('-')[0],[]).append(j)
    for k,L in sc.items():
        g=lambda key:[x['stats']['cad'][key] for x in L]; m=lambda a:round(st.median(a),3)
        busy=[(x['cpuBusyBeforePct'],x['cpuBusyAfterPct']) for x in L]
        print(k,'n',len(L),'pose/s',g('poseRate'),'poseGap p50',m(g('poseGapP50')),'p95',g('poseGapP95'),'poseCV',g('poseGapCV'),'poseGap>66.7ms rate (n/run)',g('poseLong66'),'drawCV(med)',m(g('drawGapCV')),'draws/pose',m(g('drawsPerPose')),'animstepCV',g('animStepCV'),'maxbusy',max(b[0] for b in busy),max(b[1] for b in busy))
