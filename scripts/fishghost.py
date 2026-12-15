"""Ghost-fin cleaner for the body card (QA22 / R353, method row 90).

The body card comes from the sheet's finless-flank copy (spec `card_sheet`): ChatGPT repaints the flank where the pectoral was, but it leaves
the fin's thin outer edge behind (a tan leading-edge sliver along the top, the rear rim, a faint outline arc). The 3D pectoral is a separate
mesh, so that remnant shows on the body as a ghost fin next to the real one (peacock gudgeon, Nathan 2026-12-11).

clean(card, sheet, poly, root_x) -> (new card PIL image, ring pixels replaced)
  pasted = where the card differs from the fin sheet (the repainted flank) + the spec's pectoral polygon, closed;
  ring   = 13 px outside the pasted area down to 6 px inside it, left of the fin root (the gill and head are never touched);
  the ring is cloned from clean flank behind the fin: the (dx, dy) shift whose copy best matches the ring's outer context
  (so bars and bands line up). Pixels outside the ring keep their source bytes (scripts/fish-ghost-test.py). Opt-in: the checks here do not
  prove that copied bars line up, so every card cleaned by this needs its own before / after look.
score(card, sheet, poly, root_x) -> mean low-frequency colour change (0-255 RGB) the clean makes in the ring: a detector for the defect
  (fin-coloured remnant in the ring), used by the QA22 sweep (research/screens/QA22/sweep.json)."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

RING_OUT, RING_IN = 13, 6


def _masks(a, b, poly, root_x):
    H, W = a.shape[:2]
    pm = Image.new('L', (W, H), 0); ImageDraw.Draw(pm).polygon([tuple(q) for q in poly], fill=255); pm = np.asarray(pm) > 0
    zone = nd.binary_dilation(pm, iterations=30)
    diff = (np.abs(a - b).max(2) > 30) & zone
    P = nd.binary_closing(nd.binary_dilation(diff, iterations=3) | pm, iterations=4)
    body = nd.binary_erosion(nd.binary_fill_holes(nd.binary_closing(b.max(2) > 40, iterations=3)), iterations=4)   # 4 px inside the silhouette: the dark edge is never read
    deep = nd.binary_erosion(body, iterations=8)   # the ring stops 12 px inside the silhouette: belly-edge remnants stay (a pectoral lying on the belly, no flank to copy)
    T = nd.binary_dilation(P, iterations=RING_OUT) & ~nd.binary_erosion(P, iterations=RING_IN) & body
    T &= np.arange(W)[None, :] < root_x - 2
    T &= deep
    return pm, P, T, body


def _diffuse(b, hole, known):
    """Harmonic fill: every pass each hole pixel takes the mean of its filled 4-neighbours (the same fill fish-build uses for flank holes)."""
    ys, xs = np.nonzero(hole); y0, y1, x0, x1 = max(0, ys.min() - 3), ys.max() + 4, max(0, xs.min() - 3), xs.max() + 4
    w = known[y0:y1, x0:x1].astype(float).copy(); sub = b[y0:y1, x0:x1] * w[..., None]; hs = hole[y0:y1, x0:x1]
    k = np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]], float)
    for _ in range(500):
        num = np.dstack([nd.convolve(sub[..., c] * (w > 0), k, mode='nearest') for c in range(3)]); den = nd.convolve(w, k, mode='nearest')
        upd = hs & (den > 0); sub[upd] = num[upd] / den[upd, None]; w[upd] = 1.0
    out = b.copy(); out[y0:y1, x0:x1] = np.where(hs[..., None], sub, b[y0:y1, x0:x1]); return out


def clean(card, sheet, poly, root_x, min_x=0):
    a = np.asarray(sheet.convert('RGB')).astype(float); b = np.asarray(card.convert('RGB')).astype(float)
    if a.shape != b.shape or not poly: return card, 0
    pm, P, T, body = _masks(a, b, poly, root_x)
    if T.sum() < 100: return card, 0
    ys, xs = np.nonzero(pm); w = int(xs.max() - xs.min())
    low = _diffuse(b, T, body & ~T)       # colour and tone from the ring's own surroundings (follows the belly band, bars)
    # texture (scales, spots) from clean flank behind the fin: the shift whose copy best matches the ring's surroundings; high-pass only
    ctx = nd.binary_dilation(T, iterations=6) & ~T & body
    cy, cx = np.nonzero(T); iy, ix = np.nonzero(ctx)
    keepout = nd.binary_dilation(P, iterations=RING_OUT + 4)
    bsm = np.dstack([nd.gaussian_filter(b[..., k], 2.0) for k in range(3)])
    best, bd = None, 1e18
    for strict in (True, False):   # relaxed pass (no tail-side limit, source ring only needs to be in the body) when the strict one finds nothing
        for dx in range(-int(w * 2.8), -int(w * 1.05), 3):
            for dy in (-3, 0, 3):
                sy, sx = cy + dy, cx + dx; ty_, tx_ = iy + dy, ix + dx
                if sy.min() < 0 or sx.min() < 0 or sy.max() >= b.shape[0] or ty_.min() < 0 or tx_.min() < 0 or ty_.max() >= b.shape[0]: continue
                if strict and (sx.min() < min_x or tx_.min() < min_x): continue
                if body[sy, sx].mean() < 0.9 or body[ty_, tx_].mean() < 0.9 or keepout[sy, sx].any(): continue
                d = np.abs(bsm[ty_, tx_] - bsm[iy, ix]).mean()
                if d < bd: bd, best = d, (dx, dy)
        if best is not None: break
    if best is None: return card, 0   # no clean flank to copy texture from: leave the card alone rather than smear it
    new = low.copy()
    if True:
        dx, dy = best; hp = b - np.dstack([nd.gaussian_filter(b[..., k], 3.0) for k in range(3)])
        new[cy, cx] = low[cy, cx] + hp[cy + dy, cx + dx] * body[cy + dy, cx + dx][:, None]   # no texture from outside the body
        sd_s, sd_c = hp[cy + dy, cx + dx].std(), hp[iy, ix].std()
        if not 0.55 < sd_s / (sd_c + 1e-6) < 1.8: return card, 0   # the copied texture is not the ring's texture (bars, a second fin): leave the card alone
    out = np.where(T[..., None], new, b)   # byte-exact outside the ring (QA22 review R353: a blend skirt here only moved pixels by rounding)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), int(T.sum())


def score(card, sheet, poly, root_x, min_x=0):
    """Mean low-frequency colour change in the ring (0-255): high = a fin-coloured remnant sits there."""
    new, n = clean(card, sheet, poly, root_x, min_x)
    if not n: return 0.0
    a = np.asarray(sheet.convert('RGB')).astype(float); b = np.asarray(card.convert('RGB')).astype(float)
    _, P, T, _ = _masks(a, b, poly, root_x)
    c = np.asarray(new).astype(float)
    lo = lambda x: np.dstack([nd.gaussian_filter(x[..., k], 2.5) for k in range(3)])
    return float(np.linalg.norm(lo(c) - lo(b), axis=2)[T].mean())
