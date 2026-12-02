# Locomotion telemetry: research/behavior/loco/now-danio.json
fish length 50 mm, 6000 rows over 120 s at 0.02 s, ONE fish in the bare tank.

## Speed
horizontal speed BL/s: median 0.72, p95 2.69, max 3.99; share of time under 0.3 BL/s 33.9%, under 1 BL/s 57.1%

## Heading vs velocity (slip), frames moving > 0.3 BL/s
|slip| deg: median 0.3, p95 2.3, max 10; share > 10 deg 0.0%, > 20 deg 0.0%; sideways speed |v sin(slip)| p95 0.06 BL/s
- speed 0.3-1 BL/s: 1390 frames, |slip| median 0.3, p95 2.5 deg
- speed 1-2 BL/s: 1596 frames, |slip| median 0.3, p95 2.4 deg
- speed 2-4 BL/s: 979 frames, |slip| median 0.3, p95 2.2 deg

## Yaw rate and angular acceleration (root)
|yaw rate| deg/s: median 9, p95 104, max 175; |angular accel| deg/s^2: p95 764, max 2196
- speed 0-0.3 BL/s (33.9% of time): |yaw rate| median 3, p95 47, max 111 deg/s; turn radius at p95 rate = 0.09 BL
- speed 0.3-1 BL/s (23.2% of time): |yaw rate| median 12, p95 98, max 172 deg/s; turn radius at p95 rate = 0.37 BL
- speed 1-2 BL/s (26.6% of time): |yaw rate| median 19, p95 103, max 166 deg/s; turn radius at p95 rate = 0.82 BL
- speed 2-4 BL/s (16.3% of time): |yaw rate| median 20, p95 148, max 175 deg/s; turn radius at p95 rate = 0.99 BL

Pivot-like frames (speed < 1 BL/s and |yaw rate| > 50 deg/s): 315 (5.25% of time)

## Rendered head vs root yaw (bodyFlex mirror of the shader; sign convention: head yaw = root yaw - tangent of the head offset)
head tangent angle vs body axis: RMS 0.33 deg, p95 0.75, max 1.0; head-yaw RATE RMS 42 deg/s vs root 41 deg/s

## Curvature of the rendered midline (1/BL, mean over the segment)
- head (s .10-.30): RMS 0.20, p95 |k| 0.45, max 0.58; mean (static bend) -0.084
- mid (.40-.60): RMS 0.27, p95 |k| 0.55, max 0.95; mean (static bend) -0.054
- tail (.70-.90): RMS 0.63, p95 |k| 1.24, max 1.88; mean (static bend) -0.037
  - head (s .10-.30): corr with yaw rate -0.68
  - mid (.40-.60): corr with yaw rate -0.31
  - tail (.70-.90): corr with yaw rate -0.06
- curvature lag head (s .10-.30) -> mid (.40-.60): -40 ms (corr 0.42); implied propagation -7.5 BL/s
- curvature lag mid (.40-.60) -> tail (.70-.90): -500 ms (corr 0.85); implied propagation -0.6 BL/s

## Tail beat
dominant tail frequency 2.77 Hz; tail tip excursion peak 0.300 BL, p95 0.167 BL; corr(|tail amplitude| in 1 s windows, speed) +0.30

## Walls / displacement
frames within 0.5 BL of a side glass: 0.0%; linear accel BL/s^2 p95 12.7 (near wall 0.0, elsewhere 12.7), max 28; largest single-step jump 0.082 BL (0.02 s), steps over 0.25 BL: 0

## Turn events (heading change > 30 deg inside 0.6 s): 18 in 120 s

| t s | dyaw deg | dur s | speed in -> min BL/s | peak yaw rate deg/s | max abs slip | tail excursion BL (peak curvature head/mid/tail 1/BL) | head yaw rate leads root by ms |
|---|---|---|---|---|---|---|---|
| 0.0 | -68 | 1.1 | 0.39 -> 0.19 | 171 | 4 | 0.29 (0.6/0.7/1.7) | +0 |
| 4.0 | -31 | 0.6 | 2.19 -> 1.15 | 163 | 3 | 0.19 (0.3/0.8/1.4) | +0 |
| 5.1 | +189 | 3.0 | 2.09 -> 0.23 | 163 | 6 | 0.28 (0.6/0.9/1.9) | +0 |
| 8.1 | +49 | 0.8 | 0.41 -> 0.41 | 175 | 4 | 0.15 (0.4/0.6/1.7) | +0 |
| 14.5 | +58 | 1.2 | 2.85 -> 0.03 | 142 | 10 | 0.26 (0.5/0.8/1.7) | +0 |
| 46.9 | +73 | 1.3 | 0.03 -> 0.01 | 145 | 5 | 0.20 (0.4/0.6/1.5) | +0 |
| 48.2 | +114 | 1.7 | 0.54 -> 0.23 | 172 | 4 | 0.25 (0.5/0.8/1.6) | +0 |
| 56.2 | +157 | 2.4 | 0.98 -> 0.73 | 175 | 4 | 0.26 (0.5/0.9/1.5) | +0 |
| 62.6 | +187 | 3.0 | 2.90 -> 0.36 | 150 | 4 | 0.27 (0.5/0.8/1.7) | +0 |
| 67.8 | +169 | 2.7 | 1.17 -> 0.86 | 164 | 4 | 0.27 (0.5/0.9/1.7) | +0 |
| 79.5 | +117 | 2.1 | 0.58 -> 0.49 | 70 | 1 | 0.19 (0.4/0.6/1.2) | +0 |
| 86.2 | +193 | 2.9 | 1.25 -> 0.59 | 160 | 4 | 0.29 (0.6/0.9/1.7) | +0 |
| 91.3 | +173 | 2.8 | 1.21 -> 0.66 | 169 | 3 | 0.28 (0.6/0.8/1.6) | +0 |
| 103.2 | +46 | 1.0 | 1.93 -> 0.59 | 120 | 3 | 0.23 (0.4/0.8/1.5) | +0 |
| 104.3 | +38 | 0.7 | 0.93 -> 0.69 | 112 | 3 | 0.22 (0.5/0.8/1.6) | +0 |
| 106.0 | +113 | 1.9 | 0.82 -> 0.36 | 165 | 5 | 0.30 (0.6/0.9/1.7) | +0 |
| 112.3 | +39 | 0.8 | 2.39 -> 1.04 | 112 | 3 | 0.22 (0.4/0.8/1.4) | +0 |
| 114.2 | +105 | 1.8 | 2.26 -> 0.19 | 159 | 4 | 0.28 (0.6/1.0/1.7) | +0 |