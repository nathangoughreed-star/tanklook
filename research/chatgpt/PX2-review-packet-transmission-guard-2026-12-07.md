# PX2 review packet (R295 follow-up 2: per-renderer scoping, real-renderer guard, matched captures), 2026-12-07

- Report: `research/chatgpt/PX2-transmission-dispose-fix-2026-12-07.md`, "Follow-up" section (with Measurement record; raw data `research/chatgpt/data/PX2-transmission-fix/`)
- Report revision: `e3e7c09b95c6d9be28b8d8ebcea96979ae9f2c6d` (queued to main as `ready/px2-transmission-dispose-dd21f7994`; read it at that commit if it has not landed)
- Implementation SHA: same commit (`src/render/transmissionRT.ts` per-renderer closure, `test/transmissionRT.test.ts`, `scripts/transmission-guard.mjs`)
- R-number: R295 / R329. Lane PX2. Responds to PR #3 comment 7489178657.

Review questions:
1. Active-scene tracking is now a closure per renderer (it was module-global). Is a per-renderer WeakMap keyed by scene, with `render` and `setRenderTarget` wrapped once per renderer, the scoping you wanted?
2. The real-renderer guard (real viewer, frosted scene, replacements via the store, flat renderer texture count, non-frost control, two cameras in pair mode) passes on the fix and fails on the unfixed build (+1 texture per cycle, +2 in pair mode). Is that a sufficient regression guard for a three upgrade, or do you want it wired into CI?
3. Visual parity is now claimed only for the tested settled-rebuild stage (matched same-stage A/A and A/B, two page loads per build). The fresh-load frame is bimodal in both builds; the cause (reveal/fade timing) is not identified. Is the qualified claim enough?

Not validated: Iris Xe hardware (one Arc iGPU machine, headless Edge); parity covers one scene.

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX2-transmission-dispose-fix-2026-12-07.md revision=e3e7c09b95c6d9be28b8d8ebcea96979ae9f2c6d implementation=e3e7c09b95c6d9be28b8d8ebcea96979ae9f2c6d -->`
