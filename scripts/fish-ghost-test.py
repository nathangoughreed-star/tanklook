"""QA22 / R353 review: scripts/fishghost.py must leave every pixel outside its ring byte-identical (silhouette, face side, flank), and do its work inside it.
Run: python scripts/fish-ghost-test.py"""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fishghost as G

rng = np.random.default_rng(1)
H, W = 240, 500
yy, xx = np.mgrid[0:H, 0:W]
fish = ((xx - 250) / 230.) ** 2 + ((yy - 120) / 90.) ** 2 < 1
card = np.zeros((H, W, 3)); card[fish] = (np.array([120, 130, 170]) + rng.normal(0, 9, (H, W, 3)))[fish]
card = np.clip(card, 0, 255).astype(np.uint8)
poly, root = [(330, 100), (400, 110), (400, 150), (330, 150)], 400
sheet = card.copy(); sheet[96:150, 330:400] = [200, 190, 90]   # the painted fin
card[96:100, 330:396] = [200, 190, 90]   # the ghost: its top edge, left behind when the rest of the fin was repainted as flank
out, n = G.clean(Image.fromarray(card), Image.fromarray(sheet), poly, root)
out = np.asarray(out)
_, _, ring, _ = G._masks(sheet.astype(float), card.astype(float), poly, root)
moved = (out != card).any(2)
assert n > 0 and n == ring.sum(), 'the ring was not cleaned'
assert not moved[~ring].any(), f'{moved[~ring].sum()} pixels changed outside the ring'
assert not moved[~fish].any(), 'background / silhouette changed'
assert not moved[:, root - 2:].any(), 'the head side of the fin root changed'
before, after = (np.abs(c[96:100, 335:390].astype(int) - [120, 130, 170]).mean() for c in (card, out))
assert after < before / 3, f'the sliver is still there ({before:.0f} -> {after:.0f})'
print(f'ok: {n} ring px cleaned, 0 changed outside; sliver error {before:.0f} -> {after:.0f}')
