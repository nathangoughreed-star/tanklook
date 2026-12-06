# PX1 (R329) objectives 3 and 4: per-scene CPU/GPU limiter table and a lower-end proxy profile (2026-12-06)

Lane PX1. Measure only. Machine: Intel Core Ultra 7 165H, Arc Pro iGPU, headless Edge ANGLE D3D11, 1050x850, pinned cores through `scripts/lowprio.ps1`, other-lane load 9-41 % (per run in the raw summaries). Build: `dist-px1` from branch `px1-fishu` (flag `?po1=fishu` default off = main).

## Limiter table (`research/perf/px1/limiter.sh`, data `research/chatgpt/data/PX1-limiter/`, `analysis-limiter.txt`)
Method: alternating frames in one page (`scripts/perf-harness.mjs`), A = everything drawn, B = one bucket hidden (buckets = the material flags of `scripts/perf-baseline.mjs`: fish = fish / fishCard / perFish, plants = plantClip, other = everything else drawn: glass, substrate, rocks, water, room, post). The saving = A - B. 2 fresh-browser runs x 120 pairs per cell; both runs shown (CPU = `viewer.draw()` submit time; GPU = timer query, which the earlier PO1 and PX1 work found unreliable in absolute terms on this machine, so GPU is given as percent of the frame's own GPU time, per run).
| Scene | CPU p50 (shown) | GPU p50 (shown, runs vary 21-51 ms) | fish: CPU saved / GPU saved | plants: CPU / GPU | other: CPU / GPU | all hidden: CPU left / GPU left |
|---|---|---|---|---|---|---|
| planted | 14.7-15.7 ms | 27-41 ms | 9.5-10.2 ms (65 %) / 22-25 % | 0.6-0.7 ms (4 %) / 38-40 % | 2.2-3.2 ms (15-18 %) / 26-27 % | 2.6 ms / 2-4 % |
| ss2-blackwater | 13.9-14.3 ms | 21-27 ms | 9.4-9.7 ms (68 %) / 18 % | 0.3 ms (2 %) / 9-11 % | 2.5-3.0 ms (19 %) / 64-66 % | 2.2 ms / 1 % |
| stress | 44.3-44.8 ms | 45-51 ms | 33.0-33.1 ms (74 %) / 22-23 % | 2.1-2.2 ms (5 %) / 29-31 % | 2.8-3.2 ms (7 %) / 29-30 % | 6.5-6.9 ms / 2 % |
Reading (delivered frame is roughly the larger of CPU and GPU, since they pipeline):
- **planted: GPU-limited** (GPU about 1.8x CPU). GPU cost is plants 39 %, other 26 %, fish 24 %; CPU cost is fish 65 %. A CPU saving on planted does not raise the delivered frame rate on this GPU; it helps weaker CPUs, the main thread and power.
- **blackwater: GPU-limited** (about 1.6x). GPU is dominated by the non-fish non-plant bucket (65 %: water / room / post work), plants only 10 %; CPU is fish 68 %.
- **stress: co-limited** (CPU 44, GPU 46-51): both bind. Fish are 74 % of CPU and 22 % of GPU, plants and other are about 30 % of GPU each. A fish-CPU saving helps stress first; it also needs a GPU saving to move the frame.
- Fixed CPU cost with every mesh hidden (scene prep, sim, post, UI): 2.2-2.6 ms planted and blackwater, 6.5-6.9 ms stress.
- The three scenes also say where each reserve system lands: BV1 / LO1 / AX1 add CPU only (their GPU cost was not measurable, `PX1-cost-asks-2026-12-06.md`), so on planted and blackwater their CPU reserve (1.5 ms) sits inside the 11-13 ms gap between CPU and GPU time and costs no delivered frames here, but it is real on a lower-end CPU (below) and on stress.

## Lower-end proxy (`research/perf/px1/lower-end.sh`, data `research/chatgpt/data/PX1-lower-end/`, `analysis-lower-end.txt`)
Proxy chosen by the coordinator until Nathan answers R329: DPR 2 and a 4x CPU throttle (CDP `Emulation.setCPUThrottlingRate`, new `--throttle N` in `scripts/perf-harness.mjs`; the GPU is not throttled). A = `?po1=fishu` off, B = on (alternating), 2 runs x 100 pairs.
| Scene | DPR 2, no throttle: CPU p50 / GPU p50 | DPR 2 + 4x throttle: CPU p50 / CPU p95 / GPU p50 | CPU scale vs DPR 1 baseline | `fishu` on, paired ratio (throttled) |
|---|---|---|---|---|
| planted | 14.6-15.1 / 41 ms | 78-85 / 162-177 / 64-69 ms | 5.4x | 0.998, 1.102 (noise) |
| ss2-blackwater | 14.7-14.9 / 37 ms | 99-103 / 161-167 / 83-86 ms | 6.8x | 0.944, 1.025 (noise) |
| stress | 49.5-52.5 / 66-79 ms | 265-339 / 487-712 / 198-265 ms | 6x | 1.01, 1.07 (noise) |
Reading: DPR 2 alone barely moves CPU (it is pixel work: GPU p50 rises from about 28 to 41 ms on planted) and puts planted and blackwater firmly GPU-bound. The 4x throttle multiplies the CPU time 5-7x (more than 4x because the throttle also slows the GL driver calls inside `draw`), giving planted about 80 ms (12 fps) and stress 270-340 ms. At that speed the CPU, not the GPU, limits every scene, and the fish are about two thirds of it, so fish CPU work is worth about 5x more on such a machine than on this one. The `fishu` saving cannot be resolved at 80-340 ms frames with 100 pairs (ratios 0.94-1.10 straddle 1); on the unthrottled DPR 2 runs it matches the DPR 1 result (1.01-1.03 planted and stress).
Not done: a real lower-end device; a GPU throttle or smaller GPU (none available in the harness, so GPU-bound behavior on a weaker iGPU is not covered); the proxy numbers are a model, not a measurement of any user's hardware.

## Limits
One machine, 2 runs per cell for the limiter table (run-to-run GPU spread 20-60 % hides small GPU effects: read only the large ones), hide-bucket cost includes the cost of the draw calls and state changes, not only the pixels; "other" is a mixed bucket (this table does not split water, glass, substrate and post). Hiding a bucket also removes its shadow and post work, so the bucket savings add to more than the whole in some cells.

## Raw data
`research/chatgpt/data/PX1-limiter/`, `research/chatgpt/data/PX1-lower-end/` (per-run JSON with per-frame arrays, summaries, `analysis-*.txt`). Not saved: browser traces.
