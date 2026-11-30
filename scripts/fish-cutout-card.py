#!/usr/bin/env python3
"""Photo cutout -> card image for the 3D test (fish-painter experiment).
  python -I scripts/fish-cutout-card.py full_res_photo.png anatomy.json out_card.png [--aspect 0.369]
The anatomy JSON was measured on a copy of the photo resized to anatomy.source.px; this scales the landmarks to the full-res photo,
levels the fish by the measured rotation, and lays it on a 1024-wide card: snout at the right edge, TL = card width, axis on the middle line.
Alpha = brightness above a low threshold (black background photos only; for busy backgrounds run rembg first and pass its RGBA cutout)."""
import json, sys
import numpy as np
from PIL import Image

def desat(a, f):   # --sat f: the app's lighting boosts fish saturation ~1.35x, so orange reads red; pre-desaturate the photo by f (0.72 for the flame angel)
    a = a.astype(float); l = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2])[..., None]
    return np.clip(l + (a - l) * f, 0, 255).astype(np.uint8)
def tone_inv(a, pop=0.15, it=40):   # --tone-inv: the card that RENDERS as the sheet. Inverts the shader's whole colour chain (lighting.ts fish-card boost, then ACES blend of AQ_TONE) per pixel by damped fixed point,
    # not just the boost: ACES pulls saturated orange toward red (CPD fins hue 16 -> 12 deg, b6 2026-11-24). Opt-in (spec fin_tone); light assumed neutral
    M1 = np.array([[0.59719, 0.35458, 0.04823], [0.07600, 0.90834, 0.01566], [0.02840, 0.13383, 0.83777]]); M2 = np.array([[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]])
    W = np.array([0.2126, 0.7152, 0.0722]); lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    sr = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 0) ** (1 / 2.4) - 0.055)
    def F(c):
        L = lin(c); y = (L @ W)[..., None]; o = np.maximum(y + (L - y) * (1.35 + 0.35 * pop), 0) * (1 + 0.2 * pop)
        t = (o / 0.6 * 0.877) @ M1.T; t = (t * (t + 0.0245786) - 0.000090537) / (t * (0.983729 * t + 0.4329510) + 0.238081); t = np.clip(t @ M2.T, 0, 1)
        w = (0.35 + 0.65 * np.clip((o @ W)[..., None] / 0.18, 0, 1)); return sr(w * t + (1 - w) * np.minimum(o, 1))
    t = a.astype(float) / 255; c = t.copy()
    for _ in range(it): c = np.clip(c + 0.8 * (t - F(c)), 0, 1)
    return np.clip(np.round(c * 255), 0, 255).astype(np.uint8)
pos = [a for i, a in enumerate(sys.argv[1:]) if not a.startswith('--') and not (i > 0 and sys.argv[i].startswith('--'))]
opt = {a: sys.argv[i + 2] for i, a in enumerate(sys.argv[1:-1]) if a.startswith('--')}
src, js, out = pos
asp = float(opt.get('--aspect', 0.369))
J = json.load(open(js)); im = Image.open(src).convert('RGB')
for e in [v for k, v in opt.items() if k == '--erase']:   # x0,y0,x1,y1 in source-photo px: blacked out before the cutout (a fin the 3D model draws itself)
    x0, y0, x1, y1 = map(int, e.split(',')); im.paste((0, 0, 0), (x0, y0, x1, y1))
a = a0 = np.asarray(im)   # a0: the sheet's own colours, for the alpha below. Alpha from the desaturated colours made dark saturated parts
# see-through as sat went down (royal gramma at sat 0.72: a hole in the dorsal eyespot; method row 58), so sat changes colour only
def desat_lin(a, f):   # --sat-lin: the same mix in LINEAR light, the exact inverse of the shader's boost (lighting.ts mixes about luminance in linear light, 1.35x):
    # the sRGB mix leaves a saturated orange's green to collapse in the shader, so ember / CPD fins rendered red (b6, 2026-11-24); f = 1/1.35 = 0.74 gives the sheet back
    c = a.astype(float) / 255; c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4); y = (c @ np.array([0.2126, 0.7152, 0.0722]))[..., None]
    c = np.clip(y + (c - y) * f, 0, 1); c = np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    return np.clip(np.round(c * 255), 0, 255).astype(np.uint8)
if '--tone-inv' in opt: a = tone_inv(a)
elif '--sat' in opt: a = (desat_lin if '--sat-lin' in sys.argv else desat)(a, float(opt['--sat']))
k = im.width / J['source']['px'][0]
sx, sy = [v * k for v in J['anatomy']['landmarks']['snoutPxOriginal']]
TL = J['anatomy']['tlPx'] * k
ALO, AW = float(opt.get('--alo', 12)), float(opt.get('--aw', 40))   # alpha ramp: dark fins (oscar, max channel ~45) came out half transparent and blue against the tank at 12/40: use --alo 4 --aw 14
al = np.clip((a0.max(2).astype(float) - ALO) / AW, 0, 1)
if '--solid' in opt:   # --solid T (method row 45): the background is near-black (< T) pixels connected to the image edge, plus enclosed black
    # pockets within --solid-near px of it (a gap under an overhanging fin tip, closed off by the thin fin edge: 3-6.4 px on the ram and
    # discus sheets) or over --solid-pocket px (an erased fin). Deeper pockets (pupils, dark marks: 30-43 px in) and everything else is
    # fish, fully opaque; the brightness ramp still sets the outer 3 px. Brightness alone made black fin parts, pupils and dark spots
    # part see-through (ram: ragged black spines)
    from scipy import ndimage as nd
    T, POCKET, NEAR = float(opt['--solid']), int(opt.get('--solid-pocket', 2000)), float(opt.get('--solid-near', 15))
    lab, n = nd.label(a0.max(2) < T)
    if n:
        cnt = np.bincount(lab.ravel()); edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])
        bgid = np.zeros(n + 1, bool); bgid[edge] = True; bgid[cnt > POCKET] = True; bgid[0] = False
        d = nd.distance_transform_edt(~bgid[lab])   # distance to the outside background
        near = nd.minimum(d, lab, index=np.arange(n + 1))
        bgid |= np.asarray(near) < NEAR; bgid[0] = False
        fish = ~bgid[lab]
    else: fish = np.ones(a.shape[:2], bool)
    IN = int(opt.get('--solid-in', 3))   # keep the brightness ramp on a 3 px rim: at 1 px the near-black antialiased fin edges turned into black flecks (ram tail close-up)
    al = np.maximum(al, nd.binary_erosion(fish, iterations=IN).astype(float))
