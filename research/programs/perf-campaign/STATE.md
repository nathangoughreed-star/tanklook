# Perf campaign state (runner stage 1; update in place)

- Phase: P0 done (see P0.md); P1 collecting. Runner worktree branch `worktree-agent-a9982aedd5f37a973`.
- Protocol: PROTOCOL.md (committed before any P1 data, commit 75f007ef6). Orchestrator `scripts/p1-run.mjs`, analysis `scripts/p1-analyze.mjs`.
- Raw data: `data/p0/` (env, smoke run), `data/p1/<scene>-r<k>/` (vf-shots.json with per-frame arrays, ambient.csv, log.txt, meta.json), `data/p1/summary.{json,md}` after analysis.
- Resume P1 (skips finished runs, one job at a time, needs the clean committed tree and no other heavy job):
  `node research/programs/perf-campaign/scripts/p1-run.mjs --warmup --rounds 6` then `node research/programs/perf-campaign/scripts/p1-analyze.mjs`
- Do NOT run `scripts/queue.sh` (it merges origin/main into the tree) while a P1 run is in progress: the dev server would reload mid-measurement.
- Anomalies: see P0.md (4 idle headless browsers from other chats; frequency counter unusable).
- Next after P1: P2 = clean-tree E1 warm confirmation (branch er2/e1-code tip 54cf4a8a3, never a dirty tree), replace the invalid cold results for photo-60t and fig1 with n >= 5 and the activation check (`er2-e1-armcheck.mjs`, `cold-ab.mjs`), E2.0.
