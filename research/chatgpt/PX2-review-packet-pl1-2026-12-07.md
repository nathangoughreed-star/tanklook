# PX2 review packet (R331 `?pl1` cost; texture-per-cycle isolation), 2026-12-07

- Report: `research/chatgpt/PX2-pl1-cost-2026-12-07.md` (with Measurement record; raw data `research/chatgpt/data/PX2-pl1/`, `research/chatgpt/data/PX2-rotate/rotate-iso-*.json`)
- Report revision: `86d65b0c50b717267be86f83e4d3412106fd53e9` (queued to main as `ready/worktree-agent-aa6d166e33a784e15-86d65b0c5`; read it at that commit if it has not landed)
- Implementation SHA: PL2's `?pl1` batches on origin/main (`b8b042d9b`, `1f6dfaf53`, `85968d2c5`, `3a36a7b03`); measured on main at 5099 commits; no app code changed
- R-number: R331 (PL2), R329 (measuring role). Lane PX2.

Review questions:
1. On a planted scene with hornwort, anacharis, stem, ludwigia, lotus and lettuce, `?pl1=all` adds +46.6 % plant vertices, +49.5 % plant triangles and about +4.0 ms whole-frame GPU (+4.2 ms plant class, 3 of 3 ABBA reps), CPU +0.85 ms in the plant share. Is a plant-detail budget or size gate the right precondition for any default flip at the Iris Xe tier (the measurement is on an Arc iGPU, not an Iris Xe)?
2. The one-texture-per-rotation-cycle residual is isolated to the iwagumi scene's `render.bg = frosted` film (black background is flat; removing stones or plants, or changing the substrate, does not stop it). The code path is not inspected. Does that match the transmission-texture finding you raised, and who should confirm the render-target disposal?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX2-pl1-cost-2026-12-07.md revision=86d65b0c50b717267be86f83e4d3412106fd53e9 implementation=b8b042d9b -->`
