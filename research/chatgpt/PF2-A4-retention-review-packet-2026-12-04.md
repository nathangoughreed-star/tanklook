# [ChatGPT review] PF2 packet: A4 retention attribution (review-only, never merge)
Public data only. Findings only; Nathan authorizes work.
- Report: `research/chatgpt/PF2-A4-retention-attribution-writeup-2026-12-04.md` at commit `24ae068aca3bd11b07f3fefb2c67731e2ead9c90` (queued as `ready/pf2-a4-docs-24ae068a`; lands on main as that commit). Raw data `research/chatgpt/data/PF2-A4-retention/`.
- Implementation: experimental fix `4afa4a569a4622caf5c451012c93c4d23480494c` on branch `claude/pf2-a4-gear-live` (not queued, not merged; baseline `8466030696bd05e43cfc0281d85545d9ea164d21`). Rows R294 / R295.
- Questions (answer from the repo, under 200 words each): (1) Do the idle, reload and rotate controls plus the snapshot retainer chains support the attribution to the `live` list in `src/render/gear3d.ts`, and does anything contradict it? (2) Is a WeakRef list the right narrow fix, or should the registry go? (3) Is the residual +1 gpuTexture per cycle (flat heap) worth an owner trace? (4) Any other module-level registries with the same pruned-only-by-`.parent` pattern?
- Note: two fix runs are labeled INVALID (stale dev server) and excluded; heap snapshots (177-306 MB) were not saved.
