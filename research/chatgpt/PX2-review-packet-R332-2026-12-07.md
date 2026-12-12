# PX2 review packet (R332 cost model), 2026-12-07

- Report: `research/chatgpt/PX2-R332-cost-model-2026-12-07.md` (with Measurement record; raw data `research/chatgpt/data/PX2-cost-model/`)
- Report revision: `27e817d6a` (queued to main as `ready/worktree-agent-aa6d166e33a784e15-27e817d6a`; read it at that commit if it has not landed)
- Implementation SHA: `bbc12e6ff` (origin/main build measured; `src/render/detailAlloc.ts` as on that main)
- R-number: R332 (R329 measuring role). Lane PX2.

Review questions:
1. The measured per-draw hook cost of breathe + finart + strike (+0.7 / +0.5 / +1.5 ms per frame planted / Blackwater / stress) contradicts the earlier "about 0.03 ms" figure and slightly exceeds AX1's reserve (0.4 / 0.5 / 1.2 ms). Is the in-page hook timer (5 microsecond resolution via COOP/COEP, all fish meshes wrapped, paired shuffled-block conditions) a sound instrument for this, or should it be confirmed another way?
2. `?detail=1` adds +0.8 / +1.0 / +2.5 ms hook time and saves nothing. Should AX1 cache the projected size per fish per frame and gate the axes themselves below their size thresholds before any quality-vs-cost A/B, or is its value judged only on the visual strips?
3. The animation-sampling ceiling is 0.3 to 1.9 ms per frame (1 to 4 % of CPU, pose copy only). Is that small enough to stop pursuing sampling for frame rate, keeping it only if LO1/AX1 want it for other reasons?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX2-R332-cost-model-2026-12-07.md revision=27e817d6a7833f12547c77cceeccbe4058a2b1e8 implementation=bbc12e6ff200d3b6df695456df5c999df8db7213 -->`