if True:   # colour bleed (ocellaris b7, Nathan 2026-11-26: every fin edge a ragged grey halo): the sheet's anti-aliased edge pixels are the fin
    # colour mixed with the black background, and the brightness ramp keeps them at partial alpha, so a white fringe drew as a grey line. Every pixel
    # that is not fully opaque takes the colour of its nearest opaque pixel (alpha untouched), so edges carry the fin's own colour.
    from scipy import ndimage as nd_b
    _soft = al < 0.98
    if _soft.any() and (~_soft).any():
        _ii = nd_b.distance_transform_edt(_soft, return_distances=False, return_indices=True)
        a = np.where(_soft[..., None], a[_ii[0], _ii[1]], a)
_rot = lambda i: i.rotate(J['method']['rotationDeg'], resample=Image.BICUBIC, center=(sx, sy))
rgb_i, al_i = _rot(Image.fromarray(a, 'RGB')), _rot(Image.fromarray((al * 255).astype(np.uint8), 'L'))   # colour and coverage resized apart: an RGBA resize premultiplies and zeroes the colour under alpha 0, which the bleed (above) put there on purpose
s = 1022 / TL; H = round(1024 * asp)
card = Image.new('RGBA', (1024, H), (0, 0, 0, 0))
big = Image.merge('RGBA', (*rgb_i.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS).split(), al_i.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)))
card.paste(big, (round(1022 - sx * s), round(H / 2 - sy * s)))   # no mask: a masked paste blended RGBA with the empty card, darkening every partly transparent edge pixel (rgb x alpha, alpha squared): the grey fin halo (ocellaris b7, 2026-11-26)
if '--clip-head' in opt:   # --clip-head 30: head stations (0..30 % SL) have no free fins, so card pixels outside the measured body outline there are slivers the lofted body doesn't cover: remove them
    c = float(opt['--clip-head']); d = J['anatomy']['depthProfile']; SLc = 1022 / J['anatomy']['tlOverSl']
    c_a = np.asarray(card).copy()
    for x in range(1024):
        sp = (1022 - x) / SLc * 100
        if 0 <= sp <= c:
            t = np.interp(sp, d['stations'], d['top']) / 100 * SLc; b = np.interp(sp, d['stations'], d['bottom']) / 100 * SLc
            ys = np.arange(H); c_a[(ys < H / 2 - t - 2) | (ys > H / 2 + b + 2), x, 3] = 0
    card = Image.fromarray(c_a, 'RGBA')
if '--membrane' in opt:   # --membrane CORE,EDGE,FEATHER (method row 61, Nathan 2026-11-24: "complete lack of transparency in fins"):
    # the median fins (everything outside the measured body outline, the whole tail behind the stalk) get the paired fins' membrane
    # (textures.ts MEMBRANE): opacity x CORE well inside the fin, easing to x EDGE at its outer edge over FEATHER x SL. The body stays solid.
    from scipy import ndimage as nd
    core, edge, fea = map(float, opt['--membrane'].split(','))
    d = J['anatomy']['depthProfile']; SLc = 1022 / J['anatomy']['tlOverSl']; c_a = np.asarray(card).copy(); al = c_a[..., 3].astype(float) / 255
    body = np.zeros(al.shape, bool); ys = np.arange(H)
    for x in range(1024):
        sp = (1022 - x) / SLc * 100
        if 0 <= sp <= 100:
            t = np.interp(sp, d['stations'], d['top']) / 100 * SLc; b = np.interp(sp, d['stations'], d['bottom']) / 100 * SLc
            body[:, x] = (ys >= H / 2 - t - 1) & (ys <= H / 2 + b + 1)
    body = nd.binary_dilation(body & (al > 0.5), iterations=3)   # a 3 px solid rim: the fin root never shows a seam
    dist = nd.distance_transform_edt(al > 0.5)   # px to the fish's outer edge
    f = np.clip(dist / max(1.0, fea * SLc), 0, 1); f = f * f * (3 - 2 * f)
    g = np.clip(nd.distance_transform_edt(~body) / max(1.0, 0.06 * SLc), 0, 1); g = g * g * (3 - 2 * g)   # fade in over 6 % SL from the body:
    k = 1 - g * (1 - (edge + (core - edge) * f))   # a hard switch drew a seam across the betta's tail base and the barb's dorsal root
    c_a[..., 3] = np.round(al * k * 255).astype(np.uint8); card = Image.fromarray(c_a, 'RGBA')
card.save(out); print(card.size)
