"""MG5: exit 1 (and list them) if any oscar-*.png still in a folder has no fish in it (fewer than 1500 orange/red pixels; the 'below' view is skipped, it shows little of the fish)."""
import sys, glob
from PIL import Image
import numpy as np

bad = []
for f in glob.glob(sys.argv[1] + '/oscar-*.png'):
    if 'below' in f:
        continue
    a = np.array(Image.open(f).convert('RGB')).astype(int)
    if ((a[..., 0] - a[..., 2]) > 25).sum() < 1500:
        bad.append(f)
if bad:
    print('empty:', bad)
sys.exit(1 if bad else 0)
