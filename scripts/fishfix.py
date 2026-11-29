"""Sheet touch-ups before a build-B fish is built (spec `sheet_fix`, method row 66).
`sheet_fix: [[x0, y0, x1, y1], ...]` (sheet px, in all panels at once): inside each box, every thin pale stroke (a painted barbel, whisker, hair) is
replaced by the surrounding pixels, so the side image, the top and front projections and the card all lose it; the body and the black background stay.
A stroke = a pixel more than `thr` brighter than the box's local median (9 px window), dilated 3 px; the hole is filled by repeated neighbour means.
Use it where ChatGPT draws something the 3D model draws itself or should not have (danio barbels painted on the lips)."""
import numpy as np
from scipy import ndimage as nd


def sheet_fix(img, boxes, thr=18):
    """img: PIL RGB image. -> (new PIL image, pixels replaced)."""
    from PIL import Image
    a = np.asarray(img).astype(float); g = a.mean(2); med = nd.median_filter(g, size=9)
    hole = np.zeros(g.shape, bool)
    for x0, y0, x1, y1 in boxes:
        sel = np.zeros(g.shape, bool); sel[y0:y1, x0:x1] = True
        hole |= sel & (g - med > thr)
    hole = nd.binary_dilation(hole, iterations=3)
    if not hole.any(): return img, 0
    known = (~hole).astype(float); cur = a * known[..., None]; k = np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]], float); w = known.copy()
    ys, xs = np.nonzero(hole); y0, y1, x0, x1 = max(0, ys.min() - 3), ys.max() + 4, max(0, xs.min() - 3), xs.max() + 4
    sub, ws, hs = cur[y0:y1, x0:x1].copy(), w[y0:y1, x0:x1].copy(), hole[y0:y1, x0:x1]
    for _ in range(300):
        num = np.dstack([nd.convolve(sub[..., c] * ws, k, mode='nearest') for c in range(3)]); den = nd.convolve(ws, k, mode='nearest')
        upd = hs & (den > 0); sub[upd] = num[upd] / den[upd, None]; ws[upd] = 1.0
    a[y0:y1, x0:x1] = np.where(hs[..., None], sub, a[y0:y1, x0:x1])
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), int(hole.sum())
