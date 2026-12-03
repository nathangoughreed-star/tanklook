"""BH4: map the prototype curvature pulse onto the EXISTING shader rig (curl arc + tail bend): fit curl and bend per time sample. Prints the fit table and residual.
python -I scripts/bh4-pulse-fit.py"""
import math, sys, importlib.util
import numpy as np
sys.stdout.reconfigure(encoding='utf-8')
spec = importlib.util.spec_from_file_location('proto', 'scripts/bh4-pulse-proto.py')
src = open('scripts/bh4-pulse-proto.py', encoding='utf-8').read().split("out = []; P = out.append")[0]
ns = {}; exec(compile(src, 'proto', 'exec'), ns)
pulse = ns['pulse']
smooth = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
S = np.linspace(0, 1, 41)
def shapes(ck):
    cs = S - 0.5
    return (1 - np.cos(ck * cs)) / ck if abs(ck) > 1e-3 else 0.5 * ck * cs ** 2
B = S ** 1.7 * smooth(0, 0.25, S)
for dphi in (20, 40, 80, 120):
    R = pulse(dphi); kap = R['kap'] * R['sgn']; ds = S[1] - S[0]
    th = -np.cumsum(kap, axis=1) * ds                   # forward tangent rel. head, rad, head -> tail (falls tailward: the head leads)
    resid = []; rows = []
    for i in range(0, len(R['t']), 10):
        # midline in head frame going tail-ward: direction of travel at s is th(s); body trails behind, so points = -integral of (cos, sin)
        seg = -np.stack([np.cos(th[i]), np.sin(th[i])], 1) * ds
        pts = np.vstack([[0, 0], np.cumsum(seg[:-1], axis=0)])
        tm = th[i][20]; c, s_ = math.cos(-tm), math.sin(-tm)
        q = pts - pts[20]; qx = q[:, 0] * c - q[:, 1] * s_; qy = q[:, 0] * s_ + q[:, 1] * c   # root frame: x along the mid tangent; the body trails behind, so x decreases tailward
        z = qy                                            # lateral offset (BL); sign: + = left of travel
        best = None
        for ck in np.linspace(-3.5, 3.5, 141):
            for sg in (1,):
                zc = shapes(ck); b = np.dot(z - zc, B) / np.dot(B, B); e = np.sqrt(np.mean((z - zc - b * B) ** 2))
                if best is None or e < best[0]: best = (e, ck, b)
        e0 = np.sqrt(np.mean(z ** 2)); rows.append((R['t'][i], tm, best[1], best[2], best[0], e0, R['kap'][i].mean() * R['sgn'], (R['kap'][i] * S).sum() / max((R['kap'][i]).sum(), 1e-9)))
    print(f"--- dphi {dphi}: t ms | mid tangent deg | fit curvature | fit tail bend (BL) | rms residual BL (vs rms offset) | mean curvature | pulse centre s")
    for r in rows[::3]:
        if abs(r[3]) > 1e-4 or abs(r[2]) > 1e-3: print(f"  {r[0]*1000:6.0f} {math.degrees(r[1]):6.1f} {r[2]:6.2f} {r[3]:7.3f}  {r[4]:.4f} ({r[5]:.3f})  {r[6]:.2f}  {r[7]:.2f}")
