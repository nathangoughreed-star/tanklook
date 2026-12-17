# Perf campaign state (runner stage 1; update in place)
- Phase: P0, P1, P2 DONE (P0.md, P1.md, P2.md).
- Phase: P0 and P1 DONE (P0.md, P1.md); stage 1 complete. Branch `worktree-agent-a9982aedd5f37a973`.
- Protocol: PROTOCOL.md (committed before any P1 data, commit 75f007ef6). Orchestrator `scripts/p1-run.mjs`, analysis `scripts/p1-analyze.mjs`.
- Raw data: `data/p0/` (env, smoke run), `data/p1/<scene>-r<k>/` (vf-shots.json with per-frame arrays, ambient.csv, log.txt, meta.json), `data/p1/summary.{json,md}` after analysis.
- P1 data complete (24 runs + warm-up, all ok). Re-analyze: `node research/programs/perf-campaign/scripts/p1-analyze.mjs`. Resume script if ever needed: `p1-run.mjs --warmup --rounds 6` (skips done runs).
- Anomalies: see P0.md (4 idle headless browsers from other chats; frequency counter unusable).
- Next (P2): P2 = clean-tree E1 warm confirmation (branch er2/e1-code tip 54cf4a8a3, never a dirty tree), replace the invalid cold results for photo-60t and fig1 with n >= 5 and the activation check (`er2-e1-armcheck.mjs`, `cold-ab.mjs`), E2.0.
- Next command for P2 (on a fresh worktree at er2/e1-code tip 54cf4a8a3 + this branch merged in, clean tree): see research/programs/env-realism-2/E1/data/scripts/er2-e1.after-review.sh (warm confirmation) and cold-ab.mjs with er2-e1-armcheck.mjs; n >= 5; declare protocol first as for P1 (PROTOCOL-P2.md).

- P2 DONE 2026-12-17 (P2.md, PROTOCOL-P2.md; data/p2/). Next: P3 inventory. Measurement branch p2-e1-measure (E1 code + harness port) is not queued; results queue from branch worktree-agent-acc8919a6ab77b44b.
