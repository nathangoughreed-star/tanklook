"""Sheet batch (Nathan 2026-12-17): every missing model's 5-row ChatGPT sheet, many chats at once, filed and built automatically.
ONE command (run from a worktree checkout of this repo, not the shared folder):
    python -I scripts/sheet_batch.py            (= run: feeder window + Downloads watcher + background builder)
Other commands:  list [--forms]   rebuild the missing-model list and print the counts (writes <SHEETS>/batch/MISSING.md)
                 status           print the status table      file <image> <key>   file one inbox image by hand
                 ocr-check [--n 30]   measure the code reading on stamped copies of real sheets
                 dry-run          the whole flow with fake downloads, a fake clipboard, no window, no builds (tests)
What it does (details: research/fish-sheets/BATCH.md):
  1. MISSING LIST, computed from the repo each start: tier A species with no approved build-B look (src/data/fishLive.json), B separate female looks
     (species sold sexed, or significantly dimorphic per R413 Gaps), C albino looks (the 7 of R397), D colour/fin forms (R414; OFF unless --forms).
  2. FEEDER: always-on-top window; Ctrl+Alt+N (works from any window) puts the next prompt on the clipboard. Every prompt carries a 4-letter FILING CODE
     the image model prints in a corner of the sheet. Ctrl+Alt+M copies the last prompt again. Issue times are kept in batch/state.json.
  3. WATCHER: new sheet-shaped images in Downloads are read with Windows' built-in OCR (no install), matched to the issued codes (one wrong letter is
     tolerated), the code is painted out, and the sheet is filed as <item folder>/sheet.webp with sheet.json provenance; the download is kept.
     Re-downloads are dropped. A sheet whose code cannot be read goes to batch/inbox and a small picker lists only the still-open codes.
  4. BUILDER: each filed sheet runs fish-new.py (audit, depth, fin cut, spec, build, mass, colour), headless shots and the fish-gate checks in the
     background at low priority; batch/status.md is the table. NOTHING goes live, fishLive.json is never touched, nothing is queued to main, nothing leaves
     this machine, no paid service is called.
Not here: real-photo ventral views of pleco / oto / sae (sheet-queue.py --ventral)."""
import sys, os, re, json, time, glob, shutil, hashlib, subprocess, threading, queue, random, importlib.util, atexit, argparse

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
DEFAULT_SHEETS = 'C:/Users/nreed/fish-sheets'
IMG_EXT = ('.png', '.jpg', '.jpeg', '.webp')
CODE_ALPHABET = 'CDEFHJKMNPRTUVWXY'   # 17 capital letters that the OCR and the image model rarely swap with each other or with digits
CODE_LEN = 5
TIER_NAME = {'A': 'no approved build-B model', 'B': 'separate female look', 'C': 'albino look', 'D': 'colour / fin form (off by default)', 'E': 'A/B/C prompt pilot (only with --ab)'}
DEFAULT_TIERS = 'ABC'
FILING_LINE = ('FILING CODE (the only text allowed anywhere on the canvas; it overrides the "no labels" rule above): print exactly the five capital letters {code} once, '
               'in plain white sans-serif capitals about 2 % of the canvas height, in the top-left corner of the canvas on the black background, clear of every fish, fin and view. '
               'It is a filing code, not part of the fish. Do not print the fish name, a title or any other text.')
ALBINO_CLAUSE = ('ALBINO LOOK: draw the albino form commonly sold in the hobby. All black and dark-brown pigment (melanin) is absent: the body is cream-white to pale yellow with a faint pink tint, '
                 'the eye is pink-red, and every dark bar, stripe, spot or fin margin named in the colouring or fin lines of this prompt is drawn pale (a faint ghost of the pattern is allowed, never dark). '
                 'Yellow, orange and red pigment is kept where the normal fish has it. Body shape, fins and proportions stay exactly as for the normal fish.')


# ---------------------------------------------------------------- small helpers
def lev(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1): cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def jload(p, default=None):
    try: return json.load(open(p, encoding='utf-8'))
    except (OSError, ValueError): return default


def jsave(p, obj):
    os.makedirs(os.path.dirname(p), exist_ok=True); tmp = p + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f: json.dump(obj, f, indent=1, ensure_ascii=False)
    os.replace(tmp, p)


def mod(name):
    s = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(HERE, name + '.py')); m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m); return m


def say(msg): print(time.strftime('%H:%M:%S ') + msg, flush=True)


# ---------------------------------------------------------------- 1. the missing-model list
def read_species(root):
    rows = json.load(open(os.path.join(root, 'src', 'data', 'species.json'), encoding='utf-8'))['species']
    bare = {'id', 'name', 'sci', 'tl', 'art', 'aspect'}   # a bare row is a review look, not a species (src/data/species.ts isReviewLook)
    return {r['id']: r for r in rows if not set(r) <= bare}


def is_fish(r): return r.get('cat') in (None, 'fw-fish', 'sw-fish')


def sold_sexed(root):
    """{id: 'sexed'|'unsexed'} read from src/data/soldSex.ts (regex on the S('sexed'|'unsexed', ...) rows)."""
    txt = open(os.path.join(root, 'src', 'data', 'soldSex.ts'), encoding='utf-8').read()
    return {m.group(1): m.group(2) for m in re.finditer(r"^\s*(\w+): S\('(sexed|unsexed)'", txt, re.M)}


def r413(root):
    """-> (gap ids in the doc's order, {id: visible-dimorphism text}) from research/programs/R413-dimorphism-research.md."""
    txt = open(os.path.join(root, 'research', 'programs', 'R413-dimorphism-research.md'), encoding='utf-8').read()
    table = {}
    for ln in txt.splitlines():
        if ln.startswith('|') and not ln.startswith('|--') and not ln.startswith('| id'):
            c = [x.strip() for x in ln.strip().strip('|').split('|')]
            if len(c) >= 5: table[re.split(r'[ (]', c[0])[0]] = c[1]
    gaps = []
    m = re.search(r'^## Gaps[^\n]*\n(.*?)^## ', txt, re.S | re.M)
    for ln in (m.group(1) if m else '').splitlines():
        g = re.match(r'\d+\.\s.*?\((\w+)\)', ln)
        if g: gaps.append(g.group(1))
    return gaps, table


def albino_species(root):
    txt = open(os.path.join(root, 'research', 'programs', 'R397-albino-sold-check.md'), encoding='utf-8').read()
    return [m.group(1) for m in re.finditer(r'^\| (\w+) \(', txt, re.M)]


def base_species_txt(sheets, base):
    """The written look of the species: <SHEETS>/<base>-b<N>-gen/species.txt, newest batch (also a `<base>b` look id's folder)."""
    best = None
    for d in glob.glob(f'{sheets}/{base}-b*-gen'):
        m = re.fullmatch(re.escape(base) + r'-b(\d+)-gen', os.path.basename(d))
        if m and os.path.exists(d + '/species.txt') and (best is None or int(m.group(1)) > best[0]): best = (int(m.group(1)), d + '/species.txt')
    return best[1] if best else None


def make_codes(keys, taken=None):
    """Deterministic 5-letter code per item key; every pair at edit distance >= 3, so a code with one misread letter is still nearer to its own item than to any other."""
    codes = dict(taken or {}); used = list(codes.values())
    for k in sorted(keys):
        if k in codes: continue
        salt = 0
        while True:
            h = hashlib.sha256(f'{k}#{salt}'.encode()).digest()
            c = ''.join(CODE_ALPHABET[h[i] % len(CODE_ALPHABET)] for i in range(CODE_LEN)); salt += 1
            if all(lev(c, u) >= 3 for u in used): break
        codes[k] = c; used.append(c)
    return codes


def item_prompt(sheets, base, clause=None):
    """The existing 5-row prompt (fish-prompt-fill.py + the species block), with `clause` added to COLORATION. -> (prompt, None) or (None, why)."""
    st = base_species_txt(sheets, base)
    if not st: return None, f'no written look (species.txt) for {base} in {sheets}: PIPELINE step 4'
    pf = mod('fish-prompt-fill')
    tpl = pf.blocks(open(pf.TPL, encoding='utf-8').read())[0]
    vals = pf.parse(open(st, encoding='utf-8').read())
    if clause: vals['COLORATION'] = (vals.get('COLORATION', '').rstrip() + '\n\n' + clause).strip()
    try: return pf.fill(tpl, vals), None
    except SystemExit as e: return None, f'prompt fill failed: {e}'


# Nathan 2026-12-17: two or so real photos attached to the prompt beat blind generation by a wide margin (clown killifish female). So: no photos, no prompt.
REF_CLAUSE = ('REFERENCE PHOTOS ARE ATTACHED (one picture, {n} photo{s} of the real animal side by side). They are the authority for this animal\'s markings (number, width and position of every band or stripe), colours, '
              'fin shapes, fin colours and body depth. Where any text below, including the fin list, disagrees with the photos, follow the photos. Do not copy the photo background, lighting, pose or any lettering; draw one clean specimen in the layout below.')


