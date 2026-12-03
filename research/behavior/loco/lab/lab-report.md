# Lab report: old rigid turn vs pulse turn (BH4, prescribed maneuvers, sim sampled at 2 ms)

Real giant danio (CSV, 96 voluntary routine turns): turn 10-90 % duration is inside a pulse of 113 / 150 / 218 ms; peak head rate 292 / 598 / 1080 deg/s; heading change 15 / 39 / 80 deg; peak centroid direction rate about 0.61 x the head rate; max local curvature 2.0 / 2.9 / 4.6 per BL.

Case = heading change (deg, + = yaw increasing) : approach speed (BL/s) : initial heading (deg). `dhead` is the RENDERED head heading change (root yaw minus the head tangent of the drawn midline). Slip = head heading minus the centre's path direction, only while moving over 0.3 BL/s.

| case | variant | head change deg | 10-90 % ms | peak head rate deg/s | peak root rate | peak path-direction rate | max slip deg | peak curvature head / mid / tail (1/BL) | tail excursion BL | speed min..max BL/s | max accel BL/s^2 | max jerk step |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| d-120-v2-h180 | old | -97 | 1364 | 162 | 163 | 195 | 2 | 0.5 / 0.7 / 1.5 | 0.20 | 0.81..2.65 | 30 | 3788 |
| d-120-v2-h180 | pulse | -120 | 74 | 1451 | 1600 | 1091 | 44 | 2.0 / 2.5 / 2.2 | 0.37 | 0.69..2.64 | 51 | 3993 |
| d-40-v2-h0 | old | -40 | 500 | 113 | 114 | 150 | 3 | 0.4 / 0.8 / 1.4 | 0.20 | 0.56..2.48 | 35 | 3943 |
| d-40-v2-h0 | pulse | -40 | 60 | 615 | 878 | 462 | 16 | 1.1 / 1.0 / 1.4 | 0.18 | 0.38..2.56 | 35 | 3788 |
| d40-v0.5-h90 | old | +40 | 278 | 165 | 167 | 229 | 2 | 0.5 / 0.6 / 1.7 | 0.21 | 0.57..3.33 | 38 | 3776 |
| d40-v0.5-h90 | pulse | +40 | 60 | 615 | 878 | 418 | 16 | 1.1 / 1.1 / 1.6 | 0.17 | 0.62..3.33 | 39 | 4436 |
| d40-v2-h0 | old | +39 | 500 | 131 | 132 | 144 | 1 | 0.5 / 0.6 / 1.7 | 0.25 | 0.58..2.54 | 29 | 3464 |
| d40-v2-h0 | pulse | +40 | 60 | 615 | 878 | 428 | 16 | 1.1 / 1.1 / 1.7 | 0.19 | 0.57..2.52 | 29 | 3754 |
| d80-v2-h0 | old | +80 | 982 | 166 | 167 | 299 | 4 | 0.5 / 0.8 / 1.8 | 0.24 | 0.28..2.80 | 34 | 3591 |
| d80-v2-h0 | pulse | +80 | 70 | 1033 | 1304 | 818 | 31 | 1.7 / 1.9 / 1.9 | 0.27 | 0.27..2.79 | 34 | 3678 |