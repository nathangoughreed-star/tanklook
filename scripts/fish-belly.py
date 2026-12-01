"""Belly texture from a generated ventral (bottom-view) sheet (sucker-mouth fish, method row 85; bristlenose, oto, pleco, ...).
  python -I scripts/fish-belly.py <bottom.webp|png> <spec.json> [--open 14] [--dry]
The ventral view (snout RIGHT, black background, one fish seen from below) is cropped to the fish's length (tail tip .. snout, thin
tentacles stripped by the opening) and to +-0.26 TL either side of the body axis, then written to public/art/fish/<id>-belly.webp.
photofish.ts loads it when the spec says `belly_img`; fish3d bellyPlate paints it in place of the procedural BELLIES painter, so the
sucker mouth, belly colour and midline come from the sheet. Texture frame = the unit frame (1 unit = TL, u 0 tail .. 1 snout), so no warp.
Sets spec `belly_img: true`; rebuild with fish-build.py afterwards (the build stamp covers the new file)."""
import sys, os, json, argparse
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ap = argparse.ArgumentParser(); ap.add_argument('sheet'); ap.add_argument('spec'); ap.add_argument('--open', type=int, default=14); ap.add_argument('--dry', action='store_true')
o = ap.parse_args()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
a = np.asarray(Image.open(o.sheet).convert('RGB')); M = a.max(2) > 14
lab, n = nd.label(M); M = lab == (1 + int(np.argmax(nd.sum(M, lab, range(1, n + 1)))))
r = o.open; yy, xx = np.ogrid[-r:r + 1, -r:r + 1]; B = nd.binary_opening(M, structure=(xx * xx + yy * yy <= r * r))
cols = np.where(B.any(0))[0]; x0, x1 = int(cols[0]), int(cols[-1]); L = x1 - x0 + 1
xm = x0 + int(0.45 * L); rows = np.where(B[:, xm])[0]; yc = int((rows[0] + rows[-1]) / 2)   # axis: the body's centre line at 45 % from the tail
# bleed the body's colours into the black background (the plate is a little wider than the sheet's belly at some stations; black showed as wedges at the flanks)
BD = nd.binary_erosion(nd.binary_closing(M, iterations=3), iterations=3)
idx = nd.distance_transform_edt(~BD, return_distances=False, return_indices=True)
a = a[idx[0], idx[1]]
h = int(0.26 * L); y0, y1 = yc - h, yc + h
crop = np.zeros((2 * h, L, 3), np.uint8)
ya, yb = max(0, y0), min(a.shape[0], y1); crop[ya - y0:yb - y0] = a[ya:yb, x0:x1 + 1]
W = 1280; im = Image.fromarray(crop).resize((W, int(W * 2 * h / L)), Image.LANCZOS)
spec = json.load(open(o.spec)); ID = spec['id']
print(f'{ID}: fish {L} px long, axis y {yc}, texture {im.size}')
if not o.dry:
    im.save(os.path.join(ROOT, 'public', 'art', 'fish', ID + '-belly.webp'), quality=88)
    spec['belly_img'] = True; json.dump(spec, open(o.spec, 'w'), indent=1)
