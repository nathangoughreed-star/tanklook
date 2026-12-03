"""BH4 prototype (NOT production): an isolated, parameterised routine-turn CURVATURE PULSE after Howe and Astley 2020 (giant danio), sampled at 2 ms.
python scripts/bh4-pulse-proto.py   -> research/behavior/loco/proto/pulse-report.md + pulse-strip.png, compared with research/behavior/loco/ref/CH1_GiantDanioData.csv
All inputs derive from the CSV (96 voluntary routine turns, 6 fish); the regressions below are fits to THAT data, not species constants.
Model (body lengths, head frame, left = positive):
  kappa(s,t) = K(t) * exp(-(s - p(t))^2 / (2 sigma^2))        a travelling Gaussian bump of curvature
  p(t) = origin + wave_speed * t   (clamped to the tail)       K(t): half-cosine rise to the peak at onset*D, half-cosine fall to zero at D
  theta(s,t) = phi(t) + int_0^s kappa ds'                      midline tangent; phi = HEAD heading, a smoothstep of the total heading change
  centroid direction psi(t) = first-order lag of phi (tau fitted so the peak centroid rate / peak head rate ~ 0.61, the CSV median); centroid speed v0 -> vFinal
The midline is placed so its centroid sits on the integrated centroid path."""
import csv, math, sys
import numpy as np
from PIL import Image, ImageDraw

sys.stdout.reconfigure(encoding='utf-8')
rows = list(csv.reader(open('research/behavior/loco/ref/CH1_GiantDanioData.csv', encoding='utf-8-sig')))
sel = [r for r in rows[1:] if r[6] == 'vol' and r[7] == 'Routine']
g = lambda i: np.array([float(r[i]) for r in sel])
HC, MC, HR, DUR = g(17), g(16), g(26), g(36)
a_hc, b_hc = np.polyfit(MC, HC, 1)          # heading change = a * peak mean curvature + b
a_d, b_d = np.polyfit(HC, DUR, 1)           # pulse duration ms = a * heading change + b
a_hr, b_hr = np.polyfit(HC, HR, 1)          # peak heading rate = a * heading change + b
MED = dict(origin=np.median(g(32)), width=np.median(g(34)), wave=np.median(g(35)), onset=np.median(g(37) / g(36)), v0=np.median(g(40)), v1=np.median(g(43)))
ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))


def pulse(dphi, dt=0.002, tau=0.045, **kw):
    """One routine turn of total heading change dphi (deg). Returns dict of time series."""
    P = dict(MED); P.update(kw)
    D = (a_d * abs(dphi) + b_d) / 1000.0                                  # s
    kbar = (abs(dphi) + -b_hc) / a_hc                                      # peak whole-body mean curvature, 1/BL
    sig = P['width'] / 2.355
    kmax = kbar / (sig * math.sqrt(2 * math.pi))
    rate = a_hr * abs(dphi) + b_hr                                         # peak head rate deg/s
    Th = 1.5 * abs(dphi) / rate                                            # smoothstep duration giving that peak rate
    t = np.arange(-0.10, D + 0.20, dt); n = len(t); s = np.linspace(0, 1, 41); sgn = 1 if dphi >= 0 else -1
    tp = P['onset'] * D
    K = np.where(t < 0, 0, np.where(t < tp, 0.5 - 0.5 * np.cos(np.pi * np.clip(t / tp, 0, 1)), np.where(t < D, 0.5 + 0.5 * np.cos(np.pi * np.clip((t - tp) / (D - tp), 0, 1)), 0))) * kmax
    p = np.minimum(1.0, P['origin'] + P['wave'] * np.maximum(t, 0))
    kap = K[:, None] * np.exp(-(s[None, :] - p[:, None]) ** 2 / (2 * sig ** 2)) * sgn
    th_rel = -np.cumsum(kap, axis=1) * (s[1] - s[0])                      # forward tangent relative to the HEAD, rad: the head leads the turn and the rear trails it (the video: head turned into the new direction while the tail still follows the old one), so it falls tailward. (Sign fixed 2026-12-03: the first version had the tail ahead of the head.)
    phi = np.radians(dphi) * ss((t - 0.15 * D) / Th)                       # head heading, rad (0 = initial direction, + = left)
    psi = np.zeros(n)
    for i in range(1, n): psi[i] = psi[i - 1] + (phi[i] - psi[i - 1]) * (1 - math.exp(-dt / tau))
    v = P['v0'] + (P['v1'] - P['v0']) * ss(t / D)
    C = np.zeros((n, 2))
    for i in range(1, n): C[i] = C[i - 1] + v[i] * dt * np.array([math.cos(psi[i]), math.sin(psi[i])])
    mid = np.zeros((n, len(s), 2))
    for i in range(n):
        ang = phi[i] + th_rel[i]                                           # world tangent along the body, head -> tail; the body trails BEHIND the head so go backwards
        seg = -np.stack([np.cos(ang), np.sin(ang)], 1) * (s[1] - s[0])
        pts = np.vstack([[0, 0], np.cumsum(seg[:-1], axis=0)])
        mid[i] = pts - pts.mean(0) + C[i]
    return dict(t=t, D=D, kmax=kmax, kbar=kbar, kap=kap, phi=np.degrees(phi), psi=np.degrees(psi), C=C, mid=mid, s=s, v=v, Th=Th, sgn=sgn)


