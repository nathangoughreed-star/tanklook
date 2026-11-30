"""Build gate for build-B fish (Fable answer 5, change 1; lane FG1). REPORT mode: it flags, it never blocks.
Reads what a build already left behind and returns {pass, mode, flags:[...]}:
  folder/build.log          last mass check, 'root band' line, PHOTO CHECK NEEDED, second depth pass
  folder/sheet.json         visual_check
  research/fish-specs/<id>.json         fin_opacity_source, fin_opacity, root_band, proxy
  src/data/fishart/<id>.anatomy.json    tlOverSl, thickness, eye, pectoral spread, thickx
Usage: python -I scripts/fish-gate.py <work-folder> <id>      one fish (prints the flags as JSON)
       python -I scripts/fish-gate.py --scan [b5,b6,b7,b8]    every stored build (backtest table; writes nothing)
       python -I scripts/fish-gate.py --live [--json]         every fish in src/data/fishLive.json against the build-time lesson registry
                                                              (research/fish-sheets/lessons.json): which lessons each fish is missing. Needs no stored sheets.
fish-batch.py imports gate() and writes the result into build.json; `ok` is changed by the gate only when MODE == 'block'."""
import sys, os, re, json, glob
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SHEETS = 'C:/Users/nreed/fish-sheets'
MODE = 'report'    # 'block' only on the coordinator's yes after the backtest (Nathan's call)
# thresholds (tuned in the 2026-11-26 backtest, see HANDOFF.md FG1)
MASS_LO, MASS_HI = 0.8, 1.45          # existing build check: outside this = SOFT flag (22 of 81 builds, 4 of them later touched, a 15 % base rate: it does not predict a correction)
MASS_HARD_LO, MASS_HARD_HI = 0.7, 1.6  # outside this = HARD flag (7 of 81)
TL_SL_MIN = 1.15                      # tail with a fork or a long lobe cannot be this short
EYE_PCT_SL = (2.0, 9.0)               # eye diameter, % of SL
PEC_SPREAD = (0.05, 0.6)
HEAD_MID_MIN = 0.55                   # head width at the eyes / widest body width (method row 65)


def _j(p):
    try: return json.load(open(p, encoding='utf8'))
    except Exception: return None


def last_mass(log):
    m = re.findall(r'mass vs FishShapes: ([\d.]+)-([\d.]+)x', log)
    return (float(m[-1][0]), float(m[-1][1])) if m else None


