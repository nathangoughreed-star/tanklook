# P5 substrate scaling summary (research/programs/perf-campaign/data/p5/nv; gpuMode nvidia; SHA cdec6cc18414ece1dbd5463e0bdff9b0b7384b42; measured, artificial fixtures)

Harness failures: none. Deltas = arm minus control (`none`, same rep), 95 % t-interval over reps; A/A = `aa` (none, ?x=2) minus `none`. A reading is "resolved" only if its interval excludes 0 and the A/A interval includes 0. GPU ms = timer query per draw in an orbit loop (GPU cost only; not interactive latency).

## g125

| arm | triangles | instances | calls | GPU p50 level | GPU delta vs none [95 %] | verdict | CPU p50 | fps | GPU p95 |
|---|---|---|---|---|---|---|---|---|---|
| aa | 25950 | 116 | 69 | 1.802 | 0.009 [-0.852, 0.871] | A/A | 3.225 | 234.502 | 4.842 |
| g12 | 1177576 | 14129 | 92 | 3.391 | 1.598 [0.917, 2.28] | resolved | 4.175 | 186.985 | 7.319 |
| g3 | 9234928 | 114841 | 106 | 16.114 | 14.321 [12.76, 15.881] | resolved | 5.675 | 46.117 | 16.98 |
| g5 | 4890528 | 60536 | 106 | 9.377 | 7.584 [6.435, 8.734] | resolved | 6.275 | 81.767 | 10.066 |
| g8 | 1448696 | 17518 | 92 | 3.81 | 2.017 [1.349, 2.685] | resolved | 4.125 | 194.965 | 6.551 |
| none | 25950 | 116 | 69 | 1.793 |  | control | 3.2 | 235.738 | 4.978 |
| sand | 57016 | 116 | 72 | 1.962 | 0.17 [-0.861, 1.2] | unresolved | 3.625 | 214.498 | 5.425 |

A/A GPU p50 delta 0.009 [-0.852, 0.871] (resolution +-0.861 ms, n=4)

## g20L

| arm | triangles | instances | calls | GPU p50 level | GPU delta vs none [95 %] | verdict | CPU p50 | fps | GPU p95 |
|---|---|---|---|---|---|---|---|---|---|
| aa | 13942 | 54 | 76 | 0.639 | 0.096 [0.006, 0.185] | A/A | 1.35 | 453.373 | 2.672 |
| g12 | 357308 | 4261 | 99 | 1.105 | 0.562 [0.104, 1.019] | control biased | 1.55 | 381.483 | 3.033 |
| g3 | 5592380 | 69702 | 113 | 5.933 | 5.389 [4.86, 5.919] | control biased | 2.75 | 115.905 | 6.58 |
| g5 | 3049900 | 37921 | 113 | 3.73 | 3.187 [2.848, 3.525] | control biased | 2.65 | 231.75 | 5.028 |
| g8 | 437068 | 5258 | 99 | 1.193 | 0.65 [0.237, 1.063] | control biased | 1.7 | 345.23 | 3.531 |
| none | 13942 | 54 | 76 | 0.543 |  | control | 1.225 | 488.875 | 2.467 |
| sand | 20748 | 54 | 79 | 0.684 | 0.141 [-0.107, 0.389] | control biased | 1.35 | 439.913 | 2.861 |

A/A GPU p50 delta 0.096 [0.006, 0.185] (resolution +-0.09 ms, n=4)

## g60

| arm | triangles | instances | calls | GPU p50 level | GPU delta vs none [95 %] | verdict | CPU p50 | fps | GPU p95 |
|---|---|---|---|---|---|---|---|---|---|
| aa | 29598 | 88 | 74 | 1.848 | 0.366 [-0.199, 0.931] | A/A | 3.2 | 232.872 | 4.797 |
| g12 | 610368 | 7139 | 97 | 2.468 | 0.986 [0.922, 1.05] | resolved | 4.6 | 174.88 | 7.472 |
| g3 | 6920640 | 86015 | 111 | 12.732 | 11.251 [10.438, 12.063] | resolved | 7.35 | 50.928 | 13.408 |
| g5 | 4052560 | 50164 | 111 | 8.293 | 6.811 [5.972, 7.65] | resolved | 7.125 | 98.913 | 10.608 |
| g8 | 744528 | 8816 | 97 | 2.842 | 1.36 [1.041, 1.679] | resolved | 4.525 | 175.488 | 7.875 |
| none | 29598 | 88 | 74 | 1.482 |  | control | 3.2 | 235.995 | 4.736 |
| sand | 46640 | 88 | 77 | 2.018 | 0.537 [-0.353, 1.426] | unresolved | 3.725 | 215.488 | 5.49 |

A/A GPU p50 delta 0.366 [-0.199, 0.931] (resolution +-0.565 ms, n=4)