def ref_photos(sheets, key): return sorted(f for f in glob.glob(os.path.join(sheets, 'batch', 'refs', key, '*')) if f.lower().endswith(IMG_EXT))


def ref_board(sheets, key):
    """The item's photos side by side on one picture (one Ctrl+V), no lettering. -> path"""
    from PIL import Image, ImageOps
    ims = [ImageOps.exif_transpose(Image.open(f)).convert('RGB') for f in ref_photos(sheets, key)[:4]]; h = 800
    ims = [i.resize((max(1, round(i.width * h / i.height)), h), Image.LANCZOS) for i in ims]; out = Image.new('RGB', (sum(i.width for i in ims) + 20 * (len(ims) - 1), h), (255, 255, 255)); x = 0
    for i in ims: out.paste(i, (x, 0)); x += i.width + 20
    if out.width > 3000: out = out.resize((3000, round(h * 3000 / out.width)), Image.LANCZOS)
    p = os.path.join(sheets, 'batch', 'refs', key + '-board.png'); out.save(p); return p


# Nathan 2026-12-17: A/B pilot of the prompt itself. A = format only (ChatGPT decides what the fish looks like); B = today's prompt (we describe it). Three species, one sheet per arm.
AB_SPECIES = ['angel', 'clownloach', 'neon']
AB_FORMAT = '''Create a reference sheet of a single adult {name} ({sci}) for 3D model reconstruction.

Draw the fish as you know it really looks. Its body shape, proportions, colours, markings and fins are entirely yours to decide from what you know of the real animal. Only the format below is fixed.

FORMAT
* Portrait canvas, 2:3 width-to-height ratio, pure black (#000000) background.
* Six views in five horizontal rows, separated by empty black space. Row 4 holds two views side by side.
* Every view shows the exact same specimen at the exact same physical scale. True orthographic views, no perspective. No labels, rulers, borders, shadows or extra objects.
ROW 1: side view with all fins. Left flank, head pointing right, body axis horizontal, fins in a neutral resting position (do not spread them).
ROW 2: the same side view directly below at the same scale and position, with every fin removed along its attachment line. Same body silhouette as row 1.
ROW 3: top view of the finless body, head pointing right, aligned with row 2.
ROW 4 left: front view of the finless body, looking at the mouth.
ROW 4 right: the same front silhouette as flat colours with the pectoral and pelvic fins added at their attachment points. Body solid mid-grey (#808080), pectoral fins solid yellow (#FFFF00), pelvic fins solid cyan (#00FFFF). No other fins, no texture or shading.
ROW 5: an exact recolouring of the full side view in row 1, in flat colours with no texture, shading or outlines: body mid-grey (#808080), dorsal fin red (#FF0000), anal fin green (#00FF00), caudal fin blue (#0000FF), pectoral fin yellow (#FFFF00), pelvic fin cyan (#00FFFF), eye white (#FFFFFF), background black. Put a small solid black dot where the pectoral fin attaches to the body. Leave out any colour for a fin the species does not have.
CONSISTENCY: rows 1, 2 and 5 share the same body silhouette; rows 1 and 5 share the same full silhouette including fins; rows 2 and 3 have the same length and aligned ends; the front-view width matches the top-view width; every fin attaches at the same place in the picture and its colour map.'''


# Round 2 (Nathan 2026-12-17, from ChatGPT's review of round 1): type D = format + photos + instructions limited to geometry and segmentation consistency; no proportions, colours or fin shapes dictated. Three generations per type per species (the round-1 sheet counts as the first for A, B, C).
AB_GEOM = '''Create a reference sheet of a single adult {name} ({sci}) for 3D model reconstruction.

Reference photos of this species are attached to this message. Decide how the fish looks (body shape, proportions, colours, markings, fin shapes) from the photos and what you know of the real animal. Do not copy the photo background, lighting, pose or any lettering. The instructions below are only about geometry and consistency between views.

PRIMARY OBJECTIVE
This is a technical reconstruction reference, not a set of separate illustrations. Every view must show the exact same rigid three-dimensional specimen with identical body proportions, fin attachment positions and landmarks. If requirements conflict, geometry takes priority over visual appearance.

CANVAS AND LAYOUT
* Portrait canvas, 2:3 width-to-height ratio, pure black (#000000) background.
* Five horizontal rows (six views) separated by at least 3% of the canvas height of empty black space. Row 4 holds two views side by side.
* All views use exactly the same physical scale. True orthographic projections, no perspective. No labels, rulers, borders, shadows or extra objects.
* Side and top views share the same horizontal snout and caudal-peduncle coordinates.

MASTER BODY
First establish one finless three-dimensional body. All rows derive from this same body; the fins are attached to it without changing its shape, and each fin's attachment boundary stays the same in every view.
ROW 1: side view with all fins. Left flank, head pointing right, body axis perfectly horizontal, every fin in a neutral resting position. Do not spread, enlarge, rotate or move any fin to make it easier to see; where a fin naturally overlaps the body, keep that overlap.
ROW 2: the identical side view directly below at the same scale and position, with every fin removed precisely along its attachment boundary. This is a subtraction, not a new drawing: do not alter the head, snout, back, belly or caudal peduncle, and do not fill in or reshape the body where fins were. End the peduncle at the original caudal-fin attachment with a short vertical edge.
ROW 3: true orthographic top view of the same finless body, head pointing right, snout and peduncle aligned with row 2. Maximum width matches the front view.
ROW 4 left: true orthographic front view of the same finless body, looking at the mouth, same scale, upright and bilaterally symmetrical.
ROW 4 right: the same front silhouette as flat colours, with the pectoral and pelvic fins added at their attachment points and resting angles: body solid mid-grey (#808080), pectoral fins solid yellow (#FFFF00), pelvic fins solid cyan (#00FFFF). No other fins, no texture, gradients or outlines.
ROW 5: an exact geometric recolouring of row 1 (same outline, fin shapes and attachment positions, including overlaps), in flat colours with no texture, shading or outlines: body mid-grey (#808080), dorsal fin red (#FF0000), anal fin green (#00FF00), caudal fin blue (#0000FF), pectoral fin yellow (#FFFF00), pelvic fin cyan (#00FFFF), eye white (#FFFFFF), background black. Every colour boundary must coincide exactly with the fin's attachment boundary. Mark the pectoral fin's attachment point with a small solid black dot. Leave out the colour of any fin the species does not have.

FINAL CONSISTENCY CHECK
1. Rows 1, 2 and 5 have identical body silhouettes, and rows 1 and 5 identical full silhouettes including fins.
2. Rows 2 and 3 have identical snout-to-peduncle length and aligned endpoints.
3. Front-view width equals top-view maximum width.
4. Every fin attaches at the same place in the picture and in its colour map.
5. All views are at the same scale.
Do not sacrifice cross-view geometric consistency to improve the look of any single view.'''
AB_C_LINE = '\n\nREFERENCE PHOTOS of this species are attached to this message. Use them to decide how the fish looks. Do not copy the photo background, lighting, pose or any lettering; draw one clean specimen in the format above.'