def mass_median(log):
    """Median of the per-reference ratios in the last mass block (None when the log lists none)."""
    ms = list(re.finditer(r'mass vs FishShapes: [\d.]+-[\d.]+x \(n (\d+)\)', log))
    if not ms: return None
    n = int(ms[-1].group(1)); head = log[:ms[-1].start()]
    rs = [float(x) for x in re.findall(r'= ([\d.]+)x', head)][-n:]
    if not rs: return None
    rs.sort(); return rs[len(rs) // 2] if len(rs) % 2 else (rs[len(rs) // 2 - 1] + rs[len(rs) // 2]) / 2


def widthscale(hw, thickx, fit=None):
    """Mirror of widthScale() in src/art/photofish.ts (and fish-mass.py): per-station factor, drawn half-width -> 3D body half-width."""
    if thickx >= 1 or fit == 'uniform': return [thickx] * len(hw)
    c = thickx * max(hw); soft = [h / (1 + (h / c) ** 6) ** (1 / 6) for h in hw]; k = c / max(soft); im = hw.index(max(hw))
    return [soft[i] * k / h if (h > 0 and i < im) else thickx for i, h in enumerate(hw)]


def gate(folder, fid, legacy=False, root=ROOT):  # root: another checkout or scratch tree whose scripts built the fish
    """legacy=True (backtest of stored builds): the root-band step did not exist for 50 of the 81, so its absence is only soft.
    -> {'mode', 'pass', 'flags': [short strings], 'facts': {...}}. Never raises: a missing input is itself a flag."""
    flags, soft, facts = [], [], {}
    log = ''
    try: log = open(os.path.join(folder, 'build.log'), encoding='utf-8', errors='replace').read()
    except Exception: flags.append('no-build-log')
    spec = _j(os.path.join(root, 'research', 'fish-specs', fid + '.json')) or {}
    anat = _j(os.path.join(root, 'src', 'data', 'fishart', fid + '.anatomy.json'))
    sheet = _j(os.path.join(folder, 'sheet.json')) or {}
    shapes = _j(os.path.join(folder, 'fishshapes.json')) or {}
    if not anat: soft.append('no-anatomy'); anat = {'anatomy': {}}
    a = anat.get('anatomy', {}); r = (a.get('render') or {}).get('photo') or {}
    # 1 mass (the check that only printed)
    ms = last_mass(log)
    if ms:
        facts['mass'] = ms
        med = mass_median(log); facts['massMedian'] = round(med, 2) if med else None
        out = ms[0] < MASS_HARD_LO or ms[1] > MASS_HARD_HI
        # one FishBase maximum-weight record against a typical-size model (cherry barb 1.80 g at 31.8 mm SL, neon 0.50 g) is a reference outlier, not a wrong model:
        # hard only when the MEDIAN of the references is outside the band; an outlier with a median inside is a soft flag
        if out and med is not None and MASS_HARD_LO <= med <= MASS_HARD_HI: soft.append('mass-outlier %.2f-%.2fx (median %.2f)' % (ms + (med,)))
        elif out: flags.append('mass %.2f-%.2fx' % ms)
        elif ms[0] < MASS_LO or ms[1] > MASS_HI: soft.append('mass-soft %.2f-%.2fx' % ms)
    elif log: flags.append('no-mass-check')
    # 2 tail length
    t = a.get('tlOverSl'); facts['tlOverSl'] = t
    cd_ = (a.get('fins') or {}).get('caudal') or {}; facts['caudal'] = cd_.get('type') + (' notch %.2f' % cd_['notchFrac'] if 'notchFrac' in cd_ else ' (never measured: older build)') if cd_.get('type') else None
    if t is not None and t < TL_SL_MIN: flags.append('tlOverSl %.2f' % t)
    # 3 head vs mid-body width (row 65): drawn head half-width at ~12 % SL against the widest half-width, before the load-time soft cap
    th = a.get('thickness') or {}; st, hw = th.get('stations'), th.get('halfWidthPctSL')
    if st and hw and len(st) == len(hw):
        i = min(range(len(st)), key=lambda k: abs(st[k] - 12)); ratio = hw[i] / max(hw)
        facts['headMidDrawn'] = round(ratio, 2)
        # the renderer applies photofish.ts widthScale() at load (1d87779d): when thickx < 1 the head is soft-capped at the real half-width, so judge the width that is DRAWN, not the sheet's
        wf = widthscale(hw, r.get('thickx') or 1, spec.get('width_fit') or r.get('widthFit'))
        ratio = hw[i] * wf[i] / max(h * f for h, f in zip(hw, wf))
        facts['headMid'] = round(ratio, 2)
        if ratio < HEAD_MID_MIN: flags.append('head/mid width %.2f' % ratio)
    # 4 pale tail-root band
    if spec.get('root_band', 1) and log and 'root band:' not in log: (soft if legacy else flags).append('no-root-band')
    # 5 eye
    if r.get('eyeFull') and r.get('sl'):
        e = r['eyeFull'] / r['sl'] * 100; facts['eyePctSL'] = round(e, 2)
        if not EYE_PCT_SL[0] <= e <= EYE_PCT_SL[1]: flags.append('eye %.1f%% SL' % e)
    elif r: flags.append('eye-missing')
    # 6 pectoral spread
    pec = r.get('pec')
    if pec is not None and pec.get('spread') is not None:
        sp = pec['spread']; facts['pecSpread'] = sp
        if not PEC_SPREAD[0] <= sp <= PEC_SPREAD[1]: flags.append('pec spread %.2f' % sp)
    pd = _j(os.path.join(folder, 'proxy-depth.json'))   # scripts/fish-proxy-depth.py
    if pd and pd.get('flag'): flags.append('proxy depth: photo %.1f vs %.1f (%+.0f%%)' % (pd['photo_depth'], pd['proxy_depth'], pd['off_pct']))
    elif (shapes.get('proxy_for') or (spec.get('fishshapes') or {}).get('proxy_for')) and not pd: soft.append('proxy-depth-unchecked')
    # 7 records present
    if not sheet.get('visual_check'): soft.append('no-visual-check')
    fo = spec.get('fin_opacity')
    src = spec.get('fin_opacity_source') or ''
    if fo is not False and not src: soft.append('fin-class-unconfirmed')
    elif src.startswith('family table'): soft.append('fin-class-from-family-table')   # unit 3 seeds a family table that can confirm it
    if shapes.get('proxy_for') or spec.get('fishshapes', {}).get('proxy_for'): facts['proxy_for'] = shapes.get('proxy_for') or spec['fishshapes']['proxy_for']
    return {'mode': MODE, 'pass': not flags, 'flags': flags, 'soft': soft, 'facts': facts}


def base_of(d):
    return os.path.basename(d).split('-b')[0]


def scan(batches):
    rows = []
    for b in batches:
        for d in sorted(glob.glob(f'{SHEETS}/*-{b}-gen')):
            if not os.path.exists(d + '/build.json'): continue
            fid = base_of(d) + 'b'; rows.append((b, fid, gate(d, fid, legacy=True)))
    return rows


# ---- lesson ratchet (--live): every live build-B fish against research/fish-sheets/lessons.json ----
def _git_time(path, root):
    import subprocess, datetime
    try:
        o = subprocess.run(['git', 'log', '-1', '--format=%cI', '--', path], cwd=root, capture_output=True, text=True, timeout=30).stdout.strip()
        return datetime.datetime.fromisoformat(o) if o else None
    except Exception: return None


def _applies(les, spec):
    a = les.get('applies_if')
    if not a: return True
    if a == 'proxy': return bool((spec.get('fishshapes') or {}).get('proxy_for') or spec.get('width_range'))   # fish-new writes width_range only for proxy fish
    if a == 'root_band': return bool(spec.get('root_band', 1))
    if a.startswith('spec:'): return a[5:] in spec
    return True


def lessons_missing(look, root=ROOT):
    """-> (missing [lesson id + how it was judged], checked n, skipped n). Never raises: no anatomy/spec = everything missing."""
    import datetime
    reg = _j(os.path.join(root, 'research', 'fish-sheets', 'lessons.json')) or {'lessons': []}
    spec = _j(os.path.join(root, 'research', 'fish-specs', look + '.json')) or {}
    ap = os.path.join('src', 'data', 'fishart', look + '.anatomy.json'); anat = _j(os.path.join(root, ap)) or {}
    stamped = (((anat.get('anatomy') or {}).get('render') or {}).get('pipeline') or {}).get('lessons') or []
    built = None; missing = []; n = skipped = 0
    for les in reg['lessons']:
        if les.get('kind') != 'build': continue
        if not _applies(les, spec): skipped += 1; continue
        n += 1; chk = les.get('check'); ok = False; how = ''
        if chk == 'stamp_or_rebuild':
            if les['id'] in stamped: ok = True
            else:
                if built is None: built = _git_time(ap, root) or False
                ok = bool(built) and built >= datetime.datetime.fromisoformat(les['commit_time'])
                how = ' (no stamp; anatomy last committed %s)' % (built.strftime('%m-%d %H:%M') if built else 'never')
        elif chk == 'spec_any':
            ok = any(spec.get(f) for f in les.get('fields', [])) or (les.get('or_false') and spec.get(les['or_false']) is False)
        elif chk == 'anatomy_path':
            d = anat
            for k in les['path'].split('.'):
                d = d.get(k) if isinstance(d, dict) else None
            ok = d is not None
        if not ok: missing.append(les['id'] + how)
    return missing, n, skipped


def live(root=ROOT):
    """{species id: (look, [missing lessons])} for every fish in fishLive.json."""
    fl = (_j(os.path.join(root, 'src', 'data', 'fishLive.json')) or {}).get('live', {})
    return {sp: (v['look'], lessons_missing(v['look'], root)[0]) for sp, v in fl.items()}


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--live':
        res = live()
        if '--json' in sys.argv: print(json.dumps({sp: m for sp, (_, m) in res.items()}, indent=1))
        else:
            for sp, (look, m) in res.items(): print('%-18s %-16s %s' % (sp, look, 'ok' if not m else 'MISSING: ' + '; '.join(m)))
            print('%d live fish, %d complete, %d missing at least one lesson' % (len(res), sum(not m for _, m in res.values()), sum(bool(m) for _, m in res.values())))
            tally = {}
            for _, m in res.values():
                for x in m: tally[x.split(' ')[0]] = tally.get(x.split(' ')[0], 0) + 1
            print('missing by lesson:', tally or 'none')
    elif len(sys.argv) > 1 and sys.argv[1] == '--scan':
        rows = scan((sys.argv[2] if len(sys.argv) > 2 else 'b5,b6,b7,b8').split(','))
        for b, fid, g in rows: print(b, fid, 'PASS' if g['pass'] else '; '.join(g['flags']), ('  [' + '; '.join(g['soft']) + ']') if g['soft'] else '')
        print(len(rows), 'builds,', sum(not g['pass'] for _, _, g in rows), 'hard-flagged')
    elif len(sys.argv) >= 3: print(json.dumps(gate(sys.argv[1], sys.argv[2]), indent=1))
    else: sys.exit(__doc__)
