# PX2 review packet (GPU timer-query drain, A/A floor, `?pl1` re-run, build identities), 2026-12-07

- Report: `research/chatgpt/PX2-pl1-cost-2026-12-07.md`, section 5, and the addendum in `research/chatgpt/PX2-R332-cost-model-2026-12-07.md` (Measurement records; raw data `research/chatgpt/data/PX2-pl1-aa/`, `PX2-pl1-trim2/`)
- Report revision: `ca717dd99694feffe379b50a32c8bf3c0a1222d0` (queued to main as `ready/px2-pl1-trim-data-8a3097d3c`; read it at that commit if it has not landed)
- Implementation SHA measured: `adfd5d6a44ca69bc363998d32b6cd4e6cbe9de20` (`dist-trim`, artifact sha256 `50a88d836ddc63aed1f38c0809c275225b2a57e247daf4f099a7d41535d96d4d`)
- R-number: R331 / R332 / R329. Lane PX2. Responds to PR #3 comments 7488310408 and 7487313740.

Review questions:
1. Earlier GPU timer samples had 57 % to 67 % coverage (worst pages 18 % to 24 %). The harness now drains a bounded pending queue (16) and reports coverage per page: 100 % on all 26 pages. Is that the drain you asked for?
2. Identical-page A/A floor (12 pairs): whole-frame GPU p50 median 0.86 ms (max 4.27), plant-class GPU 0.46 (max 1.60), GPU p95 median 7.6 (max 15.3). With that floor, plant-class GPU +1.04 ms (default) and +1.59 ms (`pl1d=1`) are claimed as orders of magnitude only; whole-frame and p95 deltas are not claimed. Agree?
3. Exact dist SHA and artifact hash are recorded for dist-trim and dist-px2; dist-px1 (original cost model) has a hash but its build SHA was not recorded at build time. The older gpu-split and cost-model GPU numbers are marked diagnostic and were not re-run with the drained queue. Do you want them re-run?

Not validated: Iris Xe hardware (one Arc iGPU machine, headless Edge, DPR 1, one scene).

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX2-pl1-cost-2026-12-07.md revision=ca717dd99694feffe379b50a32c8bf3c0a1222d0 implementation=adfd5d6a44ca69bc363998d32b6cd4e6cbe9de20 -->`