def build_items(root=ROOT, sheets=DEFAULT_SHEETS, with_forms=False, with_ab=False):
    """The whole list (all tiers, forms included; `enabled` says whether the feeder serves it). Re-computable: same repo, same list."""
    S = read_species(root); live = json.load(open(os.path.join(root, 'src', 'data', 'fishLive.json'), encoding='utf-8'))['live']
    sold = sold_sexed(root); gaps, table = r413(root); looks = os.path.join(sheets, 'batch', 'looks'); items = []
    fish = {i: r for i, r in S.items() if is_fish(r)}
    def add(tier, key, base, kind, title, clause, tl, why_blocked=None, look='', **kw):
        prompt, why = (None, why_blocked) if why_blocked else item_prompt(sheets, base, clause); n = len(ref_photos(sheets, key))
        if prompt and not n: prompt, why = None, f'needs reference photos of the real animal in batch/refs/{key}/ (2 or more; research/species-art-method.md)'
        elif prompt: prompt = REF_CLAUSE.format(n=n, s='' if n == 1 else 's') + '\n\n' + prompt
        r = S[base]
        items.append({'key': key, 'tier': tier, 'base': base, 'kind': kind, 'title': title, 'name': r['name'], 'sci': r['sci'], 'tl': tl,
                      'buildId': re.sub(r'[^a-z0-9]', '', key.lower()) + 'b', 'look': look, 'prompt': prompt, 'blocked': why,
                      'enabled': (tier in 'ABC' or with_forms) if tier != 'E' else with_ab, **kw})
    for i, r in fish.items():   # A: no approved build-B look
        if i not in live: add('A', i, i, 'base', f'{r["name"]} (base model)', None, r['tl'], look='species.txt')
    def lookfile(key):
        p = os.path.join(looks, key + '.txt'); return open(p, encoding='utf-8').read().strip() if os.path.exists(p) else None
    wanted = []   # B: female looks: significantly dimorphic (R413 Gaps) or commonly sold by sex, fish only, no own female art yet
    for i in gaps: wanted.append((i, 'R413 gap'))
    for i, by in sold.items():
        if by == 'sexed' and i in fish and 'female' in fish[i] and i not in [w[0] for w in wanted]: wanted.append((i, 'sold sexed'))
    looks_of = jload(os.path.join(root, 'research', 'fish-sheets', 'sex-looks.json'), {}) or {}
    for i, why in wanted:
        r = fish.get(i)
        if not r: continue   # invertebrates and herps have no build-B pipeline
        if 'art' in (r.get('female') or {}): continue
        c = looks_of.get(i) or {'class': 'research', 'draw': 'female', 'why': 'no row in research/fish-sheets/sex-looks.json'}
        if c['class'] == 'size': continue   # size only: the existing model is scaled (species.json female.tl), no new sheet (Nathan 2026-12-17)
        sex = c['draw']; key = f'{i}_{sex}'; txt = lookfile(key); src = f'looks/{key}.txt' if txt else None
        tl = (r.get('female') or {}).get('tl', r['tl']) if sex == 'female' else r['tl']; other = {'female': 'male', 'male': 'female'}[sex]; title = f'{r["name"]} {sex.upper()}'
        # a pasted research row ("males more colourful", "BORDERLINE") let ChatGPT draw nearly the same fish twice (clown killifish, 2026-12-17): a written look is required
        if not txt: add('B', key, i, sex, title, None, tl, why_blocked=f'needs a written {sex} look: {looks}/{key}.txt ({c["class"]}: {c["why"]})')
        else: add('B', key, i, sex, title, f'SEX: draw the adult {sex.upper()}, not the {other}. Where anything above describes the {other} or disagrees with this, follow this: {txt}', tl, look=src)
    for i in albino_species(root):   # C
        if i in fish: add('C', f'{i}_albino', i, 'albino', f'{fish[i]["name"]} ALBINO', ALBINO_CLAUSE + (' ' + lookfile(f'{i}_albino') if lookfile(f'{i}_albino') else ''), fish[i]['tl'], look='albino = no melanin (R397 sold-check)')
    forms = json.load(open(os.path.join(root, 'src', 'data', 'forms.json'), encoding='utf-8'))['species']
    for i, f in forms.items():   # D
        if i not in fish: continue
        for axis in ('colour', 'fin'):
            for fm in f.get(axis, []):
                cl = (f'FORM: draw the "{fm["name"]}" {axis} form of this species as hobby shops sell it (form id {fm["id"]}). '
                      + ('Colouring and pattern follow that form name; ' if axis == 'colour' else 'Fin shape follows that form name; ') + 'body proportions and fin attachment points stay as the normal fish.')
                add('D', f'{i}_{axis}_{fm["id"]}', i, 'form', f'{fish[i]["name"]} {fm["name"]} ({axis} form)', cl, fish[i]['tl'], look='form name only (no photos yet)')
    for i in AB_SPECIES:   # E: the pilot. No photos, no look text, no builds.
        if i not in fish: continue
        r = fish[i]; st = base_species_txt(sheets, i); arms = {'A': (AB_FORMAT.format(name=r['name'], sci=r['sci']), None), 'B': item_prompt(sheets, i, None)}
        arms['C'] = (AB_FORMAT.format(name=r['name'], sci=r['sci']) + AB_C_LINE, None)   # C = A's prompt + photos Nathan pastes into the chat himself (his choice, after the prompt); ChatGPT still decides everything
        for arm, (pr, why) in arms.items():
            items.append({'key': f'ab_{i}_{arm}', 'tier': 'E', 'base': i, 'kind': 'ab', 'title': f'A/B/C {r["name"]}: ' + {'A': 'A format only', 'B': 'B described (today)', 'C': 'C format + photos'}[arm], 'name': r['name'], 'sci': r['sci'], 'tl': r['tl'],
                          'buildId': '', 'look': {'A': 'none (ChatGPT decides)', 'B': 'species.txt', 'C': 'photos only'}[arm], 'prompt': pr if not why else None, 'blocked': why, 'enabled': with_ab, 'nophotos': True})
    for i in AB_SPECIES:   # round 2: replicates 2 and 3 of A, B, C and three of D
        if i not in fish: continue
        r = fish[i]; fmt = AB_FORMAT.format(name=r['name'], sci=r['sci']); b0, bwhy = item_prompt(sheets, i, None)
        txt = {'A': fmt, 'B': b0, 'C': fmt + AB_C_LINE, 'D': AB_GEOM.format(name=r['name'], sci=r['sci'])}
        for arm, n in [(a, n) for a in 'ABC' for n in (2, 3)] + [('D', n) for n in (1, 2, 3)]:
            items.append({'key': f'ab_{i}_{arm}_r{n}', 'tier': 'E', 'base': i, 'kind': 'ab', 'title': f'{r["name"]}: ' + {'A': 'type 1', 'B': 'type 2', 'C': 'type 3', 'D': 'type 4'}[arm] + f' #{n}', 'name': r['name'], 'sci': r['sci'], 'tl': r['tl'],
                          'buildId': '', 'look': 'round 2', 'prompt': txt[arm] if txt[arm] else None, 'blocked': bwhy if arm == 'B' else None, 'enabled': with_ab, 'nophotos': True})
    codes = make_codes([x['key'] for x in items], jload(os.path.join(sheets, 'batch', 'codes.json'), {}))
    jsave(os.path.join(sheets, 'batch', 'codes.json'), codes)
    for x in items: x['code'] = codes[x['key']]
    return items


def counts(items):
    out = {}
    for t in 'ABCDE':
        its = [x for x in items if x['tier'] == t]
        out[t] = {'total': len(its), 'ready': sum(1 for x in its if not x['blocked']), 'blocked': sum(1 for x in its if x['blocked'])}
    return out


def write_missing_md(items, sheets):
    c = counts(items); L = ['# Missing models (generated by scripts/sheet_batch.py; do not edit)', '', f'Generated {time.strftime("%Y-%m-%d %H:%M")}.', '',
                            '| Tier | What | Total | Ready for a prompt | Held (reason below) |', '|---|---|---|---|---|']
    for t in 'ABCD': L.append(f'| {t} | {TIER_NAME[t]} | {c[t]["total"]} | {c[t]["ready"]} | {c[t]["blocked"]} |')
    L += ['', 'Held items:']
    for x in items:
        if x['blocked']: L.append(f'- {x["key"]} (tier {x["tier"]}): {x["blocked"]}')
    L += ['', 'All items: key | tier | code | look source']
    for x in items: L.append(f'- {x["key"]} | {x["tier"]} | {x["code"]} | {x["look"] or "-"}' + (' | HELD' if x['blocked'] else ''))
    p = os.path.join(sheets, 'batch', 'MISSING.md'); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8').write('\n'.join(L) + '\n'); return p


# ---------------------------------------------------------------- 2. state
class State:
    """batch/state.json: per item key {code, status: new|issued|filed|building|built|failed|skipped, issued_at, issue_seq, filed_at, via, ...} + digests of filed downloads."""
    def __init__(self, path):
        self.path = path; self.lock = threading.RLock(); d = jload(path, {}) or {}
        self.items = d.get('items', {}); self.digests = d.get('digests', {}); self.log = d.get('log', []); self.seq = d.get('seq', 0)
        for v in self.items.values():
            if v.get('status') == 'building': v['status'] = 'filed'   # a crashed run: build again
            if v.get('status') == 'issued': v['status'] = 'new'       # a restart puts prompts that brought no sheet back in the queue (a late sheet is still recognised by its code)
    def save(self):
        with self.lock: jsave(self.path, {'items': self.items, 'digests': self.digests, 'log': self.log[-2000:], 'seq': self.seq})
    def get(self, key): return self.items.setdefault(key, {'status': 'new'})
    def set(self, key, **kw):
        with self.lock: self.get(key).update(kw); self.save()
    def issue(self, key, code):
        with self.lock:
            self.seq += 1; v = self.get(key); v.update(status='issued' if v.get('status') in ('new', 'skipped', None) else v['status'], code=code, issued_at=time.strftime('%Y-%m-%d %H:%M:%S'), issue_seq=self.seq)
            self.log.append({'key': key, 'code': code, 't': v['issued_at'], 'seq': self.seq}); self.save()
    def open_keys(self):   # issued, no sheet yet, oldest first
        with self.lock: return sorted([k for k, v in self.items.items() if v.get('status') == 'issued'], key=lambda k: self.items[k].get('issue_seq', 0))


