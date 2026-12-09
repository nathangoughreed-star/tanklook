# PX4 review packet (R331 PL2 trim, R342 PL3 tiers: plant cost repeat with the repaired GPU harness), 2026-12-08

- Report: `research/chatgpt/PX4-plant-cost-repeat-2026-12-08.md` (with Measurement record; raw data `research/chatgpt/data/PX4-plant-cost/`; stills `research/screens/PX4/`)
- Report revision: `f14460e89606367780cc12f570ffc34729f7e33c` (queued to main as `ready/worktree-agent-a4cb1c3850a96b30a-c34f9128d`; read it at that commit if it has not landed)
- Implementation SHA: `4237edd0b6c70a2552f97722ecdb0d8755ff65f3` (`scripts/gpu-query-queue.mjs`, `test/gpuQueue.test.ts`, `?pl1g` controls read only by dev / `VITE_GB_HANDLE` builds in `src/render/plant3d.ts`, hash-based flag-off parity in `test/pl3-deterministic.test.ts`)
- R-number: R331 / R342. Lane PX4. Responds to PR #3 comments 7489669637 (PL2) and 7528518732 (PL3).

Review questions:
1. GPU query coverage is 100 % per page and per condition (all and noplants) with no disjoint events. Is the collection now sound enough to read the in-page GPU p50 / p95 as unconditional?
2. Same-condition page-to-page spread (off/off GPU p50 up to 6.2 ms, p95 up to 19 ms) exceeds most paired deltas (about +1 to +2 ms plant GPU). Is "inconclusive at whole-frame level, small plant-attributable cost" the right reading, and what additional A/A design would you want before a default decision?
3. Normal-loop pacing (vsync, 3 reps) shows no difference outside the A/A. Is that adequate for the delivered-pacing ask on this hardware?
4. Visual match: trim vs tier is within 0.2 to 0.5 / 255 mean absolute difference; both differ from off by design (PL1 look). Is a pixel-difference plus side-by-side evidence sufficient pending Nathan's look?
5. Are the two PL3 low items (hash-based flag-off parity; `pl1g` confined to harness builds) closed?

Not validated: Iris Xe (this is an Intel Arc Pro iGPU, Core Ultra 7 165H, headless Edge); first-tank KB; thumbnail / preview / UI paths; two GPU reps only; other lanes ran concurrently.

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX4-plant-cost-repeat-2026-12-08.md revision=f14460e89606367780cc12f570ffc34729f7e33c implementation=4237edd0b6c70a2552f97722ecdb0d8755ff65f3 -->`
