"""QA22 sweep: ghost-fin score for every look in src/data/fishLive.json (body card carries fin remnants next to the pectoral).
  python -I scripts/fish-ghost-sweep.py [out.json]      -> prints a ranked table, writes the json (default research/screens/QA22/sweep.json)
score = mean low-frequency colour change (0-255 RGB) that scripts/fishghost.py makes in the pectoral ring; 'skipped' = the cleaner
refused (no clean flank to copy from). Compare with the contact sheets in research/screens/QA22/ before trusting a threshold."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import fishghost

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
live = json.load(open(os.path.join(ROOT, 'src/data/fishLive.json')))['live']
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'research/screens/QA22/sweep.json')
rows = []
for look in sorted({v['look'] for v in live.values()}):
    s = json.load(open(os.path.join(ROOT, 'research/fish-specs', look + '.json')))
    pec = s.get('pectoral') or {}
    if not pec.get('poly') or not s.get('card_sheet'): rows.append({'id': look, 'score': None, 'note': 'no pectoral polygon / card sheet'}); continue
    try:
        a = Image.open(s['sheet']).convert('RGB'); b = Image.open(s['card_sheet']).convert('RGB')
        mx = s['landmarks']['ped'][0] + 10
        sc = fishghost.score(b, a, pec['poly'], pec['root'][0], mx)
        rows.append({'id': look, 'score': round(sc, 2), 'note': 'skipped' if sc == 0 else ''})
    except Exception as e: rows.append({'id': look, 'score': None, 'note': 'error: ' + str(e)[:80]})
rows.sort(key=lambda r: -(r['score'] or -1))
os.makedirs(os.path.dirname(out), exist_ok=True); json.dump(rows, open(out, 'w'), indent=1)
for i, r in enumerate(rows): print(i, r['id'], r['score'], r['note'])