# ---------------------------------------------------------------- 3. reading the code (Windows OCR)
def _ps_ocr(paths):
    lst = os.path.join(os.environ.get('TEMP', '.'), f'sheet-batch-ocr-{os.getpid()}.txt'); open(lst, 'w', encoding='utf-8').write('\n'.join(paths))
    r = subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', os.path.join(HERE, 'sheet-batch-ocr.ps1'), '-List', lst], capture_output=True, text=True, encoding='utf-8', timeout=120)
    try: os.remove(lst)
    except OSError: pass
    try: return json.loads(r.stdout)
    except ValueError: return []


THRESH = 170


def ocr_words(path):
    """Words Windows OCR finds in the sheet, each {t, x, y, w, h} in the sheet's own pixels. Reads the top strip (x2), the bottom strip (x2) and the whole picture."""
    from PIL import Image
    im = Image.open(path).convert('RGB'); W, H = im.size; tmp = os.path.join(os.environ.get('TEMP', '.'), f'sbocr-{os.getpid()}'); os.makedirs(tmp, exist_ok=True)
    crops = {'top': (0, 0, W, max(60, int(H * 0.12))), 'full': (0, 0, W, H), 'bottom': (0, H - max(60, int(H * 0.12)), W, H)}; scale = {'top': 2, 'bottom': 2, 'full': 1}; files = {}
    for n, box in crops.items():
        c = im.crop(box); s = scale[n]
        if n != 'full': c = c.convert('L').point(lambda v: 255 if v > THRESH else 0).convert('RGB')   # keep only near-white pixels: the code, not the fish (OCR fails on the fish texture)
        if s != 1: c = c.resize((c.width * s, c.height * s), Image.LANCZOS)
        p = os.path.join(tmp, n + '.png'); c.save(p); files[n] = p
    res = {os.path.basename(r['path']): r for r in _ps_ocr([files[n] for n in crops])}; words = []
    for n, box in crops.items():
        for w in (res.get(n + '.png') or {}).get('words', []):
            s = scale[n]; words.append({'t': w['t'], 'x': int(w['x'] / s) + box[0], 'y': int(w['y'] / s) + box[1], 'w': int(w['w'] / s), 'h': int(w['h'] / s), 'src': n})
    shutil.rmtree(tmp, ignore_errors=True); return words


THRESH = 170
OCR = ocr_words   # tests replace this with a fake


def match_code(words, codes, maxd=1.5):
    """words from OCR, codes {key: code} -> (key, dist, word) for the closest code within `maxd` edits that no other code ties, else None.
    Windows of 4-6 letters inside every word are compared, so 'GB-KMRT' or 'KMRT.' still match."""
    best = {}
    for w in words:
        t = re.sub(r'[^A-Za-z]', '', w['t']).upper()
        wins = {t} | {t[i:i + n] for n in (CODE_LEN - 1, CODE_LEN, CODE_LEN + 1) for i in range(max(0, len(t) - n + 1))}
        for win in wins:
            if len(win) < CODE_LEN - 1: continue
            for k, c in codes.items():
                d = lev(win, c) + (0 if len(win) == CODE_LEN else 0.5)   # a window of another length (a letter lost or added) counts a little worse than a substitution
                if d < best.get(k, (99,))[0]: best[k] = (d, w)
    if not best: return None
    ranked = sorted(best.items(), key=lambda kv: kv[1][0])
    d, w = ranked[0][1]
    if d > maxd or (len(ranked) > 1 and ranked[1][1][0] <= d): return None
    return ranked[0][0], d, w


def looks_like_sheet(path):
    """Portrait ~2:3, at least 700 px a side, black background (the 5-row sheets): everything else in Downloads is ignored."""
    try:
        from PIL import Image; import numpy as np
        im = Image.open(path); w, h = im.size
        if min(w, h) < 700 or not 0.5 <= w / h <= 0.8: return False
        a = np.asarray(im.convert('L').resize((64, 96)))
        border = np.concatenate([a[:4].ravel(), a[-4:].ravel(), a[:, :3].ravel(), a[:, -3:].ravel()])
        return float(border.mean()) < 45
    except Exception: return False


def ahash(path):
    from PIL import Image
    a = list(Image.open(path).convert('L').resize((16, 16)).getdata()); m = sum(a) / len(a); return sum(1 << i for i, v in enumerate(a) if v > m)


def erase_code(im):
    """Black out the filing code and nothing else: only near-white, colourless marks that lie WHOLLY inside the top-left corner box, never an OCR rectangle.
    (2026-12-17: the OCR box was wrong on 3 of 12 real sheets; one cut the tip off the albino rainbow shark's tail, two left the code in.)"""
    import numpy as np
    from scipy import ndimage as nd
    a = np.array(im.convert('RGB')); H, W = a.shape[:2]; h, w = int(H * 0.06), int(W * 0.25); lit = a.max(2) > 24
    lab, n = nd.label(lit, structure=np.ones((3, 3))); boxes = nd.find_objects(lab)
    for i in set(np.unique(lab[:h, :w])) - {0}:
        ys, xs = boxes[i - 1]
        if ys.stop > h or xs.stop > w: continue   # reaches out of the corner: part of the fish
        m = lab[ys, xs] == i; px = a[ys, xs][m].astype(int); core = px[px.max(1) > 120]
        if len(core) and np.median(core.max(1) - core.min(1)) > 40: continue   # coloured: not the code
        a[:h, :w][nd.binary_dilation(lab[:h, :w] == i, iterations=3) & (~lit[:h, :w] | (lab[:h, :w] == i))] = 0   # with its faint edge, never another lit part
    from PIL import Image
    return Image.fromarray(a)


def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()


