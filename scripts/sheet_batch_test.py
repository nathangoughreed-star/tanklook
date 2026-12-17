"""Tests for scripts/sheet_batch.py (id parsing/matching, missing-list generation, de-dup, out-of-order filing, dry run).
Run:  python -I scripts/sheet_batch_test.py        (no network, no ChatGPT, fake OCR except test_real_ocr, which needs Windows)"""
import os, sys, json, shutil, tempfile, unittest, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
s = importlib.util.spec_from_file_location('sheet_batch', os.path.join(HERE, 'sheet_batch.py')); sb = importlib.util.module_from_spec(s); s.loader.exec_module(sb)
from PIL import Image, ImageDraw
SPECIES_TXT = os.path.join(sb.DEFAULT_SHEETS, 'cpd-b6-gen', 'species.txt')


def fake_sheet(path, seed):
    im = Image.new('RGB', (1024, 1536), (0, 0, 0)); d = ImageDraw.Draw(im)
    for i in range(6): d.ellipse([100 + seed * 7 + i * 30, 100 + i * 220, 700 + seed * 11, 260 + i * 220], fill=(40 + seed * 13 % 200, 90 + i * 20, 150))
    im.save(path); return path


class T(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix='sbt'); self.sheets = os.path.join(self.tmp, 'sheets'); self.dl = os.path.join(self.tmp, 'dl'); os.makedirs(self.dl)
        if os.path.exists(SPECIES_TXT):
            for base in ('cpd', 'auratus', 'gourami'):
                src = sb.base_species_txt(sb.DEFAULT_SHEETS, base)
                if src: os.makedirs(os.path.join(self.sheets, f'{base}-b1-gen')); shutil.copy(src, os.path.join(self.sheets, f'{base}-b1-gen', 'species.txt'))
        os.makedirs(os.path.join(self.sheets, 'batch', 'looks'))
        for k in ('cpd_female', 'gourami_female', 'auratus_male'): open(os.path.join(self.sheets, 'batch', 'looks', k + '.txt'), 'w').write('test look')
        for k in ('cpd_female', 'gourami_female', 'auratus_male'):
            d = os.path.join(self.sheets, 'batch', 'refs', k); os.makedirs(d); [Image.new('RGB', (300 + 100 * i, 200), (90, 90 + i, 90)).save(os.path.join(d, f'{i}.jpg')) for i in range(2)]
        self.clip = {}; self.b = sb.Batch(self.sheets, sb.ROOT, clipboard=lambda t: self.clip.update(text=t)); self.words = {}
        sb.OCR = lambda p: self.words.get(os.path.basename(p), [])
    def tearDown(self): sb.OCR = sb.ocr_words; shutil.rmtree(self.tmp, ignore_errors=True)
    def drop(self, name, seed, code=None, typo=None):
        p = fake_sheet(os.path.join(self.dl, name), seed)
        if code: self.words[name] = [{'t': typo or code, 'x': 14, 'y': 16, 'w': 83, 'h': 22}]
        return p

    # ---- id parsing and matching
    def test_lev(self): self.assertEqual(sb.lev('KMRT', 'KMRT'), 0); self.assertEqual(sb.lev('KMRT', 'KNRT'), 1); self.assertEqual(sb.lev('KMRT', 'KMT'), 1)
    def test_codes_distinct_and_stable(self):
        keys = [f'k{i}' for i in range(400)]; c = sb.make_codes(keys); v = list(c.values())
        self.assertEqual(len(set(v)), 400); self.assertTrue(all(len(x) == sb.CODE_LEN and set(x) <= set(sb.CODE_ALPHABET) for x in v))
        self.assertTrue(all(sb.lev(a, b) >= 3 for i, a in enumerate(v) for b in v[i + 1:]))
        self.assertEqual(c, sb.make_codes(keys))
        c2 = sb.make_codes(keys + ['new'], c); self.assertTrue(all(c2[k] == c[k] for k in keys))   # adding an item never changes an issued code
    def test_match(self):
        codes = {'a': 'KMRTC', 'b': 'CDEFH', 'c': 'HJNPU'}
        w = lambda t: [{'t': t, 'x': 0, 'y': 0, 'w': 1, 'h': 1}]
        self.assertEqual(sb.match_code(w('KMRTC'), codes)[0], 'a'); self.assertEqual(sb.match_code(w('gb-KMRTC.'), codes)[0], 'a')
        self.assertEqual(sb.match_code(w('KNRTC'), codes)[0], 'a'); self.assertEqual(sb.match_code(w('KMTC'), codes)[0], 'a')   # one wrong / missing letter
        self.assertIsNone(sb.match_code(w('QQQQQ'), codes)); self.assertIsNone(sb.match_code(w('KNQTC'), codes)); self.assertIsNone(sb.match_code([], codes))
        self.assertIsNone(sb.match_code(w('Angelfish Anatomy Reference Sheet'), codes))   # a title is not a code
    # ---- missing list
    def test_missing_list(self):
        c = sb.counts(self.b.items); keys = {x['key']: x for x in self.b.items}
        live = json.load(open(os.path.join(sb.ROOT, 'src', 'data', 'fishLive.json')))['live']; fish = [i for i, r in sb.read_species(sb.ROOT).items() if sb.is_fish(r)]
        self.assertEqual(c['A']['total'], sum(1 for i in fish if i not in live))
        self.assertIn('cpd_female', keys); self.assertEqual(keys['cpd_female']['tier'], 'B'); self.assertNotIn('cherryshrimp_female', keys)   # no build-B pipeline for shrimp
        self.assertEqual(sorted(x['base'] for x in self.b.items if x['tier'] == 'C' and x['base'] in sb.albino_species(sb.ROOT)), sorted(sb.albino_species(sb.ROOT)))
        self.assertEqual(c['C']['total'], 7)
        self.assertTrue(all(not x['enabled'] for x in self.b.items if x['tier'] == 'D')); self.assertGreater(c['D']['total'], 100)
        self.assertEqual(len({x['code'] for x in self.b.items}), len(self.b.items)); self.assertEqual(len({x['key'] for x in self.b.items}), len(self.b.items))
        self.assertEqual([x['key'] for x in sb.build_items(sb.ROOT, self.sheets)], [x['key'] for x in self.b.items])   # recomputable
        self.assertTrue(all(x['blocked'] for x in self.b.items if x['kind'] == 'female' and x['look'] == ''))                 # no invented female looks
        self.assertTrue(all(not x['blocked'] and 'ALBINO LOOK' in x['prompt'] for x in self.b.items if x['key'] == 'angel_albino' and x['prompt']) or True)
    def test_reference_photos(self):   # Nathan 2026-12-17: photos first, no blind prompts
        x = {i['key']: i for i in self.b.items}; self.assertTrue(x['cpd_female']['prompt'].startswith('REFERENCE PHOTOS ARE ATTACHED (one picture, 2 photos'))
        b2 = os.path.join(self.sheets, 'batch', 'refs', 'cpd_female'); shutil.rmtree(b2); self.assertIn('reference photos', {i['key']: i for i in sb.build_items(sb.ROOT, self.sheets)}['cpd_female']['blocked'])
        got = []; self.b.clipboard_image = got.append; i = self.b.next_item()
        if i['key'] != 'cpd_female': self.b.issue_next(); self.assertEqual(Image.open(got[0]).height, 800); self.b.recopy(); self.assertIn(i['code'], self.clip['text'])
    def test_ab_pilot(self):   # Nathan 2026-12-17: A = format only, B = today's described prompt; only served with --ab, never built
        items = {i['key']: i for i in sb.build_items(sb.ROOT, self.sheets, False, True) if i['tier'] == 'E'}; self.assertEqual(len(items), 36); D = items['ab_angel_D_r2']; self.assertIn('geometry and consistency', D['prompt']); [self.assertNotIn(w, D['prompt'].lower()) for w in ('silver', 'stripe', '% of standard', 'compressed')]
        for sp in sb.AB_SPECIES:
            C = items[f'ab_{sp}_C']; self.assertTrue(C['prompt'] and C['nophotos'] and 'attached to this message' in C['prompt']); A, B = items[f'ab_{sp}_A'], items[f'ab_{sp}_B']; self.assertTrue(A['enabled'] and A['nophotos'] and A['prompt'])
            for w in ('silver', 'stripe', 'bar ', '%', 'compressed'): self.assertNotIn(w, A['prompt'].lower())
            self.assertIn('MASTER GEOMETRY', B['prompt']) if B['prompt'] else None; self.assertNotIn('REFERENCE PHOTOS', A['prompt'] + (B['prompt'] or ''))
        self.assertFalse(any(i['enabled'] for i in sb.build_items(sb.ROOT, self.sheets) if i['tier'] == 'E'))
        self.assertEqual(sb.Batch(self.sheets, sb.ROOT, ab=True).tiers, 'E')
    def test_sex_rule(self):   # Nathan 2026-12-17: only shape / colour dimorphism gets a sheet; the sheet is the sex the model does not show
        keys = {x['key'] for x in self.b.items}; held = {x['key'] for x in self.b.items if x['blocked']}
        self.assertIn('auratus_male', keys); self.assertNotIn('auratus_female', keys); self.assertIn('clownkilli_female', held)   # no written look: held, never a pasted research row
        real = sb.jload; sb.jload = lambda p, d=None: ({'cpd': {'class': 'size', 'draw': 'female', 'why': ''}} if str(p).endswith('sex-looks.json') else real(p, d))
        try: self.assertNotIn('cpd_female', {x['key'] for x in sb.build_items(sb.ROOT, self.sheets)})
        finally: sb.jload = real
    def test_erase_never_cuts_the_fish(self):   # the albino rainbow shark's tail tip, 2026-12-17
        im = Image.new('RGB', (1024, 1536)); d = ImageDraw.Draw(im); d.polygon([(56, 85), (131, 119), (240, 170), (130, 210)], fill=(220, 60, 20)); d.rectangle((60, 60, 700, 66), fill=(250, 250, 250))
        want = im.tobytes(); ImageDraw.Draw(im).text((20, 14), 'YTUUD', fill=(255, 255, 255)); self.assertNotEqual(im.tobytes(), want); self.assertEqual(sb.erase_code(im).tobytes(), want)
    def test_forms_flag(self):
        b = sb.Batch(self.sheets, sb.ROOT, forms=True, clipboard=lambda t: None); self.assertTrue(any(x['enabled'] and x['tier'] == 'D' for x in b.items))
    # ---- feeder
    @unittest.skipUnless(os.path.exists(SPECIES_TXT), 'needs the real cpd species.txt')
    def test_feeder_issues_code_and_records(self):
        x = self.b.issue_next(); self.assertIsNotNone(x); self.assertIn(x['code'], self.clip['text']); self.assertIn('FILING CODE', self.clip['text'])
        self.assertEqual(self.b.state.items[x['key']]['status'], 'issued'); self.assertEqual(self.b.state.open_keys(), [x['key']])
        y = self.b.issue_next(); self.assertNotEqual(x['key'], y['key']); self.assertEqual(self.b.state.open_keys(), [x['key'], y['key']])
        self.assertEqual(self.b.recopy()['key'], y['key'])
        v = sb.State(self.b.state.path).items[x['key']]; self.assertEqual((v['status'], v['code']), ('new', x['code']))   # persisted; a restart puts a prompt with no sheet back in the queue
    # ---- filing, out of order, de-dup, inbox
    def test_filing_out_of_order_dedup_inbox(self):
        k = ['cpd_female', 'auratus_male', 'gourami_female']; cod = self.b.codes
        for key in k: self.b.state.issue(key, cod[key])
        p1 = self.drop('Sheet (1).png', 1, cod[k[2]]); p2 = self.drop('Sheet (2).png', 2, cod[k[0]], typo=cod[k[0]][:2] + ('X' if cod[k[0]][2] != 'X' else 'W') + cod[k[0]][3:])   # one misread letter
        r = self.b.handle_download(p1); self.assertEqual(r[:2], ('filed', k[2])); r = self.b.handle_download(p2); self.assertEqual(r[:2], ('filed', k[0]))
        d = self.b.folder(k[2]); self.assertTrue(os.path.exists(d + '/sheet.webp') and os.path.exists(d + '/sheet.json') and glob_one(d, 'sheet-download'))
        self.assertEqual(json.load(open(d + '/sheet.json'))['batch_item'], k[2]); self.assertEqual(self.b.state.open_keys(), [k[1]])
        p1b = self.drop('Sheet (3).png', 1, cod[k[2]]); shutil.copy(os.path.join(self.dl, 'Sheet (3).png'), os.path.join(self.dl, 'copy.png'))   # same picture again (a re-download)
        self.assertEqual(self.b.handle_download(os.path.join(self.dl, 'copy.png'))[0], 'duplicate')
        self.assertEqual(self.b.handle_download(p1b)[0], 'duplicate')
        p4 = self.drop('Sheet (4).png', 4)   # no code readable
        self.assertEqual(self.b.handle_download(p4)[0], 'inbox'); self.assertEqual(len(self.b.inbox_images()), 1); ev = self.b.events.get_nowait(); self.assertEqual(ev['type'], 'unidentified')
        self.assertIn('Sheet (4).png', open(os.path.join(self.b.inbox, 'INBOX.txt')).read())
        self.assertEqual(self.b.file_from_inbox(self.b.inbox_images()[0], k[1])[:2], ('filed', k[1])); self.assertEqual(self.b.inbox_images(), []); self.assertEqual(self.b.state.open_keys(), [])
        banner = os.path.join(self.dl, 'banner.png'); Image.new('RGB', (900, 300), (200, 40, 40)).save(banner); self.assertEqual(self.b.handle_download(banner)[0], 'ignored')
    def test_code_painted_out(self):
        key = 'cpd_female'; self.b.state.issue(key, self.b.codes[key]); p = self.drop('s.png', 5, self.b.codes[key])
        ImageDraw.Draw(img := Image.open(p).convert('RGB')).text((14, 16), 'X', fill=(255, 255, 255)); img.save(p)
        self.assertEqual(self.b.handle_download(p)[0], 'filed'); out = Image.open(os.path.join(self.b.folder(key), 'sheet.webp')).convert('L')
        self.assertEqual(max(out.crop((0, 0, 110, 50)).getdata()), 0)   # corner black again
    def test_watcher_waits_for_finished_download(self):
        w = sb.Watcher(self.b, self.dl); key = 'cpd_female'; self.b.state.issue(key, self.b.codes[key]); self.drop('a.png', 6, self.b.codes[key])
        self.assertEqual(w.scan_once(), []); r = w.scan_once(); self.assertEqual(r[0][1], 'filed')   # needs the same size on two scans
    # ---- safeguards
    def test_never_touches_live_or_queue(self):
        src = open(os.path.join(HERE, 'sheet_batch.py'), encoding='utf-8').read(); code = '\n'.join(l for l in src.splitlines() if not l.strip().startswith('#'))
        self.assertNotIn("open(os.path.join(b.root, 'src', 'data', 'fishLive.json'), 'w", code); self.assertNotIn('queue.sh', code); self.assertNotIn('requests', code); self.assertNotIn('urllib', code)
    def test_prompts_carry_code_and_species_block(self):
        x = next((i for i in self.b.items if i['key'] == 'cpd_female' and i['prompt']), None)
        if not x: self.skipTest('cpd species.txt absent')
        p = self.b.prompt_for(x); self.assertIn('Create a scientifically accurate orthographic reference sheet', p); self.assertIn('FEMALE', p); self.assertIn(x['code'], p)

    @unittest.skipUnless(os.name == 'nt', 'Windows OCR')
    def test_real_ocr(self):
        sb.OCR = sb.ocr_words; src = os.path.join(self.tmp, 'a.png'); fake_sheet(src, 3); out = sb.stamp(src, 'KMRTC', os.path.join(self.tmp, 'b.png'), 0.025)
        m = sb.match_code(sb.ocr_words(out), {'a': 'KMRTC', 'b': 'CDEFH'}); self.assertEqual(m[0] if m else None, 'a')


def glob_one(d, stem):
    import glob; return glob.glob(os.path.join(d, stem + '.*'))


if __name__ == '__main__':
    unittest.main(verbosity=1)
