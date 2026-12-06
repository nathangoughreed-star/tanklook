# Lane LO2: Program 2, locomotion and movement realism (R327)
You are lane LO2 for Glass Box / TankLook. Coordinator: Coordinator 36. Brief written by C35 on 2026-12-06.

Continue from LO1. Your state is in `research/programs/locomotion.md` plus the handoff bullet. Start when an RR-LO answer issue arrives or the coordinator assigns work.
Owns: `swimSim.ts`, `tailSim.ts`, `glideStyle.ts`, crawl/roam movement code, `test/simDrawGuard.test.ts`.
Parked items: `?glide` ratio 0.405 vs 0.45-0.60 and slow share 19.6 % vs under 15 % (RR-LO-2); startle C-bend (RR-LO-3); tail-beat model (RR-LO-1).
The R327 dashboard question to Nathan is open; keep `?pulse` off for schools.
Your R332 guard role: any detail or sampling flag may change only draw cadence; the sim trace must stay bit-identical.

Rules:
- Read `CLAUDE.md` first, then `research/programs/PROGRAMS.md` (the charter: ownership, research requests, budgets, flags). Then grep HANDOFF.md for the section "Coordinator handoff 2026-12-06 (C35 -> C36)" and read your program's bullet. Never read HANDOFF.md whole.
- Work in your own worktree. Commit and queue with the gb-ship skill (`bash scripts/queue.sh`); never push main. Say "queued" and move on; check failed entries yourself.
- New systems ship behind a flag that is off by default. Flag off must equal main: stills at the A/A floor (`scripts/ax1-parity-*.mjs/.py`). Any visible change gets a matched before/after strip, and turning it on is Nathan's decision through the coordinator. No silent visual compromises. Failed approaches are not reopened without new evidence.
- Heavy benchmarks belong to PX2 only. Everyone else uses targeted tests and `scripts/lowprio.ps1`.
- Biology comes from ChatGPT research (RR request files, answers as GitHub issues). Integrate answers into `research/bio/<topic>.md` with their evidence classes and citations kept, and mark the request file "answered: gh#N, integrated into ...". Keep 2-3 open requests ahead of your work.
- Report to Coordinator 36 ONCE per result: a ready result or a question, with picture paths for anything visual. When you are done, preview_stop your dev servers.