# ---------------------------------------------------------------- 4. filing
class Batch:
    def __init__(self, sheets=DEFAULT_SHEETS, root=ROOT, tiers=DEFAULT_TIERS, forms=False, clipboard=None, dry=False, ab=False):
        self.sheets = sheets; self.root = root; self.dry = dry; self.base = os.path.join(sheets, 'batch'); os.makedirs(self.base, exist_ok=True)
        self.tiers = 'E' if ab else tiers + ('D' if forms and 'D' not in tiers else ''); self.items = build_items(root, sheets, forms, ab); self.by = {x['key']: x for x in self.items}
        self.codes = {x['key']: x['code'] for x in self.items}; self.state = State(os.path.join(self.base, 'state.json')); self.clipboard = clipboard; self.clipboard_image = None
        self.events = queue.Queue(); self.last = None; self.buildq = queue.Queue(); self.lock = threading.RLock(); self.inbox = os.path.join(self.base, 'inbox'); os.makedirs(self.inbox, exist_ok=True)
        os.makedirs(os.path.join(self.base, 'items'), exist_ok=True)
        for x in self.items:
            st = self.state.get(x['key'])
            if x['code'] != st.get('code') and st.get('status') == 'new': st['code'] = x['code']
        for k, v in self.state.items.items():
            if v.get('status') == 'filed' and k in self.by: self.buildq.put(k)
        self.state.save()
    def folder(self, key): return os.path.join(self.base, 'items', key)
    def feed_queue(self):
        order = {t: i for i, t in enumerate('ABCDE')}
        return [x for x in sorted(self.items, key=lambda x: (order[x['tier']], x['key'])) if x['enabled'] and x['tier'] in self.tiers and not x['blocked']
                and self.state.get(x['key']).get('status') in ('new', None)]
    def next_item(self):
        q = self.feed_queue(); return q[0] if q else None
    def prompt_for(self, x): return x['prompt'].rstrip() + '\n\n' + FILING_LINE.format(code=x['code']) + '\n'
    def issue_next(self):
        """Put the next prompt on the clipboard and record it as issued. -> the item, or None when nothing is left."""
        with self.lock:
            x = self.next_item()
            if not x: return None
            (self.clipboard_image if self.clipboard_image and not x.get('nophotos') else (lambda p: self.clipboard(self.prompt_for(x))))(None if x.get('nophotos') else ref_board(self.sheets, x['key']))   # photos first; the prompt follows after the paste (recopy)
            self.state.issue(x['key'], x['code']); self.last = x['key']; return x
    def recopy(self):
        with self.lock:
            if not self.last: return None
            x = self.by[self.last]; self.clipboard(self.prompt_for(x)); return x
    def skip(self, key=None):
        with self.lock:
            x = self.next_item() if key is None else self.by[key]
            if x: self.state.set(x['key'], status='skipped')
            return x
    # -- identification and filing
    def identify(self, path):
        words = OCR(path)
        m = match_code(words, self.codes)
        if m: return {'key': m[0], 'via': f'code {self.codes[m[0]]} read as "{m[2]["t"]}" (score {m[1]})', 'word': m[2], 'ocr': ' '.join(w['t'] for w in words)[:300]}
        return {'key': None, 'ocr': ' '.join(w['t'] for w in words)[:300]}
    def handle_download(self, path):
        """One finished image from Downloads. -> ('filed'|'duplicate'|'ignored'|'inbox', key, note)."""
        if not looks_like_sheet(path): return 'ignored', None, 'not sheet-shaped'
        d = sha(path)
        with self.state.lock:
            if d in self.state.digests: return 'duplicate', self.state.digests[d], 'same file as an earlier download'
        h = ahash(path)
        for k, v in list(self.state.items.items()):
            if v.get('ahash') is not None and bin(v['ahash'] ^ h).count('1') <= 3:
                self.state.digests[d] = k; self.state.save(); return 'duplicate', k, 'looks identical to the sheet already filed for it'
        ident = self.identify(path)
        if not ident['key']:
            dst = os.path.join(self.inbox, os.path.basename(path)); shutil.copy2(path, dst); self.write_inbox(dst, ident['ocr'])
            self.events.put({'type': 'unidentified', 'path': dst, 'orig': path, 'ocr': ident['ocr']}); return 'inbox', None, 'no filing code read'
        return self.file_sheet(path, ident['key'], ident['via'], ident.get('word'), d, h)
    def file_sheet(self, path, key, via, word=None, digest=None, ah=None):
        from PIL import Image
        digest = digest or sha(path); ah = ah if ah is not None else ahash(path); st = self.state.get(key); x = self.by[key]; d = self.folder(key); os.makedirs(d, exist_ok=True)
        if st.get('status') in ('filed', 'building', 'built', 'failed') and os.path.exists(os.path.join(d, 'sheet.webp')):
            n = 2
            while glob.glob(os.path.join(d, f'sheet-alt{n}-download.*')): n += 1
            ext = os.path.splitext(path)[1].lower(); shutil.move(path, os.path.join(d, f'sheet-alt{n}-download{ext}')); self.state.digests[digest] = key; self.state.save()
            return 'duplicate', key, f'a second, different sheet for an item already filed: kept as sheet-alt{n}-download (not used)'
        ext = os.path.splitext(path)[1].lower(); keep = os.path.join(d, 'sheet-download' + ext); name = os.path.basename(path)
        shutil.move(path, keep); im = Image.open(keep); im.load(); im = im.convert('RGB')
        im = erase_code(im)   # working copy only; the download keeps the code
        im.save(os.path.join(d, 'sheet.webp'), lossless=True)
        json.dump({'download': name, 'filed': time.strftime('%Y-%m-%d %H:%M'), 'size_px': list(im.size), 'generator': 'ChatGPT (Nathan, web)', 'batch_item': key, 'code': x['code'],
                   'identified_by': via, 'look_source': x['look'], 'title_match': None}, open(os.path.join(d, 'sheet.json'), 'w'), indent=1)
        self.state.digests[digest] = key
        self.state.set(key, status='filed', filed_at=time.strftime('%Y-%m-%d %H:%M:%S'), via=via, ahash=ah, download=name); self.buildq.put(key)
        for f in glob.glob(os.path.join(self.inbox, os.path.basename(path))): os.remove(f)
        self.write_inbox(); return 'filed', key, via
    def write_inbox(self, add=None, ocr=''):
        p = os.path.join(self.inbox, 'INBOX.txt'); lines = [l for l in (open(p, encoding='utf-8').read().splitlines() if os.path.exists(p) else []) if l.strip()]
        names = {os.path.basename(f) for f in glob.glob(os.path.join(self.inbox, '*')) if not f.endswith('INBOX.txt')}
        lines = [l for l in lines if l.split(' | ')[0] in names]
        if add and os.path.basename(add) not in [l.split(' | ')[0] for l in lines]: lines.append(f'{os.path.basename(add)} | no filing code read (OCR: "{ocr[:60]}") | file with: python scripts/sheet_batch.py file "<this image>" <key>')
        open(p, 'w', encoding='utf-8').write('\n'.join(lines) + ('\n' if lines else ''))
    def inbox_images(self): return sorted(f for f in glob.glob(os.path.join(self.inbox, '*')) if f.lower().endswith(IMG_EXT))
    def file_from_inbox(self, path, key):
        r = self.file_sheet(path, key, 'picked by hand from the inbox'); return r
    # -- status
    def status_rows(self):
        rows = []
        for x in self.items:
            v = self.state.items.get(x['key'], {})
            if v.get('status') in (None, 'new'): continue
            b = jload(os.path.join(self.folder(x['key']), 'build.json'), {}) or {}
            rows.append({'key': x['key'], 'tier': x['tier'], 'code': x['code'], 'status': v.get('status', 'new') if not x['blocked'] or v.get('status') not in (None, 'new') else 'HELD', 'issued': v.get('issued_at', ''), 'sheet': v.get('filed_at', ''),
                         'built': ('ok' if b.get('ok') else 'FAILED') if b else '', 'checks': b.get('checks', ''), 'note': b.get('note', '') or (x['blocked'] or '')[:60]})
        return rows
    def write_status(self):
        c = counts(self.items); open_ = self.state.open_keys(); rows = self.status_rows()
        L = ['# Sheet batch status', '', f'Updated {time.strftime("%Y-%m-%d %H:%M:%S")}. Open (prompt issued, no sheet yet): {len(open_)}. Inbox (code not read): {len(self.inbox_images())}.', '',
             '| item | tier | code | status | prompt issued | sheet filed | built | checks | note |', '|---|---|---|---|---|---|---|---|---|']
        for r in rows: L.append(f'| {r["key"]} | {r["tier"]} | {r["code"]} | {r["status"]} | {r["issued"]} | {r["sheet"]} | {r["built"]} | {r["checks"]} | {r["note"]} |')
        L += ['', 'Tier counts (total / ready / held): ' + ', '.join(f'{t} {c[t]["total"]}/{c[t]["ready"]}/{c[t]["blocked"]}' for t in 'ABCD')]
        p = os.path.join(self.base, 'status.md')
        with open(p, 'w', encoding='utf-8') as f: f.write('\n'.join(L) + '\n')
        jsave(os.path.join(self.base, 'status.json'), rows); return p


def clipboard_tk(root):
    def put(text):
        root.clipboard_clear(); root.clipboard_append(text); root.update()
        if root.clipboard_get() != text: raise RuntimeError('the prompt did not reach the clipboard')
    return put


# ---------------------------------------------------------------- 5. downloads watcher
class Watcher(threading.Thread):
    def __init__(self, batch, downloads, poll=1.5):
        super().__init__(daemon=True); self.b = batch; self.dl = downloads; self.poll = poll; self.stop = threading.Event(); self.seen = {}; self.t0 = time.time()
        self.baseline = {f: self._sig(f) for f in self._imgs()}
    def _imgs(self): return [f for f in os.listdir(self.dl) if f.lower().endswith(IMG_EXT)] if os.path.isdir(self.dl) else []
    def _sig(self, f):
        try: st = os.stat(os.path.join(self.dl, f)); return (st.st_mtime, st.st_size)
        except OSError: return None
    def scan_once(self):
        out = []
        for f in self._imgs():
            sig = self._sig(f)
            if sig is None or self.baseline.get(f) == sig or sig[1] == 0 or os.path.exists(os.path.join(self.dl, f + '.crdownload')): continue
            if self.seen.get(f) != sig: self.seen[f] = sig; continue   # finished = same size on two scans
            p = os.path.join(self.dl, f)
            try:
                from PIL import Image; Image.open(p).verify()
            except Exception: continue
            self.baseline[f] = sig
            try: r = self.b.handle_download(p)
            except Exception as e: r = ('error', None, f'{type(e).__name__}: {e}')
            say(f'{f}: {r[0]}' + (f' -> {r[1]}' if r[1] else '') + (f' ({r[2]})' if r[2] else '')); out.append((f,) + r); self.b.events.put({'type': 'result', 'file': f, 'result': r})
        if out: self.b.write_status()
        return out
    def run(self):
        while not self.stop.is_set():
            try: self.scan_once()
            except Exception as e: say(f'watcher error: {type(e).__name__}: {e}')
            self.stop.wait(self.poll)


# ---------------------------------------------------------------- 6. builder
BELOW_NORMAL = 0x4000


def _run(cmd, log, cwd):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, encoding='utf-8', errors='replace', creationflags=BELOW_NORMAL if os.name == 'nt' else 0, shell=False)
    log.write(f'$ {" ".join(cmd[:4])} ...\n{r.stdout}{r.stderr}\n'); return r.returncode


