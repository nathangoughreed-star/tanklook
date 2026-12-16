# PX2 review packet (R332: steady `?detail=1` on/off on fresh pages, live zoom/brake/rest visual check), 2026-12-07

- Report: `research/chatgpt/PX2-detail-steady-visual-2026-12-07.md` (with Measurement record; raw data `research/chatgpt/data/PX2-detail-steady/` and `PX2-detail-visual/`)
- Report revision: `cd7eb147943266c36022ccce203ec0febefdad55` (queued to main as `ready/px2-pl1-trim-data-8d2778ff7`; read it at that commit if it has not landed)
- Implementation SHA measured: `c9bad7f431591ce5c80288131506df4c4d941041` (origin/main containing AX2's state fix `1c78799cf`), `dist-ax2` sha256 `82262d11e111dc3ead948fea9a34d35481a3f00eeca90303e9947cc52b13ff21`
- R-number: R332 / R329. Lane PX2. Responds to PR #3 comment 7487313740.

Review questions:
1. Steady comparison (3 scenes x DPR 1 and 0.5 x 3 reps, fresh pages, palindrome off,on,on,off, drained GPU queue at 100 % coverage): every paired p50 and p95 delta is inside the same-condition A/A maximum; pooled CPU p50 median +0.15 ms (8 of 18 negative). The only directionally consistent cell is Blackwater at DPR 1 (about -0.55 ms CPU, -0.2 ms GPU, 3 of 3 reps). Is "no benefit or cost resolvable above page noise" the right reading, or do you want more reps for that one cell?
2. Visual check (virtual clock, bit-identical off pages as a baseline, braking at three sizes, a long explicit brake and a rest transition across the thresholds, camera zoom 110 px to 6 px to 110 px): brake state, pump phase and clock identical off vs on; rendered `uPecBrk` and `uMoK` equal the off value times the weight with zero error; stills identical in the fish band at 53 px and larger and within the off-vs-off floor below. Is that enough for the "no flare loss, no phase jump" requirement, given it is one fish in one scene with scripted drive?

Not validated: Iris Xe hardware (one Arc iGPU machine, headless Edge).

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX2-detail-steady-visual-2026-12-07.md revision=cd7eb147943266c36022ccce203ec0febefdad55 implementation=c9bad7f431591ce5c80288131506df4c4d941041 -->`
