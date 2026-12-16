# PX2 review packet (R295 follow-up: transmission render target dispose fix), 2026-12-07

- Report: `research/chatgpt/PX2-transmission-dispose-fix-2026-12-07.md` (with Measurement record; raw data `research/chatgpt/data/PX2-transmission-fix/`)
- Report revision: `e1a4c9a45726cf7822485894434f275ba751854b` (queued to main as `ready/px2-transmission-dispose-e1a4c9a45`; read it at that commit if it has not landed)
- Implementation SHA: same commit (`src/render/transmissionRT.ts`, one line each in `viewer.ts` and `build.ts`, `test/transmissionRT.test.ts`)
- R-number: R295 (retention) / R329. Lane PX2.

Review questions:
1. three 0.170 never disposes the per-(scene, camera) transmission render target of a frosted film; the app replaced scenes without freeing it (+1 renderer texture per rebuild of a frosted tank). The fix tracks targets with three's signature while a scene renders and disposes them in `disposeScene`. Is relying on that signature (samples 4, mipmapped, resolve flags off) acceptable, or do you want an upgrade-time guard (a test that fails if three changes the target)?
2. Evidence: textures flat at 93 over 8 iwagumi cycles (was 94 to 101) and flat at 173 over the 12-cycle six-scene rotation (was 175 to 185); settled frame after three rebuilds identical to the unfixed build within +-1 (27 of 742,560 bytes). The fresh-load frame varied run to run independently of the fix. Is that enough for a "correctness fix, no visual change" claim, or should a stills A/B in the standard matched-strip harness be added?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX2-transmission-dispose-fix-2026-12-07.md revision=e1a4c9a45726cf7822485894434f275ba751854b implementation=e1a4c9a45726cf7822485894434f275ba751854b -->`