def build_item(b, key):
    """fish-new.py on the filed sheet, headless shots, fish-gate. Writes <item folder>/build.json (+ build.log). Never touches fishLive.json."""
    x = b.by[key]; d = b.folder(key); ID = x['buildId']; t0 = time.time(); res = {'ok': False, 'id': ID, 'built': time.strftime('%Y-%m-%d %H:%M')}
    spec = os.path.join(b.root, 'research', 'fish-specs', ID + '.json')
    live_before = open(os.path.join(b.root, 'src', 'data', 'fishLive.json'), 'rb').read()
    with open(os.path.join(d, 'build.log'), 'w', encoding='utf-8') as log:
        if os.path.exists(spec) and not b.state.get(key).get('build_attempted'):
            res['note'] = f'spec {ID}.json already exists (not made by this tool); not overwritten'
        else:
            b.state.set(key, build_attempted=True); fj = os.path.join(d, 'fishshapes.json')
            if not os.path.exists(fj):   # the species' own measured numbers (some were filled by hand: not in FishShapes v1) come with its base folder
                bt = base_species_txt(b.sheets, x['base']); bf = bt and os.path.join(os.path.dirname(bt), 'fishshapes.json')
                if bf and os.path.exists(bf): shutil.copy2(bf, fj)
            rc = _run([sys.executable, '-I', os.path.join(HERE, 'fish-new.py'), d, ID, x['name'], x['sci'], str(x['tl'])], log, b.root)
            res['ok'] = rc == 0
            if rc: res['note'] = 'fish-new failed: ' + ' '.join(open(os.path.join(d, 'build.log'), encoding='utf-8', errors='replace').read().strip().splitlines()[-1:])[:100]
            if res['ok']:
                s = subprocess.run(['node', os.path.join('scripts', 'fish-autoshot.mjs'), f'{ID}:{x["tl"]}', '--views', 'side,top', '--tag', 'bq'], cwd=b.root, capture_output=True, text=True,
                                   encoding='utf-8', errors='replace', shell=os.name == 'nt', creationflags=BELOW_NORMAL if os.name == 'nt' else 0)
                log.write(s.stdout + s.stderr); res['shots'] = 'ok' if s.returncode == 0 else 'failed (node/shots; build kept)'
                try:
                    g = mod('fish-gate').gate(d, ID, root=b.root); res['gate'] = g; res['checks'] = 'PASS' if g.get('pass') else 'FAIL: ' + ', '.join(g.get('flags', []))[:80]
                except Exception as e: res['checks'] = f'gate error: {e}'[:80]
    if open(os.path.join(b.root, 'src', 'data', 'fishLive.json'), 'rb').read() != live_before:
        res['ok'] = False; res['note'] = 'SAFEGUARD: fishLive.json changed during the build; restore it with git checkout before anything else'
    res['minutes'] = round((time.time() - t0) / 60, 1); json.dump(res, open(os.path.join(d, 'build.json'), 'w'), indent=1, default=str)
    b.state.set(key, status='built' if res['ok'] else 'failed'); b.write_status(); return res


class Builder(threading.Thread):
    def __init__(self, batch, fn=build_item): super().__init__(daemon=True); self.b = batch; self.fn = fn; self.stop = threading.Event()
    def run(self):
        while not self.stop.is_set():
            try: key = self.b.buildq.get(timeout=1)
            except queue.Empty: continue
            if self.b.by.get(key, {}).get('tier') == 'E': continue   # the A/B pilot is judged by eye, never built
            self.b.state.set(key, status='building'); self.b.write_status(); say(f'building {key} ...')
            try: r = self.fn(self.b, key); say(f'built {key}: {"ok" if r.get("ok") else "FAILED"} {r.get("checks", "")}')
            except Exception as e: self.b.state.set(key, status='failed'); say(f'build error {key}: {e}')


