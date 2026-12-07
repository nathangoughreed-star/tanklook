# PX2 review packet (R331 `?pl1` re-measure with PL2's cost trim), 2026-12-07

- Report: `research/chatgpt/PX2-pl1-cost-2026-12-07.md`, section 4 (with Measurement record; raw data `research/chatgpt/data/PX2-pl1-trim/`)
- Report revision: `1790564536f89f984c900292c68eb1cef842bb99` (queued to main as `ready/px2-pl1-trim-data-179056453`; read it at that commit if it has not landed)
- Implementation SHA: `adfd5d6a44ca69bc363998d32b6cd4e6cbe9de20` (PL2 R331 cost trim, `?pl1d`), measured from a scratch build before it landed on main
- R-number: R331 (PL2), R329 (measuring role). Lane PX2.

Review questions:
1. Default `?pl1=all` now adds +5.8 % plant vertices and about +0.7 ms plant-class GPU (3 of 3 reps positive, +0.07..+1.44); `&pl1d=1` adds +17.2 % and about +1.5 ms; the first (pre-trim) run was +46.6 % and +4.2 ms. GPU cost tracks plant vertices at roughly 0.09 ms per 1 % on this scene. Is that enough to treat the trimmed default as within a plant-detail budget at the Iris Xe tier (measured on an Arc iGPU, not an Iris Xe)?
2. Whole-frame deltas were not resolved this session (off-vs-off page spread up to 2.7 ms GPU). Do you want a longer or quieter-machine repeat before any default-flip decision, or is the in-page plant-class share sufficient?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX2-pl1-cost-2026-12-07.md revision=1790564536f89f984c900292c68eb1cef842bb99 implementation=adfd5d6a44ca69bc363998d32b6cd4e6cbe9de20 -->`
