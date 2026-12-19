# P5 substrate scaling summary (research/programs/perf-campaign/data/p5/arc; gpuMode arc; SHA cdec6cc18414ece1dbd5463e0bdff9b0b7384b42; measured, artificial fixtures)

Harness failures: none. Deltas = arm minus control (`none`, same rep), 95 % t-interval over reps; A/A = `aa` (none, ?x=2) minus `none`. A reading is "resolved" only if its interval excludes 0 and the A/A interval includes 0. GPU ms = timer query per draw in an orbit loop (GPU cost only; not interactive latency).

## g125

| arm | triangles | instances | calls | GPU p50 level | GPU delta vs none [95 %] | verdict | CPU p50 | fps | GPU p95 |
|---|---|---|---|---|---|---|---|---|---|
| aa | 25950 | 116 | 69 | 2.495 | -0.139 [-0.501, 0.223] | A/A | 3.05 | 244.015 | 2.829 |
| g12 | 1177576 | 14129 | 92 | 7.587 | 4.953 [4.785, 5.122] | resolved | 3.7 | 126.87 | 8.53 |
| g3 | 9234928 | 114841 | 106 | 49.965 | 47.331 [43.762, 50.901] | resolved | 5.275 | 19.907 | 57.346 |
| g5 | 4890528 | 60536 | 106 | 24.332 | 21.698 [19.995, 23.402] | resolved | 4.8 | 40.513 | 26.375 |
| g8 | 1448696 | 17518 | 92 | 8.663 | 6.029 [5.792, 6.266] | resolved | 4.05 | 112.498 | 9.241 |
| none | 25950 | 116 | 69 | 2.634 |  | control | 3.25 | 232.162 | 2.921 |
| sand | 57016 | 116 | 72 | 2.712 | 0.078 [-0.314, 0.47] | unresolved | 3.325 | 238.39 | 3.06 |

A/A GPU p50 delta -0.139 [-0.501, 0.223] (resolution +-0.362 ms, n=4)

## g20L

| arm | triangles | instances | calls | GPU p50 level | GPU delta vs none [95 %] | verdict | CPU p50 | fps | GPU p95 |
|---|---|---|---|---|---|---|---|---|---|
| aa | 13942 | 54 | 76 | 1.203 | -0.041 [-0.175, 0.092] | A/A | 1.125 | 477.832 | 1.328 |
| g12 | 357308 | 4261 | 99 | 2.603 | 1.359 [1.254, 1.464] | resolved | 1.375 | 355.275 | 2.92 |
| g3 | 5592380 | 69702 | 113 | 13.461 | 12.217 [12.124, 12.311] | resolved | 1.675 | 72.797 | 14.246 |
| g5 | 3049900 | 37921 | 113 | 8.53 | 7.285 [7.176, 7.395] | resolved | 1.55 | 114.155 | 9.17 |
| g8 | 437068 | 5258 | 99 | 2.806 | 1.562 [1.439, 1.685] | resolved | 1.375 | 328.86 | 3.273 |
| none | 13942 | 54 | 76 | 1.244 |  | control | 1.15 | 462.667 | 1.394 |
| sand | 20748 | 54 | 79 | 1.509 | 0.265 [0.158, 0.372] | resolved | 1.25 | 483.27 | 1.738 |

A/A GPU p50 delta -0.041 [-0.175, 0.092] (resolution +-0.134 ms, n=4)

## g60

| arm | triangles | instances | calls | GPU p50 level | GPU delta vs none [95 %] | verdict | CPU p50 | fps | GPU p95 |
|---|---|---|---|---|---|---|---|---|---|
| aa | 29598 | 88 | 74 | 2.607 | 0.145 [-0.121, 0.41] | A/A | 3.175 | 238.957 | 2.949 |
| g12 | 610368 | 7139 | 97 | 5.499 | 3.037 [2.674, 3.4] | resolved | 3.85 | 172.965 | 6.151 |
| g3 | 6920640 | 86015 | 111 | 35.187 | 32.725 [28.143, 37.307] | resolved | 4.825 | 28.47 | 38.612 |
| g5 | 4052560 | 50164 | 111 | 20.917 | 18.455 [17.999, 18.911] | resolved | 4.95 | 46.83 | 22.657 |
| g8 | 744528 | 8816 | 97 | 6.164 | 3.702 [3.33, 4.074] | resolved | 3.35 | 155.373 | 6.857 |
| none | 29598 | 88 | 74 | 2.462 |  | control | 3.025 | 256.935 | 2.799 |
| sand | 46640 | 88 | 77 | 3.123 | 0.661 [0.255, 1.067] | resolved | 3.65 | 208.775 | 3.625 |

A/A GPU p50 delta 0.145 [-0.121, 0.41] (resolution +-0.265 ms, n=4)