# ---------------------------------------------------------------- 7. process hygiene
def single_instance(sheets):
    """Starting the command IS the restart: older sheet_batch runs are stopped first. A running sheet-queue is not touched, but we refuse to share Downloads with it."""
    me = os.getpid()
    ps = ("Get-CimInstance Win32_Process -Filter \"Name like 'python%'\" | Where-Object { $_.CommandLine -like '*sheet_batch*' -and $_.CommandLine -notlike '*dry-run*' "
          f"-and $_.CommandLine -notlike '*_test*' -and $_.ProcessId -ne {me} }} | ForEach-Object {{ Stop-Process -Id $_.ProcessId -Force; $_.ProcessId }}")
    killed = subprocess.run(['powershell', '-NoProfile', '-Command', ps], capture_output=True, text=True).stdout.split()
    if killed: say(f'stopped the older sheet batch run (PID {", ".join(killed)}); starting fresh.'); time.sleep(0.5)
    q = subprocess.run(['powershell', '-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name like 'python%'\" | Where-Object { $_.CommandLine -like '*sheet-queue*' } | ForEach-Object { $_.ProcessId }"],
                       capture_output=True, text=True).stdout.split()
    if q: sys.exit(f'sheet-queue.py is running (PID {", ".join(q)}). It also files from Downloads; finish or stop it first, then start this again.')


def require_worktree():
    g = os.path.join(ROOT, '.git')
    if os.path.isdir(g): sys.exit(f'{ROOT} is the shared folder (builds would write into it). Run this from a worktree checkout of the repo (a folder whose .git is a file): git worktree add ../Glass-Box-batch -b sheetbatch-run origin/main')


# ---------------------------------------------------------------- 8. the window
def run_gui(b, downloads):
    import tkinter as tk
    from tkinter import ttk
    root = tk.Tk(); root.title('Sheet feeder'); root.attributes('-topmost', True); root.geometry('460x420+40+40'); b.clipboard = clipboard_tk(root); sq = mod('sheet-queue'); b.clipboard_image = sq.clip_image; swap = {'at': None, 'wait': False}
    hot = threading.Event(); hot2 = threading.Event(); start_hotkeys(hot, hot2)
    big = tk.StringVar(); small = tk.StringVar(); stat = tk.StringVar()
    tk.Label(root, textvariable=big, font=('Segoe UI', 13, 'bold'), wraplength=440, justify='left').pack(anchor='w', padx=10, pady=(10, 0))
    tk.Label(root, textvariable=small, justify='left', wraplength=440).pack(anchor='w', padx=10)
    fr = tk.Frame(root); fr.pack(fill='x', padx=10, pady=6)
    msg = tk.StringVar(value='Ctrl+Alt+N anywhere = next prompt on the clipboard')
    def nxt():
        try: x = b.issue_next()
        except Exception as e: msg.set(f'CLIPBOARD ERROR: {e}'); return
        
        if x and not x.get('nophotos'): sq.ctrl_v_pressed(); swap.update(wait=True, at=None)
        if x and x.get('nophotos'): msg.set(f'PROMPT copied: {x["title"]}  [{x["code"]}]. NEW chat: Ctrl+V, Enter'); refresh(); return
        msg.set(f'PHOTOS of {x["title"]} copied. NEW chat: Ctrl+V, wait for the beep, Ctrl+V again (prompt), Enter' if x else 'Nothing left to issue.'); refresh()
    def again():
        swap.update(wait=False, at=None); x = b.recopy(); msg.set(f'PROMPT of {x["title"]} copied: Ctrl+V, Enter' if x else 'nothing issued yet'); refresh()
    def photos():
        if b.last: b.clipboard_image(ref_board(b.sheets, b.last)); sq.ctrl_v_pressed(); swap.update(wait=True, at=None); msg.set(f'PHOTOS of {b.by[b.last]["title"]} copied again')
    def watch_paste():   # the photo paste is sensed (sheet-queue's key check, nothing recorded); 2 s later the prompt replaces the photos on the clipboard
        if swap['wait'] and swap['at'] is None and sq.ctrl_v_pressed(): swap['at'] = time.time() + 2
        if swap['wait'] and swap['at'] and time.time() >= swap['at']: again(); threading.Thread(target=sq.beep_swap, daemon=True).start()
        root.after(20, watch_paste)
    def skip():
        x = b.skip(); msg.set(f'skipped {x["title"]}' if x else 'nothing to skip'); refresh()
    ttk.Button(fr, text='Copy next prompt  (Ctrl+Alt+N)', command=nxt).pack(fill='x'); fr2 = tk.Frame(root); fr2.pack(fill='x', padx=10)
    ttk.Button(fr2, text='Prompt now (Ctrl+Alt+M)', command=again).pack(side='left', expand=True, fill='x'); ttk.Button(fr2, text='Photos again', command=photos).pack(side='left', expand=True, fill='x'); ttk.Button(fr2, text='Skip next', command=skip).pack(side='left', expand=True, fill='x')
    tk.Label(root, textvariable=msg, fg='#075', wraplength=440, justify='left').pack(anchor='w', padx=10, pady=4)
    tk.Label(root, text='Waiting for a sheet (code, item, minutes since issued):', anchor='w').pack(anchor='w', padx=10)
    lst = tk.Text(root, height=10, width=60, font=('Consolas', 9)); lst.pack(padx=10, fill='both', expand=True); tk.Label(root, textvariable=stat, anchor='w', justify='left').pack(anchor='w', padx=10, pady=4)
    pending = []
    def refresh():
        x = b.next_item(); c = counts(b.items)
        big.set(f'NEXT: {x["title"]}  [{x["code"]}]' if x else 'No prompts left in the enabled tiers.')
        small.set(f'tier {x["tier"]}: {TIER_NAME[x["tier"]]}   ({len(b.feed_queue())} prompts left)' if x else '')
        lst.delete('1.0', 'end'); now = time.time()
        for k in b.state.open_keys():
            v = b.state.items[k]; t = time.mktime(time.strptime(v['issued_at'], '%Y-%m-%d %H:%M:%S')); lst.insert('end', f'{b.codes[k]}  {k}  {int((now - t) / 60)} min\n')
        rows = b.status_rows(); stat.set(f'issued {sum(1 for r in rows if r["status"] != "HELD")}   waiting {len(b.state.open_keys())}   filed/built {sum(1 for r in rows if r["status"] in ("filed", "building", "built"))}   '
                                         f'failed {sum(1 for r in rows if r["status"] == "failed")}   inbox {len(b.inbox_images())}')
    def picker(ev):
        top = tk.Toplevel(root); top.title('Which sheet is this?'); top.attributes('-topmost', True); path = ev['path']
        tk.Label(top, text=f'No filing code could be read in {os.path.basename(ev["orig"])}.\nPick its item (only still-open ones are listed; the oldest prompt is preselected):', justify='left').pack(padx=8, pady=6)
        try:
            from PIL import Image, ImageTk
            im = Image.open(path); im.thumbnail((260, 390)); ph = ImageTk.PhotoImage(im); lb = tk.Label(top, image=ph); lb.image = ph; lb.pack(side='left', padx=8)
        except Exception: pass
        keys = b.state.open_keys(); lbx = tk.Listbox(top, height=min(14, max(4, len(keys) + 1)), width=44)
        for k in keys: lbx.insert('end', f'{b.codes[k]}  {k}')
        lbx.insert('end', '(not a fish sheet: ignore it)'); lbx.selection_set(0); lbx.pack(side='left', padx=8, pady=8)
        def ok(_e=None):
            i = lbx.curselection(); top.destroy()
            if not i or i[0] >= len(keys): return
            r = b.file_from_inbox(path, keys[i[0]]); msg.set(f'filed by hand: {keys[i[0]]} ({r[0]})'); b.write_status(); refresh()
        ttk.Button(top, text='File it', command=ok).pack(side='bottom', pady=6); lbx.bind('<Double-Button-1>', ok); top.bind('<Return>', ok)
    def poll():
        if hot.is_set(): hot.clear(); nxt()
        if hot2.is_set(): hot2.clear(); again()
        try:
            while True:
                ev = b.events.get_nowait()
                if ev['type'] == 'unidentified': picker(ev)
                elif ev['type'] == 'result': msg.set(f'{ev["file"]}: {ev["result"][0]} {ev["result"][1] or ""}'); refresh()
        except queue.Empty: pass
        if int(time.time()) % 15 == 0: refresh()
        root.after(400, poll)
    for ev in [{'type': 'unidentified', 'path': p, 'orig': p, 'ocr': ''} for p in b.inbox_images()][:3]: picker(ev)   # leftovers from an earlier run
    Watcher(b, downloads).start(); Builder(b).start(); refresh(); b.write_status(); root.after(400, poll); root.after(20, watch_paste); root.mainloop()


def start_hotkeys(ev1, ev2):
    """Ctrl+Alt+N and Ctrl+Alt+M from any window (RegisterHotKey on a helper thread: no hook, nothing recorded)."""
    import ctypes; from ctypes import wintypes
    def loop():
        u = ctypes.windll.user32; ok1 = u.RegisterHotKey(None, 1, 0x3, 0x4E); ok2 = u.RegisterHotKey(None, 2, 0x3, 0x4D)
        if not (ok1 and ok2): say('(a hotkey is held by another program: use the buttons)')
        m = wintypes.MSG()
        while u.GetMessageW(ctypes.byref(m), None, 0, 0) > 0:
            if m.message == 0x312: (ev1 if m.wParam == 1 else ev2).set()
    threading.Thread(target=loop, daemon=True).start()


# ---------------------------------------------------------------- 9. dry run, ocr check, CLI
def stamp(src, code, dst, size=0.02, pos=(12, 10), font='C:/Windows/Fonts/arial.ttf'):
    from PIL import Image, ImageDraw, ImageFont
    im = Image.open(src).convert('RGB'); f = ImageFont.truetype(font, max(10, int(im.height * size))); ImageDraw.Draw(im).text(pos, code, fill=(255, 255, 255), font=f); im.save(dst); return dst


def corner_dark(p):
    from PIL import Image
    return max(Image.open(p).convert('L').crop((0, 0, 400, 90)).getdata()) < 40   # nothing in the corner where the stamp goes


def sample_sheets(sheets, n):
    ps = sorted(glob.glob(sheets + '/*-b*-gen/sheet.webp')); random.Random(7).shuffle(ps); return ps[:n]


def ocr_check(sheets, n=30):
    """Stamp random codes (three sizes, with or without a noise-free 'GB-' prefix) onto real sheets and report how often the right item is found."""
    import tempfile; tmp = tempfile.mkdtemp(prefix='sbocr'); keys = [f'k{i}' for i in range(300)]; codes = make_codes(keys); rnd = random.Random(3); rows = []
    for src in sample_sheets(sheets, n):
        for size in (0.012, 0.02, 0.03):
            k = rnd.choice(keys); p = stamp(src, codes[k], os.path.join(tmp, 'x.png'), size)
            m = match_code(ocr_words(p), codes); rows.append((size, k, m[0] if m else None, m[1] if m else None))
    for size in (0.012, 0.02, 0.03):
        r = [x for x in rows if x[0] == size]; ok = sum(1 for x in r if x[2] == x[1]); wrong = sum(1 for x in r if x[2] and x[2] != x[1])
        print(f'text height {size * 100:.1f} % of the sheet: {ok}/{len(r)} identified correctly, {wrong} wrong, {len(r) - ok - wrong} unread (-> picker)')
    shutil.rmtree(tmp, ignore_errors=True); return rows


def fake_build(b, key):
    d = b.folder(key); res = {'ok': True, 'id': b.by[key]['buildId'], 'checks': 'PASS (dry run)', 'built': 'fake'}; json.dump(res, open(os.path.join(d, 'build.json'), 'w')); b.state.set(key, status='built'); return res


def dry_run(keep=False):
    """The whole flow on fake downloads in a temp folder: issues prompts, drops stamped sheets out of order (one twice, one unreadable, one not a sheet), files, 'builds'."""
    import tempfile
    from PIL import Image
    tmp = tempfile.mkdtemp(prefix='sbdry'); sheets = os.path.join(tmp, 'sheets'); dl = os.path.join(tmp, 'dl'); os.makedirs(dl)
    src = [p for p in sample_sheets(DEFAULT_SHEETS, 40) if corner_dark(p)][:3]; assert len(src) == 3, 'no sample sheets to stamp'
    for _ in (0,):   # the dry run needs species.txt files: copy the real ones
        for sd in glob.glob(f'{DEFAULT_SHEETS}/*-b*-gen'):
            if os.path.exists(sd + '/species.txt'): os.makedirs(os.path.join(sheets, os.path.basename(sd)), exist_ok=True); shutil.copy(sd + '/species.txt', os.path.join(sheets, os.path.basename(sd), 'species.txt'))
    keys = ['cherrybarb_female', 'guppy_female', 'endler_female']; os.makedirs(os.path.join(sheets, 'batch', 'looks'))
    for k in keys:   # stand-in looks and photos
        open(os.path.join(sheets, 'batch', 'looks', k + '.txt'), 'w', encoding='utf-8').write('Dry run look: a plain pale fish with clear fins, no bars and no stripes anywhere on the body.'); d = os.path.join(sheets, 'batch', 'refs', k); os.makedirs(d)
        for i in range(2): Image.new('RGB', (300, 200), (90, 90 + i, 90)).save(os.path.join(d, f'{i}.jpg'))
    clip = {}; b = Batch(sheets, ROOT, clipboard=lambda t: clip.update(text=t), dry=True)
    w = Watcher(b, dl, poll=0.2); w.baseline = {}; issued = []
    for _ in range(3):
        x = b.issue_next(); assert x and x['code'] in clip['text'], 'prompt/code not on the clipboard'; issued.append(x)
    say('issued: ' + ', '.join(x['key'] for x in issued)); order = [issued[2], issued[0], issued[1]]   # arrive out of order
    for i, x in enumerate(order): stamp(src[i], x['code'], os.path.join(dl, f'Fish Reference Sheet ({i}).png'))
    shutil.copy(os.path.join(dl, 'Fish Reference Sheet (0).png'), os.path.join(dl, 'Fish Reference Sheet (0) copy.png'))   # a re-download
    Image.new('RGB', (900, 300), (200, 40, 40)).save(os.path.join(dl, 'banner.png'))                                          # not a sheet
    for _ in range(2): w.scan_once(); time.sleep(0.1)
    th = Builder(b, fake_build); th.start(); time.sleep(3); th.stop.set(); b.write_status()
    print(open(os.path.join(b.base, 'status.md'), encoding='utf-8').read()); sts = {k: b.state.items[k]['status'] for k in (x['key'] for x in issued)}
    ok = all(s == 'built' for s in sts.values()) and len(b.state.digests) >= 3
    print('DRY RUN', 'OK' if ok else f'FAILED {sts}'); (None if keep else shutil.rmtree(tmp, ignore_errors=True)); return ok


# ---------------------------------------------------------------- 6. accuracy scan: new sheet beside the current model's sheet
def sheet_numbers(path):
    """Shape from the coloured map (row 5), colour from the finished side view (row 1): each a share of the body, so sheets of different drawn size compare."""
    import numpy as np
    from PIL import Image
    im = Image.open(path).convert('RGB'); a = np.array(im).astype(int); H = a.shape[0]; b = a[int(H * .74):]; r, g, u = b[..., 0], b[..., 1], b[..., 2]
    body = (abs(r - g) < 14) & (abs(g - u) < 14) & (r > 80) & (r < 170); xs = np.where(body)[1]; x0, x1 = np.percentile(xs, [.1, 99.9]); L = x1 - x0; n = body.sum()
    tail = (u > 180) & (r < 80) & (g < 80); tx = np.where(tail)[1]
    out = {'depth': float(np.percentile(body.sum(0)[int(x0):int(x1)], 98) / L), 'dorsal': float(((r > 180) & (g < 80) & (u < 80)).sum() / n), 'anal': float(((g > 180) & (r < 80) & (u < 80)).sum() / n),
           'tail': float(tail.sum() / n), 'tail_len': float((tx.max() - tx.min()) / L) if len(tx) else 0}
    lab = np.array(Image.open(path).convert('RGB').crop((0, 0, im.width, int(H * .24))).convert('LAB')).reshape(-1, 3); lab = lab[lab[:, 0] > 25]
    h, _ = np.histogramdd(lab.astype(float), bins=(6, 16, 16), range=((0, 256), (0, 256), (0, 256)))
    from scipy.ndimage import gaussian_filter
    h = gaussian_filter(h, (.7, 1, 1)); out['hist'] = h / h.sum(); return out


SHAPE_DIFF, COLOUR_DIFF = 0.20, 0.35
def scan(b):
    """Every filed sheet beside the current model's sheet: <batch>/scan/<key>.png + scan.md. A sheet for the other sex that differs in neither shape nor colour is flagged TOO SIMILAR."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont
    out = os.path.join(b.base, 'scan'); os.makedirs(out, exist_ok=True); rows = []; font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 24) if os.name == 'nt' else None
    for x in b.items:
        new = os.path.join(b.folder(x['key']), 'sheet.webp'); st = base_species_txt(b.sheets, x['base']); cur = st and os.path.join(os.path.dirname(st), 'sheet.webp')
        if not os.path.exists(new) or not cur or not os.path.exists(cur): continue
        A, B = sheet_numbers(cur), sheet_numbers(new); ch = {k: B[k] / A[k] - 1 for k in ('depth', 'dorsal', 'anal', 'tail', 'tail_len') if A[k]}; col = 1 - float(np.minimum(A['hist'], B['hist']).sum())
        flag = 'TOO SIMILAR' if x['kind'] in ('female', 'male') and max(map(abs, ch.values())) < SHAPE_DIFF and col < COLOUR_DIFF else ''
        rows.append((x['key'], ch, col, flag)); c = Image.new('RGB', (1380, 1060), '#222'); d = ImageDraw.Draw(c)
        for i, (p, t) in enumerate(((cur, 'CURRENT ' + x['base']), (new, 'NEW ' + x['key'] + '  ' + flag))):
            im = Image.open(p).convert('RGB'); im.thumbnail((680, 1020)); c.paste(im, (i * 700, 40)); d.text((i * 700 + 8, 6), t, font=font, fill='white')
        c.save(os.path.join(out, x['key'] + '.png'))
    for i in AB_SPECIES:   # the pilot: approved sheet | A (format only) | B (described) | C (format + photos), one picture per species
        ps = [(os.path.join(os.path.dirname(base_species_txt(b.sheets, i) or ''), 'sheet.webp'), 'CURRENT (approved)')] + [(os.path.join(b.folder(f'ab_{i}_{arm}'), 'sheet.webp'), t) for arm, t in (('A', 'A: format only'), ('B', 'B: described'), ('C', 'C: format+photos'))]
        if sum(os.path.exists(p) for p, _ in ps) < 2: continue
        c = Image.new('RGB', (2800, 1060), '#222'); d = ImageDraw.Draw(c)
        for j, (p, t) in enumerate(ps):
            if os.path.exists(p): im = Image.open(p).convert('RGB'); im.thumbnail((680, 1020)); c.paste(im, (j * 700, 40))
            d.text((j * 700 + 8, 6), f'{i}  {t}', font=font, fill='white')
        c.save(os.path.join(out, f'ab_{i}.png'))
    L = ['# Accuracy scan: new sheet against the current model sheet', '', 'Change in share of body: depth, fin areas, tail length. Colour = 0 same .. 1 nothing in common. The numbers only find look-alikes; the written look is checked by eye.', '',
         '| item | depth | dorsal | anal | tail | tail length | colour | flag |', '|---|---|---|---|---|---|---|---|']
    for k, ch, col, f in rows: L.append(f'| {k} | ' + ' | '.join(f'{ch[n]:+.0%}' if n in ch else '-' for n in ('depth', 'dorsal', 'anal', 'tail', 'tail_len')) + f' | {col:.2f} | {f} |')
    p = os.path.join(out, 'scan.md'); open(p, 'w', encoding='utf-8').write('\n'.join(L) + '\n'); return p


def redo(b, key):
    """Reject a sheet: its folder is kept as rejected/<key>-<n> (nothing deleted) and the prompt goes back in the queue."""
    d = b.folder(key); n = 1; base = os.path.join(b.base, 'rejected'); os.makedirs(base, exist_ok=True)
    while os.path.exists(os.path.join(base, f'{key}-{n}')): n += 1
    if os.path.isdir(d): shutil.move(d, os.path.join(base, f'{key}-{n}'))
    with b.state.lock: b.state.items[key] = {'status': 'new'}; b.state.save()
    return f'{key}: kept as rejected/{key}-{n}, prompt is back in the queue'


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0]); ap.add_argument('cmd', nargs='?', default='run', choices=['run', 'list', 'status', 'file', 'ocr-check', 'dry-run', 'scan', 'redo'])
    ap.add_argument('args', nargs='*'); ap.add_argument('--sheets', default=DEFAULT_SHEETS); ap.add_argument('--downloads', default=os.path.join(os.path.expanduser('~'), 'Downloads'))
    ap.add_argument('--forms', action='store_true', help='also serve tier D (colour / fin forms): only after every base model is approved'); ap.add_argument('--n', type=int, default=30); ap.add_argument('--ab', action='store_true', help='serve ONLY the A/B/C prompt pilot (tier E, 3 species x 3 arms)')
    a = ap.parse_args(argv); sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    if a.cmd == 'dry-run': sys.exit(0 if dry_run() else 1)
    if a.cmd == 'ocr-check': ocr_check(a.sheets, a.n); return
    if a.cmd == 'list':
        items = build_items(ROOT, a.sheets, a.forms, a.ab); c = counts(items); p = write_missing_md(items, a.sheets)
        for t in 'ABCDE': print(f'tier {t} {TIER_NAME[t]}: {c[t]["total"]} (ready {c[t]["ready"]}, held {c[t]["blocked"]})')
        print(f'{sum(1 for x in items if x["enabled"] and not x["blocked"])} prompts ready to serve now (forms {"on" if a.forms else "off"}). Written: {p}'); return
    if a.cmd in ('status', 'file', 'scan', 'redo'):
        b = Batch(a.sheets, ROOT, forms=a.forms, ab=a.ab)
        if a.cmd == 'file':
            if len(a.args) != 2: sys.exit('usage: sheet_batch.py file <image> <item key>')
            print(b.file_from_inbox(os.path.abspath(a.args[0]), a.args[1])); b.write_status(); return
        if a.cmd == 'scan': p = scan(b); print(open(p, encoding='utf-8').read() + '\nPictures: ' + os.path.dirname(p)); return
        if a.cmd == 'redo':
            for k in a.args: print(redo(b, k))
            b.write_status(); return
        print(open(b.write_status(), encoding='utf-8').read()); return
    require_worktree(); single_instance(a.sheets); b = Batch(a.sheets, ROOT, forms=a.forms, ab=a.ab); b.write_missing = write_missing_md(b.items, a.sheets)
    c = counts(b.items); say('missing models: ' + ', '.join(f'{t} {c[t]["ready"]} ready / {c[t]["blocked"]} held' for t in 'ABCD') + f'.  Window opens; Ctrl+Alt+N = next prompt. Watching {a.downloads}')
    run_gui(b, a.downloads)


if __name__ == '__main__':
    main(sys.argv[1:])
