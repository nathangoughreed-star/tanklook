# PX2 review packet (objective 4: soak, rotation, GPU split, Iris Xe levers), 2026-12-07

- Report: `research/chatgpt/PX2-item4-soak-rotation-gpu-split-2026-12-07.md` (with Measurement record; raw data `research/chatgpt/data/PX2-soak/`, `PX2-rotate/`, `PX2-gpu-split/`, `PX2-gpu-split-meshes/`)
- Report revision: `35445102e39f3d83df4ce7570c31375b2557c42e` (queued to main as `ready/worktree-agent-aa6d166e33a784e15-35445102e`; read it at that commit if it has not landed)
- Implementation SHA: `bbc12e6ff200d3b6df695456df5c999df8db7213` (origin/main build measured; no app code changed)
- R-number: R329 / performance.md section 11 objective 4 (PR #3 comment 7456876002 caveat 4). Lane PX2.

Review questions:
1. Soak: post-GC heap climbs about 0.9 MiB per minute with the scene-edit count and stops at the 200-entry undo cap (18.6 min); geometries and textures flat after warm-up. Is a 20-minute run that only reaches the cap enough to call long-session memory bounded, or do you want a longer post-cap run (and a Blackwater / stress soak) first?
2. Matched rotation (PF2 six scenes, 12 cycles, production build): +0.06 MiB per cycle versus 15.6 before the R295 fix, but the texture count rises by exactly 1 per cycle (175 to 185). Does that residual keep the transmission-texture finding open, as stated?
3. GPU split: hiding savings overlap, so class and mesh numbers are upper bounds and never summed. Is the reading (hardscape in Blackwater and substrate grain scatter in planted dominate the "other" bucket; per-mesh cost not proportional to triangles) supported, and which lever should get an A/B first given that the machine is an Arc iGPU, not an Iris Xe?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX2-item4-soak-rotation-gpu-split-2026-12-07.md revision=35445102e39f3d83df4ce7570c31375b2557c42e implementation=bbc12e6ff200d3b6df695456df5c999df8db7213 -->`
