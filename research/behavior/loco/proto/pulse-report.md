# Isolated curvature-pulse prototype vs the Howe and Astley 2020 giant danio data (BH4, not production)

Reference: 96 voluntary routine turns, 6 fish, fish length 48.6 mm, 500 fps capture. Fits to the CSV (this dataset only): heading change = 47.5 x peak mean curvature + (-16.6); pulse duration ms = 0.62 x dheading + 132; peak heading rate = 10.8 x dheading + 180 deg/s. Medians used: origin 0.49 BL, width 0.54 BL, wave speed 2.52 BL/s, onset 0.38 of the pulse, speed 2.05 -> 2.81 BL/s. Sampling 2 ms (the paper: 2 ms).

| heading change | pulse ms (>0.48/BL) | max local curvature | peak mean curvature | peak head rate deg/s | peak centroid rate deg/s (ratio) | peak head-vs-centroid direction gap deg | tail tangent vs head deg |
|---|---|---|---|---|---|---|---|
| 15 deg | 76 | 1.15 | 0.62 | 341 | 189 (0.55) | 8.3 | 36 |
| 40 deg | 104 | 2.07 | 1.10 | 610 | 411 (0.67) | 18.1 | 64 |
| 80 deg | 136 | 3.53 | 1.85 | 1040 | 748 (0.72) | 32.9 | 109 |
| 120 deg | 164 | 4.99 | 2.58 | 1471 | 1082 (0.74) | 47.6 | 151 |

CSV (96 turns) p10 / median / p90: pulse duration ms 113 / 150 / 218; max local curvature 1.98 / 2.92 / 4.6; max mean curvature 0.727 / 1.18 / 1.85; heading change 15.1 / 39.2 / 80.2; peak heading rate 292 / 598 / 1.08e+03; peak centroid rate / peak heading rate median 0.61; total centroid direction change / heading change median 0.98.

Not modelled / limits: no tail beat before or after (steady swimming is a straight body here); one primary pulse only (the paper excludes secondary pulses); the body's mass is uniform for the centroid; with the peak mean curvature taken from the heading-change fit, the Gaussian of the CSV median width gives a max local curvature of about 2.1 at the median turn versus the data's 2.9, so the real pulse is peakier than a Gaussian (a narrow core on a broad skirt; shape not fitted, the raw curvature maps are not in the CSV); the >0.48/BL pulse duration here is about 100 ms at the median turn against the data's 150 ms (the data's duration includes the slow build-up and release); the head-vs-centroid lag tau is tuned to the one ratio above.