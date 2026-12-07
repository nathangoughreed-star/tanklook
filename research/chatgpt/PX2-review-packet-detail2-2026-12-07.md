# PX2 review packet (R332 `?detail=1` re-measure after AX2's fix), 2026-12-07

- Report: `research/chatgpt/PX2-R332-cost-model-2026-12-07.md`, section 5 (with Measurement record; raw data `research/chatgpt/data/PX2-cost-model-detail2/`)
- Report revision: `9fcec68455332b22616808667ad7f9d798d87144` (queued to main as `ready/worktree-agent-aa6d166e33a784e15-9fcec6845`; read it at that commit if it has not landed)
- Implementation SHA: `a3eaf2796` (AX2 R332: `?detail=1` caches size per fish per frame and skips hooks at weight 0); measured on origin/main at 5099 commits
- R-number: R332. Lane PX2.

Review questions:
1. After the fix the allocation's hook overhead is -0.8 to +0.3 ms (was +0.7 to +2.6) and whole-frame CPU is within +-0.5 ms in seven of eight cells; the only resolvable saving is stress at DPR 0.5 (all weights 0): hook -0.83 ms, CPU -1.25 ms. Is "free on typical tanks, about 1 ms CPU only when nearly every fish is tiny" a fair summary, and is that enough to keep the flag as an experiment or to consider a default flip?
2. The "before" column is the earlier session's paired deltas, not a re-run of the old build. Do you want an in-session A/B of the pre-fix and post-fix builds before relying on the before/after comparison?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX2-R332-cost-model-2026-12-07.md revision=9fcec68455332b22616808667ad7f9d798d87144 implementation=a3eaf2796 -->`