def metrics(R, dt=0.002):
    kap = R['kap'] * R['sgn']; s = R['s']; dphi = np.gradient(R['phi'], dt); dpsi = np.gradient(R['psi'], dt)
    on = np.where(R['kap'].max(1) * R['sgn'] > 0.48 * 0 + 1e-3)[0]
    meank = kap.mean(1)
    t = R['t']; thr = 0.48                                                   # the paper's Otsu curvature threshold (1/BL)
    above = np.where(kap.max(1) > thr)[0]
    return dict(pulse_ms=(t[above[-1]] - t[above[0]]) * 1000 if len(above) else 0, kmax=kap.max(), kbar_peak=meank.max(), dphi=R['phi'][-1], hrate=abs(dphi).max(),
                crate=abs(dpsi).max(), slip_peak=abs(R['phi'] - R['psi']).max(), vmax=R['v'].max(), tail_ang=abs(np.degrees(np.cumsum(kap, 1)[:, -1] * (s[1] - s[0]))).max())


out = []; P = out.append
P("# Isolated curvature-pulse prototype vs the Howe and Astley 2020 giant danio data (BH4, not production)\n")
P(f"Reference: 96 voluntary routine turns, 6 fish, fish length 48.6 mm, 500 fps capture. Fits to the CSV (this dataset only): heading change = {a_hc:.1f} x peak mean curvature + ({b_hc:.1f}); pulse duration ms = {a_d:.2f} x dheading + {b_d:.0f}; peak heading rate = {a_hr:.1f} x dheading + {b_hr:.0f} deg/s. Medians used: origin {MED['origin']:.2f} BL, width {MED['width']:.2f} BL, wave speed {MED['wave']:.2f} BL/s, onset {MED['onset']:.2f} of the pulse, speed {MED['v0']:.2f} -> {MED['v1']:.2f} BL/s. Sampling 2 ms (the paper: 2 ms).\n")
P("| heading change | pulse ms (>0.48/BL) | max local curvature | peak mean curvature | peak head rate deg/s | peak centroid rate deg/s (ratio) | peak head-vs-centroid direction gap deg | tail tangent vs head deg |\n|---|---|---|---|---|---|---|---|")
for d in (15, 40, 80, 120):
    R = pulse(d); m = metrics(R)
    P(f"| {d} deg | {m['pulse_ms']:.0f} | {m['kmax']:.2f} | {m['kbar_peak']:.2f} | {m['hrate']:.0f} | {m['crate']:.0f} ({m['crate']/m['hrate']:.2f}) | {m['slip_peak']:.1f} | {m['tail_ang']:.0f} |")
q = lambda i, f: f"{np.percentile(g(i), f):.3g}"
P("\nCSV (96 turns) p10 / median / p90: pulse duration ms " + " / ".join(q(36, f) for f in (10, 50, 90)) + "; max local curvature " + " / ".join(q(31, f) for f in (10, 50, 90)) + "; max mean curvature " + " / ".join(q(16, f) for f in (10, 50, 90)) + "; heading change " + " / ".join(q(17, f) for f in (10, 50, 90)) + "; peak heading rate " + " / ".join(q(26, f) for f in (10, 50, 90)) + "; peak centroid rate / peak heading rate median 0.61; total centroid direction change / heading change median 0.98.\n")
P("Not modelled / limits: no tail beat before or after (steady swimming is a straight body here); one primary pulse only (the paper excludes secondary pulses); the body's mass is uniform for the centroid; with the peak mean curvature taken from the heading-change fit, the Gaussian of the CSV median width gives a max local curvature of about 2.1 at the median turn versus the data's 2.9, so the real pulse is peakier than a Gaussian (a narrow core on a broad skirt; shape not fitted, the raw curvature maps are not in the CSV); the >0.48/BL pulse duration here is about 100 ms at the median turn against the data's 150 ms (the data's duration includes the slow build-up and release); the head-vs-centroid lag tau is tuned to the one ratio above.")
rep = "\n".join(out); open('research/behavior/loco/proto/pulse-report.md', 'w', encoding='utf-8').write(rep); print(rep)
# strip: top view of a 40 deg left turn, one midline every 16 ms, colour = curvature, plus the CENTROID path
R = pulse(40); idx = list(range(0, len(R['t']), 8))[:16]; S = 520.0
allp = R['mid'][idx].reshape(-1, 2); x0, y0 = allp.min(0) - 0.15; x1, y1 = allp.max(0) + 0.15
W = int((x1 - x0) * S / 1) + 20; H = int((y1 - y0) * S) + 40
im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im); d.text((6, 4), "PROTOTYPE routine turn, 40 deg left, top view, midline every 16 ms, colour = curvature (blue 0 -> red 3/BL), black = centroid path", fill='black')
tr = lambda p: ((p[0] - x0) * S + 10, (y1 - p[1]) * S + 20)
d.line([tr(c) for c in R['C']], fill=(0, 0, 0), width=2)
for n, i in enumerate(idx):
    pts = R['mid'][i]; kk = R['kap'][i] * R['sgn']
    for j in range(len(pts) - 1):
        c = float(np.clip(kk[j] / 3, 0, 1)); d.line([tr(pts[j]), tr(pts[j + 1])], fill=(int(40 + 215 * c), int(90 * (1 - c)), int(230 * (1 - c))), width=2)
    d.ellipse([tr(pts[0])[0] - 3, tr(pts[0])[1] - 3, tr(pts[0])[0] + 3, tr(pts[0])[1] + 3], fill='red')
im.save('research/behavior/loco/proto/pulse-strip.png'); print(im.size)
