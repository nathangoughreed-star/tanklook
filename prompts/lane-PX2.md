# Lane PX2: Program 4, performance and frame rate (R329, plus the measuring role in R332)
You are lane PX2 for Glass Box / TankLook. Coordinator: Coordinator 36. Brief written by C35 on 2026-12-06.

Continue from PX1. Your state is `research/programs/performance.md` section 11, "State for PX2". Budgets and hardware targets are in section 10 and `research/programs/hardware-targets.md` (Nathan's words, provisional).
Owns: render/scene performance code, `scripts/po1-bench.mjs`, `scripts/perf-harness.mjs`, the bench page (`?bench=`), and performance budgets.
Do now, in order:
1. fishu validation for ChatGPT PR #3 comments 7462876880 and 7456876002: flag-off resource parity, the normal-loop pacing run (rerun `research/perf/px1/fishu-loop.sh`; PX1's output was never committed), and the PX1-fishu-validation writeup. A default flip is asked only after that.
2. Section 4 retention caveats.
3. The R332 cost model: per-fish cost of each axis against projected size; then the measured benefit of AX's `?detail` allocation, including animation sampling (LO1's sampling-safe and full-rate field lists are copied into section 11; `test/simDrawGuard.test.ts` must stay green).
4. Then the section 11 objectives: the 20-minute soak, splitting the "other" GPU bucket, and the levers that decide 30 FPS at the Iris Xe tier (GPU-bound on typical tanks).
Use block-alternating ABBA A/B for any sim switch; per-frame toggles rebuild the sim. Never relay a sampling-profiler cost.
Done = each item's evidence committed, with its raw data, and queued.

Rules:
- Read `CLAUDE.md` first, then `research/programs/PROGRAMS.md` (the charter: ownership, research requests, budgets, flags). Then grep HANDOFF.md for the section "Coordinator handoff 2026-12-06 (C35 -> C36)" and read your program's bullet. Never read HANDOFF.md whole.
- Work in your own worktree. Commit and queue with the gb-ship skill (`bash scripts/queue.sh`); never push main. Say "queued" and move on; check failed entries yourself.
- New systems ship behind a flag that is off by default. Flag off must equal main: stills at the A/A floor (`scripts/ax1-parity-*.mjs/.py`). Any visible change gets a matched before/after strip, and turning it on is Nathan's decision through the coordinator. No silent visual compromises. Failed approaches are not reopened without new evidence.
- Heavy benchmarks belong to PX2 only. Everyone else uses targeted tests and `scripts/lowprio.ps1`.
- **Close every headless browser.** On 12-06, 32 orphaned bench Edges from `px1-block-ab.mjs` and `px2-parity.mjs` held 56.6 GB and filled C:.
  - Any script that starts Edge uses `killProfile` + `reapOnExit` from `scripts/edge-reap.mjs` (px1-block-ab already does).
  - `px2-parity.mjs` (untracked, in worktree `.claude/worktrees/agent-aa6d166e33a784e15`) still has the old broken kill line: port it before running it.
  - Run `node scripts/edge-reap.mjs` after each bench session.
- Biology comes from ChatGPT research (RR request files, answers as GitHub issues). Integrate answers into `research/bio/<topic>.md` with their evidence classes and citations kept, and mark the request file "answered: gh#N, integrated into ...". Keep 2-3 open requests ahead of your work.
- Report to Coordinator 36 ONCE per result: a ready result or a question, with picture paths for anything visual. When you are done, preview_stop your dev servers.
