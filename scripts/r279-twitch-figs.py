"""R279 stage 1b figures. python -I scripts/r279-twitch-figs.py <liveDir (frames+telemetry per label)> <seriesDir> <outDir>
 1) filmstrip: a real-render cut-short pulse in the live tank, flag-free D (top) vs ?pulsecalm (bottom), 20 ms per frame, fish centred (different random streams in the browser: same scene and flags, not the same fish);
 2) GIF of the same events (5x slow motion); 3) PAIRED plot from the 10-seed headless sim (bit-identical positions): tail-tip offset, bend angle and drawn yaw at one cut for D vs D+pulsecalm."""
import json, sys, os, numpy as np
from PIL import Image, ImageDraw
LIVE, SER, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True); DSF = 2
FISH = {'e1': 4, 'e2': 3}
def rep(label, ev):
    d = f'{LIVE}/{label}-{ev}'; return json.load(open(d + '/replay.json')), d
def crop(label, ev, k, R=170, S=1.0, Rv=0.72):
    r, d = rep(label, ev); j = FISH[ev]; f = k + r['cut']   # the recorded window starts r['cut'] frames before the cut
    r0 = rep(label, ev)[0]['pos']; cx, cy = [v * r['dsf'] for v in r['pos'][r['cut']][j]]
    im = Image.open(f'{d}/{f:04d}.jpg'); c = im.crop((int(cx - R), int(cy - R * Rv), int(cx + R), int(cy + R * Rv))).resize((int(2 * R * S), int(2 * R * Rv * S)), Image.LANCZOS)
    return c
def strip(label, ev, ks, note):
    tiles = [crop(label, ev, k) for k in ks]
    for c, k in zip(tiles, ks):
        d = ImageDraw.Draw(c); d.rectangle((0, 0, c.width, 14), fill=(0, 0, 0)); d.text((3, 1), f'{k * 1000 / 60:+.0f} ms', fill=(255, 255, 255))
    W = sum(x.width for x in tiles) + 3 * (len(tiles) - 1); out = Image.new('RGB', (W, tiles[0].height + 16), (255, 255, 255)); x = 0
    for c in tiles: out.paste(c, (x, 16)); x += c.width + 3
    ImageDraw.Draw(out).text((3, 2), note, fill=(0, 0, 0)); return out
rows = []
for ev in ['e1', 'e2']:
    if os.path.exists(f'{LIVE}/D-{ev}/replay.json') and os.path.exists(f'{LIVE}/Dcalm-{ev}/replay.json'):
        ks = [-2, -1, 0, 1, 2, 3, 4, 6, 8]
        rows += [strip('D', ev, ks, f'{ev}: D as live (flag-free): a pulse is cut short at 0 ms (real render of the recorded sim poses, 60 Hz)'), strip('Dcalm', ev, ks, f'{ev}: the same frames with ?pulsecalm (identical sim: positions and headings bit-identical)')]
if rows:
    W = max(r.width for r in rows); o = Image.new('RGB', (W, sum(r.height for r in rows) + 6 * len(rows)), (255, 255, 255)); y = 0
    for r in rows: o.paste(r, (0, y)); y += r.height + 6
    o.save(f'{OUT}/r279-1b-live-filmstrip.png'); print('filmstrip', o.size)
for ev in ['e1', 'e2']:
    if os.path.exists(f'{LIVE}/D-{ev}/replay.json') and os.path.exists(f'{LIVE}/Dcalm-{ev}/replay.json'):
        seq = []
        for k in range(-4, 13):
            a = crop('D', ev, k, 150, 1.6); b = crop('Dcalm', ev, k, 150, 1.6); c = Image.new('RGB', (a.width * 2 + 4, a.height + 14), (255, 255, 255)); c.paste(a, (0, 14)); c.paste(b, (a.width + 4, 14)); dd = ImageDraw.Draw(c)
            dd.text((3, 1), f'D as live (flag-free)   t = {k * 1000 / 60:+.0f} ms (5x slow)', fill=(0, 0, 0)); dd.text((a.width + 7, 1), 'D + ?pulsecalm (same sim)', fill=(0, 0, 0)); seq.append(c)
        seq[0].save(f'{OUT}/r279-1b-live-cut-{ev}.gif', save_all=True, append_images=seq[1:], duration=83, loop=0); print('gif', ev, len(seq))
# paired headless plot
S = json.load(open(f'{SER}/D-s1.json')); C = json.load(open(f'{SER}/Dcalm-s1.json'))
ev = [c for c in S['cancels'] if c['A'] > 0.9 and c['k'] > 600][:1]
if ev:
    c = ev[0]; k0, k1 = c['k'] - 12, c['k'] + 30; F, G = S['fish'][c['i']], C['fish'][c['i']]; t = (np.arange(k0, k1) - c['k']) * 1000 / 60
    panels = [('tail tip lateral offset (BL), with the tail beat', 'tip'), ('static bend angle head-to-tail (deg)', 'B'), ('drawn root yaw (deg)', 'yaw'), ('tail-beat strength (calm)', 'calm')]
    Wp, Hp = 760, 190; img = Image.new('RGB', (Wp, Hp * 4 + 30), (255, 255, 255)); d = ImageDraw.Draw(img); d.text((6, 4), f'R279 1b, seed 1 fish {c["i"]}: ONE cut-short pulse, identical sim (positions bit-identical), drawn pose only.  red = D as live, blue = D + ?pulsecalm.  t = 0 is the cut.', fill=(0, 0, 0))
    for pi, (name, key) in enumerate(panels):
        a = np.array(F[key][k0:k1], float); b = np.array(G[key][k0:k1], float)
        if key == 'yaw': a = np.unwrap(np.radians(a)) * 180 / np.pi; b = np.unwrap(np.radians(b)) * 180 / np.pi
        lo, hi = min(a.min(), b.min()), max(a.max(), b.max()); pad = (hi - lo) * 0.1 + 1e-6; lo -= pad; hi += pad; y0 = 30 + pi * Hp; x0, x1, ya, yb = 50, Wp - 10, y0 + 22, y0 + Hp - 18
        d.text((x0, y0 + 6), name, fill=(0, 0, 0)); d.rectangle((x0, ya, x1, yb), outline=(180, 180, 180))
        X = lambda i: x0 + (x1 - x0) * i / (len(t) - 1); Y = lambda v: yb - (yb - ya) * (v - lo) / (hi - lo)
        d.line([(X(len(t) * 12 // (k1 - k0)), ya), (X(len(t) * 12 // (k1 - k0)), yb)], fill=(150, 150, 150))
        d.line([(X(i), Y(v)) for i, v in enumerate(a)], fill=(210, 40, 40), width=2); d.line([(X(i), Y(v)) for i, v in enumerate(b)], fill=(40, 70, 210), width=2)
        d.text((4, ya - 2), f'{hi:.2f}', fill=(90, 90, 90)); d.text((4, yb - 10), f'{lo:.2f}', fill=(90, 90, 90))
    img.save(f'{OUT}/r279-1b-paired-cut.png'); print('paired plot ok')
