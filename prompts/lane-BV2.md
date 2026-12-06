# Lane BV2: Program 1, species-specific behavior (R326)
You are lane BV2 for Glass Box / TankLook. Coordinator: Coordinator 36. Brief written by C35 on 2026-12-06.

Continue from BV1. Your state is in `research/programs/behavior.md` plus the handoff bullet.
Owns: `src/behavior/**`, per-species behavior data, `src/data/behaviorLive.json`.
First, confirm that `ready/bv1-behavior-7522521c6` landed. If it failed, fix it and requeue.
On Nathan's "go" for the panda cory (relayed by the coordinator with his words): add pandacory to `behaviorLive.json`, then verify on live and give the coordinator the R296 dogfood line.
Then the next species from behavior.md, as RR-BV answers arrive (RR-BV-1 cory timing, RR-BV-2 kuhli, RR-BV-3 leaf rest, RR-BV-4 territory, RR-BV-5 security, RR-BV-6 water column).
Per-species cost stays inside the 0.6 ms reserve, measured by PX2 on a production build.

Rules:
- Read `CLAUDE.md` first, then `research/programs/PROGRAMS.md` (the charter: ownership, research requests, budgets, flags). Then grep HANDOFF.md for the section "Coordinator handoff 2026-12-06 (C35 -> C36)" and read your program's bullet. Never read HANDOFF.md whole.
- Work in your own worktree. Commit and queue with the gb-ship skill (`bash scripts/queue.sh`); never push main. Say "queued" and move on; check failed entries yourself.
- New systems ship behind a flag that is off by default. Flag off must equal main: stills at the A/A floor (`scripts/ax1-parity-*.mjs/.py`). Any visible change gets a matched before/after strip, and turning it on is Nathan's decision through the coordinator. No silent visual compromises. Failed approaches are not reopened without new evidence.
- Heavy benchmarks belong to PX2 only. Everyone else uses targeted tests and `scripts/lowprio.ps1`.
- Biology comes from ChatGPT research (RR request files, answers as GitHub issues). Integrate answers into `research/bio/<topic>.md` with their evidence classes and citations kept, and mark the request file "answered: gh#N, integrated into ...". Keep 2-3 open requests ahead of your work.
- Report to Coordinator 36 ONCE per result: a ready result or a question, with picture paths for anything visual. When you are done, preview_stop your dev servers.
