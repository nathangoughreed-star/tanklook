# Locomotion telemetry: research/behavior/loco/now-kribensis.json
fish length 110 mm, 6000 rows over 120 s at 0.02 s, ONE fish in the bare tank.

## Speed
horizontal speed BL/s: median 0.00, p95 0.55, max 5.44; share of time under 0.3 BL/s 89.7%, under 1 BL/s 97.7%

## Heading vs velocity (slip), frames moving > 0.3 BL/s
|slip| deg: median 0.9, p95 179.1, max 180; share > 10 deg 31.8%, > 20 deg 29.0%; sideways speed |v sin(slip)| p95 0.70 BL/s
- speed 0.3-1 BL/s: 480 frames, |slip| median 0.4, p95 179.2 deg
- speed 1-2 BL/s: 75 frames, |slip| median 14.0, p95 178.6 deg
- speed 2-4 BL/s: 55 frames, |slip| median 1.0, p95 38.4 deg

## Yaw rate and angular acceleration (root)
|yaw rate| deg/s: median 0, p95 51, max 992; |angular accel| deg/s^2: p95 37, max 9607
- speed 0-0.3 BL/s (12.8% of time): |yaw rate| median 0, p95 80, max 819 deg/s; turn radius at p95 rate = 0.08 BL
- speed 0.3-1 BL/s (8.0% of time): |yaw rate| median 0, p95 96, max 929 deg/s; turn radius at p95 rate = 0.31 BL
- speed 1-2 BL/s (1.2% of time): |yaw rate| median 8, p95 70, max 992 deg/s; turn radius at p95 rate = 1.13 BL
- speed 2-4 BL/s (0.9% of time): |yaw rate| median 17, p95 265, max 286 deg/s; turn radius at p95 rate = 0.66 BL

Pivot-like frames (speed < 1 BL/s and |yaw rate| > 50 deg/s): 308 (5.13% of time)

## Rendered head vs root yaw (bodyFlex mirror of the shader; sign convention: head yaw = root yaw - tangent of the head offset)
head tangent angle vs body axis: RMS 3.84 deg, p95 5.57, max 11.5; head-yaw RATE RMS 32 deg/s vs root 32 deg/s

## Curvature of the rendered midline (1/BL, mean over the segment)
- head (s .10-.30): RMS 0.21, p95 |k| 0.43, max 1.55; mean (static bend) -0.014
- mid (.40-.60): RMS 0.24, p95 |k| 0.29, max 3.02; mean (static bend) -0.020
- tail (.70-.90): RMS 0.43, p95 |k| 0.79, max 5.51; mean (static bend) -0.025
  - head (s .10-.30): corr with yaw rate -0.32
  - mid (.40-.60): corr with yaw rate -0.10
  - tail (.70-.90): corr with yaw rate -0.08
- curvature lag head (s .10-.30) -> mid (.40-.60): -80 ms (corr 0.84); implied propagation -3.8 BL/s
- curvature lag mid (.40-.60) -> tail (.70-.90): -120 ms (corr 0.66); implied propagation -2.5 BL/s

## Tail beat
dominant tail frequency 0.53 Hz; tail tip excursion peak 0.417 BL, p95 0.172 BL; corr(|tail amplitude| in 1 s windows, speed) +0.30

## Walls / displacement
frames within 0.5 BL of a side glass: 36.3%; linear accel BL/s^2 p95 3.0 (near wall 1.4, elsewhere 4.9), max 184; largest single-step jump 0.688 BL (0.02 s), steps over 0.25 BL: 1

## Turn events (heading change > 30 deg inside 0.6 s): 6 in 120 s

| t s | dyaw deg | dur s | speed in -> min BL/s | peak yaw rate deg/s | max abs slip | tail excursion BL (peak curvature head/mid/tail 1/BL) | head yaw rate leads root by ms |
|---|---|---|---|---|---|---|---|
| 2.6 | +44 | 0.9 | 0.44 -> 0.02 | 70 | 0 | 0.21 (0.4/0.2/1.3) | +0 |
| 22.2 | -135 | 1.3 | 0.00 -> 0.00 | 992 | 83 | 0.42 (1.6/3.0/5.5) | +0 |
| 63.5 | -256 | 3.5 | 0.00 -> 0.00 | 131 | 23 | 0.35 (0.6/0.7/1.8) | +0 |
| 75.5 | -74 | 1.5 | 1.56 -> 0.09 | 76 | 147 | 0.26 (0.7/0.5/0.6) | +0 |
| 77.0 | +54 | 1.1 | 0.09 -> 0.01 | 51 | 0 | 0.18 (0.5/0.3/0.3) | +80 |
| 78.1 | +48 | 0.9 | 0.04 -> 0.04 | 64 | 0 | 0.23 (0.6/0.4/0.5) | +0 |